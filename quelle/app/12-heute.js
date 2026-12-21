/* ---------- Heute: Stundenplan und Notizen ---------- */
function ensureClass(name) {
  name = (name || '').trim().replace(/^klasse\s+(?=\d)/i, ''); if (!name) return null;
  let c = S.classes.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!c) { c = { id: uid(), name, students: [] }; S.classes.push(c); clsSort(); save('classes'); bus.emit('classes'); }
  return c;
}
registerTool({
  id: 'heute', name: 'Heute', icon: 'heute', group: 'start',
  create(root) {
    let tab = 'heute';
    const body = h('div', { class: 'heute-body' });
    const tabs = seg([['heute', 'Heute'], ['plan', 'Stundenplan']], tab, (v) => { tab = v; draw(); });
    const drawHeute = () => {
      const now = new Date(), li = lessonInfo(now); let d = li.day, title;
      if (d < 0 || d > 4) { d = 0; title = 'Nächster Schultag: Montag'; } else title = now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
      const lessons = S.plan.periods.map((p, i) => {
        const cell = S.plan.cells[d + '-' + i], isNow = li.cur && li.cur.i === i && d === li.day, a = hm(p.start), b = hm(p.end);
        const prog = isNow && a != null && b != null ? clamp(((now.getHours() * 60 + now.getMinutes() - a) / (b - a)) * 100, 0, 100) : 0;
        const filled = cell && (cell.fach || cell.klasse);
        return h('button', { type: 'button', class: 'lesson' + (isNow ? ' now' : '') + (filled ? '' : ' free') + (filled && cell.fach ? ' has-fc' : ''), style: filled && cell.fach ? `--fc:${fachColor(cell.fach)}` : null, disabled: !filled, onclick: () => { const c = cell && cell.klasse && S.classes.find((x) => x.name.toLowerCase() === cell.klasse.toLowerCase()); if (c) { setClass(c.id); toast('Klasse ' + c.name + ' gewählt'); } } },
          h('span', { class: 'lesson-nr' }, p.label), h('span', { class: 'lesson-time' }, p.start, h('br'), p.end),
          h('span', { class: 'lesson-what' }, filled ? [h('b', cell.fach || ''), ' ', cell.klasse || '', cell.raum ? h('small', ' · ' + cell.raum) : null] : h('small', 'frei')),
          isNow ? h('span', { class: 'lesson-left' }, 'noch ' + li.cur.left + ' min') : null, isNow ? h('i', { class: 'lesson-prog', style: `width:${prog}%` }) : null);
      });
      const anyPlan = Object.keys(S.plan.cells).length > 0;
      const c = curClass(); let notes;
      if (!c) notes = emptyState('klassen', 'Keine Klasse gewählt', 'Oben eine Klasse wählen, dann erscheinen hier ihre Notizen und Hausaufgaben.', h('button', { type: 'button', class: 'btn', onclick: () => Shell.show('klassen') }, 'Klassen anlegen'));
      else {
        const n = notesFor(c.id);
        const ta = h('textarea', { class: 'inp notes-ta', id: 'notesTa', placeholder: 'Was war heute? Was steht beim nächsten Mal an?', oninput: () => { n.text = ta.value; save('notes'); } }); ta.value = n.text;
        const hwList = h('div', { class: 'hw-list' });
        const drawHw = () => {
          const items = n.hw.slice().sort((a, b) => a.done - b.done || (a.due || '9').localeCompare(b.due || '9'));
          hwList.replaceChildren(...(items.length ? items.map((it) => { const cb = h('input', { type: 'checkbox', id: 'hw' + it.id }); cb.checked = it.done; cb.onchange = () => { it.done = cb.checked; save('notes'); drawHw(); }; return h('div', { class: 'hw' + (it.done ? ' done' : '') }, cb, h('label', { for: 'hw' + it.id }, it.text, it.due ? h('small', ' bis ' + it.due.split('-').reverse().slice(0, 2).join('.') + '.') : null), ibtn('x', 'Entfernen', () => { n.hw = n.hw.filter((x) => x.id !== it.id); save('notes'); drawHw(); })); }) : [h('p', { class: 'hint' }, 'Keine Hausaufgaben notiert.')]));
        };
        const hwText = h('input', { class: 'inp', id: 'hwText', placeholder: 'Neue Hausaufgabe', 'aria-label': 'Neue Hausaufgabe' }), hwDue = h('input', { class: 'inp', id: 'hwDue', type: 'date', 'aria-label': 'Fällig am' });
        const add = () => { const t = hwText.value.trim(); if (!t) return; n.hw.push({ id: uid(), text: t, due: hwDue.value || '', done: false }); save('notes'); hwText.value = ''; drawHw(); };
        hwText.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
        drawHw();
        notes = [h('h2', 'Notizen ', h('span', { class: 'tag' }, c.name)), ta, h('h3', 'Hausaufgaben'), hwList, h('div', { class: 'row hw-add' }, hwText, hwDue, h('button', { type: 'button', class: 'btn', onclick: add }, 'Hinzufügen'))];
        const dn = diensteFor(c);
        if (dn) notes.push(h('h3', dienstPeriod(c).kopf), h('div', { class: 'dienst-list' }, dn.map((x) => h('div', { class: 'dienst' }, h('b', x.name), h('span', x.who.join(', '))))));
      }
      body.replaceChildren(h('div', { class: 'heute' },
        h('section', { class: 'card' }, h('h2', title), anyPlan ? h('div', { class: 'lessons' }, lessons) : emptyState('heute', 'Noch kein Stundenplan', 'Den Stundenplan einmal eintragen oder über »Archiv« eine Sicherung laden. Dann zeigt die App immer die aktuelle Stunde.', h('button', { type: 'button', class: 'btn primary', onclick: () => tabs.set('plan', true) }, 'Stundenplan eintragen'))),
        h('div', { class: 'col' }, anstehendCard(), h('section', { class: 'card' }, notes))));
    };
    const editCell = async (d, i) => {
      if (i > 0 && (S.plan.cells[d + '-' + i] || {}).cont && (S.plan.cells[d + '-' + (i - 1)] || {}).dbl) return editCell(d, i - 1);
      const key = d + '-' + i, cell = S.plan.cells[key] || {};
      const fach = h('input', { class: 'inp', id: 'cFach', value: cell.fach || '', placeholder: 'z. B. Mathe', 'data-focus': '' }), kl = h('input', { class: 'inp', id: 'cKlasse', value: cell.klasse || '', placeholder: 'z. B. 8b', list: 'cKlassen' }), raum = h('input', { class: 'inp', id: 'cRaum', value: cell.raum || '', placeholder: 'optional' });
      const nxP = S.plan.periods[i + 1], nk = d + '-' + (i + 1); let dbl = !!cell.dbl; const dblT = nxP ? h('div', { class: 'field plan-dblf' }, toggle('Doppelstunde mit der ' + nxP.label + '. Stunde', dbl, (v) => { dbl = v; }, 'cDbl'), h('small', { class: 'hint' }, 'Wird nur einmal eingetragen. Themen und Planungen gelten dann für beide Stunden.')) : null;
      const dropCont = () => { const n = S.plan.cells[nk]; if (n && n.cont) delete S.plan.cells[nk]; };
      let fc = cell.fach ? fachColor(cell.fach) : null, fcSet = false; const fcPick = () => colorPicker(fc || '', (v) => { fc = v; fcSet = true; }); const fcBox = h('div', { class: 'field' }, h('span', 'Farbe des Fachs'), fcPick());
      fach.addEventListener('input', () => { if (fcSet) return; fc = fachColorPeek(fach.value) || null; fcBox.lastChild.replaceWith(fcPick()); });
      const r = await Dialog.open({ title: DAYS[d] + ', ' + S.plan.periods[i].label + '. Stunde', body: [h('label', { class: 'field' }, h('span', 'Fach'), fach), fcBox, h('label', { class: 'field' }, h('span', 'Klasse'), kl), h('label', { class: 'field' }, h('span', 'Raum'), raum), dblT, h('datalist', { id: 'cKlassen' }, S.classes.map((c) => h('option', { value: c.name })))], buttons: [{ label: 'Leeren', value: 'clear', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }] });
      if (r === 'clear') { if (cell.dbl) dropCont(); delete S.plan.cells[key]; }
      else if (r === 'ok') { const v = { fach: fach.value.trim(), klasse: kl.value.trim().replace(/^klasse\s+(?=\d)/i, ''), raum: raum.value.trim() }; if (v.fach || v.klasse) { if (dbl && nxP) { v.dbl = true; S.plan.cells[nk] = { fach: v.fach, klasse: v.klasse, raum: v.raum, cont: true }; } else if (cell.dbl) dropCont(); S.plan.cells[key] = v; if (v.klasse) ensureClass(v.klasse); if (v.fach && fcSet) setFachColor(v.fach, fc); } else { if (cell.dbl) dropCont(); delete S.plan.cells[key]; } }
      else return;
      save('plan'); draw(); Shell.tick();
    };
    const editPeriod = async (i) => {
      const p = S.plan.periods[i];
      const lab = h('input', { class: 'inp', id: 'pLab', value: p.label }), st = h('input', { class: 'inp', id: 'pStart', type: 'time', value: p.start }), en = h('input', { class: 'inp', id: 'pEnd', type: 'time', value: p.end });
      const r = await Dialog.open({ title: 'Stunde bearbeiten', body: [h('label', { class: 'field' }, h('span', 'Bezeichnung'), lab), h('div', { class: 'row' }, h('label', { class: 'field' }, h('span', 'Beginn'), st), h('label', { class: 'field' }, h('span', 'Ende'), en))], buttons: [{ label: 'Stunde löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }] });
      if (r === 'ok') { p.label = lab.value.trim() || p.label; if (hm(st.value) != null) p.start = st.value; if (hm(en.value) != null) p.end = en.value; }
      else if (r === 'del') {
        if (!(await Dialog.confirm('Die ' + p.label + '. Stunde mit allen Einträgen dieser Zeile löschen?', 'Löschen', true))) return;
        const cells = {}; for (const k in S.plan.cells) { const [d, j] = k.split('-').map(Number); if (j === i) continue; cells[d + '-' + (j > i ? j - 1 : j)] = S.plan.cells[k]; }
        S.plan.cells = cells; S.plan.periods.splice(i, 1);
      } else return;
      save('plan'); draw(); Shell.tick();
    };
    const drawPlan = () => {
      const tbl = h('div', { class: 'plan', style: `--rows:${S.plan.periods.filter((p, i) => planRowVisible(i)).length}` }, h('div', { class: 'plan-h' }), DAYS.map((d) => h('div', { class: 'plan-h' }, d)));
      S.plan.periods.forEach((p, i) => {
        if (!planRowVisible(i)) return;
        tbl.append(h('button', { type: 'button', class: 'plan-p', title: 'Zeiten ändern', onclick: () => editPeriod(i) }, h('b', p.label), h('small', p.start + '–' + p.end)));
        for (let d = 0; d < 5; d++) { const c = S.plan.cells[d + '-' + i]; if (c && c.cont && (S.plan.cells[d + '-' + (i - 1)] || {}).dbl && planRowVisible(i - 1)) continue; const dbl2 = !!(c && c.dbl && S.plan.periods[i + 1] && (S.plan.cells[d + '-' + (i + 1)] || {}).cont); tbl.append(h('button', { type: 'button', class: 'plan-c' + (c ? ' set' : '') + (dbl2 ? ' dbl' : ''), style: (c && c.fach ? `--fc:${fachColor(c.fach)};` : '') + (dbl2 ? 'grid-row:span 2' : '') || null, 'aria-label': DAYS[d] + ' ' + p.label + '. Stunde', onclick: () => editCell(d, i) }, c ? [h('b', c.fach), h('span', c.klasse), c.raum ? h('small', c.raum) : null, dbl2 ? h('small', { class: 'plan-dbl' }, 'Doppelstunde') : null] : icon('plus', 16))); }
      });
      body.replaceChildren(h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('h2', 'Stundenplan'), h('div', { class: 'row wrap' }, planNmToggle(draw), h('button', { type: 'button', class: 'btn small', onclick: () => { const l = S.plan.periods[S.plan.periods.length - 1], e = l ? hm(l.end) : 465; const f = (m) => pad2(Math.floor(m / 60) % 24) + ':' + pad2(m % 60); S.plan.periods.push({ label: String(S.plan.periods.length + 1), start: f(e + 5), end: f(e + 50) }); if (e + 5 >= 795) Store.set('plan.nm', true); save('plan'); draw(); } }, icon('plus', 18), 'Stunde'))),
        h('p', { class: 'hint' }, 'Feld antippen, um Fach, Klasse, Raum und die Farbe des Fachs einzutragen. Die Farbe gilt überall, auch im Notenbuch. Die Zeiten links lassen sich ebenfalls antippen und an die Klingelzeiten anpassen.'), tbl));
    };
    const draw = () => (tab === 'heute' ? drawHeute() : drawPlan());
    root.append(h('div', { class: 'page' }, h('div', { class: 'row between' }, tabs), body));
    bus.on('class', () => { if (tab === 'heute') draw(); }); bus.on('classes', draw); bus.on('lesson', draw); bus.on('org', () => { if (tab === 'heute' && !root.contains(document.activeElement)) draw(); }); bus.on('vault', () => { if (tab === 'heute') draw(); });
    bus.on('notes', () => { if (tab === 'heute' && document.activeElement && document.activeElement.id !== 'notesTa') draw(); }); bus.on('data', draw); bus.on('fachfarben', draw);
    let lastMin = -1; bus.on('tick', (now) => { if (tab === 'heute' && now.getMinutes() !== lastMin && root.isConnected && !root.contains(document.activeElement)) { lastMin = now.getMinutes(); draw(); } });
    draw();
  },
});

function diensteView(c, redraw) {
  const D = dienste(c), sv_ = () => { save('classes'); bus.emit('data'); };
  const out = [toggle('Dienste für diese Klasse nutzen', D.on, (v) => { D.on = v; sv_(); redraw(); }, 'dienstOn')];
  if (!D.on) return out.concat(h('p', { class: 'hint' }, 'Die Dienste wechseln automatisch der Reihe nach durch die Namensliste, je Monat oder je Woche, und erscheinen unter »Heute« und bei den Ritualen.'));
  if (!c.students.length) return out.concat(h('p', { class: 'hint' }, 'Für die Dienste braucht die Klasse zuerst eine Namensliste.'));
  const P = dienstPeriod(c);
  const card = (title, list) => h('div', { class: 'dienst-week' }, h('h3', title), h('div', { class: 'dienst-list' }, (list || []).map((x) => h('div', { class: 'dienst' }, h('b', x.name), h('span', x.who.join(', '))))));
  out.push(h('div', { class: 'row wrap' }, h('b', 'Wechsel'), seg([['monat', 'Jeden Monat'], ['woche', 'Jede Woche']], D.mode === 'woche' ? 'woche' : 'monat', (v) => { D.mode = v; D.offset = 0; sv_(); redraw(); })),
    h('div', { class: 'two' }, card(P.jetzt, diensteFor(c)), card(P.dann, diensteFor(c, 1))),
    h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn small', onclick: () => { D.offset--; sv_(); redraw(); } }, icon('left', 18), P.einheit + ' zurückdrehen'), h('button', { type: 'button', class: 'btn small', onclick: () => { D.offset++; sv_(); redraw(); } }, P.einheit + ' weiterdrehen', icon('right', 18))),
    h('h3', 'Welche Dienste gibt es?'),
    h('div', { class: 'dienst-edit' }, D.list.map((x) => h('div', { class: 'row' }, h('input', { class: 'inp', id: 'dn' + x.id, value: x.name, 'aria-label': 'Name des Dienstes', onchange: (e) => { x.name = e.target.value.trim() || x.name; sv_(); redraw(); } }), stepper(x.n, 1, 4, (v) => { x.n = v; sv_(); redraw(); }, (v) => v + (v === 1 ? ' Person' : ' Personen')), ibtn('x', 'Dienst entfernen', () => { D.list = D.list.filter((y) => y !== x); sv_(); redraw(); })))),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: async () => { const n = await Dialog.prompt('Neuer Dienst', '', { placeholder: 'z. B. Blumendienst' }); if (n && n.trim()) { D.list.push({ id: uid(), name: n.trim(), n: 1 }); sv_(); redraw(); } } }, icon('plus', 18), 'Dienst hinzufügen')));
  return out;
}
