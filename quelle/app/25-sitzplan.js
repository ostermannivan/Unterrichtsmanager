/* ---------- Runde 5: Sitzplan mit Tischen, Farben, Regeln und Automatik ---------- */
Object.assign(ICONS, {
  print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
  pin: '<path d="M9 3.5h6l-1 6 3.5 3.5h-11L10 9.5z"/><path d="M12 13v7.5"/>',
  rules: '<path d="M4 6.5h9M4 12h7M4 17.5h9"/><path d="M15.5 6l1.8 1.8L21 4M15.5 16.5l5 5M20.5 16.5l-5 5"/>',
  magic: '<path d="M4 20 15 9M13 7l4 4"/><path d="M18 3v3M16.5 4.5h3M20 9v2M19 10h2M10 3v2M9 4h2"/>',
  widgets: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2"/><rect x="13" y="13" width="7.5" height="7.5" rx="2"/>',
  save: '<path d="M5 3.5h11l3.5 3.5v13.5H5z"/><path d="M8 3.5v5h7v-5M8 20.5v-6h8v6"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-.9.7-1.6 1.7-1.6H17a3.5 3.5 0 0 0 3.5-3.5c0-4.3-3.8-7.6-8.5-7.6z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor" stroke="none"/><circle cx="10.5" cy="7.3" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="7.8" r="1.2" fill="currentColor" stroke="none"/>',
  letter: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  tally: '<path d="M6 4v16M10 4v16M14 4v16M18 4v16M3.5 16 20.5 8"/>',
});

const SP_W = 1000, SP_H = 680, SP_CW = 92, SP_CH = 70;
const SP_LAYOUTS = [['einzel', 'Einzeltische'], ['paare', 'Zweiertische'], ['reihen', 'Reihen'], ['g4', 'Vierertische'], ['g6', 'Sechsertische'], ['u', 'U-Form'], ['kreis', 'Stuhlkreis']];
const SP_RULES = { apart: 'sitzt nicht neben', together: 'sitzt neben', front: 'sitzt vorne', back: 'sitzt hinten', alone: 'sitzt allein' };
const SP_TABLE = ['#CFE3CF', '#F6DDB3', '#D3DDF2', '#F4CCCB', '#E2D5EE', '#CDE7F5', '#F7D3E3', '#E9E2C9', '#D2EEDF'];

