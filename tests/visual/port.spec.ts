import fs from 'node:fs';
import path from 'node:path';
import { test, expect, SITE_DIR } from '../targets';
import { EDITIONS } from './materials';
import {
  C_READERS, DESKTOP_FROM, OMITTED, P_LINES, P_READERS, SCRIPTS, SCRIPT_CHANGES, SPEED_PROPERTIES, changedScripts, omit, portedCss, portedScript,
  withoutHeader, wrapperCss,
} from './port';

// The design's CSS and scripts as the site carries them, checked against design-reference/:
// nothing may differ beyond what tests/visual/port.ts lists. Then the built site (dist/) must
// serve those files byte for byte, each edition's stylesheet only at its own widths.

const src = (file: string) => fs.readFileSync(path.resolve('src', file), 'utf8');

test.describe('as written', () => {
  test('wrapper.css is the design\'s export-wrapper stylesheet', () => {
    expect(withoutHeader(src('styles/wrapper.css'))).toBe(`${wrapperCss()}\n`);
  });

  for (const edition of EDITIONS) {
    test(`${edition}.css is the design's stylesheet less its token and reduced-motion blocks, with the speed declarations`, () => {
      expect(withoutHeader(src(`styles/${edition}.css`))).toBe(portedCss(edition));
    });
  }

  // Allowed change 4 must leave every pixel as it was: a registered property starts from the
  // fallback every var() gives it and is set by no rule, and --c reaches every part that reads it.
  test('the speed changes leave every value as it was (allowed change 4)', () => {
    for (const edition of EDITIONS) {
      const css = portedCss(edition).replace(P_LINES, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@property[^{]*\{[^}]*\}/g, '');
      for (const p of SPEED_PROPERTIES[edition]) {
        const fallbacks = [...css.matchAll(new RegExp(`var\\(${p.name}\\s*,\\s*([^)]*)\\)`, 'g'))].map((m) => m[1].trim());
        expect(fallbacks.length, `${edition}: ${p.name} is read`).toBeGreaterThan(0);
        expect(new Set(fallbacks), `${edition}: every fallback of ${p.name}`).toEqual(new Set([p.initial]));
        expect(css, `${edition}: no var() reads ${p.name} without a fallback`).not.toMatch(new RegExp(`var\\(${p.name}\\s*\\)`));
        expect(css, `${edition}: no rule sets ${p.name}`).not.toMatch(new RegExp(`[{;\\s]${p.name}\\s*:`));
      }
      const readers = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter((m) => /var\(--c\b/.test(m[2]))
        .flatMap((m) => m[1].split(','))
        .map((selector) => `.${/\.([\w-]+)[^\s.]*(?:\.[\w-]+)*\s*$/.exec(selector.trim())![1]}`);
      expect(new Set(readers), `${edition}: the parts --c is written onto`).toEqual(new Set(C_READERS[edition].split(',')));
      const js = src(`scripts/${edition}.js`);
      expect(js.match(/setProperty\("--c"/g), `${edition}: --c is written only by putC`).toHaveLength(1);
      expect(js).toContain('parts[k].style.setProperty("--c",v);');
      // --p reaches the leaf, the headings whose lines read it, and the swatches (step 41).
      const lifted = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter((m) => /var\(--p\b/.test(m[2]))
        .flatMap((m) => m[1].split(','))
        .map((selector) => selector.trim().split(/\s+/).at(-1)!)
        .filter((part) => part !== '.leaf');
      for (const part of lifted) expect(P_READERS[edition].split(','), `${edition}: --p is written onto ${part}`).toContain(part.replace('::after', ''));
      expect(js.match(/setProperty\("--p"/g), `${edition}: --p is written only by putP`).toHaveLength(2);
    }
  });

  for (const script of SCRIPTS) {
    test(`${script}.js is the design's ${script === 'router' ? 'page router' : 'scripts'} with only the listed changes and omissions`, () => {
      expect(withoutHeader(src(`scripts/${script}.js`))).toBe(portedScript(script));
      // Every line a change adds is there (the line it was anchored on may wait with its page).
      for (const c of SCRIPT_CHANGES.filter((x) => x.script === script && x.to)) {
        const before = c.from.split('\n');
        for (const line of c.to.split('\n').filter((l) => l && !before.includes(l))) expect(src(`scripts/${script}.js`), c.why).toContain(line);
      }
      const { left } = omit(changedScripts(script), OMITTED.filter((o) => o.script === script));
      for (const needs of new Set(OMITTED.filter((o) => o.script === script).map((o) => o.needs))) {
        const lines = omit(changedScripts(script), OMITTED.filter((o) => o.script === script && o.needs === needs)).left.length;
        test.info().annotations.push({ type: 'waiting', description: `${lines} of ${script}'s ${left.length} left-out lines return with the ${needs} page` });
      }
    });
  }

  test('nothing asks whether the visitor prefers reduced motion (allowed change 1)', () => {
    for (const file of ['styles/wrapper.css', 'styles/tokens.css', 'styles/desktop.css', 'styles/pocket.css', 'styles/edition.css', 'scripts/desktop.js', 'scripts/pocket.js', 'scripts/router.js', 'scripts/edition.js']) {
      expect(src(file), file).not.toMatch(/prefers-reduced-motion/);
    }
  });

  test('the scroll value is written on the frame, never the page (allowed change 2)', () => {
    for (const edition of EDITIONS) {
      const js = src(`scripts/${edition}.js`);
      expect(js).not.toContain('root.style.setProperty("--sp"');
      expect(js.match(/\.setProperty\("--sp"/g)).toHaveLength(1);
      expect(js).toContain('frame.style.setProperty("--sp"');
    }
  });

  test('edition.css only hides the other edition\'s parts', () => {
    expect(withoutHeader(src('styles/edition.css'))).toBe(
      `@media ${DESKTOP_FROM}{[data-edition="pocket"]{display:none}}\n`
      + `@media not all and ${DESKTOP_FROM}{[data-edition="desktop"]{display:none}}\n`,
    );
  });
});

test.describe('as built', () => {
  const html = () => fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
  const builtFile = (href: string) => fs.readFileSync(path.join(SITE_DIR, href));

  test('each stylesheet and script is served byte for byte as in src/', () => {
    const page = html();
    const links = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)"(?: media="([^"]+)")?>/g)].map((m) => ({ href: m[1], media: m[2] ?? '' }));
    const named = (stem: string) => links.find((l) => path.posix.basename(l.href).startsWith(`${stem}.`));
    expect(links).toHaveLength(3);
    expect(named('tokens')?.media).toBe('');
    expect(named('desktop')?.media).toBe(DESKTOP_FROM);
    expect(named('pocket')?.media).toBe(`not all and ${DESKTOP_FROM}`);
    for (const stem of ['tokens', 'desktop', 'pocket']) expect(builtFile(named(stem)!.href).equals(Buffer.from(src(`styles/${stem}.css`)))).toBe(true);

    const scripts = [...page.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
    expect(scripts.map((s) => path.posix.basename(s).split('.')[0])).toEqual(['desktop', 'pocket', 'router', 'archive', 'search', 'player', 'models', 'tools', 'study', 'ideas', 'history']);
    for (const s of scripts) expect(builtFile(s).equals(Buffer.from(src(`scripts/${path.posix.basename(s).split('.')[0]}.js`)))).toBe(true);

    // The small files ride inside the page, unchanged.
    for (const inline of ['styles/wrapper.css', 'styles/edition.css', 'styles/player.css', 'styles/turning.css', 'styles/dock.css', 'scripts/edition.js']) expect(page).toContain(src(inline));
  });

  test('every page links the same files', () => {
    const assets = (file: string) => [...fs.readFileSync(file, 'utf8').matchAll(/(?:href|src)="(\/_astro\/[^"]+)"/g)].map((m) => m[1]).join(' ');
    const pages = fs.readdirSync(SITE_DIR, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.html')).map((e) => path.join(e.parentPath, e.name));
    // The seven pages of step 3, the search page of step 11 and the server-error page of step 16,
    // and one per published video and article and per address taken down (step 16).
    const published = (folder: string) => fs.readdirSync(path.join('src', 'content', folder)).filter((f) => f.endsWith('.md')).length;
    const removed = JSON.parse(fs.readFileSync(path.join('src', 'data', 'removed.json'), 'utf8')).removed.length;
    // And one per project whose file has a page: (step 19).
    const projectPages = fs.readdirSync(path.join('src', 'content', 'projects')).filter((f) => f.endsWith('.md') && /^page:/m.test(fs.readFileSync(path.join('src', 'content', 'projects', f), 'utf8'))).length;
    // And the models catalogue (step 26).
    // And the laptop check with a page for each of its sizes (step 29), and the size study (step 31).
    const sizes = /^ {4}sizes: \[([^\]]+)\]/m.exec(fs.readFileSync(path.join('src', 'data', 'models.yaml'), 'utf8').split(/^ {2}laptop:/m)[1])![1].split(',').length;
    expect(pages.length).toBe(10 + 1 + sizes + 1 + published('ideas') + published('videos') + published('articles') + projectPages + removed);
    for (const p of pages) expect(assets(p), p).toBe(assets(path.join(SITE_DIR, 'index.html')));
  });
});
