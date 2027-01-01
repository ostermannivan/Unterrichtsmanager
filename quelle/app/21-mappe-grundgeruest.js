/* ---------- Mappe: Klassenübersicht im Stil einer Klassenmappe ---------- */
const MP_TABS = [['uebersicht', 'Übersicht'], ['schueler', 'Schüler'], ['noten', 'Noten'], ['striche', 'Strichliste'], ['erinnern', 'Erinnern'], ['sitzplan', 'Sitzplan'], ['listen', 'Eintragungslisten'], ['teams', 'Teams'], ['turniere', 'Turniere']];
const MP_EMBED = { noten: 'noten', erinnern: 'aufgaben' };
const MP_TOOLS = { heute: 'Stundenplan und Notizen', klassen: 'Klassenlisten', archiv: 'Sicherung', einst: 'Einstellungen', aufgaben: 'Aufgaben und Termine' };
const Mappe = {
  tab: Store.get('mappe.tab', 'uebersicht'), extra: null, root: null, ui: null, embedded: null,
  open(id) {
    /* Teams und Turniere gibt es nur im Unterricht */
    if (id === 'teams') { Mode.set('unterricht', 'teams'); return; }
    if (id === 'turniere') { tuOpenAdmin(); return; }
    if (id !== 'sitzplan') this.spEdit = false;
    if (id !== 'kursbuch') this.kbEdit = false;
    this.showSt = null; this.sub = null;
    if (id === 'striche') { Store.set('kb.view', 'hj'); id = 'kursbuch'; }
    if (id === 'listen') { this.sub = { kind: 'list' }; id = 'erinnern'; }
    if (MP_TABS.some((t) => t[0] === id)) { this.tab = id; this.extra = null; }
    else if (id === 'mappe') this.extra = null;
    else this.extra = id;
    Store.set('mappe.tab', this.tab);
    if (this.root) this.draw();
  },
  hideEmbedded() { const t = this.embedded; this.embedded = null; if (t && t.onHide) t.onHide(); },
  /* Eingebettete Seiten: eigene Ansichten oder ein Werkzeug */
  embed(box, id) {
    const views = { heute: wkView, papierkorb: trView, klarchiv: kmArchView, sdb: sdbView, abschluss: abView };
    if (views[id]) { this.hideEmbedded(); views[id](box); return; }
    if (id === 'klassen') { const c = curClass(); if (c && c.kind !== 'gruppe') { this.hideEmbedded(); kmNamen(box, c); return; } }
    if (id === 'stdplan') {
      this.embedTool(box, 'heute');
      const b = [...toolById.heute.root.querySelectorAll('.seg button')].find((x) => x.textContent.trim() === 'Stundenplan'); if (b && !b.classList.contains('on')) b.click();
      const hl = this.ui.main.querySelector('.km-hl'); if (hl) hl.replaceChildren(kmIco('back', 'Zurück zur Woche', () => this.open('heute')));
      const sg = b && b.closest('.seg'); if (sg) sg.classList.add('plan-only');
      return;
    }
    this.embedTool(box, id);
  },
  embedTool(box, id) {
    const t = toolById[id]; Shell.ensure(t);
    if (this.embedded !== t) this.hideEmbedded();
    box.replaceChildren(t.root); this.embedded = t; if (t.onShow) t.onShow();
  },
  create(root) {
    this.root = root;
    const side = h('aside', { class: 'mp-side' }), main = h('div', { class: 'mp-main' });
    root.append(h('div', { class: 'mp' }, side, main));
    this.ui = { side, main };
    bus.on('classes', () => this.drawSide());
    bus.on('class', () => { this.drawSide(); if (!this.extra && !MP_EMBED[this.tab] && this.tab !== 'turniere') this.drawMain(); });
    bus.on('vault', () => { if (!this.extra && ['uebersicht', 'schueler', 'sitzplan', 'teams'].includes(this.tab)) this.drawMain(); });
    bus.on('briefe', () => { if (!this.extra && ['uebersicht', 'striche'].includes(this.tab)) this.drawMain(); });
    bus.on('org', () => { if (!this.extra && this.tab === 'uebersicht') this.drawMain(); });
    bus.on('lesson', () => this.drawSide());
    this.draw();
  },
  draw() { this.drawSide(); this.drawMain(); },
  menu(anchor) {
    kmMenu(anchor, [
      { head: 'Klassendaten verwalten' },
      { icon: 'upload', label: 'Daten importieren (CSV)', fn: () => kmImport({ done: () => { Mappe.drawSide(); Mappe.drawMain(); } }) },
      { icon: 'box', label: 'Alle Klassen archivieren', fn: kmArchiveAll },
      { icon: 'trash', label: 'Papierkorb', fn: () => this.open('papierkorb') },
      { sep: true }, { head: 'Schuljahr' },
      { icon: 'grade', label: 'Halbjahr abschließen', fn: () => this.open('abschluss') },
      { icon: 'calweek', label: 'Neues Schuljahr beginnen', fn: neuesSchuljahr },
      { sep: true },
      { icon: 'trash', label: 'Alle Klassen löschen', danger: true, fn: kmDeleteAll }]);
  },
  nextLesson(c) {
    const now = new Date(), d = now.getDay() - 1, mins = now.getHours() * 60 + now.getMinutes();
    const nm = fold(c.name);
    for (let k = 0; k < 7; k++) {
      const day = (d + k) % 7, iso = wkAdd(wkIso(now), k); if (day < 0 || day > 4 || wkFrei(iso)) continue;
      for (let i = 0; i < S.plan.periods.length; i++) {
        const cell = lpCell(iso, i); if (!cell || fold(cell.klasse || '') !== nm) continue;
        const p = S.plan.periods[i], a = hm(p.start), b = hm(p.end);
        if (k === 0 && b != null && b <= mins) continue;
        const now0 = k === 0 && a != null && a <= mins;
        return { now: now0, txt: (now0 ? 'jetzt ' : k === 0 ? 'heute ' : k === 1 ? 'morgen ' : DAYS[day].slice(0, 2) + ' ') + p.label + '. Std' + (cell.fach ? ' ' + cell.fach : '') };
      }
    }
    return null;
  },
  /* Seitenleiste: Klassen (frei anzuordnen), Gruppen, Archiv, unten Woche, Aufgaben, Schüler | Sicherung, Einstellungen */
  drawSide() {
    const side = this.ui && this.ui.side; if (!side) return;
    /* Während eine Klasse gezogen wird, nicht neu zeichnen (z. B. durch den Abgleich) */
    if (this.sideDrag) { this.sideLater = true; return; }
    const top0 = (side.querySelector('.mp-classes') || {}).scrollTop || 0;
    const cur = curClass(), edit = !!this.sideEdit, aktZu = Store.get('side.akt', false), archOpen = Store.get('side.arch', false);
    const menuBtn = h('button', { type: 'button', class: 'mp-round', title: 'Menü', 'aria-label': 'Menü', onclick: (e) => this.menu(e.currentTarget) }, icon('menu', 22));
    const item = (c) => {
      const nl = this.nextLesson(c), i = S.classes.indexOf(c), grp = c.kind === 'gruppe', m = clsMod.get(c.id);
      const b = h('button', { type: 'button', class: 'mp-cls' + (cur && cur.id === c.id ? ' on' : '') + (grp ? '' : ' kl'), 'data-cid': c.id, onclick: () => { setClass(c.id); if (this.extra) { this.extra = null; this.drawMain(); } } },
        grp ? h('span', { class: 'mp-gico', style: `--c:${classColor(c, i)}` }, icon('group', 22)) : h('span', { class: 'mp-folder', style: `--c:${classColor(c, i)}` }),
        h('span', { class: 'mp-cls-t' }, h('b', mpClassLabel(c)), h('span', { class: 'mp-blue' }, (grp ? 'Gruppe' : 'SJ ' + schoolYear()) + ' | Schüler:innen: ' + c.students.length),
          nl && nl.now ? h('span', { class: 'mp-dim now' }, nl.txt) : grp ? h('span', { class: 'mp-dim' }, mpGroupFrom(c)) : null,
          m ? h('span', { class: 'mp-dim sd-mod' }, fmtStamp(m)) : null));
      /* Klassen: lange drücken und ziehen = verschieben, lange drücken und loslassen = Menü (wie bei iOS) */
      if (grp || edit) kmLongPress(b, () => kmClassMenu(b, c)); else sdLongDrag(b, () => kmClassMenu(b, c), () => this.sideOrder());
      return b;
    };
    const klassen = S.classes.filter((c) => c.kind !== 'gruppe'), gruppen = S.classes.filter((c) => c.kind === 'gruppe'), A = KA.all();
    const addBtn = (lab, fn) => h('button', { type: 'button', class: 'mp-addg sd-ib', title: lab, 'aria-label': lab, onclick: fn }, icon('plus', 17));
    const fold = (cls, label, open, n, key) => h('button', { type: 'button', class: cls, 'aria-expanded': String(open), onclick: () => { Store.set(key, !Store.get(key, false)); this.drawSide(); } },
      h('span', label), n ? h('small', String(n)) : null, h('i', { class: 'sd-chev' + (open ? ' open' : '') }, icon('right', 15)));
    const list = h('div', { class: 'mp-classes' + (aktZu ? ' akt-zu' : '') + (edit ? ' sd-editing' : '') },
      klassen.length ? klassen.map(item) : h('p', { class: 'mp-dim pad' }, 'Noch keine Klassen.'),
      h('div', { class: 'mp-sec row between' }, h('span', 'Gruppen'), addBtn('Gruppe hinzufügen', () => mpGroupDialog(null))),
      gruppen.length ? gruppen.map(item) : h('p', { class: 'mp-dim mp-gnote' }, 'Noch keine.'),
      fold('sd-fold sd-arch', 'Archivierte Klassen', archOpen, A.length, 'side.arch'),
      !archOpen ? null : A.length ? h('div', { class: 'sd-archl' }, A.map((x, i) => h('button', { type: 'button', class: 'mp-cls ka-side', onclick: (e) => kmArchMenu(e.currentTarget, x) },
        h('span', { class: 'mp-folder', style: `--c:${classColor(x.c, i)}` }),
        h('span', { class: 'mp-cls-t' }, h('b', mpClassLabel(x.c)), h('span', { class: 'mp-dim' }, (x.sj ? 'SJ ' + x.sj + ' · ' : '') + x.c.students.length + ' Schüler:innen'))))) : h('p', { class: 'mp-dim sd-none' }, 'Noch keine.'));
    /* Aktive Klassen: einklappbar, Reihenfolge per Griff */
    const aktFold = h('button', { type: 'button', class: 'sd-fold', 'aria-expanded': String(!aktZu), 'aria-label': aktZu ? 'Aktive Klassen einblenden' : 'Aktive Klassen einklappen', onclick: () => { Store.set('side.akt', !aktZu); this.drawSide(); } },
      h('span', 'Aktive Klassen'), aktZu && klassen.length ? h('small', String(klassen.length)) : null, h('i', { class: 'sd-chev' + (aktZu ? '' : ' open') }, icon('right', 15)));
    const tools = h('span', { class: 'sd-tools' }, klassen.length > 1 && !aktZu ? h('button', { type: 'button', class: 'mp-addg sd-ib sd-edit' + (edit ? ' on' : ''), title: edit ? 'Fertig' : 'Reihenfolge ändern', 'aria-label': edit ? 'Fertig' : 'Reihenfolge ändern', 'aria-pressed': String(edit), onclick: () => { this.sideEdit = !edit; this.drawSide(); } }, icon(edit ? 'check' : 'reorder', 16)) : null);
    const footBtn = ([id, ic, l, aria]) => h('button', { type: 'button', class: 'mp-foot-btn' + (this.extra === id ? ' on' : '') + (id === 'archiv' && bkDue() ? ' sd-due' : ''), title: aria, 'aria-label': aria, onclick: () => this.open(id) }, icon(ic, 22), h('small', l));
    const foot = h('div', { class: 'mp-foot sd-foot' },
      h('div', { class: 'sd-pill' }, [['heute', 'calweek', 'Woche', 'Wochenansicht'], ['aufgaben', 'todo', 'Aufgaben', 'Aufgaben und Termine'], ['sdb', 'cap', 'Schüler', 'Schülerdatenbank']].map(footBtn)),
      h('div', { class: 'sd-pill' }, [['archiv', 'cloudup', 'Sicherung', 'Sicherung'], ['einst', 'gear', 'Einstellungen', 'Einstellungen']].map(footBtn)));
    side.replaceChildren(
      h('div', { class: 'mp-side-top' }, menuBtn, h('span', { class: 'mp-side-title' }, 'Meine Klassen'), h('span', { class: 'sd-topr' }, kmIco('search', 'Suche', () => kmSearch()), kmIco('folderplus', 'Neue Klasse', () => mpAddClass()))),
      h('div', { class: 'mp-sec row between sd-sec' }, aktFold, tools), list, foot);
    list.scrollTop = top0;
    const on = list.querySelector('.mp-cls.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    if (!edit) return;
    /* Reihenfolge ändern: Klassen am Griff ziehen */
    list.classList.add('sd-editing');
    const rows = () => [...list.querySelectorAll('.mp-cls.kl')];
    rows().forEach((row) => {
      row.append(h('span', { class: 'sd-grip', 'aria-label': 'Zum Verschieben ziehen', title: 'Zum Verschieben ziehen' }, icon('grip', 16)));
      row.addEventListener('click', (e) => { e.stopImmediatePropagation(); e.preventDefault(); }, true);
    });
    list.append(h('button', { type: 'button', class: 'sd-abc', onclick: () => { Store.set('cls.manual', false); clsSort(); save('classes'); bus.emit('classes'); this.sideEdit = false; this.drawSide(); toast('Klassen sind wieder alphabetisch sortiert.'); } }, 'Alphabetisch sortieren'));
    list.querySelectorAll('.sd-grip').forEach((grip) => {
      grip.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation(); grip.setPointerCapture(e.pointerId);
        const d = sdDrag(grip.closest('.mp-cls'), e.clientY), move = (ev) => d.move(ev.clientY);
        const up = () => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); d.drop(() => this.sideOrder()); };
        grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
      });
    });
  },
  /* Reihenfolge der Klassen aus der Seitenleiste übernehmen */
  sideOrder() {
    const list = this.ui && this.ui.side && this.ui.side.querySelector('.mp-classes'); if (!list) return;
    const kl = [...list.querySelectorAll('.mp-cls.kl')].map((r) => S.classes.find((c) => c.id === r.dataset.cid)).filter(Boolean);
    S.classes = kl.concat(S.classes.filter((c) => !kl.includes(c))); Store.set('cls.manual', true); save('classes'); bus.emit('classes');
  },
  drawMain() { this.drawPage(); this.drawHead(); this.enterPage(); },
  /* Kopfzeile mit Reitern und die Seite (Klasse, Werkzeug oder Übersicht) */
  drawPage() {
    const main = this.ui && this.ui.main; if (!main) return;
    const c = curClass(), more = !this.extra && MP_MORE.includes(this.tab);
    const tabs = h('div', { class: 'mp-tabs', role: 'tablist' }, MP_TABS.filter(([v]) => !MP_MORE.includes(v)).map(([v, l]) => {
      const on = !this.extra && !more && this.tab === v;
      return h('button', { type: 'button', role: 'tab', 'aria-selected': String(on), class: 'mp-tab' + (on ? ' on' : ''), onclick: () => this.open(v) }, l);
    }));
    const hl = h('div', { class: 'km-hl' }), hr = h('div', { class: 'km-hr' });
    if (this.extra) {
      const box = h('div', { class: 'mp-embed km-embed' });
      hl.append(kmIco('back', 'Zurück', () => { this.extra = null; this.draw(); }));
      hr.append(kmToolsBtn(c));
      main.replaceChildren(h('div', { class: 'mp-head km-head' }, hl, tabs, hr), h('div', { class: 'km-xtitle' }, kmPageTitle(MP_TOOLS[this.extra] || '', this.extra === 'klassen' ? c : null)), box);
      this.embed(box, this.extra); return;
    }
    if (more) { hl.append(kmIco('back', 'Zur Übersicht', () => this.open('uebersicht'))); hr.append(kmToolsBtn(c)); }
    const body = h('div', { class: 'mp-body km-body' + (more ? ' km-more' : '') });
    main.replaceChildren(h('div', { class: 'mp-head km-head' }, hl, tabs, hr), body);
    this.hl = hl; this.hr = hr; this.stud = null;
    if (this.tab === 'noten' && c && Vault.open() && Store.get('km.nview', 'faecher') === 'tabelle') { kmNotenTabelle(body, c); return; }
    this.hideEmbedded();
    if (this.tab === 'turniere') { Turnier.admin(body); kmEnsureTitle(body, null); return; }
    if (!c) { body.append(h('div', { class: 'mp-empty' }, h('div', { class: 'mp-book' }, icon('folder', 54)), h('h2', 'Bitte wähle links eine Klasse aus')), h('div', { class: 'mp-scroll tg-solo' }, kmTagWidget(), kmAufgWidget(null))); return; }
    if (this.tab !== 'uebersicht' && !Vault.open()) { body.append(vaultGate('Die Mappe')); return; }
    const fn = { uebersicht: kmUebersicht, schueler: kmSchueler, noten: kmNoten, kursbuch: kmKursbuch, erinnern: kmErinnern, sitzplan: mpSitzplan, teams: mpTeams }[this.tab] || kmUebersicht;
    fn(body, c);
    if (more) kmEnsureTitle(body, c);
  },
  /* Sitzplan, Teams, Turniere und Werkzeuge als Vollbild mit X; sonst Seitenleiste ein/aus und Teilen */
  drawHead() {
    const main = this.ui && this.ui.main, head = main && main.querySelector(':scope > .km-head'); if (!head) return;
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
  },
  /* Neue Seiten blenden weich ein, statt hart zu wechseln */
  enterPage() {
    const c = curClass(), key = (this.tab || '') + '|' + (this.extra || '') + '|' + (c ? c.id : '');
    if (key === this.pageKey) return;
    const first = !this.pageKey; this.pageKey = key;
    const main = this.ui && this.ui.main;
    if (!first && main) [...main.children].filter((x) => !x.classList.contains('km-head')).forEach((el) => kmEnter(el));
  },
};
registerTool({
  id: 'mappe', name: 'Mappe', icon: 'folder', group: 'orga',
  create(root) { Mappe.create(root); },
  onShow() { if (Mappe.root) Mappe.draw(); },
  onHide() { Mappe.hideEmbedded(); },
});

