/* ===== automatische Sicherung, Zufall mit Klang und Bühne ===== */

/* ---------- Zufall: Klänge (eigener Schalter, Standard an) ---------- */
const ZS = {
  get on() { return Store.get('zufall.sound', true); },
  set on(v) { Store.set('zufall.sound', !!v); },
  ok() { if (!this.on) return false; return !!Snd.unlock(); },
  /* Holzklötzchen: wird zum Ende hin tiefer und lauter */
  hop(k, n) { if (!this.ok()) return; const p = k / Math.max(1, n); Snd.tone(1250 - p * 420, 0, 0.045, 0.07 + p * 0.05, 'triangle'); Snd.noise(0, 0.03, 0.05, 'bandpass', 2600, 2); },
  /* Stift am Glücksrad */
  /* Kurzer Anschlag ohne Einblenden: klingt wie Holz statt wie ein Piepen */
  knock(freq, vol, dur, t = 0) {
    const c = Snd.ctx; if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), s = c.currentTime + t;
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.25, s); o.frequency.exponentialRampToValueAtTime(freq, s + 0.012);
    f.type = 'lowpass'; f.frequency.value = 2400;
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0005, s + dur);
    o.connect(f).connect(g).connect(c.destination); o.start(s); o.stop(s + dur + 0.02);
  },
  /* Stift am Glücksrad: weiches »tock«, höchstens alle 45 ms, wird beim Ausrollen etwas tiefer */
  peg(speed) {
    if (!this.ok()) return;
    const now = performance.now(); if (now - (this._pegT || 0) < 45) return; this._pegT = now;
    const v = 0.05 + 0.05 * (1 - speed);
    this.knock(560 + speed * 160, v, 0.05);
    Snd.noise(0, 0.012, v * 0.35, 'lowpass', 1800, 0.7);
  },
  /* Würfel im Becher */
  rattle(dur, n = 1) {
    if (!this.ok()) return; let t = 0; const step = 0.055 / Math.min(2, 0.7 + n * 0.25);
    while (t < dur) { Snd.noise(t, 0.03, 0.07 + Math.random() * 0.06, 'bandpass', 1500 + Math.random() * 2200, 2.5); t += step * (0.6 + Math.random() * 0.8); }
  },
  clack(n = 1) { if (!this.ok()) return; for (let i = 0; i < Math.min(n, 4); i++) { Snd.noise(i * 0.06, 0.07, 0.22, 'bandpass', 900 + i * 150, 1.4); Snd.tone(180 + i * 20, i * 0.06, 0.08, 0.12, 'triangle'); } },
  /* Karten fliegen los */
  whoosh() { if (!this.ok()) return; const c = Snd.ctx; if (!c) return; Snd.noise(0, 0.5, 0.12, 'bandpass', 700, 0.7); Snd.noise(0.12, 0.45, 0.08, 'bandpass', 1600, 0.9); },
  pop(k) { if (!this.ok() || k % 2) return; Snd.tone(620 + (k % 8) * 55, 0, 0.07, 0.06, 'sine'); },
  /* Ergebnis: kleine Fanfare mit Glitzer */
  win() {
    if (!this.ok()) return;
    [[523, 0], [659, 0.08], [784, 0.16]].forEach(([f, t]) => { Snd.tone(f, t, 0.22, 0.13, 'triangle'); });
    [1047, 1319, 1568].forEach((f) => Snd.tone(f, 0.26, 1.1, 0.07, 'triangle'));
    Snd.tone(523, 0.26, 1.2, 0.12, 'sine');
    for (let i = 0; i < 7; i++) Snd.tone(2093 + Math.random() * 1500, 0.32 + i * 0.07, 0.25, 0.025, 'sine');
  },
};
function zufSoundBtn() {
  const b = h('button', { type: 'button', class: 'ibtn zuf-snd', title: 'Klänge ein oder aus', 'aria-label': 'Klänge ein oder aus' });
  const set = () => { b.replaceChildren(icon(ZS.on ? 'sound' : 'mute', 20)); b.setAttribute('aria-pressed', String(ZS.on)); b.classList.toggle('off', !ZS.on); };
  b.onclick = () => { ZS.on = !ZS.on; set(); if (ZS.on) ZS.pop(0); };
  set(); return b;
}