/* Plätze für eine Tischform erzeugen (mindestens n Plätze) */
/* Wer sitzt neben wem? Nebeneinander in einer Reihe oder am selben Gruppentisch */
const spAdj = (a, b) => { const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]); return (dy <= SP_CH * 0.6 && dx <= SP_CW + 24) || (dx <= SP_CW + 24 && dy <= SP_CH + 12); };
const spNear = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 175;
/* Rang von vorne (0) bis hinten (1) über alle Plätze */
/* Tiefe 0 = vorne; vorne ist unten an der Tafel */
function spDepth(list) {
  const ys = [...new Set(list.map((p) => Math.round(p[1] / 20) * 20))].sort((a, b) => a - b);
  return (p) => 1 - (ys.length < 2 ? 0 : Math.max(0, ys.indexOf(Math.round(p[1] / 20) * 20)) / (ys.length - 1));
}
/* Tische = zusammenhängende Plätze, für die Farbe »nach Tisch« */
function spClusters(points) {
  const id = points.map((_, i) => i), find = (i) => (id[i] === i ? i : (id[i] = find(id[i])));
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) if (spAdj(points[i], points[j])) id[find(i)] = find(j);
  const map = {}, out = []; points.forEach((_, i) => { const r = find(i); if (!(r in map)) map[r] = Object.keys(map).length; out.push(map[r]); }); return out;
}
function spSitz(m) {
  const z = m.sitz; z.pos = z.pos || {}; z.seats = z.seats || []; z.farben = z.farben || {}; z.pin = z.pin || {}; z.rules = z.rules || []; z.saved = z.saved || []; z.colorMode = z.colorMode || 'bunt';
  /* Alte Pläne einmalig ins Raster legen */
  if (!z.grid) {
    const r = spToGrid(z.seats, z.pos); z.seats = r.seats; Object.keys(z.pos).forEach((k) => delete z.pos[k]); Object.assign(z.pos, r.pos);
    (z.saved || []).forEach((pl) => { const q = spToGrid(pl.seats, pl.pos); pl.seats = q.seats; pl.pos = q.pos; });
    z.grid = 1;
    try { if (Vault.open()) Vault.save(); } catch (e) { /* später */ }
  }
  return z;
}
/* Kartenfarbe je nach Einstellung */
function spColors(c, m) {
  const z = spSitz(m), placed = c.students.filter((s) => z.pos[s.id]), out = {};
  const cl = z.colorMode === 'tisch' ? spClusters(placed.map((s) => z.pos[s.id])) : null;
  c.students.forEach((s) => { out[s.id] = z.colorMode === 'schlicht' ? z.one || '#8E8E93' : avaColor(s.name); });
  if (cl) placed.forEach((s, i) => { out[s.id] = SP_TABLE[cl[i] % SP_TABLE.length]; });
  Object.keys(z.farben).forEach((k) => { if (z.farben[k]) out[k] = z.farben[k]; });
  return out;
}
const spInk = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#fff'; const v = parseInt(m[1], 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255; return 0.299 * r + 0.587 * g + 0.114 * b > 165 ? '#1d1d1f' : '#fff'; };
/* Nur Namen, Farben und Tische: so erscheint der Plan an der Tafel und beim Drucken */
function spRoomStatic(c, m, cls) {
  const z = spSitz(m), col = spColors(c, m);
  return h('div', { class: cls || 'sp-room' }, h('div', { class: 'sp-board' }, 'Tafel'), z.seats.map((p) => h('i', { class: 'sp-seat', style: `left:${p[0]}px;top:${p[1]}px` })),
    c.students.filter((s) => z.pos[s.id]).map((s) => { const el = spCardEl(s, col[s.id]); el.style.left = z.pos[s.id][0] + 'px'; el.style.top = z.pos[s.id][1] + 'px'; return el; }));
}
/* Regeln prüfen */
function spRuleOk(r, pos, depth) {
  const a = pos[r.a], b = r.b ? pos[r.b] : null; if (!a || (['apart', 'together'].includes(r.t) && !b)) return null;
  if (r.t === 'apart') return !spAdj(a, b);
  if (r.t === 'together') return spAdj(a, b);
  if (r.t === 'front') return depth(a) <= 0.34;
  if (r.t === 'back') return depth(a) >= 0.66;
  if (r.t === 'alone') return !Object.keys(pos).some((k) => k !== r.a && spAdj(a, pos[k]));
  return null;
}
/* Automatisch setzen: Regeln zuerst, sonst zufällig; festgehaltene Plätze bleiben */
function spAuto(c, z) {
  const ids = c.students.map((s) => s.id), pinned = ids.filter((k) => z.pin[k] && z.pos[k]), free = ids.filter((k) => !pinned.includes(k));
  const pinPts = pinned.map((k) => z.pos[k]);
  const seats = z.seats.filter((p) => !pinPts.some((q) => Math.abs(q[0] - p[0]) < 30 && Math.abs(q[1] - p[1]) < 30));
  if (seats.length < free.length) return { err: 'Es gibt ' + seats.length + ' freie Plätze für ' + free.length + ' Kinder. Bitte eine Tischform wählen oder Plätze hinzufügen.' };
  const depth = spDepth(z.seats.length ? z.seats : seats), rules = z.rules.filter((r) => ids.includes(r.a) && (!r.b || ids.includes(r.b)));
  const W = { apart: 10, together: 8, front: 6, back: 6, alone: 6 };
  const cost = (asg) => {
    const pos = {}; pinned.forEach((k) => (pos[k] = z.pos[k])); free.forEach((k, i) => (pos[k] = seats[asg[i]]));
    let x = 0;
    rules.forEach((r) => {
      const ok = spRuleOk(r, pos, depth); if (ok !== false) { if (ok && r.t === 'apart' && spNear(pos[r.a], pos[r.b])) x += 2; return; }
      x += W[r.t];
      if (r.t === 'together') x += Math.hypot(pos[r.a][0] - pos[r.b][0], pos[r.a][1] - pos[r.b][1]) / 200;
      if (r.t === 'front') x += depth(pos[r.a]) * 4;
      if (r.t === 'back') x += (1 - depth(pos[r.a])) * 4;
    });
    asg.forEach((si) => { x += depth(seats[si]) * 0.05; });
    return x;
  };
  let best = null, bestC = Infinity;
  for (let run = 0; run < 6; run++) {
    const order = shuffled(seats.map((_, i) => i)), asg = order.slice(0, free.length), spare = order.slice(free.length);
    if (!asg.length) { best = []; break; }
    let cur = cost(asg), T = 3;
    for (let it = 0; it < 4000; it++) {
      const i = Math.floor(Math.random() * asg.length); let undo;
      if (spare.length && Math.random() < 0.3) { const j = Math.floor(Math.random() * spare.length); [asg[i], spare[j]] = [spare[j], asg[i]]; undo = () => { [asg[i], spare[j]] = [spare[j], asg[i]]; }; }
      else { const j = Math.floor(Math.random() * asg.length); [asg[i], asg[j]] = [asg[j], asg[i]]; undo = () => { [asg[i], asg[j]] = [asg[j], asg[i]]; }; }
      const nc = cost(asg);
      if (nc <= cur || Math.random() < Math.exp((cur - nc) / T)) cur = nc; else undo();
      T *= 0.9988;
    }
    if (cur < bestC) { bestC = cur; best = asg.slice(); }
  }
  free.forEach((k, i) => { z.pos[k] = seats[best[i]].slice(); });
  const bad = rules.filter((r) => spRuleOk(r, z.pos, depth) === false);
  return { bad, n: rules.length };
}
const spRuleText = (c, r) => { const nm = (id) => { const s = c.students.find((x) => x.id === id); return s ? s.name : '?'; }; return nm(r.a) + ' ' + SP_RULES[r.t] + (r.b ? ' ' + nm(r.b) : ''); };

