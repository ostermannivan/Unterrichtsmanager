/* ---------- Klimadiagramm nach Walter und Lieth (Erdkunde): ziehen, vergleichen, üben ---------- */
Object.assign(ICONS, { klima: '<path d="M4 4v16h16"/><path d="M7.500 20v-4M11 20v-7M14.500 20V9.500M18 20v-5" stroke-width="2.600" opacity=".55"/><path d="M6 13c3-1 4-7.500 7-7.500s3.500 3.500 6.500 4.500"/>' });
const KD_M = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'], KD_MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
/* Monatsmittel ausgewählter Stationen: Name, Land, Höhe, Zone, Klima, Temperatur in °C, Niederschlag in mm */
const KD_ORTE = [
  ['Berlin', 'Deutschland', 57, 'g', 'Übergangsklima', [-1, 0, 3, 8, 13, 16, 18, 17, 14, 8, 4, 1], [49, 33, 37, 42, 49, 59, 80, 57, 48, 43, 42, 42]],
  ['Hamburg', 'Deutschland', 16, 'g', 'Seeklima', [0, 1, 4, 8, 12, 15, 17, 16, 14, 9, 4, 2], [59, 57, 49, 52, 54, 66, 85, 87, 61, 65, 53, 61]],
  ['München', 'Deutschland', 529, 'g', 'Übergangsklima', [-2, -1, 3, 7, 12, 15, 17, 16, 13, 7, 3, -1], [51, 38, 50, 77, 93, 117, 128, 102, 89, 57, 47, 55]],
  ['Zugspitze', 'Deutschland', 2962, 'g', 'Hochgebirgsklima', [-11, -11, -10, -7, -3, 0, 2, 2, 0, -4, -7, -10], [115, 112, 136, 195, 234, 317, 344, 310, 242, 135, 111, 139]],
  ['London', 'Vereinigtes Königreich', 36, 'g', 'Seeklima', [3, 4, 6, 9, 12, 16, 17, 17, 14, 10, 6, 4], [50, 37, 38, 40, 48, 52, 62, 58, 55, 70, 56, 48]],
  ['Bergen', 'Norwegen', 21, 'g', 'Seeklima', [1, 1, 2, 6, 9, 13, 14, 14, 11, 7, 4, 2], [224, 181, 155, 112, 118, 106, 142, 195, 237, 233, 220, 221]],
  ['Moskau', 'Russland', 144, 'g', 'Landklima', [-10, -8, -4, 4, 13, 16, 19, 17, 11, 4, -2, -7], [28, 23, 31, 38, 48, 51, 71, 74, 56, 36, 41, 38]],
  ['Jakutsk', 'Russland', 100, 'g', 'Landklima', [-43, -37, -23, -9, 5, 15, 19, 15, 6, -9, -30, -40], [6, 5, 3, 6, 13, 27, 34, 42, 23, 12, 10, 7]],
  ['Inuvik', 'Kanada', 15, 'k', 'Tundrenklima', [-29, -28, -23, -13, -1, 9, 14, 10, 3, -7, -20, -27], [14, 11, 10, 12, 9, 19, 32, 33, 27, 27, 19, 13]],
  ['McMurdo', 'Antarktis', 45, 'k', 'Eisklima', [-3, -9, -18, -23, -23, -25, -27, -29, -23, -20, -10, -4], [11, 4, 6, 6, 13, 5, 5, 11, 12, 8, 6, 7]],
  ['Athen', 'Griechenland', 105, 's', 'Mittelmeerklima', [9, 10, 11, 15, 19, 23, 27, 26, 23, 19, 14, 11], [54, 46, 33, 23, 20, 14, 8, 14, 18, 36, 79, 64]],
  ['Lissabon', 'Portugal', 96, 's', 'Mittelmeerklima', [10, 11, 13, 14, 17, 19, 21, 22, 20, 17, 14, 11], [86, 83, 86, 78, 45, 14, 4, 6, 33, 61, 92, 110]],
  ['Málaga', 'Spanien', 34, 's', 'Mittelmeerklima', [13, 13, 15, 16, 19, 23, 25, 26, 24, 20, 16, 13], [59, 49, 62, 46, 25, 6, 1, 3, 28, 62, 63, 66]],
  ['Los Angeles', 'USA', 103, 's', 'Mittelmeerklima', [12, 13, 14, 15, 17, 19, 21, 21, 20, 18, 16, 13], [78, 84, 70, 26, 11, 2, 0, 1, 4, 17, 30, 66]],
  ['Kairo', 'Ägypten', 33, 's', 'Wüstenklima', [12, 13, 16, 20, 24, 27, 27, 27, 25, 22, 18, 14], [5, 5, 5, 3, 3, 0, 0, 0, 0, 3, 3, 5]],
  ['Sydney', 'Australien', 44, 's', 'Ostseitenklima', [22, 22, 21, 18, 15, 13, 12, 13, 15, 18, 19, 21], [90, 114, 122, 140, 127, 121, 118, 73, 71, 70, 71, 70]],
  ['In Salah', 'Algerien', 273, 't', 'Wüstenklima', [13, 15, 20, 24, 30, 34, 37, 36, 33, 27, 20, 14], [3, 2, 0, 0, 0, 0, 0, 0, 1, 0, 4, 3]],
  ['Niamey', 'Niger', 223, 't', 'Savannenklima', [25, 27, 31, 34, 33, 31, 28, 27, 28, 30, 28, 25], [0, 0, 3, 6, 38, 71, 139, 201, 94, 14, 1, 0]],
  ['Darwin', 'Australien', 31, 't', 'Savannenklima', [29, 28, 29, 29, 28, 26, 25, 26, 28, 29, 30, 29], [389, 343, 244, 104, 15, 3, 3, 3, 13, 51, 119, 249]],
  ['Mumbai', 'Indien', 11, 't', 'Monsunklima', [24, 25, 27, 29, 30, 29, 28, 27, 28, 29, 28, 26], [1, 1, 1, 2, 11, 579, 703, 443, 269, 56, 17, 7]],
  ['Kisangani', 'DR Kongo', 460, 't', 'Regenwaldklima', [26, 26, 26, 26, 26, 25, 25, 25, 25, 25, 25, 25], [95, 115, 152, 181, 167, 115, 100, 186, 174, 228, 177, 114]],
  ['Jakarta', 'Indonesien', 8, 't', 'Regenwaldklima', [25, 25, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26], [270, 241, 175, 131, 139, 105, 72, 65, 146, 169, 183, 185]],
  ['Manaus', 'Brasilien', 44, 't', 'Regenwaldklima', [26, 26, 26, 26, 26, 26, 27, 27, 28, 28, 27, 27], [262, 249, 274, 277, 201, 112, 69, 38, 61, 119, 155, 226]],
  ['Nairobi', 'Kenia', 1820, 't', 'Hochlandklima', [18, 19, 19, 19, 18, 17, 16, 16, 17, 18, 18, 18], [37, 62, 120, 210, 160, 40, 18, 24, 30, 58, 110, 85]],
].map(([n, land, hoehe, zone, klima, T, N]) => ({ n, land, hoehe, zone, klima, T, N }));
const KD_ZONE = { t: 'Tropen', s: 'Subtropen', g: 'Gemäßigte Zone', k: 'Polare und subpolare Zone' };
BACKUP_KEYS.push('erd.klima');
const kdSumme = (L) => L.reduce((a, b) => a + b, 0), kdMittel = (L) => kdSumme(L) / 12;
/* Ein Monat ist humid, wenn der Niederschlag mehr als doppelt so hoch ist wie die Temperatur */
const kdHumid = (o, i) => o.N[i] > 2 * o.T[i];
const kdEigene = () => Store.get('erd.klima', []), kdFinde = (n) => KD_ORTE.find((o) => o.n === n) || kdEigene().find((o) => o.n === n);

