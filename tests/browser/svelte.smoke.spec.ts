import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const demo = `http://127.0.0.1:4176${process.env.SITE_BASE ?? '/'}try/svelte/`;

test('Svelte updates the schedule without losing navigation or selection', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(demo);
  const host = page.getByRole('region', { name: 'Studio sessions' });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const guitar = button('Guitar');
  const status = page.getByRole('status');
  const range = page.locator('.range');
  await expect(guitar).toBeVisible();
  expect((await button('Drums').boundingBox())!.y).toBeLessThan((await guitar.boundingBox())!.y);
  const initial = await range.innerText();
  await guitar.press('Enter');
  await expect(status).toContainText('Studio B · Engineer: Max');
  await button('Zoom in').click();
  await expect(range).not.toHaveText(initial);
  const zoomed = await range.innerText();
  await button('Add mastering').click();
  await expect(host.getByText('Mastering', { exact: true })).toBeVisible();
  await expect(range).toHaveText(zoomed);
  await expect(guitar).toHaveAttribute('aria-pressed', 'true');
  await button('Reset view').click();
  await expect(range).toHaveText(initial);
  await button('Final pass').click();
  await expect(status).toContainText('Engineer: Sam');
  await button('Remove mastering').click();
  await expect(button('Final pass')).toHaveCount(0);
  await expect(status).toHaveText('No session selected');
  await expect(host.locator('.chronaxis')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Svelte demo has no serious accessibility findings', async ({ page }) => {
  await page.goto(demo);
  await expect(page.getByRole('button', { name: 'Drums' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter(({ impact }) => impact === 'critical' || impact === 'serious')).toEqual([]);
});