function mpCard(title, rows, more) { return h('section', { class: 'mp-group' }, h('div', { class: 'row between' }, h('h3', { class: 'mp-gt' }, title), more || null), h('div', { class: 'mp-list' }, rows)); }
function mpRow(ic, title, sub, onclick, right) {
  return h(onclick ? 'button' : 'div', { type: onclick ? 'button' : null, class: 'mp-row', onclick }, h('span', { class: 'mp-ric' }, typeof ic === 'string' ? icon(ic, 24) : ic), h('span', { class: 'mp-rt' }, h('b', title), sub ? h('span', { class: 'mp-blue' }, sub) : null), right || null, onclick ? h('span', { class: 'mp-chev' }, icon('right', 18)) : null);
}


/* Einschätzung als fünf Punkte zum Antippen */
function dots(v, onset, label) {
  const el = h('span', { class: 'mp-dots', role: 'radiogroup', 'aria-label': label });
  const paint = (x) => el.replaceChildren(...[1, 2, 3, 4, 5].map((k) => h('button', { type: 'button', class: 'mp-dot' + (k <= x ? ' on' : ''), title: label + ': ' + k + ' von 5', 'aria-label': label + ' ' + k, onclick: (e) => { e.stopPropagation(); const nv = k === x ? 0 : k; onset(nv); paint(nv || 0); } })));
  paint(v || 0); return el;
}
const ST_HINT = '1 = eher schwach, 5 = sehr stark. Leer zählt als mittel. Die Werte bleiben in der Mappe: Sie erscheinen nirgends an der Tafel, auch nicht als Reihenfolge in den Teams.';

