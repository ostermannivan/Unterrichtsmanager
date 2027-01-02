/* ===================== Nachschreiben und Thema verschieben ===================== */

/* Klassenarbeit, Test oder Klausur: alles Schriftliche, nicht die mündlichen Spalten */
function nachArbeit(F, b) { const k = nbKat(F, b.kat).name; return !b.quick && (b.kat === 's' || /schriftlich|klassenarbeit|klausur|\btest|lernkontroll/i.test(k) || /klassenarbeit|^arbeit|klausur|\btest|lernkontroll|^KA\b/i.test(b.t || '')); }
const nachFehlte = (c, F, b, sid) => Vault.data.entries.some((e) => e.cid === c.id && e.sid === sid && e.typ === 'fz' && e.d === b.d && (!e.fach || fold(e.fach) === fold(F.name)));
/* Schreibt dieses Kind nach? Ja, wenn es gefehlt hat oder von Hand vorgemerkt ist, bis eine Note eingetragen ist */
function nachOffen(c, F, b, s) {
  const x = b.nach && b.nach[s.id]; if (b.n[s.id] || (x && x.x) || b.d > isoToday()) return null;
  return x || (nachArbeit(F, b) && nachFehlte(c, F, b, s.id)) ? { c, F, b, s, d: (x && x.d) || '' } : null;
}
function nachListe(c) {
  if (!Vault.open()) return []; const C = Vault.cls(c.id), a = nbPeriod('sj').a;
  return C.bew.filter((b) => b.d >= a && b.d <= isoToday()).sort((x, y) => (x.d < y.d ? -1 : 1)).flatMap((b) => { const F = C.faecher.find((f) => f.id === b.fid); return F ? c.students.map((s) => nachOffen(c, F, b, s)).filter(Boolean) : []; });
}
/* Hinweis beim Eintragen der Noten */
function nachText(c, F, b, s) { const x = nachOffen(c, F, b, s); return x ? h('small', { class: 'nach-t' }, x.d ? 'schreibt nach: ' + relDay(x.d) : 'schreibt nach') : null; }
function nachSet(b, sid, v) { b.nach = b.nach || {}; if (v) b.nach[sid] = Object.assign({}, b.nach[sid], v); else delete b.nach[sid]; Vault.save(); }
async function nachTermin(x, neu) {
  const d = h('input', { class: 'inp', type: 'date', id: 'nachD', value: x.d || '', min: isoToday(), 'data-focus': '' });
  const r = await Dialog.open({ title: 'Nachschreibtermin für ' + natName(x.s.name), body: [d], buttons: [x.d ? { label: 'Entfernen', value: 'del', danger: true } : null, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }].filter(Boolean) });
  if (!r) return; const von = x.b.nach && x.b.nach[x.s.id]; nachSet(x.b, x.s.id, r === 'ok' && d.value ? { d: d.value } : von && von.v ? { d: '' } : null); neu();
}
/* Zeile mit Kind und Arbeit; Antippen bietet die drei Möglichkeiten */
function nachRow(x, neu, mitKlasse) {
  const nm = x.b.t || nbKat(x.F, x.b.kat).name, faellig = x.d && x.d <= isoToday();
  return kmRow('grade', kmShowName(x.s), [nm, x.F.name + (mitKlasse ? ' ' + x.c.name : ''), x.d ? 'schreibt nach: ' + relDay(x.d) : 'fehlte am ' + fmtD(x.b.d)].join(' · '), (e) => mpPop(e.currentTarget, [
    ['grade', 'Note eintragen', () => kmGradeSheet(x.c, Vault.cls(x.c.id), x.F, x.b, x.s, neu)],
    ['calweek', x.d ? 'Termin ändern' : 'Termin zum Nachschreiben', () => nachTermin(x, neu)],
    ['x', 'Schreibt nicht nach', () => { nachSet(x.b, x.s.id, { x: 1 }); neu(); toastUndo(natName(x.s.name) + ' schreibt nicht nach', () => { delete x.b.nach[x.s.id].x; Vault.save(); neu(); }); }]]), null, faellig ? 'km-warn' : '');
}
/* In »Mein Tag« steht, wer in dieser Stunde nachschreiben kann: am Termin, ohne Termin in jeder Stunde des Fachs */
function nachHeute(s, iso) {
  if (!Vault.open() || !s.k) return ''; const c = S.classes.find((x) => fold(x.name) === fold(s.k)); if (!c) return '';
  const L = nachListe(c).filter((x) => fold(x.F.name) === fold(s.f) && (!x.d || x.d <= iso));
  return L.length ? 'Nachschreiben: ' + [...new Set(L.map((x) => kmName(x.s).first || x.s.name))].join(', ') : '';
}
(() => {
  MP_WIDGETS.splice(MP_WIDGETS.findIndex((w) => w[0] === 'hausaufgaben') + 1, 0, ['nachschreiben', 'Nachschreiben']); MP_WDEF.push('nachschreiben');
  const st = Store.get('mp.widgets', null);
  if (Array.isArray(st) && !st.some((x) => x.id === 'nachschreiben')) { const i = st.findIndex((x) => x.id === 'hausaufgaben'); st.splice(i + 1, 0, { id: 'nachschreiben', on: true }); Store.set('mp.widgets', st); }
})();

