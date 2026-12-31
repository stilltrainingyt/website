// Version 2's drawings that are made only as the site is built (step 47): the projects' stand-in
// pictures, the folders' icons, the about page's window and car. The shapes the browser redraws
// as well are in src/scripts/v2-shapes.js.
import { arch } from '../scripts/v2-shapes.js';

// Each project's stand-in drawing until it has a screenshot, by its file's name; a project not
// drawn here gets the plain page.
const DRAWINGS: Record<string, string> = {
  'openclaw-paper-reproducer': `<rect x="95" y="30" width="110" height="140" fill="none" stroke="currentColor" stroke-width="3"/><path d="M112 55h76M112 72h76M112 89h50M112 140h40" fill="none" stroke="currentColor" stroke-width="3"/><path d="M212 100h38m-12-10 12 10-12 10" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="292" cy="100" r="34" fill="#f06a3a"/><path d="m277 101 11 12 20-25" fill="none" stroke="#212529" stroke-width="5"/>`,
  spockchat: `<path d="M75 45h120v60h-85l-20 20v-20H75z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M95 68h78M95 84h50" fill="none" stroke="currentColor" stroke-width="3"/><path d="M205 88h120v60h-15v20l-20-20h-85z" fill="#f06a3a"/><path d="M225 111h78M225 127h50" fill="none" stroke="#212529" stroke-width="3"/>`,
  'ai-video-pipeline': `<rect x="70" y="50" width="260" height="100" fill="none" stroke="currentColor" stroke-width="3"/><path d="M70 68h260M70 132h260M156 68v64M243 68v64" fill="none" stroke="currentColor" stroke-width="3"/><path d="M80 59h240M80 141h240" fill="none" stroke="currentColor" stroke-width="7" stroke-dasharray="9 9"/><path d="m186 82 32 18-32 18z" fill="#f06a3a"/>`,
};
const PLAIN = `<rect x="140" y="30" width="120" height="140" fill="none" stroke="currentColor" stroke-width="3"/><path d="M160 60h80M160 82h80M160 104h50" fill="none" stroke="currentColor" stroke-width="3"/>`;
const drawing = (id: string) => DRAWINGS[id] ?? PLAIN;

export const art = (id: string, label: string): string => `<svg class="art" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${label}">${drawing(id)}</svg>`;

// The same drawing inside the home page's arch. key tells apart two on one page.
export const bay = (id: string, label: string, key = 'c'): string => `<svg viewBox="0 0 460 300" role="img" aria-label="${label}"><defs><clipPath id="py-${key}-${id}"><path d="${arch(400, 272, 30, 14)}"/></clipPath></defs><g clip-path="url(#py-${key}-${id})"><rect width="460" height="300" class="pb"/><g class="rays">${[...Array(25)].map((_, i) => { const a = Math.PI * (i / 24), c = Math.cos(a), s = Math.sin(a); return `<path d="M${(230 - 118 * c).toFixed(1)} ${(286 - 118 * s).toFixed(1)}L${(230 - 330 * c).toFixed(1)} ${(286 - 330 * s).toFixed(1)}"/>`; }).join('')}</g><g transform="translate(-10 60) scale(1.2)">${drawing(id).replace(/fill="none" stroke="currentColor" stroke-width="3"/g, 'class="pln"')}</g></g><path d="${arch(400, 272, 30, 14)}" class="po"/></svg>`;

