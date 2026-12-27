import fs from 'node:fs';
import path from 'node:path';
import { designHtml, styleBlocks, tokenBlocks, type Edition } from './materials';

// The design's CSS and scripts as the site carries them (src/styles, src/scripts), and the
// complete list of what differs from design-reference/. port.spec.ts checks the site's
// files against exactly this; nothing else may differ.

// The edition switch: the desktop edition from 900 px, the pocket edition below.
export const DESKTOP_FROM = '(min-width:900px)';

// ---------------------------------------------------------------------------
// CSS

// Each design file's three token blocks live in src/styles/tokens.css (step 2), and the
// reduced-motion blocks come out (CLAUDE.md, allowed change 1). Everything else is as written.
export function reducedMotionBlocks(css: string): string[] {
  const found: string[] = [];
  for (const m of css.matchAll(/@media \(prefers-reduced-motion:reduce\)\{/g)) {
    let depth = 0;
    for (let i = m.index; i < css.length; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}' && --depth === 0) {
        found.push(css.slice(m.index, i + 1));
        break;
      }
    }
  }
  return found;
}

export function portedCss(edition: Edition): string {
  let css = styleBlocks(designHtml(edition)).design;
  for (const block of [...tokenBlocks(css), ...reducedMotionBlocks(css)]) {
    if (css.split(block).length !== 2) throw new Error(`${edition}: a block to remove is not there exactly once`);
    css = css.replace(block, '');
  }
  for (const change of CSS_CHANGES.filter((c) => c.edition === edition)) {
    if (css.split(change.from).length !== 2) throw new Error(`${edition}: "${change.from}" is not in the CSS exactly once`);
    css = css.replace(change.from, change.to);
  }
  return css + speedCss(edition);
}

// Rules given a second selector, each your decision. Pocket styles a text field only inside the
// torn slip (.under input); its search box (step 7) is a .field form, as the desktop's slip form
// is, and takes the same declarations. No value changes, and no page drawn before step 7 has a
// .field, so every screenshot stays as it was.
export const CSS_CHANGES: { edition: Edition; from: string; to: string; why: string }[] = [
  { edition: 'pocket', from: '.under input{', to: '.under input,.field input{', why: 'your decision, step 7: pocket\'s search field drawn as its slip field' },
  { edition: 'pocket', from: '.under input:focus-visible{', to: '.under input:focus-visible,.field input:focus-visible{', why: 'your decision, step 7: and focused as it' },
  // Speed (CLAUDE.md, allowed change 4, step 14): a rule no page draws. No element in the design
  // files, the site or any design-sample site has a .corner inside a .card, so the browser parses
  // and matches it for nothing. 169 bytes of the desktop stylesheet; the saving at 4x CPU
  // slowdown is below what the speed test can tell apart from run to run.
  // Speed (CLAUDE.md, allowed change 4, step 41): the page turning out let presses through to the page
  // under it, a value every element on it inherits, so starting the turn restyled the whole home page.
  // Without it the turn restyles only the page's own box. For the 0.6 s it turns, a press on the old
  // page now lands on that page. Measured at 4x CPU slowdown, desktop 1440 px, 11 turns each,
  // alternated, with the other step 41 changes: styles 118 to 61 ms a turn, all the turn's work 386
  // to 307 ms. On a busier laptop, 6 turns each: 208 to 89 and 583 to 451; phone 135 to 44 and 445 to 398.
  { edition: 'desktop', from: 'z-index:5; pointer-events:none; animation:turnout', to: 'z-index:5; animation:turnout', why: 'allowed change 4, step 41: starting a turn no longer restyles everything on the page that leaves' },
  { edition: 'pocket', from: 'z-index:5; pointer-events:none; animation:turnout', to: 'z-index:5; animation:turnout', why: 'allowed change 4, step 41: the same' },
  { edition: 'desktop', from: '.card .corner{position:absolute; right:0; bottom:0; width:34px; height:34px;\n  background:var(--well); border-left:3px solid var(--ink); border-top:3px solid var(--ink)}\n', to: '', why: 'allowed change 4, step 14: a rule nothing draws' },
];

// Speed (CLAUDE.md, allowed change 4, step 5). The scroll effects write these values on every
// frame of a scroll, each onto the one element that reads it: the leaf's tilt (--lx, --lz), the
// binding's wire (--wire) and Echo's drift (--s). A custom property inherits unless declared
// otherwise, so each write restyled everything inside that element as well. Declared
// non-inherited, a write restyles only the element. Each starts from the fallback every var()
// in the CSS gives it, so nothing draws differently. Measured on the home page at 4x CPU
// slowdown, desktop 1440 px, with the change to --c below: long tasks while scrolling 22-47 to
// 1-6, main-thread work 598-724 to 300-342 ms per second of scrolling.
export const SPEED_PROPERTIES: Record<Edition, { name: string; syntax: string; initial: string }[]> = {
  desktop: [
    { name: '--lx', syntax: '<angle>', initial: '0deg' },
    { name: '--lz', syntax: '<length>', initial: '0px' },
    { name: '--wire', syntax: '<number>', initial: '0' },
    { name: '--s', syntax: '<number>', initial: '0' },
    { name: '--p', syntax: '<number>', initial: '1' },
  ],
  pocket: [
    { name: '--wire', syntax: '<number>', initial: '0' },
    { name: '--s', syntax: '<number>', initial: '0' },
    { name: '--p', syntax: '<number>', initial: '1' },
  ],
};

// Speed (CLAUDE.md, allowed change 4, step 41): a leaf's lift, --p, was handed down to everything on
// the leaf, up to 224 elements restyled on each frame of a scroll. Only the leaf, the line under its
// heading and the about page's swatches read it, so it is written onto those (putP below) and handed
// down no further than from a heading to its line. Measured with the scrolling change below.
export const P_READERS: Record<Edition, string> = { desktop: 'h1,h2,.sw', pocket: 'h1,h2' };
export const P_LINES = 'h1::after,h2::after{--p:inherit}\n';

