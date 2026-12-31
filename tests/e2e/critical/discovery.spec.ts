import { expect, test } from "@playwright/test";
import { settleEntrance } from "../support/entrance";
import { POSTS } from "../support/routes";

test("@critical @responsive 学科、关键词与体裁的组合在刷新和历史导航后保持一致", async ({
  page,
}) => {
  await page.goto("/categories/");
  const oncology = page.locator(".cat-card__link").filter({ hasText: "肿瘤学" });
  await expect(oncology.locator(".cat-card__count")).toHaveText("5");
  await oncology.click();
  await expect(page.locator(".post-list__item")).toHaveCount(5);
  await page.getByText("按体裁和关键词细筛", { exact: false }).click();
  const current = page.locator("[data-tl-item]:visible");
  await expect(current).toHaveCount(5);
  await page.locator("#tag").selectOption("乳腺癌");
  await expect(current).toHaveCount(2);
  await page.locator("#kind").selectOption("资源索引");
  await expect(current).toHaveCount(1);
  await expect(current).toContainText("乳腺癌组学资源");
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toEqual({
    topic: "肿瘤学",
    kind: "资源索引",
    tag: "乳腺癌",
  });
  await page.reload();
  await expect(current).toHaveCount(1);
  await page.locator("#reset-filter").click();
  await expect(page).toHaveURL("/archives/");
  await page.goBack();
  await expect(current).toHaveCount(1);
  await page.goForward();
  // 发布新笔记后，全量数随内容变化。前进后应恢复全部归档。
  await expect(current).toHaveCount(await page.locator("[data-tl-item]").count());
});

test("@critical @responsive 待读清单在文章和归档间同步，可移除", async ({ page }) => {
  await page.goto(POSTS.bioLib);
  const save = page.locator(".reading-tools .save-note");
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.locator(".reading-tools a").click();
  await expect(page.locator("[data-tl-item]:visible")).toHaveCount(1);
  await expect(page.locator("[data-tl-item]:visible")).toContainText("BioLib");
  await expect(page.locator("#copy-archive")).toBeHidden();
  await page.locator("[data-tl-item]:visible button").click();
  await expect(page.locator("#matches")).toContainText("还是空的");
  await page.reload();
  await expect(page.locator("[data-tl-item]:visible")).toHaveCount(0);
});

test("@critical @responsive 搜索区分应用、手记、教程和 GEO 记录，输入法确认不触发跳转", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#search").click();
  const dialog = page.locator("#site-search");
  const input = dialog.locator(".sp__input");
  const rows = dialog.getByRole("option");
  await input.fill("临床证据雷达");
  await expect(rows.first()).toContainText("应用");
  await input.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  await expect(dialog).toBeVisible();
  await input.fill("ResearchOS");
  await expect(rows.first().locator(".sp__row-title")).toHaveText("Research OS");
  await expect(rows.filter({ hasText: "复算教程" })).toHaveCount(1);
  await expect(rows.filter({ hasText: "手记" })).toHaveCount(0);
  await input.fill("BioLib");
  await expect(rows.first().locator(".sp__row-title")).toHaveText("BioLib");
  await expect(rows.filter({ hasText: "形式化生物学与自动发现" })).toContainText("手记");
  await input.fill("GSE169246");
  await expect(rows.first()).toContainText("队列");
  await input.press("Enter");
  await expect(page).toHaveURL(/#GSE169246$/);
  await expect(page.locator("#GSE169246")).toBeInViewport();
});

test("@critical @responsive 统计图按学科联动，关键词可直达同一组笔记", async ({ page }) => {
  await page.goto("/statistics/");
  await page.locator(".stats-pill").filter({ hasText: "肿瘤学" }).click();
  await expect(page.locator(".trend output")).toContainText("5 篇");
  const slider = page.getByRole("slider", { name: "起始月" });
  await slider.press("ArrowRight");
  await expect(page.getByRole("button", { name: "重置时间" })).toBeEnabled();
  await page.getByRole("button", { name: "重置时间" }).click();
  await page.locator("a.bar").filter({ hasText: "乳腺癌" }).click();
  await expect(page.locator("[data-tl-item]:visible")).toHaveCount(2);
});

