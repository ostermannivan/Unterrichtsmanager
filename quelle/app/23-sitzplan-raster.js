/* ===================== v34: Sitzplan im Raster, Tafel unten ===================== */
/* Raster: 10 Spalten, 8 Reihen. Reihe 7 ist vorne an der Tafel (unten). */
const SP_GC = 10, SP_GR = 8, SP_GX0 = 20, SP_PX = 96, SP_GY0 = 12, SP_PY = 74;
const spCell = (c, r) => [SP_GX0 + c * SP_PX, SP_GY0 + r * SP_PY];
const spCellOf = (p) => [clamp(Math.round((p[0] - SP_GX0) / SP_PX), 0, SP_GC - 1), clamp(Math.round((p[1] - SP_GY0) / SP_PY), 0, SP_GR - 1)];
function spSnap(p) { const [c, r] = spCellOf(p); return spCell(c, r); }
function spGridCells() {
  const out = [];
  for (let r = 0; r < SP_GR; r++) for (let c = 0; c < SP_GC; c++) { const [x, y] = spCell(c, r); out.push(h('i', { class: 'sp-cell', style: `left:${x}px;top:${y}px` })); }
  return out;
}
/* Freie Stelle für einen neuen Tisch suchen, von hinten links an */
function spFreeSpot(seats, cells) {
  const used = new Set(seats.map((p) => spCellOf(p).join(',')));
  for (let r = 0; r < SP_GR; r++) for (let c = 0; c < SP_GC; c++) {
    if (cells.every(([dc, dr]) => c + dc < SP_GC && r + dr < SP_GR && !used.has(c + dc + ',' + (r + dr)))) return [c, r];
  }
  return null;
}
/* Reihen von vorne nach hinten: mit Abstand, wenn genug Platz ist */
const spRows = (need, gap) => { const a = []; if (gap && need * 2 - 1 <= SP_GR) { for (let i = 0; i < need; i++) a.push(SP_GR - 1 - 2 * i); } else { for (let i = 0; i < Math.min(need, SP_GR); i++) a.push(SP_GR - 1 - i); } return a; };
spLayout = function (kind, n) {
  n = Math.max(1, n || 1);
  const out = [], add = (c, r) => out.push(spCell(c, r));
  if (kind === 'einzel') { /* versetzt wie bei einer Klassenarbeit */
    spRows(Math.ceil(n / 5), true).forEach((r, i) => { for (let c = i % 2; c < SP_GC; c += 2) add(c, r); });
  } else if (kind === 'paare') {
    const pairs = [[0, 1], [4, 5], [8, 9]];
    spRows(Math.ceil(n / 6), true).forEach((r) => pairs.forEach(([a, b]) => { add(a, r); add(b, r); }));
  } else if (kind === 'reihen') {
    const cols = [0, 1, 2, 3, 6, 7, 8, 9];
    spRows(Math.ceil(n / 8), Math.ceil(n / 8) <= 4).forEach((r) => cols.forEach((c) => add(c, r)));
  } else if (kind === 'g4') {
    const tc = [[0, 1], [4, 5], [8, 9]], tr = [[6, 7], [3, 4], [0, 1]], tables = Math.min(9, Math.ceil(n / 4));
    for (let t = 0; t < tables; t++) { const [a, b] = tc[t % 3], [r1, r2] = tr[Math.floor(t / 3)]; add(a, r2); add(b, r2); add(a, r1); add(b, r1); }
  } else if (kind === 'g6') {
    const tc = [[0, 1], [4, 5], [8, 9]], tr = [[5, 6, 7], [1, 2, 3]], tables = Math.min(6, Math.ceil(n / 6));
    for (let t = 0; t < tables; t++) { const [a, b] = tc[t % 3]; tr[Math.floor(t / 3)].slice().reverse().forEach((r) => { add(a, r); add(b, r); }); }
  } else if (kind === 'kreis') {
    [[2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [1, 1], [8, 1], [0, 2], [9, 2], [0, 3], [9, 3], [0, 4], [9, 4], [0, 5], [9, 5], [1, 6], [8, 6], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7]].forEach(([c, r]) => add(c, r));
    if (n > out.length) [[3, 3], [4, 3], [5, 3], [6, 3], [3, 4], [4, 4], [5, 4], [6, 4]].forEach(([c, r]) => add(c, r));
  } else if (kind === 'o') {
    for (let c = 0; c < SP_GC; c++) { add(c, 0); add(c, SP_GR - 1); }
    for (let r = 1; r < SP_GR - 1; r++) { add(0, r); add(SP_GC - 1, r); }
  } else { /* U-Form: offen zur Tafel */
    for (let r = SP_GR - 1; r >= 1; r--) add(0, r);
    for (let c = 0; c < SP_GC; c++) add(c, 0);
    for (let r = 1; r < SP_GR; r++) add(SP_GC - 1, r);
    if (n > out.length) for (let r = 2; r <= 5; r++) for (let c = 3; c <= 6; c++) add(c, r);
  }
  const seen = new Set();
  return out.filter((p) => { const k = p.join(','); if (seen.has(k)) return false; seen.add(k); return true; });
};
/* Vorne ist jetzt unten an der Tafel */
spDepth = ((orig) => function (list) { const d = orig(list); return (p) => 1 - d(p); })(spDepth);

/* Alte Pläne (Tafel oben, frei gesetzt) einmalig umrechnen: spiegeln und ins Raster legen */
function spToGrid(seats, pos) {
  const used = new Set(), map = new Map();
  const place = (p) => {
    const [c0, r0] = spCellOf([p[0], 666 - p[1]]);
    let best = null, bd = Infinity;
    for (let r = 0; r < SP_GR; r++) for (let c = 0; c < SP_GC; c++) { if (used.has(c + ',' + r)) continue; const d = Math.abs(c - c0) * 1.01 + Math.abs(r - r0); if (d < bd) { bd = d; best = [c, r]; } }
    if (!best) best = [c0, r0];
    used.add(best.join(',')); return spCell(best[0], best[1]);
  };
  const ns = (seats || []).map((p) => { const q = place(p); map.set(p, q); return q; });
  const np = {};
  Object.keys(pos || {}).forEach((k) => {
    const p = pos[k], hit = (seats || []).find((q) => Math.abs(q[0] - p[0]) < 6 && Math.abs(q[1] - p[1]) < 6);
    np[k] = hit ? map.get(hit).slice() : place(p);
  });
  return { seats: ns, pos: np };
}
spSitz = ((orig) => function (m) {
  const z = orig(m);
  if (!z.grid) {
    const r = spToGrid(z.seats, z.pos); z.seats = r.seats; Object.keys(z.pos).forEach((k) => delete z.pos[k]); Object.assign(z.pos, r.pos);
    (z.saved || []).forEach((pl) => { const q = spToGrid(pl.seats, pl.pos); pl.seats = q.seats; pl.pos = q.pos; });
    z.grid = 1;
    try { if (Vault.open()) Vault.save(); } catch (e) { /* später */ }
  }
  return z;
})(spSitz);

