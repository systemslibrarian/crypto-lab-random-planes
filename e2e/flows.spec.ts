import { expect, test, type Page } from '@playwright/test';
import { boot } from './gate';

async function angle(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __RANDOM_PLANES_STATS__: () => { angle: number } }).__RANDOM_PLANES_STATS__().angle);
}

async function clickTurn(page: Page, fraction: number): Promise<void> {
  await page.locator('#turn').scrollIntoViewIfNeeded();
  const box = await page.locator('#turn').boundingBox();
  if (!box) throw new Error('Turn slider is not painted');
  await page.mouse.click(box.x + box.width * fraction, box.y + box.height / 2);
  const slider = page.locator('#turn');
  const target = -5 + 45 * fraction;
  for (let step = 0; step < 10; step += 1) {
    const current = Number(await slider.inputValue());
    if (Math.abs(current - target) < 0.01) break;
    await slider.press(current < target ? 'ArrowRight' : 'ArrowLeft');
  }
}

test('Java and browser inherit the exact RANDU edge-on camera', async ({ page }) => {
  await boot(page, 'dark');
  await clickTurn(page, 5 / 45);
  expect(await angle(page)).toBeLessThan(0.2);
  const randuAngle = await angle(page);
  await page.locator('#generator').selectOption('java');
  expect(await angle(page)).toBeCloseTo(randuAngle, 8);
  await expect(page.locator('#view-announcement')).toContainText('No sheets visible');
  await page.locator('#generator').selectOption('browser');
  expect(await angle(page)).toBeCloseTo(randuAngle, 8);
  await expect(page.locator('#view-announcement')).toContainText('No sheets visible');
});

test('canvas keyboard rotation, zoom, Overview and Reset have observable effects', async ({ page }) => {
  await boot(page, 'dark');
  const opening = await angle(page);
  await page.locator('#cloud-canvas').focus();
  await page.keyboard.press('ArrowLeft');
  expect(await angle(page)).not.toBeCloseTo(opening, 3);
  await page.locator('#zoom-in').click();
  await page.locator('#overview').click();
  expect(await angle(page)).toBeCloseTo(40, 1);
  await page.locator('#generator').selectOption('java');
  await page.locator('#reset').click();
  await expect(page.locator('#generator')).toHaveValue('randu');
  await expect(page.locator('#seed')).toHaveValue('12345');
  await expect(page.locator('#point-count')).toHaveValue('5000');
});

test('the Canvas 2D fallback keeps the lesson and prediction usable without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type.includes('webgl')) return null;
      return original.call(this, type, ...args);
    } as typeof original;
  });
  await boot(page, 'dark');
  await expect(page.locator('#cloud-canvas')).toHaveAttribute('data-renderer', 'canvas-2d');
  await clickTurn(page, 5 / 45);
  await expect(page.locator('#view-announcement')).toHaveText('15 separate sheets, seen edge-on');
  await page.locator('#java-recover-form button[type=submit]').click();
  await expect(page.locator('#java-prediction')).toHaveAttribute('data-state', 'success');
});

test('header navigation buttons have matching boxes and vertically centred icons', async ({ page }) => {
  await boot(page, 'dark');
  const controls = await page.locator('.cl-btn').evaluateAll((buttons) => buttons.map((button) => {
    const box = button.getBoundingClientRect();
    const icon = button.querySelector('svg')!.getBoundingClientRect();
    return {
      top: box.top,
      height: box.height,
      iconOffset: (icon.top + icon.height / 2) - (box.top + box.height / 2),
    };
  }));
  expect(controls).toHaveLength(2);
  for (const control of controls) {
    expect(control.height).toBe(44);
    expect(Math.abs(control.iconOffset)).toBeLessThanOrEqual(0.01);
  }
  expect(Math.abs(controls[0].top - controls[1].top)).toBeLessThanOrEqual(0.01);
});

test('a 360px viewport has no page overflow and keeps touch controls usable', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await boot(page, 'dark');
  const sizes = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.width);
  await page.locator('#generator').selectOption('java');
  await page.locator('#show-browser').click();
  await expect(page.locator('#generator')).toHaveValue('browser');
  await page.locator('#reset').click();
  await clickTurn(page, 5 / 45);
  await expect(page.locator('#colour-sheets')).toBeVisible();
  if (test.info().project.name === 'flows-mobile') await page.locator('#colour-sheets').tap();
  else await page.locator('#colour-sheets').click();
  await expect(page.locator('#colour-sheets')).toHaveAttribute('aria-pressed', 'true');
});

test('point count changes regenerate real positions and preserve the selected camera angle', async ({ page }) => {
  await boot(page, 'dark');
  await clickTurn(page, 25 / 45);
  const before = await angle(page);
  await page.locator('#point-count').fill('400');
  await page.locator('#settings-form button[type=submit]').click();
  await expect(page.locator('#sample-count')).toContainText('1,200 outputs');
  expect(await angle(page)).toBeCloseTo(before, 6);
  await page.locator('#point-count').fill('10000');
  await page.locator('#settings-form button[type=submit]').click();
  await expect(page.locator('#sample-count')).toContainText('30,000 outputs');
});
