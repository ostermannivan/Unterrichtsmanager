/* ---------- Daten ---------- */
const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const defaultPeriods = () => [['1', '07:45', '08:30'], ['2', '08:35', '09:20'], ['3', '09:40', '10:25'], ['4', '10:30', '11:15'], ['5', '11:30', '12:15'], ['6', '12:20', '13:05']]
  .map(([label, start, end]) => ({ label, start, end }));
const S = {
  classes: Store.get('classes', []),
  currentClass: Store.get('currentClass', null),
  plan: Store.get('plan', { periods: defaultPeriods(), cells: {} }),
  notes: Store.get('notes', {}),
  settings: Object.assign({ autoClass: true, wake: false, fingerDraw: false }, Store.get('settings', {})),
};
/* Zuletzt geändert je Klasse (für die Sortierung der Klassenliste) */
const clsMod = { get: (id) => (Store.get('cls.mod', {}) || {})[id], touch() { const c = curClass(); if (!c) return; const m = Store.get('cls.mod', {}) || {}; m[c.id] = Date.now(); Store.set('cls.mod', m); } };
function save(k) { Store.set(k, S[k]); if (k === 'classes' || k === 'plan') clsMod.touch(); if (k === 'plan') bus.emit('plan'); }
function curClass() { return S.classes.find((c) => c.id === S.currentClass) || null; }
function className(id) { const c = S.classes.find((x) => x.id === id); return c ? c.name : ''; }
function setClass(id) { S.currentClass = id || null; save('currentClass'); bus.emit('class'); }
function hm(s) { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; }
function lessonInfo(now = new Date()) {
  const d = now.getDay() - 1, mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const out = { day: d, cur: null, next: null };
  if (d < 0 || d > 4) return out;
  const iso = wkIso(now); if (wkFrei(iso)) return out;
  S.plan.periods.forEach((p, i) => {
    const a = hm(p.start), b = hm(p.end); if (a == null || b == null) return;
    const cell = lpCell(iso, i);
    if (mins >= a && mins < b) out.cur = { i, p, cell, left: Math.ceil(b - mins) };
    else if (mins < a && !out.next && cell && (cell.fach || cell.klasse)) out.next = { i, p, cell, inMin: Math.ceil(a - mins) };
  });
  return out;
}
function cellLabel(cell) { return cell ? [cell.fach, cell.klasse].filter(Boolean).join(' ') : ''; }

/* ---------- Werkzeuge und Oberfläche ---------- */
const Tools = [], toolById = {};
function registerTool(t) { Tools.push(t); toolById[t.id] = t; }

