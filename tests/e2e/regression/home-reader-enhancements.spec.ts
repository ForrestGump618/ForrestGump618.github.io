import { expect, test } from "@playwright/test";
import { POSTS, ROUTES } from "../support/routes";

test("@regression 漫览画廊可放大浏览并进入原文", async ({ page }) => {
  await page.goto("/playground/");
  const gallery = page.locator(".gallery-grid");
  await expect(gallery).toBeVisible();
  const cards = gallery.locator(".gallery-card");
  expect(await cards.count()).toBeGreaterThan(0);

  // 等待 image-zoom 自定义元素完成升级（client:idle 水合）后再交互
  const firstImage = cards.first().locator("image-zoom img[tabindex='0']");
  await firstImage.scrollIntoViewIfNeeded();
  await expect(firstImage).toBeVisible();
  await firstImage.click();
  const preview = page.locator("image-zoom dialog[open]");
  await expect(preview).toBeVisible();
  await expect(preview.locator(".image-zoom-content")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(preview).toHaveCount(0);

  const enter = cards.first().locator(".gallery-card__enter");
  const href = await enter.getAttribute("href");
  expect(href).toMatch(/^\/posts\/.+/);
  await enter.click();
  await expect(page).toHaveURL(href!);
});

test("@regression 收藏页即时检索、计数与空态恢复", async ({ page }) => {
  await page.goto(ROUTES.stars);
  const toolbar = page.locator("[data-stars-toolbar]");
  await expect(toolbar).toBeVisible();

  const input = page.locator("[data-stars-input]");
  const count = page.locator("[data-stars-count]");
  const items = page.locator("[data-stars-item]");
  const total = await items.count();
  expect(total).toBeGreaterThan(0);
  await expect(count).toHaveText(`共 ${total} 项工具`);

  await page.locator('select[data-field="use"]').selectOption({ label: "查数据" });
  await expect(page.locator("[data-stars-item]:visible").first()).toHaveAttribute(
    "data-use",
    "查数据",
  );
  await page.locator('select[data-field="use"]').selectOption("");
  await input.fill("GWAS");
  await expect(count).toContainText("匹配");
  const matched = await page.locator("[data-stars-item]:not([hidden])").count();
  expect(matched).toBeGreaterThan(0);
  expect(matched).toBeLessThan(total);

  await input.fill("不存在的收藏关键词");
  await expect(page.locator("[data-stars-empty]")).toBeVisible();
  await expect(page.locator("[data-stars-item]:not([hidden])")).toHaveCount(0);

  await page.locator("[data-stars-reset]").click();
  await expect(page.locator("[data-stars-empty]")).toBeHidden();
  await expect(count).toHaveText(`共 ${total} 项工具`);
  await expect(input).toBeFocused();
});

test("@regression 章节链接复制有 toast 反馈", async ({ page, context, browserName }) => {
  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  }
  await page.goto(POSTS.researchOS);
  const copyButton = page.locator(".post-content h2 .heading-copy").first();
  await copyButton.scrollIntoViewIfNeeded();
  await copyButton.click();
  await expect(page.locator(".toast-region .toast").first()).toContainText(
    /已复制本节链接|复制失败/,
  );
});

test("@regression 目录高亮随滚动前进与回退，指示条可见", async ({ page }) => {
  await page.goto(POSTS.researchOS);
  const links = page.locator(".toc--desktop .toc__item a");
  expect(await links.count()).toBeGreaterThan(2);
  const indicator = page.locator(".toc--desktop .toc__indicator");

  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, document.body.scrollHeight * 0.6);
  });
  await expect(page.locator(".toc--desktop .toc__item a.is-active")).toHaveCount(1);
  await expect(indicator).toHaveClass(/is-visible/);
  const midHref = await page.locator(".toc--desktop .toc__item a.is-active").getAttribute("href");

  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
  });
  await expect
    .poll(async () => {
      return page.locator(".toc--desktop .toc__item a.is-active").getAttribute("href");
    })
    .toBe(await links.last().getAttribute("href"));

  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await expect
    .poll(async () => {
      return page.locator(".toc--desktop .toc__item a.is-active").getAttribute("href");
    })
    .toBe(await links.first().getAttribute("href"));
  expect(midHref).toBeTruthy();
});

