// The design's nine pages and the search page, and what the shell needs to know about each.
// Search is the site's own page (step 11): the design has none, so it lights up no entry, as a
// missing page does. The models catalogue (step 26) is the site's own too, with an entry of its own.

export type PageName =
  | 'home' | 'episodes' | 'episode' | 'writing' | 'article'
  | 'projects' | 'project' | 'about' | 'subscribe' | 'missing' | 'search' | 'models'
  | 'laptop' | 'study' | 'idea';

// The entries of the margin tabs, page strip and thumb dock: the design's six in its order, and
// Models (step 26) after Projects, on a site that has the catalogue's data (hasCatalogue).
export type Route = 'home' | 'episodes' | 'writing' | 'projects' | 'models' | 'about' | 'subscribe';

// The entry a page lights up, as the design's router decides it (its GROUP): an episode is
// under Episodes, an article under Writing, and a missing page under none. The search page is
// under none either: the design's router leaves every entry unlit for a page its GROUP does
// not name and no entry carries, so router.js needs nothing added for it.
export function routeOf(page: PageName): Route | '' {
  if (page === 'episode') return 'episodes';
  if (page === 'article') return 'writing';
  // An idea's page (step 33) opens from the board on the home page.
  if (page === 'idea') return 'home';
  if (page === 'project' || page === 'study') return 'projects';
  // The laptop check (step 29) is drawn from the catalogue's models, so it is under Models.
  if (page === 'laptop') return 'models';
  if (page === 'missing' || page === 'search') return '';
  return page;
}

// Each entry's address. src/scripts/router.js turns to the same addresses (its addressOf).
export const addressOf = (route: Route): string => (route === 'home' ? '/' : `/${route}/`);

// Whether an entry is the current one, written as the design's router writes it.
export const currentAttr = (route: Route, current: Route | ''): 'true' | 'false' => (route === current ? 'true' : 'false');

// The edition switch's width: the desktop edition from here, the pocket edition below.
export const DESKTOP_FROM = '(min-width:900px)';
