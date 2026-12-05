<svelte:options customElement="code-block" />

<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import ArrowDownSLine from "@/assets/icons/arrow-down-s-line.svg";
  import ArrowUpSLine from "@/assets/icons/arrow-up-s-line.svg";
  import FullscreenLine from "@/assets/icons/fullscreen-line.svg";
  import FullscreenExitLine from "@/assets/icons/fullscreen-exit-line.svg";

  let container = $state<HTMLElement | null>(null);
  let copyState = $state<"idle" | "copied" | "failed">("idle");
  let copyTimer: ReturnType<typeof setTimeout> | undefined;
  let codeLanguage = $state("");
  let isDark = $state(false);
  let isCollapsed = $state(false);
  let shouldShowCollapse = $state(false);
  let isFullscreen = $state(false);
  let fullscreenHtml = $state("");
  let fsDialog = $state<HTMLDialogElement | null>(null);
  let codeblockElement = $state<HTMLElement | null>(null);
  let totalLines = $state(0);
  let isInGroup = $state(false);
  let isMultiTab = $state(false);

  const COLLAPSE_THRESHOLD = 18;

  function flashCopyState(next: "copied" | "failed") {
    copyState = next;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyState = "idle";
    }, 3000);
  }

  async function copyCode() {
    const slot = container?.querySelector("slot") as HTMLSlotElement;
    const assignedElements = slot?.assignedElements({ flatten: true }) ?? [];
    const preElement = assignedElements.find((el) => el.tagName === "PRE") as
      | HTMLPreElement
      | undefined;

    if (!preElement) return;

    const code = preElement.textContent ?? "";

    try {
      await navigator.clipboard.writeText(code);
      flashCopyState("copied");
    } catch {
      // 剪贴板不可用（权限/非安全上下文）：选中代码并给出可见提示，让用户手动复制
      flashCopyState("failed");
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(preElement);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
  }

  // 获取语言逻辑
  function getCodeLanguage() {
    const slot = container?.querySelector("slot") as HTMLSlotElement;
    const assignedElements = slot?.assignedElements({ flatten: true }) ?? [];
    const preElement = assignedElements.find((el) => el.tagName === "PRE") as
      | HTMLPreElement
      | undefined;
    if (!preElement) return "";

    const language = preElement.dataset.language;
    return language ?? "";
  }

  // 检查代码行数
  function checkCodeLength() {
    const slot = container?.querySelector("slot") as HTMLSlotElement;
    const assignedElements = slot?.assignedElements({ flatten: true }) ?? [];
    const preElement = assignedElements.find((el) => el.tagName === "PRE") as
      | HTMLPreElement
      | undefined;

    if (!preElement) return;

    const codeElement = preElement.querySelector("code");
    if (!codeElement) return;

    const lines = codeElement.querySelectorAll(".line");
    totalLines = lines.length;
    if (lines.length > COLLAPSE_THRESHOLD) {
      shouldShowCollapse = true;
      isCollapsed = true;
    }
  }

  function toggleCollapse() {
    isCollapsed = !isCollapsed;
  }

  function getSlottedPre(): HTMLPreElement | undefined {
    const slot = container?.querySelector("slot") as HTMLSlotElement | null;
    const assigned = slot?.assignedElements({ flatten: true }) ?? [];
    return assigned.find((el) => el.tagName === "PRE") as HTMLPreElement | undefined;
  }

  function openFullscreen() {
    const pre = getSlottedPre();
    if (!pre || !fsDialog) return;
    fullscreenHtml = pre.outerHTML;
    isFullscreen = true;
    if (!fsDialog.open) {
      fsDialog.showModal();
    }
  }

  function closeFullscreen() {
    if (fsDialog?.open) {
      fsDialog.close();
    }
    isFullscreen = false;
  }

  function toggleFullscreen() {
    if (isFullscreen) {
      closeFullscreen();
    } else {
      openFullscreen();
    }
  }

  function handleDialogClose() {
    isFullscreen = false;
  }

  function handleDialogClick(event: MouseEvent) {
    if (event.target === fsDialog) {
      closeFullscreen();
    }
  }

  onMount(async () => {
    codeLanguage = getCodeLanguage();

    // 检测是否处于 code-group（tabs 容器）内，据此调整外观
    // codeblockElement 位于 shadow DOM 内，需先取宿主元素再在 light DOM 中查找
    const rootNode = codeblockElement?.getRootNode();
    const host =
      rootNode instanceof ShadowRoot ? rootNode.host : (codeblockElement ?? null);
    const group = (host as HTMLElement | null)?.closest(".tabs.code-group");
    if (group) {
      isInGroup = true;
      const tabCount = group.querySelectorAll(
        ":scope > .tabs-panels > .tab-item",
      ).length;
      isMultiTab = tabCount > 1;
    }

    // 延迟检查，确保内容已完全渲染
    setTimeout(() => {
      checkCodeLength();
    }, 100);
  });

  onDestroy(() => {
    clearTimeout(copyTimer);
    if (fsDialog?.open) {
      fsDialog.close();
    }
  });

  const updateTheme = () => {
    const theme = document.documentElement.dataset.theme;
    isDark = theme === "dark";
  };

  $effect(() => {
    updateTheme();

    const observer = new MutationObserver(updateTheme);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  });
</script>

<div
  bind:this={codeblockElement}
  class="codeblock {isDark ? 'dark' : ''} {isInGroup
    ? 'in-group'
    : ''} {isMultiTab ? 'in-multi-tab' : ''}"
