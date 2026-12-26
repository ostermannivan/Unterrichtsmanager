/* ===== ruhiger, flüssiger, Geburtstage, alles als PDF, Sicherung ===== */
const KM_REDUCE = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const KM_EASE = 'cubic-bezier(.2,.8,.2,1)';
Object.assign(ICONS, {
  cake: '<path d="M4 21h16"/><path d="M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7"/><path d="M5 16c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 5 0"/><path d="M12 12V8"/><path d="M12 5.5c.8-.8.8-1.7 0-2.5-.8.8-.8 1.7 0 2.5z"/><path d="M8 12V9M16 12V9"/>',
  party: '<path d="M4 20l4.5-12L16 15.5z"/><path d="M14 4l.5 2M19 6l-1.5 1.5M20 11l-2-.3M11 3.5c1 1.5 1 3 0 4.5M17.5 3c-1 2 .2 3.4 2 3"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>'
});

/* ---------- B: Übergänge ---------- */
function kmEnter(el, dy = 8) {
  if (!el || !el.animate) return;
  el.animate(KM_REDUCE() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: KM_EASE });
}
/* Wechsel zwischen Mappe und Unterricht */
(() => {
  let was = document.body.classList.contains('m-mappe');
  new MutationObserver(() => {
    const now = document.body.classList.contains('m-mappe');
    if (now !== was) { was = now; const p = $('#panes'); if (p) kmEnter(p, 0); }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
/* Zahlen in Kacheln zählen kurz hoch */
(() => {
  const run = (b) => {
    if (b.dataset.cnt) return; b.dataset.cnt = '1';
    const to = parseInt(b.textContent, 10); if (!(to > 0) || KM_REDUCE()) return;
    const t0 = performance.now(), d = Math.min(600, 260 + to * 40);
    const step = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); b.textContent = String(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); };
    b.textContent = '0'; requestAnimationFrame(step);
  };
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches && n.matches('.km-tile b')) run(n); else if (n.querySelectorAll) n.querySelectorAll('.km-tile b').forEach(run); } })
    .observe(document.body, { childList: true, subtree: true });
})();

