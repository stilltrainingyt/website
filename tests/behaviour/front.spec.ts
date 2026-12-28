import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, VIEWS, SITE_DIR, SITE_ORIGIN, editionOf, serveSite } from '../targets';

// The site's own home page (step 33): its entries, model finder, Shorts, ideas board and emails,
// at every width. The design's home page, which the samples draw, is home.spec.ts's. YouTube is a
// stand-in that says it is ready, as in the episode page's tests, and keeps what it is told.
const HOME = `${SITE_ORIGIN}/`;
const IDEAS = fs.readdirSync('src/content/ideas').filter((name) => name.endsWith('.md')).length;
const YEAR = JSON.parse(fs.readFileSync('src/data/contributions.json', 'utf8')) as { from: string; levels: string; counts: number[] };
const TOTAL = `${YEAR.counts.reduce((sum, n) => sum + n, 0).toLocaleString('en')} contributions in the last year`;
const EMAILS = ['stilltraining.ai@gmail.com', 'vnpratyush2006@gmail.com'];
const PLAYER = `<script>addEventListener('message',function(e){var m=JSON.parse(e.data);
  if(m.event==='listening'){parent.postMessage(JSON.stringify({event:'onReady'}),'*');parent.postMessage(JSON.stringify({event:'onStateChange',info:1}),'*');}
  if(m.func)document.title+=' '+m.func;});</script>`;

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}
const openHome = async (page: Page) => {
  await serveSite(page.context());
  await page.route('https://i.ytimg.com/**', (route) => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="16"/>' }));
  await page.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: PLAYER }));
  await page.goto(HOME);
};
const copies = (page: Page) => page.addInitScript(() => {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (words: string) => { (window as unknown as { copied: string }).copied = words; } } });
});
const copied = (page: Page) => page.evaluate(() => (window as unknown as { copied: string }).copied);

test('without scripts, the page as built names every project, model, article, video, idea and address', () => {
  const html = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
  for (const title of ['Open-source AI projects', 'Local AI model catalogue', 'AI articles and videos', 'About Pratyush P', 'AI Video Studio', 'SpockChat', 'Paper Reproducer', ...EMAILS]) expect(html).toContain(title);
  for (const id of ['tXSXwpumkJI', 'UIx23Jx6ghY']) expect(html).toContain(`https://www.youtube.com/shorts/${id}`);
  expect(html.match(/ data-idea /g) ?? []).toHaveLength(IDEAS);
  expect(html).not.toContain('id="gd"');
  expect(html.match(/<h1[ >]/g), 'one h1 for each edition').toHaveLength(2);
  expect(html, 'no small label on the cover (step 41)').not.toMatch(/(Field journal|Pocket edition) · vol/i);
});

