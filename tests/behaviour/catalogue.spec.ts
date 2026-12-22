import fs from 'node:fs';
import path from 'node:path';
import { test, expect, VIEWS, SITE_DIR, SITE_ORIGIN, serveSite } from '../targets';
import { fixtureDist } from '../fixtures/sites';

// The models catalogue (step 26), /models/: every family of src/data/models.yaml once, on the
// site's own build. The expected answers are read off your spreadsheet, not worked out again.
const PAGE = `${SITE_ORIGIN}/models/`;
const built = () => fs.readFileSync(path.join(SITE_DIR, 'models', 'index.html'), 'utf8');

test('every family is in the page once, and each has a category', () => {
  const html = built();
  // The spreadsheet's own count: 286 families in the library, 24 of them cloud only.
  const names = [...html.matchAll(/<h3><a href="https:\/\/ollama\.com\/library\/([^"]+)"/g)].map((m) => m[1]);
  expect(names).toHaveLength(286 - 24);
  expect(new Set(names).size).toBe(names.length);
  expect([...html.matchAll(/class="mrow" data-in="([^"]*)"/g)].filter((m) => m[1] === '')).toEqual([]);
});

test('a design sample, with no models file, has neither the page nor its entry', () => {
  expect(fs.existsSync(path.join(fixtureDist('home'), 'models'))).toBe(false);
  expect(fs.readFileSync(path.join(fixtureDist('home'), 'index.html'), 'utf8')).not.toMatch(/<(button|a) [^>]*data-route="models"/);
});

test('without scripts every family is there to read', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  await serveSite(context);
  const page = await context.newPage();
  await page.goto(PAGE);
  await expect(page.locator('.mrow:not([hidden])')).toHaveCount(262);
  await expect(page.locator('[data-controls]')).toBeHidden();
  await context.close();
});

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: { width: view.width, height: view.height }, isMobile: view.mobile, hasTouch: view.mobile });
    const navs = view.width >= 900 ? ['.pnav', '.tabs'] : ['.dock'];

    test('each navigation leads to it, and category, memory and order choose its families', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      for (const nav of navs) {
        await page.goto(`${SITE_ORIGIN}/`);
        await page.locator(`${nav} [data-route="models"]`).click();
        await page.waitForURL(PAGE);
        await expect(page.locator(`${nav} [aria-current="true"]`)).toHaveText('Models');
      }
      await page.waitForTimeout(1000);
      const rows = page.locator('.mrow:not([hidden])');
      const names = () => page.locator('.mrow:not([hidden]) h3').allTextContents();
      const places = () => page.locator('.mrow:not([hidden]) .mplace').allTextContents();
      const line = page.locator('[data-shown]');
      const press = (name: string, value: string) => page.locator(`button[data-${name}="${value}"]`).click();

      await expect(line).toHaveText('262 of 262 families');
      await expect(rows).toHaveCount(20);

      // A category: its ranked families in their places, then those that are not ranked.
      await press('job', 'audio');
      expect((await names()).slice(0, 5)).toEqual(['gemma4', 'nemotron3', 'medgemma2', 'nemotron-3.5-bolt', 'lfm3-omni']);
      expect((await places()).slice(0, 5)).toEqual(['1', '2', '3', '4', '5']);
      expect((await names()).at(-1)).toBe('phonon');
      expect((await places()).at(-1)).toBe('–');

      // A memory: only families with a size that small, so none without a checked size.
      await press('memory', '8');
      await expect(line).toContainText('have a size for 8 GB');
      expect(await names()).not.toContain('phonon');
      await press('memory', '0');

      // Orders. Families without a size, window or score come last.
      await press('job', 'chat');
      await press('order', 'name');
      const alphabetical = await names();
      expect(alphabetical).toEqual([...alphabetical].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })));
      await press('job', 'embeddings');
      await press('order', 'size');
      expect((await names())[0]).toBe('all-minilm');
      await press('job', 'all');
      await press('order', 'score');
      expect((await names())[0]).toBe('ornith-1.5');

      // A name looks through every category, ranked or not.
      await press('order', 'place');
      await page.locator('[data-find]').fill('mistral');
      expect(await names()).toEqual(expect.arrayContaining(['mistral-small3.2', 'mistral', 'mistral-openorca']));

      const width = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(width[0]).toBeLessThanOrEqual(width[1]);
      expect(errors).toEqual([]);
    });
  });
}

test('on a phone 360 px wide, every name in the dock fits its button', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(PAGE);
  await page.evaluate(() => document.fonts.ready);
  const spare = await page.locator('.dock button').evaluateAll((buttons) => buttons.map((button) => {
    const range = document.createRange();
    range.selectNodeContents(button);
    return button.getBoundingClientRect().width - range.getBoundingClientRect().width;
  }));
  expect(spare).toHaveLength(7);
  for (const room of spare) expect(room).toBeGreaterThanOrEqual(0);
});
