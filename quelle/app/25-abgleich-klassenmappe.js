/* ---------- v37: Abgleich mit der Klassenmappe, Runde 1 (Kopfzeile, Symbole, Erklärtexte) ---------- */
Object.assign(ICONS, {
  sidebar: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M9.5 4.5v15M5.5 8.5h2M5.5 11.5h2"/>',
  folderplus: '<path d="M3.5 7a2 2 0 0 1 2-2H10l2 2.5h6.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M12 11v5.5M9.25 13.75h5.5"/>',
  wand: '<path d="M4 20 15.5 8.5M13.5 6.5l4 4"/><path d="M18 2.5v3M16.5 4h3M20.5 9v2M19.5 10h2M9 3v2M8 4h2"/>',
  share: '<path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M7.5 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-1.5"/>',
});

/* Nr. 2: Werkzeuge nur als Symbol */

/* Nr. 11: kein großer Sicherungs-Kasten mehr, stattdessen ein Punkt am Symbol unten */
kmBkWidget = () => null;
const bkDue = () => { const a = bkAge(); return S.classes.some((c) => c.students.length) && (a == null || a >= BK_DAYS); };

/* Nr. 3: Teilen in der Übersicht */
function kmCsvExport(c) {
  const q = (v) => { const t = String(v == null ? '' : v); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const head = ['Nachname', 'Vorname', 'Geburtstag', 'Geschlecht', 'Telefon', 'Handy', 'E-Mail', 'Straße', 'PLZ', 'Ort', 'Gruppe'];
  const rows = c.students.map((s) => {
    const n = kmName(s), I = Vault.open() ? kmInfo(s.id) : {};
    return [n.last, n.first, I.geb ? fmtDate(Date.parse(I.geb)) : '', I.sex ? SEX_L[I.sex] || I.sex : '', I.tel, I.mob, I.mail, I.str, I.plz, I.ort, I.grp].map(q).join(';');
  });
  saveBlob(new Blob(['\ufeff' + [head.join(';')].concat(rows).join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'Klasse ' + c.name + '.csv');
}
function kmShareBtn(c) {
  return kmIco('share', 'Teilen', (e) => kmMenu(e.currentTarget, [
    { icon: 'print', label: 'Klassenliste als PDF', fn: () => kmPrintList(c) },
    { icon: 'upload', label: 'CSV-Export', fn: () => kmCsvExport(c) }]));
}

/* Nr. 1, 4: Kopfzeile. Sitzplan, Teams, Turniere und Werkzeuge als Vollbild mit X, ohne Reiterleiste */
Mappe.drawMain = ((orig) => function (...a) {
  const r = orig.apply(this, a);
  try {
    const main = this.ui && this.ui.main, head = main && main.querySelector(':scope > .km-head'); if (!head) return r;
    const c = curClass(), full = !!this.extra || MP_MORE.includes(this.tab);
    head.classList.toggle('km-full', full);
    const hl = head.querySelector('.km-hl'), hr = head.querySelector('.km-hr');
    if (full) {
      const back = hl.querySelector('.km-ico[aria-label="Zurück"], .km-ico[aria-label="Zur Übersicht"]');
      if (back) back.replaceWith(kmIco('x', 'Schließen', () => { if (this.extra) { this.extra = null; this.draw(); } else this.open('uebersicht'); }));
    } else {
      const fold = hl.querySelector('.km-ico[aria-label="Notiz, Farbe und Namen"]'); if (fold) fold.remove();
      if (innerWidth > 760 && !hl.querySelector('.km-backbtn')) hl.prepend(kmIco('sidebar', document.body.classList.contains('mp-sideoff') ? 'Seitenleiste einblenden' : 'Seitenleiste ausblenden', () => {
        const off = !document.body.classList.contains('mp-sideoff'); document.body.classList.toggle('mp-sideoff', off); Store.set('side.off', off); this.drawMain();
      }, 'km-sidebtn'));
      if (this.tab === 'uebersicht' && c && hr) { const t = hr.querySelector('.km-toolsi'); hr.insertBefore(kmShareBtn(c), t || null); }
    }
  } catch (e) { console.warn(e); }
  return r;
})(Mappe.drawMain);
document.body.classList.toggle('mp-sideoff', !!Store.get('side.off', false));

/* Nr. 6: zuletzt geändert, je Klasse */
const clsMod = { get: (id) => (Store.get('cls.mod', {}) || {})[id], touch() { const c = curClass(); if (!c) return; const m = Store.get('cls.mod', {}) || {}; m[c.id] = Date.now(); Store.set('cls.mod', m); } };
save = ((orig) => function (k) { const r = orig(k); if (k === 'classes' || k === 'plan') clsMod.touch(); return r; })(save);
if (typeof Vault !== 'undefined' && Vault.save) Vault.save = ((orig) => function (...a) { const r = orig.apply(this, a); clsMod.touch(); return r; })(Vault.save);
const fmtStamp = (t) => { const d = new Date(t); return fmtDate(t) + ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };

/* Suche über Klassen und Schüler (Nr. 5) */
function kmSearch() {
  const sh = kmSheet(() => {});
  const inp = h('input', { class: 'inp km-sinp', type: 'search', placeholder: 'Suche', 'aria-label': 'Suche', autocomplete: 'off' });
  const out = h('div', { class: 'km-sres' });
  const draw = () => {
    const q = fold(inp.value.trim()); out.replaceChildren();
    if (!q) return;
    const C = S.classes.filter((c) => fold(c.name).includes(q) || fold(mpClassLabel(c)).includes(q));
    const P = []; S.classes.forEach((c) => c.students.forEach((s) => { if (fold(s.name).includes(q)) P.push({ c, s }); }));
    const go = (c, fn) => { sh.close(); setClass(c.id); fn(); };
    if (C.length) out.append(ksSec('Klassen', null, ksRows(C.map((c) => h('button', { type: 'button', class: 'ks-r ks-rb', onclick: () => go(c, () => Mappe.open('uebersicht')) }, h('span', { class: 'ks-v' }, mpClassLabel(c)), h('span', { class: 'ks-l2' }, c.students.length + ' Schüler:innen'))))));
    if (P.length) out.append(ksSec('Schüler:innen', null, ksRows(P.slice(0, 80).map(({ c, s }) => { const n = kmName(s); return h('button', { type: 'button', class: 'ks-r ks-rb', onclick: () => go(c, () => { Mappe.open('schueler'); kmStudent(c, s); }) }, h('span', { class: 'ks-v' }, n.first ? n.last + ', ' + n.first : n.last), h('span', { class: 'ks-l2' }, mpClassLabel(c))); }))));
    if (!C.length && !P.length) out.append(h('p', { class: 'km-calm' }, 'Keine Treffer.'));
  };
  inp.addEventListener('input', draw);
  sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), 'Suche', null), h('div', { class: 'km-shb' }, inp, out));
  setTimeout(() => inp.focus(), 60);
}

