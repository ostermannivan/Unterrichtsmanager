/* ---------- Präsentation ---------- */
const Pres = { cover: false, coverY: 0, spot: 0, spotX: 0.5, spotY: 0.5, list: [], cur: null, pdf: null, imgs: null, page: 1, pages: 1, tool: 'nav', color: '#D8433B', token: 0, task: null, aspect: 16 / 9, ui: null, saveT: 0, ready: false, px: null, enter: 0 };
function presSetup() {
  if (Pres.ready || !window.pdfjsLib) return; Pres.ready = true;
  try { pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([$('#pdfWorkerSrc').textContent], { type: 'text/javascript' })); } catch (e) { /* läuft dann ohne Worker */ }
}
function presSave() { clearTimeout(Pres.saveT); Pres.saveT = setTimeout(() => { if (Pres.cur) DB.put('pres', Pres.cur).catch(() => {}); }, 600); }
async function presAddFiles() {
  const neu = [];
  const files = await pickFiles('.pptx,.ppsx,.pptm,application/vnd.openxmlformats-officedocument.presentationml.presentation,.pdf,application/pdf,image/*,.ppt,.key,.odp', true); if (!files.length) return;
  if (files.some((f) => /\.(ppt|key|odp)$/i.test(f.name))) await Dialog.alert('Dieses Format lässt sich nicht öffnen. Bitte in PowerPoint oder Keynote als .pptx oder PDF sichern.', 'Bitte als .pptx sichern');
  for (const f of files.filter((x) => /\.(pptx|ppsx|pptm)$/i.test(x.name))) {
    try {
      const buf = await readAsBuffer(f), P = await pptxParse(buf);
      const rec = { id: uid(), name: f.name.replace(/\.(pptx|ppsx|pptm)$/i, ''), tag: '', type: 'pptx', pages: P.slides.length, page: 1, ink: {}, added: Date.now(), opened: Date.now(), thumb: await pptxThumb(buf) };
      await DB.put('presdata', { id: rec.id, data: buf }); await DB.put('pres', rec); neu.push(rec.id);
    } catch (e) { console.error(e); toast(window.PptxLib ? '„' + f.name + '“ konnte nicht gelesen werden.' : 'Für die erste PowerPoint wird einmal Internet gebraucht.'); }
  }
  presSetup();
  const pdfs = files.filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf'), imgs = files.filter((f) => f.type.startsWith('image/'));
  for (const f of pdfs) {
    try {
      const buf = await readAsBuffer(f), doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
      const page = await doc.getPage(1), vp = page.getViewport({ scale: 400 / page.getViewport({ scale: 1 }).width }), c = h('canvas', { width: Math.round(vp.width), height: Math.round(vp.height) });
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      const rec = { id: uid(), name: f.name.replace(/\.pdf$/i, ''), tag: '', type: 'pdf', pages: doc.numPages, page: 1, ink: {}, added: Date.now(), opened: Date.now(), thumb: c.toDataURL('image/jpeg', 0.75) };
      await DB.put('presdata', { id: rec.id, data: buf }); await DB.put('pres', rec); neu.push(rec.id); doc.destroy();
    } catch (e) { console.error(e); toast('„' + f.name + '“ konnte nicht gelesen werden.'); }
  }
  if (imgs.length) {
    try {
      const arr = []; for (const f of imgs) arr.push((await shrinkImage(f, 2400)).src);
      const t = await loadImage(arr[0]), c = h('canvas', { width: 400, height: Math.round((400 * t.naturalHeight) / t.naturalWidth) }); c.getContext('2d').drawImage(t, 0, 0, c.width, c.height);
      const rec = { id: uid(), name: imgs[0].name.replace(/\.[^.]+$/, '') + (imgs.length > 1 ? ' (' + imgs.length + ' Bilder)' : ''), tag: '', type: 'images', pages: arr.length, page: 1, ink: {}, added: Date.now(), opened: Date.now(), thumb: c.toDataURL('image/jpeg', 0.75) };
      await DB.put('presdata', { id: rec.id, images: arr }); await DB.put('pres', rec); neu.push(rec.id);
    } catch (e) { toast('Die Bilder konnten nicht gelesen werden.'); }
  }
  presNeu(neu);
}
async function presAddLink() {
  const url = h('input', { class: 'inp', id: 'presUrl', type: 'url', placeholder: 'https://…', 'data-focus': '' }), name = h('input', { class: 'inp', id: 'presLinkName', placeholder: 'Name, z. B. Vulkane (Canva)' });
  const ok = await Dialog.open({ title: 'Online-Präsentation verknüpfen', body: [h('label', { class: 'field' }, h('span', 'Link'), url), h('label', { class: 'field' }, h('span', 'Name'), name), h('p', { class: 'hint' }, 'Geeignet sind Einbetten- oder Veröffentlichen-Links, etwa aus Canva oder Google Präsentationen. Manche Seiten verbieten das Einbetten. Dann bleibt die Fläche leer, und der Link lässt sich über die Schaltfläche »Im Browser öffnen« aufrufen.')], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Hinzufügen', value: true, primary: true }] });
  let u = url.value.trim(); if (!ok || !u) return; if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  const id = uid(); await DB.put('pres', { id, name: name.value.trim() || u.replace(/^https?:\/\//, '').slice(0, 40), tag: '', type: 'link', url: u, pages: 1, page: 1, ink: {}, added: Date.now(), opened: Date.now() });
  presNeu([id]);
}
/* Ablage: jede Präsentation kann zu mehreren Klassen (kl = IDs) und einem Fach gehören. Ältere Einträge haben nur tag (freier Text). */
const presClasses = () => S.classes.filter((c) => c.kind !== 'gruppe');
function presKl(p) {
  if (Array.isArray(p.kl)) return p.kl.filter((id) => S.classes.some((c) => c.id === id));
  const w = ' ' + fold(p.tag || '').replace(/[,;/·]+/g, ' ').replace(/\s+/g, ' ') + ' '; return p.tag ? presClasses().filter((c) => w.includes(' ' + fold(c.name).trim() + ' ')).map((c) => c.id) : [];
}
function presFach(p) {
  if (p.fach != null) return p.fach; let t = ' ' + (p.tag || '').replace(/[,;/·]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  presKl(p).forEach((id) => { const n = ' ' + className(id).trim() + ' ', i = t.toLowerCase().indexOf(n.toLowerCase()); if (i >= 0) t = t.slice(0, i) + ' ' + t.slice(i + n.length); }); return t.replace(/\b(klasse|kl\.?)(?=\s|$)/gi, '').replace(/\s+/g, ' ').trim();
}
function presFaecher() {
  const m = new Map(), add = (n) => { n = String(n || '').trim(); if (n && !m.has(fachKey(n))) m.set(fachKey(n), n); };
  Object.values((S.plan && S.plan.cells) || {}).forEach((c) => add(c && c.fach)); Pres.list.forEach((p) => add(presFach(p))); return [...m.values()].sort((a, b) => a.localeCompare(b, 'de'));
}
/* Klassen und Fach zuordnen, für eine oder mehrere Präsentationen; mit Namensfeld, wenn es nur eine ist */
async function presAssign(L, title, pre) {
  const one = L.length === 1 && !pre ? L[0] : null, kl = new Set(pre ? pre.kl : one ? presKl(one) : presKl(L[0]).filter((id) => L.every((p) => presKl(p).includes(id)))); let fach = pre ? pre.fach : L.every((p) => presFach(p) === presFach(L[0])) ? presFach(L[0]) : null;
  const n = one ? h('input', { class: 'inp', id: 'presName', value: one.name }) : null, F = presFaecher(), kBox = h('div', { class: 'chips pres-pick', id: 'presKl' }), fBox = h('div', { class: 'chips pres-pick', id: 'presFach' });
  const draw = () => {
    kBox.replaceChildren(...presClasses().map((c) => h('button', { type: 'button', class: 'chip' + (kl.has(c.id) ? ' on' : ''), 'aria-pressed': String(kl.has(c.id)), onclick: () => { if (kl.has(c.id)) kl.delete(c.id); else kl.add(c.id); draw(); } }, c.name)));
    const own = fach && !F.some((x) => fachKey(x) === fachKey(fach)) ? [fach] : [];
    fBox.replaceChildren(...F.concat(own).map((x) => { const on = fach && fachKey(fach) === fachKey(x); return h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(!!on), onclick: () => { fach = on ? '' : x; draw(); } }, x); }), neu);
  };
  const neu = h('input', { class: 'inp pres-neu', id: 'presFachNeu', placeholder: 'Anderes Fach', onchange: () => { if (neu.value.trim()) { fach = neu.value.trim(); neu.value = ''; draw(); } } }); draw();
  const ok = await Dialog.open({ title: title || 'Präsentation', body: [n ? h('label', { class: 'field' }, h('span', 'Name'), n) : null, kBox.children.length ? h('h3', { class: 'pres-h' }, 'Klassen') : null, kBox.children.length ? kBox : null, h('h3', { class: 'pres-h' }, 'Fach'), fBox].filter(Boolean), buttons: [{ label: pre ? 'Später' : 'Abbrechen', value: false }, { label: 'Sichern', value: true, primary: true }] });
  if (!ok) return false; if (neu.value.trim()) fach = neu.value.trim();
  for (const p of L) { p.kl = [...kl]; if (fach != null) p.fach = fach; else p.fach = presFach(p); p.tag = [p.fach, ...p.kl.map(className)].filter(Boolean).join(' '); if (n) p.name = n.value.trim() || p.name; await DB.put('pres', p); }
  return true;
}
/* Frisch hinzugefügt: gleich einsortieren, vorbelegt mit dem offenen Ordner oder der gewählten Klasse */
async function presNeu(ids) {
  await presDrawLib(); const L = Pres.list.filter((p) => ids.includes(p.id)); if (!L.length) return; const o = Pres.ordner, kl = o && o.k === 'kl' ? [o.v] : S.currentClass && presClasses().some((c) => c.id === S.currentClass) ? [S.currentClass] : [];
  if (await presAssign(L, 'Einsortieren', { kl: kl.filter(Boolean), fach: o && o.k === 'fach' ? o.v : '' })) presDrawLib();
}
async function presDrawLib() {
  const u = Pres.ui; if (!u) return;
  Pres.list = (await DB.all('pres')).sort((a, b) => b.opened - a.opened);
  const L = Pres.list, view = Store.get('pres.view', 'kl'), sel = Pres.sel; let o = Pres.ordner;
  const kids = (k, v) => L.filter((p) => (k === 'kl' ? (v ? presKl(p).includes(v) : !presKl(p).length) : fachKey(presFach(p)) === fachKey(v)));
  if (o && (o.k !== view || !kids(o.k, o.v).length)) o = Pres.ordner = null;
  const name = (k, v) => (k === 'kl' ? (v ? className(v) : 'Ohne Klasse') : v || 'Ohne Fach');
  u.title.textContent = o ? name(o.k, o.v) : 'Präsentationen'; u.back.hidden = !o; u.seg.hidden = !L.length || !!o; u.selBtn.hidden = !L.length || (!o && view !== 'alle'); u.selBtn.textContent = sel ? 'Fertig' : 'Auswählen'; u.add.hidden = u.link.hidden = !!sel; u.selBar.hidden = !sel;
  if (sel) { [...sel].forEach((id) => { if (!L.some((p) => p.id === id)) sel.delete(id); }); u.selN.textContent = sel.size + ' ausgewählt'; $$('button', u.selBar).forEach((b) => { b.disabled = !sel.size; }); }
  if (!L.length) { u.grid.className = ''; u.grid.replaceChildren(emptyState('praes', 'Noch keine Präsentation', 'PowerPoint, PDF, Bilder oder einen Online-Link hinzufügen.')); return; }
  const thumb = (p) => (p.thumb ? h('img', { src: p.thumb, alt: '' }) : h('div', { class: 'doc-noimg' }, icon(p.type === 'link' ? 'link' : 'praes', 32)));
  const card = (p, sub) => h('div', { class: 'doc-card pres-card' + (sel && sel.has(p.id) ? ' sel' : ''), 'data-id': p.id },
    h('button', { type: 'button', class: 'doc-open', onclick: () => { if (!sel) return presOpen(p); if (sel.has(p.id)) sel.delete(p.id); else sel.add(p.id); presDrawLib(); } }, thumb(p), h('b', p.name), h('small', [sub, p.type === 'link' ? 'Online-Link' : p.pages + (p.type === 'pptx' ? (p.pages === 1 ? ' Folie' : ' Folien') : p.pages === 1 ? ' Seite' : ' Seiten')].filter(Boolean).join(' · '))),
    sel ? h('span', { class: 'pres-chk' }, sel.has(p.id) ? icon('check', 16) : null) : h('div', { class: 'doc-actions' },
      ibtn('edit', 'Name, Klassen und Fach ändern', async () => { if (await presAssign([p])) presDrawLib(); }),
      ibtn('trash', 'Löschen', () => presDelete([p]))));
  const klT = (p) => presKl(p).map(className).join(', ');
  if (!o && view === 'alle') { u.grid.className = 'doc-grid'; u.grid.replaceChildren(...L.map((p) => card(p, [presFach(p), klT(p)].filter(Boolean).join(' ')))); return; }
  if (!o) {
    const V = view === 'kl' ? presClasses().map((c) => c.id) : presFaecher(), G = V.concat('').map((v) => [v, kids(view, v)]).filter((g) => g[1].length);
    u.grid.className = 'pres-folders'; u.grid.replaceChildren(...G.map(([v, X]) => h('button', { type: 'button', class: 'pres-folder', 'data-v': v, onclick: () => { Pres.ordner = { k: view, v }; presDrawLib(); } }, h('div', { class: 'pres-minis' }, X.slice(0, 4).map(thumb)), h('b', name(view, v)), h('small', String(X.length))))); return;
  }
  /* Im Ordner nach dem jeweils anderen Merkmal gegliedert */
  const X = kids(o.k, o.v), S2 = new Map(); X.forEach((p) => { (o.k === 'kl' ? [presFach(p)] : presKl(p).length ? presKl(p) : ['']).forEach((v) => { const k = o.k === 'kl' ? fachKey(v) : v; if (!S2.has(k)) S2.set(k, [v, []]); S2.get(k)[1].push(p); }); });
  const G = [...S2.values()].map(([v, P]) => [name(o.k === 'kl' ? 'fach' : 'kl', v), P, !v]).sort((a, b) => a[2] - b[2] || a[0].localeCompare(b[0], 'de', { numeric: true }));
  u.grid.className = 'pres-secs'; u.grid.replaceChildren(...G.map(([t, P]) => h('section', G.length > 1 || S2.keys().next().value ? h('h3', { class: 'pres-h' }, t) : null, h('div', { class: 'doc-grid' }, P.map((p) => card(p, ''))))));
}
async function presDelete(L) {
  if (!L.length || !(await Dialog.confirm(L.length === 1 ? '„' + L[0].name + '“ von diesem Gerät löschen?' : L.length + ' Präsentationen von diesem Gerät löschen?', 'Löschen', true))) return;
  for (const p of L) { await DB.del('pres', p.id); await DB.del('presdata', p.id); } presDrawLib();
}
async function presOpen(rec) {
  const u = Pres.ui; presSetup();
  try {
    Pres.pdf = null; Pres.imgs = null; Pres.enter = 0; if (Pres.px) { pptxClose(Pres.px); Pres.px = null; }
    if (rec.type === 'pdf') { const d = await DB.get('presdata', rec.id); if (!d) throw new Error('fehlt'); Pres.pdf = await pdfjsLib.getDocument({ data: new Uint8Array(d.data.slice(0)) }).promise; rec.pages = Pres.pdf.numPages; }
    else if (rec.type === 'pptx') { const d = await DB.get('presdata', rec.id); if (!d) throw new Error('fehlt'); Pres.px = await pptxParse(d.data); rec.pages = Pres.px.slides.length; }
    else if (rec.type === 'images') { const d = await DB.get('presdata', rec.id); if (!d) throw new Error('fehlt'); Pres.imgs = d.images; rec.pages = d.images.length; }
  } catch (e) { console.error(e); return toast('Diese Präsentation lässt sich nicht öffnen.'); }
  Pres.cur = rec; rec.ink = rec.ink || {}; rec.opened = Date.now(); Pres.pages = rec.pages || 1; Pres.page = clamp(rec.page || 1, 1, Pres.pages);
  u.lib.hidden = true; u.view.hidden = false; u.name.textContent = rec.name; u.view.dataset.type = rec.type;
  u.ext.hidden = rec.type !== 'link'; if (rec.type === 'link') u.ext.href = rec.url;
  presTool('nav'); presSave(); presRender();
}
function presClose() { const u = Pres.ui; if (Pres.pdf) { try { Pres.pdf.destroy(); } catch (e) { /* schon zu */ } } if (Pres.px) { pptxClose(Pres.px); Pres.px = null; } Pres.pdf = null; Pres.imgs = null; Pres.cur = null; u.page.replaceChildren(); u.view.hidden = true; u.lib.hidden = false; presDrawLib(); }
function presFit() {
  const r = Pres.ui.stage.getBoundingClientRect(), a = Pres.aspect; let w = r.width, hh = w / a; if (hh > r.height) { hh = r.height; w = hh * a; }
  return { w: Math.max(50, Math.floor(w)), h: Math.max(50, Math.floor(hh)) };
}
function presInk() {
  const u = Pres.ui, H = 1000 / Pres.aspect, svg = sv('svg', { class: 'pres-ink', viewBox: `0 0 1000 ${r1(H)}`, preserveAspectRatio: 'none' });
  const strokes = (Pres.cur.ink[Pres.page] = Pres.cur.ink[Pres.page] || []);
  strokes.forEach((s) => svg.append(strokeEl(s)));
  u.inkSvg = svg; svg.dataset.tool = Pres.tool;
  const pt = (e) => { const r = svg.getBoundingClientRect(); return [r1(((e.clientX - r.left) / r.width) * 1000), r1(((e.clientY - r.top) / r.height) * H)]; };
  let cur = null, nav = null; const laser = new Laser(svg, () => 1.3);
  const erase = (p) => { const keep = strokes.filter((s) => strokeDist(s.pts, p[0], p[1]) > 12); if (keep.length !== strokes.length) { strokes.length = 0; strokes.push(...keep); svg.replaceChildren(...strokes.map(strokeEl)); presSave(); } };
  penGuard(svg);
  svg.addEventListener('pointerdown', (e) => {
    const drawing = Pres.tool === 'pen' || (Pres.tool === 'nav' && e.pointerType === 'pen');
    try { svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    if (Pres.tool === 'laser') { cur = { id: e.pointerId, laser: true }; laser.add(...pt(e)); }
    else if (drawing) { cur = { id: e.pointerId, s: { pts: [pt(e)], c: Pres.color, w: 4 } }; cur.el = strokeEl(cur.s); svg.append(cur.el); }
    else if (Pres.tool === 'eraser') { cur = { id: e.pointerId, erase: true }; erase(pt(e)); }
    else nav = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now() };
  });
  svg.addEventListener('pointermove', (e) => {
    if (!cur || cur.id !== e.pointerId) return;
    if (cur.laser) return laser.add(...pt(e));
    if (cur.erase) return erase(pt(e));
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of evs.length ? evs : [e]) { const p = pt(ev), l = cur.s.pts[cur.s.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.2) cur.s.pts.push(p); }
    cur.el.setAttribute('d', strokePath(cur.s.pts));
  });
  const end = (e) => {
    if (cur && cur.id === e.pointerId) { if (cur.laser) laser.end(); else if (!cur.erase) { strokes.push(cur.s); presSave(); } cur = null; return; }
    if (nav && nav.id === e.pointerId && e.type === 'pointerup') {
      const dx = e.clientX - nav.x, dy = e.clientY - nav.y, r = svg.getBoundingClientRect();
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) presGo(dx < 0 ? 1 : -1);
      else if (Math.hypot(dx, dy) < 10 && Date.now() - nav.t < 500 && !(Pres.px && pptxStage.tap(e.clientX, e.clientY))) presGo(nav.x - r.left < r.width * 0.3 ? -1 : 1);
    }
    nav = null;
  };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  return svg;
}
async function presRender() {
  const u = Pres.ui, rec = Pres.cur; if (!rec) return; const token = ++Pres.token;
  u.pos.textContent = rec.type === 'link' ? 'Online' : Pres.page + ' / ' + Pres.pages;
  presArrows();
  let content, px = null;
  try {
    if (rec.type === 'pdf') {
      const page = await Pres.pdf.getPage(Pres.page), v1 = page.getViewport({ scale: 1 }); if (token !== Pres.token) return;
      Pres.aspect = v1.width / v1.height;
      const f = presFit(), vp = page.getViewport({ scale: (f.w * Math.min(3, window.devicePixelRatio || 1)) / v1.width });
      content = h('canvas', { width: Math.round(vp.width), height: Math.round(vp.height) });
      if (Pres.task) { try { Pres.task.cancel(); } catch (e) { /* fertig */ } }
      Pres.task = page.render({ canvasContext: content.getContext('2d'), viewport: vp });
      try { await Pres.task.promise; } catch (e) { return; }
    } else if (rec.type === 'pptx') {
      Pres.aspect = Pres.px.pres.width / Pres.px.pres.height; px = pptxSlide(Pres.px, Pres.page - 1, presFit().w, Pres.enter); content = px.host;
    } else if (rec.type === 'images') {
      const img = await loadImage(Pres.imgs[Pres.page - 1]); Pres.aspect = img.naturalWidth / img.naturalHeight; content = img; img.alt = '';
    } else {
      const r = u.stage.getBoundingClientRect(); Pres.aspect = Math.max(0.5, r.width / Math.max(1, r.height));
      content = u.page.querySelector('iframe') || h('iframe', { src: rec.url, title: rec.name, allow: 'fullscreen; autoplay', allowfullscreen: '', referrerpolicy: 'no-referrer-when-downgrade' });
    }
  } catch (e) { console.error(e); return toast('Diese Seite lässt sich nicht anzeigen.'); }
  if (token !== Pres.token) return;
  const f = presFit(); u.page.style.width = f.w + 'px'; u.page.style.height = f.h + 'px';
  u.page.replaceChildren(content, presInk(), ...presOverlays(f));
  if (px) { px.start(); presArrows(); }
  if (rec.page !== Pres.page) { rec.page = Pres.page; presSave(); }
}
/* Bei PowerPoint geht »Weiter« erst durch die Animationen der Folie, dann zur nächsten */
function presArrows() {
  const u = Pres.ui, T = Pres.px && pptxStage.T;
  u.prev.disabled = Pres.page <= 1 && !(T && pptxStage.step > (T.steps[0] && T.steps[0].auto ? 1 : 0)); u.next.disabled = Pres.page >= Pres.pages && !(T && pptxStage.step < T.steps.length);
}
function presGo(d) {
  if (!Pres.cur) return;
  if (Pres.px && pptxStage.T && (d > 0 ? pptxStage.forward() : pptxStage.back())) { Pres.enter = pptxStage.step; presArrows(); return; }
  const n = clamp(Pres.page + d, 1, Pres.pages); if (n === Pres.page) return;
  Pres.page = n; Pres.coverY = 0; Pres.enter = d < 0 ? 1e6 : 0; presRender();
}
function presOverlays(f) {
  const out = [], page = Pres.ui.page;
  if (Pres.cover) {
    const el = h('div', { class: 'pres-cover', style: `top:${Pres.coverY * 100}%` }, h('div', { class: 'pres-cover-grip' }, 'Nach unten ziehen zum Aufdecken'));
    let off = null;
    el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } const r = page.getBoundingClientRect(); off = e.clientY - (r.top + Pres.coverY * r.height); });
    el.addEventListener('pointermove', (e) => { if (off == null) return; const r = page.getBoundingClientRect(); Pres.coverY = clamp((e.clientY - off - r.top) / r.height, 0, 0.97); el.style.top = Pres.coverY * 100 + '%'; });
    const up = () => { off = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    out.push(el);
  }
  if (Pres.spot) {
    const el = h('div', { class: 'pres-spot' }), set = () => { el.style.setProperty('--x', Pres.spotX * 100 + '%'); el.style.setProperty('--y', Pres.spotY * 100 + '%'); el.style.setProperty('--r', Math.round(f.w * Pres.spot) + 'px'); };
    const mv = (e) => { if (e.pointerType !== 'mouse' && !e.buttons && e.type === 'pointermove') return; const r = page.getBoundingClientRect(); Pres.spotX = clamp((e.clientX - r.left) / r.width, 0, 1); Pres.spotY = clamp((e.clientY - r.top) / r.height, 0, 1); set(); };
    el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } mv(e); }); el.addEventListener('pointermove', mv);
    set(); out.push(el);
  }
  return out;
}
function presTool(t) {
  Pres.tool = t; const u = Pres.ui;
  u.penBtn.classList.toggle('on', t === 'pen'); u.eraBtn.classList.toggle('on', t === 'eraser'); u.laserBtn.classList.toggle('on', t === 'laser');
  if (u.inkSvg) u.inkSvg.dataset.tool = t;
  u.view.dataset.tool = t;
}
registerTool({
  id: 'praes', name: 'Präsentation', short: 'Präsentation', icon: 'praes', group: 'tafel',
  create(root) {
    const grid = h('div', { class: 'doc-grid' }), title = h('h2'), back = h('button', { type: 'button', class: 'btn small pres-back', hidden: true, onclick: () => { Pres.ordner = null; Pres.sel = null; presDrawLib(); } }, icon('left', 18), 'Ordner');
    const add = h('button', { type: 'button', class: 'btn primary', onclick: presAddFiles }, icon('upload', 20), 'Hinzufügen'), link = h('button', { type: 'button', class: 'btn', onclick: presAddLink }, icon('link', 20), 'Online-Link'), selBtn = h('button', { type: 'button', class: 'btn pres-sel', onclick: () => { Pres.sel = Pres.sel ? null : new Set(); presDrawLib(); } }, 'Auswählen');
    const picked = () => Pres.list.filter((p) => Pres.sel && Pres.sel.has(p.id)), selN = h('b'), selBar = h('div', { class: 'pres-selbar', hidden: true }, selN, h('button', { type: 'button', class: 'btn primary', onclick: async () => { if (await presAssign(picked(), 'Einsortieren')) { Pres.sel = null; presDrawLib(); } } }, icon('folder', 20), 'Einsortieren'), h('button', { type: 'button', class: 'btn', onclick: () => presDelete(picked()) }, icon('trash', 20), 'Löschen'));
    const sg = seg([['kl', 'Klassen'], ['fach', 'Fächer'], ['alle', 'Alle']], Store.get('pres.view', 'kl'), (v) => { Store.set('pres.view', v); Pres.ordner = null; Pres.sel = null; presDrawLib(); }), sgBox = h('div', { class: 'pres-seg' }, sg);
    const lib = h('div', { class: 'pres-lib' }, h('div', { class: 'row between wrap' }, h('div', { class: 'row' }, back, title), sgBox, h('div', { class: 'row' }, selBtn, link, add)), grid, selBar);
    const page = h('div', { class: 'pres-page' }), stage = h('div', { class: 'pres-stage' }, page);
    const name = h('b', { class: 'pres-name' }), pos = h('button', { type: 'button', class: 'pres-pos', title: 'Zu einer Seite springen', onclick: async () => { if (!Pres.cur || Pres.cur.type === 'link') return; const v = await Dialog.prompt('Zu Seite springen', String(Pres.page), { inputmode: 'numeric', hint: '1 bis ' + Pres.pages }); const n = parseInt(v, 10); if (n) { Pres.page = clamp(n, 1, Pres.pages); Pres.enter = 0; presRender(); } } });
    const prev = ibtn('left', 'Zurück', () => presGo(-1)), next = ibtn('right', 'Weiter', () => presGo(1), 'strong');
    const penBtn = ibtn('pen', 'Auf die Folie schreiben', () => presTool(Pres.tool === 'pen' ? 'nav' : 'pen')), eraBtn = ibtn('eraser', 'Radierer', () => presTool(Pres.tool === 'eraser' ? 'nav' : 'eraser'));
    const laserBtn = ibtn('laser', 'Laserpointer', () => presTool(Pres.tool === 'laser' ? 'nav' : 'laser'));
    const coverBtn = ibtn('cover', 'Folie abdecken und nach und nach aufdecken', () => { Pres.cover = !Pres.cover; Pres.coverY = 0; coverBtn.classList.toggle('on', Pres.cover); presRender(); });
    const spotBtn = ibtn('spot', 'Spotlight: aus, klein, groß', () => { Pres.spot = Pres.spot === 0 ? 0.14 : Pres.spot < 0.2 ? 0.26 : 0; spotBtn.classList.toggle('on', !!Pres.spot); presRender(); });
    const cols = ['#D8433B', '#1F6FD0', '#12292B', '#F4B400'].map((c) => { const b = h('button', { type: 'button', class: 'swatch' + (c === Pres.color ? ' on' : ''), style: `--c:${c}`, title: 'Stiftfarbe', 'aria-label': 'Stiftfarbe', onclick: () => { Pres.color = c; $$('.swatch', bar).forEach((x) => x.classList.toggle('on', x === b)); presTool('pen'); } }); return b; });
    const ext = h('a', { class: 'btn small', target: '_blank', rel: 'noopener', hidden: true }, icon('ext', 18), 'Im Browser öffnen');
    const bar = h('div', { class: 'pres-bar' },
      h('button', { type: 'button', class: 'btn small', onclick: presClose }, icon('left', 18), 'Übersicht'), name, ext,
      h('div', { class: 'bd-group' }, prev, pos, next),
      h('div', { class: 'bd-group' }, penBtn, cols, eraBtn, ibtn('trash', 'Notizen auf dieser Folie löschen', () => { if (!Pres.cur) return; Pres.cur.ink[Pres.page] = []; presSave(); presRender(); })),
      h('div', { class: 'bd-group' }, laserBtn, coverBtn, spotBtn));
    const view = h('div', { class: 'pres-view', hidden: true }, stage, bar);
    root.append(lib, view);
    Pres.ui = { lib, view, grid, title, back, add, link, selBtn, selBar, selN, seg: sgBox, page, stage, name, pos, prev, next, penBtn, eraBtn, laserBtn, ext };
    let rt = 0; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (Pres.cur) presRender(); }, 180); }).observe(stage);
    document.addEventListener('keydown', (e) => {
      if (!Pres.cur || !root.isConnected || !Shell.isActive(this) || typingTarget(e)) return;
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); presGo(1); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); presGo(-1); }
      else if (e.key === 'Home') { Pres.page = 1; Pres.enter = 0; presRender(); } else if (e.key === 'End') { Pres.page = Pres.pages; Pres.enter = 0; presRender(); }
    });
    presDrawLib();
  },
});
