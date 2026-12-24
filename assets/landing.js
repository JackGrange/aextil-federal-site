// Everything below the hero: the notice field, the product demo and the time comparison.
{
  const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const css = n => { const e = document.createElement('i'); e.style.color = `var(${n})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };

  // ---- Notices: 17,734 dots, all alike until they are read. Reading runs line by line, slowly at first:
  // waste drops into a heap, the 306 light up blue where they stand, and at the end they form the logo.
  // It plays by itself when the field is in view, and again after it has left the screen.
  {
    const ALL = 17734, FIT = 306, cv = $('#field'), g = cv.getContext('2d');
    let W, H, gx, gy, bx, by, tx, ty, fx, fd, gj, bj, s, R, gt, bt, t = 0, ran = false, colors;
    const HOLD = .5, READ = 5.3, PACE = 1.6, FALL = 1.2, GATHER = HOLD + READ + .7, END = GATHER + 2.5;      // seconds; PACE above 1 starts slow
    let mx = 0, my = 0, cx = 0, cy = 0, over = false, open = 0, now = 0;      // the cursor, its eased position, and how far the circle is open
    // The logo's strokes as rows of dots: top edge, bottom edge, dots across, dots along. They add up to 306.
    const MARK = [[264, 113, 296, 165, 71, 397, 139, 397, 5, 28], [308, 186, 340, 237, 195, 352, 264, 352, 5, 16], [317, 304, 351, 255, 376, 397, 442, 397, 5, 14], [214, 362, 269, 362, 190, 397, 246, 397, 4, 4]];
    const SHADE = [.2, .34, .48, .64, .85, 1], bins = SHADE.map(() => new Float32Array(ALL * 2)), used = SHADE.map(() => 0);
    const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function layout() {
      const d = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W) return;
      cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); seed = 7;
      s = Math.sqrt(W * H / ALL); let cols = Math.floor(W / s), rows = Math.ceil(ALL / cols); const sx = W / cols, sy = H / rows;
      const chosen = new Set(); while (chosen.size < FIT) chosen.add(Math.floor(rnd() * ALL));
      gx = new Float32Array(ALL - FIT); gy = new Float32Array(ALL - FIT); bx = new Float32Array(FIT); by = new Float32Array(FIT); gt = new Float32Array(ALL - FIT); bt = new Float32Array(FIT); let a = 0, b = 0;
      for (let i = 0; i < ALL; i++) { const x = (i % cols + .5) * sx, y = ((i / cols | 0) + .5) * sy, when = HOLD + READ * (i / ALL) ** (1 / PACE); if (chosen.has(i)) { bt[b] = when; bx[b] = x; by[b++] = y; } else { gt[a] = when; gx[a] = x; gy[a++] = y; } }
      // Where the waste lands (depth 0 is the far edge of the heap), and a little delay for each dot.
      fx = gx.map(x => x + (rnd() - .5) * s * 5); fd = gy.map(y => clamp(y / H + (rnd() - .5) * .16)); gj = gx.map(() => rnd() * .3); bj = bx.map(() => rnd() * .3);
      const u = Math.min(H * .6 / 284, W * .84 / 371), spots = []; R = u * 4.1;
      for (const [ax, ay, ex, ey, dx, dy, hx, hy, n, m] of MARK) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const p = (i + .5) / n, q = (j + .5) / m, x = (ax + (ex - ax) * p) * (1 - q) + (dx + (hx - dx) * p) * q, y = (ay + (ey - ay) * p) * (1 - q) + (dy + (hy - dy) * p) * q;
        spots.push([W / 2 + (x - 256.5) * u, H * .03 + (y - 113) * u]); }
      spots.sort((m, n) => m[0] - n[0]);
      tx = new Float32Array(FIT); ty = new Float32Array(FIT);
      // Left goes to left and right to right, so the dots gather instead of crossing.
      [...bx.keys()].sort((m, n) => bx[m] - bx[n]).forEach((m, i) => { tx[m] = spots[i][0]; ty[m] = spots[i][1]; });
      draw();
    }
    const paint = () => { colors = { grey: css('--soft'), blue: css('--c') }; };
    function draw() {
      if (!W) return; const z = Math.max(1.1, s * .32), reach = Math.min(120, W * .2); let kept = 0; g.clearRect(0, 0, W, H); used.fill(0);
      for (let i = 0; i < gx.length; i++) {
        const x0 = gx[i], y0 = gy[i], d = fd[i], p = clamp((t - gt[i] - gj[i]) / FALL), e = p * p;
        const roll = Math.sin(x0 * .009 + y0 * .014 - now * .9) * .6 + Math.sin(x0 * .004 - y0 * .02 - now * .6) * .4;
        let x = x0 + (fx[i] - x0) * p, y = y0 + roll * 3 * p; y += (H * (.72 + .25 * d) + roll * (4 + 9 * d) - y) * e;
        // The cursor parts the grey into a clean ring and leaves the blue ones standing.
        if (open > .01) { const dx = x - cx, dy = y - cy, q = dx * dx + dy * dy; if (q < reach * reach && q > .01) { const l = Math.sqrt(q), f = (reach * .72 - l * .72) * open / l; x += dx * f; y += dy * f; } }
        // The line being read is the brightest thing in the field.
        const b = !p && t > HOLD && t > gt[i] - .25 ? 5 : Math.min(4, clamp((roll * p + 1) * .5) * (1 - p * .45 * (1 - d)) * 5 | 0), n = used[b]; bins[b][n] = x; bins[b][n + 1] = y; used[b] = n + 2;
      }
      // Unread dots hold still in one even grey; the wave only comes in as they fall (p above). A good notice looks like any other until it is read.
      for (let i = 0; i < FIT; i++) { if (t >= bt[i]) { kept++; continue; } const n = used[2]; bins[2][n] = bx[i]; bins[2][n + 1] = by[i]; used[2] = n + 2; }
      $('#readn').textContent = Math.round(ALL * clamp((t - HOLD) / READ) ** PACE).toLocaleString('en-US'); $('#keepn').textContent = kept;
      g.fillStyle = colors.grey;
      SHADE.forEach((a, b) => { g.globalAlpha = a; const L = bins[b]; for (let i = 0; i < used[b]; i += 2) g.fillRect(L[i] - z / 2, L[i + 1] - z / 2, z, z); });
      g.globalAlpha = 1; g.fillStyle = colors.blue; g.beginPath();
      for (let i = 0; i < FIT; i++) {
        if (t < bt[i]) continue;
        const p = clamp((t - GATHER - bx[i] / W * .6 - bj[i]) / 1.6), e = p * p * (3 - 2 * p), x = bx[i] + (tx[i] - bx[i]) * e, y = by[i] + (ty[i] - by[i]) * e;
        const w = open * clamp(1 - Math.hypot(x - cx, y - cy) / reach), r = Math.max(1.8, s * .42) * (1 - e) * (1 + w * 1.4 + 2 * clamp(1 - (t - bt[i]) / .8)) + R * e * (1 + w * .3);
        g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.3); }
      g.fill();
    }
    let last = 0, raf = 0, near = false;
    function tick(ms) {
      raf = requestAnimationFrame(tick); const d = Math.min(.05, Math.max(0, ms - last) / 1000), f = 1 - Math.exp(-d * 12); last = ms; now += d;
      if (ran) t = Math.min(END, t + d);
      cx += (mx - cx) * f; cy += (my - cy) * f; open += ((over ? 1 : 0) - open) * f * .7; draw();
    }
    // Runs only while the field is on screen, and holds still for reduced motion.
    function sync() { cancelAnimationFrame(raf); if (calm.matches) { t = END; open = 0; draw(); } else if (near) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    new IntersectionObserver(([e]) => { near = e.isIntersecting; if (!near && t >= END && !calm.matches) { t = 0; ran = false; draw(); } sync(); }).observe(cv); calm.addEventListener('change', sync);
    cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (!over && open < .05) { cx = mx; cy = my; } over = true; }, { passive: true });
    for (const n of ['pointerleave', 'pointercancel']) cv.addEventListener(n, () => { over = false; });
    paint(); const size = new ResizeObserver(layout); size.observe(cv);
    const seen = new IntersectionObserver(([e]) => { if (e.intersectionRatio >= .6) ran = true; }, { threshold: .6 }); seen.observe(cv);
    const recolor = () => { paint(); draw(); }; matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolor);
    const theme = new MutationObserver(recolor); theme.observe(document.documentElement, { attributeFilter: ['data-mode'] });
  }

  // ---- The pursuit: one messy Sources Sought notice becomes a response. Plays by itself up to Decide, then waits for a person.
  {
    // q: the clean question. a: the answer from the record, with its source. Questions with picks belong to a person.
    const QS = [
      { q: 'Company details', a: 'Northwind Federal Constructors LLC', src: 'Company profile' },
      { q: 'Set-aside status', a: 'Small business under NAICS 236220', src: 'Certifications' },
      { q: 'Similar projects', a: 'Aircraft hangar rehabilitation, $31,200,000', src: 'Past performance' },
      { q: 'Bonding capacity', ask: 'Does your bonding cover a job this size?', picks: [['Yes', 'Our bonding covers a project of this size.'], ['Not yet', 'We would raise our bonding before award.']] },
      { q: 'Prime or partner', ask: 'Would you bid this as the prime?', picks: [['As the prime', 'We would bid as the prime contractor.'], ['With a partner', 'We would bid with a teaming partner.']] }];
    // The posting's own words around the five questions, whose names appear in it word for word so they can lift straight out.
    const NOISE = ['Project: Renovate Aircraft Maintenance Hangar, see Attachment 2 (rev B). The Government is conducting market research and interested firms shall submit the following by email: a) ', ' incl. UEI and CAGE, (2) current ', ' under NAICS 236220, resumes are not required at this time. iii. ', ' completed in the last 7 yrs w/ dollar value, max 10 pages, 12 pt font. Para 4.2(c) supersedes 4.2(b). Also state ', ' (single and aggregate) and whether the firm would propose as ', ' if a solicitation is issued. The Government will not reimburse costs incurred. No telephone inquiries, late responses may not be considered.'];
    const ok = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 21l8 8 17-18"/></svg>';
    const SEND = [['Review', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 20s6-11 17-11 17 11 17 11-6 11-17 11S3 20 3 20z"/><circle cx="20" cy="20" r="5"/></svg>'], ['Approve', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 33l3-10L27 6l7 7-17 17z"/></svg>'], ['Send from your email', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 9h32v22H4zM4 10l16 13 16-13"/></svg>']];
    const AFTER = [['Solicitation posted', 'Linked to this response'], ['Amendment', 'Change flagged for you'], ['Outcome', 'Lesson suggested, you approve it']];
    const STAGES = [['Search', 'Sources Sought notices, straight from SAM.gov.', 3300], ['Decipher', 'Five questions, buried in one block of text.', 10400], ['Draft', 'Answered with facts from your own record.', 9400], ['Decide', 'The calls that matter stay yours.', 0], ['Send', 'Nothing leaves without you.', 0]];
    const tabs = $('#tabs'), panel = $('#panel'), say = $('#say'), pane = $('#pane'), act = $('#act'), sheet = $('#sheet');
    let cur = 0, step = 0, picks = {}, timers = [], begun = false;
    const later = (f, ms) => timers.push(setTimeout(f, ms));
    const open = () => QS.filter((x, i) => x.picks && picks[i] === undefined).length;
    tabs.innerHTML = STAGES.map((s, i) => `<button role="tab" id="tab${i}" aria-controls="panel">${s[0]}</button>`).join('');
    sheet.innerHTML = QS.map((x, i) => `<li style="--w:${[44, 58, 50, 38, 54][i]}%"><b>${x.q}</b><small></small><span></span></li>`).join('');
    // level 0: still buried, 1: question found, 2: answered, or waiting for a person
    function row(i, level, landed) {
      const x = QS[i], li = sheet.children[i], mine = x.picks, has = !mine || picks[i] !== undefined;
      li.className = level ? 'q' + (level > 1 ? has ? ' a' : ' ask' : '') + (landed ? ' land' : '') : '';
      li.children[1].textContent = level < 2 ? '' : !mine ? x.src : has ? 'Your call' : 'Needs you';
      li.children[2].textContent = level < 2 || !has ? '' : mine ? mine[picks[i]][1] : x.a;
      tally();
    }
    const tally = () => { const c = act.querySelector('.cnt'); if (c) c.textContent = `${sheet.querySelectorAll('.a').length} of ${QS.length} ready`; };
    const count = () => { act.innerHTML = '<span class="cnt"></span>'; tally(); };
    const fade = el => { if (!calm.matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: 'ease-out' }); };
    function tell(text) { if (say.textContent !== text) { say.textContent = text; fade(say); } }
    // Swap the left side only when it really changes, so stages that share a view flow into each other.
    function view(name, html) {
      const old = pane.dataset.view || ''; if (old === name) return;
      pane.dataset.view = name; pane.innerHTML = html; if (old.split(' ')[0] !== name.split(' ')[0]) fade(pane);
    }
    // The exact box of an element's text, or nothing when it wraps.
    const textBox = el => { const r = document.createRange(); r.selectNodeContents(el); const q = r.getClientRects(); return q.length === 1 ? q[0] : null; };
    const wide = matchMedia('(min-width: 1001px)'), soft = v => { v = Math.min(1, Math.max(0, v)); return v * v * v * (v * (v * 6 - 15) + 10); };
    // Carry the words themselves to their line in the response. Two copies travel as one, the first in the style they
    // leave and the second in the style they land in, so both ends sit exactly on the still text.
    function fly(from, i, level) {
      const li = sheet.children[i], to = li.children[level > 1 ? 2 : 0];
      if (level > 1) { li.children[1].textContent = QS[i].src; to.textContent = QS[i].a; }      // still invisible, but gives the line its final layout
      const a = wide.matches && textBox(from), b = a && textBox(to);
      if (!b) { row(i, level); return; }                            // stacked or wrapped: the line just fades in
      li.classList.add('inc');
      const box = panel.getBoundingClientRect(), mix = (p, q, k) => p + (q - p) * k;
      const copies = [[from, a], [to, b]].map(([src, r], n) => {
        const el = document.createElement('div'), c = getComputedStyle(src);
        el.className = 'fly' + (!n && level === 1 ? ' chip' : ''); el.setAttribute('aria-hidden', 'true'); el.textContent = from.textContent;
        Object.assign(el.style, { left: r.left - box.left + 'px', top: r.top - box.top + 'px', lineHeight: r.height + 'px', fontSize: c.fontSize, fontWeight: c.fontWeight, letterSpacing: c.letterSpacing, color: c.color });
        panel.append(el);
        // Level with its line first, then straight across, so it never passes over another row.
        const frames = Array.from({ length: 61 }, (_, f) => {
          const t = f / 60, ey = soft(t / .6), ex = soft((t - .25) / .75), k = soft((ex - .72) / .24);
          return { transform: `translate(${mix(a.left, b.left, ex) - r.left}px,${mix(a.top, b.top, ey) - r.top}px) scale(${mix(a.width, b.width, ex) / r.width},${mix(a.height, b.height, ex) / r.height})`, opacity: n ? k : 1 - k };
        });
        return [el, el.animate(frames, { duration: 1500, fill: 'both' })];
      });
      copies[1][1].onfinish = () => { row(i, level, true); copies.forEach(c => c[0].remove()); };
    }
    const notice = c => `<p class="raw ${c}">${NOISE.map((n, i) => `<span>${n}</span>${QS[i] ? `<mark>${QS[i].q}</mark>` : ''}`).join('')}</p>`;
    // Your record and your decisions, line for line with the response beside them.
    const ledger = () => `<ol class="rows led">${QS.map((x, i) => x.picks ? `<li class="mine"><b>${x.ask}</b><div class="acts2 picks">${x.picks.map((p, k) => `<button class="btn" data-pick="${i}" data-k="${k}" aria-pressed="${picks[i] === k}">${p[0]}</button>`).join('')}</div></li>` : `<li class="fact"><b>${x.a}</b><span>${x.src}</span></li>`).join('')}</ol>`;
    // While a question is open, the heading, its two choices and the next button all say that an answer is what moves this on.
    function guide() {
      const n = open(), next = act.querySelector('[data-go]');
      tell(n ? n === 1 ? 'One more answer to continue.' : 'Answer these two to continue.' : STAGES[3][1]);
      [...pane.firstChild.children].forEach((d, i) => d.classList.toggle('need', !!QS[i].picks && picks[i] === undefined));
      next.disabled = n > 0; next.textContent = n ? `${n} answer${n > 1 ? 's' : ''} to go` : 'Review and send';
    }
    function sending() {
      const n = open(), sent = !n && step === 3;
      tell(n ? n === 1 ? 'One answer still needs you.' : 'Two answers still need you.' : sent ? 'Sent by you. Still watching SAM.gov.' : STAGES[4][1]);
      if (n) act.innerHTML = '<button class="btn go" data-go="3">Decide now</button>'; else if (sent) act.innerHTML = '<button class="btn" data-again="1">Start over</button>'; else count();
      if (sent) view('after', `<ol class="rows">${AFTER.map(x => `<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join('')}</ol>`);
      else view(`send ${step} ${n}`, `<ol class="rows sends">${SEND.map((x, i) => `<li><button data-step="${i}" class="${i < step ? 'done' : ''}" ${!n && i === step ? '' : 'disabled'}><b>${x[0]}</b>${i < step ? ok : x[1]}</button></li>`).join('')}</ol>`);
    }
    function go(n, auto) {
      timers.forEach(clearTimeout); timers = []; panel.querySelectorAll('.fly').forEach(x => { x.getAnimations().forEach(m => m.cancel()); x.remove(); }); cur = n;
      const still = calm.matches, wait = STAGES[n][2];
      [...tabs.children].forEach((b, i) => { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1; b.classList.toggle('done', i < n); b.style.setProperty('--d', auto && wait ? wait + 'ms' : '.3s'); });
      panel.setAttribute('aria-labelledby', 'tab' + n); pane.classList.remove('out');
      if (n < 3) tell(STAGES[n][1]);
      if (n < 3) count();
      QS.forEach((x, i) => row(i, n > 2 ? 2 : n === 2 ? 1 : 0));
      if (n === 0) { pane.dataset.view = ''; view('notice', notice('reel')); }
      if (n === 1) {
        view('notice', notice('')); const raw = pane.firstChild; raw.classList.remove('sift');
        if (still) raw.classList.add('sift'); else later(() => raw.classList.add('sift'), 200);
        pane.querySelectorAll('mark').forEach((m, i) => { m.className = ''; if (still) { m.className = 'hit'; row(i, 1); } else { later(() => { m.className = 'hit'; }, 900 + i * 1500); later(() => fly(m, i, 1), 1900 + i * 1500); } });
      }
      if (n === 2) {
        const facts = QS.filter(x => !x.picks).length;
        view('ledger', ledger());
        [...pane.firstChild.children].forEach((d, i) => {
          d.classList.remove('on');
          if (QS[i].picks) { still ? row(i, 2) : later(() => row(i, 2), 7000 + (i - facts) * 700); return; }
          if (still) { d.classList.add('on'); row(i, 2); } else { later(() => d.classList.add('on'), 700 + i * 1700); later(() => fly(d.firstChild, i, 2), 1700 + i * 1700); }
        });
      }
      if (n === 3) {
        view('ledger', ledger());
        [...pane.firstChild.children].forEach((d, i) => d.classList.toggle('on', !!QS[i].picks));
        act.innerHTML = '<button class="btn go" data-go="4"></button>'; guide();
      }
      if (n === 4) sending();
      if (auto && wait && !still) { if (n === 1) later(() => pane.classList.add('out'), wait - 650); later(() => go(n + 1, true), wait); }
    }
    tabs.onclick = e => { const i = [...tabs.children].indexOf(e.target.closest('button')); if (i >= 0) { begun = true; go(i); } };
    tabs.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { begun = true; go((cur + d + STAGES.length) % STAGES.length); tabs.children[cur].focus(); } };
    panel.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.pick) {
        const i = +d.pick; picks[i] = +d.k; step = 0; row(i, 2);
        pane.querySelectorAll(`[data-pick="${i}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); guide(); return;
      }
      if (d.go) go(+d.go);
      if (d.step) { step++; sending(); }
      if (d.again) { picks = {}; step = 0; go(0, true); }
      if (!e.detail) (pane.querySelector('button:not(:disabled)') || act.querySelector('button') || panel).focus({ preventScroll: true });   // keyboard presses only
    };
    go(0);
    // Starts when the section fills enough of the screen, and goes back to the beginning once it has fully left.
    new IntersectionObserver(es => {
      const e = es[es.length - 1];
      if (!e.isIntersecting) { if (begun) { begun = false; picks = {}; step = 0; go(0); } return; }
      if (!begun && !calm.matches && (e.intersectionRatio >= .45 || e.intersectionRect.height >= innerHeight * .45)) { begun = true; go(0, true); }
    }, { threshold: [0, .15, .3, .45, .6] }).observe($('#product'));
  }

  /* Earlier product demo (Learn, Find, Prepare, Send, Follow up), kept for reference and not running.
  {
    const DOCS = ['Capability statement', 'Past performance sheets', 'Certifications'];
    const FACTS = [['Primary trade', 'Building construction, NAICS 236220', 0, 1], ['Projects on file', '24', 1, 1], ['Aircraft Maintenance Hangar Rehabilitation', '$31,200,000', 1, 0], ['Set-aside status', 'Small business', 2, 0]];
    const OPPS = [
      { n: 'Construct Egress Maintenance Facility, F-22', a: 'Army National Guard, Hawaii', y: 6, why: 'Building construction is your primary work, and it closely matches your record.', rec: 1 },
      { n: 'Renovate Building 1203, March Air Reserve Base', a: 'Army Corps of Engineers, Louisville', y: 6, why: 'You are eligible for this small business set-aside.', rec: 1 },
      { n: 'Deschutes NF Miller ST HVAC Updates', a: 'Forest Service', y: 5, why: 'The government classifies this job under a different trade code.', rec: 0 }];
    const ASKS = [['Company name', 1, 'Northwind Federal Constructors LLC (demonstration company).'], ['Set-aside status', 1, 'We are a small business under NAICS 236220.'], ['Similar projects', 1, 'Aircraft Maintenance Hangar Rehabilitation, $31,200,000. Structural rehabilitation, fire suppression and lighting, partially occupied throughout.'],
      ['Bonding capacity', 0, 'Our bonding capacity supports a project of this size.', 'Bonding capacity: needs your answer'], ['Point of contact', 0, 'Our point of contact is listed in the signature block.', 'Point of contact: needs your answer']];
    const LINE = [['Sources sought', 'Response sent', 'Your decision and the day you made it stay on the record.'], ['Solicitation posted', 'Same pursuit, next notice', 'Linked to the response you already sent.'], ['Amendment', 'Change flagged', 'The due date moved. You see it without checking.'], ['Outcome', 'Lesson suggested', 'You approve what it learns for next time.']];
    const ok = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 21l8 8 17-18"/></svg>', FLOW = [['Review', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 20s6-11 17-11 17 11 17 11-6 11-17 11S3 20 3 20z"/><circle cx="20" cy="20" r="5"/></svg>'], ['Approve', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 33l3-10L27 6l7 7-17 17z"/></svg>'], ['Send from your email', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 9h32v22H4zM4 10l16 13 16-13"/></svg>']];
    const st = { doc: -1, facts: FACTS.map(f => f[3]), opp: 0, dec: {}, ask: 3, done: ASKS.map(a => a[1]), step: 0, at: 0 };
    const V = {
      Learn: () => `<p class="lead">It reads your documents. You confirm the facts.</p><div class="two"><div class="li">${DOCS.map((d, i) => `<button class="it" data-doc="${i}" aria-pressed="${st.doc === i}"><b>${d}</b></button>`).join('')}</div>
        <div>${FACTS.map((f, i) => `<div class="row${st.doc >= 0 && st.doc !== f[2] ? ' dim' : ''}"><div><span>${f[0]}</span><b>${f[1]}</b></div>${st.facts[i] ? '<span class="tag">Confirmed</span>' : `<button class="tag" data-fact="${i}">Confirm</button>`}</div>`).join('')}</div></div>`,
      Find: () => { const o = OPPS[st.opp], d = st.dec[st.opp]; return `<p class="lead">Every match says why.</p><div class="two"><div class="li">${OPPS.map((o, i) => `<button class="it" data-opp="${i}" aria-pressed="${st.opp === i}"><b>${o.n}</b><small>${st.dec[i] ? st.dec[i] : o.rec ? 'Worth pursuing' : 'Not recommended'}</small></button>`).join('')}</div>
        <div><span class="tag ${o.rec ? 'on' : 'off'}">${o.rec ? 'Worth pursuing' : 'Not recommended'}</span><div class="pips" role="img" aria-label="${o.y} of 8 dimensions assessed">${Array.from({ length: 8 }, (_, i) => `<i class="${i < o.y ? 'y' : ''}"></i>`).join('')}</div><div class="big">${o.why}</div><p class="note">${o.a}. ${o.y} of 8 dimensions assessed.</p>
        <div class="acts2"><button class="btn" data-dec="Pursuing" aria-pressed="${d === 'Pursuing'}">Pursue</button><button class="btn" data-dec="Passed" aria-pressed="${d === 'Passed'}">Pass</button></div></div></div>`; },
      Prepare: () => { const n = st.done.filter(x => x).length; return `<p class="lead">${n === ASKS.length ? 'Every question answered. Ready to review.' : `${n} of ${ASKS.length} questions drafted. ${ASKS.length - n} need${ASKS.length - n === 1 ? 's' : ''} you.`}</p><div class="two"><div class="li">${ASKS.map((a, i) => `<button class="it" data-ask="${i}" aria-pressed="${st.ask === i}"><b>${a[0]}</b><small>${st.done[i] ? 'Drafted from your record' : 'Needs your answer'}</small></button>`).join('')}</div>
        <div><div class="letter">${ASKS.map((a, i) => `<p class="${st.ask === i ? 'hot' : ''}${st.done[i] ? '' : ' gap'}">${st.done[i] ? a[2] : a[3]}</p>`).join('')}</div>${st.done[st.ask] ? '' : `<div class="acts2"><button class="btn go" data-fill="${st.ask}">Answer it</button></div>`}</div></div>`; },
      Send: () => `<p class="lead">${st.step === 3 ? 'Sent by you. It never submits on its own.' : 'Nothing leaves without your team.'}</p><div class="flow">${FLOW.map(([n, i], q) => `<button data-step="${q}" class="${q < st.step ? 'done' : ''}" ${q > st.step ? 'disabled' : ''}>${q < st.step ? ok : i}<span class="big">${n}</span></button>`).join('')}</div>${st.step ? '<div class="acts2"><button class="btn" data-step="-1">Start over</button></div>' : ''}`,
      'Follow up': () => `<p class="lead">One pursuit. One record, to the end.</p><div class="line" style="--at:${st.at / 4 * 100 + 1}%">${LINE.map((l, i) => `<button data-at="${i}" class="${i <= st.at ? 'y' : ''}" aria-pressed="${i === st.at}">${l[0]}</button>`).join('')}</div><span class="tag">${LINE[st.at][1]}</span><div class="big" style="margin-top:16px;max-width:20em">${LINE[st.at][2]}</div>`,
    };
    const names = Object.keys(V), tabs = $('#tabs'), panel = $('#panel'); let cur = 1;
    tabs.innerHTML = names.map((n, i) => `<button role="tab" id="tab${i}" aria-controls="panel">${n}</button>`).join('');
    function show(focus) { [...tabs.children].forEach((b, i) => { b.setAttribute('aria-selected', i === cur); b.tabIndex = i === cur ? 0 : -1; }); panel.setAttribute('aria-labelledby', 'tab' + cur); panel.innerHTML = V[names[cur]](); if (focus) panel.querySelector(focus)?.focus({ preventScroll: true }); }
    tabs.onclick = e => { const i = [...tabs.children].indexOf(e.target.closest('button')); if (i >= 0) { cur = i; show(); } };
    tabs.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { cur = (cur + d + names.length) % names.length; show(); tabs.children[cur].focus(); } };
    panel.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const [[key, v]] = Object.entries(b.dataset), n = +v; let f = `[data-${key}="${v}"]`;
      if (key === 'doc') st.doc = st.doc === n ? -1 : n;
      if (key === 'fact') { st.facts[n] = 1; f = `[data-fact]`; }
      if (key === 'opp') st.opp = n;
      if (key === 'dec') st.dec[st.opp] = st.dec[st.opp] === v ? undefined : v;
      if (key === 'ask') st.ask = n;
      if (key === 'fill') { st.done[n] = 1; const next = st.done.indexOf(0); if (next >= 0) st.ask = next; f = `[data-ask="${st.ask}"]`; }
      if (key === 'step') { st.step = n < 0 ? 0 : n === st.step ? n + 1 : st.step; f = `[data-step="${Math.min(st.step, 2)}"]`; }
      if (key === 'at') st.at = n;
      show(e.detail ? '' : f);   // only keyboard presses need focus put back, so a mouse click never leaves a ring
    };
    show();
  }

  */

  // ---- Research chat: a question is typed, sent, looked up and answered with people to contact. Sample data.
  {
    const CHATS = [
      { title: 'Fort Alden hangar', when: 'Today', end: 'R. Alvarez is the best first call, since that notice is the newest.', q: 'I heard at a conference today that Fort Alden is getting a new hangar contract soon. Is this true, and who can I reach out to?',
        a: 'Likely, but not confirmed.', more: 'A Sources Sought for hangar repairs at Fort Alden was posted on December 2. No solicitation is out yet, so there is still time to introduce yourself. These are the people to reach out to:',
        who: [['R. Alvarez', 'is named on the December 2 notice', 'r.alvarez@alden.example'], ['T. Brandt', 'signed 9 of the last 14 building contracts here', 't.brandt@alden.example'], ['M. Okafor', 'signed the last hangar contract, in 2021', 'm.okafor@alden.example']] },
      { title: 'Lakemont VA HVAC', when: 'Yesterday', end: 'D. Marsh is the best first call, as the signer on the current contract.', q: 'The HVAC contract at Lakemont VA Medical Center should be ending soon. When is it up, and who handled it last time?',
        a: 'It ends on March 31, 2027.', more: 'No follow-on notice has been posted for Lakemont yet. The same office signed the last two HVAC contracts. These are the people to reach out to:',
        who: [['D. Marsh', 'signed the current HVAC contract', 'd.marsh@lakemont.example'], ['L. Whitfield', 'signed the HVAC contract before it', 'l.whitfield@lakemont.example'], ['K. Osei', 'is named on 3 recent notices here', 'k.osei@lakemont.example']] },
      { title: 'Ridgeline AFB lighting', when: 'Last week', end: 'C. Hollis is the best first call, with the most airfield contracts signed.', q: 'Someone told me Ridgeline AFB has a runway lighting job coming up. Is it real, and who should I ask?',
        a: 'No public sign of it yet.', more: 'Nothing on SAM.gov mentions runway lighting at Ridgeline. These people handle its airfield work, so they are the ones to ask:',
        who: [['C. Hollis', 'signed 6 of the last 8 airfield contracts here', 'c.hollis@ridgeline.example'], ['N. Farrow', 'signed the last lighting contract, in 2022', 'n.farrow@ridgeline.example'], ['B. Tran', 'is named on 2 recent airfield notices', 'b.tran@ridgeline.example']] }];
    const past = $('#past'), talk = $('#talk'), composer = $('#composer'), typed = composer.querySelector('.typed'), ph = composer.querySelector('.ph');
    let cur = 0, begun = false, done = false, timers = [];
    const later = (f, ms) => timers.push(setTimeout(f, ms));
    const words = t => t.split(' ').map(w => `<i>${w}</i>`).join(' ');
    // The whole question is always laid out, with the untyped part invisible, so lines never jump while it is typed.
    const write = k => { typed.firstChild.textContent = CHATS[cur].q.slice(0, k); typed.lastChild.textContent = CHATS[cur].q.slice(k); fit(); };
    // The bar shows one line and opens another a few letters before the words reach it.
    function fit() {
      const lh = parseFloat(getComputedStyle(typed).lineHeight), rest = typed.lastChild.firstChild; let n = 1;
      if (typed.firstChild.textContent) {
        const r = document.createRange(); r.selectNodeContents(typed); if (rest) r.setEnd(rest, Math.min(6, rest.length));
        const tops = [...r.getClientRects()].map(q => q.top); if (tops.length) n = 1 + Math.round((Math.max(...tops) - Math.min(...tops)) / lh);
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
      const said = talk.querySelector('.said'), a = typed.getBoundingClientRect(), b = said.firstChild.getBoundingClientRect(), t = said.getBoundingClientRect();
      composer.classList.remove('typing'); write(0); talk.dataset.at = 1;
      said.animate([{ transform: `translate(${a.left - t.left - 18}px,${a.top - t.top - 10}px)` }, { transform: 'none' }], { duration: 950, easing: 'cubic-bezier(.45,0,.15,1)' });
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
    // Same rule as the pursuit: starts when it fills enough of the screen, resets once it has fully left.
    new IntersectionObserver(es => {
      const e = es[es.length - 1];
      if (!e.isIntersecting) { if (begun) { begun = false; show(0, calm.matches ? 'end' : 'idle'); } return; }
      if (!begun && !calm.matches && (e.intersectionRatio >= .45 || e.intersectionRect.height >= innerHeight * .45)) run(0);
    }, { threshold: [0, .15, .3, .45, .6] }).observe($('#research'));
  }

  // ---- Time: step minutes from the Sources Sought value stream map. 1 = judgment, 0 = busywork.
  // Today's 16 steps draw in, a copy appears below, the busywork drains out of it in one quick sweep,
  // and what is left closes up into the 8 steps. Step names show only on hover, focus or tap. Everything on screen is worked out from one clock, t.
  {
    const NOW = [['Set filters', 5, 0], ['Scan results', 10, 0], ['Screen notices', 25, 0], ['Log picks', 5, 0], ['Read the notice', 15, 1], ['Pursue or pass', 15, 1], ['List requirements', 15, 0], ['Collect company facts', 15, 0], ['Find similar projects', 30, 0], ['Set up the letter', 10, 0], ['Write answers', 60, 1], ['Check against the notice', 20, 1], ['Second review', 20, 1], ['Create the PDF', 3, 0], ['Send the email', 7, 0], ['Log and remind', 5, 0]];
    const NEW = [['Open Today', 2, 0], ['Review top matches', 5, 1], ['Pursue or pass', 10, 1], ['Confirm projects', 5, 1], ['Answer open questions', 20, 1], ['Confirm answers', 15, 1], ['Second review', 20, 1], ['Save and send', 5, 0]];
    const FROM = [0, 4, 5, 8, 10, 11, 12, 14];                       // the step of today that each new step grows out of
    const sum = L => L.reduce((t, x) => t + x[1], 0), T = sum(NOW), LEFT = sum(NEW), read = $('#read'), s0 = $('#s0'), s1 = $('#s1');
    const starts = L => { let a = 0; return L.map(x => (a += x[1]) - x[1]); }, X0 = starts(NOW), X1 = starts(NEW);
    const GONE = NOW.map((x, i) => i).filter(i => !FROM.includes(i)), cutMin = GONE.reduce((a, i) => a + NOW[i][1], 0);
    const DRAW = .15, DRAWN = 1.1, COPY = 1.2, CUT = 1.8, EACH = .07, CLOSE = CUT + GONE.length * EACH + .4, BACK = CLOSE + .7, END = BACK + .6;   // seconds
    const ease = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
    // Shown to the nearest five minutes; the steps and the yearly hours keep their exact values.
    const clock = m => { m = Math.round(m / 5) * 5; const h = m / 60 | 0, r = m % 60; return !h ? `${r} mins` : !r ? `${h} hour${h > 1 ? 's' : ''}` : `${h} hr${h > 1 ? 's' : ''} ${r} mins`; };
    const place = (el, x, w) => { el.style.setProperty('--x', x / T * 100); el.style.setProperty('--w', w / T * 100); };
    const btn = (x, i) => `<button class="st${x[2] ? ' j' : ''}" style="--k:var(${x[2] ? '--blue' : '--hand'})" data-i="${i}" aria-label="${x[0]}, ${x[1]} minutes"></button>`;
    const joins = (L, i) => !!L[i + 1] && L[i + 1][2] === L[i][2];      // the next step is the same kind
    s0.innerHTML = NOW.map(btn).join('');
    s1.innerHTML = NEW.map(btn).join('') + GONE.map(i => `<div class="st" style="--k:var(--hand)" aria-hidden="true"></div>`).join('') + `<div class="back">${clock(T - LEFT)} back</div>`;
    const olds = [...s0.children], news = [...s1.querySelectorAll('button')], gone = [...s1.querySelectorAll('div.st')], back = s1.querySelector('.back');
    olds.forEach((b, i) => { place(b, X0[i], NOW[i][1]); b.classList.toggle('run', joins(NOW, i)); });
    gone.forEach((b, k) => { place(b, X0[GONE[k]], NOW[GONE[k]][1]); b.classList.toggle('run', joins(NOW, GONE[k])); });
    let t = 0, raf = 0, last = 0, begun = false, told = '';
    const tell = html => { if (told !== html) { told = html; read.innerHTML = html; } };
    const rest0 = () => { document.querySelectorAll('.steps .on').forEach(x => x.classList.remove('on')); tell(''); };
    function draw() {
      const front = T * ease((t - DRAW) / (DRAWN - DRAW)), m = ease((t - CLOSE) / .9); let lost = 0;
      olds.forEach((b, i) => {
        const p = Math.min(1, Math.max(0, (front - X0[i]) / NOW[i][1])); b.style.clipPath = p === 1 ? 'none' : `inset(0 ${(1 - p) * 100}% 0 0)`;
      });
      $('#cut').style.opacity = ease((t - COPY) / .4);
      gone.forEach((b, k) => {
        const x = NOW[GONE[k]], c = ease((t - CUT - k * EACH) / .45); lost += x[1] * c;
        b.style.clipPath = `inset(${c * 100}% 0 0 0)`; b.style.visibility = c === 1 ? 'hidden' : '';
      });
      news.forEach((b, i) => {
        const f = FROM[i], a = NOW[f], z = NEW[i];
        place(b, X0[f] + (X1[i] - X0[f]) * m, a[1] + (z[1] - a[1]) * m);
        if (a[2] !== z[2]) b.style.setProperty('--k', `color-mix(in srgb,var(--blue) ${m * 100}%,var(--hand))`);
        b.classList.toggle('run', m < .5 ? joins(NOW, f) : joins(NEW, i));
      });
      $('#c0').textContent = clock(front); $('#c1').textContent = clock(T - lost - (T - cutMin - LEFT) * m);
      back.style.opacity = ease((t - BACK) / .5);
      rest0();
    }
    function tick(ms) { t = Math.min(END, t + Math.min(.05, Math.max(0, ms - last) / 1000)); last = ms; draw(); if (t < END) raf = requestAnimationFrame(tick); }
    const jump = v => { cancelAnimationFrame(raf); t = v; draw(); };
    [[NOW, s0], [NEW, s1]].forEach(([L, box], n) => {
      const pick = e => { const b = e.target.closest('button'); if (!b) return; if (t < END) { if (e.type === 'pointerover') return; begun = true; jump(END); }
        rest0(); b.classList.add('on'); const x = L[b.dataset.i]; tell(`${x[0]} <span>${n ? 'Aextil Federal' : 'Today'}</span><b>${x[1]} min</b>`); };
      for (const k of ['pointerover', 'focusin', 'click']) box.addEventListener(k, pick);
      for (const k of ['pointerleave', 'focusout']) box.addEventListener(k, () => { if (t >= END) rest0(); });
    });
    jump(calm.matches ? END : 0); calm.addEventListener('change', () => { if (calm.matches) jump(END); });
    // Same rule as the cards above: starts when it fills enough of the screen, resets once it has fully left.
    new IntersectionObserver(es => {
      const e = es[es.length - 1]; if (calm.matches) return;
      if (!e.isIntersecting) { if (begun) { begun = false; jump(0); } return; }
      if (!begun && (e.intersectionRatio >= .45 || e.intersectionRect.height >= innerHeight * .45)) { begun = true; last = performance.now(); raf = requestAnimationFrame(tick); }
    }, { threshold: [0, .15, .3, .45, .6] }).observe($('#time'));
    // Hours a year = searches x find minutes + responses x the rest, as in the value stream map.
    const find = [45, 7], rest = [T - 45, sum(NEW) - 7];
    function calc() { const n = +$('#team').value, q = +$('#per').value, y = i => (3 * 48 * n * find[i] + q * 48 * n * rest[i]) / 60;
      $('#hrs').textContent = Math.round(y(0) - y(1)).toLocaleString('en-US'); $('#teamv').textContent = n; $('#perv').textContent = q;
      for (const e of [$('#team'), $('#per')]) e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%'); }
    $('#team').oninput = $('#per').oninput = calc; calc();
  }
}
