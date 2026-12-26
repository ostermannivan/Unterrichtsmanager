/* ---------- Stromkreis: bauen, messen, üben (Physik) ---------- */
Object.assign(ICONS, { strom: '<path d="M4 7.500h5M15 7.500h5v11H4v-11"/><circle cx="12" cy="7.500" r="3.200"/><path d="M9.800 5.300l4.400 4.400M14.200 5.300l-4.400 4.400M10.500 16.500v4M13 15v7" /><path d="M10.500 18.500h2.500" stroke="var(--surface,#fff)" stroke-width="2.600"/>' });
/* Bauteile liegen auf den Kanten eines Rasters: { k, x, y, d: 'h' | 'v', r: umgedreht, v: Wert, on: Schalter zu, aus: durchgebrannt } */
const SK = { nx: 9, ny: 6, st: 100, rd: 60 }, SK_W = SK.rd * 2 + SK.st * (SK.nx - 1), SK_H = SK.rd * 2 + SK.st * (SK.ny - 1);
const SK_T = {
  kabel: { n: 'Kabel' }, bat: { n: 'Batterie', v: 4.5, u: 'V', w: [1.5, 3, 4.5, 6, 9, 12, 24], l: 'Spannung' }, lampe: { n: 'Lampe', v: 15, u: 'Ω', w: [5, 10, 15, 20, 30, 60], l: 'Widerstand' }, schalter: { n: 'Schalter' }, wid: { n: 'Widerstand', v: 100, u: 'Ω', w: [1, 5, 10, 15, 20, 30, 50, 100, 150, 220, 330, 470, 1000], l: 'Widerstand' },
  led: { n: 'Leuchtdiode' }, motor: { n: 'Motor', v: 20, u: 'Ω', w: [10, 20, 40], l: 'Widerstand' }, sich: { n: 'Sicherung', v: 1, u: 'A', w: [0.2, 0.5, 1, 2, 5, 10], l: 'Auslösestrom' }, am: { n: 'Strommesser' }, vm: { n: 'Spannungsmesser' },
};
const skKey = (e) => e.x + ',' + e.y + e.d, skEnden = (e) => [[e.x, e.y], e.d === 'h' ? [e.x + 1, e.y] : [e.x, e.y + 1]], skNeu = (k, x, y, d, o = {}) => ({ k, x, y, d, ...(SK_T[k].v ? { v: SK_T[k].v } : {}), ...(k === 'schalter' ? { on: false } : {}), ...o });
/* Schaltung aus Kurzschrift: "bat 2,4h" je Bauteil, "= 1,1 1,4 7,4" als Kabelzug über Ecken */
function skBau(L) {
  const M = new Map(); L.filter((s) => s[0] === '=').forEach((s) => { const P = s.slice(2).split(' ').map((q) => q.split(',').map(Number)); for (let i = 1; i < P.length; i++) { let [x, y] = P[i - 1]; const [a, b] = P[i]; while (x !== a || y !== b) { const dx = Math.sign(a - x), dy = Math.sign(b - y), e = dx ? skNeu('kabel', Math.min(x, x + dx), y, 'h') : skNeu('kabel', x, Math.min(y, y + dy), 'v'); M.set(skKey(e), e); if (dx) x += dx; else y += dy; } } });
  L.filter((s) => s[0] !== '=').forEach((s) => { const [k, p, ...o] = s.split(' '), m = /^(\d),(\d)([hv])$/.exec(p), e = skNeu(k, +m[1], +m[2], m[3]); o.forEach((q) => { if (q === 'r') e.r = true; else if (q === 'zu') e.on = true; else e.v = +q; }); M.set(skKey(e), e); });
  return [...M.values()];
}
const SK_V = {
  'Einfacher Stromkreis': ['= 2,1 6,1 6,4 2,4 2,1', 'bat 4,4h', 'lampe 4,1h', 'schalter 2,2v'],
  Reihenschaltung: ['= 1,1 7,1 7,4 1,4 1,1', 'bat 4,4h', 'lampe 3,1h', 'lampe 5,1h', 'schalter 1,2v zu'],
  Parallelschaltung: ['= 1,1 6,1 6,4 1,4 1,1', '= 4,1 4,4', 'bat 1,2v', 'lampe 4,2v', 'lampe 6,2v', 'schalter 2,1h zu'],
  'UND-Schaltung': ['= 1,1 7,1 7,4 1,4 1,1', 'bat 4,4h', 'schalter 2,1h', 'schalter 4,1h', 'lampe 6,1h'],
  'ODER-Schaltung': ['= 1,1 4,1', '= 1,1 1,4 7,4 7,2 4,2', '= 2,1 2,3 4,3 4,1', '= 4,2 7,2', 'bat 4,4h', 'schalter 3,1h', 'schalter 3,3h', 'lampe 5,2h'],
  'Stromstärke messen': ['= 1,1 7,1 7,4 1,4 1,1', 'bat 4,4h', 'lampe 4,1h', 'am 1,2v', 'am 7,2v'],
  'Spannung messen': ['= 1,2 7,2 7,4 1,4 1,2', '= 2,2 2,1 4,1 4,2', '= 4,1 6,1 6,2', 'bat 4,4h', 'lampe 2,2h', 'lampe 5,2h', 'vm 2,1h', 'vm 5,1h', 'schalter 1,2v zu'],
  'Leuchtdiode mit Vorwiderstand': ['= 1,1 7,1 7,4 1,4 1,1', 'bat 4,4h', 'led 5,1h r', 'wid 2,1h 100', 'schalter 1,2v zu'],
  'Kurzschluss mit Sicherung': ['= 1,1 7,1 7,4 1,4 1,1', '= 4,1 4,4', 'bat 1,2v', 'lampe 7,2v', 'schalter 4,2v', 'sich 2,1h'],
  Gemischt: ['= 1,1 7,1 7,4 1,4 1,1', '= 4,1 4,2 6,2 6,1', 'bat 4,4h', 'lampe 2,1h', 'lampe 4,1h', 'lampe 4,2h', 'schalter 1,2v zu'],
};

