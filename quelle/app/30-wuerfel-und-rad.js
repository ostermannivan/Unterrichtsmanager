
/* ===================== v45: Würfel in 3D, auch W4 bis W20; Glücksrad räumlicher ===================== */
const DICE = [[4, '#2E9E5B'], [6, '#F4F4F6'], [8, '#8A55D6'], [10, '#E8890C'], [12, '#2F6FE0'], [20, '#D8433B']];
const DIE_PIPS = { 1: [[50, 50]], 2: [[27, 27], [73, 73]], 3: [[27, 27], [50, 50], [73, 73]], 4: [[27, 27], [73, 27], [27, 73], [73, 73]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[27, 25], [73, 25], [27, 50], [73, 50], [27, 75], [73, 75]] };
/* W6 als echter Würfel: sechs Seiten im Raum, gedreht wird zur gewürfelten Zahl */
const CUBE_FACES = [[1, 'rotateY(0deg)'], [6, 'rotateY(180deg)'], [2, 'rotateY(90deg)'], [5, 'rotateY(-90deg)'], [3, 'rotateX(90deg)'], [4, 'rotateX(-90deg)']];
const CUBE_SHOW = { 1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0] };
function cubeDie() {
  const cube = h('div', { class: 'd3-cube' }, CUBE_FACES.map(([v, tr]) => h('div', { class: 'd3-face', style: `transform:${tr} translateZ(calc(var(--s) / 2))` },
    sv('svg', { viewBox: '0 0 100 100' }, DIE_PIPS[v].map(([x, y]) => sv('circle', { cx: x, cy: y, r: 9.5, class: 'd3-pip' }))))));
  const el = h('div', { class: 'd3 d3-w6' }, h('div', { class: 'd3-tilt' }, cube), h('i', { class: 'd3-shadow' }));
  let rx = 0, ry = 0;
  el.set = (v, spins) => {
    const [tx, ty] = CUBE_SHOW[v];
    const k = spins ? 2 + Math.floor(Math.random() * 2) : 0;
    rx = Math.ceil(rx / 360) * 360 + 360 * k + tx; ry = Math.ceil(ry / 360) * 360 + 360 * k + ty;
    cube.style.transition = spins ? 'transform 1.1s cubic-bezier(.2,.75,.25,1)' : 'none';
    /* Die gewürfelte Zahl liegt oben, wie bei einem echten Würfel */
    cube.style.transform = `rotateX(90deg) rotateX(${rx}deg) rotateY(${ry}deg)`;
  };
  return el;
}
/* W4, W8, W10, W12, W20: Körper mit hellerer Vorderseite und dunkleren Flanken */
const polyPts = (n, r, rot, cx = 50, cy = 50) => Array.from({ length: n }, (_, i) => { const a = rot + (i * 2 * Math.PI) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const UP = -Math.PI / 2;
const POLY = {
  4: () => { const o = [[50, 6], [95, 88], [5, 88]], c = [50, 61]; return { o, faces: [[o[0], o[1], c], [o[1], o[2], c], [o[2], o[0], c]], front: null, num: [50, 66], fs: 30 }; },
  8: () => { const o = [[50, 3], [95, 50], [50, 97], [5, 50]], f = [[50, 14], [83, 66], [17, 66]]; return { o, f, links: [[0, 0], [1, 1], [1, 2], [2, 2], [2, 3]], num: [50, 52], fs: 30 }; },
  10: () => { const o = [[50, 3], [95, 42], [50, 97], [5, 42]], f = [[50, 18], [74, 48], [50, 80], [26, 48]]; return { o, f, links: [[0, 0], [1, 1], [2, 2], [3, 3]], num: [50, 51], fs: 28 }; },
  12: () => { const o = polyPts(10, 47, UP), f = polyPts(5, 27, UP); return { o, f, links: f.map((_, i) => [i, i * 2]), num: [50, 53], fs: 28 }; },
  20: () => { const o = polyPts(6, 48, UP), f = polyPts(3, 30, UP); return { o, f, links: [[0, 0], [0, 1], [0, 5], [1, 1], [1, 2], [1, 3], [2, 3], [2, 4], [2, 5]], num: [50, 56], fs: 26 }; },
};
const ptsStr = (a) => a.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
function polyDie(sides, col) {
  const g = POLY[sides](), id = 'g' + uid();
  const svg = sv('svg', { viewBox: '0 0 100 100', class: 'd3-poly' },
    sv('defs', sv('linearGradient', { id: id + 'a', x1: 0, y1: 0, x2: 1, y2: 1 }, sv('stop', { offset: '0', 'stop-color': col, 'stop-opacity': '1' }), sv('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': '0.0' })),
      sv('radialGradient', { id: id + 'b', cx: '35%', cy: '30%', r: '75%' }, sv('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '.55' }), sv('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': '0' }))),
    sv('polygon', { points: ptsStr(g.o), fill: col, class: 'd3-body' }),
    sv('polygon', { points: ptsStr(g.o), fill: '#000', opacity: '.22' }));
  if (g.faces) g.faces.forEach((f, i) => svg.append(sv('polygon', { points: ptsStr(f), fill: col }), sv('polygon', { points: ptsStr(f), fill: i === 0 ? '#fff' : '#000', opacity: i === 0 ? '.18' : i === 1 ? '.12' : '.28', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1.2, 'stroke-linejoin': 'round' })));
  if (g.f) {
    g.links.forEach(([a, b]) => svg.append(sv('line', { x1: g.f[a][0], y1: g.f[a][1], x2: g.o[b][0], y2: g.o[b][1], stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1.2 })));
    svg.append(sv('polygon', { points: ptsStr(g.f), fill: col, stroke: 'rgba(255,255,255,.55)', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }), sv('polygon', { points: ptsStr(g.f), fill: '#fff', opacity: '.16' }));
  }
  svg.append(sv('polygon', { points: ptsStr(g.o), fill: `url(#${id}b)` }), sv('polygon', { points: ptsStr(g.o), fill: 'none', stroke: 'rgba(0,0,0,.18)', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
  const num = sv('text', { x: g.num[0], y: g.num[1], 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'd3-num', 'font-size': g.fs });
  svg.append(num);
  const el = h('div', { class: 'd3 d3-w' + sides }, h('div', { class: 'd3-tilt' }, svg), h('i', { class: 'd3-shadow' }));
  el.set = (v, spins) => {
    num.textContent = String(v) + (v === 6 || v === 9 ? '.' : '');
    if (spins) { el.classList.remove('tumble'); void el.offsetWidth; el.classList.add('tumble'); }
  };
  return el;
}
function zufWuerfel(body) {
  let sides = Store.get('zufall.dside', 6), n = Store.get('zufall.dice', 1);
  if (!DICE.some((d) => d[0] === sides)) sides = 6;
  const row = h('div', { class: 'zuf-dice d3-row' }), sum = h('div', { class: 'zuf-sum' }), top = h('div', { class: 'd3-top', 'aria-label': 'Von oben' });
  const drawTop = (show) => {
    top.hidden = sides !== 6; top.classList.toggle('wait', !show); if (sides !== 6) return top.replaceChildren();
    top.replaceChildren(...vals.map((v) => sv('svg', { viewBox: '0 0 100 100', class: 'd3-top-face', role: 'img', 'aria-label': String(v) }, sv('rect', { x: 3, y: 3, width: 94, height: 94, rx: 20, class: 'd3-top-bg' }), DIE_PIPS[v].map(([x, y]) => sv('circle', { cx: x, cy: y, r: 10, class: 'd3-pip' })))));
  };
  let dice = [], vals = [];
  const build = () => {
    const col = DICE.find((d) => d[0] === sides)[1];
    dice = Array.from({ length: n }, () => (sides === 6 ? cubeDie() : polyDie(sides, col)));
    row.replaceChildren(...dice); row.style.setProperty('--n', n); fit();
  };
  /* Größe aus dem verfügbaren Platz: Würfel ragen in 3D über ihr Feld hinaus, daher Abstand mit einrechnen */
  let last = '';
  const fit = (force) => {
    const W = body.clientWidth, H = body.clientHeight; if (!W) return;
    const key = W + 'x' + H + ':' + n + ':' + sides; if (key === last && !force) return; last = key;
    const ctl = body.querySelector('.d3-ctl'), st = { clientWidth: (W - 20) * (sides === 6 ? 0.78 : 1), clientHeight: H - (ctl ? ctl.offsetHeight + 30 : 90) };
    const k = sides === 6 ? 1.45 : 1.2, gap = sides === 6 ? 0.55 : 0.3;
    const perRow = n <= 3 || (sides !== 6 && st.clientWidth / n > 150) ? n : Math.ceil(n / 2), rows = Math.ceil(n / perRow);
    const w = (st.clientWidth * 0.92) / (perRow * k + (perRow - 1) * gap), hh = (st.clientHeight - 70) / (rows * (k + 0.6));
    row.style.setProperty('--s', Math.round(Math.max(56, Math.min(190, w, hh))) + 'px');
    row.style.setProperty('--g', Math.round(Math.max(56, Math.min(190, w, hh)) * (gap + k - 1)) + 'px');
    row.style.maxWidth = Math.ceil(perRow * Math.min(190, w, hh) * (k + gap)) + 'px';
    const sz = Math.max(56, Math.min(190, w, hh)); top.style.setProperty('--t', Math.round(Math.max(54, Math.min(96, sz * (n > 3 ? 0.42 : 0.55)))) + 'px'); top.style.marginLeft = Math.round(sz * 0.3) + 'px'; top.style.setProperty('--cols', perRow);
  };
  if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(() => fit())).observe(body);
  const rnd = () => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sides));
  const showSum = () => { sum.textContent = n > 1 ? 'Summe ' + vals.reduce((a, b) => a + b, 0) : ''; drawTop(true); };
  let busy = false;
  const roll = () => {
    if (busy) return; busy = true; vals = rnd(); sum.textContent = ''; drawTop(false);
    if (sides === 6) { dice.forEach((d, i) => d.set(vals[i], true)); setTimeout(() => { busy = false; showSum(); }, 1150); }
    else {
      dice.forEach((d) => d.set(1 + Math.floor(Math.random() * sides), true));
      let k = 0; const iv = setInterval(() => { dice.forEach((d) => { if (k < 8) d.set(1 + Math.floor(Math.random() * sides), false); }); if (++k >= 8) { clearInterval(iv); dice.forEach((d, i) => d.set(vals[i], false)); busy = false; showSum(); } }, 95);
    }
    ZS.rattle(sides === 6 ? 0.95 : 0.72, n); setTimeout(() => ZS.clack(n), sides === 6 ? 980 : 760);
  };
  const first = () => { build(); vals = rnd(); dice.forEach((d, i) => d.set(vals[i], false)); showSum(); };
  const typeSeg = seg(DICE.map(([s2]) => [String(s2), 'W' + s2]), String(sides), (v) => { sides = +v; Store.set('zufall.dside', sides); first(); });
  body.replaceChildren(h('div', { class: 'd3-stage' }, h('div', { class: 'd3-main' }, row, top), sum),
    h('div', { class: 'row center wrap d3-ctl' }, typeSeg, h('span', { class: 'mp-dim' }, 'Anzahl'), stepper(n, 1, 6, (v) => { n = v; Store.set('zufall.dice', v); first(); }),
      h('button', { type: 'button', class: 'btn primary big', onclick: roll }, icon('zufall', 24), 'Würfeln')));
  row.addEventListener('click', roll);
  first(); fit(true);
}
