/* ---------- Strichliste (Hausaufgaben, Material, Verspätung) und Elternbriefe nach Ivans Vorlage ---------- */
const BRIEF_LOGO = 'data:image/png;base64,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';
const BRIEF_TYP = {
  ha: { kurz: 'Hausaufgaben', label: 'Hausaufgaben vergessen', titel: 'Vergessene Hausaufgaben', box: true,
    text: 'Sehr geehrte Eltern und Erziehungsberechtigte,\n\n{name} konnte am {am} zum {anzahl}. Mal die Hausaufgaben im Fach {fach} nicht vollständig vorlegen.\n\nDie Hausaufgaben dienen dem Wiederholen und Üben des Unterrichtsstoffes; werden sie nicht erledigt, besteht die Gefahr eines Leistungsabfalls.\n\nIch bitte Sie in dieser Sache um Ihre Mitwirkung: Sprechen Sie bitte mit Ihrem Kind und machen auch Sie deutlich, wie wichtig die regelmäßige Erledigung der Hausaufgaben ist.\n\nIch gehe davon aus, dass wir uns gemeinsam um das Fortkommen Ihres Kindes bemühen, und danke Ihnen für Ihre Kooperation.' },
  mat: { kurz: 'Material', label: 'Material vergessen', titel: 'Vergessenes Unterrichtsmaterial', box: false,
    text: 'Sehr geehrte Eltern und Erziehungsberechtigte,\n\n{name} hatte am {am} zum {anzahl}. Mal das Unterrichtsmaterial im Fach {fach} nicht dabei.\n\nOhne Material kann Ihr Kind im Unterricht nur eingeschränkt mitarbeiten. Bitte achten Sie gemeinsam mit Ihrem Kind darauf, dass die Schultasche vollständig gepackt ist.\n\nIch gehe davon aus, dass wir uns gemeinsam um das Fortkommen Ihres Kindes bemühen, und danke Ihnen für Ihre Kooperation.' },
  vsp: { kurz: 'Verspätungen', label: 'Verspätet', titel: 'Wiederholte Verspätungen', box: false,
    text: 'Sehr geehrte Eltern und Erziehungsberechtigte,\n\n{name} ist am {am} zum {anzahl}. Mal zu spät zum Unterricht erschienen.\n\nPünktlichkeit ist die Voraussetzung dafür, dass der Unterricht für alle ungestört beginnen kann. Bitte sprechen Sie mit Ihrem Kind darüber.\n\nIch gehe davon aus, dass wir uns gemeinsam um das Fortkommen Ihres Kindes bemühen, und danke Ihnen für Ihre Kooperation.' },
};
const BRIEF_KOPF = { schule: 'Oberschule Uelsen', zeilen: 'Hardinger Weg 6 · 49843 Uelsen\nTel. +49 5942 9203-80\nsekretariat@obs-uelsen.de', ort: 'Uelsen' };
const BRIEF_STD = { haupt: [3, 5], neben: [2, 4] };

/* Striche als Fünferbündel */
function tallyMarks(n) {
  const out = h('span', { class: 'tally', 'aria-label': n + ' Striche' });
  for (let i = 0; i < Math.floor(n / 5); i++) out.append(h('span', { class: 'tg tg5' }, h('i'), h('i'), h('i'), h('i'), h('s')));
  if (n % 5) out.append(h('span', { class: 'tg' }, ...Array.from({ length: n % 5 }, () => h('i'))));
  return out;
}

