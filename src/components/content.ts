// What every content and data file must hold. The build checks each video, transcript, article,
// project and planned episode against these fields (src/content.config.ts), the two data files
// as they are read here, and the links between files (checks.ts); any file that fails stops the
// build, and the live site stays on its last good version.
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';

// Where the content and data live: src/ for the site. Tests point CONTENT_ROOT at a folder of
// their own, relative to the project and laid out as src/ is: content/ and data/.
const root = (process.env.CONTENT_ROOT || 'src').replaceAll('\\', '/').replace(/\/+$/, '');
if (path.isAbsolute(root) || root.split('/').includes('..')) {
  throw new Error(`CONTENT_ROOT must be a folder inside the project, written relative to it: ${root}`);
}
export const ROOT = root;

// A page address, and so every file name and id: lowercase words and numbers joined by hyphens.
export const ADDRESS = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// A slate number, as the design writes them: ST-002.
export const SLATE = /^ST-\d{3}$/;
// A time in a video: 13:45, or 1:02:03.
const TIME = /^(?:\d+:)?[0-5]?\d:[0-5]\d$/;

export const seconds = (time: string): number => time.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);

// The same length as schema.org writes one, for a video's structured data (step 12): "13:45" is
// PT13M45S, "1:02:03" is PT1H2M3S.
export function isoDuration(time: string): string {
  const total = seconds(time);
  const parts: [number, string][] = [[Math.floor(total / 3600), 'H'], [Math.floor(total / 60) % 60, 'M'], [total % 60, 'S']];
  const said = parts.filter(([n]) => n > 0).map(([n, unit]) => `${n}${unit}`).join('');
  return `PT${said || '0S'}`;
}

// The file name of a video, article, project or transcript is its page address.
export function addressOf(name: string, extension: string, file: string): string {
  const id = name.slice(0, -extension.length);
  if (!name.endsWith(extension) || !ADDRESS.test(id)) {
    throw new Error(`${file}: the file name is the page address, so it is lowercase words joined by hyphens, ending ${extension}`);
  }
  return id;
}

function parsed<T>(schema: z.ZodType<T>, value: unknown, file: string): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(`${file} is not as the build expects:\n${z.prettifyError(result.error)}`);
  return result.data;
}

function readJson(name: string): unknown {
  const file = `${ROOT}/data/${name}`;
  try {
    return JSON.parse(fs.readFileSync(path.resolve(ROOT, 'data', name), 'utf8'));
  } catch (error) {
    throw new Error(`${file} could not be read: ${(error as Error).message}`);
  }
}

// A field missing, or left blank (YAML reads `title:` as nothing), is "Required".
const required = (otherwise?: string) => ({ error: (issue: { input?: unknown }) => (issue.input == null ? 'Required' : otherwise) });
const text = z.string(required()).trim().min(1, 'Required');
const unique = (ids: string[], what: string, ctx: z.RefinementCtx) => {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) ctx.addIssue({ code: 'custom', message: `${what} "${id}" is listed twice` });
    seen.add(id);
  }
};

// The shelves: the tracks (one with modes) and the topics, in the order the pages show them.
const Named = z.strictObject({ id: z.string().regex(ADDRESS), label: text });
const Taxonomy = z.strictObject({
  tracks: z.array(Named.extend({ modes: z.array(Named).min(1).optional() })).min(1),
  topics: z.array(Named).min(1),
}).superRefine((taxonomy, ctx) => {
  unique(taxonomy.tracks.map((track) => track.id), 'Track', ctx);
  unique(taxonomy.tracks.flatMap((track) => (track.modes ?? []).map((mode) => mode.id)), 'Mode', ctx);
  unique(taxonomy.topics.map((topic) => topic.id), 'Topic', ctx);
});
export const taxonomy = parsed(Taxonomy, readJson('taxonomy.json'), `${ROOT}/data/taxonomy.json`);

// The site's name, its author, its tagline, the addresses it links to, and what the page-turn
// loader says while a slow turn fetches the next page (step 16).
const web = z.url({ protocol: /^https$/ });
const Site = z.strictObject({
  name: text,
  author: text,
  tagline: text,
  turning: text,
  links: z.strictObject({ youtube: web, linkedin: web, github: web, githubPersonal: web }),
});
export const site = parsed(Site, readJson('site.json'), `${ROOT}/data/site.json`);

// Addresses of episodes and articles you have taken down (step 16), src/data/removed.json. Each
// draws the crossed-out page instead of the torn-out one. No file means nothing is removed.
const Removed = z.strictObject({
  removed: z.array(z.string().regex(/^\/(episodes|writing)\/[a-z0-9-]+\/$/, 'an address such as /episodes/a-title/')),
});
export const removed = fs.existsSync(path.join(ROOT, 'data', 'removed.json'))
  ? parsed(Removed, readJson('removed.json'), `${ROOT}/data/removed.json`).removed : [];

