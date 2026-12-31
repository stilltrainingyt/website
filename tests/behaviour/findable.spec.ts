import fs from 'node:fs';
import path from 'node:path';
import { test, expect, SITE_DIR } from '../targets';
import { FIXTURE_SITES, fixtureDist, type FixtureSite } from '../fixtures/sites';
import { isoDuration } from '../../src/components/content';

// What the site tells search engines, AI search and feed readers (step 12). Three files for
// machines — /robots.txt, /sitemap-index.xml and /rss.xml — and, on every page, a title led by
// the words people look for, a one-sentence description, its own address, and, where the plan
// asks for one, a record of what the page is.
//
// Read off the built files rather than a browser: these are what a crawler fetches, and none of
// it is drawn. The site's own build has no episodes or articles yet, so the article design
// sample (tests/fixtures/article) stands in wherever a published item is needed, and the launch
// sample is the site as it goes live.

const SITE = 'https://stilltraining.in';
// Every address the site stands at, written out here rather than read from the site's own code,
// so the test says what the sitemap should hold instead of agreeing with it. The torn-out page
// is not among them: it is served for addresses the site does not have.
const PLACED = ['/', '/episodes/', '/writing/', '/projects/', '/about/', '/subscribe/', '/search/', '/models/'];
const dirOf = (site: FixtureSite | 'site') => (site === 'site' ? SITE_DIR : fixtureDist(site));
const read = (site: FixtureSite | 'site', ...file: string[]) => fs.readFileSync(path.join(dirOf(site), ...file), 'utf8');
const head = (site: FixtureSite | 'site', address: string) => read(site, address, 'index.html').split('</head>')[0];

const one = (html: string, pattern: RegExp): string | undefined => {
  const found = [...html.matchAll(pattern)];
  expect(found.length, `${pattern} appears once`).toBeLessThan(2);
  return found[0]?.[1];
};
const titleOf = (html: string) => { const said = one(html, /<title>([^<]*)<\/title>/g); return said === undefined ? undefined : plain(said); };
const descriptionOf = (html: string) => { const said = one(html, /<meta name="description" content="([^"]*)">/g); return said === undefined ? undefined : plain(said); };
const canonicalOf = (html: string) => one(html, /<link rel="canonical" href="([^"]*)">/g);
const recordOf = (html: string) => {
  const written = one(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  return written === undefined ? undefined : JSON.parse(written);
};
// Text as the page carries it: HTML written back to the words it stands for.
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", middot: '·', nbsp: ' ' };
const plain = (value: string) => value.replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (whole, code: string) => {
  if (code.startsWith('#x') || code.startsWith('#X')) return String.fromCodePoint(Number.parseInt(code.slice(2), 16));
  if (code.startsWith('#')) return String.fromCodePoint(Number(code.slice(1)));
  return NAMED[code.toLowerCase()] ?? whole;
});
// A block of the page as words alone, its tags taken out.
const words = (html: string) => plain(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

// Every address the built site stands at, as its folders say: a folder with an index.html in it.
// A test's review pages are left out, as they are of the sitemap: only a design sample has them.
function addressesIn(site: FixtureSite | 'site'): string[] {
  const dir = dirOf(site);
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name === 'index.html')
    .map((entry) => `${path.relative(dir, entry.parentPath).split(path.sep).filter(Boolean).join('/')}/`)
    .map((address) => (address === '/' ? '/' : `/${address}`))
    .filter((address) => !address.startsWith('/pieces/'))
    // An entry you have taken down (step 16) is built as the crossed-out page, which stands at
    // no address of its own and asks not to be indexed.
    .filter((address) => !takenDown(dir, address))
    .sort();
}

function takenDown(dir: string, address: string): boolean {
  return fs.readFileSync(path.join(dir, address, 'index.html'), 'utf8').includes('<meta name="robots" content="noindex">');
}

