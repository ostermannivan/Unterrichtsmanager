
/* ===================== Würfel in 3D, auch W4 bis W20; Glücksrad räumlicher ===================== */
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
/* W4, W8, W10, W12 und W20 als echte Körper, die sich im Raum drehen wie der W6 */
const P3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  /* Quaternionen [w, x, y, z] */
  qmul: (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]],
  qaxis: (ax, ang) => { const s = Math.sin(ang / 2), n = P3.norm(ax); return [Math.cos(ang / 2), n[0] * s, n[1] * s, n[2] * s]; },
  qrot: (q, v) => { const [w, x, y, z] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
    return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x]; },
  slerp: (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map((x) => -x); d = -d; }
    if (d > 0.9995) { const r = a.map((x, i) => x + (b[i] - x) * t), l = Math.hypot(...r); return r.map((x) => x / l); }
    const th = Math.acos(d), s = Math.sin(th); return a.map((x, i) => (Math.sin((1 - t) * th) * x + Math.sin(t * th) * b[i]) / s);
  },
  /* Drehung aus drei Zeilen (Basis e1, e2, e3 → x, y, z) */
  qrows: (m) => {
    const [[a, b, c], [d, e, f], [g, hh, i]] = m, tr = a + e + i; let q;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [s / 4, (hh - f) / s, (c - g) / s, (d - b) / s]; }
    else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [(hh - f) / s, s / 4, (b + d) / s, (c + g) / s]; }
    else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(c - g) / s, (b + d) / s, s / 4, (f + hh) / s]; }
    else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(d - b) / s, (c + g) / s, (f + hh) / s, s / 4]; }
    const l = Math.hypot(...q); return q.map((x) => x / l);
  },
};
/* Körper: Ecken und Flächen; Flächen über ihre Richtung bestimmt (alle Ecken mit größtem Abstand in diese Richtung) */
const SOLIDS = {};
function solidFromNormals(V, normals) {
  return normals.map((n0) => {
    const n = P3.norm(n0), m = Math.max(...V.map((v) => P3.dot(v, n)));
    const ids = V.map((v, i) => i).filter((i) => P3.dot(V[i], n) > m - 1e-6);
    const c = P3.mul(ids.reduce((s, i) => P3.add(s, V[i]), [0, 0, 0]), 1 / ids.length);
    const a0 = P3.norm(P3.sub(V[ids[0]], c)), b0 = P3.cross(n, a0);
    ids.sort((i, j) => { const p = P3.sub(V[i], c), q = P3.sub(V[j], c); return Math.atan2(P3.dot(p, b0), P3.dot(p, a0)) - Math.atan2(P3.dot(q, b0), P3.dot(q, a0)); });
    return ids;
  });
}
/* Außenflächen eines konvexen Körpers: Ebenen durch drei Ecken, hinter denen alle anderen liegen */
function hullNormals(V) {
  const out = [];
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) for (let k = j + 1; k < V.length; k++) {
    let n = P3.cross(P3.sub(V[j], V[i]), P3.sub(V[k], V[i])); if (Math.hypot(...n) < 1e-9) continue; n = P3.norm(n);
    const d = P3.dot(n, V[i]); let pos = 0, neg = 0; V.forEach((v) => { const x = P3.dot(n, v) - d; if (x > 1e-6) pos++; else if (x < -1e-6) neg++; });
    if (pos && neg) continue; if (pos) n = P3.mul(n, -1);
    if (!out.some((m) => P3.dot(m, n) > 0.9999)) out.push(n);
  }
  return out;
}
function solidGeo(sides) {
  if (SOLIDS[sides]) return SOLIDS[sides];
  const phi = (1 + Math.sqrt(5)) / 2, ip = 1 / phi, sg = [1, -1];
  let V = [], F = [];
  const all3 = (f) => { sg.forEach((a) => sg.forEach((b) => sg.forEach((c) => f(a, b, c)))); };
  if (sides === 4) { V = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]; F = solidFromNormals(V, V.map((v) => P3.mul(v, -1))); }
  else if (sides === 8) { V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; const N = []; all3((a, b, c) => N.push([a, b, c])); F = solidFromNormals(V, N); }
  else if (sides === 12) { all3((a, b, c) => V.push([a, b, c])); sg.forEach((a) => sg.forEach((b) => { V.push([0, a * ip, b * phi], [a * ip, b * phi, 0], [a * phi, 0, b * ip]); })); F = solidFromNormals(V, hullNormals(V)); }
  else if (sides === 20) { sg.forEach((a) => sg.forEach((b) => { V.push([0, a, b * phi], [a, b * phi, 0], [a * phi, 0, b]); })); F = solidFromNormals(V, hullNormals(V));
  } else if (sides === 10) {
    /* Fünfeckiges Trapezoeder: Spitzen oben und unten, Drachenflächen; Ringhöhe so, dass jede Fläche eben ist */
    const H = 1.05, c36 = Math.cos(Math.PI / 5), a = (H * (1 - c36)) / (1 + c36);
    V = [[0, 0, H], [0, 0, -H]];
    for (let i = 0; i < 10; i++) { const ang = (i * Math.PI) / 5; V.push([Math.cos(ang), Math.sin(ang), i % 2 ? -a : a]); }
    const R = (i) => 2 + (((i % 10) + 10) % 10);
    for (let k = 0; k < 5; k++) { F.push([0, R(2 * k), R(2 * k + 1), R(2 * k + 2)]); F.push([1, R(2 * k + 1), R(2 * k + 2), R(2 * k + 3)].reverse()); }
    F = F.map((f) => { const n = P3.cross(P3.sub(V[f[1]], V[f[0]]), P3.sub(V[f[2]], V[f[0]])), c = f.reduce((s, i) => P3.add(s, V[i]), [0, 0, 0]); return P3.dot(n, c) < 0 ? f.slice().reverse() : f; });
  }
  const r = Math.max(...V.map((v) => Math.hypot(...v))); V = V.map((v) => P3.mul(v, 1 / r));
  const faces = F.map((ids) => {
    const c = P3.mul(ids.reduce((s, i) => P3.add(s, V[i]), [0, 0, 0]), 1 / ids.length);
    let n = P3.norm(P3.cross(P3.sub(V[ids[1]], V[ids[0]]), P3.sub(V[ids[2]], V[ids[0]]))); if (P3.dot(n, c) < 0) n = P3.mul(n, -1);
    /* Leserichtung: beim W10 zur Spitze, sonst zur ersten Ecke */
    const tip = sides === 10 ? V[ids[0]] : V[ids[0]];
    let up = P3.sub(tip, c); up = P3.norm(P3.sub(up, P3.mul(n, P3.dot(up, n))));
    const ins = Math.min(...ids.map((i, k) => { const p = V[i], q = V[ids[(k + 1) % ids.length]], e = P3.norm(P3.sub(q, p)), w = P3.sub(c, p); return Math.hypot(...P3.sub(w, P3.mul(e, P3.dot(w, e)))); }));
    return { ids, c, n, up, ins, v: 0 };
  });
  /* Gegenüberliegende Flächen ergeben zusammen sides + 1 */
  let k = 1;
  faces.forEach((f) => { if (f.v) return; const o = faces.find((g) => !g.v && g !== f && P3.dot(g.n, f.n) < -0.999); f.v = k; if (o) o.v = sides + 1 - k; k++; });
  if (sides === 4) faces.forEach((f, i) => { f.v = i + 1; });
  return (SOLIDS[sides] = { V, faces });
}
/* Ansicht leicht von oben und von der Seite, damit der Körper räumlich wirkt */
const SOLID_TILT = P3.qmul(P3.qaxis([1, 0, 0], 0.32), P3.qaxis([0, 1, 0], -0.28));
/* Beim W20 liegen die Nachbarflächen nah: weniger neigen, damit die gewürfelte Zahl vorne bleibt */
const SOLID_TILT20 = P3.qmul(P3.qaxis([1, 0, 0], 0.2), P3.qaxis([0, 1, 0], -0.17));
const SOLID_TILT4 = P3.qmul(P3.qaxis([1, 0, 0], 0.62), P3.qaxis([0, 1, 0], -0.5));
function solidTarget(face, sides) {
  const e3 = face.n, e2 = face.up, e1 = P3.cross(e2, e3);
  return P3.qmul(sides === 4 ? SOLID_TILT4 : sides === 20 ? SOLID_TILT20 : SOLID_TILT, P3.qrows([e1, e2, e3]));
}
const hex2rgb = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
function solidDie(sides, col) {
  const G = solidGeo(sides), base = hex2rgb(col), L = P3.norm([-0.45, 0.65, 0.75]);
  const svg = sv('svg', { viewBox: '-60 -60 120 120', class: 'd3-poly d3-solid' });
  const fs = { 4: 0.5, 8: 0.62, 10: 0.5, 12: 0.62, 20: 0.55 }[sides];
  const items = G.faces.map((f) => {
    const poly = sv('polygon', { class: 'd3s-face', 'stroke-linejoin': 'round' });
    const txt = sv('text', { class: 'd3s-num', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': (f.ins * fs * 2).toFixed(3) }, String(f.v) + (sides >= 8 && (f.v === 6 || f.v === 9) ? '.' : ''));
    const g = sv('g', null, poly, txt); return { f, poly, txt, g };
  });
  const el = h('div', { class: 'd3 d3-solidw d3-w' + sides }, h('div', { class: 'd3-tilt' }, svg), h('i', { class: 'd3-shadow' }));
  let q = solidTarget(G.faces[0], sides), anim = 0;
  const S = 54;
  const render = (lift = 0) => {
    const P = G.V.map((v) => P3.qrot(q, v));
    const vis = [];
    items.forEach((it) => {
      const n = P3.qrot(q, it.f.n); if (n[2] <= 0.02) { it.g.remove(); return; }
      const c = P3.qrot(q, it.f.c), up = P3.qrot(q, it.f.up), rt = P3.cross(up, n);
      it.poly.setAttribute('points', it.f.ids.map((i) => (S * P[i][0]).toFixed(2) + ',' + (-S * P[i][1] - lift).toFixed(2)).join(' '));
      const lam = Math.max(0, P3.dot(n, L)), k = 0.52 + 0.62 * lam;
      it.poly.setAttribute('fill', `rgb(${base.map((x) => Math.min(255, Math.round(x * k + (lam > 0.85 ? (lam - 0.85) * 260 : 0)))).join(',')})`);
      it.txt.setAttribute('transform', `matrix(${(S * rt[0]).toFixed(3)},${(-S * rt[1]).toFixed(3)},${(-S * up[0]).toFixed(3)},${(S * up[1]).toFixed(3)},${(S * c[0]).toFixed(2)},${(-S * c[1] - lift).toFixed(2)})`);
      it.txt.style.opacity = n[2] < 0.35 ? String(Math.max(0, (n[2] - 0.12) / 0.23)) : '1';
      vis.push([c[2], it.g]);
    });
    vis.sort((a, b) => a[0] - b[0]).forEach(([, g]) => svg.append(g));
  };
  el.front = () => { let best = null, bz = -2; G.faces.forEach((f) => { const z = P3.qrot(q, f.n)[2]; if (z > bz) { bz = z; best = f.v; } }); return best; };
  el.set = (v, spins) => {
    const face = G.faces.find((f) => f.v === v) || G.faces[0], q1 = solidTarget(face, sides);
    cancelAnimationFrame(anim);
    if (!spins || reduceMotion()) { q = q1; render(); return; }
    const q0 = q, axis = P3.norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() * 0.4 - 0.2]), turns = 2 + Math.floor(Math.random() * 2), t0 = performance.now(), D = 1100;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - t, 3);
      q = P3.qmul(P3.qaxis(axis, 2 * Math.PI * turns * e), P3.slerp(q0, q1, e));
      const lift = 14 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t * 0.6);
      render(t < 1 ? lift : 0);
      if (t < 1) anim = requestAnimationFrame(step); else { q = q1; render(); }
    };
    anim = requestAnimationFrame(step);
  };
  render();
  return el;
}
/* Seitenfläche eines Würfels flach von oben: Dreieck (W4, W8, W20), Drachen (W10), Fünfeck (W12) */
const DIE_FLAT = {
  3: { pts: '50,7 95,86 5,86', ty: 60 },
  10: { pts: '50,5 94,57 50,95 6,57', ty: 60 },
  12: { pts: [0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return (50 + 47 * Math.cos(a)).toFixed(1) + ',' + (54 + 47 * Math.sin(a)).toFixed(1); }).join(' '), ty: 56 },
};
function dieFlatFace(sides, v) {
  const f = DIE_FLAT[sides === 10 || sides === 12 ? sides : 3], col = (DICE.find((d) => d[0] === sides) || DICE[0])[1];
  const t = String(v) + (sides >= 8 && (v === 6 || v === 9) ? '.' : '');
  return sv('svg', { viewBox: '0 0 100 100', class: 'd3-top-face d3-flat', role: 'img', 'aria-label': String(v) },
    sv('polygon', { points: f.pts, fill: col, 'stroke-linejoin': 'round', class: 'd3-flat-bg' }),
    sv('text', { x: 50, y: f.ty, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': t.length > 2 ? 28 : t.length > 1 ? 32 : 36, class: 'd3-flat-num' }, t));
}
function zufWuerfel(body) {
  let sides = Store.get('zufall.dside', 6), n = Store.get('zufall.dice', 1);
  if (!DICE.some((d) => d[0] === sides)) sides = 6;
  const row = h('div', { class: 'zuf-dice d3-row' }), sum = h('div', { class: 'zuf-sum' }), top = h('div', { class: 'd3-top', 'aria-label': 'Von oben' });
  /* Daneben das Ergebnis von oben: beim W6 mit Augen, sonst die Seitenfläche mit der Zahl */
  const drawTop = (show) => {
    top.classList.toggle('wait', !show);
    top.replaceChildren(...vals.map((v) => sides === 6
      ? sv('svg', { viewBox: '0 0 100 100', class: 'd3-top-face', role: 'img', 'aria-label': String(v) }, sv('rect', { x: 3, y: 3, width: 94, height: 94, rx: 20, class: 'd3-top-bg' }), DIE_PIPS[v].map(([x, y]) => sv('circle', { cx: x, cy: y, r: 10, class: 'd3-pip' })))
      : dieFlatFace(sides, v)));
  };
  let dice = [], vals = [];
  const build = () => {
    const col = DICE.find((d) => d[0] === sides)[1];
    dice = Array.from({ length: n }, () => (sides === 6 ? cubeDie() : solidDie(sides, col)));
    row.replaceChildren(...dice); row.style.setProperty('--n', n); fit();
  };
  /* Größe aus dem verfügbaren Platz: für jede mögliche Zeilenzahl die größte Würfelgröße suchen, bei der
     Würfel, Draufsicht daneben und Leiste unten ohne Scrollen hineinpassen (Würfel ragen in 3D über ihr Feld hinaus) */
  let last = '';
  const fit = (force) => {
    const ctl = body.querySelector('.d3-ctl'), cs = getComputedStyle(body);
    const W = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 8;
    /* Höhe aus dem sichtbaren Werkzeugbereich, nicht aus dem Inhalt (der Bereich wächst sonst mit den Würfeln) */
    const sc = body.closest('.tool'), bodyH = sc ? Math.min(body.clientHeight, sc.clientHeight - (body.getBoundingClientRect().top - sc.getBoundingClientRect().top) - 26) : body.clientHeight;
    const H = bodyH - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - (ctl ? ctl.offsetHeight : 60) - 40 - (n > 1 ? 34 : 0);
    if (W <= 0) return;
    const key = W + 'x' + H + ':' + n + ':' + sides; if (key === last && !force) return; last = key;
    const k = sides === 6 ? 1.45 : 1.2, gap = sides === 6 ? 0.55 : 0.3, mainGap = Math.min(70, Math.max(20, W * 0.05));
    const tSize = (sz) => Math.round(Math.max(40, Math.min(96, sz * (n > 3 ? 0.42 : 0.55))));
    let best = null;
    for (let rows = 1; rows <= n; rows++) {
      const per = Math.ceil(n / rows); if (rows > 1 && Math.ceil(n / (rows - 1)) === per) continue;
      for (let sz = 190; sz >= 44; sz -= 2) {
        const G = sz * (gap + k - 1), t = tSize(sz), tr = Math.ceil(n / per);
        const rowW = per * sz + (per - 1) * G + 20, rowH = (rows * sz + (rows - 1) * 0.8 * G + G) * 1.06;
        const topW = per * t + (per - 1) * 12 + 28 + sz * 0.3, topH = tr * t + (tr - 1) * 12 + 28;
        if (rowW + mainGap + topW <= W && Math.max(rowH, topH) <= H) { if (!best || sz > best.sz) best = { sz, per }; break; }
      }
    }
    if (!best) best = { sz: 44, per: Math.ceil(n / 2) };
    const { sz, per } = best, G = Math.round(sz * (gap + k - 1));
    row.style.setProperty('--s', sz + 'px'); row.style.setProperty('--g', G + 'px');
    row.style.maxWidth = Math.ceil(per * sz + (per - 1) * G + 24) + 'px';
    top.style.setProperty('--t', tSize(sz) + 'px'); top.style.marginLeft = Math.round(sz * 0.3) + 'px'; top.style.setProperty('--cols', per);
  };
  if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(() => fit())).observe(body);
  const rnd = () => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sides));
  const showSum = () => { sum.textContent = n > 1 ? 'Summe ' + vals.reduce((a, b) => a + b, 0) : ''; drawTop(true); };
  let busy = false;
  const roll = () => {
    if (busy) return; busy = true; vals = rnd(); sum.textContent = ''; drawTop(false);
    dice.forEach((d, i) => d.set(vals[i], true)); setTimeout(() => { busy = false; showSum(); }, 1150);
    ZS.rattle(0.95, n); setTimeout(() => ZS.clack(n), 980);
  };
  const first = () => { build(); vals = rnd(); dice.forEach((d, i) => d.set(vals[i], false)); showSum(); };
  const typeSeg = seg(DICE.map(([s2]) => [String(s2), 'W' + s2]), String(sides), (v) => { sides = +v; Store.set('zufall.dside', sides); first(); });
  body.replaceChildren(h('div', { class: 'd3-stage' }, h('div', { class: 'd3-main' }, row, top), sum),
    h('div', { class: 'row center wrap d3-ctl' }, typeSeg, h('span', { class: 'mp-dim' }, 'Anzahl'), stepper(n, 1, 6, (v) => { n = v; Store.set('zufall.dice', v); first(); }),
      h('button', { type: 'button', class: 'btn primary big', onclick: roll }, icon('zufall', 24), 'Würfeln')));
  row.addEventListener('click', roll);
  first(); fit(true);
}
