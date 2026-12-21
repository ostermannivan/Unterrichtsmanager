/* ===== Abgleich zwischen iPad, Mac mini und MacBook =====
   Alle Daten gehen Ende-zu-Ende-verschlüsselt (AES-GCM 256) in die eigene Firebase-Datenbank (EU). Schlüssel und
   Speicherort entstehen auf dem Gerät aus dem Abgleich-Passwort (PBKDF2), der Server sieht nur Datensalat.
   Aufteilung in Einheiten: S-Daten (s.*), gesicherte Store-Schlüssel (k.*), Notenbuch je Bereich (v.*) und je Klasse (vc.*),
   Tafelbilder/Mindmaps (d.*). Jede Einheit trägt ihre Zeit; die jüngere gewinnt. */
const SYNC_SKIP_SETTINGS = ['pwMode', 'lockMin'];
const Sync = {
  ITER: 310000, MAX: 8000000,
  dev: Store.get('sync.dev', '') || (() => { const d = 'g' + uid(); Store.set('sync.dev', d); return d; })(),
  space: Store.get('sync.space', ''), key: null, es: null, idx: {}, busy: false, kickT: 0, lastOk: Store.get('sync.last', 0), err: '',
  meta: Store.get('sync.meta', {}), hash: Store.get('sync.h', {}), dirtyAt: {},
  get on() { return !!this.space && !!Store.get('sync.k', ''); },
  db() { return (Store.get('sync.db', '') || Store.get('vote.db', '') || VOTE_DB_DEFAULT).replace(/\/+$/, ''); },
  url(p = '') { return this.db() + '/sync/' + this.space + p + '.json'; },
  fk(u) { return encodeURIComponent(u).replace(/\./g, '%2E').replace(/~/g, '%7E').replace(/%/g, '~'); },
  uk(k) { return decodeURIComponent(k.replace(/~/g, '%')); },
  h32(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + '.' + s.length; },
  async derive(pw) {
    const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = (salt) => crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: this.ITER, hash: 'SHA-256' }, base, 256);
    const id = [...new Uint8Array(await bits('unterrichtsmanager/abgleich/ort'))].map((b) => b.toString(16).padStart(2, '0')).join('');
    return { space: id, raw: b64e(await bits('unterrichtsmanager/abgleich/schluessel')) };
  },
  async loadKey() { if (this.key) return this.key; const r = Store.get('sync.k', ''); if (!r) return null; this.key = await crypto.subtle.importKey('raw', b64d(r), 'AES-GCM', false, ['encrypt', 'decrypt']); return this.key; },
  async seal(obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.loadKey(), new TextEncoder().encode(JSON.stringify(obj))); return { iv: b64e(iv), ct: b64e(ct) }; },
  async open(rec) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(rec.iv) }, await this.loadKey(), b64d(rec.ct)); return JSON.parse(new TextDecoder().decode(pt)); },
  /* Alle Einheiten dieses Geräts mit ihrem aktuellen Inhalt */
  async units() {
    const U = new Map(), st = Object.assign({}, S.settings); SYNC_SKIP_SETTINGS.forEach((k) => delete st[k]);
    U.set('s.classes', S.classes); U.set('s.plan', S.plan); U.set('s.notes', S.notes); U.set('s.settings', st);
    BACKUP_KEYS.forEach((k) => { const v = Store.get(k, undefined); if (v !== undefined) U.set('k.' + k, v); });
    if (Vault.open()) { const d = Vault.data; for (const k in d) if (k !== 'classes') U.set('v.' + k, d[k]); for (const c in d.classes) U.set('vc.' + c, d.classes[c]); }
    for (const d of await DB.all('docs')) if (d && d.id) U.set('d.' + d.id, d);
    return U;
  },
  kick(ms = 1500) { if (!this.on) return; clearTimeout(this.kickT); this.kickT = setTimeout(() => this.scan(), ms); },
  saveMeta() { Store.set('sync.meta', this.meta); Store.set('sync.h', this.hash); },
  /* Geänderte Einheiten finden und hochladen */
  async scan() {
    if (!this.on || this.busy) { if (this.on) this.kick(); return; }
    this.busy = true;
    try {
      const U = await this.units(), now = Date.now(), up = {};
      let n = 0;
      for (const [u, v] of U) {
        const j = JSON.stringify(v), hh = this.h32(j); if (this.hash[u] === hh) continue;
        /* Gibt es online einen neueren Stand, der hier noch nicht angekommen ist, erst diesen holen */
        if ((this.idx[this.fk(u)] || 0) > (this.meta[u] || 0) && !this.dirtyAt[u]) { this.pull(); continue; }
        if (j.length > this.MAX) { this.err = 'Ein Eintrag ist zu groß für den Abgleich.'; continue; }
        const t = Math.max(now, (this.idx[this.fk(u)] || 0) + 1); this.dirtyAt[u] = t;
        up['u/' + this.fk(u)] = Object.assign({ t, by: this.dev }, await this.seal(v)); up['i/' + this.fk(u)] = t; this.meta[u] = t; this.hash[u] = hh; n++;
      }
      /* Gelöschte Einheiten (z. B. ein Tafelbild) als gelöscht melden; ohne offenes Notenbuch nichts aus dem Notenbuch */
      for (const u in this.hash) {
        if (U.has(u) || ((u.startsWith('v.') || u.startsWith('vc.')) && !Vault.open()) || (this.idx[this.fk(u)] || 0) > (this.meta[u] || 0)) continue;
        const t = Math.max(now, (this.idx[this.fk(u)] || 0) + 1); up['u/' + this.fk(u)] = { t, by: this.dev, del: 1 }; up['i/' + this.fk(u)] = t; this.meta[u] = t; delete this.hash[u]; n++;
      }
      if (n) {
        const r = await fetch(this.url(), { method: 'PATCH', body: JSON.stringify(up) });
        if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'regeln' : 'http ' + r.status);
        for (const k in up) if (k.startsWith('i/')) this.idx[k.slice(2)] = up[k];
      }
      this.saveMeta(); this.ok();
    } catch (e) { this.fail(e); this.hash = Store.get('sync.h', {}); this.meta = Store.get('sync.meta', {}); } finally { this.busy = false; }
  },
  ok() { this.err = ''; this.lastOk = Date.now(); Store.set('sync.last', this.lastOk); bus.emit('sync'); },
  fail(e) { this.err = e && e.message === 'regeln' ? 'Der Online-Speicher lässt den Abgleich noch nicht zu (Regeln).' : navigator.onLine === false ? 'Kein Internet. Es geht weiter, sobald das Gerät wieder online ist.' : 'Abgleich gerade nicht möglich.'; bus.emit('sync'); },
  /* Neue Stände der anderen Geräte holen */
  async pull(force) {
    if (!this.on) return;
    const want = Object.keys(this.idx).filter((k) => this.idx[k] > (this.meta[this.uk(k)] || 0));
    if (!want.length) return;
    /* nicht mitten ins Tippen hinein ändern */
    if (!force && (document.querySelector('.modal-back') || (document.activeElement && document.activeElement.matches('input,textarea,[contenteditable]')))) { clearTimeout(this.pullT); this.pullT = setTimeout(() => this.pull(), 2500); return; }
    if (this.pulling) { this.pullAgain = true; return; }
    this.pulling = true;
    try { await this.pullNow(want); } finally { this.pulling = false; if (this.pullAgain) { this.pullAgain = false; this.pull(); } }
  },
  async pullNow(want) {
    let changed = false, docs = false, vaultCh = false; const done = [];
    for (const k of want) {
      const u = this.uk(k);
      if ((u.startsWith('v.') || u.startsWith('vc.')) && !Vault.open()) continue;
      if (this.dirtyAt[u] && this.dirtyAt[u] >= this.idx[k]) continue;
      let rec; try { const r = await fetch(this.url('/u/' + k)); rec = await r.json(); } catch (e) { this.fail(e); return; }
      if (!rec || rec.by === this.dev && rec.t <= (this.meta[u] || 0)) { this.meta[u] = this.idx[k]; continue; }
      let v = null; if (!rec.del) { try { v = await this.open(rec); } catch (e) { this.err = 'Ein Eintrag ließ sich nicht entschlüsseln.'; continue; } }
      await this.apply(u, v, !!rec.del);
      this.meta[u] = rec.t; delete this.dirtyAt[u]; done.push(u); changed = true; if (u.startsWith('d.')) docs = true; if (u.startsWith('v')) vaultCh = true;
    }
    if (vaultCh) await Vault.flush();
    /* neue Prüfsummen der übernommenen Einheiten, damit sie nicht gleich wieder hochgeladen werden */
    if (done.length) { const U = await this.units(); for (const u of done) { if (U.has(u)) this.hash[u] = this.h32(JSON.stringify(U.get(u))); else delete this.hash[u]; } }
    this.saveMeta(); this.ok();
    if (changed) { bus.emit('classes'); bus.emit('class'); bus.emit('data'); bus.emit('vault'); if (docs) bus.emit('docs'); Shell.applyTheme(); Shell.tick(); if (Mode.cur === 'mappe' && typeof Mappe !== 'undefined') Mappe.draw(); }
  },
  async apply(u, v, del) {
    const [kind] = u.split('.'), name = u.slice(kind.length + 1);
    if (kind === 's') {
      if (name === 'settings') { const keep = {}; SYNC_SKIP_SETTINGS.forEach((k) => { if (k in S.settings) keep[k] = S.settings[k]; }); S.settings = Object.assign({}, v || {}, keep); }
      else if (!del) S[name] = v;
      if (!del) Store.set(name, S[name]);
    } else if (kind === 'k') { if (del) localStorage.removeItem('um.' + name); else Store.set(name, v); }
    else if (kind === 'v') { if (del) delete Vault.data[name]; else Vault.data[name] = v; }
    else if (kind === 'vc') { if (del) delete Vault.data.classes[name]; else Vault.data.classes[name] = v; }
    else if (kind === 'd') {
      if (del) await DB.del('docs', name); else await DB.put('docs', v);
      for (const id of ['tafel', 'mindmap']) { const b = toolById[id] && toolById[id].board; if (b && b.doc && b.doc.id === name && !b.action) { if (del) b.setDoc(b.blankDoc(), false); else b.setDoc(v, true); } }
    }
  },
  /* Ständige Verbindung: der Server meldet neue Stände sofort */
  listen() {
    if (this.es) { this.es.close(); this.es = null; }
    if (!this.on || typeof EventSource === 'undefined') return;
    const es = new EventSource(this.url('/i')); this.es = es;
    const take = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (!m) return;
      const p = (m.path || '/').replace(/^\/+/, '');
      if (!p) { if (ev.type === 'put') this.idx = Object.assign({}, m.data || {}); else Object.assign(this.idx, m.data || {}); }
      else if (!p.includes('/')) { if (m.data == null) delete this.idx[p]; else this.idx[p] = m.data; }
      this.pull();
    };
    es.addEventListener('put', take); es.addEventListener('patch', take);
    es.addEventListener('auth_revoked', () => this.listen()); es.addEventListener('cancel', () => { this.fail(new Error('regeln')); });
    es.onerror = () => { if (es.readyState === 2) setTimeout(() => { if (this.es === es) this.listen(); }, 10000); };
  },
  /* Einrichten: first = erstes Gerät (lädt hoch), sonst mit vorhandenen Daten verbinden */
  async setup(pw, first) {
    const { space, raw } = await this.derive(pw);
    const r = await fetch(this.db() + '/sync/' + space + '/i.json');
    if (r.status === 401 || r.status === 403) throw new Error('regeln');
    if (!r.ok) throw new Error('netz');
    const idx = (await r.json()) || {};
    if (!first && !Object.keys(idx).length) throw new Error('leer');
    if (first && Object.keys(idx).length) throw new Error('schon');
    this.space = space; this.key = null; Store.set('sync.space', space); Store.set('sync.k', raw);
    this.idx = idx; this.meta = {}; this.hash = {}; this.dirtyAt = {};
    if (!first) await this.pull(true);
    this.saveMeta(); await this.scan(); this.listen();
  },
  off() { if (this.es) this.es.close(); this.es = null; this.space = ''; this.key = null; ['sync.space', 'sync.k', 'sync.meta', 'sync.h', 'sync.last'].forEach((k) => localStorage.removeItem('um.' + k)); this.meta = {}; this.hash = {}; this.idx = {}; bus.emit('sync'); },
  start() {
    if (!this.on) return;
    this.listen(); this.kick(4000);
    window.addEventListener('online', () => { this.listen(); this.kick(500); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.scan(); else { if (!this.es || this.es.readyState === 2) this.listen(); this.kick(800); } });
    bus.on('vault', () => { if (Vault.open()) { this.pull(); this.kick(); } });
  },
};
syncKick = () => Sync.kick();