/* Knotenpotenziale nach Kirchhoff. Schreibt i (Strom von Anfang nach Ende) und u in jedes Bauteil; durchgebrannte Teile bleiben offen */
function skRechne(E) {
  const id = new Map(), nr = (p) => { const k = p.join(); if (!id.has(k)) id.set(k, id.size); return id.get(k); }, Q = E.map((e) => { const [a, b] = skEnden(e).map(nr); return { e, a, b, an: false }; }), n = id.size;
  const wert = (q) => { const e = q.e; if (e.aus) return [0, 0]; switch (e.k) { case 'kabel': return [2e4, 0]; case 'am': return [1e4, 0]; case 'sich': return [1e4, 0]; case 'bat': return [5e3, (e.r ? -1 : 1) * e.v]; case 'schalter': return e.on ? [1e4, 0] : [0, 0]; case 'vm': return [1e-7, 0]; case 'led': return q.an ? [0.1, (e.r ? 1 : -1) * 2] : [1e-7, 0]; default: return [1 / e.v, 0]; } };
  let V = []; const loese = () => {
    const A = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n + 1); r[i] = 1e-7; return r; });
    Q.forEach((q) => { const [g, u] = wert(q); if (!g) return; A[q.a][q.a] += g; A[q.b][q.b] += g; A[q.a][q.b] -= g; A[q.b][q.a] -= g; A[q.b][n] += g * u; A[q.a][n] -= g * u; });
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } }
    V = new Array(n).fill(0); for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s -= A[r][k] * V[k]; V[r] = s / A[r][r]; }
    Q.forEach((q) => { const [g, u] = wert(q); q.e.i = g * (V[q.a] - V[q.b] + u); q.e.u = V[q.b] - V[q.a]; if (Math.abs(q.e.i) < 2e-5) q.e.i = 0; });
  };
  for (let t = 0; t < 12; t++) { loese(); let neu = false; Q.forEach((q) => { if (q.e.k !== 'led' || q.e.aus) return; const vor = (q.e.r ? 1 : -1) * q.e.u, an = q.an ? (q.e.r ? -1 : 1) * q.e.i > 0 : vor > 2; if (an !== q.an) { q.an = an; neu = true; } }); if (!neu) break; }
  /* Sicherung und Leuchtdiode brennen bei zu viel Strom durch, danach fließt der Strom anders */
  const zu = E.find((e) => !e.aus && ((e.k === 'sich' && Math.abs(e.i) > e.v + 1e-6) || (e.k === 'led' && Math.abs(e.i) > 0.06))); if (zu) { zu.aus = true; return skRechne(E); }
  return { kurz: E.filter((e) => e.k === 'bat' && Math.abs(e.i) > 20) };
}
const skHell = (e) => (Math.abs(e.i) < 0.012 ? 0 : clamp(Math.pow((e.i * e.i * e.v) / 1.35, 0.55), 0.08, 1.5));
const skZahl = (x, u) => { const a = Math.abs(x); return u === 'A' ? (a < 0.0005 ? '0 A' : a < 0.0995 ? mtFmt(a * 1000, 0) + ' mA' : a > 100 ? 'über 100 A' : mtFmt(a, 2) + ' A') : mtFmt(a, 2) + ' ' + u; };

