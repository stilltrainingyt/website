/* Version 2's pages come and go inside one document (v2-turn.js), so a page's own script starts
   when its page is placed and stops when it leaves. `gone` is a signal: listeners given it end by
   themselves, and `leave` ends the rest. */
const starts = [];
let over = new AbortController(), back = false;
// Whether this page was gone back to, so that it can open as it was left.
export const wentBack = () => back;

export function onPage(mark, start) {
  starts.push([mark, start]);
  if (document.querySelector(mark)) start(over.signal);
}
export const leave = (gone, work) => gone.addEventListener('abort', work, { once: true });
// An observer that stops with its page.
export function watch(gone, observer) { leave(gone, () => observer.disconnect()); return observer; }

/* While a page turns, its parts below the screen are folded away: they keep their height, but are
   not laid out or drawn until the turn is over (v2-turn.js). Reading a place inside one would lay
   it out all the same, so scripts that measure wait: `whole` says when, `unfolded` does the work then. */
let folded = false;
const waiting = [];
export const whole = () => !folded;
export function unfolded(work) { if (folded) waiting.push(work); else work(); }
export function folding(on) {
  folded = on;
  const due = waiting.splice(0);
  if (!on) due.forEach((work) => work());
}

export function pageOver() { over.abort(); over = new AbortController(); }
export function pagePlaced(again = false) {
  back = again;
  const { signal } = over;
  for (const [mark, start] of starts) if (document.querySelector(mark)) {
    // One part in trouble does not keep the others from starting.
    try { start(signal); } catch (trouble) { reportError(trouble); }
  }
}
