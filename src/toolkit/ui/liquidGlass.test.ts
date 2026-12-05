import { describe, expect, it } from "bun:test";
import {
  MAGNETIC_STRENGTH,
  computeHighlightPosition,
  computeMagneticOffset,
  shouldEnableLiquidGlass,
} from "./liquidGlass";

const rect = { left: 100, top: 50, width: 200, height: 100 };

describe("shouldEnableLiquidGlass", () => {
  it("鼠标 + 未减少动画时启用", () => {
    expect(shouldEnableLiquidGlass(false, true)).toBe(true);
  });

  it("减少动画偏好下关闭", () => {
    expect(shouldEnableLiquidGlass(true, true)).toBe(false);
  });

  it("触屏等粗指针下关闭", () => {
    expect(shouldEnableLiquidGlass(false, false)).toBe(false);
  });
});

describe("computeHighlightPosition", () => {
  it("返回指针相对元素左上角的坐标", () => {
    expect(computeHighlightPosition(rect, { clientX: 150, clientY: 80 })).toEqual({ x: 50, y: 30 });
  });

  it("指针在元素外时返回负值", () => {
    expect(computeHighlightPosition(rect, { clientX: 60, clientY: 20 })).toEqual({
      x: -40,
      y: -30,
    });
  });
});

describe("computeMagneticOffset", () => {
  it("指针在中心时无偏移", () => {
    const offset = computeMagneticOffset(rect, { clientX: 200, clientY: 100 });
    expect(offset.x).toBeCloseTo(0);
    expect(offset.y).toBeCloseTo(0);
  });

  it("指针在右边缘时向指针方向偏移满强度", () => {
    const offset = computeMagneticOffset(rect, { clientX: 300, clientY: 100 });
    expect(offset.x).toBeCloseTo(MAGNETIC_STRENGTH);
    expect(offset.y).toBeCloseTo(0);
  });

  it("偏移被限制在强度范围内（指针远在元素外）", () => {
    const offset = computeMagneticOffset(rect, { clientX: 5000, clientY: -5000 });
    expect(Math.abs(offset.x)).toBeLessThanOrEqual(MAGNETIC_STRENGTH);
    expect(Math.abs(offset.y)).toBeLessThanOrEqual(MAGNETIC_STRENGTH);
  });

  it("强度为 0 或元素尺寸为 0 时不偏移", () => {
    expect(computeMagneticOffset(rect, { clientX: 300, clientY: 100 }, 0)).toEqual({ x: 0, y: 0 });
    expect(
      computeMagneticOffset({ left: 0, top: 0, width: 0, height: 0 }, { clientX: 10, clientY: 10 }),
    ).toEqual({ x: 0, y: 0 });
  });

  it("默认强度处于克制的区间", () => {
    expect(MAGNETIC_STRENGTH).toBeGreaterThan(0);
    expect(MAGNETIC_STRENGTH).toBeLessThanOrEqual(10);
  });
});
