<script lang="ts">
  import type { WalineInstance } from "@waline/client";
  import walineStyles from "@waline/client/style?url";
  import { onMount } from "svelte";
  import { currentLocale, t } from "@/i18n";

  interface Props {
    serverURL?: string;
    lang?: string;
    dark?: boolean | string;
    path?: string;
    pagePath?: string;
  }

  const {
    serverURL = "",
    lang = currentLocale,
    dark = 'html[data-theme="dark"]',
    path = "",
    pagePath = "",
  }: Props = $props();

  let walineEl = $state<HTMLDivElement | null>(null);
  let failed = $state(false);

  onMount(() => {
    if (!serverURL || !walineEl) {
      return;
    }

    const finalPath =
      path ||
      pagePath ||
      (typeof window !== "undefined" ? window.location.pathname : "/");

    let waline: WalineInstance | null = null;
    let destroyed = false;

    // 修正 Waline 内置 DOM 的无障碍属性：label[for="wl-image-upload"] 上的 aria-label 违反 ARIA 规范
    const fixWalineA11y = () => {
      if (!walineEl) return;
      const uploadLabel = walineEl.querySelector<HTMLLabelElement>('label[for="wl-image-upload"]');
      if (uploadLabel?.hasAttribute("aria-label")) {
        const text = uploadLabel.getAttribute("aria-label") || "上传图片";
        uploadLabel.removeAttribute("aria-label");
        uploadLabel.setAttribute("title", text);
      }
      const uploadInput = walineEl.querySelector<HTMLInputElement>("#wl-image-upload");
      if (uploadInput && !uploadInput.getAttribute("aria-label")) {
        uploadInput.setAttribute("aria-label", "上传图片");
      }
    };

    const a11yObserver = new MutationObserver(fixWalineA11y);
    a11yObserver.observe(walineEl, { childList: true, subtree: true });

    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = walineStyles;
    document.head.append(style);
    void import("@waline/client")
      .then(({ init }) => {
        if (destroyed || !walineEl) {
          return;
        }
        waline = init({
          el: walineEl,
          serverURL,
          path: finalPath,
          lang,
          dark,
        });
        fixWalineA11y();
      })
      .catch(() => {
        failed = true;
      });

    const fallbackTimer = window.setTimeout(() => {
      if (walineEl && walineEl.childElementCount === 0) {
        failed = true;
      }
    }, 8000);

    return () => {
      window.clearTimeout(fallbackTimer);
      a11yObserver.disconnect();
      destroyed = true;
      waline?.destroy();
      style.remove();
    };
  });
</script>

{#if serverURL}
  <div class="waline-host" bind:this={walineEl}></div>
  {#if failed}
    <p class="waline-fallback">评论服务暂时无法加载，请稍后刷新页面重试。</p>
  {/if}
{:else}
  <div class="waline-disabled">{t("footer.walineNotConfigured")}</div>
{/if}

<style>
  .waline-disabled {
    border: 1px dashed var(--grey-4);
    color: var(--text-color-muted);
    border-radius: 0.5rem;
    padding: 1rem;
    text-align: center;
    font-size: 0.875rem;
  }

  .waline-fallback {
    margin: 0.75rem 0 0;
    padding: 0.75rem 1rem;
    border: 1px dashed var(--grey-4);
    border-radius: 0.5rem;
    color: var(--text-color-muted);
    font-size: 0.82rem;
    line-height: 1.7;
    text-align: center;
  }

  /* 全面接管 Waline 视觉变量，使其严格继承 Echo 的钴蓝主色与 WCAG AA 对比度 */
  :global(.waline-host) {
    --waline-theme-color: #1e4eac;
    --waline-active-color: #173e8c;
    --waline-color: var(--text-color);
    --waline-bgcolor: var(--surface-raised);
    --waline-bgcolor-light: var(--surface-subtle);
    --waline-border-color: var(--border-color);
    --waline-info-bgcolor: var(--surface-subtle);
    --waline-info-color: #4b5563;
    --waline-light-grey: #525c6a;
    --waline-dark-grey: var(--text-color);
    --waline-badge-color: #1e4eac;
    --waline-font-size: 0.94rem;
    min-height: 18rem;
  }

  :global(.waline-host .wl-panel) {
    border-radius: var(--radius-lg, 14px);
    border: 1px solid var(--border-color);
    background: var(--surface-raised);
    box-shadow:
      0 1px 2px rgba(15, 23, 42, 0.04),
      0 0 0 0.5px rgba(15, 23, 42, 0.03);
    transition:
      border-color 180ms cubic-bezier(0.2, 0, 0, 1),
      box-shadow 180ms cubic-bezier(0.2, 0, 0, 1);
  }

  /* 彻底消除点击评论框内部 input/textarea 时的生硬蓝色实线框，改由外层容器呈现柔和聚焦光晕 */
  :global(.waline-host .wl-panel:focus-within) {
    border-color: color-mix(in oklab, var(--primary-color) 52%, var(--border-color));
    box-shadow: 0 0 0 3px color-mix(in oklab, var(--primary-color) 12%, transparent);
  }

  :global(.waline-host .wl-editor),
  :global(.waline-host .wl-input),
  :global(.waline-host .wl-header input),
  :global(.waline-host textarea),
  :global(.waline-host input) {
    outline: none !important;
    box-shadow: none !important;
  }

  :global(.waline-host .wl-header .wl-header-item:focus-within) {
    background: color-mix(in oklab, var(--primary-color) 5%, transparent);
  }

  :global(.waline-host .wl-header) {
    border-bottom: 1px dashed var(--border-color);
  }

  :global(.waline-host .wl-editor:focus) {
    background: transparent;
  }

  :global(.waline-host .wl-btn.primary) {
    background: #1e4eac;
    border-color: #1e4eac;
    color: #ffffff;
    font-weight: 500;
    border-radius: var(--radius-sm, 6px);
    transition:
      background-color 140ms cubic-bezier(0.2, 0, 0, 1),
      transform 120ms cubic-bezier(0.2, 0, 0, 1);
  }

  :global(.waline-host .wl-btn.primary:hover) {
    background: #173e8c;
    border-color: #173e8c;
  }

  :global(.waline-host .wl-btn.primary:active) {
    transform: scale(0.97);
  }

  :global(.waline-host .wl-sort li) {
    color: #4b5563;
  }

  :global(.waline-host .wl-sort li.active) {
    color: #1e4eac;
    font-weight: 600;
  }

  :global(.waline-host .wl-text-number) {
    color: #525c6a;
  }

  :global(html[data-theme="dark"] .waline-host) {
    --waline-theme-color: #7aaeff;
    --waline-active-color: #9dc4ff;
    --waline-info-color: #9ca7b8;
    --waline-light-grey: #9ca7b8;
    --waline-dark-grey: var(--text-color);
    --waline-color: var(--text-color);
    --waline-bgcolor: var(--surface-raised);
    --waline-bgcolor-light: var(--surface-subtle);
    --waline-border-color: var(--border-color);
  }

  :global(html[data-theme="dark"] .waline-host .wl-btn.primary) {
    background: #2563eb;
    border-color: #2563eb;
    color: #ffffff;
  }

  :global(html[data-theme="dark"] .waline-host .wl-sort li) {
    color: #9ca7b8;
  }

  :global(html[data-theme="dark"] .waline-host .wl-sort li.active) {
    color: #7aaeff;
  }

  :global(html[data-theme="dark"] .waline-host .wl-text-number) {
    color: #9ca7b8;
  }
</style>