test("@regression 资源分组键盘可展开、进入子项并退出", async ({ page }) => {
  await page.goto(ROUTES.home);
  const nav = page.getByRole("navigation", { name: "主导航" });
  const trigger = nav.getByRole("button", { name: "资源子菜单", exact: true });
  await expect(trigger).toBeEnabled();

  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  const firstSub = nav.getByRole("link", { name: "科研工具箱", exact: true });
  await expect(firstSub).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("@regression 实验室反应速度完整一局：犯规、变绿、成绩与最佳记录", async ({ page }) => {
  await page.goto("/playground/");
  const pad = page.locator(".reaction__pad");
  await pad.scrollIntoViewIfNeeded();
  await expect(pad).toHaveAttribute("data-hydrated", "true");
  await expect(pad).toHaveAttribute("data-phase", "idle");

  // 第一局故意犯规：等待期内再次点击
  await pad.click();
  await expect(pad).toHaveAttribute("data-phase", "waiting");
  await pad.click();
  await expect(pad).toHaveAttribute("data-phase", "early");

  // 第二局等到变绿再点击，产出成绩
  await pad.click();
  await expect(pad).toHaveAttribute("data-phase", "waiting");
  await expect(pad).toHaveAttribute("data-phase", "ready", { timeout: 6000 });
  await pad.click();
  await expect(pad).toHaveAttribute("data-phase", "result");
  await expect(pad.locator(".reaction__line")).toHaveText(/\d+ ms/);
  await expect(page.locator(".reaction__best")).toContainText("最佳");

  // 成绩持久化：刷新后最佳记录仍在
  await page.reload();
  await expect(page.locator(".reaction__best")).toContainText("最佳");
});

test("@regression 格言换一句与光晕暂停开关", async ({ page }, info) => {
  const reduced = info.project.use.contextOptions?.reducedMotion === "reduce";
  await page.goto("/playground/");
  const quote = page.locator(".quote__text");
  const before = await quote.textContent();
  const quoteNext = page.locator(".quote__next");
  await expect(quoteNext).toHaveAttribute("data-hydrated", "true");
  await quoteNext.click();
  await expect.poll(async () => quote.textContent(), { timeout: 3000 }).not.toBe(before);

  const toggle = page.locator(".aurora__toggle");
  if (reduced) {
    await expect(toggle).toBeHidden();
    return;
  }
  await toggle.scrollIntoViewIfNeeded();
  await expect(toggle).toHaveAttribute("data-hydrated", "true");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(toggle).toContainText("继续");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test("@regression 阅读进度条随滚动伸缩，滚动入场标记生效", async ({ page }, info) => {
  const reduced = info.project.use.contextOptions?.reducedMotion === "reduce";
  await page.goto("/playground/");
  const progress = page.locator(".site-header__progress");
  const scaleX = () =>
    progress.evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).a);
  await expect.poll(scaleX).toBeLessThan(0.05);

  const card = page.locator(".gallery-card").first();
  if (reduced) {
    await expect(card).not.toHaveClass(/scroll-reveal-pending/);
  } else {
    await expect(card).toHaveClass(/scroll-reveal-pending/);
  }
  await card.scrollIntoViewIfNeeded();
  if (!reduced) {
    await expect(card).toHaveClass(/scroll-reveal-in/, { timeout: 3000 });
  }

  // 懒加载的画廊图片会撑高页面，按最新页面高度定位到底部。
  await expect
    .poll(
      async () => {
        await page.evaluate(() =>
          window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
        );
        return scaleX();
      },
      { timeout: 3000 },
    )
    .toBeGreaterThan(0.9);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(scaleX, { timeout: 3000 }).toBeLessThan(0.05);
});

test("@regression 点击烟花画布存在且开关状态持久化", async ({ page }, info) => {
  const reduced = info.project.use.contextOptions?.reducedMotion === "reduce";
  await page.goto(ROUTES.home);
  const canvas = page.locator("canvas.fireworks-canvas");
  const toolbar = page.locator(".floating-toolbar");
  await expect(toolbar).toHaveAttribute("data-hydrated", "true");
  if (reduced) {
    await expect(canvas).toHaveCount(0);
    return;
  }
  await expect(canvas).toHaveCount(1);
  const runCommand = async (title: string) => {
    await page.locator("#search").click();
    await page.getByLabel("搜索笔记与指令").fill("烟花");
    await page.getByRole("option").filter({ hasText: title }).click();
    await expect(page.locator("#site-search")).not.toBeVisible();
  };
  await runCommand("开启点击烟花");
  await page.mouse.click(200, 300);
  expect(
    await canvas.evaluate(
      (el) => Number(el.getAttribute("width")) > 0 && Number(el.getAttribute("height")) > 0,
    ),
  ).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem("echo-fireworks"))).toBe("on");
  await page.reload();
  await runCommand("关闭点击烟花");
  expect(await page.evaluate(() => localStorage.getItem("echo-fireworks"))).toBe("off");
});
