import { test, expect } from '@playwright/test';

test('library search, filtering, and favorites persist', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Your indicator library.' })).toBeVisible();
  await expect(page.locator('.indicator-card')).toHaveCount(6);
  await page.getByRole('textbox', { name: 'Search indicators' }).fill('Dark Orders');
  await expect(page.locator('.indicator-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Unfavorite Dark Orders', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Favorite Dark Orders', exact: true })).toBeVisible();
  await page.getByLabel('Filter platform').selectOption('MetaTrader 5');
  await expect(page.locator('.indicator-card')).toHaveCount(1);
  await expect(page.locator('.indicator-title')).toHaveText('Supertrend HA');
});

test('uploaded source can be saved and survives a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add indicator', exact: true }).click();
  await page.getByLabel('Indicator name').fill('My research tool');
  await page.locator('input[type=file]').setInputFiles({ name: 'research.pine', mimeType: 'text/plain', buffer: Buffer.from('//@version=6\nindicator("Research")') });
  await page.getByRole('button', { name: 'Save indicator' }).click();
  await expect(page.locator('.indicator-card')).toHaveCount(7);
  await page.reload();
  await expect(page.getByRole('link', { name: 'My research tool', exact: true })).toBeVisible();
});

test('mobile library has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.locator('.indicator-card')).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
