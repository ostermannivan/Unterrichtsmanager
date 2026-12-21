/* ===================== v36: Sitzplan zum Arbeiten (wie in der Klassenmappe) ===================== */
Object.assign(ICONS, {
  unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 7.7-1.5M12 14.5v2"/>',
  note: '<path d="M5 4.5h14v15H5z"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>',
});
/* Reihenfolge wie gewünscht, Bewertung abgesetzt (kommt fast jede Stunde vor) */
const SPL_MODES = [['fz', 'Abwesenheit', 'clock'], ['ha', 'Hausaufgaben', 'book'], ['mat', 'Materialien', 'folder'], ['chk', 'Checklisten', 'todo'], ['notiz', 'Notizen', 'note'], ['bew', 'Bewertung', 'grade']];

/* Schloss: gesperrt = arbeiten, offen = Tische und Plätze bearbeiten */
Mappe.open = ((orig) => function (id) { if (id !== 'sitzplan') this.spEdit = false; return orig.apply(this, arguments); })(Mappe.open);
/* Sitzplan in der Mappe: gesperrt = arbeiten, offen = bearbeiten; Rückgängig gilt für beides */
function mpSitzplan(body, c) {
  const m = mpData(c.id);
  if (!m || Mappe.spEdit) {
    spEditor(body, c);
    if (m && Mappe.hr) Mappe.hr.append(kmIco('unlock', 'Fertig, Sitzplan sperren', () => { Mappe.spEdit = false; Mappe.drawMain(); }, 'primary sp-lock'));
  } else spLive(body, c, m);
  if (!mpData(c.id) || !Mappe.hr) return;
  Undo.enter('sp:' + c.id, () => Mappe.drawMain());
  Mappe.hr.prepend(...Undo.buttons(true));
}

