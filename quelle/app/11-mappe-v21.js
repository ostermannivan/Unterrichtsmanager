/* ---------- v21: Mappe aufgeräumt wie die Klassenmappe (Übersicht, Schüler, Noten, Kursbuch, Erinnern) ---------- */
(() => {
  MP_TABS.splice(0, MP_TABS.length, ['uebersicht', 'Übersicht'], ['schueler', 'Schüler'], ['noten', 'Noten'], ['kursbuch', 'Kursbuch'], ['erinnern', 'Erinnern'], ['sitzplan', 'Sitzplan'], ['teams', 'Teams'], ['turniere', 'Turniere']);
  MP_MORE.splice(0, MP_MORE.length, 'sitzplan', 'teams', 'turniere');
  delete MP_EMBED.erinnern;
  const old = Store.get('mappe.tab', 'uebersicht');
  if (old === 'striche') { Store.set('mappe.tab', 'kursbuch'); Store.set('kb.view', 'hj'); Mappe.tab = 'kursbuch'; }
  else if (old === 'listen') { Store.set('mappe.tab', 'erinnern'); Mappe.tab = 'erinnern'; }
  /* Übersicht: neue Abschnitte, einmal auf den neuen Standard gesetzt */
  MP_WIDGETS.splice(0, MP_WIDGETS.length, ['erledigen', 'Zu erledigen (Erinnerungen und Elternbriefe)'], ['checklisten', 'Offene Checklisten'], ['striche', 'Fehlende Hausaufgaben'], ['listen', 'Eintragungslisten'], ['noten', 'Auffällige Noten'], ['notiz', 'Notiz zur Klasse'], ['sitzplan', 'Sitzplan']);
  MP_WDEF.splice(0, MP_WDEF.length, 'erledigen', 'checklisten', 'striche', 'listen');
  if (!Store.get('ov.v21', false)) { Store.set('mp.widgets', null); Store.set('ov.v21', true); }
})();

bus.on('vault', () => { if (Mappe.ui && !Mappe.extra && ['kursbuch', 'erinnern'].includes(Mappe.tab)) Mappe.drawMain(); });
bus.on('org', () => { if (Mappe.ui && !Mappe.extra && Mappe.tab === 'erinnern' && Mode.cur === 'mappe') Mappe.drawMain(); });

/* ---------- Kleines Aufklappmenü an einem Knopf ---------- */
function mpPop(anchor, items) {
  const pop = h('div', { class: 'pop mp-pop' }, items.filter(Boolean).map(([ic, l, fn, danger]) => h('button', { type: 'button', class: 'mp-pop-item' + (danger ? ' danger' : ''), onclick: () => { close(); fn(); } }, icon(ic, 20), l)));
  const close = () => { pop.remove(); document.removeEventListener('pointerdown', out, true); };
  const out = (e) => { if (!pop.contains(e.target)) close(); };
  document.body.append(pop);
  const r = anchor.getBoundingClientRect(), w = pop.offsetWidth;
  pop.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; pop.style.top = r.bottom + 8 + 'px'; { const ph = pop.offsetHeight; if (r.bottom + 8 + ph > innerHeight - 8) pop.style.top = Math.max(8, r.top - ph - 8) + 'px'; }
  setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
  return pop;
}

