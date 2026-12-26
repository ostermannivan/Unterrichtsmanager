/* ---------- Vererbung (Biologie): Kreuzungsschema, Auslosen, Stammbaum, Üben ---------- */
Object.assign(ICONS, { dna: '<path d="M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/><path d="M8.300 5.500h7.400M8.300 18.500h7.400M9.500 9.300h5M9.500 14.700h5"/>' });
/* Merkmale: al Allele (dominante zuerst), ph Ausprägungen [Name, Farbe], wie(a, b): Schlüssel der Ausprägung */
const vbDom = (D) => (a, b) => (a === D || b === D ? 0 : 1);
const VB_M = [
  { id: 'erbse', n: 'Erbse, Samenfarbe', al: ['G', 'g'], ph: [['gelb', '#F2C230'], ['grün', '#6BB04A']], wie: vbDom('G'), form: 'erbse' },
  { id: 'bluete', n: 'Erbse, Blütenfarbe', al: ['V', 'v'], ph: [['violett', '#8B4FC6'], ['weiß', '#FFFFFF']], wie: vbDom('V'), form: 'bluete' },
  { id: 'wunder', n: 'Wunderblume, intermediär', al: ['R', 'W'], ph: [['rot', '#D8433B'], ['rosa', '#F29BB0'], ['weiß', '#FFFFFF']], wie: (a, b) => (a === b ? (a === 'R' ? 0 : 2) : 1), form: 'bluete' },
  { id: 'meer', n: 'Meerschweinchen, Fellfarbe', al: ['S', 's'], ph: [['schwarz', '#33373B'], ['weiß', '#F4F1EA']], wie: vbDom('S'), form: 'tier' },
  { id: 'rh', n: 'Rhesusfaktor', al: ['D', 'd'], ph: [['Rh-positiv', '#C9372F', '+'], ['Rh-negativ', '#E79A94', '−']], wie: vbDom('D'), form: 'blut' },
  { id: 'ab0', n: 'Blutgruppen AB0', al: ['A', 'B', '0'], ph: [['Blutgruppe A', '#C9372F', 'A'], ['Blutgruppe B', '#B0303A', 'B'], ['Blutgruppe AB', '#8E2836', 'AB'], ['Blutgruppe 0', '#E0665E', '0']], wie: (a, b) => (a === b ? (a === 'A' ? 0 : a === 'B' ? 1 : 3) : a === '0' ? (b === 'A' ? 0 : 1) : b === '0' ? (a === 'A' ? 0 : 1) : 2), form: 'blut' },
  { id: 'x', n: 'Rot-Grün-Sehschwäche', al: ['Xᴬ', 'Xᵃ'], x: true, ph: [['Tochter, nicht betroffen', '#FFFFFF', 'w'], ['Tochter, betroffen', '#3D5A98', 'w'], ['Sohn, nicht betroffen', '#FFFFFF', 'm'], ['Sohn, betroffen', '#3D5A98', 'm']], wie: (a, b) => { const y = a === 'Y' || b === 'Y', k = [a, b].every((q) => q !== 'Xᴬ'); return (y ? 2 : 0) + (k ? 1 : 0); }, form: 'mensch' },
];
const vbGeno = (T, a, b) => { const O = T.al.concat('Y'); return O.indexOf(a) <= O.indexOf(b) ? [a, b] : [b, a]; }, vbText = (g) => g.join(g[0].length > 1 ? ' ' : '');
/* Kleines Bild der Ausprägung um den Nullpunkt, r: Größe */
function vbBild(form, p, r = 34) {
  const g = sv('g', { class: 'vb-bild' }), f = p[1], P = (d, o = {}) => g.append(sv('path', { d, class: 'vb-r', fill: f, ...o })), k = r / 34; g.setAttribute('transform', `scale(${r2(k)})`);
  if (form === 'erbse') g.append(sv('circle', { r: 30, class: 'vb-r', fill: f }), sv('path', { d: 'M-15 -10a18 18 0 0 1 12 -9', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none', opacity: 0.75 }));
  else if (form === 'runzel') { P('M-28 -4C-32 -18 -20 -22 -16 -27C-9 -33 -4 -24 4 -29C14 -33 18 -24 25 -19C33 -12 26 -4 30 5C33 15 22 18 18 25C11 32 3 25 -5 29C-14 33 -18 23 -25 19C-33 13 -25 5 -28 -4Z'); g.append(sv('path', { d: 'M-14 -12c6 4 10 -2 15 3M-10 8c5 -5 9 3 16 -2M6 -14c2 5 8 4 10 9', class: 'vb-fa' })); }
  else if (form === 'bluete') { for (let i = 0; i < 5; i++) g.append(sv('ellipse', { cx: 0, cy: -19, rx: 12.5, ry: 16, class: 'vb-r', fill: f, transform: `rotate(${i * 72})` })); g.append(sv('circle', { r: 8, fill: '#F2C230', class: 'vb-r' })); }
  else if (form === 'tier') { P('M-34 12C-34 -10 -14 -20 6 -18C12 -26 24 -24 25 -14C34 -10 38 0 35 8C32 14 26 15 20 16H-26C-32 16 -34 15 -34 12Z'); g.append(sv('ellipse', { cx: -20, cy: 18, rx: 7, ry: 4, class: 'vb-r', fill: '#E8B9A8' }), sv('ellipse', { cx: 14, cy: 18, rx: 7, ry: 4, class: 'vb-r', fill: '#E8B9A8' }), sv('circle', { cx: 25, cy: -3, r: 3.6, fill: '#1D1D1F', stroke: '#fff', 'stroke-width': 1.4 }), sv('path', { d: 'M10 -17c-4 5 -2 11 3 13', class: 'vb-fa' })); }
  else if (form === 'blut') { P('M0 -32C10 -16 22 -4 22 9A22 22 0 0 1 -22 9C-22 -4 -10 -16 0 -32Z'); g.append(sv('text', { y: 18, 'text-anchor': 'middle', 'font-size': p[2].length > 1 ? 20 : 25, 'font-weight': 700, class: 'vb-weiss' }, p[2])); }
  else if (p[2] === 'm') g.append(sv('rect', { x: -26, y: -26, width: 52, height: 52, rx: 3, class: 'vb-r dick', fill: f })); else g.append(sv('circle', { r: 28, class: 'vb-r dick', fill: f }));
  return g;
}
const vbKern = (form, p, px) => sv('svg', { viewBox: '-40 -40 80 80', width: px, height: px }, vbBild(form, p));
const vbVerh = (N) => { const L = N.filter((x) => x), g = L.reduce((a, b) => mtGcd(a, b), L[0] || 1); return L.map((x) => x / g).join(' : '); };

/* ----- Kreuzungsschema. zwei: zwei Merkmale zugleich (Farbe und Form der Erbse) ----- */
const VB_Z = [VB_M[0], { id: 'form', n: 'Samenform', al: ['R', 'r'], ph: [['rund'], ['runzlig']], wie: vbDom('R') }];
function vbKreuz(box, own, zwei) {
  const st = Object.assign({ m: 'erbse', E: {} }, Store.get('bio.kreuz', {})), svg = mtStage(zwei ? 760 : 700, zwei ? 640 : 600, 'vb-svg'), seite = h('aside', { class: 'ka-seite vb-seite' }); let T = null, eltern = null, zu = false, auf = new Set(), N = {}, summe = 0, blink = null, tm = 0;
  const erst = () => { T = zwei ? null : VB_M.find((q) => q.id === st.m) || VB_M[0]; const k = zwei ? 'zwei' : T.id; eltern = st.E[k] || (zwei ? [[['G', 'g'], ['R', 'r']], [['G', 'g'], ['R', 'r']]] : T.id === 'ab0' ? [[['A', '0']], [['B', '0']]] : T.x ? [[['Xᴬ', 'Xᵃ']], [['Xᴬ', 'Y']]] : [[[T.al[0], T.al[1]]], [[T.al[0], T.al[1]]]]); st.E[k] = eltern; };
  const TT = () => (zwei ? VB_Z : [T]), halt = () => Store.set('bio.kreuz', st), gam = (e) => (zwei ? e[0].flatMap((a) => e[1].map((b) => [a, b])) : e[0].map((a) => [a])), neuZ = () => { N = {}; summe = 0; auf = new Set(); };
  const zelle = (g1, g2) => { const G = TT().map((t, i) => vbGeno(t, g1[i], g2[i])), K = TT().map((t, i) => t.wie(G[i][0], G[i][1])); return { t: G.map(vbText).join(' '), k: K.join(''), K }; }, name = (k) => (zwei ? `${VB_Z[0].ph[+k[0]][0]}, ${VB_Z[1].ph[+k[1]][0]}` : T.ph[+k][0]), bild = (k, r) => (zwei ? vbBild(k[1] === '0' ? 'erbse' : 'runzel', VB_Z[0].ph[+k[0]], r) : vbBild(T.form, T.ph[+k], r));
  const draw = () => {
    const A = gam(eltern[0]), B = gam(eltern[1]), n = A.length, c = zwei ? 122 : 190, x0 = zwei ? 200 : 230, y0 = zwei ? 120 : 160; svg.replaceChildren();
    const tx = (x, y, s, f, cl = '') => sv('text', { x, y, 'text-anchor': 'middle', 'font-size': f, 'font-weight': 700, class: cl }, s);
    /* Eltern: Allele antippen, um sie zu ändern */
    const allel = (e, x, y, mutter) => { let q = 0; const br = 44; e.forEach((pp, i) => pp.forEach((a, j) => { const unter = zwei && !mutter, X = unter ? x + (j - 0.5) * (br + 4) : x + (q - (e.length * 2 - 1) / 2) * (br + 4) + (i ? 8 : 0), Y = y + (unter ? i * 56 : 0); q++; const fest = a === 'Y'; svg.append(sv('g', { class: 'vb-al' + (fest ? ' fest' : ''), 'data-a': `${mutter ? 0 : 1},${i},${j}`, role: 'button', 'aria-label': `Allel ${a} ändern` }, sv('rect', { x: X - br / 2, y: Y - 25, width: br, height: 50, rx: 13 }), tx(X, Y + 10, a, a.length > 1 ? 24 : 28))); })); };
    const eb = (e, x, y) => { const [k] = [zelle(e.map((p) => p[0]), e.map((p) => p[1])).k]; svg.append(sv('g', { transform: `translate(${x} ${y})` }, bild(k, zwei ? 24 : 32))); };
    allel(eltern[0], x0 + (n * c) / 2 + (zwei ? 20 : 0), zwei ? 36 : 48, true); eb(eltern[0], x0 + (n * c) / 2 - (zwei ? 116 : 96), zwei ? 36 : 48); svg.append(tx(x0 + (n * c) / 2 + (zwei ? 150 : 90), zwei ? 46 : 60, '♀', 30, 'vb-sex')); allel(eltern[1], zwei ? 86 : 96, y0 + (n * c) / 2 + (zwei ? -4 : 26), false); eb(eltern[1], zwei ? 86 : 96, y0 + (n * c) / 2 - (zwei ? 62 : 38)); svg.append(tx(zwei ? 86 : 96, y0 + (n * c) / 2 + (zwei ? 112 : 88), '♂', 30, 'vb-sex'));
    A.forEach((g, i) => svg.append(sv('g', { class: 'vb-gam' + (blink && blink[0] === i ? ' an' : '') }, sv('circle', { cx: x0 + c * (i + 0.5), cy: y0 - (zwei ? 28 : 38), r: zwei ? 25 : 29 }), tx(x0 + c * (i + 0.5), y0 - (zwei ? 28 : 38) + 9, g.join(''), zwei ? 22 : 27))));
    B.forEach((g, i) => svg.append(sv('g', { class: 'vb-gam m' + (blink && blink[1] === i ? ' an' : '') }, sv('circle', { cx: x0 - (zwei ? 28 : 38), cy: y0 + c * (i + 0.5), r: zwei ? 25 : 29 }), tx(x0 - (zwei ? 28 : 38), y0 + c * (i + 0.5) + 9, g.join(''), zwei ? 22 : 27))));
    const zahl = {}; B.forEach((b, y) => A.forEach((a, x) => { const z = zelle(a, b), id = x + ',' + y, da = !zu || auf.has(id), g = sv('g', { class: 'vb-z' + (blink && blink[0] === x && blink[1] === y ? ' an' : ''), 'data-z': id }, sv('rect', { x: x0 + c * x + 3, y: y0 + c * y + 3, width: c - 6, height: c - 6, rx: zwei ? 14 : 20 })); zahl[z.k] = (zahl[z.k] || 0) + 1; if (da) g.append(sv('g', { transform: `translate(${x0 + c * (x + 0.5)} ${y0 + c * (y + 0.5) - (zwei ? 14 : 20)})` }, bild(z.k, zwei ? 30 : 48)), tx(x0 + c * (x + 0.5), y0 + c * (y + 1) - (zwei ? 16 : 24), z.t, zwei ? 21 : 30)); else g.append(tx(x0 + c * (x + 0.5), y0 + c * (y + 0.5) + 16, '?', 46, 'vb-fr')); svg.append(g); }));
    const K = Object.keys(zahl).sort((p, q) => zahl[q] - zahl[p] || p.localeCompare(q)), ges = A.length * B.length, offen = zu && auf.size < ges;
    seite.replaceChildren(h('div', { class: 'vb-v' }, h('span', 'Verhältnis'), h('b', offen ? '?' : vbVerh(K.map((k) => zahl[k])))), ...K.map((k) => h('div', { class: 'vb-p' }, vbKern(zwei ? (k[1] === '0' ? 'erbse' : 'runzel') : T.form, zwei ? VB_Z[0].ph[+k[0]] : T.ph[+k], 42), h('div', h('b', name(k)), h('div', { class: 'vb-bk' }, h('i', { style: `width:${summe ? (100 * (N[k] || 0)) / summe : 0}%` }), offen ? '' : h('u', { style: `left:${(100 * zahl[k]) / ges}%` })), h('span', { class: 'vb-pz' }, offen ? '?' : `erwartet ${mtFmt((100 * zahl[k]) / ges, 2)} %`, summe ? h('em', `${N[k] || 0} von ${summe}, ${mtFmt((100 * (N[k] || 0)) / summe, 1)} %`) : '')))),
      h('div', { class: 'vb-los' }, h('span', 'Nachkommen auslosen'), h('div', { class: 'zl-bt' }, mtBtn('1', () => wirf(1)), mtBtn('10', () => wirf(10)), mtBtn('100', () => wirf(100)), ibtn('reset', 'Zurücksetzen', () => { neuZ(); draw(); }))));
  };
  const wirf = (k) => { const A = gam(eltern[0]), B = gam(eltern[1]); let x, y; for (let i = 0; i < k; i++) { x = mtRnd(0, A.length - 1); y = mtRnd(0, B.length - 1); const z = zelle(A[x], B[y]).k; N[z] = (N[z] || 0) + 1; summe++; } blink = k === 1 ? [x, y] : null; if (blink) auf.add(x + ',' + y); draw(); clearTimeout(tm); if (blink) tm = setTimeout(() => { blink = null; draw(); }, 1300); };
  faTipp(svg, (e) => { const q = document.elementFromPoint(e.clientX, e.clientY), a = q && q.closest('[data-a]'), z = q && q.closest('[data-z]'); if (a) { const [p, i, j] = a.dataset.a.split(',').map(Number), t = TT()[i], c = eltern[p][i][j]; if (c === 'Y') return; eltern[p][i][j] = t.al[(t.al.indexOf(c) + 1) % t.al.length]; neuZ(); halt(); draw(); } else if (z && zu) { const id = z.dataset.z; if (auf.has(id)) auf.delete(id); else auf.add(id); draw(); } });
  if (!zwei) { const b = h('button', { type: 'button', class: 'btn small ka-wahl', onclick: () => kmMenu(b, VB_M.map((q) => ({ label: q.n, check: q.id === st.m, fn: () => { st.m = q.id; halt(); erst(); neuZ(); bn(); draw(); } }))) }), bn = () => b.replaceChildren((VB_M.find((q) => q.id === st.m) || VB_M[0]).n, icon('down', 16)); bn(); own.append(b); }
  own.append(ibtn('shuffle', 'Eltern auslosen', () => { TT().forEach((t, i) => eltern.forEach((e) => { e[i] = e[i].map((a) => (a === 'Y' ? a : mtPick(t.al))); if (!e[i].includes('Y')) e[i] = vbGeno(t, e[i][0], e[i][1]); })); neuZ(); halt(); draw(); }), mtEye(true, (v) => { zu = !v; auf = new Set(); draw(); }, 'Felder verdecken oder zeigen'));
  erst(); box.append(h('div', { class: 'ka-reihe' }, h('div', { class: 'mt-stage' }, svg), seite)); draw();
}

/* ----- Stammbaum: Familie wird ausgelost, Genotypen antippen und prüfen ----- */
const VB_ERB = { dom: 'Dominant', rez: 'Rezessiv', x: 'X-chromosomal' };
const vbKrank = (art, g) => (art === 'dom' ? g.includes('A') : art === 'rez' ? !g.includes('A') : !g.includes('Xᴬ')), vbMoegl = (art, m) => (art === 'x' ? (m ? [['Xᴬ', 'Y'], ['Xᵃ', 'Y']] : [['Xᴬ', 'Xᴬ'], ['Xᴬ', 'Xᵃ'], ['Xᵃ', 'Xᵃ']]) : [['A', 'A'], ['A', 'a'], ['a', 'a']]);
/* Personen: m männlich, v und u Eltern (Index), x und y Lage */
const VB_FAM = [[1, null, null, 210, 90], [0, null, null, 370, 90], [1, null, null, 640, 90], [0, null, null, 800, 90], [0, 0, 1, 130, 300], [1, 0, 1, 290, 300], [0, 0, 1, 430, 300], [1, 2, 3, 590, 300], [0, 2, 3, 730, 300], [1, 2, 3, 870, 300], [1, 7, 6, 370, 510], [0, 7, 6, 510, 510], [1, 7, 6, 650, 510]];
function vbFamilie(art) {
  const M = (i) => vbMoegl(art, !!VB_FAM[i][0]), kind = (i, v, u) => { const a = mtPick(u), b = art === 'x' ? (VB_FAM[i][0] ? 'Y' : v[0]) : mtPick(v), O = ['Xᴬ', 'A', 'Xᵃ', 'a', 'Y']; return O.indexOf(a) <= O.indexOf(b) ? [a, b] : [b, a]; };
  for (let t = 0; t < 4000; t++) {
    const G = []; VB_FAM.forEach((p, i) => { G[i] = p[1] == null ? mtPick(M(i)) : kind(i, G[p[1]], G[p[2]]); }); const K = G.map((g) => vbKrank(art, g)), n = K.filter(Boolean).length; if (n < 3 || n > 8 || !K.slice(10).some(Boolean) || K.slice(10).every(Boolean)) continue;
    /* Alle Familien durchgehen, die zu diesem Bild passen: Was ist sicher, was bleibt offen? */
    const S = VB_FAM.map(() => new Set()), W = [], ok = (i) => { const p = VB_FAM[i]; if (p[1] == null) return true; const v = W[p[1]], u = W[p[2]], g = W[i]; return u.some((a) => (art === 'x' ? [p[0] ? 'Y' : v[0]] : v).some((b) => (g[0] === a && g[1] === b) || (g[0] === b && g[1] === a))); };
    const geh = (i) => { if (i === VB_FAM.length) { W.forEach((g, k) => S[k].add(g.join(' '))); return; } M(i).forEach((g) => { if (vbKrank(art, g) !== K[i]) return; W[i] = g; if (ok(i)) geh(i + 1); }); }; geh(0);
    return { K, S };
  }
  return null;
}
function vbStamm(box, own) {
  let art = Store.get('bio.erb', 'rez'), F, W = [], geprueft = false, zeig = false; const svg = mtStage(1000, 600, 'vb-svg'), res = h('b', { class: 'zl-res', role: 'status' }), leg = h('div', { class: 'vb-leg' }), R = 34;
  const los = () => { F = vbFamilie(art); W = VB_FAM.map(() => 0); geprueft = zeig = false; res.textContent = ''; draw(); }, wahl = (i) => { const L = vbMoegl(art, !!VB_FAM[i][0]).map((g) => vbText(g)); if (art !== 'x') L.push('A?'); else if (!VB_FAM[i][0]) L.push('Xᴬ X?'); return ['', ...L]; };
  const soll = (i) => { const L = [...F.S[i]].map((s) => vbText(s.split(' '))); return L.length === 1 ? L : L.concat(art === 'x' ? 'Xᴬ X?' : 'A?'); }, beste = (i) => { const L = soll(i); return L[L.length - 1]; };
  const draw = () => {
    svg.replaceChildren(); const L = (d) => svg.append(sv('path', { d, class: 'vb-l' })), P = VB_FAM; [[0, 1, [4, 5, 6]], [2, 3, [7, 8, 9]], [6, 7, [10, 11, 12]]].forEach(([a, b, Ki]) => { const y = P[a][4], xm = (P[a][3] + P[b][3]) / 2, yk = P[Ki[0]][4] - 78; L(`M${P[a][3]} ${y}H${P[b][3]}M${xm} ${y}V${yk}M${Math.min(...Ki.map((k) => P[k][3]))} ${yk}H${Math.max(...Ki.map((k) => P[k][3]))}` + Ki.map((k) => `M${P[k][3]} ${yk}V${P[k][4]}`).join('')); });
    P.forEach((p, i) => { const t = zeig ? beste(i) : wahl(i)[W[i]], gut = soll(i).includes(t), g = sv('g', { class: 'vb-per' + (F.K[i] ? ' krank' : '') + (geprueft && !zeig ? (gut ? ' gut' : ' falsch') : ''), 'data-p': i, role: 'button', 'aria-label': `Person ${i + 1}` }); g.append(p[0] ? sv('rect', { x: p[3] - R, y: p[4] - R, width: 2 * R, height: 2 * R, rx: 4 }) : sv('circle', { cx: p[3], cy: p[4], r: R + 2 }), sv('rect', { x: p[3] - 46, y: p[4] + R + 8, width: 92, height: 36, rx: 11, class: 'vb-gt' }), sv('text', { x: p[3], y: p[4] + R + 34, 'text-anchor': 'middle', 'font-size': 23, 'font-weight': 700 }, t || '?')); svg.append(g); });
    leg.replaceChildren(h('span', h('i', { class: 'q' }), 'männlich'), h('span', h('i'), 'weiblich'), h('span', h('i', { class: 'k' }), 'Merkmalsträger'));
  };
  faTipp(svg, (e) => { const q = document.elementFromPoint(e.clientX, e.clientY), p = q && q.closest('[data-p]'); if (!p || zeig) return; const i = +p.dataset.p; W[i] = (W[i] + 1) % wahl(i).length; geprueft = false; res.textContent = ''; draw(); });
  own.append(seg(Object.entries(VB_ERB), art, (v) => { art = v; Store.set('bio.erb', v); los(); }));
  box.append(h('div', { class: 'mt-stage' }, svg), leg, h('div', { class: 'mt-foot' }, res, h('div', { class: 'zl-bt' }, ibtn('eye', 'Lösung zeigen', () => { zeig = !zeig; draw(); }), mtBtn('Neue Familie', los), h('button', { type: 'button', class: 'btn primary', onclick: () => { zeig = false; geprueft = true; const n = VB_FAM.filter((_, i) => soll(i).includes(wahl(i)[W[i]])).length; res.textContent = n === VB_FAM.length ? 'Alles richtig' : `${n} von ${VB_FAM.length} richtig`; draw(); } }, 'Prüfen')))); los();
}

/* ----- Üben ----- */
function vbUeben(box) {
  const bild = h('div', { class: 'zl-buehne' }), auf = (...K) => bild.replaceChildren(...K), svgQ = (e1, e2, T, zeig, W, tipp) => {
    const c = 150, s = sv('svg', { viewBox: '0 0 400 400', class: 'vb-mini mt-svg-frei' }), tx = (x, y, t, f, cl) => sv('text', { x, y, 'text-anchor': 'middle', 'font-size': f, 'font-weight': 700, class: cl || '' }, t);
    e1.forEach((a, i) => s.append(sv('g', { class: 'vb-gam' }, sv('circle', { cx: 90 + c * (i + 0.5), cy: 40, r: 27 }), tx(90 + c * (i + 0.5), 49, a, 26)))); e2.forEach((a, i) => s.append(sv('g', { class: 'vb-gam m' }, sv('circle', { cx: 40, cy: 90 + c * (i + 0.5), r: 27 }), tx(40, 99 + c * (i + 0.5), a, 26))));
    e2.forEach((b, y) => e1.forEach((a, x) => { const g = vbGeno(T, a, b), i = y * 2 + x, t = zeig ? vbText(g) : W ? W[i] || '?' : '?', z = sv('g', { class: 'vb-z', role: tipp ? 'button' : 'img' }, sv('rect', { x: 93 + c * x, y: 93 + c * y, width: c - 6, height: c - 6, rx: 18 }), zeig ? sv('g', { transform: `translate(${90 + c * (x + 0.5)} ${90 + c * (y + 0.5) - 18})` }, vbBild(T.form, T.ph[T.wie(a, b)], 36)) : '', tx(90 + c * (x + 0.5), 90 + c * (y + 0.5) + (zeig ? 56 : 12), t, zeig ? 26 : 32)); if (tipp) z.addEventListener('click', () => tipp(i)); s.append(z); })); return s;
  };
  const dom = () => mtPick(VB_M.filter((t) => t.al.length === 2 && !t.x)), karte = (T, g, wer) => h('div', { class: 'vb-karte' }, h('span', wer || T.n), h('b', vbText(g))), paar = (T) => vbGeno(T, mtPick(T.al), mtPick(T.al)), phK = (T, k) => h('div', { class: 'vb-karte' }, vbKern(T.form, T.ph[k], 110), h('b', T.ph[k][0])), AB = VB_M[5];
  const make = (lv) => {
    const typ = mtRnd(0, 2);
    if (lv === 1) {
      const T = dom(), g = paar(T), k = T.wie(...g);
      if (typ === 0) { auf(karte(T, g)); return { q: 'Welches Aussehen gehört dazu?', a: T.ph[k][0], choices: T.ph.map((p) => p[0]), show: () => auf(karte(T, g), phK(T, k)) }; }
      if (typ === 1) { const r = g[0] === g[1]; auf(karte(T, g)); return { q: 'Reinerbig oder mischerbig?', a: r ? 'reinerbig' : 'mischerbig', choices: ['reinerbig', 'mischerbig'] }; }
      const W = ['', '', '', ''], a = paar(T), b = paar(T), O = ['', ...[[T.al[0], T.al[0]], [T.al[0], T.al[1]], [T.al[1], T.al[1]]].map(vbText)], z = () => auf(svgQ(a, b, T, false, W, (i) => { W[i] = O[(O.indexOf(W[i]) + 1) % O.length]; z(); })); z();
      return { q: 'Fülle das Kreuzungsschema aus: Felder antippen.', get: () => W, ok: () => W.every((t, i) => t === vbText(vbGeno(T, a[i % 2], b[i >> 1]))), sol: ' ', show: () => auf(svgQ(a, b, T, true)) };
    }
    if (lv === 2) {
      if (typ === 0) { const T = dom(), a = paar(T), b = paar(T), K = [0, 1, 2, 3].map((i) => T.wie(a[i % 2], b[i >> 1])), k = mtPick(T.ph.map((_, i) => i)), p = K.filter((x) => x === k).length * 25; auf(karte(T, a, 'Mutter'), karte(T, b, 'Vater')); return { q: ['Mit welcher Wahrscheinlichkeit ist ein Nachkomme ', h('b', T.ph[k][0]), '?'], a: p, unit: '%', tol: 0.1, show: () => auf(svgQ(a, b, T, true)) }; }
      if (typ === 1) { const g = paar(AB), k = AB.wie(...g); auf(karte(AB, g)); return { q: 'Welche Blutgruppe ist das?', a: AB.ph[k][2], choices: ['A', 'B', 'AB', '0'], show: () => auf(karte(AB, g), phK(AB, k)) }; }
      const T = VB_M[2], a = paar(T), b = paar(T), n = [0, 0, 0]; [0, 1, 2, 3].forEach((i) => n[T.wie(a[i % 2], b[i >> 1])]++); const v = (N) => N.map((x, i) => (x ? `${x * 25} % ${T.ph[i][0]}` : '')).filter(Boolean).join(', '), alle = [[4, 0, 0], [0, 4, 0], [0, 0, 4], [2, 2, 0], [0, 2, 2], [1, 2, 1]].map(v), r = v(n); auf(karte(T, a, 'Mutter'), karte(T, b, 'Vater')); return { q: 'Welche Nachkommen sind zu erwarten?', a: r, choices: faMisch([r, ...faMisch(alle.filter((x) => x !== r)).slice(0, 3)]), show: () => auf(svgQ(a, b, T, true)) };
    }
    if (typ === 0) { const a = paar(AB), b = paar(AB), S0 = new Set([0, 1, 2, 3].map((i) => AB.wie(a[i % 2], b[i >> 1]))), k = mtRnd(0, 3), ja = S0.has(k); auf(phK(AB, AB.wie(...a)), phK(AB, AB.wie(...b))); return { q: [`Mutter ${vbText(a)}, Vater ${vbText(b)}: Kann das Kind Blutgruppe `, h('b', AB.ph[k][2]), ' haben?'], a: ja ? 'Ja' : 'Nein', choices: ['Ja', 'Nein'], show: () => auf(svgQ(a, b, AB, true)) }; }
    if (typ === 1) { const T = dom(), rein = mtRnd(0, 1), D = T.al[0], d = T.al[1]; auf(phK(T, 0), h('div', { class: 'vb-karte' }, h('span', 'Rückkreuzung mit'), h('b', d + d))); return { q: rein ? `Alle Nachkommen sind ${T.ph[0][0]}. Welchen Genotyp hat das Elternteil?` : `Die Hälfte der Nachkommen ist ${T.ph[T.wie(d, d)][0]}. Welchen Genotyp hat das Elternteil?`, a: rein ? D + D : D + d, choices: [D + D, D + d, d + d], show: () => auf(svgQ([D, rein ? D : d], [d, d], T, true)) }; }
    const E = mtPick([[['G', 'g'], ['R', 'r'], ['G', 'g'], ['R', 'r']], [['G', 'g'], ['R', 'r'], ['g', 'g'], ['r', 'r']], [['G', 'G'], ['R', 'r'], ['G', 'g'], ['R', 'r']]]), n = {}; E[0].forEach((a) => E[1].forEach((b) => E[2].forEach((c) => E[3].forEach((d) => { const k = '' + VB_Z[0].wie(a, c) + VB_Z[1].wie(b, d); n[k] = (n[k] || 0) + 1; })))); const k = mtPick(Object.keys(n)), kn = `${VB_Z[0].ph[+k[0]][0]} und ${VB_Z[1].ph[+k[1]][0]}`;
    auf(h('div', { class: 'vb-karte' }, h('span', 'Mutter'), h('b', E[0].join('') + ' ' + E[1].join(''))), h('div', { class: 'vb-karte' }, h('span', 'Vater'), h('b', E[2].join('') + ' ' + E[3].join('')))); return { q: ['Wie viele von 16 Nachkommen sind im Schnitt ', h('b', kn), '?'], a: n[k], tol: 0, sol: `${n[k]} von 16` };
  };
  box.append(bild, mtQuiz('erbe', make));
}
fachTool({ id: 'vererbung', name: 'Vererbung', icon: 'dna', fach: 'Biologie', views: [['eins', 'Kreuzung', (b, o) => vbKreuz(b, o, false)], ['zwei', 'Zwei Merkmale', (b, o) => vbKreuz(b, o, true)], ['stamm', 'Stammbaum', vbStamm], ['ueben', 'Üben', vbUeben]] });
