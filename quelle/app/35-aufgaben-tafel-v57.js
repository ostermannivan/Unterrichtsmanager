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

/* ===== v57: Mikrofon wieder frei ===== */
/* Seit v40 steht die Audio-Sitzung auf »playback«, damit Töne trotz Stummschalter klingen. Damit gibt Safari das Mikrofon
   aber nicht frei. Solange ein Mikrofon läuft, steht die Sitzung deshalb auf »play-and-record«. */
const MicSession = {
  n: 0,
  type() { return this.n ? 'play-and-record' : 'playback'; },
  apply() { try { if (navigator.audioSession && navigator.audioSession.type !== this.type()) navigator.audioSession.type = this.type(); } catch (e) { /* älteres iPadOS */ } },
};
if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async function (c) {
    MicSession.n++; MicSession.apply();
    let s; try { s = await gum(c); } catch (e) { MicSession.n = Math.max(0, MicSession.n - 1); MicSession.apply(); throw e; }
    let live = s.getTracks().length;
    s.getTracks().forEach((t) => { const st = t.stop.bind(t); let done = false; t.stop = () => { st(); if (done) return; done = true; if (--live <= 0) { MicSession.n = Math.max(0, MicSession.n - 1); MicSession.apply(); } }; });
    return s;
  };
}
/* Klare Meldung, warum das Mikrofon nicht läuft */
function micErrorText(e) {
  const n = e && e.name;
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'Das Mikrofon ist für diese Seite gesperrt. Am iPad: Einstellungen › Apps › Safari › Mikrofon › Fragen oder Erlauben. Am Mac in Safari: Einstellungen › Websites › Mikrofon.';
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Es wurde kein Mikrofon gefunden.';
  if (n === 'NotReadableError' || n === 'AbortError') return 'Das Mikrofon wird gerade von einer anderen App benutzt. Bitte die andere App schließen und noch einmal versuchen.';
  return 'Das Mikrofon ließ sich nicht starten' + (n ? ' (' + n + ').' : '.');
}
Ampel.start = async function () {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { Dialog.alert('Dieser Browser gibt das Mikrofon nicht frei. Die Ampel lässt sich von Hand schalten: Lampe antippen.', 'Mikrofon nicht verfügbar'); return; }
  try {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) {
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e2) { Dialog.alert(micErrorText(e2), 'Kein Mikrofon'); return; }
  }
  try {
    const ctx = Snd.unlock(); if (ctx.state !== 'running' && ctx.resume) await ctx.resume().catch(() => {});
    const src = ctx.createMediaStreamSource(this.stream);
    this.an = ctx.createAnalyser(); this.an.fftSize = 2048; this.buf = new Float32Array(this.an.fftSize);
    src.connect(this.an);
    this.on = true; this.last = performance.now(); this.setState('g');
    this.loop(); this.draw();
  } catch (e) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; Dialog.alert('Der Ton vom Mikrofon ließ sich nicht auswerten' + (e && e.name ? ' (' + e.name + ').' : '.'), 'Kein Mikrofon'); }
};

/* ===== v57: Tafel ===== */
ICONS.chalk = '<path d="M5.5 15.5 15 6l3 3-9.5 9.5z"/><path d="M5.5 15.5 4 20l4.5-1.5"/><path d="M12 9l3 3" opacity=".5"/>';
ICONS.compass2 = '<circle cx="12" cy="4.5" r="1.6"/><path d="M11.4 6 7 20M12.6 6 17 20"/>';
ICONS.circleDraw = '<circle cx="12" cy="12" r="8"/><path d="M12 12h8"/><circle cx="12" cy="12" r="1.2"/>';

