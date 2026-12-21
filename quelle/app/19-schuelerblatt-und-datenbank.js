/* ===================== v29: Doppelstunden, Seitenleiste, Schülerdatenbank, Schülerblatt wie die Klassenmappe ===================== */
Object.assign(ICONS, {
  calweek: '<rect x="3.2" y="4.6" width="17.6" height="16" rx="3"/><path d="M3.2 9.4h17.6M8 2.8v3.6M16 2.8v3.6"/><g fill="currentColor" stroke="none"><circle cx="8" cy="13.2" r="1.15"/><circle cx="12" cy="13.2" r="1.15"/><circle cx="16" cy="13.2" r="1.15"/><circle cx="8" cy="17" r="1.15"/><circle cx="12" cy="17" r="1.15"/></g>',
  cap: '<path d="M2.5 9.3L12 5l9.5 4.3L12 13.6z"/><path d="M6.6 11.4v4.3c0 1.4 2.4 2.9 5.4 2.9s5.4-1.5 5.4-2.9v-4.3M21.5 9.3v5.2"/>',
  cloudup: '<path d="M7 18.5a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 10a4.25 4.25 0 0 1 0 8.5z"/><path d="M12 16.2v-4.6M9.9 13.6l2.1-2.1 2.1 2.1"/>',
  mappin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  book: '<path d="M12 6.5c-1.8-1.4-4.6-2-8-1.8v13c3.4-.2 6.2.4 8 1.8 1.8-1.4 4.6-2 8-1.8v-13c-3.4-.2-6.2.4-8 1.8zM12 6.5v13"/>',
  chart: '<path d="M4 19h16M5 16l4.5-5 4 3 5.5-7"/>'
});

/* Klassennamen ohne doppeltes »Klasse« (aus »Klasse 8b« wird 8b, angezeigt wird »Klasse 8b«) */
(() => {
  const strip = (n) => String(n || '').replace(/^klasse\s+(?=\d)/i, '');
  let ch = false;
  S.classes.forEach((c) => { const n = strip(c.name); if (n !== c.name && !S.classes.some((x) => x !== c && fold(x.name) === fold(n))) { c.name = n; ch = true; } });
  if (ch) save('classes');
  let pc = false;
  Object.values(S.plan.cells).forEach((x) => { if (x && x.klasse) { const n = strip(x.klasse); if (n !== x.klasse) { x.klasse = n; pc = true; } } });
  if (pc) save('plan');
})();

