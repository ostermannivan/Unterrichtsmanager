/* ===== Wochenansicht mit Unterrichtsplanung, Papierkorb, Countdown ===== */
Object.assign(ICONS, {
  clip: '<path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L15 6.9"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  photo: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 16l-5-5-8 8.5"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 9h8M8 12h8M8 15h5"/>',
  sheet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
  karo: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  hourglass: '<path d="M6.5 3h11M6.5 21h11M7.5 3c0 4.5 4.5 6 4.5 9s-4.5 4.5-4.5 9M16.5 3c0 4.5-4.5 6-4.5 9s4.5 4.5 4.5 9"/>',
  restore: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
  week: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 3v3M16 3v3M7.5 13.5h3M13.5 13.5h3M7.5 17h3"/>',
  stopsq: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
  wave: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>',
});
MP_TOOLS.heute = 'Wochenansicht';
MP_TOOLS.stdplan = 'Stundenplan bearbeiten';
MP_TOOLS.papierkorb = 'Papierkorb';
['lp', 'trash', 'cd'].forEach((k) => { if (!BACKUP_KEYS.includes(k)) BACKUP_KEYS.push(k); });

/* ---------- Kalender: Ferien Niedersachsen und Feiertage ---------- */
/* Quelle: Kultusministerium Niedersachsen, Ferienordnung (abgeglichen über kalenderpedia.de, Dezember 2026) */
const FERIEN_NI = [
  ['Herbstferien', '2026-10-12', '2026-10-24'], ['Weihnachtsferien', '2026-12-23', '2027-01-09'], ['Halbjahresferien', '2027-02-01', '2027-02-02'],
  ['Osterferien', '2027-03-22', '2027-04-03'], ['Ferientag nach Himmelfahrt', '2027-05-07', '2027-05-07'], ['Ferientag nach Pfingsten', '2027-05-18', '2027-05-18'],
  ['Sommerferien', '2027-07-08', '2027-08-18'], ['Herbstferien', '2027-10-16', '2027-10-30'], ['Weihnachtsferien', '2027-12-23', '2028-01-08'],
  ['Halbjahresferien', '2028-01-31', '2028-02-01'], ['Osterferien', '2028-04-10', '2028-04-22'], ['Ferientag nach Himmelfahrt', '2028-05-26', '2028-05-26'],
  ['Ferientag nach Pfingsten', '2028-06-06', '2028-06-06'], ['Sommerferien', '2028-07-20', '2028-08-30']];
const wkIso = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const wkDate = (iso) => new Date(iso + 'T12:00:00');
const wkAdd = (iso, n) => { const d = wkDate(iso); d.setDate(d.getDate() + n); return wkIso(d); };
function wkEaster(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const hh = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - hh - k) % 7, m = Math.floor((a + 11 * hh + 22 * l) / 451);
  const mo = Math.floor((hh + l - 7 * m + 114) / 31), da = ((hh + l - 7 * m + 114) % 31) + 1;
  return wkIso(new Date(y, mo - 1, da, 12));
}
const WK_FT = {};
function wkFeiertage(y) {
  if (WK_FT[y]) return WK_FT[y];
  const e = wkEaster(y), m = {};
  [[y + '-01-01', 'Neujahr'], [wkAdd(e, -2), 'Karfreitag'], [wkAdd(e, 1), 'Ostermontag'], [y + '-05-01', 'Tag der Arbeit'], [wkAdd(e, 39), 'Christi Himmelfahrt'], [wkAdd(e, 50), 'Pfingstmontag'],
    [y + '-10-03', 'Tag der Deutschen Einheit'], [y + '-10-31', 'Reformationstag'], [y + '-12-25', '1. Weihnachtstag'], [y + '-12-26', '2. Weihnachtstag']].forEach(([d, n]) => { m[d] = n; });
  return (WK_FT[y] = m);
}
function wkFrei(iso) {
  const ft = wkFeiertage(+iso.slice(0, 4))[iso]; if (ft) return ft;
  const f = FERIEN_NI.find(([, a, b]) => iso >= a && iso <= b); return f ? f[0] : null;
}
function wkMonday(off) {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd + (wd > 4 ? 7 : 0) + off * 7);
  return wkIso(d);
}
function wkOffsetOf(iso) { const d = wkDate(iso), wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return Math.round((d - wkDate(wkMonday(0))) / (7 * 864e5)); }
function wkKw(iso) { const d = wkDate(iso), day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day + 3); const fy = new Date(d.getFullYear(), 0, 4, 12); return 1 + Math.round(((d - fy) / 864e5 - 3 + ((fy.getDay() + 6) % 7)) / 7); }
const WK_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
const wkLong = (iso) => wkDate(iso).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
function wkRange(mon) {
  const a = wkDate(mon), b = wkDate(wkAdd(mon, 4)), M = (d) => d.toLocaleDateString('de-DE', { month: 'long' });
  if (a.getMonth() === b.getMonth()) return a.getDate() + '. bis ' + b.getDate() + '. ' + M(b) + ' ' + b.getFullYear();
  if (a.getFullYear() === b.getFullYear()) return a.getDate() + '. ' + M(a) + ' bis ' + b.getDate() + '. ' + M(b) + ' ' + b.getFullYear();
  return a.getDate() + '. ' + M(a) + ' ' + a.getFullYear() + ' bis ' + b.getDate() + '. ' + M(b) + ' ' + b.getFullYear();
}

