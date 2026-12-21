/* ===== v55: Übersicht wie die Klassenmappe, Checklisten mit Liste und Sitzplan, Erinnerungen für die ganze Klasse ===== */

/* Einstufung: öffnet die Schülerliste mit den Einschätzungen (vorher wurde der Schalter beim Öffnen zurückgesetzt) */
function mpEinstufung(c) { Mappe.open('schueler'); Mappe.showSt = c.id; Mappe.drawMain(); }

/* Reiter »Erinnern« heißt jetzt »Listen«: Erinnerungen, Checklisten, Eintragungslisten und Notizen */
(() => { const T = MP_TABS.find((t) => t[0] === 'erinnern'); if (T) T[1] = 'Listen'; })();

/* Kleines Plus rechts neben einer Abschnittsüberschrift */
function kmNewBtn(label, fn) { return h('button', { type: 'button', class: 'km-secplus', title: label, 'aria-label': label, onclick: fn }, icon('plus', 18)); }

/* Übersicht: Hausaufgaben der letzten Stunden und fehlende Hausaufgaben heute */
function kmHaWidget(c) {
  if (!Vault.open()) return null;
  const C = Vault.cls(c.id), today = isoToday(), from = wkAdd(today, -14), hat = C.hat || {};
  const given = Object.keys(hat).map((k) => { const i = k.indexOf('|'); return { d: k.slice(0, i), f: k.slice(i + 1), t: hat[k] }; })
    .filter((x) => x.d >= from && x.d <= wkAdd(today, 7)).sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 4);
  const miss = Vault.data.entries.filter((e) => e.cid === c.id && e.typ === 'ha' && e.d === today);
  const open = () => { Store.set('km.kb', Object.assign({}, Store.get('km.kb', {}), { mode: 'ha' })); Mappe.kbDate = today; Mappe.open('kursbuch'); };
  const rows = given.map((x) => kmRow(h('span', { class: 'km-hadot', style: `--fc:${fachColor(x.f) || '#C7C7CC'}` }, icon('home', 17)), x.t, x.f + ' · ' + relDay(x.d), open));
  if (miss.length) rows.unshift(kmRow('home', 'Heute ' + miss.length + (miss.length === 1 ? ' Hausaufgabe fehlt' : ' Hausaufgaben fehlen'), [...new Set(miss.map((e) => (c.students.find((s) => s.id === e.sid) || {}).name).filter(Boolean))].join('; '), open, null, 'km-warn'));
  return kmGroup('Hausaufgaben', rows, { empty: 'Keine eingetragen.', right: kmNewBtn('Hausaufgaben im Kursbuch', open) });
}

/* Übersicht: einmal neu ordnen. »Aktueller Unterricht« steckt jetzt in »Mein Tag«, Hausaufgaben kommen dazu. */
(() => {
  if (!MP_WIDGETS.some((w) => w[0] === 'hausaufgaben')) MP_WIDGETS.splice(MP_WIDGETS.findIndex((w) => w[0] === 'listen') + 1, 0, ['hausaufgaben', 'Hausaufgaben']);
  const iu = MP_WDEF.indexOf('unterricht'); if (iu >= 0) MP_WDEF.splice(iu, 1);
  if (!MP_WDEF.includes('hausaufgaben')) MP_WDEF.splice(MP_WDEF.indexOf('listen') + 1, 0, 'hausaufgaben');
  if (!Store.get('ov.v55', false)) {
    const st = Store.get('mp.widgets', null);
    if (Array.isArray(st)) {
      const u = st.find((x) => x.id === 'unterricht'), t = st.find((x) => x.id === 'tag'); if (u && t && t.on) u.on = false;
      const want = ['checklisten', 'listen', 'erinnerungen'];
      want.forEach((id) => { const x = st.find((y) => y.id === id); if (x) x.on = true; else st.push({ id, on: true }); });
      if (!st.some((x) => x.id === 'hausaufgaben')) { const i = st.findIndex((x) => x.id === 'listen'); st.splice(i + 1, 0, { id: 'hausaufgaben', on: true }); }
      Store.set('mp.widgets', st);
    }
    Store.set('ov.v55', true);
  }
})();


/* Stundenplan bearbeiten: nur der Stundenplan, ohne den alten Reiter »Heute« */
Mappe.embed = ((orig) => function (box, id) {
  orig.call(this, box, id);
  if (id !== 'stdplan') return;
  const b = [...toolById.heute.root.querySelectorAll('.seg button')].find((x) => x.textContent.trim() === 'Stundenplan');
  const sg = b && b.closest('.seg'); if (sg) sg.classList.add('plan-only');
})(Mappe.embed);
