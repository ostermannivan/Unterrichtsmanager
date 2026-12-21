/* ---------- Kopfleiste oben über die ganze Breite, Werkzeuge als waagerechte Leiste darunter ---------- */
(() => {
  const app = $('#app'), top = $('#top'), rail = $('#rail');
  if (app && top && rail) { app.prepend(top); top.after(rail); }
})();

/* Beim Wechsel in den Unterricht die Leiste neu einpassen (in der Mappe ist sie ausgeblendet) */
bus.on('theme', () => requestAnimationFrame(() => Shell.fitRail && Shell.fitRail()));

/* Mappe: Teams und Turniere wandern ins Menü ⋯ */
const MP_MORE = ['listen', 'teams', 'turniere'];
Mappe.tabMenu = function (anchor, list) {
  const pop = h('div', { class: 'pop mp-pop' }, list.map(([v, l]) => h('button', { type: 'button', class: 'mp-pop-item' + (this.tab === v ? ' on' : ''), onclick: () => { close(); this.open(v); } }, icon(v === 'teams' ? 'team' : v === 'listen' ? 'edit' : 'trophy', 20), l)));
  const close = () => { pop.remove(); document.removeEventListener('pointerdown', out, true); };
  const out = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) close(); };
  document.body.append(pop);
  const r = anchor.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(r.right - pop.offsetWidth, window.innerWidth - pop.offsetWidth - 8)) + 'px'; pop.style.top = r.bottom + 8 + 'px';
  setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
};

/* Werkzeugleiste selbst anordnen: lange auf ein Werkzeug drücken (oder »Leiste anpassen« im Menü »Mehr«) */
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
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('#rail .rail-btn[data-tool]')) { e.preventDefault(); stop(); Shell.closeMore(); railDialog(); } }, true);
})();
