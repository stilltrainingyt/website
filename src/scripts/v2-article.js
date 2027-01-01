/* Version 2's article page (step 47): how far down the reader is, which section they are in, and
   the contents, which hide beside the text on a wide screen and fold above it on a phone. */
import { onPage, unfolded, watch, whole } from './v2-page.js';

onPage('#read', (gone) => {
  const $ = (s) => document.querySelector(s), read = $('#read'), bar = $('#bar i'), button = $('#tog'), text = $('.text');
  const narrow = matchMedia('(max-width:899px)');
  const label = () => {
    const { open, shut, hide, show } = read.dataset;
    const shown = narrow.matches ? read.classList.contains('toc') : !read.classList.contains('wide');
    button.textContent = narrow.matches ? (shown ? shut : open) : (shown ? hide : show);
    button.setAttribute('aria-expanded', String(shown));
  };
  button.addEventListener('click', () => { read.classList.toggle(narrow.matches ? 'toc' : 'wide'); label(); });
  narrow.addEventListener('change', label, { signal: gone });
  label();

  const links = [...document.querySelectorAll('#toc a')], heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let tops = [], top = 0, height = 1, due = 0, at = -1;
  function measure() {
    if (!whole()) return;
    tops = heads.map((head) => head.getBoundingClientRect().top + scrollY);
    top = text.getBoundingClientRect().top + scrollY;
    height = Math.max(1, text.offsetHeight - innerHeight);
    move();
  }
  function move() {
    due = 0;
    bar.style.transform = `scaleX(${Math.max(0, Math.min(1, (scrollY - top) / height)).toFixed(4)})`;
    const now = tops.findLastIndex((y) => y < scrollY + 160);
    if (now === at) return;
    links[at]?.removeAttribute('aria-current');
    links[now]?.setAttribute('aria-current', 'true');
    at = now;
  }
  addEventListener('scroll', () => { due ||= requestAnimationFrame(move); }, { passive: true, signal: gone });
  watch(gone, new ResizeObserver(measure)).observe(text);
  document.getElementById('toc').addEventListener('click', () => { if (narrow.matches) { read.classList.remove('toc'); label(); } });
  unfolded(measure);
});