/* ---------- Thema verschieben ---------- */
/* Nächste Stunde derselben Klasse im selben Fach, ohne freie Tage und ausgefallene Stunden */
function lpNext(iso, i, f, k) {
  for (let d = 0; d < 90; d++) {
    const x = wkAdd(iso, d); if (wkFrei(x)) continue;
    for (let j = d ? 0 : i + 1; j < S.plan.periods.length; j++) { if (lpIsCont(x, j)) continue; const s = lpSlot(x, j); if (!(s.e && s.e.x) && fold(s.k || '') === fold(k || '') && fold(s.f || '') === fold(f || '')) return s; }
  }
  return null;
}
/* Thema und Anhänge wandern in die nächste Stunde. Steht dort schon etwas, rückt es ebenfalls eine Stunde weiter. */
async function lpSchieben(iso, i, f, k) {
  const alle = Store.get('lp', {}), key0 = lpKey(iso, i), alt = {}, e0 = alle[key0]; if (!e0 || !((e0.t || '').trim() || (e0.a || []).length)) return null;
  const merk = (key) => { if (!(key in alt)) alt[key] = alle[key] ? JSON.parse(JSON.stringify(alle[key])) : null; };
  let last = [iso, i], trag = { t: e0.t, a: e0.a || [] }, ziel = null; const docs = [];
  merk(key0); const rest = Object.assign({}, e0, { t: '', a: [], u: Date.now() }); if (rest.x || rest.own) alle[key0] = rest; else delete alle[key0];
  while (trag) {
    const n = lpNext(last[0], last[1], f, k); if (!n) return null;
    const key = lpKey(n.iso, n.i), e = alle[key], voll = e && ((e.t || '').trim() || (e.a || []).length); merk(key); ziel = ziel || n;
    alle[key] = Object.assign({ f: n.f, k: n.k }, e, { t: trag.t, a: trag.a, u: Date.now() }); trag.a.forEach((a) => docs.push([a.id, key]));
    trag = voll ? { t: e.t, a: e.a || [] } : null; last = [n.iso, n.i];
  }
  const schreib = async (L) => { for (const [id, key] of L) { const d = await DB.get('docs', id); if (d) { d.key = key; await DB.put('docs', d); } } };
  Store.set('lp', alle); bus.emit('lp'); await schreib(docs);
  const zurueck = async () => { const a = Store.get('lp', {}); Object.entries(alt).forEach(([key, e]) => { if (e) a[key] = e; else delete a[key]; }); Store.set('lp', a); bus.emit('lp'); await schreib(Object.entries(alt).flatMap(([key, e]) => ((e && e.a) || []).map((x) => [x.id, key]))); if (Mode.cur === 'mappe') Mappe.drawMain(); };
  return { ziel, zurueck };
}
