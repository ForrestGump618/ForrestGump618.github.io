<script lang="ts">
  import { onMount } from "svelte";
  import SearchPage from "@/components/search/SearchPage.svelte";
  import { initTheme, toggleThemeWithTransition, type ThemeMode } from "@/toolkit/ui/theme";
  import { computeScrollProgress } from "@/toolkit/ui/scrollProgress";
  import { createScrollHeightCache } from "@/toolkit/ui/scrollHeightCache";

  interface NavDropboxItem {
    href: string;
    text: string;
  }

  interface NavItem {
    href?: string;
    text: string;
    dropbox?: {
      enable?: boolean;
      items?: NavDropboxItem[];
    };
  }

  let { name, navLinks = [], path }: {
    name: string;
    navLinks?: NavItem[];
    path: string;
  } = $props();

  function readBootTheme(): ThemeMode {
    if (typeof document === "undefined") return "light";
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  function readBootMenu(): boolean {
    if (typeof document === "undefined") return false;
    return document.querySelector(".site-header")?.classList.contains("is-open") === true;
  }

  // 必须在 Svelte 绑定事件之前交还控制权（onMount 太晚）：
  // 否则水合瞬间的点击会被 boot 脚本与 island 各处理一次，开关原地不动
  if (typeof document !== "undefined") {
    const bootHeader = document.querySelector<HTMLElement>(".site-header");
    if (bootHeader) bootHeader.dataset.hydrated = "true";
  }

  let isDark = $state<ThemeMode>(readBootTheme());
  let ready = $state(typeof document !== "undefined");
  let scrolled = $state(false);
  // 水合前由 Layout 的内联 boot 脚本接管开关，这里直接采纳 DOM 现状，避免水合瞬间回弹
  let menuOpen = $state(readBootMenu());
  const bootDropdown = typeof document === "undefined" ? undefined : document.querySelector<HTMLElement>(".site-header")?.dataset.dropdown;
  let dropdown = $state<string | undefined>(bootDropdown || undefined);
  let mobileExpanded = $state<string | undefined>(
    typeof document === "undefined" ? undefined : document.querySelector<HTMLElement>(".site-header")?.dataset.mobileExpanded,
  );
  let pinned = Boolean(bootDropdown);
  let closeTimer: number | undefined;
  let drawer = $state<HTMLElement>();
  let menuToggle = $state<HTMLButtonElement>();
  let desktopNav = $state<HTMLElement>();
  let progressEl = $state<HTMLElement>();
  let searchPanel = $state<ReturnType<typeof SearchPage>>();
  let shortcutHint = $state("Ctrl K");
  // 滑动悬停胶囊：跟随当前悬停/聚焦的导航项
  let pillX = $state(0);
  let pillW = $state(0);
  let pillVisible = $state(false);

  function movePill(target: HTMLElement | null) {
    if (!target || !desktopNav) return;
    const navRect = desktopNav.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    pillX = rect.left - navRect.left;
    pillW = rect.width;
    pillVisible = true;
  }

  function hidePill() {
    pillVisible = false;
  }

  const normalize = (url: string) => url.replace(/(?:index\.html)?\/?$/, "/");
  const isActive = (href?: string) => {
    if (!href) return false;
    const target = normalize(href);
    const current = normalize(path);
    return target === "/" ? current === "/" : current.startsWith(target);
  };

  function closeDropdown() {
    window.clearTimeout(closeTimer);
    dropdown = undefined;
    pinned = false;
  }

  function leaveGroup(item: string, event: PointerEvent) {
    if (pinned || event.pointerType !== "mouse" || dropdown !== item) return;
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(closeDropdown, 160);
  }

  function showDropdown(item: string, pointerType: string) {
    window.clearTimeout(closeTimer);
    if (pointerType !== "mouse" || dropdown === item) return;
    pinned = false;
    dropdown = item;
  }

  function toggleDropdown(item: string) {
    window.clearTimeout(closeTimer);
    if (dropdown === item && pinned) {
      closeDropdown();
      return;
    }
    dropdown = item;
    pinned = true;
  }

  function closeMenu() {
    menuOpen = false;
  }

  function onPointerDown(event: PointerEvent) {
    if (!(event.target instanceof Node)) return;
    if (!drawer?.contains(event.target) && !menuToggle?.contains(event.target)) {
      closeMenu();
    }
    if (!desktopNav?.contains(event.target)) closeDropdown();
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.key !== "Escape") return;
    if (menuOpen) {
      closeMenu();
      menuToggle?.focus({ preventScroll: true });
    }
    if (dropdown) {
      const trigger = desktopNav?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]');
      const group = trigger?.closest(".site-nav__group");
      if (group?.contains(document.activeElement)) trigger?.focus({ preventScroll: true });
      closeDropdown();
    }
  }

  onMount(() => {
    isDark = initTheme(document, window);
    if (/Mac|iPhone|iPad/i.test(navigator.platform)) {
      shortcutHint = "⌘K";
    }
    let frame = 0;
    const heightCache = createScrollHeightCache(document, window);
    // 原生滚动驱动动画可用时，进度条完全交给 CSS（见下方 @supports），这里不再每帧写样式
    const nativeProgress =
      CSS.supports("animation-timeline", "scroll()") &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function onScroll() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        scrolled = window.scrollY > 8;
        if (progressEl && !nativeProgress) {
          const progress = computeScrollProgress(
            window.scrollY,
            heightCache.get(),
            window.innerHeight,
          );
          progressEl.style.transform = `scaleX(${progress})`;
        }
        frame = 0;
      });
    }
    const desktop = window.matchMedia("(min-width: 900px)");
    function onResize() {
      closeMenu();
      closeDropdown();
      hidePill();
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    desktop.addEventListener("change", onResize);
    return () => {
      window.clearTimeout(closeTimer);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      desktop.removeEventListener("change", onResize);
      heightCache.destroy();
    };
  });
