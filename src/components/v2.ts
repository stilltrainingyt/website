// What version 2's pages show (step 47): its words (src/data/v2.yaml) joined to what the content
// files hold. A site without v2.yaml, as the design samples are, has no version 2, and its pages
// keep the first design. The pages' own components (V2*.astro) draw what this gathers.
import { getCollection, type CollectionEntry } from 'astro:content';
import study from '../data/study.json';
import { contributions } from './content';
import { frontWords } from './front';
import { catalogueContent, fits, finderContent } from './models';
import { readingMinutes } from './pieces';
import type { V2Words } from './v2-words';
import { icon } from './v2-art';
import { day } from './writing';

export const findV2 = async (): Promise<V2Words | undefined> => (await getCollection('v2'))[0]?.data;
export async function v2Words(): Promise<V2Words> {
  const words = await findV2();
  if (!words) throw new Error('version 2 needs src/data/v2.yaml');
  return words;
}

export const fill = (line: string, values: Record<string, string | number>): string => Object.entries(values)
  .reduce((said, [name, value]) => said.replaceAll(`{${name}}`, String(value)), line);
const safe = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
// A line of v2.yaml as HTML: **bold** and [a link](/address/).
export const rich = (text: string): string => safe(text)
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+|\/[^)\s]*)\)/g, '<a href="$2">$1</a>');

// A picture drawn once for light paper and once for dark. The hidden one is never downloaded.
export const pic = (name: string, alt = ''): string => ['light', 'dark']
  .map((paper) => `<img class="${paper[0]}" src="/images/v2/${name}-${paper}.webp" alt="${safe(alt)}" loading="lazy" decoding="async">`).join('');

// A card with two sides. The side that is turned away cannot be reached by keyboard.
export const flip = (front: string, back: string, { turn, back: again }: V2Words['cards']): string => '<div class="flip"><div class="in">'
  + `<div class="face card">${front}<button class="turnb" type="button">${safe(turn)}</button></div>`
  + `<div class="face card back" inert>${back}<button class="turnb" type="button">${safe(again)}</button></div></div></div>`;

/* ---- the articles, newest first ---- */
export async function v2Articles() {
  const { writing } = await v2Words();
  const articles = await getCollection('articles');
  for (const id of Object.keys(writing.articles)) if (!articles.some((article) => article.id === id)) throw new Error(`v2.yaml names the article ${id}, which src/content/articles/ does not have`);
  return articles.sort((a, b) => b.data.published.getTime() - a.data.published.getTime() || a.data.title.localeCompare(b.data.title)).map((article) => {
    const own = writing.articles[article.id];
    const minutes = readingMinutes(article.body ?? '');
    return {
      id: article.id, href: `/writing/${article.id}/`, title: article.data.title, short: own?.short ?? article.data.title, summary: article.data.summary,
      shelf: own?.shelf ?? writing.shelves[0], picture: own?.picture ?? 's1', minutes, published: article.data.published.toISOString().slice(0, 10),
      meta: fill(writing.meta, { date: day(article.data.published), minutes }),
    };
  });
}
export type V2Article = Awaited<ReturnType<typeof v2Articles>>[number];

/* ---- the projects ---- */
export async function v2Projects() {
  const { projects: { details } } = await v2Words();
  const projects = await getCollection('projects');
  for (const id of Object.keys(details)) if (!projects.some((project) => project.id === id)) throw new Error(`v2.yaml names the project ${id}, which src/content/projects/ does not have`);
  const wide = Object.keys(details), place = (id: string) => (wide.includes(id) ? wide.indexOf(id) : wide.length);
  return projects.sort((a, b) => place(a.id) - place(b.id) || a.data.order - b.data.order).map((project, i) => ({
    id: project.id, href: `/projects/${project.id}/`, look: `pj${(i % 3) + 1}`,
    ...project.data, code: project.data.page?.code ?? project.data.link, details: details[project.id] as V2Words['projects']['details'][string] | undefined,
  }));
}
export type V2Project = Awaited<ReturnType<typeof v2Projects>>[number];

/* ---- the Shorts: each a page of its own under /episodes/ ---- */
export async function v2Shorts() {
  const { episodes: { pages } } = await v2Words();
  const shorts = (await frontWords())?.videos.shorts ?? [];
  for (const id of Object.keys(pages)) if (!shorts.some((short) => short.youtubeId === id)) throw new Error(`v2.yaml has a page for the Short ${id}, which front.yaml does not list`);
  return shorts.map((short) => {
    const page = pages[short.youtubeId];
    if (!page) throw new Error(`v2.yaml has no page for the Short ${short.youtubeId}`);
    return { ...short, ...page, href: `/episodes/${page.address}/`, watch: `https://www.youtube.com/shorts/${short.youtubeId}`, still: `https://i.ytimg.com/vi/${short.youtubeId}/hqdefault.jpg` };
  });
}

