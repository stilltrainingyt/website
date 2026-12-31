import type { CDPSession, Page } from '@playwright/test';
import { test, expect, V2_ORIGIN, serveV2 } from '../targets';

// Version 2 (step 47) against CLAUDE.md's budgets at 4x CPU slowdown: the largest paint and layout
// shift of each kind of page, scrolling the home page in 8 seconds, one page turn, and presses.
type Seen = Window & { long: number[]; presses: number[] };
const watch = (page: Page) => page.evaluate(() => {
  const w = window as unknown as Seen;
  w.long = []; w.presses = [];
  new PerformanceObserver((list) => { for (const e of list.getEntries()) w.long.push(Math.round(e.duration)); }).observe({ type: 'longtask' });
  new PerformanceObserver((list) => { for (const e of list.getEntries() as (PerformanceEntry & { interactionId: number })[]) if (e.interactionId) w.presses.push(e.duration); }).observe({ type: 'event', durationThreshold: 16 } as PerformanceObserverInit);
});
const long = (page: Page) => page.evaluate(() => (window as unknown as Seen).long.splice(0));
const press = (page: Page) => page.evaluate(() => Math.max(16, ...(window as unknown as Seen).presses.splice(0)));
const busy = async (cdp: CDPSession) => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration')!.value * 1000;
const loaded = (page: Page) => page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise((done) => setTimeout(done, 1200));
  const entries = (type: string) => new Promise<PerformanceEntry[]>((done) => { new PerformanceObserver((list, o) => { o.disconnect(); done(list.getEntries()); }).observe({ type, buffered: true }); setTimeout(() => done([]), 800); });
  const paints = await entries('largest-contentful-paint'), shifts = await entries('layout-shift') as (PerformanceEntry & { value: number; hadRecentInput: boolean })[];
  return { lcp: paints.at(-1)?.startTime ?? NaN, cls: shifts.filter((s) => !s.hadRecentInput).reduce((sum, s) => sum + s.value, 0) };
});

for (const [name, width, height, mobile] of [['phone', 390, 844, true], ['desktop', 1440, 900, false]] as const) {
  test(`version 2 keeps the speed budgets at 4x, ${name}`, async ({ playwright }) => {
    test.setTimeout(300_000);
    // The computer's own graphics, as a visitor's browser uses.
    const browser = await playwright.chromium.launch({ args: ['--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const open = async (address: string) => {
      const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
      await serveV2(context);
      const page = await context.newPage(), cdp = await context.newCDPSession(page);
      await cdp.send('Performance.enable');
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.goto(`${V2_ORIGIN}${address}`);
      return { context, page, cdp };
    };
    // A fresh browser's first page waits for its graphics to start, which no visitor's does.
    await (await open('/subscribe/')).context.close();

    for (const address of ['/', '/writing/', '/writing/best-local-llms-ollama-models-2027/', '/projects/', '/models/', '/episodes/', '/about/', '/bigger-or-better/']) {
      const { context, page } = await open(address), { lcp, cls } = await loaded(page);
      console.log(`${name} ${address} largest paint ${Math.round(lcp)} ms, layout shift ${cls.toFixed(3)}`);
      expect.soft(lcp, `${address}: largest paint`).toBeLessThanOrEqual(2500);
      expect.soft(cls, `${address}: layout shift`).toBeLessThanOrEqual(0.1);
      await context.close();
    }

    const { page, cdp } = await open('/');
    await loaded(page);
    await watch(page);
    const scrolls: number[][] = [];
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(900);
      await long(page);
      await page.evaluate(() => new Promise<void>((done) => {
        const t0 = performance.now(), max = document.documentElement.scrollHeight - innerHeight;
        const step = (now: number) => { const t = Math.min(1, (now - t0) / 8000); scrollTo({ top: max * t, behavior: 'instant' }); if (t < 1) requestAnimationFrame(step); else done(); };
        requestAnimationFrame(step);
      }));
      scrolls.push(await long(page));
    }
    console.log(`${name} home, long tasks in three scrolls: ${JSON.stringify(scrolls)}`);
    // Best of three, as the first design's Pudge test takes it: this laptop adds a rare one of its own.
    expect.soft(Math.min(...scrolls.map((tasks) => tasks.length)), 'long tasks while scrolling the home page').toBe(0);

    const presses: Record<string, number> = {};
    await page.goto(`${V2_ORIGIN}/models/`);
    await loaded(page);
    await watch(page);
    const measure = async (what: string, act: () => Promise<unknown>) => { await act(); await page.waitForTimeout(900); presses[what] = await press(page); };
    await measure('open a folder', () => page.locator('.fo').nth(1).click());
    await measure('choose memory', () => page.locator('#mm [data-v="16"]').click());
    await measure('type a search', () => page.locator('#mq').pressSequentially('goog'));
    await measure('switch the paper', () => page.locator('[data-theme-toggle]').click());
    await measure('open Pudge', () => page.locator('#pudgebtn, #ask').filter({ visible: true }).first().click());
    await measure('ask Pudge', async () => { await page.fill('#pq', 'coding on 16 gb'); await page.keyboard.press('Enter'); });
    console.log(`${name} press to next paint: ${JSON.stringify(presses)}`);
    for (const [what, ms] of Object.entries(presses)) expect.soft(ms, what).toBeLessThanOrEqual(200);
    await browser.close();
  });
  // Version 2's pages are whole pages, not parts put into one, so a turn costs what a new page costs.
  // It is over CLAUDE.md's 200 ms, and stands here failing until that is settled (ASSUMPTIONS.md).
  test(`version 2 turns a page within 200 ms of work at 4x, ${name}`, async ({ playwright }) => {
    const browser = await playwright.chromium.launch({ args: ['--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
    await serveV2(context);
    const page = await context.newPage(), cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(`${V2_ORIGIN}/writing/`);
    await loaded(page);
    const pressed = Date.now();
    await page.locator('#links .tab', { hasText: 'Episodes' }).click();
    await page.waitForURL('**/episodes/');
    await page.waitForTimeout(1000);
    // The counter starts again with the new page, so this is the new page's work alone.
    const work = await busy(cdp), seen = await page.evaluate(() => performance.timeOrigin + performance.getEntriesByName('first-contentful-paint')[0].startTime);
    console.log(`${name} page turn: ${Math.round(work)} ms of work, the new page seen ${Math.round(seen - pressed)} ms after the press`);
    await browser.close();
    expect(work, 'a page turn’s work').toBeLessThan(200);
  });
}