const Briefe = {
  cfg() { return Object.assign({ mat: [3, 5], vsp: [3, 5], proFach: true, lehrkraft: '', doppelt: false }, Store.get('brief.cfg2', {})); },
  std() { return Object.assign({}, BRIEF_STD, Store.get('brief.std', {})); },
  tpl(typ) { return Object.assign({ titel: BRIEF_TYP[typ].titel, text: BRIEF_TYP[typ].text }, (Store.get('brief.tpl2', {}) || {})[typ]); },
  kopf() { return Object.assign({}, BRIEF_KOPF, Store.get('brief.kopf2', {})); },
  logo() { const l = Store.get('brief.logo2', 'std'); return l === 'std' ? BRIEF_LOGO : l; },
  list() { if (!Vault.data.briefe) Vault.data.briefe = []; return Vault.data.briefe; },
  haupt(fach) { const k = fachKey(fach || ''), m = Store.get('brief.art', {}); if (m[k]) return m[k] === 'haupt'; return !!fach && nbPreset(fach) === 'haupt'; },
  /* Ab wie vielen Strichen der 1. und der 2. Brief fällig sind */
  stufen(typ, fach) {
    if (typ !== 'ha') return this.cfg()[typ];
    const own = (Store.get('brief.stufen', {}) || {})[fachKey(fach || '')]; if (own) return own;
    return this.std()[this.haupt(fach) ? 'haupt' : 'neben'];
  },
  /* Schwellen: 1. Brief, 2. Brief, danach im selben Abstand weiter (z. B. 2, 4, 6, 8) */
  thresholds(st, upto) { const a = st[0], b = Math.max(st[1], a + 1), out = [a, b], step = b - a; let t = b; while (t + step <= upto) { t += step; out.push(t); } return out; },
  groups(cid, sid, typ) {
    const P = nbPeriod('hj'), list = Vault.data.entries.filter((e) => e.cid === cid && e.sid === sid && e.typ === typ && inP(e.d, P)).sort((a, b) => (a.d < b.d ? -1 : 1)), g = {};
    if (!this.cfg().proFach || typ === 'vsp') return list.length ? [{ fach: '', items: list }] : [];
    list.forEach((e) => { const k = e.fach || ''; (g[k] = g[k] || []).push(e); });
    return Object.keys(g).map((k) => ({ fach: k, items: g[k] }));
  },
  sent(cid, sid, typ, fach) { const P = nbPeriod('hj'); return this.list().filter((b) => b.cid === cid && b.sid === sid && b.typ === typ && (b.fach || '') === (fach || '') && inP(b.d, P)); },
  status(c, s, typ, g) {
    const n = g.items.length, T = this.thresholds(this.stufen(typ, g.fach), n).filter((t) => t <= n), done = this.sent(c.id, s.id, typ, g.fach), top = Math.max(0, ...done.map((b) => b.stufe || b.n || 0));
    const t = T.length ? T[T.length - 1] : 0;
    return { n, due: t && t > top ? t : 0, level: t ? T.indexOf(t) : -1, done };
  },
  due() {
    if (!Vault.open()) return [];
    const out = [];
    S.classes.forEach((c) => { if (c.kind === 'gruppe') return; c.students.forEach((s) => ['ha', 'mat', 'vsp'].forEach((typ) => this.groups(c.id, s.id, typ).forEach((g) => { const st = this.status(c, s, typ, g); if (st.due) out.push({ c, s, typ, fach: g.fach, n: st.n, stufe: st.due, level: st.level, items: g.items }); }))); });
    return out;
  },
  /* Nach einem neuen Strich: Erinnerung anlegen und fragen, ob der Brief gleich erstellt werden soll */
  async after(c, s, typ, fach) {
    if (!Vault.open() || !BRIEF_TYP[typ]) return;
    const g = this.groups(c.id, s.id, typ).find((x) => typ === 'vsp' || !this.cfg().proFach || x.fach === (fach || '')); if (!g) return;
    const st = this.status(c, s, typ, g); if (!st.due || st.due !== st.n) return;
    const nr = st.level === 0 ? '1. Brief' : (st.level + 1) + '. Brief';
    if (!Vault.data.rem.some((r) => !r.done && r.src === 'brief' && r.sid === s.id && r.typ === typ && (r.fach || '') === g.fach)) { Vault.data.rem.push({ id: uid(), cid: c.id, sid: s.id, d: isoToday(), t: 'Elternbrief (' + nr + '): ' + BRIEF_TYP[typ].kurz + ', ' + st.n + '×' + (g.fach ? ' in ' + g.fach : ''), done: 0, src: 'brief', typ, fach: g.fach }); Vault.save(); bus.emit('org'); }
    const r = await Dialog.open({ title: nr + ' fällig', body: [h('p', s.name + ' hat jetzt ' + st.n + '× „' + BRIEF_TYP[typ].label + '“' + (g.fach ? ' in ' + g.fach : '') + '.'), st.level > 0 && BRIEF_TYP[typ].box ? h('p', 'Ab jetzt mit Nacharbeit.') : null, h('p', { class: 'hint' }, 'Eine Erinnerung steht unter »Erinnern« und in der Übersicht. Du kannst den Brief auch später erstellen.')],
      buttons: [{ label: 'Später', value: false }, { label: 'Brief jetzt erstellen', value: true, primary: true }] });
    if (r) this.letter(c, s, typ, g.fach);
  },
  fill(str, v) { return String(str || '').replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)).replace(/(\d\.)\./g, '$1'); },
  dlong: (iso) => (iso ? new Date(iso + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''),
  /* Ein A5-Brief im Layout der Vorlage »Vergessene Hausaufgaben« */
  half(c, s, typ, o) {
    const k = this.kopf(), logo = this.logo(), lines = (t) => String(t || '').split('\n').map((x, i) => (i ? [h('br'), x] : x));
    const line = (val, label, cls) => h('div', { class: 'hb-line ' + (cls || '') }, h('div', { class: 'hb-l' }, val || '\u00a0'), h('span', label));
    return h('section', { class: 'hb' },
      h('header', { class: 'hb-head' }, logo ? h('img', { class: 'hb-logo', src: logo, alt: '' }) : h('span'), h('div', { class: 'hb-adr' }, h('span', k.schule), lines(k.zeilen))),
      h('div', { class: 'hb-bars' }, h('i'), h('i'), h('i')),
      h('p', { class: 'hb-ort' }, (k.ort ? k.ort + ', den ' : '') + this.dlong(o.datum)),
      h('p', { class: 'hb-kick' }, 'Elterninformation'), h('h2', { class: 'hb-title' }, o.titel),
      String(o.text || '').split(/\n\s*\n/).map((p) => h('p', { class: 'hb-p' }, lines(p))),
      BRIEF_TYP[typ].box ? h('div', { class: 'hb-box' }, h('p', { class: 'hb-kick' }, 'Nur bei wiederholtem Versäumnis'), h('p', { class: 'hb-p' }, 'Da Hausaufgaben zur Schulpflicht gehören, werden sie bei wiederholtem Versäumnis in der Schule nachgearbeitet.'),
        h('p', { class: 'hb-p hb-na' }, h('b', { class: 'hb-cb' }, o.nach ? '☒' : '☐'), ' Nacharbeit am ', h('u', o.nach && o.naDatum ? this.dlong(o.naDatum) : '\u00a0'.repeat(30)), ' in der ', h('u', o.nach && o.naStunde ? o.naStunde : '\u00a0'.repeat(5)), ' Stunde.')) : null,
      h('p', { class: 'hb-p hb-gruss' }, 'Mit freundlichen Grüßen'),
      line(o.lehrkraft, 'Unterschrift der Lehrkraft', 'hb-sig'),
      h('div', { class: 'hb-ret' }, h('p', h('span', { class: 'hb-kick' }, 'Kenntnisnahme'), h('span', { class: 'hb-small' }, ' · bitte unterschrieben zurückgeben')),
        h('p', { class: 'hb-p' }, 'Ich habe die vorstehende Mitteilung zur Kenntnis genommen und mit meinem Kind besprochen.' + (BRIEF_TYP[typ].box ? ' Einem Termin zur Nacharbeit – sofern oben angegeben – stimme ich zu.' : '')),
        h('div', { class: 'hb-two' }, line('', 'Datum', 'hb-d'), line('', 'Unterschrift Erziehungsberechtigte/r', 'hb-u'))));
  },
  async printLetter(c, s, typ, o) {
    pdfPreview(briefPdf(c, s, typ, o), pdfName('Elternbrief ' + natName(s.name) + ' ' + (o.datum || isoToday())), 'Elternbrief: ' + s.name);
  },
  async letter(c, s, typ, fach) {
    if (!Vault.open()) return toast('Bitte zuerst das Notenbuch entsperren.');
    const groups = this.groups(c.id, s.id, typ), g = groups.find((x) => x.fach === (fach || '')) || groups[0] || { fach: fach || '', items: [] };
    const st = this.status(c, s, typ, g), cfg = this.cfg(), tpl = this.tpl(typ), last = g.items[g.items.length - 1];
    const datum = h('input', { class: 'inp', type: 'date', id: 'brDatum', value: isoToday() }), am = h('input', { class: 'inp', type: 'date', id: 'brAm', value: last ? last.d : isoToday() });
    const anz = h('input', { class: 'inp', type: 'number', min: 1, id: 'brAnz', value: st.n || 1 }), fachIn = h('input', { class: 'inp', id: 'brFach', value: g.fach, placeholder: 'Fach' });
    const titel = h('input', { class: 'inp', id: 'brTitel', value: tpl.titel }), text = h('textarea', { class: 'inp brief-ta', id: 'brText', rows: 11 });
    let nach = BRIEF_TYP[typ].box && st.level > 0, doppelt = cfg.doppelt;
    const naD = h('input', { class: 'inp', type: 'date', id: 'brNaD' }), naS = h('input', { class: 'inp', id: 'brNaS', placeholder: 'z. B. 7.', style: 'max-width:110px' });
    const refill = () => { text.value = this.fill(tpl.text, { name: natName(s.name), vorname: firstName(s.name), klasse: c.name, fach: fachIn.value.trim() || '_____________', am: this.dlong(am.value), anzahl: anz.value || '__', datum: this.dlong(datum.value), lehrkraft: cfg.lehrkraft }); };
    refill(); [datum, am, anz, fachIn].forEach((x) => x.addEventListener('change', refill));
    const r = await Dialog.open({ title: (st.level > 0 ? (st.level + 1) + '. ' : '') + 'Elternbrief für ' + s.name, wide: true, body: [
      h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Datum des Briefs'), datum), h('label', { class: 'field' }, h('span', 'Vergessen am'), am), h('label', { class: 'field' }, h('span', 'zum … Mal'), anz), typ !== 'vsp' ? h('label', { class: 'field' }, h('span', 'Fach'), fachIn) : null),
      BRIEF_TYP[typ].box ? h('div', { class: 'br-na' }, toggle('Nacharbeit ankreuzen', nach, (v) => { nach = v; }, 'brNach'), h('label', { class: 'field' }, h('span', 'am'), naD), h('label', { class: 'field' }, h('span', 'in der … Stunde'), naS)) : null,
      h('label', { class: 'field' }, h('span', 'Überschrift'), titel), h('label', { class: 'field' }, h('span', 'Text (aus deiner Vorlage, hier frei änderbar)'), text),
      toggle('Zweites Exemplar rechts daneben', doppelt, (v) => { doppelt = v; }, 'brZwei'),
      h('p', { class: 'hint' }, 'Briefkopf mit Logo, Nacharbeit-Kasten und Abschnitt zur Kenntnisnahme kommen wie in der Vorlage dazu. Leere Felder werden als Linie gedruckt.')],
    buttons: [{ label: 'Abbrechen', value: null }, { label: 'Nur vermerken', value: 'mark' }, { label: 'Vermerken und PDF zeigen', value: 'print', primary: true }] });
    if (!r) return;
    const n = parseInt(anz.value, 10) || st.n;
    this.list().push({ id: uid(), cid: c.id, sid: s.id, typ, d: datum.value || isoToday(), fach: g.fach, n, stufe: Math.max(st.due || 0, n), nach: nach ? { d: naD.value, std: naS.value } : null });
    Vault.data.rem.forEach((x) => { if (!x.done && x.src === 'brief' && x.sid === s.id && x.typ === typ && (x.fach || '') === (g.fach || '')) x.done = Date.now(); });
    if (nach && naD.value) Vault.data.rem.push({ id: uid(), cid: c.id, sid: s.id, d: naD.value, t: 'Nacharbeit Hausaufgaben' + (fachIn.value.trim() ? ' ' + fachIn.value.trim() : '') + (naS.value ? ', ' + naS.value + ' Stunde' : ''), done: 0 });
    if (cfg.doppelt !== doppelt) Store.set('brief.cfg2', Object.assign(cfg, { doppelt }));
    Vault.save(); bus.emit('org'); bus.emit('briefe');
    if (r === 'print') this.printLetter(c, s, typ, { datum: datum.value || isoToday(), titel: titel.value.trim(), text: text.value, nach, naDatum: naD.value, naStunde: naS.value, lehrkraft: cfg.lehrkraft, doppelt });
    else toast('Brief vermerkt.');
  },
  /* Alle Fächer, die irgendwo vorkommen */
  faecher() { const set = new Map(); const add = (n) => { if (n && n.trim()) set.set(fachKey(n), n.trim()); }; Object.values(S.plan.cells).forEach((x) => add(x.fach)); if (Vault.open()) { Object.values(Vault.data.classes || {}).forEach((C) => (C.faecher || []).forEach((F) => add(F.name))); Vault.data.entries.forEach((e) => add(e.fach)); } return [...set.values()].sort((a, b) => a.localeCompare(b, 'de')); },
  async settings() {
    const cfg = this.cfg(), std = this.std(), tpls = Store.get('brief.tpl2', {}) || {}, kopf = this.kopf(), stufen = Object.assign({}, Store.get('brief.stufen', {})), art = Object.assign({}, Store.get('brief.art', {}));
    const pair = (arr, onch) => h('div', { class: 'br-pair' }, stepper(arr[0], 1, 30, (v) => { arr[0] = v; onch && onch(); }, (v) => '1. Brief ab ' + v), stepper(arr[1], 2, 40, (v) => { arr[1] = v; onch && onch(); }, (v) => '2. Brief ab ' + v));
    const stdH = std.haupt.slice(), stdN = std.neben.slice(), mat = cfg.mat.slice(), vsp = cfg.vsp.slice();
    const fl = h('div', { class: 'br-fl' });
    const paintF = () => fl.replaceChildren(...this.faecher().map((f) => { const k = fachKey(f), isH = art[k] ? art[k] === 'haupt' : nbPreset(f) === 'haupt', own = stufen[k];
      return h('div', { class: 'br-frow' }, h('span', { class: 'fach-chip', style: `--fc:${fachColor(f)}` }, h('i', { class: 'fach-dot' }), f), seg([['haupt', 'Hauptfach'], ['neben', 'Nebenfach'], ['eigen', 'Eigene']], own ? 'eigen' : isH ? 'haupt' : 'neben', (v) => { if (v === 'eigen') stufen[k] = (isH ? stdH : stdN).slice(); else { delete stufen[k]; art[k] = v; } paintF(); }), own ? pair(own) : h('span', { class: 'mp-dim' }, (isH ? stdH : stdN).join(' und ') + ' Striche')); }));
    paintF();
    let cur = 'ha';
    const tt = h('input', { class: 'inp', id: 'tplTitel' }), tx = h('textarea', { class: 'inp brief-ta', id: 'tplText', rows: 9 });
    const load = () => { const t = Object.assign({ titel: BRIEF_TYP[cur].titel, text: BRIEF_TYP[cur].text }, tpls[cur]); tt.value = t.titel; tx.value = t.text; };
    const keep = () => { if (tt.value !== BRIEF_TYP[cur].titel || tx.value !== BRIEF_TYP[cur].text) tpls[cur] = { titel: tt.value, text: tx.value }; else delete tpls[cur]; };
    load();
    const ks = h('input', { class: 'inp', id: 'bkS', value: kopf.schule }), kz = h('textarea', { class: 'inp', id: 'bkZ', rows: 3 }), ko = h('input', { class: 'inp', id: 'bkO', value: kopf.ort }); kz.value = kopf.zeilen;
    const lk = h('input', { class: 'inp', id: 'brLk', value: cfg.lehrkraft || '', placeholder: 'optional, steht über »Unterschrift der Lehrkraft«' });
    let logo = Store.get('brief.logo2', 'std');
    const logoIn = h('input', { type: 'file', accept: 'image/*', class: 'inp', id: 'brLogo' }), logoPrev = h('div', { class: 'br-logo' });
    const paintLogo = () => logoPrev.replaceChildren(...(logo ? [h('img', { src: logo === 'std' ? BRIEF_LOGO : logo, alt: 'Logo' }), h('button', { type: 'button', class: 'btn small', onclick: () => { logo = null; paintLogo(); } }, 'Ohne Logo'), logo !== 'std' ? h('button', { type: 'button', class: 'btn small', onclick: () => { logo = 'std'; paintLogo(); } }, 'Schullogo') : null] : [h('span', { class: 'hint' }, 'Kein Logo.'), h('button', { type: 'button', class: 'btn small', onclick: () => { logo = 'std'; paintLogo(); } }, 'Schullogo')]));
    logoIn.onchange = () => { const f = logoIn.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, 400 / img.width), cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); logo = cv.toDataURL('image/png'); paintLogo(); }; img.src = rd.result; }; rd.readAsDataURL(f); };
    paintLogo();
    const r = await Dialog.open({ title: 'Strichliste und Elternbriefe', wide: true, body: [
      h('h3', 'Hausaufgaben: ab wie vielen Strichen?'),
      h('div', { class: 'br-std' }, h('b', 'Hauptfächer'), pair(stdH, paintF), h('b', 'Nebenfächer'), pair(stdN, paintF)),
      h('p', { class: 'hint' }, 'Gezählt wird im laufenden Halbjahr je Fach. Nach dem 2. Brief geht es im selben Abstand weiter (z. B. 2, 4, 6 …). Ab dem 2. Brief ist »Nacharbeit« vorangekreuzt.'),
      h('div', { class: 'field' }, h('span', 'Fächer'), fl),
      h('h3', 'Material und Verspätung'), h('div', { class: 'br-std' }, h('b', 'Material'), pair(mat), h('b', 'Verspätet'), pair(vsp)),
      toggle('Striche je Fach zählen (sonst über alle Fächer)', cfg.proFach, (v) => { cfg.proFach = v; }, 'brProFach'),
      h('h3', 'Brieftexte'), seg([['ha', 'Hausaufgaben'], ['mat', 'Material'], ['vsp', 'Verspätung']], cur, (v) => { keep(); cur = v; load(); }),
      h('label', { class: 'field' }, h('span', 'Überschrift'), tt), h('label', { class: 'field' }, h('span', 'Text'), tx),
      h('p', { class: 'hint' }, 'Platzhalter: {name}, {vorname}, {klasse}, {fach}, {am}, {anzahl}, {datum}. Leerzeile = neuer Absatz.'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { delete tpls[cur]; load(); } }, 'Text der Vorlage wiederherstellen'),
      h('h3', 'Briefkopf'), h('div', { class: 'br-kopf' }, h('label', { class: 'field' }, h('span', 'Schule'), ks), h('label', { class: 'field' }, h('span', 'Adresse, Telefon, E-Mail'), kz), h('label', { class: 'field' }, h('span', 'Ort für das Datum'), ko)),
      h('label', { class: 'field' }, h('span', 'Logo'), logoIn), logoPrev, h('label', { class: 'field' }, h('span', 'Dein Name'), lk)],
    buttons: [{ label: 'Abbrechen', value: false }, { label: 'Speichern', value: true, primary: true }] });
    if (!r) return;
    keep(); cfg.lehrkraft = lk.value.trim(); cfg.mat = mat; cfg.vsp = vsp;
    Store.set('brief.cfg2', cfg); Store.set('brief.std', { haupt: stdH, neben: stdN }); Store.set('brief.stufen', stufen); Store.set('brief.art', art); Store.set('brief.tpl2', tpls);
    Store.set('brief.kopf2', { schule: ks.value, zeilen: kz.value, ort: ko.value }); Store.set('brief.logo2', logo);
    bus.emit('briefe'); toast('Gespeichert');
  },
};

