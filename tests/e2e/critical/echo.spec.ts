import { test, expect } from "@playwright/test";
test("@critical 研究首页保留自嘲熊，专题按学科与类型交叉筛选", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByAltText(/自嘲熊/)).toBeVisible();
  await expect(page.locator("main .project")).toHaveCount(4);
  await page.locator("main .topic").filter({ hasText: "肿瘤学" }).click();
  await expect(page.locator('[data-tl-cat="肿瘤学"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator("#kind").selectOption({ label: "资源索引" });
  await expect(page.locator("[data-tl-item]:visible")).toHaveCount(1);
  await page.locator("[data-tl-item]:visible a").click();
  await expect(page.locator(".ai-summary-card__content")).toBeVisible();
  await page.getByLabel("筛选队列").fill("GSE300475");
  await expect(page.locator(".cohort:visible")).toHaveCount(1);
  await expect(page.locator(".cohort:visible")).toContainText("PBMC");
});
test("@critical 禁用脚本仍有摘要、正文和项目入口", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto("/posts/eve/");
  await expect(page.locator("details.ai-summary-card[open]")).toContainText("DeepSeek");
  await expect(page.locator(".post-content")).toContainText("工作台");
  await page.goto("/projects/");
  await expect(page.locator(".research-list section")).toHaveCount(4);
  await page.close();
});
