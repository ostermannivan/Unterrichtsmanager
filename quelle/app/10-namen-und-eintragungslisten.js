/* ---------- v19: Namen als »Nachname, Vorname« ---------- */
const NAME_PART = ['van', 'von', 'de', 'der', 'den', 'ter', 'ten', 'te', 'zu', 'zum', 'zur', 'vom', 'da', 'di', 'du', 'le', 'la', 'el', 'al', 'dos', 'das', 'op', "van't", "'t"];
function nameSplit(n) {
  n = String(n || '').trim().replace(/\s+/g, ' ');
  if (n.includes(',')) { const i = n.indexOf(','); return { last: n.slice(0, i).trim(), first: n.slice(i + 1).trim() }; }
  const p = n.split(' '); if (p.length < 2) return { last: n, first: '' };
  let k = p.length - 1; while (k > 1 && NAME_PART.includes(p[k - 1].toLowerCase())) k--;
  return { first: p.slice(0, k).join(' '), last: p.slice(k).join(' ') };
}
function nameLF(n) { const s = nameSplit(n); return s.first ? s.last + ', ' + s.first : s.last; }
function natName(n) { const s = nameSplit(n); return s.first ? s.first + ' ' + s.last : s.last; }
function firstName(n) { const s = nameSplit(n); return (s.first || s.last).split(' ')[0]; }

/* Gespeicherte Namen einmalig umstellen und nach Nachnamen sortieren; neue Namen werden beim Speichern umgestellt */
const NameFmt = {
  run(all) {
    let any = false;
    S.classes.forEach((c) => {
      let ch = false;
      (c.students || []).forEach((s) => { if (!s.name || s.name.includes(',')) return; const v = nameLF(s.name); if (v !== s.name) { s.name = v; ch = true; } });
      if (ch || all) c.students.sort((a, b) => a.name.localeCompare(b.name, 'de'));
      any = any || ch || all;
    });
    if (any) save('classes');
    return any;
  },
};
(() => {
  if (!Store.get('names.lf', false)) { NameFmt.run(true); Store.set('names.lf', true); }
  bus.on('classes', () => { if (NameFmt.run(false)) bus.emit('classes'); });
})();

/* ---------- Ziehen zum Sortieren (Zeilen, Spalten, Listen) ---------- */
function dragReorder(handle, el, opt) {
  let st = null;
  const axis = opt.axis || 'y', thr = opt.threshold || 0;
  const clear = () => opt.items().forEach((x) => x.classList.remove('dr-before', 'dr-after'));
  const begin = () => {
    st.on = true; try { handle.setPointerCapture(st.id); } catch (e) { /* egal */ }
    const r = el.getBoundingClientRect(); st.r = r; st.dx = st.x - r.left; st.dy = st.y - r.top;
    const g = el.cloneNode(true); g.classList.add('dr-ghost'); g.removeAttribute('id');
    Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    document.body.append(g); st.g = g; el.classList.add('dr-src');
  };
  handle.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    st = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, to: null };
    if (!thr) { e.preventDefault(); begin(); }
  });
  handle.addEventListener('pointermove', (e) => {
    if (!st) return;
    if (!st.on) { if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < thr) return; begin(); }
    e.preventDefault();
    if (axis === 'y') st.g.style.top = e.clientY - st.dy + 'px'; else st.g.style.left = e.clientX - st.dx + 'px';
    if (axis === 'xy') st.g.style.top = e.clientY - st.dy + 'px';
    const items = opt.items(); let to = items.length;
    for (let i = 0; i < items.length; i++) {
      const rr = items[i].getBoundingClientRect();
      const before = axis === 'y' ? e.clientY < rr.top + rr.height / 2 : axis === 'x' ? e.clientX < rr.left + rr.width / 2 : (e.clientY < rr.top || (e.clientY < rr.bottom && e.clientX < rr.left + rr.width / 2));
      if (before) { to = i; break; }
    }
    clear(); if (to < items.length) items[to].classList.add('dr-before'); else if (items.length) items[items.length - 1].classList.add('dr-after');
    st.to = to;
    const sc = opt.scroller && opt.scroller(); if (sc) { const b = sc.getBoundingClientRect();
      if (axis === 'y') { if (e.clientY < b.top + 40) sc.scrollTop -= 12; else if (e.clientY > b.bottom - 40) sc.scrollTop += 12; }
      else if (axis === 'x') { if (e.clientX < b.left + 40) sc.scrollLeft -= 12; else if (e.clientX > b.right - 40) sc.scrollLeft += 12; } }
  });
  const end = () => {
    if (!st) return; const s = st; st = null; if (!s.on) return;
    s.g.remove(); el.classList.remove('dr-src'); clear();
    const from = opt.items().indexOf(el);
    if (s.to != null && from >= 0) { let to = s.to; if (to > from) to--; if (to !== from) opt.drop(from, to); }
    if (thr) { const kill = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', kill, true); setTimeout(() => window.removeEventListener('click', kill, true), 60); }
  };
  handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
}
const moveIn = (arr, from, to) => { const [x] = arr.splice(from, 1); arr.splice(to, 0, x); return arr; };

