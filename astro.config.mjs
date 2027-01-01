import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Tests build the site from content folders of their own (CONTENT_ROOT, see
// src/components/content.ts). Each keeps its own content cache, inside it, so no entry from a
// test's files is ever carried into a build of the site's.
const contentRoot = process.env.CONTENT_ROOT;

// A test's content folder may hold pages of its own in pages/, such as the review pages for
// the pieces you approved in step 7 (tests/fixtures/pieces). Each is added at
// /pieces/<name>/. The site's own build has no CONTENT_ROOT, so it never has them.
const reviewPages = contentRoot && fs.existsSync(`${contentRoot}/pages`)
  ? fs.readdirSync(`${contentRoot}/pages`).filter((name) => name.endsWith('.astro'))
  : [];
const reviewPagesIntegration = {
  name: 'review-pages',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      for (const name of reviewPages) injectRoute({ pattern: `/pieces/${name.slice(0, -'.astro'.length)}`, entrypoint: `./${contentRoot}/pages/${name}` });
    },
  },
};

// Pagefind reads the finished pages and writes the search index (step 11; the plan's build, step
// 5). It runs here, as the build ends, rather than as a command of its own, so that one
// `astro build` always writes the index beside the pages it describes — the site's own build and
// every design-sample site the tests build into a folder of theirs.
//
// Only an episode's or an article's own page is indexed, the pages the search box offers.
// With nothing published the index is written empty: the search page then loads it and finds
// nothing, rather than the build failing.
const INDEXED = '{episodes,writing}/*/index.html';
// What the index leaves out of a page it reads: the other edition, so no page is indexed twice,
// and the design's controls, which are not words anyone searches for — the player box with its
// caption and timecode, the fallback inside its template, the tap hint, the buttons and small
// buttons, and the chips, whose labels run into the text beside them. What is left is the
// page's own words: its title, eyebrow, notes, chapters, transcript and article text.
const NOT_INDEXED = ["[data-edition='pocket']", '.player', '[data-fallback]', '[data-taphint]', '.btn', '.mini', '.chip'];
const WIDGETS = ['pagefind-ui.js', 'pagefind-ui.css', 'pagefind-modular-ui.js', 'pagefind-modular-ui.css', 'pagefind-component-ui.js', 'pagefind-component-ui.css', 'pagefind-highlight.js'];
const searchIndexIntegration = {
  name: 'search-index',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const pagefind = await import('pagefind');
      const site = fileURLToPath(dir);
      const refuse = (what, errors) => { if (errors.length > 0) throw new Error(`the search index ${what}: ${errors.join('; ')}`); };
      const { index, errors } = await pagefind.createIndex({ excludeSelectors: NOT_INDEXED });
      refuse('could not be started', errors);
      try {
        const added = await index.addDirectory({ path: site, glob: INDEXED });
        refuse('could not read the pages', added.errors);
        const written = await index.writeFiles({ outputPath: path.join(site, 'pagefind') });
        refuse('could not be written', written.errors);
        // Pagefind also writes its own ready-made search widgets. The site draws its search with
        // the design's pieces (search.js), so nothing asks for them: they are deleted, and only
        // the index, its loader and its worker are deployed (step 14).
        for (const unused of WIDGETS) fs.rmSync(path.join(site, 'pagefind', unused), { force: true });
        logger.info(`search index: ${added.page_count} page(s)`);
      } finally {
        await pagefind.close();
      }
    },
  },
};

// /sitemap-index.xml lists every page for search engines (step 12; the plan names that address).
// These addresses are left out: the torn-out page, which is served for addresses the site does not
// have rather than standing at one of its own, and a test's review pages, which only a design
// sample ever builds.
// Step 16: the page for a server error (/500.html) and each address you have taken down
// (src/data/removed.json, of the site's own data folder or a test's) stand at no address either.
const removedFile = path.join(contentRoot ?? 'src', 'data', 'removed.json');
const REMOVED = fs.existsSync(removedFile) ? JSON.parse(fs.readFileSync(removedFile, 'utf8')).removed : [];
const NOT_LISTED = [/\/404\/?$/, /\/500\/?$/, /\/pieces\//];
const listedPages = (page) => !NOT_LISTED.some((address) => address.test(page)) && !REMOVED.some((address) => page.endsWith(address));

// Version 2 (step 47, on with src/data/v2.yaml) shows no Echo. The first design's pictures of Echo
// stay in public/, as the design samples are still drawn with them, but are not deployed with it.
const ECHO = ['images/echo-light.png', 'images/echo-dark.png', 'images/echo-shore-light.webp', 'images/echo-shore-dark.webp', 'favicon-16.png', 'favicon-32.png', 'apple-touch-icon.png', 'icon-512.png'];
const withoutEcho = {
  name: 'without-echo',
  hooks: { 'astro:build:done': ({ dir }) => { for (const file of ECHO) fs.rmSync(new URL(file, dir), { force: true }); } },
};
const version2 = fs.existsSync(path.join(contentRoot ?? 'src', 'data', 'v2.yaml'));

// Static files only: no adapter, nothing runs on a server.
export default defineConfig({
  site: 'https://stilltraining.in',
  output: 'static',
  ...(contentRoot ? { cacheDir: `./${contentRoot}/.astro/` } : {}),
  integrations: [sitemap({ filter: listedPages }), searchIndexIntegration, ...(version2 ? [withoutEcho] : []), ...(reviewPages.length > 0 ? [reviewPagesIntegration] : [])],
  // The design's markup, CSS and scripts go out as written: whitespace between tags kept (it
  // spaces inline elements), stylesheets not minified, and every file served as its own file
  // rather than folded into the page as a data: address.
  compressHTML: false,
  vite: {
    build: {
      cssMinify: false,
      assetsInlineLimit: 0,
    },
  },
});
