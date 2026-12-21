
'use strict';
/* ---------- Helfer ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const SVGNS = 'http://www.w3.org/2000/svg';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad2 = (n) => String(n).padStart(2, '0');

function setAttrs(e, a, svg) {
  if (!a) return;
  for (const k in a) {
    const v = a[k];
    if (v == null || v === false) continue;
    if (k === 'class') { if (svg) e.setAttribute('class', v); else e.className = v; }
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'value' && !svg) e.value = v;
    else if (k === 'checked' && !svg) e.checked = !!v;
    else e.setAttribute(k, v === true ? '' : v);
  }
}
function appendKids(e, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false || k === true) continue;
    e.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
}
function isAttrs(a) { return a && typeof a === 'object' && !a.nodeType && !Array.isArray(a); }
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (!isAttrs(attrs)) { kids.unshift(attrs); attrs = null; }
  setAttrs(e, attrs); appendKids(e, kids); return e;
}
function sv(tag, attrs, ...kids) {
  const e = document.createElementNS(SVGNS, tag);
  if (!isAttrs(attrs)) { kids.unshift(attrs); attrs = null; }
  setAttrs(e, attrs, true); appendKids(e, kids); return e;
}

/* ---------- Icons (eigene Strichzeichnungen, 24er Raster) ---------- */
const ICONS = {
  heute: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><circle cx="8.5" cy="15" r="1.2" fill="currentColor" stroke="none"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M9.5 2.5h5M12 6V2.5"/>',
  ampel: '<rect x="7.5" y="2" width="9" height="20" rx="4.5"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6" fill="currentColor"/>',
  auftrag: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4"/>',
  zufall: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><g fill="currentColor" stroke="none"><circle cx="8.6" cy="8.6" r="1.3"/><circle cx="15.4" cy="15.4" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="15.4" cy="8.6" r="1.3"/><circle cx="8.6" cy="15.4" r="1.3"/></g>',
  mindmap: '<circle cx="12" cy="12" r="3"/><circle cx="4.5" cy="6" r="2"/><circle cx="19.5" cy="6" r="2"/><circle cx="4.5" cy="18" r="2"/><circle cx="19.5" cy="18" r="2"/><path d="M9.6 10.2 6.2 7.2M14.4 10.2l3.4-3M9.6 13.8l-3.4 3M14.4 13.8l3.4 3"/>',
  tafel: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8.5 21l1.5-4M15.5 21 14 17M7 12c1.8-3 2.6 1.5 4.6-1s2.4 1 5.4-1.4"/>',
  praes: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/><path d="M10.4 7.6l4 2.4-4 2.4z" fill="currentColor"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM20 14v.5M14 20v-.5"/>',
  vote: '<path d="M5 20v-8M12 20V5M19 20v-5"/>',
  klassen: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.2c2.7.3 4.5 2.5 4.5 5.8"/>',
  archiv: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
  split: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M12 4v16"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  undo: '<path d="M8 7 4 11l4 4"/><path d="M4 11h10a5 5 0 0 1 0 10h-3"/>',
  redo: '<path d="M16 7l4 4-4 4"/><path d="M20 11H10a5 5 0 0 0 0 10h3"/>',
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/>',
  pen: '<path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  marker: '<path d="M9 14 17.5 5.5l3 3L12 17z"/><path d="M9 14l-2 5 5-2M4 21h6"/>',
  eraser: '<path d="M8 20 3.5 15.5a1.5 1.5 0 0 1 0-2.1L13 4l7 7-9 9z"/><path d="M8 20h12M9 8l7 7"/>',
  cursor: '<path d="M5 3l14 8-6 1.5L10 19z"/>',
  hand: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5v-6a1.5 1.5 0 0 1 3 0V11M14 6.5a1.5 1.5 0 0 1 3 0V12M17 9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-5-2.6L4 13.5a1.5 1.5 0 0 1 2.5-1.7L8 14"/>',
  text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  node: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M12 10v4M10 12h4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.7"/><path d="M4 18l5-5 3.5 3.5L15 14l5 5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L12 6.3M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
  upload: '<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 20h14"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  zoomin: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M11 8.5v5M8.5 11h5"/>',
  zoomout: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M8.5 11h5"/>',
  fit: '<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/><rect x="9" y="9.5" width="6" height="5" rx="1"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  sound: '<path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  edit: '<path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  grid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  shuffle: '<path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.7 0 2.9-1.1 4-2.7M21 7h-3.5c-1.7 0-2.9 1.1-4 2.7"/><path d="M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><rect x="8" y="6" width="8" height="3" rx="0.8"/><g fill="currentColor" stroke="none"><circle cx="9" cy="13" r="1"/><circle cx="12" cy="13" r="1"/><circle cx="15" cy="13" r="1"/><circle cx="9" cy="17" r="1"/><circle cx="12" cy="17" r="1"/><circle cx="15" cy="17" r="1"/></g>',
  sport: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M12 5v12M7.5 9v4M15.5 9h2v2h-2v2h2M8 21h8M12 17v4"/>',
  show: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M9 14l3-7 3 7M10.2 11.5h3.6M8 21h8"/>',
  ruler: '<path d="M3 16 16 3l5 5L8 21z"/><path d="M7.5 12.5 9 14M10.5 9.5 12 11M13.5 6.5 15 8"/>',
  tri: '<path d="M2.5 19h19L12 7z"/><path d="M9 19a3 3 0 0 1 6 0"/>',
  compass: '<circle cx="12" cy="4.5" r="1.6"/><path d="M11.4 6 7 20M12.6 6 17 20M6 14.5a9 9 0 0 0 12 0"/>',
  fx: '<path d="M4 20V4M4 20h16"/><path d="M5.5 17c4 0 4.5-11 8.5-11s3 6 5.5 6"/>',
  tpl: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  cover: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 12h18v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor"/>',
  laser: '<circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M12 4v2.5M12 17.5V20M4 12h2.5M17.5 12H20M6.3 6.3l1.8 1.8M15.9 15.9l1.8 1.8M6.3 17.7l1.8-1.8M15.9 8.1l1.8-1.8"/>',
  spot: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="4.5"/>',
  thumb: '<path d="M7 11v9H4v-9zM7 11l4-7.5c1.5 0 2.5 1 2.5 2.5V10H18a2 2 0 0 1 2 2.3l-1 6A2 2 0 0 1 17 20H7"/>',
  skip: '<path d="M6 5l9 7-9 7z" fill="currentColor"/><path d="M18 5v14"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 9.5a4.25 4.25 0 0 1 0 8.5z"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
  swap: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="5.5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18.5" cy="12" r="1.9"/></g>',
  grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g>',
  up: '<path d="M5 15l7-7 7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  ritual: '<path d="M4 6.5 5.5 8 8 5.5M11 7h9M4 12 5.5 13.5 8 11M11 12.5h9M4 17.5 5.5 19 8 16.5M11 18h9"/>',
  grade: '<path d="M6 3h10l3 3v15H6z"/><path d="M9.5 15.5 11.6 9h.8l2.1 6.5M10.2 13.4h3.6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2"/>',
  todo: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9.5l1.5 1.5L12 8.5M14 10h2.5M8 15l1.5 1.5L12 14M14 15.5h2.5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17M12 13v5M9.5 15.5h5"/>',
  gear: '<path d="M18.76 10.20 L21.07 10.44 L21.07 13.56 L18.76 13.80 L18.06 15.51 L19.51 17.31 L17.31 19.51 L15.51 18.06 L13.80 18.76 L13.56 21.07 L10.44 21.07 L10.20 18.76 L8.49 18.06 L6.69 19.51 L4.49 17.31 L5.94 15.51 L5.24 13.80 L2.93 13.56 L2.93 10.44 L5.24 10.20 L5.94 8.49 L4.49 6.69 L6.69 4.49 L8.49 5.94 L10.20 5.24 L10.44 2.93 L13.56 2.93 L13.80 5.24 L15.51 5.94 L17.31 4.49 L19.51 6.69 L18.06 8.49Z"/><circle cx="12" cy="12" r="3"/>',
};
function icon(name, size = 22) {
  const s = sv('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'ic', 'aria-hidden': 'true' });
  s.innerHTML = ICONS[name] || '';
  return s;
}
function ibtn(ic, title, onclick, cls = '') {
  return h('button', { class: 'ibtn ' + cls, title, 'aria-label': title, type: 'button', onclick }, icon(ic));
}

/* ---------- Speicher ---------- */
const Store = {
  get(k, d) { try { const v = localStorage.getItem('um.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('um.' + k, JSON.stringify(v)); } catch (e) { /* voll oder gesperrt */ } },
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
    all: (st) => run(st, 'readonly', (s) => (s ? s.getAll() : { result: [...mem[st].values()] })).then((r) => r || []),
    get: (st, id) => run(st, 'readonly', (s) => (s ? s.get(id) : { result: mem[st].get(id) })),
    put: (st, v) => run(st, 'readwrite', (s) => (s ? s.put(v) : (mem[st].set(v.id, v), null))),
    del: (st, id) => run(st, 'readwrite', (s) => (s ? s.delete(id) : (mem[st].delete(id), null))),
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
  open({ title, body, buttons, wide }) {
  return new Promise((resolve) => {
    let done = false;
    const close = (v) => { if (done) return; done = true; back.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(undefined); } };
    const defs = buttons || [{ label: 'Schließen', value: true, primary: true }];
    const mk = (b) => h('button', { type: 'button', class: 'btn' + (b.primary ? ' primary' : '') + (b.danger ? ' danger' : ''), onclick: () => close(typeof b.value === 'function' ? b.value() : b.value) }, b.label);
    const bodyEl = h('div', { class: 'modal-body' }, body);
    const form = !!wide || !!bodyEl.querySelector('input:not([type=checkbox]):not([type=radio]),textarea,select,.seg,canvas');
    let box;
    if (form) {
      const cancel = defs.find((b) => !b.primary && !b.danger && /^(abbrechen|schließen|zurück|nein)$/i.test(b.label)) || null;
      const prim = defs.find((b) => b.primary) || null;
      const rest = defs.filter((b) => b !== cancel && b !== prim);
      const nav = h('div', { class: 'ios-nav' }, h('div', { class: 'ios-l' }, cancel ? mk(cancel) : null), title ? h('h2', title) : h('span'), h('div', { class: 'ios-r' }, prim ? mk(prim) : null));
      box = h('div', { class: 'modal ios-form' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title || null }, nav, bodyEl, rest.length ? h('div', { class: 'modal-btns ios-x' }, rest.map(mk)) : null);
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

/* ---------- Audio-Sitzung und Mikrofon ---------- */
/* Die Audio-Sitzung steht auf »playback«, damit Töne am iPad trotz Stummschalter klingen. Damit gibt Safari das Mikrofon
   aber nicht frei. Solange ein Mikrofon läuft, steht die Sitzung deshalb auf »play-and-record«. */
const MicSession = {
  n: 0,
  type() { return this.n ? 'play-and-record' : 'playback'; },
  apply() { try { if (navigator.audioSession && navigator.audioSession.type !== this.type()) navigator.audioSession.type = this.type(); } catch (e) { /* älteres iPadOS */ } },
};
if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async function (c) {
    MicSession.n++; MicSession.apply();
    let s; try { s = await gum(c); } catch (e) { MicSession.n = Math.max(0, MicSession.n - 1); MicSession.apply(); throw e; }
    let live = s.getTracks().length;
    s.getTracks().forEach((t) => { const st = t.stop.bind(t); let done = false; t.stop = () => { st(); if (done) return; done = true; if (--live <= 0) { MicSession.n = Math.max(0, MicSession.n - 1); MicSession.apply(); } }; });
    return s;
  };
}
/* Klare Meldung, warum das Mikrofon nicht läuft */
function micErrorText(e) {
  const n = e && e.name;
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'Das Mikrofon ist für diese Seite gesperrt. Am iPad: Einstellungen › Apps › Safari › Mikrofon › Fragen oder Erlauben. Am Mac in Safari: Einstellungen › Websites › Mikrofon.';
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Es wurde kein Mikrofon gefunden.';
  if (n === 'NotReadableError' || n === 'AbortError') return 'Das Mikrofon wird gerade von einer anderen App benutzt. Bitte die andere App schließen und noch einmal versuchen.';
  return 'Das Mikrofon ließ sich nicht starten' + (n ? ' (' + n + ').' : '.');
}

/* ---------- Ton ---------- */
const Snd = {
  ctx: null,
  unlock() { MicSession.apply(); try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { /* kein Ton */ } return this.ctx; },
  tone(freq, start, dur, vol = 0.25, type = 'sine') {
    const c = this.ctx; if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    const t = c.currentTime + start;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  },
  gong() { this.unlock(); [660, 880, 660, 880, 660, 880].forEach((f, i) => this.tone(f, i * 0.32, 0.3, 0.3)); },
  ding() { this.unlock(); this.tone(523, 0, 0.9, 0.22); this.tone(784, 0.02, 0.9, 0.12); },
  tick() { this.unlock(); this.tone(900, 0, 0.05, 0.08, 'square'); },
  nbuf: null,
  noise(start, dur, vol, ftype, freq, q = 0.8) {
    const c = this.ctx; if (!c) return;
    if (!this.nbuf) { this.nbuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + start;
    src.buffer = this.nbuf; src.loop = true; f.type = ftype; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur / 3)); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(c.destination); src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  },
  /* Ton erst abspielen, wenn das iPad die Audio-Ausgabe aufgeweckt hat */
  play(name) {
    const c = this.unlock();
    if (c && c.state !== 'running' && c.resume) c.resume().then(() => this.playNow(name)).catch(() => this.playNow(name));
    else this.playNow(name);
  },
  playNow(name) {
    const T = (f, s, d, v, ty) => this.tone(f, s, d, v, ty);
    switch (name) {
      case 'gong': [[98, 0.34], [147.5, 0.2], [196.4, 0.16], [262, 0.1], [331, 0.07]].forEach(([f, v]) => T(f, 0, 3.8, v)); this.noise(0, 0.25, 0.12, 'lowpass', 500); break;
      case 'glocke': this.ding(); break;
      case 'ruhe': [784, 659, 523].forEach((f, i) => { T(f, i * 0.55, 1.6, 0.2); T(f * 2, i * 0.55, 0.9, 0.05); }); break;
      case 'richtig': [523, 659, 784, 1047].forEach((f, i) => T(f, i * 0.09, 0.5, 0.2, 'triangle')); break;
      case 'falsch': T(160, 0, 0.5, 0.22, 'sawtooth'); T(113, 0.02, 0.5, 0.22, 'sawtooth'); break;
      case 'applaus': for (let i = 0; i < 170; i++) { const t = Math.random() * 2.8, env = Math.min(1, t / 0.4) * Math.min(1, (3 - t) / 1.2); this.noise(t, 0.03 + Math.random() * 0.04, 0.16 * env + 0.02, 'bandpass', 1200 + Math.random() * 1800, 0.9); } break;
      case 'trommel': { let t = 0; while (t < 1.9) { this.noise(t, 0.06, 0.1 + t * 0.12, 'lowpass', 500 + t * 300); t += 0.07 - t * 0.02; } this.noise(1.95, 1.6, 0.3, 'highpass', 4000); T(70, 1.95, 0.5, 0.4); break; }
      case 'tusch': [0, 0.17, 0.34].forEach((t) => T(392, t, 0.14, 0.14, 'sawtooth')); [523, 659, 784].forEach((f) => T(f, 0.52, 1.2, 0.11, 'sawtooth')); break;
      case 'countdown': [0, 1, 2].forEach((t) => T(880, t, 0.18, 0.25, 'square')); T(1320, 3, 0.8, 0.25, 'square'); break;
    }
  },
};
/* Die erste Berührung weckt die Audio-Ausgabe */
(() => { const first = () => { Snd.unlock(); document.removeEventListener('pointerdown', first, true); }; document.addEventListener('pointerdown', first, true); })();
const SOUNDS = [['gong', 'Gong'], ['glocke', 'Glocke'], ['ruhe', 'Ruhesignal'], ['richtig', 'Richtig'], ['falsch', 'Falsch'], ['applaus', 'Applaus'], ['trommel', 'Trommelwirbel'], ['tusch', 'Tusch'], ['countdown', '3 – 2 – 1']];

const bus = { m: {}, on(ev, fn) { (this.m[ev] = this.m[ev] || []).push(fn); }, emit(ev, d) { (this.m[ev] || []).forEach((f) => { try { f(d); } catch (e) { console.error(e); } }); } };
function shuffled(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- Daten ---------- */
const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const defaultPeriods = () => [['1', '07:45', '08:30'], ['2', '08:35', '09:20'], ['3', '09:40', '10:25'], ['4', '10:30', '11:15'], ['5', '11:30', '12:15'], ['6', '12:20', '13:05']]
  .map(([label, start, end]) => ({ label, start, end }));
const S = {
  classes: Store.get('classes', []),
  currentClass: Store.get('currentClass', null),
  plan: Store.get('plan', { periods: defaultPeriods(), cells: {} }),
  notes: Store.get('notes', {}),
  settings: Object.assign({ autoClass: true, wake: false, fingerDraw: false }, Store.get('settings', {})),
};
/* Zuletzt geändert je Klasse (für die Sortierung der Klassenliste) */
const clsMod = { get: (id) => (Store.get('cls.mod', {}) || {})[id], touch() { const c = curClass(); if (!c) return; const m = Store.get('cls.mod', {}) || {}; m[c.id] = Date.now(); Store.set('cls.mod', m); } };
function save(k) { Store.set(k, S[k]); if (k === 'classes' || k === 'plan') clsMod.touch(); }
function curClass() { return S.classes.find((c) => c.id === S.currentClass) || null; }
function className(id) { const c = S.classes.find((x) => x.id === id); return c ? c.name : ''; }
function setClass(id) { S.currentClass = id || null; save('currentClass'); bus.emit('class'); }
function hm(s) { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; }
function lessonInfo(now = new Date()) {
  const d = now.getDay() - 1, mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const out = { day: d, cur: null, next: null };
  if (d < 0 || d > 4) return out;
  S.plan.periods.forEach((p, i) => {
    const a = hm(p.start), b = hm(p.end); if (a == null || b == null) return;
    const cell = S.plan.cells[d + '-' + i] || null;
    if (mins >= a && mins < b) out.cur = { i, p, cell, left: Math.ceil(b - mins) };
    else if (mins < a && !out.next && cell && (cell.fach || cell.klasse)) out.next = { i, p, cell, inMin: Math.ceil(a - mins) };
  });
  return out;
}
function cellLabel(cell) { return cell ? [cell.fach, cell.klasse].filter(Boolean).join(' ') : ''; }

/* ---------- Werkzeuge und Oberfläche ---------- */
const Tools = [], toolById = {};
function registerTool(t) { Tools.push(t); toolById[t.id] = t; }

const Shell = {
  panes: [], active: 0, split: false, ratio: Store.get('ratio', 0.58), lastLessonKey: null,
  init() {
    this.panes = [{ el: $('#paneA'), tool: null }, { el: $('#paneB'), tool: null }];
    this.buildRail(); this.applyTheme();
    try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.applyTheme()); } catch (e) { /* ältere Browser */ }
    this.panes.forEach((p, i) => p.el.addEventListener('pointerdown', () => this.setActive(i), true));
    $('#btnSplit').append(icon('split'));
    $('#btnSplit').onclick = () => this.toggleSplit();
    const fsEl = document.documentElement, canFs = fsEl.requestFullscreen || fsEl.webkitRequestFullscreen;
    $('#btnFull').append(icon('full'));
    if (!canFs) $('#btnFull').hidden = true;
    $('#btnFull').onclick = () => {
      const cur = document.fullscreenElement || document.webkitFullscreenElement;
      try {
        if (cur) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else { const r = (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl); if (r && r.catch) r.catch(() => {}); }
      } catch (e) { /* nicht erlaubt */ }
    };
    const sb = $('#btnSound'); sb.append(icon('bell'));
    const pop = h('div', { class: 'pop sound-pop', hidden: true }, h('b', 'Töne'), h('div', { class: 'sound-grid' }, SOUNDS.map(([k, l]) => h('button', { type: 'button', class: 'btn small', onclick: () => Snd.play(k) }, l))));
    document.body.append(pop);
    sb.onclick = () => { pop.hidden = !pop.hidden; sb.classList.toggle('on', !pop.hidden); if (!pop.hidden) { Snd.unlock(); const r = sb.getBoundingClientRect(); pop.style.top = r.bottom + 8 + 'px'; pop.style.right = Math.max(8, window.innerWidth - r.right - 60) + 'px'; } };
    document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !sb.contains(e.target)) { pop.hidden = true; sb.classList.remove('on'); } }, true);
    const div = $('#divider');
    div.addEventListener('pointerdown', (e) => {
      div.setPointerCapture(e.pointerId);
      const mv = (ev) => { const r = $('#panes').getBoundingClientRect(); this.ratio = clamp((ev.clientX - r.left) / r.width, 0.25, 0.75); this.applyRatio(); };
      const up = () => { div.removeEventListener('pointermove', mv); div.removeEventListener('pointerup', up); div.removeEventListener('pointercancel', up); Store.set('ratio', this.ratio); };
      div.addEventListener('pointermove', mv); div.addEventListener('pointerup', up); div.addEventListener('pointercancel', up);
    });
    $('#classSel').addEventListener('change', (e) => setClass(e.target.value || null));
    bus.on('classes', () => this.fillClasses());
    bus.on('class', () => this.fillClasses());
    this.fillClasses();
    $('#lessonChip').onclick = () => this.show('heute');
    Mode.init();
    if (Mode.cur === 'mappe') { Mode.busy = true; this.show('mappe', 0); Mode.busy = false; }
    else {
      const last = Store.get('lastTools', [Store.get('lastU', 'tafel'), null]);
      let first = toolById[last[0]] && !Mode.MAPPE.includes(last[0]) ? last[0] : Store.get('lastU', 'tafel'); if (!toolById[first] || Mode.MAPPE.includes(first)) first = 'tafel';
      this.show(first, 0);
      if (Store.get('split', false)) this.toggleSplit(true, last[1] && !Mode.MAPPE.includes(last[1]) ? last[1] : null);
    }
    this.tick(); setInterval(() => this.tick(), 1000);
    this.applyWake();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.applyWake(); });
  },
  fillClasses() {
    const sel = $('#classSel');
    sel.replaceChildren(h('option', { value: '' }, 'Keine Klasse'), ...S.classes.map((c) => h('option', { value: c.id }, c.name)));
    sel.value = curClass() ? S.currentClass : '';
  },
  applyRatio() { this.panes[0].el.style.flex = this.split ? String(this.ratio) : '1'; this.panes[1].el.style.flex = String(1 - this.ratio); },
  ensure(tool) {
    if (tool.root) return;
    tool.root = h('div', { class: 'tool tool-' + tool.id });
    try { tool.create(tool.root); } catch (e) { console.error(e); tool.root.append(h('p', { class: 'hint pad' }, 'Dieses Werkzeug konnte nicht geladen werden.')); }
  },
  show(id, p = this.active) {
    const tool = toolById[id]; if (!tool) return;
    if (Mode.route(id)) return;
    if (!this.split) p = 0;
    const pane = this.panes[p], other = this.panes[1 - p], prev = pane.tool;
    if (prev === tool) return;
    this.ensure(tool);
    if (other.tool === tool) {
      if (this.split && prev) { other.el.replaceChildren(prev.root); other.tool = prev; } else other.tool = null;
      pane.el.replaceChildren(tool.root); pane.tool = tool;
      if (this.split && prev && prev.onShow) prev.onShow();
      else if (prev && prev.onHide) prev.onHide();
    } else {
      if (prev && prev.onHide) prev.onHide();
      pane.el.replaceChildren(tool.root); pane.tool = tool;
    }
    if (tool.onShow) tool.onShow();
    this.refresh();
  },
  /* Leiste nach Einsatzhäufigkeit: das Wichtigste oben, Selteneres aufklappbar unter »Mehr«. Die Reihenfolge lässt sich anpassen. */
  RAIL_DEFAULT: { main: ['tafel', 'timer', 'ampel', 'praes', 'auftrag', 'mindmap', 'zufall', 'rituale'], more: ['teams', 'turnier', 'sport', 'qr', 'vote'] },
  railCfg() {
    const st = Store.get('rail', null), d = this.RAIL_DEFAULT, ok = (a) => (Array.isArray(a) ? a.filter((id, i) => toolById[id] && id !== 'einst' && id !== 'szene' && !Mode.MAPPE.includes(id) && a.indexOf(id) === i) : []);
    const cfg = st ? { main: ok(st.main), more: ok(st.more).filter((id) => !st.main.includes(id)) } : { main: ok(d.main), more: ok(d.more) };
    Tools.forEach((t) => { if (t.id !== 'einst' && t.id !== 'szene' && !Mode.MAPPE.includes(t.id) && !cfg.main.includes(t.id) && !cfg.more.includes(t.id)) (d.more.includes(t.id) ? cfg.more : cfg.main).push(t.id); });
    return cfg;
  },
  buildRail() {
    const rail = $('#rail'), cfg = this.railCfg();
    const btn = (id, cls) => {
      const t = toolById[id];
      return h('button', { class: 'rail-btn' + (cls ? ' ' + cls : ''), 'data-tool': t.id, type: 'button', title: t.name, onclick: () => { this.closeMore(); this.show(t.id); } }, icon(t.icon, 19), h('span', t.short || t.name));
    };
    this.cfgMain = cfg.main; this.cfgMore = cfg.more;
    this.moreIds = cfg.more.slice();
    this.mainBtns = cfg.main.map((id) => btn(id));
    if (this.moreBox) this.moreBox.remove();
    this.moreBox = h('div', { class: 'pop rail-more', id: 'railMore', hidden: true });
    this.moreBtn = h('button', { class: 'rail-btn rail-more-btn', type: 'button', title: 'Weitere Werkzeuge', 'aria-controls': 'railMore', 'aria-expanded': 'false', onclick: () => this.setMore(this.moreBox.hidden) }, icon('more', 19), h('span', 'Mehr'));
    this.railTools = h('div', { class: 'rail-tools' }, this.mainBtns);
    this.einstBtn = btn('einst', 'rail-einst');
    /* Einstellungen gibt es in der Mappe; im Unterricht (an der Tafel) braucht es den Knopf nicht */
    this.einstBtn.hidden = true;
    rail.replaceChildren(this.railTools, this.moreBtn, h('div', { class: 'rail-fill' }), this.einstBtn);
    document.body.append(this.moreBox);
    this.btnFn = btn;
    this.fitRail();
    if (!this.railRO && window.ResizeObserver) { this.railRO = new ResizeObserver(() => this.fitRail()); this.railRO.observe(rail); }
    if (this.panes.length && this.panes[0].tool) this.refresh();
  },
  /* Was nicht in die Leiste passt, wandert ins Menü »Mehr«; ganz unten steht »Leiste anpassen« */
  fitRail() {
    const rail = $('#rail'); if (!rail || !this.mainBtns) return;
    const W = rail.clientWidth; if (!W) return;
    this.mainBtns.forEach((b) => { b.hidden = false; });
    const cs = getComputedStyle(rail), pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const reserve = 128 + this.einstBtn.offsetWidth + 12;
    const avail = W - pad - reserve;
    let used = 0; const over = [];
    this.mainBtns.forEach((b, i) => {
      used += b.offsetWidth + 2;
      if (used > avail) { b.hidden = true; over.push(this.cfgMain[i]); }
    });
    this.overIds = over;
    this.moreIds = over.concat(this.cfgMore);
    const items = [];
    over.forEach((id) => items.push(this.btnFn(id, 'rail-pop-btn')));
    if (over.length && this.cfgMore.length) items.push(h('div', { class: 'rail-pop-sep' }));
    this.cfgMore.forEach((id) => items.push(this.btnFn(id, 'rail-pop-btn')));
    if (items.length) items.push(h('div', { class: 'rail-pop-sep' }));
    items.push(h('button', { type: 'button', class: 'rail-btn rail-pop-btn rail-edit', onclick: () => { this.closeMore(); railDialog(); } }, icon('grip', 19), h('span', 'Leiste anpassen')));
    this.moreBox.replaceChildren(...items);
    if (this.panes.length && this.panes[0].tool) this.refresh();
  },
  closeMore() { if (this.moreBox && !this.moreBox.hidden) this.setMore(false); },
  setRail(order) { const i = order.indexOf('|'); Store.set('rail', { main: order.slice(0, i < 0 ? order.length : i), more: i < 0 ? [] : order.slice(i + 1) }); this.buildRail(); },
  applyTheme() {
    const mp = typeof Mode !== 'undefined' && Mode.cur === 'mappe';
    const t = mp ? S.settings.mappeTheme || 'dunkel' : S.settings.theme || 'hell'; let dark = t === 'dunkel';
    try { if (t === 'auto') dark = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { /* bleibt hell */ }
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.body.classList.toggle('mp-light', mp && !dark);
    ['salbei', 'lavendel', 'pfirsich'].forEach((p) => document.body.classList.toggle('pal-' + p, S.settings.palette === p));
    if (typeof Mode !== 'undefined') Mode.paintTheme(dark);
    bus.emit('theme');
  },
  setMore(open) {
    this.moreBox.hidden = !open;
    if (open) {
      const r = this.moreBtn.getBoundingClientRect();
      this.moreBox.style.top = Math.round(r.bottom + 6) + 'px';
      const left = Math.min(Math.round(r.left), window.innerWidth - 250);
      this.moreBox.style.left = Math.max(8, left) + 'px';
      if (!this._moreOut) {
        this._moreOut = (e) => { if (!this.moreBox.hidden && !this.moreBox.contains(e.target) && !this.moreBtn.contains(e.target)) this.setMore(false); };
        document.addEventListener('pointerdown', this._moreOut, true);
      }
    }
    this.refresh();
  },
  setActive(i) { if (!this.split) i = 0; if (i !== this.active) { this.active = i; this.refresh(); } },
  isActive(tool) { return this.panes[this.active].tool === tool; },
  isShown(tool) { return this.panes[0].tool === tool || (this.split && this.panes[1].tool === tool); },
  toggleSplit(on = !this.split, toolId) {
    if (on && Mode.cur === 'mappe') return;
    this.split = on; Store.set('split', on);
    $('#paneB').hidden = !on; $('#divider').hidden = !on;
    $('#btnSplit').classList.toggle('on', on);
    $('#panes').classList.toggle('is-split', on);
    if (on) {
      const left = this.panes[0].tool;
      let id = toolId && toolById[toolId] && toolById[toolId] !== left ? toolId : (left && left.id === 'timer' ? 'ampel' : 'timer');
      this.show(id, 1);
    } else {
      const t = this.panes[1].tool;
      if (t) { if (t.onHide) t.onHide(); this.panes[1].tool = null; this.panes[1].el.replaceChildren(); }
      this.active = 0;
    }
    this.applyRatio(); this.refresh();
    const l = this.panes[0].tool; if (l && l.onShow) l.onShow();
  },
  refresh() {
    const a = this.panes[this.active].tool, b = this.split ? this.panes[1 - this.active].tool : null;
    $$('.rail-btn').forEach((btn) => {
      btn.classList.toggle('on', !!a && btn.dataset.tool === a.id);
      btn.classList.toggle('on2', !!b && btn.dataset.tool === b.id);
    });
    /* Tier-Szene gehört zur Ampel */
    if (a && a.id === 'szene') $$('.rail-btn[data-tool="ampel"]').forEach((btn) => btn.classList.add('on'));
    /* Steht das aktive Werkzeug im Menü »Mehr«, ist der Knopf markiert */
    this.moreBtn.classList.toggle('on', !!a && this.moreIds.includes(a.id));
    this.moreBtn.classList.toggle('open', !this.moreBox.hidden);
    this.moreBtn.setAttribute('aria-expanded', String(!this.moreBox.hidden));
    if (!this.moreBtn.querySelector('.rail-caret')) this.moreBtn.append(h('span', { class: 'rail-caret', 'aria-hidden': 'true' }, '▾'));
    this.panes.forEach((p, i) => p.el.classList.toggle('active', this.split && i === this.active));
    $('#toolTitle').textContent = a ? a.name : '';
    Store.set('lastTools', [this.panes[0].tool && this.panes[0].tool.id, this.panes[1].tool && this.panes[1].tool.id]);
    if (Mode.cur === 'unterricht' && this.panes[0].tool && !Mode.MAPPE.includes(this.panes[0].tool.id)) { Store.set('lastU', this.panes[0].tool.id); Store.set('lastU2', this.split && this.panes[1].tool ? this.panes[1].tool.id : null); }
    if (Mode.cur === 'mappe') $('#toolTitle').textContent = 'Mappe';
  },
  tick() {
    const now = new Date();
    $('#clock').textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    const li = lessonInfo(now), chip = $('#lessonChip');
    if (li.cur) {
      const lab = cellLabel(li.cur.cell);
      chip.hidden = false;
      chip.replaceChildren(h('b', li.cur.p.label + '. Std'), lab ? ' ' + lab + ' ' : ' ', h('span', { class: 'chip-dim' }, 'noch ' + li.cur.left + ' min'));
    } else if (li.next) {
      chip.hidden = false;
      chip.replaceChildren(h('span', { class: 'chip-dim' }, 'Als Nächstes '), h('b', li.next.p.label + '. Std'), ' ' + cellLabel(li.next.cell) + ' ', h('span', { class: 'chip-dim' }, li.next.p.start));
    } else chip.hidden = true;
    const key = li.cur ? li.day + '-' + li.cur.i : null;
    if (key !== this.lastLessonKey) {
      this.lastLessonKey = key;
      if (key && S.settings.autoClass && li.cur.cell && li.cur.cell.klasse) {
        const c = S.classes.find((x) => x.name.trim().toLowerCase() === li.cur.cell.klasse.trim().toLowerCase());
        if (c && c.id !== S.currentClass) setClass(c.id);
      }
      bus.emit('lesson');
    }
    bus.emit('tick', now);
  },
  wakeLock: null,
  async applyWake() {
    try {
      if (S.settings.wake && 'wakeLock' in navigator && !document.hidden) { if (!this.wakeLock) { this.wakeLock = await navigator.wakeLock.request('screen'); this.wakeLock.addEventListener('release', () => { this.wakeLock = null; }); } }
      else if (this.wakeLock) { await this.wakeLock.release(); this.wakeLock = null; }
    } catch (e) { /* nicht verfügbar */ }
  },
};

/* kleine Bausteine für die Werkzeuge */
function seg(options, value, onchange) {
  const el = h('div', { class: 'seg', role: 'tablist' });
  const set = (v, fire) => { el.dataset.value = v; $$('button', el).forEach((b) => b.classList.toggle('on', b.dataset.v === String(v))); if (fire) onchange(v); };
  options.forEach(([v, label]) => el.append(h('button', { type: 'button', 'data-v': v, onclick: () => set(v, true) }, label)));
  set(value, false); el.set = set;
  return el;
}
function stepper(value, min, max, onchange, fmt = (v) => v) {
  let v = value;
  const out = h('output', fmt(v));
  const upd = (d) => { v = clamp(v + d, min, max); out.textContent = fmt(v); onchange(v); };
  const el = h('div', { class: 'stepper' }, ibtn('minus', 'Weniger', () => upd(-1)), out, ibtn('plus', 'Mehr', () => upd(1)));
  el.set = (nv) => { v = clamp(nv, min, max); out.textContent = fmt(v); };
  return el;
}
function toggle(label, checked, onchange, id) {
  const inp = h('input', { type: 'checkbox', id: id || 'tg' + uid() });
  inp.checked = !!checked;
  inp.addEventListener('change', () => onchange(inp.checked));
  return h('label', { class: 'toggle' }, inp, h('span', { class: 'toggle-ui' }), h('span', label));
}
function emptyState(ic, title, text, ...actions) {
  return h('div', { class: 'empty' }, icon(ic, 44), h('h3', title), text && h('p', text), actions.length ? h('div', { class: 'row center' }, actions) : null);
}

/* Werkzeugleiste anpassen: ziehen oder mit den Pfeilen verschieben */
function railDialog() {
  const cfg = Shell.railCfg(), list = h('div', { class: 'sort-list' });
  const apply = () => Shell.setRail([...list.children].map((c) => c.dataset.id));
  const move = (el, d) => { const sib = d < 0 ? el.previousElementSibling : el.nextElementSibling; if (!sib) return; if (d < 0) list.insertBefore(el, sib); else list.insertBefore(sib, el); apply(); };
  const row = (id) => {
    if (id === '|') return h('div', { class: 'sort-div', 'data-id': '|' }, icon('more', 18), 'Unter »Mehr«');
    const t = toolById[id], grip = h('span', { class: 'sort-grip', title: 'Ziehen zum Verschieben' }, icon('grip', 22));
    const el = h('div', { class: 'sort-row', 'data-id': id }, grip, icon(t.icon, 22), h('b', t.short || t.name), ibtn('up', 'Nach oben', () => move(el, -1)), ibtn('down', 'Nach unten', () => move(el, 1)));
    /* Die Zeile wird erst beim Loslassen umgehängt, damit der Finger sie unterwegs nicht verliert */
    let drag = false, target;
    const mark = (n) => { $$('.drop', list).forEach((x) => x.classList.remove('drop')); list.classList.toggle('drop-end', drag && n === null); if (n) n.classList.add('drop'); };
    grip.addEventListener('pointerdown', (e) => { drag = true; target = undefined; try { grip.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } el.classList.add('drag'); e.preventDefault(); });
    grip.addEventListener('pointermove', (e) => {
      if (!drag) return;
      target = [...list.children].filter((c) => c !== el).find((c) => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; }) || null; mark(target);
      const lr = list.getBoundingClientRect(); if (e.clientY < lr.top + 34) list.scrollTop -= 14; else if (e.clientY > lr.bottom - 34) list.scrollTop += 14;
    });
    const end = () => { if (!drag) return; drag = false; el.classList.remove('drag'); mark(undefined); if (target !== undefined && target !== el.nextElementSibling) { list.insertBefore(el, target); apply(); } };
    grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
    return el;
  };
  const fill = (c) => list.replaceChildren(...[...c.main, '|', ...c.more].map(row));
  fill(cfg);
  Dialog.open({ title: 'Werkzeugleiste anpassen', body: [list,
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => { Store.set('rail', null); Shell.buildRail(); fill(Shell.railCfg()); } }, icon('reset', 18), 'Vorgeschlagene Reihenfolge'))], buttons: [{ label: 'Fertig', value: true, primary: true }] });
}