async function spRulesDialog(c, m, preA) {
  const z = spSitz(m), list = h('div', { class: 'sp-rlist' }), ids = new Set(c.students.map((s) => s.id));
  z.rules = z.rules.filter((r) => ids.has(r.a) && (!r.b || ids.has(r.b)));
  if (c.students.length < 1) return toast('Die Klasse hat noch keine Namen.');
  const depth = spDepth(z.seats.length ? z.seats : Object.values(z.pos));
  const opts = () => c.students.map((s) => h('option', { value: s.id }, s.name));
  const a = h('select', { class: 'inp', id: 'spRA', 'aria-label': 'Wer' }, opts()), b = h('select', { class: 'inp', id: 'spRB', 'aria-label': 'Neben wem' }, opts());
  if (preA) a.value = preA; if (c.students[1]) b.value = c.students[a.value === c.students[0].id ? 1 : 0].id;
  let t = 'apart';
  const typ = seg(Object.entries(SP_RULES).map(([k, l]) => [k, l.replace('sitzt ', '')]), t, (v) => { t = v; b.style.display = ['apart', 'together'].includes(v) ? '' : 'none'; });
  const paint = () => list.replaceChildren(...(z.rules.length ? z.rules.map((r) => { const ok = spRuleOk(r, z.pos, depth); return h('div', { class: 'sp-rule' + (ok === false ? ' bad' : ok ? ' ok' : '') }, h('span', { class: 'sp-rdot' }), h('span', spRuleText(c, r)), ibtn('x', 'Regel löschen', () => { z.rules = z.rules.filter((x) => x !== r); Vault.save(); paint(); })); }) : [h('p', { class: 'hint' }, 'Noch keine Regeln. Zum Beispiel: Wer nicht nebeneinander sitzen soll, wer vorne sitzen soll oder wer allein besser arbeitet.')]));
  const add = () => {
    const pair = ['apart', 'together'].includes(t);
    if (pair && a.value === b.value) return toast('Bitte zwei verschiedene Kinder wählen.');
    const r = { id: uid(), t, a: a.value, b: pair ? b.value : null };
    if (z.rules.some((x) => x.t === r.t && ((x.a === r.a && x.b === r.b) || (pair && x.a === r.b && x.b === r.a)))) return toast('Diese Regel gibt es schon.');
    z.rules.push(r); Vault.save(); paint();
  };
  paint();
  await Dialog.open({ title: 'Regeln für den Sitzplan', wide: true, body: [list, h('div', { class: 'sp-radd' }, a, typ, b, h('button', { type: 'button', class: 'btn primary', id: 'spRAdd', onclick: add }, icon('plus', 18), 'Regel hinzufügen')),
    h('p', { class: 'hint' }, 'Grün: erfüllt, rot: im aktuellen Plan verletzt. »Automatisch setzen« sucht einen Plan, der möglichst alle Regeln erfüllt. Die Regeln stehen nur in deiner Mappe und erscheinen nie an der Tafel.')],
  buttons: [{ label: 'Fertig', value: true, primary: true }] });
}