/* ---------- Unterrichtsplanung: was in einer Stunde gemacht wurde ---------- */
/* Text in Store 'lp' (Schlüssel Datum|Stunde), Anhänge als Dokumente der Art 'lpa' in der Datenbank */
const LP = {
  raw: null, val: {},
  all() { let r = null; try { r = localStorage.getItem('um.lp'); } catch (e) { /* gesperrt */ } if (r !== this.raw) { this.raw = r; this.val = Store.get('lp', {}) || {}; } return this.val; },
  get(key) { return this.all()[key] || null; },
  set(key, e) { const a = Store.get('lp', {}); if (e) a[key] = e; else delete a[key]; Store.set('lp', a); bus.emit('lp'); },
};
const lpKey = (iso, i) => iso + '|' + i;
function lpSlot(iso, i) {
  const day = (wkDate(iso).getDay() + 6) % 7, cell = day < 5 ? S.plan.cells[day + '-' + i] || null : null, e = LP.get(lpKey(iso, i));
  return { iso, i, p: S.plan.periods[i], cell, e, f: e && e.f != null ? e.f : cell ? cell.fach || '' : '', k: e && e.k != null ? e.k : cell ? cell.klasse || '' : '' };
}
const lpHasContent = (e) => !!(e && ((e.t && e.t.trim()) || (e.a && e.a.length) || e.x || e.own));
/* Doppelstunde: die erste Zelle trägt dbl, die zweite cont. Die zweite Stunde gehört zur ersten. */
function lpIsCont(iso, i) {
  const day = (wkDate(iso).getDay() + 6) % 7; if (day > 4 || i < 1) return false;
  const c = S.plan.cells[day + '-' + i], pc = S.plan.cells[day + '-' + (i - 1)];
  return !!(c && c.cont && pc && pc.dbl && !lpHasContent(LP.get(lpKey(iso, i))));
}
/* Was in dieser Stunde wirklich stattfindet: Stundenplan mit den einmaligen Änderungen der Wochenansicht, null = frei oder fällt aus */
function lpCell(iso, i) {
  const own = lpSlot(iso, i), s = lpIsCont(iso, i) ? lpSlot(iso, i - 1) : own; if (s.e && s.e.x) return null;
  return s.e && (s.e.f != null || s.e.k != null) ? (s.f || s.k ? Object.assign({}, own.cell, { fach: s.f, klasse: s.k }) : null) : own.cell;
}
const lpIsDbl = (s) => !!(s.cell && s.cell.dbl && S.plan.periods[s.i + 1]);
function lpPrev(s) {
  if (!s.k && !s.f) return null;
  const all = LP.all(), my = lpKey(s.iso, s.i);
  const keys = Object.keys(all).filter((k) => k < my && all[k].t && fold(all[k].k || '') === fold(s.k) && fold(all[k].f || '') === fold(s.f)).sort();
  const k = keys[keys.length - 1]; if (!k) return null;
  const [iso, i] = k.split('|'); return { iso, i: +i, e: all[k] };
}
const lpData = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
const lpBlob = (data) => fetch(data).then((r) => r.blob());
function lpPick(accept, opt = {}) {
  return new Promise((res) => {
    const inp = h('input', { type: 'file', accept, style: 'position:fixed;left:-9999px' });
    if (opt.capture) inp.setAttribute('capture', 'environment');
    if (opt.multiple) inp.multiple = true;
    inp.addEventListener('change', () => { const f = [...inp.files]; inp.remove(); res(f); });
    inp.addEventListener('cancel', () => { inp.remove(); res([]); });
    document.body.append(inp); inp.click();
  });
}
async function lpImage(file, scan) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const M = 2200, sc = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * sc)); cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
    const g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);
    if (scan) lpScanFilter(g, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', scan ? 0.8 : 0.86);
  } finally { URL.revokeObjectURL(url); }
}
/* Dokumentfoto: Graustufen, Papier hell, Schrift kräftig */
function lpScanFilter(g, w, hgt) {
  const img = g.getImageData(0, 0, w, hgt), d = img.data, hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0; d[i] = v; hist[v]++; }
  const n = w * hgt, pct = (p) => { let a = 0; for (let v = 0; v < 256; v++) { a += hist[v]; if (a >= n * p) return v; } return 255; };
  const lo = pct(0.04), hi = Math.max(lo + 30, pct(0.6));
  for (let i = 0; i < d.length; i += 4) { let v = (d[i] - lo) / (hi - lo); v = v < 0 ? 0 : v > 1 ? 1 : v; v = Math.pow(v, 1.6) * 255; d[i] = d[i + 1] = d[i + 2] = v; }
  g.putImageData(img, 0, 0);
}
async function lpRecord() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast('Audioaufnahmen gehen in diesem Browser nicht.'); return null; }
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { Dialog.alert(micErrorText(e), 'Kein Mikrofon'); return null; }
  const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined), chunks = [];
  rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
  const t0 = Date.now(), time = h('b', { class: 'lp-rtime' }, '0:00');
  const iv = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); time.textContent = Math.floor(s / 60) + ':' + pad2(s % 60); }, 250);
  rec.start(500);
  const ok = await Dialog.open({ title: 'Audioaufnahme', body: [h('div', { class: 'lp-rec' }, h('span', { class: 'lp-rdot' }), time, h('span', { class: 'mp-dim' }, 'Die Aufnahme läuft.'))], buttons: [{ label: 'Verwerfen', value: false }, { label: 'Aufnahme beenden', value: true, primary: true }] });
  clearInterval(iv);
  const stopped = new Promise((r) => { rec.onstop = r; }); try { rec.stop(); } catch (e) { /* schon beendet */ } await stopped;
  stream.getTracks().forEach((t) => t.stop());
  if (!ok || !chunks.length) return null;
  return { blob: new Blob(chunks, { type: rec.mimeType || mime || 'audio/mp4' }), sec: Math.round((Date.now() - t0) / 1000) };
}

/* Notizblatt und Karoblatt: mit dem Stift schreiben */
const LP_PENS = ['#1C1C1E', '#2F6FD0', '#D33A2C', '#2E8B57'];
function lpDrawRender(g, W, H, strokes, grid, scale) {
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  if (grid) {
    const st = W / 42; g.strokeStyle = '#C9D6E8'; g.lineWidth = 1;
    g.beginPath(); for (let x = st; x < W; x += st) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = st; y < H; y += st) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  strokes.forEach((s) => lpStroke(g, s));
}
function lpStroke(g, s) {
  const P = s.p; if (!P.length) return;
  g.strokeStyle = s.c; g.fillStyle = s.c;
  if (P.length === 1) { g.beginPath(); g.arc(P[0][0], P[0][1], s.w * (P[0][2] || 0.5), 0, Math.PI * 2); g.fill(); return; }
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i]; g.lineWidth = s.w * (0.45 + (a[2] + b[2]) / 2);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  }
}
function lpDraw(att) {
  return new Promise((resolve) => {
    const grid = att.ty === 'karo', W = 1000;
    let H = att.h || 0, strokes = (att.strokes || []).slice(), col = Store.get('lp.pen', LP_PENS[0]), wid = Store.get('lp.wid', 3), erase = false, penSeen = false;
    const cv = h('canvas', { class: 'lpd-cv' }), wrap = h('div', { class: 'lpd-wrap' }, cv);
    const undoStack = [];
    const penBtns = LP_PENS.map((c) => h('button', { type: 'button', class: 'lpd-col', style: `--c:${c}`, 'aria-label': 'Farbe', onclick: () => { col = c; erase = false; Store.set('lp.pen', c); paintTools(); } }));
    const widBtns = [[2, 'fein'], [3, 'mittel'], [6, 'dick']].map(([w, l]) => h('button', { type: 'button', class: 'lpd-w', 'data-w': w, title: l, 'aria-label': 'Strich ' + l, onclick: () => { wid = w; erase = false; Store.set('lp.wid', w); paintTools(); } }, h('i', { style: `height:${w + 1}px` })));
    const eraseBtn = h('button', { type: 'button', class: 'lpd-tool', onclick: () => { erase = !erase; paintTools(); } }, icon('eraser', 20), 'Radierer');
    const undoBtn = h('button', { type: 'button', class: 'lpd-tool', onclick: () => { const u = undoStack.pop(); if (u) { strokes = u; paint(); } } }, icon('undo', 20), 'Zurück');
    const clearBtn = h('button', { type: 'button', class: 'lpd-tool', onclick: () => { if (!strokes.length) return; undoStack.push(strokes.slice()); strokes = []; paint(); } }, icon('trash', 20), 'Leeren');
    const paintTools = () => { penBtns.forEach((b, i) => b.classList.toggle('on', !erase && LP_PENS[i] === col)); widBtns.forEach((b) => b.classList.toggle('on', !erase && +b.dataset.w === wid)); eraseBtn.classList.toggle('on', erase); };
    const finish = (ok) => {
      back.remove(); document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', fit);
      if (!ok) return resolve(null);
      const ex = document.createElement('canvas'), sc = 1.4; ex.width = Math.round(W * sc); ex.height = Math.round(H * sc);
      lpDrawRender(ex.getContext('2d'), W, H, strokes, grid, sc);
      resolve({ data: ex.toDataURL('image/png'), strokes, h: H });
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); finish(false); } };
    const head = h('div', { class: 'lpd-head' }, h('button', { type: 'button', class: 'btn small', onclick: () => finish(false) }, 'Abbrechen'), h('b', grid ? 'Karoblatt' : 'Notizblatt'), h('button', { type: 'button', class: 'btn small primary', onclick: () => finish(true) }, 'Fertig'));
    const tools = h('div', { class: 'lpd-tools' }, h('div', { class: 'lpd-grp' }, penBtns), h('div', { class: 'lpd-grp' }, widBtns), eraseBtn, undoBtn, clearBtn);
    const back = h('div', { class: 'lpd' }, head, tools, wrap);
    document.body.append(back); document.addEventListener('keydown', onKey, true);
    let sc = 1;
    const paint = () => { const g = cv.getContext('2d'), dpr = window.devicePixelRatio || 1; lpDrawRender(g, W, H, strokes, grid, sc * dpr); };
    const fit = () => {
      const r = wrap.getBoundingClientRect(); if (!H) H = Math.round(W * Math.max(0.55, Math.min(1.5, (r.height - 24) / Math.max(200, r.width - 24))));
      sc = Math.min((r.width - 24) / W, (r.height - 24) / H); const dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(W * sc * dpr); cv.height = Math.round(H * sc * dpr); cv.style.width = Math.round(W * sc) + 'px'; cv.style.height = Math.round(H * sc) + 'px';
      paint();
    };
    requestAnimationFrame(fit); window.addEventListener('resize', fit);
    paintTools();
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / sc, (e.clientY - r.top) / sc, e.pointerType === 'pen' ? Math.max(0.1, e.pressure || 0.5) : 0.5]; };
    let cur = null, pid = null;
    const eraseAt = (p) => { const hit = strokes.filter((s) => s.p.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 14)); if (hit.length) { strokes = strokes.filter((s) => !hit.includes(s)); paint(); } };
    cv.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'pen') penSeen = true; else if (penSeen && e.pointerType === 'touch') return;
      e.preventDefault(); pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (err) { /* egal */ }
      undoStack.push(strokes.slice()); if (undoStack.length > 60) undoStack.shift();
      const p = pos(e);
      if (erase) { cur = { erase: true }; eraseAt(p); return; }
      cur = { c: col, w: wid, p: [p] }; strokes.push(cur); paint();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!cur || e.pointerId !== pid) return; e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (cur.erase) { evs.forEach((x) => eraseAt(pos(x))); return; }
      const g = cv.getContext('2d');
      evs.forEach((x) => { const p = pos(x), a = cur.p[cur.p.length - 1]; if (Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.6) return; cur.p.push(p); g.lineCap = 'round'; lpStroke(g, { c: cur.c, w: cur.w, p: [a, p] }); });
    });
    const up = (e) => { if (e.pointerId !== pid) return; cur = null; pid = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false }); penGuard(cv);
  });
}

