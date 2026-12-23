// What the home page shows (step 33): its words (src/data/front.yaml), and from the content files
// every project, the first ranked models for each job, the newest articles and the ideas.
import { getCollection } from 'astro:content';
import { boardContent } from './ideas';
import { catalogueContent, finderContent } from './models';
import { articleCard } from './pieces';

const ROWS = 4;      // the models shown for a job, as Front.astro tells the finder's script
const ARTICLES = 3;

// The words, or nothing on a site without them, which draws the design's own home page.
export const frontWords = async () => (await getCollection('front'))[0]?.data;

export async function frontContent() {
  const copy = await frontWords();
  if (!copy) return undefined;
  const projects = (await getCollection('projects'))
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id))
    .map(({ id, data }) => ({ ...data, outside: !data.page, href: data.page ? `/projects/${id}/` : data.link }));

  // Only the rows some choice of job and memory can show are written into the page.
  const finder = await finderContent();
  const jobs = copy.models.jobs.map((id) => {
    const job = finder.groups.find((group) => group.id === id);
    if (!job) throw new Error(`front.yaml asks for the job ${id}, which models.yaml does not have`);
    return job;
  });
  const rows = jobs.flatMap((job) => {
    const kept = new Set([0, ...copy.models.memory].flatMap((gb) => job.models.filter((m) => !gb || m.tags.some((t) => t.gb <= gb)).slice(0, ROWS)));
    return job.models.filter((m) => kept.has(m)).map((m) => ({ ...m, job }));
  });
  const articles = (await getCollection('articles'))
    .sort((a, b) => b.data.published.getTime() - a.data.published.getTime() || a.id.localeCompare(b.id)).slice(0, ARTICLES)
    .map((article) => articleCard(article, copy.writing.minutes, copy.writing.read));
  return { copy, projects, finder, jobs, rows, first: ROWS, total: (await catalogueContent()).families.length, articles, board: await boardContent() };
}
export type FrontContent = NonNullable<Awaited<ReturnType<typeof frontContent>>>;