const Shell = {
  panes: [], active: 0, split: false, ratio: Store.get('ratio', 0.58), lastLessonKey: null,
  init() {
    this.panes = [{ el: $('#paneA'), tool: null }, { el: $('#paneB'), tool: null }];
    this.buildRail(); this.applyTheme();
    try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.applyTheme()); } catch (e) { /* ältere Browser */ }
    this.panes.forEach((p, i) => p.el.addEventListener('pointerdown', () => this.setActive(i), true));
    $('#btnSplit').append(icon('split'));
    $('#btnSplit').onclick = () => this.toggleSplit();
    const fsEl = document.documentElement, canFs = fsEl.requestFullscreen || fsEl.webkitRequestFullscreen;
    $('#btnFull').append(icon('full'));
    if (!canFs) $('#btnFull').hidden = true;
    $('#btnFull').onclick = () => {
      const cur = document.fullscreenElement || document.webkitFullscreenElement;
      try {
        if (cur) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else { const r = (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl); if (r && r.catch) r.catch(() => {}); }
      } catch (e) { /* nicht erlaubt */ }
    };
    const sb = $('#btnSound'); sb.append(icon('bell'));
    const pop = h('div', { class: 'pop sound-pop', hidden: true }, h('b', 'Töne'), h('div', { class: 'sound-grid' }, SOUNDS.map(([k, l]) => h('button', { type: 'button', class: 'btn small', onclick: () => Snd.play(k) }, l))));
    document.body.append(pop);
    sb.onclick = () => { pop.hidden = !pop.hidden; sb.classList.toggle('on', !pop.hidden); if (!pop.hidden) { Snd.unlock(); const r = sb.getBoundingClientRect(); pop.style.top = r.bottom + 8 + 'px'; pop.style.right = Math.max(8, window.innerWidth - r.right - 60) + 'px'; } };
    document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !sb.contains(e.target)) { pop.hidden = true; sb.classList.remove('on'); } }, true);
    const div = $('#divider');
    div.addEventListener('pointerdown', (e) => {
      div.setPointerCapture(e.pointerId);
      const mv = (ev) => { const r = $('#panes').getBoundingClientRect(); this.ratio = clamp((ev.clientX - r.left) / r.width, 0.25, 0.75); this.applyRatio(); };
      const up = () => { div.removeEventListener('pointermove', mv); div.removeEventListener('pointerup', up); div.removeEventListener('pointercancel', up); Store.set('ratio', this.ratio); };
      div.addEventListener('pointermove', mv); div.addEventListener('pointerup', up); div.addEventListener('pointercancel', up);
    });
    $('#classSel').addEventListener('change', (e) => setClass(e.target.value || null));
    bus.on('classes', () => this.fillClasses());
    bus.on('class', () => this.fillClasses());
    this.fillClasses();
    $('#lessonChip').onclick = () => this.show('heute');
    Mode.init();
    if (Mode.cur === 'mappe') { Mode.busy = true; this.show('mappe', 0); Mode.busy = false; }
    else {
      const last = Store.get('lastTools', [Store.get('lastU', 'tafel'), null]);
      let first = toolById[last[0]] && !Mode.MAPPE.includes(last[0]) ? last[0] : Store.get('lastU', 'tafel'); if (!toolById[first] || Mode.MAPPE.includes(first)) first = 'tafel';
      this.show(first, 0);
      if (Store.get('split', false)) this.toggleSplit(true, last[1] && !Mode.MAPPE.includes(last[1]) ? last[1] : null);
    }
    this.tick(); setInterval(() => this.tick(), 1000);
    this.applyWake(); Decke.zu();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.applyWake(); });
  },
  fillClasses() {
    const sel = $('#classSel');
    sel.replaceChildren(h('option', { value: '' }, 'Keine Klasse'), ...S.classes.map((c) => h('option', { value: c.id }, c.name)));
    sel.value = curClass() ? S.currentClass : '';
  },
  applyRatio() { this.panes[0].el.style.flex = this.split ? String(this.ratio) : '1'; this.panes[1].el.style.flex = String(1 - this.ratio); },
  ensure(tool) {
    if (tool.root) return;
    tool.root = h('div', { class: 'tool tool-' + tool.id });
    try { tool.create(tool.root); } catch (e) { console.error(e); tool.root.append(h('p', { class: 'hint pad' }, 'Dieses Werkzeug konnte nicht geladen werden.')); }
  },
  show(id, p = this.active) {
    const tool = toolById[id]; if (!tool) return;
    if (Mode.route(id)) return;
    if (!this.split) p = 0;
    const pane = this.panes[p], other = this.panes[1 - p], prev = pane.tool;
    if (prev === tool) return;
    this.ensure(tool);
    if (other.tool === tool) {
      if (this.split && prev) { other.el.replaceChildren(prev.root); other.tool = prev; } else other.tool = null;
      pane.el.replaceChildren(tool.root); pane.tool = tool;
      if (this.split && prev && prev.onShow) prev.onShow();
      else if (prev && prev.onHide) prev.onHide();
    } else {
      if (prev && prev.onHide) prev.onHide();
      pane.el.replaceChildren(tool.root); pane.tool = tool;
    }
    if (tool.onShow) tool.onShow();
    this.refresh();
  },
  /* Leiste nach Einsatzhäufigkeit: das Wichtigste oben, Selteneres aufklappbar unter »Mehr«. Die Reihenfolge lässt sich anpassen. */
  RAIL_DEFAULT: { main: ['tafel', 'mathe', 'timer', 'ampel', 'praes', 'auftrag', 'mindmap', 'zufall', 'rituale'], more: ['teams', 'turnier', 'sport', 'qr', 'vote'] },
  railCfg() {
    const st = Store.get('rail', null), d = this.RAIL_DEFAULT, ok = (a) => (Array.isArray(a) ? a.filter((id, i) => toolById[id] && id !== 'einst' && id !== 'szene' && !Mode.MAPPE.includes(id) && a.indexOf(id) === i) : []);
    const cfg = st ? { main: ok(st.main), more: ok(st.more).filter((id) => !st.main.includes(id)) } : { main: ok(d.main), more: ok(d.more) };
    Tools.forEach((t) => { if (t.id !== 'einst' && t.id !== 'szene' && !Mode.MAPPE.includes(t.id) && !cfg.main.includes(t.id) && !cfg.more.includes(t.id)) { const i = d.main.indexOf(t.id); if (i >= 0) cfg.main.splice(i, 0, t.id); else (d.more.includes(t.id) || t.fach !== undefined ? cfg.more : cfg.main).push(t.id); } });
    return fachRail(cfg);
  },
  buildRail() {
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
    rail.replaceChildren(this.railTools, this.moreBtn, h('div', { class: 'rail-fill' }), this.einstBtn, this.lockBtn = h('button', { type: 'button', class: 'rail-btn rail-lock', onclick: () => this.railLock(!this.railFree) }));
    document.body.append(this.moreBox); this.railLock(!!this.railFree);
    this.btnFn = btn;
    this.fitRail();
    if (!this.railRO && window.ResizeObserver) { this.railRO = new ResizeObserver(() => this.fitRail()); this.railRO.observe(rail); }
    if (this.panes.length && this.panes[0].tool) this.refresh();
  },
  /* Was nicht in die Leiste passt, wandert ins Menü »Mehr«; ganz unten steht »Leiste anpassen« */
  fitRail() {
    const rail = $('#rail'); if (!rail || !this.mainBtns) return;
    const W = rail.clientWidth; if (!W) return;
    this.mainBtns.forEach((b) => { b.hidden = false; });
    const cs = getComputedStyle(rail), pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const reserve = 172 + this.einstBtn.offsetWidth + 12;
    const avail = W - pad - reserve;
    let used = 0; const over = [];
    this.mainBtns.forEach((b, i) => {
      used += b.offsetWidth + 2;
      if (used > avail) { b.hidden = true; over.push(this.cfgMain[i]); }
    });
    this.overIds = over;
    const F = fachGruppen(); this.fachIds = F.flatMap((g) => g[1].map((t) => t.id)); this.moreIds = over.concat(this.cfgMore, this.fachIds);
    const items = [];
    over.forEach((id) => items.push(this.btnFn(id, 'rail-pop-btn')));
    if (over.length && this.cfgMore.length) items.push(h('div', { class: 'rail-pop-sep' }));
    this.cfgMore.forEach((id) => items.push(this.btnFn(id, 'rail-pop-btn')));
    if (items.length) items.push(h('div', { class: 'rail-pop-sep' }));
    /* »Fächer« klappt im selben Menü auf: das Menü bleibt stehen, die Werkzeuge kommen weich dazu, nach Fach geordnet */
    if (F.length) {
      const auf = h('div', { class: 'rail-auf', id: 'railFach' }, h('div', F.flatMap(([n, L]) => L.map((t) => { const b = this.btnFn(t.id, 'rail-pop-btn'); if (n !== (t.short || t.name)) b.append(h('small', n)); return b; }))));
      const kopf = h('button', { type: 'button', class: 'rail-btn rail-pop-btn rail-fach', 'aria-controls': 'railFach', onclick: () => this.fachAuf(!auf.classList.contains('auf')) }, icon('faecher', 19), h('span', 'Fächer'), icon('right', 16));
      this.fachAuf = (an) => { auf.classList.toggle('auf', an); auf.inert = !an; kopf.setAttribute('aria-expanded', String(an)); }; this.fachAuf(false); items.push(kopf, auf);
    } else this.fachAuf = () => {};
    items.push(h('button', { type: 'button', class: 'rail-btn rail-pop-btn rail-edit', onclick: () => { this.closeMore(); railDialog(); } }, icon('grip', 19), h('span', 'Leiste anpassen')));
    this.moreBox.replaceChildren(...items);
    if (this.panes.length && this.panes[0].tool) this.refresh();
  },
  closeMore() { if (this.moreBox && !this.moreBox.hidden) this.setMore(false); },
  setRail(order) { const i = order.indexOf('|'); Store.set('rail', { main: order.slice(0, i < 0 ? order.length : i), more: i < 0 ? [] : order.slice(i + 1) }); this.buildRail(); },
  applyTheme() {
    const mp = typeof Mode !== 'undefined' && Mode.cur === 'mappe';
    const t = mp ? S.settings.mappeTheme || 'dunkel' : S.settings.theme || 'hell'; let dark = t === 'dunkel';
    try { if (t === 'auto') dark = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { /* bleibt hell */ }
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.body.classList.toggle('mp-light', mp && !dark);
    ['salbei', 'lavendel', 'pfirsich'].forEach((p) => document.body.classList.toggle('pal-' + p, S.settings.palette === p));
    if (typeof Mode !== 'undefined') Mode.paintTheme(dark);
    bus.emit('theme');
  },
  setMore(open) {
    this.moreBox.hidden = !open; if (!open && this.fachAuf) this.fachAuf(false);
    if (open) {
      const r = this.moreBtn.getBoundingClientRect();
      this.moreBox.style.top = Math.round(r.bottom + 6) + 'px'; this.moreBox.style.maxHeight = Math.round(window.innerHeight - r.bottom - 18) + 'px';
      const left = Math.min(Math.round(r.left), window.innerWidth - 250);
      this.moreBox.style.left = Math.max(8, left) + 'px';
      if (!this._moreOut) {
        this._moreOut = (e) => { if (!this.moreBox.hidden && !this.moreBox.contains(e.target) && !this.moreBtn.contains(e.target)) this.setMore(false); };
        document.addEventListener('pointerdown', this._moreOut, true);
      }
    }
    this.refresh();
  },
  setActive(i) { if (!this.split) i = 0; if (i !== this.active) { this.active = i; this.refresh(); } },
  isActive(tool) { return this.panes[this.active].tool === tool; },
  toggleSplit(on = !this.split, toolId) {
    if (on && Mode.cur === 'mappe') return;
    this.split = on; Store.set('split', on);
    $('#paneB').hidden = !on; $('#divider').hidden = !on;
    $('#btnSplit').classList.toggle('on', on);
    $('#panes').classList.toggle('is-split', on);
    if (on) {
      const left = this.panes[0].tool;
      let id = toolId && toolById[toolId] && toolById[toolId] !== left ? toolId : (left && left.id === 'timer' ? 'ampel' : 'timer');
      this.show(id, 1);
    } else {
      const t = this.panes[1].tool;
      if (t) { if (t.onHide) t.onHide(); this.panes[1].tool = null; this.panes[1].el.replaceChildren(); }
      this.active = 0;
    }
    this.applyRatio(); this.refresh();
    const l = this.panes[0].tool; if (l && l.onShow) l.onShow();
  },
  refresh() {
    const a = this.panes[this.active].tool, b = this.split ? this.panes[1 - this.active].tool : null;
    $$('.rail-btn').forEach((btn) => {
      btn.classList.toggle('on', !!a && btn.dataset.tool === a.id);
      btn.classList.toggle('on2', !!b && btn.dataset.tool === b.id);
    });
    /* Tier-Szene gehört zur Ampel */
    if (a && a.id === 'szene') $$('.rail-btn[data-tool="ampel"]').forEach((btn) => btn.classList.add('on'));
    /* Steht das aktive Werkzeug im Menü »Mehr«, ist der Knopf markiert */
    this.moreBtn.classList.toggle('on', !!a && this.moreIds.includes(a.id));
    $$('.rail-fach', this.moreBox).forEach((x) => x.classList.toggle('on', !!a && !!a.fach));
    this.moreBtn.classList.toggle('open', !this.moreBox.hidden);
    this.moreBtn.setAttribute('aria-expanded', String(!this.moreBox.hidden));
    if (!this.moreBtn.querySelector('.rail-caret')) this.moreBtn.append(h('span', { class: 'rail-caret', 'aria-hidden': 'true' }, '▾'));
    this.panes.forEach((p, i) => p.el.classList.toggle('active', this.split && i === this.active));
    $('#toolTitle').textContent = a ? a.name : '';
    Store.set('lastTools', [this.panes[0].tool && this.panes[0].tool.id, this.panes[1].tool && this.panes[1].tool.id]);
    if (Mode.cur === 'unterricht' && this.panes[0].tool && !Mode.MAPPE.includes(this.panes[0].tool.id)) { Store.set('lastU', this.panes[0].tool.id); Store.set('lastU2', this.split && this.panes[1].tool ? this.panes[1].tool.id : null); }
    if (Mode.cur === 'mappe') $('#toolTitle').textContent = 'Mappe';
  },
  tick() {
    const now = new Date();
    $('#clock').textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    const li = lessonInfo(now), chip = $('#lessonChip');
    if (li.cur) {
      const lab = cellLabel(li.cur.cell);
      chip.hidden = false;
      chip.replaceChildren(h('b', li.cur.p.label + '. Std'), lab ? h('span', lab) : '', h('span', { class: 'chip-dim' }, h('span', { class: 'chip-n' }, 'noch '), li.cur.left + ' min'));
    } else if (li.next) {
      chip.hidden = false;
      chip.replaceChildren(h('span', { class: 'chip-dim' }, 'Als Nächstes'), h('b', li.next.p.label + '. Std'), h('span', cellLabel(li.next.cell)), h('span', { class: 'chip-dim' }, li.next.p.start));
    } else chip.hidden = true;
    const key = li.cur ? li.day + '-' + li.cur.i : null;
    if (key !== this.lastLessonKey) {
      this.lastLessonKey = key;
      if (key && S.settings.autoClass && li.cur.cell && li.cur.cell.klasse) {
        const c = S.classes.find((x) => x.name.trim().toLowerCase() === li.cur.cell.klasse.trim().toLowerCase());
        if (c && c.id !== S.currentClass) setClass(c.id);
      }
      bus.emit('lesson');
    }
    bus.emit('tick', now);
  },
  wakeLock: null,
  async applyWake() {
    try {
      if (this.wakeP || !('wakeLock' in navigator)) return;
      if (!document.hidden && wachNoetig()) { if (!this.wakeLock) { this.wakeP = true; this.wakeLock = await navigator.wakeLock.request('screen'); this.wakeLock.addEventListener('release', () => { this.wakeLock = null; }); } }
      else if (this.wakeLock) { this.wakeP = true; await this.wakeLock.release(); this.wakeLock = null; }
    } catch (e) { /* nicht verfügbar */ } finally { this.wakeP = false; }
  },
};

