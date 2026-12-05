<script lang="ts">
  import { onMount } from "svelte";
  import { createScrollHeightCache, type ScrollHeightCache } from "@/toolkit/ui/scrollHeightCache";
  import type { ShokaXThemeConfig } from "@/toolkit/themeConfig";

  interface Props {
    nyxPlayer?: ShokaXThemeConfig["nyxPlayer"];
  }

  let { nyxPlayer }: Props = $props();

  let scrollPercent = $state(0);
  let hasComments = $state(false);
  let isVisible = $state(false);
  let hydrated = $state(false);
  let heightCache: ScrollHeightCache | null = null;

  const clampedPercent = $derived(Math.max(0, Math.min(100, Math.round(scrollPercent))));
  const ringCircumference = 2 * Math.PI * 16;
  const ringOffset = $derived(ringCircumference * (1 - clampedPercent / 100));
  const nyxEnabled = $derived(
    Boolean(nyxPlayer?.enable && nyxPlayer.urls && nyxPlayer.urls.length > 0),
  );

  const updateScrollPercent = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollHeight =
      (heightCache?.get() ?? document.documentElement.scrollHeight) - window.innerHeight;
    scrollPercent = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    // 顶部首屏不显示悬浮工具栏，避免遮挡内容与页脚；滚过 240px 后平滑显现
    isVisible = scrollTop > 240;
  };

  const updateHasComments = () => {
    hasComments = Boolean(document.querySelector("#comments"));
  };

  const scrollBehavior = (): ScrollBehavior =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: scrollBehavior(),
    });
  };

  const scrollToComments = () => {
    const target = document.querySelector("#comments");
    if (!target) {
      return;
    }
    target.scrollIntoView({
      behavior: scrollBehavior(),
      block: "start",
    });
  };

  const initializeNyxPlayer = async () => {
    if (
      typeof window === "undefined" ||
      typeof document === "undefined" ||
      !nyxEnabled
    ) {
      return;
    }
    const player = document.querySelector("#player") as HTMLElement | null;
    const showBtn = document.querySelector("#nyx-show-btn");
    if (!player || !showBtn || player.dataset.nyxInited === "true") {
      return;
    }
    await import("nyx-player/style");
    const { initPlayer } = await import("nyx-player");
    initPlayer(
      "#player",
      "#nyx-show-btn",
      nyxPlayer?.urls || [],
      "#nyx-play-btn",
      nyxPlayer?.darkModeTarget || ':root[data-theme="dark"]',
      nyxPlayer?.preset || "shokax",
    );
    player.dataset.nyxInited = "true";
  };

  onMount(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    hydrated = true;
    heightCache = createScrollHeightCache(document, window);
    updateScrollPercent();
    updateHasComments();
    void initializeNyxPlayer();

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        updateScrollPercent();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    let observer: MutationObserver | null = null;
    if (!hasComments) {
      observer = new MutationObserver(() => {
        updateHasComments();
        if (hasComments) {
          observer?.disconnect();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer?.disconnect();
      heightCache?.destroy();
      heightCache = null;
    };
  });
</script>

<aside
  class="floating-toolbar"
  class:is-hidden={!isVisible}
  inert={!isVisible}
  aria-label="页面快捷工具"
  data-hydrated={hydrated ? "true" : undefined}
>
  <button
    type="button"
    class="tool-btn tool-btn--top"
    data-back-to-top
    onclick={scrollToTop}
    aria-label={`返回顶部（已阅读 ${clampedPercent}%）`}
    title={`返回顶部（${clampedPercent}%）`}
  >
    <svg class="progress-ring" viewBox="0 0 38 38" aria-hidden="true">
      <circle class="progress-ring__track" cx="19" cy="19" r="16" />
      <circle
        class="progress-ring__fill"
        cx="19"
        cy="19"
        r="16"
        stroke-dasharray={ringCircumference}
        stroke-dashoffset={ringOffset}
      />
    </svg>
    <i class="i-ri-arrow-up-line" aria-hidden="true"></i>
  </button>

  {#if hasComments}
    <button
      type="button"
      class="tool-btn"
      onclick={scrollToComments}
      aria-label="前往评论区"
      title="前往评论区"
    >
      <i class="i-ri-chat-1-line" aria-hidden="true"></i>
    </button>
  {/if}

  {#if nyxEnabled}
    <button id="nyx-show-btn" type="button" class="tool-btn" aria-label="显示或隐藏播放器">
      <i class="i-ri-music-2-line" aria-hidden="true"></i>
    </button>
    <button id="nyx-play-btn" type="button" class="tool-btn" aria-label="播放或暂停">
      <i class="i-ri-play-circle-line" aria-hidden="true"></i>
    </button>
  {/if}
</aside>

{#if nyxEnabled}
  <div id="player"></div>
{/if}

<style>
  .floating-toolbar {
    position: fixed;
    right: max(1rem, env(safe-area-inset-right));
    bottom: max(1.25rem, env(safe-area-inset-bottom));
    z-index: var(--z-floating);
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    padding: 0.32rem;
    border-radius: var(--radius-full);
    background: var(--glass-fill-strong);
    color: var(--text-color);
    border: 1px solid var(--glass-edge);
    box-shadow:
      inset 0 1px 0 0 var(--glass-rim),
      0 8px 24px rgba(15, 23, 42, 0.08);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
    backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
    transition:
      transform var(--dur-2, 0.2s) var(--ease-out, ease),
      opacity var(--dur-2, 0.2s) var(--ease-out, ease);
  }

  .floating-toolbar.is-hidden {
    transform: translateY(0.75rem) scale(0.95);
    opacity: 0;
    pointer-events: none;
  }

  .tool-btn {
    position: relative;
    inline-size: 2.375rem;
    block-size: 2.375rem;
    border-radius: 50%;
    border: none;
    background: transparent;
    color: var(--text-color-muted);
    cursor: pointer;
    display: grid;
    place-items: center;
    padding: 0;
    transition:
      color var(--dur-1, 0.15s) var(--ease-out, ease),
      background-color var(--dur-1, 0.15s) var(--ease-out, ease),
      transform var(--dur-1, 0.15s) var(--ease-press, ease);
  }

  .tool-btn i {
    font-size: 1.05rem;
    position: relative;
    z-index: 1;
  }

  .tool-btn:hover,
  .tool-btn:focus-visible {
    color: var(--primary-color);
    background: color-mix(in oklab, var(--primary-color) 11%, transparent);
    transform: translateY(-1px);
  }

  .tool-btn:active {
    transform: scale(0.92);
  }

  .progress-ring {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
    pointer-events: none;
  }

  .progress-ring__track {
    fill: none;
    stroke: var(--border-color-muted, rgba(148, 163, 184, 0.25));
    stroke-width: 2;
  }

  .progress-ring__fill {
    fill: none;
    stroke: var(--primary-color);
    stroke-width: 2.2;
    stroke-linecap: round;
    transition: stroke-dashoffset 0.12s linear;
  }

  @media (max-width: 767px) {
    .floating-toolbar {
      right: 0.75rem;
      bottom: max(0.9rem, env(safe-area-inset-bottom));
      padding: 0.25rem;
    }

    .tool-btn {
      inline-size: 2.5rem;
      block-size: 2.5rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .floating-toolbar,
    .tool-btn,
    .progress-ring__fill {
      transition: none;
    }
  }
</style>
