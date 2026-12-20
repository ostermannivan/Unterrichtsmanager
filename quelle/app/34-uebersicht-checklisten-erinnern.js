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

/* Rückgängig und Wiederholen auch für Checklisten (liegen außerhalb des Notenbuchs) und in der Übersicht */
Undo.snap = function () { return JSON.stringify({ v: Vault.data, o: ORG }); };
Undo.go = function (d) {
  if (!this.can(d) || !Vault.open()) return;
  this.i += d;
  const o = JSON.parse(this.list[this.i]), v = o.v || o;
  this.busy = true;
  try {
    Object.keys(Vault.data).forEach((k) => delete Vault.data[k]); Object.assign(Vault.data, v); Vault.save();
    if (o.o) { ORG = Object.assign({ todos: [], termine: [], abgaben: [] }, o.o); Store.set('org', ORG); bus.emit('org'); }
  } finally { this.busy = false; }
  if (this.redraw) this.redraw(); else if (Mappe.drawMain) Mappe.drawMain();
  this.sync();
};
orgSave = ((orig) => function (...a) { const r = orig.apply(this, a); try { Undo.record(); } catch (e) { /* egal */ } return r; })(orgSave);
kmUebersicht = ((orig) => function (body, c) {
  const r = orig.call(this, body, c);
  const t = body.querySelector('.km-title');
  if (Vault.open() && t) { Undo.enter('ov:' + c.id, () => Mappe.drawMain()); t.append(h('div', { class: 'km-tundo' }, ...Undo.buttons(true))); }
  return r;
})(kmUebersicht);

/* ---------- Checkliste abhaken: Liste von oben nach unten oder Sitzplan ---------- */
mpChkView = function (body, c, x, back) {
  const N = c.students.length, redo = () => Mappe.drawMain(), n = mpChkDone(c, x);
  const view = Store.get('chk.view', 'liste');
  const tog = (s) => { if (x.got[s.id]) delete x.got[s.id]; else x.got[s.id] = Date.now(); orgSave(); redo(); };
  const menu = (e) => mpPop(e.currentTarget, [
    ['edit', 'Umbenennen', async () => { const t = await Dialog.prompt('Name der Checkliste', x.t); if (t && t.trim()) { x.t = t.trim(); orgSave(); redo(); } }],
    ['check', 'Alle abhaken', () => { c.students.forEach((s) => { if (!x.got[s.id]) x.got[s.id] = Date.now(); }); orgSave(); redo(); }],
    ['undo', 'Alle wieder offen', () => { x.got = {}; orgSave(); redo(); }],
    ['trash', 'Checkliste löschen', async () => { if (await Dialog.confirm('Die Checkliste „' + x.t + '“ löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true)) { trPut('chk', x.t, 'Checkliste', x); ORG.abgaben = ORG.abgaben.filter((y) => y !== x); orgSave(); back(); } }, true]]);
  if (Mappe.hr) Mappe.hr.append(kmIco('more', 'Mehr', menu));
  Undo.enter('chk:' + x.id, redo);
  const head = h('div', { class: 'chk-head' },
    h('div', { class: 'chk-ht' }, h('h1', x.t), h('span', [c.name, x.due ? 'bis ' + fmtLong(x.due) : '', x.betrag].filter(Boolean).join(' · '))),
    h('div', { class: 'km-tundo chk-undo' }, ...Undo.buttons(true)), h('div', { class: 'chk-prog' + (n >= N && N ? ' done' : '') }, h('b', n + ' von ' + N), h('span', 'erledigt'), h('i', h('em', { style: `width:${N ? Math.round((n / N) * 100) : 0}%` }))));
  const segEl = h('div', { class: 'chk-seg' }, seg([['liste', 'Liste'], ['sitz', 'Sitzplan']], view, (v) => { Store.set('chk.view', v); redo(); }));
  let main;
  if (view === 'sitz') {
    const m = mpData(c.id), z = m ? spSitz(m) : null, pos = z ? z.pos : {};
    if (!z || !Object.keys(pos).length) main = h('div', { class: 'mp-empty' }, h('div', { class: 'mp-book' }, icon('seat', 50)), h('h2', 'Noch kein Sitzplan'), h('button', { type: 'button', class: 'btn primary', onclick: () => Mappe.open('sitzplan') }, 'Sitzplan anlegen'));
    else {
      const col = spColors(c, m), room = h('div', { class: 'sp-room live' }), wrap = h('div', { class: 'sp-wrap spl-wrap chk-wrap' }, room);
      room.append(h('div', { class: 'sp-board' }, 'Tafel'), ...z.seats.map((p) => h('i', { class: 'sp-seat', style: `left:${p[0]}px;top:${p[1]}px` })),
        ...c.students.filter((s) => pos[s.id]).map((s) => {
          const el = spCardEl(s, col[s.id]); el.style.left = pos[s.id][0] + 'px'; el.style.top = pos[s.id][1] + 'px';
          if (x.got[s.id]) { el.classList.add('spl-has'); el.append(h('em', { class: 'spl-badge ok' }, icon('check', 18))); }
          el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', s.name + (x.got[s.id] ? ', erledigt' : ''));
          el.addEventListener('click', () => tog(s));
          el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(s); } });
          return el;
        }));
      const fit = () => { const w = wrap.clientWidth - 2, hh = wrap.clientHeight - 2; if (!w || !hh) return; const k = Math.min(w / SP_W, hh / SP_H); room.style.transform = `scale(${k})`; room.style.left = Math.max(0, (w - SP_W * k) / 2) + 'px'; };
      requestAnimationFrame(fit); new ResizeObserver(fit).observe(wrap);
      const un = c.students.filter((s) => !pos[s.id]);
      main = h('div', { class: 'chk-sp' }, wrap, un.length ? h('div', { class: 'chk-unpl' }, un.map((s) => h('button', { type: 'button', class: 'zg-chip' + (x.got[s.id] ? ' chk-on' : ''), onclick: () => tog(s) }, x.got[s.id] ? icon('check', 15) : null, s.name))) : null);
    }
  } else {
    main = h('div', { class: 'mp-list km-list chk-list' }, c.students.map((s) => {
      const on = !!x.got[s.id], at = on && typeof x.got[s.id] === 'number' && x.got[s.id] > 1e9 ? new Date(x.got[s.id]) : null;
      return h('button', { type: 'button', class: 'chk-row' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => tog(s) },
        avatar(s.name), h('span', { class: 'chk-n' }, h('b', s.name), on && at ? h('small', 'erledigt am ' + fmtDate(at.getTime())) : null),
        h('span', { class: 'chk-box' }, on ? icon('check', 18) : null));
    }));
  }
  body.append(h('div', { class: 'mp-scroll km-scroll chk-page' + (view === 'sitz' ? ' sitz' : '') }, head, segEl, main));
};

/* Stundenplan bearbeiten: nur der Stundenplan, ohne den alten Reiter »Heute« */
Mappe.embed = ((orig) => function (box, id) {
  orig.call(this, box, id);
  if (id !== 'stdplan') return;
  const b = [...toolById.heute.root.querySelectorAll('.seg button')].find((x) => x.textContent.trim() === 'Stundenplan');
  const sg = b && b.closest('.seg'); if (sg) sg.classList.add('plan-only');
})(Mappe.embed);
