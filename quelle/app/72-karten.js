/* ---------- Stumme Karten: zeigen, Namen zuordnen, üben (Erdkunde) ---------- */
Object.assign(ICONS, { karte: '<path d="M3.500 6.500 9 4l6 2.500L20.500 4v13.500L15 20l-6-2.500L3.500 20z"/><path d="M9 4v13.500M15 6.500V20"/>' });
const KA_F = ['#A9CBEF', '#F5CF8E', '#B2DCB6', '#F2B3AC', '#D3BCE9', '#AFDCDD'], KA_WELT = { EU: 0, AS: 1, AF: 2, NA: 3, SA: 4, OZ: 5, AN: 6 };
const KA_WAS = { land: 'Länder', haupt: 'Hauptstädte', stadt: 'Städte', fluss: 'Flüsse', alle: 'Kontinente und Ozeane' };
const kaWas = (id) => (id === 'welt' ? ['alle'] : id === 'de' ? ['land', 'haupt', 'stadt', 'fluss'] : ['land', 'haupt']);
const kaName = (id, w) => (id === 'de' && w === 'land' ? 'Bundesländer' : id === 'de' && w === 'haupt' ? 'Landeshauptstädte' : KA_WAS[w]);
const kaStand = () => { const s = Object.assign({ id: 'de', was: 'land' }, Store.get('erd.karte', {})); if (!GEO[s.id]) s.id = 'de'; if (!kaWas(s.id).includes(s.was)) s.was = kaWas(s.id)[0]; return s; };
/* Langen Namen in zwei Zeilen teilen, möglichst in der Mitte */
function kaZeilen(n) { if (n.length < 14) return [n]; let b = -1; for (let i = 3; i < n.length - 2; i++) if ((n[i] === ' ' || n[i] === '-') && (b < 0 || Math.abs(i - n.length / 2) < Math.abs(b - n.length / 2))) b = i; return b < 0 ? [n] : [n.slice(0, b + (n[b] === '-' ? 1 : 0)), n.slice(b + 1)]; }

