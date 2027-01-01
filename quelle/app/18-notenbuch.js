/* ---------- Speicher für Noten und Schülerdaten ----------
   Ohne Passwort liegen die Daten lesbar in der Datenbank des Browsers auf diesem Gerät. Wer in den Einstellungen
   ein Passwort zuschaltet, bekommt sie verschlüsselt:
   AES-GCM 256 mit einem Schlüssel aus dem Passwort (PBKDF2, SHA-256). Ohne Passwort ist nichts lesbar,
   auch nicht in der Sicherungsdatei. Das Passwort selbst wird nirgends gespeichert. */
const b64e = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = (str) => { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const Vault = {
  rec: null, key: null, data: null, loaded: false, notfall: false, /* notfall: kein echter Gerätespeicher, Daten nur vorübergehend */ saveT: 0, chain: Promise.resolve(), lastAct: Date.now(), hiddenAt: 0, ITER: 400000,
  blank() { return { v: 1, classes: {}, entries: [], rem: [], mappe: {}, briefe: [] }; },
  ok() { return !!(window.crypto && crypto.subtle && window.TextEncoder); },
  /* Standard: ohne Passwort, gespeichert nur auf diesem Gerät. Ein Passwort lässt sich in den Einstellungen zuschalten. */
  async load(leer) {
    try { this.rec = (await DB.get('vault', 'main')) || null; this.notfall = !(await DB.real()); } catch (e) { this.rec = null; this.notfall = true; }
    /* Der Speicher ist weg, obwohl schon abgeglichen wurde: alles neu holen statt online zu löschen */
    if (!this.rec && !leer && !this.notfall) Sync.vergiss();
    if (!this.rec) { this.data = this.blank(); this.rec = { id: 'main', v: 1, plain: true }; await this.flush(); }
    else if (this.rec.plain) this.data = Object.assign(this.blank(), this.rec.data || {});
    this.loaded = true; bus.emit('vault');
  },
  isEnc() { return !!(this.rec && !this.rec.plain); },
  open() { return !!this.data; },
  async derive(pw, salt, iter) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async seal(obj, key, salt, iter) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    return { id: 'main', v: 1, salt, iter, iv, ct, updated: Date.now() };
  },
  /* Passwortschutz einschalten: die vorhandenen Daten werden verschlüsselt */
  async enablePw(pw) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), key = await this.derive(pw, salt, this.ITER), data = this.data || this.blank();
    const rec = await this.seal(data, key, salt, this.ITER);
    await DB.put('vault', rec); this.rec = rec; this.key = key; this.data = data; S.settings.pwMode = 'an'; save('settings'); this.touch(); bus.emit('vault');
  },
  async disablePw() { if (!this.data) throw new Error('zu'); this.key = null; this.rec = { id: 'main', v: 1, plain: true }; S.settings.pwMode = 'aus'; save('settings'); await this.flush(); bus.emit('vault'); },
  async unlock(pw) {
    const r = this.rec; if (!r || r.plain) return;
    const key = await this.derive(pw, new Uint8Array(r.salt), r.iter);
    let plain;
    try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(r.iv) }, key, r.ct); } catch (e) { throw new Error('passwort'); }
    this.key = key; this.data = Object.assign(this.blank(), JSON.parse(new TextDecoder().decode(plain))); this.touch();
    if (S.settings.pwMode !== 'an') { await this.disablePw(); toast('Der Passwortschutz ist jetzt ausgeschaltet.'); return; }
    bus.emit('vault');
  },
  lock(silent) { if (!this.data || !this.isEnc()) return; clearTimeout(this.saveT); this.flush(); this.data = null; this.key = null; if (!silent) toast('Notenbuch gesperrt'); bus.emit('vault'); },
  save() { if (!this.data) return; clearTimeout(this.saveT); this.saveT = setTimeout(() => this.flush(), 500); Undo.record(); },
  flush() {
    if (!this.data) return this.chain;
    const data = JSON.parse(JSON.stringify(this.data)), key = this.key, r = this.rec;
    this.chain = this.chain.then(async () => {
      let rec;
      if (!r || r.plain || !key) rec = { id: 'main', v: 1, plain: true, data, updated: Date.now() };
      else rec = await this.seal(data, key, new Uint8Array(r.salt), r.iter);
      await DB.put('vault', rec); this.rec = rec; if (syncKick) syncKick();
    }).catch(() => toast('Speichern nicht möglich: Der Gerätespeicher ist voll oder gesperrt.'));
    return this.chain;
  },
  async changePw(oldPw, newPw) {
    const r = this.rec, key0 = await this.derive(oldPw, new Uint8Array(r.salt), r.iter);
    try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(r.iv) }, key0, r.ct); } catch (e) { throw new Error('passwort'); }
    if (!this.data) throw new Error('zu');
    const salt = crypto.getRandomValues(new Uint8Array(16)), key = await this.derive(newPw, salt, this.ITER);
    const rec = await this.seal(this.data, key, salt, this.ITER); await DB.put('vault', rec); this.rec = rec; this.key = key;
  },
  async reset() { clearTimeout(this.saveT); await DB.del('vault', 'main'); this.rec = null; this.data = null; this.key = null; S.settings.pwMode = 'aus'; save('settings'); await this.load(true); },
  touch() { this.lastAct = Date.now(); },
  exportRec() { const r = this.rec; if (!r) return null; if (r.plain) return this.data ? { v: 1, plain: true, data: this.data } : null; return { v: 1, salt: b64e(r.salt), iter: r.iter, iv: b64e(r.iv), ct: b64e(r.ct), updated: r.updated }; },
  async importRec(x) {
    if (!x) return;
    clearTimeout(this.saveT); this.key = null;
    if (x.plain) { this.data = Object.assign(this.blank(), x.data || {}); this.rec = { id: 'main', v: 1, plain: true }; await this.flush(); bus.emit('vault'); return; }
    if (!x.ct) return;
    const rec = { id: 'main', v: 1, salt: b64d(x.salt), iter: x.iter, iv: b64d(x.iv), ct: b64d(x.ct).buffer, updated: x.updated || Date.now() };
    await DB.put('vault', rec); this.rec = rec; this.data = null; bus.emit('vault');
  },
  cls(cid) { const d = this.data; if (!d.classes[cid]) d.classes[cid] = { faecher: [], bew: [], avsv: {}, kdb: null }; return d.classes[cid]; },
};
/* Sperre nach Untätigkeit oder wenn die App länger im Hintergrund war */
function lockMinutes() { const v = S.settings.lockMin; return v == null ? 15 : v; }
document.addEventListener('pointerdown', () => Vault.touch(), true);
document.addEventListener('keydown', () => Vault.touch(), true);
setInterval(() => { const m = lockMinutes(); if (m && Vault.isEnc() && Vault.open() && Date.now() - Vault.lastAct > m * 60000) Vault.lock(); }, 15000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { Vault.hiddenAt = Date.now(); Vault.flush(); return; }
  const m = lockMinutes(); if (m && Vault.isEnc() && Vault.open() && Vault.hiddenAt && Date.now() - Vault.hiddenAt > m * 60000) Vault.lock(true);
});

/* Sperrbildschirm: zeigt Anmeldung oder Einrichtung, solange der Tresor zu ist */
function vaultGate(title) {
  const box = h('div', { class: 'gate' });
  if (!Vault.loaded || !Vault.isEnc()) { box.append(h('p', { class: 'hint' }, 'Wird geladen …')); return box; }
  if (!Vault.ok()) { box.append(emptyState('lock', 'Verschlüsselung nicht verfügbar', 'Dieser Browser bietet hier keine Verschlüsselung an. Bitte die App über ihre https-Adresse öffnen.')); return box; }
  const pw = h('input', { class: 'inp big', type: 'password', id: 'vaultPw', autocomplete: 'current-password', placeholder: 'Passwort', 'aria-label': 'Passwort' });
  const err = h('p', { class: 'gate-err', role: 'alert' });
  const go = h('button', { type: 'button', class: 'btn primary big' }, 'Entsperren');
  const run = async () => { if (!pw.value) return; go.disabled = true; go.textContent = 'Einen Moment …'; err.textContent = ''; try { await Vault.unlock(pw.value); } catch (e) { err.textContent = e.message === 'passwort' ? 'Das Passwort stimmt nicht.' : 'Die Daten konnten nicht geöffnet werden.'; go.disabled = false; go.textContent = 'Entsperren'; pw.select(); } };
  go.onclick = run; pw.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  box.append(h('div', { class: 'gate-card' }, icon('lock', 40), h('h2', title + ' ist gesperrt'),
    h('p', { class: 'hint' }, S.settings.pwMode === 'an' ? 'Noten und Schülerdaten sind mit einem Passwort geschützt.' : 'Die Daten wurden vorher mit einem Passwort gesichert. Gib es einmal ein, danach öffnet sich das Notenbuch ohne Passwort.'), pw, go, err,
    h('button', { type: 'button', class: 'btn small', onclick: async () => {
      if (!(await Dialog.confirm('Das gesperrte Notenbuch auf diesem Gerät löschen und ohne Passwort neu beginnen? Klassenlisten, Stundenplan und alles andere bleiben. Alle Noten und Einträge im Notenbuch gingen dabei verloren.', 'Löschen und neu beginnen', true))) return;
      await Vault.reset(); toast('Neu begonnen. Das Notenbuch öffnet sich jetzt ohne Passwort.');
    } }, 'Passwort vergessen? Neu beginnen')));
  setTimeout(() => { if (pw.isConnected && !document.querySelector('.modal-back')) pw.focus(); }, 60);
  return box;
}

