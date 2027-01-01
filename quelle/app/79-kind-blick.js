/* ===================== Ein Kind auf einen Blick: Noten, Fehlzeiten, Hausaufgaben, Notizen auf einer Seite ===================== */
ICONS.blick = '<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M12 4v16M3.5 10.5H12M12 14h8.5"/>';
KS_VIEWS.unshift(['blick', 'Auf einen Blick', 'blick']);

/* Zahlen nebeneinander, die erste Zeile groß, darunter das Wort */
function kbZahlen(L) { return h('div', { class: 'kb-zahlen' }, L.map(([n, l, t]) => h('div', { class: 'kb-zahl ' + (n ? t || '' : 'null') }, h('b', String(n)), h('small', l)))); }
function ksBlick({ c, s, C, E, st, draw, body }) {
  const P = kmPer(st.per), L = E.filter((e) => inP(e.d, P)), of = (t) => L.filter((e) => e.typ === t);
  const karte = (titel, inhalt, rechts) => h('section', { class: 'kb-karte' }, h('div', { class: 'kb-kh' }, h('h3', titel), rechts || null), inhalt);
  const noten = C.faecher.map((F) => {
    const z = nbCalc(C, F, s.id, P), K = nbKats(F, C), B = C.bew.filter((b) => b.fid === F.id && inP(b.d, P) && b.n[s.id]).sort((a, b) => (a.d < b.d ? -1 : 1));
    if (z.z == null && !B.length) return null;
    return h('div', { class: 'kb-fach' }, h('div', { class: 'kb-fz' }, h('i', { class: 'km-fdot', style: `--fc:${fachColor(F.name)}` }), h('b', F.name), h('span', { class: 'kb-fs ' + gradeTone(z.z) }, z.zFix ? z.zFix : 'Ø ' + (fmtG(z.z) || '–')), z.zFix && z.zAuto != null ? h('small', 'Ø ' + fmtG(z.zAuto)) : null),
      K.map((k) => { const X = B.filter((b) => b.kat === k.id); return X.length ? h('div', { class: 'kb-kat' }, h('span', { class: 'kb-kn' }, h('i', { style: `--kc:${k.farbe}` }), k.name), h('span', { class: 'kb-kl' }, X.map((b) => h('span', { class: 'kb-g ' + gradeTone((parseGrade(b.n[s.id]) || {}).v), title: (b.t || k.name) + ', ' + fmtD(b.d) }, h('b', b.n[s.id].replace('-', '−')), h('small', fmtD(b.d))))), h('span', { class: 'kb-ks' }, 'Ø ' + fmtG(z[k.id]))) : null; }));
  }).filter(Boolean);
  const fz = of('fz'), by = (k) => fz.filter((e) => (e.st || 'offen') === k).length, offen = by('offen');
  const ha = (t) => { const X = of(t), T = KS_HS[t], n = (k) => X.filter((e) => (e.hs || 'f') === k).length, fa = {}; X.forEach((e) => { if (e.fach) fa[e.fach] = (fa[e.fach] || 0) + 1; }); return [kbZahlen([[n('f'), 'fehlt', 'rot'], [n('u'), 'unvollständig', 'gelb'], [n('n'), T.nl, 'gruen']]), Object.keys(fa).length > 1 ? h('p', { class: 'kb-fa' }, Object.entries(fa).sort((a, b) => b[1] - a[1]).map(([f, x]) => f + ' ' + x + '×').join(' · ')) : null]; };
  const N = L.filter((e) => ['notiz', 'vorfall', 'lob'].includes(e.typ)).sort((a, b) => (a.d < b.d ? 1 : -1)), zu = Store.get('ks.notizzu', false);
  const nach = nachListe(c).filter((x) => x.s.id === s.id);
  body.append(h('div', { class: 'ks-seg' }, seg([['h1', '1. Halbjahr'], ['h2', '2. Halbjahr'], ['sj', 'Schuljahr']], st.per, (v) => { st.per = v; draw(); })),
    h('div', { class: 'kb-blick' },
      h('div', { class: 'kb-sp' }, karte('Noten', noten.length ? noten : h('p', { class: 'kb-leer' }, 'Noch keine.')), nach.length ? karte('Nachschreiben', nach.map((x) => h('p', { class: 'kb-n' }, h('b', x.b.t || nbKat(x.F, x.b.kat).name), ' ' + x.F.name + ', ' + fmtD(x.b.d)))) : null),
      h('div', { class: 'kb-sp' }, karte('Fehlzeiten', kbZahlen([[by('e'), 'entschuldigt', 'gelb'], [by('u'), 'unentschuldigt', 'rot'], offen ? [offen, 'offen', ''] : null, [of('vsp').length, 'verspätet', 'blau']].filter(Boolean))),
        karte('Hausaufgaben', ha('ha')), karte('Material', ha('mat')),
        N.length ? karte('Notizen', zu ? null : N.map((e) => h('p', { class: 'kb-n ' + e.typ }, h('small', NB_TYP[e.typ] + (e.fach ? ' · ' + e.fach : '') + ' · ' + fmtD(e.d)), h('span', e.text))), ibtn(zu ? 'eyeoff' : 'eye', zu ? 'Notizen zeigen' : 'Notizen verdecken', () => { Store.set('ks.notizzu', !zu); draw(); }, 'kb-auge')) : null)));
}
