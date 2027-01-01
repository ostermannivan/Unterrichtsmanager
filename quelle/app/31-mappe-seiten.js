/* ---------- Mappe so ruhig wie die Klassenmappe ---------- */
(() => {
  MP_TABS.splice(0, MP_TABS.length, ['uebersicht', 'Übersicht'], ['schueler', 'Schüler'], ['noten', 'Noten'], ['kursbuch', 'Kursbuch'], ['erinnern', 'Erinnern'], ['sitzplan', 'Sitzplan'], ['teams', 'Teams'], ['turniere', 'Turniere']);
  MP_MORE.splice(0, MP_MORE.length, 'sitzplan', 'teams', 'turniere');
  delete MP_EMBED.noten; delete MP_EMBED.erinnern;
  MP_WIDGETS.splice(0, MP_WIDGETS.length, ['unterricht', 'Aktueller Unterricht'], ['checklisten', 'Offene Checklisten'], ['erinnerungen', 'Erinnerungen und Elternbriefe'], ['listen', 'Eintragungslisten'], ['striche', 'Fehlende Hausaufgaben'], ['noten', 'Auffällige Noten'], ['notiz', 'Notiz zur Klasse'], ['sitzplan', 'Sitzplan']);
  MP_WDEF.splice(0, MP_WDEF.length, 'unterricht', 'checklisten', 'erinnerungen', 'listen', 'striche');
  if (!Store.get('ov.v22', false)) { Store.set('mp.widgets', null); Store.set('ov.v22', true); }
})();

/* ---------- Bausteine ---------- */
function kmIco(ic, label, fn, cls) { return h('button', { type: 'button', class: 'km-ico' + (cls ? ' ' + cls : ''), title: label, 'aria-label': label, onclick: fn }, typeof ic === 'string' ? icon(ic, 22) : ic); }
/* Auswahl unten in der Mitte, wie in der Klassenmappe */
function kmPick(label, opts, val, onchange) {
  const list = opts.filter((o) => Array.isArray(o));
  const sel = h('select', { class: 'km-sel', 'aria-label': label }, opts.map((o) => (Array.isArray(o) ? h('option', { value: o[0] }, o[1]) : h('hr'))));
  sel.value = val; sel.addEventListener('change', () => onchange(sel.value));
  return h('label', { class: 'km-pick' }, sel, h('span', { class: 'km-pick-l' }, (list.find((o) => o[0] === val) || list[0])[1]), icon('down', 16));
}
function kmBottom(...picks) { return h('div', { class: 'km-bottom' }, picks.filter(Boolean)); }
function kmGroup(title, rows, opts = {}) {
  return h('section', { class: 'km-sec', id: opts.id || null }, title ? h('div', { class: 'km-sech' }, h('h3', title), opts.right || null) : null,
    h('div', { class: 'mp-list km-list' }, rows.length ? rows : h('div', { class: 'km-none' }, opts.empty || 'kein Eintrag vorhanden')));
}
function kmRow(ic, title, sub, onclick, right, cls) {
  return h(onclick ? 'button' : 'div', { type: onclick ? 'button' : null, class: 'km-row' + (cls ? ' ' + cls : ''), onclick },
    ic ? h('span', { class: 'km-ric' }, typeof ic === 'string' ? icon(ic, 22) : ic) : null,
    h('span', { class: 'km-rt' }, h('b', title), sub ? h('small', sub) : null), right || null, onclick ? h('span', { class: 'km-chev' }, icon('right', 16)) : null);
}
const kmName = (s) => { const p = nameSplit(s.name); return { first: p.first || '', last: p.last || s.name }; };
const kmInfo = (sid) => { const d = Vault.data; d.sinfo = d.sinfo || {}; return (d.sinfo[sid] = d.sinfo[sid] || {}); };
const kmGeb = (sid) => (Vault.open() && Vault.data.sinfo && Vault.data.sinfo[sid] && Vault.data.sinfo[sid].geb) || '';
const kmAge = (iso) => { if (!iso) return null; const b = new Date(iso + 'T12:00:00'), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a; };
const kmDate = (iso) => (iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4) : '');