/* Bauteil waagerecht von −50 bis 50 zeichnen; zeichen: Schaltzeichen statt Bild, dreh: Winkel, damit Buchstaben aufrecht bleiben */
function skTeil(e, zeichen, dreh = 0) {
  const g = sv('g', { class: 'sk-t sk-' + e.k }), P = (d, c = 'sk-l', o = {}) => g.append(sv('path', { d, class: c, ...o })), C = (x, y, r, c) => g.append(sv('circle', { cx: x, cy: y, r, class: c })), T = (s, c = 'sk-tx', x = 0, y = 0, f = 24) => g.append(sv('g', { transform: `translate(${x} ${y}) rotate(${-dreh})` }, sv('text', { 'text-anchor': 'middle', y: f * 0.36, 'font-size': f, 'font-weight': 700, class: c }, s)));
  if (e.k === 'kabel') { P('M-50 0H50', 'sk-l'); return g; }
  const h2 = e.k === 'lampe' ? skHell(e) : 0;
  if (e.k === 'bat') {
    if (zeichen) { P('M-50 0H-8M8 0H50'); P('M8 -26V26', 'sk-l'); P('M-8 -13V13', 'sk-dick'); T('+', 'sk-tx', 24, -20, 24); T('−', 'sk-tx', -24, -20, 24); }
    else { P('M-50 0H50'); g.append(sv('rect', { x: -36, y: -19, width: 66, height: 38, rx: 6, class: 'sk-bk' }), sv('rect', { x: 6, y: -19, width: 24, height: 38, rx: 6, class: 'sk-bp' }), sv('rect', { x: 30, y: -8, width: 7, height: 16, rx: 2, class: 'sk-bn' })); T('+', 'sk-hell', 19, 0, 26); T('−', 'sk-hell', -20, 0, 26); }
  } else if (e.k === 'lampe') {
    P('M-50 0H-22M22 0H50'); if (h2) { C(0, 0, 26 + 44 * Math.min(1, h2), 'sk-schein'); g.lastChild.style.opacity = r2(Math.min(0.75, 0.2 + h2 * 0.5)); }
    if (zeichen) { C(0, 0, 22, 'sk-lk'); if (h2) { C(0, 0, 22, 'sk-gl'); g.lastChild.style.opacity = r2(Math.min(1, 0.25 + h2 * 0.7)); } P('M-15.500 -15.500L15.500 15.500M15.500 -15.500L-15.500 15.500'); }
    else { P('M-22 0H-9M22 0H9'); C(0, 0, 24, 'sk-gk'); if (h2) { C(0, 0, 24, 'sk-gl'); g.lastChild.style.opacity = r2(Math.min(1, 0.2 + h2 * 0.75)); } P('M-22 0H-10l3 -9 4 9 3 -9 4 9 3 -9 3 9H22', 'sk-fd'); }
  } else if (e.k === 'schalter') { P('M-50 0H-24M24 0H50'); P(e.on ? 'M-24 0H25' : 'M-24 0L20 -25', 'sk-dick'); C(-24, 0, 6, 'sk-pk'); C(24, 0, 6, 'sk-pk'); if (!zeichen) g.prepend(sv('rect', { x: -38, y: -32, width: 76, height: 46, rx: 9, class: 'sk-bo' })); }
  else if (e.k === 'wid') { P('M-50 0H-27M27 0H50'); g.append(sv('rect', { x: -27, y: -12, width: 54, height: 24, rx: zeichen ? 0 : 9, class: zeichen ? 'sk-kz' : 'sk-wi' })); if (!zeichen) [['#8A5A2B', -16], ['#1D1D1F', -5], ['#8A5A2B', 6], ['#C9A227', 18]].forEach(([c, x]) => g.append(sv('rect', { x: x - 2.5, y: -12, width: 5, height: 24, fill: c }))); }
  else if (e.k === 'led') { const an = !e.aus && Math.abs(e.i || 0) > 0.001; P('M-50 0H-16M16 0H50'); if (an) { C(0, 0, 44, 'sk-schein rot'); g.lastChild.style.opacity = 0.55; } P('M-16 -18V18L16 0Z', an ? 'sk-led an' : 'sk-led'); P('M16 -18V18', 'sk-dick'); P('M2 -22l9 -11M11 -33l-7 2M11 -33l-1 7M14 -18l9 -11M23 -29l-7 2M23 -29l-1 7', 'sk-fein'); }
  else if (e.k === 'motor') { P('M-50 0H-23M23 0H50'); C(0, 0, 23, 'sk-lk'); if (!zeichen) { const p = sv('g', { class: 'sk-prop' }); p.append(sv('path', { d: 'M0 0C6 -12 6 -24 0 -36C-6 -24 -6 -12 0 0C12 6 24 6 36 0C24 -6 12 -6 0 0C-6 12 -6 24 0 36C6 24 6 12 0 0C-12 -6 -24 -6 -36 0C-24 6 -12 6 0 0Z', class: 'sk-pr' })); g.append(p); C(0, 0, 6, 'sk-pk'); } else T('M'); }
  else if (e.k === 'sich') { P('M-50 0H-27M27 0H50'); g.append(sv('rect', { x: -27, y: -11, width: 54, height: 22, rx: zeichen ? 0 : 5, class: zeichen ? 'sk-kz' : 'sk-gk' })); P(e.aus ? 'M-27 0H-8L-3 -6M4 6L9 0H27' : 'M-27 0H27', 'sk-fd'); }
  else { P('M-50 0H-24M24 0H50'); C(0, 0, 24, 'sk-ms'); T(e.k === 'am' ? 'A' : 'V'); }
  if (e.aus) P('M-14 -34l28 -0M-10 -40l20 12M10 -40l-20 12', 'sk-weg');
  return g;
}
const r2 = (x) => Math.round(x * 100) / 100;

