import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "../support/routes";

const BIOLIB_URL = "https://forrestgump618.github.io/BioLib/";

test("@regression @responsive 站点菜单快速开关不会延迟重开", async ({ page }) => {
  await page.goto(ROUTES.home);
  const button = page.locator("[data-network-dock-toggle]");
  await button.evaluate((node: HTMLButtonElement) => {
    node.click();
    node.click();
  });
  await page.waitForTimeout(250);
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#network-dock-menu")).toBeHidden();
});

test("@regression 取消最后一条待读后键盘焦点回到筛选按钮", async ({ page }) => {
  await page.goto("/archives/");
  await page.locator("[data-save-id]").first().click();
  await page.locator("#saved").click();
  const entry = page.locator("[data-save-id]:visible");
  await expect(entry).toHaveCount(1);
  await entry.press("Enter");
  await expect(entry).toHaveCount(0);
  await expect(page.locator("#saved")).toBeFocused();
  await expect(page.locator("#matches")).toContainText("还是空的");
});

async function readDesktopLayout(page: Page) {
  return page.evaluate(() => {
    const wordmark = document.querySelector(".wordmark")!.getBoundingClientRect();
    const desktopNav = document.querySelector(".site-nav")!.getBoundingClientRect();
    const tools = document.querySelector(".site-tools")!.getBoundingClientRect();
    const search = document.querySelector<HTMLElement>(".tool-btn--search")!;
    const searchLabel = document.querySelector<HTMLElement>(".tool-btn__label")!;
    const shortcut = document.querySelector<HTMLElement>(".tool-btn__kbd")!;
    const headerInner = document.querySelector(".site-header__inner")!;
    const inner = headerInner.getBoundingClientRect();
    const paddingRight = Number.parseFloat(getComputedStyle(headerInner).paddingRight);
    return {
      wordmarkRight: wordmark.right,
      navLeft: desktopNav.left,
      navRight: desktopNav.right,
      toolsLeft: tools.left,
      toolsRight: tools.right,
      contentRight: inner.right - paddingRight,
      searchWidth: search.getBoundingClientRect().width,
      searchLabelDisplay: getComputedStyle(searchLabel).display,
      shortcutDisplay: getComputedStyle(shortcut).display,
      shortcutHeight: shortcut.getBoundingClientRect().height,
    };
  });
}

function expectHeaderFits(layout: Awaited<ReturnType<typeof readDesktopLayout>>) {
  expect(layout.navLeft).toBeGreaterThanOrEqual(layout.wordmarkRight - 1);
  expect(layout.navRight).toBeLessThanOrEqual(layout.toolsLeft + 1);
  expect(layout.toolsRight).toBeLessThanOrEqual(layout.contentRight + 1);
}