/* kleine Bausteine für die Werkzeuge */
function seg(options, value, onchange) {
  const el = h('div', { class: 'seg', role: 'tablist' });
  const set = (v, fire) => { el.dataset.value = v; $$('button', el).forEach((b) => b.classList.toggle('on', b.dataset.v === String(v))); if (fire) onchange(v); };
  options.forEach(([v, label]) => el.append(h('button', { type: 'button', 'data-v': v, onclick: () => set(v, true) }, label)));
  set(value, false); el.set = set;
  return el;
}
function stepper(value, min, max, onchange, fmt = (v) => v, opt = {}) {
  let v = value; const step = opt.step || 1;
  /* opt.edit: Zahl auch direkt eintippen (mit Einheit dahinter, z. B. %) */
  const inp = opt.edit ? h('input', { class: 'stp-in', type: 'text', inputmode: 'numeric', value: String(v), 'aria-label': opt.label || 'Wert', size: 3 }) : null;
  const out = opt.edit ? h('label', { class: 'stp-edit' }, inp, opt.unit ? h('span', opt.unit) : null) : h('output', fmt(v));
  const show = () => { if (inp) inp.value = String(v); else out.textContent = fmt(v); };
  const upd = (d) => { v = clamp(Math.round((v + d) / step) * step, min, max); show(); onchange(v); };
  if (inp) {
    inp.addEventListener('focus', () => setTimeout(() => inp.select(), 0));
    inp.addEventListener('input', () => { const n = parseFloat(inp.value.replace(',', '.')); if (!isNaN(n)) { v = clamp(Math.round(n), min, max); onchange(v); } });
    inp.addEventListener('blur', show);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } if (e.key === 'ArrowUp') { e.preventDefault(); upd(step); } if (e.key === 'ArrowDown') { e.preventDefault(); upd(-step); } });
  }
  const el = h('div', { class: 'stepper' + (inp ? ' stp-e' : '') }, ibtn('minus', 'Weniger', () => upd(-step)), out, ibtn('plus', 'Mehr', () => upd(step)));
  el.set = (nv) => { v = clamp(nv, min, max); show(); };
  return el;
}
function toggle(label, checked, onchange, id) {
  const inp = h('input', { type: 'checkbox', id: id || 'tg' + uid() });
  inp.checked = !!checked;
  inp.addEventListener('change', () => onchange(inp.checked));
  return h('label', { class: 'toggle' }, inp, h('span', { class: 'toggle-ui' }), h('span', label));
}
/* Gruppierte Liste wie in den iOS-Einstellungen: Überschrift, Zeilen, kurzer Hinweis darunter */
function iosSec(head, rows, foot) { return h('section', { class: 'ios-sec' }, head ? h('div', { class: 'ios-gh' }, head) : null, h('div', { class: 'ios-group' }, rows), foot ? h('p', { class: 'ios-gf' }, foot) : null); }
/* Eine Zeile: Bezeichnung links, Bedienelement rechts. Schalter (toggle) werden zur ganzen Zeile, opt.fn macht sie antippbar */
function iosRow(label, ctl, opt = {}) {
  if (label && label.classList && label.classList.contains('toggle')) { label.classList.add('wg-row', 'if-row', 'if-tog'); return label; }
  const t = h('span', { class: 'ir-t' }, h('span', label), opt.sub ? h('small', opt.sub) : null), ic = opt.icon ? h('span', { class: 'ir-ic', style: opt.color ? `--c:${opt.color}` : null }, icon(opt.icon, 18)) : null;
  if (opt.fn) return h('button', { type: 'button', class: 'wg-row ir ir-b' + (opt.danger ? ' danger' : opt.act ? ' act' : ''), onclick: opt.fn }, ic, t, ctl, opt.act || opt.danger ? null : h('span', { class: 'ir-chev' }, icon('right', 16)));
  const row = h('div', { class: 'wg-row ir' + (opt.col ? ' ir-col' : '') }, ic, t, ctl);
  if (ctl && ctl.matches && ctl.matches('input,select,textarea') && typeof label === 'string' && !ctl.hasAttribute('aria-label')) ctl.setAttribute('aria-label', label);
  if (ctl && ctl.matches && ctl.matches('input[type=date],input[type=time]')) dtLeer(row, ctl);
  return row;
}
function emptyState(ic, title, text, ...actions) {
  return h('div', { class: 'empty' }, icon(ic, 44), h('h3', title), text && h('p', text), actions.length ? h('div', { class: 'row center' }, actions) : null);
}

