import { expect, test } from '@playwright/test';
import { boot } from './gate';

async function turnEdge(page: import('@playwright/test').Page): Promise<void> {
  const slider = page.locator('#turn');
  await slider.scrollIntoViewIfNeeded();
  const box = await slider.boundingBox();
  if (!box) throw new Error('No slider bounds');
  await page.mouse.click(box.x + box.width * (5 / 45), box.y + box.height / 2);
  for (let step = 0; step < 10 && Number(await slider.inputValue()) > 0; step += 1) {
    await slider.press('ArrowLeft');
  }
  if (Number(await slider.inputValue()) < 0) await slider.press('ArrowRight');
}

test('published RANDU seed-1 values produce an independently checked exact third output', async ({ page }) => {
  await boot(page, 'dark');
  await page.locator('#seed').fill('1');
  await page.locator('#settings-form button[type=submit]').click();
  await expect(page.locator('#randu-first')).toHaveText('65539');
  await expect(page.locator('#randu-second')).toHaveText('393225');
  await page.locator('#randu-guess').fill('1769499');
  await page.locator('#randu-predict-form button[type=submit]').click();
  await expect(page.locator('#randu-prediction')).toHaveAttribute('data-state', 'success');
  await expect(page.locator('#randu-prediction')).toContainText('Two-output rule predicted: 1769499');
  await expect(page.locator('#randu-prediction')).toContainText('Independent generator produced: 1769499');
});

test('Java prediction uses published seed-42 values and altered observations cannot stay correct', async ({ page }) => {
  await boot(page, 'dark');
  await page.locator('#java-recover-form button[type=submit]').click();
  await expect(page.locator('#java-prediction')).toHaveAttribute('data-state', 'success');
  await expect(page.locator('#java-prediction')).toContainText('Predicted third: -1360544799');
  await expect(page.locator('#java-prediction')).toContainText('Independent generator produced: -1360544799');
  await page.locator('#java-first').fill('-1170105034');
  await expect(page.locator('#java-prediction')).toHaveText('No Java recovery run.');
  await page.locator('#java-recover-form button[type=submit]').click();
  await expect(page.locator('#java-prediction')).not.toHaveAttribute('data-state', 'success');
  await expect(page.locator('#java-prediction')).not.toContainText('EXACT');
});

test('generator, seed and point-count changes retire verdicts; reselecting the same generator does not', async ({ page }) => {
  await boot(page, 'dark');
  await page.locator('#generator').selectOption('java');
  await page.locator('#java-recover-form button[type=submit]').click();
  await expect(page.locator('#java-prediction')).toHaveAttribute('data-state', 'success');
  await page.locator('#generator').selectOption('java');
  await expect(page.locator('#java-prediction')).toHaveAttribute('data-state', 'success');
  await page.locator('#generator').selectOption('browser');
  await expect(page.locator('#java-prediction')).toHaveText('No Java recovery run.');
  await page.locator('#point-count').fill('600');
  await expect(page.locator('#randu-prediction')).toHaveText('No RANDU prediction checked.');
  await expect(page.locator('#settings-message')).toContainText('retired');
});

test('even, zero, blank and non-numeric RANDU seeds are refused with named causes', async ({ page }) => {
  await boot(page, 'dark');
  for (const [seed, cause] of [['2', 'odd'], ['0', 'Zero'], ['', 'odd whole-number'], ['abc', 'whole number']]) {
    await page.locator('#seed').fill(seed);
    await page.locator('#settings-form button[type=submit]').click();
    await expect(page.locator('#settings-message')).toContainText('Refused:');
    await expect(page.locator('#settings-message')).toContainText(cause);
    await expect(page.locator('#seed')).toHaveValue(seed);
  }
});

test('the exact-prediction fixture keeps its negative security claim visible', async ({ page }) => {
  await boot(page, 'dark');
  await page.locator('#seed').fill('1');
  await page.locator('#settings-form button[type=submit]').click();
  await page.locator('#randu-guess').fill('1769499');
  await page.locator('#randu-predict-form button[type=submit]').click();
  await expect(page.locator('[data-verdict="randu"]')).toHaveAttribute('data-state', 'success');
  await expect(page.locator('#randu-negative')).toBeVisible();
  await expect(page.locator('#randu-negative')).toContainText('do not establish unpredictability');
});

