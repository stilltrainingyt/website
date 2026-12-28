import fs from 'node:fs';
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { test, expect, VIEWS, SITE_DIR, SITE_ORIGIN, serveSite } from '../targets';
import { fixtureDist } from '../fixtures/sites';

// The models page (step 26; families and side by side, step 34; its four sheets, step 36; the ways around them, step 37), /models/: every model of src/data/models.yaml once, on the
// site's own build. The expected answers are read off your spreadsheet, not worked out again.
const PAGE = `${SITE_ORIGIN}/models/`;
// The workbook's Qwen rows on its Coding sheet.
const QWEN_CODERS = ['qwen2.5-coder', 'qwen3-coder', 'qwen3-coder-next', 'qwen3.6', 'qwen3.8', 'qwen4'];
const built = () => fs.readFileSync(path.join(SITE_DIR, 'models', 'index.html'), 'utf8');

// A choice on the list: a menu, or a button for an ability.
const choose = (page: Page, name: string, value: string) => page.locator(`#catalogue select[data-${name}]`).selectOption(value);
const openFilters = (page: Page) => page.locator('#catalogue details summary').click();
// The design's leaves tilt as the page scrolls, so a press waits until they have settled.
async function settled(page: Page, button: Locator) {
  await button.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await button.click();
}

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
  await expect(page.locator('#board')).toBeHidden();
  await expect(page.locator('#models-start .stepcards a')).toHaveCount(3);
  // What needs scripts is left out; the way to the list is a plain link.
  await expect(page.locator('[data-look]')).toBeHidden();
  await expect(page.locator('.mways a:visible')).toHaveText(['Big moments', 'Full list']);
  // The great days of AI are there to read, and each leads to the list.
  await expect(page.locator('#windows .door:visible')).toHaveCount(6);
  expect(await page.locator('#windows .door').evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(Array(6).fill('#list'));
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
      const press = (name: string, value: string) => choose(page, name, value);

      await expect(line).toHaveText('262 of 262 models');
      await expect(rows).toHaveCount(12);

      await openFilters(page);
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

      // A name looks through every category, ranked or not, while none is chosen.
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
      const press = (name: string, value: string) => (name === 'can' ? page.locator(`button[data-can="${value}"]`).click() : choose(page, name, value).then(() => undefined));
      await openFilters(page);
      // Read off the workbook's own sheets: its Qwen rows under Coding, and its Maths and science.
      await press('job', 'maths');
      await expect(page.locator('[data-shown]')).toHaveText('18 of 18 models');
      await press('job', 'coding');
      await press('family', 'Qwen');
      expect(await names()).toEqual(expect.arrayContaining(QWEN_CODERS));
      for (const of of await page.locator('.mrow:not([hidden])').evaluateAll((all) => all.map((row) => row.getAttribute('data-of')))) expect(of).toBe('Qwen');
      // What is chosen behind "More filters" shows on the list, and each can be undone there.
      await expect(page.locator('[data-undo]')).toHaveText(['Coding ×', 'Qwen ×']);
      await page.locator('[data-undo="family"]').click();
      await expect(page.locator('[data-undo]')).toHaveText(['Coding ×']);
      await expect(page.locator('select[data-family]')).toHaveValue('');
      // A name is looked for within the job.
      await page.locator('[data-find]').fill('gemma');
      expect(await names()).toEqual(['codegemma', 'gemma4']);
      await page.locator('[data-find]').fill('');
      await press('family', 'Qwen');

      await press('can', 'vision');
      await press('can', 'thinking');
      for (const does of await page.locator('.mrow:not([hidden])').evaluateAll((all) => all.map((row) => row.getAttribute('data-does')))) expect(does!.split(' ')).toEqual(expect.arrayContaining(['vision', 'thinking']));
      await page.locator('[data-clear]').click();
      await expect(page.locator('[data-shown]')).toHaveText('262 of 262 models');
      await expect(page.locator('[data-clear]')).toBeHidden();

      // Words in any order, over names, families, jobs and abilities; a row's family opens it.
      await page.locator('[data-find]').fill('coding gemma');
      expect(await names()).toContain('codegemma');
      await page.locator('[data-find]').fill('no such model');
      await expect(page.locator('[data-none]')).toBeVisible();
      await expect(page.locator('#board')).toBeVisible();
      await page.locator('[data-find]').fill('llama3.2-vision');
      await page.locator('.mrow:not([hidden]) [data-kin]').click();
      await page.locator('[data-find]').fill('');
      await expect(page.locator('[data-shown]')).toHaveText('14 of 14 models');
    });

    test('a Mac counts the Mac downloads, and a PC its own', async ({ page }) => {
      // As `ollama list` shows them on a PC: gemma4:e4b is 6.6 GB. Its Mac build is 9.5 GB, and
      // nemotron3:33b is the other way round, 28 GB on a PC and 21 GB on a Mac.
      await page.goto(PAGE);
      const press = (name: string, value: string) => choose(page, name, value);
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

    test('the page is four sheets with the great days of AI among them, and a job\'s card opens the list at that job', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(PAGE);
      await expect(page.locator('#models-start, #shelf, #board, #catalogue')).toHaveCount(4);
      expect(await page.locator('[data-finder] section').evaluateAll((all) => all.map((sheet) => sheet.id))).toEqual(['models-start', 'moments', 'windows', 'shelf', 'board', 'catalogue']);
      expect(await page.locator('#models-start .stepcards a').evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(['/laptop/', '/bigger-or-better/', '/writing/best-local-llms-ollama-models-2027/']);
      // One card for each job; the best three are the guide's.
      await expect(page.locator('#shelf .flipcard')).toHaveCount(12);
      const card = page.locator('#shelf .flipcard', { has: page.locator('h3', { hasText: 'Coding' }) });
      // The best of them is named before the card is turned.
      await expect(card.locator('.front .mfirst')).toHaveText('Bestornith-1.5');
      for (const [name, best] of await page.locator('#shelf .flipcard').evaluateAll((all) => all.map((one) => [one.querySelector('.front .mfirst b')!.textContent, one.querySelector('[data-put]')!.textContent]))) expect(name).toBe(best);
      await settled(page, card.locator('.front [data-flip]'));
      await expect(card.locator('.back [data-flip]')).toBeFocused();
      expect(await card.locator('[data-put]').allTextContents()).toEqual(['ornith-1.5', 'qwen3.8', 'qwen3-coder-next']);
      await card.locator('[data-put="qwen3.8"]').click();
      await expect(card.locator('[data-put="qwen3.8"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#board .note b')).toHaveText(['qwen3.8']);
      const said = Number(/\d+/.exec((await card.locator('[data-open]').textContent())!)![0]);
      await card.locator('[data-open]').click();
      await expect(page.locator('#list')).toBeFocused();
      await page.waitForTimeout(500);
      await expect(page.locator('#list')).toBeInViewport({ ratio: 0.99 });
      await expect(page.locator('[data-shown]')).toHaveText(`${said} of ${said} models`);
      await expect(page.locator('[data-undo]')).toHaveText(['Coding ×']);
      expect(errors).toEqual([]);
    });

    test('the top of the page finds a model by name, and leads to each section and back', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(PAGE);
      await page.waitForTimeout(1000);
      const lands = async (title: string) => {
        await expect(page.locator(title)).toBeFocused();
        await page.waitForTimeout(500);
        await expect(page.locator(title)).toBeInViewport({ ratio: 0.99 });
      };
      // The search and every way are on the first screen, and the ways on one line.
      const look = page.locator('[data-look] input'), ways = page.locator('.mways a:visible');
      // A phone's screen has no room for the way to the great days, which come next there anyway.
      const big = view.width >= 900 ? ['Big moments'] : [];
      await expect(look).toBeInViewport({ ratio: 0.99 });
      await expect(ways).toHaveText([...big, 'By job', 'Compare', 'Full list']);
      for (const way of await ways.all()) await expect(way).toBeInViewport({ ratio: 0.99 });
      expect(new Set(await ways.evaluateAll((all) => all.map((way) => Math.round(way.getBoundingClientRect().top)))).size).toBe(1);

      // Each way leads to its section, and that section's button leads back.
      for (const [way, title, sheet] of [['By job', '#jobs', '#shelf'], ['Compare', '#compare', '#board'], ['Full list', '#list', '#catalogue']]) {
        await ways.filter({ hasText: way }).click();
        await lands(title);
        await settled(page, page.locator(`${sheet} .mhead [data-way]`));
        await expect(page.locator('#models-title')).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
      }
      expect(new URL(page.url()).hash).toBe('');

      // A name is looked for among every model, whatever the list was asked for before.
      await openFilters(page);
      await choose(page, 'job', 'audio');
      await settled(page, page.locator('#catalogue .mhead [data-way]'));
      await look.fill('codegemma');
      await look.press('Enter');
      await lands('#list');
      await expect(page.locator('[data-find]')).toHaveValue('codegemma');
      await expect(page.locator('.mrow:not([hidden]) h3')).toHaveText(['codegemma']);
      await expect(page.locator('[data-undo]')).toHaveCount(0);

      // The jobs' cards are all within the screen's width, and none is cut off at its side.
      await settled(page, page.locator('#catalogue .mhead [data-way]'));
      await ways.filter({ hasText: 'By job' }).click();
      await lands('#jobs');
      const cards = await page.locator('#shelf .card.front').evaluateAll((all) => all.map((one) => { const box = one.getBoundingClientRect(); return { left: box.left, right: box.right, spare: one.clientWidth - one.scrollWidth }; }));
      for (const one of cards) { expect(one.left).toBeGreaterThanOrEqual(0); expect(one.right).toBeLessThanOrEqual(view.width); expect(one.spare).toBeGreaterThanOrEqual(0); }
      expect(errors).toEqual([]);
    });

    test('the great days of AI show their own paper\'s pictures, stand within the screen, and lead to the list at their job', async ({ page }) => {
      const errors: string[] = [], fetched: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('request', (r) => { if (/\/(moment|border)-/.test(r.url())) fetched.push(r.url()); });
      await page.goto(PAGE);
      const doors = page.locator('#windows .door');
      for (const door of await doors.all()) { await door.scrollIntoViewIfNeeded(); await expect.poll(() => door.locator('img:visible').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0); }
      await page.locator('#moments img:visible').scrollIntoViewIfNeeded();
      await expect.poll(() => page.locator('#moments img:visible').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      expect(fetched.length).toBeGreaterThan(0);
      for (const url of fetched) expect(url).toContain('-light');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      // Scrolled well into view, each doorway has come to rest in its own place.
      await doors.nth(2).evaluate((door) => scrollTo({ top: door.getBoundingClientRect().top + scrollY - 60, behavior: 'instant' }));
      await expect.poll(() => doors.nth(2).evaluate((door) => new DOMMatrix(getComputedStyle(door).transform).isIdentity && ['none', '0px', '0%'].includes(getComputedStyle(door).translate))).toBe(true);
      // The one whose job the list has opens it there; the one without a job leads to the whole list.
      const vision = doors.filter({ hasText: 'Two graphics cards' });
      await vision.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await vision.click();
      await expect(page.locator('#list')).toBeFocused();
      await expect(page.locator('[data-undo]')).toHaveText(['Vision and OCR ×']);
      expect(new URL(page.url()).hash).toBe('');
      expect(errors).toEqual([]);
    });

    for (const way of ['opened', 'turned to']) test(`the great days of AI move with the scroll, ${way}`, async ({ page }) => {
      await page.goto(way === 'opened' ? PAGE : new URL('/about/', PAGE).href);
      if (way !== 'opened') await page.locator('a[href="/models/"]:visible, button[data-route="models"]:visible').first().click();
      await page.waitForSelector('.border.wide i.tied', { state: 'attached' });
      // Where a piece stands when its top is this far up the screen, from 0 at the foot to 1 at the head.
      const at = (piece: string, up: number) => page.evaluate(async ([piece, up]) => {
        const el = document.querySelector<HTMLElement>(piece as string)!, still = el.closest<HTMLElement>('.doors, .border, .mural')!;
        scrollTo({ top: still.getBoundingClientRect().top + scrollY - innerHeight * (1 - (up as number)), behavior: 'instant' });
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        return getComputedStyle(el).translate;
      }, [piece, up] as const);
      const moving = ['.border.wide i', '#moments img:not([hidden])', ...(view.width >= 900 ? ['#moments .tale', '#windows .door'] : [])];
      for (const piece of moving) {
        const low = await at(piece, 0.05), high = await at(piece, 0.8);
        expect(low, `${piece} stands still`).not.toBe(high);
      }
      if (view.width >= 900) expect(await at('#windows .door', 0.9)).toMatch(/^0(px|%)( 0px)?$/);
    });

    test('up to four models are pinned to the board, each at a size of its own, at an address to share', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(PAGE);
      const pick = (name: string) => settled(page, page.locator('.mrow', { has: page.locator(`h3 a[href$="/library/${name}"]`) }).locator('[data-pick]'));
      const find = (words: string) => page.locator('[data-find]').fill(words);
      const cells = (id: string) => page.locator(`tr[data-line="${id}"] > :not(:first-child)`);
      const pinned = page.locator('#board .note b');
      await expect(page.locator('#board [data-slot]')).toHaveCount(4);

      // By name on the board: the first one offered is the one Enter adds.
      await page.locator('[data-add]').fill('qwen3.8');
      await expect(page.locator('[data-offers] button').first()).toHaveText('+ qwen3.8');
      await page.locator('[data-add]').press('Enter');
      await expect(pinned).toHaveText(['qwen3.8']);
      await expect(page.locator('[data-add]')).toHaveValue('');
      await expect(page.locator('[data-beside]')).toBeHidden();
      await page.locator('[data-add]').fill('no such model');
      await expect(page.locator('[data-offers]')).toContainText('No model has that name');
      await page.locator('[data-add]').fill('');

      // From the list, whose row stays where it is on the screen though the table opens above it.
      await find('gemma4');
      const row = page.locator('.mrow', { has: page.locator('h3 a[href$="/library/gemma4"]') }).locator('[data-pick]');
      await row.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      const before = (await row.boundingBox())!.y;
      await row.click();
      await expect(pinned).toHaveText(['qwen3.8', 'gemma4']);
      await page.waitForTimeout(1000);
      expect(Math.abs((await row.boundingBox())!.y - before)).toBeLessThanOrEqual(12);
      await expect(page.locator('[data-tray]')).toBeInViewport({ ratio: 0.99 });
      await page.locator('[data-see]').click();
      await expect(page.locator('#compare')).toBeFocused();
      await expect(cells('name')).toHaveCount(2);
      expect(new URL(page.url()).search).toBe('?compare=qwen3.8,gemma4');

      // Pressing a size changes that model's column. A PC downloads 20 GB, and
      // with a fifth that is 24.
      await settled(page, page.locator('[data-size-of="gemma4"][aria-label="gemma4:31b"]'));
      await expect(page.locator('[data-size-of="gemma4"][aria-label="gemma4:31b"]')).toBeFocused();
      await expect(cells('download').nth(1)).toHaveText('20 GB');
      await expect(cells('need').nth(1)).toContainText('About 24 GB');
      await expect(cells('score').nth(1)).toContainText('44.9');
      await expect(cells('command').nth(1)).toHaveText('ollama run gemma4:31b');

      // A fifth is not taken, and says so.
      for (const name of ['qwen4', 'inkling-2-mini', 'muse-glimmer']) { await find(name); await pick(name); }
      await expect(page.locator('[data-said]')).toContainText('Four at a time');
      await expect(cells('name')).toHaveCount(4);
      await expect(page.locator('#board [data-slot]')).toHaveCount(0);
      // Two whole columns are on the screen at every width, and the bar is out of their way.
      await page.locator('[data-beside]').scrollIntoViewIfNeeded();
      await expect(page.locator('[data-tray]')).toBeHidden();
      const second = await cells('name').nth(1).evaluate((cell) => cell.getBoundingClientRect().right - cell.closest('.mbeside')!.getBoundingClientRect().right);
      expect(second).toBeLessThanOrEqual(1);
      const wide = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(wide[0]).toBeLessThanOrEqual(wide[1]);

      // The address opens the same models, at the board; an unknown name in it is passed over.
      await page.goto(`${PAGE}?compare=qwen3.8,no-such-model,gemma4`);
      await expect(cells('name')).toHaveCount(2);
      await page.waitForTimeout(500);
      await expect(page.locator('#compare')).toBeInViewport({ ratio: 0.99 });
      await settled(page, page.locator('[data-off="gemma4"]'));
      await expect(pinned).toHaveText(['qwen3.8']);
      await expect(page.locator('[data-beside]')).toBeHidden();
      await settled(page, page.locator('[data-off="qwen3.8"]'));
      await expect(page.locator('#board [data-slot]')).toHaveCount(4);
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
