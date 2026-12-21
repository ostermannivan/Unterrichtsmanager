/* ---------- Arbeitsauftrag ---------- */
const SOZIAL = { ea: ['Einzelarbeit', 1], pa: ['Partnerarbeit', 2], ga: ['Gruppenarbeit', 4], pl: ['Plenum', 6] };
const LAUT = { st: ['Stille', 0], fl: ['Flüstern', 1], le: ['Leise sprechen', 2], no: ['Normale Lautstärke', 3] };
const MATERIAL = ['Heft', 'Buch', 'Arbeitsblatt', 'iPad', 'Taschenrechner', 'Geodreieck', 'Zirkel', 'Atlas', 'Stifte', 'Schere und Kleber'];
function peopleIcon(n, size = 44) {
  const w = n * 18 + 6, s = sv('svg', { viewBox: `0 0 ${w} 30`, height: size, class: 'people', fill: 'currentColor', 'aria-hidden': 'true' });
  for (let i = 0; i < n; i++) { const x = 12 + i * 18; s.append(sv('circle', { cx: x, cy: 7, r: 5 }), sv('path', { d: `M${x - 8} 29c0-8 3-13 8-13s8 5 8 13z` })); }
  return s;
}
function volIcon(n, size = 44) {
  const s = sv('svg', { viewBox: '0 0 40 30', height: size, class: 'vol', 'aria-hidden': 'true' });
  for (let i = 0; i < 4; i++) s.append(sv('rect', { x: 3 + i * 9, y: 22 - i * 6, width: 6, height: 6 + i * 6, rx: 2, fill: 'currentColor', opacity: i <= n - 1 ? 1 : 0.18 }));
  if (n === 0) s.append(sv('path', { d: 'M4 4l32 22', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return s;
}
const Auftrag = {
  d: Object.assign({ titel: 'Arbeitsauftrag', text: 'Bearbeite die Aufgaben 1 bis 3 auf dem Arbeitsblatt.\nVergleiche deine Ergebnisse mit deinem Sitznachbarn.', sozial: 'ea', min: 10, laut: 'fl', material: ['Heft', 'Arbeitsblatt'], fertig: 'Kontrolliere mit dem Lösungsblatt am Pult.' }, Store.get('auftrag', {})),
  tpl: Store.get('auftrag.tpl', []), ui: null,
  save() { Store.set('auftrag', this.d); this.show(); },
  show() {
    const u = this.ui; if (!u) return; const d = this.d;
    const lines = d.text.split('\n').map((l) => l.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
    const c = curClass(), li = lessonInfo();
    const sub = [c && mpClassLabel(c), li.cur && li.cur.p.label + '. Stunde'].filter(Boolean).join(' · ');
    const many = lines.length > 1;
    u.view.className = 'auf-view as' + (lines.length > 4 ? ' dense' : '');
    u.view.replaceChildren(
      h('div', { class: 'rt-deco', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('header', { class: 'as-head' }, h('span', { class: 'rt-hic as-hic' }, icon('auftrag', 44)),
        h('div', { class: 'rt-ht' }, h('h1', d.titel || 'Arbeitsauftrag'), sub ? h('p', sub) : null),
        d.min > 0 ? h('button', { type: 'button', class: 'rt-timer as-timer', title: 'Timer starten', onclick: () => { Timer.start(d.min * 60); toast('Timer läuft: ' + d.min + ' Minuten'); } }, icon('timer', 24), h('span', d.min + ' min')) : null),
      h('div', { class: 'as-steps' + (many ? '' : ' one'), style: `--r:${Math.ceil(lines.length / 2)}` }, lines.length ? lines.map((l, i) => h('div', { class: 'as-step', style: `--c:${RIT_COL[i % RIT_COL.length]}` }, many ? h('span', { class: 'as-num' }, String(i + 1)) : null, h('span', { class: 'as-text' }, l))) : h('div', { class: 'as-step' }, h('span', { class: 'as-text' }, ' '))),
      h('div', { class: 'as-foot' },
        h('div', { class: 'as-pill' }, h('span', { class: 'as-pic', style: '--c:#4A7FD6' }, peopleIcon(SOZIAL[d.sozial][1], 26)), h('b', SOZIAL[d.sozial][0])),
        h('div', { class: 'as-pill' }, h('span', { class: 'as-pic', style: '--c:#8A6BD6' }, volIcon(LAUT[d.laut][1], 24)), h('b', LAUT[d.laut][0])),
        d.fertig ? h('div', { class: 'as-fertig' }, h('span', { class: 'as-pic', style: '--c:#3BA36B' }, icon('check', 24)), h('span', h('b', 'Fertig? '), d.fertig)) : null));
  },
};
registerTool({
  id: 'auftrag', name: 'Arbeitsauftrag', short: 'Auftrag', icon: 'auftrag', group: 'fuehrung',
  create(root) {
    const d = Auftrag.d, A = Auftrag;
    const field = (label, el) => h('label', { class: 'field' }, h('span', label), el);
    const titel = h('input', { class: 'inp', id: 'aufTitel', value: d.titel, oninput: (e) => { d.titel = e.target.value; A.save(); } });
    const text = h('textarea', { class: 'inp', id: 'aufText', rows: 5, placeholder: 'Eine Zeile je Arbeitsschritt', oninput: (e) => { d.text = e.target.value; A.save(); } }); text.value = d.text;
    const fertig = h('input', { class: 'inp', id: 'aufFertig', value: d.fertig, placeholder: 'Was tun, wenn man fertig ist?', oninput: (e) => { d.fertig = e.target.value; A.save(); } });
    const soz = seg(Object.entries(SOZIAL).map(([k, v]) => [k, v[0].replace('arbeit', '')]), d.sozial, (v) => { d.sozial = v; A.save(); });
    const laut = seg(Object.entries(LAUT).map(([k, v]) => [k, v[0].replace('Normale Lautstärke', 'Normal').replace(' sprechen', '')]), d.laut, (v) => { d.laut = v; A.save(); });
    const min = stepper(d.min, 0, 90, (v) => { d.min = v; A.save(); }, (v) => (v ? v + ' min' : 'ohne Zeit'));
    const mat = h('div', { class: 'chips' });
    const drawMat = () => {
      const all = [...new Set([...MATERIAL, ...d.material])];
      mat.replaceChildren(...all.map((m) => h('button', { type: 'button', class: 'chip' + (d.material.includes(m) ? ' on' : ''), onclick: () => { d.material = d.material.includes(m) ? d.material.filter((x) => x !== m) : [...d.material, m]; A.save(); drawMat(); } }, m)),
        h('button', { type: 'button', class: 'chip dashed', onclick: async () => { const v = await Dialog.prompt('Weiteres Material', ''); if (v && v.trim()) { d.material.push(v.trim()); A.save(); drawMat(); } } }, '+ Eigenes'));
    };
    drawMat();
    const tplSel = h('select', { class: 'inp', id: 'aufTpl' });
    const drawTpl = () => { tplSel.replaceChildren(h('option', { value: '' }, 'Vorlage laden'), ...A.tpl.map((t) => h('option', { value: t.id }, t.name))); };
    const fill = () => { titel.value = d.titel; text.value = d.text; fertig.value = d.fertig; soz.set(d.sozial); laut.set(d.laut); min.set(d.min); drawMat(); };
    tplSel.addEventListener('change', () => { const t = A.tpl.find((x) => x.id === tplSel.value); if (t) { Object.assign(d, JSON.parse(JSON.stringify(t.data))); fill(); A.save(); } tplSel.value = ''; });
    drawTpl();
    const edit = h('div', { class: 'auf-edit' },
      field('Überschrift', titel), field('Auftrag', text),
      h('div', { class: 'field' }, h('span', 'Sozialform'), soz),
      h('div', { class: 'field' }, h('span', 'Zeit'), min),
      h('details', { class: 'auf-more', open: Store.get('auf.more', false) || null, ontoggle: (e) => Store.set('auf.more', e.target.open) }, h('summary', 'Lautstärke und »Wenn du fertig bist«'),
        h('div', { class: 'field' }, h('span', 'Lautstärke'), laut),
        field('Wenn du fertig bist', fertig)),
      h('div', { class: 'auf-tpl' }, tplSel,
        h('button', { type: 'button', class: 'btn small', onclick: async () => { const n = await Dialog.prompt('Als Vorlage speichern', d.titel, { placeholder: 'Name der Vorlage' }); if (n && n.trim()) { A.tpl.push({ id: uid(), name: n.trim(), data: JSON.parse(JSON.stringify(d)) }); Store.set('auftrag.tpl', A.tpl); drawTpl(); toast('Vorlage gespeichert'); } } }, icon('save', 18), 'Speichern'),
        h('button', { type: 'button', class: 'btn small', onclick: async () => {
          if (!A.tpl.length) return toast('Noch keine Vorlagen gespeichert.');
          const sel = h('select', { class: 'inp', id: 'aufTplDel' }, A.tpl.map((t) => h('option', { value: t.id }, t.name)));
          const ok = await Dialog.open({ title: 'Vorlage löschen', body: sel, buttons: [{ label: 'Abbrechen', value: false }, { label: 'Löschen', value: true, danger: true }] });
          if (ok) { A.tpl = A.tpl.filter((t) => t.id !== sel.value); Store.set('auftrag.tpl', A.tpl); drawTpl(); }
        }, title: 'Vorlage löschen', 'aria-label': 'Vorlage löschen' }, icon('trash', 18))));
    const view = h('div', { class: 'auf-view' });
    const wrap = h('div', { class: 'auftrag' }, edit, h('div', { class: 'auf-stage' }, view));
    const tg = h('button', { type: 'button', class: 'auf-toggle', title: 'Nur anzeigen', 'aria-label': 'Nur anzeigen', onclick: () => { const hide = wrap.classList.toggle('show-only'); const l = hide ? 'Bearbeiten' : 'Nur anzeigen'; tg.title = l; tg.setAttribute('aria-label', l); tg.replaceChildren(icon(hide ? 'edit' : 'eye', 20)); } }, icon('eye', 20));
    wrap.append(tg);
    root.append(wrap);
    A.ui = { view }; A.show();
  },
});

bus.on('class', () => Auftrag.show());
