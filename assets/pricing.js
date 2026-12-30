// The pricing page. $, calm and research() come from site.js, and the app's screens from app-demo.js.
// The rate is flat. The three numbers do not change it: they describe the business, for the conversation that follows.
{
  // ---- The plan: three sliders, a picture of them, and the request they write
  const wall = $('#wall'), FIELDS = ['firms', 'team', 'sent'].map(id => [$('#' + id), $(`#${id}v`)]);
  const NAMES = ['Quillstone', 'Harbor Ridge', 'Quillstone JV', 'Marlow Civil', 'Stonefield', 'Pine Hollow'];       // invented
  // Where each workspace stands, in percent of the wall: left, top, width, height
  const PLACES = [[[8, 0, 92, 100]], [[0, 0, 49, 72], [51, 28, 49, 72]], [[0, 0, 49, 48], [51, 0, 49, 48], [25.5, 52, 49, 48]], [[0, 0, 49, 48], [51, 0, 49, 48], [0, 52, 49, 48], [51, 52, 49, 48]],
    [[0, 0, 32, 48], [34, 0, 32, 48], [68, 0, 32, 48], [17, 52, 32, 48], [51, 52, 32, 48]], [[0, 0, 32, 48], [34, 0, 32, 48], [68, 0, 32, 48], [0, 52, 32, 48], [34, 52, 32, 48], [68, 52, 32, 48]]];
  const PERSON = '<svg class="man off" viewBox="0 0 20 24"><circle cx="10" cy="6.500" r="5.500"/><path d="M0 24c0-6.500 4-10 10-10s10 3.500 10 10z"/></svg>';
  wall.innerHTML = NAMES.map(n => `<div class="win off"><b>${n}</b></div>`).join('') + '<div class="sheet off"></div>'.repeat(30) + PERSON.repeat(25);
  const [wins, sheets, men] = ['.win', '.sheet', '.man'].map(s => [...wall.querySelectorAll(s)]);
  // What is new fades in where it belongs. Only what was already there travels.
  let born = [];
  const put = (e, on, x, y, w, h) => { if (!on) return e.classList.add('off'); if (e.classList.contains('off')) { born.push(e); e.style.transition = 'none'; }
    Object.assign(e.style, { transform: `translate(${x}px,${y}px)`, width: w + 'px', height: h + 'px' }); };
  // Rows of n things as large as the space allows. ratio is width over height.
  function rows(n, w, h, ratio, gap, most) {
    let best = [0, 1], top = 0; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), a = Math.min((w - gap * (c - 1)) / c, (h - gap * (r - 1)) / r * ratio, most); const score = a * (n / (c * r)) ** .3; if (score > top - .3) { top = score; best = [a, c]; } } return best;
  }
  function draw() {
    const [firms, team, sent] = FIELDS.map(f => +f[0].value), W = wall.offsetWidth, H = wall.offsetHeight, bar = innerWidth > 640 ? 42 : 32, pad = innerWidth > 640 ? 18 : 12;
    const boxes = PLACES[firms - 1].map(p => p.map((v, i) => v / 100 * (i % 2 ? H : W)));
    wall.style.setProperty('--name', Math.max(11, Math.min(15, boxes[0][2] * .1)) + 'px'); wins.forEach((e, i) => put(e, i < firms, ...(boxes[i] || [])));
    // Responses and people are shared out over the workspaces in turn, so the picture always holds exactly the numbers chosen.
    const share = (list, n, spot) => list.forEach((e, i) => { const f = i % firms; put(e, i < n, ...(i < n ? spot(boxes[f], Math.floor(i / firms), Math.ceil((n - f) / firms)) : [])); });
    const low = Math.min(30, H * .075), foot = low + pad * 1.6;
    share(sheets, sent, ([x, y, w, h], k, n) => { const gap = Math.min(14, w * .03), iw = w - pad * 2, ih = h - bar - pad * 1.2 - foot, [a, c] = rows(n, iw, ih, .77, gap, 190), r = Math.ceil(n / c); return [x + pad + (k % c) * (a + gap), y + bar + pad * .8 + (ih - r * (a / .77 + gap) + gap) * .4 + Math.floor(k / c) * (a / .77 + gap), a, a / .77]; });
    share(men, team, ([x, y, w, h], k, n) => { const m = low * .83, step = Math.min(m * 1.35, (w - pad * 2 - m) / Math.max(1, n - 1)); return [x + pad + k * step, y + h - pad - low, m, low]; });
    wall.offsetWidth; born.forEach(e => { e.style.transition = ''; e.classList.remove('off'); }); born = [];
  }
  function change() {
    const v = FIELDS.map(([e, out]) => { e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%'); const t = e.value + (e.value === e.max ? ' or more' : ''); out.textContent = t; e.setAttribute('aria-valuetext', t); return t; }), many = +FIELDS[0][0].value > 1;
    wall.setAttribute('aria-label', `${v[0]} ${many ? 'workspaces' : 'workspace'}, ${v[1]} on the team, ${v[2]} responses per month`);
    $('#send').href = `mailto:support@aextilfederal.com?subject=${encodeURIComponent(`Aextil Federal ${many ? 'Portfolio ' : ''}Pricing Request`)}&body=${encodeURIComponent(`For reference\nCompanies: ${v[0]}\nBD team size: ${v[1]}\nResponses per month: ${v[2]}\n\nCompany name: `)}`;
    draw();
  }
  $('#ask').addEventListener('input', change); $('#ask').addEventListener('submit', e => e.preventDefault());
  wall.classList.add('now'); change(); requestAnimationFrame(() => requestAnimationFrame(() => wall.classList.remove('now')));
  new ResizeObserver(() => { wall.classList.add('now'); draw(); wall.offsetWidth; wall.classList.remove('now'); }).observe(wall);

  // ---- What the platform includes: each part opens the page of the app that does it
  const ready = { ...APP.fresh(), free: true, read: 3, sure: true, own: true }, chosen = { ...ready, dec: { 0: 'Pursuing' }, why: { 0: 'Similar work' } };
  const KIT = [
    ['Daily monitoring', 'Federal opportunities, checked against your company’s own record.', 'today', ready],
    ['Eligibility and fit', 'Assessed for each opportunity, with the reasons shown rather than a score.', 'opp', ready],
    ['Capability and past performance library', 'Every claim carries its source.', 'company', ready],
    ['Drafted responses', 'Sources Sought and presolicitation work, audited against your evidence before you see it.', 'opp', { ...chosen, sec: 'response' }],
    ['Pursuit tracking and follow up', 'A decision made in March is still visible in June.', 'pursuits', { ...chosen, sent: true, rec: 0 }],
    ['BD Research Tool', 'Coming soon. Got a lead? Get the facts, and the people to contact.', 'research']];
  const kit = $('#kit'), frame = $('#frame'), app = frame.querySelector('.app'), menu = $('#menu'), pane = $('#pane'), bench = $('#bench'), chat = research();
  kit.innerHTML = KIT.map((k, i) => `<button class="it" data-i="${i}"><b>${k[0]}</b><small>${k[1]}</small></button>`).join('');
  menu.innerHTML = APP.menu;
  function open(i, still) {
    const [name, , page, st] = KIT[i]; [...kit.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    // The app's pages are pictures here. The research chat is live, as it is on the home page.
    const talks = page === 'research', now = talks ? bench : pane; app.classList.toggle('talks', talks); pane.hidden = talks; bench.hidden = !talks; app.inert = !talks;
    frame.setAttribute('role', talks ? 'group' : 'img'); frame.setAttribute('aria-label', `${name}, shown in the product with sample data`);
    if (talks) chat.run(0); else { chat.show(0, 'idle'); pane.innerHTML = APP.PAGES[page]({ ...st, page }); }
    [...menu.children].forEach(b => b.dataset.page === (page === 'opp' ? 'opps' : page) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (!still && !calm.matches) now.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }
  kit.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.getAttribute('aria-pressed') !== 'true') open(+b.dataset.i); });
  new ResizeObserver(() => app.style.setProperty('--s', frame.clientWidth / app.offsetWidth)).observe(frame); open(0, true);
}
