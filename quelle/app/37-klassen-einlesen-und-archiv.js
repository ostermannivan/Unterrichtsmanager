/* ===== Klassen einlesen, Archiv, Namen bearbeiten mit Details ===== */
Object.assign(ICONS, {
  box: '<path d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M3 4h18v4H3zM10 12h4"/>',
  unbox: '<path d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M3 4h18v4H3zM12 17v-5M9.5 14.5 12 12l2.5 2.5"/>',
  phone: '<path d="M6.5 3.5h3l1.5 4-2 1.2a11 11 0 0 0 6.3 6.3l1.2-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  home: '<path d="M4 11 12 4l8 7M6 10v9h12v-9"/>',
  sort: '<path d="M7 4v16M4 17l3 3 3-3M14 6h6M14 12h4M14 18h2"/>',
});

/* ---------- Angaben je Kind ---------- */
const KM_F = [
  ['nach', 'Nachname', /nachname|familienname|zuname|surname|last ?name/],
  ['vor', 'Vorname', /vorname|rufname|first ?name|given/],
  ['name', 'Ganzer Name', /^(name|namen|schuler|schueler|schulerin|schuler\/in|schuler:in|schulername|kind)$/],
  ['geb', 'Geburtstag', /geburtstag|geburtsdatum|^geb\.?( ?datum)?$|birth/],
  ['sex', 'Geschlecht', /geschlecht|^m\/w|gender|^sex$/],
  ['str', 'Straße', /strasse|straße|str\.|adresse|anschrift|address/],
  ['plz', 'PLZ', /^plz|postleit|^zip/],
  ['ort', 'Wohnort', /wohnort|^ort$|stadt|city|wohnhaft|gemeinde/],
  ['tel', 'Telefon', /telefon|^tel|phone|festnetz|rufnummer/],
  ['mob', 'Handy', /handy|mobil/],
  ['mail', 'E-Mail', /mail/],
  ['eltern', 'Erziehungsberechtigte', /eltern|erziehungsber|sorgeber|mutter|vater/],
  ['grp', 'Gruppe', /gruppe|kurs|profil|wpk/],
  ['kl', 'Klasse', /^klasse$|^klasse\b|lerngruppe|^class$/],
  ['notiz', 'Bemerkung', /bemerk|notiz|hinweis|anmerk/],
];
const KM_FL = Object.fromEntries(KM_F.map(([k, l]) => [k, l]));
const KM_INFO = ['geb', 'sex', 'str', 'plz', 'ort', 'tel', 'mob', 'mail', 'eltern', 'grp', 'notiz'];
const kmAdr = (I) => [I.str, [I.plz, I.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');
function kmInfoText(k, v) { if (!v) return ''; if (k === 'geb') return kmDate(v) + ' (' + kmAge(v) + ' Jahre)'; if (k === 'sex') return SEX_L[v] || v; return String(v); }

/* ---------- Einlesen aus CSV oder Excel: eine Klasse, alle Spalten wählbar ---------- */
function kmClassFromFile(fn) {
  const b = String(fn || '').replace(/\.[a-z0-9]+$/i, '');
  const m = b.match(/klasse\s*(\d{1,2}\s?[a-zäöü]{0,2})(?![a-z0-9])/i) || b.match(/(?:^|[^0-9a-z])(\d{1,2}[a-zäöü]{1,2})(?![a-z0-9])/i);
  return m ? m[1].replace(/\s+/g, '') : '';
}
async function kmReadTable(pre) {
  const f = pre ? [{ name: pre.name }] : await pickFiles('.csv,.tsv,.txt,.xlsx,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', false);
  if (!f.length) return null;
  let rows;
  try {
    if (pre) rows = pre.rows;
    else {
      const buf = await readAsBuffer(f[0]), b = new Uint8Array(buf);
      if (b[0] === 0x50 && b[1] === 0x4b) rows = await xlsxRows(buf);
      else if (b[0] === 0xd0 && b[1] === 0xcf) { toast('Alte Excel-Dateien (.xls) bitte als .xlsx oder CSV speichern.'); return null; }
      else { let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { text = new TextDecoder('windows-1252').decode(buf); } rows = parseCSV(text); }
    }
  } catch (e) { console.warn(e); toast('Die Datei konnte nicht gelesen werden.'); return null; }
  rows = (rows || []).map((r) => r.map((x) => String(x == null ? '' : x).trim())).filter((r) => r.some(Boolean));
  if (!rows.length) { toast('Die Datei enthält keine Zeilen.'); return null; }
  return { name: f[0].name || 'Liste', rows };
}
async function kmImport(o) {
  o = o || {};
  const T = await kmReadTable(o.pre); if (!T) return;
  const rows = T.rows, ncol = Math.max(...rows.map((r) => r.length));
  const H = rows[0].map((x) => fold(x)), guess = H.map((x) => { const f = KM_F.find(([, , re]) => re.test(x)); return f ? f[0] : null; });
  const hasHead = guess.some(Boolean) && rows[0].every((v) => !gebParseDate(v));
  const data = hasHead ? rows.slice(1) : rows;
  const M = [];
  if (hasHead) { const used = new Set(); for (let i = 0; i < ncol; i++) { const k = guess[i]; if (k && !used.has(k)) { used.add(k); M[i] = k; } else M[i] = rows[0][i] ? 'x' : '-'; } }
  else {
    const r0 = rows[0], used = new Set(); let txt = 0;
    for (let i = 0; i < ncol; i++) {
      const v = r0[i] || '';
      if (!used.has('geb') && gebParseDate(v)) { M[i] = 'geb'; used.add('geb'); }
      else if (!used.has('sex') && v.length <= 9 && sexNorm(v)) { M[i] = 'sex'; used.add('sex'); }
      else if (/@/.test(v) && !used.has('mail')) { M[i] = 'mail'; used.add('mail'); }
      else if (/^[+0][\d\s/()-]{5,}$/.test(v) && !used.has('tel')) { M[i] = 'tel'; used.add('tel'); }
      else if (txt === 0 && v) { M[i] = 'nach'; txt++; }
      else if (txt === 1 && v) { M[i] = 'vor'; txt++; }
      else M[i] = v ? 'x' : '-';
    }
    if (M.filter((k) => k === 'nach').length && !M.includes('vor')) M[M.indexOf('nach')] = 'name';
  }
  const head = (i) => (hasHead && rows[0][i] ? rows[0][i] : 'Spalte ' + (i + 1));
  const opt = { replace: false, cname: o.cls ? o.cls.name : (o.name || kmClassFromFile(T.name)) };
  const klInfo = () => {
    const i = M.indexOf('kl'); if (i < 0) return null;
    const vals = [...new Set(data.map((r) => (r[i] || '').trim()).filter(Boolean))];
    const ok = vals.length > 0 && vals.every((v) => v.length <= 10 && !gebParseDate(v) && !/@|\d{4,}/.test(v)) && (vals.length === 1 || vals.length <= Math.ceil(data.length / 2));
    return { i, vals, ok };
  };
  if (!o.cls && !opt.cname) { const K = klInfo(); if (K && K.ok && K.vals.length === 1) opt.cname = K.vals[0]; }
  const build = () => {
    const K = klInfo(), multi = !o.cls && K && K.ok && K.vals.length > 1;
    let list = data.map((r) => {
      const p = { last: '', first: '', I: {}, X: {}, kl: '' };
      M.forEach((k, i) => {
        const v = (r[i] || '').trim(); if (!v || k === '-') return;
        if (k === 'nach') p.last = v; else if (k === 'vor') p.first = v;
        else if (k === 'name') { if (!p.last && !p.first) { const sp = nameSplit(v); p.last = sp.last; p.first = sp.first; } }
        else if (k === 'kl') p.kl = v;
        else if (k === 'geb') { const d = gebParseDate(v); if (d) p.I.geb = d; }
        else if (k === 'sex') { const sx = sexNorm(v); if (sx) p.I.sex = sx; }
        else if (k === 'x') p.X[head(i)] = v;
        else p.I[k] = p.I[k] ? p.I[k] + ', ' + v : v;
      });
      return p;
    }).filter((p) => p.last || p.first);
    if (o.cls && K && K.ok && list.some((p) => fold(p.kl) === fold(o.cls.name))) list = list.filter((p) => fold(p.kl) === fold(o.cls.name));
    return { list, multi, K };
  };
  const cIn = o.cls ? null : h('input', { class: 'inp', id: 'kiKlasse', value: opt.cname, placeholder: 'zum Beispiel 8b', oninput: (e) => { opt.cname = e.target.value.trim(); upd(); } });
  const cField = cIn ? h('label', { class: 'field ki-kl' }, h('span', 'Name der Klasse'), cIn) : null;
  const choices = [['-', 'Nicht übernehmen']].concat(KM_F.map(([k, l]) => [k, l]));
  const colRows = Array.from({ length: ncol }, (_, i) => {
    const ex = data.map((r) => r[i]).filter(Boolean).slice(0, 2).join(' · ');
    const s = h('select', { class: 'inp', id: 'ki-c' + i, 'aria-label': 'Verwendung der Spalte ' + head(i), onchange: () => {
      const v = s.value;
      if (v !== 'x' && v !== '-') M.forEach((k, j) => { if (j !== i && k === v) { M[j] = hasHead && rows[0][j] ? 'x' : '-'; const o2 = document.getElementById('ki-c' + j); if (o2) o2.value = M[j]; } });
      M[i] = v; upd();
    } }, choices.map(([k, l]) => h('option', { value: k }, l)), h('option', { value: 'x' }, 'Eigenes Feld »' + head(i) + '«'));
    s.value = M[i];
    return h('div', { class: 'ki-col' }, h('div', { class: 'ki-ch' }, h('b', head(i)), h('small', ex || 'leer')), s);
  });
  const prev = h('div', { class: 'kc-prev ki-prev' }), warn = h('p', { class: 'ki-warn' });
  let repT = null;
  const upd = () => {
    const B = build(), L = B.list, K = B.K;
    warn.textContent = K && !K.ok ? 'Die Spalte »' + head(K.i) + '« sieht nicht nach Klassen aus. Sie wird nicht verwendet, alle Namen kommen in eine Klasse.' : '';
    warn.hidden = !warn.textContent;
    if (cField) cField.hidden = B.multi;
    const target = o.cls || (!B.multi && opt.cname ? S.classes.find((c) => fold(c.name) === fold(opt.cname)) : null);
    if (repT) repT.hidden = !target || !target.students.length;
    if (!L.length) { prev.replaceChildren(h('p', { class: 'hint' }, 'Mit dieser Zuordnung wurden keine Namen gefunden. Bitte die Spalten für Nachname und Vorname oder den ganzen Namen wählen.')); return; }
    let title;
    if (B.multi) { const n = {}; L.forEach((p) => { n[p.kl] = (n[p.kl] || 0) + 1; }); title = L.length + ' Namen in ' + Object.keys(n).length + ' Klassen: ' + Object.entries(n).map(([k, v]) => k + ' (' + v + ')').join(', '); }
    else if (target) { const have = new Set(target.students.map((s) => gebNorm(s.name))), nNew = L.filter((p) => !have.has(gebNorm(joinName(p.last, p.first)))).length; title = L.length + (L.length === 1 ? ' Name' : ' Namen') + ' für Klasse ' + target.name + (opt.replace ? ' (Liste wird ersetzt)' : ': ' + nNew + ' neu, ' + (L.length - nNew) + ' schon vorhanden und ergänzt'); }
    else title = L.length + (L.length === 1 ? ' Name' : ' Namen') + (opt.cname ? ' für die neue Klasse ' + opt.cname : '. Bitte oben einen Namen für die Klasse eintragen.');
    const extra = (p) => Object.entries(p.I).filter(([k]) => k !== 'geb').map(([k]) => KM_FL[k]).concat(Object.keys(p.X)).join(', ');
    prev.replaceChildren(h('b', title),
      h('div', { class: 'kc-tab' }, h('table', h('thead', h('tr', ['Nachname', 'Vorname', 'Geburtstag', 'Weitere Angaben'].map((t) => h('th', t)))),
        h('tbody', L.slice(0, 6).map((p) => h('tr', h('td', p.last), h('td', p.first), h('td', p.I.geb ? kmDate(p.I.geb) : ''), h('td', { class: 'ki-ex' }, extra(p))))))),
      ...(L.length > 6 ? [h('p', { class: 'hint' }, 'und ' + (L.length - 6) + ' weitere')] : []));
  };
  repT = toggle('Vorhandene Namensliste ersetzen', false, (v) => { opt.replace = v; upd(); }, 'kiReplace');
  upd();
  const ok = await Dialog.open({ title: 'Namen aus »' + T.name + '« einlesen', wide: true, body: [
    cField, warn,
    h('h3', { class: 'ki-h' }, 'Was steht in welcher Spalte?'), h('div', { class: 'ki-cols' }, colRows),
    repT, prev,
    h('p', { class: 'hint' }, Vault.open() ? 'Geburtstag, Adresse, Telefon und alle weiteren Angaben landen verschlüsselt im Notenbuch-Speicher. Die Datei wird nur auf diesem Gerät gelesen.' : 'Das Notenbuch ist gesperrt: Eingelesen werden nur die Namen. Für Geburtstag und weitere Angaben bitte zuerst entsperren.')],
  buttons: [{ label: 'Abbrechen', value: false }, { label: 'Einlesen', value: true, primary: true }] });
  if (!ok) return;
  const B = build(); if (!B.list.length) return toast('Es wurde nichts eingelesen.');
  const groups = new Map();
  if (B.multi) B.list.forEach((p) => { if (!groups.has(p.kl)) groups.set(p.kl, []); groups.get(p.kl).push(p); });
  else groups.set(o.cls ? o.cls.name : (opt.cname || 'Neue Klasse'), B.list);
  let nNew = 0, nUpd = 0, last = null;
  groups.forEach((list, key) => {
    const c = o.cls && !B.multi ? o.cls : ensureClass(key); if (!c) return; last = c;
    /* Ersetzen: wer schon in der Klasse ist, behält Noten und Einträge; nur wer nicht mehr in der Liste steht, kommt in den Papierkorb */
    const weg = opt.replace && !B.multi ? c.students.slice() : null, have = new Map(c.students.map((s) => [gebNorm(s.name), s]));
    if (weg) c.students = [];
    list.forEach((p) => {
      const name = joinName(p.last, p.first), k = gebNorm(name); let s = have.get(k) || (weg && kiGleich(weg, p));
      if (weg && s && weg.includes(s)) { weg.splice(weg.indexOf(s), 1); s.name = name; c.students.push(s); have.set(k, s); nUpd++; }
      else if (!s) { s = { id: uid(), name }; c.students.push(s); have.set(k, s); nNew++; } else nUpd++;
      if (Vault.open()) { const I = kmInfo(s.id); Object.assign(I, p.I); if (Object.keys(p.X).length) I.x = Object.assign(I.x || {}, p.X); }
    });
    if (weg) weg.forEach((s, i) => trPut('schueler', s.name, 'aus ' + c.name, { cid: c.id, s, i }));
  });
  save('classes'); if (Vault.open()) Vault.save(); bus.emit('classes'); bus.emit('data');
  toast(nNew + (nNew === 1 ? ' Name neu' : ' Namen neu') + (nUpd ? ', ' + nUpd + ' ergänzt' : '') + (groups.size === 1 && last ? ' in ' + mpClassLabel(last) : ' in ' + groups.size + ' Klassen') + '.');
  if (o.done) o.done(last);
}
/* Gleiches Kind mit etwas anderer Schreibweise: gleicher Nachname und gleicher erster Vorname, und das nur einmal */
function kiGleich(L, p) {
  const k = (last, first) => gebNorm(last) + '|' + gebNorm(String(first).trim().split(/[\s-]+/)[0] || ''), w = k(p.last, p.first);
  const T = L.filter((s) => { const n = kmName(s); return n.first && k(n.last, n.first) === w; });
  return T.length === 1 ? T[0] : null;
}
/* Alle bisherigen Wege zum Einlesen führen hierher */
async function csvImport(target, done, pre) { return kmImport({ name: target && target.name, pre, done }); }
async function kmCsv(c, done) { return kmImport({ cls: c, done: () => { if (done) done(); else Mappe.drawMain(); } }); }

/* ---------- Namen bearbeiten: schlichte Liste, Details je Kind im Blatt ---------- */
function kmNamen(box, c) {
  const main = Mappe.ui.main, xt = main.querySelector('.km-xtitle');
  let tab = 'namen';
  const area = h('div', { class: 'mp-scroll km-scroll nm nm28' }); box.replaceChildren(area); box.classList.add('nm-box');
  const draw = () => {
    if (!area.isConnected) return;
    const vOpen = Vault.open();
    if (xt) xt.replaceChildren(kmPageTitle('Namen bearbeiten', c, [
      h('button', { type: 'button', class: 'btn small', onclick: () => kmCsv(c, draw) }, icon('upload', 17), 'Aus Datei einlesen'),
      kmIco('more', 'Weitere Aktionen', (e) => mpPop(e.currentTarget, [
        ['plus', 'Mehrere Namen einfügen', () => kmPasteNames(c, draw)],
        ['sort', 'Nach Nachnamen sortieren', () => { c.students = kmSorted(c, { p: 'nach', s: 'vor' }); save('classes'); bus.emit('classes'); draw(); }],
        ['edit', 'Klasse umbenennen', () => kmClassRename(c)],
        ['box', 'Klasse archivieren', () => kmArchive(c)],
        ['trash', 'Klasse löschen', () => kmClassDelete(c), true]]))]));
    const tabs = seg([['namen', 'Namen'], ['dienste', 'Klassendienste']], tab, (v) => { tab = v; draw(); });
    if (tab === 'dienste') { area.replaceChildren(tabs, h('div', { class: 'nm-dienste' }, diensteView(c, draw))); return; }
    const setName = (s, last, first) => { const n = joinName(last.trim(), first.trim()); if (n && n !== s.name) { s.name = n; save('classes'); bus.emit('classes'); } };
    const cell = (v, ph, fn, extra) => h('input', Object.assign({ class: 'nm-c', value: v || '', placeholder: ph || '', onchange: (e) => fn(e.target.value) }, extra || {}));
    const rows = c.students.map((s, i) => {
      const n = kmName(s), I = sInfo(s.id);
      const nach = cell(n.last, 'Nachname', (v) => setName(s, v, vor.value), { 'aria-label': 'Nachname' }), vor = cell(n.first, 'Vorname', (v) => setName(s, nach.value, v), { 'aria-label': 'Vorname' });
      const geb = cell(I.geb, '', (v) => { if (!Vault.open()) return; const J = kmInfo(s.id); if (v) J.geb = v; else delete J.geb; Vault.save(); }, { type: 'date', disabled: !vOpen, 'aria-label': 'Geburtstag' });
      const more = KM_INFO.filter((k) => k !== 'geb' && I[k]).length + Object.keys(I.x || {}).length;
      const det = h('button', { type: 'button', class: 'nm-det', 'aria-label': 'Alle Angaben zu ' + s.name, onclick: () => kmStudentEdit(c, s, draw) }, more ? h('span', { class: 'nm-cnt' }, more + (more === 1 ? ' Angabe' : ' Angaben')) : h('span', { class: 'nm-cnt dim' }, 'Details'), icon('right', 16));
      return h('div', { class: 'nm-r' }, h('span', { class: 'nm-nr' }, String(i + 1)), nach, vor, geb, det);
    });
    const nNach = h('input', { class: 'nm-c', id: 'nmNeuNach', placeholder: 'Nachname' }), nVor = h('input', { class: 'nm-c', id: 'nmNeuVor', placeholder: 'Vorname' });
    const add = () => { const name = joinName(nNach.value.trim(), nVor.value.trim()); if (!name) return; c.students.push({ id: uid(), name }); save('classes'); bus.emit('classes'); draw(); setTimeout(() => { const x = document.getElementById('nmNeuNach'); if (x) x.focus(); }, 30); };
    nVor.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); }); nNach.addEventListener('keydown', (e) => { if (e.key === 'Enter') nVor.focus(); });
    /* »Hinzufügen« erst, wenn ein Name dasteht */
    const addBtn = h('button', { type: 'button', class: 'btn small primary', onclick: add, disabled: true }, icon('plus', 16), 'Hinzufügen');
    [nNach, nVor].forEach((x) => x.addEventListener('input', () => { addBtn.disabled = !(nNach.value.trim() || nVor.value.trim()); }));
    area.replaceChildren(tabs,
      h('div', { class: 'nm-list' },
        h('div', { class: 'nm-r nm-hd' }, h('span', { class: 'nm-nr' }, 'Nr.'), h('span', 'Nachname'), h('span', 'Vorname'), h('span', 'Geburtstag'), h('span')),
        rows,
        h('div', { class: 'nm-r nm-new' }, h('span', { class: 'nm-nr' }, String(c.students.length + 1)), nNach, nVor, addBtn)),
      h('p', { class: 'hint nm-hint' }, c.students.length + (c.students.length === 1 ? ' Name. ' : ' Namen. ') + 'Adresse, Telefon und alles Weitere stehen hinter »Details«. ' + (vOpen ? 'Diese Angaben liegen verschlüsselt im Notenbuch-Speicher dieses Geräts.' : 'Für diese Angaben bitte zuerst das Notenbuch entsperren.')));
  };
  draw();
}