/* ---------- Timer mit Stoppuhr und Stationen ---------- */
const Timer = {
  dur: Store.get('timer.dur', 300), rem: Store.get('timer.dur', 300), running: false, endAt: 0, done: false,
  mode: 'cd', sw: { running: false, t0: 0, acc: 0 }, sound: Store.get('timer.sound', true), ui: null,
  st: Object.assign({ n: 6, work: 300, sw: 30 }, Store.get('timer.st', {}), { i: 0, phase: 'idle', running: false, endAt: 0, rem: 0 }),
  fmt(s) { s = Math.max(0, Math.ceil(s)); const hh = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (hh ? hh + ':' + pad2(m) : pad2(m)) + ':' + pad2(x); },
  set(sec) { this.dur = clamp(Math.round(sec), 1, 6 * 3600); this.rem = this.dur; this.running = false; this.done = false; Store.set('timer.dur', this.dur); this.draw(); },
  start(sec) {
    Snd.unlock();
    if (sec != null) { this.dur = sec; this.rem = sec; }
    if (this.rem <= 0) this.rem = this.dur;
    this.mode = 'cd'; if (this.ui) this.ui.mode.set('cd'); this.done = false; this.running = true; this.endAt = Date.now() + this.rem * 1000; this.draw();
  },
  pause() { if (!this.running) return; this.rem = Math.max(0, (this.endAt - Date.now()) / 1000); this.running = false; this.draw(); },
  reset() { this.running = false; this.done = false; this.rem = this.dur; this.draw(); },
  add(sec) {
    if (this.running) { this.endAt += sec * 1000; if (this.endAt < Date.now() + 1000) this.endAt = Date.now() + 1000; }
    else { this.rem = clamp(this.rem + sec, 1, 6 * 3600); this.done = false; }
    if (this.remaining() > this.dur) this.dur = Math.ceil(this.remaining());
    this.draw();
  },
  remaining() { return this.running ? Math.max(0, (this.endAt - Date.now()) / 1000) : this.rem; },
  swTime() { return (this.sw.acc + (this.sw.running ? Date.now() - this.sw.t0 : 0)) / 1000; },
  /* Stationen: Arbeitszeit, dann Wechselzeit, bis alle Stationen durch sind */
  stActive() { return this.st.phase === 'work' || this.st.phase === 'switch'; },
  stRem() { const s = this.st; return s.running ? Math.max(0, (s.endAt - Date.now()) / 1000) : s.rem; },
  stStart() { Snd.unlock(); const s = this.st; if (!this.stActive()) { s.i = 1; s.phase = 'work'; s.rem = s.work; } s.running = true; s.endAt = Date.now() + s.rem * 1000; this.draw(); },
  stPause() { const s = this.st; if (!s.running) return; s.rem = this.stRem(); s.running = false; this.draw(); },
  stReset() { Object.assign(this.st, { i: 0, phase: 'idle', running: false, rem: 0 }); this.draw(); },
  stNext() {
    const s = this.st; if (!this.stActive()) return;
    if (s.phase === 'work') {
      if (s.i >= s.n) { s.phase = 'done'; s.running = false; s.rem = 0; if (this.sound) Snd.play('tusch'); toast('Alle Stationen sind geschafft.'); }
      else if (s.sw > 0) { s.phase = 'switch'; s.rem = s.sw; if (this.sound) Snd.play('gong'); }
      else { s.i++; s.rem = s.work; if (this.sound) Snd.play('gong'); }
    } else { s.i++; s.phase = 'work'; s.rem = s.work; if (this.sound) Snd.ding(); }
    if (s.running) s.endAt = Date.now() + s.rem * 1000;
    this.draw();
  },
  tick() {
    if (this.running && Date.now() >= this.endAt) {
      this.running = false; this.rem = 0; this.done = true;
      if (this.sound) Snd.gong();
      toast('Die Zeit ist um.');
    }
    if (this.st.running && Date.now() >= this.st.endAt) this.stNext();
    this.draw();
  },
  draw() {
    const rem = this.remaining(), chip = $('#timerChip'), s = this.st;
    const active = this.running || this.done || (rem < this.dur && rem > 0);
    if (chip) {
      const stOn = this.stActive() && (this.mode === 'st' || !active);
      chip.hidden = !active && !stOn;
      if (stOn) { chip.lastChild.textContent = (s.phase === 'switch' ? 'Wechsel ' : 'Station ' + s.i + '  ') + this.fmt(this.stRem()); chip.classList.remove('done'); chip.classList.toggle('paused', !s.running); }
      else if (active) { chip.lastChild.textContent = this.done ? 'Zeit um' : this.fmt(rem); chip.classList.toggle('done', this.done); chip.classList.toggle('paused', !this.running && !this.done); }
    }
    const u = this.ui; if (!u) return;
    const C = 2 * Math.PI * 90, m = this.mode;
    u.phase.textContent = '';
    if (m === 'cd') {
      const frac = this.dur ? rem / this.dur : 0;
      u.time.textContent = this.fmt(rem);
      u.arc.style.strokeDashoffset = String(C * (1 - clamp(frac, 0, 1)));
      u.face.dataset.lvl = this.done ? 'bad' : frac <= 0.1 ? 'bad' : frac <= 0.25 ? 'warn' : 'ok'; u.face.classList.toggle('done', this.done);
      if (this.running) { const e = new Date(this.endAt); u.sub.textContent = 'bis ' + pad2(e.getHours()) + ':' + pad2(e.getMinutes()) + ' Uhr'; }
      else u.sub.textContent = this.done ? 'Zeit um' : 'von ' + this.fmt(this.dur);
      u.go.replaceChildren(icon(this.running ? 'pause' : 'play', 26), this.running ? 'Pause' : 'Start');
    } else if (m === 'sw') {
      const t = this.swTime();
      u.time.textContent = this.fmt(Math.floor(t));
      u.arc.style.strokeDashoffset = String(C * (1 - (t % 60) / 60));
      u.face.dataset.lvl = 'ok'; u.face.classList.remove('done');
      u.sub.textContent = 'Stoppuhr';
      u.go.replaceChildren(icon(this.sw.running ? 'pause' : 'play', 26), this.sw.running ? 'Stopp' : 'Start');
    } else {
      const act = this.stActive(), r = act ? this.stRem() : s.work, total = s.phase === 'switch' ? s.sw : s.work;
      u.time.textContent = s.phase === 'done' ? 'Fertig' : this.fmt(r);
      u.arc.style.strokeDashoffset = String(C * (1 - clamp(total ? r / total : 0, 0, 1)));
      u.face.dataset.lvl = s.phase === 'switch' ? 'warn' : 'ok'; u.face.classList.remove('done');
      u.phase.textContent = s.phase === 'switch' ? 'Wechseln' : s.phase === 'work' ? 'Arbeiten' : '';
      u.sub.textContent = s.phase === 'work' ? 'Station ' + s.i + ' von ' + s.n : s.phase === 'switch' ? 'weiter zu Station ' + (s.i + 1) : s.phase === 'done' ? 'Alle ' + s.n + ' Stationen geschafft' : s.n + ' Stationen, Wechsel ' + (s.sw ? s.sw + ' s' : 'ohne Pause');
      u.go.replaceChildren(icon(s.running ? 'pause' : 'play', 26), s.running ? 'Pause' : 'Start');
    }
    u.presets.hidden = m !== 'cd'; u.minus.hidden = u.plus.hidden = m !== 'cd';
    u.stCfg.hidden = m !== 'st'; u.skip.hidden = m !== 'st';
  },
};
registerTool({
  id: 'timer', name: 'Timer', icon: 'timer', group: 'fuehrung',
  create(root) {
    const C = 2 * Math.PI * 90, T = Timer;
    const arc = sv('circle', { cx: 100, cy: 100, r: 90, class: 'ring-arc', 'stroke-dasharray': C, transform: 'rotate(-90 100 100)' });
    const ring = sv('svg', { viewBox: '0 0 200 200', class: 'ring' }, sv('circle', { cx: 100, cy: 100, r: 90, class: 'ring-bg' }), arc);
    const time = h('button', { class: 'timer-time', type: 'button', title: 'Zeit eingeben' });
    const sub = h('div', { class: 'timer-sub' }), phase = h('div', { class: 'timer-phase' });
    const face = h('div', { class: 'timer-face' }, ring, h('div', { class: 'timer-center' }, phase, time, sub));
    time.onclick = async () => {
      if (T.mode !== 'cd') return;
      const v = await Dialog.prompt('Zeit einstellen', '', { placeholder: 'z. B. 7 oder 2:30', hint: 'Minuten oder Minuten:Sekunden', inputmode: 'numeric' });
      if (!v) return;
      const m = /^\s*(\d+)(?:[:.,](\d{1,2}))?\s*$/.exec(v);
      if (!m) return toast('Bitte Minuten oder mm:ss eingeben.');
      const sec = +m[1] * 60 + (m[2] ? +m[2] : 0);
      if (sec > 0) T.set(sec);
    };
    const presets = h('div', { class: 'chips timer-presets' }, [1, 2, 3, 5, 10, 15, 20, 30, 45].map((m) => h('button', { type: 'button', class: 'chip', onclick: () => T.set(m * 60) }, m + ' min')));
    const saveSt = () => { Store.set('timer.st', { n: T.st.n, work: T.st.work, sw: T.st.sw }); T.draw(); };
    const stCfg = h('div', { class: 'row center wrap timer-st' },
      h('div', { class: 'field' }, h('span', 'Stationen'), stepper(T.st.n, 2, 12, (v) => { T.st.n = v; saveSt(); })),
      h('div', { class: 'field' }, h('span', 'Arbeitszeit'), stepper(Math.round(T.st.work / 30), 1, 60, (v) => { T.st.work = v * 30; if (T.st.phase === 'idle') T.st.rem = 0; saveSt(); }, (v) => T.fmt(v * 30))),
      h('div', { class: 'field' }, h('span', 'Wechselzeit'), stepper(Math.round(T.st.sw / 5), 0, 36, (v) => { T.st.sw = v * 5; saveSt(); }, (v) => (v ? T.fmt(v * 5) : 'keine'))));
    const go = h('button', { type: 'button', class: 'btn primary big', onclick: () => {
      Snd.unlock();
      if (T.mode === 'cd') { if (T.running) T.pause(); else T.start(); }
      else if (T.mode === 'sw') { const s = T.sw; if (s.running) { s.acc += Date.now() - s.t0; s.running = false; } else { s.t0 = Date.now(); s.running = true; } T.draw(); }
      else if (T.st.running) T.stPause(); else T.stStart();
    } });
    const minus = h('button', { type: 'button', class: 'btn', onclick: () => T.add(-60) }, '− 1 min');
    const plus = h('button', { type: 'button', class: 'btn', onclick: () => T.add(60) }, '+ 1 min');
    const skip = h('button', { type: 'button', class: 'btn', onclick: () => T.stNext() }, icon('skip', 20), 'Weiter');
    const reset = h('button', { type: 'button', class: 'btn', onclick: () => { if (T.mode === 'cd') T.reset(); else if (T.mode === 'sw') { T.sw = { running: false, t0: 0, acc: 0 }; T.draw(); } else T.stReset(); } }, icon('reset', 20), 'Zurück');
    const snd = ibtn(T.sound ? 'sound' : 'mute', 'Ton am Ende ein/aus', () => { T.sound = !T.sound; Store.set('timer.sound', T.sound); snd.replaceChildren(icon(T.sound ? 'sound' : 'mute')); if (T.sound) Snd.ding(); });
    const mode = seg([['cd', 'Countdown'], ['sw', 'Stoppuhr'], ['st', 'Stationen']], T.mode, (v) => { T.mode = v; T.draw(); });
    root.append(h('div', { class: 'timer' }, h('div', { class: 'row between' }, mode, snd), face, presets, stCfg, h('div', { class: 'row center timer-ctrl' }, minus, go, skip, reset, plus)));
    T.ui = { arc, time, sub, phase, face, presets, go, minus, plus, skip, stCfg, mode };
    T.draw();
  },
});
setInterval(() => Timer.tick(), 200);