/* Drucken: ein eigenes Blatt, alles andere wird beim Drucken ausgeblendet */
function spPrint(c, m) { printSheet([h('h1', 'Sitzplan ' + c.name), h('p', 'Stand: ' + new Date().toLocaleDateString('de-DE')), h('div', { class: 'ps-room' }, spRoomStatic(c, m, 'sp-room print'))], true); }

/* Sitzplan bearbeiten: Tische, Plätze, Farben, Regeln */
function spEditor(body, c) {
  const m = mpData(c.id); if (!m) { body.append(h('div', { class: 'mp-scroll' }, mpTitle(c), mpCard('Sitzplan', [mpRow('lock', 'Das Notenbuch ist gesperrt', 'Der Sitzplan liegt geschützt im Notenbuch. Zum Entsperren antippen', () => Mappe.open('noten'))]))); return; }
  const z = spSitz(m), pos = z.pos;
  Object.keys(pos).forEach((k) => { if (!c.students.find((s) => s.id === k)) delete pos[k]; });
  let edit = false;
  const room = h('div', { class: 'sp-room' }), shelf = h('div', { class: 'sp-shelf' }), wrap = h('div', { class: 'sp-wrap' }, room), info = h('div', { class: 'sp-info' });
  let scale = 1;
  const fit = () => { const w = wrap.clientWidth - 2, hh = wrap.clientHeight - 2; if (!w || !hh) return; scale = Math.min(w / SP_W, hh / SP_H); room.style.transform = `scale(${scale})`; room.style.left = Math.max(0, (w - SP_W * scale) / 2) + 'px'; };
  const toRoom = (ev, offX, offY) => { const r2 = room.getBoundingClientRect(); return [(ev.clientX - r2.left) / scale - offX, (ev.clientY - r2.top) / scale - offY]; };
  /* Ziehen mit Finger, Stift oder Maus; kurzes Antippen öffnet das Menü */
  const dragger = (el, inRoom, onDrop, onTap) => {
    el.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return; e.preventDefault();
      const er = el.getBoundingClientRect(), offX = (e.clientX - er.left) / scale, offY = (e.clientY - er.top) / scale;
      const sx = e.clientX, sy = e.clientY; let moved = false;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      const pid = e.pointerId;
      const mv = (ev) => {
        if (ev.pointerId !== pid) return;
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        if (!moved) { moved = true; el.classList.add('drag'); if (!inRoom) { room.append(el); el.style.position = 'absolute'; } }
        const [x, y] = toRoom(ev, offX, offY); el.style.left = x + 'px'; el.style.top = y + 'px';
      };
      const up = (ev) => {
        if (ev.pointerId !== pid) return;
        window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); el.classList.remove('drag');
        if (!moved) { if (ev.type === 'pointerup' && onTap) onTap(); return; }
        const sr = shelf.getBoundingClientRect(), onShelf = ev.clientY > sr.top - 10 && ev.clientY < sr.bottom + 40 && ev.clientX > sr.left && ev.clientX < sr.right;
        const [x, y] = toRoom(ev, offX, offY); onDrop(onShelf ? null : spSnap([x, y]));
      };
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
    });
  };
  const snap = (p) => { let best = null, d = 48; z.seats.forEach((q) => { const dd = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dd < d) { d = dd; best = q; } }); return best ? best.slice() : p; };
  const same = (a, b) => a && b && Math.abs(a[0] - b[0]) < 6 && Math.abs(a[1] - b[1]) < 6;
  const personMenu = async (s) => {
    let col = z.farben[s.id] || spColors(c, m)[s.id], colSet = false;
    const pin = toggle('Platz festhalten (bleibt beim automatischen Setzen)', !!z.pin[s.id], (v) => { if (v) z.pin[s.id] = 1; else delete z.pin[s.id]; }, 'spPin');
    const rules = z.rules.filter((r) => r.a === s.id || r.b === s.id);
    const r = await Dialog.open({ title: s.name, body: [h('div', { class: 'field' }, h('span', 'Kartenfarbe'), colorPicker(col, (v) => { col = v; colSet = true; }, AVA.concat(SP_TABLE.slice(0, 5)))), pos[s.id] ? pin : null,
      rules.length ? h('div', { class: 'field' }, h('span', 'Regeln'), h('ul', { class: 'sp-rmini' }, rules.map((x) => h('li', spRuleText(c, x))))) : null],
      buttons: [pos[s.id] ? { label: 'Aus dem Raum nehmen', value: 'out' } : null, z.farben[s.id] ? { label: 'Farbe zurücksetzen', value: 'reset' } : null, { label: 'Regel hinzufügen', value: 'rule' }, { label: 'Fertig', value: 'ok', primary: true }].filter(Boolean) });
    if (r === 'out') { delete pos[s.id]; delete z.pin[s.id]; }
    else if (r === 'reset') delete z.farben[s.id];
    else if (colSet) z.farben[s.id] = col;
    Vault.save(); paint();
    if (r === 'rule') { await spRulesDialog(c, m, s.id); paint(); }
  };
  const toolsEl = h('div', { class: 'row wrap sp-tools' });
  const paint = () => {
    const col = spColors(c, m);
    const seatEls = z.seats.map((p, i) => {
      const el = h('i', { class: 'sp-seat' + (edit ? ' edit' : ''), style: `left:${p[0]}px;top:${p[1]}px` });
      if (edit) dragger(el, true, (np) => { const old = z.seats[i]; if (np && z.seats.some((q, j) => j !== i && same(q, np))) { paint(); return; } if (np) { z.seats[i] = np; Object.keys(pos).forEach((k) => { if (same(pos[k], old)) pos[k] = np.slice(); }); } else z.seats.splice(i, 1); Vault.save(); paint(); }, async () => { if (await Dialog.confirm('Diesen Platz entfernen?', 'Entfernen', true)) { z.seats.splice(i, 1); Vault.save(); paint(); } });
      return el;
    });
    const cards = c.students.filter((s) => pos[s.id]).map((s) => {
      const el = spCardEl(s, col[s.id]); el.style.left = pos[s.id][0] + 'px'; el.style.top = pos[s.id][1] + 'px';
      if (z.pin[s.id]) el.append(h('em', { class: 'sp-pin', title: 'Platz festgehalten' }, icon('pin', 13)));
      if (!edit) dragger(el, true, (np) => { const from = pos[s.id]; if (!np) { delete pos[s.id]; delete z.pin[s.id]; } else { const p = snap(np), other = c.students.find((x) => x.id !== s.id && same(pos[x.id], p)); if (other) pos[other.id] = from; pos[s.id] = p; } Vault.save(); paint(); }, () => personMenu(s));
      return el;
    });
    room.replaceChildren(h('div', { class: 'sp-board' }, 'Tafel'), ...(edit ? spGridCells() : []), ...seatEls, ...cards);
    room.classList.toggle('editing', edit);
    const rest = c.students.filter((s) => !pos[s.id]);
    shelf.replaceChildren(h('span', { class: 'mp-dim' }, edit ? 'Plätze rasten im Raster ein. Antippen entfernt einen Platz, oben kommen Tische dazu. Wer auf einem Platz sitzt, wandert mit.' : rest.length ? 'Noch ohne Platz (in den Raum ziehen):' : 'Alle haben einen Platz. Zum Entfernen eine Karte hierher ziehen.'),
      ...(edit ? [] : rest.map((s) => { const el = spCardEl(s, col[s.id]); dragger(el, false, (np) => { if (np) { const p = snap(np), other = c.students.find((x) => same(pos[x.id], p)); if (other) delete pos[other.id]; pos[s.id] = p; Vault.save(); } paint(); }, () => personMenu(s)); return el; })));
    const depth = spDepth(z.seats.length ? z.seats : Object.values(pos)), bad = z.rules.filter((r) => spRuleOk(r, pos, depth) === false).length;
    info.replaceChildren(...[h('span', { class: 'mp-dim' }, z.seats.length + ' Plätze · ' + Object.keys(pos).length + ' von ' + c.students.length + ' gesetzt · Karte antippen für Farbe, Regeln und Festhalten'), z.rules.length ? h('button', { type: 'button', class: 'sp-rbadge' + (bad ? ' bad' : ''), onclick: () => spRulesDialog(c, m).then(paint) }, bad ? bad + ' von ' + z.rules.length + ' Regeln verletzt' : 'Alle ' + z.rules.length + ' Regeln erfüllt') : null].filter(Boolean));
    toolsEl.replaceChildren(...(edit ? editTools() : mainTools()));
  };
  const auto = async () => {
    if (!c.students.length) return toast('Die Klasse hat noch keine Namen.');
    if (!z.seats.length) { if (Object.keys(pos).length >= c.students.length) z.seats = Object.values(pos).map((p) => p.slice()); else { z.layout = z.layout || 'paare'; z.seats = spLayout(z.layout, c.students.length); } }
    const res = spAuto(c, z); if (res.err) return toast(res.err);
    Vault.save(); paint();
    if (!res.n) toast('Zufällig gesetzt. Mit »Regeln« legst du fest, wer wo sitzen soll.');
    else if (!res.bad.length) toast('Alle ' + res.n + ' Regeln sind erfüllt.');
    else Dialog.open({ title: 'Nicht alle Regeln passen', body: [h('p', 'Mit diesen Tischen ließ sich nicht alles erfüllen:'), h('ul', res.bad.map((r) => h('li', spRuleText(c, r)))), h('p', { class: 'hint' }, 'Nochmal tippen probiert einen anderen Plan. Mehr Plätze oder eine andere Tischform helfen oft.')], buttons: [{ label: 'Okay', value: true, primary: true }] });
  };
  const layoutDialog = async () => {
    let kind = z.layout || 'paare';
    const r = await Dialog.open({ title: 'Tischform', wide: true, body: [h('div', { class: 'sp-lgrid' }, SP_LAYOUTS.map(([k, l]) => { const prev = h('div', { class: 'sp-lprev' }, spLayout(k, c.students.length || 24).map((p) => h('i', { style: `left:${(p[0] / SP_W) * 100}%;top:${(p[1] / SP_H) * 100}%` }))); return h('button', { type: 'button', class: 'sp-lopt' + (k === kind ? ' on' : ''), 'data-k': k, onclick: (e) => { kind = k; e.currentTarget.parentElement.querySelectorAll('.sp-lopt').forEach((x) => x.classList.toggle('on', x === e.currentTarget)); } }, prev, h('span', l)); })),
      h('p', { class: 'hint' }, 'Die Form ist nur der Anfang: Danach kannst du jeden Platz verschieben, Plätze entfernen und Tische ergänzen. »Tische und setzen« verteilt zusätzlich alle Kinder und beachtet deine Regeln.')],
    buttons: [{ label: 'Abbrechen', value: null }, { label: 'Übernehmen und anpassen', value: 'seats' }, { label: 'Tische und setzen', value: 'all', primary: true }] });
    if (!r) return;
    z.layout = kind; z.seats = spLayout(kind, Math.max(c.students.length, 1));
    if (r === 'all') { Object.keys(pos).forEach((k) => { if (!z.pin[k]) delete pos[k]; }); await auto(); } else { edit = true; Vault.save(); paint(); toast('Jetzt Plätze ziehen, antippen zum Entfernen oder Tische ergänzen. Zum Schluss »Fertig«.'); }
  };
  const colorDialog = async () => {
    let mode = z.colorMode, one = z.one || '#8E8E93';
    const r = await Dialog.open({ title: 'Farben im Sitzplan', body: [seg([['bunt', 'Bunt je Kind'], ['tisch', 'Nach Tisch'], ['schlicht', 'Eine Farbe']], mode, (v) => { mode = v; }),
      h('div', { class: 'field' }, h('span', 'Farbe bei »Eine Farbe«'), colorPicker(one, (v) => { one = v; }, ['#8E8E93', '#4F7A5C', '#6A5FC1', '#B85A3C', '#2F6FB5'].concat(PASTELL.slice(0, 6)))),
      h('p', { class: 'hint' }, 'Eine einzelne Karte antippen, um ihr eine eigene Farbe zu geben, z. B. für Dienste oder Förderung. Eigene Farben gelten vor dieser Einstellung.')],
    buttons: [Object.keys(z.farben).length ? { label: 'Eigene Farben löschen', value: 'clear', danger: true } : null, { label: 'Abbrechen', value: null }, { label: 'Übernehmen', value: 'ok', primary: true }].filter(Boolean) });
    if (r === 'clear') z.farben = {}; else if (r === 'ok') { z.colorMode = mode; z.one = one; } else return;
    Vault.save(); paint();
  };
  const plansDialog = async () => {
    const list = h('div', { class: 'sp-plans' });
    const pl = () => list.replaceChildren(...(z.saved.length ? z.saved.map((p) => h('div', { class: 'sp-plan' }, h('span', h('b', p.name), h('small', ' ' + new Date(p.at).toLocaleDateString('de-DE'))),
      h('button', { type: 'button', class: 'btn small', onclick: (e) => { Object.keys(pos).forEach((k) => delete pos[k]); Object.assign(pos, JSON.parse(JSON.stringify(p.pos))); z.seats = JSON.parse(JSON.stringify(p.seats || [])); z.layout = p.layout; Vault.save(); paint(); toast('Plan „' + p.name + '“ geladen'); const mo = e.target.closest('.modal'); if (mo && mo._close) mo._close(true); } }, 'Laden'),
      ibtn('trash', 'Plan löschen', () => { z.saved = z.saved.filter((x) => x !== p); Vault.save(); pl(); }))) : [h('p', { class: 'hint' }, 'Noch keine gespeicherten Pläne. Praktisch für verschiedene Räume, Arbeitsphasen oder Klassenarbeiten.')]));
    pl();
    await Dialog.open({ title: 'Gespeicherte Pläne', body: [list, h('button', { type: 'button', class: 'btn primary', onclick: async () => { const n = await Dialog.prompt('Name für diesen Plan', 'Plan ' + (z.saved.length + 1), { placeholder: 'z. B. Klassenarbeit, Fachraum' }); if (!n || !n.trim()) return; z.saved.push({ id: uid(), name: n.trim(), at: Date.now(), pos: JSON.parse(JSON.stringify(pos)), seats: JSON.parse(JSON.stringify(z.seats)), layout: z.layout }); Vault.save(); pl(); } }, icon('save', 18), 'Aktuellen Plan speichern'),
      h('p', { class: 'hint' }, 'Laden ersetzt den aktuellen Plan. Speichere ihn vorher, wenn du ihn behalten willst.')],
      buttons: [{ label: 'Schließen', value: true, primary: true }] });
  };
  const mainTools = () => [
    h('button', { type: 'button', class: 'btn small', onclick: layoutDialog }, icon('seat', 18), 'Tischform'),
    h('button', { type: 'button', class: 'btn small', id: 'spEdit', onclick: () => { edit = true; paint(); } }, icon('edit', 18), 'Tische anpassen'),
    h('button', { type: 'button', class: 'btn small primary', id: 'spAuto', onclick: auto }, icon('shuffle', 18), 'Automatisch setzen'),
    h('button', { type: 'button', class: 'btn small', onclick: () => { Store.set('sitz.show', c.id); Mode.set('unterricht', 'teams'); bus.emit('teams'); } }, icon('show', 18), 'An der Tafel zeigen'),
    h('button', { type: 'button', class: 'btn small', title: 'Mehr', 'aria-label': 'Weitere: Regeln, Farben, Pläne, Drucken, Leeren', onclick: (e) => mpPop(e.currentTarget, [
      ['rules', 'Regeln' + (z.rules.length ? ' (' + z.rules.length + ')' : ''), () => spRulesDialog(c, m).then(paint)],
      ['palette', 'Farben', colorDialog],
            ['save', 'Gespeicherte Pläne', plansDialog],
      ['print', 'Drucken', () => spPrint(c, m)],
      ['trash', 'Alle Karten herausnehmen', async () => { if (await Dialog.confirm('Alle Karten aus dem Raum nehmen? Die Tische bleiben.', 'Leeren', true)) { Object.keys(pos).forEach((k) => delete pos[k]); z.pin = {}; Vault.save(); paint(); } }, true]]) }, icon('more', 18))];
  const addSeats = (cells) => { const at = spFreeSpot(z.seats, cells); if (!at) return toast('Im Raster ist dafür kein Platz mehr frei.'); cells.forEach(([dc, dr]) => z.seats.push(spCell(at[0] + dc, at[1] + dr))); Vault.save(); paint(); };
  const editTools = () => [
    h('button', { type: 'button', class: 'btn small', onclick: () => addSeats([[0, 0]]) }, icon('plus', 18), 'Einzelplatz'),
    h('button', { type: 'button', class: 'btn small', onclick: () => addSeats([[0, 0], [1, 0]]) }, icon('plus', 18), 'Zweiertisch'),
    h('button', { type: 'button', class: 'btn small', onclick: () => addSeats([[0, 0], [1, 0], [0, 1], [1, 1]]) }, icon('plus', 18), 'Vierertisch'),
    h('button', { type: 'button', class: 'btn small', onclick: layoutDialog }, icon('seat', 18), 'Andere Tischform'),
    h('button', { type: 'button', class: 'btn small', onclick: async () => { if (await Dialog.confirm('Alle Tische entfernen? Die Karten bleiben, wo sie sind.', 'Entfernen', true)) { z.seats = []; Vault.save(); paint(); } } }, icon('trash', 18), 'Alle Tische weg'),
    h('button', { type: 'button', class: 'btn small primary', onclick: () => { edit = false; paint(); } }, icon('check', 18), 'Fertig')];
  body.append(h('div', { class: 'mp-col' }, mpTitle(c, toolsEl), info, wrap, shelf));
  paint(); requestAnimationFrame(fit); new ResizeObserver(fit).observe(wrap);
}