/* Anhänge */
const LP_ATT = { foto: ['photo', 'Foto'], scan: ['scan', 'Dokument'], audio: ['mic', 'Audio'], link: ['link', 'Link'], notiz: ['sheet', 'Notizblatt'], karo: ['karo', 'Karoblatt'], datei: ['file', 'Datei'] };
const lpIsImg = (ty) => ty === 'foto' || ty === 'scan' || ty === 'notiz' || ty === 'karo';
async function lpAttAdd(key, how) {
  const now = new Date(), stamp = pad2(now.getHours()) + '.' + pad2(now.getMinutes());
  const mk = (ty, n, extra) => Object.assign({ id: 'lpa-' + uid(), kind: 'lpa', key, ty, n, updated: Date.now() }, extra);
  const out = [];
  try {
    if (how === 'foto' || how === 'album' || how === 'scan') {
      const files = await lpPick('image/*', { capture: how !== 'album', multiple: how === 'album' });
      for (const f of files) out.push(mk(how === 'scan' ? 'scan' : 'foto', (how === 'scan' ? 'Dokument ' : 'Foto ') + stamp, { mime: 'image/jpeg', data: await lpImage(f, how === 'scan') }));
    } else if (how === 'datei') {
      const files = await lpPick('*/*', { multiple: true });
      for (const f of files) {
        if (f.size > 40 * 1024 * 1024) { toast('»' + f.name + '« ist größer als 40 MB und wurde nicht angehängt.'); continue; }
        out.push(f.type.startsWith('image/') && !/gif|svg/.test(f.type) ? mk('foto', f.name, { mime: 'image/jpeg', data: await lpImage(f) }) : mk('datei', f.name, { mime: f.type || 'application/octet-stream', size: f.size, data: await lpData(f) }));
      }
    } else if (how === 'audio') {
      const r = await lpRecord(); if (r) out.push(mk('audio', 'Aufnahme ' + stamp + ' (' + Math.floor(r.sec / 60) + ':' + pad2(r.sec % 60) + ')', { mime: r.blob.type, data: await lpData(r.blob) }));
    } else if (how === 'link') {
      const u = h('input', { class: 'inp', type: 'url', id: 'lpUrl', placeholder: 'https://', inputmode: 'url', 'data-focus': '' }), t = h('input', { class: 'inp', id: 'lpUrlT', placeholder: 'zum Beispiel Erklärvideo Spiegelung' });
      const ok = await Dialog.open({ title: 'URL-Verknüpfung', body: [h('label', { class: 'field' }, h('span', 'Adresse'), u), h('label', { class: 'field' }, h('span', 'Bezeichnung (freiwillig)'), t)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Hinzufügen', value: true, primary: true }] });
      let url = u.value.trim(); if (ok && url) { if (!/^[a-z]+:\/\//i.test(url)) url = 'https://' + url; out.push(mk('link', t.value.trim() || url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), { url })); }
    } else if (how === 'notiz' || how === 'karo') {
      const r = await lpDraw({ ty: how }); if (r && r.strokes.length) out.push(mk(how, (how === 'karo' ? 'Karoblatt ' : 'Notizblatt ') + stamp, { mime: 'image/png', data: r.data, strokes: r.strokes, h: r.h }));
    }
  } catch (e) { console.warn(e); toast('Der Anhang ließ sich nicht hinzufügen.'); }
  for (const d of out) await DB.put('docs', d);
  return out.map((d) => ({ id: d.id, ty: d.ty, n: d.n }));
}
async function lpAttOpen(a, onchange) {
  const d = await DB.get('docs', a.id);
  if (!d) return toast('Dieser Anhang ist nicht mehr da.');
  if (d.ty === 'link') { window.open(d.url, '_blank', 'noopener'); return; }
  if (d.ty === 'audio') return;
  if (lpIsImg(d.ty)) {
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey, true); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const share = async () => saveBlob(await lpBlob(d.data), pdfName(d.n).replace(/\.pdf$/, '') + (d.mime === 'image/png' ? '.png' : '.jpg'));
    const edit = d.ty === 'notiz' || d.ty === 'karo' ? h('button', { type: 'button', class: 'btn small', onclick: async () => {
      close(); const r = await lpDraw(d); if (!r) return; d.data = r.data; d.strokes = r.strokes; d.h = r.h; d.updated = Date.now(); await DB.put('docs', d); if (onchange) onchange();
    } }, icon('pen', 18), 'Weiterschreiben') : null;
    const back = h('div', { class: 'lp-lb', onclick: (e) => { if (e.target === back || e.target.classList.contains('lp-lbimg')) close(); } },
      h('div', { class: 'lp-lbbar' }, h('button', { type: 'button', class: 'btn small', onclick: close }, 'Schließen'), h('b', d.n), h('span', { class: 'row' }, edit, h('button', { type: 'button', class: 'btn small', onclick: share }, icon('save', 18), 'Sichern'))),
      h('div', { class: 'lp-lbimg' }, h('img', { src: d.data, alt: d.n })));
    document.body.append(back); document.addEventListener('keydown', onKey, true);
    return;
  }
  const blob = await lpBlob(d.data);
  if (/pdf/.test(d.mime || '') || /\.pdf$/i.test(d.n)) pdfPreview(Promise.resolve(blob), d.n, d.n);
  else saveBlob(blob, d.n);
}
function lpAttChip(a, onDel, onchange) {
  const [ic, kind] = LP_ATT[a.ty] || LP_ATT.datei;
  const thumb = h('span', { class: 'lp-th' }, icon(ic, 26));
  if (lpIsImg(a.ty)) DB.get('docs', a.id).then((d) => { if (d && d.data) thumb.replaceChildren(h('img', { src: d.data, alt: '' })); });
  let audio = null;
  const chip = h('div', { class: 'lp-att lp-' + a.ty },
    h('button', { type: 'button', class: 'lp-attb', onclick: async () => {
      if (a.ty !== 'audio') return lpAttOpen(a, onchange);
      if (audio && !audio.paused) { audio.pause(); return; }
      if (!audio) { const d = await DB.get('docs', a.id); if (!d) return; audio = new Audio(d.data); audio.onplay = () => chip.classList.add('play'); audio.onpause = audio.onended = () => chip.classList.remove('play'); }
      audio.play().catch(() => toast('Die Aufnahme lässt sich hier nicht abspielen.'));
    } }, thumb, h('span', { class: 'lp-attn' }, h('b', a.n), h('small', a.ty === 'audio' ? 'antippen zum Abspielen' : kind))),
    onDel ? h('button', { type: 'button', class: 'lp-attx', title: 'Anhang entfernen', 'aria-label': 'Anhang entfernen', onclick: () => { if (audio) audio.pause(); onDel(a); } }, icon('x', 14)) : null);
  return chip;
}

/* Stunde antippen: eintragen, was gemacht wurde */
function lpEdit(s, redraw) {
  const key = lpKey(s.iso, s.i), stored = LP.get(key);
  const e = { t: (stored && stored.t) || '', a: ((stored && stored.a) || []).slice(), x: !!(stored && stored.x), f: s.f, k: s.k, own: stored ? !!stored.own : !s.cell };
  const t0 = e.t, f0 = e.f, k0 = e.k, x0 = e.x;
  let closedBy = null;
  const persist = () => {
    const keep = (e.t && e.t.trim()) || e.a.length || e.x || ((e.f || e.k) && (e.own || fold(e.f) !== fold(s.cell ? s.cell.fach || '' : '') || fold(e.k) !== fold(s.cell ? s.cell.klasse || '' : '')));
    LP.set(key, keep ? { t: e.t.replace(/\s+$/, ''), a: e.a, x: e.x || undefined, f: e.f, k: e.k, own: e.own || undefined, u: Date.now() } : null);
  };
  const sh = kmSheet(() => { if (closedBy !== 'x') { e.t = ta.value; persist(); } if (redraw) redraw(); });
  sh.box.classList.add('lp-sheet');
  const title = h('h2'), sub = h('small');
  const setTitle = () => { title.textContent = (e.f || 'Unterricht') + (e.k ? ' · ' + (/^\d/.test(e.k) ? 'Klasse ' + e.k : e.k) : ''); sub.textContent = wkLong(s.iso) + ' · ' + (s.p ? (lpIsDbl(s) ? s.p.label + '. und ' + S.plan.periods[s.i + 1].label + '. Stunde (Doppelstunde), ' + s.p.start + ' bis ' + S.plan.periods[s.i + 1].end : s.p.label + '. Stunde, ' + s.p.start + ' bis ' + s.p.end) + ' Uhr' : ''); sh.box.style.setProperty('--fc', fachColor(e.f) || 'var(--mp-card2)'); };
  const fIn = h('input', { class: 'inp', id: 'lpFach', value: e.f, placeholder: 'zum Beispiel Mathe', oninput: () => { e.f = fIn.value.trim(); setTitle(); } });
  const kIn = h('input', { class: 'inp', id: 'lpKl', value: e.k, placeholder: 'zum Beispiel 8b', list: 'lpKlassen', oninput: () => { e.k = kIn.value.trim(); setTitle(); } });
  const who = h('div', { class: 'lp-who' + (s.cell || e.f || e.k ? ' hide' : '') }, h('label', { class: 'field' }, h('span', 'Fach'), fIn), h('label', { class: 'field' }, h('span', 'Klasse'), kIn), h('datalist', { id: 'lpKlassen' }, S.classes.map((c) => h('option', { value: c.name }))));
  const ta = h('textarea', { class: 'lp-ta', id: 'lpText', placeholder: 'Thema' }); ta.value = e.t;
  const prev = lpPrev(s);
  const prevEl = prev ? h('div', { class: 'lp-prev' }, h('small', 'Letzte Stunde, ' + fmtLong(prev.iso)), h('span', prev.e.t)) : null;
  const atts = h('div', { class: 'lp-atts' });
  const drawAtts = () => atts.replaceChildren(...e.a.map((a) => lpAttChip(a, delAtt, () => drawAtts())));
  const delAtt = async (a) => {
    e.a = e.a.filter((x) => x.id !== a.id); e.t = ta.value; persist(); drawAtts();
    const d = await DB.get('docs', a.id); if (!d) return;
    await trDoc(d, a.n, 'Anhang · ' + (e.f || 'Unterricht') + ' ' + (e.k || '') + ', ' + fmtLong(s.iso));
    toastUndo('Anhang gelöscht', async () => { await trDocBack(d.id); });
  };
  const addAtt = async (how) => {
    const list = await lpAttAdd(key, how); if (!list.length) return;
    e.a = e.a.concat(list); e.t = ta.value; persist(); drawAtts();
    if (!sh.alive()) { if (redraw) redraw(); }
  };
  const clipMenu = (anchor) => mpPop(anchor, [['camera', 'Foto aufnehmen', () => addAtt('foto')], ['scan', 'Dokument fotografieren', () => addAtt('scan')], ['photo', 'Aus Fotoalbum', () => addAtt('album')],
    ['mic', 'Audioaufnahme', () => addAtt('audio')], ['link', 'URL-Verknüpfung', () => addAtt('link')], ['sheet', 'Notizblatt', () => addAtt('notiz')], ['karo', 'Karoblatt', () => addAtt('karo')], ['file', 'Aus Dateien', () => addAtt('datei')]]);
  const ausfall = h('button', { type: 'button', class: 'lp-chip' + (e.x ? ' on' : ''), onclick: () => { e.x = !e.x; ausfall.classList.toggle('on', e.x); schub(); } }, icon('x', 16), 'Stunde fällt aus');
  const schieb = h('button', { type: 'button', class: 'lp-chip lp-schieb', onclick: () => verschieben() }, icon('right', 16), 'Thema verschieben');
  const schub = () => { schieb.style.visibility = e.x && (ta.value.trim() || e.a.length) && (e.f || e.k) ? '' : 'hidden'; };
  const verschieben = async () => {
    e.t = ta.value; persist(); const r = await lpSchieben(s.iso, s.i, e.f, e.k); if (!r) return Dialog.alert('Im Stundenplan steht in den nächsten Wochen keine weitere Stunde in diesem Fach.', 'Keine nächste Stunde');
    closedBy = 'x'; sh.close(); toastUndo('Thema verschoben auf ' + wkLong(r.ziel.iso) + ', ' + r.ziel.p.label + '. Stunde', r.zurueck, 9000);
  };
  ta.addEventListener('input', () => schub());
  const cls = () => S.classes.find((c) => fold(c.name) === fold(e.k));
  const menu = (anchor) => mpPop(anchor, [['edit', 'Fach und Klasse ändern', () => { who.classList.remove('hide'); fIn.focus(); }],
    cls() ? ['users', 'Zum Kursbuch dieses Tages', () => { const c = cls(); closedBy = 'ok'; sh.close(); setClass(c.id); Mappe.kbDate = s.iso; Mappe.open('kursbuch'); }] : null,
    (ta.value.trim() || e.a.length) && (e.f || e.k) ? ['right', 'Thema in die nächste Stunde', verschieben] : null,
    stored || e.a.length ? ['trash', 'Eintrag löschen', async () => {
      const keep = { t: ta.value, a: e.a, x: e.x, f: e.f, k: e.k, own: e.own };
      closedBy = 'x'; sh.close(); await lpTrash(key, keep, s);
    }, true] : null]);
  const discard = async () => {
    const changed = ta.value !== t0 || e.f !== f0 || e.k !== k0 || e.x !== x0;
    if (changed && !(await Dialog.confirm('Die Änderungen an dieser Stunde verwerfen?', 'Verwerfen', true))) return;
    closedBy = 'x'; sh.close();
  };
  sh.box.append(kmSheetHead(kmIco('x', 'Verwerfen', discard), h('div', { class: 'km-shtitle' }, title, sub), [kmIco('more', 'Mehr', (ev) => menu(ev.currentTarget)), kmIco('check', 'Fertig', () => { closedBy = 'ok'; sh.close(); }, 'primary')]),
    h('div', { class: 'lp-body' }, who, prevEl, ta, atts),
    h('div', { class: 'lp-bar' }, h('button', { type: 'button', class: 'lp-clip', title: 'Anhang hinzufügen', 'aria-label': 'Anhang hinzufügen', onclick: (ev) => clipMenu(ev.currentTarget) }, icon('clip', 26)), h('span', { class: 'lp-bart' }), schieb, ausfall));
  setTitle(); drawAtts(); schub();
  if (!who.classList.contains('hide')) setTimeout(() => fIn.focus(), 300); else setTimeout(() => { ta.focus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (err) { /* egal */ } }, 320);
  return sh;
}
async function lpTrash(key, e, s) {
  const label = (e.f || 'Unterricht') + (e.k ? ' ' + e.k : '') + ', ' + fmtLong(s.iso) + ' ' + (s.p ? s.p.label + '. Std.' : '');
  const id = trPut('lp', label, e.t ? e.t.split('\n')[0] : 'Unterrichtsplanung', { key, e }, false);
  for (const a of e.a || []) { const d = await DB.get('docs', a.id); if (d) await trDoc(d, a.n, '', id); }
  LP.set(key, null);
  toastUndo('Planung gelöscht', () => trRestore(id));
}

/* ---------- Wochenansicht ---------- */
const WK = { off: 0, q: '' };
const WK_PPM = 1.35;
function wkView(box) {
  const main = Mappe.ui.main, xt = main.querySelector('.km-xtitle');
  const search = h('input', { class: 'wk-search', type: 'search', id: 'wkSearch', placeholder: 'Suche in Planungen', 'aria-label': 'Suche in Planungen', autocomplete: 'off' });
  search.value = WK.q;
  const tools = [h('label', { class: 'wk-sbox' }, icon('search', 17), search), kmIco('print', 'Woche als PDF', () => wkPrint(wkMonday(WK.off))), kmIco('edit', 'Stundenplan bearbeiten', () => Mappe.open('stdplan'))];
  if (xt) xt.replaceChildren(kmPageTitle('Wochenansicht', null, tools));
  const area = h('div', { class: 'wk' }); box.replaceChildren(area); box.classList.add('wk-box');
  let timer = 0;
  const draw = () => { if (!area.isConnected) return; if (WK.q.trim().length >= 2) wkSearch(area, draw); else wkWeek(area, draw); };
  search.addEventListener('input', () => { WK.q = search.value; clearTimeout(timer); timer = setTimeout(draw, 120); });
  draw();
  if (!wkView.hooked) { wkView.hooked = true; bus.on('lp', () => { const a = document.querySelector('.wk'); if (a && a._draw && !document.querySelector('.lp-sheet')) a._draw(); }); bus.on('tick', (now) => { const a = document.querySelector('.wk'); if (a && a._draw && now.getSeconds() === 0) a._now && a._now(); }); }
  area._draw = draw;
}
function wkWeek(area, draw) {
  const P = S.plan.periods, today = isoToday();
  if (!P.length) {
    area.replaceChildren(h('div', { class: 'mp-empty' }, h('div', { class: 'mp-book' }, icon('week', 54)), h('h2', 'Noch kein Stundenplan'), h('p', { class: 'mp-dim' }, 'Einmal die Stunden und Klingelzeiten eintragen, dann erscheint hier deine Woche.'), h('button', { type: 'button', class: 'btn primary', onclick: () => Mappe.open('stdplan') }, 'Stundenplan eintragen')));
    return;
  }
  const mon = wkMonday(WK.off), days = [0, 1, 2, 3, 4].map((k) => wkAdd(mon, k));
  const vis = P.map((p, i) => planRowVisible(i, days)), VP = P.filter((p, i) => vis[i]);
  const mins = (VP.length ? VP : P).flatMap((p) => [hm(p.start), hm(p.end)]).filter((x) => x != null);
  const t0 = Math.min(480, Math.floor(Math.min(...mins) / 60) * 60), t1 = Math.max(...mins) + 8, H = (t1 - t0) * WK_PPM;
  const go = (d) => { WK.off = d; draw(); };
  const nmOn = !!Store.get('plan.nm', false);
  const nav = h('div', { class: 'wk-nav' },
    h('div', { class: 'wk-step' }, h('button', { type: 'button', class: 'kb-navb', 'aria-label': 'Woche davor', title: 'Woche davor', onclick: () => go(WK.off - 1) }, icon('back', 22)),
      h('button', { type: 'button', class: 'kb-navb' + (WK.off === 0 ? ' on' : ''), onclick: () => go(0) }, 'Aktuelle Woche'),
      h('button', { type: 'button', class: 'kb-navb', 'aria-label': 'Nächste Woche', title: 'Nächste Woche', onclick: () => go(WK.off + 1) }, icon('right', 22))),
    P.some((p, i) => planIsPm(i)) ? h('button', { type: 'button', class: 'wk-nm' + (nmOn ? ' on' : ''), 'aria-pressed': String(nmOn), title: 'Nachmittagsunterricht zeigen', onclick: () => { Store.set('plan.nm', !nmOn); draw(); } }, icon('sun', 17), 'Nachmittag') : null,
    h('span', { class: 'wk-range' }, h('b', wkRange(mon)), h('span', 'KW ' + wkKw(mon))));
  const axis = h('div', { class: 'wk-axis', style: `height:${H}px` });
  for (let t = t0; t <= t1 - 8; t += 60) axis.append(h('span', { style: `top:${(t - t0) * WK_PPM}px` }, pad2(t / 60) + ':00'));
  const heads = days.map((iso, k) => { const d = wkDate(iso); return h('div', { class: 'wk-dh' + (iso === today ? ' heute' : '') + (wkFrei(iso) ? ' frei' : '') }, h('span', WK_KURZ[k]), h('b', d.getDate() + '.' + (d.getMonth() + 1) + '.')); });
  const block = (s) => {
    const a = hm(s.p.start), b = hm((lpIsDbl(s) ? S.plan.periods[s.i + 1] : s.p).end); if (a == null || b == null) return null;
    const txt = s.e && s.e.t ? s.e.t : '', nA = s.e && s.e.a ? s.e.a.length : 0, aus = s.e && s.e.x;
    const empty = !s.f && !s.k && !lpHasContent(s.e);
    const st = `top:${(a - t0) * WK_PPM}px;height:${Math.max(22, (b - a) * WK_PPM - 3)}px`;
    if (empty) return h('button', { type: 'button', class: 'wk-b wk-free', style: st, title: 'Stunde eintragen', 'aria-label': WK_KURZ[(wkDate(s.iso).getDay() + 6) % 7] + ' ' + s.p.label + '. Stunde eintragen', onclick: () => lpEdit(s, draw) }, icon('plus', 16));
    return h('button', { type: 'button', class: 'wk-b' + (aus ? ' aus' : '') + (txt || nA ? '' : ' leer'), style: st + `;--fc:${fachColor(s.f) || 'var(--mp-card2)'}`, onclick: () => lpEdit(s, draw) },
      h('span', { class: 'wk-bh' }, h('b', s.f || 'Unterricht'), s.k ? h('span', '| ' + s.k) : null, nA ? h('span', { class: 'wk-ba' }, icon('clip', 13), String(nA)) : null),
      aus || txt ? h('span', { class: 'wk-bt' }, aus ? h('b', 'Entfall') : null, aus && txt ? ' ' : null, txt) : null);
  };
  const cols = days.map((iso) => {
    const frei = wkFrei(iso), col = h('div', { class: 'wk-col' + (iso === today ? ' heute' : '') + (frei ? ' frei' : ''), style: `height:${H}px;--hr:${60 * WK_PPM}px` });
    if (frei) col.append(h('div', { class: 'wk-frei' }, h('span', frei)));
    P.forEach((p, i) => { if (!vis[i] || lpIsCont(iso, i)) return; const s = lpSlot(iso, i); if (frei && !lpHasContent(s.e)) return; const b = block(s); if (b) col.append(b); });
    return col;
  });
  const nowLine = h('i', { class: 'wk-now' });
  const placeNow = () => {
    const ti = days.indexOf(isoToday()), d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    if (ti < 0 || m < t0 || m > t1) { nowLine.remove(); return; }
    nowLine.style.top = (m - t0) * WK_PPM + 'px'; if (nowLine.parentNode !== cols[ti]) cols[ti].append(nowLine);
  };
  placeNow(); area._now = placeNow;
  const grid = h('div', { class: 'wk-grid' }, h('div', { class: 'wk-corner' }), heads, axis, cols);
  const scroll = h('div', { class: 'wk-scroll' }, grid);
  /* Wischen wechselt die Woche */
  let x0 = null, y0 = 0, moved = false;
  grid.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; x0 = e.clientX; y0 = e.clientY; moved = false; });
  grid.addEventListener('pointermove', (e) => { if (x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.abs(dy) > 30 && Math.abs(dy) > Math.abs(dx)) { x0 = null; return; } if (Math.abs(dx) > 12) { moved = true; grid.style.transform = `translateX(${dx * 0.35}px)`; } });
  const end = (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; grid.style.transform = ''; if (moved && Math.abs(dx) > 70) go(WK.off + (dx < 0 ? 1 : -1)); };
  grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', () => { x0 = null; grid.style.transform = ''; });
  grid.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  let wheel = 0, wt = 0;
  grid.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); wheel += e.deltaX; clearTimeout(wt); wt = setTimeout(() => { wheel = 0; }, 260); if (Math.abs(wheel) > 140) { const d = wheel > 0 ? 1 : -1; wheel = -9999 * d; go(WK.off + d); } }, { passive: false });
  area.replaceChildren(nav, scroll);
  const first = cols.map((c) => c.querySelector('.wk-b:not(.wk-free)')).filter(Boolean)[0];
  if (first && scroll.scrollHeight > scroll.clientHeight) scroll.scrollTop = Math.max(0, first.offsetTop - 40);
}
function wkSearch(area, draw) {
  const q = fold(WK.q.trim()), all = LP.all();
  const hits = Object.entries(all).filter(([, e]) => fold([e.t, e.f, e.k, (e.a || []).map((a) => a.n).join(' ')].join(' ')).includes(q)).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const mark = (txt) => {
    const t = String(txt || ''), f = fold(t), out = []; let i = 0, j;
    if (f.length !== t.length) return [t];
    while ((j = f.indexOf(q, i)) >= 0) { out.push(t.slice(i, j), h('mark', t.slice(j, j + q.length))); i = j + q.length; }
    out.push(t.slice(i)); return out;
  };
  const rows = hits.map(([key, e]) => {
    const [iso, i] = key.split('|'), p = S.plan.periods[+i];
    return h('button', { type: 'button', class: 'wk-hit', style: `--fc:${fachColor(e.f) || 'var(--mp-card2)'}`, onclick: () => { WK.off = wkOffsetOf(iso); lpEdit(lpSlot(iso, +i), draw); } },
      h('span', { class: 'wk-hitc' }), h('span', { class: 'wk-hitt' }, h('small', fmtLong(iso) + ' ' + iso.slice(0, 4) + (p ? ' · ' + p.label + '. Stunde' : '')), h('b', mark((e.f || 'Unterricht') + (e.k ? ' · ' + e.k : ''))), e.t ? h('span', mark(e.t)) : null,
        e.a && e.a.length ? h('small', { class: 'wk-hita' }, icon('clip', 13), e.a.map((a) => a.n).join(', ')) : null), h('span', { class: 'km-chev' }, icon('right', 16)));
  });
  area.replaceChildren(h('div', { class: 'wk-res' }, h('div', { class: 'km-sech' }, h('h3', hits.length ? hits.length + (hits.length === 1 ? ' Stunde gefunden' : ' Stunden gefunden') : 'Nichts gefunden')),
    rows.length ? h('div', { class: 'mp-list km-list' }, rows) : h('p', { class: 'mp-dim pad' }, 'Gesucht wird in allen eingetragenen Stunden: Thema, Fach, Klasse und Namen der Anhänge.')));
}
function wkPrint(mon) {
  const P = S.plan.periods, days = [0, 1, 2, 3, 4].map((k) => wkAdd(mon, k));
  const tbl = h('table', { class: 'wk-ptab' }, h('thead', h('tr', h('th', 'Stunde'), days.map((iso, k) => { const d = wkDate(iso); return h('th', WK_KURZ[k] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'); }))),
    h('tbody', P.map((p, i) => !planRowVisible(i, days) ? null : h('tr', h('td', h('b', p.label + '.'), h('br'), h('small', p.start + ' bis ' + p.end)), days.map((iso) => {
      const s = lpSlot(iso, i), frei = wkFrei(iso);
      if (frei && !lpHasContent(s.e)) return h('td', { class: 'wk-pfrei' }, i === 0 ? frei : '');
      if (lpIsCont(iso, i)) return h('td', { class: 'wk-pdbl' }, h('small', 'Doppelstunde'));
      if (!s.f && !s.k && !lpHasContent(s.e)) return h('td');
      return h('td', h('b', (s.f || 'Unterricht') + (s.k ? ' ' + s.k : '')), s.e && s.e.x ? h('div', 'Entfall') : null, s.e && s.e.t ? h('div', s.e.t) : null, s.e && s.e.a && s.e.a.length ? h('small', s.e.a.length === 1 ? '1 Anhang' : s.e.a.length + ' Anhänge') : null);
    })))));
  printSheet([h('div', { class: 'el-print wk-print' }, h('h1', 'Wochenplanung, KW ' + wkKw(mon)), h('p', wkRange(mon)), tbl)], 'land');
}

/* ---------- G: Papierkorb ---------- */
const TR_DAYS = 30;
function trList(vault) {
  if (vault) { const d = Vault.data; if (!d) return null; return (d.trash = d.trash || []); }
  return Store.get('trash', []);
}
function trPut(kind, label, sub, data, vault) {
  const rec = { id: 'tr-' + uid(), kind, label: String(label || ''), sub: sub || '', at: Date.now(), data: JSON.parse(JSON.stringify(data)) };
  if (vault) { const L = trList(true); if (!L) return null; L.push(rec); Vault.save(); }
  else { const L = trList(false); L.push(rec); Store.set('trash', L); }
  bus.emit('trash'); return rec.id;
}
function trTake(id) {
  const L = trList(false), i = L.findIndex((x) => x.id === id);
  if (i >= 0) { const [r] = L.splice(i, 1); Store.set('trash', L); return r; }
  const V = trList(true), j = V ? V.findIndex((x) => x.id === id) : -1;
  if (j >= 0) { const [r] = V.splice(j, 1); Vault.save(); return r; }
  return null;
}
async function trDoc(d, label, sub, withRec) {
  d.kind0 = d.kind; d.kind = 'x-' + d.kind; d.trashed = Date.now(); d.trLabel = label || d.title || d.n || 'Dokument'; d.trSub = sub || ''; if (withRec) d.trWith = withRec;
  await DB.put('docs', d); bus.emit('trash');
}
async function trDocBack(id) {
  const d = await DB.get('docs', id); if (!d || !String(d.kind).startsWith('x-')) return false;
  d.kind = d.kind0 || d.kind.slice(2); delete d.kind0; delete d.trashed; delete d.trLabel; delete d.trSub; delete d.trWith;
  await DB.put('docs', d);
  if (d.kind === 'lpa' && d.key) { const e = LP.get(d.key) || { t: '', a: [] }; e.a = e.a || []; if (!e.a.some((a) => a.id === d.id)) e.a.push({ id: d.id, ty: d.ty, n: d.n }); LP.set(d.key, e); }
  bus.emit('trash'); bus.emit('docs'); return true;
}
const TR_KIND = {
  rem: ['bell', 'Erinnerung', (x) => { Vault.data.rem.push(x); Vault.save(); }],
  entry: ['edit', 'Kursbuch-Eintrag', (x) => { Vault.data.entries.push(x); Vault.save(); }],
  bew: ['star', 'Bewertung', ({ cid, b }) => { const C = Vault.cls(cid); if (!C.bew.some((x) => x.id === b.id)) C.bew.push(b); Vault.save(); }],
  fach: ['star', 'Fach mit Noten', ({ cid, F, bews }) => { const C = Vault.cls(cid); if (!C.faecher.some((x) => x.id === F.id)) C.faecher.push(F); (bews || []).forEach((b) => { if (!C.bew.some((x) => x.id === b.id)) C.bew.push(b); }); Vault.save(); }],
  chk: ['check', 'Checkliste', (x) => { if (!ORG.abgaben.some((y) => y.id === x.id)) ORG.abgaben.push(x); orgSave(); }],
  liste: ['note', 'Eintragungsliste', (x) => { if (!Listen.all.some((y) => y.id === x.id)) Listen.all.push(x); Listen.save(); }],
  klasse: ['klassen', 'Klasse', ({ c, notes }) => {
    if (S.classes.some((x) => x.id === c.id)) return;
    if (S.classes.some((x) => fold(x.name) === fold(c.name))) c.name += ' (wiederhergestellt)';
    S.classes.push(c); clsSort(); if (notes) S.notes[c.id] = notes;
    save('classes'); save('notes'); bus.emit('classes');
  }],
  schueler: ['users', 'Name aus der Klassenliste', ({ cid, s, i }) => {
    const c = S.classes.find((x) => x.id === cid); if (!c) throw new Error('Die Klasse gibt es nicht mehr. Bitte zuerst die Klasse wiederherstellen.');
    if (!c.students.some((x) => x.id === s.id)) c.students.splice(Math.min(i, c.students.length), 0, s); save('classes'); bus.emit('classes');
  }],
  lp: ['week', 'Unterrichtsplanung', ({ key, e }) => {
    const cur = LP.get(key);
    if (cur && cur.t && e.t && cur.t !== e.t) e.t = cur.t + '\n' + e.t; else if (cur && cur.t && !e.t) e.t = cur.t;
    e.a = ((cur && cur.a) || []).concat(e.a || []); LP.set(key, e);
  }],
};
async function trRestore(id) {
  const r = trTake(id); if (!r) return false;
  const k = TR_KIND[r.kind];
  try { if (k) k[2](r.data); }
  catch (err) { const L = trList(false); L.push(r); Store.set('trash', L); toast(err.message || 'Wiederherstellen hat nicht geklappt.'); return false; }
  if (r.kind === 'lp') { for (const d of (await DB.all('docs')).filter((x) => x.trWith === id)) await trDocBack(d.id); }
  bus.emit('trash'); bus.emit('data'); bus.emit('org'); bus.emit('vault');
  return true;
}
async function trPurge(all) {
  const lim = all ? Infinity : Date.now() - TR_DAYS * 864e5, old = (x) => (all ? true : x.at < lim);
  const L = trList(false), keep = L.filter((x) => !old(x)); if (keep.length !== L.length) Store.set('trash', keep);
  const V = trList(true); if (V) { const k2 = V.filter((x) => !old(x)); if (k2.length !== V.length) { Vault.data.trash = k2; Vault.save(); } }
  for (const d of await DB.all('docs')) if (String(d.kind).startsWith('x-') && (all || (d.trashed || 0) < lim)) await DB.del('docs', d.id);
  bus.emit('trash');
}
setTimeout(() => trPurge(false).catch(() => {}), 5000);
bus.on('vault', () => { if (Vault.open()) setTimeout(() => trPurge(false).catch(() => {}), 500); });
const trLeft = (at) => Math.max(1, TR_DAYS - Math.floor((Date.now() - at) / 864e5));
const trAgo = (at) => { const d = Math.floor((Date.now() - at) / 864e5); return d === 0 ? 'heute gelöscht' : d === 1 ? 'gestern gelöscht' : 'vor ' + d + ' Tagen gelöscht'; };
async function trView(box) {
  const main = Mappe.ui.main, xt = main.querySelector('.km-xtitle');
  const area = h('div', { class: 'mp-scroll km-scroll tr' }); box.replaceChildren(area);
  const draw = async () => {
    const docs = (await DB.all('docs')).filter((d) => String(d.kind).startsWith('x-') && !d.trWith);
    const items = trList(false).map((r) => Object.assign({ src: 's' }, r)).concat((trList(true) || []).map((r) => Object.assign({ src: 'v' }, r)),
      docs.map((d) => ({ id: d.id, src: 'd', kind: d.kind0 || d.kind.slice(2), label: d.trLabel || d.title || d.n || 'Dokument', sub: d.trSub || '', at: d.trashed || 0 }))).sort((a, b) => b.at - a.at);
    const restore = async (x) => { const ok = x.src === 'd' ? await trDocBack(x.id) : await trRestore(x.id); if (ok) toast('Wiederhergestellt: ' + x.label); draw(); };
    const kill = async (x) => {
      if (!(await Dialog.confirm('»' + x.label + '« endgültig löschen? Das lässt sich nicht rückgängig machen.', 'Endgültig löschen', true))) return;
      if (x.src === 'd') await DB.del('docs', x.id); else { trTake(x.id); if (x.kind === 'lp') for (const d of (await DB.all('docs')).filter((y) => y.trWith === x.id)) await DB.del('docs', d.id); }
      bus.emit('trash'); draw();
    };
    const kname = (x) => (TR_KIND[x.kind] ? TR_KIND[x.kind][1] : { mindmap: 'Mindmap', tafel: 'Tafelbild', lpa: 'Anhang' }[x.kind] || 'Dokument');
    const kic = (x) => (TR_KIND[x.kind] ? TR_KIND[x.kind][0] : x.kind === 'lpa' ? 'clip' : 'file');
    const rows = items.map((x) => {
      const row = kmRow(kic(x), x.label || kname(x), kname(x) + (x.sub && x.sub !== kname(x) ? ' · ' + x.sub : '') + ' · ' + trAgo(x.at) + ' · noch ' + trLeft(x.at) + (trLeft(x.at) === 1 ? ' Tag' : ' Tage'), null,
        h('button', { type: 'button', class: 'btn small', onclick: () => restore(x) }, icon('restore', 17), 'Wiederherstellen'));
      return kmSwipe(row, { lead: [{ label: 'Zurück', icon: 'restore', color: 'green', run: () => restore(x) }], trail: [{ label: 'Löschen', icon: 'trash', color: 'red', full: false, destructive: true, run: () => kill(x) }] });
    });
    const empty = async () => { if (!items.length) return; if (!(await Dialog.confirm('Alle ' + items.length + ' Einträge im Papierkorb endgültig löschen?', 'Papierkorb leeren', true))) return; await trPurge(true); draw(); };
    if (xt) xt.replaceChildren(kmPageTitle('Papierkorb', null, items.length ? [h('button', { type: 'button', class: 'btn small danger', onclick: empty }, 'Papierkorb leeren')] : null));
    const note = 'Gelöschtes bleibt ' + TR_DAYS + ' Tage hier.' + (Vault.open() ? '' : ' Einträge aus dem Notenbuch erscheinen nach dem Entsperren.');
    area.replaceChildren(...(items.length ? [kmGroup(null, rows), h('p', { class: 'ios-gf' }, note)] : [emptyState('trash', 'Der Papierkorb ist leer', note)]));
  };
  draw();
}
/* Löschen in der Mappe landet im Papierkorb */
const trRem = (r) => trPut('rem', r.t, 'Erinnerung', r, true);
const trEntry = (e, c) => { const cc = c || S.classes.find((x) => x.id === e.cid), s = cc && cc.students.find((x) => x.id === e.sid); return trPut('entry', (s ? s.name + ': ' : '') + (NB_TYP[e.typ] || 'Eintrag'), (e.fach ? e.fach + ', ' : '') + fmtLong(e.d), e, true); };
const trBew = (C, b) => trPut('bew', b.t || 'Bewertung', fmtLong(b.d) + ' · ' + Object.keys(b.n || {}).length + ' Noten', { cid: Object.keys(Vault.data.classes).find((k) => Vault.data.classes[k] === C), b }, true);

/* ---------- L: Countdown ---------- */
const CD = { get() { return Object.assign({ ev: [], sel: null, unit: 'schul', ferien: true }, Store.get('cd', {})); }, set(v) { Store.set('cd', v); } };
function cdEvents(cfg) {
  const t = isoToday(), c = curClass();
  const list = cfg.ev.filter((x) => x.d >= t && (!x.cid || (c && x.cid === c.id))).map((x) => Object.assign({ own: true }, x));
  if (cfg.ferien) FERIEN_NI.filter(([n, a]) => a > t && !n.startsWith('Ferientag')).slice(0, 3).forEach(([n, a]) => list.push({ id: 'f' + a, t: n, d: a, ferien: true }));
  return list.sort((a, b) => a.d.localeCompare(b.d));
}
function cdSchool(to) {
  let n = 0, d = isoToday();
  while (d < to && n < 400) { const wd = wkDate(d).getDay(); if (wd > 0 && wd < 6 && !wkFrei(d)) n++; d = wkAdd(d, 1); }
  return n;
}
const cdDays = (to) => Math.round((wkDate(to) - wkDate(isoToday())) / 864e5);
async function cdEdit(x, done) {
  const isNew = !x; x = x || { id: uid(), t: '', d: wkAdd(isoToday(), 14), cid: null };
  const c = curClass(), t = h('input', { class: 'inp', id: 'cdT', value: x.t, placeholder: 'zum Beispiel Klassenfahrt oder Mathearbeit', 'data-focus': '' }), d = h('input', { class: 'inp', id: 'cdD', type: 'date', value: x.d });
  let only = !!x.cid;
  const r = await Dialog.open({ title: isNew ? 'Neuer Countdown' : 'Countdown bearbeiten', body: [h('label', { class: 'field' }, h('span', 'Wofür?'), t), h('label', { class: 'field' }, h('span', 'Datum'), d),
    c ? toggle('Nur bei der Klasse ' + c.name + ' zeigen', only, (v) => { only = v; }, 'cdOnly') : null],
  buttons: [isNew ? null : { label: 'Löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: isNew ? 'Hinzufügen' : 'Speichern', value: 'ok', primary: true }].filter(Boolean) });
  const cfg = CD.get();
  if (r === 'del') { cfg.ev = cfg.ev.filter((y) => y.id !== x.id); if (cfg.sel === x.id) cfg.sel = null; }
  else if (r === 'ok') {
    if (!t.value.trim() || !d.value) return toast('Bitte Name und Datum eintragen.');
    x.t = t.value.trim(); x.d = d.value; x.cid = only && c ? c.id : null;
    if (isNew) cfg.ev.push(x); else cfg.ev = cfg.ev.map((y) => (y.id === x.id ? x : y));
    cfg.sel = x.id;
  } else return;
  CD.set(cfg); done();
}
registerTool({
  id: 'countdown', name: 'Countdown', short: 'Countdown', icon: 'hourglass', group: 'fuehrung',
  create(root) {
    const stage = h('div', { class: 'cd-stage' }), chips = h('div', { class: 'cd-chips' }), foot = h('div', { class: 'cd-foot' });
    root.append(h('div', { class: 'cd' }, chips, stage, foot));
    const draw = () => {
      const cfg = CD.get(), list = cdEvents(cfg);
      const cur = list.find((x) => x.id === cfg.sel) || list[0];
      chips.replaceChildren(...list.map((x) => h('button', { type: 'button', class: 'cd-chip' + (cur && x.id === cur.id ? ' on' : ''), onclick: () => { cfg.sel = x.id; CD.set(cfg); draw(); } }, x.ferien ? icon('sun', 17) : icon('flag2', 17), x.t)),
        h('button', { type: 'button', class: 'cd-chip add', onclick: () => cdEdit(null, draw) }, icon('plus', 17), 'Countdown'));
      if (!cur) { stage.replaceChildren(h('div', { class: 'cd-none' }, h('b', 'Noch kein Countdown'), h('span', 'Oben auf »Countdown« tippen und zum Beispiel die Klassenfahrt eintragen.'))); foot.replaceChildren(); return; }
      const days = cdDays(cur.d), school = cdSchool(cur.d), unit = cfg.unit === 'tage' ? 'tage' : 'schul';
      const n = unit === 'tage' ? days : school, word = unit === 'tage' ? (n === 1 ? 'Tag' : 'Tage') : n === 1 ? 'Schultag' : 'Schultage';
      const when = wkDate(cur.d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
      stage.replaceChildren(days <= 0
        ? h('div', { class: 'cd-big today' }, h('span', { class: 'cd-pre' }, 'Heute ist es so weit'), h('b', { class: 'cd-name' }, cur.t))
        : h('div', { class: 'cd-big' }, h('span', { class: 'cd-pre' }, 'noch'), h('b', { class: 'cd-n' }, String(n)), h('span', { class: 'cd-unit' }, word), h('b', { class: 'cd-name' }, cur.t),
          h('span', { class: 'cd-when' }, (cur.ferien ? 'ab ' : 'am ') + when + (unit === 'schul' ? ' · das sind ' + days + (days === 1 ? ' Tag' : ' Tage') : ' · davon ' + school + (school === 1 ? ' Schultag' : ' Schultage')))));
      const el = stage.querySelector('.cd-n'); if (el && !KM_REDUCE()) el.animate([{ transform: 'scale(.86)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: KM_EASE });
      foot.replaceChildren(seg([['schul', 'Schultage'], ['tage', 'Tage']], unit, (v) => { cfg.unit = v; CD.set(cfg); draw(); }),
        ...(cur.own ? [h('button', { type: 'button', class: 'btn small', onclick: () => cdEdit(cfg.ev.find((y) => y.id === cur.id), draw) }, icon('edit', 17), 'Bearbeiten')] : []),
        h('button', { type: 'button', class: 'btn small', onclick: () => cdSettings(draw) }, icon('gear', 17), 'Einstellen'));
    };
    this.draw = draw; draw();
    bus.on('class', () => { if (root.isConnected) draw(); });
    let day = isoToday(); bus.on('tick', () => { if (isoToday() !== day) { day = isoToday(); if (root.isConnected) draw(); } });
  },
  onShow() { if (this.draw) this.draw(); },
});
async function cdSettings(done) {
  const cfg = CD.get();
  const next = FERIEN_NI.filter(([, , b]) => b >= isoToday()).slice(0, 6);
  const span = (a, b) => { const d = (x) => +x.slice(8) + '.' + +x.slice(5, 7) + '.'; return (a === b ? d(a) : d(a) + ' bis ' + d(b)) + b.slice(0, 4); };
  await Dialog.open({ title: 'Countdown', sheet: true, body: [
    iosSec(null, [iosRow(toggle('Ferien in Niedersachsen anzeigen', cfg.ferien, (v) => { cfg.ferien = v; CD.set(cfg); }, 'cdFer'))], 'Schultage zählen ohne Wochenenden, Feiertage und Ferien.'),
    iosSec('Eingetragene Ferien', next.map(([n, a, b]) => iosRow(n, h('span', { class: 'ir-v' }, span(a, b)))))],
  buttons: [{ label: 'Fertig', value: true, primary: true }] });
  done();
}
Object.assign(ICONS, {
  flag2: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
});