// The icons on the folders of the models page, by job or ability.
const icons: Record<string, string> = { chat: 'M3 4h18v12H11l-5 5v-5H3zM7 8.500h10M7 12h6', coding: 'm8 6-6 6 6 6M16 6l6 6-6 6M13.500 4l-3 16', agents: 'M5 9h14v11H5zM12 9V4M9.500 4h5M9 13v2M15 13v2M2 13v4M22 13v4', reasoning: 'M4 12a8 8 0 1 1 11 7.400V22H9v-2.600A8 8 0 0 1 4 12M9 11l3 3 3-3M12 14v5', vision: 'M1.500 12Q12 1 22.500 12 12 23 1.500 12M12 8.500a3.500 3.500 0 1 0 .01 0', audio: 'M3 10v4M7.500 6v12M12 2.500v19M16.500 6v12M21 10v4', embeddings: 'M5 5h.01M12 3h.01M19 7h.01M4 13h.01M20 16h.01M11 21h.01M12 12 5 5M12 12l7-5M12 12l8 4M12 12l-1 9M12 12l-8 1', small: 'M7 2h10v20H7zM10.500 18.500h3', safety: 'M12 2 3 5.500V12c0 5 4 8.500 9 10 5-1.500 9-5 9-10V5.500zM8 12l3 3 5-6', translation: 'M2.500 5h11M8 2.500V5M11 5c-1 5-4 8-8 9.500M5 8c2 4 4 5.500 7 6.500M12.500 21.500 17 10.500l4.500 11M14 18h6', domain: 'M9 2h6M10 2v7L3.500 21.500h17L14 9V2M7 15.500h10', maths: 'M18 4H6l7 8-7 8h12', tools: 'M14.500 3.500a5 5 0 0 0-5.500 7L2.500 17 7 21.500l6.500-6.500a5 5 0 0 0 7-5.500L17 13l-4-1-1-4z' };
Object.assign(icons, { thinking: icons.reasoning, embedding: icons.embeddings, decision: icons.safety });
export const icon = (id: string): string | undefined => icons[id];

// The window on the about page, around the photo.
export function aboutWindow(photo: string): string {
  const S = 'stroke="var(--ink)"', a = arch(332, 506, 64, 130), bead = [...Array(15)].map((_, i) => `<g transform="translate(${34 + i * 28} 104)"><path d="M0-11 11 0 0 11-11 0Z" fill="var(--ink)"/><circle r="4" fill="var(--hot)"/></g>`).join('');
  const drop = (y: number, n: number, x0: number, w: number) => [...Array(n)].map((_, i) => `<path d="M${x0 + i * w} ${y}q${w / 2} 22 ${w} 0z" fill="${i % 2 ? 'var(--leaf)' : 'var(--ink)'}" ${S} stroke-width="2"/>`).join(''), pil = (x: number) => `<rect x="${x - 11}" y="250" width="22" height="386" fill="var(--leaf)" ${S} stroke-width="3"/><path d="M${x - 4} 282V608M${x + 4} 282V608" ${S} stroke-width="1.5"/>${[0, 8, 16].map(k => `<rect x="${x - 17 + k / 4}" y="${246 + k}" width="${34 - k / 2}" height="8" rx="4" fill="var(--leaf)" ${S} stroke-width="2.5"/><rect x="${x - 13 - k / 4}" y="${612 + k}" width="${26 + k / 2}" height="8" rx="3" fill="var(--leaf)" ${S} stroke-width="2.5"/>`).join('')}`;
  return `<defs><clipPath id="abc"><path d="${a}"/></clipPath><pattern id="abs" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H9" stroke="var(--rule)" stroke-width="2"/></pattern></defs>
  <path d="M106 66C108 30 190 26 230 10 270 26 352 30 354 66Z" fill="var(--leaf)" ${S} stroke-width="3.5"/>${[-84, -48, -16, 16, 48, 84].map(q => `<path d="M230 12Q${230 + q * 1.2} 30 ${230 + q} 66" fill="none" ${S} stroke-width="1.5"/>`).join('')}<g transform="translate(230 11) scale(.7)" fill="var(--hot)" ${S} stroke-width="2.4"><path d="M-9 0h18l-4-6H-5z"/><circle cy="-10" r="6"/></g>
  <rect x="20" y="70" width="420" height="566" fill="var(--leaf)" ${S} stroke-width="4"/><rect x="20" y="120" width="420" height="516" fill="url(#abs)"/><path d="M20 88H440M20 120H440" ${S} stroke-width="3"/>${bead}
  <path d="${a}" fill="var(--paper)"/><g clip-path="url(#abc)"><image href="${photo}" x="64" y="130" width="332" height="506" preserveAspectRatio="xMidYMin slice"/></g>
  <path d="${a}" fill="none" ${S} stroke-width="5"/>${pil(46)}${pil(414)}
  <path d="M8 66H452L460 86H0Z" fill="var(--leaf)" ${S} stroke-width="3.5"/>${drop(86, 18, 2, 25.3)}
  <rect x="6" y="636" width="448" height="14" fill="var(--leaf)" ${S} stroke-width="3.5"/><rect x="16" y="650" width="428" height="28" fill="var(--ink)" ${S} stroke-width="3"/>${[...Array(17)].map((_, i) => `<path transform="translate(${30 + i * 25} 664)" d="M0-9 3-3 9 0 3 3 0 9-3 3-9 0-3-3Z" fill="var(--leaf)"/>`).join('')}${drop(678, 18, 2, 25.3)}`;
}

