/* ---------- Namen aus einer CSV-Datei einlesen ---------- */
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const head = text.split(/\r?\n/).slice(0, 6).join('\n'), cnt = [';', '\t', ','].map((d) => [d, head.split(d).length - 1]).sort((x, y) => y[1] - x[1]), D = cnt[0][1] > 0 ? cnt[0][0] : ';';
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === D) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; rows.push(row); row = []; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x));
}

/* ---------- Klassenlisten ---------- */
registerTool({
  id: 'klassen', name: 'Klassenlisten', short: 'Klassen', icon: 'klassen', group: 'orga',
  create(root) {
    let sel = S.currentClass || (S.classes[0] && S.classes[0].id) || null; let ktab = 'namen';
    const wrap = h('div', { class: 'klassen' });
    const draw = () => {
      if (!S.classes.find((c) => c.id === sel)) sel = S.classes[0] ? S.classes[0].id : null;
      const c = S.classes.find((x) => x.id === sel);
      const list = h('aside', { class: 'kl-list card' }, h('h2', 'Klassen'), S.classes.map((x) => h('button', { type: 'button', class: 'kl-item' + (x.id === sel ? ' on' : ''), onclick: () => { sel = x.id; draw(); } }, h('b', x.name), h('small', x.students.length ? x.students.length + ' Namen' : 'leer'))),
        h('button', { type: 'button', class: 'btn primary', onclick: async () => { const n = await Dialog.prompt('Neue Klasse', '', { placeholder: 'z. B. 8b' }); if (n && n.trim()) { sel = ensureClass(n).id; draw(); } } }, icon('plus', 20), 'Neue Klasse'),
        h('button', { type: 'button', class: 'btn', title: 'Mehrere Klassen auf einmal, wenn die Datei eine Spalte für die Klasse hat', onclick: () => csvImport(S.classes.find((x) => x.id === sel) || null, (c) => { if (c) sel = c.id; draw(); }) }, icon('upload', 20), 'Aus CSV-Datei'));
      let detail;
      if (!c) detail = h('section', { class: 'card' }, emptyState('klassen', 'Noch keine Klasse', 'Lege eine Klasse an und füge die Vornamen ein. Die Liste dient der Zufallsauswahl und der Gruppenbildung.'));
      else {
        const name = h('input', { class: 'inp big', id: 'klName', value: c.name, 'aria-label': 'Name der Klasse', onchange: () => { const v = name.value.trim(); if (v) { c.name = v; save('classes'); bus.emit('classes'); draw(); } } });
        const ta = h('textarea', { class: 'inp', id: 'klAdd', rows: 4, placeholder: 'Namen einfügen oder tippen, ein Name je Zeile (auch mit Komma getrennt)' });
        const addBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => { const names = ta.value.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean); if (!names.length) return; names.forEach((n) => c.students.push({ id: uid(), name: n })); save('classes'); bus.emit('classes'); draw(); } }, 'Hinzufügen');
        const studs = h('div', { class: 'kl-studs' }, c.students.map((s, i) => h('div', { class: 'kl-stud' }, h('span', { class: 'kl-nr' }, String(i + 1)), h('input', { class: 'inp', id: 'st' + s.id, value: s.name, 'aria-label': 'Name', onchange: (e) => { const v = e.target.value.trim(); if (v) { s.name = v; save('classes'); bus.emit('classes'); } } }), ibtn('x', 'Entfernen', () => { const T = trPut('schueler', s.name, 'aus ' + c.name, { cid: c.id, s, i }); c.students = c.students.filter((x) => x.id !== s.id); save('classes'); bus.emit('classes'); draw(); toastUndo(s.name + ' entfernt', () => { trRestore(T).then(() => draw()); }); }))));
        detail = h('section', { class: 'card kl-detail' }, h('div', { class: 'row between wrap' }, name, h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn small', onclick: () => { setClass(c.id); toast('Klasse ' + c.name + ' ist jetzt aktiv.'); } }, 'Als aktuelle Klasse wählen'),
          h('button', { type: 'button', class: 'btn small', onclick: () => { c.students.sort((a, b) => a.name.localeCompare(b.name, 'de')); save('classes'); bus.emit('classes'); draw(); } }, 'A–Z sortieren'),
          h('button', { type: 'button', class: 'btn small danger', onclick: async () => { if (await Dialog.confirm('Die Klasse ' + c.name + ' mit ihrer Namensliste, ihren Notizen und Hausaufgaben löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true)) { trPut('klasse', c.name, 'Klasse mit ' + c.students.length + ' Namen', { c, notes: S.notes[c.id] || null }); S.classes = S.classes.filter((x) => x.id !== c.id); delete S.notes[c.id]; save('classes'); save('notes'); if (S.currentClass === c.id) setClass(null); bus.emit('classes'); draw(); } } }, 'Klasse löschen'))),
          seg([['namen', 'Namen'], ['dienste', 'Dienste']], ktab, (v) => { ktab = v; draw(); }),
          ktab === 'namen' ? [h('h3', c.students.length + (c.students.length === 1 ? ' Name' : ' Namen')), studs, h('div', { class: 'kl-add' }, ta, h('div', { class: 'kl-add-btns' }, addBtn, h('button', { type: 'button', class: 'btn', onclick: () => csvImport(c, () => draw()) }, icon('upload', 20), 'CSV-Datei laden'))),
            h('p', { class: 'hint' }, 'Die Namen bleiben nur auf diesem Gerät gespeichert. Für Zufallsauswahl und Gruppen reichen Vornamen. Eine CSV-Datei darf Spalten für Vorname, Nachname und Klasse haben.')] : diensteView(c, draw));
      }
      wrap.replaceChildren(list, detail);
    };
    root.append(h('div', { class: 'page' }, wrap));
    bus.on('data', draw); bus.on('classes', () => { if (!root.contains(document.activeElement)) draw(); });
    draw();
  },
});
