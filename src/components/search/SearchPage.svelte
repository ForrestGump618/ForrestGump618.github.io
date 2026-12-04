<script lang="ts">
  /**
   * 命令面板：全站搜索（Pagefind）+ 快捷命令。
   *
   * 交互模型：
   * - 输入框为空 → 「命令模式」：展示可跳转的入口与动作，↑↓ 选择、↵ 执行
   * - 输入关键词 → 「搜索模式」：由 Pagefind 接管结果与键盘导航
   *
   * 契约（E2E 依赖，勿改）：
   * - #search 按钮点击打开；role="dialog" 且 aria-label="Search"
   * - pagefind-input input / pagefind-results a 存在于面板内
   * - 「Close search」按钮关闭；打开时锁定 body 滚动且不产生横向偏移
   * - Ctrl/Cmd+K 打开；在输入框聚焦时不触发
   */
  import { onMount, onDestroy } from "svelte";
  import { currentLocale, getT } from "@/i18n";
  import { lockBodyScroll } from "@/toolkit/ui/scrollLock";
  import { toggleThemeWithTransition, type ThemeMode } from "@/toolkit/ui/theme";

  const isDev = import.meta.env.DEV;
  const searchPanelTransitionMs = 350;

  interface Command {
    id: string;
    label: string;
    hint: string;
    group: "导航" | "动作";
    href?: string;
    action?: "theme" | "copy" | "top";
    keywords: string;
  }

  interface Props {
    selector?: string | HTMLElement;
    showSearch?: boolean;
    /** 命令清单：由 Layout 注入，保持组件与站点结构解耦 */
    commands?: Command[];
  }

  let { selector, showSearch = $bindable(false), commands = [] }: Props = $props();
  const t = getT(currentLocale);

  let internalVisible = $state(false);
  let rendered = $state(false);
  let animatedVisible = $state(false);
  let cleanupListener: (() => void) | null = null;
  let cleanupKeyboard: (() => void) | null = null;
  let cleanupThemeObserver: (() => void) | null = null;
  let cleanupPanelInput: (() => void) | null = null;
  let panelElement: HTMLDivElement | null = null;
  let hideTimeoutId: number | null = null;
  const pagefindInstanceName = "global-search";
  const visible = $derived(selector ? internalVisible : Boolean(showSearch));
  let pagefindTheme = $state<"light" | "dark">("light");
  let query = $state("");
  let activeIndex = $state(0);
  let copied = $state(false);

  interface PagefindFocusable extends HTMLElement {
    focus(): void;
  }

  const filtered = $derived(
    commands.filter((command) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        command.label.toLowerCase().includes(q) ||
        command.keywords.toLowerCase().includes(q) ||
        command.group.toLowerCase().includes(q)
      );
    }),
  );

  const groups = $derived(
    (["导航", "动作"] as const)
      .map((group) => ({ group, items: filtered.filter((c) => c.group === group) }))
      .filter((entry) => entry.items.length > 0),
  );

  /** 命令模式只在输入框为空时启用，避免与 Pagefind 的结果键盘导航冲突 */
  const commandMode = $derived(query.trim().length === 0);

  async function initPagefindComponentUi() {
    if (isDev) return;

    try {
      await Promise.all([
        import("@pagefind/component-ui"),
        import("@pagefind/component-ui/css"),
      ]);
    } catch (error) {
      console.warn("Pagefind Component UI 初始化失败：", error);
    }
  }

  function clearHideTimeout() {
    if (hideTimeoutId === null || typeof window === "undefined") return;

    window.clearTimeout(hideTimeoutId);
    hideTimeoutId = null;
  }

  function openSearch() {
    if (selector) {
      internalVisible = true;
      return;
    }

    showSearch = true;
  }

  function closeSearch() {
    if (selector) {
      internalVisible = false;
      return;
    }

    showSearch = false;
  }

  function toggleVisibility() {
    if (selector) {
      internalVisible = !internalVisible;
      return;
    }

    showSearch = !showSearch;
  }

  async function focusSearchInput() {
    if (typeof window === "undefined") return;
    if (isDev) return;

    // 等待 pagefind-input 自定义元素完成升级，
    // 确保 focus() 能委托到 shadow DOM 内部的 input
    if (
      typeof customElements !== "undefined" &&
      !customElements.get("pagefind-input")
    ) {
      await customElements.whenDefined("pagefind-input");
    }

    window.requestAnimationFrame(() => {
      const inputComponent =
        panelElement?.querySelector<PagefindFocusable>("pagefind-input");

      if (!inputComponent || typeof inputComponent.focus !== "function") {
        return;
      }

      inputComponent.focus();
    });
  }

  function isEditableTarget(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return false;

    return (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      target.isContentEditable
    );
  }

  function resolveThemeFromRoot(): "light" | "dark" {
    if (typeof document === "undefined") return "light";

    return document.documentElement.dataset.theme === "dark"
      ? "dark"
      : "light";
  }

  /** 读取 pagefind-input 内部的真实输入值（该组件不使用 shadow DOM） */
  function readPagefindQuery(): string {
    const inner = panelElement?.querySelector<HTMLInputElement>("pagefind-input input");
    return inner?.value ?? "";
  }

  function runCommand(command: Command) {
    if (command.action === "theme") {
      const current = (document.documentElement.dataset.theme === "dark"
        ? "dark"
        : "light") as ThemeMode;
      toggleThemeWithTransition(document, window, current);
      closeSearch();
      return;
    }

    if (command.action === "top") {
      closeSearch();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (command.action === "copy") {
      const url = window.location.href;
      navigator.clipboard?.writeText(url).then(
        () => {
          copied = true;
          window.setTimeout(() => (copied = false), 1400);
        },
        () => {
          /* 剪贴板不可用时静默失败 */
        },
      );
      return;
    }

    if (command.href) {
      closeSearch();
      window.location.href = command.href;
    }
  }

  onMount(() => {
    initPagefindComponentUi();

    // Setup selector listener
    if (selector) {
      let element: HTMLElement | null = null;

      if (typeof selector === "string") {
        element = document.querySelector(selector);
      } else if (selector instanceof HTMLElement) {
        element = selector;
      }

      if (element) {
        element.addEventListener("click", toggleVisibility);
        cleanupListener = () => {
          element?.removeEventListener("click", toggleVisibility);
        };
      } else {
        console.warn("Invalid selector provided for PagefindSearch component.");
      }
    }

    const handleKeydown = (event: KeyboardEvent) => {
      const isSearchShortcut =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k" &&
        !event.altKey;

      if (isSearchShortcut && !isEditableTarget(event.target)) {
        event.preventDefault();
        openSearch();
        focusSearchInput();
        return;
      }

      if (event.key === "Escape") {
        closeSearch();
        return;
      }

      if (!visible || !commandMode || filtered.length === 0) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        activeIndex = (activeIndex + 1) % filtered.length;
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
      } else if (event.key === "Enter" && !event.ctrlKey && !event.metaKey) {
        const command = filtered[activeIndex];
        if (command) {
          event.preventDefault();
          runCommand(command);
        }
      }
    };

    window.addEventListener("keydown", handleKeydown);
    cleanupKeyboard = () => {
      window.removeEventListener("keydown", handleKeydown);
    };

    const root = document.documentElement;
    const syncPagefindTheme = () => {
      pagefindTheme = resolveThemeFromRoot();
    };

    syncPagefindTheme();

    const observer = new MutationObserver(syncPagefindTheme);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    cleanupThemeObserver = () => {
      observer.disconnect();
    };
  });

  onDestroy(() => {
    clearHideTimeout();

    if (cleanupListener) {
      cleanupListener();
      cleanupListener = null;
    }
    if (cleanupKeyboard) {
      cleanupKeyboard();
      cleanupKeyboard = null;
    }
    if (cleanupThemeObserver) {
      cleanupThemeObserver();
      cleanupThemeObserver = null;
    }
    if (cleanupPanelInput) {
      cleanupPanelInput();
      cleanupPanelInput = null;
    }
  });

  $effect(() => {
    clearHideTimeout();

    if (visible) {
      rendered = true;

      if (typeof window === "undefined") {
        animatedVisible = true;
        return;
      }

      const frameId = window.requestAnimationFrame(() => {
        animatedVisible = true;
      });

      return () => {
        window.cancelAnimationFrame(frameId);
      };
    }

    animatedVisible = false;

    if (typeof window === "undefined") {
      rendered = false;
      return;
    }

    const currentTimeoutId = window.setTimeout(() => {
      rendered = false;
      hideTimeoutId = null;
    }, searchPanelTransitionMs);

    hideTimeoutId = currentTimeoutId;

    return () => {
      window.clearTimeout(currentTimeoutId);
      if (hideTimeoutId === currentTimeoutId) {
        hideTimeoutId = null;
      }
    };
  });

  $effect(() => {
    if (!visible) return;

    query = readPagefindQuery();
    activeIndex = 0;
    focusSearchInput();
  });

  $effect(() => {
    if (!visible || !panelElement) return;

    const onInput = () => {
      query = readPagefindQuery();
      activeIndex = 0;
    };

    panelElement.addEventListener("input", onInput);
    cleanupPanelInput = () => panelElement?.removeEventListener("input", onInput);

    return () => {
      cleanupPanelInput?.();
      cleanupPanelInput = null;
    };
  });

  $effect(() => {
    if (typeof document === "undefined" || !visible) return;

    return lockBodyScroll(document, {
      innerWidth: window.innerWidth,
      getComputedPaddingInlineEnd: () => window.getComputedStyle(document.body).paddingInlineEnd,
    });
  });
