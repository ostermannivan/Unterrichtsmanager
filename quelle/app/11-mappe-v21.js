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
/* Checkliste abhaken: Liste von oben nach unten oder Sitzplan */
function mpChkView(body, c, x, back) {
  const N = c.students.length, redo = () => Mappe.drawMain(), n = mpChkDone(c, x);
  const view = Store.get('chk.view', 'liste');
  const tog = (s) => { if (x.got[s.id]) delete x.got[s.id]; else x.got[s.id] = Date.now(); orgSave(); redo(); };
  const menu = (e) => mpPop(e.currentTarget, [
    ['edit', 'Umbenennen', async () => { const t = await Dialog.prompt('Name der Checkliste', x.t); if (t && t.trim()) { x.t = t.trim(); orgSave(); redo(); } }],
    ['check', 'Alle abhaken', () => { c.students.forEach((s) => { if (!x.got[s.id]) x.got[s.id] = Date.now(); }); orgSave(); redo(); }],
    ['undo', 'Alle wieder offen', () => { x.got = {}; orgSave(); redo(); }],
    ['trash', 'Checkliste löschen', async () => { if (await Dialog.confirm('Die Checkliste „' + x.t + '“ löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true)) { trPut('chk', x.t, 'Checkliste', x); ORG.abgaben = ORG.abgaben.filter((y) => y !== x); orgSave(); back(); } }, true]]);
  if (Mappe.hr) Mappe.hr.append(kmIco('more', 'Mehr', menu));
  Undo.enter('chk:' + x.id, redo);
  const head = h('div', { class: 'chk-head' },
    h('div', { class: 'chk-ht' }, h('h1', x.t), h('span', [c.name, x.due ? 'bis ' + fmtLong(x.due) : '', x.betrag].filter(Boolean).join(' · '))),
    h('div', { class: 'km-tundo chk-undo' }, ...Undo.buttons(true)), h('div', { class: 'chk-prog' + (n >= N && N ? ' done' : '') }, h('b', n + ' von ' + N), h('span', 'erledigt'), h('i', h('em', { style: `width:${N ? Math.round((n / N) * 100) : 0}%` }))));
  const segEl = h('div', { class: 'chk-seg' }, seg([['liste', 'Liste'], ['sitz', 'Sitzplan']], view, (v) => { Store.set('chk.view', v); redo(); }));
  let main;
  if (view === 'sitz') {
    const m = mpData(c.id), z = m ? spSitz(m) : null, pos = z ? z.pos : {};
    if (!z || !Object.keys(pos).length) main = h('div', { class: 'mp-empty' }, h('div', { class: 'mp-book' }, icon('seat', 50)), h('h2', 'Noch kein Sitzplan'), h('button', { type: 'button', class: 'btn primary', onclick: () => Mappe.open('sitzplan') }, 'Sitzplan anlegen'));
    else {
      const col = spColors(c, m), room = h('div', { class: 'sp-room live' }), wrap = h('div', { class: 'sp-wrap spl-wrap chk-wrap' }, room);
      room.append(h('div', { class: 'sp-board' }, 'Tafel'), ...z.seats.map((p) => h('i', { class: 'sp-seat', style: `left:${p[0]}px;top:${p[1]}px` })),
        ...c.students.filter((s) => pos[s.id]).map((s) => {
          const el = spCardEl(s, col[s.id]); el.style.left = pos[s.id][0] + 'px'; el.style.top = pos[s.id][1] + 'px';
          if (x.got[s.id]) { el.classList.add('spl-has'); el.append(h('em', { class: 'spl-badge ok' }, icon('check', 18))); }
          el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', s.name + (x.got[s.id] ? ', erledigt' : ''));
          el.addEventListener('click', () => tog(s));
          el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(s); } });
          return el;
        }));
      const fit = () => { const w = wrap.clientWidth - 2, hh = wrap.clientHeight - 2; if (!w || !hh) return; const k = Math.min(w / SP_W, hh / SP_H); room.style.transform = `scale(${k})`; room.style.left = Math.max(0, (w - SP_W * k) / 2) + 'px'; };
      requestAnimationFrame(fit); new ResizeObserver(fit).observe(wrap);
      const un = c.students.filter((s) => !pos[s.id]);
      main = h('div', { class: 'chk-sp' }, wrap, un.length ? h('div', { class: 'chk-unpl' }, un.map((s) => h('button', { type: 'button', class: 'zg-chip' + (x.got[s.id] ? ' chk-on' : ''), onclick: () => tog(s) }, x.got[s.id] ? icon('check', 15) : null, s.name))) : null);
    }
  } else {
    main = h('div', { class: 'mp-list km-list chk-list' }, c.students.map((s) => {
      const on = !!x.got[s.id], at = on && typeof x.got[s.id] === 'number' && x.got[s.id] > 1e9 ? new Date(x.got[s.id]) : null;
      return h('button', { type: 'button', class: 'chk-row' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => tog(s) },
        avatar(s.name), h('span', { class: 'chk-n' }, h('b', s.name), on && at ? h('small', 'erledigt am ' + fmtDate(at.getTime())) : null),
        h('span', { class: 'chk-box' }, on ? icon('check', 18) : null));
    }));
  }
  body.append(h('div', { class: 'mp-scroll km-scroll chk-page' + (view === 'sitz' ? ' sitz' : '') }, head, segEl, main));
}

/* ---------- Kursbuch: ein Tag zum Eintragen, dazu das Halbjahr als Strichliste ---------- */
const KB_MODES = [['ha', 'Hausaufgaben'], ['mat', 'Material'], ['vsp', 'Verspätet'], ['fz', 'Fehlt'], ['m', 'Mündliche Note']];
function kbShift(iso, k) { const d = new Date(iso + 'T12:00:00'); do { d.setDate(d.getDate() + k); } while (d.getDay() === 0 || d.getDay() === 6); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function kbLessons(c, iso) {
  const day = new Date(iso + 'T12:00:00').getDay() - 1; if (day < 0 || day > 4) return [];
  return S.plan.periods.map((p, i) => ({ p, i, cell: S.plan.cells[day + '-' + i] })).filter((x) => x.cell && !(x.cell.cont && (S.plan.cells[day + '-' + (x.i - 1)] || {}).dbl) && fold(x.cell.klasse || '') === fold(c.name)).map((x) => x.cell.dbl && S.plan.periods[x.i + 1] ? Object.assign(x, { p: Object.assign({}, x.p, { label: x.p.label + '. und ' + S.plan.periods[x.i + 1].label, end: S.plan.periods[x.i + 1].end }) }) : x);
}

