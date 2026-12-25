/* ---------- Kopfleiste oben über die ganze Breite, Werkzeuge als waagerechte Leiste darunter ---------- */
(() => {
  const app = $('#app'), top = $('#top'), rail = $('#rail');
  if (app && top && rail) { app.prepend(top); top.after(rail); }
})();

/* Beim Wechsel in den Unterricht die Leiste neu einpassen (in der Mappe ist sie ausgeblendet) */
bus.on('theme', () => requestAnimationFrame(() => Shell.fitRail && Shell.fitRail()));

/* Mappe: Teams und Turniere wandern ins Menü ⋯ */
const MP_MORE = ['listen', 'teams', 'turniere'];
Mappe.tabMenu = function (anchor, list) {
  const pop = h('div', { class: 'pop mp-pop' }, list.map(([v, l]) => h('button', { type: 'button', class: 'mp-pop-item' + (this.tab === v ? ' on' : ''), onclick: () => { close(); this.open(v); } }, icon(v === 'teams' ? 'team' : v === 'listen' ? 'edit' : 'trophy', 20), l)));
  const close = () => { pop.remove(); document.removeEventListener('pointerdown', out, true); };
  const out = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) close(); };
  document.body.append(pop);
  const r = anchor.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(r.right - pop.offsetWidth, window.innerWidth - pop.offsetWidth - 8)) + 'px'; pop.style.top = r.bottom + 8 + 'px';
  setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
};

/* Werkzeugleiste selbst anordnen: Schloss antippen, dann Werkzeuge ziehen, auch in das Menü »Mehr« und zurück.
   Rechtsklick öffnet weiter die Liste (railDialog). Nach jedem Start ist die Leiste gesperrt. */
