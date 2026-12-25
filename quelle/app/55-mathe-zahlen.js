/* ---------- Prozentstreifen ---------- */
const MT_UNITS = ['€', 'kg', 'm', 'l', 'Kinder', ''];
function mtProzent(box, bar) {
  const strip = (svg, o) => { /* o: { p, max, top: Text je Anteil, bot: Text je Anteil, col, teile, base } */
    const X = 60, W = 880, Y = 190, H = 110, k = W / o.max, x = X + o.p * k, out = [];
    out.push(sv('rect', { x: X, y: Y, width: W, height: H, rx: 14, fill: 'var(--surface)', stroke: 'var(--line)', 'stroke-width': 2 }), sv('rect', { x: X, y: Y, width: 100 * k, height: H, rx: 14, fill: 'var(--soft)' }), sv('rect', { x: X, y: Y, width: Math.max(0, o.p * k), height: H, rx: 14, fill: o.col || MT_C.a, opacity: 0.85 }));
    for (let i = 1; i < o.teile * (o.max / 100); i++) out.push(mtP(`M${r1(X + (i * W) / (o.teile * (o.max / 100)))} ${Y + 6}v${H - 12}`, { s: 'rgba(120,140,140,.55)', w: 2 }));
    [0, 50, 100].concat(o.max > 100 ? [150] : [], o.max > 150 ? [200] : []).forEach((q) => { const near = Math.abs(q - o.p) * k < 95; if (near && o.show !== false) return; out.push(mtP(`M${X + q * k} ${Y - 8}v8M${X + q * k} ${Y + H}v8`, { s: 'var(--ink2)' }), mtT(X + q * k, Y - 20, q + ' %', { s: 22, f: 'var(--ink2)', w: 500 })); if (o.bot) out.push(mtT(X + q * k, Y + H + 36, o.bot(q), { s: 22, f: 'var(--ink2)', w: 500 })); });
    out.push(mtP(`M${r1(x)} ${Y - 14}V${Y + H + 14}`, { w: 4 })); if (o.show !== false) { out.push(mtT(clamp(x, 80, 920), Y - 26, mtFmt(o.p, 1) + ' %', { s: 34, w: 700 })); if (o.bot) out.push(mtT(clamp(x, 80, 920), Y + H + 46, o.bot(o.p, true), { s: 34, w: 700, f: o.col || MT_C.a })); }
    out.push(mtKnob(x, Y + H / 2, o.col || MT_C.a, 20)); svg.replaceChildren(...out); svg._p = (px) => clamp((px - X) / k, 0, o.max);
  };
  /* Grundaufgabe: zwei Größen eingeben, die dritte ergibt sich; der Griff ändert den Prozentsatz */
  const frei = (el, own) => {
    const st = Object.assign({ G: 80, W: 20, p: 25, such: 'W', u: '€', teile: 10, drei: false, show: true }, Store.get('mathe.prozent', {})), svg = mtStage(1000, 400);
    const f = { G: mtField('Grundwert', st.G, (v) => { if (v > 0) { st.G = v; calc(); } else draw(); }, { tap: () => such('G') }), W: mtField('Prozentwert', st.W, (v) => { if (v >= 0) { st.W = v; calc(); } else draw(); }, { tap: () => such('W') }), p: mtField('Prozentsatz', st.p, (v) => { if (v > 0) { st.p = v; calc(); } else draw(); }, { tap: () => such('p'), unit: '%' }) };
    const drei = h('div', { class: 'mt-drei' });
    const such = (k) => { st.such = k; calc(); };
    const calc = () => { if (st.such === 'W') st.W = (st.G * st.p) / 100; else if (st.such === 'G') st.G = (st.W * 100) / Math.max(st.p, 0.01); else st.p = (st.W / st.G) * 100; draw(); };
    const draw = () => {
      Store.set('mathe.prozent', st); for (const k in f) { f[k].set(st.show || st.such !== k ? st[k] : '?'); f[k].calc(st.such === k); if (k !== 'p') f[k].unit(st.u); }
      const max = st.p > 150 ? 200 : st.p > 100 ? 150 : 100, u = st.u ? ' ' + st.u : ''; strip(svg, { p: Math.min(st.p, 200), max, teile: st.teile, show: st.show, bot: (q) => mtFmt((st.G * q) / 100) + u });
      const row = (a, b, op) => h('div', { class: 'mt-dr' }, h('span', a), h('i', '≙'), h('span', b), h('em', op || '')), one = st.G / 100, z = [['100 %', mtFmt(st.G) + u], ['1 %', mtFmt(one, 4) + u, ': 100'], [mtFmt(st.p, 1) + ' %', mtFmt(st.W) + u, '· ' + mtFmt(st.p, 1)]];
      const zz = st.such === 'W' ? z : st.such === 'G' ? [[mtFmt(st.p, 1) + ' %', mtFmt(st.W) + u], ['1 %', mtFmt(one, 4) + u, ': ' + mtFmt(st.p, 1)], ['100 %', mtFmt(st.G) + u, '· 100']] : [[mtFmt(st.G) + u, '100 %'], ['1' + u, mtFmt(100 / st.G, 4) + ' %', ': ' + mtFmt(st.G)], [mtFmt(st.W) + u, mtFmt(st.p, 1) + ' %', '· ' + mtFmt(st.W)]];
      drei.hidden = !st.drei; drei.replaceChildren(...zz.map((r, i) => { const e = row(...r); if (st.zu && i > 0) { e.classList.add('zu'); e.addEventListener('click', () => e.classList.remove('zu')); } return e; }));
    };
    mtDrag(svg, { grab: () => 1, move: (p) => { let v = svg._p(p[0]); const t = 100 / st.teile, sn = Math.round(v / t) * t; v = Math.abs(v - sn) < 1.2 ? sn : Math.round(v); st.p = Math.max(0, v); if (st.such === 'p') st.W = (st.G * st.p) / 100; else if (st.such === 'W') st.W = (st.G * st.p) / 100; else { if (st.p <= 0) st.p = 1; st.G = (st.W * 100) / st.p; } draw(); } });
    const ub = mtBtn(st.u || 'ohne', (e) => kmMenu(e.currentTarget, MT_UNITS.map((u) => ({ label: u || 'ohne Einheit', check: st.u === u, fn: () => { st.u = u; ub.textContent = u || 'ohne'; draw(); } }))));
    own.append(ub, stepper([2, 4, 5, 10, 20, 100].indexOf(st.teile), 0, 5, (i) => { st.teile = [2, 4, 5, 10, 20, 100][i]; draw(); }, (i) => [2, 4, 5, 10, 20, 100][i] + ' Teile'), (() => { const b = mtBtn('Dreisatz', () => { st.drei = !st.drei; st.zu = st.drei; b.classList.toggle('primary', st.drei); draw(); }, st.drei ? 'primary' : ''); return b; })(), mtEye(st.show, (v) => { st.show = v; draw(); }));
    el.append(h('div', { class: 'mt-fields' }, f.G, f.p, f.W), h('div', { class: 'mt-stage' }, svg), drei); draw();
  };
  /* Rabatt und Aufschlag, auch mehrmals hintereinander */
  const veraend = (el, own) => {
    const st = Object.assign({ G: 120, l: [-20] }, Store.get('mathe.rabatt', {})), svg = mtStage(1000, 420), chips = h('div', { class: 'chips' }), f = mtField('Alter Preis', st.G, (v) => { if (v > 0) st.G = v; draw(); }, { unit: '€' }); let cur = st.l.length - 1;
    const draw = () => {
      Store.set('mathe.rabatt', st); cur = clamp(cur, 0, st.l.length - 1); const vals = [st.G]; st.l.forEach((p) => vals.push(vals[vals.length - 1] * (1 + p / 100)));
      const max = Math.max(...vals) * 1.02, n = vals.length, bh = Math.min(70, 330 / n), gap = 18, out = [];
      vals.forEach((v, i) => { const y = 24 + i * (bh + gap), w = (v / max) * 640, prev = i ? (vals[i - 1] / max) * 640 : 0, sel = i - 1 === cur; if (i) out.push(sv('rect', { x: 40, y, width: Math.max(w, prev), height: bh, rx: 10, fill: st.l[i - 1] < 0 ? 'none' : MT_C.b, opacity: st.l[i - 1] < 0 ? 1 : 0.6, stroke: MT_C.h, 'stroke-dasharray': '6 6', 'stroke-width': 1.5 }));
        out.push(sv('rect', { x: 40, y, width: Math.max(2, Math.min(w, i ? prev : w)), height: bh, rx: 10, fill: i ? (sel ? MT_C.a : '#7FAEE3') : MT_C.h, opacity: 0.9 }), mtT(700, y + bh / 2 + 9, mtFmt(v) + ' €', { a: 'start', s: 28, w: 700 })); if (i) { out.push(mtT(56, y + bh / 2 + 9, (st.l[i - 1] > 0 ? '+' : '') + mtFmt(st.l[i - 1], 1) + ' %', { a: 'start', s: 24, f: '#fff', w: 700 }), mtT(870, y + bh / 2 + 9, '· ' + mtFmt(1 + st.l[i - 1] / 100, 3), { a: 'start', s: 24, f: 'var(--ink2)', w: 500 })); if (sel) out.push(mtKnob(40 + w, y + bh / 2, MT_C.a, 16)); } });
      const ges = (vals[n - 1] / st.G - 1) * 100; svg._k = { max, bh, gap }; svg.replaceChildren(...out); chips.replaceChildren(h('b', { class: 'mt-big' }, 'Insgesamt ' + (ges > 0 ? '+' : '') + mtFmt(ges, 2) + ' %'));
    };
    mtDrag(svg, { grab: (p) => { const k = svg._k, i = Math.floor((p[1] - 24) / (k.bh + k.gap)) - 1; if (i < 0 || i >= st.l.length) return null; cur = i; draw(); return i; }, move: (p, i) => { let b = st.G; for (let j = 0; j < i; j++) b *= 1 + st.l[j] / 100; const v = ((p[0] - 40) / 640) * svg._k.max; st.l[i] = clamp(Math.round((v / b - 1) * 100), -90, 100); draw(); } });
    own.append(mtBtn('Rabatt', () => { if (st.l.length < 4) { st.l.push(-10); cur = st.l.length - 1; draw(); } }), mtBtn('Aufschlag', () => { if (st.l.length < 4) { st.l.push(10); cur = st.l.length - 1; draw(); } }), mtBtn('MwSt 19 %', () => { if (st.l.length < 4) { st.l.push(19); cur = st.l.length - 1; draw(); } }), ibtn('trash', 'Letzten Schritt entfernen', () => { if (st.l.length > 1) st.l.pop(); else st.l = [-20]; draw(); }));
    el.append(h('div', { class: 'mt-fields' }, f, chips), h('div', { class: 'mt-stage' }, svg)); draw();
  };
  const zins = (el, own) => {
    const st = Object.assign({ K: 1000, p: 3, n: 10, t: 'j', zz: true }, Store.get('mathe.zins', {})), svg = mtStage(1000, 400), big = h('b', { class: 'mt-big' }), sl = h('div'); let hit = -1;
    const U = { j: ['Jahre', 30, 1], m: ['Monate', 12, 12], d: ['Tage', 360, 360] };
    const draw = () => {
      Store.set('mathe.zins', st); const out = [], e = (k) => (st.t === 'j' ? (st.zz ? st.K * Math.pow(1 + st.p / 100, k) : st.K * (1 + (st.p / 100) * k)) : st.K * (1 + (st.p / 100) * (k / U[st.t][2])));
      if (st.t === 'j') { const max = e(st.n) || 1, w = 900 / (st.n + 1); for (let k = 0; k <= st.n; k++) { const v = e(k), H = (v / max) * 270, h0 = (st.K / max) * 270, x = 50 + k * w; out.push(sv('rect', { x: r1(x + w * 0.1), y: r1(330 - h0), width: r1(w * 0.8), height: r1(h0), rx: 4, fill: MT_C.a, opacity: hit === k ? 1 : 0.8 }), sv('rect', { x: r1(x + w * 0.1), y: r1(330 - H), width: r1(w * 0.8), height: r1(H - h0), rx: 4, fill: MT_C.c })); if (st.n < 16 || k % 5 === 0) out.push(mtT(x + w / 2, 360, k, { s: 18, w: 500, f: 'var(--ink2)' })); }
        const k = hit >= 0 && hit <= st.n ? hit : st.n; out.push(mtT(clamp(50 + k * w + w / 2, 120, 900), 330 - (e(k) / max) * 270 - 14, mtFmt(e(k)) + ' €', { s: 26, w: 700 })); big.textContent = 'Zinsen: ' + mtFmt(e(k) - st.K) + ' €'; }
      else { const z = e(st.n) - st.K, full = (st.K * st.p) / 100, w = (st.n / U[st.t][1]) * 880; out.push(sv('rect', { x: 60, y: 130, width: 880, height: 100, rx: 14, fill: 'var(--soft)' }), sv('rect', { x: 60, y: 130, width: r1(w), height: 100, rx: 14, fill: MT_C.c, opacity: 0.85 }), mtKnob(60 + w, 180, MT_C.c, 20), mtT(clamp(60 + w, 90, 900), 112, st.n + ' ' + U[st.t][0], { s: 30, w: 700 }), mtT(clamp(60 + w, 90, 900), 276, mtFmt(z) + ' €', { s: 34, w: 700, f: MT_C.c }), mtT(940, 320, '1 Jahr: ' + mtFmt(full) + ' €', { a: 'end', f: 'var(--ink2)', w: 500 })); big.textContent = 'Zinsen: ' + mtFmt(z) + ' €'; }
      svg.replaceChildren(...out);
    };
    const slide = () => { st.n = clamp(st.n, 1, U[st.t][1]); sl.replaceChildren(mtSlider(U[st.t][0], st.n, 1, U[st.t][1], 1, (v) => { st.n = v; hit = -1; draw(); })); };
    mtDrag(svg, { grab: (p) => { if (st.t === 'j') { hit = clamp(Math.floor((p[0] - 50) / (900 / (st.n + 1))), 0, st.n); draw(); } return 1; }, move: (p) => { if (st.t === 'j') hit = clamp(Math.floor((p[0] - 50) / (900 / (st.n + 1))), 0, st.n); else { st.n = clamp(Math.round(((p[0] - 60) / 880) * U[st.t][1]), 1, U[st.t][1]); slide(); } draw(); } });
    const zz = toggle('Zinseszins', st.zz, (v) => { st.zz = v; draw(); });
    own.append(zz, seg([['j', 'Jahre'], ['m', 'Monate'], ['d', 'Tage']], st.t, (v) => { st.t = v; zz.style.visibility = v === 'j' ? '' : 'hidden'; hit = -1; slide(); draw(); })); zz.style.visibility = st.t === 'j' ? '' : 'hidden';
    el.append(h('div', { class: 'mt-fields' }, mtField('Kapital', st.K, (v) => { if (v > 0) st.K = v; draw(); }, { unit: '€' }), mtField('Zinssatz', st.p, (v) => { if (v >= 0) st.p = v; draw(); }, { unit: '%' }), sl, big), h('div', { class: 'mt-stage' }, svg)); slide(); draw();
  };
  const ueben = (el, own) => {
    const svg = mtStage(1000, 400); let D = null, hilf = false;
    const make = (lv) => {
      const p = mtPick(lv === 1 ? [10, 20, 25, 50] : lv === 2 ? [5, 15, 30, 40, 60, 75, 80] : [3, 7, 12, 19, 35, 45, 65, 120]), G = mtPick(lv === 1 ? [20, 40, 60, 80, 100, 200, 400] : lv === 2 ? [60, 120, 160, 240, 300, 500] : [150, 250, 350, 420, 640, 850]), W = (G * p) / 100, k = lv === 1 ? mtPick(['W', 'W', 'p']) : mtPick(['W', 'p', 'G', 'neu', 'plus'].concat(lv === 3 ? ['alt', 'zins'] : []));
      const w = mtFmt(W), g = mtFmt(G); D = { G, p, u: '€' }; const pr = Math.min(p, 60);
      if (k === 'W') return mtPick([() => ({ q: `Ein Helm kostet ${g} €. Du bekommst ${p} % davon zurück. Wie viel ist das?`, a: W, unit: '€' }), () => { D.u = 'Kinder'; if (W % 1) { D.u = '€'; return { q: `Berechne ${p} % von ${g} €.`, a: W, unit: '€' }; } return { q: `${g} Kinder gehen zur Schule, ${p} % kommen mit dem Bus. Wie viele sind das?`, a: W, unit: 'Kinder' }; }, () => ({ q: `Berechne ${p} % von ${g} €.`, a: W, unit: '€' })])();
      if (k === 'p') return { q: `Von ${g} € wurden ${w} € ausgegeben. Wie viel Prozent sind das?`, a: p, unit: '%' };
      if (k === 'G') return { q: `${p} % sind ${w} €. Wie viel sind 100 %?`, a: G, unit: '€' };
      if (k === 'neu') { D.p = 100 - pr; return { q: `Eine Jacke kostet ${g} €. Es gibt ${pr} % Rabatt. Was kostet sie jetzt?`, a: G * (1 - pr / 100), unit: '€' }; }
      if (k === 'plus') { D.p = 100 + pr; return { q: `Der Preis von ${g} € steigt um ${pr} %. Wie hoch ist er dann?`, a: G * (1 + pr / 100), unit: '€' }; }
      if (k === 'alt') { D.p = 100 - pr; return { q: `Nach ${pr} % Rabatt kostet ein Rad ${mtFmt(G * (1 - pr / 100))} €. Wie teuer war es vorher?`, a: G, unit: '€' }; }
      const m = mtPick([3, 4, 6, 9]), z = mtPick([2, 3, 4, 5]); D.p = z; D.G = G * 10; return { q: `${mtFmt(G * 10)} € werden zu ${z} % angelegt. Wie viel Zinsen gibt es nach ${m} Monaten?`, a: (G * 10 * z * m) / 1200, unit: '€', sol: mtFmt((G * 10 * z * m) / 1200) + ' €' };
    };
    let my = 50; const draw = (show) => strip(svg, { p: show ? D.p : my, max: D.p > 100 ? 150 : 100, teile: 10, show: true, bot: show || hilf ? (q) => mtFmt((D.G * q) / 100) + ' ' + D.u : null, col: show ? MT_C.c : MT_C.a });
    let shown = false; mtDrag(svg, { grab: () => (shown ? null : 1), move: (p) => { my = Math.round(svg._p(p[0])); draw(false); } });
    const qz = mtQuiz('prozent', make, { onnew: () => { shown = false; my = 50; draw(false); }, show: () => { shown = true; draw(true); } });
    own.append(toggle('Werte am Streifen', hilf, (v) => { hilf = v; if (!shown) draw(false); })); el.append(h('div', { class: 'mt-stage' }, svg), qz);
  };
  return mtViews('prozent', [['frei', 'Grundaufgabe', frei], ['ver', 'Rabatt', veraend], ['zins', 'Zinsen', zins], ['ueb', 'Üben', ueben]], box, bar);
}
MATHE.add({ id: 'prozent', name: 'Prozentstreifen', icon: 'mProzent', make: mtProzent });

