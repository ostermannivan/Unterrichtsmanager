/* ===================== Zufall – alle Namen sichtbar, Gruppen mit Animation, »Nicht zusammen« aus der Mappe, Glücksrad ohne Doppelte ===================== */

/* ---------- Anwesenheit: »Fehlt« aus der Mappe (heute) gilt auch im Unterricht ---------- */
function mpAbsentToday(cid) {
  if (!Vault.open() || !Vault.data.entries) return [];
  const d = Zufall.today();
  return [...new Set(Vault.data.entries.filter((e) => e.cid === cid && e.typ === 'fz' && e.d === d).map((e) => e.sid))];
}

/* ---------- Wer soll nicht zusammenarbeiten? Steht nur in der Mappe (verschlüsselt) ---------- */
function apartAll() { return Vault.open() && Vault.data.mappe ? Object.values(Vault.data.mappe).flatMap((m) => (m && m.apart) || []) : []; }
/* Teams so lange umstellen, bis niemand mit jemandem zusammen ist, mit dem es nicht klappt; dabei möglichst gleich starke Kinder tauschen */
function fixApart(teams, pairs) {
  if (!pairs.length || teams.length < 2) return teams;
  const inT = (t, id) => t.some((x) => x.id === id);
  const clash = (t) => pairs.filter((p) => inT(t, p.a) && inT(t, p.b));
  const total = () => teams.reduce((n, t) => n + clash(t).length, 0);
  for (let it = 0; it < 120; it++) {
    const base = total(); if (!base) break;
    const ti = teams.findIndex((t) => clash(t).length), t = teams[ti], p = clash(t)[0];
    const who = Math.random() < 0.5 ? p.a : p.b, i = t.findIndex((x) => x.id === who);
    let best = null;
    teams.forEach((u, uj) => {
      if (uj === ti) return;
      u.forEach((y, j) => {
        [t[i], u[j]] = [u[j], t[i]];
        const cost = total() * 10 + Math.abs((t[i].st || 3) - (u[j].st || 3)) + Math.random() * 0.1;
        [t[i], u[j]] = [u[j], t[i]];
        if (!best || cost < best.cost) best = { u, j, cost };
      });
    });
    if (!best) break;
    [t[i], best.u[best.j]] = [best.u[best.j], t[i]];
  }
  return teams;
}
async function apartDialog(c) {
  const m = mpData(c.id); if (!m) return toast('Bitte zuerst die Mappe entsperren.');
  const ids = new Set(c.students.map((s) => s.id));
  m.apart = (m.apart || []).filter((p) => ids.has(p.a) && ids.has(p.b));
  if (c.students.length < 2) return toast('Die Klasse braucht mindestens zwei Namen.');
  const sorted = c.students.slice().sort((x, y) => x.name.localeCompare(y.name, 'de')), nm = (id) => (c.students.find((s) => s.id === id) || {}).name || '';
  const opts = () => sorted.map((s) => h('option', { value: s.id }, s.name));
  const a = h('select', { class: 'inp', id: 'apA', 'aria-label': 'Wer' }, opts()), b = h('select', { class: 'inp', id: 'apB', 'aria-label': 'Mit wem nicht' }, opts());
  b.value = sorted[1].id;
  const list = h('div', { class: 'sp-rlist' });
  const paint = () => list.replaceChildren(...(m.apart.length ? m.apart.map((p) => h('div', { class: 'sp-rule ap-rule' }, h('span', nm(p.a)), h('span', { class: 'ap-x' }, icon('x', 16)), h('span', nm(p.b)),
    ibtn('trash', 'Entfernen', () => { m.apart = m.apart.filter((x) => x !== p); Vault.save(); paint(); }))) : [h('p', { class: 'mp-dim' }, 'Noch keine.')]));
  const add = () => {
    if (a.value === b.value) return toast('Bitte zwei verschiedene Kinder wählen.');
    if (m.apart.some((p) => (p.a === a.value && p.b === b.value) || (p.a === b.value && p.b === a.value))) return toast('Das steht schon in der Liste.');
    m.apart.push({ id: uid(), a: a.value, b: b.value }); Vault.save(); paint();
  };
  paint();
  await Dialog.open({ title: 'Nicht zusammen in einer Gruppe', wide: true, body: [list, h('div', { class: 'sp-radd ap-add' }, a, h('span', { class: 'mp-dim' }, 'und'), b, h('button', { type: 'button', class: 'btn primary', id: 'apAdd', onclick: add }, icon('plus', 18), 'Hinzufügen'))],
    buttons: [{ label: 'Fertig', value: true, primary: true }] });
}
function kmToolsBtn(c) {
  const items = [
    ['widgets', 'Übersicht bearbeiten', () => { if (Mappe.tab !== 'uebersicht' || Mappe.extra) Mappe.open('uebersicht'); mpWidgetDialog2(); }],
    ['seat', 'Sitzplan', () => Mappe.open('sitzplan')],
    c ? ['edit', 'Fächer der Klasse', () => (Vault.open() ? kmFaecherDialog(c) : Mappe.open('noten'))] : null,
    c && c.kind !== 'gruppe' ? ['eye', 'Einstufung (nur für dich)', () => mpEinstufung(c)] : null,
    c && c.kind !== 'gruppe' ? ['swap', 'Nicht zusammen in einer Gruppe', () => apartDialog(c)] : null,
    ['tally', 'Strichliste im Halbjahr', () => Mappe.open('striche')],
    c && c.kind === 'gruppe' ? ['edit', 'Gruppe bearbeiten', () => mpGroupDialog(c)] : ['klassen', 'Namen bearbeiten', () => Mappe.open('klassen')]].filter(Boolean);
  return kmIco('tools', 'Werkzeuge', (e) => mpPop(e.currentTarget, items), 'km-toolsi');
}

