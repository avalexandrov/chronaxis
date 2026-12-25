import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const demo = `http://127.0.0.1:4176${process.env.SITE_BASE ?? '/'}try/solid/`;

test('Solid batches changes and retains the viewport and selection', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(demo);
  const host = page.getByRole('region', { name: 'Telescope bookings' });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const deneb = button('Deneb');
  const status = page.getByRole('status');
  const range = page.locator('.toolbar strong');
  await expect(deneb).toBeVisible();
  expect((await button('Vega').boundingBox())!.y).toBeLessThan((await deneb.boundingBox())!.y);
  const initial = await range.innerText();
  await deneb.press('Enter');
  await expect(status).toContainText('Observer: Lin');
  await button('Zoom in').click();
  await expect(range).not.toHaveText(initial);
  const zoomed = await range.innerText();
  await button('Add south dome').click();
  await expect(host.getByText('South', { exact: true })).toBeVisible();
  await expect(range).toHaveText(zoomed);
  await expect(deneb).toHaveAttribute('aria-pressed', 'true');
  await button('Full night').click();
  await expect(range).toHaveText(initial);
  await button('M42').click();
  await expect(status).toContainText('Observer: Sam');
  await button('Remove south dome').click();
  await expect(button('M42')).toHaveCount(0);
  await expect(status).toHaveText('No booking selected');
  await expect(host.locator('.chronaxis')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Solid demo has no serious accessibility findings', async ({ page }) => {
  await page.goto(demo);
  await expect(page.getByRole('button', { name: 'Vega' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter(({ impact }) => impact === 'critical' || impact === 'serious')).toEqual([]);
});