test.describe('the files for machines', () => {
  test('robots.txt lets every crawler read the site and says where the sitemap is', () => {
    const robots = read('site', 'robots.txt');
    expect(robots).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap-index.xml\n`);
    // One group, so a rule written later for every crawler reaches every crawler.
    expect(robots.match(/^User-agent:/gm)).toHaveLength(1);
    expect(robots).not.toMatch(/Disallow: *\//);
  });

  test('the sitemap index points at the sitemap, and the sitemap lists every page the site stands at', () => {
    const index = read('site', 'sitemap-index.xml');
    const parts = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(parts).toEqual([`${SITE}/sitemap-0.xml`]);

    const listed = [...read('site', 'sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
    const projects = ['/projects/ai-video-pipeline/', '/projects/spockchat/'];
    const articles = ['/writing/best-local-llms-ollama-models-2027/', '/writing/local-ai-2027-four-numbers-model-fits/', '/writing/why-small-language-models-struggle-with-many-languages/'];
    const tools = ['/bigger-or-better/', '/laptop/', ...[4, 6, 8, 10, 12, 16, 20, 24, 32, 48, 64, 96, 128].map((gb) => `/laptop/${gb}-gb/`)];
    const ideas = fs.readdirSync(path.join('src', 'content', 'ideas')).filter((f) => f.endsWith('.md')).map((f) => `/ideas/${f.slice(0, -3)}/`);
    expect(listed).toEqual([...PLACED, ...projects, ...articles, ...tools, ...ideas].map((address) => `${SITE}${address}`).sort());
    // Every address the site stands at is listed, and nothing else is.
    expect(listed.map((url) => new URL(url).pathname)).toEqual(addressesIn('site'));
  });

  test('the sitemap lists every published episode and article, and never the torn-out page', () => {
    const listed = [...read('article', 'sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    const published = (under: string) => fs.readdirSync(path.join(fixtureDist('article'), under), { withFileTypes: true })
      .filter((entry) => entry.isDirectory()).map((entry) => `/${under}/${entry.name}/`)
      .filter((address) => !takenDown(fixtureDist('article'), address));
    const episodes = published('episodes');
    const articles = published('writing');
    expect(episodes.length, 'the sample site publishes episodes').toBeGreaterThan(0);
    expect(articles.length, 'the sample site publishes articles').toBeGreaterThan(0);
    for (const address of [...episodes, ...articles]) expect(listed, address).toContain(address);
    expect(listed).toEqual(addressesIn('article'));
    expect(listed).not.toContain('/404/');
    expect(listed.some((address) => address.includes('/pieces/'))).toBe(false);
  });

  test('every sample site builds the three files, the launch site included', () => {
    for (const site of Object.keys(FIXTURE_SITES) as FixtureSite[]) {
      for (const file of ['robots.txt', 'rss.xml', 'sitemap-index.xml', 'sitemap-0.xml']) {
        expect(fs.existsSync(path.join(fixtureDist(site), file)), `${site}: ${file}`).toBe(true);
      }
    }
  });
});

test.describe('the feed', () => {
  test('as the site launches it is a feed with no entries, named as the site is', () => {
    const feed = read('launch', 'rss.xml');
    const site = JSON.parse(read('launch', '..', 'root', 'data', 'site.json').trim());
    expect(feed).toContain('<rss version="2.0">');
    expect(feed).toContain(`<title>${site.name}</title>`);
    expect(feed).toContain(`<description>${site.tagline}</description>`);
    expect(feed).toContain(`<link>${SITE}/</link>`);
    expect(feed).toContain('<language>en</language>');
    expect(feed).not.toContain('<item>');
  });

  test('it carries every episode and article, newest first, each with its summary and a page that exists', () => {
    const feed = read('article', 'rss.xml');
    const items = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => ({
      title: plain(one(m[1], /<title>([\s\S]*?)<\/title>/g)!),
      link: one(m[1], /<link>([^<]*)<\/link>/g)!,
      description: plain(one(m[1], /<description>([\s\S]*?)<\/description>/g)!),
      pubDate: new Date(one(m[1], /<pubDate>([^<]*)<\/pubDate>/g)!),
    }));

    // One entry per published page, and no other.
    const pages = addressesIn('article').filter((address) => /^\/(episodes|writing)\/[^/]+\/$/.test(address));
    expect(items.map((item) => new URL(item.link).pathname).sort()).toEqual(pages.sort());

    // Newest first.
    const days = items.map((item) => item.pubDate.getTime());
    expect(days).toEqual([...days].sort((a, b) => b - a));

    // Each entry says what its own page says.
    for (const item of items) {
      const page = head('article', new URL(item.link).pathname);
      expect(titleOf(page), item.link).toBe(`${item.title} · StillTraining`);
      expect(descriptionOf(page), item.link).toBe(item.description);
      expect(item.description.length, `${item.link} has a summary`).toBeGreaterThan(0);
    }
  });

  test('every page offers the feed', () => {
    for (const address of [...PLACED.filter((address) => address !== '/models/'), '/episodes/gradient-descent-by-hand/']) {
      expect(head('article', address), address).toContain('<link rel="alternate" type="application/rss+xml" title="StillTraining" href="/rss.xml">');
    }
  });
});

test.describe('how a page is named', () => {
  test('each page leads with the words it is looked for by, then the site\'s name', () => {
    const named: Record<string, string> = {
      '/': 'StillTraining · Open-source AI projects, local models and guides',
      '/episodes/': 'Episodes · StillTraining',
      '/writing/': 'Writing · StillTraining',
      '/projects/': 'Projects · StillTraining',
      '/about/': 'About · StillTraining',
      '/subscribe/': 'Subscribe · StillTraining',
      '/search/': 'Search · StillTraining',
      '/models/': 'Ollama Models Catalogue · StillTraining',
    };
    for (const [address, title] of Object.entries(named)) expect(titleOf(head('site', address)), address).toBe(title);
    expect(titleOf(read('site', '404.html'))).toBe('Page not found · StillTraining');
  });

  test('an episode and an article are named by their own title, and described by their own summary', () => {
    for (const address of ['/episodes/gradient-descent-by-hand/', '/writing/why-tokenizers-break-arithmetic/']) {
      const page = head('article', address);
      const record = recordOf(page);
      const name = record['@type'] === 'VideoObject' ? record.name : record.headline;
      expect(titleOf(page), address).toBe(`${name} · StillTraining`);
      expect(descriptionOf(page), address).toBe(record.description);
    }
  });

  test('a page says it is about what it shows: its own lede', () => {
    const lede = (file: string, pattern: RegExp) => pattern.exec(read('site', '..', 'root', 'data', file))![1].trim();
    const ledes: Record<string, string> = {
      '/episodes/': lede('episodes.yaml', /^ {4}lede: (.*)$/m),
      '/writing/': lede('writing.yaml', /^ {4}lede: (.*)$/m),
      '/about/': lede('about.yaml', /^ {2}lede: (.*)$/m),
      '/search/': lede('search.yaml', /^ {4}lede: (.*)$/m),
    };
    for (const [address, said] of Object.entries(ledes)) {
      expect(descriptionOf(head('site', address)), address).toBe(said);
    }
    // Where the two editions word the lede differently, the desktop's is the one search carries.
    expect(descriptionOf(head('site', '/'))).toBe(lede('front.yaml', /^ {4}lede: (.*)$/m));
    // Every page says something, and says it once.
    for (const address of PLACED) expect(descriptionOf(head('site', address))!.length, address).toBeGreaterThan(20);
  });

  test('every page but the torn-out one is at an address of its own and asks to be indexed', () => {
    for (const address of PLACED) {
      const page = head('site', address);
      expect(canonicalOf(page), address).toBe(`${SITE}${address}`);
      expect(page, address).not.toContain('name="robots"');
    }
    for (const address of ['/episodes/gradient-descent-by-hand/', '/writing/why-tokenizers-break-arithmetic/']) {
      expect(canonicalOf(head('article', address)), address).toBe(`${SITE}${address}`);
    }
  });

  test('the torn-out page stands at no address, and asks not to be indexed', () => {
    const page = read('site', '404.html').split('</head>')[0];
    expect(page).toContain('<meta name="robots" content="noindex">');
    expect(canonicalOf(page)).toBeUndefined();
  });
});

test.describe('what a page says it is', () => {
  test('the about page carries the Person record, linking YouTube, GitHub and LinkedIn', () => {
    const record = recordOf(head('site', '/about/'));
    const site = JSON.parse(read('site', '..', 'root', 'data', 'site.json'));
    expect(record).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: site.author,
      url: `${SITE}/about/`,
    });
    expect(record.sameAs).toEqual([site.links.youtube, site.links.github, site.links.githubPersonal, site.links.linkedin]);
  });

  test('an episode\'s record is the video on the page, transcript and all', () => {
    const address = '/episodes/gradient-descent-by-hand/';
    const page = read('article', address, 'index.html');
    const record = recordOf(page.split('</head>')[0]);
    expect(record).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      '@id': `${SITE}${address}`,
      url: `${SITE}${address}`,
      inLanguage: 'en',
    });
    expect(record.author['@type']).toBe('Person');
    expect(record.uploadDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(record.duration).toMatch(/^PT(\d+H)?(\d+M)?(\d+S)?$/);
    expect(record.embedUrl).toBe(`https://www.youtube-nocookie.com/embed/${/data-player="([^"]+)"/.exec(page)![1]}`);
    expect(record.thumbnailUrl).toMatch(/^https:\/\/i\.ytimg\.com\/vi\//);

    // What it says of itself is what the page prints: its title, the summary in its hand note,
    // its eyebrow's running time, and every word of the transcript the page carries.
    expect(page).toContain(`<h2 class="arttitle">${record.name}</h2>`);
    expect(words(/<span class="hand">[\s\S]*?<\/span>/.exec(page)![0])).toBe(record.description);
    const shown = /<p class="eyebrow">[^<]*?(\d+:\d\d(?::\d\d)?)[^<]*<\/p>/.exec(page)![1];
    expect(record.duration).toBe(isoDuration(shown));
    const spoken = words([...page.matchAll(/<details>[\s\S]*?<\/details>/g)].map((m) => m[0]).join(' '));
    for (const passage of (record.transcript as string).split('\n\n')) {
      expect(passage.length, 'a passage has words').toBeGreaterThan(0);
      expect(spoken, passage.slice(0, 40)).toContain(passage);
    }
  });

  test('an article\'s record is what the page prints, licence and all', () => {
    const address = '/writing/gradient-descent-by-hand/';
    const page = read('article', address, 'index.html');
    const record = recordOf(page.split('</head>')[0]);
    expect(record).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Article',
      '@id': `${SITE}${address}`,
      url: `${SITE}${address}`,
      inLanguage: 'en',
    });
    expect(record.author['@type']).toBe('Person');
    expect(record.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(page).toContain(`<h2 class="arttitle">${record.headline}</h2>`);
    // The licence it names is the one the page's own licence row links to.
    expect(page).toContain(`href="${record.license}"`);
    // The dates it gives are the days the page prints.
    const day = (date: string) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    expect(page).toContain(day(record.datePublished));
    if (record.dateModified) expect(page).toContain(day(record.dateModified));
  });

  test('a record is written so a page cannot be broken out of, and parses as JSON', () => {
    for (const site of ['site', 'article'] as const) {
      for (const address of addressesIn(site)) {
        const page = head(site, address);
        if (!page.includes('application/ld+json')) continue;
        const written = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(page)![1];
        expect(written, address).not.toContain('<');
        expect(() => JSON.parse(written), address).not.toThrow();
      }
    }
  });

  test('a running time becomes the duration schema.org writes', () => {
    expect(isoDuration('13:45')).toBe('PT13M45S');
    expect(isoDuration('1:02:03')).toBe('PT1H2M3S');
    expect(isoDuration('0:30')).toBe('PT30S');
    expect(isoDuration('42:00')).toBe('PT42M');
    expect(isoDuration('1:00:00')).toBe('PT1H');
  });
});

