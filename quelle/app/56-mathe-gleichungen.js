/* ---------- Waage für Gleichungen ---------- */
/* Lineare Ausdrücke als { x, n }; gelesen werden auch Klammern, z. B. 3(x + 2) − 1 */
function mtLin(txt) {
  const T = String(txt).toLowerCase().replace(/[−–]/g, '-').replace(/[*×·]/g, '*').replace(/[:÷]/g, '/').replace(/\s/g, '').match(/\d+(?:[.,]\d+)?|[a-z]|[-+*/()]/g) || []; let i = 0;
  if (T.join('') !== String(txt).toLowerCase().replace(/[−–]/g, '-').replace(/[*×·]/g, '*').replace(/[:÷]/g, '/').replace(/\s/g, '')) throw new Error('Zeichen');
  const mul = (a, b) => { if (a.x && b.x) throw new Error('nicht linear'); return { x: a.x * b.n + b.x * a.n, n: a.n * b.n }; };
  const at = () => { const t = T[i++]; if (t === '(') { const v = sum(); if (T[i++] !== ')') throw new Error('Klammer'); return v; } if (t === '-') { const v = at(); return { x: -v.x, n: -v.n }; } if (/^\d/.test(t || '')) return { x: 0, n: +t.replace(',', '.') }; if (/^[a-z]$/.test(t || '')) return { x: 1, n: 0 }; throw new Error('Term'); };
  const pro = () => { let a = at(); while (i < T.length && !/^[-+)]$/.test(T[i])) { if (T[i] === '/') { i++; const b = at(); if (b.x || !b.n) throw new Error('teilen'); a = { x: a.x / b.n, n: a.n / b.n }; } else { if (T[i] === '*') i++; a = mul(a, at()); } } return a; };
  const sum = () => { let a = pro(); while (T[i] === '+' || T[i] === '-') { const s = T[i++] === '+' ? 1 : -1, b = pro(); a = { x: a.x + s * b.x, n: a.n + s * b.n }; } return a; };
  const v = sum(); if (i < T.length) throw new Error('Rest'); return v;
}
const MT_VB = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘', '1/6': '⅙', '5/6': '⅚', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞' };
const mtLinT = (a) => { const f = (v) => { const q = mtFrac(+Math.abs(v).toFixed(12), 60) || mtFrac(Math.round(Math.abs(v) * 2520) / 2520, 60), g = q && Math.abs(q[0] / q[1] - Math.abs(v)) < 1e-8 ? MT_VB[q[0] + '/' + q[1]] : null; if (g) return (v < 0 ? '−' : '') + g; if (q && q[1] > 1 && Math.abs(q[0] / q[1] - Math.abs(v)) < 1e-8 && Math.abs(v * 100 - Math.round(v * 100)) > 1e-6) return (v < 0 ? '−' : '') + q[0] + '/' + q[1]; return mtFmt(v, 4); }; const x = !a.x ? '' : a.x === 1 ? 'x' : a.x === -1 ? '−x' : f(a.x) + 'x', n = Math.abs(a.n) < 1e-9 ? '' : x ? (a.n < 0 ? ' − ' : ' + ') + f(Math.abs(a.n)) : f(a.n); return (x + n).replace(/^-/, '−').replace(/(\/\d+)x/, '$1\u2009x') || '0'; };
function mtGl(lv) {
  const x = lv === 3 ? mtPick([-1, 1]) * mtRnd(1, 9) : mtRnd(1, 9);
  if (lv === 1) { const a = mtRnd(1, 5), b = mtRnd(a === 1 ? 1 : 0, 9); return { t: mtLinT({ x: a, n: b }) + ' = ' + (a * x + b), x }; }
  if (lv === 2) { let a = mtRnd(2, 6), c = mtRnd(1, a - 1); if (mtPick([0, 1])) [a, c] = [c, a]; const lo = (a - c) * x, b = mtRnd(Math.max(0, -lo), Math.max(0, -lo) + 9); return { t: mtLinT({ x: a, n: b }) + ' = ' + mtLinT({ x: c, n: lo + b }), x }; }
  const k = mtRnd(2, 4), b = mtPick([-1, 1]) * mtRnd(1, 6), c = mtPick([-2, -1, 0, 1, 5].filter((q) => q !== k)), d = k * (x + b) - c * x; return { t: `${k}(${mtLinT({ x: 1, n: b })}) = ${mtLinT({ x: c, n: d })}`, x };
}
function mtWaage(box, bar) {
  const frei = (el, own) => {
    const svg = mtStage(1000, 560), log = h('div', { class: 'wa-log' }), glf = mtField('Gleichung', '', (v) => setze(v), { text: true }); let st, raf = 0, ang = 0, show = false, fx = null;
    const eq = (a, b) => Math.abs(a - b) < 1e-9, wert = (a) => a.x * st.s + a.n, tilt = () => wert(st.L) - wert(st.R), rel = () => { const t = tilt(); return Math.abs(t) < 1e-7 ? '=' : t > 0 ? '>' : '<'; };
    const setze = (t) => { try { const [l, r, z] = t.split('='); if (r == null || z != null) throw new Error('='); const L = mtLin(l), R = mtLin(r); if (eq(L.x, R.x)) return toast(eq(L.n, R.n) ? 'Diese Gleichung stimmt für jede Zahl.' : 'Diese Gleichung hat keine Lösung.'); fx = null; st = { L, R, s: (R.n - L.n) / (L.x - R.x), log: [], text: t.replace(/\s*=\s*/, ' = ').trim(), start: t }; Store.set('mathe.waage', t); ang = 0; show = false; draw(); } catch (e) { toast('Bitte eine Gleichung wie 2x + 3 = 11 eingeben.'); } };
    const zeile = () => mtLinT(st.L) + ' ' + rel() + ' ' + mtLinT(st.R);
    const push = (op) => { st.log.push({ L: st.L, R: st.R, t: st.log.length ? zeile() : st.text || zeile(), op }); };
    /* Beide Seiten gleich verändern; gleichartige Schritte hintereinander werden zusammengefasst */
    const beide = (o, q) => {
      const f = (a) => (o === '+' ? { x: a.x + q.x, n: a.n + q.n } : o === '-' ? { x: a.x - q.x, n: a.n - q.n } : o === '*' ? { x: a.x * q.n, n: a.n * q.n } : { x: a.x / q.n, n: a.n / q.n }), la = st.log[st.log.length - 1], glatt = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v), cl = (a) => ({ x: glatt(a.x), n: glatt(a.n) });
      if ((o === '*' || o === ':') && (q.x || !q.n)) return toast(q.x ? 'Mit x wird hier nicht malgenommen oder geteilt.' : 'Durch 0 geht es nicht.');
      let d = o === '-' ? { x: -q.x, n: -q.n } : q; if ((o === '+' || o === '-') && la && la.d && ((!la.d.n && !d.n) || (!la.d.x && !d.x))) { d = { x: la.d.x + d.x, n: la.d.n + d.n }; la.d = d; la.op = opT(d); } else { push(o === '+' || o === '-' ? opT(d) : (o === '*' ? '· ' : ': ') + (q.n < 0 ? '(' + mtFmt(q.n) + ')' : mtFmt(q.n, 4))); st.log[st.log.length - 1].d = o === '+' || o === '-' ? d : null; }
      const L = st.L, R = st.R, ani = (o === ':' || o === '*') && Number.isInteger(q.n) && q.n > 1 && q.n < 7; st.L = cl(f(L)); st.R = cl(f(R)); fx = o === '+' || o === '-' ? { L, R, t0: performance.now(), ms: 420 } : ani ? { L, R, n: q.n, auf: o === '*', t0: performance.now(), ms: o === '*' ? 1700 : 2600 } : null; if (la && la.d && !la.d.x && !la.d.n) { st.log.pop(); } draw();
    };
    const opT = (d) => { const v = d.x || d.n; return (v < 0 ? '− ' : '+ ') + mtLinT(d.x ? { x: Math.abs(d.x), n: 0 } : { x: 0, n: Math.abs(d.n) }); };
    const einzeln = (s, k, v) => { fx = null; const la = st.log[st.log.length - 1]; if (!la || !la.ein) { push('eine Seite'); st.log[st.log.length - 1].ein = true; } st[s] = Object.assign({}, st[s], { [k]: +(st[s][k] + v).toFixed(10) }); if (Math.abs(st[s][k]) > 60) st[s][k] = 60 * Math.sign(st[s][k]); draw(); };
    /* Ein Teil: k Art, s Vorzeichen, u Menge des ganzen Stücks, f0 bis f1 der sichtbare Ausschnitt */
    const BR = { x: 58, 1: 36, 10: 50 }, parts = (a, eins) => { const o = [], teil = (v, k) => { const s = Math.sign(v), n = Math.abs(v); if (n < 1e-9) return; if (n > (k === 'x' ? 10 : 79)) { o.push({ k, s, u: n, f0: 0, f1: 1, b: 84 }); return; } let r = n; const voll = eins && n <= 40 ? 99 : n > 12 ? 10 : 20; if (k === 'n') for (; r >= voll; r -= 10) o.push({ k, s, u: 10, f0: 0, f1: 1, b: BR[10] }); for (; r > 1 - 1e-9; r--) o.push({ k, s, u: 1, f0: 0, f1: 1, b: k === 'x' ? BR.x : BR[1] }); if (r > 1e-6) o.push({ k, s, u: 1, f0: 0, f1: r, b: k === 'x' ? BR.x : BR[1] }); }; teil(a.x, 'x'); teil(a.n, 'n'); return o; };
    const ganz = (p) => p.f1 - p.f0 > 1 - 1e-6, hoch = (p) => (p.k === 'x' ? 58 : p.u > 1 ? 44 : 34), breit = (p) => Math.max(10, (p.b - 6) * (p.f1 - p.f0)) + 6, menge = (p) => p.s * p.u * (p.f1 - p.f0);
    /* Zeichnet ein Teil mit linker unterer Ecke x, y; angeschnittene Teile tragen ihre Größe darüber */
    const item = (p, x, y, seite, text = true) => {
      const H = hoch(p), w = p.b - 6, c = p.s < 0 ? MT_C.d : p.k === 'x' ? MT_C.a : MT_C.b, v = p.s * p.u, B = breit(p) - 6, g = sv('g', { class: 'wa-it', 'data-s': seite, 'data-k': p.k, 'data-v': +menge(p).toFixed(10) }), form = p.k === 'x' ? mtP(`M8 16Q${w / 2} -4 ${w - 8} 16Q${w + 5} ${H - 8} ${w - 7} ${H}H7Q-5 ${H - 8} 8 16Z`, { f: c, s: null }) : sv('rect', { x: 0, y: 0, width: w, height: H, rx: 7, fill: c });
      if (ganz(p)) { form.setAttribute('transform', `translate(${r1(x)} ${r1(y - H)})`); g.append(form); if (text) g.append(mtT(x + w / 2, y - H / 2 + (p.k === 'x' ? 13 : 7), p.k === 'x' ? (v === 1 && show ? mtFmt(st.s) : mtLinT({ x: v, n: 0 })) : mtLinT({ x: 0, n: v }), { f: '#fff', s: p.k === 'x' ? 26 : 19, w: 700 })); } else {
        const a = sv('svg', { x: r1(x), y: r1(y - H), width: r1(B), height: H, viewBox: `${r1(p.f0 * w)} 0 ${r1((p.f1 - p.f0) * w)} ${H}`, preserveAspectRatio: 'none', style: 'overflow:hidden' }); a.append(form); g.append(a); [[p.f0, x], [1 - p.f1, x + B]].forEach(([f, q]) => { if (f > 1e-6) g.append(mtP(`M${r1(q)} ${r1(y - H + 3)}v${H - 3}`, { s: '#fff', w: 2, d: '5 4' })); }); if (text) g.append(mtT(x + B / 2, y - H - 6, mtLinT(p.k === 'x' ? { x: menge(p), n: 0 } : { x: 0, n: menge(p) }), { f: c, s: 19, w: 700 })); }
      return g;
    };
    /* Reihen von unten nach oben, Mitte bei 0; W = verfügbare Breite */
    const lege = (P, W, stufe = 18) => { const rows = [[]], out = []; let w = 0, y = 0, mw = 0; P.forEach((p, i) => { const b = breit(p); if (rows[rows.length - 1].length && (w + b > W - (rows.length - 1) * stufe || (p.k !== P[i - 1].k && P.length > 5))) { rows.push([]); w = 0; } rows[rows.length - 1].push(p); w += b; }); rows.forEach((r) => { const B = r.reduce((q, p) => q + breit(p), 0); let x = -B / 2 + 3, m = 0; mw = Math.max(mw, B); r.forEach((p) => { out.push({ p, x, y }); x += breit(p); m = Math.max(m, hoch(p) + (ganz(p) ? 0 : 24)); }); y -= m + 5; }); out.w = mw; out.h = -y; return out; };
    /* Alles in n gleiche Gruppen schneiden: 1 Schnittlinien, 2 auseinanderziehen, 3 nur eine Gruppe bleibt */
    const gruppen = (P, n) => { const G = Array.from({ length: n }, () => []); ['x', 'n'].forEach((k) => { const Q = P.map((p, i) => [p, i]).filter((q) => q[0].k === k), S = Q.reduce((a, [p]) => a + Math.abs(menge(p)), 0) / n; let at = 0; Q.forEach(([p, i]) => { const m = Math.abs(menge(p)); for (let g = 0; g < n; g++) { const a = Math.max(at, g * S), b = Math.min(at + m, (g + 1) * S); if (b - a > 1e-7) { const z = (q) => p.f0 + ((q - at) / m) * (p.f1 - p.f0); G[g].push(Object.assign({}, p, { f0: z(a), f1: z(b), i })); } } at += m; }); }); return G; };
    const weich = (t, a, b) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
    const teilen = (alt, n, t, x, Y, s) => {
      const N1 = Math.abs(alt.n) / n, P = parts(alt, Math.abs(N1 / 10 - Math.round(N1 / 10)) > 1e-9), L0 = lege(P, 330), G = gruppen(P, n), W = 356 / n, out = []; let k = 1, L = G.map((g) => lege(g, W, 0)); for (; k > 0.3; k -= 0.05) { L = G.map((g) => lege(g, (W - 6) / k, 0)); if (Math.max(...L.map((l) => l.w)) * k <= W - 4 && Math.max(...L.map((l) => l.h)) * k < 235) break; }
      const auf = weich(t, 0.2, 0.55), weg = weich(t, 0.62, 0.8), mitte = weich(t, 0.8, 1);
      if (auf <= 0) { L0.forEach((q) => out.push(item(q.p, x + q.x, Y + q.y, s))); const h2 = weich(t, 0, 0.16); G.flat().forEach((q) => { if (q.f0 > 1e-6 && q.f0 > P[q.i].f0 + 1e-6) { const o = L0[q.i], X = x + o.x + (breit(P[q.i]) - 6) * ((q.f0 - P[q.i].f0) / (P[q.i].f1 - P[q.i].f0)), H = hoch(q) + 16; out.push(mtP(`M${r1(X)} ${r1(Y + o.y + 4 - H * h2)}V${r1(Y + o.y + 4)}`, { s: '#fff', w: 7 }), mtP(`M${r1(X)} ${r1(Y + o.y + 4 - H * h2)}V${r1(Y + o.y + 4)}`, { s: 'var(--ink)', w: 3 })); } }); return out; }
      L.forEach((l, g) => { const cx = -178 + (g + 0.5) * W, C = sv('g', { opacity: g ? 1 - weg : 1 }); l.forEach((q) => { const o = L0[q.p.i], a = P[q.p.i], x0 = o.x + (a.b - 6) * (q.p.f0 - a.f0), z = k + (1 - k) * mitte, x1 = (g ? cx : cx * (1 - mitte)) + q.x * (g ? k : z), y1 = q.y * (g ? k : z) - (g ? weg * 70 : 0), sc = 1 + ((g ? k : z) - 1) * auf, e = item(q.p, 0, 0, s, true); e.setAttribute('transform', `translate(${r1(x + x0 + (x1 - x0) * auf)} ${r1(Y + o.y + (y1 - o.y) * auf)}) scale(${sc.toFixed(3)})`); C.append(e); }); out.push(C); }); return out;
    };
    /* Weggenommene Stücke steigen auf, neue fallen auf die Schale */
    const plus = (alt, neu, t, x, Y, s) => { const A = lege(parts(alt), 330), B = lege(parts(neu), 330), key = (p) => p.k + p.s + '|' + p.u + '|' + p.f1.toFixed(4), rest = A.slice(), out = [], q = weich(t, 0, 1); B.forEach((n) => { const i = rest.findIndex((o) => key(o.p) === key(n.p)), g = i < 0 ? null : rest.splice(i, 1)[0], e = item(n.p, 0, 0, s); e.setAttribute('transform', g ? `translate(${r1(x + g.x + (n.x - g.x) * q)} ${r1(Y + g.y + (n.y - g.y) * q)})` : `translate(${r1(x + n.x)} ${r1(Y + n.y - 130 * (1 - q))})`); if (!g) e.setAttribute('opacity', q.toFixed(2)); out.push(e); }); rest.forEach((o) => { const e = item(o.p, x + o.x, Y + o.y - 130 * q, s); e.setAttribute('opacity', (1 - q).toFixed(2)); out.push(e); }); return out; };
    const paint = () => {
      const out = [], A = (ang * Math.PI) / 180, B = 290, py = 80; out.push(mtP(`M500 ${py}V482M400 485H600`, { s: MT_C.h, w: 12 }), mtP(`M${r1(500 - B * Math.cos(A))} ${r1(py + B * Math.sin(A))}L${r1(500 + B * Math.cos(A))} ${r1(py - B * Math.sin(A))}`, { s: 'var(--ink2)', w: 12 }), sv('circle', { cx: 500, cy: py, r: 15, fill: 'var(--surface)', stroke: 'var(--ink2)', 'stroke-width': 6 }));
      const t = fx ? clamp((performance.now() - fx.t0) / fx.ms, 0, 1) : 1; if (t >= 1) fx = null;
      [['L', -1], ['R', 1]].forEach(([s, d]) => { const x = 500 + d * B * Math.cos(A), y = py - d * B * Math.sin(A), Y = y + 325, W = 176; out.push(mtP(`M${r1(x)} ${r1(y)}L${r1(x - W)} ${r1(Y)}M${r1(x)} ${r1(y)}L${r1(x + W)} ${r1(Y)}`, { s: MT_C.h, w: 2.5, o: 0.55 }), sv('path', { d: `M${r1(x - W - 8)} ${r1(Y)}h${2 * W + 16}q-14 26 -44 26h${-2 * W + 72}q-30 0 -44 -26z`, fill: 'var(--ink2)' }));
        if (!fx) lege(parts(st[s]), 330).forEach((q) => out.push(item(q.p, x + q.x, Y - 2 + q.y, s))); else if (fx.n) out.push(...teilen(fx.auf ? st[s] : fx[s], fx.n, fx.auf ? 1 - t : t, x, Y - 2, s)); else out.push(...plus(fx[s], st[s], t, x, Y - 2, s)); });
      const Z = fx && fx.n && t < 0.62 ? fx : st; out.push(mtT(500, 40, mtLinT(Z.L) + '  ' + rel() + '  ' + mtLinT(Z.R), { s: 36, w: 700, f: rel() === '=' ? 'currentColor' : MT_C.d }));
      [['x', 1], ['n', 1], ['x', -1], ['n', -1]].forEach(([k, v], i) => out.push(item({ k, s: v, u: 1, f0: 0, f1: 1, b: k === 'x' ? BR.x : BR[1] }, 388 + [0, 66, 116, 182][i], 554, 'V'))); svg.replaceChildren(...out);
    };
    const draw = () => {
      /* ang > 0 senkt die linke Schale */
      const d = tilt(), z = Math.abs(d) < 1e-7 ? 0 : Math.sign(d) * Math.min(12, 4 + Math.abs(d) * 1.2), go = () => { ang += (z - ang) * 0.16; if (Math.abs(z - ang) < 0.05) ang = z; paint(); raf = ang === z && !fx ? 0 : requestAnimationFrame(go); }; cancelAnimationFrame(raf); if (reduceMotion()) fx = null; if (reduceMotion() || (ang === z && !fx)) { ang = z; paint(); } else go();
      const g = (a, b) => eq(a.x, 1) && eq(a.n, 0) && eq(b.x, 0), fin = rel() === '=' && (g(st.L, st.R) || g(st.R, st.L)); undo.disabled = !st.log.length;
      const pr = (a) => mtFmt(wert(a), 4), S0 = st.log.length ? st.log[0] : st, line = (t, op) => h('div', { class: 'wa-z' }, h('span', t), op ? h('em', op) : null);
      log.replaceChildren(...st.log.map((q) => line(q.t, q.op)), h('div', { class: 'wa-z cur' + (fin ? ' fin' : '') }, h('span', st.log.length ? zeile() : st.text || zeile())), ...(fin ? [h('div', { class: 'wa-p' }, h('b', 'Probe'), h('span', mtLinT(S0.L).replace(/x/, (Math.abs(S0.L.x) === 1 ? '' : ' · ') + (st.s < 0 ? '(' + mtFmt(st.s) + ')' : mtFmt(st.s))) + ' = ' + pr(S0.L)), h('span', mtLinT(S0.R).replace(/x/, (Math.abs(S0.R.x) === 1 ? '' : ' · ') + (st.s < 0 ? '(' + mtFmt(st.s) + ')' : mtFmt(st.s))) + ' = ' + pr(S0.R)), icon('check', 24))] : [])); log.scrollTop = 1e5;
    };
    let gh = null; mtDrag(svg, { grab: (p, e) => { const g = e.target.closest && e.target.closest('.wa-it'); if (!g) return null; return { s: g.dataset.s, k: g.dataset.k, v: +g.dataset.v, el: g, p }; }, move: (p, g) => { if (!gh) { cancelAnimationFrame(raf); raf = 0; fx = null; gh = g.el.cloneNode(true); gh.style.pointerEvents = 'none'; g.el.style.opacity = g.s === 'V' ? 1 : 0.2; } svg.append(gh); gh.setAttribute('transform', `translate(${r1(p[0] - g.p[0])} ${r1(p[1] - g.p[1])})`); }, up: (p, g, moved, c) => { if (gh) { gh.remove(); gh = null; } if (c) return draw(); if (!moved) { if (g.s !== 'V') einzeln(g.s, g.k, -g.v); return; } const z = p[0] < 400 && p[1] < 500 ? 'L' : p[0] > 600 && p[1] < 500 ? 'R' : null; if (z === g.s || (g.s === 'V' && !z)) return draw(); if (g.s !== 'V') einzeln(g.s, g.k, -g.v); if (z) einzeln(z, g.k, g.v); } });
    const undo = ibtn('undo', 'Schritt zurück', () => { const q = st.log.pop(); if (q) { fx = null; st.L = q.L; st.R = q.R; draw(); } }), inp = h('input', { class: 'inp wa-inp', placeholder: '− 3', 'aria-label': 'Rechnung für beide Seiten', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); tu(); } } });
    const tu = () => { const m = /^\s*([-−–+*·×:/])\s*(.+)$/.exec(inp.value); try { if (!m) throw new Error('op'); beide({ '−': '-', '–': '-', '·': '*', '×': '*', '/': ':' }[m[1]] || m[1], mtLin(m[2])); inp.value = ''; } catch (e) { toast('Zum Beispiel − 3 oder + 2x oder : 4.'); } };
    const B = (t, o, q) => mtBtn(t, () => beide(o, q)), X = { x: 1, n: 0 }, E = { x: 0, n: 1 }; let lv = Store.get('mathe.stufe.waagef', '1');
    const neu = () => { const g = mtGl(+lv); glf.set(g.t); setze(g.t); };
    own.append(seg([['1', 'Leicht'], ['2', 'Mittel'], ['3', 'Schwer']], lv, (v) => { lv = v; Store.set('mathe.stufe.waagef', v); neu(); }), ibtn('zufall', 'Neue Gleichung', neu), undo, mtEye(show, (v) => { show = v; paint(); }, 'Wert von x zeigen'));
    el.append(h('div', { class: 'wa-main' }, h('div', { class: 'mt-stage' }, svg), h('aside', { class: 'wa-side' }, glf, log)), h('div', { class: 'mt-foot wa-foot' }, h('b', 'Beide Seiten'), h('div', { class: 'mt-own' }, B('− x', '-', X), B('+ x', '+', X), B('− 1', '-', E), B('+ 1', '+', E), B(': 2', ':', { x: 0, n: 2 }), B(': 3', ':', { x: 0, n: 3 }), B('· 2', '*', { x: 0, n: 2 }), inp, ibtn('check', 'Auf beiden Seiten rechnen', tu, 'strong'))));
    MATHE.off = () => cancelAnimationFrame(raf); const t0 = Store.get('mathe.waage', '2x + 3 = x + 8'); glf.set(t0); setze(t0); if (!st) setze('2x + 3 = x + 8');
  };
  const ueben = (el) => {
    const bd = h('div', { class: 'eh-board' });
    const make = (lv) => {
      const typ = mtPick(lv === 1 ? ['l', 'l', 'text'] : ['l', 'l', 'text', 'term']);
      if (typ === 'l') { const g = mtGl(lv); bd.replaceChildren(h('b', g.t)); return { q: 'x =', a: g.x }; }
      if (typ === 'term') { const a = mtRnd(2, 9), b = mtRnd(1, 6), c = mtPick([-1, 1]) * mtRnd(1, 9), k = mtRnd(2, 4), R = lv === 2 ? { x: a - b, n: c } : { x: a + k * b, n: k * c }; bd.replaceChildren(h('b', lv === 2 ? `${a}x ${c < 0 ? '− ' + -c : '+ ' + c} − ${b === 1 ? '' : b}x` : `${a}x + ${k}(${mtLinT({ x: b, n: c })})`)); return { q: 'Fasse zusammen.', text: true, ok: (v) => { try { const q = mtLin(v); return eq2(q, R) && !/\(/.test(v) && (v.match(/[a-z]/gi) || []).length <= 1; } catch (e) { return false; } }, sol: mtLinT(R), a: '' }; }
      const x = mtRnd(2, 12), a = mtRnd(2, 6), b = mtRnd(1, 9), W = lv === 1 ? mtPick([[`Ich denke mir eine Zahl, nehme sie mal ${a} und addiere ${b}. Es kommt ${a * x + b} heraus.`, x], [`${a} gleiche Hefte und ein Stift für ${b} € kosten zusammen ${a * x + b} €. Was kostet ein Heft?`, x]]) : mtPick([[`Ein Rechteck ist ${b} cm länger als breit. Der Umfang ist ${4 * x + 2 * b} cm. Wie breit ist es?`, x], [`Lena ist ${b} Jahre älter als Tim. Zusammen sind sie ${2 * x + b} Jahre alt. Wie alt ist Tim?`, x], [`Drei aufeinanderfolgende Zahlen ergeben zusammen ${3 * x + 3}. Wie heißt die kleinste?`, x], [`Das ${a + 1}-Fache einer Zahl ist um ${a * x} größer als die Zahl selbst. Wie heißt sie?`, x]]);
      bd.replaceChildren(h('p', { class: 'wa-text' }, W[0])); return { q: 'x =', a: W[1] };
    }, eq2 = (p, q) => Math.abs(p.x - q.x) < 1e-9 && Math.abs(p.n - q.n) < 1e-9;
    el.append(bd, mtQuiz('waage', make));
  };
  return mtViews('waage', [['frei', 'Waage', frei], ['ueb', 'Üben', ueben]], box, bar);
}
MATHE.add({ id: 'waage', name: 'Waage', icon: 'mWaage', make: mtWaage });