// The car on the about page, seen from above.
export function carArt(): string {
  const s = 'stroke="#212529" stroke-width="3" stroke-linejoin="round"', tyre = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#212529" stroke="#f8f9fa" stroke-width="2.5"/><path d="M${x + 10} ${y + 5}v${h - 10}M${x + w - 10} ${y + 5}v${h - 10}" stroke="#868e96" stroke-width="2"/>`;
    return `<path d="M84 34 66 62M84 96 66 68M240 28 252 60M280 28 262 60M240 102 252 70M280 102 262 70" stroke="#f8f9fa" stroke-width="3.5"/><path d="M58 40H196L222 52V78L196 90H58Z" fill="#adb5bd" ${s}/>${tyre(44, 6, 52, 30)}${tyre(44, 94, 52, 30)}${tyre(238, 9, 46, 25)}${tyre(238, 96, 46, 25)}
    <path d="M30 60 78 54Q104 34 142 34H180Q206 38 220 54L318 60Q328 65 318 70L220 76Q206 92 180 96H142Q104 96 78 76L30 70Z" fill="#f8f9fa" ${s}/><path d="M118 44Q132 38 168 40L186 48 150 52ZM118 86Q132 92 168 90L186 82 150 78Z" fill="#f06a3a" ${s} stroke-width="2"/><path d="M36 65H138" stroke="#212529" stroke-width="5"/><path d="M130 58 152 54V76L130 72Z" fill="#212529"/><path d="M156 52H196Q212 58 214 65 212 72 196 78H156Q150 65 156 52Z" fill="#212529"/><circle cx="176" cy="65" r="10" fill="#f06a3a" ${s} stroke-width="2"/><path d="M162 54H190Q208 58 210 65 208 72 190 76H162M196 65H214" fill="none" stroke="#adb5bd" stroke-width="4"/>
    <path d="M8 16H28V114H8Z" fill="#f06a3a" ${s}/><path d="M18 16V114" stroke="#212529" stroke-width="2"/><path d="M4 12H32V20H4ZM4 110H32V118H4Z" fill="#f8f9fa" ${s} stroke-width="2.5"/><path d="M300 12 322 16Q352 40 352 65T322 114L300 118Q324 92 324 65T300 12Z" fill="#f06a3a" ${s}/><path d="M308 14Q338 40 338 65T308 116" fill="none" stroke="#212529" stroke-width="2"/><path d="M296 8H324V17H296ZM296 113H324V122H296Z" fill="#f8f9fa" ${s} stroke-width="2.5"/>`;
}

// The small icons on the buttons that open or fetch something.
const BUTTONS = { doc: 'M6 2h9l4 4v16H6zM15 2v4h4M9 11h7M9 15h7M9 19h4', mail: 'M2 5h20v14H2zM2 5l10 8L22 5', copy: 'M8 8h13v13H8zM16 8V3H3v13h5', git: 'M6 7v10M6 7a2.5 2.5 0 1 0-.01 0M6 22a2.5 2.5 0 1 0-.01 0M18 9a2.5 2.5 0 1 0-.01 0M18 9c0 5-12 3-12 8', link: 'M4 9v11M4 4v.5M9 20V9M9 14c0-6 10-7 10 0v6', down: 'M12 3v12M6 10l6 6 6-6M4 21h16', x: 'M5 5l14 14M19 5 5 19', play: 'M6 3l15 9-15 9z' };
export const bi = (name: keyof typeof BUTTONS): string => `<svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="${BUTTONS[name]}"/></svg>`;
export const GO = '<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 20 4M8 4h12v12"/></svg>';