/* Zeichnung in eine Fläche 900 × 640. o: Ort; f.frei: ziehen erlaubt; f.titel, f.namen: Kopfzeile zeigen; f.fest: Skala des anderen Orts */
function kdBild(svg, o, f = {}) {
  const L = 84, R = 816, O = 96, U = 560, B = (R - L) / 12, alle = f.fest ? [o, f.fest] : [o], mn = Math.min(0, ...alle.flatMap((x) => x.T)), mxN = Math.max(...alle.flatMap((x) => x.N)), mxT = Math.max(...alle.flatMap((x) => x.T));
  const unten = Math.floor(mn / 10) * 10, oben = mxN > 100 || f.offen ? 50 + Math.ceil(Math.max(f.offen ? 1 : 0, mxN - 100) / 100) * 10 : Math.max(30, Math.ceil(Math.max(mxT, mxN / 2) / 10) * 10), y = (t) => U - ((t - unten) / (oben - unten)) * (U - O), eN = (n) => (n <= 100 ? n / 2 : 50 + (n - 100) / 10), vonY = (py) => unten + ((U - py) / (U - O)) * (oben - unten), nE = (e) => (e <= 50 ? e * 2 : 100 + (e - 50) * 10), x = (i) => L + B * (i + 0.5);
  svg.replaceChildren(); const g = sv('g'); svg.append(g); const add = (...K) => g.append(...K);
  if (f.titel !== false) add(mtT(L, 34, f.name === false ? 'Welcher Ort?' : o.n + (o.land ? ', ' + o.land : ''), { a: 'start', s: 26, w: 700 }), mtT(L, 62, [f.name === false ? '' : mtFmt(o.hoehe || 0, 0) + ' m', f.werte === false ? '' : mtFmt(kdMittel(o.T), 1) + ' °C', f.werte === false ? '' : mtFmt(kdSumme(o.N), 0) + ' mm'].filter(Boolean).join(' · '), { a: 'start', s: 20, w: 500, c: 'kd-l' }));
  for (let t = unten; t <= oben; t += 10) { add(mtP(`M${L} ${r1(y(t))}H${R}`, { c: t === 0 ? 'kd-null' : 'kd-gi', w: t === 0 ? 2.4 : 1 })); if (t <= 50) add(mtT(L - 10, y(t) + 7, mtFmt(t), { a: 'end', s: 19, c: 'kd-ta' })); if (t >= 0) add(mtT(R + 10, y(t) + 7, mtFmt(nE(t), 0), { a: 'start', s: 19, c: 'kd-na' })); }
  if (oben > 50) add(mtP(`M${R} ${r1(y(50))}V${r1(y(oben))}`, { c: 'kd-dick', w: 5 }));
  add(mtT(L - 10, O - 16, '°C', { a: 'end', s: 19, c: 'kd-ta' }), mtT(R + 10, O - 16, 'mm', { a: 'start', s: 19, c: 'kd-na' }));
  /* Feuchte und trockene Zeit einfärben: genau zwischen Temperatur- und Niederschlagslinie */
  if (f.farben) { const pt = []; for (let i = 0; i < 12; i++) pt.push([x(i), o.T[i], eN(o.N[i])]); const P = [[L, (o.T[0] + o.T[11]) / 2, (pt[0][2] + pt[11][2]) / 2], ...pt, [R, (o.T[0] + o.T[11]) / 2, (pt[0][2] + pt[11][2]) / 2]]; for (let i = 0; i < 13; i++) { const [x0, t0, n0] = P[i], [x1, t1, n1] = P[i + 1], a0 = Math.max(t0, 0), a1 = Math.max(t1, 0), d0 = n0 - a0, d1 = n1 - a1, teil = (u, v) => { const l = (p, q, k) => p + (q - p) * k, m = (d0 + d1) / 2, h2 = u === 0 && v === 1 ? m : u === 0 ? d0 : d1; if (Math.abs(h2) < 1e-9) return; add(sv('path', { d: mtPoly([[l(x0, x1, u), y(l(a0, a1, u))], [l(x0, x1, v), y(l(a0, a1, v))], [l(x0, x1, v), y(l(n0, n1, v))], [l(x0, x1, u), y(l(n0, n1, u))]]), class: h2 > 0 ? 'kd-hu' : 'kd-ar' })); }; if (d0 * d1 < 0) { const k = d0 / (d0 - d1); teil(0, k); teil(k, 1); } else teil(0, 1); } }
  o.N.forEach((n, i) => { const e = eN(n), h0 = y(0) - y(e); add(sv('rect', { x: r1(x(i) - B * 0.36), y: r1(y(e)), width: r1(B * 0.72), height: r1(Math.max(0, h0)), rx: 3, class: 'kd-n' + (f.mark === i ? ' an' : '') })); if (n > 100) add(sv('rect', { x: r1(x(i) - B * 0.36), y: r1(y(e)), width: r1(B * 0.72), height: r1(y(50) - y(e)), class: 'kd-n2' })); });
  add(sv('path', { d: 'M' + o.T.map((t, i) => r1(x(i)) + ' ' + r1(y(t))).join('L'), class: 'kd-t' }));
  o.T.forEach((t, i) => add(sv('circle', { cx: r1(x(i)), cy: r1(y(t)), r: f.frei ? 10 : 6.5, class: 'kd-p' + (f.mark === i ? ' an' : '') })));
  KD_M.forEach((m, i) => add(mtT(x(i), U + 32, m, { s: 21, w: f.mark === i ? 800 : 600 })));
  if (f.frei) o.N.forEach((n, i) => add(sv('path', { d: `M${r1(x(i) - 13)} ${r1(y(eN(n)))}h26`, class: 'kd-g' })));
  return { x, y, B, L, R, O, U, vonY, nE, eN, spalte: (px) => (px < L || px > R ? -1 : clamp(Math.floor((px - L) / B), 0, 11)) };
}
/* Ortsauswahl als Menü nach Zonen */
function kdWahl(n, fn, extra = []) {
  const b = h('button', { type: 'button', class: 'btn small ka-wahl', onclick: () => { const E = kdEigene(); kmMenu(b, [...Object.entries(KD_ZONE).map(([z, l]) => ({ label: l, sub: KD_ORTE.filter((o) => o.zone === z).map((o) => ({ label: `${o.n}, ${o.klima}`, check: o.n === b.wert, fn: () => fn(o) })) })), E.length ? { label: 'Eigene', sub: E.map((o) => ({ label: o.n, check: o.n === b.wert, fn: () => fn(o) })) } : null, ...extra]); } });
  b.set = (x) => { b.wert = x; b.replaceChildren(x, icon('down', 16)); }; b.set(n); return b;
}
const kdKopie = (o) => ({ ...o, T: o.T.slice(), N: o.N.slice() });