/* ---------- Arbeitsauftrag ---------- */
const SOZIAL = { ea: ['Einzelarbeit', 1], pa: ['Partnerarbeit', 2], ga: ['Gruppenarbeit', 4], pl: ['Plenum', 6] };
const LAUT = { st: ['Stille', 0], fl: ['Flüstern', 1], le: ['Leise sprechen', 2], no: ['Normale Lautstärke', 3] };
const MATERIAL = ['Heft', 'Buch', 'Arbeitsblatt', 'iPad', 'Taschenrechner', 'Geodreieck', 'Zirkel', 'Atlas', 'Stifte', 'Schere und Kleber'];
function peopleIcon(n, size = 44) {
  const w = n * 18 + 6, s = sv('svg', { viewBox: `0 0 ${w} 30`, height: size, class: 'people', fill: 'currentColor', 'aria-hidden': 'true' });
  for (let i = 0; i < n; i++) { const x = 12 + i * 18; s.append(sv('circle', { cx: x, cy: 7, r: 5 }), sv('path', { d: `M${x - 8} 29c0-8 3-13 8-13s8 5 8 13z` })); }
  return s;
}
function volIcon(n, size = 44) {
  const s = sv('svg', { viewBox: '0 0 40 30', height: size, class: 'vol', 'aria-hidden': 'true' });
  for (let i = 0; i < 4; i++) s.append(sv('rect', { x: 3 + i * 9, y: 22 - i * 6, width: 6, height: 6 + i * 6, rx: 2, fill: 'currentColor', opacity: i <= n - 1 ? 1 : 0.18 }));
  if (n === 0) s.append(sv('path', { d: 'M4 4l32 22', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round' }));
  return s;
}
const Auftrag = {
  d: Object.assign({ titel: 'Arbeitsauftrag', text: 'Bearbeite die Aufgaben 1 bis 3 auf dem Arbeitsblatt.\nVergleiche deine Ergebnisse mit deinem Sitznachbarn.', sozial: 'ea', min: 10, laut: 'fl', material: ['Heft', 'Arbeitsblatt'], fertig: 'Kontrolliere mit dem Lösungsblatt am Pult.' }, Store.get('auftrag', {})),
  tpl: Store.get('auftrag.tpl', []), ui: null,
  save() { Store.set('auftrag', this.d); this.show(); },
  show() {
  const u = this.ui; if (!u) return; const d = this.d;
  const lines = d.text.split('\n').map((l) => l.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
  const c = curClass(), li = lessonInfo();
  const sub = [c && mpClassLabel(c), li.cur && li.cur.p.label + '. Stunde'].filter(Boolean).join(' · ');
  const many = lines.length > 1;
  u.view.className = 'auf-view as' + (lines.length > 4 ? ' dense' : '');
  u.view.replaceChildren(
    h('div', { class: 'rt-deco', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
    h('header', { class: 'as-head' }, h('span', { class: 'rt-hic as-hic' }, icon('auftrag', 44)),
      h('div', { class: 'rt-ht' }, h('h1', d.titel || 'Arbeitsauftrag'), sub ? h('p', sub) : null),
      d.min > 0 ? h('button', { type: 'button', class: 'rt-timer as-timer', title: 'Timer starten', onclick: () => { Timer.start(d.min * 60); toast('Timer läuft: ' + d.min + ' Minuten'); } }, icon('timer', 24), h('span', d.min + ' min')) : null),
    h('div', { class: 'as-steps' + (many ? '' : ' one'), style: `--r:${Math.ceil(lines.length / 2)}` }, lines.length ? lines.map((l, i) => h('div', { class: 'as-step', style: `--c:${RIT_COL[i % RIT_COL.length]}` }, many ? h('span', { class: 'as-num' }, String(i + 1)) : null, h('span', { class: 'as-text' }, l))) : h('div', { class: 'as-step' }, h('span', { class: 'as-text' }, ' '))),
    h('div', { class: 'as-foot' },
      h('div', { class: 'as-pill' }, h('span', { class: 'as-pic', style: '--c:#4A7FD6' }, peopleIcon(SOZIAL[d.sozial][1], 26)), h('b', SOZIAL[d.sozial][0])),
      h('div', { class: 'as-pill' }, h('span', { class: 'as-pic', style: '--c:#8A6BD6' }, volIcon(LAUT[d.laut][1], 24)), h('b', LAUT[d.laut][0])),
      d.fertig ? h('div', { class: 'as-fertig' }, h('span', { class: 'as-pic', style: '--c:#3BA36B' }, icon('check', 24)), h('span', h('b', 'Fertig? '), d.fertig)) : null));
},
};
registerTool({
  id: 'auftrag', name: 'Arbeitsauftrag', short: 'Auftrag', icon: 'auftrag', group: 'fuehrung',
  create(root) {
    const d = Auftrag.d, A = Auftrag;
    const field = (label, el) => h('label', { class: 'field' }, h('span', label), el);
    const titel = h('input', { class: 'inp', id: 'aufTitel', value: d.titel, oninput: (e) => { d.titel = e.target.value; A.save(); } });
    const text = h('textarea', { class: 'inp', id: 'aufText', rows: 5, placeholder: 'Eine Zeile je Arbeitsschritt', oninput: (e) => { d.text = e.target.value; A.save(); } }); text.value = d.text;
    const fertig = h('input', { class: 'inp', id: 'aufFertig', value: d.fertig, placeholder: 'Was tun, wenn man fertig ist?', oninput: (e) => { d.fertig = e.target.value; A.save(); } });
    const soz = seg(Object.entries(SOZIAL).map(([k, v]) => [k, v[0].replace('arbeit', '')]), d.sozial, (v) => { d.sozial = v; A.save(); });
    const laut = seg(Object.entries(LAUT).map(([k, v]) => [k, v[0].replace('Normale Lautstärke', 'Normal').replace(' sprechen', '')]), d.laut, (v) => { d.laut = v; A.save(); });
    const min = stepper(d.min, 0, 90, (v) => { d.min = v; A.save(); }, (v) => (v ? v + ' min' : 'ohne Zeit'));
    const mat = h('div', { class: 'chips' });
    const drawMat = () => {
      const all = [...new Set([...MATERIAL, ...d.material])];
      mat.replaceChildren(...all.map((m) => h('button', { type: 'button', class: 'chip' + (d.material.includes(m) ? ' on' : ''), onclick: () => { d.material = d.material.includes(m) ? d.material.filter((x) => x !== m) : [...d.material, m]; A.save(); drawMat(); } }, m)),
        h('button', { type: 'button', class: 'chip dashed', onclick: async () => { const v = await Dialog.prompt('Weiteres Material', ''); if (v && v.trim()) { d.material.push(v.trim()); A.save(); drawMat(); } } }, '+ Eigenes'));
    };
    drawMat();
    const tplSel = h('select', { class: 'inp', id: 'aufTpl' });
    const drawTpl = () => { tplSel.replaceChildren(h('option', { value: '' }, 'Vorlage laden'), ...A.tpl.map((t) => h('option', { value: t.id }, t.name))); };
    const fill = () => { titel.value = d.titel; text.value = d.text; fertig.value = d.fertig; soz.set(d.sozial); laut.set(d.laut); min.set(d.min); drawMat(); };
    tplSel.addEventListener('change', () => { const t = A.tpl.find((x) => x.id === tplSel.value); if (t) { Object.assign(d, JSON.parse(JSON.stringify(t.data))); fill(); A.save(); } tplSel.value = ''; });
    drawTpl();
    const edit = h('div', { class: 'auf-edit' },
      field('Überschrift', titel), field('Auftrag', text),
      h('div', { class: 'field' }, h('span', 'Sozialform'), soz),
      h('div', { class: 'field' }, h('span', 'Zeit'), min),
      h('details', { class: 'auf-more', open: Store.get('auf.more', false) || null, ontoggle: (e) => Store.set('auf.more', e.target.open) }, h('summary', 'Lautstärke und »Wenn du fertig bist«'),
        h('div', { class: 'field' }, h('span', 'Lautstärke'), laut),
        field('Wenn du fertig bist', fertig)),
      h('div', { class: 'auf-tpl' }, tplSel,
        h('button', { type: 'button', class: 'btn small', onclick: async () => { const n = await Dialog.prompt('Als Vorlage speichern', d.titel, { placeholder: 'Name der Vorlage' }); if (n && n.trim()) { A.tpl.push({ id: uid(), name: n.trim(), data: JSON.parse(JSON.stringify(d)) }); Store.set('auftrag.tpl', A.tpl); drawTpl(); toast('Vorlage gespeichert'); } } }, icon('save', 18), 'Speichern'),
        h('button', { type: 'button', class: 'btn small', onclick: async () => {
          if (!A.tpl.length) return toast('Noch keine Vorlagen gespeichert.');
          const sel = h('select', { class: 'inp', id: 'aufTplDel' }, A.tpl.map((t) => h('option', { value: t.id }, t.name)));
          const ok = await Dialog.open({ title: 'Vorlage löschen', body: sel, buttons: [{ label: 'Abbrechen', value: false }, { label: 'Löschen', value: true, danger: true }] });
          if (ok) { A.tpl = A.tpl.filter((t) => t.id !== sel.value); Store.set('auftrag.tpl', A.tpl); drawTpl(); }
        }, title: 'Vorlage löschen', 'aria-label': 'Vorlage löschen' }, icon('trash', 18))));
    const view = h('div', { class: 'auf-view' });
    const wrap = h('div', { class: 'auftrag' }, edit, h('div', { class: 'auf-stage' }, view));
    const tg = h('button', { type: 'button', class: 'auf-toggle', title: 'Nur anzeigen', 'aria-label': 'Nur anzeigen', onclick: () => { const hide = wrap.classList.toggle('show-only'); const l = hide ? 'Bearbeiten' : 'Nur anzeigen'; tg.title = l; tg.setAttribute('aria-label', l); tg.replaceChildren(icon(hide ? 'edit' : 'eye', 20)); } }, icon('eye', 20));
    wrap.append(tg);
    root.append(wrap);
    A.ui = { view }; A.show();
  },
});

/* ---------- Zufall & Gruppen ---------- */
const Zufall = {
  absent: Store.get('absent', {}), n: Store.get('zufall.n', 24), drawn: [], noRepeat: true,
  today() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); },
  absentIds() { const c = curClass(); return c ? this.absentOf(c.id) : []; },
  pool() {
    const c = curClass();
    if (c && c.students.length) { const ab = this.absentIds(); return c.students.filter((s) => !ab.includes(s.id)).map((s) => natName(s.name)); }
    return Array.from({ length: this.n }, (_, i) => 'Nr. ' + (i + 1));
  },
};
/* Im Glücksrad reicht Vorname plus Anfangsbuchstabe des Nachnamens */
function wheelName(n) { const p = nameSplit(n || ''); if (!p.first || !p.last) return n || ''; const w = p.last.split(' '), main = w.find((x) => !NAME_PART.includes(x.toLowerCase())) || w[0]; return p.first + ' ' + main.charAt(0).toUpperCase() + '.'; }
function dieFace(n) {
  const pos = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]] }[n];
  return sv('svg', { viewBox: '0 0 100 100', class: 'die' }, sv('rect', { x: 4, y: 4, width: 92, height: 92, rx: 18, class: 'die-bg' }), pos.map(([x, y]) => sv('circle', { cx: x, cy: y, r: 9, class: 'die-pip' })));
}
registerTool({
  id: 'zufall', name: 'Zufall & Gruppen', short: 'Zufall', icon: 'zufall', group: 'fuehrung',
  create(root) {
    const Z = Zufall, body = h('div', { class: 'zuf-body' }), src = h('div', { class: 'zuf-src row' });
    let tab = 'name';
    const tabs = seg([['name', 'Name ziehen'], ['gruppen', 'Gruppen'], ['wuerfel', 'Würfel'], ['rad', 'Glücksrad']], tab, (v) => { tab = v; draw(); });
    const drawSrc = () => {
      const c = curClass();
      if (c && c.students.length) {
        const ab = Z.absentIds();
        src.replaceChildren(h('span', h('b', c.name), ' · ' + (c.students.length - ab.length) + ' von ' + c.students.length + ' anwesend'),
          h('button', { type: 'button', class: 'btn small', onclick: async () => {
            const cur = new Set(Z.absentIds());
            const chips = h('div', { class: 'chips' }, c.students.map((s) => { const b = h('button', { type: 'button', class: 'chip' + (cur.has(s.id) ? ' off' : ' on') }, s.name); b.onclick = () => { if (cur.has(s.id)) cur.delete(s.id); else cur.add(s.id); b.className = 'chip' + (cur.has(s.id) ? ' off' : ' on'); }; return b; }));
            await Dialog.open({ title: 'Wer ist heute da?', body: [h('p', { class: 'hint' }, 'Fehlende antippen. Die Auswahl gilt für heute.'), chips], wide: true, buttons: [{ label: 'Fertig', value: true, primary: true }] });
            Z.setDay(c.id, cur, Z.outOf(c.id).filter((x) => !cur.has(x))); drawSrc(); draw();
          } }, 'Anwesenheit'));
      } else {
        src.replaceChildren(h('span', c ? 'Die Klasse ' + c.name + ' hat noch keine Namen. Gezogen werden Nummern 1 bis' : 'Ohne Klassenliste: Nummern 1 bis'),
          stepper(Z.n, 2, 40, (v) => { Z.n = v; Store.set('zufall.n', v); Z.drawn = []; if (tab !== 'wuerfel') draw(); }),
          h('button', { type: 'button', class: 'btn small', onclick: () => Shell.show('klassen') }, 'Klassenliste anlegen'));
      }
    };
    const views = {
      name() { zufName(body); },
      gruppen() { zufGruppen(body); },
      wuerfel() { zufWuerfel(body); },
      rad() { zufRad(body); },
    };
    const draw = () => views[tab]();
    root.append(h('div', { class: 'zufall' }, h('div', { class: 'row between wrap' }, tabs, h('div', { class: 'row zuf-tr' }, src, zufSoundBtn())), body));
    bus.on('class', () => { Z.drawn = []; drawSrc(); draw(); });
    bus.on('absent', () => { drawSrc(); if (tab !== 'wuerfel') draw(); });
    bus.on('classes', () => { drawSrc(); draw(); });
    drawSrc(); draw();
  },
});

/* ---------- Tafel-Engine: Mindmap und Whiteboard ---------- */
const BFONT = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const INK = ['#12292B', '#1F6FD0', '#D8433B', '#2E9E5B', '#E8890C', '#8B4FC6', '#FFFFFF'];
const BRANCH = ['#1F6FD0', '#D8433B', '#2E9E5B', '#E8890C', '#8B4FC6', '#0E8C96', '#C2417B'];
const BGS = [['blank', 'Weiß'], ['karo', 'Karos'], ['linien', 'Linien'], ['koord', 'Koordinatensystem'], ['tafel', 'Tafelgrün']];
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
    this.bgSel = h('select', { class: 'inp small', id: 'bg-' + this.pid, title: 'Hintergrund', 'aria-label': 'Hintergrund', onchange: () => { this.doc.bg = this.bgSel.value; this.applyBg(); if (this.doc.bg === 'tafel' && this.color === INK[0]) this.setColor('#FFFFFF'); if (this.doc.bg !== 'tafel' && this.color === '#FFFFFF') this.setColor(INK[0]); this.renderAll(); this.commit(); if (this.doc.bg === 'tafel' && !this.chalk) this.setChalk(true); } }, BGS.map(([v, l]) => h('option', { value: v }, l)));
    /* Kreide und Kreide-Geräusch */
    this.chalkBtn = ibtn('chalk', 'Kreide', () => this.setChalk(!this.chalk));
    this.chalkSndBtn = h('button', { type: 'button', class: 'ibtn bd-chsnd', title: 'Kreide-Geräusch ein oder aus', 'aria-label': 'Kreide-Geräusch ein oder aus', onclick: () => { Store.set('bd.chalkSnd', !ChalkSnd.on()); this.setChalk(this.chalk); } });
    const bar = h('div', { class: 'bd-bar' }, this.titleInp, tools,
      h('div', { class: 'bd-group' }, this.swatches), h('div', { class: 'bd-group' }, this.widthBtns, this.chalkBtn, this.chalkSndBtn),
      h('div', { class: 'bd-group' }, ibtn('undo', 'Rückgängig', () => this.undo()), ibtn('redo', 'Wiederholen', () => this.redo()), ibtn('trash', mind ? 'Mindmap leeren' : 'Tafel leeren', () => this.clearAll())),
      h('div', { class: 'bd-group' }, ibtn('zoomout', 'Kleiner', () => this.zoomBtn(1 / 1.25)), this.zoomLab, ibtn('zoomin', 'Größer', () => this.zoomBtn(1.25)), ibtn('fit', 'Alles zeigen', () => this.fit())),
      h('div', { class: 'bd-group' }, this.bgSel, ibtn('image', 'Bild oder Foto einfügen und beschriften', () => this.pickImage())),
      h('div', { class: 'bd-group' }, mind ? null : ibtn('tpl', 'Vorlage einfügen', () => this.templateDialog()), mind ? null : (this.mathBtn = ibtn('tri', 'Mathe-Werkzeuge', () => this.mathMenu())), mb('cover', 'cover', 'Abdecken: Fläche aufziehen, später antippen zum Aufdecken'), mb('laser', 'laser', 'Laserpointer')),
      h('div', { class: 'bd-group bd-right' },
        h('button', { type: 'button', class: 'btn small', onclick: () => this.fresh() }, icon('plus', 18), 'Neu'),
        h('button', { type: 'button', class: 'btn small', onclick: () => this.openDialog() }, icon('folder', 18), 'Öffnen'),
        h('button', { type: 'button', class: 'btn small', onclick: () => this.exportDialog() }, icon('download', 18), 'Export')));
    this.defs = sv('defs');
    const pat = (id, kids) => sv('pattern', { id: this.pid + '-' + id, width: 40, height: 40, patternUnits: 'userSpaceOnUse' }, sv('rect', { width: 40, height: 40, fill: '#FFFFFF' }), kids);
    this.defs.append(pat('karo', sv('path', { d: 'M40 0H0V40', fill: 'none', stroke: '#C5D3DF', 'stroke-width': 1 })), pat('linien', sv('path', { d: 'M0 39.5H40', fill: 'none', stroke: '#B9C9D8', 'stroke-width': 1 })));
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
    this.stage = h('div', { class: 'bd-stage' }, this.svg, this.overlay);
    root.append(h('div', { class: 'board' }, bar, this.stage));
    const s = this.svg;
    s.addEventListener('pointerdown', (e) => this.down(e));
    s.addEventListener('pointermove', (e) => this.move(e));
    s.addEventListener('pointerup', (e) => this.up(e));
    s.addEventListener('pointercancel', (e) => this.cancel(e));
    s.addEventListener('contextmenu', (e) => e.preventDefault());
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
    this.bgRect.setAttribute('fill', bg === 'blank' ? '#FFFFFF' : bg === 'tafel' ? '#1F4A3D' : `url(#${this.pid}-${bg === 'koord' ? 'karo' : bg})`);
    this.axes.setAttribute('display', bg === 'koord' ? 'inline' : 'none');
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
    this.coreDown(e);
    const A = this.action; if (!A || A.id !== e.pointerId) return;
    if (A.inst && A.inst.type === 'zirkel' && A.type === 'inst-move') {
      const ih = this.zkHit(A.inst, A.wx, A.wy), it = A.inst;
      if (ih && ih.part === 'zk-pencil') A.type = 'zk-adj';
      else if (ih && ih.part === 'zk-grip') {
        const { G } = zkGeo(it); A.type = 'zk-draw'; A.off = Math.atan2(G[1] - it.y, G[0] - it.x) - it.a; A.last = it.a; A.cum = 0; A.min = 0; A.max = 0; A.a0 = it.a;
        A.col = this.color === '#FFFFFF' && this.doc.bg !== 'tafel' ? INK[0] : this.color; A.w = this.width;
      }
    }
    if (A.type === 'draw' && this.chalk && this.mode === 'pen' && !A.stroke.hl) { A.stroke.k = 1; A.stroke.kg = this.doc.bg === 'tafel' ? 'd' : 'l'; A.el.remove(); A.el = strokeEl(A.stroke); this.L.ink.append(A.el); ChalkSnd.start(); ChalkSnd.feed(A.wx, A.wy); }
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
    if (A && A.id === e.pointerId && A.type === 'draw' && A.stroke && A.stroke.k) { const l = A.stroke.pts[A.stroke.pts.length - 1]; ChalkSnd.feed(l[0], l[1]); }
  }
  up(e) {
    if (this.instPinch && this.instPinch.ids.includes(e.pointerId)) { this.ptrs.delete(e.pointerId); this.instPinch = null; return; }
    const A = this.action;
    if (A && A.id === e.pointerId && (A.type === 'zk-adj' || A.type === 'zk-draw')) {
      this.ptrs.delete(e.pointerId); this.action = null; this.mq = null; this.renderSel();
      if (A.type === 'zk-draw' && A.pts && A.max - A.min > 0.03) { this.addStroke({ pts: A.pts, c: A.col, w: A.w }, true); this.commit(); }
      return;
    }
    if (A && A.id === e.pointerId && A.type === 'erase') { this.mq = null; this.renderSel(); }
    if (A && A.id === e.pointerId && A.type === 'draw') ChalkSnd.stop();
    this.coreUp(e);
  }
  cancel(e) {
    if (this.instPinch && this.instPinch.ids.includes(e.pointerId)) { this.ptrs.delete(e.pointerId); this.instPinch = null; return; }
    const A = this.action; if (A && A.id === e.pointerId && (A.type === 'zk-adj' || A.type === 'zk-draw')) { this.ptrs.delete(e.pointerId); this.action = null; this.mq = null; this.renderSel(); return; }
    ChalkSnd.stop(); this.coreCancel(e);
  }
  coreDown(e) {
    if (e.button === 2) return;
    /* Handballen ignorieren, solange der Stift schreibt; der Stift hat Vorrang vor aufliegenden Fingern */
    if (e.pointerType === 'touch' && this.action && this.action.ptype === 'pen') return;
    try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    if (e.pointerType === 'pen') { this.penSeen = true; this.pinch = null; if (this.action && this.action.ptype === 'touch') this.abortAction(); }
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
    else if (mode === 'circle') { A.type = 'circle'; const g = (this.doc.bg === 'karo' || this.doc.bg === 'koord') ? 40 : 0; A.cx = g && Math.abs(wx - Math.round(wx / g) * g) < 11 ? Math.round(wx / g) * g : r1(wx); A.cy = g && Math.abs(wy - Math.round(wy / g) * g) < 11 ? Math.round(wy / g) * g : r1(wy); A.r = 0; }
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
    else if (A.type === 'draw' && A.snap) { const q = this.snapPt(A.snap, wx, wy); A.stroke.pts = [A.stroke.pts[0], q]; A.el.setAttribute('d', strokePath(A.stroke.pts)); }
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
      A.el.setAttribute('d', strokePath(A.stroke.pts));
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
  coreCancel(e) { this.ptrs.delete(e.pointerId); if (this.pinch && this.touches().length < 2) this.pinch = null; if (this.action && this.action.id === e.pointerId) this.abortAction(); }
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
    if (this.doc.bg === 'koord') out.append(this.axes.cloneNode(true));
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

/* ---------- Präsentation ---------- */
const Pres = { cover: false, coverY: 0, spot: 0, spotX: 0.5, spotY: 0.5, list: [], cur: null, pdf: null, imgs: null, page: 1, pages: 1, tool: 'nav', color: '#D8433B', token: 0, task: null, aspect: 16 / 9, ui: null, saveT: 0, ready: false };
function presSetup() {
  if (Pres.ready || !window.pdfjsLib) return; Pres.ready = true;
  try { pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([$('#pdfWorkerSrc').textContent], { type: 'text/javascript' })); } catch (e) { /* läuft dann ohne Worker */ }
}
function presSave() { clearTimeout(Pres.saveT); Pres.saveT = setTimeout(() => { if (Pres.cur) DB.put('pres', Pres.cur).catch(() => {}); }, 600); }
async function presAddFiles() {
  const files = await pickFiles('.pdf,application/pdf,image/*,.pptx,.ppt,.key,.odp', true); if (!files.length) return;
  const office = files.filter((f) => /\.(pptx?|key|odp)$/i.test(f.name));
  if (office.length) await Dialog.alert('PowerPoint- und Keynote-Dateien lassen sich im Browser nicht originalgetreu anzeigen. Bitte die Präsentation einmal als PDF sichern: in PowerPoint über Datei › Exportieren › PDF, in Keynote über Ablage › Exportieren › PDF. Das PDF kann danach hier hinzugefügt werden.', 'Bitte als PDF exportieren');
  presSetup();
  const pdfs = files.filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf'), imgs = files.filter((f) => f.type.startsWith('image/'));
  for (const f of pdfs) {
    try {
      const buf = await readAsBuffer(f), doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
      const page = await doc.getPage(1), vp = page.getViewport({ scale: 400 / page.getViewport({ scale: 1 }).width }), c = h('canvas', { width: Math.round(vp.width), height: Math.round(vp.height) });
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      const rec = { id: uid(), name: f.name.replace(/\.pdf$/i, ''), tag: '', type: 'pdf', pages: doc.numPages, page: 1, ink: {}, added: Date.now(), opened: Date.now(), thumb: c.toDataURL('image/jpeg', 0.75) };
      await DB.put('presdata', { id: rec.id, data: buf }); await DB.put('pres', rec); doc.destroy();
    } catch (e) { console.error(e); toast('„' + f.name + '“ konnte nicht gelesen werden.'); }
  }
  if (imgs.length) {
    try {
      const arr = []; for (const f of imgs) arr.push((await shrinkImage(f, 2400)).src);
      const t = await loadImage(arr[0]), c = h('canvas', { width: 400, height: Math.round((400 * t.naturalHeight) / t.naturalWidth) }); c.getContext('2d').drawImage(t, 0, 0, c.width, c.height);
      const rec = { id: uid(), name: imgs[0].name.replace(/\.[^.]+$/, '') + (imgs.length > 1 ? ' (' + imgs.length + ' Bilder)' : ''), tag: '', type: 'images', pages: arr.length, page: 1, ink: {}, added: Date.now(), opened: Date.now(), thumb: c.toDataURL('image/jpeg', 0.75) };
      await DB.put('presdata', { id: rec.id, images: arr }); await DB.put('pres', rec);
    } catch (e) { toast('Die Bilder konnten nicht gelesen werden.'); }
  }
  presDrawLib();
}
async function presAddLink() {
  const url = h('input', { class: 'inp', id: 'presUrl', type: 'url', placeholder: 'https://…', 'data-focus': '' }), name = h('input', { class: 'inp', id: 'presLinkName', placeholder: 'Name, z. B. Vulkane (Canva)' });
  const ok = await Dialog.open({ title: 'Online-Präsentation verknüpfen', body: [h('label', { class: 'field' }, h('span', 'Link'), url), h('label', { class: 'field' }, h('span', 'Name'), name), h('p', { class: 'hint' }, 'Geeignet sind Einbetten- oder Veröffentlichen-Links, etwa aus Canva oder Google Präsentationen. Manche Seiten verbieten das Einbetten. Dann bleibt die Fläche leer, und der Link lässt sich über die Schaltfläche »Im Browser öffnen« aufrufen.')], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Hinzufügen', value: true, primary: true }] });
  let u = url.value.trim(); if (!ok || !u) return; if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  await DB.put('pres', { id: uid(), name: name.value.trim() || u.replace(/^https?:\/\//, '').slice(0, 40), tag: '', type: 'link', url: u, pages: 1, page: 1, ink: {}, added: Date.now(), opened: Date.now() });
  presDrawLib();
}
async function presDrawLib() {
  const u = Pres.ui; if (!u) return;
  Pres.list = (await DB.all('pres')).sort((a, b) => b.opened - a.opened);
  const tags = [...new Set(Pres.list.map((p) => p.tag).filter(Boolean))].sort();
  if (Pres.filter && !tags.includes(Pres.filter)) Pres.filter = '';
  u.tags.replaceChildren(...(tags.length ? [['', 'Alle'], ...tags.map((t) => [t, t])].map(([v, l]) => h('button', { type: 'button', class: 'chip' + ((Pres.filter || '') === v ? ' on' : ''), onclick: () => { Pres.filter = v; presDrawLib(); } }, l)) : []));
  const items = Pres.list.filter((p) => !Pres.filter || p.tag === Pres.filter);
  if (!Pres.list.length) { u.grid.replaceChildren(emptyState('praes', 'Noch keine Präsentation', 'PDF, Bilder oder einen Online-Link hinzufügen. Die Dateien bleiben auf diesem Gerät gespeichert und stehen danach in jeder Stunde bereit.')); return; }
  u.grid.replaceChildren(...items.map((p) => h('div', { class: 'doc-card pres-card' },
    h('button', { type: 'button', class: 'doc-open', onclick: () => presOpen(p) }, p.thumb ? h('img', { src: p.thumb, alt: '' }) : h('div', { class: 'doc-noimg' }, icon(p.type === 'link' ? 'link' : 'praes', 32)), h('b', p.name), h('small', [p.tag, p.type === 'link' ? 'Online-Link' : p.pages + (p.pages === 1 ? ' Seite' : ' Seiten')].filter(Boolean).join(' · '))),
    h('div', { class: 'doc-actions' },
      ibtn('edit', 'Name und Fach ändern', async () => {
        const n = h('input', { class: 'inp', id: 'presName', value: p.name, 'data-focus': '' }), t = h('input', { class: 'inp', id: 'presTag', value: p.tag || '', placeholder: 'z. B. Erdkunde 8b', list: 'presTagList' });
        const ok = await Dialog.open({ title: 'Präsentation', body: [h('label', { class: 'field' }, h('span', 'Name'), n), h('label', { class: 'field' }, h('span', 'Fach oder Klasse'), t), h('datalist', { id: 'presTagList' }, tags.map((x) => h('option', { value: x })))], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Speichern', value: true, primary: true }] });
        if (ok) { p.name = n.value.trim() || p.name; p.tag = t.value.trim(); await DB.put('pres', p); presDrawLib(); }
      }),
      ibtn('trash', 'Löschen', async () => { if (await Dialog.confirm('„' + p.name + '“ von diesem Gerät löschen?', 'Löschen', true)) { await DB.del('pres', p.id); await DB.del('presdata', p.id); presDrawLib(); } })))));
}
async function presOpen(rec) {
  const u = Pres.ui; presSetup();
  try {
    Pres.pdf = null; Pres.imgs = null;
    if (rec.type === 'pdf') { const d = await DB.get('presdata', rec.id); if (!d) throw new Error('fehlt'); Pres.pdf = await pdfjsLib.getDocument({ data: new Uint8Array(d.data.slice(0)) }).promise; rec.pages = Pres.pdf.numPages; }
    else if (rec.type === 'images') { const d = await DB.get('presdata', rec.id); if (!d) throw new Error('fehlt'); Pres.imgs = d.images; rec.pages = d.images.length; }
  } catch (e) { console.error(e); return toast('Diese Präsentation lässt sich nicht öffnen.'); }
  Pres.cur = rec; rec.ink = rec.ink || {}; rec.opened = Date.now(); Pres.pages = rec.pages || 1; Pres.page = clamp(rec.page || 1, 1, Pres.pages);
  u.lib.hidden = true; u.view.hidden = false; u.name.textContent = rec.name; u.view.dataset.type = rec.type;
  u.ext.hidden = rec.type !== 'link'; if (rec.type === 'link') u.ext.href = rec.url;
  presTool('nav'); presSave(); presRender();
}
function presClose() { const u = Pres.ui; if (Pres.pdf) { try { Pres.pdf.destroy(); } catch (e) { /* schon zu */ } } Pres.pdf = null; Pres.imgs = null; Pres.cur = null; u.page.replaceChildren(); u.view.hidden = true; u.lib.hidden = false; presDrawLib(); }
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
      else if (Math.hypot(dx, dy) < 10 && Date.now() - nav.t < 500) presGo(nav.x - r.left < r.width * 0.3 ? -1 : 1);
    }
    nav = null;
  };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  return svg;
}
async function presRender() {
  const u = Pres.ui, rec = Pres.cur; if (!rec) return; const token = ++Pres.token;
  u.pos.textContent = rec.type === 'link' ? 'Online' : Pres.page + ' / ' + Pres.pages;
  u.prev.disabled = Pres.page <= 1; u.next.disabled = Pres.page >= Pres.pages;
  let content;
  try {
    if (rec.type === 'pdf') {
      const page = await Pres.pdf.getPage(Pres.page), v1 = page.getViewport({ scale: 1 }); if (token !== Pres.token) return;
      Pres.aspect = v1.width / v1.height;
      const f = presFit(), vp = page.getViewport({ scale: (f.w * Math.min(3, window.devicePixelRatio || 1)) / v1.width });
      content = h('canvas', { width: Math.round(vp.width), height: Math.round(vp.height) });
      if (Pres.task) { try { Pres.task.cancel(); } catch (e) { /* fertig */ } }
      Pres.task = page.render({ canvasContext: content.getContext('2d'), viewport: vp });
      try { await Pres.task.promise; } catch (e) { return; }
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
  if (rec.page !== Pres.page) { rec.page = Pres.page; presSave(); }
}
function presGo(d) { if (!Pres.cur) return; const n = clamp(Pres.page + d, 1, Pres.pages); if (n !== Pres.page) { Pres.page = n; Pres.coverY = 0; presRender(); } }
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
    const grid = h('div', { class: 'doc-grid' }), tags = h('div', { class: 'chips' });
    const lib = h('div', { class: 'pres-lib' },
      h('div', { class: 'row between wrap' }, h('h2', 'Meine Präsentationen'), h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn primary', onclick: presAddFiles }, icon('upload', 20), 'PDF oder Bilder hinzufügen'),
        h('button', { type: 'button', class: 'btn', onclick: presAddLink }, icon('link', 20), 'Online-Link'))),
      h('p', { class: 'hint' }, 'PowerPoint und Keynote bitte vorher als PDF exportieren. Auf den Folien lässt sich mit dem Stift schreiben, die Notizen bleiben je Folie erhalten.'), tags, grid);
    const page = h('div', { class: 'pres-page' }), stage = h('div', { class: 'pres-stage' }, page);
    const name = h('b', { class: 'pres-name' }), pos = h('button', { type: 'button', class: 'pres-pos', title: 'Zu einer Seite springen', onclick: async () => { if (!Pres.cur || Pres.cur.type === 'link') return; const v = await Dialog.prompt('Zu Seite springen', String(Pres.page), { inputmode: 'numeric', hint: '1 bis ' + Pres.pages }); const n = parseInt(v, 10); if (n) { Pres.page = clamp(n, 1, Pres.pages); presRender(); } } });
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
    Pres.ui = { lib, view, grid, tags, page, stage, name, pos, prev, next, penBtn, eraBtn, laserBtn, ext };
    let rt = 0; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (Pres.cur) presRender(); }, 180); }).observe(stage);
    document.addEventListener('keydown', (e) => {
      if (!Pres.cur || !root.isConnected || !Shell.isActive(this) || typingTarget(e)) return;
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); presGo(1); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); presGo(-1); }
      else if (e.key === 'Home') { Pres.page = 1; presRender(); } else if (e.key === 'End') { Pres.page = Pres.pages; presRender(); }
    });
    presDrawLib();
  },
});

/* ---------- QR-Code ---------- */
function qrSvg(text) {
  if (typeof qrcode.stringToBytesFuncs === 'object' && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (!q.isDark(r, c)) continue; let e = c; while (e + 1 < n && q.isDark(r, e + 1)) e++; d += `M${c + 2} ${r + 2}h${e - c + 1}v1h-${e - c + 1}z`; c = e; }
  return sv('svg', { viewBox: `0 0 ${n + 4} ${n + 4}`, class: 'qr-svg', 'shape-rendering': 'crispEdges', role: 'img', 'aria-label': 'QR-Code' }, sv('rect', { width: n + 4, height: n + 4, fill: '#FFFFFF' }), sv('path', { d, fill: '#000000' }));
}
/* ---------- Abstimmung ---------- */
function notesFor(id) { if (!S.notes[id]) S.notes[id] = { text: '', hw: [] }; return S.notes[id]; }
registerTool({
  id: 'vote', name: 'Abstimmung und Blitzlicht', short: 'Abstimmung', icon: 'vote', group: 'extra',
  create(root) {
    const V = Store.get('vote', { q: '', opts: [{ l: 'Ja', n: 0 }, { l: 'Nein', n: 0 }] });
    const sv_ = () => { Store.set('vote', V); VoteLive.changed(); };
    const rows = h('div', { class: 'vote-rows' }), total = h('div', { class: 'vote-total' });
    const COL = ['#1F6FD0', '#E8890C', '#2E9E5B', '#8B4FC6', '#D8433B', '#0E8C96'];
    const q = h('input', { class: 'inp big', id: 'voteQ', placeholder: 'Frage, z. B. Welche Lösung ist richtig?', value: V.q, oninput: (e) => { V.q = e.target.value; sv_(); } });
    const draw = () => {
      const sum = V.opts.reduce((a, o) => a + o.n, 0), max = Math.max(1, ...V.opts.map((o) => o.n));
      rows.replaceChildren(...V.opts.map((o, i) => h('div', { class: 'vote-row', style: `--c:${COL[i % COL.length]}` },
        h('input', { class: 'inp vote-label', id: 'voteOpt' + i, value: o.l, 'aria-label': 'Antwort ' + (i + 1), oninput: (e) => { o.l = e.target.value; sv_(); } }),
        h('div', { class: 'vote-bar' }, h('i', { style: `width:${(o.n / max) * 100}%` }), h('span', sum ? Math.round((o.n / sum) * 100) + ' %' : '')),
        h('button', { type: 'button', class: 'vote-btn', 'aria-label': 'Eine Stimme weniger', onclick: () => { o.n = Math.max(0, o.n - 1); sv_(); draw(); } }, '−'),
        h('output', { class: 'vote-n' }, String(o.n)),
        h('button', { type: 'button', class: 'vote-btn plus', 'aria-label': 'Eine Stimme mehr', onclick: () => { o.n++; sv_(); draw(); } }, '+'),
        V.opts.length > 2 ? ibtn('x', 'Antwort entfernen', () => { V.opts.splice(i, 1); sv_(); draw(); }) : h('span', { class: 'ibtn ghost' }))));
      const c = curClass(), present = c && c.students.length ? c.students.length - Zufall.absentIds().length : null;
      total.textContent = sum + (sum === 1 ? ' Stimme' : ' Stimmen') + (present ? ' von ' + present + ' Anwesenden' : '');
    };
    const preset = (labels) => { V.opts = labels.map((l) => ({ l, n: 0 })); sv_(); draw(); };
    const votePane = h('div', { class: 'vote' }, q,
      h('div', { class: 'row wrap' }, h('span', { class: 'hint' }, 'Vorlagen'),
        h('button', { type: 'button', class: 'chip', onclick: () => preset(['Ja', 'Nein']) }, 'Ja / Nein'),
        h('button', { type: 'button', class: 'chip', onclick: () => preset(['A', 'B', 'C', 'D']) }, 'A B C D'),
        h('button', { type: 'button', class: 'chip', onclick: () => preset(['Verstanden', 'Teilweise', 'Noch nicht']) }, 'Verstanden?'),
        h('button', { type: 'button', class: 'chip', onclick: () => preset(['Stimme zu', 'Unentschieden', 'Stimme nicht zu']) }, 'Meinungsbild')),
      rows,
      h('div', { class: 'row between wrap' }, total, h('div', { class: 'row' },
        VoteLive.modeSeg(),
        h('button', { type: 'button', class: 'btn small primary vote-live-btn', onclick: () => VoteLive.start(V, sv_, draw) }, icon('qr', 18), 'Live per QR-Code'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { if (V.opts.length >= 6) return toast('Mehr als sechs Antworten werden unübersichtlich.'); V.opts.push({ l: 'Antwort ' + (V.opts.length + 1), n: 0 }); sv_(); draw(); } }, icon('plus', 18), 'Antwort'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { V.opts.forEach((o) => (o.n = 0)); VoteLive.reset(); sv_(); draw(); } }, icon('reset', 18), 'Auf null'),
        h('button', { type: 'button', class: 'btn small', onclick: () => {
          const c = curClass(); if (!c) return toast('Bitte oben zuerst eine Klasse wählen.');
          const n = notesFor(c.id), line = fmtDate(Date.now()) + ' Abstimmung' + (V.q ? ' „' + V.q + '“' : '') + ': ' + V.opts.map((o, i) => o.l + ' ' + o.n + (V.who && V.who[i] && V.who[i].length ? ' (' + V.who[i].join('; ') + ')' : '')).join(', ');
          n.text = (n.text ? n.text.replace(/\s+$/, '') + '\n' : '') + line; save('notes'); bus.emit('notes'); toast('Ergebnis steht in den Notizen der ' + c.name + '.');
        } }, icon('check', 18), 'In Notizen festhalten'))));
    const exitPane = exitTicket(); exitPane.hidden = true;
    const tabs = seg([['vote', 'Abstimmung'], ['exit', 'Blitzlicht und Exit-Ticket']], 'vote', (v) => { votePane.hidden = v !== 'vote'; exitPane.hidden = v !== 'exit'; });
    root.append(h('div', { class: 'vote-wrap' }, h('div', { class: 'row vote-tabs' }, tabs), votePane, exitPane));
    bus.on('class', draw); draw();
    VoteLive.resume(V, sv_, draw);
  },
});

