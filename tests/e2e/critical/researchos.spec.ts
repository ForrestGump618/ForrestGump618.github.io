import { z } from "astro/zod";
import { test, expect } from "@playwright/test";
import { researchOS } from "../../../src/data/projects";

test("@critical @responsive Research OS 从首页进入产品介绍并查看下载入口", async ({ page }) => {
  await page.goto("/");
  const project = page.locator("main .project").first();
  await expect(project).toContainText("Research OS");
  await expect(project).toContainText(`智能科研工作空间 ${researchOS.version}`);
  await project.click();
  await expect(page).toHaveURL("/projects/researchos/");
  await expect(page.getByRole("link", { name: `下载 ${researchOS.version}` })).toHaveAttribute(
    "href",
    `https://github.com/ForrestGump618/ResearchOS/releases/tag/${researchOS.version}`,
  );
  await expect(page.locator("main")).not.toContainText("下载练习表");
  await page.getByRole("link", { name: /查看功能介绍/ }).click();
  await expect(page).toHaveURL("/posts/researchos/");
  await expect(page.locator("h1").first()).toContainText("Research OS：个人科研工作台");
  // 封面入场时短暂放大，等缩放结束再量可见边缘。
  await expect(page.locator("html")).toHaveClass(/fonts-ready/);
  await page.locator(".post-cover").evaluate(async (cover) => {
    await Promise.allSettled(cover.getAnimations().map((animation) => animation.finished));
  });
  const spacing = await page.locator("body").evaluate((root) => {
    const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
    return {
      abovePath: rect(".breadcrumb").top - rect(".site-header").bottom,
      belowPath: rect(".post-head").top - rect(".breadcrumb").bottom,
      aboveCover: rect(".post-cover").top - rect(".post > .research-links").bottom,
    };
  });
  expect(spacing.abovePath).toBeGreaterThanOrEqual(30);
  expect(spacing.belowPath).toBeGreaterThanOrEqual(30);
  expect(spacing.aboveCover).toBeGreaterThanOrEqual(22);
  const body = page.locator(".post-content");
  const sections = ["课题管理", "AI 研究助手", "文献检索与阅读", "数据分析与复算", "下载与使用"];
  await Promise.all(
    sections.map((name) => expect(body.getByRole("heading", { name })).toBeVisible()),
  );
  await expect(body.getByRole("link", { name: "下载 Research OS" })).toHaveAttribute(
    "href",
    "https://github.com/ForrestGump618/ResearchOS/releases/latest",
  );
  await expect(page.locator(".post-content .md-figure img")).toHaveCount(3);
  const table = await page.request.get("/examples/researchos/TNBC_QA.csv");
  expect(table.ok()).toBeTruthy();
  const rows = (await table.text()).trim().split(/\r?\n/);
  expect(rows).toHaveLength(5);
  expect(rows.at(-1)).toMatch(/40,$/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
});

test("@regression 旧 Eve 地址跳到新项目及文章，搜索索引没有重复", async ({ page }) => {
  await page.goto("/projects/eve/");
  await expect(page).toHaveURL("/projects/researchos/");
  await page.goto("/posts/eve/");
  await expect(page).toHaveURL("/posts/researchos/");
  const meta = await page.request.get("/search-meta.json");
  const { posts } = z
    .object({ posts: z.array(z.object({ href: z.string() })) })
    .parse(await meta.json());
  expect(posts.filter((p) => p.href === "/posts/researchos/")).toHaveLength(1);
  expect(posts.filter((p) => p.href === "/posts/eve/")).toHaveLength(0);
});