// Speed (CLAUDE.md, allowed change 4, step 38). While the page scrolls, and only then, two things
// are drawn a cheaper way. The grain's blend made the graphics chip read the whole screen back on
// every frame. Multiplying by a grey of strength a is the same as inking black at a(1 - grey), and
// screening by it the same as white at a x grey, so the grain is drawn as that ink, laid on plainly:
// within 1 or 2 shades of 255, all of it rounding. And a leaf that keeps its insides in 3D has every
// card on it sorted and drawn as its own layer in depth; nothing on a leaf stands off it directly, so
// a flat leaf looks the same, but for the smoothing of its letters' edges. At rest both are the
// design's own, so no screenshot changes. Measured at 1x, 1707 px wide at 1.5 times the pixels, in a
// window on this laptop's Intel UHD graphics (165 Hz), wheel-scrolled at 2000 px a second,
// six runs each, alternated, the middle one: the home page went from 69 to 91 frames drawn a second
// and the models page from 76 to 101, where the leaves had moved only 6 times a second and now move
// 39. At 4x CPU slowdown, four runs each: 70 to 91 and 79 to 106 frames, the slowest 5% of the
// leaves' movements from 246 to 82 ms apart and from 1927 to 138.
// Pocket has none: it already draws every frame (164 a second).
const WHILE_SCROLLING = `
/* speed (allowed change 4): while the page scrolls, the grain is inked on rather than blended, and a leaf is one flat sheet */
.scrolling .grain{mix-blend-mode:normal; background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0' result='g'/%3E%3CfeColorMatrix type='luminanceToAlpha' color-interpolation-filters='sRGB' result='l'/%3E%3CfeComposite in='g' in2='l' operator='out'/%3E%3CfeColorMatrix color-interpolation-filters='sRGB' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E")}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]).scrolling .grain{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0' result='g'/%3E%3CfeColorMatrix type='luminanceToAlpha' color-interpolation-filters='sRGB' result='l'/%3E%3CfeComposite in='g' in2='l' operator='in'/%3E%3CfeColorMatrix color-interpolation-filters='sRGB' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E")}}
:root[data-theme="dark"].scrolling .grain{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0' result='g'/%3E%3CfeColorMatrix type='luminanceToAlpha' color-interpolation-filters='sRGB' result='l'/%3E%3CfeComposite in='g' in2='l' operator='in'/%3E%3CfeColorMatrix color-interpolation-filters='sRGB' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E")}
.scrolling .leaf{transform-style:flat}
`;

export const speedCss = (edition: Edition): string => '\n/* speed (allowed change 4): set on every frame of a scroll and read only where set */\n'
  + SPEED_PROPERTIES[edition].map((p) => `@property ${p.name}{syntax:"${p.syntax}"; inherits:false; initial-value:${p.initial}}\n`).join('')
  + P_LINES
  + (edition === 'desktop' ? WHILE_SCROLLING : '');

// The export wrapper's own small stylesheet, the same in both files.
export const wrapperCss = (): string => styleBlocks(designHtml('desktop')).wrapper;

// ---------------------------------------------------------------------------
// Scripts

// The site's three scripts: each edition's own, and the page router both editions share.
export type Script = Edition | 'router';
export const SCRIPTS: Script[] = ['desktop', 'pocket', 'router'];