>
  <div class="header">
    <div class="controls">
      <span class="lang-indicator" aria-hidden="true"></span>
      <span class="lang-text">{codeLanguage || "code"}</span>
      {#if totalLines > 0}
        <span class="line-count">{totalLines} 行</span>
      {/if}
    </div>
    <div class="actions">
      <span class="copy-status" class:is-visible={copyState !== "idle"} class:failed={copyState === "failed"} role="status" aria-live="polite">
        {copyState === "copied" ? "已复制" : copyState === "failed" ? "复制失败，已选中代码" : ""}
      </span>
      <button
        type="button"
        class="action-btn action-btn--svg"
        class:copied={copyState === "copied"}
        onclick={copyCode}
        aria-label="复制代码"
        title="复制代码"
      >
        <span class="morph-icon" aria-hidden="true">
          <svg class="morph-icon__copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <svg class="morph-icon__check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path class="morph-check-path" d="M5 13l4.5 4.5L19 7.5" />
          </svg>
        </span>
      </button>
      <button
        type="button"
        class="action-btn"
        style="mask-image: url({FullscreenLine.src}); -webkit-mask-image: url({FullscreenLine.src});"
        onclick={openFullscreen}
        aria-label="进入全屏"
        title="全屏阅读代码"
      ></button>
    </div>
  </div>

  <div class="content-container {isCollapsed ? 'collapsed' : ''}">
    <div
      bind:this={container}
      class="content-wrapper"
      style="font-family: var(--font-mono);"
    >
      <slot />
    </div>

    {#if shouldShowCollapse}
      <div class="collapse-bar" class:is-collapsed={isCollapsed}>
        <button
          type="button"
          class="collapse-pill"
          onclick={toggleCollapse}
          aria-expanded={!isCollapsed}
        >
          <span
            class="collapse-pill__icon"
            style="mask-image: url({isCollapsed
              ? ArrowDownSLine.src
              : ArrowUpSLine.src}); -webkit-mask-image: url({isCollapsed
              ? ArrowDownSLine.src
              : ArrowUpSLine.src});"
            aria-hidden="true"
          ></span>
          <span>{isCollapsed ? `展开全部 ${totalLines} 行` : "收起代码"}</span>
        </button>
      </div>
    {/if}
  </div>
</div>

<!-- 原生 Top Layer 对话框实现代码全屏，不受正文容器 transform / z-index 影响 -->
<dialog
  bind:this={fsDialog}
  class="fs-dialog {isDark ? 'dark' : ''}"
  aria-label={codeLanguage ? `${codeLanguage} 全屏代码视图` : "全屏代码视图"}
  onclose={handleDialogClose}
  onclick={handleDialogClick}