/* Arbeitsfläche. o: frei (bauen erlaubt), change(), wahl(e), X (Aufräumen) */
function skFeld(E0, o) {
  const svg = mtStage(SK_W, SK_H, 'sk-svg'), gR = sv('g'), gE = sv('g'), gS = sv('g', { class: 'sk-strom' }), gW = sv('g'), gO = sv('g'); svg.append(gR, gE, gS, gW, gO);
  const F = { svg, E: E0, sel: null, pinsel: null, zeichen: Store.get('phy.zeichen', false), werte: Store.get('phy.werte', false), strom: Store.get('phy.strom', true), kurz: [], hist: [], frei: o.frei };
  const X = (i) => SK.rd + i * SK.st, hat = (k) => F.E.find((e) => skKey(e) === k), mitte = (e) => (e.d === 'h' ? [X(e.x) + 50, X(e.y)] : [X(e.x), X(e.y) + 50]), dreh = (e) => (e.d === 'h' ? 0 : 90) + (e.r ? 180 : 0);
  for (let x = 0; x < SK.nx; x++) for (let y = 0; y < SK.ny; y++) gR.append(sv('circle', { cx: X(x), cy: X(y), r: 3.5, class: 'sk-ra' }));
  /* Kante, die einem Punkt am nächsten liegt */
  F.kante = (p, max = 58) => { let b = null, bd = max; for (let x = 0; x < SK.nx; x++) for (let y = 0; y < SK.ny; y++) ['h', 'v'].forEach((d) => { if ((d === 'h' && x === SK.nx - 1) || (d === 'v' && y === SK.ny - 1)) return; const m = mitte({ x, y, d }), q = d === 'h' ? Math.hypot(Math.max(0, Math.abs(p[0] - m[0]) - 28), p[1] - m[1]) : Math.hypot(p[0] - m[0], Math.max(0, Math.abs(p[1] - m[1]) - 28)); if (q < bd) { bd = q; b = { x, y, d }; } }); return b; };
  const knoten = (p, max = 48) => { const x = Math.round((p[0] - SK.rd) / SK.st), y = Math.round((p[1] - SK.rd) / SK.st); return x >= 0 && y >= 0 && x < SK.nx && y < SK.ny && Math.hypot(p[0] - X(x), p[1] - X(y)) < max ? [x, y] : null; };
  F.merk = () => { F.hist.push(JSON.stringify(F.E)); if (F.hist.length > 60) F.hist.shift(); };
  F.zurueck = () => { const s = F.hist.pop(); if (!s) return; F.E = JSON.parse(s); F.sel = null; F.neu(); };
  F.setz = (e) => { F.E = F.E.filter((x) => skKey(x) !== skKey(e)); F.E.push(e); }; F.weg = (e) => { F.E = F.E.filter((x) => x !== e); if (F.sel === e) F.sel = null; };
  /* Umbauen setzt durchgebrannte Teile nicht zurück, Antippen schon */
  F.neu = (still) => { F.kurz = skRechne(F.E).kurz; mal(); if (!still && o.change) o.change(F); if (o.wahl) o.wahl(F.sel); };
  let D = [];
  const mal = () => {
    gE.replaceChildren(); gS.replaceChildren(); gW.replaceChildren(); gO.replaceChildren(); D = [];
    if (F.sel && F.E.includes(F.sel)) { const m = mitte(F.sel); gE.append(sv('rect', { x: m[0] - 54, y: m[1] - 38, width: 108, height: 76, rx: 18, class: 'sk-sel', transform: `rotate(${F.sel.d === 'h' ? 0 : 90} ${m[0]} ${m[1]})` })); }
    const grad = new Map(); F.E.forEach((e) => skEnden(e).forEach((p) => grad.set(p.join(), (grad.get(p.join()) || 0) + 1)));
    F.E.slice().sort((a, b) => (a.k === 'kabel' ? 0 : 1) - (b.k === 'kabel' ? 0 : 1)).forEach((e) => {
      const m = mitte(e), w = dreh(e), g = skTeil(e, F.zeichen, w); g.setAttribute('transform', `translate(${m[0]} ${m[1]}) rotate(${w})`); if (F.kurz.length && Math.abs(e.i) > 20) g.classList.add('heiss'); gE.append(g);
      if (e.k === 'motor') D.push({ prop: g.querySelector('.sk-prop'), v: e.i * (e.r ? -1 : 1) });
      if (F.strom && Math.abs(e.i) > 0.0008) { const s = sv('g'), [a] = skEnden(e), vz = e.i > 0 ? -1 : 1; for (let k = 0; k < 4; k++) s.append(sv('circle', { cx: e.d === 'h' ? X(a[0]) + k * 25 : X(a[0]), cy: e.d === 'h' ? X(a[1]) : X(a[1]) + k * 25, r: 4.6, class: 'sk-el' })); if (['bat', 'motor', 'am', 'vm'].includes(e.k) && !F.zeichen) s.style.opacity = 0; gS.append(s); D.push({ s, d: e.d, v: vz * clamp(Math.sqrt(Math.abs(e.i)) * 62, 5, 190) }); }
      const wt = e.k === 'am' ? skZahl(e.i, 'A') : e.k === 'vm' ? skZahl(e.u, 'V') : F.werte && e.k !== 'kabel' && e.k !== 'schalter' ? (e.k === 'bat' ? mtFmt(e.v, 1) + ' V' : e.k === 'sich' ? mtFmt(e.v, 1) + ' A' : (SK_T[e.k].u === 'Ω' ? mtFmt(e.v, 0) + ' Ω' : '')) : '';
      const zw = F.werte && ['lampe', 'wid', 'motor', 'led'].includes(e.k) && o.messen !== false ? skZahl(e.u, 'V') + ' · ' + skZahl(e.i, 'A') : '', Z = [wt, zw].filter(Boolean), gross = e.k === 'am' || e.k === 'vm';
      Z.forEach((z, k) => gW.append(sv('text', { x: e.d === 'h' ? m[0] : m[0] + 36, y: e.d === 'h' ? m[1] + (gross ? 48 : e.k === 'led' && e.r ? 56 : 42) + k * 19 : m[1] + 6 + (k - (Z.length - 1) / 2) * 20, 'text-anchor': e.d === 'h' ? 'middle' : 'start', 'font-size': gross ? 22 : 17, class: 'sk-w' + (gross ? ' gross' : '') }, z)));
    });
    grad.forEach((n, k) => { if (n > 2) { const [x, y] = k.split(',').map(Number); gE.append(sv('circle', { cx: X(x), cy: X(y), r: 7, class: 'sk-kn' })); } });
    F.kurz.forEach((e) => { const m = mitte(e); gO.append(sv('g', { class: 'sk-blitz', transform: `translate(${m[0]} ${m[1] - 46})` }, sv('path', { d: 'M4 -24L-12 4H0L-4 24L12 -4H0Z' }))); });
    if (F.kurz.length) gO.append(sv('g', sv('rect', { x: SK_W / 2 - 100, y: 4, width: 200, height: 42, rx: 21, class: 'sk-warn' }), sv('text', { x: SK_W / 2, y: 33, 'text-anchor': 'middle', 'font-size': 23, 'font-weight': 700, fill: '#fff' }, 'Kurzschluss')));
  };
  /* Bewegung: Elektronen wandern außerhalb der Batterie vom Minus- zum Pluspol */
  let raf = 0, t0 = 0; const tick = (t) => { raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (t - t0) / 1000 || 0); t0 = t; if (!svg.clientWidth) return; D.forEach((q) => { if (q.prop) { if (Math.abs(q.v) < 0.01) return; q.w = ((q.w || 0) + clamp(q.v * 2600, -900, 900) * dt) % 360; q.prop.setAttribute('transform', `rotate(${r1(q.w)})`); return; } q.p = (((q.p || 0) + q.v * dt) % 25 + 25) % 25; q.s.setAttribute('transform', q.d === 'h' ? `translate(${r1(q.p)} 0)` : `translate(0 ${r1(q.p)})`); }); };
  if (!reduceMotion()) raf = requestAnimationFrame(tick); F.ende = () => cancelAnimationFrame(raf);
  /* Vorschau beim Ziehen eines Bauteils */
  F.vor = (k, e) => { gO.querySelectorAll('.sk-vor').forEach((x) => x.remove()); if (!k || !e) return; const m = mitte(k), g = skTeil(e, F.zeichen, k.d === 'h' ? 0 : 90); g.classList.add('sk-vor'); g.setAttribute('transform', `translate(${m[0]} ${m[1]}) rotate(${(k.d === 'h' ? 0 : 90) + (e.r ? 180 : 0)})`); gO.append(sv('g', { class: 'sk-vor' }, sv('rect', { x: m[0] - 54, y: m[1] - 38, width: 108, height: 76, rx: 18, class: 'sk-sel', transform: `rotate(${k.d === 'h' ? 0 : 90} ${m[0]} ${m[1]})` })), g); };
  F.lege = (k, p) => { const z = F.kante(p, 80); if (!z) return false; F.merk(); const e = skNeu(k, z.x, z.y, z.d); F.setz(e); F.sel = k === 'kabel' ? null : e; F.neu(); return true; };
  const teil = (p) => { const k = F.kante(p, 34); return k && hat(skKey(k)); };
  mtDrag(svg, {
    grab: (p) => { const e = teil(p); if (F.frei && e && e.k !== 'kabel') return { e }; if (e && !F.frei) return { e }; const n = F.frei && knoten(p); return { n, e, z: 0 }; },
    move: (p, g) => {
      if (!F.frei) return; if (g.e && g.e.k !== 'kabel') { if (!g.da) { g.da = true; F.merk(); F.E = F.E.filter((x) => x !== g.e); F.sel = null; F.neu(true); } g.k = p[0] < -30 || p[1] < -30 || p[0] > SK_W + 30 || p[1] > SK_H + 30 ? null : F.kante(p, 90); F.vor(g.k, g.e); return; }
      /* Kabel ziehen: von Rasterpunkt zu Rasterpunkt; zurückfahren nimmt das letzte Stück wieder weg */
      const n = knoten(p, 42); if (!g.n) { g.n = n; return; } if (!n) return; let [x, y] = g.n; if (x === n[0] && y === n[1]) return; if (!g.z) F.merk(); g.z++; g.weg = g.weg || [];
      while (x !== n[0] || y !== n[1]) { const dx = Math.sign(n[0] - x), dy = dx ? 0 : Math.sign(n[1] - y), e = dx ? skNeu('kabel', Math.min(x, x + dx), y, 'h') : skNeu('kabel', x, Math.min(y, y + dy), 'v'), l = g.weg[g.weg.length - 1]; if (l && skKey(l) === skKey(e)) { F.E = F.E.filter((q) => q !== l); g.weg.pop(); } else if (!hat(skKey(e))) { F.E.push(e); g.weg.push(e); } x += dx; y += dy; } g.n = n; F.neu(true);
    },
    up: (p, g, moved, ab) => {
      F.vor(null); if (g.da) { if (g.k && !ab) { g.e.x = g.k.x; g.e.y = g.k.y; g.e.d = g.k.d; F.setz(g.e); F.sel = g.e; } else if (ab) F.E.push(g.e); F.neu(); return; }
      if (moved) { if (g.z) F.neu(); return; }
      const e = g.e; if (e) { if (F.pinsel && F.frei && F.pinsel !== e.k) { F.lege(F.pinsel, p); return; } if (e.aus) e.aus = false; else if (e.k === 'schalter') e.on = !e.on; F.sel = F.frei && (F.sel !== e || e.k === 'schalter') ? e : null; F.neu(); return; }
      if (F.frei && F.pinsel) { F.lege(F.pinsel, p); return; } F.sel = null; F.neu(true);
    },
  });
  F.neu(true); return F;
}
/* Ablage mit allen Bauteilen */
function skAblage(F, L) {
  const box = h('div', { class: 'sk-abl' }), draw = () => box.replaceChildren(...L.map((k) => {
    const e = skNeu(k, 0, 0, 'h', k === 'schalter' ? { on: false } : {}), b = h('button', { type: 'button', class: 'sk-kachel' + (F.pinsel === k ? ' an' : ''), 'aria-pressed': String(F.pinsel === k) }, sv('svg', { viewBox: '-52 -36 104 72' }, skTeil({ ...e, i: 0, u: 0 }, F.zeichen)), h('span', SK_T[k].n));
    faZieh(b, { over: (x, y) => { if (x == null) { F.vor(null); return; } F.vor(F.kante(mtPt(F.svg, { clientX: x, clientY: y }), 80), e); }, drop: (x, y) => { const r = F.svg.parentNode.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom && F.lege(k, mtPt(F.svg, { clientX: x, clientY: y })); }, tap: () => { F.pinsel = F.pinsel === k ? null : k; draw(); } }); return b;
  })); draw(); box.neu = draw; return box;
}
const skSchalt = (F, neu) => [h('div', { class: 'sk-opt' }, toggle('Schaltzeichen', F.zeichen, (v) => { F.zeichen = v; Store.set('phy.zeichen', v); F.neu(true); if (neu) neu(); })), h('div', { class: 'sk-opt' }, toggle('Werte', F.werte, (v) => { F.werte = v; Store.set('phy.werte', v); F.neu(true); })), h('div', { class: 'sk-opt' }, toggle('Elektronen', F.strom, (v) => { F.strom = v; Store.set('phy.strom', v); F.neu(true); }))];