/* Karte mit ihren Zielen. items: { id, name, dazu, x, y, gr (Platz), el, pts } */
function kaKarte(id, was) {
  const G = GEO[id], W = G.w, H = G.h, cid = 'ka' + uid(), svg = mtStage(W, H, 'ka-svg'), gz = sv('g'), gm = sv('g'), gl = sv('g', { class: 'ka-lab' }), clip = sv('g', { 'clip-path': `url(#${cid})` }), I = [], zeigFl = was === 'land' || was === 'alle';
  svg.append(sv('defs', sv('clipPath', { id: cid }, G.rand ? sv('path', { d: G.rand }) : sv('rect', { x: 0, y: 0, width: W, height: H, rx: 18 }))), clip, gm, gl);
  clip.append(G.rand ? sv('path', { d: G.rand, class: 'ka-meer' }) : sv('rect', { x: -9, y: -9, width: W + 18, height: H + 18, class: 'ka-meer' }), sv('path', { d: G.l || 'M0 0', class: 'ka-rest' }), gz);
  G.r.forEach((r, i) => {
    const f = id === 'welt' ? [...KA_F, '#D9DEE3'][KA_WELT[r[0]]] : KA_F[G.c[i]], el = sv('path', { d: r[2] || 'M0 0', class: 'ka-g' + (zeigFl ? '' : ' matt') + (id === 'welt' ? ' glatt' : ''), style: `--f:${f}`, 'data-r': r[0], 'fill-rule': 'evenodd' }); gz.append(el);
    if (zeigFl) { const it = { id: r[0], name: r[1], dazu: r[6] ? 'Hauptstadt ' + r[6] : '', x: r[3], y: r[4], gr: r[5], el, art: 'r' }; if (r[5] < 7) { it.mk = sv('circle', { cx: r[3], cy: r[4], class: 'ka-mk', style: `--f:${f}` }); gm.append(it.mk); } I.push(it); }
    if (was === 'haupt' && r[6]) I.push({ id: r[0], name: r[6], land: r[1], dazu: r[1], x: r[7], y: r[8], gr: r[5], art: 'p' });
  });
  if (was === 'alle') { const O = new Map(); G.o.forEach(([n, x, y, q]) => { const e = sv('ellipse', { cx: x, cy: y, rx: q * 1.15, ry: q * 0.72, class: 'ka-oz' }); clip.insertBefore(e, gz); if (O.has(n)) { O.get(n).mehr.push([x, y, q]); O.get(n).els.push(e); } else { const it = { id: 'o' + O.size, name: n, x, y, gr: q, art: 'o', mehr: [[x, y, q]], els: [e], see: true }; O.set(n, it); I.push(it); } }); }
  if (was === 'stadt') { [...G.s, ...G.r.filter((r) => /Hamburg|Berlin|München|Stuttgart|Hannover|Bremen|Dresden/.test(r[6])).map((r) => [r[6], r[7], r[8]])].forEach(([n, x, y], i) => I.push({ id: 's' + i, name: n, x, y, gr: 30, art: 'p' })); }
  if (was === 'fluss') G.f.forEach(([n, d], i) => { const el = sv('path', { d, class: 'ka-fl' }); gz.append(el); const L = el.getTotalLength ? 0 : 0; I.push({ id: 'f' + i, name: n, x: L, y: 0, gr: 40, art: 'f', el }); });
  if (id === 'de') (G.b || []).forEach(([n, x, y]) => gm.append(sv('text', { x, y, class: 'ka-nb', 'text-anchor': 'middle', 'font-size': 17 }, n)));
  I.filter((i) => i.art === 'p').forEach((i) => { i.mk = sv('circle', { cx: i.x, cy: i.y, class: 'ka-pt' }); gm.append(i.mk); });
  const K = { svg, G, items: I, von: new Map(I.map((i) => [i.id, i])), an: new Set(), alle: false, stumm: false };
  const scale = () => { const m = svg.getScreenCTM(); return m ? m.a : 1; };
  /* Punkte eines Flusses erst bei Bedarf abtasten */
  const fl = (it) => { if (!it.pts) { const n = it.el.getTotalLength(), m = Math.max(2, Math.round(n / 9)); it.pts = Array.from({ length: m + 1 }, (_, k) => { const p = it.el.getPointAtLength((n * k) / m); return [p.x, p.y]; }); const q = it.pts[Math.round(m * 0.5)]; it.x = q[0]; it.y = q[1]; } return it.pts; };
  K.treffer = (cx, cy) => {
    const p = mtPt(svg, { clientX: cx, clientY: cy }), s = scale(); let best = null, bd = 1e9; const nimm = (it, d, max) => { if (d < bd && d <= max) { bd = d; best = it; } };
    I.forEach((it) => { if (it.art === 'p') nimm(it, Math.hypot(p[0] - it.x, p[1] - it.y) * s, 34); else if (it.art === 'f') fl(it).forEach((q) => nimm(it, Math.hypot(p[0] - q[0], p[1] - q[1]) * s, 28)); else if (it.art === 'r' && it.gr * s < 13) nimm(it, Math.hypot(p[0] - it.x, p[1] - it.y) * s, 19); });
    if (best) return best;
    const e = zeigFl && document.elementsFromPoint(cx, cy).find((x) => x.dataset && x.dataset.r && svg.contains(x)); if (e) return K.von.get(e.dataset.r) || null;
    if (was === 'alle' && p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H) I.filter((i) => i.see).forEach((it) => it.mehr.forEach(([x, y, q]) => nimm(it, Math.hypot(p[0] - x, (p[1] - y) * 1.35) / q, 2.2)));
    return best;
  };
  K.klasse = (it, c, on) => { [it.el, it.mk, ...(it.els || [])].forEach((e) => e && e.classList.toggle(c, on)); if (on && it.el && it.art === 'r') it.el.parentNode.append(it.el); };
  K.leer = (...C) => I.forEach((it) => C.forEach((c) => K.klasse(it, c, false)));
  /* Beschriftung in fester Bildschirmgröße: Was sich überdecken würde, erscheint erst beim Vergrößern */
  K.schrift = () => {
    const s = scale(), px = clamp(svg.clientHeight / 44, 13, 21) * (id === 'de' && was === 'land' ? 1.15 : 1), fs = px / s, B = []; gl.replaceChildren(); gm.querySelectorAll('.ka-nb').forEach((t) => t.setAttribute('font-size', r1(px * 0.8 / s)));
    I.forEach((it) => { if (it.mk) it.mk.setAttribute('r', r1((it.art === 'p' ? 6.5 : 8) / s)); });
    const frei = (b) => !B.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    const L = I.filter((it) => K.an.has(it.id) || K.alle).sort((a, b) => (K.an.has(b.id) ? 1e5 : 0) + b.gr - (K.an.has(a.id) ? 1e5 : 0) - a.gr);
    if (was !== 'land' && was !== 'alle') I.filter((i) => i.art === 'p').forEach((i) => B.push([i.x - 5 / s, i.y - 5 / s, i.x + 5 / s, i.y + 5 / s]));
    L.forEach((it) => {
      if (it.art === 'f') fl(it); const Z = it.art === 'p' ? [it.name] : kaZeilen(it.name), w = Math.max(...Z.map((z) => z.length)) * fs * 0.56, hh = Z.length * fs * 1.12, muss = K.an.has(it.id), o = 11 / s;
      const stell = it.art === 'p' ? [[it.x + o, it.y, 'start'], [it.x - o, it.y, 'end'], [it.x, it.y - o - fs * 0.4, 'middle'], [it.x, it.y + o + fs * 0.5, 'middle']] : it.mk ? [[it.x, it.y - o - hh / 2, 'middle'], [it.x + o, it.y, 'start'], [it.x - o, it.y, 'end']] : (it.mehr || [[it.x, it.y]]).map((q) => [q[0], q[1], 'middle']);
      const kasten = ([x, y, a]) => { const l = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x; return [l, y - hh / 2, l + w, y + hh / 2]; };
      (it.mehr ? stell : [stell.find((q) => frei(kasten(q))) || (muss ? stell[0] : null)]).filter(Boolean).forEach((q) => { const b = kasten(q); if (it.mehr && !muss && !frei(b)) return; B.push(b); const t = sv('text', { 'text-anchor': q[2], 'font-size': r1(fs), class: 'ka-t' + (it.see ? ' see' : '') + (muss && K.alle ? '' : '') }); Z.forEach((z, k) => t.append(sv('tspan', { x: r1(q[0]), y: r1(q[1] - hh / 2 + fs * (0.9 + k * 1.12)) }, z))); gl.append(t); });
    });
  };
  let raf = 0; K.spaeter = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(K.schrift); };
  new MutationObserver(K.spaeter).observe(svg, { attributes: true, attributeFilter: ['viewBox'] });
  K.zoom = mtZoom(svg, () => { const a = [...K.an]; return a.length === 1 && K.von.get(a[0]) ? [K.von.get(a[0]).x, K.von.get(a[0]).y] : null; });
  /* Ausschnitt so wählen, dass ein kleines Ziel gut zu sehen ist */
  K.hin = (it) => { if (it.art === 'f') fl(it); const z = it.see ? 1 : clamp(26 / Math.max(6, it.gr), 1, 3.2); K.zoom.set(z < 1.35 ? 1 : z, [it.x, it.y]); };
  return K;
}
/* Auswahl von Karte und Inhalt */
function kaWahl(own, X) {
  const s = kaStand(), b = h('button', { type: 'button', class: 'btn small ka-wahl', onclick: () => kmMenu(b, Object.keys(GEO).map((k) => ({ label: GEO[k].n, check: k === s.id, fn: () => { Store.set('erd.karte', { id: k, was: s.was }); X.start(); } }))) }, GEO[s.id].n, icon('down', 16));
  own.append(b, ...(kaWas(s.id).length > 1 ? [seg(kaWas(s.id).map((w) => [w, kaName(s.id, w)]), s.was, (v) => { Store.set('erd.karte', { id: s.id, was: v }); X.start(); })] : [])); return s;
}

