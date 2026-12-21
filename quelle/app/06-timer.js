/* ---------- Timer mit Stoppuhr und Stationen ---------- */
const Timer = {
  dur: Store.get('timer.dur', 300), rem: Store.get('timer.dur', 300), running: false, endAt: 0, done: false,
  mode: 'cd', sw: { running: false, t0: 0, acc: 0 }, sound: Store.get('timer.sound', true), ui: null,
  st: Object.assign({ n: 6, work: 300, sw: 30 }, Store.get('timer.st', {}), { i: 0, phase: 'idle', running: false, endAt: 0, rem: 0 }),
  fmt(s) { s = Math.max(0, Math.ceil(s)); const hh = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (hh ? hh + ':' + pad2(m) : pad2(m)) + ':' + pad2(x); },
  set(sec) { this.dur = clamp(Math.round(sec), 1, 6 * 3600); this.rem = this.dur; this.running = false; this.done = false; Store.set('timer.dur', this.dur); this.draw(); },
  start(sec) {
    Snd.unlock();
    if (sec != null) { this.dur = sec; this.rem = sec; }
    if (this.rem <= 0) this.rem = this.dur;
    this.mode = 'cd'; if (this.ui) this.ui.mode.set('cd'); this.done = false; this.running = true; this.endAt = Date.now() + this.rem * 1000; this.draw();
  },
  pause() { if (!this.running) return; this.rem = Math.max(0, (this.endAt - Date.now()) / 1000); this.running = false; this.draw(); },
  reset() { this.running = false; this.done = false; this.rem = this.dur; this.draw(); },
  add(sec) {
    if (this.running) { this.endAt += sec * 1000; if (this.endAt < Date.now() + 1000) this.endAt = Date.now() + 1000; }
    else { this.rem = clamp(this.rem + sec, 1, 6 * 3600); this.done = false; }
    if (this.remaining() > this.dur) this.dur = Math.ceil(this.remaining());
    this.draw();
  },
  remaining() { return this.running ? Math.max(0, (this.endAt - Date.now()) / 1000) : this.rem; },
  swTime() { return (this.sw.acc + (this.sw.running ? Date.now() - this.sw.t0 : 0)) / 1000; },
  /* Stationen: Arbeitszeit, dann Wechselzeit, bis alle Stationen durch sind */
  stActive() { return this.st.phase === 'work' || this.st.phase === 'switch'; },
  stRem() { const s = this.st; return s.running ? Math.max(0, (s.endAt - Date.now()) / 1000) : s.rem; },
  stStart() { Snd.unlock(); const s = this.st; if (!this.stActive()) { s.i = 1; s.phase = 'work'; s.rem = s.work; } s.running = true; s.endAt = Date.now() + s.rem * 1000; this.draw(); },
  stPause() { const s = this.st; if (!s.running) return; s.rem = this.stRem(); s.running = false; this.draw(); },
  stReset() { Object.assign(this.st, { i: 0, phase: 'idle', running: false, rem: 0 }); this.draw(); },
  stNext() {
    const s = this.st; if (!this.stActive()) return;
    if (s.phase === 'work') {
      if (s.i >= s.n) { s.phase = 'done'; s.running = false; s.rem = 0; if (this.sound) Snd.play('tusch'); toast('Alle Stationen sind geschafft.'); }
      else if (s.sw > 0) { s.phase = 'switch'; s.rem = s.sw; if (this.sound) Snd.play('gong'); }
      else { s.i++; s.rem = s.work; if (this.sound) Snd.play('gong'); }
    } else { s.i++; s.phase = 'work'; s.rem = s.work; if (this.sound) Snd.ding(); }
    if (s.running) s.endAt = Date.now() + s.rem * 1000;
    this.draw();
  },
  tick() {
    if (this.running && Date.now() >= this.endAt) {
      this.running = false; this.rem = 0; this.done = true;
      if (this.sound) Snd.gong();
      toast('Die Zeit ist um.');
    }
    if (this.st.running && Date.now() >= this.st.endAt) this.stNext();
    this.draw();
  },
  draw() {
    const rem = this.remaining(), chip = $('#timerChip'), s = this.st;
    const active = this.running || this.done || (rem < this.dur && rem > 0);
    if (chip) {
      const stOn = this.stActive() && (this.mode === 'st' || !active);
      chip.hidden = !active && !stOn;
      if (stOn) { chip.lastChild.textContent = (s.phase === 'switch' ? 'Wechsel ' : 'Station ' + s.i + '  ') + this.fmt(this.stRem()); chip.classList.remove('done'); chip.classList.toggle('paused', !s.running); }
      else if (active) { chip.lastChild.textContent = this.done ? 'Zeit um' : this.fmt(rem); chip.classList.toggle('done', this.done); chip.classList.toggle('paused', !this.running && !this.done); }
    }
    const u = this.ui; if (!u) return;
    const C = 2 * Math.PI * 90, m = this.mode;
    u.phase.textContent = '';
    if (m === 'cd') {
      const frac = this.dur ? rem / this.dur : 0;
      u.time.textContent = this.fmt(rem);
      u.arc.style.strokeDashoffset = String(C * (1 - clamp(frac, 0, 1)));
      u.face.dataset.lvl = this.done ? 'bad' : frac <= 0.1 ? 'bad' : frac <= 0.25 ? 'warn' : 'ok'; u.face.classList.toggle('done', this.done);
      if (this.running) { const e = new Date(this.endAt); u.sub.textContent = 'bis ' + pad2(e.getHours()) + ':' + pad2(e.getMinutes()) + ' Uhr'; }
      else u.sub.textContent = this.done ? 'Zeit um' : 'von ' + this.fmt(this.dur);
      u.go.replaceChildren(icon(this.running ? 'pause' : 'play', 26), this.running ? 'Pause' : 'Start');
    } else if (m === 'sw') {
      const t = this.swTime();
      u.time.textContent = this.fmt(Math.floor(t));
      u.arc.style.strokeDashoffset = String(C * (1 - (t % 60) / 60));
      u.face.dataset.lvl = 'ok'; u.face.classList.remove('done');
      u.sub.textContent = 'Stoppuhr';
      u.go.replaceChildren(icon(this.sw.running ? 'pause' : 'play', 26), this.sw.running ? 'Stopp' : 'Start');
    } else {
      const act = this.stActive(), r = act ? this.stRem() : s.work, total = s.phase === 'switch' ? s.sw : s.work;
      u.time.textContent = s.phase === 'done' ? 'Fertig' : this.fmt(r);
      u.arc.style.strokeDashoffset = String(C * (1 - clamp(total ? r / total : 0, 0, 1)));
      u.face.dataset.lvl = s.phase === 'switch' ? 'warn' : 'ok'; u.face.classList.remove('done');
      u.phase.textContent = s.phase === 'switch' ? 'Wechseln' : s.phase === 'work' ? 'Arbeiten' : '';
      u.sub.textContent = s.phase === 'work' ? 'Station ' + s.i + ' von ' + s.n : s.phase === 'switch' ? 'weiter zu Station ' + (s.i + 1) : s.phase === 'done' ? 'Alle ' + s.n + ' Stationen geschafft' : s.n + ' Stationen, Wechsel ' + (s.sw ? s.sw + ' s' : 'ohne Pause');
      u.go.replaceChildren(icon(s.running ? 'pause' : 'play', 26), s.running ? 'Pause' : 'Start');
    }
    u.presets.hidden = m !== 'cd'; u.minus.hidden = u.plus.hidden = m !== 'cd';
    u.stCfg.hidden = m !== 'st'; u.skip.hidden = m !== 'st';
  },
};
registerTool({
  id: 'timer', name: 'Timer', icon: 'timer', group: 'fuehrung',
  create(root) {
    const C = 2 * Math.PI * 90, T = Timer;
    const arc = sv('circle', { cx: 100, cy: 100, r: 90, class: 'ring-arc', 'stroke-dasharray': C, transform: 'rotate(-90 100 100)' });
    const ring = sv('svg', { viewBox: '0 0 200 200', class: 'ring' }, sv('circle', { cx: 100, cy: 100, r: 90, class: 'ring-bg' }), arc);
    const time = h('button', { class: 'timer-time', type: 'button', title: 'Zeit eingeben' });
    const sub = h('div', { class: 'timer-sub' }), phase = h('div', { class: 'timer-phase' });
    const face = h('div', { class: 'timer-face' }, ring, h('div', { class: 'timer-center' }, phase, time, sub));
    time.onclick = async () => {
      if (T.mode !== 'cd') return;
      const v = await Dialog.prompt('Zeit einstellen', '', { placeholder: 'z. B. 7 oder 2:30', hint: 'Minuten oder Minuten:Sekunden', inputmode: 'numeric' });
      if (!v) return;
      const m = /^\s*(\d+)(?:[:.,](\d{1,2}))?\s*$/.exec(v);
      if (!m) return toast('Bitte Minuten oder mm:ss eingeben.');
      const sec = +m[1] * 60 + (m[2] ? +m[2] : 0);
      if (sec > 0) T.set(sec);
    };
    const presets = h('div', { class: 'chips timer-presets' }, [1, 2, 3, 5, 10, 15, 20, 30, 45].map((m) => h('button', { type: 'button', class: 'chip', onclick: () => T.set(m * 60) }, m + ' min')));
    const saveSt = () => { Store.set('timer.st', { n: T.st.n, work: T.st.work, sw: T.st.sw }); T.draw(); };
    const stCfg = h('div', { class: 'row center wrap timer-st' },
      h('div', { class: 'field' }, h('span', 'Stationen'), stepper(T.st.n, 2, 12, (v) => { T.st.n = v; saveSt(); })),
      h('div', { class: 'field' }, h('span', 'Arbeitszeit'), stepper(Math.round(T.st.work / 30), 1, 60, (v) => { T.st.work = v * 30; if (T.st.phase === 'idle') T.st.rem = 0; saveSt(); }, (v) => T.fmt(v * 30))),
      h('div', { class: 'field' }, h('span', 'Wechselzeit'), stepper(Math.round(T.st.sw / 5), 0, 36, (v) => { T.st.sw = v * 5; saveSt(); }, (v) => (v ? T.fmt(v * 5) : 'keine'))));
    const go = h('button', { type: 'button', class: 'btn primary big', onclick: () => {
      Snd.unlock();
      if (T.mode === 'cd') { if (T.running) T.pause(); else T.start(); }
      else if (T.mode === 'sw') { const s = T.sw; if (s.running) { s.acc += Date.now() - s.t0; s.running = false; } else { s.t0 = Date.now(); s.running = true; } T.draw(); }
      else if (T.st.running) T.stPause(); else T.stStart();
    } });
    const minus = h('button', { type: 'button', class: 'btn', onclick: () => T.add(-60) }, '− 1 min');
    const plus = h('button', { type: 'button', class: 'btn', onclick: () => T.add(60) }, '+ 1 min');
    const skip = h('button', { type: 'button', class: 'btn', onclick: () => T.stNext() }, icon('skip', 20), 'Weiter');
    const reset = h('button', { type: 'button', class: 'btn', onclick: () => { if (T.mode === 'cd') T.reset(); else if (T.mode === 'sw') { T.sw = { running: false, t0: 0, acc: 0 }; T.draw(); } else T.stReset(); } }, icon('reset', 20), 'Zurück');
    const snd = ibtn(T.sound ? 'sound' : 'mute', 'Ton am Ende ein/aus', () => { T.sound = !T.sound; Store.set('timer.sound', T.sound); snd.replaceChildren(icon(T.sound ? 'sound' : 'mute')); if (T.sound) Snd.ding(); });
    const mode = seg([['cd', 'Countdown'], ['sw', 'Stoppuhr'], ['st', 'Stationen']], T.mode, (v) => { T.mode = v; T.draw(); });
    root.append(h('div', { class: 'timer' }, h('div', { class: 'row between' }, mode, snd), face, presets, stCfg, h('div', { class: 'row center timer-ctrl' }, minus, go, skip, reset, plus)));
    T.ui = { arc, time, sub, phase, face, presets, go, minus, plus, skip, stCfg, mode };
    T.draw();
  },
});
setInterval(() => Timer.tick(), 200);
