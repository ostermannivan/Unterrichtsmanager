/* ===================== Sitzplan zum Arbeiten (wie in der Klassenmappe) ===================== */
Object.assign(ICONS, {
  unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 7.7-1.5M12 14.5v2"/>',
  note: '<path d="M5 4.5h14v15H5z"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>',
});
/* Reihenfolge wie gewünscht, Bewertung abgesetzt (kommt fast jede Stunde vor) */
const SPL_MODES = [['fz', 'Abwesenheit', 'clock'], ['ha', 'Hausaufgaben', 'book'], ['mat', 'Materialien', 'folder'], ['chk', 'Checklisten', 'todo'], ['notiz', 'Notizen', 'note'], ['bew', 'Bewertung', 'grade']];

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

/* Raum ohne Leerraum: Gänge und Lücken zwischen den Reihen werden gestaucht, die Anordnung bleibt */
function spEng(P) {
  if (!P.length) return { x: (v) => v, y: (v) => v, w: SP_W, h: SP_H };
  const achse = (V, size, max) => {
    const m = new Map(); let at = 0, vor = null;
    [...new Set(V)].sort((a, b) => a - b).forEach((v) => { if (vor !== null) at += v - vor < size ? v - vor : size + Math.min(max, v - vor - size); m.set(v, at); vor = v; });
    return [(v) => m.get(v), at + size];
  };
  const [x, w] = achse(P.map((p) => p[0]), SP_CW, 34), [y, hh] = achse(P.map((p) => p[1]), SP_CH + 6, 26);
  return { x, y, w, h: hh + 44 };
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
  const P = nbPeriod('hj'), E = () => Vault.data.entries;
  const needF = ['ha', 'mat', 'bew'].includes(mode);
  const les = kbLessons(c, date), lesF = les.map((x) => C.faecher.find((F) => fold(F.name) === fold(x.cell.fach || ''))).filter(Boolean);
  let F = null;
  if (needF) { const pf = ui.fach[c.id] || {}; F = (pf.d === date && C.faecher.find((x) => x.id === pf.id)) || lesF[0] || C.faecher.find((x) => x.id === pf.id) || C.faecher[0] || null; }
  const chooseF = (G) => { ui.fach[c.id] = { id: G.id, d: date }; delete ui.bew[c.id]; redo(); };
  /* Gewählte Bewertung gilt bis zum Ende des Tages, sonst steht »Mündlich« für diesen Tag bereit */
  const wahl = (b) => { ui.bew[c.id] = { id: b.id, am: isoToday() }; }, gew = ui.bew[c.id] && ui.bew[c.id].am === isoToday() ? ui.bew[c.id].id : null;

  /* Kopf: Klasse und Tag in der oberen Leiste, darunter eine Zeile mit der Auswahl */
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
  const B = mode === 'bew' && F ? fBew.find((b) => b.id === gew) || nbTag(C, F, nbOralKat(F, C), date) : null, mdl = !!B && !!B.quick;
  const mdlL = () => nbKat(F, B.kat).name + (B.d === isoToday() ? ', heute' : ', ' + fmtD(B.d));
  /* Wer am Tag der Bewertung gefehlt hat */
  const fehlte = (s) => E().some((e) => e.cid === c.id && e.sid === s.id && e.typ === 'fz' && e.d === B.d);

  const bewMenu = (anchor) => {
    const K = nbKats(F, C), newIn = async (kid) => { const n0 = C.bew.length; await kmNb().editCol(F, C, null, kid); if (C.bew.length > n0) { const b = C.bew[C.bew.length - 1]; if (!isToday && b.d === isoToday()) b.d = date; wahl(b); Vault.save(); } redo(); };
    const del = async () => { if (!(await Dialog.confirm('Bewertung »' + (B.t || nbKat(F, B.kat).name) + '« mit allen Noten löschen?', 'Löschen', true))) return; const b0 = B, i0 = C.bew.indexOf(b0); C.bew = C.bew.filter((x) => x !== b0); delete ui.bew[c.id]; Vault.save(); redo(); toastUndo('Bewertung gelöscht', () => { C.bew.splice(i0, 0, b0); Vault.save(); redo(); }); };
    const m = nbTag(C, F, nbOralKat(F, C), date);
    const items = [{ icon: 'star', label: nbKat(F, m.kat).name + (date === isoToday() ? ', heute' : ', ' + fmtD(date)), check: mdl, fn: () => { delete ui.bew[c.id]; redo(); } }, { icon: 'plus', label: 'Bewertung erstellen', sub: K.map((k) => ({ label: k.name, fn: () => newIn(k.id) })) }];
    if (!mdl) items.push({ icon: 'edit', label: 'Bewertung bearbeiten', fn: async () => { await kmNb().editCol(F, C, B); redo(); } }, { icon: 'trash', label: 'Bewertung löschen', danger: true, fn: del });
    const inPer = fBew.filter((b) => inP(b.d, P));
    const groups = K.map((k) => ({ k, L: inPer.filter((b) => b.kat === k.id) })).filter((g) => g.L.length);
    if (groups.length) items.push({ sep: true });
    groups.forEach(({ k, L }) => items.push({ label: k.name, sub: L.map((b) => ({ label: (b.t && b.t !== k.name ? b.t + ', ' : '') + kmDate(b.d), check: B === b, fn: () => { wahl(b); redo(); } })) }));
    kmMenu(anchor, items);
  };
  const chkMenu = (anchor) => mpPop(anchor, [['plus', 'Neue Checkliste', async () => { const x = await mpChkNew(c); if (x) { ui.chk[c.id] = x.id; } redo(); }]].concat(chkList.map((x) => [X === x ? 'check' : 'todo', x.t, () => { ui.chk[c.id] = x.id; redo(); }])));

  /* Note je Kind: alle Noten liegen offen da, ein Tipper genügt */
  const gradePop = (s, anchor) => {
    const curG = (B.n[s.id] || '').replace('−', '-');
    const pop = h('div', { class: 'pop mp-pop spl-gpop', role: 'dialog', 'aria-label': 'Note für ' + s.name });
    const close = () => { pop.remove(); document.removeEventListener('pointerdown', out, true); };
    const out = (e) => { if (!pop.contains(e.target)) close(); };
    const set = (g) => { close(); nbTagSet(C, B, s.id, g); done(); };
    const nb = (g) => h('button', { type: 'button', class: 'spl-n ' + gradeTone((parseGrade(g) || {}).v) + (g.length > 1 ? ' tend' : '') + (curG === g ? ' on' : ''), 'aria-pressed': String(curG === g), 'aria-label': g.replace('+', ' plus').replace('-', ' minus'), onclick: () => set(g) }, g.replace('-', '−'));
    pop.append(...[h('div', { class: 'spl-gh' }, h('b', kmShowName(s)), fehlte(s) ? h('span', 'fehlte') : null),
      h('div', { class: 'spl-six' }, ['+', '', '-'].flatMap((t) => [1, 2, 3, 4, 5, 6].map((k) => (k === 6 && t ? h('i') : nb(k + t))))),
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
    if (mode === 'bew') { if (!F) return toast('Lege zuerst ein Fach an.'); gradePop(s, el); }
  };
  const badge = (s) => {
    if (mode === 'fz') { const st = fzState(s); if (st === 'da') return null; return { cls: 'fz-' + ({ offen: 'off', vsp: 'vsp', e: 'e', u: 'u' }[st]), ic: st === 'vsp' ? 'clock' : 'x', dim: st !== 'vsp' }; }
    if (mode === 'ha' || mode === 'mat') { const st = hsState(s); return st ? { cls: 'hs-' + st, ic: { f: 'x', u: 'minus', n: 'check' }[st] } : null; }
    if (mode === 'notiz') return note(s) ? { cls: 'note', ic: 'note' } : null;
    if (mode === 'chk') return X && X.got[s.id] ? { cls: 'ok', ic: 'check' } : null;
    if (mode === 'bew' && B && (B.n[s.id] || fehlte(s))) return { cls: 'g ' + gradeTone((parseGrade(B.n[s.id]) || {}).v), txt: B.n[s.id], dim: fehlte(s) };
    return null;
  };

  /* Raum */
  const eng = spEng(c.students.filter((s) => pos[s.id]).map((s) => pos[s.id]).concat(z.seats));
  /* Lange Namen werden kleiner geschrieben statt abgeschnitten */
  const enger = (e, px, n) => { if (e && e.textContent.length > n) e.style.fontSize = Math.max(7.5, px * n / e.textContent.length).toFixed(1) + 'px'; };
  const col = spColors(c, m), room = h('div', { class: 'sp-room live' }), wrap = h('div', { class: 'sp-wrap spl-wrap' }, room);
  room.append(h('div', { class: 'sp-board' }, 'Tafel'), ...z.seats.map((p) => h('i', { class: 'sp-seat', style: `left:${eng.x(p[0])}px;--y:${eng.y(p[1])}` })),
    ...c.students.filter((s) => pos[s.id]).map((s) => {
      const el = spCardEl(s, col[s.id]); el.style.left = eng.x(pos[s.id][0]) + 'px'; el.style.setProperty('--y', eng.y(pos[s.id][1]));
      enger(el.querySelector('i'), 15.5, 9); enger(el.querySelector('em'), 11, 14);
      const bd = badge(s);
      if (bd) { el.classList.add('spl-has'); if (bd.dim) el.classList.add('spl-dim'); if (bd.txt || bd.ic) el.append(h('em', { class: 'spl-badge ' + bd.cls }, bd.txt || icon(bd.ic, 18))); }
      el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', s.name);
      el.addEventListener('click', () => tap(s, el));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(s, el); } });
      return el;
    }));
  const fit = () => {
    const w = wrap.clientWidth, hh = wrap.clientHeight; if (!w || !hh) return;
    const k = Math.min((w - 24) / eng.w, (hh - 24) / eng.h, 2.2), f = Math.min(1.2, (hh - 24) / k / eng.h), H = eng.h * f;
    room.style.setProperty('--f', f.toFixed(3)); Object.assign(room.style, { width: eng.w + 'px', height: H + 'px', transform: `translate(${(w - eng.w * k) / 2}px,${(hh - H * k) / 2}px) scale(${k})` });
  };

  /* Eine Zeile über dem Raum: was, welches Fach, welche Bewertung */
  const fach = !needF ? null : C.faecher.length > 1 ? h('button', { type: 'button', class: 'spl-title spl-fach', 'aria-label': 'Fach wählen. Jetzt: ' + F.name, onclick: (e) => kmMenu(e.currentTarget, C.faecher.map((G) => ({ label: G.name, check: F === G, fn: () => chooseF(G) }))) }, h('span', F.name), icon('down', 16))
    : C.faecher.length ? null : h('button', { type: 'button', class: 'kb-fnew', onclick: async () => { const G = await kmAddFach(c); if (G) chooseF(G); else redo(); } }, icon('plus', 14), 'Fach anlegen');
  let sel = null;
  if (mode === 'bew' && F) sel = h('button', { type: 'button', class: 'spl-title spl-sel', onclick: (e) => bewMenu(e.currentTarget) }, h('b', mdl ? mdlL() : (B.t || nbKat(F, B.kat).name) + ', ' + fmtD(B.d)), icon('down', 16));
  if (mode === 'fz') sel = Anw.knopf(c, date, redo);
  if (mode === 'chk') sel = h('button', { type: 'button', class: 'spl-title spl-sel', onclick: (e) => chkMenu(e.currentTarget) }, X ? [h('b', X.t), h('small', mpChkDone(c, X) + ' von ' + c.students.length)] : h('b', 'Checkliste wählen'), icon('down', 16));
  const unplaced = c.students.filter((s) => !pos[s.id]).length;

  Mappe.hl.append(h('b', { class: 'spl-h1' }, 'Sitzplan ' + c.name), kbDayNav(date, h('input', { class: 'km-dhidden', type: 'date', value: date, 'aria-label': 'Datum wählen', onchange: (e) => setDate(e.target.value || isoToday()) }), setDate, true));
  body.append(h('div', { class: 'mp-col spl' }, h('div', { class: 'spl-bar' }, titleBtn, fach, sel), wrap,
    !Object.keys(pos).length ? h('p', { class: 'spl-hint' }, 'Noch niemand sitzt.') : unplaced ? h('p', { class: 'spl-hint' }, unplaced === 1 ? 'Ein Kind hat noch keinen Platz.' : unplaced + ' Kinder haben noch keinen Platz.') : null));
  save();
  requestAnimationFrame(fit); new ResizeObserver(fit).observe(wrap);
}

