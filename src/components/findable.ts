// How each page tells search engines and AI search what it is (step 12; the plan, "Naming for
// search and AI search"). Every page gets a title led by the words people look for, a
// one-sentence description, and, where it stands at an address of its own, that address;
// Journal.astro writes them into the head, and schema.ts turns an episode's or an article's own
// facts into a record beside them.
//
// A description is never written twice: it is the page's own lede, or an item's summary, so what
// a search result says is text the visitor can read on the page. That is what Google asks of
// structured data, and it is why nothing here holds copy of its own — only the two patterns in
// src/data/findable.yaml that join a page's words to the site's name.
import { getCollection, getEntry } from 'astro:content';
import { site } from './content';
import { wordsFor, projectsLede } from './pages';
import { catalogueLede } from './models';
import { frontWords } from './front';
import type { PageName } from './nav';
import { findV2 } from './v2';

export const findableWords = () => wordsFor(getEntry('findable', 'findable'), 'findable.yaml', 'findable');

const fill = (pattern: string, values: Record<string, string>): string => Object.entries(values)
  .reduce((line, [name, value]) => line.replaceAll(`{${name}}`, value), pattern);

// A page that is one of the site's own, rather than an episode's or an article's.
type Standing = Exclude<PageName, 'episode' | 'article' | 'project' | 'laptop' | 'study' | 'idea'>;

// The address a page stands at, with the closing slash the site's links use. The torn-out page
// is not here: it is served for addresses the site does not have, so it stands at none of its
// own, which is why it carries no canonical link and the sitemap leaves it out. An episode's and
// an article's address is its own, from its file name.
export const PLACED: Partial<Record<PageName, string>> = {
  home: '/', episodes: '/episodes/', writing: '/writing/', projects: '/projects/',
  about: '/about/', subscribe: '/subscribe/', search: '/search/', models: '/models/',
};

// What a page says it is about: its own lede, as the page shows it. Where a page words its lede
// differently in the two editions, the desktop's is the one a search result carries.
async function ledeOf(page: Standing): Promise<string> {
  switch (page) {
    case 'home':
      return (await frontWords())?.cover.lede ?? (await wordsFor(getEntry('home', 'home'), 'home.yaml', 'home')).cover.lede.desktop;
    case 'episodes':
      return (await wordsFor(getEntry('episodes', 'episodes'), 'episodes.yaml', 'episodes')).stations.lede;
    case 'writing':
      return (await wordsFor(getEntry('writing', 'writing'), 'writing.yaml', 'writing')).index.lede;
    case 'projects': {
      const copy = await wordsFor(getEntry('projectsWords', 'projects'), 'projects.yaml', 'projects');
      return projectsLede(copy.lede, (await getCollection('projects')).length);
    }
    case 'about':
      return (await wordsFor(getEntry('about', 'about'), 'about.yaml', 'about')).lede;
    case 'subscribe':
      return (await wordsFor(getEntry('subscribe', 'subscribe'), 'subscribe.yaml', 'subscribe')).lede.desktop;
    case 'search':
      return (await wordsFor(getEntry('search', 'search'), 'search.yaml', 'search')).page.lede;
    case 'models':
      return catalogueLede();
    case 'missing':
      return (await wordsFor(getEntry('missing', 'missing'), 'missing.yaml', 'missing')).lede;
  }
}

export type Naming = { title: string; description: string };

// How the page is named and described. An item — an episode or an article — is named by the
// title and summary in its own content file; every other page by findable.yaml and its own lede.
// The torn-out page telling of other trouble (step 16): named by that trouble's eyebrow, and
// described by its lede, as the page shows them.
export async function troubleNaming(kind: 'offline' | 'server' | 'removed'): Promise<Naming> {
  const copy = await findableWords();
  const words = (await wordsFor(getEntry('missing', 'missing'), 'missing.yaml', 'missing'))[kind];
  return { title: fill(copy.page, { title: words.eyebrow, name: site.name }), description: words.lede };
}

export async function naming(page: PageName, item?: { title: string; summary: string }): Promise<Naming> {
  const copy = await findableWords();
  // Version 2 (step 47) names its own pages: the home page by its whole title, the rest as here.
  const own = (await findV2())?.names, mine = own && page in own ? own[page as keyof typeof own] : undefined;
  if (mine) {
    const count = page === 'models' ? (await getCollection('models')).at(0)?.data.library.length : 0;
    return { title: page === 'home' ? mine.title : fill(copy.page, { title: mine.title, name: site.name }), description: fill(mine.description, { count: String(count) }) };
  }
  if (item) return { title: fill(copy.page, { title: item.title, name: site.name }), description: item.summary };
  if (page === 'episode' || page === 'article' || page === 'project' || page === 'laptop' || page === 'study' || page === 'idea') {
    throw new Error(`the ${page} page is named by its own content file, so it must be given its title and summary`);
  }
  const description = await ledeOf(page);
  if (page === 'home') return { title: (await frontWords())?.name ?? fill(copy.home, { name: site.name, tagline: site.tagline }), description };
  return { title: fill(copy.page, { title: copy.titles[page], name: site.name }), description };
}
