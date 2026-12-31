<script lang="ts">
  import { loadSearchIndex } from "@/toolkit/posts/searchIndex";
  import { onMount } from "svelte";
  import type { SearchMetaPost } from "@/pages/search-meta.json";

  let postsBySlug = new Map<string, SearchMetaPost>();
  let fetched = false;
  let fetching: Promise<void> | null = null;

  let visible = $state(false);
  let activePost = $state<SearchMetaPost | null>(null);
  let posX = $state(0);
  let posY = $state(0);
  let placement = $state<"top" | "bottom">("bottom");

  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let currentAnchor: HTMLAnchorElement | null = null;

  async function ensureMeta() {
    if (fetched) return;
    if (fetching) return fetching;
    fetching = loadSearchIndex()
      .then((data: { posts?: SearchMetaPost[] } | null) => {
        if (data?.posts) {
          for (const item of data.posts) {
            postsBySlug.set(item.slug, item);
            postsBySlug.set(decodeURI(item.href).replace(/\/+$/, ""), item);
          }
          fetched = true;
        }
      })
      .catch(() => {})
      .finally(() => {
        fetching = null;
      });
    return fetching;
  }

  function resolvePostFromAnchor(anchor: HTMLAnchorElement): SearchMetaPost | null {
    const rawHref = anchor.getAttribute("href");
    if (!rawHref || !rawHref.startsWith("/posts/")) return null;
    const normalized = decodeURI(rawHref.split("#")[0].split("?")[0]).replace(/\/+$/, "");
    // 跳过当前正在阅读的同一篇文章
    const currentNorm = decodeURI(window.location.pathname).replace(/\/+$/, "");
    if (normalized === currentNorm) return null;
    const slug = normalized.replace(/^\/posts\//, "");
    return postsBySlug.get(slug) ?? postsBySlug.get(normalized) ?? null;
  }

  function positionCard(anchor: HTMLAnchorElement) {
    const rect = anchor.getBoundingClientRect();
    const cardWidth = Math.min(340, window.innerWidth - 24);
    const cardHeight = 168;
    let x = rect.left + Math.min(rect.width * 0.25, 48);
    if (x + cardWidth > window.innerWidth - 16) {
      x = window.innerWidth - cardWidth - 16;
    }
    x = Math.max(12, x);

    const spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow >= cardHeight + 18) {
      placement = "bottom";
      posY = rect.bottom + 10;
    } else {
      placement = "top";
      posY = Math.max(12, rect.top - cardHeight - 10);
    }
    posX = x;
  }

  function hideImmediate() {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    visible = false;
    currentAnchor = null;
  }

  function scheduleHide() {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      visible = false;
      currentAnchor = null;
    }, 110);
  }

  onMount(() => {
    const hoverCapable = window.matchMedia("(hover: hover) and (pointer: fine)");

    function onPointerOver(event: PointerEvent) {
      if (!hoverCapable.matches || event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="/posts/"]');
      if (!anchor || anchor.closest("dialog") || anchor.dataset.noPreview === "true") return;
      if (anchor === currentAnchor && (visible || showTimer !== undefined)) {
        clearTimeout(hideTimer);
        return;
      }

      clearTimeout(hideTimer);
      clearTimeout(showTimer);
      currentAnchor = anchor;

      visible = false;
      // 真正停留后才下载索引，异步完成时再次确认指针还在原链接上。
      showTimer = setTimeout(() => {
        showTimer = undefined;
        if (document.hidden || currentAnchor !== anchor || !anchor.matches(":hover")) return;
        void ensureMeta().then(() => {
          if (document.hidden || currentAnchor !== anchor || !anchor.matches(":hover")) return;
          const post = resolvePostFromAnchor(anchor);
          if (!post) return;
          activePost = post;
          positionCard(anchor);
          visible = true;
        });
      }, 240);
    }

    function onPointerOut(event: PointerEvent) {
      if (!currentAnchor) return;
      const related = event.relatedTarget instanceof Element ? event.relatedTarget : null;
      if (related?.closest(".hover-preview-card")) return;
      if (related && currentAnchor.contains(related)) return;
      if (visible) scheduleHide();
      else hideImmediate();
    }

    function onKeydown(event: KeyboardEvent) {
      if (event.key === "Escape") hideImmediate();
    }

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("pointerout", onPointerOut, { passive: true });
    document.addEventListener("visibilitychange", hideImmediate);
    document.addEventListener("pointerdown", hideImmediate, { passive: true });
    window.addEventListener("scroll", hideImmediate, { passive: true });
    window.addEventListener("keydown", onKeydown);

    return () => {
      hideImmediate();
      document.removeEventListener("visibilitychange", hideImmediate);
      document.removeEventListener("pointerdown", hideImmediate);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("scroll", hideImmediate);
      window.removeEventListener("keydown", onKeydown);
    };
  });