/* Seitenleiste: oben Neue Klasse und Suche, Klassenzeilen wie KM */
Mappe.drawSide = ((orig) => function () {
  orig.call(this);
  const side = this.ui && this.ui.side; if (!side) return;
  const top = side.querySelector('.mp-side-top');
  if (top && !top.querySelector('.sd-topr')) top.append(h('span', { class: 'sd-topr' },
    kmIco('search', 'Suche', () => kmSearch()), kmIco('folderplus', 'Neue Klasse', () => mpAddClass())));
  const add = side.querySelector('#mpAddClass'); if (add) add.remove();
  side.querySelectorAll('.mp-cls[data-cid]').forEach((b) => {
    const c = S.classes.find((x) => x.id === b.dataset.cid); if (!c) return;
    const t = b.querySelector('.mp-cls-t'), blue = t && t.querySelector('.mp-blue'); if (!blue) return;
    blue.textContent = (c.kind === 'gruppe' ? 'Gruppe' : 'SJ ' + schoolYear()) + ' | Schüler:innen: ' + c.students.length;
    const m = clsMod.get(c.id); if (m && !t.querySelector('.sd-mod')) t.append(h('span', { class: 'mp-dim sd-mod' }, fmtStamp(m)));
  });
  const sich = side.querySelector('.mp-foot-btn[aria-label="Sicherung"]'); if (sich) sich.classList.toggle('sd-due', bkDue());
})(Mappe.drawSide);

