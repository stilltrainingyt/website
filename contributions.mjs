// Reads the last year of GitHub contributions into src/data/contributions.json (step 39): run
// `npm run contributions`, then build. It asks the page GitHub shows everyone, so it needs no key
// and writes nothing that is not already public. Whose they are is site.json's githubPersonal.
import fs from 'node:fs';

const FILE = 'src/data/contributions.json';
const user = new URL(JSON.parse(fs.readFileSync('src/data/site.json', 'utf8')).links.githubPersonal).pathname.slice(1);
const answer = await fetch(`https://github.com/users/${user}/contributions`);
if (!answer.ok) throw new Error(`GitHub answered ${answer.status} for ${user}'s contributions`);
const html = await answer.text();

// Each day is a cell with its date and shade, and a tooltip of its own with its count.
const said = new Map([...html.matchAll(/<tool-tip[^>]* for="([^"]+)"[^>]*>\s*(No|[\d,]+) contribution/g)].map(([, id, n]) => [id, n === 'No' ? 0 : Number(n.replaceAll(',', ''))]));
const days = [...html.matchAll(/<td[^>]* data-date="([^"]+)"[^>]*>/g)].map(([cell, date]) => ({
  date, level: Number(/ data-level="(\d)"/.exec(cell)?.[1]), count: said.get(/ id="([^"]+)"/.exec(cell)?.[1]),
})).sort((a, b) => a.date.localeCompare(b.date));

// GitHub's page is not made for reading by script: anything unlike what is expected stops here,
// and the file stays as it was.
const total = Number(/([\d,]+)\s+contributions?\s+in the last year/.exec(html)?.[1].replaceAll(',', ''));
const sum = days.reduce((all, day) => all + day.count, 0);
if (days.length < 365 || sum !== total) throw new Error(`GitHub's page has changed: ${days.length} days read, adding up to ${sum}, where it says ${total}`);

fs.writeFileSync(FILE, `${JSON.stringify({ from: days[0].date, levels: days.map((day) => day.level).join(''), counts: days.map((day) => day.count) })}\n`);
console.log(`${total} contributions, ${days[0].date} to ${days.at(-1).date}`);
