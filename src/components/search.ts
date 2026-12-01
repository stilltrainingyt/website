// What the search page shows (step 11), from its words file, src/data/search.yaml. The search
// box's own words are in the same file, because the same box stands on the search page and on
// the episodes and writing archives; Search.astro draws the page from this, and
// src/scripts/search.js fills in the results in the visitor's browser.
import { wordsFor } from './pages';
import { getEntry } from 'astro:content';

export const searchWords = () => wordsFor(getEntry('search', 'search'), 'search.yaml', 'search');
export type SearchWords = Awaited<ReturnType<typeof searchWords>>;

// The words src/scripts/search.js needs in the visitor's browser. The page carries them in one
// data attribute, so the script reads no words of its own: every word a visitor sees comes from
// the words file, as on every other page.
export const searchLabels = (page: SearchWords['page']) => ({
  waiting: page.waiting,
  working: page.working,
  some: page.some,
  one: page.one,
  none: page.none,
  empty: page.empty,
  broken: page.broken,
  kinds: page.kinds,
});