/* ---------- Gemeinsames: Namen der Klasse als Chips ---------- */
const ZG_COLS = ['#1F6FD0', '#E8890C', '#2E9E5B', '#D8433B', '#8B4FC6', '#0E8C96', '#C2417B', '#6B7F1E', '#B8860B', '#3B5BDB', '#2B8A3E', '#A61E4D'];
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Alle Namen der Klasse; Fehlende ausgegraut, Antippen schaltet für heute um */
function zufPeople() {
  const c = curClass();
  if (!c || !c.students.length) return { c: null, all: Zufall.pool().map((n) => ({ id: n, name: n, nat: n, here: true })) };
  const ab = new Set(Zufall.absentOf(c.id)), out = new Set(Zufall.outOf(c.id));
  const all = c.students.slice().sort((x, y) => x.name.localeCompare(y.name, 'de')).map((s) => ({ id: s.id, name: uNameLF(s), nat: uName(s), here: !ab.has(s.id), out: out.has(s.id) }));
  return { c, all };
}
function zufToggleHere(c, id) {
  const ab = new Set(Zufall.absentOf(c.id)), out = Zufall.outOf(c.id);
  if (ab.has(id)) ab.delete(id); else ab.add(id);
  Zufall.setDay(c.id, ab, out.filter((x) => !ab.has(x)));
}

/* Abstand zwischen zwei Karten: gleichmäßiger Takt, auch große Klassen sind nach knapp drei Sekunden verteilt */
const zgTakt = (n) => clamp(2500 / Math.max(1, n), 60, 150);

