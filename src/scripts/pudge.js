/* Pudge (step 40): its panel, its answers and its game. The 3D is pudge-3d.js, fetched only when a
   visitor points at Pudge, reaches it with the keyboard or opens it; until then, and wherever 3D
   cannot run, its still picture stands in and everything else here still works.

   Every question goes through answer(question), which gives back what to show: text, and any
   models, links, buttons and jumps to go with it, and the move that suits it. It answers from
   /pudge.json, the site's own content written out as the site is built, and searches the articles
   with the same index as the search page. So it runs in the visitor's browser, sends nothing
   typed anywhere, and cannot say what the site does not. A real AI could later take answer's
   place, given the same facts.

   Its words are all src/data/pudge.yaml's. The conversation, the score and the wish to hide Pudge
   last for the visit (sessionStorage). */
const root = document.getElementById('pudge');
if (root) {
  const part = (name) => root.querySelector(`[data-pudge="${name}"]`);
  const box = document.getElementById('pudgeBox'), log = root.querySelector('[data-log]'), line = root.querySelector('[data-line]');
  const button = part('open'), form = part('ask'), field = form.elements.pudge, still = root.querySelector('.pudgestill');
  const visit = (() => { try { return JSON.parse(sessionStorage.getItem('st-pudge')) || {}; } catch { return {}; } })();
  const keep = () => { try { sessionStorage.setItem('st-pudge', JSON.stringify(visit)); } catch { /* a private window: only for this page, then */ } };
  visit.said ??= [];
  visit.score ??= { right: 0, played: 0 };

  /* ---- what it knows, and its 3D: each fetched once, when first wanted ---- */
  let knowing = null, living = null, mascot = null;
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
  // The live Pudge, or nothing where it cannot run, or could only be drawn by the processor: that
  // would hold up the page and the answers.
  const live = () => {
    living ??= Promise.all([import('./pudge-3d.js'), facts()])
      .then(([{ bring }, { words }]) => bring({ button, still, say, lines: words.lines }))
      .then((it) => { mascot = it; it.setOpen(!box.hidden); return it; })
      .catch(() => null);
    return living;
  };
  const move = (name, how) => { if (mascot) mascot.play(name, how); };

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
  const page = () => document.querySelector('[data-page]:not([hidden]):not(.leaving)');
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
    if (has(asked, hears.videos)) return { text: a.videos, links: [{ label: a.videosPage, href: '/', then: 'videos' }, { label: a.videosAll, href: author.youtube, out: true }], mood: 'hop' };
    // A bare "projects" or "what's new" lists them; with more words it is a search first.
    const list = has(asked, hears.projects) ? { text: a.projects, cards: know.projects.map(({ title, summary, href, code }) => ({ label: title, href: href ?? code, out: !href, note: summary })), mood: 'hop' }
      : has(asked, hears.new) ? { text: a.new, cards: articles(know.articles.slice(0, 3)), mood: 'hop' } : undefined;
    const left = asked.split(' ').filter((word) => !skips.some((skip) => plain(skip) === word));
    const topic = left.filter((word) => !has(word, [...hears.projects, ...hears.new])).join(' ');
    if (list && !topic) return list;
    if (count < 4 && has(asked, hears.thanks)) return { text: a.thanks, mood: 'wink' };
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
    const b = make('button', 'mini', text);
    b.type = 'button';
    Object.assign(b.dataset, set);
    return b;
  }
  function link({ label, href, out, then, whole }) {
    const a = make('a', 'mini', `${label} ${out ? '↗' : '→'}`);
    a.href = href;
    // The page's own router turns to a page of the site; one with words to look for loads whole.
    if (out) { a.target = '_blank'; a.rel = 'noopener'; } else if (!whole) a.dataset.route = 'pudge';
    if (then) a.dataset.then = then;
    return a;
  }
  function draw(said) {
    if (said.asked) { log.append(make('p', 'pudgeasked', said.asked)); return; }
    const el = make('div', 'pudgesaid');
    el.append(make('p', '', said.text));
    const row = (list, one) => { if (!list?.length) return; const r = make('div', 'row'); r.append(...list.map(one)); el.append(r); };
    if (said.jumps?.length && said.note) el.append(make('p', 'small', said.note));
    for (const card of said.cards ?? []) {
      el.append(link(card));
      if (card.note) el.append(make('p', 'small', card.note));
    }
    row(said.copies, ({ text, copy }) => press(text, { copy }));
    row(said.jumps, (text) => press(text, { jump: text }));
    row(said.moves, ({ text, move: name }) => press(text, { move: name }));
    row(said.guess && [true, false], (yes) => press(yes ? said.guess.fits : said.guess.big, { guess: String(yes) }));
    if (said.note && !said.jumps?.length) el.append(make('p', 'small', said.note));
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
    move('squint', { quiet: true });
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
    move(mood, { after: true });
    if (turn) { const a = link({ label: '', href: turn }); a.hidden = true; root.append(a); a.click(); a.remove(); }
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
    move(right ? 'laugh' : 'sad');
    log.lastElementChild.querySelector('[data-ask]').focus({ preventScroll: true });
  }
  async function moves() {
    const { words: { names, answers: a } } = await facts();
    const it = await live();
    show(it ? { text: a.pickMove, moves: it.moves.map((name) => ({ text: names[name], move: name })) } : { text: a.noMoves });
  }

  async function copy(text) {
    const { words: { answers: a } } = await facts();
    try {
      await navigator.clipboard.writeText(text);
      move('wink', { quiet: true });
      say(fill(a.copied, { text }));
    } catch { show({ text: fill(a.uncopied, { text }) }); }
  }

  /* ---- opening, closing, hiding ---- */
  // Buttons that led to the sections of a page since turned away from lead nowhere now.
  function settleJumps() {
    const jumps = log.querySelectorAll('[data-jump]');
    if (!jumps.length) return;        // finding the sections measures the page: not for nothing, mid-turn
    const here = headings().map(named);
    jumps.forEach((b) => { b.disabled = !here.includes(b.dataset.jump); });
  }
  // The light is on the panel while the visitor is with it, and off while they look at a place on
  // the page that Pudge has led them to. A press in the shadow closes the panel.
  const light = (on) => root.classList.toggle('lit', on && !box.hidden);
  root.querySelector('[data-shade]').addEventListener('click', closeBox);
  for (const back of ['pointerdown', 'focusin']) box.addEventListener(back, () => light(true));
  function openBox() {
    box.hidden = false;
    light(true);
    settleJumps();
    button.setAttribute('aria-label', button.dataset.squish);
    clearWay();
    // A phone's keyboard would cover the panel, so there the panel itself is chosen.
    (matchMedia('(pointer:fine)').matches ? field : box).focus({ preventScroll: true });
    log.scrollTop = log.scrollHeight;
    if (mascot) mascot.setOpen(true);
    // The panel is painted first; the facts and the 3D come after.
    requestAnimationFrame(() => setTimeout(() => { facts().catch(() => {}); live(); }));
  }
  function closeBox() {
    if (box.hidden) return;
    const inside = box.contains(document.activeElement);
    box.hidden = true;
    light(false);
    button.setAttribute('aria-label', button.dataset.open);
    if (mascot) mascot.setOpen(false);
    if (inside) button.focus({ preventScroll: true });
  }
  button.addEventListener('click', () => {
    if (box.hidden) openBox();
    if (mascot) mascot.squish();
  });
  for (const near of ['pointerenter', 'focus']) button.addEventListener(near, () => { live(); }, { once: true });
  part('close').addEventListener('click', closeBox);
  part('hide').addEventListener('click', () => { closeBox(); root.hidden = true; visit.hidden = true; keep(); });
  part('game').addEventListener('click', () => { game().catch(trouble); });
  part('moves').addEventListener('click', () => { moves().catch(trouble); });
  const trouble = () => show({ text: root.dataset.broken });
  form.addEventListener('submit', (e) => { e.preventDefault(); const asked = field.value; field.value = ''; ask(asked); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeBox(); });
  log.addEventListener('click', (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    const { ask: question, copy: text, jump, move: name, guess: guessed } = el.dataset;
    if (question) ask(question);
    else if (text) copy(text).catch(trouble);
    else if (name) move(name);
    else if (guessed) guess(el).catch(trouble);
    else if (jump) {
      const to = headings().find((h) => named(h) === jump);
      if (to) { to.scrollIntoView({ behavior: 'smooth', block: 'start' }); if (narrow()) closeBox(); else light(false); }
    }
  });

  // On a phone the panel covers the page, so it closes once the page it led to has turned in.
  const narrow = () => !matchMedia('(min-width:900px)').matches;
  window.addEventListener('st:turned', () => { if (narrow()) closeBox(); else light(false); if (!root.hidden) { watchBar(); settleJumps(); } });

  // The models page's comparison bar stands where Pudge does on a narrow screen: Pudge moves up.
  function clearWay() {
    const bar = document.querySelector('[data-tray]');
    root.style.setProperty('--lift', '0px');
    if (!bar || bar.hidden) return;
    const at = bar.getBoundingClientRect(), me = root.querySelector('.pudgespot').getBoundingClientRect();
    if (at.height && at.left < me.right && at.top < me.bottom) root.style.setProperty('--lift', `${Math.ceil(me.bottom - at.top + 14)}px`);
  }
  // The bar comes and goes with the choices and as its board scrolls by, and so is watched itself.
  const bars = new MutationObserver(clearWay);
  function watchBar() {
    bars.disconnect();
    const bar = document.querySelector('[data-tray]');
    if (bar) bars.observe(bar, { attributes: true, attributeFilter: ['hidden'] });
    clearWay();
  }
  window.addEventListener('resize', () => { if (document.querySelector('[data-tray]')) clearWay(); });

  /* ---- arriving, once the page itself has loaded ---- */
  visit.said.forEach(draw);
  // A game left halfway goes on where it was; the rounds before it are over.
  round = visit.said.at(-1)?.guess ?? null;
  log.querySelectorAll('[data-guess]').forEach((b) => { b.disabled = !round || b.closest('.pudgesaid') !== log.lastElementChild; });
  const arrive = () => {
    if (visit.hidden) return;
    const pictures = [...still.querySelectorAll('img')];
    pictures.forEach((img) => { img.src = img.dataset.src; });
    root.hidden = false;
    watchBar();
  };
  if (document.readyState === 'complete') arrive();
  else window.addEventListener('load', arrive, { once: true });
}
