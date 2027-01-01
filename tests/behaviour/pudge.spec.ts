import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, VIEWS, SITE_DIR, SITE_ORIGIN, serveSite } from '../targets';

// Pudge (step 40), on the built site: what it answers and where each answer comes from, its game's
// sums, how it opens, closes, hides and stays through a page turn, and that nothing of its 3D is
// fetched until a visitor turns to it.
type Tag = { tag: string; size: string; gb: number; command: string };
type Known = {
  words: { name: string; answers: Record<string, string> };
  jobs: { id: string; label: string; models: { tags: Tag[] }[] }[];
  articles: { title: string; href: string }[]; projects: { title: string; href?: string }[];
  author: { emails: { address: string }[]; text: string };
};
let KNOWN: Known, TAGS: Map<string, Tag>;
// Read once the site it belongs to is built, not as this file loads.
test.beforeAll(() => {
  KNOWN = JSON.parse(fs.readFileSync(path.join(SITE_DIR, 'pudge.json'), 'utf8')) as Known;
  TAGS = new Map(KNOWN.jobs.flatMap(({ models }) => models.flatMap(({ tags }) => tags.map((tag) => [tag.tag, tag] as const))));
});
const last = (page: Page) => page.locator('.pudgesaid').last();

async function visit(page: Page, address = '/') {
  const errors: string[] = [], fetched: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => fetched.push(new URL(r.url()).pathname));
  await serveSite(page.context());
  await page.route('https://i.ytimg.com/**', (route) => route.abort());
  await page.goto(`${SITE_ORIGIN}${address}`);
  await expect(page.locator('#pudge')).toBeVisible();
  return { errors, fetched };
}
async function ask(page: Page, question: string) {
  const before = await page.locator('.pudgesaid').count();
  await page.fill('[name=pudge]', question);
  await page.press('[name=pudge]', 'Enter');
  await expect(page.locator('.pudgesaid')).toHaveCount(before + 1);
  return last(page);
}

test('every page has Pudge, in the built page itself, and the design samples do not', () => {
  const html = fs.readFileSync(path.join(SITE_DIR, 'about/index.html'), 'utf8');
  expect(html.match(/<aside class="pudge"/g)).toHaveLength(1);
  expect(html).toMatch(/<aside class="pudge"[^>]* hidden>/);
  expect(fs.existsSync('tests/fixtures/sample/src/data/pudge.yaml')).toBe(false);
});

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: { width: view.width, height: view.height }, isMobile: view.mobile, hasTouch: view.mobile });

    test('it stands clear of the edges, and its panel opens within the screen and closes with Escape', async ({ page }) => {
      const { errors, fetched } = await visit(page);
      const button = page.locator('.pudgebtn'), box = page.getByRole('dialog', { name: 'Ask Pudge' });
      await expect(button).toBeInViewport({ ratio: 1 });
      expect(fetched.filter((one) => /pudge-3d|pudge\.json/.test(one)), 'nothing of it is fetched before it is wanted').toEqual([]);
      await button.click();
      await expect(box).toBeInViewport({ ratio: 1 });
      await expect(button).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.keyboard.press('Escape');
      await expect(box).toBeHidden();
      await expect(button).toBeFocused();
      expect(errors).toEqual([]);
    });

    test('while its panel is open the page is in shadow, and a press there closes it', async ({ page }) => {
      await visit(page);
      const shade = page.locator('[data-shade]');
      await expect(shade).toBeHidden();
      await page.locator('.pudgebtn').click();
      await expect(shade).toBeVisible();
      // The shadow is under the panel and Pudge and over everything else, the dock too.
      const over = (x: number, y: number) => page.evaluate(([px, py]) => document.elementFromPoint(px, py)!.closest('.pudgebox,.pudgebtn,.pudgeshade')?.className, [x, y]);
      const box = (await page.locator('.pudgebox').boundingBox())!;
      expect(await over(box.x + 20, box.y + 20)).toBe('pudgebox');
      expect(await over(view.width - 30, view.height - 40)).toBe('pudgeshade');
      await page.mouse.click(view.width - 30, view.height - 40);
      await expect(page.locator('.pudgebox')).toBeHidden();
      await expect(shade).toBeHidden();
    });

    test('the models page’s comparison bar and Pudge do not cover each other', async ({ page }) => {
      await visit(page, '/models/');
      const stood = (await page.locator('.pudgebtn').boundingBox())!.y;
      // Far enough down the list that the comparison board itself is off the screen.
      const pick = page.locator('.mrow [data-pick]').locator('visible=true').last();
      await pick.scrollIntoViewIfNeeded();
      await pick.click();
      await expect(page.locator('[data-tray]')).toBeInViewport({ ratio: 0.99 });
      await expect.poll(() => page.evaluate(() => {
        const bar = document.querySelector('[data-tray]')!.getBoundingClientRect(), me = document.querySelector('.pudgebtn')!.getBoundingClientRect();
        return bar.height > 0 && (me.bottom <= bar.top || me.right <= bar.left || me.top >= bar.bottom);
      })).toBe(true);
      await page.locator('[data-tray] [data-drop]').click();
      await expect(page.locator('[data-tray]')).toBeHidden();
      await expect.poll(async () => (await page.locator('.pudgebtn').boundingBox())!.y, 'back where it stood').toBe(stood);
    });
  });
}

