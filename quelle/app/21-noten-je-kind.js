/* ===================== v31: Noten eintragen je Kind, Tab-Taste, Klassen frei anordnen ===================== */

Object.assign(ICONS, { reorder: '<path d="M8 19V5M5 8l3-3 3 3M16 5v14M13 16l3 3 3-3"/>' });
/* Reihenfolge der Klassen: alphabetisch, bis du sie selbst verschiebst */
function clsSort() {
  if (Store.get('cls.manual', false)) return;
  S.classes.sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
}

/* ---------- Noten eintragen: ein Blatt je Kind, mit Note, Tendenz und Durchschnitten ---------- */
const gsFmt2 = (v) => (v == null ? '–' : (Math.round(v * 100) / 100).toFixed(2).replace('.', ','));
function kmGradeSheet(c, C, F, b, s0, after) {
  const L = c.students; if (!L.length) return;
  let tab = 'erg', idx = Math.max(0, L.indexOf(s0)), tend = '';
  const key = (e) => {
    if (!sh.alive()) return;
    const all = document.querySelectorAll('.modal-back'); if (all[all.length - 1] !== sh.box.parentElement) return;
    if (tab !== 'erg') return;
    const t = e.target, inField = t && t.closest && t.closest('input,textarea,select');
    if (inField && !(t.id === 'gsIn' && /^(Tab|Enter)$/.test(e.key))) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-6]$/.test(e.key)) { e.preventDefault(); pick(+e.key); }
    else if (e.key === '+') { e.preventDefault(); setTend('+'); }
    else if (e.key === '-' || e.key === '−') { e.preventDefault(); setTend('-'); }
    else if (e.key === '=' || e.key === '0') { e.preventDefault(); setTend(''); }
    else if (e.key === 'Tab' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault(); if (t && t.id === 'gsIn') commitIn(t);
      go(e.key === 'Tab' && e.shiftKey ? -1 : 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(-1); }
    else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); setG(''); }
  };
  const sh = kmSheet(() => { document.removeEventListener('keydown', key, true); if (after) after(); });
  sh.box.classList.add('gs-sheet');
  document.addEventListener('keydown', key, true);
  const cur = () => L[idx];
  const setG = (v) => { const s = cur(); if (v) b.n[s.id] = v; else delete b.n[s.id]; Vault.save(); draw(); };
  const pick = (n) => { let raw = n + tend; if (!parseGrade(raw)) raw = String(n); setG(raw); };
  const setTend = (t) => { tend = t; const m = /^([1-6])/.exec(b.n[cur().id] || ''); if (m && /^[1-6][+-]?$/.test(b.n[cur().id])) pick(+m[1]); else draw(); };
  const go = (k) => { const n = idx + k; if (n < 0 || n >= L.length) { toast(n < 0 ? 'Das ist das erste Kind der Liste.' : 'Das war das letzte Kind der Liste.'); return; } idx = n; const r = b.n[cur().id] || ''; tend = /\+$/.test(r) ? '+' : /-$/.test(r) ? '-' : ''; draw(); };
  const commitIn = (inp) => { const v = inp.value.trim(); if (!v) { if (b.n[cur().id]) setG(''); return; } const g = parseGrade(v); if (g) { if (g.raw !== b.n[cur().id]) setG(g.raw); } else toast('»' + v + '« ist keine Note. Erlaubt sind 1 bis 6, mit + oder −, oder zum Beispiel 2,5.'); };
  const per = () => (inP(b.d, kmPer('h1')) ? kmPer('h1') : kmPer('h2'));
  const draw = () => {
    if (!sh.alive()) return;
    const s = cur(), nm = kmName(s), raw = b.n[s.id] || '', g = parseGrade(raw), k = nbKat(F, b.kat), K = nbKats(F, C);
    const m = /^([1-6])[+-]?$/.exec(raw), curN = m ? +m[1] : null;
    if (m) tend = /\+$/.test(raw) ? '+' : /-$/.test(raw) ? '-' : '';
    const vals = L.map((x) => parseGrade(b.n[x.id])).filter(Boolean).map((x) => x.v), avg = vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : null;
    const segEl = seg([['ueb', 'Übersicht'], ['erg', 'Ergebnisse']], tab, (v) => { tab = v; draw(); });
    const menu = (e) => mpPop(e.currentTarget, [
      ['trash', 'Note löschen', () => setG(''), true],
      ['print', 'Bewertung drucken', () => printSheet([h('div', { class: 'el-print' }, h('h1', F.name + ': ' + (b.t || k.name) + ' vom ' + kmDate(b.d)), h('p', mpClassLabel(c) + ' · Ø ' + gsFmt2(avg)), h('table', h('tbody', L.map((x) => h('tr', h('td', x.name), h('td', b.n[x.id] || '')))))) ], false)]]);
    let body;
    if (tab === 'erg') {
      const ava = kmAva(s, 64); ava.classList.add('ks-ava');
      const z = nbCalc(C, F, s.id, per());
      const inp = h('input', { class: 'inp gs-in', id: 'gsIn', value: raw && !curN ? raw : '', placeholder: 'Andere Note eintippen, zum Beispiel 2,5', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'next', onchange: (e) => commitIn(e.target) });
      if (!b.k) b.k = {};
      const kom = h('textarea', { class: 'inp gs-kom', rows: 2, placeholder: 'Kommentar hinzufügen', onchange: (e) => { const v = e.target.value.trim(); if (v) b.k[s.id] = v; else delete b.k[s.id]; Vault.save(); } }, b.k[s.id] || '');
      body = h('div', { class: 'km-shb gs-body' },
        h('div', { class: 'gs-nav' }, kmIco('back', 'Vorheriges Kind', () => go(-1), 'sm'),
          h('div', { class: 'gs-who' }, ava, h('div', { class: 'gs-wn' }, h('b', nm.first || nm.last), nm.first ? h('span', nm.last) : null), h('span', { class: 'gs-pos' }, (idx + 1) + ' von ' + L.length)),
          kmIco('right', 'Nächstes Kind', () => go(1), 'sm')),
        h('p', { class: 'gs-kavg' }, 'Klasse Ø ' + gsFmt2(avg)),
        h('div', { class: 'gs-six', role: 'group', 'aria-label': 'Note' }, [1, 2, 3, 4, 5, 6].map((n) => h('button', { type: 'button', class: 'gs-b' + (curN === n ? ' on' : ''), 'aria-pressed': String(curN === n), onclick: () => pick(n) }, String(n)))),
        h('div', { class: 'gs-tend', role: 'group', 'aria-label': 'Tendenz' }, [['', '='], ['+', '+'], ['-', '−']].map(([v, l]) => h('button', { type: 'button', class: 'gs-b' + (tend === v ? ' on' : ''), 'aria-label': v === '' ? 'ohne Tendenz' : v === '+' ? 'Tendenz plus' : 'Tendenz minus', onclick: () => setTend(v) }, l))),
        h('div', { class: 'gs-cur' }, h('span', 'Note'), h('b', { class: gradeTone(g && g.v) }, raw || '–'), raw ? h('button', { type: 'button', class: 'km-link', onclick: () => setG('') }, 'Löschen') : null),
        inp,
        h('div', { class: 'gs-sum' }, h('span', { class: 'gs-c gs-tot' }, h('small', 'Gesamt'), h('b', 'Ø ' + (fmtG(z.z) || '–'))),
          K.map((q) => h('span', { class: 'gs-c', style: `--kc:${q.farbe}` }, h('small', q.name), h('b', 'Ø ' + (fmtG(z[q.id]) || '–'))))),
        kom,
        h('p', { class: 'ks-hint' }, 'Mit der Tastatur: Ziffer 1 bis 6, dann + oder −. Tab oder Enter springt zum nächsten Kind, Shift und Tab zurück.'));
    } else {
      const tIn = h('input', { class: 'gs-f', value: b.t || '', placeholder: k.name, onchange: (e) => { b.t = e.target.value.trim(); Vault.save(); } });
      const kIn = h('input', { class: 'gs-f', value: b.kurz || '', placeholder: k.kurz, maxlength: 6, onchange: (e) => { b.kurz = e.target.value.trim(); Vault.save(); } });
      const dIn = h('input', { class: 'gs-f', type: 'date', value: b.d || '', onchange: (e) => { if (e.target.value) { b.d = e.target.value; Vault.save(); } } });
      const kSel = h('select', { class: 'gs-f', onchange: (e) => { b.kat = e.target.value; Vault.save(); draw(); } }, K.map((q) => h('option', { value: q.id }, q.name))); kSel.value = b.kat;
      const gws = NB_GW.some((x) => x[0] === (b.g || 1)) ? NB_GW : NB_GW.concat([[b.g, String(b.g).replace('.', ',')]]);
      const gSel = h('select', { class: 'gs-f', onchange: (e) => { b.g = +e.target.value; Vault.save(); } }, gws.map(([v, l]) => h('option', { value: String(v) }, '× ' + l))); gSel.value = String(b.g || 1);
      const desc = h('textarea', { class: 'inp gs-kom', rows: 3, placeholder: 'Beschreibung hinzufügen', onchange: (e) => { b.desc = e.target.value.trim(); Vault.save(); } }, b.desc || '');
      const r = (l, el) => h('label', { class: 'ks-r gs-r' }, h('span', { class: 'ks-l' }, l), el);
      body = h('div', { class: 'km-shb gs-body' },
        h('section', { class: 'ks-sec' }, h('h3', 'Angaben zur Bewertung'), h('div', { class: 'ks-box' }, r('Bezeichnung', tIn), r('Kürzel', kIn), r('Datum', dIn), r('Kategorie', kSel), r('Gewichtung', gSel), r('Fach', h('span', { class: 'ks-v' }, F.name)))),
        h('section', { class: 'ks-sec' }, h('h3', 'Weitere Beschreibung'), desc));
    }
    sh.box.replaceChildren(kmSheetHead(kmIco('x', 'Schließen', sh.close), h('div', { class: 'gs-seg' }, segEl), kmIco('more', 'Mehr', menu)), body);
  };
  draw();
  return sh;
}