/* Reiter »Strichliste« in der Mappe */
function mpStriche(body, c) {
  if (!Vault.open()) { body.append(h('div', { class: 'mp-scroll' }, mpTitle(c), mpCard('Strichliste', [mpRow('lock', 'Das Notenbuch ist gesperrt', 'Zum Entsperren antippen', () => Mappe.open('noten'))]))); return; }
  const ui = Object.assign({ typ: 'ha', fach: '*', per: 'hj' }, Store.get('striche.ui', {})); ui.date = isoToday(); /* neue Striche gelten immer für heute, andere Tage über »Nachtragen« */
  const C = Vault.cls(c.id), P = nbPeriod(ui.per);
  const faecher = [...new Set(C.faecher.map((F) => F.name).concat(Vault.data.entries.filter((e) => e.cid === c.id && e.fach).map((e) => e.fach)).concat(Object.values(S.plan.cells).filter((x) => x.fach && fold(x.klasse || '') === fold(c.name)).map((x) => x.fach)))];
  if (ui.fach !== '*' && !faecher.includes(ui.fach)) ui.fach = '*';
  const li = lessonInfo(), lessonFach = li.cur && li.cur.cell && fold(li.cur.cell.klasse || '') === fold(c.name) ? li.cur.cell.fach : '';
  const addFach = ui.fach !== '*' ? ui.fach : lessonFach || (faecher.length === 1 ? faecher[0] : '');
  const redo = () => { Store.set('striche.ui', ui); Mappe.drawMain(); };
  const ents = (sid) => Vault.data.entries.filter((e) => e.cid === c.id && e.sid === sid && e.typ === ui.typ && inP(e.d, P) && (ui.fach === '*' || ui.typ === 'vsp' || (e.fach || '') === ui.fach)).sort((a, b) => (a.d < b.d ? -1 : 1));
  const due = Briefe.due().filter((x) => x.c.id === c.id && x.typ === ui.typ);
  const askFach = async () => { if (ui.typ === 'vsp' || addFach) return addFach; if (!faecher.length) { const n = await Dialog.prompt('Für welches Fach?', '', { placeholder: 'z. B. Mathe' }); return n && n.trim(); }
    return Dialog.open({ title: 'Für welches Fach?', body: h('div', { class: 'chips' }, faecher.map((f) => h('button', { type: 'button', class: 'chip fach-chip', style: `--fc:${fachColor(f)}`, onclick: (e) => e.target.closest('.modal')._close(f) }, h('i', { class: 'fach-dot' }), f))), buttons: [{ label: 'Abbrechen', value: null }] }); };
  const add = async (s, n = 1, d = ui.date) => { const f = await askFach(); if (f == null || (ui.typ !== 'vsp' && !f)) return; for (let i = 0; i < n; i++) Vault.data.entries.push({ id: uid(), cid: c.id, sid: s.id, typ: ui.typ, d, fach: ui.typ === 'vsp' ? '' : f, text: '' }); Vault.save(); redo(); setTimeout(() => Briefe.after(c, s, ui.typ, f), 80); };
  const sub = (s) => { const l = ents(s.id); const e = l[l.length - 1]; if (!e) return toast('Kein Strich zum Entfernen.'); Vault.data.entries = Vault.data.entries.filter((x) => x !== e); Vault.save(); redo(); };
  const hist = async (s) => {
    const l = ents(s.id), br = Briefe.list().filter((b) => b.cid === c.id && b.sid === s.id && b.typ === ui.typ && inP(b.d, P));
    let nAdd = 1; const dAdd = h('input', { class: 'inp', type: 'date', id: 'stHistD', value: ui.date });
    const r = await Dialog.open({ title: s.name + ': ' + BRIEF_TYP[ui.typ].kurz, body: [l.length ? h('div', { class: 'org-list' }, l.map((e) => h('div', { class: 'org-row' }, h('span', fmtLong(e.d)), h('span', e.fach || ''), ibtn('x', 'Strich löschen', (ev) => { Vault.data.entries = Vault.data.entries.filter((x) => x !== e); Vault.save(); ev.target.closest('.org-row').remove(); })))) : h('p', { class: 'hint' }, 'Keine Striche in diesem Zeitraum.'),
      h('h3', 'Für einen anderen Tag nachtragen'), h('div', { class: 'row wrap' }, stepper(1, 1, 20, (v) => { nAdd = v; }, (v) => v + (v === 1 ? ' Strich' : ' Striche')), h('label', { class: 'field' }, h('span', 'Datum'), dAdd)),
      h('h3', 'Elternbriefe'), br.length ? h('div', { class: 'org-list' }, br.map((b) => h('div', { class: 'org-row' }, h('span', fmtLong(b.d)), h('span', (b.fach || '') + ' · beim ' + b.n + '. Mal' + (b.nach ? ' · mit Nacharbeit' : '')), ibtn('x', 'Vermerk löschen', (ev) => { Vault.data.briefe = Briefe.list().filter((x) => x !== b); Vault.save(); ev.target.closest('.org-row').remove(); })))) : h('p', { class: 'hint' }, 'Noch kein Brief vermerkt.')],
      buttons: [{ label: 'Brief vermerken', value: 'brief' }, { label: 'Striche nachtragen', value: 'add' }, { label: 'Schließen', value: true, primary: true }] });
    if (r === 'add') return add(s, nAdd, dAdd.value || ui.date);
    if (r === 'brief') return Briefe.letter(c, s, ui.typ, ui.fach !== '*' ? ui.fach : (l[l.length - 1] || {}).fach || '').then(redo);
    redo();
  };
  const rows = c.students.map((s) => {
    const l = ents(s.id), d = due.find((x) => x.s.id === s.id && (ui.fach === '*' || x.fach === ui.fach || ui.typ === 'vsp')), sent = Briefe.list().filter((b) => b.cid === c.id && b.sid === s.id && b.typ === ui.typ && inP(b.d, P) && (ui.fach === '*' || ui.typ === 'vsp' || b.fach === ui.fach));
    return h('div', { class: 'st-row' + (d ? ' due' : '') },
      h('button', { type: 'button', class: 'st-name', onclick: () => hist(s) }, avatar(s.name), h('span', h('b', s.name), h('small', { class: 'mp-dim' }, (l.length ? l.length + '× im Zeitraum' : 'keine Striche') + (sent.length ? ' · ' + sent.length + (sent.length === 1 ? ' Brief' : ' Briefe') : '')))),
      h('button', { type: 'button', class: 'st-marks', onclick: () => hist(s), 'aria-label': 'Verlauf von ' + s.name }, tallyMarks(l.length)),
      d ? h('button', { type: 'button', class: 'btn small primary st-brief', onclick: () => Briefe.letter(c, s, ui.typ, d.fach).then(redo) }, icon('letter', 16), (d.level + 1) + '. Brief' + (d.fach && ui.fach === '*' ? ' ' + d.fach : '')) : h('span'),
      h('div', { class: 'st-pm' }, h('button', { type: 'button', class: 'st-btn', 'aria-label': 'Strich entfernen bei ' + s.name, onclick: () => sub(s) }, '−'), h('button', { type: 'button', class: 'st-btn plus', 'aria-label': 'Strich für ' + s.name, onclick: () => add(s) }, '+')));
  });
  const stInfo = ui.typ === 'ha' ? (ui.fach !== '*' ? ui.fach + ': ' + Briefe.stufen('ha', ui.fach).join(' und ') + ' Striche' : 'Hauptfächer ' + Briefe.std().haupt.join(' und ') + ', Nebenfächer ' + Briefe.std().neben.join(' und ') + ' Striche') : Briefe.cfg()[ui.typ].join(' und ') + ' Striche';
  const head = h('div', { class: 'st-head' },
    seg([['ha', 'Hausaufgaben'], ['mat', 'Material'], ['vsp', 'Verspätet']], ui.typ, (v) => { ui.typ = v; redo(); }),
    ui.typ !== 'vsp' ? h('div', { class: 'chips' }, [['*', 'Alle Fächer']].concat(faecher.map((f) => [f, f])).map(([v, l]) => h('button', { type: 'button', class: 'chip' + (v !== '*' ? ' fach-chip' : '') + (ui.fach === v ? ' on' : ''), style: v !== '*' ? `--fc:${fachColor(v)}` : null, onclick: () => { ui.fach = v; redo(); } }, v !== '*' ? h('i', { class: 'fach-dot' }) : null, l))) : null,
    h('div', { class: 'row wrap' },
      ui.typ !== 'vsp' && addFach ? h('span', { class: 'mp-dim' }, 'für ' + addFach) : null, seg([['hj', 'Halbjahr'], ['sj', 'Schuljahr']], ui.per, (v) => { ui.per = v; redo(); })));
  const tools = h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn small', onclick: () => Briefe.settings().then(redo) }, icon('gear', 18), 'Briefe und Grenzen'));
  body.append(h('div', { class: 'mp-scroll' }, mpTitle(c, tools), head,
    c.students.length ? h('div', { class: 'mp-list st-list' }, rows) : h('p', { class: 'mp-dim' }, 'Hier stehen noch keine Namen.')));
}

