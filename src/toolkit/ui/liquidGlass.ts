/**
 * 液态玻璃交互层：为 `.glass` 面提供「指针高光」，为 `[data-magnetic]` 提供「磁吸」。
 *
 * 设计要点：
 * - 只在「减少动画偏好关闭 + 精细指针（鼠标/触控笔）」时启用；触屏与 reduced-motion 下完全不介入
 * - 全文档只有一个 pointermove 监听，按 rAF 节流，只维护「当前悬停的那一个元素」
 * - 只写 CSS 自定义属性（--glass-x / --glass-y / --glass-opacity / --magnetic-x / --magnetic-y），
 *   真正的形变与高光全部交给样式层，合成器友好
 */

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PointLike {
  clientX: number;
  clientY: number;
}

/** 默认磁吸强度（px）：指针在边缘时元素最多偏移这么多 */
export const MAGNETIC_STRENGTH = 6;

/** 是否启用液态交互：减少动画或非精细指针时关闭 */
export const shouldEnableLiquidGlass = (reduced: boolean, finePointer: boolean): boolean =>
  !reduced && finePointer;

/** 指针相对元素左上角的坐标（用于高光定位） */
export const computeHighlightPosition = (
  rect: RectLike,
  point: PointLike,
): { x: number; y: number } => ({
  x: point.clientX - rect.left,
  y: point.clientY - rect.top,
});

const clampUnit = (value: number) => Math.max(-1, Math.min(1, value));

/**
 * 磁吸偏移：指针越靠近中心偏移越小，越靠边越大，且不超过 strength。
 * 强度为 0 或元素尺寸为 0 时返回 0，避免除零。
 */
export const computeMagneticOffset = (
  rect: RectLike,
  point: PointLike,
  strength: number = MAGNETIC_STRENGTH,
): { x: number; y: number } => {
  if (strength <= 0 || rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }

  const ratioX = (point.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
  const ratioY = (point.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

  return {
    x: clampUnit(ratioX) * strength,
    y: clampUnit(ratioY) * strength,
  };
};

const GLASS_SELECTOR = ".glass, [data-magnetic]";

/** 指针离开时把高光与磁吸复位 */
const resetElement = (element: HTMLElement) => {
  element.style.setProperty("--glass-opacity", "0");
  element.style.setProperty("--magnetic-x", "0px");
  element.style.setProperty("--magnetic-y", "0px");
};

export function initLiquidGlass(doc: Document, win: Window): () => void {
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = win.matchMedia("(hover: hover) and (pointer: fine)");

  if (!shouldEnableLiquidGlass(reduced.matches, fine.matches)) {
    return () => {};
  }

  let active: HTMLElement | null = null;
  let frame = 0;
  let pending: PointLike | null = null;

  const apply = () => {
    frame = 0;
    const point = pending;
    const element = active;
    if (!point || !element) return;

    const rect = element.getBoundingClientRect();
    const { x, y } = computeHighlightPosition(rect, point);
    element.style.setProperty("--glass-x", `${x.toFixed(1)}px`);
    element.style.setProperty("--glass-y", `${y.toFixed(1)}px`);

    if (element.hasAttribute("data-magnetic")) {
      const strength = Number(element.dataset.magneticStrength ?? MAGNETIC_STRENGTH);
      const offset = computeMagneticOffset(rect, point, strength);
      element.style.setProperty("--magnetic-x", `${offset.x.toFixed(2)}px`);
      element.style.setProperty("--magnetic-y", `${offset.y.toFixed(2)}px`);
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    const target =
      event.target instanceof Element ? event.target.closest<HTMLElement>(GLASS_SELECTOR) : null;

    if (target !== active) {
      if (active) resetElement(active);
      active = target;
      if (active) active.style.setProperty("--glass-opacity", "1");
    }

    if (!active) return;

    pending = { clientX: event.clientX, clientY: event.clientY };
    if (!frame) frame = win.requestAnimationFrame(apply);
  };

  const onPointerLeave = () => {
    if (active) resetElement(active);
    active = null;
  };

  doc.addEventListener("pointermove", onPointerMove, { passive: true });
  doc.addEventListener("pointerleave", onPointerLeave, { passive: true });

  return () => {
    doc.removeEventListener("pointermove", onPointerMove);
    doc.removeEventListener("pointerleave", onPointerLeave);
    if (frame) win.cancelAnimationFrame(frame);
    if (active) resetElement(active);
    active = null;
    pending = null;
  };
}
