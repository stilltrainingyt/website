// The size study (step 31): its words (src/data/study.yaml) and its models (study.json), and what
// the page shows before its script runs: the picks and the ten best for the memory it starts at.
// study.js works them out again, by the same rule, for whatever a visitor asks for.
import { getCollection } from 'astro:content';
import study from '../data/study.json';

// A model as study.json lists it: name, billions of parameters, score, its type's place in types,
// and 1 if it could still be downloaded.
type Row = [string, number, number, number, number];
const models = study.models as Row[];

export const hasStudy = async (): Promise<boolean> => (await getCollection('study')).length > 0;

// Shrunk to 4 bits a model needs about 0.55 GB per billion parameters, and may use 80% of memory.
const fits = (size: number, memory: number): boolean => size * 0.55 <= memory * 0.8;

export async function studyContent() {
  const [entry] = await getCollection('study');
  if (!entry) throw new Error('there is no study.yaml for the size study');
  const copy = entry.data;
  const count = models.length.toLocaleString('en');
  const top = models.filter((m) => m[4] && fits(m[1], copy.memory.start)).sort((a, b) => b[2] - a[2] || a[1] - b[1]);
  const biggest = top.reduce((most, m) => (m[1] > most[1] ? m : most));
  const row = (m: Row) => ({ name: m[0], size: `${m[1]}B`, score: m[2].toFixed(1), kind: study.types[m[3]] });
  return {
    copy, types: study.types,
    lede: copy.lede.replace('{count}', count), chart: copy.chart.replace('{count}', count),
    best: row(top[0]), biggest: row(biggest), gap: copy.gap.replace('{gap}', (top[0][2] - biggest[2]).toFixed(1)),
    ten: top.slice(0, 10).map(row),
  };
}
export type StudyContent = Awaited<ReturnType<typeof studyContent>>;