/* ---------- Gruppen: erst alle Namen, dann fliegen sie in die Gruppen ---------- */
function zufGruppen(body) {
  const Z = Zufall, { c, all } = zufPeople();
  const last = Z.groups && Z.groups.cid === (c ? c.id : null) && Z.groups.day === Z.today() ? Z.groups : null;
  let mode = last ? last.mode : Store.get('zufall.gmode', 'size'), val = last ? last.val : Store.get('zufall.gval', 4);
  const pool = h('div', { class: 'zg-pool' }), grid = h('div', { class: 'zg-grid' }), info = h('span', { class: 'mp-dim zg-count' });
  const here = () => all.filter((p) => p.here && !p.out);
  const paintPool = () => {
    pool.replaceChildren(...all.map((p) => h('button', { type: 'button', class: 'zg-chip' + (p.here ? '' : ' off') + (p.out ? ' out' : ''), 'data-k': p.id, disabled: !c, title: c ? (p.here ? 'Fehlt heute' : 'Ist da') : '',
      onclick: () => { if (c) zufToggleHere(c, p.id); } }, p.name)));
    info.textContent = here().length + ' dabei';
  };
  const byId = new Map(all.map((p) => [p.id, p]));
  const paintGroups = (groups) => grid.replaceChildren(...groups.map((g, i) => h('div', { class: 'zg-card', style: `--c:${ZG_COLS[i % ZG_COLS.length]};--i:${i}` },
    h('h3', h('i'), (val === 2 && mode === 'size' ? 'Paar ' : 'Gruppe ') + (i + 1), h('small', String(g.length))),
    h('ul', g.map((p) => h('li', { 'data-k': p.id }, p.name))))));
  const show = (groups, animate) => {
    const from = new Map(); body.querySelectorAll('[data-k]').forEach((el) => { if (el.offsetParent) from.set(el.dataset.k, el.getBoundingClientRect()); });
    const btnR = go.getBoundingClientRect();
    pool.hidden = true; back.hidden = false; go.lastChild.textContent = 'Neu mischen';
    paintGroups(groups); grid.hidden = false;
    if (!animate || reduceMotion()) return;
    const layer = h('div', { class: 'zg-layer' }); document.body.append(layer);
    const lis = []; const maxLen = Math.max(...groups.map((g) => g.length));
    for (let r = 0; r < maxLen; r++) groups.forEach((g, gi) => { if (g[r]) lis.push([grid.querySelector(`.zg-card:nth-child(${gi + 1}) li:nth-child(${r + 1})`), gi]); });
    const step = zgTakt(lis.length), FLY = 560, ans = [];
    lis.forEach(([li, gi], k) => {
      if (!li) return;
      const to = li.getBoundingClientRect(), f = from.get(li.dataset.k) || { left: btnR.left + btnR.width / 2 - 40, top: btnR.top, width: 80, height: btnR.height };
      li.style.opacity = '0';
      const fly = h('div', { class: 'zg-fly', style: `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px;--c:${ZG_COLS[gi % ZG_COLS.length]}` }, li.textContent);
      layer.append(fly);
      /* Wurfbahn: steigt weich auf, fällt dann zügig auf den Platz. So ist die Landung ein klarer Moment, genau dann klingt der Anschlag */
      const an = fly.animate([{ transform: `translate(${f.left - to.left}px,${f.top - to.top}px) scale(1)`, opacity: 1, easing: 'cubic-bezier(.2,.6,.4,1)' }, { transform: `translate(${(f.left - to.left) * 0.4}px,${(f.top - to.top) * 0.4 - 36}px) scale(1.1)`, offset: 0.5, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: 'none', opacity: 1 }],
        { duration: FLY, delay: k * step, easing: 'linear', fill: 'backwards' });
      ans.push([an, k * step + FLY, gi]); an.onfinish = () => { li.style.opacity = ''; li.classList.add('land'); fly.remove(); };
    });
    /* Erst wenn die Karten wirklich fliegen, werden die Anschläge auf der Audio-Uhr geplant: je Karte einer, genau zur Landung */
    ZS.ok(); if (ans.length) Promise.all(ans.map((a) => a[0].ready)).then(() => { const jetzt = document.timeline.currentTime; ZS.deal(ans.map(([an, d, gi]) => [(an.startTime + d - jetzt) / 1000, gi]), groups.length); }).catch(() => {});
    setTimeout(() => layer.remove(), lis.length * step + 900);
  };
  const roll = () => {
    const pf = teamPrefs(), ppl = presentPeople(c, pf.kind);
    if (ppl.length < 2) return toast('Für Gruppen braucht es mindestens zwei Anwesende.');
    const g = clamp(mode === 'size' ? Math.ceil(ppl.length / val) : val, 1, ppl.length);
    const groups = makeTeams(ppl, g, { balance: pf.balance && Vault.open() }).map((t) => t.map((p) => byId.get(p.id || p.name) || { id: p.id || p.name, name: p.name }));
    Z.groups = { cid: c ? c.id : null, day: Z.today(), mode, val, ids: groups.map((t) => t.map((p) => p.id)) };
    show(groups, true); const nL = groups.reduce((a, t) => a + t.length, 0); setTimeout(() => { zufConfetti(grid, 0.5); }, reduceMotion() ? 50 : nL * zgTakt(nL) + 570);
  };
  const go = h('button', { type: 'button', class: 'btn primary big', onclick: roll }, icon('shuffle', 24), h('span', 'Auslosen'));
  const back = h('button', { type: 'button', class: 'btn small', hidden: true, onclick: () => { Z.groups = null; grid.hidden = true; pool.hidden = false; back.hidden = true; go.lastChild.textContent = 'Auslosen'; paintPool(); } }, icon('reset', 18), 'Alle Namen');
  const st = stepper(val, 2, 12, (v) => { val = v; Store.set('zufall.gval', v); });
  body.replaceChildren(h('div', { class: 'row center wrap zg-ctl' }, seg([['size', 'Gruppengröße'], ['count', 'Anzahl Gruppen']], mode, (v) => { mode = v; Store.set('zufall.gmode', v); }), st, go, back, info),
    h('div', { class: 'zg-stage' }, pool, grid));
  grid.hidden = true; paintPool();
  if (last) { const groups = last.ids.map((t) => t.map((id) => byId.get(id)).filter(Boolean)).filter((t) => t.length); if (groups.length) show(groups, false); }
}

