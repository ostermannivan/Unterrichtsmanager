
/* ===================== v45: Werkzeugleiste selbst anordnen ===================== */
/* Im Menü »⋯« ganz unten »Leiste anpassen«, außerdem lange auf ein Werkzeug drücken */
Shell.fitRail = ((orig) => function (...a) {
  const r = orig.apply(this, a);
  if (this.moreBox && this.moreBtn) {
    const items = [...this.moreBox.children];
    if (items.length) this.moreBox.append(h('div', { class: 'rail-pop-sep' }));
    this.moreBox.append(h('button', { type: 'button', class: 'rail-btn rail-pop-btn rail-edit', onclick: () => { this.closeMore(); railDialog(); } }, icon('grip', 19), h('span', 'Leiste anpassen')));
    this.moreBtn.hidden = false;
  }
  return r;
})(Shell.fitRail);
(() => {
  let t = null, sx = 0, sy = 0, fired = false;
  const stop = () => { clearTimeout(t); t = null; };
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest && e.target.closest('#rail .rail-btn[data-tool]'); if (!b) return;
    fired = false; sx = e.clientX; sy = e.clientY; stop();
    t = setTimeout(() => { t = null; fired = true; Shell.closeMore(); railDialog(); }, 600);
  }, true);
  document.addEventListener('pointermove', (e) => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) stop(); }, true);
  ['pointerup', 'pointercancel'].forEach((ev) => document.addEventListener(ev, stop, true));
  document.addEventListener('click', (e) => { if (fired && e.target.closest && e.target.closest('#rail')) { e.stopPropagation(); e.preventDefault(); fired = false; } }, true);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('#rail .rail-btn[data-tool]')) e.preventDefault(); }, true);
})();