// Echo as the site's icon (step 16): every page names the tab icons, the home-screen icon and
// the manifest, and each is built; the manifest names the site as site.json does.
test.describe('the site icon', () => {
  test('every page names Echo’s icons and the manifest, and each is there', () => {
    const pages = fs.readdirSync(SITE_DIR, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.html')).map((e) => path.join(e.parentPath, e.name));
    for (const p of pages) {
      const html = fs.readFileSync(p, 'utf8');
      for (const link of ['<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">', '<link rel="icon" href="/favicon-16.png" sizes="16x16" type="image/png">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">', '<link rel="manifest" href="/site.webmanifest">']) expect(html, p).toContain(link);
    }
    for (const file of ['favicon-16.png', 'favicon-32.png', 'apple-touch-icon.png', 'icon-512.png']) expect(fs.existsSync(path.join(SITE_DIR, file)), file).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(path.join(SITE_DIR, 'site.webmanifest'), 'utf8'));
    const site = JSON.parse(fs.readFileSync(path.join('src', 'data', 'site.json'), 'utf8'));
    expect(manifest).toMatchObject({ name: site.name, start_url: '/' });
    for (const icon of manifest.icons) expect(fs.existsSync(path.join(SITE_DIR, icon.src)), icon.src).toBe(true);
  });

  test('the server-error page tells of trouble on the site’s side, stands at no address and is not listed', () => {
    const html = fs.readFileSync(path.join(SITE_DIR, '500.html'), 'utf8');
    expect(html).toContain('The binding came loose');
    expect(html).toContain('data-retry');
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toContain('rel="canonical"');
    expect(fs.readFileSync(path.join(SITE_DIR, 'sitemap-0.xml'), 'utf8')).not.toContain('500');
  });
});
