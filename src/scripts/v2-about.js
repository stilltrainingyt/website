/* Version 2's about page (step 47). The page scrolls on its own; only the thread beside the record,
   the car on its track and a short rise of each part follow it, all by transform. Where things
   stand is measured when the page changes size, not while it scrolls. */
import { onPage, unfolded, watch, whole } from './v2-page.js';

onPage('#thr', (gone) => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const thread = $('#thr'), line = $('.ln b'), knots = $$('#thr li'), track = $('.trk'), car = $('#car');
  let at = null, due = 0;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  function measure() {
    if (!whole()) return;
    const row = thread.getBoundingClientRect(), road = track.getBoundingClientRect();
    at = { top: row.top + scrollY, height: row.height, knots: knots.map((li) => li.offsetTop), road: road.top + scrollY, wide: road.width, tall: road.height, car: car.clientWidth };
    move();
  }
  function move() {
    due = 0;
    if (!at) return;
    const y = innerHeight * .62 - (at.top - scrollY);
    line.style.transform = `scaleY(${clamp(y / at.height)})`;
    knots.forEach((li, i) => li.classList.toggle('seen', y > at.knots[i]));
    const along = clamp((innerHeight - (at.road - scrollY)) / (innerHeight + at.tall));
    car.style.transform = `translateX(${(along * (at.wide + at.car) - at.car).toFixed(1)}px)`;
  }
  addEventListener('scroll', () => { due ||= requestAnimationFrame(move); }, { passive: true, signal: gone });
  watch(gone, new ResizeObserver(measure)).observe(document.body);
  unfolded(measure);

  const rise = watch(gone, new IntersectionObserver((seen) => {
    for (const { isIntersecting, target } of seen) if (isIntersecting) { target.classList.add('in1'); rise.unobserve(target); }
  }, { rootMargin: '0px 0px -8% 0px' }));
  $$('.soft').forEach((part) => rise.observe(part));
});
