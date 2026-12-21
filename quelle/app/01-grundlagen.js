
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