Shell.railFree = false;
Shell.railLock = function (free) {
  this.railFree = free; const b = this.lockBtn, t = free ? 'Werkzeugleiste sperren' : 'Werkzeuge verschieben'; $('#rail').classList.toggle('free', free); this.moreBox.classList.toggle('free', free);
  b.replaceChildren(icon(free ? 'unlock' : 'lock', 19)); b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', String(free));
};
(() => {
  let d = null, eat = false;
  const flip = (box, fn) => { const K = [...box.children], a = K.map((x) => x.getBoundingClientRect()); fn(); if (reduceMotion()) return; K.forEach((x, i) => { const r = x.getBoundingClientRect(), dx = a[i].left - r.left, dy = a[i].top - r.top; if (x !== d.slot && r.width && (dx || dy)) x.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' }); }); };
  const place = (box, ref) => { if (d.slot.parentNode === box && (d.slot.nextElementSibling === ref || d.slot === ref)) return; d.slot.classList.toggle('rail-pop-btn', box === Shell.moreBox); flip(box, () => box.insertBefore(d.slot, ref)); };
  const start = () => {
    const r = d.src.getBoundingClientRect(), id = d.src.dataset.tool; d.on = true; d.dx = d.x - r.left; d.dy = d.y - r.top;
    d.slot = d.src.cloneNode(true); d.slot.className = 'rail-btn rail-slot'; d.slot.removeAttribute('data-tool'); d.slot.dataset.id = id; d.ghost = d.src.cloneNode(true); d.ghost.className = 'rail-btn rail-ghost'; d.ghost.removeAttribute('data-tool'); d.ghost.style.width = r.width + 'px'; document.body.append(d.ghost);
    d.src.parentNode.insertBefore(d.slot, d.src); d.slot.classList.toggle('rail-pop-btn', d.src.parentNode === Shell.moreBox); d.src.classList.add('rail-src'); document.body.classList.add('rail-dragging');
  };
  const hit = () => {
    const over = (el, m) => { const r = el.getBoundingClientRect(); return !el.hidden && d.x > r.left - m && d.x < r.right + m && d.y > r.top - m && d.y < r.bottom + m; }, M = Shell.moreBox;
    if (over(M, 8)) { const K = [...M.children].filter((x) => x.dataset.tool && x !== d.src), ref = K.find((x) => { const r = x.getBoundingClientRect(); return d.y < r.top + r.height / 2; }); place(M, ref || (K.length ? [...M.children].slice([...M.children].indexOf(K[K.length - 1]) + 1).find((x) => x !== d.slot) : M.firstChild)); return; }
    if (over(Shell.moreBtn, 4)) { if (M.hidden && !d.t) d.t = setTimeout(() => { Shell.setMore(true); hit(); }, 350); d.last = true; return; }
    clearTimeout(d.t); d.t = 0; d.last = false; const R = $('#rail').getBoundingClientRect(); if (d.y > R.bottom + 40 || d.y < R.top - 40) return;
    const K = [...Shell.railTools.children].filter((x) => x.dataset.tool && !x.hidden && x !== d.src); place(Shell.railTools, K.find((x) => { const r = x.getBoundingClientRect(); return d.x < r.left + r.width / 2; }) || (K.length ? [...Shell.railTools.children].slice([...Shell.railTools.children].indexOf(K[K.length - 1]) + 1).find((x) => x !== d.slot) || null : null));
  };
  const finish = (ok) => {
    const c = d; clearTimeout(c.t); if (!c.on) { d = null; return; } eat = true; setTimeout(() => { eat = false; }, 60);
    const id = c.src.dataset.tool, open = !Shell.moreBox.hidden, main = Shell.cfgMain.filter((x) => x !== id), more = Shell.cfgMore.filter((x) => x !== id), box = c.slot.parentNode;
    if (ok && c.last && !open) more.unshift(id);
    else if (ok) {
      const next = (dir) => { let x = c.slot; do x = x && x[dir]; while (x && (!x.dataset.tool || x === c.src || x.hidden)); return x ? x.dataset.tool : null; }, n = next('nextElementSibling'), v = next('previousElementSibling'), ins = (L, i) => L.splice(i, 0, id);
      if (box === Shell.railTools) { if (n && main.includes(n)) ins(main, main.indexOf(n)); else ins(main, v ? main.indexOf(v) + 1 : 0); }
      else if (v && more.includes(v)) ins(more, more.indexOf(v) + 1); else if (n && more.includes(n)) ins(more, more.indexOf(n)); else if (n && main.includes(n)) ins(main, main.indexOf(n)); else if (v && main.includes(v) && !more.length) ins(main, main.indexOf(v) + 1); else ins(more, 0);
    }
    const done = () => { c.ghost.remove(); document.body.classList.remove('rail-dragging'); if (ok) Shell.setRail([...main, '|', ...more]); else Shell.buildRail(); if (open) Shell.setMore(true); d = null; };
    const r = (c.last && !open ? Shell.moreBtn : c.slot).getBoundingClientRect(), g = c.ghost.getBoundingClientRect(); if (reduceMotion() || !r.width) return done();
    d = { busy: true }; c.ghost.style.transition = 'transform .16s ease-out'; c.ghost.style.transform = `translate(${r.left}px,${r.top}px)`; if (Math.hypot(r.left - g.left, r.top - g.top) < 2) done(); else setTimeout(done, 170);
  };
  document.addEventListener('pointerdown', (e) => { const b = Shell.railFree && !d && e.button === 0 && e.target.closest && e.target.closest('#rail .rail-btn[data-tool],#railMore .rail-btn[data-tool]'); if (b) d = { src: b, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; }, true);
  document.addEventListener('pointermove', (e) => { if (!d || d.busy || e.pointerId !== d.id) return; d.x = e.clientX; d.y = e.clientY; if (!d.on) { if (Math.hypot(d.x - d.x0, d.y - d.y0) < 6) return; start(); } e.preventDefault(); d.ghost.style.transform = `translate(${d.x - d.dx}px,${d.y - d.dy}px) scale(1.06)`; hit(); }, true);
  document.addEventListener('pointerup', (e) => { if (d && !d.busy && e.pointerId === d.id) finish(true); }, true);
  document.addEventListener('pointercancel', (e) => { if (d && !d.busy && e.pointerId === d.id) finish(false); }, true);
  document.addEventListener('click', (e) => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('#rail .rail-btn[data-tool]')) { e.preventDefault(); if (d) return; Shell.closeMore(); railDialog(); } }, true);
})();
