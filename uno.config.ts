import { defineConfig, presetAttributify, presetIcons, presetWind4 } from "unocss";
import themeConfig from "./src/theme.config";
import extractorSvelte from "@unocss/extractor-svelte";
import { transformerDirectives } from "unocss";

/**
 * Removes the icon prefix to obtain the raw icon name.
 * e.g. "i-ri-github-fill" → "github-fill"
 */
function stripIconPrefix(icon: string): string {
  return icon.replace(/^i-[a-z]+-/, "");
}

function pushNormalizedIcon(target: string[], icon?: string) {
  if (!icon) return;
  target.push(stripIconPrefix(icon));
}

function collectConfigIcons() {
  const icons: string[] = [];

  themeConfig.nav.forEach((item) => {
    pushNormalizedIcon(icons, item.icon);
    item.dropbox?.items?.forEach((subItem) => {
      pushNormalizedIcon(icons, subItem.icon);
    });
  });

  if (themeConfig.sidebar?.social) {
    Object.values(themeConfig.sidebar.social).forEach((value) => {
      pushNormalizedIcon(icons, value.icon);
    });
  }

  if (themeConfig.sidebar?.menu) {
    Object.values(themeConfig.sidebar.menu).forEach((value) => {
      pushNormalizedIcon(icons, value.icon);
    });
  }

  // 友链使用头像而非图标，因此不参与图标 safeList 收集

  return icons;
}

// 动态插值（如 class={icon}）无法被提取器发现，统一在此声明；
// 不再依赖渲染隐藏 span 的 Icons 组件，避免污染 DOM。
// 静态类由 Astro / Svelte 提取器收集。只补充运行时拼接和正文转换生成的图标。
const iconSafeList = [...collectConfigIcons(), "external-link-line"];

export default defineConfig({
  presets: [
    presetWind4(),
    presetIcons({
      // Remix 图标只输出各自的 SVG，遮罩和默认尺寸统一在 style.css 声明。
      processor(css, { mode, collection }) {
        if (mode !== "mask" || collection !== "ri") return;
        for (const key of Object.keys(css)) {
          if (key !== "--un-icon") delete css[key];
        }
      },
    }),
    presetAttributify(),
  ],
  extractors: [extractorSvelte()],
  safelist: [...new Set(iconSafeList.map((n) => `i-ri-${n}`))],
  transformers: [transformerDirectives()],
  theme: {
    colors: {
      grey: {
        0: "var(--grey-0)",
        1: "var(--grey-1)",
        2: "var(--grey-2)",
        3: "var(--grey-3)",
        4: "var(--grey-4)",
        5: "var(--grey-5)",
        6: "var(--grey-6)",
        7: "var(--grey-7)",
        8: "var(--grey-8)",
        9: "var(--grey-9)",
      },
      primary: "var(--primary-color)",
      "color-link": "var(--primary-color)",
      color: "var(--text-color)",
      "text-muted": "var(--text-color-muted)",
      "text-subtle": "var(--text-color-subtle)",
      "header-text": "var(--header-text-color)",
      "body-bg-shadow": "var(--body-bg-shadow)",
      "box-bg-shadow": "var(--box-bg-shadow)",
      "border-muted": "var(--border-color-muted)",
      "color-red": "var(--color-red)",
      "color-pink": "var(--color-pink)",
      "color-orange": "var(--color-orange)",
      "color-yellow": "var(--color-yellow)",
      "color-green": "var(--color-green)",
      "color-aqua": "var(--color-aqua)",
      "color-blue": "var(--color-blue)",
      "color-purple": "var(--color-purple)",
      "color-grey": "var(--color-grey)",
    },
  },
});