/* ---------- Name ziehen: alle Namen sichtbar, ein Licht springt und bleibt stehen ---------- */
function zufName(body) {
  const Z = Zufall, { c, all } = zufPeople();
  const big = h('div', { class: 'zuf-name zn-big' }, Z.lastName || '?');
  const pool = h('div', { class: 'zg-pool zn-pool' });
  const chipOf = new Map();
  const paint = () => {
    pool.replaceChildren(...all.map((p) => {
      const i = Z.drawn.indexOf(p.nat), done = i >= 0;
      const el = h('button', { type: 'button', class: 'zg-chip' + (p.here ? '' : ' off') + (done && Z.noRepeat ? ' done' : ''), 'data-k': p.id, disabled: !c || busy,
        onclick: () => { if (c && !busy) zufToggleHere(c, p.id); } }, done ? h('b', { class: 'zn-ord' }, String(i + 1)) : null, p.name);
      chipOf.set(p.id, el); return el;
    }));
  };
  let busy = false;
  const draw = () => {
    if (busy) return;
    let cand = all.filter((p) => p.here); if (Z.noRepeat) cand = cand.filter((p) => !Z.drawn.includes(p.nat));
    if (!all.some((p) => p.here)) return toast('Heute ist niemand da.');
    if (!cand.length) { toast('Alle waren schon dran. Es geht von vorn los.'); Z.drawn = []; paint(); cand = all.filter((p) => p.here); }
    const pick = cand[Math.floor(Math.random() * cand.length)];
    busy = true; go.disabled = true; big.classList.remove('zpop'); big.classList.add('rolling');
    const hops = []; const N = reduceMotion() ? 0 : 16;
    for (let i = 0; i < N; i++) { let x; do { x = cand[Math.floor(Math.random() * cand.length)]; } while (cand.length > 1 && hops.length && x === hops[hops.length - 1]); hops.push(x); }
    if (cand.length > 1 && hops.length && hops[hops.length - 1] === pick) hops.pop();
    hops.push(pick);
    let k = 0;
    const hop = () => {
      chipOf.forEach((el) => el.classList.remove('lit'));
      const p = hops[k], el = chipOf.get(p.id); if (el) el.classList.add('lit');
      big.textContent = p.nat;
      if (k < hops.length - 1) ZS.hop(k, hops.length);
      if (++k < hops.length) return setTimeout(hop, 55 + Math.pow(k / hops.length, 2.2) * 330);
      setTimeout(() => {
        big.classList.remove('rolling'); big.classList.add('zpop'); Z.lastName = pick.nat;
        Z.drawn.push(pick.nat); busy = false; go.disabled = false; paint();
        const el2 = chipOf.get(pick.id); if (el2) el2.classList.add('lit', 'win');
        zufConfetti(big);
      }, 260);
    };
    hop();
  };
  const go = h('button', { type: 'button', class: 'btn primary big', onclick: draw }, icon('shuffle', 24), 'Ziehen');
  body.replaceChildren(big, h('div', { class: 'row center wrap' }, go, toggle('Niemand doppelt', Z.noRepeat, (v) => { Z.noRepeat = v; paint(); }, 'zufNoRep'),
    h('button', { type: 'button', class: 'btn small', onclick: () => { Z.drawn = []; Z.lastName = ''; big.textContent = '?'; big.classList.remove('zpop'); paint(); } }, icon('reset', 18), 'Von vorn')), pool);
  paint();
}