/* Formblatt: Abgleich einrichten */
async function syncSetupDialog() {
  let first = false;
  const pw = h('input', { class: 'inp ef-plain', type: 'password', id: 'syncPw', placeholder: 'Abgleich-Passwort', autocomplete: 'new-password', 'aria-label': 'Abgleich-Passwort', 'data-focus': '' });
  const pw2 = h('input', { class: 'inp ef-plain', type: 'password', id: 'syncPw2', placeholder: 'Passwort wiederholen', autocomplete: 'new-password', 'aria-label': 'Passwort wiederholen' });
  const err = h('p', { class: 'sync-err', role: 'alert' });
  const ways = h('div', { class: 'ios-group' }), rep = h('div', { class: 'wg-row' }, pw2);
  const paint = () => {
    ways.replaceChildren(...[[false, 'Mit meinen anderen Geräten verbinden', 'Auf einem anderen Gerät ist der Abgleich schon eingerichtet'], [true, 'Auf diesem Gerät neu einrichten', 'Das erste Gerät, seine Daten werden hochgeladen']].map(([k, l, sub]) =>
      h('button', { type: 'button', class: 'wg-row ac-way' + (first === k ? ' on' : ''), onclick: () => { first = k; paint(); } }, h('span', { class: 'ac-wt' }, h('span', l), h('small', sub)), h('span', { class: 'ac-chk' }, first === k ? icon('check', 20) : null))));
    rep.hidden = !first;
  };
  paint();
  const go = async () => {
    err.textContent = '';
    if (pw.value.length < 10) { err.textContent = 'Bitte mindestens 10 Zeichen.'; return false; }
    if (first && pw.value !== pw2.value) { err.textContent = 'Die beiden Passwörter stimmen nicht überein.'; return false; }
    const btn = document.querySelector('.ios-form .ios-r .btn'); if (btn) { btn.disabled = true; btn.textContent = 'Einen Moment …'; }
    try { await Sync.setup(pw.value, first); return true; }
    catch (e) {
      err.textContent = { leer: 'Unter diesem Passwort ist noch nichts gespeichert. Bitte das Passwort prüfen.', schon: 'Unter diesem Passwort gibt es schon Daten. Bitte »Mit meinen anderen Geräten verbinden« wählen.', regeln: 'Der Online-Speicher lässt den Abgleich noch nicht zu. Die Regeln in Firebase müssen noch ergänzt werden.', netz: 'Keine Verbindung zum Online-Speicher.' }[e.message] || 'Das hat nicht geklappt.';
      if (btn) { btn.disabled = false; btn.textContent = 'Verbinden'; } return false;
    }
  };
  const body = h('div', { class: 'ef-box' }, ways, h('div', { class: 'ios-gh' }, 'Passwort, auf allen Geräten gleich'), h('div', { class: 'ios-group' }, h('div', { class: 'wg-row' }, pw), rep), err);
  /* Der Knopf schließt das Blatt erst, wenn die Verbindung steht */
  const p = Dialog.open({ title: 'Abgleich', sheet: true, body: [body], buttons: [{ label: 'Abbrechen', value: null }, { label: 'Verbinden', value: 'go', primary: true }] });
  setTimeout(() => {
    const m = body.closest('.modal'), b = m && m.querySelector('.ios-r .btn'); if (!b) return;
    const nb = b.cloneNode(true); b.replaceWith(nb);
    nb.addEventListener('click', async () => { if (await go()) { m._close('ok'); toast('Abgleich eingeschaltet'); } });
    pw.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !first) nb.click(); });
  }, 0);
  return p;
}
function syncCard() {
  const st = h('div', { class: 'sync-st abk-row' }), card = h('section', { class: 'card sync-card' });
  const draw = () => {
    if (!card.isConnected && card.parentNode) return;
    const t = Sync.lastOk ? new Date(Sync.lastOk) : null;
    st.replaceChildren(h('span', { class: 'abk-ic' + (Sync.err ? ' warn' : '') }, icon(Sync.on ? 'cloudup' : 'cloud', 20)),
      h('span', { class: 'abk-t' }, h('b', Sync.on ? (Sync.err ? 'Abgleich unterbrochen' : 'Abgleich ist eingeschaltet') : 'Abgleich ist aus'),
        h('small', Sync.on ? (Sync.err || (t ? 'Zuletzt ' + (isoToday() === t.toISOString().slice(0, 10) ? 'heute' : fmtLong(t.toISOString().slice(0, 10))) + ', ' + t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : 'Noch nicht abgeglichen')) : 'iPad und Macs bekommen dieselben Daten, Ende-zu-Ende-verschlüsselt.')),
      ...(Sync.on ? [h('button', { type: 'button', class: 'btn small', onclick: () => { Sync.listen(); Sync.scan(); } }, icon('reset', 17), 'Jetzt abgleichen')] : []));
  };
  card.append(h('div', { class: 'row between wrap' }, h('h2', 'Abgleich mit anderen Geräten'),
    h('button', { type: 'button', class: 'btn small' + (Sync.on ? '' : ' primary'), onclick: async () => {
      if (!Sync.on) { await syncSetupDialog(); refill(); return; }
      if (!(await Dialog.confirm('Den Abgleich auf diesem Gerät ausschalten? Die Daten hier bleiben erhalten.', 'Ausschalten', true))) return;
      Sync.off(); refill();
    } }, Sync.on ? 'Ausschalten' : 'Einschalten')), st);
  const refill = () => { const n = syncCard(); card.replaceWith(n); };
  bus.on('sync', draw); draw();
  return card;
}
