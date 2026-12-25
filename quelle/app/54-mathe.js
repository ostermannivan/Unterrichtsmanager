/* ---------- Mathe: Werkzeuge zum Anfassen ---------- */
/* Jedes Werkzeug steht in MATHE.list: { id, name, icon, make(box, bar) }. make baut den Inhalt in box und die Bedienelemente in bar
   und gibt bei Bedarf fit() zurück; fit läuft bei jeder Größenänderung. Gemeinsame Bausteine: mtStage (Zeichenfläche), mtDrag (Ziehen),
   mtField (Zahlenfeld), mtQuiz (Üben mit Prüfen, Lösung und Zähler) */
Object.assign(ICONS, {
  mathe: '<path d="M4 7.5h7M7.5 4v7M14 7.5h6M4.8 14.8l5 5M9.8 14.8l-5 5M14 17.3h6"/><path d="M17 14.3h.01M17 20.3h.01" stroke-width="2.4"/>',
  eyeoff: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/><path d="M4 20 20 4"/>',
  mProzent: '<circle cx="7.5" cy="7.5" r="3"/><circle cx="16.5" cy="16.5" r="3"/><path d="M18.5 5.5l-13 13"/>',
  mWaage: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 6.5h5zM19 7l-2.5 6.5h5z"/>',
  mDiag: '<path d="M4 4v16h16"/><path d="M8.5 16v-5M12.5 16V7M16.5 16v-7" stroke-width="2.8"/>',
  mZufall: '<circle cx="6" cy="12" r="1.8"/><circle cx="18" cy="6" r="1.8"/><circle cx="18" cy="18" r="1.8"/><path d="M7.7 11.2l8.6-4.4M7.7 12.8l8.6 4.4"/>',
  mGeo: '<path d="M4.5 17.5 9 6h10.500L15 17.500z"/><path d="M4.5 17.500h.01M9 6h.01M19.5 6h.01M15 17.500h.01" stroke-width="3.6"/>',
  mGerade: '<path d="M2.5 12h19M5 8.500v7M9.7 10v4M14.3 10v4M19 8.500v7"/>',
  mBruch: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12V3.500M12 12l7.4 4.200M12 12l-7.4 4.2"/><path d="M12 12V3.500a8.5 8.5 0 0 1 7.4 12.700z" fill="currentColor" stroke="none" opacity=".35"/>',
  mEinheit: '<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M6.3 8v3M10.1 8v4.500M13.9 8v3M17.7 8v4.5"/>',
  mKoerper: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.5 8-4.500M12 12v9"/>',
  mRechner: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8.5 6.500h7"/><path d="M8.5 11.500h.01M12 11.500h.01M15.5 11.500h.01M8.5 14.700h.01M12 14.700h.01M15.5 14.700h.01M8.5 17.900h.01M12 17.900h.01M15.5 17.900h.01" stroke-width="2.4"/>',
  mWinkel: '<path d="M20 19H4L15 5"/><path d="M12 19a8 8 0 0 0-3.1-6.3"/>',
});
const MT_C = { a: '#1F6FD0', b: '#E8890C', c: '#2E9E5B', d: '#D8433B', e: '#8B4FC6', f: '#0E8C96', g: '#C2417B', h: '#7A8B8D' }, MT_COLS = Object.values(MT_C);

/* ---------- Zahlen ---------- */
const mtFmt = (n, d = 2) => { const x = Math.abs(n) < 0.5 * Math.pow(10, -d) ? 0 : n; return x.toLocaleString('de-DE', { maximumFractionDigits: d }).replace(/\./g, '\u202f').replace('-', '−'); };
/* Deutsche Eingabe lesen: 3,5 · −2 · 3/4 · 1 1/2 · 25 %; NaN, wenn es keine Zahl ist. Einheiten dahinter stören nicht */
function mtVal(s) {
  const t = String(s).replace(/[\u202f\u00a0]/g, ' ').replace(/[−–]/g, '-').trim().replace(/\s*(€|°|cm|mm|dm|km|kg|mg|ml|min|m|g|t|l|h|s)?[²³]?$/i, '').trim(), q = t.replace(/%$/, '').trim();
  let m = /^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(q); if (m) return (m[1] ? -1 : 1) * (+m[2] + +m[3] / +m[4]);
  m = /^(-?\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)$/.exec(q); if (m) return parseFloat(m[1].replace(',', '.')) / parseFloat(m[2].replace(',', '.'));
  const u = q.replace(/\s/g, '').replace(',', '.'); return /^-?(\d+\.?\d*|\.\d+)$/.test(u) ? parseFloat(u) : NaN;
}
const mtGcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const mtLcm = (a, b) => (a / mtGcd(a, b)) * b;
/* Dezimalzahl als gekürzter Bruch, wenn der Nenner klein genug ist */
function mtFrac(x, max = 1000) { for (let n = 1; n <= max; n++) { const z = Math.round(x * n); if (Math.abs(x - z / n) < 1e-9) return [z, n]; } return null; }
const mtRnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), mtPick = (l) => l[Math.floor(Math.random() * l.length)];
/* Bruch als Element mit Bruchstrich */
const mtFracEl = (z, n) => h('span', { class: 'mt-fr' }, h('span', String(z).replace('-', '−')), h('span', String(n)));

