/* ---------- Archiv, Sicherung, Einstellungen ---------- */
const BACKUP_KEYS = ['auftrag', 'mathe.netze', 'zufall.klang', 'auftrag.tpl', 'vote', 'qr.hist', 'timer.dur', 'ampel.y', 'ampel.r', 'ampel.sens', 'org', 'rituale', 'gross', 'wolke', 'sport', 'turniere', 'teams.last', 'szene.key', 'szene.goal', 'szene.tempo', 'mp.teams', 'tm.n', 'tu.sport', 'mp.widgets', 'brief.cfg2', 'brief.tpl2', 'brief.kopf2', 'brief.logo2', 'brief.std', 'brief.stufen', 'brief.art', 'striche.ui', 'ampel.formen', 'ampel.form', 'eintr', 'names.lf', 'kb.ui', 'ov.v21', 'km.kb', 'km.nview', 'km.nper', 'km.erv', 'ov.v22', 'km.set', 'km.sopt', 'plan.nm', 'cls.manual'];
async function makeBackup() {
  const extra = {}; BACKUP_KEYS.forEach((k) => { const v = Store.get(k, undefined); if (v !== undefined) extra[k] = v; });
  for (const id of ['mindmap', 'tafel']) { const t = toolById[id]; if (t && t.board) await t.board.saveNow(); }
  await Vault.flush();
  return { app: 'unterrichtsmanager', version: 1, date: new Date().toISOString(), classes: S.classes, plan: S.plan, notes: S.notes, settings: S.settings, extra, docs: await DB.all('docs'), vault: Vault.exportRec() };
}
/* Kennungen von Klassen überall ersetzen, wo auf sie verwiesen wird (das Notenbuch kommt aus der Sicherung) */
async function idTausch(map) {
  const re = new RegExp(Object.keys(map).join('|'), 'g'), tr = (t) => t.replace(re, (x) => map[x]);
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k); if (k.startsWith('um.') && !k.startsWith('um.sync.') && k !== 'um.classes' && tr(v) !== v) localStorage.setItem(k, tr(v)); }
  S.notes = Store.get('notes', {}); S.currentClass = Store.get('currentClass', null);
  for (const st of ['docs', 'pres']) for (const d of await DB.all(st)) { if (d.classId && map[d.classId]) { d.classId = map[d.classId]; await DB.put(st, d); } else if (Array.isArray(d.kl) && d.kl.some((x) => map[x])) { d.kl = d.kl.map((x) => map[x] || x); await DB.put(st, d); } }
}
async function applyBackup(b) {
  if (!b || b.app !== 'unterrichtsmanager') throw new Error('format');
  if (Array.isArray(b.classes)) {
    /* Klassen nach Namen zusammenführen, damit ein Stundenplan-Import keine Namenslisten überschreibt. Bringt die Sicherung ein Notenbuch mit,
       gilt ihre Kennung der Klasse, sonst fänden die Noten ihre Klasse nicht. Ohne Notenbuch behalten bekannte Kinder ihre Kennung. */
    const mitNoten = !!(b.vault && (b.vault.ct || b.vault.plain)), tausch = {};
    for (const c of b.classes) {
      const ex = S.classes.find((x) => x.id === c.id) || S.classes.find((x) => x.name.toLowerCase() === String(c.name).toLowerCase());
      if (!ex) { S.classes.push({ id: c.id || uid(), name: c.name, students: c.students || [], dienste: c.dienste, farbe: c.farbe, kind: c.kind }); continue; }
      if (mitNoten && c.id && ex.id !== c.id) { tausch[ex.id] = c.id; ex.id = c.id; }
      if ((c.students || []).length) { const da = new Map(mitNoten ? [] : ex.students.map((s) => [gebNorm(s.name), s.id])); ex.students = c.students.map((s) => (da.has(gebNorm(s.name)) ? Object.assign({}, s, { id: da.get(gebNorm(s.name)) }) : s)); }
      if (c.dienste) ex.dienste = c.dienste; if (c.farbe) ex.farbe = c.farbe; if (c.kind) ex.kind = c.kind;
    }
    if (Object.keys(tausch).length) await idTausch(tausch);
    S.classes.sort((a, b2) => a.name.localeCompare(b2.name, 'de', { numeric: true })); save('classes');
  }
  if (b.plan && Array.isArray(b.plan.periods)) { S.plan = { periods: b.plan.periods, cells: b.plan.cells || {} }; save('plan'); for (const k in S.plan.cells) ensureClass(S.plan.cells[k].klasse); }
  if (b.notes) { Object.assign(S.notes, b.notes); save('notes'); }
  if (b.settings) { Object.assign(S.settings, b.settings); save('settings'); Shell.applyTheme(); }
  if (b.extra) for (const k in b.extra) if (BACKUP_KEYS.includes(k)) Store.set(k, b.extra[k]);
  if (Array.isArray(b.docs)) for (const d of b.docs) if (d && d.id) await DB.put('docs', d);
  if (b.vault && (b.vault.ct || b.vault.plain)) await Vault.importRec(b.vault);
  bus.emit('classes'); bus.emit('class'); bus.emit('data'); bus.emit('docs'); Shell.tick();
}
registerTool({
  id: 'archiv', name: 'Archiv & Sicherung', short: 'Archiv', icon: 'archiv', group: 'orga',
  create(root) {
    let fClass = '', fKind = '';
    const grid = h('div', { class: 'doc-grid' }), filt = h('div', { class: 'row wrap' });
    const draw = async () => {
      const docs = (await DB.all('docs')).filter((d) => d.kind === 'mindmap' || d.kind === 'tafel').sort((a, b) => b.updated - a.updated);
      const sel = h('select', { class: 'inp small', id: 'arClass', 'aria-label': 'Klasse', onchange: () => { fClass = sel.value; draw(); } }, h('option', { value: '' }, 'Alle Klassen'), S.classes.map((c) => h('option', { value: c.id }, c.name)));
      sel.value = fClass;
      filt.replaceChildren(sel, seg([['', 'Alles'], ['mindmap', 'Mindmaps'], ['tafel', 'Tafelbilder']], fKind, (v) => { fKind = v; draw(); }));
      const items = docs.filter((d) => (!fClass || d.classId === fClass) && (!fKind || d.kind === fKind));
      if (!items.length) return grid.replaceChildren(emptyState('archiv', docs.length ? 'Nichts gefunden' : 'Noch nichts gespeichert', 'Mindmaps und Tafelbilder erscheinen hier von selbst.'));
      grid.replaceChildren(...items.map((d) => h('div', { class: 'doc-card' },
        h('button', { type: 'button', class: 'doc-open', onclick: () => openDoc(d) }, d.thumb ? h('img', { src: d.thumb, alt: '' }) : h('div', { class: 'doc-noimg' }, icon(d.kind === 'mindmap' ? 'mindmap' : 'tafel', 32)), h('b', d.title || 'Ohne Titel'), h('small', [d.kind === 'mindmap' ? 'Mindmap' : 'Tafelbild', className(d.classId), fmtDate(d.updated)].filter(Boolean).join(' · '))),
        h('div', { class: 'doc-actions' },
          ibtn('edit', 'Umbenennen und Klasse zuordnen', async () => {
            const n = h('input', { class: 'inp', id: 'arName', value: d.title || '', 'data-focus': '' }), k = h('select', { class: 'inp', id: 'arKl' }, h('option', { value: '' }, 'Keine Klasse'), S.classes.map((c) => h('option', { value: c.id }, c.name))); k.value = d.classId || '';
            const ok = await Dialog.open({ title: 'Eintrag bearbeiten', body: [h('label', { class: 'field' }, h('span', 'Titel'), n), h('label', { class: 'field' }, h('span', 'Klasse'), k)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Speichern', value: true, primary: true }] });
            if (!ok) return; d.title = n.value.trim() || d.title; d.classId = k.value || null; await DB.put('docs', d);
            const b = toolById[d.kind === 'mindmap' ? 'mindmap' : 'tafel'].board; if (b && b.doc.id === d.id) { b.doc.title = d.title; b.doc.classId = d.classId; b.titleInp.value = d.title; }
            draw();
          }),
          ibtn('trash', 'Löschen', async () => {
            if (!(await Dialog.confirm('„' + (d.title || 'Ohne Titel') + '“ löschen? Es bleibt 30 Tage im Papierkorb.', 'Löschen', true))) return;
            await trDoc(d, d.title || 'Ohne Titel', d.kind === 'mindmap' ? 'Mindmap' : 'Tafelbild'); const b = toolById[d.kind === 'mindmap' ? 'mindmap' : 'tafel'].board; if (b && b.doc.id === d.id) { b.dirty = false; b.userLoaded = true; b.setDoc(b.blankDoc(), false); Store.set('board.' + b.kind, null); }
            draw();
          })))));
    };
    const saveBk = async () => { try { const b = await makeBackup(); await saveBlob(new Blob([JSON.stringify(b)], { type: 'application/json' }), 'Unterrichtsmanager-Sicherung-' + Zufall.today() + '.json'); Store.set('bk.last', Date.now()); } catch (e) { toast('Die Sicherung konnte nicht erstellt werden.'); } };
    const loadBk = async () => {
      const f = await pickFiles('.json,application/json', false); if (!f.length) return;
      try { const b = JSON.parse(await readAsText(f[0])); if (b.app !== 'unterrichtsmanager') throw new Error('format');
        if (!(await bkConfirm(b))) return;
        await applyBackup(b); draw(); toast('Sicherung geladen');
      } catch (e) { Dialog.alert('Diese Datei ist keine Sicherung des Unterrichtsmanagers.', 'Laden nicht möglich'); }
    };
    root.append(h('div', { class: 'page ios-page' },
      syncCard(),
      autoBkCard(),
      iosSec('Sicherungsdatei', [
        iosRow('Sicherung speichern', null, { fn: saveBk, act: true, icon: 'download' }),
        iosRow('Sicherung laden', null, { fn: loadBk, act: true, icon: 'upload' })], 'Enthält alles außer den Präsentationen.'),
      h('section', { class: 'ios-sec ar-docs' }, h('div', { class: 'ios-gh ef-gh' }, 'Mindmaps und Tafelbilder', filt), h('div', { class: 'ios-group ar-grid' }, grid))));
    bus.on('docs', () => { if (root.isConnected) draw(); }); bus.on('classes', () => { if (root.isConnected) draw(); });
    this.draw = draw; draw();
  },
  onShow() { if (this.draw) this.draw(); },
});

/* ---------- Einstellungen ---------- */
registerTool({
  id: 'einst', name: 'Einstellungen', short: 'Einstellungen', icon: 'gear', group: 'orga',
  create(root) {
    const st = (label, key, after) => iosRow(toggle(label, S.settings[key], (v) => { S.settings[key] = v; save('settings'); if (after) after(); }, 'set-' + key));
    const design = (key, def) => seg([['hell', 'Hell'], ['dunkel', 'Dunkel'], ['auto', 'Automatisch']], S.settings[key] || def, (v) => { S.settings[key] = v; save('settings'); Shell.applyTheme(); });
    const tip = (title, text) => () => Dialog.alert(text, title);
    root.append(h('div', { class: 'page ios-page' },
      iosSec('Darstellung', [
        iosRow('Mappe', design('mappeTheme', 'dunkel')),
        iosRow('Unterricht', design('theme', 'hell')),
        iosRow('Farbwelt', palPicker(), { col: true }),
        iosRow('Werkzeugleiste anpassen', null, { fn: () => railDialog() })]),
      iosSec('Im Unterricht', [
        st('Klasse nach Stundenplan wählen', 'autoClass'),
        iosRow(toggle('Mappe in der Stunde verdeckt öffnen', Decke.an, (v) => Store.set('mappe.decke', v), 'set-decke')),
        st('Bildschirm auch außerhalb der Stunden wach halten', 'wake', () => Shell.applyWake()),
        st('Auch mit dem Finger zeichnen', 'fingerDraw')], 'Ist das Zeichnen mit dem Finger aus, verschiebt der Finger nur die Ansicht, sobald der Apple Pencil benutzt wird.'),
      ...kmSettingsSecs(),
      notenbuchSettings(),
      iosSec('Installieren', [
        iosRow('Auf dem Mac', null, { fn: tip('Auf dem Mac', 'Die Seite in Safari öffnen und im Menü Ablage »Zum Dock hinzufügen« wählen.') }),
        iosRow('Auf dem iPad', null, { fn: tip('Auf dem iPad', 'Die Seite in Safari öffnen, auf Teilen tippen und »Zum Home-Bildschirm« wählen. Danach funktioniert die App auch ohne WLAN.') }),
        iosRow('Mikrofon', null, { fn: tip('Mikrofon', 'Die Lautstärkeampel fragt beim ersten Mal nach dem Mikrofon. Der Ton wird nur ausgewertet, nichts wird aufgenommen oder gesendet.') })])));
  },
});

/* Karte »Anstehend« unter Heute */
function anstehendCard() {
  const U = orgUpcoming(), items = U.items.slice(0, 8);
  return h('section', { class: 'card anst' }, h('div', { class: 'row between' }, h('h2', 'Anstehend'), h('button', { type: 'button', class: 'btn small', onclick: () => Shell.show('aufgaben') }, 'Alle Aufgaben')),
    items.length ? h('div', { class: 'anst-list' }, items.map((x) => h('button', { type: 'button', class: 'anst-item' + (x.hot ? ' hot' : ''), onclick: () => Shell.show(x.kind === 'Schüler' ? 'aufgaben' : 'aufgaben') }, h('span', { class: 'anst-kind' }, x.kind), h('b', x.t), h('small', x.sub)))) : h('p', { class: 'hint' }, 'Nichts Dringendes in den nächsten Tagen.'),
    U.items.length > items.length ? h('p', { class: 'hint' }, 'und ' + (U.items.length - items.length) + ' weitere') : null,
    U.locked ? h('p', { class: 'hint' }, 'Erinnerungen zu Schülern erscheinen hier, sobald das Notenbuch entsperrt ist.') : null);
}
/* Einstellungen zum Notenbuch */
function notenbuchSettings() {
  const box = h('div', { class: 'ios-page-in' });
  const pwDialog = async (title, fields, ok) => Dialog.open({ title, body: fields, buttons: [{ label: 'Abbrechen', value: false }, { label: ok, value: true, primary: true }] });
  const draw = () => {
    const enc = Vault.isEnc();
    const pwToggle = toggle('Passwortschutz', enc, async (v) => {
      if (v) {
        if (!Vault.ok()) { toast('Dieser Browser bietet hier keine Verschlüsselung an.'); return draw(); }
        const a = h('input', { class: 'inp', type: 'password', id: 'pwSet', autocomplete: 'new-password', 'data-focus': '' }), b = h('input', { class: 'inp', type: 'password', id: 'pwSet2', autocomplete: 'new-password' });
        const ok = await pwDialog('Passwortschutz einschalten', [h('p', { class: 'hint' }, 'Noten, Einträge und Erinnerungen zu Schülern werden dann verschlüsselt, auch in der Sicherungsdatei. Wer das Passwort vergisst, kommt nicht mehr an die Daten.'), h('label', { class: 'field' }, h('span', 'Passwort (mindestens 8 Zeichen)'), a), h('label', { class: 'field' }, h('span', 'Passwort wiederholen'), b)], 'Einschalten');
        if (!ok) return draw();
        if (a.value.length < 8) { toast('Bitte mindestens 8 Zeichen verwenden.'); return draw(); }
        if (a.value !== b.value) { toast('Die beiden Eingaben stimmen nicht überein.'); return draw(); }
        try { await Vault.enablePw(a.value); toast('Passwortschutz eingeschaltet'); } catch (e) { toast('Einschalten nicht möglich.'); } draw();
      } else {
        if (!Vault.open()) { toast('Bitte zuerst das Notenbuch entsperren.'); return draw(); }
        await Vault.disablePw(); toast('Passwortschutz ausgeschaltet'); draw();
      }
    }, 'set-pw');
    const lockSeg = seg([[5, '5 min'], [15, '15 min'], [30, '30 min'], [0, 'nie']], lockMinutes(), (v) => { S.settings.lockMin = +v; save('settings'); });
    const changePw = async () => {
            const a = h('input', { class: 'inp', type: 'password', id: 'pwOld', autocomplete: 'current-password', 'data-focus': '' }), b = h('input', { class: 'inp', type: 'password', id: 'pwNew', autocomplete: 'new-password' }), c2 = h('input', { class: 'inp', type: 'password', id: 'pwNew2', autocomplete: 'new-password' });
            const ok = await pwDialog('Passwort ändern', [h('label', { class: 'field' }, h('span', 'Bisheriges Passwort'), a), h('label', { class: 'field' }, h('span', 'Neues Passwort (mindestens 8 Zeichen)'), b), h('label', { class: 'field' }, h('span', 'Neues Passwort wiederholen'), c2)], 'Ändern');
            if (!ok) return; if (b.value.length < 8) return toast('Das neue Passwort braucht mindestens 8 Zeichen.'); if (b.value !== c2.value) return toast('Die beiden neuen Passwörter stimmen nicht überein.');
            try { await Vault.changePw(a.value, b.value); toast('Passwort geändert'); } catch (e) { toast(e.message === 'passwort' ? 'Das bisherige Passwort stimmt nicht.' : 'Bitte zuerst das Notenbuch entsperren.'); }
          };
    const wipe = async () => { if (await Dialog.confirm('Alle Noten, Einträge und Erinnerungen zu Schülern auf ' + (Sync.on ? 'allen abgeglichenen Geräten' : 'diesem Gerät') + ' endgültig löschen? Das lässt sich nur mit einer Sicherungsdatei rückgängig machen.', 'Endgültig löschen', true)) { await Vault.reset(); toast('Notenbuch gelöscht'); } };
    box.replaceChildren(
      iosSec('Notenbuch und Schülerdaten', [iosRow(pwToggle), bioRow(draw, pwDialog), ...(enc ? [
        iosRow('Automatisch sperren nach', lockSeg),
        iosRow('Passwort ändern', null, { fn: changePw }),
        ...(Vault.open() ? [iosRow('Jetzt sperren', null, { fn: () => Vault.lock(), act: true })] : [])] : [])],
      enc ? 'Verschlüsselt mit AES-256, auch in der Sicherungsdatei.' : 'Ohne Passwortschutz ist die Sicherungsdatei lesbar.'),
      iosSec(null, [iosRow('Alle Klassen löschen', null, { fn: kmDeleteAll, danger: true }), iosRow('Notenbuch löschen', null, { fn: wipe, danger: true })]));
  };
  bus.on('vault', () => { if (box.isConnected) draw(); });
  draw(); return box;
}
