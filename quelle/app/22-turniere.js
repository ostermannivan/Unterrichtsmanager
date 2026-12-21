/* ---------- Turniere: Teams mit Farben, Liga, K.-o. und Gruppenphase, Zeitplan, Ergebnisse, Tabelle ---------- */
let TU = Object.assign({ teams: [], list: [], orte: ['Feld 1', 'Feld 2'], cur: null }, Store.get('turniere', {}));
function tuSave() { Store.set('turniere', TU); bus.emit('turniere'); }
bus.on('data', () => { TU = Object.assign({ teams: [], list: [], orte: ['Feld 1', 'Feld 2'], cur: null }, Store.get('turniere', {})); bus.emit('turniere'); });
const TU_SPORT0 = [['⚽', 'Fußball'], ['🏀', 'Basketball'], ['🏐', 'Volleyball'], ['🤾', 'Handball'], ['🏑', 'Hockey'], ['🏒', 'Floorball'], ['🏸', 'Badminton'], ['🏓', 'Tischtennis'], ['🎾', 'Tennis'], ['⚾', 'Brennball'], ['🏉', 'Rugby'], ['🏈', 'Flag Football'], ['🥏', 'Frisbee'], ['🎯', 'Zielwurf'], ['🏃', 'Staffellauf'], ['🤸', 'Turnen'], ['♟️', 'Schach'], ['🧠', 'Quiz'], ['🏆', 'Allgemein']];
/* eigene Sportarten: [Symbol, Name], gespeichert in TU.sports */
const tuSports = () => TU_SPORT0.concat((TU.sports || []).filter((x) => Array.isArray(x) && x[0]));
/* Auswahl der Sportart mit »+« für eigene */
function tuSportPicker(cur, pick) {
  const box = h('div', { class: 'tu-sportbox' });
  const draw = (adding) => {
    const own = TU.sports || [];
    const btns = tuSports().map(([e, n]) => {
      const mine = own.some((x) => x[0] === e && x[1] === n);
      const b = h('button', { type: 'button', class: 'tu-sp' + (cur === e ? ' on' : ''), title: n, 'aria-label': n }, e);
      b.addEventListener('click', () => { cur = e; pick(e); draw(false); });
      if (mine && adding) return h('span', { class: 'tu-spwrap' }, b, h('button', { type: 'button', class: 'tu-spdel', title: n + ' entfernen', 'aria-label': n + ' entfernen', onclick: () => { TU.sports = own.filter((x) => !(x[0] === e && x[1] === n)); tuSave(); draw(true); } }, icon('x', 12)));
      return b;
    });
    const add = h('button', { type: 'button', class: 'tu-sp tu-spadd' + (adding ? ' on' : ''), title: 'Eigene Sportart', 'aria-label': 'Eigene Sportart', onclick: () => draw(!adding) }, icon('plus', 22));
    let form = null;
    if (adding) {
      const sym = h('input', { class: 'inp tu-spsym', placeholder: '🙂', 'aria-label': 'Symbol', maxlength: 8 });
      const nm = h('input', { class: 'inp', placeholder: 'Name der Sportart', 'aria-label': 'Name der Sportart' });
      const ok = () => {
        const e = [...new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(sym.value.trim())].map((x) => x.segment)[0] || '';
        if (!e) { sym.focus(); return; }
        TU.sports = (TU.sports || []).concat([[e, nm.value.trim() || e]]); tuSave(); cur = e; pick(e); draw(false);
      };
      [sym, nm].forEach((i) => i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } }));
      form = h('div', { class: 'row tu-spform' }, sym, nm, h('button', { type: 'button', class: 'btn small primary', onclick: ok }, 'Hinzufügen'));
      setTimeout(() => sym.focus(), 30);
    }
    box.replaceChildren(h('div', { class: 'tu-sports' }, btns, add), form || '');
  };
  draw(false); return box;
}
const TU_TYP = { liga: 'Liga (jeder gegen jeden)', ko: 'K.-o.-System', gruppen: 'Gruppen + K.-o.' };
const GL = 'ABCDEFGH';
const tuTeam = (id) => TU.teams.find((t) => t.id === id) || null;
function tuChip(id, big) {
  const t = tuTeam(id); if (!t) return h('span', { class: 'tu-chip ghost' + (big ? ' big' : '') }, '?');
  return h('span', { class: 'tu-chip' + (big ? ' big' : ''), style: `--c:${bandHex(t.color)};--ink:${bandInk(t.color)}` }, h('i'), t.name);
}
function tuNewTeam(color, name, members) {
  const used = new Set(TU.teams.map((t) => t.color));
  const col = color || (BAND.find((b) => !used.has(b[0])) || BAND[TU.teams.length % BAND.length])[0];
  const t = { id: uid(), name: name || 'Team ' + bandOf(col)[1], color: col, members: members || [] };
  TU.teams.push(t); return t;
}
/* Teams aus einer Einteilung übernehmen: gleiche Farbe = gleiches Team, Mitglieder werden ersetzt */
function tuTeamsFromGroups(groups, label, names) {
  const ids = groups.map((g, i) => {
    const col = BAND[i % BAND.length][0], def = 'Team ' + bandOf(col)[1], want = (names && names[i]) || def;
    let t = TU.teams.find((x) => x.color === col && x.name === want);
    if (!t) t = tuNewTeam(col, want); t.members = g.slice(); return t.id;
  });
  tuSave(); return ids;
}

async function tuRename(id, after) {
  const t = tuTeam(id); if (!t) return;
  const v = await Dialog.prompt('Team umbenennen', t.name, { ok: 'Sichern' });
  if (v && v.trim()) { t.name = v.trim(); tuSave(); if (after) after(); }
}
/* Turnier löschen, danach zur Liste */
async function tuDelete(T, after) {
  if (!(await Dialog.confirm('Das Turnier »' + T.name + '« mit allen Ergebnissen löschen?', 'Löschen', true))) return;
  TU.list = TU.list.filter((x) => x.id !== T.id); if (TU.cur === T.id) TU.cur = TU.list.length ? TU.list[TU.list.length - 1].id : null;
  Turnier.view = 'liste'; Store.set('tu.view', 'liste'); tuSave(); if (after) after();
}
/* An der Tafel zeigen: im Unterricht auf »Anzeige« umschalten */
function tuOpenBoard(id) {
  TU.cur = id; tuSave(); Store.set('tu.ui', 'board'); Mode.set('unterricht', 'turnier');
  const T = toolById.turnier; if (T && T.draw) T.draw();
}