test("@critical 系列目录与正文在中等宽度各自占位", async ({ page }) => {
  await page.goto("/posts/深度学习笔记十批量归一化/");
  await expect(page.locator(".series-nav")).toBeVisible();
  // 多个断点共用一个窗口，缩放和测量须依次执行。
  for (const width of [1099, 1100, 1140, 1179, 1180, 1280]) {
    // oxlint-disable-next-line no-await-in-loop
    await page.setViewportSize({ width, height: 850 });
    // oxlint-disable-next-line no-await-in-loop
    const metrics = await page.evaluate(() => {
      const main = document.querySelector(".article-body")!.getBoundingClientRect();
      const nav = document.querySelector(".series-nav")!.getBoundingClientRect();
      return { width: main.width, overlap: main.left < nav.right - 1 && main.top < nav.bottom - 1 };
    });
    expect(metrics.width).toBeGreaterThan(510);
    expect(metrics.overlap).toBe(false);
  }
});
test("@critical 首屏保持小熊与英文，项目悬停时明暗两种配色下标题始终可读", async ({ page }) => {
  const assets: string[] = [];
  page.on("request", (req) => assets.push(req.url()));
  await page.goto("/");
  await page.locator(".bear").click();
  await expect(page.locator(".bear")).toHaveClass(/happy/);
  const card = page.locator("main .project").first();
  // 滚动恢复和项目组入场都可能移动鼠标下的元素，按当前布局重新命中。
  const colors = async () => {
    await card.hover();
    return card.evaluate((el) => [
      getComputedStyle(el).backgroundColor,
      getComputedStyle(el.querySelector("h3")!).color,
    ]);
  };
  await card.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await settleEntrance(page.locator("main .projects"));
  await expect.poll(colors).toEqual(["rgb(9, 9, 9)", "rgb(255, 255, 255)"]);
  await page.locator("[data-theme-toggle]").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  // 重新进入深色首页，同时校验首次绘制和主题持久化。
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await card.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await settleEntrance(page.locator("main .projects"));
  await expect.poll(colors).toEqual(["rgb(250, 250, 250)", "rgb(17, 17, 17)"]);
  expect(
    assets.filter((src) =>
      /\/(ImageZoom|CodeBlock|i18n|initMdxComponents|slim|nyx-player)\./.test(src),
    ),
  ).toEqual([]);
});

test("@critical @responsive 旧分类与旧标签可回溯，当前关键词可查找", async ({ page }) => {
  await page.goto("/categories/医学课程/");
  await expect(page.locator("main")).toContainText("历史分类");
  await expect(page.locator(".post-list__item").first()).toBeVisible();
  await page.goto("/tags/生物信息学/");
  await expect(page.locator("main")).toContainText("历史标签");
  await page.goto("/tags/");
  await page.getByRole("searchbox", { name: "查找关键词" }).fill("gwas");
  const matches = page.locator("[data-keyword]:visible");
  await expect(matches).toHaveCount(1);
  await matches.locator("a").click();
  await expect(page.locator(".post-list__item")).toHaveCount(4);
});
test("@critical 项目页直接到达文献追踪、方法和证据链", async ({ page }) => {
  await page.goto("/projects/");
  const links = page.locator(".research-list a");
  await expect(links.filter({ hasText: "研究追踪" })).toHaveAttribute(
    "href",
    /ai4s-medicine-hot\/#\/watch$/,
  );
  await expect(links.filter({ hasText: "方法与信源" })).toHaveAttribute(
    "href",
    /clinical-evidence-radar\/#\/about$/,
  );
  await expect(links.filter({ hasText: "查看证据链" })).toHaveAttribute(
    "href",
    /BioLib\/#\/graph$/,
  );
});

test("@critical @responsive 个人链接与开源项目分组，路径与导航留出间距", async ({ page }) => {
  await page.goto("/about/");
  await expect(page.locator("main h1")).toHaveText("Forrest Gump");
  await expect(page.locator(".about-hero p")).toHaveCount(0);
  await expect(page.locator("#projects-heading")).toHaveText("开源项目");
  await expect(page.locator(".about-hero a")).toHaveCount(3);
  await expect(page.locator(".project-card")).toHaveCount(2);
  await expect(page.locator(".project-card").first()).toHaveAttribute(
    "href",
    "/projects/researchos/",
  );
  const spacing = await page.locator("body").evaluate((root) => {
    const rect = (sel: string) => root.querySelector(sel)!.getBoundingClientRect();
    return {
      inset: rect(".breadcrumb").top - rect(".site-header").bottom,
      gap: rect(".projects-grid").top - rect("#projects-heading").bottom,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  expect(spacing.inset).toBeGreaterThanOrEqual(30);
  expect(spacing.gap).toBeGreaterThanOrEqual(14);
  expect(spacing.overflow).toBeLessThanOrEqual(0);
});