// Fields every file shares. A field left blank (`mode:`) reads as not given.
const blank = <T extends z.ZodType>(schema: T) => schema.nullish().transform((value) => value ?? undefined);
const list = <T extends z.ZodType>(schema: T) => z.array(schema).nullish().transform((value) => value ?? []);
const flag = z.boolean().nullish().transform((value) => value ?? false);
// A date as YAML writes it, 2026-11-02, whether or not it is in quotes.
const day = z.union([z.date(), z.iso.date().transform((value) => new Date(value))], required('a date like 2026-11-02'));
const time = z.string(required()).regex(TIME, 'a time like "13:45" or "1:02:03", in quotes');
// One of a list: "Required" when missing, the list when wrong.
const oneOf = <const T extends readonly [string, ...string[]]>(values: T) => z.enum(values, required(`one of ${values.join(', ')}`));
const ids = (items: { id: string }[]) => items.map((item) => item.id) as [string, ...string[]];
const track = oneOf(ids(taxonomy.tracks));
const topic = oneOf(ids(taxonomy.topics));
const mode = oneOf(ids(taxonomy.tracks.flatMap((entry) => entry.modes ?? [])));

// A track with modes needs one of its own modes; the others take none.
function shelfRules(item: { track: string; mode?: string }, ctx: z.RefinementCtx): void {
  const modes = taxonomy.tracks.find((entry) => entry.id === item.track)?.modes;
  if (modes && !item.mode) {
    ctx.addIssue({ code: 'custom', path: ['mode'], message: `the ${item.track} track needs a mode: ${modes.map((entry) => entry.id).join(', ')}` });
  } else if (modes && item.mode && !modes.some((entry) => entry.id === item.mode)) {
    ctx.addIssue({ code: 'custom', path: ['mode'], message: `the ${item.track} track's modes are ${modes.map((entry) => entry.id).join(', ')}` });
  } else if (!modes && item.mode) {
    ctx.addIssue({ code: 'custom', path: ['mode'], message: `only a track with modes takes one; leave it blank for ${item.track}` });
  }
}

// A chip, as the design draws them: plain, or with the look `open` (an outline) or `solid`
// (filled). Written as its words alone for a plain chip.
export const LOOKS = ['plain', 'open', 'solid'] as const;
const look = oneOf(LOOKS);
const chip = z.union([text, z.strictObject({ text, look })], required()).transform((value) => (typeof value === 'string' ? { text: value, look: 'plain' as const } : value));

// What the home page's cabinet shows of a file in place of its own summary and chips, each only
// when given (your decision, step 5).
const cabinet = blank(z.strictObject({ summary: blank(text), tags: blank(z.array(chip).min(1, 'Required')) }));
// A project's cabinet: fields may also give its place among the cabinet's sheets, since the
// design's cabinet and projects page list the same projects in different orders (step 10).
const projectCabinet = blank(z.strictObject({ summary: blank(text), tags: blank(z.array(chip).min(1, 'Required')), place: blank(z.number().int().positive()) }));

// A video, src/content/videos/<address>.md, with its notes below the front matter.
export const Video = z.strictObject({
  title: text,
  youtubeId: z.string(required()).regex(/^[A-Za-z0-9_-]{11}$/, 'the 11 characters after watch?v= in the YouTube link'),
  slate: blank(z.string().regex(SLATE, 'a slate number like ST-002')),
  published: day,
  track,
  mode: blank(mode),
  course: blank(z.string().regex(ADDRESS, 'lowercase words joined by hyphens, like reinforcement-learning')),
  unit: blank(z.number().int().positive()),
  topic,
  duration: time,
  summary: text,
  pinned: flag,
  hot: flag,
  chapters: list(z.strictObject({ at: time, title: text })),
  sources: list(z.strictObject({ text, url: z.url({ protocol: /^https?$/ }) })),
  linked: list(z.string().regex(/^writing\/[a-z0-9]+(?:-[a-z0-9]+)*$/, 'writing/<the article\'s address>')),
}).superRefine((video, ctx) => {
  shelfRules(video, ctx);
  if (video.track === 'course') {
    if (!video.course) ctx.addIssue({ code: 'custom', path: ['course'], message: 'a course video names its course' });
    if (!video.unit) ctx.addIssue({ code: 'custom', path: ['unit'], message: 'a course video names its unit' });
  } else {
    if (video.course) ctx.addIssue({ code: 'custom', path: ['course'], message: 'only a course video names a course' });
    if (video.unit) ctx.addIssue({ code: 'custom', path: ['unit'], message: 'only a course video names a unit' });
  }
  // Chapters in the order they play, each starting before the video ends.
  let last = -1;
  video.chapters.forEach((chapter, index) => {
    const at = seconds(chapter.at);
    if (at <= last) ctx.addIssue({ code: 'custom', path: ['chapters', index, 'at'], message: 'chapters run in order, each after the one before' });
    if (at >= seconds(video.duration)) ctx.addIssue({ code: 'custom', path: ['chapters', index, 'at'], message: `starts after the video ends at ${video.duration}` });
    last = at;
  });
  unique(video.linked, 'Linked article', ctx);
});

