
/* ===================== v44: Team-Karten im Turnier, Arbeitsauftrag im Stil der Rituale ===================== */

/* Farbwahl als kleines Menü am Farbsymbol */
function tuColorMenu(anchor, cur, pick) {
  kmMenu(anchor, BAND.map((b) => ({ label: b[1], check: b[0] === cur, fn: () => pick(b) })));
  const pops = document.querySelectorAll('.km-menu'), pop = pops[pops.length - 1];
  if (pop) pop.querySelectorAll('.mp-pop-item').forEach((it, i) => { if (BAND[i]) it.querySelector('.km-mchk').after(h('i', { class: 'tu-swdot', style: `--c:${BAND[i][2]}` })); });
}

bus.on('class', () => Auftrag.show());