/* Werkzeugleiste anpassen: ziehen oder mit den Pfeilen verschieben */
function railDialog() {
  const cfg = Shell.railCfg(), list = h('div', { class: 'sort-list ios-group' });
  const apply = () => Shell.setRail([...list.children].map((c) => c.dataset.id));
  const move = (el, d) => { const sib = d < 0 ? el.previousElementSibling : el.nextElementSibling; if (!sib) return; if (d < 0) list.insertBefore(el, sib); else list.insertBefore(sib, el); apply(); };
  const row = (id) => {
    if (id === '|') return h('div', { class: 'sort-div', 'data-id': '|' }, 'Unter »Mehr«');
    const t = toolById[id], grip = h('span', { class: 'sort-grip', title: 'Ziehen zum Verschieben' }, icon('lines', 20));
    const el = h('div', { class: 'sort-row wg-row', 'data-id': id, tabindex: 0, onkeydown: (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); move(el, e.key === 'ArrowUp' ? -1 : 1); el.focus(); } } }, h('span', { class: 'ir-ic' }, icon(t.icon, 18)), h('span', { class: 'wg-name' }, t.name), grip);
    /* Die Zeile wird erst beim Loslassen umgehängt, damit der Finger sie unterwegs nicht verliert */
    let drag = false, target;
    const mark = (n) => { $$('.drop', list).forEach((x) => x.classList.remove('drop')); list.classList.toggle('drop-end', drag && n === null); if (n) n.classList.add('drop'); };
    grip.addEventListener('pointerdown', (e) => { drag = true; target = undefined; try { grip.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } el.classList.add('drag'); e.preventDefault(); });
    grip.addEventListener('pointermove', (e) => {
      if (!drag) return;
      target = [...list.children].filter((c) => c !== el).find((c) => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; }) || null; mark(target);
      const lr = list.getBoundingClientRect(); if (e.clientY < lr.top + 34) list.scrollTop -= 14; else if (e.clientY > lr.bottom - 34) list.scrollTop += 14;
    });
    const end = () => { if (!drag) return; drag = false; el.classList.remove('drag'); mark(undefined); if (target !== undefined && target !== el.nextElementSibling) { list.insertBefore(el, target); apply(); } };
    grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
    return el;
  };
  const fill = (c) => list.replaceChildren(...[...c.main, '|', ...c.more].map(row));
  fill(cfg);
  Dialog.open({ title: 'Werkzeugleiste anpassen', sheet: true, body: [list,
    h('div', { class: 'ios-group wg-foot' }, h('button', { type: 'button', class: 'wg-reset', onclick: () => { Store.set('rail', null); Shell.buildRail(); fill(Shell.railCfg()); } }, 'Standard wiederherstellen'))], buttons: [{ label: 'Fertig', value: true, primary: true }] });
}