// An article, src/content/articles/<address>.md, with its text below the front matter.
export const Article = z.strictObject({
  title: text,
  published: day,
  updated: blank(day),
  track,
  mode: blank(mode),
  topic,
  summary: text,
  pinned: flag,
  hot: flag,
  video: blank(z.string().regex(/^episodes\/[a-z0-9]+(?:-[a-z0-9]+)*$/, 'episodes/<the video\'s address>')),
  // Step 21: the address of the article's copy on Medium, imported from its page here.
  medium: blank(web),
  // Step 24: a shorter title for search results, when the page's own is too long for one, and
  // whether the page carries the model finder (src/data/models.yaml).
  searchTitle: blank(text),
  finder: flag,
  cabinet,
}).superRefine((article, ctx) => {
  shelfRules(article, ctx);
  if (article.updated && article.updated < article.published) {
    ctx.addIssue({ code: 'custom', path: ['updated'], message: 'an article is updated after it is published' });
  }
});

// A project's own page (step 19), when its file gives one: the hero's lede, version and chips, a
// download for each system (the first file is the button, the rest small links), the reasons to
// want it, what it needs, and the steps to download, install and run it, each with a command or
// an address to copy when it has one.
const step = z.strictObject({ text, run: blank(text) });
const steps = z.array(step, required()).min(1, 'Required');
const need = z.strictObject({ label: text, text });
const projectPage = blank(z.strictObject({
  lede: text,
  version: z.string(required('a version in digits and dots, like 2.1.0')).regex(/^\d+(\.\d+)*$/, 'a version in digits and dots, like 2.1.0'),
  chips: list(text),
  code: web,
  downloads: z.array(z.strictObject({
    system: text,
    note: text,
    files: z.array(z.strictObject({ label: text, href: web }), required()).min(1, 'Required'),
  }), required()).min(1, 'Required'),
  // A short clip of the project at work (step 30). Until its video is given, the page keeps its
  // place with the words for one on its way.
  demo: blank(z.strictObject({
    text,
    youtubeId: blank(z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'the 11 characters after watch?v= or shorts/ in the YouTube link')),
    tall: flag,
  })),
  why: z.array(z.strictObject({ label: text, title: text, text }), required()).min(1, 'Required'),
  needs: z.array(need, required()).min(1, 'Required'),
  steps: z.strictObject({ download: steps, install: steps, run: steps }),
}));

// A project, src/content/projects/<address>.md, as the design's project files show one.
export const Project = z.strictObject({
  title: text,
  kind: text,
  group: text,
  summary: text,
  tags: list(text),
  inProgress: flag,
  order: z.number(required()).int(),
  cabinet: projectCabinet,
  // Where its code is, for a project with no page of its own (step 33).
  link: blank(web),
  page: projectPage,
});

// A planned episode in src/data/upcoming.yaml, listed under its slate number.
export const STAGES = ['planned', 'scripted', 'recording', 'cutting'] as const;
export const Upcoming = z.strictObject({
  title: text,
  track,
  stage: oneOf(STAGES),
  runtime: blank(time),
});

// The home page's words, src/data/home.yaml, all under its one key, home:. A value written once
// is the same in both editions; one written as desktop: and pocket: differs between them. A list
// of lines is set with a line break between each. The words on controls, and the words the
// design's scripts write themselves (Episode 001, Page 1 of 4, Open), stay in the page's markup.
const both = <T extends z.ZodType>(schema: T) => z.union([
  z.strictObject({ desktop: schema, pocket: schema }),
  schema.transform((value) => ({ desktop: value, pocket: value })),
], required('one value, or a desktop: and a pocket: value'));
const lines = z.array(text, required()).min(1, 'Required');
const counted = text.refine((value) => value.includes('{count}'), 'says {count} where the number goes');
const heading = { eyebrow: both(text), title: text };

// One track card: its front, then its back. The card's title is the track's label in
// src/data/taxonomy.json, and the look of its chip is also the look of the track's chip on
// the cover.
const Card = z.strictObject({
  number: text,
  about: text,
  chip: text,
  look,
  backNumber: both(text),
  outcomes: lines,
  needs: text,
});

export const Home = z.strictObject({
  cover: z.strictObject({
    eyebrow: both(text),
    title: lines,
    lede: both(text),
    syllabus: text,
    episodes: text,
    byHand: text,
    echo: text,
    // Step 15: the newest published episode under Echo, as an archive's card.
    latest: z.strictObject({ label: text, watch: text }),
  }),
  premise: z.strictObject({
    ...heading,
    intro: both(text),
    pad: z.strictObject({ intro: text, pages: z.array(z.strictObject({ title: text, text: both(text) }), required()).min(1, 'Required') }),
    spec: z.array(z.strictObject({ label: text, text }), required()).min(1, 'Required'),
    note: lines,
    scrap: z.strictObject({ title: text, lines: z.array(z.strictObject({ label: text, value: text }), required()).min(1, 'Required') }),
    aside: lines,
    noteHint: text,
  }),
  tracks: z.strictObject({
    ...heading,
    lede: both(text),
    back: text,
    cards: z.record(z.enum(ids(taxonomy.tracks)), Card, required()),
  }),
  byHand: z.strictObject({ ...heading, lede: both(text), hint: both(text) }),
  cabinet: z.strictObject({
    ...heading,
    lede: both(text),
    inside: counted,
    articles: z.strictObject({ tab: text, label: text, all: text }),
    projects: z.strictObject({ tab: text, label: text, all: both(counted), inProgress: text }),
  }),
});

