/* ===== näher an der Klassenmappe ===== */
Object.assign(ICONS, {
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  person: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.8 3.6-5.6 7-5.6s6.2 1.8 7 5.6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  sigma: '<path d="M17 5H7l5.5 7L7 19h10"/>',
});

/* ---------- Stundenplan: ab 8 Uhr, Nachmittag nur auf Wunsch ---------- */
const PLAN_STD27 = [['1', '08:00', '08:45'], ['2', '08:45', '09:30'], ['3', '09:50', '10:35'], ['4', '10:35', '11:20'], ['5', '11:35', '12:20'], ['6', '12:20', '13:05'], ['7', '13:30', '14:15'], ['8', '14:15', '15:00']].map(([label, start, end]) => ({ label, start, end }));
(() => {
  if (Store.get('plan.v27', false)) return;
  Store.set('plan.v27', true);
  /* Unterricht beginnt um 8 Uhr: Zeiten, die vorher anfangen (alte Platzhalter ab 7:45), werden ersetzt. Einträge hängen an der Stundennummer und bleiben erhalten. */
  const P = S.plan.periods;
  if (!P.length || hm(P[0].start) < 8 * 60 || JSON.stringify(P) === JSON.stringify(defaultPeriods())) {
    S.plan.periods = PLAN_STD27.map((p, i) => Object.assign({}, p, P[i] && P[i].label && !/^\d+$/.test(P[i].label) ? { label: P[i].label } : {})).concat(P.slice(PLAN_STD27.length));
    save('plan');
  }
})();
function planIsPm(i) { const p = S.plan.periods[i], a = p ? hm(p.start) : null; return a != null && a >= 13 * 60 + 10; }
function planRowVisible(i, days) {
  if (!planIsPm(i) || Store.get('plan.nm', false)) return true;
  for (let d = 0; d < 5; d++) if (S.plan.cells[d + '-' + i]) return true;
  if (days) { const all = LP.all(); if (days.some((iso) => lpHasContent(all[lpKey(iso, i)]))) return true; }
  return false;
}
function planNmToggle(redraw) {
  if (!S.plan.periods.some((p, i) => planIsPm(i))) return null;
  return toggle('Nachmittag zeigen', Store.get('plan.nm', false), (v) => { Store.set('plan.nm', v); redraw(); bus.emit('lp'); }, 'planNm');
}

/* ---------- Menü mit Untermenüs wie auf dem iPad ---------- */
function kmMenu(anchor, items) {
  const pops = [];
  const closeAll = () => { pops.forEach((p) => p.remove()); pops.length = 0; document.removeEventListener('pointerdown', out, true); document.removeEventListener('keydown', key, true); };
  const out = (e) => { if (!pops.some((p) => p.contains(e.target))) closeAll(); };
  const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeAll(); } };
  const open = (list, level, x, y, above) => {
    while (pops.length > level) pops.pop().remove();
    const pop = h('div', { class: 'pop mp-pop km-menu' }, list.filter(Boolean).map((it) => {
      if (it.sep) return h('div', { class: 'km-msep' });
      if (it.head) return h('div', { class: 'km-mhead' }, it.head);
      const b = h('button', { type: 'button', class: 'mp-pop-item' + (it.danger ? ' danger' : '') + (it.sub ? ' has-sub' : '') },
        h('span', { class: 'km-mchk' }, it.check ? icon('check', 16) : null), it.icon ? icon(it.icon, 19) : null, h('span', { class: 'km-ml' }, it.label), it.sub ? h('span', { class: 'km-mchev' }, icon('right', 15)) : null);
      b.addEventListener('click', () => {
        if (it.sub) { const r = b.getBoundingClientRect(); open(typeof it.sub === 'function' ? it.sub() : it.sub, level + 1, r.right + 6, r.top - 6); [...pop.children].forEach((x) => x.classList.toggle('on', x === b)); return; }
        if (it.keep) { it.fn(); const r = pop.getBoundingClientRect(); open(list, level, r.left, r.top); if (level > 0 && pops[level - 1]) { /* Häkchen im Untermenü neu zeichnen */ } return; }
        closeAll(); it.fn();
      });
      return b;
    }));
    document.body.append(pop); pops.push(pop);
    const w = pop.offsetWidth, hh = pop.offsetHeight;
    let L = x, T = y; if (L + w > innerWidth - 8) L = level ? Math.max(8, x - w - pops[level - 1].offsetWidth - 12) : innerWidth - w - 8; if (T + hh > innerHeight - 8) T = above != null && above - hh - 8 >= 8 ? above - hh - 8 : Math.max(8, innerHeight - hh - 8);
    pop.style.left = Math.max(8, L) + 'px'; pop.style.top = T + 'px';
    if (!KM_REDUCE()) pop.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: KM_EASE });
  };
  const r = anchor.getBoundingClientRect();
  open(items, 0, r.left, r.bottom + 8, r.top);
  setTimeout(() => { document.addEventListener('pointerdown', out, true); document.addEventListener('keydown', key, true); }, 0);
}

