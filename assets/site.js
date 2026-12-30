// Shared by every page. Everything here is copied word for word from the home page (index.html and landing.js), under the
// same names, so it can be dropped in favor of the site's own control file. Two changes, both in the research chat: it is
// wrapped in a function, research(), so a page decides when it starts, and it measures its own scale() so it also works
// inside a device that is drawn smaller. On the home page that scale is 1 and nothing changes. One answer drops a hyphen.

// Light or dark. The page keeps its own data-mode: the header button's choice first (remembered in this browser),
// then #light or #dark in the address, then the viewer's theme.
{ const root = document.documentElement, ok = v => v === 'light' || v === 'dark', os = matchMedia('(prefers-color-scheme: dark)'); let hold = '';
  try { const v = localStorage.getItem('aextil-theme'); if (ok(v)) hold = v; } catch {}
  const set = () => { const m = hold || (ok(root.dataset.theme) ? root.dataset.theme : os.matches ? 'dark' : 'light'), c = m === 'dark' ? 'dark' : 'only light';
    if (root.dataset.mode !== m) root.dataset.mode = m;
    // inline and important, so a browser's forced dark mode or the surrounding app cannot repaint the page
    if (root.style.getPropertyValue('color-scheme') !== c || root.style.getPropertyPriority('color-scheme') !== 'important') root.style.setProperty('color-scheme', c, 'important'); };
  const link = () => { const h = location.hash.slice(1); if (ok(h)) hold = h; set(); };
  link(); addEventListener('hashchange', link); os.addEventListener('change', set);
  new MutationObserver(set).observe(root, { attributeFilter: ['data-theme', 'data-mode', 'style'] });
  document.addEventListener('click', e => { if (!e.target.closest('#mode')) return; hold = root.dataset.mode === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('aextil-theme', hold); } catch {} set(); }); }

