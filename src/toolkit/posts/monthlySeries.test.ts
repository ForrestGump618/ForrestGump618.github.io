import { expect, test } from "bun:test";
import { fillMonths } from "./monthlySeries";

test("补全年月边界的空窗，保留真实计数", () => {
  expect(fillMonths([])).toEqual([]);
  expect(
    fillMonths([
      { label: "2024-11", count: 2 },
      { label: "2025-01", count: 1 },
    ]),
  ).toEqual([
    { label: "2024-11", count: 2 },
    { label: "2024-12", count: 0 },
    { label: "2025-01", count: 1 },
  ]);
});
