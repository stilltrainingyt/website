/* Turning a page in version 2: a link to another page of the site fetches that page's file and puts
   its <main> in this one's place, at its own address. The header, the footer, Pudge, the styles and
   the scripts stay, which is most of what a new page costs. The browser draws the turn (view
   transitions, v2.css); one that cannot shows the new page at once. Whatever is not a plain link to
   a page of the site, or cannot be fetched, is left to the browser. */
import { folding, pageOver, pagePlaced, unfolded, whole } from './v2-page.js';

const links = document.getElementById('links');
const here = () => location.pathname + location.search;
let shown = here(), turns = 0, depth = history.state?.depth ?? 0;

/* ---- fetching: from the moment a link is pointed at or touched, so a press finds it ready ---- */
const ready = new Map();
const isPage = (url) => url.origin === location.origin && url.pathname.endsWith('/') && !(url.search && url.pathname.startsWith('/writing/'));
function get(address) {
  const kept = ready.get(address);
  if (kept) return kept;
  const coming = fetch(address).then(async (r) => {
    if (r.status >= 500) throw new Error(`status ${r.status}`);
    const to = new URL(r.url);
    return { html: await r.text(), address: to.pathname + to.search };
  });
  ready.set(address, coming);
  coming.catch(() => ready.delete(address));
  if (ready.size > 12) ready.delete(ready.keys().next().value);
  return coming;
}
// What is wanted of a page's file: its head, its tabs, its <main> and its scripts. The header and the
// footer, most of a short page, are here already, so they are not read a second time.
function wanted(html) {
  const cut = (from, to) => { const a = html.indexOf(from), b = html.indexOf(to, a); return a < 0 || b < 0 ? null : html.slice(a, b + to.length); };
  const parts = [html.slice(0, html.indexOf('>', html.indexOf('<body')) + 1), cut('<nav id="links"', '</nav>'), cut('<main id="page"', '</main>'), ...(html.match(/<script type="module"[^>]*><\/script>/g) ?? [])];
  return parts.includes(null) ? html : parts.join('');
}
function linkOf(e) {
  const a = e.target.closest?.('a[href]');
  if (!a || a.target || a.hasAttribute('download')) return null;
  const url = new URL(a.href);
  return isPage(url) && url.pathname + url.search !== shown ? url : null;
}
let resting = 0;
document.addEventListener('pointerover', (e) => {
  clearTimeout(resting);
  const url = linkOf(e);
  if (url) resting = setTimeout(() => get(url.pathname + url.search).catch(() => {}), 60);
});
document.addEventListener('pointerdown', (e) => { const url = linkOf(e); if (url) get(url.pathname + url.search).catch(() => {}); });

/* ---- where each page was left, kept with its place in the history ---- */
let writing = 0;
const note = () => { writing = 0; if (here() === shown && !(history.state?.depth === depth && history.state.y === Math.round(scrollY))) history.replaceState({ ...history.state, depth, y: Math.round(scrollY) }, ''); };
const noteNow = () => { clearTimeout(writing); note(); };
// Written once the scrolling has stopped: each writing is slow enough to be felt in the middle of it.
if ('onscrollend' in window) addEventListener('scrollend', note);
else addEventListener('scroll', () => { clearTimeout(writing); writing = setTimeout(note, 250); }, { passive: true });
// Left for another site or read again, the browser itself finds the place.
addEventListener('pagehide', () => { noteNow(); history.scrollRestoration = 'auto'; });
addEventListener('pageshow', (e) => { if (e.persisted) history.scrollRestoration = 'manual'; });

