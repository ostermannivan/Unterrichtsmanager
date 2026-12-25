/* ---------- Audio-Sitzung und Mikrofon ---------- */
/* Solange die Sitzung auf »playback« steht, verweigert Safari das Mikrofon (InvalidStateError). Sie steht deshalb nur während eines
   Tons auf »playback« (damit er trotz Stummschalter klingt) und sonst auf »auto«: dann gibt es für das Mikrofon keine Sperre */
const MicSession = {
  n: 0, busy: 0, timer: 0, retries: 0,
  /* Immer schreiben, nicht vergleichen: der gelesene Wert kann vom wirklichen Zustand der Ton-Ausgabe abweichen */
  set(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) { /* älteres iPadOS */ } },
  loud() {
    if (this.n || this.busy) return;
    clearTimeout(this.timer); this.set('playback');
    this.timer = setTimeout(() => { if (!this.n && !this.busy) this.set('auto'); }, 12000);
  },
  free() { clearTimeout(this.timer); this.set('auto'); },
};
if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /* Der erste Versuch läuft sofort, die weiteren erst, nachdem die Ton-Ausgabe geschlossen ist und das iPad umschalten konnte */
  const open = async (c) => {
    const steps = [['auto', 0], ['play-and-record', 0], ['auto', 300], ['play-and-record', 700], ['auto', 1200]];
    for (let i = 0; ; i++) {
      const [type, ms] = steps[i]; MicSession.retries = i;
      if (ms) { await Snd.close(); MicSession.set('auto'); await wait(ms); }
      clearTimeout(MicSession.timer); MicSession.set(type);
      try { return await gum(c); } catch (e) { if (!e || e.name !== 'InvalidStateError' || i === steps.length - 1) throw e; }
    }
  };
  navigator.mediaDevices.getUserMedia = async function (c) {
    MicSession.busy++;
    let s; try { s = await open(c); } catch (e) { if (!MicSession.n) MicSession.free(); throw e; } finally { MicSession.busy--; }
    MicSession.n++;
    let live = s.getTracks().length;
    s.getTracks().forEach((t) => {
      const st = t.stop.bind(t); let done = false;
      const end = () => { if (done) return; done = true; if (--live > 0) return; MicSession.n = Math.max(0, MicSession.n - 1); if (!MicSession.n && !MicSession.busy) MicSession.free(); if (IS_IOS) Snd.stale = true; };
      t.stop = () => { st(); end(); }; t.addEventListener('ended', end);
    });
    return s;
  };
}
/* Klare Meldung, warum das Mikrofon nicht läuft */
function micErrorText(e) {
  const n = e && e.name;
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'Das Mikrofon ist für diese Seite gesperrt. Am iPad: Einstellungen › Apps › Safari › Mikrofon › Fragen oder Erlauben. Am Mac in Safari: Einstellungen › Websites › Mikrofon.';
  if (n === 'InvalidStateError') return 'Das iPad gibt das Mikrofon nicht frei. (' + [e.message, navigator.audioSession ? navigator.audioSession.type : 'ohne Sitzung', Snd.ctx ? Snd.ctx.state : 'kein Ton', MicSession.retries + 1 + '. Versuch'].filter(Boolean).join(' · ') + ')';
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Es wurde kein Mikrofon gefunden.';
  if (n === 'NotReadableError' || n === 'AbortError') return 'Das Mikrofon wird gerade von einer anderen App benutzt. Bitte die andere App schließen und noch einmal versuchen.';
  return 'Das Mikrofon ließ sich nicht starten' + (n ? ' (' + n + ').' : '.');
}

