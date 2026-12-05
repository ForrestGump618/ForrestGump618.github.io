export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "shokax-color-scheme";
const COLOR_SCHEME_META = 'meta[name="color-scheme"]';

function getStoredTheme(win: Window): ThemeMode | null {
  try {
    const stored = win.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
  } catch (err) {
    console.warn("[ShokaX] Unable to read theme from storage", err);
  }

  return null;
}

function getPreferredTheme(win: Window): ThemeMode {
  return win.matchMedia && win.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/**
 * 同步 <meta name="color-scheme">。
 * CSS 侧用 :root:has(> head > meta[name="color-scheme"][content="…"]) 映射 color-scheme，
 * 这样原生控件/滚动条的配色由样式表决定，而不是只能依赖脚本。
 */
function syncColorSchemeMeta(doc: Document, theme: ThemeMode) {
  const meta = doc.querySelector<HTMLMetaElement>(COLOR_SCHEME_META);
  if (meta) {
    meta.content = theme;
  }
}

export function applyTheme(doc: Document, theme: ThemeMode) {
  doc.documentElement.dataset.theme = theme;
  syncColorSchemeMeta(doc, theme);
}

export function initTheme(doc: Document, win: Window): ThemeMode {
  const theme = getStoredTheme(win) ?? getPreferredTheme(win);
  applyTheme(doc, theme);
  return theme;
}

function supportsViewTransitions(doc: Document): boolean {
  return "startViewTransition" in doc;
}

function prefersReducedMotion(win: Window): boolean {
  return win.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function persistTheme(win: Window, theme: ThemeMode) {
  try {
    // 目标与系统偏好一致时不留存储值：用户改回系统默认后不应再被旧值覆盖
    if (theme === getPreferredTheme(win)) {
      win.localStorage.removeItem(STORAGE_KEY);
      return;
    }

    win.localStorage.setItem(STORAGE_KEY, theme);
  } catch (err) {
    console.warn("[ShokaX] Unable to persist theme", err);
  }
}

export interface TransitionOrigin {
  x: number;
  y: number;
}

export function toggleThemeWithTransition(
  doc: Document,
  win: Window,
  current: ThemeMode,
  origin?: TransitionOrigin,
): ThemeMode {
  const next: ThemeMode = current === "dark" ? "light" : "dark";
  persistTheme(win, next);

  if (!supportsViewTransitions(doc) || prefersReducedMotion(win)) {
    applyTheme(doc, next);

    return next;
  }

  const transition = doc.startViewTransition(() => {
    applyTheme(doc, next);
  });

  if (transition?.ready && typeof doc.documentElement.animate === "function") {
    const x = origin?.x ?? Math.round(win.innerWidth / 2);
    const y = origin?.y ?? Math.round(win.innerHeight / 2);
    const endRadius = Math.hypot(
      Math.max(x, win.innerWidth - x),
      Math.max(y, win.innerHeight - y),
    );
    transition.ready
      .then(() => {
        doc.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 480,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {});
  }

  transition.finished
    .then(() => {})
    .catch((err) => {
      console.warn("[ShokaX] Theme transition failed", err);
      persistTheme(win, next);
    });

  return next;
}

export function toggleTheme(doc: Document, win: Window, current: ThemeMode): ThemeMode {
  const next: ThemeMode = current === "dark" ? "light" : "dark";
  applyTheme(doc, next);
  persistTheme(win, next);

  return next;
}
