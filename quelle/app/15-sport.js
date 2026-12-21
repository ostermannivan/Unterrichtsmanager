/* ---------- Sport: Anzeigetafel und Turnier ---------- */
const Sport = Object.assign({ a: 'Team A', b: 'Team B', sa: 0, sb: 0, mins: 5, teams: [], matches: [], fields: 1, link: null }, Store.get('sport', {}));
function sportSave() { Store.set('sport', { a: Sport.a, b: Sport.b, sa: Sport.sa, sb: Sport.sb, mins: Sport.mins, teams: Sport.teams, matches: Sport.matches, fields: Sport.fields, link: Sport.link }); }
function roundRobin(names) {
  const t = names.slice(); if (t.length % 2) t.push(null);
  const n = t.length, out = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) { const x = t[i], y = t[n - 1 - i]; if (x != null && y != null) out.push({ id: uid(), r: r + 1, a: r % 2 ? y : x, b: r % 2 ? x : y, sa: null, sb: null }); }
    t.splice(1, 0, t.pop());
  }
  return out;
}
function sportTable() {
  const T = {}; Sport.teams.forEach((t) => (T[t.name] = { name: t.name, sp: 0, s: 0, u: 0, n: 0, tp: 0, tm: 0, p: 0 }));
  for (const m of Sport.matches) {
    if (m.sa == null || m.sb == null || !T[m.a] || !T[m.b]) continue;
    const A = T[m.a], B = T[m.b]; A.sp++; B.sp++; A.tp += m.sa; A.tm += m.sb; B.tp += m.sb; B.tm += m.sa;
    if (m.sa > m.sb) { A.s++; B.n++; A.p += 3; } else if (m.sa < m.sb) { B.s++; A.n++; B.p += 3; } else { A.u++; B.u++; A.p++; B.p++; }
  }
  return Object.values(T).sort((x, y) => y.p - x.p || (y.tp - y.tm) - (x.tp - x.tm) || y.tp - x.tp || x.name.localeCompare(y.name, 'de'));
}
registerTool({
  id: 'sport', name: 'Sport', icon: 'sport', group: 'extra',
  create(root) {
    let tab = 'tafel'; const body = h('div', { class: 'sport-body' });
    const clock = { rem: Sport.mins * 60, running: false, endAt: 0 };
    const tabs = h('h2', { class: 'sport-title' }, 'Spielstand mit Spielzeit');
    const toTurnier = h('button', { type: 'button', class: 'btn small', onclick: () => Shell.show('turnier') }, icon('trophy', 18), 'Zum Turnier');
    let clockEl = null, goEl = null;
    const crem = () => (clock.running ? Math.max(0, (clock.endAt - Date.now()) / 1000) : clock.rem);
    const drawClock = () => { if (!clockEl || !clockEl.isConnected) return; clockEl.textContent = Timer.fmt(crem()); goEl.replaceChildren(icon(clock.running ? 'pause' : 'play', 22), clock.running ? 'Pause' : 'Anpfiff'); };
    setInterval(() => { if (clock.running && Date.now() >= clock.endAt) { clock.running = false; clock.rem = 0; Snd.play('gong'); toast('Abpfiff: Die Spielzeit ist um.'); } drawClock(); }, 250);
    const drawTafel = () => {
      const side = (k, sk, cls) => {
        const score = h('button', { type: 'button', class: 'sb-score', title: 'Antippen: ein Punkt mehr', onclick: () => { Sport[sk]++; sportSave(); score.textContent = Sport[sk]; } }, String(Sport[sk]));
        return h('div', { class: 'sb-side ' + cls },
          h('input', { class: 'sb-name', id: 'sb-' + k, value: Sport[k], 'aria-label': 'Name der Mannschaft', oninput: (e) => { Sport[k] = e.target.value; Sport.link = null; sportSave(); } }), score,
          h('div', { class: 'row center' }, h('button', { type: 'button', class: 'sb-btn', 'aria-label': 'Ein Punkt weniger', onclick: () => { Sport[sk] = Math.max(0, Sport[sk] - 1); sportSave(); score.textContent = Sport[sk]; } }, '−'), h('button', { type: 'button', class: 'sb-btn plus', 'aria-label': 'Ein Punkt mehr', onclick: () => { Sport[sk]++; sportSave(); score.textContent = Sport[sk]; } }, '+')));
      };
      clockEl = h('div', { class: 'sb-clock' });
      goEl = h('button', { type: 'button', class: 'btn primary', onclick: () => { Snd.unlock(); if (clock.running) { clock.rem = crem(); clock.running = false; } else { if (clock.rem <= 0) clock.rem = Sport.mins * 60; clock.running = true; clock.endAt = Date.now() + clock.rem * 1000; } drawClock(); } });
      const link = Sport.link && Sport.matches.find((m) => m.id === Sport.link);
      body.replaceChildren(h('div', { class: 'sb' }, side('a', 'sa', 'left'),
        h('div', { class: 'sb-mid' }, clockEl, goEl,
          h('div', { class: 'row center' }, h('span', { class: 'hint' }, 'Spielzeit'), stepper(Sport.mins, 1, 45, (v) => { Sport.mins = v; sportSave(); if (!clock.running) { clock.rem = v * 60; drawClock(); } }, (v) => v + ' min')),
          h('button', { type: 'button', class: 'btn small', onclick: () => { clock.running = false; clock.rem = Sport.mins * 60; drawClock(); } }, icon('reset', 18), 'Uhr zurück'),
          h('button', { type: 'button', class: 'btn small', onclick: () => { [Sport.a, Sport.b, Sport.sa, Sport.sb] = [Sport.b, Sport.a, Sport.sb, Sport.sa]; sportSave(); drawTafel(); } }, icon('swap', 18), 'Seiten tauschen'),
          h('button', { type: 'button', class: 'btn small', onclick: () => { Sport.sa = Sport.sb = 0; sportSave(); drawTafel(); } }, 'Auf 0 : 0'),
          link ? h('button', { type: 'button', class: 'btn small primary', onclick: () => { const flip = link.a !== Sport.a; link.sa = flip ? Sport.sb : Sport.sa; link.sb = flip ? Sport.sa : Sport.sb; Sport.link = null; Sport.sa = Sport.sb = 0; sportSave(); toast('Ergebnis steht im Spielplan.'); tabs.set('turnier', true); } }, icon('check', 18), 'Ergebnis ins Turnier') : null),
        side('b', 'sb', 'right')));
      drawClock();
    };
    const drawTurnier = () => {
      const ta = h('textarea', { class: 'inp', id: 'spTeams', rows: 5, placeholder: 'Eine Mannschaft je Zeile' }); ta.value = Sport.teams.map((t) => t.name).join('\n');
      let nTeams = Math.max(2, Sport.teams.length || 4);
      const setup = h('section', { class: 'card' }, h('h2', 'Mannschaften'),
        h('div', { class: 'sp-setup' }, h('div', { class: 'field' }, h('span', 'Namen der Mannschaften'), ta),
          h('div', { class: 'field' }, h('span', 'Oder aus der Klasse auslosen'), h('div', { class: 'row wrap' }, stepper(nTeams, 2, 10, (v) => { nTeams = v; }, (v) => v + ' Teams'),
            h('button', { type: 'button', class: 'btn', onclick: () => {
              const pool = shuffled(Zufall.pool()); const teams = Array.from({ length: nTeams }, (_, i) => ({ name: 'Team ' + (i + 1), members: [] }));
              pool.forEach((n, i) => teams[i % nTeams].members.push(n)); Sport.teams = teams; Sport.matches = []; sportSave(); drawTurnier();
            } }, icon('shuffle', 20), 'Auslosen')),
            h('p', { class: 'hint' }, 'Verteilt alle Anwesenden der gewählten Klasse zufällig.'))),
        Sport.teams.some((t) => t.members && t.members.length) ? h('div', { class: 'zuf-groups' }, Sport.teams.map((t, i) => h('div', { class: 'zuf-group', style: `--i:${i}` }, h('h3', t.name), h('ul', (t.members || []).map((n) => h('li', n)))))) : null,
        h('div', { class: 'row wrap' }, h('span', 'Spielfelder'), stepper(Sport.fields, 1, 4, (v) => { Sport.fields = v; sportSave(); drawTurnier(); }),
          h('button', { type: 'button', class: 'btn primary', onclick: async () => {
            const names = [...new Set(ta.value.split('\n').map((s) => s.trim()).filter(Boolean))];
            if (names.length < 2) return toast('Für einen Spielplan braucht es mindestens zwei Mannschaften.');
            if (Sport.matches.some((m) => m.sa != null) && !(await Dialog.confirm('Der vorhandene Spielplan mit seinen Ergebnissen wird ersetzt.', 'Neu erstellen', true))) return;
            Sport.teams = names.map((n) => Sport.teams.find((t) => t.name === n) || { name: n, members: [] }); Sport.matches = roundRobin(names); sportSave(); drawTurnier();
          } }, 'Spielplan erstellen')));
      const kids = [setup];
      if (Sport.matches.length) {
        const rounds = {}; Sport.matches.forEach((m) => (rounds[m.r] = rounds[m.r] || []).push(m));
        const numInp = (m, key) => { const i = h('input', { class: 'inp sp-num', type: 'number', min: 0, inputmode: 'numeric', id: 'm' + m.id + key, 'aria-label': 'Punkte', value: m[key] == null ? '' : m[key] }); i.addEventListener('change', () => { m[key] = i.value === '' ? null : Math.max(0, parseInt(i.value, 10) || 0); sportSave(); drawTable(); }); return i; };
        const plan = h('section', { class: 'card' }, h('h2', 'Spielplan'), Object.keys(rounds).map((r) => h('div', { class: 'sp-round' }, h('h3', 'Runde ' + r), rounds[r].map((m, i) => h('div', { class: 'sp-match' },
          Sport.fields > 1 ? h('span', { class: 'tag' }, 'Feld ' + ((i % Sport.fields) + 1)) : null, h('b', { class: 'sp-a' }, m.a), numInp(m, 'sa'), h('span', ':'), numInp(m, 'sb'), h('b', { class: 'sp-b' }, m.b),
          h('button', { type: 'button', class: 'btn small', title: 'Dieses Spiel auf der Anzeigetafel zählen', onclick: () => { Sport.a = m.a; Sport.b = m.b; Sport.sa = m.sa || 0; Sport.sb = m.sb || 0; Sport.link = m.id; sportSave(); tabs.set('tafel', true); } }, icon('sport', 18), 'Anzeigetafel'))))));
        const tblWrap = h('section', { class: 'card' });
        const drawTable = () => {
          const rows = sportTable();
          tblWrap.replaceChildren(h('h2', 'Tabelle'), h('div', { class: 'sp-table-wrap' }, h('table', { class: 'sp-table' }, h('thead', h('tr', ['Platz', 'Mannschaft', 'Sp.', 'S', 'U', 'N', 'Treffer', 'Diff.', 'Pkt.'].map((x) => h('th', x)))),
            h('tbody', rows.map((t, i) => h('tr', h('td', String(i + 1)), h('td', h('b', t.name)), h('td', String(t.sp)), h('td', String(t.s)), h('td', String(t.u)), h('td', String(t.n)), h('td', t.tp + ' : ' + t.tm), h('td', (t.tp - t.tm > 0 ? '+' : '') + (t.tp - t.tm)), h('td', h('b', String(t.p)))))))),
            h('p', { class: 'hint' }, 'Sieg 3, Unentschieden 1, Niederlage 0. Bei Gleichstand entscheidet die Differenz.'));
        };
        drawTable(); kids.push(h('div', { class: 'two' }, plan, tblWrap));
      }
      body.replaceChildren(...kids);
    };
    const draw = () => (tab === 'tafel' ? drawTafel() : drawTurnier());
    root.append(h('div', { class: 'sport' }, h('div', { class: 'row between' }, tabs, toTurnier), body));
    bus.on('class', () => { if (tab === 'turnier' && !root.contains(document.activeElement)) draw(); });
    draw();
  },
});