// The episodes pages' words, src/data/episodes.yaml, all under its one key, episodes:: the
// episodes page's four leaves (the stations, the production board, pinned, latest and hot, and
// the full archive), then every video's own page. A value written once is the same in both
// editions; one written as desktop: and pocket: differs between them. The numbers, titles and
// labels come from the content files and taxonomy.json; the words on the design's controls
// (All, Queue it, the table's column heads) stay in the pages' markup.
const station = z.strictObject({ label: text, text });
const withSlate = (what: string) => text.refine((value) => value.includes('{slate}'), `says {slate} where ${what} goes`);
export const Episodes = z.strictObject({
  stations: z.strictObject({
    eyebrow: text,
    title: text,
    lede: text,
    stages: z.strictObject({ ...Object.fromEntries(STAGES.map((s) => [s, station])) as Record<(typeof STAGES)[number], typeof station>, uploaded: station }),
    uploaded: counted,
    board: text,
    open: text,
  }),
  board: z.strictObject({ eyebrow: text, title: text, note: lines, footnote: both(text) }),
  picks: z.strictObject({ eyebrow: text, title: text, pinned: text, latest: text, hot: text, watch: text }),
  archive: z.strictObject({
    eyebrow: text,
    title: text,
    empty: text,
    sort: z.strictObject({ label: text, az: text, topic: text, newest: text, oldest: text }),
  }),
  video: z.strictObject({
    back: text,
    eyebrow: withSlate('the slate number').refine((value) => value.includes('{track}') && value.includes('{duration}'), 'says {track} and {duration} where they go'),
    status: text,
    caption: text,
    chapters: text,
    fallback: z.strictObject({ caption: text, button: text }),
    tap: z.strictObject({ text, link: text }),
    notes: z.strictObject({ eyebrow: withSlate('the slate number'), title: text, written: text }),
    transcript: z.strictObject({ eyebrow: text, open: text }),
    sources: text,
    linked: text,
  }),
});

// The writing pages' words, src/data/writing.yaml, all under its one key, writing:: the writing
// page's shelf, then every article's own page. The topics, tracks and reading times come from
// the content files and taxonomy.json.
const says = (...names: string[]) => text.refine((value) => names.every((name) => value.includes(`{${name}}`)), `says ${names.map((name) => `{${name}}`).join(' and ')} where they go`);
export const Writing = z.strictObject({
  index: z.strictObject({
    eyebrow: text,
    title: text,
    lede: text,
    empty: text,
    note: text,
    pinned: text,
    latest: text,
    hot: text,
    everything: text,
    read: text,
    minutes: says('minutes'),
    sort: z.strictObject({ label: text, az: text, topic: text, newest: text, oldest: text }),
  }),
  article: z.strictObject({
    back: text,
    eyebrow: says('topic', 'track', 'minutes'),
    published: says('date'),
    updated: says('date'),
    watch: text,
    medium: text,
    licence: z.strictObject({ line: says('year'), label: text, url: z.url({ protocol: /^https$/ }) }),
  }),
});