/* ---------- Brüche: Kreis, Streifen, Rechteck ---------- */
/* Figur mit n Teilen, on = Menge gefärbter Teile; liefert Elemente, Teile tragen data-t */
function mtBruchFig(form, x, y, w, hh, n, on, col) {
  const out = [], seg1 = (el, i) => { el.setAttribute('data-t', i); el.setAttribute('fill', on.has(i) ? col : 'var(--surface)'); el.setAttribute('stroke', 'var(--ink2)'); el.setAttribute('stroke-width', 2); out.push(el); };
  if (form === 'k') { const r = Math.min(w, hh) / 2, cx = x + w / 2, cy = y + hh / 2; for (let i = 0; i < n; i++) { const a = -Math.PI / 2; seg1(sv('path', { d: mtSector(cx, cy, r, a + (i * 2 * Math.PI) / n, a + ((i + 1) * 2 * Math.PI) / n) }), i); } } else if (form === 's') { for (let i = 0; i < n; i++) seg1(sv('rect', { x: r1(x + (i * w) / n), y, width: r1(w / n), height: hh }), i); } else { let c = Math.ceil(Math.sqrt(n)); while (n % c) c++; const rr = n / c; for (let i = 0; i < n; i++) seg1(sv('rect', { x: r1(x + ((i % c) * w) / c), y: r1(y + (Math.floor(i / c) * hh) / rr), width: r1(w / c), height: r1(hh / rr) }), i); }
  return out;
}
const mtSet = (z) => new Set(Array.from({ length: z }, (_, i) => i));
function mtBruch(box, bar) {
  const frei = (el, own) => {
    const st = Object.assign({ form: 'k', l: [{ n: 2, on: [0] }, { n: 4, on: [0, 1] }] }, Store.get('mathe.bruch', {})), wrap = h('div', { class: 'br-cards' }); let paint = null;
    const val = (b) => b.on.length / b.n;
    /* Zähler: der nächste freie Teil wird gefärbt oder der letzte entfernt; über 1 kommen weitere Ganze dazu (höchstens 3).
       Nenner: die Anzahl gefärbter Teile bleibt gleich */
    const setZ = (b, z) => { z = clamp(z, 0, 3 * b.n); const S = new Set(b.on); for (let q = 0; S.size < z; q++) S.add(q); const L = [...S].sort((x, y) => x - y); b.on = L.slice(0, z); draw(); };
    const setN = (b, n) => { n = clamp(n, 1, 48); const z = Math.min(b.on.length, 3 * n); if (n !== b.n && (b.on.length > z || b.on.some((q) => q >= Math.min(n, b.n)))) b.on = [...mtSet(z)]; b.n = n; draw(); };
    const zeile = (b, art, c, wert, set) => { const inp = h('input', { class: 'br-in', inputmode: 'numeric', autocomplete: 'off', value: wert, 'aria-label': art, style: `color:${c}`, onfocus: () => inp.select(), onkeydown: (e) => { if (e.key === 'Enter') inp.blur(); if (e.key === 'ArrowUp') set(wert + 1); if (e.key === 'ArrowDown') set(wert - 1); }, onchange: () => { const v = parseInt(inp.value, 10); if (isFinite(v)) set(v); else draw(); } }); return h('div', { class: 'br-row' }, ibtn('minus', art + ' kleiner', () => set(wert - 1)), inp, ibtn('plus', art + ' größer', () => set(wert + 1))); };
    const ganz = (b) => clamp(Math.floor(Math.max(0, ...b.on) / b.n) + 1, 1, 3), breit = (b) => (st.form === 's' ? 1 : [1, 1.45, 1.75][ganz(b) - 1]);
    const draw = () => { Store.set('mathe.bruch', st); wrap.style.setProperty('--k', Math.min(1, 3.2 / st.l.reduce((a, b) => a + breit(b), 0)).toFixed(3)); wrap.replaceChildren(...st.l.flatMap((b, i) => {
      const c = MT_COLS[i % 8], wide = st.form === 's', ganze = ganz(b), W = wide ? 320 : 220, H = wide ? 84 : 220, all = wide ? [W, H * ganze] : [W * ganze, H], svg = sv('svg', { viewBox: `0 0 ${all[0]} ${all[1]}`, class: 'br-svg', style: `--u:${breit(b)}` });
      for (let g = 0; g < ganze; g++) mtBruchFig(st.form, 6 + (wide ? 0 : g * W), 6 + (wide ? g * H : 0), W - 12, H - 12, b.n, new Set(b.on.filter((q) => q >= g * b.n && q < (g + 1) * b.n).map((q) => q - g * b.n)), c).forEach((e) => { e.setAttribute('data-t', +e.getAttribute('data-t') + g * b.n); svg.append(e); });
      const tog = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY), k = t && svg.contains(t) ? t.getAttribute('data-t') : null; if (k == null) return; const j = +k, has = b.on.includes(j); if (paint == null) paint = !has; if (paint !== has) { b.on = paint ? b.on.concat(j) : b.on.filter((q) => q !== j); t.setAttribute('fill', paint ? c : 'var(--surface)'); lab(); } };
      svg.addEventListener('pointerdown', (e) => { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); paint = null; try { svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } tog(e); const mv = (m) => tog(m), up = () => { svg.removeEventListener('pointermove', mv); svg.removeEventListener('pointerup', up); svg.removeEventListener('pointercancel', up); draw(); }; svg.addEventListener('pointermove', mv); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up); }); svg.style.touchAction = 'none';
      const zz = zeile(b, 'Zähler', c, b.on.length, (v) => setZ(b, v)), sm = h('small'), lab = () => { const z = b.on.length, g = Math.floor(z / b.n); zz.children[1].value = z; sm.replaceChildren(...(g && z % b.n ? ['= ' + g + ' ', mtFracEl(z % b.n, b.n), ' '] : []), '= ' + mtFmt(z / b.n, 3) + ' = ' + mtFmt((z / b.n) * 100, 1) + ' %'); }; lab();
      const mul = (k) => { const z = b.on.length; b.n *= k; b.on = [...mtSet(z * k)]; draw(); }, div = (k) => { const z = b.on.length; b.n /= k; b.on = [...mtSet(z / k)]; draw(); }, g = mtGcd(b.on.length || b.n, b.n);
      const sign = i ? h('div', { class: 'br-s' }, Math.abs(val(st.l[i - 1]) - val(b)) < 1e-9 ? '=' : val(st.l[i - 1]) < val(b) ? '<' : '>') : null;
      return [sign, h('section', { class: 'br-card' }, svg, h('div', { class: 'br-l', style: `--c:${c}` }, zz, zeile(b, 'Nenner', c, b.n, (v) => setN(b, v))), sm, h('div', { class: 'br-row' }, [2, 3].map((k) => { const x = mtBtn('· ' + k, () => mul(k)); x.disabled = b.n * k > 48; return x; }), (() => { const p = [2, 3, 5, 7].find((q) => g % q === 0) || 0, x = mtBtn(p ? ': ' + p : 'gekürzt', () => div(p)); x.disabled = !p || g < 2; return x; })()))];
    }).filter(Boolean)); };
    own.append(seg([['k', 'Kreis'], ['s', 'Streifen'], ['r', 'Rechteck']], st.form, (v) => { st.form = v; draw(); }), ibtn('minus', 'Bruch entfernen', () => { if (st.l.length > 1) { st.l.pop(); draw(); } }), ibtn('plus', 'Bruch dazu', () => { if (st.l.length < 4) { st.l.push({ n: mtRnd(3, 8), on: [0] }); draw(); } })); el.append(wrap); draw();
  };
  /* Rechnen: beide Brüche einstellen, die Schritte einzeln aufdecken */
  const rechnen = (el, own) => {
    const st = Object.assign({ a: [1, 2], b: [1, 3], op: '+' }, Store.get('mathe.bruchr', {})), svg = mtStage(1000, 330), line = h('div', { class: 'mt-term br-term' }), pick = h('div', { class: 'mt-fields' }); let k = 0;
    const F = (z, n) => mtFracEl(z, n), steps = () => { const [a, b] = [st.a, st.b], l = [[F(...a), ' ', { '+': '+', '-': '−', '*': '·', ':': ':' }[st.op], ' ', F(...b)]]; let z, n;
      if (st.op === '+' || st.op === '-') { const m = mtLcm(a[1], b[1]), x = (a[0] * m) / a[1], y = (b[0] * m) / b[1]; if (a[1] !== b[1]) l.push([F(x, m), st.op === '+' ? ' + ' : ' − ', F(y, m)]); z = st.op === '+' ? x + y : x - y; n = m; } else { const c = st.op === ':' ? [b[1], b[0]] : b; if (st.op === ':') l.push([F(...a), ' · ', F(...c)]); l.push([F(a[0] + ' · ' + c[0], a[1] + ' · ' + c[1])]); z = a[0] * c[0]; n = a[1] * c[1]; }
      l.push([F(z, n)]); const g = mtGcd(z, n); if (g > 1) l.push([n / g === 1 ? mtFmt(z / g) : F(z / g, n / g)]); const zz = z / g, nn = n / g; if (Math.abs(zz) > nn && nn > 1) l.push([(zz < 0 ? '−' : '') + Math.floor(Math.abs(zz) / nn) + ' ', F(Math.abs(zz) % nn, nn)]); return l; };
    const draw = () => { Store.set('mathe.bruchr', st); const S = steps(); k = Math.min(k, S.length - 1); line.replaceChildren(...S.slice(0, k + 1).flatMap((s, i) => [i ? h('i', '=') : null, h('span', { class: 'br-st' }, s)]).filter(Boolean)); nx.disabled = k >= S.length - 1; bk.disabled = !k;
      const [a, b] = [st.a, st.b], out = [];
      if (st.op === '*') { const w = 420, H = 280, x0 = 290, y0 = 20; for (let i = 0; i < a[1]; i++) for (let j = 0; j < b[1]; j++) { const A = i < a[0], Bb = j < b[0]; out.push(sv('rect', { x: r1(x0 + (i * w) / a[1]), y: r1(y0 + (j * H) / b[1]), width: r1(w / a[1]), height: r1(H / b[1]), fill: A && Bb && k ? MT_C.e : A ? MT_C.a : Bb ? MT_C.b : 'var(--surface)', opacity: A && Bb && k ? 0.95 : A || Bb ? 0.55 : 1, stroke: 'var(--ink2)', 'stroke-width': 1.5 })); } } else {
        const m = st.op === ':' ? 0 : mtLcm(a[1], b[1]), fine = k > 0 && m, na = fine ? m : a[1], nb = fine ? m : b[1], za = (a[0] * na) / a[1], zb = (b[0] * nb) / b[1], W = 420, bars = (x, y, z, n, c, w = W) => { const u = Math.max(1, Math.ceil(z / n)); for (let i = 0; i < u; i++) out.push(...mtBruchFig('s', x, y + i * 66, w, 56, n, mtSet(clamp(z - i * n, 0, n)), c)); };
        if (st.op === ':') { bars(40, 40, a[0], a[1], MT_C.a, 440); bars(40, 170, b[0], b[1], MT_C.b, 440); if (k) out.push(mtT(740, 150, 'passt ' + mtFmt((a[0] * b[1]) / (a[1] * b[0]), 2) + '-mal', { s: 34, w: 700 })); } else { bars(30, 30, za, na, MT_C.a); bars(550, 30, zb, nb, MT_C.b); out.push(mtT(500, 68, st.op === '+' ? '+' : '−', { s: 40 })); if (k >= steps().findIndex((s, i) => i > 0 && s.length === 1)) { const z = st.op === '+' ? za + zb : za - zb; if (z >= 0 && fine) bars(290, 180, z, m, MT_C.e); else if (z >= 0) bars(290, 180, z, na, MT_C.e); } } }
      svg.replaceChildren(...out); };
    const ctl = (key, c) => h('div', { class: 'br-ctl', style: `--c:${c}` }, [0, 1].map((i) => stepper(st[key][i], 1, 12, (v) => { st[key][i] = v; k = 0; draw(); })));
    const nx = ibtn('right', 'Nächster Schritt', () => { k++; draw(); }, 'strong'), bk = ibtn('left', 'Schritt zurück', () => { k--; draw(); });
    const build = () => pick.replaceChildren(ctl('a', MT_C.a), ops, ctl('b', MT_C.b)), ops = seg([['+', '+'], ['-', '−'], ['*', '·'], [':', ':']], st.op, (v) => { st.op = v; k = 0; draw(); }); ops.classList.add('sr-ops');
    own.append(ibtn('shuffle', 'Neue Aufgabe', () => { st.a = [mtRnd(1, 5), mtRnd(2, 8)]; st.b = [mtRnd(1, 4), mtRnd(2, 8)]; if (st.op === '-' && st.a[0] / st.a[1] < st.b[0] / st.b[1]) [st.a, st.b] = [st.b, st.a]; k = 0; build(); draw(); }));
    el.append(pick, h('div', { class: 'mt-stage' }, svg), h('div', { class: 'mt-foot' }, line, h('div', { class: 'bd-group' }, bk, nx))); build(); draw();
  };
  const ueben = (el) => {
    const svg = mtStage(1000, 380); let on = new Set(), D = null;
    const draw = () => { if (!D) return; svg.replaceChildren(...D.figs.flatMap((f, i) => mtBruchFig(f.form, ...f.r, f.n, f.live ? on : f.on, f.c || MT_C.a))); };
    mtDrag(svg, { grab: (p, e) => { const f = D.figs.find((x) => x.live); if (!f || D.end) return null; const t = document.elementFromPoint(e.clientX, e.clientY), i = t && t.getAttribute('data-t'); if (i == null) return null; if (on.has(+i)) on.delete(+i); else on.add(+i); draw(); return null; } });
    const make = (lv) => { on = new Set(); const form = mtPick(['k', 's', 'r']), R = form === 's' ? [150, 120, 700, 140] : [330, 20, 340, 340], n = mtRnd(3, [6, 10, 12][lv - 1]), z = mtRnd(1, n - 1), typ = mtPick(lv === 1 ? ['lies', 'faerb'] : lv === 2 ? ['lies', 'faerbk', 'vergl', 'kuerz'] : ['faerbk', 'vergl', 'plus', 'mal', 'dez']);
      const two = (a, b) => [{ form: 's', r: [60, 60, 400, 100], n: a[1], on: mtSet(a[0]) }, { form: 's', r: [540, 60, 400, 100], n: b[1], on: mtSet(b[0]), c: MT_C.b }], fo = (v, raw) => /\//.test(raw) || Number.isInteger(v);
      if (typ === 'lies') { D = { figs: [{ form, r: R, n, on: mtSet(z) }] }; return { q: 'Welcher Bruch ist gefärbt?', a: z / n, text: true, ok: (v) => Math.abs(mtVal(v) - z / n) < 1e-6, sol: mtFracEl(z, n) }; }
      if (typ === 'faerb') { D = { figs: [{ form, r: R, n, live: true }] }; return { q: ['Färbe ', mtFracEl(z, n)], get: () => on.size, a: z, sol: z + ' Teile', show: () => { D.end = true; on = mtSet(z); draw(); } }; }
      if (typ === 'faerbk') { const N = mtRnd(2, 6), Z = mtRnd(1, N - 1), f = mtRnd(2, N > 4 ? 2 : 3); D = { figs: [{ form, r: R, n: N * f, live: true }] }; return { q: ['Färbe ', mtFracEl(Z, N)], get: () => on.size, a: Z * f, sol: mtFracEl(Z * f, N * f), show: () => { D.end = true; on = mtSet(Z * f); draw(); } }; }
      if (typ === 'vergl') { const a = [mtRnd(1, 7), mtRnd(3, 9)], b = [mtRnd(1, 7), mtRnd(3, 9)]; a[0] = Math.min(a[0], a[1] - 1); b[0] = Math.min(b[0], b[1] - 1); const s = a[0] * b[1] - b[0] * a[1]; D = { figs: [] }; return { q: [mtFracEl(...a), ' oder ', mtFracEl(...b), ': Welches Zeichen passt dazwischen?'], choices: ['<', '=', '>'], a: s < 0 ? '<' : s > 0 ? '>' : '=', show: () => { D.figs = two(a, b); draw(); } }; }
      if (typ === 'kuerz') { const N = mtRnd(2, 7), Z = mtRnd(1, N - 1), g0 = mtGcd(Z, N), f = mtRnd(2, 6), zz = (Z / g0) * f, nn = (N / g0) * f; D = { figs: nn > 24 ? [] : [{ form: 's', r: [150, 120, 700, 140], n: nn, on: mtSet(zz) }] }; return { q: ['Kürze ', mtFracEl(zz, nn), ' vollständig.'], text: true, ok: (v) => { const m = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(v); return !!m && +m[1] === Z / g0 && +m[2] === N / g0; }, a: '', sol: mtFracEl(Z / g0, N / g0) }; }
      if (typ === 'dez') { const N = mtPick([4, 5, 8, 10, 20, 25]), Z = mtRnd(1, N - 1); D = { figs: [] }; return { q: ['Schreibe ', mtFracEl(Z, N), ' als Dezimalzahl.'], a: Z / N, tol: 1e-6, text: true, ok: (v) => !/\//.test(v) && Math.abs(mtVal(v) - Z / N) < 1e-6, sol: mtFmt(Z / N, 4) }; }
      const a = [mtRnd(1, 5), mtRnd(2, 6)], b = [mtRnd(1, 5), mtRnd(2, 6)]; a[0] = Math.min(a[0], a[1] - 1); b[0] = Math.min(b[0], b[1] - 1); const m = typ === 'mal', Z = m ? a[0] * b[0] : a[0] * b[1] + b[0] * a[1], N = a[1] * b[1], g1 = mtGcd(Z, N); D = { figs: m ? [] : two(a, b) }; return { q: ['Berechne ', mtFracEl(...a), m ? ' · ' : ' + ', mtFracEl(...b)], text: true, a: Z / N, ok: (v) => fo(mtVal(v), v) && Math.abs(mtVal(v) - Z / N) < 1e-6, sol: N / g1 === 1 ? String(Z / g1) : mtFracEl(Z / g1, N / g1) }; };
    el.append(h('div', { class: 'mt-stage' }, svg), mtQuiz('bruch', make, { onnew: () => draw() })); draw();
  };
  return mtViews('bruch', [['frei', 'Vergleichen', frei], ['rech', 'Rechnen', rechnen], ['ueb', 'Üben', ueben]], box, bar);
}
MATHE.add({ id: 'bruch', name: 'Brüche', icon: 'mBruch', make: mtBruch });

/* ---------- Maßeinheiten ---------- */
/* Faktor zur kleinsten Einheit, dazu ein Vergleich aus dem Alltag */
const MT_EIN = {
  l: { name: 'Länge', st: 1, e: [['km', 1e6, '10 Minuten zu Fuß'], ['m', 1000, 'ein großer Schritt'], ['dm', 100, 'eine Handbreite'], ['cm', 10, 'ein Fingernagel breit'], ['mm', 1, 'ein Cent-Stück dick']] },
  a: { name: 'Fläche', st: 2, e: [['km²', 1e12, 'ein kleines Dorf'], ['ha', 1e10, 'ein Fußballfeld'], ['a', 1e8, 'zwei Klassenräume'], ['m²', 1e6, 'eine Tischplatte'], ['dm²', 1e4, 'eine Handfläche'], ['cm²', 100, 'ein Fingernagel'], ['mm²', 1, 'ein Stecknadelkopf']] },
  v: { name: 'Volumen', st: 3, e: [['m³', 1e9, 'eine große Kiste'], ['dm³ = l', 1e6, 'eine Milchpackung'], ['cm³ = ml', 1000, 'ein Würfelzucker'], ['mm³', 1, 'ein Sandkorn']] },
  g: { name: 'Gewicht', st: 3, e: [['t', 1e9, 'ein Kleinwagen'], ['kg', 1e6, 'eine Packung Mehl'], ['g', 1000, 'eine Büroklammer'], ['mg', 1, 'ein Sandkorn']] },
  z: { name: 'Zeit', st: 0, e: [['d', 86400, 'einmal schlafen und wach sein'], ['h', 3600, 'etwas mehr als eine Schulstunde'], ['min', 60, '60 langsame Schritte'], ['s', 1, 'ein Herzschlag']] },
};
function mtEinheit(box, bar) {
  const own1 = (e) => e.split(' = ')[0], zahl = (v) => { if (v !== 0 && Math.abs(v) < 1e-6) { const p = Math.floor(Math.log10(v)); return mtFmt(v / Math.pow(10, p), 3) + ' · 10' + String(p).replace(/./g, (c) => ({ '-': '⁻' }[c] || '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])); } return mtFmt(+v.toPrecision(12), 9); };
  /* Gemeinsamer Stand von Umrechnen und Stellentafel: Größe g, Zahl v, von Einheit u in Einheit w */
  const lade = () => { const st = Object.assign({ g: 'a', v: '3,5', u: 3, w: 5, z: true }, Store.get('mathe.einheit', {})), n = MT_EIN[st.g].e.length; st.u = clamp(st.u, 0, n - 1); st.w = clamp(st.w, 0, n - 1); if (st.w === st.u) st.w = st.u ? st.u - 1 : 1; return st; };
  const START = { l: ['2,4', 1, 3], a: ['3,5', 3, 5], v: ['1,5', 1, 2], g: ['2,75', 1, 2], z: ['1,5', 1, 2] };
  /* Eingabe, die mit der Zahl mitwächst */
  const eingabe = (st, draw) => { const inp = h('input', { class: 'inp eh-in', inputmode: 'text', autocomplete: 'off', 'aria-label': 'Zahl' }), breit = () => { inp.style.width = Math.max(3, inp.value.length) + 2 + 'ch'; }, ok = () => { const v = mtVal(inp.value); if (isFinite(v) && v >= 0) st.v = /[/√]/.test(inp.value) ? zahl(v).replace(/\u202f/g, '') : inp.value.trim().replace('.', ','); draw(); }; inp.addEventListener('input', () => { breit(); const v = mtVal(inp.value); if (isFinite(v) && v >= 0 && !/[/√]/.test(inp.value)) { st.v = inp.value.trim().replace('.', ','); draw(true); } }); inp.addEventListener('change', ok); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); }); inp.addEventListener('focus', () => inp.select()); return { inp, set: () => { inp.value = st.v; breit(); } }; };
  const einh = (st, k, draw) => { const b = h('button', { type: 'button', class: 'eh-ein', 'aria-label': k === 'u' ? 'Von Einheit' : 'In Einheit', onclick: () => kmMenu(b, MT_EIN[st.g].e.map((e, i) => ({ label: e[0], check: i === st[k], fn: () => { const o = k === 'u' ? 'w' : 'u'; if (st[o] === i) st[o] = st[k]; st[k] = i; draw(); } }))) }); return b; };
  const groessen = (st, draw) => seg(Object.entries(MT_EIN).map(([k, g]) => [k, g.name]), st.g, (v) => { st.g = v; [st.v, st.u, st.w] = START[v]; draw(); });
  /* Umrechnungstreppe: von Stufe zu Stufe wird mal oder geteilt gerechnet */
  const frei = (el, own) => {
    const st = lade(), svg = mtStage(1000, 430), foot = h('div', { class: 'eh-weg' }), wie = h('span', { class: 'eh-wie' }), erg = h('b', { class: 'eh-erg' }), I = eingabe(st, (tippt) => draw(tippt)), bu = einh(st, 'u', () => draw()), bw = einh(st, 'w', () => draw()); let L = [];
    const draw = (tippt) => {
      Store.set('mathe.einheit', st); const E = MT_EIN[st.g].e, n = E.length, base = mtVal(st.v) * E[st.u][1], w = (i) => base / E[i][1], d = Math.sign(st.w - st.u), auf = (i) => (i - st.u) * d >= 0 && (st.w - i) * d >= 0; if (tippt !== true) I.set();
      bu.replaceChildren(own1(E[st.u][0]), icon('down', 16)); bw.replaceChildren(own1(E[st.w][0]), icon('down', 16)); erg.textContent = st.z ? zahl(w(st.w)) : '?';
      const B = Math.min(196, 984 / n), X = (1000 - B * n) / 2, Y = (i) => 128 + (i * 150) / (n - 1), out = []; L = E.map((_, i) => [X + i * B, X + (i + 1) * B]);
      E.forEach((e, i) => { const x = X + i * B, y = Y(i), an = auf(i), c = i === st.u ? MT_C.a : i === st.w ? MT_C.b : null, t = zahl(w(i)), sub = e[0].split(' = ')[1], fs = Math.min(27, (B - 14) / (t.length * 0.56));
        out.push(sv('path', { d: `M${r1(x + 3)} 424V${r1(y + 14)}q0 -14 14 -14H${r1(x + B - 17)}q14 0 14 14V424Z`, fill: c || 'var(--surface)', stroke: an && !c ? MT_C.a : 'none', 'stroke-width': 2.5, 'data-e': i, style: 'cursor:pointer' }), mtT(x + B / 2, y + 48, own1(e[0]), { s: 34, w: 700, f: c ? '#fff' : 'currentColor' }));
        if (sub) out.push(mtT(x + B / 2, y + 76, '= ' + sub, { s: 21, w: 600, f: c ? '#fff' : 'var(--ink2)' })); if (an) out.push(mtT(x + B / 2, y + 116, st.z || i === st.u ? t : '?', { s: r1(fs), w: 700, f: c ? '#fff' : 'currentColor' })); });
      /* Bögen mit dem Faktor zwischen zwei Stufen */
      for (let i = 0; i < n - 1; i++) { const an = auf(i) && auf(i + 1), hoch = d < 0 && an, f = E[i][1] / E[i + 1][1], a = [X + (i + 0.5) * B + 10, Y(i) - 8], b = [X + (i + 1.5) * B - 10, Y(i + 1) - 8], m = [(a[0] + b[0]) / 2, Y(i) - 86], z = hoch ? a : b, v = Math.atan2(z[1] - m[1], z[0] - m[0]), sp = (q) => `${r1(z[0] - 15 * Math.cos(v + q))} ${r1(z[1] - 15 * Math.sin(v + q))}`, col = an ? MT_C.c : 'var(--ink2)'; const g = sv('g', { opacity: an ? 1 : 0.38 }, mtP(`M${r1(a[0])} ${r1(a[1])}Q${r1(m[0])} ${r1(m[1])} ${r1(b[0])} ${r1(b[1])}`, { s: col, w: an ? 5 : 3 }), mtP(`M${sp(0.5)}L${r1(z[0])} ${r1(z[1])}L${sp(-0.5)}`, { s: col, w: an ? 5 : 3 }), mtT(m[0], m[1] + 26, (hoch ? ': ' : '· ') + mtFmt(f, 0), { s: n > 5 ? 23 : 27, w: 700, f: col })); g.style.pointerEvents = 'none'; out.push(g); }
      out.forEach((e) => { if (e.tagName === 'text') e.style.pointerEvents = 'none'; }); svg.replaceChildren(...out);
      const W = [zahl(w(st.u)) + ' ' + own1(E[st.u][0])]; for (let i = st.u; i !== st.w; i += d) { const f = E[Math.min(i, i + d)][1] / E[Math.max(i, i + d)][1]; W[W.length - 1] += (d > 0 ? '  · ' : '  : ') + mtFmt(f, 0); W.push('= ' + zahl(w(i + d)) + ' ' + own1(E[i + d][0])); } foot.replaceChildren(...(st.z ? W : W.slice(0, 1)).map((t) => h('span', t))); wie.textContent = '1 ' + own1(E[st.u][0]) + ': ' + E[st.u][2];
    };
    /* Stufe antippen = Zieleinheit; von einer Stufe zur anderen ziehen = von und in */
    const bei = (p) => { const i = L.findIndex((q) => p[0] >= q[0] && p[0] < q[1]); return p[1] > 100 && i >= 0 ? i : null; };
    mtDrag(svg, { grab: (p) => { const i = bei(p); return i == null ? null : { i }; }, move: (p, g) => { const i = bei(p); if (i == null || i === g.i || (st.u === g.i && st.w === i)) return; st.u = g.i; st.w = i; draw(); }, up: (p, g, moved) => { if (!moved && g.i !== st.u) { st.w = g.i; draw(); } } });
    own.append(groessen(st, () => draw()), ibtn('shuffle', 'Neues Beispiel', () => { const n = MT_EIN[st.g].e.length; st.u = mtRnd(0, n - 1); st.w = clamp(st.u + mtPick([-2, -1, 1, 2]), 0, n - 1); if (st.w === st.u) st.w = st.u ? st.u - 1 : 1; st.v = String(st.g === 'z' ? mtRnd(2, 9) * (st.w < st.u ? 30 : 0.5) : st.w < st.u ? mtRnd(12, 980) * 10 : mtRnd(11, 99) / 10).replace('.', ','); draw(); }), mtEye(st.z, (v) => { st.z = v; draw(); }, 'Ergebnis zeigen oder verdecken'));
    el.append(h('div', { class: 'eh-gl' }, I.inp, bu, ibtn('swap', 'Einheiten tauschen', () => { const E = MT_EIN[st.g].e; st.v = mtFmt((mtVal(st.v) * E[st.u][1]) / E[st.w][1], 12).replace(/\u202f/g, ''); [st.u, st.w] = [st.w, st.u]; draw(); }), h('i', '='), erg, bw), h('div', { class: 'mt-stage' }, svg), h('div', { class: 'mt-foot' }, foot, wie)); draw();
  };
  /* Stellentafel: jede Ziffer in ihrer Spalte, das Komma steht hinter der gewählten Einheit */
  const tafel = (el, own) => {
    const st = lade(); if (st.g === 'z') [st.g, st.v, st.u, st.w] = ['a', ...START.a]; const tab = h('div', { class: 'eh-tab' }), I = eingabe(st, (tippt) => draw(tippt)), bu = einh(st, 'u', () => draw()), L = h('div', { class: 'eh-eq' });
    const digits = () => { const G = MT_EIN[st.g], [i, d = ''] = String(st.v).replace(/\s/g, '').split(','), sh = Math.round(Math.log10(G.e[st.u][1])), m = new Map(); (i + d).split('').forEach((c, j) => m.set(sh + i.length - 1 - j, c)); return { m, sh }; };
    const draw = (tippt) => {
      Store.set('mathe.einheit', st); const G = MT_EIN[st.g], E = G.e; if (tippt !== true) I.set(); bu.replaceChildren(own1(E[st.u][0]), icon('down', 16));
      const { m, sh } = digits(), keys = [...m.keys()], hi = Math.max(...keys, sh), lo = Math.min(...keys, sh);
      tab.replaceChildren(...E.map((e, i) => { const p = Math.round(Math.log10(e[1])), up = i ? Math.round(Math.log10(E[i - 1][1])) : p + (G.st === 1 ? 3 : G.st), last = i === E.length - 1; const cs = []; for (let q = up - 1; q >= p; q--) { const inside = q <= hi && q >= Math.min(lo, sh), c = m.get(q); cs.push(h('span', { class: 'eh-d' + (q === sh ? ' ein' : '') + (c == null && inside ? ' null' : '') }, c == null ? (inside ? '0' : '') : c, q === sh && lo < sh ? h('i', ',') : null)); }
        if (last && lo < 0) for (let q = -1; q >= Math.max(lo, -3); q--) cs.push(h('span', { class: 'eh-d dez' }, m.get(q) || '0')); return h('button', { type: 'button', class: 'eh-col' + (i === st.u ? ' on' : ''), style: `--n:${cs.length}`, onclick: () => to(i) }, h('b', own1(e[0])), h('div', { class: 'eh-ds' }, cs)); }));
      const base = mtVal(st.v) * E[st.u][1]; L.replaceChildren(...E.map((e, i) => h('button', { type: 'button', class: 'eh-r' + (i === st.u ? ' on' : ''), onclick: () => to(i) }, zahl(base / e[1]) + ' ' + own1(e[0]))));
    };
    const to = (i) => { const E = MT_EIN[st.g].e; st.v = mtFmt((mtVal(st.v) * E[st.u][1]) / E[i][1], 12).replace(/\u202f/g, ''); if (st.w === i) st.w = st.u; st.u = i; draw(); };
    own.append(seg(Object.entries(MT_EIN).filter(([k]) => k !== 'z').map(([k, g]) => [k, g.name]), st.g, (v) => { st.g = v; [st.v, st.u, st.w] = START[v]; draw(); }));
    el.append(h('div', { class: 'eh-gl' }, I.inp, bu), tab, L); draw();
  };
  const ueben = (el) => {
    const board = h('div', { class: 'eh-board' });
    const make = (lv) => { const k = mtPick(lv === 1 ? ['l', 'g', 'z'] : ['l', 'a', 'v', 'g', 'z']), G = MT_EIN[k], d = lv === 3 && k !== 'z' ? mtPick([1, 1, 2]) : 1, i = mtRnd(0, G.e.length - 1 - d), up = lv > 1 && mtPick([0, 1]), a = G.e[up ? i + d : i], b = G.e[up ? i : i + d], fac = a[1] / b[1]; let v = lv === 1 ? mtRnd(2, 12) : k === 'z' ? mtRnd(2, 9) * 0.5 + 1 : mtRnd(11, 99) / 10; if (up) v = lv === 2 ? mtRnd(2, 40) * (1 / fac) * (k === 'z' ? 1 : 0.1) : mtRnd(3, 60) * (1 / fac) * 0.05 * (k === 'z' ? 10 : 1);
      if (lv === 3 && Math.random() < 0.3) { const e = mtPick([['l', 1, 'Breite einer Tür', '90'], ['l', 1, 'Höhe eines Fußballtors', '244']]); board.replaceChildren(h('b', e[2])); return { q: `Schätze: ${e[2]} in cm?`, a: +e[3], tol: +e[3] * 0.2, unit: 'cm', sol: 'etwa ' + e[3] + ' cm' }; }
      board.replaceChildren(h('b', mtFmt(v, 6) + ' ' + own1(a[0])), h('i', '='), h('b', '? ' + own1(b[0]))); return { q: `Rechne in ${own1(b[0])} um.`, a: v * fac, tol: Math.max(1e-9, Math.abs(v * fac) * 1e-6), unit: own1(b[0]), sol: [mtFmt(v * fac, 8) + ' ' + own1(b[0]) + '  (' + (fac >= 1 ? '· ' + mtFmt(fac, 0) : ': ' + mtFmt(1 / fac, 0)) + ')'] }; };
    el.append(board, mtQuiz('einheit', make));
  };
  /* Memory-artig sortieren: Größen der Reihe nach antippen */
  const ordnen = (el, own) => {
    let L = [], pick = []; const wrap = h('div', { class: 'eh-sort' }), info = h('div', { class: 'mt-term' });
    const neu = () => { const k = mtPick(['l', 'a', 'v', 'g', 'z']), E = MT_EIN[k].e.slice(k === 'l' || k === 'a' ? 1 : 0).slice(k === 'a' ? 2 : 0), b0 = mtRnd(2, 9) * E[Math.min(1, E.length - 1)][1], vals = new Set(); pick = []; L = []; while (L.length < 6) { const v = +(b0 * mtPick([0.05, 0.1, 0.2, 0.4, 0.5, 0.8, 1, 1.5, 2, 4, 10])).toPrecision(3), e = mtPick(E), t = v / e[1]; if (vals.has(v) || t < 0.001 || t > 1e6) { if (Math.random() < 0.02) break; continue; } vals.add(v); L.push({ v, t: mtFmt(t, 5) + ' ' + own1(e[0]) }); } draw(); };
    const draw = () => { info.textContent = pick.length === L.length ? 'Richtig sortiert' : 'Vom Kleinsten zum Größten antippen'; wrap.replaceChildren(...L.map((x) => { const i = pick.indexOf(x); return h('button', { type: 'button', class: 'eh-c' + (i >= 0 ? ' on' : ''), onclick: (e) => { if (i >= 0) return; const rest = L.filter((q) => !pick.includes(q)), min = Math.min(...rest.map((q) => q.v)); if (x.v === min) { pick.push(x); draw(); } else if (!reduceMotion()) e.currentTarget.animate([{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], 240); } }, i >= 0 ? h('small', String(i + 1)) : null, x.t); })); };
    own.append(mtBtn('Neue Karten', neu)); el.append(info, wrap); neu();
  };
  return mtViews('einheit', [['frei', 'Umrechnen', frei], ['tafel', 'Stellentafel', tafel], ['ord', 'Ordnen', ordnen], ['ueb', 'Üben', ueben]], box, bar);
}
MATHE.add({ id: 'einheit', name: 'Maßeinheiten', icon: 'mEinheit', make: mtEinheit });
