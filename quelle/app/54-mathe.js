/* ---------- Mathe: Anschauungsmaterial und schriftliches Rechnen ---------- */
/* Jedes Werkzeug steht in MATHE.list: { id, name, icon, make(box, bar) }. make baut den Inhalt in box und die Bedienelemente in bar
   und gibt fit() zurück; fit läuft bei jeder Größenänderung */
Object.assign(ICONS, {
  mathe: '<path d="M4 7.5h7M7.5 4v7M14 7.500h6M4.8 14.800l5 5M9.8 14.800l-5 5M14 17.300h6"/><path d="M17 14.300h.01M17 20.300h.01" stroke-width="2.4"/>',
  dienes: '<rect x="3" y="9" width="11" height="11" rx="1"/><path d="M6.7 9v11M10.3 9v11M3 12.700h11M3 16.300h11"/><rect x="17.5" y="9" width="3.5" height="11" rx="1"/><path d="M17.5 12.700H21M17.5 16.300H21"/><rect x="3" y="3" width="3.5" height="3.5" rx=".8"/>',
  hundert: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9.200h17M3.5 14.800h17M9.2 3.500v17M14.8 3.500v17"/>',
  zehner: '<rect x="2.5" y="7" width="19" height="10" rx="1.5"/><path d="M2.5 12h19M6.3 7v10M10.1 7v10M13.9 7v10M17.7 7v10"/><circle cx="4.4" cy="9.5" r=".9" fill="currentColor"/><circle cx="8.2" cy="9.5" r=".9" fill="currentColor"/><circle cx="12" cy="9.5" r=".9" fill="currentColor"/>',
  schrift: '<path d="M8 5h9M8 10h9M5 10h.01M4 14h15M8 19h9" /><path d="M3.5 8.500v3M2 10h3"/>',
  unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.500V8a4 4 0 0 1 7.6-1.700M12 14.500v2"/>',
  eyeoff: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/><path d="M4 20 20 4"/>',
});
const MT_DIG = '0123456789ABCDEF';
const mtStr = (n, b) => (n === 0 ? '0' : (() => { let s = ''; for (let x = n; x > 0; x = Math.floor(x / b)) s = MT_DIG[x % b] + s; return s; })());
const MT_SUB = '₀₁₂₃₄₅₆₇₈₉', mtSub = (b) => String(b).split('').map((d) => MT_SUB[+d]).join('');
/* Zahl im b-adischen System lesen; null, wenn eine Ziffer nicht erlaubt ist */
function mtParse(s, b) { let n = 0; const t = String(s).trim().toUpperCase(); if (!t) return null; for (const c of t) { const d = MT_DIG.indexOf(c); if (d < 0 || d >= b) return null; n = n * b + d; } return n; }
const mtBadDigit = (b) => 'Im ' + b + 'er-System gibt es die Ziffern 0 bis ' + MT_DIG[b - 1] + '.';
const mtBase = (b, max, fn) => stepper(b, 2, max, fn, (v) => 'Basis ' + v);
const mtEye = (on, fn) => { let v = on; const b = ibtn(v ? 'eye' : 'eyeoff', 'Zahl zeigen oder verdecken', () => { v = !v; b.replaceChildren(icon(v ? 'eye' : 'eyeoff')); fn(v); }); return b; };