// The model finder (step 24), src/data/models.yaml, under its one key, models:. Its words, then
// the ranked models by job, best first, each with the tags Ollama offers it under, then the whole
// library, ranked or not (step 34). Each group's id is also the key of its place among the jobs.
const SIZE = /^\d+(?:\.\d+)? (?:MB|GB)$/;
const WINDOW = /^\d+(?:\.\d+)?[KM]?$/;
const modelTag = z.strictObject({
  tag: z.string(required()).regex(/^[a-z0-9.-]+(?::[a-zA-Z0-9._-]+)?$/, 'a tag as Ollama writes it, like qwen3.8:27b'),
  size: z.string(required()).regex(SIZE, 'a download size like 18 GB or 639 MB'),
  window: z.string(required()).regex(WINDOW, 'a context window like 256K, 1M or 512'),
  score: blank(z.number().positive()),
});
// What a model can do, as Ollama badges it.
const ABILITIES = ['tools', 'vision', 'thinking', 'audio', 'embedding', 'decision'] as const;
export const Models = z.strictObject({
  checked: day, snapshot: day,
  eyebrow: text, title: text, lede: text, hint: text,
  memory: z.strictObject({ label: text, any: text, sizes: z.array(z.number().positive()).min(1) }),
  job: z.strictObject({ label: text, all: text }),
  sort: z.strictObject({ label: text, place: text, size: text, window: text, score: text }),
  find: z.strictObject({ label: text, placeholder: text }),
  count: says('shown', 'total'), counted: says('shown', 'total', 'memory'),
  none: text, more: text, fits: text, tight: text, key: text,
  window: says('window'), score: says('score'), copied: says('command'), uncopied: says('command'),
  chapter: text, source: says('date'), jobs: text, open: text,
  // The models catalogue's own words (step 26).
  catalogue: z.strictObject({
    eyebrow: text, title: text, lede: says('count', 'families'), category: text, all: text, name: text,
    count: says('shown', 'total'), counted: says('shown', 'total', 'memory'),
    none: text, rank: says('place', 'job'), unranked: text, guide: text, source: says('date', 'checked'),
    // Step 34: families, abilities, and models side by side.
    jobs: z.array(Named.extend({ use: text })), family: z.strictObject({ label: text, all: text, of: says('family') }),
    can: z.strictObject({ label: text, ...(Object.fromEntries(ABILITIES.map((id) => [id, text])) as Record<(typeof ABILITIES)[number], typeof text>) }),
    pulls: text, clear: text, range: text, machine: z.strictObject({ label: text, pc: text, mac: text }),
    // Step 36: the page's sections. use:, on a job, is the line on its card.
    ways: z.strictObject({ find: text, label: text, shelf: text, board: text, list: text, top: text, back: text }),
    start: z.strictObject({ laptop: text, study: text, guide: text, open: text }),
    // Step 43: the great days of AI. A day leads to a section, or opens the list at a job.
    moments: z.strictObject({
      way: text, eyebrow: text, title: text, lede: text,
      big: z.strictObject({ picture: text, when: text, title: text, alt: text, text: z.array(text).min(1), said: text }),
      days: z.array(z.strictObject({ door: z.enum(['greece', 'egypt', 'india']), picture: text, when: text, title: text, alt: text, text, go: text, to: z.enum(['#jobs', '#list']), job: text.optional() })).min(1),
    }).optional(),
    shelf: z.strictObject({ title: text, lede: text, count: says('count'), flip: text, back: text, best: text, most: text, first: text, popular: text, all: says('count') }),
    list: z.strictObject({ title: text, more: text, job: text, drop: says('name') }),
    compare: z.strictObject({
      pick: text, name: says('name'), title: text, lede: text, add: text, slot: text, missing: text, hint: text, one: says('names'), some: says('names'), full: text, see: text, drop: text, remove: text,
      share: text, linked: text, unlinked: says('command'), need: says('need'), none: text,
      lines: z.strictObject({ size: text, download: text, need: text, window: text, score: text, jobs: text, can: text, pulls: text, about: text, command: text }),
      best: z.strictObject({ need: text, window: text, score: text }),
    }),
  }),
  // The laptop check (step 29), /laptop/ and one page for each of its sizes.
  laptop: z.strictObject({
    sizes: z.array(z.number().int().positive()).min(1),
    eyebrow: text, title: text, lede: text, field: text, placeholder: text, check: text, rounded: text, pick: text,
    size: says('memory', 'count'),
    result: z.strictObject({
      name: says('memory', 'count'), title: says('memory', 'count'), lede: says('memory', 'total'), tight: says('tight'),
      best: text, share: text, shared: text, unshared: says('link'), again: text, all: text,
    }),
    link: text,
  }),
  others: z.strictObject({ open: says('count'), lede: text, pulls: says('pulls') }),
  groups: z.array(Named.extend({
    use: text,
    models: z.array(z.strictObject({ names: z.array(text).min(1), about: text, tags: z.array(modelTag).min(1) })).min(1),
  })).min(1),
  library: z.array(z.strictObject({
    name: text, family: text, in: z.array(text).min(1),
    can: z.string().refine((can) => !can || can.split(', ').every((id) => (ABILITIES as readonly string[]).includes(id)), `abilities among ${ABILITIES.join(', ')}`),
    pulls: z.string(required()).regex(/^[\d.,]+[KMB]?$/, 'a download count like 38.4M'),
    // Where one tag is another download on a Mac than on a PC, mac: is the Mac's.
    tags: z.array(modelTag.extend({ mac: blank(modelTag.shape.size) })).min(1),
  })),
}).superRefine((models, ctx) => {
  unique(models.groups.map((group) => group.id), 'Job', ctx);
  unique(models.library.map((model) => model.name), 'Model', ctx);
  const jobs = new Set([...models.groups, ...models.catalogue.jobs].map((group) => group.id));
  models.library.forEach((model, i) => model.in.filter((id) => !jobs.has(id)).forEach((id) => ctx.addIssue({ code: 'custom', path: ['library', i, 'in'], message: `${model.name} is listed under ${id}, which is not a job` })));
  const known = new Set(models.library.map((model) => model.name));
  models.groups.forEach((group, i) => group.models.forEach((model, j) => model.names.filter((name) => !known.has(name)).forEach((name) => ctx.addIssue({ code: 'custom', path: ['groups', i, 'models', j], message: `${name} is ranked but not in the library` }))));
});