const scriptBlocks = (edition: Edition) => [...designHtml(edition).matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const isRouter = (js: string) => js.includes('window.stGo=');

// Each edition's scripts in the design's order, without the page router; or the router, which
// is the last script of both files and the same in each.
export function designScripts(script: Script): string {
  if (script !== 'router') return scriptBlocks(script).filter((js) => !isRouter(js)).join('');
  const [desktop, pocket] = (['desktop', 'pocket'] as const).map((e) => scriptBlocks(e).filter(isRouter));
  if (desktop.length !== 1 || pocket.length !== 1 || desktop[0] !== pocket[0]) throw new Error('expected one page router, the same in both design files');
  return desktop[0];
}

export type Change = { script: Script; from: string; to: string; times: number; why: string };

const REDUCE = 'var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;';

// Step 4 (your decision): the router's page-showing code (paint, jump, show) stays as written,
// and the parts that turned pages by #hash give way to the site's addresses. The design's go
// function becomes the block between these two lines of src/scripts/router.js, the site's own
// code; its hashchange listener becomes a popstate listener, so Back and Forward replay the
// turn; and its start-up shows the file's own page, at the entry its address names.
export const ADDRESS_BLOCK = {
  open: "  /* ---- every page has its own address (the site's own code, step 4) ---- */\n",
  close: '  /* ---- end of the addresses ---- */\n',
};

export function addressBlock(): string {
  const js = fs.readFileSync(path.resolve('src/scripts/router.js'), 'utf8');
  const open = js.indexOf(ADDRESS_BLOCK.open);
  const close = js.indexOf(ADDRESS_BLOCK.close);
  if (open < 0 || close < open || js.indexOf(ADDRESS_BLOCK.open, open + 1) >= 0) throw new Error('router.js: expected one address block');
  return js.slice(open, close + ADDRESS_BLOCK.close.length);
}

const ROUTER_GO = `  function go(route,then){
    if((location.hash||"").slice(1)===route){show(route,then);return;}
    pendingThen=then||null; location.hash=route;
  }
`;
const ROUTER_HASHCHANGE = `  window.addEventListener("hashchange",function(){var r=(location.hash||"").slice(1)||"home"; var th=pendingThen; pendingThen=null;
    if(!pages[r]&&document.getElementById(r)&&pages.home.contains(document.getElementById(r))){show("home",r);return;}
    show(r,th);});
`;
const ROUTER_START = `  if(!start)show("home");
  else if(pages[start])show(start);
  else if(document.getElementById(start)&&pages.home.contains(document.getElementById(start)))show("home",start);
  else show("missing");
`;

// The home page's sections (step 5): the lines that open and close each one's function, and the
// scroll effects' lines that move the home page's parts.
const FIND = '  var $=function(id){return scope.querySelector("#"+id);};\n';
const FIND_ALL = '  var $=function(id){return scope.querySelector("#"+id);}, all=function(s,c){return Array.prototype.slice.call((c||scope).querySelectorAll(s));};\n';
const opens = (name: string, key: string, find = FIND) => `  function ${name}(scope){\n${find}  if(!$("${key}"))return;\n`;
const closes = (name: string) => `  }\n  ${name}(document); window.addEventListener("st:placed",function(e){${name}(e.detail);});\n`;
const ECHO = { desktop: '  /* ---- Echo: one more episode ---- */\n', pocket: '  /* Echo */\n' };
const ECHO_END = '  echoBtn.addEventListener("animationend",function(){echoBtn.classList.remove("go");});\n';
const DECK = '    var d=deck.getBoundingClientRect();\n    deck.style.setProperty("--pd",ease(clamp((vh-d.top)/(vh*0.42))).toFixed(3));\n'
  + '    var cr=cover.getBoundingClientRect();\n    echo.style.setProperty("--s",clamp(-cr.top/Math.max(1,cr.height)).toFixed(3));\n';
const COVER = '      var cr=cover.getBoundingClientRect(); echoWrap.style.setProperty("--s",clamp(-cr.top/Math.max(1,cr.height)).toFixed(3));\n';

// Speed (CLAUDE.md, allowed change 4, step 5): each leaf's --c, which drifts its tape, rings,
// notes and other parts as it crosses the screen, is written onto those parts, the only ones
// that read it, instead of the whole leaf, so a scroll restyles them rather than everything on
// the leaf. The parts are the classes the edition's CSS reads var(--c) on (port.spec.ts checks
// the list against the CSS). The leaf keeps --p, which it reads itself.
export const C_READERS: Record<Edition, string> = {
  desktop: '.washi,.ring,.ribbon,.clipart,.pencil,.note,.scrapwrap,.pad,.plot',
  pocket: '.washi',
};
const RUN = '  function run(){\n    queued=false;\n';

// The episodes page's log (step 8): the line that opens each edition's section, and its last line.
const LOG = { desktop: '  /* ---- the log: filter by track, stamp what you want to watch ---- */\n', pocket: '  /* log */\n' };
const LOG_END = {
  desktop: '      logRows.forEach(function(tr){tr.hidden=!(want==="all"||tr.getAttribute("data-track").indexOf(want)===0);});\n    });\n  });\n',
  pocket: '    eps.forEach(function(el){el.hidden=!(want==="all"||el.getAttribute("data-track").indexOf(want)===0);});});});\n',
};
// The episode page's chapters (step 8): the section's last lines; and the router's click handler.
const CHAPTERS_END = '      pbar.style.setProperty("--at",(secs(t)/secs("13:45")*100).toFixed(1)+"%");\n    });\n  });\n';
// The subscribe page's slip and the about page's stamp (step 10).
const TEAR = {
  desktop: '  /* ---- the tear ---- */\n  var box=document.getElementById("tearbox"),\n      coupon=document.getElementById("coupon"),\n      layer=document.getElementById("tearlayer"),\n'
    + '      tearBtn=document.getElementById("tearBtn"),\n      said=document.getElementById("said"),\n      email=document.getElementById("email");\n',
};
const TAPE = { desktop: '  /* ---- tape the slip back on ---- */\n  $("tapeBtn").addEventListener("click",function(){\n' };
const TAPE_SAID = {
  desktop: '    $("said").textContent=""; $("tearBtn").focus({preventScroll:true});\n  });\n',
  pocket: '  $("tapeBtn").addEventListener("click",function(){box.classList.remove("torn");box.classList.remove("arming");said.textContent="";});\n',
};
const STAMP_END = { pocket: '    if(e.isIntersecting){stamp.classList.remove("inked");void stamp.offsetWidth;stamp.classList.add("inked");}});},{threshold:0.9}).observe(stamp);}\n' };
// The design's script from the line `start` to the first `end` after it, `end` not included.
function designBetween(script: Script, start: string, end: string): string {
  const js = designScripts(script);
  const at = js.indexOf(start);
  if (at < 0 || js.indexOf(start, at + 1) >= 0) throw new Error(`${script}: expected one ${JSON.stringify(start)}`);
  return js.slice(at, js.indexOf(end, at));
}
const ROUTER_CLICK = '    e.preventDefault(); go(t.getAttribute("data-route"),t.getAttribute("data-then"));\n';
const putC = (edition: Edition) => '  /* speed (allowed change 4): a leaf\'s --c goes onto the parts that read it */\n'
  + '  var readsC=new WeakMap();\n'
  + '  function putC(leaf,v){\n'
  + '    var parts=readsC.get(leaf);\n'
  + `    if(!parts){parts=leaf.querySelectorAll("${C_READERS[edition]}"); readsC.set(leaf,parts);}\n`
  + '    for(var k=0;k<parts.length;k++)parts[k].style.setProperty("--c",v);\n'
  + '  }\n';
// Step 41: a leaf's --p, onto the leaf and the parts P_READERS names.
const putP = (edition: Edition) => '  /* speed (allowed change 4): a leaf\'s --p goes onto the parts that read it, and only when it changes */\n'
  + '  var readsP=new WeakMap();\n'
  + '  function putP(leaf,v){\n'
  + '    if(leaf.style.getPropertyValue("--p")===v)return;\n'
  + '    var parts=readsP.get(leaf);\n'
  + `    if(!parts){parts=leaf.querySelectorAll("${P_READERS[edition]}"); readsP.set(leaf,parts);}\n`
  + '    leaf.style.setProperty("--p",v);\n'
  + '    for(var k=0;k<parts.length;k++)parts[k].style.setProperty("--p",v);\n'
  + '  }\n';
const P_WHY = 'allowed change 4, step 41: each leaf\'s --p goes onto the parts that read it, so a scroll restyles only them';
const SPEED_WHY = 'allowed change 4: each leaf\'s --c goes onto the parts that read it, so a scroll restyles only them';

// The binding and the reading-progress bar move on every frame of a scroll, and had no layers of
// their own, so each move painted far more than the part; the graphics chip could not keep up,
// and the leaves, moved by the same script, fell behind the page: the jitter. They now have layers
// while the page scrolls and give them up when it stops, because a layer left on draws the rings'
// edges a little differently at rest, which the screenshots showed. A browser without scrollend
// keeps the design's way. Measured on the home page, desktop 1440 px, in a window on this laptop's
// Intel UHD graphics (165 Hz). At 4x CPU slowdown, two runs each: the script's movements reaching
// the screen rose from 12 to 19-20 a second, and the slowest 5% of frames fell from 103 to 61-67 ms.
// At 1x, four runs each: from 14-17 to 50-59 a second, and from 61-85 to 30 ms. Pocket has
// none: it kept up already (124-136 a second), and layers saved it nothing.
// Step 41: a scroll made of many small ones (a wheel's notches, keys, a script) ends after each, so the
// page left and entered its scrolling state on every frame and restyled every leaf twice. It now rests
// 0.12 s after the last one ends, and a lone jump never enters it: painted once in that state, Chrome
// drew some edges a shade differently afterwards. Measured with --p above at 4x CPU slowdown, desktop 1440 px,
// alternated, long tasks while scrolling at the median: 7 to 1 in four runs each, before the lone jump
// was set apart, and 36 to 22 in six runs each as it stands, on a busier laptop.
const SCROLL_LISTENERS = '  window.addEventListener("scroll",ask,{passive:true});\n  window.addEventListener("resize",ask,{passive:true});\n  run();\n';
const LAYERS = `  /* speed (allowed change 4): while the page scrolls, the binding and the progress bar have layers of their own */
  var layered=[bind,frame.querySelector(".prog")], lastY=window.scrollY;
  function layers(on){layered.forEach(function(el){el.style.willChange=on?"transform":"";}); document.documentElement.classList.toggle("scrolling",on);}
  if("onscrollend" in window){
    var resting=0, moves=0;
    window.addEventListener("scroll",function(){
      if(window.scrollY===lastY)return;
      lastY=window.scrollY; clearTimeout(resting);
      if(++moves===2)layers(true);
    },{passive:true});
    window.addEventListener("scrollend",function(){
      clearTimeout(resting);
      resting=setTimeout(function(){if(moves>1)layers(false);moves=0;},120);
    });
  }
`;

// Step 14: the line the turned card's focus follows on pocket, and the lines that move it.
const FOCUS_AT_HALF_TURN = (indent: string) => `${indent}var face=f?back:front, t=face.querySelector("[data-flip]");\n`
  + `${indent}if(t)face.addEventListener("transitionend",function shown(ev){if(ev.target!==face||ev.propertyName!=="visibility")return; face.removeEventListener("transitionend",shown); if(card.classList.contains("flipped")===f)t.focus({preventScroll:true});});\n`;
const POCKET_FLIP = '      if(f){front.setAttribute("inert","");back.removeAttribute("inert");} else {back.setAttribute("inert","");front.removeAttribute("inert");}\n';

// Every changed line. `times` is how often `from` occurs in the script.
export const SCRIPT_CHANGES: Change[] = [
  { script: 'desktop', from: REDUCE, to: 'var reduce=false;', times: 2, why: 'allowed change 1: reduce is always off' },
  { script: 'desktop', from: '  if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;\n', to: '', times: 1, why: 'allowed change 1: the scroll effects no longer stop for reduced motion' },
  { script: 'desktop', from: 'behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"', to: 'behavior:"smooth"', times: 1, why: 'allowed change 1: folders always scroll smoothly' },
  { script: 'desktop', from: '  var deck=document.getElementById("deck"),', to: '  var frame=document.querySelector(".frame");\n  var deck=document.getElementById("deck"),', times: 1, why: 'allowed change 2: the scroll value goes on the frame' },
  { script: 'desktop', from: 'root.style.setProperty("--sp",', to: 'frame.style.setProperty("--sp",', times: 1, why: 'allowed change 2: the scroll value goes on the frame' },
  { script: 'desktop', from: 'try{var s=localStorage.getItem("st-theme");', to: 'try{var s=JSON.parse(localStorage.getItem("st-theme"));', times: 1, why: 'paper choice kept in pocket\'s format (your decision, step 3)' },
  { script: 'desktop', from: 'try{localStorage.setItem("st-theme",next);}', to: 'try{localStorage.setItem("st-theme",JSON.stringify(next));}', times: 1, why: 'paper choice kept in pocket\'s format (your decision, step 3)' },
  { script: 'pocket', from: REDUCE, to: 'var reduce=false;', times: 1, why: 'allowed change 1: reduce is always off' },
  { script: 'pocket', from: '  var leaves=all("[data-leaf]"), cover=$("cover"), echoWrap=$("echoWrap"), wire=$("wire"), queued=false;\n', to: '  var leaves=all("[data-leaf]"), cover=$("cover"), echoWrap=$("echoWrap"), wire=$("wire"), queued=false;\n  var frame=document.querySelector(".frame");\n', times: 1, why: 'allowed change 2: the scroll value goes on the frame' },
  { script: 'pocket', from: 'root.style.setProperty("--sp",', to: 'frame.style.setProperty("--sp",', times: 1, why: 'allowed change 2: the scroll value goes on the frame' },
  // Step 4 (your decision): the design's scripts find each page's parts once, when the file
  // loads, so a page a turn places would be missed. Each section that finds a page's parts
  // becomes a function, run for the whole file at load and again, looking only inside it, for
  // each page placed ("st:placed", from router.js); the scroll effects find their leaves again.
  // The code inside each section stays as written.
  ...[
    ['  window.addEventListener("resize",function(){rings();onScroll();},{passive:true});\n  frame();\n',
      '  window.addEventListener("resize",function(){rings();onScroll();},{passive:true});\n  frame();\n  window.addEventListener("st:placed",function(){leaves=Array.prototype.slice.call(document.querySelectorAll("[data-leaf]"));frame();});\n'],
    ['    var tilts=Array.prototype.slice.call(document.querySelectorAll("[data-tilt]"));\n',
      '    function tiltParts(scope){\n    var tilts=Array.prototype.slice.call(scope.querySelectorAll("[data-tilt]"));\n'],
    ['    var wrap=document.getElementById("echoWrap");\n',
      '    }\n    tiltParts(document); window.addEventListener("st:placed",function(e){tiltParts(e.detail);});\n    var wrap=document.getElementById("echoWrap");\n'],
    ['  all("[data-drag]").forEach(function(el){\n',
      '  function dragParts(scope){\n  all("[data-drag]",scope).forEach(function(el){\n'],
    ['  });\n\n  /* ---- Echo: one more episode ---- */\n',
      '  });\n  }\n  dragParts(document); window.addEventListener("st:placed",function(e){dragParts(e.detail);});\n\n  /* ---- Echo: one more episode ---- */\n'],
    ['  all(".flipcard").forEach(function(card){\n',
      '  function cardParts(scope){\n  all(".flipcard",scope).forEach(function(card){\n'],
    ['  });\n\n  /* ---- by hand: gradient descent on loss = (weight - 3) squared ---- */\n',
      '  });\n  }\n  cardParts(document); window.addEventListener("st:placed",function(e){cardParts(e.detail);});\n\n  /* ---- by hand: gradient descent on loss = (weight - 3) squared ---- */\n'],
    ['  Array.prototype.forEach.call(document.querySelectorAll(".swatches .sw"),function(s,i){s.style.setProperty("--i",String(i+1));});\n',
      '  function swatchParts(scope){\n  Array.prototype.forEach.call(scope.querySelectorAll(".swatches .sw"),function(s,i){s.style.setProperty("--i",String(i+1));});\n  }\n  swatchParts(document); window.addEventListener("st:placed",function(e){swatchParts(e.detail);});\n'],
    ['  run();\n  if(stamp&&window.IntersectionObserver){\n',
      '  run();\n  window.addEventListener("st:placed",function(){leaves=Array.prototype.slice.call(document.querySelectorAll("[data-leaf]"));run();});\n  function stampParts(stamp){\n  if(stamp&&window.IntersectionObserver){\n'],
    ['    });},{threshold:0.9}).observe(stamp);\n  }\n})();\n',
      '    });},{threshold:0.9}).observe(stamp);\n  }\n  }\n  stampParts(stamp); window.addEventListener("st:placed",function(e){stampParts(e.detail.querySelector(".stamp"));});\n})();\n'],
    // Each folder's drawer is found in the folder's own page, as the home page's parts are
    // (step 5), so a page turned back in while its old copy is still turning out opens its own.
    ['  Array.prototype.forEach.call(document.querySelectorAll(".folder"),function(f){\n    var d=document.getElementById(f.getAttribute("aria-controls")), hint=f.querySelector(".f-hint");\n',
      '  function folderParts(scope){\n  Array.prototype.forEach.call(scope.querySelectorAll(".folder"),function(f){\n    var d=scope.querySelector("#"+f.getAttribute("aria-controls")), hint=f.querySelector(".f-hint");\n'],
    ['      if(open){requestAnimationFrame(function(){d.scrollIntoView({behavior:"smooth",block:"nearest"});});}\n    });\n  });\n',
      '      if(open){requestAnimationFrame(function(){d.scrollIntoView({behavior:"smooth",block:"nearest"});});}\n    });\n  });\n  }\n  folderParts(document); window.addEventListener("st:placed",function(e){folderParts(e.detail);});\n'],
  ].map(([from, to]): Change => ({ script: 'desktop', from, to, times: 1, why: 'pages a turn places get their parts too (your decision, step 4)' })),
  ...[
    ['  themeBtns.forEach(function(b){b.addEventListener("click",function(){var n=isDark()?"light":"dark"; root.setAttribute("data-theme",n); save("st-theme",n); themePaint();});});\n',
      '  function themeParts(themeBtns){\n  themeBtns.forEach(function(b){b.addEventListener("click",function(){var n=isDark()?"light":"dark"; root.setAttribute("data-theme",n); save("st-theme",n); themePaint();});});\n  }\n  themeParts(themeBtns); window.addEventListener("st:placed",function(e){themeBtns=all("[data-theme-toggle]"); themeParts(all("[data-theme-toggle]",e.detail)); themePaint();});\n'],
    ['  window.addEventListener("scroll",ask,{passive:true}); window.addEventListener("resize",ask,{passive:true}); run();\n',
      '  window.addEventListener("scroll",ask,{passive:true}); window.addEventListener("resize",ask,{passive:true}); run();\n  window.addEventListener("st:placed",function(){leaves=all("[data-leaf]");run();});\n'],
    ['  cards.forEach(function(card){\n',
      '  function cardParts(cards){\n  cards.forEach(function(card){\n'],
    ['    });});\n  });\n  rail.addEventListener("scroll",function(){\n',
      '    });});\n  });\n  }\n  cardParts(cards); window.addEventListener("st:placed",function(e){cardParts(all(".flipcard",e.detail.querySelector("#rail")||e.detail));});\n  rail.addEventListener("scroll",function(){\n'],
    ['  all(".folder").forEach(function(f){var d=$(f.getAttribute("aria-controls")), hint=f.querySelector(".f-hint");\n',
      '  function folderParts(scope){\n  all(".folder",scope).forEach(function(f){var d=scope.querySelector("#"+f.getAttribute("aria-controls")), hint=f.querySelector(".f-hint");\n'],
    ['      d.hidden=!open; hint.textContent=open?"Close":"Open";});});\n',
      '      d.hidden=!open; hint.textContent=open?"Close":"Open";});});\n  }\n  folderParts(document); window.addEventListener("st:placed",function(e){folderParts(e.detail);});\n'],
  ].map(([from, to]): Change => ({ script: 'pocket', from, to, times: 1, why: 'pages a turn places get their parts too (your decision, step 4)' })),
  // Step 5: the home page's sections come back the same way. Each section that finds the
  // page's parts by id becomes a function with its own $ (and all) that look only inside one
  // page, so a page turned back in while the old copy is still turning out gets its own parts.
  // It runs for the whole file at load and again for each page placed, and does nothing in a
  // page without its parts. The two parts the scroll effects move (the desktop deck, and Echo
  // as the cover scrolls away) are moved only while a home page is there, and found again in
  // each home page placed.
  ...[
    [ECHO.desktop, `${ECHO.desktop}${opens('echoParts', 'echoBtn')}`],
    [ECHO_END, `${ECHO_END}${closes('echoParts')}`],
    ['  /* ---- the pad: four pages, turned over the top ---- */\n', `  /* ---- the pad: four pages, turned over the top ---- */\n${opens('padParts', 'pad', FIND_ALL)}`],
    ['  padPaint();\n\n  /* ---- track cards turn over ---- */\n', `  padPaint();\n${closes('padParts')}\n  /* ---- track cards turn over ---- */\n`],
    ['  /* ---- by hand: gradient descent on loss = (weight - 3) squared ---- */\n', `  /* ---- by hand: gradient descent on loss = (weight - 3) squared ---- */\n${opens('handParts', 'gd')}`],
    ['  size();\n\n  /* ---- the log: filter by track, stamp what you want to watch ---- */\n', `  size();\n${closes('handParts')}\n  /* ---- the log: filter by track, stamp what you want to watch ---- */\n`],
    ['    var echoes=[document.getElementById("echoLt"),document.getElementById("echoDk")];\n',
      '    var echoes=[document.getElementById("echoLt"),document.getElementById("echoDk")];\n    function echoTiltParts(wrap,echoes){\n    if(!wrap)return;\n'],
    ['    wrap.addEventListener("pointerleave",function(){\n      echoes.forEach(function(im){im.style.setProperty("--ey","0deg");im.style.setProperty("--ex","0deg");});\n    });\n',
      '    wrap.addEventListener("pointerleave",function(){\n      echoes.forEach(function(im){im.style.setProperty("--ey","0deg");im.style.setProperty("--ex","0deg");});\n    });\n    }\n    echoTiltParts(wrap,echoes); window.addEventListener("st:placed",function(e){echoTiltParts(e.detail.querySelector("#echoWrap"),[e.detail.querySelector("#echoLt"),e.detail.querySelector("#echoDk")]);});\n'],
    [DECK, `    if(deck){\n${DECK}    }\n`],
    ['  function ask(){ if(!queued){queued=true;requestAnimationFrame(run);} }\n',
      '  window.addEventListener("st:placed",function(e){var d=e.detail.querySelector("#deck"); if(d){deck=d; cover=e.detail.querySelector("#cover"); echo=e.detail.querySelector("#echoWrap");}});\n  function ask(){ if(!queued){queued=true;requestAnimationFrame(run);} }\n'],
  ].map(([from, to]): Change => ({ script: 'desktop', from, to, times: 1, why: 'the home page\'s parts are found in each page that has them (step 5, as decided for pages in step 4)' })),
  ...[
    [ECHO.pocket, `${ECHO.pocket}${opens('echoParts', 'echoBtn')}`],
    [ECHO_END, `${ECHO_END}${closes('echoParts')}`],
    ['  /* pad */\n', `  /* pad */\n${opens('padParts', 'pad', FIND_ALL)}`],
    ['  padPaint();\n\n  /* loose note */\n', `  padPaint();\n${closes('padParts')}\n  /* loose note */\n`],
    ['  /* loose note */\n', `  /* loose note */\n${opens('noteParts', 'note')}`],
    ['  })($("note"));\n', `  })($("note"));\n${closes('noteParts')}`],
    ['  rail.addEventListener("scroll",function(){\n', '  function railParts(rail,cards,dots){\n  if(!rail)return;\n  rail.addEventListener("scroll",function(){\n'],
    ['    dots.forEach(function(d,i){d.classList.toggle("on",i===best);});\n  },{passive:true});\n',
      '    dots.forEach(function(d,i){d.classList.toggle("on",i===best);});\n  },{passive:true});\n  }\n  railParts(rail,cards,dots); window.addEventListener("st:placed",function(e){var r=e.detail.querySelector("#rail"); if(r)railParts(r,all(".flipcard",r),all("#dots i",e.detail));});\n'],
    ['  /* by hand: loss = (weight - 3) squared */\n', `  /* by hand: loss = (weight - 3) squared */\n${opens('handParts', 'gd')}`],
    ['  size();\n\n  /* log */\n', `  size();\n${closes('handParts')}\n  /* log */\n`],
    [COVER, `      if(cover){\n${COVER}      }\n`],
    ['  function ask(){if(!queued){queued=true;requestAnimationFrame(run);}}\n',
      '  window.addEventListener("st:placed",function(e){var c=e.detail.querySelector("#cover"); if(c){cover=c; echoWrap=e.detail.querySelector("#echoWrap");}});\n  function ask(){if(!queued){queued=true;requestAnimationFrame(run);}}\n'],
  ].map(([from, to]): Change => ({ script: 'pocket', from, to, times: 1, why: 'the home page\'s parts are found in each page that has them (step 5, as decided for pages in step 4)' })),
  { script: 'desktop', from: RUN, to: `${putC('desktop')}${putP('desktop')}${RUN}`, times: 1, why: SPEED_WHY },
  { script: 'desktop', from: 'el.style.setProperty("--c",c.toFixed(3));', to: 'putC(el,c.toFixed(3));', times: 1, why: SPEED_WHY },
  { script: 'desktop', from: 'el.style.setProperty("--p","0");', to: 'putP(el,"0");', times: 1, why: P_WHY },
  { script: 'desktop', from: 'el.style.setProperty("--p",p.toFixed(3));', to: 'putP(el,p.toFixed(3));', times: 1, why: P_WHY },
  { script: 'pocket', from: 'el.style.setProperty("--p","0");', to: 'putP(el,"0");', times: 1, why: P_WHY },
  { script: 'pocket', from: 'el.style.setProperty("--p",(i===0?1:ease(clamp((vh-r.top)/(vh*0.5)))).toFixed(3));', to: 'putP(el,(i===0?1:ease(clamp((vh-r.top)/(vh*0.5)))).toFixed(3));', times: 1, why: P_WHY },
  { script: 'desktop', from: '    var n=Math.ceil(window.innerHeight/34)+3, h="";\n', to: '    var n=Math.ceil(window.innerHeight/34)+3, h=""; if(bind.childElementCount===n)return;\n', times: 1, why: 'allowed change 4, step 41: every turn asks for the binding\'s rings again; they are drawn again only when their number changes' },
  { script: 'desktop', from: SCROLL_LISTENERS, to: LAYERS + SCROLL_LISTENERS, times: 1, why: 'allowed change 4: the binding and the progress bar have layers of their own while the page scrolls, so moving them paints only them; and the page says it is scrolling, for the CSS above (step 38)' },
  { script: 'pocket', from: RUN, to: `${putC('pocket')}${putP('pocket')}${RUN}`, times: 1, why: SPEED_WHY },
  { script: 'pocket', from: 'el.style.setProperty("--c",(c<-1?-1:c>1?1:c).toFixed(3));', to: 'putC(el,(c<-1?-1:c>1?1:c).toFixed(3));', times: 1, why: SPEED_WHY },
  { script: 'router', from: REDUCE, to: 'var reduce=false;', times: 1, why: 'allowed change 1: reduce is always off' },
  { script: 'router', from: ROUTER_GO, to: addressBlock(), times: 1, why: 'every page has its own address (your decision, step 4): go fetches and places the next page, then turns to it' },
  { script: 'router', from: ROUTER_HASHCHANGE, to: '  window.addEventListener("popstate",function(){if(location.pathname!==shownAt)turn(location.pathname,null,false);});\n', times: 1, why: 'every page has its own address (your decision, step 4): Back and Forward replay the turn' },
  { script: 'router', from: ROUTER_START, to: '  show(Object.keys(pages)[0],start&&document.getElementById(start)?start:null);\n', times: 1, why: 'every page has its own address (your decision, step 4): a visitor arriving at any address sees that page directly' },
  // Step 8: the episodes page's log and the episode page's chapters come back as the home page's
  // sections did in step 5: each becomes a function that looks only inside one page, run for the
  // whole file at load and again for each page a turn places, doing nothing in a page without
  // its parts. The code inside each stays as written.
  ...[
    [LOG.desktop, `${LOG.desktop}${opens('logParts', 'logTable', FIND_ALL)}`],
    [LOG_END.desktop, `${LOG_END.desktop}${closes('logParts')}`],
  ].map(([from, to]): Change => ({ script: 'desktop', from, to, times: 1, why: 'the episodes page\'s log is found in each page that has it (step 8, as decided for pages in step 4)' })),
  ...[
    [LOG.pocket, `${LOG.pocket}${opens('logParts', 'eps', FIND_ALL)}`],
    [LOG_END.pocket, `${LOG_END.pocket}${closes('logParts')}`],
  ].map(([from, to]): Change => ({ script: 'pocket', from, to, times: 1, why: 'the episodes page\'s log is found in each page that has it (step 8, as decided for pages in step 4)' })),
  ...[
    ['  /* episode chapters */\n  var pbar=document.getElementById("pbar"), ptc=document.getElementById("ptc");\n',
      '  /* episode chapters */\n  function chapterParts(scope){\n  var pbar=scope.querySelector("#pbar"), ptc=scope.querySelector("#ptc");\n'],
    ['  Array.prototype.forEach.call(document.querySelectorAll(".chap"),function(c,i,all){\n',
      '  Array.prototype.forEach.call(scope.querySelectorAll(".chap"),function(c,i,all){\n'],
    [CHAPTERS_END, `${CHAPTERS_END}  }\n  chapterParts(document); window.addEventListener("st:placed",function(e){chapterParts(e.detail);});\n`],
  ].map(([from, to]): Change => ({ script: 'router', from, to, times: 1, why: 'the episode page\'s chapters are found in each page that has them (step 8, as decided for pages in step 4)' })),
  // Step 9: the writing page's shelves, found in each page that has them, as the chapters are.
  ...[
    ['  /* writing shelves */\n  var items=Array.prototype.slice.call(document.querySelectorAll("#alist .aitem")), empty=document.getElementById("aempty");\n  var cf=Array.prototype.slice.call(document.querySelectorAll("[data-cat-filter]"));\n',
      '  /* writing shelves */\n  function shelfParts(scope){\n  var items=Array.prototype.slice.call(scope.querySelectorAll("#alist .aitem")), empty=scope.querySelector("#aempty");\n  var cf=Array.prototype.slice.call(scope.querySelectorAll("[data-cat-filter]"));\n'],
    ['    empty.hidden=n>0;\n  });});\n',
      '    empty.hidden=n>0;\n  });});\n  }\n  shelfParts(document); window.addEventListener("st:placed",function(e){shelfParts(e.detail);});\n'],
  ].map(([from, to]): Change => ({ script: 'router', from, to, times: 1, why: 'the writing page\'s shelves are found in each page that has them (step 9, as decided for pages in step 4)' })),
  // Step 10: the subscribe page's slip and the about page's stamp come back as the other pages'
  // sections did, each found in the page that has it. The slip shows the four links you approved
  // in step 7 in place of the design's email form, so the lines that handled the form are left
  // out (your decision, step 10): its submit handler, and "Tape it back" clearing its status line.
  // The tear, the pull and the tape stay as written.
  ...[
    [TEAR.desktop, `  /* ---- the tear ---- */\n${opens('tearParts', 'tearbox')}${TEAR.desktop.slice('  /* ---- the tear ---- */\n'.length).replaceAll('document.getElementById(', '$(')}`],
    [TAPE.desktop, `  /* ---- tape the slip back on ---- */\n${opens('tapeParts', 'tapeBtn')}  $("tapeBtn").addEventListener("click",function(){\n`],
  ].map(([from, to]): Change => ({ script: 'desktop', from, to, times: 1, why: 'the subscribe page\'s slip is found in each page that has it (step 10, as decided for pages in step 4)' })),
  { script: 'desktop', from: designBetween('desktop', '\n  /* ---- the slip itself ---- */\n', '})();'), to: `\n${closes('tearParts')}`, times: 1, why: 'the slip\'s email form is gone, and its handler with it (your decision, step 10)' },
  { script: 'desktop', from: TAPE_SAID.desktop, to: `    $("tearBtn").focus({preventScroll:true});\n  });\n${closes('tapeParts')}`, times: 1, why: '"Tape it back" no longer clears the form\'s status line, which is gone (your decision, step 10)' },
  ...[
    ['  /* the slip: pull down, or press, to tear */\n', `  /* the slip: pull down, or press, to tear */\n${opens('slipParts', 'tearbox', FIND_ALL)}`],
    ['  var stamp=$("stamp");\n', `${opens('stampParts', 'stamp')}  var stamp=$("stamp");\n`],
    [STAMP_END.pocket, `${STAMP_END.pocket}${closes('stampParts')}`],
  ].map(([from, to]): Change => ({ script: 'pocket', from, to, times: 1, why: 'the subscribe page\'s slip and the about page\'s stamp are found in each page that has them (step 10, as decided for pages in step 4)' })),
  { script: 'pocket', from: TAPE_SAID.pocket, to: '  $("tapeBtn").addEventListener("click",function(){box.classList.remove("torn");box.classList.remove("arming");});\n', times: 1, why: '"Tape it back" no longer clears the form\'s status line, which is gone (your decision, step 10)' },
  { script: 'pocket', from: designBetween('pocket', '  $("subForm")', '})();'), to: closes('slipParts'), times: 1, why: 'the slip\'s email form is gone, and its handler with it (your decision, step 10)' },
  // Step 8 (your decision): a link to an item's own page (an episode or an article) carries its
  // design page in data-route and its address in href, and turns to that address; every other
  // link turns to its design page as before.
  { script: 'router', from: ROUTER_CLICK, to: '    e.preventDefault(); var a=t.getAttribute("href");\n    if(a&&a.charAt(0)==="/")turn(a,t.getAttribute("data-then"),true); else go(t.getAttribute("data-route"),t.getAttribute("data-then"));\n', times: 1, why: 'items turn to their own addresses (your decision, step 8), so a video\'s page opens with the click that can start it' },
  // Speed (CLAUDE.md, allowed change 4, step 14): values worked out and never read. The desktop's
  // first list of entry ids is set again, unchanged, before the number keys read it; its list of
  // index tabs is never read; and its scroll frame finds the leaf nearest reading height on every
  // frame and never uses it. Pocket's scroll run likewise looks up the dock entry for each leaf
  // from data-go attributes the dock does not have, on every frame. Nothing is drawn differently.
  // The saving at 4x CPU slowdown is a few comparisons per leaf per frame: below what the speed
  // test can tell apart from run to run (see ASSUMPTIONS.md, step 14).
  ...[
    ['  /* ---- jump links and index tabs ---- */\n  var ids=["cover","premise","tracks","byhand","log","files","tearoff","colophon"];\n', '  /* ---- jump links and index tabs ---- */\n'],
    ['  var tabs=Array.prototype.slice.call(document.querySelectorAll(".tab"));\n', ''],
    ['    var mid=window.innerHeight/2, near=1e9, cur=0;\n', '    var mid=window.innerHeight/2;\n'],
    ['      var ad=Math.abs(r.top-mid*0.55);\n      if(ad<near){near=ad;cur=i;}\n', ''],
  ].map(([from, to]): Change => ({ script: 'desktop', from, to, times: 1, why: 'allowed change 4, step 14: a value nothing reads' })),
  ...[
    ['  var dockBtns=all(".dock button"), dockIds=dockBtns.map(function(b){return b.getAttribute("data-go");});\n', ''],
    ['    var cur=dockIds[0];\n', ''],
    ['      if(r.top<vh*0.45&&dockIds.indexOf(el.id)>=0)cur=el.id;\n', ''],
  ].map(([from, to]): Change => ({ script: 'pocket', from, to, times: 1, why: 'allowed change 4, step 14: a value nothing reads' })),
  // Step 14 (your decision): a turned card hands the keyboard to the button on its other face
  // once that face shows, at the half-turn (the face's visibility transition ends), rather than
  // at the press, when that face is still hidden and the focus lands nowhere. The desktop moved
  // the focus at the press; pocket moved none. A card turned back before the half-turn keeps the
  // focus where it is.
  { script: 'desktop', from: '        var t=(f?back:front).querySelector("[data-flip]"); if(t)t.focus({preventScroll:true});\n', to: FOCUS_AT_HALF_TURN('        '), times: 1, why: 'your decision, step 14: the turned card\'s button takes the focus once its face shows' },
  { script: 'pocket', from: POCKET_FLIP, to: POCKET_FLIP + FOCUS_AT_HALF_TURN('      '), times: 1, why: 'your decision, step 14: the turned card\'s button takes the focus once its face shows' },
];

export function changedScripts(script: Script): string {
  let js = designScripts(script);
  for (const c of SCRIPT_CHANGES.filter((x) => x.script === script)) {
    const times = js.split(c.from).length - 1;
    if (times !== c.times) throw new Error(`${script}: expected ${c.times} of ${JSON.stringify(c.from)}, found ${times}`);
    js = js.split(c.from).join(c.to);
  }
  return js;
}

// Lines that need parts of a page, left out while the pages are empty. Each returns with
// the page named in `needs`. A `section` is a whole titled section of the design's script,
// from its title to the next title or the end of its script; otherwise `lines` lines from
// the line starting with `from`.
export type Omission = { script: Script; needs: string } & ({ section: string } | { from: string; lines: number });

// Every page has its own content since step 10, so nothing is left out any more.
export const OMITTED: Omission[] = [];

const TITLE = /^ {2}\/\*.*\*\/$/;
const END = '})();';

export function omit(js: string, omissions: Omission[]): { kept: string; left: string[] } {
  const lines = js.split('\n');
  const drop = new Set<number>();
  for (const o of omissions) {
    const key = 'section' in o ? o.section : o.from;
    const at = lines.flatMap((l, i) => ('section' in o ? l.trim() === key : l.trim().startsWith(key)) ? [i] : []);
    if (at.length !== 1) throw new Error(`${o.script}: expected one line for ${JSON.stringify(key)}, found ${at.length}`);
    let end = at[0] + ('section' in o ? 1 : o.lines);
    if ('section' in o) while (end < lines.length && !TITLE.test(lines[end]) && lines[end] !== END) end++;
    for (let i = at[0]; i < end; i++) {
      if (drop.has(i)) throw new Error(`${o.script}: omissions overlap at ${JSON.stringify(lines[i])}`);
      drop.add(i);
    }
  }
  return { kept: lines.filter((_, i) => !drop.has(i)).join('\n'), left: lines.filter((_, i) => drop.has(i)) };
}

// A script as the site carries it: each edition's between the edition switch's two lines, so it
// runs only at its own widths; the router, which both editions share, as it is.
export const EDITION_OPEN: Record<Edition, string> = {
  desktop: `if(window.matchMedia("${DESKTOP_FROM}").matches){`,
  pocket: `if(!window.matchMedia("${DESKTOP_FROM}").matches){`,
};

export function portedScript(script: Script): string {
  const { kept } = omit(changedScripts(script), OMITTED.filter((o) => o.script === script));
  return script === 'router' ? kept : `${EDITION_OPEN[script]}${kept}}\n`;
}

// A file as the site carries it: an opening comment, then the code.
export function withoutHeader(text: string): string {
  const m = /^\/\*[\s\S]*?\*\/\n/.exec(text);
  if (!m) throw new Error('expected the file to open with a /* comment */');
  return text.slice(m[0].length);
}
