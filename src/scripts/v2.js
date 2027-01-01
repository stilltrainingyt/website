/* Version 2's script for every page (step 47): copying, the resume, cards that turn over, sideways
   rows, the footer's sky, the paper switch, the logo's launch and the way back. Each page's own
   script is beside it (v2-home.js, v2-about.js, v2-article.js, v2-models.js). */
import { onPage, unfolded, watch } from './v2-page.js';
import { cameFromSite, goTo } from './v2-turn.js';
import { moonArt, sunArt } from './v2-shapes.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const top = document.documentElement, body = document.body;

/* ---- the note at the foot of the screen, and copying ---- */
let shown = 0;
function toast(text) {
  const note = $('#toast');
  note.textContent = text;
  note.hidden = false;
  clearTimeout(shown);
  shown = setTimeout(() => { note.hidden = true; }, 3200);
}
async function copy(text) {
  let said = body.dataset.copied;
  try { await navigator.clipboard.writeText(text); } catch { said = body.dataset.uncopied; }
  toast(said.replace('{text}', text));
}
const resume = $('#dlg');
$('#dx').addEventListener('click', () => resume.close());
resume.addEventListener('click', (e) => { if (e.target === resume) resume.close(); });

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-copy],[data-resume],.turnb,[data-car],[data-back]');
  // Pudge and the first design's tools copy for themselves, and say so in their own place.
  if (!el || el.closest('#pudge,[data-copies],[data-finder]')) return;
  if (el.dataset.copy) copy(el.dataset.copy);
  else if ('resume' in el.dataset) resume.showModal();
  else if (el.matches('.turnb')) {
    const card = el.closest('.flip'), on = card.classList.toggle('on'), [front, back] = $$('.face', card);
    front.inert = on;
    back.inert = !on;
    $('.turnb', on ? back : front).focus({ preventScroll: true });
  } else if (el.dataset.car) slide(document.getElementById(el.dataset.car), Number(el.dataset.d));
  // Back to the page they came from, where they were on it, if that was one of this site's.
  else if (cameFromSite() && !(e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); history.back(); }
});

/* ---- sideways rows: the browser's own scrolling, plus arrows ---- */
function slide(row, way) { row.scrollBy({ left: way * (row.children[0].offsetWidth + 28), behavior: 'smooth' }); }
onPage('main .car', (gone) => { for (const row of $$('main .car')) {
  const arrows = $$(`[data-car="${row.id}"]`);
  const ends = () => { const at = row.scrollLeft, most = row.scrollWidth - row.clientWidth - 4; for (const b of arrows) b.disabled = b.dataset.d < 0 ? at < 4 : at > most; };
  row.addEventListener('keydown', (e) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (way && e.target === row) { e.preventDefault(); slide(row, way); }
  });
  row.addEventListener('scroll', ends, { passive: true });
  watch(gone, new ResizeObserver(ends)).observe(row);
} });
// Cards are dealt out as their row comes into view.
onPage('main :is(.car,.g3)', (gone) => {
const deal = watch(gone, new IntersectionObserver((seen) => {
  for (const { isIntersecting, target } of seen) if (isIntersecting) { target.classList.add('dealt'); deal.unobserve(target); }
}, { rootMargin: '0px 0px -12% 0px' }));
for (const row of $$('main :is(.car,.g3)')) {
  const ready = () => {
    if (gone.aborted) return;
    [...row.children].forEach((card, i) => card.style.setProperty('--i', i));
    row.classList.add('deal');
    deal.observe(row);
  };
  // A row still folded away under a turning page can wait until the page is down.
  if (row.closest('[style*="content-visibility"]')) unfolded(ready); else ready();
}
});