/* ----- Diagramm: Säulen und Punkte ziehen, Werte eintippen ----- */
function kdDiagramm(box, own) {
  let o = kdKopie(Store.get('erd.klima.offen', null) || KD_ORTE[0]), mark = null, geo, farben = Store.get('erd.farben', true); const svg = mtStage(900, 610, 'kd-svg'), tab = h('div', { class: 'kd-tab' }), info = h('div', { class: 'kd-info' });
  const halt = () => { Store.set('erd.klima.offen', o); }, neu = (x) => { o = kdKopie(x); mark = null; wahl.set(o.n); halt(); draw(); };
  const wahl = kdWahl(o.n, neu, [{ sep: true }, { label: 'Leeres Diagramm', icon: 'plus', fn: () => neu({ n: 'Neuer Ort', land: '', hoehe: 0, T: Array(12).fill(10), N: Array(12).fill(50) }) }, { label: 'Unter eigenem Namen sichern', icon: 'folder', fn: async () => { const n = await Dialog.prompt('Name des Orts', o.n); if (!n || !n.trim()) return; if (KD_ORTE.some((x) => x.n === n.trim())) { toast('Diesen Namen gibt es schon in der Liste.'); return; } o = { ...o, n: n.trim() }; Store.set('erd.klima', kdEigene().filter((x) => x.n !== o.n).concat(o)); wahl.set(o.n); halt(); draw(); toast('Gesichert.'); } }, { label: 'Eigenen Ort löschen', icon: 'trash', fn: () => { const E = kdEigene(); if (!E.some((x) => x.n === o.n)) { toast('Das ist kein eigener Ort.'); return; } Store.set('erd.klima', E.filter((x) => x.n !== o.n)); toastUndo('Ort gelöscht.', () => Store.set('erd.klima', E)); neu(KD_ORTE[0]); } }]);
  const F = [0, 1].map((r) => KD_M.map((m, i) => { const e = h('input', { class: 'inp', inputmode: 'text', autocomplete: 'off', 'aria-label': `${r ? 'Niederschlag' : 'Temperatur'} ${KD_MON[i]}` }); e.addEventListener('focus', () => { mark = i; draw(true); setTimeout(() => e.select(), 0); }); e.addEventListener('change', () => { const v = mtVal(e.value); if (isFinite(v)) { if (r) o.N[i] = clamp(Math.round(v), 0, 1000); else o.T[i] = clamp(Math.round(v * 10) / 10, -60, 50); eigen(); } draw(); }); e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { const n = F[r][i + 1] || (r === 0 && F[1][0]); if (n) n.focus(); else e.blur(); } }); return e; }));
  const eigen = () => { const B = KD_ORTE.find((x) => x.n === o.n); if (B && (B.T.join() !== o.T.join() || B.N.join() !== o.N.join())) { o.n = B.n + ' (verändert)'; wahl.set(o.n); } halt(); };
  tab.append(h('span', ''), ...KD_M.map((m) => h('b', m)), h('span', { class: 'kd-ta' }, '°C'), ...F[0], h('span', { class: 'kd-na' }, 'mm'), ...F[1]);
  const draw = (nurBild) => {
    geo = kdBild(svg, o, { frei: true, farben, mark, offen: true }); if (!nurBild) { F[0].forEach((e, i) => { e.value = mtFmt(o.T[i], 1); }); F[1].forEach((e, i) => { e.value = mtFmt(o.N[i], 0); }); }
    const hu = KD_M.filter((_, i) => kdHumid(o, i)).length, w = o.T.indexOf(Math.max(...o.T)), k = o.T.indexOf(Math.min(...o.T));
    info.replaceChildren(...(mark == null ? [h('span', { class: 'kd-hut' }, `${hu} humid`), h('span', { class: 'kd-art' }, `${12 - hu} arid`), h('span', `Wärmster Monat: ${KD_MON[w]}`), h('span', `Kältester Monat: ${KD_MON[k]}`), h('span', `Schwankung: ${mtFmt(Math.max(...o.T) - Math.min(...o.T), 1)} °C`)] : [h('b', KD_MON[mark]), h('span', { class: 'kd-ta' }, mtFmt(o.T[mark], 1) + ' °C'), h('span', { class: 'kd-na' }, mtFmt(o.N[mark], 0) + ' mm'), h('span', { class: kdHumid(o, mark) ? 'kd-hut' : 'kd-art' }, kdHumid(o, mark) ? 'humid' : 'arid')]));
  };
  mtDrag(svg, {
    grab: (p) => { const i = geo.spalte(p[0]); if (i < 0 || p[1] < geo.O - 30 || p[1] > geo.U + 40) return null; const yt = geo.y(o.T[i]), yn = geo.y(geo.eN(o.N[i])); mark = i; draw(); if (Math.abs(p[1] - yt) < 24 && Math.abs(p[1] - yt) <= Math.abs(p[1] - yn)) return { i, a: 'T', d: p[1] - yt }; if (Math.abs(p[1] - yn) < 26) return { i, a: 'N', d: p[1] - yn }; return { i }; },
    move: (p, g) => { if (!g.a) return; const e = geo.vonY(p[1] - g.d); if (g.a === 'T') o.T[g.i] = clamp(Math.round(e), -60, 45); else o.N[g.i] = clamp(Math.round(geo.nE(Math.max(0, e))), 0, 900); eigen(); draw(); },
  });
  own.append(wahl, toggle('Humid und arid', farben, (v) => { farben = v; Store.set('erd.farben', v); draw(); }), ibtn('print', 'Drucken', () => kdDruck(o, farben)));
  box.append(h('div', { class: 'mt-stage' }, svg), info, tab); draw();
}
async function kdDruck(o, farben) { const svg = mtStage(900, 610, 'kd-svg'), t = h('div', { class: 'ka-tmp', 'data-theme': 'light', style: 'height:680px;color:#111' }, svg); svg.style.height = '680px'; svg.style.color = '#111'; document.body.append(t); kdBild(svg, o, { farben }); const c = await mtBild(svg, '#fff', 2); t.remove(); printSheet([h('div', { class: 'ka-druck' }, h('div', { class: 'ka-dk' }, h('b', 'Klimadiagramm ' + o.n), h('span', 'Name:'), h('span', 'Datum:')), c)], true); }