</script>

<div
  class="search-shell"
  class:search-shell-visible={animatedVisible}
  hidden={!rendered}
  aria-hidden={!animatedVisible}
  data-pf-theme={pagefindTheme}
>
  <button
    type="button"
    class="search-overlay"
    aria-label="Close search overlay"
    onclick={closeSearch}
  ></button>

  <div
    bind:this={panelElement}
    class="pagefind-panel"
    role="dialog"
    aria-modal="true"
    aria-label="Search"
  >
    <div class="search-panel__bar">
      <span class="search-panel__label">
        <span class="search-panel__icon i-ri-search-line" aria-hidden="true"></span>
        搜索 · 命令
        <kbd class="search-panel__kbd">Ctrl</kbd>
        <kbd class="search-panel__kbd">K</kbd>
      </span>
      <button
        type="button"
        class="search-panel__close"
        onclick={closeSearch}
        aria-label="Close search"
        aria-controls="pagefind-results-region"
      >
        <span class="i-ri-close-line" aria-hidden="true"></span>
      </button>
    </div>

    <div class="search-panel__body">
      {#if isDev}
        <div class="dev-tip">
          {t("search.devModeSkipped")}<br />
          {t("search.buildHint")}
        </div>
      {:else}
        <div
          class="pagefind-component-shell"
          data-testid="pagefind-component-shell"
        >
          <pagefind-config
            instance={pagefindInstanceName}
            bundle-path="/pagefind/"
          ></pagefind-config>

          <div class="pagefind-component-header">
            <pagefind-input
              instance={pagefindInstanceName}
              debounce={200}
              placeholder="搜索标题、摘要或正文…"
            ></pagefind-input>
          </div>

          <div
            class="pagefind-component-results"
            id="pagefind-results-region"
            data-testid="pagefind-results-region"
          >
            <pagefind-summary instance={pagefindInstanceName}
            ></pagefind-summary>
            <pagefind-results instance={pagefindInstanceName}
            ></pagefind-results>
          </div>

          <div class="pagefind-component-footer">
            <pagefind-keyboard-hints instance={pagefindInstanceName}
            ></pagefind-keyboard-hints>
          </div>
        </div>
      {/if}

      {#if commands.length > 0 && (isDev || query.trim().length === 0)}
        <div class="palette-commands">
          {#each groups as entry (entry.group)}
            <section class="palette-group">
              <p class="palette-group__title">{entry.group}</p>
              <ul class="palette-list">
                {#each entry.items as command (command.id)}
                  {@const index = filtered.indexOf(command)}
                  <li>
                    <button
                      type="button"
                      class="palette-item"
                      class:is-active={index === activeIndex}
                      onmouseenter={() => (activeIndex = index)}
                      onclick={() => runCommand(command)}
                    >
                      <span class="palette-item__label">
                        {command.label}
                        {#if command.action === "copy" && copied}
                          <span class="palette-item__done">已复制</span>
                        {/if}
                      </span>
                      <span class="palette-item__hint">{command.hint}</span>
                    </button>
                  </li>
                {/each}
              </ul>
            </section>
          {/each}
        </div>
      {/if}
    </div>

    <p class="search-panel__legend">
      <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
      <span><kbd>↵</kbd> 执行</span>
      <span><kbd>Esc</kbd> 关闭</span>
    </p>
  </div>
</div>

<style>
.search-shell {
  position: fixed;
  inset: 0;
  z-index: var(--z-search-overlay);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: clamp(1rem, 8vh, 5rem) 1rem 1.5rem;
  pointer-events: none;
}

.search-shell[hidden] {
  display: none;
}

.search-shell-visible {
  pointer-events: auto;
}

.search-overlay {
  position: absolute;
  inset: 0;
  border: 0;
  padding: 0;
  background: color-mix(in oklab, var(--grey-9) 42%, transparent);
  opacity: 0;
  cursor: default;
  transition: opacity var(--dur-2) var(--ease-out);
}

.search-shell-visible .search-overlay {
  opacity: 1;
}

.pagefind-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: min(100%, 44rem);
  max-height: min(80vh, 52rem);
  overflow: hidden;
  background: var(--surface-raised);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  opacity: 0;
  transform: translateY(0.5rem) scale(0.985);
  transition:
    opacity var(--dur-2) var(--ease-out),
    transform var(--dur-3) var(--ease-spring);
}

.search-shell-visible .pagefind-panel {
  opacity: 1;
  transform: none;
}

.search-panel__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.65rem 0.7rem 0.65rem 1.15rem;
  border-bottom: 1px solid var(--hairline);
  background: var(--surface-subtle);
}

.search-panel__label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  color: var(--text-color-muted);
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  letter-spacing: var(--tracking-mono);
  text-transform: uppercase;
}

.search-panel__icon {
  font-size: 0.95rem;
  color: var(--text-color-subtle);
}

.search-panel__kbd,
.search-panel__legend kbd {
  display: inline-flex;
  align-items: center;
  padding: 0.1em 0.4em;
  border: 1px solid var(--border-color-muted);
  border-radius: var(--radius-xs);
  background: var(--surface-raised);
  color: var(--text-color-subtle);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  line-height: 1.5;
}

.search-panel__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 0;
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--text-color-muted);
  font-size: 1.05rem;
  cursor: pointer;
  transition:
    background-color var(--dur-1) var(--ease-out),
    color var(--dur-1) var(--ease-out);
}