/* Blatt, das von unten über die Mappe fährt (Schüler, Fach, Bewertung, Eintragen) */
function kmSheetHead(left, title, right) { return h('div', { class: 'km-shh' }, h('div', { class: 'km-hl' }, left || null), typeof title === 'string' ? h('h2', title) : title, h('div', { class: 'km-hr' }, right || null)); }

/* ---------- Kopfzeile und Seiten ---------- */
bus.on('vault', () => { if (Mappe.ui && !Mappe.extra && ['noten', 'kursbuch', 'erinnern'].includes(Mappe.tab)) Mappe.drawMain(); });

/* ---------- Übersicht ---------- */
function kmUebersicht(body, c) {
  const P = nbPeriod('hj'), vOpen = Vault.open();
  Mappe.hr.append(kmIco('plus', 'Neu', (e) => kmMenu(e.currentTarget, [
    { icon: 'todo', label: 'Checkliste', fn: async () => { const x = await mpChkNew(c); if (x) { Mappe.open('erinnern'); Mappe.sub = { kind: 'chk', id: x.id }; Mappe.drawMain(); } } },
    { icon: 'bell', label: 'Erinnerung', fn: () => (Vault.open() ? remDialog(c.id, null).then(() => Mappe.drawMain()) : Mappe.open('noten')) },
    { icon: 'edit', label: 'Eintragungsliste', fn: () => Listen.edit(c, null).then((l) => { if (l && l.id) { Mappe.listSel = l.id; Mappe.open('erinnern'); Mappe.sub = { kind: 'list' }; } Mappe.drawMain(); }) },
    { icon: 'home', label: 'Hausaufgabe', fn: () => { Store.set('km.kb', Object.assign({}, Store.get('km.kb', {}), { mode: 'ha' })); Mappe.kbDate = isoToday(); Mappe.open('kursbuch'); } },
    { sep: true },
    { icon: 'todo', label: 'To-do', fn: () => todoDialog(null, c.id).then((r) => { if (r) Mappe.drawMain(); }) },
    { icon: 'cal', label: 'Termin', fn: () => terminDialog(null).then((r) => { if (r) Mappe.drawMain(); }) },
    Vault.open() && c.students.length && !KMSET().hideGeb && !c.students.some((s) => kmGeb(s.id)) ? { icon: 'cake', label: 'Geburtstage', fn: () => gebImport(c) } : null].filter(Boolean))), kmToolsBtn(c));
  const rems = vOpen ? Vault.data.rem.filter((r) => r.cid === c.id && !r.done).sort((a, b) => String(a.d || '9').localeCompare(String(b.d || '9')) || String(a.time || '').localeCompare(String(b.time || ''))) : [];
  const due = vOpen && typeof Briefe !== 'undefined' ? Briefe.due().filter((x) => x.c.id === c.id) : [];
  const D = {
    tag() { return kmTagWidget(); },
    aufgaben() { return kmAufgWidget(c); },
    geburtstage() { return kmGebWidget(c); },
    unterricht() {
      const li = lessonInfo(), nl = Mappe.nextLesson(c);
      const cur = li.cur && li.cur.cell && fold(li.cur.cell.klasse || '') === fold(c.name) ? li.cur : null;
      const t = cur ? (cur.cell.fach || 'Unterricht') + ', ' + cur.p.label + '. Stunde' : nl ? 'Nächste Stunde: ' + nl.txt : 'Kein Unterricht im Stundenplan';
      const s = cur ? 'noch ' + cur.left + ' Min.' : 'derzeit kein Unterricht';
      return kmGroup('Aktueller Unterricht', [kmRow('users', t, s, () => (cur ? Mode.set('unterricht') : Mappe.open('heute')))]);
    },
    checklisten() {
      const open = ORG.abgaben.filter((x) => x.cid === c.id && c.students.some((s) => !x.got[s.id]));
      return kmGroup('Checklisten', open.map((x) => kmChkRow(c, x)), { empty: 'Keine offenen.', right: kmNewBtn('Neue Checkliste', async () => { const x = await mpChkNew(c); if (x) { Mappe.open('erinnern'); Mappe.sub = { kind: 'chk', id: x.id }; Mappe.drawMain(); } }) });
    },
    erinnerungen() {
      if (!vOpen) return kmGroup('Erinnerungen', [kmRow('lock', 'Das Notenbuch ist gesperrt', 'Zum Entsperren antippen', () => Mappe.open('noten'))]);
      const rows = due.map((x) => kmRow('letter', 'Elternbrief: ' + x.s.name, (x.level + 1) + '. Brief · ' + x.n + '× ' + BRIEF_TYP[x.typ].kurz + (x.fach ? ' in ' + x.fach : ''), () => Briefe.letter(x.c, x.s, x.typ, x.fach).then(() => Mappe.drawMain()), null, 'km-warn'))
        .concat(rems.map((r) => kmRemRow(c, r)));
      return kmGroup('Erinnerungen', rows, { empty: 'Keine offenen.', right: kmNewBtn('Neue Erinnerung', () => remDialog(c.id, null).then(() => Mappe.drawMain())) });
    },
    listen() { const L = Listen.of(c.id); return kmGroup('Eintragungslisten', L.map((l) => kmListRow(c, l)), { empty: 'Noch keine.', right: kmNewBtn('Neue Eintragungsliste', () => Listen.edit(c, null).then((l) => { if (l && l.id) { Mappe.listSel = l.id; Mappe.open('erinnern'); Mappe.sub = { kind: 'list' }; } Mappe.drawMain(); })) }); },
    hausaufgaben() { return kmHaWidget(c); },
    nachschreiben() { const L = nachListe(c); return L.length ? kmGroup('Nachschreiben', L.map((x) => nachRow(x, () => Mappe.drawMain()))) : null; },
    striche() {
      if (!vOpen) return null;
      const cnt = {}, fa = {};
      Vault.data.entries.forEach((e) => { if (e.cid === c.id && e.typ === 'ha' && inP(e.d, P)) { cnt[e.sid] = (cnt[e.sid] || 0) + 1; if (e.fach) (fa[e.sid] = fa[e.sid] || {})[e.fach] = 1; } });
      const top = c.students.filter((s) => cnt[s.id]).sort((a, b) => cnt[b.id] - cnt[a.id] || a.name.localeCompare(b.name, 'de'));
      return top.length ? kmGroup('Fehlende Hausaufgaben (' + P.label + ')', top.map((s) => {
        const br = due.some((x) => x.s.id === s.id && x.typ === 'ha');
        return kmRow('home', s.name, cnt[s.id] + (cnt[s.id] === 1 ? ' HA-Eintrag' : ' HA-Einträge') + ' im Halbjahr' + (fa[s.id] ? ' · ' + Object.keys(fa[s.id]).join(', ') : '') + (br ? ' · Elternbrief fällig' : ''), () => Mappe.open('striche'), h('span', { class: 'tally small' }, tallyMarks(cnt[s.id])), br ? 'km-warn' : '');
      })) : null;
    },
    noten() {
      if (!vOpen) return null;
      const C = Vault.cls(c.id), out = [];
      c.students.forEach((s) => C.faecher.forEach((F) => { const z = nbCalc(C, F, s.id, P).z; if (z != null && z >= NB_BAD - 0.5) out.push({ s, F, z }); }));
      out.sort((a, b) => b.z - a.z);
      return out.length ? kmGroup('Auffällige Noten (' + P.label + ')', out.map((x) => kmRow(h('span', { class: 'wg-g ' + gradeTone(x.z) }, fmtG(x.z)), x.s.name, x.F.name + (x.z >= NB_BAD ? ' · gefährdet' : ' · knapp'), () => kmStudent(c, x.s)))) : null;
    },
    notiz() {
      const n = notesFor(c.id), ta = h('textarea', { class: 'inp wg-note', 'aria-label': 'Notiz zur Klasse', placeholder: 'Was ist bei ' + c.name + ' gerade wichtig?', oninput: () => { n.text = ta.value; save('notes'); } }); ta.value = n.text || '';
      return h('section', { class: 'km-sec' }, h('div', { class: 'km-sech' }, h('h3', 'Notiz zur Klasse')), ta);
    },
    sitzplan() {
      const m = mpData(c.id); if (!m || !Object.keys(m.sitz.pos || {}).length) return null;
      const room = spRoomStatic(c, m, 'sp-room mini'), box = h('button', { type: 'button', class: 'wg-sp', onclick: () => Mappe.open('sitzplan'), 'aria-label': 'Sitzplan öffnen' }, room);
      const fit = () => { const k = box.clientWidth / SP_W; if (!k) return; room.style.transform = `scale(${k})`; box.style.height = SP_H * k + 'px'; };
      requestAnimationFrame(fit); new ResizeObserver(fit).observe(box);
      return h('section', { class: 'km-sec' }, h('div', { class: 'km-sech' }, h('h3', 'Sitzplan')), box);
    },
  };
  /* Nur Kästen zeigen, in denen etwas steht; »Mein Tag« bleibt immer */
  const voll = (x, id) => id === 'tag' || id === 'geburtstage' && !c.students.some((s) => kmGeb(s.id)) ? id === 'tag' : !x.querySelector('.km-none') || !!x.querySelector('.km-row');
  const secs = mpWidgetCfg().filter((w) => w.on && D[w.id]).map((w) => { try { const x = D[w.id](); return x && voll(x, w.id) ? x : null; } catch (e) { console.warn(w.id, e); return null; } }).filter(Boolean);
  const ab = abHinweis(c); if (ab) secs.splice(secs[0] && secs[0].classList.contains('tg-box') ? 1 : 0, 0, ab);
  const note = (notesFor(c.id).text || '').trim();
  body.append(h('div', { class: 'mp-scroll km-scroll' },
    h('div', { class: 'km-title' }, h('h1', mpClassLabel(c)), h('span', 'Schuljahr ' + schoolYear().replace('/', '/20') + ' · ' + P.label),
      note && !mpWidgetCfg().some((w) => w.id === 'notiz' && w.on) ? h('button', { type: 'button', class: 'mp-cnote', onclick: () => mpNoteDialog(c) }, icon('edit', 15), h('span', note.split('\n')[0])) : null),
    secs, secs.length > 1 ? null : h('p', { class: 'km-calm' }, 'Bei ' + c.name + ' ist gerade nichts offen.')),
  h('button', { type: 'button', class: 'km-fab', 'aria-label': 'Sitzplan öffnen', onclick: () => Mappe.open('sitzplan') }, icon('seat', 24), h('small', 'Sitzplan')));
  const tt = body.querySelector('.km-title');
  if (Vault.open() && tt) { Undo.enter('ov:' + c.id, () => Mappe.drawMain()); tt.append(h('div', { class: 'km-tundo' }, ...Undo.buttons(true))); }
}
function kmChkRow0(c, x) {
  const n = mpChkDone(c, x), N = c.students.length;
  return kmRow(h('span', { class: 'km-chk' + (n >= N ? ' done' : '') }, icon('check', 16)), x.t, 'Stand: ' + n + ' erledigt | ' + (N - n) + ' offen' + (x.due ? ' · bis ' + relDay(x.due) : ''), () => { Mappe.open('erinnern'); Mappe.sub = { kind: 'chk', id: x.id }; Mappe.drawMain(); });
}
function kmListRow0(c, l) { return kmRow('edit', l.t, Listen.countLabel(l), () => { Mappe.listSel = l.id; Mappe.open('listen'); }); }
function kmRemRow0(c, r) {
  const s = c.students.find((x) => x.id === r.sid), late = r.d && r.d <= isoToday();
  const done = h('button', { type: 'button', class: 'mp-done', title: 'Erledigt', 'aria-label': 'Erledigt: ' + r.t, onclick: (e) => { e.stopPropagation(); mpRemDone(r); } }, icon('check', 18));
  return kmRow('bell', r.t, [s ? s.name : 'Ganze Klasse', r.d ? relDay(r.d) + (r.time ? ', ' + r.time + ' Uhr' : '') : ''].filter(Boolean).join(' · '), () => remDialog(c.id, r.sid || null, r).then(() => Mappe.drawMain()), done, late ? 'km-late' : '');
}