test('the edge-on announcement is tied to the actual fifteen-sheet state', async ({ page }) => {
  await boot(page, 'dark');
  await expect(page.locator('#colour-sheets')).toBeHidden();
  await turnEdge(page);
  await expect(page.locator('#sheet-count')).toHaveText('15');
  await expect(page.locator('#view-announcement')).toHaveText('15 separate sheets, seen edge-on');
  await expect(page.locator('#colour-sheets')).toBeVisible();
  await page.locator('#colour-sheets').click();
  await expect(page.locator('#colour-sheets')).toHaveAttribute('aria-pressed', 'true');
});

test('Web Crypto is a control with no prediction form and no security certificate', async ({ page }) => {
  await boot(page, 'dark');
  await page.locator('#show-browser').click();
  await expect(page.locator('#generator')).toHaveValue('browser');
  await expect(page.locator('#seed-field')).toBeHidden();
  await expect(page.locator('#browser-negative')).toBeVisible();
  await expect(page.locator('#browser-negative')).toContainText('not proof of security');
  await expect(page.locator('#control form')).toHaveCount(0);
  await expect(page.locator('#view-announcement')).not.toContainText('15 separate sheets');
});

test('reading and related labs are visible initially, outside main, with exact DOI links', async ({ page }) => {
  await boot(page, 'dark');
  const reading = page.locator('#further-reading');
  await expect(reading).toBeVisible();
  expect(await reading.evaluate((element) => element.parentElement?.tagName)).not.toBe('MAIN');
  const doi = reading.getByRole('link', { name: 'doi:10.1073/pnas.61.1.25', exact: true });
  await expect(doi).toHaveAttribute('href', 'https://doi.org/10.1073/pnas.61.1.25');
  await expect(page.locator('.related-demos')).toBeVisible();
  await expect(page.locator('.related-demos a')).toHaveCount(4);
});

test('an unapplied point count does not follow the reader to another generator', async ({ page }) => {
  await boot(page, 'dark');
  await page.locator('#generator').selectOption('browser');
  await page.locator('#point-count').fill('300');
  await page.locator('#generator').selectOption('randu');
  await expect(page.locator('#point-count')).toHaveValue('5000');
  await expect(page.locator('#sample-count')).toContainText('15,000 outputs');
  await expect(page.locator('#sheet-count')).toHaveText('15');
});

test('the edge-on announcement gives the number of sheets counted from the triples', async ({ page }) => {
  await boot(page, 'dark');
  await page.locator('#seed').fill('3');
  await page.locator('#point-count').fill('400');
  await page.locator('#settings-form button[type=submit]').click();
  await expect(page.locator('#sample-count')).toContainText('1,200 outputs');
  await page.evaluate(() => (window as unknown as { __seek: (angle: number) => void }).__seek(0));
  const counted = await page.locator('#sheet-count').textContent();
  expect(counted).toBe('14');
  await expect(page.locator('#view-announcement')).toHaveText(`${counted} separate sheets, seen edge-on`);
  await expect(page.locator('#sheet-explanation')).toContainText(`${counted} thin lines`);
});

test('the reveal opens within two degrees and not at three; other generators are never said to have the sheets', async ({ page }) => {
  await boot(page, 'dark');
  const seek = (angle: number) => page.evaluate((a) => (window as unknown as { __seek: (angle: number) => void }).__seek(a), angle);
  await seek(3);
  await expect(page.locator('#colour-sheets')).toBeHidden();
  await seek(1.8);
  await expect(page.locator('#colour-sheets')).toBeVisible();
  await page.locator('#colour-sheets').click();
  await expect(page.locator('#colour-sheets')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#randu-guess').fill('1');
  await expect(page.locator('#colour-sheets')).toHaveAttribute('aria-pressed', 'false');
  await seek(40);
  await page.locator('#generator').selectOption('browser');
  await expect(page.locator('#view-announcement')).toContainText('from RANDU’s edge-on angle');
});

test('a refused point count is marked on its own field', async ({ page }) => {
  await boot(page, 'dark');
  await page.locator('#point-count').fill('300');
  await page.locator('#settings-form button[type=submit]').click();
  await expect(page.locator('#point-count')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#seed')).not.toHaveAttribute('aria-invalid', 'true');
  await page.locator('#generator').selectOption('java');
  await expect(page.locator('#point-count')).toHaveValue('5000');
  await expect(page.locator('#point-count')).not.toHaveAttribute('aria-invalid', 'true');
});