/* ---------- Klassen in der Seitenleiste frei anordnen ---------- */
Mappe.drawSide = ((orig) => function () {
  orig.call(this);
  const side = this.ui && this.ui.side; if (!side) return;
  const list = side.querySelector('.mp-classes'); if (!list) return;
  const edit = !!this.sideEdit;
  const sec = [...side.querySelectorAll('.mp-sec')].find((x) => /Aktive Klassen/.test(x.textContent));
  const nKl = S.classes.filter((c) => c.kind !== 'gruppe').length;
  /* Kopfzeilen schlank: kleine Symbole statt Text, alles in einer Zeile */
  side.querySelectorAll('.mp-sec .mp-addg').forEach((x) => { const lab = x.id === 'mpAddClass' ? 'Klasse hinzufügen' : 'Gruppe hinzufügen'; x.classList.add('sd-ib'); x.title = lab; x.setAttribute('aria-label', lab); x.replaceChildren(icon('plus', 17)); });
  if (sec) {
    const tools = h('span', { class: 'sd-tools' });
    if (nKl > 1 && !Store.get('side.akt', false)) tools.append(h('button', { type: 'button', class: 'mp-addg sd-ib sd-edit' + (edit ? ' on' : ''), title: edit ? 'Fertig' : 'Reihenfolge ändern', 'aria-label': edit ? 'Fertig' : 'Reihenfolge ändern', 'aria-pressed': String(edit), onclick: () => { this.sideEdit = !edit; this.drawSide(); } }, icon(edit ? 'check' : 'reorder', 16)));
    const add = sec.querySelector('#mpAddClass'); if (add) tools.append(add);
    sec.append(tools); sec.classList.add('sd-sec');
  }
  if (!edit) return;
  list.classList.add('sd-editing');
  const rows = () => [...list.querySelectorAll('.mp-cls.kl')];
  rows().forEach((row) => {
    row.append(h('span', { class: 'sd-grip', 'aria-label': 'Zum Verschieben ziehen', title: 'Zum Verschieben ziehen' }, icon('grip', 16)));
    row.addEventListener('click', (e) => { e.stopImmediatePropagation(); e.preventDefault(); }, true);
  });
  list.append(h('button', { type: 'button', class: 'sd-abc', onclick: () => { Store.set('cls.manual', false); clsSort(); save('classes'); bus.emit('classes'); this.sideEdit = false; this.drawSide(); toast('Klassen sind wieder alphabetisch sortiert.'); } }, 'Alphabetisch sortieren'));
  list.querySelectorAll('.sd-grip').forEach((grip) => {
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const row = grip.closest('.mp-cls'); let y0 = e.clientY;
      row.classList.add('sd-drag'); grip.setPointerCapture(e.pointerId);
      const move = (ev) => {
        const dy = ev.clientY - y0; row.style.transform = `translateY(${dy}px)`;
        const R = rows(), i = R.indexOf(row), mid = row.getBoundingClientRect().top + row.offsetHeight / 2;
        const prev = R[i - 1], next = R[i + 1];
        if (prev && mid < prev.getBoundingClientRect().top + prev.offsetHeight / 2) { const h0 = prev.offsetHeight; prev.before(row); y0 -= h0; row.style.transform = `translateY(${ev.clientY - y0}px)`; }
        else if (next && mid > next.getBoundingClientRect().top + next.offsetHeight / 2) { const h0 = next.offsetHeight; next.after(row); y0 += h0; row.style.transform = `translateY(${ev.clientY - y0}px)`; }
      };
      const up = () => {
        grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
        row.classList.remove('sd-drag'); row.style.transform = '';
        const ids = rows().map((r) => r.dataset.cid), kl = ids.map((id) => S.classes.find((c) => c.id === id)).filter(Boolean);
        const rest = S.classes.filter((c) => !kl.includes(c));
        S.classes = kl.concat(rest); Store.set('cls.manual', true); save('classes'); bus.emit('classes');
      };
      grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
    });
  });
})(Mappe.drawSide);

/* ---------- Tab-Taste: in »Namen bearbeiten« von Feld zu Feld und in die nächste Zeile ---------- */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || !e.target || !e.target.classList || !e.target.classList.contains('nm-c')) return;
  const box = e.target.closest('.nm-list'); if (!box) return;
  const F = [...box.querySelectorAll('input.nm-c')], i = F.indexOf(e.target), n = F[i + (e.shiftKey ? -1 : 1)];
  if (!n) return;
  e.preventDefault(); const j = i + (e.shiftKey ? -1 : 1); n.focus(); if (n.select && n.type !== 'date') n.select();
  setTimeout(() => { const b2 = document.querySelector('.nm-list'); if (!b2 || b2.contains(document.activeElement)) return; const G = [...b2.querySelectorAll('input.nm-c')][j]; if (G) { G.focus(); if (G.select && G.type !== 'date') G.select(); } }, 60);
}, true);

