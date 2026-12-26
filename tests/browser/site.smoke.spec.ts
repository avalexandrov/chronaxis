import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const origin = `http://127.0.0.1:4176${(process.env.SITE_BASE ?? '/').replace(/\/$/, '')}`;
const skillInstall = 'npx skills add avalexandrov/chronaxis --skill chronaxis';

test.describe('static discovery site', () => {
  test('home hero, keyboard selection, framework tabs, and live demos', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(`${origin}/`);
    await expect(page.getByRole('heading', { name: 'Framework-agnostic timelines for the web.' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Install the Chronaxis skill' }).locator('code')).toHaveText(skillInstall);
    const hero = page.getByLabel('Product launch timeline');
    const item = hero.getByRole('button', { name: 'Release scope' });
    await expect(item).toBeVisible();
    await item.focus();
    await item.press('Enter');
    await expect(item).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#hero-detail')).toContainText('Release scope');
    const beforeZoom = await item.boundingBox();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(async () => (await item.boundingBox())!.width).toBeGreaterThan(beforeZoom!.width);
    await page.getByRole('tab', { name: 'React' }).click();
    await expect(page.getByRole('tabpanel', { name: 'React' })).toContainText('initialRange');
    await page.getByRole('tab', { name: 'React' }).press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Vue' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Vue' })).toContainText(':initial-range');
    await page.getByRole('link', { name: 'Try Vue live' }).click();
    await expect(page.getByRole('heading', { name: 'Chronaxis in Vue' })).toBeVisible();
    await page.goto(`${origin}/`);
    await page.getByRole('tab', { name: 'Angular' }).click();
    await expect(page.getByRole('link', { name: '@chronaxis/angular on npm' })).toHaveAttribute('href', 'https://www.npmjs.com/package/@chronaxis/angular');
    await page.getByRole('link', { name: 'Try Angular live' }).click();
    await expect(page.getByRole('heading', { name: 'Release schedule' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Design review' })).toBeVisible();
    await page.goto(`${origin}/`);
    await page.getByRole('tab', { name: 'Svelte' }).click();
    await expect(page.getByRole('link', { name: '@chronaxis/svelte on npm' })).toHaveAttribute('href', 'https://www.npmjs.com/package/@chronaxis/svelte');
    await page.getByRole('link', { name: 'Try Svelte live' }).click();
    await expect(page.getByRole('heading', { name: 'Studio schedule' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Guitar' })).toBeVisible();
    await page.goto(`${origin}/`);
    await page.getByRole('tab', { name: 'Solid' }).click();
    await expect(page.getByRole('link', { name: '@chronaxis/solid on npm' })).toHaveAttribute('href', 'https://www.npmjs.com/package/@chronaxis/solid');
    await page.getByRole('link', { name: 'Try Solid live' }).click();
    await expect(page.getByRole('heading', { name: 'Observatory bookings' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Vega' })).toBeVisible();
    await page.goto(`${origin}/try/react/`);
    await expect(page.getByRole('heading', { name: 'Chronaxis — React Adapter' })).toBeVisible();
    await page.goto(`${origin}/try/vanilla/`);
    await expect(page.getByRole('heading', { name: 'Chronaxis — Vanilla TypeScript Demo' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  for (const [slug, label] of [
    ['project-release', 'Project / release planning'],
    ['deployment', 'Deployment timeline'],
    ['booking', 'Booking / resource schedule'],
    ['history', 'Historical / event timeline'],
  ]) {
    test(`${slug} route renders and selects`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await page.goto(`${origin}/examples/${slug}/`);
      await expect(page.getByRole('heading', { name: label, level: 1 })).toBeVisible();
      const timeline = page.getByLabel(`${label} timeline`);
      const first = timeline.getByRole('button').first();
      await expect(first).toBeVisible();
      const hostHeight = (await timeline.boundingBox())!.height;
      const contentHeight = (await timeline.locator('.chronaxis').boundingBox())!.height;
      expect(hostHeight).toBeGreaterThanOrEqual(contentHeight);
      await first.click();
      await expect(first).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#example-detail')).not.toContainText('Select an item');
      await page.getByRole('button', { name: 'Fit' }).click();
      await page.getByRole('button', { name: 'Zoom in' }).click();
      if (slug === 'project-release') {
        await page.getByRole('button', { name: 'Simulate update' }).click();
        await expect(page.getByRole('button', { name: 'Restore plan' })).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
  }

  test('standalone demos fit a phone viewport and share the default timeline colors', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const demo of ['vanilla', 'react', 'vue', 'angular', 'svelte', 'solid']) {
      await page.goto(`${origin}/try/${demo}/`);
      await expect(page.locator('header .framework')).toBeVisible();
      const item = page.locator('.chronaxis-item[aria-pressed="false"]').first();
      await expect(item).toHaveCSS('background-color', 'rgb(8, 8, 8)');
      expect(await page.evaluate(() => document.documentElement.scrollWidth), demo).toBeLessThanOrEqual(390);
      await item.press('Enter');
      await expect(page.locator('.chronaxis-item[aria-pressed="true"]').first()).toHaveCSS('background-color', 'rgb(255, 245, 0)');
    }
  });

  test('home and example have no serious accessibility findings', async ({ page }) => {
    for (const route of ['', 'examples/booking/']) {
      await page.goto(`${origin}/${route}`);
      const report = await new AxeBuilder({ page }).analyze();
      expect(report.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? ''))).toEqual([]);
    }
  });

  test('performance route renders', async ({ page }) => {
    await page.goto(`${origin}/performance/`);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('main a').first()).toBeVisible();
  });

  test('documentation index links to fetchable Markdown', async ({ request }) => {
    const index = await request.get(`${origin}/llms.txt`);
    expect(index.ok()).toBe(true);
    const text = await index.text();
    expect(text).toContain('# Chronaxis');
    const links = [...text.matchAll(/\]\((guide\/[a-z]+\.md)\)/g)].map(([, path]) => path);
    expect(links).toEqual(['guide/vanilla.md', 'guide/react.md', 'guide/vue.md', 'guide/angular.md', 'guide/svelte.md', 'guide/solid.md', 'guide/api.md', 'guide/versions.md']);
    for (const link of links) {
      const markdown = await request.get(new URL(link!, index.url()).toString());
      expect(markdown.ok()).toBe(true);
      expect(await markdown.text()).toMatch(/^# /);
    }
  });
});

test.describe('documentation without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('home exposes the skill install command', async ({ page }) => {
    await page.goto(`${origin}/`);
    const command = page.getByRole('region', { name: 'Install the Chronaxis skill' }).locator('code');
    await expect(command).toBeVisible();
    await expect(command).toHaveText(skillInstall);
  });

  for (const [slug, command, entryPoint] of [
    ['vanilla', 'npm install @chronaxis/browser', 'createTimeline'],
    ['react', 'npm install @chronaxis/react @chronaxis/browser', 'createRoot'],
    ['vue', 'npm install @chronaxis/vue @chronaxis/browser vue', 'createApp'],
    ['angular', 'npm install @chronaxis/angular@1.0.0 @chronaxis/browser@1.0.0', 'bootstrapApplication'],
    ['svelte', 'npm install @chronaxis/svelte@1.0.0 @chronaxis/browser@1.0.0', 'bind:this'],
    ['solid', 'npm install @chronaxis/solid@1.0.0 @chronaxis/browser@1.0.0', 'createSignal'],
  ] as const) {
    test(`${slug} shows the installation command and example`, async ({ page }) => {
      await page.goto(`${origin}/guide/${slug}/`);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('main pre').filter({ hasText: command })).toBeVisible();
      await expect(page.locator('main pre').filter({ hasText: entryPoint })).toBeVisible();
      if (['angular', 'svelte', 'solid'].includes(slug)) {
        const adapter = page.getByRole('link', { name: `@chronaxis/${slug}`, exact: true });
        await expect(adapter).toHaveAttribute('href', `https://www.npmjs.com/package/@chronaxis/${slug}`);
      }
      const markdown = page.getByRole('link', { name: 'View as Markdown' });
      const url = new URL((await markdown.getAttribute('href'))!, page.url());
      expect(url.toString()).toBe(`${origin}/guide/${slug}.md`);
      await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Package and API reference' }).click();
      await expect(page).toHaveURL(`${origin}/guide/api/`);
      await expect(page.getByRole('heading', { name: 'Chronaxis package and API reference' })).toBeVisible();
      await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Release documentation' }).click();
      await expect(page.getByRole('heading', { name: 'Chronaxis release documentation' })).toBeVisible();
    });
  }
});
