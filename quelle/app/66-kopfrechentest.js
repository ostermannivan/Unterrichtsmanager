/* ---------- Kopfrechentest: zusammenstellen, am Beamer zeigen, drucken, an den eigenen Geräten mitrechnen ---------- */
Object.assign(ICONS, {
  mKopf: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.500v4l2.600 1.600M9.500 2.800h5M18 6.300l1.500-1.500"/>',
  mBlatt: '<path d="M6 3h9l4 4v14H6z"/><path d="M14.500 3v5H19M9 12h3M9 16.500h3M14.500 12l1 1 1.800-2M14.500 16.500l1 1 1.800-2"/>',
  mMit: '<rect x="3" y="4" width="11" height="8" rx="1.500"/><rect x="16" y="9" width="5.500" height="11" rx="1.500"/><path d="M6 20h7M8.500 12v8M18.200 17.300h1.100"/>',
  star2: '<path d="M12 3.600l2.600 5.300 5.800.800-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800L3.600 9.700l5.800-.800z"/>',
  stern: '<path d="M12 3.600l2.600 5.300 5.800.800-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800L3.600 9.700l5.800-.800z" fill="currentColor"/>',
});
BACKUP_KEYS.push('mathe.tests', 'mathe.lieb');
/* Klassenstufe aus dem Namen der Klasse: 8b wird 8 */
const klStufe = (c) => { const m = c && /(^|\D)(10|[5-9])(?!\d)/.exec(c.name); return m ? +m[2] : null; };

/* Gemeinsamer Stand aller Ansichten */
const KT = {
  st: null,
  lade() {
    const s = this.st || (this.st = Object.assign({ kl: 7, lv: 1, n: 10, zeit: 0, th: {}, set: [], titel: 'Kopfrechentest', gr: '1', sp: 2, name: true, loes: true, cid: null }, Store.get('mathe.kopf', {})));
    const c = curClass(), k = klStufe(c); if (c && s.cid !== c.id) { s.cid = c.id; if (k && k !== s.kl) { s.kl = k; this.neu(); } }
    s.set = s.set.filter((t) => KR.T[t.id]); if (!s.set.length) this.neu(); return s;
  },
  sv() { Store.set('mathe.kopf', this.st); },
  ids() { const s = this.st, a = (s.th[s.kl] || []).filter((id) => KR.T[id]); return a.length ? a : KR.themen(s.kl).slice(0, 4); },
  neu() { const s = this.st; s.set = KR.satz(this.ids(), s.lv, s.n); s.mehr = null; this.sv(); },
  /* Weitere Blätter: Gruppe B mit gleichen Themen und anderen Zahlen, oder je Niveau ein Blatt */
  saetze() {
    const s = this.st, um = (lv, alt) => { const out = []; s.set.forEach((t) => out.push(KR.eine(t.id, lv, out.concat(alt)))); return out; };
    if (s.gr === '1') return [['', s.set]];
    if (!s.mehr || s.mehr.gr !== s.gr) { s.mehr = { gr: s.gr, L: s.gr === 'ab' ? [um(s.lv, s.set)] : [1, 2, 3].filter((l) => l !== s.lv).map((l) => um(l, [])) }; this.sv(); }
    if (s.gr === 'ab') return [['Gruppe A', s.set], ['Gruppe B', s.mehr.L[0]]];
    const M = s.mehr.L.slice(); return [1, 2, 3].map((l) => ['●'.repeat(l), l === s.lv ? s.set : M.shift()]);
  },
};
const krLang = (q) => { const k = krPlain(q).length; return k < 13 ? ' k1' : k < 34 ? ' k2' : ' k3'; };
/* Reiner Rechenterm: Die Lösung kommt hinter ein Gleichheitszeichen */
const krTerm = (q) => !/[?=]|__|von|als|in Prozent|[A-Za-zäöü]{4,}/.test(q);