/* ---------- Blitzlicht und Exit-Ticket ---------- */
function exitTicket() {
  const E = Object.assign({ prompt: 'Was nehme ich aus dieser Stunde mit?', mode: 'daumen', d: [0, 0, 0], dots: [], labels: ['Verstanden', 'Tempo', 'Mitarbeit', 'Stimmung'] }, Store.get('exit', {}));
  const sv_ = () => Store.set('exit', E);
  const PROMPTS = ['Was nehme ich aus dieser Stunde mit?', 'Was ist mir noch unklar?', 'Drei Dinge gelernt, zwei Fragen, ein Aha-Moment', 'Ein Wort zur heutigen Stunde', 'Wie sicher fühlst du dich beim heutigen Thema?'];
  if (/…\s*$/.test(E.prompt || '')) { E.prompt = { 'Das nehme ich aus dieser Stunde mit …': PROMPTS[0], 'Das ist mir noch unklar …': PROMPTS[1] }[E.prompt] || E.prompt.replace(/\s*…\s*$/, ''); Store.set('exit', E); }
  const prompt = h('textarea', { class: 'exit-prompt', id: 'exitPrompt', rows: 2, 'aria-label': 'Abschlussfrage', oninput: (e) => { E.prompt = e.target.value; sv_(); } }); prompt.value = E.prompt;
  const body = h('div', { class: 'exit-body' });
  const drawBody = () => {
    if (E.mode === 'daumen') {
      const L = ['Passt', 'Geht so', 'Noch nicht'], ROT = [0, -90, 180], COL = ['var(--ok)', 'var(--warn)', 'var(--bad)'];
      body.replaceChildren(h('div', { class: 'exit-thumbs' }, L.map((l, i) => { const ic = icon('thumb', 64); ic.style.transform = `rotate(${ROT[i]}deg)`;
        return h('div', { class: 'exit-thumb', style: `--c:${COL[i]}` }, h('button', { type: 'button', class: 'exit-thumb-btn', 'aria-label': l + ': eine Stimme mehr', onclick: () => { E.d[i]++; sv_(); drawBody(); } }, ic, h('b', String(E.d[i])), h('span', l)), h('button', { type: 'button', class: 'btn small', 'aria-label': l + ': eine Stimme weniger', onclick: () => { E.d[i] = Math.max(0, E.d[i] - 1); sv_(); drawBody(); } }, '− 1')); })));
    } else {
      const svg = sv('svg', { viewBox: '-250 -250 500 500', class: 'exit-target', role: 'img', 'aria-label': 'Zielscheibe' });
      [[200, '#D9ECEB'], [150, '#A9D3D2'], [100, '#5FA9AD'], [50, '#0E5A61']].forEach(([r, f]) => svg.append(sv('circle', { r, fill: f, stroke: '#FFFFFF', 'stroke-width': 2 })));
      svg.append(sv('path', { d: 'M-205 0H205M0-205V205', stroke: '#FFFFFF', 'stroke-width': 3 }));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => { const t = sv('text', { x: sx * 238, y: sy * 228 + 8, 'text-anchor': sx < 0 ? 'start' : 'end', 'font-size': 26, 'font-weight': 700, fill: 'currentColor', class: 'exit-lab' }, E.labels[i]); t.addEventListener('pointerdown', async (e) => { e.stopPropagation(); const v = await Dialog.prompt('Beschriftung', E.labels[i]); if (v != null && v.trim()) { E.labels[i] = v.trim(); sv_(); drawBody(); } }); svg.append(t); });
      E.dots.forEach(([x, y]) => svg.append(sv('circle', { cx: x, cy: y, r: 10, fill: '#F4B400', stroke: '#12292B', 'stroke-width': 2.5 })));
      svg.addEventListener('pointerdown', (e) => { const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 500 - 250, y = ((e.clientY - r.top) / r.height) * 500 - 250; if (Math.hypot(x, y) > 206) return; E.dots.push([Math.round(x), Math.round(y)]); sv_(); drawBody(); });
      body.replaceChildren(svg, h('p', { class: 'hint' }, 'Je näher an der Mitte, desto besser. Beschriftungen lassen sich antippen und ändern.'));
    }
  };
  const summary = () => {
    if (E.mode === 'daumen') return 'Passt ' + E.d[0] + ', Geht so ' + E.d[1] + ', Noch nicht ' + E.d[2];
    return E.labels.map((l, i) => { const q = E.dots.filter(([x, y]) => (x < 0) === (i % 2 === 0) && (y < 0) === (i < 2)); if (!q.length) return l + ' –'; const avg = q.reduce((a, [x, y]) => a + Math.min(4, Math.floor(Math.hypot(x, y) / 50) + 1), 0) / q.length; return l + ' Ø Ring ' + String(Math.round(avg * 10) / 10).replace('.', ',') + ' (' + q.length + ')'; }).join(', ');
  };
  const el = h('div', { class: 'exit' },
    h('div', { class: 'chips' }, PROMPTS.map((p) => h('button', { type: 'button', class: 'chip', onclick: () => { E.prompt = p; prompt.value = p; sv_(); } }, p))),
    prompt,
    h('div', { class: 'row between wrap' }, seg([['daumen', 'Daumen'], ['ziel', 'Zielscheibe']], E.mode, (v) => { E.mode = v; sv_(); drawBody(); }), h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn small', onclick: () => { if (E.mode === 'ziel') E.dots.pop(); sv_(); drawBody(); } }, icon('undo', 18), 'Letzten Punkt zurück'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { E.d = [0, 0, 0]; E.dots = []; sv_(); drawBody(); } }, icon('reset', 18), 'Leeren'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { const c = curClass(); if (!c) return toast('Bitte oben zuerst eine Klasse wählen.'); const n = notesFor(c.id); n.text = (n.text ? n.text.replace(/\s+$/, '') + '\n' : '') + fmtDate(Date.now()) + ' Blitzlicht: ' + summary(); save('notes'); bus.emit('notes'); toast('Rückmeldung steht in den Notizen der ' + c.name + '.'); } }, icon('check', 18), 'In Notizen festhalten'))),
    body);
  drawBody();
  return el;
}

/* ---------- Klassendienste ---------- */
function weekNo(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  return { kw: Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7), abs: Math.floor((t.getTime() / 864e5 + 3) / 7) };
}
function dienste(c) {
  if (!c.dienste) c.dienste = { on: false, offset: 0, mode: 'monat', list: [{ id: uid(), name: 'Tafeldienst', n: 2 }, { id: uid(), name: 'Ordnungsdienst', n: 2 }, { id: uid(), name: 'Austeildienst', n: 1 }] };
  return c.dienste;
}
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
/* Zeitraum, nach dem die Dienste wechseln: Standard ist der Monat */
function dienstPeriod(c, plus = 0) {
  const D = c && c.dienste, d = new Date();
  if (D && D.mode === 'woche') { const w = weekNo(); return { abs: w.abs + plus, monat: false, kopf: 'Dienste in dieser Woche', jetzt: 'Diese Woche (KW ' + w.kw + ')', dann: 'Nächste Woche', einheit: 'Eine Woche' }; }
  return { abs: d.getFullYear() * 12 + d.getMonth() + plus, monat: true, kopf: 'Dienste im ' + MONATE[d.getMonth()], jetzt: 'Diesen Monat (' + MONATE[d.getMonth()] + ')', dann: 'Nächsten Monat (' + MONATE[(d.getMonth() + 1) % 12] + ')', einheit: 'Einen Monat' };
}
function diensteFor(c, plus = 0) {
  const D = c && c.dienste, N = c ? c.students.length : 0; if (!D || !D.on || !N) return null;
  const slots = D.list.reduce((a, x) => a + x.n, 0); if (!slots) return null;
  let p = ((((dienstPeriod(c, plus).abs + D.offset) * slots) % N) + N) % N;
  return D.list.map((x) => ({ name: x.name, who: Array.from({ length: Math.min(x.n, N) }, () => natName(c.students[p++ % N].name)) }));
}
/* ---------- Heute: Stundenplan und Notizen ---------- */
function ensureClass(name) {
  name = (name || '').trim().replace(/^klasse\s+(?=\d)/i, ''); if (!name) return null;
  let c = S.classes.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!c) { c = { id: uid(), name, students: [] }; S.classes.push(c); clsSort(); save('classes'); bus.emit('classes'); }
  return c;
}
registerTool({
  id: 'heute', name: 'Heute', icon: 'heute', group: 'start',
  create(root) {
    let tab = 'heute';
    const body = h('div', { class: 'heute-body' });
    const tabs = seg([['heute', 'Heute'], ['plan', 'Stundenplan']], tab, (v) => { tab = v; draw(); });
    const drawHeute = () => {
      const now = new Date(), li = lessonInfo(now); let d = li.day, title;
      if (d < 0 || d > 4) { d = 0; title = 'Nächster Schultag: Montag'; } else title = now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
      const lessons = S.plan.periods.map((p, i) => {
        const cell = S.plan.cells[d + '-' + i], isNow = li.cur && li.cur.i === i && d === li.day, a = hm(p.start), b = hm(p.end);
        const prog = isNow && a != null && b != null ? clamp(((now.getHours() * 60 + now.getMinutes() - a) / (b - a)) * 100, 0, 100) : 0;
        const filled = cell && (cell.fach || cell.klasse);
        return h('button', { type: 'button', class: 'lesson' + (isNow ? ' now' : '') + (filled ? '' : ' free') + (filled && cell.fach ? ' has-fc' : ''), style: filled && cell.fach ? `--fc:${fachColor(cell.fach)}` : null, disabled: !filled, onclick: () => { const c = cell && cell.klasse && S.classes.find((x) => x.name.toLowerCase() === cell.klasse.toLowerCase()); if (c) { setClass(c.id); toast('Klasse ' + c.name + ' gewählt'); } } },
          h('span', { class: 'lesson-nr' }, p.label), h('span', { class: 'lesson-time' }, p.start, h('br'), p.end),
          h('span', { class: 'lesson-what' }, filled ? [h('b', cell.fach || ''), ' ', cell.klasse || '', cell.raum ? h('small', ' · ' + cell.raum) : null] : h('small', 'frei')),
          isNow ? h('span', { class: 'lesson-left' }, 'noch ' + li.cur.left + ' min') : null, isNow ? h('i', { class: 'lesson-prog', style: `width:${prog}%` }) : null);
      });
      const anyPlan = Object.keys(S.plan.cells).length > 0;
      const c = curClass(); let notes;
      if (!c) notes = emptyState('klassen', 'Keine Klasse gewählt', 'Oben eine Klasse wählen, dann erscheinen hier ihre Notizen und Hausaufgaben.', h('button', { type: 'button', class: 'btn', onclick: () => Shell.show('klassen') }, 'Klassen anlegen'));
      else {
        const n = notesFor(c.id);
        const ta = h('textarea', { class: 'inp notes-ta', id: 'notesTa', placeholder: 'Was war heute? Was steht beim nächsten Mal an?', oninput: () => { n.text = ta.value; save('notes'); } }); ta.value = n.text;
        const hwList = h('div', { class: 'hw-list' });
        const drawHw = () => {
          const items = n.hw.slice().sort((a, b) => a.done - b.done || (a.due || '9').localeCompare(b.due || '9'));
          hwList.replaceChildren(...(items.length ? items.map((it) => { const cb = h('input', { type: 'checkbox', id: 'hw' + it.id }); cb.checked = it.done; cb.onchange = () => { it.done = cb.checked; save('notes'); drawHw(); }; return h('div', { class: 'hw' + (it.done ? ' done' : '') }, cb, h('label', { for: 'hw' + it.id }, it.text, it.due ? h('small', ' bis ' + it.due.split('-').reverse().slice(0, 2).join('.') + '.') : null), ibtn('x', 'Entfernen', () => { n.hw = n.hw.filter((x) => x.id !== it.id); save('notes'); drawHw(); })); }) : [h('p', { class: 'hint' }, 'Keine Hausaufgaben notiert.')]));
        };
        const hwText = h('input', { class: 'inp', id: 'hwText', placeholder: 'Neue Hausaufgabe', 'aria-label': 'Neue Hausaufgabe' }), hwDue = h('input', { class: 'inp', id: 'hwDue', type: 'date', 'aria-label': 'Fällig am' });
        const add = () => { const t = hwText.value.trim(); if (!t) return; n.hw.push({ id: uid(), text: t, due: hwDue.value || '', done: false }); save('notes'); hwText.value = ''; drawHw(); };
        hwText.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
        drawHw();
        notes = [h('h2', 'Notizen ', h('span', { class: 'tag' }, c.name)), ta, h('h3', 'Hausaufgaben'), hwList, h('div', { class: 'row hw-add' }, hwText, hwDue, h('button', { type: 'button', class: 'btn', onclick: add }, 'Hinzufügen'))];
        const dn = diensteFor(c);
        if (dn) notes.push(h('h3', dienstPeriod(c).kopf), h('div', { class: 'dienst-list' }, dn.map((x) => h('div', { class: 'dienst' }, h('b', x.name), h('span', x.who.join(', '))))));
      }
      body.replaceChildren(h('div', { class: 'heute' },
        h('section', { class: 'card' }, h('h2', title), anyPlan ? h('div', { class: 'lessons' }, lessons) : emptyState('heute', 'Noch kein Stundenplan', 'Den Stundenplan einmal eintragen oder über »Archiv« eine Sicherung laden. Dann zeigt die App immer die aktuelle Stunde.', h('button', { type: 'button', class: 'btn primary', onclick: () => tabs.set('plan', true) }, 'Stundenplan eintragen'))),
        h('div', { class: 'col' }, anstehendCard(), h('section', { class: 'card' }, notes))));
    };
    const editCell = async (d, i) => {
      if (i > 0 && (S.plan.cells[d + '-' + i] || {}).cont && (S.plan.cells[d + '-' + (i - 1)] || {}).dbl) return editCell(d, i - 1);
      const key = d + '-' + i, cell = S.plan.cells[key] || {};
      const fach = h('input', { class: 'inp', id: 'cFach', value: cell.fach || '', placeholder: 'z. B. Mathe', 'data-focus': '' }), kl = h('input', { class: 'inp', id: 'cKlasse', value: cell.klasse || '', placeholder: 'z. B. 8b', list: 'cKlassen' }), raum = h('input', { class: 'inp', id: 'cRaum', value: cell.raum || '', placeholder: 'optional' });
      const nxP = S.plan.periods[i + 1], nk = d + '-' + (i + 1); let dbl = !!cell.dbl; const dblT = nxP ? h('div', { class: 'field plan-dblf' }, toggle('Doppelstunde mit der ' + nxP.label + '. Stunde', dbl, (v) => { dbl = v; }, 'cDbl'), h('small', { class: 'hint' }, 'Wird nur einmal eingetragen. Themen und Planungen gelten dann für beide Stunden.')) : null;
      const dropCont = () => { const n = S.plan.cells[nk]; if (n && n.cont) delete S.plan.cells[nk]; };
      let fc = cell.fach ? fachColor(cell.fach) : null, fcSet = false; const fcPick = () => colorPicker(fc || '', (v) => { fc = v; fcSet = true; }); const fcBox = h('div', { class: 'field' }, h('span', 'Farbe des Fachs'), fcPick());
      fach.addEventListener('input', () => { if (fcSet) return; fc = fachColorPeek(fach.value) || null; fcBox.lastChild.replaceWith(fcPick()); });
      const r = await Dialog.open({ title: DAYS[d] + ', ' + S.plan.periods[i].label + '. Stunde', body: [h('label', { class: 'field' }, h('span', 'Fach'), fach), fcBox, h('label', { class: 'field' }, h('span', 'Klasse'), kl), h('label', { class: 'field' }, h('span', 'Raum'), raum), dblT, h('datalist', { id: 'cKlassen' }, S.classes.map((c) => h('option', { value: c.name })))], buttons: [{ label: 'Leeren', value: 'clear', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }] });
      if (r === 'clear') { if (cell.dbl) dropCont(); delete S.plan.cells[key]; }
      else if (r === 'ok') { const v = { fach: fach.value.trim(), klasse: kl.value.trim().replace(/^klasse\s+(?=\d)/i, ''), raum: raum.value.trim() }; if (v.fach || v.klasse) { if (dbl && nxP) { v.dbl = true; S.plan.cells[nk] = { fach: v.fach, klasse: v.klasse, raum: v.raum, cont: true }; } else if (cell.dbl) dropCont(); S.plan.cells[key] = v; if (v.klasse) ensureClass(v.klasse); if (v.fach && fcSet) setFachColor(v.fach, fc); } else { if (cell.dbl) dropCont(); delete S.plan.cells[key]; } }
      else return;
      save('plan'); draw(); Shell.tick();
    };
    const editPeriod = async (i) => {
      const p = S.plan.periods[i];
      const lab = h('input', { class: 'inp', id: 'pLab', value: p.label }), st = h('input', { class: 'inp', id: 'pStart', type: 'time', value: p.start }), en = h('input', { class: 'inp', id: 'pEnd', type: 'time', value: p.end });
      const r = await Dialog.open({ title: 'Stunde bearbeiten', body: [h('label', { class: 'field' }, h('span', 'Bezeichnung'), lab), h('div', { class: 'row' }, h('label', { class: 'field' }, h('span', 'Beginn'), st), h('label', { class: 'field' }, h('span', 'Ende'), en))], buttons: [{ label: 'Stunde löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }] });
      if (r === 'ok') { p.label = lab.value.trim() || p.label; if (hm(st.value) != null) p.start = st.value; if (hm(en.value) != null) p.end = en.value; }
      else if (r === 'del') {
        if (!(await Dialog.confirm('Die ' + p.label + '. Stunde mit allen Einträgen dieser Zeile löschen?', 'Löschen', true))) return;
        const cells = {}; for (const k in S.plan.cells) { const [d, j] = k.split('-').map(Number); if (j === i) continue; cells[d + '-' + (j > i ? j - 1 : j)] = S.plan.cells[k]; }
        S.plan.cells = cells; S.plan.periods.splice(i, 1);
      } else return;
      save('plan'); draw(); Shell.tick();
    };
    const drawPlan = () => {
      const tbl = h('div', { class: 'plan', style: `--rows:${S.plan.periods.filter((p, i) => planRowVisible(i)).length}` }, h('div', { class: 'plan-h' }), DAYS.map((d) => h('div', { class: 'plan-h' }, d)));
      S.plan.periods.forEach((p, i) => {
        if (!planRowVisible(i)) return;
        tbl.append(h('button', { type: 'button', class: 'plan-p', title: 'Zeiten ändern', onclick: () => editPeriod(i) }, h('b', p.label), h('small', p.start + '–' + p.end)));
        for (let d = 0; d < 5; d++) { const c = S.plan.cells[d + '-' + i]; if (c && c.cont && (S.plan.cells[d + '-' + (i - 1)] || {}).dbl && planRowVisible(i - 1)) continue; const dbl2 = !!(c && c.dbl && S.plan.periods[i + 1] && (S.plan.cells[d + '-' + (i + 1)] || {}).cont); tbl.append(h('button', { type: 'button', class: 'plan-c' + (c ? ' set' : '') + (dbl2 ? ' dbl' : ''), style: (c && c.fach ? `--fc:${fachColor(c.fach)};` : '') + (dbl2 ? 'grid-row:span 2' : '') || null, 'aria-label': DAYS[d] + ' ' + p.label + '. Stunde', onclick: () => editCell(d, i) }, c ? [h('b', c.fach), h('span', c.klasse), c.raum ? h('small', c.raum) : null, dbl2 ? h('small', { class: 'plan-dbl' }, 'Doppelstunde') : null] : icon('plus', 16))); }
      });
      body.replaceChildren(h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('h2', 'Stundenplan'), h('div', { class: 'row wrap' }, planNmToggle(draw), h('button', { type: 'button', class: 'btn small', onclick: () => { const l = S.plan.periods[S.plan.periods.length - 1], e = l ? hm(l.end) : 465; const f = (m) => pad2(Math.floor(m / 60) % 24) + ':' + pad2(m % 60); S.plan.periods.push({ label: String(S.plan.periods.length + 1), start: f(e + 5), end: f(e + 50) }); if (e + 5 >= 795) Store.set('plan.nm', true); save('plan'); draw(); } }, icon('plus', 18), 'Stunde'))),
        h('p', { class: 'hint' }, 'Feld antippen, um Fach, Klasse, Raum und die Farbe des Fachs einzutragen. Die Farbe gilt überall, auch im Notenbuch. Die Zeiten links lassen sich ebenfalls antippen und an die Klingelzeiten anpassen.'), tbl));
    };
    const draw = () => (tab === 'heute' ? drawHeute() : drawPlan());
    root.append(h('div', { class: 'page' }, h('div', { class: 'row between' }, tabs), body));
    bus.on('class', () => { if (tab === 'heute') draw(); }); bus.on('classes', draw); bus.on('lesson', draw); bus.on('org', () => { if (tab === 'heute' && !root.contains(document.activeElement)) draw(); }); bus.on('vault', () => { if (tab === 'heute') draw(); });
    bus.on('notes', () => { if (tab === 'heute' && document.activeElement && document.activeElement.id !== 'notesTa') draw(); }); bus.on('data', draw); bus.on('fachfarben', draw);
    let lastMin = -1; bus.on('tick', (now) => { if (tab === 'heute' && now.getMinutes() !== lastMin && root.isConnected && !root.contains(document.activeElement)) { lastMin = now.getMinutes(); draw(); } });
    draw();
  },
});

function diensteView(c, redraw) {
  const D = dienste(c), sv_ = () => { save('classes'); bus.emit('data'); };
  const out = [toggle('Dienste für diese Klasse nutzen', D.on, (v) => { D.on = v; sv_(); redraw(); }, 'dienstOn')];
  if (!D.on) return out.concat(h('p', { class: 'hint' }, 'Die Dienste wechseln automatisch der Reihe nach durch die Namensliste, je Monat oder je Woche, und erscheinen unter »Heute« und bei den Ritualen.'));
  if (!c.students.length) return out.concat(h('p', { class: 'hint' }, 'Für die Dienste braucht die Klasse zuerst eine Namensliste.'));
  const P = dienstPeriod(c);
  const card = (title, list) => h('div', { class: 'dienst-week' }, h('h3', title), h('div', { class: 'dienst-list' }, (list || []).map((x) => h('div', { class: 'dienst' }, h('b', x.name), h('span', x.who.join(', '))))));
  out.push(h('div', { class: 'row wrap' }, h('b', 'Wechsel'), seg([['monat', 'Jeden Monat'], ['woche', 'Jede Woche']], D.mode === 'woche' ? 'woche' : 'monat', (v) => { D.mode = v; D.offset = 0; sv_(); redraw(); })),
    h('div', { class: 'two' }, card(P.jetzt, diensteFor(c)), card(P.dann, diensteFor(c, 1))),
    h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn small', onclick: () => { D.offset--; sv_(); redraw(); } }, icon('left', 18), P.einheit + ' zurückdrehen'), h('button', { type: 'button', class: 'btn small', onclick: () => { D.offset++; sv_(); redraw(); } }, P.einheit + ' weiterdrehen', icon('right', 18))),
    h('h3', 'Welche Dienste gibt es?'),
    h('div', { class: 'dienst-edit' }, D.list.map((x) => h('div', { class: 'row' }, h('input', { class: 'inp', id: 'dn' + x.id, value: x.name, 'aria-label': 'Name des Dienstes', onchange: (e) => { x.name = e.target.value.trim() || x.name; sv_(); redraw(); } }), stepper(x.n, 1, 4, (v) => { x.n = v; sv_(); redraw(); }, (v) => v + (v === 1 ? ' Person' : ' Personen')), ibtn('x', 'Dienst entfernen', () => { D.list = D.list.filter((y) => y !== x); sv_(); redraw(); })))),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: async () => { const n = await Dialog.prompt('Neuer Dienst', '', { placeholder: 'z. B. Blumendienst' }); if (n && n.trim()) { D.list.push({ id: uid(), name: n.trim(), n: 1 }); sv_(); redraw(); } } }, icon('plus', 18), 'Dienst hinzufügen')));
  return out;
}

/* ---------- Namen aus einer CSV-Datei einlesen ---------- */
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const head = text.split(/\r?\n/).slice(0, 6).join('\n'), cnt = [';', '\t', ','].map((d) => [d, head.split(d).length - 1]).sort((x, y) => y[1] - x[1]), D = cnt[0][1] > 0 ? cnt[0][0] : ';';
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === D) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; rows.push(row); row = []; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x));
}