/* ---------- Gruppen aus mehreren Klassen (z. B. Sport) ---------- */
function mpFromName(s) { const oc = s.from && S.classes.find((x) => x.id === s.from[0]); return oc ? 'aus ' + oc.name : ''; }
function mpGroupFrom(c) { const n = [...new Set(c.students.map((s) => s.from && S.classes.find((x) => x.id === s.from[0])).filter(Boolean).map((x) => x.name))]; return n.length ? 'aus ' + n.join(', ') : 'eigene Namensliste'; }
async function mpGroupDialog(g) {
  const src = S.classes.filter((c) => c.kind !== 'gruppe' && c.students.length);
  if (!src.length) return toast('Zuerst eine Klasse mit Namen anlegen.');
  const key = (cid, sid) => cid + '|' + sid, picked = new Set();
  if (g) g.students.forEach((s) => { if (s.from) picked.add(key(s.from[0], s.from[1])); });
  const name = h('input', { class: 'inp', value: g ? g.name : '', placeholder: 'z. B. Sport 9 Jungen', 'aria-label': 'Name der Gruppe' });
  const cnt = h('b');
  const upd = () => { cnt.textContent = picked.size + ' ausgewählt'; };
  const box = h('div', { class: 'mp-gpick' }, src.map((c) => {
    const chips = c.students.map((s) => { const k = key(c.id, s.id), b = h('button', { type: 'button', class: 'chip' + (picked.has(k) ? ' on' : '') }, s.name); b.onclick = () => { if (picked.has(k)) picked.delete(k); else picked.add(k); b.classList.toggle('on', picked.has(k)); upd(); }; return b; });
    const all = h('button', { type: 'button', class: 'btn small', onclick: () => { const every = c.students.every((s) => picked.has(key(c.id, s.id))); c.students.forEach((s, i) => { const k = key(c.id, s.id); if (every) picked.delete(k); else picked.add(k); chips[i].classList.toggle('on', !every); }); upd(); } }, 'alle');
    return h('details', { class: 'mp-gcls', open: g ? c.students.some((s) => picked.has(key(c.id, s.id))) : src.length < 3 }, h('summary', h('b', c.name), h('span', { class: 'mp-dim' }, c.students.length + ' Namen'), all), h('div', { class: 'chips' }, chips));
  }));
  upd();
  const buttons = [{ label: 'Abbrechen', value: false }, { label: g ? 'Speichern' : 'Gruppe anlegen', value: true, primary: true }];
  if (g) buttons.unshift({ label: 'Gruppe löschen', value: 'del', danger: true });
  const ok = await Dialog.open({ title: g ? 'Gruppe bearbeiten' : 'Neue Gruppe', wide: true, body: [h('div', { class: 'tu-f' }, h('span', 'Name'), name), h('div', { class: 'row between' }, h('span', { class: 'mp-dim' }, 'Namen aus den Klassen antippen.'), cnt), box], buttons });
  if (ok === 'del') {
    if (!(await Dialog.confirm('Die Gruppe »' + g.name + '« löschen? Die Klassen und ihre Noten bleiben erhalten.', 'Löschen', true))) return;
    trPut('klasse', g.name, 'Gruppe', { c: g, notes: S.notes[g.id] || null }); S.classes = S.classes.filter((x) => x !== g); save('classes'); if (S.currentClass === g.id) setClass(S.classes[0] ? S.classes[0].id : null); bus.emit('classes'); Mappe.draw(); return;
  }
  if (!ok) return;
  if (!picked.size && !(g && g.students.some((s) => !s.from))) return toast('Keine Namen ausgewählt.');
  const keep = g ? g.students.filter((s) => !s.from) : [], old = {};
  if (g) g.students.forEach((s) => { if (s.from) old[key(s.from[0], s.from[1])] = s; });
  const studs = [];
  src.forEach((c) => c.students.forEach((s) => { const k = key(c.id, s.id); if (!picked.has(k)) return; const o = old[k]; studs.push(o ? Object.assign(o, { name: s.name }) : { id: uid(), name: s.name, from: [c.id, s.id] }); }));
  const nm = name.value.trim() || 'Gruppe ' + (S.classes.filter((x) => x.kind === 'gruppe').length + 1);
  if (g) { g.name = nm; g.students = [...studs, ...keep]; }
  else { g = { id: uid(), name: nm, kind: 'gruppe', students: studs }; S.classes.push(g); }
  save('classes'); bus.emit('classes'); setClass(g.id); Mappe.draw();
}