</script>

{#if activePost}
  <div
    class="hover-preview-card"
    class:is-visible={visible}
    class:is-top={placement === "top"}
    style={`transform: translate3d(${Math.round(posX)}px, ${Math.round(posY)}px, 0);`}
    role="tooltip"
    aria-hidden={!visible}
    onpointerenter={() => clearTimeout(hideTimer)}
    onpointerleave={scheduleHide}
  >
    <div class="hpc__meta">
      <span class="hpc__cat">{activePost.category}</span>
      <span class="hpc__stats">
        {activePost.date} · 约 {activePost.readTime} 分钟 · {activePost.wordCount.toLocaleString("zh-CN")} 字
      </span>
    </div>
    <p class="hpc__title">{activePost.title}</p>
    <p class="hpc__summary">{activePost.summary}</p>
    {#if activePost.tags.length > 0}
      <div class="hpc__tags">
        {#each activePost.tags.slice(0, 3) as tag}
          <span class="hpc__tag">#{tag}</span>
        {/each}
        {#if activePost.backlinks.length > 0}
          <span class="hpc__links">{activePost.backlinks.length} 反向链接</span>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .hover-preview-card {
    position: fixed;
    left: 0;
    top: 0;
    width: min(21.5rem, calc(100vw - 1.5rem));
    padding: 0.9rem 1rem;
    border-radius: 0.85rem;
    border: 1px solid color-mix(in oklab, var(--border-color) 85%, transparent);
    background: color-mix(in oklab, var(--surface-raised) 92%, transparent);
    backdrop-filter: blur(18px) saturate(1.4);
    -webkit-backdrop-filter: blur(18px) saturate(1.4);
    box-shadow:
      0 14px 36px -12px rgba(15, 23, 42, 0.22),
      0 0 0 0.5px rgba(15, 23, 42, 0.06);
    pointer-events: none;
    z-index: 950;
    opacity: 0;
    scale: 0.97;
    transition:
      opacity 160ms cubic-bezier(0.2, 0, 0, 1),
      scale 180ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform, opacity, scale;
  }

  .hover-preview-card.is-visible {
    opacity: 1;
    scale: 1;
  }

  .hpc__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.45rem;
    font-family: var(--font-sans, system-ui, sans-serif);
    font-size: 0.7rem;
  }

  .hpc__cat {
    padding: 0.12rem 0.48rem;
    border-radius: 999px;
    background: color-mix(in oklab, var(--primary-color) 12%, transparent);
    color: var(--primary-color);
    font-weight: 600;
    white-space: nowrap;
  }

  .hpc__stats {
    color: var(--text-color-subtle);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .hpc__title {
    margin: 0 0 0.35rem;
    font-family: var(--font-serif, Georgia, "Noto Serif SC", serif);
    font-size: 0.94rem;
    font-weight: 600;
    line-height: 1.38;
    color: var(--text-color);
  }

  .hpc__summary {
    margin: 0;
    font-family: var(--font-sans, system-ui, sans-serif);
    font-size: 0.78rem;
    line-height: 1.58;
    color: var(--text-color-muted);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .hpc__tags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
    margin-top: 0.55rem;
    padding-top: 0.45rem;
    border-top: var(--hairline);
    font-family: var(--font-sans, system-ui, sans-serif);
    font-size: 0.68rem;
    color: var(--text-color-subtle);
  }

  .hpc__tag {
    padding: 0.08rem 0.4rem;
    border-radius: 999px;
    background: var(--surface-subtle);
  }

  .hpc__links {
    margin-left: auto;
    color: var(--primary-color);
    font-weight: 500;
  }

  @media (prefers-reduced-motion: reduce) {
    .hover-preview-card {
      scale: 1;
      transition: opacity 100ms ease;
    }
  }
</style>
