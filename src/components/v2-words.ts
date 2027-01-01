// What src/data/v2.yaml must hold (step 47): the words of version 2's pages. A field missing,
// misspelt or left over stops the build, as it does in every other data file (content.ts).
import { z } from 'astro/zod';

const text = z.string({ error: (issue) => (issue.input == null ? 'Required' : undefined) }).trim().min(1, 'Required');
const says = (...names: string[]) => text.refine((value) => names.every((name) => value.includes(`{${name}}`)), `says ${names.map((name) => `{${name}}`).join(' and ')} where they go`);
const words = <const K extends string>(...keys: K[]) => Object.fromEntries(keys.map((key) => [key, text])) as Record<K, typeof text>;
const all = <const K extends string>(...keys: K[]) => z.strictObject(words(...keys));
const some = <T extends z.ZodType>(item: T) => z.array(item).min(1);
const pair = z.tuple([text, text]);
const link = z.tuple([text, z.string().regex(/^(https:\/\/|\/)/, 'an address starting with / or https://')]);
const name = z.strictObject({ title: text, description: text });
const stop = all('when', 'title', 'text', 'picture');

export const V2 = z.strictObject({
  names: z.strictObject({ home: name, writing: name, projects: name, models: name, episodes: name, about: name, search: name, subscribe: name, study: name }),
  nav: all('home', 'writing', 'projects', 'models', 'episodes', 'about'),
  back: text, skip: text, copied: says('text'), uncopied: says('text'),
  resume: all('title', 'open', 'pdf', 'close', 'alt', 'file'),
  email: z.email(), author: text,
  home: z.strictObject({
    ...words('window', 'welcome', 'lede', 'me', 'portfolio', 'enter'),
    hail: all('title', 'text'),
    book: z.strictObject({
      ...words('label', 'cover', 'coverAlt', 'back', 'next', 'again'), page: says('at', 'of'),
      pages: z.strictObject({
        start: z.strictObject({ ...words('mark', 'plate', 'title', 'text'), asks: some(text) }),
        writing: z.strictObject({ ...words('mark', 'plate', 'title', 'text', 'stories', 'go'), cards: says('count'), minutes: says('count') }),
        projects: all('mark', 'plate', 'title', 'text', 'open', 'go'),
        models: z.strictObject({ ...words('mark', 'plate', 'title', 'text'), go: says('count') }),
        episodes: all('mark', 'plate', 'title', 'text', 'go'),
        about: z.strictObject({ ...words('mark', 'plate', 'title', 'text', 'go'), figures: some(pair) }),
      }),
    }),
    writing: all('title', 'all'),
    models: z.strictObject({ ...words('title', 'all', 'lede', 'copy'), memory: z.number().positive(), jobs: some(text), download: says('size') }),
    projects: z.strictObject({ ...words('title', 'all', 'lede', 'why', 'result'), open: says('name') }),
  }),
  cards: all('turn', 'back'),
  writing: z.strictObject({
    ...words('title', 'lede', 'mine', 'find', 'newest', 'oldest', 'none', 'forward', 'backward'), meta: says('date', 'minutes'),
    shelves: some(text),
    articles: z.record(z.string(), z.strictObject({ shelf: text, picture: text, short: text.optional() })),
    cave: z.strictObject({ title: text, lede: text, stops: some(stop) }),
    huang: z.strictObject({ ...words('title', 'lede', 'label'), stops: some(stop), big: all('when', 'title', 'text', 'said', 'alt') }),
  }).superRefine(({ shelves, articles }, ctx) => {
    for (const [id, { shelf }] of Object.entries(articles)) if (!shelves.includes(shelf)) ctx.addIssue({ code: 'custom', path: ['articles', id], message: `${shelf} is not one of the shelves` });
  }),
  article: z.strictObject({
    ...words('contents', 'inside', 'more', 'hide', 'show', 'shut', 'finder', 'next'), by: says('date', 'minutes'), updated: says('date'),
    discuss: all('title', 'text', 'button'),
  }),
  projects: z.strictObject({
    ...words('title', 'lede', 'github', 'githubLink', 'git', 'code', 'how', 'other', 'problem', 'result', 'built', 'needs', 'use', 'copy', 'next'),
    drawing: says('name'), see: says('name'), gitNote: says('date'), version: says('kind', 'version'),
    steps: all('download', 'install', 'run'),
    details: z.record(z.string(), z.strictObject({ line: text, button: text.optional(), facts: some(pair), problem: text, result: text.optional(), built: text, use: text.optional() })),
  }),
  models: z.strictObject({
    ...words('title', 'find', 'placeholder', 'group'), lede: says('count'), foot: says('date'),
    how: z.strictObject({ title: text, steps: some(text) }),
    memory: z.strictObject({ label: text, any: text, sizes: some(z.number().positive()) }),
    sort: all('label', 'pulls', 'small', 'ctx', 'name'),
    cabinets: z.strictObject({ job: all('label', 'note'), family: all('label', 'note'), size: all('label', 'note'), skill: all('label', 'note') }),
    folder: z.strictObject({
      ...words('close', 'all', 'inside', 'tip', 'reads', 'tooBig', 'open', 'restUse'), closeRest: z.string(),
      one: says('count'), many: says('count'), sized: says('memory'), copy: says('size'), chapter: says('number'), read: says('minutes'), family: says('family'),
      downloads: says('pulls'), copySize: says('tag', 'size'), shown: says('shown', 'total'), more: says('count'), found: says('count', 'words'), foundOne: says('words'),
      none: says('words'), noneFor: says('words', 'memory'), andMore: says('names'), rest: says('from', 'to'),
      top: z.strictObject({ one: text, two: text, three: text, for: says('memory') }),
    }),
    sizes: some(z.strictObject({ from: z.number(), to: z.number(), label: text, use: text, mark: text })),
    skills: some(all('id', 'label', 'use', 'word', 'job')),
    reads: z.strictObject({ job: z.record(z.string(), text), size: some(text), sizeSmall: text }),
    makers: z.record(z.string(), text),
    size: z.strictObject({ ...words('title', 'answer', 'link', 'see', 'memory', 'biggest', 'best', 'foot'), text: some(text), params: says('size'), beat: says('count', 'total') }),
    questions: z.strictObject({ title: text, list: some(all('ask', 'answer')) }),
  }),
  episodes: z.strictObject({
    ...words('title', 'full', 'shorts', 'watch', 'related', 'chapters', 'notes', 'transcript', 'sources'), meta: says('duration'), play: says('title'), named: says('title'),
    pages: z.record(z.string(), z.strictObject({ address: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), summary: text, article: text.optional() })),
  }),
  about: z.strictObject({
    ...words('title', 'email', 'github', 'photo'), intro: some(text),
    fields: some(all('title', 'text', 'tools')),
    short: z.strictObject({ ...words('title', 'text', 'education', 'experience', 'skills', 'full'), schools: some(all('name', 'text')), jobs: some(all('name', 'when', 'text')), lists: some(pair) }),
    record: z.strictObject({ title: text, lede: text, rows: some(z.strictObject({ when: text, title: text, text, links: z.array(link).optional() })) }),
    open: z.strictObject({ ...words('title', 'link', 'lede', 'year', 'note'), rows: some(all('count', 'unit', 'title', 'text', 'href')) }),
    habits: z.strictObject({ title: text, lede: text, rows: some(all('title', 'text')) }),
    now: z.strictObject({ title: text, updated: text, rows: some(all('label', 'text')) }),
    history: z.strictObject({ ...words('title', 'big', 'text'), picture: all('name', 'alt', 'caption') }),
    racing: all('title', 'big', 'car'),
    ethics: z.strictObject({ title: text, end: text, rows: some(all('title', 'text')) }),
    contact: z.strictObject({ ...words('title', 'text', 'code'), rows: some(z.strictObject({ label: text, text, href: text.optional() })) }),
  }),
  subscribe: all('title', 'lede'),
  footer: all('skyline', 'title', 'text', 'copy', 'linkedin', 'github', 'follow', 'name', 'search', 'subscribe', 'licence', 'dark', 'light', 'top'),
  pudge: z.strictObject({
    sign: text, answers: z.record(z.string(), text), lines: all('arrive', 'wake', 'lift', 'throw', 'drop', 'copied', 'squish'),
    moves: z.record(z.string(), all('name', 'says')),
  }),
});
export type V2Words = z.infer<typeof V2>;