/* Blätter: fahren mit Federung hoch, schließen weich und lassen sich nach unten wegziehen */
function kmSheet(onclose) {
  const box = h('div', { class: 'modal wide km-sheet', role: 'dialog', 'aria-modal': 'true' });
  let back, gone = false;
  const onKey = (e) => { if (e.key !== 'Escape') return; const all = document.querySelectorAll('.modal-back'); if (all[all.length - 1] !== back) return; e.stopPropagation(); close(); };
  const close = () => {
    if (gone || !back.isConnected) return; gone = true;
    document.removeEventListener('keydown', onKey, true);
    if (KM_REDUCE()) back.remove();
    else { back.classList.add('closing'); back.style.pointerEvents = 'none'; box.style.transform = 'translateY(100%)'; setTimeout(() => back.remove(), 230); }
    if (onclose) onclose();
  };
  back = h('div', { class: 'modal-back km-back', onpointerdown: (e) => { if (e.target === back) close(); } }, box);
  /* Ziehen am Kopf des Blatts */
  let y0 = null, dy = 0, t0 = 0, pid = null;
  box.addEventListener('pointerdown', (e) => {
    const head = e.target.closest('.km-shh');
    if (!head || e.target.closest('button,input,select,textarea,a,.seg') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    y0 = e.clientY; dy = 0; t0 = e.timeStamp; pid = e.pointerId;
  });
  box.addEventListener('pointermove', (e) => {
    if (y0 == null || e.pointerId !== pid) return;
    dy = Math.max(0, e.clientY - y0);
    if (dy > 4) { if (!box.classList.contains('drag')) { box.classList.add('drag'); try { box.setPointerCapture(pid); } catch (err) { /* egal */ } } box.style.transform = `translateY(${dy}px)`; }
  });
  const up = (e) => {
    if (y0 == null || e.pointerId !== pid) return;
    const v = dy / Math.max(1, e.timeStamp - t0); y0 = null; box.classList.remove('drag');
    if (dy > 140 || (dy > 40 && v > 0.6)) close(); else box.style.transform = '';
  };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  document.body.append(back); document.addEventListener('keydown', onKey, true);
  return { box, close, alive: () => back.isConnected && !gone };
}

/* ---------- E: Alles als PDF ---------- */
/* Ein Blatt wird unsichtbar im Format A4 gesetzt und dann Wort für Wort als echte PDF-Schrift übertragen. */
const PDF_PT = 0.75;
const PDF_MAP = { '✓': 'x', '✔': 'x', '✗': '-', '→': '->', '←': '<-', '≥': '>=', '≤': '<=', '−': '–', '\u2009': ' ', '\u202f': ' ', '\u200b': '', '⌀': 'Ø', '★': '*', '☆': '*' };
const PDF_OK = /[\u0000-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/;
const pdfSafe = (t) => [...t].map((ch) => (PDF_MAP[ch] != null ? PDF_MAP[ch] : PDF_OK.test(ch) ? ch : '')).join('');
const pdfFremd = (ch) => PDF_MAP[ch] == null && !PDF_OK.test(ch) && !/[\u2600-\u27bf\ufe00-\ufe0f\u{1f000}-\u{1faff}●○\ud800-\udfff]/u.test(ch);
function pdfCol(css) {
  const m = /rgba?\(([^)]+)\)/.exec(css || ''); if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number), a = p.length > 3 ? p[3] : 1;
  if (!(a > 0.02)) return null;
  return [0, 1, 2].map((i) => Math.round(p[i] * a + 255 * (1 - a)));
}
function pdfPaginate(box, ch) {
  const top = () => box.getBoundingClientRect().top;
  const rel = (el) => { const r = el.getBoundingClientRect(), t = top(); return [r.top - t, r.bottom - t]; };
  box.querySelectorAll('.el-print,h1,h2,h3,p,li,tr,.pdf-keep,.ps-room,.el-print>div,.el-print>section').forEach((el) => {
    if (el.closest('.ps-room') && !el.classList.contains('ps-room')) return;
    if (el.parentElement && el.parentElement.closest('tr')) return;
    const cs = getComputedStyle(el);
    const [a, b] = rel(el);
    const pg = Math.floor(a / ch), end = (pg + 1) * ch;
    const force = (cs.breakBefore === 'page' || cs.pageBreakBefore === 'always') && a % ch > 1;
    const heading = /^H[1-3]$/.test(el.tagName) && end - b < 70 && a % ch > 1;
    if (!force && !heading && (b - a >= ch || Math.floor((b - 1) / ch) === pg)) return;
    const gap = end - a;
    if (el.tagName === 'TR') {
      const n = Math.max(1, [...el.children].reduce((s, td) => s + (td.colSpan || 1), 0));
      const tb = el.closest('table'), th = tb && tb.tHead && tb.tHead.rows[0];
      const sp = h('tr', { class: 'pdf-gap' }, h('td', { colspan: n, style: `height:${gap}px;padding:0;border:0;background:none` }));
      el.before(sp);
      if (th && el.parentElement !== tb.tHead) { const hc = th.cloneNode(true); hc.classList.add('pdf-rep'); el.before(hc); }
      const [a2] = rel(sp); if (a2 + gap > end + 1) sp.firstChild.style.height = Math.max(0, end - a2) + 'px';
    } else {
      const mt = parseFloat(cs.marginTop) || 0; el.style.marginTop = (mt + gap) + 'px';
    }
  });
}
async function domPdf(kids, opt = {}) {
  await loadJsPdf();
  const land = !!opt.land, PW = land ? 841.89 : 595.28, PH = land ? 595.28 : 841.89, M = land ? 34 : 48;
  const cw = (PW - 2 * M) / PDF_PT, ch = (PH - 2 * M) / PDF_PT;
  const box = h('div', { class: 'pdfcap' + (land ? ' land' : ''), lang: 'de', style: `width:${cw}px` }, kids);
  const host = h('div', { class: 'pdfcap-host', 'aria-hidden': 'true' }, box);
  document.body.append(host);
  try {
    box.querySelectorAll('.ps-room').forEach((pr) => {
      const room = pr.querySelector('.sp-room'); if (!room) return;
      const k = Math.min(cw / SP_W, (ch - 90) / SP_H);
      pr.style.width = SP_W * k + 'px'; pr.style.height = SP_H * k + 'px'; room.style.transform = `scale(${k})`;
    });
    box.querySelectorAll('table').forEach((t) => { const r = t.tBodies[0] && t.tBodies[0].rows[0], f = r && r.cells[0]; if (f && /^\s*\d+\.?\s*$/.test(f.textContent)) t.classList.add('pdf-nr'); });
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    /* knapp zu lang: enger setzen, damit keine einzelne Zeile auf die nächste Seite rutscht */
    box.querySelectorAll('.el-print').forEach((ep) => { let hh = ep.getBoundingClientRect().height; if (hh > ch && hh < ch * 1.3) { ep.classList.add('pdf-tight'); hh = ep.getBoundingClientRect().height; if (hh > ch && hh < ch * 1.12) ep.style.fontSize = '90%'; } });
    pdfPaginate(box, ch);
    const B = box.getBoundingClientRect(), pages = Math.max(1, Math.ceil((B.height - 2) / ch));
    const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', orientation: land ? 'landscape' : 'portrait', compress: true });
    for (let i = 1; i < pages; i++) doc.addPage('a4', land ? 'landscape' : 'portrait');
    const X = (x) => M + (x - B.left) * PDF_PT;
    const onPage = (y) => { const yy = y - B.top, p = Math.min(pages - 1, Math.max(0, Math.floor(yy / ch))); return [p, M + (yy - p * ch) * PDF_PT]; };
    /* Flächen und Linien, über Seitengrenzen aufgeteilt */
    const rectPart = (x, y0, w, y1, fn) => {
      const p0 = onPage(y0 + 0.01)[0], p1 = onPage(y1 - 0.01)[0];
      for (let p = p0; p <= p1; p++) {
        const a = Math.max(y0, B.top + p * ch), b = Math.min(y1, B.top + (p + 1) * ch);
        if (b - a < 0.3) continue;
        doc.setPage(p + 1); fn(X(x), M + (a - B.top - p * ch) * PDF_PT, w * PDF_PT, (b - a) * PDF_PT, a === y0, b === y1);
      }
    };
    const paintBox = (el, cs, r) => {
      if (r.width < 0.5 || r.height < 0.5) return;
      const bg = pdfCol(cs.backgroundColor), rad = parseFloat(cs.borderTopLeftRadius) || 0;
      const bw = ['Top', 'Right', 'Bottom', 'Left'].map((s) => (cs['border' + s + 'Style'] !== 'none' ? parseFloat(cs['border' + s + 'Width']) || 0 : 0));
      const bc = ['Top', 'Right', 'Bottom', 'Left'].map((s) => pdfCol(cs['border' + s + 'Color']));
      const k = el.offsetWidth ? r.width / el.offsetWidth : 1;
      const uni = bw.every((w) => w === bw[0]) && bc.every((c) => c && bc[0] && c.join() === bc[0].join());
      if (rad > 0.5 && onPage(r.top)[0] === onPage(r.bottom - 0.01)[0]) {
        const [p, y] = onPage(r.top); doc.setPage(p + 1);
        const rr = Math.min(rad * k, r.width / 2, r.height / 2) * PDF_PT;
        if (bg) doc.setFillColor(...bg);
        if (uni && bw[0] > 0) { doc.setDrawColor(...bc[0]); doc.setLineWidth(bw[0] * k * PDF_PT); }
        const mode = bg && uni && bw[0] > 0 ? 'FD' : bg ? 'F' : uni && bw[0] > 0 ? 'S' : null;
        if (mode) doc.roundedRect(X(r.left), y, r.width * PDF_PT, r.height * PDF_PT, rr, rr, mode);
        return;
      }
      if (bg) rectPart(r.left, r.top, r.width, r.bottom, (x, y, w, hh) => { doc.setFillColor(...bg); doc.rect(x, y, w, hh, 'F'); });
      if (!bw.some((w) => w > 0)) return;
      rectPart(r.left, r.top, r.width, r.bottom, (x, y, w, hh, isTop, isBot) => {
        const line = (i, x1, y1, x2, y2) => { if (!(bw[i] > 0) || !bc[i]) return; doc.setDrawColor(...bc[i]); doc.setLineWidth(bw[i] * k * PDF_PT); doc.line(x1, y1, x2, y2); };
        const o = (i) => (bw[i] * k * PDF_PT) / 2;
        if (isTop) line(0, x, y + o(0), x + w, y + o(0));
        if (isBot) line(2, x, y + hh - o(2), x + w, y + hh - o(2));
        line(3, x + o(3), y, x + o(3), y + hh);
        line(1, x + w - o(1), y, x + w - o(1), y + hh);
      });
    };
    const rg = document.createRange();
    const paintText = (node, el, cs) => {
      const raw = node.textContent; if (!raw || !raw.trim()) return;
      const er = el.getBoundingClientRect(), k = el.offsetWidth ? er.width / el.offsetWidth : 1;
      const fs = parseFloat(cs.fontSize) * k, col = pdfCol(cs.color) || [0, 0, 0];
      const fam = /^\s*"?(times|georgia|serif)/i.test(cs.fontFamily) ? 'times' : 'helvetica';
      const bold = (parseInt(cs.fontWeight, 10) || 400) >= 600, it = cs.fontStyle === 'italic';
      const up = cs.textTransform === 'uppercase' ? (t) => t.toUpperCase() : (t) => t;
      const ls = parseFloat(cs.letterSpacing) || 0;
      const put = (t, rect) => {
        const s = pdfSafe(up(t)); if (!s.trim()) return;
        const [p, y] = onPage(rect.bottom - 0.215 * fs); doc.setPage(p + 1);
        doc.setFont(fam, bold && it ? 'bolditalic' : bold ? 'bold' : it ? 'italic' : 'normal');
        doc.setFontSize(fs * PDF_PT); doc.setTextColor(...col);
        doc.text(s, X(rect.left), y, { baseline: 'alphabetic', charSpace: ls ? ls * k * PDF_PT : 0 });
      };
      const bild = (t, q, un) => {
        const z = 5, ho = fs * 1.3, cv = h('canvas', { width: Math.ceil((q.width + 2) * z), height: Math.ceil(ho * z) }), g = cv.getContext('2d'), [p, y] = onPage(un - ho); doc.setPage(p + 1);
        g.font = `${it ? 'italic ' : ''}${bold ? 700 : 400} ${fs * z}px ${cs.fontFamily}`; g.fillStyle = `rgb(${col})`; g.fillText(t, 0, cv.height - 0.215 * fs * z); doc.addImage(cv.toDataURL('image/png'), 'PNG', X(q.left), y, (cv.width / z) * PDF_PT, ho * PDF_PT);
      };
      const re = /\S+/g; let m;
      while ((m = re.exec(raw))) {
        rg.setStart(node, m.index); rg.setEnd(node, m.index + m[0].length);
        const rs = [...rg.getClientRects()].filter((x) => x.width > 0.1);
        if (!rs.length) continue;
        if (rs.length === 1 && [...m[0]].some(pdfFremd)) {
          /* Zeichen, die die PDF-Schrift nicht kennt (√, π), kommen als kleines Bild auf dieselbe Grundlinie */
          const teil = (i) => { rg.setStart(node, m.index + i); rg.setEnd(node, m.index + i + 1); return rg.getBoundingClientRect(); }, W = [...m[0]], g = W.findIndex((c) => !pdfFremd(c)), un = (g < 0 ? rs[0] : teil(g)).bottom;
          W.forEach((c, i) => { const q = teil(i); if (!pdfFremd(c)) { put(c, q); return; } bild(c, q, un); }); continue;
        }
        if (rs.length === 1) { put(m[0], rs[0]); continue; }
        /* Wort über zwei Zeilen (Silbentrennung): Zeichen nach Zeilen aufteilen */
        let seg = '', segR = null, lastTop = null;
        for (let i = 0; i < m[0].length; i++) {
          rg.setStart(node, m.index + i); rg.setEnd(node, m.index + i + 1);
          const cr = [...rg.getClientRects()].reverse().find((x) => x.width > 0.1); if (!cr) continue;
          if (lastTop != null && Math.abs(cr.top - lastTop) > fs * 0.5) { put(seg + '-', segR); seg = ''; segR = null; }
          if (!segR) segR = cr; seg += m[0][i]; lastTop = cr.top;
        }
        if (seg) put(seg, segR);
      }
    };
    const paintImg = (el, r) => {
      try {
        const lein = el.tagName === 'CANVAS'; if (lein ? el.width : el.complete && el.naturalWidth) {
          const [p, y] = onPage(r.top); doc.setPage(p + 1);
          const cv = lein ? el : h('canvas', { width: el.naturalWidth, height: el.naturalHeight }); if (!lein) cv.getContext('2d').drawImage(el, 0, 0);
          doc.addImage(cv.toDataURL('image/png'), 'PNG', X(r.left), y, r.width * PDF_PT, r.height * PDF_PT);
        }
      } catch (e) { /* Bild auslassen */ }
    };
    const walk = (el) => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return;
      const r = el.getBoundingClientRect();
      if (el !== box) paintBox(el, cs, r);
      for (const n of el.childNodes) {
        if (n.nodeType === 3) paintText(n, el, cs);
        else if (n.nodeType === 1) { if (n.tagName === 'IMG' || n.tagName === 'CANVAS') paintImg(n, n.getBoundingClientRect()); else if (n.tagName.toLowerCase() !== 'svg') walk(n); }
      }
    };
    walk(box);
    if (pages > 1) for (let p = 1; p <= pages; p++) { doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(140, 140, 140); doc.text('Seite ' + p + ' von ' + pages, PW - M, PH - M / 2, { align: 'right' }); }
    return doc.output('blob');
  } finally { host.remove(); }
}
function printSheet(kids, mode) {
  if (KMSET().blank) kids.forEach((k) => { if (k && k.querySelectorAll) k.querySelectorAll('td').forEach((td) => { if (/^[–\-\/]$/.test(td.textContent.trim())) td.textContent = ''; }); });
  const first = kids.map((k) => (k && k.querySelector ? (k.matches('h1') ? k : k.querySelector('h1,.ka-dk b')) : null)).find(Boolean);
  const title = first ? first.textContent.trim() : 'Druck';
  pdfPreview(domPdf(kids, { land: !!mode }), pdfName(title), title, !!mode);
}