>
  <div class="fs-shell">
    <div class="header fs-header">
      <div class="controls">
        <span class="lang-indicator" aria-hidden="true"></span>
        <span class="lang-text">{codeLanguage || "code"}</span>
        {#if totalLines > 0}
          <span class="line-count">{totalLines} 行</span>
        {/if}
      </div>
      <div class="actions">
        <span class="copy-status" class:is-visible={copyState !== "idle"} class:failed={copyState === "failed"} role="status" aria-live="polite">
          {copyState === "copied" ? "已复制" : copyState === "failed" ? "复制失败" : ""}
        </span>
        <button
          type="button"
          class="action-btn action-btn--svg"
          class:copied={copyState === "copied"}
          onclick={copyCode}
          aria-label="复制代码"
          title="复制代码"
        >
          <span class="morph-icon" aria-hidden="true">
            <svg class="morph-icon__copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            <svg class="morph-icon__check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path class="morph-check-path" d="M5 13l4.5 4.5L19 7.5" />
            </svg>
          </span>
        </button>
        <button
          type="button"
          class="action-btn"
          style="mask-image: url({FullscreenExitLine.src}); -webkit-mask-image: url({FullscreenExitLine.src});"
          onclick={closeFullscreen}
          aria-label="退出全屏"
          title="退出全屏（Esc）"
        ></button>
      </div>
    </div>
    <div class="fs-body">
      {@html fullscreenHtml}
    </div>
  </div>
</dialog>

<style>
  /* 基础布局：精致学术极简风（去 macOS 三点） */
  .codeblock {
    margin: 1.5rem 0;
    border-radius: 0.65rem;
    border: 1px solid var(--border-color-muted, rgba(15, 23, 42, 0.08));
    overflow: clip;
    background: var(--surface-code);
    font-family: var(--font-mono, ui-monospace, monospace);
  }

  .codeblock.in-group {
    margin: 0;
    border: 0;
    border-radius: 0;
  }

  .codeblock.in-group.in-multi-tab .lang-text,
  .codeblock.in-group.in-multi-tab .lang-indicator {
    display: none;
  }

  /* 极简顶栏 */
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.35rem 0.75rem 0.35rem 1rem;
    background-color: var(--surface-code-header);
    border-bottom: 1px solid var(--border-color-muted, rgba(15, 23, 42, 0.07));
    min-height: 2.25rem;
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 0.55rem;
  }

  .lang-indicator {
    width: 0.45rem;
    height: 0.45rem;
    border-radius: 50%;
    background: var(--primary-color, #2563eb);
    opacity: 0.75;
    flex: none;
  }

  .lang-text {
    font-size: 0.74rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    color: var(--text-color-muted);
    text-transform: uppercase;
  }

  .line-count {
    font-size: 0.7rem;
    font-variant-numeric: tabular-nums;
    color: var(--text-color-subtle);
    padding-left: 0.45rem;
    border-left: 1px solid var(--border-color-muted, rgba(15, 23, 42, 0.1));
  }

  .actions {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 0.2rem;
    color: var(--text-color-muted);
  }

  .copy-status {
    font-size: 0.7rem;
    font-weight: 500;
    line-height: 1;
    color: var(--primary-color);
    white-space: nowrap;
    margin-right: 0.15rem;
    padding: 0.22rem 0.5rem;
    border-radius: 999px;
    background: color-mix(in oklab, var(--primary-color) 11%, transparent);
    opacity: 0;
    transform: translateX(4px) scale(0.96);
    transition:
      opacity 0.18s cubic-bezier(0.2, 0, 0, 1),
      transform 0.18s cubic-bezier(0.2, 0, 0, 1);
    pointer-events: none;
  }

  .copy-status.is-visible {
    opacity: 1;
    transform: none;
  }

  .copy-status.failed {
    color: var(--codeblock-dot-red);
    background: color-mix(in oklab, var(--codeblock-dot-red) 12%, transparent);
  }

  .action-btn {
    border: none;
    cursor: pointer;
    color: var(--codeblock-action-color);
    background-color: currentColor;
    forced-color-adjust: none;
    width: 1.9rem;
    height: 1.9rem;
    border-radius: 0.42rem;
    mask-size: 1rem;
    mask-repeat: no-repeat;
    mask-position: center;
    -webkit-mask-size: 1rem;
    -webkit-mask-repeat: no-repeat;
    -webkit-mask-position: center;
    transition:
      color 0.16s cubic-bezier(0.2, 0, 0, 1),
      transform 0.12s cubic-bezier(0.2, 0, 0, 1);
  }

  .action-btn--svg {
    display: inline-grid;
    place-items: center;
    background: transparent;
    mask-image: none;
    -webkit-mask-image: none;
    padding: 0;
  }

  .action-btn--svg:hover {
    background: color-mix(in oklab, var(--primary-color) 10%, transparent);
  }

  .morph-icon {
    position: relative;
    display: inline-block;
    width: 1rem;
    height: 1rem;
  }

  .morph-icon__copy,
  .morph-icon__check {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transition:
      opacity 0.2s cubic-bezier(0.2, 0, 0, 1),
      transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
      filter 0.2s cubic-bezier(0.2, 0, 0, 1);
  }

  .morph-icon__copy {
    opacity: 1;
    transform: scale(1);
    filter: blur(0);
  }

  .morph-icon__check {
    opacity: 0;
    transform: scale(0.45) rotate(-12deg);
    filter: blur(2px);
    color: var(--color-green, #10b981);
  }

  .morph-check-path {
    stroke-dasharray: 24;
    stroke-dashoffset: 24;
    transition: stroke-dashoffset 0.28s cubic-bezier(0.22, 1, 0.36, 1) 0.04s;
  }

  .action-btn--svg.copied .morph-icon__copy {
    opacity: 0;
    transform: scale(0.45) rotate(8deg);
    filter: blur(2px);
  }

  .action-btn--svg.copied .morph-icon__check {
    opacity: 1;
    transform: scale(1) rotate(0deg);
    filter: blur(0);
  }

  .action-btn--svg.copied .morph-check-path {
    stroke-dashoffset: 0;
  }

  .action-btn:hover {
    color: var(--primary-color, var(--codeblock-action-hover-color));
  }

  .action-btn:active {
    transform: scale(0.92);
  }

  .action-btn.copied {
    color: var(--codeblock-dot-green);
  }

  /* 内容容器 - 保留前 ~10 行预览的折叠体验 */
  .content-container {
    position: relative;
  }

  .content-wrapper {
    transition: max-height 0.28s ease;
  }

  .content-container.collapsed .content-wrapper {
    max-height: 17rem;
    overflow: hidden;
  }

  .content-container.collapsed::after {
    content: "";
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 5.5rem;
    background: linear-gradient(
      to bottom,
      transparent,
      var(--surface-code) 82%
    );
    pointer-events: none;
  }

  .collapse-bar {
    display: flex;
    justify-content: center;
    padding: 0.55rem 0 0.7rem;
    background: var(--surface-code);
  }

  .collapse-bar.is-collapsed {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0.5rem;
    z-index: 2;
    padding: 0;
    background: transparent;
  }

  .collapse-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.34rem 0.9rem;
    border: 1px solid var(--border-color, rgba(15, 23, 42, 0.14));
    border-radius: 999px;
    background: var(--surface-raised, #fff);
    color: var(--text-color);
    font-family: var(--font-sans, system-ui, sans-serif);
    font-size: 0.76rem;
    font-weight: 500;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    transition:
      border-color 0.2s ease,
      color 0.2s ease,
      transform 0.15s ease;
  }

  .collapse-pill:hover {
    border-color: var(--primary-color);
    color: var(--primary-color);
    transform: translateY(-1px);
  }

  .collapse-pill__icon {
    width: 1rem;
    height: 1rem;
    background-color: currentColor;
    mask-size: contain;
    mask-repeat: no-repeat;
    mask-position: center;
    -webkit-mask-size: contain;
    -webkit-mask-repeat: no-repeat;
    -webkit-mask-position: center;
  }

  /* 核心：处理插槽内与全屏内的样式（横向平滑滚动，不强行在词中折行） */
  :global(code-block pre *),
  .fs-body :global(pre *) {
    font-family: var(--font-mono, "JetBrains Mono", "Maple Mono", ui-monospace, monospace);
    font-size: 0.875rem;
    line-height: 1.65;
    white-space: pre;
    word-break: normal;
  }

  :global(code-block pre),
  .fs-body :global(pre) {
    padding: 0.95rem 1.05rem;
    margin: 0;
    border-radius: 0;
    background-color: var(--surface-code) !important;
    overflow-x: auto;
  }

  :global(html[data-theme="dark"] code-block span),
  .fs-dialog.dark .fs-body :global(span) {
    color: var(--shiki-dark) !important;
  }

  /* 提亮暗色模式 Shiki 注释对比度（#6a737d 在暗底仅 3.5:1 → 提亮至 >5.5:1） */
  :global(html[data-theme="dark"] code-block span[style*="#6A737D" i]),
  .fs-dialog.dark .fs-body :global(span[style*="#6A737D" i]) {
    color: #93a1b1 !important;
  }

  /* 行号样式 */
  :global(code-block .line) {
    color: inherit;
    text-indent: -2.5rem;
    padding-left: 2.5rem;
    display: block;
    min-height: 1.25rem;
    contain-intrinsic-height: 24px;
    transition:
      background-color 0.15s ease,
      opacity 0.15s ease,
      box-shadow 0.15s ease;
  }

  :global(code-block .line):hover {
    background-color: var(--line-hover-bg);
  }

  :global(code-block code) {
    counter-reset: step;
    counter-increment: step 0;
    display: flex;
    flex-direction: column;
  }

  :global(code-block code .line::before) {
    content: counter(step);
    counter-increment: step;
    width: 1rem;
    margin-right: 1.5rem;
    display: inline-block;
    text-align: right;
    color: var(--text-color-muted);
  }

  /* 行高亮（highlight + meta highlight 复用同一个 class） */
  :global(code-block .line.highlighted) {
    background-color: var(--cb-line-highlight-bg);
    box-shadow: inset 0.25rem 0 0 var(--cb-line-highlight-border);
  }

  /* Diff（增删行） */
  :global(code-block .line.diff.add) {
    background-color: var(--cb-diff-add-bg);
    box-shadow: inset 0.25rem 0 0 var(--cb-diff-add-border);
  }

  :global(code-block .line.diff.remove) {
    background-color: var(--cb-diff-remove-bg);
    box-shadow: inset 0.25rem 0 0 var(--cb-diff-remove-border);
  }

  /* 不占用额外 DOM 的情况下，用行号前缀标识 + / -（避免覆盖 .line::before 计数逻辑） */
  :global(code-block code .line.diff.add::before) {
    content: counter(step) " +";
    color: var(--cb-diff-add-border);
  }

  :global(code-block code .line.diff.remove::before) {
    content: counter(step) " -";
    color: var(--cb-diff-remove-border);
  }

  /* Focus（聚焦显示）：当存在 focused 行时，其他行整体淡化 */
  :global(code-block pre.has-focused .line) {
    opacity: var(--cb-focus-dim-opacity);
  }

  :global(code-block pre.has-focused .line.focused) {
    opacity: 1;
    background-color: var(--cb-focus-bg);
    box-shadow: inset 0.25rem 0 0 var(--cb-focus-border);
  }

  /* Error / Warning（基于 transformerNotationErrorLevel） */
  :global(code-block .line.highlighted.error) {
    background-color: var(--cb-error-bg);
    box-shadow: inset 0.25rem 0 0 var(--cb-error-border);
  }

  :global(code-block .line.highlighted.warning) {
    background-color: var(--cb-warning-bg);
    box-shadow: inset 0.25rem 0 0 var(--cb-warning-border);
  }

  :global(code-block .highlighted-word) {
    background-color: var(--cb-highlighted-word-bg);
    border-radius: 0.2rem;
    padding: 0.05rem 0.15rem;
  }

  :global(code-block .dark) {
    box-shadow: none;
  }

  /* 原生 Top-Layer 全屏对话框样式 */
  .fs-dialog {
    padding: clamp(0.75rem, 3vw, 2rem);
    border: 0;
    margin: auto;
    width: min(94vw, 72rem);
    max-width: none;
    height: min(90dvh, 56rem);
    max-height: none;
    background: transparent;
    color: var(--text-color);
    overflow: visible;
  }

  .fs-dialog::backdrop {
    background: rgba(9, 13, 22, 0.72);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }

  .fs-dialog[open] .fs-shell {
    animation: fullscreenIn 0.22s ease-out both;
  }

  .fs-shell {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    border-radius: 0.85rem;
    border: 1px solid var(--border-color, rgba(148, 163, 184, 0.22));
    background: var(--surface-code);
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
    overflow: hidden;
  }

  .fs-body {
    flex: 1;
    overflow: auto;
    background: var(--surface-code);
  }

  .fs-dialog.dark .fs-shell,
  .fs-dialog.dark .fs-body {
    background: var(--surface-code);
    color: var(--text-color);
  }

  .fs-dialog.dark .fs-header {
    background: var(--surface-code-header);
  }

  .fs-dialog.dark .fs-body :global(.astro-code),
  .fs-dialog.dark .fs-body :global(pre) {
    background-color: transparent !important;
    color: var(--shiki-dark, #e2e8f0) !important;
  }

  .fs-dialog.dark .fs-body :global(span[style*="--shiki-dark"]) {
    color: var(--shiki-dark) !important;
  }

  .fs-body :global(code) {
    counter-reset: step;
    counter-increment: step 0;
    display: flex;
    flex-direction: column;
  }

  .fs-body :global(.line) {
    display: block;
    padding-left: 2.5rem;
    text-indent: -2.5rem;
    min-height: 1.4rem;
  }

  .fs-body :global(.line::before) {
    content: counter(step);
    counter-increment: step;
    width: 1.5rem;
    margin-right: 1rem;
    display: inline-block;
    text-align: right;
    color: var(--text-color-muted);
  }

  @keyframes fullscreenIn {
    from {
      opacity: 0;
      transform: scale(0.96) translateY(8px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .fs-dialog[open] .fs-shell,
    .content-wrapper {
      animation: none;
      transition: none;
    }
  }
</style>
