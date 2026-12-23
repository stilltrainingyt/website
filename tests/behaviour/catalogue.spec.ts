import fs from 'node:fs';
import path from 'node:path';
import { test, expect, VIEWS, SITE_DIR, SITE_ORIGIN, serveSite } from '../targets';
import { fixtureDist } from '../fixtures/sites';

// The models catalogue (step 26; families and side by side, step 34), /models/: every model of src/data/models.yaml once, on the
// site's own build. The expected answers are read off your spreadsheet, not worked out again.
const PAGE = `${SITE_ORIGIN}/models/`;
// The workbook's Qwen rows on its Coding sheet.
const QWEN_CODERS = ['qwen2.5-coder', 'qwen3-coder', 'qwen3-coder-next', 'qwen3.6', 'qwen3.8', 'qwen4'];
const built = () => fs.readFileSync(path.join(SITE_DIR, 'models', 'index.html'), 'utf8');

test('every model is in the page once, with a job, a family and a size', () => {
  const html = built();
  // The spreadsheet's own count: 286 families in the library, 24 of them cloud only.
  const names = [...html.matchAll(/<h3><a href="https:\/\/ollama\.com\/library\/([^"]+)"/g)].map((m) => m[1]);
  expect(names).toHaveLength(286 - 24);
  expect(new Set(names).size).toBe(names.length);
  expect([...html.matchAll(/class="mrow" data-in="([^"]*)"/g)].filter((m) => m[1] === '')).toEqual([]);
  expect([...html.matchAll(/ data-of="([^"]+)"/g)]).toHaveLength(names.length);
  for (const row of html.split('<li class="mrow"').slice(1)) expect(row, row.slice(0, 200)).toContain('class="mtag"');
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

      await expect(line).toHaveText('262 of 262 models');
      await expect(rows).toHaveCount(12);

      // A job: its ranked models in their places, then those that are only listed under it.
      await press('job', 'audio');
      expect((await names()).slice(0, 5)).toEqual(['gemma4', 'nemotron3', 'medgemma2', 'nemotron-3.5-bolt', 'lfm3-omni']);
      expect((await places()).slice(0, 5)).toEqual(['1', '2', '3', '4', '5']);
      expect(await names()).toContain('phonon');
      expect((await places()).at(-1)).toBe('–');

      // A memory: only models with a size that small, ranked or not.
      await press('memory', '8');
      await expect(line).toContainText('have a size for 8 GB');
      for (const row of await rows.all()) expect(await row.locator('.mtag[data-fit="fits"], .mtag[data-fit="tight"]').count()).toBeGreaterThan(0);
      await press('memory', '0');

      // Orders. Families without a size, window or score come last.
      await press('job', 'chat');
      await press('order', 'name');
      const alphabetical = await names();
      expect(alphabetical).toEqual([...alphabetical].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })));
      await press('job', 'embeddings');
      await press('order', 'size');
      // It and all-minilm are both 46 MB at their smallest; the better ranked comes first.
      expect((await names()).slice(0, 2)).toEqual(['snowflake-arctic-embed', 'all-minilm']);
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

    test('family, ability, job and words narrow the list together, and one press clears them', async ({ page }) => {
      await page.goto(PAGE);
      const names = async () => (await page.locator('.mrow:not([hidden]) h3').allTextContents()).sort();
      const press = (name: string, value: string) => page.locator(`button[data-${name}="${value}"]`).click();
      // Read off the workbook's own sheets: its Qwen rows under Coding, and its Maths and science.
      await press('job', 'maths');
      await expect(page.locator('[data-shown]')).toHaveText('18 of 18 models');
      await press('job', 'coding');
      await page.locator('#catalogue details summary').click();
      await press('family', 'Qwen');
      expect(await names()).toEqual(expect.arrayContaining(QWEN_CODERS));
      for (const of of await page.locator('.mrow:not([hidden])').evaluateAll((all) => all.map((row) => row.getAttribute('data-of')))) expect(of).toBe('Qwen');
      // A family with nothing left under the other choices is not offered.
      await expect(page.locator('button[data-family="Phonon"]')).toBeHidden();

      await press('can', 'vision');
      await press('can', 'thinking');
      for (const does of await page.locator('.mrow:not([hidden])').evaluateAll((all) => all.map((row) => row.getAttribute('data-does')))) expect(does!.split(' ')).toEqual(expect.arrayContaining(['vision', 'thinking']));
      await page.locator('[data-clear]').click();
      await expect(page.locator('[data-shown]')).toHaveText('262 of 262 models');
      await expect(page.locator('[data-clear]')).toBeHidden();

      // Words in any order, over names, families, jobs and abilities; a row's family opens it.
      await page.locator('[data-find]').fill('coding gemma');
      expect(await names()).toContain('codegemma');
      await page.locator('[data-find]').fill('llama3.2-vision');
      await page.locator('.mrow:not([hidden]) [data-kin]').click();
      await page.locator('[data-find]').fill('');
      await expect(page.locator('[data-shown]')).toHaveText('14 of 14 models');
    });

    test('a Mac counts the Mac downloads, and a PC its own', async ({ page }) => {
      // As `ollama list` shows them on a PC: gemma4:e4b is 6.6 GB. Its Mac build is 9.5 GB, and
      // nemotron3:33b is the other way round, 28 GB on a PC and 21 GB on a Mac.
      await page.goto(PAGE);
      const press = (name: string, value: string) => page.locator(`button[data-${name}="${value}"]`).click();
      const tag = (name: string) => page.locator(`.mtag[data-copy="ollama run ${name}"]`);
      await press('memory', '8');
      await page.locator('[data-find]').fill('gemma4');
      await expect(tag('gemma4:e4b')).toContainText('6.6 GB');
      await expect(tag('gemma4:e4b')).toHaveAttribute('data-fit', 'fits');
      await press('machine', 'mac');
      await expect(tag('gemma4:e4b')).toContainText('9.5 GB');
      await expect(tag('gemma4:e4b')).toHaveAttribute('data-fit', 'big');
      await press('memory', '32');
      await page.locator('[data-find]').fill('nemotron3');
      await expect(tag('nemotron3:33b')).toHaveAttribute('data-fit', 'fits');
      await press('machine', 'pc');
      await expect(tag('nemotron3:33b')).toContainText('28 GB');
      await expect(tag('nemotron3:33b')).toHaveAttribute('data-fit', 'tight');
      // Side by side, a Mac still starts at the larger model that fits, 12B, though E4B's file is larger.
      await page.goto(`${PAGE}?compare=gemma4,nemotron3`);
      await expect(page.locator('[data-compare]')).toContainText('8.0 GB');
      await press('machine', 'mac');
      await expect(page.locator('[data-compare]')).toContainText('7.7 GB');
      await expect(page.locator('[data-compare]')).toContainText('21 GB');
    });

    test('up to four models stand side by side, each at a size of its own, at an address to share', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(PAGE);
      const pick = async (name: string) => {
        const button = page.locator('.mrow', { has: page.locator(`h3 a[href$="/library/${name}"]`) }).locator('[data-pick]');
        // The design's leaf tilts as the page scrolls, so a press waits until it has settled.
        await button.scrollIntoViewIfNeeded();
        await page.waitForTimeout(800);
        await button.click();
      };
      const find = (words: string) => page.locator('[data-find]').fill(words);
      const cells = (id: string) => page.locator(`tr[data-line="${id}"] > :not(:first-child)`);
      await find('qwen3.8');
      await pick('qwen3.8');
      await expect(page.locator('[data-see]')).toBeDisabled();
      await find('gemma4');
      await pick('gemma4');
      await expect(page.locator('[data-compare]')).toBeHidden();
      // The bar stays on the screen however far down the list is.
      await page.locator('[data-models]').evaluate((list) => list.scrollIntoView({ block: 'end' }));
      await expect(page.locator('[data-tray]')).toBeInViewport({ ratio: 1 });
      await page.locator('[data-see]').click();
      await expect(page.locator('[data-compare] h3')).toBeFocused();
      await expect(cells('name')).toHaveCount(2);
      expect(new URL(page.url()).search).toBe('?compare=qwen3.8,gemma4');

      // Pressing a size changes that model's column. A PC downloads 20 GB, and
      // with a fifth that is 24.
      await page.locator('[data-size-of="gemma4"][aria-label="gemma4:31b"]').click();
      await expect(page.locator('[data-size-of="gemma4"][aria-label="gemma4:31b"]')).toBeFocused();
      await expect(cells('download').nth(1)).toHaveText('20 GB');
      await expect(cells('need').nth(1)).toContainText('About 24 GB');
      await expect(cells('score').nth(1)).toContainText('44.9');
      await expect(cells('command').nth(1)).toHaveText('ollama run gemma4:31b');

      // A fifth is not taken, and says so.
      for (const name of ['qwen4', 'inkling-2-mini', 'muse-glimmer']) { await find(name); await pick(name); }
      await expect(page.locator('[data-said]')).toContainText('Four at a time');
      await expect(cells('name')).toHaveCount(4);
      // Two whole columns are on the screen at every width, and the bar is out of their way.
      await page.locator('[data-compare]').scrollIntoViewIfNeeded();
      await expect(page.locator('[data-tray]')).toBeHidden();
      const second = await cells('name').nth(1).evaluate((cell) => cell.getBoundingClientRect().right - cell.closest('.mbeside')!.getBoundingClientRect().right);
      expect(second).toBeLessThanOrEqual(1);
      const wide = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(wide[0]).toBeLessThanOrEqual(wide[1]);

      // The address opens the same models; an unknown name in it is passed over.
      await page.goto(`${PAGE}?compare=qwen3.8,no-such-model,gemma4`);
      await expect(cells('name')).toHaveCount(2);
      await page.locator('[data-off="gemma4"]').click();
      await expect(cells('name')).toHaveCount(1);
      await page.locator('[data-compare] [data-drop]').click();
      await expect(page.locator('[data-compare]')).toBeHidden();
      expect(new URL(page.url()).search).toBe('');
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
