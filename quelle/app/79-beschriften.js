/* ---------- Bilder beschriften: eingebaute Zeichnungen und eigene Bilder, für alle Fächer ---------- */
Object.assign(ICONS, { schild: '<rect x="3" y="5" width="11" height="14" rx="2"/><circle cx="8.500" cy="12" r="1.700"/><path d="M10 11l5-3.500M10 13l5 3.500"/><path d="M15.500 7.500H21M15.500 16.500H21" stroke-width="2.600"/>' });
/* Eigene Bilder liegen bei den Dokumenten (kind: beschr) und gehen damit in Sicherung und Abgleich ein: { id, kind, title, data, w, h, L: [[Name, x, y, Seite]] } */
let BS_EIGEN = [], bsBereit = null;
const bsLaden = async () => { try { BS_EIGEN = (await DB.all('docs')).filter((d) => d && d.kind === 'beschr').sort((a, b) => a.title.localeCompare(b.title, 'de')); } catch (e) { BS_EIGEN = []; } }, bsHol = (id) => { if (BB[id]) return { id, n: BB[id].n, L: BB[id].L, mal: BB[id].mal }; const d = BS_EIGEN.find((x) => x.id === id); return d ? { id, n: d.title, L: d.L, d } : null; };
const bsWahl = () => bsHol(Store.get('bild.cur', 'auge')) || bsHol('auge');
/* Bild auf der Fläche 900 × 640; Schilder stehen links und rechts untereinander, Linien führen zum Ziel */
function bsFlaeche(B, o = {}) {
  const svg = mtStage(900, 640, 'bs-svg'), gB = sv('g'), gF = sv('g'), gL = sv('g'), A = []; svg.append(gB, gF, gL);
  if (B.mal) B.mal(gB, A); else gB.append(sv('image', { href: B.d.data, x: 230, y: 20, width: 440, height: 600, preserveAspectRatio: 'xMidYMid meet' }));
  const I = B.L.map(([n, x, y, s], i) => ({ i, n, x, y, s: s || (x < 450 ? 'l' : 'r') })), F = { svg, I, zu: new Set(), k: new Map(), gB }, HO = 46;
  F.lege = () => {
    gL.replaceChildren(); ['l', 'r'].forEach((s) => {
      const L = I.filter((q) => q.s === s).sort((a, b) => a.y - b.y || a.x - b.x), n = L.length, st = Math.min(64, 632 / Math.max(1, n)), y0 = clamp(L.reduce((a, q) => a + q.y, 0) / Math.max(1, n) - ((n - 1) * st) / 2, 4 + st / 2, 636 - st / 2 - (n - 1) * st);
      /* Reihenfolge so tauschen, dass sich Linien nicht kreuzen */
      L.forEach((q, i) => { q.ly = y0 + i * st; }); const kr = (a, b) => { const x = s === 'l' ? 212 : 688, f = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), a1 = [x, a.ly], a2 = [a.x, a.y], b1 = [x, b.ly], b2 = [b.x, b.y]; return f(a1, a2, b1) * f(a1, a2, b2) < 0 && f(b1, b2, a1) * f(b1, b2, a2) < 0; }; for (let t = 0; t < 30; t++) { let w = false; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (kr(L[i], L[j])) { [L[i].ly, L[j].ly] = [L[j].ly, L[i].ly]; w = true; } if (!w) break; }
      const ho = Math.min(HO, st - 5); L.forEach((q) => { const x = s === 'l' ? 6 : 694, zu = F.zu.has(q.i), g = sv('g', { class: 'bs-s ' + (F.k.get(q.i) || '') + (zu ? ' zu' : ''), 'data-s': q.i, role: 'button', 'aria-label': zu ? 'Verdecktes Schild' : q.n }), Z = q.n.length > 19 ? kaZeilen(q.n) : [q.n], br = Math.max(...Z.map((z) => faBreite(z, 19))), fs = Math.min(19, (19 * 186) / br, Z.length > 1 ? ho / 2.35 : 19); q.sx = x; q.ho = ho; g.append(sv('path', { d: `M${s === 'l' ? 206 : 694} ${r1(q.ly)}L${q.x} ${q.y}`, class: 'bs-l2' }), sv('path', { d: `M${s === 'l' ? 206 : 694} ${r1(q.ly)}L${q.x} ${q.y}`, class: 'bs-l' }), sv('circle', { cx: q.x, cy: q.y, r: 6.5, class: 'bs-z' }), sv('rect', { x, y: r1(q.ly - ho / 2), width: 200, height: ho, rx: 12 })); if (!zu) Z.forEach((z, k) => g.append(sv('text', { x: x + 100, y: r1(q.ly + fs * 0.36 + (k - (Z.length - 1) / 2) * fs * 1.12), 'text-anchor': 'middle', 'font-size': r1(fs) }, z))); else if (o.frage !== false) g.append(sv('text', { x: x + 100, y: r1(q.ly + 7), 'text-anchor': 'middle', 'font-size': 20 }, o.nr ? String(q.i + 1) : '?')); gL.append(g); });
    });
  };
  F.treffer = (cx, cy, nurSchild) => { const p = mtPt(svg, { clientX: cx, clientY: cy }); let b = null, bd = 30; I.forEach((q) => { if (p[0] > q.sx - 4 && p[0] < q.sx + 204 && Math.abs(p[1] - q.ly) < q.ho / 2 + 3) { b = q; bd = -1; } else if (!nurSchild) { const d = Math.hypot(p[0] - q.x, p[1] - q.y); if (d < bd) { bd = d; b = q; } } }); return b; };
  /* Blutfluss beim Herzen */
  let raf = 0; if (A.length && !reduceMotion() && o.lauf !== false) { const D = A.map((a) => { const p = sv('path', { d: a.d, fill: 'none', stroke: 'none' }); gF.append(p); const l = p.getTotalLength ? 0 : 0; return { p, l, a, K: Array.from({ length: a.n }, () => { const c = sv('circle', { r: 5.5, fill: a.c, stroke: '#fff', 'stroke-width': 1.6 }); gF.append(c); return c; }) }; }), t0 = performance.now(), W = gB.querySelector('.bb-schlag'); const tick = (t) => { raf = requestAnimationFrame(tick); if (!svg.clientWidth || F.aus) return; const s = (t - t0) / 1000, ph = (s * 1.05) % 1, puls = s * 1.05 - ph + (ph < 0.35 ? (ph / 0.35) * 0.75 : 0.75 + ((ph - 0.35) / 0.65) * 0.25); D.forEach((d) => { if (!d.l) d.l = d.p.getTotalLength(); d.K.forEach((c, i) => { const q = d.p.getPointAtLength(((i / d.K.length + puls * 0.085) % 1) * d.l); c.setAttribute('cx', r1(q.x)); c.setAttribute('cy', r1(q.y)); }); }); if (W) { const z = 1 - 0.022 * Math.max(0, Math.sin(Math.min(1, ph / 0.35) * Math.PI)); W.setAttribute('transform', `translate(${r2(466 * (1 - z))} ${r2(300 * (1 - z))}) scale(${r2(z * 1000) / 1000})`); } }; raf = requestAnimationFrame(tick); }
  F.ende = () => cancelAnimationFrame(raf); F.lege(); return F;
}
/* Bildauswahl als Kacheln */
function bsKnopf(X, own) {
  const B = bsWahl(), b = h('button', { type: 'button', class: 'btn small ka-wahl', onclick: async () => {
    let zu = null; const setz = (id) => { Store.set('bild.cur', id); zu(); X.start(); }, k = (id, n, bild) => h('button', { type: 'button', class: 'bs-kachel' + (id === B.id ? ' an' : ''), onclick: () => setz(id) }, bild, h('span', n));
    const klein = (id) => { const s = sv('svg', { viewBox: '226 10 448 624' }), g = sv('g'); s.append(g); BB[id].mal(g, null); return s; }, fa = [...new Set(Object.values(BB).map((x) => x.fach))];
    const box = h('div', { class: 'bs-wahl' }, h('h3', 'Eigene Bilder'), h('div', { class: 'bs-gitter' }, BS_EIGEN.map((d) => k(d.id, d.title, h('img', { src: d.data, alt: '' }))), h('button', { type: 'button', class: 'bs-kachel neu', onclick: () => { zu(); bsNeu(X); } }, icon('plus', 34), h('span', 'Bild hinzufügen'))), ...fa.flatMap((f) => [h('h3', f), h('div', { class: 'bs-gitter' }, Object.keys(BB).filter((id) => BB[id].fach === f).map((id) => k(id, BB[id].n, klein(id))))]));
    const p = Dialog.open({ title: 'Bild wählen', wide: true, body: box, buttons: [{ label: 'Schließen', value: null }] }); zu = () => box.closest('.modal')._close(null); await p;
  } }, B.n, icon('down', 16)); own.append(b); return B;
}
async function bsNeu(X) {
  const fi = h('input', { type: 'file', accept: 'image/*', hidden: true }); document.body.append(fi); fi.addEventListener('change', async () => {
    const f = fi.files[0]; fi.remove(); if (!f) return; const u = URL.createObjectURL(f);
    try { const im = await loadImage(u), q = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = h('canvas', { width: Math.round(im.naturalWidth * q), height: Math.round(im.naturalHeight * q) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const n = await Dialog.prompt('Name des Bildes', f.name.replace(/\.[^.]+$/, '')); if (n == null) return; const d = { id: uid(), kind: 'beschr', title: n.trim() || 'Bild', data: c.toDataURL('image/jpeg', 0.84), w: c.width, h: c.height, L: [], updated: Date.now() }; await DB.put('docs', d); await bsLaden(); Store.set('bild.cur', d.id); Store.set('mathe.view.beschriften', 'zeigen'); X.neuBild = true; X.start(); } catch (e) { console.error(e); toast('Das Bild ließ sich nicht öffnen.'); } finally { URL.revokeObjectURL(u); }
  }); fi.click();
}

/* ----- Zeigen und verdecken; eigene Bilder bearbeiten ----- */
function bsZeigen(box, own, X) {
  const B = bsKnopf(X, own); let F = null, edit = !!(X.neuBild && B.d); X.neuBild = false; const stage = h('div', { class: 'mt-stage' }), foot = h('div', { class: 'mt-foot' });
  const bau = () => { if (F) F.ende(); F = bsFlaeche(edit ? { ...B, L: B.d.L } : B); X.off = () => F.ende(); stage.replaceChildren(F.svg); if (edit) arbeit(); else faTipp(F.svg, (e) => { const q = F.treffer(e.clientX, e.clientY); if (!q) return; if (F.zu.has(q.i)) F.zu.delete(q.i); else F.zu.add(q.i); F.lege(); fuss(); }); fuss(); };
  const fuss = () => { if (edit) { foot.replaceChildren(h('b', { class: 'zl-res' }, 'Auf das Bild tippen setzt ein Schild.'), h('button', { type: 'button', class: 'btn primary', onclick: () => { edit = false; bau(); } }, 'Fertig')); return; } const zu = F.zu.size > 0; foot.replaceChildren(h('span'), h('button', { type: 'button', class: 'btn', onclick: () => { F.zu = new Set(zu ? [] : F.I.map((q) => q.i)); F.lege(); fuss(); } }, icon(zu ? 'eye' : 'eyeoff', 19), zu ? 'Alle zeigen' : 'Alle verdecken')); };
  const sich = async () => { B.d.updated = Date.now(); await DB.put('docs', B.d); };
  /* Bearbeiten: Punkt setzen, Schild antippen zum Umbenennen, Punkt ziehen */
  const arbeit = () => mtDrag(F.svg, { grab: (p) => ({ q: F.I.find((q) => Math.hypot(p[0] - q.x, p[1] - q.y) < 22) || null, s: F.I.find((q) => p[0] > q.sx && p[0] < q.sx + 200 && Math.abs(p[1] - q.ly) < q.ho / 2) }), move: (p, g) => { if (!g.q) return; g.q.x = clamp(p[0], 230, 670); g.q.y = clamp(p[1], 20, 620); F.lege(); },
    up: async (p, g, moved) => { if (moved && g.q) { const l = B.d.L[g.q.i]; l[1] = Math.round(g.q.x); l[2] = Math.round(g.q.y); await sich(); return; } if (moved) return; const t = g.s || g.q; if (t) { const inp = h('input', { class: 'inp', value: t.n, 'aria-label': 'Beschriftung' }), r = await Dialog.open({ title: 'Schild', body: inp, buttons: [{ label: 'Abbrechen', value: null }, { label: 'Löschen', value: 'weg', danger: true }, { label: 'Sichern', value: 'ok', primary: true }] }); if (r === 'weg') B.d.L.splice(t.i, 1); else if (r === 'ok' && inp.value.trim()) B.d.L[t.i][0] = inp.value.trim(); else return; await sich(); bau(); return; } if (p[0] < 230 || p[0] > 670) return; if (B.d.L.length >= 26) { toast('Mehr als 26 Schilder passen nicht.'); return; } const n = await Dialog.prompt('Beschriftung'); if (!n || !n.trim()) return; const l = B.d.L.filter((q) => (q[3] || (q[1] < 450 ? 'l' : 'r')) === 'l').length; B.d.L.push([n.trim(), Math.round(p[0]), Math.round(p[1]), p[0] < 450 ? (l < 13 ? 'l' : 'r') : B.d.L.length - l < 13 ? 'r' : 'l']); await sich(); bau(); } });
  if (B.d) { const m = ibtn('more', 'Eigenes Bild', () => kmMenu(m, [{ label: 'Schilder bearbeiten', icon: 'edit', fn: () => { edit = true; bau(); } }, { label: 'Umbenennen', icon: 'schild', fn: async () => { const n = await Dialog.prompt('Name des Bildes', B.d.title); if (!n || !n.trim()) return; B.d.title = n.trim(); await sich(); X.start(); } }, { label: 'Löschen', icon: 'trash', danger: true, fn: async () => { const d = B.d; await DB.del('docs', d.id); await bsLaden(); Store.set('bild.cur', 'auge'); X.start(); toastUndo('Bild gelöscht.', async () => { await DB.put('docs', d); await bsLaden(); Store.set('bild.cur', d.id); X.start(); }); } }])); own.append(m); }
  own.append(ibtn('print', 'Drucken', (e) => kmMenu(e.currentTarget, [{ label: 'Zum Beschriften', icon: 'edit', fn: () => bsDruck(B, 'leer') }, { label: 'Mit Wörtern zum Zuordnen', icon: 'schild', fn: () => bsDruck(B, 'woerter') }, { label: 'Lösung', icon: 'check', fn: () => bsDruck(B, 'voll') }]))); box.append(stage, foot); bau();
}

/* ----- Zuordnen ----- */
function bsZiehen(box, own, X) {
  const B = bsKnopf(X, own), F = bsFlaeche(B), abl = h('div', { class: 'bs-abl' }), kopf = h('div', { class: 'ka-kopf' }); X.off = () => F.ende(); let offen = [], fehler = new Set(), wahl = null, ueber = null;
  const marke = (q, c) => { if (c) F.k.set(q.i, c); else F.k.delete(q.i); }, los = () => { offen = faMisch(F.I); F.zu = new Set(F.I.map((q) => q.i)); F.k.clear(); fehler = new Set(); wahl = null; F.lege(); draw(); };
  const passt = (it, z) => { if (!z || !F.zu.has(z.i)) return false; if (z.n !== it.n) { fehler.add(it.i); marke(z, 'falsch'); F.lege(); setTimeout(() => { if (F.k.get(z.i) === 'falsch') { marke(z); F.lege(); } }, 650); return false; } offen = offen.filter((q) => q !== it); F.zu.delete(z.i); marke(z, 'gut'); if (wahl === it) wahl = null; F.lege(); draw(); return true; };
  const over = (x, y) => { const z = x == null ? null : F.treffer(x, y); if (z === ueber) return; if (ueber && F.k.get(ueber.i) === 'ziel') marke(ueber); ueber = z; if (z && F.zu.has(z.i)) marke(z, 'ziel'); F.lege(); };
  const draw = () => { const n = F.I.length; kopf.replaceChildren(h('b', !n ? 'Dieses Bild hat noch keine Schilder.' : offen.length ? `${n - offen.length} von ${n}` : `${n - fehler.size} von ${n} auf Anhieb richtig`), ibtn('reset', 'Neu beginnen', los)); abl.replaceChildren(...offen.map((it) => { const c = h('button', { type: 'button', class: 'ka-chip' + (wahl === it ? ' an' : '') }, it.n); faZieh(c, { over, drop: (x, y) => passt(it, F.treffer(x, y)), tap: () => { wahl = wahl === it ? null : it; draw(); } }); return c; }), n && !offen.length ? h('button', { type: 'button', class: 'btn primary', onclick: los }, 'Noch einmal') : ''); };
  faTipp(F.svg, (e) => { if (wahl) passt(wahl, F.treffer(e.clientX, e.clientY)); }); box.append(h('div', { class: 'mt-stage' }, F.svg), h('div', { class: 'bs-unten' }, kopf, abl)); los();
}

/* ----- Üben ----- */
function bsUeben(box, own, X) {
  const B = bsKnopf(X, own); if (B.L.length < 4) { box.append(h('p', { class: 'mt-leer' }, 'Zum Üben braucht das Bild mindestens vier Schilder.')); return; }
  const F = bsFlaeche(B, { frage: false }); X.off = () => F.ende(); let sel = null, zul = []; const alle = () => { F.zu = new Set(F.I.map((q) => q.i)); F.k.clear(); };
  const make = (lv) => {
    let q; do q = mtPick(F.I); while (zul.includes(q.i)); zul = zul.concat(q.i).slice(-Math.min(6, Math.floor(F.I.length / 2))); alle(); sel = null; const show = () => { F.k.clear(); F.k.set(q.i, 'gut'); F.zu.delete(q.i); F.lege(); };
    if (lv === 2) { F.lege(); return { q: ['Wo ist: ', h('b', q.n), '?'], get: () => sel, ok: (v) => { const g = v === q || v.n === q.n; if (!g) { F.k.set(v.i, 'falsch'); F.lege(); setTimeout(() => { if (F.k.get(v.i) === 'falsch') { F.k.delete(v.i); F.lege(); } }, 700); } sel = null; return g; }, sol: ' ', show }; }
    F.k.set(q.i, 'frage'); F.lege(); const and = [...new Set(F.I.filter((p) => p.n !== q.n).map((p) => p.n))]; return lv === 1 ? { q: 'Was ist das?', a: q.n, choices: faMisch([q.n, ...faMisch(and).slice(0, 3)]), sol: q.n, show } : { q: 'Was ist das?', a: q.n, text: true, ok: (v) => faGleich(v, q.n), sol: q.n, show };
  };
  const Q = mtQuiz('bild', make); faTipp(F.svg, (e) => { const T = Q.task(); if (!T.get || Q.isDone()) return; sel = F.treffer(e.clientX, e.clientY); if (sel) Q.querySelector('.btn.primary').click(); }); box.append(h('div', { class: 'mt-stage' }, F.svg), Q);
}
async function bsDruck(B, art) {
  const F = bsFlaeche(B, { lauf: false, frage: false }), t = h('div', { class: 'ka-tmp', 'data-theme': 'light', style: 'height:711px;color:#111' }, F.svg); F.svg.style.height = '711px'; F.svg.style.color = '#111'; F.svg.classList.add('druck'); if (art !== 'voll') F.zu = new Set(F.I.map((q) => q.i)); F.lege(); document.body.append(t); const c = await mtBild(F.svg, '#fff', 2.2); t.remove();
  printSheet([h('div', { class: 'ka-druck' }, h('div', { class: 'ka-dk' }, h('b', B.n), h('span', 'Name:'), h('span', 'Datum:')), c, art === 'woerter' ? h('p', { class: 'bs-woerter' }, faMisch(F.I.map((q) => q.n)).join(' · ')) : null)], true);
}
bus.on('docs', () => { bsLaden(); });
fachTool({ id: 'beschriften', name: 'Beschriften', icon: 'schild', versteckt: true, views: [['zeigen', 'Zeigen', bsZeigen], ['ziehen', 'Zuordnen', bsZiehen], ['ueben', 'Üben', bsUeben]] });
bsBereit = bsLaden();
