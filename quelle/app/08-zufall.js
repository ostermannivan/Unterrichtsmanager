/* ---------- Zufall & Gruppen ---------- */
const Zufall = {
  absent: Store.get('absent', {}), n: Store.get('zufall.n', 24), drawn: [], noRepeat: true,
  today() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); },
  absentIds() { const c = curClass(); return c ? this.absentOf(c.id) : []; },
  pool() {
    const c = curClass();
    if (c && c.students.length) { const ab = this.absentIds(); return c.students.filter((s) => !ab.includes(s.id)).map((s) => natName(s.name)); }
    return Array.from({ length: this.n }, (_, i) => 'Nr. ' + (i + 1));
  },
};
/* Im Glücksrad reicht Vorname plus Anfangsbuchstabe des Nachnamens */
function wheelName(n) { const p = nameSplit(n || ''); if (!p.first || !p.last) return n || ''; const w = p.last.split(' '), main = w.find((x) => !NAME_PART.includes(x.toLowerCase())) || w[0]; return p.first + ' ' + main.charAt(0).toUpperCase() + '.'; }
registerTool({
  id: 'zufall', name: 'Zufall & Gruppen', short: 'Zufall', icon: 'zufall', group: 'fuehrung',
  create(root) {
    const Z = Zufall, body = h('div', { class: 'zuf-body' }), src = h('div', { class: 'zuf-src row' });
    let tab = 'name';
    const tabs = seg([['name', 'Name ziehen'], ['gruppen', 'Gruppen'], ['wuerfel', 'Würfel'], ['rad', 'Glücksrad']], tab, (v) => { tab = v; draw(); });
    const drawSrc = () => {
      const c = curClass();
      if (c && c.students.length) {
        const ab = Z.absentIds();
        src.replaceChildren(h('span', h('b', c.name), ' · ' + (c.students.length - ab.length) + ' von ' + c.students.length + ' anwesend'),
          h('button', { type: 'button', class: 'btn small', onclick: async () => {
            const cur = new Set(Z.absentIds());
            const chips = h('div', { class: 'chips' }, c.students.map((s) => { const b = h('button', { type: 'button', class: 'chip' + (cur.has(s.id) ? ' off' : ' on') }, s.name); b.onclick = () => { if (cur.has(s.id)) cur.delete(s.id); else cur.add(s.id); b.className = 'chip' + (cur.has(s.id) ? ' off' : ' on'); }; return b; }));
            await Dialog.open({ title: 'Wer ist heute da?', body: [h('p', { class: 'hint' }, 'Fehlende antippen. Die Auswahl gilt für heute.'), chips], wide: true, buttons: [{ label: 'Fertig', value: true, primary: true }] });
            Z.setDay(c.id, cur, Z.outOf(c.id).filter((x) => !cur.has(x))); drawSrc(); draw();
          } }, 'Anwesenheit'));
      } else {
        src.replaceChildren(h('span', c ? 'Die Klasse ' + c.name + ' hat noch keine Namen. Gezogen werden Nummern 1 bis' : 'Ohne Klassenliste: Nummern 1 bis'),
          stepper(Z.n, 2, 40, (v) => { Z.n = v; Store.set('zufall.n', v); Z.drawn = []; if (tab !== 'wuerfel') draw(); }),
          h('button', { type: 'button', class: 'btn small', onclick: () => Shell.show('klassen') }, 'Klassenliste anlegen'));
      }
    };
    const views = {
      name() { zufName(body); },
      gruppen() { zufGruppen(body); },
      wuerfel() { zufWuerfel(body); },
      rad() { zufRad(body); },
    };
    const draw = () => views[tab]();
    root.append(h('div', { class: 'zufall' }, h('div', { class: 'row between wrap' }, tabs, h('div', { class: 'row zuf-tr' }, src, zufSoundBtn())), body));
    bus.on('class', () => { Z.drawn = []; drawSrc(); draw(); });
    bus.on('absent', () => { drawSrc(); if (tab !== 'wuerfel') draw(); });
    bus.on('classes', () => { drawSrc(); draw(); });
    drawSrc(); draw();
  },
});