/* ----- Zeigen: antippen, Namen erscheint; alles zeigen oder verdecken; drucken ----- */
function kaZeigen(box, own, X) {
  const s = kaWahl(own, X), K = kaKarte(s.id, s.was), info = h('div', { class: 'ka-info', role: 'status' });
  const alle = h('button', { type: 'button', class: 'btn', onclick: () => { K.alle = !(K.alle || K.an.size); K.an.clear(); K.leer('an'); dran(); } });
  const dran = (it) => { alle.replaceChildren(icon(K.alle || K.an.size ? 'eyeoff' : 'eye', 19), K.alle || K.an.size ? 'Namen verdecken' : 'Alle Namen zeigen'); info.replaceChildren(...(it ? [h('b', it.name), it.dazu ? h('span', it.dazu) : ''] : [])); K.schrift(); };
  faTipp(K.svg, (e) => { const it = K.treffer(e.clientX, e.clientY); if (!it) return; if (K.alle) { K.leer('an'); K.klasse(it, 'an', true); K.an = new Set([it.id]); dran(it); return; } const on = !K.an.has(it.id); if (on) K.an.add(it.id); else K.an.delete(it.id); K.klasse(it, 'an', on); dran(on ? it : null); });
  own.append(ibtn('print', 'Drucken', (e) => kmMenu(e.currentTarget, [{ label: 'Stumme Karte', icon: 'karte', fn: () => kaDruck(s, 'leer') }, { label: 'Mit Nummern zum Ausfüllen', icon: 'edit', fn: () => kaDruck(s, 'nr') }, { label: 'Mit Namen', icon: 'check', fn: () => kaDruck(s, 'namen') }])));
  box.append(h('div', { class: 'mt-stage' }, K.svg, K.zoom), h('div', { class: 'mt-foot' }, info, alle)); dran(); return K.schrift;
}