test("@regression 桌面主导航与站点网络提供 BioLib 入口", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ROUTES.home);

  const nav = page.getByRole("navigation", { name: "主导航" });
  await nav.getByRole("button", { name: "项目子菜单" }).click();
  await expect(nav.getByRole("link", { name: "BioLib", exact: true })).toHaveAttribute(
    "href",
    BIOLIB_URL,
  );

  const dock = page.locator("[data-network-dock]");
  const toggle = dock.getByRole("button", { name: "打开站点导航" });
  const menu = dock.getByRole("menu", { name: "站点导航" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeHidden();

  await toggle.focus();
  await page.keyboard.press("ArrowDown");
  await expect(menu).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  const links = menu.locator("a.network-dock__link");
  await expect(links).toHaveCount(3);
  await expect(links.nth(0)).toBeFocused();
  await page.keyboard.press("End");

  const biolib = links.nth(2);
  await expect(biolib).toBeFocused();
  await expect(biolib).toHaveAttribute("href", BIOLIB_URL);
  expect(await biolib.evaluate((element) => element.tagName)).toBe("A");
  await expect(biolib.locator("strong")).toHaveText("BioLib");
  await expect(biolib.locator("small")).toHaveText("形式化生物学与自动发现");
  await expect(menu.getByRole("menuitem", { name: /BioLib.*形式化生物学与自动发现/ })).toHaveCount(
    1,
  );

  await page.keyboard.press("ArrowUp");
  await expect(links.nth(1)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(links.nth(0)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await expect(menu).toBeHidden();
  await expect(dock.locator(".network-dock__foot")).toContainText("BIOLIB");
});

test("@regression @responsive BioLib 站点入口在窄桌面与移动端不造成横向溢出", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 720 });
  await page.goto(ROUTES.home);

  const nav = page.getByRole("navigation", { name: "主导航" });
  await nav.getByRole("button", { name: "项目子菜单" }).click();
  const navLink = nav.getByRole("link", { name: "BioLib", exact: true });
  await expect(navLink).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(900);

  const narrowLayout = await readDesktopLayout(page);
  expectHeaderFits(narrowLayout);
  expect(narrowLayout.searchWidth).toBeLessThanOrEqual(48);
  expect(narrowLayout.searchLabelDisplay).toBe("none");

  await page.setViewportSize({ width: 1024, height: 720 });
  await page.goto(ROUTES.home);
  const wideLayout = await readDesktopLayout(page);
  expectHeaderFits(wideLayout);
  expect(wideLayout.searchLabelDisplay).not.toBe("none");
  expect(wideLayout.shortcutDisplay).not.toBe("none");
  expect(wideLayout.shortcutHeight).toBeLessThan(24);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(ROUTES.home);
  await page.getByRole("button", { name: "打开站点导航" }).click();

  const menu = page.getByRole("menu", { name: "站点导航" });
  await expect(menu).toBeVisible();
  const biolib = menu.locator(`a.network-dock__link[href="${BIOLIB_URL}"]`);
  await biolib.scrollIntoViewIfNeeded();
  await expect(biolib).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  const box = await menu.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(375);
  expect(
    await menu.evaluate((element) => element.scrollWidth - element.clientWidth),
  ).toBeLessThanOrEqual(1);
});

test("@regression @responsive 小熊只下载一张，搜索按需加载并接续早期输入", async ({
  page,
}, info) => {
  const requests: string[] = [];
  page.on("request", (req) => requests.push(req.url()));
  const hydration = Promise.withResolvers<void>();
  await page.route(/\/_astro\/SearchPage\.[^/]+\.js$/, async (route) => {
    await hydration.promise;
    await route.continue();
  });
  try {
    await page.goto("/");
    await expect(page.locator(".site-header")).toHaveAttribute("data-hydrated", "true");
    expect(requests.filter((url) => url.includes("/_astro/bear-line."))).toHaveLength(1);
    expect(requests.some((url) => url.includes("/_astro/SearchPage."))).toBe(false);
    const marks = page.locator(".intro .social span");
    for (const mask of await marks.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).maskImage),
    )) {
      expect(mask).toContain("data:image/svg+xml");
    }
    const stars = page.locator(".orbit .star").first();
    const reduced = info.project.use.contextOptions?.reducedMotion === "reduce";
    if (reduced) await expect(stars).toHaveCSS("animation-name", "none");
    else await expect(stars).not.toHaveCSS("animation-name", "none");
    await page.locator("#search").click();
    await page.locator("#site-search .sp__input").fill("BioLib");
  } finally {
    hydration.resolve();
  }
  await expect(page.locator("#site-search")).toHaveAttribute("data-hydrated", "true");
  await expect(page.locator(".sp__input")).toHaveValue("BioLib");
  await expect(page.locator(".sp__row-title").first()).toHaveText("BioLib");
  await page.keyboard.press("Escape");
  await expect(page.locator("#search")).toBeFocused();
  expect(requests.some((url) => /ciyuanweb\.cn|api\.deepseek\.com/.test(url))).toBe(false);
});