/* Nr. 8: ☰ in Abschnitten, ohne Doppelungen zur Leiste unten */
Mappe.menu = function (anchor) {
  kmMenu(anchor, [
    { head: 'Klassendaten verwalten' },
    { icon: 'upload', label: 'Daten importieren (CSV)', fn: () => kmImport({ done: () => { Mappe.drawSide(); Mappe.drawMain(); } }) },
    { icon: 'box', label: 'Alle Klassen archivieren', fn: kmArchiveAll },
    { icon: 'trash', label: 'Papierkorb', fn: () => this.open('papierkorb') },
    { sep: true },
    { icon: 'trash', label: 'Alle Klassen löschen', danger: true, fn: kmDeleteAll }]);
};

/* Nr. 39: leere Felder im Schülerblatt ausblenden */
ksStamm = ((orig) => function (o) {
  orig(o);
  const b = o.body;
  b.querySelectorAll('.ks-r').forEach((r) => { if (r.querySelector('.ks-nv')) r.remove(); });
  b.querySelectorAll('.ks-sec').forEach((sec) => { const box = sec.querySelector('.ks-box'); if (!box || !box.children.length) sec.remove(); });
  if (!b.querySelector('.ks-sec')) b.append(h('p', { class: 'km-calm' }, 'Noch keine Angaben.'));
})(ksStamm);

/* ---------- Runde 2: Einstellungen wie in der Klassenmappe (Nr. 12 bis 19) ---------- */
const KMSET = () => Object.assign({ sj: '08-01', hj2: '02-01', calc: 'hj', w1: 50, w2: 50, hideGeb: false, blank: false, gebHint: true, gebTime: '07:30', autoFach: true, vspAuto: true, smallCards: false }, Store.get('km.set', {}));
const kmSet = (k, v) => { const x = KMSET(); x[k] = v; Store.set('km.set', x); };

/* Nr. 17: Beginn des Schuljahrs und des 2. Halbjahrs einstellbar */
nbPeriod = function (kind) {
  const o = KMSET(), today = isoToday(), y = +today.slice(0, 4);
  const sj = today.slice(5) >= o.sj ? y : y - 1, a = sj + '-' + o.sj, b = sj + 1 + '-' + o.sj;
  const mid = (o.hj2 >= o.sj ? sj : sj + 1) + '-' + o.hj2;
  if (kind === 'sj') return { a, b, label: 'Schuljahr ' + sj + '/' + String(sj + 1).slice(2) };
  if (today < mid) return { a, b: mid, label: '1. Halbjahr' };
  return { a: mid, b, label: '2. Halbjahr' };
};
kmPer = function (key) {
  const o = KMSET(), sj = nbPeriod('sj'), y = +sj.a.slice(0, 4), mid = (o.hj2 >= o.sj ? y : y + 1) + '-' + o.hj2;
  if (key === 'h1') return { a: sj.a, b: mid, label: '1. Halbjahr' };
  if (key === 'h2') return { a: mid, b: sj.b, label: '2. Halbjahr' };
  return { a: sj.a, b: sj.b, label: 'Gesamtes Schuljahr' };
};
schoolYear = function () { const a = nbPeriod('sj').a, y = +a.slice(0, 4); return y + '/' + String(y + 1).slice(2); };

/* Nr. 18: Ganzjahresschnitt mit Gewichtung der Halbjahre */
nbCalc = ((orig) => function (C, F, sid, P) {
  const r = orig(C, F, sid, P), o = KMSET();
  if (o.calc !== 'gj' || !P || P.label !== '2. Halbjahr') return r;
  const r1 = orig(C, F, sid, kmPer('h1'));
  if (r1.z == null || r.z == null) return r;
  const w1 = +o.w1 || 0, w2 = +o.w2 || 0; if (!(w1 + w2)) return r;
  return Object.assign({}, r, { z: (r1.z * w1 + r.z * w2) / (w1 + w2), z2: r.z });
})(nbCalc);