/* ---------- Schülerdaten: Geburtstag, Geschlecht, Wohnort, Gruppe ---------- */
const sInfo = (sid) => (Vault.open() && Vault.data.sinfo && Vault.data.sinfo[sid]) || {};
const SEX_L = { m: 'männlich', w: 'weiblich', d: 'divers' };
function sexNorm(t) { const v = fold(String(t || '')).trim(); if (!v) return ''; if (/^(m|mannlich|maennlich|junge|j|male|boy)$/.test(v)) return 'm'; if (/^(w|f|weiblich|madchen|maedchen|female|girl)$/.test(v)) return 'w'; if (/^(d|divers|x)$/.test(v)) return 'd'; return ''; }
const joinName = (last, first) => (last && first ? last + ', ' + first : last || first || '');
const KM_SOPT = () => Object.assign({ num: true, p: 'nach', s: 'vor', show: 'nv', det: 'geb' }, Store.get('km.sopt', {}));
function kmShowName(s, o) { const n = kmName(s); if (!n.first) return n.last; return (o || KM_SOPT()).show === 'vn' ? n.first + ' ' + n.last : n.last + ', ' + n.first; }
function kmSorted(c, o) {
  o = o || KM_SOPT();
  const key = (s, k) => { const n = kmName(s), I = sInfo(s.id); return k === 'vor' ? fold(n.first || n.last) : k === 'nach' ? fold(n.last) : k === 'grp' ? fold(I.grp || '\uffff') : k === 'ort' ? fold(I.ort || '\uffff') + ' ' + fold(I.str || '') : k === 'jm' ? ({ m: 0, w: 1 }[I.sex] ?? 2) : k === 'mj' ? ({ w: 0, m: 1 }[I.sex] ?? 2) : ''; };
  const cmp = (a, b, k) => { const x = key(a, k), y = key(b, k); return typeof x === 'number' ? x - y : x.localeCompare(y, 'de'); };
  return [...c.students].sort((a, b) => cmp(a, b, o.p) || cmp(a, b, o.s) || cmp(a, b, o.p === 'nach' ? 'vor' : 'nach'));
}
function kmSection(s, o) {
  const n = kmName(s), I = sInfo(s.id);
  if (o.p === 'vor') return ((n.first || n.last).charAt(0) || '#').toUpperCase();
  if (o.p === 'jm' || o.p === 'mj') return I.sex === 'm' ? 'Jungen' : I.sex === 'w' ? 'Mädchen' : I.sex === 'd' ? 'Divers' : 'Ohne Angabe';
  if (o.p === 'grp') return I.grp || 'Ohne Gruppe';
  if (o.p === 'ort') return I.ort || 'Ohne Wohnort';
  return (n.last.charAt(0) || '#').toUpperCase();
}
function kmDetail(s, o) {
  const I = sInfo(s.id);
  if (o.det === 'adr') return kmAdr(I);
  if (o.det === 'tel') return I.tel || I.mob ? 'Telefon: ' + [I.tel, I.mob].filter(Boolean).join(', ') : '';
  if (o.det === 'mail') return I.mail || '';
  if (o.det === 'ort') return I.ort ? 'Wohnort: ' + I.ort : '';
  if (o.det === 'grp') return I.grp ? 'Gruppe: ' + I.grp : '';
  return I.geb ? 'Geburtstag: ' + kmDate(I.geb) : '';
}
function kmSoptMenu(anchor, redraw) {
  const o = KM_SOPT(), set = (k, v) => { const x = KM_SOPT(); x[k] = v; Store.set('km.sopt', x); redraw(); };
  const sorts = [['vor', 'nach Vorname'], ['nach', 'nach Nachname'], ['jm', 'nach Jungen, Mädchen'], ['mj', 'nach Mädchen, Jungen'], ['grp', 'nach Gruppe'], ['ort', 'nach Wohnort']];
  kmMenu(anchor, [
    { label: 'Nummeriere Listen', check: o.num, fn: () => set('num', !o.num) },
    { label: 'Primäre Sortierung', sub: sorts.map(([v, l]) => ({ label: l, check: o.p === v, fn: () => set('p', v) })) },
    { label: 'Sekundäre Sortierung', sub: sorts.map(([v, l]) => ({ label: l, check: o.s === v, fn: () => set('s', v) })) },
    { label: 'Darstellung der Namen', sub: [{ label: 'Vorname Nachname', check: o.show === 'vn', fn: () => set('show', 'vn') }, { label: 'Nachname, Vorname', check: o.show === 'nv', fn: () => set('show', 'nv') }] },
    { label: 'Detailinformationen', sub: [['geb', 'Geburtstag'], ['ort', 'Wohnort'], ['adr', 'Adresse'], ['tel', 'Telefon'], ['mail', 'E-Mail'], ['grp', 'Gruppe']].map(([v, l]) => ({ label: l, check: o.det === v, fn: () => set('det', v) })) }]);
}