/* Konfetti über einem Element, ohne Bibliothek */
function zufConfetti(el, amount = 1) {
  if (!el || !el.isConnected || reduceMotion()) return;
  const r = el.getBoundingClientRect(); if (!r.width) return;
  const layer = h('div', { class: 'zc-layer' }); document.body.append(layer);
  const cols = ['#1F6FD0', '#E8890C', '#2E9E5B', '#D8433B', '#8B4FC6', '#F2C200', '#0E8C96', '#C2417B'];
  const N = Math.round(46 * amount), cx = r.left + r.width / 2, cy = r.top + Math.min(r.height / 2, 60);
  for (let i = 0; i < N; i++) {
    const w = 6 + Math.random() * 6, p = h('i', { style: `left:${cx}px;top:${cy}px;width:${w}px;height:${w * (0.4 + Math.random() * 0.5)}px;background:${cols[i % cols.length]}` });
    layer.append(p);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3, v = 140 + Math.random() * 260, dx = Math.cos(a) * v, dy = Math.sin(a) * v, rot = (Math.random() - 0.5) * 900;
    p.animate([{ transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx * 0.7}px),calc(-50% + ${dy * 0.7}px)) rotate(${rot * 0.6}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy + 260}px)) rotate(${rot}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
  }
  setTimeout(() => layer.remove(), 2100);
}

/* ---------- Automatische Sicherung: täglich ab 15 Uhr, die letzten 14 bleiben ---------- */
const AutoBk = {
  KEEP: 14,
  get on() { return Store.get('abk.on', true); },
  get hour() { return Store.get('abk.hour', 15); },
  get file() { return Store.get('abk.file', false); },
  running: false,
  async list() { return (await DB.all('autobk')).sort((a, b) => b.at - a.at); },
  due(now = new Date()) { return this.on && now.getHours() >= this.hour && Store.get('abk.day', '') !== isoToday(); },
  async run(manual) {
    if (this.running) return null; this.running = true;
    try {
      /* Diese Kopie liegt im selben Browser: die Erinnerung an eine Sicherungsdatei bleibt bestehen */
      const b = await makeBackup();
      b.auto = true;
      const json = JSON.stringify(b), day = isoToday();
      await DB.put('autobk', { id: day, at: Date.now(), size: json.length, data: json });
      Store.set('abk.day', day);
      const all = await this.list();
      for (const x of all.slice(this.KEEP)) await DB.del('autobk', x.id);
      if (!manual && this.file && !IS_IOS) { try { await saveBlob(new Blob([json], { type: 'application/json' }), 'Unterrichtsmanager-Sicherung-' + day + '.json'); Store.set('bk.last', Date.now()); } catch (e) { /* Download nicht möglich */ } }
      bus.emit('autobk');
      return b;
    } catch (e) { console.error(e); return null; } finally { this.running = false; }
  },
  check() { if (this.due()) this.run(false); },
};
setInterval(() => AutoBk.check(), 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) AutoBk.check(); });
setTimeout(() => AutoBk.check(), 8000);

/* ---------- Tägliche Sicherung für iCloud Drive: ein Tipp, nur in der Mappe sichtbar ---------- */
const ICloudTip = {
  get on() { return Store.get('icl.on', true); },
  el: null, file: null, fileAt: 0,
  name(day) { return 'Unterrichtsmanager-Sicherung-' + day + '.json'; },
  due(now = new Date()) {
    const day = isoToday();
    return this.on && now.getHours() >= AutoBk.hour && Store.get('icl.day', '') !== day && Store.get('icl.skip', '') !== day && S.classes.some((c) => c.students.length);
  },
  /* Die Datei wird vorher gebaut, damit das Teilen direkt beim Tippen startet (Safari verlangt das);
     solange der Hinweis steht, wird sie alle fünf Minuten erneuert */
  async prepare() {
    const day = isoToday(), json = JSON.stringify(await makeBackup());
    this.file = new File([json], this.name(day), { type: 'application/json' });
    this.fileDay = day; this.fileAt = Date.now();
  },
  async check() {
    if (!this.due()) return this.hide();
    if (this.busy || (this.el && Date.now() - this.fileAt < 300000)) return;
    this.busy = true;
    try { await this.prepare(); } catch (e) { console.error(e); return; } finally { this.busy = false; }
    if (this.due() && !this.el) this.show();
  },
  done() { Store.set('icl.day', isoToday()); Store.set('bk.last', Date.now()); this.hide(); toast('Sicherung abgelegt'); },
  store() {
    const f = this.file;
    if (!f || this.fileDay !== isoToday()) { this.hide(); return this.check(); }
    if (IS_IOS && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f] }).then(() => this.done(), (e) => { if (!e || e.name !== 'AbortError') toast('Die Sicherung konnte nicht abgelegt werden.'); });
      return;
    }
    saveBlob(f, f.name).then(() => this.done());
  },
  show() {
    const lbl = IS_IOS ? 'Sicherung in iCloud ablegen' : 'Sicherung als Datei speichern';
    this.el = h('div', { class: 'icl-tip', role: 'status' },
      h('button', { type: 'button', class: 'icl-go', onclick: () => this.store() }, icon('cloudup', 20), h('span', lbl)),
      h('button', { type: 'button', class: 'icl-x', title: 'Heute nicht', 'aria-label': 'Heute nicht', onclick: () => { Store.set('icl.skip', isoToday()); this.hide(); } }, icon('x', 16)));
    document.body.append(this.el); document.body.classList.add('icl-show');
  },
  hide() {
    if (!this.el) return;
    const el = this.el; this.el = null; document.body.classList.remove('icl-show');
    if (el.animate && !KM_REDUCE()) el.animate([{ opacity: 1, transform: 'translateX(-50%)' }, { opacity: 0, transform: 'translate(-50%,12px)' }], { duration: 180 }).finished.then(() => el.remove(), () => el.remove());
    else el.remove();
  },
};
setInterval(() => ICloudTip.check(), 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) ICloudTip.check(); });
setTimeout(() => ICloudTip.check(), 9000);