/* ---------- Teams und Partner (mit Stärken, nur in der Mappe sichtbar) ---------- */
/* ---------- Teams: Wer ist da? Wie viele Teams? Dann Farben verteilen (wie bei Teamshake) ---------- */
function mpTeams(body, c) {
  const st = Object.assign({ kind: 'sp', mode: 'count', n: 4, balance: true, pairs: 'gemischt' }, Store.get('mp.teams', {}));
  const saveSt = () => Store.set('mp.teams', st);
  const byId = (id) => c.students.find((s) => s.id === id);
  let res = Store.get('mp.teams.res', null);
  if (!res || res.cid !== c.id || res.day !== Zufall.today()) res = null;
  let teams = res ? res.teams.map((t) => t.map(byId).filter(Boolean).map((s) => ({ id: s.id, name: s.name }))) : null, pick = null;
  const keep = () => Store.set('mp.teams.res', teams ? { cid: c.id, day: Zufall.today(), teams: teams.map((t) => t.map((p) => p.id)) } : null);
  const ab = new Set(Zufall.absentOf(c.id)), out = new Set(Zufall.outOf(c.id));
  const saveDay = () => Zufall.setDay(c.id, ab, out);
  const stateOf = (id) => (ab.has(id) ? 'fehlt' : out.has(id) ? 'raus' : 'da');

  /* 1. Anwesenheit */
  const counts = h('div', { class: 'ts-counts' });
  const paintCounts = () => counts.replaceChildren(
    h('span', { class: 'ts-pill da' }, h('i'), (c.students.length - ab.size - out.size) + ' dabei'),
    h('span', { class: 'ts-pill fehlt' }, h('i'), ab.size + (ab.size === 1 ? ' fehlt' : ' fehlen')),
    h('span', { class: 'ts-pill raus' }, h('i'), out.size + (out.size === 1 ? ' kann nicht mitmachen' : ' können nicht mitmachen')));
  const tile = (s) => {
    const b = h('button', { type: 'button', class: 'ts-tile' });
    const paint = () => { const z = stateOf(s.id); b.className = 'ts-tile ' + z; b.replaceChildren(avatar(s.name, 40), h('span', { class: 'ts-tn' }, h('b', s.name), h('small', z === 'fehlt' ? 'fehlt' : z === 'raus' ? 'macht nicht mit' : 'dabei')), ...(z === 'raus' ? [h('span', { class: 'ts-badge' }, '🩹')] : [])); };
    b.onclick = () => { const z = stateOf(s.id); if (z === 'da') ab.add(s.id); else if (z === 'fehlt') { ab.delete(s.id); out.add(s.id); } else out.delete(s.id); paint(); paintCounts(); paintInfo(); saveDay(); };
    paint(); return b;
  };
  const tiles = h('div', { class: 'ts-tiles' }, c.students.map(tile));
  const attend = h('section', { class: 'mp-group' },
    h('div', { class: 'row between wrap' }, h('h3', { class: 'mp-gt' }, 'Wer ist heute dabei?'), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => { ab.clear(); out.clear(); saveDay(); Mappe.drawMain(); } }, icon('check', 18), 'Alle da'))),
    h('div', { class: 'mp-list ts-box' }, counts, tiles, h('p', { class: 'mp-dim ts-hint' }, 'Antippen wechselt: dabei → fehlt → kann nicht mitmachen (zum Beispiel verletzt oder krank). Gilt für heute.')));
  paintCounts();

  /* 2. Einteilung */
  const info = h('span', { class: 'ts-info' });
  const nPlay = () => c.students.length - ab.size - out.size;
  const groupsFor = (n) => (st.mode === 'pairs' ? Math.floor(n / 2) || 1 : st.mode === 'size' ? Math.max(1, Math.round(n / st.n)) : st.n);
  const paintInfo = () => { const n = nPlay(), g = Math.min(groupsFor(n), Math.max(1, n)), lo = Math.floor(n / g), hi = Math.ceil(n / g); info.textContent = n < 2 ? 'Zu wenige Mitspieler' : g + (st.mode === 'pairs' ? (g === 1 ? ' Paar' : ' Paare') : g === 1 ? ' Team' : ' Teams') + ' mit ' + (lo === hi ? lo : lo + ' bis ' + hi) + ' Personen'; };
  const n = stepper(st.n, 2, 16, (v) => { st.n = v; saveSt(); paintInfo(); }, (v) => (st.mode === 'size' ? v + ' pro Team' : v + ' Teams'));
  const modeSeg = seg([['count', 'Anzahl Teams'], ['size', 'Teamgröße'], ['pairs', 'Partner']], st.mode, (v) => { st.mode = v; saveSt(); n.hidden = v === 'pairs'; pairSeg.hidden = v !== 'pairs'; n.set(st.n); n.querySelector('output').textContent = v === 'size' ? st.n + ' pro Team' : st.n + ' Teams'; paintInfo(); });
  const pairSeg = seg([['gemischt', 'stark mit schwach'], ['aehnlich', 'ähnlich stark']], st.pairs, (v) => { st.pairs = v; saveSt(); }); pairSeg.hidden = st.mode !== 'pairs'; n.hidden = st.mode === 'pairs';
  paintInfo();
  const build = () => {
    const ppl = presentPeople(c, st.kind); if (ppl.length < 2) return toast('Es braucht mindestens zwei, die mitspielen.');
    const g = st.mode === 'pairs' ? Math.ceil(ppl.length / 2) : st.mode === 'size' ? Math.max(1, Math.round(ppl.length / st.n)) : st.n;
    teams = makeTeams(ppl, g, { balance: st.balance && Vault.open(), pairs: st.mode === 'pairs' ? st.pairs : null }).map((t) => t.map((p) => ({ id: p.id, name: p.name })));
    pick = null; keep(); show(); resBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (st.balance && !hasStrength(c, st.kind)) toast('Noch keine Einschätzungen eingetragen: unter »Schüler« → »Einschätzungen«.', 4200);
  };
  const ctr = h('section', { class: 'mp-group' }, h('h3', { class: 'mp-gt' }, 'Einteilung'),
    h('div', { class: 'mp-list mp-tctl' },
      h('div', { class: 'row wrap' }, modeSeg, n, pairSeg, info),
      h('div', { class: 'row wrap' }, toggle('Ausgewogen', st.balance, (v) => { st.balance = v; saveSt(); }, 'mpBal'), h('span', { class: 'mp-dim' }, 'nach Einschätzung'), seg([['sp', 'Sport'], ['al', 'Allgemein']], st.kind, (v) => { st.kind = v; saveSt(); })),
      h('button', { type: 'button', class: 'btn primary big ts-go', onclick: build }, icon('shuffle', 24), teams ? 'Neu mischen' : 'Teams bilden'),
      h('p', { class: 'mp-dim' }, 'Die Einschätzungen wirken nur im Hintergrund. Teams an der Tafel und beim Auslosen nutzen dieselbe Einstellung, zeigen aber nie Werte.')));

  /* 3. Ergebnis */
  const resBox = h('section', { class: 'mp-group' });
  const show = () => {
    if (!teams) { resBox.replaceChildren(); return; }
    const outNames = c.students.filter((s) => out.has(s.id)).map((s) => s.name);
    const grid = h('div', { class: 'mp-teams' }, teams.map((t, i) => {
      const b = BAND[i % BAND.length];
      return h('div', { class: 'mp-team', style: `--c:${b[2]};--tink:${bandInk(b[0])}`, onclick: () => { if (pick && pick.t !== i) { teams[pick.t].splice(pick.i, 1); teams[i].push(pick.p); pick = null; keep(); show(); } } },
        h('div', { class: 'mp-team-h' }, h('b', 'Team ' + b[1]), h('span', String(t.length))),
        h('ul', t.map((p, j) => h('li', { class: pick && pick.p === p ? 'pick' : '', onclick: (e) => { e.stopPropagation(); if (pick && pick.p === p) pick = null; else if (pick && pick.t !== i) { const q = teams[pick.t][pick.i]; teams[pick.t][pick.i] = p; teams[i][j] = q; pick = null; keep(); } else pick = { t: i, i: j, p }; show(); } }, avatar(p.name, 30), h('span', p.name)))));
    }));
    resBox.replaceChildren(h('div', { class: 'row between wrap' }, h('h3', { class: 'mp-gt' }, 'Teams'), h('div', { class: 'row wrap' },
      h('button', { type: 'button', class: 'btn', onclick: build }, icon('shuffle', 20), 'Neu mischen'),
      h('button', { type: 'button', class: 'btn', onclick: () => { teamsPublish(c, teams, st.kind); Store.set('sitz.show', null); Mode.set('unterricht', 'teams'); } }, icon('show', 20), 'An der Tafel zeigen'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => tuQuickStart(c, teams.map((t) => t.map((p) => uName(p)))) }, icon('trophy', 20), 'Turnier starten'))),
      grid,
      ...(outNames.length ? [h('p', { class: 'mp-dim mp-note' }, '🩹 Machen heute nicht mit: ' + outNames.join(', '))] : []));
  };
  show();
  body.append(h('div', { class: 'mp-scroll' }, mpTitle(c, c.kind === 'gruppe' ? h('button', { type: 'button', class: 'btn small', onclick: () => mpGroupDialog(c) }, icon('edit', 18), 'Gruppe bearbeiten') : null),
    c.students.length ? [attend, ctr, resBox] : h('p', { class: 'mp-dim' }, 'Hier stehen noch keine Namen.')));
}


