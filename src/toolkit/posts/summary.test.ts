import { expect, test } from "bun:test";
import { summarySource } from "./summary";
test("草稿、加密和带口令的文章都不提交", () => {
  for (const attr of [{ draft: true }, { encrypted: true }, { password: "private" }])
    expect(summarySource({ title: "a", ...attr }, "content")).toBeNull();
});
test("正文变化时废弃旧摘要，去除脚本与链接", () => {
  const meta = { title: "test" };
  const source = summarySource(meta, "<script>secret</script> [a](https://example.org) b");
  expect(source?.text).not.toContain("secret");
  expect(source?.text).not.toContain("example");
  expect(source?.hash).not.toBe(summarySource(meta, "a c")?.hash);
});
