/* ---------- Tafel-Engine: Mindmap und Whiteboard ---------- */
const BFONT = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const INK = ['#12292B', '#1F6FD0', '#D8433B', '#2E9E5B', '#E8890C', '#8B4FC6', '#FFFFFF'];
const BRANCH = ['#1F6FD0', '#D8433B', '#2E9E5B', '#E8890C', '#8B4FC6', '#0E8C96', '#C2417B'];
/* 40 Einheiten = 1 cm (Lineal, Geodreieck, Koordinaten); feine Karos wie im Mathe-Heft: 2 Kästchen pro Zentimeter */
const BGS = [['blank', 'Weiß'], ['karo', 'Karos 1 cm'], ['karo5', 'Karos 5 mm'], ['linien', 'Linien'], ['koord', 'Koordinaten 1 cm'], ['koord5', 'Koordinaten 5 mm'], ['tafel', 'Tafelgrün']];
const BG_GRID = { karo: 40, koord: 40, karo5: 20, koord5: 20 };
const isKoord = (bg) => bg === 'koord' || bg === 'koord5';
const r1 = (n) => Math.round(n * 10) / 10;
const _mctx = document.createElement('canvas').getContext('2d');
function wrapText(text, font, maxW) {
  _mctx.font = font; const out = [];
  for (const para of String(text).split('\n')) {
    const words = para.split(/\s+/).filter(Boolean); let line = '';
    if (!words.length) { out.push({ t: '', w: 0 }); continue; }
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (line && _mctx.measureText(test).width > maxW) { out.push({ t: line, w: _mctx.measureText(line).width }); line = w; } else line = test;
    }
    out.push({ t: line, w: _mctx.measureText(line).width });
  }
  return out;
}
function strokePath(pts) {
  if (pts.length === 1) return `M${pts[0][0]} ${pts[0][1]}l0.01 0`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) d += `Q${pts[i][0]} ${pts[i][1]} ${r1((pts[i][0] + pts[i + 1][0]) / 2)} ${r1((pts[i][1] + pts[i + 1][1]) / 2)}`;
  const l = pts[pts.length - 1]; return d + `L${l[0]} ${l[1]}`;
}
/* Kreide (s.k): zweiter Strich mit Körnung in der Farbe des Untergrunds, dazu leicht durchscheinend */
function strokeEl(s) {
  const d = strokePath(s.pts);
  if (!s.k) return sv('path', { d, fill: 'none', stroke: s.c, 'stroke-width': s.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: s.hl ? 0.35 : null });
  const w = s.w * 1.35;
  return sv('g', { opacity: 0.93 }, sv('path', { d, fill: 'none', stroke: s.c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.88 }),
    sv('path', { d, fill: 'none', stroke: `url(#bd-grain-${s.kg === 'l' ? 'l' : 'd'})`, 'stroke-width': w + 0.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
}
/* Apple Pencil: iPadOS deutet schnelle Striche sonst manchmal als Doppeltipp, Kritzeln (Scribble) oder Auswahl
   und liefert dann keinen Strich. Berührungen des Stifts werden deshalb hier nicht an das System weitergegeben;
   Zeigerereignisse kommen trotzdem an. Finger bleiben unberührt (Zoomen, Verschieben). */
function penGuard(el) {
  const stop = (e) => { for (const t of e.changedTouches) if (t.touchType === 'stylus') { e.preventDefault(); return; } };
  el.addEventListener('touchstart', stop, { passive: false }); el.addEventListener('touchmove', stop, { passive: false });
  return el;
}
/* Strich während des Schreibens nachführen: Kreide besteht aus zwei Pfaden in einer Gruppe */
function setStrokeD(el, d) { if (el.tagName === 'g') for (const p of el.children) p.setAttribute('d', d); else el.setAttribute('d', d); }
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function strokeDist(pts, x, y) {
  if (pts.length === 1) return Math.hypot(pts[0][0] - x, pts[0][1] - y);
  let m = Infinity; for (let i = 1; i < pts.length; i++) m = Math.min(m, distSeg(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return m;
}
const inRect = (b, x, y, pad = 0) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
const rectsTouch = (a, b, pad = 0) => a.x - pad < b.x + b.w && a.x + a.w + pad > b.x && a.y - pad < b.y + b.h && a.y + a.h + pad > b.y;

class Board {
  constructor(tool, root, kind) {
    this.tool = tool; this.kind = kind; this.pid = 'p' + uid();
    this.view = { tx: 0, ty: 0, k: 1 }; this.viewInit = false; this.mode = 'select'; this.color = INK[0]; this.width = 3;
    this.sel = new Set(); this.selLink = null; this.ptrs = new Map(); this.action = null; this.pinch = null;
    this.hist = []; this.hi = -1; this.els = new Map(); this.idx = new Map(); this.editing = null; this.ta = null;
    this.connectFrom = null; this.penSeen = false; this.lastInk = null; this.lastEmptyTap = null; this.lastNodeTap = null; this.saveT = 0; this.userLoaded = false;
    this.build(root);
    this.setDoc(this.blankDoc(), false);
    this.boot();
  }
  blankDoc() {
    const d = { id: uid(), kind: this.kind, title: '', classId: S.currentClass, created: Date.now(), updated: Date.now(), bg: 'blank', objs: [], links: [], assets: {} };
    if (this.kind === 'mindmap') d.objs.push({ id: uid(), type: 'node', style: 'box', x: 0, y: 0, text: 'Thema', color: null });
    return d;
  }
  async boot() {
    const id = Store.get('board.' + this.kind, null); if (!id) return;
    try { const d = await DB.get('docs', id); if (d && !this.userLoaded && this.hi <= 0) this.setDoc(d, true); } catch (e) { /* neu anfangen */ }
  }

  /* ----- Aufbau ----- */
  build(root) {
    const mind = this.kind === 'mindmap';
    this.titleInp = h('input', { class: 'bd-title', id: 'title-' + this.pid, placeholder: mind ? 'Titel der Mindmap' : 'Titel des Tafelbilds', 'aria-label': 'Titel', oninput: () => { this.doc.title = this.titleInp.value; this.touch(); } });
    this.modeBtns = {};
    const mb = (m, ic, title) => (this.modeBtns[m] = ibtn(ic, title, () => this.setMode(m)));
    const tools = h('div', { class: 'bd-group' }, mb('select', 'cursor', 'Auswählen und verschieben'), mb('pen', 'pen', 'Stift'), mb('marker', 'marker', 'Textmarker'),
      /* Radierer: zweites Antippen wählt ganze Striche, klein oder groß */
      (this.modeBtns.eraser = ibtn('eraser', 'Radierer', () => { if (this.mode === 'eraser') this.eraserMenu(); else this.setMode('eraser'); }, 'bd-hasmenu')),
      mind ? mb('node', 'node', 'Neuen Knoten setzen') : mb('text', 'text', 'Text tippen'), mb('hand', 'hand', 'Ansicht verschieben'));
    this.swatches = INK.map((c) => h('button', { type: 'button', class: 'swatch', style: `--c:${c}`, title: 'Farbe', 'aria-label': 'Farbe ' + c, onclick: () => this.setColor(c) }));
    this.widthBtns = [2, 3, 6].map((w) => h('button', { type: 'button', class: 'wbtn', title: 'Strichstärke', 'aria-label': 'Strichstärke ' + w, onclick: () => this.setWidth(w) }, h('i', { style: `width:${w * 2 + 2}px;height:${w * 2 + 2}px` })));
    this.zoomLab = h('button', { type: 'button', class: 'bd-zoom', title: 'Auf 100 % setzen', onclick: () => { const r = this.stage.getBoundingClientRect(); this.zoomAt(r.width / 2, r.height / 2, 1 / this.view.k); } }, '100 %');
    this.bgSel = h('select', { class: 'inp small', id: 'bg-' + this.pid, title: 'Hintergrund', 'aria-label': 'Hintergrund', onchange: () => { this.doc.bg = this.bgSel.value; this.applyBg(); if (this.doc.bg === 'tafel' && this.color === INK[0]) this.setColor('#FFFFFF'); if (this.doc.bg !== 'tafel' && this.color === '#FFFFFF') this.setColor(INK[0]); this.renderAll(); this.commit(); if (this.doc.bg === 'tafel' && !this.chalk && !Store.get('bd.chalkPick.' + this.kind, false)) this.setChalk(true); } }, BGS.map(([v, l]) => h('option', { value: v }, l)));
    /* Kreide und Kreide-Geräusch */
    /* Schreibart: glatter Stift oder Kreide mit Körnung (eigene Wahl bleibt, auch beim Wechsel auf Tafelgrün) */
    this.penBtn = ibtn('pen', 'Glatt schreiben', () => this.setChalk(false, true));
    this.chalkBtn = ibtn('chalk', 'Mit Kreide schreiben', () => this.setChalk(true, true));
    this.inkSeg = h('div', { class: 'bd-inkseg', role: 'group', 'aria-label': 'Schreibart' }, this.penBtn, this.chalkBtn);
    /* Aufbau wie bei Apple: oben schmale Leiste (Titel, Rückgängig/Wiederholen, Einfügen, Hintergrund, ⋯),
       Werkzeuge in einer schwebenden Palette unten, Zoom als kleine Kapsel oben rechts */
    this.bgSel.classList.add('bd-bgsel'); this.bgSel.hidden = true; this.bgSel.removeAttribute('aria-label'); this.bgSel.removeAttribute('title');
    this.bgBtn = ibtn('grid', 'Hintergrund', () => this.bgMenu());
    const bar = h('div', { class: 'bd-bar' }, this.titleInp,
      h('div', { class: 'bd-group bd-hist' }, ibtn('undo', 'Rückgängig', () => this.undo()), ibtn('redo', 'Wiederholen', () => this.redo())),
      h('div', { class: 'bd-group bd-right' },
        ibtn('image', 'Bild oder Foto einfügen und beschriften', () => this.pickImage()),
        mind ? null : ibtn('tpl', 'Vorlage einfügen', () => this.templateDialog()), mind ? null : (this.mathBtn = ibtn('tri', 'Mathe-Werkzeuge', () => this.mathMenu())),
        mb('cover', 'cover', 'Abdecken: Fläche aufziehen, später antippen zum Aufdecken'), mb('laser', 'laser', 'Laserpointer')),
      h('div', { class: 'bd-group' }, this.bgSel, this.bgBtn, ibtn('trash', mind ? 'Mindmap leeren' : 'Tafel leeren', () => this.clearAll()), (this.moreBtn = ibtn('more', 'Weitere', () => this.moreMenu()))));
    this.palette = h('div', { class: 'bd-palette' }, tools, h('span', { class: 'bd-psep' }),
      h('div', { class: 'bd-group bd-sw' }, this.swatches), h('span', { class: 'bd-psep' }), h('div', { class: 'bd-group' }, this.widthBtns, this.inkSeg));
    this.zoomPill = h('div', { class: 'bd-zoompill' }, ibtn('zoomout', 'Kleiner', () => this.zoomBtn(1 / 1.25)), this.zoomLab, ibtn('zoomin', 'Größer', () => this.zoomBtn(1.25)), ibtn('fit', 'Alles zeigen', () => this.fit()));
    this.defs = sv('defs');
    const pat = (id, kids, g = 40) => sv('pattern', { id: this.pid + '-' + id, width: g, height: g, patternUnits: 'userSpaceOnUse' }, sv('rect', { width: g, height: g, fill: '#FFFFFF' }), kids);
    this.defs.append(pat('karo', sv('path', { d: 'M40 0H0V40', fill: 'none', stroke: '#C5D3DF', 'stroke-width': 1 })), pat('karo5', sv('path', { d: 'M20 0H0V20', fill: 'none', stroke: '#C9D6E1', 'stroke-width': 0.8 }), 20), pat('linien', sv('path', { d: 'M0 39.5H40', fill: 'none', stroke: '#B9C9D8', 'stroke-width': 1 })));
    this.bgRect = sv('rect', { x: -60000, y: -60000, width: 120000, height: 120000, fill: '#FFFFFF' });
    this.axes = sv('g', { 'font-family': BFONT, 'font-size': 13, fill: '#12292B', stroke: 'none' });
    const ax = sv('path', { d: 'M-1040 0H1040M0 840V-840M1040 0l-12-6v12zM0-840l-6 12h12z', stroke: '#12292B', 'stroke-width': 2, fill: '#12292B' });
    this.axes.append(ax);
    for (let i = -25; i <= 25; i++) { if (!i) continue; this.axes.append(sv('path', { d: `M${i * 40} -5v10`, stroke: '#12292B', 'stroke-width': 1.5 }), sv('text', { x: i * 40, y: 20, 'text-anchor': 'middle' }, String(i))); }
    for (let i = -20; i <= 20; i++) { if (!i) continue; this.axes.append(sv('path', { d: `M-5 ${i * 40}h10`, stroke: '#12292B', 'stroke-width': 1.5 }), sv('text', { x: -10, y: -i * 40 + 4.5, 'text-anchor': 'end' }, String(i))); }
    this.axes.append(sv('text', { x: 1030, y: 24, 'text-anchor': 'end', 'font-style': 'italic' }, 'x'), sv('text', { x: 12, y: -826, 'font-style': 'italic' }, 'y'));
    this.L = { img: sv('g'), edges: sv('g'), nodes: sv('g'), ink: sv('g'), cover: sv('g'), tools: sv('g'), ui: sv('g'), laser: sv('g') };
    this.world = sv('g', this.bgRect, this.axes, this.L.img, this.L.edges, this.L.nodes, this.L.ink, this.L.cover, this.L.tools, this.L.ui, this.L.laser);
    this.insts = []; this.laser = new Laser(this.L.laser, () => 1 / this.view.k);
    this.svg = sv('svg', { class: 'bd-svg' }, this.defs, this.world);
    this.ctx = h('div', { class: 'bd-ctx', hidden: true });
    this.hintEl = h('div', { class: 'bd-hint', hidden: true });
    this.tip = h('div', { class: 'bd-tip' });
    this.overlay = h('div', { class: 'bd-overlay' }, this.ctx, this.hintEl, this.tip);
    this.stage = h('div', { class: 'bd-stage' }, this.svg, this.overlay, this.zoomPill, this.palette);
    root.append(h('div', { class: 'board' }, bar, this.stage));
    const s = this.svg;
    s.addEventListener('pointerdown', (e) => this.down(e));
    s.addEventListener('pointermove', (e) => this.move(e));
    s.addEventListener('pointerup', (e) => this.up(e));
    s.addEventListener('pointercancel', (e) => this.cancel(e));
    s.addEventListener('contextmenu', (e) => e.preventDefault());
    penGuard(s);
    s.addEventListener('wheel', (e) => {
      e.preventDefault(); const r = this.stage.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) this.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.01));
      else { this.view.tx -= e.deltaX; this.view.ty -= e.deltaY; this.applyView(); }
    }, { passive: false });
    this.stage.addEventListener('dragover', (e) => e.preventDefault());
    this.stage.addEventListener('drop', (e) => { e.preventDefault(); const f = [...(e.dataTransfer.files || [])].filter((x) => x.type.startsWith('image/')); if (f.length) this.insertImages(f); });
    new ResizeObserver(() => this.resized()).observe(this.stage);
    document.addEventListener('keydown', (e) => this.key(e));
    document.addEventListener('keyup', (e) => { if (e.key === ' ') this.space = false; });
    document.addEventListener('paste', (e) => {
      if (!Shell.isActive(this.tool) || typingTarget(e)) return;
      const f = [...((e.clipboardData && e.clipboardData.files) || [])].filter((x) => x.type.startsWith('image/'));
      if (f.length) { e.preventDefault(); this.insertImages(f); }
    });
    this.setMode('select'); this.setColor(this.color); this.setWidth(3);
    this.chalk = Store.get('bd.chalk.' + this.kind, false); this.eraseKind = Store.get('bd.erase', 'obj');
    this.defs.append(chalkPattern('bd-grain-d', '#1F4A3D'), chalkPattern('bd-grain-l', '#FFFFFF'));
    this.setChalk(this.chalk); this.setEraseKind(this.eraseKind);
  }
  resized() {
    const r = this.stage.getBoundingClientRect(); if (r.width < 10 || r.height < 10) return;
    if (!this.viewInit) { this.viewInit = true; this.homeView(); }
    else if (this.lastSize && (this.lastSize.w !== r.width || this.lastSize.h !== r.height)) { this.view.tx += (r.width - this.lastSize.w) / 2; this.view.ty += (r.height - this.lastSize.h) / 2; this.applyView(); }
    this.lastSize = { w: r.width, h: r.height };
    this.renderCtx();
  }
  onShow() { this.resized(); }
  homeView() {
    const r = this.stage.getBoundingClientRect(); if (r.width < 10) { this.viewInit = false; return; }
    if (this.doc.objs.length > 1) this.fit(); else { this.view = { tx: r.width / 2, ty: r.height / 2, k: 1 }; this.applyView(); }
  }
  setMode(m) {
    if (this.editing) this.endEdit(true);
    this.mode = m; this.connectFrom = null; this.hint('');
    for (const k in this.modeBtns) this.modeBtns[k].classList.toggle('on', k === m);
    this.stage.dataset.mode = m;
    if (m !== 'select') this.setSel([]);
    if (this.syncMath) this.syncMath();
    if (m === 'node') this.hint('Auf die Fläche tippen, um den Knoten zu setzen.');
    if (m === 'text') this.hint('Auf die Fläche tippen und lostippen.');
    if (m === 'cover') this.hint('Fläche aufziehen, die verdeckt werden soll.');
    if (m === 'circle') this.hint('Zirkel: am Mittelpunkt ansetzen und bis zum gewünschten Radius ziehen.');
  }
  setColor(c) {
    this.color = c; this.swatches.forEach((b, i) => b.classList.toggle('on', INK[i] === c));
    if (this.mode === 'select' && this.sel.size && this.doc) {
      let ch = false;
      for (const id of this.sel) { const o = this.idx.get(id); if (!o) continue; if (o.type === 'node') { o.color = c; ch = true; } else if (o.type === 'ink') { o.strokes.forEach((s) => (s.c = c)); ch = true; } }
      if (ch) { this.renderAll(); this.commit(); }
    }
  }
  setWidth(w) { this.width = w; this.widthBtns.forEach((b, i) => b.classList.toggle('on', [2, 3, 6][i] === w)); }
  hint(t) { this.hintEl.textContent = t; this.hintEl.hidden = !t; }

  /* ----- Dokument ----- */
  setDoc(d, fromUser) {
    if (this.editing) this.endEdit(true);
    this.doc = d; d.objs = d.objs || []; d.links = d.links || []; d.assets = d.assets || {};
    this.persisted = !!fromUser; this.sel.clear(); this.selLink = null; this.lastInk = null;
    this.titleInp.value = d.title || ''; this.bgSel.value = d.bg || 'blank';
    if (d.bg === 'tafel') this.setColor('#FFFFFF'); else if (this.color === '#FFFFFF') this.setColor(INK[0]);
    this.reindex(); this.renderAll();
    this.hist = [this.snap()]; this.hi = 0;
    this.viewInit = false; this.resized();
    if (fromUser) Store.set('board.' + this.kind, d.id);
  }
  reindex() { this.idx = new Map(this.doc.objs.map((o) => [o.id, o])); }
  snap() { return JSON.stringify({ objs: this.doc.objs, links: this.doc.links, bg: this.doc.bg }, (k, v) => (k[0] === '_' ? undefined : v)); }
  restore(s) {
    if (this.editing) this.endEdit(false);
    const d = JSON.parse(s); this.doc.objs = d.objs; this.doc.links = d.links; this.doc.bg = d.bg; this.bgSel.value = d.bg || 'blank';
    this.sel.clear(); this.selLink = null; this.reindex(); this.renderAll(); this.touch();
  }
  commit() { this.hist.splice(this.hi + 1); this.hist.push(this.snap()); if (this.hist.length > 60) this.hist.shift(); this.hi = this.hist.length - 1; this.touch(); }
  undo() { if (this.editing) this.endEdit(true); if (this.hi > 0) this.restore(this.hist[--this.hi]); }
  redo() { if (this.hi < this.hist.length - 1) this.restore(this.hist[++this.hi]); }
  touch() { this.doc.updated = Date.now(); this.dirty = true; clearTimeout(this.saveT); this.saveT = setTimeout(() => this.saveNow(), 1400); }
  docTitle() {
    if (this.doc.title && this.doc.title.trim()) return this.doc.title.trim();
    const n = this.doc.objs.find((o) => o.type === 'node' && o.text); return n ? n.text.split('\n')[0] : (this.kind === 'mindmap' ? 'Mindmap' : 'Tafelbild');
  }
  async saveNow() {
    clearTimeout(this.saveT); if (!this.dirty) return; this.dirty = false;
    const d = this.doc, rec = { id: d.id, kind: d.kind, title: this.docTitle(), classId: d.classId, created: d.created, updated: d.updated, bg: d.bg, assets: d.assets, objs: JSON.parse(this.snap()).objs, links: d.links };
    const used = new Set(rec.objs.filter((o) => o.type === 'img').map((o) => o.a));
    rec.assets = {}; for (const k in d.assets) if (used.has(k)) rec.assets[k] = d.assets[k];
    try { if (!this.action && !this.editing) { const c = await this.toCanvas(420); rec.thumb = c.toDataURL('image/jpeg', 0.7); d.thumb = rec.thumb; } else rec.thumb = d.thumb; } catch (e) { rec.thumb = d.thumb; }
    try { await DB.put('docs', rec); this.persisted = true; Store.set('board.' + this.kind, d.id); bus.emit('docs'); } catch (e) { toast('Speichern nicht möglich: Der Gerätespeicher ist voll oder gesperrt.'); }
  }
  async fresh() { await this.saveNow(); this.userLoaded = true; this.setDoc(this.blankDoc(), false); Store.set('board.' + this.kind, null); if (this.kind === 'mindmap') { const o = this.doc.objs[0]; this.setSel([o.id]); } }
  async openDialog() {
    await this.saveNow();
    const docs = (await DB.all('docs')).filter((d) => d.kind === this.kind).sort((a, b) => b.updated - a.updated);
    if (!docs.length) return toast('Noch nichts gespeichert. Alles, was hier entsteht, wird automatisch gesichert.');
    const list = h('div', { class: 'doc-grid' }, docs.map((d) => h('button', { type: 'button', class: 'doc-card', onclick: () => { this.userLoaded = true; this.setDoc(d, true); list.closest('.modal')._close(true); } },
      d.thumb ? h('img', { src: d.thumb, alt: '' }) : h('div', { class: 'doc-noimg' }, icon(this.kind === 'mindmap' ? 'mindmap' : 'tafel', 32)), h('b', d.title || 'Ohne Titel'), h('small', [className(d.classId), fmtDate(d.updated)].filter(Boolean).join(' · ')))));
    Dialog.open({ title: this.kind === 'mindmap' ? 'Mindmap öffnen' : 'Tafelbild öffnen', body: list, wide: true, buttons: [{ label: 'Abbrechen', value: false }] });
  }
  async exportDialog() {
    const kind = await Dialog.open({ title: 'Exportieren', body: h('p', 'Das ganze Bild wird exportiert, nicht nur der sichtbare Ausschnitt.'), buttons: [{ label: 'Abbrechen', value: null }, { label: 'Als Bild (PNG)', value: 'png' }, { label: 'Als PDF', value: 'pdf', primary: true }] });
    if (kind) exportDoc(this, kind);
  }

  /* ----- Geometrie ----- */
  toWorld(cx, cy) { const r = this.svg.getBoundingClientRect(); return [(cx - r.left - this.view.tx) / this.view.k, (cy - r.top - this.view.ty) / this.view.k]; }
  bbox(o) {
    if (o.type === 'node') return { x: o.x - o._w / 2, y: o.y - o._h / 2, w: o._w, h: o._h };
    if (o.type === 'img' || o.type === 'cover') return { x: o.x, y: o.y, w: o.w, h: o.h };
    if (!o._bb) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const s of o.strokes) for (const p of s.pts) { const m = s.w / 2; x0 = Math.min(x0, p[0] - m); y0 = Math.min(y0, p[1] - m); x1 = Math.max(x1, p[0] + m); y1 = Math.max(y1, p[1] + m); }
      o._bb = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    return { x: o._bb.x + o.x, y: o._bb.y + o.y, w: o._bb.w, h: o._bb.h };
  }
  depths() {
    const inc = new Map(); for (const l of this.doc.links) if (!inc.has(l.b)) inc.set(l.b, l.a);
    const memo = new Map();
    const d = (id, g) => { if (memo.has(id)) return memo.get(id); const p = inc.get(id); const v = p == null || g > 40 || !this.idx.has(p) ? 0 : d(p, g + 1) + 1; memo.set(id, v); return v; };
    for (const o of this.doc.objs) if (o.type === 'node') o._d = d(o.id, 0);
    this.inc = inc;
  }
  layout(o) {
    const plain = o.style === 'plain', d = o._d || 0; let fs, fw, maxW, px, py;
    if (plain) { fs = o.size || 28; fw = 500; maxW = 640; px = 6; py = 4; }
    else if (d === 0) { fs = 22; fw = 700; maxW = 260; px = 24; py = 14; }
    else if (d === 1) { fs = 18; fw = 600; maxW = 240; px = 16; py = 10; }
    else { fs = 16; fw = 500; maxW = 220; px = 13; py = 8; }
    const lines = wrapText(o.text || '', `${fw} ${fs}px ${BFONT}`, maxW), lh = Math.round(fs * 1.28);
    Object.assign(o, { _fs: fs, _fw: fw, _lh: lh, _lines: lines, _maxW: maxW, _py: py, _w: Math.ceil(Math.max(fs * 1.6, ...lines.map((l) => l.w)) + px * 2), _h: lines.length * lh + py * 2 });
  }
  nodeColors(o) {
    const dark = this.doc.bg === 'tafel';
    if (o.style === 'plain') return { text: o.color || (dark ? '#FFFFFF' : '#12292B') };
    if (o._d === 0) return { fill: o.color || '#0B3A40', text: '#FFFFFF', rx: Math.min(28, o._h / 2) };
    if (o._d === 1) return { fill: o.color || '#4A6366', text: '#FFFFFF', rx: 14 };
    return { fill: '#FFFFFF', stroke: o.color || '#7C8F91', text: '#12292B', rx: 10 };
  }
  makeEl(o) {
    if (o.type === 'img') return sv('image', { x: o.x, y: o.y, width: o.w, height: o.h, href: this.doc.assets[o.a] || '', preserveAspectRatio: 'none' });
    if (o.type === 'cover') {
      const g = sv('g', { transform: `translate(${o.x} ${o.y})` });
      if (o.open) g.append(sv('rect', { width: o.w, height: o.h, rx: 8, fill: 'none', stroke: '#7C8F91', 'stroke-width': 2, 'stroke-dasharray': '8 7', opacity: 0.6 }));
      else g.append(sv('rect', { width: o.w, height: o.h, rx: 8, fill: '#0E5A61', stroke: '#FFFFFF', 'stroke-width': 2 }), sv('text', { x: o.w / 2, y: o.h / 2 + Math.min(o.h * 0.6, 64) * 0.35, 'text-anchor': 'middle', 'font-family': BFONT, 'font-size': Math.min(o.h * 0.6, o.w * 0.6, 64), 'font-weight': 700, fill: '#FFFFFF', opacity: 0.85 }, '?'));
      return g;
    }
    if (o.type === 'ink') return sv('g', { transform: `translate(${o.x} ${o.y})` }, o.strokes.map(strokeEl));
    this.layout(o);
    const c = this.nodeColors(o), g = sv('g', { transform: `translate(${o.x} ${o.y})` });
    if (c.fill) g.append(sv('rect', { x: -o._w / 2, y: -o._h / 2, width: o._w, height: o._h, rx: c.rx, fill: c.fill, stroke: c.stroke || 'none', 'stroke-width': c.stroke ? 2.5 : 0 }));
    const t = sv('text', { 'text-anchor': 'middle', 'font-family': BFONT, 'font-size': o._fs, 'font-weight': o._fw, fill: c.text, opacity: this.editing && this.editing.id === o.id ? 0 : null });
    o._lines.forEach((l, i) => t.append(sv('tspan', { x: 0, y: r1(-o._h / 2 + o._py + i * o._lh + o._lh / 2 + o._fs * 0.34) }, l.t)));
    g.append(t); return g;
  }
  layerOf(o) { return o.type === 'img' ? this.L.img : o.type === 'ink' ? this.L.ink : o.type === 'cover' ? this.L.cover : this.L.nodes; }
  mount(o) { const old = this.els.get(o.id), el = this.makeEl(o); this.els.set(o.id, el); if (old && old.parentNode) old.replaceWith(el); else this.layerOf(o).append(el); }
  place(o) { const el = this.els.get(o.id); if (!el) return; if (o.type === 'img') { el.setAttribute('x', o.x); el.setAttribute('y', o.y); } else el.setAttribute('transform', `translate(${o.x} ${o.y})`); }
  linkGeo(l) {
    const A = this.idx.get(l.a), B = this.idx.get(l.b); if (!A || !B) return null;
    const ra = this.bbox(A), rb = this.bbox(B), ax = ra.x + ra.w / 2, ay = ra.y + ra.h / 2, bx = rb.x + rb.w / 2, by = rb.y + rb.h / 2, dx = bx - ax, dy = by - ay;
    let p1, p2, c1, c2;
    if (Math.abs(dx) >= Math.abs(dy) * 0.7) { const s = dx >= 0 ? 1 : -1; p1 = [ax + (s * ra.w) / 2, ay]; p2 = [bx - (s * rb.w) / 2, by]; const o = Math.max(26, Math.abs(p2[0] - p1[0]) / 2); c1 = [p1[0] + s * o, p1[1]]; c2 = [p2[0] - s * o, p2[1]]; }
    else { const s = dy >= 0 ? 1 : -1; p1 = [ax, ay + (s * ra.h) / 2]; p2 = [bx, by - (s * rb.h) / 2]; const o = Math.max(26, Math.abs(p2[1] - p1[1]) / 2); c1 = [p1[0], p1[1] + s * o]; c2 = [p2[0], p2[1] - s * o]; }
    return { p: [p1, c1, c2, p2].map((q) => q.map(r1)), color: (B.type === 'node' && B.color) || (this.doc.bg === 'tafel' ? '#E8F0EE' : '#7C8F91'), w: B._d === 1 ? 4 : 2.6 };
  }
  renderLinks() {
    this.L.edges.replaceChildren();
    for (const l of this.doc.links) { if (l.hid) { l._p = null; continue; } const g = this.linkGeo(l); if (!g) continue; l._p = g.p; this.L.edges.append(sv('path', { d: `M${g.p[0]}C${g.p[1]} ${g.p[2]} ${g.p[3]}`, fill: 'none', stroke: g.color, 'stroke-width': g.w, 'stroke-linecap': 'round' })); }
  }
  renderAll() {
    this.depths(); this.els.clear();
    for (const k of ['img', 'nodes', 'ink', 'cover']) this.L[k].replaceChildren();
    for (const o of this.doc.objs) this.mount(o);
    this.applyBg(); this.renderLinks(); this.renderSel();
    const n = this.doc.objs.length;
    this.tip.textContent = this.kind === 'mindmap'
      ? (n <= 1 ? 'Knoten antippen und »Zweig« wählen. Doppeltipp auf die freie Fläche setzt einen neuen Knoten. Mit dem Stift lässt sich überall schreiben.' : '')
      : (n === 0 ? 'Stift wählen und losschreiben, Text tippen oder ein Bild einfügen. Zwei Finger verschieben und zoomen die Tafel.' : '');
    this.tip.hidden = !this.tip.textContent;
  }
  applyBg() {
    const bg = this.doc.bg || 'blank';
    this.bgRect.setAttribute('fill', bg === 'blank' ? '#FFFFFF' : bg === 'tafel' ? '#1F4A3D' : `url(#${this.pid}-${bg === 'koord' ? 'karo' : bg === 'koord5' ? 'karo5' : bg})`);
    this.axes.setAttribute('display', isKoord(bg) ? 'inline' : 'none');
    this.stage.dataset.bg = bg;
  }
  applyView() {
    const v = this.view; this.world.setAttribute('transform', `translate(${r1(v.tx)} ${r1(v.ty)}) scale(${v.k})`);
    this.zoomLab.textContent = Math.round(v.k * 100) + ' %';
    this.renderSel(); if (this.editing) this.posEdit(); if (this.insts.length) this.renderInst();
  }
  zoomAt(cx, cy, f) { const v = this.view, k = clamp(v.k * f, 0.15, 6); v.tx = cx - (cx - v.tx) * (k / v.k); v.ty = cy - (cy - v.ty) * (k / v.k); v.k = k; this.applyView(); }
  zoomBtn(f) { const r = this.stage.getBoundingClientRect(); this.zoomAt(r.width / 2, r.height / 2, f); }
  contentBB(pad = 40) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const o of this.doc.objs) { const b = this.bbox(o); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
    if (!isFinite(x0)) { const r = this.stage.getBoundingClientRect(), v = this.view; return { x: -v.tx / v.k, y: -v.ty / v.k, w: Math.max(200, r.width / v.k), h: Math.max(150, r.height / v.k) }; }
    return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
  }
  fit() {
    const r = this.stage.getBoundingClientRect(); if (r.width < 10) return;
    if (!this.doc.objs.length) return this.animateView({ k: 1, tx: r.width / 2, ty: r.height / 2 });
    const b = this.contentBB(50), k = clamp(Math.min(r.width / b.w, r.height / b.h), 0.15, 1.4);
    this.animateView({ k, tx: r.width / 2 - (b.x + b.w / 2) * k, ty: r.height / 2 - (b.y + b.h / 2) * k });
  }
  reveal(o) {
    const r = this.stage.getBoundingClientRect(), b = this.bbox(o), v = this.view, m = 70;
    const sx0 = b.x * v.k + v.tx, sy0 = b.y * v.k + v.ty, sx1 = sx0 + b.w * v.k, sy1 = sy0 + b.h * v.k;
    let dx = 0, dy = 0;
    if (sx0 < m) dx = m - sx0; else if (sx1 > r.width - m) dx = r.width - m - sx1;
    if (sy0 < m) dy = m - sy0; else if (sy1 > r.height - m) dy = r.height - m - sy1;
    if (dx || dy) { v.tx += dx; v.ty += dy; this.applyView(); }
  }

  /* ----- Auswahl ----- */
  setSel(ids) { this.sel = new Set(ids); this.selLink = null; this.renderSel(); }
  renderSel() {
    const ui = this.L.ui, k = this.view.k; ui.replaceChildren();
    for (const id of this.sel) {
      const o = this.idx.get(id); if (!o) continue; const b = this.bbox(o), p = 5 / k;
      ui.append(sv('rect', { x: b.x - p, y: b.y - p, width: b.w + 2 * p, height: b.h + 2 * p, rx: 6 / k, fill: 'none', stroke: '#F4B400', 'stroke-width': 2.5 / k, 'stroke-dasharray': `${7 / k} ${5 / k}` }));
      if ((o.type === 'img' || o.type === 'cover') && this.sel.size === 1) ui.append(sv('circle', { cx: b.x + b.w, cy: b.y + b.h, r: 9 / k, fill: '#F4B400', stroke: '#FFFFFF', 'stroke-width': 2 / k }));
    }
    if (this.selLink) { const l = this.doc.links.find((x) => x.id === this.selLink); if (l && l._p) ui.append(sv('path', { d: `M${l._p[0]}C${l._p[1]} ${l._p[2]} ${l._p[3]}`, fill: 'none', stroke: '#F4B400', 'stroke-width': 7 / k, 'stroke-linecap': 'round', opacity: 0.7 })); }
    if (this.mq) ui.append(this.mq);
    this.renderCtx();
  }
  renderCtx() {
    const bar = this.ctx;
    const moving = this.action && this.action.moved && (this.action.type === 'move' || this.action.type === 'resize');
    if (this.editing || moving || (!this.sel.size && !this.selLink) || this.mode !== 'select') { bar.hidden = true; return; }
    const B = (ic, label, fn, cls = '') => h('button', { type: 'button', class: 'ctx-btn ' + cls, title: label, onclick: fn }, icon(ic, 18), h('span', label));
    const kids = []; let box = null;
    if (this.selLink) {
      const l = this.doc.links.find((x) => x.id === this.selLink); if (!l || !l._p) { bar.hidden = true; return; }
      const xs = l._p.map((p) => p[0]), ys = l._p.map((p) => p[1]); box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
      kids.push(B('trash', 'Verbindung lösen', () => { this.doc.links = this.doc.links.filter((x) => x.id !== this.selLink); this.selLink = null; this.renderAll(); this.commit(); }));
    } else {
      for (const id of this.sel) { const o = this.idx.get(id); if (!o) continue; const b = this.bbox(o); box = box ? { x: Math.min(box.x, b.x), y: Math.min(box.y, b.y), w: Math.max(box.x + box.w, b.x + b.w) - Math.min(box.x, b.x), h: Math.max(box.y + box.h, b.y + b.h) - Math.min(box.y, b.y) } : b; }
      if (!box) { bar.hidden = true; return; }
      if (this.sel.size === 1) {
        const o = this.idx.get([...this.sel][0]);
        if (o.type === 'cover') kids.push(B('eye', o.open ? 'Zudecken' : 'Aufdecken', () => { o.open = !o.open; this.mount(o); this.commit(); this.renderSel(); }, 'strong'));
        else kids.push(B('plus', 'Zweig', () => this.addChild(o), 'strong'));
        if (o.type === 'node') {
          kids.push(B('edit', 'Text', () => this.startEdit(o)));
          if (o.style === 'plain') kids.push(B('minus', 'Kleiner', () => { o.size = clamp((o.size || 28) - 6, 14, 96); this.renderAll(); this.commit(); }), B('plus', 'Größer', () => { o.size = clamp((o.size || 28) + 6, 14, 96); this.renderAll(); this.commit(); }));
          else kids.push(h('span', { class: 'ctx-colors' }, BRANCH.map((c) => h('button', { type: 'button', class: 'swatch small', style: `--c:${c}`, title: 'Farbe des Knotens', 'aria-label': 'Farbe', onclick: () => { o.color = c; this.renderAll(); this.commit(); } }))));
        }
        if (o.type !== 'cover') kids.push(B('link', 'Verbinden', () => { this.connectFrom = o.id; this.hint('Jetzt das Ziel antippen, zu dem die Verbindung führen soll.'); bar.hidden = true; }));
      } else kids.push(h('span', { class: 'ctx-info' }, this.sel.size + ' ausgewählt'));
      kids.push(B('trash', 'Löschen', () => this.deleteSel(), 'danger'));
    }
    bar.replaceChildren(...kids); bar.hidden = false;
    const v = this.view, r = this.stage.getBoundingClientRect(), bw = bar.offsetWidth, bh = bar.offsetHeight;
    const cx = (box.x + box.w / 2) * v.k + v.tx; let top = box.y * v.k + v.ty - bh - 14;
    if (top < 6) top = (box.y + box.h) * v.k + v.ty + 14;
    bar.style.left = clamp(cx - bw / 2, 6, Math.max(6, r.width - bw - 6)) + 'px';
    bar.style.top = clamp(top, 6, Math.max(6, r.height - bh - 6)) + 'px';
  }
  descend(id, set) { for (const l of this.doc.links) if (l.a === id && !set.has(l.b)) { set.add(l.b); this.descend(l.b, set); } }
  deleteSel() {
    if (this.selLink) { this.doc.links = this.doc.links.filter((x) => x.id !== this.selLink); this.selLink = null; }
    for (const id of [...this.sel]) this.removeObj(id);
    this.sel.clear(); this.renderAll(); this.commit();
  }
  removeObj(id) {
    this.doc.objs = this.doc.objs.filter((o) => o.id !== id); this.idx.delete(id);
    const el = this.els.get(id); if (el) el.remove(); this.els.delete(id);
    this.doc.links = this.doc.links.filter((l) => l.a !== id && l.b !== id); this.sel.delete(id);
  }
  addObj(o) { this.doc.objs.push(o); this.idx.set(o.id, o); }
  addLink(a, b) { if (a === b || this.doc.links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a))) return; this.doc.links.push({ id: uid(), a, b }); }
  addChild(p) {
    if (!p) return; if (this.editing) this.endEdit(true);
    this.depths();
    const kids = this.doc.links.filter((l) => l.a === p.id).length;
    const gpId = this.inc.get(p.id), gp = gpId != null ? this.idx.get(gpId) : null;
    const pb = this.bbox(p), pcx = pb.x + pb.w / 2, pcy = pb.y + pb.h / 2;
    const nodes = this.doc.objs.filter((o) => o.type === 'node');
    const free = (x, y) => !nodes.some((n) => rectsTouch(this.bbox(n), { x: x - 85, y: y - 22, w: 170, h: 44 }, 12));
    let pos = null;
    if (!gp) {
      const angs = [0, 180, -38, 218, 38, 142, -72, 252, 72, 108];
      for (let ring = 1; ring <= 3 && !pos; ring++) for (const a of angs) { const x = pcx + Math.cos((a * Math.PI) / 180) * (pb.w / 2 + 180) * ring, y = pcy + Math.sin((a * Math.PI) / 180) * 170 * ring; if (free(x, y)) { pos = { x, y }; break; } }
    } else {
      const gb = this.bbox(gp), s = pcx >= gb.x + gb.w / 2 ? 1 : -1, x = pcx + s * (pb.w / 2 + 170);
      for (let i = 0; i < 30 && !pos; i++) { const y = pcy + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 56; if (free(x, y)) pos = { x, y }; }
    }
    if (!pos) pos = { x: pcx + 220, y: pcy + 220 };
    const color = !gp ? BRANCH[kids % BRANCH.length] : (p.color || BRANCH[kids % BRANCH.length]);
    const o = { id: uid(), type: 'node', style: 'box', x: r1(pos.x), y: r1(pos.y), text: '', color };
    this.addObj(o); this.addLink(p.id, o.id); this.renderAll(); this.setSel([o.id]); this.reveal(o); this.startEdit(o, true);
  }
  createAt(wx, wy, plain) {
    const o = { id: uid(), type: 'node', style: plain ? 'plain' : 'box', x: r1(wx), y: r1(wy), text: '', color: plain && this.color !== INK[0] ? this.color : null };
    this.addObj(o); this.renderAll(); this.setSel([o.id]); this.startEdit(o, true);
  }

  /* ----- Text bearbeiten ----- */
  startEdit(o, isNew) {
    if (this.editing) this.endEdit(true);
    this.editing = { id: o.id, isNew: !!isNew, before: o.text };
    this.mount(o); this.renderCtx();
    const ta = h('textarea', { class: 'bd-edit', rows: 1, spellcheck: 'false', 'aria-label': 'Text des Knotens', placeholder: 'Text' });
    ta.value = o.text; this.ta = ta; this.overlay.append(ta); this.posEdit();
    ta.addEventListener('input', () => { o.text = ta.value; this.depths(); this.mount(o); this.posEdit(); this.renderLinks(); this.renderSel(); });
    ta.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.endEdit(true); }
      else if (e.key === 'Escape') { e.preventDefault(); this.endEdit(false); }
      else if (e.key === 'Tab') { e.preventDefault(); const id = o.id; this.endEdit(true); const n = this.idx.get(id); if (n && this.kind === 'mindmap') this.addChild(n); }
    });
    ta.addEventListener('blur', () => setTimeout(() => { if (this.ta === ta) this.endEdit(true); }, 0));
    ta.addEventListener('pointerdown', (e) => e.stopPropagation());
    ta.focus({ preventScroll: true }); ta.select();
  }
  posEdit() {
    const E = this.editing, ta = this.ta; if (!E || !ta) return; const o = this.idx.get(E.id); if (!o) return;
    const v = this.view, w = Math.max(o._maxW, 120) * v.k, hh = Math.max(1, o._lines.length) * o._lh * v.k;
    Object.assign(ta.style, { left: o.x * v.k + v.tx - w / 2 + 'px', top: o.y * v.k + v.ty - hh / 2 + 'px', width: w + 'px', height: hh + 2 + 'px', fontSize: o._fs * v.k + 'px', lineHeight: o._lh * v.k + 'px', fontWeight: o._fw, color: this.nodeColors(o).text });
  }
  endEdit(ok) {
    const E = this.editing; if (!E) return; this.editing = null;
    const ta = this.ta; this.ta = null; if (ta) ta.remove();
    const o = this.idx.get(E.id); if (!o) return;
    if (!ok) o.text = E.before;
    o.text = (o.text || '').trim();
    let changed = o.text !== E.before || E.isNew;
    if (!o.text) { if (E.isNew || o.style === 'plain') { this.removeObj(o.id); changed = !E.isNew; } else { o.text = E.before; changed = false; } }
    this.renderAll(); if (changed) this.commit();
  }

  /* ----- Zeiger ----- */
  hit(wx, wy) {
    const objs = this.doc.objs, k = this.view.k;
    for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i]; if (o.type === 'cover' && inRect(this.bbox(o), wx, wy)) return { obj: o }; }
    for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i]; if (o.type === 'node' && inRect(this.bbox(o), wx, wy, 3 / k)) return { obj: o }; }
    for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i]; if (o.type !== 'ink' || !inRect(this.bbox(o), wx, wy, 14 / k)) continue; for (const s of o.strokes) if (strokeDist(s.pts, wx - o.x, wy - o.y) <= 12 / k + s.w / 2) return { obj: o }; }
    for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i]; if (o.type !== 'ink') continue; const b = this.bbox(o); if (b.w < 520 && b.h < 260 && inRect(b, wx, wy, 4 / k)) return { obj: o }; }
    for (const l of this.doc.links) {
      if (!l._p) continue; const [a, b, c, d] = l._p; let px = a[0], py = a[1];
      for (let t = 1; t <= 14; t++) { const u = t / 14, m = 1 - u, x = m * m * m * a[0] + 3 * m * m * u * b[0] + 3 * m * u * u * c[0] + u * u * u * d[0], y = m * m * m * a[1] + 3 * m * m * u * b[1] + 3 * m * u * u * c[1] + u * u * u * d[1]; if (distSeg(wx, wy, px, py, x, y) < 10 / k) return { link: l }; px = x; py = y; }
    }
    for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i]; if (o.type === 'img' && inRect(this.bbox(o), wx, wy)) return { obj: o }; }
    return null;
  }
  touches() { return [...this.ptrs.entries()].filter(([, p]) => p.type === 'touch'); }
  /* Zeiger: zuerst die Werkzeuge (zwei Finger drehen und schieben Lineal und Geodreieck, Zirkel), dann das Übliche; Kreide mit Geräusch */
  down(e) {
    const A0 = this.action;
    if (e.pointerType === 'touch' && A0 && A0.ptype === 'touch' && A0.inst && A0.inst.type !== 'zirkel' && (A0.type === 'inst-move' || A0.type === 'inst-rot') && !this.instPinch) {
      try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, type: 'touch' });
      const p1 = this.ptrs.get(A0.id), it = A0.inst, w1 = this.toWorld(p1.x, p1.y), w2 = this.toWorld(e.clientX, e.clientY);
      this.instPinch = { ids: [A0.id, e.pointerId], inst: it, a0: Math.atan2(w2[1] - w1[1], w2[0] - w1[0]), m0: [(w1[0] + w2[0]) / 2, (w1[1] + w2[1]) / 2], x0: it.x, y0: it.y, r0: it.rot };
      this.action = null; return;
    }
    const zl = this.mode !== 'hand' && !e.button && this.instHit(...this.toWorld(e.clientX, e.clientY)); if (zl && zl.part === 'zk-lock') { zl.inst.lock = !zl.inst.lock; this.renderInst(); return; }
    this.coreDown(e);
    const A = this.action; if (!A || A.id !== e.pointerId) return;
    if (A.inst && A.inst.type === 'zirkel' && A.type === 'inst-move') {
      const ih = this.zkHit(A.inst, A.wx, A.wy), it = A.inst;
      if (ih && ih.part === 'zk-pencil' && !it.lock) { A.type = 'zk-adj'; A.r0 = it.r; }
      else if (ih && (ih.part === 'zk-grip' || ih.part === 'zk-pencil')) {
        /* Eingerastet zeichnet auch die Mine: der Radius bleibt fest */
        const { G, P } = zkGeo(it), F = ih.part === 'zk-grip' ? G : P; A.type = 'zk-draw'; A.off = Math.atan2(F[1] - it.y, F[0] - it.x) - it.a; A.last = it.a; A.cum = 0; A.min = 0; A.max = 0; A.a0 = it.a;
        A.col = this.color === '#FFFFFF' && this.doc.bg !== 'tafel' ? INK[0] : this.color; A.w = this.width;
      }
    }
    if (A.type === 'draw' && this.chalk && this.mode === 'pen' && !A.stroke.hl) { A.stroke.k = 1; A.stroke.kg = this.doc.bg === 'tafel' ? 'd' : 'l'; A.el.remove(); A.el = strokeEl(A.stroke); this.L.ink.append(A.el); }
  }
  move(e) {
    const P = this.instPinch;
    if (P && P.ids.includes(e.pointerId)) {
      const p = this.ptrs.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
      const a = this.ptrs.get(P.ids[0]), b = this.ptrs.get(P.ids[1]); if (!a || !b) return;
      const w1 = this.toWorld(a.x, a.y), w2 = this.toWorld(b.x, b.y), ang = Math.atan2(w2[1] - w1[1], w2[0] - w1[0]), m = [(w1[0] + w2[0]) / 2, (w1[1] + w2[1]) / 2];
      let d = ang - P.a0; let deg = ((P.r0 + d) * 180) / Math.PI; const sn = Math.round(deg / 15) * 15; if (Math.abs(deg - sn) < 2) { deg = sn; d = (deg * Math.PI) / 180 - P.r0; }
      const c = Math.cos(d), s = Math.sin(d), vx = P.x0 - P.m0[0], vy = P.y0 - P.m0[1];
      P.inst.x = r1(m[0] + vx * c - vy * s); P.inst.y = r1(m[1] + vx * s + vy * c); P.inst.rot = P.r0 + d; this.renderInst(); return;
    }
    const A = this.action;
    if (A && A.id === e.pointerId && (A.type === 'zk-adj' || A.type === 'zk-draw')) {
      const p = this.ptrs.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
      const [wx, wy] = this.toWorld(e.clientX, e.clientY), it = A.inst;
      if (A.type === 'zk-adj') {
        let r = Math.hypot(wx - it.x, wy - it.y); const sn = Math.round(r / 20) * 20; if (Math.abs(r - sn) < 6) r = sn;
        it.r = Math.max(24, r); it.a = Math.atan2(wy - it.y, wx - it.x); this.renderInst(); return;
      }
      let a = Math.atan2(wy - it.y, wx - it.x) - A.off, da = a - A.last; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      A.last = a; A.cum += da; A.min = Math.min(A.min, A.cum); A.max = Math.max(A.max, A.cum); it.a = a;
      const span = Math.min(2 * Math.PI, A.max - A.min), st = A.max - A.min >= 2 * Math.PI ? 0 : A.min, pts = [], n = Math.max(2, Math.ceil((span * 180) / Math.PI / 2));
      for (let i = 0; i <= n; i++) { const t = A.a0 + st + (span * i) / n; pts.push([r1(it.x + it.r * Math.cos(t)), r1(it.y + it.r * Math.sin(t))]); }
      A.pts = pts;
      this.mq = sv('path', { d: strokePath(pts), fill: 'none', stroke: A.col, 'stroke-width': A.w, 'stroke-linecap': 'round' }); this.renderSel(); this.renderInst(); return;
    }
    this.coreMove(e);
  }
  up(e) {
    if (this.instPinch && this.instPinch.ids.includes(e.pointerId)) { this.ptrs.delete(e.pointerId); this.instPinch = null; return; }
    const A = this.action;
    if (A && A.id === e.pointerId && (A.type === 'zk-adj' || A.type === 'zk-draw')) {
      this.ptrs.delete(e.pointerId); this.action = null; this.mq = null; this.renderSel();
      /* Nach dem Einstellen rastet der Radius ein; das Schloss löst ihn wieder */
      if (A.type === 'zk-adj' && A.inst.r !== A.r0) { A.inst.lock = true; this.renderInst(); }
      if (A.type === 'zk-draw' && A.pts && A.max - A.min > 0.03) { this.addStroke({ pts: A.pts, c: A.col, w: A.w }, true); this.commit(); }
      return;
    }
    if (A && A.id === e.pointerId && A.type === 'erase') { this.mq = null; this.renderSel(); }
    this.coreUp(e);
  }
  cancel(e) {
    if (this.instPinch && this.instPinch.ids.includes(e.pointerId)) { this.ptrs.delete(e.pointerId); this.instPinch = null; return; }
    const A = this.action; if (A && A.id === e.pointerId && (A.type === 'zk-adj' || A.type === 'zk-draw')) { this.ptrs.delete(e.pointerId); this.action = null; this.mq = null; this.renderSel(); return; }
    this.coreCancel(e);
  }
  coreDown(e) {
    if (e.button === 2) return;
    /* Handballen ignorieren, solange der Stift schreibt; der Stift hat Vorrang vor aufliegenden Fingern */
    if (e.pointerType === 'touch' && this.action && this.action.ptype === 'pen') return;
    try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    if (e.pointerType === 'pen') { this.penSeen = true; this.pinch = null; if (this.action && this.action.ptype === 'touch') this.abortAction(); }
    /* Hängengebliebener Strich (das Loslassen kam nicht an): abschließen statt den neuen Strich zu verwerfen */
    if (this.action && this.action.id !== e.pointerId && e.pointerType !== 'touch' && this.action.ptype === e.pointerType) this.finishStale();
    if (this.editing) this.endEdit(true);
    const tc = this.touches();
    if (e.pointerType === 'touch' && tc.length >= 2) {
      this.abortAction();
      const r = this.svg.getBoundingClientRect(), [a, b] = [tc[0][1], tc[1][1]], cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
      this.pinch = { ids: [tc[0][0], tc[1][0]], d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), k: this.view.k, wx: (cx - this.view.tx) / this.view.k, wy: (cy - this.view.ty) / this.view.k };
      return;
    }
    if (this.action) return;
    const [wx, wy] = this.toWorld(e.clientX, e.clientY);
    let mode = this.mode;
    if ((mode === 'pen' || mode === 'marker' || mode === 'eraser') && e.pointerType === 'touch' && this.penSeen && !S.settings.fingerDraw) mode = 'hand';
    if (e.button === 1 || this.space) mode = 'hand';
    const A = { id: e.pointerId, sx: e.clientX, sy: e.clientY, wx, wy, moved: false, ptype: e.pointerType, type: 'none' };
    const realHand = this.mode === 'hand' || e.button === 1 || this.space, ih = realHand ? null : this.instHit(wx, wy), penMode = mode === 'pen' || mode === 'marker';
    if (ih && ih.part === 'close') this.toggleInst(ih.inst.type);
    else if (ih && ih.part === 'rot') { A.type = 'inst-rot'; A.inst = ih.inst; A.a0 = Math.atan2(wy - ih.inst.y, wx - ih.inst.x); A.r0 = ih.inst.rot; }
    else if (ih && !(ih.part === 'edge' && penMode)) { A.type = 'inst-move'; A.inst = ih.inst; A.ix = ih.inst.x; A.iy = ih.inst.y; }
    else if (mode === 'hand') { A.type = 'pan'; A.tx = this.view.tx; A.ty = this.view.ty; }
    else if (penMode) {
      A.type = 'draw'; A.stroke = { pts: [[r1(wx), r1(wy)]], c: this.color, w: mode === 'marker' ? this.width * 6 : this.width }; if (mode === 'marker') A.stroke.hl = 1;
      if (ih) { A.snap = ih.seg; A.stroke.pts = [this.snapPt(A.snap, wx, wy)]; this.mq = sv('path', { d: `M${ih.seg.a}L${ih.seg.b}`, fill: 'none', stroke: '#F4B400', 'stroke-width': 4 / this.view.k, 'stroke-linecap': 'round', opacity: 0.9 }); this.renderSel(); }
      A.el = strokeEl(A.stroke); this.L.ink.append(A.el);
    } else if (mode === 'eraser') { A.type = 'erase'; A.changed = this.eraseAt(wx, wy); }
    else if (mode === 'laser') { A.type = 'laser'; this.laser.add(wx, wy); }
    else if (mode === 'cover') A.type = 'coverdraw';
    else if (mode === 'circle') { A.type = 'circle'; const g = BG_GRID[this.doc.bg] || 0; A.cx = g && Math.abs(wx - Math.round(wx / g) * g) < Math.min(11, g * 0.3) ? Math.round(wx / g) * g : r1(wx); A.cy = g && Math.abs(wy - Math.round(wy / g) * g) < Math.min(11, g * 0.3) ? Math.round(wy / g) * g : r1(wy); A.r = 0; }
    else if (mode === 'node' || mode === 'text') A.type = 'place';
    else if (this.connectFrom) {
      const hit = this.hit(wx, wy), from = this.connectFrom; this.connectFrom = null; this.hint('');
      if (hit && hit.obj && hit.obj.id !== from) { this.addLink(from, hit.obj.id); this.renderAll(); this.commit(); }
    } else {
      const one = this.sel.size === 1 ? this.idx.get([...this.sel][0]) : null;
      if (one && (one.type === 'img' || one.type === 'cover') && Math.hypot(wx - one.x - one.w, wy - one.y - one.h) < 18 / this.view.k) { A.type = 'resize'; A.o = one; A.w0 = one.w; A.h0 = one.h; }
      else {
        const hit = this.hit(wx, wy);
        if (hit && hit.obj) {
          A.was = this.sel.has(hit.obj.id) && this.sel.size === 1;
          if (!this.sel.has(hit.obj.id)) this.setSel(e.shiftKey ? [...this.sel, hit.obj.id] : [hit.obj.id]);
          A.type = 'move'; A.hitId = hit.obj.id;
          const ids = new Set(this.sel); if (this.sel.size === 1) this.descend(hit.obj.id, ids);
          A.items = [...ids].map((id) => this.idx.get(id)).filter(Boolean).map((o) => ({ o, x: o.x, y: o.y }));
        } else if (hit && hit.link) { this.sel.clear(); this.selLink = hit.link.id; this.renderSel(); }
        else if (e.pointerType === 'touch') { A.type = 'pan'; A.tx = this.view.tx; A.ty = this.view.ty; A.empty = true; }
        else { A.type = 'marquee'; A.empty = true; }
      }
    }
    this.action = A;
  }
  coreMove(e) {
    const p = this.ptrs.get(e.pointerId); if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (this.pinch) {
      const a = this.ptrs.get(this.pinch.ids[0]), b = this.ptrs.get(this.pinch.ids[1]); if (!a || !b) return;
      const r = this.svg.getBoundingClientRect(), cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
      const k = clamp((this.pinch.k * Math.hypot(a.x - b.x, a.y - b.y)) / this.pinch.d, 0.15, 6);
      this.view = { k, tx: cx - this.pinch.wx * k, ty: cy - this.pinch.wy * k }; this.applyView(); return;
    }
    const A = this.action; if (!A || A.id !== e.pointerId) return;
    const dxs = e.clientX - A.sx, dys = e.clientY - A.sy;
    if (!A.moved && Math.hypot(dxs, dys) > (A.ptype === 'mouse' ? 3 : 8)) { A.moved = true; if (A.type === 'move') this.ctx.hidden = true; }
    const [wx, wy] = this.toWorld(e.clientX, e.clientY);
    if (A.type === 'pan') { if (A.moved) { this.view.tx = A.tx + dxs; this.view.ty = A.ty + dys; this.applyView(); } }
    else if (A.type === 'draw' && A.snap) { const q = this.snapPt(A.snap, wx, wy); A.stroke.pts = [A.stroke.pts[0], q]; setStrokeD(A.el, strokePath(A.stroke.pts)); }
    else if (A.type === 'inst-move') { A.inst.x = r1(A.ix + wx - A.wx); A.inst.y = r1(A.iy + wy - A.wy); this.renderInst(); }
    else if (A.type === 'inst-rot') { let d = ((A.r0 + Math.atan2(wy - A.inst.y, wx - A.inst.x) - A.a0) * 180) / Math.PI; const sn = Math.round(d / 15) * 15; if (Math.abs(d - sn) < 2) d = sn; A.inst.rot = (d * Math.PI) / 180; this.renderInst(); }
    else if (A.type === 'laser') this.laser.add(wx, wy);
    else if (A.type === 'coverdraw') { if (A.moved) { const k = this.view.k; A.rect = { x: Math.min(A.wx, wx), y: Math.min(A.wy, wy), w: Math.abs(wx - A.wx), h: Math.abs(wy - A.wy) }; this.mq = sv('rect', { x: A.rect.x, y: A.rect.y, width: A.rect.w, height: A.rect.h, rx: 8, fill: 'rgba(14,90,97,.35)', stroke: '#0E5A61', 'stroke-width': 2 / k }); this.renderSel(); } }
    else if (A.type === 'circle') {
      let r = Math.hypot(wx - A.cx, wy - A.cy); const sn = Math.round(r / 20) * 20; if (Math.abs(r - sn) < 6) r = sn; A.r = r; const k = this.view.k, col = this.color;
      this.mq = sv('g', sv('circle', { cx: A.cx, cy: A.cy, r, fill: 'none', stroke: col, 'stroke-width': this.width }), sv('path', { d: `M${A.cx} ${A.cy}L${r1(wx)} ${r1(wy)}`, stroke: col, 'stroke-width': 1.5 / k, 'stroke-dasharray': `${5 / k} ${4 / k}` }), sv('circle', { cx: A.cx, cy: A.cy, r: 3.5 / k, fill: col }),
        sv('text', { x: A.cx, y: A.cy - r - 10 / k, 'text-anchor': 'middle', 'font-family': BFONT, 'font-size': 18 / k, 'font-weight': 700, fill: col }, 'r = ' + String(Math.round((r / 40) * 100) / 100).replace('.', ',')));
      this.renderSel();
    }
    else if (A.type === 'draw') {
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of evs.length ? evs : [e]) { const [x, y] = this.toWorld(ev.clientX, ev.clientY), l = A.stroke.pts[A.stroke.pts.length - 1]; if (Math.hypot(x - l[0], y - l[1]) * this.view.k >= 1.5) A.stroke.pts.push([r1(x), r1(y)]); }
      setStrokeD(A.el, strokePath(A.stroke.pts));
    } else if (A.type === 'erase') { if (this.eraseAt(wx, wy)) A.changed = true; }
    else if (A.type === 'move') { if (A.moved) { for (const it of A.items) { it.o.x = r1(it.x + wx - A.wx); it.o.y = r1(it.y + wy - A.wy); this.place(it.o); } this.renderLinks(); this.renderSel(); } }
    else if (A.type === 'resize') { A.moved = true; const o = A.o; o.w = r1(Math.max(40, A.w0 + (wx - A.wx))); o.h = o.type === 'cover' ? r1(Math.max(30, A.h0 + (wy - A.wy))) : r1((o.w * A.h0) / A.w0); this.mount(o); this.renderLinks(); this.renderSel(); }
    else if (A.type === 'marquee' && A.moved) {
      const x = Math.min(A.wx, wx), y = Math.min(A.wy, wy), k = this.view.k;
      this.mq = sv('rect', { x, y, width: Math.abs(wx - A.wx), height: Math.abs(wy - A.wy), fill: 'rgba(244,180,0,.12)', stroke: '#F4B400', 'stroke-width': 1.5 / k });
      A.rect = { x, y, w: Math.abs(wx - A.wx), h: Math.abs(wy - A.wy) }; this.renderSel();
    }
  }
  coreUp(e) {
    this.ptrs.delete(e.pointerId);
    if (this.pinch) { if (this.touches().length < 2) { this.pinch = null; this.action = null; } return; }
    const A = this.action; if (!A || A.id !== e.pointerId) return;
    this.action = null;
    const now = Date.now();
    if (A.type === 'draw') { A.el.remove(); if (A.snap) { this.mq = null; this.renderSel(); } if (A.snap && A.stroke.pts.length < 2) return; this.addStroke(A.stroke, !!A.snap); this.commit(); }
    else if (A.type === 'laser') this.laser.end();
    else if (A.type === 'inst-move' || A.type === 'inst-rot') { /* Werkzeuge werden nicht im Bild gespeichert */ }
    else if (A.type === 'coverdraw') { this.mq = null; this.setMode('select'); if (A.rect && A.rect.w > 14 && A.rect.h > 14) { const o = { id: uid(), type: 'cover', x: r1(A.rect.x), y: r1(A.rect.y), w: r1(A.rect.w), h: r1(A.rect.h), open: false }; this.addObj(o); this.mount(o); this.setSel([o.id]); this.commit(); } else this.renderSel(); }
    else if (A.type === 'circle') {
      this.mq = null; this.renderSel();
      if (A.r > 6) { const pts = []; for (let i = 0; i <= 72; i++) { const a = (i / 72) * 2 * Math.PI; pts.push([r1(A.cx + A.r * Math.cos(a)), r1(A.cy + A.r * Math.sin(a))]); }
        const o = { id: uid(), type: 'ink', x: 0, y: 0, strokes: [{ pts, c: this.color, w: this.width }, { pts: [[A.cx - 5, A.cy], [A.cx + 5, A.cy]], c: this.color, w: 2 }, { pts: [[A.cx, A.cy - 5], [A.cx, A.cy + 5]], c: this.color, w: 2 }] };
        this.addObj(o); this.mount(o); this.lastInk = null; this.commit(); }
    }
    else if (A.type === 'erase') { if (A.changed) this.commit(); }
    else if (A.type === 'place') { const plain = this.mode === 'text'; this.setMode('select'); this.createAt(A.wx, A.wy, plain); }
    else if (A.type === 'resize') { this.commit(); this.renderSel(); }
    else if (A.type === 'move') {
      if (A.moved) { this.commit(); this.renderSel(); }
      else {
        const o = this.idx.get(A.hitId), dbl = this.lastNodeTap && this.lastNodeTap.id === A.hitId && now - this.lastNodeTap.t < 420;
        this.lastNodeTap = { id: A.hitId, t: now };
        if (o && o.type === 'cover') { o.open = !o.open; this.mount(o); this.commit(); this.renderSel(); }
        else if (o && o.type === 'node' && (A.was || dbl)) this.startEdit(o); else this.renderCtx();
      }
    } else if (A.empty) {
      if (A.type === 'marquee') this.mq = null;
      if (A.type === 'marquee' && A.moved && A.rect) { this.setSel(this.doc.objs.filter((o) => rectsTouch(this.bbox(o), A.rect)).map((o) => o.id)); return; }
      if (A.moved) { this.renderSel(); return; }
      const lt = this.lastEmptyTap;
      if (lt && now - lt.t < 420 && Math.hypot(lt.x - A.sx, lt.y - A.sy) < 30) { this.lastEmptyTap = null; this.createAt(A.wx, A.wy, this.kind !== 'mindmap'); }
      else { this.lastEmptyTap = { t: now, x: A.sx, y: A.sy }; this.setSel([]); }
    }
  }
  coreCancel(e) {
    this.ptrs.delete(e.pointerId); if (this.pinch && this.touches().length < 2) this.pinch = null;
    const A = this.action; if (!A || A.id !== e.pointerId) return;
    /* Bricht das System einen Stiftstrich ab, bleibt das bereits Geschriebene stehen */
    if (A.type === 'draw' && A.ptype === 'pen' && A.stroke.pts.length > 1) this.finishStale(); else this.abortAction();
  }
  finishStale() {
    const A = this.action; if (!A) return;
    this.ptrs.delete(A.id);
    if (A.type === 'draw' && !A.snap && A.stroke && A.stroke.pts.length) { this.action = null; A.el.remove(); this.addStroke(A.stroke, false); this.commit(); return; }
    this.abortAction();
  }
  abortAction() {
    const A = this.action; if (!A) return; this.action = null;
    if (A.type === 'draw') A.el.remove();
    if (A.type === 'laser') this.laser.end();
    if (A.type === 'move') { for (const it of A.items) { it.o.x = it.x; it.o.y = it.y; this.place(it.o); } this.renderLinks(); }
    if (A.type === 'erase' && A.changed) this.commit();
    this.mq = null; this.renderSel();
  }
  addStroke(st, solo) {
    const now = Date.now(); let g = !solo && this.lastInk ? this.idx.get(this.lastInk.id) : null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of st.pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    if (!(g && g.type === 'ink' && !g.lock && now - this.lastInk.t < 4000 && rectsTouch(this.bbox(g), { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, 46))) g = null;
    if (g) { st.pts = st.pts.map((p) => [r1(p[0] - g.x), r1(p[1] - g.y)]); g.strokes.push(st); g._bb = null; this.mount(g); }
    else { g = { id: uid(), type: 'ink', x: 0, y: 0, strokes: [st] }; this.addObj(g); this.mount(g); }
    this.lastInk = solo ? null : { id: g.id, t: now }; this.tip.hidden = true;
  }
  /* Radierer: ganze Striche oder klein/groß (teilt Striche) */
  eraseAt(wx, wy) {
    const k = this.eraseKind || 'obj', R = (k === 'obj' ? 11 : ERASE_R[k]) / this.view.k;
    this.mq = sv('circle', { cx: wx, cy: wy, r: R, fill: 'rgba(127,127,127,.12)', stroke: '#8E8E93', 'stroke-width': 1.5 / this.view.k, 'pointer-events': 'none' }); this.renderSel();
    return k === 'obj' ? this.eraseObjAt(wx, wy) : this.eraseCut(wx, wy, R);
  }
  eraseObjAt(wx, wy) {
    const tol = 11 / this.view.k; let ch = false;
    for (const o of this.doc.objs.slice()) {
      if (o.type !== 'ink' || o.lock || !inRect(this.bbox(o), wx, wy, tol)) continue;
      const keep = o.strokes.filter((s) => strokeDist(s.pts, wx - o.x, wy - o.y) > tol + s.w / 2);
      if (keep.length === o.strokes.length) continue;
      ch = true; o.strokes = keep; o._bb = null;
      if (keep.length) this.mount(o); else this.removeObj(o.id);
    }
    if (ch) this.renderLinks();
    return ch;
  }
  key(e) {
    if (!this.tool.root || !this.tool.root.isConnected || !Shell.isActive(this.tool) || typingTarget(e)) return;
    const one = this.sel.size === 1 ? this.idx.get([...this.sel][0]) : null, mod = e.ctrlKey || e.metaKey;
    if (e.key === ' ') { this.space = true; e.preventDefault(); return; }
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) this.redo(); else this.undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); this.redo(); return; }
    if (mod || e.altKey) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && (this.sel.size || this.selLink)) { e.preventDefault(); this.deleteSel(); return; }
    if (e.key === 'Escape') { this.connectFrom = null; this.hint(''); this.setSel([]); if (this.mode !== 'select') this.setMode('select'); return; }
    if (!one) return;
    if (e.key === 'Tab') { e.preventDefault(); this.addChild(one); }
    else if (e.key === 'Enter') { e.preventDefault(); this.depths(); const p = this.inc.get(one.id); if (p != null && this.idx.get(p)) this.addChild(this.idx.get(p)); else if (one.type === 'node') this.startEdit(one); }
    else if (e.key === 'F2' && one.type === 'node') { e.preventDefault(); this.startEdit(one); }
    else if (e.key.length === 1 && one.type === 'node') { this.startEdit(one); }
  }

  /* ----- Bilder ----- */
  async pickImage() { const f = await pickFiles('image/*', true); if (f.length) this.insertImages(f); }
  async insertImages(files) {
    const r = this.stage.getBoundingClientRect(), v = this.view; let n = 0;
    for (const f of files) {
      try {
        const im = await shrinkImage(f), aid = uid(); this.doc.assets[aid] = im.src;
        const vw = r.width / v.k, vh = r.height / v.k, sc = Math.min(1, (vw * 0.72) / im.w, (vh * 0.72) / im.h), w = im.w * sc, hh = im.h * sc;
        const o = { id: uid(), type: 'img', a: aid, w: r1(w), h: r1(hh), x: r1((r.width / 2 - v.tx) / v.k - w / 2 + n * 30), y: r1((r.height / 2 - v.ty) / v.k - hh / 2 + n * 30) };
        this.addObj(o); this.mount(o); this.setMode('select'); this.setSel([o.id]); n++;
      } catch (e) { toast('Das Bild konnte nicht gelesen werden.'); }
    }
    if (n) { this.renderAll(); this.commit(); }
  }

  /* ----- Export ----- */
  async toCanvas(maxSide = 3200) {
    if (this.editing) this.endEdit(true);
    const bb = this.contentBB(48), sc = Math.min(2.5, maxSide / Math.max(bb.w, bb.h)), W = Math.max(2, Math.round(bb.w * sc)), H = Math.max(2, Math.round(bb.h * sc));
    const out = sv('svg', { width: W, height: H, viewBox: `${r1(bb.x)} ${r1(bb.y)} ${r1(bb.w)} ${r1(bb.h)}` });
    out.append(this.defs.cloneNode(true), sv('rect', { x: bb.x, y: bb.y, width: bb.w, height: bb.h, fill: this.bgRect.getAttribute('fill') }));
    if (isKoord(this.doc.bg)) out.append(this.axes.cloneNode(true));
    for (const k of ['img', 'edges', 'nodes', 'ink', 'cover']) out.append(this.L[k].cloneNode(true));
    const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(out)));
    const c = h('canvas', { width: W, height: H }), x = c.getContext('2d');
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
    if (this.doc.objs.some((o) => o.type === 'img')) { await new Promise((r) => setTimeout(r, 160)); x.drawImage(img, 0, 0, W, H); }
    return c;
  }
}
async function exportDoc(board, kind) {
  try {
    const c = await board.toCanvas(3200), name = safeName(board.docTitle());
    if (kind === 'png') await saveBlob(await canvasBlob(c, 'image/png'), name + '.png');
    else await saveBlob(jpegToPdf(dataURLBytes(c.toDataURL('image/jpeg', 0.92)), c.width, c.height), name + '.pdf');
  } catch (e) { console.error(e); toast('Der Export hat nicht geklappt.'); }
}
function openDoc(doc) {
  const id = doc.kind === 'mindmap' ? 'mindmap' : 'tafel';
  Shell.show(id); const b = toolById[id].board; if (b) { b.userLoaded = true; b.setDoc(doc, true); }
}
registerTool({ id: 'mindmap', name: 'Mindmap', icon: 'mindmap', group: 'tafel', create(root) { this.board = new Board(this, root, 'mindmap'); }, onShow() { if (this.board) this.board.onShow(); }, onHide() { if (this.board) { if (this.board.editing) this.board.endEdit(true); this.board.saveNow(); } } });
registerTool({ id: 'tafel', name: 'Whiteboard', short: 'Tafel', icon: 'tafel', group: 'tafel', create(root) { this.board = new Board(this, root, 'tafel'); }, onShow() { if (this.board) this.board.onShow(); }, onHide() { if (this.board) { if (this.board.editing) this.board.endEdit(true); this.board.saveNow(); } } });

