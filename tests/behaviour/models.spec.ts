import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, VIEWS, SITE_DIR, SITE_ORIGIN, serveSite } from '../targets';

// The guide to local models and its model finder (step 24), on the site's own build: the finder
// reads src/data/models.yaml, which no design sample has.
//
// Every ranked model is in the page as built, so it can be read without scripts and by search
// engines; the finder's script then shows the ones asked for. The expected answers here are
// written out from the article's own tables, not worked out by the script's rule again.

const ADDRESS = '/writing/best-local-llms-ollama-models-2027/';
const GUIDE = `${SITE_ORIGIN}${ADDRESS}`;
const built = () => fs.readFileSync(path.join(SITE_DIR, ADDRESS, 'index.html'), 'utf8');

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(`console: ${m.text()}`); });
  return errors;
}

const rows = (page: Page) => page.locator('.mrow:not([hidden])');
const names = (page: Page) => page.locator('.mrow:not([hidden]) h3').allTextContents();
const line = (page: Page) => page.locator('[data-shown]');
const press = (page: Page, name: string, value: string) => page.locator(`[data-finder] button[data-${name}="${value}"]`).click();

test.describe('the guide as built', () => {
  test('its records say what the page prints: the article, its questions and the first pick for each job', () => {
    const html = built();
    const graph = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1])['@graph'];
    expect(graph.map((record: { '@type': string }) => record['@type'])).toEqual(['Article', 'FAQPage', 'ItemList']);
    const [article, questions, picks] = graph;
    expect(html).toContain(`<h1 class="arttitle">${article.headline}</h1>`);
    expect(html.match(/<h1[ >]/g), 'one h1').toHaveLength(1);
    expect(questions.mainEntity).toHaveLength(8);
    for (const question of questions.mainEntity) {
      expect(html, question.name).toContain(`>${question.name}</h3>`);
      expect(question.acceptedAnswer.text.length, question.name).toBeGreaterThan(40);
    }
    expect(picks.itemListElement).toHaveLength(11);
    for (const pick of picks.itemListElement) expect(html, pick.url).toContain(`id="${new URL(pick.url).hash.slice(1)}"`);
  });

  test('its name in search results fits, and its own title leads the page', () => {
    const title = /<title>([^<]*)<\/title>/.exec(built())![1];
    expect(title).toBe('Best Local LLMs for 2027: 143 Ollama Models Ranked · StillTraining');
    expect(title.length).toBeLessThanOrEqual(70);
  });

  test('every ranked place is in the page, and every link within it leads somewhere', () => {
    const html = built();
    expect(html.match(/class="mrow"/g)).toHaveLength(143);
    const guide = html.slice(html.indexOf('id="article-body"'));
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    const links = [...guide.slice(0, guide.indexOf('</main>')).matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(11);
    expect(links.filter((id) => !ids.has(id))).toEqual([]);
  });
});