/* ---------- Schüler ---------- */

/* Schülerblatt: Stammdaten, Noten, Kursbuch, Notizen, Erinnerungen */
function kmReport(c, s, per, ohneNotizen) {
  const C = Vault.cls(c.id), P = nbPeriod(per || 'hj'), E = Vault.data.entries.filter((e) => e.cid === c.id && e.sid === s.id && inP(e.d, P));
  const cnt = (t) => E.filter((e) => e.typ === t).length;
  printSheet([h('div', { class: 'el-print' }, h('h1', 'Schülerbericht: ' + natName(s.name)), h('p', mpClassLabel(c) + ' · ' + P.label + ' · Stand ' + fmtLong(isoToday())),
    h('h2', 'Noten'), h('table', h('thead', h('tr', h('th', 'Fach'), h('th', 'Teilnoten'), h('th', 'Zeugnis'))), h('tbody', C.faecher.map((F) => { const z = nbCalc(C, F, s.id, P); return h('tr', h('td', F.name), h('td', nbKats(F, C).map((k) => k.name + ' ' + (fmtG(z[k.id]) || '–')).join(' · ')), h('td', fmtG(z.z) || '–')); }))),
    h('h2', 'Kursbuch'), h('p', 'Hausaufgaben vergessen: ' + cnt('ha') + ' · Material vergessen: ' + cnt('mat') + ' · Fehlt: ' + cnt('fz') + ' · Verspätet: ' + cnt('vsp')),
    !ohneNotizen && E.some((e) => ['notiz', 'vorfall', 'lob'].includes(e.typ)) ? [h('h2', 'Notizen'), h('ul', E.filter((e) => ['notiz', 'vorfall', 'lob'].includes(e.typ)).map((e) => h('li', fmtD(e.d) + ' ' + NB_TYP[e.typ] + ': ' + e.text)))] : null)], false);
}

