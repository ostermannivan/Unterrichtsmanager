/* ===================== Neues Schuljahr: aus 8b wird 9b, das alte Jahr wandert ins Archiv ===================== */
const njStufe = (n) => { const m = /^(\d+)(.*)$/.exec(n.trim()); return m ? +m[1] + 1 + m[2] : ''; };
/* Gibt es im laufenden Schuljahr schon Einträge, endet dieses; sonst hat es gerade erst begonnen und das davor wandert ins Archiv */
function njJahre() {
  const a = nbPeriod('sj').a, da = Vault.data.entries.some((e) => e.d >= a) || Object.values(Vault.data.classes || {}).some((C) => (C.bew || []).some((b) => b.d >= a)), y = +a.slice(0, 4) - (da ? 0 : 1), f = (x) => x + '/' + String(x + 1).slice(2);
  return { alt: f(y), neu: f(y + 1) };
}
function neuesSchuljahr() {
  if (!Vault.open()) { Mappe.open('noten'); return; }
  const kl = S.classes.filter((c) => c.kind !== 'gruppe'); if (!kl.length) { toast('Es gibt noch keine Klassen.'); return; }
  const J = njJahre(), sh = kmSheet(() => {}), o = { faecher: true, sitz: true, plan: false };
  const W = kl.map((c) => { const n = parseInt(c.name, 10), neu = njStufe(c.name); return { c, art: !neu ? 'bleibt' : n >= 10 ? 'archiv' : 'weiter', neu: neu || c.name }; });
  const zeile = (w, i) => {
    const inp = h('input', { class: 'inp nj-in', id: 'nj' + i, value: w.neu, 'aria-label': 'Neuer Name für ' + w.c.name, oninput: () => { w.neu = inp.value.trim(); } });
    const sel = h('select', { class: 'inp', 'aria-label': 'Was geschieht mit ' + w.c.name }, [['weiter', 'geht weiter als'], ['archiv', 'nur ins Archiv'], ['bleibt', 'bleibt so']].map(([v, l]) => h('option', { value: v }, l)));
    const zeig = () => { inp.style.visibility = w.art === 'weiter' ? '' : 'hidden'; }; sel.value = w.art; sel.onchange = () => { w.art = sel.value; zeig(); }; zeig();
    return h('div', { class: 'nj-r' }, h('span', { class: 'mp-folder', style: `--c:${classColor(w.c)}` }), h('b', w.c.name), sel, inp);
  };
  const los = async () => {
    const X = W.filter((w) => w.art !== 'bleibt'), weiter = X.filter((w) => w.art === 'weiter'); if (!X.length) { sh.close(); return; }
    const namen = weiter.map((w) => fold(w.neu)).concat(W.filter((w) => w.art === 'bleibt').map((w) => fold(w.c.name)), S.classes.filter((c) => c.kind === 'gruppe').map((c) => fold(c.name)));
    if (weiter.some((w) => !w.neu)) return Dialog.alert('Trage für jede Klasse, die weitergeht, den neuen Namen ein.', 'Name fehlt');
    const dop = weiter.find((w) => namen.filter((n) => n === fold(w.neu)).length > 1); if (dop) return Dialog.alert('Zwei Klassen würden ' + dop.neu + ' heißen.', 'Name doppelt');
    if (!(await Dialog.confirm(X.map((w) => w.c.name).join(', ') + ' mit allen Noten ins Archiv legen' + (weiter.length ? ' und ' + weiter.map((w) => w.neu).join(', ') + ' mit leeren Noten beginnen?' : '?'), 'Schuljahr ' + J.neu + ' beginnen'))) return;
    const zurueck = njStand(); njStart(X, o, J); sh.close(); Mappe.open('uebersicht');
    toastUndo('Schuljahr ' + J.neu + ' hat begonnen', zurueck, 20000);
  };
  sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), 'Schuljahr ' + J.neu, kmIco('check', 'Neues Schuljahr beginnen', los, 'primary')), h('div', { class: 'km-shb ios-page' },
    h('section', { class: 'ios-sec' }, h('div', { class: 'ios-gh' }, 'Klassen'), h('div', { class: 'ios-group' }, W.map(zeile))),
    iosSec('Mitnehmen', [iosRow(toggle('Fächer und Gewichtung', o.faecher, (v) => { o.faecher = v; }, 'njF')), iosRow(toggle('Sitzplan', o.sitz, (v) => { o.sitz = v; }, 'njS')), iosRow(toggle('Stundenplan', o.plan, (v) => { o.plan = v; }, 'njP'))], 'Namen, Geburtstage und Adressen kommen immer mit. Noten, Fehlzeiten und Notizen bleiben im Archiv ' + J.alt + '.')));
}
/* Stand vor dem Wechsel, damit sich alles auf einmal zurücknehmen lässt */
function njStand() {
  const k = (x) => JSON.parse(JSON.stringify(x)), a = { c: k(S.classes), n: k(S.notes), p: k(S.plan), v: k(Vault.data), ar: k(KA.all()), cur: S.currentClass };
  return () => {
    S.classes = a.c; S.notes = a.n; S.plan = a.p; save('classes'); save('notes'); save('plan'); KA.set(a.ar);
    if (Vault.open()) { Object.keys(Vault.data).forEach((x) => delete Vault.data[x]); Object.assign(Vault.data, a.v); Vault.save(); }
    setClass(a.cur); bus.emit('classes'); bus.emit('plan'); Mappe.draw();
  };
}
function njStart(X, o, J) {
  const neu = [], ids = {}, V = Vault.data, k = (x) => JSON.parse(JSON.stringify(x)); V.sinfo = V.sinfo || {}; V.mappe = V.mappe || {};
  X.forEach((w) => {
    const c = w.c; if (w.art !== 'weiter') return;
    const n = Object.assign(k(c), { id: uid(), name: w.neu, farbe: classColor(c) }); delete n.dienste;
    n.students = c.students.map((s) => { const t = Object.assign(k(s), { id: uid() }); ids[c.id + '|' + s.id] = [n.id, t.id]; if (V.sinfo[s.id]) V.sinfo[t.id] = k(V.sinfo[s.id]); return t; });
    const um = (x) => { const r = {}; Object.entries(x || {}).forEach(([sid, v]) => { const t = ids[c.id + '|' + sid]; if (t) r[t[1]] = k(v); }); return r; }, m = V.mappe[c.id];
    if (m) V.mappe[n.id] = { st: um(m.st), sitz: o.sitz && m.sitz ? Object.assign(k(m.sitz), { pos: um(m.sitz.pos) }) : { pos: {} } };
    if (V.mappe[n.id] && V.mappe[n.id].sitz.rules) V.mappe[n.id].sitz.rules = V.mappe[n.id].sitz.rules.map((r) => Object.assign(r, { a: (ids[c.id + '|' + r.a] || [])[1], b: r.b ? (ids[c.id + '|' + r.b] || [])[1] : r.b })).filter((r) => r.a);
    const C = Vault.cls(c.id), D = Vault.cls(n.id); if (o.faecher) { nbAlleKats(C); D.faecher = k(C.faecher).map((F) => Object.assign(F, { id: uid() })); }
    neu.push([c, n]);
  });
  /* Gruppen zeigen auf die neuen Klassen */
  S.classes.forEach((g) => { if (g.kind === 'gruppe') g.students.forEach((s) => { const t = s.from && ids[s.from[0] + '|' + s.from[1]]; if (t) s.from = t; }); });
  const name = {}; X.forEach((w) => { name[fold(w.c.name)] = w.art === 'weiter' ? w.neu : null; });
  Object.keys(S.plan.cells).forEach((key) => { const x = S.plan.cells[key], a = x && fold(x.klasse || ''); if (!o.plan) delete S.plan.cells[key]; else if (a in name) { if (name[a]) x.klasse = name[a]; else delete S.plan.cells[key]; } });
  const A = KA.all(); X.forEach((w) => { A.unshift({ c: w.c, notes: S.notes[w.c.id] || null, at: Date.now(), sj: J.alt }); delete S.notes[w.c.id]; });
  const weg = new Set(X.map((w) => w.c)); S.classes = S.classes.flatMap((c) => { const t = neu.find((x) => x[0] === c); return t ? [t[1]] : weg.has(c) ? [] : [c]; });
  clsSort(); save('classes'); save('notes'); save('plan'); KA.set(A); Vault.save(); setClass(S.classes[0] ? S.classes[0].id : null); bus.emit('classes'); bus.emit('plan');
}
const nbAlleKats = (C) => C.faecher.forEach((F) => nbKats(F, C));
