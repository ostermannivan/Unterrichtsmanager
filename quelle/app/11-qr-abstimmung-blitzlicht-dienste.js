/* ---------- QR-Code ---------- */
function qrSvg(text) {
  if (typeof qrcode.stringToBytesFuncs === 'object' && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (!q.isDark(r, c)) continue; let e = c; while (e + 1 < n && q.isDark(r, e + 1)) e++; d += `M${c + 2} ${r + 2}h${e - c + 1}v1h-${e - c + 1}z`; c = e; }
  return sv('svg', { viewBox: `0 0 ${n + 4} ${n + 4}`, class: 'qr-svg', 'shape-rendering': 'crispEdges', role: 'img', 'aria-label': 'QR-Code' }, sv('rect', { width: n + 4, height: n + 4, fill: '#FFFFFF' }), sv('path', { d, fill: '#000000' }));
}
/* ---------- Abstimmung ---------- */
function notesFor(id) { if (!S.notes[id]) S.notes[id] = { text: '', hw: [] }; return S.notes[id]; }
registerTool({
  id: 'vote', name: 'Abstimmung und Blitzlicht', short: 'Abstimmung', icon: 'vote', group: 'extra',
  create(root) {
    const V = Store.get('vote', { q: '', opts: [{ l: 'Ja', n: 0 }, { l: 'Nein', n: 0 }] });
    const sv_ = () => { Store.set('vote', V); VoteLive.changed(); };
    const rows = h('div', { class: 'vote-rows' }), total = h('div', { class: 'vote-total' });
    const COL = ['#1F6FD0', '#E8890C', '#2E9E5B', '#8B4FC6', '#D8433B', '#0E8C96'];
    const q = h('input', { class: 'inp big', id: 'voteQ', placeholder: 'Frage, z. B. Welche Lösung ist richtig?', value: V.q, oninput: (e) => { V.q = e.target.value; sv_(); } });
    const draw = () => {
      const sum = V.opts.reduce((a, o) => a + o.n, 0), max = Math.max(1, ...V.opts.map((o) => o.n));
      rows.replaceChildren(...V.opts.map((o, i) => h('div', { class: 'vote-row', style: `--c:${COL[i % COL.length]}` },
        h('input', { class: 'inp vote-label', id: 'voteOpt' + i, value: o.l, 'aria-label': 'Antwort ' + (i + 1), oninput: (e) => { o.l = e.target.value; sv_(); } }),
        h('div', { class: 'vote-bar' }, h('i', { style: `width:${(o.n / max) * 100}%` }), h('span', sum ? Math.round((o.n / sum) * 100) + ' %' : '')),
        h('button', { type: 'button', class: 'vote-btn', 'aria-label': 'Eine Stimme weniger', onclick: () => { o.n = Math.max(0, o.n - 1); sv_(); draw(); } }, '−'),
        h('output', { class: 'vote-n' }, String(o.n)),
        h('button', { type: 'button', class: 'vote-btn plus', 'aria-label': 'Eine Stimme mehr', onclick: () => { o.n++; sv_(); draw(); } }, '+'),
        V.opts.length > 2 ? ibtn('x', 'Antwort entfernen', () => { V.opts.splice(i, 1); sv_(); draw(); }) : h('span', { class: 'ibtn ghost' }))));
      const c = curClass(), present = c && c.students.length ? c.students.length - Zufall.absentIds().length : null;
      total.textContent = sum + (sum === 1 ? ' Stimme' : ' Stimmen') + (present ? ' von ' + present + ' Anwesenden' : '');
    };
    const preset = (labels) => { V.opts = labels.map((l) => ({ l, n: 0 })); sv_(); draw(); };
    const votePane = h('div', { class: 'vote' }, q,
      h('div', { class: 'row wrap' }, h('span', { class: 'hint' }, 'Vorlagen'),
        h('button', { type: 'button', class: 'chip', onclick: () => preset(['Ja', 'Nein']) }, 'Ja / Nein'),
        h('button', { type: 'button', class: 'chip', onclick: () => preset(['A', 'B', 'C', 'D']) }, 'A B C D'),
        h('button', { type: 'button', class: 'chip', onclick: () => preset(['Verstanden', 'Teilweise', 'Noch nicht']) }, 'Verstanden?'),
        h('button', { type: 'button', class: 'chip', onclick: () => preset(['Stimme zu', 'Unentschieden', 'Stimme nicht zu']) }, 'Meinungsbild')),
      rows,
      h('div', { class: 'row between wrap' }, total, h('div', { class: 'row' },
        VoteLive.modeSeg(),
        h('button', { type: 'button', class: 'btn small primary vote-live-btn', onclick: () => VoteLive.start(V, sv_, draw) }, icon('qr', 18), 'Live per QR-Code'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { if (V.opts.length >= 6) return toast('Mehr als sechs Antworten werden unübersichtlich.'); V.opts.push({ l: 'Antwort ' + (V.opts.length + 1), n: 0 }); sv_(); draw(); } }, icon('plus', 18), 'Antwort'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { V.opts.forEach((o) => (o.n = 0)); VoteLive.reset(); sv_(); draw(); } }, icon('reset', 18), 'Auf null'),
        h('button', { type: 'button', class: 'btn small', onclick: () => {
          const c = curClass(); if (!c) return toast('Bitte oben zuerst eine Klasse wählen.');
          const n = notesFor(c.id), line = fmtDate(Date.now()) + ' Abstimmung' + (V.q ? ' „' + V.q + '“' : '') + ': ' + V.opts.map((o, i) => o.l + ' ' + o.n + (V.who && V.who[i] && V.who[i].length ? ' (' + V.who[i].join('; ') + ')' : '')).join(', ');
          n.text = (n.text ? n.text.replace(/\s+$/, '') + '\n' : '') + line; save('notes'); bus.emit('notes'); toast('Ergebnis steht in den Notizen der ' + c.name + '.');
        } }, icon('check', 18), 'In Notizen festhalten'))));
    const exitPane = exitTicket(); exitPane.hidden = true;
    const tabs = seg([['vote', 'Abstimmung'], ['exit', 'Blitzlicht und Exit-Ticket']], 'vote', (v) => { votePane.hidden = v !== 'vote'; exitPane.hidden = v !== 'exit'; });
    root.append(h('div', { class: 'vote-wrap' }, h('div', { class: 'row vote-tabs' }, tabs), votePane, exitPane));
    bus.on('class', draw); draw();
    VoteLive.resume(V, sv_, draw);
  },
});