/* ---- folding: the parts of the new page below the screen wait until it has turned ---- */
const BOXES = 'section,article,.wrap,.read,.text,.tool,.stage,.leaf,.stack,.latest,.abr,.pjs,.fos';
function partsOf(box, found = []) {
  for (const part of box.children) {
    if (/^(SCRIPT|STYLE|TEMPLATE|ASIDE)$/.test(part.tagName) || part.id === 'journey') continue;   // the home page's walk folds its own (v2-home.js)
    if (part.matches(BOXES) && large(part)) partsOf(part, found); else found.push(part);
  }
  return found;
}
const heights = new Map();
let shut = [], tools = null;
const fold = (part, height) => { part.style.contentVisibility = 'hidden'; part.style.height = `${height}px`; };
const unfold = (part) => { part.style.contentVisibility = part.style.height = ''; };
const large = (part) => part.getElementsByTagName('*').length > 60;
const onScreen = (part) => { const { top, bottom } = part.getBoundingClientRect(); return top < innerHeight + 60 && bottom > -60; };
function openSeen() {
  for (let tries = 0; tries < 6 && shut.length; tries++) {
    // A tool's long list stays shut until the tool has put most of it away.
    const seen = shut.filter((part) => onScreen(part) && !(tools && large(part) && part.closest('.tool')));
    if (!seen.length) return;
    seen.forEach(unfold);
    shut = shut.filter((part) => !seen.includes(part));
  }
}
function openRest(page) {
  if (!page.isConnected) return;
  tools?.();
  // A few at a time, between whatever else the page is doing.
  for (let room = 60; room > 0 && shut.length;) { const part = shut.shift(); room -= 4 + part.getElementsByTagName('*').length; unfold(part); }
  if (shut.length) { later(() => openRest(page)); return; }
  folding(false);
  still(false);
  // The page is down and whole: whatever else moves (the logo, Pudge, the window's shutters) has waited for this.
  window.dispatchEvent(new Event('st:landed'));
}
const still = (on) => document.querySelector('.pspot')?.classList.toggle('still', on);
const later = (work) => (window.requestIdleCallback ? requestIdleCallback(work, { timeout: 300 }) : setTimeout(work, 30));
// Sooner than that for a visitor who scrolls or presses at once.
addEventListener('scroll', () => { if (shut.length) { tools?.(); openSeen(); } }, { passive: true });
for (const by of ['pointerdown', 'keydown']) addEventListener(by, () => tools?.(), { capture: true });
addEventListener('beforeprint', () => { shut.forEach(unfold); shut = []; });

// What was typed on a page is there again on the way back to it.
const typed = new Map();
const fields = (page) => [...page.querySelectorAll('input:not([type=checkbox],[type=radio])')];
function remember(page) {
  typed.set(shown, fields(page).map(({ value }) => value));
  if (whole()) heights.set(shown, { width: innerWidth, each: partsOf(page).map((part) => part.getBoundingClientRect().height) });
}

