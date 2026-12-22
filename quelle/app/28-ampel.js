/* ---------- Lautstärkeampel: Tacho von Grün über Gelb nach Rot, Arbeitsformen mit eigenen Grenzen ---------- */
const Ampel = {
  on: false, level: 0, state: 'g', yTh: Store.get('ampel.y', 45), rTh: Store.get('ampel.r', 65), sens: Store.get('ampel.sens', 50),
  sound: Store.get('ampel.sound', false), redCount: 0, upT: 0, downT: 0, last: 0, ui: null, stream: null, ctx: null, src: null, an: null, buf: null, raf: 0, starting: false, tries: 0, silent: 0,
  log: [], logStart: 0, acc: 0,
  async start() {
    if (this.on || this.starting) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { Dialog.alert('Dieser Browser gibt das Mikrofon nicht frei. Die Ampel lässt sich von Hand schalten: Lampe antippen.', 'Mikrofon nicht verfügbar'); return; }
    this.starting = true;
    try {
      await this.listen(0);
      this.on = true; this.last = performance.now(); this.setState('g');
      this.loop(); this.draw();
    } catch (e) { this.release(); Dialog.alert(micErrorText(e), 'Kein Mikrofon'); } finally { this.starting = false; }
  },
  /* Mikrofon öffnen und messen. Das iPad liefert manchmal nur Nullen; dann folgen weitere Versuche mit anderen Einstellungen (n) */
  async listen(n) {
    this.release();
    const raw = { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, md = navigator.mediaDevices;
    if (n) this.stream = await md.getUserMedia({ audio: true });
    else try { this.stream = await md.getUserMedia({ audio: raw }); } catch (e) { if (e && e.name === 'NotAllowedError') throw e; this.stream = await md.getUserMedia({ audio: true }); }
    /* Eigener AudioContext, erst nach der Freigabe: der Ton-Context läuft am iPad oft mit anderer Abtastrate und bleibt dann stumm */
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.onstatechange = () => { if (this.ctx === ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume().catch(() => {}); };
    if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 800))]);
    this.an = ctx.createAnalyser(); this.an.fftSize = 2048; this.buf = new Float32Array(this.an.fftSize);
    /* Safari rechnet nur, was am Ausgang hängt; die Lautstärke 0 verhindert eine Rückkopplung */
    const mute = ctx.createGain(); mute.gain.value = 0;
    this.src = ctx.createMediaStreamSource(this.stream); this.src.connect(this.an); this.an.connect(mute).connect(ctx.destination);
    this.tries = n; this.silent = 0;
    this.stream.getAudioTracks()[0].addEventListener('ended', () => { if (this.on && !this.starting && !document.hidden) this.retry(0); });
  },
  release() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    if (this.ctx) { const c = this.ctx; this.ctx = null; c.onstatechange = null; c.close().catch(() => {}); }
    this.stream = null; this.an = null; this.src = null;
  },
  async retry(n) {
    if (this.starting) return;
    this.starting = true; MicSession.n++; /* Sitzung beim Wechsel auf Aufnahme halten */
    try { await this.listen(n); if (!this.on) this.release(); } catch (e) { this.stop(); Dialog.alert(micErrorText(e), 'Kein Mikrofon'); } finally { MicSession.n = Math.max(0, MicSession.n - 1); MicSession.apply(); this.starting = false; this.last = performance.now(); }
  },
  /* Ein echtes Mikrofon rauscht immer. Lauter Nullen heißt: es kommt kein Ton an */
  watch(sum, dt) {
    if (sum > 0 || document.hidden) { this.silent = 0; return; }
    this.silent += dt; if (this.silent < 1500) return;
    if (this.tries < 2) { this.retry(this.tries + 1); return; }
    const t = this.stream && this.stream.getAudioTracks()[0], as = navigator.audioSession;
    const info = [this.ctx && this.ctx.state, this.ctx && this.ctx.sampleRate, t && t.readyState, t && t.muted ? 'stumm' : 'offen', as ? as.type : 'ohne Sitzung'].join(' · ');
    this.stop(); Dialog.alert('Das Mikrofon ist freigegeben, liefert aber keinen Ton. (' + info + ')', 'Kein Ton vom Mikrofon');
  },
  stop() {
    this.on = false; cancelAnimationFrame(this.raf); this.release();
    this.level = 0; this.draw();
  },
  setState(s) {
    if (s === this.state) return;
    const was = this.state; this.state = s;
    if (s === 'r' && was !== 'r') { this.redCount++; if (this.sound) Snd.ding(); }
    this.draw();
  },
  loop() {
    if (!this.on) return;
    this.raf = requestAnimationFrame(() => this.loop());
    const now = performance.now(), dt = Math.min(200, now - this.last); this.last = now;
    if (this.starting || !this.an) return;
    this.an.getFloatTimeDomainData(this.buf);
    let sum = 0; for (let i = 0; i < this.buf.length; i++) sum += this.buf[i] * this.buf[i];
    this.watch(sum, dt); if (!this.on || this.starting) return;
    const db = 20 * Math.log10(Math.sqrt(sum / this.buf.length) + 1e-7);
    const lvl = clamp(((db + 62) / 52) * 100 + (this.sens - 50) * 0.7, 0, 100);
    this.level += (lvl - this.level) * (lvl > this.level ? 0.3 : 0.06);
    const rank = { g: 0, y: 1, r: 2 }, target = this.level >= this.rTh ? 'r' : this.level >= this.yTh ? 'y' : 'g';
    if (rank[target] > rank[this.state]) { this.upT += dt; this.downT = 0; if (this.upT > 450) { this.upT = 0; this.setState(target); } }
    else if (rank[target] < rank[this.state]) { this.downT += dt; this.upT = 0; if (this.downT > 1800) { this.downT = 0; this.setState(target); } }
    else { this.upT = 0; this.downT = 0; }
    this.acc += dt;
    if (this.acc >= 1000) { this.acc -= 1000; if (!this.log.length) this.logStart = Date.now(); this.log.push([Math.round(this.level), this.state]); if (this.log.length > 14400) this.log.shift(); if (this.log.length % 2 === 0 || this.log.length < 4) this.drawLog(); }
    this.drawLevel();
  },
  logStats() { const n = this.log.length, c = { g: 0, y: 0, r: 0 }; this.log.forEach((s) => c[s[1]]++); return { n, c, pct: (k) => (n ? Math.round((c[k] / n) * 100) : 0) }; },
  logText() { const s = this.logStats(); return 'Lautstärke (' + Math.max(1, Math.round(s.n / 60)) + ' min): grün ' + s.pct('g') + ' %, gelb ' + s.pct('y') + ' %, rot ' + s.pct('r') + ' %, ' + this.redCount + '× rot'; },
  drawLog() {
    const u = this.ui; if (!u || !u.chart.isConnected) return;
    const st = this.logStats(), cv = u.chart, dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(50, cv.clientWidth), H = cv.clientHeight || 110;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = cv.getContext('2d'), css = getComputedStyle(document.documentElement), col = (v) => css.getPropertyValue(v).trim();
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    const COL = { g: col('--ok'), y: col('--warn'), r: col('--bad') }, band = 12, ph = H - band - 4, n = st.n;
    x.fillStyle = col('--soft'); x.fillRect(0, 0, W, ph);
    if (n) {
      const cols = Math.min(n, Math.floor(W)), cw = W / cols; x.beginPath(); x.moveTo(0, ph);
      for (let i = 0; i < cols; i++) {
        const a = Math.floor((i * n) / cols), b = Math.max(a + 1, Math.floor(((i + 1) * n) / cols)); let mx = 0, worst = 'g';
        for (let j = a; j < b; j++) { mx = Math.max(mx, this.log[j][0]); if (this.log[j][1] === 'r' || (this.log[j][1] === 'y' && worst === 'g')) worst = this.log[j][1]; }
        x.lineTo(i * cw, ph - (mx / 100) * ph); x.lineTo((i + 1) * cw, ph - (mx / 100) * ph);
        x.save(); x.fillStyle = COL[worst]; x.fillRect(i * cw, H - band, cw + 0.6, band); x.restore();
      }
      x.lineTo(W, ph); x.closePath(); x.fillStyle = col('--brand'); x.globalAlpha = 0.55; x.fill(); x.globalAlpha = 1;
    }
    x.setLineDash([6, 5]); x.lineWidth = 1.5;
    [[this.yTh, COL.y], [this.rTh, COL.r]].forEach(([t, c]) => { x.strokeStyle = c; x.beginPath(); x.moveTo(0, ph - (t / 100) * ph); x.lineTo(W, ph - (t / 100) * ph); x.stroke(); });
    x.setLineDash([]);
    const mmss = (s) => Math.floor(s / 60) + ':' + pad2(s % 60), d = new Date(this.logStart);
    u.logInfo.textContent = n ? 'seit ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' Uhr, ' + mmss(n) + ' min aufgezeichnet' : 'Sobald das Mikrofon läuft, entsteht hier der Verlauf der Stunde.';
    u.logChips.replaceChildren(...(n ? [['g', 'Grün'], ['y', 'Gelb'], ['r', 'Rot']].map(([k, l]) => h('span', { class: 'chip static log-chip', style: `--c:${COL[k]}` }, h('i'), l + ' ' + st.pct(k) + ' % (' + mmss(st.c[k]) + ')')) : []));
  },
  drawLevel() { AmpGauge.drawNeedle(); },
  draw() {
    const dot = $('#ampelDot');
    if (dot) { dot.hidden = !this.on; dot.dataset.s = this.state; }
    AmpGauge.draw();
    const u = this.ui; if (!u) return;
    u.light.dataset.s = this.state;
    u.mic.replaceChildren(icon('mic', 22), this.on ? 'Mikrofon aus' : 'Mikrofon ein');
    u.mic.classList.toggle('primary', !this.on);
    u.count.textContent = this.redCount + '×';
    u.word.textContent = { g: 'Gute Arbeitslautstärke', y: 'Es wird lauter', r: 'Zu laut' }[this.state];
    this.drawLog();
  },
};
/* Nach dem Zurückkehren in die App: das iPad beendet das Mikrofon im Hintergrund, dann neu öffnen */
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !Ampel.on) return;
  const t = Ampel.stream && Ampel.stream.getAudioTracks()[0];
  if (!t || t.readyState === 'ended') Ampel.retry(0); else if (Ampel.ctx && Ampel.ctx.state !== 'running') Ampel.ctx.resume().catch(() => {});
});
registerTool({
  id: 'ampel', name: 'Lautstärkeampel', short: 'Ampel', icon: 'ampel', group: 'fuehrung',
  create(root) {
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
    Ampel.ui = { light, mic, count, word, chart, logInfo, logChips, forms, formName, inY, outY, inR, outR };
    new ResizeObserver(() => Ampel.drawLog()).observe(chart);
    AmpGauge.drawForms();
    Ampel.draw();
  },
});

/* Arbeitsformen mit eigenen Grenzen für Gelb und Rot */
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

/* Gewählte Arbeitsform beim Start übernehmen */
(() => { const f = AmpForm.get(); if (f) { Ampel.yTh = f.y; Ampel.rTh = f.r; } })();


/* Einmalig: Teams aus einer selbst sortierten Leiste ins Menü »Mehr« verschieben */
(() => {
  if (Store.get('rail.v16', false)) return;
  const st = Store.get('rail', null);
  if (st && Array.isArray(st.main) && st.main.includes('teams')) { st.main = st.main.filter((x) => x !== 'teams'); st.more = ['teams'].concat((st.more || []).filter((x) => x !== 'teams')); Store.set('rail', st); }
  Store.set('rail.v16', true);
})();