/* Kreide: zweiter Strich mit Körnung in der Farbe des Untergrunds, dazu leicht durchscheinend */
const strokeElBase = strokeEl;
strokeEl = function (s) {
  if (!s.k) return strokeElBase(s);
  const d = strokePath(s.pts), w = s.w * 1.35;
  return sv('g', { opacity: 0.93 }, sv('path', { d, fill: 'none', stroke: s.c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.88 }),
    sv('path', { d, fill: 'none', stroke: `url(#bd-grain-${s.kg === 'l' ? 'l' : 'd'})`, 'stroke-width': w + 0.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
};
function chalkPattern(id, col) {
  const p = sv('pattern', { id, width: 26, height: 26, patternUnits: 'userSpaceOnUse' });
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 80; i++) p.append(sv('circle', { cx: (rnd() * 26).toFixed(1), cy: (rnd() * 26).toFixed(1), r: (0.35 + rnd() * 1.1).toFixed(2), fill: col, opacity: (0.45 + rnd() * 0.5).toFixed(2) }));
  return p;
}
/* Kreide-Geräusch: Rauschen, dessen Lautstärke dem Tempo des Stifts folgt */
const ChalkSnd = {
  on: () => Store.get('bd.chalkSnd', true),
  start() {
    if (!this.on()) return; const c = Snd.unlock(); if (!c) return; this.stop();
    if (!this.buf) { this.buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.6 * b + 0.4 * w; d[i] = (Math.random() < 0.004 ? 3 : 1) * b; } }
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), hp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.buf; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.9; hp.type = 'highpass'; hp.frequency.value = 900; g.gain.value = 0;
    src.connect(bp).connect(hp).connect(g).connect(c.destination); src.start(0, Math.random() * 1.5);
    this.n = { src, g, bp, c }; this.lx = null;
  },
  feed(x, y) {
    const n = this.n; if (!n) return; const t = performance.now();
    if (this.lx) { const dt = Math.max(8, t - this.lt), v = Math.hypot(x - this.lx, y - this.ly) / dt; n.g.gain.setTargetAtTime(Math.min(0.16, v * 0.09), n.c.currentTime, 0.03); n.bp.frequency.setTargetAtTime(2200 + Math.min(2000, v * 900) + Math.random() * 300, n.c.currentTime, 0.05); }
    this.lx = x; this.ly = y; this.lt = t;
    clearTimeout(this.idle); this.idle = setTimeout(() => { if (this.n) this.n.g.gain.setTargetAtTime(0, this.n.c.currentTime, 0.04); }, 70);
  },
  stop() { const n = this.n; if (!n) return; this.n = null; clearTimeout(this.idle); try { n.g.gain.setTargetAtTime(0, n.c.currentTime, 0.03); n.src.stop(n.c.currentTime + 0.15); } catch (e) { /* schon aus */ } },
};

