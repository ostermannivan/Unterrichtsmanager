/* ---------- Audio-Sitzung und Mikrofon ---------- */
/* Die Audio-Sitzung steht auf »playback«, damit Töne am iPad trotz Stummschalter klingen. Damit gibt Safari das Mikrofon
   aber nicht frei. Solange ein Mikrofon läuft, steht die Sitzung deshalb auf »play-and-record«. */
const MicSession = {
  n: 0,
  type() { return this.n ? 'play-and-record' : 'playback'; },
  apply() { try { if (navigator.audioSession && navigator.audioSession.type !== this.type()) navigator.audioSession.type = this.type(); } catch (e) { /* älteres iPadOS */ } },
};
if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async function (c) {
    MicSession.n++; MicSession.apply();
    let s; try { s = await gum(c); } catch (e) { MicSession.n = Math.max(0, MicSession.n - 1); MicSession.apply(); throw e; }
    let live = s.getTracks().length;
    s.getTracks().forEach((t) => { const st = t.stop.bind(t); let done = false; t.stop = () => { st(); if (done) return; done = true; if (--live <= 0) { MicSession.n = Math.max(0, MicSession.n - 1); MicSession.apply(); } }; });
    return s;
  };
}
/* Klare Meldung, warum das Mikrofon nicht läuft */
function micErrorText(e) {
  const n = e && e.name;
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'Das Mikrofon ist für diese Seite gesperrt. Am iPad: Einstellungen › Apps › Safari › Mikrofon › Fragen oder Erlauben. Am Mac in Safari: Einstellungen › Websites › Mikrofon.';
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Es wurde kein Mikrofon gefunden.';
  if (n === 'NotReadableError' || n === 'AbortError') return 'Das Mikrofon wird gerade von einer anderen App benutzt. Bitte die andere App schließen und noch einmal versuchen.';
  return 'Das Mikrofon ließ sich nicht starten' + (n ? ' (' + n + ').' : '.');
}

/* ---------- Ton ---------- */
const Snd = {
  ctx: null,
  unlock() { MicSession.apply(); try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { /* kein Ton */ } return this.ctx; },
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
  /* Ton erst abspielen, wenn das iPad die Audio-Ausgabe aufgeweckt hat */
  play(name) {
    const c = this.unlock();
    if (c && c.state !== 'running' && c.resume) c.resume().then(() => this.playNow(name)).catch(() => this.playNow(name));
    else this.playNow(name);
  },
  playNow(name) {
    const T = (f, s, d, v, ty) => this.tone(f, s, d, v, ty);
    switch (name) {
      case 'gong': [[98, 0.34], [147.5, 0.2], [196.4, 0.16], [262, 0.1], [331, 0.07]].forEach(([f, v]) => T(f, 0, 3.8, v)); this.noise(0, 0.25, 0.12, 'lowpass', 500); break;
      case 'glocke': this.ding(); break;
      case 'ruhe': [784, 659, 523].forEach((f, i) => { T(f, i * 0.55, 1.6, 0.2); T(f * 2, i * 0.55, 0.9, 0.05); }); break;
      case 'richtig': [523, 659, 784, 1047].forEach((f, i) => T(f, i * 0.09, 0.5, 0.2, 'triangle')); break;
      case 'falsch': T(160, 0, 0.5, 0.22, 'sawtooth'); T(113, 0.02, 0.5, 0.22, 'sawtooth'); break;
      case 'applaus': for (let i = 0; i < 170; i++) { const t = Math.random() * 2.8, env = Math.min(1, t / 0.4) * Math.min(1, (3 - t) / 1.2); this.noise(t, 0.03 + Math.random() * 0.04, 0.16 * env + 0.02, 'bandpass', 1200 + Math.random() * 1800, 0.9); } break;
      case 'trommel': { let t = 0; while (t < 1.9) { this.noise(t, 0.06, 0.1 + t * 0.12, 'lowpass', 500 + t * 300); t += 0.07 - t * 0.02; } this.noise(1.95, 1.6, 0.3, 'highpass', 4000); T(70, 1.95, 0.5, 0.4); break; }
      case 'tusch': [0, 0.17, 0.34].forEach((t) => T(392, t, 0.14, 0.14, 'sawtooth')); [523, 659, 784].forEach((f) => T(f, 0.52, 1.2, 0.11, 'sawtooth')); break;
      case 'countdown': [0, 1, 2].forEach((t) => T(880, t, 0.18, 0.25, 'square')); T(1320, 3, 0.8, 0.25, 'square'); break;
    }
  },
};
/* Die erste Berührung weckt die Audio-Ausgabe */
(() => { const first = () => { Snd.unlock(); document.removeEventListener('pointerdown', first, true); }; document.addEventListener('pointerdown', first, true); })();
const SOUNDS = [['gong', 'Gong'], ['glocke', 'Glocke'], ['ruhe', 'Ruhesignal'], ['richtig', 'Richtig'], ['falsch', 'Falsch'], ['applaus', 'Applaus'], ['trommel', 'Trommelwirbel'], ['tusch', 'Tusch'], ['countdown', '3 – 2 – 1']];

const bus = { m: {}, on(ev, fn) { (this.m[ev] = this.m[ev] || []).push(fn); }, emit(ev, d) { (this.m[ev] || []).forEach((f) => { try { f(d); } catch (e) { console.error(e); } }); } };
function shuffled(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
