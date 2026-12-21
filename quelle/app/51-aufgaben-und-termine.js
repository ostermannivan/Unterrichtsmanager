/* ===== Aufgaben und Termine in der Übersicht ===== */

/* Offene To-dos (dieser Klasse oder ohne Klasse) und Termine der nächsten zwei Wochen; Antippen öffnet sie zum Ändern */
function kmAufgWidget(c) {
  const T = isoToday(), redraw = () => Mappe.drawMain();
  const todos = ORG.todos.filter((x) => !x.done && (!c || !x.cid || x.cid === c.id))
    .sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.at - b.at);
  const evs = ORG.termine.filter((x) => !x.hid && x.d >= T && dayDiff(x.d) <= 14).sort((a, b) => (a.d + (a.time || '')).localeCompare(b.d + (b.time || '')));
  const check = (x) => h('span', { class: 'km-tdchk', role: 'checkbox', 'aria-checked': 'false', 'aria-label': 'Erledigt', title: 'Erledigt', onclick: (e) => {
    e.stopPropagation(); x.done = Date.now(); orgSave(); toastUndo('Erledigt: ' + x.t, () => { x.done = 0; orgSave(); redraw(); }); redraw(); } });
  /* Wischen: nach rechts erledigt bzw. ausblenden, nach links löschen (jeweils mit Rückgängig) */
  const undoable = (msg, act, back) => { act(); orgSave(); redraw(); toastUndo(msg, () => { back(); orgSave(); redraw(); }); };
  const delFrom = (key, x) => { const i = ORG[key].indexOf(x); undoable(key === 'todos' ? 'To-do gelöscht' : 'Termin gelöscht', () => { ORG[key] = ORG[key].filter((y) => y !== x); }, () => { if (!ORG[key].includes(x)) ORG[key].splice(Math.max(0, i), 0, x); }); };
  const swEv = (row, x) => kmSwipe(row, {
    ctx: [{ label: 'Bearbeiten', icon: 'edit', run: () => terminDialog(x).then((r) => { if (r) redraw(); }) }],
    lead: [{ label: 'Ausblenden', icon: 'eye', color: 'grey', run: () => undoable('Ausgeblendet: ' + x.t, () => { x.hid = 1; }, () => { delete x.hid; }) }],
    trail: [{ label: 'Löschen', icon: 'trash', color: 'red', destructive: true, run: () => delFrom('termine', x) }] });
  const swTd = (row, x) => kmSwipe(row, {
    ctx: [{ label: 'Bearbeiten', icon: 'edit', run: () => todoDialog(x).then((r) => { if (r) redraw(); }) }],
    lead: [{ label: 'Erledigt', icon: 'check', color: 'green', run: () => undoable('Erledigt: ' + x.t, () => { x.done = Date.now(); }, () => { x.done = 0; }) }],
    trail: [{ label: 'Löschen', icon: 'trash', color: 'red', destructive: true, run: () => delFrom('todos', x) }] });
  const rows = [
    ...evs.map((x) => swEv(kmRow(h('span', { class: 'km-evday' + (x.typ === 'frist' ? ' frist' : '') }, h('small', WTAG[new Date(x.d + 'T12:00:00').getDay()]), h('b', String(+x.d.slice(8)))), x.t,
      [x.typ === 'frist' ? 'Frist' : null, x.time ? x.time + ' Uhr' : null, relDay(x.d)].filter(Boolean).join(' · '), () => terminDialog(x).then((r) => { if (r) redraw(); })), x)),
    ...todos.map((x) => { const n = x.due ? dayDiff(x.due) : null;
      return swTd(kmRow(check(x), x.t, [x.due ? fmtLong(x.due) + ' · ' + (n < 0 ? 'überfällig' : relDay(x.due)) : null, !c && x.cid ? className(x.cid) : null, x.note || null].filter(Boolean).join(' · ') || null,
        () => todoDialog(x).then((r) => { if (r) redraw(); }), null, n != null && n < 0 ? 'km-late' : ''), x); })];
  const plus = kmNewBtn('Neu', (e) => kmMenu(e.currentTarget, [
    { icon: 'todo', label: 'Neues To-do', fn: () => todoDialog(null, c ? c.id : '').then((r) => { if (r) redraw(); }) },
    { icon: 'cal', label: 'Neuer Termin', fn: () => terminDialog(null).then((r) => { if (r) redraw(); }) }]));
  return kmGroup('Aufgaben und Termine', rows, { empty: 'Nichts offen.', right: h('div', { class: 'km-secr' }, h('button', { type: 'button', class: 'km-link', onclick: () => Mappe.open('aufgaben') }, 'Alle'), plus) });
}
(() => {
  if (!MP_WIDGETS.some((w) => w[0] === 'aufgaben')) MP_WIDGETS.splice(MP_WIDGETS.findIndex((w) => w[0] === 'tag') + 1, 0, ['aufgaben', 'Aufgaben und Termine']);
  if (!MP_WDEF.includes('aufgaben')) MP_WDEF.splice(MP_WDEF.indexOf('tag') + 1, 0, 'aufgaben');
  if (!Store.get('ov.v57', false)) {
    const st = Store.get('mp.widgets', null);
    if (Array.isArray(st) && !st.some((x) => x.id === 'aufgaben')) { const i = st.findIndex((x) => x.id === 'tag'); st.splice(i + 1, 0, { id: 'aufgaben', on: true }); Store.set('mp.widgets', st); }
    Store.set('ov.v57', true);
  }
})();
