// The about page. $ and calm come from site.js. One set of papers tells the story: spread out as the work was, then brought into one place.
{
  const wall = $('#wall'), parts = [...$('#tale').children];
  const line = (y, x = 128, from = 26) => `<path class="l" d="M${from} ${y}H${x}"/>`;
  const ART = [
    ['Research', line(66) + '<rect class="h" x="18" y="80" width="118" height="20" rx="4"/>' + line(90, 116) + line(114) + line(134, 82) + line(154, 74) + '<circle class="o" cx="110" cy="148" r="15"/><path class="o" d="M121 160l11 12"/>'],
    ['Response', [66, 100, 134, 168].map((y, i) => `<rect class="${i < 3 ? 'f' : 'h'}" x="20" y="${y - 8}" width="8" height="18" rx="2" transform="skewX(-14) translate(${y / 4} 0)"/>` + line(y - 4, 128, 46) + line(y + 8, 104 - i * 6, 46)).join('')],
    ['Past project', '<rect class="h" x="18" y="54" width="118" height="70" rx="5"/><path class="f" d="M30 124V92l47-18 47 18v32H108V100H46v24z"/>' + line(144) + line(160, 112) + line(176, 84)]];
  const COUNT = 12;
  // Where each paper lies while the work is spread out: across and down in percent of the space, and its turn in degrees
  const SPREAD = [[1, 6, -11], [27, 0, 7], [52, 9, -6], [79, 1, 12], [12, 41, 9], [39, 33, -13], [66, 45, 6], [92, 36, -8], [2, 88, 6], [29, 82, -7], [55, 95, 10], [83, 86, -12]];
  wall.innerHTML = `<div class="win off"><b><svg viewBox="71 113 371 284" aria-hidden="true"><use href="#mark"/></svg>Aextil Federal</b></div>` +
    SPREAD.map((_, i) => `<div class="sheet page-of" style="--wait:${i % 4 * .05}s"><svg viewBox="0 0 154 200" aria-hidden="true"><text x="18" y="35">${ART[i % 3][0]}</text>${ART[i % 3][1]}</svg></div>`).join('');
  const win = wall.firstChild, sheets = [...wall.querySelectorAll('.sheet')]; let at = 0, soon;
  function draw() {
    const W = wall.offsetWidth, H = wall.offsetHeight, bar = innerWidth > 640 ? 42 : 32, ww = Math.min(W, H * 1.62), wh = ww / 1.62, left = W - ww, high = (H - wh) * .42;
    Object.assign(win.style, { width: ww + 'px', height: wh + 'px', transform: `translate(${left}px,${high}px) scale(${at ? 1 : .96})` }); win.classList.toggle('off', !at);
    // In the window: three piles, one of each kind, the front paper whole and the rest showing behind it
    const room = wh - bar, step = Math.min(ww * .016, 11), a = Math.min((ww * .92 - step * 9) / 3.3, room * .8 * .77), h = a / .77, col = (ww - (a + step * 3) * 3) / 4, top = high + bar + (room - h - step * 3) / 2 + step * 3;
    // Spread out they are a little smaller, with room to turn
    const s = Math.min(1, H * .38 / h), edge = h * s * .1;
    sheets.forEach((e, i) => { const kind = i % 3, back = COUNT / 3 - 1 - Math.floor(i / 3), [x, y, turn] = SPREAD[i];
      Object.assign(e.style, { width: a + 'px', height: h + 'px', transformOrigin: '0 0' });
      const c = Math.cos(turn * Math.PI / 180), n = Math.sin(turn * Math.PI / 180), w2 = a * s / 2, h2 = h * s / 2, cx = edge + w2 + x / 100 * (W - 2 * edge - 2 * w2), cy = edge + h2 + y / 100 * (H - 2 * edge - 2 * h2);
      e.style.transform = at ? `translate(${left + col + kind * (a + step * 3 + col) + back * step}px,${top - back * step}px) rotate(0deg) scale(1)`
        : `translate(${cx - w2 * c + h2 * n}px,${cy - w2 * n - h2 * c}px) rotate(${turn}deg) scale(${s})`; });
    wall.setAttribute('aria-label', at ? 'Research, responses and past projects sorted into three piles in one Aextil Federal window' : 'Research, responses and past projects spread out as loose papers');
  }
  function show(i) { at = i; parts.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); draw(); }
  parts.forEach((b, i) => b.addEventListener('click', () => { clearTimeout(soon); show(i); }));
  // It plays once by itself, unless someone has already chosen. Both parts stay readable throughout.
  if (!calm.matches) soon = setTimeout(() => show(1), 3200);
  const still = () => { wall.classList.add('now'); draw(); wall.offsetWidth; wall.classList.remove('now'); };
  new ResizeObserver(still).observe(wall);
}
