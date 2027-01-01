/* Version 2's models page (step 47): opens the folders, files them another way, sorts, searches
   and keeps to the visitor's memory. What is in each folder was worked out as the site was built
   (v2.ts, cabinetContent) and came with the page. A size fits when its download plus 20% is within
   the memory, the rule the rest of the site uses. */
import { folderArt, folderName } from './v2-shapes.js';
import { leave, onPage, unfolded, watch, wentBack } from './v2-page.js';

// How the page was left, for the way back to it.
let last;

onPage('#cabinet', (gone) => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { words, models: rows, makers, cabinets } = JSON.parse($('#cabinet').textContent);
const fill = (line, values) => Object.entries(values).reduce((said, [name, value]) => said.replaceAll(`{${name}}`, value), line);
const safe = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const models = rows.map(([name, family, find, can, pulls, downloads, tags]) => ({ name, family, find: `${name} ${family} ${find} ${can}`.toLowerCase(), can, pulls, downloads, tags: tags.map(([tag, size, gb, k, pull]) => ({ tag, size, gb, k, command: `ollama ${pull ? 'pull' : 'run'} ${tag}` })).sort((a, b) => a.gb - b.gb) }));
const longest = (model) => Math.max(...model.tags.map(({ k }) => k));
const ORDER = { pulls: (a, b) => b.downloads - a.downloads, small: (a, b) => a.tags[0].gb - b.tags[0].gb, ctx: (a, b) => longest(b) - longest(a) || b.downloads - a.downloads, name: (a, b) => a.name.localeCompare(b.name) };
const box = $('#mf'), results = $('#mr'), find = $('#mq'), note = $('#mn');
const sizes = $$('#mm button').map((b) => Number(b.dataset.v)), asked = Number(new URLSearchParams(location.search).get('memory'));
let cabinet = 'job', memory = sizes.includes(asked) ? asked : 0, order = 'pulls', opened = '', most = 8;

if (wentBack() && last) ({ cabinet, memory, order, opened, most } = last);
leave(gone, () => { last = { cabinet, memory, order, opened, most }; });

const fits = ({ gb }) => !memory || gb * 1.2 <= memory;
const kept = (folder, { gb }) => folder?.to === undefined || (gb >= folder.from && gb < folder.to);
const inside = (folder) => folder.has.map((i) => models[i]).filter(({ tags }) => tags.some((tag) => fits(tag) && kept(folder, tag))).sort(ORDER[order]);
const current = () => cabinets[cabinet].folders.find(({ id }) => id === opened);

/* ---- what is drawn ---- */
const size = ({ tag, size: big, command, ...rest }) => { const ok = fits(rest); return `<button type="button" data-copy="${command}"${ok ? '' : ' class="no"'} aria-label="${fill(words.copySize, { tag, size: big })}${ok ? '' : words.tooBig}"><b>${tag.includes(':') ? tag.split(':')[1] : 'latest'}</b> ${big}</button>`; };
const row = (model, folder, i) => `<li style="--i:${Math.min(i, 9)}"><div><b>${model.name}</b><span>${[fill(words.family, { family: model.family }), model.can].filter(Boolean).join(', ')}</span></div><span class="mp">${fill(words.downloads, { pulls: model.pulls })}</span><div class="mz">${model.tags.filter((tag) => kept(folder, tag)).map(size).join('')}</div></li>`;
const list = (found, folder) => `<ul class="mls">${found.slice(0, most).map((model, i) => row(model, folder, i)).join('')}</ul>${found.length > most ? `<div class="row between mmore"><span class="meta">${fill(words.shown, { shown: most, total: found.length })}</span><button class="btn" type="button" data-more>${fill(words.more, { count: Math.min(16, found.length - most) })}</button></div>` : ''}`;
// Its best three: each at its largest size that fits, or that fits 16 GB while no memory is chosen.
function best({ top }) {
  const chosen = (top ?? []).flatMap(([about, tags]) => {
    const able = tags.map(([tag, big, gb, command]) => ({ tag, size: big, gb, command })).filter(fits).sort((a, b) => a.gb - b.gb);
    const one = able.filter(({ gb }) => memory || gb * 1.2 <= 16).pop() ?? able[0];
    return one ? [{ ...one, about }] : [];
  }).slice(0, 3);
  if (!chosen.length) return '';
  const { one, two, three, for: within } = words.top;
  return `<h4>${[one, two, three][chosen.length - 1]}${memory ? ` ${fill(within, { memory })}` : ''}</h4><div class="shs">${chosen.map(({ tag, about, command, size: big }, i) => `<div class="sh" style="--i:${i}"><span class="no1">${i + 1}</span><b>${tag}</b><p>${safe(about)}</p><button class="btn${i ? '' : ' hot'}" type="button" data-copy="${command}">${fill(words.copy, { size: big })}</button></div>`).join('')}</div>`;
}
function drawer(folder) {
  const found = inside(folder), count = fill(found.length === 1 ? words.one : words.many, { count: found.length });
  return `<div class="dw" id="dw" role="region" aria-label="${folder.label}"><div class="dh"><div><h3>${folderName(folder.label)}</h3><p>${folder.use}. ${count}${memory ? ` ${fill(words.sized, { memory })}` : ''}.</p></div><button class="btn" type="button" data-shut>${words.close}<span>${words.closeRest.replace(' ', '&nbsp;')}</span></button></div>${best(folder)}<div class="dg"><div><h4>${folder.top ? words.all : words.inside}</h4><p class="tip">${words.tip}</p><div class="lst"></div></div>${folder.reads.length ? `<div class="mrd"><h4>${words.reads}</h4>${folder.reads.map(([meta, title, href]) => `<a href="${href}"><span class="meta">${meta}</span><b>${safe(title)}</b></a>`).join('')}</div>` : ''}</div></div>`;
}

/* ---- opening and closing ---- */
const rise = watch(gone, new IntersectionObserver((seen) => { for (const { isIntersecting, target } of seen) if (isIntersecting) { target.classList.add('up'); rise.unobserve(target); } }, { rootMargin: '0px 0px -6% 0px' }));
function shut() {
  opened = '';
  $('#dw', box)?.remove();
  for (const b of $$('.fo.open', box)) { b.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }
}
// A press shows at once; what it brings, which takes longer to lay out, comes just after that is drawn.
const soon = (work) => requestAnimationFrame(() => setTimeout(work));
function open(id, travel = true) {
  const b = $(`.fo[data-f="${id}"]`, box), folder = cabinets[cabinet].folders.find((one) => one.id === id);
  for (const other of $$('.fo.open', box)) if (other !== b) { other.classList.remove('open'); other.setAttribute('aria-expanded', 'false'); }
  opened = id;
  most = 8;
  b.classList.add('open', 'up');
  b.setAttribute('aria-expanded', 'true');
  b.setAttribute('aria-controls', 'dw');
  // The best three first, then the list, which drops in after them.
  const still = () => opened === id && b.isConnected;
  const lay = () => { const from = b.getBoundingClientRect().top; $('#dw', box)?.remove(); b.insertAdjacentHTML('afterend', drawer(folder)); return from; };
  const fillList = () => { const at = $('#dw .lst', box); if (still() && at && !at.firstChild) at.innerHTML = list(inside(folder), folder); };
  if (!travel) { lay(); fillList(); return; }
  soon(() => {
    if (!still()) return;
    const from = lay();
    scrollBy({ top: b.getBoundingClientRect().top - from, behavior: 'instant' });
    scrollBy({ top: b.getBoundingClientRect().top - 74 - 96, behavior: 'smooth' });
    soon(fillList);
  });
}
const press = (row, value) => { for (const b of $$('button', row)) b.setAttribute('aria-pressed', String(b.dataset.v === String(value))); };

function draw() {
  const text = find.value.trim(), asks = text.toLowerCase().split(/\s+/).filter(Boolean), was = opened;
  press($('#mg'), asks.length ? '' : cabinet);
  press($('#mm'), memory);
  press($('#ms'), order);
  box.hidden = asks.length > 0;
  results.hidden = !asks.length;
  rise.disconnect();
  if (asks.length) {
    const hit = (line) => asks.every((word) => line.includes(word)), first = (model) => Number(model.name.startsWith(asks[0]));
    const found = models.filter((model) => model.tags.some(fits) && hit(model.find)).sort((a, b) => first(b) - first(a) || ORDER[order](a, b));
    const folders = Object.entries(cabinets).flatMap(([id, one]) => one.folders.filter((folder) => hit(`${folder.label} ${makers[folder.id] ?? ''}`.toLowerCase())).map((folder) => [id, folder])).slice(0, 5);
    note.textContent = fill(found.length > 1 ? words.found : found.length ? words.foundOne : memory ? words.noneFor : words.none, { count: found.length, memory, words: text });
    results.innerHTML = (folders.length ? `<div class="row mfs"><span>${words.open}</span>${folders.map(([id, folder]) => `<button class="btn" type="button" data-open="${id}|${folder.id}">${folder.label}</button>`).join('')}</div>` : '') + (found.length ? `<div class="dw flat"><div class="lst">${list(found)}</div></div>` : '');
    return;
  }
  note.textContent = cabinets[cabinet].note;
  box.dataset.k = cabinet;
  box.innerHTML = cabinets[cabinet].folders.map((folder, i) => folderArt(folder, i, inside(folder).length, words)).join('');
  for (const b of $$('.fo', box)) rise.observe(b);
  if (was && current() && inside(current()).length) open(was, false); else opened = '';
}

$('#mg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { cabinet = b.dataset.v; opened = ''; find.value = ''; press($('#mg'), cabinet); soon(draw); } });
$('#mm').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { memory = Number(b.dataset.v); press($('#mm'), memory); soon(draw); } });
$('#ms').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { order = b.dataset.v; press($('#ms'), order); soon(draw); } });
for (const part of [box, results]) part.addEventListener('click', (e) => {
  const b = e.target.closest('.fo,[data-shut],[data-more],[data-open]');
  if (!b) return;
  if (b.matches('.fo')) { if (b.dataset.f === opened) shut(); else open(b.dataset.f); }
  else if ('shut' in b.dataset) {
    const folder = $('.fo.open', box);
    shut();
    folder.focus({ preventScroll: true });
    if (folder.getBoundingClientRect().top < 150) scrollBy({ top: folder.getBoundingClientRect().top - 170, behavior: 'instant' });
  } else if (b.dataset.open) {
    const [id, folder] = b.dataset.open.split('|');
    cabinet = id;
    find.value = '';
    draw();
    open(folder);
    $('.fo.open', box).focus({ preventScroll: true });
  } else {
    const from = most, y = scrollY;
    most += 16;
    if (results.hidden) $('.lst', box).innerHTML = list(inside(current()), current()); else draw();
    scrollTo({ top: y, behavior: 'instant' });
    $$('.mls li', results.hidden ? box : results)[from]?.querySelector('button').focus({ preventScroll: true });
  }
});
find.addEventListener('input', () => { most = 8; opened = ''; draw(); });
find.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && find.value.trim()) scrollBy({ top: note.getBoundingClientRect().top - 100, behavior: 'smooth' });
  if (e.key === 'Escape') { find.value = ''; draw(); }
});
// The folders already on the page are the ones by job, for any memory.
if (memory || find.value || (wentBack() && last)) draw(); else unfolded(() => { for (const b of $$('.fo', box)) rise.observe(b); });

/* ---- the size study: one card for each memory, all in the page ---- */
const chosen = $$('#stm button'), cards = [...$('#stb').children];
$('#stm').addEventListener('click', (e) => {
  const at = chosen.indexOf(e.target.closest('button'));
  if (at < 0) return;
  chosen.forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
  cards.forEach((card, i) => { card.hidden = i !== at; });
});
});