/* ---------- Farben nach Geschlecht wie in der Klassenmappe ---------- */
const SEX_C = { m: '#7AAAB9', w: '#B88A74', d: '#A99BC4' };
function avaColor(name) {
  for (const c of S.classes) { const s = c.students.find((x) => x.name === name); if (s) { const I = sInfo(s.id); return SEX_C[I.sex] || '#A3ACB5'; } }
  let x = 0; for (const ch of String(name)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return AVA[x % AVA.length];
}
function kmAva(s, size) {
  const a = avatar(s.name, size), I = sInfo(s.id), g = I.geb;
  a.style.setProperty('--c', SEX_C[I.sex] || '#A3ACB5');
  if (g) a.append(h('i', { class: 'km-age' }, String(kmAge(g))));
  return a;
}

/* ---------- Seitenleiste: Aktive Klassen und Archiv zum Ein- und Ausklappen, Leiste unten wie in der Klassenmappe ---------- */
function kmArchMenu(anchor, x) {
  mpPop(anchor, [
    ['unbox', 'Zurückholen', () => kmUnarchive(x.c.id)],
    ['box', 'Archiv öffnen', () => Mappe.open('klarchiv')],
    ['trash', 'Löschen', async () => {
      if (!(await Dialog.confirm('Die archivierte Klasse ' + x.c.name + ' löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true))) return;
      trPut('klasse', x.c.name, 'Klasse mit ' + x.c.students.length + ' Namen', { c: x.c, notes: x.notes }); KA.set(KA.all().filter((y) => y.c.id !== x.c.id)); Mappe.drawSide();
    }, true]]);
}
Mappe.drawSide = ((orig) => function () {
  orig.call(this);
  const side = this.ui && this.ui.side; if (!side) return;
  const list = side.querySelector('.mp-classes'); if (!list) return;
  /* Aktive Klassen */
  const aktZu = Store.get('side.akt', false);
  side.querySelectorAll('.mp-cls[data-cid]').forEach((b) => { const c = S.classes.find((x) => x.id === b.dataset.cid); if (c && c.kind !== 'gruppe') b.classList.add('kl'); });
  list.classList.toggle('akt-zu', aktZu);
  const sec = [...side.querySelectorAll('.mp-sec')].find((x) => /Aktive Klassen/.test(x.textContent));
  if (sec) {
    const n = S.classes.filter((c) => c.kind !== 'gruppe').length;
    const t = h('button', { type: 'button', class: 'sd-fold', 'aria-expanded': String(!aktZu), 'aria-label': aktZu ? 'Aktive Klassen einblenden' : 'Aktive Klassen einklappen', onclick: () => { Store.set('side.akt', !aktZu); this.drawSide(); } },
      h('span', 'Aktive Klassen'), aktZu && n ? h('small', String(n)) : null, h('i', { class: 'sd-chev' + (aktZu ? '' : ' open') }, icon('right', 15)));
    sec.firstChild.replaceWith(t);
  }
  /* Archiv: eine Zeile, aufklappbar */
  list.querySelectorAll('.ka-sec, .ka-open').forEach((x) => x.remove());
  const A = KA.all(), open = Store.get('side.arch', false);
  list.append(h('button', { type: 'button', class: 'sd-fold sd-arch', 'aria-expanded': String(open), onclick: () => { Store.set('side.arch', !open); this.drawSide(); } },
    h('span', 'Archivierte Klassen'), A.length ? h('small', String(A.length)) : null, h('i', { class: 'sd-chev' + (open ? ' open' : '') }, icon('right', 15))));
  if (open) list.append(A.length ? h('div', { class: 'sd-archl' }, A.map((x, i) => h('button', { type: 'button', class: 'mp-cls ka-side', onclick: (e) => kmArchMenu(e.currentTarget, x) },
    h('span', { class: 'mp-folder', style: `--c:${classColor(x.c, i)}` }),
    h('span', { class: 'mp-cls-t' }, h('b', mpClassLabel(x.c)), h('span', { class: 'mp-dim' }, (x.sj ? 'SJ ' + x.sj + ' · ' : '') + x.c.students.length + ' Schüler:innen'))))) : h('p', { class: 'mp-dim sd-none' }, 'Noch keine.'));
  /* Leiste unten: zwei Gruppen mit kleiner Beschriftung */
  const foot = side.querySelector('.mp-foot');
  if (foot) {
    const btn = ([id, ic, l, aria]) => h('button', { type: 'button', class: 'mp-foot-btn' + (this.extra === id ? ' on' : ''), title: aria, 'aria-label': aria, onclick: () => this.open(id) }, icon(ic, 22), h('small', l));
    foot.replaceChildren(
      h('div', { class: 'sd-pill' }, [['heute', 'calweek', 'Woche', 'Wochenansicht'], ['aufgaben', 'todo', 'Aufgaben', 'Aufgaben und Termine'], ['sdb', 'cap', 'Schüler', 'Schülerdatenbank']].map(btn)),
      h('div', { class: 'sd-pill' }, [['archiv', 'cloudup', 'Sicherung', 'Sicherung'], ['einst', 'gear', 'Einstellungen', 'Einstellungen']].map(btn)));
    foot.classList.add('sd-foot');
  }
})(Mappe.drawSide);

/* ---------- Schülerdatenbank: alle Schüler:innen aus allen Klassen, auch archivierten ---------- */
MP_TOOLS.sdb = 'Schülerdatenbank';
function sdbPeople() {
  const P = [];
  const add = (c, s, arch) => {
    const geb = sInfo(s.id).geb || '', k = gebNorm(s.name);
    let p = P.find((x) => x.k === k && (!x.geb || !geb || x.geb === geb));
    if (!p) { p = { k, name: s.name, geb, refs: [] }; P.push(p); }
    if (!p.geb && geb) p.geb = geb;
    p.refs.push({ c, s, arch });
  };
  S.classes.forEach((c) => { if (c.kind !== 'gruppe') c.students.forEach((s) => add(c, s, false)); });
  KA.all().forEach((x) => x.c.students.forEach((s) => add(x.c, s, true)));
  return P.sort((a, b) => { const A = kmName({ name: a.name }), B = kmName({ name: b.name }); return fold(A.last).localeCompare(fold(B.last), 'de') || fold(A.first).localeCompare(fold(B.first), 'de'); });
}
function sdbView(box) {
  const xt = Mappe.ui.main.querySelector('.km-xtitle');
  if (xt) xt.replaceChildren(kmPageTitle('Schülerdatenbank', null, []));
  let q = Store.get('sdb.q', '');
  const P = sdbPeople();
  const cnt = h('p', { class: 'sdb-n' }, 'enthält ' + P.length + (P.length === 1 ? ' Schüler:in' : ' Schüler:innen'));
  const inp = h('input', { class: 'inp sdb-q', id: 'sdbQ', type: 'search', value: q, placeholder: 'Suche nach Name oder Klasse', 'aria-label': 'Suche nach Name oder Klasse', autocomplete: 'off',
    oninput: (e) => { q = e.target.value; Store.set('sdb.q', q); draw(); } });
  const area = h('div', { class: 'km-studs sdb-list' });
  const scroll = h('div', { class: 'mp-scroll km-scroll sdb' }, h('div', { class: 'sdb-head' }, cnt, h('label', { class: 'sdb-search' }, icon('search', 18), inp)), area);
  const open = (p) => {
    const r = p.refs.find((x) => !x.arch) || p.refs[0];
    if (!r.arch) { setClass(r.c.id); Mappe.extra = null; Mappe.tab = 'schueler'; Store.set('mappe.tab', 'schueler'); Mappe.draw(); }
    kmStudent(r.c, r.s);
  };
  const draw = () => {
    const f = fold(q.trim());
    const L = P.filter((p) => !f || fold(p.name).includes(f) || fold(kmShowName({ name: p.name }, { show: 'vn' })).includes(f) || p.refs.some((r) => fold(mpClassLabel(r.c)).includes(f) || fold(r.c.name) === f));
    const groups = [], seen = {};
    L.forEach((p) => { const Lt = (kmName({ name: p.name }).last.charAt(0) || '#').toUpperCase(); if (!seen[Lt]) { seen[Lt] = { L: Lt, rows: [] }; groups.push(seen[Lt]); } seen[Lt].rows.push(p); });
    const sub = (p) => { const act = p.refs.filter((r) => !r.arch).map((r) => mpClassLabel(r.c)), ar = p.refs.filter((r) => r.arch).map((r) => mpClassLabel(r.c) + ' (Archiv)'); const all = act.concat(ar); return all.length ? all.join(', ') : 'keiner Klasse zugeordnet'; };
    area.replaceChildren(...(L.length ? groups.map((g) => h('section', { class: 'km-letter' }, h('div', { class: 'km-lh' }, g.L), g.rows.map((p) => {
      const r0 = p.refs.find((x) => !x.arch) || p.refs[0];
      return h('div', { class: 'km-srow' }, h('button', { type: 'button', class: 'km-sname', onclick: () => open(p) }, kmAva(r0.s), h('span', { class: 'km-rt' }, h('b', kmShowName({ name: p.name }, { show: 'nv' })), h('small', sub(p)))));
    }))) : [h('p', { class: 'km-calm' }, P.length ? 'Keine Treffer.' : 'Noch keine.')]));
  };
  box.replaceChildren(scroll); draw();
}
Mappe.embed = ((orig) => function (box, id) {
  if (id === 'sdb') { this.hideEmbedded(); sdbView(box); return; }
  orig.call(this, box, id);
})(Mappe.embed);

/* ---------- Schülerblatt wie in der Klassenmappe: Auswahl oben in der Mitte ---------- */
const KS_VIEWS = [['stamm', 'Stammdaten', 'person'], ['fz', 'Abwesenheit', 'clock'], ['ha', 'Hausaufgaben', 'book'], ['mat', 'Materialien', 'box'], ['notiz', 'Notizen', 'edit'], ['noten', 'Noten', 'grade']];
const KS_HS = { ha: { f: 'fehlende Hausaufgaben', u: 'unvollständige Hausaufgaben', n: 'nachgeholte Hausaufgaben', F: 'Fehlende Hausaufgaben', U: 'Unvollständige Hausaufgaben', N: 'Nachgeholte Hausaufgaben', nl: 'nachgeholt' },
  mat: { f: 'fehlende Materialien', u: 'unvollständige Materialien', n: 'nachgezeigte Materialien', F: 'Fehlende Materialien', U: 'Unvollständige Materialien', N: 'Nachgezeigte Materialien', nl: 'nachgezeigt' } };
const ksKurz = (f) => { if (!f) return 'Allg.'; const t = String(f).trim(); const k0 = kmFachKurz(t); if (k0) return k0; return t.charAt(0).toUpperCase() + t.slice(1, 2).toLowerCase(); };
function ksCards(list, head, body, onclick, tone) {
  return h('div', { class: 'ks-cards' }, list.map((e) => h('button', { type: 'button', class: 'ks-card ' + (typeof tone === 'function' ? tone(e) : tone || ''), onclick: (ev) => onclick(ev.currentTarget, e) }, h('span', { class: 'ks-ch' }, head(e)), h('span', { class: 'ks-cb' }, body(e)))));
}
function ksSec(title, line, content) { return h('section', { class: 'ks-sec' }, h('h3', title), line ? h('p', { class: 'ks-line' }, line) : null, content || null); }
function ksRows(rows) { return h('div', { class: 'ks-box' }, rows); }
function ksRow(label, val, opts = {}) {
  const v = val ? (opts.href ? h('a', { href: opts.href, class: 'ks-v ks-a', target: opts.ext ? '_blank' : null, rel: opts.ext ? 'noopener' : null }, val) : h('span', { class: 'ks-v' }, val)) : h('span', { class: 'ks-v ks-nv' }, 'nicht angegeben');
  return h('div', { class: 'ks-r' }, h('span', { class: 'ks-l' }, label), v, opts.right || null);
}

function kmStudent(c, s, per0) {
  if (!Vault.open()) { Mappe.open('noten'); return; }
  const st = { view: Store.get('km.sview', 'stamm'), tab: '*', fzv: 'list', mon: null, fid: null, kat: '*', per: per0 === 'sj' ? 'sj' : kmCurH() };
  if (!KS_VIEWS.some((v) => v[0] === st.view)) st.view = 'stamm';
  const sh = kmSheet(() => Mappe.drawMain());
  const draw = () => {
    if (!sh.alive()) return;
    if (!c.students.includes(s) && !KA.all().some((x) => x.c.id === c.id)) { sh.close(); return; }
    const C = Vault.cls(c.id), nm = kmName(s), I = kmInfo(s.id);
    const E = Vault.data.entries.filter((e) => e.cid === c.id && e.sid === s.id);
    const cur = KS_VIEWS.find((v) => v[0] === st.view);
    const setView = (v) => { st.view = v; st.tab = '*'; Store.set('km.sview', v); draw(); };
    const titleBtn = h('button', { type: 'button', class: 'ks-title', 'aria-label': 'Ansicht wählen: ' + cur[1], onclick: (e) => kmMenu(e.currentTarget, KS_VIEWS.flatMap(([v, l, ic]) => [v === 'noten' ? { sep: true } : null, { label: l, icon: ic, check: st.view === v, fn: () => setView(v) }]).filter(Boolean)) }, h('h2', cur[1]), icon('down', 16));
    const editGeb = async () => {
      const d = h('input', { class: 'inp', type: 'date', id: 'kmGeb', value: I.geb || '' });
      const r = await Dialog.open({ title: 'Geburtstag von ' + natName(s.name), body: [d], buttons: [I.geb ? { label: 'Entfernen', value: 'del', danger: true } : null, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }].filter(Boolean) });
      if (r === 'ok') I.geb = d.value || ''; else if (r === 'del') I.geb = ''; else return;
      Vault.save(); draw();
    };
    const addNote = async (e0) => {
      let typ = e0 ? e0.typ : 'notiz'; const ta = h('textarea', { class: 'inp', rows: 4, id: 'kmNote', 'data-focus': '', placeholder: 'Was ist passiert?' }, e0 ? e0.text : ''), d = h('input', { class: 'inp', type: 'date', value: e0 ? e0.d : isoToday() }), fs = kmFachSel(C, e0 ? e0.fach : '');
      const ok = await Dialog.open({ title: (e0 ? 'Eintrag ändern: ' : 'Eintrag für ') + natName(s.name), body: [seg([['notiz', 'Notiz'], ['vorfall', 'Vorfall'], ['lob', 'Lob']], typ, (v) => { typ = v; }), ta, h('label', { class: 'field' }, h('span', 'Fach'), fs), h('label', { class: 'field' }, h('span', 'Datum'), d)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Speichern', value: true, primary: true }] });
      if (!ok || !ta.value.trim()) return;
      if (e0) { Object.assign(e0, { typ, text: ta.value.trim(), d: d.value || e0.d }); if (fs.value) e0.fach = fs.value; else delete e0.fach; }
      else Vault.data.entries.push(Object.assign({ id: uid(), cid: c.id, sid: s.id, typ, d: d.value || isoToday(), text: ta.value.trim() }, fs.value ? { fach: fs.value } : {}));
      Vault.save(); draw();
    };
    const del = (e) => { trEntry(e); Vault.data.entries = Vault.data.entries.filter((x) => x !== e); Vault.save(); draw(); toastUndo(NB_TYP[e.typ] + ' gelöscht', () => { Vault.data.entries.push(e); Vault.save(); draw(); }); };
    const remove = () => {
      const i = c.students.indexOf(s); if (i < 0) return;
      const T = trPut('schueler', s.name, 'aus ' + c.name, { cid: c.id, s, i }); c.students = c.students.filter((x) => x.id !== s.id); save('classes'); bus.emit('classes'); sh.close();
      toastUndo(s.name + ' entfernt', () => { trRestore(T).then(() => Mappe.drawMain()); });
    };
    const menu = (e) => kmMenu(e.currentTarget, [
      { icon: 'edit', label: 'Schülerdaten bearbeiten', fn: () => kmStudentEdit(c, s, draw) },
      { icon: 'print', label: 'Schülerbericht', fn: () => kmReport(c, s, st.per === 'sj' ? 'sj' : 'hj') },
      c.students.includes(s) ? { sep: true } : null,
      c.students.includes(s) ? { icon: 'trash', label: 'Schüler:in aus Klasse entfernen', danger: true, fn: remove } : null]);
    const ava = kmAva(s, 76); ava.classList.add('ks-ava');
    const hero = h('div', { class: 'km-stam ks-hero' }, ava, h('div', { class: 'km-stn' }, h('small', 'Vorname:'), h('b', nm.first || 'nicht angegeben'), h('small', 'Nachname:'), h('b', nm.last)), h('span', { class: 'ks-cls' }, mpClassLabel(c)));
    const body = h('div', { class: 'km-shb ks-body ks-' + st.view });
    const V = { stamm: ksStamm, fz: ksFz, ha: ksHa, mat: ksHa, notiz: ksNotiz, noten: ksNoten }[st.view];
    V({ c, s, C, I, E, st, draw, body, editGeb, addNote, del });
    sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), titleBtn, kmIco('more', 'Mehr', menu)), hero, body);
  };
  sh.redraw = draw; draw();
  const keep = () => { if (sh.alive()) draw(); else { const L = bus.m.org || []; const i = L.indexOf(keep); if (i >= 0) L.splice(i, 1); } };
  bus.on('org', keep);
  return sh;
}

/* Stammdaten */
function ksStamm({ c, s, I, body, draw, editGeb }) {
  const tel = (v) => (v ? 'tel:' + String(v).replace(/[^\d+]/g, '') : null);
  const adr = [I.str, [I.plz, I.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const map = adr ? h('a', { class: 'ks-map', href: 'https://maps.apple.com/?q=' + encodeURIComponent(adr), target: '_blank', rel: 'noopener', title: 'In Karten öffnen', 'aria-label': 'In Karten öffnen' }, icon('mappin', 19)) : null;
  const edit = h('button', { type: 'button', class: 'km-link', onclick: () => kmStudentEdit(c, s, draw) }, icon('edit', 16), 'Bearbeiten');
  const X = Object.entries(I.x || {});
  body.append(
    ksSec('Kontaktdaten', null, ksRows([ksRow('Telefon', I.tel, { href: tel(I.tel) }), ksRow('Handy', I.mob, { href: tel(I.mob) }), ksRow('E-Mail', I.mail, { href: I.mail ? 'mailto:' + I.mail : null }), ksRow('Eltern', I.eltern)])),
    ksSec('Adresse', null, ksRows([ksRow('Straße', I.str, { right: map }), ksRow('PLZ', I.plz), ksRow('Ort', I.ort)])),
    ksSec('Weitere Angaben', null, ksRows([
      h('button', { type: 'button', class: 'ks-r ks-rb', onclick: editGeb }, h('span', { class: 'ks-l' }, 'Geburtstag'), I.geb ? h('span', { class: 'ks-v' }, kmInfoText('geb', I.geb)) : h('span', { class: 'ks-v ks-nv' }, 'nicht angegeben')),
      ksRow('Geschlecht', I.sex ? SEX_L[I.sex] || I.sex : ''), ksRow('Gruppe', I.grp), ksRow('Bemerkung', I.notiz),
      c.kind === 'gruppe' && s.from ? ksRow('Herkunft', mpFromName(s)) : null].filter(Boolean))),
    ksSec('Zusatzfelder', null, X.length ? ksRows(X.map(([l, v]) => ksRow(l, v))) : h('p', { class: 'ks-line' }, 'Noch keine.')));
  /* Leere Felder ausblenden */
  body.querySelectorAll('.ks-r').forEach((r) => { if (r.querySelector('.ks-nv')) r.remove(); });
  body.querySelectorAll('.ks-sec').forEach((sec) => { const box = sec.querySelector('.ks-box'); if (!box || !box.children.length) sec.remove(); });
  if (!body.querySelector('.ks-sec')) body.append(h('p', { class: 'km-calm' }, 'Noch keine Angaben.'));
}

/* Fehlzeiten */
function ksFz({ C, E, st, draw, body, del }) {
  const fz = E.filter((e) => e.typ === 'fz'), vs = E.filter((e) => e.typ === 'vsp');
  const fachs = [...new Set(fz.concat(vs).map((e) => e.fach || ''))].sort((a, b) => (a ? 1 : 0) - (b ? 1 : 0) || a.localeCompare(b, 'de'));
  const tabs = h('div', { class: 'ks-tabs' }, [['*', 'Summe']].concat(fachs.map((f) => [f, f || 'Allgemein'])).map(([v, l]) => h('button', { type: 'button', class: 'ks-tab' + (st.tab === v ? ' on' : ''), onclick: () => { st.tab = v; draw(); } }, l)));
  const inTab = (e) => st.tab === '*' || (e.fach || '') === st.tab;
  const by = (k) => fz.filter((e) => inTab(e) && (k === 'offen' ? !e.st || e.st === 'offen' : e.st === k)).sort((a, b) => (a.d < b.d ? 1 : -1));
  const count = (L) => { const days = new Set(L.filter((e) => !e.fach).map((e) => e.d)); return { d: days.size, h: L.filter((e) => e.fach && !days.has(e.d)).length }; };
  const line = (L, w) => { const n = count(L); return n.d + ' ' + w + (n.d === 1 ? ' Fehltag' : ' Fehltage') + ' und ' + n.h + (n.h === 1 ? ' Fehlstunde' : ' Fehlstunden'); };
  const stMenu = (el, e) => mpPop(el, [
    [e.st === 'e' ? 'check' : 'clock', 'Entschuldigt', () => { e.st = 'e'; Vault.save(); draw(); }],
    [e.st === 'u' ? 'check' : 'clock', 'Unentschuldigt', () => { e.st = 'u'; Vault.save(); draw(); }],
    ['trash', 'Löschen', () => del(e), true]]);
  const card = (L, tone) => (L.length ? ksCards(L, (e) => kmDate(e.d), (e) => ksKurz(e.fach) + ' | ' + (e.fach ? 'Stunde' : 'gesamter Tag'), stMenu, tone) : null);
  const U = by('u'), Ee = by('e'), O = by('offen'), Vs = vs.filter(inTab).sort((a, b) => (a.d < b.d ? 1 : -1));
  const mins = Vs.reduce((a, e) => { const m = /(\d+)\s*min/i.exec(e.text || ''); return a + (m ? +m[1] : 0); }, 0);
  const viewSeg = h('div', { class: 'ks-seg' }, seg([['list', 'Einträge'], ['cal', 'Kalender']], st.fzv, (v) => { st.fzv = v; draw(); }));
  body.append(viewSeg);
  if (st.fzv === 'cal') { body.append(ksCal(fz.concat(vs), st, draw)); return; }
  body.append(tabs,
    ksSec('Unentschuldigt abwesend', line(U, 'unentschuldigte'), card(U, 'red')),
    ksSec('Entschuldigt abwesend', line(Ee, 'entschuldigte'), card(Ee, 'yellow')),
    O.length ? ksSec('Noch nicht entschieden', line(O, 'offene'), card(O, 'grey')) : null,
    ksSec('Verspätungen', Vs.length + (Vs.length === 1 ? ' Verspätung' : ' Verspätungen') + (mins ? ' und ' + mins + ' Minuten' : ''),
      Vs.length ? ksCards(Vs, (e) => kmDate(e.d), (e) => ksKurz(e.fach) + ' | ' + (e.text || 'verspätet'), (el, e) => mpPop(el, [['trash', 'Löschen', () => del(e), true]]), 'blue') : null));
}
function ksCal(L, st, draw) {
  const base = st.mon || isoToday().slice(0, 7), y = +base.slice(0, 4), m = +base.slice(5, 7) - 1;
  const first = new Date(y, m, 1), off = (first.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
  const mv = (k) => { const d = new Date(y, m + k, 1); st.mon = d.getFullYear() + '-' + pad2(d.getMonth() + 1); draw(); };
  const tone = (iso) => { const D = L.filter((e) => e.d === iso); if (!D.length) return ''; if (D.some((e) => e.typ === 'fz' && e.st === 'u')) return 'red'; if (D.some((e) => e.typ === 'fz' && (!e.st || e.st === 'offen'))) return 'grey'; if (D.some((e) => e.typ === 'fz')) return 'yellow'; return 'blue'; };
  const cells = [];
  for (let i = 0; i < off; i++) cells.push(h('span', { class: 'ks-day empty' }));
  for (let d = 1; d <= n; d++) { const iso = y + '-' + pad2(m + 1) + '-' + pad2(d), t = tone(iso), wd = (off + d - 1) % 7; cells.push(h('span', { class: 'ks-day' + (t ? ' ' + t : '') + (wd > 4 ? ' we' : '') + (iso === isoToday() ? ' today' : '') }, String(d))); }
  const mName = first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  return h('div', { class: 'ks-cal' }, h('div', { class: 'ks-calh' }, kmIco('back', 'Monat davor', () => mv(-1), 'sm'), h('b', mName), kmIco('right', 'Nächster Monat', () => mv(1), 'sm')),
    h('div', { class: 'ks-grid' }, ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => h('span', { class: 'ks-wd' }, d)), cells),
    h('div', { class: 'ks-legend' }, [['red', 'unentschuldigt'], ['yellow', 'entschuldigt'], ['grey', 'noch offen'], ['blue', 'verspätet']].map(([t, l]) => h('span', h('i', { class: t }), l))));
}

/* Hausaufgaben und Materialien */
function ksHa({ C, E, st, draw, body, del }) {
  const typ = st.view, T = KS_HS[typ], L0 = E.filter((e) => e.typ === typ);
  const fachs = [...new Set(C.faecher.map((F) => F.name).concat(L0.map((e) => e.fach || '')).filter((x) => x !== undefined))];
  const named = fachs.filter(Boolean).sort((a, b) => a.localeCompare(b, 'de')); if (L0.some((e) => !e.fach)) named.unshift('');
  const tabs = h('div', { class: 'ks-tabs' }, [['*', 'Summe']].concat(named.map((f) => [f, f || 'Allgemein'])).map(([v, l]) => h('button', { type: 'button', class: 'ks-tab' + (st.tab === v ? ' on' : ''), onclick: () => { st.tab = v; draw(); } }, l)));
  const L = L0.filter((e) => st.tab === '*' || (e.fach || '') === st.tab);
  const by = (k) => L.filter((e) => (e.hs || 'f') === k).sort((a, b) => (a.d < b.d ? 1 : -1));
  const lbl = { f: 'fehlt', u: 'unvollständig', n: T.nl };
  const stMenu = (el, e) => mpPop(el, [
    [(e.hs || 'f') === 'f' ? 'check' : 'clock', 'Fehlt', () => { delete e.hs; Vault.save(); draw(); }],
    [e.hs === 'u' ? 'check' : 'clock', 'Unvollständig', () => { e.hs = 'u'; Vault.save(); draw(); }],
    [e.hs === 'n' ? 'check' : 'clock', T.nl.charAt(0).toUpperCase() + T.nl.slice(1), () => { e.hs = 'n'; Vault.save(); draw(); }],
    ['trash', 'Löschen', () => del(e), true]]);
  const sec = (k, Title, w, tone) => { const X = by(k); return ksSec(Title, 'insgesamt ' + X.length + '× ' + w, X.length ? ksCards(X, (e) => kmDate(e.d), (e) => ksKurz(e.fach) + ' | ' + lbl[k] + (e.text ? ' · ' + e.text : ''), stMenu, tone) : null); };
  body.append(tabs, sec('f', T.F, T.f, 'red'), sec('u', T.U, T.u, 'yellow'), sec('n', T.N, T.n, 'green'),
    h('p', { class: 'ks-hint' }, 'Eingetragen wird im Kursbuch. Eine Karte antippen, um sie als unvollständig oder ' + T.nl + ' zu markieren.'));
}

/* Notizen und Erinnerungen */
function ksNotiz({ c, s, E, draw, body, addNote, del }) {
  const N = E.filter((e) => ['notiz', 'vorfall', 'lob'].includes(e.typ)).sort((a, b) => (a.d < b.d ? 1 : -1));
  const R = Vault.data.rem.filter((r) => r.cid === c.id && r.sid === s.id && !r.done);
  const tone = { notiz: 'blue', vorfall: 'red', lob: 'green' };
  const nMenu = (el, e) => mpPop(el, [['edit', 'Ändern', () => addNote(e)], ['trash', 'Löschen', () => del(e), true]]);
  const newCard = (label, fn) => h('button', { type: 'button', class: 'ks-card ks-new', onclick: fn }, h('span', { class: 'ks-ch' }, icon('plus', 18)), h('span', { class: 'ks-cb' }, label));
  const cards = ksCards(N, (e) => NB_TYP[e.typ] + ' · ' + (e.fach || 'Allgemein') + ' · ' + kmDate(e.d), (e) => e.text, nMenu, (e) => tone[e.typ] + ' ks-wide');
  cards.append(newCard('Neue Notiz', () => addNote()));
  body.append(
    ksSec('Notizen', 'insgesamt ' + N.length + (N.length === 1 ? ' Notiz' : ' Notizen'), cards),
    ksSec('Erinnerungen', 'insgesamt ' + R.length + (R.length === 1 ? ' Erinnerung' : ' Erinnerungen'), h('div', null, R.length ? h('div', { class: 'mp-list km-list ks-rem' }, R.map((r) => kmRemRow(c, r))) : null,
      h('div', { class: 'ks-cards' }, newCard('Neue Erinnerung', () => remDialog(c.id, s.id).then(draw))))));
}

/* Noten mit Verlauf */
/* Noten eines Fachs mit Verlauf und allen Bewertungen */
function ksNotenFach({ c, s, C, st, draw, body }) {
  if (!C.faecher.length) { body.append(h('p', { class: 'km-calm' }, 'Noch kein Fach angelegt.')); return; }
  let F = C.faecher.find((x) => x.id === st.fid) || C.faecher[0]; st.fid = F.id;
  const i = C.faecher.indexOf(F), go = (k) => { const n = C.faecher.length; st.fid = C.faecher[(i + k + n) % n].id; st.kat = '*'; draw(); };
  const P = kmPer(st.per), K = nbKats(F, C), z = nbCalc(C, F, s.id, P), tw = K.reduce((a, k) => a + (k.w || 0), 0) || 1;
  const head = h('div', { class: 'ks-fach' }, kmIco('back', 'Fach davor', () => go(-1), 'sm'),
    h('span', { class: 'ks-fn' }, h('i', { class: 'km-fdot', style: `--fc:${fachColor(F.name)}` }), h('b', F.name)),
    h('span', { class: 'ks-fz ' + gradeTone(z.z) }, 'Ø ' + (fmtG(z.z) || '–')), kmIco('right', 'Nächstes Fach', () => go(1), 'sm'));
  const bar = h('div', { class: 'ks-kbar' }, K.map((k) => h('span', { style: `--kc:${k.farbe};flex:${Math.max(k.w || 0, 8) / tw}` }, h('small', k.name), h('b', 'Ø ' + (fmtG(z[k.id]) || '–')))));
  const per = h('div', { class: 'ks-seg' }, seg([['h1', '1. Halbjahr'], ['h2', '2. Halbjahr'], ['sj', 'Schuljahr']], st.per, (v) => { st.per = v; draw(); }));
  const katSeg = h('div', { class: 'ks-seg' }, seg([['*', 'Alle Kategorien']].concat(K.map((k) => [k.id, k.name])), st.kat, (v) => { st.kat = v; draw(); }));
  const B = C.bew.filter((b) => b.fid === F.id && inP(b.d, P) && (st.kat === '*' || b.kat === st.kat)).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const pts = B.map((b) => { const g = parseGrade(b.n[s.id]); const all = c.students.map((x) => parseGrade(b.n[x.id])).filter(Boolean).map((x) => x.v); return { b, v: g ? g.v : null, avg: all.length ? all.reduce((a, x) => a + x, 0) / all.length : null }; });
  body.append(head, bar, per, katSeg, ksChart(pts, K),
    ksSec('Bewertungen', B.length + (B.length === 1 ? ' Bewertung' : ' Bewertungen'), B.length ? h('div', { class: 'mp-list km-list' }, pts.slice().reverse().map(({ b, v }) => { const k = nbKat(F, b.kat);
      return kmRow(h('span', { class: 'ks-tag', style: `--kc:${k.farbe}` }, k.kurz || 'BEW'), b.t || k.name, 'vom ' + kmDate(b.d), () => kmFach(c, F.id, null, b.id), h('b', { class: 'ks-g ' + gradeTone(v) }, b.n[s.id] || '–')); })) : null));
}
const ksEsc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[m]);
function ksChart(pts, K) {
  const P = pts.filter((p) => p.v != null || p.avg != null);
  if (!P.length) return h('div', { class: 'ks-chart ks-chart0' }, 'Noch keine Noten in diesem Zeitraum.');
  const W = 640, H = 210, l = 34, r = 14, t = 12, b = 28, n = P.length;
  const x = (i) => (n === 1 ? (l + W - r) / 2 : l + (i * (W - l - r)) / (n - 1)), y = (v) => t + ((Math.min(6, Math.max(1, v)) - 1) * (H - t - b)) / 5;
  const path = (key) => { let d = '', pen = false; P.forEach((p, i) => { if (p[key] == null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p[key]).toFixed(1) + ' '; pen = true; }); return d.trim(); };
  let g = '';
  for (let v = 1; v <= 6; v++) g += `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${l - 10}" y="${y(v) + 4}" text-anchor="end" class="ax">${v}</text>`;
  P.forEach((p, i) => { const k = K.find((q) => q.id === p.b.kat); g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="ax">${ksEsc((k && k.kurz) || '')}</text>`; });
  g += `<path d="${path('avg')}" class="avg"/><path d="${path('v')}" class="me"/>`;
  P.forEach((p, i) => { if (p.v != null) g += `<circle cx="${x(i)}" cy="${y(p.v)}" r="4.2" class="pt"><title>${ksEsc(p.b.t || '')} ${kmDate(p.b.d)}: ${String(p.v).replace('.', ',')}</title></circle>`; });
  const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ks-svg', role: 'img', 'aria-label': 'Notenverlauf' }); svg.innerHTML = g;
  return h('div', { class: 'ks-chart' }, svg, h('div', { class: 'ks-legend' }, h('span', h('i', { class: 'me' }), 'Noten'), h('span', h('i', { class: 'avg' }), 'Klassenschnitt')));
}

