/* ---------- Mathe: Werkzeuge zum Anfassen ---------- */
/* Jedes Werkzeug steht in MATHE.list: { id, name, icon, make(box, bar) }. make baut den Inhalt in box und die Bedienelemente in bar
   und gibt bei Bedarf fit() zurück; fit läuft bei jeder Größenänderung. Gemeinsame Bausteine: mtStage (Zeichenfläche), mtDrag (Ziehen),
   mtField (Zahlenfeld), mtQuiz (Üben mit Prüfen, Lösung und Zähler) */
Object.assign(ICONS, {
  mathe: '<path d="M4 7.5h7M7.5 4v7M14 7.5h6M4.8 14.8l5 5M9.8 14.8l-5 5M14 17.3h6"/><path d="M17 14.3h.01M17 20.3h.01" stroke-width="2.4"/>',
  aufTafel: '<rect x="3" y="4" width="18" height="12.500" rx="2"/><path d="M12 13.500V7.500M9.300 10l2.700-2.700 2.700 2.700M8 20.500l2-4M16 20.500l-2-4"/>',
  eyeoff: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/><path d="M4 20 20 4"/>',
  mProzent: '<circle cx="7.5" cy="7.5" r="3"/><circle cx="16.5" cy="16.5" r="3"/><path d="M18.5 5.5l-13 13"/>',
  mWaage: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 6.5h5zM19 7l-2.5 6.5h5z"/>',
  mDiag: '<path d="M4 4v16h16"/><path d="M8.5 16v-5M12.5 16V7M16.5 16v-7" stroke-width="2.8"/>',
  mZufall: '<circle cx="6" cy="12" r="1.8"/><circle cx="18" cy="6" r="1.8"/><circle cx="18" cy="18" r="1.8"/><path d="M7.7 11.2l8.6-4.4M7.7 12.8l8.6 4.4"/>',
  mGeo: '<path d="M4.5 17.5 9 6h10.500L15 17.500z"/><path d="M4.5 17.500h.01M9 6h.01M19.5 6h.01M15 17.500h.01" stroke-width="3.6"/>',
  mBruch: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12V3.500M12 12l7.4 4.200M12 12l-7.4 4.2"/><path d="M12 12V3.500a8.5 8.5 0 0 1 7.4 12.700z" fill="currentColor" stroke="none" opacity=".35"/>',
  mEinheit: '<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M6.3 8v3M10.1 8v4.500M13.9 8v3M17.7 8v4.5"/>',
  mKoerper: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.5 8-4.500M12 12v9"/>',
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
const mtP = (d, o = {}) => sv('path', { d, class: o.c || '', fill: o.f || 'none', stroke: o.s === null ? 'none' : o.s || 'currentColor', 'stroke-width': o.w || 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': o.d || 'none', opacity: o.o == null ? 1 : o.o });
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
  /* Zwei Finger übernehmen (mtZoom): Angefasstes ablegen. Wer up ohne Angaben nutzt, räumt dort nur auf */
  svg._los = () => { const L = [...act.values()]; act.clear(); L.forEach((a) => { if (o.up && (a.moved || !o.up.length)) o.up(a.p0, a.g, a.moved, true); }); };
}
/* Vergrößern der Fläche: Knöpfe unten rechts, zwei Finger, Trackpad; ziehen auf freier Fläche verschiebt. ziel() nennt den Punkt, auf den die Knöpfe zielen.
   Nach mtDrag aufrufen: Was dort angefasst wurde, verschiebt nicht die Fläche. o.min: kleinste Stufe, o.greif: zwei Finger vergrößern immer, auch über Angefasstem, o.still: Knöpfe erst zeigen, wenn vergrößert ist */
function mtZoom(svg, ziel, o = {}) {
  const [, , W, H] = svg.getAttribute('viewBox').split(' ').map(Number), F = new Map(), lab = h('button', { type: 'button', class: 'mt-zl', 'aria-label': 'Ganze Fläche zeigen', onclick: () => pill.zurueck() }, '100 %'); let k = 1, x = 0, y = 0, two = null, raf = 0, pill = null; const MIN = o.min || 1, G = new Map();
  const zeig = () => { if (o.still && pill) pill.classList.toggle('leer', k === 1); svg.setAttribute('viewBox', `${r1(x)} ${r1(y)} ${r1(W / k)} ${r1(H / k)}`); lab.textContent = Math.round(k * 100) + ' %'; svg.style.setProperty('--z', k); };
  const an = () => { if (k > 1.001) { const u = MIN < 1 ? 0.5 : 0.1; x = clamp(x, -W * u, W * (1 + u) - W / k); y = clamp(y, -H * u, H * (1 + u) - H / k); } else if (k > 0.985 && MIN === 1) { k = 1; x = y = 0; } else { const w = W / MIN - W, hh = H / MIN - H; x = clamp(x, -w, W + w - W / k); y = clamp(y, -hh, H + hh - H / k); } zeig(); };
  /* Punkt p bleibt beim Vergrößern an seiner Stelle */
  const um = (p, q) => { cancelAnimationFrame(raf); q = clamp(q, MIN, 6); x = p[0] - ((p[0] - x) * k) / q; y = p[1] - ((p[1] - y) * k) / q; k = q; an(); };
  const set = (q, p) => { cancelAnimationFrame(raf); q = clamp(q, MIN, 6); const m = p || (ziel && ziel()) || [x + W / k / 2, y + H / k / 2]; k = q; x = m[0] - W / k / 2; y = m[1] - H / k / 2; an(); };
  /* Sanft zu Stufe q mit Mitte m */
  const hin = (q, m) => { cancelAnimationFrame(raf); q = clamp(q, MIN, 6); const k0 = k, m0 = [x + W / k / 2, y + H / k / 2], t0 = performance.now(), f = (t) => { const s = reduceMotion() ? 1 : clamp((t - t0) / 260, 0, 1), e = 1 - (1 - s) ** 3; k = k0 * (q / k0) ** e; x = m0[0] + (m[0] - m0[0]) * e - W / k / 2; y = m0[1] + (m[1] - m0[1]) * e - H / k / 2; an(); if (s < 1) raf = requestAnimationFrame(f); }; f(t0); };
  if (o.greif) {
    svg.addEventListener('pointerdown', (e) => { if (e.button) return; G.set(e.pointerId, [e.clientX, e.clientY]); if (G.size !== 2) return; e.stopImmediatePropagation(); e.preventDefault(); if (svg._los) svg._los(); F.clear(); G.forEach((v, i) => { F.set(i, v); try { svg.setPointerCapture(i); } catch (err) { /* egal */ } }); const [a, b] = [...F.values()]; two = Math.hypot(a[0] - b[0], a[1] - b[1]); }, true);
    svg.addEventListener('pointermove', (e) => { if (G.has(e.pointerId)) G.set(e.pointerId, [e.clientX, e.clientY]); }, true); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => svg.addEventListener(n, (e) => G.delete(e.pointerId), true));
  }
  svg.addEventListener('pointerdown', (e) => { if (e.defaultPrevented || e.button) return; cancelAnimationFrame(raf); F.set(e.pointerId, [e.clientX, e.clientY]); try { svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } if (F.size === 2) { const [a, b] = [...F.values()]; two = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  svg.addEventListener('pointermove', (e) => { const a = F.get(e.pointerId); if (!a) return; const m = svg.getScreenCTM(); if (!m) return; if (F.size === 2) { F.set(e.pointerId, [e.clientX, e.clientY]); const [u, v] = [...F.values()], d = Math.hypot(u[0] - v[0], u[1] - v[1]); um(mtPt(svg, { clientX: (u[0] + v[0]) / 2, clientY: (u[1] + v[1]) / 2 }), (k * d) / (two || d)); two = d; return; } if (k !== 1) { x -= (e.clientX - a[0]) / m.a; y -= (e.clientY - a[1]) / m.d; an(); } F.set(e.pointerId, [e.clientX, e.clientY]); });
  const weg = (e) => { F.delete(e.pointerId); two = null; }; svg.addEventListener('pointerup', weg); svg.addEventListener('pointercancel', weg);
  svg.addEventListener('wheel', (e) => { if (k === 1 && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); if (e.ctrlKey || e.metaKey) um(mtPt(svg, e), k * Math.exp(-e.deltaY * 0.01)); else { const m = svg.getScreenCTM(); x += e.deltaX / m.a; y += e.deltaY / m.d; an(); } }, { passive: false });
  /* Alles zeigen: verkleinert und verschiebt nur, wenn ein Punkt aus P sonst außerhalb läge */
  const passe = (P, r = 60) => { const X = P.map((p) => p[0]), Y = P.map((p) => p[1]), a = [Math.min(...X) - r, Math.min(...Y) - r, Math.max(...X) + r, Math.max(...Y) + r]; if (a[0] >= x && a[1] >= y && a[2] <= x + W / k && a[3] <= y + H / k) return; const q = Math.min(1, W / (a[2] - a[0]), H / (a[3] - a[1])); hin(q, a[0] >= 0 && a[1] >= 0 && a[2] <= W && a[3] <= H ? [W / 2, H / 2] : [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2]); };
  pill = h('div', { class: 'mt-zoom' + (o.still ? ' leer' : '') }, ibtn('zoomout', 'Kleiner', () => set(k / 1.5)), lab, ibtn('zoomin', 'Größer', () => set(k * 1.5))); pill.zurueck = () => { cancelAnimationFrame(raf); k = 1; x = y = 0; zeig(); }; pill.stufe = () => k; pill.set = set; pill.hin = hin; pill.passe = passe; return pill;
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
  el.set = (v) => { inp.value = last = typeof v === 'number' ? mtFmt(v, o.d == null ? 2 : o.d) : v; }; el.unit = (u) => { unit.textContent = u; }; el.calc = (c) => { el.classList.toggle('calc', c); inp.readOnly = c; }; el.name = (t) => { lab.textContent = t; inp.setAttribute('aria-label', t); }; el.input = inp; return el;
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
    const zo = el.parentElement && el.parentElement.querySelectorAll('.mt-svg'); if (zo) zo.forEach((s) => { if (s._zoom) s._zoom.zurueck(); });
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

/* Abstand zweier Wörter in Tippfehlern (vertauschte Nachbarn zählen einmal) */
function mtLev(a, b) { const D = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 0; j <= b.length; j++) D[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1); } return D[a.length][b.length]; }

const MATHE = {
  list: [], cur: null, fit: null, root: null, off: null, frage: '', ziel: null,
  /* Bereiche der Startseite; die Reihenfolge in der Liste ist die Reihenfolge der Kacheln */
  GRUPPEN: [['Üben und Testen', 'd', ['kopf', 'blatt', 'mitr']], ['Zahlen und Größen', 'a', ['bruch', 'prozent', 'dreisatz', 'rational', 'wurzel', 'einheit']], ['Terme und Gleichungen', 'e', ['term', 'waage', 'lgs']], ['Funktionen', 'g', ['funktion', 'wachstum', 'trigo']], ['Figuren und Körper', 'c', ['winkel', 'geobrett', 'dreieck', 'pythagoras', 'strahlen', 'kreis', 'koerper']], ['Daten und Zufall', 'b', ['diagramm', 'zufall']]],
  /* Klassenstufen, in denen ein Werkzeug vorkommt */
  KLASSEN: { bruch: [5, 8], prozent: [7, 9], dreisatz: [7, 9], rational: [6, 8], wurzel: [9, 10], einheit: [5, 7], term: [7, 10], waage: [7, 9], lgs: [8, 10], funktion: [8, 10], wachstum: [9, 10], trigo: [10, 10], winkel: [5, 7], geobrett: [5, 8], dreieck: [7, 8], pythagoras: [9, 10], strahlen: [9, 10], kreis: [8, 10], koerper: [5, 10], diagramm: [5, 10], zufall: [6, 10] },
  passt(t, k) { const g = this.KLASSEN[t.id]; return !k || !g || (k >= g[0] && k <= g[1]); },
  /* Suchwörter: Werkzeug, Ansicht, Bezeichnung, weitere Wörter */
  SUCHE: [],
  such(id, ...L) { L.forEach(([v, name, w]) => this.SUCHE.push({ id, v, name, w: (name + ' ' + (w || '')).split(/[\s,]+/).map(fold).filter(Boolean) })); },
  add(t) { const O = this.GRUPPEN.flatMap((g) => g[2]); this.list.push(t); this.list.sort((a, b) => O.indexOf(a.id) - O.indexOf(b.id)); },
  /* Findet auch Wortteile, Tippfehler und verwandte Wörter. Ergebnis: [Werkzeug, passende Ansichten] nach Treffergüte */
  finde(text) {
    const Q = fold(text).split(/[\s,]+/).filter(Boolean), M = new Map(); if (!Q.length) return [];
    const nah = (q, w) => { if (w === q) return 0; if (w.startsWith(q)) return 1; if (q.length > 2 && w.includes(q)) return 2; if (w.length > 3 && q.includes(w)) return 2.5; const max = q.length > 7 ? 2 : q.length > 3 ? 1 : 0; if (!max) return 9; const d = Math.min(mtLev(q, w), w.length > q.length ? mtLev(q, w.slice(0, q.length)) : 9, w.length > q.length ? mtLev(q, w.slice(0, q.length + 1)) : 9); return d <= max ? 3 + d : 9; };
    /* Tippfehler zählen nur, wenn ein Wort nirgends richtig vorkommt */
    const W = this.SUCHE.map((s) => Q.map((q) => Math.min(...s.w.map((w) => nah(q, w))))), da = Q.map((_, i) => W.some((g) => g[i] < 3));
    this.SUCHE.forEach((s, j) => { const g = W[j].map((x, i) => (da[i] && x >= 3 ? 9 : x)), n = g.filter((x) => x < 9).length; if (!n || !this.list.some((t) => t.id === s.id)) return; const p = g.reduce((a, b) => a + b, 0) / Q.length; const e = M.get(s.id) || { p: 99, L: [] }; e.p = Math.min(e.p, p + (s.v ? 0.3 : 0)); if (s.v) e.L.push([p, s]); M.set(s.id, e); });
    return [...M].sort((a, b) => a[1].p - b[1].p).map(([id, e]) => [this.list.find((t) => t.id === id), e.L.sort((a, b) => a[0] - b[0]).map((q) => q[1])]);
  },
  farbe(id) { const g = this.GRUPPEN.find((q) => q[2].includes(id)); return MT_C[g ? g[1] : 'h']; },
  kachel(t, neu) {
    const lieb = () => Store.get('mathe.lieb', []), on = lieb().includes(t.id), b = h('button', { type: 'button', class: 'mt-tile', style: `--c:${this.farbe(t.id)}`, onclick: () => this.open(t.id) }, h('span', { class: 'mt-ti' }, icon(t.icon, 26)), h('b', t.kurz || t.name));
    return neu ? h('div', { class: 'mt-tw' }, b, h('button', { type: 'button', class: 'mt-stern' + (on ? ' on' : ''), 'aria-pressed': String(on), 'aria-label': on ? t.name + ' aus den Lieblingen nehmen' : t.name + ' zu den Lieblingen', onclick: () => { const L = lieb(); Store.set('mathe.lieb', on ? L.filter((x) => x !== t.id) : L.concat(t.id)); neu(); } }, icon(on ? 'stern' : 'star2', 19))) : b;
  },
  start() {
    const inp = h('input', { class: 'inp', type: 'search', placeholder: 'Suchen', 'aria-label': 'Mathe durchsuchen', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }), out = h('div', { class: 'mt-out' });
    const draw = () => {
      const T = inp.value.trim(), R = this.finde(T); this.frage = T;
      kls.style.display = T ? 'none' : '';
      if (!T) { const kl = Store.get('mathe.kl', 0), lb = Store.get('mathe.lieb', []).map((id) => this.list.find((t) => t.id === id)).filter(Boolean); out.replaceChildren(...[['Lieblinge', lb]].concat(this.GRUPPEN.map(([n, , L]) => [n, this.list.filter((t) => L.includes(t.id) && this.passt(t, kl))])).filter((g) => g[1].length).map(([n, L]) => h('section', { class: 'mt-gr' }, h('h2', n), h('div', { class: 'mt-tiles' }, L.map((t) => this.kachel(t, draw)))))); return; }
      out.replaceChildren(...(R.length ? R.map(([t, L]) => h('section', { class: 'mt-tr' }, this.kachel(t), L.length ? h('div', { class: 'mt-tv' }, L.slice(0, 6).map((s) => h('button', { type: 'button', class: 'btn small', onclick: () => { Store.set('mathe.view.' + s.id, s.v.split(':')[0]); this.ziel = s.v.split(':')[1] || null; this.open(s.id); } }, s.name))) : null)) : [h('p', { class: 'mt-leer' }, 'Nichts gefunden')]));
    };
    const kls = h('div', { class: 'mt-kls' }, seg([['0', 'Alle']].concat([5, 6, 7, 8, 9, 10].map((k) => [String(k), String(k)])), String(Store.get('mathe.kl', 0)), (v) => { Store.set('mathe.kl', +v); draw(); }));
    inp.value = this.frage || ''; inp.addEventListener('input', draw); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = out.querySelector('.mt-tv .btn, .mt-tile'); if (b && inp.value.trim()) b.click(); } if (e.key === 'Escape' && inp.value) { e.stopPropagation(); inp.value = ''; draw(); } });
    draw(); return h('div', { class: 'mt-home' }, h('div', { class: 'mt-hin' }, h('label', { class: 'mt-such' }, icon('search', 20), inp), kls, out));
  },
  /* ansicht: gewünschte Ansicht beim Kopfrechentest */
  open(id, ansicht) {
    this.ansicht = ansicht || null;
    const t = this.list.find((x) => x.id === id), R = this.root; if (this.off) { this.off(); this.off = null; } this.cur = t ? id : null; this.fit = null; this.key = null;
    if (!t) { R.replaceChildren(this.start()); return; }
    const bar = h('div', { class: 'mt-ctl' }), box = h('div', { class: 'mt-box mt-' + id }), taf = ibtn('aufTafel', 'Auf die Tafel legen', () => mtAufTafel(box), 'mt-taf');
    R.replaceChildren(h('div', { class: 'mt-bar' }, h('button', { type: 'button', class: 'btn small mt-back', onclick: () => this.open(null) }, icon('left', 18), 'Mathe'), h('b', { class: 'mt-title' }, t.name), t.ohneTafel ? null : taf, bar), box);
    this.fit = t.make(box, bar) || null; const zeig = () => { taf.style.visibility = box.querySelector('.mt-svg') ? '' : 'hidden'; }; new MutationObserver(zeig).observe(box, { childList: true, subtree: true }); zeig();
  },
};
/* Zeichenfläche als Bild (canvas), ohne Griffe zum Ziehen; bg: Hintergrundfarbe, q0: höchste Vergrößerung */
async function mtBild(svg, bg, q0 = 2.4) {
  const c = svg.cloneNode(true), A = [svg, ...svg.querySelectorAll('*')], B = [c, ...c.querySelectorAll('*')], P = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'font-family', 'font-style', 'text-anchor', 'paint-order', 'color', 'display', 'visibility'];
  A.forEach((e, i) => { const s = getComputedStyle(e); B[i].setAttribute('style', P.map((p) => p + ':' + s.getPropertyValue(p)).join(';').replace(/"/g, "'") + (s.transform !== 'none' && e.style.transform ? ';transform:' + s.transform + ';transform-origin:' + s.transformOrigin : '')); });
  c.querySelectorAll('.mt-knob').forEach((e) => e.remove());
  const K = [...svg.querySelectorAll('.mt-knob')]; K.forEach((e) => { e.style.display = 'none'; }); const bb = svg.getBBox(), v = svg.viewBox.baseVal, x0 = Math.max(bb.x, v.x), y0 = Math.max(bb.y, v.y), b = { x: x0, y: y0, width: Math.min(bb.x + bb.width, v.x + v.width) - x0, height: Math.min(bb.y + bb.height, v.y + v.height) - y0 }; K.forEach((e) => { e.style.display = ''; });
  const m = 14, w = b.width + 2 * m, hh = b.height + 2 * m, q = Math.min(q0, 2000 / Math.max(w, hh)), cv = h('canvas', { width: Math.round(w * q), height: Math.round(hh * q) }), x = cv.getContext('2d');
  c.setAttribute('viewBox', `${b.x - m} ${b.y - m} ${w} ${hh}`); c.setAttribute('width', cv.width); c.setAttribute('height', cv.height); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const im = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)));
  x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height); return cv;
}
/* Die größte Figur auf die Tafel legen */
async function mtAufTafel(box) {
  const g = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height; }, svg = [...box.querySelectorAll('.mt-svg')].sort((a, b) => g(b) - g(a))[0], bg = getComputedStyle(box).backgroundColor; if (!svg) return;
  try { const f = await canvasBlob(await mtBild(svg, /rgba\(.*, 0\)|transparent/.test(bg) ? getComputedStyle(document.body).backgroundColor : bg), 'image/png'); Shell.show('tafel'); await toolById.tafel.board.insertImages([f]); } catch (e) { console.error(e); toast('Die Figur ließ sich nicht übernehmen.'); }
}
/* Jede Zeichenfläche lässt sich mit zwei Fingern vergrößern. Bei Zeichnungen und Koordinatensystemen stehen die Knöpfe immer da, sonst nur solange vergrößert ist.
   svg._fest: ohne Vergrößern, svg._min: kleinste Stufe, svg._bereit(zoom): sobald die Fläche steht */
