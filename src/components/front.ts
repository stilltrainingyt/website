// What the home page shows (step 33): its words (src/data/front.yaml), and from the content files
// every project, the first ranked models for each job, the newest articles and the ideas.
import fs from 'node:fs';
import { getCollection } from 'astro:content';
import { contributionsContent } from './contributions';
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
  // The resume's size is read from the file itself, and a missing file or picture stops the build.
  const { resume } = copy.about;
  if (!fs.existsSync(`public/images/${resume.picture}`)) throw new Error(`front.yaml names public/images/${resume.picture}, which is not there`);
  const resumeSize = resume.size.replace('{size}', `${Math.round(fs.statSync(`public/${resume.file}`).size / 1024)} KB`);
  return { copy, contributions: contributionsContent(copy.projects.github), resumeSize, projects, finder, jobs, rows, first: ROWS, total: (await catalogueContent()).models.length, articles, board: await boardContent() };
}
export type FrontContent = NonNullable<Awaited<ReturnType<typeof frontContent>>>;

// The cover's engraving (step 42) for one paper, in the widths engrave-cover.py draws. On a phone it
// asks for less than it stands at, so the sharpest screens take the middle one, not the largest.
export const SHORE_SIZES = '(min-width:1240px) 1114px, (min-width:900px) 94vw, (min-width:700px) 590px, 360px';
export const shore = (paper: 'light' | 'dark') => ({
  src: `/images/shore-${paper}-1120.avif`,
  srcset: [750, 1120, 1650].map((width) => `/images/shore-${paper}-${width}.avif ${width}w`).join(', '),
});