/* PDF-Vorschau: öffnet sofort mit Platzhalter, die Seiten erscheinen, sobald sie fertig sind */
async function pdfPreview(src, name, title, land) {
  presSetup();
  let blob = null, file = null, url = null;
  const skel = h('div', { class: 'pdfv-skel' + (land ? ' land' : '') }, h('i', { class: 'w40 big' }), h('i', { class: 'w70' }), h('i'), h('i'), h('i', { class: 'w90' }), h('i'), h('i', { class: 'w60' }), h('i'), h('i', { class: 'w80' }));
  const stage = h('div', { class: 'pdfv-stage' }, skel);
  const sh = kmSheet(() => { if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); });
  sh.box.classList.add('pdfv');
  const canShareFiles = () => !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
  const share = async () => { try { await navigator.share({ files: [file], title }); } catch (e) { if (e && e.name !== 'AbortError') toast('Teilen hat nicht geklappt.'); } };
  const save = () => { if (!url) return; const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); };
  const open = () => { if (!url) return; const w = window.open(url, '_blank'); if (!w) save(); };
  let goShare = false; try { goShare = !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'])], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { goShare = false; }
  const go = h('button', { type: 'button', class: 'btn small primary pdfv-go', disabled: true, onclick: () => (canShareFiles() ? share() : open()) }, icon('print', 18), goShare ? 'Drucken oder teilen' : 'Öffnen und drucken');
  const saveBtn = h('button', { type: 'button', class: 'btn small', disabled: true, onclick: save }, icon('save', 18), 'Als Datei sichern');
  sh.box.append(kmSheetHead(h('button', { type: 'button', class: 'btn small', onclick: sh.close }, 'Schließen'), h('div', { class: 'km-shtitle' }, h('h2', title), h('small', name)), go),
    stage, h('div', { class: 'pdfv-foot' }, saveBtn, h('span', { class: 'mp-dim' }, goShare ? 'Im nächsten Fenster »Drucken« wählen oder »In Dateien sichern«.' : 'Die PDF öffnet sich im Browser, dort drucken.')));
  try { blob = await src; } catch (e) { console.warn(e); stage.replaceChildren(h('div', { class: 'pdfv-wait' }, 'Die PDF ließ sich nicht erstellen.')); return; }
  file = new File([blob], name, { type: 'application/pdf' }); url = URL.createObjectURL(blob);
  go.disabled = false; saveBtn.disabled = false;
  try {
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise, pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i), w = Math.max(600, Math.min((stage.clientWidth || 900) - 40, 1400)), v0 = pg.getViewport({ scale: 1 }), sc = (w / v0.width) * Math.min(2, window.devicePixelRatio || 1);
      const vp = pg.getViewport({ scale: sc }), cv = h('canvas', { class: 'pdfv-page', width: Math.round(vp.width), height: Math.round(vp.height) });
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; pages.push(cv);
    }
    stage.replaceChildren(...pages); pages.forEach((p) => kmEnter(p, 6));
  } catch (e) { console.warn(e); stage.replaceChildren(h('div', { class: 'pdfv-wait' }, 'Die Vorschau lässt sich hier nicht zeigen. Die PDF selbst ist fertig.')); }
}