const ZOOM_IMMER = ['strahlen', 'pythagoras', 'dreieck', 'kreis', 'trigo', 'funktion', 'wachstum', 'lgs', 'geobrett', 'koerper', 'winkel'];
function mtZoomAn(box, immer) {
  box.querySelectorAll('.mt-stage').forEach((s) => { const svg = [...s.children].find((e) => e.classList.contains('mt-svg')); if (!svg || svg._fest || s.querySelector('.mt-zoom')) return; svg._zoom = mtZoom(svg, null, { min: svg._min || 1, greif: true, still: !immer }); s.append(svg._zoom); if (svg._bereit) svg._bereit(svg._zoom); });
}
/* Werkzeug mit mehreren Ansichten: Umschalter in der Leiste, jede Ansicht baut box und eigene Bedienelemente neu.
   X trägt off (Aufräumen), key (Tastatur) und fit (Größenänderung) der offenen Ansicht: MATHE oder ein Fachwerkzeug (70) */
function mtViews(key, views, box, bar, X = MATHE) {
  const own = h('div', { class: 'mt-own' }); let cur = Store.get('mathe.view.' + key, views[0][0]); if (!views.some((v) => v[0] === cur)) cur = views[0][0];
  const go = (v) => { cur = v; Store.set('mathe.view.' + key, v); if (X.off) { X.off(); X.off = null; } X.key = null; own.replaceChildren(); box.replaceChildren(); box.dataset.v = v; X.fit = views.find((x) => x[0] === v)[2](box, own, X) || null; mtZoomAn(box, ZOOM_IMMER.includes(key)); };
  bar.append(own, ...(views.length > 1 ? [seg(views.map((v) => [v[0], v[1]]), cur, go)] : [])); go(cur); return X.fit;
}
registerTool({
  id: 'mathe', name: 'Mathe', icon: 'mathe', group: 'tafel',
  create(root) {
    root.classList.add('mt-tool'); MATHE.root = root; MATHE.open(null);
    new ResizeObserver(() => { if (MATHE.fit) MATHE.fit(); }).observe(root);
    document.addEventListener('keydown', (e) => { if (MATHE.key && Shell.isActive(this) && !typingTarget(e) && !document.querySelector('.modal')) MATHE.key(e); });
  },
});