/* ---------- Glücksrad: gezogene Namen verschwinden, wenn »Niemand doppelt« an ist ---------- */
function zufRad(body) {
  const Z = Zufall;
  let custom = Store.get('zufall.radCustom', false), text = Store.get('zufall.radText', 'Aufgabe 1\nAufgabe 2\nAufgabe 3\nJoker'), ang = 0, spinning = false;
  Z.radDrawn = Z.radDrawn || [];
  const cv = h('canvas', { width: 720, height: 720, class: 'zuf-wheel' }), res = h('div', { class: 'zuf-res' });
  const COLS = ['#1F6FD0', '#E8890C', '#2E9E5B', '#D8433B', '#8B4FC6', '#0E8C96', '#C2417B', '#6B7F1E'];
  const named = () => !custom && curClass() && curClass().students.length;
  const all = () => (custom ? text.split('\n').map((s) => s.trim()).filter(Boolean) : Z.pool());
  const used = () => (custom ? Z.radDrawn : Z.drawn);
  const items = () => { const a = all(); return Z.noRepeat ? a.filter((t) => !used().includes(t)) : a; };
  /* Felder mit Gewicht: ein gezogenes Feld schrumpft weg, statt plötzlich zu verschwinden */
  let segs = items().map((t, i) => ({ t, w: 1, col: i }));
  const sync = () => { segs = items().map((t, i) => ({ t, w: 1, col: i })); };
  const paint = () => {
    const x = cv.getContext('2d'), R = 318, W = segs.reduce((s, g) => s + g.w, 0) || 1;
    x.clearRect(0, 0, 720, 720);
    x.save(); x.translate(360, 372); x.beginPath(); x.ellipse(0, 0, R + 16, R + 10, 0, 0, 7); x.fillStyle = 'rgba(0,0,0,.16)'; x.filter = 'blur(14px)'; x.fill(); x.restore(); x.filter = 'none';
    x.save(); x.translate(360, 360);
    const rim = x.createLinearGradient(-R, -R, R, R); rim.addColorStop(0, '#5B6B70'); rim.addColorStop(0.5, '#2C3A3E'); rim.addColorStop(1, '#16211F');
    x.beginPath(); x.arc(0, 0, R + 22, 0, 7); x.fillStyle = rim; x.fill();
    x.rotate(ang);
    const n = segs.length; let a0 = 0;
    segs.forEach((g, i) => {
      const a = (g.w / W) * 2 * Math.PI; if (a <= 0.0001) return;
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a0, a0 + a); x.closePath();
      let ci = g.col % COLS.length; if (i === n - 1 && n > 1 && ci === segs[0].col % COLS.length) ci = (ci + 1) % COLS.length; const col = COLS[ci];
      const gr = x.createRadialGradient(0, 0, R * 0.15, 0, 0, R); gr.addColorStop(0, col); gr.addColorStop(0.82, col); gr.addColorStop(1, 'rgba(0,0,0,.25)');
      x.fillStyle = col; x.fill(); x.fillStyle = gr; x.fill();
      x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; x.stroke();
      x.save(); x.rotate(a0 + a / 2); x.globalAlpha = Math.min(1, g.w * 1.4); x.fillStyle = '#fff'; x.textAlign = 'right'; x.textBaseline = 'middle';
      x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 4; x.shadowOffsetY = 1;
      let fs = clamp(Math.floor((R * a) / 2.2), 11, 34); const t = named() ? wheelName(g.t) : g.t;
      x.font = `700 ${fs}px ui-rounded, system-ui, sans-serif`;
      while (fs > 11 && x.measureText(t).width > R - 20 - Math.max(64, (fs * 1.1) / a)) { fs--; x.font = `700 ${fs}px ui-rounded, system-ui, sans-serif`; }
      if (fs * 0.9 < R * a) x.fillText(t, R - 20, 0); x.restore();
      x.save(); x.rotate(a0); x.beginPath(); x.arc(R + 11, 0, 6, 0, 7); const pg = x.createRadialGradient(R + 9, -2, 1, R + 11, 0, 7); pg.addColorStop(0, '#FFFFFF'); pg.addColorStop(1, '#B8BEC2'); x.fillStyle = pg; x.fill(); x.restore();
      a0 += a;
    });
    x.rotate(-ang);
    const gl = x.createLinearGradient(0, -R, 0, R * 0.2); gl.addColorStop(0, 'rgba(255,255,255,.28)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    x.beginPath(); x.ellipse(0, -R * 0.38, R * 0.86, R * 0.58, 0, 0, 7); x.fillStyle = gl; x.fill();
    const hub = x.createRadialGradient(-10, -12, 4, 0, 0, 44); hub.addColorStop(0, '#FFFFFF'); hub.addColorStop(0.6, '#DDE2E5'); hub.addColorStop(1, '#9AA4AA');
    x.beginPath(); x.arc(0, 0, 42, 0, 7); x.fillStyle = hub; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 10; x.fill(); x.shadowBlur = 0; x.restore();
    x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 8; x.shadowOffsetY = 3;
    const pt = x.createLinearGradient(338, 0, 382, 0); pt.addColorStop(0, '#2C3A3E'); pt.addColorStop(0.5, '#4F6166'); pt.addColorStop(1, '#16211F');
    x.beginPath(); x.moveTo(360 - 24, 6); x.lineTo(360 + 24, 6); x.lineTo(360, 62); x.closePath(); x.fillStyle = pt; x.fill(); x.restore();
    x.beginPath(); x.moveTo(360 - 24, 6); x.lineTo(360 + 24, 6); x.lineTo(360, 62); x.closePath(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 3; x.stroke();
  };
  /* Feld unter dem Zeiger: Zeiger oben (−90°) */
  const under = () => {
    const W = segs.reduce((s, g) => s + g.w, 0), at = ((-Math.PI / 2 - ang) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    let a0 = 0; for (const g of segs) { const a = (g.w / W) * 2 * Math.PI; if (at < a0 + a) return g; a0 += a; } return segs[segs.length - 1];
  };
  const shrink = (g) => {
    const t0 = performance.now(), D = reduceMotion() ? 1 : 700;
    const st = (t) => { const p = Math.min(1, (t - t0) / D); g.w = 1 - (1 - Math.pow(1 - p, 3)); paint(); if (p < 1) requestAnimationFrame(st); else { segs = segs.filter((x) => x !== g); paint(); } };
    requestAnimationFrame(st);
  };
  const spin = () => {
    if (spinning) return;
    if (!all().length || all().length < 2) return toast('Das Rad braucht mindestens zwei Einträge.');
    if (!items().length) { toast('Alle waren schon dran. Es geht von vorn los.'); used().length = 0; sync(); paint(); }
    if (segs.length === 1) { const g = segs[0]; res.textContent = g.t; if (Z.noRepeat) used().push(g.t); toast('Das war der letzte Eintrag.'); sync(); paint(); return; }
    spinning = true; res.textContent = ''; res.classList.remove('zpop');
    let lastPeg = Math.floor((ang * segs.length) / (2 * Math.PI));
    const from = ang, to = ang + Math.PI * 2 * (5 + Math.random() * 2) + Math.random() * Math.PI * 2, t0 = performance.now(), D = 4200;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 4); ang = from + (to - from) * e; paint();
      const pg = Math.floor((ang * segs.length) / (2 * Math.PI)); if (pg !== lastPeg) { lastPeg = pg; ZS.peg(1 - p); }
      if (p < 1) return requestAnimationFrame(step);
      spinning = false; ang %= Math.PI * 2;
      const g = under(); res.textContent = g.t; res.classList.add('zpop'); zufConfetti(res, 0.7);
      if (Z.noRepeat) { used().push(g.t); setTimeout(() => shrink(g), 900); }
    };
    requestAnimationFrame(step);
  };
  const ta = h('textarea', { class: 'inp', id: 'radText', rows: 6, placeholder: 'Ein Eintrag je Zeile', oninput: (e) => { text = e.target.value; Store.set('zufall.radText', text); Z.radDrawn = []; sync(); paint(); } }); ta.value = text; ta.hidden = !custom;
  cv.onclick = spin;
  body.replaceChildren(h('div', { class: 'zuf-rad' }, h('div', { class: 'zuf-wheel-wrap' }, cv), h('div', { class: 'zuf-rad-side' }, res,
    h('button', { type: 'button', class: 'btn primary big', onclick: spin }, 'Drehen'),
    toggle('Niemand doppelt', Z.noRepeat, (v) => { Z.noRepeat = v; sync(); paint(); }, 'radNoRep'),
    h('button', { type: 'button', class: 'btn small', onclick: () => { used().length = 0; res.textContent = ''; sync(); paint(); } }, icon('reset', 18), 'Von vorn'),
    toggle('Eigene Einträge statt Namen', custom, (v) => { custom = v; Store.set('zufall.radCustom', v); ta.hidden = !v; sync(); paint(); }, 'radCustom'), ta)));
  paint();
}