</script>

<svelte:window onpointerdown={onPointerDown} onkeydown={onKeydown} />

<header class="site-header" class:is-scrolled={scrolled} class:is-open={menuOpen}>
  <div class="site-header__inner">
    <a class="wordmark" href="/" onclick={closeMenu} aria-label={`${name} 首页`}>
      <span class="wordmark__name">{name}</span>
      <span class="wordmark__dot" aria-hidden="true"></span>
    </a>

    <nav
      class="site-nav"
      aria-label="主导航"
      bind:this={desktopNav}
      onpointerleave={hidePill}
      onfocusout={(event) => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
          hidePill();
        }
      }}
    >
      <span
        class="site-nav__pill"
        class:is-visible={pillVisible}
        style={`--pill-x:${pillX}px;--pill-w:${pillW}px`}
        aria-hidden="true"
      ></span>
      {#each navLinks as item, index (item.text)}
        {@const hasMenu = item.dropbox?.enable && (item.dropbox.items?.length ?? 0) > 0}
        {#if hasMenu}
          {@const expanded = dropdown === item.text}
          {@const groupActive = isActive(item.href) || (item.dropbox?.items ?? []).some((sub) => isActive(sub.href))}
          <div
            class="site-nav__group"
            role="group"
            onpointerenter={(event) => {
              showDropdown(item.text, event.pointerType);
              if (event.pointerType === "mouse") movePill(event.currentTarget);
            }}
            onpointerleave={(event) => leaveGroup(item.text, event)}
            onfocusin={(event) => {
              window.clearTimeout(closeTimer);
              movePill(event.currentTarget);
            }}
            onfocusout={(event) => {
              if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
                closeDropdown();
              }
            }}
          >
            {#if item.href}
              <a class="site-nav__link" href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                class:is-active={groupActive}>{item.text}</a>
              <button
                class="site-nav__toggle"
                type="button"
                disabled={!ready}
                aria-label={`${item.text}子菜单`}
                aria-controls={`nav-dropdown-${index}`}
                aria-expanded={expanded}
                onclick={() => toggleDropdown(item.text)}
              >
                <span class="i-ri-arrow-down-s-line" aria-hidden="true"></span>
              </button>
            {:else}
              <button
                class="site-nav__link site-nav__link--trigger"
                type="button"
                disabled={!ready}
                class:is-active={groupActive}
                aria-controls={`nav-dropdown-${index}`}
                aria-expanded={expanded}
                onclick={() => toggleDropdown(item.text)}
              >
                {item.text}
                <span class="i-ri-arrow-down-s-line site-nav__chevron" class:is-open={expanded} aria-hidden="true"></span>
              </button>
            {/if}
            <div
              class="site-nav__dropdown"
              class:is-visible={expanded}
              inert={!expanded}
              id={`nav-dropdown-${index}`}
            >
              {#each item.dropbox?.items ?? [] as sub (sub.text)}
                <a class="site-nav__sublink" href={sub.href}
                  aria-current={isActive(sub.href) ? "page" : undefined}
                  class:is-active={isActive(sub.href)}>{sub.text}</a>
              {/each}
            </div>
          </div>
        {:else}
          <a
            class="site-nav__link"
            class:is-active={isActive(item.href)}
            href={item.href ?? "#"}
            aria-current={isActive(item.href) ? "page" : undefined}
            onpointerenter={(event) => {
              if (event.pointerType === "mouse") movePill(event.currentTarget);
            }}
            onfocusin={(event) => movePill(event.currentTarget)}
          >
            {item.text}
          </a>
        {/if}
      {/each}
    </nav>

    <div class="site-tools">
      <button
        id="search"
        class="tool-btn tool-btn--search"
        type="button"
        aria-label={`搜索 ${shortcutHint}`}
        aria-haspopup="dialog"
        aria-controls="site-search"
        aria-keyshortcuts="Control+K Meta+K"
        title={`搜索与命令面板（${shortcutHint}）`}
        disabled={!ready}
        onclick={(event) => {
          searchPanel?.openSearch(event.currentTarget);
        }}
      >
        <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.8" cy="8.8" r="5.6" fill="none" stroke="currentColor" stroke-width="1.5" />
          <path d="M12.9 12.9l4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
        <span class="tool-btn__label">搜索</span>
        <kbd class="tool-btn__kbd" aria-hidden="true">{shortcutHint}</kbd>
      </button>

      <button
        class="tool-btn"
        type="button"
        data-theme-toggle
        aria-label={isDark === "dark" ? "切换到浅色模式" : "切换到深色模式"}
        title="切换主题"
        disabled={!ready}
        onclick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const x = event.clientX || rect.left + rect.width / 2;
          const y = event.clientY || rect.top + rect.height / 2;
          isDark = toggleThemeWithTransition(document, window, isDark, { x, y });
        }}
      >
        {#key isDark}
          <span class="tool-btn__theme-icon">
            {#if isDark === "dark"}
          <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="3.6" fill="none" stroke="currentColor" stroke-width="1.4" />
            <path
              d="M10 2.2v1.8M10 16v1.8M2.2 10h1.8M16 10h1.8M4.5 4.5l1.3 1.3M14.2 14.2l1.3 1.3M15.5 4.5l-1.3 1.3M5.8 14.2l-1.3 1.3"
              fill="none"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
            />
          </svg>
        {:else}
          <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M16.2 12.4A6.8 6.8 0 017.6 3.8a6.9 6.9 0 108.6 8.6z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linejoin="round"
            />
          </svg>
            {/if}
          </span>
        {/key}
      </button>

      <button
        class="tool-btn tool-btn--menu"
        type="button"
        aria-label={menuOpen ? "关闭菜单" : "打开菜单"}
        aria-expanded={menuOpen}
        aria-controls="mobile-drawer"
        disabled={!ready}
        bind:this={menuToggle}
        onclick={() => (menuOpen = !menuOpen)}
      >
        <svg
          class="menu-icon"
          class:is-open={menuOpen}
          width="18"
          height="18"
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <path class="menu-icon__top" d="M3 6h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          <path class="menu-icon__mid" d="M3 10h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          <path class="menu-icon__bot" d="M3 14h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
      </button>
    </div>
  </div>

  <div class="mobile-scrim" aria-hidden="true"></div>
  <div class="mobile-drawer" id="mobile-drawer" inert={!menuOpen} bind:this={drawer}>
      <nav class="mobile-nav" aria-label="移动端导航">
        {#each navLinks as item, index (item.text)}
          <div class="mobile-nav__group" style={`--i:${index}`}>
            {#if item.href}
              <a
                class="mobile-nav__link"
                class:is-active={isActive(item.href)}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                onclick={closeMenu}
              >
                {item.text}
              </a>
            {:else}
              <p class="mobile-nav__label">{item.text}</p>
            {/if}
            {#if item.dropbox?.enable && (item.dropbox.items?.length ?? 0) > 0}
              {@const expanded = index === 0 || mobileExpanded === item.text}
              {#if index>0}
                <button class="mobile-nav__expand" data-group={item.text} type="button" aria-label={item.text+"子菜单"} aria-expanded={expanded} aria-controls={"mobile-sub-"+index} onclick={()=>mobileExpanded=expanded?undefined:item.text}>
                  <span aria-hidden="true">＋</span>
                </button>
              {/if}
              <div class="mobile-nav__sub" id={"mobile-sub-"+index} hidden={!expanded}>
                {#each (item.dropbox.items ?? []).filter(sub=>sub.href!==item.href) as sub (sub.text)}
                  <a class="mobile-nav__sublink" href={sub.href} class:is-active={isActive(sub.href)} aria-current={isActive(sub.href) ? "page" : undefined} onclick={closeMenu}>
                    {sub.text}
                  </a>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </nav>
  </div>

  <span class="site-header__progress" bind:this={progressEl} aria-hidden="true"></span>
</header>

<SearchPage bind:this={searchPanel} onOpen={() => { closeMenu(); closeDropdown(); }} />

<style>
  .mobile-nav__group{display:grid;grid-template-columns:1fr auto}
  .mobile-nav__sub{grid-column:1/-1}
  .mobile-nav__sub[hidden]{display:none}
  .mobile-nav__expand{background:none;color:inherit;border:0;min-width:3rem;min-height:3rem;font-size:1.3rem;cursor:pointer}
  .mobile-nav__expand span{display:block;transition:transform var(--dur-2) var(--ease-out)}
  .mobile-nav__expand[aria-expanded="true"] span{transform:rotate(45deg);color:var(--primary-color)}
  @media(prefers-reduced-motion:no-preference){
    .mobile-nav__sub:not([hidden]){animation:open-links var(--dur-3) var(--ease-out)}
    @keyframes open-links{from{opacity:.3;transform:translateY(-5px)}}
  }
  .site-header__progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 2px;
    background: var(--gradient-brand);
    transform: scaleX(0);
    transform-origin: 0 50%;
    pointer-events: none;
  }

  /* 阅读进度：优先用原生滚动驱动动画（合成器线程，零 JS）；
     animation-timeline 必须写在 animation 简写之后 */
  @media (prefers-reduced-motion: no-preference) {
    @supports (animation-timeline: scroll()) {
      @keyframes site-header-progress {
        from {
          transform: scaleX(0);
        }

        to {
          transform: scaleX(1);
        }
      }

      .site-header__progress {
        animation: site-header-progress auto linear;
        animation-timeline: scroll(root block);
      }
    }
  }

  .tool-btn__theme-icon {
    display: inline-flex;
    animation: theme-icon-in var(--dur-2, 0.2s) var(--ease-out, ease-out);
  }

  /* 汉堡 → X 形变：同一路径组过渡，可中途反向 */
  .menu-icon path {
    transform-box: view-box;
    transform-origin: 10px 10px;
    transition:
      transform var(--dur-2, 0.2s) var(--ease-spring, ease-out),
      opacity var(--dur-1, 0.12s) var(--ease-out, ease-out);
  }

  .menu-icon.is-open .menu-icon__top {
    transform: translateY(4px) rotate(45deg);
  }

  .menu-icon.is-open .menu-icon__mid {
    opacity: 0;
    transform: scaleX(0.4);
  }

  .menu-icon.is-open .menu-icon__bot {
    transform: translateY(-4px) rotate(-45deg);
  }

  .wordmark {
    display: inline-flex;
    align-items: baseline;
    gap: 0.18rem;
  }

  /* 触屏：把可点区域补到 ≥24px（WCAG 2.2 最小目标尺寸） */
  @media (pointer: coarse) {
    .wordmark {
      align-items: center;
      min-height: 1.75rem;
    }
  }

  .wordmark__dot {
    width: 0.32rem;
    height: 0.32rem;
    border-radius: var(--radius-full, 999px);
    background: var(--primary-color);
    transition: transform var(--dur-spring, 0.3s) var(--ease-spring, ease-out);
  }

  .wordmark:hover .wordmark__dot,
  .wordmark:focus-visible .wordmark__dot {
    transform: scale(1.5);
  }

  @media (prefers-reduced-motion: reduce) {
    .menu-icon path,
    .wordmark__dot {
      transition: none;
    }
  }

  @keyframes theme-icon-in {
    from {
      opacity: 0;
      transform: rotate(-90deg) scale(0.6);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tool-btn__theme-icon {
      animation: none;
    }
  }
</style>
