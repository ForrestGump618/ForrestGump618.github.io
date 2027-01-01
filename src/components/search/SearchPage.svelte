<script lang="ts">
  import { loadSearchIndex, scoreMatch } from "@/toolkit/posts/searchIndex";
  import { onMount, tick } from "svelte";
  import type { SearchMetaPost } from "@/pages/search-meta.json";
  import { lockBodyScroll } from "@/toolkit/ui/scrollLock";
  import { toggleThemeWithTransition, type ThemeMode } from "@/toolkit/ui/theme";
  import { fireworksEnabled, toggleFireworks } from "@/stores/fireworksStore";
  import { showToast } from "@/toolkit/ui/toast";

  // 快速输入可能早于组件加载。接管时沿用原生输入框的内容。
  const initialQuery = typeof document === "undefined" ? "" :
    document.querySelector<HTMLInputElement>("#site-search[open] .sp__input")?.value ?? "";

  const isDev = import.meta.env.DEV;
  const pagefindInstanceName = "global-search";

  type PaletteScope = "all" | "posts" | "commands" | "fulltext";

  interface CommandItem {
    id: string;
    kind: "action" | "page" | "post";
    title: string;
    subtitle: string;
    keywords: string;
    icon: string;
    href?: string;
    shortcut?: string;
    run?: () => void;
    post?: SearchMetaPost;
    badge?: string;
  }

  let panelElement = $state<HTMLDialogElement>();
  let searchInput = $state<HTMLInputElement>();
  let listElement = $state<HTMLDivElement>();
  let returnFocus: HTMLElement | undefined;
  let unlock: (() => void) | undefined;
  let pressOnBackdrop = false;

  let query = $state("");
  let scope = $state<PaletteScope>("all");
  let selectedIndex = $state(0);
  let posts = $state.raw<SearchMetaPost[]>([]);
  let destinations = $state.raw<CommandItem[]>([]);
  let metaFailed = $state(false);
  let metaLoaded = $state(false);

  let pfLoading = $state(false);
  let pfLoaded = $state(false);
  let pfFailed = $state(false);
  let pagefindTheme = $state<"light" | "dark">("light");

  async function ensureMeta() {
    if (metaLoaded) return;
    metaFailed=false;
    try {
      const data=await loadSearchIndex();
      posts=data.posts;
      destinations=data.destinations.map(({title,href,subtitle,keywords,badge})=>({
        title, href, subtitle, keywords, badge, id:"go-"+href,kind:"page",icon:"i-ri-compass-3-line",
      }));
      metaLoaded=true;
    } catch {
      metaFailed=true;
    }
  }

  function loadPagefindStyles() {
    return new Promise<void>((resolve, reject) => {
      if (document.querySelector('link[href="/pagefind/pagefind-component-ui.css"]')) {
        resolve();
        return;
      }
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "/pagefind/pagefind-component-ui.css";
      link.addEventListener("load", () => resolve(), { once: true });
      link.addEventListener(
        "error",
        () => {
          link.remove();
          reject(new Error("Pagefind 样式加载失败"));
        },
        { once: true },
      );
      document.head.append(link);
    });
  }

  async function loadPagefind() {
    if (isDev || pfLoading || pfLoaded) return;
    pfLoading = true;
    pfFailed = false;
    try {
      await Promise.all([import("@pagefind/component-ui"), loadPagefindStyles()]);
      pfLoaded = true;
    } catch (error) {
      pfFailed = true;
      console.warn("Pagefind 加载失败", error);
    } finally {
      pfLoading = false;
    }
  }

  function runToggleTheme() {
    const cur: ThemeMode = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    toggleThemeWithTransition(document, window, cur, {
      x: Math.round(window.innerWidth / 2),
      y: Math.round(window.innerHeight * 0.22),
    });
    void closeSearch();
  }

  async function runCopyUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("已复制当前页面链接", "success");
    } catch {
      showToast("复制失败，请手动复制地址栏", "error");
    }
    void closeSearch();
  }

  function runToggleFireworks() {
    toggleFireworks();
    showToast($fireworksEnabled ? "已开启点击烟花彩蛋" : "已关闭点击烟花", "info");
    void closeSearch();
  }

  const baseCommands = $derived<CommandItem[]>([
    {
      id: "cmd-theme",
      kind: "action",
      title: pagefindTheme === "dark" ? "切换到浅色模式" : "切换到深色模式",
      subtitle: "切换页面明暗配色",
      keywords: "theme dark light 主题 浅色 深色 夜间",
      icon: pagefindTheme === "dark" ? "i-ri-sun-line" : "i-ri-moon-line",
      shortcut: "T",
      run: runToggleTheme,
    },
    {
      id: "cmd-random",
      kind: "page",
      title: "随机读一篇笔记",
      subtitle: metaLoaded ? `从 ${posts.length} 篇笔记中随机阅读` : "随机阅读",
      keywords: "random shuffle 随机 漫游",
      icon: "i-ri-shuffle-line",
      href: "/random/",
    },
    {
      id: "cmd-copy",
      kind: "action",
      title: "复制当前页面链接",
      subtitle: "一键复制 URL 到剪贴板",
      keywords: "copy url link 复制 链接 分享",
      icon: "i-ri-link",
      run: runCopyUrl,
    },
    {
      id: "cmd-archives",
      kind: "page",
      title: "研究时间轴与全部归档",
      subtitle: "按年份与学科筛选全部笔记",
      keywords: "archives timeline 归档 时间轴 全部文章",
      icon: "i-ri-time-line",
      href: "/archives/",
    },
    {
      id: "cmd-stars",
      kind: "page",
      title: "科研工具箱",
      subtitle: "42 项生信、文献、AIGC 与开发工具",
      keywords: "stars toolbox tools 工具箱 生信 导航",
      icon: "i-ri-compass-3-line",
      href: "/stars/",
    },
    {
      id: "cmd-stats",
      kind: "page",
      title: "写作统计与图表分析",
      subtitle: "交互式月度趋势、分类与核心标签分布",
      keywords: "statistics charts 统计 图表 数据",
      icon: "i-ri-bar-chart-2-line",
      href: "/statistics/",
    },
    {
      id: "cmd-tags",
      kind: "page",
      title: "标签索引",
      subtitle: "查找技术、疾病与工具关键词",
      keywords: "tags 标签 索引",
      icon: "i-ri-price-tag-3-line",
      href: "/tags/",
    },
    {
      id: "cmd-about",
      kind: "page",
      title: "关于 Forrest Gump",
      subtitle: "开源项目 Research OS / celltogwas 与快速对话",
      keywords: "about 关于 个人简介 联系",
      icon: "i-ri-user-3-line",
      href: "/about/",
    },
    {
      id: "cmd-fireworks",
      kind: "action",
      title: $fireworksEnabled ? "关闭点击烟花彩蛋" : "开启点击烟花彩蛋",
      subtitle: "可选的页面点击粒子特效",
      keywords: "fireworks 烟花 彩蛋 特效",
      icon: "i-ri-sparkling-line",
      run: runToggleFireworks,
    },
  ]);

  const postItems = $derived<CommandItem[]>(posts.map(post=>({
    id:"post-"+post.slug,
    kind:"post",
    title:post.title,
    subtitle:[post.category,post.date,post.readTime+" 分钟"].join(" · "),
    keywords:[post.category,post.kind,...post.tags,post.summary].join(" "),
    icon:"i-ri-article-line",
    href:post.href,post,
    badge:post.kind==="项目日志" ? "手记" : post.kind,
  })));

  const results = $derived.by<CommandItem[]>(() => {
    if (scope === "fulltext") return [];
    const q = query.trim();

    const pool =
      scope === "posts"
        ? postItems
        : scope === "commands"
          ? baseCommands
          : q
            ? [...destinations,...postItems, ...baseCommands]
            : [...postItems.slice(0, 3), ...destinations.slice(0,4), ...baseCommands.slice(0, 5)];

    if (!q) return pool;

    return pool
      .map((item) => ({ item, score: scoreMatch(item, q) }))
      .filter((entry) => entry.score > 0)
      .toSorted((a, b) => b.score - a.score)
      .slice(0, 18)
      .map((entry) => entry.item);
  });

  const activeItem = $derived<CommandItem | undefined>(results[selectedIndex] ?? results[0]);

  $effect(() => {
    // 当查询或范围变化时重置选中项
    void query;
    void scope;
    selectedIndex = 0;
  });

  $effect(() => {
    if (scope === "fulltext" && !pfLoaded && !pfLoading && !pfFailed && !isDev) {
      void loadPagefind();
    }
  });

  function executeItem(item: CommandItem | undefined) {
    if (!item) return;
    if (item.run) {
      item.run();
      return;
    }
    if (item.href) {
      void closeSearch();
      window.location.href = item.href;
    }
  }

  function switchToFulltext() {
    scope = "fulltext";
    void loadPagefind().then(() => {
      // Pagefind 自定义元素升级后才有输入框。
      function focusInput(attempt: number) {
        if (!panelElement?.open || scope !== "fulltext") return;
        const input = panelElement.querySelector<HTMLInputElement>("pagefind-input input");
        if (!input) {
          if (attempt < 40) requestAnimationFrame(() => focusInput(attempt+1));
          return;
        }
        if (query.trim()) {
          input.value = query.trim();
          input.dispatchEvent(new Event("input",{bubbles:true}));
        }
        input.focus({preventScroll:true});
      }
      requestAnimationFrame(() => focusInput(0));
    });
  }

  function scrollSelectedIntoView() {
    requestAnimationFrame(() => {
      const el = listElement?.querySelector<HTMLElement>('[aria-selected="true"]');
      el?.scrollIntoView({ block: "nearest" });
    });
  }

  function onDialogKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode===229) return;
    if (event.key === "Escape") {
      event.preventDefault();
      void closeSearch();
      return;
    }

    const target=event.target;
    if (target instanceof HTMLButtonElement && target.getAttribute("role")==="tab") {
      const tabs=[...panelElement!.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
      const idx=tabs.indexOf(target);
      const next:Record<string,number>={ArrowRight:(idx+1)%tabs.length,ArrowLeft:(idx+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
      if (Object.hasOwn(next,event.key)) {
        event.preventDefault();
        tabs[next[event.key]].focus();
      }
      return;
    }
    if (scope === "fulltext" || target !== searchInput) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (results.length > 0) {
        selectedIndex = (selectedIndex + 1) % results.length;
        scrollSelectedIntoView();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length > 0) {
        selectedIndex = (selectedIndex - 1 + results.length) % results.length;
        scrollSelectedIntoView();
      }
    } else if (event.key === "Enter") {
      if (results.length > 0) {
        event.preventDefault();
        executeItem(results[selectedIndex]);
      } else if (query.trim() && !isDev) {
        event.preventDefault();
        switchToFulltext();
      }
    }
  }

  function openSearch(trigger?: HTMLElement) {
    if (!panelElement) return;
    if (panelElement.open) {
      panelElement.removeAttribute("data-closing");
      return;
    }
    document.dispatchEvent(new Event("echo-search-open"));
    returnFocus = trigger;
    scope = "all";
    query = "";
    selectedIndex = 0;
    panelElement.showModal();
    unlock = lockBodyScroll(document, {
      innerWidth: window.innerWidth,
      getComputedPaddingInlineEnd: () => window.getComputedStyle(document.body).paddingInlineEnd,
    });
    void ensureMeta();
    void tick().then(() => {
      searchInput?.focus({ preventScroll: true });
    });
  }

  async function closeSearch() {
    if (!panelElement?.open || panelElement.hasAttribute("data-closing")) return;
    if (!CSS.supports("overlay", "auto")) {
      panelElement.setAttribute("data-closing", "");
      await Promise.allSettled(panelElement.getAnimations().map((animation) => animation.finished));
      if (!panelElement?.hasAttribute("data-closing")) return;
      panelElement.removeAttribute("data-closing");
    }
    panelElement.close();
    unlock?.();
    unlock = undefined;
    returnFocus?.focus({ preventScroll: true });
    returnFocus = undefined;
  }

  function isBackdrop(event: PointerEvent) {
    if (event.target !== panelElement || !panelElement) return false;
    const bounds = panelElement.getBoundingClientRect();
    return (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    );
  }

  function onShortcut(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.repeat ||
      !(event.ctrlKey || event.metaKey) ||
      event.altKey ||
      event.shiftKey ||
      event.key.toLowerCase() !== "k"
    )
      return;

    const editable = event
      .composedPath()
      .some(
        (item) =>
          item instanceof HTMLElement &&
          (item.matches("input, textarea, select") || item.isContentEditable),
      );
    if (editable) return;
    event.preventDefault();
    if (panelElement?.open) void closeSearch();
    else openSearch();
  }

  onMount(() => {
    const trigger = document.getElementById("search");
    const open = () => openSearch(trigger ?? undefined);
    trigger?.addEventListener("click", open);
    if (panelElement) panelElement.dataset.hydrated = "true";
    const root = document.documentElement;
    const syncTheme = () => {
      pagefindTheme = root.dataset.theme === "dark" ? "dark" : "light";
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    if (panelElement?.open) {
      query = initialQuery;
      returnFocus = trigger ?? undefined;
      unlock = lockBodyScroll(document, {
        innerWidth: window.innerWidth,
        getComputedPaddingInlineEnd: () => window.getComputedStyle(document.body).paddingInlineEnd,
      });
      void ensureMeta();
      const pendingTab = panelElement.dataset.pendingTab;
      if (pendingTab !== undefined) {
        delete panelElement.dataset.pendingTab;
        const tab = panelElement.querySelectorAll<HTMLButtonElement>('[role="tab"]')[Number(pendingTab)];
        queueMicrotask(() => tab?.click());
      }
    }
    return () => {
      unlock?.();
      observer.disconnect();
      trigger?.removeEventListener("click", open);
    };
  });
</script>

<svelte:window onkeydown={onShortcut} />

<dialog
  id="site-search"
  class="spotlight"
  aria-label="全站搜索与快捷指令"
  {...{ closedby: "any" }}
  bind:this={panelElement}
  data-pf-theme={pagefindTheme}
  onkeydown={onDialogKeydown}
  oncancel={(event) => {
    event.preventDefault();
    void closeSearch();
  }}
  onpointerdown={(event) => {
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      pressOnBackdrop = isBackdrop(event);
    }
  }}
  onpointerup={(event) => {
    if (pressOnBackdrop && isBackdrop(event)) void closeSearch();
    pressOnBackdrop = false;
  }}
