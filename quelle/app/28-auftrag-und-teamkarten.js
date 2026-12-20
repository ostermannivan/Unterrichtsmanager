
/* ===================== v44: Team-Karten im Turnier, Arbeitsauftrag im Stil der Rituale ===================== */

/* Farbwahl als kleines Menü am Farbsymbol */
function tuColorMenu(anchor, cur, pick) {
  kmMenu(anchor, BAND.map((b) => ({ label: b[1], check: b[0] === cur, fn: () => pick(b) })));
  const pops = document.querySelectorAll('.km-menu'), pop = pops[pops.length - 1];
  if (pop) pop.querySelectorAll('.mp-pop-item').forEach((it, i) => { if (BAND[i]) it.querySelector('.km-mchk').after(h('i', { class: 'tu-swdot', style: `--c:${BAND[i][2]}` })); });
}
Turnier.teamsView = function (inner) {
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
};

/* Arbeitsauftrag: freundliche Bühne wie bei den Ritualen */
Auftrag.show = function () {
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
};
bus.on('class', () => Auftrag.show());
