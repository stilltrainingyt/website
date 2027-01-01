/* Pudge in version 2 (step 47): the panel, answers and game of pudge.js, with an engraved Pudge in
   place of the 3D one. Its moves are animations in v2.css, played by giving .p-hold a class.

   Every question goes through answer(question), which gives back what to show, and the move that
   suits it. It answers from /pudge.json, the site's own content written out as the site is built,
   and searches the articles with the same index as the search page. So it runs in the visitor's
   browser, sends nothing typed anywhere, and cannot say what the site does not.

   Its words are pudge.yaml's and v2.yaml's. The conversation, the score and the wish to hide Pudge
   last for the visit (sessionStorage), from page to page. */
import { pudgeArt } from './v2-shapes.js';

const root = document.getElementById('pudge');
if (root) {
  const part = (name) => root.querySelector(`[data-pudge="${name}"]`);
  const box = document.getElementById('pudgebox'), log = root.querySelector('[data-log]'), line = root.querySelector('[data-line]');
  const button = part('open'), form = part('ask'), field = form.elements.pudge;
  const visit = (() => { try { return JSON.parse(sessionStorage.getItem('st-pudge')) || {}; } catch { return {}; } })();
  const keep = () => { try { sessionStorage.setItem('st-pudge', JSON.stringify(visit)); } catch { /* a private window: only for this page, then */ } };
  visit.said ??= [];
  visit.score ??= { right: 0, played: 0 };

  /* ---- what it knows, fetched once, when first wanted ---- */
  let knowing = null;
  const facts = () => {
    knowing ??= fetch('/pudge.json').then((r) => {
      if (!r.ok) throw new Error(`Pudge's facts: ${r.status}`);
      return r.json();
    }).catch((e) => { knowing = null; throw e; });
    return knowing;
  };
  let hush = 0;
  function say(text) {
    line.textContent = text;
    line.classList.add('on');
    clearTimeout(hush);
    hush = setTimeout(() => line.classList.remove('on'), 1600);
  }

  /* ---- its moves: how long each lasts, in v2.css ---- */
  const { lines, moves: named_ } = JSON.parse(root.dataset.words);
  const LASTS = { wave: 1500, hop: 750, nod: 750, shake: 700, spin: 900, wink: 800, cheer: 1300, laugh: 1100, sneeze: 1700, wiggle: 1000, stretch: 1300, cold: 1600, hot: 1900, sad: 1500, shy: 1800, love: 1700, doze: 2200, look: 2400, think: 1000, squish: 520, land: 520 };
  const hold = button.querySelector('.p-hold'), eyes = button.querySelector('.p-eyes');
  let over = 0, nap = 0, idle = 0, carried = false, busy = false, dragged = false;
  function move(name, text) {
    if (text) say(text);
    if (!LASTS[name]) return;
    root.classList.remove('nap');
    clearTimeout(over);
    hold.setAttribute('class', 'p-hold');
    hold.getBoundingClientRect();           // so the same move can start again
    hold.setAttribute('class', `p-hold m-${name}`);
    busy = true;
    over = setTimeout(() => { hold.setAttribute('class', 'p-hold'); busy = false; }, LASTS[name]);
  }

  /* ---- reading a question ---- */
  // Small letters, no marks but the dots inside numbers, one space between words.
  const plain = (text) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’'"]/g, '')
    .replace(/[^a-z0-9.]+/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
  const has = (asked, words) => words.some((word) => ` ${asked} `.includes(` ${plain(word)} `));
  const fill = (text, values) => Object.entries(values).reduce((said, [name, value]) => said.replaceAll(`{${name}}`, String(value)), text);
  // The finder's own rule (models.ts): the download plus a fifth is within the memory.
  const fits = (gb, memory) => gb * 1.2 <= memory;
  const need = (gb) => String(Math.round(gb * 12) / 10);

  function memoryIn(asked) {
    const found = /(\d+(?:\.\d+)?) ?(?:gb|gbs|gig|gigs|gigabytes?|g)\b/.exec(asked) || /\b(\d+) (?:of )?(?:ram|memory|vram)\b/.exec(asked) || /^(\d+)$/.exec(asked);
    return found && Number(found[1]) > 0 ? Number(found[1]) : undefined;
  }

  // A model named in the question: the longest name that is there, with or without its spaces.
  function modelIn(asked, models) {
    let best, length = 0;
    const run = asked.replaceAll(' ', '');
    const clear = /\b(model|models|run|fit|fits|size|sizes|big|download|ollama|gb|about|what is|whats)\b/.test(asked) || asked.split(' ').length < 3;
    for (const model of models) {
      // Hundreds of names, so each is made plain once, and only one whose letters are there is read closely.
      const name = (model.plain ??= plain(model.name));
      if (!run.includes(name.replaceAll(' ', ''))) continue;
      // A name that is also an everyday word (solar, reflection) needs to be asked about as a model.
      if (name.length <= length || (/^[a-z]+$/.test(name) && !clear)) continue;
      const loose = name.replaceAll('.', '\\.').replace(/([a-z])(?=\d)/g, '$1 ?').replaceAll(' ', ' ?').replaceAll(' ??', ' ?');
      if (new RegExp(`(^| )${loose}( |$)`).test(asked)) { best = model; length = name.length; }
    }
    return best;
  }

  /* ---- the search page's index, read the same way (search.js) ---- */
  let index = null;
  const pagefind = () => {
    const entry = '/pagefind/pagefind-entry.json', bundle = '/pagefind/pagefind.js';
    index ??= fetch(entry).then((r) => {
      if (!r.ok) throw new Error(`the search index is not there: ${r.status}`);
      return r.json();
    }).then((got) => (Object.keys(got?.languages ?? {}).length ? import(/* @vite-ignore */ bundle) : null))
      .catch((e) => { index = null; throw e; });
    return index;
  };
  async function articlesOn(words) {
    const engine = await pagefind();
    if (!engine) return [];
    const { results } = await engine.search(words);
    // The index also offers pages for a word it does not have, by the word's first letters. Pudge
    // does not guess: every word asked for, or its stem, has to be on the page.
    const stems = words.split(' ').map((word) => word.slice(0, Math.max(4, word.length - 3)));
    const found = await Promise.all(results.slice(0, 6).map((result) => result.data()));
    return found.filter(({ content, meta }) => {
      const text = ` ${plain(`${meta.title} ${content}`)}`;
      return stems.every((stem) => text.includes(` ${stem}`));
    }).slice(0, 3);
  }

  /* ---- the answers ---- */
  let wanted;                       // the job asked about, while Pudge asks for the memory
  const page = () => document.querySelector('main');
  const headings = () => [...(page()?.querySelectorAll('h2') ?? [])].filter((h) => h.offsetParent && h.textContent.trim());
  const named = (h) => h.textContent.replace(/\s+/g, ' ').trim();

  async function answer(question) {
    const know = await facts();
    const { words: { answers: a, hears, skips, places, suggestions } } = know;
    const asked = plain(question), count = asked.split(' ').length;
    const memory = memoryIn(asked);
    const job = know.jobs.find(({ id }) => hears.jobs[id] && has(asked, hears.jobs[id])) ?? (/^\d+$/.test(asked) ? know.jobs.find(({ id }) => id === wanted) : undefined);
    wanted = undefined;
    const button = (tag, text = fill(a.pick, tag)) => ({ text, copy: tag.command });
    const articles = (list) => list.map(({ title, href, text }) => ({ label: title, href, note: text }));

    if (has(asked, hears.dark) || has(asked, hears.light)) {
      const dark = has(asked, hears.dark);
      paper(dark);
      return { text: dark ? a.dark : a.light, mood: 'nod' };
    }
    if (has(asked, hears.honest)) return { text: a.honest, mood: 'nod' };
    if (has(asked, hears.help)) return { text: a.help, asks: suggestions, mood: 'nod' };

    // One model, and whether it fits.
    const model = modelIn(asked, know.models);
    if (model) {
      const sizes = model.tags, name = sizes.find(({ tag }) => new RegExp(`(^| )${plain(tag.split(':')[1] ?? '-').replaceAll('.', '\\.').replaceAll(' ', ' ?')}( |$)`).test(asked));
      const more = { label: a.browse, href: `/models/?find=${encodeURIComponent(model.name)}`, whole: true };
      if (memory && sizes.length) {
        const tag = name ?? sizes.findLast(({ gb }) => fits(gb, memory)) ?? sizes[0];
        const good = fits(tag.gb, memory);
        return { text: fill(good ? a.fits : a.big, { ...tag, need: need(tag.gb), memory }), copies: [button(tag)], links: [more], mood: good ? 'hop' : 'shake' };
      }
      if (sizes.length) {
        const text = fill(sizes.length === 1 ? a.modelOne : a.model, { model: model.name, count: sizes.length, smallest: sizes[0].size, largest: sizes.at(-1).size });
        return { text: model.about ? `${model.about.replace(/([^.!?])$/, '$1.')} ${text}` : text, note: a.modelTap, copies: (name ? [name] : sizes).slice(0, 8).map((tag) => button(tag)), links: [more], mood: 'hop' };
      }
    }

    // The best models for a memory, a job, or both.
    if (know.jobs.length && (memory || has(asked, hears.computer) || (job && has(asked, hears.model)))) {
      if (!memory) {
        wanted = job?.id;
        return { text: a.memory, asks: know.ask.map((gb) => (job ? fill(a.memoryAskJob, { memory: gb, job: job.label.toLowerCase() }) : fill(a.memoryAsk, { memory: gb }))), mood: 'nod' };
      }
      const largest = (tags) => tags.filter(({ gb }) => fits(gb, memory)).reduce((most, tag) => (!most || tag.gb > most.gb ? tag : most), undefined);
      const size = know.memory.findLast((one) => one.memory <= memory);
      const links = [size ? { label: fill(a.allFor, size), href: size.href } : { label: a.browse, href: '/models/' }];
      if (job) {
        const picks = job.models.map(({ tags }) => largest(tags)).filter(Boolean).slice(0, 3);
        return picks.length ? { text: fill(a.picks, { job: job.label, memory }), copies: picks.map((tag) => button(tag)), note: a.rule, links, mood: 'hop' }
          : { text: fill(a.noPicks, { job: job.label.toLowerCase(), memory }), links, mood: 'sad' };
      }
      const each = know.jobs.map(({ label, models }) => ({ label, tag: models.map(({ tags }) => largest(tags)).find(Boolean) })).filter(({ tag }) => tag);
      return each.length ? { text: fill(a.picksAll, { memory }), copies: each.slice(0, 5).map(({ label, tag }) => button(tag, fill(a.pickJob, { job: label, ...tag }))), note: a.rule, links, mood: 'hop' }
        : { text: fill(a.noPicks, { job: know.jobs[0].label.toLowerCase(), memory }), links, mood: 'sad' };
    }

    // One project, by its name, its address or its name run together.
    const project = know.projects.find(({ title, name }) => [title, name, title.replaceAll(' ', '')].some((one) => has(asked, [one])) || (plain(title).split(' ').length > 2 && has(asked, [plain(title).split(' ').slice(1).join(' ')])));
    if (project) {
      const mine = /Win/.test(navigator.userAgent) ? 'Windows' : /Mac/.test(navigator.userAgent) ? 'macOS' : 'Linux';
      // Every project is for a computer, so a phone gets its page and not a file it cannot open.
      const file = /Android|iPhone|iPad/.test(navigator.userAgent) ? undefined : project.downloads.find(({ system }) => system === mine) ?? project.downloads[0];
      return {
        text: project.version ? `${project.text} ${fill(a.version, project)}` : project.text, mood: 'hop',
        links: [project.href && { label: a.projectPage, href: project.href }, file && { label: fill(a.download, file), href: file.href, out: true }, project.code && { label: a.code, href: project.code, out: true }].filter(Boolean),
      };
    }

    if (has(asked, hears.page)) {
      const here = know.pages[location.pathname], text = here ? here.text : fill(a.unnamed, { title: document.title.split(' · ')[0] });
      const jumps = [...new Set(headings().map(named))].filter((title) => title !== here?.title).slice(0, 6);
      return { text, note: jumps.length ? a.sections : undefined, jumps, mood: 'hop' };
    }

    // A page to turn to: asked for by name alone, or with "take me to".
    const going = has(asked, hears.go);
    const place = places.find(({ words }) => (going ? has(asked, words) : words.some((word) => plain(word) === asked)));
    if (place && (going || !has(asked, [...hears.projects, ...hears.new, ...hears.about, ...hears.videos]))) {
      const href = place.to === 'home' ? '/' : `/${place.to}/`;
      if (location.pathname === href) return { text: a.here, mood: 'nod' };
      return { text: fill(a.going, { page: place.label }), turn: href, mood: 'nod' };
    }

    const { author } = know;
    if (has(asked, hears.resume) && author.resume) return { text: fill(a.resume, { author: author.name }), links: [{ label: a.resumeOpen, href: author.resume, out: true }], mood: 'hop' };
    if (has(asked, hears.contact) && author.emails.length) {
      return { text: fill(a.contact, { author: author.name }), copies: author.emails.map(({ address }) => ({ text: address, copy: address })), links: author.links.map(({ label, href }) => ({ label, href, out: true })), mood: 'hop' };
    }
    if (has(asked, hears.about)) {
      return {
        text: author.text, mood: 'hop',
        links: [{ label: fill(a.aboutPage, { author: author.name }), href: '/about/' }, author.resume && { label: a.resumeOpen, href: author.resume, out: true }].filter(Boolean),
      };
    }
    if (has(asked, hears.videos)) return { text: a.videos, cards: articles(know.videos), links: [{ label: a.videosPage, href: '/episodes/' }, { label: a.videosAll, href: author.youtube, out: true }], mood: 'hop' };
    // A bare "projects" or "what's new" lists them; with more words it is a search first.
    const list = has(asked, hears.projects) ? { text: a.projects, cards: know.projects.map(({ title, summary, href, code }) => ({ label: title, href: href ?? code, out: !href, note: summary })), mood: 'hop' }
      : has(asked, hears.new) ? { text: a.new, cards: articles(know.articles.slice(0, 3)), mood: 'hop' } : undefined;
    const left = asked.split(' ').filter((word) => !skips.some((skip) => plain(skip) === word));
    const topic = left.filter((word) => !has(word, [...hears.projects, ...hears.new])).join(' ');
    if (list && !topic) return list;
    if (count < 4 && has(asked, hears.thanks)) return { text: a.thanks, mood: 'shy' };
    if (count < 4 && has(asked, hears.hello)) return { text: know.words.greeting, asks: suggestions, mood: 'hop' };

    if (topic) {
      const found = await articlesOn(topic).catch(() => []);
      if (found.length) {
        return { text: fill(a.found, { words: topic }), cards: found.map(({ url, meta }) => ({ label: know.pages[url]?.title ?? meta.title, href: url, note: know.pages[url]?.text })), mood: 'hop' };
      }
    }
    if (list) return list;
    return {
      text: a.unknown, links: [{ label: a.search, href: '/search/' }],
      copies: author.emails.slice(0, 1).map(({ address }) => ({ text: a.copyEmail, copy: address })), asks: suggestions.slice(0, 2), mood: 'sad',
    };
  }

  /* ---- the paper, by the page's own switch where it has one ---- */
  function paper(dark) {
    const top = document.documentElement, set = top.getAttribute('data-theme');
    const now = set ? set === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    if (now === dark) return;
    const own = document.querySelector('#themeBtn, [data-theme-toggle]');
    if (own) { own.click(); return; }
    top.setAttribute('data-theme', dark ? 'dark' : 'light');
    try { localStorage.setItem('st-theme', JSON.stringify(dark ? 'dark' : 'light')); } catch { /* only for this page, then */ }
  }

  /* ---- drawing the conversation ---- */
  const make = (tag, name, text) => {
    const el = document.createElement(tag);
    if (name) el.className = name;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  function press(text, set) {
    const b = make('button', 'pchip', text);
    b.type = 'button';
    Object.assign(b.dataset, set);
    return b;
  }
  function link({ label, href, out }) {
    const a = make('a', 'pchip', label);
    a.href = href;
    if (out) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function draw(said) {
    if (said.asked) { log.append(make('p', 'pasked', said.asked)); return; }
    const el = make('div', 'psaid');
    el.append(make('p', '', said.text));
    const row = (list, one) => { if (!list?.length) return; const r = make('div', 'row'); r.append(...list.map(one)); el.append(r); };
    if (said.jumps?.length && said.note) el.append(make('p', 'pnote', said.note));
    for (const { note, ...card } of said.cards ?? []) {
      const a = link(card);
      a.className = 'pcard';
      a.replaceChildren(make('b', '', card.label), ...(note ? [make('span', '', note)] : []));
      el.append(a);
    }
    row(said.copies, ({ text, copy }) => press(text, { copy }));
    row(said.jumps, (text) => press(text, { jump: text }));
    row(said.moves, ({ text, move: name }) => press(text, { move: name }));
    row(said.guess && [true, false], (yes) => press(yes ? said.guess.fits : said.guess.big, { guess: String(yes) }));
    if (said.note && !said.jumps?.length) el.append(make('p', 'pnote', said.note));
    row(said.links, link);
    row(said.asks, (ask) => press(ask, { ask }));
    log.append(el);
  }
  function show(said) {
    draw(said);
    visit.said = [...visit.said, said].slice(-20);
    keep();
    // A question and the start of its answer stay in sight, however long the answer.
    const last = log.lastElementChild;
    log.scrollTop = said.asked ? log.scrollHeight : last.offsetTop - log.offsetTop - (last.previousElementSibling?.offsetHeight ?? 0) - 14;
  }

  const painted = () => new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); });
  async function ask(question) {
    const asked = question.trim();
    if (!asked) return;
    show({ asked });
    await painted();                // the question is on the screen before its answer is worked out
    move('think');
    let said;
    try {
      const { words: { hears } } = await facts();
      const heard = plain(asked);
      if (heard.split(' ').length < 6 && has(heard, hears.game)) { await game(); return; }
      if (heard.split(' ').length < 6 && has(heard, hears.moves)) { await moves(); return; }
      said = await answer(asked);
    } catch {
      said = { text: root.dataset.broken, mood: 'sad' };
    }
    const { mood, turn, ...kept } = said;
    show(kept);
    move(mood);
    if (turn) window.dispatchEvent(new CustomEvent('st:go', { detail: turn }));
  }

  /* ---- Will it fit? ---- */
  let round = null;
  async function game() {
    const { jobs, ask: sizes, words: { play } } = await facts();
    const all = jobs.flatMap(({ models }) => models.flatMap(({ tags }) => tags));
    // As many that fit as do not, and none so close that the sum's rounding would decide it.
    const yes = Math.random() < 0.5;
    const rounds = sizes.flatMap((memory) => all.filter(({ gb }) => fits(gb, memory) === yes && gb * 1.2 > memory / 4 && gb * 1.2 < memory * 3 && Math.abs(gb * 1.2 - memory) > 0.3).map((tag) => ({ tag, memory })));
    if (!rounds.length) return;
    round = rounds[Math.floor(Math.random() * rounds.length)];
    show({ text: fill(play.ask, { memory: round.memory, tag: round.tag.tag }), guess: { fits: play.fits, big: play.big, ...round } });
  }
  async function guess(el) {
    const { words: { answers: a, play, game: again } } = await facts();
    const row = el.parentElement;
    if (!round || row.parentElement !== log.lastElementChild) return;
    const { tag, memory } = round, good = fits(tag.gb, memory), right = (el.dataset.guess === 'true') === good;
    round = null;
    el.setAttribute('aria-pressed', 'true');
    row.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    visit.score.played += 1;
    if (right) visit.score.right += 1;
    show({ text: `${right ? play.right : play.wrong} ${fill(good ? a.fits : a.big, { ...tag, need: need(tag.gb), memory })}`, note: fill(play.score, visit.score), asks: [again] });
    log.lastElementChild.querySelector('[data-ask]').textContent = play.again;
    move(right ? 'cheer' : 'sad');
    log.lastElementChild.querySelector('[data-ask]').focus({ preventScroll: true });
  }
  async function moves() {
    const { words: { answers: a } } = await facts();
    show({ text: a.pickMove, moves: Object.entries(named_).map(([move, { name }]) => ({ text: name, move })) });
  }

  async function copy(text) {
    const { words: { answers: a } } = await facts();
    try {
      await navigator.clipboard.writeText(text);
      move('wink', lines.copied);
    } catch { show({ text: fill(a.uncopied, { text }) }); }
  }

  /* ---- opening, closing, hiding ---- */
  // Buttons that led to the sections of a page since left lead nowhere now.
  function settleJumps() {
    const jumps = log.querySelectorAll('[data-jump]');
    if (!jumps.length) return;
    const here = headings().map(named);
    jumps.forEach((b) => { b.disabled = !here.includes(b.dataset.jump); });
  }
  const top = document.getElementById('ask'), narrow = () => !matchMedia('(min-width:900px)').matches;
  // The shadow is on the page while the visitor is with the panel, and off while they look at a
  // place Pudge has led them to. A press in it closes the panel.
  const light = (on) => root.classList.toggle('open', on && !box.hidden);
  root.querySelector('[data-shade]').addEventListener('click', closeBox);
  for (const back of ['pointerdown', 'focusin']) box.addEventListener(back, () => light(true));
  function opened(on) {
    box.hidden = !on;
    visit.open = on;
    keep();
    button.setAttribute('aria-expanded', String(on));
    button.setAttribute('aria-label', on ? button.dataset.squish : button.dataset.open);
    wake();
    window.dispatchEvent(new Event('st:pudge'));
  }
  function openBox() {
    opened(true);
    light(true);
    requestAnimationFrame(() => setTimeout(() => { settleJumps(); move('wave'); log.scrollTop = log.scrollHeight; }));
    // A phone's keyboard would cover the panel, so there the panel itself is chosen.
    (matchMedia('(pointer:fine)').matches ? field : box).focus({ preventScroll: true });
    requestAnimationFrame(() => setTimeout(() => { facts().catch(() => {}); }));
  }
  function closeBox() {
    if (box.hidden) return;
    const inside = box.contains(document.activeElement);
    opened(false);
    light(false);
    if (inside) (button.offsetParent ? button : top).focus({ preventScroll: true });
  }
  button.addEventListener('click', () => {
    if (dragged) { dragged = false; return; }
    if (box.hidden) openBox(); else move('squish', lines.squish);
  });
  top.addEventListener('click', openBox);
  part('close').addEventListener('click', closeBox);
  part('hide').addEventListener('click', () => { closeBox(); document.body.classList.add('nopudge'); visit.hidden = true; keep(); });
  part('game').addEventListener('click', () => { game().catch(trouble); });
  part('moves').addEventListener('click', () => { moves().catch(trouble); });
  const trouble = () => show({ text: root.dataset.broken });
  form.addEventListener('submit', (e) => { e.preventDefault(); const asked = field.value; field.value = ''; ask(asked); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) closeBox(); });
  log.addEventListener('click', (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    const { ask: question, copy: text, jump, move: name, guess: guessed } = el.dataset;
    if (question) ask(question);
    else if (text) copy(text).catch(trouble);
    else if (name) move(name, named_[name].says);
    else if (guessed) guess(el).catch(trouble);
    else if (jump) {
      const to = headings().find((h) => named(h) === jump);
      if (to) { to.scrollIntoView({ behavior: 'smooth', block: 'start' }); if (narrow()) closeBox(); else light(false); }
    }
  });


  /* ---- left alone, it naps, or finds something to do ---- */
  const wake = () => {
    if (root.classList.contains('nap')) { root.classList.remove('nap'); move('stretch', lines.wake); }
    clearTimeout(nap);
    nap = setTimeout(() => { if (box.hidden && !carried) root.classList.add('nap'); }, 40000);
  };
  const idles = ['look', 'look', 'wink', 'wiggle', 'stretch', 'wave', 'hop'];
  const fidget = () => {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (!busy && !carried && !document.hidden && !root.querySelector('.still') && !root.classList.contains('nap')) move(idles[Math.floor(Math.random() * idles.length)]);
      fidget();
    }, 7000 + Math.random() * 6000);
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gaze = (x, y) => { eyes.style.transform = `translate(${x}px,${y}px)`; };

  // Its eyes follow the pointer, and stroking its head back and forth makes it glow. Where Pudge
  // stands is measured only when it can have moved, so following costs nothing.
  let rub = [], side = 0, lastX = 0, spot = null;
  for (const moved of ['scroll', 'resize']) window.addEventListener(moved, () => { spot = null; }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || carried) return;
    spot ??= button.getBoundingClientRect();
    const dx = e.clientX - spot.x - spot.width / 2, dy = e.clientY - spot.y - spot.height / 2, far = Math.hypot(dx, dy) || 1;
    if (document.activeElement !== field) gaze(dx / far * 4.5, dy / far * 3.5);
    if (Math.abs(dx) >= spot.width / 2 || Math.abs(dy) >= spot.height / 2) return;
    if (Math.abs(e.clientX - lastX) > 2) {
      const way = Math.sign(e.clientX - lastX), now = performance.now();
      if (way !== side) {
        side = way;
        rub = [...rub.filter((at) => now - at < 1400), now];
        if (rub.length > 4) { rub = []; move('love', named_.love.says); }
      }
      lastX = e.clientX;
    }
  }, { passive: true });
  button.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || carried) return;
    const slept = root.classList.contains('nap');
    wake();
    if (!slept && !busy) move('wave');
  });
  field.addEventListener('focus', () => gaze(-5, -1));
  field.addEventListener('input', () => { gaze(-5, 2); if (!busy) move('think'); });

  /* ---- picked up, carried and thrown, it springs back to its window ---- */
  let grab = null, at = { x: 0, y: 0 }, speed = { x: 0, y: 0 }, tilt = 0, spring = 0;
  const place = () => { hold.style.transform = at.x || at.y ? `translate(${at.x}px,${at.y}px) rotate(${tilt}deg)` : ''; };
  function home() {
    cancelAnimationFrame(spring);
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(.032, (now - last) / 1000);
      last = now;
      for (const k of ['x', 'y']) { speed[k] += (-95 * at[k] - 11 * speed[k]) * dt; at[k] += speed[k] * dt; }
      tilt = clamp(speed.x * .03, -40, 40);
      if (Math.hypot(at.x, at.y) < 1.5 && Math.hypot(speed.x, speed.y) < 40) {
        at = { x: 0, y: 0 }; tilt = 0; place();
        carried = false; root.classList.remove('carry');
        move('land');
        return;
      }
      place();
      spring = requestAnimationFrame(step);
    };
    spring = requestAnimationFrame(step);
  }
  button.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    dragged = false;
    cancelAnimationFrame(spring);
    grab = { x: e.clientX, y: e.clientY, ox: at.x, oy: at.y, px: e.clientX, py: e.clientY, t: performance.now(), id: e.pointerId };
    if (carried) button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
    if (!dragged && Math.hypot(dx, dy) < 8) return;
    if (!dragged) {
      dragged = carried = true;
      button.setPointerCapture(grab.id);
      wake();
      clearTimeout(over);
      busy = false;
      hold.setAttribute('class', 'p-hold');
      root.classList.add('carry');
      say(lines.lift);
      gaze(0, 3);
    }
    const r = button.getBoundingClientRect(), k = 200 / r.width, now = performance.now(), dt = Math.max(8, now - grab.t) / 1000;
    const x = clamp(r.x + r.width / 2 + dx + grab.ox / k, 40, innerWidth - 40) - r.x - r.width / 2;
    const y = clamp(r.y + r.height * .6 + dy + grab.oy / k, 60, innerHeight - 40) - r.y - r.height * .6;
    speed = { x: speed.x * .5 + (e.clientX - grab.px) * k / dt * .5, y: speed.y * .5 + (e.clientY - grab.py) * k / dt * .5 };
    Object.assign(grab, { px: e.clientX, py: e.clientY, t: now });
    tilt = clamp(speed.x * .02, -28, 28);
    at = { x: x * k, y: y * k };
    place();
  });
  function drop() {
    if (!grab) return;
    const held = performance.now() - grab.t > 90;
    grab = null;
    if (!carried) return;
    if (held) speed = { x: 0, y: 0 };
    const force = Math.hypot(speed.x, speed.y);
    if (force > 3800) { speed.x *= 3800 / force; speed.y *= 3800 / force; }
    say(force > 900 ? lines.throw : lines.drop);
    home();
  }
  button.addEventListener('pointerup', drop);
  button.addEventListener('pointercancel', drop);
  window.addEventListener('blur', drop);

  /* ---- at the footer it steps up and stands on the skyline; on the home page's notebook, on a
     phone, it waits in the header ---- */
  const sky = document.getElementById('sky'), seat = root.querySelector('.pspot');
  let latest = document.querySelector('.latest');
  let perched = false, lastY = scrollY, leaning = 0, lean = 0, lift = 0, away = false;
  function stand() {
    const foot = sky.getBoundingClientRect().bottom, up = box.hidden && foot < innerHeight;
    if (up !== perched) { perched = up; if (!carried) move('hop'); }
    const by = scrollY - lastY, way = Math.abs(by) > 25 ? Math.sign(by) * 6 : 0;
    lastY = scrollY;
    if (way && way !== leaning && !latest) {
      leaning = way;
      seat.style.setProperty('--lean', `${way}deg`);
      clearTimeout(lean);
      lean = setTimeout(() => { leaning = 0; seat.style.setProperty('--lean', '0deg'); }, 160);
    }
    const hide = !!latest && latest.getBoundingClientRect().top > innerHeight * .6;
    if (hide !== away) { away = hide; document.body.classList.toggle('jy', hide); }
    const next = up ? Math.max(0, Math.round(innerHeight - foot - (narrow() ? 10 : 18))) : 0;
    if (next !== lift) { lift = next; root.style.setProperty('--lift', `${next}px`); }
  }
  for (const moved of ['scroll', 'resize']) window.addEventListener(moved, stand, { passive: true });
  window.addEventListener('st:pudge', stand);

  // Another page is in place: the same Pudge, with that page's sections and notebook.
  const greet = () => { const tab = document.querySelector('#links [aria-current]'); move('cheer', tab ? `${tab.textContent.trim()}!` : ''); };
  window.addEventListener('st:turned', () => {
    latest = document.querySelector('.latest');
    if (root.hidden) return;
    if (narrow()) closeBox(); else light(false);
    lastY = scrollY;
  });
  window.addEventListener('st:landed', () => {
    if (root.hidden) return;
    settleJumps();
    stand();
    if (!carried && box.hidden) greet();
  });

  /* ---- arriving, once the page itself has loaded ---- */
  visit.said.forEach(draw);
  // A game left halfway goes on where it was; the rounds before it are over.
  round = visit.said.at(-1)?.guess ?? null;
  log.querySelectorAll('[data-guess]').forEach((b) => { b.disabled = !round || b.closest('.psaid') !== log.lastElementChild; });
  const arrive = () => {
    if (visit.hidden) return;
    top.innerHTML = `<svg viewBox="30 54 140 158" aria-hidden="true" stroke="#212529" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${pudgeArt('pb2')}</svg>`;
    root.hidden = top.hidden = false;
    // On a wide screen an open panel stays open from page to page.
    if (visit.open && !narrow()) { opened(true); settleJumps(); log.scrollTop = log.scrollHeight; }
    stand();
    wake();
    fidget();
    setTimeout(() => { if (!carried) { if (visit.met) greet(); else move('wave', lines.arrive); visit.met = true; keep(); } }, visit.met ? 500 : 1400);
  };
  if (document.readyState === 'complete') arrive();
  else window.addEventListener('load', arrive, { once: true });
}