/* ---------- C: Geburtstage ---------- */
const GEB_DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const gebD = (iso) => new Date(iso + 'T12:00:00');
const gebIso = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
function gebOn(geb, year) { const m = +geb.slice(5, 7), d = +geb.slice(8, 10); const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0; return year + '-' + pad2(m) + '-' + pad2(m === 2 && d === 29 && !leap ? 28 : d); }
/* Geburtstage von »back« Tagen zurück bis »ahead« Tage voraus */
function gebList(c, back, ahead) {
  if (!Vault.open()) return [];
  const t = gebD(isoToday()), out = [];
  c.students.forEach((s) => {
    const g = kmGeb(s.id); if (!/^\d{4}-\d{2}-\d{2}$/.test(g)) return;
    [t.getFullYear() - 1, t.getFullYear(), t.getFullYear() + 1].forEach((y) => {
      const iso = gebOn(g, y), diff = Math.round((gebD(iso) - t) / 864e5);
      if (diff >= -back && diff <= ahead) out.push({ s, iso, diff, age: y - +g.slice(0, 4) });
    });
  });
  return out.sort((a, b) => a.diff - b.diff || a.s.name.localeCompare(b.s.name, 'de'));
}
function gebBack() { return gebD(isoToday()).getDay() === 1 ? 2 : 0; } /* montags auch das Wochenende */
function gebWhen(x) {
  const d = gebD(x.iso), dm = pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.';
  if (x.diff === 0) return 'heute, wird ' + x.age;
  if (x.diff === 1) return 'morgen, wird ' + x.age;
  if (x.diff < 0) return 'war am ' + GEB_DAYS[d.getDay()] + ' (' + dm + '), ' + x.age + ' Jahre';
  return 'am ' + GEB_DAYS[d.getDay()] + ', ' + dm + ', wird ' + x.age;
}
function kmGebWidget(c) {
  if (KMSET().hideGeb) return null;
  if (!Vault.open() || !c.students.length) return null;
  const any = c.students.some((s) => kmGeb(s.id));
  const menu = (e) => mpPop(e.currentTarget, [['upload', 'Geburtstage eintragen', () => gebImport(c)], any ? ['cal', 'In den iPad-Kalender', () => gebCalendar(c)] : null]);
  const right = h('button', { type: 'button', class: 'km-link km-gebmore', onclick: menu, 'aria-label': 'Geburtstage: weitere Möglichkeiten' }, icon('more', 18));
  if (!any) return kmGroup('Geburtstage', [kmRow('cake', 'Noch keine Geburtstage eingetragen', null, () => gebImport(c))], { right });
  const L = gebList(c, gebBack(), 7);
  const rows = L.map((x) => kmRow(h('span', { class: 'km-cake' + (x.diff === 0 ? ' today' : '') }, icon('cake', 20)), x.s.name, gebWhen(x), () => kmStudent(c, x.s),
    x.diff <= 0 ? h('button', { type: 'button', class: 'btn small km-party', onclick: (e) => { e.stopPropagation(); gebParty(x.s); } }, icon('party', 16), 'Feiern') : null, x.diff === 0 ? 'km-geb-today' : ''));
  return kmGroup('Geburtstage', rows, { empty: 'In den nächsten 7 Tagen hat niemand Geburtstag.', right });
}
/* An der Tafel feiern: großer Gruß mit Konfetti, nur der Vorname */
function gebParty(s) {
  const first = kmName(s).first || natName(s.name);
  const cv = h('canvas', { class: 'geb-cv' });
  let raf = 0;
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const close = () => { cancelAnimationFrame(raf); ov.classList.add('out'); setTimeout(() => ov.remove(), 260); document.removeEventListener('keydown', onKey, true); };
  const ov = h('div', { class: 'geb-party', role: 'dialog', 'aria-label': 'Geburtstag feiern', onclick: () => close() }, cv,
    h('div', { class: 'geb-msg' }, h('div', { class: 'geb-ico' }, icon('cake', 72)), h('h1', 'Alles Gute zum Geburtstag,'), h('h2', first + '!'), h('small', 'Antippen zum Schließen')));
  document.addEventListener('keydown', onKey, true);
  document.body.append(ov);
  if (KM_REDUCE()) return;
  const ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const cols = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF', '#FF9F45', '#2EC4B6'];
  const P = Array.from({ length: 160 }, () => ({ x: Math.random() * cv.width, y: -Math.random() * cv.height * 0.8, w: (6 + Math.random() * 8) * dpr, hh: (8 + Math.random() * 10) * dpr, vy: (1.6 + Math.random() * 2.6) * dpr, vx: (Math.random() - 0.5) * 1.6 * dpr, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.2, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  const tick = (t) => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const fade = Math.max(0, Math.min(1, (9000 - (t - t0)) / 1500));
    ctx.globalAlpha = fade;
    P.forEach((p) => {
      p.x += p.vx + Math.sin(p.a) * 0.6; p.y += p.vy; p.a += p.va; if (p.y > cv.height + 20 && t - t0 < 6000) { p.y = -20; p.x = Math.random() * cv.width; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.hh / 2, p.w, p.hh * Math.abs(Math.cos(p.a * 1.3))); ctx.restore();
    });
    if (fade > 0 && ov.isConnected) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
/* Kalenderdatei: jedes Jahr wiederkehrend, Hinweis um 7 Uhr */
function gebIcsText(c) {
  const st = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = (t) => String(t).replace(/[\\;,]/g, (m) => '\\' + m);
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Unterrichtsmanager//Geburtstage//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + esc('Geburtstage ' + c.name)];
  c.students.forEach((s) => {
    const g = kmGeb(s.id); if (!/^\d{4}-\d{2}-\d{2}$/.test(g)) return;
    const g2 = g.slice(5) === '02-29' ? g.slice(0, 5) + '02-28' : g, d1 = gebD(g2); d1.setDate(d1.getDate() + 1);
    L.push('BEGIN:VEVENT', 'UID:geb-' + s.id + '-' + c.id + '@unterrichtsmanager', 'DTSTAMP:' + st, 'DTSTART;VALUE=DATE:' + g2.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + gebIso(d1).replace(/-/g, ''), 'RRULE:FREQ=YEARLY',
      'SUMMARY:' + esc('Geburtstag: ' + s.name + ' (' + c.name + ')'), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc('Geburtstag: ' + natName(s.name)), 'TRIGGER:PT7H', 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.join('\r\n') + '\r\n';
}
async function gebCalendar(c) {
  const n = c.students.filter((s) => kmGeb(s.id)).length;
  const r = await Dialog.open({ title: 'Geburtstage in den Kalender', body: [h('p', n + (n === 1 ? ' Geburtstag' : ' Geburtstage') + ' aus ' + mpClassLabel(c) + ' kommen als jährlicher Termin in deinen Kalender, mit einer Mitteilung am Morgen um 7 Uhr. So erinnert dich dein iPad auch, wenn die App geschlossen ist.'),
    h('p', { class: 'hint' }, 'Wenn dein Kalender über iCloud abgeglichen wird, liegen dort Name und Geburtsdatum. Am besten beim Hinzufügen einen eigenen Kalender »Schule« wählen.')],
  buttons: [{ label: 'Abbrechen', value: null }, { label: 'Als Datei sichern', value: 'file' }, { label: 'Zum Kalender hinzufügen', value: 'cal', primary: true }] });
  if (!r) return;
  const blob = new Blob([gebIcsText(c)], { type: 'text/calendar;charset=utf-8' }), name = 'Geburtstage ' + c.name + '.ics';
  if (r === 'file') { saveBlob(blob, name); return; }
  const url = URL.createObjectURL(blob), a = h('a', { href: url }); if (!IS_IOS) a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
/* Sammel-Import: Zeilen wie »Nachname, Vorname; TT.MM.JJJJ« */
function gebParseDate(t) {
  let m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t); if (m) return m[1] + '-' + pad2(+m[2]) + '-' + pad2(+m[3]);
  m = /(\d{1,2})\.(\d{1,2})\.(\d{2,4})/.exec(t); if (!m) return null;
  let y = +m[3]; if (m[3].length === 2) y += y <= new Date().getFullYear() % 100 ? 2000 : 1900;
  const d = +m[1], mo = +m[2]; if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return y + '-' + pad2(mo) + '-' + pad2(d);
}
const gebNorm = (t) => t.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
function gebMatch(c, text) {
  const idx = new Map(c.students.map((s) => [gebNorm(s.name), s])), ok = [], miss = [];
  text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((line) => {
    const iso = gebParseDate(line);
    const nameTxt = line.replace(/(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\.\d{1,2}\.\d{2,4})/, ' ').replace(/[;\t]/g, ' ');
    const s = idx.get(gebNorm(nameTxt));
    if (s && iso) ok.push({ s, iso }); else miss.push(line);
  });
  return { ok, miss };
}
async function gebImport(c) {
  if (!Vault.open()) { toast('Bitte zuerst das Notenbuch entsperren.'); Mappe.open('noten'); return; }
  const ta = h('textarea', { class: 'inp', rows: 8, 'data-focus': '', placeholder: 'Eine Zeile je Schüler, zum Beispiel:\nKrause, Mia; 11.05.2012\nBerg, Anna 03.09.2011' });
  const prev = h('div', { class: 'geb-prev' });
  const paint = () => {
    const { ok, miss } = gebMatch(c, ta.value);
    prev.replaceChildren(ok.length || miss.length ? h('p', { class: 'hint' }, ok.length + (ok.length === 1 ? ' Name erkannt' : ' Namen erkannt') + (miss.length ? ', ' + miss.length + (miss.length === 1 ? ' Zeile' : ' Zeilen') + ' nicht zugeordnet' : '')) : '',
      ok.length ? h('div', { class: 'geb-ok' }, ok.map((x) => h('div', h('span', x.s.name), h('b', kmDate(x.iso))))) : '',
      miss.length ? h('div', { class: 'geb-miss' }, h('b', 'Nicht zugeordnet:'), miss.map((m) => h('div', m))) : '');
  };
  ta.addEventListener('input', paint);
  const fileBtn = h('button', { type: 'button', class: 'btn small', onclick: async () => { const f = await pickFiles('.csv,.txt,text/csv,text/plain', false); if (f.length) { ta.value = await readAsText(f[0]); paint(); } } }, icon('upload', 16), 'Aus Datei (CSV)');
  const ok = await Dialog.open({ title: 'Geburtstage für ' + mpClassLabel(c), wide: true, body: [h('p', { class: 'hint' }, 'Liste einfügen oder Datei wählen. Namen werden auch erkannt, wenn Vor- und Nachname vertauscht sind. Bleibt nur auf diesem Gerät, im Notenbuch-Speicher.'), ta, h('div', { class: 'row wrap' }, fileBtn), prev],
    buttons: [{ label: 'Abbrechen', value: false }, { label: 'Übernehmen', value: true, primary: true }] });
  if (!ok) return;
  const { ok: list } = gebMatch(c, ta.value);
  if (!list.length) { toast('Keine Zeile ließ sich einem Namen zuordnen.'); return; }
  list.forEach((x) => { kmInfo(x.s.id).geb = x.iso; }); Vault.save();
  toast(list.length + (list.length === 1 ? ' Geburtstag eingetragen' : ' Geburtstage eingetragen')); Mappe.drawMain();
}
/* Bausteine in der Übersicht, für bestehende Einstellungen einmal einschalten */
(() => {
  if (!MP_WIDGETS.some((w) => w[0] === 'geburtstage')) MP_WIDGETS.splice(1, 0, ['geburtstage', 'Geburtstage']);
  if (!MP_WDEF.includes('geburtstage')) MP_WDEF.splice(1, 0, 'geburtstage');
  if (!Store.get('ov.v25', false)) {
    const st = Store.get('mp.widgets', null);
    if (Array.isArray(st)) { if (!st.some((x) => x.id === 'geburtstage')) st.splice(Math.min(1, st.length), 0, { id: 'geburtstage', on: true }); Store.set('mp.widgets', st); }
    Store.set('ov.v25', true);
  }
})();

/* ---------- F: Sicherung ---------- */
const BK_DAYS = 14;
function bkAge() { const t = Store.get('bk.last', 0); return t ? Math.floor((Date.now() - t) / 864e5) : null; }
/* Wiederherstellen: zeigt vorher, was in der Datei steckt */
async function bkConfirm(b) {
  const cls = Array.isArray(b.classes) ? b.classes : [], n = cls.reduce((a, c) => a + ((c.students || []).length), 0);
  const v = b.vault && b.vault.plain && b.vault.data;
  const bew = v && v.classes ? Object.values(v.classes).reduce((a, C) => a + ((C && C.bew) || []).length, 0) : null;
  const lists = b.extra && Array.isArray(b.extra.eintr) ? b.extra.eintr.length : 0;
  const rows = [
    ['Gespeichert am', b.date ? fmtDate(Date.parse(b.date)) + ', ' + new Date(b.date).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : 'unbekannt'],
    ['Klassen und Gruppen', cls.length + ' (' + n + ' Namen)'],
    ['Stundenplan', b.plan && b.plan.cells ? Object.keys(b.plan.cells).length + ' Stunden eingetragen' : 'keiner'],
    ['Notenbuch', !b.vault ? 'nicht enthalten' : v ? (bew != null ? bew + ' Bewertungen, ' : '') + (v.rem || []).length + ' Erinnerungen, ' + (v.entries || []).length + ' Einträge' : 'verschlüsselt (öffnet sich mit dem damaligen Passwort)'],
    ['Eintragungslisten', String(lists)],
    ['Unterrichtsplanung', (b.extra && b.extra.lp ? Object.keys(b.extra.lp).length : 0) + ' Stunden, ' + (b.docs || []).filter((d) => d && d.kind === 'lpa').length + ' Anhänge'],
    ['Mindmaps und Tafelbilder', String((b.docs || []).filter((d) => d && (d.kind === 'mindmap' || d.kind === 'tafel')).length)]];
  return Dialog.open({ title: 'Sicherung laden?', wide: true, body: [h('table', { class: 'bk-tab' }, h('tbody', rows.map(([k, x]) => h('tr', h('th', k), h('td', x))))),
    h('p', { class: 'hint' }, 'Stundenplan, Notizen und Namenslisten aus der Datei ersetzen die vorhandenen. Mindmaps und Tafelbilder werden ergänzt.' + (b.vault ? ' Das Notenbuch wird durch das aus der Sicherung ersetzt.' : '') + ' Tipp: Vorher eine aktuelle Sicherung speichern.')],
  buttons: [{ label: 'Abbrechen', value: false }, { label: 'Laden', value: true, primary: true }] });
}

