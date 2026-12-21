/* ===== Wischgesten wie in den Listen von iOS ===== */
/* Nach links wischen zeigt die Aktionen rechts (z. B. Löschen), nach rechts wischen die Aktionen links (z. B. Erledigt).
   Ganz durchwischen löst die äußerste Aktion aus. Am Mac geht es auch mit zwei Fingern auf dem Trackpad oder durch Ziehen mit der Maus. */
const SW_COL = { red: '#FF3B30', green: '#34C759', orange: '#FF9500', blue: '#007AFF', purple: '#AF52DE', grey: '#8E8E93', teal: '#30B0C7' };
const SW_BTN = 74;
const swW = (a) => Math.max(SW_BTN, Math.ceil(a.label.length * 7.4) + 20);
let kmSwCur = null;
function kmSwCloseAll(except) { if (kmSwCur && kmSwCur.wrap !== except) kmSwCur.close(); }
(() => {
  document.addEventListener('pointerdown', (e) => { if (kmSwCur && !kmSwCur.wrap.contains(e.target)) kmSwCur.close(); }, true);
  document.addEventListener('scroll', () => { if (kmSwCur && !kmSwCur.drag()) kmSwCur.close(); }, true);
})();

/* ---------- Rechtsklick (Mac) bzw. Zwei-Finger-Tipp: Menü mit den Aktionen des Elements ----------
   Ein Element meldet seine Aktionen über el._ctx = () => [Menüeinträge wie bei kmMenu]. */
function kmCtx(el, fn) { el._ctx = fn; return el; }
function kmCtxMenu(x, y, items) {
  const a = h('div', { style: `position:fixed;left:${x}px;top:${y - 8}px;width:0;height:0` }); document.body.append(a);
  kmMenu(a, items); setTimeout(() => a.remove(), 0);
}
document.addEventListener('contextmenu', (e) => {
  const t = e.target; if (!t.closest || t.closest('input, textarea, select, [contenteditable="true"]')) return;
  let el = t; while (el && el !== document.body && !el._ctx) el = el.parentElement;
  if (!el || !el._ctx) return;
  const items = el._ctx(); if (!items || !items.filter((x) => x && !x.sep).length) return;
  e.preventDefault(); kmSwCloseAll(); kmCtxMenu(e.clientX, e.clientY, items);
});

