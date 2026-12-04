<script lang="ts">
  /**
   * 全站页头：细长的仪器式导航条。
   * - 桌面：字标（含波形符号）+ 主导航（文章 / 更多为下拉）+ 命令面板触发 + 主题切换
   * - 移动：字标 + 工具按钮，展开为整块抽屉导航
   *
   * 契约（E2E 依赖，勿改）：
   * - #search 按钮：命令面板由 SearchPage 监听该选择器
   * - nav[aria-label="主导航"] / nav[aria-label="移动端导航"]
   * - 主题按钮的可访问名为「切换到深色模式 / 切换到浅色模式」
   * - 移动端菜单按钮的可访问名为「打开菜单 / 关闭菜单」
   */
  import { onMount } from "svelte";
  import {
    initTheme,
    toggleThemeWithTransition,
    type ThemeMode,
  } from "@/toolkit/ui/theme";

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

  interface Props {
    name: string;
    navLinks?: NavItem[];
    clickToggleCallback?: () => void;
    onSearch?: () => void;
  }

  let { name, navLinks = [], clickToggleCallback, onSearch }: Props = $props();

  let isDark = $state<ThemeMode>("light");
  let scrolled = $state(false);
  let menuOpen = $state(false);
  let openGroup = $state<string | null>(null);
  let currentPath = $state("/");

  const normalize = (path: string) => {
    if (!path) return "/";
    const cleaned = path.replace(/(index\.html)?\/?$/, "/").replace(/\/+$/, "");
    return cleaned === "" ? "/" : `${cleaned}/`;
  };

  const isActive = (href?: string) => {
    if (!href) return false;
    const target = normalize(href);
    if (target === "/") return currentPath === "/";
    return currentPath.startsWith(target);
  };

  const hasMenu = (item: NavItem) =>
    Boolean(item.dropbox?.enable && (item.dropbox.items?.length ?? 0) > 0);

  const closeMenu = () => {
    menuOpen = false;
    openGroup = null;
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  };

  onMount(() => {
    isDark = initTheme(document, window);
    currentPath = normalize(window.location.pathname);
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        scrolled = window.scrollY > 8;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeydown);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeydown);
    };
  });

  const switchTheme = (event: MouseEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    const rect = target?.getBoundingClientRect();
    isDark = toggleThemeWithTransition(
      document,
      window,
      isDark,
      rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined,
    );
  };

  const handleSearch = () => {
    onSearch?.();
    closeMenu();
  };

  const handleBrandClick = () => {
    clickToggleCallback?.();
    closeMenu();
  };

  const toggleGroup = (text: string) => {
    openGroup = openGroup === text ? null : text;
  };
</script>

