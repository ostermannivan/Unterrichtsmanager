/* ---------- Speicher ---------- */
/* syncKick: meldet dem Abgleich (52) eine Änderung */
let syncKick = null;
/* Speicher voll oder gesperrt: einmal deutlich sagen, statt still etwas zu verlieren */
let vollAt = 0;
function speicherVoll() {
  if (Date.now() - vollAt < 120000) return; vollAt = Date.now();
  setTimeout(() => Dialog.alert('Die letzte Änderung konnte nicht gesichert werden. Leere den Papierkorb oder lösche alte Klassen im Archiv.', 'Der Speicher ist voll'), 0);
}
const Store = {
  get(k, d) { try { const v = localStorage.getItem('um.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('um.' + k, JSON.stringify(v)); } catch (e) { speicherVoll(); } if (syncKick && k.slice(0, 5) !== 'sync.') syncKick(); },
};

const DB = (() => {
  const STORES = ['docs', 'pres', 'presdata', 'vault', 'autobk'];
  const mem = {}; STORES.forEach((s) => (mem[s] = new Map()));
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res) => {
      try {
        const r = indexedDB.open('unterrichtsmanager', 3);
        r.onupgradeneeded = () => { const d = r.result; STORES.forEach((s) => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); }); };
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
        r.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
    return dbp;
  }
  async function run(store, mode, fn) {
    const d = await open();
    if (!d) { const r = fn(null); return r ? r.result : undefined; }
    return new Promise((res, rej) => {
      let rq;
      try {
        const t = d.transaction(store, mode);
        rq = fn(t.objectStore(store));
        t.oncomplete = () => res(rq ? rq.result : undefined);
        t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
      } catch (e) { rej(e); }
    });
  }
  return {
    real: async () => !!(await open()),
    all: (st) => run(st, 'readonly', (s) => (s ? s.getAll() : { result: [...mem[st].values()] })).then((r) => r || []),
    get: (st, id) => run(st, 'readonly', (s) => (s ? s.get(id) : { result: mem[st].get(id) })),
    put: (st, v) => run(st, 'readwrite', (s) => (s ? s.put(v) : (mem[st].set(v.id, v), null))).then((r) => { if (st === 'docs' && syncKick) syncKick(); return r; }),
    del: (st, id) => run(st, 'readwrite', (s) => (s ? s.delete(id) : (mem[st].delete(id), null))).then((r) => { if (st === 'docs' && syncKick) syncKick(); return r; }),
    clear: (st) => run(st, 'readwrite', (s) => (s ? s.clear() : (mem[st].clear(), null))),
  };
})();

/* ---------- Meldungen und Dialoge ---------- */
function toast(msg, ms = 2600) {
  const t = h('div', { class: 'toast' }, msg);
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}
const Dialog = {
  /* Wie auf dem iPad: Formulare mit »Abbrechen« links und »Sichern« rechts oben, kurze Fragen als Hinweisfenster */
  open({ title, body, buttons, wide, sheet }) {
    return new Promise((resolve) => {
      let done = false;
      const close = (v) => { if (done) return; done = true; back.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
      const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(undefined); } };
      const defs = buttons || [{ label: 'Schließen', value: true, primary: true }];
      const mk = (b) => h('button', { type: 'button', class: 'btn' + (b.primary ? ' primary' : '') + (b.danger ? ' danger' : ''), onclick: () => { if (b.check && !b.check()) return; close(typeof b.value === 'function' ? b.value() : b.value); } }, b.label);
      const bodyEl = h('div', { class: 'modal-body' }, body);
      const form = !!wide || !!sheet || !!bodyEl.querySelector('input:not([type=checkbox]):not([type=radio]),textarea,select,.seg,canvas');
      let box;
      if (form) {
        const cancel = defs.find((b) => !b.primary && !b.danger && /^(abbrechen|schließen|zurück|nein)$/i.test(b.label)) || null;
        const prim = defs.find((b) => b.primary) || null;
        const rest = defs.filter((b) => b !== cancel && b !== prim);
        iosForm(bodyEl);
        const nav = h('div', { class: 'ios-nav' }, h('div', { class: 'ios-l' }, cancel ? mk(cancel) : null), title ? h('h2', title) : h('span'), h('div', { class: 'ios-r' }, prim ? mk(prim) : null));
        /* weitere Knöpfe (z. B. »Fach löschen«) wie bei iOS am Ende des Formulars, als schlichte Zeile */
        if (rest.length) bodyEl.append(h('div', { class: 'modal-btns ios-x' }, rest.map(mk)));
        box = h('div', { class: 'modal ios-form' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title || null }, nav, bodyEl);
      } else {
        const order = defs.slice().sort((a, b) => (a.primary || a.danger ? 1 : 0) - (b.primary || b.danger ? 1 : 0));
        box = h('div', { class: 'modal ios-alert', role: 'alertdialog', 'aria-modal': 'true' }, title ? h('h2', title) : null, bodyEl, h('div', { class: 'modal-btns ios-ab' + (order.length > 2 ? ' stack' : '') }, order.map(mk)));
      }
      const back = h('div', { class: 'modal-back', onpointerdown: (e) => { if (e.target === back) close(undefined); } }, box);
      box._close = close;
      document.body.append(back);
      document.addEventListener('keydown', onKey, true);
      const f = box.querySelector('[data-focus]') || box.querySelector('.modal-body input:not([type=checkbox]), .modal-body textarea');
      if (f) setTimeout(() => { f.focus(); if (f.select && f.type !== 'date' && f.type !== 'time') f.select(); }, 40);
    });
  },
  alert(msg, title) { return Dialog.open({ title, body: h('p', msg) }); },
  confirm(msg, okLabel = 'OK', danger = false, title) {
    return Dialog.open({ title, body: h('p', msg), buttons: [{ label: 'Abbrechen', value: false }, { label: okLabel, value: true, primary: !danger, danger }] }).then((v) => !!v);
  },
  prompt(title, value = '', opts = {}) {
    const inp = opts.multiline
      ? h('textarea', { class: 'inp', rows: opts.rows || 8, placeholder: opts.placeholder || '', id: 'dlgInput' })
      : h('input', { class: 'inp', type: opts.type || 'text', placeholder: opts.placeholder || '', id: 'dlgInput', inputmode: opts.inputmode });
    inp.value = value;
    if (!opts.multiline) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.closest('.modal').querySelector('.btn.primary').click(); } });
    return Dialog.open({ title, body: [opts.hint && h('p', { class: 'hint' }, opts.hint), inp], buttons: [{ label: 'Abbrechen', value: null }, { label: opts.ok || 'Übernehmen', value: () => inp.value, primary: true }] }).then((v) => (v == null ? null : v));
  },
};
/* Formulare wie in iOS: Aufeinanderfolgende Felder werden zu einer gruppierten Liste (Bezeichnung links, Wert rechts).
   Die Elemente bleiben dieselben, sie werden nur umgehängt. */