/* Nr. 16: im PDF leere Felder statt Strich */
printSheet = ((orig) => function (kids, mode) {
  if (KMSET().blank) kids.forEach((k) => { if (k && k.querySelectorAll) k.querySelectorAll('td').forEach((td) => { if (/^[–\-\/]$/.test(td.textContent.trim())) td.textContent = ''; }); });
  return orig(kids, mode);
})(printSheet);

/* Nr. 13: Geburtstage ausblenden */
kmGebWidget = ((orig) => function (c) { return KMSET().hideGeb ? null : orig(c); })(kmGebWidget);

/* Nr. 19: Hinweis am Geburtstag, ab der eingestellten Uhrzeit */
(() => {
  const check = () => {
    const o = KMSET(); if (!o.gebHint || typeof Vault === 'undefined' || !Vault.open()) return;
    const now = new Date(), hm = pad2(now.getHours()) + ':' + pad2(now.getMinutes()), day = isoToday();
    if (hm < o.gebTime || Store.get('geb.hinted', '') === day) return;
    const L = []; S.classes.forEach((c) => gebList(c, 0, 0).forEach((x) => { if (x.diff === 0) { const n = kmName(x.s); L.push((n.first ? n.last + ', ' + n.first : n.last) + ' (' + mpClassLabel(c) + ')'); }; }));
    Store.set('geb.hinted', day);
    if (L.length) toast('Heute Geburtstag: ' + L.join(', '), 7000);
  };
  setTimeout(check, 2500); setInterval(check, 60000); bus.on('vault', () => setTimeout(check, 500));
})();

/* Einstellungen: neue Abschnitte im Stil der Klassenmappe */
function kmSettingsCards() {
  const o = KMSET(), so = KM_SOPT();
  const setSo = (k, v) => { const x = KM_SOPT(); x[k] = v; Store.set('km.sopt', x); };
  const row = (label, ctl) => h('div', { class: 'ks-r kset-r' }, h('span', { class: 'kset-l' }, label), h('span', { class: 'kset-c' }, ctl));
  const sw = (label, val, fn, id) => h('div', { class: 'ks-r kset-r' }, toggle(label, val, fn, id));
  const sel = (id, opts, val, fn) => { const s = h('select', { class: 'inp kset-sel', id }, opts.map(([v, l]) => h('option', { value: v }, l))); s.value = val; s.onchange = () => fn(s.value); return s; };
  const md = (id, val, fn) => { const yy = nbPeriod('sj').a.slice(0, 4); const i = h('input', { class: 'inp kset-date', type: 'date', id, value: yy + '-' + val }); i.onchange = () => { if (i.value) { fn(i.value.slice(5)); } }; return i; };
  const sorts = [['nach', 'Nachname'], ['vor', 'Vorname'], ['jm', 'Jungen, Mädchen'], ['mj', 'Mädchen, Jungen'], ['grp', 'Gruppe'], ['ort', 'Wohnort']];
  const card = (title, rows) => h('section', { class: 'card kset' }, h('h2', title), h('div', { class: 'ks-box' }, rows));
  const wbox = h('div', { class: 'kset-w' + (o.calc === 'gj' ? '' : ' off') },
    row('Gewicht 1. Halbjahr', h('span', { class: 'kset-pct' }, h('input', { class: 'inp', type: 'number', min: 0, max: 100, id: 'ksetW1', value: o.w1, onchange: (e) => kmSet('w1', +e.target.value || 0) }), '%')),
    row('Gewicht 2. Halbjahr', h('span', { class: 'kset-pct' }, h('input', { class: 'inp', type: 'number', min: 0, max: 100, id: 'ksetW2', value: o.w2, onchange: (e) => kmSet('w2', +e.target.value || 0) }), '%')));
  return [
    card('Schülerlisten', [
      row('Primäre Sortierung', sel('ksetP', sorts, so.p, (v) => setSo('p', v))),
      row('Sekundäre Sortierung', sel('ksetS', sorts, so.s, (v) => setSo('s', v))),
      sw('Schüler:innen nummerieren', so.num, (v) => setSo('num', v), 'ksetNum'),
      sw('Geburtstage ausblenden', o.hideGeb, (v) => kmSet('hideGeb', v), 'ksetGeb')]),
    card('Kursbuch', [sw('Verspätung automatisch berechnen', o.vspAuto, (v) => kmSet('vspAuto', v), 'ksetVsp')]),
    card('Kalender', [
      row('Beginn Schuljahr', md('ksetSj', o.sj, (v) => kmSet('sj', v))),
      row('Beginn 2. Halbjahr', md('ksetHj', o.hj2, (v) => kmSet('hj2', v)))]),
    card('Notenberechnung', [
      row('Zeugnisnote im 2. Halbjahr', sel('ksetCalc', [['hj', 'Halbjahresschnitt'], ['gj', 'Ganzjahresschnitt']], o.calc, (v) => { kmSet('calc', v); wbox.classList.toggle('off', v !== 'gj'); })), wbox]),
    card('PDF-Dokumente', [sw('Leere Felder statt Strich', o.blank, (v) => kmSet('blank', v), 'ksetBlank')]),
    card('Hinweise und Erinnerungen', [
      sw('Hinweis am Geburtstag', o.gebHint, (v) => kmSet('gebHint', v), 'ksetGh'),
      row('Uhrzeit', h('input', { class: 'inp kset-time', type: 'time', id: 'ksetGt', value: o.gebTime, onchange: (e) => kmSet('gebTime', e.target.value || '07:30') }))])];
}
(() => {
  const T = toolById.einst; if (!T) return;
  T.create = ((orig) => function (root) {
    const r = orig.call(this, root);
    const page = root.querySelector('.page'); if (!page) return r;
    const cards = [...page.children], anchor = cards[2] || null; /* nach Darstellung und Im Unterricht */
    kmSettingsCards().forEach((c) => page.insertBefore(c, anchor));
    return r;
  })(T.create);
})();