/* ---------- Zeichenfläche ---------- */
function mtStage(w, hh, cls = '') { return sv('svg', { viewBox: `0 0 ${w} ${hh}`, class: 'mt-svg ' + cls, preserveAspectRatio: 'xMidYMid meet' }); }
const mtT = (x, y, s, o = {}) => sv('text', { x: r1(x), y: r1(y), 'text-anchor': o.a || 'middle', 'font-size': o.s || 22, 'font-weight': o.w || 600, fill: o.f || 'currentColor', class: o.c || '' }, String(s));
const mtP = (d, o = {}) => sv('path', { d, fill: o.f || 'none', stroke: o.s === null ? 'none' : o.s || 'currentColor', 'stroke-width': o.w || 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': o.d || 'none', opacity: o.o == null ? 1 : o.o });
const mtPoly = (pts) => 'M' + pts.map((p) => r1(p[0]) + ' ' + r1(p[1])).join('L') + 'Z';
const mtKnob = (x, y, c, r = 15) => sv('g', { class: 'mt-knob' }, sv('circle', { cx: r1(x), cy: r1(y), r: r + 4, fill: 'rgba(0,0,0,.12)' }), sv('circle', { cx: r1(x), cy: r1(y), r, fill: '#fff', stroke: c, 'stroke-width': 5 }));
function mtArc(cx, cy, r, a0, a1) { const p = (t) => r1(cx + r * Math.cos(t)) + ' ' + r1(cy + r * Math.sin(t)); return `M${p(a0)}A${r} ${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${a1 > a0 ? 1 : 0} ${p(a1)}`; }
const mtSector = (cx, cy, r, a0, a1) => (Math.abs(a1 - a0) >= 2 * Math.PI - 1e-6 ? `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z` : `M${r1(cx)} ${r1(cy)}L` + mtArc(cx, cy, r, a0, a1).slice(1) + 'Z');
function mtPt(svg, e) { const m = svg.getScreenCTM(); if (!m) return [0, 0]; const p = new window.DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [p.x, p.y]; }
/* Ziehen auf der ganzen Fläche: grab(p) liefert, was angefasst wurde (oder null), dann move und up. Mehrere Finger gleichzeitig möglich */
function mtDrag(svg, o) {
  const act = new Map(); svg.style.touchAction = 'none'; penGuard(svg);
  svg.addEventListener('pointerdown', (e) => { if (e.button) return; const p = mtPt(svg, e), g = o.grab(p, e); if (g == null) return; e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); try { svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } act.set(e.pointerId, { g, p0: p, x: e.clientX, y: e.clientY, moved: false }); });
  svg.addEventListener('pointermove', (e) => { const a = act.get(e.pointerId); if (!a) return; if (!a.moved && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 4) return; a.moved = true; if (o.move) o.move(mtPt(svg, e), a.g, a); });
  const up = (e) => { const a = act.get(e.pointerId); if (!a) return; act.delete(e.pointerId); if (o.up) o.up(mtPt(svg, e), a.g, a.moved, e.type === 'pointercancel'); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
}
const mtNear = (p, q, r) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= r;

/* ---------- Bedienelemente ---------- */
const mtEye = (on, fn, title = 'Werte zeigen oder verdecken') => { let v = on; const b = ibtn(v ? 'eye' : 'eyeoff', title, () => { v = !v; b.replaceChildren(icon(v ? 'eye' : 'eyeoff')); fn(v); }); return b; };
/* Zahlenfeld: Bezeichnung, Eingabe, Einheit. set(v) schreibt einen Wert, calc(true) kennzeichnet das berechnete Feld */
function mtField(label, value, on, o = {}) {
  const inp = h('input', { class: 'inp', inputmode: o.text ? 'text' : 'decimal', autocomplete: 'off', value: typeof value === 'number' ? mtFmt(value, o.d == null ? 2 : o.d) : value, 'aria-label': label }), unit = h('span', { class: 'mt-u' }, o.unit || ''), lab = o.tap ? h('button', { type: 'button', class: 'mt-fl', onclick: o.tap }, label) : h('span', { class: 'mt-fl' }, label);
  const el = h('div', { class: 'mt-field' }, lab, h('div', { class: 'mt-fi' }, inp, unit)); let last = inp.value;
  const go = () => { if (inp.value === last) return; const v = o.text ? inp.value.trim() : mtVal(inp.value); if (!o.text && !isFinite(v)) { inp.value = last; return; } last = inp.value; on(v); };
  inp.addEventListener('change', go); inp.addEventListener('focus', () => setTimeout(() => inp.select(), 0)); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
  el.set = (v) => { inp.value = last = typeof v === 'number' ? mtFmt(v, o.d == null ? 2 : o.d) : v; }; el.unit = (u) => { unit.textContent = u; }; el.calc = (c) => { el.classList.toggle('calc', c); inp.readOnly = c; }; el.input = inp; return el;
}
const mtSlider = (label, v, min, max, step, on, fmt = (x) => mtFmt(x)) => { const out = h('output', fmt(v)), i = h('input', { type: 'range', min, max, step, 'aria-label': label }); i.value = v; i.addEventListener('input', () => { out.textContent = fmt(+i.value); on(+i.value); }); const el = h('label', { class: 'mt-slider' }, h('span', label), i, out); el.set = (x) => { i.value = x; out.textContent = fmt(x); }; return el; };
const mtBtn = (label, fn, cls = '') => h('button', { type: 'button', class: 'btn small ' + cls, onclick: fn }, label);

/* ---------- Üben ---------- */
/* make(stufe) liefert eine Aufgabe: { q: Text oder Element, a: Zahl | Text, tol, unit, choices: [..], get(): Antwort von der Fläche, ok(v): eigene Prüfung,
   sol: Lösungstext, show(): Lösung auf der Fläche zeigen }. Gezählt wird der erste Versuch */
function mtQuiz(key, make, o = {}) {
  let lv = Store.get('mathe.stufe.' + key, 1), T = null, done = false, first = true, right = 0, total = 0;
  const q = h('div', { class: 'mq-q' }), ans = h('div', { class: 'mq-a' }), res = h('div', { class: 'mq-r', role: 'status' }), cnt = h('span', { class: 'mq-n' }), sol = ibtn('eye', 'Lösung zeigen', () => finish(false, true)), nx = h('button', { type: 'button', class: 'btn primary', onclick: () => { if (done) next(); else check(); } });
  const el = h('div', { class: 'mq' }, o.levels === 1 ? null : seg([['1', 'Leicht'], ['2', 'Mittel'], ['3', 'Schwer']], String(lv), (v) => { lv = +v; Store.set('mathe.stufe.' + key, lv); next(); }), h('div', { class: 'mq-m' }, q, ans, res), cnt, sol, nx);
  let inp = null;
  function next() {
    T = make(lv); done = false; first = true; el.dataset.s = ''; q.replaceChildren(...[].concat(T.q)); res.replaceChildren(); inp = null; sol.disabled = false;
    if (T.choices) ans.replaceChildren(h('div', { class: 'mq-c' }, T.choices.map((c) => h('button', { type: 'button', class: 'btn small', onclick: () => { if (!done) judge(T.ok ? T.ok(c) : c === T.a); } }, c)))); else if (T.get) ans.replaceChildren();
    else { inp = h('input', { class: 'inp', inputmode: T.text ? 'text' : 'decimal', autocomplete: 'off', 'aria-label': 'Antwort', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); if (done) next(); else check(); } } }); ans.replaceChildren(inp, h('span', { class: 'mt-u' }, T.unit || '')); }
    nx.textContent = 'Prüfen'; nx.hidden = !!T.choices; if (o.onnew) o.onnew(T);
  }
  function check() {
    if (T.get) { const v = T.get(); if (v == null) return; judge(T.ok ? T.ok(v) : v === T.a); return; }
    if (!inp.value.trim()) { inp.focus(); return; } const v = T.text ? inp.value.trim() : mtVal(inp.value); if (!T.text && !isFinite(v)) { res.textContent = 'Bitte eine Zahl eingeben.'; return; }
    judge(T.ok ? T.ok(v, inp.value) : Math.abs(v - T.a) <= (T.tol == null ? Math.max(0.005, Math.abs(T.a) * 1e-6) : T.tol) + 1e-9);
  }
  function judge(good) {
    if (first) { total++; if (good) right++; first = false; cnt.textContent = right + ' von ' + total; }
    if (good) { finish(true); return; }
    el.dataset.s = 'bad'; res.replaceChildren(icon('x', 20), 'Noch nicht'); if (!reduceMotion()) ans.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 220); if (inp) inp.select();
  }
  function finish(good, gave) {
    if (done) return; done = true; if (gave && first) { total++; first = false; cnt.textContent = right + ' von ' + total; }
    el.dataset.s = good ? 'ok' : 'sol'; const s = typeof T.sol === 'function' ? T.sol() : T.sol || (T.a == null ? '' : typeof T.a === 'number' ? mtFmt(T.a, 4) + (T.unit ? ' ' + T.unit : '') : T.a);
    res.replaceChildren(good ? icon('check', 20) : '', ...(good ? ['Richtig' + (T.sol ? ', ' : '')] : ['Lösung: ']), ...(good && !T.sol ? [] : [].concat(s))); if (T.show) T.show(good); else if (o.show) o.show(T, good); nx.hidden = false; nx.textContent = 'Weiter'; sol.disabled = true; if (inp) inp.blur();
  }
  el.next = next; el.task = () => T; el.isDone = () => done; next(); return el;
}