/* ---------- Kopf jeder Seite: »Klasse 8b« antippen öffnet Farbe, Notiz und Namen ---------- */
const mpClassLabel = (c) => (c.kind !== 'gruppe' && /^\d/.test(c.name) ? 'Klasse ' + c.name : c.name);
async function mpNoteDialog(c) {
  const n = notesFor(c.id), ta = h('textarea', { class: 'inp', id: 'mpNote', rows: 7, 'data-focus': '', placeholder: 'Was ist bei ' + c.name + ' gerade wichtig?' }); ta.value = n.text || '';
  const ok = await Dialog.open({ title: 'Notiz zu ' + mpClassLabel(c), body: [ta], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Speichern', value: true, primary: true }] });
  if (ok) { n.text = ta.value; save('notes'); Mappe.drawMain(); }
}
async function mpColorDialog(c) {
  const v = await Dialog.open({ title: 'Farbe für ' + c.name, body: h('div', { class: 'mp-colors' }, FOLDER.map((col) => h('button', { type: 'button', class: 'mp-cpick', style: `--c:${col}`, 'aria-label': 'Farbe', onclick: (e) => e.target.closest('.modal')._close(col) }))), buttons: [{ label: 'Abbrechen', value: null }] });
  if (v) { c.farbe = v; save('classes'); bus.emit('classes'); Mappe.drawMain(); }
}
function mpClassMenu(anchor, c) {
  const grp = c.kind === 'gruppe';
  mpPop(anchor, [['edit', 'Notiz zur Klasse', () => mpNoteDialog(c)], ['palette', 'Farbe des Ordners', () => mpColorDialog(c)],
    grp ? ['edit', 'Gruppe bearbeiten', () => mpGroupDialog(c)] : ['klassen', 'Namen bearbeiten', () => Mappe.open('klassen')]]);
}

/* ---------- Zeilen mit Balken und Strichen ---------- */
function mpBar(n, total, tone) { const p = total ? Math.round((n / total) * 100) : 0; return h('span', { class: 'mp-bar' + (tone ? ' ' + tone : '') }, h('span', { class: 'mp-bar-t' }, h('i', { style: `width:${p}%` })), h('small', n + '/' + total)); }
const mpRemDone = (r) => { r.done = Date.now(); Vault.save(); bus.emit('org'); toast('Erledigt: ' + r.t); Mappe.drawMain(); };
const mpChkDone = (c, x) => c.students.filter((s) => x.got[s.id]).length;

/* ---------- Übersicht (Entwurf B): Heute-Karte und ruhige Abschnitte ---------- */

/* ---------- Erinnern: Checklisten, Eintragungslisten, Erinnerungen auf einer Seite ---------- */
async function mpChkNew(c) {
  const t = h('input', { class: 'inp', id: 'abT', placeholder: 'z. B. Rückgabe: Erdkundearbeit Nr. 1', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'abD' }), b = h('input', { class: 'inp', id: 'abB', placeholder: 'z. B. 12,50 €' });
  const ok = await Dialog.open({ title: 'Neue Checkliste für ' + c.name, body: [h('label', { class: 'field' }, h('span', 'Was soll abgehakt werden?'), t), h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Bis wann? (freiwillig)'), d), h('label', { class: 'field' }, h('span', 'Betrag (freiwillig)'), b))], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Anlegen', value: true, primary: true }] });
  if (!ok || !t.value.trim()) return null;
  const x = { id: uid(), cid: c.id, t: t.value.trim(), due: d.value || '', betrag: b.value.trim(), got: {}, at: Date.now() };
  ORG.abgaben.unshift(x); orgSave(); return x;
}
function mpBack(label, fn) { return h('button', { type: 'button', class: 'btn small mp-back', onclick: fn }, icon('back', 18), label); }
function mpChkView(body, c, x, back) {
  const N = c.students.length, redo = () => Mappe.drawMain();
  const n = mpChkDone(c, x), miss = c.students.filter((s) => !x.got[s.id]);
  const tiles = h('div', { class: 'nb-grid kb-grid' }, c.students.map((s) => h('button', { type: 'button', class: 'nb-tile' + (x.got[s.id] ? ' on' : ''), 'aria-pressed': String(!!x.got[s.id]), onclick: () => { if (x.got[s.id]) delete x.got[s.id]; else x.got[s.id] = Date.now(); orgSave(); redo(); } }, h('b', s.name), x.got[s.id] ? h('small', 'erledigt') : null)));
  const menu = (e) => mpPop(e.currentTarget, [
    ['edit', 'Umbenennen', async () => { const t = await Dialog.prompt('Name der Checkliste', x.t); if (t && t.trim()) { x.t = t.trim(); orgSave(); redo(); } }],
    ['check', 'Alle abhaken', () => { c.students.forEach((s) => { if (!x.got[s.id]) x.got[s.id] = Date.now(); }); orgSave(); redo(); }],
    ['trash', 'Checkliste löschen', async () => { if (await Dialog.confirm('Die Checkliste „' + x.t + '“ löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true)) { trPut('chk', x.t, 'Checkliste', x); ORG.abgaben = ORG.abgaben.filter((y) => y !== x); orgSave(); back(); } }, true]]);
  body.append(h('div', { class: 'mp-scroll' }, mpBack('Erinnern', back),
    h('div', { class: 'mp-title' }, h('div', { class: 'mp-tl' }, h('h1', x.t), h('span', { class: 'mp-dim' }, [c.name, x.due ? 'bis ' + fmtLong(x.due) : '', x.betrag].filter(Boolean).join(' · '))), ibtn('more', 'Mehr', menu, 'mp-hbtn')),
    h('div', { class: 'mp-list kb-chkhead' }, h('div', { class: 'mp-row' }, h('span', { class: 'mp-rt' }, h('b', n + ' von ' + N + ' erledigt'), h('span', { class: 'mp-blue' }, miss.length ? 'Fehlt noch: ' + miss.map((s) => s.name).join('; ') : 'Alle sind erledigt.')), mpBar(n, N))),
    h('p', { class: 'mp-dim mp-note' }, 'Antippen hakt ab, nochmal antippen nimmt es zurück.'), tiles));
}

/* ---------- Kursbuch: ein Tag zum Eintragen, dazu das Halbjahr als Strichliste ---------- */
const KB_MODES = [['ha', 'Hausaufgaben'], ['mat', 'Material'], ['vsp', 'Verspätet'], ['fz', 'Fehlt'], ['m', 'Mündliche Note']];
function kbShift(iso, k) { const d = new Date(iso + 'T12:00:00'); do { d.setDate(d.getDate() + k); } while (d.getDay() === 0 || d.getDay() === 6); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function kbLessons(c, iso) {
  const day = new Date(iso + 'T12:00:00').getDay() - 1; if (day < 0 || day > 4) return [];
  return S.plan.periods.map((p, i) => ({ p, i, cell: S.plan.cells[day + '-' + i] })).filter((x) => x.cell && !(x.cell.cont && (S.plan.cells[day + '-' + (x.i - 1)] || {}).dbl) && fold(x.cell.klasse || '') === fold(c.name)).map((x) => x.cell.dbl && S.plan.periods[x.i + 1] ? Object.assign(x, { p: Object.assign({}, x.p, { label: x.p.label + '. und ' + S.plan.periods[x.i + 1].label, end: S.plan.periods[x.i + 1].end }) }) : x);
}