/* ---------- v20: Eintragungslisten als Tabellen zum Eintragen ---------- */
const EL_TYP = [['text', 'Text'], ['haken', 'Haken'], ['datum', 'Datum'], ['zeit', 'Uhrzeit'], ['zahl', 'Zahl'], ['auswahl', 'Auswahl']];
const EL_W = { text: 'minmax(170px,1.6fr)', haken: '92px', datum: '158px', zeit: '120px', zahl: '110px', auswahl: '150px' };
const EL_VORLAGEN = [
  { t: 'Eigene Tabelle', art: 'tab', cols: [['Eintrag', 'text']] },
  { t: 'Deutschlandticket', art: 'tab', cols: [['liegt vor', 'haken'], ['Nummer', 'text'], ['gültig bis', 'datum']] },
  { t: 'Kopiergeld', art: 'tab', cols: [['Betrag (€)', 'zahl'], ['bezahlt', 'haken'], ['am', 'datum']] },
  { t: 'Rückmeldung Elternabend', art: 'tab', cols: [['Teilnahme', 'auswahl', ['ja', 'nein', 'offen']], ['Bemerkung', 'text']] },
  { t: 'Buchausleihe', art: 'tab', cols: [['Buch', 'text'], ['ausgegeben', 'datum'], ['zurück', 'haken']] },
  { t: 'Toilettengänge', art: 'zeit' },
  { t: 'Zu spät gekommen', art: 'zeit' },
];
const elCol = (n, typ, opts) => ({ id: 'k' + uid(), n, typ, opts: opts || (typ === 'auswahl' ? ['ja', 'nein'] : []) });
const elFilled = (v) => v != null && v !== '' && v !== false;