const ERASE_R = { s: 7, l: 26 };
const bdBuild = Board.prototype.build;
Board.prototype.build = function (root) {
  bdBuild.call(this, root);
  this.chalk = Store.get('bd.chalk.' + this.kind, false); this.eraseKind = Store.get('bd.erase', 'obj');
  this.defs.append(chalkPattern('bd-grain-d', '#1F4A3D'), chalkPattern('bd-grain-l', '#FFFFFF'));
  const bar = this.stage.parentNode.querySelector('.bd-bar');
  /* Tafel leeren: ein Klick, mit Rückgängig */
  const redo = bar.querySelector('[aria-label="Wiederholen"]');
  if (redo) redo.after(ibtn('trash', this.kind === 'mindmap' ? 'Mindmap leeren' : 'Tafel leeren', () => this.clearAll()));
  /* Kreide und Kreide-Ton */
  this.chalkBtn = ibtn('chalk', 'Kreide', () => this.setChalk(!this.chalk));
  this.chalkSndBtn = h('button', { type: 'button', class: 'ibtn bd-chsnd', title: 'Kreide-Geräusch ein oder aus', 'aria-label': 'Kreide-Geräusch ein oder aus', onclick: () => { Store.set('bd.chalkSnd', !ChalkSnd.on()); this.setChalk(this.chalk); } });
  const wg = this.widthBtns[0].parentNode; wg.append(this.chalkBtn, this.chalkSndBtn);
  /* Radierer: zweites Antippen wählt Objekt, klein oder groß */
  const eb = ibtn('eraser', 'Radierer', () => { if (this.mode === 'eraser') this.eraserMenu(); else this.setMode('eraser'); }, 'bd-hasmenu');
  this.modeBtns.eraser.replaceWith(eb); this.modeBtns.eraser = eb;
  this.bgSel.addEventListener('change', () => { if (this.doc.bg === 'tafel' && !this.chalk) this.setChalk(true); });
  this.setChalk(this.chalk); this.setEraseKind(this.eraseKind);
};
Object.assign(Board.prototype, {
  clearAll() {
    if (this.editing) this.endEdit(false);
    const fresh = this.blankDoc();
    if (!this.doc.objs.length || (this.kind === 'mindmap' && this.doc.objs.length <= 1)) return;
    this.doc.objs = fresh.objs; this.doc.links = []; this.sel.clear(); this.selLink = null; this.lastInk = null; this.insts = []; this.renderInst(); this.syncMath();
    this.reindex(); this.renderAll(); this.commit();
    toastUndo(this.kind === 'mindmap' ? 'Mindmap geleert.' : 'Tafel geleert.', () => this.undo());
  },
  setChalk(on) {
    this.chalk = !!on; Store.set('bd.chalk.' + this.kind, this.chalk);
    this.chalkBtn.classList.toggle('on', this.chalk); this.chalkBtn.setAttribute('aria-pressed', String(this.chalk));
    this.chalkSndBtn.hidden = !this.chalk; this.chalkSndBtn.replaceChildren(icon(ChalkSnd.on() ? 'sound' : 'mute', 18)); this.chalkSndBtn.classList.toggle('off', !ChalkSnd.on());
    if (this.chalk && this.mode !== 'pen') this.setMode('pen');
  },
  setEraseKind(k) {
    this.eraseKind = k; Store.set('bd.erase', k);
    const eb = this.modeBtns.eraser; eb.dataset.ek = k; eb.title = 'Radierer: ' + { obj: 'ganze Striche', s: 'klein', l: 'groß' }[k]; eb.setAttribute('aria-label', eb.title);
  },
  eraserMenu() {
    kmMenu(this.modeBtns.eraser, [['obj', 'Ganze Striche'], ['s', 'Klein'], ['l', 'Groß']].map(([k, l]) => ({ label: l, check: this.eraseKind === k, fn: () => this.setEraseKind(k) })));
  },
  /* Radierer klein/groß: Striche werden an der Stelle geteilt */
  eraseCut(wx, wy, R) {
    let ch = false;
    for (const o of this.doc.objs.slice()) {
      if (o.type !== 'ink' || o.lock || !inRect(this.bbox(o), wx, wy, R + 12)) continue;
      const lx = wx - o.x, ly = wy - o.y, out = []; let hit = false;
      for (const s of o.strokes) {
        const lim = R + s.w / 2; if (strokeDist(s.pts, lx, ly) > lim) { out.push(s); continue; }
        hit = true;
        const step = Math.max(1, lim / 3), dense = [s.pts[0]];
        for (let i = 1; i < s.pts.length; i++) { const a = s.pts[i - 1], b = s.pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); for (let j = 1; j <= n; j++) dense.push([r1(a[0] + ((b[0] - a[0]) * j) / n), r1(a[1] + ((b[1] - a[1]) * j) / n)]); }
        let run = [];
        const flush = () => { if (run.length >= 2) out.push(Object.assign({}, s, { pts: run })); run = []; };
        for (const p of dense) { if (Math.hypot(p[0] - lx, p[1] - ly) <= lim) flush(); else run.push(p); }
        flush();
      }
      if (!hit) continue;
      ch = true; o.strokes = out; o._bb = null;
      if (out.length) this.mount(o); else this.removeObj(o.id);
    }
    if (ch) { this.renderLinks(); this.lastInk = null; }
    return ch;
  },
  /* Alles zeigen: mit sanftem Übergang; ist die Tafel leer, zurück zur Mitte bei 100 % */
  animateView(to) {
    const from = Object.assign({}, this.view); cancelAnimationFrame(this.vAnim);
    if (reduceMotion()) { this.view = to; this.applyView(); return; }
    const t0 = performance.now(), D = 320;
    const step = (now) => { const t = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - t, 3);
      this.view = { k: from.k + (to.k - from.k) * e, tx: from.tx + (to.tx - from.tx) * e, ty: from.ty + (to.ty - from.ty) * e }; this.applyView();
      if (t < 1) this.vAnim = requestAnimationFrame(step); };
    this.vAnim = requestAnimationFrame(step);
  },
  fit() {
    const r = this.stage.getBoundingClientRect(); if (r.width < 10) return;
    if (!this.doc.objs.length) return this.animateView({ k: 1, tx: r.width / 2, ty: r.height / 2 });
    const b = this.contentBB(50), k = clamp(Math.min(r.width / b.w, r.height / b.h), 0.15, 1.4);
    this.animateView({ k, tx: r.width / 2 - (b.x + b.w / 2) * k, ty: r.height / 2 - (b.y + b.h / 2) * k });
  },
});
const bdErase = Board.prototype.eraseAt;
Board.prototype.eraseAt = function (wx, wy) {
  const k = this.eraseKind || 'obj', R = (k === 'obj' ? 11 : ERASE_R[k]) / this.view.k;
  this.mq = sv('circle', { cx: wx, cy: wy, r: R, fill: 'rgba(127,127,127,.12)', stroke: '#8E8E93', 'stroke-width': 1.5 / this.view.k, 'pointer-events': 'none' }); this.renderSel();
  return k === 'obj' ? bdErase.call(this, wx, wy) : this.eraseCut(wx, wy, R);
};

