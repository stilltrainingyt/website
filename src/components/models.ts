// What the model finder shows (step 24), from src/data/models.yaml: each group's models in their
// ranked places, every tag with its size and window as numbers the finder's script can compare,
// and the command that installs it. Finder.astro draws it and src/scripts/models.js filters it.
import { getCollection, getEntry } from 'astro:content';
import { ROOT } from './content';
import { day } from './writing';

// 639 MB is 0.639 GB; 256K is 256 thousand tokens, 1M is a thousand thousand.
export const gigabytes = (size: string): number => (size.endsWith('MB') ? parseFloat(size) / 1000 : parseFloat(size));
export const thousands = (window: string): number => (window.endsWith('M') ? parseFloat(window) * 1000 : window.endsWith('K') ? parseFloat(window) : parseFloat(window) / 1000);

// 38.4M downloads as a number, to order by.
const downloads = (pulls: string): number => parseFloat(pulls.replaceAll(',', '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[pulls.slice(-1)] ?? 1);

// A tag with its numbers, and its command: an embedding model answers no prompt, so it is fetched
// rather than run.
const measured = <T extends { tag: string; size: string; window: string }>(tag: T, embeds: boolean) => ({
  ...tag, gb: gigabytes(tag.size), k: thousands(tag.window), command: `ollama ${embeds || /embed/.test(tag.tag) ? 'pull' : 'run'} ${tag.tag}`,
});

// The id a chapter of the article has: Astro's own, from the heading's words. Each job's chapter
// is the heading that opens with the job's number, found by Guide.astro in the article's text.
export async function finderContent() {
  const entry = await getEntry('models', 'models');
  if (!entry) throw new Error(`an article asks for the model finder, but there is no ${ROOT}/data/models.yaml`);
  const { groups, library, ...copy } = entry.data;
  const ranked = new Set(groups.flatMap((group) => group.models.flatMap((model) => model.names)));
  return {
    copy,
    checked: day(copy.checked),
    total: groups.reduce((sum, group) => sum + group.models.length, 0),
    library,
    // The models that are not ranked, the most downloaded first, as the library is.
    rest: library.filter((model) => !ranked.has(model.name)).map((model) => ({ ...model, sizes: model.tags.flatMap((tag) => tag.tag.split(':').slice(1)).join(', ') })),
    groups: groups.map((group, i) => ({
      ...group,
      // Where the page writes about this job: Guide.astro gives each numbered chapter this id.
      chapter: `job-${group.id}`,
      number: i + 1,
      models: group.models.map((model, at) => ({
        ...model,
        place: at + 1,
        tags: model.tags.map((tag) => measured(tag, group.id === 'embeddings')),
      })),
    })),
  };
}

export type FinderContent = Awaited<ReturnType<typeof finderContent>>;

// The models catalogue (step 26), /models/: the same file read by model rather than by ranked
// place. A model ranked for several jobs is one entry holding every job it is ranked for and
// every size the finder gives it. Since step 34 each also has what the library says of it: its
// family, the other jobs it is listed under, what it can do, its downloads and its other sizes.
// Catalogue.astro draws it; the finder's script filters it.
//
// Only a site with src/data/models.yaml has the page and its entry in the navigation, so a
// design sample, which has none, keeps the design's six entries.
export const hasCatalogue = async (): Promise<boolean> => (await getCollection('models')).length > 0;

export async function catalogueContent() {
  const { copy, groups, library, checked } = await finderContent();
  const jobs = [...groups.map(({ id, label, use }) => ({ id, label, use })), ...copy.catalogue.jobs];
  const models = library.map((entry) => {
    let about = '', best: number | undefined;
    const places = new Map<string, number>();
    const embeds = entry.can.split(', ').includes('embedding');
    // A tag can be another download on a Mac than on a PC: its size is the PC's, and mac the Mac's.
    const mac = new Map(entry.tags.map((tag) => [tag.tag, tag.mac]));
    const sized = <T extends { tag: string }>(tag: T, ranked: boolean) => {
      const own = mac.get(tag.tag);
      return { ...tag, ranked, mac: own, macGb: own ? gigabytes(own) : undefined };
    };
    const tags = new Map(entry.tags.map((tag) => [tag.tag, sized(measured(tag, embeds), false)]));
    for (const group of groups) {
      for (const model of group.models.filter((m) => m.names.includes(entry.name))) {
        // Its description is the one of its best place. A model may hold two places in one job.
        if (best === undefined || model.place < best) ({ about, place: best } = model);
        if (!places.has(group.id)) places.set(group.id, model.place);
        // A ranked size was checked by hand, so it stands before the library's.
        for (const tag of model.tags.filter((t) => t.tag.split(':')[0] === entry.name)) {
          if (!tags.get(tag.tag)?.ranked) tags.set(tag.tag, sized(measured(tag, embeds || group.id === 'embeddings'), true));
        }
      }
    }
    return {
      ...entry, about, best, downloads: downloads(entry.pulls),
      can: entry.can ? (entry.can.split(', ') as Exclude<keyof typeof copy.catalogue.can, 'label'>[]) : [],
      // The jobs it is ranked for, then those it is only listed under.
      jobs: jobs.filter((job) => places.has(job.id) || entry.in.includes(job.id))
        .map((job) => ({ ...job, place: places.get(job.id) })).sort((a, b) => (a.place ?? Infinity) - (b.place ?? Infinity) || 0),
      tags: [...tags.values()].sort((a, b) => a.gb - b.gb),
    };
  });
  // The ranked first, then the rest in the file's order, the most downloaded first.
  models.sort((a, b) => (a.best ?? 1e9) - (b.best ?? 1e9));
  const count = new Map<string, number>();
  for (const { family } of models) count.set(family, (count.get(family) ?? 0) + 1);
  const families = [...count].map(([name, size]) => ({ name, size })).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  // A card for each job (step 36): how many models it has and its best three, or its most
  // downloaded where none are ranked.
  const shelf = jobs.map(({ id, label, use }) => {
    const placed = models.flatMap((model) => model.jobs.filter((job) => job.id === id).map((job) => ({ name: model.name, place: job.place ?? Infinity, downloads: model.downloads })));
    const top = placed.sort((a, b) => (a.place === b.place ? b.downloads - a.downloads : a.place - b.place)).slice(0, 3);
    return { id, label, use, count: placed.length, ranked: top.some((model) => model.place < Infinity), top: top.map((model) => model.name) };
  });
  const guide = (await getCollection('articles')).find((article) => article.data.finder);
  return {
    copy, checked, snapshot: day(copy.snapshot), models, families, jobs, shelf,
    lede: copy.catalogue.lede.replace('{count}', String(models.length)).replace('{families}', String(families.length)),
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
  // Its counts are of the ranked models, at the sizes they are ranked at.
  const ranked = (await catalogueContent()).models.filter((model) => model.best).map((model) => ({ ...model, tags: model.tags.filter((tag) => tag.ranked) }));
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
