import { z } from "astro/zod";
import { test, expect } from "@playwright/test";

test("@critical @responsive Research OS 从首页进入复核示例，按图点回查原始行", async ({ page }) => {
  await page.goto("/");
  const project = page.locator("main .project").first();
  await expect(project).toContainText("Research OS");
  await project.click();
  await expect(page).toHaveURL("/projects/researchos/");
  await page.getByRole("link", { name: /跟着四行数据/ }).click();
  await expect(page).toHaveURL("/posts/researchos/");
  const points = page.locator(".sample-trace details");
  await points.first().locator("summary").click();
  await expect(points.first().locator("p")).toContainText(/B01.*B02/);
  await points.last().locator("summary").click();
  await expect(points.last().locator("p")).toContainText("SIM02");
  await page.locator(".missing-example summary").click();
  await expect(page.locator(".missing-example p")).toContainText("35%");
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