/* ---------- Notenbuch: Noten, Hausaufgaben, Material, Fehlzeiten, Notizen ---------- */
const fold = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const NB_PRESET = { haupt: { s: 60, m: 40, f: 0 }, neben: { s: 40, m: 50, f: 10 }, gus: { s: 40, m: 60, f: 0 } };
const NB_TYP = { ha: 'Hausaufgabe', mat: 'Material', fz: 'Fehlt', vsp: 'Verspätet', notiz: 'Notiz', vorfall: 'Vorfall', lob: 'Lob' };
const NB_GOOD = 2.3, NB_BAD = 4.2;
function nbPreset(name) { const n = fold(name); if (/^(mathe|mathematik|deutsch|englisch|ma|de|en)$/.test(n) || /^mathe/.test(n)) return 'haupt'; if (/gesundheit|^gus$|^g ?& ?s$/.test(n)) return 'gus'; return 'neben'; }
function parseGrade(raw) {
  const s = String(raw || '').trim().replace(/\s+/g, '').replace('.', ',');
  if (!s) return null;
  let m = /^([1-6])([+-]?)$/.exec(s);
  if (m) { const n = +m[1], v = m[2] === '+' ? n - 0.3 : m[2] === '-' ? n + 0.3 : n; if (v < 0.7 || v > 6) return null; return { raw: m[1] + m[2], v }; }
  m = /^([0-6]),(\d{1,2})$/.exec(s);
  if (m) { const v = parseFloat(m[1] + '.' + m[2]); if (v < 0.7 || v > 6) return null; return { raw: s, v }; }
  return null;
}
function gradeFromNum(v) {
  if (!(v > 0)) return null; const n = Math.round(v);
  if (Math.abs(v - n) < 0.02) return String(n);
  for (let k = 1; k <= 6; k++) { if (Math.abs(v - (k - 0.3)) < 0.04 && k > 1) return k + '+'; if (Math.abs(v - (k + 0.3)) < 0.04 && k < 6) return k + '-'; }
  if (Math.abs(v - 0.7) < 0.04) return '1+';
  return String(Math.round(v * 100) / 100).replace('.', ',');
}
/* Schnitt mit zwei Stellen. Die Grenze zur nächsten Note wird nie durch das Runden erreicht: 2,496 steht als 2,49 da, nicht als 2,50 */
const fmtG = (v) => { if (v == null || isNaN(v)) return ''; const r = Math.round(v * 100), g = Math.floor(v) * 100 + 50; return ((r >= g && v * 100 < g - 1e-6 ? g - 1 : r) / 100).toFixed(2).replace('.', ','); };
const gradeTone = (v) => (v == null ? '' : v <= NB_GOOD ? 'good' : v >= NB_BAD ? 'bad' : '');
const isoToday = () => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const fmtD = (iso) => (iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' : '');
const inP = (iso, P) => !!iso && iso >= P.a && iso < P.b;
/* Durchschnitt einer Kategorie und Zeugnisnote nach Gewichtung; eine fehlende fachspezifische Note zählt zum Mündlichen */
/* Schnitt je Kategorie und gewichteter Gesamtschnitt z im Zeitraum P (die Zeugnisnote rechnet nbCalc) */
function nbSchnitt(C, F, sid, P) {
  const K = nbKats(F, C), out = {};
  K.forEach((k) => {
    let sw = 0, sg = 0;
    C.bew.forEach((b) => { if (b.fid !== F.id || b.kat !== k.id || !inP(b.d, P)) return; const g = parseGrade(b.n[sid]); if (!g) return; const w = b.g > 0 ? b.g : 1; sw += g.v * w; sg += w; });
    out[k.id] = sg ? sw / sg : null;
  });
  const w = {}; K.forEach((k) => { w[k.id] = k.w || 0; });
  K.forEach((k) => { if (out[k.id] == null && w[k.id] && k.fb && w[k.fb] != null) { w[k.fb] += w[k.id]; w[k.id] = 0; } });
  let tw = 0, ts = 0; K.forEach((k) => { if (out[k.id] != null && w[k.id] > 0) { tw += w[k.id]; ts += out[k.id] * w[k.id]; } });
  out.z = tw ? ts / tw : null;
  return out;
}
function nbFachForLesson(C) {
  const li = lessonInfo(), want = li.cur && li.cur.cell && li.cur.cell.fach ? fold(li.cur.cell.fach) : '';
  if (want) { const hit = C.faecher.find((F) => { const n = fold(F.name); return n === want || (want.length >= 3 && (n.startsWith(want) || want.startsWith(n))); }); if (hit) return hit.id; }
  return null;
}
/* Note antippen: 1 bis 6, darüber mit Plus, darunter mit Minus. steps = {go(d) → {title, sub, cur} | null, set(note), pos}:
   dann bleibt das Feld offen und zeigt nach jeder Note das nächste Kind */
function gradePicker(title, current, steps) {
  let who = steps ? steps.go(0) : { title, sub: '', cur: current }, busy = false;
  const box = h('div', { class: 'gp-box', tabindex: '-1', 'data-focus': '' });
  const close = (v) => { const m = box.closest('.modal'); if (m) m._close(v); };
  const show = (d) => { const n = steps && steps.go(d); if (n) { who = n; draw(); } return !!n; };
  const pick = (v) => {
    if (busy) return;
    if (!steps) { close(v); return; }
    steps.set(v); who.cur = v; draw();
    if (v) { busy = true; setTimeout(() => { busy = false; if (box.isConnected && !show(1)) close(null); }, 260); }
  };
  const draw = () => {
    const btn = (r, voll) => h('button', { type: 'button', class: 'gp-btn' + (voll ? ' voll' : '') + (who.cur === r ? ' on' : ''), 'aria-pressed': String(who.cur === r), onclick: () => pick(r) }, r.replace('-', '−'));
    const N6 = [1, 2, 3, 4, 5, 6], own = who.cur && !/^[1-6][+-]?$/.test(who.cur) ? who.cur : '';
    const inp = h('input', { class: 'inp', value: own, placeholder: 'Andere Note, z. B. 2,5', 'aria-label': 'Andere Note', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done' });
    inp.addEventListener('change', () => { const x = inp.value.trim(); if (!x) return; const g = parseGrade(x); if (g) pick(g.raw); else { toast('Bitte eine Note von 1 bis 6 eingeben, z. B. 2,5 oder 3-.'); inp.value = own; } });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    const go = (d, ic, l, off) => h('button', { type: 'button', class: 'gp-go', 'aria-label': l, title: l, disabled: off || null, onclick: () => show(d) }, icon(ic, 20));
    box.replaceChildren(
      ...(steps ? [h('div', { class: 'gp-who' }, go(-1, 'back', 'Vorheriges Kind', who.first), h('div', h('b', who.title), who.sub ? h('small', who.sub) : null), go(1, 'right', 'Nächstes Kind', who.last))] : []),
      h('div', { class: 'gp' }, N6.map((n) => (parseGrade(n + '+') && n < 6 ? btn(n + '+') : h('span'))), N6.map((n) => btn(String(n), true)), N6.map((n) => (n < 6 ? btn(n + '-') : h('span')))),
      h('div', { class: 'ios-group gp-more' }, h('div', { class: 'wg-row if-row' }, inp, who.cur ? h('button', { type: 'button', class: 'gp-del', onclick: () => pick('') }, 'Löschen') : null)));
  };
  draw();
  return Dialog.open({ title: steps ? steps.head : title, sheet: true, body: box, buttons: steps ? [{ label: 'Fertig', value: null, primary: true }] : [{ label: 'Abbrechen', value: null }] }).then((v) => (v === undefined ? null : v));
}
const coarse = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };

registerTool({
  id: 'noten', name: 'Notenbuch', short: 'Noten', icon: 'grade', group: 'orga',
  create(root) {
    const st = Object.assign({ tab: 'erfassen', mode: 'ha', per: 'hj', fach: {}, sel: {} }, Store.get('nb.ui', {}));
    st.date = isoToday();
    const saveUi = () => Store.set('nb.ui', { tab: st.tab, mode: st.mode, per: st.per, fach: st.fach, sel: st.sel });
    const body = h('div', { class: 'nb-body' });
    this.openStudent = (cid, sid) => { st.tab = 'schueler'; st.sel[cid] = sid; saveUi(); draw(); };
    this.openTab = (t) => { st.tab = t; saveUi(); draw(); };
    this.editCol = (F, C, b, k) => editCol(F, C, b, k);
    this.editFach = (c, C, F) => editFach(c, C, F);
    this.addNote = () => { const c = curClass(), C = c && Vault.cls(c.id), F = C && C.faecher.find((x) => x.id === st.fach[c.id]); if (F) editCol(F, C, null, null); else kmNewBew(c, null); };
    this.setFach = (cid, fid, per) => { st.fach[cid] = fid; if (per) st.per = per; if (st.tab !== 'noten') st.tab = 'noten'; saveUi(); draw(); };
    const draw = () => {
      if (!Vault.open()) { body.replaceChildren(vaultGate('Das Notenbuch')); return; }
      const c = curClass();
      if (st.tab === 'erfassen' || st.tab === 'import') st.tab = 'noten'; const tabs = st.tab === 'noten' ? null : h('button', { type: 'button', class: 'btn small', onclick: () => { if (st.tab === 'schueler' && typeof Mappe !== 'undefined') { Mappe.stud = null; Mappe.open('schueler'); } else { st.tab = 'noten'; saveUi(); draw(); } } }, icon('back', 18), st.tab === 'schueler' ? 'Alle Schüler' : 'Zu den Noten');
      const perSeg = () => seg([['hj', nbPeriod('hj').label], ['sj', 'Schuljahr']], st.per, (v) => { st.per = v; saveUi(); draw(); });
      const head = h('div', { class: 'row between wrap nb-head' }, tabs, h('div', { class: 'row' },
        st.tab === 'schueler' ? perSeg() : null,
        Vault.isEnc() ? h('button', { type: 'button', class: 'btn small', onclick: () => Vault.lock() }, icon('lock', 18), 'Sperren') : null));
      if (st.tab === 'import') { body.replaceChildren(head, viewImport()); return; }
      if (!c) { body.replaceChildren(head, h('section', { class: 'card' }, emptyState('klassen', 'Keine Klasse gewählt', 'Oben eine Klasse wählen.'))); return; }
      if (!c.students.length) { body.replaceChildren(head, h('section', { class: 'card' }, emptyState('klassen', 'Die Klasse ' + c.name + ' hat noch keine Namen', 'Namen in den Klassenlisten eintragen.', h('button', { type: 'button', class: 'btn', onclick: () => Shell.show('klassen') }, 'Zu den Klassenlisten'), h('button', { type: 'button', class: 'btn primary', onclick: () => { st.tab = 'import'; draw(); } }, 'Klassenmappe einlesen')))); return; }
      const C = Vault.cls(c.id);
      if (st.tab === 'noten') {
        /* Nach dem Eintragen an derselben Stelle bleiben */
        const old = body.querySelector('.nb-table-wrap'), key = c.id + '|' + st.per, pos = old && [old.dataset.key, old.scrollTop, old.scrollLeft], v = viewNoten(c, C, perSeg()), w = v.querySelector('.nb-table-wrap');
        body.replaceChildren(...(Vault.isEnc() ? [head] : []), v);
        if (w) { w.dataset.key = key + '|' + st.fach[c.id]; if (pos && pos[0] === w.dataset.key) { w.scrollTop = pos[1]; w.scrollLeft = pos[2]; } }
        return;
      }
      body.replaceChildren(head, st.tab === 'erfassen' ? viewErfassen(c, C) : viewSchueler(c, C));
    };
    const addFach = async (c, C) => {
      const name = await Dialog.prompt('Neues Fach für ' + c.name, '', { placeholder: 'z. B. Mathematik' });
      if (!name || !name.trim()) return null;
      const ex = C.faecher.find((F) => fold(F.name) === fold(name.trim())); if (ex) return ex.id;
      const F = { id: uid(), name: name.trim(), w: Object.assign({}, NB_PRESET[nbPreset(name)]) }; nbKats(F, C); C.faecher.push(F); Vault.save(); return F.id;
    };
    const fachSel = (c, C, onchange) => {
      let fid = st.fach[c.id]; if (!C.faecher.find((F) => F.id === fid)) fid = nbFachForLesson(C) || (C.faecher[0] && C.faecher[0].id) || null; st.fach[c.id] = fid;
      return h('div', { class: 'chips nb-faecher' }, C.faecher.map((F) => h('button', { type: 'button', class: 'chip fach-chip' + (F.id === fid ? ' on' : ''), style: `--fc:${fachColor(F.name)}`, onclick: () => { st.fach[c.id] = F.id; saveUi(); onchange(); } }, h('i', { class: 'fach-dot' }), F.name)),
        h('button', { type: 'button', class: 'chip dashed', onclick: async () => { const id = await addFach(c, C); if (id) { st.fach[c.id] = id; saveUi(); onchange(); } } }, '+ Fach'));
    };
    /* ----- Erfassen in der Stunde ----- */
    const viewErfassen = (c, C) => {
      const chips = fachSel(c, C, draw), fid = st.fach[c.id], F = C.faecher.find((x) => x.id === fid), P = nbPeriod('hj');
      const date = h('input', { class: 'inp small', type: 'date', id: 'nbDate', value: st.date, 'aria-label': 'Datum', onchange: (e) => { st.date = e.target.value || isoToday(); draw(); } });
      const modes = seg([['ha', 'Hausaufgabe'], ['mat', 'Material'], ['fz', 'Fehlt'], ['vsp', 'Verspätet'], ['m', 'Note']], st.mode, (v) => { st.mode = v; saveUi(); draw(); });
      const E = Vault.data.entries, mine = (sid, typ) => E.filter((e) => e.cid === c.id && e.sid === sid && e.typ === typ);
      const qK = F ? nbKats(F, C) : [], qKat = F ? (qK.find((k) => k.id === st.qkat) ? st.qkat : nbOralKat(F, C)) : 'm', qG = st.qg || 1;
      const mBew = F ? C.bew.find((b) => b.fid === F.id && b.kat === qKat && b.d === st.date && b.quick && (b.g || 1) === qG) : null;
      const tiles = c.students.map((s) => {
        let on = false, badge = '', sub = '';
        if (st.mode === 'm') { const g = mBew && mBew.n[s.id]; on = !!g; badge = g || ''; const z = F ? nbCalc(C, F, s.id, P) : null; sub = z && z[qKat] != null ? nbKat(F, qKat).kurz + ' Ø ' + fmtG(z[qKat]) : ''; }
        else { const all = mine(s.id, st.mode), today = all.filter((e) => e.d === st.date && (st.mode === 'fz' || st.mode === 'vsp' || !F || e.fach === F.name)); on = today.length > 0; const n = all.filter((e) => inP(e.d, P)).length; badge = n ? String(n) : ''; sub = n ? n + '× im Halbjahr' : ''; }
        return h('button', { type: 'button', class: 'nb-tile' + (on ? ' on' : '') + ' m-' + st.mode, 'aria-pressed': String(on), onclick: () => tap(s, on) }, h('b', s.name), sub ? h('small', sub) : null, badge ? h('span', { class: 'nb-badge' }, badge) : null);
      });
      const tap = async (s, on) => {
        if (st.mode !== 'fz' && st.mode !== 'vsp' && !F) { toast('Bitte zuerst ein Fach anlegen.'); return; }
        if (st.mode === 'm') {
          let b = mBew; const g = await gradePicker(nbKat(F, qKat).name + ' für ' + s.name + (qG !== 1 ? ' (' + gwLabel(qG) + ')' : ''), b ? b.n[s.id] : '');
          if (g == null) return;
          if (!b) { if (!g) return; b = { id: uid(), fid: F.id, kat: qKat, d: st.date, t: nbKat(F, qKat).name, g: qG, n: {}, quick: 1 }; C.bew.push(b); }
          if (g) b.n[s.id] = g; else delete b.n[s.id];
          if (!Object.keys(b.n).length) C.bew = C.bew.filter((x) => x !== b);
        } else if (on) {
          Vault.data.entries = E.filter((e) => !(e.cid === c.id && e.sid === s.id && e.typ === st.mode && e.d === st.date && (st.mode === 'fz' || st.mode === 'vsp' || !F || e.fach === F.name)));
        } else {
          E.push({ id: uid(), cid: c.id, sid: s.id, typ: st.mode, d: st.date, fach: st.mode === 'vsp' ? '' : F ? F.name : '', text: '', st: st.mode === 'fz' ? 'offen' : undefined });
          if (['ha', 'mat', 'vsp'].includes(st.mode)) setTimeout(() => Briefe.after(c, s, st.mode, F ? F.name : ''), 80);
        }
        Vault.save(); draw();
      };
      const dayN = {}; E.forEach((e) => { if (e.cid === c.id && e.d === st.date && ['ha', 'mat', 'fz', 'vsp'].includes(e.typ)) dayN[e.typ] = (dayN[e.typ] || 0) + 1; });
      const sum = Object.entries(dayN).map(([k, n]) => n + '× ' + NB_TYP[k]).join(' · ');
      return h('div', { class: 'nb-erfassen' },
        h('div', { class: 'row wrap' }, date, chips),
        h('div', { class: 'row wrap' }, modes),
        st.mode === 'm' && F ? h('div', { class: 'row wrap nb-qopts' }, seg(nbKats(F, C).map((k) => [k.id, k.kurz + ' ' + k.name]), qKat, (v) => { st.qkat = v; draw(); }), seg(NB_GW.map(([v, l]) => [String(v), '×' + l]).concat([['x', NB_GW.some((p) => p[0] === qG) ? 'Eigenes …' : gwLabel(qG)]]), NB_GW.some((p) => p[0] === qG) ? String(qG) : 'x', async (v) => { if (v === 'x') { const a = await Dialog.prompt('Eigenes Gewicht', String(qG), { placeholder: 'z. B. 8' }); const n = parseFloat(String(a || '').replace(',', '.')); if (n > 0) st.qg = n; } else st.qg = parseFloat(v); draw(); })) : null,
        !F && st.mode !== 'fz' && st.mode !== 'vsp' ? h('p', { class: 'hint' }, 'Für Hausaufgaben, Material und Noten braucht die Klasse ein Fach: oben auf „+ Fach“ tippen.') : null,
        h('div', { class: 'nb-grid' }, tiles),
        h('p', { class: 'hint' }, (sum ? 'Am ' + fmtD(st.date) + ': ' + sum + '. ' : '') + (st.mode === 'm' ? 'Antippen und Note wählen. Sie landet mit Datum, Kürzel und Gewicht in einer eigenen Spalte („' + (F ? nbKat(F, qKat).kurz : 'MÜ') + ' ' + fmtD(st.date) + (qG !== 1 ? ' ' + gwLabel(qG) : '') + '“).' : 'Antippen trägt ein, erneutes Antippen nimmt es zurück.')));
    };
    /* ----- Notentabelle ----- */
    const editFach = async (c, C, F) => {
      const name = h('input', { class: 'inp ef-plain', id: 'nbFName', value: F.name, 'aria-label': 'Name' });
      let farbe = fachColor(F.name);
      const kats = nbKats(F, C).map((k) => Object.assign({}, k)), out = h('div', { class: 'kat-sum' }), rows = h('div', { class: 'kat-rows' });
      const upd = () => {
        const t = kats.reduce((a, k) => a + (k.w || 0), 0);
        out.replaceChildren(h('div', { class: 'kat-bar' }, kats.map((k) => h('i', { style: `width:${t ? (k.w / t) * 100 : 0}%;background:${k.farbe}`, title: k.name }))), h('span', { class: 'kat-tot' + (t === 100 ? '' : ' warn') }, 'Zusammen ' + t + ' %'));
      };
      const drawRows = () => {
        rows.replaceChildren(...kats.map((k, i) => {
          const nm = h('input', { class: 'inp ef-plain', value: k.name, 'aria-label': 'Name der Kategorie', oninput: (e) => { k.name = e.target.value; } });
          const kz = h('input', { class: 'inp kat-kurz', value: k.kurz || '', maxlength: 4, placeholder: 'Kürzel', 'aria-label': 'Kürzel', oninput: (e) => { k.kurz = e.target.value.toUpperCase(); e.target.value = k.kurz; } });
          const sw = h('button', { type: 'button', class: 'kat-sw', style: `--c:${k.farbe}`, 'aria-label': 'Farbe für ' + k.name, onclick: async () => { let v = k.farbe; const ok = await Dialog.open({ title: 'Farbe für ' + (k.name || 'Kategorie'), body: colorPicker(v, (x) => { v = x; }, KAT_COLORS.concat(PASTELL.slice(0, 4))), buttons: [{ label: 'Abbrechen', value: false }, { label: 'Übernehmen', value: true, primary: true }] }); if (ok) { k.farbe = v; drawRows(); upd(); } } });
          const grip = h('span', { class: 'wg-grip', title: 'Ziehen zum Verschieben', 'aria-label': 'Verschieben' }, icon('lines', 22));
          const row = h('div', { class: 'wg-row kat-row' }, sw, nm, kz, stepper(k.w || 0, 0, 100, (v) => { k.w = v; upd(); }, (v) => v + ' %', { edit: true, unit: '%', step: 5, label: 'Anteil von ' + (k.name || 'Kategorie') + ' in Prozent' }),
            ibtn('trash', 'Kategorie entfernen', async () => { const n = C.bew.filter((b) => b.fid === F.id && b.kat === k.id).length; if (kats.length < 2) return toast('Mindestens eine Kategorie muss bleiben.'); if (n && !(await Dialog.confirm('In „' + k.name + '“ gibt es ' + n + ' Notenspalten. Sie wandern in „' + kats.find((x) => x !== k).name + '“.', 'Entfernen', true))) return; kats.splice(i, 1); drawRows(); upd(); }), grip);
          /* Reihenfolge frei wählbar: so erscheinen die Kategorien auch in Notentabelle und Schülerblatt */
          dragReorder(grip, row, { axis: 'y', items: () => [...rows.querySelectorAll('.kat-row')], drop: (from, to) => { moveIn(kats, from, to); drawRows(); upd(); } });
          return row;
        }), h('button', { type: 'button', class: 'wg-row ff-add ef-addkat', onclick: () => { kats.push({ id: uid(), name: 'Neue Kategorie', kurz: '', farbe: KAT_COLORS[kats.length % KAT_COLORS.length], w: 0 }); drawRows(); upd(); } }, h('span', { class: 'ff-plus' }, icon('plus', 16)), h('span', { class: 'wg-name' }, 'Kategorie hinzufügen')));
      };
      const presets = h('div', { class: 'chips' }, KAT_PRESETS.map(([l, list]) => h('button', { type: 'button', class: 'chip', onclick: () => { list.forEach(([n, kz, w], i) => { if (kats[i]) Object.assign(kats[i], { name: n, kurz: kz, w }); else kats.push({ id: uid(), name: n, kurz: kz, farbe: KAT_COLORS[i % KAT_COLORS.length], w }); }); kats.slice(list.length).forEach((k) => { k.w = 0; }); drawRows(); upd(); } }, l)));
      const byShare = h('button', { type: 'button', class: 'ios-gh-btn', onclick: () => { kats.sort((x, y) => (y.w || 0) - (x.w || 0)); drawRows(); upd(); } }, 'Nach Anteil ordnen');
      rows.classList.add('ios-group');
      drawRows(); upd();
      const r = await Dialog.open({ title: 'Fach bearbeiten', wide: true, sheet: true, body: [h('div', { class: 'ef-box' },
        h('div', { class: 'ios-gh' }, 'Name'), h('div', { class: 'ios-group' }, h('div', { class: 'wg-row' }, name)),
        h('div', { class: 'ios-gh' }, 'Farbe, auch im Stundenplan'), h('div', { class: 'ios-group' }, h('div', { class: 'wg-row ef-color' }, colorPicker(farbe, (v) => { farbe = v; }))),
        h('div', { class: 'ios-gh' }, 'Vorlage'), h('div', { class: 'ios-group' }, h('div', { class: 'wg-row ef-presets' }, presets)),
        h('div', { class: 'ios-gh ef-gh' }, h('span', 'Notenverteilung'), byShare), rows, out)],
        buttons: [{ label: 'Fach löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }] });
      if (r === 'ok') {
        const old = F.name; F.name = name.value.trim() || F.name;
        kats.forEach((k) => { k.name = (k.name || '').trim() || 'Kategorie'; k.kurz = (k.kurz || '').trim() || k.name.slice(0, 2).toUpperCase(); });
        const keep = new Set(kats.map((k) => k.id)); C.bew.forEach((b) => { if (b.fid === F.id && !keep.has(b.kat)) b.kat = kats[0].id; });
        F.kats = kats; F.w = { s: 0, m: 0, f: 0 }; kats.forEach((k) => { if (k.id in F.w) F.w[k.id] = k.w; });
        if (fachColor(F.name) !== farbe || old !== F.name) setFachColor(F.name, farbe);
      } else if (r === 'del') { if (!(await Dialog.confirm('Das Fach „' + F.name + '“ mit allen Noten in ' + c.name + ' löschen? Es bleibt 30 Tage im Papierkorb.', 'Löschen', true))) return; trPut('fach', F.name + ' · ' + c.name, C.bew.filter((b) => b.fid === F.id).length + ' Bewertungen', { cid: c.id, F, bews: C.bew.filter((b) => b.fid === F.id) }, true); C.faecher = C.faecher.filter((x) => x !== F); C.bew = C.bew.filter((b) => b.fid !== F.id); }
      else return;
      Vault.save(); draw();
    };
    const editCol = async (F, C, b, katId) => {
      const K = nbKats(F, C), isNew = !b; b = b || { id: uid(), fid: F.id, kat: katId || K[0].id, d: isoToday(), t: '', g: 1, n: {} };
      const t = h('input', { class: 'inp', id: 'nbCT', value: b.t, placeholder: 'z. B. Klassenarbeit 2', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'nbCD', value: b.d });
      let kat = b.kat, g = b.g || 1;
      const kz = h('input', { class: 'inp kat-kurz', id: 'nbCK', value: b.kurz || '', maxlength: 4, placeholder: nbKat(F, kat).kurz, 'aria-label': 'Kürzel' });
      const gwOwn = h('input', { class: 'inp small', type: 'number', id: 'nbCGw', min: '0.1', max: '100', step: '0.5', inputmode: 'decimal', placeholder: '×', style: 'width:80px', value: NB_GW.some((p) => p[0] === g) ? '' : String(g) });
      const gwSeg = seg(NB_GW.map(([v, l]) => [String(v), '×' + l]), String(g), (v) => { g = parseFloat(v); gwOwn.value = ''; });
      gwOwn.addEventListener('input', () => { const v = parseFloat(String(gwOwn.value).replace(',', '.')); if (v > 0) { g = v; gwSeg.querySelectorAll('button').forEach((b) => b.classList.remove('on')); } });
      const r = await Dialog.open({ title: isNew ? 'Neue Notenspalte' : 'Notenspalte bearbeiten', body: [
        h('label', { class: 'field' }, h('span', 'Bezeichnung'), t),
        h('div', { class: 'field' }, h('span', 'Kategorie'), seg(K.map((k) => [k.id, k.name]), kat, (v) => { kat = v; kz.placeholder = nbKat(F, v).kurz; })),
        h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Datum'), d), h('label', { class: 'field' }, h('span', 'Kürzel'), kz), h('div', { class: 'field' }, h('span', 'Gewicht dieser Note'), h('div', { class: 'row wrap' }, gwSeg, h('label', { class: 'field inline' }, h('span', 'eigenes'), gwOwn)))),
        h('p', { class: 'hint' }, 'Das Gewicht gilt innerhalb der Kategorie. ×2 zählt doppelt, ×½ halb. Für mehr als ×5 ein eigenes Gewicht eintragen, z. B. 8.')],
        buttons: [isNew ? null : { label: 'Spalte löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: isNew ? 'Anlegen' : 'Speichern', value: 'ok', primary: true }].filter(Boolean) });
      if (r === 'ok') { b.kat = kat; b.t = t.value.trim() || nbKat(F, kat).name; b.kurz = kz.value.trim().toUpperCase() || undefined; b.d = d.value || isoToday(); b.g = g; delete b.quick; if (isNew) C.bew.push(b); }
      else if (r === 'del') { if (Object.keys(b.n).length && !(await Dialog.confirm('Die Spalte „' + b.t + '“ mit ' + Object.keys(b.n).length + ' Noten löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true))) return; if (Object.keys(b.n).length) trBew(C, b); C.bew = C.bew.filter((x) => x !== b); }
      else return;
      Vault.save(); draw();
    };
    const viewNoten = (c, C, per) => {
      const chips = fachSel(c, C, draw), fid = st.fach[c.id], F = C.faecher.find((x) => x.id === fid), P = nbPeriod(st.per);
      const bar = (...right) => h('div', { class: 'nb-bar' }, per, chips, h('div', { class: 'nb-bar-r' }, right,
        kmPick('Ansicht', [['faecher', 'Fächerliste'], ['tabelle', 'Notentabelle']], 'tabelle', (v) => { Store.set('km.nview', v); Mappe.drawMain(); })));
      if (!F) return h('div', { class: 'nb-noten' }, bar(), h('section', { class: 'card' }, emptyState('grade', 'Noch kein Fach', 'Lege ein Fach an.')));
      const K = nbKats(F, C), cols = {}; K.forEach((k) => { cols[k.id] = []; });
      C.bew.filter((b) => b.fid === F.id && inP(b.d, P)).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).forEach((b) => (cols[b.kat] = cols[b.kat] || []).push(b));
      const kats = K.filter((k) => cols[k.id].length || k.w > 0).map((k) => k.id);
      const addCol = (k) => editCol(F, C, null, k);
      const touch = coarse();
      /* Antippen: Notenfeld für dieses Kind, danach weiter in derselben Spalte. Die Zeile ist in der Tabelle markiert */
      const tapCell = (b, s0) => {
        const L = c.students; let i = L.indexOf(s0);
        const mark = () => { const R = body.querySelectorAll('.nb-table tbody tr'); R.forEach((r, k) => r.classList.toggle('nb-now', k === i)); if (R[i]) R[i].scrollIntoView({ block: 'nearest' }); };
        const info = () => ({ title: L[i].name, sub: (i + 1) + ' von ' + L.length, cur: b.n[L[i].id] || '', first: i === 0, last: i === L.length - 1 });
        const steps = { head: b.t || nbKat(F, b.kat).name, go: (d) => { if (!L[i + d]) return null; i += d; mark(); return info(); }, set: (v) => { if (v) b.n[L[i].id] = v; else delete b.n[L[i].id]; Vault.save(); draw(); mark(); } };
        mark(); gradePicker('', '', steps).then(() => body.querySelectorAll('.nb-now').forEach((r) => r.classList.remove('nb-now')));
      };
      const cell = (b, s) => {
        const raw = b.n[s.id] || '', g = parseGrade(raw);
        if (touch) return h('td', h('button', { type: 'button', class: 'nb-cell ' + gradeTone(g && g.v), 'aria-label': s.name + ', ' + b.t, onclick: () => tapCell(b, s) }, raw));
        const inp = h('input', { class: 'nb-in ' + gradeTone(g && g.v), value: raw, 'aria-label': s.name + ', ' + b.t, 'data-s': s.id, 'data-b': b.id, enterkeyhint: 'next', autocomplete: 'off', spellcheck: 'false' });
        inp.addEventListener('change', () => { const x = inp.value.trim(); if (!x) delete b.n[s.id]; else { const p = parseGrade(x); if (!p) { toast('„' + x + '“ ist keine Note. Beispiele: 2, 2-, 2,5'); inp.value = raw; return; } b.n[s.id] = p.raw; } Vault.save(); draw(); });
        /* Enter, Tab und Pfeile: weiter in derselben Spalte. Beim Verlassen wird neu gezeichnet, darum das Feld danach frisch suchen */
        inp.addEventListener('keydown', (e) => {
          if (!['Enter', 'Tab', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
          e.preventDefault(); const to = c.students[c.students.indexOf(s) + (e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? -1 : 1)]; inp.blur();
          const t = to && [...body.querySelectorAll('.nb-in')].find((x) => x.dataset.s === to.id && x.dataset.b === b.id); if (t) { t.focus(); t.select(); }
        });
        return h('td', inp);
      };
      const tw = K.reduce((a, k) => a + (k.w || 0), 0);
      /* Je Kategorie: Notenspalten, dann ihr Schnitt. Rechts daneben die Gesamtnote; die leere letzte Spalte nimmt den übrigen Platz */
      const kc = (k) => `--kc:${nbKat(F, k).farbe}`;
      const hr1 = h('tr', h('th', { rowspan: 2, class: 'nb-sticky' }, 'Name'), kats.map((k) => { const kk = nbKat(F, k); return h('th', { colspan: cols[k].length + 1, class: 'nb-grp', style: kc(k) }, h('span', { class: 'nb-grp-i' }, h('span', kk.name + ' ' + (tw ? Math.round((kk.w / tw) * 100) : 0) + ' %'), h('button', { type: 'button', class: 'nb-add', title: 'Neue Spalte: ' + kk.name, 'aria-label': 'Neue Spalte ' + kk.name, onclick: () => addCol(k) }, icon('plus', 16)))); }), h('th', { rowspan: 2, class: 'nb-z' }, 'Gesamt'), h('th', { rowspan: 2, class: 'nb-fill' }));
      const hr2 = h('tr', kats.map((k) => { const kk = nbKat(F, k); return [cols[k].map((b, i) => h('th', { class: 'nb-c' + (i ? '' : ' first'), style: kc(k) }, h('button', { type: 'button', class: 'nb-colh', title: 'Spalte bearbeiten', onclick: () => editCol(F, C, b) }, h('small', h('b', { class: 'nb-kurz' }, b.kurz || kk.kurz), ' ' + fmtD(b.d)), b.g && b.g !== 1 ? h('small', 'zählt ' + gwLabel(b.g)) : null, b.t && b.t !== kk.name ? h('span', b.t) : null))),
        h('th', { class: 'nb-avg' + (cols[k].length ? '' : ' first'), style: kc(k) }, 'Ø')]; }));
      const avgCell = (k, v) => h('td', { class: 'nb-avg' + (cols[k].length ? '' : ' first'), style: kc(k) }, h('span', { class: gradeTone(v) }, fmtG(v)));
      const rows = c.students.map((s) => { const z = nbCalc(C, F, s.id, P); return h('tr', h('th', { class: 'nb-sticky', scope: 'row' }, h('span', { class: 'nb-nm' }, s.name)), kats.map((k) => [cols[k].map((b, i) => { const td = cell(b, s); td.className = 'nb-c' + (i ? '' : ' first'); return td; }), avgCell(k, z[k])]), h('td', { class: 'nb-z' }, h('span', { class: gradeTone(z.z) }, fmtG(z.z))), h('td', { class: 'nb-fill' })); });
      const avgOf = (vals) => { const v = vals.filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
      const foot = h('tr', h('th', { class: 'nb-sticky' }, 'Ø Klasse'), kats.map((k) => [cols[k].map((b, i) => h('td', { class: 'nb-c' + (i ? '' : ' first') }, fmtG(avgOf(c.students.map((s) => { const g = parseGrade(b.n[s.id]); return g ? g.v : null; }))))), h('td', { class: 'nb-avg' + (cols[k].length ? '' : ' first'), style: kc(k) }, fmtG(avgOf(c.students.map((s) => nbCalc(C, F, s.id, P)[k]))))]), h('td', { class: 'nb-z' }, fmtG(avgOf(c.students.map((s) => nbCalc(C, F, s.id, P).z)))), h('td', { class: 'nb-fill' }));
      return h('div', { class: 'nb-noten' }, bar(kmIco('gear', 'Fach, Farbe und Gewichtung', () => editFach(c, C, F))),
        h('div', { class: 'nb-table-wrap' }, h('table', { class: 'nb-table' }, h('thead', hr1, hr2), h('tbody', rows), h('tfoot', foot))));
    };
    /* ----- Schüleransicht ----- */
    const viewSchueler = (c, C) => {
      const P = nbPeriod(st.per); let sid = st.sel[c.id]; if (!c.students.find((s) => s.id === sid)) sid = c.students[0].id; st.sel[c.id] = sid;
      const s = c.students.find((x) => x.id === sid), E = Vault.data.entries.filter((e) => e.cid === c.id && e.sid === sid);
      const list = h('nav', { class: 'nb-slist', 'aria-label': 'Schüler' }, c.students.map((x) => {
        const bad = C.faecher.filter((F) => { const z = nbCalc(C, F, x.id, P).z; return z != null && z >= NB_BAD; }).length;
        return h('button', { type: 'button', class: 'nb-sitem' + (x.id === sid ? ' on' : ''), onclick: () => { st.sel[c.id] = x.id; saveUi(); draw(); } }, h('span', x.name), bad ? h('span', { class: 'nb-flag', title: bad + ' Fach/Fächer ab 4,2' }, String(bad)) : null);
      }));
      const notenT = C.faecher.length ? h('table', { class: 'nb-mini' }, h('thead', h('tr', h('th', 'Fach'), h('th', 'Teilnoten'), h('th', 'Zeugnis'))),
        h('tbody', C.faecher.map((F) => { const z = nbCalc(C, F, sid, P); return h('tr', h('th', h('span', { class: 'fach-chip', style: `--fc:${fachColor(F.name)}` }, h('i', { class: 'fach-dot' }), F.name)), h('td', { class: 'nb-parts' }, nbKats(F, C).map((k) => h('span', { class: 'kat-chip ' + gradeTone(z[k.id]), style: `--kc:${k.farbe}`, title: k.name }, h('b', k.kurz), fmtG(z[k.id]) || '–'))), h('td', { class: 'nb-z ' + gradeTone(z.z) }, fmtG(z.z) || '–')); }))) : h('p', { class: 'hint' }, 'Noch keine Fächer angelegt.');
      const inPer = E.filter((e) => inP(e.d, P)), cnt = (t) => inPer.filter((e) => e.typ === t).length, fz = inPer.filter((e) => e.typ === 'fz');
      const stat = h('div', { class: 'nb-stats' }, [['Hausaufgaben', cnt('ha')], ['Material', cnt('mat')], ['Fehlt', fz.length], ['Verspätet', cnt('vsp')]].map(([l, n]) => h('div', { class: 'nb-stat' + (n ? ' has' : '') }, h('b', String(n)), h('span', l))));
      const fzInfo = fz.length ? h('p', { class: 'hint' }, 'Davon entschuldigt ' + fz.filter((e) => e.st === 'e').length + ', unentschuldigt ' + fz.filter((e) => e.st === 'u').length + ', offen ' + fz.filter((e) => !e.st || e.st === 'offen').length + '.') : null;
      const avsv = (C.avsv[sid] = C.avsv[sid] || { av: 'C', sv: 'C' });
      const letters = (k) => h('div', { class: 'nb-letters' }, ['A', 'B', 'C', 'D', 'E'].map((L) => h('button', { type: 'button', class: L === avsv[k] ? 'on' : '', 'aria-pressed': String(L === avsv[k]), onclick: () => { avsv[k] = L; Vault.save(); draw(); } }, L)));
      const del = (e) => { Vault.data.entries = Vault.data.entries.filter((x) => x !== e); Vault.save(); draw(); };
      const timeline = inPer.filter((e) => ['ha', 'mat', 'fz', 'vsp'].includes(e.typ)).sort((a, b) => (a.d < b.d ? 1 : -1));
      const tl = timeline.length ? h('div', { class: 'nb-tl' }, timeline.map((e) => h('div', { class: 'nb-tli t-' + e.typ }, h('span', { class: 'nb-tld' }, fmtD(e.d)), h('b', NB_TYP[e.typ]), h('span', [e.fach, e.text].filter(Boolean).join(' · ')),
        e.typ === 'fz' ? seg([['offen', 'offen'], ['e', 'entsch.'], ['u', 'unentsch.']], e.st || 'offen', (v) => { e.st = v; Vault.save(); }) : null,
        e.src === 'kdb' ? h('span', { class: 'tag', title: 'Aus der Klassenmappe' }, 'KM') : null, ibtn('x', 'Eintrag löschen', () => del(e))))) : h('p', { class: 'hint' }, 'Keine Einträge im ' + P.label + '.');
      const notes = E.filter((e) => ['notiz', 'vorfall', 'lob'].includes(e.typ)).sort((a, b) => (a.d < b.d ? 1 : -1));
      const addNote = async () => {
        let typ = 'notiz'; const ta = h('textarea', { class: 'inp', id: 'nbNote', rows: 4, 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'nbNoteD', value: isoToday() });
        const ok = await Dialog.open({ title: 'Eintrag für ' + s.name, body: [seg([['notiz', 'Notiz'], ['vorfall', 'Vorfall'], ['lob', 'Lob']], typ, (v) => { typ = v; }), ta, h('label', { class: 'field' }, h('span', 'Datum'), d)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Speichern', value: true, primary: true }] });
        if (!ok || !ta.value.trim()) return; Vault.data.entries.push({ id: uid(), cid: c.id, sid, typ, d: d.value || isoToday(), fach: '', text: ta.value.trim() }); Vault.save(); draw();
      };
      const rem = Vault.data.rem.filter((r) => r.cid === c.id && r.sid === sid).sort((a, b) => a.done - b.done || (a.d < b.d ? -1 : 1));
      const remEl = h('div', { class: 'nb-rem' }, rem.length ? rem.map((r) => { const cb = h('input', { type: 'checkbox', id: 'rem' + r.id }); cb.checked = !!r.done; cb.onchange = () => { r.done = cb.checked ? Date.now() : 0; Vault.save(); draw(); bus.emit('org'); }; return h('div', { class: 'hw' + (r.done ? ' done' : '') }, cb, h('label', { for: 'rem' + r.id }, r.t, r.d ? h('small', ' am ' + fmtD(r.d)) : null), ibtn('x', 'Entfernen', () => { Vault.data.rem = Vault.data.rem.filter((x) => x !== r); Vault.save(); draw(); bus.emit('org'); })); }) : [h('p', { class: 'hint' }, 'Keine Erinnerungen.')]);
      return h('div', { class: 'nb-schueler' }, list, h('div', { class: 'nb-detail' },
        h('div', { class: 'row between wrap' }, h('h2', { class: 'nb-name' }, s.name), h('span', { class: 'hint' }, P.label)),
        h('section', { class: 'card' }, h('h3', 'Noten'), notenT),
        h('section', { class: 'card' }, h('h3', 'Hausaufgaben, Material und Fehlzeiten'), stat, fzInfo, tl),
        h('div', { class: 'two' },
          h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h3', 'Notizen und Vorfälle'), h('button', { type: 'button', class: 'btn small', onclick: addNote }, icon('plus', 18), 'Eintrag')),
            notes.length ? h('div', { class: 'nb-notes' }, notes.map((e) => h('div', { class: 'nb-note t-' + e.typ }, h('div', { class: 'row between' }, h('b', NB_TYP[e.typ] + ' · ' + fmtD(e.d) + e.d.slice(2, 4)), ibtn('x', 'Löschen', () => del(e))), h('p', e.text)))) : h('p', { class: 'hint' }, 'Noch keine Einträge.')),
          h('div', { class: 'col' },
            h('section', { class: 'card' }, h('h3', 'Arbeits- und Sozialverhalten'), h('div', { class: 'row wrap' }, h('span', { class: 'nb-avlab' }, 'AV'), letters('av')), h('div', { class: 'row wrap' }, h('span', { class: 'nb-avlab' }, 'SV'), letters('sv'))),
            h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h3', 'Erinnerungen'), h('button', { type: 'button', class: 'btn small', onclick: () => remDialog(c.id, sid).then(draw) }, icon('plus', 18), 'Erinnerung')), remEl)))));
    };
    /* ----- Klassenmappe einlesen ----- */
    const viewImport = () => {
      const info = Object.entries(Vault.data.classes).filter(([, C]) => C.kdb).map(([cid, C]) => h('p', h('b', className(cid) || 'Klasse'), ' · eingelesen am ' + fmtDate(C.kdb.at) + ' aus „' + C.kdb.fname + '“'));
      return h('div', { class: 'two' },
        h('section', { class: 'card' }, h('h2', 'Klassenmappe einlesen'),
          h('p', 'In der Klassenmappe die Klasse als Datei (.kdb) exportieren, ohne Verschlüsselung, und hier auswählen. Übernommen werden Fächer mit Gewichtung, alle Noten, Hausaufgaben, Material, Fehlzeiten, Notizen und Erinnerungen.'),
          h('p', 'Die Klassenmappe läuft parallel weiter: Ein neuer Import ersetzt nur das, was beim letzten Mal aus der Klassenmappe kam. Was du hier selbst eingetragen hast, bleibt.'),
          h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', onclick: kdbPick }, icon('upload', 20), 'KDB-Datei wählen'))),
        h('section', { class: 'card' }, h('h2', 'Bisher eingelesen'), info.length ? info : h('p', { class: 'hint' }, 'Noch keine Klasse eingelesen.'),
          h('p', { class: 'hint' }, 'Die Datei wird nur auf diesem Gerät gelesen, und die Daten bleiben auf diesem Gerät.')));
    };
    const kdbPick = async () => {
      const f = await pickFiles('.kdb,.xml,application/xml,text/xml,*/*', false); if (!f.length) return;
      let P; try { P = kdbParse(decodeBuf(await readAsBuffer(f[0]))); } catch (e) { P = null; }
      if (!P || !P.studs.length) return Dialog.alert('Diese Datei kann ich nicht lesen. Bitte in der Klassenmappe die Klasse als .kdb-Datei exportieren und die Verschlüsselung beim Export ausschalten.', 'Datei nicht lesbar');
      kdbDialog(P, f[0].name).then(draw);
    };
    root.append(h('div', { class: 'nb' }, body));
    ['vault', 'class', 'classes', 'data'].forEach((ev) => bus.on(ev, () => { if (root.isConnected && !root.contains(document.activeElement)) draw(); else if (ev === 'vault') draw(); }));
    this.draw = draw; draw();
  },
  onShow() { if (this.draw) this.draw(); },
});

/* Erinnerung zu einem Schüler anlegen (auch aus den Aufgaben heraus) */
async function remDialog(cid, sid, edit) {
  if (!Vault.open()) { toast(Vault.isEnc() ? 'Bitte zuerst das Notenbuch entsperren.' : 'Das Notenbuch wird noch geladen.'); return; }
  let c = S.classes.find((x) => x.id === cid) || curClass();
  const kl = h('select', { class: 'inp', id: 'remKl' }, S.classes.map((x) => h('option', { value: x.id }, x.name))); if (c) kl.value = c.id;
  /* Für die ganze Klasse ist vorausgewählt, einzelne Schüler darunter */
  const who = h('select', { class: 'inp', id: 'remWho' }), fill = () => { const cc = S.classes.find((x) => x.id === kl.value); who.replaceChildren(h('option', { value: '' }, 'Ganze Klasse'), ...(cc ? cc.students.map((s) => h('option', { value: s.id }, s.name)) : [])); who.value = sid || ''; };
  kl.onchange = () => { sid = null; fill(); }; fill();
  const t = h('input', { class: 'inp', id: 'remText', placeholder: 'z. B. Eltern wegen Hausaufgaben anrufen', 'data-focus': '', value: edit ? edit.t || '' : '' }), d = h('input', { class: 'inp', type: 'date', id: 'remDate', value: edit ? edit.d || '' : isoToday() }), tm = h('input', { class: 'inp', type: 'time', id: 'remTime', value: edit ? edit.time || '' : '' });
  let cal = Store.get('rem.cal', false); const calT = toggle('Zusätzlich im Kalender des iPads erinnern', cal, (v) => { cal = v; Store.set('rem.cal', v); }, 'remCal');
  const r = await Dialog.open({ title: edit ? 'Erinnerung' : 'Neue Erinnerung', body: [h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Klasse'), kl), h('label', { class: 'field' }, h('span', 'Für'), who)), h('label', { class: 'field' }, h('span', 'Woran?'), t), h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Wann?'), d), h('label', { class: 'field' }, h('span', 'Uhrzeit'), tm)), edit ? null : calT],
    buttons: [edit ? { label: 'Löschen', value: 'del', danger: true } : null, edit && !edit.done ? { label: 'Erledigt', value: 'done' } : null, { label: 'Abbrechen', value: false }, { label: edit ? 'Sichern' : 'Speichern', value: 'ok', primary: true }].filter(Boolean) });
  if (edit && r === 'del') { const A = Vault.data.rem, i = A.indexOf(edit); if (i >= 0) A.splice(i, 1); const T = typeof trRem === 'function' ? trRem(edit) : null; Vault.save(); bus.emit('org'); toastUndo('Erinnerung gelöscht', () => { if (T) trTake(T); A.splice(Math.min(i, A.length), 0, edit); Vault.save(); bus.emit('org'); Mappe.drawMain(); }); return; }
  if (edit && r === 'done') { edit.done = Date.now(); Vault.save(); bus.emit('org'); toast('Erledigt: ' + edit.t); return; }
  if (r !== 'ok' || !t.value.trim()) return;
  if (edit) { Object.assign(edit, { cid: kl.value, sid: who.value || '', d: d.value || '', time: tm.value || '', t: t.value.trim() }); Vault.save(); bus.emit('org'); return; }
  const rr = { id: uid(), cid: kl.value, sid: who.value || '', d: d.value || '', time: tm.value || '', t: t.value.trim(), done: 0 }; Vault.data.rem.push(rr); Vault.save(); bus.emit('org');
  if (cal && rr.d) remToCal(rr);
}

/* ----- KDB-Datei der Klassenmappe (XML) ----- */
function decodeBuf(buf) { const b = new Uint8Array(buf); if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); } }
function kdbParse(text) {
  const i = String(text || '').indexOf('<'); if (i < 0) return null; let doc;
  try { doc = new DOMParser().parseFromString(text.slice(i), 'application/xml'); } catch (e) { return null; }
  if (!doc || doc.getElementsByTagName('parsererror').length) return null; const R = doc.documentElement; if (!R || R.nodeName !== 'Datensatz') return null;
  const kid = (e, n) => { if (!e) return null; for (const c of e.children) if (c.nodeName === n) return c; return null; };
  const kids = (e, n) => (e ? Array.from(e.children).filter((c) => c.nodeName === n) : []);
  const tx = (e, n) => { const c = n ? kid(e, n) : e; return c ? (c.textContent || '').trim() : ''; };
  const fach = {}, faecher = [];
  kids(kid(R, 'facher'), 'Fach').forEach((f) => {
    const name = tx(f, 'Bezeichnung'); fach[tx(f, 'UDID')] = name;
    faecher.push({ name, kats: kids(kid(f, 'FachKategorien'), 'FachKategorie').map((k) => ({ name: tx(k, 'Name'), w: parseFloat(tx(k, 'GewichtungProzent')) || 0,
      bew: kids(kid(k, 'Bewertungen'), 'Bewertung').map((b) => { const nt = {}; kids(kid(b, 'NotenMitUDID'), 'Item').forEach((it) => { nt[tx(kid(it, 'Key'), 'string')] = parseFloat(tx(kid(it, 'Value'), 'double')); }); return { d: tx(b, 'Datum').slice(0, 10), g: parseFloat(tx(b, 'Gewichtung')) || 1, t: tx(b, 'Bezeichnung'), noten: nt }; }) })) });
  });
  const studs = kids(kid(R, 'schuler'), 'Schuler').map((s) => {
    const o = { vor: tx(s, 'Vorname'), nach: tx(s, 'Nachname'), udid: tx(s, 'UDID'), fz: [], ha: [], mat: [], notes: [], erinn: [] };
    [['FZ', 'fz'], ['HA', 'ha'], ['MAT', 'mat']].forEach(([K, k]) => { kids(kid(s, 'Eintragungen' + K), 'Item').forEach((it) => { const d = tx(kid(it, 'Key'), 'dateTime').slice(0, 10); Array.from(it.getElementsByTagName('Eintrag' + K)).forEach((e) => { o[k].push({ d, f: fach[tx(e, 'FachUDID')] || '', bem: tx(e, 'Bemerkung') }); }); }); });
    kids(kid(s, 'Medien'), 'Medium').forEach((m) => o.notes.push({ d: tx(m, 'Datum').slice(0, 10), t: tx(m, 'Titel'), x: tx(m, 'Text') }));
    kids(kid(s, 'Erinnerungen'), 'Erinnerung').forEach((m) => o.erinn.push({ d: tx(m, 'Datum').slice(0, 10), t: tx(m, 'Titel') }));
    return o;
  });
  return { klasse: tx(kid(R, 'klasse'), 'Jahrgang'), stand: tx(R, 'FreiesTextfeld'), faecher, studs };
}
const kdbKat = (name) => { const n = fold(name); return /schr/.test(n) ? 's' : /mund|mundl/.test(n) ? 'm' : /fachsp|weitere|sonst|prakt/.test(n) ? 'f' : null; };
function kdbMatchStudents(P, c, prevMap) {
  const pool = c ? c.students.map((s) => { const t = fold(natName(s.name)).replace(/[.,]/g, ' ').split(/\s+/).filter(Boolean); return { id: s.id, first: t[0] || '', inis: t.slice(1).map((w) => w.charAt(0)) }; }) : [];
  const used = {}, rows = [];
  P.studs.forEach((k) => {
    let sid = prevMap && prevMap[k.udid] && pool.find((p) => p.id === prevMap[k.udid]) ? prevMap[k.udid] : null;
    if (!sid) {
      const f = fold(k.vor).split(/[\s-]+/)[0] || '', ini = (fold(k.nach).replace(/^(von|van|de|der|zu)\s+/, '').charAt(0)) || '';
      let cand = pool.filter((p) => !used[p.id] && p.first === f && (!p.inis.length || !ini || p.inis.includes(ini)));
      if (cand.length > 1) { const nar = cand.filter((p) => p.inis[0] === ini); if (nar.length === 1) cand = nar; }
      if (cand.length === 1) sid = cand[0].id;
    }
    if (sid) used[sid] = true;
    rows.push({ k, sid });
  });
  return rows;
}
async function kdbDialog(P, fname) {
  const klName = String(P.klasse || '').replace(/^\s*klasse\s*/i, '').trim();
  const kl = h('select', { class: 'inp', id: 'kdbKl' }, S.classes.map((x) => h('option', { value: x.id }, x.name)), h('option', { value: '' }, klName ? 'Neue Klasse „' + klName + '“' : 'Neue Klasse'));
  const hit = S.classes.find((x) => fold(x.name) === fold(klName)); kl.value = hit ? hit.id : (curClass() && !klName ? curClass().id : '');
  const P0 = nbPeriod('sj'), ab = h('input', { class: 'inp', type: 'date', id: 'kdbAb', value: P0.a });
  const prev = h('div', { class: 'csv-prev' });
  const firstDup = {}; P.studs.forEach((k) => { const f = fold(k.vor); firstDup[f] = (firstDup[f] || 0) + 1; });
  const disp = (k) => (firstDup[fold(k.vor)] > 1 && k.nach ? k.vor + ' ' + k.nach.charAt(0).toUpperCase() + '.' : k.vor || k.nach);
  let rows = [];
  const upd = () => {
    const c = S.classes.find((x) => x.id === kl.value), C = c && Vault.data.classes[c.id];
    rows = kdbMatchStudents(P, c, C && C.kdb ? C.kdb.map : null);
    const nb = P.faecher.reduce((a, F) => a + F.kats.reduce((x, K) => x + K.bew.filter((b) => b.d >= ab.value).length, 0), 0);
    const cnt = (k) => P.studs.reduce((a, s) => a + s[k].filter((x) => x.d >= ab.value).length, 0);
    const neu = rows.filter((r) => !r.sid);
    prev.replaceChildren(h('b', P.studs.length + ' Schüler, ' + P.faecher.length + ' Fächer, ' + nb + ' Notenspalten'),
      h('p', cnt('ha') + ' Hausaufgaben · ' + cnt('mat') + ' Material · ' + cnt('fz') + ' Fehlzeiten · ' + cnt('notes') + ' Notizen · ' + cnt('erinn') + ' Erinnerungen'),
      h('p', c ? (rows.length - neu.length) + ' von ' + rows.length + ' Schülern sind in der Klassenliste ' + c.name + ' zugeordnet.' + (neu.length ? ' Neu angelegt werden: ' + neu.map((r) => disp(r.k)).join(', ') + '.' : '') : 'Die Klasse wird mit ' + rows.length + ' Schülern neu angelegt.'),
      ...(C && C.kdb ? [h('p', { class: 'hint' }, 'Die Daten aus dem Import vom ' + fmtDate(C.kdb.at) + ' werden ersetzt. Eigene Einträge bleiben.')] : []));
  };
  kl.onchange = upd; ab.onchange = upd; upd();
  const ok = await Dialog.open({ title: 'Klassenmappe einlesen: „' + fname + '“', wide: true, body: [h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'In welche Klasse?'), kl), h('label', { class: 'field' }, h('span', 'Einträge ab'), ab)), prev,
    h('p', { class: 'hint' }, 'Namen werden über den Vornamen und den Anfangsbuchstaben des Nachnamens zugeordnet. In der Klassenliste erscheinen nur Vornamen, bei gleichen Vornamen mit Anfangsbuchstaben.')],
    buttons: [{ label: 'Abbrechen', value: false }, { label: 'Einlesen', value: true, primary: true }] });
  if (!ok) return;
  let c = S.classes.find((x) => x.id === kl.value);
  if (!c) c = ensureClass(klName || 'Neue Klasse ' + (S.classes.length + 1));
  rows = kdbMatchStudents(P, c, Vault.data.classes[c.id] && Vault.data.classes[c.id].kdb ? Vault.data.classes[c.id].kdb.map : null);
  const map = {};
  rows.forEach((r) => { if (!r.sid) { const s = { id: uid(), name: disp(r.k) }; c.students.push(s); r.sid = s.id; } map[r.k.udid] = r.sid; });
  save('classes'); bus.emit('classes');
  const C = Vault.cls(c.id), A = ab.value || '0000';
  C.bew = C.bew.filter((b) => b.src !== 'kdb');
  Vault.data.entries = Vault.data.entries.filter((e) => !(e.cid === c.id && e.src === 'kdb'));
  Vault.data.rem = Vault.data.rem.filter((e) => !(e.cid === c.id && e.src === 'kdb'));
  let nN = 0;
  P.faecher.forEach((PF) => {
    let F = C.faecher.find((x) => fold(x.name) === fold(PF.name));
    if (!F) { F = { id: uid(), name: PF.name, w: Object.assign({}, NB_PRESET[nbPreset(PF.name)]) }; C.faecher.push(F); }
    const keyed = PF.kats.map((K) => ({ K, k: kdbKat(K.name) }));
    if (keyed.length && keyed.every((x) => x.k) && keyed.reduce((a, x) => a + x.K.w, 0) > 0) { const w = { s: 0, m: 0, f: 0 }; keyed.forEach((x) => { w[x.k] += Math.round(x.K.w); }); F.w = w; if (Array.isArray(F.kats)) F.kats.forEach((k) => { if (k.id in w) k.w = w[k.id]; }); }
    nbKats(F, C);
    keyed.forEach(({ K, k }) => K.bew.forEach((b) => {
      if (!b.d || b.d < A) return; const n = {};
      Object.entries(b.noten).forEach(([udid, v]) => { const sid = map[udid], g = gradeFromNum(v); if (sid && g) { n[sid] = g; nN++; } });
      C.bew.push({ id: uid(), fid: F.id, kat: k || 'm', d: b.d, t: b.t || K.name, g: b.g || 1, n, src: 'kdb' });
    }));
  });
  P.studs.forEach((k) => {
    const sid = map[k.udid];
    [['ha', 'ha'], ['mat', 'mat'], ['fz', 'fz']].forEach(([from, typ]) => k[from].forEach((x) => { if (x.d >= A) Vault.data.entries.push({ id: uid(), cid: c.id, sid, typ, d: x.d, fach: x.f, text: x.bem, st: typ === 'fz' ? 'offen' : undefined, src: 'kdb' }); }));
    k.notes.forEach((x) => { if (x.d >= A) { const vorf = !/positiv|lob/i.test(x.t) && /vorfall|trainingsraum|verstoß|verstoss|konflikt|streit|beleidig|mobb/i.test(x.t + ' ' + x.x); Vault.data.entries.push({ id: uid(), cid: c.id, sid, typ: vorf ? 'vorfall' : /lob|positiv/i.test(x.t) ? 'lob' : 'notiz', d: x.d, fach: '', text: [x.t, x.x].filter(Boolean).join(': '), src: 'kdb' }); } });
    k.erinn.forEach((x) => Vault.data.rem.push({ id: uid(), cid: c.id, sid, d: x.d, t: x.t, done: 0, src: 'kdb' }));
  });
  C.kdb = { map, at: Date.now(), fname };
  Vault.save(); setClass(c.id); bus.emit('org');
  toast(c.name + ': ' + nN + ' Noten und ' + Vault.data.entries.filter((e) => e.cid === c.id && e.src === 'kdb').length + ' Einträge eingelesen.');
}
