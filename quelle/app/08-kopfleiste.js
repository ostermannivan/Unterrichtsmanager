/* ---------- v15: Kopfleiste oben über die ganze Breite, Werkzeuge als waagerechte Leiste darunter ---------- */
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