/* ---------- Klassenlisten ---------- */
registerTool({
  id: 'klassen', name: 'Klassenlisten', short: 'Klassen', icon: 'klassen', group: 'orga',
  create(root) {
    let sel = S.currentClass || (S.classes[0] && S.classes[0].id) || null; let ktab = 'namen';
    const wrap = h('div', { class: 'klassen' });
    const draw = () => {
      if (!S.classes.find((c) => c.id === sel)) sel = S.classes[0] ? S.classes[0].id : null;
      const c = S.classes.find((x) => x.id === sel);
      const list = h('aside', { class: 'kl-list card' }, h('h2', 'Klassen'), S.classes.map((x) => h('button', { type: 'button', class: 'kl-item' + (x.id === sel ? ' on' : ''), onclick: () => { sel = x.id; draw(); } }, h('b', x.name), h('small', x.students.length ? x.students.length + ' Namen' : 'leer'))),
        h('button', { type: 'button', class: 'btn primary', onclick: async () => { const n = await Dialog.prompt('Neue Klasse', '', { placeholder: 'z. B. 8b' }); if (n && n.trim()) { sel = ensureClass(n).id; draw(); } } }, icon('plus', 20), 'Neue Klasse'),
        h('button', { type: 'button', class: 'btn', title: 'Mehrere Klassen auf einmal, wenn die Datei eine Spalte für die Klasse hat', onclick: () => csvImport(S.classes.find((x) => x.id === sel) || null, (c) => { if (c) sel = c.id; draw(); }) }, icon('upload', 20), 'Aus CSV-Datei'));
      let detail;
      if (!c) detail = h('section', { class: 'card' }, emptyState('klassen', 'Noch keine Klasse', 'Lege eine Klasse an und füge die Vornamen ein. Die Liste dient der Zufallsauswahl und der Gruppenbildung.'));
      else {
        const name = h('input', { class: 'inp big', id: 'klName', value: c.name, 'aria-label': 'Name der Klasse', onchange: () => { const v = name.value.trim(); if (v) { c.name = v; save('classes'); bus.emit('classes'); draw(); } } });
        const ta = h('textarea', { class: 'inp', id: 'klAdd', rows: 4, placeholder: 'Namen einfügen oder tippen, ein Name je Zeile (auch mit Komma getrennt)' });
        const addBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => { const names = ta.value.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean); if (!names.length) return; names.forEach((n) => c.students.push({ id: uid(), name: n })); save('classes'); bus.emit('classes'); draw(); } }, 'Hinzufügen');
        const studs = h('div', { class: 'kl-studs' }, c.students.map((s, i) => h('div', { class: 'kl-stud' }, h('span', { class: 'kl-nr' }, String(i + 1)), h('input', { class: 'inp', id: 'st' + s.id, value: s.name, 'aria-label': 'Name', onchange: (e) => { const v = e.target.value.trim(); if (v) { s.name = v; save('classes'); bus.emit('classes'); } } }), ibtn('x', 'Entfernen', () => { const T = trPut('schueler', s.name, 'aus ' + c.name, { cid: c.id, s, i }); c.students = c.students.filter((x) => x.id !== s.id); save('classes'); bus.emit('classes'); draw(); toastUndo(s.name + ' entfernt', () => { trRestore(T).then(() => draw()); }); }))));
        detail = h('section', { class: 'card kl-detail' }, h('div', { class: 'row between wrap' }, name, h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn small', onclick: () => { setClass(c.id); toast('Klasse ' + c.name + ' ist jetzt aktiv.'); } }, 'Als aktuelle Klasse wählen'),
          h('button', { type: 'button', class: 'btn small', onclick: () => { c.students.sort((a, b) => a.name.localeCompare(b.name, 'de')); save('classes'); bus.emit('classes'); draw(); } }, 'A–Z sortieren'),
          h('button', { type: 'button', class: 'btn small danger', onclick: async () => { if (await Dialog.confirm('Die Klasse ' + c.name + ' mit ihrer Namensliste, ihren Notizen und Hausaufgaben löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true)) { trPut('klasse', c.name, 'Klasse mit ' + c.students.length + ' Namen', { c, notes: S.notes[c.id] || null }); S.classes = S.classes.filter((x) => x.id !== c.id); delete S.notes[c.id]; save('classes'); save('notes'); if (S.currentClass === c.id) setClass(null); bus.emit('classes'); draw(); } } }, 'Klasse löschen'))),
          seg([['namen', 'Namen'], ['dienste', 'Dienste']], ktab, (v) => { ktab = v; draw(); }),
          ktab === 'namen' ? [h('h3', c.students.length + (c.students.length === 1 ? ' Name' : ' Namen')), studs, h('div', { class: 'kl-add' }, ta, h('div', { class: 'kl-add-btns' }, addBtn, h('button', { type: 'button', class: 'btn', onclick: () => csvImport(c, () => draw()) }, icon('upload', 20), 'CSV-Datei laden'))),
            h('p', { class: 'hint' }, 'Die Namen bleiben nur auf diesem Gerät gespeichert. Für Zufallsauswahl und Gruppen reichen Vornamen. Eine CSV-Datei darf Spalten für Vorname, Nachname und Klasse haben.')] : diensteView(c, draw));
      }
      wrap.replaceChildren(list, detail);
    };
    root.append(h('div', { class: 'page' }, wrap));
    bus.on('data', draw); bus.on('classes', () => { if (!root.contains(document.activeElement)) draw(); });
    draw();
  },
});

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

/* ---------- Sport: Anzeigetafel und Turnier ---------- */
const Sport = Object.assign({ a: 'Team A', b: 'Team B', sa: 0, sb: 0, mins: 5, teams: [], matches: [], fields: 1, link: null }, Store.get('sport', {}));
function sportSave() { Store.set('sport', { a: Sport.a, b: Sport.b, sa: Sport.sa, sb: Sport.sb, mins: Sport.mins, teams: Sport.teams, matches: Sport.matches, fields: Sport.fields, link: Sport.link }); }
function roundRobin(names) {
  const t = names.slice(); if (t.length % 2) t.push(null);
  const n = t.length, out = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) { const x = t[i], y = t[n - 1 - i]; if (x != null && y != null) out.push({ id: uid(), r: r + 1, a: r % 2 ? y : x, b: r % 2 ? x : y, sa: null, sb: null }); }
    t.splice(1, 0, t.pop());
  }
  return out;
}
function sportTable() {
  const T = {}; Sport.teams.forEach((t) => (T[t.name] = { name: t.name, sp: 0, s: 0, u: 0, n: 0, tp: 0, tm: 0, p: 0 }));
  for (const m of Sport.matches) {
    if (m.sa == null || m.sb == null || !T[m.a] || !T[m.b]) continue;
    const A = T[m.a], B = T[m.b]; A.sp++; B.sp++; A.tp += m.sa; A.tm += m.sb; B.tp += m.sb; B.tm += m.sa;
    if (m.sa > m.sb) { A.s++; B.n++; A.p += 3; } else if (m.sa < m.sb) { B.s++; A.n++; B.p += 3; } else { A.u++; B.u++; A.p++; B.p++; }
  }
  return Object.values(T).sort((x, y) => y.p - x.p || (y.tp - y.tm) - (x.tp - x.tm) || y.tp - x.tp || x.name.localeCompare(y.name, 'de'));
}
registerTool({
  id: 'sport', name: 'Sport', icon: 'sport', group: 'extra',
  create(root) {
    let tab = 'tafel'; const body = h('div', { class: 'sport-body' });
    const clock = { rem: Sport.mins * 60, running: false, endAt: 0 };
    const tabs = h('h2', { class: 'sport-title' }, 'Spielstand mit Spielzeit');
    const toTurnier = h('button', { type: 'button', class: 'btn small', onclick: () => Shell.show('turnier') }, icon('trophy', 18), 'Zum Turnier');
    let clockEl = null, goEl = null;
    const crem = () => (clock.running ? Math.max(0, (clock.endAt - Date.now()) / 1000) : clock.rem);
    const drawClock = () => { if (!clockEl || !clockEl.isConnected) return; clockEl.textContent = Timer.fmt(crem()); goEl.replaceChildren(icon(clock.running ? 'pause' : 'play', 22), clock.running ? 'Pause' : 'Anpfiff'); };
    setInterval(() => { if (clock.running && Date.now() >= clock.endAt) { clock.running = false; clock.rem = 0; Snd.play('gong'); toast('Abpfiff: Die Spielzeit ist um.'); } drawClock(); }, 250);
    const drawTafel = () => {
      const side = (k, sk, cls) => {
        const score = h('button', { type: 'button', class: 'sb-score', title: 'Antippen: ein Punkt mehr', onclick: () => { Sport[sk]++; sportSave(); score.textContent = Sport[sk]; } }, String(Sport[sk]));
        return h('div', { class: 'sb-side ' + cls },
          h('input', { class: 'sb-name', id: 'sb-' + k, value: Sport[k], 'aria-label': 'Name der Mannschaft', oninput: (e) => { Sport[k] = e.target.value; Sport.link = null; sportSave(); } }), score,
          h('div', { class: 'row center' }, h('button', { type: 'button', class: 'sb-btn', 'aria-label': 'Ein Punkt weniger', onclick: () => { Sport[sk] = Math.max(0, Sport[sk] - 1); sportSave(); score.textContent = Sport[sk]; } }, '−'), h('button', { type: 'button', class: 'sb-btn plus', 'aria-label': 'Ein Punkt mehr', onclick: () => { Sport[sk]++; sportSave(); score.textContent = Sport[sk]; } }, '+')));
      };
      clockEl = h('div', { class: 'sb-clock' });
      goEl = h('button', { type: 'button', class: 'btn primary', onclick: () => { Snd.unlock(); if (clock.running) { clock.rem = crem(); clock.running = false; } else { if (clock.rem <= 0) clock.rem = Sport.mins * 60; clock.running = true; clock.endAt = Date.now() + clock.rem * 1000; } drawClock(); } });
      const link = Sport.link && Sport.matches.find((m) => m.id === Sport.link);
      body.replaceChildren(h('div', { class: 'sb' }, side('a', 'sa', 'left'),
        h('div', { class: 'sb-mid' }, clockEl, goEl,
          h('div', { class: 'row center' }, h('span', { class: 'hint' }, 'Spielzeit'), stepper(Sport.mins, 1, 45, (v) => { Sport.mins = v; sportSave(); if (!clock.running) { clock.rem = v * 60; drawClock(); } }, (v) => v + ' min')),
          h('button', { type: 'button', class: 'btn small', onclick: () => { clock.running = false; clock.rem = Sport.mins * 60; drawClock(); } }, icon('reset', 18), 'Uhr zurück'),
          h('button', { type: 'button', class: 'btn small', onclick: () => { [Sport.a, Sport.b, Sport.sa, Sport.sb] = [Sport.b, Sport.a, Sport.sb, Sport.sa]; sportSave(); drawTafel(); } }, icon('swap', 18), 'Seiten tauschen'),
          h('button', { type: 'button', class: 'btn small', onclick: () => { Sport.sa = Sport.sb = 0; sportSave(); drawTafel(); } }, 'Auf 0 : 0'),
          link ? h('button', { type: 'button', class: 'btn small primary', onclick: () => { const flip = link.a !== Sport.a; link.sa = flip ? Sport.sb : Sport.sa; link.sb = flip ? Sport.sa : Sport.sb; Sport.link = null; Sport.sa = Sport.sb = 0; sportSave(); toast('Ergebnis steht im Spielplan.'); tabs.set('turnier', true); } }, icon('check', 18), 'Ergebnis ins Turnier') : null),
        side('b', 'sb', 'right')));
      drawClock();
    };
    const drawTurnier = () => {
      const ta = h('textarea', { class: 'inp', id: 'spTeams', rows: 5, placeholder: 'Eine Mannschaft je Zeile' }); ta.value = Sport.teams.map((t) => t.name).join('\n');
      let nTeams = Math.max(2, Sport.teams.length || 4);
      const setup = h('section', { class: 'card' }, h('h2', 'Mannschaften'),
        h('div', { class: 'sp-setup' }, h('div', { class: 'field' }, h('span', 'Namen der Mannschaften'), ta),
          h('div', { class: 'field' }, h('span', 'Oder aus der Klasse auslosen'), h('div', { class: 'row wrap' }, stepper(nTeams, 2, 10, (v) => { nTeams = v; }, (v) => v + ' Teams'),
            h('button', { type: 'button', class: 'btn', onclick: () => {
              const pool = shuffled(Zufall.pool()); const teams = Array.from({ length: nTeams }, (_, i) => ({ name: 'Team ' + (i + 1), members: [] }));
              pool.forEach((n, i) => teams[i % nTeams].members.push(n)); Sport.teams = teams; Sport.matches = []; sportSave(); drawTurnier();
            } }, icon('shuffle', 20), 'Auslosen')),
            h('p', { class: 'hint' }, 'Verteilt alle Anwesenden der gewählten Klasse zufällig.'))),
        Sport.teams.some((t) => t.members && t.members.length) ? h('div', { class: 'zuf-groups' }, Sport.teams.map((t, i) => h('div', { class: 'zuf-group', style: `--i:${i}` }, h('h3', t.name), h('ul', (t.members || []).map((n) => h('li', n)))))) : null,
        h('div', { class: 'row wrap' }, h('span', 'Spielfelder'), stepper(Sport.fields, 1, 4, (v) => { Sport.fields = v; sportSave(); drawTurnier(); }),
          h('button', { type: 'button', class: 'btn primary', onclick: async () => {
            const names = [...new Set(ta.value.split('\n').map((s) => s.trim()).filter(Boolean))];
            if (names.length < 2) return toast('Für einen Spielplan braucht es mindestens zwei Mannschaften.');
            if (Sport.matches.some((m) => m.sa != null) && !(await Dialog.confirm('Der vorhandene Spielplan mit seinen Ergebnissen wird ersetzt.', 'Neu erstellen', true))) return;
            Sport.teams = names.map((n) => Sport.teams.find((t) => t.name === n) || { name: n, members: [] }); Sport.matches = roundRobin(names); sportSave(); drawTurnier();
          } }, 'Spielplan erstellen')));
      const kids = [setup];
      if (Sport.matches.length) {
        const rounds = {}; Sport.matches.forEach((m) => (rounds[m.r] = rounds[m.r] || []).push(m));
        const numInp = (m, key) => { const i = h('input', { class: 'inp sp-num', type: 'number', min: 0, inputmode: 'numeric', id: 'm' + m.id + key, 'aria-label': 'Punkte', value: m[key] == null ? '' : m[key] }); i.addEventListener('change', () => { m[key] = i.value === '' ? null : Math.max(0, parseInt(i.value, 10) || 0); sportSave(); drawTable(); }); return i; };
        const plan = h('section', { class: 'card' }, h('h2', 'Spielplan'), Object.keys(rounds).map((r) => h('div', { class: 'sp-round' }, h('h3', 'Runde ' + r), rounds[r].map((m, i) => h('div', { class: 'sp-match' },
          Sport.fields > 1 ? h('span', { class: 'tag' }, 'Feld ' + ((i % Sport.fields) + 1)) : null, h('b', { class: 'sp-a' }, m.a), numInp(m, 'sa'), h('span', ':'), numInp(m, 'sb'), h('b', { class: 'sp-b' }, m.b),
          h('button', { type: 'button', class: 'btn small', title: 'Dieses Spiel auf der Anzeigetafel zählen', onclick: () => { Sport.a = m.a; Sport.b = m.b; Sport.sa = m.sa || 0; Sport.sb = m.sb || 0; Sport.link = m.id; sportSave(); tabs.set('tafel', true); } }, icon('sport', 18), 'Anzeigetafel'))))));
        const tblWrap = h('section', { class: 'card' });
        const drawTable = () => {
          const rows = sportTable();
          tblWrap.replaceChildren(h('h2', 'Tabelle'), h('div', { class: 'sp-table-wrap' }, h('table', { class: 'sp-table' }, h('thead', h('tr', ['Platz', 'Mannschaft', 'Sp.', 'S', 'U', 'N', 'Treffer', 'Diff.', 'Pkt.'].map((x) => h('th', x)))),
            h('tbody', rows.map((t, i) => h('tr', h('td', String(i + 1)), h('td', h('b', t.name)), h('td', String(t.sp)), h('td', String(t.s)), h('td', String(t.u)), h('td', String(t.n)), h('td', t.tp + ' : ' + t.tm), h('td', (t.tp - t.tm > 0 ? '+' : '') + (t.tp - t.tm)), h('td', h('b', String(t.p)))))))),
            h('p', { class: 'hint' }, 'Sieg 3, Unentschieden 1, Niederlage 0. Bei Gleichstand entscheidet die Differenz.'));
        };
        drawTable(); kids.push(h('div', { class: 'two' }, plan, tblWrap));
      }
      body.replaceChildren(...kids);
    };
    const draw = () => (tab === 'tafel' ? drawTafel() : drawTurnier());
    root.append(h('div', { class: 'sport' }, h('div', { class: 'row between' }, tabs, toTurnier), body));
    bus.on('class', () => { if (tab === 'turnier' && !root.contains(document.activeElement)) draw(); });
    draw();
  },
});

/* ---------- Einblenden: QR-Code, Großschrift, Wortwolke ---------- */
function fitText(el, box) {
  let lo = 16, hi = 700; const cs = getComputedStyle(box), W = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); if (W < 20 || H < 20) return;
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; el.style.fontSize = mid + 'px'; if (el.scrollWidth <= Math.ceil(W) + 1 && el.offsetHeight <= H) lo = mid; else hi = mid; }
  el.style.fontSize = Math.floor(lo) + 'px';
}
function layoutCloud(W, H, words) {
  if (W < 60 || H < 60 || !words.length) return [];
  const maxW = Math.max(...words.map((w) => w.w)), minW = Math.min(...words.map((w) => w.w)), sorted = words.slice().sort((a, b) => b.w - a.w);
  let base = Math.min(W / 7, H / 4.5, 150), placed = [];
  for (let attempt = 0; attempt < 9; attempt++) {
    placed = []; let ok = true;
    for (const wd of sorted) {
      const rel = maxW === minW ? 0.45 : (wd.w - minW) / (maxW - minW), fs = Math.max(13, base * (0.36 + 0.64 * rel));
      _mctx.font = `700 ${fs}px ${BFONT}`; const tw = _mctx.measureText(wd.t).width + fs * 0.5, th = fs * 1.12; let done = false;
      for (let t = 0; t < 1400; t++) {
        const ang = t * 0.3, r = 2.1 * ang, x = W / 2 + r * Math.cos(ang) * 1.45 - tw / 2, y = H / 2 + r * Math.sin(ang) - th / 2;
        if (x < 4 || y < 4 || x + tw > W - 4 || y + th > H - 4) continue;
        const box = { x, y, w: tw, h: th }; if (!placed.some((p) => rectsTouch(p, box, 1))) { placed.push(Object.assign(box, { wd, fs })); done = true; break; }
      }
      if (!done) { ok = false; break; }
    }
    if (ok) break; base *= 0.82;
  }
  return placed;
}
registerTool({
  id: 'qr', name: 'Einblenden', short: 'Einblenden', icon: 'show', group: 'extra',
  create(root) {
    let tab = Store.get('show.tab', 'qr'); const body = h('div', { class: 'show-body' });
    const tabs = seg([['qr', 'QR-Code'], ['gross', 'Großschrift'], ['wolke', 'Wortwolke']], tab, (v) => { tab = v; Store.set('show.tab', v); draw(); });
    let onResize = null;
    const views = {
      qr() {
        let hist = Store.get('qr.hist', []), cur = Store.get('qr.cur', '');
        const out = h('div', { class: 'qr-out' }), cap = h('div', { class: 'qr-cap' }), list = h('div', { class: 'chips' });
        const inp = h('input', { class: 'inp big', id: 'qrInput', type: 'text', placeholder: 'Link oder Text, z. B. learningapps.org/123456', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
        const norm = (t) => { t = t.trim(); return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t) && !/^\S+@\S+$/.test(t) ? 'https://' + t : t; };
        const show = (t, remember) => {
          cur = norm(t || ''); Store.set('qr.cur', cur);
          if (!cur) { out.replaceChildren(emptyState('qr', 'Link eingeben', 'Der QR-Code erscheint sofort und lässt sich mit der iPad-Kamera scannen.')); cap.textContent = ''; return; }
          try { out.replaceChildren(qrSvg(cur)); cap.textContent = cur; } catch (e) { out.replaceChildren(h('p', { class: 'hint' }, 'Der Text ist zu lang für einen QR-Code.')); cap.textContent = ''; return; }
          if (remember) { hist = [cur, ...hist.filter((x) => x !== cur)].slice(0, 8); Store.set('qr.hist', hist); drawHist(); }
        };
        const drawHist = () => list.replaceChildren(...hist.map((x) => h('button', { type: 'button', class: 'chip', title: x, onclick: () => { inp.value = x; show(x, true); } }, x.replace(/^https?:\/\//, '').slice(0, 34))));
        inp.value = cur; inp.addEventListener('input', () => show(inp.value, false)); inp.addEventListener('change', () => show(inp.value, true));
        body.replaceChildren(h('div', { class: 'qr' }, h('div', { class: 'qr-top' }, h('label', { class: 'field' }, h('span', 'Inhalt des QR-Codes'), inp), list), out, cap));
        drawHist(); show(cur, false);
      },
      gross() {
        const G = Object.assign({ text: 'Bitte leise arbeiten', scheme: 0, hist: [] }, Store.get('gross', {}));
        const SCH = [['#FFFFFF', '#12292B'], ['#0B3A40', '#FFFFFF'], ['#F4B400', '#12292B'], ['#1F4A3D', '#FFFFFF']];
        const txt = h('div', { class: 'gross-text' }), stage = h('div', { class: 'gross-stage' }, txt);
        const ta = h('textarea', { class: 'inp', id: 'grossTa', rows: 2, placeholder: 'Text, der groß erscheinen soll' }); ta.value = G.text;
        const list = h('div', { class: 'chips' });
        const drawHist = () => list.replaceChildren(...G.hist.map((x) => h('button', { type: 'button', class: 'chip', onclick: () => { ta.value = x; G.text = x; upd(); } }, x.length > 28 ? x.slice(0, 27) + '…' : x)));
        const upd = () => { txt.textContent = G.text || ' '; stage.style.background = SCH[G.scheme][0]; stage.style.color = SCH[G.scheme][1]; fitText(txt, stage); Store.set('gross', G); };
        ta.addEventListener('input', () => { G.text = ta.value; upd(); });
        ta.addEventListener('change', () => { const t = G.text.trim(); if (t) { G.hist = [t, ...G.hist.filter((x) => x !== t)].slice(0, 6); Store.set('gross', G); drawHist(); } });
        const sw = SCH.map((s, i) => h('button', { type: 'button', class: 'swatch' + (i === G.scheme ? ' on' : ''), style: `--c:${s[0]}`, title: 'Farben wechseln', 'aria-label': 'Farbschema ' + (i + 1), onclick: () => { G.scheme = i; sw.forEach((b, j) => b.classList.toggle('on', j === i)); upd(); } }));
        body.replaceChildren(h('div', { class: 'gross' }, h('div', { class: 'row gross-top' }, ta, h('div', { class: 'row' }, sw)), list, stage));
        onResize = upd; drawHist(); requestAnimationFrame(upd);
      },
      wolke() {
        const C = Object.assign({ words: [] }, Store.get('wolke', {}));
        const area = h('div', { class: 'wolke-area' }), chips = h('div', { class: 'chips wolke-chips' });
        const inp = h('input', { class: 'inp big', id: 'wolkeInp', placeholder: 'Begriff eintippen und Enter drücken', autocomplete: 'off' });
        const sv_ = () => Store.set('wolke', C);
        const paint = () => {
          if (!C.words.length) return area.replaceChildren(emptyState('cloud', 'Begriffe sammeln', 'Jeder genannte Begriff landet in der Wolke. Wird er noch einmal genannt oder angetippt, wächst er.'));
          const placed = layoutCloud(area.clientWidth, area.clientHeight, C.words);
          area.replaceChildren(...placed.map((p) => h('button', { type: 'button', class: 'wolke-word', title: 'Antippen: noch einmal genannt', style: `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;font-size:${p.fs}px;color:${BRANCH[C.words.indexOf(p.wd) % BRANCH.length]}`, onclick: () => { p.wd.w++; sv_(); draw2(); } }, p.wd.t)));
        };
        const draw2 = () => { chips.replaceChildren(...C.words.map((w) => h('span', { class: 'chip static' }, w.t + (w.w > 1 ? ' ×' + w.w : ''), ibtn('x', 'Entfernen', () => { C.words = C.words.filter((x) => x !== w); sv_(); draw2(); })))); paint(); };
        const add = () => { inp.value.split(/[,;]+/).map((s) => s.trim()).filter(Boolean).forEach((t) => { const ex = C.words.find((w) => w.t.toLowerCase() === t.toLowerCase()); if (ex) ex.w++; else C.words.push({ t: t.slice(0, 40), w: 1 }); }); inp.value = ''; sv_(); draw2(); };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
        body.replaceChildren(h('div', { class: 'wolke' }, h('div', { class: 'row' }, inp, h('button', { type: 'button', class: 'btn primary', onclick: add }, 'Hinzufügen'),
          h('button', { type: 'button', class: 'btn', onclick: async () => { if (C.words.length && (await Dialog.confirm('Alle Begriffe aus der Wolke entfernen?', 'Leeren', true))) { C.words = []; sv_(); draw2(); } } }, 'Leeren'),
          h('button', { type: 'button', class: 'btn', onclick: () => { const c = curClass(); if (!c) return toast('Bitte oben zuerst eine Klasse wählen.'); if (!C.words.length) return; const n = notesFor(c.id); n.text = (n.text ? n.text.replace(/\s+$/, '') + '\n' : '') + fmtDate(Date.now()) + ' Wortwolke: ' + C.words.slice().sort((a, b) => b.w - a.w).map((w) => w.t + (w.w > 1 ? ' (' + w.w + ')' : '')).join(', '); save('notes'); bus.emit('notes'); toast('Die Begriffe stehen in den Notizen der ' + c.name + '.'); } }, 'In Notizen')), area, chips));
        onResize = paint; requestAnimationFrame(draw2);
      },
    };
    const draw = () => { onResize = null; views[tab](); };
    root.append(h('div', { class: 'show' }, h('div', { class: 'row between' }, tabs), body));
    let rt = 0; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (onResize && root.isConnected) onResize(); }, 120); }).observe(body);
    draw();
  },
});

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
    for (let a = 0; a <= 180; a += 5) { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), r2 = 210 - (a % 10 === 0 ? 16 : 9); d += `M${r1(210 * c)} ${r1(-210 * s)}L${r1(r2 * c)} ${r1(-r2 * s)}`; }
    g.append(sv('path', { d, stroke: ink, 'stroke-width': 1, fill: 'none' }), sv('path', { d: 'M0 0V-296', stroke: ink, 'stroke-width': 1, 'stroke-dasharray': '5 5', fill: 'none' }), sv('circle', { cx: 0, cy: 0, r: 4, fill: '#D8433B' }));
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
      B('compass', has('zirkel') ? 'Zirkel weglegen' : 'Zirkel', 'zirkel'), B('circleDraw', 'Kreis aufziehen', 'circle'), B('fx', 'Funktion zeichnen', 'fx')), buttons: [{ label: 'Schließen', value: null }] });
    if (r === 'lineal' || r === 'geo' || r === 'zirkel') { this.toggleInst(r); if (this.mode === 'select' && has(r) && r !== 'zirkel') this.setMode('pen'); }
    else if (r === 'circle') { this.setMode('circle'); this.syncMath(); }
    else if (r === 'fx') this.plotDialog();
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
    if (this.doc.bg !== 'koord') { this.doc.bg = 'koord'; this.bgSel.value = 'koord'; if (this.color === '#FFFFFF') this.setColor(INK[0]); strokes.forEach((s) => { if (s.c === '#FFFFFF') s.c = INK[0]; }); }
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
ICONS.chalk = '<path d="M5.5 15.5 15 6l3 3-9.5 9.5z"/><path d="M5.5 15.5 4 20l4.5-1.5"/><path d="M12 9l3 3" opacity=".5"/>';
ICONS.compass2 = '<circle cx="12" cy="4.5" r="1.6"/><path d="M11.4 6 7 20M12.6 6 17 20"/>';
ICONS.circleDraw = '<circle cx="12" cy="12" r="8"/><path d="M12 12h8"/><circle cx="12" cy="12" r="1.2"/>';
function chalkPattern(id, col) {
  const p = sv('pattern', { id, width: 26, height: 26, patternUnits: 'userSpaceOnUse' });
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 80; i++) p.append(sv('circle', { cx: (rnd() * 26).toFixed(1), cy: (rnd() * 26).toFixed(1), r: (0.35 + rnd() * 1.1).toFixed(2), fill: col, opacity: (0.45 + rnd() * 0.5).toFixed(2) }));
  return p;
}
/* Kreide-Geräusch: Rauschen, dessen Lautstärke dem Tempo des Stifts folgt */
const ChalkSnd = {
  on: () => Store.get('bd.chalkSnd', true),
  start() {
    if (!this.on()) return; const c = Snd.unlock(); if (!c) return; this.stop();
    if (!this.buf) { this.buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.6 * b + 0.4 * w; d[i] = (Math.random() < 0.004 ? 3 : 1) * b; } }
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), hp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.buf; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.9; hp.type = 'highpass'; hp.frequency.value = 900; g.gain.value = 0;
    src.connect(bp).connect(hp).connect(g).connect(c.destination); src.start(0, Math.random() * 1.5);
    this.n = { src, g, bp, c }; this.lx = null;
  },
  feed(x, y) {
    const n = this.n; if (!n) return; const t = performance.now();
    if (this.lx) { const dt = Math.max(8, t - this.lt), v = Math.hypot(x - this.lx, y - this.ly) / dt; n.g.gain.setTargetAtTime(Math.min(0.16, v * 0.09), n.c.currentTime, 0.03); n.bp.frequency.setTargetAtTime(2200 + Math.min(2000, v * 900) + Math.random() * 300, n.c.currentTime, 0.05); }
    this.lx = x; this.ly = y; this.lt = t;
    clearTimeout(this.idle); this.idle = setTimeout(() => { if (this.n) this.n.g.gain.setTargetAtTime(0, this.n.c.currentTime, 0.04); }, 70);
  },
  stop() { const n = this.n; if (!n) return; this.n = null; clearTimeout(this.idle); try { n.g.gain.setTargetAtTime(0, n.c.currentTime, 0.03); n.src.stop(n.c.currentTime + 0.15); } catch (e) { /* schon aus */ } },
};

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
  setChalk(on) {
    this.chalk = !!on; Store.set('bd.chalk.' + this.kind, this.chalk);
    this.chalkBtn.classList.toggle('on', this.chalk); this.chalkBtn.setAttribute('aria-pressed', String(this.chalk));
    this.chalkSndBtn.hidden = !this.chalk; this.chalkSndBtn.replaceChildren(icon(ChalkSnd.on() ? 'sound' : 'mute', 18)); this.chalkSndBtn.classList.toggle('off', !ChalkSnd.on());
    if (this.chalk && this.mode !== 'pen') this.setMode('pen');
  },
  setEraseKind(k) {
    this.eraseKind = k; Store.set('bd.erase', k);
    const eb = this.modeBtns.eraser; eb.dataset.ek = k; eb.title = 'Radierer: ' + { obj: 'ganze Striche', s: 'klein', l: 'groß' }[k]; eb.setAttribute('aria-label', eb.title);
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
    const { N, P, H, G, n } = zkGeo(it), k = this.view.k, col = this.color === '#FFFFFF' && this.doc.bg !== 'tafel' ? INK[0] : this.color;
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
    return g;
  },
  zkHit(it, wx, wy) {
    const { N, P, H, G } = zkGeo(it), k = this.view.k, R = 30 / Math.min(1, k), d = (q) => Math.hypot(wx - q[0], wy - q[1]);
    if (it._close && d(it._close) < 18 / Math.min(1, k)) return { inst: it, part: 'close' };
    if (d(G) < R) return { inst: it, part: 'zk-grip' };
    if (d(P) < R) return { inst: it, part: 'zk-pencil' };
    if (d(N) < R || d(H) < R) return { inst: it, part: 'body' };
    if (distSeg(wx, wy, H[0], H[1], N[0], N[1]) < 14 / k || distSeg(wx, wy, H[0], H[1], P[0], P[1]) < 14 / k) return { inst: it, part: 'body' };
    return null;
  },
});

