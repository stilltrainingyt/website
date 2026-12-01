import type { Page } from '@playwright/test';
import { test, expect, VIEWS, serveFixtures, fixtureOrigin } from '../targets';

// What search does (step 11), on the article sample site (tests/fixtures/article): the home and
// step 7 sample videos and articles published, each with its own page.
//
// The box you approved in step 7 stands on the two archives and on the search page, and sends
// its words to /search/. There, Pagefind's index is read in the visitor's browser and each hit
// is drawn as an archive item, with the entry's own title, what it is, and the words on its way
// in. A hit turns to its page as an archive item does. Only an episode's or an article's own
// page is indexed: the archives and the standing pages are not, and nothing is indexed twice
// although every file carries both editions. As the site launches, with nothing published, a
// search finds nothing rather than failing.

const ORIGIN = fixtureOrigin('article');
const SEARCH = `${ORIGIN}/search/`;
const LAUNCH = `${fixtureOrigin('launch')}/search/`;

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(`console: ${m.text()}`); });
  return errors;
}

// Every result on the page, in the order Pagefind ranked them: what it is, its title, the
// address it turns to, and the words on its way in.
const results = (page: Page) => page.locator('[data-search] [data-items] .aitem').evaluateAll((els) => els.map((el) => ({
  kind: el.querySelector('.chip')!.textContent!.trim(),
  title: el.querySelector('h3')!.textContent!.trim(),
  href: (el as HTMLAnchorElement).getAttribute('href')!,
  go: el.querySelector('.go')!.textContent!.trim(),
})));
const said = (page: Page) => page.locator('[data-search] [data-said]');
// The page says where it is in data-state, so a test reads its results once it has them and
// never while it is still working.
const searched = async (page: Page) => {
  await expect(page.locator('[data-search]')).toHaveAttribute('data-state', 'done');
};
const emptyLine = (page: Page) => page.locator('[data-search] [data-empty]');
const field = (page: Page) => page.locator('[data-search] input[name=q]');

for (const view of VIEWS.filter((v) => v.width === 390 || v.width === 1440)) {
  test.describe(view.name, () => {
    test.use({ viewport: { width: view.width, height: view.height }, isMobile: view.mobile, hasTouch: view.mobile });
    test.beforeEach(async ({ context }) => { await serveFixtures(context); });

    test('the box on both archives sends its words to the search page', async ({ page }) => {
      const errors = watchErrors(page);
      for (const archive of [`${ORIGIN}/episodes/`, `${ORIGIN}/writing/`]) {
        await page.goto(archive);
        const box = page.locator('[data-archive] form[role=search]');
        await expect(box).toHaveCount(1);
        await box.locator('input[name=q]').fill('tokenizers');
        await box.locator('button[type=submit]').click();
        await page.waitForURL(/\/search\/\?q=tokenizers$/);
        // The words arrive in the page's own box, so they can be changed and searched again.
        await expect(field(page)).toHaveValue('tokenizers');
      }
      expect(errors).toEqual([]);
    });

    test('a search names each entry with its own title, what it is and the way in', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`${SEARCH}?q=tokenizers`);
      await searched(page);
      await expect(emptyLine(page)).toBeHidden();
      const found = await results(page);
      expect(found.length).toBeGreaterThan(0);
      // The article of that name is found, under its own title, as an article.
      expect(found).toContainEqual({
        kind: 'Article',
        title: 'Why tokenizers break arithmetic',
        href: '/writing/why-tokenizers-break-arithmetic/',
        go: 'Read it →',
      });
      // Every entry is one of the two kinds, with that kind's way in, and says what it is.
      for (const hit of found) {
        expect(`/${hit.href.split('/')[1]}/`).toBe(hit.kind === 'Episode' ? '/episodes/' : '/writing/');
        expect(hit.go).toBe(hit.kind === 'Episode' ? 'Watch it →' : 'Read it →');
        expect(hit.title.length).toBeGreaterThan(0);
      }
      // The line over them counts what was found and repeats the words searched for.
      await expect(said(page)).toHaveText(found.length === 1
        ? 'One entry for “tokenizers”'
        : `${found.length} entries for “tokenizers”`);
      expect(errors).toEqual([]);
    });

    test('a video is found by the words of its transcript', async ({ page }) => {
      const errors = watchErrors(page);
      // "overshoots" is said in the gradient-descent transcript and nowhere else in the samples.
      await page.goto(`${SEARCH}?q=overshoots`);
      await searched(page);
      await expect(said(page)).toHaveText('One entry for “overshoots”');
      expect(await results(page)).toEqual([{
        kind: 'Episode',
        title: 'Gradient descent, by hand',
        href: '/episodes/gradient-descent-by-hand/',
        go: 'Watch it →',
      }]);
      expect(errors).toEqual([]);
    });

    test('an entry turns to its page, as an archive item does', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`${SEARCH}?q=overshoots`);
      await searched(page);
      await expect(page.locator('[data-search] .aitem')).toHaveCount(1);
      const loads: string[] = [];
      page.on('load', () => loads.push(page.url()));
      await page.locator('[data-search] .aitem').click();
      await page.waitForURL(/\/episodes\/gradient-descent-by-hand\/$/);
      await expect(page.locator('[data-page=episode]')).toBeVisible();
      // The router turned to it: the page never loaded again.
      expect(loads).toEqual([]);
      expect(errors).toEqual([]);
    });

    test('words that match nothing say so, and no words ask for some', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`${SEARCH}?q=xylophone`);
      await searched(page);
      await expect(said(page)).toHaveText('Nothing for “xylophone”');
      await expect(emptyLine(page)).toBeVisible();
      expect(await results(page)).toEqual([]);

      await page.goto(SEARCH);
      await expect(page.locator('[data-search]')).toHaveAttribute('data-state', 'waiting');
      await expect(said(page)).toHaveText('Type a word or two and press Search.');
      await expect(emptyLine(page)).toBeHidden();
      expect(await results(page)).toEqual([]);
      expect(errors).toEqual([]);
    });

    test('only an episode or an article is indexed, and no page twice', async ({ page }) => {
      const errors = watchErrors(page);
      // On the about page and nowhere else in the samples.
      await page.goto(`${SEARCH}?q=WikiClubTech`);
      await searched(page);
      await expect(said(page)).toHaveText('Nothing for “WikiClubTech”');
      expect(await results(page)).toEqual([]);

      // A word on one page only, although that page carries both editions: found once.
      await page.goto(`${SEARCH}?q=overshoots`);
      await searched(page);
      expect(await results(page)).toHaveLength(1);
      expect(errors).toEqual([]);
    });

    test('with nothing published, a search finds nothing rather than failing', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`${LAUNCH}?q=tokenizers`);
      await searched(page);
      await expect(said(page)).toHaveText('Nothing for “tokenizers”');
      await expect(emptyLine(page)).toBeVisible();
      expect(await results(page)).toEqual([]);
      expect(errors).toEqual([]);
    });
  });
}