/* ---------- Blitzlicht und Exit-Ticket ---------- */
function exitTicket() {
  const E = Object.assign({ prompt: 'Was nehme ich aus dieser Stunde mit?', mode: 'daumen', d: [0, 0, 0], dots: [], labels: ['Verstanden', 'Tempo', 'Mitarbeit', 'Stimmung'] }, Store.get('exit', {}));
  const sv_ = () => Store.set('exit', E);
  const PROMPTS = ['Was nehme ich aus dieser Stunde mit?', 'Was ist mir noch unklar?', 'Drei Dinge gelernt, zwei Fragen, ein Aha-Moment', 'Ein Wort zur heutigen Stunde', 'Wie sicher fühlst du dich beim heutigen Thema?'];
  if (/…\s*$/.test(E.prompt || '')) { E.prompt = { 'Das nehme ich aus dieser Stunde mit …': PROMPTS[0], 'Das ist mir noch unklar …': PROMPTS[1] }[E.prompt] || E.prompt.replace(/\s*…\s*$/, ''); Store.set('exit', E); }
  const prompt = h('textarea', { class: 'exit-prompt', id: 'exitPrompt', rows: 2, 'aria-label': 'Abschlussfrage', oninput: (e) => { E.prompt = e.target.value; sv_(); } }); prompt.value = E.prompt;
  const body = h('div', { class: 'exit-body' });
  const drawBody = () => {
    if (E.mode === 'daumen') {
      const L = ['Passt', 'Geht so', 'Noch nicht'], ROT = [0, -90, 180], COL = ['var(--ok)', 'var(--warn)', 'var(--bad)'];
      body.replaceChildren(h('div', { class: 'exit-thumbs' }, L.map((l, i) => { const ic = icon('thumb', 64); ic.style.transform = `rotate(${ROT[i]}deg)`;
        return h('div', { class: 'exit-thumb', style: `--c:${COL[i]}` }, h('button', { type: 'button', class: 'exit-thumb-btn', 'aria-label': l + ': eine Stimme mehr', onclick: () => { E.d[i]++; sv_(); drawBody(); } }, ic, h('b', String(E.d[i])), h('span', l)), h('button', { type: 'button', class: 'btn small', 'aria-label': l + ': eine Stimme weniger', onclick: () => { E.d[i] = Math.max(0, E.d[i] - 1); sv_(); drawBody(); } }, '− 1')); })));
    } else {
      const svg = sv('svg', { viewBox: '-250 -250 500 500', class: 'exit-target', role: 'img', 'aria-label': 'Zielscheibe' });
      [[200, '#D9ECEB'], [150, '#A9D3D2'], [100, '#5FA9AD'], [50, '#0E5A61']].forEach(([r, f]) => svg.append(sv('circle', { r, fill: f, stroke: '#FFFFFF', 'stroke-width': 2 })));
      svg.append(sv('path', { d: 'M-205 0H205M0-205V205', stroke: '#FFFFFF', 'stroke-width': 3 }));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => { const t = sv('text', { x: sx * 238, y: sy * 228 + 8, 'text-anchor': sx < 0 ? 'start' : 'end', 'font-size': 26, 'font-weight': 700, fill: 'currentColor', class: 'exit-lab' }, E.labels[i]); t.addEventListener('pointerdown', async (e) => { e.stopPropagation(); const v = await Dialog.prompt('Beschriftung', E.labels[i]); if (v != null && v.trim()) { E.labels[i] = v.trim(); sv_(); drawBody(); } }); svg.append(t); });
      E.dots.forEach(([x, y]) => svg.append(sv('circle', { cx: x, cy: y, r: 10, fill: '#F4B400', stroke: '#12292B', 'stroke-width': 2.5 })));
      svg.addEventListener('pointerdown', (e) => { const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 500 - 250, y = ((e.clientY - r.top) / r.height) * 500 - 250; if (Math.hypot(x, y) > 206) return; E.dots.push([Math.round(x), Math.round(y)]); sv_(); drawBody(); });
      body.replaceChildren(svg, h('p', { class: 'hint' }, 'Je näher an der Mitte, desto besser. Beschriftungen lassen sich antippen und ändern.'));
    }
  };
  const summary = () => {
    if (E.mode === 'daumen') return 'Passt ' + E.d[0] + ', Geht so ' + E.d[1] + ', Noch nicht ' + E.d[2];
    return E.labels.map((l, i) => { const q = E.dots.filter(([x, y]) => (x < 0) === (i % 2 === 0) && (y < 0) === (i < 2)); if (!q.length) return l + ' –'; const avg = q.reduce((a, [x, y]) => a + Math.min(4, Math.floor(Math.hypot(x, y) / 50) + 1), 0) / q.length; return l + ' Ø Ring ' + String(Math.round(avg * 10) / 10).replace('.', ',') + ' (' + q.length + ')'; }).join(', ');
  };
  const el = h('div', { class: 'exit' },
    h('div', { class: 'chips' }, PROMPTS.map((p) => h('button', { type: 'button', class: 'chip', onclick: () => { E.prompt = p; prompt.value = p; sv_(); } }, p))),
    prompt,
    h('div', { class: 'row between wrap' }, seg([['daumen', 'Daumen'], ['ziel', 'Zielscheibe']], E.mode, (v) => { E.mode = v; sv_(); drawBody(); }), h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn small', onclick: () => { if (E.mode === 'ziel') E.dots.pop(); sv_(); drawBody(); } }, icon('undo', 18), 'Letzten Punkt zurück'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { E.d = [0, 0, 0]; E.dots = []; sv_(); drawBody(); } }, icon('reset', 18), 'Leeren'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { const c = curClass(); if (!c) return toast('Bitte oben zuerst eine Klasse wählen.'); const n = notesFor(c.id); n.text = (n.text ? n.text.replace(/\s+$/, '') + '\n' : '') + fmtDate(Date.now()) + ' Blitzlicht: ' + summary(); save('notes'); bus.emit('notes'); toast('Rückmeldung steht in den Notizen der ' + c.name + '.'); } }, icon('check', 18), 'In Notizen festhalten'))),
    body);
  drawBody();
  return el;
}

