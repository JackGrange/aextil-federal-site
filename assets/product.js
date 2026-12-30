// The product page: a laptop running Aextil Federal and an iPhone running the BD Research Tool, standing in one studio. Pick
// one and it comes to the front, while the other waits behind it, out of focus. The laptop is a guided path: one step is lit
// at a time and nothing else responds until the last one is done. Then the whole app opens up.
// Needs site.js and app-demo.js first. The steps and their words are in app-demo.js.
{
  const { STEPS, TABS, STAGE, PAGES, DOCS } = APP;
  // The iPhone: what to do and why, for each question, then the end
  const PHONE = [['Send the question.', 'You just heard a hangar contract is coming. Find out if it is true.'], ['Ask about the next lead.', 'A contract is ending. See when, and who signed it.'], ['Check one more rumor.', 'When nothing is confirmed, it says so.'], ['Three leads checked.', 'Each answer named a person to call and the reason to call them.']];
  const demo = $('#demo'), devices = [$('#mac'), $('#phone')], tabs = $('#tabs'), panel = $('#panel'), pane = $('#pane'), menu = $('#menu'), spot = $('#spot'), soon = $('#soon'), say = $('#say'), when = $('#when'), next = $('#next'), why = $('#why'), ways = $('#ways'), composer = $('#composer');
  let open = '', st = APP.fresh(), past = [], timers = [], asked = 0, busy = false, last = new Map();
  const later = (f, ms) => timers.push(setTimeout(f, ms)), walking = () => st.i < STEPS.length, ease = 'cubic-bezier(.2,.7,.2,1)';
  const rise = (el, delay = 0, from = 8) => { if (!calm.matches) el.animate([{ opacity: 0, transform: `translateY(${from}px)` }, { opacity: 1, transform: 'none' }], { duration: 480, delay, easing: ease, fill: 'backwards' }); };
  function tell(el, html, delay) { if (el.dataset.now === html) return; el.dataset.now = html; el.innerHTML = html; if (html) rise(el, delay); }

  // ---- The coach beside the device
  function coach(label, title, use, todo, reason, links) {
    soon.hidden = !label; tell(soon, label); tell(say, title); tell(when, use, 50); tell(next, todo, 100); tell(why, reason, 150); tell(ways, links, 0);
  }
  const END = '<a class="btn go" href="contact.html">Request access</a>';

  // ---- The app. Parts that are new fade in, parts that changed fade over, parts that moved slide to their new place.
  function draw() {
    const page = open === 'mac' ? st.page : 'today', view = page + (page === 'opp' ? st.sec : ''), turn = pane.dataset.view !== view; st.free = !walking(); const was = new Map();
    if (!turn) pane.querySelectorAll('[data-k]').forEach(e => was.set(e.dataset.k, e.offsetTop));
    const y = turn ? 0 : pane.scrollTop; pane.dataset.view = view; pane.innerHTML = PAGES[page](st); pane.scrollTop = y;
    const now = new Map(), parts = [...pane.querySelectorAll('[data-k]')]; parts.forEach(e => now.set(e.dataset.k, e.outerHTML));
    [...menu.children].forEach(b => { if (b.dataset.page === page || page === 'opp' && b.dataset.page === 'opps') b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    light(); let n = 0;
    if (open === 'mac' && !calm.matches) parts.forEach(e => { const k = e.dataset.k, dy = was.has(k) ? was.get(k) - e.offsetTop : 0;
      if (turn) { if (e.parentElement.closest('[data-k]') === null) rise(e, 60 * n++, 12); }
      else if (!was.has(k)) rise(e, 120);
      else if (dy && !e.parentElement.closest('[data-k]')) e.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 500, easing: ease });
      else if (now.get(k) !== last.get(k) && !e.querySelector('[data-k]')) e.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' }); });
    last = now;
  }
  // Light the next step and switch everything else off. The light takes the edge and corners of the part itself. A whole page,
  // or a part too tall for a small window, is lit without a line and can be scrolled.
  function light() {
    const step = open === 'mac' && walking() && STEPS[st.i], area = step && panel.querySelector(step[1]);
    panel.querySelectorAll('.cue,.hit,.solo').forEach(x => x.classList.remove('cue', 'hit', 'solo'));
    const hits = step && step[2] && !st.busy ? [...panel.querySelectorAll(step[2])] : [], solo = !!area && hits.length === 1 && hits[0].offsetWidth > area.offsetWidth - 6;
    panel.querySelectorAll('button').forEach(b => { const off = step && !hits.includes(b); b.tabIndex = off ? -1 : 0; if (off) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); });
    hits.forEach(b => b.classList.add(hits.length > 1 ? 'hit' : 'cue')); if (solo) hits[0].classList.add('solo');
    const inside = !!area && pane.contains(area) && area !== pane, whole = !!area && (area === pane || inside && area.offsetHeight > pane.clientHeight - 8);
    pane.style.overflowY = step && !whole ? 'hidden' : 'auto';
    ['on', 'page', 'solo'].forEach((c, i) => spot.classList.toggle(c, [!!area, whole, solo][i])); if (!area) return;
    // A part is measured where it comes to rest, even while it is still sliding in.
    const slide = x => { let y = 0; for (; x && x !== panel; x = x.parentElement) { const t = getComputedStyle(x).transform; if (t !== 'none') y += new DOMMatrix(t).m42; } return y; };
    const k = panel.getBoundingClientRect().width / panel.offsetWidth, box = x => { const r = x.getBoundingClientRect(), p = panel.getBoundingClientRect(); return { x: (r.left - p.left) / k, y: (r.top - p.top) / k - slide(x), w: r.width / k, h: r.height / k }; };
    const b = whole ? { x: 0, y: pane.offsetTop, w: panel.offsetWidth, h: pane.clientHeight } : box(area), see = whole ? hits[0] : area;
    // Bring the part into view first, stopping at the top of a card where possible, so nothing is left half shown.
    if (see && pane.contains(see)) {
      const r = box(see), top = r.y - pane.offsetTop, room = pane.clientHeight - r.h, max = pane.scrollHeight - pane.clientHeight, at = pane.scrollTop;
      if (top < 6 || top > room - 6) {
        const fits = y => top + at - y >= 0 && top + at - y <= room, near = at + top - room / 2, stops = [0, ...[...pane.children].map(c => c.offsetTop - 12)].map(y => Math.max(0, Math.min(max, y))).filter(fits);
        const to = stops.sort((x, y) => Math.abs(x - near) - Math.abs(y - near))[0] ?? Math.max(0, Math.min(max, near));
        if (!whole) b.y += at - to; pane.scrollTo({ top: to, behavior: calm.matches ? 'instant' : 'smooth' });
      }
    }
    Object.assign(spot.style, { transform: `translate(${b.x}px,${b.y}px)`, width: b.w + 'px', height: b.h + 'px', borderRadius: whole ? '0' : getComputedStyle(area).borderRadius });
  }
  function guide() {
    const go = walking(), step = STEPS[st.i], cur = go ? step[0] : STAGE[st.page], t = go && step[0] !== STAGE[st.page] ? TABS[cur] : APP.tab(st);
    [...tabs.children].forEach((b, i) => { const all = STEPS.filter(s => s[0] === i).length, done = STEPS.slice(0, st.i).filter(s => s[0] === i).length;
      b.style.setProperty('--p', done / all); b.setAttribute('aria-selected', i === cur); b.tabIndex = i === Math.max(cur, 0) ? 0 : -1; b.disabled = go && i !== cur; });
    panel.setAttribute('aria-labelledby', 'tab' + Math.max(cur, 0));
    if (go) coach('', t[2], t[3], st.busy && !st.sure ? 'Reading your documents.' : step[3], step[4], (step[2] ? '' : '<button class="btn go cue" data-on="1">Continue</button>') + (past.length ? '<button data-back="1">Previous step</button>' : '') + '<button data-open="">Close</button>');
    else coach('', st.roam ? t[2] : 'That is the full workflow.', st.roam ? t[3] : 'Every tab is open to explore.', '', '', END + '<button data-again="1">Start over</button><button data-open="">Close</button>');
    next.disabled = !go || st.busy || !step[2] || innerWidth > 1000;
  }
  function talkStep() {
    const p = PHONE[Math.min(asked - (busy ? 1 : 0), 3)], end = asked > 2 && !busy; composer.classList.toggle('cue', !busy && !end);
    coach('BD Research Tool', 'Got a lead? Get the facts.', 'Use it at a conference, or on the way to a meeting.', p[0], p[1], (end ? END : '') + '<button data-open="">Close</button>'); next.disabled = busy || end || innerWidth > 1000;
  }
  const refresh = () => { draw(); if (open === 'mac') guide(); else if (open === 'phone') talkStep(); };

  // ---- Bringing a device to the front, or going back to both
  const chat = research();
  function show(kind, still) {
    const swap = () => {
      open = kind; demo.dataset.open = kind; document.documentElement.dataset.front = kind; timers.forEach(clearTimeout); timers = []; busy = false; asked = 0; composer.classList.remove('cue');
      if (st.busy) { st.busy = false; st.read = DOCS.length; st.i++; }
      devices.forEach(d => { const on = d.id === kind; d.querySelector('.screen').inert = !on; d.querySelector('.pick').hidden = on; });
      chat.show(0, kind === 'phone' ? 'idle' : 'end'); refresh(); scrollTo({ top: 0, behavior: 'instant' });
    };
    if (still || calm.matches || !document.startViewTransition) { swap(); return Promise.resolve(); }
    return document.startViewTransition(swap).updateCallbackDone;
  }

  tabs.innerHTML = TABS.map((t, i) => `<button role="tab" id="tab${i}" aria-controls="panel">${t[1]}</button>`).join(''); menu.innerHTML = APP.menu;
  tabs.onclick = e => { const i = [...tabs.children].indexOf(e.target.closest('button')); if (i >= 0 && !walking()) { st.page = TABS[i][0]; st.roam = true; refresh(); } };
  tabs.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !walking()) { const i = (STAGE[st.page] + d + TABS.length) % TABS.length; st.page = TABS[i][0]; st.roam = true; refresh(); tabs.children[i].focus(); } };
  // On a small screen the step beside the laptop can be pressed too, because the laptop is drawn small there.
  next.onclick = () => { if (open === 'phone') composer.click(); else panel.querySelector(STEPS[st.i][2])?.click(); };
  const focusNext = () => (panel.querySelector('.cue,.hit') || ways.querySelector('.cue') || (walking() ? panel : tabs.children[Math.max(STAGE[st.page], 0)])).focus({ preventScroll: true });
  panel.onclick = e => {
    const b = e.target.closest('button'), go = walking();
    if (go && (!b || st.busy || !STEPS[st.i][2] || !b.matches(STEPS[st.i][2]))) { if (!calm.matches) spot.animate([{ outline: '0 solid rgb(124 172 228/.55)' }, { outline: '9px solid rgb(124 172 228/0)' }], { duration: 650, easing: 'ease-out' }); return; }      // a small pulse says: here
    if (!b) return;
    if (go) past.push(structuredClone(st));
    if (b.dataset.add) { const read = () => { st.read++; if (st.read >= DOCS.length) { st.busy = false; st.i++; } refresh(); if (st.busy) later(read, 950); }; if (calm.matches) { st.read = DOCS.length; st.i++; } else { st.busy = true; later(read, 950); } }
    else { APP.press(st, b.dataset); if (go && STEPS[st.i][5]) { st.busy = true; later(() => { st.busy = false; st.i++; refresh(); if (!e.detail) focusNext(); }, STEPS[st.i][5]); } else if (go) st.i++; else if (b.dataset.page) st.roam = true; }
    refresh();
    if (!e.detail) focusNext();       // keyboard presses only
  };
  // The iPhone answers one question at a time. Its own chat code says when an answer is finished.
  composer.addEventListener('click', e => { e.stopImmediatePropagation(); if (busy) return; busy = true; chat.run(asked++ % 3); talkStep(); }, true);
  new MutationObserver(() => { if (busy && composer.textContent.includes('Ask another')) { busy = false; talkStep(); } }).observe(composer.querySelector('.ph'), { childList: true });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open],[data-back],[data-again],[data-on]'); if (!b || !b.matches('button') || panel.contains(b)) return; const d = b.dataset;
    if (d.on) { past.push(structuredClone(st)); st.i++; refresh(); if (!e.detail) focusNext(); return; }
    if (d.back || d.again) { timers.forEach(clearTimeout); timers = []; if (d.again) { st = APP.fresh(); past = []; } else st = past.pop(); refresh(); return; }
    show(d.open).then(() => { if (!e.detail) (d.open === 'mac' ? panel.querySelector('.cue,.hit') || ways.querySelector('.cue') || panel : d.open ? composer : $('#mac .pick')).focus({ preventScroll: true }); });
  });
  // The background: anywhere in the scene that is not a device or a control goes back to both.
  demo.addEventListener('click', e => { if (open && !e.composedPath().some(x => x.matches?.('header,.tabs,.device,.note,a,button')) && !String(getSelection())) show(''); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) show('').then(() => $('#mac .pick').focus({ preventScroll: true })); });
  // Each screen is laid out once at its own size and drawn to fit its device, so the device and everything on it scale as one.
  const size = new ResizeObserver(() => { devices.forEach(d => { const s = d.querySelector('.screen'); s.style.setProperty('--s', s.clientWidth / s.querySelector('.app').offsetWidth); }); if (open === 'mac') { light(); guide(); } });
  devices.forEach(d => { size.observe(d.querySelector('.screen')); size.observe(d.querySelector('.app')); });
  pane.addEventListener('scrollend', () => { if (open === 'mac' && walking() && pane.style.overflowY === 'hidden') light(); });
  // product.html#laptop and product.html#iphone open straight on that device
  show({ '#laptop': 'mac', '#iphone': 'phone' }[location.hash] || '', true);
}
