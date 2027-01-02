import { test, expect } from "@playwright/test";
import { POSTS } from "../support/routes";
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
  await page.goto(POSTS.linger);
  await expect(page.locator("details.ai-summary-card[open]")).toContainText("DeepSeek");
  await expect(page.locator(".post-content")).toContainText("PBMC");
  await page.goto("/projects/");
  await expect(page.locator(".research-list section")).toHaveCount(4);
  await page.close();
});

test("@critical @responsive 专题滚动可暂停，减少动态效果时保留静态入口，首屏保留左图右文", async ({
  page,
}, info) => {
  await page.goto("/");
  const reduced = info.project.use.contextOptions?.reducedMotion === "reduce";
  const rail = page.getByRole("navigation", { name: "研究专题速览" });
  const track = rail.locator(".track");
  await expect(rail).toHaveAttribute("data-running", "true");
  await expect(rail.getByRole("link").first()).toHaveAttribute("href", /^\/archives\/\?topic=/);
  const button = rail.locator("button");
  if (reduced) {
    await expect(button).toBeHidden();
    await expect(track).toHaveCSS("animation-name", "none");
    await expect(rail.locator('[aria-hidden="true"].group')).toBeHidden();
  } else {
    await expect(track).not.toHaveCSS("animation-name", "none");
    await button.click();
    await expect(button).toHaveAccessibleName("收起专题并继续滚动");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    expect(await track.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(rail.locator('[aria-hidden="true"].group')).toBeHidden();
    await expect(track).toHaveCSS("animation-play-state", "paused");
    await button.click();
    await expect(track).toHaveCSS("animation-play-state", "running");
  }
  const intro = page.locator(".intro");
  await expect(intro.locator("img")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(intro.locator("h1")).toHaveText("Stay hungry. Stay foolish.");
  await expect(intro.locator("p, .byline, .illustration")).toHaveCount(0);
  const positions = await intro.evaluate((element) => {
    const image = element.querySelector("img")!.getBoundingClientRect();
    const title = element.querySelector("h1")!.getBoundingClientRect();
    return { imageRight: image.right, titleLeft: title.left, bottom: image.bottom, top: title.top };
  });
  expect(positions.imageRight).toBeLessThanOrEqual(positions.titleLeft);
  expect(positions.top).toBeLessThan(positions.bottom);
  await expect(page.locator(".intro .action").first()).toHaveAttribute("href", "/archives/");
  await page.goto(POSTS.bioLib);
  const summary = page.locator(".ai-summary-card");
  await summary.locator("summary").click();
  await expect(summary).not.toHaveAttribute("open", "");
  await summary.locator("summary").click();
  await expect(summary.locator("p")).toBeVisible();
});