// The projects page's words, src/data/projects.yaml, under its one key, projects:. The lede has
// one line for several projects, one for a single project and one for none; {count} is the
// number in words, capitalised ("Eleven"). The groups, kinds, titles and tags come from the
// project files; the GitHub link is the personal one in site.json.
export const ProjectsWords = z.strictObject({
  eyebrow: text,
  title: text,
  lede: z.strictObject({ some: says('count'), one: text, none: text }),
  group: says('group', 'count'),
  inProgress: text,
  empty: text,
  github: text,
  open: text,
  // Every project's own page (step 19).
  page: z.strictObject({
    back: text,
    version: says('version'),
    demo: z.strictObject({ eyebrow: text, title: text, waiting: text, caption: text, fallback: text, button: text, tap: text }),
    why: z.strictObject({ eyebrow: text, title: text }),
    setup: z.strictObject({ eyebrow: text, title: text }),
    needs: text,
    step: says('number'),
    steps: z.strictObject({ download: text, install: text, run: text }),
    code: text,
  }),
});

// The size study's words, src/data/study.yaml (step 31). Its models are in study.json beside it.
export const StudyWords = z.strictObject({
  name: text, eyebrow: text, title: text, lede: says('count'),
  memory: z.strictObject({ label: text, any: text, sizes: z.array(z.number().positive()).min(1), start: z.number().positive() }),
  type: z.strictObject({ label: text, all: text }),
  find: z.strictObject({ label: text, placeholder: text }),
  hint: text, chart: says('count'), across: text, up: text, line: text,
  shown: says('shown', 'total'), dot: says('name', 'size', 'score'), gone: text,
  biggest: text, best: text, size: text, score: text, gap: says('gap'), same: text, none: text,
  table: z.strictObject({ title: text, model: text, size: text, score: text, kind: text }),
  facts: z.strictObject({
    eyebrow: text, title: text, rows: z.array(z.strictObject({ label: text, text })).min(1),
    laptop: text, code: text, href: web, data: text, dataHref: web,
  }),
}).refine((study) => study.memory.sizes.includes(study.memory.start), 'memory: starts at one of its own sizes');

// The home page's words, src/data/front.yaml, under its one key, front: (step 33).
// The year of GitHub contributions the home page shows (step 39), src/data/contributions.json, as
// contributions.mjs writes it: the first day, a Sunday, then a shade (0 to 4) and a count for each
// day. A site without the home page's words, as the design samples are, has no such file.
const Contributions = z.strictObject({
  from: day.refine((date) => date.getUTCDay() === 0, 'starts on a Sunday, as each column does'),
  levels: z.string().regex(/^[0-4]+$/, 'a shade from 0 to 4 for each day'),
  counts: z.array(z.int().nonnegative()).min(1),
}).refine(({ levels, counts }) => levels.length === counts.length, 'has a shade and a count for each day');
export const contributions = fs.existsSync(path.join(ROOT, 'data', 'contributions.json'))
  ? parsed(Contributions, readJson('contributions.json'), `${ROOT}/data/contributions.json`) : undefined;

const frontLink = z.strictObject({ label: text, href: web });
export const Front = z.strictObject({
  name: text,
  cover: z.strictObject({
    lede: text, now: z.strictObject({ label: text, text }),
    // The engraving over the words (step 42): what it shows, and the line under it.
    picture: z.strictObject({ alt: text, caption: text }),
    pills: z.strictObject({ projects: text, models: text, writing: text, videos: text, ideas: text, about: text, resume: text }),
  }),
  // Step 45: the long walk, one stop for each of the ten drawings.
  walk: z.strictObject({ eyebrow: text, title: text, lede: text, echo: text, stops: z.array(z.strictObject({ when: text, title: text, alt: text, text })).length(10) }).optional(),
  projects: z.strictObject({
    eyebrow: text, title: text, all: text,
    github: z.strictObject({ eyebrow: text, total: says('count'), until: says('date'), day: says('date'), days: says('count', 'date'), less: text, more: text, link: text }),
  }),
  models: z.strictObject({
    eyebrow: text, title: text, lede: text, memory: z.array(z.number().positive()).min(1), jobs: z.array(text).min(1),
    context: says('window'), find: text, all: says('count'),
  }),
  writing: z.strictObject({ eyebrow: text, title: text, articles: text, minutes: says('minutes'), read: text, all: text }),
  videos: z.strictObject({
    title: text, all: text, fallback: text, button: text, tap: text,
    shorts: z.array(z.strictObject({ youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'the 11 characters after shorts/ in the YouTube link'), title: text, duration: time })).min(1),
  }),
  ideas: z.strictObject({ entry: text }),
  about: z.strictObject({
    eyebrow: text, title: text, lede: text, more: text, copy: text, copied: says('command'), uncopied: says('command'),
    emails: z.array(z.strictObject({ label: text, address: z.email() })).min(1), links: z.array(frontLink).min(1),
    // Step 39: the resume, a PDF in public/, and the picture of its page in public/images/.
    resume: z.strictObject({ head: text, file: z.string().regex(/^[a-z0-9-]+\.pdf$/, 'a PDF in public/'), picture: z.string().regex(/^[a-z0-9-]+\.png$/, 'a PNG in public/images/'), alt: text, open: text, download: text, size: says('size') }),
  }),
});

