
/* ===================== Live-Abstimmung per QR-Code (Firebase Realtime Database). Raum: meta {q, opts, named, reset} und votes {gerät: 'i' oder 'i|Vorname'} ===================== */
const VOTE_DB_DEFAULT = 'https://unterrichtsmanager-a1ecd-default-rtdb.europe-west1.firebasedatabase.app';
const VOTE_PAGE = 'https://ostermannivan.github.io/Unterrichtsmanager/abstimmen.html';
const VoteLive = {
  es: null, room: null, votes: {}, V: null, sv: null, draw: null, ui: null, named: Store.get('vote.named', false), cid: Store.get('vote.cid', null),
  db() { return (Store.get('vote.db', '') || VOTE_DB_DEFAULT).replace(/\/+$/, ''); },
  url(p) { return this.db() + '/polls/' + this.room + (p || '') + '.json'; },
  async askDb() {
    const v = await Dialog.prompt('Adresse der Abstimmungs-Datenbank', this.db(), { placeholder: 'https://…firebasedatabase.app', ok: 'Sichern', type: 'url' });
    if (v == null) return false;
    const u = v.trim().replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9.-]+\.(firebasedatabase\.app|firebaseio\.com)$/i.test(u) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(u)) { toast('Das sieht nicht nach einer Firebase-Adresse aus.'); return false; }
    Store.set('vote.db', u); return true;
  },
  payload() { return { q: this.V.q || '', opts: this.V.opts.map((o) => o.l), at: Date.now(), named: !!this.named, reset: this.rs || 0 }; },
  /* Eingetippte Vornamen der Klassenliste zuordnen (für »Noch nicht abgestimmt«) */
  cls() { return (this.cid && S.classes.find((c) => c.id === this.cid)) || curClass(); },
  roster() { const c = this.cls(); return c ? c.students.slice().sort((a, b) => a.name.localeCompare(b.name, 'de')) : []; },
  async setNamed(on) {
    this.named = on; Store.set('vote.named', on);
    const c = curClass(); this.cid = c ? c.id : null; Store.set('vote.cid', this.cid);
    if (this.room) { await this.sync(); this.count(); }
  },
  /* Wahl vor dem Start, neben »Live per QR-Code«; nach dem Beenden wieder anonym */
  modeSeg() { const el = seg([['anon', 'Anonym'], ['named', 'Mit Namen']], this.named ? 'named' : 'anon', (v) => this.setNamed(v === 'named')); el.classList.add('vl-mode'); this.segEl = el; return el; },
  async start(V, sv, draw) {
    this.V = V; this.sv = sv; this.draw = draw;
    if (!this.db() && !(await this.askDb())) return;
    if (!this.room) {
      const a = new Uint8Array(20); crypto.getRandomValues(a); this.room = [...a].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
      try { const r = await fetch(this.url(), { method: 'PUT', body: JSON.stringify({ meta: this.payload() }) }); if (!r.ok) throw new Error(r.status); }
      catch (e) { this.room = null; toast('Die Abstimmung ließ sich nicht starten. Stimmt die Adresse, und gibt es Internet?'); return; }
      const c0 = curClass(); this.cid = c0 ? c0.id : null; Store.set('vote.cid', this.cid); V.who = null; V.opts.forEach((o) => { o.n = 0; }); this.synced = JSON.stringify([V.q || '', V.opts.map((o) => o.l)]); sv(); Store.set('vote.live', this.room); this.listen();
    }
    this.show();
  },
  resume(V, sv, draw) {
    this.V = V; this.sv = sv; this.draw = draw;
    const r = Store.get('vote.live', null); if (!r || !this.db() || this.room) return;
    this.room = r; this.listen();
  },
  listen() {
    if (this.es) this.es.close();
    this.votes = {};
    const es = new EventSource(this.url('/votes'));
    const apply = (path, data, merge) => {
      const key = path.replace(/^\//, '');
      if (!key) { if (merge) Object.assign(this.votes, data || {}); else this.votes = Object.assign({}, data || {}); }
      else if (data == null) delete this.votes[key]; else this.votes[key] = data;
      Object.keys(this.votes).forEach((k) => { if (this.votes[k] == null) delete this.votes[k]; });
      this.count();
    };
    es.addEventListener('put', (e) => { try { const d = JSON.parse(e.data); apply(d.path, d.data, false); } catch (err) { /* */ } });
    es.addEventListener('patch', (e) => { try { const d = JSON.parse(e.data); apply(d.path, d.data, true); } catch (err) { /* */ } });
    es.addEventListener('cancel', () => this.stop(true));
    this.es = es;
  },
  count() {
    const V = this.V; if (!V) return;
    V.opts.forEach((o) => { o.n = 0; });
    Object.values(this.votes).forEach((v) => { const i = parseInt(v, 10); if (V.opts[i]) V.opts[i].n++; });
    this.done = new Set();
    if (this.named) {
      const who = V.opts.map(() => []);
      Object.values(this.votes).forEach((v) => {
        const m = /^(\d+)\|(.+)$/.exec(String(v)); if (!m || !who[+m[1]]) return;
        const st = this.match(m[2]); if (st) this.done.add(st.id);
        who[+m[1]].push(st ? uNameLF(st) : m[2].trim().slice(0, 40));
      });
      V.who = who.map((l) => l.sort((a, b) => a.localeCompare(b, 'de')));
    }
    this.sv(); this.draw(); this.drawLive();
  },
  changed() {
    if (!this.room || !this.V) return;
    const k = JSON.stringify([this.V.q || '', this.V.opts.map((o) => o.l)]); if (k === this.synced) return;
    this.synced = k; clearTimeout(this.st); this.st = setTimeout(() => this.sync(), 400);
    if (this.ui) { const t = this.ui.querySelector('.vl-right h2'); if (t) t.textContent = this.V.q; this.drawLive(); }
  },
  match(typed) {
    const norm = (x) => String(x || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N} -]/gu, ' ').replace(/\s+/g, ' ').trim();
    const t = norm(typed).split(' '); if (!t[0]) return null;
    let c = this.roster().filter((st) => norm(nameSplit(st.name).first).split(' ')[0] === t[0] || norm(nameSplit(st.name).first) === t.join(' ') || (rufOf(st) && (norm(rufOf(st)) === t[0] || norm(rufOf(st)) === t.join(' '))));
    if (c.length > 1 && t[1]) c = c.filter((st) => norm(nameSplit(st.name).last).startsWith(t[1][0]) || norm(nameSplit(st.name).last).startsWith(t[1]));
    return c.length === 1 ? c[0] : null;
  },
  async reset() { if (this.V) this.V.who = null; if (!this.room) return; this.votes = {}; this.rs = Date.now(); this.sync(); try { await fetch(this.url('/votes'), { method: 'DELETE' }); } catch (e) { /* offline */ } },
  async sync() { if (this.room) { try { await fetch(this.url('/meta'), { method: 'PATCH', body: JSON.stringify(this.payload()) }); } catch (e) { /* offline */ } } },
  link() { return VOTE_PAGE + '#' + (this.db() === VOTE_DB_DEFAULT ? '' : 'db=' + encodeURIComponent(this.db()) + '&') + 'r=' + this.room; },
  show() {
    if (this.ui) this.ui.remove();
    const qr = h('div', { class: 'vl-qr' }, qrSvg(this.link()));
    const bars = h('div', { class: 'vl-bars' }), n = h('div', { class: 'vl-n' });
    const panel = h('div', { class: 'vl-panel', role: 'dialog', 'aria-label': 'Live-Abstimmung' },
      h('div', { class: 'vl-head' }, h('b', 'Live-Abstimmung'), h('span', { class: 'vl-dot' }), h('span', { class: 'rt-fill' }),
        h('button', { type: 'button', class: 'btn small', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(this.link()).then(() => toast('Link kopiert.')); } }, icon('copy', 18), 'Link'),
        h('button', { type: 'button', class: 'btn small danger', onclick: () => this.stop() }, icon('x', 18), 'Beenden'),
        h('button', { type: 'button', class: 'ibtn', title: 'Ausblenden', 'aria-label': 'Ausblenden', onclick: () => { this.ui.remove(); this.ui = null; } }, icon('down', 20))),
      h('div', { class: 'vl-body' }, h('div', { class: 'vl-left' }, qr, h('small', 'Mit dem Handy scannen')),
        h('div', { class: 'vl-right' }, h('h2', this.V.q || ''), bars, n)));
    this.ui = h('div', { class: 'vl-back' }, panel);
    this.ui.addEventListener('pointerdown', (e) => { if (e.target === this.ui) { this.ui.remove(); this.ui = null; } });
    this.ui.bars = bars; this.ui.n = n;
    document.body.append(this.ui); this.drawLive();
  },
  drawLive() {
    if (!this.ui || !this.V) return;
    const COL = ['#1F6FD0', '#E8890C', '#2E9E5B', '#8B4FC6', '#D8433B', '#0E8C96'];
    const sum = this.V.opts.reduce((a, o) => a + o.n, 0), max = Math.max(1, ...this.V.opts.map((o) => o.n));
    const who = this.named && this.V.who;
    this.ui.bars.replaceChildren(...this.V.opts.map((o, i) => h('div', { class: 'vl-row', style: `--c:${COL[i % COL.length]}` }, h('span', { class: 'vl-l' }, o.l),
      h('div', { class: 'vl-bar' }, h('i', { style: `width:${(o.n / max) * 100}%` })), h('b', String(o.n)),
      who && who[i] && who[i].length ? h('div', { class: 'vl-who' }, who[i].map((nm) => h('span', nm))) : null)));
    const parts = [h('span', sum + (sum === 1 ? ' Stimme' : ' Stimmen'))];
    if (who) {
      const ab = Zufall.absentIds(), c = this.cls();
      const miss = this.roster().filter((st) => !this.done.has(st.id) && !(c === curClass() && ab.includes(st.id))).map((st) => uNameLF(st));
      if (miss.length) parts.push(h('div', { class: 'vl-miss' }, h('b', 'Noch nicht abgestimmt'), h('div', { class: 'vl-who' }, miss.map((nm) => h('span', nm)))));
    }
    this.ui.n.replaceChildren(...parts);
  },
  async stop(remote) {
    if (this.es) this.es.close(); this.es = null;
    const room = this.room; this.room = null; Store.set('vote.live', null); this.named = false; Store.set('vote.named', false); if (this.segEl) this.segEl.set('anon');
    if (this.ui) { this.ui.remove(); this.ui = null; }
    if (room && !remote) { try { await fetch(this.db() + '/polls/' + room + '.json', { method: 'DELETE' }); } catch (e) { /* */ } }
    toast('Abstimmung beendet. Das Ergebnis bleibt stehen.');
  },
};
