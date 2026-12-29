import { expect, test } from "bun:test";
import { scoreMatch } from "./searchIndex";
test("项目名支持空白、大小写和多个词，精确名称排在手记之前", () => {
  const item = { title: "Research OS", subtitle: "智能科研工作台", keywords: "文献管理" };
  expect(scoreMatch(item, "researchos")).toBe(100);
  expect(scoreMatch(item, "Research OS")).toBeGreaterThan(
    scoreMatch({ ...item, title: "Research OS 开发手记" }, "Research OS"),
  );
  expect(scoreMatch(item, "科研 文献")).toBeGreaterThan(0);
  expect(scoreMatch(item, "临床证据")).toBe(0);
});
