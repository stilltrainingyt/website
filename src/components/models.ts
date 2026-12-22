// What the model finder shows (step 24), from src/data/models.yaml: each group's models in their
// ranked places, every tag with its size and window as numbers the finder's script can compare,
// and the command that installs it. Finder.astro draws it and src/scripts/models.js filters it.
import { getEntry } from 'astro:content';
import { ROOT } from './content';
import { day } from './writing';

// 639 MB is 0.639 GB; 256K is 256 thousand tokens, 1M is a thousand thousand.
export const gigabytes = (size: string): number => (size.endsWith('MB') ? parseFloat(size) / 1000 : parseFloat(size));
export const thousands = (window: string): number => (window.endsWith('M') ? parseFloat(window) * 1000 : window.endsWith('K') ? parseFloat(window) : parseFloat(window) / 1000);

// The id a chapter of the article has: Astro's own, from the heading's words. Each job's chapter
// is the heading that opens with the job's number, found by Guide.astro in the article's text.
export async function finderContent() {
  const entry = await getEntry('models', 'models');
  if (!entry) throw new Error(`an article asks for the model finder, but there is no ${ROOT}/data/models.yaml`);
  const { groups, rest, ...copy } = entry.data;
  return {
    copy,
    checked: day(copy.checked),
    total: groups.reduce((sum, group) => sum + group.models.length, 0),
    rest,
    groups: groups.map((group, i) => ({
      ...group,
      // Where the page writes about this job: Guide.astro gives each numbered chapter this id.
      chapter: `job-${group.id}`,
      number: i + 1,
      models: group.models.map((model, at) => ({
        ...model,
        place: at + 1,
        tags: model.tags.map((tag) => ({
          ...tag,
          gb: gigabytes(tag.size),
          k: thousands(tag.window),
          // An embedding model answers no prompt, so it is fetched rather than run.
          command: `ollama ${group.id === 'embeddings' || /embed/.test(tag.tag) ? 'pull' : 'run'} ${tag.tag}`,
        })),
      })),
    })),
  };
}

export type FinderContent = Awaited<ReturnType<typeof finderContent>>;