/* ----- Bauen ----- */
function skBauen(box, own, X) {
  const info = h('div', { class: 'sk-info' }), alles = Object.keys(SK_T);
  const zeig = (e) => {
    if (!e || !F || !F.E.includes(e)) { info.replaceChildren(); return; } const T = SK_T[e.k], i = T.w ? Math.max(0, T.w.indexOf(e.v)) : 0, z = (l, v) => h('div', { class: 'sk-z' }, h('span', l), h('b', v));
    info.replaceChildren(h('div', { class: 'sk-kopf' }, h('b', T.n), ['bat', 'led'].includes(e.k) ? ibtn('reset', 'Umdrehen', () => { F.merk(); e.r = !e.r; e.aus = false; F.neu(); }) : '', ibtn('trash', 'Entfernen', () => { F.merk(); F.weg(e); F.neu(); })),
      T.w ? h('div', { class: 'sk-z' }, h('span', T.l), stepper(i, 0, T.w.length - 1, (v) => { e.v = T.w[v]; e.aus = false; skRechne(F.E); F.neu(); }, (v) => mtFmt(T.w[v], 1) + ' ' + T.u)) : '', e.aus ? h('b', { class: 'sk-kaputt' }, 'Durchgebrannt') : '',
      ...(e.k === 'kabel' || e.k === 'schalter' ? [z('Stromstärke', skZahl(e.i, 'A'))] : [z('Spannung', skZahl(e.u, 'V')), z('Stromstärke', skZahl(e.i, 'A')), ...(['lampe', 'wid', 'motor'].includes(e.k) ? [z('Leistung', mtFmt(Math.abs(e.u * e.i), 2) + ' W')] : [])]));
  };
  let F = null; F = skFeld(Store.get('phy.kreis', null) || skBau(SK_V['Einfacher Stromkreis']), { frei: true, wahl: zeig, change: () => Store.set('phy.kreis', F.E) }); const abl = skAblage(F, alles), lade = (E) => { F.merk(); F.E = JSON.parse(JSON.stringify(E)); F.sel = null; F.neu(); };
  const eig = () => Store.get('phy.eigene', []), menu = ibtn('folder', 'Schaltungen', () => kmMenu(menu, [...Object.keys(SK_V).map((n) => ({ label: n, icon: 'strom', fn: () => lade(skBau(SK_V[n])) })), { sep: true }, ...eig().map((q) => ({ label: q.n, icon: 'file', sub: [{ label: 'Öffnen', icon: 'check', fn: () => lade(q.E) }, { label: 'Löschen', icon: 'trash', fn: () => { const A = eig(); Store.set('phy.eigene', A.filter((x) => x.n !== q.n)); toastUndo('Schaltung gelöscht.', () => Store.set('phy.eigene', A)); } }] })), { label: 'Diese Schaltung sichern', icon: 'plus', fn: async () => { const n = await Dialog.prompt('Name der Schaltung', 'Meine Schaltung'); if (!n || !n.trim()) return; Store.set('phy.eigene', eig().filter((x) => x.n !== n.trim()).concat({ n: n.trim(), E: JSON.parse(JSON.stringify(F.E)) })); toast('Gesichert.'); } }]));
  own.append(menu, ibtn('undo', 'Rückgängig', () => F.zurueck()), ibtn('trash', 'Alles entfernen', () => { if (!F.E.length) return; F.merk(); F.E = []; F.sel = null; F.neu(); }));
  X.key = (e) => { if ((e.key === 'Delete' || e.key === 'Backspace') && F.sel) { F.merk(); F.weg(F.sel); F.neu(); } if (e.key === 'z' && (e.metaKey || e.ctrlKey)) F.zurueck(); }; X.off = F.ende;
  box.append(h('div', { class: 'ka-reihe' }, h('div', { class: 'mt-stage' }, F.svg), h('aside', { class: 'ka-seite sk-seite' }, abl, h('div', { class: 'sk-opts' }, skSchalt(F, abl.neu)), info)));
}