function toastUndo(msg, undo, ms = 6000) {
  let gone = false;
  const t = h('div', { class: 'toast toast-u' }, h('span', msg));
  const b = h('button', { type: 'button', class: 'toast-ub', onclick: () => { if (gone) return; gone = true; t.remove(); undo(); } }, icon('undo', 16), 'Rückgängig');
  t.append(b);
  const box = $('#toasts'); [...box.querySelectorAll('.toast-u')].forEach((x) => x.remove());
  box.append(t);
  setTimeout(() => { gone = true; t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}

/* row: das Element der Zeile; opt.lead/opt.trail: [{ label, icon, color, run, full, destructive }]
   Die erste Aktion steht jeweils außen und wird beim Durchwischen ausgelöst (wenn full nicht false ist). */
function kmSwipe(row, opt = {}) {
  const lead = (opt.lead || []).filter(Boolean), trail = (opt.trail || []).filter(Boolean);
  if (!lead.length && !trail.length) return row;
  if (!Store.get('sw.tip', false)) { Store.set('sw.tip', true); setTimeout(() => toast('Neu: Zeilen in der Mappe nach links oder rechts wischen, zum Beispiel zum Löschen oder Abhaken.', 6500), 900); }
  const front = h('div', { class: 'km-sw-f' }, row);
  const mk = (a, first) => h('button', { type: 'button', class: 'km-swa' + (first ? ' first' : ''), style: `--sc:${SW_COL[a.color] || a.color};--w:${swW(a)}px;--g:${swW(a)}`, 'aria-label': a.label, tabindex: -1, onclick: (e) => { e.stopPropagation(); fire(a); } }, h('span', { class: 'km-swi' }, icon(a.icon, 21), h('small', a.label)));
  const L = h('div', { class: 'km-sw-l' }, lead.map((a, i) => mk(a, i === 0)));
  const R = h('div', { class: 'km-sw-r' }, trail.map((a, i) => mk(a, i === 0)).reverse());
  const wrap = h('div', { class: 'km-swipe' + (opt.cls ? ' ' + opt.cls : '') }, L, R, front);
  /* Rechtsklick: dieselben Aktionen als Menü (siehe kmCtxMenu) */
  wrap._ctx = () => [
    ...(opt.ctx || []).map((a) => ({ icon: a.icon, label: a.label, fn: a.run })),
    ...(opt.ctx && opt.ctx.length ? [{ sep: true }] : []),
    ...lead.map((a) => ({ icon: a.icon, label: a.label, fn: a.run })),
    ...trail.filter((a) => !a.destructive).map((a) => ({ icon: a.icon, label: a.label, fn: a.run })),
    ...(trail.some((a) => a.destructive) ? [{ sep: true }] : []),
    ...trail.filter((a) => a.destructive).map((a) => ({ icon: a.icon, label: a.label, fn: a.run, danger: true }))];
  let x = 0, sx = 0, sy = 0, base = 0, mode = null, pid = null, wasOpen = false, lastX = 0, lastT = 0, vel = 0, eat = false, wheelT = null, busy = false;
  const W = () => front.offsetWidth || 320;
  const openW = (dir) => (dir > 0 ? lead : trail).reduce((t, a) => t + swW(a), 0);
  const canFull = (dir) => { const a = dir > 0 ? lead[0] : trail[0]; return a && a.full !== false; };
  const isFull = () => x !== 0 && canFull(x) && Math.abs(x) > W() * 0.55;
  const set = (nx, anim) => {
    x = nx;
    const tr = anim ? 'transform .28s cubic-bezier(.2,.8,.2,1)' : 'none', wt = anim ? 'width .28s cubic-bezier(.2,.8,.2,1)' : 'none';
    front.style.transition = tr; L.style.transition = wt; R.style.transition = wt;
    front.style.transform = x ? `translateX(${x}px)` : '';
    L.style.width = Math.max(0, x) + 'px'; R.style.width = Math.max(0, -x) + 'px';
    wrap.classList.toggle('sw-l', x > 0); wrap.classList.toggle('sw-r', x < 0);
    const f = isFull();
    if (f !== wrap.classList.contains('sw-full')) { wrap.classList.toggle('sw-full', f); if (f && navigator.vibrate) try { navigator.vibrate(8); } catch (e) { /* kein Vibrieren */ } }
  };
  const api = { wrap, close: () => { set(0, true); if (kmSwCur === api) kmSwCur = null; }, drag: () => mode === 'h' || wheelT != null };
  const clamp = (nx) => {
    if (nx > 0 && !lead.length) nx = 0;
    if (nx < 0 && !trail.length) nx = 0;
    const lim = W() - 16, ow = openW(Math.sign(nx));
    if (!canFull(nx) && Math.abs(nx) > ow) nx = Math.sign(nx) * (ow + (Math.abs(nx) - ow) * 0.25); /* Gummiband */
    return Math.max(-lim, Math.min(lim, nx));
  };
  const settle = () => {
    if (!x) { if (kmSwCur === api) kmSwCur = null; return; }
    const dir = Math.sign(x), ow = openW(dir);
    if (isFull()) { fire(dir > 0 ? lead[0] : trail[0]); return; }
    const flick = Math.abs(vel) > 0.6 && Math.sign(vel) === dir;
    if (Math.abs(x) > ow * 0.45 || flick) { set(dir * ow, true); kmSwCur = api; }
    else if (Math.abs(vel) > 0.6) api.close();
    else api.close();
  };
  function fire(a) {
    if (busy) return; busy = true;
    const dir = lead.includes(a) ? 1 : -1;
    if (a.destructive) {
      wrap.classList.add('sw-full'); set(dir * W(), true);
      setTimeout(() => { wrap.style.height = wrap.offsetHeight + 'px'; wrap.offsetHeight; wrap.classList.add('sw-gone'); wrap.style.height = '0px'; }, 200);
      setTimeout(() => { if (kmSwCur === api) kmSwCur = null; busy = false; a.run(); }, 430);
    } else {
      api.close();
      setTimeout(() => { busy = false; a.run(); }, 200);
    }
  }
  front.addEventListener('pointerdown', (e) => {
    if (busy || (e.pointerType === 'mouse' && e.button !== 0)) return;
    kmSwCloseAll(wrap);
    sx = e.clientX; sy = e.clientY; base = x; mode = null; pid = e.pointerId; wasOpen = x !== 0; lastX = e.clientX; lastT = e.timeStamp; vel = 0;
  });
  front.addEventListener('pointermove', (e) => {
    if (pid !== e.pointerId || mode === 'v') return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!mode) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) { mode = 'h'; wrap.classList.add('sw-drag'); try { front.setPointerCapture(pid); } catch (err) { /* egal */ } }
      else if (Math.abs(dy) > 8) { mode = 'v'; return; } else return;
    }
    e.preventDefault();
    const dt = Math.max(1, e.timeStamp - lastT); vel = (e.clientX - lastX) / dt; lastX = e.clientX; lastT = e.timeStamp;
    set(clamp(base + dx), false);
  });
  const up = (e) => {
    if (pid !== e.pointerId) return;
    pid = null;
    if (mode === 'h') { eat = true; wrap.classList.remove('sw-drag'); settle(); }
    else if (wasOpen && mode !== 'v' && e.type === 'pointerup') { eat = true; api.close(); }
    mode = null;
    if (eat) setTimeout(() => { eat = false; }, 400);
  };
  front.addEventListener('pointerup', up);
  front.addEventListener('pointercancel', up);
  front.addEventListener('click', (e) => { if (eat) { e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
  front.addEventListener('dragstart', (e) => e.preventDefault());
  /* Trackpad am Mac: zwei Finger waagerecht */
  front.addEventListener('wheel', (e) => {
    if (busy || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (wheelT == null) { kmSwCloseAll(wrap); vel = 0; }
    clearTimeout(wheelT);
    vel = -e.deltaX / 16;
    set(clamp(x - e.deltaX), false);
    wheelT = setTimeout(() => { wheelT = null; settle(); }, 140);
  }, { passive: false });
  return wrap;
}

/* ---------- Hilfen für Löschen mit Rückgängig ---------- */
function swRemoveFrom(arr, item) { const i = arr.indexOf(item); if (i >= 0) arr.splice(i, 1); return i; }
function swPutBack(arr, item, i) { if (arr.includes(item)) return; arr.splice(Math.min(Math.max(i, 0), arr.length), 0, item); }
const swIso = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const swRedraw = () => { bus.emit('org'); Mappe.drawMain(); };

/* ---------- Erinnerungen ---------- */
function kmRemRow(c, r) {
  const save = () => { Vault.save(); swRedraw(); };
  return kmSwipe(kmRemRow0(c, r), {
    lead: [{ label: 'Erledigt', icon: 'check', color: 'green', run: () => { r.done = Date.now(); save(); toastUndo('Erledigt: ' + r.t, () => { r.done = 0; save(); }); } }],
    trail: [
      { label: 'Löschen', icon: 'trash', color: 'red', destructive: true, run: () => { const A = Vault.data.rem, i = swRemoveFrom(A, r), T = trRem(r); save(); toastUndo('Erinnerung gelöscht', () => { trTake(T); swPutBack(A, r, i); save(); }); } },
      { label: 'Morgen', icon: 'cal', color: 'orange', run: () => { const old = r.d; r.d = swIso(1); save(); toastUndo('Verschoben auf morgen', () => { r.d = old; save(); }); } },
      { label: 'Ändern', icon: 'edit', color: 'grey', run: () => kmSwRemEdit(c, r) }]
  });
}
async function kmSwRemEdit(c, r) {
  const t = h('input', { class: 'inp', value: r.t || '', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', value: r.d || '' }), tm = h('input', { class: 'inp', type: 'time', value: r.time || '' });
  const ok = await Dialog.open({ title: 'Erinnerung ändern', body: [h('label', { class: 'field' }, h('span', 'Text'), t), h('label', { class: 'field' }, h('span', 'Datum'), d), h('label', { class: 'field' }, h('span', 'Uhrzeit (wenn gewünscht)'), tm)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Speichern', value: true, primary: true }] });
  if (!ok || !t.value.trim()) return;
  r.t = t.value.trim(); r.d = d.value || ''; r.time = tm.value || ''; Vault.save(); swRedraw();
}
function kmSwRemDone(row, c, r) {
  const save = () => { Vault.save(); swRedraw(); };
  return kmSwipe(row, {
    lead: [{ label: 'Zurückholen', icon: 'undo', color: 'blue', run: () => { r.done = 0; save(); } }],
    trail: [{ label: 'Löschen', icon: 'trash', color: 'red', destructive: true, run: () => { const A = Vault.data.rem, i = swRemoveFrom(A, r), T = trRem(r); save(); toastUndo('Erinnerung gelöscht', () => { trTake(T); swPutBack(A, r, i); save(); }); } }]
  });
}

/* ---------- Checklisten ---------- */
function kmSwChk(row, c, x) {
  const N = c.students.length, all = N > 0 && c.students.every((s) => x.got[s.id]);
  return kmSwipe(row, {
    lead: [all ? { label: 'Alle offen', icon: 'undo', color: 'grey', run: () => { const old = Object.assign({}, x.got); c.students.forEach((s) => { delete x.got[s.id]; }); orgSave(); swRedraw(); toastUndo('Alle wieder offen: ' + x.t, () => { x.got = old; orgSave(); swRedraw(); }); } }
      : { label: 'Alle abhaken', icon: 'check', color: 'green', run: () => { const old = Object.assign({}, x.got), now = Date.now(); c.students.forEach((s) => { if (!x.got[s.id]) x.got[s.id] = now; }); orgSave(); swRedraw(); toastUndo('Alle abgehakt: ' + x.t, () => { x.got = old; orgSave(); swRedraw(); }); } }],
    trail: [{ label: 'Löschen', icon: 'trash', color: 'red', full: false, destructive: true, run: () => { const A = ORG.abgaben, i = swRemoveFrom(A, x), T = trPut('chk', x.t, 'Checkliste', x); orgSave(); swRedraw(); toastUndo('Checkliste gelöscht', () => { trTake(T); swPutBack(ORG.abgaben, x, i); orgSave(); swRedraw(); }); } }]
  });
}
function kmChkRow(c, x) { return kmSwChk(kmChkRow0(c, x), c, x); }

/* ---------- Eintragungslisten ---------- */
function kmListRow(c, l) {
  return kmSwipe(kmListRow0(c, l), {
    lead: [{ label: 'Umbenennen', icon: 'edit', color: 'blue', run: async () => { const v = await Dialog.prompt('Name der Liste', l.t || ''); if (v != null && v.trim()) { l.t = v.trim(); Listen.save(); Mappe.drawMain(); } } }],
    trail: [{ label: 'Löschen', icon: 'trash', color: 'red', full: false, destructive: true, run: () => { const A = Listen.all, i = swRemoveFrom(A, l), T = trPut('liste', l.t, 'Eintragungsliste', l); Listen.save(); Mappe.drawMain(); toastUndo('Liste gelöscht: ' + l.t, () => { trTake(T); swPutBack(Listen.all, l, i); Listen.save(); Mappe.drawMain(); }); } }]
  });
}

/* ---------- Kursbuch ---------- */
function kmSwEntry(row, e, redo) {
  const save = () => { Vault.save(); redo(); };
  const setSt = (v) => () => { const old = e.st; e.st = v; save(); toastUndo(v === 'e' ? 'Als entschuldigt vermerkt' : 'Als unentschuldigt vermerkt', () => { e.st = old; save(); }); };
  const lead = e.typ === 'fz' ? [
    (e.st || 'offen') !== 'e' ? { label: 'Entschuldigt', icon: 'check', color: 'green', run: setSt('e') } : null,
    (e.st || 'offen') !== 'u' ? { label: 'Unentschuldigt', icon: 'x', color: 'orange', run: setSt('u') } : null] : [];
  return kmSwipe(row, {
    lead,
    trail: [{ label: 'Löschen', icon: 'trash', color: 'red', destructive: true, run: () => { const A = Vault.data.entries, i = swRemoveFrom(A, e), T = trEntry(e); save(); toastUndo('Eintrag gelöscht', () => { trTake(T); swPutBack(Vault.data.entries, e, i); save(); }); } }]
  });
}
function kmSwOral(row, C, x, redo) {
  return kmSwipe(row, {
    trail: [{ label: 'Löschen', icon: 'trash', color: 'red', destructive: true, run: () => {
      const b = x.b, g = b.n[x.sid]; delete b.n[x.sid];
      let bi = -1; if (!Object.keys(b.n).length) bi = swRemoveFrom(C.bew, b);
      Vault.save(); redo();
      toastUndo('Note gelöscht', () => { b.n[x.sid] = g; if (bi >= 0) swPutBack(C.bew, b, bi); Vault.save(); redo(); });
    } }]
  });
}

/* ---------- Noten: Bewertungen im Fach-Blatt ---------- */
function kmSwBew(C, x, draw, row) {
  return kmSwipe(row, {
    trail: [{ label: 'Löschen', icon: 'trash', color: 'red', full: false, destructive: true, run: () => { const i = swRemoveFrom(C.bew, x), T = trBew(C, x); Vault.save(); draw(); toastUndo('Bewertung gelöscht', () => { trTake(T); swPutBack(C.bew, x, i); Vault.save(); draw(); }); } }]
  });
}

/* ---------- Schüler ---------- */
async function kmQuickNote(c, s) {
  let typ = 'notiz'; const ta = h('textarea', { class: 'inp', rows: 4, 'data-focus': '', placeholder: 'Was ist passiert?' }), d = h('input', { class: 'inp', type: 'date', value: isoToday() });
  const ok = await Dialog.open({ title: 'Eintrag für ' + natName(s.name), body: [seg([['notiz', 'Notiz'], ['vorfall', 'Vorfall'], ['lob', 'Lob']], typ, (v) => { typ = v; }), ta, h('label', { class: 'field' }, h('span', 'Datum'), d)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Speichern', value: true, primary: true }] });
  if (!ok || !ta.value.trim()) return;
  Vault.data.entries.push({ id: uid(), cid: c.id, sid: s.id, typ, d: d.value || isoToday(), text: ta.value.trim() }); Vault.save();
  toast('Gespeichert bei ' + natName(s.name)); Mappe.drawMain();
}
function kmSwStudent(showSt, c, s, row) {
  if (showSt) return row;
  const vault = () => { if (Vault.open()) return true; toast('Bitte zuerst das Notenbuch entsperren.'); Mappe.open('noten'); return false; };
  return kmSwipe(row, {
    cls: 'km-sw-stud',
    ctx: [{ label: 'Bearbeiten', icon: 'edit', run: () => kmStudentEdit(c, s, () => Mappe.drawMain()) }],
    lead: [{ label: 'Notiz', icon: 'edit', color: 'blue', run: () => { if (vault()) kmQuickNote(c, s); } }],
    trail: [
      { label: 'Erinnerung', icon: 'bell', color: 'orange', run: () => { if (vault()) remDialog(c.id, s.id).then(() => Mappe.drawMain()); } },
      { label: 'Öffnen', icon: 'right', color: 'grey', run: () => kmStudent(c, s) }]
  });
}

