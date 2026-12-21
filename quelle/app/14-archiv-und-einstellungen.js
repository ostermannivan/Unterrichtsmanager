/* ---------- Archiv, Sicherung, Einstellungen ---------- */
const BACKUP_KEYS = ['auftrag', 'auftrag.tpl', 'vote', 'qr.hist', 'timer.dur', 'ampel.y', 'ampel.r', 'ampel.sens', 'org', 'rituale', 'gross', 'wolke', 'sport', 'turniere', 'teams.last', 'szene.key', 'szene.goal', 'szene.tempo', 'mp.teams', 'tm.n', 'tu.sport', 'mp.widgets', 'brief.cfg2', 'brief.tpl2', 'brief.kopf2', 'brief.logo2', 'brief.std', 'brief.stufen', 'brief.art', 'striche.ui', 'ampel.formen', 'ampel.form', 'eintr', 'names.lf', 'kb.ui', 'ov.v21', 'km.kb', 'km.nview', 'km.nper', 'km.erv', 'ov.v22'];
async function makeBackup() {
  const extra = {}; BACKUP_KEYS.forEach((k) => { const v = Store.get(k, undefined); if (v !== undefined) extra[k] = v; });
  for (const id of ['mindmap', 'tafel']) { const t = toolById[id]; if (t && t.board) await t.board.saveNow(); }
  await Vault.flush();
  return { app: 'unterrichtsmanager', version: 1, date: new Date().toISOString(), classes: S.classes, plan: S.plan, notes: S.notes, settings: S.settings, extra, docs: await DB.all('docs'), vault: Vault.exportRec() };
}
async function applyBackup(b) {
  if (!b || b.app !== 'unterrichtsmanager') throw new Error('format');
  if (Array.isArray(b.classes)) {
    /* Klassen nach Namen zusammenführen, damit ein Stundenplan-Import keine Namenslisten überschreibt */
    for (const c of b.classes) { const ex = S.classes.find((x) => x.id === c.id || x.name.toLowerCase() === String(c.name).toLowerCase()); if (!ex) S.classes.push({ id: c.id || uid(), name: c.name, students: c.students || [], dienste: c.dienste, farbe: c.farbe, kind: c.kind }); else { if ((c.students || []).length) ex.students = c.students; if (c.dienste) ex.dienste = c.dienste; if (c.farbe) ex.farbe = c.farbe; if (c.kind) ex.kind = c.kind; } }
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
      if (!items.length) return grid.replaceChildren(emptyState('archiv', docs.length ? 'Nichts gefunden' : 'Noch nichts gespeichert', 'Mindmaps und Tafelbilder werden beim Arbeiten automatisch gesichert und erscheinen hier, sortiert nach Datum.'));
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
    root.append(h('div', { class: 'page' },
      h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('h2', 'Gespeicherte Mindmaps und Tafelbilder'), filt), grid),
        h('section', { class: 'card' }, h('h2', 'Sicherung'),
          h('p', 'Alle Daten liegen nur im Browser dieses Geräts. Eine Sicherungsdatei schützt vor Verlust und bringt Klassenlisten, Stundenplan, Notizen, Mindmaps und Tafelbilder auf ein zweites Gerät.'),
          h('div', { class: 'row wrap' },
            h('button', { type: 'button', class: 'btn primary', onclick: async () => { try { const b = await makeBackup(); await saveBlob(new Blob([JSON.stringify(b)], { type: 'application/json' }), 'Unterrichtsmanager-Sicherung-' + Zufall.today() + '.json'); Store.set('bk.last', Date.now()); } catch (e) { toast('Die Sicherung konnte nicht erstellt werden.'); } } }, icon('download', 20), 'Sicherung speichern'),
            h('button', { type: 'button', class: 'btn', onclick: async () => {
              const f = await pickFiles('.json,application/json', false); if (!f.length) return;
              try { const b = JSON.parse(await readAsText(f[0])); if (b.app !== 'unterrichtsmanager') throw new Error('format');
                if (!(await bkConfirm(b))) return;
                await applyBackup(b); draw(); toast('Sicherung geladen');
              } catch (e) { Dialog.alert('Diese Datei ist keine Sicherung des Unterrichtsmanagers.', 'Laden nicht möglich'); }
            } }, icon('upload', 20), 'Sicherung laden')),
          h('p', { class: 'hint' }, 'Präsentationen sind nicht Teil der Sicherung. Sie lassen sich auf dem zweiten Gerät einfach erneut hinzufügen.'))));
    bus.on('docs', () => { if (root.isConnected) draw(); }); bus.on('classes', () => { if (root.isConnected) draw(); });
    this.draw = draw; draw();
    /* Automatische Sicherung im Browser, direkt nach der Sicherungskarte */
    const page = root.querySelector('.page');
    if (page) { const cards = page.querySelectorAll(':scope > section.card'), sich = cards[cards.length - 1]; if (sich) { const a = autoBkCard(); sich.after(a); a.before(syncCard()); } else page.append(syncCard(), autoBkCard()); }
  },
  onShow() { if (this.draw) this.draw(); },
});