const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
const css = n => { const e = document.createElement('i'); e.style.color = `var(${n})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };

const fade = el => { if (!calm.matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: 'ease-out' }); };

// ---- The icons for sending a response, and what follows it
const ok = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 21l8 8 17-18"/></svg>';
const SEND = [['Review', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 20s6-11 17-11 17 11 17 11-6 11-17 11S3 20 3 20z"/><circle cx="20" cy="20" r="5"/></svg>'], ['Approve', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 33l3-10L27 6l7 7-17 17z"/></svg>'], ['Send from your email', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 9h32v22H4zM4 10l16 13 16-13"/></svg>']];
const AFTER = [['Solicitation posted', 'Linked to this response'], ['Amendment', 'Change flagged for you'], ['Outcome', 'Lesson suggested, you approve it']];

// ---- Research chat: a question is typed, sent, looked up and answered with people to contact. Sample data.
const CHATS = [
  { title: 'Fort Alden hangar', when: 'Today', end: 'R. Alvarez is the best first call, since that notice is the newest.', q: 'I heard at a conference today that Fort Alden is getting a new hangar contract soon. Is this true, and who can I reach out to?',
    a: 'Likely, but not confirmed.', more: 'A Sources Sought for hangar repairs at Fort Alden was posted on December 2. No solicitation is out yet, so there is still time to introduce yourself. These are the people to reach out to:',
    who: [['R. Alvarez', 'is named on the December 2 notice', 'r.alvarez@alden.example'], ['T. Brandt', 'signed 9 of the last 14 building contracts here', 't.brandt@alden.example'], ['M. Okafor', 'signed the last hangar contract, in 2021', 'm.okafor@alden.example']] },
  { title: 'Lakemont VA HVAC', when: 'Yesterday', end: 'D. Marsh is the best first call, as the signer on the current contract.', q: 'The HVAC contract at Lakemont VA Medical Center should be ending soon. When is it up, and who handled it last time?',
    a: 'It ends on March 31, 2027.', more: 'No new notice has been posted for Lakemont yet. The same office signed the last two HVAC contracts. These are the people to reach out to:',
    who: [['D. Marsh', 'signed the current HVAC contract', 'd.marsh@lakemont.example'], ['L. Whitfield', 'signed the HVAC contract before it', 'l.whitfield@lakemont.example'], ['K. Osei', 'is named on 3 recent notices here', 'k.osei@lakemont.example']] },
  { title: 'Ridgeline AFB lighting', when: 'Last week', end: 'C. Hollis is the best first call, with the most airfield contracts signed.', q: 'Someone told me Ridgeline AFB has a runway lighting job coming up. Is it real, and who should I ask?',
    a: 'No public sign of it yet.', more: 'Nothing on SAM.gov mentions runway lighting at Ridgeline. These people handle its airfield work, so they are the ones to ask:',
    who: [['C. Hollis', 'signed 6 of the last 8 airfield contracts here', 'c.hollis@ridgeline.example'], ['N. Farrow', 'signed the last lighting contract, in 2022', 'n.farrow@ridgeline.example'], ['B. Tran', 'is named on 2 recent airfield notices', 'b.tran@ridgeline.example']] }];
function research() {
  const past = $('#past'), talk = $('#talk'), composer = $('#composer'), typed = composer.querySelector('.typed'), ph = composer.querySelector('.ph');
  let cur = 0, begun = false, done = false, timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const words = t => t.split(' ').map(w => `<i>${w}</i>`).join(' ');
  // The whole question is always laid out, with the untyped part invisible, so lines never jump while it is typed.
  const write = k => { typed.firstChild.textContent = CHATS[cur].q.slice(0, k); typed.lastChild.textContent = CHATS[cur].q.slice(k); fit(); };
  const scale = () => typed.getBoundingClientRect().height / typed.offsetHeight || 1;
  // The bar shows one line and opens another a few letters before the words reach it.
  function fit() {
    const lh = parseFloat(getComputedStyle(typed).lineHeight), rest = typed.lastChild.firstChild; let n = 1;
    if (typed.firstChild.textContent) {
      const r = document.createRange(); r.selectNodeContents(typed); if (rest) r.setEnd(rest, Math.min(6, rest.length));
      const tops = [...r.getClientRects()].map(q => q.top); if (tops.length) n = 1 + Math.round((Math.max(...tops) - Math.min(...tops)) / scale() / lh);
    }
    composer.style.setProperty('--n', n); composer.style.setProperty('--m', Math.max(n, Math.round(typed.offsetHeight / lh)));
  }
  new ResizeObserver(fit).observe(typed);
  past.innerHTML = CHATS.map((c, i) => `<button class="it" data-i="${i}"><b>${c.title}</b><span>${c.when}</span><small>${c.q}</small></button>`).join('');
  // state: 'idle' waits empty, 'play' runs the exchange, 'end' shows it finished.
  function show(n, state) {
    timers.forEach(clearTimeout); timers = []; cur = n; done = state === 'end'; const c = CHATS[n];
    [...past.children].forEach((b, i) => b.setAttribute('aria-pressed', i === n));
    talk.innerHTML = `<p class="said"><span>${c.q}</span></p><div class="reply"><p class="seek"><span><i></i><i></i><i></i></span>Checking notices and award records</p><div class="ans"><p><b>${words(c.a)}</b> ${words(c.more)}</p><ul>${c.who.map(p => `<li><b>${words(p[0])}</b> ${words(p[1] + '.')} <em>${words(p[2])}</em></li>`).join('')}</ul><p>${words(c.end)}</p></div></div>`;
    talk.dataset.at = done ? 3 : 0; composer.classList.remove('typing'); ph.textContent = done ? 'Ask another' : 'Ask about any site'; write(0);
    if (state !== 'play') return;
    let at = 700; later(() => composer.classList.add('typing'), at - 200);
    for (let k = 1; k <= c.q.length; k++) { later(() => write(k), at); at += /[.,?]/.test(c.q[k - 1]) ? 240 : 26 + (k * 7 % 5) * 5; }
    later(send, at += 450);
    later(() => { talk.dataset.at = 2; }, at += 1000);
    later(answer, at += 2000);
  }
  // The question leaves the composer from exactly where it was typed and settles in the thread.
  function send() {
    const said = talk.querySelector('.said'), a = typed.getBoundingClientRect(), b = said.firstChild.getBoundingClientRect(), t = said.getBoundingClientRect(), k = scale();
    composer.classList.remove('typing'); write(0); talk.dataset.at = 1;
    said.animate([{ transform: `translate(${(a.left - t.left) / k - 18}px,${(a.top - t.top) / k - 10}px)` }, { transform: 'none' }], { duration: 950, easing: 'cubic-bezier(.45,0,.15,1)' });
  }
  function answer() {
    talk.dataset.at = 3; let at = 200;
    const appear = (el, ms) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay: at, easing: 'ease-out', fill: 'backwards' });
    // One reply, written straight through from the first word to the last.
    talk.querySelectorAll('.ans p, .ans li').forEach(p => { appear(p, 300); p.querySelectorAll('i').forEach(w => { appear(w, 350); at += 50; }); at += 120; });
    later(() => { done = true; ph.textContent = 'Ask another'; }, at + 400);
  }
  const run = n => { begun = true; show(n, calm.matches ? 'end' : 'play'); };
  past.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    run(+b.dataset.i); };                                          // every chat plays from its first letter, each time it is opened
  composer.onclick = () => { if (done) run((cur + 1) % CHATS.length); };
  show(0, calm.matches ? 'end' : 'idle');
  return { run, show };
}