/* ----- Spielplan erzeugen ----- */
function rrRounds(ids) {
  const t = ids.slice(); if (t.length % 2) t.push(null);
  const n = t.length, rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const ms = [];
    for (let i = 0; i < n / 2; i++) { const x = t[i], y = t[n - 1 - i]; if (x != null && y != null) ms.push(r % 2 ? [y, x] : [x, y]); }
    rounds.push(ms); t.splice(1, 0, t.pop());
  }
  return rounds;
}
function seedOrder(size) { let o = [1]; while (o.length < size) { const n = o.length * 2 + 1; o = o.flatMap((x) => [x, n - x]); } return o; }
const koName = (left) => (left === 1 ? 'Finale' : left === 2 ? 'Halbfinale' : left === 4 ? 'Viertelfinale' : left === 8 ? 'Achtelfinale' : 'Runde der letzten ' + left * 2);
function koBuild(T, seeds) {
  const size = Math.max(2, 2 ** Math.ceil(Math.log2(Math.max(2, seeds.length)))), order = seedOrder(size);
  let prev = [];
  for (let i = 0; i < size / 2; i++) prev.push({ id: uid(), stage: 'ko', kr: 1, ki: i, a: seeds[order[2 * i] - 1] || null, b: seeds[order[2 * i + 1] - 1] || null, sa: null, sb: null, win: null });
  const all = [...prev]; let kr = 1;
  while (prev.length > 1) {
    kr++; const next = [];
    for (let i = 0; i < prev.length / 2; i++) next.push({ id: uid(), stage: 'ko', kr, ki: i, a: { w: prev[2 * i].id }, b: { w: prev[2 * i + 1].id }, sa: null, sb: null, win: null });
    if (next.length === 1 && T.third && prev.length === 2) all.push({ id: uid(), stage: 'ko', kr, ki: 1, third: true, a: { l: prev[0].id }, b: { l: prev[1].id }, sa: null, sb: null, win: null });
    all.push(...next); prev = next;
  }
  const rounds = kr;
  all.forEach((m) => { m.label = m.third ? 'Spiel um Platz 3' : koName(2 ** (rounds - m.kr)) + (2 ** (rounds - m.kr) > 1 ? ' ' + (m.ki + 1) : ''); });
  return all;
}
function tuGenerate(T) {
  const ids = T.teams.filter((id) => tuTeam(id)); const out = [];
  if (T.typ === 'liga') {
    const rr = rrRounds(ids); let r = 0;
    for (let leg = 0; leg < T.legs; leg++) rr.forEach((ms) => { r++; ms.forEach(([a, b]) => out.push({ id: uid(), stage: 'liga', r, a: { t: leg % 2 ? b : a }, b: { t: leg % 2 ? a : b }, sa: null, sb: null })); });
  } else if (T.typ === 'ko') out.push(...koBuild(T, ids.map((t) => ({ t }))));
  else {
    const G = clamp(T.groups, 1, Math.max(1, Math.floor(ids.length / 2))), groups = Array.from({ length: G }, () => []);
    ids.forEach((id, i) => { const r = Math.floor(i / G), j = i % G; groups[r % 2 ? G - 1 - j : j].push(id); });
    T.grp = groups; let maxR = 0;
    groups.forEach((g, gi) => { const rr = rrRounds(g); let r = 0; for (let leg = 0; leg < T.legs; leg++) rr.forEach((ms) => { r++; ms.forEach(([a, b]) => out.push({ id: uid(), stage: 'grp', g: gi, r, a: { t: leg % 2 ? b : a }, b: { t: leg % 2 ? a : b }, sa: null, sb: null })); }); maxR = Math.max(maxR, r); });
    const adv = clamp(T.adv, 1, 4), seeds = [];
    const cross = adv === 2 && G >= 2 && (G & (G - 1)) === 0;
    if (cross) { const top = [], bot = []; for (let g = 0; g < G; g += 2) { top.push({ g, p: 1 }, { g: g + 1, p: 2 }); bot.push({ g: g + 1, p: 1 }, { g, p: 2 }); } seeds.push(...top, ...bot); }
    else for (let p = 1; p <= adv; p++) for (let g = 0; g < G; g++) seeds.push({ g, p });
    if (seeds.length >= 2) {
      let ko;
      if (cross) { ko = koBuild(T, seeds.map((s) => s)); const first = ko.filter((m) => m.kr === 1); for (let i = 0; i < first.length; i++) { first[i].a = seeds[2 * i]; first[i].b = seeds[2 * i + 1]; } }
      else ko = koBuild(T, seeds);
      out.push(...ko);
    }
  }
  T.matches = out; tuSchedule(T);
}
/* Wer spielt? t: Team, w/l: Sieger/Verlierer eines Spiels, g/p: Platz p in Gruppe g. null = Freilos, undefined = steht noch nicht fest */
function tuWho(T, src) {
  if (!src) return null;
  if (src.t) return src.t;
  if (src.w || src.l) { const m = T.matches.find((x) => x.id === (src.w || src.l)); const r = m && tuOutcome(T, m); if (!r) return undefined; return src.w ? r.w : r.l; }
  if (src.g != null) { const gm = T.matches.filter((m) => m.stage === 'grp' && m.g === src.g); if (!gm.length || gm.some((m) => m.sa == null || m.sb == null)) return undefined; const tb = tuTable(T, T.grp[src.g], gm); return tb[src.p - 1] ? tb[src.p - 1].id : null; }
  return undefined;
}
function tuOutcome(T, m) {
  const a = tuWho(T, m.a), b = tuWho(T, m.b);
  if (a === undefined || b === undefined) { if (a === null && b === null) return { w: null, l: null }; return null; }
  if (a === null || b === null) return { w: a || b, l: null, bye: true };
  if (m.sa == null || m.sb == null) return null;
  if (m.sa > m.sb) return { w: a, l: b };
  if (m.sb > m.sa) return { w: b, l: a };
  if (m.stage === 'ko') { if (m.win === 'a') return { w: a, l: b }; if (m.win === 'b') return { w: b, l: a }; return null; }
  return { w: null, l: null, draw: true };
}
function tuSrcLabel(T, src) {
  if (!src) return 'Freilos';
  if (src.g != null) return src.p + '. Gruppe ' + GL[src.g];
  if (src.w || src.l) { const m = T.matches.find((x) => x.id === (src.w || src.l)); return (src.w ? 'Sieger ' : 'Verlierer ') + (m ? m.label : ''); }
  return '?';
}
const tuIsBye = (m) => m.stage === 'ko' && m.kr === 1 && (!m.a || !m.b);
function tuSchedule(T) {
  const F = Math.max(1, (T.orte || []).length || 1), slots = [], at = {};
  const known = (m) => [m.a && m.a.t, m.b && m.b.t].filter(Boolean);
  const fits = (s, m, rest) => { const sl = slots[s] || []; if (sl.length >= F) return false; const tm = known(m); const busy = (k) => (slots[k] || []).some((x) => known(x).some((t) => tm.includes(t))); if (busy(s)) return false; if (rest && s > 0 && busy(s - 1)) return false; return true; };
  const place = (m, min) => { let s1 = min; while (!fits(s1, m, false)) s1++; let s2 = min; while (!fits(s2, m, true) && s2 < s1 + 2) s2++; const s = fits(s2, m, true) && s2 <= s1 + 1 ? s2 : s1; (slots[s] = slots[s] || []).push(m); m.slot = s; m.field = slots[s].length - 1; at[m.id] = s; };
  const pre = T.matches.filter((m) => m.stage !== 'ko').sort((a, b) => a.r - b.r || (a.g || 0) - (b.g || 0));
  pre.forEach((m) => place(m, 0));
  const lastPre = pre.length ? Math.max(...pre.map((m) => m.slot)) + 1 : 0;
  T.matches.filter((m) => m.stage === 'ko').sort((a, b) => a.kr - b.kr || (a.third ? -1 : 0) - (b.third ? -1 : 0) || a.ki - b.ki).forEach((m) => {
    if (tuIsBye(m)) { m.slot = null; return; }
    let min = lastPre; [m.a, m.b].forEach((src) => { const id = src && (src.w || src.l); if (id != null && at[id] != null) min = Math.max(min, at[id] + 1); });
    place(m, min);
  });
}