/* ----- Vergleich: zwei Orte mit gleicher Skala ----- */
function kdVergleich(box, own) {
  const s = Store.get('erd.vergleich', ['Hamburg', 'Jakutsk']).map((n) => kdFinde(n) || KD_ORTE[0]), A = [0, 1].map(() => mtStage(900, 610, 'kd-svg')), tab = h('div', { class: 'kd-verg' });
  const W = [0, 1].map((i) => { const b = kdWahl(s[i].n, (o) => { s[i] = o; b.set(o.n); Store.set('erd.vergleich', s.map((x) => x.n)); draw(); }); return b; });
  const draw = () => {
    s.forEach((o, i) => kdBild(A[i], o, { farben: true, fest: s[1 - i] })); const z = (l, f) => [h('span', f(s[0])), h('b', l), h('span', f(s[1]))], mo = (o, q) => KD_MON[o.T.indexOf(q(...o.T))];
    tab.replaceChildren(...z('Jahresmittel', (o) => mtFmt(kdMittel(o.T), 1) + ' °C'), ...z('Jahresniederschlag', (o) => mtFmt(kdSumme(o.N), 0) + ' mm'), ...z('Schwankung', (o) => mtFmt(Math.max(...o.T) - Math.min(...o.T), 1) + ' °C'), ...z('Wärmster Monat', (o) => mo(o, Math.max)), ...z('Humide Monate', (o) => String(KD_M.filter((_, i) => kdHumid(o, i)).length)), ...z('Klima', (o) => o.klima || 'eigener Ort'));
  };
  own.append(ibtn('swap', 'Orte tauschen', () => { s.reverse(); W.forEach((b, i) => b.set(s[i].n)); Store.set('erd.vergleich', s.map((x) => x.n)); draw(); })); box.append(h('div', { class: 'kd-zwei' }, A.map((e, i) => h('section', h('div', { class: 'kd-wahl' }, W[i]), h('div', { class: 'mt-stage' }, e)))), tab); draw();
}