/* Schüler: Liste wie in der Klassenmappe */
function kmSchueler(body, c) {
  const showSt = Mappe.showSt === c.id, grp = c.kind === 'gruppe', vOpen = Vault.open(), o = KM_SOPT();
  const redraw = () => Mappe.drawMain();
  Mappe.hl.append(kmIco('sliders', 'Anzeige: Sortierung, Namen, Details', (e) => kmSoptMenu(e.currentTarget, redraw)),
    kmIco(showSt ? 'check' : 'eye', showSt ? 'Einschätzungen ausblenden' : 'Einschätzungen (nur für dich)', () => { Mappe.showSt = showSt ? null : c.id; redraw(); }, showSt ? 'on' : ''));
  Mappe.hr.append(kmIco('print', 'Klassenliste drucken', () => kmPrintList(c)),
    kmIco('plus', 'Schüler:innen hinzufügen', (e) => (grp
      ? mpPop(e.currentTarget, [['edit', 'Gruppe bearbeiten', () => mpGroupDialog(c)], ['cake', 'Geburtstage eintragen', () => gebImport(c)], ['cal', 'Geburtstage in den iPad-Kalender', () => gebCalendar(c)]])
      : kmMenu(e.currentTarget, [
        { icon: 'person', label: 'Schüler:in erstellen', fn: () => kmStudentNew(c) },
        { icon: 'cap', label: 'Aus Schülerdatenbank', fn: () => kmFromSdb(c) },
        { icon: 'upload', label: 'Aus CSV-Datei', fn: () => kmCsv(c) },
        { sep: true },
        { icon: 'klassen', label: 'Namen bearbeiten', fn: () => Mappe.open('klassen') },
        { icon: 'cake', label: 'Geburtstage eintragen', fn: () => gebImport(c) },
        { icon: 'cal', label: 'Geburtstage in den iPad-Kalender', fn: () => gebCalendar(c) }]))));
  const due = vOpen ? Briefe.due().filter((x) => x.c.id === c.id) : [], rem = vOpen ? Vault.data.rem.filter((r) => r.cid === c.id && !r.done && r.d && r.d <= isoToday()) : [];
  const list = kmSorted(c, o), groups = [], seen = {};
  list.forEach((s, i) => { const L = kmSection(s, o); if (!seen[L]) { seen[L] = { L, rows: [] }; groups.push(seen[L]); } seen[L].rows.push([s, i]); });
  const idOf = (L) => 'kmL-' + L.replace(/[^A-Za-zÄÖÜäöü0-9]/g, '_');
  const scroll = h('div', { class: 'mp-scroll km-scroll km-studs' },
    showSt ? h('p', { class: 'mp-dim mp-note' }, 'Einschätzung für ausgeglichene Teams. ' + ST_HINT) : null,
    c.students.length ? groups.map((g) => h('section', { class: 'km-letter', id: idOf(g.L) }, h('div', { class: 'km-lh' }, g.L), g.rows.map(([s, i]) => {
      const det = kmDetail(s, o), flag = due.some((x) => x.s.id === s.id) || rem.some((r) => r.sid === s.id);
      return kmSwStudent(showSt, c, s, h('div', { class: 'km-srow' }, h('button', { type: 'button', class: 'km-sname', onclick: () => kmStudent(c, s) }, kmAva(s), h('span', { class: 'km-rt' }, h('b', (o.num ? (i + 1) + '. ' : '') + kmShowName(s, o)), det ? h('small', det) : grp && s.from ? h('small', mpFromName(s)) : null), flag ? h('span', { class: 'km-flag', title: 'Etwas ist fällig' }) : null),
        showSt ? h('div', { class: 'mp-st' }, h('span', { class: 'mp-stl' }, 'Sport'), dots(stGet(c.id, s.id, 'sp'), (v) => stSet(c.id, s.id, 'sp', v), 'Einschätzung Sport')) : null,
        showSt ? h('div', { class: 'mp-st' }, h('span', { class: 'mp-stl' }, 'Allgemein'), dots(stGet(c.id, s.id, 'al'), (v) => stSet(c.id, s.id, 'al', v), 'Einschätzung allgemein')) : null));
    }))) : h('div', { class: 'km-calm' }, h('p', 'Hier stehen noch keine Namen.'), grp ? null : h('div', { class: 'row wrap', style: 'justify-content:center' }, h('button', { type: 'button', class: 'btn', onclick: () => kmStudentNew(c) }, icon('person', 18), 'Schüler:in erstellen'), h('button', { type: 'button', class: 'btn', onclick: () => kmCsv(c) }, icon('upload', 18), 'Aus CSV-Datei'))));
  const az = groups.length > 4 && groups.every((g) => g.L.length === 1) ? h('nav', { class: 'km-az', 'aria-label': 'Buchstaben' }, groups.map((g) => h('button', { type: 'button', onclick: () => { const el = document.getElementById(idOf(g.L)); if (el) el.scrollIntoView({ block: 'start' }); } }, g.L))) : null;
  body.append(scroll); if (az) body.append(az);
}
function kmPrintList(c) {
  const o = KM_SOPT();
  printSheet([h('div', { class: 'el-print' }, h('h1', mpClassLabel(c) + ' · Schuljahr ' + schoolYear()), h('table', h('thead', h('tr', h('th', 'Nr.'), h('th', 'Name'), h('th', 'Geburtstag'), h('th', ''), h('th', ''), h('th', ''))),
    h('tbody', kmSorted(c, o).map((s, i) => h('tr', h('td', String(i + 1)), h('td', kmShowName(s, o)), h('td', kmDate(sInfo(s.id).geb)), h('td', ''), h('td', ''), h('td', ''))))))], false);
}

