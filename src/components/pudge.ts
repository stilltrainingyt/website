// What Pudge knows (step 40): its words (src/data/pudge.yaml) and, from the site's own files, the
// models, the projects, the articles, who made the site and what each page is about. Written once
// as the site is built, at /pudge.json (src/pages/[pudge].json.ts), and fetched only when Pudge is
// opened. src/scripts/pudge.js answers from it, so an answer can say only what the site says.
import { getCollection } from 'astro:content';
import { site } from './content';
import { naming, PLACED } from './findable';
import { frontWords } from './front';
import { catalogueContent, finderContent, hasCatalogue, laptopAddress, laptopContent } from './models';
import { aboutWords } from './pages';
import { findV2, v2Shorts } from './v2';

// Pudge's words with its name filled in, or nothing on a site without them.
export async function pudgeWords() {
  const words = (await getCollection('pudge'))[0]?.data;
  return words && JSON.parse(JSON.stringify(words).replaceAll('{name}', words.name)) as typeof words;
}
export type PudgeWords = NonNullable<Awaited<ReturnType<typeof pudgeWords>>>;

// A size as the client's sums and buttons need it: its tag, what the page calls its size, the
// same in GB, and the command that installs it.
const sized = ({ tag, size, gb, command }: { tag: string; size: string; gb: number; command: string }) => ({ tag, size, gb, command });

export async function pudgeFacts() {
  const words = await pudgeWords();
  if (!words) return undefined;
  // In version 2 (step 47) some of its answers differ, every project has a page, and it knows the videos.
  const v2 = await findV2();
  if (v2) Object.assign(words.answers, v2.pudge.answers);
  const newest = <T extends { data: { published: Date } }>(a: T, b: T) => b.data.published.getTime() - a.data.published.getTime();
  const projects = (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
  const articles = (await getCollection('articles')).sort((a, b) => newest(a, b) || a.id.localeCompare(b.id));
  const front = await frontWords();
  const about = await aboutWords();

  // The ranked models by job, best first, and every model with its sizes, smallest first.
  const catalogue = (await hasCatalogue()) ? await catalogueContent() : undefined;
  const finder = catalogue && await finderContent();
  const laptop = catalogue && await laptopContent();
  const jobs = finder?.groups.map(({ id, label, models }) => ({
    id, label, models: models.map((model) => ({ about: model.about, tags: model.tags.map(sized) })),
  })) ?? [];
  for (const job of Object.keys(words.hears.jobs)) {
    if (finder && !jobs.some(({ id }) => id === job)) throw new Error(`pudge.yaml listens for the job ${job}, which models.yaml does not have`);
  }

  // What each page is about, by its address: the same line a search result carries.
  const pages: Record<string, { title: string; text: string }> = {};
  for (const [page, address] of Object.entries(PLACED) as [Exclude<keyof typeof PLACED, 'episode' | 'article' | 'project' | 'laptop' | 'study' | 'idea'>, string][]) {
    if (page === 'models' && !catalogue) continue;
    const { title, description } = await naming(page);
    pages[address] = { title, text: description };
  }
  for (const { id, data } of articles) pages[`/writing/${id}/`] = { title: data.title, text: data.summary };
  for (const { id, data } of projects) if (data.page || v2) pages[`/projects/${id}/`] = { title: data.title, text: data.page?.lede ?? data.summary };
  const videos = v2 ? await v2Shorts() : [];
  for (const { href, title, summary } of videos) pages[href] = { title, text: summary };
  if (laptop) {
    pages['/laptop/'] = { title: laptop.copy.laptop.title, text: laptop.copy.laptop.lede };
    for (const size of laptop.sizes) pages[size.href] = { title: size.title, text: size.lede };
  }

  return {
    words, jobs, pages,
    models: catalogue?.models.map(({ name, about: line, tags }) => ({ name, about: line, tags: tags.map(sized) })) ?? [],
    memory: laptop?.sizes.map(({ memory }) => ({ memory, href: laptopAddress(memory) })) ?? [],
    ask: front?.models.memory ?? [],
    projects: projects.map(({ id, data }) => ({
      name: id, title: data.title, text: data.page?.lede ?? data.summary, summary: data.summary,
      href: data.page || v2 ? `/projects/${id}/` : undefined, code: data.page?.code ?? data.link, version: data.page?.version,
      downloads: data.page?.downloads.map(({ system, files }) => ({ system, href: files[0].href })) ?? [],
    })),
    articles: articles.map(({ id, data }) => ({ title: data.title, text: data.summary, href: `/writing/${id}/` })),
    ...(v2 && { videos: videos.map(({ title, href, summary }) => ({ title, text: summary, href })) }),
    author: {
      name: v2?.author ?? site.author, text: v2?.names.about.description ?? front?.about.lede ?? about.lede,
      resume: front && `/${front.about.resume.file}`,
      emails: v2 ? [{ label: v2.footer.copy, address: v2.email }] : front?.about.emails ?? [], links: front?.about.links ?? [], youtube: site.links.youtube,
    },
  };
}
export type PudgeFacts = NonNullable<Awaited<ReturnType<typeof pudgeFacts>>>;
