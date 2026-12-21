/* ---------- v40: Rückmeldungen vom 20.12. morgens ---------- */

/* Sitzplan-Karten: oben fett der Vorname, darunter in einer Zeile der Nachname */
spCardEl = function (s, col) {
  const n = kmName(s);
  return h('div', { class: 'sp-card', 'data-id': s.id, style: `--c:${col};--ci:${spInk(col)}` }, h('b', initials(s.name)),
    h('span', { class: 'sp-nm' }, h('i', n.first || n.last), n.first ? h('em', n.last) : null));
};

/* Notizen: Fach wählbar, sonst allgemein */
function kmFachSel(C, cur) {
  const sel = h('select', { class: 'inp', id: 'noteFach' }, h('option', { value: '' }, 'Allgemein'), (C ? C.faecher : []).map((F) => h('option', { value: F.name }, F.name)));
  sel.value = cur || ''; return sel;
}
async function spNoteDialog(s, e, C, F0) {
  const ta = h('textarea', { class: 'inp', rows: 4, id: 'spNote', 'data-focus': '', placeholder: 'Notiz' }, e ? e.text || '' : '');
  const fs = kmFachSel(C, e ? e.fach || '' : F0 ? F0.name : '');
  const ok = await Dialog.open({ title: 'Notiz zu ' + kmShowName(s), body: [ta, h('label', { class: 'field' }, h('span', 'Fach'), fs)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Sichern', value: true, primary: true }] });
  return ok ? { t: ta.value.trim(), fach: fs.value } : null;
}

/* Töne: auf dem iPad auch ohne Mikrofon und bei Stummschalter hörbar, Ton erst nach dem Aufwecken abspielen */
(() => {
  const setSession = () => { try { const t = typeof MicSession !== 'undefined' && MicSession.n ? 'play-and-record' : 'playback'; if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch (e) { /* älteres iPadOS */ } };
  const orig = Snd.play.bind(Snd), uo = Snd.unlock.bind(Snd);
  Snd.unlock = function () { setSession(); return uo(); };
  Snd.play = function (name) {
    const c = this.unlock();
    if (c && c.state !== 'running' && c.resume) { c.resume().then(() => orig(name)).catch(() => orig(name)); return; }
    orig(name);
  };
  const first = () => { Snd.unlock(); document.removeEventListener('pointerdown', first, true); };
  document.addEventListener('pointerdown', first, true);
})();

/* Beschreibung beim Darüberfahren (Maus oder Apple Pencil) für Symbole ohne Text */
(() => {
  let tip = null, timer = null, cur = null;
  const hide = () => { clearTimeout(timer); timer = null; if (tip) tip.remove(); tip = null; if (cur && cur.dataset.tipT) { cur.title = cur.dataset.tipT; delete cur.dataset.tipT; } cur = null; };
  const labelOf = (el) => el.dataset.tipT || el.getAttribute('title') || el.getAttribute('aria-label') || '';
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const el = e.target.closest && e.target.closest('button, [role="button"], .ibtn, .km-ico');
    if (!el || el === cur) return;
    hide();
    if (el.textContent.trim().length > 2) return;
    const t = labelOf(el); if (!t) return;
    cur = el; if (el.title) { el.dataset.tipT = el.title; el.removeAttribute('title'); }
    timer = setTimeout(() => {
      if (!cur || !cur.isConnected) return;
      tip = h('div', { class: 'hv-tip', role: 'tooltip' }, t); document.body.append(tip);
      const r = cur.getBoundingClientRect(), w = tip.offsetWidth, hh = tip.offsetHeight;
      let top = r.bottom + 8; if (top + hh > innerHeight - 6) top = r.top - hh - 8;
      tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = top + 'px';
    }, 350);
  }, true);
  document.addEventListener('pointerout', (e) => { if (cur && (!e.relatedTarget || !cur.contains(e.relatedTarget))) hide(); }, true);
  document.addEventListener('pointerdown', hide, true);
  window.addEventListener('scroll', hide, true);
})();

/* ---------- Teams und Partner gehören in den Unterricht ---------- */
BAND.push(['dunkelblau', 'Dunkelblau', '#1E3A8A'], ['oliv', 'Oliv', '#6B7A1F'], ['bordeaux', 'Bordeaux', '#8E1B3A']);
const TM_MAX = 15;
function tmSetup(box, c, done) {
  const st = Object.assign({ kind: 'sp', mode: 'count', n: 4, balance: true, pairs: 'gemischt' }, Store.get('mp.teams', {}));
  if (st.n > TM_MAX) st.n = TM_MAX;
  const saveSt = () => Store.set('mp.teams', st);
  const ab = new Set(Zufall.absentOf(c.id)), out = new Set(Zufall.outOf(c.id));
  const saveDay = () => Zufall.setDay(c.id, ab, out);
  const stateOf = (id) => (ab.has(id) ? 'fehlt' : out.has(id) ? 'raus' : 'da');
  const counts = h('div', { class: 'ts-counts' });
  const nPlay = () => c.students.length - ab.size - out.size;
  const info = h('span', { class: 'ts-info' });
  const groupsFor = (n) => (st.mode === 'pairs' ? Math.floor(n / 2) || 1 : st.mode === 'size' ? Math.max(1, Math.round(n / st.n)) : st.n);
  const paintInfo = () => { const n = nPlay(), g = Math.min(groupsFor(n), Math.max(1, n)), lo = Math.floor(n / g), hi = Math.ceil(n / g); info.textContent = n < 2 ? 'Zu wenige dabei' : g + (st.mode === 'pairs' ? (g === 1 ? ' Paar' : ' Paare') : g === 1 ? ' Team' : ' Teams') + ' mit ' + (lo === hi ? lo : lo + ' bis ' + hi) + ' Personen'; };
  const paintCounts = () => counts.replaceChildren(
    h('span', { class: 'ts-pill da' }, h('i'), nPlay() + ' dabei'),
    h('span', { class: 'ts-pill fehlt' }, h('i'), ab.size + (ab.size === 1 ? ' fehlt' : ' fehlen')),
    h('span', { class: 'ts-pill raus' }, h('i'), out.size + (out.size === 1 ? ' kann nicht mitmachen' : ' können nicht mitmachen')));
  const o = KM_SOPT();
  const tile = (s) => {
    const b = h('button', { type: 'button', class: 'ts-tile' });
    const paint = () => { const z = stateOf(s.id); b.className = 'ts-tile ' + z; b.replaceChildren(avatar(s.name, 40), h('span', { class: 'ts-tn' }, h('b', kmShowName(s, o)), h('small', z === 'fehlt' ? 'fehlt' : z === 'raus' ? 'macht nicht mit' : 'dabei'))); };
    b.onclick = () => { const z = stateOf(s.id); if (z === 'da') ab.add(s.id); else if (z === 'fehlt') { ab.delete(s.id); out.add(s.id); } else out.delete(s.id); paint(); paintCounts(); paintInfo(); saveDay(); };
    paint(); return b;
  };
  const tiles = h('div', { class: 'ts-tiles' }, kmSorted(c, o).map(tile));
  paintCounts();
  const n = stepper(st.n, 2, TM_MAX, (v) => { st.n = v; saveSt(); paintInfo(); }, (v) => (st.mode === 'size' ? v + ' pro Team' : v + ' Teams'));
  const pairSeg = seg([['gemischt', 'Gemischt'], ['aehnlich', 'Ähnlich']], st.pairs, (v) => { st.pairs = v; saveSt(); });
  const modeSeg = seg([['count', 'Anzahl Teams'], ['size', 'Teamgröße'], ['pairs', 'Partner']], st.mode, (v) => { st.mode = v; saveSt(); n.hidden = v === 'pairs'; pairSeg.hidden = v !== 'pairs'; paintInfo(); });
  pairSeg.hidden = st.mode !== 'pairs'; n.hidden = st.mode === 'pairs';
  paintInfo();
  const build = () => {
    const ppl = presentPeople(c, st.kind); if (ppl.length < 2) return toast('Es braucht mindestens zwei, die mitmachen.');
    const g = Math.min(st.mode === 'pairs' ? Math.ceil(ppl.length / 2) : st.mode === 'size' ? Math.max(1, Math.round(ppl.length / st.n)) : st.n, st.mode === 'pairs' ? 99 : TM_MAX);
    const teams = makeTeams(ppl, g, { balance: st.balance && Vault.open(), pairs: st.mode === 'pairs' ? st.pairs : null }).map((t) => t.map((p) => ({ id: p.id, name: p.name })));
    teamsPublish(c, teams, st.kind); Store.set('mp.teams.res', { cid: c.id, day: Zufall.today(), teams: teams.map((t) => t.map((p) => p.id)) }); done();
  };
  box.replaceChildren(h('div', { class: 'tm-setup' },
    h('section', { class: 'mp-group' }, h('div', { class: 'row between wrap' }, h('h3', { class: 'mp-gt' }, 'Wer ist heute dabei?'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { ab.clear(); out.clear(); saveDay(); tmSetup(box, c, done); } }, icon('check', 18), 'Alle da')),
      h('div', { class: 'mp-list ts-box' }, counts, tiles)),
    h('section', { class: 'mp-group' }, h('h3', { class: 'mp-gt' }, 'Einteilung'),
      h('div', { class: 'mp-list mp-tctl' },
        h('div', { class: 'row wrap' }, modeSeg, n, pairSeg, info),
        h('div', { class: 'row wrap' }, toggle('Ausgewogen', st.balance, (v) => { st.balance = v; saveSt(); }, 'tmBal'), seg([['sp', 'Sport'], ['al', 'Allgemein']], st.kind, (v) => { st.kind = v; saveSt(); })),
        h('button', { type: 'button', class: 'btn primary big ts-go', onclick: build }, icon('shuffle', 24), st.mode === 'pairs' ? 'Partner bilden' : 'Teams bilden')))));
}
(() => {
  const T = toolById.teams; if (!T) return;
  T.name = 'Teams und Partner';
  T.create = function (root) {
    const body = h('div', { class: 'tm-body' });
    const draw = () => {
      const c = curClass(), last = Store.get('teams.last', null), ui = Store.get('tm.ui', 'setup');
      const sitz = Store.get('sitz.show', null);
      if (sitz) {
        const cl = S.classes.find((x) => x.id === sitz) || c, m = cl && mpData(cl.id);
        if (cl) Undo.enter('sp:' + cl.id, draw);
        const head = h('div', { class: 'row between wrap tm-head' }, h('h2', 'Sitzplan'), h('div', { class: 'row' }, ...Undo.buttons(), h('button', { type: 'button', class: 'btn small', onclick: () => { Store.set('sitz.show', null); draw(); } }, icon('team', 18), 'Zu den Teams')));
        if (!cl || !m || !Object.keys(m.sitz.pos).length) { body.replaceChildren(head, emptyState('seat', 'Noch kein Sitzplan', 'Den Sitzplan legst du in der Mappe an.')); return; }
        const room = spRoomStatic(cl, m, 'sp-room show'), wrap = h('div', { class: 'sp-wrap big' }, room);
        body.replaceChildren(head, wrap);
        const fit = () => { const w = wrap.clientWidth, hh = wrap.clientHeight; if (!w) return; const k = Math.min(w / SP_W, hh / SP_H); room.style.transform = `scale(${k})`; room.style.left = Math.max(0, (w - SP_W * k) / 2) + 'px'; };
        requestAnimationFrame(fit); new ResizeObserver(fit).observe(wrap); return;
      }
      if (!c || !c.students.length) { body.replaceChildren(emptyState('team', 'Keine Klasse gewählt', 'Oben eine Klasse mit Namen wählen.')); return; }
      const mine = last && last.cid === c.id && last.teams.length;
      if (ui === 'show' && mine) {
        const reset = () => { Store.set('teams.last', null); Store.set('mp.teams.res', null); Store.set('tm.ui', 'setup'); bus.emit('teams'); };
        const remix = () => { const st = Object.assign({ kind: 'sp', mode: 'count', n: 4, balance: true, pairs: 'gemischt' }, Store.get('mp.teams', {})); const ppl = presentPeople(c, st.kind); const g = Math.min(last.teams.length, ppl.length);
          teamsPublish(c, makeTeams(ppl, g, { balance: st.balance && Vault.open(), pairs: st.mode === 'pairs' ? st.pairs : null }).map((t) => t.map((p) => ({ id: p.id, name: p.name }))), st.kind); };
        const head = h('div', { class: 'row between wrap tm-head' }, h('h2', (last.teams.every((t) => t.members.length <= 2) ? 'Partner' : 'Teams') + ' · ' + mpClassLabel(c)),
          h('div', { class: 'row wrap' },
            h('button', { type: 'button', class: 'btn', onclick: () => { Store.set('tm.ui', 'setup'); draw(); } }, icon('users', 20), 'Wer ist dabei?'),
            h('button', { type: 'button', class: 'btn', onclick: remix }, icon('shuffle', 20), 'Neu mischen'),
            h('button', { type: 'button', class: 'btn', onclick: () => tuQuickStart(c, last.teams.map((t) => t.members)) }, icon('trophy', 20), 'Turnier'),
            h('button', { type: 'button', class: 'btn danger', onclick: reset }, icon('x', 20), 'Zurücksetzen')));
        body.replaceChildren(head, h('div', { class: 'tm-grid', style: `--n:${last.teams.length}` }, last.teams.map((t) => h('div', { class: 'tm-team', style: `--c:${bandHex(t.color)};--ink:${bandInk(t.color)}` }, h('h2', t.name), h('ul', t.members.map((x) => h('li', x)))))));
        return;
      }
      const box = h('div', { class: 'tm-sbox' });
      body.replaceChildren(h('div', { class: 'row between wrap tm-head' }, h('h2', 'Teams und Partner · ' + mpClassLabel(c)), mine ? h('button', { type: 'button', class: 'btn', onclick: () => { Store.set('tm.ui', 'show'); draw(); } }, icon('show', 20), 'Zu den Teams') : null), box);
      tmSetup(box, c, () => { Store.set('tm.ui', 'show'); draw(); });
    };
    root.append(body);
    bus.on('teams', draw); bus.on('class', draw); bus.on('classes', draw);
    this.draw = draw; draw();
  };
})();

/* ---------- Turniere: anlegen und verwalten im Unterricht ---------- */
function tuOpenAdmin() { Store.set('tu.ui', 'admin'); Turnier.view = 'turnier'; Store.set('tu.view', 'turnier'); Mode.set('unterricht', 'turnier'); const T = toolById.turnier; if (T && T.draw) T.draw(); }
(() => {
  const T = toolById.turnier; if (!T) return;
  T.create = ((orig) => function (root) {
    const wrap = h('div', { class: 'tu-uwrap' }), boardBox = h('div', { class: 'tu-ubox' }), adminBox = h('div', { class: 'tu-ubox tu-uadmin' });
    const sw = h('div', { class: 'tu-usw' });
    root.append(wrap);
    orig.call(this, boardBox);
    const bdraw = this.draw;
    const draw = () => {
      const ui = Store.get('tu.ui', TU.list.length ? 'board' : 'admin');
      sw.replaceChildren(seg([['board', 'Anzeige'], ['admin', 'Turniere verwalten']], ui, (v) => { Store.set('tu.ui', v); draw(); }));
      boardBox.hidden = ui !== 'board'; adminBox.hidden = ui !== 'admin';
      if (ui === 'admin') Turnier.admin(adminBox); else if (bdraw) bdraw();
    };
    Turnier.redraw = ((r0) => function (box) { if (box === adminBox) { Turnier.admin(adminBox); return; } return r0 ? r0.call(this, box) : Turnier.admin(box); })(Turnier.redraw);
    wrap.append(sw, boardBox, adminBox);
    this.draw = draw; draw();
  })(T.create);
})();

/* ---------- Mappe: Teams und Turniere raus, Einstufung bleibt im Hintergrund ---------- */
MP_TABS.splice(0, MP_TABS.length, ...MP_TABS.filter(([v]) => v !== 'teams' && v !== 'turniere'));
MP_MORE.splice(0, MP_MORE.length, 'sitzplan');
kmToolsBtn = function (c) {
  const items = [
    ['widgets', 'Übersicht bearbeiten', () => { if (Mappe.tab !== 'uebersicht' || Mappe.extra) Mappe.open('uebersicht'); mpWidgetDialog2(); }],
    ['seat', 'Sitzplan', () => Mappe.open('sitzplan')],
    c && c.kind !== 'gruppe' ? ['eye', 'Einstufung (nur für dich)', () => mpEinstufung(c)] : null,
    ['tally', 'Strichliste im Halbjahr', () => Mappe.open('striche')],
    c && c.kind === 'gruppe' ? ['edit', 'Gruppe bearbeiten', () => mpGroupDialog(c)] : ['klassen', 'Namen bearbeiten', () => Mappe.open('klassen')]].filter(Boolean);
  return kmIco('tools', 'Werkzeuge', (e) => mpPop(e.currentTarget, items), 'km-toolsi');
};
Mappe.open = ((orig) => function (id, ...a) { if (id === 'teams') { Mode.set('unterricht', 'teams'); return; } if (id === 'turniere') { tuOpenAdmin(); return; } return orig.call(this, id, ...a); })(Mappe.open);
/* Namen in Teams immer »Nachname, Vorname« */
teamsPublish = function (c, teams, kind) {
  const nm = (p) => { const n = nameSplit(p.name); return n.first ? (n.last || p.name) + ', ' + n.first : p.name; };
  const out = teams.map((t, i) => ({ name: 'Team ' + BAND[i % BAND.length][1], color: BAND[i % BAND.length][0], members: t.map(nm) }));
  Store.set('teams.last', { cid: c ? c.id : null, cname: c ? c.name : '', kind, at: Date.now(), teams: out }); bus.emit('teams');
  return out;
};

