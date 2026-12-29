import { z } from "astro/zod";
import { test, expect } from "@playwright/test";
import { researchOS } from "../../../src/data/projects";

test("@critical @responsive Research OS 从首页进入产品介绍并查看下载入口", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/posts/researchos/"]')).toHaveCount(0);
  const project = page.locator("main .project").first();
  await expect(project).toContainText("Research OS");
  await expect(project).toContainText(`智能科研工作台 ${researchOS.version}`);
  await project.click();
  await expect(page).toHaveURL("/projects/researchos/");
  await expect(page.getByRole("link", { name: `下载 ${researchOS.version}` })).toHaveAttribute(
    "href",
    "#downloads",
  );
  await expect(page.locator("main")).not.toContainText("下载练习表");
  await expect(page.locator('a[href="/posts/researchos/"]')).toHaveCount(0);
  await page.getByRole("link", { name: `下载 ${researchOS.version}` }).click();
  await expect(page).toHaveURL("/projects/researchos/#downloads");
  await expect(page.getByRole("link", { name: "校验文件" })).toHaveAttribute(
    "href",
    `https://github.com/ForrestGump618/ResearchOS/releases/download/${researchOS.version}/SHA256SUMS.txt`,
  );
  const table = await page.request.get("/examples/researchos/TNBC_QA.csv");
  expect(table.ok()).toBeTruthy();
  const rows = (await table.text()).trim().split(/\r?\n/);
  expect(rows).toHaveLength(5);
  expect(rows.at(-1)).toMatch(/40,$/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
});

test("@regression 旧 Eve 入口直达项目，手记从公开页面和索引移除", async ({ page }) => {
  await page.goto("/projects/eve/");
  await expect(page).toHaveURL("/projects/researchos/");
  await page.goto("/posts/eve/");
  await expect(page).toHaveURL("/projects/researchos/");
  const deleted = await page.request.get("/posts/researchos/");
  expect(deleted.status()).toBe(404);
  await Promise.all(
    ["/rss.xml", "/archives/", "/projects/", "/projects/researchos/tutorial/"].map(async (path) => {
      const result = await page.request.get(path);
      expect(result.ok()).toBeTruthy();
      expect(await result.text()).not.toContain("/posts/researchos/");
    }),
  );
  const meta = await page.request.get("/search-meta.json");
  const { posts } = z
    .object({ posts: z.array(z.object({ href: z.string() })) })
    .parse(await meta.json());
  expect(posts.filter((p) => p.href === "/posts/researchos/")).toHaveLength(0);
  expect(posts.filter((p) => p.href === "/posts/eve/")).toHaveLength(0);
});

test("@critical @responsive Research OS 六个模块的原图、分平台下载与复算教程", async ({ page }) => {
  await page.goto("/projects/researchos/");
  const product = page.locator("main");
  await expect(product.getByRole("heading", { level: 1 })).toHaveText("Research OS");
  const modules = product.getByRole("navigation", { name: "查看模块界面" });
  const buttons = modules.getByRole("button");
  await expect(buttons).toHaveCount(6);
  const labels = [
    "课题与任务管理",
    "实验记录与批次管理",
    "文献管理与阅读",
    "数据分析与可复现性",
    "论文写作与审阅",
    "Milo 智能科研助手",
  ];
  // 每次切换都会替换当前可见面板，需要按顺序检查。
  /* oxlint-disable no-await-in-loop */
  for (const label of labels) {
    const trigger = modules.getByRole("button", { name: label });
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-pressed", "true");
    const panel = product.locator("research-workspace figure:visible");
    await expect(panel).toHaveCount(1);
    await expect(panel.locator("figcaption")).toContainText(label);
    const img = panel.getByRole("img");
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el) => (el instanceof HTMLImageElement ? el.naturalWidth : 0)))
      .toBeGreaterThan(1000);
    await expect(panel.getByRole("link")).toHaveAttribute("href", (await img.getAttribute("src"))!);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBeTruthy();
  }
  /* oxlint-enable no-await-in-loop */
  await buttons.last().press("ArrowDown");
  await expect(buttons.first()).toBeFocused();
  await expect(buttons.first()).toHaveAttribute("aria-pressed", "true");
  await expect(product.locator(".subtitle")).toContainText(researchOS.version);
  await expect(product.locator("#downloads h2")).toContainText(researchOS.version);
  await expect(product.locator("#view-data img")).toHaveAttribute(
    "src",
    "/images/researchos/project-files-100.png",
  );
  const binaries = product.locator("#downloads .platforms a");
  await expect(binaries).toHaveCount(3);
  await Promise.all(
    ["Windows-x64-Setup.exe", "Windows-x64-Portable.zip", "macOS-Universal.zip"].map(
      async (filename, i) => {
        await expect(binaries.nth(i)).toHaveAttribute(
          "href",
          `https://github.com/ForrestGump618/ResearchOS/releases/download/${researchOS.version}/Research-OS-${researchOS.version.slice(1)}-${filename}`,
        );
      },
    ),
  );
  await product.getByRole("link", { name: "跟着示例做一次复算" }).click();
  await expect(page).toHaveURL("/projects/researchos/tutorial/");
  await expect(product).toContainText("8.67 分");
  await expect(product).toContainText("9 分");
  await expect(product).toContainText("运行并冻结");
  await expect(product).toContainText("本机复算");
  await expect(product).toContainText("两份分析笔记");
  await expect(product.locator("footer a").last()).toHaveAttribute(
    "href",
    `https://github.com/ForrestGump618/ResearchOS/releases/tag/${researchOS.version}`,
  );
  const file = product.getByRole("link", { name: /下载随访示例/ });
  const response = await page.request.get((await file.getAttribute("href"))!);
  expect(response.ok()).toBeTruthy();
  expect((await response.text()).trim().split(/\r?\n/)).toEqual([
    "code,visit,score",
    "A,1,6",
    "A,2,10",
    "B,1,",
    "C,1,10",
  ]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
});
