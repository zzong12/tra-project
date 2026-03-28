import { test, expect } from '@playwright/test';

test('home page renders the fast-path messaging', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('世界杯嘴替')).toBeVisible();
  await expect(page.getByText('本地快照优先，定向同步补新数据')).toBeVisible();
});