/* ---------- Taschenrechner ---------- */
/* Rechenbaum: n Zahl, b zwei Teile, k Klammer, w Wurzel, m Minus, p Prozent */
const TR = {
  parse(txt, ans = 0) {
    const t = String(txt).replace(/\s/g, '').replace(/[−–]/g, '-').replace(/[×*]/g, '·').replace(/[÷/]/g, ':').replace(/²/g, '^2').replace(/³/g, '^3'), T = t.match(/\d+(?:,\d*)?|,\d+|Ans|[-+·:^√π%()]/g) || []; let i = 0; if (T.join('') !== t || !T.length) throw new Error('Zeichen');
    const num = (v) => ({ t: 'n', v });
    const at = () => { const q = T[i++]; if (q == null) throw new Error('Ende'); if (q === '(') { const a = sum(); if (T[i] === ')') i++; else if (i < T.length) throw new Error('Klammer'); return { t: 'k', a }; } if (q === '√') return { t: 'w', a: at() }; if (q === '-') return { t: 'm', a: pot() }; if (q === 'π') return num(Math.PI); if (q === 'Ans') return num(ans); if (/[\d,]/.test(q)) return num(+q.replace(',', '.')); throw new Error('Term'); };
    const pot = () => { let a = at(); while (T[i] === '%') { i++; a = { t: 'p', a }; } if (T[i] === '^') { i++; a = { t: 'b', o: '^', a, b: pot() }; } return a; };
    const pro = () => { let a = pot(); while (i < T.length && !/^[-+)]$/.test(T[i])) { let o = '·'; if (T[i] === '·' || T[i] === ':') o = T[i++]; a = { t: 'b', o, a, b: pot() }; } return a; };
    const sum = () => { let a = pro(); while (T[i] === '+' || T[i] === '-') { const o = T[i++]; a = { t: 'b', o, a, b: pro() }; } return a; };
    const r = sum(); if (i < T.length) throw new Error('Rest'); return r;
  },
  op(o, a, b) { const v = o === '+' ? a + b : o === '-' ? a - b : o === '·' ? a * b : o === ':' ? a / b : Math.pow(a, b); if (o === ':' && b === 0) throw new Error('null'); if (!isFinite(v)) throw new Error('undef'); return +v.toPrecision(13); },
  /* Wie auf dem Handy: 80 − 20 % heißt 20 % von 80 weniger */
  val(n) { const V = (x) => this.val(x); if (n.t === 'n') return n.v; if (n.t === 'k') return V(n.a); if (n.t === 'm') return -V(n.a); if (n.t === 'p') return V(n.a) / 100; if (n.t === 'w') { const a = V(n.a); if (a < 0) throw new Error('wurzel'); return +Math.sqrt(a).toPrecision(13); } if ((n.o === '+' || n.o === '-') && n.b.t === 'p') { const a = V(n.a); return this.op(n.o, a, this.op('·', a, V(n.b))); } return this.op(n.o, V(n.a), V(n.b)); },
  str(n, in2) { const S = (x, q) => this.str(x, q); if (n.t === 'n') { const s = mtFmt(n.v, 6).replace(/\u202f/g, ''); return n.v < 0 && in2 ? '(' + s + ')' : s; } if (n.t === 'k') return n.a.t === 'n' ? S(n.a, in2) : '(' + S(n.a) + ')'; if (n.t === 'm') return (in2 ? '(−' : '−') + S(n.a, true) + (in2 ? ')' : ''); if (n.t === 'p') return S(n.a, true) + ' %'; if (n.t === 'w') return '√' + S(n.a, true); if (n.o === '^') return S(n.a, true) + ({ 2: '²', 3: '³' }[n.b.t === 'n' ? n.b.v : ''] || '^' + S(n.b, true)); return S(n.a, false) + ' ' + (n.o === '-' ? '−' : n.o) + ' ' + S(n.b, true); },
  /* Ein Rechenschritt: Klammern und Punktrechnung zuerst, von links nach rechts */
  step(n) {
    const N = (v) => ({ t: 'n', v }), leaf = (x) => x.t === 'n' || (x.t === 'k' && x.a.t === 'n') || (x.t === 'm' && x.a.t === 'n'), sub = (x) => (leaf(x) ? null : this.step(x)), C = (o) => Object.assign({}, n, o);
    if (leaf(n)) return null; if (n.t === 'k' || n.t === 'm' || n.t === 'w') { const a = sub(n.a); return a ? C({ a }) : N(this.val(n)); }
    if (n.t === 'p') { const a = sub(n.a); return a ? C({ a }) : N(this.val(n)); }
    if (n.b.t === 'p' && (n.o === '+' || n.o === '-') && leaf(n.b.a)) { const a = sub(n.a); if (a) return C({ a }); return C({ b: N(this.op('·', this.val(n.a), this.val(n.b))) }); }
    const kl = (x) => x.t !== 'n' && (x.t === 'k' ? !leaf(x) : x.t === 'b' ? kl(x.a) || kl(x.b) : x.a ? kl(x.a) : false), rang = (x) => (kl(x) ? 4 : leaf(x) ? -1 : x.t === 'b' ? (x.o === '^' ? 3 : x.o === '+' || x.o === '-' ? (leaf(x.a) && leaf(x.b) ? 1 : Math.max(rang(x.a), rang(x.b), 1)) : 2) : 3);
    const ra = rang(n.a), rb = rang(n.b); if (ra < 0 && rb < 0) return N(this.op(n.o, this.val(n.a), this.val(n.b))); return ra >= rb ? C({ a: this.step(n.a) }) : C({ b: this.step(n.b) });
  },
  steps(n) { const L = [this.str(n)]; for (let i = 0, q = this.step(n); q && i < 30; i++, q = this.step(q)) { const s = this.str(q); if (s !== L[L.length - 1]) L.push(s); } return L; },
};
const TR_ERR = { null: 'Durch 0 kann man nicht teilen', wurzel: 'Keine Wurzel aus negativen Zahlen', undef: 'Nicht lösbar' };
/* Tastenfeld, das in ein eigenes Textfeld schreibt; aus = gesperrte Tasten */
function trPad(on, aus = () => false) {
  const K = ['(', ')', '√', '^', 'C', '7', '8', '9', ':', '⌫', '4', '5', '6', '·', '%', '1', '2', '3', '-', 'π', '0', ',', 'Ans', '+', '='];
  const pad = h('div', { class: 'tr-pad' }, K.map((k) => h('button', { type: 'button', class: 'tr-k' + (/^[\d,]$/.test(k) ? '' : k === '=' ? ' eq' : k === 'C' || k === '⌫' ? ' del' : ' op'), 'data-k': k, 'aria-label': { '⌫': 'Zeichen löschen', C: 'Alles löschen', '^': 'Hoch' }[k] || k, onclick: () => on(k) }, k === '^' ? 'xʸ' : k === '-' ? '−' : k === '⌫' ? icon('left', 22) : k))); pad.sperr = () => $$('.tr-k', pad).forEach((b) => { b.disabled = aus(b.dataset.k); }); pad.sperr();
  const map = { Enter: '=', '*': '·', '/': ':', '.': ',', Backspace: '⌫', Delete: 'C', x: '·' }; MATHE.key = (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = map[e.key] || e.key; if (K.includes(k) && !aus(k)) { e.preventDefault(); on(k); } }; return pad;
}
function mtRechner(box, bar) {
  const nice = (s) => s.replace(/-/g, '−').replace(/([+−·:])/g, ' $1 ').replace(/(^|\()\s*−\s*/g, '$1−').replace(/ {2,}/g, ' ');
  const rech = (el, own) => {
    let s = '', ans = 0, res = null, bruch = false, zeig = true, sch = Store.get('mathe.tr.s', true), hist = Store.get('mathe.tr.h', []), k = 0, L = [];
    const ein = h('div', { class: 'tr-in' }), aus = h('button', { type: 'button', class: 'tr-out', title: 'Als Bruch oder Dezimalzahl zeigen', onclick: () => { if (!zeig) { zeig = true; draw(); return; } bruch = !bruch; draw(); } }), side = h('div', { class: 'tr-side' });
    const zahl = (v) => { const f = bruch && mtFrac(v, 2000); return f && f[1] > 1 ? mtFracEl(...f) : Math.abs(v) >= 1e12 || (v && Math.abs(v) < 1e-7) ? v.toExponential(6).replace('.', ',').replace(/e\+?(-?\d+)/, ' · 10^$1') : mtFmt(v, 9); };
    const draw = () => { ein.textContent = nice(s) || '0'; aus.className = 'tr-out' + (res && res.e ? ' err' : ''); if (res == null) aus.replaceChildren('\u00a0'); else if (res.e) aus.replaceChildren(res.e); else aus.replaceChildren('= ', zeig ? zahl(res.v) : '?');
      if (sch && L.length > 1) side.replaceChildren(h('div', { class: 'tr-steps' }, L.slice(0, k + 1).map((t, i) => h('div', i ? '= ' : '', t))), k < L.length - 1 ? h('button', { type: 'button', class: 'btn primary', onclick: () => { k++; if (k === L.length - 1) zeig = true; draw(); } }, 'Nächster Schritt') : ''); else side.replaceChildren(...hist.map((q) => h('button', { type: 'button', class: 'tr-h', onclick: () => { s = q[0]; res = null; L = []; draw(); } }, h('span', nice(q[0])), h('b', '= ' + mtFmt(q[1], 6))))); };
    const on = (t) => {
      if (t === 'C') { s = ''; res = null; L = []; } else if (t === '⌫') { s = s.replace(/(Ans|.)$/, ''); res = null; L = []; } else if (t === '=') { if (!s) return; try { const n = TR.parse(s, ans), v = TR.val(n); res = { v }; L = TR.steps(n); k = 0; zeig = !(sch && L.length > 2) && !hid; ans = v; hist = [[s, v]].concat(hist.filter((q) => q[0] !== s)).slice(0, 12); Store.set('mathe.tr.h', hist); } catch (e) { res = { e: TR_ERR[e.message] || 'Da fehlt noch etwas' }; L = []; } } else { if (res && !res.e) { s = /^[-+·:^%]$/.test(t) ? 'Ans' : ''; } res = null; L = []; if (s.length < 60) s += t; } draw(); };
    let hid = false; const b = mtBtn('Schritte', () => { sch = !sch; Store.set('mathe.tr.s', sch); b.classList.toggle('primary', sch); zeig = true; draw(); }, sch ? 'primary' : ''); own.append(b, toggle('Ergebnis verdecken', hid, (v) => { hid = v; if (v && res) zeig = false; else zeig = true; draw(); }), ibtn('trash', 'Verlauf leeren', () => { hist = []; Store.set('mathe.tr.h', []); L = []; draw(); }));
    el.append(h('div', { class: 'tr-main' }, h('div', { class: 'tr-l' }, h('div', { class: 'tr-disp' }, ein, aus), trPad(on)), side)); draw();
  };
  const ueber = (el) => {
    const bd = h('div', { class: 'eh-board' });
    const make = (lv) => { const o = mtPick(lv === 1 ? ['+', '-', '·'] : ['·', ':', '%']); let t, a; if (o === '+' || o === '-') { const x = mtRnd(200, 990), y = mtRnd(100, 195 + (o === '+' ? 700 : 0)); a = o === '+' ? x + y : x - y; t = `${x} ${o === '-' ? '−' : '+'} ${y}`; } else if (o === '·') { const x = mtRnd(lv === 1 ? 11 : 102, lv === 1 ? 99 : 990) / (lv === 3 ? 10 : 1), y = mtRnd(lv === 1 ? 3 : 12, lv === 1 ? 9 : 98); a = x * y; t = `${mtFmt(x)} · ${y}`; } else if (o === ':') { const y = mtRnd(3, lv === 2 ? 9 : 48), x = mtRnd(300, 4900); a = x / y; t = `${mtFmt(x)} : ${y}`; } else { const p = mtPick(lv === 2 ? [9, 11, 19, 24, 26, 49, 51] : [4.8, 12.5, 32, 67, 74, 98]), G = mtRnd(41, 989); a = (G * p) / 100; t = `${mtFmt(p)} % von ${G} €`; } bd.replaceChildren(h('b', t), h('i', '≈')); return { q: 'Überschlage im Kopf.', a, tol: Math.abs(a) * (lv === 1 ? 0.12 : 0.15), sol: 'genau ' + mtFmt(a, 2) }; };
    el.append(bd, mtQuiz('ueber', make));
  };
  /* Zahlenjagd: Zielzahl mit wenigen Tasten erreichen; die Zielzahl entsteht aus einer Rechnung mit genau diesen Tasten */
  const jagd = (el, own) => {
    let ok = new Set(), ziel = 0, s = '', los = '', lv = Store.get('mathe.stufe.jagd', '1'), done = false; const z = h('b', { class: 'tr-ziel' }), ein = h('div', { class: 'tr-in' }), aus = h('div', { class: 'tr-out' }), v = h('div', { class: 'tr-try' });
    const neu = () => { for (let i = 0; i < 400; i++) { const D = [2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5).slice(0, lv === '1' ? 3 : 2), O = ['+', '-', '·', ':'].sort(() => Math.random() - 0.5).slice(0, lv === '3' ? 3 : 2), n = lv === '1' ? 2 : lv === '2' ? 3 : 4; let t = ''; for (let j = 0; j < n; j++) t += (j ? mtPick(O) : '') + mtPick(D) + (Math.random() < 0.35 ? mtPick(D) : ''); const w = TR.val(TR.parse(t)); if (Number.isInteger(w) && w > 9 && w < 1000 && !D.includes(w) && !new RegExp('^[' + D.join('') + ']+$').test(String(w))) { ok = new Set(D.map(String).concat(O, lv === '3' ? ['(', ')'] : [])); ziel = w; los = t; break; } } s = ''; done = false; v.replaceChildren(); aus.textContent = '\u00a0'; draw(); pad.sperr(); };
    const draw = () => { z.textContent = ziel; ein.textContent = nice(s) || '0'; el.dataset.s = done ? 'ok' : ''; };
    const on = (t) => { if (done) { if (t === '=') neu(); return; } if (t === 'C') s = ''; else if (t === '⌫') s = s.slice(0, -1); else if (t === '=') { if (!s) return; try { const w = TR.val(TR.parse(s)); aus.textContent = '= ' + mtFmt(w, 4); if (Math.abs(w - ziel) < 1e-9) done = true; else v.prepend(h('div', nice(s) + ' = ' + mtFmt(w, 4))); } catch (e) { aus.textContent = TR_ERR[e.message] || 'Da fehlt noch etwas'; } } else if (s.length < 24) { s += t; aus.textContent = '\u00a0'; } draw(); };
    const pad = trPad(on, (t) => !ok.has(t) && !['C', '⌫', '='].includes(t)); own.append(seg([['1', 'Leicht'], ['2', 'Mittel'], ['3', 'Schwer']], lv, (x) => { lv = x; Store.set('mathe.stufe.jagd', x); neu(); }), ibtn('eye', 'Lösung zeigen', () => { s = los; on('='); }), ibtn('zufall', 'Neue Zahl', neu));
    el.append(h('div', { class: 'tr-main' }, h('div', { class: 'tr-l' }, h('div', { class: 'tr-disp' }, ein, aus), pad), h('div', { class: 'tr-side jagd' }, h('span', 'Ziel'), z, v))); neu();
  };
  return mtViews('rechner', [['rech', 'Rechner', rech], ['ueber', 'Überschlag', ueber], ['jagd', 'Zahlenjagd', jagd]], box, bar);
}
MATHE.add({ id: 'rechner', name: 'Taschenrechner', icon: 'mRechner', make: mtRechner });