/* ---------- Tafel-Erweiterungen: Laserpointer, Lineal, Geodreieck, Zirkel, Funktionen, Vorlagen ---------- */
class Laser {
  constructor(layer, scale) {
    this.g = layer; this.scale = scale; this.pts = []; this.down = false; this.raf = 0; this.last = null;
    this.path = sv('path', { fill: 'none', stroke: '#FF2D2D', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8, 'pointer-events': 'none' });
    this.dot = sv('circle', { fill: '#FF2D2D', stroke: '#FFFFFF', 'pointer-events': 'none' });
  }
  add(x, y) { this.pts.push([x, y, performance.now()]); this.last = [x, y]; this.down = true; if (!this.raf) { this.g.append(this.path, this.dot); this.loop(); } }
  end() { this.down = false; }
  loop() {
    const now = performance.now(), k = this.scale(); this.pts = this.pts.filter((p) => now - p[2] < 650);
    if (!this.pts.length && !this.down) { this.path.remove(); this.dot.remove(); this.raf = 0; return; }
    this.path.setAttribute('d', this.pts.length ? strokePath(this.pts.map((p) => [r1(p[0]), r1(p[1])])) : 'M0 0');
    this.path.setAttribute('stroke-width', 5 * k);
    if (this.last) setAttrs(this.dot, { cx: this.last[0], cy: this.last[1], r: 8 * k, 'stroke-width': 2 * k }, true);
    this.dot.setAttribute('display', this.down ? 'inline' : 'none');
    this.raf = requestAnimationFrame(() => this.loop());
  }
}
function buildInst(type) {
  const closeBtn = (x, y) => [sv('circle', { cx: x, cy: y, r: 16, fill: '#D8433B', stroke: '#FFFFFF', 'stroke-width': 2 }), sv('path', { d: `M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12`, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 3, 'stroke-linecap': 'round' })];
  const g = sv('g', { 'font-family': BFONT, fill: '#12292B' }), ink = '#12292B', handle = (x, y) => [sv('circle', { cx: x, cy: y, r: 18, fill: '#F4B400', stroke: ink, 'stroke-width': 2 }), sv('path', { d: `M${x - 8} ${y + 2}a8 8 0 1 1 3 5.5M${x - 9} ${y + 9}l3.5-1.800-.500 4`, fill: 'none', stroke: ink, 'stroke-width': 2, 'stroke-linecap': 'round' })];
  if (type === 'lineal') {
    g.append(sv('rect', { x: -12, y: 0, width: 664, height: 76, rx: 6, fill: 'rgba(244,180,0,.3)', stroke: '#9A7400', 'stroke-width': 1.5 }));
    let d = ''; for (let i = 0; i <= 160; i++) d += `M${i * 4} 0v${i % 10 === 0 ? 18 : i % 5 === 0 ? 12 : 7}`;
    g.append(sv('path', { d, stroke: ink, 'stroke-width': 1, fill: 'none' }));
    for (let c = 0; c <= 16; c++) g.append(sv('text', { x: c * 40, y: 34, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600, stroke: 'none' }, String(c)));
    g.append(...handle(684, 38), ...closeBtn(-38, 38), sv('text', { class: 'inst-ang', x: 320, y: 62, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 }, '0°'));
  } else {
    g.append(sv('path', { d: 'M-320 0H320L0-320z', fill: 'rgba(244,180,0,.24)', stroke: '#9A7400', 'stroke-width': 1.5 }));
    let d = ''; for (let i = -70; i <= 70; i++) d += `M${i * 4} 0v-${i % 10 === 0 ? 18 : i % 5 === 0 ? 12 : 7}`;
    let fein = ''; for (let a = 0; a <= 180; a++) { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), r2 = 210 - (a % 10 === 0 ? 17 : a % 5 === 0 ? 13 : 7), z = `M${r1(210 * c)} ${r1(-210 * s)}L${r1(r2 * c)} ${r1(-r2 * s)}`; if (a % 5) fein += z; else d += z; }
    g.append(sv('path', { d, stroke: ink, 'stroke-width': 1, fill: 'none' }), sv('path', { d: fein, stroke: ink, 'stroke-width': 0.6, fill: 'none' }), sv('path', { d: 'M0 0V-296', stroke: ink, 'stroke-width': 1, 'stroke-dasharray': '5 5', fill: 'none' }), sv('circle', { cx: 0, cy: 0, r: 4, fill: '#D8433B' }));
    for (let c = -7; c <= 7; c++) g.append(sv('text', { x: c * 40, y: -24, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600 }, String(Math.abs(c))));
    for (let a = 20; a <= 160; a += 10) g.append(sv('text', { x: r1(180 * Math.cos((a * Math.PI) / 180)), y: r1(-180 * Math.sin((a * Math.PI) / 180) + 4), 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600 }, String(a)));
    g.append(...handle(0, -354), ...closeBtn(-352, -30), sv('text', { class: 'inst-ang', x: 0, y: -252, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 }, '0°'));
  }
  return g;
}
Object.assign(Board.prototype, {
  toggleInst(type) {
    const i = this.insts.findIndex((x) => x.type === type);
    if (i >= 0) this.insts.splice(i, 1);
    else {
      const r = this.stage.getBoundingClientRect(), v = this.view, cx = (r.width / 2 - v.tx) / v.k, cy = (r.height / 2 - v.ty) / v.k;
      this.insts.push(type === 'zirkel' ? { type, x: r1(cx - 80), y: r1(cy + 90), r: 160, a: 0 } : type === 'lineal' ? { type, x: r1(cx - 320), y: r1(cy), rot: 0 } : { type, x: r1(cx), y: r1(cy + 130), rot: 0 });
    }
    this.renderInst(); this.syncMath();
  },
  syncMath() { if (this.mathBtn) this.mathBtn.classList.toggle('on', this.mode === 'circle' || this.insts.length > 0); },
  renderInst() {
    this.L.tools.replaceChildren();
    for (const it of this.insts) {
      if (it.type === 'zirkel') { this.L.tools.append(this.renderZirkel(it)); continue; }
      if (!it._el) it._el = buildInst(it.type);
      const deg = (it.rot * 180) / Math.PI; it._el.setAttribute('transform', `translate(${it.x} ${it.y}) rotate(${r1(deg)})`);
      const t = it._el.querySelector('.inst-ang'); if (t) t.textContent = String(Math.round(((((-deg % 360) + 360) % 360) * 10)) / 10).replace('.', ',') + '°';
      this.L.tools.append(it._el);
    }
  },
  instHit(wx, wy) {
    /* Fangzone: außen großzügig, innen schmal, damit sich das Werkzeug in der Mitte weiter anfassen und verschieben lässt */
    const k = this.view.k, out = 38 / k, inn = 22 / k, hr = 24 / Math.min(1, k);
    for (let i = this.insts.length - 1; i >= 0; i--) {
      if (this.insts[i].type === 'zirkel') { const z = this.zkHit(this.insts[i], wx, wy); if (z) return z; continue; }
      const it = this.insts[i], c = Math.cos(it.rot), s = Math.sin(it.rot), dx = wx - it.x, dy = wy - it.y, lx = dx * c + dy * s, ly = -dx * s + dy * c;
      const W = (x, y) => [it.x + x * c - y * s, it.y + x * s + y * c], seg = (x1, y1, x2, y2) => ({ a: W(x1, y1), b: W(x2, y2) });
      const lin = it.type === 'lineal', inside = lin ? lx >= -12 && lx <= 652 && ly > 0 && ly < 76 : ly < 0 && ly > -320 && Math.abs(lx) < 320 + ly;
      if (Math.hypot(lx - (lin ? 684 : 0), ly - (lin ? 38 : -354)) < hr) return { inst: it, part: 'rot' };
      if (Math.hypot(lx - (lin ? -38 : -352), ly - (lin ? 38 : -30)) < hr * 0.8) return { inst: it, part: 'close' };
      const edges = lin ? [[-12, 0, 652, 0], [-12, 76, 652, 76]] : [[-320, 0, 320, 0], [-320, 0, 0, -320], [320, 0, 0, -320]];
      let best = null;
      for (const e of edges) { const d = distSeg(lx, ly, e[0], e[1], e[2], e[3]); if (d <= (inside ? inn : out) && (!best || d < best.d)) best = { d, e }; }
      if (best) return { inst: it, part: 'edge', seg: seg(...best.e) };
      if (inside) return { inst: it, part: 'body' };
    }
    return null;
  },
  snapPt(seg, wx, wy) { const [ax, ay] = seg.a, [bx, by] = seg.b, dx = bx - ax, dy = by - ay, t = clamp(((wx - ax) * dx + (wy - ay) * dy) / (dx * dx + dy * dy), 0, 1); return [r1(ax + t * dx), r1(ay + t * dy)]; },
  /* Mathe-Werkzeuge: Zirkel zum Anfassen, Kreis aufziehen bleibt als schnelle Variante */
  async mathMenu() {
    const has = (t) => this.insts.some((x) => x.type === t);
    const B = (ic, label, val) => h('button', { type: 'button', class: 'menu-btn', onclick: (e) => e.currentTarget.closest('.modal')._close(val) }, icon(ic, 30), h('b', label));
    const r = await Dialog.open({ title: 'Mathe-Werkzeuge', wide: true, body: h('div', { class: 'menu-grid' },
      B('ruler', has('lineal') ? 'Lineal weglegen' : 'Lineal', 'lineal'), B('tri', has('geo') ? 'Geodreieck weglegen' : 'Geodreieck', 'geo'),
      B('compass', has('zirkel') ? 'Zirkel weglegen' : 'Zirkel', 'zirkel'), B('circleDraw', 'Kreis aufziehen', 'circle'), B('fx', 'Funktion zeichnen', 'fx'), MATHE.list.map((t) => B(t.icon, t.name, 'mt:' + t.id))), buttons: [{ label: 'Schließen', value: null }] });
    if (r === 'lineal' || r === 'geo' || r === 'zirkel') { this.toggleInst(r); if (this.mode === 'select' && has(r) && r !== 'zirkel') this.setMode('pen'); }
    else if (r === 'circle') { this.setMode('circle'); this.syncMath(); }
    else if (r === 'fx') this.plotDialog();
    else if (r && r.startsWith('mt:')) { Shell.show('mathe'); MATHE.open(r.slice(3)); }
  },
  async plotDialog() {
    const v = await Dialog.prompt('Funktion zeichnen', this.lastFn || '0,5x^2 - 3', { hint: 'f(x) = … Erlaubt sind + − · : ^, Klammern, Komma sowie sin, cos, tan, wurzel und pi. Ein Kästchen entspricht einer Einheit.', ok: 'Zeichnen', placeholder: 'z. B. 2x + 1' });
    if (v == null || !v.trim()) return;
    const f = parseFn(v); if (!f) return toast('Den Term konnte ich nicht lesen. Beispiel: 0,5x^2 - 3');
    this.lastFn = v.trim();
    const strokes = []; let cur = [], py = null;
    const flush = () => { if (cur.length > 1) strokes.push({ pts: cur, c: this.color, w: Math.max(3, this.width) }); cur = []; };
    for (let i = -520; i <= 520; i++) { const x = i / 20, y = f(x); if (!isFinite(y) || Math.abs(y) > 21 || (py != null && Math.abs(y - py) > 12)) { flush(); py = null; continue; } cur.push([r1(x * 40), r1(-y * 40)]); py = y; }
    flush();
    if (!strokes.length) return toast('Zwischen −20 und 20 hat diese Funktion keinen sichtbaren Punkt.');
    if (!isKoord(this.doc.bg)) { this.doc.bg = 'koord'; this.bgSel.value = 'koord'; if (this.color === '#FFFFFF') this.setColor(INK[0]); strokes.forEach((s) => { if (s.c === '#FFFFFF') s.c = INK[0]; }); }
    const o = { id: uid(), type: 'ink', x: 0, y: 0, strokes }, vis = strokes.flatMap((s) => s.pts).filter((p) => Math.abs(p[0]) < 300 && Math.abs(p[1]) < 240), lp = vis.length ? vis[Math.floor(vis.length * 0.8)] : strokes[0].pts[0];
    const lab = { id: uid(), type: 'node', style: 'plain', size: 22, x: r1(lp[0] + 90), y: r1(lp[1] - 26), text: 'f(x) = ' + this.lastFn.replace(/^\s*(f\(x\)|y)\s*=\s*/i, ''), color: strokes[0].c };
    this.addObj(o); this.addObj(lab); this.doc.links.push({ id: uid(), a: o.id, b: lab.id, hid: 1 }); this.lastInk = null;
    this.setMode('select'); this.renderAll(); this.commit();
    const r = this.stage.getBoundingClientRect(); this.view = { k: this.view.k > 1.4 || this.view.k < 0.5 ? 1 : this.view.k, tx: r.width / 2, ty: r.height / 2 }; this.applyView();
  },
  async templateDialog() {
    const r = await Dialog.open({ title: 'Vorlage einfügen', wide: true, body: h('div', { class: 'doc-grid' }, Object.entries(TEMPLATES).map(([k, t]) => {
      const sh = t.make(), p = sv('svg', { viewBox: '-6 -6 182 112', class: 'tpl-prev' });
      sh.lines.forEach(([x1, y1, x2, y2]) => p.append(sv('path', { d: `M${x1 * 170} ${y1 * 100}L${x2 * 170} ${y2 * 100}`, stroke: '#12292B', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' })));
      (sh.circles || []).forEach(([cx, cy, rr]) => p.append(sv('circle', { cx: cx * 170, cy: cy * 100, r: rr * 100, stroke: '#12292B', 'stroke-width': 1.6, fill: 'none' })));
      (sh.texts || []).forEach(([x, y, tx]) => p.append(sv('text', { x: x * 170, y: y * 100 + 3, 'text-anchor': 'middle', 'font-size': 8, 'font-weight': 700, fill: '#0E5A61', 'font-family': BFONT }, tx)));
      return h('button', { type: 'button', class: 'doc-card', onclick: (e) => e.currentTarget.closest('.modal')._close(k) }, p, h('b', t.name));
    })), buttons: [{ label: 'Abbrechen', value: null }] });
    if (r) this.insertTemplate(r);
  },
  insertTemplate(kind) {
    const sh = TEMPLATES[kind].make(), r = this.stage.getBoundingClientRect(), v = this.view, vw = r.width / v.k, vh = r.height / v.k, cx = (r.width / 2 - v.tx) / v.k, cy = (r.height / 2 - v.ty) / v.k;
    const W = Math.min(vw * 0.86, vh * 0.84 * 1.7), H = W / 1.7, x0 = cx - W / 2, y0 = cy - H / 2, col = this.doc.bg === 'tafel' ? '#FFFFFF' : '#12292B';
    const strokes = sh.lines.map(([x1, y1, x2, y2]) => ({ pts: [[r1(x0 + x1 * W), r1(y0 + y1 * H)], [r1(x0 + x2 * W), r1(y0 + y2 * H)]], c: col, w: 2.5 }));
    (sh.circles || []).forEach(([ccx, ccy, rr]) => { const pts = []; for (let i = 0; i <= 72; i++) { const a = (i / 72) * 2 * Math.PI; pts.push([r1(x0 + ccx * W + rr * H * Math.cos(a)), r1(y0 + ccy * H + rr * H * Math.sin(a))]); } strokes.push({ pts, c: col, w: 2.5 }); });
    const ink = { id: uid(), type: 'ink', x: 0, y: 0, lock: 1, strokes }; this.addObj(ink);
    (sh.texts || []).forEach(([x, y, t, big]) => { const n = { id: uid(), type: 'node', style: 'plain', x: r1(x0 + x * W), y: r1(y0 + y * H), text: t, size: Math.round(Math.max(14, W / (big ? 26 : 40))), color: null }; this.addObj(n); this.doc.links.push({ id: uid(), a: ink.id, b: n.id, hid: 1 }); });
    this.lastInk = null; this.setMode('pen'); this.renderAll(); this.commit();
    toast('Vorlage eingefügt. Zum Verschieben das Auswahl-Werkzeug nehmen und eine Linie anfassen.');
  },
});
const boxLines = [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]];
const tabT = (n) => ({ lines: [...boxLines, [0, 0.16, 1, 0.16], ...Array.from({ length: n - 1 }, (_, i) => [(i + 1) / n, 0, (i + 1) / n, 1])] });
const TEMPLATES = {
  tab2: { name: 'Tabelle, 2 Spalten', make: () => tabT(2) },
  tab3: { name: 'Tabelle, 3 Spalten', make: () => tabT(3) },
  tab4: { name: 'Tabelle, 4 Spalten', make: () => tabT(4) },
  pro: { name: 'Pro und Kontra', make: () => Object.assign(tabT(2), { texts: [[0.25, 0.08, 'Pro', 1], [0.75, 0.08, 'Kontra', 1]] }) },
  zeit: { name: 'Zeitstrahl', make: () => ({ lines: [[0, 0.5, 1, 0.5], [1, 0.5, 0.97, 0.45], [1, 0.5, 0.97, 0.55], ...Array.from({ length: 8 }, (_, i) => [0.07 + i * 0.12, 0.43, 0.07 + i * 0.12, 0.57])] }) },
  zahl: { name: 'Zahlenstrahl', make: () => ({ lines: [[0, 0.5, 1, 0.5], [1, 0.5, 0.97, 0.45], [1, 0.5, 0.97, 0.55], [0, 0.5, 0.03, 0.45], [0, 0.5, 0.03, 0.55], ...Array.from({ length: 11 }, (_, i) => [0.08 + i * 0.084, 0.44, 0.08 + i * 0.084, 0.56])], texts: Array.from({ length: 11 }, (_, i) => [0.08 + i * 0.084, 0.66, String(i - 5).replace('-', '−')]) }) },
  venn: { name: 'Venn-Diagramm', make: () => ({ lines: [], circles: [[0.36, 0.5, 0.48], [0.64, 0.5, 0.48]] }) },
  placemat: { name: 'Placemat', make: () => ({ lines: [...boxLines, [0.3, 0.3, 0.7, 0.3], [0.7, 0.3, 0.7, 0.7], [0.7, 0.7, 0.3, 0.7], [0.3, 0.7, 0.3, 0.3], [0, 0, 0.3, 0.3], [1, 0, 0.7, 0.3], [1, 1, 0.7, 0.7], [0, 1, 0.3, 0.7]], texts: [[0.5, 0.5, 'Gemeinsames Ergebnis']] }) },
};
/* Funktionsterm lesen, ohne eval: 2x^2 - 3, 0,5x + 1, sin(x), wurzel(x) */
function parseFn(src) {
  const s = src.toLowerCase().replace(/\s+/g, '').replace(/^(f\(x\)|y)=/, '').replace(/,/g, '.').replace(/[·×]/g, '*').replace(/[:÷]/g, '/').replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, 'sqrt').replace(/wurzel/g, 'sqrt');
  const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10 }; let i = 0;
  const peek = () => s[i], atomStart = () => i < s.length && /[0-9.x(a-z]/.test(s[i]);
  function expr() { let a = term(); while (peek() === '+' || peek() === '-') { const op = s[i++], b = term(), l = a; a = op === '+' ? (x) => l(x) + b(x) : (x) => l(x) - b(x); } return a; }
  function term() { let a = unary(); for (;;) { if (peek() === '*' || peek() === '/') { const op = s[i++], b = unary(), l = a; a = op === '*' ? (x) => l(x) * b(x) : (x) => l(x) / b(x); } else if (atomStart()) { const b = power(), l = a; a = (x) => l(x) * b(x); } else break; } return a; }
  function unary() { if (peek() === '-') { i++; const a = unary(); return (x) => -a(x); } if (peek() === '+') { i++; return unary(); } return power(); }
  function power() { const a = atom(); if (peek() === '^') { i++; const b = unary(); return (x) => Math.pow(a(x), b(x)); } return a; }
  function atom() {
    if (peek() === '(') { i++; const a = expr(); if (s[i++] !== ')') throw new Error('Klammer'); return a; }
    const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (m) { i += m[0].length; const v = parseFloat(m[0]); return () => v; }
    const n = /^[a-z]+/.exec(s.slice(i)); if (!n) throw new Error('Zeichen');
    for (const f in FN) if (n[0].startsWith(f)) { i += f.length; const a = power(); return (x) => FN[f](a(x)); }
    if (n[0].startsWith('pi')) { i += 2; return () => Math.PI; }
    if (n[0][0] === 'x') { i++; return (x) => x; }
    if (n[0][0] === 'e') { i++; return () => Math.E; }
    throw new Error('Name');
  }
  try { const f = expr(); return i === s.length ? f : null; } catch (e) { return null; }
}

/* Kreide, Radierer klein/groß, Tafel leeren, Zirkel */
ICONS.chalk = '<rect x="5" y="8.5" width="13" height="5.5" rx="1.5" transform="rotate(-35 11.5 11.25)"/><path d="M8.6 15.6l-2-2.9" opacity=".55"/><path d="M14.5 19.5h.01M17.5 18h.01M12 21h.01M19.5 15.5h.01" stroke-width="2.6"/>';
ICONS.compass2 = '<circle cx="12" cy="4.5" r="1.6"/><path d="M11.4 6 7 20M12.6 6 17 20"/>';
ICONS.circleDraw = '<circle cx="12" cy="12" r="8"/><path d="M12 12h8"/><circle cx="12" cy="12" r="1.2"/>';
function chalkPattern(id, col) {
  const p = sv('pattern', { id, width: 26, height: 26, patternUnits: 'userSpaceOnUse' });
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 80; i++) p.append(sv('circle', { cx: (rnd() * 26).toFixed(1), cy: (rnd() * 26).toFixed(1), r: (0.35 + rnd() * 1.1).toFixed(2), fill: col, opacity: (0.45 + rnd() * 0.5).toFixed(2) }));
  return p;
}
const ERASE_R = { s: 7, l: 26 };
Object.assign(Board.prototype, {
  clearAll() {
    if (this.editing) this.endEdit(false);
    const fresh = this.blankDoc();
    if (!this.doc.objs.length || (this.kind === 'mindmap' && this.doc.objs.length <= 1)) return;
    this.doc.objs = fresh.objs; this.doc.links = []; this.sel.clear(); this.selLink = null; this.lastInk = null; this.insts = []; this.renderInst(); this.syncMath();
    this.reindex(); this.renderAll(); this.commit();
    toastUndo(this.kind === 'mindmap' ? 'Mindmap geleert.' : 'Tafel geleert.', () => this.undo());
  },
  setChalk(on, picked) {
    this.chalk = !!on; Store.set('bd.chalk.' + this.kind, this.chalk); if (picked) Store.set('bd.chalkPick.' + this.kind, true);
    this.chalkBtn.classList.toggle('on', this.chalk); this.chalkBtn.setAttribute('aria-pressed', String(this.chalk));
    this.penBtn.classList.toggle('on', !this.chalk); this.penBtn.setAttribute('aria-pressed', String(!this.chalk));
    if (this.chalk && this.mode !== 'pen') this.setMode('pen');
  },
  setEraseKind(k) {
    this.eraseKind = k; Store.set('bd.erase', k);
    const eb = this.modeBtns.eraser; eb.dataset.ek = k; eb.title = 'Radierer: ' + { obj: 'ganze Striche', s: 'klein', l: 'groß' }[k]; eb.setAttribute('aria-label', eb.title);
  },
  bgMenu() {
    kmMenu(this.bgBtn, BGS.map(([v, l]) => ({ label: l, check: (this.doc.bg || 'blank') === v, fn: () => { this.bgSel.value = v; this.bgSel.dispatchEvent(new Event('change')); } })));
  },
  moreMenu() {
    const mind = this.kind === 'mindmap';
    kmMenu(this.moreBtn, [
      { icon: 'plus', label: mind ? 'Neue Mindmap' : 'Neues Tafelbild', fn: () => this.fresh() },
      { icon: 'folder', label: 'Öffnen', fn: () => this.openDialog() },
      { icon: 'share', label: 'Exportieren', fn: () => this.exportDialog() }]);
  },
  eraserMenu() {
    kmMenu(this.modeBtns.eraser, [['obj', 'Ganze Striche'], ['s', 'Klein'], ['l', 'Groß']].map(([k, l]) => ({ label: l, check: this.eraseKind === k, fn: () => this.setEraseKind(k) })));
  },
  /* Radierer klein/groß: Striche werden an der Stelle geteilt */
  eraseCut(wx, wy, R) {
    let ch = false;
    for (const o of this.doc.objs.slice()) {
      if (o.type !== 'ink' || o.lock || !inRect(this.bbox(o), wx, wy, R + 12)) continue;
      const lx = wx - o.x, ly = wy - o.y, out = []; let hit = false;
      for (const s of o.strokes) {
        const lim = R + s.w / 2; if (strokeDist(s.pts, lx, ly) > lim) { out.push(s); continue; }
        hit = true;
        const step = Math.max(1, lim / 3), dense = [s.pts[0]];
        for (let i = 1; i < s.pts.length; i++) { const a = s.pts[i - 1], b = s.pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); for (let j = 1; j <= n; j++) dense.push([r1(a[0] + ((b[0] - a[0]) * j) / n), r1(a[1] + ((b[1] - a[1]) * j) / n)]); }
        let run = [];
        const flush = () => { if (run.length >= 2) out.push(Object.assign({}, s, { pts: run })); run = []; };
        for (const p of dense) { if (Math.hypot(p[0] - lx, p[1] - ly) <= lim) flush(); else run.push(p); }
        flush();
      }
      if (!hit) continue;
      ch = true; o.strokes = out; o._bb = null;
      if (out.length) this.mount(o); else this.removeObj(o.id);
    }
    if (ch) { this.renderLinks(); this.lastInk = null; }
    return ch;
  },
  /* Alles zeigen mit sanftem Übergang */
  animateView(to) {
    const from = Object.assign({}, this.view); cancelAnimationFrame(this.vAnim);
    if (reduceMotion()) { this.view = to; this.applyView(); return; }
    const t0 = performance.now(), D = 320;
    const step = (now) => { const t = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - t, 3);
      this.view = { k: from.k + (to.k - from.k) * e, tx: from.tx + (to.tx - from.tx) * e, ty: from.ty + (to.ty - from.ty) * e }; this.applyView();
      if (t < 1) this.vAnim = requestAnimationFrame(step); };
    this.vAnim = requestAnimationFrame(step);
  },
});