/* Schüler:in erstellen */
async function kmStudentNew(c) {
  const f = (id, ph, type) => h('input', { class: 'inp', id, placeholder: ph || '', type: type || 'text' });
  const nach = f('snNach', 'Nachname'), vor = f('snVor', 'Vorname'), geb = f('snGeb', '', 'date'), ort = f('snOrt', 'zum Beispiel Uelsen'), grp = f('snGrp', 'zum Beispiel Kurs A');
  nach.setAttribute('data-focus', '');
  const sex = h('select', { class: 'inp', id: 'snSex' }, h('option', { value: '' }, 'keine Angabe'), Object.entries(SEX_L).map(([v, l]) => h('option', { value: v }, l)));
  const locked = !Vault.open();
  const r = await Dialog.open({ title: 'Schüler:in erstellen', wide: true, body: [h('div', { class: 'sn-grid' },
    h('label', { class: 'field' }, h('span', 'Nachname'), nach), h('label', { class: 'field' }, h('span', 'Vorname'), vor),
    h('label', { class: 'field' }, h('span', 'Geburtstag'), geb), h('label', { class: 'field' }, h('span', 'Geschlecht'), sex),
    h('label', { class: 'field' }, h('span', 'Wohnort'), ort), h('label', { class: 'field' }, h('span', 'Gruppe'), grp)),
    locked ? h('p', { class: 'hint' }, 'Geburtstag, Geschlecht, Wohnort und Gruppe werden erst gespeichert, wenn das Notenbuch entsperrt ist.') : null],
  buttons: [{ label: 'Abbrechen', value: null }, { label: 'Weitere erstellen', value: 'more' }, { label: 'Erstellen', value: 'ok', primary: true }] });
  if (!r) return;
  const name = joinName(nach.value.trim(), vor.value.trim());
  if (!name) { toast('Bitte einen Namen eintragen.'); return; }
  const s = { id: uid(), name }; c.students.push(s); save('classes'); bus.emit('classes');
  if (!locked) { const I = kmInfo(s.id); if (geb.value) I.geb = geb.value; if (sex.value) I.sex = sex.value; if (ort.value.trim()) I.ort = ort.value.trim(); if (grp.value.trim()) I.grp = grp.value.trim(); Vault.save(); }
  toast(name + ' ist jetzt in ' + c.name + '.'); Mappe.drawMain();
  if (r === 'more') kmStudentNew(c);
}

