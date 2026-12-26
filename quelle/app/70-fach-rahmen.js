/* ---------- Fachwerkzeuge: stehen nur in der Leiste, wenn die gewählte Klasse das Fach hat ---------- */
/* Fächer der Klasse: aus dem Stundenplan und aus der Mappe. Die Fachnamen aus der Mappe werden gemerkt, damit sie auch bei gesperrter Mappe gelten */
function fachListe(c) {
  const M = Store.get('fach.klassen', {});
  if (Vault.open()) { let neu = false; S.classes.forEach((k) => { const V = Vault.data.classes && Vault.data.classes[k.id], L = V && V.faecher ? V.faecher.map((f) => f.name) : []; if (JSON.stringify(M[k.id] || []) !== JSON.stringify(L)) { M[k.id] = L; neu = true; } }); if (neu) Store.set('fach.klassen', M); }
  return kmPlanFaecher(c).concat(M[c.id] || []);
}
/* an: Klasse hat das Fach. mehr: keine Klasse gewählt oder ihre Fächer sind unbekannt. aus: Klasse ohne dieses Fach */
function fachLage(t) {
  if (!t || !t.fach) return 'an';
  const c = curClass(); if (!c) return 'mehr'; const L = fachListe(c); if (!L.length) return 'mehr';
  const R = FACH_FARBEN.find((f) => f[0] === t.fach)[2]; return L.some((n) => R.test(fachKey(n))) ? 'an' : 'aus';
}
const fachStand = () => Tools.filter((t) => t.fach).map((t) => fachLage(t)).join();
function fachRail(cfg) {
  Tools.filter((t) => t.fach).forEach((t) => {
    const L = fachLage(t); if (L === 'an') return;
    ['main', 'more'].forEach((k) => { cfg[k] = cfg[k].filter((id) => id !== t.id); }); if (L === 'mehr') cfg.more.push(t.id);
  });
  Shell.fachSig = fachStand(); return cfg;
}
/* Beim Umsortieren behalten gerade nicht sichtbare Fachwerkzeuge ihren Platz */
function fachMerk(neu) {
  const alt = Store.get('rail', null) || Shell.RAIL_DEFAULT;
  Tools.filter((t) => t.fach && fachLage(t) !== 'an').forEach((t) => {
    ['main', 'more'].forEach((k) => { neu[k] = neu[k].filter((id) => id !== t.id); });
    const k = (alt.more || []).includes(t.id) ? 'more' : 'main', A = alt[k] || []; let i = A.indexOf(t.id); if (i < 0) return; while (--i >= 0 && !neu[k].includes(A[i])); neu[k].splice(neu[k].indexOf(A[i]) + 1, 0, t.id);
  });
  return neu;
}
['class', 'classes', 'vault', 'lesson', 'data'].forEach((e) => bus.on(e, () => { if (Shell.mainBtns && fachStand() !== Shell.fachSig) Shell.buildRail(); }));

/* Werkzeug mit eigener Seite: views wie bei mtViews, jede Ansicht bekommt (box, Bedienelemente, X) */
function fachTool(o) {
  registerTool({
    id: o.id, name: o.name, short: o.short, icon: o.icon, group: 'tafel', fach: o.fach || null,
    create(root) {
      const X = o.X || {}, bar = h('div', { class: 'mt-ctl' }), box = h('div', { class: 'mt-box mt-' + o.id }), taf = ibtn('aufTafel', 'Auf die Tafel legen', () => mtAufTafel(box), 'mt-taf');
      root.classList.add('mt-tool'); root.append(h('div', { class: 'mt-bar' }, h('b', { class: 'mt-title fa-titel' }, o.name), taf, bar), box);
      const zeig = () => { taf.style.visibility = box.querySelector('.mt-svg') ? '' : 'hidden'; }; new MutationObserver(zeig).observe(box, { childList: true, subtree: true });
      X.start = () => { bar.replaceChildren(); mtViews(o.id, o.views, box, bar, X); }; X.start(); zeig();
      new ResizeObserver(() => { if (X.fit) X.fit(); }).observe(root);
      document.addEventListener('keydown', (e) => { if (X.key && Shell.isActive(this) && !typingTarget(e) && !document.querySelector('.modal')) X.key(e); });
    },
  });
}
/* Antippen auf einer Fläche, die sich auch verschieben und vergrößern lässt: zählt nur ohne Bewegung und mit einem Finger */
function faTipp(svg, fn) {
  let p = null, n = 0; svg.addEventListener('pointerdown', (e) => { n++; p = n === 1 && !e.button ? [e.clientX, e.clientY] : null; });
  svg.addEventListener('pointermove', (e) => { if (p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 9) p = null; });
  const up = (e) => { n = Math.max(0, n - 1); if (p && e.type === 'pointerup') { p = null; fn(e); } }; svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
}
/* Schild aus einer Ablage auf eine Fläche ziehen: over(x, y) beim Ziehen, drop(x, y) liefert true, wenn es passt */
function faZieh(chip, o) {
  chip.style.touchAction = 'none';
  chip.addEventListener('pointerdown', (e) => {
    if (e.button || chip.classList.contains('fort')) return; e.preventDefault(); const r = chip.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, x0 = e.clientX, y0 = e.clientY; let g = null;
    try { chip.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    const mv = (ev) => { if (!g) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; g = chip.cloneNode(true); g.classList.add('fa-geist'); g.classList.remove('an'); g.style.width = r.width + 'px'; document.body.append(g); chip.classList.add('zieht'); } g.style.transform = `translate(${ev.clientX - dx}px,${ev.clientY - dy - (ev.pointerType === 'touch' ? 26 : 0)}px)`; if (o.over) o.over(ev.clientX, ev.clientY); };
    const end = (ev) => {
      chip.removeEventListener('pointermove', mv); chip.removeEventListener('pointerup', end); chip.removeEventListener('pointercancel', end); if (o.over) o.over(null);
      if (!g) { if (ev.type === 'pointerup' && o.tap) o.tap(); return; }
      const gut = ev.type === 'pointerup' && o.drop(ev.clientX, ev.clientY); if (gut || reduceMotion()) { g.remove(); chip.classList.remove('zieht'); return; }
      g.animate([{ transform: g.style.transform }, { transform: `translate(${r.left}px,${r.top}px)` }], { duration: 220, easing: 'ease-out' }).onfinish = () => { g.remove(); chip.classList.remove('zieht'); };
    };
    chip.addEventListener('pointermove', mv); chip.addEventListener('pointerup', end); chip.addEventListener('pointercancel', end);
  });
}
/* Schriftvergleich beim Eintippen: Groß und Klein, Umlaute und ein kleiner Tippfehler stören nicht */
function faGleich(a, b) { const f = (s) => fold(s).replace(/[^a-z0-9]/g, ''), x = f(a), y = f(b); return !!x && (x === y || (y.length > 4 && mtLev(x, y) <= (y.length > 9 ? 2 : 1))); }
const faMisch = (L) => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* Textbreite in Punkten der Zeichenfläche */
function faBreite(t, fs, dick = 650) { _mctx.font = `${dick} ${fs}px ${BFONT}`; return _mctx.measureText(t).width; }
