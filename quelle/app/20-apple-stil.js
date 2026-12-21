/* ===================== v30: aufgeräumt und mehr wie eine Apple-App ===================== */


/* Menü oben links: nur, was es unten in der Leiste und in der Seitenleiste nicht schon gibt */

/* Notentabelle ohne Fach: gleich die Fächerliste mit »Fach hinzufügen« */
/* Schülerblatt, Noten: zuerst alle Fächer im Überblick, dann jedes Fach einzeln */
/* Noten im Schülerblatt: erst alle Fächer, ein Fach antippen zeigt dessen Noten */
function ksNoten(o) {
  const { s, C, st, draw, body } = o;
  if (!C.faecher.length) { body.append(h('p', { class: 'km-calm' }, 'Noch kein Fach angelegt.')); return; }
  if (st.fid == null) st.fid = '*';
  const n = C.faecher.length, pos = st.fid === '*' ? -1 : C.faecher.findIndex((x) => x.id === st.fid);
  const go = (k) => { let i = pos + k; if (i < -1) i = n - 1; if (i >= n) i = -1; st.fid = i < 0 ? '*' : C.faecher[i].id; st.kat = '*'; draw(); };
  if (st.fid !== '*' && pos >= 0) {
    ksNotenFach(o);
    const head = body.querySelector('.ks-fach');
    if (head) { head.querySelector('.km-ico[aria-label="Fach davor"]').replaceWith(kmIco('back', 'Fach davor', () => go(-1), 'sm')); head.querySelector('.km-ico[aria-label="Nächstes Fach"]').replaceWith(kmIco('right', 'Nächstes Fach', () => go(1), 'sm'));
      head.before(h('button', { type: 'button', class: 'km-link ks-allf', onclick: () => { st.fid = '*'; draw(); } }, icon('back', 16), 'Alle Fächer')); }
    return;
  }
  const P = kmPer(st.per);
  const rows = C.faecher.map((F) => ({ F, K: nbKats(F, C), z: nbCalc(C, F, s.id, P) }));
  const zs = rows.map((r) => r.z.z).filter((v) => v != null), avg = zs.length ? zs.reduce((a, v) => a + v, 0) / zs.length : null;
  const head = h('div', { class: 'ks-fach' }, kmIco('back', 'Fach davor', () => go(-1), 'sm'),
    h('span', { class: 'ks-fn' }, h('b', 'Alle Fächer')), h('span', { class: 'ks-fz ' + gradeTone(avg) }, 'Ø ' + (fmtG(avg) || '–')), kmIco('right', 'Nächstes Fach', () => go(1), 'sm'));
  const per = h('div', { class: 'ks-seg' }, seg([['h1', '1. Halbjahr'], ['h2', '2. Halbjahr'], ['sj', 'Schuljahr']], st.per, (v) => { st.per = v; draw(); }));
  const cards = rows.map(({ F, K, z }) => {
    const nB = C.bew.filter((b) => b.fid === F.id && inP(b.d, P) && parseGrade(b.n[s.id])).length;
    return h('button', { type: 'button', class: 'km-fach ks-fcard', onclick: () => { st.fid = F.id; st.kat = '*'; draw(); } },
      h('div', { class: 'km-fh' }, h('span', { class: 'ks-fn' }, h('i', { class: 'km-fdot', style: `--fc:${fachColor(F.name)}` }), h('b', F.name), h('small', nB + (nB === 1 ? ' Note' : ' Noten'))),
        h('span', { class: 'km-fz ' + gradeTone(z.z) }, 'Ø ' + (fmtG(z.z) || '–')), h('span', { class: 'km-chev' }, icon('right', 16))),
      h('div', { class: 'km-kats' }, K.map((k) => h('span', { class: 'km-kat', style: `--kc:${k.farbe}` }, h('small', k.name), h('b', 'Ø ' + (fmtG(z[k.id]) || '–'))))));
  });
  body.append(head, per, h('div', { class: 'ks-fcards' }, cards),
    h('p', { class: 'ks-hint' }, 'Ein Fach antippen für den Notenverlauf und alle Bewertungen. Der Durchschnitt oben ist der Mittelwert der Zeugnisnoten aller Fächer.'));
}