/* ----- Üben: ablesen, auswerten, zuordnen, selbst zeichnen ----- */
function kdUeben(box) {
  const svg = mtStage(900, 610, 'kd-svg'); let o = KD_ORTE[0], ziel = null, geo, mark = null, F = {}; const tab = h('div', { class: 'kd-tab klein' });
  const draw = () => { geo = kdBild(svg, o, { ...F, mark }); }, orte = () => KD_ORTE.filter((x) => x.klima !== 'Hochgebirgsklima' && x.klima !== 'Hochlandklima');
  const make = (lv) => {
    o = mtPick(orte()); mark = null; ziel = null; F = { farben: lv === 1, werte: lv < 3 }; tab.style.display = 'none'; let T; const i = mtRnd(0, 11), typ = lv === 1 ? mtPick(['t', 'n', 'warm', 'nass', 'zeit']) : lv === 2 ? mtPick(['n', 'hum', 'schw', 'summe', 'klima', 'halb']) : mtPick(['ort', 'klima', 'zeich', 'zeich', 'hum', 'mittel']);
    const vier = (a, L) => faMisch([a, ...faMisch(L.filter((x) => x !== a)).slice(0, 3)]), mon = (k) => KD_MON[k], eindeutig = (L, q) => { const v = q(...L); return L.filter((x) => x === v).length === 1 ? L.indexOf(v) : -1; };
    if (typ === 't') { mark = i; T = { q: `Welche Temperatur hat der ${mon(i)}?`, a: o.T[i], tol: 2, unit: '°C' }; }
    else if (typ === 'n') { mark = i; T = { q: `Wie viel Niederschlag fällt im ${mon(i)}?`, a: o.N[i], tol: o.N[i] > 100 ? 35 : 6, unit: 'mm' }; }
    else if (typ === 'warm' || typ === 'nass') { const L = typ === 'warm' ? o.T : o.N; let k = -1; while ((k = eindeutig(typ === 'warm' ? o.T : o.N, Math.max)) < 0) o = mtPick(orte()); T = { q: typ === 'warm' ? 'Welcher Monat ist am wärmsten?' : 'In welchem Monat fällt am meisten Niederschlag?', a: mon(k), choices: vier(mon(k), KD_MON).sort((a, b) => KD_MON.indexOf(a) - KD_MON.indexOf(b)) }; if (!L) return make(lv); }
    else if (typ === 'zeit') { const hu = kdHumid(o, i); mark = i; F.farben = true; T = { q: `Ist der ${mon(i)} humid oder arid?`, a: hu ? 'humid' : 'arid', choices: ['humid', 'arid'] }; }
    else if (typ === 'hum') T = { q: 'Wie viele Monate sind humid?', a: KD_M.filter((_, k) => kdHumid(o, k)).length, tol: 0.4 };
    else if (typ === 'schw') T = { q: 'Wie groß ist die Temperaturschwankung im Jahr?', a: Math.max(...o.T) - Math.min(...o.T), tol: 3, unit: '°C' };
    else if (typ === 'summe') { F.werte = true; const a = kdSumme(o.N); T = { q: 'Wie viel Niederschlag fällt im ganzen Jahr?', a, tol: a * 0.02, unit: 'mm' }; }
    else if (typ === 'halb') { while (Math.max(...o.T) - Math.min(...o.T) < 6) o = mtPick(orte()); const n = o.T[6] > o.T[0]; F.name = false; T = { q: 'Auf welcher Halbkugel liegt der Ort?', a: n ? 'Nordhalbkugel' : 'Südhalbkugel', choices: ['Nordhalbkugel', 'Südhalbkugel'], sol: (n ? 'Nordhalbkugel' : 'Südhalbkugel') + ', das ist ' + o.n }; }
    else if (typ === 'klima') { F.name = false; const K = ['Regenwaldklima', 'Savannenklima', 'Wüstenklima', 'Mittelmeerklima', 'Seeklima', 'Landklima', 'Eisklima', 'Monsunklima']; while (!K.includes(o.klima)) o = mtPick(orte()); T = { q: 'Welches Klima zeigt das Diagramm?', a: o.klima, choices: vier(o.klima, K.filter((x) => !(o.klima === 'Monsunklima' && x === 'Savannenklima') && !(o.klima === 'Savannenklima' && x === 'Monsunklima'))), sol: `${o.klima}, das ist ${o.n}` }; }
    else if (typ === 'ort') { F.name = false; F.werte = false; T = { q: 'Welcher Ort ist das?', a: o.n, choices: vier(o.n, orte().filter((x) => x.klima !== o.klima).map((x) => x.n)) }; }
    else if (typ === 'mittel') { F.werte = false; T = { q: 'Wie hoch ist die Jahresmitteltemperatur ungefähr?', a: kdMittel(o.T), tol: 1.6, unit: '°C', sol: mtFmt(kdMittel(o.T), 1) + ' °C' }; }
    else {
      ziel = mtPick(orte().filter((x) => Math.max(...x.N) <= 100 && Math.min(...x.T) >= 0)); o = { ...ziel, T: Array(12).fill(10), N: Array(12).fill(20) }; F = { frei: true, farben: false, werte: false, fest: ziel };
      tab.style.display = ''; tab.replaceChildren(h('span', ''), ...KD_M.map((m) => h('b', m)), h('span', { class: 'kd-ta' }, '°C'), ...ziel.T.map((t) => h('span', mtFmt(t))), h('span', { class: 'kd-na' }, 'mm'), ...ziel.N.map((t) => h('span', mtFmt(t))));
      T = { q: 'Zeichne das Diagramm: Zieh Punkte und Säulen auf die Werte.', get: () => o, ok: () => { const f = KD_M.map((_, k) => Math.abs(o.T[k] - ziel.T[k]) > 2 || Math.abs(o.N[k] - ziel.N[k]) > 5); mark = f.indexOf(true); if (mark < 0) mark = null; draw(); return mark == null; }, sol: ' ', show: () => { o.T = ziel.T.slice(); o.N = ziel.N.slice(); mark = null; F.farben = true; F.frei = false; F.werte = true; draw(); } };
    }
    if (typ !== 'zeich') T.show = () => { F.name = true; F.werte = true; F.farben = true; draw(); }; draw(); return T;
  };
  mtDrag(svg, { grab: (p) => { if (!F.frei) return null; const i = geo.spalte(p[0]); if (i < 0) return null; const yt = geo.y(o.T[i]), yn = geo.y(geo.eN(o.N[i])), a = Math.abs(p[1] - yt) <= Math.abs(p[1] - yn) ? 'T' : 'N', d = p[1] - (a === 'T' ? yt : yn); return Math.abs(d) < 34 ? { i, a, d } : null; }, move: (p, g) => { if (!F.frei) return; const e = geo.vonY(p[1] - g.d); mark = g.i; if (g.a === 'T') o.T[g.i] = clamp(Math.round(e), 0, 45); else o.N[g.i] = clamp(Math.round(geo.nE(Math.max(0, e))), 0, 100); draw(); } });
  box.append(h('div', { class: 'mt-stage' }, svg), tab, mtQuiz('klima', make));
}
fachTool({ id: 'klima', name: 'Klimadiagramm', short: 'Klima', icon: 'klima', fach: 'Erdkunde', views: [['bild', 'Diagramm', kdDiagramm], ['verg', 'Vergleichen', kdVergleich], ['ueben', 'Üben', kdUeben]] });
