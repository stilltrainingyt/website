import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { PageName } from '../targets';
import type { Edition } from '../visual/materials';

// The design samples (your decision, step 5). The design files show each page filled with
// sample episodes, articles and projects. The folders here hold those samples as content and
// data files, laid out as src/ is; the site built from them must match the design's screenshots
// pixel for pixel. The site itself is built from src/ only.
//
// A sample site is a stack of these folders, each laid over the ones before it. The pocket
// edition's home page names one planned episode differently from the desktop's, so its site
// lays one file over the desktop's. Each page has samples of its own: the design's home page and
// its episodes page give the same episodes different titles.
// A layer that is the site's own data folder, src/data/, rather than a folder of samples.
const SITE_DATA = '<src/data>';
// The site's own articles, projects and ideas, src/content/.
const SITE_CONTENT = '<src/content>';

export const FIXTURE_SITES = {
  home: ['home'],
  'home-pocket': ['home', 'home-pocket'],
  // The new pieces you approved in step 7, each on a review page under /pieces/ with
  // sample videos, transcripts and articles laid over the home samples.
  pieces: ['home', 'pieces'],
  // The design's episodes page: its production board as planned episodes, nothing published
  // yet (step 8). Its words are with the home samples, as every sample site builds the
  // episodes pages. The pocket names one planned episode differently.
  episodes: ['home', 'episodes'],
  'episodes-pocket': ['home', 'episodes', 'episodes-pocket'],
  // The design's episode page: the step 7 sample videos, one of them written as the design's
  // episode page draws it (step 8). Its player leaf is compared with the design's, and its
  // notes leaf with the screens you approved (tests/visual/leaves.spec.ts).
  episode: ['home', 'pieces', 'episode'],
  // The design's article page: the step 7 samples, their gradient-descent article written as
  // the design's article page draws it (step 9), compared leaf by leaf with the design's.
  article: ['home', 'pieces', 'article'],
  // The site's own words with no content at all, as it launches: the writing page's empty shelf
  // (step 9) and the projects page with no files (step 10). SITE_DATA stands for src/data/.
  launch: [SITE_DATA],
  // The site as it was before version 2 (step 47): its own data and content without v2.yaml, which
  // is what turns version 2 on. The first design's behaviour and speed tests run against this, as
  // the design samples are still built from the same components. Version 2 has tests of its own.
  classic: [SITE_DATA, SITE_CONTENT],
} as const satisfies Record<string, readonly string[]>;
export type FixtureSite = keyof typeof FIXTURE_SITES;

// The sample site that draws each page, in each edition.
export const FIXTURE_PAGES: Partial<Record<PageName, Record<Edition, FixtureSite>>> = {
  home: { desktop: 'home', pocket: 'home-pocket' },
  episodes: { desktop: 'episodes', pocket: 'episodes-pocket' },
  // Step 10: the design's projects page is the home samples' eleven projects; the about,
  // subscribe and torn-out pages are the design's words (tests/fixtures/home/data).
  projects: { desktop: 'home', pocket: 'home-pocket' },
  about: { desktop: 'home', pocket: 'home-pocket' },
  subscribe: { desktop: 'home', pocket: 'home-pocket' },
  missing: { desktop: 'home', pocket: 'home-pocket' },
};

// Each site's folders laid together, and the site built from them, inside Playwright's output.
const BUILT = path.resolve('test-results', 'fixture-sites');
export const fixtureRoot = (site: FixtureSite): string => path.join(BUILT, site, 'root');
export const fixtureDist = (site: FixtureSite): string => path.join(BUILT, site, 'dist');

// Lay a site's folders together and build it, as `astro build` builds src/ but from them
// (CONTENT_ROOT, src/components/content.ts). Returns the build's output; a failed build throws.
export async function buildFixtureSite(site: FixtureSite): Promise<string> {
  fs.rmSync(path.join(BUILT, site), { recursive: true, force: true });
  for (const layer of FIXTURE_SITES[site] as readonly string[]) {
    if (layer === SITE_DATA) fs.cpSync(path.resolve('src', 'data'), path.join(fixtureRoot(site), 'data'), { recursive: true, filter: (file) => path.basename(file) !== 'v2.yaml' });
    else if (layer === SITE_CONTENT) fs.cpSync(path.resolve('src', 'content'), path.join(fixtureRoot(site), 'content'), { recursive: true });
    else fs.cpSync(path.resolve('tests', 'fixtures', layer), fixtureRoot(site), { recursive: true });
  }
  const env = {
    ...process.env,
    CONTENT_ROOT: path.relative(process.cwd(), fixtureRoot(site)).split(path.sep).join('/'),
    ASTRO_TELEMETRY_DISABLED: '1',
    NO_COLOR: '1',
    FORCE_COLOR: '0',
  };
  try {
    const { stdout, stderr } = await promisify(execFile)(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', fixtureDist(site)], { env });
    return `${stdout}${stderr}`;
  } catch (error) {
    const { stdout = '', stderr = '' } = error as { stdout?: string; stderr?: string };
    throw new Error(`The ${site} design sample did not build:\n${stdout}${stderr}`);
  }
}
