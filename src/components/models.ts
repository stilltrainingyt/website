// What the model finder shows (step 24), from src/data/models.yaml: each group's models in their
// ranked places, every tag with its size and window as numbers the finder's script can compare,
// and the command that installs it. Finder.astro draws it and src/scripts/models.js filters it.
import { getCollection, getEntry } from 'astro:content';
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

// The models catalogue (step 26), /models/: the same file read by family rather than by ranked
// place. A family ranked for several jobs is one entry holding every job it is ranked for and
// every size the finder gives it. Catalogue.astro draws it; the finder's script filters it.
//
// Only a site with src/data/models.yaml has the page and its entry in the navigation, so a
// design sample, which has none, keeps the design's six entries.
export const hasCatalogue = async (): Promise<boolean> => (await getCollection('models')).length > 0;

export async function catalogueContent() {
  const { copy, groups, rest, checked } = await finderContent();
  type Tag = (typeof groups)[number]['models'][number]['tags'][number];
  type Family = { name: string; about: string; best?: number; jobs: { id: string; label: string; place?: number }[]; tags: Tag[]; facts: string };
  const families = new Map<string, Family>();
  for (const { id, label, models } of groups) {
    for (const { names, about, place, tags } of models) {
      for (const name of names) {
        const family = families.get(name) ?? { name, about, best: place, jobs: [], tags: [], facts: '' };
        families.set(name, family);
        // Its description is the one of its best place. A family may hold two places in one job.
        if (place < family.best!) Object.assign(family, { about, best: place });
        if (!family.jobs.some((job) => job.id === id)) family.jobs.push({ id, label, place });
        for (const tag of tags.filter((t) => t.tag.split(':')[0] === name)) {
          const known = family.tags.findIndex((t) => t.tag === tag.tag);
          if (known < 0) family.tags.push(tag);
          // An embedding model is fetched, not run, whichever job lists it.
          else if (tag.command.startsWith('ollama pull')) family.tags[known] = tag;
        }
      }
    }
  }
  for (const family of families.values()) family.tags.sort((a, b) => a.gb - b.gb);
  const ranked = [...families.values()].sort((a, b) => a.best! - b.best!);
  // The rest keep the file's order, the most downloaded first.
  const others: Family[] = rest.map((family) => ({
    name: family.name, about: '', tags: [],
    jobs: family.in.map((id) => ({ id, label: groups.find((group) => group.id === id)!.label })),
    facts: [family.sizes, family.can, copy.others.pulls.replace('{pulls}', family.pulls)].filter(Boolean).join(' · '),
  }));
  const guide = (await getCollection('articles')).find((article) => article.data.finder);
  return {
    copy, checked, families: [...ranked, ...others],
    lede: copy.catalogue.lede.replace('{count}', String(ranked.length + others.length)),
    jobs: groups.map(({ id, label }) => ({ id, label })),
    guide: guide && `/writing/${guide.id}/`,
  };
}

export type CatalogueContent = Awaited<ReturnType<typeof catalogueContent>>;
export const catalogueLede = async (): Promise<string> => (await catalogueContent()).lede;

// The laptop check (step 29), /laptop/: for each of its sizes, how many ranked families fit, how
// many are tight, and the best-placed model of each job that fits, at its largest size that does.
// A model fits by the finder's rule: its download plus a fifth is within the memory.
export const fits = (gb: number, memory: number): boolean => gb * 1.2 <= memory;
export const laptopAddress = (memory: number): string => `/laptop/${memory}-gb/`;

export async function laptopContent() {
  const { copy, groups } = await finderContent();
  const { families } = await catalogueContent();
  const ranked = families.filter((family) => family.tags.length > 0);
  const fill = (line: string, values: Record<string, string | number>) => Object.entries(values).reduce((said, [name, value]) => said.replaceAll(`{${name}}`, String(value)), line);
  const sizes = copy.laptop.sizes.map((memory) => {
    const count = ranked.filter((family) => family.tags.some((tag) => fits(tag.gb, memory))).length;
    const tight = ranked.filter((family) => family.tags.some((tag) => tag.gb <= memory)).length - count;
    const values = { memory, count, tight, total: ranked.length };
    return {
      memory, count, href: laptopAddress(memory),
      label: fill(copy.laptop.size, values),
      name: fill(copy.laptop.result.name, values),
      title: fill(copy.laptop.result.title, values),
      lede: fill(tight > 0 ? `${copy.laptop.result.lede} ${copy.laptop.result.tight}` : copy.laptop.result.lede, values),
      picks: groups.flatMap((group) => {
        const model = group.models.find((m) => m.tags.some((tag) => fits(tag.gb, memory)));
        if (!model) return [];
        const tag = model.tags.filter((t) => fits(t.gb, memory)).reduce((most, t) => (t.gb > most.gb ? t : most));
        return [{ job: group.label, place: model.place, name: tag.tag.split(':')[0], about: model.about, tag }];
      }),
    };
  });
  return { copy, sizes };
}
export type LaptopContent = Awaited<ReturnType<typeof laptopContent>>;