test('without scripts, the page as built gives the contribution total and a resume that is there', () => {
  const html = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
  expect(html).toContain(TOTAL);
  const file = /<a class="btn" href="\/([a-z0-9-]+\.pdf)" download/.exec(html)?.[1];
  expect(file).toBeTruthy();
  expect(fs.readFileSync(path.join(SITE_DIR, file!)).subarray(0, 5).toString()).toBe('%PDF-');
});

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: { width: view.width, height: view.height }, isMobile: view.mobile, hasTouch: view.mobile });

    test('its entries stand in order, within the width, and the buttons lead to them', async ({ page }) => {
      const errors = watchErrors(page);
      await openHome(page);
      expect(await page.locator('[data-leaf]').evaluateAll((all) => all.map((leaf) => leaf.id))).toEqual(['cover', 'projects', 'models', 'writing', ...(IDEAS ? ['ideas'] : []), 'about']);
      const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((e) => e.id));
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      await expect(page.locator(editionOf(view) === 'desktop' ? '#premise' : '#why')).toHaveCount(1);
      await page.locator('#cover [data-go="models"]').click();
      await expect.poll(() => page.locator('#models').evaluate((leaf) => Math.abs(leaf.getBoundingClientRect().top))).toBeLessThan(120);
      expect(errors).toEqual([]);
    });

    for (const how of ['opened', 'turned to']) test(`the long walk stays folded until it nears, holds the window while the scroll carries it past, and lets go, ${how}`, async ({ page }) => {
      const errors = watchErrors(page);
      await openHome(page);
      if (how === 'turned to') {
        await page.locator('[data-route="episodes"]:visible').first().click();
        await expect(page.locator('[data-page="home"]')).toHaveCount(0);
        await page.goBack();
        await expect(page.locator('.arriving')).toHaveCount(0);
      }
      const pin = page.locator('.walkpin');
      await expect(pin, 'opened once the page is still, so it can be read and searched').not.toHaveClass(/far/, { timeout: 8000 });
      const start = () => page.locator('.walk').evaluate((walk) => walk.getBoundingClientRect().top + scrollY);
      const go = async (y: number) => { await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y); };
      await go(await start() - 40);
      await expect(page.locator('.walktrack')).toHaveClass(/tied/);
      const from = await start();
      const run = await page.locator('.walk').evaluate((walk) => (walk as HTMLElement).offsetHeight - walk.querySelector<HTMLElement>('.walkpin')!.offsetHeight);
      const top = () => pin.evaluate((e) => Math.abs(e.getBoundingClientRect().top));
      const lefts: number[] = [];
      for (const part of [0, 0.5, 1]) {
        await go(from + run * part);
        await expect.poll(top, `held at ${part}`).toBeLessThan(2);
        lefts.push(await page.locator('.walktrack').evaluate((e) => e.getBoundingClientRect().left));
      }
      expect(lefts[0]! - lefts[1]!).toBeGreaterThan(run * 0.4);
      const end = await page.locator('.walktrack').evaluate((e) => e.getBoundingClientRect().right - innerWidth);
      expect(Math.abs(end), 'the last drawing ends at the edge of the window').toBeLessThan(2);
      await go(from + run + 200);
      await expect.poll(top, 'let go').toBeGreaterThan(190);
      for (const img of await page.locator('.walktrack img:visible').all()) await expect.poll(() => img.evaluate((e) => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      expect(errors).toEqual([]);
    });

    test('a dot of the long walk leads to its stop, and shows where the visitor is', async ({ page }) => {
      await openHome(page);
      await page.locator('.walk').scrollIntoViewIfNeeded();
      await page.evaluate(() => scrollTo({ top: document.querySelector('.walk')!.getBoundingClientRect().top + scrollY, behavior: 'instant' }));
      await expect(page.locator('.walktrack')).toHaveClass(/tied/);
      await page.locator('[data-stop="5"]').click();
      const lit = () => page.locator('[data-stop] span').evaluateAll((all) => all.flatMap((dot, i) => getComputedStyle(dot, '::after').opacity === '1' ? [i] : []));
      await expect.poll(lit).toEqual([5]);
      await expect.poll(() => page.locator('.walktrack figure').nth(5).evaluate((e) => { const box = e.getBoundingClientRect(); return Math.abs(box.left + box.width / 2 - innerWidth / 2); })).toBeLessThan(30);
    });

    test('for a visitor who asked for less motion, the long walk is a strip to scroll sideways', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openHome(page);
      const view = page.locator('.walkview');
      await view.scrollIntoViewIfNeeded();
      await expect(page.locator('.walkbar')).toBeHidden();
      expect(await page.locator('.walk').evaluate((e) => (e as HTMLElement).offsetHeight - e.querySelector<HTMLElement>('.walkpin')!.offsetHeight)).toBeLessThan(2);
      expect(await view.evaluate((e) => { e.scrollLeft = 1e6; return e.scrollLeft; })).toBeGreaterThan(500);
      await expect(page.getByRole('heading', { name: 'A city grown from a chip' })).toBeInViewport();
    });

    test('the finder shows the models that fit, copies a command, and hands a name to the catalogue', async ({ page }) => {
      const errors = watchErrors(page);
      await copies(page);
      await openHome(page);
      const rows = page.locator('#models .mrow:not([hidden])');
      for (const job of ['chat', 'coding', 'reasoning']) {
        await page.locator(`#models [data-job="${job}"]`).click();
        for (const memory of [0, 8, 16, 24, 48]) {
          await page.locator(`#models [data-memory="${memory}"]`).click();
          const count = await rows.count();
          expect(count, `${job}, ${memory} GB`).toBeGreaterThan(0);
          expect(count, `${job}, ${memory} GB`).toBeLessThanOrEqual(4);
        }
      }
      const tag = rows.first().locator('.mtag').first();
      await tag.click();
      expect(await copied(page)).toBe(await tag.getAttribute('data-copy'));
      await page.locator('#models input[name="find"]').fill('qwen');
      await page.locator('#models form button').click();
      await page.waitForURL('**/models/?find=qwen');
      await expect(page.locator('#catalogue [data-find]')).toHaveValue('qwen');
      for (const name of await page.locator('#catalogue .mrow:not([hidden])').allTextContents()) expect(name.toLowerCase()).toContain('qwen');
      expect(errors).toEqual([]);
    });

    test('a Short plays on the page, and starting the other pauses it', async ({ page }) => {
      const errors = watchErrors(page);
      await openHome(page);
      await expect(page.locator('iframe')).toHaveCount(0);
      const players = page.locator('#videos [data-player]');
      await expect(players).toHaveCount(2);
      for (const [i, id] of [[0, 'tXSXwpumkJI'], [1, 'UIx23Jx6ghY']] as const) {
        await players.nth(i).locator('.play').click();
        await expect(players.nth(i).locator('iframe')).toHaveAttribute('src', new RegExp(`^https://www\\.youtube-nocookie\\.com/embed/${id}\\?autoplay=1`));
        await page.waitForTimeout(600);
      }
      const first = page.frames().find((frame) => frame.url().includes('tXSXwpumkJI'))!;
      expect(await first.title()).toContain('pauseVideo');
      expect(page.url()).toBe(HOME);
      expect(errors).toEqual([]);
    });

    test('the contribution table has a square for each active day, shaded and named as GitHub has it', async ({ page }) => {
      const errors = watchErrors(page);
      await openHome(page);
      const active = YEAR.counts.flatMap((count, i) => (count > 0 ? [{ count, level: YEAR.levels[i], date: new Date(Date.parse(YEAR.from) + i * 86_400_000) }] : []));
      const drawn = await page.locator('#github .contribs rect').evaluateAll((all) => all.map((day) => [day.getAttribute('class'), day.textContent]));
      expect(drawn).toEqual(active.map(({ count, level, date }) => [`l${level}`, `${count} contribution${count === 1 ? '' : 's'} on ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}`]));
      const quiet = await page.locator('#github .contribs path').evaluateAll((all) => all.map((path) => path.getAttribute('d')!.split('M').length - 1).reduce((sum, n) => sum + n, 0));
      expect(quiet + active.length).toBe(YEAR.counts.length);
      await expect(page.getByRole('img', { name: TOTAL })).toHaveCount(1);
      expect(errors).toEqual([]);
    });

    test('the cover leads to the framed resume, which opens, and downloads as a PDF', async ({ page }) => {
      const errors = watchErrors(page);
      await openHome(page);
      await page.locator('#cover [data-go="resume"]').click();
      await expect(page.locator('#resume')).toBeInViewport({ ratio: 0.5 });
      await expect.poll(() => page.locator('#resume img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth / img.naturalHeight)).toBeCloseTo(900 / 1273, 3);
      const button = page.locator('#about .btn[download]');
      await expect(page.locator('#resume a')).toHaveAttribute('href', (await button.getAttribute('href'))!);
      const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
      expect(download.suggestedFilename()).toBe('pratyush-resume.pdf');
      expect(page.url()).toBe(HOME);
      expect(errors).toEqual([]);
    });

    test('both emails copy, and say so', async ({ page }) => {
      await copies(page);
      await openHome(page);
      for (const [i, address] of EMAILS.entries()) {
        await page.locator('#about [data-copy]').nth(i).click();
        expect(await copied(page)).toBe(address);
        await expect(page.locator('#about [data-said]')).toHaveText(`Copied: ${address}`);
      }
    });

    test('an idea grows into its own page, and leads back to the board', async ({ page }) => {
      test.skip(IDEAS === 0, 'no ideas are clipped');
      const errors = watchErrors(page);
      await openHome(page);
      const note = page.locator('[data-idea]').first();
      const [title, href] = [await note.locator('b').textContent(), await note.getAttribute('href')];
      await note.click();
      await expect(page).toHaveURL(new URL(href!, HOME).href);
      await expect(page.locator('#idea .arttitle')).toHaveText(title!);
      // The grown note has gone, and the page is the only one.
      await expect(page.locator('body > div[aria-hidden="true"][style*="z-index"]')).toHaveCount(0);
      await expect(page.locator('[data-page]')).toHaveCount(1);
      await page.locator('#idea [data-then="ideas"]').click();
      await expect(page).toHaveURL(HOME);
      await expect.poll(() => page.locator('#ideas').evaluate((leaf) => Math.abs(leaf.getBoundingClientRect().top))).toBeLessThan(120);
      expect(errors).toEqual([]);
    });
  });
}

