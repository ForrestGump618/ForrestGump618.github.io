export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "shokax-color-scheme";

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

export function applyTheme(doc: Document, theme: ThemeMode) {
  doc.documentElement.dataset.theme = theme;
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
    win.localStorage.setItem(STORAGE_KEY, theme);
  } catch (err) {
    console.warn("[ShokaX] Unable to persist theme", err);
  }
}

export function toggleThemeWithTransition(
  doc: Document,
  win: Window,
  current: ThemeMode,
  origin?: { x: number; y: number },
): ThemeMode {
  const next: ThemeMode = current === "dark" ? "light" : "dark";
  persistTheme(win, next);

  if (!supportsViewTransitions(doc) || prefersReducedMotion(win)) {
    applyTheme(doc, next);

    return next;
  }

  const root = doc.documentElement;
  root.dataset.vt = "theme";

  const transition = doc.startViewTransition(() => {
    applyTheme(doc, next);
  });

  // 圆形揭示：以触发点为圆心，从 0 扩到覆盖全屏
  const x = origin?.x ?? win.innerWidth - 56;
  const y = origin?.y ?? 40;
  const endRadius = Math.hypot(Math.max(x, win.innerWidth - x), Math.max(y, win.innerHeight - y));

  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
        },
        {
          duration: 520,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch((err) => {
      console.warn("[ShokaX] Theme transition animation failed", err);
    });

  transition.finished
    .then(() => {
      delete root.dataset.vt;
    })
    .catch((err) => {
      delete root.dataset.vt;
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