/* ---------- Runde 3: Schülerliste, Plus wie KM (Nr. 31) ---------- */
function kmFromSdb(c) {
  const sh = kmSheet(() => Mappe.drawMain());
  const inp = h('input', { class: 'inp km-sinp', type: 'search', placeholder: 'Suche', 'aria-label': 'Suche', autocomplete: 'off' });
  const out = h('div', { class: 'km-sres' });
  const have = new Set(c.students.map((s) => fold(s.name)));
  const all = []; S.classes.filter((x) => x.id !== c.id && x.kind !== 'gruppe').forEach((x) => x.students.forEach((s) => all.push({ c: x, s })));
  all.sort((a, b) => a.s.name.localeCompare(b.s.name, 'de'));
  const add = (x) => {
    const n = { id: uid(), name: x.s.name };
    c.students.push(n);
    if (Vault.open()) { const I = kmInfo(x.s.id); if (Object.keys(I).length) Vault.data.sinfo[n.id] = JSON.parse(JSON.stringify(I)); Vault.save(); }
    save('classes'); bus.emit('classes'); have.add(fold(n.name)); toast(natName(n.name) + ' hinzugefügt'); draw();
  };
  const draw = () => {
    const q = fold(inp.value.trim());
    const L = all.filter((x) => !have.has(fold(x.s.name)) && (!q || fold(x.s.name).includes(q)));
    out.replaceChildren(h('p', { class: 'sdb-n' }, 'enthält ' + L.length + (L.length === 1 ? ' Schüler:in' : ' Schüler:innen')),
      L.length ? ksRows(L.slice(0, 150).map((x) => { const n = kmName(x.s); return h('button', { type: 'button', class: 'ks-r ks-rb', onclick: () => add(x) }, h('span', { class: 'ks-v' }, n.first ? n.last + ', ' + n.first : n.last), h('span', { class: 'ks-l2' }, mpClassLabel(x.c))); })) : h('p', { class: 'km-calm' }, 'Keine Treffer.'));
  };
  inp.addEventListener('input', draw);
  sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), 'Aus Schülerdatenbank', null), h('div', { class: 'km-shb' }, inp, out));
  draw();
}
kmSchueler = ((orig) => function (body, c) {
  orig(body, c);
  const plus = Mappe.hr && Mappe.hr.querySelector('.km-ico[aria-label="Schüler:innen hinzufügen"]');
  if (!plus || c.kind === 'gruppe') return;
  /* Ein Menü statt zwei übereinander: der alte Knopf wird ersetzt */
  plus.replaceWith(kmIco('plus', 'Schüler:innen hinzufügen', (e) => kmMenu(e.currentTarget, [
    { icon: 'person', label: 'Schüler:in erstellen', fn: () => kmStudentNew(c) },
    { icon: 'cap', label: 'Aus Schülerdatenbank', fn: () => kmFromSdb(c) },
    { icon: 'upload', label: 'Aus CSV-Datei', fn: () => kmCsv(c) },
    { sep: true },
    { icon: 'klassen', label: 'Namen bearbeiten', fn: () => Mappe.open('klassen') },
    { icon: 'cake', label: 'Geburtstage eintragen', fn: () => gebImport(c) },
    { icon: 'cal', label: 'Geburtstage in den iPad-Kalender', fn: () => gebCalendar(c) }])));
})(kmSchueler);