/* Alle Angaben zu einem Kind */
function kmStudentEdit(c, s, after) {
  const sh = kmSheet(() => { if (after) after(); });
  const draw = () => {
    if (!sh.alive()) return;
    const vOpen = Vault.open(), I = vOpen ? kmInfo(s.id) : {}, n = kmName(s);
    const put = (k, v) => { if (!Vault.open()) return; v = String(v || '').trim(); if (v) I[k] = v; else delete I[k]; Vault.save(); };
    const fld = (k, label, el) => h('label', { class: 'se-f' }, h('span', label), el);
    const inp = (k, ph, type) => h('input', { class: 'inp', id: 'se-' + k, type: type || 'text', value: I[k] || '', placeholder: ph || '', disabled: !vOpen, onchange: (e) => put(k, e.target.value) });
    const setN = () => { const v = joinName(nach.value.trim(), vor.value.trim()); if (v && v !== s.name) { s.name = v; save('classes'); bus.emit('classes'); } };
    const nach = h('input', { class: 'inp', id: 'se-nach', value: n.last, onchange: setN });
    const vor = h('input', { class: 'inp', id: 'se-vor', value: n.first, onchange: setN, oninput: () => { ruf.placeholder = (vor.value.trim().split(' ')[0]) || ''; } });
    /* Rufname: so heißt das Kind im Unterricht (Zufall, Glücksrad, Teams, Sitzplan) */
    const ruf = h('input', { class: 'inp', id: 'se-ruf', value: s.ruf || '', placeholder: n.first.split(' ')[0] || '', onchange: () => { const v = ruf.value.trim(); if (v) s.ruf = v; else delete s.ruf; save('classes'); bus.emit('classes'); } });
    const sex = h('select', { class: 'inp', id: 'se-sex', disabled: !vOpen, onchange: (e) => put('sex', e.target.value) }, h('option', { value: '' }, 'keine Angabe'), Object.entries(SEX_L).map(([v, l]) => h('option', { value: v }, l))); sex.value = I.sex || '';
    const X = Object.entries(I.x || {});
    const xRows = X.map(([lab, val]) => h('div', { class: 'se-x' }, h('label', { class: 'se-f' }, h('span', lab), h('input', { class: 'inp', value: val, disabled: !vOpen, onchange: (e) => { const v = e.target.value.trim(); if (v) I.x[lab] = v; else delete I.x[lab]; Vault.save(); } })),
      kmIco('x', 'Feld »' + lab + '« entfernen', () => { delete I.x[lab]; if (!Object.keys(I.x).length) delete I.x; Vault.save(); draw(); }, 'sm')));
    const addX = async () => {
      const a = h('input', { class: 'inp', id: 'seXl', placeholder: 'zum Beispiel Bus-Linie', 'data-focus': '' }), b = h('input', { class: 'inp', id: 'seXv' });
      const ok = await Dialog.open({ title: 'Eigenes Feld', body: [h('label', { class: 'field' }, h('span', 'Bezeichnung'), a), h('label', { class: 'field' }, h('span', 'Inhalt'), b)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Hinzufügen', value: true, primary: true }] });
      if (!ok || !a.value.trim()) return; I.x = I.x || {}; I.x[a.value.trim()] = b.value.trim(); Vault.save(); draw();
    };
    const remove = () => {
      const i = c.students.indexOf(s), T = trPut('schueler', s.name, 'aus ' + c.name, { cid: c.id, s, i }); c.students = c.students.filter((x) => x.id !== s.id); save('classes'); bus.emit('classes'); sh.close();
      toastUndo(s.name + ' entfernt', () => { trRestore(T).then(() => { if (after) after(); }); });
    };
    sh.box.replaceChildren(
      kmSheetHead(kmIco('down', 'Schließen', sh.close), h('div', { class: 'km-shtitle' }, h('h2', s.name), h('small', mpClassLabel(c))), null),
      h('div', { class: 'km-shb se' },
        h('section', { class: 'se-g' }, h('h3', 'Name'), h('div', { class: 'se-grid' }, fld('nach', 'Nachname', nach), fld('vor', 'Vorname', vor), fld('ruf', 'Rufname', ruf), fld('sex', 'Geschlecht', sex), fld('geb', 'Geburtstag', inp('geb', '', 'date')))),
        h('section', { class: 'se-g' }, h('h3', 'Adresse'), h('div', { class: 'se-grid' }, h('div', { class: 'se-wide' }, fld('str', 'Straße und Hausnummer', inp('str', 'zum Beispiel Hauptstraße 4'))), fld('plz', 'PLZ', inp('plz', '49843')), fld('ort', 'Wohnort', inp('ort', 'Uelsen')))),
        h('section', { class: 'se-g' }, h('h3', 'Kontakt'), h('div', { class: 'se-grid' }, h('div', { class: 'se-wide' }, fld('eltern', 'Erziehungsberechtigte', inp('eltern', 'Namen der Eltern'))), fld('tel', 'Telefon', inp('tel', '', 'tel')), fld('mob', 'Handy', inp('mob', '', 'tel')), h('div', { class: 'se-wide' }, fld('mail', 'E-Mail', inp('mail', '', 'email'))))),
        h('section', { class: 'se-g' }, h('h3', 'Schule'), h('div', { class: 'se-grid' }, fld('grp', 'Gruppe', inp('grp', 'zum Beispiel Kurs A')), h('div', { class: 'se-wide' }, fld('notiz', 'Bemerkung', inp('notiz', ''))))),
        h('section', { class: 'se-g' }, h('div', { class: 'row between' }, h('h3', 'Eigene Felder'), vOpen ? h('button', { type: 'button', class: 'km-link', onclick: addX }, icon('plus', 16), 'Feld') : null), X.length ? xRows : h('p', { class: 'hint' }, 'Noch keine. Spalten aus einer Datei, die zu keinem Feld passen, landen hier.')),
        vOpen ? null : h('p', { class: 'hint' }, 'Das Notenbuch ist gesperrt. Nach dem Entsperren lassen sich alle Angaben eintragen.'),
        h('button', { type: 'button', class: 'btn danger se-del', onclick: remove }, icon('trash', 17), 'Aus der Klasse entfernen')));
  };
  draw();
  return sh;
}

/* Im Schülerblatt: alle Angaben mit Telefon und E-Mail zum Antippen */

/* ---------- Klassen: umbenennen, löschen, archivieren ---------- */
/* Klasse umbenennen; Stundenplan und Wochenansicht nennen sie beim Namen und ziehen mit */
function clsName(c, name) {
  const v = String(name || '').trim(), alt = fold(c.name); if (!v || v === c.name) return false;
  if (S.classes.some((x) => x !== c && fold(x.name) === fold(v))) { Dialog.alert('Es gibt schon eine Klasse mit dem Namen ' + v + '.', 'Name schon vergeben'); return false; }
  c.name = v;
  Object.values(S.plan.cells).forEach((x) => { if (x && fold(x.klasse || '') === alt) x.klasse = v; }); save('plan');
  const a = Store.get('lp', {}); let n = 0; Object.values(a).forEach((e) => { if (e && fold(e.k || '') === alt) { e.k = v; n++; } }); if (n) { Store.set('lp', a); bus.emit('lp'); }
  clsSort(); save('classes'); bus.emit('classes'); return true;
}
async function kmClassRename(c) { if (clsName(c, await Dialog.prompt('Name der Klasse', c.name))) Mappe.draw(); }
function kmClassGone(c) {
  S.classes = S.classes.filter((x) => x.id !== c.id); delete S.notes[c.id]; save('classes'); save('notes');
  const cur = curClass(); if (!cur || cur.id === c.id) setClass(S.classes[0] ? S.classes[0].id : null);
  bus.emit('classes');
}
async function kmClassDelete(c) {
  const grp = c.kind === 'gruppe';
  if (!(await Dialog.confirm((grp ? 'Die Gruppe ' : 'Die Klasse ') + c.name + ' löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true))) return;
  trPut('klasse', c.name, (grp ? 'Gruppe' : 'Klasse') + ' mit ' + c.students.length + ' Namen', { c, notes: S.notes[c.id] || null });
  kmClassGone(c); Mappe.open('uebersicht'); toast(c.name + ' liegt im Papierkorb.');
}
const KA = { all() { return Store.get('klarchiv', []); }, set(a) { Store.set('klarchiv', a); bus.emit('classes'); } };
function kmArchive(c, quiet) {
  const a = KA.all(); a.unshift({ c, notes: S.notes[c.id] || null, at: Date.now(), sj: schoolYear() }); Store.set('klarchiv', a);
  kmClassGone(c);
  if (!quiet) { toastUndo(c.name + ' ist im Archiv', () => kmUnarchive(c.id)); if (Mappe.extra === 'klassen') Mappe.open('uebersicht'); else Mappe.draw(); }
}
function kmUnarchive(id) {
  const a = KA.all(), x = a.find((y) => y.c.id === id); if (!x) return;
  let c = x.c; if (S.classes.some((y) => y.id === c.id)) c = Object.assign({}, c, { id: uid() });
  S.classes.push(c); clsSort();
  if (x.notes) S.notes[c.id] = x.notes; save('classes'); save('notes');
  KA.set(a.filter((y) => y !== x)); setClass(c.id); bus.emit('classes'); Mappe.draw(); toast(c.name + ' ist wieder aktiv.');
}
async function kmArchiveAll() {
  const L = S.classes.filter((c) => c.kind !== 'gruppe'); if (!L.length) return toast('Es gibt keine aktiven Klassen.');
  if (!(await Dialog.confirm('Alle ' + L.length + ' Klassen ins Archiv verschieben? Noten und Einträge bleiben erhalten, die Klassen lassen sich jederzeit zurückholen.', 'Alle archivieren'))) return;
  L.forEach((c) => kmArchive(c, true)); Mappe.open('klarchiv'); toast(L.length + ' Klassen sind im Archiv.');
}
async function kmDeleteAll() {
  const L = S.classes.slice(); if (!L.length) return toast('Es gibt keine aktiven Klassen.');
  if (!(await Dialog.confirm('Alle ' + L.length + ' Klassen und Gruppen löschen? Sie bleiben 30 Tage im Papierkorb und lassen sich dort wiederherstellen.', 'Alle löschen', true))) return;
  L.forEach((c) => { trPut('klasse', c.name, (c.kind === 'gruppe' ? 'Gruppe' : 'Klasse') + ' mit ' + c.students.length + ' Namen', { c, notes: S.notes[c.id] || null }); });
  S.classes = []; S.notes = {}; save('classes'); save('notes'); setClass(null); bus.emit('classes'); Mappe.open('uebersicht'); toast(L.length + ' Klassen liegen im Papierkorb.');
}
function kmArchView(box) {
  const main = Mappe.ui.main, xt = main.querySelector('.km-xtitle');
  const area = h('div', { class: 'mp-scroll km-scroll ka' }); box.replaceChildren(area);
  const draw = () => {
    if (!area.isConnected) return;
    const A = KA.all();
    if (xt) xt.replaceChildren(kmPageTitle('Archiv', null, [kmIco('more', 'Weitere Aktionen', (e) => mpPop(e.currentTarget, [['box', 'Alle aktiven Klassen archivieren', kmArchiveAll], ['trash', 'Alle aktiven Klassen löschen', kmDeleteAll, true]]))]));
    const del = async (x) => {
      if (!(await Dialog.confirm('Die archivierte Klasse ' + x.c.name + ' löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true))) return;
      trPut('klasse', x.c.name, 'Klasse mit ' + x.c.students.length + ' Namen', { c: x.c, notes: x.notes }); KA.set(KA.all().filter((y) => y.c.id !== x.c.id)); draw();
    };
    const rows = A.map((x, i) => kmSwipe(h('div', { class: 'km-row ka-row' },
      h('span', { class: 'mp-folder', style: `--c:${classColor(x.c, i)}` }),
      h('span', { class: 'km-rt' }, h('b', 'Klasse ' + x.c.name), h('small', (x.sj ? 'SJ ' + x.sj + ' · ' : '') + x.c.students.length + ' Schüler:innen · archiviert am ' + fmtLong(new Date(x.at).toISOString().slice(0, 10)))),
      h('button', { type: 'button', class: 'btn small', onclick: () => kmUnarchive(x.c.id) }, icon('unbox', 17), 'Zurückholen')),
      { lead: [{ label: 'Zurück', icon: 'unbox', color: 'green', run: () => kmUnarchive(x.c.id) }], trail: [{ label: 'Löschen', icon: 'trash', color: 'red', full: false, destructive: true, run: () => del(x) }] }));
    area.replaceChildren(h('p', { class: 'tr-hint' }, 'Archivierte Klassen sind aus dem Alltag verschwunden. Namen, Noten und Einträge bleiben erhalten. Mit »Zurückholen« ist eine Klasse wieder aktiv.'),
      A.length ? kmGroup(null, rows) : h('div', { class: 'mp-empty' }, h('div', { class: 'mp-book' }, icon('box', 54)), h('h2', 'Das Archiv ist leer'), h('p', { class: 'mp-dim' }, 'Lange auf eine Klasse tippen und »Archivieren« wählen.')));
  };
  bus.on('classes', draw); draw();
}
MP_TOOLS.klarchiv = 'Archiv';
MP_TOOLS.klassen = 'Namen bearbeiten';

/* Lange auf eine Klasse tippen (am Mac: Rechtsklick) */
function kmClassMenu(anchor, c) {
  const grp = c.kind === 'gruppe';
  mpPop(anchor, [
    grp ? ['edit', 'Gruppe bearbeiten', () => mpGroupDialog(c)] : ['users', 'Namen bearbeiten', () => { setClass(c.id); Mappe.open('klassen'); }],
    grp ? null : ['upload', 'Namen aus Datei einlesen', () => kmCsv(c, () => Mappe.draw())],
    ['edit', grp ? 'Gruppe umbenennen' : 'Klasse umbenennen', () => kmClassRename(c)],
    grp ? null : ['box', 'Archivieren', () => kmArchive(c)],
    ['trash', 'Löschen', () => kmClassDelete(c), true]].filter(Boolean));
}
function kmLongPress(el, fn) {
  let t = null, sx = 0, sy = 0, fired = false;
  const stop = () => { clearTimeout(t); t = null; };
  el.addEventListener('pointerdown', (e) => { if (e.button > 0) return; fired = false; sx = e.clientX; sy = e.clientY; stop(); t = setTimeout(() => { fired = true; if (navigator.vibrate) navigator.vibrate(10); fn(); }, 480); });
  el.addEventListener('pointermove', (e) => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) stop(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => el.addEventListener(ev, stop));
  el.addEventListener('click', (e) => { if (fired) { e.stopImmediatePropagation(); e.preventDefault(); fired = false; } }, true);
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); stop(); fn(); });
}
BACKUP_KEYS.push('klarchiv');

/* ---------- Schüler-Liste: Adresse und Telefon als Detail, nach Wohnort sortieren ---------- */
