/* ===== v57: Aufgaben und Termine in der Übersicht ===== */

/* Offene To-dos (dieser Klasse oder ohne Klasse) und Termine der nächsten zwei Wochen; Antippen öffnet sie zum Ändern */
function kmAufgWidget(c) {
  const T = isoToday(), redraw = () => Mappe.drawMain();
  const todos = ORG.todos.filter((x) => !x.done && (!c || !x.cid || x.cid === c.id))
    .sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.at - b.at);
  const evs = ORG.termine.filter((x) => x.d >= T && dayDiff(x.d) <= 14).sort((a, b) => (a.d + (a.time || '')).localeCompare(b.d + (b.time || '')));
  const check = (x) => h('span', { class: 'km-tdchk', role: 'checkbox', 'aria-checked': 'false', 'aria-label': 'Erledigt', title: 'Erledigt', onclick: (e) => {
    e.stopPropagation(); x.done = Date.now(); orgSave(); toastUndo('Erledigt: ' + x.t, () => { x.done = 0; orgSave(); redraw(); }); redraw(); } });
  const rows = [
    ...evs.map((x) => kmRow(h('span', { class: 'km-evday' + (x.typ === 'frist' ? ' frist' : '') }, h('small', WTAG[new Date(x.d + 'T12:00:00').getDay()]), h('b', String(+x.d.slice(8)))), x.t,
      [x.typ === 'frist' ? 'Frist' : null, x.time ? x.time + ' Uhr' : null, relDay(x.d)].filter(Boolean).join(' · '), () => terminDialog(x).then((r) => { if (r) redraw(); }))),
    ...todos.map((x) => { const n = x.due ? dayDiff(x.due) : null;
      return kmRow(check(x), x.t, [x.due ? fmtLong(x.due) + ' · ' + (n < 0 ? 'überfällig' : relDay(x.due)) : null, !c && x.cid ? className(x.cid) : null, x.note || null].filter(Boolean).join(' · ') || null,
        () => todoDialog(x).then((r) => { if (r) redraw(); }), null, n != null && n < 0 ? 'km-late' : ''); })];
  const plus = kmNewBtn('Neu', (e) => kmMenu(e.currentTarget, [
    { icon: 'todo', label: 'Neues To-do', fn: () => todoDialog(null, c ? c.id : '').then((r) => { if (r) redraw(); }) },
    { icon: 'cal', label: 'Neuer Termin', fn: () => terminDialog(null).then((r) => { if (r) redraw(); }) }]));
  return kmGroup('Aufgaben und Termine', rows, { empty: 'Nichts offen.', right: h('div', { class: 'km-secr' }, h('button', { type: 'button', class: 'km-link', onclick: () => Mappe.open('aufgaben') }, 'Alle'), plus) });
}
(() => {
  if (!MP_WIDGETS.some((w) => w[0] === 'aufgaben')) MP_WIDGETS.splice(MP_WIDGETS.findIndex((w) => w[0] === 'tag') + 1, 0, ['aufgaben', 'Aufgaben und Termine']);
  if (!MP_WDEF.includes('aufgaben')) MP_WDEF.splice(MP_WDEF.indexOf('tag') + 1, 0, 'aufgaben');
  if (!Store.get('ov.v57', false)) {
    const st = Store.get('mp.widgets', null);
    if (Array.isArray(st) && !st.some((x) => x.id === 'aufgaben')) { const i = st.findIndex((x) => x.id === 'tag'); st.splice(i + 1, 0, { id: 'aufgaben', on: true }); Store.set('mp.widgets', st); }
    Store.set('ov.v57', true);
  }
})();

/* ===== v57: Glücksrad leiser und weicher ===== */
/* Kurzer Anschlag ohne Einblenden: klingt wie Holz statt wie ein Piepen */
ZS.knock = function (freq, vol, dur, t = 0) {
  const c = Snd.ctx; if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), s = c.currentTime + t;
  o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.25, s); o.frequency.exponentialRampToValueAtTime(freq, s + 0.012);
  f.type = 'lowpass'; f.frequency.value = 2400;
  g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0005, s + dur);
  o.connect(f).connect(g).connect(c.destination); o.start(s); o.stop(s + dur + 0.02);
};
/* Stift am Glücksrad: weiches »tock«, höchstens alle 45 ms, wird beim Ausrollen etwas tiefer */
ZS.peg = function (speed) {
  if (!this.ok()) return;
  const now = performance.now(); if (now - (this._pegT || 0) < 45) return; this._pegT = now;
  const v = 0.05 + 0.05 * (1 - speed);
  this.knock(560 + speed * 160, v, 0.05);
  Snd.noise(0, 0.012, v * 0.35, 'lowpass', 1800, 0.7);
};

/* ===== v57: W4, W8, W10, W12 und W20 als echte Körper, die sich im Raum drehen (wie der W6) ===== */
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
/* Würfeln: alle Würfel drehen sich zur gewürfelten Zahl, wie beim W6 */
polyDie = solidDie;
