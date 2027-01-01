import { expect, test } from "@playwright/test";

test("@critical @responsive 自嘲熊眨眼、注视和打招呼不影响版面", async ({ page }, info) => {
  await page.goto("/");
  const bear = page.getByRole("button", { name: "和自嘲熊打招呼" });
  await expect(bear).toBeEnabled();
  const reduced = info.project.use.contextOptions?.reducedMotion === "reduce";
  const eyes = bear.locator(".eyes");
  const gaze = bear.locator(".gaze");
  const title = page.locator(".intro h1");
  const position = await title.boundingBox();
  if (reduced) {
    await expect(eyes).toHaveCSS("animation-name", "none");
  } else {
    // 将时间线停在闭眼帧，不依赖机器负载和截图时机。
    const heights = await eyes.evaluate((el) => {
      const animation = el.getAnimations()[0];
      animation.pause();
      animation.currentTime = 0;
      const open = el.getBoundingClientRect().height;
      animation.currentTime = 2244;
      const closed = el.getBoundingClientRect().height;
      animation.play();
      return { open, closed };
    });
    expect(heights.closed).toBeLessThan(heights.open * 0.25);
  }
  if (info.project.use.hasTouch) {
    await bear.tap();
  } else {
    await bear.hover({ position: { x: 5, y: 10 } });
    await expect(bear.locator(".cheeks")).toHaveCSS("opacity", "1");
    if (reduced) await expect(gaze).not.toHaveAttribute("transform", /translate/);
    else await expect(gaze).toHaveAttribute("transform", /translate\(-/);
    await page.mouse.move(0, 0);
    await expect(gaze).not.toHaveAttribute("transform", /translate/);
    await bear.focus();
    await page.keyboard.press("Enter");
  }
  await expect(bear.locator(".smile")).toHaveCSS("opacity", "1");
  await expect(gaze).toHaveCSS("opacity", "0");
  await expect(bear.locator(".smile")).toHaveCSS("opacity", "0");
  await expect(gaze).toHaveCSS("opacity", "1");
  expect(await title.boundingBox()).toEqual(position);
});

test("@critical 无脚本时自嘲熊显示原图", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto("/");
  const bear = page.locator(".intro .bear");
  await expect(bear).toBeDisabled();
  await expect(bear.locator("svg.expression")).toBeHidden();
  await expect(bear.locator("svg.orbit")).toHaveAttribute("aria-hidden", "true");
  await expect(bear.locator("img")).toBeVisible();
  await page.close();
});