test.describe('answers', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('a memory and a job give the best ranked models that fit, with the command to copy', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (words: string) => { (window as unknown as { copied: string }).copied = words; } } }));
    await visit(page);
    await page.locator('.pudgebtn').click();
    const said = await ask(page, 'What can I run on 16 GB for coding?');
    const coding = KNOWN.jobs.find(({ id }) => id === 'coding')!;
    const best = coding.models.map(({ tags }) => tags.filter(({ gb }) => gb * 1.2 <= 16).sort((a, b) => b.gb - a.gb)[0]).filter(Boolean).slice(0, 3);
    expect(best.length).toBeGreaterThan(0);
    await expect(said.locator('[data-copy]')).toHaveText(best.map(({ tag, size }) => `${tag} · ${size}`));
    await expect(said.getByRole('link')).toHaveAttribute('href', '/laptop/16-gb/');
    await said.locator('[data-copy]').first().click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe(best[0].command);
  });

  test('without a memory it asks for one, and a number alone answers for the same job', async ({ page }) => {
    await visit(page);
    await page.locator('.pudgebtn').click();
    await expect(await ask(page, 'best model for coding')).toContainText(KNOWN.words.answers.memory);
    await expect(await ask(page, '24')).toContainText('Coding on 24 GB');
  });

  test('one model and a memory give the sum', async ({ page }) => {
    await visit(page);
    await page.locator('.pudgebtn').click();
    const { gb } = TAGS.get('gpt-oss:20b')!;
    await expect(await ask(page, 'can i run gpt-oss 20b on 16gb')).toContainText(`needs ${Math.round(gb * 12) / 10} GB, so it ${gb * 1.2 <= 16 ? 'fits in' : 'is too big for'} 16 GB`);
  });

  test('projects, articles, the author, news and videos come from the site and link to it', async ({ page }) => {
    const { errors } = await visit(page);
    await page.locator('.pudgebtn').click();
    await expect((await ask(page, 'Tell me about SpockChat')).getByRole('link').first()).toHaveAttribute('href', '/projects/spockchat/');
    await expect((await ask(page, 'Show me the projects')).getByRole('link')).toHaveCount(KNOWN.projects.length);
    await expect((await ask(page, 'anything on tokenizers?')).locator('a[href^="/writing/"]').first()).toBeVisible();
    await expect(await ask(page, 'Who is Pratyush?')).toContainText(KNOWN.author.text);
    await expect((await ask(page, 'resume')).getByRole('link')).toHaveAttribute('href', /\.pdf$/);
    await expect((await ask(page, 'how can I contact him')).locator('[data-copy]')).toHaveText(KNOWN.author.emails.map(({ address }) => address));
    await expect((await ask(page, 'What’s new?')).getByRole('link').first()).toHaveAttribute('href', KNOWN.articles[0].href);
    const videos = await ask(page, 'videos');
    expect(await videos.innerHTML()).not.toContain('/shorts/');
    expect(errors).toEqual([]);
  });

  test('what it does not know it says, and offers the search and an address', async ({ page }) => {
    await visit(page);
    await page.locator('.pudgebtn').click();
    for (const question of ['how to cook pasta', 'asdfgh', 'capital of france', '???']) {
      const said = await ask(page, question);
      await expect(said, question).toContainText(KNOWN.words.answers.unknown);
      await expect(said.locator('a[href="/search/"]')).toBeVisible();
      await expect(said.locator('[data-copy]')).toHaveCount(1);
    }
  });

  test('what a visitor types is shown as words, never read as page code', async ({ page }) => {
    await visit(page);
    await page.locator('.pudgebtn').click();
    await ask(page, '<img src=x onerror=alert(1)>');
    await expect(page.locator('.pudgeasked').last()).toHaveText('<img src=x onerror=alert(1)>');
    await expect(page.locator('.pudgelog img')).toHaveCount(0);
  });

  test('nothing typed leaves the browser', async ({ page }) => {
    await visit(page);
    const sent: string[] = [];
    page.on('request', (r) => sent.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
    await page.locator('.pudgebtn').click();
    await ask(page, 'zebracrossing tokenizers');
    expect(sent.filter((one) => /zebra/i.test(one) || !one.startsWith('GET ') || !one.includes(SITE_ORIGIN))).toEqual([]);
  });

  test('it says what a page is about and leads to its sections', async ({ page }) => {
    await visit(page, '/projects/spockchat/');
    await page.locator('.pudgebtn').click();
    const said = await ask(page, 'What is this page?');
    const jump = said.locator('[data-jump]').last(), title = await jump.textContent();
    await expect(page.locator('[data-shade]')).toBeVisible();
    await jump.click();
    await expect(page.locator('[data-shade]'), 'the light is off while the section is looked at').toBeHidden();
    await expect(page.locator('h2').filter({ hasText: title! }).locator('visible=true').first()).toBeInViewport();
    await ask(page, 'take me to about');
    await expect(page).toHaveURL(`${SITE_ORIGIN}/about/`);
    await expect(page.locator('[data-jump]').last(), 'its section is on the page before').toBeDisabled();
  });

  test('it turns to a page and stays, with the conversation, and changes the paper', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await visit(page);
    await page.evaluate(() => { (window as unknown as { same: boolean }).same = true; });
    await page.locator('.pudgebtn').click();
    await ask(page, 'take me to projects');
    await expect(page).toHaveURL(`${SITE_ORIGIN}/projects/`);
    await expect(page.locator('.pudgebox')).toBeVisible();
    await expect(page.locator('.pudgeasked')).toHaveText(['take me to projects']);
    expect(await page.evaluate(() => (window as unknown as { same: boolean }).same), 'the page turned, not loaded').toBe(true);
    await ask(page, 'lamp off');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('.pudgebtn').click();
    await expect(page.locator('.pudgeasked'), 'kept for the visit').toHaveCount(2);
  });

  test('will it fit? is right about every size it names, and keeps the score', async ({ page }) => {
    await visit(page);
    await page.locator('.pudgebtn').click();
    await page.getByRole('button', { name: 'Will it fit?' }).click();
    for (let round = 1; round <= 12; round++) {
      await expect(last(page).locator('[data-guess]')).toHaveCount(2);
      const [, memory, tag] = /has (\S+) GB.*Will (\S+) fit/.exec(await last(page).innerText())!;
      const fits = TAGS.get(tag)!.gb * 1.2 <= Number(memory);
      await last(page).locator(`[data-guess="${fits}"]`).click();
      await expect(last(page)).toContainText(`Your score: ${round} out of ${round}.`);
      await expect(last(page)).toContainText('Right!');
      await last(page).getByRole('button', { name: 'Another one' }).click();
    }
    // Reloaded halfway through a round, the round can still be played.
    await expect(last(page).locator('[data-guess]')).toHaveCount(2);
    await page.reload();
    await page.locator('.pudgebtn').click();
    await expect(page.locator('[data-guess]:enabled')).toHaveCount(2);
    await last(page).locator('[data-guess="true"]').click();
    await expect(last(page)).toContainText('out of 13.');
  });

  test('by keyboard alone it opens, answers and closes', async ({ page }) => {
    await visit(page);
    await page.locator('.pudgebtn').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[name=pudge]')).toBeFocused();
    // The number keys turn the desktop's pages, but not while a question is being typed.
    await page.keyboard.type('3');
    await expect(page).toHaveURL(`${SITE_ORIGIN}/`);
    await page.keyboard.press('Escape');
    await expect(page.locator('.pudgebox')).toBeHidden();
  });

  test('hidden, it stays hidden for the visit', async ({ page }) => {
    await visit(page);
    await page.locator('.pudgebtn').click();
    await page.getByRole('button', { name: 'Hide Pudge' }).click();
    await expect(page.locator('#pudge')).toBeHidden();
    await page.goto(`${SITE_ORIGIN}/about/`);
    await page.waitForLoadState('load');
    await expect(page.locator('#pudge')).toBeHidden();
  });

  test('where 3D cannot run, its picture stays and everything else still works', async ({ page }) => {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return /webgl/.test(kind) ? null : (get as (...all: unknown[]) => unknown).call(this, kind, ...rest); } as typeof get;
    });
    const { errors } = await visit(page);
    await page.locator('.pudgebtn').click();
    await expect(await ask(page, 'Moves')).toContainText(KNOWN.words.answers.noMoves);
    await expect(page.locator('.pudgespot canvas')).toHaveCount(0);
    await expect(page.locator('.pudgestill .lt')).toBeVisible();
    await expect(await ask(page, 'Show me the projects')).toContainText('SpockChat');
    expect(errors).toEqual([]);
  });

  test('in 3D it takes its picture’s place, can be carried without opening the panel, and rests', async ({ playwright }) => {
    test.setTimeout(90_000);
    // The tests' usual browser draws 3D with the processor, where Pudge keeps its picture: this one
    // is given the computer's own graphics.
    const browser = await playwright.chromium.launch({ args: ['--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    // Every drawing is counted, to see that it stops.
    await page.addInitScript(() => {
      const real = WebGL2RenderingContext.prototype.drawElements;
      (window as unknown as { drawn: number }).drawn = 0;
      WebGL2RenderingContext.prototype.drawElements = function (...all) { (window as unknown as { drawn: number }).drawn++; return real.apply(this, all); };
    });
    const { errors } = await visit(page);
    await page.locator('.pudgebtn').hover();
    await expect(page.locator('.pudgespot canvas:visible')).toHaveCount(1, { timeout: 30_000 });
    await expect(page.locator('.pudgestill')).toBeHidden();
    const at = (await page.locator('.pudgebtn').boundingBox())!;
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
    await page.mouse.down();
    await page.mouse.move(at.x + at.width / 2 + 40, at.y, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('.pudgebox'), 'carrying it is not a tap').toBeHidden();
    await page.mouse.move(1200, 300);
    const drawn = () => page.evaluate(() => (window as unknown as { drawn: number }).drawn);
    await expect.poll(async () => { const before = await drawn(); await page.waitForTimeout(700); return (await drawn()) - before; }, { timeout: 45_000 }).toBe(0);
    expect(errors).toEqual([]);
    await browser.close();
  });
});