/* ---- the turn ---- */
const light = (path) => {
  for (const tab of links.children) {
    const own = tab.getAttribute('href'), on = own === path;
    if (on) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
  }
};
const HEAD = 'meta[name=description],meta[name=robots],meta[name^=twitter],meta[property],link[rel=canonical],script[type="application/ld+json"]';
function place(doc, { push, address, hash, y }) {
  const next = document.adoptNode(doc.getElementById('page')), old = document.getElementById('page');
  remember(old);
  pageOver();
  document.querySelector('dialog[open]')?.close();
  if (push) { depth += 1; history.pushState({ depth, y: 0 }, '', address + hash); }
  shown = address;
  document.title = doc.title;
  for (const old of document.head.querySelectorAll(HEAD)) old.remove();
  document.head.append(...[...doc.head.querySelectorAll(HEAD)].map((one) => document.importNode(one, true)));
  document.body.dataset.pageName = doc.body.dataset.pageName;
  light(doc.querySelector('#links [aria-current]')?.getAttribute('href'));
  const goal = hash && next.querySelector(`#${CSS.escape(decodeURIComponent(hash.slice(1)))}`);
  // Further down a page whose heights are not known, everything has to be laid out to find the place.
  const known = !push && heights.get(address)?.width === innerWidth ? heights.get(address).each : undefined, folds = !goal && (known || !y);
  // Folded before anything can ask where something stands, which would lay out the whole page.
  const all = folds ? partsOf(next) : [];
  // What a page opens with is on the screen anyway, and folding it would only lay it out twice.
  // (The home page opens with its walk, which is none of these.)
  const open = next.querySelector('#journey') ? 0 : 5;
  shut = all.filter((part, i) => i >= open || large(part));
  folding(folds);
  shut.forEach((part) => fold(part, 260));
  old.replaceWith(next);
  pagePlaced(!push);
  if (!push) fields(next).forEach((field, i) => {
    const was = typed.get(address)?.[i];
    if (was && was !== field.value) { field.value = was; field.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  // The way back: the parts' own heights, if the scripts have made the page what it was.
  if (known?.length === all.length) all.forEach((part, i) => { if (shut.includes(part)) part.style.height = `${known[i]}px`; });
  if (goal) goal.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: y ?? 0, behavior: 'instant' });
  // The page's tools set themselves up before the rest is opened, so that what they put away is
  // never laid out. One that stands low on the screen does so when the page is down.
  tools = () => { tools = null; window.dispatchEvent(new CustomEvent('st:placed', { detail: next })); };
  openSeen();
  if (!folds || !(next.querySelector('.tool')?.getBoundingClientRect().top > innerHeight * .6)) { tools(); openSeen(); }
  // A keyboard or a screen reader goes on from the top of the new page.
  next.tabIndex = -1;
  next.focus({ preventScroll: true });
  if (y) unfolded(() => { if (Math.abs(scrollY - y) > 2 && !moved) scrollTo({ top: y, behavior: 'instant' }); });
  moved = false;
  window.dispatchEvent(new CustomEvent('st:turned', { detail: { page: doc.body.dataset.pageName, address } }));
}
let moved = false;
for (const by of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(by, () => { moved = true; }, { passive: true });
async function turn(url, { push = true, y } = {}) {
  const n = ++turns, asked = url.pathname + url.search;
  if (push) { noteNow(); light(url.pathname); }
  let doc, address;
  try {
    const got = await get(asked);
    address = got.address;
    doc = new DOMParser().parseFromString(wanted(got.html), 'text/html');
    if (!doc.getElementById('page')) throw new Error(`no page at ${asked}`);
    // The new page's scripts; those already here are not run again.
    await Promise.all([...doc.querySelectorAll('script[type=module][src]')].map((s) => import(/* @vite-ignore */ s.getAttribute('src'))));
  } catch {
    if (n === turns) { if (push) location.assign(url); else location.reload(); }
    return;
  }
  if (n !== turns) return;
  history.scrollRestoration = 'manual';
  let page;
  const work = () => { place(doc, { push, address, hash: url.hash, y }); page = document.getElementById('page'); };
  const rest = () => {
    setTimeout(() => openRest(page), 250);
  };
  if (!document.startViewTransition || document.hidden) { work(); rest(); return; }
  still(true);
  const drawn = document.startViewTransition(work);
  drawn.finished.then(rest, rest);
  drawn.ready.catch(() => { /* the turn was skipped; the page is there all the same */ });
}

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const url = linkOf(e);
  if (!url) return;
  e.preventDefault();
  turn(url);
});
addEventListener('popstate', (e) => {
  depth = e.state?.depth ?? 0;
  if (here() !== shown) { turn(new URL(location.href), { push: false, y: e.state?.y }); return; }
  turns += 1;                      // a turn still on its way is not wanted any more
  light(document.querySelector('#links [aria-current]')?.getAttribute('href'));
  if (history.scrollRestoration === 'manual' && e.state?.y !== undefined) scrollTo({ top: e.state.y, behavior: 'instant' });
});

/* ---- for the other scripts ---- */
export const goTo = (address) => { const url = new URL(address, location.href); if (isPage(url) && url.pathname + url.search !== shown) turn(url); else location.assign(url); };
// Back within the site, if that is where the visitor came from.
export const cameFromSite = () => depth > 0 || (document.referrer.startsWith(`${location.origin}/`) && history.length > 1);