/* ----- Zuordnen: Namen auf die Karte ziehen (oder Name und Ziel nacheinander antippen) ----- */
function kaZiehen(box, own, X) {
  const s = kaWahl(own, X), K = kaKarte(s.id, s.was), abl = h('div', { class: 'ka-abl' }), kopf = h('div', { class: 'ka-kopf' }), N = { 1: 8, 2: 16, 3: 999 }; let lv = Store.get('erd.stufe', 1), offen = [], start = 0, fehler = new Set(), wahl = null;
  const los = () => {
    let L = K.items.slice(); if (lv < 3) L = L.filter((i) => i.art !== 'r' || i.gr >= (s.id === 'de' ? 0 : 7)); if (lv === 1) L = L.sort((a, b) => b.gr - a.gr).slice(0, Math.max(10, Math.ceil(L.length * 0.55)));
    offen = faMisch(L).slice(0, N[lv]); start = offen.length; fehler = new Set(); wahl = null; K.an.clear(); K.leer('gut', 'falsch', 'ziel', 'an'); K.zoom.zurueck(); draw(); K.schrift();
  };
  const passt = (it, z) => {
    if (!z) return false; if (z !== it) { fehler.add(it.id); K.klasse(z, 'falsch', true); setTimeout(() => K.klasse(z, 'falsch', false), 650); return false; }
    offen = offen.filter((x) => x !== it); K.an.add(it.id); K.klasse(it, 'gut', true); if (wahl === it) wahl = null; K.schrift(); draw(); return true;
  };
  let ueber = null; const over = (x, y) => { const z = x == null ? null : K.treffer(x, y); if (z === ueber) return; if (ueber) K.klasse(ueber, 'ziel', false); ueber = z; if (z && !K.an.has(z.id)) K.klasse(z, 'ziel', true); };
  const draw = () => {
    kopf.replaceChildren(h('b', offen.length ? `${start - offen.length} von ${start}` : `${start - fehler.size} von ${start} auf Anhieb richtig`), ibtn('reset', 'Neu beginnen', los));
    abl.replaceChildren(...offen.slice(0, 12).map((it) => { const c = h('button', { type: 'button', class: 'ka-chip' + (wahl === it ? ' an' : '') }, it.name); faZieh(c, { over, drop: (x, y) => passt(it, K.treffer(x, y)), tap: () => { wahl = wahl === it ? null : it; draw(); } }); return c; }), offen.length > 12 ? h('span', { class: 'ka-mehr' }, `und ${offen.length - 12} weitere`) : '', offen.length ? '' : h('button', { type: 'button', class: 'btn primary', onclick: los }, 'Noch einmal'));
  };
  faTipp(K.svg, (e) => { if (wahl) passt(wahl, K.treffer(e.clientX, e.clientY)); });
  const stufe = seg([['1', 'Leicht'], ['2', 'Mittel'], ['3', 'Alle']], String(lv), (v) => { lv = +v; Store.set('erd.stufe', lv); los(); });
  box.append(h('div', { class: 'ka-reihe' }, h('div', { class: 'mt-stage' }, K.svg, K.zoom), h('aside', { class: 'ka-seite' }, stufe, kopf, abl))); los(); return K.schrift;
}

