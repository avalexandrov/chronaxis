import { strict as assert } from 'node:assert';
import { expect } from '@playwright/test';

export async function checkHydration(browser, url, selector) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || /NG05\d+|hydration_mismatch/.test(message.text())) errors.push(message.text());
  });

  // Hold the client bundle until we can retain a reference to the server's actual node.
  const scripts = Promise.withResolvers();
  try {
    await page.route('**/*.js', async route => {
      await scripts.promise;
      await route.continue();
    });
    await page.goto(url, { waitUntil: 'commit' });
    const host = page.locator(selector);
    await expect(host).toHaveCount(1);
    await expect(host).toBeEmpty();
    const original = await host.elementHandle();
    scripts.resolve();

    const review = host.getByRole('button', { name: 'Review' });
    await expect(review).toBeVisible();
    await expect(host.locator('.chronaxis')).toHaveCount(1);
    assert(await host.evaluate((node, serverNode) => node === serverNode, original),
      'Hydration replaced the server-rendered timeline host');
    await review.press('Enter');
    const status = page.getByRole('status');
    await expect(status).toHaveText('Activations: 1');

    const toggle = page.getByRole('button', { name: 'Toggle timeline' });
    await toggle.click();
    await expect(host).toHaveCount(0);
    assert(await original.evaluate(node => !node.querySelector('.chronaxis')),
      'The destroyed host retained its browser timeline');
    await toggle.click();
    await expect(host.locator('.chronaxis')).toHaveCount(1);
    await review.click();
    await expect(status).toHaveText('Activations: 2');
    assert.deepEqual(errors, []);
    console.log(`Verified hydration, activation and remount at ${url}`);
  } finally {
    scripts.resolve();
    await page.close();
  }
}
