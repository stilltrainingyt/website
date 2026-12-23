// The ideas board (step 33): its words (src/data/ideas.yaml) and the ideas clipped to it, one file
// each in src/content/ideas/, newest first.
import { getCollection, type CollectionEntry } from 'astro:content';
import { ROOT } from './content';

// The page the board is on, to turn back to.
export const BOARD = '/';

const day = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export async function ideasWords() {
  const [entry] = await getCollection('ideasWords');
  if (!entry) throw new Error(`${ROOT}/data/ideas.yaml has no ideas: key`);
  return entry.data;
}

export async function boardContent() {
  const ideas = (await getCollection('ideas')).sort((a, b) => b.data.clipped.getTime() - a.data.clipped.getTime() || a.id.localeCompare(b.id));
  if (ideas.length === 0) return undefined;
  const copy = await ideasWords();
  return {
    copy,
    ideas: ideas.map(({ id, data }) => ({ href: `/ideas/${id}/`, title: data.title, note: data.note, label: copy.open.replace('{title}', data.title) })),
  };
}
export type BoardContent = NonNullable<Awaited<ReturnType<typeof boardContent>>>;

export async function ideaContent(idea: CollectionEntry<'ideas'>) {
  const { page } = await ideasWords();
  const html = idea.rendered?.html;
  if (!html) throw new Error(`${ROOT}/content/ideas/${idea.id}.md has no text below its front matter`);
  return { copy: page, title: idea.data.title, note: idea.data.note, eyebrow: page.eyebrow.replace('{date}', day(idea.data.clipped)), html };
}
export type IdeaContent = Awaited<ReturnType<typeof ideaContent>>;