.search-panel__close:hover {
  background: var(--surface-page);
  color: var(--text-color);
}

.search-panel__close:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.search-panel__body {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1rem 1.15rem 1.1rem;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.search-panel__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 1rem;
  margin: 0;
  padding: 0.6rem 1.15rem;
  border-top: 1px solid var(--hairline);
  background: var(--surface-subtle);
  color: var(--text-color-subtle);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: var(--tracking-mono);
}

.search-panel__legend span {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.dev-tip {
  padding: 0.85rem 1rem;
  border: 1px dashed var(--border-color-muted);
  border-radius: var(--radius-sm);
  color: var(--text-color-muted);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.pagefind-component-shell {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  --pf-text: var(--text-color);
  --pf-text-secondary: var(--text-color-muted);
  --pf-text-muted: var(--text-color-subtle);
  --pf-background: var(--surface-raised);
  --pf-border: var(--border-color-muted);
  --pf-border-focus: var(--primary-color);
  --pf-skeleton: var(--surface-subtle);
  --pf-skeleton-shine: var(--surface-page);
  --pf-hover: var(--surface-subtle);
  --pf-mark: inherit;
  --pf-scroll-shadow: transparent;
  --pf-shadow-sm: var(--shadow-card-base);
  --pf-shadow-md: var(--shadow-card-hover);
  --pf-shadow-lg: var(--shadow-lg);
  --pf-outline-focus: var(--primary-color);
  --pf-outline-width: 2px;
  --pf-outline-offset: 2px;
  --pf-font: var(--font-sans);
  --pf-input-height: 2.75rem;
  --pf-input-font-size: 1rem;
  --pf-summary-font-size: 0.8rem;
  --pf-result-title-font-size: 0.98rem;
  --pf-result-excerpt-font-size: 0.84rem;
  --pf-results-gap: 0.45rem;
  --pf-border-radius: var(--radius-sm);
  --pf-modal-backdrop: rgb(20 18 16 / 40%);
}

.pagefind-component-header {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.pagefind-component-results {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-height: min(46vh, 30rem);
  overflow-y: auto;
  padding-right: 0.15rem;
  overscroll-behavior: contain;
}

.pagefind-component-footer {
  display: none;
}

.pagefind-component-shell :global(pagefind-keyboard-hints) {
  display: block;
  color: var(--text-color-subtle);
  font-size: 0.72rem;
}

.pagefind-component-shell :global(pagefind-results a) {
  border-radius: var(--radius-sm);
}

.pagefind-component-shell :global(pagefind-results a:focus-visible) {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.pagefind-component-shell :global(pagefind-results mark) {
  background: transparent;
  color: var(--primary-color);
  font-weight: 600;
}

/* ---------- 命令 ---------- */
.palette-commands {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.9rem;
}

.palette-group__title {
  margin: 0 0 0.35rem;
  color: var(--text-color-subtle);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  letter-spacing: var(--tracking-kicker);
  text-transform: uppercase;
}

.palette-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: 0.15rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.palette-item {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  padding: 0.42rem 0.6rem;
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-color);
  font-size: var(--text-sm);
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-1) var(--ease-out);
}

.palette-item:hover,
.palette-item.is-active {
  background: var(--surface-subtle);
}

.palette-item.is-active .palette-item__label {
  color: var(--primary-color);
}

.palette-item__label {
  display: inline-flex;
  align-items: baseline;
  gap: 0.4rem;
  min-width: 0;
}

.palette-item__done {
  color: var(--data);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  letter-spacing: var(--tracking-mono);
}

.palette-item__hint {
  flex-shrink: 0;
  color: var(--text-color-subtle);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  letter-spacing: var(--tracking-mono);
  text-transform: uppercase;
}

@media (max-width: 1023px) {
  .search-shell {
    padding: 0.85rem 0.75rem 1rem;
  }

  .pagefind-panel {
    max-height: min(88vh, 60rem);
  }

  .search-panel__body {
    padding: 0.85rem 0.95rem 1rem;
  }
}

@media (max-width: 768px) {
  .pagefind-panel {
    max-height: calc(100dvh - 2rem);
    border-radius: var(--radius-md);
  }

  .search-panel__bar {
    padding: 0.6rem 0.6rem 0.6rem 1rem;
  }

  .pagefind-component-results {
    max-height: min(52vh, 28rem);
  }

  .search-panel__legend {
    padding: 0.5rem 1rem;
  }
}
</style>
