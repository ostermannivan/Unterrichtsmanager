/* ===================== v33: Kursbuch wie in der Klassenmappe, Kopfleiste tiefer, Leiste unten ===================== */

/* Als App auf dem iPad: Kopfleiste ein Stück unter die Statusleiste rücken */
(function () {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const pwa = window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if ((ios && pwa) || /[?&]iospwa\b/.test(location.search)) document.documentElement.classList.add('ios-pwa');
})();

/* Bearbeiten endet, sobald du das Kursbuch verlässt */
Mappe.open = ((orig) => function (id) { if (id !== 'kursbuch') this.kbEdit = false; return orig.apply(this, arguments); })(Mappe.open);

/* ---------- Kursbuch: erst die Übersicht, Eintragen über das Werkzeug oben rechts ---------- */
const KB_EMPTY = 'Noch keine.';
function kmKursbuch(body, c) {
  const ui = Object.assign({ mode: 'fz', fach: {} }, Store.get('km.kb', {}));
  if (Store.get('kb.view', null)) { ui.mode = 'hj'; Store.set('kb.view', null); }
  if (!KM_KB.some(([v]) => v === ui.mode)) ui.mode = 'fz';
  if (!ui.fach || typeof ui.fach !== 'object') ui.fach = {};
  const saveUi = () => Store.set('km.kb', ui);
  const redo = () => { saveUi(); Mappe.drawMain(); };
  const keep = () => { // neu zeichnen, ohne dass die Liste nach oben springt
    const sc = document.querySelector('.kb-body .km-scroll'), y = sc ? sc.scrollTop : 0;
    redo();
    const n = document.querySelector('.kb-body .km-scroll'); if (n) n.scrollTop = y;
  };
  const mode = ui.mode;
  const pick = kmBottom(kmPick('Was zeigen?', KM_KB, mode, (v) => { ui.mode = v; redo(); }));
  body.classList.add('kb-body');
  if (mode === 'hj') { Mappe.kbEdit = false; mpStriche(body, c); body.append(pick); saveUi(); return; }

  const C = Vault.cls(c.id);
  let date = Mappe.kbDate || isoToday(); if (date < nbPeriod('sj').a) date = isoToday();
  const setDate = (d) => { Mappe.kbDate = d; redo(); }, isToday = date === isoToday();
  const dLong = new Date(date + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const dIn = h('input', { class: 'km-dhidden', type: 'date', value: date, 'aria-label': 'Datum wählen', onchange: (e) => setDate(e.target.value || isoToday()) });
  const les = kbLessons(c, date);
  const lesF = les.map((x) => C.faecher.find((F) => fold(F.name) === fold(x.cell.fach || ''))).filter(Boolean);
  const needF = ['m', 'ha', 'mat'].includes(mode);
  const edit = !!Mappe.kbEdit && mode !== 'lp';

  /* Fach: an diesem Tag gewählt, sonst das Fach laut Stundenplan, sonst das zuletzt gewählte */
  let F = null;
  if (needF) {
    const pf = ui.fach[c.id] && typeof ui.fach[c.id] === 'object' ? ui.fach[c.id] : { id: ui.fach[c.id] };
    F = (pf.d === date && C.faecher.find((x) => x.id === pf.id)) || lesF[0] || C.faecher.find((x) => x.id === pf.id) || C.faecher[0] || null;
  }
  const chooseF = (G) => { ui.fach[c.id] = { id: G.id, d: date }; redo(); };
  const addFach = async () => { const G = await kmAddFach(c); if (G) chooseF(G); };

  const o = KM_SOPT(), list = kmSorted(c, o);
  const nameOf = (sid) => { const s = c.students.find((x) => x.id === sid); return s ? kmShowName(s, o) : '?'; };
  const studOf = (sid) => c.students.find((x) => x.id === sid);
  const ava = (sid) => { const s = studOf(sid); return s ? kmAva(s, 34) : avatar('?', 34); };
  const byName = (a, b) => nameOf(a.sid).localeCompare(nameOf(b.sid), 'de');
  const E = Vault.data.entries.filter((e) => e.cid === c.id && e.d === date);
  const P = nbPeriod('hj');
  const T = KS_HS[mode] || KS_HS.ha;

  /* Kopf: links Drucken (und Summe bei Fehlzeiten), rechts das Werkzeug */
  const dayE = E.filter((e) => ['ha', 'mat', 'vsp', 'fz'].includes(e.typ));
  Mappe.hl.append(kmIco('print', 'Tag drucken', () => printSheet([h('div', { class: 'el-print' }, h('h1', 'Kursbuch ' + c.name + ' · ' + dLong), h('table', h('thead', h('tr', h('th', 'Art'), h('th', 'Name'), h('th', 'Fach'), h('th', 'Notiz'))), h('tbody', dayE.map((e) => h('tr', h('td', NB_TYP[e.typ]), h('td', nameOf(e.sid)), h('td', e.fach || ''), h('td', [e.text, e.bem, e.typ === 'fz' ? { e: 'entschuldigt', u: 'unentschuldigt' }[e.st] || 'offen' : '', e.hs ? { u: 'unvollständig', n: 'nachgeholt' }[e.hs] : ''].filter(Boolean).join(' · ')))))))], false)));
  if (mode === 'fz') Mappe.hl.append(kmIco('sigma', 'Abwesenheiten zusammengezählt', () => kmFzSum(c)));
  if (mode === 'ha' || mode === 'mat') Mappe.hl.append(kmIco('sigma', 'Einträge zusammengezählt', () => kmHaSum(c, mode)));
  if (mode === 'lp') Mappe.hr.append(kmIco('week', 'Wochenansicht', () => { WK.off = wkOffsetOf(date); Mappe.open('heute'); }));
  else Mappe.hr.append(kmIco(edit ? 'check' : 'edit', edit ? 'Fertig' : 'Eintragen', () => { Mappe.kbEdit = !edit; keep(); }, edit ? 'primary kb-tool' : 'kb-tool'));

  /* Fächer als Reiter, wie in der Klassenmappe */
  let fline;
  if (needF && C.faecher.length) {
    fline = h('div', { class: 'kb-ftabs', role: 'tablist' }, C.faecher.map((G) => h('button', { type: 'button', role: 'tab', class: 'kb-ftab' + (F === G ? ' on' : '') + (lesF.includes(G) ? ' les' : ''), 'aria-selected': String(F === G), onclick: () => chooseF(G) }, G.name)),
      edit ? h('button', { type: 'button', class: 'kb-ftab kb-fadd', 'aria-label': 'Fach anlegen', title: 'Fach anlegen', onclick: addFach }, icon('plus', 14)) : null);
  } else if (needF) {
    fline = h('div', { class: 'km-fline' }, h('button', { type: 'button', class: 'kb-fnew', onclick: addFach }, icon('plus', 14), 'Fach anlegen'));
  } else {
    fline = h('div', { class: 'km-fline' }, '[' + (les.length && mode === 'lp' ? les.map((x) => (x.cell.fach || 'Unterricht') + ' ' + x.p.label + '. Std').join(' · ') : 'Allgemein') + ']');
  }

  /* ---- Übersicht ---- */
  const entryMenu = (e, anchor) => {
    let items;
    if (e.typ === 'fz') items = [[e.st === 'e' ? 'check' : 'clock', 'Entschuldigt', () => { e.st = 'e'; Vault.save(); keep(); }], [e.st === 'u' ? 'check' : 'clock', 'Unentschuldigt', () => { e.st = 'u'; Vault.save(); keep(); }]];
    else if (e.typ === 'vsp') items = [['timer', 'Uhrzeit ändern', async () => { const v = await Dialog.prompt('Angekommen um', e.text || '', { placeholder: 'z. B. 8:12' }); if (v != null) { e.text = v.trim(); Vault.save(); keep(); } }]];
    else items = [[!e.hs ? 'check' : 'clock', 'Fehlt', () => { delete e.hs; Vault.save(); keep(); }], [e.hs === 'u' ? 'check' : 'clock', 'Unvollständig', () => { e.hs = 'u'; Vault.save(); keep(); }], [e.hs === 'n' ? 'check' : 'clock', T.nl.charAt(0).toUpperCase() + T.nl.slice(1), () => { e.hs = 'n'; Vault.save(); keep(); }]];
    items.push(['edit', 'Bemerkung', () => kbBem(e, keep)]);
    items.push(['trash', 'Eintrag löschen', () => kbDel(e, c, keep), true]);
    mpPop(anchor, items);
  };
  const erow = (e, sub) => kmSwEntry(kmRow(ava(e.sid), nameOf(e.sid), [sub, e.bem].filter(Boolean).join(' · '), (ev) => entryMenu(e, ev.currentTarget)), e, keep);
  const halbjahr = (e) => { const n = Vault.data.entries.filter((x) => x.cid === c.id && x.sid === e.sid && x.typ === e.typ && inP(x.d, P)).length; return n + '× im Halbjahr'; };

  let secs = [];
  if (mode === 'lp') {
    const slots = S.plan.periods.map((p, i) => lpSlot(date, i)).filter((s) => !lpIsCont(date, s.i) && fold(s.k) === fold(c.name) && (!wkFrei(date) || lpHasContent(s.e)));
    const rows = slots.map((s) => kmRow(h('span', { class: 'lp-dot', style: `--fc:${fachColor(s.f) || 'var(--mp-dot)'}` }), (s.f || 'Unterricht') + ', ' + s.p.label + (lpIsDbl(s) ? '. und ' + S.plan.periods[s.i + 1].label + '. Stunde' : '. Stunde') + (s.e && s.e.x ? ' · Entfall' : ''),
      s.e && s.e.t ? s.e.t : 'Noch nicht eingetragen, was ihr gemacht habt', () => lpEdit(s, () => Mappe.drawMain()), s.e && s.e.a && s.e.a.length ? h('span', { class: 'wk-ba' }, icon('clip', 14), String(s.e.a.length)) : null, 'lp-kbrow'));
    const frei = wkFrei(date);
    secs = [kmGroup('Planungen', rows, { empty: frei ? frei + ': kein Unterricht.' : 'Kein Unterricht an diesem Tag.' })];
  } else if (!edit && mode === 'fz') {
    const fz = (st) => E.filter((e) => e.typ === 'fz' && (e.st || 'offen') === st).sort(byName), offen = fz('offen');
    secs = [kmGroup('Verspätet', E.filter((e) => e.typ === 'vsp').sort(byName).map((e) => erow(e, e.text ? 'angekommen ' + e.text + ' Uhr' + kbLate(e.text, les) : 'verspätet')), { empty: KB_EMPTY }),
      offen.length ? kmGroup('Fehlt, noch nicht entschuldigt', offen.map((e) => erow(e, 'noch offen'))) : null,
      kmGroup('Entschuldigt', fz('e').map((e) => erow(e, 'entschuldigt')), { empty: KB_EMPTY }),
      kmGroup('Unentschuldigt', fz('u').map((e) => erow(e, 'unentschuldigt')), { empty: KB_EMPTY })];
  } else if (!edit && (mode === 'ha' || mode === 'mat')) {
    const es = E.filter((e) => e.typ === mode && (!F || (e.fach || '') === F.name)).sort(byName);
    const by = (k) => es.filter((e) => (e.hs || 'f') === k);
    secs = [kmGroup('Fehlt', by('f').map((e) => erow(e, halbjahr(e))), { empty: KB_EMPTY }),
      kmGroup('Unvollständig', by('u').map((e) => erow(e, halbjahr(e))), { empty: KB_EMPTY }),
      kmGroup(T.nl.charAt(0).toUpperCase() + T.nl.slice(1), by('n').map((e) => erow(e, halbjahr(e))), { empty: KB_EMPTY })];
  } else if (!edit && mode === 'm') {
    const rows = [];
    C.bew.filter((b) => b.d === date && b.quick && (!F || b.fid === F.id)).forEach((b) => Object.entries(b.n).forEach(([sid, g]) => rows.push({ sid, g, b })));
    rows.sort(byName);
    secs = [kmGroup('Mitarbeit', rows.map((x) => kmSwOral(kmRow(ava(x.sid), nameOf(x.sid), nbKat(F || C.faecher.find((G) => G.id === x.b.fid), x.b.kat).name, null, h('b', { class: 'km-grade ' + gradeTone((parseGrade(x.g) || {}).v) }, x.g)), C, Object.assign({ f: F ? F.name : '' }, x), keep)), { empty: KB_EMPTY })];
  } else if (edit) {
    secs = [kbEditList(c, C, F, mode, date, isToday, list, o, keep, addFach)];
  }

  body.append(h('div', { class: 'mp-scroll km-scroll' + (edit ? ' kb-editing' : '') },
    h('div', { class: 'kb-nav' },
      h('button', { type: 'button', class: 'kb-navb', 'aria-label': 'Schultag davor', onclick: () => setDate(kbShift(date, -1)) }, icon('back', 22)),
      h('button', { type: 'button', class: 'kb-navb' + (isToday ? ' on' : ''), onclick: () => setDate(isoToday()) }, 'Heute'),
      h('button', { type: 'button', class: 'kb-navb', 'aria-label': 'Nächster Schultag', onclick: () => setDate(kbShift(date, 1)) }, icon('right', 22))),
    h('label', { class: 'km-dline' }, h('b', dLong + (isToday ? ' | Heute' : '')), dIn),
    fline,
    mode === 'ha' && F ? kbHaBar(C, F, date, keep) : null,
    secs.filter(Boolean),
    null), pick);
  saveUi();
  /* Beim Eintragen: Rückgängig und Wiederholen */
  if (Mappe.kbEdit && Vault.open() && Mappe.hr) { Undo.enter('kb:' + c.id, () => Mappe.drawMain()); Mappe.hr.prepend(...Undo.buttons(true)); }
}

function kbBem(e, after) {
  Dialog.prompt('Bemerkung', e.bem || '', { placeholder: 'z. B. Arzttermin' }).then((v) => { if (v == null) return; const t = v.trim(); if (t) e.bem = t; else delete e.bem; Vault.save(); after(); });
}
function kbDel(e, c, after) {
  const T = trEntry(e, c); Vault.data.entries = Vault.data.entries.filter((x) => x !== e); Vault.save(); after();
  toastUndo('Eintrag gelöscht', () => { trTake(T); Vault.data.entries.push(e); Vault.save(); after(); });
}

/* ---- Eintragen: die Klasse als Liste, rechts die passenden Knöpfe ---- */
function kbEditList(c, C, F, mode, date, isToday, list, o, keep, addFach) {
  const needF = ['m', 'ha', 'mat'].includes(mode);
  if (needF && !F) return h('div', { class: 'km-sec' }, h('p', { class: 'km-calm' }, 'Lege zuerst ein Fach an.'), h('button', { type: 'button', class: 'btn primary', onclick: addFach }, icon('plus', 18), 'Fach anlegen'));
  if (!list.length) return h('p', { class: 'km-calm' }, 'Noch keine Namen in dieser Klasse.');
  const P = nbPeriod('hj'), T = KS_HS[mode] || KS_HS.ha;
  const all = () => Vault.data.entries;
  const day = (s, typ) => all().filter((e) => e.cid === c.id && e.sid === s.id && e.typ === typ && e.d === date && (!needF || typ === 'fz' || typ === 'vsp' || (e.fach || '') === F.name));
  const drop = (arr) => { if (arr.length) Vault.data.entries = all().filter((e) => !arr.includes(e)); };
  const push = (o2) => { const e = Object.assign({ id: uid(), cid: c.id, d: date }, o2); all().push(e); return e; };
  const now = () => { const d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };

  /* Fehlzeiten */
  const FZ = { da: ['anwesend', 'da'], vsp: ['verspätet', 'vsp'], offen: ['fehlt', 'off'], e: ['entschuldigt', 'e'], u: ['unentschuldigt', 'u'] };
  const fzSet = (s, st) => {
    const f = day(s, 'fz'), v = day(s, 'vsp'), bem = (f[0] || v[0] || {}).bem;
    if (st === 'da') { drop(f.concat(v)); }
    else if (st === 'vsp') { drop(f); if (!v.length) { const e = push({ sid: s.id, typ: 'vsp', text: isToday ? now() : '' }); if (bem) e.bem = bem; setTimeout(() => Briefe.after(c, s, 'vsp', ''), 80); } }
    else { drop(v); if (f.length) { f[0].st = st; drop(f.slice(1)); } else { const e = push({ sid: s.id, typ: 'fz', fach: '', text: '', st }); if (bem) e.bem = bem; } }
    Vault.save(); keep();
  };
  const fzCtl = (s) => {
    const f = day(s, 'fz')[0], v = day(s, 'vsp')[0], st = f ? (f.st || 'offen') : v ? 'vsp' : 'da';
    const lbl = st === 'vsp' && v.text ? 'ab ' + v.text : FZ[st][0];
    const btn = h('button', { type: 'button', class: 'kb-st kb-st-' + FZ[st][1], 'aria-label': 'Anwesenheit von ' + s.name + ': ' + FZ[st][0] }, icon('clock', 20), h('small', lbl));
    btn.addEventListener('click', () => mpPop(btn, [['da', 'Anwesend'], ['vsp', 'Verspätet'], ['e', 'Fehlt, entschuldigt'], ['u', 'Fehlt, unentschuldigt']].map(([k, l]) => [k === st ? 'check' : 'clock', l, () => fzSet(s, k)])
      .concat(f || v ? [['edit', 'Bemerkung', () => kbBem(f || v, keep)]] : [])));
    return { ctl: btn, sub: (f || v || {}).bem || 'keine Bemerkung' };
  };

  /* Hausaufgaben und Arbeitsmaterial */
  const hsSet = (s, k) => {
    const cur = day(s, mode), e = cur[0], was = e ? e.hs || 'f' : null;
    if (was === k) drop(cur);
    else if (e) { if (k === 'f') delete e.hs; else e.hs = k; drop(cur.slice(1)); }
    else { push({ sid: s.id, typ: mode, fach: F.name, text: '', hs: k === 'f' ? undefined : k }); if (k === 'f') setTimeout(() => Briefe.after(c, s, mode, F.name), 80); }
    Vault.save(); keep();
  };
  const hsCtl = (s) => {
    const e = day(s, mode)[0], st = e ? e.hs || 'f' : null;
    const n = all().filter((x) => x.cid === c.id && x.sid === s.id && x.typ === mode && inP(x.d, P) && (x.fach || '') === F.name).length;
    const b = (k, ic, l) => h('button', { type: 'button', class: 'kb-hs kb-hs-' + k + (st === k ? ' on' : ''), 'aria-pressed': String(st === k), 'aria-label': l + ': ' + s.name, onclick: () => hsSet(s, k) }, icon(ic, 18), h('small', l));
    return { ctl: h('div', { class: 'kb-tri' }, b('f', 'x', 'Fehlt'), b('u', 'minus', 'Unvollständig'), b('n', 'check', T.nl.charAt(0).toUpperCase() + T.nl.slice(1))),
      sub: [e && e.bem, n ? n + '× im Halbjahr in ' + F.name : 'noch nichts vermerkt'].filter(Boolean).join(' · ') };
  };

  /* Mitarbeit: mündliche Note für diesen Tag */
  const qKat = mode === 'm' ? nbOralKat(F, C) : null;
  const mBew = () => C.bew.find((b) => b.fid === F.id && b.kat === qKat && b.d === date && b.quick && (b.g || 1) === 1);
  const mSet = async (s) => {
    let b = mBew(); const g = await gradePicker(nbKat(F, qKat).name + ' für ' + s.name, b ? b.n[s.id] : ''); if (g == null) return;
    if (!b) { if (!g) return; b = { id: uid(), fid: F.id, kat: qKat, d: date, t: nbKat(F, qKat).name, g: 1, n: {}, quick: 1 }; C.bew.push(b); }
    if (g) b.n[s.id] = g; else delete b.n[s.id];
    if (!Object.keys(b.n).length) C.bew = C.bew.filter((x) => x !== b);
    Vault.save(); keep();
  };
  const mCtl = (s) => {
    const b = mBew(), g = b && b.n[s.id], z = nbCalc(C, F, s.id, P), k = nbKat(F, qKat);
    return { ctl: h('button', { type: 'button', class: 'km-grade kb-mg ' + (g ? gradeTone((parseGrade(g) || {}).v) : 'none'), 'aria-label': k.name + ' für ' + s.name, onclick: () => mSet(s) }, g || '+'),
      sub: z && z[qKat] != null ? k.name + ' Ø ' + fmtG(z[qKat]) + ' im Halbjahr' : 'noch keine ' + k.name + '-Note' };
  };

  const ctlOf = mode === 'fz' ? fzCtl : mode === 'm' ? mCtl : hsCtl;
  const groups = [], seen = {};
  list.forEach((s, i) => { const L = kmShowName(s, o).charAt(0).toUpperCase(); if (!seen[L]) { seen[L] = { L, rows: [] }; groups.push(seen[L]); } seen[L].rows.push([s, i]); });
  return h('div', { class: 'kb-elist' }, groups.map((g) => h('section', { class: 'km-letter' }, h('div', { class: 'km-lh' }, g.L), g.rows.map(([s, i]) => {
    const x = ctlOf(s);
    return h('div', { class: 'km-srow kb-erow' }, h('div', { class: 'km-sname' }, kmAva(s, 40), h('span', { class: 'km-rt' }, h('b', (o.num ? (i + 1) + '. ' : '') + kmShowName(s, o)), h('small', x.sub))), x.ctl);
  }))));
}