const IF_TITLE = /^(Was\?|Woran\?|Wofür\?|Text|Titel|Was soll .*\?)$/;
function iosForm(body) {
  if (body.querySelector('.ios-group')) return;
  const single = (el) => el.matches('input.inp:not([type=checkbox]),textarea.inp,select.inp');
  const isField = (el) => el.matches('.field:not(.inline),.tu-f,.toggle') || single(el);
  const flat = [];
  [...body.children].forEach((el) => { if (el.classList.contains('row') && el.children.length && [...el.children].every(isField)) flat.push(...el.children); else flat.push(el); });
  if (!flat.some(isField)) return;
  let grp = null; const out = [];
  flat.forEach((el) => {
    if (el.tagName === 'DATALIST') { out.push(el); return; }
    if (el.matches('p.hint') && grp) { el.classList.add('ios-gf'); out.push(el); grp = null; return; }
    if (!isField(el)) { grp = null; out.push(el); return; }
    if (!grp) { grp = h('div', { class: 'ios-group if-group' }); out.push(grp); }
    if (single(el)) { grp.append(h('div', { class: 'wg-row if-row if-full' }, el)); return; }
    el.classList.add('wg-row', 'if-row');
    if (el.classList.contains('toggle')) { el.classList.add('if-tog'); grp.append(el); return; }
    const lab = el.firstElementChild, ctl = lab && lab.nextElementSibling;
    if (!lab || lab.tagName !== 'SPAN' || !ctl || el.children.length > 2) el.classList.add('if-col');
    else if (ctl.tagName === 'TEXTAREA' || (ctl.tagName === 'INPUT' && IF_TITLE.test(lab.textContent.trim()))) { el.classList.add('if-full'); if (!ctl.placeholder) ctl.placeholder = lab.textContent.trim(); }
    else if (!single(ctl) && !ctl.matches('.seg,.stepper')) el.classList.add('if-col');
    else if (ctl.tagName === 'INPUT' && !/^(date|time)$/.test(ctl.type) && lab.textContent.length > 26) { el.classList.add('if-full'); ctl.placeholder = lab.textContent.trim(); }
    if (ctl && ctl.matches('input[type=date],input[type=time]') && ctl.parentNode === el && !el.classList.contains('if-col')) dtLeer(el, ctl);
    grp.append(el);
  });
  body.replaceChildren(...out);
}
/* Leeres Datum/leere Uhrzeit ist auf dem iPad nur ein leerer Fleck: die Zeile zeigt dann »Wählen« */
function dtLeer(row, inp) {
  const set = () => row.classList.toggle('dt-leer', !inp.value);
  inp.addEventListener('input', set); inp.addEventListener('change', set); set(); setTimeout(set, 0);
}
function typingTarget(e) {
  const t = e.target;
  return !!($('.modal-back') || (t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]')));
}

/* ---------- Dateien ---------- */
function pickFiles(accept, multiple) {
  return new Promise((res) => {
    const inp = h('input', { type: 'file', accept, multiple, style: 'position:fixed;left:-9999px' });
    inp.addEventListener('change', () => { const f = [...inp.files]; inp.remove(); res(f); });
    inp.addEventListener('cancel', () => { inp.remove(); res([]); });
    document.body.append(inp); inp.click();
  });
}
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function saveBlob(blob, name) {
  if (IS_IOS && navigator.canShare) {
    try {
      const file = new File([blob], name, { type: blob.type });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name, style: 'display:none' });
  document.body.append(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
}
const readAsDataURL = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
const readAsText = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(file); });
const readAsBuffer = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsArrayBuffer(file); });
function loadImage(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
/* Bild verkleinern, damit Speicher und Sicherung klein bleiben */
async function shrinkImage(file, maxSide = 2000) {
  const url = await readAsDataURL(file);
  const img = await loadImage(url);
  const sc = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * sc), hh = Math.round(img.naturalHeight * sc);
  if (sc === 1 && file.size < 900000) return { src: url, w, h: hh };
  const c = h('canvas', { width: w, height: hh });
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh); x.drawImage(img, 0, 0, w, hh);
  return { src: c.toDataURL('image/jpeg', 0.86), w, h: hh };
}
/* Einseitiges PDF aus einem JPEG (ohne Bibliothek) */
function jpegToPdf(jpeg, iw, ih) {
  const land = iw >= ih, PW = land ? 842 : 595, PH = land ? 595 : 842, m = 24;
  const sc = Math.min((PW - 2 * m) / iw, (PH - 2 * m) / ih), w = iw * sc, hh = ih * sc, x = (PW - w) / 2, y = (PH - hh) / 2;
  const enc = new TextEncoder(), parts = [], xref = []; let off = 0;
  const push = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); off += b.length; };
  const obj = (n, body) => { xref[n] = off; push(n + ' 0 obj\n' + body + '\nendobj\n'); };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  xref[4] = off;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  push(jpeg); push('\nendstream\nendobj\n');
  const c = `q ${w.toFixed(2)} 0 0 ${hh.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;
  obj(5, `<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
  const xo = off;
  push('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) push(String(xref[i]).padStart(10, '0') + ' 00000 n \n');
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
function dataURLBytes(url) { const b = atob(url.split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
const canvasBlob = (c, type, q) => new Promise((res) => c.toBlob(res, type, q));
function safeName(s) { return (s || 'Unbenannt').replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 60) || 'Unbenannt'; }
function fmtDate(ts) { const d = new Date(ts); return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`; }