/* ---- the models ---- */
// The ranked models of a job that fit a memory, best first, each at its largest size that fits.
export async function picks(job: string, memory: number, most = 3) {
  const group = (await finderContent()).groups.find(({ id }) => id === job);
  if (!group) throw new Error(`v2.yaml asks for the job ${job}, which models.yaml does not have`);
  return group.models.flatMap((model) => {
    const tag = model.tags.filter(({ gb }) => fits(gb, memory)).reduce<(typeof model.tags)[number] | undefined>((large, one) => (!large || one.gb > large.gb ? one : large), undefined);
    return tag ? [{ ...tag, about: model.about }] : [];
  }).slice(0, most);
}

// The guide's chapters and its verdict on each model, read from its headings, so that a folder
// can point at what the article says about what is in it.
async function guide() {
  const article = (await getCollection('articles')).find(({ data }) => data.finder);
  if (!article) return undefined;
  const { groups } = await finderContent();
  const chapters = new Map<string, { number: number; title: string }>();
  const verdicts: { job: string; number: number; name: string; says: string }[] = [];
  let job = '', number = 0;
  for (const line of (article.body ?? '').split('\n')) {
    const chapter = /^## (\d+)\. (.+?)\s*$/.exec(line), verdict = /^### \d+\. (.+?) — (.+?)\s*$/.exec(line);
    if (/^## /.test(line)) job = '';
    if (chapter && groups[Number(chapter[1]) - 1]) {
      number = Number(chapter[1]); job = groups[number - 1].id;
      chapters.set(job, { number, title: chapter[2] });
    } else if (verdict && job) verdicts.push({ job, number, name: verdict[1], says: verdict[2] });
  }
  return { href: `/writing/${article.id}/`, id: article.id, chapters, verdicts };
}

export type Folder = {
  id: string; label: string; use: string; art?: string; mark?: string;
  has: number[]; from?: number; to?: number;
  top?: [about: string, tags: [tag: string, size: string, gb: number, command: string][]][];
  reads: [meta: string, title: string, href: string][];
};

// The models page: the same models filed four ways. Everything a folder needs is worked out here,
// so the script (v2-models.js) only filters and draws.
export async function cabinetContent() {
  const { models: words } = await v2Words();
  const { models, jobs, checked } = await catalogueContent();
  const { groups } = await finderContent();
  const articles = await v2Articles(), book = await guide(), inside = words.folder;
  const chapter = (job: string): Folder['reads'] => {
    const found = book?.chapters.get(job);
    return book && found ? [[fill(inside.chapter, { number: found.number }), found.title, `${book.href}#job-${job}`]] : [];
  };
  const article = (id: string | undefined): Folder['reads'] => {
    if (!id) return [];
    const found = articles.find((one) => one.id === id);
    if (!found) throw new Error(`v2.yaml's folders feature the article ${id}, which src/content/articles/ does not have`);
    return [[fill(inside.read, { minutes: found.minutes }), found.short, found.href]];
  };
  const which = (test: (model: (typeof models)[number]) => boolean): number[] => models.flatMap((model, i) => (test(model) ? [i] : []));

  const byJob: Folder[] = jobs.map(({ id, label, use }) => {
    const group = groups.find((one) => one.id === id);
    return {
      id, label, use, art: icon(id) ?? icon('chat'), has: which((model) => model.jobs.some((job) => job.id === id)),
      top: group?.models.map((model) => [model.about.replace(/([^.!?])$/, '$1.'), model.tags.map(({ tag, size, gb, command }) => [tag, size, gb, command])]),
      reads: [...chapter(id === 'maths' ? 'reasoning' : id), ...article(words.reads.job[id])],
    };
  });

  const families = new Map<string, typeof models>();
  for (const model of models) families.set(model.family, [...(families.get(model.family) ?? []), model]);
  const pulled = (family: string) => families.get(family)!.reduce((sum, model) => sum + model.downloads, 0);
  const large = (family: string) => families.get(family)!.length > 2 && family !== 'Dolphin';
  const says = (family: string): Folder['reads'] => {
    const about = book?.verdicts.filter(({ name }) => families.get(family)!.some((model) => name.split(/[ :]/)[0] === model.name)).slice(0, 3) ?? [];
    return about.length ? about.map(({ job, number, name, says: line }) => [fill(inside.chapter, { number }), `${name.split(/ \/| ladder| family/)[0]}: ${line}`, `${book!.href}#job-${job}`]) : article(book?.id);
  };
  const byFamily: Folder[] = [...families.keys()].filter(large).sort((a, b) => pulled(b) - pulled(a)).map((family) => ({
    id: family, label: family === 'Wizardlm' ? 'WizardLM' : family, mark: family.replace(/[^A-Z]/g, '').slice(0, 2) || family[0],
    use: fill(inside.andMore, { names: [...families.get(family)!].sort((a, b) => b.downloads - a.downloads).slice(0, 2).map(({ name }) => name).join(', ') }),
    has: which((model) => model.family === family), reads: says(family),
  }));
  for (const [from, to] of [['A', 'F'], ['G', 'O'], ['P', 'Z']]) {
    const has = which(({ family }) => !large(family) && family[0].toUpperCase() >= from && family[0].toUpperCase() <= to);
    if (has.length) byFamily.push({ id: `rest${from}`, label: fill(inside.rest, { from, to }), use: inside.restUse, mark: `${from}–${to}`, has, reads: article(book?.id) });
  }
  if (models.some(({ family }) => !byFamily.some(({ has }) => has.some((i) => models[i].family === family)))) throw new Error('a family of models is in no folder');

  const bySize: Folder[] = words.sizes.map(({ from, to, label, use, mark }, i) => ({
    id: `s${from}`, label, use, mark, from, to, has: which((model) => model.tags.some(({ gb }) => gb >= from && gb < to)),
    reads: [...words.reads.size.flatMap(article), ...(i ? [] : article(words.reads.sizeSmall))],
  }));
  const bySkill: Folder[] = words.skills.map(({ id, label, use, job }) => ({
    id, label, use, art: icon(id), has: which((model) => (model.can as string[]).includes(id)), reads: chapter(job),
  }));

  const label = new Map(jobs.map((job) => [job.id, job.label]));
  return {
    count: models.length, checked,
    names: models.map(({ name }) => name),
    // Sent with the page, so kept small: a name, its family, what it does as words to search and
    // to show, its downloads, and its sizes as [tag, size, GB, thousands of tokens, command].
    data: {
      words: { ...inside, memory: words.memory, sort: words.sort },
      models: models.map((model) => [
        model.name, model.family, [words.makers[model.family] ?? '', ...model.jobs.flatMap(({ id }) => [id, label.get(id)!])].join(' '),
        model.can.map((can) => words.skills.find(({ id }) => id === can)?.word ?? can).join(', '), model.pulls, model.downloads,
        model.tags.map(({ tag, size, gb, k, command }) => [tag, size, gb, k, command.startsWith('ollama pull') ? 1 : 0]),
      ]),
      makers: words.makers,
      cabinets: { job: { ...words.cabinets.job, folders: byJob }, family: { ...words.cabinets.family, folders: byFamily }, size: { ...words.cabinets.size, folders: bySize }, skill: { ...words.cabinets.skill, folders: bySkill } },
    },
  };
}
export type Cabinet = Awaited<ReturnType<typeof cabinetContent>>;

// The size study in short: for each memory, the biggest model that fits against the best one that
// fits. Its rule is study.ts's: about 0.55 GB for a billion parameters, within 80% of the memory.
export async function sizeContent() {
  const { models: { memory, size: words } } = await v2Words();
  type Row = [name: string, size: number, score: number, type: number, available: number];
  const rows = study.models as Row[];
  const short = (name: string) => name.split('/').pop()!;
  return {
    count: rows.length.toLocaleString('en'),
    memories: memory.sizes.map((gb) => {
      const there = rows.filter((row) => row[4] && row[1] * 0.55 <= gb * 0.8);
      const best = [...there].sort((a, b) => b[2] - a[2] || a[1] - b[1])[0];
      const biggest = there.reduce((most, row) => (row[1] > most[1] || (row[1] === most[1] && row[2] > most[2]) ? row : most));
      const bar = (label: string, [name, size, score]: Row) => ({ label, name: short(name), params: fill(words.params, { size: Math.round(size) }), score: score.toFixed(1) });
      return {
        gb, bars: [bar(words.biggest, biggest), bar(words.best, best)],
        beat: fill(words.beat, { count: there.filter((row) => row[1] < biggest[1] && row[2] > biggest[2]).length.toLocaleString('en'), total: there.length.toLocaleString('en') }),
      };
    }),
  };
}

/* ---- a year on GitHub ---- */
export const gitYear = () => contributions && { levels: [...contributions.levels], from: day(contributions.from) };

/* ---- an article's own page ---- */
export async function v2Article(article: CollectionEntry<'articles'>, html: string) {
  const { article: words } = await v2Words();
  const all = await v2Articles(), at = all.findIndex(({ id }) => id === article.id), own = all[at];
  const sections = [...html.matchAll(new RegExp(`<(${html.includes('<h2 id=') ? 'h2' : 'h3'}) id="([^"]+)">(.+?)</\\1>`, 'g'))].map(([, , id, title]) => ({ id, title: title.replace(/<[^>]+>/g, '') }));
  return { ...own, by: fill(words.by, { date: day(article.data.published), minutes: own.minutes }), updated: article.data.updated && fill(words.updated, { date: day(article.data.updated) }), sections, all, next: all[(at + 1) % all.length] };
}
