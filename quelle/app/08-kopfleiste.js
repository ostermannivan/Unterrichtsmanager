/* ---------- v15: Kopfleiste oben über die ganze Breite, Werkzeuge als waagerechte Leiste darunter ---------- */
(() => {
  const app = $('#app'), top = $('#top'), rail = $('#rail');
  if (app && top && rail) { app.prepend(top); top.after(rail); }
})();

Shell.buildRail = function () {
  const rail = $('#rail'), cfg = this.railCfg();
  const btn = (id, cls) => {
    const t = toolById[id];
    return h('button', { class: 'rail-btn' + (cls ? ' ' + cls : ''), 'data-tool': t.id, type: 'button', title: t.name, onclick: () => { this.closeMore(); this.show(t.id); } }, icon(t.icon, 19), h('span', t.short || t.name));
  };
  this.cfgMain = cfg.main; this.cfgMore = cfg.more;
  this.moreIds = cfg.more.slice();
  this.mainBtns = cfg.main.map((id) => btn(id));
  if (this.moreBox) this.moreBox.remove();
  this.moreBox = h('div', { class: 'pop rail-more', id: 'railMore', hidden: true });
  this.moreBtn = h('button', { class: 'rail-btn rail-more-btn', type: 'button', title: 'Weitere Werkzeuge', 'aria-controls': 'railMore', 'aria-expanded': 'false', onclick: () => this.setMore(this.moreBox.hidden) }, icon('more', 19), h('span', 'Mehr'));
  this.railTools = h('div', { class: 'rail-tools' }, this.mainBtns);
  this.einstBtn = btn('einst', 'rail-einst');
  /* Einstellungen gibt es in der Mappe; im Unterricht (an der Tafel) braucht es den Knopf nicht */
  this.einstBtn.hidden = true;
  rail.replaceChildren(this.railTools, this.moreBtn, h('div', { class: 'rail-fill' }), this.einstBtn);
  document.body.append(this.moreBox);
  this.btnFn = btn;
  this.fitRail();
  if (!this.railRO && window.ResizeObserver) { this.railRO = new ResizeObserver(() => this.fitRail()); this.railRO.observe(rail); }
  if (this.panes.length && this.panes[0].tool) this.refresh();
};

/* Was nicht in die Leiste passt, wandert ins Menü »Mehr« */
Shell.fitRail = function () {
  const rail = $('#rail'); if (!rail || !this.mainBtns) return;
  const W = rail.clientWidth; if (!W) return;
  this.mainBtns.forEach((b) => { b.hidden = false; });
  const cs = getComputedStyle(rail), pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  const reserve = 128 + this.einstBtn.offsetWidth + 12;
  const avail = W - pad - reserve;
  let used = 0; const over = [];
  this.mainBtns.forEach((b, i) => {
    used += b.offsetWidth + 2;
    if (used > avail) { b.hidden = true; over.push(this.cfgMain[i]); }
  });
  this.overIds = over;
  this.moreIds = over.concat(this.cfgMore);
  const items = [];
  over.forEach((id) => items.push(this.btnFn(id, 'rail-pop-btn')));
  if (over.length && this.cfgMore.length) items.push(h('div', { class: 'rail-pop-sep' }));
  this.cfgMore.forEach((id) => items.push(this.btnFn(id, 'rail-pop-btn')));
  this.moreBox.replaceChildren(...items);
  this.moreBtn.hidden = !items.length;
  if (this.panes.length && this.panes[0].tool) this.refresh();
};

Shell.closeMore = function () { if (this.moreBox && !this.moreBox.hidden) this.setMore(false); };
Shell.setMore = function (open) {
  this.moreBox.hidden = !open;
  if (open) {
    const r = this.moreBtn.getBoundingClientRect();
    this.moreBox.style.top = Math.round(r.bottom + 6) + 'px';
    const left = Math.min(Math.round(r.left), window.innerWidth - 250);
    this.moreBox.style.left = Math.max(8, left) + 'px';
    if (!this._moreOut) {
      this._moreOut = (e) => { if (!this.moreBox.hidden && !this.moreBox.contains(e.target) && !this.moreBtn.contains(e.target)) this.setMore(false); };
      document.addEventListener('pointerdown', this._moreOut, true);
    }
  }
  this.refresh();
};

/* Steht das aktive Werkzeug im Menü »Mehr«, zeigt der Knopf seinen Namen */
(() => {
  const orig = Shell.refresh;
  Shell.refresh = function () {
    orig.call(this);
    if (!this.moreBtn) return;
    const a = this.panes[this.active] && this.panes[this.active].tool;
    const inMore = a && this.moreIds.includes(a.id) ? a : null;
    this.moreBtn.classList.toggle('has', false);
    this.moreBtn.classList.toggle('on', !!inMore);
    const lab = this.moreBtn.querySelector('span');
    if (lab) lab.textContent = 'Mehr';
    this.moreBtn.append(this.moreBtn.querySelector('.rail-caret') || h('span', { class: 'rail-caret', 'aria-hidden': 'true' }, '▾'));
  };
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

