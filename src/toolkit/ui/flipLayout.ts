/**
 * 轻量零依赖 FLIP（First-Last-Invert-Play）卡片重排动画引擎。
 * 遵循 Emil Kowalski / Rauno 动效规范：仅对 transform 执行 GPU 合成动画，
 * 在 prefers-reduced-motion 下零开销回退。
 */
export function flipGridReflow(
  elements: HTMLElement[],
  mutate: () => void,
  options: { duration?: number; easing?: string } = {},
): void {
  const duration = options.duration ?? 320;
  const easing = options.easing ?? "cubic-bezier(0.22, 1, 0.36, 1)";
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduced || elements.length === 0) {
    mutate();
    return;
  }

  // First: 记录重排前所有可见元素位置
  const firstRects = new Map<HTMLElement, DOMRect>();
  for (const el of elements) {
    if (!el.hidden && el.offsetParent !== null) {
      firstRects.set(el, el.getBoundingClientRect());
    }
  }

  // 执行 DOM 过滤/重排
  mutate();

  // Last + Invert + Play
  for (const el of elements) {
    if (el.hidden || el.offsetParent === null) continue;
    const prev = firstRects.get(el);
    const next = el.getBoundingClientRect();
    if (prev) {
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        el.animate(
          [
            { transform: `translate3d(${dx}px, ${dy}px, 0)` },
            { transform: "translate3d(0, 0, 0)" },
          ],
          { duration, easing },
        );
      }
    } else {
      // 新出现的卡片：柔和淡入上浮
      el.animate(
        [
          { opacity: 0, transform: "translate3d(0, 8px, 0) scale(0.98)" },
          { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
        ],
        { duration: Math.round(duration * 0.85), easing },
      );
    }
  }
}