/* ---------- Einstellungen ---------- */
registerTool({
  id: 'einst', name: 'Einstellungen', short: 'Einstellungen', icon: 'gear', group: 'orga',
  create(root) {
    const st = (label, key, hint, after) => h('div', { class: 'setting' }, toggle(label, S.settings[key], (v) => { S.settings[key] = v; save('settings'); if (after) after(); }, 'set-' + key), h('small', hint));
    root.append(h('div', { class: 'page' },
      h('section', { class: 'card' }, h('h2', 'Darstellung'),
          h('div', { class: 'setting' }, h('div', { class: 'row wrap' }, h('b', 'Design'), seg([['hell', 'Hell'], ['dunkel', 'Dunkel'], ['auto', 'Wie das Gerät']], S.settings.theme || 'hell', (v) => { S.settings.theme = v; save('settings'); Shell.applyTheme(); }))),
          h('div', { class: 'setting' }, h('b', 'Farbwelt'), palPicker()),
          h('div', { class: 'setting' }, h('div', { class: 'row wrap' }, h('b', 'Design der Mappe'), seg([['dunkel', 'Dunkel'], ['hell', 'Hell'], ['auto', 'Wie das Gerät']], S.settings.mappeTheme || 'dunkel', (v) => { S.settings.mappeTheme = v; save('settings'); Shell.applyTheme(); }))),
          h('div', { class: 'setting' }, h('div', { class: 'row wrap' }, h('b', 'Werkzeugleiste'), h('button', { type: 'button', class: 'btn small', onclick: () => railDialog() }, icon('gear', 18), 'Reihenfolge anpassen')))),
      h('section', { class: 'card' }, h('h2', 'Im Unterricht'),
          st('Klasse nach Stundenplan wählen', 'autoClass', 'Zu Beginn jeder Stunde wechselt die App auf die Klasse aus dem Stundenplan.'),
          st('Bildschirm wach halten', 'wake', 'Verhindert, dass das Gerät während der Stunde in den Ruhezustand geht.', () => Shell.applyWake()),
          st('Auch mit dem Finger zeichnen', 'fingerDraw', 'Aus: Sobald der Apple Pencil benutzt wird, verschiebt der Finger nur noch die Ansicht.')),
      notenbuchSettings(),
      h('section', { class: 'card' }, h('h2', 'Einrichten auf deinen Geräten'),
        h('div', { class: 'setup' },
          h('div', h('h3', 'Laptop'), h('p', 'Die Datei im Browser öffnen und als Lesezeichen in die Leiste legen. Liegt die App unter einer https-Adresse, lässt sie sich in Chrome und Edge über das Installieren-Symbol in der Adressleiste, in Safari über Ablage › Zum Dock hinzufügen als eigene App ablegen.')),
          h('div', h('h3', 'iPad'), h('p', 'Die https-Adresse in Safari öffnen, auf Teilen tippen und »Zum Home-Bildschirm« wählen. Die App startet danach im Vollbild und funktioniert nach dem ersten Öffnen auch ohne WLAN.')),
          h('div', h('h3', 'Mikrofon'), h('p', 'Die Lautstärkeampel braucht die Erlaubnis für das Mikrofon. Browser geben es nur unter einer https-Adresse zuverlässig frei. Der Ton wird nur ausgewertet, nichts wird aufgenommen oder gesendet.'))))));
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
  const box = h('section', { class: 'card' });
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
    box.replaceChildren(h('h2', 'Notenbuch und Schülerdaten'),
      h('div', { class: 'setting' }, pwToggle, h('small', enc ? 'Die Daten sind mit AES-256 verschlüsselt, auch in der Sicherungsdatei.' : 'Aus: Das Notenbuch öffnet sich ohne Passwort. Die Daten liegen nur auf diesem Gerät, in der Sicherungsdatei aber lesbar.')),
      ...(enc ? [
        h('div', { class: 'setting' }, h('div', { class: 'row wrap' }, h('b', 'Automatisch sperren nach'), lockSeg), h('small', 'Gilt, wenn niemand die App bedient oder sie im Hintergrund ist.')),
        h('div', { class: 'row wrap' },
          h('button', { type: 'button', class: 'btn small', onclick: async () => {
            const a = h('input', { class: 'inp', type: 'password', id: 'pwOld', autocomplete: 'current-password', 'data-focus': '' }), b = h('input', { class: 'inp', type: 'password', id: 'pwNew', autocomplete: 'new-password' }), c2 = h('input', { class: 'inp', type: 'password', id: 'pwNew2', autocomplete: 'new-password' });
            const ok = await pwDialog('Passwort ändern', [h('label', { class: 'field' }, h('span', 'Bisheriges Passwort'), a), h('label', { class: 'field' }, h('span', 'Neues Passwort (mindestens 8 Zeichen)'), b), h('label', { class: 'field' }, h('span', 'Neues Passwort wiederholen'), c2)], 'Ändern');
            if (!ok) return; if (b.value.length < 8) return toast('Das neue Passwort braucht mindestens 8 Zeichen.'); if (b.value !== c2.value) return toast('Die beiden neuen Passwörter stimmen nicht überein.');
            try { await Vault.changePw(a.value, b.value); toast('Passwort geändert'); } catch (e) { toast(e.message === 'passwort' ? 'Das bisherige Passwort stimmt nicht.' : 'Bitte zuerst das Notenbuch entsperren.'); }
          } }, icon('lock', 18), 'Passwort ändern'),
          Vault.open() ? h('button', { type: 'button', class: 'btn small', onclick: () => Vault.lock() }, icon('lock', 18), 'Jetzt sperren') : null)] : []),
      h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn small danger', onclick: async () => { if (await Dialog.confirm('Alle Noten, Einträge und Erinnerungen zu Schülern auf diesem Gerät endgültig löschen? Das lässt sich nur mit einer Sicherungsdatei rückgängig machen.', 'Endgültig löschen', true)) { await Vault.reset(); toast('Notenbuch gelöscht'); } } }, 'Notenbuch löschen')));
  };
  bus.on('vault', () => { if (box.isConnected) draw(); });
  draw(); return box;
}
