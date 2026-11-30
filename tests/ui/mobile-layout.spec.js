import { test, expect } from '@playwright/test';

test('Random number actions remain readable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/random-number/');
  const buttons = page.locator('.random-number-actions > button');
  await expect(buttons).toHaveCount(3);
  const bounds = await buttons.evaluateAll((elements) => elements.map((element) => {
    const rect = element.getBoundingClientRect();
    return { top: rect.top, width: rect.width, height: rect.height };
  }));
  expect(bounds[0].width).toBeGreaterThan(0);
  expect(bounds[1].width).toBe(bounds[0].width);
  expect(bounds[2].width).toBe(bounds[0].width);
  expect(bounds[1].top).toBeGreaterThan(bounds[0].top);
  expect(bounds[2].top).toBeGreaterThan(bounds[1].top);
});

test('Time tool links remain readable and tappable on mobile', async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    for (const path of ['/stopwatch/', '/countdown-timer/', '/alarm-clock/']) {
      await page.goto(path);
      const links = page.locator('.time-tools-tabs > a');
      await expect(links).toHaveCount(4);
      const bounds = await links.evaluateAll((elements) => elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, height: rect.height };
      }));
      expect(bounds.every((item) => item.height >= 44 && item.left >= 0 && item.right <= width)).toBe(true);
      expect(bounds[0].right).toBeLessThanOrEqual(bounds[1].left);
      expect(bounds[0].bottom).toBeLessThanOrEqual(bounds[2].top);
      expect(bounds[2].right).toBeLessThanOrEqual(bounds[3].left);
    }
  }
});

test('Stopwatch lap controls and table remain usable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/stopwatch/');
  const exportButton = page.locator('#export-laps-btn');
  await expect(exportButton).toBeDisabled();
  const empty = await page.locator('#stopwatch-laps-empty').boundingBox();
  const table = await page.locator('.stopwatch-laps-table').boundingBox();
  expect(table.y).toBeGreaterThan(empty.y + empty.height);
  await page.locator('#start-stopwatch').click();
  await page.locator('#lap-stopwatch').click();
  await expect(page.locator('#stopwatch-laps tr')).toHaveCount(1);
  await expect(exportButton).toBeEnabled();
  await expect(page.locator('#stopwatch-laps-empty')).not.toBeVisible();
});

test('Mobile clock displays fit without clipping', async ({ page }) => {
  for (const width of [320, 375, 390]) {
    await page.setViewportSize({ width, height: 812 });
    for (const [path, selector] of [['/stopwatch/', '#stopwatch-display'], ['/countdown-timer/', '#timer-display']]) {
      await page.goto(path);
      const fits = await page.locator(selector).evaluate((element) => element.scrollWidth <= element.clientWidth);
      expect(fits).toBe(true);
    }
  }
});

test('Encoder formats and JSON actions fit and work on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/encoder-decoder/');
  const formats = page.locator('.encoder-format-options');
  expect(await formats.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.locator('label[for="format-url"]').click();
  await expect(page.locator('#format-url')).toBeChecked();
  await page.goto('/json-formatter/');
  const clear = page.locator('#clear-btn');
  const bounds = await clear.boundingBox();
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
  await expect(clear).toBeVisible();
});

test('Color wheel fits on mobile and responds to selection', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/color-picker/');
  const wheel = page.locator('#color-wheel');
  const fits = await wheel.evaluate((element) =>
    element.getBoundingClientRect().width <= element.parentElement.getBoundingClientRect().width
  );
  expect(fits).toBe(true);
  const before = await page.locator('#hex-input').inputValue();
  const bounds = await wheel.boundingBox();
  await wheel.click({ position: { x: bounds.width / 2, y: bounds.height / 2 } });
  expect(await page.locator('#hex-input').inputValue()).not.toBe(before);
});

test('Sound preview buttons remain visible without icon fonts', async ({ page }) => {
  await page.route('**/font-awesome/**', (route) => route.abort());
  await page.setViewportSize({ width: 320, height: 812 });
  for (const [path, selector] of [['/countdown-timer/', '#timer-test-sound-btn'], ['/alarm-clock/', '#alarm-test-sound-btn']]) {
    await page.goto(path);
    const button = page.locator(selector);
    await expect(button).toHaveText(/Nghe thử/i);
    const bounds = await button.boundingBox();
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
  }
});
