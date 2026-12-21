/* ---------- Aufgaben: To-dos, Termine & Fristen, Abgaben, Erinnerungen zu Schülern ---------- */
let ORG = Object.assign({ todos: [], termine: [], abgaben: [] }, Store.get('org', {}));
function orgSave() { Store.set('org', ORG); bus.emit('org'); try { Undo.record(); } catch (e) { /* Rückgängig noch nicht bereit */ } }
bus.on('data', () => { ORG = Object.assign({ todos: [], termine: [], abgaben: [] }, Store.get('org', {})); bus.emit('org'); });
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const dayDiff = (iso) => Math.round((new Date(iso + 'T12:00:00') - new Date(isoToday() + 'T12:00:00')) / 864e5);
const relDay = (iso) => { const n = dayDiff(iso); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : n < 0 ? 'seit ' + -n + ' Tagen' : 'in ' + n + ' Tagen'; };
const WTAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const fmtLong = (iso) => { const d = new Date(iso + 'T12:00:00'); return WTAG[d.getDay()] + ', ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; };
const REM_OPTS = [[-1, 'keine'], [0, 'am Tag'], [1, '1 Tag vorher'], [3, '3 Tage vorher'], [7, '1 Woche vorher']];

/* Was steht an? Für die Karte unter »Heute« */
function orgUpcoming() {
  const T = isoToday(), out = [];
  ORG.termine.forEach((x) => { if (!x.d || x.d < T) return; const n = dayDiff(x.d), win = Math.max(7, x.rem > 0 ? x.rem : 0); if (n <= win) out.push({ d: x.d, kind: x.typ === 'frist' ? 'Frist' : 'Termin', t: x.t, sub: relDay(x.d) + (x.time ? ', ' + x.time + ' Uhr' : ''), hot: n <= Math.max(1, x.rem > 0 ? x.rem : 0) }); });
  ORG.todos.forEach((x) => { if (x.done || !x.due) return; const n = dayDiff(x.due); if (n <= 2) out.push({ d: x.due, kind: 'To-do', t: x.t, sub: n < 0 ? 'überfällig, ' + relDay(x.due) : 'fällig ' + relDay(x.due), hot: n <= 0 }); });
  ORG.abgaben.forEach((x) => { const c = S.classes.find((k) => k.id === x.cid); if (!c || !x.due) return; const miss = c.students.filter((s) => !x.got[s.id]).length; const n = dayDiff(x.due); if (miss && n <= 7) out.push({ d: x.due, kind: 'Abgabe', t: x.t + ' (' + c.name + ')', sub: miss + ' fehlen noch, ' + (n < 0 ? 'war fällig ' : 'fällig ') + relDay(x.due), hot: n <= 1 }); });
  let locked = 0;
  if (Vault.open()) Vault.data.rem.forEach((r) => { if (r.done || !r.d) return; const n = dayDiff(r.d); if (n <= 1) { const c = S.classes.find((k) => k.id === r.cid), s = c && c.students.find((x) => x.id === r.sid); out.push({ d: r.d, kind: 'Schüler', t: (s ? s.name + ': ' : '') + r.t, sub: (c ? c.name + ', ' : '') + relDay(r.d), hot: n <= 0 }); } });
  else if (Vault.isEnc()) locked = 1;
  out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  return { items: out, locked };
}

/* Im Kalender steht nur der Hinweis mit den Initialen, nicht der volle Name */
function remToCal(r) { const c = S.classes.find((k) => k.id === r.cid), s = c && c.students.find((x) => x.id === r.sid); saveBlob(icsFor([{ id: r.id, t: r.t + (s ? ' (' + initials(s.name) + (c ? ', ' + c.name : '') + ')' : ''), d: r.d, time: r.time || '', rem: 0 }]), 'Erinnerung.ics'); }
/* Kalenderdatei (.ics): öffnet sich auf dem iPad in der Kalender-App, die dann selbst erinnert */
function icsFor(list) {
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (m) => '\\' + m);
  const d8 = (iso) => iso.replace(/-/g, ''), now = new Date(), stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Unterrichtsmanager//DE', 'CALSCALE:GREGORIAN'];
  list.forEach((x) => {
    L.push('BEGIN:VEVENT', 'UID:' + x.id + '@unterrichtsmanager', 'DTSTAMP:' + stamp, 'SUMMARY:' + esc((x.typ === 'frist' ? 'Frist: ' : '') + x.t));
    if (x.time) { const [hh, mm] = x.time.split(':').map(Number), end = hh * 60 + mm + 60; L.push('DTSTART:' + d8(x.d) + 'T' + pad2(hh) + pad2(mm) + '00', 'DTEND:' + d8(x.d) + 'T' + pad2(Math.min(23, Math.floor(end / 60))) + pad2(end >= 1440 ? 59 : end % 60) + '00'); }
    else L.push('DTSTART;VALUE=DATE:' + d8(x.d), 'DTEND;VALUE=DATE:' + d8(addDays(x.d, 1)));
    if (x.note) L.push('DESCRIPTION:' + esc(x.note));
    if (x.rem >= 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(x.t), x.time ? 'TRIGGER:' + (x.rem ? '-P' + x.rem + 'D' : '-PT30M') : 'TRIGGER:' + (x.rem ? '-P' + (x.rem - 1) + 'DT15H' : 'PT8H'), 'END:VALARM');
    L.push('END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return new Blob([L.join('\r\n') + '\r\n'], { type: 'text/calendar' });
}

/* Termin oder Frist anlegen/ändern (Werkzeug »Aufgaben und Termine« und Übersicht) */
async function terminDialog(x) {
  const isNew = !x; x = x || { id: uid(), t: '', typ: 'termin', d: isoToday(), time: '', rem: 1, note: '' };
  let typ = x.typ;
  const t = h('input', { class: 'inp', id: 'tmT', value: x.t, placeholder: 'z. B. Zeugniskonferenz', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'tmD', value: x.d }), tm = h('input', { class: 'inp', type: 'time', id: 'tmTime', value: x.time || '' }), note = h('textarea', { class: 'inp', id: 'tmNote', rows: 2, placeholder: 'Notiz' }); note.value = x.note || '';
  const remSel = h('select', { class: 'inp', id: 'tmRem' }, REM_OPTS.map(([v, l]) => h('option', { value: v }, l))); remSel.value = String(x.rem);
  const r = await Dialog.open({ title: isNew ? 'Neuer Termin' : 'Termin bearbeiten', body: [seg([['termin', 'Termin'], ['frist', 'Frist']], typ, (v) => { typ = v; }), h('label', { class: 'field' }, h('span', 'Was?'), t), h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Datum'), d), h('label', { class: 'field' }, h('span', 'Uhrzeit'), tm)), h('label', { class: 'field' }, h('span', 'Erinnerung'), remSel), note],
    buttons: [isNew ? null : { label: 'Löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Sichern', value: 'ok', primary: true }].filter(Boolean) });
  if (r === 'del') { const i = ORG.termine.indexOf(x); ORG.termine = ORG.termine.filter((y) => y !== x); orgSave(); toastUndo('Termin gelöscht.', () => { ORG.termine.splice(Math.max(0, i), 0, x); orgSave(); }); return 'del'; }
  if (r !== 'ok') return null;
  if (!t.value.trim() || !d.value) { toast('Bitte einen Titel und ein Datum angeben.'); return null; }
  Object.assign(x, { t: t.value.trim(), typ, d: d.value, time: tm.value || '', rem: +remSel.value, note: note.value.trim() }); if (isNew) ORG.termine.push(x);
  orgSave(); return 'ok';
}
/* To-do anlegen/ändern: Text, Datum, Klasse, Notiz */
async function todoDialog(x, cid) {
  const isNew = !x; x = x || { id: uid(), t: '', due: '', cid: cid == null ? S.currentClass || '' : cid, done: 0, at: Date.now(), note: '' };
  const t = h('input', { class: 'inp', id: 'tdT', value: x.t, placeholder: 'z. B. Kopien für Mittwoch', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'tdD', value: x.due || '' });
  const k = h('select', { class: 'inp', id: 'tdK' }, h('option', { value: '' }, 'Keine Klasse'), S.classes.filter((c) => !c.archived || c.id === x.cid).map((c) => h('option', { value: c.id }, c.name))); k.value = x.cid || '';
  const note = h('textarea', { class: 'inp', id: 'tdNote', rows: 2, placeholder: 'Notiz' }); note.value = x.note || '';
  const r = await Dialog.open({ title: isNew ? 'Neues To-do' : 'To-do bearbeiten', body: [h('label', { class: 'field' }, h('span', 'Was?'), t), h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Fällig am'), d), h('label', { class: 'field' }, h('span', 'Klasse'), k)), note],
    buttons: [isNew ? null : { label: x.done ? 'Wieder offen' : 'Erledigt', value: 'done' }, isNew ? null : { label: 'Löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Sichern', value: 'ok', primary: true }].filter(Boolean) });
  if (r === 'del') { const i = ORG.todos.indexOf(x); ORG.todos = ORG.todos.filter((y) => y !== x); orgSave(); toastUndo('To-do gelöscht.', () => { ORG.todos.splice(Math.max(0, i), 0, x); orgSave(); }); return 'del'; }
  if (r === 'done') { x.done = x.done ? 0 : Date.now(); orgSave(); return 'ok'; }
  if (r !== 'ok') return null;
  if (!t.value.trim()) { toast('Bitte eintragen, was zu tun ist.'); return null; }
  Object.assign(x, { t: t.value.trim(), due: d.value || '', cid: k.value, note: note.value.trim() }); if (isNew) ORG.todos.push(x);
  orgSave(); return 'ok';
}

registerTool({
  id: 'aufgaben', name: 'Aufgaben und Termine', short: 'Aufgaben', icon: 'todo', group: 'orga',
  create(root) {
    let tab = ['todos', 'termine'].includes(Store.get('org.tab', 'todos')) ? Store.get('org.tab', 'todos') : 'todos', showDone = false;
    const body = h('div', { class: 'org-body' });
    const tabs = seg([['todos', 'To-dos'], ['termine', 'Termine und Fristen']], tab, (v) => { tab = v; Store.set('org.tab', v); showDone = false; draw(); });
    const views = {
      todos() {
        const t = h('input', { class: 'inp big', id: 'todoText', placeholder: 'Neues To-do, z. B. Kopien für Mittwoch', autocomplete: 'off' }), due = h('input', { class: 'inp', type: 'date', id: 'todoDue', 'aria-label': 'Fällig am' });
        const add = () => { if (!t.value.trim()) return; ORG.todos.push({ id: uid(), t: t.value.trim(), due: due.value || '', cid: S.currentClass || '', done: 0, at: Date.now() }); orgSave(); draw(); setTimeout(() => { const x = $('#todoText'); if (x) x.focus(); }, 30); };
        [t, due].forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }));
        const open = ORG.todos.filter((x) => !x.done).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : a.at - b.at), done = ORG.todos.filter((x) => x.done).sort((a, b) => b.done - a.done);
        const row = (x) => { const cb = h('input', { type: 'checkbox', id: 'td' + x.id }); cb.checked = !!x.done; cb.onchange = () => { x.done = cb.checked ? Date.now() : 0; orgSave(); draw(); };
          const n = x.due ? dayDiff(x.due) : null;
          return h('div', { class: 'org-row' + (x.done ? ' done' : '') + (n != null && n < 0 && !x.done ? ' late' : '') }, cb, h('button', { type: 'button', class: 'org-tdmain', onclick: () => todoDialog(x).then((r) => { if (r) draw(); }) }, h('span', { class: 'org-tdt' }, x.t, x.cid && className(x.cid) ? h('span', { class: 'tag' }, className(x.cid)) : null, x.note ? h('small', { class: 'org-tdn' }, x.note) : null), x.due ? h('small', fmtLong(x.due) + (x.done ? '' : ' · ' + relDay(x.due))) : null, h('span', { class: 'org-chev' }, icon('right', 15)))); };
        return h('section', { class: 'card' }, h('div', { class: 'row org-add' }, t, due, h('button', { type: 'button', class: 'btn primary', onclick: add }, icon('plus', 20), 'Hinzufügen')),
          open.length ? h('div', { class: 'org-list' }, open.map(row)) : h('p', { class: 'hint' }, 'Alles erledigt.'),
          done.length ? h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => { showDone = !showDone; draw(); } }, (showDone ? 'Erledigte ausblenden' : 'Erledigte zeigen') + ' (' + done.length + ')'), showDone ? h('button', { type: 'button', class: 'btn small danger', onclick: () => { ORG.todos = ORG.todos.filter((x) => !x.done); orgSave(); draw(); } }, 'Erledigte löschen') : null) : null,
          showDone ? h('div', { class: 'org-list' }, done.map(row)) : null);
      },
      termine() {
        const edit = (x) => terminDialog(x).then((r) => { if (r) draw(); });
        const T = isoToday(), fut = ORG.termine.filter((x) => x.d >= T).sort((a, b) => (a.d + (a.time || '')).localeCompare(b.d + (b.time || ''))), past = ORG.termine.filter((x) => x.d < T).sort((a, b) => (a.d < b.d ? 1 : -1));
        const groups = {}; fut.forEach((x) => { const k = x.d.slice(0, 7); (groups[k] = groups[k] || []).push(x); });
        const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
        const item = (x) => h('div', { class: 'org-ev t-' + x.typ + (x.d < T ? ' past' : '') }, h('button', { type: 'button', class: 'org-evmain', onclick: () => edit(x) }, h('span', { class: 'org-evd' }, fmtLong(x.d)), h('b', x.t), h('small', [x.typ === 'frist' ? 'Frist' : 'Termin', x.time && x.time + ' Uhr', x.d >= T && relDay(x.d), x.rem >= 0 && 'Erinnerung ' + REM_OPTS.find((o) => o[0] === x.rem)[1]].filter(Boolean).join(' · '))),
          x.d >= T ? ibtn('cal', 'In den Kalender übernehmen', () => saveBlob(icsFor([x]), safeName(x.t) + '.ics')) : null);
        return h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('button', { type: 'button', class: 'btn primary', onclick: () => edit(null) }, icon('plus', 20), 'Termin oder Frist'),
          fut.length ? h('button', { type: 'button', class: 'btn small', onclick: () => saveBlob(icsFor(fut), 'Termine.ics') }, icon('cal', 18), 'Alle in den Kalender') : null),
          fut.length ? Object.keys(groups).map((k) => h('div', { class: 'org-month' }, h('h3', MON[+k.slice(5) - 1] + ' ' + k.slice(0, 4)), groups[k].map(item))) : h('p', { class: 'hint' }, 'Keine anstehenden Termine.'),
          past.length ? h('details', { class: 'org-past' }, h('summary', 'Vergangene Termine (' + past.length + ')'), past.slice(0, 40).map(item)) : null);
      },
      abgaben() {
        const c = curClass();
        if (!c) return h('section', { class: 'card' }, emptyState('todo', 'Keine Klasse gewählt', 'Abgaben gehören zu einer Klasse. Oben eine Klasse wählen.'));
        if (!c.students.length) return h('section', { class: 'card' }, emptyState('klassen', 'Die Klasse ' + c.name + ' hat noch keine Namen', 'Erst Namen in den Klassenlisten eintragen.'));
        const add = async () => {
          const t = h('input', { class: 'inp', id: 'abT', placeholder: 'z. B. Einverständniserklärung Ausflug', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'abD' }), b = h('input', { class: 'inp', id: 'abB', placeholder: 'z. B. 12,50 €' });
          const ok = await Dialog.open({ title: 'Neue Abgabe für ' + c.name, body: [h('label', { class: 'field' }, h('span', 'Was soll abgegeben werden?'), t), h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Bis wann? (freiwillig)'), d), h('label', { class: 'field' }, h('span', 'Betrag (freiwillig)'), b))], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Anlegen', value: true, primary: true }] });
          if (!ok || !t.value.trim()) return; ORG.abgaben.unshift({ id: uid(), cid: c.id, t: t.value.trim(), due: d.value || '', betrag: b.value.trim(), got: {}, at: Date.now() }); orgSave(); draw();
        };
        const list = ORG.abgaben.filter((x) => x.cid === c.id);
        return h('div', { class: 'org-abg' }, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', onclick: add }, icon('plus', 20), 'Neue Abgabe für ' + c.name)),
          list.length ? list.map((x) => {
            const n = c.students.filter((s) => x.got[s.id]).length, miss = c.students.filter((s) => !x.got[s.id]);
            return h('section', { class: 'card' + (miss.length ? '' : ' org-complete') }, h('div', { class: 'row between wrap' }, h('div', h('h3', x.t), h('small', { class: 'hint' }, [x.due && 'bis ' + fmtLong(x.due), x.betrag].filter(Boolean).join(' · '))), h('div', { class: 'row' }, h('b', { class: 'org-count' }, n + ' / ' + c.students.length), ibtn('trash', 'Abgabe löschen', async () => { if (await Dialog.confirm('Die Abgabe „' + x.t + '“ löschen?', 'Löschen', true)) { ORG.abgaben = ORG.abgaben.filter((y) => y !== x); orgSave(); draw(); } }))),
              h('div', { class: 'org-prog' }, h('i', { style: `width:${(n / c.students.length) * 100}%` })),
              h('div', { class: 'chips' }, c.students.map((s) => h('button', { type: 'button', class: 'chip' + (x.got[s.id] ? ' on' : ''), 'aria-pressed': String(!!x.got[s.id]), onclick: () => { if (x.got[s.id]) delete x.got[s.id]; else x.got[s.id] = Date.now(); orgSave(); draw(); } }, s.name))),
              miss.length ? h('p', { class: 'hint' }, 'Fehlt noch: ' + miss.map((s) => s.name).join(', ')) : h('p', { class: 'org-ok' }, 'Alle haben abgegeben.'));
          }) : h('section', { class: 'card' }, h('p', { class: 'hint' }, 'Noch keine Abgaben für ' + c.name + '. Antippen der Namen hakt ab, wer schon abgegeben hat.')));
      },
      rem() {
        if (!Vault.open()) return vaultGate('Die Erinnerungen zu Schülern');
        const all = Vault.data.rem.slice(), open = all.filter((r) => !r.done).sort((a, b) => (a.d || '9') < (b.d || '9') ? -1 : 1), done = all.filter((r) => r.done).sort((a, b) => b.done - a.done);
        const row = (r) => { const c = S.classes.find((k) => k.id === r.cid), s = c && c.students.find((x) => x.id === r.sid), cb = h('input', { type: 'checkbox', id: 'sr' + r.id }); cb.checked = !!r.done; cb.onchange = () => { r.done = cb.checked ? Date.now() : 0; Vault.save(); draw(); bus.emit('org'); };
          const n = r.d ? dayDiff(r.d) : null;
          return h('div', { class: 'org-row' + (r.done ? ' done' : '') + (n != null && n < 0 && !r.done ? ' late' : '') }, cb, h('label', { for: 'sr' + r.id }, h('b', s ? s.name : 'Schüler'), ' ' + r.t, c ? h('span', { class: 'tag' }, c.name) : null), r.d ? h('small', fmtLong(r.d) + (r.time ? ', ' + r.time + ' Uhr' : '') + (r.done ? '' : ' · ' + relDay(r.d))) : null, r.src === 'brief' && !r.done && c && s ? h('button', { type: 'button', class: 'btn small primary', onclick: () => Briefe.letter(c, s, r.typ, r.fach || '') }, 'Brief erstellen') : null, !r.done && r.d && r.d >= isoToday() ? ibtn('cal', 'Im Kalender erinnern', () => remToCal(r)) : null, ibtn('x', 'Löschen', () => { Vault.data.rem = Vault.data.rem.filter((x) => x !== r); Vault.save(); draw(); bus.emit('org'); })); };
        return h('section', { class: 'card' }, h('div', { class: 'row between' }, h('button', { type: 'button', class: 'btn primary', onclick: () => remDialog(S.currentClass, null).then(draw) }, icon('plus', 20), 'Erinnerung zu einem Schüler'), Vault.isEnc() ? h('button', { type: 'button', class: 'btn small', onclick: () => Vault.lock() }, icon('lock', 18), 'Sperren') : null),
          open.length ? h('div', { class: 'org-list' }, open.map(row)) : h('p', { class: 'hint' }, 'Keine offenen Erinnerungen.'),
          done.length ? h('details', { class: 'org-past' }, h('summary', 'Erledigt (' + done.length + ')'), done.map(row)) : null,
          h('p', { class: 'hint' }, 'Diese Erinnerungen stehen auch beim jeweiligen Schüler im Notenbuch.'));
      },
    };
    const draw = () => { body.replaceChildren(views[tab]()); };
    root.append(h('div', { class: 'page org' }, h('div', { class: 'row' }, tabs), body));
    ['org', 'vault', 'class', 'classes'].forEach((ev) => bus.on(ev, () => { if (root.isConnected && !root.contains(document.activeElement)) draw(); else if (ev === 'vault') draw(); }));
    this.draw = draw; draw();
  },
  onShow() { if (this.draw) this.draw(); },
});
