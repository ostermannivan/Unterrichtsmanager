/* ===== v57: Aufgaben und Termine in der Übersicht ===== */

/* Offene To-dos (dieser Klasse oder ohne Klasse) und Termine der nächsten zwei Wochen; Antippen öffnet sie zum Ändern */
function kmAufgWidget(c) {
  const T = isoToday(), redraw = () => Mappe.drawMain();
  const todos = ORG.todos.filter((x) => !x.done && (!c || !x.cid || x.cid === c.id))
    .sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.at - b.at);
  const evs = ORG.termine.filter((x) => x.d >= T && dayDiff(x.d) <= 14).sort((a, b) => (a.d + (a.time || '')).localeCompare(b.d + (b.time || '')));
  const check = (x) => h('span', { class: 'km-tdchk', role: 'checkbox', 'aria-checked': 'false', 'aria-label': 'Erledigt', title: 'Erledigt', onclick: (e) => {
    e.stopPropagation(); x.done = Date.now(); orgSave(); toastUndo('Erledigt: ' + x.t, () => { x.done = 0; orgSave(); redraw(); }); redraw(); } });
  const rows = [
    ...evs.map((x) => kmRow(h('span', { class: 'km-evday' + (x.typ === 'frist' ? ' frist' : '') }, h('small', WTAG[new Date(x.d + 'T12:00:00').getDay()]), h('b', String(+x.d.slice(8)))), x.t,
      [x.typ === 'frist' ? 'Frist' : null, x.time ? x.time + ' Uhr' : null, relDay(x.d)].filter(Boolean).join(' · '), () => terminDialog(x).then((r) => { if (r) redraw(); }))),
    ...todos.map((x) => { const n = x.due ? dayDiff(x.due) : null;
      return kmRow(check(x), x.t, [x.due ? fmtLong(x.due) + ' · ' + (n < 0 ? 'überfällig' : relDay(x.due)) : null, !c && x.cid ? className(x.cid) : null, x.note || null].filter(Boolean).join(' · ') || null,
        () => todoDialog(x).then((r) => { if (r) redraw(); }), null, n != null && n < 0 ? 'km-late' : ''); })];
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
