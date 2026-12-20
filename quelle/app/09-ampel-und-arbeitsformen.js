/* ---------- v16: Lautstärke-Regler (Tacho von Grün über Gelb nach Rot) und Arbeitsformen ---------- */
const AMP_FORMEN_STD = [
  { id: 'still', name: 'Stillarbeit', y: 28, r: 42 },
  { id: 'einzel', name: 'Einzelarbeit', y: 38, r: 54 },
  { id: 'partner', name: 'Partnerarbeit', y: 52, r: 68 },
  { id: 'gruppe', name: 'Gruppenarbeit', y: 60, r: 78 },
];
const AmpForm = {
  list: Store.get('ampel.formen', null) || AMP_FORMEN_STD.map((f) => Object.assign({}, f)),
  cur: Store.get('ampel.form', null),
  save() { Store.set('ampel.formen', this.list); Store.set('ampel.form', this.cur); },
  get() { return this.list.find((f) => f.id === this.cur) || null; },
  pick(id) {
    const f = this.list.find((x) => x.id === id); if (!f) return;
    this.cur = id; this.save(); AmpGauge.setTh(f.y, f.r, false);
  },
  /* Wer die Grenzen verschiebt, ändert die gewählte Arbeitsform gleich mit */
  sync() { const f = this.get(); if (f) { f.y = Ampel.yTh; f.r = Ampel.rTh; this.save(); } },
  async manage() {
    const rows = h('div', { class: 'af-list' });
    const draw = () => rows.replaceChildren(...this.list.map((f) => h('div', { class: 'af-row' },
      h('input', { class: 'inp', value: f.name, 'aria-label': 'Name der Arbeitsform', oninput: (e) => { f.name = e.target.value || f.name; } }),
      h('span', { class: 'af-th' }, h('i', { class: 'af-y' }), 'ab ' + f.y, h('i', { class: 'af-r' }), 'ab ' + f.r),
      h('button', { type: 'button', class: 'ibtn', title: 'Löschen', 'aria-label': 'Löschen', onclick: () => { this.list = this.list.filter((x) => x !== f); if (this.cur === f.id) this.cur = null; draw(); } }, icon('trash', 18)))));
    draw();
    const ok = await Dialog.open({ title: 'Arbeitsformen', body: [h('p', { class: 'hint' }, 'Die Grenzen für Gelb und Rot stellst du direkt am Regler ein, während die Arbeitsform gewählt ist.'), rows,
      h('div', { class: 'row wrap' },
        h('button', { type: 'button', class: 'btn small', onclick: () => { this.list.push({ id: 'f' + Date.now().toString(36), name: 'Neue Arbeitsform', y: Ampel.yTh, r: Ampel.rTh }); draw(); } }, icon('plus', 18), 'Neue Arbeitsform'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { this.list = AMP_FORMEN_STD.map((f) => Object.assign({}, f)); this.cur = null; draw(); } }, icon('reset', 18), 'Vorgaben wiederherstellen'))],
      buttons: [{ label: 'Fertig', value: true, primary: true }] });
    this.save(); AmpGauge.drawForms(); void ok;
  },
};