/* ---------- Übersicht als Widgets, frei zusammenstellbar ---------- */
const MP_WIDGETS = [
  ['jetzt', 'Aktueller Unterricht'], ['heute', 'Mein Tag (Stundenplan)'], ['faellig', 'Heute fällig'], ['briefe', 'Elternbriefe fällig'], ['erinnerungen', 'Erinnerungen dieser Klasse'],
  ['noten', 'Auffällige Noten'], ['striche', 'Strichliste'], ['checklisten', 'Offene Checklisten'], ['notiz', 'Notiz zur Klasse'], ['sitzplan', 'Sitzplan'],
];
const MP_WDEF = ['jetzt', 'heute', 'faellig', 'briefe', 'erinnerungen', 'noten', 'striche', 'checklisten', 'notiz'];
function mpWidgetCfg() {
  const st = Store.get('mp.widgets', null), known = MP_WIDGETS.map((w) => w[0]);
  if (!Array.isArray(st)) return known.map((id) => ({ id, on: MP_WDEF.includes(id) }));
  const out = st.filter((x) => known.includes(x.id)); known.forEach((id) => { if (!out.some((x) => x.id === id)) out.push({ id, on: false }); }); return out;
}

/* ---------- Beim Öffnen der Mappe zeigen, was heute fällig ist (nie im Unterricht, wo die Klasse mitliest) ---------- */
const Faellig = {
  count() { try { return orgUpcoming().items.filter((x) => x.hot || x.d <= isoToday()).length + (Vault.open() && typeof Briefe !== 'undefined' ? Briefe.due().length : 0); } catch (e) { return 0; } },
  check() {
    const n = this.count();
    try { if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (e) { /* egal */ }
    if (!n || Mode.cur !== 'mappe' || Store.get('faellig.seen', '') === isoToday()) return;
    Store.set('faellig.seen', isoToday());
  },
};
bus.on('vault', () => setTimeout(() => Faellig.check(), 400));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(() => Faellig.check(), 400); });
setTimeout(() => Faellig.check(), 1500);