/* Eine Klasse in der Seitenleiste ziehen: die Zeile folgt dem Finger, die anderen gleiten zur Seite.
   Die Liste selbst wird erst nach dem Loslassen umgestellt, dadurch ruckelt nichts */
function sdDrag(row, y0) {
  const list = row.parentNode, R = [...list.querySelectorAll('.mp-cls.kl')], i = R.indexOf(row), s0 = list.scrollTop;
  const H = R.map((r) => r.offsetHeight), T = R.map((r) => r.offsetTop), box = list.getBoundingClientRect();
  let y = y0, to = i, raf = 0, moved = false;
  Mappe.sideDrag = true; row.classList.add('sd-drag'); list.classList.add('sd-sorting');
  const place = () => {
    const dy = clamp(y - y0 + list.scrollTop - s0, T[0] - T[i] - 12, T[R.length - 1] + H[R.length - 1] - T[i] - H[i] + 12), a = T[i] + dy, z = a + H[i];
    row.style.transform = `translate3d(0,${dy}px,0) scale(1.02)`;
    let n = i;
    for (let k = i + 1; k < R.length && z > T[k] + H[k] / 2; k++) n = k;
    for (let k = i - 1; k >= 0 && a < T[k] + H[k] / 2; k--) n = k;
    if (n === to) return;
    to = n; R.forEach((r, k) => { if (r !== row) r.style.transform = k > i && k <= to ? `translate3d(0,${-H[i]}px,0)` : k < i && k >= to ? `translate3d(0,${H[i]}px,0)` : ''; });
  };
  /* Am oberen und unteren Rand rollt die Liste mit */
  const tick = () => {
    const up = box.top + 44 - y, dn = y - (box.bottom - 44), v = up > 0 ? -Math.min(up, 44) / 5 : dn > 0 ? Math.min(dn, 44) / 5 : 0, was = list.scrollTop;
    if (v && moved) list.scrollTop = was + v;
    place(); raf = v && moved && list.scrollTop !== was ? requestAnimationFrame(tick) : 0;
  };
  return {
    move(ny) { y = ny; moved = true; if (!raf) raf = requestAnimationFrame(tick); },
    drop(done) {
      cancelAnimationFrame(raf); place();
      const dy = to > i ? H.slice(i + 1, to + 1).reduce((a, b) => a + b, 0) : -H.slice(to, i).reduce((a, b) => a + b, 0);
      row.classList.add('sd-settle'); row.style.transform = `translate3d(0,${dy}px,0)`;
      setTimeout(() => {
        list.classList.remove('sd-sorting'); row.classList.remove('sd-lift', 'sd-drag', 'sd-settle'); R.forEach((r) => { r.style.transform = ''; });
        if (to > i) R[to].after(row); else if (to < i) R[to].before(row);
        const late = Mappe.sideLater; Mappe.sideDrag = Mappe.sideLater = false;
        if (to !== i) done(); else if (late) Mappe.drawSide();
      }, 220);
    },
  };
}
/* Langes Drücken auf eine Klasse: hebt sie an. Ziehen verschiebt sie, Loslassen ohne Ziehen öffnet das Menü */
function sdLongDrag(row, onMenu, onDrop) {
  let st = null, eat = false;
  const move = (e) => {
    if (!st || e.pointerId !== st.id) return;
    if (!st.armed) { if (Math.hypot(e.clientX - st.x, e.clientY - st.y) > 8) { clearTimeout(st.t); off(); st = null; } return; }
    e.preventDefault();
    if (!st.drag) { if (Math.abs(e.clientY - st.y) < 5) return; st.drag = sdDrag(row, st.y + Math.sign(e.clientY - st.y) * 5); }
    st.drag.move(e.clientY);
  };
  const end = (e) => {
    if (!st || (e && e.pointerId !== st.id)) return; clearTimeout(st.t); off();
    const s = st; st = null;
    if (!s.drag) row.classList.remove('sd-lift');
    if (!s.armed) return;
    eat = true; setTimeout(() => { eat = false; }, 400);
    if (s.drag) s.drag.drop(onDrop); else if (!e || e.type !== 'pointercancel') onMenu();
  };
  const off = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); };
  row.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || st || Mappe.sideDrag) return;
    st = { id: e.pointerId, x: e.clientX, y: e.clientY, armed: false, drag: null };
    st.t = setTimeout(() => { if (!st) return; st.armed = true; row.classList.add('sd-lift'); if (navigator.vibrate) navigator.vibrate(10); }, 450);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  });
  /* Während des Ziehens nicht die Liste rollen */
  row.addEventListener('touchmove', (e) => { if (st && st.armed) e.preventDefault(); }, { passive: false });
  row.addEventListener('click', (e) => { if (eat) { e.stopImmediatePropagation(); e.preventDefault(); eat = false; } }, true);
  row.addEventListener('contextmenu', (e) => { e.preventDefault(); if (st && st.drag) return; if (st) { clearTimeout(st.t); off(); st = null; row.classList.remove('sd-lift'); } onMenu(); });
}
