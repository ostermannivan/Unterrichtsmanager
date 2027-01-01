/* ===================== Halbjahr abschließen: alle Lücken je Klasse auf einer Seite ===================== */
MP_TOOLS.abschluss = 'Halbjahr abschließen';
/* Lücken eines Fachs: Kinder ohne Note je Kategorie, offene Nachschreiber, Zeugnisnoten */
function abFach(c, C, F, per) {
  const P = kmPer(per), K = nbKats(F, C).filter((k) => k.w > 0), B = C.bew.filter((b) => b.fid === F.id && inP(b.d, P)), Z = ((C.zeug || {})[F.id] || {})[per] || {};
  const keine = c.students.filter((s) => !B.some((b) => b.n[s.id]));
  const kats = K.map((k) => ({ k, L: c.students.filter((s) => !keine.includes(s) && !B.some((b) => b.kat === k.id && b.n[s.id])) })).filter((x) => x.L.length);
  const nach = nachListe(c).filter((x) => x.F === F && inP(x.b.d, P));
  return { F, P, keine, kats, nach, fest: c.students.filter((s) => Z[s.id]).length, n: c.students.length };
}
const abLuecken = (x) => x.keine.length + x.kats.reduce((a, k) => a + k.L.length, 0) + x.nach.length;
/* Welches Halbjahr steht an? Bis drei Wochen nach dem Wechsel noch das alte */
function abPer() { const h1 = kmPer('h1'), t = isoToday(); return t < wkAdd(h1.b, 21) ? 'h1' : 'h2'; }
const abEnde = (per) => wkAdd(kmPer(per).b, -1);
/* Namen mit Lücke: Antippen öffnet das Kind */
function abNamen(c, titel, L, neu) {
  const sh = kmSheet(neu);
  sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), titel, null), h('div', { class: 'km-shb' }, kmGroup(null, L.map((s) => kmRow(kmAva(s, 34), kmShowName(s), null, () => { Store.set('km.sview', 'noten'); kmStudent(c, s); })))));
}
function abView(box) {
  const area = h('div', { class: 'mp-scroll km-scroll ab' }); box.replaceChildren(area);
  if (!Vault.open()) { area.append(vaultGate('Die Mappe')); return; }
  let per = abPer();
  const draw = () => {
    const P = kmPer(per), teile = S.classes.filter((c) => c.students.length).map((c) => {
      const C = Vault.cls(c.id), F = C.faecher.filter((f) => C.bew.some((b) => b.fid === f.id && inP(b.d, P)) || kbPlan(c, f)); if (!F.length) return null;
      const X = F.map((f) => abFach(c, C, f, per)), I = new Set(c.students.map((s) => s.id)), offen = Vault.data.entries.filter((e) => e.cid === c.id && e.typ === 'fz' && I.has(e.sid) && inP(e.d, P) && (!e.st || e.st === 'offen'));
      const zeile = (x) => {
        const teil = (n, text, fn) => h('button', { type: 'button', class: 'ab-chip', onclick: fn }, h('b', String(n)), text);
        const L = [x.keine.length ? teil(x.keine.length, 'ohne Note', () => abNamen(c, x.F.name + ': ohne Note', x.keine, draw)) : null,
          ...x.kats.map((k) => teil(k.L.length, 'ohne ' + k.k.name, () => abNamen(c, x.F.name + ': ohne ' + k.k.name, k.L, draw))),
          x.nach.length ? teil(x.nach.length, x.nach.length === 1 ? 'schreibt nach' : 'schreiben nach', () => { const sh = kmSheet(draw), neu = () => { const L2 = abFach(c, C, x.F, per).nach; sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), 'Nachschreiben ' + c.name, null), h('div', { class: 'km-shb' }, kmGroup(null, L2.map((y) => nachRow(y, neu)), { empty: 'Alle haben nachgeschrieben.' }))); }; neu(); }) : null].filter(Boolean);
        const fertig = x.fest >= x.n;
        return h('div', { class: 'ab-f' }, h('i', { class: 'km-fdot', style: `--fc:${fachColor(x.F.name)}` }), h('div', { class: 'ab-ft' }, h('b', x.F.name), L.length ? h('div', { class: 'ab-chips' }, L) : h('small', 'Keine Lücken')),
          h('button', { type: 'button', class: 'ab-z' + (fertig ? ' fertig' : ''), 'aria-label': 'Zeugnisnoten ' + x.F.name + ' ' + c.name + ': ' + x.fest + ' von ' + x.n + ' festgelegt', onclick: () => kmZeugSheet(c, x.F.id, per, draw) }, fertig ? icon('check', 17) : null, h('span', 'Zeugnisnoten'), h('b', x.fest + ' von ' + x.n)));
      };
      const ok = !offen.length && X.every((x) => !abLuecken(x) && x.fest >= x.n);
      return h('section', { class: 'km-sec' }, h('div', { class: 'km-sech' }, h('h3', mpClassLabel(c), ok ? h('span', { class: 'ab-ok' }, icon('check', 14)) : null), kmIco('print', 'Notenliste ' + c.name + ' drucken', () => kmPrintZeugnis(c, P, true), 'sm')),
        h('div', { class: 'mp-list km-list' }, X.map(zeile), offen.length ? h('button', { type: 'button', class: 'ab-f ab-fz', onclick: () => abFehl(c, P, draw) }, icon('clock', 18), h('b', offen.length + (offen.length === 1 ? ' Fehltag' : ' Fehltage') + ' noch nicht entschuldigt oder unentschuldigt'), h('span', { class: 'km-chev' }, icon('right', 16))) : null));
    }).filter(Boolean);
    const y = area.scrollTop;
    area.replaceChildren(h('div', { class: 'ab-kopf' }, seg([['h1', '1. Halbjahr'], ['h2', '2. Halbjahr']], per, (v) => { per = v; draw(); }), h('span', 'bis ' + fmtLong(abEnde(per)))), ...(teile.length ? teile : [h('p', { class: 'km-calm' }, 'Im ' + P.label + ' gibt es noch keine Noten.')]));
    area.scrollTop = y;
  };
  draw();
}
/* Steht das Fach für diese Klasse im Stundenplan? */
function kbPlan(c, F) { return Object.values(S.plan.cells).some((x) => x && fold(x.klasse || '') === fold(c.name) && fold(x.fach || '') === fold(F.name)); }
/* Offene Fehltage nacheinander entscheiden */
function abFehl(c, P, neu) {
  const sh = kmSheet(neu), I = new Set(c.students.map((s) => s.id));
  const draw = () => {
    const L = Vault.data.entries.filter((e) => e.cid === c.id && e.typ === 'fz' && I.has(e.sid) && inP(e.d, P) && (!e.st || e.st === 'offen')).sort((a, b) => (a.d < b.d ? -1 : 1));
    const set = (e, v) => { e.st = v; Vault.save(); draw(); };
    sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), 'Offene Fehltage ' + c.name, null), h('div', { class: 'km-shb' }, kmGroup(null, L.map((e) => { const s = c.students.find((x) => x.id === e.sid); return h('div', { class: 'ab-f ab-e' }, kmAva(s, 34), h('div', { class: 'ab-ft' }, h('b', kmShowName(s)), h('small', wkLong(e.d))), h('button', { type: 'button', class: 'btn small', onclick: () => set(e, 'e') }, 'Entschuldigt'), h('button', { type: 'button', class: 'btn small', onclick: () => set(e, 'u') }, 'Unentschuldigt')); }), { empty: 'Alle entschieden.' })));
  };
  draw();
}
/* Hinweis in der Übersicht: vier Wochen vor dem Ende des Halbjahrs, bis alles fertig ist */
function abHinweis(c) {
  if (!Vault.open()) return null; const per = abPer(), e = abEnde(per), t = isoToday(), n = dayDiff(e); if (n > 28 || t > wkAdd(e, 21)) return null;
  const C = Vault.cls(c.id), X = C.faecher.filter((f) => C.bew.some((b) => b.fid === f.id && inP(b.d, kmPer(per)))).map((f) => abFach(c, C, f, per)); if (!X.length) return null;
  const l = X.reduce((a, x) => a + abLuecken(x), 0), z = X.reduce((a, x) => a + x.n - x.fest, 0); if (!l && !z) return null;
  return kmGroup(null, [kmRow('grade', kmPer(per).label + ' abschließen', [n >= 0 ? 'endet ' + (n ? 'in ' + n + (n === 1 ? ' Tag' : ' Tagen') : 'heute') : 'beendet', l ? l + (l === 1 ? ' Lücke' : ' Lücken') : '', z ? z + (z === 1 ? ' Zeugnisnote offen' : ' Zeugnisnoten offen') : ''].filter(Boolean).join(' · '), () => Mappe.open('abschluss'))]);
}
