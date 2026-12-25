// @vitest-environment node
import { expect, it } from 'vitest';

it('imports without browser globals', async () => {
  expect('document' in globalThis).toBe(false);
  await expect(import('./index')).resolves.toHaveProperty('TimelineComponent');
});