/* ----- Zusammenstellen ----- */
function krWahl(box, own) {
  const s = KT.lade(), list = h('div', { class: 'kr-list' }), info = h('div', { class: 'kr-info' }), goto = (v) => { Store.set('mathe.view.kopf', v); MATHE.open('kopf', v); };
  const draw = () => {
    const an = KT.ids(), karte = (id) => { const t = KR.T[id], on = an.includes(id); return h('button', { type: 'button', class: 'kr-th' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { const L = KT.ids(), i = L.indexOf(id); if (i >= 0) { if (L.length === 1) return; L.splice(i, 1); } else L.push(id); s.th[s.kl] = L; KT.neu(); draw(); } }, h('b', t[1]), h('span', krText(bsp(id))), h('i', { class: 'kr-ck' }, icon('check', 16))); };
    const gr = []; for (let k = s.kl; k >= 5; k--) { const L = KR.themen(k); gr.push(h('section', { class: 'kr-sec' }, h('div', { class: 'kr-sh' }, h('h2', k === s.kl ? 'Klasse ' + k : 'Wiederholung Klasse ' + k), h('button', { type: 'button', class: 'btn small', onclick: () => { const A = KT.ids(), alle = L.every((x) => A.includes(x)), N = alle ? A.filter((x) => !L.includes(x)) : [...new Set(A.concat(L))]; s.th[s.kl] = N.length ? N : L.slice(0, 1); KT.neu(); draw(); } }, L.every((x) => an.includes(x)) ? 'Keine' : 'Alle')), h('div', { class: 'kr-tg' }, L.map(karte)))); }
    list.replaceChildren(...gr); info.replaceChildren(h('b', an.length + (an.length === 1 ? ' Thema' : ' Themen')), h('span', s.set.length + ' Aufgaben'));
  };
  /* Das Beispiel bleibt stehen, bis sich die Stufe ändert */
  const B = {}, bsp = (id) => B[id + s.lv] || (B[id + s.lv] = KR.eine(id, s.lv).q);
  const kopf = h('div', { class: 'kr-kopfz' },
    h('div', { class: 'kr-opt' }, h('span', 'Klasse'), seg([5, 6, 7, 8, 9, 10].map((k) => [String(k), String(k)]), String(s.kl), (v) => { s.kl = +v; KT.neu(); draw(); list.scrollTop = 0; })),
    h('div', { class: 'kr-opt' }, h('span', 'Niveau'), seg([['1', 'Leicht'], ['2', 'Mittel'], ['3', 'Schwer']], String(s.lv), (v) => { s.lv = +v; KT.neu(); draw(); })),
    h('div', { class: 'kr-opt' }, h('span', 'Aufgaben'), stepper(s.n, 5, 30, (v) => { s.n = v; KT.neu(); draw(); })),
    h('div', { class: 'kr-opt' }, h('span', 'Zeit je Aufgabe'), krZeit(s)));
  const tests = ibtn('folder', 'Gesicherte Tests', () => {
    const L = Store.get('mathe.tests', []), lad = (t) => { Object.assign(s, JSON.parse(JSON.stringify(t.st)), { cid: s.cid }); KT.sv(); MATHE.open('kopf'); };
    kmMenu(tests, [{ label: 'Diesen Test sichern', icon: 'plus', fn: async () => { const n = await Dialog.prompt('Name des Tests', `Klasse ${s.kl}, ${KR.T[s.set[0].id][1]}`); if (!n || !n.trim()) return; const { cid, ...st } = s; Store.set('mathe.tests', [{ id: uid(), name: n.trim(), st: JSON.parse(JSON.stringify(st)) }].concat(L).slice(0, 60)); toast('Gesichert.'); } }].concat(L.length ? [{ sep: true }] : [], L.map((t) => ({ label: t.name, icon: 'file', sub: [{ label: 'Öffnen', icon: 'check', fn: () => lad(t) }, { label: 'Löschen', icon: 'trash', fn: () => { Store.set('mathe.tests', L.filter((x) => x.id !== t.id)); toastUndo('Test gelöscht.', () => Store.set('mathe.tests', L)); } }] }))));
  });
  own.append(tests);
  box.append(kopf, list, h('div', { class: 'mt-foot kr-foot' }, info, h('div', { class: 'kr-go' }, h('button', { type: 'button', class: 'btn', onclick: () => goto('blatt') }, icon('print', 18), 'Blatt'), h('button', { type: 'button', class: 'btn', onclick: () => goto('mit') }, icon('qr', 18), 'Mitrechnen'), h('button', { type: 'button', class: 'btn primary', onclick: () => goto('lauf') }, icon('play', 18), 'Am Beamer'))));
  draw();
}
const krZeit = (s) => { const T = [0, 5, 10, 15, 20, 30, 45, 60, 90], w = (v) => (v ? v + ' s' : 'Ohne'); return stepper(T.indexOf(s.zeit) < 0 ? 0 : T.indexOf(s.zeit), 0, T.length - 1, (i) => { s.zeit = T[i]; KT.sv(); }, (i) => w(T[i])); };