/* ---------- Ton ---------- */
/* Klänge als fertig berechnete Puffer: realistischer als einzelne Oszillatoren. Jede Funktion liefert [links, rechts] */
const SND_PEAK = [['glocke', 0.7], ['klangschale', 0.62], ['falsch', 0.6], ['applaus', 0.9], ['trommel', 0.8]];
const SND_GEN = {
  _mk(sr, sec) { const n = Math.ceil(sr * sec); return [new Float32Array(n), new Float32Array(n)]; },
  /* Zustandsvariablen-Filter (Bandpass), für Klatscher und Trommelsaiten */
  _svf(freq, q, sr) { const d = 1 / q, f = Math.min(2 * Math.sin(Math.PI * Math.min(freq, sr / 6) / sr), (2 - d) * 0.85); let lo = 0, bp = 0; return (x) => { const hi = x - lo - d * bp; bp += f * hi; lo += f * bp; return bp; }; },
  /* Echte Glocke: Teiltöne einer Kirchen-/Handglocke mit Schwebung und Anschlag */
  glocke(sr) {
    const [L, R] = this._mk(sr, 5), f0 = 587;
    const P = [[0.501, 0.30, 4.5], [1, 0.55, 3.6], [1.183, 0.42, 2.9], [1.506, 0.22, 2.3], [2, 0.60, 2.7], [2.514, 0.18, 1.5], [2.662, 0.20, 1.3], [3.011, 0.16, 1.1], [4.166, 0.10, 0.7], [5.433, 0.06, 0.45]];
    for (const [r, a0, T] of P) for (const [dt, pan, g] of [[-0.45, 0.35, 1], [0.45, -0.35, 0.45]]) {
      const a = a0 * g * 1.38;
      const w = 2 * Math.PI * (f0 * r + dt) / sr, ph = Math.random() * 6.28;
      for (let i = 0; i < L.length; i++) { const t = i / sr, v = a * 0.5 * Math.exp(-t / T) * Math.sin(w * i + ph) * Math.min(1, t / 0.0015); L[i] += v * (1 - pan * 0.5); R[i] += v * (1 + pan * 0.5); }
    }
    const hp = this._svf(4200, 0.9, sr); for (let i = 0; i < sr * 0.02; i++) { const v = hp(Math.random() * 2 - 1) * 0.5 * Math.exp(-i / sr / 0.004); L[i] += v; R[i] += v; }
    return [L, R];
  },
  /* Klangschale: wenige tiefe Teiltöne, jeder doppelt mit leichter Schwebung, sehr langer Nachklang, weicher Schlägel */
  klangschale(sr) {
    const [L, R] = this._mk(sr, 9), f0 = 247;
    const P = [[1, 1.0, 8.5, 1.1], [2.72, 0.42, 5.5, 2.3], [5.17, 0.16, 3.4, 3.1], [8.2, 0.06, 2.0, 4.0]];
    for (const [r, a0, T, beat] of P) for (const [dt, pan, g] of [[-beat / 2, 0.3, 1], [beat / 2, -0.3, 0.4]]) {
      const a = a0 * g * 1.43;
      const w = 2 * Math.PI * (f0 * r + dt) / sr, ph = Math.random() * 6.28;
      for (let i = 0; i < L.length; i++) { const t = i / sr, v = a * 0.42 * Math.exp(-t / T) * Math.sin(w * i + ph) * (1 - Math.exp(-t / 0.012)); L[i] += v * (1 - pan * 0.4); R[i] += v * (1 + pan * 0.4); }
    }
    const lp = this._svf(600, 0.7, sr); for (let i = 0; i < sr * 0.05; i++) { const v = lp(Math.random() * 2 - 1) * 0.25 * Math.exp(-i / sr / 0.01); L[i] += v; R[i] += v; }
    return [L, R];
  },
  /* Falsch wie in der Spielshow: zweimal schnarrender Summer »äh-äääh« */
  falsch(sr) {
    const [L, R] = this._mk(sr, 1.2), segs = [[0, 0.26], [0.34, 0.95]], F = [[110, 0.5], [116.5, 0.45], [165, 0.25]];
    const lp = this._svf(1500, 0.6, sr);
    for (let i = 0; i < L.length; i++) {
      const t = i / sr; let env = 0;
      for (const [a, b] of segs) if (t >= a && t < b) env = Math.min(1, (t - a) / 0.008, (b - t) / 0.03);
      if (!env) { lp(0); continue; }
      let x = 0; for (const [f, g] of F) { const p = (t * f) % 1; x += g * (p < 0.5 ? 1 : -1) * 0.6 + g * (2 * p - 1) * 0.4; }
      x = Math.tanh(x * 1.6) * 0.32 * env; const y = lp(x) * 1.7 + x * 0.25; L[i] += y; R[i] += y;
    }
    return [L, R];
  },
  /* Applaus: viele einzelne Klatscher mit eigenem Takt, eigener Klangfarbe und Platz im Raum */
  applaus(sr) {
    const [L, R] = this._mk(sr, 4.2), N = 34;
    for (let k = 0; k < N; k++) {
      const rate = 3.6 + Math.random() * 1.8, f = 900 + Math.random() * 1500, q = 1.1 + Math.random() * 1.2, pan = Math.random() * 1.6 - 0.8, vol = 0.35 + Math.random() * 0.65;
      let t = Math.random() * 0.35; const stop = 2.4 + Math.random() * 1.1;
      const bp = this._svf(f, q, sr);
      while (t < stop) {
        const s0 = Math.floor(t * sr), len = Math.floor(sr * 0.06), dec = 0.006 + Math.random() * 0.007, a = vol * (0.7 + Math.random() * 0.3) * Math.min(1, t / 0.3) * Math.min(1, (stop + 0.2 - t) / 0.9);
        for (let i = 0; i < len && s0 + i < L.length; i++) { const v = bp((Math.random() * 2 - 1) * Math.exp(-i / sr / dec)) * a * 0.55; L[s0 + i] += v * (1 - pan) * 0.6; R[s0 + i] += v * (1 + pan) * 0.6; }
        t += (1 / rate) * (0.85 + Math.random() * 0.3);
      }
    }
    return [L, R];
  },
  /* Trommelwirbel auf der kleinen Trommel, wird lauter, am Ende Schlag mit Becken und großer Trommel */
  trommel(sr) {
    const [L, R] = this._mk(sr, 4.6), roll = 2.3;
    const hit = (t0, a, crash) => {
      const s0 = Math.floor(t0 * sr), wires = this._svf(4200, 0.7, sr), body = this._svf(1800, 0.8, sr);
      for (let i = 0; i < sr * 0.22 && s0 + i < L.length; i++) {
        const t = i / sr, n = Math.random() * 2 - 1;
        const v = a * (0.55 * Math.sin(2 * Math.PI * (185 + 60 * Math.exp(-t / 0.01)) * t) * Math.exp(-t / 0.045) + 0.5 * wires(n) * Math.exp(-t / 0.09) + 0.25 * body(n) * Math.exp(-t / 0.02));
        L[s0 + i] += v; R[s0 + i] += v * 0.92;
      }
      if (!crash) return;
      const hp = this._svf(6500, 1.0, sr), mid = this._svf(3400, 1.4, sr), fr = [205.3, 304.4, 369.6, 522.7, 540, 800];
      for (let i = 0; i < sr * 2.2 && s0 + i < L.length; i++) {
        const t = i / sr; let m = 0; for (const f of fr) m += ((t * f * 1.7) % 1 < 0.5 ? 1 : -1);
        const n = Math.random() * 2 - 1, env = Math.exp(-t / 0.75) * Math.min(1, t / 0.002);
        const v = (hp(n * 0.7 + m * 0.08) * 0.9 + mid(n) * 0.25) * env * 0.55, kick = Math.sin(2 * Math.PI * (48 + 40 * Math.exp(-t / 0.03)) * t) * Math.exp(-t / 0.28) * 0.7;
        L[s0 + i] += v * 1.05 + kick; R[s0 + i] += v * 0.95 + kick;
      }
    };
    let t = 0, k = 0;
    while (t < roll) { const p = t / roll; hit(t, 0.08 + 0.32 * p * p, false); t += 1 / (24 + 6 * p) * (k % 2 ? 0.92 : 1.08) + (Math.random() - 0.5) * 0.004; k++; }
    hit(roll + 0.05, 0.85, true);
    return [L, R];
  },
};
const Snd = {
  ctx: null,
  stale: false,
  /* Ton-Ausgabe bereitstellen. Auf dem iPad bleibt sie nach dem Hintergrund oder nach dem Mikrofon manchmal stumm, obwohl sie sich
     als laufend meldet; dann bei der nächsten Berührung eine neue anlegen (nur dann erlaubt Safari das) */
  unlock() { MicSession.loud(); return this.wake(); },
  /* Nur aufwecken: Berührungen lassen die Sitzung unverändert */
  wake() {
    const ua = navigator.userActivation, touch = !ua || ua.isActive;
    try {
      if (this.ctx && (this.ctx.state === 'closed' || (this.stale && touch && !MicSession.n && !MicSession.busy))) this.renew();
      if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.stale = false; }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    } catch (e) { /* kein Ton */ }
    return this.ctx;
  },
  renew() { this.stale = false; this.close(); },
  /* Ausgabe schließen; der nächste Ton oder die nächste Berührung legt eine neue an */
  async close() {
    const old = this.ctx; this.ctx = null; this.verb = null; this.verbIn = null;
    try { if (old && old.state !== 'closed') await old.close(); } catch (e) { /* schon zu */ }
  },
  tone(freq, start, dur, vol = 0.25, type = 'sine') {
    const c = this.ctx; if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    const t = c.currentTime + start;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  },
  gong() { this.unlock(); [660, 880, 660, 880, 660, 880].forEach((f, i) => this.tone(f, i * 0.32, 0.3, 0.3)); },
  ding() { this.unlock(); this.tone(523, 0, 0.9, 0.22); this.tone(784, 0.02, 0.9, 0.12); },
  tick() { this.unlock(); this.tone(900, 0, 0.05, 0.08, 'square'); },
  nbuf: null,
  noise(start, dur, vol, ftype, freq, q = 0.8) {
    const c = this.ctx; if (!c) return;
    if (!this.nbuf) { this.nbuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + start;
    src.buffer = this.nbuf; src.loop = true; f.type = ftype; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur / 3)); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(c.destination); src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  },
  /* Berechneten Klang abspielen: auf feste Lautstärke gebracht, mit etwas Raumhall */
  verb: null,
  bufs: {},
  /* Klänge vorab berechnen, damit sie ohne Verzögerung starten; nach dem Abspielen eine neue Variante vorbereiten */
  prep(name, peak) {
    const c = this.ctx; if (!c || !SND_GEN[name]) return null;
    const [L, R] = SND_GEN[name](c.sampleRate); let pk = 0; for (let i = 0; i < L.length; i++) { const a = Math.abs(L[i]), b = Math.abs(R[i]); if (a > pk) pk = a; if (b > pk) pk = b; }
    const k = pk ? peak / pk : 1, buf = c.createBuffer(2, L.length, c.sampleRate);
    for (let i = 0; i < L.length; i++) { L[i] *= k; R[i] *= k; }
    buf.copyToChannel(L, 0); buf.copyToChannel(R, 1);
    return (this.bufs[name] = buf);
  },
  warm() { if (this.warmed || !this.ctx) return; this.warmed = true; let i = 0; for (const [n, pk] of SND_PEAK) setTimeout(() => { if (!this.bufs[n]) this.prep(n, pk); }, 800 + 300 * i++); },
  playGen(name, wet) {
    const c = this.ctx; if (!c || !SND_GEN[name]) return;
    const pk = (SND_PEAK.find((x) => x[0] === name) || [0, 0.7])[1], buf = this.bufs[name] || this.prep(name, pk);
    delete this.bufs[name]; setTimeout(() => this.prep(name, pk), 1500);
    if (!this.verb) {
      const n = Math.floor(c.sampleRate * 1.6), ir = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { lp += (0.3 + 0.5 * Math.exp(-i / c.sampleRate / 0.15)) * ((Math.random() * 2 - 1) - lp); d[i] = lp * 1.6 * Math.exp(-i / c.sampleRate / 0.32); } }
      this.verb = c.createConvolver(); this.verb.buffer = ir; this.verbIn = c.createGain(); this.verbIn.connect(this.verb).connect(c.destination);
    }
    const src = c.createBufferSource(), dry = c.createGain(), w = c.createGain(); src.buffer = buf; dry.gain.value = 1; w.gain.value = wet;
    src.connect(dry).connect(c.destination); src.connect(w).connect(this.verbIn); src.start(c.currentTime + 0.02);
  },
  /* Ton erst abspielen, wenn das iPad die Audio-Ausgabe aufgeweckt hat. Bleibt sie stumm, dieselbe Datei als Audio-Element */
  async play(name) {
    const c = this.unlock(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    if (c && c.state !== 'running') await Promise.race([c.resume().catch(() => {}), wait(350)]);
    if (c && c.state === 'running' && c === this.ctx) {
      const t = c.currentTime; this.playNow(name); await wait(250);
      if (c.currentTime > t) return;
    }
    this.stale = true; await this.playFile(name);
  },
  files: {},
  async playFile(name) {
    try {
      if (!this.files[name]) this.files[name] = URL.createObjectURL(await this.render(name));
      const a = new Audio(this.files[name]); await a.play();
    } catch (e) { toast('Der Ton ließ sich nicht abspielen. Bitte noch einmal antippen.'); }
  },
  /* Klang ohne Ausgabe berechnen und als WAV verpacken */
  async render(name) {
    const sr = 44100, sec = { klangschale: 9, ruhe: 9, glocke: 6 }[name] || 5, oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, sr * sec, sr);
    const o = Object.create(this); Object.assign(o, { ctx: oc, verb: null, verbIn: null, nbuf: null, bufs: {}, prep: (n, p) => Snd.prep.call({ ctx: oc, bufs: {} }, n, p) }); o.playNow(name);
    const d = (await oc.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + d.length * 2)), w = (p, t) => { for (let i = 0; i < t.length; i++) v.setUint8(p + i, t.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, d.length * 2, true);
    for (let i = 0; i < d.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
    return new Blob([v], { type: 'audio/wav' });
  },
  playNow(name) {
    const T = (f, s, d, v, ty) => this.tone(f, s, d, v, ty);
    switch (name) {
      case 'gong': [[98, 0.34], [147.5, 0.2], [196.4, 0.16], [262, 0.1], [331, 0.07]].forEach(([f, v]) => T(f, 0, 3.8, v)); this.noise(0, 0.25, 0.12, 'lowpass', 500); break;
      case 'glocke': this.playGen('glocke', 0.22); break;
      case 'ruhe': this.playGen('klangschale', 0.18); break;
      case 'richtig': [523, 659, 784, 1047].forEach((f, i) => T(f, i * 0.09, 0.5, 0.2, 'triangle')); break;
      case 'falsch': this.playGen('falsch', 0.08); break;
      case 'applaus': this.playGen('applaus', 0.3); break;
      case 'trommel': this.playGen('trommel', 0.18); break;
      case 'tusch': [0, 0.17, 0.34].forEach((t) => T(392, t, 0.14, 0.14, 'sawtooth')); [523, 659, 784].forEach((f) => T(f, 0.52, 1.2, 0.11, 'sawtooth')); break;
      case 'countdown': [0, 1, 2].forEach((t) => T(880, t, 0.18, 0.25, 'square')); T(1320, 3, 0.8, 0.25, 'square'); break;
    }
  },
};
/* Berührungen wecken die Audio-Ausgabe: die erste und jede, solange sie nicht läuft. Nach dem Hintergrund neu anlegen */
['pointerdown', 'touchend', 'click'].forEach((ev) => document.addEventListener(ev, () => { if (!Snd.ctx || Snd.stale || Snd.ctx.state !== 'running') Snd.wake(); Snd.warm(); }, true));
document.addEventListener('visibilitychange', () => { if (document.hidden && IS_IOS) Snd.stale = true; });
const SOUNDS = [['gong', 'Gong'], ['glocke', 'Glocke'], ['ruhe', 'Klangschale'], ['richtig', 'Richtig'], ['falsch', 'Falsch'], ['applaus', 'Applaus'], ['trommel', 'Trommelwirbel'], ['tusch', 'Tusch'], ['countdown', '3 – 2 – 1']];

const bus = { m: {}, on(ev, fn) { (this.m[ev] = this.m[ev] || []).push(fn); }, emit(ev, d) { (this.m[ev] || []).forEach((f) => { try { f(d); } catch (e) { console.error(e); } }); } };
function shuffled(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