const MATHE = {
  list: [], cur: null, fit: null, root: null, off: null,
  /* Reihenfolge der Kacheln */
  ORDER: ['prozent', 'waage', 'diagramm', 'zufall', 'geobrett', 'gerade', 'bruch', 'einheit', 'koerper', 'rechner', 'winkel'],
  add(t) { this.list.push(t); this.list.sort((a, b) => this.ORDER.indexOf(a.id) - this.ORDER.indexOf(b.id)); },
  open(id) {
    const t = this.list.find((x) => x.id === id), R = this.root; if (this.off) { this.off(); this.off = null; } this.cur = t ? id : null; this.fit = null; this.key = null;
    if (!t) { R.replaceChildren(h('div', { class: 'mt-home' }, h('div', { class: 'mt-tiles' }, this.list.map((x) => h('button', { type: 'button', class: 'mt-tile', onclick: () => this.open(x.id) }, icon(x.icon, 40), h('b', x.name)))))); return; }
    const bar = h('div', { class: 'mt-ctl' }), box = h('div', { class: 'mt-box mt-' + id });
    R.replaceChildren(h('div', { class: 'mt-bar' }, h('button', { type: 'button', class: 'btn small mt-back', onclick: () => this.open(null) }, icon('left', 18), 'Mathe'), h('b', { class: 'mt-title' }, t.name), bar), box);
    this.fit = t.make(box, bar) || null;
  },
};
/* Werkzeug mit mehreren Ansichten: Umschalter in der Leiste, jede Ansicht baut box und eigene Bedienelemente neu */
function mtViews(key, views, box, bar) {
  const own = h('div', { class: 'mt-own' }); let cur = Store.get('mathe.view.' + key, views[0][0]); if (!views.some((v) => v[0] === cur)) cur = views[0][0];
  const go = (v) => { cur = v; Store.set('mathe.view.' + key, v); if (MATHE.off) { MATHE.off(); MATHE.off = null; } MATHE.key = null; own.replaceChildren(); box.replaceChildren(); box.dataset.v = v; MATHE.fit = views.find((x) => x[0] === v)[2](box, own) || null; };
  bar.append(own, seg(views.map((v) => [v[0], v[1]]), cur, go)); go(cur); return MATHE.fit;
}
registerTool({
  id: 'mathe', name: 'Mathe', icon: 'mathe', group: 'tafel',
  create(root) {
    root.classList.add('mt-tool'); MATHE.root = root; MATHE.open(null);
    new ResizeObserver(() => { if (MATHE.fit) MATHE.fit(); }).observe(root);
    document.addEventListener('keydown', (e) => { if (MATHE.key && Shell.isActive(this) && !typingTarget(e) && !document.querySelector('.modal')) MATHE.key(e); });
  },
});