const ZK_STEEL = '#8C969E', ZK_DARK = '#3A4247';
function zkGeo(it) {
  const N = [it.x, it.y], P = [it.x + it.r * Math.cos(it.a), it.y + it.r * Math.sin(it.a)], M = [(N[0] + P[0]) / 2, (N[1] + P[1]) / 2];
  /* Kopf zeigt immer nach oben (der Zirkel steht auf der Tafel), leicht zur Seite geneigt */
  const L = Math.max(200, it.r * 0.62), hh = Math.sqrt(Math.max(400, L * L - (it.r / 2) * (it.r / 2))), n0 = [0.35 * Math.sin(it.a), -1 - 0.35 * Math.cos(it.a)], nl = Math.hypot(n0[0], n0[1]), n = [n0[0] / nl, n0[1] / nl];
  const H = [M[0] + n[0] * hh, M[1] + n[1] * hh], G = [H[0] + n[0] * 46, H[1] + n[1] * 46];
  return { N, P, H, G, n };
}
Object.assign(Board.prototype, {
  renderZirkel(it) {
    const { N, P, H, G } = zkGeo(it), k = this.view.k, col = this.color === '#FFFFFF' && this.doc.bg !== 'tafel' ? INK[0] : this.color;
    const leg = (a, b, w) => sv('path', { d: `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`, stroke: ZK_STEEL, 'stroke-width': w, 'stroke-linecap': 'round' });
    const tipBack = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const nt = tipBack(N, H, 34 / Math.hypot(H[0] - N[0], H[1] - N[1])), pt = tipBack(P, H, 40 / Math.hypot(H[0] - P[0], H[1] - P[1]));
    const g = sv('g', { class: 'zk' },
      sv('path', { d: `M${r1(N[0])} ${r1(N[1])}L${r1(P[0])} ${r1(P[1])}`, stroke: col, 'stroke-width': 1.2 / k, 'stroke-dasharray': `${5 / k} ${5 / k}`, opacity: 0.5 }),
      leg(H, nt, 12), leg(H, pt, 12),
      sv('path', { d: `M${r1(nt[0])} ${r1(nt[1])}L${r1(N[0])} ${r1(N[1])}`, stroke: ZK_DARK, 'stroke-width': 3, 'stroke-linecap': 'round' }),
      sv('path', { d: `M${r1(pt[0])} ${r1(pt[1])}L${r1(P[0])} ${r1(P[1])}`, stroke: col, 'stroke-width': 7, 'stroke-linecap': 'round' }),
      sv('circle', { cx: r1(H[0]), cy: r1(H[1]), r: 15, fill: '#C8CED3', stroke: ZK_DARK, 'stroke-width': 2 }),
      sv('path', { d: `M${r1(H[0])} ${r1(H[1])}L${r1(G[0])} ${r1(G[1])}`, stroke: ZK_DARK, 'stroke-width': 9, 'stroke-linecap': 'round' }),
      sv('circle', { cx: r1(G[0]), cy: r1(G[1]), r: 18, fill: '#F4B400', stroke: '#12292B', 'stroke-width': 2 }),
      sv('path', { d: `M${r1(G[0] - 8)} ${r1(G[1] + 2)}a8 8 0 1 1 3 5.5`, fill: 'none', stroke: '#12292B', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      sv('circle', { cx: r1(N[0]), cy: r1(N[1]), r: 4 / k, fill: '#D8433B' }),
      sv('text', { x: r1(H[0] - (N[0] + P[0] - 2 * H[0] > 1 ? -1 : 1) * 26), y: r1(H[1] - 14), 'text-anchor': N[0] + P[0] - 2 * H[0] > 1 ? 'start' : 'end', 'font-family': BFONT, 'font-size': 15, 'font-weight': 700, fill: this.doc.bg === 'tafel' ? '#FFFFFF' : '#12292B' }, 'r = ' + String(Math.round((it.r / 40) * 10) / 10).replace('.', ',')));
    const lean = N[0] + P[0] - 2 * H[0], side = lean > 1 ? -1 : 1, cx = H[0] + side * 44, cy = H[1] + 12;
    g.append(sv('circle', { cx: r1(cx), cy: r1(cy), r: 14, fill: '#D8433B', stroke: '#FFFFFF', 'stroke-width': 2 }), sv('path', { d: `M${r1(cx - 5)} ${r1(cy - 5)}l10 10M${r1(cx + 5)} ${r1(cy - 5)}l-10 10`, stroke: '#FFFFFF', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
    it._close = [cx, cy];
    /* Schloss: Radius fest oder frei */
    const lx = cx + side * 36, ly = cy, ic = icon(it.lock ? 'lock' : 'unlock', 18); setAttrs(ic, { x: r1(lx - 9), y: r1(ly - 9), width: 18, height: 18 }, true); ic.style.color = it.lock ? '#FFFFFF' : '#12292B';
    g.append(sv('circle', { cx: r1(lx), cy: r1(ly), r: 16, fill: it.lock ? '#0E5A61' : '#FFFFFF', stroke: it.lock ? '#FFFFFF' : '#12292B', 'stroke-width': 2 }), ic); it._lock = [lx, ly];
    return g;
  },
  zkHit(it, wx, wy) {
    const { N, P, H, G } = zkGeo(it), k = this.view.k, R = 30 / Math.min(1, k), d = (q) => Math.hypot(wx - q[0], wy - q[1]);
    if (it._close && d(it._close) < 18 / Math.min(1, k)) return { inst: it, part: 'close' };
    if (it._lock && d(it._lock) < 20 / Math.min(1, k)) return { inst: it, part: 'zk-lock' };
    if (d(G) < R) return { inst: it, part: 'zk-grip' };
    if (d(P) < R) return { inst: it, part: 'zk-pencil' };
    if (d(N) < R || d(H) < R) return { inst: it, part: 'body' };
    if (distSeg(wx, wy, H[0], H[1], N[0], N[1]) < 14 / k || distSeg(wx, wy, H[0], H[1], P[0], P[1]) < 14 / k) return { inst: it, part: 'body' };
    return null;
  },
});