>
  <div class="sp__header">
    <span class="sp__search-icon i-ri-search-2-line" aria-hidden="true"></span>
    {#if scope !== "fulltext"}
      <input
        bind:this={searchInput}
        type="search"
        class="sp__input"
        placeholder={metaLoaded ? `搜索 ${posts.length} 篇笔记、项目、关键词或指令…` : "搜索笔记、项目、关键词或指令…"}
        aria-label="搜索笔记与指令"
        autocomplete="off"
        spellcheck="false"
        bind:value={query}
      />
      {#if query}
        <button
          type="button"
          class="sp__clear"
          onclick={() => {
            query = "";
            searchInput?.focus();
          }}
          aria-label="清空输入"
        >
          <span class="i-ri-close-circle-fill" aria-hidden="true"></span>
        </button>
      {/if}
    {:else}
      <span class="sp__fulltext-title">搜索笔记正文</span>
    {/if}
    <button
      type="button"
      class="sp__close"
      onclick={closeSearch}
      data-search-close
      aria-label="关闭命令面板"
    >
      <kbd>ESC</kbd>
    </button>
  </div>

  <div class="sp__scopes" role="tablist" aria-label="检索范围">
    <button
      type="button"
      role="tab"
      aria-selected={scope === "all"}
      class="sp__scope"
      class:is-active={scope === "all"}
      onclick={() => {
        scope = "all";
        requestAnimationFrame(() => searchInput?.focus());
      }}
    >
      全部
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={scope === "posts"}
      class="sp__scope"
      class:is-active={scope === "posts"}
      onclick={() => {
        scope = "posts";
        requestAnimationFrame(() => searchInput?.focus());
      }}
    >
      笔记 <span>{metaLoaded ? posts.length : "…"}</span>
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={scope === "commands"}
      class="sp__scope"
      class:is-active={scope === "commands"}
      onclick={() => {
        scope = "commands";
        requestAnimationFrame(() => searchInput?.focus());
      }}
    >
      指令
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={scope === "fulltext"}
      class="sp__scope"
      class:is-active={scope === "fulltext"}
      onclick={switchToFulltext}
    >
      正文全文
    </button>
  </div>

  {#if scope === "fulltext"}
    <div class="sp__fulltext-body">
      {#if isDev}
        <p class="sp__empty">开发模式未生成 Pagefind 索引，请构建站点后在预览环境使用正文全文搜索。</p>
      {:else if pfFailed}
        <div class="sp__empty" role="status">
          全文索引加载失败。<button type="button" class="sp__retry" onclick={loadPagefind}>重试</button>
        </div>
      {:else if !pfLoaded}
        <p class="sp__empty" role="status">正在加载正文索引…</p>
      {:else}
        <div class="pagefind-component-shell" data-testid="pagefind-component-shell">
          <pagefind-input
            instance={pagefindInstanceName}
            placeholder="输入正文关键词进行全站深度检索…"
          ></pagefind-input>
          <pagefind-summary instance={pagefindInstanceName}></pagefind-summary>
          <pagefind-results instance={pagefindInstanceName} show-images="false"></pagefind-results>
        </div>
      {/if}
    </div>
  {:else}
    <div class="sp__split">
      <div class="sp__list" role="listbox" aria-label="搜索结果" bind:this={listElement}>
        {#if metaFailed && scope !== "commands"}
          <div role="status" class="sp__empty">索引加载失败。<button type="button" class="sp__retry" onclick={ensureMeta}>重试</button></div>
        {/if}
        {#if results.length === 0 && !metaLoaded && scope !== "commands"}
          {#if !metaFailed}<div role="status" class="sp__empty">正在查找笔记与项目…</div>{/if}
        {:else if results.length === 0}
          <div class="sp__empty">
            <p>未找到标题或标签匹配「{query}」的条目</p>
            {#if !isDev && query.trim()}
              <button type="button" class="sp__fallback-btn" onclick={switchToFulltext}>
                <span class="i-ri-file-search-line" aria-hidden="true"></span>
                在全部正文中搜索「{query}」
              </button>
            {/if}
          </div>
        {:else}
          {#each results as item, i (item.id)}
            <button
              type="button"
              role="option"
              aria-selected={i === selectedIndex}
              class="sp__row"
              class:is-selected={i === selectedIndex}
              onmouseenter={() => (selectedIndex = i)}
              onclick={() => executeItem(item)}
            >
              <span class={`sp__row-icon ${item.icon}`} aria-hidden="true"></span>
              <span class="sp__row-main">
                <span class="sp__row-title">{item.title}</span>
                <span class="sp__row-sub">{item.subtitle}</span>
              </span>
              <span class="sp__row-badge">
                {item.badge ?? (item.kind === "post" ? "笔记" : item.kind === "action" ? "指令" : "页面")}
              </span>
            </button>
          {/each}
          {#if query.trim() && !isDev}
            <button type="button" class="sp__row sp__row--deep" onclick={switchToFulltext}>
              <span class="sp__row-icon i-ri-file-search-line" aria-hidden="true"></span>
              <span class="sp__row-main">
                <span class="sp__row-title">在正文全文中搜索「{query}」</span>
                <span class="sp__row-sub">查找文章中的原句或编号</span>
              </span>
              <span class="sp__row-badge">全文</span>
            </button>
          {/if}
        {/if}
      </div>

      <aside class="sp__preview" aria-label="条目预览">
        {#if activeItem?.post}
          <div class="sp__preview-meta">
            <span class="sp__preview-cat">{activeItem.post.category}</span>
            <span>{activeItem.post.date}</span>
          </div>
          <h3 class="sp__preview-title">{activeItem.post.title}</h3>
          <p class="sp__preview-summary">{activeItem.post.summary}</p>
          <div class="sp__preview-stats">
            <span>约 {activeItem.post.readTime} 分钟</span>
            <span>·</span>
            <span>{activeItem.post.wordCount.toLocaleString("zh-CN")} 字</span>
            {#if activeItem.post.backlinks.length > 0}
              <span>·</span>
              <span>{activeItem.post.backlinks.length} 反向链接</span>
            {/if}
          </div>
          {#if activeItem.post.tags.length > 0}
            <div class="sp__preview-tags">
              {#each activeItem.post.tags.slice(0, 5) as tag}
                <span>#{tag}</span>
              {/each}
            </div>
          {/if}
          <div class="sp__preview-cta">按 <kbd>↵</kbd> 打开阅读</div>
        {:else if activeItem}
          <div class="sp__preview-action">
            <span class={`sp__preview-action-icon ${activeItem.icon}`} aria-hidden="true"></span>
            <h3 class="sp__preview-title">{activeItem.title}</h3>
            <p class="sp__preview-summary">{activeItem.subtitle}</p>
            <div class="sp__preview-cta">按 <kbd>↵</kbd> 立即执行</div>
          </div>
        {:else}
          <p class="sp__preview-summary">输入关键词即时检索笔记、标签或快捷指令。</p>
        {/if}
      </aside>
    </div>
  {/if}

  <footer class="sp__footer">
    <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
    <span><kbd>↵</kbd> 打开</span>
    <span><kbd>Tab</kbd> 移动焦点</span>
    <span class="sp__footer-right">Echo Spotlight</span>
  </footer>
</dialog>

<style>
  .spotlight {
    --sp-ease: cubic-bezier(0.22, 1, 0.36, 1);
    width: min(50rem, calc(100vw - 1.5rem));
    max-width: none;
    max-height: min(36rem, 82dvh);
    margin: min(9vh, 5.5rem) auto auto;
    padding: 0;
    border: 1px solid color-mix(in oklab, var(--border-color) 85%, transparent);
    border-radius: 1rem;
    background: color-mix(in oklab, var(--surface-raised) 92%, transparent);
    backdrop-filter: blur(22px) saturate(1.45);
    -webkit-backdrop-filter: blur(22px) saturate(1.45);
    color: var(--text-color);
    box-shadow:
      0 28px 72px -18px rgba(15, 23, 42, 0.34),
      0 0 0 0.5px rgba(15, 23, 42, 0.08);
    overflow: hidden;
    flex-direction: column;
    font-family: var(--font-sans, system-ui, sans-serif);
  }

  .spotlight[open] {
    display: flex;
    animation: sp-in 210ms var(--sp-ease) both;
  }

  .spotlight::backdrop {
    background: rgba(9, 13, 22, 0.46);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
  }

  @keyframes sp-in {
    from {
      opacity: 0;
      transform: translateY(-10px) scale(0.975);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  .sp__header {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    padding: 0.85rem 1rem;
    border-bottom: var(--hairline);
  }

  .sp__search-icon {
    font-size: 1.15rem;
    color: var(--primary-color);
    flex: none;
  }

  .sp__input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: transparent;
    color: var(--text-color);
    font-size: 0.98rem;
    line-height: 1.5;
    outline: none;
  }

  .sp__input::placeholder {
    color: var(--text-color-subtle);
  }

  .sp__input::-webkit-search-cancel-button {
    display: none;
  }

  .sp__fulltext-title {
    flex: 1;
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--text-color-muted);
  }

  .sp__clear {
    display: inline-grid;
    place-items: center;
    border: 0;
    background: transparent;
    color: var(--text-color-subtle);
    font-size: 1rem;
    padding: 0.2rem;
    cursor: pointer;
  }

  .sp__clear:hover {
    color: var(--text-color);
  }

  .sp__close {
    border: var(--hairline);
    border-radius: 0.4rem;
    background: var(--surface-subtle);
    color: var(--text-color-muted);
    padding: 0.16rem 0.42rem;
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.68rem;
    cursor: pointer;
  }

  .sp__close kbd {
    font: inherit;
  }

  .sp__scopes {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.5rem 1rem;
    border-bottom: var(--hairline);
    background: color-mix(in oklab, var(--surface-subtle) 65%, transparent);
    overflow-x: auto;
  }

  .sp__scope {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.24rem 0.68rem;
    border: 1px solid transparent;
    border-radius: 999px;
    background: transparent;
    color: var(--text-color-muted);
    font-size: 0.76rem;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.14s cubic-bezier(0.2, 0, 0, 1);
  }

  .sp__scope span {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.68rem;
  }

  .sp__scope:hover {
    color: var(--text-color);
    background: var(--surface-raised);
  }

  .sp__scope.is-active {
    border-color: color-mix(in oklab, var(--primary-color) 32%, transparent);
    background: var(--surface-raised);
    color: var(--primary-color);
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
  }

  .sp__split {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-height: 17rem;
    max-height: min(25rem, 58dvh);
    overflow: hidden;
  }

  @media (min-width: 720px) {
    .sp__split {
      grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.95fr);
    }
  }

  .sp__list {
    overflow-y: auto;
    padding: 0.45rem;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .sp__row {
    display: flex;
    align-items: center;
    gap: 0.68rem;
    width: 100%;
    padding: 0.56rem 0.72rem;
    border: 0;
    border-radius: 0.62rem;
    background: transparent;
    color: var(--text-color);
    text-align: left;
    cursor: pointer;
    transition: background-color 0.12s cubic-bezier(0.2, 0, 0, 1);
  }

  .sp__row.is-selected,
  .sp__row:hover {
    background: color-mix(in oklab, var(--primary-color) 11%, transparent);
  }

  .sp__row-icon {
    flex: none;
    font-size: 1rem;
    color: var(--text-color-muted);
  }

  .sp__row.is-selected .sp__row-icon {
    color: var(--primary-color);
  }

  .sp__row-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  .sp__row-title {
    font-size: 0.86rem;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sp__row-sub {
    font-size: 0.72rem;
    color: var(--text-color-subtle);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sp__row-badge {
    flex: none;
    font-size: 0.66rem;
    padding: 0.12rem 0.44rem;
    border-radius: 999px;
    background: var(--surface-subtle);
    color: var(--text-color-muted);
  }

  .sp__row--deep {
    margin-top: 0.25rem;
    border-top: var(--hairline);
    border-radius: 0.5rem;
  }

  .sp__preview {
    display: none;
    flex-direction: column;
    gap: 0.65rem;
    padding: 1.15rem 1.2rem;
    border-left: var(--hairline);
    background: color-mix(in oklab, var(--surface-subtle) 55%, transparent);
    overflow-y: auto;
  }

  @media (min-width: 720px) {
    .sp__preview {
      display: flex;
    }
  }

  .sp__preview-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.72rem;
    color: var(--text-color-subtle);
  }

  .sp__preview-cat {
    padding: 0.14rem 0.52rem;
    border-radius: 999px;
    background: color-mix(in oklab, var(--primary-color) 12%, transparent);
    color: var(--primary-color);
    font-weight: 600;
  }

  .sp__preview-title {
    margin: 0;
    font-family: var(--font-serif, Georgia, "Noto Serif SC", serif);
    font-size: 1.05rem;
    font-weight: 600;
    line-height: 1.4;
    color: var(--text-color);
  }

  .sp__preview-summary {
    margin: 0;
    font-size: 0.8rem;
    line-height: 1.65;
    color: var(--text-color-muted);
  }

  .sp__preview-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    font-size: 0.72rem;
    color: var(--text-color-subtle);
    font-variant-numeric: tabular-nums;
  }

  .sp__preview-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }

  .sp__preview-tags span {
    font-size: 0.7rem;
    padding: 0.14rem 0.5rem;
    border-radius: 999px;
    border: var(--hairline);
    background: var(--surface-raised);
    color: var(--text-color-muted);
  }

  .sp__preview-action {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin: auto 0;
  }

  .sp__preview-action-icon {
    font-size: 1.75rem;
    color: var(--primary-color);
  }

  .sp__preview-cta {
    margin-top: auto;
    padding-top: 0.65rem;
    border-top: var(--hairline);
    font-size: 0.72rem;
    color: var(--text-color-subtle);
  }

  .sp__fulltext-body {
    padding: 0.9rem 1rem;
    overflow-y: auto;
    max-height: min(26rem, 58dvh);
  }

  .sp__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 2.2rem 1rem;
    text-align: center;
    font-size: 0.84rem;
    color: var(--text-color-muted);
  }

  .sp__fallback-btn,
  .sp__retry {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.85rem;
    border: var(--hairline);
    border-radius: 999px;
    background: var(--surface-raised);
    color: var(--primary-color);
    font-size: 0.78rem;
    cursor: pointer;
  }

  .sp__footer {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.52rem 1rem;
    border-top: var(--hairline);
    background: color-mix(in oklab, var(--surface-subtle) 72%, transparent);
    font-size: 0.7rem;
    color: var(--text-color-subtle);
  }

  .sp__footer kbd,
  .sp__preview-cta kbd {
    display: inline-block;
    padding: 0.08rem 0.32rem;
    margin-inline: 0.1rem;
    border: var(--hairline);
    border-radius: 0.28rem;
    background: var(--surface-raised);
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.65rem;
    color: var(--text-color-muted);
  }

  .sp__footer-right {
    margin-left: auto;
    font-weight: 500;
  }

  :global(pagefind-input),
  :global(pagefind-results),
  :global(pagefind-summary) {
    --pf-text: var(--text-color);
    --pf-text-secondary: var(--text-color-muted);
    --pf-text-muted: var(--text-color-subtle);
    --pf-background: var(--surface-raised);
    --pf-border: var(--border-color);
    --pf-border-focus: var(--primary-color);
    --pf-hover: var(--surface-subtle);
    --pf-mark: color-mix(in oklab, var(--primary-color) 18%, transparent);
  }

  @media (prefers-reduced-motion: reduce) {
    .spotlight[open] {
      animation: none;
    }
  }
</style>