/* ---------- Runde 4: Noten ---------- */
/* Nr. 51: Zeugnisnote je Kind festlegen, Vorschlag aus dem Schnitt */
const kmPerKey = (P) => (!P ? null : P.label === '1. Halbjahr' ? 'h1' : P.label === '2. Halbjahr' ? 'h2' : /Schuljahr/.test(P.label) ? 'sj' : null);
nbCalc = ((orig) => function (C, F, sid, P) {
  const r = orig(C, F, sid, P), k = kmPerKey(P), v = k && C.zeug && C.zeug[F.id] && C.zeug[F.id][k] && C.zeug[F.id][k][sid];
  const g = v ? parseGrade(v) : null;
  return g ? Object.assign({}, r, { zAuto: r.z, z: g.v, zFix: v }) : r;
})(nbCalc);
function kmZeugSheet(c, fid, per, after) {
  const sh = kmSheet(() => { if (after) after(); });
  const C = Vault.cls(c.id), F = C.faecher.find((x) => x.id === fid); if (!F) return;
  const P = kmPer(per === 'sj' ? 'alle' : per), key = per;
  C.zeug = C.zeug || {}; const Z = ((C.zeug[F.id] = C.zeug[F.id] || {})[key] = C.zeug[F.id][key] || {});
  const inputs = [];
  const rows = c.students.map((s, i) => {
    const auto = nbCalc(C, F, s.id, P).zAuto, r = nbCalc(C, F, s.id, P), n = kmName(s);
    const a = auto != null ? auto : r.zFix ? null : r.z;
    const inp = h('input', { class: 'inp zs-in', id: 'zs' + i, value: Z[s.id] || '', placeholder: a != null ? fmtG(a) : '', inputmode: 'text', 'aria-label': 'Zeugnisnote ' + n.last });
    inp.addEventListener('change', () => { const v = inp.value.trim(); if (v && !parseGrade(v)) { toast('Bitte eine Note wie 2, 2+ oder 2,5 eintragen.'); inp.value = Z[s.id] || ''; return; } if (v) Z[s.id] = v; else delete Z[s.id]; Vault.save(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.dispatchEvent(new Event('change')); const nx = inputs[i + 1]; if (nx) nx.focus(); else inp.blur(); } });
    inputs.push(inp);
    return h('div', { class: 'ks-r zs-r' }, h('span', { class: 'ks-v' }, (KM_SOPT().num ? i + 1 + '. ' : '') + (n.first ? n.last + ', ' + n.first : n.last)), h('span', { class: 'ks-l2' }, a != null ? 'Ø ' + fmtG(a) : 'kein Schnitt'), inp);
  });
  const fill = () => { c.students.forEach((s, i) => { if (!Z[s.id] && inputs[i].placeholder) { const v = Math.round(+inputs[i].placeholder.replace(',', '.')); if (v) { Z[s.id] = String(v); inputs[i].value = Z[s.id]; } } }); Vault.save(); };
  sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), (per === 'sj' ? 'Ganzjahresnoten ' : 'Halbjahresnoten ') + F.name, kmIco('wand', 'Schnitt gerundet übernehmen', fill)),
    h('div', { class: 'km-shb' }, h('div', { class: 'ks-box' }, rows)));
  setTimeout(() => inputs[0] && inputs[0].focus(), 80);
}