// The header's icons.
export const TAB_ICONS: Record<string, string> = {
  home: '<path d="M4 21V11Q5 9 7 8 8 5 12 2 16 5 17 8 19 9 20 11V21ZM12 8V21M4 15H20"/>',
  writing: '<path d="M4 21 8 12Q12 4 21 3 20 12 12 16L6 18M8 16 15 9"/>',
  projects: '<circle cx="12" cy="12" r="3.4"/><path d="M12 2V6M12 18V22M2 12H6M18 12H22M5 5 7.8 7.8M16.2 16.2 19 19M19 5 16.2 7.8M7.8 16.2 5 19"/>',
  models: '<path d="M6 6H18V18H6ZM10 10H14V14H10ZM9 6V2M15 6V2M9 22V18M15 22V18M6 9H2M6 15H2M22 9H18M22 15H18"/>',
  episodes: '<path d="M2 5H22V19H2ZM6 5V19M18 5V19M2 12H6M18 12H22M10 9 15 12 10 15Z"/>',
  about: '<circle cx="12" cy="8" r="4.2"/><path d="M3 21Q4 14 12 14 20 14 21 21Z"/>',
};

// The footer: the rangoli behind the ways to reach me, and the picture on each of them.
const petals = (count: number, d: string) => [...Array(count)].map((_, i) => `<path transform="rotate(${360 / count * i})" d="${d}"/>`).join('');
export const RANGOLI = `<svg class="rang" viewBox="-300 -300 600 600" aria-hidden="true">${[34, 104, 112, 196, 204, 290].map((r) => `<circle r="${r}"/>`).join('')}${petals(12, 'M0-38Q17-72 0-100-17-72 0-38Z')}${petals(24, 'M0-116Q15-158 0-192-15-158 0-116Z')}${petals(36, 'M0-208Q15-251 0-286-15-251 0-208Z')}${[...Array(24)].map((_, i) => `<circle cx="${Math.round(104 * Math.cos(i * Math.PI / 12))}" cy="${Math.round(104 * Math.sin(i * Math.PI / 12))}" r="3"/>`).join('')}</svg>`;
export const TILES = {
  mail: '<svg viewBox="0 0 150 84" aria-hidden="true"><g class="mv"><path d="M31 32H119V80H31Z"/><path d="M31 32 75 60 119 32M31 80 64 53M119 80 86 53"/></g><path class="ray" d="M75 4V13M56 8 60 16M94 8 90 16M41 18 48 23M109 18 102 23"/><circle class="o" cx="75" cy="58" r="8.5"/></svg>',
  linkedin: '<svg viewBox="0 0 150 84" aria-hidden="true"><path d="M8 80H142M18 80V44M132 80V44M12 44H24M126 44H138M18 46Q75 92 132 46M36 60V80M55 67V80M75 69V80M95 67V80M114 60V80"/><g class="mv"><circle cx="50" cy="26" r="7"/><path d="M39 50Q40 36 50 36 60 36 61 50"/><circle cx="100" cy="26" r="7"/><path d="M89 50Q90 36 100 36 110 36 111 50M60 42 75 46 90 42"/></g><circle class="o" cx="75" cy="46" r="5.5"/></svg>',
  github: '<svg viewBox="0 0 150 84" aria-hidden="true"><path d="M75 80V18M75 66Q75 52 58 50 42 48 42 34M75 54Q75 42 94 40 110 38 110 24M42 34Q42 24 30 20M110 24Q111 14 122 12"/><g class="mv"><circle cx="42" cy="34" r="6"/><circle cx="30" cy="19" r="5"/><circle cx="110" cy="24" r="6"/><circle cx="122" cy="11" r="5"/></g><path d="M52 80H98"/><circle class="o" cx="75" cy="14" r="8.5"/></svg>',
};
