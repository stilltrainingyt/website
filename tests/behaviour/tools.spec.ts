import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, VIEWS, SITE_DIR, SITE_ORIGIN, serveSite } from '../targets';
import { fixtureDist } from '../fixtures/sites';

// The laptop check (step 29), a project's demo (step 30), the size study (step 31) and the share
// cards (step 32), on the site's own build. Expected figures are written out, not worked out by
// the site's own rule again: the study's are the ones its README gives.
const built = (...file: string[]) => fs.readFileSync(path.join(SITE_DIR, ...file), 'utf8');
const open = async (page: Page, address: string) => { await serveSite(page); await page.goto(`${SITE_ORIGIN}${address}`); };
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

test('a design sample has neither the laptop check nor the study', () => {
  for (const page of ['laptop', 'bigger-or-better']) expect(fs.existsSync(path.join(fixtureDist('home'), page))).toBe(false);
});

test('each result is in its page as built: its count, and only picks whose download plus a fifth fits', () => {
  for (const memory of [4, 6, 8, 10, 12, 16, 20, 24, 32, 48, 64, 96, 128]) {
    const html = built('laptop', `${memory}-gb`, 'index.html');
    const count = /Your (\d+) GB machine runs (\d+) models/.exec(html)!;
    expect(count[1]).toBe(String(memory));
    expect(html).toContain(`<title>${count[2]} Local AI Models That Run on ${memory} GB · StillTraining</title>`);
    const picks = [...html.matchAll(/data-copy="ollama run [^"]+"><b>[^<]+<\/b><span>([\d.]+) (GB|MB)/g)].map((m) => Number(m[1]) / (m[2] === 'MB' ? 1000 : 1));
    expect(picks.length, `${memory} GB`).toBeGreaterThan(5);
    for (const size of picks) expect(size * 1.2, `${memory} GB`).toBeLessThanOrEqual(memory + 0.01);
    expect(html).not.toContain('only: 0.');
  }
});

for (const view of VIEWS.filter((v, i, all) => all.findIndex((o) => (o.width < 900) === (v.width < 900)) === i)) {
  test.describe(view.name, () => {
    test.use({ viewport: { width: view.width, height: view.height } });

    test('a typed memory goes to the largest size within it, and the result shares its address', async ({ page, context }) => {
      const errors = watchErrors(page);
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined }); });
      for (const [typed, size] of [['18', 16], ['2', 4], ['500', 128]] as const) {
        await open(page, '/laptop/');
        await page.fill('#laptop-memory', typed);
        await page.locator('[data-laptop] button').click();
        await page.waitForURL(`**/laptop/${size}-gb/`);
      }
      await page.locator('[data-share]').click();
      await expect(page.locator('[data-said]')).toHaveText(/^Link copied|^Copy this link: .*\/laptop\/128-gb\/$/);
      expect(errors).toEqual([]);
    });

    test('the study picks the biggest and the best that fit, and answers the controls and the pointer', async ({ page }) => {
      const errors = watchErrors(page);
      await open(page, '/bigger-or-better/');
      await expect(page.locator('[data-shown]')).toContainText('of 4,486');
      const best = page.locator('[data-pick="best"]');
      for (const [memory, name, score] of [[4, '3Bgeneralv2-ECE-PRYMMAL-Martial', '31.5'], [8, 'Chocolatine-Fusion-14B', '40.4'], [16, 'T3Q-qwen2.5-14b-v1.0-e3', '47.1']] as const) {
        await page.locator(`[data-memory="${memory}"]`).click();
        await expect(best.locator('[data-name]')).toContainText(name);
        await expect(best.locator('[data-score]')).toHaveText(score);
        await expect(page.locator('[data-ten] tr')).toHaveCount(10);
      }
      await page.locator('.plot').evaluate((plot) => plot.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(500);
      const chart = (await page.locator('[data-chart]').boundingBox())!;
      await page.mouse.move(chart.x + chart.width * 0.6, chart.y + chart.height * 0.5);
      await expect(page.locator('[data-dot]')).toHaveText(/B · scores \d/);
      await page.fill('[data-find]', 'no such model');
      await expect(page.locator('[data-gap]')).toHaveText('No model matches. Try more memory or another name.');
      await expect(page.locator('[data-picks]')).toBeHidden();
      await page.fill('[data-find]', '');
      await expect(page.locator('[data-picks]')).toBeVisible();
      expect(errors).toEqual([]);
    });

    test('the study works on a page a turn places', async ({ page }) => {
      const errors = watchErrors(page);
      await open(page, '/models/');
      await page.locator('#models-start [data-route="study"]').click();
      await expect(page.locator('#study [data-shown]')).toContainText('of 4,486');
      expect(errors).toEqual([]);
    });

    test('a project\'s demo keeps its place until its video is given', async ({ page }) => {
      await open(page, '/projects/ai-video-pipeline/');
      const demo = page.locator('#project-demo').filter({ visible: true });
      await expect(demo).toContainText('Demo video coming soon');
      await expect(demo.locator('[data-player]')).toHaveCount(0);
      expect(built('projects', 'spockchat', 'index.html')).not.toContain('id="project-demo"');
    });
  });
}

test('every page at an address of its own names a card that is there, 1200 by 630', () => {
  const pages = fs.readdirSync(SITE_DIR, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name === 'index.html').map((e) => path.join(e.parentPath, e.name));
  const without: string[] = [];
  for (const file of pages) {
    const html = fs.readFileSync(file, 'utf8');
    if (!html.includes('<link rel="canonical"')) { expect(html).not.toContain('property="og:'); continue; }
    const card = /<meta property="og:image" content="https:\/\/stilltraining\.in(\/images\/cards\/[^"]+)">/.exec(html)?.[1];
    if (!card) { without.push(file); continue; }
    const picture = fs.readFileSync(path.join(SITE_DIR, card));
    expect([picture.readUInt32BE(16), picture.readUInt32BE(20)], card).toEqual([1200, 630]);
    expect(picture.length, card).toBeLessThan(300_000);
  }
  expect(without, 'pages with no card: npm run build, npm run cards, then build again').toEqual([]);
});