function abkSize(n) { return n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
function autoBkCard() {
  const list = h('div', { class: 'abk-list' });
  const hourSel = h('select', { class: 'inp small', id: 'abkHour', 'aria-label': 'Uhrzeit', onchange: () => { Store.set('abk.hour', +hourSel.value); Store.set('abk.day', ''); AutoBk.check(); } },
    [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((x) => h('option', { value: x }, x + ':00 Uhr')));
  hourSel.value = String(AutoBk.hour);
  const draw = async () => {
    const L = await AutoBk.list();
    if (!L.length) return list.replaceChildren(h('p', { class: 'mp-dim abk-none' }, 'Noch keine.'));
    list.replaceChildren(...L.map((x) => {
      const d = new Date(x.at);
      return h('div', { class: 'abk-row' },
        h('span', { class: 'abk-ic' }, icon('archiv', 20)),
        h('span', { class: 'abk-t' }, h('b', fmtLong(x.id)), h('small', d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr · ' + abkSize(x.size || 0))),
        h('button', { type: 'button', class: 'btn small', onclick: async () => {
          let b; try { b = JSON.parse(x.data); } catch (e) { return Dialog.alert('Diese Sicherung ist beschädigt.', 'Laden nicht möglich'); }
          if (!(await bkConfirm(b))) return; await applyBackup(b); toast('Sicherung vom ' + fmtLong(x.id) + ' geladen');
        } }, icon('reset', 17), 'Wiederherstellen'),
        ibtn('download', 'Als Datei speichern', async () => { await saveBlob(new Blob([x.data], { type: 'application/json' }), 'Unterrichtsmanager-Sicherung-' + x.id + '.json'); Store.set('bk.last', Date.now()); }));
    }));
  };
  const card = h('section', { class: 'card abk-card' },
    h('div', { class: 'row between wrap' }, h('h2', 'Automatische Sicherung'),
      h('button', { type: 'button', class: 'btn small', onclick: async () => { const b = await AutoBk.run(true); toast(b ? 'Gesichert' : 'Die Sicherung konnte nicht erstellt werden.'); } }, icon('cloudup', 17), 'Jetzt sichern')),
    h('div', { class: 'abk-set' },
      toggle('Täglich sichern', AutoBk.on, (v) => { Store.set('abk.on', v); AutoBk.check(); }, 'abkOn'),
      h('label', { class: 'field inline' }, h('span', 'ab'), hourSel),
      IS_IOS ? null : toggle('Zusätzlich als Datei speichern', AutoBk.file, (v) => Store.set('abk.file', v), 'abkFile'),
      toggle(IS_IOS ? 'Täglich an iCloud erinnern' : 'Täglich an die Datei erinnern', ICloudTip.on, (v) => { Store.set('icl.on', v); ICloudTip.check(); }, 'iclOn')),
    list,
    h('p', { class: 'hint' }, 'Die letzten ' + AutoBk.KEEP + ' Tage bleiben auf diesem Gerät. Gegen Verlust des Geräts hilft nur die Sicherungsdatei.'));
  bus.on('autobk', () => { if (card.isConnected) draw(); });
  draw(); return card;
}
BACKUP_KEYS.push('zufall.sound');

/* ---------- Übersicht: »Mein Tag« mit allen Stunden und Themen; nach Schulschluss der nächste Schultag ---------- */
function tgSlots(iso) {
  const wd = (wkDate(iso).getDay() + 6) % 7; if (wd > 4 || wkFrei(iso)) return [];
  const out = [];
  S.plan.periods.forEach((p, i) => {
    if (lpIsCont(iso, i)) return;
    const s = lpSlot(iso, i); if (!(s.f || s.k || lpHasContent(s.e))) return;
    const dbl = lpIsDbl(s), end = dbl ? S.plan.periods[i + 1].end : p.end;
    out.push(Object.assign(s, { a: p.start, b: end, lab: dbl ? p.label + './' + S.plan.periods[i + 1].label + '.' : p.label + '.' }));
  });
  return out;
}
function tgPick(now = new Date()) {
  const today = isoToday(), mins = now.getHours() * 60 + now.getMinutes(), L = tgSlots(today);
  if (L.length && mins < hm(L[L.length - 1].b)) return { iso: today, L, rel: 0 };
  for (let d = 1; d <= 30; d++) { const iso = wkAdd(today, d), L2 = tgSlots(iso); if (L2.length) return { iso, L: L2, rel: d }; }
  return { iso: today, L: [], rel: 0 };
}
function kmTagWidget() {
  const now = new Date(), mins = now.getHours() * 60 + now.getMinutes(), { iso, L, rel } = tgPick(now);
  const dl = wkDate(iso).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const title = rel === 0 ? 'Heute, ' + dl : rel === 1 ? 'Morgen, ' + dl : dl;
  const rows = L.map((s) => {
    const a = hm(s.a), b = hm(s.b), isNow = rel === 0 && mins >= a && mins < b, past = rel === 0 && mins >= b, aus = !!(s.e && s.e.x);
    const t = s.e && s.e.t ? s.e.t.trim() : '';
    return h('button', { type: 'button', class: 'tg-row' + (isNow ? ' now' : '') + (past ? ' past' : '') + (aus ? ' aus' : ''), style: `--fc:${fachColor(s.f) || '#C7C7CC'}`, onclick: () => lpEdit(s, () => Mappe.drawMain()) },
      h('span', { class: 'tg-time' }, h('b', s.a), h('small', s.b)),
      h('span', { class: 'tg-bar' }),
      h('span', { class: 'tg-txt' }, h('b', h('span', (s.f || 'Unterricht') + (s.k ? ' | ' + s.k : '')), h('small', s.lab + ' Stunde')),
        aus ? h('span', { class: 'tg-top' }, h('em', 'Entfall'), t ? ' ' + t : '') : t ? h('span', { class: 'tg-top' }, t) : h('span', { class: 'tg-top tg-none' }, 'Noch kein Thema')),
      isNow ? h('span', { class: 'tg-now' }, 'jetzt') : null);
  });
  const box = kmGroup(title, rows, { empty: 'Kein Unterricht im Stundenplan', right: h('button', { type: 'button', class: 'km-link', onclick: () => Mappe.open('heute') }, 'Woche') });
  box.classList.add('tg-box');
  const key = iso + '|' + Math.floor(mins);
  const onTick = (n) => { if (!box.isConnected) { tgTickers.delete(onTick); return; } if (n.getSeconds() === 0) { const nb = kmTagWidget(); if (nb.dataset.k !== key) box.replaceWith(nb); } };
  box.dataset.k = key; tgTickers.add(onTick); return box;
}
const tgTickers = new Set();
bus.on('tick', (n) => tgTickers.forEach((f) => { f(n); }));
bus.on('lp', () => document.querySelectorAll('.tg-box').forEach((b) => { if (!document.querySelector('.lp-sheet')) b.replaceWith(kmTagWidget()); }));
(() => {
  if (!MP_WIDGETS.some((w) => w[0] === 'tag')) MP_WIDGETS.splice(MP_WIDGETS.findIndex((w) => w[0] === 'sicherung') + 1, 0, ['tag', 'Mein Tag (alle Stunden mit Thema)']);
  if (!MP_WDEF.includes('tag')) MP_WDEF.splice(MP_WDEF.indexOf('sicherung') + 1, 0, 'tag');
  if (!Store.get('ov.v52', false)) {
    const st = Store.get('mp.widgets', null);
    if (Array.isArray(st) && !st.some((x) => x.id === 'tag')) { const i = st.findIndex((x) => x.id === 'sicherung'); st.splice(i + 1, 0, { id: 'tag', on: true }); Store.set('mp.widgets', st); }
    Store.set('ov.v52', true);
  }
})();
