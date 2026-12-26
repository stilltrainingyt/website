// A year of GitHub contributions (step 39) as the home page draws it: src/data/contributions.json,
// which `npm run contributions` writes, laid out as GitHub's own grid, a column for each week and
// a row for each day, Sunday at the top. It is drawn in two halves, side by side or, on a phone,
// one under the other. The quiet days are one shape, so only a day with something to say is an
// element of its own.
import { contributions } from './content';
import { day } from './writing';

const WEEK = 7;
export const STEP = 14;   // from one day's square to the next, in the drawing's own units
export const CELL = 11;
export const TOP = 20;    // the months' names stand above the squares

export function contributionsContent(words: { day: string; days: string }) {
  if (!contributions) throw new Error('there is no contributions.json for the home page: run npm run contributions');
  const { from, levels, counts } = contributions;
  const dates = counts.map((_, i) => new Date(from.getTime() + i * 86_400_000));
  const across = Math.ceil(Math.ceil(counts.length / WEEK) / 2);
  const halves = [0, 1].map((half) => {
    const active: { x: number; y: number; level: string; says: string }[] = [];
    const months: { x: number; name: string }[] = [];
    let quiet = '';
    const first = half * across * WEEK;
    for (let i = first; i < Math.min(first + across * WEEK, counts.length); i += 1) {
      const x = Math.floor((i - first) / WEEK) * STEP, y = TOP + (i % WEEK) * STEP;
      if (counts[i] > 0) active.push({ x, y, level: levels[i], says: (counts[i] === 1 ? words.day : words.days).replace('{count}', String(counts[i])).replace('{date}', day(dates[i])) });
      else quiet += `M${x} ${y}h${CELL}v${CELL}h-${CELL}z`;
      // A month is named over the first week that starts in it, as GitHub does.
      const month = dates[i].getUTCMonth();
      if (i % WEEK === 0 && (i === 0 || month !== dates[i - WEEK].getUTCMonth())) months.push({ x, name: dates[i].toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }).slice(0, 3) });
    }
    return { active, months, quiet };
  });
  return {
    halves, width: across * STEP, height: TOP + WEEK * STEP,
    total: counts.reduce((sum, count) => sum + count, 0).toLocaleString('en'),
    until: day(dates[dates.length - 1]),
  };
}
export type ContributionsContent = ReturnType<typeof contributionsContent>;