// Pudge's words, src/data/pudge.yaml, under its one key, pudge: (step 40): what it says, what it
// says with each of its moves, and the words it listens for. A job it hears is one of models.yaml's.
const MOVES = ['hop', 'nod', 'shake', 'spin', 'wink', 'squint', 'laugh', 'sneeze', 'wiggle', 'stretch', 'cold', 'hot', 'sad', 'shy', 'doze', 'sleeping'] as const;
const eachMove = z.strictObject(Object.fromEntries(MOVES.map((move) => [move, text])) as Record<(typeof MOVES)[number], typeof text>);
const heard = z.array(text, required()).min(1, 'Required');
export const PudgeWords = z.strictObject({
  name: text, open: text, squish: text, close: text, hide: text,
  field: z.strictObject({ label: text, placeholder: text, send: text }),
  game: text, moves: text, greeting: text, suggestions: lines,
  answers: z.strictObject({
    help: text, honest: text, thanks: text,
    memory: text, memoryAsk: says('memory'), memoryAskJob: says('memory', 'job'),
    picks: says('job', 'memory'), picksAll: says('memory'), noPicks: says('job', 'memory'), pick: says('tag', 'size'), pickJob: says('job', 'tag', 'size'),
    rule: text, allFor: says('memory'), browse: text,
    model: says('model', 'count', 'smallest', 'largest'), modelOne: says('model', 'smallest'), modelTap: text,
    fits: says('tag', 'size', 'need', 'memory'), big: says('tag', 'size', 'need', 'memory'),
    projects: text, version: says('version'), projectPage: text, download: says('system'), code: text,
    new: text, found: says('words'), aboutPage: text, resume: text, resumeOpen: text, contact: text,
    videos: text, videosPage: text, videosAll: text, sections: text, unnamed: says('title'),
    going: says('page'), here: text, dark: text, light: text,
    unknown: text, search: text, copyEmail: text, copied: says('text'), uncopied: says('text'), broken: text, pickMove: text, noMoves: text,
  }),
  play: z.strictObject({ ask: says('memory', 'tag'), fits: text, big: text, right: text, wrong: text, score: says('right', 'played'), again: text }),
  lines: z.strictObject({ awake: text, asleep: text, squish: text, thrown: text, moves: eachMove }),
  names: eachMove,
  hears: z.strictObject({
    hello: heard, thanks: heard, help: heard, honest: heard, game: heard, moves: heard, dark: heard, light: heard, computer: heard, model: heard,
    projects: heard, new: heard, resume: heard, contact: heard, about: heard, videos: heard, page: heard, go: heard,
    jobs: z.record(z.string(), heard),
  }),
  skips: heard,
  places: z.array(z.strictObject({ to: z.enum(['home', 'projects', 'models', 'writing', 'episodes', 'about', 'subscribe', 'search']), label: text, words: heard })).min(1),
});

// The ideas board (step 33): its words, src/data/ideas.yaml, and an idea clipped to it,
// src/content/ideas/<address>.md, short enough for a small note.
export const IdeasWords = z.strictObject({
  eyebrow: text, title: text, lede: text, open: says('title'),
  page: z.strictObject({ eyebrow: says('date'), back: text }),
});
export const Idea = z.strictObject({
  title: text.max(40, 'at most 40 characters, to fit its note'),
  note: text.max(90, 'at most 90 characters, to fit its note'),
  clipped: day,
});

// The about page's words, src/data/about.yaml, under its one key, about:. The colophon draws the
// design itself (its colours, fonts, keys and grid) and stays in the page's markup.
const row = z.strictObject({ label: text, text });
export const AboutWords = z.strictObject({
  eyebrow: text,
  title: text,
  lede: text,
  paragraphs: lines,
  card: z.strictObject({ head: text, rows: z.array(row, required()).min(1, 'Required') }),
  // Step 20: what you have done so far, and the links to connect, each a leaf of its own when
  // given. The design draws neither, so the design samples leave them out.
  record: blank(z.strictObject({ eyebrow: text, title: text, rows: z.array(row, required()).min(1, 'Required') })),
  connect: blank(z.strictObject({ eyebrow: text, title: text, linkedin: text, githubPersonal: text, youtube: text, github: text })),
  rules: z.strictObject({ eyebrow: text, title: text, list: lines }),
});