/* ----- Zirkel als Werkzeug: Spitze setzen, Mine aufziehen, am Griff drehen und zeichnen ----- */
const ZK_STEEL = '#8C969E', ZK_DARK = '#3A4247';
function zkGeo(it) {
  const N = [it.x, it.y], P = [it.x + it.r * Math.cos(it.a), it.y + it.r * Math.sin(it.a)], M = [(N[0] + P[0]) / 2, (N[1] + P[1]) / 2];
  /* Kopf zeigt immer nach oben (der Zirkel steht auf der Tafel), leicht zur Seite geneigt */
  const L = Math.max(200, it.r * 0.62), hh = Math.sqrt(Math.max(400, L * L - (it.r / 2) * (it.r / 2))), n0 = [0.35 * Math.sin(it.a), -1 - 0.35 * Math.cos(it.a)], nl = Math.hypot(n0[0], n0[1]), n = [n0[0] / nl, n0[1] / nl];
  const H = [M[0] + n[0] * hh, M[1] + n[1] * hh], G = [H[0] + n[0] * 46, H[1] + n[1] * 46];
  return { N, P, H, G, n };
}
Object.assign(Board.prototype, {
  renderZirkel(it) {
    const { N, P, H, G, n } = zkGeo(it), k = this.view.k, col = this.color === '#FFFFFF' && this.doc.bg !== 'tafel' ? INK[0] : this.color;
    const leg = (a, b, w) => sv('path', { d: `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`, stroke: ZK_STEEL, 'stroke-width': w, 'stroke-linecap': 'round' });
    const tipBack = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const nt = tipBack(N, H, 34 / Math.hypot(H[0] - N[0], H[1] - N[1])), pt = tipBack(P, H, 40 / Math.hypot(H[0] - P[0], H[1] - P[1]));
    const g = sv('g', { class: 'zk' },
      sv('path', { d: `M${r1(N[0])} ${r1(N[1])}L${r1(P[0])} ${r1(P[1])}`, stroke: col, 'stroke-width': 1.2 / k, 'stroke-dasharray': `${5 / k} ${5 / k}`, opacity: 0.5 }),
      leg(H, nt, 12), leg(H, pt, 12),
      sv('path', { d: `M${r1(nt[0])} ${r1(nt[1])}L${r1(N[0])} ${r1(N[1])}`, stroke: ZK_DARK, 'stroke-width': 3, 'stroke-linecap': 'round' }),
      sv('path', { d: `M${r1(pt[0])} ${r1(pt[1])}L${r1(P[0])} ${r1(P[1])}`, stroke: col, 'stroke-width': 7, 'stroke-linecap': 'round' }),
      sv('circle', { cx: r1(H[0]), cy: r1(H[1]), r: 15, fill: '#C8CED3', stroke: ZK_DARK, 'stroke-width': 2 }),
      sv('path', { d: `M${r1(H[0])} ${r1(H[1])}L${r1(G[0])} ${r1(G[1])}`, stroke: ZK_DARK, 'stroke-width': 9, 'stroke-linecap': 'round' }),
      sv('circle', { cx: r1(G[0]), cy: r1(G[1]), r: 18, fill: '#F4B400', stroke: '#12292B', 'stroke-width': 2 }),
      sv('path', { d: `M${r1(G[0] - 8)} ${r1(G[1] + 2)}a8 8 0 1 1 3 5.5`, fill: 'none', stroke: '#12292B', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      sv('circle', { cx: r1(N[0]), cy: r1(N[1]), r: 4 / k, fill: '#D8433B' }),
      sv('text', { x: r1(H[0] - (N[0] + P[0] - 2 * H[0] > 1 ? -1 : 1) * 26), y: r1(H[1] - 14), 'text-anchor': N[0] + P[0] - 2 * H[0] > 1 ? 'start' : 'end', 'font-family': BFONT, 'font-size': 15, 'font-weight': 700, fill: this.doc.bg === 'tafel' ? '#FFFFFF' : '#12292B' }, 'r = ' + String(Math.round((it.r / 40) * 10) / 10).replace('.', ',')));
    const lean = N[0] + P[0] - 2 * H[0], side = lean > 1 ? -1 : 1, cx = H[0] + side * 44, cy = H[1] + 12;
    g.append(sv('circle', { cx: r1(cx), cy: r1(cy), r: 14, fill: '#D8433B', stroke: '#FFFFFF', 'stroke-width': 2 }), sv('path', { d: `M${r1(cx - 5)} ${r1(cy - 5)}l10 10M${r1(cx + 5)} ${r1(cy - 5)}l-10 10`, stroke: '#FFFFFF', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
    it._close = [cx, cy];
    return g;
  },
  zkHit(it, wx, wy) {
    const { N, P, H, G } = zkGeo(it), k = this.view.k, R = 30 / Math.min(1, k), d = (q) => Math.hypot(wx - q[0], wy - q[1]);
    if (it._close && d(it._close) < 18 / Math.min(1, k)) return { inst: it, part: 'close' };
    if (d(G) < R) return { inst: it, part: 'zk-grip' };
    if (d(P) < R) return { inst: it, part: 'zk-pencil' };
    if (d(N) < R || d(H) < R) return { inst: it, part: 'body' };
    if (distSeg(wx, wy, H[0], H[1], N[0], N[1]) < 14 / k || distSeg(wx, wy, H[0], H[1], P[0], P[1]) < 14 / k) return { inst: it, part: 'body' };
    return null;
  },
});
const bdToggleInst = Board.prototype.toggleInst;
Board.prototype.toggleInst = function (type) {
  if (type !== 'zirkel') return bdToggleInst.call(this, type);
  const i = this.insts.findIndex((x) => x.type === type);
  if (i >= 0) this.insts.splice(i, 1);
  else { const r = this.stage.getBoundingClientRect(), v = this.view, cx = (r.width / 2 - v.tx) / v.k, cy = (r.height / 2 - v.ty) / v.k; this.insts.push({ type, x: r1(cx - 80), y: r1(cy + 90), r: 160, a: 0 }); }
  this.renderInst(); this.syncMath();
};
const bdRenderInst = Board.prototype.renderInst;
Board.prototype.renderInst = function () {
  const all = this.insts; this.insts = all.filter((it) => it.type !== 'zirkel');
  try { bdRenderInst.call(this); } finally { this.insts = all; }
  all.forEach((it) => { if (it.type === 'zirkel') this.L.tools.append(this.renderZirkel(it)); });
};
const bdInstHit = Board.prototype.instHit;
Board.prototype.instHit = function (wx, wy) {
  for (let i = this.insts.length - 1; i >= 0; i--) {
    const it = this.insts[i]; let r;
    if (it.type === 'zirkel') r = this.zkHit(it, wx, wy);
    else { const all = this.insts; this.insts = [it]; try { r = bdInstHit.call(this, wx, wy); } finally { this.insts = all; } }
    if (r) return r;
  }
  return null;
};

/* ----- Zeiger: zwei Finger drehen und schieben Lineal und Geodreieck, Zirkel, Kreide ----- */
const bdDown = Board.prototype.down, bdMove = Board.prototype.move, bdUp = Board.prototype.up, bdCancel = Board.prototype.cancel;
Board.prototype.down = function (e) {
  const A0 = this.action;
  if (e.pointerType === 'touch' && A0 && A0.ptype === 'touch' && A0.inst && A0.inst.type !== 'zirkel' && (A0.type === 'inst-move' || A0.type === 'inst-rot') && !this.instPinch) {
    try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, type: 'touch' });
    const p1 = this.ptrs.get(A0.id), it = A0.inst, w1 = this.toWorld(p1.x, p1.y), w2 = this.toWorld(e.clientX, e.clientY);
    this.instPinch = { ids: [A0.id, e.pointerId], inst: it, a0: Math.atan2(w2[1] - w1[1], w2[0] - w1[0]), m0: [(w1[0] + w2[0]) / 2, (w1[1] + w2[1]) / 2], x0: it.x, y0: it.y, r0: it.rot };
    this.action = null; return;
  }
  bdDown.call(this, e);
  const A = this.action; if (!A || A.id !== e.pointerId) return;
  if (A.inst && A.inst.type === 'zirkel' && A.type === 'inst-move') {
    const ih = this.zkHit(A.inst, A.wx, A.wy), it = A.inst;
    if (ih && ih.part === 'zk-pencil') A.type = 'zk-adj';
    else if (ih && ih.part === 'zk-grip') {
      const { G } = zkGeo(it); A.type = 'zk-draw'; A.off = Math.atan2(G[1] - it.y, G[0] - it.x) - it.a; A.last = it.a; A.cum = 0; A.min = 0; A.max = 0; A.a0 = it.a;
      A.col = this.color === '#FFFFFF' && this.doc.bg !== 'tafel' ? INK[0] : this.color; A.w = this.width;
    }
  }
  if (A.type === 'draw' && this.chalk && this.mode === 'pen' && !A.stroke.hl) { A.stroke.k = 1; A.stroke.kg = this.doc.bg === 'tafel' ? 'd' : 'l'; A.el.remove(); A.el = strokeEl(A.stroke); this.L.ink.append(A.el); ChalkSnd.start(); ChalkSnd.feed(A.wx, A.wy); }
};
Board.prototype.move = function (e) {
  const P = this.instPinch;
  if (P && P.ids.includes(e.pointerId)) {
    const p = this.ptrs.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
    const a = this.ptrs.get(P.ids[0]), b = this.ptrs.get(P.ids[1]); if (!a || !b) return;
    const w1 = this.toWorld(a.x, a.y), w2 = this.toWorld(b.x, b.y), ang = Math.atan2(w2[1] - w1[1], w2[0] - w1[0]), m = [(w1[0] + w2[0]) / 2, (w1[1] + w2[1]) / 2];
    let d = ang - P.a0; let deg = ((P.r0 + d) * 180) / Math.PI; const sn = Math.round(deg / 15) * 15; if (Math.abs(deg - sn) < 2) { deg = sn; d = (deg * Math.PI) / 180 - P.r0; }
    const c = Math.cos(d), s = Math.sin(d), vx = P.x0 - P.m0[0], vy = P.y0 - P.m0[1];
    P.inst.x = r1(m[0] + vx * c - vy * s); P.inst.y = r1(m[1] + vx * s + vy * c); P.inst.rot = P.r0 + d; this.renderInst(); return;
  }
  const A = this.action;
  if (A && A.id === e.pointerId && (A.type === 'zk-adj' || A.type === 'zk-draw')) {
    const p = this.ptrs.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
    const [wx, wy] = this.toWorld(e.clientX, e.clientY), it = A.inst;
    if (A.type === 'zk-adj') {
      let r = Math.hypot(wx - it.x, wy - it.y); const sn = Math.round(r / 20) * 20; if (Math.abs(r - sn) < 6) r = sn;
      it.r = Math.max(24, r); it.a = Math.atan2(wy - it.y, wx - it.x); this.renderInst(); return;
    }
    let a = Math.atan2(wy - it.y, wx - it.x) - A.off, da = a - A.last; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    A.last = a; A.cum += da; A.min = Math.min(A.min, A.cum); A.max = Math.max(A.max, A.cum); it.a = a;
    const span = Math.min(2 * Math.PI, A.max - A.min), st = A.max - A.min >= 2 * Math.PI ? 0 : A.min, pts = [], n = Math.max(2, Math.ceil((span * 180) / Math.PI / 2));
    for (let i = 0; i <= n; i++) { const t = A.a0 + st + (span * i) / n; pts.push([r1(it.x + it.r * Math.cos(t)), r1(it.y + it.r * Math.sin(t))]); }
    A.pts = pts;
    this.mq = sv('path', { d: strokePath(pts), fill: 'none', stroke: A.col, 'stroke-width': A.w, 'stroke-linecap': 'round' }); this.renderSel(); this.renderInst(); return;
  }
  bdMove.call(this, e);
  if (A && A.id === e.pointerId && A.type === 'draw' && A.stroke && A.stroke.k) { const l = A.stroke.pts[A.stroke.pts.length - 1]; ChalkSnd.feed(l[0], l[1]); }
};
Board.prototype.up = function (e) {
  if (this.instPinch && this.instPinch.ids.includes(e.pointerId)) { this.ptrs.delete(e.pointerId); this.instPinch = null; return; }
  const A = this.action;
  if (A && A.id === e.pointerId && (A.type === 'zk-adj' || A.type === 'zk-draw')) {
    this.ptrs.delete(e.pointerId); this.action = null; this.mq = null; this.renderSel();
    if (A.type === 'zk-draw' && A.pts && A.max - A.min > 0.03) { this.addStroke({ pts: A.pts, c: A.col, w: A.w }, true); this.commit(); }
    return;
  }
  if (A && A.id === e.pointerId && A.type === 'erase') { this.mq = null; this.renderSel(); }
  if (A && A.id === e.pointerId && A.type === 'draw') ChalkSnd.stop();
  bdUp.call(this, e);
};
Board.prototype.cancel = function (e) {
  if (this.instPinch && this.instPinch.ids.includes(e.pointerId)) { this.ptrs.delete(e.pointerId); this.instPinch = null; return; }
  const A = this.action; if (A && A.id === e.pointerId && (A.type === 'zk-adj' || A.type === 'zk-draw')) { this.ptrs.delete(e.pointerId); this.action = null; this.mq = null; this.renderSel(); return; }
  ChalkSnd.stop(); bdCancel.call(this, e);
};
/* Mathe-Werkzeuge: Zirkel zum Anfassen, Kreis aufziehen bleibt als schnelle Variante */
Board.prototype.mathMenu = async function () {
  const has = (t) => this.insts.some((x) => x.type === t);
  const B = (ic, label, val) => h('button', { type: 'button', class: 'menu-btn', onclick: (e) => e.currentTarget.closest('.modal')._close(val) }, icon(ic, 30), h('b', label));
  const r = await Dialog.open({ title: 'Mathe-Werkzeuge', wide: true, body: h('div', { class: 'menu-grid' },
    B('ruler', has('lineal') ? 'Lineal weglegen' : 'Lineal', 'lineal'), B('tri', has('geo') ? 'Geodreieck weglegen' : 'Geodreieck', 'geo'),
    B('compass', has('zirkel') ? 'Zirkel weglegen' : 'Zirkel', 'zirkel'), B('circleDraw', 'Kreis aufziehen', 'circle'), B('fx', 'Funktion zeichnen', 'fx')), buttons: [{ label: 'Schließen', value: null }] });
  if (r === 'lineal' || r === 'geo' || r === 'zirkel') { this.toggleInst(r); if (this.mode === 'select' && has(r) && r !== 'zirkel') this.setMode('pen'); }
  else if (r === 'circle') { this.setMode('circle'); this.syncMath(); }
  else if (r === 'fx') this.plotDialog();
};