/* Nr. 55: Neues Fach mit Kürzel, danach Farbe und Gewichtung wie gewohnt */
function kmFachKurz(name) {
  try { if (typeof Vault === 'undefined' || !Vault.open() || !name) return ''; const c = curClass(); const C = c && Vault.cls(c.id); const F = C && C.faecher.find((x) => fold(x.name) === fold(name)); return (F && F.kurz) || ''; } catch (e) { return ''; }
}
kmAddFach = async function (c) {
  const C = Vault.cls(c.id);
  const n = h('input', { class: 'inp', id: 'nfName', placeholder: 'z. B. Mathematik', 'data-focus': '' }), k = h('input', { class: 'inp', id: 'nfKurz', maxlength: 3, placeholder: 'Ma' });
  n.addEventListener('input', () => { if (!k.dataset.own) k.value = n.value.trim().slice(0, 2); });
  k.addEventListener('input', () => { k.dataset.own = '1'; });
  const ok = await Dialog.open({ title: 'Neues Fach', body: [h('label', { class: 'field' }, h('span', 'Name'), n), h('label', { class: 'field' }, h('span', 'Kürzel (höchstens 3 Zeichen)'), k)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Sichern', value: true, primary: true }] });
  if (!ok || !n.value.trim()) return null;
  let F = C.faecher.find((x) => fold(x.name) === fold(n.value.trim()));
  if (!F) { F = { id: uid(), name: n.value.trim(), w: Object.assign({}, NB_PRESET[nbPreset(n.value)]) }; nbKats(F, C); C.faecher.push(F); }
  if (k.value.trim()) F.kurz = k.value.trim().slice(0, 3);
  Vault.save(); await kmNb().editFach(c, C, F); Mappe.drawMain(); return F;
};

/* ---------- Runde 5: Kursbuch ---------- */
/* Nr. 62: Verspätung in Minuten aus der Uhrzeit */
function kbLate(t, les) {
  if (!KMSET().vspAuto) return '';
  const m = /^(\d{1,2})[:.](\d{2})/.exec(String(t || '').trim()); if (!m) return '';
  const st = (les && les[0] && les[0].p && les[0].p.start) || (S.plan.periods[0] || {}).start; if (!st) return '';
  const [a, b] = st.split(':').map(Number), d = (+m[1] * 60 + +m[2]) - (a * 60 + b);
  return d > 0 ? ' · ' + d + ' Min.' : '';
}
/* Nr. 57: Hausaufgabe des Tages */
function kbHaBar(C, F, date, after) {
  C.hat = C.hat || {}; const key = date + '|' + F.name, t = C.hat[key] || '';
  const edit = async () => {
    const ta = h('textarea', { class: 'inp', rows: 5, id: 'kbHat', 'data-focus': '', placeholder: 'Hausaufgabe' }, t);
    const r = await Dialog.open({ title: 'Hausaufgabe ' + F.name, body: [ta], buttons: [t ? { label: 'Löschen', value: 'del', danger: true } : null, { label: 'Abbrechen', value: null }, { label: 'Sichern', value: 'ok', primary: true }].filter(Boolean) });
    if (r === 'ok') { if (ta.value.trim()) C.hat[key] = ta.value.trim(); else delete C.hat[key]; } else if (r === 'del') delete C.hat[key]; else return;
    Vault.save(); after();
  };
  return h('button', { type: 'button', class: 'kb-hat' + (t ? '' : ' empty'), onclick: edit }, icon('home', 18), h('span', t || 'Keine Beschreibung'));
}
/* Nr. 61: HA- und Material-Einträge zusammengezählt */
function kmHaSum(c, typ) {
  let per = 'sj';
  const sh = kmSheet(() => {});
  const draw = () => {
    if (!sh.alive()) return;
    const P = per === 'sj' ? nbPeriod('sj') : kmPer(per), o = KM_SOPT(), E = Vault.data.entries.filter((e) => e.cid === c.id && e.typ === typ && inP(e.d, P));
    const fachs = [...new Set(E.map((e) => e.fach || ''))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'de'));
    const list = kmSorted(c, o), lab = typ === 'ha' ? 'HA' : 'Material';
    const cnt = (sid, f, hs) => E.filter((e) => e.sid === sid && (f == null || (e.fach || '') === f) && (hs == null || (e.hs || 'f') === hs)).length;
    const rows = list.map((s, i) => { const n = cnt(s.id), nn = cnt(s.id, null, 'n');
      return kmRow(kmAva(s, 34), (o.num ? (i + 1) + '. ' : '') + kmShowName(s, o), n ? fachs.map((f) => { const k = cnt(s.id, f); return k ? ksKurz(f) + ' ' + k : ''; }).filter(Boolean).join(' · ') + (nn ? ' · ' + nn + ' nachgeholt' : '') : 'keine Einträge', null, h('b', { class: 'km-grade' + (n >= 3 ? ' bad' : '') }, String(n))); });
    const print = () => printSheet([h('div', { class: 'el-print' }, h('h1', lab + '-Einträge ' + mpClassLabel(c) + ' · ' + P.label), h('table', h('thead', h('tr', h('th', 'Nr.'), h('th', 'Name'), fachs.map((f) => h('th', f)), h('th', 'Summe'))),
      h('tbody', list.map((s, i) => h('tr', h('td', String(i + 1)), h('td', kmShowName(s, o)), fachs.map((f) => h('td', String(cnt(s.id, f)))), h('td', String(cnt(s.id))))))))], false);
    sh.box.replaceChildren(kmSheetHead(kmIco('down', 'Schließen', sh.close), h('div', { class: 'km-shtitle' }, h('h2', lab + '-Einträge'), h('small', P.label)), kmIco('print', 'Drucken', print)),
      h('div', { class: 'km-shb' }, h('div', { class: 'row', style: 'justify-content:center' }, seg([['sj', 'Schuljahr'], ['h1', '1. Halbjahr'], ['h2', '2. Halbjahr']], per, (v) => { per = v; draw(); })),
        h('div', { class: 'mp-list km-list' }, rows.length ? rows : h('div', { class: 'km-none' }, 'Noch keine Namen.'))));
  };
  draw();
}

/* ---------- Runde 6: Erinnern ---------- */
/* Nr. 68: Erinnerungen nach Kind gruppiert */
function kmRemGroups(c, open) {
  if (!open.length) return [kmGroup('Erinnerungen', [], { empty: 'Keine offenen Erinnerungen.' })];
  const o = KM_SOPT(), gen = open.filter((r) => !r.sid || !c.students.some((s) => s.id === r.sid));
  const out = gen.length ? [kmGroup('Klasse allgemein', gen.map((r) => kmRemRow(c, r)))] : [];
  kmSorted(c, o).forEach((s) => { const L = open.filter((r) => r.sid === s.id); if (L.length) out.push(kmGroup(kmShowName(s, o), L.map((r) => kmRemRow(c, r)))); });
  return out;
}
/* Nr. 69: Notizen der Klasse nach Art */
function kmNotizSecs(c) {
  if (!Vault.open()) return [kmGroup('Notizen', [kmRow('lock', 'Das Notenbuch ist gesperrt', null, () => Mappe.open('noten'))])];
  const o = KM_SOPT(), E = Vault.data.entries.filter((e) => e.cid === c.id && ['notiz', 'lob', 'vorfall'].includes(e.typ)).sort((a, b) => (a.d < b.d ? 1 : -1));
  const open = (s) => { Store.set('km.sview', 'notiz'); kmStudent(c, s); };
  const sec = (typ, title) => kmGroup(title, E.filter((e) => e.typ === typ).map((e) => { const s = c.students.find((x) => x.id === e.sid); return kmRow(s ? kmAva(s, 34) : 'edit', s ? kmShowName(s, o) : '?', kmDate(e.d) + ' · ' + e.text, s ? () => open(s) : null); }), { empty: 'Noch keine.' });
  return [sec('notiz', 'Allgemein'), sec('lob', 'Positiv'), sec('vorfall', 'Vorfall')];
}