function spLive(body, c, m) {
  const z = spSitz(m), pos = z.pos, C = Vault.cls(c.id);
  const ui = Object.assign({ mode: 'fz', fach: {}, bew: {}, chk: {} }, Store.get('sp.live', {}));
  ['fach', 'bew', 'chk'].forEach((k) => { if (!ui[k] || typeof ui[k] !== 'object') ui[k] = {}; });
  if (!SPL_MODES.some((x) => x[0] === ui.mode)) ui.mode = 'fz';
  const mode = ui.mode, save = () => Store.set('sp.live', ui);
  const redo = () => { save(); Mappe.drawMain(); };
  let date = Mappe.kbDate || isoToday(); if (date < nbPeriod('sj').a) date = isoToday();
  const isToday = date === isoToday(), setDate = (d) => { Mappe.kbDate = d; redo(); };
  const dLong = new Date(date + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const P = nbPeriod('hj'), E = () => Vault.data.entries;
  const needF = ['ha', 'mat', 'bew'].includes(mode);
  const les = kbLessons(c, date), lesF = les.map((x) => C.faecher.find((F) => fold(F.name) === fold(x.cell.fach || ''))).filter(Boolean);
  let F = null;
  if (needF) { const pf = ui.fach[c.id] || {}; F = (pf.d === date && C.faecher.find((x) => x.id === pf.id)) || lesF[0] || C.faecher.find((x) => x.id === pf.id) || C.faecher[0] || null; }
  const chooseF = (G) => { ui.fach[c.id] = { id: G.id, d: date }; delete ui.bew[c.id]; redo(); };

  /* Kopf: Auswahl in der Mitte, Schloss rechts */
  const cur = SPL_MODES.find((x) => x[0] === mode);
  const titleBtn = h('button', { type: 'button', class: 'spl-title', 'aria-label': 'Was eintragen? Jetzt: ' + cur[1], onclick: (e) => kmMenu(e.currentTarget, SPL_MODES.flatMap(([k, l, ic]) => [k === 'bew' ? { sep: true } : null, { label: l, icon: ic, check: k === mode, fn: () => { ui.mode = k; redo(); } }]).filter(Boolean)) }, icon(cur[2], 18), h('span', cur[1]), icon('down', 16));
  Mappe.hr.append(kmIco('lock', 'Sitzplan bearbeiten', () => { Mappe.spEdit = true; Mappe.drawMain(); }, 'sp-lock'));

  /* Einträge des Tages */
  const day = (s, typ) => E().filter((e) => e.cid === c.id && e.sid === s.id && e.typ === typ && e.d === date && (!['ha', 'mat'].includes(typ) || !F || (e.fach || '') === F.name));
  const drop = (arr) => { if (arr.length) Vault.data.entries = E().filter((e) => !arr.includes(e)); };
  const push = (o) => { const e = Object.assign({ id: uid(), cid: c.id, d: date }, o); E().push(e); return e; };
  const now = () => { const d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const done = () => { Vault.save(); redo(); };

  const fzState = (s) => { const f = day(s, 'fz')[0], v = day(s, 'vsp')[0]; return f ? (f.st || 'offen') : v ? 'vsp' : 'da'; };
  const fzSet = (s, st) => {
    const f = day(s, 'fz'), v = day(s, 'vsp');
    if (st === 'da') drop(f.concat(v));
    else if (st === 'vsp') { drop(f); if (!v.length) { push({ sid: s.id, typ: 'vsp', text: isToday ? now() : '' }); setTimeout(() => Briefe.after(c, s, 'vsp', ''), 80); } }
    else { drop(v); if (f.length) { f[0].st = st; drop(f.slice(1)); } else push({ sid: s.id, typ: 'fz', fach: '', text: '', st }); }
    done();
  };
  const T = KS_HS[mode] || KS_HS.ha, NL = T.nl.charAt(0).toUpperCase() + T.nl.slice(1);
  const hsState = (s) => { const e = day(s, mode)[0]; return e ? e.hs || 'f' : null; };
  const hsSet = (s, k) => {
    const cur2 = day(s, mode), e = cur2[0];
    if (!k) drop(cur2);
    else if (e) { if (k === 'f') delete e.hs; else e.hs = k; drop(cur2.slice(1)); }
    else { push({ sid: s.id, typ: mode, fach: F.name, text: '', hs: k === 'f' ? undefined : k }); if (k === 'f') setTimeout(() => Briefe.after(c, s, mode, F.name), 80); }
    done();
  };
  const note = (s) => day(s, 'notiz')[0];
  const chkList = ORG.abgaben.filter((x) => x.cid === c.id);
  const X = mode === 'chk' ? chkList.find((x) => x.id === ui.chk[c.id]) || chkList.find((x) => c.students.some((s) => !x.got[s.id])) || chkList[0] || null : null;
  const fBew = F ? C.bew.filter((b) => b.fid === F.id && !b.quick).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)) : [];
  const B = mode === 'bew' && F ? fBew.find((b) => b.id === ui.bew[c.id]) || null : null;

  const newBew = async () => {
    if (!F) return;
    const n0 = C.bew.length; await kmNb().editCol(F, C, null, null);
    if (C.bew.length > n0) { const b = C.bew[C.bew.length - 1]; if (!isToday && b.d === isoToday()) b.d = date; ui.bew[c.id] = b.id; Vault.save(); }
    redo();
  };
  const bewMenu = (anchor) => {
    const K = nbKats(F, C), newIn = async (kid) => { const n0 = C.bew.length; await kmNb().editCol(F, C, null, kid); if (C.bew.length > n0) { const b = C.bew[C.bew.length - 1]; if (!isToday && b.d === isoToday()) b.d = date; ui.bew[c.id] = b.id; Vault.save(); } redo(); };
    const del = async () => { if (!(await Dialog.confirm('Bewertung »' + (B.t || nbKat(F, B.kat).name) + '« mit allen Noten löschen?', 'Löschen', true))) return; const b0 = B, i0 = C.bew.indexOf(b0); C.bew = C.bew.filter((x) => x !== b0); ui.bew[c.id] = null; Vault.save(); redo(); toastUndo('Bewertung gelöscht', () => { C.bew.splice(i0, 0, b0); Vault.save(); redo(); }); };
    const items = [{ icon: 'plus', label: 'Bewertung erstellen', sub: K.map((k) => ({ label: k.name, fn: () => newIn(k.id) })) }];
    if (B) items.push({ icon: 'edit', label: 'Bewertung bearbeiten', fn: async () => { await kmNb().editCol(F, C, B); redo(); } }, { icon: 'trash', label: 'Bewertung löschen', danger: true, fn: del });
    const inPer = fBew.filter((b) => inP(b.d, P));
    const groups = K.map((k) => ({ k, L: inPer.filter((b) => b.kat === k.id) })).filter((g) => g.L.length);
    if (groups.length) items.push({ sep: true });
    groups.forEach(({ k, L }) => items.push({ label: k.name, sub: L.map((b) => ({ label: (b.t && b.t !== k.name ? b.t + ', ' : '') + kmDate(b.d), check: B === b, fn: () => { ui.bew[c.id] = b.id; redo(); } })) }));
    kmMenu(anchor, items);
  };
  const chkMenu = (anchor) => mpPop(anchor, [['plus', 'Neue Checkliste', async () => { const x = await mpChkNew(c); if (x) { ui.chk[c.id] = x.id; } redo(); }]].concat(chkList.map((x) => [X === x ? 'check' : 'todo', x.t, () => { ui.chk[c.id] = x.id; redo(); }])));

  /* Note je Kind: Zahl antippen, vorher auf Wunsch + oder − */
  const gradePop = (s, anchor) => {
    const curG = B.n[s.id] || ''; let tend = /[+]$/.test(curG) ? '+' : /[-−]$/.test(curG) ? '-' : '';
    const pop = h('div', { class: 'pop mp-pop spl-gpop', role: 'dialog', 'aria-label': 'Note für ' + s.name });
    const close = () => { pop.remove(); document.removeEventListener('pointerdown', out, true); };
    const out = (e) => { if (!pop.contains(e.target)) close(); };
    const set = (g) => { close(); if (g) B.n[s.id] = g; else delete B.n[s.id]; done(); };
    const tb = (t, l) => h('button', { type: 'button', class: 'spl-t' + (tend === t ? ' on' : ''), onclick: (e) => { tend = t; pop.querySelectorAll('.spl-t').forEach((x) => x.classList.toggle('on', x === e.currentTarget)); } }, l);
    pop.append(...[h('div', { class: 'spl-gh' }, h('b', kmShowName(s)), curG ? h('span', 'jetzt ' + curG) : null),
      h('div', { class: 'spl-six' }, [1, 2, 3, 4, 5, 6].map((k) => h('button', { type: 'button', class: 'spl-n', onclick: () => set(k === 6 ? '6' : k + tend) }, String(k)))),
      h('div', { class: 'spl-tend' }, tb('+', '+'), tb('', 'glatt'), tb('-', '−')),
      curG ? h('button', { type: 'button', class: 'spl-del', onclick: () => set('') }, 'Note entfernen') : null].filter(Boolean));
    document.body.append(pop);
    const r = anchor.getBoundingClientRect(), w = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + 'px';
    pop.style.top = (r.bottom + 8 + ph > innerHeight - 8 ? Math.max(8, r.top - ph - 8) : r.bottom + 8) + 'px';
    setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
  };

  const tap = (s, el) => {
    if (mode === 'fz') { const st = fzState(s); return mpPop(el, [['da', 'Anwesend'], ['vsp', 'Verspätet'], ['e', 'Fehlt, entschuldigt'], ['u', 'Fehlt, unentschuldigt']].map(([k, l]) => [k === st ? 'check' : 'clock', l, () => fzSet(s, k)])); }
    if (mode === 'ha' || mode === 'mat') { if (!F) return toast('Lege zuerst ein Fach an.'); const st = hsState(s); return mpPop(el, [['f', 'Fehlt'], ['u', 'Unvollständig'], ['n', NL], [null, 'Kein Eintrag']].map(([k, l]) => [k === st ? 'check' : k ? 'clock' : 'x', l, () => hsSet(s, k)])); }
    if (mode === 'notiz') {
      const e = note(s);
      return spNoteDialog(s, e, C, lesF[0]).then((r) => { if (!r) return; if (e && !r.t) drop([e]); else if (e) { e.text = r.t; if (r.fach) e.fach = r.fach; else delete e.fach; } else if (r.t) push(Object.assign({ sid: s.id, typ: 'notiz', text: r.t }, r.fach ? { fach: r.fach } : {})); done(); });
    }
    if (mode === 'chk') { if (!X) return chkMenu(el); if (X.got[s.id]) delete X.got[s.id]; else X.got[s.id] = Date.now(); orgSave(); redo(); return; }
    if (mode === 'bew') { if (!F) return toast('Lege zuerst ein Fach an.'); if (!B) return bewMenu(el); gradePop(s, el); }
  };
  const badge = (s) => {
    if (mode === 'fz') { const st = fzState(s); if (st === 'da') return null; return { cls: 'fz-' + ({ offen: 'off', vsp: 'vsp', e: 'e', u: 'u' }[st]), ic: st === 'vsp' ? 'clock' : 'x', dim: st !== 'vsp' }; }
    if (mode === 'ha' || mode === 'mat') { const st = hsState(s); return st ? { cls: 'hs-' + st, ic: { f: 'x', u: 'minus', n: 'check' }[st] } : null; }
    if (mode === 'notiz') return note(s) ? { cls: 'note', ic: 'note' } : null;
    if (mode === 'chk') return X && X.got[s.id] ? { cls: 'ok', ic: 'check' } : null;
    if (mode === 'bew' && B && B.n[s.id]) return { cls: 'g ' + gradeTone((parseGrade(B.n[s.id]) || {}).v), txt: B.n[s.id] };
    return null;
  };

  /* Raum */
  const col = spColors(c, m), room = h('div', { class: 'sp-room live' }), wrap = h('div', { class: 'sp-wrap spl-wrap' }, room);
  room.append(h('div', { class: 'sp-board' }, 'Tafel'), ...z.seats.map((p) => h('i', { class: 'sp-seat', style: `left:${p[0]}px;top:${p[1]}px` })),
    ...c.students.filter((s) => pos[s.id]).map((s) => {
      const el = spCardEl(s, col[s.id]); el.style.left = pos[s.id][0] + 'px'; el.style.top = pos[s.id][1] + 'px';
      const bd = badge(s);
      if (bd) { el.classList.add('spl-has'); if (bd.dim) el.classList.add('spl-dim'); el.append(h('em', { class: 'spl-badge ' + bd.cls }, bd.txt ? bd.txt : icon(bd.ic, 18))); }
      el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', s.name);
      el.addEventListener('click', () => tap(s, el));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(s, el); } });
      return el;
    }));
  let scale = 1;
  const fit = () => { const w = wrap.clientWidth - 2, hh = wrap.clientHeight - 2; if (!w || !hh) return; scale = Math.min(w / SP_W, hh / SP_H); room.style.transform = `scale(${scale})`; room.style.left = Math.max(0, (w - SP_W * scale) / 2) + 'px'; };

  /* Leiste über dem Raum */
  let bar = null;
  if (needF) bar = C.faecher.length ? h('div', { class: 'kb-ftabs' }, C.faecher.map((G) => h('button', { type: 'button', class: 'kb-ftab' + (F === G ? ' on' : '') + (lesF.includes(G) ? ' les' : ''), onclick: () => chooseF(G) }, G.name))) : h('div', { class: 'km-fline' }, h('button', { type: 'button', class: 'kb-fnew', onclick: async () => { const G = await kmAddFach(c); if (G) chooseF(G); else redo(); } }, icon('plus', 14), 'Fach anlegen'));
  let sel = null;
  if (mode === 'bew' && F) sel = h('button', { type: 'button', class: 'spl-sel' + (B ? ' on' : ''), onclick: (e) => bewMenu(e.currentTarget) }, B ? [h('b', (B.t || nbKat(F, B.kat).name) + ' vom ' + kmDate(B.d)), h('small', nbKat(F, B.kat).name + ' · ' + Object.keys(B.n).length + ' von ' + c.students.length + ' benotet')] : h('b', 'Bewertung auswählen'), icon('down', 16));
  if (mode === 'chk') sel = h('button', { type: 'button', class: 'spl-sel' + (X ? ' on' : ''), onclick: (e) => chkMenu(e.currentTarget) }, X ? [h('b', X.t), h('small', mpChkDone(c, X) + ' von ' + c.students.length + ' erledigt')] : h('b', 'Checkliste auswählen oder anlegen'), icon('down', 16));
  const unplaced = c.students.filter((s) => !pos[s.id]).length;

  body.append(h('div', { class: 'mp-col spl' }, kmPageTitle('Sitzplan', c, titleBtn),
    h('div', { class: 'kb-nav' },
      h('button', { type: 'button', class: 'kb-navb', 'aria-label': 'Schultag davor', onclick: () => setDate(kbShift(date, -1)) }, icon('back', 22)),
      h('button', { type: 'button', class: 'kb-navb' + (isToday ? ' on' : ''), onclick: () => setDate(isoToday()) }, 'Heute'),
      h('button', { type: 'button', class: 'kb-navb', 'aria-label': 'Nächster Schultag', onclick: () => setDate(kbShift(date, 1)) }, icon('right', 22))),
    h('label', { class: 'km-dline' }, h('b', dLong + (isToday ? ' | Heute' : '')), h('input', { class: 'km-dhidden', type: 'date', value: date, 'aria-label': 'Datum wählen', onchange: (e) => setDate(e.target.value || isoToday()) })),
    h('div', { class: 'spl-slot' }, bar, sel), wrap,
    !Object.keys(pos).length ? h('p', { class: 'spl-hint' }, 'Noch niemand sitzt.') : unplaced ? h('p', { class: 'spl-hint' }, unplaced === 1 ? 'Ein Kind hat noch keinen Platz.' : unplaced + ' Kinder haben noch keinen Platz.') : null));
  save();
  requestAnimationFrame(fit); new ResizeObserver(fit).observe(wrap);
}