/* Farbwelt in den Einstellungen: Standard oder eine der drei Pastell-Richtungen */
const PALETTES = [['', 'Standard', ['#0E5A61', '#EDF2F1', '#3A78D8']], ['salbei', 'Salbei und Creme', ['#4F7A5C', '#F3F1EA', '#DDEADF']], ['lavendel', 'Lavendel und Wolke', ['#6A5FC1', '#F4F3FA', '#E6E2F8']], ['pfirsich', 'Pfirsich und Sand', ['#B85A3C', '#FAF4EE', '#F7E1D6']]];
function palPicker() {
  const box = h('div', { class: 'pal-pick' });
  const paint = () => box.replaceChildren(...PALETTES.map(([k, l, cols]) => h('button', { type: 'button', class: 'pal-opt' + ((S.settings.palette || '') === k ? ' on' : ''), 'aria-pressed': String((S.settings.palette || '') === k), onclick: () => { S.settings.palette = k; save('settings'); Shell.applyTheme(); paint(); } }, h('span', { class: 'pal-sw' }, cols.map((c) => h('i', { style: `background:${c}` }))), l)));
  paint(); return box;
}

/* ---------- Excel-Dateien (.xlsx) ohne Zusatzbibliothek lesen: erstes Tabellenblatt als Zeilen ---------- */
async function xlsxRows(buf) {
  const b = new Uint8Array(buf), dv = new DataView(buf), td = new TextDecoder('utf-8');
  let e = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('kein ZIP');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const files = {};
  for (let k = 0; k < n; k++) {
    const meth = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    files[td.decode(b.subarray(p + 46, p + 46 + nl))] = { meth, csize, off }; p += 46 + nl + xl + cl;
  }
  const read = async (name) => {
    const f = files[name]; if (!f) return null;
    const o = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true), raw = b.subarray(o, o + f.csize);
    if (f.meth === 0) return td.decode(raw);
    const ds = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return td.decode(await new Response(ds).arrayBuffer());
  };
  const xml = (t) => new DOMParser().parseFromString(t, 'application/xml');
  const ss = []; const sst = await read('xl/sharedStrings.xml');
  if (sst) xml(sst).querySelectorAll('si').forEach((si) => ss.push([...si.getElementsByTagName('t')].map((t) => t.textContent).join('')));
  const sheet = Object.keys(files).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, c) => parseInt(a.replace(/\D/g, ''), 10) - parseInt(c.replace(/\D/g, ''), 10))[0];
  if (!sheet) throw new Error('kein Blatt');
  const doc = xml(await read(sheet)), rows = [];
  doc.querySelectorAll('sheetData > row').forEach((r) => {
    const row = [];
    r.querySelectorAll('c').forEach((c) => {
      const ref = c.getAttribute('r') || '', letters = (ref.match(/^[A-Z]+/) || [''])[0]; let col = 0; for (const ch of letters) col = col * 26 + (ch.charCodeAt(0) - 64); col = col ? col - 1 : row.length;
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
      let val = t === 's' ? ss[+(v ? v.textContent : -1)] || '' : t === 'inlineStr' ? [...c.getElementsByTagName('t')].map((x) => x.textContent).join('') : v ? v.textContent : '';
      row[col] = String(val).trim();
    });
    for (let i = 0; i < row.length; i++) if (row[i] == null) row[i] = '';
    if (row.some((x) => x)) rows.push(row);
  });
  return rows;
}
/* Klasse anlegen oder Namen einlesen, direkt aus der Mappe: Formblatt wie bei iOS, drei Wege zur Auswahl */
async function mpAddClass() {
  const nm = h('input', { class: 'inp ef-plain', id: 'acName', placeholder: 'Name, z. B. 7b', 'aria-label': 'Name der Klasse', 'data-focus': '', autocomplete: 'off' });
  const ta = h('textarea', { class: 'inp ac-ta', id: 'acPaste', rows: 6, placeholder: 'Eine Zeile pro Kind, z. B. Muster, Max' });
  let way = 'new';
  const WAYS = [['new', 'Später eintragen', 'Klasse ohne Namen anlegen'], ['file', 'Aus Datei laden', 'CSV oder Excel'], ['paste', 'Liste einfügen', 'Aus Excel, Word oder einer E-Mail kopiert']];
  const LBL = { new: 'Anlegen', file: 'Datei wählen', paste: 'Übernehmen' };
  const list = h('div', { class: 'ios-group' }), taRow = h('div', { class: 'ac-tarow' }, ta);
  const paint = () => {
    list.replaceChildren(...WAYS.map(([k, l, sub]) => h('button', { type: 'button', class: 'wg-row ac-way' + (way === k ? ' on' : ''), 'aria-pressed': String(way === k), onclick: () => { way = k; paint(); if (k === 'paste') setTimeout(() => ta.focus(), 30); } },
      h('span', { class: 'ac-wt' }, h('span', l), h('small', sub)), h('span', { class: 'ac-chk' }, way === k ? icon('check', 20) : null))), ...(way === 'paste' ? [taRow] : []));
    const pb = list.closest('.modal') && list.closest('.modal').querySelector('.ios-r .btn'); if (pb) pb.textContent = LBL[way];
  };
  paint();
  setTimeout(paint, 0);
  const r = await Dialog.open({ title: 'Neue Klasse', sheet: true, body: [h('div', { class: 'ef-box' },
    h('div', { class: 'ios-group' }, h('div', { class: 'wg-row' }, nm)),
    h('div', { class: 'ios-gh' }, 'Schülerinnen und Schüler'), list)],
    buttons: [{ label: 'Abbrechen', value: null }, { label: 'Anlegen', value: () => way, primary: true }] });
  const name = nm.value.trim(), target = name ? { name } : null;
  const fin = (c) => { if (c) { setClass(c.id); Mappe.draw(); } };
  if (r === 'new') { if (!name) return toast('Bitte einen Namen für die Klasse eingeben.'); const c = ensureClass(name); save('classes'); bus.emit('classes'); fin(c); }
  else if (r === 'file') await csvImport(target, fin);
  else if (r === 'paste') { const rows = parseCSV(ta.value); if (!rows.length) return toast('Es wurde kein Text eingefügt.'); await csvImport(target, fin, { name: 'eingefügte Liste', rows }); }
}

