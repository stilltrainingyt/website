import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, V2_DIR, V2_ORIGIN } from '../targets';

// Version 2 (step 47), the site in dist/: that every page stands and fits every screen, that no page
// shows Echo, that the old addresses are alive, and what each page does when it is used.
const files = () => fs.readdirSync(V2_DIR, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.html') && !e.parentPath.includes('pagefind'))
  .map((e) => path.join(e.parentPath, e.name));
const html = (address: string) => fs.readFileSync(path.join(V2_DIR, address, address.endsWith('.html') ? '' : 'index.html'), 'utf8');
const short = () => /href="(\/episodes\/[^"]+\/)"/.exec(html('/episodes/'))![1];
const KINDS = () => ['/', '/writing/', '/writing/best-local-llms-ollama-models-2027/', '/writing/why-small-language-models-struggle-with-many-languages/', '/projects/', '/projects/ai-video-pipeline/',
  '/models/', '/episodes/', short(), '/about/', '/search/?q=memory', '/subscribe/', '/laptop/', '/laptop/16-gb/', '/bigger-or-better/', '/ideas/sample-one/', '/nowhere/'];

async function visit(page: Page, address: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(V2_ORIGIN) && !r.url().endsWith('/nowhere/')) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${V2_ORIGIN}${address}`);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return errors;
}
const walkTo = (page: Page, screens: number) => page.evaluate((v) => scrollTo({ top: v * document.getElementById('jh')!.clientHeight, behavior: 'instant' }), screens);

test.describe('the built pages', () => {
  // The addresses the live site had on 2026-12-31, before version 2.
  test('every address the site had is still there', () => {
    const had = ['/', '/about/', '/bigger-or-better/', '/episodes/', '/laptop/', '/models/', '/projects/', '/projects/ai-video-pipeline/', '/projects/spockchat/', '/search/', '/subscribe/', '/writing/',
      ...['one', 'two', 'three', 'four', 'five', 'six'].map((n) => `/ideas/sample-${n}/`), ...[4, 6, 8, 10, 12, 16, 20, 24, 32, 48, 64, 96, 128].map((gb) => `/laptop/${gb}-gb/`),
      ...['best-local-llms-ollama-models-2027', 'local-ai-2027-four-numbers-model-fits', 'why-small-language-models-struggle-with-many-languages'].map((slug) => `/writing/${slug}/`)];
    for (const address of had) expect(fs.existsSync(path.join(V2_DIR, address, 'index.html')), address).toBe(true);
    for (const file of ['rss.xml', 'sitemap-index.xml', 'robots.txt', 'pudge.json', 'pratyush-resume.pdf']) expect(fs.existsSync(path.join(V2_DIR, file)), file).toBe(true);
  });

  test('every page has one title, one summary, one main heading and a share card that is there', () => {
    const titles = new Set<string>();
    for (const file of files()) {
      const page = fs.readFileSync(file, 'utf8'), title = /<title>([^<]+)<\/title>/.exec(page)?.[1];
      expect(title, file).toBeTruthy();
      expect(page.match(/<h1[\s>]/g), file).toHaveLength(1);
      expect(page, file).toMatch(/<meta name="description" content="[^"]{20,}"/);
      if (!page.includes('rel="canonical"')) continue;
      expect(titles.has(title!), `${title} stands on two pages`).toBe(false);
      titles.add(title!);
      const card = /property="og:image" content="https:\/\/stilltraining\.in([^"]+)"/.exec(page)?.[1];
      expect(card, `${file} has no share card: run npm run cards`).toBeTruthy();
      const picture = fs.readFileSync(path.join(V2_DIR, card!));
      expect([picture.readUInt32BE(16), picture.readUInt32BE(20)], card).toEqual([1200, 630]);
      expect(picture.length, card).toBeLessThan(300_000);
    }
  });

  test('every link inside the site leads to a page or file that is there', () => {
    for (const file of files()) {
      for (const [, href] of fs.readFileSync(file, 'utf8').matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
        const to = path.join(V2_DIR, decodeURIComponent(href), href.endsWith('/') ? 'index.html' : '');
        expect(fs.existsSync(to), `${path.relative(V2_DIR, file)} points at ${href}`).toBe(true);
      }
    }
  });

  // Models are really called dolphin3 and tinydolphin; Echo is the first design's dolphin.
  test('there is no Echo: no picture, no word', () => {
    expect(fs.readdirSync(V2_DIR, { recursive: true }).filter((file) => /echo/i.test(String(file)))).toEqual([]);
    for (const file of files()) expect(fs.readFileSync(file, 'utf8').match(/images\/echo|\bEcho\b|the dolphin/g), file).toBeNull();
    for (const file of ['site.webmanifest', 'rss.xml', 'pudge.json']) expect(fs.readFileSync(path.join(V2_DIR, file), 'utf8'), file).not.toMatch(/images\/echo|\bEcho\b/);
    expect(JSON.parse(fs.readFileSync(path.join(V2_DIR, 'site.webmanifest'), 'utf8')).icons.map((icon: { src: string }) => fs.existsSync(path.join(V2_DIR, icon.src)))).not.toContain(false);
  });
});

for (const width of [320, 390, 768, 899, 900, 1440, 1920]) {
  test(`no page is wider than its screen, breaks a picture or throws, ${width} px`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height: width < 800 ? 844 : 1000 });
    for (const address of KINDS()) {
      const errors = await visit(page, address);
      const seen = await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((done) => setTimeout(done, 30)); }
        const clipped = [...document.querySelectorAll<HTMLElement>('main .btn, footer .tile')].filter((b) => {
          if (!b.checkVisibility()) return false;
          // The words themselves, against the button's inside.
          const words = document.createRange(), box = b.getBoundingClientRect(), edge = parseFloat(getComputedStyle(b).borderLeftWidth);
          words.selectNodeContents(b);
          return [...words.getClientRects()].some((r) => r.width > 1 && (r.left < box.left + edge - 1 || r.right > box.right - edge + 1));
        }).map((b) => b.innerText);
        return { over: document.documentElement.scrollWidth - innerWidth, broken: [...document.images].filter((i) => i.complete && i.currentSrc.startsWith(location.origin) && !i.naturalWidth).map((i) => i.src), clipped };
      });
      expect.soft(seen.over, `${address} is wider than ${width} px`).toBeLessThanOrEqual(0);
      expect.soft(seen.broken, `${address}: broken pictures`).toEqual([]);
      expect.soft(seen.clipped, `${address}: words cut off on a button`).toEqual([]);
      expect.soft(errors, address).toEqual([]);
      page.removeAllListeners('pageerror');
      page.removeAllListeners('response');
    }
  });
}

for (const [name, width, height] of [['desktop', 1440, 900], ['phone', 390, 844]] as const) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } });

    test('home: scrolling goes through the window and turns every page of the notebook', async ({ page }) => {
      const errors = await visit(page, '/');
      await expect(page.locator('.pin h1')).toBeVisible();
      await expect(page.locator('#leafnav')).toHaveCSS('opacity', '0');
      await page.locator('#enter').click();
      await expect(page.locator('#pn')).toHaveText('Page 1 of 6');
      await expect(page.locator('#leafnav')).toHaveCSS('opacity', '1');
      await expect(page.locator('.pin h1')).toBeHidden();
      for (let at = 2; at <= 6; at++) { await page.locator('#pf').click(); await expect(page.locator('#pn')).toHaveText(`Page ${at} of 6`); await page.waitForTimeout(900); }
      await page.locator('#pb').click();
      await expect(page.locator('#pn')).toHaveText('Page 5 of 6');
      // Only the open leaf can be reached with a keyboard.
      await expect(page.locator('.lf:not([inert])')).toHaveCount(1);
      await walkTo(page, 0);
      await expect(page.locator('.pin h1')).toBeVisible();
      expect(errors).toEqual([]);
    });

    test('home: the glimpses are there and a card turns over and back', async ({ page }) => {
      await visit(page, '/');
      const card = page.locator('.flip').first();
      await card.scrollIntoViewIfNeeded();
      await card.locator('.turnb').first().click();
      await expect(card).toHaveClass(/\bon\b/);
      await expect(card.locator('.face').first()).toHaveAttribute('inert', '');
      await expect(card.locator('.turnb').last()).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(card).not.toHaveClass(/\bon\b/);
    });

    test('models: search, folders, sorting and memory', async ({ page }) => {
      const errors = await visit(page, '/models/');
      await page.locator('.fo').first().click();
      await expect(page.locator('.fo.open')).toHaveCount(1);
      await expect(page.locator('#mf .mls li').first()).toBeVisible();
      await page.locator('#mm [data-v="8"]').click();
      const sizes = (await page.locator('#mf .mls li').allInnerTexts()).join(' ');
      expect(sizes).not.toBe('');
      await page.fill('#mq', 'google');
      await expect(page.locator('#mf')).toBeHidden();
      await expect(page.locator('#mr .mls li').first()).toBeVisible();
      await page.fill('#mq', 'zzzz nothing');
      await expect(page.locator('#mr .mls li')).toHaveCount(0);
      await page.press('#mq', 'Escape');
      await expect(page.locator('#mf')).toBeVisible();
      await visit(page, '/models/?memory=16');
      await expect(page.locator('#mm [aria-pressed=true]')).toContainText('16');
      expect(errors).toEqual([]);
    });

    test('about: the resume opens, says where its PDF is, and closes', async ({ page }) => {
      await visit(page, '/about/');
      await page.locator('[data-resume]').first().click();
      await expect(page.locator('#dlg')).toBeVisible();
      await expect(page.locator('#dlg a.btn')).toHaveAttribute('href', '/pratyush-resume.pdf');
      await page.locator('#dx').click();
      await expect(page.locator('#dlg')).toBeHidden();
    });

    test('a tab turns the page, and the back arrow returns to the same place', async ({ page }) => {
      await visit(page, '/writing/');
      await page.locator('#links .tab', { hasText: 'Projects' }).click();
      await expect(page).toHaveURL(`${V2_ORIGIN}/projects/`);
      await expect(page.locator('#links [aria-current=page]')).toHaveText('Projects');
      const link = page.locator('main a[href="/projects/spockchat/"]').first();
      await link.scrollIntoViewIfNeeded();
      // Where the page is as it is left: pressing the link may itself scroll a little.
      await page.evaluate(() => document.addEventListener('click', () => sessionStorage.setItem('left', String(scrollY)), { capture: true, once: true }));
      await link.click();
      await expect(page).toHaveURL(`${V2_ORIGIN}/projects/spockchat/`);
      const from = Number(await page.evaluate(() => sessionStorage.getItem('left')));
      expect(from).toBeGreaterThan(0);
      await page.locator('.bk').click();
      await expect(page).toHaveURL(`${V2_ORIGIN}/projects/`);
      await expect.poll(async () => Math.abs(await page.evaluate(() => scrollY) - from)).toBeLessThan(8);
    });

    test('a turned page is a whole page: its title, address, tab and scripts, with the old one gone', async ({ page }) => {
      const broken: string[] = [], titles = new Set<string>();
      page.on('pageerror', (e) => broken.push(e.message));
      await visit(page, '/writing/');
      await page.evaluate(() => { (window as unknown as { kept: boolean }).kept = true; });
      const turn = async (to: string) => {
        const landed = page.evaluate(() => new Promise<void>((done) => addEventListener('st:landed', () => done(), { once: true })));
        await page.locator(`#links a[href="${to}"]`).click();
        await landed;
        const now = await page.evaluate(() => ({
          at: location.pathname, title: document.title, canonical: document.querySelector('link[rel=canonical]')?.getAttribute('href'), summaries: document.querySelectorAll('meta[name=description]').length,
          mains: document.querySelectorAll('main').length, tab: document.querySelector('#links [aria-current=page]')?.getAttribute('href'), folded: document.querySelectorAll('main [style*="content-visibility: hidden"]').length,
          still: !!document.querySelector('.still'), kept: (window as unknown as { kept?: boolean }).kept, focus: document.activeElement?.id, top: scrollY,
        }));
        expect(now).toMatchObject({ at: to, mains: 1, summaries: 1, tab: to, folded: 0, still: false, kept: true, focus: 'page', top: 0 });
        titles.add(now.title);
        expect(now.canonical).toMatch(new RegExp(`${to}$`));
      };
      // Twice round, so that a script left running from the first visit would show.
      for (const to of ['/models/', '/about/', '/projects/', '/models/', '/writing/', '/episodes/']) await turn(to);
      expect(titles.size).toBe(5);
      await turn('/models/');
      await page.locator('.fo').first().click();
      await expect(page.locator('#dw')).toHaveCount(1);
      await expect(page.locator('#dw .lst li').first()).toBeVisible();
      expect(broken).toEqual([]);
    });

    test('home works when it is turned to: the walk, the notebook and its words', async ({ page }) => {
      await visit(page, '/writing/');
      await page.locator('#brand').click();
      await expect(page).toHaveURL(`${V2_ORIGIN}/`);
      await expect(page.locator('#book .lf').first()).toBeAttached();
      await expect(page.locator('#jh')).toHaveClass(/open/);
      await page.locator('#enter').click();
      await expect(page.locator('#pn')).not.toBeEmpty();
      await expect(page.locator('#pf')).toBeVisible();
    });

    test('a page that cannot be fetched is left to the browser, and a second press wins', async ({ page }) => {
      await visit(page, '/writing/');
      await page.evaluate(() => {
        const real = window.fetch;
        window.fetch = (to, how) => (String(to).includes('/about/') ? Promise.reject(new Error('down')) : real(to, how));
        document.querySelector<HTMLElement>('#links a[href="/projects/"]')!.click();
        document.querySelector<HTMLElement>('#links a[href="/models/"]')!.click();
      });
      await expect(page).toHaveURL(`${V2_ORIGIN}/models/`);
      await expect(page.locator('#links [aria-current=page]')).toHaveAttribute('href', '/models/');
      await page.locator('#links a[href="/about/"]').click();
      await expect(page).toHaveURL(`${V2_ORIGIN}/about/`);
      await expect(page.locator('#links [aria-current=page]')).toHaveAttribute('href', '/about/');
    });

    test('the long article turned to has its model finder, at once if it is scrolled to', async ({ page }) => {
      await visit(page, '/writing/');
      await page.locator('main a[href="/writing/best-local-llms-ollama-models-2027/"]').first().click();
      await expect(page).toHaveURL(/best-local-llms/);
      await page.evaluate(() => scrollTo({ top: 1500, behavior: 'instant' }));
      const rows = page.locator('#finder .mrow'), all = await rows.count();
      await expect.poll(() => rows.filter({ visible: true }).count()).toBeLessThan(all);
      await page.locator('#finder [data-find]').fill('gemma');
      await expect.poll(() => rows.filter({ visible: true }).first().textContent()).toMatch(/gemma/i);
    });

    test('the paper switch is kept on the next page', async ({ page }) => {
      await visit(page, '/subscribe/');
      const before = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      await page.locator('[data-theme-toggle]').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await page.goto(`${V2_ORIGIN}/about/`);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(before);
    });

    test('Pudge opens, answers, sends nothing away and closes', async ({ page }) => {
      const asked: string[] = [];
      page.on('request', (r) => asked.push(r.url()));
      const errors = await visit(page, '/projects/');
      await page.locator('#pudgebtn, #ask').filter({ visible: true }).first().click();
      await expect(page.locator('#pudgebox')).toBeVisible();
      await page.fill('#pq', 'which model for coding on 16 gb zebra');
      await page.keyboard.press('Enter');
      await expect(page.locator('#plog')).toContainText('GB');
      await page.keyboard.press('Escape');
      await expect(page.locator('#pudgebox')).toBeHidden();
      expect(asked.filter((url) => /zebra/i.test(url) || !(url.startsWith(V2_ORIGIN) || url.startsWith('data:') || url.startsWith('blob:')))).toEqual([]);
      expect(errors).toEqual([]);
    });

    test('search finds an article', async ({ page }) => {
      await visit(page, '/search/?q=languages');
      await expect(page.locator('main a[href*="/writing/why-small-language-models"]').first()).toBeVisible();
    });

    test('a keyboard reaches the page past the header, and shows where it is', async ({ page }) => {
      await visit(page, '/writing/');
      await page.keyboard.press('Tab');
      await expect(page.locator('.skipto')).toBeFocused();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement!.closest('#page') && getComputedStyle(document.activeElement!).outlineStyle !== 'none')).toBe(true);
    });
  });
}

test.describe('without scripts', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('home, writing and models still say what they hold', async ({ playwright }) => {
    const { serveV2 } = await import('../targets');
    const browser = await playwright.chromium.launch(), context = await browser.newContext({ javaScriptEnabled: false });
    await serveV2(context);
    const page = await context.newPage();
    for (const address of ['/', '/writing/', '/models/', '/about/']) {
      await page.goto(`${V2_ORIGIN}${address}`);
      await expect(page.locator('h1'), address).toBeVisible();
    }
    await browser.close();
  });
});
