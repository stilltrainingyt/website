/* Version 2's home page (step 47). Scrolling walks up to a carved window and through it, a greeting
   passes, then a notebook comes up, opens and turns a page at a time. Everything that moves with the
   scroll is a transform or an opacity, set only when it changes. The leaves' words are the page's
   own templates (V2Home.astro); the pictures on their left-hand pages were drawn ahead of time. */
import { onPage, unfolded, watch, wentBack, whole } from './v2-page.js';

onPage('#jh', (gone) => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const jh = $('#jh'), jw = $('#jw'), front = $('#front'), scene = $('.scene'), layers = $$('.ly'), hail = $('#hail'), card = $('.pin'), veil = $('#veil');
const wrap = $('#bookwrap'), book = $('#book'), marks = $('#marks'), nav = $('#leafnav'), journeyBox = $('#journey');
const say = JSON.parse(wrap.dataset.words), PAGES = JSON.parse(wrap.dataset.plates), leafWords = $$('template[data-leaf]').map((t) => t.innerHTML);
const narrow = matchMedia('(max-width:899px)');
let focus = { x: 0, y: 0, s: 5, dx: 0, k: 1, dy: 0 };

/* ---- the window: drawn from the size of the screen, three bays of two panes, or two on a phone ---- */
const window_ = () => {
  const { width: w, height: h } = { width: jh.clientWidth, height: jh.clientHeight }; if (w < 200 || h < 200) return;
  const small = w < 700, n = small ? 2 : 3, m = small ? 14 : Math.max(w >= 1340 ? 80 : 46, w * .045), X0 = m, X1 = w - m, eave = small ? 74 : h * .145, B = small ? 22 : 34, y1 = eave + 30 + B, y2 = small ? h * .5 : h - 140, side = small ? 22 : 36, col = small ? 14 : 24;
  const bw = (X1 - X0 - 2 * side - (n - 1) * col) / n, spring = y1 + Math.min(bw * .62, (y2 - y1) * .44), apex = y1 + 16, f = v => v.toFixed(1);
  const bays = [...Array(n)].map((_, i) => X0 + side + i * (bw + col));
  const arch = a => { const c = a + bw / 2, H = spring - apex, pt = []; for (let k = 0; k <= 4; k++) { const t = k / 4 * 1.22; pt.push([a + bw / 2 * (1 - Math.cos(t)) / (1 - Math.cos(1.22)) * .84, spring - H * .86 * Math.sin(t) / Math.sin(1.22)]); }
    let d = `M${f(a)} ${f(y2)}V${f(spring)}`; const arc = (p, q) => { const r = Math.hypot(q[0] - p[0], q[1] - p[1]) * .7; return `A${f(r)} ${f(r)} 0 0 1 ${f(q[0])} ${f(q[1])}`; };
    for (let k = 0; k < 4; k++) d += arc(pt[k], pt[k + 1]); const l = pt[4], R = pt.map(([x, y]) => [2 * c - x, y]);
    d += `Q${f(c - bw * .02)} ${f(l[1] - H * .03)} ${f(c)} ${f(apex)}Q${f(c + bw * .02)} ${f(l[1] - H * .03)} ${f(R[4][0])} ${f(R[4][1])}`; for (let k = 4; k > 0; k--) d += arc(R[k], R[k - 1]); return d + `V${f(y2)}Z`; };
  const mid = small ? 0 : 1, cx = bays[mid] + bw / 2, lo = spring - (spring - apex) * .35, cy = (lo + y2) / 2;
  focus = { x: cx, y: cy, s: 1.22 * Math.max(w / bw, h / (y2 - lo)), dx: cx - w / 2, k: small ? .5 : 1, dy: small ? y2 - 34 - h * .766 : 0 }; jh.style.setProperty('--bay', small ? (bw + col) * 2 + 'px' : '0px'); jh.style.setProperty('--sill', y2 + 'px');
  const S = 'stroke="var(--ink)"', rose = (x, y, r) => `<g transform="translate(${f(x)} ${f(y)})">${[...Array(12)].map((_, i) => `<ellipse cy="${-r * .66}" rx="${r * .17}" ry="${r * .34}" transform="rotate(${i * 30})" fill="var(--leaf)" ${S} stroke-width="1.8"/>`).join('')}<circle r="${r * .34}" fill="var(--ink)"/><circle r="${r * .18}" fill="var(--hot)"/></g>`;
  const pil = x => `<g><rect x="${f(x - col / 2)}" y="${f(spring)}" width="${col}" height="${f(y2 - spring)}" fill="var(--leaf)" ${S} stroke-width="3"/>${[-.2, .2].map(q => `<path d="M${f(x + col * q)} ${f(spring + 26)}V${f(y2 - 30)}" ${S} stroke-width="1.5"/>`).join('')}${[0, 1, 2].map(k => `<rect x="${f(x - col / 2 - 6 + k * 2)}" y="${f(spring - 4 + k * 8)}" width="${col + 12 - k * 4}" height="8" rx="4" fill="var(--leaf)" ${S} stroke-width="2.5"/><rect x="${f(x - col / 2 - 2 - k * 2)}" y="${f(y2 - 24 + k * 8)}" width="${col + 4 + k * 4}" height="8" rx="3" fill="var(--leaf)" ${S} stroke-width="2.5"/>`).join('')}</g>`;
  const rx = w * (small ? .3 : .2), c = w / 2, base = eave - 4, top = small ? 22 : 34;
  const kal = (x, y, k) => `<g transform="translate(${f(x)} ${f(y)}) scale(${k})" fill="var(--hot)" ${S} stroke-width="2"><path d="M-9 0h18l-4-6H-5z"/><circle cy="-12" r="8"/><path d="M-4-19h8L0-36z"/></g>`;
  const dome = (x, r, t) => `<path d="M${f(x - r)} ${f(base)}C${f(x - r * .98)} ${f(t + (base - t) * .25)} ${f(x - r * .35)} ${f(t + 5)} ${f(x)} ${f(t)}C${f(x + r * .35)} ${f(t + 5)} ${f(x + r * .98)} ${f(t + (base - t) * .25)} ${f(x + r)} ${f(base)}Z" fill="var(--leaf)" ${S} stroke-width="3.5"/>` + [-.7, -.42, -.15, .15, .42, .7].map(q => `<path d="M${f(x)} ${f(t + 2)}Q${f(x + r * q * 1.25)} ${f(t + (base - t) * .28)} ${f(x + r * q)} ${f(base)}" fill="none" ${S} stroke-width="1.5"/>`).join('') + kal(x, t + 1, small ? .6 : .8);
  const drops = Math.round((X1 - X0) / 26), dw = (X1 - X0 + 36) / drops;
  jw.setAttribute('viewBox', `0 0 ${w} ${h}`);
  jw.innerHTML = `<defs><pattern id="bd" width="${B}" height="${B}" patternUnits="userSpaceOnUse" x="${X0}" y="${eave + 30}"><g transform="scale(${B / 34})"><rect width="34" height="34" fill="var(--leaf)"/><path d="M0 0 17 17 0 34M34 0 17 17 34 34" fill="none" ${S} stroke-width="2"/><path d="M17 5q6 6 0 12q-6-6 0-12M17 29q6-6 0-12q-6 6 0 12M5 17q6-6 12 0q-6 6-12 0M29 17q-6-6-12 0q6 6 12 0" fill="var(--ink)"/><circle cx="17" cy="17" r="3.4" fill="var(--hot)"/><circle cx="0" cy="17" r="3" fill="var(--ink)"/><circle cx="34" cy="17" r="3" fill="var(--ink)"/></g></pattern>
  <pattern id="ja" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="var(--ink)"/><path d="M11 1 14 8 21 11 14 14 11 21 8 14 1 11 8 8Z" fill="var(--leaf)"/><circle r="3.4" fill="var(--leaf)"/><circle cx="22" r="3.4" fill="var(--leaf)"/><circle cy="22" r="3.4" fill="var(--leaf)"/><circle cx="22" cy="22" r="3.4" fill="var(--leaf)"/></pattern>
  <pattern id="sl" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H9" stroke="var(--rule)" stroke-width="2"/></pattern>
  <pattern id="gr" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="var(--paper)"/><path d="M0 .5H28M.5 0V28" stroke="var(--grid)"/></pattern>${bays.map((a, i) => `<clipPath id="b${i}"><path d="${arch(a)}"/></clipPath>`).join('')}</defs>
  <path d="M-60-60H${w + 60}V${h + 60}H-60Z${bays.map(arch).join('')}" fill-rule="evenodd" fill="url(#gr)"/>
  ${small ? '' : dome(X0 + (X1 - X0) * .13, w * .07, top + eave * .32) + dome(X1 - (X1 - X0) * .13, w * .07, top + eave * .32)}${dome(c, rx, top)}
  <path d="M${X0} ${eave}H${X1}V${y2}H${X0}Z${bays.map(arch).join('')}" fill-rule="evenodd" fill="var(--leaf)"/><path d="M${X0} ${y1}H${X1}V${y2}H${X0}Z${bays.map(arch).join('')}" fill-rule="evenodd" fill="url(#sl)"/><path d="M${X0} ${eave}H${X1}V${y2}H${X0}Z" fill="none" ${S} stroke-width="4"/>
  <rect x="${X0}" y="${eave + 30}" width="${X1 - X0}" height="${B}" fill="url(#bd)" ${S} stroke-width="3"/>
  ${bays.map((a, i) => `<g clip-path="url(#b${i})">${[0, 1].map(k => `<g class="shutter${i === mid ? ' mid' : ''}" style="transform-origin:${f(k ? a + bw : a)}px 0"><rect x="${f(a + k * bw / 2)}" y="${y1}" width="${f(bw / 2)}" height="${f(y2 - y1)}" fill="url(#ja)" ${S} stroke-width="8"/></g>`).join('')}${[0, 1].map(k => `<g class="${i === mid ? 'sash' : ''}" style="transform-origin:${f(k ? a + bw : a)}px 0"><path d="M${f(a + k * bw / 2)} ${f(spring + 12)}h${f(bw / 2)}" ${S} stroke-width="11"/><path d="M${f(a + k * bw / 2)} ${f(spring + 12)}h${f(bw / 2)}" stroke="var(--leaf)" stroke-width="5"/></g>`).join('')}</g><path d="${arch(a)}" fill="none" ${S} stroke-width="5"/>`).join('')}
  ${[X0 + side / 2, ...bays.slice(1).map(a => a - col / 2), X1 - side / 2].map(pil).join('')}
  ${bays.slice(1).map(a => rose(a - col / 2, y1 + (small ? 20 : 34), small ? 18 : 32)).join('')}
  <path d="M${X0 - 4} ${eave - 6}H${X1 + 4}L${X1 + 18} ${eave + 18}H${X0 - 18}Z" fill="var(--leaf)" ${S} stroke-width="3.5"/>${[...Array(drops)].map((_, i) => `<path d="M${f(X0 - 18 + i * dw)} ${f(eave + 18)}q${f(dw / 2)} 24 ${f(dw)} 0z" fill="${i % 2 ? 'var(--leaf)' : 'var(--ink)'}" ${S} stroke-width="2"/>`).join('')}
  <rect x="${X0 - 18}" y="${y2}" width="${X1 - X0 + 36}" height="14" fill="var(--leaf)" ${S} stroke-width="3.5"/><rect x="${X0 - 8}" y="${y2 + 14}" width="${X1 - X0 + 16}" height="${small ? 26 : 44}" fill="url(#ja)" ${S} stroke-width="3.5"/><rect x="${X0 - 18}" y="${y2 + (small ? 40 : 58)}" width="${X1 - X0 + 36}" height="12" fill="var(--leaf)" ${S} stroke-width="3.5"/>
  ${[...Array(drops)].map((_, i) => `<path d="M${f(X0 - 18 + i * dw)} ${f(y2 + (small ? 52 : 70))}q${f(dw / 2)} 30 ${f(dw)} 0z" fill="${i % 2 ? 'var(--ink)' : 'var(--leaf)'}" ${S} stroke-width="2"/>`).join('')}`;
};
/* ---- the notebook. Wide screens: an open book, bound down the middle. Phones: a pocket notebook, bound across the top ---- */
const shape = () => (innerWidth < 900 ? 'p' : innerWidth < 1200 ? 't' : 'a');
const SIZES = { p: [1000, 800], t: [1000, 1520], a: [1000, 1080], pc: [1000, 1280], ac: [1000, 1000] };
const picture = (name, size, alt) => { const el = document.createElement('img'); el.className = 'frm'; [el.width, el.height] = SIZES[size]; el.decoding = 'async'; el.src = `/images/v2/n-${name}.webp`; el.alt = alt; return el.outerHTML; };
const N = PAGES.length, plate = (i) => picture(shape() + i, shape(), PAGES[i].plate), words = (i) => `<div class="wd">${leafWords[i]}</div>`;
const cover = () => { const kind = shape() === 'p' ? 'pc' : 'ac'; return `<div class="cloth">${picture(kind, kind, say.coverAlt)}<p><b>StillTraining</b><span>${say.cover}</span></p></div>`; };
let leaves = [], dims = [], stacks = [], sashes = [], shutters = [], base = null, height = 0, width = 0, start = 0, shown = -2, spread = 0;
function bindBook() {
  const face = (kind, inside) => `<div class="side ${kind}">${inside}<i class="dim"></i></div>`, holes = '<i class="holes"></i>', trim = '<i class="trim"></i>';
  book.innerHTML = narrow.matches
    ? [face('lid', cover()), ...PAGES.map((_, i) => face('paper', `<div class="up">${plate(i)}</div>${words(i)}`))].map((f) => `<div class="lf">${f}</div>`).join('') + '<div class="wire"></div>'
    : `<i class="stk a"></i><i class="stk b"></i>${face('paper base', holes + trim)}${[...Array(N + 1)].map((_, i) => `<div class="lf">${i ? face('paper rt', holes + trim + words(i - 1)) : face('lid rt', cover())}${i < N ? face('paper lt', holes + plate(i)) : ''}</div>`).join('')}<div class="spine"></div>`;
  leaves = $$('.lf', book);
  dims = leaves.map((leaf) => $$('.dim', leaf));
  stacks = $$('.stk', book);
  base = $('.base', book);
  shown = -2;
  marks.replaceChildren(...PAGES.map(({ mark }, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.textContent = mark; return b; }));
}

/* ---- the timetable, in screens of scrolling ---- */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t), span = (v, a, b) => ease(clamp((v - a) / (b - a)));
const T = { zoom: [.04, 1.25], hail: [1.05, 1.25, 1.6, 1.8], rise: [1.65, 2.1], open: [2.32, 2.68], first: 2.68, stay: .38, turn: .3 };
const turnAt = (i) => T.first + T.stay + (i - 1) * (T.stay + T.turn), END = turnAt(N - 1) + T.turn + T.stay;
const go = (i) => scrollTo({ top: start + (i ? turnAt(i) + T.turn + .06 : T.first + .06) * height, behavior: 'smooth' });
// Sets a style only when it changes, so a still thing costs the browser nothing.
const put = (el, name, value) => {
  const text = String(value), kept = el.put ??= {};
  if (kept[name] === text) return;
  kept[name] = text;
  if (name[0] === '-') el.style.setProperty(name, text); else el.style[name] = text;
};
let past = false;
function journey() {
  if (!height) return;
  const at = (scrollY - start) / height;
  if (at > END + 1 && past) return;          // the whole walk is above the screen
  past = at > END + 1;
  const v = clamp(at, 0, END), W = width, H = height;
  // Walking up to the window: equal steps of scrolling multiply its size equally, so the speed feels even.
  const z = clamp((v - T.zoom[0]) / (T.zoom[1] - T.zoom[0])), s = focus.s ** z, near = ease(z);
  // Hidden without restyling all that is in it, as `visibility` would. The parts after it are laid
  // out as the page loads and wait off the screen or clear, so none is laid out during the walk.
  put(front, 'contentVisibility', z < 1 ? 'visible' : 'hidden');
  if (card.inert !== z > .5) card.inert = z > .5;
  put(front, 'transform', `translate(${focus.x * (1 - s) + (W / 2 - focus.x) * near}px,${focus.y * (1 - s) + (H / 2 - focus.y) * near}px) scale(${s})`);
  jh.classList.toggle('walking', z > 0);
  for (const one of sashes) put(one, 'transform', z ? `scaleX(${clamp(1 - z * 5)})` : '');
  for (const one of shutters) put(one, 'transform', z ? `scaleX(${.13 * clamp(1 - z * 2.5)})` : '');
  // Near things grow faster than far ones.
  const far = clamp((v - T.first) / (END - T.first)), walk = near + far * .22;
  put(scene, 'transform', `translate(calc(-50% + ${focus.dx * (1 - near)}px),${focus.dy * (1 - near)}px) scale(${focus.k + (1 - focus.k) * near})`);
  for (const layer of layers) put(layer, 'transform', `translateX(${(layer.dataset.x || 0) * (near + far * .3)}%) scale(${1 + layer.dataset.k * walk})`);
  const h = T.hail, comes = span(v, h[0], h[1]), leavesAt = span(v, h[2], h[3]);
  put(hail, 'opacity', comes * (1 - leavesAt));
  put(hail, 'transform', `translateY(${(1 - comes) * 50 - leavesAt * 60}px)`);
  // The notebook comes up, opens, and turns a page at a time.
  const up = span(v, ...T.rise), op = span(v, ...T.open), flat = narrow.matches;
  put(wrap, 'transform', `translateY(${(1 - up) * 105}%)`);
  put(book, 'transform', flat ? 'none' : `translateX(${-25 * (1 - op)}%)`);
  const turns = [op, ...[...Array(N - 1)].map((_, i) => span(v, turnAt(i + 1), turnAt(i + 1) + T.turn))], done = turns.filter((t) => t >= 1).length;
  spread = turns.slice(1).filter((t) => t > .5).length;
  leaves.forEach((leaf, i) => {
    const a = turns[i] || 0;
    put(leaf, 'opacity', (flat ? i < done : i < done - 1) || i > done + 1 ? 0 : 1);
    put(leaf, 'transform', flat ? `rotateX(${a * 176}deg)` : `rotateY(${-a * 180}deg)`);
    put(leaf, 'zIndex', a > .5 ? i + 1 : 40 - i);
    for (const dim of dims[i]) put(dim, 'opacity', (Math.sin(a * Math.PI) * .28).toFixed(3));
  });
  if (base) put(base, 'opacity', +(op > .02));
  book.classList.toggle('flat', op > .97);
  put(veil, 'opacity', up * .62);
  for (const stack of stacks) put(stack, '--gone', spread);
  for (const part of [marks, nav]) put(part, 'opacity', op);
  const now = op > .5 ? spread : -1;
  if (shown !== now) { shown = now; clearTimeout(telling); telling = setTimeout(tell, 60); }
}
// Which page is open, for the buttons, the bookmarks and the keyboard: only the open leaf can be
// used. Told a moment after the leaf has passed upright, so the two do not share a frame.
let telling = 0;
function tell() {
  leaves.forEach((leaf, i) => { const off = i !== shown + 1 || shown < 0; if (leaf.inert !== off) leaf.inert = off; });
  for (const part of [marks, nav]) if (part.inert !== shown < 0) part.inert = shown < 0;
  $$('button', marks).forEach((b, i) => b.setAttribute('aria-current', String(i === spread)));
  $('#pn').textContent = say.page.replace('{at}', spread + 1).replace('{of}', N);
  $('#pb').disabled = !spread;
  $('#pf').textContent = spread === N - 1 ? say.again : say.next;
}