const AmpGauge = {
  ui: null,
  CX: 120, CY: 120, R: 96,
  pt(v, r = this.R) { const a = Math.PI * (1 - v / 100); return [this.CX + r * Math.cos(a), this.CY - r * Math.sin(a)]; },
  arc(a, b, r = this.R) { const [x1, y1] = this.pt(a, r), [x2, y2] = this.pt(b, r); return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`; },
  build() {
    const NS = sv;
    const svg = NS('svg', { viewBox: '0 0 240 150', class: 'amp-gauge', role: 'img', 'aria-label': 'Lautstärke-Regler' });
    const track = NS('path', { d: this.arc(0, 100), class: 'ag-track' });
    const zg = NS('path', { class: 'ag-zone ag-g' }), zy = NS('path', { class: 'ag-zone ag-y' }), zr = NS('path', { class: 'ag-zone ag-r' });
    const ticks = NS('g', { class: 'ag-ticks' });
    for (let v = 0; v <= 100; v += 10) { const [x1, y1] = this.pt(v, this.R - 20), [x2, y2] = this.pt(v, this.R - (v % 50 ? 26 : 30)); ticks.append(NS('line', { x1, y1, x2, y2 })); }
    const needle = NS('g', { class: 'ag-needle' }, NS('path', { d: `M${this.CX - 4} ${this.CY} L${this.CX} ${this.CY - this.R + 12} L${this.CX + 4} ${this.CY} Z` }), NS('circle', { cx: this.CX, cy: this.CY, r: 9 }));
    const hy = NS('g', { class: 'ag-handle ag-hy', tabindex: '0', role: 'slider', 'aria-label': 'Gelb ab' }, NS('circle', { r: 13, class: 'ag-hit' }), NS('circle', { r: 8.5 }));
    const hr = NS('g', { class: 'ag-handle ag-hr', tabindex: '0', role: 'slider', 'aria-label': 'Rot ab' }, NS('circle', { r: 13, class: 'ag-hit' }), NS('circle', { r: 8.5 }));
    svg.append(track, zg, zy, zr, ticks, needle, hy, hr);
    const drag = (g, which) => {
      g.addEventListener('pointerdown', (e) => {
        e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add('drag');
        const mv = (ev) => {
          const b = svg.getBoundingClientRect(), sx = 240 / b.width, x = (ev.clientX - b.left) * sx - this.CX, y = this.CY - (ev.clientY - b.top) * sx;
          let a = Math.atan2(Math.max(y, 0), x); const v = Math.round(clamp(100 * (1 - a / Math.PI), 3, 98));
          if (which === 'y') this.setTh(Math.min(v, Ampel.rTh - 4), Ampel.rTh, true); else this.setTh(Ampel.yTh, Math.max(v, Ampel.yTh + 4), true);
        };
        const up = () => { g.classList.remove('drag'); g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); };
        g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
      });
      g.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0; if (!d) return; e.preventDefault();
        if (which === 'y') this.setTh(clamp(Ampel.yTh + d, 3, Ampel.rTh - 4), Ampel.rTh, true); else this.setTh(Ampel.yTh, clamp(Ampel.rTh + d, Ampel.yTh + 4, 98), true);
      });
    };
    drag(hy, 'y'); drag(hr, 'r');
    return { svg, zg, zy, zr, needle, hy, hr };
  },
  setTh(y, r, fromUser) {
    Ampel.yTh = Math.round(y); Ampel.rTh = Math.round(r);
    Store.set('ampel.y', Ampel.yTh); Store.set('ampel.r', Ampel.rTh);
    if (fromUser) AmpForm.sync();
    const u = Ampel.ui;
    if (u && u.inY) { u.inY.value = Ampel.yTh; u.outY.textContent = Ampel.yTh; u.inR.value = Ampel.rTh; u.outR.textContent = Ampel.rTh; }
    Ampel.draw(); this.drawForms();
  },
  draw() {
    const g = this.ui; if (!g) return;
    g.zg.setAttribute('d', this.arc(0, Ampel.yTh)); g.zy.setAttribute('d', this.arc(Ampel.yTh, Ampel.rTh)); g.zr.setAttribute('d', this.arc(Ampel.rTh, 100));
    const [xy, yy] = this.pt(Ampel.yTh), [xr, yr] = this.pt(Ampel.rTh);
    g.hy.setAttribute('transform', `translate(${xy.toFixed(1)} ${yy.toFixed(1)})`); g.hr.setAttribute('transform', `translate(${xr.toFixed(1)} ${yr.toFixed(1)})`);
    g.hy.setAttribute('aria-valuenow', Ampel.yTh); g.hr.setAttribute('aria-valuenow', Ampel.rTh);
    g.svg.dataset.s = Ampel.state;
    this.drawNeedle();
  },
  drawNeedle() {
    const g = this.ui; if (!g) return;
    const v = Ampel.on ? Ampel.level : 0;
    g.needle.setAttribute('transform', `rotate(${(-90 + 1.8 * v).toFixed(2)} ${this.CX} ${this.CY})`);
    g.svg.classList.toggle('live', Ampel.on);
  },
  drawForms() {
    const u = Ampel.ui; if (!u || !u.forms) return;
    const f = AmpForm.get();
    u.forms.replaceChildren(...AmpForm.list.map((x) => h('button', { type: 'button', class: 'chip' + (x.id === AmpForm.cur ? ' on' : ''), onclick: () => AmpForm.pick(x.id) }, x.name)),
      h('button', { type: 'button', class: 'chip dashed', title: 'Arbeitsformen bearbeiten', onclick: () => AmpForm.manage() }, icon('edit', 16), 'Bearbeiten'));
    if (u.formName) u.formName.textContent = f ? f.name : 'Eigene Grenzen';
  },
};

(() => {
  const d0 = Ampel.draw, l0 = Ampel.drawLevel;
  Ampel.draw = function () { d0.call(this); AmpGauge.draw(); };
  Ampel.drawLevel = function () { l0.call(this); AmpGauge.drawNeedle(); };
  /* Gewählte Arbeitsform beim Start übernehmen */
  const f = AmpForm.get(); if (f) { Ampel.yTh = f.y; Ampel.rTh = f.r; }
})();

toolById.ampel.create = function (root) {
  const lamp = (s, label) => h('button', { type: 'button', class: 'lamp lamp-' + s, title: label + ' von Hand schalten', onclick: () => { if (Ampel.on) return toast('Bei eingeschaltetem Mikrofon schaltet die Ampel selbst.'); Ampel.setState(s); } });
  const light = h('div', { class: 'ampel-light' }, lamp('r', 'Rot'), lamp('y', 'Gelb'), lamp('g', 'Grün'));
  const g = AmpGauge.build(); AmpGauge.ui = g;
  const formName = h('div', { class: 'ag-form' });
  const gaugeBox = h('div', { class: 'ag-box' }, g.svg, formName, h('div', { class: 'ag-scale' }, h('span', 'leise'), h('span', 'laut')));
  const mic = h('button', { type: 'button', class: 'btn big', onclick: () => (Ampel.on ? Ampel.stop() : Ampel.start()) });
  const range = (label, id, val, on) => {
    const out = h('output', String(val));
    const inp = h('input', { type: 'range', min: 3, max: 98, step: 1, id });
    inp.value = val; inp.addEventListener('input', () => { out.textContent = inp.value; on(+inp.value); });
    return [h('label', { class: 'range', for: id }, h('span', label), inp, out), inp, out];
  };
  const [rSens] = range('Empfindlichkeit', 'ampSens', Ampel.sens, (v) => { Ampel.sens = v; Store.set('ampel.sens', v); });
  const [rY, inY, outY] = range('Gelb ab', 'ampY', Ampel.yTh, (v) => AmpGauge.setTh(Math.min(v, Ampel.rTh - 4), Ampel.rTh, true));
  const [rR, inR, outR] = range('Rot ab', 'ampR', Ampel.rTh, (v) => AmpGauge.setTh(Ampel.yTh, Math.max(v, Ampel.yTh + 4), true));
  const count = h('b', { class: 'ampel-count' }, '0×');
  const word = h('div', { class: 'ampel-word' });
  const forms = h('div', { class: 'chips ag-forms' });
  const fine = h('details', { class: 'ag-fine' }, h('summary', 'Feineinstellung'), rSens, rY, rR,
    toggle('Ton bei Rot', Ampel.sound, (v) => { Ampel.sound = v; Store.set('ampel.sound', v); if (v) Snd.ding(); }, 'ampSound'));
  const side = h('div', { class: 'ampel-side' }, word, mic,
    h('div', { class: 'ag-sec' }, h('b', 'Arbeitsform'), forms),
    h('p', { class: 'hint' }, 'Gelb und Rot lassen sich direkt am Regler verschieben. Die Grenzen merkt sich die gewählte Arbeitsform.'),
    fine,
    h('div', { class: 'row between' }, h('span', 'Rot in dieser Stunde: ', count), h('button', { type: 'button', class: 'btn small', onclick: () => { Ampel.redCount = 0; Ampel.draw(); } }, 'Auf null')),
    h('button', { type: 'button', class: 'btn', onclick: () => Shell.show('szene') }, icon('scene', 20), 'Als Tier-Szene zeigen'));
  const chart = h('canvas', { class: 'log-chart', role: 'img', 'aria-label': 'Verlauf der Lautstärke' }), logInfo = h('span', { class: 'hint' }), logChips = h('div', { class: 'chips' });
  const logPanel = h('section', { class: 'card ampel-log' }, h('div', { class: 'row between wrap' }, h('div', { class: 'row wrap' }, h('h2', 'Lärmverlauf'), logInfo), h('div', { class: 'row' },
    h('button', { type: 'button', class: 'btn small', onclick: () => { Ampel.log = []; Ampel.redCount = 0; Ampel.draw(); } }, icon('reset', 18), 'Neu beginnen'),
    h('button', { type: 'button', class: 'btn small', onclick: () => { const c = curClass(); if (!Ampel.log.length) return toast('Es ist noch nichts aufgezeichnet.'); if (!c) return toast('Bitte oben zuerst eine Klasse wählen.'); const n = notesFor(c.id); const f = AmpForm.get(); n.text = (n.text ? n.text.replace(/\s+$/, '') + '\n' : '') + fmtDate(Date.now()) + ' ' + (f ? f.name + ', ' : '') + Ampel.logText(); save('notes'); bus.emit('notes'); toast('Der Verlauf steht in den Notizen der ' + c.name + '.'); } }, icon('check', 18), 'In Notizen festhalten'))), chart, logChips);
  root.append(h('div', { class: 'ampel-wrap' }, h('div', { class: 'ampel ampel2' }, light, gaugeBox, side), logPanel));
  /* fill, my und mr bleiben unsichtbar: der Regler ersetzt den alten Pegelbalken */
  Ampel.ui = { light, fill: h('div'), my: h('div'), mr: h('div'), mic, count, word, chart, logInfo, logChips, forms, formName, inY, outY, inR, outR };
  new ResizeObserver(() => Ampel.drawLog()).observe(chart);
  AmpGauge.drawForms();
  Ampel.draw();
};

/* Einmalig: Teams aus einer selbst sortierten Leiste ins Menü »Mehr« verschieben */
(() => {
  if (Store.get('rail.v16', false)) return;
  const st = Store.get('rail', null);
  if (st && Array.isArray(st.main) && st.main.includes('teams')) { st.main = st.main.filter((x) => x !== 'teams'); st.more = ['teams'].concat((st.more || []).filter((x) => x !== 'teams')); Store.set('rail', st); }
  Store.set('rail.v16', true);
})();


/* Die Leise-Szene gehört zur Ampel: kein eigener Knopf in der Leiste, geöffnet wird sie über »Als Tier-Szene zeigen« */
(() => {
  const cfg0 = Shell.railCfg;
  Shell.railCfg = function () { const c = cfg0.call(this); c.main = c.main.filter((x) => x !== 'szene'); c.more = c.more.filter((x) => x !== 'szene'); return c; };
  const ref0 = Shell.refresh;
  Shell.refresh = function () {
    ref0.call(this);
    const a = this.panes[this.active] && this.panes[this.active].tool;
    if (a && a.id === 'szene') document.querySelectorAll('.rail-btn[data-tool="ampel"]').forEach((b) => b.classList.add('on'));
  };
})();


/* v18: Tiere bewegen sich lebendiger (Laufen mit Hüpfen, Flügelschlag, Schwimmen) und machen zwischendurch etwas */
const SZ_FLAP = ['🦉', '🕊️', '🐦', '🦋', '🐝', '🦜', '🦇', '🐞'];
(() => {
  const spawn0 = Szene.spawn, loop0 = Szene.loop, cel0 = Szene.celebrate;
  const kind = (a, txt) => (!a.fly ? 'k-ground' : SZ_FLAP.includes(txt) ? 'k-flap' : Szene.key === 'meer' || (Szene.key === 'auto' && szeneAuto() === 'meer') || ['🐠', '🐟', '🐡', '🐬', '🐳', '🦈'].includes(txt) ? 'k-swim' : 'k-float');
  Szene.spawn = function () {
    const n = this.animals.length; spawn0.call(this);
    if (this.animals.length > n) { const a = this.animals[this.animals.length - 1]; a.kind = kind(a, a.el.textContent); a.el.classList.add(a.kind); a.busyUntil = performance.now() + 3800; }
  };
  const act = (a, cls, ms) => { a.el.classList.add(cls); a.busyUntil = performance.now() + ms + 200; setTimeout(() => a.el.classList.remove(cls), ms); };
  const wander = (a) => {
    const dx = (4 + Math.random() * 12) * (Math.random() < 0.5 ? -1 : 1);
    const nx = clamp(a.x + dx, 6, 94), dist = Math.abs(nx - a.x); if (dist < 2) return;
    let ny = a.y; if (a.fly) ny = clamp(a.y + (Math.random() - 0.5) * 14, 6, 40);
    const t = Math.max(1.1, dist * (a.fly ? 0.12 : 0.2));
    a.el.classList.toggle('flip', nx > a.x);
    a.el.style.transition = `left ${t}s ease-in-out, top ${t}s ease-in-out`;
    a.el.classList.add('walk'); a.el.style.left = nx + '%'; a.el.style.top = ny + '%';
    a.x = nx; a.y = ny; a.busyUntil = performance.now() + t * 1000 + 300;
    setTimeout(() => { a.el.classList.remove('walk'); a.el.style.transition = ''; }, t * 1000);
  };
  Szene.idleT = 0;
  Szene.loop = function () {
    loop0.call(this);
    if (!this.raf || this.state !== 'g' || !this.animals.length) return;
    const now = performance.now(); if (!this.idleNext) this.idleNext = now + 1500;
    if (now < this.idleNext) return;
    this.idleNext = now + 900 + Math.random() * 2200 / Math.max(1, Math.sqrt(this.animals.length) / 2);
    const free = this.animals.filter((a) => !(a.busyUntil > now) && !a.el.classList.contains('flee')); if (!free.length) return;
    const a = free[Math.floor(Math.random() * free.length)], r = Math.random();
    if (a.kind === 'k-ground') { if (r < 0.35) wander(a); else if (r < 0.6) act(a, 'a-hop', 700); else if (r < 0.8) act(a, 'a-peck', 900); else { a.el.classList.toggle('flip'); a.busyUntil = now + 1200; } }
    else if (a.kind === 'k-float') { if (r < 0.6) wander(a); else act(a, 'a-spin', 1200); }
    else { if (r < 0.75) wander(a); else { a.el.classList.toggle('flip'); a.busyUntil = now + 1000; } }
  };
  Szene.celebrate = function () {
    cel0.call(this);
    this.animals.forEach((a, i) => { a.el.style.setProperty('--cd', (i * 0.08).toFixed(2) + 's'); act(a, 'a-cheer', 2400 + i * 80); });
  };
})();

(() => { const f0 = Szene.flee; Szene.flee = function () { this.animals.forEach((a) => { a.el.style.transition = ''; a.el.classList.remove('walk', 'a-hop', 'a-peck', 'a-spin'); }); f0.call(this); }; })();