/* ---------- Dienes-Material: Einerwürfel, Stange, Platte, Block; auch in anderen Zahlensystemen ---------- */
const DN_COL = ['#2E9E5B', '#1F6FD0', '#D8433B', '#2E9E5B'], DN_NAME = ['Einer', 'Zehner', 'Hunderter', 'Tausender'];
function dnPiece(k, b, s) {
  const w = s * (k >= 2 ? b : 1), hh = s * (k >= 1 ? b : 1), d = s * (k === 3 ? b * 0.32 : 0.34), c = DN_COL[k], cell = (x, n, v) => { let p = ''; for (let i = 1; i < n; i++) p += v ? `M${r1(i * s)} ${r1(d)}v${r1(hh)}` : `M0 ${r1(d + i * s)}h${r1(w)}`; return p; };
  let top = '', side = '';
  if (k >= 2) for (let i = 1; i < b; i++) top += `M${r1(i * s)} ${r1(d)}l${r1(d)} ${r1(-d)}`;
  if (k >= 1) for (let i = 1; i < b; i++) side += `M${r1(w)} ${r1(d + i * s)}l${r1(d)} ${r1(-d)}`;
  if (k === 3) for (let i = 1; i < b; i++) { const q = (d * i) / b; top += `M${r1(q)} ${r1(d - q)}h${r1(w)}`; side += `M${r1(w + q)} ${r1(d - q)}v${r1(hh)}`; }
  const g = sv('svg', { viewBox: `-1 -1 ${r1(w + d + 2)} ${r1(hh + d + 2)}`, width: r1(w + d + 2), height: r1(hh + d + 2) },
    sv('path', { d: `M0 ${r1(d)}l${r1(d)} ${r1(-d)}h${r1(w)}l${r1(-d)} ${r1(d)}z`, fill: `color-mix(in srgb,${c} 55%,#fff)` }),
    sv('path', { d: `M${r1(w)} ${r1(d)}l${r1(d)} ${r1(-d)}v${r1(hh)}l${r1(-d)} ${r1(d)}z`, fill: `color-mix(in srgb,${c} 78%,#000)` }),
    sv('rect', { x: 0, y: r1(d), width: r1(w), height: r1(hh), fill: c }),
    sv('path', { d: cell(0, k >= 2 ? b : 1, true) + cell(0, k >= 1 ? b : 1, false) + top + side, stroke: 'rgba(255,255,255,.55)', 'stroke-width': Math.max(0.6, s / 18), fill: 'none' }),
    sv('path', { d: `M0 ${r1(d)}l${r1(d)} ${r1(-d)}h${r1(w)}v${r1(hh)}l${r1(-d)} ${r1(d)}h${r1(-w)}zM0 ${r1(d)}h${r1(w)}v${r1(hh)}M${r1(w)} ${r1(d)}l${r1(d)} ${r1(-d)}`, stroke: `color-mix(in srgb,${c} 60%,#000)`, 'stroke-width': 1, 'stroke-linejoin': 'round', fill: 'none' }));
  return { el: g, w: w + d + 2, h: hh + d + 2 };
}
function mtDienes(box, bar) {
  const st = Object.assign({ b: 10, c: [4, 3, 2, 0], show: true }, Store.get('mathe.dienes', {})), MAX = 20;
  const val = () => st.c.reduce((a, n, k) => a + n * Math.pow(st.b, k), 0);
  const cols = [3, 2, 1, 0].map((k) => {
    const o = { k, area: h('div', { class: 'dn-area' }), cnt: h('b'), name: h('span'),
      minus: ibtn('minus', 'Eins weniger', () => add(k, -1)), plus: ibtn('plus', 'Eins mehr', () => add(k, 1)) };
    o.bund = k < 3 ? h('button', { type: 'button', class: 'btn small dn-b', onclick: () => bundle(k) }, icon('left', 16), 'Bündeln') : null;
    o.unb = k > 0 ? h('button', { type: 'button', class: 'btn small dn-b', onclick: () => unbundle(k) }, 'Tauschen', icon('right', 16)) : null;
    o.el = h('section', { class: 'dn-col', style: `--c:${DN_COL[k]}`, 'data-k': k }, h('header', o.name, o.cnt), o.area, h('footer', o.minus, h('div', { class: 'dn-mid' }, o.bund, o.unb), o.plus));
    return o;
  }), col = (k) => cols[3 - k];
  const num = h('button', { type: 'button', class: 'dn-num', title: 'Zahl eingeben', onclick: () => ask() }), sum = h('span', { class: 'dn-sum' });
  const board = h('div', { class: 'dn-board' }, cols.map((c) => c.el)); let S = 12;
  box.append(board, h('div', { class: 'dn-foot' }, num, sum));
  const base = h('span', { class: 'mt-slot' });
  const setBase = (v) => { const n = val(); st.b = v; set(n) || set(0); };
  const drawBase = () => base.replaceChildren(mtBase(st.b, 12, setBase));
  bar.append(base, mtEye(st.show, (v) => { st.show = v; draw(); }), ibtn('trash', 'Leeren', () => { const old = st.c.slice(); st.c = [0, 0, 0, 0]; draw(); toastUndo('Geleert.', () => { st.c = old; draw(); }); }));
  function set(n) { const c = [0, 0, 0, 0]; let r = n; for (let k = 3; k >= 0; k--) { const p = Math.pow(st.b, k); c[k] = Math.floor(r / p); r -= c[k] * p; } if (c[3] > MAX) return false; st.c = c; draw(); return true; }
  async function ask() {
    const v = await Dialog.prompt('Zahl eingeben', mtStr(val(), st.b), { inputmode: st.b > 10 ? 'text' : 'numeric', ok: 'Legen' }); if (v == null || !v.trim()) return;
    const n = mtParse(v, st.b); if (n == null) return toast(mtBadDigit(st.b)); if (!set(n)) toast('So viel Material passt nicht auf die Fläche.');
  }
  function add(k, d) { const n = st.c[k] + d; if (n < 0 || n > MAX) return; st.c[k] = n; draw(); if (d > 0) { const p = col(k).area.lastElementChild; if (p && !reduceMotion()) p.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,1.3,.4,1)' }); } }
  /* Stücke fliegen zusammen oder auseinander */
  const rects = (els) => els.map((e) => e.getBoundingClientRect());
  const fly = (els, from, to) => { if (reduceMotion()) return; els.forEach((e, i) => { const a = from[i % from.length], z = to[i % to.length], g = e.cloneNode(true); g.classList.add('dn-ghost'); g.style.cssText = `left:${a.left}px;top:${a.top}px`; document.body.append(g);
    g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${z.left + z.width / 2 - a.left - a.width / 2}px,${z.top + z.height / 2 - a.top - a.height / 2}px)`, opacity: 0.25 }], { duration: 460, delay: i * 18, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).onfinish = () => g.remove(); }); };
  const appear = (els) => { if (!reduceMotion()) els.forEach((e) => e.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], 640)); };
  function bundle(k) {
    if (st.c[k] < st.b || st.c[k + 1] >= MAX) return; const old = [...col(k).area.children].slice(-st.b), from = rects(old);
    st.c[k] -= st.b; st.c[k + 1]++; draw(); const nu = col(k + 1).area.lastElementChild; fly(old, from, rects([nu])); appear([nu]);
  }
  function unbundle(k) {
    if (st.c[k] < 1) return; if (st.c[k - 1] + st.b > MAX + st.b) return toast('Dort liegt schon zu viel Material.');
    const old = col(k).area.lastElementChild, from = rects([old]);
    st.c[k]--; st.c[k - 1] += st.b; draw(); const nu = [...col(k - 1).area.children].slice(-st.b); fly(nu, from, rects(nu)); appear(nu);
  }
  /* Größte Würfelkante, bei der in jeder Spalte alles Platz hat */
  function fit() {
    const R = cols.map((c) => { const r = c.area.getBoundingClientRect(); return { k: c.k, w: r.width - 12, h: r.height - 12 }; }); if (R[0].h < 30) return;
    let s = 26;
    for (; s > 3; s -= 0.5) if (R.every((r) => { const n = Math.max(1, st.c[r.k]), d = s * (r.k === 3 ? st.b * 0.32 : 0.34) + 2, w = s * (r.k >= 2 ? st.b : 1) + d, hh = s * (r.k >= 1 ? st.b : 1) + d, c = Math.floor((r.w + 6) / (w + 6)); return c >= 1 && Math.ceil(n / c) * (hh + 6) - 6 <= r.h; })) break;
    S = s;
    cols.forEach((c) => c.area.replaceChildren(...Array.from({ length: st.c[c.k] }, () => { const e = h('div', { class: 'dn-p' }, dnPiece(c.k, st.b, S).el); drag(e, c.k); return e; })));
  }
  /* Ziehen: in die Nachbarspalte rechts tauschen, links bündeln, aus der Fläche heraus wegnehmen */
  function drag(e, k) {
    e.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); const x0 = ev.clientX, y0 = ev.clientY; let on = false; try { e.setPointerCapture(ev.pointerId); } catch (err) { /* egal */ }
      const mv = (m) => { const dx = m.clientX - x0, dy = m.clientY - y0; if (!on && Math.hypot(dx, dy) < 6) return; on = true; e.classList.add('drag'); e.style.transform = `translate(${dx}px,${dy}px)`; };
      const up = (m) => {
        e.removeEventListener('pointermove', mv); e.removeEventListener('pointerup', up); e.removeEventListener('pointercancel', up); if (!on) return;
        const t = cols.find((c) => { const r = c.el.getBoundingClientRect(); return m.clientX >= r.left && m.clientX < r.right && m.clientY >= r.top && m.clientY <= r.bottom; });
        if (m.type === 'pointerup' && !t) { add(k, -1); return; }
        if (m.type === 'pointerup' && t.k === k - 1) { unbundle(k); return; }
        if (m.type === 'pointerup' && t.k === k + 1 && st.c[k] >= st.b) { bundle(k); return; }
        e.classList.remove('drag'); e.style.transform = '';
      };
      e.addEventListener('pointermove', mv); e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    });
  }
  function draw() {
    Store.set('mathe.dienes', st); const top = st.b === 10 || st.c[3] || false; board.classList.toggle('dn-wide', !!top);
    cols.forEach((c) => {
      const n = st.c[c.k]; c.name.textContent = st.b === 10 ? DN_NAME[c.k] : c.k === 0 ? 'Einer' : Math.pow(st.b, c.k) + 'er'; c.cnt.textContent = st.show ? String(n) : '';
      if (c.bund) c.bund.classList.toggle('off', n < st.b); if (c.unb) c.unb.classList.toggle('off', n < 1); c.minus.disabled = n < 1; c.plus.disabled = n >= MAX;
    });
    const v = val(), s = mtStr(v, st.b);
    num.replaceChildren(...(st.show ? [...s.split('').map((d, i) => h('b', { style: `--c:${DN_COL[Math.min(3, s.length - 1 - i)]}` }, d)), st.b !== 10 ? h('sub', String(st.b)) : null].filter(Boolean) : [h('b', '?')]));
    sum.textContent = st.show && v ? (st.b === 10 ? '' : '= ' + v + ' im Zehnersystem') : '';
    fit();
  }
  drawBase(); draw(); return fit;
}

/* ---------- Hundertertafel ---------- */
const MT_PEN = ['#F4B400', '#5BB6E8', '#7CC68D', '#F08A7E', '#B79BE0'];
function mtHundert(box, bar) {
  const st = Object.assign({ from: 0, mark: {}, mode: 'mark', col: 0, mul: 0 }, Store.get('mathe.hundert', {})); let open = new Set(), painting = null;
  const grid = h('div', { class: 'hd-grid', role: 'grid' }), save = () => Store.set('mathe.hundert', st);
  const cells = Array.from({ length: 100 }, (_, i) => { const c = h('button', { type: 'button', class: 'hd-c', 'data-i': i }); return c; }); grid.append(...cells);
  const draw = () => {
    cells.forEach((c, i) => { const n = st.from + i + 1, hid = st.mode === 'hide' && !open.has(i); c.textContent = hid ? '' : String(n); c.classList.toggle('hid', hid); c.classList.toggle('mul', !!st.mul && n % st.mul === 0); const m = st.mark[n]; c.style.setProperty('--m', m == null ? 'transparent' : MT_PEN[m]); c.classList.toggle('on', m != null); c.setAttribute('aria-label', hid ? 'Verdeckt' : String(n)); });
    pens.hidden = st.mode !== 'mark'; $$('button', pens).forEach((b, i) => b.classList.toggle('on', i === st.col)); all.hidden = st.mode !== 'hide'; save();
  };
  /* Antippen oder darüberstreichen färbt oder deckt auf */
  const at = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY), c = el && el.closest('.hd-c'); return c && grid.contains(c) ? +c.dataset.i : -1; };
  const apply = (i) => { if (i < 0) return; const n = st.from + i + 1; if (st.mode === 'hide') { if (painting.v) open.add(i); else open.delete(i); } else if (painting.v == null) delete st.mark[n]; else st.mark[n] = painting.v; draw(); };
  grid.addEventListener('pointerdown', (e) => { const i = at(e); if (i < 0) return; e.preventDefault(); try { grid.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } const n = st.from + i + 1; painting = { id: e.pointerId, v: st.mode === 'hide' ? !open.has(i) : st.mark[n] === st.col ? null : st.col }; apply(i); });
  grid.addEventListener('pointermove', (e) => { if (painting && painting.id === e.pointerId) apply(at(e)); });
  ['pointerup', 'pointercancel'].forEach((t) => grid.addEventListener(t, () => { painting = null; }));
  grid.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const c = e.target.closest('.hd-c'); if (!c) return; e.preventDefault(); const i = +c.dataset.i, n = st.from + i + 1; painting = { v: st.mode === 'hide' ? !open.has(i) : st.mark[n] === st.col ? null : st.col }; apply(i); painting = null; });
  const pens = h('div', { class: 'bd-group' }, MT_PEN.map((c, i) => h('button', { type: 'button', class: 'swatch', style: `--c:${c}`, 'aria-label': 'Farbe ' + (i + 1), onclick: () => { st.col = i; draw(); } })));
  const all = ibtn('show', 'Alle aufdecken oder verdecken', () => { open = open.size ? new Set() : new Set(cells.map((_, i) => i)); draw(); });
  const mul = h('button', { type: 'button', class: 'btn small', onclick: () => kmMenu(mul, [{ label: 'Keine', check: !st.mul, fn: () => setMul(0) }, ...Array.from({ length: 11 }, (_, i) => i + 2).map((n) => ({ label: 'Vielfache von ' + n, check: st.mul === n, fn: () => setMul(n) }))]) });
  const setMul = (n) => { st.mul = n; mul.textContent = n ? 'Vielfache von ' + n : 'Vielfache'; mul.classList.toggle('primary', !!n); draw(); };
  bar.append(seg([['mark', 'Färben'], ['hide', 'Verdecken']], st.mode, (v) => { st.mode = v; open = new Set(); draw(); }), pens, all, mul,
    stepper(st.from / 100, 0, 9, (v) => { st.from = v * 100; open = new Set(); draw(); }, (v) => (v * 100 + 1) + ' bis ' + (v * 100 + 100)),
    ibtn('trash', 'Farben löschen', () => { const old = st.mark; st.mark = {}; setMul(0); toastUndo('Farben gelöscht.', () => { st.mark = old; draw(); }); }));
  const fit = () => { const r = box.getBoundingClientRect(), a = Math.floor(Math.min(r.width - 24, r.height - 24)); if (a > 60) { grid.style.width = grid.style.height = a + 'px'; grid.style.fontSize = Math.round(a / 27) + 'px'; } };
  box.append(grid); setMul(st.mul); fit(); return fit;
}

/* ---------- Zehnerfeld und Zwanzigerfeld mit Wendeplättchen ---------- */
function mtZehner(box, bar) {
  const st = Object.assign({ n: 10, p: [], show: true }, Store.get('mathe.zehner', {})); let hidden = false, flash = 0;
  const wrap = h('div', { class: 'zf-wrap' }), term = h('div', { class: 'zf-term' });
  const draw = () => {
    Store.set('mathe.zehner', st); wrap.classList.toggle('zf-hide', hidden);
    wrap.replaceChildren(...Array.from({ length: st.n / 10 }, (_, f) => h('div', { class: 'zf-f' }, Array.from({ length: 10 }, (_, j) => { const i = f * 10 + j, v = st.p[i] || 0; return h('button', { type: 'button', class: 'zf-c', 'aria-label': v === 1 ? 'Rot' : v === 2 ? 'Blau' : 'Leer', onclick: () => tap(i) }, v ? h('i', { class: 'zf-d c' + v }) : null); }))));
    const a = st.p.slice(0, st.n).filter((v) => v === 1).length, b = st.p.slice(0, st.n).filter((v) => v === 2).length;
    term.replaceChildren(...(st.show && !hidden ? (a && b ? [h('b', { class: 'c1' }, String(a)), ' + ', h('b', { class: 'c2' }, String(b)), ' = ' + (a + b)] : [h('b', { class: a ? 'c1' : b ? 'c2' : '' }, String(a + b))]) : ['\u00a0'])); fit();
  };
  const tap = (i) => { if (hidden) { hidden = false; draw(); return; } st.p[i] = ((st.p[i] || 0) + 1) % 3; draw(); const d = wrap.querySelectorAll('.zf-c')[i].firstElementChild; if (d && !reduceMotion()) d.animate(st.p[i] === 2 ? [{ transform: 'rotateY(180deg)' }, { transform: 'none' }] : [{ transform: 'scale(.5)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); };
  const fill = (a, b) => { st.p = Array.from({ length: st.n }, (_, i) => (i < a ? 1 : i < a + b ? 2 : 0)); draw(); };
  const fit = () => { const r = box.getBoundingClientRect(), k = st.n / 10, c = Math.floor(Math.min((r.width - 40) / 5.2, (r.height - 110 - (k - 1) * 20) / (2 * k), 150)); if (c > 10) wrap.style.setProperty('--z', c + 'px'); };
  bar.append(seg([['10', 'Zehnerfeld'], ['20', 'Zwanzigerfeld']], String(st.n), (v) => { st.n = +v; draw(); }), mtEye(st.show, (v) => { st.show = v; draw(); }),
    /* Blitzblick: Aufgabe kurz zeigen, dann verdecken; Antippen deckt wieder auf */
    h('button', { type: 'button', class: 'btn small', onclick: () => { clearTimeout(flash); const t = 1 + Math.floor(Math.random() * st.n), a = Math.random() < 0.5 ? t : Math.floor(Math.random() * (t + 1)); hidden = false; const s = st.show; st.show = false; fill(a, t - a); st.show = s; flash = setTimeout(() => { hidden = true; if (wrap.isConnected) draw(); }, 1200); } }, icon('eye', 18), 'Blitzblick'),
    ibtn('trash', 'Leeren', () => { hidden = false; st.p = []; draw(); }));
  box.append(wrap, term); draw(); return fit;
}

/* ---------- Schriftlich rechnen, Schritt für Schritt, in Zahlensystemen von 2 bis 16 ---------- */
/* Ergebnis: { cells: feste Zeichen, lines, steps: [{ cells, lines, note }], cols, rows, res }. Zeichen { r, c, t, k, comma }, k: '' | 'carry' | 'res' | 'strike' | 'new' */
function mtDigits(s, b) { const [i, f = ''] = String(s).toUpperCase().replace('.', ',').split(','); const d = (i + f).split('').map((c) => MT_DIG.indexOf(c)); return !i || /,.*,/.test(s) || d.some((x) => x < 0 || x >= b) ? null : { d, f: f.length }; }
const mtNum = (d, b) => d.reduce((a, x) => a * b + x, 0);
function mtAdd(list, b) {
  const F = Math.max(...list.map((x) => x.f)), pad = list.map((x) => x.d.concat(Array(F - x.f).fill(0))), L = Math.max(...pad.map((d) => d.length)) + (list.length > 2 && b < 3 ? 2 : 1), N = list.length, cells = [], steps = [];
  list.forEach((x, r) => { const o = L - (x.d.length + F - x.f); x.d.forEach((v, i) => cells.push({ r, c: 1 + o + i, t: MT_DIG[v], comma: x.f && i === x.d.length - x.f - 1 })); if (r) cells.push({ r, c: 0, t: '+' }); });
  let carry = 0; const out = [];
  for (let p = 0; p < L; p++) {
    const vs = pad.map((d, r) => (p < d.length && p >= F - list[r].f ? d[d.length - 1 - p] : null)).filter((v) => v != null); if (!vs.length && !carry) break;
    const s = vs.reduce((a, v) => a + v, 0) + carry, dig = s % b, nc = Math.floor(s / b), parts = vs.map((v) => MT_DIG[v]).concat(carry ? [mtStr(carry, b)] : []), c = L - p, st = [{ r: N + 1, c, t: MT_DIG[dig], k: 'res', comma: F && p === F }];
    if (nc) st.push({ r: N, c: c - 1, t: mtStr(nc, b), k: 'carry' });
    steps.push({ cells: st, note: parts.length > 1 || nc ? parts.join(' + ') + ' = ' + mtStr(s, b) : '' }); out.unshift(dig); carry = nc;
  }
  return { cells, lines: [{ r: N, a: 0, b: L }], steps, cols: L + 1, rows: N + 2, res: out, f: F };
}
function mtSubt(x, y, b, how) {
  const F = Math.max(x.f, y.f), A = x.d.concat(Array(F - x.f).fill(0)), B = y.d.concat(Array(F - y.f).fill(0)), L = Math.max(A.length, B.length), cells = [], steps = [], lend = how === 'ent', R = lend ? 1 : 0;
  while (A.length < L) A.unshift(0); while (B.length < L) B.unshift(0);
  if (mtNum(A, b) < mtNum(B, b)) return null;
  const pa = L - x.d.length - (F - x.f), pb = L - y.d.length - (F - y.f), lead = (d, from) => (i) => i >= from;
  A.forEach((v, i) => { if (lead(A, pa)(i)) cells.push({ r: R, c: 1 + i, t: MT_DIG[v], comma: F && i === L - F - 1 }); });
  B.forEach((v, i) => { if (i >= pb && i < L - (F - y.f)) cells.push({ r: R + 1, c: 1 + i, t: MT_DIG[v], comma: y.f && i === L - F - 1 }); });
  cells.push({ r: R + 1, c: 0, t: '−' });
  const out = [], a = A.slice(); let carry = 0, last = 0; const total = mtNum(A, b) - mtNum(B, b), len = Math.max(mtStr(total, b).length, F + 1);
  for (let i = L - 1; i >= 0; i--) {
    const p = L - 1 - i, st = []; let note, dig;
    if (lend) {
      if (a[i] < B[i]) {
        let j = i - 1; while (a[j] === 0) j--;
        for (let q = j; q < i; q++) { a[q] = q === j ? a[q] - 1 : b - 1; st.push({ r: R, c: 1 + q, k: 'strike' }, { r: R - 1, c: 1 + q, t: MT_DIG[a[q]], k: 'new' }); }
        a[i] += b; st.push({ r: R, c: 1 + i, k: 'strike' }, { r: R - 1, c: 1 + i, t: mtStr(a[i], b), k: 'new' });
      }
      dig = a[i] - B[i]; note = mtStr(a[i], b) + ' − ' + MT_DIG[B[i]] + ' = ' + MT_DIG[dig];
    } else {
      const need = B[i] + carry, top = A[i] < need ? A[i] + b : A[i]; dig = top - need;
      note = mtStr(need, b) + ' + ' + MT_DIG[dig] + ' = ' + mtStr(top, b); carry = top !== A[i] ? 1 : 0; if (carry) st.push({ r: R + 2, c: i, t: '1', k: 'carry' });
    }
    out.unshift(dig); if (p < len) { st.push({ r: R + 3, c: 1 + i, t: MT_DIG[dig], k: 'res', comma: F && p === F }); last = p; }
    if (p >= len && !st.length) continue; steps.push({ cells: st, note });
  }
  return { cells, lines: [{ r: R + 2, a: 0, b: L }], steps, cols: L + 1, rows: R + 4, res: out.slice(L - 1 - last), f: F };
}
function mtMul(x, y, b) {
  const la = x.d.length, lb = y.d.length, F = x.f + y.f, cells = [], steps = [], lines = [{ r: 0, a: 1, b: la + lb + 1 }], many = lb > 1;
  x.d.forEach((v, i) => cells.push({ r: 0, c: 1 + i, t: MT_DIG[v], comma: x.f && i === la - x.f - 1 })); cells.push({ r: 0, c: la + 1, t: '·' }); y.d.forEach((v, i) => cells.push({ r: 0, c: la + 2 + i, t: MT_DIG[v], comma: y.f && i === lb - y.f - 1 }));
  const at = Array.from({ length: la + lb }, () => []);
  y.d.forEach((q, j) => {
    let carry = 0; const end = la + 2 + j;
    for (let i = la - 1; i >= 0; i--) { const p = q * x.d[i], s = p + carry, dig = s % b, c = end - (la - 1 - i), nc = Math.floor(s / b), st = [{ r: 1 + j, c, t: MT_DIG[dig], k: many ? '' : 'res' }];
      if (i === 0 && nc) st.push({ r: 1 + j, c: c - 1, t: MT_DIG[nc], k: many ? '' : 'res' });
      at[lb - 1 - j + la - 1 - i].push(dig); if (i === 0 && nc) at[lb - 1 - j + la].push(nc);
      steps.push({ cells: st, note: MT_DIG[q] + ' · ' + MT_DIG[x.d[i]] + ' = ' + mtStr(p, b) + (carry ? ',  ' + mtStr(p, b) + ' + ' + MT_DIG[carry] + ' = ' + mtStr(s, b) : '') }); carry = nc; }
    if (many && j) steps[steps.length - la].cells.push({ r: 1 + j, c: 0, t: j === lb - 1 ? '+' : '' });
  });
  const res = []; let r = 1;
  if (many) {
    let carry = 0; const end = la + 1 + lb; r = lb + 2;
    for (let p = 0; p < la + lb; p++) { const vs = at[p]; if (!vs.length && !carry) break; const s = vs.reduce((a, v) => a + v, 0) + carry, dig = s % b, nc = Math.floor(s / b), st = [{ r, c: end - p, t: MT_DIG[dig], k: 'res' }], parts = vs.map((v) => MT_DIG[v]).concat(carry ? [mtStr(carry, b)] : []); if (nc) st.push({ r: r - 1, c: end - p - 1, t: mtStr(nc, b), k: 'carry' });
      steps.push({ cells: st, lines: p ? null : [{ r: r - 1, a: 0, b: end }], note: parts.length > 1 ? parts.join(' + ') + ' = ' + mtStr(s, b) : '' }); res.unshift(dig); carry = nc; }
  } else steps.forEach((s) => s.cells.filter((c) => c.k === 'res').forEach((c) => res.unshift(MT_DIG.indexOf(c.t))));
  if (F) { const end = many ? la + 1 + lb : la + 2, c = end - F, all = []; while (res.length <= F) { all.push({ r, c: end - res.length, t: '0', k: 'res' }); res.unshift(0); }
    steps.push({ cells: all, comma: { r, c }, note: F + (F === 1 ? ' Stelle' : ' Stellen') + ' nach dem Komma' }); }
  return { cells, lines, steps, cols: la + lb + 2, rows: r + 1, res, f: F };
}
function mtDiv(x, y, b) {
  const D = mtNum(y.d, b); if (!D || x.f || y.f) return null; const la = x.d.length, lb = y.d.length, cells = [], steps = [], qc = la + 1 + 1 + lb + 1;
  x.d.forEach((v, i) => cells.push({ r: 0, c: 1 + i, t: MT_DIG[v] })); cells.push({ r: 0, c: la + 1, t: ':' }); y.d.forEach((v, i) => cells.push({ r: 0, c: la + 2 + i, t: MT_DIG[v] })); cells.push({ r: 0, c: la + 2 + lb, t: '=' });
  let i = 0, cur = x.d[0], r = 1, qn = 0; const q = []; while (cur < D && i < la - 1) cur = cur * b + x.d[++i];
  for (;;) {
    const d = Math.floor(cur / D), p = d * D, rest = cur - p, ps = mtStr(p, b), rs = mtStr(rest, b), end = 1 + i, cs = mtStr(cur, b);
    steps.push({ cells: [{ r: 0, c: qc + qn, t: MT_DIG[d], k: 'res' }], hi: { r: r - 1, a: end - cs.length + 1, b: end }, note: cs + ' : ' + mtStr(D, b) + ' = ' + MT_DIG[d] + (rest ? ' Rest ' + rs : '') });
    q.push(d); qn++;
    steps.push({ cells: ps.split('').map((t, j) => ({ r, c: end - ps.length + 1 + j, t })).concat({ r, c: end - Math.max(ps.length, cs.length), t: '−' }), lines: [{ r, a: end - Math.max(ps.length, cs.length), b: end }], note: MT_DIG[d] + ' · ' + mtStr(D, b) + ' = ' + ps });
    const down = i < la - 1, st = rs.split('').map((t, j) => ({ r: r + 1, c: end - rs.length + 1 + j, t, k: down ? '' : 'res' })); steps.push({ cells: st, note: cs + ' − ' + ps + ' = ' + rs });
    if (!down) { if (rest) steps.push({ cells: [{ r: 0, c: qc + qn, t: 'R', k: 'res' }].concat(rs.split('').map((t, j) => ({ r: 0, c: qc + qn + 1 + j, t, k: 'res' }))), note: '' }); cells.w = qc + qn + (rest ? 1 + rs.length : 0); return { cells, lines: [], steps, cols: cells.w, rows: r + 2, res: q, rest, f: 0 }; }
    i++; steps.push({ cells: [{ r: r + 1, c: 1 + i, t: MT_DIG[x.d[i]], k: 'new2' }], note: MT_DIG[x.d[i]] + ' herunterholen' }); cur = rest * b + x.d[i]; r += 2;
  }
}
function mtSchrift(box, bar) {
  const st = Object.assign({ b: 10, op: '+', x: '347', y: '285', z: '', how: 'erg' }, Store.get('mathe.schrift', {})); let M = null, k = 0, play = 0;
  const inp = (key, ph) => { const i = h('input', { class: 'inp sr-in', inputmode: st.b > 10 ? 'text' : 'decimal', value: st[key], autocomplete: 'off', maxlength: 9, 'aria-label': ph, placeholder: '' }); i.addEventListener('change', () => { st[key] = i.value.trim().toUpperCase().replace('.', ','); start(); }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') i.blur(); }); return i; };
  const ix = inp('x', 'Erste Zahl'), iy = inp('y', 'Zweite Zahl'), iz = inp('z', 'Dritte Zahl'), op3 = h('b', { class: 'sr-op' }, '+'), sheet = h('div', { class: 'sr-sheet' }), note = h('div', { class: 'sr-note' }), check = h('div', { class: 'sr-check' });
  const prev = ibtn('left', 'Schritt zurück', () => go(k - 1)), next = ibtn('right', 'Nächster Schritt', () => go(k + 1), 'strong'), end = ibtn('check', 'Ganze Rechnung zeigen', () => go(1e6)), again = ibtn('reset', 'Von vorn', () => go(0));
  const howSeg = seg([['erg', 'Ergänzen'], ['ent', 'Entbündeln']], st.how, (v) => { st.how = v; start(); });
  const opSeg = seg([['+', '+'], ['-', '−'], ['*', '·'], [':', ':']], st.op, (v) => { st.op = v; start(); }); opSeg.classList.add('sr-ops');
  const base = mtBase(st.b, 16, (v) => { const old = st.b; st.b = v; ['x', 'y', 'z'].forEach((key, i) => { const n = mtParse(String(st[key]).split(',')[0], old); st[key] = n == null ? '' : mtStr(n, v); [ix, iy, iz][i].value = st[key]; [ix, iy, iz][i].inputMode = v > 10 ? 'text' : 'decimal'; }); start(); });
  const rnd = () => { const L = st.op === ':' ? [3, 1] : st.op === '*' ? [3, 1 + Math.round(Math.random())] : [3, 3], mk = (n) => MT_DIG[1 + Math.floor(Math.random() * (st.b - 1))] + Array.from({ length: n - 1 }, () => MT_DIG[Math.floor(Math.random() * st.b)]).join('');
    let a = mk(L[0]), b2 = mk(L[1]); if (st.op === ':' && b2 === '1' && st.b > 2) b2 = '2'; if (st.op === ':' && st.b < 4) b2 = mk(2); if (st.op === '-' && mtParse(a, st.b) < mtParse(b2, st.b)) [a, b2] = [b2, a]; st.x = a; st.y = b2; st.z = ''; ix.value = a; iy.value = b2; iz.value = ''; start(); };
  bar.append(ix, opSeg, iy, op3, iz, ibtn('zufall', 'Neue Aufgabe', rnd), howSeg, base);
  box.append(h('div', { class: 'sr-main' }, sheet), h('div', { class: 'sr-foot' }, h('div', { class: 'sr-txt' }, note, check), h('div', { class: 'bd-group' }, again, prev, next, end)));
  sheet.addEventListener('click', () => go(k + 1));
  function start() {
    Store.set('mathe.schrift', st); howSeg.hidden = st.op !== '-'; op3.hidden = iz.hidden = st.op !== '+'; const b = st.b, x = mtDigits(st.x, b), y = mtDigits(st.y, b), z = st.op === '+' && st.z ? mtDigits(st.z, b) : null;
    k = 0; M = null; let why = '';
    if (!st.x || !st.y) why = '\u00a0'; else if (!x || !y || (st.op === '+' && st.z && !z)) why = mtBadDigit(b);
    else if (st.op === '+') M = mtAdd([x, y, z].filter(Boolean), b); else if (st.op === '-') { M = mtSubt(x, y, b, st.how); why = 'Die erste Zahl muss größer sein.'; } else if (st.op === '*') M = mtMul(x, y, b); else { M = mtDiv(x, y, b); why = mtNum(y.d, b) ? 'Teilen geht hier ohne Komma.' : 'Durch 0 lässt sich nicht teilen.'; }
    go(0); if (!M) note.textContent = why;
  }
  function go(n) {
    if (!M) { sheet.replaceChildren(); check.textContent = ''; [prev, next, end, again].forEach((b) => { b.disabled = true; }); note.textContent = ''; return; }
    const fwd = n > k; k = clamp(n, 0, M.steps.length); const done = M.steps.slice(0, k), map = new Map(), key = (c) => c.r + ':' + c.c, out = [];
    const put = (c, nu) => { const o = map.get(key(c)) || {}; map.set(key(c), Object.assign(o, c.k === 'strike' ? { r: c.r, c: c.c, strike: true } : Object.assign({}, c, { nu, t: c.t }))); };
    M.cells.forEach((c) => put(c, false)); done.forEach((s, i) => { s.cells.forEach((c) => put(c, fwd && i === k - 1)); if (s.comma) { const c = map.get(key(s.comma)); if (c) c.comma = true; } });
    const hi = k < M.steps.length && M.steps[k].hi ? null : k && M.steps[k - 1].hi;
    if (hi) out.push(h('i', { class: 'sr-hi', style: `--r:${hi.r};--c:${hi.a};--n:${hi.b - hi.a + 1}` }));
    map.forEach((c) => { if (c.t) out.push(h('span', { class: 'sr-c' + (c.k ? ' k-' + c.k : '') + (c.strike ? ' strike' : '') + (c.nu ? ' nu' : '') + (c.t.length > 1 ? ' sr-two' : ''), style: `--r:${c.r};--c:${c.c}` }, c.t, c.comma ? h('em', ',') : null)); });
    M.lines.concat(...done.map((s) => s.lines || [])).forEach((l) => out.push(h('i', { class: 'sr-l', style: `--r:${l.r};--c:${l.a};--n:${l.b - l.a + 1}` })));
    sheet.style.setProperty('--cols', M.cols); sheet.style.setProperty('--rows', M.rows); sheet.replaceChildren(...out);
    note.textContent = k ? M.steps[k - 1].note : ''; prev.disabled = again.disabled = k === 0; next.disabled = end.disabled = k === M.steps.length;
    const b = st.b, V = (s) => mtParse(s, b); check.textContent = k === M.steps.length && b !== 10 && ![st.x, st.y, st.z].some((s) => String(s).includes(',')) ? 'Im Zehnersystem: ' + V(st.x) + ' ' + { '+': '+', '-': '−', '*': '·', ':': ':' }[st.op] + ' ' + V(st.y) + (st.op === '+' && st.z ? ' + ' + V(st.z) : '') + ' = ' + mtNum(M.res, b) + (M.rest ? ' Rest ' + M.rest : '') : '';
    fit();
  }
  const fit = () => { if (!M) return; const r = sheet.parentElement.getBoundingClientRect(), a = Math.floor(Math.min((r.width - 40) / (M.cols + 2), (r.height - 24) / (M.rows + 2), 72)); if (a > 8) sheet.style.setProperty('--a', a + 'px'); };
  /* Pfeiltasten am Mac */
  mtSchrift.key = (e) => { if (e.key === 'ArrowRight' || e.key === ' ') go(k + 1); else if (e.key === 'ArrowLeft') go(k - 1); else return; e.preventDefault(); };
  start(); return fit;
}

const MATHE = {
  list: [
    { id: 'dienes', name: 'Dienes-Material', icon: 'dienes', make: mtDienes },
    { id: 'hundert', name: 'Hundertertafel', icon: 'hundert', make: mtHundert },
    { id: 'zehner', name: 'Zehnerfeld', icon: 'zehner', make: mtZehner },
    { id: 'schrift', name: 'Schriftlich rechnen', icon: 'schrift', make: mtSchrift },
  ],
  cur: null, fit: null, root: null,
  open(id) {
    const t = this.list.find((x) => x.id === id), R = this.root; this.cur = t ? id : null; this.fit = null;
    if (!t) { R.replaceChildren(h('div', { class: 'mt-home' }, h('div', { class: 'mt-tiles' }, this.list.map((x) => h('button', { type: 'button', class: 'mt-tile', onclick: () => this.open(x.id) }, icon(x.icon, 44), h('b', x.name)))))); return; }
    const bar = h('div', { class: 'mt-ctl' }), box = h('div', { class: 'mt-box mt-' + id });
    R.replaceChildren(h('div', { class: 'mt-bar' }, h('button', { type: 'button', class: 'btn small mt-back', onclick: () => this.open(null) }, icon('left', 18), 'Mathe'), h('b', { class: 'mt-title' }, t.name), bar), box);
    this.fit = t.make(box, bar);
  },
};
registerTool({
  id: 'mathe', name: 'Mathe', icon: 'mathe', group: 'tafel',
  create(root) {
    root.classList.add('mt-tool'); MATHE.root = root; MATHE.open(null);
    new ResizeObserver(() => { if (MATHE.fit) MATHE.fit(); }).observe(root);
    document.addEventListener('keydown', (e) => { if (MATHE.cur === 'schrift' && Shell.isActive(this) && !typingTarget(e) && !document.querySelector('.modal')) mtSchrift.key(e); });
  },
});
