/* ---------- Mitrechnen am eigenen Gerät: Raum wie bei der Live-Abstimmung (47), Antworten als 'nummer|text', ohne Namen ---------- */
/* meta: { typ: 'rechnen', p: 'start' | 'frage' | 'loesung' | 'ende', nr, n, q, e, pre, opts, sol, gut: [richtige Antworten] } */
const RL = Object.assign(Object.create(VoteLive), {
  es: null, room: null, votes: {}, nr: -1, p: 'start', opts: null, da: 0, erg: [], set: [], titel: '', malen: null,
  payload() { const t = this.set[this.nr] || {}; return { typ: 'rechnen', p: this.p, nr: this.nr, n: this.set.length, q: t.q ? krPlain(t.q) : this.titel, e: t.e || '', pre: t.pre || '', opts: this.opts, sol: this.p === 'loesung' ? krPlain(krLoes(t)) : null, gut: this.p === 'loesung' ? this.zaehl().filter((g) => g.ok).flatMap((g) => g.roh) : null, at: Date.now() }; },
  async los() {
    const s = KT.lade(); this.set = s.set.slice(); this.titel = s.titel; this.nr = -1; this.p = 'start'; this.opts = null; this.da = 0; this.erg = []; this.weg();
    const a = new Uint8Array(20); crypto.getRandomValues(a); this.room = [...a].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
    try { const r = await fetch(this.url(), { method: 'PUT', body: JSON.stringify({ meta: this.payload() }) }); if (!r.ok) throw new Error(r.status); } catch (e) { this.room = null; toast('Das Mitrechnen ließ sich nicht starten. Gibt es Internet?'); return; }
    Store.set('kr.live', this.room); this.listen(); this.zeig();
  },
  /* Raum von einem früheren Start entfernen */
  weg() { const r = Store.get('kr.live', null); if (r && r !== this.room) { Store.set('kr.live', null); fetch(this.db() + '/polls/' + r + '.json', { method: 'DELETE' }).catch(() => {}); } },
  count() { this.da = Math.max(this.da, Object.keys(this.votes).length); this.zeig(); },
  zeig() { if (this.malen) this.malen(); },
  /* Antworten zur laufenden Aufgabe; nur Ziffern und Rechenzeichen, damit nichts Unpassendes am Beamer steht */
  antw() { return Object.values(this.votes).map((v) => String(v).split('|')).filter((v) => +v[0] === this.nr && v[1] !== 'da').map((v) => v[1]); },
  zaehl() {
    const t = this.set[this.nr]; if (!t) return []; const M = new Map();
    this.antw().forEach((roh) => { let k, text, ok; if (this.opts) { const i = +String(roh).slice(1); text = this.opts[i]; if (text == null) return; k = 'o' + i; ok = text === krPlain(t.a); } else { const z = String(roh).replace(/[^\d,.\-−/ ]/g, '').slice(0, 14), v = mtVal(z); if (!isFinite(v)) return; k = r1(v * 1e5); text = /\//.test(z) ? z.replace('-', '−') : mtFmt(v, 4); ok = Math.abs(v - t.v) <= (t.a ? 0.0051 : 1e-6); } const g = M.get(k) || { text, ok, n: 0, roh: [] }; g.n++; if (!g.roh.includes(roh)) g.roh.push(roh); M.set(k, g); });
    return [...M.values()].sort((a, b) => b.n - a.n);
  },
  async schritt(p, nr = this.nr) {
    const neu = nr !== this.nr; this.p = p; this.nr = nr;
    if (neu) { this.votes = {}; const t = this.set[nr]; this.opts = t && t.f ? KR.mische([t.a].concat(t.f)).map(krPlain) : null; }
    if (p === 'loesung') { const Z = this.zaehl(), n = Z.reduce((a, g) => a + g.n, 0); this.erg[nr] = { n, ok: Z.filter((g) => g.ok).reduce((a, g) => a + g.n, 0) }; }
    this.zeig(); await this.sync(); if (neu && this.room) { try { await fetch(this.url('/votes'), { method: 'DELETE' }); } catch (e) { /* offline */ } }
  },
  async stop() { if (this.es) this.es.close(); this.es = null; const r = this.room; this.room = null; Store.set('kr.live', null); this.zeig(); if (r) { try { await fetch(this.db() + '/polls/' + r + '.json', { method: 'DELETE' }); } catch (e) { /* offline */ } } },
});
function krMit(box, own) {
  const s = KT.lade(), feld = h('div', { class: 'kr-buehne km-feld' }), foot = h('div', { class: 'mt-foot kr-foot2' });
  const code = () => h('div', { class: 'vl-qr kr-qr' }, qrSvg(RL.link())), qrb = ibtn('qr', 'QR-Code zeigen', () => { const d = h('div', { class: 'vl-back', onclick: () => d.remove() }, h('div', { class: 'vl-panel kr-qrg' }, code())); document.body.append(d); });
  const balken = (Z, sol) => { const m = Math.max(1, ...Z.map((g) => g.n)); return h('div', { class: 'kr-bal' }, Z.slice(0, 7).map((g) => h('div', { class: 'vl-row', style: `--c:${sol && g.ok ? 'var(--ok)' : MT_C.a}` }, h('span', { class: 'vl-l' }, krText(g.text), sol && g.ok ? icon('check', 20) : null), h('div', { class: 'vl-bar' }, h('i', { style: `width:${(g.n / m) * 100}%` })), h('b', String(g.n))))); };
  const draw = () => {
    const n = RL.set.length, t = RL.set[RL.nr], k = RL.antw().length; qrb.style.visibility = RL.room && RL.p !== 'start' ? '' : 'hidden';
    if (!RL.room) { feld.replaceChildren(h('div', { class: 'kr-start' }, h('h1', s.titel), h('p', `Klasse ${s.kl} · ${s.set.length} Aufgaben`), h('button', { type: 'button', class: 'kr-los', 'aria-label': 'Starten', onclick: () => RL.los() }, icon('play', 54)))); foot.replaceChildren(); foot.style.visibility = 'hidden'; return; }
    foot.style.visibility = ''; const ende = h('button', { type: 'button', class: 'btn', onclick: () => RL.stop() }, 'Beenden');
    if (RL.p === 'start') { feld.replaceChildren(code(), h('div', { class: 'kr-da' }, h('b', String(Object.keys(RL.votes).length)), 'dabei')); foot.replaceChildren(ende, h('button', { type: 'button', class: 'btn primary', onclick: () => RL.schritt('frage', 0) }, 'Erste Aufgabe')); return; }
    if (RL.p === 'ende') {
      const S = RL.set.map((x, i) => [x, RL.erg[i]]).filter((x) => x[1]), schw = [...new Set(S.filter(([, e]) => e.n && e.ok / e.n < 0.6).map(([x]) => x.id))];
      feld.replaceChildren(h('div', { class: 'kr-erg' }, S.map(([x, e], i) => { const p = e.n ? Math.round((100 * e.ok) / e.n) : 0; return h('div', { class: 'kr-er' }, h('span', i + 1 + '.'), h('span', { class: 'kr-q' }, krText(x.q)), h('b', krText(krLoes(x))), h('div', { class: 'vl-bar', style: `--c:${p >= 60 ? 'var(--ok)' : p >= 30 ? '#E8890C' : 'var(--bad)'}` }, h('i', { style: `width:${p}%` })), h('span', { class: 'kr-pz' }, p + ' %')); })));
      foot.replaceChildren(ende, schw.length ? h('button', { type: 'button', class: 'btn primary', onclick: async () => { s.th[s.kl] = schw; KT.neu(); await RL.stop(); Store.set('mathe.view.kopf', 'lauf'); MATHE.open('kopf', 'lauf'); } }, 'Schwieriges noch einmal üben') : h('span')); return;
    }
    const sol = RL.p === 'loesung', Z = RL.zaehl();
    feld.replaceChildren(h('div', { class: 'kr-nr' }, `Aufgabe ${RL.nr + 1} von ${n}`), h('div', { class: 'kr-gross klein' + krLang(t.q) }, krText(t.q)), sol ? h('div', { class: 'kr-antw' }, krText(krLoes(t))) : '', sol ? balken(Z, true) : h('div', { class: 'kr-da' }, h('b', String(k)), RL.da > 1 ? 'von ' + RL.da + ' Antworten' : k === 1 ? 'Antwort' : 'Antworten'));
    foot.replaceChildren(ende, sol ? h('button', { type: 'button', class: 'btn primary', onclick: () => (RL.nr + 1 < n ? RL.schritt('frage', RL.nr + 1) : RL.schritt('ende')) }, RL.nr + 1 < n ? 'Nächste Aufgabe' : 'Auswertung') : h('button', { type: 'button', class: 'btn primary', onclick: () => RL.schritt('loesung') }, 'Auflösen'));
  };
  own.append(qrb); box.append(feld, foot); RL.weg(); RL.malen = () => { if (box.isConnected) draw(); }; MATHE.off = () => { RL.malen = null; }; draw();
}