<header class="site-header" class:is-scrolled={scrolled} class:is-open={menuOpen}>
  <div class="site-header__inner">
    <a class="wordmark" href="/" onclick={handleBrandClick} aria-label={`${name} 首页`}>
      <svg class="wordmark__wave" viewBox="0 0 28 16" aria-hidden="true" focusable="false">
        <path
          d="M1 8h6l2-5 3 10 3-13 3 11 2-3h7"
          fill="none"
          stroke="currentColor"
          stroke-width="1.4"
          stroke-linecap="round"
          stroke-linejoin="round"></path>
      </svg>
      <span class="wordmark__text">
        <span class="wordmark__name">{name}</span>
        <span class="wordmark__tag">Learn · Record</span>
      </span>
    </a>

    <nav class="site-nav" aria-label="主导航">
      {#each navLinks as item (item.text)}
        {@const menu = hasMenu(item)}
        {#if menu}
          <div class="site-nav__group" class:is-open={openGroup === item.text}>
            {#if item.href}
              <a
                class="site-nav__link"
                class:is-active={isActive(item.href)}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                {item.text}
                <svg class="site-nav__chevron" width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
                  <path d="M2 4l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
                </svg>
              </a>
            {:else}
              <button
                class="site-nav__link site-nav__trigger"
                type="button"
                aria-expanded={openGroup === item.text}
                onclick={() => toggleGroup(item.text)}
              >
                {item.text}
                <svg class="site-nav__chevron" width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
                  <path d="M2 4l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
                </svg>
              </button>
            {/if}
            <div class="site-nav__dropdown">
              {#each item.dropbox?.items ?? [] as sub (sub.text)}
                <a class="site-nav__sublink" href={sub.href} class:is-active={isActive(sub.href)}>
                  {sub.text}
                </a>
              {/each}
            </div>
          </div>
        {:else}
          <a
            class="site-nav__link"
            class:is-active={isActive(item.href)}
            href={item.href ?? "#"}
            aria-current={isActive(item.href) ? "page" : undefined}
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
        aria-label="搜索文章"
        title="搜索或执行命令（Ctrl / ⌘ + K）"
        onclick={handleSearch}
      >
        <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.8" cy="8.8" r="5.6" fill="none" stroke="currentColor" stroke-width="1.5" />
          <path d="M12.9 12.9l4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
        <kbd class="tool-btn__kbd">⌘K</kbd>
      </button>

      <button
        class="tool-btn"
        type="button"
        aria-label={isDark === "dark" ? "切换到浅色模式" : "切换到深色模式"}
        title="切换主题"
        onclick={switchTheme}
      >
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
      </button>

      <button
        class="tool-btn tool-btn--menu"
        type="button"
        aria-label={menuOpen ? "关闭菜单" : "打开菜单"}
        aria-expanded={menuOpen}
        onclick={() => (menuOpen = !menuOpen)}
      >
        {#if menuOpen}
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        {:else}
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 6h14M3 10h14M3 14h9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        {/if}
      </button>
    </div>
  </div>

  {#if menuOpen}
    <div class="mobile-drawer">
      <nav class="mobile-nav" aria-label="移动端导航">
        {#each navLinks as item (item.text)}
          <div class="mobile-nav__group">
            {#if item.href}
              <a
                class="mobile-nav__link"
                class:is-active={isActive(item.href)}
                href={item.href}
                onclick={closeMenu}
              >
                {item.text}
              </a>
            {:else}
              <span class="mobile-nav__link mobile-nav__label">{item.text}</span>
            {/if}
            {#if hasMenu(item)}
              <div class="mobile-nav__sub">
                {#each item.dropbox?.items ?? [] as sub (sub.text)}
                  <a class="mobile-nav__sublink" href={sub.href} class:is-active={isActive(sub.href)} onclick={closeMenu}>
                    {sub.text}
                  </a>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </nav>
    </div>
  {/if}
</header>

<style>
  .site-header {
    position: sticky;
    top: 0;
    z-index: var(--z-floating, 80);
    width: 100%;
    border-bottom: 1px solid transparent;
    background: color-mix(in oklab, var(--surface-page) 88%, transparent);
    backdrop-filter: blur(10px) saturate(120%);
    -webkit-backdrop-filter: blur(10px) saturate(120%);
    transition:
      border-color var(--dur-3) var(--ease-out),
      background var(--dur-3) var(--ease-out);
  }

  .site-header.is-scrolled {
    border-bottom-color: var(--border-color);
    background: color-mix(in oklab, var(--surface-page) 94%, transparent);
  }

  .site-header__inner {
    display: flex;
    align-items: center;
    gap: clamp(1rem, 3vw, 2.5rem);
    max-width: var(--container-wide);
    margin: 0 auto;
    padding: 0 var(--gutter);
    min-height: var(--nav-height);
  }

  /* ---------- 字标 ---------- */
  .wordmark {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    text-decoration: none;
    color: inherit;
    line-height: 1.05;
  }

  .wordmark__wave {
    width: 1.75rem;
    height: 1rem;
    color: var(--signal);
    overflow: visible;
  }

  .wordmark__wave path {
    stroke-dasharray: 60;
    stroke-dashoffset: 0;
    transition: stroke-dashoffset var(--dur-5) var(--ease-out);
  }

  .wordmark:hover .wordmark__wave path {
    animation: wordmark-trace 900ms var(--ease-out);
  }

  @keyframes wordmark-trace {
    from {
      stroke-dashoffset: 60;
    }
    to {
      stroke-dashoffset: 0;
    }
  }

  .wordmark__text {
    display: inline-flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  .wordmark__name {
    font-family: var(--font-display);
    font-size: 1.3rem;
    font-weight: var(--weight-semibold);
    letter-spacing: 0.01em;
  }

  .wordmark__tag {
    font-family: var(--font-mono);
    font-size: 0.55rem;
    font-weight: var(--weight-medium);
    letter-spacing: var(--tracking-kicker);
    text-transform: uppercase;
    color: var(--text-color-muted);
  }

  /* ---------- 主导航 ---------- */
  .site-nav {
    display: none;
    align-items: center;
    gap: clamp(0.35rem, 1.4vw, 1.15rem);
    margin-left: auto;
  }

  .site-nav__link,
  .site-nav__sublink {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    padding: 0.42rem 0.15rem;
    color: var(--text-color-muted);
    font-size: 0.855rem;
    font-weight: 450;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--dur-2) var(--ease-out);
  }

  .site-nav__trigger {
    background: none;
    border: 0;
    font: inherit;
  }

  .site-nav__link::after,
  .site-nav__sublink::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0.12rem;
    height: 1px;
    background: currentColor;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform var(--dur-3) var(--ease-out);
  }

  .site-nav__link:hover,
  .site-nav__link.is-active,
  .site-nav__sublink:hover,
  .site-nav__sublink.is-active {
    color: var(--text-color);
  }

  .site-nav__link:hover::after,
  .site-nav__link.is-active::after {
    transform: scaleX(1);
  }

  .site-nav__link.is-active::after {
    background: var(--signal);
  }

  .site-nav__group {
    position: relative;
  }

  .site-nav__chevron {
    opacity: 0.55;
    transition: transform var(--dur-2) var(--ease-out);
  }

  .site-nav__group:hover .site-nav__chevron,
  .site-nav__group.is-open .site-nav__chevron {
    transform: rotate(180deg);
  }

  .site-nav__dropdown {
    position: absolute;
    top: calc(100% + 0.35rem);
    left: 50%;
    display: flex;
    flex-direction: column;
    min-width: 8.5rem;
    padding: 0.35rem;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
    background: var(--surface-raised);
    box-shadow: var(--shadow-md);
    opacity: 0;
    visibility: hidden;
    transform: translate(-50%, -4px);
    transition:
      opacity var(--dur-2) var(--ease-out),
      transform var(--dur-2) var(--ease-out),
      visibility var(--dur-2);
  }

  .site-nav__group:hover .site-nav__dropdown,
  .site-nav__group:focus-within .site-nav__dropdown,
  .site-nav__group.is-open .site-nav__dropdown {
    opacity: 1;
    visibility: visible;
    transform: translate(-50%, 0);
  }

  .site-nav__sublink {
    padding: 0.42rem 0.6rem;
    border-radius: calc(var(--radius-sm) - 2px);
  }

  .site-nav__sublink::after {
    display: none;
  }

  .site-nav__sublink:hover {
    background: var(--surface-subtle);
  }

  /* ---------- 工具按钮 ---------- */
  .site-tools {
    display: flex;
    align-items: center;
    gap: 0.15rem;
    margin-left: auto;
  }

  .site-nav + .site-tools {
    margin-left: 0.35rem;
  }

  .tool-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    min-width: 2.25rem;
    height: 2.25rem;
    padding: 0 0.5rem;
    border: 0;
    border-radius: var(--radius-full);
    background: transparent;
    color: var(--text-color-muted);
    cursor: pointer;
    transition:
      color var(--dur-2) var(--ease-out),
      background var(--dur-2) var(--ease-out);
  }

  .tool-btn:hover {
    color: var(--text-color);
    background: var(--surface-subtle);
  }

  .tool-btn:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  .tool-btn__kbd {
    display: none;
    padding: 0.05em 0.35em;
    border: 1px solid var(--border-color-muted);
    border-radius: var(--radius-xs);
    color: var(--text-color-subtle);
    font-family: var(--font-mono);
    font-size: 0.62rem;
    line-height: 1.5;
  }

  /* ---------- 移动端抽屉 ---------- */
  .mobile-drawer {
    border-bottom: 1px solid var(--border-color);
    background: var(--surface-raised);
  }

  .mobile-nav {
    display: flex;
    flex-direction: column;
    max-width: var(--container-wide);
    margin: 0 auto;
    padding: 0.5rem var(--gutter) 1.25rem;
  }

  .mobile-nav__group {
    border-bottom: 1px solid var(--grid-line);
  }

  .mobile-nav__group:last-child {
    border-bottom: 0;
  }

  .mobile-nav__link {
    display: block;
    padding: 0.85rem 0.15rem;
    font-size: 0.98rem;
    color: var(--text-color);
    text-decoration: none;
  }

  .mobile-nav__label {
    color: var(--text-color-subtle);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    letter-spacing: var(--tracking-kicker);
    text-transform: uppercase;
  }

  .mobile-nav__link.is-active {
    color: var(--signal);
  }

  .mobile-nav__sub {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    padding: 0 0.15rem 0.85rem;
  }

  .mobile-nav__sublink {
    padding: 0.28rem 0.65rem;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-full);
    font-size: 0.82rem;
    color: var(--text-color-muted);
    text-decoration: none;
  }

  .mobile-nav__sublink.is-active {
    color: var(--signal);
    border-color: var(--signal-line);
  }

  @media (min-width: 900px) {
    .site-nav {
      display: flex;
    }

    .tool-btn--menu {
      display: none;
    }

    .mobile-drawer {
      display: none;
    }

    .tool-btn__kbd {
      display: inline-block;
    }
  }
</style>