test('without scripts the whole ranking is there to read', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  await serveSite(context);
  const page = await context.newPage();
  await page.goto(GUIDE);
  await expect(rows(page)).toHaveCount(143);
  await expect(page.locator('[data-controls]')).toBeHidden();
  await context.close();
});

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: { width: view.width, height: view.height }, isMobile: view.mobile, hasTouch: view.mobile });

    test('memory, job and order choose the models together', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(GUIDE);
      await expect(line(page)).toHaveText('16 of 16 ranked places');
      expect((await names(page))[0]).toBe('qwen4');

      // 8 GB: the four general models with a size that small, each size marked.
      await press(page, 'memory', '8');
      await expect(line(page)).toHaveText('4 of 16 ranked places have a size for 8 GB');
      expect(await names(page)).toEqual(['gemma4', 'granite4.2', 'lfm2.5', 'llama3.1']);
      const tag = (name: string) => page.locator(`.mrow:not([hidden]) .mtag[data-copy="ollama run ${name}"]`);
      await expect(tag('gemma4:e4b')).toHaveAttribute('data-fit', 'fits');
      await expect(tag('gemma4:12b')).toHaveAttribute('data-fit', 'tight');
      await expect(tag('lfm2.5:24b')).toHaveAttribute('data-fit', 'big');

      // The order reads only the sizes that fit.
      await press(page, 'order', 'size');
      expect((await names(page))[0]).toBe('granite4.2');
      await press(page, 'order', 'score');
      expect((await names(page))[0]).toBe('lfm2.5');

      // Another job keeps the memory; its chapter is one press away.
      await press(page, 'order', 'place');
      await press(page, 'job', 'embeddings');
      await expect(line(page)).toContainText('have a size for 8 GB');
      await expect(page.locator('[data-chapter]')).toHaveAttribute('href', '#job-embeddings');
      await expect(page.locator('.mrow:not([hidden]) .mtag').first()).toHaveAttribute('data-copy', /^ollama pull /);

      // Every job at any memory: 143, twenty at a time.
      await press(page, 'job', 'all');
      await press(page, 'memory', '0');
      await expect(line(page)).toHaveText('143 of 143 ranked places');
      await expect(rows(page)).toHaveCount(20);
      await page.locator('[data-more]').click();
      await expect(rows(page)).toHaveCount(40);
      await expect(page.locator('.mrow:not([hidden]) h3 a').nth(await page.locator('.mrow:nth-child(-n+20) h3 a').count())).toBeFocused();
      expect(errors).toEqual([]);
    });

    test('a name finds a model in any job, and one that is not there says so', async ({ page }) => {
      await page.goto(GUIDE);
      await page.locator('[data-find]').fill('Embed');
      expect((await names(page)).length).toBeGreaterThan(3);
      for (const found of await page.locator('.mrow:not([hidden])').allTextContents()) expect(found.toLowerCase()).toContain('embed');
      await page.locator('[data-find]').fill('no such model');
      await expect(rows(page)).toHaveCount(0);
      await expect(page.locator('[data-none]')).toBeVisible();
      await press(page, 'job', 'coding');
      await expect(page.locator('[data-find]')).toHaveValue('');
      expect((await names(page))[0]).toBe('ornith-1.5');
    });

    test('a size copies its command, or shows it where copying is not allowed', async ({ page }) => {
      await page.goto(GUIDE);
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => { (window as unknown as { copied: string }).copied = text; } } }));
      await page.locator('.mrow:not([hidden]) .mtag').first().click();
      await expect(page.locator('[data-said]')).toHaveText('Copied: ollama run qwen4:35b-a3b');
      expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe('ollama run qwen4:35b-a3b');
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('refused')) } }));
      await page.locator('.mrow:not([hidden]) .mtag').first().click();
      await expect(page.locator('[data-said]')).toHaveText('Copy this: ollama run qwen4:35b-a3b');
    });

    test('it works the same after a page turn, fits the screen, and barely moves as it loads', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`${SITE_ORIGIN}/writing/`);
      // Pinned, it leads the shelf.
      const card = page.locator('#writing-index .aitem').first();
      await expect(card).toHaveAttribute('href', ADDRESS);
      await page.waitForTimeout(1500);
      await card.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1500);
      await card.click();
      await page.waitForURL(GUIDE);
      await expect(page.locator('[data-controls]')).toBeVisible();
      await page.waitForTimeout(1500);
      await press(page, 'memory', '8');
      await expect(rows(page)).toHaveCount(4);

      await page.goto(GUIDE);
      const width = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(width[0]).toBeLessThanOrEqual(width[1]);
      const shift = await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((done) => setTimeout(done, 1000));
        return new Promise<number>((done) => {
          let sum = 0;
          new PerformanceObserver((list) => { for (const e of list.getEntries() as (PerformanceEntry & { value: number })[]) sum += e.value; }).observe({ type: 'layout-shift', buffered: true });
          setTimeout(() => done(sum), 300);
        });
      });
      expect(shift).toBeLessThanOrEqual(0.1);
      expect(errors).toEqual([]);
    });
  });
}

test('the site’s search finds the guide', async ({ context, page }) => {
  await serveSite(context);
  await page.goto(`${SITE_ORIGIN}/search/?q=ollama`);
  await expect(page.locator('[data-search]')).toHaveAttribute('data-state', 'done');
  await expect(page.locator(`[data-search] [data-items] a[href="${ADDRESS}"]`)).toHaveCount(1);
});

// Step 25: the guide's five-minute version, an ordinary article with the guide's table.
const SHORT = '/writing/local-ai-2027-four-numbers-model-fits/';
for (const view of VIEWS) {
  test(`${view.name} › the five-minute guide keeps its table and diagrams within the page, turned to from the shelf, and leads to the guide`, async ({ context, page }) => {
    await serveSite(context);
    await page.setViewportSize({ width: view.width, height: view.height });
    const errors = watchErrors(page);
    await page.goto(`${SITE_ORIGIN}/writing/`);
    await page.locator(`a[href="${SHORT}"]:visible`).first().click();
    await page.waitForURL(`${SITE_ORIGIN}${SHORT}`);
    const table = page.locator('.mscroll');
    await expect(table).toHaveCount(1);
    await expect(table.locator('tbody tr')).toHaveCount(6);
    // Below 900 px the header goes and each row stands as a card.
    const pocket = view.width < 900;
    await expect(table.locator('thead')).toHaveCSS('display', pocket ? 'none' : 'table-header-group');
    await expect(table.locator('tbody tr').first()).toHaveCSS('display', pocket ? 'block' : 'table-row');
    expect(await page.locator('#article-body .art').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    const pictures = page.locator('#article-body figure img');
    await expect(pictures).toHaveCount(4);
    for (const picture of await pictures.all()) {
      await picture.scrollIntoViewIfNeeded();
      await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
    await page.locator(`#article-body a[href="${ADDRESS}"]`).click();
    await page.waitForURL(GUIDE);
    expect(errors).toEqual([]);
  });
}
