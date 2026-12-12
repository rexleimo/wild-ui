import { expect, test } from '@playwright/test';

for (const dark of [false, true]) {
  test('directory ' + (dark ? 'narrow dark' : 'wide light'), async ({ page }) => {
    await page.goto('/#/patterns/system');
    if (dark) {
      await page.setViewportSize({ width: 375, height: 820 });
      await page.getByRole('switch').press('Space');
      await page.mouse.move(0,0);
      await expect(page.locator('.rw-data-table')).toHaveAttribute('data-responsive','cards');
    }
    await expect(page.locator('.system-example')).toHaveScreenshot(dark ? 'cards.png' : 'table.png');
  });
}