/* ----- Tabelle ----- */
function tuTable(T, ids, ms) {
  const P = T.pts, R = {}; ids.forEach((id) => (R[id] = { id, sp: 0, s: 0, u: 0, n: 0, tp: 0, tm: 0, p: 0 }));
  ms.forEach((m) => { const a = m.a && m.a.t, b = m.b && m.b.t; if (m.sa == null || m.sb == null || !R[a] || !R[b]) return; const A = R[a], B = R[b]; A.sp++; B.sp++; A.tp += m.sa; A.tm += m.sb; B.tp += m.sb; B.tm += m.sa; if (m.sa > m.sb) { A.s++; B.n++; A.p += P.s; B.p += P.n; } else if (m.sa < m.sb) { B.s++; A.n++; B.p += P.s; A.p += P.n; } else { A.u++; B.u++; A.p += P.u; B.p += P.u; } });
  const rows = Object.values(R), direct = (grp) => { const set = new Set(grp.map((x) => x.id)), mini = {}; grp.forEach((x) => (mini[x.id] = { p: 0, d: 0 })); ms.forEach((m) => { const a = m.a && m.a.t, b = m.b && m.b.t; if (m.sa == null || !set.has(a) || !set.has(b)) return; mini[a].d += m.sa - m.sb; mini[b].d += m.sb - m.sa; if (m.sa > m.sb) mini[a].p += P.s; else if (m.sb > m.sa) mini[b].p += P.s; else { mini[a].p += P.u; mini[b].p += P.u; } }); return mini; };
  rows.sort((x, y) => y.p - x.p);
  const out = []; let i = 0;
  while (i < rows.length) {
    let j = i; while (j < rows.length && rows[j].p === rows[i].p) j++;
    const grp = rows.slice(i, j), mini = T.rank === 'direkt' && grp.length > 1 ? direct(grp) : null;
    grp.sort((x, y) => (mini ? mini[y.id].p - mini[x.id].p || mini[y.id].d - mini[x.id].d : 0) || (y.tp - y.tm) - (x.tp - x.tm) || y.tp - x.tp || String((tuTeam(x.id) || {}).name).localeCompare(String((tuTeam(y.id) || {}).name), 'de'));
    out.push(...grp); i = j;
  }
  return out;
}

