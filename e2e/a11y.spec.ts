import { expect, test } from '@playwright/test';
import { boot, driveAllStates, expectBaselineNotStale, NARROW, reportCollected, watchPageErrors } from './gate';

for (const width of ['desktop', 'phone'] as const) {
  test(`no WCAG A/AA violations in dark theme at ${width} width`, async ({ page }) => {
    test.setTimeout(1_800_000);
    const errors = watchPageErrors(page);
    if (width === 'phone') await page.setViewportSize(NARROW);
    await boot(page, 'dark');
    await driveAllStates(page, width);
    expect(errors, errors.join('\n')).toEqual([]);
    expectBaselineNotStale();
    reportCollected();
  });
}