const Listen = {
  all: Store.get('eintr', []),
  init() {
    /* Listen der ersten Fassung (»ein Eintrag je Schüler«) werden zu Tabellen mit den Spalten Haken und Eintrag */
    let ch = false;
    this.all.forEach((l) => {
      if (l.art === 'wert') { l.art = 'tab'; l.cols = [{ id: 'ok', n: 'Erledigt', typ: 'haken', opts: [] }, { id: 'x', n: 'Eintrag', typ: 'text', opts: [] }]; ch = true; }
      if (l.art === 'tab') { l.cols = l.cols || []; l.v = l.v || {}; }
      l.e = l.e || {}; l.order = l.order || [];
    });
    if (ch) Store.set('eintr', this.all);
  },
  save() { Store.set('eintr', this.all); bus.emit('eintr'); },
  store() { Store.set('eintr', this.all); },
  of(cid) { return this.all.filter((l) => l.cid === cid); },
  rows(c, l) { const ord = l.order || [], pos = (s) => { const i = ord.indexOf(s.id); return i < 0 ? 1e6 + c.students.indexOf(s) : i; }; return c.students.slice().sort((a, b) => pos(a) - pos(b)); },
  count(l) { return l.art === 'zeit' ? Object.values(l.e || {}).reduce((a, x) => a + x.length, 0) : Object.values(l.v || {}).filter((r) => r && (l.cols || []).some((k) => elFilled(r[k.id]))).length; },
  countLabel(l) { const n = this.count(l); return l.art === 'zeit' ? n + (n === 1 ? ' Eintrag' : ' Einträge') : n + ' ausgefüllt'; },
  stamp(d) { const t = new Date(d); return ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][(t.getDay() + 6) % 7] + ' ' + pad2(t.getDate()) + '.' + pad2(t.getMonth() + 1) + '., ' + pad2(t.getHours()) + ':' + pad2(t.getMinutes()); },
  async edit(c, l) {
    const neu = !l;
    if (neu) {
      let pick = EL_VORLAGEN[0];
      const name = h('input', { class: 'inp', id: 'elName', placeholder: 'Name der Liste', 'data-focus': '' });
      const grid = h('div', { class: 'el-vl' }, EL_VORLAGEN.map((v) => { const b = h('button', { type: 'button', class: 'el-vo' + (v === pick ? ' on' : ''), onclick: () => { pick = v; grid.querySelectorAll('.el-vo').forEach((x) => x.classList.toggle('on', x === b)); if (!name.value || EL_VORLAGEN.some((x) => x.t === name.value)) name.value = v === EL_VORLAGEN[0] ? '' : v.t; } },
        h('b', v.t), h('span', v.art === 'zeit' ? 'Protokoll: jedes + mit Datum und Uhrzeit' : v.cols.map((k) => k[0]).join(' · '))); return b; }));
      const r = await Dialog.open({ title: 'Neue Eintragungsliste', wide: true, body: [h('label', { class: 'field' }, h('span', 'Name'), name), h('div', { class: 'field' }, h('span', 'Vorlage'), grid), h('p', { class: 'hint' }, 'Spalten kannst du danach jederzeit hinzufügen, umbenennen, löschen und per Ziehen umsortieren.')], buttons: [{ label: 'Abbrechen', value: null }, { label: 'Anlegen', value: 'ok', primary: true }] });
      if (r !== 'ok') return null;
      const L = { id: uid(), cid: c.id, t: name.value.trim() || (pick === EL_VORLAGEN[0] ? 'Liste' : pick.t), art: pick.art, created: isoToday(), cols: pick.art === 'tab' ? pick.cols.map(([n, t, o]) => elCol(n, t, o && o.slice())) : [], v: {}, e: {}, order: [] };
      this.all.push(L); this.save(); return L;
    }
    const name = h('input', { class: 'inp', id: 'elName', value: l.t });
    const r = await Dialog.open({ title: 'Liste bearbeiten', body: [h('label', { class: 'field' }, h('span', 'Name'), name), h('p', { class: 'hint' }, 'Angelegt am ' + fmtDate(l.created) + '. ' + (l.art === 'zeit' ? 'Protokoll mit Datum und Uhrzeit.' : 'Spalten bearbeitest du direkt in der Tabelle: Spaltenkopf antippen.'))],
      buttons: [{ label: 'Löschen', value: 'del' }, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }] });
    if (r === 'del') { if (!(await Dialog.confirm('Die Liste „' + l.t + '“ mit allen Einträgen löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true))) return null; trPut('liste', l.t, 'Eintragungsliste', l); this.all = this.all.filter((x) => x !== l); this.save(); return 'del'; }
    if (r !== 'ok') return null;
    l.t = name.value.trim() || l.t; this.save(); return l;
  },
  async colEdit(l, k) {
    const neu = !k; k = k || elCol('Neue Spalte', 'text');
    let typ = k.typ;
    const name = h('input', { class: 'inp', id: 'elColName', value: k.n, 'data-focus': '' });
    const opts = h('input', { class: 'inp', id: 'elColOpts', value: (k.opts || []).join(', '), placeholder: 'z. B. ja, nein, offen' });
    const optsF = h('label', { class: 'field', hidden: typ !== 'auswahl' }, h('span', 'Auswahlmöglichkeiten (mit Komma getrennt)'), opts);
    const ts = seg(EL_TYP, typ, (v) => { typ = v; optsF.hidden = v !== 'auswahl'; });
    const btns = [{ label: 'Abbrechen', value: null }, { label: neu ? 'Hinzufügen' : 'Speichern', value: 'ok', primary: true }]; if (!neu) btns.unshift({ label: 'Spalte löschen', value: 'del' });
    const r = await Dialog.open({ title: neu ? 'Neue Spalte' : 'Spalte bearbeiten', body: [h('label', { class: 'field' }, h('span', 'Überschrift'), name), h('div', { class: 'field' }, h('span', 'Art'), ts), optsF], buttons: btns });
    if (r === 'del') { if (!(await Dialog.confirm('Die Spalte „' + k.n + '“ mit allen Einträgen darin löschen?', 'Löschen', true))) return false; l.cols = l.cols.filter((x) => x !== k); Object.values(l.v).forEach((row) => { if (row) delete row[k.id]; }); this.save(); return true; }
    if (r !== 'ok') return false;
    k.n = name.value.trim() || k.n; k.typ = typ; k.opts = opts.value.split(',').map((x) => x.trim()).filter(Boolean); if (typ === 'auswahl' && !k.opts.length) k.opts = ['ja', 'nein'];
    if (neu) l.cols.push(k);
    this.save(); return true;
  },
  async entries(c, l, s, done) {
    const list = h('div', { class: 'org-list el-ents' });
    const paint = () => {
      const E = (l.e[s.id] || []).slice().sort((a, b) => String(b.d).localeCompare(String(a.d)));
      list.replaceChildren(...(E.length ? E.map((e) => {
        const d = new Date(e.d), dIn = h('input', { class: 'inp', type: 'date', value: d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()), 'aria-label': 'Datum' }), tIn = h('input', { class: 'inp', type: 'time', value: pad2(d.getHours()) + ':' + pad2(d.getMinutes()), 'aria-label': 'Uhrzeit' });
        const xIn = h('input', { class: 'inp', value: e.x || '', placeholder: 'Notiz', 'aria-label': 'Notiz' });
        const upd = () => { const nd = new Date(dIn.value + 'T' + (tIn.value || '00:00')); if (!isNaN(nd)) e.d = nd.toISOString(); e.x = xIn.value; this.store(); };
        dIn.addEventListener('change', upd); tIn.addEventListener('change', upd); xIn.addEventListener('input', upd);
        return h('div', { class: 'el-ent' }, dIn, tIn, xIn, ibtn('trash', 'Eintrag löschen', () => { l.e[s.id] = (l.e[s.id] || []).filter((x) => x !== e); this.store(); paint(); }));
      }) : [h('p', { class: 'mp-dim' }, 'Noch keine Einträge.')]));
    };
    paint();
    const add = h('button', { type: 'button', class: 'btn small', onclick: () => { (l.e[s.id] = l.e[s.id] || []).push({ d: new Date().toISOString(), x: '' }); this.store(); paint(); } }, icon('plus', 16), 'Eintrag jetzt');
    await Dialog.open({ title: s.name + ': ' + l.t, wide: true, body: [h('p', { class: 'hint' }, 'Datum, Uhrzeit und Notiz lassen sich direkt ändern.'), list, add], buttons: [{ label: 'Fertig', value: true, primary: true }] });
    this.save(); if (done) done();
  },
  print(c, l) {
    const studs = this.rows(c, l);
    let head, rows;
    if (l.art === 'zeit') {
      head = ['Nr.', 'Name', 'Anzahl', 'Einträge'];
      rows = studs.map((s, i) => { const E = (l.e[s.id] || []).slice().sort((a, b) => String(a.d).localeCompare(String(b.d))); return [String(i + 1), s.name, String(E.length || ''), E.map((e) => this.stamp(e.d) + (e.x ? ' (' + e.x + ')' : '')).join('; ')]; });
    } else {
      head = ['Nr.', 'Name'].concat(l.cols.map((k) => k.n));
      rows = studs.map((s, i) => { const r = l.v[s.id] || {}; return [String(i + 1), s.name].concat(l.cols.map((k) => elShow(k, r[k.id]))); });
    }
    printSheet([h('div', { class: 'el-print' }, h('h1', l.t + ' · ' + c.name), h('p', 'angelegt am ' + fmtDate(l.created) + ', gedruckt am ' + fmtDate(Date.now())), h('table', h('thead', h('tr', head.map((x) => h('th', x)))), h('tbody', rows.map((r) => h('tr', r.map((x) => h('td', x)))))))], l.art === 'tab' && l.cols.length > 4);
  },
};
function elShow(k, v) {
  if (!elFilled(v)) return '';
  if (k.typ === 'haken') return '✓';
  if (k.typ === 'datum') { const p = String(v).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : String(v); }
  return String(v);
}
Listen.init();
bus.on('data', () => { Listen.all = Store.get('eintr', []); Listen.init(); });

function elCell(l, k, s, onch) {
  const row = l.v[s.id] || (l.v[s.id] = {}), v = row[k.id];
  const set = (x) => { row[k.id] = x; Listen.store(); onch(); };
  const lab = k.n + ' bei ' + s.name;
  if (k.typ === 'haken') { const b = h('button', { type: 'button', class: 'el-ok' + (v ? ' on' : ''), 'aria-pressed': String(!!v), 'aria-label': lab, onclick: () => { const nv = !row[k.id]; set(nv); b.classList.toggle('on', nv); b.setAttribute('aria-pressed', String(nv)); } }, icon('check', 20)); return b; }
  if (k.typ === 'auswahl') {
    const sel = h('select', { class: 'inp el-sel', 'aria-label': lab }, h('option', { value: '' }, '–'), (k.opts || []).map((o) => h('option', { value: o }, o)));
    sel.value = v || ''; sel.dataset.v = v || ''; sel.addEventListener('change', () => { sel.dataset.v = sel.value; set(sel.value); }); return sel;
  }
  if (k.typ === 'zeit') {
    const inp = h('input', { class: 'inp el-in', type: 'time', value: v || '', 'aria-label': lab });
    inp.addEventListener('change', () => set(inp.value));
    const now = h('button', { type: 'button', class: 'el-now', title: 'Jetzt eintragen', 'aria-label': 'Jetzt eintragen: ' + lab, onclick: () => { const d = new Date(); inp.value = pad2(d.getHours()) + ':' + pad2(d.getMinutes()); set(inp.value); } }, icon('timer', 16));
    return h('span', { class: 'el-tw' }, inp, now);
  }
  const typ = k.typ === 'datum' ? 'date' : k.typ === 'zahl' ? 'number' : 'text';
  const inp = h('input', { class: 'inp el-in', type: typ, value: v == null ? '' : v, inputmode: k.typ === 'zahl' ? 'decimal' : null, 'aria-label': lab, placeholder: k.typ === 'text' ? '' : null });
  inp.addEventListener(k.typ === 'text' || k.typ === 'zahl' ? 'input' : 'change', () => set(inp.value));
  return inp;
}

function mpListen(body, c) {
  const lists = Listen.of(c.id), redo = () => Mappe.drawMain();
  let cur = lists.find((l) => l.id === Mappe.listSel) || lists[0] || null;
  const neu = () => Listen.edit(c, null).then((l) => { if (l && l.id) Mappe.listSel = l.id; redo(); });
  const addBtn = h('button', { type: 'button', class: 'btn small', onclick: neu }, icon('plus', 18), 'Neue Liste');
  if (!cur) {
    body.append(h('div', { class: 'mp-scroll' }, mpTitle(c, addBtn), h('div', { class: 'el-empty' }, h('h3', 'Noch keine Eintragungslisten'),
      h('p', { class: 'mp-dim' }, 'Hier trägst du ein, was nicht in Noten oder Strichlisten passt: wer das Deutschlandticket abgegeben hat, Kopiergeld, Rückmeldungen, Buchausleihe oder Toilettengänge mit Uhrzeit. Spalten legst du selbst fest.'),
      h('button', { type: 'button', class: 'btn primary', onclick: neu }, icon('plus', 18), 'Erste Liste anlegen'))));
    return;
  }
  /* Listen oben als Chips, per Ziehen sortierbar */
  const chips = h('div', { class: 'chips el-chips' });
  lists.forEach((l) => { const b = h('button', { type: 'button', class: 'chip' + (l === cur ? ' on' : ''), onclick: () => { Mappe.listSel = l.id; redo(); } }, l.t, h('small', String(Listen.count(l)))); chips.append(b);
    dragReorder(b, b, { axis: 'xy', threshold: 8, items: () => [...chips.children], drop: (from, to) => { const ids = [...chips.children].map((x, i) => lists[i].id); moveIn(ids, from, to); const others = Listen.all.filter((x) => x.cid !== c.id); Listen.all = others.concat(ids.map((id) => lists.find((x) => x.id === id))); Listen.save(); redo(); } }); });
  const sum = h('p', { class: 'mp-dim el-sum' });
  const studs = Listen.rows(c, cur);
  const head = h('div', { class: 'row between wrap el-head' }, h('div', h('h2', { class: 'el-t' }, cur.t), h('span', { class: 'mp-dim' }, 'angelegt am ' + fmtDate(cur.created) + ' · ' + (cur.art === 'zeit' ? 'Protokoll mit Datum und Uhrzeit' : cur.cols.length + (cur.cols.length === 1 ? ' Spalte' : ' Spalten')))),
    h('div', { class: 'row wrap' },
      cur.art === 'tab' ? h('button', { type: 'button', class: 'btn small', onclick: () => Listen.colEdit(cur, null).then((ok) => ok && redo()) }, icon('plus', 18), 'Spalte') : null,
      h('button', { type: 'button', class: 'btn small', onclick: () => Listen.print(c, cur) }, icon('print', 18), 'Drucken'),
      h('button', { type: 'button', class: 'btn small', onclick: () => Listen.edit(c, cur).then((r) => { if (r === 'del') Mappe.listSel = null; if (r) redo(); }) }, icon('edit', 18), 'Liste')));
  const chipN = () => { const n = chips.querySelector('.chip.on small'); if (n) n.textContent = String(Listen.count(cur)); };
  const rowDrag = (grip, el, box) => dragReorder(grip, el, { axis: 'y', items: () => [...box.querySelectorAll('.el-r')], scroller: () => body.querySelector('.mp-scroll'), drop: (from, to) => { const ids = Listen.rows(c, cur).map((s) => s.id); moveIn(ids, from, to); cur.order = ids; Listen.store(); redo(); } });
  let table;
  if (cur.art === 'zeit') {
    const foot = () => { const n = Listen.count(cur), k = Object.values(cur.e).filter((x) => x.length).length; sum.textContent = n + (n === 1 ? ' Eintrag' : ' Einträge') + ' bei ' + k + ' von ' + c.students.length + ' Schüler:innen'; chipN(); };
    const box = h('div', { class: 'mp-list st-list el-list' });
    const zeitRow = (s) => {
      const E = (cur.e[s.id] || []).slice().sort((a, b) => String(b.d).localeCompare(String(a.d)));
      const upd = () => { el.replaceWith(zeitRow(s)); foot(); };
      const grip = h('span', { class: 'el-grip', title: 'Ziehen zum Verschieben' }, icon('grip', 18));
      const el = h('div', { class: 'mp-row el-row el-r' }, grip,
        h('button', { type: 'button', class: 'st-name', onclick: () => Listen.entries(c, cur, s, upd) }, avatar(s.name), h('span', h('b', s.name), h('small', { class: 'mp-dim' }, E.length ? 'zuletzt ' + Listen.stamp(E[0].d) + (E[0].x ? ' · ' + E[0].x : '') + ' · antippen zum Bearbeiten' : 'keine Einträge'))),
        h('span', { class: 'el-n' + (E.length ? ' on' : '') }, String(E.length)),
        h('div', { class: 'st-pm' },
          h('button', { type: 'button', class: 'st-btn', 'aria-label': 'Letzten Eintrag löschen bei ' + s.name, disabled: !E.length, onclick: () => { const all = cur.e[s.id] || []; if (!all.length) return; all.sort((a, b) => String(a.d).localeCompare(String(b.d))).pop(); Listen.store(); upd(); } }, '−'),
          h('button', { type: 'button', class: 'st-btn plus', 'aria-label': 'Eintrag jetzt bei ' + s.name, onclick: () => { (cur.e[s.id] = cur.e[s.id] || []).push({ d: new Date().toISOString(), x: '' }); Listen.store(); toast(s.name + ': ' + Listen.stamp(new Date()) + ' eingetragen'); upd(); } }, '+')));
      rowDrag(grip, el, box);
      return el;
    };
    box.append(...studs.map(zeitRow)); table = box; foot();
  } else {
    const cols = cur.cols, tmpl = '44px minmax(190px,240px) ' + cols.map((k) => EL_W[k.typ] || '140px').join(' ') + ' 56px';
    const footCells = cols.map(() => h('span', { class: 'el-fc' }));
    const foot = () => {
      const n = studs.filter((s) => cols.some((k) => elFilled((cur.v[s.id] || {})[k.id]))).length;
      sum.textContent = n + ' von ' + studs.length + ' Schüler:innen mit Eintrag';
      cols.forEach((k, i) => { const vals = studs.map((s) => (cur.v[s.id] || {})[k.id]).filter(elFilled);
        footCells[i].textContent = k.typ === 'haken' ? vals.length + ' / ' + studs.length + ' ✓' : k.typ === 'zahl' ? 'Σ ' + vals.reduce((a, x) => a + (parseFloat(String(x).replace(',', '.')) || 0), 0).toLocaleString('de-DE') : k.typ === 'auswahl' ? (k.opts || []).map((o) => o + ' ' + vals.filter((x) => x === o).length).join(' · ') : vals.length + ' ausgefüllt'; });
      chipN();
    };
    const hdr = h('div', { class: 'el-gr el-hd' }, h('span'), h('span', { class: 'el-nm' }, 'Name'));
    const hcells = cols.map((k) => {
      const grip = h('span', { class: 'el-grip', title: 'Ziehen zum Verschieben' }, icon('grip', 16));
      const cell = h('div', { class: 'el-hc' }, grip, h('button', { type: 'button', class: 'el-hb', title: 'Spalte bearbeiten', onclick: () => Listen.colEdit(cur, k).then((ok) => ok && redo()) }, h('b', k.n), h('small', (EL_TYP.find((x) => x[0] === k.typ) || ['', ''])[1])));
      dragReorder(grip, cell, { axis: 'x', items: () => hcells, scroller: () => body.querySelector('.el-tab'), drop: (from, to) => { moveIn(cur.cols, from, to); Listen.save(); redo(); } });
      return cell;
    });
    hdr.append(...hcells, h('button', { type: 'button', class: 'el-addc', title: 'Spalte hinzufügen', 'aria-label': 'Spalte hinzufügen', onclick: () => Listen.colEdit(cur, null).then((ok) => ok && redo()) }, icon('plus', 20)));
    const box = h('div', { class: 'el-rows' });
    studs.forEach((s) => {
      const grip = h('span', { class: 'el-grip', title: 'Ziehen zum Verschieben' }, icon('grip', 18));
      const el = h('div', { class: 'el-gr el-r' }, grip, h('span', { class: 'el-nm' }, avatar(s.name, 30), h('b', s.name)), cols.map((k) => h('span', { class: 'el-c el-c-' + k.typ }, elCell(cur, k, s, foot))), h('span'));
      rowDrag(grip, el, box); box.append(el);
    });
    const ft = h('div', { class: 'el-gr el-ft' }, h('span'), h('span', { class: 'el-nm' }, 'Gesamt'), footCells, h('span'));
    table = h('div', { class: 'el-tab', style: `--el-cols:${tmpl}` }, hdr, box, ft);
    if (!cols.length) table = h('div', { class: 'el-empty' }, h('p', { class: 'mp-dim' }, 'Diese Liste hat noch keine Spalten.'), h('button', { type: 'button', class: 'btn primary', onclick: () => Listen.colEdit(cur, null).then((ok) => ok && redo()) }, icon('plus', 18), 'Erste Spalte anlegen'));
    foot();
  }
  body.append(h('div', { class: 'mp-scroll' }, mpTitle(c, addBtn), chips, head, sum,
    c.students.length ? table : h('p', { class: 'mp-dim' }, 'Hier stehen noch keine Namen.'),
    h('p', { class: 'mp-dim el-tip' }, 'Tipp: Am Griff ⠿ ziehen, um Zeilen oder Spalten umzusortieren. Listen oben lassen sich ebenfalls verschieben.')));
}

/* ---------- v20: Übersicht anpassen per Ziehen ---------- */
async function mpWidgetDialog2() {
  const cfg = mpWidgetCfg(), list = h('div', { class: 'wg-list' }), name = (id) => (MP_WIDGETS.find((w) => w[0] === id) || [id, id])[1];
  const paint = () => list.replaceChildren(...cfg.map((w, i) => {
    const grip = h('span', { class: 'el-grip', title: 'Ziehen zum Verschieben' }, icon('grip', 20));
    const row = h('div', { class: 'wg-row' + (w.on ? '' : ' off') }, grip, toggle(name(w.id), w.on, (v) => { w.on = v; row.classList.toggle('off', !v); }, 'wg' + w.id),
      ibtn('up', 'Nach oben', () => { if (i) { moveIn(cfg, i, i - 1); paint(); } }), ibtn('down', 'Nach unten', () => { if (i < cfg.length - 1) { moveIn(cfg, i, i + 1); paint(); } }));
    dragReorder(grip, row, { axis: 'y', items: () => [...list.children], drop: (from, to) => { moveIn(cfg, from, to); paint(); } });
    return row;
  }));
  paint();
  const r = await Dialog.open({ title: 'Übersicht anpassen', body: [h('p', { class: 'hint' }, 'Am Griff ziehen, um die Reihenfolge zu ändern. Ausgeschaltete Abschnitte erscheinen nicht.'), list], buttons: [{ label: 'Standard', value: 'def' }, { label: 'Abbrechen', value: null }, { label: 'Übernehmen', value: 'ok', primary: true }] });
  if (r === 'ok') Store.set('mp.widgets', cfg); else if (r === 'def') Store.set('mp.widgets', null); else return;
  Mappe.drawMain();
}

/* ---------- v19: Übersicht als eine Liste wie im Klassenbuch, mit Kurzüberblick oben ---------- */
(() => {
  /* Reihenfolge der Abschnitte; Eintragungslisten neu dabei */
  const order = ['jetzt', 'faellig', 'briefe', 'checklisten', 'erinnerungen', 'listen', 'striche', 'noten', 'heute', 'notiz', 'sitzplan'];
  if (!MP_WIDGETS.some((w) => w[0] === 'listen')) MP_WIDGETS.push(['listen', 'Eintragungslisten']);
  MP_WIDGETS.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
  const st = MP_WIDGETS.find((w) => w[0] === 'striche'); if (st) st[1] = 'Fehlende Hausaufgaben';
  if (!MP_WDEF.includes('listen')) MP_WDEF.push('listen');
  /* Wer die Übersicht schon angepasst hat, bekommt die neue Liste trotzdem einmal eingeschaltet */
  const cfg = Store.get('mp.widgets', null);
  if (Array.isArray(cfg) && !cfg.some((x) => x.id === 'listen')) { const i = cfg.findIndex((x) => x.id === 'erinnerungen'); cfg.splice(i < 0 ? cfg.length : i + 1, 0, { id: 'listen', on: true }); Store.set('mp.widgets', cfg); }
})();

const OV_OPEN = {};
function mpUebersicht2(body, c) {
  const P = nbPeriod('hj');
  const goOrg = (tab) => () => { Store.set('org.tab', tab); Mappe.open('erinnern'); };
  /* Jeder Abschnitt: Titel, Zahl der offenen Punkte, Zeilen, »Neu«-Knopf */
  const D = {
    jetzt() {
      const nl = Mappe.nextLesson(c), li = lessonInfo();
      const curTxt = li.cur && li.cur.cell && fold(li.cur.cell.klasse || '') === fold(c.name) ? 'Jetzt: ' + li.cur.p.label + '. Stunde' + (li.cur.cell.fach ? ' ' + li.cur.cell.fach : '') + ', noch ' + li.cur.left + ' min' : null;
      return { title: 'Aktueller Unterricht', always: true, n: 0, rows: [mpRow('users', curTxt || (nl ? 'Als Nächstes: ' + nl.txt : 'Kein Unterricht im Stundenplan'), curTxt ? 'Zur Tafel wechseln' : 'derzeit kein Unterricht', () => (curTxt ? Mode.set('unterricht') : Mappe.open('heute')))] };
    },
    faellig() {
      const U = orgUpcoming(), hot = U.items.filter((x) => x.hot || x.d <= isoToday());
      return { title: 'Heute fällig', tone: 'bad', n: hot.length, empty: 'nichts fällig', go: () => Mappe.open('erinnern'), rows: hot.map((x) => mpRow(x.kind === 'Schüler' ? 'bell' : 'todo', x.t, x.kind + ' · ' + x.sub, goOrg(x.kind === 'Schüler' ? 'rem' : 'termine'))) };
    },
    briefe() {
      if (!Vault.open() || typeof Briefe === 'undefined') return null;
      const due = Briefe.due().filter((x) => x.c.id === c.id);
      return { title: 'Elternbriefe fällig', tone: 'bad', n: due.length, empty: 'kein Brief fällig', go: () => Mappe.open('striche'), rows: due.map((x) => mpRow('letter', x.s.name, (x.level + 1) + '. Brief · ' + x.n + '× ' + BRIEF_TYP[x.typ].kurz + (x.fach ? ' ' + x.fach : ''), () => Briefe.letter(x.c, x.s, x.typ, x.fach))) };
    },
    checklisten() {
      const open = ORG.abgaben.filter((x) => x.cid === c.id && c.students.some((s) => !x.got[s.id]));
      return { title: 'Offene Checklisten', tone: 'blue', n: open.length, empty: 'keine offen', add: goOrg('abgaben'), go: goOrg('abgaben'),
        rows: open.map((x) => { const got = c.students.filter((s) => x.got[s.id]).length; return mpRow('check', x.t, 'Stand: ' + got + ' erledigt | ' + (c.students.length - got) + ' offen' + (x.due ? ' · fällig ' + relDay(x.due) : ''), goOrg('abgaben')); }) };
    },
    erinnerungen() {
      if (!Vault.open()) return { title: 'Erinnerungen', always: true, n: 0, rows: [mpRow('lock', 'Das Notenbuch ist gesperrt', 'Zum Entsperren antippen', () => Mappe.open('noten'))] };
      const rem = Vault.data.rem.filter((r) => r.cid === c.id && !r.done).sort((a, b) => String(a.d || '9').localeCompare(String(b.d || '9')));
      const neu = () => remDialog(c.id, null).then(() => Mappe.drawMain());
      return { title: 'Erinnerungen', tone: 'warn', n: rem.length, empty: 'keine offen', add: neu, go: goOrg('rem'),
        rows: rem.map((r) => { const s = c.students.find((x) => x.id === r.sid); return mpRow('bell', r.t, (s ? s.name : '') + (r.d ? ' · ' + relDay(r.d) : '') + (r.time ? ', ' + r.time + ' Uhr' : ''), goOrg('rem')); }) };
    },
    listen() {
      const L = Listen.of(c.id), neu = () => Listen.edit(c, null).then((l) => { if (l && l.id) { Mappe.listSel = l.id; Mappe.open('listen'); } });
      return { title: 'Eintragungslisten', tone: 'blue', n: L.length, count: false, empty: 'noch keine', add: neu, go: () => Mappe.open('listen'),
        rows: L.map((l) => mpRow('edit', l.t, 'angelegt am ' + fmtDate(l.created) + ' · ' + Listen.countLabel(l), () => { Mappe.listSel = l.id; Mappe.open('listen'); })) };
    },
    striche() {
      if (!Vault.open() || typeof Briefe === 'undefined') return null;
      const cnt = {};
      Vault.data.entries.forEach((e) => { if (e.cid === c.id && e.typ === 'ha' && inP(e.d, P)) cnt[e.sid] = (cnt[e.sid] || 0) + 1; });
      const top = c.students.filter((s) => cnt[s.id]).sort((a, b) => cnt[b.id] - cnt[a.id] || a.name.localeCompare(b.name, 'de'));
      return { title: 'Fehlende Hausaufgaben · ' + P.label, tone: 'warn', n: top.length, empty: 'keine', go: () => Mappe.open('striche'),
        rows: top.map((s) => mpRow('home', s.name, cnt[s.id] + (cnt[s.id] === 1 ? ' HA-Eintrag' : ' HA-Einträge') + ' im Halbjahr', () => Mappe.open('striche'), h('span', { class: 'tally small' }, tallyMarks(cnt[s.id])))) };
    },
    noten() {
      if (!Vault.open()) return null;
      const C = Vault.cls(c.id), out = [];
      c.students.forEach((s) => C.faecher.forEach((F) => { const z = nbCalc(C, F, s.id, P).z; if (z != null && z >= NB_BAD - 0.5) out.push({ s, F, z }); }));
      out.sort((a, b) => b.z - a.z);
      return { title: 'Auffällige Noten · ' + P.label, tone: 'bad', n: out.length, empty: 'niemand bei ' + fmtG(NB_BAD - 0.5) + ' oder schlechter', go: () => Mappe.open('noten'),
        rows: out.map((x) => mpRow(h('span', { class: 'wg-g ' + gradeTone(x.z) }, fmtG(x.z)), x.s.name, x.F.name + (x.z >= NB_BAD ? ' · gefährdet' : ' · knapp'), () => mpOpenStudent(c, x.s))) };
    },
    heute() {
      const now = new Date(), li = lessonInfo(now); let d = li.day, t = 'heute';
      if (d < 0 || d > 4) { d = 0; t = 'Montag'; }
      const rows = S.plan.periods.map((p, i) => ({ p, i, cell: S.plan.cells[d + '-' + i] })).filter((x) => x.cell && (x.cell.fach || x.cell.klasse));
      if (!rows.length) return { title: 'Mein Tag', n: 0, empty: 'kein Unterricht eingetragen', go: () => Mappe.open('heute'), rows: [] };
      return { title: 'Mein Tag, ' + t, always: true, n: 0, rows: [h('div', { class: 'wg-day ov-day' }, rows.map(({ p, i, cell }) => h('button', { type: 'button', class: 'wg-les' + (li.cur && li.cur.i === i && d === li.day ? ' now' : ''), style: `--fc:${cell.fach ? fachColor(cell.fach) : 'var(--mp-hover)'}`, onclick: () => { const k = cell.klasse && S.classes.find((x) => fold(x.name) === fold(cell.klasse)); if (k) { setClass(k.id); Mappe.draw(); } } },
        h('span', { class: 'wg-t' }, p.start), h('b', cell.fach || '–'), h('span', cell.klasse || ''), cell.raum ? h('small', cell.raum) : null)))] };
    },
    notiz() {
      const n = notesFor(c.id), ta = h('textarea', { class: 'inp wg-note', 'aria-label': 'Notiz zur Klasse', placeholder: 'Was ist bei ' + c.name + ' gerade wichtig?', oninput: () => { n.text = ta.value; save('notes'); } }); ta.value = n.text || '';
      return { title: 'Notiz zur Klasse', always: true, n: 0, plain: true, rows: [ta] };
    },
    sitzplan() {
      const m = mpData(c.id); if (!m || !Object.keys(m.sitz.pos || {}).length) return { title: 'Sitzplan', n: 0, empty: 'noch keiner', go: () => Mappe.open('sitzplan'), rows: [] };
      const room = spRoomStatic(c, m, 'sp-room mini'), box = h('button', { type: 'button', class: 'wg-sp', onclick: () => Mappe.open('sitzplan'), 'aria-label': 'Sitzplan öffnen' }, room);
      const fit = () => { const k = box.clientWidth / SP_W; if (!k) return; room.style.transform = `scale(${k})`; box.style.height = SP_H * k + 'px'; };
      requestAnimationFrame(fit); new ResizeObserver(fit).observe(box);
      return { title: 'Sitzplan', always: true, n: 0, plain: true, rows: [box] };
    },
  };
  const secs = mpWidgetCfg().filter((w) => w.on && D[w.id]).map((w) => { try { const r = D[w.id](); return r ? Object.assign({ id: w.id }, r) : null; } catch (e) { console.warn(w.id, e); return null; } }).filter(Boolean);
  const shown = secs.filter((s) => s.always || s.rows.length), quiet = secs.filter((s) => !s.always && !s.rows.length);
  const LIM = 5;
  const secEl = (s) => {
    const open = OV_OPEN[s.id], many = s.rows.length > LIM + 1, rows = many && !open ? s.rows.slice(0, LIM) : s.rows;
    const badge = s.n && s.count !== false ? h('span', { class: 'ov-n ov-t-' + (s.tone || 'x') }, String(s.n)) : null;
    const add = s.add ? h('button', { type: 'button', class: 'btn small', onclick: s.add }, icon('plus', 16), 'Neu') : null;
    const moreRow = many ? h('button', { type: 'button', class: 'mp-row ov-more', onclick: () => { OV_OPEN[s.id] = !open; Mappe.drawMain(); } }, h('span', { class: 'mp-ric' }, icon(open ? 'up' : 'down', 20)), h('span', { class: 'mp-rt' }, h('b', open ? 'Weniger anzeigen' : 'Alle ' + s.rows.length + ' anzeigen'))) : null;
    return h('section', { class: 'mp-group ov-sec', id: 'ov-' + s.id }, h('div', { class: 'row between' }, h('h3', { class: 'mp-gt' }, s.title, badge), add),
      s.plain ? rows : h('div', { class: 'mp-list' }, rows, moreRow));
  };
  const glance = shown.filter((s) => s.n && s.count !== false);
  const glanceEl = glance.length ? h('div', { class: 'ov-glance' }, glance.map((s) => h('button', { type: 'button', class: 'ov-chip ov-t-' + (s.tone || 'x'), onclick: () => { const el = document.getElementById('ov-' + s.id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, h('b', String(s.n)), h('span', s.title.replace(/ · .*/, ''))))) : h('div', { class: 'ov-glance ok' }, h('span', { class: 'ov-chip ok' }, icon('check', 18), h('span', 'Bei ' + c.name + ' ist nichts offen.')));
  const quietEl = quiet.length ? h('section', { class: 'mp-group ov-sec' }, h('h3', { class: 'mp-gt' }, 'Ohne offene Einträge'),
    h('div', { class: 'mp-list ov-quiet' }, quiet.map((s) => h('div', { class: 'ov-q' }, h('button', { type: 'button', class: 'ov-qt', onclick: s.go || null }, h('b', s.title.replace(/ · .*/, '')), h('span', s.empty || '')), s.add ? h('button', { type: 'button', class: 'ibtn', title: 'Neu', 'aria-label': s.title + ': neu', onclick: s.add }, icon('plus', 18)) : null)))) : null;
  const adj = h('button', { type: 'button', class: 'btn small', onclick: mpWidgetDialog2 }, icon('widgets', 18), 'Übersicht anpassen');
  body.append(h('div', { class: 'mp-scroll' }, mpTitle(c, adj), h('div', { class: 'ov' }, glanceEl, shown.map(secEl), quietEl,
    secs.length ? null : h('p', { class: 'mp-dim' }, 'Keine Abschnitte gewählt. Über »Übersicht anpassen« wieder einschalten.'))));
}