/* ----- Am Beamer: eine Aufgabe nach der anderen, am Ende die Lösungen ----- */
function krLauf(box, own) {
  const s = KT.lade(), feld = h('div', { class: 'kr-buehne' }), balken = h('div', { class: 'kr-zeit' }, h('i')), punkte = h('div', { class: 'kr-pkt' }), foot = h('div', { class: 'mt-foot kr-foot2' }); let i = -1, t0 = 0, rest = 0, tk = 0, halt = false; const auf = new Set();
  const stop = () => { clearInterval(tk); tk = 0; }, bar = balken.firstChild;
  const uhr = () => { stop(); balken.classList.toggle('aus', !s.zeit || i < 0 || i >= s.set.length); if (!s.zeit || i < 0 || i >= s.set.length) return; rest = rest || s.zeit * 1000; t0 = Date.now(); const r0 = rest; tk = setInterval(() => { rest = r0 - (Date.now() - t0); bar.style.transform = `scaleX(${clamp(rest / (s.zeit * 1000), 0, 1)})`; if (rest <= 0) geh(i + 1); }, 100); bar.style.transform = `scaleX(${clamp(rest / (s.zeit * 1000), 0, 1)})`; };
  const geh = (k) => { i = clamp(k, -1, s.set.length); rest = 0; halt = false; draw(); uhr(); };
  const pause = () => { if (!s.zeit || i < 0 || i >= s.set.length) return; halt = !halt; if (halt) { stop(); } else uhr(); draw(); };
  const draw = () => {
    const n = s.set.length, t = s.set[i]; punkte.replaceChildren(...s.set.map((_, k) => h('i', { class: k < i ? 'war' : k === i ? 'jetzt' : '' }))); punkte.classList.toggle('aus', i < 0);
    if (i < 0) feld.replaceChildren(h('div', { class: 'kr-start' }, h('h1', s.titel), h('p', [`Klasse ${s.kl}`, `${n} Aufgaben`, s.zeit ? `${s.zeit} Sekunden je Aufgabe` : ''].filter(Boolean).join(' · ')), h('button', { type: 'button', class: 'kr-los', 'aria-label': 'Starten', onclick: () => geh(0) }, icon('play', 54))));
    else if (t) feld.replaceChildren(h('div', { class: 'kr-nr' }, `Aufgabe ${i + 1} von ${n}`), h('div', { class: 'kr-gross' + krLang(t.q) + (halt ? ' halt' : '') }, krText(t.q)));
    else feld.replaceChildren(h('ol', { class: 'kr-loes' + (n > 10 ? ' viel' : '') }, s.set.map((x, k) => h('li', h('button', { type: 'button', 'aria-pressed': String(auf.has(k)), onclick: () => { if (auf.has(k)) auf.delete(k); else auf.add(k); draw(); } }, h('span', { class: 'kr-q' }, krText(x.q)), h('b', { class: auf.has(k) ? '' : 'zu' }, krText(krLoes(x))))))));
    feld.classList.toggle('ende', i >= n);
    foot.replaceChildren(...(i >= n ? [mtBtn('Neue Zahlen', () => { KT.neu(); auf.clear(); geh(-1); }), h('button', { type: 'button', class: 'btn primary', onclick: () => { const alle = auf.size === n; auf.clear(); if (!alle) s.set.forEach((_, k) => auf.add(k)); draw(); } }, auf.size === n ? 'Alle verdecken' : 'Alle zeigen'), mtBtn('Noch einmal', () => { auf.clear(); geh(-1); })]
      : [ibtn('left', 'Zurück', () => geh(i - 1)), h('div', { class: 'kr-mitte' }, (() => { const b = ibtn(halt ? 'play' : 'pause', halt ? 'Weiter' : 'Pause', pause); b.style.visibility = s.zeit && i >= 0 ? '' : 'hidden'; return b; })()), ibtn('right', 'Weiter', () => geh(i + 1), 'kr-w1')]));
    foot.querySelectorAll('.ibtn')[0] && (foot.querySelectorAll('.ibtn')[0].disabled = i < 0);
  };
  own.append(h('div', { class: 'kr-opt' }, icon('timer', 20), krZeit(s)), ibtn('shuffle', 'Neue Zahlen', () => { KT.neu(); auf.clear(); geh(-1); }));
  box.append(balken, punkte, feld, foot);
  feld.addEventListener('click', (e) => { if (i >= 0 && i < s.set.length && !e.target.closest('button')) geh(i + 1); });
  MATHE.key = (e) => { if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown' || e.key === 'Enter') { if (e.target.closest && e.target.closest('button') && e.key !== 'ArrowRight' && e.key !== 'PageDown') return; e.preventDefault(); if (i < s.set.length) geh(i + 1); } if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); geh(i - 1); } if (e.key === 'p') pause(); };
  MATHE.off = stop; geh(-1);
}

/* ----- Blatt ----- */
/* Ein Bogen A4. tausch(satz, nummer) macht die Aufgaben in der Vorschau antippbar */
function krBogen(s, name, set, tausch) {
  const linie = (w, t) => h('span', { class: 'kr-feld', style: `flex:${w}` }, h('span', t), h('i')), c = curClass();
  return h('div', { class: 'el-print kr-blatt' },
    h('h1', s.titel, name ? h('small', name) : null), s.name ? h('div', { class: 'kr-kopf' }, linie(5, 'Name:'), linie(2, 'Klasse:' + (c && klStufe(c) === s.kl ? ' ' + c.name : '')), linie(3, 'Datum:')) : null,
    h('div', { class: 'kr-gitter sp' + s.sp }, set.map((t, i) => { const term = krTerm(t.q), lang = krPlain(t.q).length > (s.sp === 2 ? 24 : 58), a = h('div', { class: 'pdf-keep kr-a' + (lang ? ' lang' : '') }, h('b', i + 1 + '.'), h('span', { class: 'kr-q' }, krText(t.q), term ? ' =' : ''), /__/.test(t.q) ? null : h('span', { class: 'kr-z' + (t.pre ? ' pre' : '') }, t.pre || '', h('i'))); if (tausch) { a.append(icon('swap', 16)); a.setAttribute('role', 'button'); a.tabIndex = 0; a.title = 'Andere Aufgabe'; const go = () => tausch(set, i); a.addEventListener('click', go); a.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); } return a; })),
    h('div', { class: 'kr-punkte' }, h('span', 'Richtig:'), h('i'), h('span', 'von ' + set.length)));
}
const krLoesBogen = (s, S) => h('div', { class: 'el-print kr-blatt' }, h('h1', s.titel, h('small', 'Lösungen')), S.map(([n, set]) => h('div', { class: 'kr-ls' }, n ? h('h2', n) : null, h('div', { class: 'kr-gitter sp' + (S.length > 1 || set.length > 12 ? 2 : s.sp) }, set.map((t, i) => h('div', { class: 'pdf-keep kr-a' }, h('b', i + 1 + '.'), h('span', { class: 'kr-q' }, krText(krLoes(t)))))))));
const krBogen2 = (s, tausch) => { const S = KT.saetze(); return S.map(([n, set]) => krBogen(s, n, set, tausch)).concat(s.loes ? [krLoesBogen(s, S)] : []); };
function krBlatt(box, own) {
  const s = KT.lade(), platz = h('div', { class: 'kr-vorn' }), side = h('aside', { class: 'geo-side kr-side' });
  const fit = () => { const w = platz.clientWidth - 40, k = Math.min(1, w / 794); platz.style.setProperty('--k', k); platz.querySelectorAll('.kr-seite').forEach((x) => { x.style.height = x.firstChild.offsetHeight * k + 'px'; x.style.width = 794 * k + 'px'; }); };
  const draw = () => { const y = platz.scrollTop; platz.replaceChildren(...krBogen2(s, (set, i) => { const t = set[i]; set[i] = KR.eine(t.id, t.lv, set); KT.sv(); draw(); }).map((b) => h('div', { class: 'kr-seite' }, h('div', { class: 'pdfcap kr-pap' }, b)))); fit(); platz.scrollTop = y; };
  const an = (label, k) => toggle(label, s[k], (v) => { s[k] = v; KT.sv(); draw(); });
  const titel = h('input', { class: 'inp', value: s.titel, 'aria-label': 'Überschrift', maxlength: 60, oninput: () => { s.titel = titel.value.trim() || 'Kopfrechentest'; KT.sv(); draw(); } });
  side.append(h('label', { class: 'kr-opt hoch' }, h('span', 'Überschrift'), titel), h('div', { class: 'kr-opt hoch' }, h('span', 'Blätter'), seg([['1', 'Eins'], ['ab', 'A und B'], ['niv', '3 Niveaus']], s.gr, (v) => { s.gr = v; KT.sv(); draw(); })),
    h('div', { class: 'kr-opt hoch' }, h('span', 'Spalten'), seg([['1', '1'], ['2', '2']], String(s.sp), (v) => { s.sp = +v; KT.sv(); draw(); })), an('Name und Datum', 'name'), an('Lösungsblatt', 'loes'),
    h('button', { type: 'button', class: 'btn primary kr-druck', onclick: () => printSheet(krBogen2(s)) }, icon('print', 18), 'Drucken'));
  own.append(ibtn('shuffle', 'Neue Zahlen', () => { KT.neu(); draw(); })); box.append(h('div', { class: 'wa-main' }, platz, side)); draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (platz.isConnected) fit(); }); return fit;
}

/* ----- Werkzeuge auf der Mathe-Seite ----- */
const krMake = (start) => (box, bar) => { if (start) Store.set('mathe.view.kopf', start); return mtViews('kopf', [['wahl', 'Auswahl', krWahl], ['lauf', 'Beamer', krLauf], ['blatt', 'Blatt', krBlatt], ['mit', 'Mitrechnen', krMit]], box, bar); };
MATHE.add({ id: 'kopf', name: 'Kopfrechentest', icon: 'mKopf', ohneTafel: true, make: (box, bar) => krMake(MATHE.ansicht || 'wahl')(box, bar) });
MATHE.add({ id: 'blatt', name: 'Testblatt drucken', kurz: 'Testblatt', icon: 'mBlatt', ohneTafel: true, make: krMake('blatt') });
MATHE.add({ id: 'mitr', name: 'Mitrechnen per QR-Code', kurz: 'Mitrechnen', icon: 'mMit', ohneTafel: true, make: krMake('mit') });