// The subscribe page's words, src/data/subscribe.yaml, under its one key, subscribe:. The slip's
// four links go to the addresses in site.json and the site's RSS feed.
export const SubscribeWords = z.strictObject({
  eyebrow: text,
  title: text,
  lede: both(text),
  coupon: z.strictObject({ eyebrow: text, title: text, tear: both(text), note: text }),
  slip: z.strictObject({
    eyebrow: text,
    title: text,
    text,                             // desktop only
    youtube: text,
    rss: text,
    github: text,
    linkedin: text,
    tapeBack: text,
  }),
  elsewhere: z.strictObject({ eyebrow: text, title: text, youtube: text, github: text, linkedin: text }),
});

// The search page's words and the search box's, src/data/search.yaml, under its one key,
// search:. The box stands on the search page and on the two archives, so its words are here
// rather than in each page's own file (step 11). A line that counts says {count} and {words};
// the lines for one and for none say {words} alone.
const saysWords = (schema: z.ZodType<string>) => schema.refine((value) => value.includes('{words}'), 'says {words} where the searched words go');
const saysCount = (schema: z.ZodType<string>) => schema.refine((value) => value.includes('{count}'), 'says {count} where the number found goes');
export const SearchWords = z.strictObject({
  box: z.strictObject({ label: text, placeholder: text, button: text }),
  page: z.strictObject({
    eyebrow: text,
    title: text,
    lede: text,
    waiting: text,
    working: text,
    some: saysCount(saysWords(text)),
    one: saysWords(text),
    none: saysWords(text),
    empty: text,
    broken: text,
    kinds: z.strictObject({
      episode: z.strictObject({ label: text, go: text }),
      article: z.strictObject({ label: text, go: text }),
    }),
  }),
});

// The torn-out page's words, src/data/missing.yaml, under its one key, missing:.
const Trouble = z.strictObject({ eyebrow: text, title: text, lede: text });
export const MissingWords = z.strictObject({
  eyebrow: text, title: text, lede: text, back: text,
  // The same page for other kinds of trouble (step 16), and the button that retries.
  again: text, offline: Trouble, server: Trouble, removed: Trouble,
});

// How the site is named for search, src/data/findable.yaml, under its one key, findable: (step
// 12). Two patterns join a page's own words to the site's name, and each page that is not an
// episode's or an article's gives the words it is looked for by. A page's description is not
// here: it is the page's own lede, or an item's summary.
export const FindableWords = z.strictObject({
  home: says('name', 'tagline'),
  page: says('title', 'name'),
  titles: z.strictObject({
    episodes: text, writing: text, projects: text, about: text, subscribe: text, search: text, missing: text, models: text,
  }),
});

// A transcript, src/content/transcripts/<address>.vtt: the caption file YouTube Studio gives.
const Cue = z.strictObject({ start: z.number().min(0), end: z.number().min(0), text: z.string() });
export const Transcript = z.strictObject({ cues: z.array(Cue).min(1, 'a transcript holds at least one caption') });

// WebVTT, as far as a transcript needs it: the cues' times and words, in order. Comments, styles
// and regions are skipped; cue settings after the times are ignored.
const STAMP = String.raw`(?:(\d+):)?([0-5]\d):([0-5]\d)\.(\d{3})`;
const TIMING = new RegExp(String.raw`^${STAMP}\s+-->\s+${STAMP}(?:\s.*)?$`);
const stamp = (h: string | undefined, m: string, s: string, ms: string) => Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000;

export function parseVtt(source: string, file: string): z.input<typeof Transcript>['cues'] {
  const lines = source.replace(/^﻿/, '').split(/\r\n|\r|\n/);
  if (!/^WEBVTT(?:[ \t].*)?$/.test(lines[0] ?? '')) throw new Error(`${file}: a caption file starts with the line WEBVTT`);
  const cues: z.input<typeof Transcript>['cues'] = [];
  let i = 1;
  // The header runs to the first blank line.
  while (i < lines.length && lines[i].trim() !== '') i++;
  while (i < lines.length) {
    while (i < lines.length && lines[i].trim() === '') i++;
    if (i >= lines.length) break;
    const start = i;
    const block: string[] = [];
    while (i < lines.length && lines[i].trim() !== '') block.push(lines[i++]);
    if (/^(NOTE|STYLE|REGION)(?:\s|$)/.test(block[0])) continue;
    // An optional cue name, then the times.
    const at = TIMING.test(block[0]) ? 0 : 1;
    const timing = TIMING.exec(block[at] ?? '');
    if (!timing) throw new Error(`${file}, line ${start + 1}: expected the cue's times, like 00:01.000 --> 00:04.000`);
    const from = stamp(timing[1], timing[2], timing[3], timing[4]);
    const to = stamp(timing[5], timing[6], timing[7], timing[8]);
    if (to < from) throw new Error(`${file}, line ${start + at + 1}: the cue ends before it starts`);
    cues.push({ start: from, end: to, text: block.slice(at + 1).join('\n') });
  }
  return cues;
}