/* ----- Üben ----- */
function skUeben(box, own, X) {
  let F = null, abl = null, letzte = ''; const stage = h('div', { class: 'mt-stage' }), seite = h('aside', { class: 'ka-seite sk-seite' }), reihe = h('div', { class: 'ka-reihe' }, stage, seite);
  const setz = (E, frei, L, opt = {}) => { if (F) F.ende(); F = skFeld(E, { frei, ...opt }); X.off = F.ende; stage.replaceChildren(F.svg); if (opt.werte != null) { F.werte = opt.werte; F.neu(true); } if (L) { abl = skAblage(F, L); seite.replaceChildren(abl, h('div', { class: 'sk-opts' }, skSchalt(F, abl.neu))); } seite.style.display = L ? '' : 'none'; };
  const nur = (k) => F.E.filter((e) => e.k === k), an = (e) => (e.k === 'led' ? Math.abs(e.i) > 0.001 : skHell(e) > 0), nah = (a, b) => Math.abs(a - b) < 0.02 * Math.max(Math.abs(a), Math.abs(b), 0.01);
  const baust = ['kabel', 'bat', 'lampe', 'schalter', 'wid', 'am', 'vm'], reiheOk = () => { const L = nur('lampe'), B = nur('bat')[0]; return B && !F.kurz.length && L.length === 2 && L.every((l) => an(l) && nah(Math.abs(l.i), Math.abs(B.i))); }, parOk = () => { const L = nur('lampe'), B = nur('bat')[0]; return B && !F.kurz.length && L.length === 2 && L.every((l) => an(l) && nah(Math.abs(l.u), Math.abs(B.u))); };
  const zu = (E, ...on) => { E.filter((e) => e.k === 'schalter').forEach((e, i) => { e.on = !!on[i]; }); return E; }, zeig = (E) => { F.E = E; F.sel = null; F.neu(true); };
  const A = {
    1: [
      () => { const a = mtRnd(0, 1), E = zu(skBau(SK_V['Einfacher Stromkreis']), a), fehlt = a && mtRnd(0, 1), b = fehlt ? E.filter((e) => skKey(e) !== '6,2v') : E; setz(b, false, null, {}); F.strom = false; F.E.forEach((e) => { if (e.k === 'lampe') e.v = 15; }); const l = nur('lampe').some(an); verdeck(); return { q: 'Leuchtet die Lampe?', a: l ? 'Ja' : 'Nein', choices: ['Ja', 'Nein'], sol: l ? 'Ja, der Stromkreis ist geschlossen.' : 'Nein, der Stromkreis ist offen.', show: auf }; },
      () => { const r = mtRnd(0, 1); setz(skBau(SK_V[r ? 'Reihenschaltung' : 'Parallelschaltung']), false); return { q: 'Welche Schaltung ist das?', a: r ? 'Reihenschaltung' : 'Parallelschaltung', choices: ['Reihenschaltung', 'Parallelschaltung'] }; },
      () => { const k = mtPick(Object.keys(SK_T).filter((x) => x !== 'kabel')); setz([{ ...skNeu(k, 3, 2, 'h'), gross: true }], false); F.zeichen = true; F.werte = false; F.neu(true); F.svg.classList.add('sk-nackt'); F.svg.setAttribute('viewBox', '260 160 300 200'); return { q: 'Welches Bauteil hat dieses Schaltzeichen?', a: SK_T[k].n, choices: faMisch([SK_T[k].n, ...faMisch(Object.keys(SK_T).filter((x) => x !== k && x !== 'kabel')).slice(0, 3).map((x) => SK_T[x].n)]) }; },
      () => { const u = mtRnd(0, 1), n = u ? 'UND-Schaltung' : 'ODER-Schaltung', s = mtPick([[0, 1], [1, 0], [1, 1]]); setz(zu(skBau(SK_V[n]), ...s), false); const l = nur('lampe').some(an); verdeck(); return { q: 'Leuchtet die Lampe?', a: l ? 'Ja' : 'Nein', choices: ['Ja', 'Nein'], show: auf }; },
      () => { const r = mtRnd(0, 1); setz(skBau(SK_V[r ? 'Reihenschaltung' : 'Parallelschaltung']), false); return { q: 'Eine Lampe geht kaputt. Was macht die andere?', a: r ? 'Sie geht aus' : 'Sie leuchtet weiter', choices: ['Sie geht aus', 'Sie leuchtet weiter'], show: () => { nur('lampe')[0].aus = true; F.neu(true); } }; },
    ],
    2: [
      () => { setz([], true, baust); return { q: 'Baue einen Stromkreis: Eine Lampe leuchtet, ein Schalter schaltet sie.', get: () => F, ok: () => { const s = nur('schalter'); if (F.kurz.length || s.length !== 1 || nur('lampe').length !== 1) return false; const v = s[0].on, l = nur('lampe')[0]; s[0].on = true; skRechne(F.E); const a = an(l); s[0].on = false; skRechne(F.E); const b = an(l); s[0].on = v; F.neu(true); return a && !b; }, sol: ' ', show: (g) => { if (!g) zeig(zu(skBau(SK_V['Einfacher Stromkreis']), 1)); } }; },
      () => { setz(skBau(['bat 4,4h']), true, baust); return { q: 'Baue zwei Lampen in Reihe.', get: () => F, ok: reiheOk, sol: ' ', show: (g) => { if (!g) zeig(skBau(SK_V.Reihenschaltung)); } }; },
      () => { setz(skBau(['bat 1,2v']), true, baust); return { q: 'Schalte zwei Lampen parallel.', get: () => F, ok: parOk, sol: ' ', show: (g) => { if (!g) zeig(skBau(SK_V.Parallelschaltung)); } }; },
      () => { const E = zu(skBau(SK_V.Reihenschaltung), 1), w = faMisch(E.filter((e) => e.k === 'kabel')).slice(0, 2); setz(E.filter((e) => !w.includes(e)), true, ['kabel']); return { q: 'Repariere den Stromkreis, beide Lampen sollen leuchten.', get: () => F, ok: () => nur('lampe').length === 2 && nur('lampe').every(an) && !F.kurz.length, sol: ' ', show: (g) => { if (!g) zeig(E); } }; },
      () => { setz(skBau(SK_V['Einfacher Stromkreis'].map((s) => s.replace('2,2v', '2,2v zu'))), true, ['kabel', 'am', 'vm']); return { q: 'Miss die Stromstärke in der Lampe.', get: () => F, ok: () => { const m = nur('am'), l = nur('lampe')[0]; return m.some((x) => l && an(l) && nah(Math.abs(x.i), Math.abs(l.i))) && !F.kurz.length; }, sol: ' ', show: (g) => { if (!g) { const E = skBau([...SK_V['Einfacher Stromkreis'].map((s) => s.replace('2,2v', '2,2v zu')), 'am 6,2v']); zeig(E); } } }; },
      () => { const E = ['= 2,2 6,2 6,4 2,4 2,2', 'bat 4,4h', 'lampe 4,2h']; setz(skBau(E), true, ['kabel', 'am', 'vm']); return { q: 'Miss die Spannung an der Lampe.', get: () => F, ok: () => { const m = nur('vm'), l = nur('lampe')[0]; return m.some((x) => l && an(l) && nah(Math.abs(x.u), Math.abs(l.u))) && !F.kurz.length; }, sol: ' ', show: (g) => { if (!g) zeig(skBau([...E, '= 4,2 4,1 5,1 5,2', 'vm 4,1h'])); } }; },
    ],
    3: [
      () => { const R = mtPick([5, 10, 15, 20, 30]), U = mtPick([3, 4.5, 6, 9, 12]); setz(skBau(['= 2,1 6,1 6,4 2,4 2,1', 'bat 4,4h ' + U, 'lampe 4,1h ' + R]), false, null, { werte: true, messen: false }); return { q: 'Wie groß ist die Stromstärke?', a: U / R, tol: 0.011, unit: 'A', sol: `I = U : R = ${mtFmt(U)} V : ${R} Ω = ${mtFmt(U / R, 2)} A` }; },
      () => { const R = [mtPick([5, 10, 15, 20]), mtPick([5, 10, 20, 30])]; setz(skBau(['= 1,1 7,1 7,4 1,4 1,1', 'bat 4,4h', 'wid 3,1h ' + R[0], 'wid 5,1h ' + R[1]]), false, null, { werte: true, messen: false }); return { q: 'Wie groß ist der Gesamtwiderstand?', a: R[0] + R[1], tol: 0.05, unit: 'Ω', sol: `${R[0]} Ω + ${R[1]} Ω = ${R[0] + R[1]} Ω` }; },
      () => { const [a, b] = mtPick([[10, 10], [20, 20], [30, 30], [20, 30], [30, 60], [10, 15], [5, 20], [20, 5]]), W = [1, 5, 10, 15, 20, 30, 50, 60]; if (!W.includes(a)) return null; setz(skBau(['= 1,1 6,1 6,4 1,4 1,1', '= 4,1 4,4', 'bat 1,2v', 'wid 4,2v ' + a, 'wid 6,2v ' + b]), false, null, { werte: true, messen: false }); const r = (a * b) / (a + b); return { q: 'Wie groß ist der Gesamtwiderstand?', a: r, tol: 0.06, unit: 'Ω', sol: `${a} · ${b} : (${a} + ${b}) = ${mtFmt(r)} Ω` }; },
      () => { const R = mtPick([10, 15, 20, 30]), n = 2, U = mtPick([3, 4.5, 6, 9, 12]); setz(skBau(['= 1,1 7,1 7,4 1,4 1,1', 'bat 4,4h ' + U, 'lampe 3,1h ' + R, 'lampe 5,1h ' + R]), false, null, { werte: true, messen: false }); return { q: 'Welche Spannung liegt an jeder Lampe?', a: U / n, tol: 0.06, unit: 'V', sol: `${mtFmt(U)} V : 2 = ${mtFmt(U / 2)} V` }; },
      () => { const R = mtPick([10, 15, 20, 30]), I = mtPick([0.1, 0.2, 0.3, 0.4, 0.5]); setz(skBau(['= 2,1 6,1 6,4 2,4 2,1', 'bat 4,4h', 'lampe 4,1h ' + R, 'am 2,2v']), false); const B = nur('bat')[0]; B.v = Math.round(R * I * 10) / 10; F.werte = false; F.neu(true); return { q: `Die Lampe hat ${R} Ω. Welche Spannung hat die Batterie?`, a: B.v, tol: 0.06, unit: 'V', sol: `U = R · I = ${R} Ω · ${mtFmt(I)} A = ${mtFmt(B.v)} V` }; },
    ],
  };
  /* Bei Fragen nach dem Leuchten bleibt das Bild dunkel, bis die Antwort da ist */
  const verdeck = () => { F.svg.classList.add('sk-dunkel'); }, auf = () => { F.svg.classList.remove('sk-dunkel'); F.strom = true; F.neu(true); };
  const make = (lv) => { let f; do f = mtRnd(0, A[lv].length - 1); while (lv + '.' + f === letzte); letzte = lv + '.' + f; let T; do T = A[lv][f](); while (!T); return T; };
  box.append(reihe, mtQuiz('strom', make));
}
BACKUP_KEYS.push('phy.eigene');
fachTool({ id: 'strom', name: 'Stromkreis', icon: 'strom', fach: 'Physik', views: [['bau', 'Bauen', skBauen], ['ueben', 'Üben', skUeben]] });