/* ---------- Noten: Fächerliste wie in der Klassenmappe ---------- */
const KM_SPIEGEL = ['#BFE6B5', '#DCEFB3', '#F4ECA6', '#F8D9A0', '#F6C4A2', '#F1A9A4'];
function kmAvg(vals) { const v = vals.filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
const kmCurH = () => (nbPeriod('hj').label.startsWith('1') ? 'h1' : 'h2');
function kmNb() { const t = toolById.noten; Shell.ensure(t); return t; }
async function kmNewBew(c, F) {
  const C = Vault.cls(c.id);
  if (!F) {
    if (!C.faecher.length) { const t = kmNb(); const n0 = C.faecher.length; await kmAddFach(c); if (C.faecher.length === n0) return; F = C.faecher[C.faecher.length - 1]; void t; }
    else if (C.faecher.length === 1) F = C.faecher[0];
    else { const fid = await Dialog.open({ title: 'Neue Bewertung: welches Fach?', body: h('div', { class: 'chips' }, C.faecher.map((G) => h('button', { type: 'button', class: 'chip fach-chip', style: `--fc:${fachColor(G.name)}`, onclick: (e) => e.target.closest('.modal')._close(G.id) }, h('i', { class: 'fach-dot' }), G.name))), buttons: [{ label: 'Abbrechen', value: null }] }); F = C.faecher.find((x) => x.id === fid); if (!F) return; }
  }
  const n0 = C.bew.length; await kmNb().editCol(F, C, null, null);
  const b = C.bew.length > n0 ? C.bew[C.bew.length - 1] : null;
  Mappe.drawMain();
  if (b) kmFach(c, F.id, null, b.id);
}
function kmNotenTabelle(body, c) {
  if (!Vault.cls(c.id).faecher.length) { Store.set('km.nview', 'faecher'); kmNoten(body, c); return; }
  const t = kmNb(); if (t.openTab) t.openTab('noten');
  Mappe.hr.append(kmIco('plus', 'Neue Bewertung', () => t.addNote()));
  const box = h('div', { class: 'mp-embed km-tab' }); body.append(box);
  Mappe.embed(box, 'noten');
}
function kmPrintNoten(c, P) {
  const C = Vault.cls(c.id);
  printSheet(C.faecher.map((F) => { const K = nbKats(F, C); return h('div', { class: 'el-print' }, h('h1', F.name + ' · ' + mpClassLabel(c) + ' · ' + P.label),
    h('table', h('thead', h('tr', h('th', 'Name'), K.map((k) => h('th', k.name)), h('th', 'Zeugnis'))), h('tbody', c.students.map((s) => { const z = nbCalc(C, F, s.id, P); return h('tr', h('td', s.name), K.map((k) => h('td', fmtG(z[k.id]) || '–')), h('td', h('b', fmtG(z.z) || '–'))); })))); }), true);
}
/* Fach-Blatt: Bewertungen nach Kategorie, darunter die Bewertungsansicht mit Notenspiegel */
function kmFach(c, fid, per0, bid0) {
  const st = { per: per0 || kmCurH(), kat: '*', bid: bid0 || null };
  const sh = kmSheet(() => Mappe.drawMain());
  const draw = () => {
    if (!sh.alive()) return;
    const C = Vault.cls(c.id), F = C.faecher.find((x) => x.id === fid); if (!F) { sh.close(); return; }
    const K = nbKats(F, C), b = st.bid && C.bew.find((x) => x.id === st.bid && x.fid === F.id);
    if (b) { drawBew(C, F, b); return; }
    st.bid = null;
    const P = kmPer(st.per), zP = (p) => kmAvg(c.students.map((s) => nbCalc(C, F, s.id, kmPer(p)).z));
    const menu = (e) => mpPop(e.currentTarget, [
      ['plus', 'Neue Bewertung', () => kmNewBewIn(C, F)],
      ['gear', 'Fach, Farbe und Gewichtung', async () => { await kmNb().editFach(c, C, F); draw(); }],
      ['star', st.per === 'alle' ? 'Ganzjahresnoten festlegen' : 'Halbjahresnoten festlegen', () => kmZeugSheet(c, F.id, st.per === 'alle' ? 'sj' : st.per, draw)],
      ['print', 'Notenübersicht drucken', () => kmPrintNoten(c, P)],
      ['grid', 'In der Notentabelle bearbeiten', () => { const t = kmNb(); if (t.setFach) t.setFach(c.id, F.id, st.per === 'alle' ? 'sj' : 'hj'); Store.set('km.nview', 'tabelle'); sh.close(); Mappe.open('noten'); }]]);
    const list = C.bew.filter((x) => x.fid === F.id && inP(x.d, P) && (st.kat === '*' || x.kat === st.kat)).sort((a, b2) => (a.d < b2.d ? -1 : a.d > b2.d ? 1 : 0));
    const groups = K.filter((k) => st.kat === '*' || k.id === st.kat).map((k) => {
      const bs = list.filter((x) => x.kat === k.id);
      if (!bs.length && st.kat === '*') return null;
      return h('section', { class: 'km-sec' }, h('div', { class: 'km-sech' }, h('h3', 'Kategorie: ' + k.name)), h('div', { class: 'mp-list km-list' }, bs.length ? bs.map((x) => {
        const avg = kmAvg(c.students.map((s) => { const g = parseGrade(x.n[s.id]); return g ? g.v : null; }));
        return kmSwBew(C, x, draw, kmRow(h('span', { class: 'km-badge', style: `--kc:${k.farbe}` }, h('b', x.kurz || k.kurz), h('small', 'Ø ' + (fmtG(avg) || '–'))), x.t && x.t !== k.name ? x.t : kmDate(x.d), k.name + ' vom ' + kmDate(x.d), () => { st.bid = x.id; draw(); }, (x.g || 1) !== 1 ? h('span', { class: 'km-gw' }, gwLabel(x.g)) : null));
      }) : h('div', { class: 'km-none' }, 'Noch keine Bewertung')));
    }).filter(Boolean);
    sh.box.replaceChildren(
      kmSheetHead(kmIco('down', 'Schließen', sh.close), seg([['alle', 'Alle'], ['h1', '1. Hbj.'], ['h2', '2. Hbj.']], st.per, (v) => { st.per = v; draw(); }), [kmIco('plus', 'Neue Bewertung', () => kmNewBewIn(C, F)), kmIco('more', 'Mehr', menu)]),
      h('div', { class: 'km-shb' },
        h('div', { class: 'km-ftitle' }, h('h1', h('i', { class: 'km-fdot', style: `--fc:${fachColor(F.name)}` }), F.name), h('span', P.label + ': Ø ' + (fmtG(zP(st.per)) || '–')), h('small', '1. Hbj: ' + (zP('h1') != null ? 'Ø ' + fmtG(zP('h1')) : '/') + ' | 2. Hbj: ' + (zP('h2') != null ? 'Ø ' + fmtG(zP('h2')) : '/'))),
        h('div', { class: 'km-katseg' }, seg([['*', 'Alle Kategorien']].concat(K.map((k) => [k.id, k.name])), st.kat, (v) => { st.kat = v; draw(); })),
        groups.length ? groups : h('p', { class: 'km-calm' }, 'Im ' + P.label + ' gibt es noch keine Bewertung. Oben mit + anlegen.')));
  };
  const kmNewBewIn = async (C, F) => { const n0 = C.bew.length; await kmNb().editCol(F, C, null, st.kat !== '*' ? st.kat : null); if (C.bew.length > n0) st.bid = C.bew[C.bew.length - 1].id; draw(); };
  const drawBew = (C, F, b) => {
    const k = nbKat(F, b.kat), vals = c.students.map((s) => { const g = parseGrade(b.n[s.id]); return g ? g.v : null; }), avg = kmAvg(vals);
    const sp = [0, 0, 0, 0, 0, 0]; vals.forEach((v) => { if (v != null) sp[Math.min(6, Math.max(1, Math.round(v))) - 1]++; });
    const set = (s) => kmGradeSheet(c, C, F, b, s, draw);
    const groups = [], seen = {};
    c.students.forEach((s, i) => { const L = (kmName(s).last || s.name).charAt(0).toUpperCase(); if (!seen[L]) { seen[L] = { L, rows: [] }; groups.push(seen[L]); } seen[L].rows.push([s, i]); });
    sh.box.replaceChildren(
      kmSheetHead(kmIco('back', 'Zurück zum Fach', () => { st.bid = null; draw(); }), 'Bewertungsansicht', [kmIco('edit', 'Bewertung bearbeiten', async () => { await kmNb().editCol(F, C, b); draw(); }), kmIco('print', 'Bewertung drucken', () => printSheet([h('div', { class: 'el-print' }, h('h1', F.name + ': ' + (b.t || k.name) + ' vom ' + kmDate(b.d)), h('p', mpClassLabel(c) + ' · Ø ' + (fmtG(avg) || '–') + ' · Notenspiegel ' + sp.map((n, i) => i + 1 + ': ' + n).join(', ')), h('table', h('tbody', c.students.map((s) => h('tr', h('td', s.name), h('td', b.n[s.id] || '')))))) ], false))]),
      h('div', { class: 'km-shb' },
        h('div', { class: 'km-bhead' }, h('div', h('h1', b.t && b.t !== k.name ? b.t : kmDate(b.d)), h('small', k.name + ' | ' + gwLabel(b.g || 1))), h('div', { class: 'km-bavg' }, h('b', 'Ø ' + (fmtG(avg) || '–')), h('small', 'vom ' + kmDate(b.d)))),
        h('div', { class: 'km-spiegel', 'aria-label': 'Notenspiegel' }, sp.map((n, i) => h('div', { class: 'km-sp', style: `--sc:${KM_SPIEGEL[i]}` }, h('small', String(i + 1)), h('b', String(n))))),
        groups.map((g) => h('section', { class: 'km-letter' }, h('div', { class: 'km-lh' }, g.L), g.rows.map(([s, i]) => h('div', { class: 'km-srow' }, h('button', { type: 'button', class: 'km-sname', onclick: () => set(s) }, kmAva(s), h('span', { class: 'km-rt' }, h('b', (i + 1) + '. ' + s.name), nachText(c, F, b, s))),
          h('button', { type: 'button', class: 'km-grade ' + gradeTone((parseGrade(b.n[s.id]) || {}).v), 'aria-label': 'Note für ' + s.name, onclick: () => set(s) }, b.n[s.id] || '–'))))),
        h('p', { class: 'km-calm' }, 'Note antippen zum Ändern. Grün bis 2,3, rot ab 4,2.')));
  };
  draw();
  return sh;
}

/* ---------- Kursbuch: Tag mit Abschnitten, Eintragen über den Stift ---------- */
const KM_KB = [['fz', 'Fehlzeiten'], ['ha', 'Hausaufgaben'], ['mat', 'Material'], ['m', 'Mündliche Noten'], ['hj', 'Strichliste (Halbjahr)']];
/* Eintragen: Namen antippen, wie gewohnt */

/* ---------- Erinnern: Listen oder Erinnerungen ---------- */
function kmErinnern(body, c) {
  const sub = Mappe.sub, back = () => { Mappe.sub = null; Mappe.drawMain(); };
  if (sub && sub.kind === 'list') { Mappe.hl.append(h('button', { type: 'button', class: 'km-backbtn', onclick: back }, icon('back', 20), 'Zurück')); mpListen(body, c); return; }
  if (sub && sub.kind === 'chk') {
    const x = ORG.abgaben.find((a) => a.id === sub.id && a.cid === c.id);
    if (x) { Mappe.hl.append(h('button', { type: 'button', class: 'km-backbtn', onclick: back }, icon('back', 20), 'Zurück')); mpChkView(body, c, x, back); const b = body.querySelector('.mp-back'); if (b) b.remove(); return; }
    Mappe.sub = null;
  }
  const view = Store.get('km.erv', 'listen');
  Mappe.hr.append(kmIco('plus', 'Neu', (e) => mpPop(e.currentTarget, [
    ['check', 'Neue Checkliste', async () => { const x = await mpChkNew(c); if (x) { Mappe.sub = { kind: 'chk', id: x.id }; Mappe.drawMain(); } }],
    ['edit', 'Neue Eintragungsliste', () => Listen.edit(c, null).then((l) => { if (l && l.id) { Mappe.listSel = l.id; Mappe.sub = { kind: 'list' }; } Mappe.drawMain(); })],
    ['bell', 'Neue Erinnerung', () => remDialog(c.id, null).then(() => Mappe.drawMain())]])));
  let secs;
  if (view === 'listen') {
    const chk = ORG.abgaben.filter((x) => x.cid === c.id), N = c.students.length;
    const open = chk.filter((x) => c.students.some((s) => !x.got[s.id])), done = chk.filter((x) => !open.includes(x));
    const chkRow = (x) => { const miss = N - mpChkDone(c, x); return kmRow(h('span', { class: 'km-chk' + (miss ? '' : ' done') }, icon(miss ? 'x' : 'check', 15)), x.t, x.due ? 'bis ' + relDay(x.due) : null, () => { Mappe.sub = { kind: 'chk', id: x.id }; Mappe.drawMain(); }, h('span', { class: 'km-count' + (miss ? '' : ' ok') }, miss ? String(miss) : '✓')); };
    secs = [kmGroup('Checklisten', open.concat(done).map((x) => kmSwChk(chkRow(x), c, x)), { empty: 'Noch keine.' }),
      kmGroup('Eintragungslisten', Listen.of(c.id).map((l) => kmListRow(c, l)), { empty: 'Noch keine.' })];
  } else if (view === 'notizen') {
    secs = kmNotizSecs(c);
  } else {
    const rem = Vault.data.rem.filter((r) => r.cid === c.id), open = rem.filter((r) => !r.done).sort((a, b) => String(a.d || '9').localeCompare(String(b.d || '9'))), done = rem.filter((r) => r.done).sort((a, b) => b.done - a.done);
    const due = Briefe.due().filter((x) => x.c.id === c.id);
    const undo = (r) => { const s = c.students.find((x) => x.id === r.sid); return kmRow('check', r.t, (s ? s.name + ' · ' : '') + 'erledigt am ' + fmtDate(r.done), null, h('button', { type: 'button', class: 'btn small', onclick: () => { r.done = 0; Vault.save(); bus.emit('org'); Mappe.drawMain(); } }, 'Zurückholen')); };
    secs = [due.length ? kmGroup('Elternbriefe fällig', due.map((x) => kmRow('letter', 'Elternbrief: ' + x.s.name, (x.level + 1) + '. Brief · ' + x.n + '× ' + BRIEF_TYP[x.typ].kurz + (x.fach ? ' in ' + x.fach : ''), () => Briefe.letter(x.c, x.s, x.typ, x.fach).then(() => Mappe.drawMain()), null, 'km-warn'))) : null,
      ...kmRemGroups(c, open),
      done.length ? h('details', { class: 'mp-donebox' }, h('summary', 'Erledigte Erinnerungen (' + done.length + ')'), h('div', { class: 'mp-list km-list' }, done.slice(0, 30).map((r) => kmSwRemDone(undo(r), c, r)))) : null];
  }
  body.append(h('div', { class: 'mp-scroll km-scroll' }, secs.filter(Boolean)), kmBottom(kmPick('Was zeigen?', [['erinnerungen', 'Erinnerungen'], ['listen', 'Listen'], ['notizen', 'Notizen']], view, (v) => { Store.set('km.erv', v); Mappe.drawMain(); })));
}