/* ----- Ansichten (Mappe und Tafel teilen sie sich) ----- */
function tuTableView(T, ids, ms, big) {
  const rows = tuTable(T, ids, ms);
  return h('div', { class: 'tu-tw' }, h('table', { class: 'tu-table' + (big ? ' big' : '') }, h('thead', h('tr', ['', 'Team', 'Sp.', 'S', 'U', 'N', 'Tore', 'Diff.', 'Pkt.'].map((x) => h('th', x)))),
    h('tbody', rows.map((r, i) => h('tr', h('td', String(i + 1)), h('td', tuChip(r.id, big)), h('td', String(r.sp)), h('td', String(r.s)), h('td', String(r.u)), h('td', String(r.n)), h('td', r.tp + ':' + r.tm), h('td', (r.tp - r.tm > 0 ? '+' : '') + (r.tp - r.tm)), h('td', h('b', String(r.p))))))));
}
/* Ein Spiel als Karte: oben Runde und Feld, darunter beide Teams mit Farbstreifen und Ergebnis */
function tuStageLabel(m) { return m.stage === 'ko' ? m.label : (m.stage === 'grp' ? 'Gruppe ' + GL[m.g] + ' · ' : '') + (m.no ? 'Spiel ' + m.no : 'Runde ' + m.r); }
function tuMatchCard(T, m, opts = {}) {
  const a = tuWho(T, m.a), b = tuWho(T, m.b), ready = a && b, o = tuOutcome(T, m), done = m.sa != null && m.sb != null;
  const redraw = () => { if (opts.onchange) opts.onchange(); };
  const score = (k) => {
    if (!opts.edit) return h('b', { class: 'tu-mc-s' }, m[k] == null ? '–' : String(m[k]));
    const i = h('input', { class: 'tu-mc-s', type: 'text', inputmode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', 'aria-label': 'Ergebnis', placeholder: '–', value: m[k] == null ? '' : m[k], disabled: !ready });
    i.addEventListener('focus', () => i.select());
    i.addEventListener('change', () => { m[k] = i.value === '' ? null : Math.max(0, parseInt(i.value, 10) || 0); if (m.sa !== m.sb) m.win = null; tuSave(); if ((m.sa == null) === (m.sb == null)) redraw(); });
    return i;
  };
  const row = (id, src, k, side) => {
    const t = id ? tuTeam(id) : null, win = o && o.w && o.w === id, lose = o && o.l && o.l === id && !o.bye;
    return h('div', { class: 'tu-mc-r' + (win ? ' win' : '') + (lose ? ' lose' : '') + (t ? '' : ' tbd'), style: t ? `--c:${bandHex(t.color)}` : '' },
      h('i', { class: 'tu-mc-bar' }), h('span', { class: 'tu-mc-n' }, t ? t.name : tuSrcLabel(T, src)), win && m.stage === 'ko' && m.sa === m.sb ? h('span', { class: 'tu-mc-adv' }, 'weiter') : null, score(k));
  };
  const tie = m.stage === 'ko' && ready && done && m.sa === m.sb;
  const ort = T.orte && T.orte[m.field];
  return h('div', { class: 'tu-mc' + (done ? ' done' : '') + (opts.big ? ' big' : '') + (ready ? '' : ' wait') },
    h('div', { class: 'tu-mc-h' }, h('span', tuStageLabel(m)), ort ? h('span', { class: 'tu-mc-f' }, ort) : null,
      opts.live && ready ? h('button', { type: 'button', class: 'tu-mc-live', title: 'Live zählen mit Uhr', 'aria-label': 'Live zählen', onclick: () => tuLive(T, m, opts.onchange) }, icon('play', 16)) : null),
    row(a, m.a, 'sa'), row(b, m.b, 'sb'),
    tie && opts.edit ? h('div', { class: 'tu-tie' }, 'Unentschieden. Wer kommt weiter?', h('button', { type: 'button', class: 'btn small' + (m.win === 'a' ? ' primary' : ''), onclick: () => { m.win = 'a'; tuSave(); redraw(); } }, (tuTeam(a) || {}).name || 'A'), h('button', { type: 'button', class: 'btn small' + (m.win === 'b' ? ' primary' : ''), onclick: () => { m.win = 'b'; tuSave(); redraw(); } }, (tuTeam(b) || {}).name || 'B')) : null);
}
/* Zeitplan: Zeitleiste links, rechts die Spiele dieses Zeitfensters. Das nächste offene Zeitfenster ist hervorgehoben. */
function tuPlan(T, opts = {}) {
  const ms = T.matches.filter((m) => m.slot != null).sort((a, b) => a.slot - b.slot || a.field - b.field);
  ms.forEach((m, i) => { m.no = i + 1; });
  const by = {}; ms.forEach((m) => (by[m.slot] = by[m.slot] || []).push(m));
  let slots = Object.keys(by).map(Number).sort((x, y) => x - y); const slots0 = slots.slice();
  const isDone = (s) => by[s].every((m) => m.sa != null && m.sb != null);
  const nextSlot = slots.find((s) => !isDone(s));
  if (opts.next) slots = slots.filter((s) => !isDone(s)).slice(0, opts.next);
  const playing = (s) => new Set(by[s].flatMap((m) => [tuWho(T, m.a), tuWho(T, m.b)]).filter(Boolean));
  return slots.map((s) => {
    const now = s === nextSlot, dn = isDone(s);
    const pre = by[s].every((m) => m.stage !== 'ko'), pl = playing(s), rest = pre ? T.teams.filter((id) => tuTeam(id) && !pl.has(id)) : [];
    return h('section', { class: 'tu-sl' + (now ? ' now' : '') + (dn ? ' done' : '') + (opts.big ? ' big' : '') },
      h('div', { class: 'tu-sl-t' }, h('small', 'Runde'), h('b', String(slots0.indexOf(s) + 1)), now ? h('span', { class: 'tu-sl-tag' }, 'als Nächstes') : dn ? h('span', { class: 'tu-sl-ok' }, icon('check', 16)) : null),
      h('div', { class: 'tu-sl-b' }, h('div', { class: 'tu-sl-g', style: `--f:${Math.max(1, (T.orte || []).length)}` }, by[s].map((m) => tuMatchCard(T, m, opts))),
        rest.length ? h('div', { class: 'tu-sl-rest' }, h('span', 'Pause:'), rest.map((id) => tuChip(id))) : null));
  });
}
function tuProgress(T) {
  const all = T.matches.filter((m) => !tuIsBye(m)), d = all.filter((m) => m.sa != null && m.sb != null).length;
  const last = Math.max(0, ...T.matches.filter((m) => m.slot != null).map((m) => m.slot));
  return h('div', { class: 'tu-prog' }, h('div', { class: 'tu-prog-t' }, h('b', d + ' von ' + all.length + ' Spielen'), h('span', { class: 'mp-dim' }, (last + 1) + (last ? ' Runden' : ' Runde') + ' · ' + (T.orte || []).length + (T.orte.length === 1 ? ' Spielfeld' : ' Spielfelder'))), h('div', { class: 'tu-prog-bar' }, h('i', { style: `width:${all.length ? Math.round((d / all.length) * 100) : 0}%` })));
}
function tuBracket(T, big) {
  const ko = T.matches.filter((m) => m.stage === 'ko'); if (!ko.length) return null;
  const R = Math.max(...ko.map((m) => m.kr));
  const col = (kr) => h('div', { class: 'tu-bcol' }, h('h3', koName(2 ** (R - kr))), ko.filter((m) => m.kr === kr && !m.third).sort((a, b) => a.ki - b.ki).map((m) => {
    const a = tuWho(T, m.a), b = tuWho(T, m.b), o = tuOutcome(T, m);
    const line = (id, src, sc) => h('div', { class: 'tu-bl' + (o && o.w && o.w === id ? ' win' : '') }, id ? tuChip(id, big) : h('span', { class: 'tu-chip ghost' + (big ? ' big' : '') }, id === null ? 'Freilos' : tuSrcLabel(T, src)), h('b', sc == null ? '' : String(sc)));
    return h('div', { class: 'tu-bm' }, line(a, m.a, m.sa), line(b, m.b, m.sb));
  }));
  const kids = []; for (let k = 1; k <= R; k++) kids.push(col(k));
  const third = ko.find((m) => m.third);
  return h('div', { class: 'tu-bracket' + (big ? ' big' : '') }, kids, third ? h('div', { class: 'tu-bcol' }, h('h3', 'Platz 3'), h('div', { class: 'tu-bm' }, [['a', 'sa'], ['b', 'sb']].map(([k, sk]) => { const id = tuWho(T, third[k]); const o = tuOutcome(T, third); return h('div', { class: 'tu-bl' + (o && o.w === id && id ? ' win' : '') }, id ? tuChip(id, big) : h('span', { class: 'tu-chip ghost' }, tuSrcLabel(T, third[k])), h('b', third[sk] == null ? '' : String(third[sk]))); }))) : null);
}
function tuStandings(T, big) {
  if (T.typ === 'liga') return [tuTableView(T, T.teams, T.matches, big)];
  const out = [];
  if (T.typ === 'gruppen' && T.grp) out.push(h('div', { class: 'tu-groups' }, T.grp.map((g, gi) => h('div', { class: 'tu-gbox' }, h('h3', 'Gruppe ' + GL[gi]), tuTableView(T, g, T.matches.filter((m) => m.stage === 'grp' && m.g === gi), big)))));
  const br = tuBracket(T, big); if (br) out.push(br);
  return out;
}
function tuChampion(T) {
  if (T.typ === 'liga') { const done = T.matches.length && T.matches.every((m) => m.sa != null && m.sb != null); return done ? tuTable(T, T.teams, T.matches)[0].id : null; }
  const fin = T.matches.filter((m) => m.stage === 'ko' && !m.third).sort((a, b) => b.kr - a.kr)[0]; const o = fin && tuOutcome(T, fin); return o && o.w ? o.w : null;
}
function tuStats(T) {
  const S2 = {}; T.teams.forEach((id) => (S2[id] = { id, sp: 0, s: 0, u: 0, n: 0, tp: 0, tm: 0 }));
  T.matches.forEach((m) => { const a = tuWho(T, m.a), b = tuWho(T, m.b); if (!S2[a] || !S2[b] || m.sa == null || m.sb == null) return; const A = S2[a], B = S2[b]; A.sp++; B.sp++; A.tp += m.sa; A.tm += m.sb; B.tp += m.sb; B.tm += m.sa; if (m.sa > m.sb) { A.s++; B.n++; } else if (m.sb > m.sa) { B.s++; A.n++; } else { A.u++; B.u++; } });
  const rows = Object.values(S2).filter((r) => r.sp);
  const played = T.matches.filter((m) => m.sa != null && m.sb != null && !tuIsBye(m)), goals = played.reduce((x, m) => x + m.sa + m.sb, 0);
  const best = (f, lab, fmt) => { if (!rows.length) return null; const r = rows.slice().sort((x, y) => f(y) - f(x))[0]; return h('div', { class: 'tu-stat' }, h('span', { class: 'mp-dim' }, lab), tuChip(r.id), h('b', fmt(r))); };
  const champ = tuChampion(T);
  return h('div', { class: 'tu-stats' },
    champ ? h('div', { class: 'tu-champ' }, h('span', '🏆'), h('div', h('span', { class: 'mp-dim' }, 'Turniersieger'), tuChip(champ, true))) : null,
    h('div', { class: 'tu-kpis' }, h('div', h('b', played.length + ' / ' + T.matches.filter((m) => !tuIsBye(m)).length), h('span', 'Spiele gespielt')), h('div', h('b', String(goals)), h('span', 'Tore oder Punkte')), h('div', h('b', played.length ? (goals / played.length).toFixed(1).replace('.', ',') : '–'), h('span', 'je Spiel'))),
    h('div', { class: 'tu-bests' }, best((r) => r.tp / r.sp, 'Bester Angriff', (r) => (r.tp / r.sp).toFixed(1).replace('.', ',') + ' je Spiel'), best((r) => -r.tm / r.sp, 'Beste Abwehr', (r) => (r.tm / r.sp).toFixed(1).replace('.', ',') + ' Gegentore je Spiel'), best((r) => r.s, 'Meiste Siege', (r) => r.s + ' Siege')),
    rows.length ? h('div', { class: 'tu-tw' }, h('table', { class: 'tu-table' }, h('thead', h('tr', ['Team', 'Spiele', 'Siege', 'Unent.', 'Niederl.', 'Tore', 'Gegentore'].map((x) => h('th', x)))), h('tbody', rows.map((r) => h('tr', h('td', tuChip(r.id)), ...[r.sp, r.s, r.u, r.n, r.tp, r.tm].map((v) => h('td', String(v)))))))) : h('p', { class: 'mp-dim' }, 'Sobald Ergebnisse eingetragen sind, erscheinen hier die Zahlen.'));
}

/* Live zählen: große Anzeige mit Uhr, Ergebnis geht direkt in den Spielplan */
function tuLive(T, m, after) {
  const a = tuWho(T, m.a), b = tuWho(T, m.b); let sa = m.sa || 0, sb = m.sb || 0, rem = T.dur * 60, run = false, endAt = 0;
  const fmt = (s) => Math.floor(s / 60) + ':' + pad2(Math.floor(s % 60));
  const clockEl = h('div', { class: 'tu-lclock' }, fmt(rem)), go = h('button', { type: 'button', class: 'btn primary big' });
  const scA = h('div', { class: 'tu-lsc' }, String(sa)), scB = h('div', { class: 'tu-lsc' }, String(sb));
  const side = (id, el, d) => { const t = tuTeam(id); return h('div', { class: 'tu-lside', style: `--c:${bandHex(t.color)};--ink:${bandInk(t.color)}` }, h('div', { class: 'tu-lname' }, t.name), h('button', { type: 'button', class: 'tu-lbtn', onclick: () => { d(1); } }, el), h('button', { type: 'button', class: 'btn small', onclick: () => d(-1) }, '− 1')); };
  const upd = () => { scA.textContent = sa; scB.textContent = sb; };
  const paintGo = () => go.replaceChildren(icon(run ? 'pause' : 'play', 24), run ? 'Pause' : 'Anpfiff');
  const iv = setInterval(() => { if (!run) return; const r = Math.max(0, (endAt - Date.now()) / 1000); clockEl.textContent = fmt(r); if (r <= 0) { run = false; rem = 0; Snd.play('gong'); paintGo(); } }, 250);
  go.onclick = () => { Snd.unlock(); if (run) { rem = Math.max(0, (endAt - Date.now()) / 1000); run = false; } else { if (rem <= 0) rem = T.dur * 60; endAt = Date.now() + rem * 1000; run = true; } paintGo(); };
  paintGo();
  Dialog.open({ title: tuStageLabel(m) + ((T.orte && T.orte[m.field]) ? ' · ' + T.orte[m.field] : ''), wide: true,
    body: h('div', { class: 'tu-live' }, side(a, scA, (d) => { sa = Math.max(0, sa + d); upd(); }), h('div', { class: 'tu-lmid' }, clockEl, go), side(b, scB, (d) => { sb = Math.max(0, sb + d); upd(); })),
    buttons: [{ label: 'Abbrechen', value: false }, { label: 'Ergebnis eintragen', value: true, primary: true }] }).then((ok) => {
    clearInterval(iv); if (!ok) return; m.sa = sa; m.sb = sb; if (sa !== sb) m.win = null; tuSave(); if (after) after();
    if (m.stage === 'ko' && sa === sb) toast('Unentschieden im K.-o.-Spiel: Bitte im Spielplan auswählen, wer weiterkommt.', 4200);
  });
}

/* Turnier direkt aus einer Einteilung starten: Modus, Felder, Spieldauer wählen, fertig */
async function tuQuickStart(c, groups) {
  if (groups.length < 2) return toast('Für ein Turnier braucht es mindestens zwei Teams.');
  const k = groups.length;
  let typ = k <= 5 ? 'liga' : 'gruppen', F = clamp(Math.floor(k / 2), 1, Math.max(1, TU.orte.length)), dur = Store.get('tu.dur', 8), pause = Store.get('tu.pause', 2), legs = 1, sport = Store.get('tu.sport', '⚽');
  const est = h('p', { class: 'hint' });
  const calc = () => { const n = typ === 'liga' ? (k * (k - 1) / 2) * legs : typ === 'ko' ? k - 1 : null; est.textContent = n != null ? n + ' Spiele, auf ' + F + (F === 1 ? ' Feld' : ' Feldern') + ' etwa ' + Math.ceil(n / F) * (dur + pause) + ' Minuten.' : 'Gruppenphase mit anschließendem K.-o.-System, auf ' + F + (F === 1 ? ' Feld.' : ' Feldern.'); };
  const sp = tuSportPicker(sport, (e) => { sport = e; });
  const names = groups.map((g, i) => 'Team ' + BAND[i % BAND.length][1]);
  const legsRow = h('div', { class: 'tu-f' }, h('span', 'Begegnungen'), stepper(legs, 1, 3, (v) => { legs = v; calc(); }, (v) => (v === 1 ? 'einmal' : v + '-mal')));
  const modeSeg = seg([['liga', 'Jeder gegen jeden'], ['ko', 'K.-o.'], ['gruppen', 'Gruppen + K.-o.']], typ, (v) => { typ = v; legsRow.hidden = v === 'ko'; calc(); });
  legsRow.hidden = typ === 'ko'; calc();
  const ok = await Dialog.open({ title: 'Turnier mit ' + k + ' Teams', wide: true, body: [
    h('div', { class: 'tu-qs-teams' }, groups.map((g, i) => { const inp = h('input', { class: 'tu-chipin', value: names[i], 'aria-label': 'Name von ' + names[i], size: Math.max(6, names[i].length) }); inp.addEventListener('input', () => { names[i] = inp.value.trim() || 'Team ' + BAND[i % BAND.length][1]; inp.size = Math.max(6, inp.value.length); }); return h('label', { class: 'tu-chip tu-chipedit', style: `--c:${BAND[i % BAND.length][2]};--ink:${bandInk(BAND[i % BAND.length][0])}`, title: 'Zum Umbenennen antippen' }, h('i'), inp); })),
    h('div', { class: 'tu-f' }, h('span', 'Sportart'), sp),
    h('div', { class: 'tu-f' }, h('span', 'Modus'), modeSeg), legsRow,
    h('div', { class: 'row wrap' }, h('div', { class: 'tu-f' }, h('span', 'Spielfelder'), stepper(F, 1, 8, (v) => { F = v; calc(); }, (v) => v + (v === 1 ? ' Feld' : ' Felder'))),
      h('div', { class: 'tu-f' }, h('span', 'Spieldauer'), stepper(dur, 1, 45, (v) => { dur = v; calc(); }, (v) => v + ' min')),
      h('div', { class: 'tu-f' }, h('span', 'Wechselpause'), stepper(pause, 0, 15, (v) => { pause = v; calc(); }, (v) => v + ' min'))),
    est], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Los geht’s', value: true, primary: true }] });
  if (!ok) return;
  Store.set('tu.dur', dur); Store.set('tu.pause', pause); Store.set('tu.sport', sport);
  while (TU.orte.length < F) TU.orte.push('Feld ' + (TU.orte.length + 1));
  const ids = tuTeamsFromGroups(groups, c ? c.name : '', names);
  const d = new Date(), start = Math.ceil((d.getHours() * 60 + d.getMinutes() + 1) / 5) * 5;
  const T = Object.assign(Turnier.blank(), { name: (c ? c.name + ' · ' : '') + d.getDate() + '.' + (d.getMonth() + 1) + '.', sport, typ, teams: ids, legs, dur, pause, orte: TU.orte.slice(0, F), start: pad2(Math.floor(start / 60) % 24) + ':' + pad2(start % 60), third: k >= 4, groups: k >= 12 ? 4 : 2, adv: 2 });
  tuGenerate(T); TU.list.push(T); TU.cur = T.id; tuSave();
  Turnier.view = 'turnier'; Turnier.sub = 'plan'; Store.set('tu.view', 'turnier');
  tuOpenAdmin();
  toast('Turnier angelegt.');
}

const Turnier = {
  view: Store.get('tu.view', 'liste'), sub: 'details',
  blank() { return { id: uid(), name: 'Neues Turnier', sport: '⚽', typ: 'liga', teams: [], legs: 1, pts: { s: 3, u: 1, n: 0 }, rank: 'diff', groups: 2, adv: 2, third: false, start: '08:00', dur: 8, pause: 2, orte: TU.orte.slice(0, 1), matches: [], created: Date.now() }; },
  admin(box) {
    const T = TU.list.find((x) => x.id === TU.cur);
    if (this.view === 'turnier' && T) return this.detail(box, T);
    const nav = seg([['liste', 'Turniere'], ['teams', 'Teams'], ['orte', 'Spielorte']], this.view === 'turnier' ? 'liste' : this.view, (v) => { this.view = v; Store.set('tu.view', v); this.redraw(box); });
    const inner = h('div', { class: 'mp-scroll' });
    box.replaceChildren(h('div', { class: 'mp-col' }, h('div', { class: 'tu-nav' }, nav), inner));
    if (this.view === 'teams') return this.teamsView(inner);
    if (this.view === 'orte') return this.orteView(inner);
    const card = (t) => { const n = t.matches.filter((m) => !tuIsBye(m)), d = n.filter((m) => m.sa != null && m.sb != null).length, ch = tuChampion(t);
      return h('div', { class: 'tu-card' }, h('button', { type: 'button', class: 'tu-card-main', onclick: () => { TU.cur = t.id; tuSave(); this.view = 'turnier'; this.sub = t.matches.length ? 'plan' : 'details'; this.redraw(box); } },
        h('span', { class: 'tu-emoji' }, t.sport), h('b', t.name), h('span', { class: 'mp-dim' }, TU_TYP[t.typ] + ' · ' + t.teams.length + ' Teams'), h('span', { class: 'mp-blue' }, n.length ? d + ' von ' + n.length + ' Spielen gespielt' : 'noch kein Spielplan'), ch ? h('span', { class: 'tu-mini-ch' }, '🏆 ', (tuTeam(ch) || {}).name) : null),
        h('div', { class: 'tu-card-act' }, h('button', { type: 'button', class: 'ibtn', title: 'Kopieren', 'aria-label': 'Kopieren', onclick: () => { const c2 = JSON.parse(JSON.stringify(t)); c2.id = uid(); c2.name = t.name + ' (Kopie)'; c2.matches = []; TU.list.push(c2); tuSave(); this.redraw(box); } }, icon('copy', 20)),
          h('button', { type: 'button', class: 'ibtn', title: 'Löschen', 'aria-label': 'Löschen', onclick: async () => { if (await Dialog.confirm('Das Turnier »' + t.name + '« mit allen Ergebnissen löschen?', 'Löschen', true)) { TU.list = TU.list.filter((x) => x !== t); tuSave(); this.redraw(box); } } }, icon('trash', 20)))); };
    inner.append(h('div', { class: 'tu-cards' }, TU.list.map(card), h('button', { type: 'button', class: 'tu-card tu-add', onclick: () => { const t = this.blank(); TU.list.push(t); TU.cur = t.id; tuSave(); this.view = 'turnier'; this.sub = 'details'; this.redraw(box); } }, icon('plus', 34), h('b', 'Neues Turnier'))));
  },
  redraw(box) { this.admin(box); },
  teamsView(inner) {
    const draw = () => inner.replaceChildren(h('div', { class: 'tu-tcards' }, TU.teams.map((t) => {
      const col = bandHex(t.color);
      const colBtn = h('button', { type: 'button', class: 'tu-colbtn', title: 'Farbe: ' + bandOf(t.color)[1], 'aria-label': 'Farbe ändern, jetzt ' + bandOf(t.color)[1], onclick: (e) => tuColorMenu(e.currentTarget, t.color, (b) => { const old = 'Team ' + bandOf(t.color)[1]; t.color = b[0]; if (t.name === old) t.name = 'Team ' + b[1]; tuSave(); draw(); }) },
        h('span', { class: 'tu-shield', style: `--c:${col}` }), icon('down', 14));
      const nm = h('input', { class: 'tu-tname', value: t.name, 'aria-label': 'Teamname' }); nm.addEventListener('change', () => { t.name = nm.value.trim() || t.name; nm.value = t.name; tuSave(); });
      nm.addEventListener('keydown', (e) => { if (e.key === 'Enter') nm.blur(); });
      const editMembers = async () => {
        const v = await Dialog.prompt('Mitglieder von ' + t.name, (t.members || []).join('\n'), { multiline: true, rows: 10, placeholder: 'Ein Name je Zeile', ok: 'Sichern' });
        if (v == null) return; t.members = v.split('\n').map((s) => s.trim()).filter(Boolean); tuSave(); draw();
      };
      const del = async () => { const used = TU.list.some((x) => x.teams.includes(t.id)); if (!(await Dialog.confirm(used ? 'Dieses Team spielt in einem Turnier mit. Trotzdem löschen?' : 'Team »' + t.name + '« löschen?', 'Löschen', true))) return; TU.teams = TU.teams.filter((x) => x !== t); TU.list.forEach((x) => { x.teams = x.teams.filter((id) => id !== t.id); }); tuSave(); draw(); };
      const more = h('button', { type: 'button', class: 'tu-tmore', title: 'Mehr', 'aria-label': 'Mehr zu ' + t.name, onclick: (e) => kmMenu(e.currentTarget, [{ label: 'Mitglieder bearbeiten', icon: 'edit', fn: editMembers }, { sep: true }, { label: 'Team löschen', icon: 'trash', danger: true, fn: del }]) }, icon('more', 20));
      const mem = (t.members || []).length
        ? h('ul', { class: 'tu-mlist' }, t.members.map((m) => h('li', m)))
        : h('button', { type: 'button', class: 'tu-mnone', onclick: editMembers }, 'Mitglieder eintragen');
      return h('div', { class: 'tu-tcard tu-tcard2', style: `--c:${col}` }, h('div', { class: 'tu-thead' }, colBtn, nm, more), mem);
    }), h('button', { type: 'button', class: 'tu-tcard tu-add', onclick: () => { tuNewTeam(); tuSave(); draw(); } }, icon('plus', 30), h('b', 'Neues Team'))));
    draw();
  },
  orteView(inner) {
    const draw = () => inner.replaceChildren(h('p', { class: 'mp-dim mp-note' }, 'Spielorte sind Felder oder Hallenteile, auf denen gleichzeitig gespielt wird.'),
      h('div', { class: 'mp-list' }, TU.orte.map((o, i) => { const inp = h('input', { class: 'inp', value: o, 'aria-label': 'Name des Spielorts' }); inp.addEventListener('change', () => { const old = TU.orte[i]; TU.orte[i] = inp.value.trim() || o; TU.list.forEach((t) => { t.orte = t.orte.map((x) => (x === old ? TU.orte[i] : x)); }); tuSave(); }); return h('div', { class: 'mp-row' }, h('span', { class: 'mp-ric' }, '🏟️'), inp, ibtn('trash', 'Löschen', () => { TU.orte.splice(i, 1); tuSave(); draw(); })); })),
      h('button', { type: 'button', class: 'btn', onclick: () => { TU.orte.push('Feld ' + (TU.orte.length + 1)); tuSave(); draw(); } }, icon('plus', 20), 'Spielort hinzufügen'));
    draw();
  },
  detail(box, T) {
    const subs = [['details', 'Details'], ['teams', 'Teams'], ['plan', 'Spielplan'], ['tabelle', T.typ === 'ko' ? 'Turnierbaum' : 'Tabelle'], ['stat', 'Statistik']];
    const body = h('div', { class: 'mp-scroll' });
    const head = h('div', { class: 'tu-dhead' }, h('button', { type: 'button', class: 'mp-round', 'aria-label': 'Zurück', title: 'Alle Turniere', onclick: () => { this.view = 'liste'; Store.set('tu.view', 'liste'); this.redraw(box); } }, icon('back', 22)),
      h('div', { class: 'tu-dt' }, h('b', T.sport + ' ' + T.name), h('span', { class: 'mp-dim' }, TU_TYP[T.typ])),
      seg(subs, this.sub, (v) => { this.sub = v; draw(); }),
      h('div', { class: 'row tu-dact' }, ibtn('trash', 'Turnier löschen', () => tuDelete(T, () => this.redraw(box))), h('button', { type: 'button', class: 'btn small primary', onclick: () => tuOpenBoard(T.id) }, icon('show', 18), 'An der Tafel zeigen')));
    box.replaceChildren(h('div', { class: 'mp-col' }, head, body));
    const draw = () => { body.replaceChildren(); this['d_' + this.sub](body, T, draw, box); };
    draw();
  },
  async regen(T, draw) {
    if (T.teams.length < 2) return toast('Bitte zuerst mindestens zwei Teams auswählen.');
    if (T.matches.some((m) => m.sa != null) && !(await Dialog.confirm('Der Spielplan wird neu erstellt. Alle eingetragenen Ergebnisse gehen dabei verloren.', 'Neu erstellen', true))) return;
    if (!T.orte.length) T.orte = TU.orte.slice(0, 1);
    tuGenerate(T); tuSave(); this.sub = 'plan'; draw();
  },
  d_details(body, T, draw, box) {
    const field = (label, el, hint) => h('div', { class: 'tu-f' }, h('span', label), el, hint ? h('small', { class: 'mp-dim' }, hint) : null);
    const nm = h('input', { class: 'inp', value: T.name, 'aria-label': 'Name' }); nm.addEventListener('change', () => { T.name = nm.value.trim() || 'Turnier'; tuSave(); this.detail(box, T); });
    const sport = tuSportPicker(T.sport, (e) => { T.sport = e; tuSave(); const t = box.querySelector('.tu-dt b'); if (t) t.textContent = T.sport + ' ' + T.name; });
    const orte = h('div', { class: 'chips' }, TU.orte.map((o) => { const b = h('button', { type: 'button', class: 'chip' + (T.orte.includes(o) ? ' on' : '') }, o); b.onclick = () => { if (T.orte.includes(o)) { if (T.orte.length > 1) T.orte = T.orte.filter((x) => x !== o); } else T.orte = TU.orte.filter((x) => x === o || T.orte.includes(x)); tuSave(); if (T.matches.length) tuSchedule(T); draw(); }; return b; }), h('button', { type: 'button', class: 'chip', onclick: () => { this.view = 'orte'; this.redraw(box); } }, '+ Spielorte verwalten'));
    const ptsRow = h('div', { class: 'row wrap' }, ...[['s', 'Sieg'], ['u', 'Unentschieden'], ['n', 'Niederlage']].map(([k, l]) => h('span', { class: 'row' }, h('span', { class: 'mp-dim' }, l), stepper(T.pts[k], 0, 5, (v) => { T.pts[k] = v; tuSave(); }))));
    const isKo = T.typ !== 'liga', hasGr = T.typ !== 'ko';
    body.append(h('div', { class: 'tu-form' },
      field('Name', nm), field('Sportart', sport),
      field('Modus', seg(Object.entries(TU_TYP).map(([k, v]) => [k, v]), T.typ, (v) => { T.typ = v; tuSave(); this.detail(box, T); })),
      hasGr ? field('Begegnungen', stepper(T.legs, 1, 4, (v) => { T.legs = v; tuSave(); }, (v) => (v === 1 ? 'einmal' : v + '-mal')), 'Wie oft spielt jedes Team gegen jedes andere (in der Liga oder Gruppe)?') : null,
      T.typ === 'gruppen' ? field('Gruppen', h('div', { class: 'row wrap' }, stepper(T.groups, 1, 8, (v) => { T.groups = v; tuSave(); }, (v) => v + (v === 1 ? ' Gruppe' : ' Gruppen')), h('span', { class: 'mp-dim' }, 'weiter kommen je Gruppe'), stepper(T.adv, 1, 4, (v) => { T.adv = v; tuSave(); }))) : null,
      hasGr ? field('Punkte', ptsRow) : null,
      hasGr ? field('Bei Punktgleichheit', seg([['diff', 'Tordifferenz'], ['direkt', 'Direkter Vergleich']], T.rank, (v) => { T.rank = v; tuSave(); })) : null,
      isKo ? field('Spiel um Platz 3', toggle('ausspielen', T.third, (v) => { T.third = v; tuSave(); }, 'tuThird')) : null,
      field('Spiele', h('div', { class: 'row wrap' }, h('span', { class: 'mp-dim' }, 'Spieldauer'), stepper(T.dur, 1, 60, (v) => { T.dur = v; tuSave(); }, (v) => v + ' min'), h('span', { class: 'mp-dim' }, 'Pause'), stepper(T.pause, 0, 30, (v) => { T.pause = v; tuSave(); }, (v) => v + ' min'))),
      field('Spielorte', orte, 'Auf so vielen Feldern wird gleichzeitig gespielt.'),
      h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn primary big', onclick: () => this.regen(T, draw) }, icon('cal', 22), T.matches.length ? 'Spielplan neu erstellen' : 'Spielplan erstellen'),
        T.matches.length ? h('button', { type: 'button', class: 'btn', onclick: () => { tuSchedule(T); tuSave(); toast('Runden und Felder sind neu verteilt, die Ergebnisse bleiben.'); } }, 'Nur Runden und Felder neu verteilen') : null)));
  },
  d_teams(body, T, draw) {
    const sel = h('div', { class: 'tu-pick' }, TU.teams.map((t) => {
      const on = T.teams.includes(t.id);
      return h('button', { type: 'button', class: 'tu-pick-b' + (on ? ' on' : ''), style: `--c:${bandHex(t.color)}`, onclick: () => { if (on) T.teams = T.teams.filter((x) => x !== t.id); else T.teams.push(t.id); tuSave(); draw(); } }, h('span', { class: 'tu-shield', style: `--c:${bandHex(t.color)}` }), h('b', t.name), h('small', (t.members || []).length ? t.members.length + ' Mitglieder' : ''), on ? icon('check', 20) : null);
    }));
    const order = T.teams.length ? h('div', { class: 'mp-group' }, h('h3', { class: 'mp-gt' }, 'Reihenfolge (für Setzliste und Gruppen)'), h('div', { class: 'mp-list' }, T.teams.map((id, i) => h('div', { class: 'mp-row' }, h('span', { class: 'mp-ric' }, String(i + 1)), h('button', { type: 'button', class: 'tu-chipbtn', title: 'Umbenennen', onclick: () => tuRename(id, draw) }, tuChip(id)), h('span', { class: 'row', style: 'margin-left:auto' }, ibtn('edit', 'Umbenennen', () => tuRename(id, draw)), ibtn('up', 'Nach oben', () => { if (i) { [T.teams[i - 1], T.teams[i]] = [T.teams[i], T.teams[i - 1]]; tuSave(); draw(); } }), ibtn('down', 'Nach unten', () => { if (i < T.teams.length - 1) { [T.teams[i + 1], T.teams[i]] = [T.teams[i], T.teams[i + 1]]; tuSave(); draw(); } }))))),
      h('button', { type: 'button', class: 'btn small', onclick: () => { T.teams = shuffled(T.teams); tuSave(); draw(); } }, icon('shuffle', 18), 'Reihenfolge auslosen')) : null;
    body.append(h('p', { class: 'mp-dim mp-note' }, 'Teams antippen, die mitspielen. Danach unter »Details« den Spielplan erstellen.'), sel,
      h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: () => { const t = tuNewTeam(); T.teams.push(t.id); tuSave(); draw(); } }, icon('plus', 20), 'Neues Team'),
        h('button', { type: 'button', class: 'btn', onclick: () => this.fromClass(T, draw) }, icon('shuffle', 20), 'Aus einer Klasse bilden')), order);
  },
  async fromClass(T, draw) {
    const c = curClass(); if (!c || !c.students.length) return toast('Bitte links zuerst eine Klasse mit Namen wählen.');
    let n = 4; const pf = teamPrefs();
    const ok = await Dialog.open({ title: 'Teams aus ' + c.name, body: [h('div', { class: 'row wrap' }, h('span', 'Anzahl Teams'), stepper(n, 2, 12, (v) => { n = v; })), h('p', { class: 'hint' }, 'Es spielen alle, die heute dabei sind (Anwesenheit unter »Teams«). ' + (pf.balance ? 'Ausgewogen nach der Einschätzung ' + (pf.kind === 'sp' ? 'Sport' : 'Allgemein') + '. ' : '') + 'Die Farben folgen den Parteibändern: Rot, Gelb, Blau, Grün, dann Pink und Lila.')], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Teams bilden', value: true, primary: true }] });
    if (!ok) return;
    const groups = makeTeams(presentPeople(c, pf.kind), n, { balance: pf.balance && Vault.open() });
    const ids = tuTeamsFromGroups(groups.map((g) => g.map((p) => uName(p))), c.name);
    ids.forEach((id) => { if (!T.teams.includes(id)) T.teams.push(id); }); tuSave(); draw();
  },
  d_plan(body, T, draw) {
    if (!T.matches.length) { body.append(emptyState('cal', 'Noch kein Spielplan', '', h('button', { type: 'button', class: 'btn primary', onclick: () => this.regen(T, draw) }, 'Spielplan erstellen'))); return; }
    body.append(tuProgress(T), h('div', { class: 'tu-plan' }, tuPlan(T, { edit: true, live: true, onchange: draw })));
  },
  d_tabelle(body, T, draw) { body.append(...(T.matches.length ? tuStandings(T, false) : [h('p', { class: 'mp-dim' }, 'Noch kein Spielplan.')])); },
  d_stat(body, T) { body.append(tuStats(T)); },
};

/* ----- Tafel: Turnier groß für alle ----- */
registerTool({
  id: 'turnier', name: 'Turnier', icon: 'trophy', group: 'extra',
  create(root) {
    let tab = Store.get('tu.board', 'tabelle');
    const body = h('div', { class: 'tu-board-body' }), sel = h('select', { class: 'inp', 'aria-label': 'Turnier' });
    const head = h('div', { class: 'row between wrap tu-board-head' }, sel, seg([['tabelle', 'Tabelle'], ['naechste', 'Nächste Spiele'], ['plan', 'Spielplan']], tab, (v) => { tab = v; Store.set('tu.board', v); draw(); }));
    sel.addEventListener('change', () => { TU.cur = sel.value; tuSave(); });
    const draw = () => {
      sel.replaceChildren(...TU.list.map((t) => h('option', { value: t.id }, t.sport + ' ' + t.name)));
      const T = TU.list.find((x) => x.id === TU.cur) || TU.list[TU.list.length - 1];
      if (!T) { body.replaceChildren(emptyState('trophy', 'Noch kein Turnier', '', h('button', { type: 'button', class: 'btn primary', onclick: () => tuOpenAdmin() }, 'Turnier anlegen'))); return; }
      sel.value = T.id;
      if (!T.matches.length) { body.replaceChildren(emptyState('cal', T.name, 'Für dieses Turnier gibt es noch keinen Spielplan.')); return; }
      const champ = tuChampion(T);
      const top = champ ? h('div', { class: 'tu-board-champ' }, '🏆 ', tuChip(champ, true), ' gewinnt!') : null;
      if (tab === 'tabelle') body.replaceChildren(top || '', ...tuStandings(T, true));
      else if (tab === 'naechste') { const rows = tuPlan(T, { next: 2, big: true, edit: true, live: true, onchange: draw }); body.replaceChildren(top || '', rows.length ? h('div', { class: 'tu-plan' }, rows) : h('p', { class: 'tu-big-hint' }, 'Alle Spiele sind gespielt.')); }
      else { body.replaceChildren(tuProgress(T), h('div', { class: 'tu-plan' }, tuPlan(T, { big: true, edit: true, live: true, onchange: draw }))); }
    };
    root.append(h('div', { class: 'tu-board' }, head, body));
    bus.on('turniere', () => { if (!root.contains(document.activeElement)) draw(); });
    this.draw = draw; draw();
  },
  onShow() { if (this.draw) this.draw(); },
});
/* Farbwahl als kleines Menü am Farbsymbol */
function tuColorMenu(anchor, cur, pick) {
  kmMenu(anchor, BAND.map((b) => ({ label: b[1], check: b[0] === cur, fn: () => pick(b) })));
  const pops = document.querySelectorAll('.km-menu'), pop = pops[pops.length - 1];
  if (pop) pop.querySelectorAll('.mp-pop-item').forEach((it, i) => { if (BAND[i]) it.querySelector('.km-mchk').after(h('i', { class: 'tu-swdot', style: `--c:${BAND[i][2]}` })); });
}