// The cover's engraving (step 42).
for (const view of VIEWS) {
  for (const paper of ['light', 'dark'] as const) {
    test(`${view.name} › ${paper} paper: the cover fetches its own engraving alone, Echo leaps, and the other paper brings the other`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: view.width, height: view.height }, isMobile: view.mobile, hasTouch: view.mobile, colorScheme: paper });
      const page = await context.newPage();
      const errors = watchErrors(page);
      const fetched: string[] = [];
      page.on('request', (r) => { if (/\/images\/(echo-)?shore-/.test(r.url())) fetched.push(r.url()); });
      await openHome(page);
      const shown = () => page.locator('.shore img').filter({ visible: true }).evaluateAll((all) => (all as HTMLImageElement[]).filter((img) => img.naturalWidth > 0).map((img) => img.currentSrc));
      const other = paper === 'light' ? 'dark' : 'light';
      await expect.poll(shown).toHaveLength(2);
      for (const src of [...await shown(), ...fetched]) expect(src).toContain(`shore-${paper}`);
      // Asked for ahead and shown, but fetched once.
      expect(new Set(fetched).size).toBe(fetched.length);

      const echo = page.getByRole('button', { name: 'Send Echo round for one more episode' });
      await echo.click();
      expect(await echo.evaluate((button) => getComputedStyle(button).animationName)).toBe('leap');
      await expect(page.locator('#epCount').filter({ visible: true })).toHaveText('Episode 002');
      await expect(echo).not.toHaveClass(/\bgo\b/);

      await page.locator('#themeBtn').filter({ visible: true }).click();
      await expect.poll(async () => (await shown()).filter((src) => src.includes(`shore-${other}`))).toHaveLength(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
      await context.close();
    });
  }
}
