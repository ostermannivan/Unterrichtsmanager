/* ===================== Während der Stunde: Mappe verdeckt, Bildschirm wach, »Alle da«, mündliche Note ===================== */

/* Steht jetzt Unterricht im Stundenplan? Freie Tage und ausgefallene Stunden zählen nicht. */
function stdLaeuft() { const li = lessonInfo(); return !!(li.cur && li.cur.cell && (li.cur.cell.fach || li.cur.cell.klasse)); }

/* Die Mappe öffnet sich während einer Stunde verdeckt, damit am Beamer nichts Privates erscheint. Gilt je Gerät. */
const Decke = {
  el: null, zuletzt: Date.now(), weg: 0,
  get an() { return Store.get('mappe.decke', true); },
  zu() {
    if (this.el || !this.an || Mode.cur !== 'mappe' || !stdLaeuft()) return;
    const top = $('#top').getBoundingClientRect().bottom;
    this.el = h('button', { type: 'button', class: 'mp-decke', style: `top:${top}px`, onclick: () => this.auf() }, h('span', { class: 'mp-decke-i' }, icon('eyeoff', 40)), h('b', 'Mappe zeigen'));
    document.body.append(this.el); $('#panes').inert = true;
  },
  auf(sofort) {
    const el = this.el; if (!el) return; this.el = null; $('#panes').inert = false; this.zuletzt = Date.now();
    if (sofort) { el.remove(); return; }
    el.classList.add('auf'); setTimeout(() => el.remove(), 260);
  },
};
['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => { Decke.zuletzt = Date.now(); }, true));
/* Beginnt eine Stunde, während die Mappe offen liegt und niemand tippt, geht sie ebenfalls zu */
bus.on('lesson', () => { if (Date.now() - Decke.zuletzt > 60000) Decke.zu(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) Decke.weg = Date.now(); else if (Date.now() - Decke.weg > 60000) Decke.zu(); });

/* Der Bildschirm bleibt an: in der Stunde, im Vollbild und solange eine Uhr läuft */
function wachNoetig() {
  if (S.settings.wake) return true;
  if (Mode.cur !== 'unterricht') return false;
  return !!(document.fullscreenElement || document.webkitFullscreenElement) || Timer.running || Timer.sw.running || Timer.st.running || stdLaeuft();
}
bus.on('tick', (n) => { if (n.getSeconds() % 10 === 0) Shell.applyWake(); });

/* Anwesenheit eines Tages: geprüft (»Alle da«) oder Zahl der Fehlenden */
const Anw = {
  fehlt(c, iso) { const I = new Set(c.students.map((s) => s.id)); return new Set(Vault.data.entries.filter((e) => e.cid === c.id && e.d === iso && e.typ === 'fz' && I.has(e.sid)).map((e) => e.sid)).size; },
  da(c, iso) { const C = Vault.cls(c.id); return !!(C.da && C.da[iso]); },
  set(c, iso, v) { const C = Vault.cls(c.id); C.da = C.da || {}; if (v) C.da[iso] = 1; else delete C.da[iso]; Vault.save(); },
  text(c, iso) { const n = this.fehlt(c, iso); return n ? n + (n === 1 ? ' fehlt' : ' fehlen') : this.da(c, iso) ? 'Alle da' : ''; },
  knopf(c, iso, neu) {
    const n = this.fehlt(c, iso), on = !n && this.da(c, iso);
    if (n) return h('span', { class: 'anw fehlt' }, icon('users', 17), this.text(c, iso));
    return h('button', { type: 'button', class: 'anw' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { this.set(c, iso, !on); neu(); } }, icon('check', 17), 'Alle da');
  },
};

/* Mündliche Noten eines Tages: eine Spalte je Fach, sie entsteht mit der ersten Note. Die feste Kennung verhindert Doppeltes auf zwei Geräten. */
function nbTag(C, F, kat, d, g = 1) {
  const b = C.bew.find((x) => x.fid === F.id && x.kat === kat && x.d === d && x.quick && (x.g || 1) === g); if (b) return b;
  const id = 'q-' + F.id + '-' + kat + '-' + d + (g === 1 ? '' : '-' + g);
  return { id: C.bew.some((x) => x.id === id) ? uid() : id, fid: F.id, kat, d, t: nbKat(F, kat).name, g, n: {}, quick: 1 };
}
function nbTagSet(C, b0, sid, g) {
  /* Inzwischen kann dieselbe Spalte vom anderen Gerät gekommen sein, dann gilt die vorhandene */
  const b = C.bew.find((x) => x.id === b0.id) || b0; if (g) b.n[sid] = g; else delete b.n[sid];
  if (b.quick && !Object.keys(b.n).length) C.bew = C.bew.filter((x) => x !== b); else if (!C.bew.includes(b)) C.bew.push(b);
}
