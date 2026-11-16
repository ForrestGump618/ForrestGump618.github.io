import { expect, test } from "@playwright/test";
import { POSTS } from "../support/routes";

/**
 * Eve 版本说明页的版式块。
 *
 * 这些块由 Markdown 里的手写 HTML（.eve-spec / .eve-index / .eve-flow）加
 * 组件 EveArticleEnhance 的样式共同构成，结构一旦被改坏（例如被
 * `.body.md li::before { content: none !important }` 吃掉伪元素），
 * 页面上就只剩散落的文字，所以这里按结构断言。
 */
test("@regression Eve 版本页的规格条、能力索引与流转导轨都在", async ({ page }) => {
  await page.goto(POSTS.suwen);

  // 规格条：版本 / 发布 / 平台 / 安装包 / 许可 / 下载
  const specRows = page.locator(".body.md .eve-spec__row");
  await expect(specRows).toHaveCount(6);
  await expect(page.locator(".body.md .eve-spec dd").first()).toHaveText("1.0.0");

  // 能力索引：10 个条目，全部可点且指向页内锚点
  const indexItems = page.locator(".body.md .eve-index__item");
  await expect(indexItems).toHaveCount(10);
  const firstHref = await indexItems.first().getAttribute("href");
  expect(firstHref?.startsWith("#")).toBe(true);

  // 流转导轨：6 站，导轨由 ::after 画出，圆点保持可见
  const steps = page.locator(".body.md .eve-flow__step");
  await expect(steps).toHaveCount(6);
  await expect(page.locator(".body.md .eve-flow__dot").first()).toBeVisible();

  const rail = await steps.first().evaluate((el) => getComputedStyle(el, "::after").content);
  expect(rail).not.toBe("none");

  // 校验值单独成块，64 位哈希完整保留
  await expect(page.locator(".body.md .eve-checksum code")).toHaveText(
    "b4c30a63bef9fb13758fae9e19081fb2cce3538b322a20cb68085fa25595fd07",
  );
});

test("@regression Eve 版本页不再有 mermaid 裸代码块与徽章墙", async ({ page }) => {
  await page.goto(POSTS.suwen);

  await expect(page.locator("[class*='language-mermaid']")).toHaveCount(0);
  await expect(page.locator(".eve-badges, .eve-quick-links")).toHaveCount(0);
  await expect(page.locator("img[src*='shields.io']")).toHaveCount(0);
});

test("@regression Eve 版本页的折叠块可以展开并读到底", async ({ page }) => {
  await page.goto(POSTS.suwen);

  const details = page.locator(".body.md details:not(.mdx-collapse)").first();
  await details.locator("summary").click();
  await expect(details).toHaveJSProperty("open", true);
  await expect(details.locator("p").first()).toBeVisible();
});
