/* ===== Tägliche Erinnerung ans Eintragen =====
   Die Mitteilung kommt als Web Push von .github/erinnerung/senden.mjs. Die Anmeldung des Geräts liegt verschlüsselt in der
   Datenbank (nur der Versand kann sie lesen) und enthält Uhrzeit und Schultage, sonst nichts. Welche Stunden im Text der
   Mitteilung stehen, weiß nur das Gerät: Es legt sie in den Speicher, aus dem sw.js liest. */
const ER_KEY = 'BD-h3YjnTK0nF3LBE7jufeISEXBAQzIwF-cCt65nPU5WhXLdA_N4Wcb3-vYDC_eEo8VJjd26XjDY2_-ZNRNnlKQ';
const ER_BOX = 'BIultVtWR5fL4OMKBhReqdExyaxPWGlDf-EM99JR4kHLHt-K1lsmGV284nmVeV3cG1z-B8DIMkbl85xUgXNZ9qo';
const ER_ORT = '014befbe0107a607b3f6e931b8d027fc7699028d35eca3d6f23be962d8809c66';
const ER_ZEITEN = ['13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'];
const Erinnern = {
  t: 0, lauf: null,
  get cfg() { return Object.assign({ an: false, zeit: '15:00', seit: 0 }, Store.get('erinnern', {})); },
  set(o) { Store.set('erinnern', Object.assign(this.cfg, o)); },
  get id() { let i = Store.get('erinnern.id', ''); if (!i) { i = 'e' + uid(); Store.set('erinnern.id', i); } return i; },
  url(p = '') { return VOTE_DB_DEFAULT + '/sync/' + ER_ORT + '/u/' + this.id + p + '.json'; },
  geht() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; },
  bytes(s) { return b64d(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)); },
  /* Stunden des Tages für den Text, zum Beispiel »8b Mathematik« */
  stunden(iso) { return [...new Set(tgSlots(iso).filter((s) => (s.k || s.f) && !(s.e && s.e.x)).map((s) => [s.k, s.f].filter(Boolean).join(' ')))]; },
  /* Schultage der nächsten sieben Monate, ohne Ferien und Feiertage; ohne Stundenplan zählt jeder Wochentag */
  plan() {
    const leer = !Object.values(S.plan.cells || {}).some((c) => c && (c.fach || c.klasse)), P = {}, heute = isoToday();
    for (let i = 0; i < 210; i++) {
      const iso = wkAdd(heute, i), wd = (wkDate(iso).getDay() + 6) % 7; if (wd > 4 || wkFrei(iso)) continue;
      const L = this.stunden(iso); if (leer || L.length) P[iso] = L;
    }
    return P;
  },
  async seal(obj) {
    const c = crypto.subtle, ec = { name: 'ECDH', namedCurve: 'P-256' }, eph = await c.generateKey(ec, true, ['deriveBits']), pub = await c.importKey('raw', this.bytes(ER_BOX), ec, false, []);
    const key = await c.importKey('raw', await c.digest('SHA-256', await c.deriveBits({ name: 'ECDH', public: pub }, eph.privateKey, 256)), 'AES-GCM', false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await c.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    return { e: b64e(await c.exportKey('raw', eph.publicKey)), iv: b64e(iv), ct: b64e(ct) };
  },
  async abo() {
    const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription();
    const k = s && s.options && s.options.applicationServerKey;
    if (k && b64e(k) !== b64e(this.bytes(ER_KEY))) { await s.unsubscribe(); s = null; }
    return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: this.bytes(ER_KEY) });
  },
  /* Anmeldung und Schultage hinterlegen; nur wenn sich etwas geändert hat oder der Eintrag fehlt */
  async hoch(immer) {
    const o = this.cfg; if (!o.an) return;
    const sub = await this.abo(), P = this.plan();
    const c = await caches.open('um-erinnerung'); await c.put('plan', new Response(JSON.stringify(P)));
    const tage = Object.keys(P), sig = Sync.h32(sub.endpoint + o.zeit + o.seit + tage.join()), da = Store.get('erinnern.sig', '');
    if (!immer && da === sig) { const r = await fetch(this.url('/iv')); if (!r.ok || (await r.json())) return; }
    const r = await fetch(this.url(), { method: 'PUT', body: JSON.stringify(await this.seal({ sub: sub.endpoint, zeit: o.zeit, seit: o.seit, tage })) });
    if (!r.ok) throw new Error('http ' + r.status); Store.set('erinnern.sig', sig);
  },
  kick(ms = 4000) { if (!this.cfg.an || !this.geht()) return; clearTimeout(this.t); this.t = setTimeout(() => { if (Notification.permission === 'granted') this.hoch().catch(() => {}); }, ms); },
  async an() {
    if (!this.geht()) { Dialog.alert(IS_IOS ? 'Öffne dafür den Unterrichtsmanager über das Symbol auf dem Home-Bildschirm.' : 'Öffne dafür den Unterrichtsmanager als App aus dem Dock.', 'Mitteilungen gehen hier nicht'); return false; }
    /* Die Frage nach der Erlaubnis muss direkt auf das Antippen folgen */
    if ((await Notification.requestPermission()) !== 'granted') { Dialog.alert('Erlaube sie in den Einstellungen des Geräts unter »Mitteilungen« › »Unterrichtsmanager«.', 'Mitteilungen sind ausgeschaltet'); return false; }
    this.set({ an: true, seit: Date.now() });
    try { await this.hoch(true); return true; } catch (e) { this.set({ an: false }); toast(navigator.onLine === false ? 'Dafür braucht es kurz Internet.' : 'Das hat nicht geklappt. Bitte noch einmal versuchen.'); return false; }
  },
  async aus() {
    this.set({ an: false }); clearTimeout(this.t); Store.set('erinnern.sig', '');
    try { const reg = await navigator.serviceWorker.ready, s = await reg.pushManager.getSubscription(); if (s) await s.unsubscribe(); await fetch(this.url(), { method: 'DELETE' }); } catch (e) { /* der Versand räumt auf, sobald die Anmeldung ungültig ist */ }
  },
  async probe() { try { const reg = await navigator.serviceWorker.ready; reg.active.postMessage({ erinnerung: 1 }); } catch (e) { toast('Das hat nicht geklappt.'); } },
  /* Aus der Mitteilung geöffnet? sw.js hinterlässt dafür eine Zeitmarke, weil iPadOS die Adresse nicht immer übergibt */
  async offen() {
    try { const c = await caches.open('um-erinnerung'), r = await c.match('offen'); if (!r) return; await c.delete('offen'); if (Date.now() - +(await r.text()) < 180000) this.blatt(); } catch (e) { /* ohne Speicher kein Blatt */ }
  },
  blatt() {
    if (this.lauf && this.lauf.isConnected) return;
    if (Mode.cur !== 'mappe') Mode.set('mappe');
    const heute = isoToday(), vo = Vault.open(), sh = kmSheet(() => {});
    const L = tgSlots(heute).filter((s) => s.k && !(s.e && s.e.x));
    const zeig = () => { const nach = S.classes.flatMap((c) => nachListe(c)), seen = new Set(), rows = L.filter((s) => { const k = fold(s.k) + '|' + fold(s.f); return !seen.has(k) && seen.add(k); }).map((s) => {
      const c = S.classes.find((x) => fold(x.name) === fold(s.k)); if (!c) return null;
      const C = vo ? Vault.data.classes[c.id] : null, n = vo ? Vault.data.entries.filter((e) => e.cid === c.id && e.d === heute && (!e.fach || fold(e.fach) === fold(s.f))).length : 0;
      const F = C ? C.faecher.find((x) => fold(x.name) === fold(s.f)) : null, g = C ? C.bew.filter((b) => b.d === heute && (!F || b.fid === F.id)).reduce((a, b) => a + Object.keys(b.n || {}).length, 0) : 0;
      const anw = vo && C ? Anw.text(c, heute) : '';
      const sub = [anw, n ? n + (n === 1 ? ' Eintrag' : ' Einträge') : '', g ? g + (g === 1 ? ' Note' : ' Noten') : ''].filter(Boolean).join(' · ');
      const go = (tab) => () => { sh.close(); setClass(c.id); Mappe.kbDate = heute; Mappe.open(tab); };
      return h('div', { class: 'er-row' + (sub ? ' da' : ''), style: `--fc:${fachColor(s.f) || '#C7C7CC'}` }, h('span', { class: 'er-bar' }),
        h('button', { type: 'button', class: 'km-rt er-t', onclick: go('kursbuch') }, h('b', (s.f || 'Unterricht') + ' | ' + s.k), h('small', sub || (vo ? 'Noch nichts eingetragen' : s.a + ' bis ' + s.b))),
        vo && !Anw.fehlt(c, heute) ? ibtn('check', 'Alle da: ' + s.k, () => { Anw.set(c, heute, !Anw.da(c, heute)); zeig(); }, 'er-k er-da' + (Anw.da(c, heute) ? ' on' : '')) : null,
        ibtn('book', 'Kursbuch ' + s.k, go('kursbuch'), 'er-k'), ibtn('grade', 'Noten ' + s.k, go('noten'), 'er-k'));
    }).filter(Boolean);
    sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), 'Heute eintragen', null), h('div', { class: 'km-shb' }, kmGroup(wkLong(heute), rows, { empty: 'Heute steht kein Unterricht im Stundenplan.' }), nach.length ? kmGroup('Nachschreiben', nach.map((x) => nachRow(x, zeig, true))) : null)); };
    zeig();
    this.lauf = sh.box;
  },
};
/* Abschnitt in den Einstellungen */
function erinnernSec() {
  const o = Erinnern.cfg, zeit = h('select', { class: 'inp', id: 'erZeit' }, ER_ZEITEN.map((z) => h('option', { value: z }, z + ' Uhr'))); zeit.value = o.zeit;
  zeit.onchange = () => { Erinnern.set({ zeit: zeit.value, seit: Date.now() }); Erinnern.kick(300); };
  const probe = iosRow('Mitteilung ausprobieren', null, { fn: () => Erinnern.probe(), act: true, icon: 'bell' }), zeile = iosRow('Uhrzeit', zeit);
  const zeig = (v) => { probe.hidden = !v; zeile.hidden = !v; }; zeig(o.an);
  const sw = toggle('An Schultagen ans Eintragen erinnern', o.an, async (v) => {
    const inp = sw.querySelector('input'); inp.disabled = true;
    const an = v ? await Erinnern.an() : (await Erinnern.aus(), false);
    inp.disabled = false; inp.checked = an; zeig(an);
  }, 'erAn');
  return iosSec('Tägliche Erinnerung', [iosRow(sw), zeile, probe]);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.eintragen) Erinnern.offen(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { Erinnern.offen(); Erinnern.kick(); } });
bus.on('lp', () => Erinnern.kick()); bus.on('plan', () => Erinnern.kick());
