/* ===== Abgleich zwischen iPad, Mac mini und MacBook =====
   Alle Daten gehen Ende-zu-Ende-verschlüsselt (AES-GCM 256) in die eigene Firebase-Datenbank (EU). Schlüssel und
   Speicherort entstehen auf dem Gerät aus dem Abgleich-Passwort (PBKDF2), der Server sieht nur Datensalat.
   Aufteilung in Einheiten: S-Daten (s.*), gesicherte Store-Schlüssel (k.*), Notenbuch je Bereich (v.*) und je Klasse (vc.*),
   Tafelbilder/Mindmaps (d.*).
   Haben zwei Geräte dieselbe Einheit geändert, wird Eintrag für Eintrag zusammengeführt (syncMerge): verglichen wird mit
   dem letzten gemeinsamen Stand (SyncAlt). Nur wenn auf beiden Geräten genau derselbe Wert geändert wurde, gilt der spätere.
   Jeder Stand merkt sich, bis zu welcher Änderung welches Geräts er reicht (vv = {Gerät: steigende Zahl}); daran ist zu
   erkennen, ob ein Stand auf dem eigenen aufbaut und welcher der letzte gemeinsame war.
   Gemerkt wird ein Stand erst, wenn das Notenbuch wirklich im Gerätespeicher steht (fest), sonst sähe nach einem
   Abbruch alles noch nicht Gespeicherte so aus, als wäre es hier gelöscht worden. */