/* ---- the footer: its sky follows the visitor's own clock ---- */
const sky = $('#sky'), orb = $('#orb');
function clock() {
  const now = new Date(), t = now.getHours() + now.getMinutes() / 60, day = t >= 6 && t < 18, k = day ? (t - 6) / 12 : ((t + 6) % 24) / 12;
  const look = day ? (t < 7.5 || t >= 16.5 ? 'dusk' : 'day') : 'night';
  if (sky.className !== look) { sky.className = look; orb.innerHTML = day ? sunArt : moonArt; }
  orb.style.left = `${6 + 88 * k}%`;
  orb.style.bottom = `calc(24% + ${Math.sin(Math.PI * k).toFixed(3)} * var(--arc))`;
}
clock();
setInterval(clock, 60000);
$('#ftop').addEventListener('click', () => scrollTo({ top: 0, behavior: scrollY > 4000 ? 'auto' : 'smooth' }));

/* ---- the paper: dark or light, kept for the next visit ---- */
const paper = $('[data-theme-toggle]'), night = matchMedia('(prefers-color-scheme: dark)');
const dark = () => (top.dataset.theme ? top.dataset.theme === 'dark' : night.matches);
const label = () => { paper.textContent = dark() ? paper.dataset.light : paper.dataset.dark; };
paper.addEventListener('click', () => {
  const next = dark() ? 'light' : 'dark';
  try { localStorage.setItem('st-theme', JSON.stringify(next)); } catch { /* only for this page, then */ }
  // The button answers at once; the whole page, which takes longer to colour, follows a frame later.
  paper.textContent = next === 'dark' ? paper.dataset.light : paper.dataset.dark;
  requestAnimationFrame(() => setTimeout(() => {
    top.dataset.theme = next;
    window.dispatchEvent(new Event('st:theme'));
  }));
});
night.addEventListener('change', label);
label();
// A page kept for the way back, or made ready before it was asked for, may have missed a switch.
const catchUp = () => {
  let kept;
  try { kept = JSON.parse(localStorage.getItem('st-theme')); } catch { return; }
  if (!/^(dark|light)$/.test(kept) || kept === top.dataset.theme) return;
  top.dataset.theme = kept;
  label();
  window.dispatchEvent(new Event('st:theme'));
};
addEventListener('pageshow', (e) => { if (e.persisted) catchUp(); });
document.addEventListener('prerenderingchange', catchUp);

/* ---- the header: the spiral turns with the page, the open tab is in sight, the logo launches ---- */
const bind = $('.bind'), wide = matchMedia('(min-width:1340px)');
addEventListener('scroll', () => { if (wide.matches) bind.style.transform = `translateY(${-(scrollY * .35 % 34)}px)`; }, { passive: true });
const links = $('#links'), inSight = () => { const tab = $('[aria-current]', links); if (tab) links.scrollLeft = tab.offsetLeft - 60; };
document.fonts.ready.then(inSight);
addEventListener('st:turned', () => requestAnimationFrame(inSight));
addEventListener('st:landed', () => launch(brand));
// Pudge leads to other pages.
addEventListener('st:go', (e) => goTo(e.detail));
// The arrow leaves like a car off the grid: on arrival, and whenever it is pointed at.
function launch(logo, how = 'go') {
  if (logo.dataset.run) return;
  logo.dataset.run = how;
  setTimeout(() => { delete logo.dataset.run; }, how === 'go' ? 950 : 1500);
}
const brand = $('#brand'), below = $('#flogo');
let met = true;
try { met = !!sessionStorage.getItem('st-met'); sessionStorage.setItem('st-met', '1'); } catch { /* a private window */ }
const arrive = () => launch(brand, met ? 'go' : 'in');
if (document.prerendering) document.addEventListener('prerenderingchange', arrive, { once: true }); else arrive();
for (const logo of [brand, below]) logo.addEventListener('pointerenter', () => launch(logo));
brand.addEventListener('focus', () => launch(brand));
new IntersectionObserver(([{ isIntersecting }]) => { if (isIntersecting) launch(below, 'in'); }, { threshold: .6 }).observe(below);
brand.addEventListener('click', (e) => { if (location.pathname !== '/' || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); scrollTo({ top: 0, behavior: scrollY > 4000 ? 'auto' : 'smooth' }); });