/* ---------- Rituale: Checklisten für Stundenbeginn und Stundenende ---------- */
const Rituale = {
  list: Store.get('rituale', null) || [
    { id: 'beginn', name: 'Stundenbeginn', min: 2, items: ['Mein Material liegt auf dem Tisch', 'Das Handy ist in der Tasche', 'Die Hausaufgaben liegen bereit', 'Ich sitze an meinem Platz und bin leise'] },
    { id: 'ende', name: 'Stundenende', min: 3, items: ['Die Hausaufgaben sind notiert', 'Arbeitsblätter sind eingeheftet', 'Mein Platz ist aufgeräumt', 'Der Stuhl ist angeschoben'] },
  ],
  done: {}, cur: Store.get('rituale.cur', 'beginn'),
  save() { Store.set('rituale', this.list); },
};
registerTool({
  id: 'rituale', name: 'Rituale', icon: 'ritual', group: 'fuehrung',
  create(root) {
    const R = Rituale, tabs = h('div', { class: 'row wrap' }), body = h('div', { class: 'rit-body' });
    const edit = async (r) => {
      const isNew = !r; r = r || { id: uid(), name: '', min: 0, items: [] };
      const name = h('input', { class: 'inp', id: 'ritName', value: r.name, placeholder: 'z. B. Aufräumen', 'data-focus': '' }), ta = h('textarea', { class: 'inp', id: 'ritItems', rows: 7, placeholder: 'Ein Schritt je Zeile' }); ta.value = r.items.join('\n');
      let min = r.min;
      const res = await Dialog.open({ title: isNew ? 'Neues Ritual' : 'Ritual bearbeiten', body: [h('label', { class: 'field' }, h('span', 'Name'), name), h('label', { class: 'field' }, h('span', 'Schritte'), ta), h('div', { class: 'field' }, h('span', 'Zeit dafür'), stepper(min, 0, 15, (v) => { min = v; }, (v) => (v ? v + ' min' : 'ohne Zeit')))],
        buttons: [isNew ? null : { label: 'Löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }].filter(Boolean) });
      if (res === 'ok') { r.name = name.value.trim() || 'Ritual'; r.items = ta.value.split('\n').map((x) => x.trim()).filter(Boolean); r.min = min; if (isNew) R.list.push(r); R.cur = r.id; delete R.done[r.id]; }
      else if (res === 'del') { if (!(await Dialog.confirm('Das Ritual „' + r.name + '“ löschen?', 'Löschen', true))) return; R.list = R.list.filter((x) => x !== r); }
      else return;
      R.save(); draw();
    };
    const draw = () => {
      if (!R.list.find((r) => r.id === R.cur)) R.cur = R.list[0] ? R.list[0].id : null;
      Store.set('rituale.cur', R.cur);
      tabs.replaceChildren(...(R.list.length ? [seg(R.list.map((r) => [r.id, r.name]), R.cur, (v) => { R.cur = v; draw(); })] : []), h('button', { type: 'button', class: 'btn small', onclick: () => edit(null) }, icon('plus', 18), 'Neues Ritual'));
      const r = R.list.find((x) => x.id === R.cur);
      if (!r) return body.replaceChildren(emptyState('ritual', 'Noch kein Ritual', 'Lege eine Checkliste an, die die Klasse zu Beginn oder am Ende der Stunde gemeinsam abhakt.'));
      const done = (R.done[r.id] = R.done[r.id] || {}), n = r.items.filter((_, i) => done[i]).length, all = r.items.length > 0 && n === r.items.length;
      const c = curClass(), dn = c ? diensteFor(c) : null;
      const C = 2 * Math.PI * 52, pct = r.items.length ? n / r.items.length : 0, li = lessonInfo(), left = r.items.length - n;
      const sub = [c && 'Klasse ' + c.name, li.cur && li.cur.p.label + '. Stunde'].filter(Boolean).join(' · ');
      const ring = sv('svg', { viewBox: '0 0 120 120', class: 'rit-ring', 'aria-hidden': 'true' }, sv('circle', { cx: 60, cy: 60, r: 52, class: 'rit-ring-bg' }), sv('circle', { cx: 60, cy: 60, r: 52, class: 'rit-ring-arc', 'stroke-dasharray': C, 'stroke-dashoffset': C * (1 - pct), transform: 'rotate(-90 60 60)' }));
      const toggleItem = (i) => { done[i] = !done[i]; if (r.items.every((_, j) => done[j]) && Timer.sound) Snd.play('richtig'); draw(); };
      body.replaceChildren(h('div', { class: 'rit' + (all ? ' all' : '') },
        h('div', { class: 'rit-main' },
          h('div', { class: 'rit-head' }, h('h1', r.name), sub ? h('p', { class: 'rit-sub' }, sub) : null),
          h('ol', { class: 'rit-list' }, r.items.map((t, i) => h('li', h('button', { type: 'button', class: 'rit-item' + (done[i] ? ' on' : ''), 'aria-pressed': String(!!done[i]), onclick: () => toggleItem(i) }, h('span', { class: 'rit-box' }, done[i] ? icon('check', 30) : String(i + 1)), h('span', { class: 'rit-text' }, t)))))),
        h('aside', { class: 'rit-side' },
          h('div', { class: 'rit-ringwrap' }, ring, h('div', { class: 'rit-count' }, all ? icon('check', 56) : [h('b', String(n)), h('span', 'von ' + r.items.length)])),
          h('div', { class: 'rit-state' }, all ? 'Alles erledigt' : left === 1 ? 'Noch ein Schritt' : 'Noch ' + left + ' Schritte'),
          r.min ? h('button', { type: 'button', class: 'btn primary big', onclick: () => { Timer.start(r.min * 60); toast('Timer läuft: ' + r.min + ' Minuten'); } }, icon('timer', 24), r.min + ' min Timer') : null,
          h('div', { class: 'row center' }, h('button', { type: 'button', class: 'btn small', onclick: () => { R.done[r.id] = {}; draw(); } }, icon('reset', 18), 'Von vorn'), h('button', { type: 'button', class: 'btn small', onclick: () => edit(r) }, icon('edit', 18), 'Bearbeiten')),
          dn ? h('div', { class: 'rit-dienste' }, h('b', dienstPeriod(c).kopf), dn.map((x) => h('div', { class: 'dienst' }, h('b', x.name), h('span', x.who.join(', '))))) : null)));
    };
    root.append(h('div', { class: 'rituale' }, tabs, body));
    bus.on('class', draw); bus.on('data', draw);
    draw();
  },
});

/* ---------- Speicher für Noten und Schülerdaten ----------
   Ohne Passwort liegen die Daten lesbar in der Datenbank des Browsers auf diesem Gerät. Wer in den Einstellungen
   ein Passwort zuschaltet, bekommt sie verschlüsselt:
   AES-GCM 256 mit einem Schlüssel aus dem Passwort (PBKDF2, SHA-256). Ohne Passwort ist nichts lesbar,
   auch nicht in der Sicherungsdatei. Das Passwort selbst wird nirgends gespeichert. */
const b64e = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = (str) => { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const Vault = {
  rec: null, key: null, data: null, loaded: false, saveT: 0, chain: Promise.resolve(), lastAct: Date.now(), hiddenAt: 0, ITER: 400000,
  blank() { return { v: 1, classes: {}, entries: [], rem: [], mappe: {}, briefe: [] }; },
  ok() { return !!(window.crypto && crypto.subtle && window.TextEncoder); },
  /* Standard: ohne Passwort, gespeichert nur auf diesem Gerät. Ein Passwort lässt sich in den Einstellungen zuschalten. */
  async load() {
    try { this.rec = (await DB.get('vault', 'main')) || null; } catch (e) { this.rec = null; }
    if (!this.rec) { this.data = this.blank(); this.rec = { id: 'main', v: 1, plain: true }; await this.flush(); }
    else if (this.rec.plain) this.data = Object.assign(this.blank(), this.rec.data || {});
    this.loaded = true; bus.emit('vault');
  },
  exists() { return !!this.rec; },
  isEnc() { return !!(this.rec && !this.rec.plain); },
  open() { return !!this.data; },
  async derive(pw, salt, iter) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async seal(obj, key, salt, iter) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    return { id: 'main', v: 1, salt, iter, iv, ct, updated: Date.now() };
  },
  /* Passwortschutz einschalten: die vorhandenen Daten werden verschlüsselt */
  async enablePw(pw) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), key = await this.derive(pw, salt, this.ITER), data = this.data || this.blank();
    const rec = await this.seal(data, key, salt, this.ITER);
    await DB.put('vault', rec); this.rec = rec; this.key = key; this.data = data; S.settings.pwMode = 'an'; save('settings'); this.touch(); bus.emit('vault');
  },
  async disablePw() { if (!this.data) throw new Error('zu'); this.key = null; this.rec = { id: 'main', v: 1, plain: true }; S.settings.pwMode = 'aus'; save('settings'); await this.flush(); bus.emit('vault'); },
  async unlock(pw) {
    const r = this.rec; if (!r || r.plain) return;
    const key = await this.derive(pw, new Uint8Array(r.salt), r.iter);
    let plain;
    try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(r.iv) }, key, r.ct); } catch (e) { throw new Error('passwort'); }
    this.key = key; this.data = Object.assign(this.blank(), JSON.parse(new TextDecoder().decode(plain))); this.touch();
    if (S.settings.pwMode !== 'an') { await this.disablePw(); toast('Der Passwortschutz ist jetzt ausgeschaltet.'); return; }
    bus.emit('vault');
  },
  lock(silent) { if (!this.data || !this.isEnc()) return; clearTimeout(this.saveT); this.flush(); this.data = null; this.key = null; if (!silent) toast('Notenbuch gesperrt'); bus.emit('vault'); },
  save() { if (!this.data) return; clearTimeout(this.saveT); this.saveT = setTimeout(() => this.flush(), 500); },
  flush() {
    if (!this.data) return this.chain;
    const data = JSON.parse(JSON.stringify(this.data)), key = this.key, r = this.rec;
    this.chain = this.chain.then(async () => {
      let rec;
      if (!r || r.plain || !key) rec = { id: 'main', v: 1, plain: true, data, updated: Date.now() };
      else rec = await this.seal(data, key, new Uint8Array(r.salt), r.iter);
      await DB.put('vault', rec); this.rec = rec;
    }).catch(() => toast('Speichern nicht möglich: Der Gerätespeicher ist voll oder gesperrt.'));
    return this.chain;
  },
  async changePw(oldPw, newPw) {
    const r = this.rec, key0 = await this.derive(oldPw, new Uint8Array(r.salt), r.iter);
    try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(r.iv) }, key0, r.ct); } catch (e) { throw new Error('passwort'); }
    if (!this.data) throw new Error('zu');
    const salt = crypto.getRandomValues(new Uint8Array(16)), key = await this.derive(newPw, salt, this.ITER);
    const rec = await this.seal(this.data, key, salt, this.ITER); await DB.put('vault', rec); this.rec = rec; this.key = key;
  },
  async reset() { clearTimeout(this.saveT); await DB.del('vault', 'main'); this.rec = null; this.data = null; this.key = null; S.settings.pwMode = 'aus'; save('settings'); await this.load(); },
  touch() { this.lastAct = Date.now(); },
  exportRec() { const r = this.rec; if (!r) return null; if (r.plain) return this.data ? { v: 1, plain: true, data: this.data } : null; return { v: 1, salt: b64e(r.salt), iter: r.iter, iv: b64e(r.iv), ct: b64e(r.ct), updated: r.updated }; },
  async importRec(x) {
    if (!x) return;
    clearTimeout(this.saveT); this.key = null;
    if (x.plain) { this.data = Object.assign(this.blank(), x.data || {}); this.rec = { id: 'main', v: 1, plain: true }; await this.flush(); bus.emit('vault'); return; }
    if (!x.ct) return;
    const rec = { id: 'main', v: 1, salt: b64d(x.salt), iter: x.iter, iv: b64d(x.iv), ct: b64d(x.ct).buffer, updated: x.updated || Date.now() };
    await DB.put('vault', rec); this.rec = rec; this.data = null; bus.emit('vault');
  },
  cls(cid) { const d = this.data; if (!d.classes[cid]) d.classes[cid] = { faecher: [], bew: [], avsv: {}, kdb: null }; return d.classes[cid]; },
};
/* Sperre nach Untätigkeit oder wenn die App länger im Hintergrund war */
function lockMinutes() { const v = S.settings.lockMin; return v == null ? 15 : v; }
document.addEventListener('pointerdown', () => Vault.touch(), true);
document.addEventListener('keydown', () => Vault.touch(), true);
setInterval(() => { const m = lockMinutes(); if (m && Vault.isEnc() && Vault.open() && Date.now() - Vault.lastAct > m * 60000) Vault.lock(); }, 15000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { Vault.hiddenAt = Date.now(); Vault.flush(); return; }
  const m = lockMinutes(); if (m && Vault.isEnc() && Vault.open() && Vault.hiddenAt && Date.now() - Vault.hiddenAt > m * 60000) Vault.lock(true);
});

/* Sperrbildschirm: zeigt Anmeldung oder Einrichtung, solange der Tresor zu ist */
function vaultGate(title) {
  const box = h('div', { class: 'gate' });
  if (!Vault.loaded || !Vault.isEnc()) { box.append(h('p', { class: 'hint' }, 'Wird geladen …')); return box; }
  if (!Vault.ok()) { box.append(emptyState('lock', 'Verschlüsselung nicht verfügbar', 'Dieser Browser bietet hier keine Verschlüsselung an. Bitte die App über ihre https-Adresse öffnen.')); return box; }
  const pw = h('input', { class: 'inp big', type: 'password', id: 'vaultPw', autocomplete: 'current-password', placeholder: 'Passwort', 'aria-label': 'Passwort' });
  const err = h('p', { class: 'gate-err', role: 'alert' });
  const go = h('button', { type: 'button', class: 'btn primary big' }, 'Entsperren');
  const run = async () => { if (!pw.value) return; go.disabled = true; go.textContent = 'Einen Moment …'; err.textContent = ''; try { await Vault.unlock(pw.value); } catch (e) { err.textContent = e.message === 'passwort' ? 'Das Passwort stimmt nicht.' : 'Die Daten konnten nicht geöffnet werden.'; go.disabled = false; go.textContent = 'Entsperren'; pw.select(); } };
  go.onclick = run; pw.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  box.append(h('div', { class: 'gate-card' }, icon('lock', 40), h('h2', title + ' ist gesperrt'),
    h('p', { class: 'hint' }, S.settings.pwMode === 'an' ? 'Noten und Schülerdaten sind mit einem Passwort geschützt.' : 'Die Daten wurden vorher mit einem Passwort gesichert. Gib es einmal ein, danach öffnet sich das Notenbuch ohne Passwort.'), pw, go, err,
    h('button', { type: 'button', class: 'btn small', onclick: async () => {
      if (!(await Dialog.confirm('Das gesperrte Notenbuch auf diesem Gerät löschen und ohne Passwort neu beginnen? Klassenlisten, Stundenplan und alles andere bleiben. Alle Noten und Einträge im Notenbuch gingen dabei verloren.', 'Löschen und neu beginnen', true))) return;
      await Vault.reset(); toast('Neu begonnen. Das Notenbuch öffnet sich jetzt ohne Passwort.');
    } }, 'Passwort vergessen? Neu beginnen')));
  setTimeout(() => { if (pw.isConnected && !document.querySelector('.modal-back')) pw.focus(); }, 60);
  return box;
}

/* ---------- Notenbuch: Noten, Hausaufgaben, Material, Fehlzeiten, Notizen ---------- */
const fold = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const NB_KAT = { s: 'Schriftlich', m: 'Mündlich', f: 'Fachspezifisch' };
const NB_PRESET = { haupt: { s: 60, m: 40, f: 0 }, neben: { s: 40, m: 50, f: 10 }, gus: { s: 40, m: 60, f: 0 } };
const NB_PRESET_LABEL = { haupt: 'Hauptfach 60 / 40', neben: 'Nebenfach 40 / 50 / 10', gus: 'Gesundheit und Soziales 40 / 60' };
const NB_TYP = { ha: 'Hausaufgabe', mat: 'Material', fz: 'Fehlt', vsp: 'Verspätet', notiz: 'Notiz', vorfall: 'Vorfall', lob: 'Lob' };
const NB_GOOD = 2.3, NB_BAD = 4.2;
function nbPreset(name) { const n = fold(name); if (/^(mathe|mathematik|deutsch|englisch|ma|de|en)$/.test(n) || /^mathe/.test(n)) return 'haupt'; if (/gesundheit|^gus$|^g ?& ?s$/.test(n)) return 'gus'; return 'neben'; }
function parseGrade(raw) {
  const s = String(raw || '').trim().replace(/\s+/g, '').replace('.', ',');
  if (!s) return null;
  let m = /^([1-6])([+-]?)$/.exec(s);
  if (m) { const n = +m[1], v = m[2] === '+' ? n - 0.3 : m[2] === '-' ? n + 0.3 : n; if (v < 0.7 || v > 6) return null; return { raw: m[1] + m[2], v }; }
  m = /^([0-6]),(\d{1,2})$/.exec(s);
  if (m) { const v = parseFloat(m[1] + '.' + m[2]); if (v < 0.7 || v > 6) return null; return { raw: s, v }; }
  return null;
}
function gradeFromNum(v) {
  if (!(v > 0)) return null; const n = Math.round(v);
  if (Math.abs(v - n) < 0.02) return String(n);
  for (let k = 1; k <= 6; k++) { if (Math.abs(v - (k - 0.3)) < 0.04 && k > 1) return k + '+'; if (Math.abs(v - (k + 0.3)) < 0.04 && k < 6) return k + '-'; }
  if (Math.abs(v - 0.7) < 0.04) return '1+';
  return String(Math.round(v * 100) / 100).replace('.', ',');
}
const fmtG = (v) => (v == null || isNaN(v) ? '' : (Math.round(v * 10) / 10).toFixed(1).replace('.', ','));
const gradeTone = (v) => (v == null ? '' : v <= NB_GOOD ? 'good' : v >= NB_BAD ? 'bad' : '');
const isoToday = () => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const fmtD = (iso) => (iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' : '');
const inP = (iso, P) => !!iso && iso >= P.a && iso < P.b;
/* Durchschnitt einer Kategorie und Zeugnisnote nach Gewichtung; eine fehlende fachspezifische Note zählt zum Mündlichen */
function nbCalc(C, F, sid, P) {
  const K = nbKats(F, C), out = {};
  K.forEach((k) => {
    let sw = 0, sg = 0;
    C.bew.forEach((b) => { if (b.fid !== F.id || b.kat !== k.id || !inP(b.d, P)) return; const g = parseGrade(b.n[sid]); if (!g) return; const w = b.g > 0 ? b.g : 1; sw += g.v * w; sg += w; });
    out[k.id] = sg ? sw / sg : null;
  });
  const w = {}; K.forEach((k) => { w[k.id] = k.w || 0; });
  K.forEach((k) => { if (out[k.id] == null && w[k.id] && k.fb && w[k.fb] != null) { w[k.fb] += w[k.id]; w[k.id] = 0; } });
  let tw = 0, ts = 0; K.forEach((k) => { if (out[k.id] != null && w[k.id] > 0) { tw += w[k.id]; ts += out[k.id] * w[k.id]; } });
  out.z = tw ? ts / tw : null;
  return out;
}
function nbFachForLesson(C) {
  const li = lessonInfo(), want = li.cur && li.cur.cell && li.cur.cell.fach ? fold(li.cur.cell.fach) : '';
  if (want) { const hit = C.faecher.find((F) => { const n = fold(F.name); return n === want || (want.length >= 3 && (n.startsWith(want) || want.startsWith(n))); }); if (hit) return hit.id; }
  return null;
}
async function gradePicker(title, current) {
  return new Promise((resolve) => {
    let done = false;
    const pick = (v) => { if (done) return; done = true; const m = grid.closest('.modal'); if (m) m._close(v); };
    const rows = [1, 2, 3, 4, 5].map((n) => h('div', { class: 'gp-row' }, ['+', '', '-'].map((t) => { const r = n + t; return h('button', { type: 'button', class: 'gp-btn' + (current === r ? ' on' : ''), onclick: () => pick(r) }, r); })));
    rows.push(h('div', { class: 'gp-row' }, h('button', { type: 'button', class: 'gp-btn' + (current === '6' ? ' on' : ''), onclick: () => pick('6') }, '6')));
    const grid = h('div', { class: 'gp' }, rows);
    Dialog.open({ title, body: grid, buttons: [current ? { label: 'Note entfernen', value: '', danger: true } : null, { label: 'Andere Note …', value: '?' }, { label: 'Abbrechen', value: null }].filter(Boolean) }).then(async (v) => {
      if (v === '?') { const x = await Dialog.prompt(title, current || '', { hint: 'Zum Beispiel 2,5 oder 3-', placeholder: 'Note' }); if (x == null) return resolve(null); if (!x.trim()) return resolve(''); const g = parseGrade(x); if (!g) { toast('Bitte eine Note von 1 bis 6 eingeben, z. B. 2,5 oder 3-.'); return resolve(null); } return resolve(g.raw); }
      resolve(v === undefined ? null : v);
    });
  });
}
const coarse = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };

registerTool({
  id: 'noten', name: 'Notenbuch', short: 'Noten', icon: 'grade', group: 'orga',
  create(root) {
    const st = Object.assign({ tab: 'erfassen', mode: 'ha', per: 'hj', fach: {}, sel: {} }, Store.get('nb.ui', {}));
    st.date = isoToday();
    const saveUi = () => Store.set('nb.ui', { tab: st.tab, mode: st.mode, per: st.per, fach: st.fach, sel: st.sel });
    const body = h('div', { class: 'nb-body' });
    this.openStudent = (cid, sid) => { st.tab = 'schueler'; st.sel[cid] = sid; saveUi(); draw(); };
    this.openTab = (t) => { st.tab = t; saveUi(); draw(); };
    this.editCol = (F, C, b, k) => editCol(F, C, b, k);
    this.editFach = (c, C, F) => editFach(c, C, F);
    this.setFach = (cid, fid, per) => { st.fach[cid] = fid; if (per) st.per = per; if (st.tab !== 'noten') st.tab = 'noten'; saveUi(); draw(); };
    const draw = () => {
      if (!Vault.open()) { body.replaceChildren(vaultGate('Das Notenbuch')); return; }
      const c = curClass();
      if (st.tab === 'erfassen' || st.tab === 'import') st.tab = 'noten'; const tabs = st.tab === 'noten' ? null : h('button', { type: 'button', class: 'btn small', onclick: () => { if (st.tab === 'schueler' && typeof Mappe !== 'undefined') { Mappe.stud = null; Mappe.open('schueler'); } else { st.tab = 'noten'; saveUi(); draw(); } } }, icon('back', 18), st.tab === 'schueler' ? 'Alle Schüler' : 'Zu den Noten');
      const head = h('div', { class: 'row between wrap nb-head' }, tabs, h('div', { class: 'row' },
        st.tab === 'noten' || st.tab === 'schueler' ? seg([['hj', nbPeriod('hj').label], ['sj', 'Schuljahr']], st.per, (v) => { st.per = v; saveUi(); draw(); }) : null,
        Vault.isEnc() ? h('button', { type: 'button', class: 'btn small', onclick: () => Vault.lock() }, icon('lock', 18), 'Sperren') : null));
      if (st.tab === 'import') { body.replaceChildren(head, viewImport()); return; }
      if (!c) { body.replaceChildren(head, h('section', { class: 'card' }, emptyState('klassen', 'Keine Klasse gewählt', 'Oben eine Klasse wählen.'))); return; }
      if (!c.students.length) { body.replaceChildren(head, h('section', { class: 'card' }, emptyState('klassen', 'Die Klasse ' + c.name + ' hat noch keine Namen', 'Namen in den Klassenlisten eintragen.', h('button', { type: 'button', class: 'btn', onclick: () => Shell.show('klassen') }, 'Zu den Klassenlisten'), h('button', { type: 'button', class: 'btn primary', onclick: () => { st.tab = 'import'; draw(); } }, 'Klassenmappe einlesen')))); return; }
      const C = Vault.cls(c.id);
      body.replaceChildren(head, st.tab === 'erfassen' ? viewErfassen(c, C) : st.tab === 'noten' ? viewNoten(c, C) : viewSchueler(c, C));
    };
    const addFach = async (c, C) => {
      const name = await Dialog.prompt('Neues Fach für ' + c.name, '', { placeholder: 'z. B. Mathematik' });
      if (!name || !name.trim()) return null;
      const ex = C.faecher.find((F) => fold(F.name) === fold(name.trim())); if (ex) return ex.id;
      const F = { id: uid(), name: name.trim(), w: Object.assign({}, NB_PRESET[nbPreset(name)]) }; nbKats(F, C); C.faecher.push(F); Vault.save(); return F.id;
    };
    const fachSel = (c, C, onchange) => {
      let fid = st.fach[c.id]; if (!C.faecher.find((F) => F.id === fid)) fid = nbFachForLesson(C) || (C.faecher[0] && C.faecher[0].id) || null; st.fach[c.id] = fid;
      return h('div', { class: 'chips nb-faecher' }, C.faecher.map((F) => h('button', { type: 'button', class: 'chip fach-chip' + (F.id === fid ? ' on' : ''), style: `--fc:${fachColor(F.name)}`, onclick: () => { st.fach[c.id] = F.id; saveUi(); onchange(); } }, h('i', { class: 'fach-dot' }), F.name)),
        h('button', { type: 'button', class: 'chip dashed', onclick: async () => { const id = await addFach(c, C); if (id) { st.fach[c.id] = id; saveUi(); onchange(); } } }, '+ Fach'));
    };
    /* ----- Erfassen in der Stunde ----- */
    const viewErfassen = (c, C) => {
      const chips = fachSel(c, C, draw), fid = st.fach[c.id], F = C.faecher.find((x) => x.id === fid), P = nbPeriod('hj');
      const date = h('input', { class: 'inp small', type: 'date', id: 'nbDate', value: st.date, 'aria-label': 'Datum', onchange: (e) => { st.date = e.target.value || isoToday(); draw(); } });
      const modes = seg([['ha', 'Hausaufgabe'], ['mat', 'Material'], ['fz', 'Fehlt'], ['vsp', 'Verspätet'], ['m', 'Note']], st.mode, (v) => { st.mode = v; saveUi(); draw(); });
      const E = Vault.data.entries, mine = (sid, typ) => E.filter((e) => e.cid === c.id && e.sid === sid && e.typ === typ);
      const qK = F ? nbKats(F, C) : [], qKat = F ? (qK.find((k) => k.id === st.qkat) ? st.qkat : nbOralKat(F, C)) : 'm', qG = st.qg || 1;
      const mBew = F ? C.bew.find((b) => b.fid === F.id && b.kat === qKat && b.d === st.date && b.quick && (b.g || 1) === qG) : null;
      const tiles = c.students.map((s) => {
        let on = false, badge = '', sub = '';
        if (st.mode === 'm') { const g = mBew && mBew.n[s.id]; on = !!g; badge = g || ''; const z = F ? nbCalc(C, F, s.id, P) : null; sub = z && z[qKat] != null ? nbKat(F, qKat).kurz + ' Ø ' + fmtG(z[qKat]) : ''; }
        else { const all = mine(s.id, st.mode), today = all.filter((e) => e.d === st.date && (st.mode === 'fz' || st.mode === 'vsp' || !F || e.fach === F.name)); on = today.length > 0; const n = all.filter((e) => inP(e.d, P)).length; badge = n ? String(n) : ''; sub = n ? n + '× im Halbjahr' : ''; }
        return h('button', { type: 'button', class: 'nb-tile' + (on ? ' on' : '') + ' m-' + st.mode, 'aria-pressed': String(on), onclick: () => tap(s, on) }, h('b', s.name), sub ? h('small', sub) : null, badge ? h('span', { class: 'nb-badge' }, badge) : null);
      });
      const tap = async (s, on) => {
        if (st.mode !== 'fz' && st.mode !== 'vsp' && !F) { toast('Bitte zuerst ein Fach anlegen.'); return; }
        if (st.mode === 'm') {
          let b = mBew; const g = await gradePicker(nbKat(F, qKat).name + ' für ' + s.name + (qG !== 1 ? ' (' + gwLabel(qG) + ')' : ''), b ? b.n[s.id] : '');
          if (g == null) return;
          if (!b) { if (!g) return; b = { id: uid(), fid: F.id, kat: qKat, d: st.date, t: nbKat(F, qKat).name, g: qG, n: {}, quick: 1 }; C.bew.push(b); }
          if (g) b.n[s.id] = g; else delete b.n[s.id];
          if (!Object.keys(b.n).length) C.bew = C.bew.filter((x) => x !== b);
        } else if (on) {
          Vault.data.entries = E.filter((e) => !(e.cid === c.id && e.sid === s.id && e.typ === st.mode && e.d === st.date && (st.mode === 'fz' || st.mode === 'vsp' || !F || e.fach === F.name)));
        } else {
          E.push({ id: uid(), cid: c.id, sid: s.id, typ: st.mode, d: st.date, fach: st.mode === 'vsp' ? '' : F ? F.name : '', text: '', st: st.mode === 'fz' ? 'offen' : undefined });
          if (['ha', 'mat', 'vsp'].includes(st.mode)) setTimeout(() => Briefe.after(c, s, st.mode, F ? F.name : ''), 80);
        }
        Vault.save(); draw();
      };
      const dayN = {}; E.forEach((e) => { if (e.cid === c.id && e.d === st.date && ['ha', 'mat', 'fz', 'vsp'].includes(e.typ)) dayN[e.typ] = (dayN[e.typ] || 0) + 1; });
      const sum = Object.entries(dayN).map(([k, n]) => n + '× ' + NB_TYP[k]).join(' · ');
      return h('div', { class: 'nb-erfassen' },
        h('div', { class: 'row wrap' }, date, chips),
        h('div', { class: 'row wrap' }, modes),
        st.mode === 'm' && F ? h('div', { class: 'row wrap nb-qopts' }, seg(nbKats(F, C).map((k) => [k.id, k.kurz + ' ' + k.name]), qKat, (v) => { st.qkat = v; draw(); }), seg(NB_GW.map(([v, l]) => [String(v), '×' + l]).concat([['x', NB_GW.some((p) => p[0] === qG) ? 'Eigenes …' : gwLabel(qG)]]), NB_GW.some((p) => p[0] === qG) ? String(qG) : 'x', async (v) => { if (v === 'x') { const a = await Dialog.prompt('Eigenes Gewicht', String(qG), { placeholder: 'z. B. 8' }); const n = parseFloat(String(a || '').replace(',', '.')); if (n > 0) st.qg = n; } else st.qg = parseFloat(v); draw(); })) : null,
        !F && st.mode !== 'fz' && st.mode !== 'vsp' ? h('p', { class: 'hint' }, 'Für Hausaufgaben, Material und Noten braucht die Klasse ein Fach: oben auf „+ Fach“ tippen.') : null,
        h('div', { class: 'nb-grid' }, tiles),
        h('p', { class: 'hint' }, (sum ? 'Am ' + fmtD(st.date) + ': ' + sum + '. ' : '') + (st.mode === 'm' ? 'Antippen und Note wählen. Sie landet mit Datum, Kürzel und Gewicht in einer eigenen Spalte („' + (F ? nbKat(F, qKat).kurz : 'MÜ') + ' ' + fmtD(st.date) + (qG !== 1 ? ' ' + gwLabel(qG) : '') + '“).' : 'Antippen trägt ein, erneutes Antippen nimmt es zurück.')));
    };
    /* ----- Notentabelle ----- */
    const editFach = async (c, C, F) => {
      const name = h('input', { class: 'inp', id: 'nbFName', value: F.name });
      let farbe = fachColor(F.name);
      const kats = nbKats(F, C).map((k) => Object.assign({}, k)), out = h('div', { class: 'kat-sum' }), rows = h('div', { class: 'kat-rows' });
      const upd = () => {
        const t = kats.reduce((a, k) => a + (k.w || 0), 0);
        out.replaceChildren(h('div', { class: 'kat-bar' }, kats.map((k) => h('i', { style: `width:${t ? (k.w / t) * 100 : 0}%;background:${k.farbe}`, title: k.name }))), h('span', { class: 'hint' }, t === 100 ? 'Zusammen 100 %.' : 'Zusammen ' + t + ' %. Es wird anteilig gerechnet.'));
      };
      const drawRows = () => {
        rows.replaceChildren(...kats.map((k, i) => {
          const nm = h('input', { class: 'inp', value: k.name, 'aria-label': 'Name der Kategorie', oninput: (e) => { k.name = e.target.value; } });
          const kz = h('input', { class: 'inp kat-kurz', value: k.kurz || '', maxlength: 4, 'aria-label': 'Kürzel', oninput: (e) => { k.kurz = e.target.value.toUpperCase(); e.target.value = k.kurz; } });
          const sw = h('button', { type: 'button', class: 'kat-sw', style: `--c:${k.farbe}`, 'aria-label': 'Farbe für ' + k.name, onclick: async () => { let v = k.farbe; const ok = await Dialog.open({ title: 'Farbe für ' + (k.name || 'Kategorie'), body: colorPicker(v, (x) => { v = x; }, KAT_COLORS.concat(PASTELL.slice(0, 4))), buttons: [{ label: 'Abbrechen', value: false }, { label: 'Übernehmen', value: true, primary: true }] }); if (ok) { k.farbe = v; drawRows(); upd(); } } });
          return h('div', { class: 'kat-row' }, sw, nm, kz, stepper(k.w || 0, 0, 100, (v) => { k.w = v; upd(); }, (v) => v + ' %'),
            ibtn('trash', 'Kategorie entfernen', async () => { const n = C.bew.filter((b) => b.fid === F.id && b.kat === k.id).length; if (kats.length < 2) return toast('Mindestens eine Kategorie muss bleiben.'); if (n && !(await Dialog.confirm('In „' + k.name + '“ gibt es ' + n + ' Notenspalten. Sie wandern in „' + kats.find((x) => x !== k).name + '“.', 'Entfernen', true))) return; kats.splice(i, 1); drawRows(); upd(); }));
        }));
      };
      const presets = h('div', { class: 'chips' }, KAT_PRESETS.map(([l, list]) => h('button', { type: 'button', class: 'chip', onclick: () => { list.forEach(([n, kz, w], i) => { if (kats[i]) Object.assign(kats[i], { name: n, kurz: kz, w }); else kats.push({ id: uid(), name: n, kurz: kz, farbe: KAT_COLORS[i % KAT_COLORS.length], w }); }); kats.slice(list.length).forEach((k) => { k.w = 0; }); drawRows(); upd(); } }, l)));
      drawRows(); upd();
      const r = await Dialog.open({ title: 'Fach bearbeiten', wide: true, body: [
        h('label', { class: 'field' }, h('span', 'Name'), name),
        h('div', { class: 'field' }, h('span', 'Farbe des Fachs (auch im Stundenplan)'), colorPicker(farbe, (v) => { farbe = v; })),
        h('div', { class: 'field' }, h('span', 'Notenverteilung'), presets), h('div', { class: 'kat-head' }, h('span', 'Farbe'), h('span', 'Kategorie'), h('span', 'Kürzel'), h('span', 'Anteil'), h('span')), rows,
        h('button', { type: 'button', class: 'btn small', onclick: () => { kats.push({ id: uid(), name: 'Neue Kategorie', kurz: '', farbe: KAT_COLORS[kats.length % KAT_COLORS.length], w: 0 }); drawRows(); upd(); } }, icon('plus', 18), 'Kategorie'), out,
        h('p', { class: 'hint' }, 'Hat eine Kategorie noch keine Note, zählen die übrigen anteilig. Die fachspezifische Note geht dann ins Mündliche.')],
        buttons: [{ label: 'Fach löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Speichern', value: 'ok', primary: true }] });
      if (r === 'ok') {
        const old = F.name; F.name = name.value.trim() || F.name;
        kats.forEach((k) => { k.name = (k.name || '').trim() || 'Kategorie'; k.kurz = (k.kurz || '').trim() || k.name.slice(0, 2).toUpperCase(); });
        const keep = new Set(kats.map((k) => k.id)); C.bew.forEach((b) => { if (b.fid === F.id && !keep.has(b.kat)) b.kat = kats[0].id; });
        F.kats = kats; F.w = { s: 0, m: 0, f: 0 }; kats.forEach((k) => { if (k.id in F.w) F.w[k.id] = k.w; });
        if (fachColor(F.name) !== farbe || old !== F.name) setFachColor(F.name, farbe);
      } else if (r === 'del') { if (!(await Dialog.confirm('Das Fach „' + F.name + '“ mit allen Noten in ' + c.name + ' löschen? Es bleibt 30 Tage im Papierkorb.', 'Löschen', true))) return; trPut('fach', F.name + ' · ' + c.name, C.bew.filter((b) => b.fid === F.id).length + ' Bewertungen', { cid: c.id, F, bews: C.bew.filter((b) => b.fid === F.id) }, true); C.faecher = C.faecher.filter((x) => x !== F); C.bew = C.bew.filter((b) => b.fid !== F.id); }
      else return;
      Vault.save(); draw();
    };
    const editCol = async (F, C, b, katId) => {
      const K = nbKats(F, C), isNew = !b; b = b || { id: uid(), fid: F.id, kat: katId || K[0].id, d: isoToday(), t: '', g: 1, n: {} };
      const t = h('input', { class: 'inp', id: 'nbCT', value: b.t, placeholder: 'z. B. Klassenarbeit 2', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'nbCD', value: b.d });
      let kat = b.kat, g = b.g || 1;
      const kz = h('input', { class: 'inp kat-kurz', id: 'nbCK', value: b.kurz || '', maxlength: 4, placeholder: nbKat(F, kat).kurz, 'aria-label': 'Kürzel' });
      const gwOwn = h('input', { class: 'inp small', type: 'number', id: 'nbCGw', min: '0.1', max: '100', step: '0.5', inputmode: 'decimal', placeholder: '×', style: 'width:80px', value: NB_GW.some((p) => p[0] === g) ? '' : String(g) });
      const gwSeg = seg(NB_GW.map(([v, l]) => [String(v), '×' + l]), String(g), (v) => { g = parseFloat(v); gwOwn.value = ''; });
      gwOwn.addEventListener('input', () => { const v = parseFloat(String(gwOwn.value).replace(',', '.')); if (v > 0) { g = v; gwSeg.querySelectorAll('button').forEach((b) => b.classList.remove('on')); } });
      const r = await Dialog.open({ title: isNew ? 'Neue Notenspalte' : 'Notenspalte bearbeiten', body: [
        h('label', { class: 'field' }, h('span', 'Bezeichnung'), t),
        h('div', { class: 'field' }, h('span', 'Kategorie'), seg(K.map((k) => [k.id, k.name]), kat, (v) => { kat = v; kz.placeholder = nbKat(F, v).kurz; })),
        h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Datum'), d), h('label', { class: 'field' }, h('span', 'Kürzel'), kz), h('div', { class: 'field' }, h('span', 'Gewicht dieser Note'), h('div', { class: 'row wrap' }, gwSeg, h('label', { class: 'field inline' }, h('span', 'eigenes'), gwOwn)))),
        h('p', { class: 'hint' }, 'Das Gewicht gilt innerhalb der Kategorie. ×2 zählt doppelt, ×½ halb. Für mehr als ×5 ein eigenes Gewicht eintragen, z. B. 8.')],
        buttons: [isNew ? null : { label: 'Spalte löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: isNew ? 'Anlegen' : 'Speichern', value: 'ok', primary: true }].filter(Boolean) });
      if (r === 'ok') { b.kat = kat; b.t = t.value.trim() || nbKat(F, kat).name; b.kurz = kz.value.trim().toUpperCase() || undefined; b.d = d.value || isoToday(); b.g = g; delete b.quick; if (isNew) C.bew.push(b); }
      else if (r === 'del') { if (Object.keys(b.n).length && !(await Dialog.confirm('Die Spalte „' + b.t + '“ mit ' + Object.keys(b.n).length + ' Noten löschen? Sie bleibt 30 Tage im Papierkorb.', 'Löschen', true))) return; if (Object.keys(b.n).length) trBew(C, b); C.bew = C.bew.filter((x) => x !== b); }
      else return;
      Vault.save(); draw();
    };
    const viewNoten = (c, C) => {
      const chips = fachSel(c, C, draw), fid = st.fach[c.id], F = C.faecher.find((x) => x.id === fid), P = nbPeriod(st.per);
      if (!F) return h('div', { class: 'nb-noten' }, chips, h('section', { class: 'card' }, emptyState('grade', 'Noch kein Fach', 'Lege ein Fach an.')));
      const K = nbKats(F, C), cols = {}; K.forEach((k) => { cols[k.id] = []; });
      C.bew.filter((b) => b.fid === F.id && inP(b.d, P)).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).forEach((b) => (cols[b.kat] = cols[b.kat] || []).push(b));
      const kats = K.filter((k) => cols[k.id].length || k.w > 0).map((k) => k.id);
      const addCol = (k) => editCol(F, C, null, k);
      const touch = coarse();
      const cell = (b, s) => {
        const raw = b.n[s.id] || '', g = parseGrade(raw);
        if (touch) return h('td', h('button', { type: 'button', class: 'nb-cell ' + gradeTone(g && g.v), 'aria-label': s.name + ', ' + b.t, onclick: async () => { const v = await gradePicker(b.t + ' · ' + s.name, raw); if (v == null) return; if (v) b.n[s.id] = v; else delete b.n[s.id]; Vault.save(); draw(); } }, raw || '·'));
        const inp = h('input', { class: 'nb-in ' + gradeTone(g && g.v), value: raw, 'aria-label': s.name + ', ' + b.t, enterkeyhint: 'next', autocomplete: 'off', spellcheck: 'false' });
        inp.addEventListener('change', () => { const x = inp.value.trim(); if (!x) delete b.n[s.id]; else { const p = parseGrade(x); if (!p) { toast('„' + x + '“ ist keine Note. Beispiele: 2, 2-, 2,5'); inp.value = raw; return; } b.n[s.id] = p.raw; } Vault.save(); draw(); });
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Tab' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const td = inp.closest('td'), tr = td.parentElement, i = [...tr.children].indexOf(td), next = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? tr.previousElementSibling : tr.nextElementSibling; inp.blur(); setTimeout(() => { const t = next && next.children[i] && next.children[i].querySelector('input'); if (t) { t.focus(); t.select(); } }, 30); } });
        return h('td', inp);
      };
      const tw = K.reduce((a, k) => a + (k.w || 0), 0);
      const hr1 = h('tr', h('th', { rowspan: 2, class: 'nb-sticky' }, 'Name'), kats.map((k) => { const kk = nbKat(F, k); return h('th', { colspan: cols[k].length + 2, class: 'nb-grp', style: `--kc:${kk.farbe}` }, kk.name + ' ' + (tw ? Math.round((kk.w / tw) * 100) : 0) + ' %'); }), h('th', { rowspan: 2, class: 'nb-z' }, 'Zeugnis'));
      const hr2 = h('tr', kats.map((k) => { const kk = nbKat(F, k); return [cols[k].map((b) => h('th', { style: `--kc:${kk.farbe}` }, h('button', { type: 'button', class: 'nb-colh', title: 'Spalte bearbeiten', onclick: () => editCol(F, C, b) }, h('small', h('b', { class: 'nb-kurz' }, b.kurz || kk.kurz), ' ' + (b.src === 'kdb' ? 'KM · ' : '') + fmtD(b.d) + (b.g && b.g !== 1 ? ' · ' + gwLabel(b.g) : '')), h('span', b.t)))),
        h('th', { style: `--kc:${kk.farbe}` }, h('button', { type: 'button', class: 'nb-add', title: 'Neue Spalte: ' + kk.name, 'aria-label': 'Neue Spalte ' + kk.name, onclick: () => addCol(k) }, icon('plus', 16))),
        h('th', { class: 'nb-avg', style: `--kc:${kk.farbe}` }, 'Ø')]; }));
      const rows = c.students.map((s) => { const z = nbCalc(C, F, s.id, P); return h('tr', h('th', { class: 'nb-sticky', scope: 'row' }, s.name), kats.map((k) => [cols[k].map((b) => cell(b, s)), h('td'), h('td', { class: 'nb-avg ' + gradeTone(z[k]) }, fmtG(z[k]))]), h('td', { class: 'nb-z ' + gradeTone(z.z) }, fmtG(z.z))); });
      const avgOf = (vals) => { const v = vals.filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
      const foot = h('tr', h('th', { class: 'nb-sticky' }, 'Ø Klasse'), kats.map((k) => [cols[k].map((b) => h('td', fmtG(avgOf(c.students.map((s) => { const g = parseGrade(b.n[s.id]); return g ? g.v : null; }))))), h('td'), h('td', { class: 'nb-avg' }, fmtG(avgOf(c.students.map((s) => nbCalc(C, F, s.id, P)[k]))))]), h('td', { class: 'nb-z' }, fmtG(avgOf(c.students.map((s) => nbCalc(C, F, s.id, P).z)))));
      const legend = h('div', { class: 'kat-legend' }, h('div', { class: 'kat-bar' }, K.map((k) => h('i', { style: `width:${tw ? (k.w / tw) * 100 : 0}%;background:${k.farbe}` }))), h('div', { class: 'chips' }, K.map((k) => h('span', { class: 'kat-chip', style: `--kc:${k.farbe}` }, h('b', k.kurz), k.name + ' ' + (tw ? Math.round((k.w / tw) * 100) : 0) + ' %'))));
      return h('div', { class: 'nb-noten' }, h('div', { class: 'row between wrap' }, chips, h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn small primary', onclick: () => addCol(null) }, icon('plus', 18), 'Neue Note'), h('button', { type: 'button', class: 'btn small', onclick: () => editFach(c, C, F) }, icon('gear', 18), 'Fach, Farbe und Gewichtung'))),
        legend,
        h('div', { class: 'nb-table-wrap' }, h('table', { class: 'nb-table' }, h('thead', hr1, hr2), h('tbody', rows), h('tfoot', foot))),
        h('p', { class: 'hint' }, (touch ? 'Feld antippen und Note wählen.' : 'Noten direkt eintippen, z. B. 2, 2-, 2+ oder 2,5; Tab oder Enter springt zur nächsten Zeile.') + ' Spaltenkopf antippen, um Kürzel, Datum, Kategorie und Gewicht zu ändern. Grün bis ' + fmtG(NB_GOOD) + ', rot ab ' + fmtG(NB_BAD) + '. ' + P.label + '.'));
    };
    /* ----- Schüleransicht ----- */
    const viewSchueler = (c, C) => {
      const P = nbPeriod(st.per); let sid = st.sel[c.id]; if (!c.students.find((s) => s.id === sid)) sid = c.students[0].id; st.sel[c.id] = sid;
      const s = c.students.find((x) => x.id === sid), E = Vault.data.entries.filter((e) => e.cid === c.id && e.sid === sid);
      const list = h('nav', { class: 'nb-slist', 'aria-label': 'Schüler' }, c.students.map((x) => {
        const bad = C.faecher.filter((F) => { const z = nbCalc(C, F, x.id, P).z; return z != null && z >= NB_BAD; }).length;
        return h('button', { type: 'button', class: 'nb-sitem' + (x.id === sid ? ' on' : ''), onclick: () => { st.sel[c.id] = x.id; saveUi(); draw(); } }, h('span', x.name), bad ? h('span', { class: 'nb-flag', title: bad + ' Fach/Fächer ab ' + fmtG(NB_BAD) }, String(bad)) : null);
      }));
      const notenT = C.faecher.length ? h('table', { class: 'nb-mini' }, h('thead', h('tr', h('th', 'Fach'), h('th', 'Teilnoten'), h('th', 'Zeugnis'))),
        h('tbody', C.faecher.map((F) => { const z = nbCalc(C, F, sid, P); return h('tr', h('th', h('span', { class: 'fach-chip', style: `--fc:${fachColor(F.name)}` }, h('i', { class: 'fach-dot' }), F.name)), h('td', { class: 'nb-parts' }, nbKats(F, C).map((k) => h('span', { class: 'kat-chip ' + gradeTone(z[k.id]), style: `--kc:${k.farbe}`, title: k.name }, h('b', k.kurz), fmtG(z[k.id]) || '–'))), h('td', { class: 'nb-z ' + gradeTone(z.z) }, fmtG(z.z) || '–')); }))) : h('p', { class: 'hint' }, 'Noch keine Fächer angelegt.');
      const inPer = E.filter((e) => inP(e.d, P)), cnt = (t) => inPer.filter((e) => e.typ === t).length, fz = inPer.filter((e) => e.typ === 'fz');
      const stat = h('div', { class: 'nb-stats' }, [['Hausaufgaben', cnt('ha')], ['Material', cnt('mat')], ['Fehlt', fz.length], ['Verspätet', cnt('vsp')]].map(([l, n]) => h('div', { class: 'nb-stat' + (n ? ' has' : '') }, h('b', String(n)), h('span', l))));
      const fzInfo = fz.length ? h('p', { class: 'hint' }, 'Davon entschuldigt ' + fz.filter((e) => e.st === 'e').length + ', unentschuldigt ' + fz.filter((e) => e.st === 'u').length + ', offen ' + fz.filter((e) => !e.st || e.st === 'offen').length + '.') : null;
      const avsv = (C.avsv[sid] = C.avsv[sid] || { av: 'C', sv: 'C' });
      const letters = (k) => h('div', { class: 'nb-letters' }, ['A', 'B', 'C', 'D', 'E'].map((L) => h('button', { type: 'button', class: L === avsv[k] ? 'on' : '', 'aria-pressed': String(L === avsv[k]), onclick: () => { avsv[k] = L; Vault.save(); draw(); } }, L)));
      const del = (e) => { Vault.data.entries = Vault.data.entries.filter((x) => x !== e); Vault.save(); draw(); };
      const timeline = inPer.filter((e) => ['ha', 'mat', 'fz', 'vsp'].includes(e.typ)).sort((a, b) => (a.d < b.d ? 1 : -1));
      const tl = timeline.length ? h('div', { class: 'nb-tl' }, timeline.map((e) => h('div', { class: 'nb-tli t-' + e.typ }, h('span', { class: 'nb-tld' }, fmtD(e.d)), h('b', NB_TYP[e.typ]), h('span', [e.fach, e.text].filter(Boolean).join(' · ')),
        e.typ === 'fz' ? seg([['offen', 'offen'], ['e', 'entsch.'], ['u', 'unentsch.']], e.st || 'offen', (v) => { e.st = v; Vault.save(); }) : null,
        e.src === 'kdb' ? h('span', { class: 'tag', title: 'Aus der Klassenmappe' }, 'KM') : null, ibtn('x', 'Eintrag löschen', () => del(e))))) : h('p', { class: 'hint' }, 'Keine Einträge im ' + P.label + '.');
      const notes = E.filter((e) => ['notiz', 'vorfall', 'lob'].includes(e.typ)).sort((a, b) => (a.d < b.d ? 1 : -1));
      const addNote = async () => {
        let typ = 'notiz'; const ta = h('textarea', { class: 'inp', id: 'nbNote', rows: 4, 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'nbNoteD', value: isoToday() });
        const ok = await Dialog.open({ title: 'Eintrag für ' + s.name, body: [seg([['notiz', 'Notiz'], ['vorfall', 'Vorfall'], ['lob', 'Lob']], typ, (v) => { typ = v; }), ta, h('label', { class: 'field' }, h('span', 'Datum'), d)], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Speichern', value: true, primary: true }] });
        if (!ok || !ta.value.trim()) return; Vault.data.entries.push({ id: uid(), cid: c.id, sid, typ, d: d.value || isoToday(), fach: '', text: ta.value.trim() }); Vault.save(); draw();
      };
      const rem = Vault.data.rem.filter((r) => r.cid === c.id && r.sid === sid).sort((a, b) => a.done - b.done || (a.d < b.d ? -1 : 1));
      const remEl = h('div', { class: 'nb-rem' }, rem.length ? rem.map((r) => { const cb = h('input', { type: 'checkbox', id: 'rem' + r.id }); cb.checked = !!r.done; cb.onchange = () => { r.done = cb.checked ? Date.now() : 0; Vault.save(); draw(); bus.emit('org'); }; return h('div', { class: 'hw' + (r.done ? ' done' : '') }, cb, h('label', { for: 'rem' + r.id }, r.t, r.d ? h('small', ' am ' + fmtD(r.d)) : null), ibtn('x', 'Entfernen', () => { Vault.data.rem = Vault.data.rem.filter((x) => x !== r); Vault.save(); draw(); bus.emit('org'); })); }) : [h('p', { class: 'hint' }, 'Keine Erinnerungen.')]);
      return h('div', { class: 'nb-schueler' }, list, h('div', { class: 'nb-detail' },
        h('div', { class: 'row between wrap' }, h('h2', { class: 'nb-name' }, s.name), h('span', { class: 'hint' }, P.label)),
        h('section', { class: 'card' }, h('h3', 'Noten'), notenT),
        h('section', { class: 'card' }, h('h3', 'Hausaufgaben, Material und Fehlzeiten'), stat, fzInfo, tl),
        h('div', { class: 'two' },
          h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h3', 'Notizen und Vorfälle'), h('button', { type: 'button', class: 'btn small', onclick: addNote }, icon('plus', 18), 'Eintrag')),
            notes.length ? h('div', { class: 'nb-notes' }, notes.map((e) => h('div', { class: 'nb-note t-' + e.typ }, h('div', { class: 'row between' }, h('b', NB_TYP[e.typ] + ' · ' + fmtD(e.d) + e.d.slice(2, 4)), ibtn('x', 'Löschen', () => del(e))), h('p', e.text)))) : h('p', { class: 'hint' }, 'Noch keine Einträge.')),
          h('div', { class: 'col' },
            h('section', { class: 'card' }, h('h3', 'Arbeits- und Sozialverhalten'), h('div', { class: 'row wrap' }, h('span', { class: 'nb-avlab' }, 'AV'), letters('av')), h('div', { class: 'row wrap' }, h('span', { class: 'nb-avlab' }, 'SV'), letters('sv'))),
            h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h3', 'Erinnerungen'), h('button', { type: 'button', class: 'btn small', onclick: () => remDialog(c.id, sid).then(draw) }, icon('plus', 18), 'Erinnerung')), remEl)))));
    };
    /* ----- Klassenmappe einlesen ----- */
    const viewImport = () => {
      const info = Object.entries(Vault.data.classes).filter(([, C]) => C.kdb).map(([cid, C]) => h('p', h('b', className(cid) || 'Klasse'), ' · eingelesen am ' + fmtDate(C.kdb.at) + ' aus „' + C.kdb.fname + '“'));
      return h('div', { class: 'two' },
        h('section', { class: 'card' }, h('h2', 'Klassenmappe einlesen'),
          h('p', 'In der Klassenmappe die Klasse als Datei (.kdb) exportieren, ohne Verschlüsselung, und hier auswählen. Übernommen werden Fächer mit Gewichtung, alle Noten, Hausaufgaben, Material, Fehlzeiten, Notizen und Erinnerungen.'),
          h('p', 'Die Klassenmappe läuft parallel weiter: Ein neuer Import ersetzt nur das, was beim letzten Mal aus der Klassenmappe kam. Was du hier selbst eingetragen hast, bleibt.'),
          h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', onclick: kdbPick }, icon('upload', 20), 'KDB-Datei wählen'))),
        h('section', { class: 'card' }, h('h2', 'Bisher eingelesen'), info.length ? info : h('p', { class: 'hint' }, 'Noch keine Klasse eingelesen.'),
          h('p', { class: 'hint' }, 'Die Datei wird nur auf diesem Gerät gelesen, und die Daten bleiben auf diesem Gerät.')));
    };
    const kdbPick = async () => {
      const f = await pickFiles('.kdb,.xml,application/xml,text/xml,*/*', false); if (!f.length) return;
      let P; try { P = kdbParse(decodeBuf(await readAsBuffer(f[0]))); } catch (e) { P = null; }
      if (!P || !P.studs.length) return Dialog.alert('Diese Datei kann ich nicht lesen. Bitte in der Klassenmappe die Klasse als .kdb-Datei exportieren und die Verschlüsselung beim Export ausschalten.', 'Datei nicht lesbar');
      kdbDialog(P, f[0].name).then(draw);
    };
    root.append(h('div', { class: 'nb' }, body));
    ['vault', 'class', 'classes', 'data'].forEach((ev) => bus.on(ev, () => { if (root.isConnected && !root.contains(document.activeElement)) draw(); else if (ev === 'vault') draw(); }));
    this.draw = draw; draw();
  },
  onShow() { if (this.draw) this.draw(); },
});

/* Erinnerung zu einem Schüler anlegen (auch aus den Aufgaben heraus) */
async function remDialog(cid, sid, edit) {
  if (!Vault.open()) { toast(Vault.isEnc() ? 'Bitte zuerst das Notenbuch entsperren.' : 'Das Notenbuch wird noch geladen.'); return; }
  let c = S.classes.find((x) => x.id === cid) || curClass();
  const kl = h('select', { class: 'inp', id: 'remKl' }, S.classes.map((x) => h('option', { value: x.id }, x.name))); if (c) kl.value = c.id;
  /* Für die ganze Klasse ist vorausgewählt, einzelne Schüler darunter */
  const who = h('select', { class: 'inp', id: 'remWho' }), fill = () => { const cc = S.classes.find((x) => x.id === kl.value); who.replaceChildren(h('option', { value: '' }, 'Ganze Klasse'), ...(cc ? cc.students.map((s) => h('option', { value: s.id }, s.name)) : [])); who.value = sid || ''; };
  kl.onchange = () => { sid = null; fill(); }; fill();
  const t = h('input', { class: 'inp', id: 'remText', placeholder: 'z. B. Eltern wegen Hausaufgaben anrufen', 'data-focus': '', value: edit ? edit.t || '' : '' }), d = h('input', { class: 'inp', type: 'date', id: 'remDate', value: edit ? edit.d || '' : isoToday() }), tm = h('input', { class: 'inp', type: 'time', id: 'remTime', value: edit ? edit.time || '' : '' });
  let cal = Store.get('rem.cal', false); const calT = toggle('Zusätzlich im Kalender des iPads erinnern', cal, (v) => { cal = v; Store.set('rem.cal', v); }, 'remCal');
  const r = await Dialog.open({ title: edit ? 'Erinnerung' : 'Neue Erinnerung', body: [h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Klasse'), kl), h('label', { class: 'field' }, h('span', 'Für'), who)), h('label', { class: 'field' }, h('span', 'Woran?'), t), h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Wann?'), d), h('label', { class: 'field' }, h('span', 'Uhrzeit (wenn gewünscht)'), tm)), edit ? null : calT],
    buttons: [edit ? { label: 'Löschen', value: 'del', danger: true } : null, edit && !edit.done ? { label: 'Erledigt', value: 'done' } : null, { label: 'Abbrechen', value: false }, { label: edit ? 'Sichern' : 'Speichern', value: 'ok', primary: true }].filter(Boolean) });
  if (edit && r === 'del') { const A = Vault.data.rem, i = A.indexOf(edit); if (i >= 0) A.splice(i, 1); const T = typeof trRem === 'function' ? trRem(edit) : null; Vault.save(); bus.emit('org'); toastUndo('Erinnerung gelöscht', () => { if (T) trTake(T); A.splice(Math.min(i, A.length), 0, edit); Vault.save(); bus.emit('org'); Mappe.drawMain(); }); return; }
  if (edit && r === 'done') { edit.done = Date.now(); Vault.save(); bus.emit('org'); toast('Erledigt: ' + edit.t); return; }
  if (r !== 'ok' || !t.value.trim()) return;
  if (edit) { Object.assign(edit, { cid: kl.value, sid: who.value || '', d: d.value || '', time: tm.value || '', t: t.value.trim() }); Vault.save(); bus.emit('org'); return; }
  const rr = { id: uid(), cid: kl.value, sid: who.value || '', d: d.value || '', time: tm.value || '', t: t.value.trim(), done: 0 }; Vault.data.rem.push(rr); Vault.save(); bus.emit('org');
  if (cal && rr.d) remToCal(rr);
}

/* ----- KDB-Datei der Klassenmappe (XML) ----- */
function decodeBuf(buf) { const b = new Uint8Array(buf); if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); } }
function kdbParse(text) {
  const i = String(text || '').indexOf('<'); if (i < 0) return null; let doc;
  try { doc = new DOMParser().parseFromString(text.slice(i), 'application/xml'); } catch (e) { return null; }
  if (!doc || doc.getElementsByTagName('parsererror').length) return null; const R = doc.documentElement; if (!R || R.nodeName !== 'Datensatz') return null;
  const kid = (e, n) => { if (!e) return null; for (const c of e.children) if (c.nodeName === n) return c; return null; };
  const kids = (e, n) => (e ? Array.from(e.children).filter((c) => c.nodeName === n) : []);
  const tx = (e, n) => { const c = n ? kid(e, n) : e; return c ? (c.textContent || '').trim() : ''; };
  const fach = {}, faecher = [];
  kids(kid(R, 'facher'), 'Fach').forEach((f) => {
    const name = tx(f, 'Bezeichnung'); fach[tx(f, 'UDID')] = name;
    faecher.push({ name, kats: kids(kid(f, 'FachKategorien'), 'FachKategorie').map((k) => ({ name: tx(k, 'Name'), w: parseFloat(tx(k, 'GewichtungProzent')) || 0,
      bew: kids(kid(k, 'Bewertungen'), 'Bewertung').map((b) => { const nt = {}; kids(kid(b, 'NotenMitUDID'), 'Item').forEach((it) => { nt[tx(kid(it, 'Key'), 'string')] = parseFloat(tx(kid(it, 'Value'), 'double')); }); return { d: tx(b, 'Datum').slice(0, 10), g: parseFloat(tx(b, 'Gewichtung')) || 1, t: tx(b, 'Bezeichnung'), noten: nt }; }) })) });
  });
  const studs = kids(kid(R, 'schuler'), 'Schuler').map((s) => {
    const o = { vor: tx(s, 'Vorname'), nach: tx(s, 'Nachname'), udid: tx(s, 'UDID'), fz: [], ha: [], mat: [], notes: [], erinn: [] };
    [['FZ', 'fz'], ['HA', 'ha'], ['MAT', 'mat']].forEach(([K, k]) => { kids(kid(s, 'Eintragungen' + K), 'Item').forEach((it) => { const d = tx(kid(it, 'Key'), 'dateTime').slice(0, 10); Array.from(it.getElementsByTagName('Eintrag' + K)).forEach((e) => { o[k].push({ d, f: fach[tx(e, 'FachUDID')] || '', bem: tx(e, 'Bemerkung') }); }); }); });
    kids(kid(s, 'Medien'), 'Medium').forEach((m) => o.notes.push({ d: tx(m, 'Datum').slice(0, 10), t: tx(m, 'Titel'), x: tx(m, 'Text') }));
    kids(kid(s, 'Erinnerungen'), 'Erinnerung').forEach((m) => o.erinn.push({ d: tx(m, 'Datum').slice(0, 10), t: tx(m, 'Titel') }));
    return o;
  });
  return { klasse: tx(kid(R, 'klasse'), 'Jahrgang'), stand: tx(R, 'FreiesTextfeld'), faecher, studs };
}
const kdbKat = (name) => { const n = fold(name); return /schr/.test(n) ? 's' : /mund|mundl/.test(n) ? 'm' : /fachsp|weitere|sonst|prakt/.test(n) ? 'f' : null; };
function kdbMatchStudents(P, c, prevMap) {
  const pool = c ? c.students.map((s) => { const t = fold(natName(s.name)).replace(/[.,]/g, ' ').split(/\s+/).filter(Boolean); return { id: s.id, first: t[0] || '', inis: t.slice(1).map((w) => w.charAt(0)) }; }) : [];
  const used = {}, rows = [];
  P.studs.forEach((k) => {
    let sid = prevMap && prevMap[k.udid] && pool.find((p) => p.id === prevMap[k.udid]) ? prevMap[k.udid] : null;
    if (!sid) {
      const f = fold(k.vor).split(/[\s-]+/)[0] || '', ini = (fold(k.nach).replace(/^(von|van|de|der|zu)\s+/, '').charAt(0)) || '';
      let cand = pool.filter((p) => !used[p.id] && p.first === f && (!p.inis.length || !ini || p.inis.includes(ini)));
      if (cand.length > 1) { const nar = cand.filter((p) => p.inis[0] === ini); if (nar.length === 1) cand = nar; }
      if (cand.length === 1) sid = cand[0].id;
    }
    if (sid) used[sid] = true;
    rows.push({ k, sid });
  });
  return rows;
}
async function kdbDialog(P, fname) {
  const klName = String(P.klasse || '').replace(/^\s*klasse\s*/i, '').trim();
  const kl = h('select', { class: 'inp', id: 'kdbKl' }, S.classes.map((x) => h('option', { value: x.id }, x.name)), h('option', { value: '' }, klName ? 'Neue Klasse „' + klName + '“' : 'Neue Klasse'));
  const hit = S.classes.find((x) => fold(x.name) === fold(klName)); kl.value = hit ? hit.id : (curClass() && !klName ? curClass().id : '');
  const P0 = nbPeriod('sj'), ab = h('input', { class: 'inp', type: 'date', id: 'kdbAb', value: P0.a });
  const prev = h('div', { class: 'csv-prev' });
  const firstDup = {}; P.studs.forEach((k) => { const f = fold(k.vor); firstDup[f] = (firstDup[f] || 0) + 1; });
  const disp = (k) => (firstDup[fold(k.vor)] > 1 && k.nach ? k.vor + ' ' + k.nach.charAt(0).toUpperCase() + '.' : k.vor || k.nach);
  let rows = [];
  const upd = () => {
    const c = S.classes.find((x) => x.id === kl.value), C = c && Vault.data.classes[c.id];
    rows = kdbMatchStudents(P, c, C && C.kdb ? C.kdb.map : null);
    const nb = P.faecher.reduce((a, F) => a + F.kats.reduce((x, K) => x + K.bew.filter((b) => b.d >= ab.value).length, 0), 0);
    const cnt = (k) => P.studs.reduce((a, s) => a + s[k].filter((x) => x.d >= ab.value).length, 0);
    const neu = rows.filter((r) => !r.sid);
    prev.replaceChildren(h('b', P.studs.length + ' Schüler, ' + P.faecher.length + ' Fächer, ' + nb + ' Notenspalten'),
      h('p', cnt('ha') + ' Hausaufgaben · ' + cnt('mat') + ' Material · ' + cnt('fz') + ' Fehlzeiten · ' + cnt('notes') + ' Notizen · ' + cnt('erinn') + ' Erinnerungen'),
      h('p', c ? (rows.length - neu.length) + ' von ' + rows.length + ' Schülern sind in der Klassenliste ' + c.name + ' zugeordnet.' + (neu.length ? ' Neu angelegt werden: ' + neu.map((r) => disp(r.k)).join(', ') + '.' : '') : 'Die Klasse wird mit ' + rows.length + ' Schülern neu angelegt.'),
      ...(C && C.kdb ? [h('p', { class: 'hint' }, 'Die Daten aus dem Import vom ' + fmtDate(C.kdb.at) + ' werden ersetzt. Eigene Einträge bleiben.')] : []));
  };
  kl.onchange = upd; ab.onchange = upd; upd();
  const ok = await Dialog.open({ title: 'Klassenmappe einlesen: „' + fname + '“', wide: true, body: [h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'In welche Klasse?'), kl), h('label', { class: 'field' }, h('span', 'Einträge ab'), ab)), prev,
    h('p', { class: 'hint' }, 'Namen werden über den Vornamen und den Anfangsbuchstaben des Nachnamens zugeordnet. In der Klassenliste erscheinen nur Vornamen, bei gleichen Vornamen mit Anfangsbuchstaben.')],
    buttons: [{ label: 'Abbrechen', value: false }, { label: 'Einlesen', value: true, primary: true }] });
  if (!ok) return;
  let c = S.classes.find((x) => x.id === kl.value);
  if (!c) c = ensureClass(klName || 'Neue Klasse ' + (S.classes.length + 1));
  rows = kdbMatchStudents(P, c, Vault.data.classes[c.id] && Vault.data.classes[c.id].kdb ? Vault.data.classes[c.id].kdb.map : null);
  const map = {};
  rows.forEach((r) => { if (!r.sid) { const s = { id: uid(), name: disp(r.k) }; c.students.push(s); r.sid = s.id; } map[r.k.udid] = r.sid; });
  save('classes'); bus.emit('classes');
  const C = Vault.cls(c.id), A = ab.value || '0000';
  C.bew = C.bew.filter((b) => b.src !== 'kdb');
  Vault.data.entries = Vault.data.entries.filter((e) => !(e.cid === c.id && e.src === 'kdb'));
  Vault.data.rem = Vault.data.rem.filter((e) => !(e.cid === c.id && e.src === 'kdb'));
  let nN = 0;
  P.faecher.forEach((PF) => {
    let F = C.faecher.find((x) => fold(x.name) === fold(PF.name));
    if (!F) { F = { id: uid(), name: PF.name, w: Object.assign({}, NB_PRESET[nbPreset(PF.name)]) }; C.faecher.push(F); }
    const keyed = PF.kats.map((K) => ({ K, k: kdbKat(K.name) }));
    if (keyed.length && keyed.every((x) => x.k) && keyed.reduce((a, x) => a + x.K.w, 0) > 0) { const w = { s: 0, m: 0, f: 0 }; keyed.forEach((x) => { w[x.k] += Math.round(x.K.w); }); F.w = w; if (Array.isArray(F.kats)) F.kats.forEach((k) => { if (k.id in w) k.w = w[k.id]; }); }
    nbKats(F, C);
    keyed.forEach(({ K, k }) => K.bew.forEach((b) => {
      if (!b.d || b.d < A) return; const n = {};
      Object.entries(b.noten).forEach(([udid, v]) => { const sid = map[udid], g = gradeFromNum(v); if (sid && g) { n[sid] = g; nN++; } });
      C.bew.push({ id: uid(), fid: F.id, kat: k || 'm', d: b.d, t: b.t || K.name, g: b.g || 1, n, src: 'kdb' });
    }));
  });
  P.studs.forEach((k) => {
    const sid = map[k.udid];
    [['ha', 'ha'], ['mat', 'mat'], ['fz', 'fz']].forEach(([from, typ]) => k[from].forEach((x) => { if (x.d >= A) Vault.data.entries.push({ id: uid(), cid: c.id, sid, typ, d: x.d, fach: x.f, text: x.bem, st: typ === 'fz' ? 'offen' : undefined, src: 'kdb' }); }));
    k.notes.forEach((x) => { if (x.d >= A) { const vorf = !/positiv|lob/i.test(x.t) && /vorfall|trainingsraum|verstoß|verstoss|konflikt|streit|beleidig|mobb/i.test(x.t + ' ' + x.x); Vault.data.entries.push({ id: uid(), cid: c.id, sid, typ: vorf ? 'vorfall' : /lob|positiv/i.test(x.t) ? 'lob' : 'notiz', d: x.d, fach: '', text: [x.t, x.x].filter(Boolean).join(': '), src: 'kdb' }); } });
    k.erinn.forEach((x) => Vault.data.rem.push({ id: uid(), cid: c.id, sid, d: x.d, t: x.t, done: 0, src: 'kdb' }));
  });
  C.kdb = { map, at: Date.now(), fname };
  Vault.save(); setClass(c.id); bus.emit('org');
  toast(c.name + ': ' + nN + ' Noten und ' + Vault.data.entries.filter((e) => e.cid === c.id && e.src === 'kdb').length + ' Einträge eingelesen.');
}

/* ---------- Aufgaben: To-dos, Termine & Fristen, Abgaben, Erinnerungen zu Schülern ---------- */
let ORG = Object.assign({ todos: [], termine: [], abgaben: [] }, Store.get('org', {}));
function orgSave() { Store.set('org', ORG); bus.emit('org'); try { Undo.record(); } catch (e) { /* Rückgängig noch nicht bereit */ } }
bus.on('data', () => { ORG = Object.assign({ todos: [], termine: [], abgaben: [] }, Store.get('org', {})); bus.emit('org'); });
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const dayDiff = (iso) => Math.round((new Date(iso + 'T12:00:00') - new Date(isoToday() + 'T12:00:00')) / 864e5);
const relDay = (iso) => { const n = dayDiff(iso); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : n < 0 ? 'seit ' + -n + ' Tagen' : 'in ' + n + ' Tagen'; };
const WTAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const fmtLong = (iso) => { const d = new Date(iso + 'T12:00:00'); return WTAG[d.getDay()] + ', ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; };
const REM_OPTS = [[-1, 'keine'], [0, 'am Tag'], [1, '1 Tag vorher'], [3, '3 Tage vorher'], [7, '1 Woche vorher']];

/* Was steht an? Für die Karte unter »Heute« */
function orgUpcoming() {
  const T = isoToday(), out = [];
  ORG.termine.forEach((x) => { if (!x.d || x.d < T) return; const n = dayDiff(x.d), win = Math.max(7, x.rem > 0 ? x.rem : 0); if (n <= win) out.push({ d: x.d, kind: x.typ === 'frist' ? 'Frist' : 'Termin', t: x.t, sub: relDay(x.d) + (x.time ? ', ' + x.time + ' Uhr' : ''), hot: n <= Math.max(1, x.rem > 0 ? x.rem : 0) }); });
  ORG.todos.forEach((x) => { if (x.done || !x.due) return; const n = dayDiff(x.due); if (n <= 2) out.push({ d: x.due, kind: 'To-do', t: x.t, sub: n < 0 ? 'überfällig, ' + relDay(x.due) : 'fällig ' + relDay(x.due), hot: n <= 0 }); });
  ORG.abgaben.forEach((x) => { const c = S.classes.find((k) => k.id === x.cid); if (!c || !x.due) return; const miss = c.students.filter((s) => !x.got[s.id]).length; const n = dayDiff(x.due); if (miss && n <= 7) out.push({ d: x.due, kind: 'Abgabe', t: x.t + ' (' + c.name + ')', sub: miss + ' fehlen noch, ' + (n < 0 ? 'war fällig ' : 'fällig ') + relDay(x.due), hot: n <= 1 }); });
  let locked = 0;
  if (Vault.open()) Vault.data.rem.forEach((r) => { if (r.done || !r.d) return; const n = dayDiff(r.d); if (n <= 1) { const c = S.classes.find((k) => k.id === r.cid), s = c && c.students.find((x) => x.id === r.sid); out.push({ d: r.d, kind: 'Schüler', t: (s ? s.name + ': ' : '') + r.t, sub: (c ? c.name + ', ' : '') + relDay(r.d), hot: n <= 0 }); } });
  else if (Vault.isEnc()) locked = 1;
  out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  return { items: out, locked };
}

/* Im Kalender steht nur der Hinweis mit den Initialen, nicht der volle Name */
function remToCal(r) { const c = S.classes.find((k) => k.id === r.cid), s = c && c.students.find((x) => x.id === r.sid); saveBlob(icsFor([{ id: r.id, t: r.t + (s ? ' (' + initials(s.name) + (c ? ', ' + c.name : '') + ')' : ''), d: r.d, time: r.time || '', rem: 0 }]), 'Erinnerung.ics'); }
/* Kalenderdatei (.ics): öffnet sich auf dem iPad in der Kalender-App, die dann selbst erinnert */
function icsFor(list) {
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (m) => '\\' + m);
  const d8 = (iso) => iso.replace(/-/g, ''), now = new Date(), stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Unterrichtsmanager//DE', 'CALSCALE:GREGORIAN'];
  list.forEach((x) => {
    L.push('BEGIN:VEVENT', 'UID:' + x.id + '@unterrichtsmanager', 'DTSTAMP:' + stamp, 'SUMMARY:' + esc((x.typ === 'frist' ? 'Frist: ' : '') + x.t));
    if (x.time) { const [hh, mm] = x.time.split(':').map(Number), end = hh * 60 + mm + 60; L.push('DTSTART:' + d8(x.d) + 'T' + pad2(hh) + pad2(mm) + '00', 'DTEND:' + d8(x.d) + 'T' + pad2(Math.min(23, Math.floor(end / 60))) + pad2(end >= 1440 ? 59 : end % 60) + '00'); }
    else L.push('DTSTART;VALUE=DATE:' + d8(x.d), 'DTEND;VALUE=DATE:' + d8(addDays(x.d, 1)));
    if (x.note) L.push('DESCRIPTION:' + esc(x.note));
    if (x.rem >= 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(x.t), x.time ? 'TRIGGER:' + (x.rem ? '-P' + x.rem + 'D' : '-PT30M') : 'TRIGGER:' + (x.rem ? '-P' + (x.rem - 1) + 'DT15H' : 'PT8H'), 'END:VALARM');
    L.push('END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return new Blob([L.join('\r\n') + '\r\n'], { type: 'text/calendar' });
}

/* Termin oder Frist anlegen/ändern (Werkzeug »Aufgaben und Termine« und Übersicht) */
async function terminDialog(x) {
  const isNew = !x; x = x || { id: uid(), t: '', typ: 'termin', d: isoToday(), time: '', rem: 1, note: '' };
  let typ = x.typ;
  const t = h('input', { class: 'inp', id: 'tmT', value: x.t, placeholder: 'z. B. Zeugniskonferenz', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'tmD', value: x.d }), tm = h('input', { class: 'inp', type: 'time', id: 'tmTime', value: x.time || '' }), note = h('textarea', { class: 'inp', id: 'tmNote', rows: 2, placeholder: 'Notiz' }); note.value = x.note || '';
  const remSel = h('select', { class: 'inp', id: 'tmRem' }, REM_OPTS.map(([v, l]) => h('option', { value: v }, l))); remSel.value = String(x.rem);
  const r = await Dialog.open({ title: isNew ? 'Neuer Termin' : 'Termin bearbeiten', body: [seg([['termin', 'Termin'], ['frist', 'Frist']], typ, (v) => { typ = v; }), h('label', { class: 'field' }, h('span', 'Was?'), t), h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Datum'), d), h('label', { class: 'field' }, h('span', 'Uhrzeit'), tm)), h('label', { class: 'field' }, h('span', 'Erinnerung'), remSel), note],
    buttons: [isNew ? null : { label: 'Löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Sichern', value: 'ok', primary: true }].filter(Boolean) });
  if (r === 'del') { const i = ORG.termine.indexOf(x); ORG.termine = ORG.termine.filter((y) => y !== x); orgSave(); toastUndo('Termin gelöscht.', () => { ORG.termine.splice(Math.max(0, i), 0, x); orgSave(); }); return 'del'; }
  if (r !== 'ok') return null;
  if (!t.value.trim() || !d.value) { toast('Bitte einen Titel und ein Datum angeben.'); return null; }
  Object.assign(x, { t: t.value.trim(), typ, d: d.value, time: tm.value || '', rem: +remSel.value, note: note.value.trim() }); if (isNew) ORG.termine.push(x);
  orgSave(); return 'ok';
}
/* To-do anlegen/ändern: Text, Datum, Klasse, Notiz */
async function todoDialog(x, cid) {
  const isNew = !x; x = x || { id: uid(), t: '', due: '', cid: cid == null ? S.currentClass || '' : cid, done: 0, at: Date.now(), note: '' };
  const t = h('input', { class: 'inp', id: 'tdT', value: x.t, placeholder: 'z. B. Kopien für Mittwoch', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'tdD', value: x.due || '' });
  const k = h('select', { class: 'inp', id: 'tdK' }, h('option', { value: '' }, 'Keine Klasse'), S.classes.filter((c) => !c.archived || c.id === x.cid).map((c) => h('option', { value: c.id }, c.name))); k.value = x.cid || '';
  const note = h('textarea', { class: 'inp', id: 'tdNote', rows: 2, placeholder: 'Notiz' }); note.value = x.note || '';
  const r = await Dialog.open({ title: isNew ? 'Neues To-do' : 'To-do bearbeiten', body: [h('label', { class: 'field' }, h('span', 'Was?'), t), h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Fällig am'), d), h('label', { class: 'field' }, h('span', 'Klasse'), k)), note],
    buttons: [isNew ? null : { label: x.done ? 'Wieder offen' : 'Erledigt', value: 'done' }, isNew ? null : { label: 'Löschen', value: 'del', danger: true }, { label: 'Abbrechen', value: null }, { label: 'Sichern', value: 'ok', primary: true }].filter(Boolean) });
  if (r === 'del') { const i = ORG.todos.indexOf(x); ORG.todos = ORG.todos.filter((y) => y !== x); orgSave(); toastUndo('To-do gelöscht.', () => { ORG.todos.splice(Math.max(0, i), 0, x); orgSave(); }); return 'del'; }
  if (r === 'done') { x.done = x.done ? 0 : Date.now(); orgSave(); return 'ok'; }
  if (r !== 'ok') return null;
  if (!t.value.trim()) { toast('Bitte eintragen, was zu tun ist.'); return null; }
  Object.assign(x, { t: t.value.trim(), due: d.value || '', cid: k.value, note: note.value.trim() }); if (isNew) ORG.todos.push(x);
  orgSave(); return 'ok';
}

registerTool({
  id: 'aufgaben', name: 'Aufgaben und Termine', short: 'Aufgaben', icon: 'todo', group: 'orga',
  create(root) {
    let tab = ['todos', 'termine'].includes(Store.get('org.tab', 'todos')) ? Store.get('org.tab', 'todos') : 'todos', showDone = false;
    const body = h('div', { class: 'org-body' });
    const tabs = seg([['todos', 'To-dos'], ['termine', 'Termine und Fristen']], tab, (v) => { tab = v; Store.set('org.tab', v); showDone = false; draw(); });
    const views = {
      todos() {
        const t = h('input', { class: 'inp big', id: 'todoText', placeholder: 'Neues To-do, z. B. Kopien für Mittwoch', autocomplete: 'off' }), due = h('input', { class: 'inp', type: 'date', id: 'todoDue', 'aria-label': 'Fällig am' });
        const add = () => { if (!t.value.trim()) return; ORG.todos.push({ id: uid(), t: t.value.trim(), due: due.value || '', cid: S.currentClass || '', done: 0, at: Date.now() }); orgSave(); draw(); setTimeout(() => { const x = $('#todoText'); if (x) x.focus(); }, 30); };
        [t, due].forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }));
        const open = ORG.todos.filter((x) => !x.done).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : a.at - b.at), done = ORG.todos.filter((x) => x.done).sort((a, b) => b.done - a.done);
        const row = (x) => { const cb = h('input', { type: 'checkbox', id: 'td' + x.id }); cb.checked = !!x.done; cb.onchange = () => { x.done = cb.checked ? Date.now() : 0; orgSave(); draw(); };
          const n = x.due ? dayDiff(x.due) : null;
          return h('div', { class: 'org-row' + (x.done ? ' done' : '') + (n != null && n < 0 && !x.done ? ' late' : '') }, cb, h('button', { type: 'button', class: 'org-tdmain', onclick: () => todoDialog(x).then((r) => { if (r) draw(); }) }, h('span', { class: 'org-tdt' }, x.t, x.cid && className(x.cid) ? h('span', { class: 'tag' }, className(x.cid)) : null, x.note ? h('small', { class: 'org-tdn' }, x.note) : null), x.due ? h('small', fmtLong(x.due) + (x.done ? '' : ' · ' + relDay(x.due))) : null, h('span', { class: 'org-chev' }, icon('right', 15)))); };
        return h('section', { class: 'card' }, h('div', { class: 'row org-add' }, t, due, h('button', { type: 'button', class: 'btn primary', onclick: add }, icon('plus', 20), 'Hinzufügen')),
          open.length ? h('div', { class: 'org-list' }, open.map(row)) : h('p', { class: 'hint' }, 'Alles erledigt.'),
          done.length ? h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => { showDone = !showDone; draw(); } }, (showDone ? 'Erledigte ausblenden' : 'Erledigte zeigen') + ' (' + done.length + ')'), showDone ? h('button', { type: 'button', class: 'btn small danger', onclick: () => { ORG.todos = ORG.todos.filter((x) => !x.done); orgSave(); draw(); } }, 'Erledigte löschen') : null) : null,
          showDone ? h('div', { class: 'org-list' }, done.map(row)) : null);
      },
      termine() {
        const edit = (x) => terminDialog(x).then((r) => { if (r) draw(); });
        const T = isoToday(), fut = ORG.termine.filter((x) => x.d >= T).sort((a, b) => (a.d + (a.time || '')).localeCompare(b.d + (b.time || ''))), past = ORG.termine.filter((x) => x.d < T).sort((a, b) => (a.d < b.d ? 1 : -1));
        const groups = {}; fut.forEach((x) => { const k = x.d.slice(0, 7); (groups[k] = groups[k] || []).push(x); });
        const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
        const item = (x) => h('div', { class: 'org-ev t-' + x.typ + (x.d < T ? ' past' : '') }, h('button', { type: 'button', class: 'org-evmain', onclick: () => edit(x) }, h('span', { class: 'org-evd' }, fmtLong(x.d)), h('b', x.t), h('small', [x.typ === 'frist' ? 'Frist' : 'Termin', x.time && x.time + ' Uhr', x.d >= T && relDay(x.d), x.rem >= 0 && 'Erinnerung ' + REM_OPTS.find((o) => o[0] === x.rem)[1]].filter(Boolean).join(' · '))),
          x.d >= T ? ibtn('cal', 'In den Kalender übernehmen', () => saveBlob(icsFor([x]), safeName(x.t) + '.ics')) : null);
        return h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('button', { type: 'button', class: 'btn primary', onclick: () => edit(null) }, icon('plus', 20), 'Termin oder Frist'),
          fut.length ? h('button', { type: 'button', class: 'btn small', onclick: () => saveBlob(icsFor(fut), 'Termine.ics') }, icon('cal', 18), 'Alle in den Kalender') : null),
          fut.length ? Object.keys(groups).map((k) => h('div', { class: 'org-month' }, h('h3', MON[+k.slice(5) - 1] + ' ' + k.slice(0, 4)), groups[k].map(item))) : h('p', { class: 'hint' }, 'Keine anstehenden Termine.'),
          past.length ? h('details', { class: 'org-past' }, h('summary', 'Vergangene Termine (' + past.length + ')'), past.slice(0, 40).map(item)) : null);
      },
      abgaben() {
        const c = curClass();
        if (!c) return h('section', { class: 'card' }, emptyState('todo', 'Keine Klasse gewählt', 'Abgaben gehören zu einer Klasse. Oben eine Klasse wählen.'));
        if (!c.students.length) return h('section', { class: 'card' }, emptyState('klassen', 'Die Klasse ' + c.name + ' hat noch keine Namen', 'Erst Namen in den Klassenlisten eintragen.'));
        const add = async () => {
          const t = h('input', { class: 'inp', id: 'abT', placeholder: 'z. B. Einverständniserklärung Ausflug', 'data-focus': '' }), d = h('input', { class: 'inp', type: 'date', id: 'abD' }), b = h('input', { class: 'inp', id: 'abB', placeholder: 'z. B. 12,50 €' });
          const ok = await Dialog.open({ title: 'Neue Abgabe für ' + c.name, body: [h('label', { class: 'field' }, h('span', 'Was soll abgegeben werden?'), t), h('div', { class: 'row wrap' }, h('label', { class: 'field' }, h('span', 'Bis wann? (freiwillig)'), d), h('label', { class: 'field' }, h('span', 'Betrag (freiwillig)'), b))], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Anlegen', value: true, primary: true }] });
          if (!ok || !t.value.trim()) return; ORG.abgaben.unshift({ id: uid(), cid: c.id, t: t.value.trim(), due: d.value || '', betrag: b.value.trim(), got: {}, at: Date.now() }); orgSave(); draw();
        };
        const list = ORG.abgaben.filter((x) => x.cid === c.id);
        return h('div', { class: 'org-abg' }, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', onclick: add }, icon('plus', 20), 'Neue Abgabe für ' + c.name)),
          list.length ? list.map((x) => {
            const n = c.students.filter((s) => x.got[s.id]).length, miss = c.students.filter((s) => !x.got[s.id]);
            return h('section', { class: 'card' + (miss.length ? '' : ' org-complete') }, h('div', { class: 'row between wrap' }, h('div', h('h3', x.t), h('small', { class: 'hint' }, [x.due && 'bis ' + fmtLong(x.due), x.betrag].filter(Boolean).join(' · '))), h('div', { class: 'row' }, h('b', { class: 'org-count' }, n + ' / ' + c.students.length), ibtn('trash', 'Abgabe löschen', async () => { if (await Dialog.confirm('Die Abgabe „' + x.t + '“ löschen?', 'Löschen', true)) { ORG.abgaben = ORG.abgaben.filter((y) => y !== x); orgSave(); draw(); } }))),
              h('div', { class: 'org-prog' }, h('i', { style: `width:${(n / c.students.length) * 100}%` })),
              h('div', { class: 'chips' }, c.students.map((s) => h('button', { type: 'button', class: 'chip' + (x.got[s.id] ? ' on' : ''), 'aria-pressed': String(!!x.got[s.id]), onclick: () => { if (x.got[s.id]) delete x.got[s.id]; else x.got[s.id] = Date.now(); orgSave(); draw(); } }, s.name))),
              miss.length ? h('p', { class: 'hint' }, 'Fehlt noch: ' + miss.map((s) => s.name).join(', ')) : h('p', { class: 'org-ok' }, 'Alle haben abgegeben.'));
          }) : h('section', { class: 'card' }, h('p', { class: 'hint' }, 'Noch keine Abgaben für ' + c.name + '. Antippen der Namen hakt ab, wer schon abgegeben hat.')));
      },
      rem() {
        if (!Vault.open()) return vaultGate('Die Erinnerungen zu Schülern');
        const all = Vault.data.rem.slice(), open = all.filter((r) => !r.done).sort((a, b) => (a.d || '9') < (b.d || '9') ? -1 : 1), done = all.filter((r) => r.done).sort((a, b) => b.done - a.done);
        const row = (r) => { const c = S.classes.find((k) => k.id === r.cid), s = c && c.students.find((x) => x.id === r.sid), cb = h('input', { type: 'checkbox', id: 'sr' + r.id }); cb.checked = !!r.done; cb.onchange = () => { r.done = cb.checked ? Date.now() : 0; Vault.save(); draw(); bus.emit('org'); };
          const n = r.d ? dayDiff(r.d) : null;
          return h('div', { class: 'org-row' + (r.done ? ' done' : '') + (n != null && n < 0 && !r.done ? ' late' : '') }, cb, h('label', { for: 'sr' + r.id }, h('b', s ? s.name : 'Schüler'), ' ' + r.t, c ? h('span', { class: 'tag' }, c.name) : null), r.d ? h('small', fmtLong(r.d) + (r.time ? ', ' + r.time + ' Uhr' : '') + (r.done ? '' : ' · ' + relDay(r.d))) : null, r.src === 'brief' && !r.done && c && s ? h('button', { type: 'button', class: 'btn small primary', onclick: () => Briefe.letter(c, s, r.typ, r.fach || '') }, 'Brief erstellen') : null, !r.done && r.d && r.d >= isoToday() ? ibtn('cal', 'Im Kalender erinnern', () => remToCal(r)) : null, ibtn('x', 'Löschen', () => { Vault.data.rem = Vault.data.rem.filter((x) => x !== r); Vault.save(); draw(); bus.emit('org'); })); };
        return h('section', { class: 'card' }, h('div', { class: 'row between' }, h('button', { type: 'button', class: 'btn primary', onclick: () => remDialog(S.currentClass, null).then(draw) }, icon('plus', 20), 'Erinnerung zu einem Schüler'), Vault.isEnc() ? h('button', { type: 'button', class: 'btn small', onclick: () => Vault.lock() }, icon('lock', 18), 'Sperren') : null),
          open.length ? h('div', { class: 'org-list' }, open.map(row)) : h('p', { class: 'hint' }, 'Keine offenen Erinnerungen.'),
          done.length ? h('details', { class: 'org-past' }, h('summary', 'Erledigt (' + done.length + ')'), done.map(row)) : null,
          h('p', { class: 'hint' }, 'Diese Erinnerungen stehen auch beim jeweiligen Schüler im Notenbuch.'));
      },
    };
    const draw = () => { body.replaceChildren(views[tab]()); };
    root.append(h('div', { class: 'page org' }, h('div', { class: 'row' }, tabs), body));
    ['org', 'vault', 'class', 'classes'].forEach((ev) => bus.on(ev, () => { if (root.isConnected && !root.contains(document.activeElement)) draw(); else if (ev === 'vault') draw(); }));
    this.draw = draw; draw();
  },
  onShow() { if (this.draw) this.draw(); },
});

