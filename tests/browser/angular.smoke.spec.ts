import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const demo = `http://127.0.0.1:4176${process.env.SITE_BASE ?? '/'}try/angular/`;

test('Angular preserves navigation and selection across data updates and remounts cleanly', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(demo);
  const timeline = page.getByRole('region', { name: 'Angular project timeline' });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const flows = button('User flows');
  const review = button('Design review');
  const dates = page.locator('.toolbar strong');
  await expect(flows).toBeVisible();
  expect((await flows.boundingBox())!.y).toBeLessThan((await review.boundingBox())!.y);
  const initial = await dates.innerText();
  await review.press('Enter');
  await expect(page.getByRole('status')).toContainText('Owner: Alex');
  await button('Zoom in').click();
  await expect(dates).not.toHaveText(initial);
  const zoomed = await dates.innerText();
  await button('Add launch').click();
  await expect(timeline.getByText('Launch', { exact: true })).toBeVisible();
  await expect(button('Rollout')).toBeVisible();
  await expect(dates).toHaveText(zoomed);
  await expect(review).toHaveAttribute('aria-pressed', 'true');
  await button('Fit').click();
  await expect(dates).not.toHaveText(zoomed);
  await button('Rollout').click();
  await expect(page.getByRole('status')).toContainText('Owner: Sam');
  await button('Remove launch').click();
  await expect(button('Rollout')).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('No task selected');

  await flows.click();
  await button('Hide timeline').click();
  await expect(timeline).toHaveCount(0);
  await expect(button('Zoom in')).toBeDisabled();
  await button('Show timeline').click();
  await expect(timeline.locator('.chronaxis')).toHaveCount(1);
  await expect(dates).toHaveText(initial);
  await expect(flows).toHaveAttribute('aria-pressed', 'false');
  await flows.click();
  await expect(page.getByRole('status')).toContainText('Owner: Mina');
  await button('Clear selection').click();
  await expect(flows).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('Angular demo has no serious accessibility findings', async ({ page }) => {
  await page.goto(demo);
  await expect(page.getByRole('button', { name: 'Design review' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter(({ impact }) => impact === 'critical' || impact === 'serious')).toEqual([]);
});