const SYNC_SKIP_SETTINGS = ['pwMode', 'lockMin'];
const syncObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
function syncSame(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => syncSame(x, b[i]));
  const A = Object.keys(a).filter((k) => a[k] !== undefined), B = Object.keys(b).filter((k) => b[k] !== undefined);
  return A.length === B.length && A.every((k) => syncSame(a[k], b[k]));
}
/* Kennung eines Listenelements; null, wenn die Liste keine eindeutigen Kennungen hat */
const syncId = (x) => (syncObj(x) ? x.id || (x.c && x.c.id) || null : null);
function syncIdx(L) { const m = new Map(); for (const x of L) { const id = syncId(x); if (!id || m.has(id)) return null; m.set(id, x); } return m; }
/* b = gemeinsamer Stand, m = hier, t = dort (undefined = nicht vorhanden), neu = hier wurde zuletzt geändert */
function syncMerge(b, m, t, neu) {
  if (syncSame(m, t)) return m;
  if (b !== undefined) { if (syncSame(m, b)) return t; if (syncSame(t, b)) return m; }
  if (m === undefined) return t;
  if (t === undefined) return m;
  if (syncObj(m) && syncObj(t)) {
    const B = syncObj(b) ? b : {}, out = {};
    for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) { const r = syncMerge(B[k], m[k], t[k], neu); if (r !== undefined) out[k] = r; }
    return out;
  }
  if (Array.isArray(m) && Array.isArray(t)) {
    const M = syncIdx(m), T = syncIdx(t), B = (Array.isArray(b) && syncIdx(b)) || new Map();
    if (M && T) {
      /* Reihenfolge: wer umsortiert hat, gibt sie vor; was nur dort steht, kommt hinter seinen Vorgänger */
      const both = [...M.keys()].filter((id) => B.has(id)), moved = both.join() !== [...B.keys()].filter((id) => M.has(id)).join();
      const [L1, L2] = moved ? [M, T] : [T, M], ids = [...L1.keys()];
      let prev = null;
      for (const id of L2.keys()) { if (!L1.has(id)) ids.splice(prev == null ? 0 : ids.indexOf(prev) + 1, 0, id); prev = id; }
      return ids.map((id) => syncMerge(B.get(id), M.get(id), T.get(id), neu)).filter((x) => x !== undefined);
    }
  }
  return neu ? m : t;
}
/* Auf beiden Geräten dasselbe eingetragen (gleiches Kind, gleicher Tag, gleiches Fach): nur einmal zählen */
function syncEinmal(b, m, t, L) {
  const ids = (X) => new Set((X || []).map((e) => e.id)), B = ids(b), M = ids(m), T = ids(t), seen = new Map(), weg = new Set();
  const nur = (id) => (M.has(id) && !T.has(id) ? 'hier' : T.has(id) && !M.has(id) ? 'dort' : '');
  [...L].sort((x, y) => (x.id < y.id ? -1 : 1)).forEach((e) => {
    if (B.has(e.id) || !nur(e.id) || !['fz', 'vsp', 'ha', 'mat'].includes(e.typ)) return;
    const k = [e.cid, e.sid, e.typ, e.d, ['ha', 'mat'].includes(e.typ) ? e.fach || '' : ''].join('|'), da = seen.get(k);
    if (da && nur(da.id) !== nur(e.id)) weg.add(e.id); else seen.set(k, e);
  });
  return weg.size ? L.filter((e) => !weg.has(e.id)) : L;
}
/* Neuen Stand in die vorhandenen Objekte schreiben, damit offene Ansichten weiter auf die gültigen Daten zeigen */
function syncInto(a, n) {
  if (syncObj(a) && syncObj(n)) { for (const k of Object.keys(a)) if (!(k in n)) delete a[k]; for (const k of Object.keys(n)) a[k] = syncInto(a[k], n[k]); return a; }
  if (Array.isArray(a) && Array.isArray(n)) {
    const A = syncIdx(a), N = n.map((x) => { const id = A && syncId(x); return id && A.has(id) ? syncInto(A.get(id), x) : x; });
    a.length = 0; N.forEach((x) => a.push(x)); return a;
  }
  return n;
}
/* Enthält Stand b alles, was in a steckt? */
const syncIn = (a, b) => Object.keys(a || {}).every((d) => a[d] <= ((b || {})[d] || 0));
/* Letzte abgeglichene Stände je Einheit, verschlüsselt wie online, in einer eigenen kleinen Datenbank */
const SyncAlt = (() => {
  const mem = new Map(); let dbp = null;
  const open = () => dbp || (dbp = new Promise((res) => {
    try {
      const r = indexedDB.open('unterrichtsmanager-abgleich', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('v', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
    } catch (e) { res(null); }
  }));
  const run = async (mode, fn) => {
    const d = await open(); if (!d) return fn(null);
    return new Promise((res) => { try { const t = d.transaction('v', mode), q = fn(t.objectStore('v')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => res(undefined); } catch (e) { res(undefined); } });
  };
  return {
    async get(u) { const r = await run('readonly', (s) => (s ? s.get(u) : mem.get(u))); return (r && r.L) || []; },
    async add(u, x) { const L = (await this.get(u)).filter((y) => y.t !== x.t).concat(x).slice(-6), r = { id: u, L }; await run('readwrite', (s) => (s ? s.put(r) : (mem.set(u, r), null))); },
    clear: () => run('readwrite', (s) => (s ? s.clear() : (mem.clear(), null))),
  };
})();
/* Was die App im Arbeitsspeicher hält, muss den geholten Stand sofort kennen, sonst schreibt die nächste Eingabe den alten zurück */
const SYNC_LEBT = { org: () => ORG, turniere: () => TU, rituale: () => Rituale.list, eintr: () => Listen.all };
const Sync = {
  ITER: 310000, MAX: 8000000,
  dev: Store.get('sync.dev', '') || (() => { const d = 'g' + uid(); Store.set('sync.dev', d); return d; })(),
  space: Store.get('sync.space', ''), key: null, es: null, idx: {}, kickT: 0, lock: Promise.resolve(), lastOk: Store.get('sync.last', 0), err: '',
  meta: Store.get('sync.meta', {}), hash: Store.get('sync.h', {}),
  /* chg: seit wann hier etwas geändert und noch nicht hochgeladen ist, vv: was der hier abgeglichene Stand enthält */
  chg: Store.get('sync.chg', {}), vv: Store.get('sync.vv', {}),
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
  async seal(json) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.loadKey(), new TextEncoder().encode(json)); return { iv: b64e(iv), ct: b64e(ct) }; },
  async open(rec) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(rec.iv) }, await this.loadKey(), b64d(rec.ct)); return JSON.parse(new TextDecoder().decode(pt)); },
  /* Alle Einheiten dieses Geräts: Name → JSON */
  async units() {
    const U = new Map(), put = (u) => { const v = this.val(u); if (v !== undefined) U.set(u, JSON.stringify(v)); };
    if (await DB.real()) for (const d of await DB.all('docs')) if (d && d.id) U.set('d.' + d.id, JSON.stringify(d));
    ['s.classes', 's.plan', 's.notes', 's.settings'].forEach(put); BACKUP_KEYS.forEach((k) => put('k.' + k));
    if (this.vaultOk()) { const d = Vault.data; for (const k in d) if (k !== 'classes') put('v.' + k); for (const c in d.classes) put('vc.' + c); }
    return U;
  },
  /* Aktueller Inhalt einer Einheit als JSON, undefined = gibt es hier nicht */
  async json(u) { const v = u.startsWith('d.') ? await DB.get('docs', u.slice(2)) : this.val(u); return v === undefined ? undefined : JSON.stringify(v); },
  val(u) {
    const [kind] = u.split('.'), name = u.slice(kind.length + 1);
    if (kind === 's') { if (name !== 'settings') return S[name]; const st = Object.assign({}, S.settings); SYNC_SKIP_SETTINGS.forEach((k) => delete st[k]); return st; }
    if (kind === 'k') return Store.get(name, undefined);
    return kind === 'v' ? Vault.data[name] : Vault.data.classes[name];
  },
  inVault: (u) => u.startsWith('v.') || u.startsWith('vc.'),
  /* Nur mit offenem Notenbuch aus dem echten Speicher: ein leerer Ersatzspeicher darf nie etwas online löschen */
  vaultOk() { return Vault.open() && !Vault.notfall; },
  vergiss() { [this.meta, this.hash, this.chg, this.vv].forEach((o) => { for (const u in o) if (this.inVault(u)) delete o[u]; }); this.saveMeta(); },
  /* Abgleich-Schritte laufen nacheinander, nie gleichzeitig */
  run(fn) { const p = this.lock.then(fn); this.lock = p.catch(() => {}); return p; },
  kick(ms = 1500) { if (!this.on) return; clearTimeout(this.kickT); this.kickT = setTimeout(() => this.scan(), ms); },
  /* Erst das Notenbuch sichern, dann den Stand merken */
  async fest() { if (Vault.offen) await Vault.flush(); else await Vault.chain; if (!Vault.offen) this.saveMeta(); },
  /* Zeitmarke eines neuen Standes: steigend und auf jedem Gerät anders, auch in derselben Millisekunde */
  marke(vor) { const n = 97, platz = parseInt(this.h32(this.dev), 36) % n, t = Math.max(Date.now(), (vor || 0) + 1); return t + ((platz - t % n) + n) % n; },
  /* Verzeichnis neu laden; was die ständige Verbindung inzwischen meldet, gilt */
  async index() {
    const L = this.strom = [];
    try {
      const r = await fetch(this.url('/i')); if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'regeln' : 'http ' + r.status);
      this.idx = (await r.json()) || {}; L.forEach((x) => this.melde(...x));
    } finally { if (this.strom === L) this.strom = null; }
  },
  melde(ganz, p, d) {
    if (!p) { if (ganz) this.idx = Object.assign({}, d || {}); else Object.assign(this.idx, d || {}); }
    else if (!p.includes('/')) { if (d == null) delete this.idx[p]; else this.idx[p] = d; }
  },
  saveMeta() { Store.set('sync.meta', this.meta); Store.set('sync.h', this.hash); Store.set('sync.chg', this.chg); Store.set('sync.vv', this.vv); },
  /* nicht mitten ins Tippen hinein ändern */
  tippt() { return !!(document.querySelector('.modal-back') || (document.activeElement && document.activeElement.matches('input,textarea,[contenteditable]'))); },
  later() { clearTimeout(this.pullT); this.pullT = setTimeout(() => this.pull(), 2500); },
  want() { return Object.keys(this.idx).filter((k) => { const u = this.uk(k); return this.idx[k] !== (this.meta[u] || 0) && (!this.inVault(u) || this.vaultOk()); }); },
  /* Geänderte Einheiten: [Name, JSON oder undefined (gelöscht), Prüfsumme] */
  async dirty() {
    const L = [], U = await this.units(), now = Date.now(), docs = await DB.real();
    for (const [u, j] of U) {
      const hh = this.h32(j);
      if (this.hash[u] === hh) { delete this.chg[u]; if (!this.vv[u] && this.meta[u]) await this.merken(u, Object.assign({ t: this.meta[u] }, u.startsWith('d.') ? {} : await this.seal(j)), {}); continue; }
      if (!this.chg[u] || this.chg[u][0] !== hh) this.chg[u] = [hh, now];
      L.push([u, j, hh]);
    }
    for (const u in this.hash) {
      if (U.has(u) || (this.inVault(u) && !this.vaultOk()) || (u.startsWith('d.') && !docs)) continue;
      if (!this.chg[u] || this.chg[u][0] !== 'weg') this.chg[u] = ['weg', now];
      L.push([u, undefined, 'weg']);
    }
    Store.set('sync.chg', this.chg); return L;
  },
  /* Geänderte Einheiten finden und hochladen */
  scan() { return this.run(() => this.scanNow()); },
  async scanNow() {
    if (!this.on) return;
    try {
      let L = await this.dirty();
      if (!L.length) { await this.fest(); if (this.es && this.es.readyState === 1) this.ok(); return; }
      /* Erst nachsehen, ob ein anderes Gerät inzwischen etwas geändert hat, und das hier einarbeiten */
      await this.index();
      const want = this.want(); if (want.length) { if (this.tippt()) this.later(); else { await this.pullNow(want); L = await this.dirty(); } }
      const up = {}, P = [];
      for (const [u, j, hh] of L) {
        const k = this.fk(u); if (this.idx[k] && this.idx[k] !== this.meta[u]) continue;
        if (j && j.length > this.MAX) { this.err = 'Ein Eintrag ist zu groß für den Abgleich.'; continue; }
        const t = this.marke(this.idx[k]), vv = Object.assign({}, this.vv[u]); vv[this.dev] = Math.max((vv[this.dev] || 0) + 1, Date.now());
        const rec = Object.assign({ t, by: this.dev, e: (this.chg[u] || [])[1] || t, vv }, j === undefined ? { del: 1 } : await this.seal(j));
        up['u/' + k] = rec; up['i/' + k] = t; P.push([u, rec, hh]);
      }
      if (P.length) {
        /* Das Verzeichnis gilt schon vor dem Senden: Kommt gleich danach ein anderes Gerät, darf dessen Meldung nicht verloren gehen */
        const vor = P.map(([u, rec]) => { const k = this.fk(u), a = this.idx[k]; this.idx[k] = rec.t; return [k, a, rec.t]; });
        try {
          const r = await fetch(this.url(), { method: 'PATCH', body: JSON.stringify(up) });
          if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'regeln' : 'http ' + r.status);
        } catch (e) { vor.forEach(([k, a, t]) => { if (this.idx[k] !== t) return; if (a === undefined) delete this.idx[k]; else this.idx[k] = a; }); throw e; }
        for (const [u, rec, hh] of P) {
          this.meta[u] = rec.t; if (rec.del) delete this.hash[u]; else this.hash[u] = hh;
          if (this.chg[u] && this.chg[u][0] === hh) delete this.chg[u];
          await this.merken(u, rec, rec.vv);
        }
      }
      await this.fest(); this.ok();
    } catch (e) { this.fail(e); }
  },
  /* Einen abgeglichenen Stand festhalten (Tafelbilder ohne Inhalt, dort gilt immer der spätere Stand) */
  async merken(u, rec, vv) {
    this.vv[u] = vv; const d = u.startsWith('d.');
    await SyncAlt.add(u, { t: rec.t, e: rec.e || rec.t, vv: rec.vv || vv, iv: d ? '' : rec.iv || '', ct: d ? '' : rec.ct || '', del: rec.del ? 1 : 0 });
  },
  ok() { this.err = ''; this.lastOk = Date.now(); Store.set('sync.last', this.lastOk); bus.emit('sync'); },
  fail(e) { this.err = e && e.message === 'regeln' ? 'Der Online-Speicher lässt den Abgleich noch nicht zu (Regeln).' : navigator.onLine === false ? 'Kein Internet. Es geht weiter, sobald das Gerät wieder online ist.' : 'Abgleich gerade nicht möglich.'; bus.emit('sync'); },
  /* Neue Stände der anderen Geräte holen; neu = Gerät wird gerade verbunden, der Stand online gilt */
  async pull(neu) {
    if (!this.on || !this.want().length) return;
    if (!neu && this.tippt()) { this.later(); return; }
    await this.run(async () => { const W = this.want(); if (!W.length) return; try { await this.pullNow(W, neu); } catch (e) { this.fail(e); } });
  },
  async pullNow(want, neu) {
    const Z = { changed: false, docs: false, vaultCh: false, again: false, done: [] };
    /* Bricht die Verbindung mittendrin ab, gilt das schon Geholte trotzdem */
    try { await this.hole(want, neu, Z); } finally { await this.geholt(Z); }
  },
  async hole(want, neu, Z) {
    for (const k of want) {
      const u = this.uk(k); if (this.inVault(u) && !this.vaultOk()) continue;
      const r = await fetch(this.url('/u/' + k)); if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'regeln' : 'http ' + r.status);
      const rec = await r.json();
      if (!rec) { this.meta[u] = this.idx[k]; continue; }
      this.idx[k] = rec.t; if (rec.t === this.meta[u]) continue;
      let dort; if (!rec.del) { try { dort = await this.open(rec); } catch (e) { this.err = 'Ein Eintrag ließ sich nicht entschlüsseln.'; continue; } }
      /* Letzter gemeinsamer Stand: der jüngste hier gemerkte, der im neuen enthalten ist. Stände früherer Fassungen zählen nicht mit,
         ebenso wenig ein Stand, der beim Schließen der App schon gemerkt, aber noch nicht im Notenbuch gespeichert war. */
      const alle = neu || !this.meta[u] ? [] : await SyncAlt.get(u), bis = alle.map((x) => x.t).lastIndexOf(this.meta[u]), alt = bis < 0 ? alle.filter((x) => x.t <= this.meta[u]) : alle.slice(0, bis + 1), mein = alt.find((x) => x.t === this.meta[u]), g = rec.vv ? alt.filter((x) => syncIn(x.vv, rec.vv)).pop() : mein;
      const getrennt = !!rec.vv && !!this.vv[u] && !syncIn(this.vv[u], rec.vv);
      let basis; if (g && !g.del && g.ct) { try { basis = await this.open(g); } catch (e) { /* dann ohne gemeinsamen Stand */ } }
      const doc = u.startsWith('d.'), dj = doc ? await this.json(u) : null;
      /* Ab hier ohne Warten, damit keine Eingabe dazwischenkommt */
      const v0 = doc ? undefined : this.val(u), hj = doc ? dj : v0 === undefined ? undefined : JSON.stringify(v0), hh = hj === undefined ? 'weg' : this.h32(hj);
      const offen = hj === undefined ? this.hash[u] !== undefined : this.hash[u] !== hh;
      let res = dort, e = rec.e || rec.t;
      if (!neu && (offen || getrennt)) {
        const hier = hj === undefined ? undefined : JSON.parse(hj), meinE = offen ? (this.chg[u] && this.chg[u][0] === hh ? this.chg[u][1] : Date.now()) : (mein && mein.e) || this.meta[u], spaeter = meinE > e;
        res = doc ? (spaeter && hier !== undefined ? hier : dort) : syncMerge(basis, hier, dort, spaeter);
        if (u === 'v.entries' && res) res = syncEinmal(basis, hier, dort, res);
        e = Math.max(e, meinE);
      }
      const gleich = syncSame(res, dort); res = res === undefined ? undefined : JSON.parse(JSON.stringify(res));
      const p = this.apply(u, res, res === undefined); if (doc) await p;
      const nj = doc ? await this.json(u) : this.val(u) === undefined ? undefined : JSON.stringify(this.val(u)), nh = nj === undefined ? 'weg' : this.h32(nj);
      this.meta[u] = rec.t;
      const vv = Object.assign({}, rec.vv); for (const d in this.vv[u]) vv[d] = Math.max(vv[d] || 0, this.vv[u][d]);
      await this.merken(u, rec, vv);
      if (gleich) { if (nj === undefined) delete this.hash[u]; else this.hash[u] = nh; delete this.chg[u]; }
      else { this.hash[u] = ''; this.chg[u] = [nh, e]; Z.again = true; }
      Z.done.push(u); Z.changed = true; if (doc) Z.docs = true; if (this.inVault(u)) { Z.vaultCh = true; Vault.offen = true; }
    }
    this.ok();
  },
  async geholt({ changed, docs, vaultCh, again, done }) {
    await this.fest(); if (again) this.kick(300);
    if (changed) {
      if (vaultCh || done.includes('k.org')) Undo.neu();
      bus.emit('classes'); bus.emit('class'); bus.emit('data'); bus.emit('vault'); if (docs) bus.emit('docs'); if (done.includes('k.lp')) bus.emit('lp');
      Shell.applyTheme(); Shell.tick(); if (Mode.cur === 'mappe' && typeof Mappe !== 'undefined') Mappe.draw();
    }
  },
  apply(u, v, del) {
    const [kind] = u.split('.'), name = u.slice(kind.length + 1);
    if (kind === 's') {
      if (name === 'settings') { const keep = {}; SYNC_SKIP_SETTINGS.forEach((k) => { if (k in S.settings) keep[k] = S.settings[k]; }); S.settings = Object.assign({}, v || {}, keep); }
      else if (!del) S[name] = syncInto(S[name], v);
      if (!del) Store.set(name, S[name]);
    } else if (kind === 'k') { if (del) localStorage.removeItem('um.' + name); else { Store.set(name, v); if (SYNC_LEBT[name]) syncInto(SYNC_LEBT[name](), JSON.parse(JSON.stringify(v))); } }
    else if (kind === 'v') { if (del) delete Vault.data[name]; else Vault.data[name] = syncInto(Vault.data[name], v); }
    else if (kind === 'vc') { if (del) delete Vault.data.classes[name]; else Vault.data.classes[name] = syncInto(Vault.data.classes[name], v); }
    else if (kind === 'd') return this.applyDoc(name, v, del);
    return null;
  },
  async applyDoc(name, v, del) {
    if (del) await DB.del('docs', name); else await DB.put('docs', v);
    for (const id of ['tafel', 'mindmap']) { const b = toolById[id] && toolById[id].board; if (b && b.doc && b.doc.id === name && !b.action) { if (del) b.setDoc(b.blankDoc(), false); else b.setDoc(v, true); } }
  },
  /* Ständige Verbindung: der Server meldet neue Stände sofort */
  listen() {
    if (this.es) { this.es.close(); this.es = null; }
    if (!this.on || typeof EventSource === 'undefined') return;
    const es = new EventSource(this.url('/i')); this.es = es; this.lebt = Date.now();
    const take = (ev) => {
      if (this.es !== es) return; this.lebt = Date.now();
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (!m) return;
      const x = [ev.type === 'put', (m.path || '/').replace(/^\/+/, ''), m.data]; if (this.strom) this.strom.push(x);
      this.melde(...x); this.pull();
    };
    es.addEventListener('put', take); es.addEventListener('patch', take);
    es.addEventListener('keep-alive', () => { this.lebt = Date.now(); });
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
    /* Vor dem Verbinden den eigenen Stand sichern (Sicherung → Gesicherte Stände) */
    if (!first && S.classes.length) await AutoBk.run(true);
    this.space = space; this.key = null; Store.set('sync.space', space); Store.set('sync.k', raw);
    this.idx = idx; this.meta = {}; this.hash = {}; this.chg = {}; this.vv = {}; await SyncAlt.clear();
    if (!first) await this.pull(true);
    this.saveMeta(); await this.scan(); this.listen();
  },
  off() { if (this.es) this.es.close(); this.es = null; this.space = ''; this.key = null; ['sync.space', 'sync.k', 'sync.meta', 'sync.h', 'sync.chg', 'sync.vv', 'sync.last'].forEach((k) => localStorage.removeItem('um.' + k)); this.meta = {}; this.hash = {}; this.chg = {}; this.vv = {}; this.idx = {}; SyncAlt.clear(); bus.emit('sync'); },
  start() {
    window.addEventListener('online', () => { if (this.on) { this.listen(); this.kick(500); } });
    document.addEventListener('visibilitychange', () => { if (!this.on) return; if (document.hidden) { clearTimeout(this.kickT); Vault.flush().then(() => this.scan()); } else { this.listen(); this.kick(800); } });
    /* Im Ruhezustand stirbt die Verbindung oft unbemerkt: kommt länger kein Lebenszeichen (sonst alle 30 s), neu verbinden */
    setInterval(() => { if (this.on && !document.hidden && navigator.onLine !== false && Date.now() - this.lebt > 100000) this.listen(); }, 30000);
    bus.on('vault', () => { if (this.on && Vault.open()) { this.pull(); this.kick(); } });
    if (this.on) { this.listen(); this.kick(4000); }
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
  const when = () => {
    if (!Sync.lastOk) return 'Noch nicht abgeglichen';
    const t = new Date(Sync.lastOk), d = t.toLocaleDateString('sv-SE');
    return (d === isoToday() ? 'Heute' : fmtLong(d)) + ', ' + t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  };
  const card = h('div', { class: 'ios-page-in sync-card' });
  const draw = () => {
    if (!card.isConnected && card.childElementCount) return;
    const tg = toggle('Abgleich', Sync.on, async (v) => {
      if (v) await syncSetupDialog();
      else if (await Dialog.confirm('Den Abgleich auf diesem Gerät ausschalten? Die Daten hier bleiben erhalten.', 'Ausschalten', true)) Sync.off();
      draw();
    }, 'syncOn');
    card.replaceChildren(iosSec('iPad und Macs', [iosRow(tg), ...(Sync.on ? [
      iosRow(Sync.err ? 'Unterbrochen' : 'Zuletzt', h('span', { class: 'ir-v sync-st' + (Sync.err ? ' warn' : '') }, Sync.err || when())),
      iosRow('Jetzt abgleichen', null, { act: true, fn: () => { Sync.listen(); Sync.scan(); } })] : [])],
    'Alle Geräte bekommen dieselben Daten, Ende-zu-Ende-verschlüsselt. Präsentationen bleiben auf dem Gerät.'));
  };
  bus.on('sync', draw); draw();
  return card;
}