let bound = '';
function measure() {
  if (jh.clientHeight === height && jh.clientWidth === width && bound === shape()) return;
  height = jh.clientHeight;
  width = jh.clientWidth;
  if (!height) return;
  start = journeyBox.getBoundingClientRect().top + scrollY - 74;
  // The notebook is well below: a page that has just been turned to binds it once the turn is over.
  const bind = () => { if (gone.aborted || bound === shape()) return; bound = shape(); bindBook(); past = false; journey(); };
  if (wentBack()) bind(); else unfolded(bind);
  if (!whole()) { hail.style.contentVisibility = 'hidden'; unfolded(() => { hail.style.contentVisibility = ''; }); }
  window_();
  sashes = $$('.sash', jw);
  shutters = $$('.shutter.mid', jw);
  past = false;
  journey();
}
marks.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(Number(b.dataset.i)); });
$('#pf').addEventListener('click', () => go(spread === N - 1 ? 0 : spread + 1));
$('#pb').addEventListener('click', () => go(spread - 1));
$('#enter').addEventListener('click', () => go(0));
measure();
watch(gone, new ResizeObserver(measure)).observe(jh);
addEventListener('scroll', journey, { passive: true, signal: gone });
unfolded(() => setTimeout(() => jh.classList.add('open'), 350));
});