/* ---------- Klassendienste ---------- */
function weekNo(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  return { kw: Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7), abs: Math.floor((t.getTime() / 864e5 + 3) / 7) };
}
function dienste(c) {
  if (!c.dienste) c.dienste = { on: false, offset: 0, mode: 'monat', list: [{ id: uid(), name: 'Tafeldienst', n: 2 }, { id: uid(), name: 'Ordnungsdienst', n: 2 }, { id: uid(), name: 'Austeildienst', n: 1 }] };
  return c.dienste;
}
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
/* Zeitraum, nach dem die Dienste wechseln: Standard ist der Monat */
function dienstPeriod(c, plus = 0) {
  const D = c && c.dienste, d = new Date();
  if (D && D.mode === 'woche') { const w = weekNo(); return { abs: w.abs + plus, monat: false, kopf: 'Dienste in dieser Woche', jetzt: 'Diese Woche (KW ' + w.kw + ')', dann: 'Nächste Woche', einheit: 'Eine Woche' }; }
  return { abs: d.getFullYear() * 12 + d.getMonth() + plus, monat: true, kopf: 'Dienste im ' + MONATE[d.getMonth()], jetzt: 'Diesen Monat (' + MONATE[d.getMonth()] + ')', dann: 'Nächsten Monat (' + MONATE[(d.getMonth() + 1) % 12] + ')', einheit: 'Einen Monat' };
}
function diensteFor(c, plus = 0) {
  const D = c && c.dienste, N = c ? c.students.length : 0; if (!D || !D.on || !N) return null;
  const slots = D.list.reduce((a, x) => a + x.n, 0); if (!slots) return null;
  let p = ((((dienstPeriod(c, plus).abs + D.offset) * slots) % N) + N) % N;
  return D.list.map((x) => ({ name: x.name, who: Array.from({ length: Math.min(x.n, N) }, () => natName(c.students[p++ % N].name)) }));
}