/* ----- Üben: auswählen, auf der Karte finden, Namen schreiben ----- */
function kaUeben(box, own, X) {
  const s = kaWahl(own, X), K = kaKarte(s.id, s.was), haupt = s.was === 'haupt'; let sel = null, zuletzt = [], Q = null;
  const was = (it) => (it.see ? 'Welcher Ozean ist das?' : it.art === 'f' ? 'Wie heißt dieser Fluss?' : it.art === 'p' ? (haupt ? `Wie heißt die Hauptstadt von ${it.land}?` : 'Wie heißt diese Stadt?') : s.id === 'de' ? 'Welches Bundesland ist das?' : s.id === 'welt' ? 'Welcher Kontinent ist das?' : 'Welches Land ist das?');
  const make = (lv) => {
    let L = K.items.filter((i) => i.art !== 'r' || lv === 3 || s.id === 'de' || i.gr >= 7); L = L.filter((i) => !zuletzt.includes(i.id)); const it = mtPick(L); zuletzt = zuletzt.concat(it.id).slice(-Math.min(8, Math.floor(K.items.length / 2))); sel = null;
    K.an.clear(); K.leer('gut', 'falsch', 'an', 'ziel'); const show = () => { K.leer('falsch', 'an'); K.klasse(it, 'gut', true); K.an.add(it.id); if (lv === 2) K.hin(it); K.schrift(); };
    if (lv === 2) { K.zoom.zurueck(); return { it, q: ['Wo liegt ', h('b', it.name), '?'], get: () => sel, ok: (v) => { if (v !== it) { K.klasse(v, 'falsch', true); setTimeout(() => K.klasse(v, 'falsch', false), 700); } sel = null; return v === it; }, sol: ' ', show }; }
    K.klasse(it, 'an', true); K.hin(it); const andere = faMisch(K.items.filter((x) => x !== it && !!x.see === !!it.see)).sort((a, b) => Math.hypot(a.x - it.x, a.y - it.y) - Math.hypot(b.x - it.x, b.y - it.y)).slice(0, 7);
    return lv === 1 ? { it, q: was(it), a: it.name, choices: faMisch([it.name, ...faMisch(andere).slice(0, 3).map((x) => x.name)]), sol: it.name, show } : { it, q: was(it), a: it.name, text: true, ok: (v) => faGleich(v, it.name), sol: it.name, show };
  };
  Q = mtQuiz('karten', make, { onnew: () => requestAnimationFrame(K.schrift) });
  faTipp(K.svg, (e) => { const T = Q.task(); if (!T.get || Q.isDone()) return; sel = K.treffer(e.clientX, e.clientY); if (sel) Q.querySelector('.btn.primary').click(); });
  box.append(h('div', { class: 'mt-stage' }, K.svg, K.zoom), Q); requestAnimationFrame(K.schrift); return K.schrift;
}

/* ----- Drucken: A4, stumm, mit Nummern und Zeilen oder mit Namen ----- */
async function kaDruck(s, art) {
  const K = kaKarte(s.id, s.was), G = K.G, svg = K.svg, quer = G.w > G.h * 1.15, tmp = h('div', { class: 'ka-tmp', 'data-theme': 'light' }, svg); document.body.append(tmp); svg.style.position = 'static'; svg.style.width = '1000px'; svg.style.height = (1000 * G.h) / G.w + 'px';
  const L = K.items.slice().sort((a, b) => a.name.localeCompare(b.name, 'de')), nr = art === 'nr' ? faMisch(L) : L; if (art === 'namen') K.alle = true; K.schrift();
  if (art === 'nr') { const g = svg.querySelector('.ka-lab'), f = L.length > 30 ? 15 : 20; nr.forEach((it, i) => { if (it.art === 'f') K.an.add(it.id); }); if (K.an.size) { K.schrift(); K.an.clear(); g.replaceChildren(); } nr.forEach((it, i) => g.append(sv('circle', { cx: it.x + (it.art === 'p' ? f : 0), cy: it.y, r: f * 0.72, fill: '#fff', stroke: '#333', 'stroke-width': 1.2 }), sv('text', { x: it.x + (it.art === 'p' ? f : 0), y: it.y + f * 0.34, 'text-anchor': 'middle', 'font-size': f * 0.95, 'font-weight': 600, fill: '#111' }, String(i + 1)))); }
  const bild = await mtBild(svg, '#fff', 2); tmp.remove();
  printSheet([h('div', { class: 'ka-druck' + (art === 'nr' ? ' nr' : '') }, h('div', { class: 'ka-dk' }, h('b', G.n + (s.id === 'welt' ? '' : ' · ' + kaName(s.id, s.was))), h('span', 'Name:'), h('span', 'Datum:')), bild, art === 'nr' ? h('ol', nr.map((_, i) => h('li', h('b', String(i + 1)), h('i')))) : null)], quer && art !== 'nr');
}
BACKUP_KEYS.push('erd.karte');
fachTool({ id: 'karten', name: 'Karten', icon: 'karte', fach: 'Erdkunde', views: [['zeigen', 'Zeigen', kaZeigen], ['ziehen', 'Zuordnen', kaZiehen], ['ueben', 'Üben', kaUeben]] });