/* ---------- Namen bearbeiten: untereinander, Nachname und Vorname getrennt ---------- */
async function kmPasteNames(c, done) {
  const ta = h('textarea', { class: 'inp', rows: 10, 'data-focus': '', placeholder: 'Ein Name je Zeile, am besten »Nachname, Vorname«' });
  const ok = await Dialog.open({ title: 'Mehrere Namen einfügen', body: [ta, h('p', { class: 'hint' }, 'Steht kein Komma in der Zeile, wird das letzte Wort als Nachname genommen, also »Anna Berg« wird »Berg, Anna«.')], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Einfügen', value: true, primary: true }] });
  if (!ok) return;
  const have = new Set(c.students.map((s) => gebNorm(s.name))); let n = 0;
  ta.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((l) => { const name = nameLF(l); if (have.has(gebNorm(name))) return; have.add(gebNorm(name)); c.students.push({ id: uid(), name }); n++; });
  save('classes'); bus.emit('classes'); toast(n + (n === 1 ? ' Name eingefügt.' : ' Namen eingefügt.')); if (done) done(); else Mappe.drawMain();
}

/* ---------- CSV: Namen mit Geburtstag, Geschlecht, Wohnort und Gruppe ---------- */

/* ---------- Noten: Farben und Fächerliste wie in der Klassenmappe ---------- */
KAT_COLORS.splice(0, 3, KM_KC.s, KM_KC.m, KM_KC.f);
function kmNoten(body, c) {
  const C = Vault.cls(c.id), per = Store.get('km.nper', 'cur'), P = per === 'cur' ? nbPeriod('hj') : kmPer(per);
  Mappe.hl.append(kmIco('print', 'Drucken: Notenübersicht oder Zeugnisnoten', (e) => kmMenu(e.currentTarget, [
    { label: 'Notenübersicht', sub: [{ label: 'Notenliste ohne Details', fn: () => kmPrintNoten(c, P) }, { label: 'Notenliste mit Details', fn: () => kmPrintNotenDetail(c, P) }] },
    { label: 'Zeugnisnoten', sub: [{ label: 'Zeugnisnoten ohne Schnitt', fn: () => kmPrintZeugnis(c, P, false) }, { label: 'Zeugnisnoten mit Schnitt', fn: () => kmPrintZeugnis(c, P, true) }] }])));
  Mappe.hr.append(kmIco('plus', 'Neu', (e) => kmMenu(e.currentTarget, [
    { icon: 'grade', label: 'Neue Bewertung', fn: () => kmNewBew(c, null) },
    { icon: 'edit', label: 'Fächer der Klasse', fn: () => kmFaecherDialog(c) }])));
  const blocks = C.faecher.map((F) => {
    const K = nbKats(F, C), tw = K.reduce((a, k) => a + (k.w || 0), 0);
    const zAll = kmAvg(c.students.map((s) => nbCalc(C, F, s.id, P).z));
    const kAvg = (k) => kmAvg(c.students.map((s) => nbCalc(C, F, s.id, P)[k.id]));
    return kmCtx(h('button', { type: 'button', class: 'km-fach km27', onclick: () => kmFach(c, F.id, per === 'cur' ? kmCurH() : per) },
      h('div', { class: 'km-fh' }, h('span', { class: 'km-fn' }, h('b', F.name), h('small', '[ ' + K.map((k) => (tw ? Math.round((k.w / tw) * 100) : 0) + ' %').join(' | ') + ' ]')), h('span', { class: 'km-fz' }, 'Ø ' + (fmtG(zAll) || '–'))),
      h('div', { class: 'km-kats' }, K.map((k) => { const v = kAvg(k); return h('span', { class: 'km-kat', style: `--kc:${k.farbe}` }, h('small', k.name), h('b', 'Ø ' + (v == null ? '–' : fmtG(v)))); }))), () => [
      { icon: 'grade', label: 'Neue Bewertung', fn: () => kmNewBew(c, F) },
      { icon: 'gear', label: 'Fach, Farbe und Gewichtung', fn: async () => { await kmNb().editFach(c, C, F); Mappe.drawMain(); } },
      { icon: 'edit', label: 'Fächer der Klasse', fn: () => kmFaecherDialog(c) }]);
  });
  body.append(h('div', { class: 'mp-scroll km-scroll km-noten' },
    blocks.length ? blocks : h('p', { class: 'km-calm' }, 'Noch kein Fach.'),
    h('button', { type: 'button', class: 'km-addrow', onclick: () => kmFaecherDialog(c) }, icon('edit', 18), 'Fächer der Klasse')),
  kmBottom(kmPick('Zeitraum', [['cur', nbPeriod('hj').label + ' (jetzt)'], ['h1', '1. Halbjahr'], ['h2', '2. Halbjahr'], ['sj', 'Gesamtes Schuljahr']], per, (v) => { Store.set('km.nper', v); Mappe.drawMain(); }),
    kmPick('Ansicht', [['faecher', 'Fächerliste'], ['tabelle', 'Notentabelle']], 'faecher', (v) => { Store.set('km.nview', v); Mappe.drawMain(); })));
}
/* Fächer einer Klasse an einem Ort: vorhandene antippen zum Bearbeiten, am Griff sortieren;
   Vorschläge aus dem Stundenplan dieser Klasse und aus den eigenen Fächern mit einem Tipp hinzufügen */
function kmPlanFaecher(c) {
  const nm = fold(c.name), seen = new Map();
  Object.values(S.plan.cells || {}).forEach((x) => { if (x && x.fach && fold(x.klasse || '') === nm && !seen.has(fachKey(x.fach))) seen.set(fachKey(x.fach), x.fach.trim()); });
  return [...seen.values()];
}
async function kmFaecherDialog(c) {
  const C = Vault.cls(c.id), box = h('div', { class: 'ff-box' });
  const add = (name) => {
    if (C.faecher.some((F) => fachKey(F.name) === fachKey(name))) return;
    const F = { id: uid(), name, kurz: name.slice(0, 2), w: Object.assign({}, NB_PRESET[nbPreset(name)]) }; nbKats(F, C); C.faecher.push(F); Vault.save(); draw();
  };
  const dot = (name) => h('i', { class: 'ff-dot', style: `--c:${fachColor(name)}` });
  const draw = () => {
    const have = new Set(C.faecher.map((F) => fachKey(F.name))), plan = kmPlanFaecher(c);
    const sug = [...plan.map((n) => [n, true]), ...FACH_FARBEN.map((f) => [f[0], false])].filter(([n], i, a) => !have.has(fachKey(n)) && a.findIndex(([m]) => fachKey(m) === fachKey(n)) === i);
    const list = h('div', { class: 'ios-group' });
    list.append(...(C.faecher.length ? C.faecher.map((F, i) => {
      const grip = h('span', { class: 'wg-grip', title: 'Ziehen zum Verschieben', 'aria-label': 'Verschieben' }, icon('lines', 22));
      const row = h('div', { class: 'wg-row ff-row' }, dot(F.name),
        h('button', { type: 'button', class: 'ff-name', onclick: async () => { await kmNb().editFach(c, C, F); draw(); } }, h('span', F.name), icon('right', 16)), grip);
      dragReorder(grip, row, { axis: 'y', items: () => [...list.children], drop: (from, to) => { moveIn(C.faecher, from, to); Vault.save(); draw(); } });
      void i; return row;
    }) : [h('div', { class: 'wg-row' }, h('span', { class: 'wg-name ff-none' }, 'Noch kein Fach.'))]));
    const sugList = h('div', { class: 'ios-group' }, ...sug.map(([n, fromPlan]) => h('button', { type: 'button', class: 'wg-row ff-add', onclick: () => add(n) },
      h('span', { class: 'ff-plus' }, icon('plus', 16)), dot(n), h('span', { class: 'wg-name' }, n), fromPlan ? h('small', { class: 'ff-src' }, 'Stundenplan') : null)),
      h('button', { type: 'button', class: 'wg-row ff-add', onclick: async () => { await kmAddFach(c); draw(); } }, h('span', { class: 'ff-plus' }, icon('plus', 16)), h('span', { class: 'wg-name' }, 'Anderes Fach')));
    box.replaceChildren(h('div', { class: 'ios-gh' }, 'In dieser Klasse'), list, h('div', { class: 'ios-gh' }, 'Hinzufügen'), sugList);
  };
  draw();
  await Dialog.open({ title: 'Fächer von ' + c.name, sheet: true, body: [box], buttons: [{ label: 'Fertig', value: true, primary: true }] });
  Mappe.drawMain();
}
const zRound = (z) => (z == null ? '' : String(Math.min(6, Math.max(1, Math.round(z)))));
function kmPrintNotenDetail(c, P) {
  const C = Vault.cls(c.id), o = KM_SOPT(), list = kmSorted(c, o);
  printSheet(C.faecher.map((F) => {
    const K = nbKats(F, C), cols = K.map((k) => ({ k, bs: C.bew.filter((b) => b.fid === F.id && b.kat === k.id && inP(b.d, P)).sort((a, b) => (a.d < b.d ? -1 : 1)) }));
    return h('div', { class: 'el-print nl-det' }, h('h1', F.name + ' · ' + mpClassLabel(c) + ' · ' + P.label),
      h('table', h('thead', h('tr', h('th', 'Name'), cols.map(({ k, bs }) => [bs.map((b) => h('th', h('small', k.kurz), h('br'), kmDate(b.d).slice(0, 6))), h('th', 'Ø ' + k.kurz)]), h('th', 'Zeugnis'))),
        h('tbody', list.map((s) => { const z = nbCalc(C, F, s.id, P); return h('tr', h('td', kmShowName(s, o)), cols.map(({ k, bs }) => [bs.map((b) => h('td', b.n[s.id] || '')), h('td', h('b', fmtG(z[k.id]) || '–'))]), h('td', h('b', fmtG(z.z) || '–'))); }))));
  }), true);
}
function kmPrintZeugnis(c, P, withAvg) {
  const C = Vault.cls(c.id), o = KM_SOPT(), list = kmSorted(c, o);
  printSheet([h('div', { class: 'el-print zn' }, h('h1', 'Zeugnisnoten ' + mpClassLabel(c) + ' · ' + P.label),
    h('table', h('thead', h('tr', h('th', 'Nr.'), h('th', 'Name'), C.faecher.map((F) => h('th', F.name)))),
      h('tbody', list.map((s, i) => h('tr', h('td', String(i + 1)), h('td', kmShowName(s, o)), C.faecher.map((F) => { const z = nbCalc(C, F, s.id, P).z; return h('td', h('b', zRound(z) || '–'), withAvg && z != null ? h('small', ' (' + fmtG(z) + ')') : null); }))))),
    h('p', { class: 'zn-note' }, withAvg ? 'In Klammern der rechnerische Schnitt. Die Zeugnisnote ist kaufmännisch gerundet und bleibt pädagogische Entscheidung.' : 'Kaufmännisch gerundet aus dem rechnerischen Schnitt. Die Zeugnisnote bleibt pädagogische Entscheidung.'))], C.faecher.length > 6);
}

/* ---------- Kursbuch: Arten wie in der Klassenmappe, Planungen, Fehlzeiten-Summe ---------- */
KM_KB.splice(0, KM_KB.length, ['fz', 'Abwesenheit'], ['ha', 'Hausaufgaben'], ['mat', 'Arbeitsmaterial'], ['lp', 'Planungen'], ['hj', 'Strichliste (Halbjahr)'], '-', ['m', 'Mitarbeit']);
function kmFzSum(c) {
  let per = 'sj';
  const sh = kmSheet(() => {});
  const draw = () => {
    if (!sh.alive()) return;
    const P = per === 'sj' ? nbPeriod('sj') : kmPer(per), o = KM_SOPT(), E = Vault.data.entries.filter((e) => e.cid === c.id && inP(e.d, P));
    const days = (sid, st) => new Set(E.filter((e) => e.sid === sid && e.typ === 'fz' && (st === 'offen' ? !e.st || e.st === 'offen' : e.st === st)).map((e) => e.d)).size;
    const vsp = (sid) => E.filter((e) => e.sid === sid && e.typ === 'vsp').length;
    const stat = (ic, tone, a, b) => h('span', { class: 'fz-st fz-' + tone }, h('i', icon(ic, 15)), h('span', h('b', a), h('small', b)));
    const list = kmSorted(c, o);
    const rows = list.map((s, i) => { const e = days(s.id, 'e'), u = days(s.id, 'u'), of = days(s.id, 'offen'), v = vsp(s.id);
      return h('div', { class: 'km-row fz-row' }, h('span', { class: 'km-ric' }, kmAva(s, 34)), h('span', { class: 'km-rt' }, h('b', (o.num ? (i + 1) + '. ' : '') + kmShowName(s, o)), of ? h('small', of + (of === 1 ? ' Tag noch offen' : ' Tage noch offen')) : null),
        stat('clock', 'v', v + '×', 'verspätet'), stat('clock', 'e', e + (e === 1 ? ' Tag' : ' Tage'), 'entschuldigt'), stat('clock', 'u', u + (u === 1 ? ' Tag' : ' Tage'), 'unentschuldigt')); });
    const print = () => printSheet([h('div', { class: 'el-print' }, h('h1', 'Abwesenheiten ' + mpClassLabel(c) + ' · ' + P.label), h('table', h('thead', h('tr', h('th', 'Nr.'), h('th', 'Name'), h('th', 'Verspätet'), h('th', 'Entschuldigt'), h('th', 'Unentschuldigt'), h('th', 'Offen'))),
      h('tbody', list.map((s, i) => h('tr', h('td', String(i + 1)), h('td', kmShowName(s, o)), h('td', String(vsp(s.id))), h('td', String(days(s.id, 'e'))), h('td', String(days(s.id, 'u'))), h('td', String(days(s.id, 'offen'))))))))], false);
    sh.box.replaceChildren(kmSheetHead(kmIco('down', 'Schließen', sh.close), h('div', { class: 'km-shtitle' }, h('h2', 'Abwesenheiten'), h('small', 'Summierte Einträge · ' + P.label)), kmIco('print', 'Drucken', print)),
      h('div', { class: 'km-shb' }, h('div', { class: 'row', style: 'justify-content:center' }, seg([['sj', 'Schuljahr'], ['h1', '1. Halbjahr'], ['h2', '2. Halbjahr']], per, (v) => { per = v; draw(); })),
        h('div', { class: 'mp-list km-list fz-list' }, rows.length ? rows : h('div', { class: 'km-none' }, 'Noch keine Namen.'))));
  };
  draw();
}

