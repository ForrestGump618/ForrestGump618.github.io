import { describe, expect, test } from "bun:test";
import { archiveUrl, parseReadingList, relatedScore } from "./discovery";

describe("笔记导航", () => {
  test("同系列相邻篇优先，只有体裁相同不推荐", () => {
    const meta = {
      topic: "生物信息学",
      series: "单细胞",
      part: 2,
      tags: ["转录组学"],
      kind: "教程",
    };
    expect(relatedScore(meta, { ...meta, part: 1 })).toBeGreaterThan(
      relatedScore(meta, { ...meta, part: 5 }),
    );
    expect(relatedScore(meta, { series: "单细胞", part: 1 })).toBeGreaterThan(
      relatedScore(meta, { topic: meta.topic, tags: meta.tags }),
    );
    expect(relatedScore(meta, { tags: meta.tags })).toBeGreaterThan(0);
    expect(relatedScore(meta, { kind: "教程" })).toBe(0);
    expect(relatedScore({}, {})).toBe(0);
  });
  test("组合链接保留无关参数，清理空项与失效的年份锚点", () => {
    const filter = { topic: "统计学", kind: "教程", tag: "GWAS", saved: "" };
    const url = archiveUrl("https://example.org/archives/?ref=a&saved=1#year-2024", filter);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      ref: "a",
      topic: "统计学",
      kind: "教程",
      tag: "GWAS",
    });
    expect(url.hash).toBe("");
    expect(archiveUrl(url.href, { topic: "", kind: "", tag: "", saved: "" }).search).toBe("?ref=a");
  });
  test("待读记录去重并容忍缺失、损坏或非数组缓存", () => {
    expect([...parseReadingList('["文章",null,"文章","",2,"  ","b"]')]).toEqual(["文章", "b"]);
    for (const raw of [null, "{}", "oops"]) expect(parseReadingList(raw).size).toBe(0);
  });
});
