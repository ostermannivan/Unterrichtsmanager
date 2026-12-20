
/* ===================== v42: Rückgängig und Wiederholen ===================== */
/* Merkt sich nach jedem Speichern den Stand des Notenbuchs, solange eine Ansicht mit Pfeilen sichtbar ist.
   Wird anderswo gespeichert, beginnt die Liste neu, damit nie fremde Änderungen zurückgenommen werden. */
const Undo = {
  ctx: null, list: [], i: -1, busy: false, max: 40, redraw: null,
  snap() { return JSON.stringify(Vault.data); },
  reset() { this.ctx = null; this.list = []; this.i = -1; this.redraw = null; },
  enter(ctx, redraw) {
    if (!Vault.open()) { this.reset(); return; }
    this.redraw = redraw || null;
    if (this.ctx === ctx && this.list.length) return;
    this.ctx = ctx; this.list = [this.snap()]; this.i = 0;
  },
  shown() { return [...document.querySelectorAll('.km-undo,.tm-undo')].some((b) => b.offsetParent); },
  record() {
    if (this.busy || !this.ctx || !Vault.open()) return;
    if (!this.shown()) { this.reset(); return; }
    const s = this.snap(); if (s === this.list[this.i]) return;
    this.list.splice(this.i + 1); this.list.push(s);
    if (this.list.length > this.max) this.list.shift();
    this.i = this.list.length - 1; this.sync();
  },
  can(d) { return !!this.ctx && (d < 0 ? this.i > 0 : this.i < this.list.length - 1); },
  go(d) {
    if (!this.can(d) || !Vault.open()) return;
    this.i += d;
    const o = JSON.parse(this.list[this.i]);
    this.busy = true;
    try { Object.keys(Vault.data).forEach((k) => delete Vault.data[k]); Object.assign(Vault.data, o); Vault.save(); } finally { this.busy = false; }
    if (this.redraw) this.redraw(); else if (Mappe.drawMain) Mappe.drawMain();
    this.sync();
  },
  sync() { document.querySelectorAll('.km-undo,.tm-undo').forEach((b) => { b.disabled = !this.can(+b.dataset.d); }); },
  /* Mappe: runde Symbole wie im Kopf, Unterricht: kleine Knöpfe */
  buttons(round) {
    const mk = (d, ic, l) => {
      const b = round ? kmIco(ic, l, () => this.go(d), 'km-undo') : h('button', { type: 'button', class: 'btn small tm-undo', title: l, 'aria-label': l, onclick: () => this.go(d) }, icon(ic, 18));
      b.dataset.d = d; b.disabled = !this.can(d); return b;
    };
    return [mk(-1, 'undo', 'Rückgängig'), mk(1, 'redo', 'Wiederholen')];
  },
};
Vault.save = ((orig) => function (...a) { const r = orig.apply(this, a); Undo.record(); return r; })(Vault.save);

/* Sitzplan in der Mappe (Arbeiten und Bearbeiten teilen sich die Liste) */
mpSitzplan = ((orig) => function (body, c) {
  orig(body, c);
  if (!mpData(c.id) || !Mappe.hr) return;
  Undo.enter('sp:' + c.id, () => Mappe.drawMain());
  Mappe.hr.prepend(...Undo.buttons(true));
})(mpSitzplan);

/* Kursbuch beim Eintragen */
kmKursbuch = ((orig) => function (body, c) {
  const r = orig.call(this, body, c);
  if (Mappe.kbEdit && Vault.open() && Mappe.hr) { Undo.enter('kb:' + c.id, () => Mappe.drawMain()); Mappe.hr.prepend(...Undo.buttons(true)); }
  return r;
})(kmKursbuch);

/* Tastatur: ⌘Z und ⇧⌘Z, solange die Pfeile zu sehen sind und nicht in ein Feld geschrieben wird */
document.addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || e.altKey) return;
  const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  if (!Undo.ctx || !Undo.shown() || document.querySelector('.modal-back')) return;
  e.preventDefault(); Undo.go(e.shiftKey ? 1 : -1);
});
