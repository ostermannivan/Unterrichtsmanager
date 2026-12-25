/* ---------- Unterricht: Teams und Sitzplan groß zeigen. Hier erscheinen nur Namen und Farben. ---------- */
registerTool({
  id: 'teams', name: 'Teams', short: 'Teams', icon: 'team', group: 'fuehrung',
  create(root) {
    const body = h('div', { class: 'tm-body' });
    let n = Store.get('tm.n', 4);
    const draw = () => {
      const sitz = Store.get('sitz.show', null), c = curClass();
      const head = h('div', { class: 'row between wrap tm-head' },
        sitz ? h('div', { class: 'row tm-sitzhead' }, h('h2', 'Sitzplan'), h('button', { type: 'button', class: 'btn small', onclick: () => { Store.set('sitz.show', null); draw(); } }, icon('team', 18), 'Zu den Teams')) : h('span'),
        !sitz ? h('div', { class: 'row wrap' }, stepper(n, 2, 12, (v) => { n = v; Store.set('tm.n', v); }, (v) => v + ' Teams'),
          h('button', { type: 'button', class: 'btn primary', onclick: () => { const pf = teamPrefs(), ppl = presentPeople(c, pf.kind); if (ppl.length < 2) return toast('Bitte oben eine Klasse mit Namen wählen.'); teamsPublish(c, makeTeams(ppl, n, { balance: pf.balance && Vault.open() }), pf.kind); draw(); } }, icon('shuffle', 20), 'Teams bilden')) : null);
      if (sitz) {
        const cl = S.classes.find((x) => x.id === sitz) || c, m = cl && mpData(cl.id);
        if (!cl || !m || !Object.keys(m.sitz.pos).length) { body.replaceChildren(head, emptyState('seat', 'Noch kein Sitzplan', 'Den Sitzplan legst du in der Mappe unter »Sitzplan« an.')); return; }
        const room = spRoomStatic(cl, m, 'sp-room show');
        const wrap = h('div', { class: 'sp-wrap big' }, room);
        body.replaceChildren(head, wrap);
        const fit = () => { const w = wrap.clientWidth, hh = wrap.clientHeight; if (!w) return; const k = Math.min(w / SP_W, hh / SP_H); room.style.transform = `scale(${k})`; room.style.left = Math.max(0, (w - SP_W * k) / 2) + 'px'; };
        requestAnimationFrame(fit); new ResizeObserver(fit).observe(wrap); return;
      }
      const last = Store.get('teams.last', null);
      if (!last || !last.teams.length) { body.replaceChildren(head, emptyState('team', 'Noch keine Teams', 'Hier oben Teams bilden oder in der Mappe unter »Teams« einteilen und an die Tafel schicken.')); return; }
      body.replaceChildren(head, h('div', { class: 'tm-grid', style: `--n:${last.teams.length}` }, last.teams.map((t) => h('div', { class: 'tm-team', style: `--c:${bandHex(t.color)};--ink:${bandInk(t.color)}` }, h('h2', t.name), h('ul', t.members.map((x) => h('li', x)))))));
    };
    root.append(body);
    bus.on('teams', draw); bus.on('class', draw);
    this.draw = draw; draw();
  },
  onShow() { if (this.draw) this.draw(); },
});

/* ---------- Leise-Szene: Wenn es leise ist, kommen Tiere. Wird es zu laut, laufen sie weg. ---------- */
/* boden/luft = Figuren aus FIG; kulisse = [Figur, links %, unten %, Breite in vmin]; wort = Mehrzahl für die Anzeige */
const SZENEN = {
  advent: { name: 'Weihnachtswald', sky: ['#0B1A36', '#1F3B6B', '#5E7FB1'], hills: ['#A9BEDC', '#D3E0F0', '#FFFFFF'], part: 'snow', moon: true,
    kulisse: [['tanneS', 6, 40, 30], ['tanneS', 17, 43, 22], ['haus', 31, 38, 30], ['tanneS', 45, 43, 21], ['christbaum', 57, 38, 32], ['tanneS', 70, 43, 24], ['tanneS', 83, 41, 30], ['tanneS', 95, 42, 24], ['schneemann', 76, 33, 19], ['geschenk', 51, 34, 10], ['geschenk', 64, 33, 13]], boden: ['reh', 'hase', 'fuchs', 'hoernchen', 'igel', 'eisbaer', 'pinguin'], luft: ['eule', 'rotkehlchen', 'taube'] },
  winter: { name: 'Winterwald', sky: ['#24406E', '#5C83B9', '#A9C4E4'], hills: ['#B4C8E2', '#DAE6F4', '#FAFCFF'], part: 'snow',
    kulisse: [['berg', 24, 43, 62], ['berg', 74, 43, 78], ['tanneS', 5, 40, 30], ['tanneS', 15, 42, 22], ['tanneS', 40, 42, 23], ['tanneS', 48, 40, 29], ['tanneS', 88, 41, 25], ['tanneS', 96, 39, 32], ['schneemann', 66, 34, 20]], boden: ['reh', 'hase', 'fuchs', 'hoernchen', 'dachs', 'wolf', 'pinguin'], luft: ['eule', 'rotkehlchen', 'blaumeise'] },
  fruehling: { name: 'Frühlingswiese', sky: ['#8FD0F5', '#C4E8FA', '#EEF9FF'], hills: ['#7FC27A', '#9ED68A', '#B9E39C'], part: 'petals', wolken: true,
    kulisse: [['kirschbaum', 9, 39, 34], ['baum', 29, 42, 26], ['kirschbaum', 73, 41, 28], ['baum', 91, 39, 36], ['tulpe', 19, 32, 14], ['blume', 41, 34, 13], ['tulpe', 58, 33, 13], ['blume', 82, 30, 15], ['tulpe', 97, 27, 14]], boden: ['hase', 'igel', 'schaf', 'kueken', 'hoernchen', 'frosch', 'marienkaefer', 'reh'], luft: ['schmetterling', 'biene', 'blaumeise', 'schmetterling'] },
  sommer: { name: 'Am Strand', sky: ['#3BA7E5', '#86CCF2', '#D3EEFB'], hills: ['#2B8FD0', '#F3DDA0', '#F8E8BC'], part: 'sun', sea: true, wolken: true,
    kulisse: [['palme', 8, 33, 40], ['palme', 93, 32, 44], ['schirm', 30, 28, 28], ['burg', 66, 27, 18], ['muschel', 47, 24, 7], ['muschel', 82, 21, 9], ['stein', 19, 27, 11]], boden: ['krabbe', 'schildkroete', 'robbe', 'flamingo', 'seestern', 'krabbe'], luft: ['moewe', 'papagei', 'moewe'] },
  herbst: { name: 'Herbstwald', sky: ['#F2A65A', '#F7C98B', '#FCE6C5'], hills: ['#A8632A', '#C08038', '#D6A058'], part: 'leaves',
    kulisse: [['baumH', 8, 39, 34], ['baumR', 24, 42, 26], ['tanne', 38, 42, 24], ['baumH', 68, 42, 26], ['baumR', 88, 39, 36], ['pilz', 17, 31, 10], ['kuerbis', 52, 33, 12], ['pilz', 60, 34, 8], ['kuerbis', 79, 30, 14], ['pilz', 97, 26, 11]], boden: ['igel', 'hoernchen', 'fuchs', 'dachs', 'wildschwein', 'reh', 'baer'], luft: ['eule', 'fledermaus', 'kraehe'] },
  meer: { name: 'Unter Wasser', sky: ['#04506F', '#0A7FA8', '#43B7D8'], hills: ['#B9A06E', '#DCC38E', '#F1DEB4'], part: 'bubbles', wasser: true,
    kulisse: [['seegras', 6, 36, 28], ['koralle', 18, 33, 22], ['stein', 30, 33, 22], ['koralle2', 40, 31, 15], ['seegras', 55, 35, 24], ['koralle', 72, 33, 26], ['stein', 85, 31, 24], ['seegras', 95, 33, 32], ['muschel', 49, 25, 8], ['koralle2', 79, 26, 13]], boden: ['krabbe', 'krake', 'schildkroete', 'seestern'], luft: ['fisch1', 'fisch2', 'fisch3', 'kugelfisch', 'delfin', 'wal', 'hai', 'qualle', 'seepferd'], oft: 0.65 },
  weltall: { name: 'Weltall', sky: ['#05040F', '#15123A', '#2C2468'], hills: ['#5B4E8C', '#7A6BB0', '#9C8FD0'], part: 'stars', wort: 'Besucher', eins: 'Besucher',
    kulisse: [['saturn', 82, 72, 34], ['erde', 15, 66, 22], ['mond', 60, 82, 11], ['station', 24, 35, 44], ['stein', 6, 33, 20], ['stein', 90, 32, 26], ['krater', 50, 27, 26], ['krater', 74, 16, 34], ['krater', 14, 12, 30]], boden: ['alien', 'roboter', 'rover', 'alien', 'astronaut'], luft: ['rakete', 'ufo', 'satellit', 'komet', 'astronaut'], oft: 0.45 },
  bauernhof: { name: 'Bauernhof', sky: ['#7EC8F0', '#B6E1F7', '#E8F6FD'], hills: ['#83B95C', '#A5CF72', '#C8DF8E'], part: null, wolken: true,
    kulisse: [['baum', 6, 41, 30], ['scheune', 23, 39, 42], ['zaun', 52, 40, 30], ['zaun', 71, 40, 30], ['baum', 93, 40, 34], ['traktor', 42, 34, 24], ['heu', 80, 34, 14], ['heu', 87, 33, 16], ['sonnenblume', 11, 30, 20], ['sonnenblume', 97, 27, 21]], boden: ['kuh', 'schwein', 'schaf', 'hahn', 'pferd', 'ziege', 'ente', 'kueken'], luft: ['blaumeise', 'biene', 'schmetterling'] },
  dino: { name: 'Dinozeit', sky: ['#E9A15B', '#F4C27F', '#FBE2B5'], hills: ['#6F8F3B', '#88A84A', '#A3BD62'], part: null, wort: 'Dinos', eins: 'Dino',
    kulisse: [['vulkan', 68, 42, 58], ['palme', 7, 38, 40], ['palme', 20, 41, 28], ['farn', 32, 37, 18], ['stein', 46, 38, 18], ['palme', 94, 36, 42], ['farn', 84, 33, 20], ['farn', 13, 29, 22], ['stein', 60, 33, 14]], boden: ['langhals', 'trex', 'triceratops', 'stegosaurus', 'langhals', 'triceratops'], luft: ['flugsaurier', 'libelle', 'flugsaurier'] },
};
function szeneAuto() {
  const d = new Date(), m = d.getMonth() + 1, day = d.getDate();
  if (m === 12 && day <= 26) return 'advent';
  if (m === 12 || m <= 2) return 'winter';
  if (m <= 5) return 'fruehling';
  if (m <= 8) return 'sommer';
  return 'herbst';
}
const Szene = {
  key: Store.get('szene.key', 'auto'), goal: Store.get('szene.goal', 10), tempo: Store.get('szene.tempo', 'mittel'),
  animals: [], come: 0, scared: 0, quietT: 0, last: 0, raf: 0, ui: null, state: 'g', parts: [], won: false, stats: { come: 0, flee: 0 },
  scene() { return SZENEN[this.key === 'auto' ? szeneAuto() : this.key] || SZENEN.winter; },
  interval() { return { langsam: 11000, mittel: 6500, schnell: 3500 }[this.tempo] || 6500; },
  build(stage) {
    const sc = this.scene(), W = 1000, H = 600;
    stage.style.setProperty('--sky1', sc.sky[0]); stage.style.setProperty('--sky2', sc.sky[1]); stage.style.setProperty('--sky3', sc.sky[2]);
    const hill = (y, amp, col, seed) => { let d = `M0 ${H} L0 ${y}`; for (let x = 0; x <= W; x += 50) d += ` L${x} ${(y + Math.sin(x / 140 + seed) * amp + Math.sin(x / 47 + seed * 2) * amp * 0.25).toFixed(1)}`; return sv('path', { d: d + ` L${W} ${H} Z`, fill: col }); };
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', class: 'sz-land' },
      sc.sea ? [sv('rect', { x: 0, y: 330, width: W, height: 120, fill: sc.hills[0] }), [348, 366, 386].map((y, i) => sv('path', { class: 'sz-welle', style: `animation-delay:${-i * 1.4}s`, d: 'M-60 ' + y + ' q15 -7 30 0'.repeat(1) + ' t30 0'.repeat(38), fill: 'none', stroke: '#fff', 'stroke-width': 2.5, opacity: 0.35 - i * 0.05 }))] : hill(340, 26, sc.hills[0], 1.3),
      hill(400, 20, sc.hills[1], 2.1), hill(455, 14, sc.hills[2], 0.4));
    const decor = h('div', { class: 'sz-decor' }, sc.wolken ? [[12, 9, 26, 90], [58, 17, 20, 120], [84, 6, 30, 105]].map(([x, y, w, t], i) => h('u', { style: `left:${x}%;top:${y}%;width:${w}vmin;animation-duration:${t}s;animation-delay:${-i * 31}s` })) : null, sc.wasser ? h('div', { class: 'sz-strahl' }) : null,
      sc.kulisse.map(([id, x, y, w]) => { const el = figEl(id); el.style.cssText = `left:${x}%;bottom:${y}%;width:${w}vmin`; return el; }));
    const cv = h('canvas', { class: 'sz-parts' });
    const layer = h('div', { class: 'sz-animals' });
    stage.replaceChildren(sc.moon || sc.part === 'sun' ? h('div', { class: 'sz-sun' + (sc.moon ? ' moon' : '') }) : '', svg, decor, cv, layer);
    this.animals = []; this.parts = []; return { cv, layer };
  },
  spawn() {
    const u = this.ui, sc = this.scene(); if (!u || this.animals.length >= 16) return;
    const fly = Math.random() < (sc.oft || 0.3), list = fly ? sc.luft : sc.boden, da = this.animals.map((a) => a.id), frei = list.filter((x) => !da.includes(x)), id = mtPick(frei.length ? frei : list), F = FIG[id];
    const fromLeft = Math.random() < 0.5, depth = Math.random();
    /* platz = Abstand zur nächsten Figur; gewählt wird die freieste von acht Stellen. Boden: y sind die Füße, je weiter vorn, desto größer */
    const y = fly ? 16 + Math.random() * 26 : 66 + depth * 25, platz = (q) => Math.min(...this.animals.filter((a) => a.fly === fly).map((a) => Math.hypot(a.x - q, (a.y - y) * 1.6)), 99), x = Array.from({ length: 8 }, () => 7 + Math.random() * 86).reduce((a, q) => (platz(q) > platz(a) ? q : a)), w = 21 * F.g * (fly ? 0.75 + Math.random() * 0.2 : 0.72 + depth * 0.42);
    const fig = figEl(id), el = h('span', { class: 'sz-a ' + (fly ? 'fly' : 'boden'), 'data-f': id, style: `left:${fromLeft ? -14 : 114}%;top:${y}%;width:${w.toFixed(1)}vmin;z-index:${Math.round(y)};--v:${(-Math.random() * 3).toFixed(2)}s` }, fly ? null : h('u'), fig);
    el.classList.toggle('flip', fromLeft); u.layer.append(el);
    const a = { el, x, y, fly, id }; this.animals.push(a);
    a.kind = 'k-' + (!fly && F.k === 'schweb' ? 'watschel' : F.k); el.classList.add(a.kind); a.busyUntil = performance.now() + 3800;
    requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('walk'); el.style.left = x + '%'; setTimeout(() => el.classList.remove('walk'), 3600); }));
    this.stats.come++; this.drawHud();
    if (!this.won && this.animals.length >= this.goal) { this.won = true; Snd.play('tusch'); this.celebrate(); }
  },
  flee() {
    this.animals.forEach((a) => { a.el.style.transition = ''; a.el.classList.remove('walk', 'a-hop', 'a-peck', 'a-spin'); });
    if (!this.animals.length) return;
    this.stats.flee += this.animals.length;
    this.animals.forEach((a) => { const left = a.x < 50; a.el.classList.remove('nervous'); a.el.classList.add('flee'); a.el.classList.toggle('flip', !left); a.el.style.left = (left ? -15 : 115) + '%'; if (a.fly) a.el.style.top = '-15%'; setTimeout(() => a.el.remove(), 1200); });
    this.animals = []; this.won = false; this.drawHud();
  },
  celebrate() {
    const u = this.ui; if (!u) return;
    const box = h('div', { class: 'sz-win' }, h('b', 'Geschafft!'), h('span', this.goal + ' ' + this.wort(2) + ' sind da. So leise war es richtig gut.'));
    u.stage.append(box); setTimeout(() => box.classList.add('out'), 5200); setTimeout(() => box.remove(), 6000);
    this.animals.forEach((a, i) => { a.el.style.setProperty('--cd', (i * 0.08).toFixed(2) + 's'); this.act(a, 'a-cheer', 2400 + i * 80); });
  },
  wort(n) { const sc = this.scene(); return n === 1 ? sc.eins || 'Tier' : sc.wort || 'Tiere'; },
  act(a, cls, ms) { a.el.classList.add(cls); a.busyUntil = performance.now() + ms + 200; setTimeout(() => a.el.classList.remove(cls), ms); },
  wander(a) {
    const dx = (4 + Math.random() * 12) * (Math.random() < 0.5 ? -1 : 1);
    const nx = clamp(a.x + dx, 6, 94), dist = Math.abs(nx - a.x); if (dist < 2) return;
    let ny = a.y; if (a.fly) ny = clamp(a.y + (Math.random() - 0.5) * 14, 14, 44); else ny = clamp(a.y + (Math.random() - 0.5) * 6, 65, 92);
    const t = Math.max(1.1, dist * ({ 'k-kriech': 0.42, 'k-watschel': 0.3, 'k-schweb': 0.3, 'k-flug': 0.09 }[a.kind] || (a.fly ? 0.14 : 0.22)));
    a.el.classList.toggle('flip', nx > a.x);
    a.el.style.transition = `left ${t}s ease-in-out, top ${t}s ease-in-out`;
    a.el.classList.add('walk'); a.el.style.left = nx + '%'; a.el.style.top = ny + '%';
    if (!a.fly) a.el.style.zIndex = Math.round(ny); a.x = nx; a.y = ny; a.busyUntil = performance.now() + t * 1000 + 300;
    setTimeout(() => { a.el.classList.remove('walk'); a.el.style.transition = ''; }, t * 1000);
  },
  /* Zwischendurch macht ein Tier etwas */
  idle() {
    if (this.state !== 'g' || !this.animals.length) return;
    const now = performance.now(); if (!this.idleNext) this.idleNext = now + 1500;
    if (now < this.idleNext) return;
    this.idleNext = now + 900 + Math.random() * 2200 / Math.max(1, Math.sqrt(this.animals.length) / 2);
    const free = this.animals.filter((a) => !(a.busyUntil > now) && !a.el.classList.contains('flee')); if (!free.length) return;
    const a = free[Math.floor(Math.random() * free.length)], r = Math.random();
    if (!a.fly) { if (r < 0.4) this.wander(a); else if (r < 0.55) this.act(a, 'a-hop', 700); else if (r < 0.8) this.act(a, 'a-peck', 1100); else { a.el.classList.toggle('flip'); a.busyUntil = now + 1200; } }
    else if (r < 0.75) this.wander(a); else if (a.kind === 'k-schweb') this.act(a, 'a-spin', 1600); else if (a.kind !== 'k-flug') { a.el.classList.toggle('flip'); a.busyUntil = now + 1000; }
  },
  setState(s) {
    if (s === this.state) return; const was = this.state; this.state = s;
    this.animals.forEach((a) => a.el.classList.toggle('nervous', s === 'y'));
    if (s === 'r') this.flee();
    if (s === 'g' && was !== 'g') this.quietT = this.interval() * 0.5;
    this.drawHud();
  },
  drawHud() {
    const u = this.ui; if (!u) return;
    const n = this.animals.length;
    u.msg.textContent = this.state === 'r' ? 'Zu laut! Alle ' + this.wort(2) + ' sind weg.' : this.state === 'y' ? 'Psst, die ' + this.wort(2) + ' werden unruhig.' : n ? n + ' ' + this.wort(n) + (n === 1 ? ' ist' : ' sind') + ' schon da. Bleibt leise!' : 'Wenn es leise ist, kommen die ' + this.wort(2) + '.';
    u.hud.dataset.s = this.state;
    u.count.textContent = n + ' / ' + this.goal;
    u.bar.style.width = Math.min(100, (n / this.goal) * 100) + '%';
    u.mic.replaceChildren(icon('mic', 20), Ampel.on ? 'Mikrofon aus' : 'Mikrofon ein');
    u.mic.classList.toggle('on', Ampel.on);
  },
  loop() {
    const u = this.ui; if (!u || !u.stage.isConnected || document.hidden) { this.raf = 0; return; }
    this.raf = requestAnimationFrame(() => this.loop());
    const now = performance.now(), dt = Math.min(200, now - (this.last || now)); this.last = now;
    this.setState(Ampel.state);
    if (this.state === 'g') { this.quietT += dt; if (this.quietT >= this.interval()) { this.quietT = 0; this.spawn(); } }
    this.drawParts(dt);
    this.idle();
  },
  drawParts(dt) {
    const u = this.ui, sc = this.scene(), cv = u.cv; if (!sc.part || sc.part === 'sun') return;
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (!W) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); this.parts = []; }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    const N = { snow: 140, petals: 40, leaves: 30, bubbles: 40, stars: 160 }[sc.part] || 0;
    while (this.parts.length < N) this.parts.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 3, v: 0.3 + Math.random(), p: Math.random() * 6.28 });
    const k = dt / 16;
    this.parts.forEach((p) => {
      p.p += 0.02 * k;
      if (sc.part === 'stars') { x.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(p.p)); x.fillStyle = '#fff'; x.beginPath(); x.arc(p.x, p.y * 0.6, p.r * 0.6, 0, 7); x.fill(); return; }
      if (sc.part === 'bubbles') { p.y -= p.v * k * 0.8; p.x += Math.sin(p.p) * 0.3; if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; } x.globalAlpha = 0.5; x.strokeStyle = '#E6FBFF'; x.lineWidth = 1.5; x.beginPath(); x.arc(p.x, p.y, p.r * 2, 0, 7); x.stroke(); return; }
      p.y += p.v * k * (sc.part === 'snow' ? 0.9 : 0.7); p.x += Math.sin(p.p) * 0.6 * k + (sc.part === 'snow' ? 0 : 0.4 * k);
      if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; } if (p.x > W + 10) p.x = -10;
      x.globalAlpha = sc.part === 'snow' ? 0.85 : 0.9;
      if (sc.part === 'snow') { x.fillStyle = '#fff'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); }
      else { x.save(); x.translate(p.x, p.y); x.rotate(p.p); x.fillStyle = sc.part === 'petals' ? '#F7B6CF' : ['#D9531E', '#E8912B', '#B8401A'][Math.floor(p.r) % 3]; x.beginPath(); x.ellipse(0, 0, p.r * 2.4, p.r * 1.2, 0, 0, 7); x.fill(); x.restore(); }
    });
    x.globalAlpha = 1;
  },
  start() { if (!this.raf) { this.last = 0; this.loop(); } },
};
registerTool({
  id: 'szene', name: 'Leise-Szene', short: 'Szene', icon: 'scene', group: 'fuehrung',
  create(root) {
    const Z = Szene, stage = h('div', { class: 'sz-stage' });
    const msg = h('div', { class: 'sz-msg' }), count = h('b'), bar = h('i');
    /* Tacho der Ampel, dezent und nur zum Ablesen */
    const ta = AmpGauge.build(); ta.hy.remove(); ta.hr.remove(); ta.svg.setAttribute('aria-label', 'Lautstärke'); AmpGauge.uis.push(ta); AmpGauge.draw();
    const mic = h('button', { type: 'button', class: 'sz-btn', onclick: () => { if (Ampel.on) Ampel.stop(); else Ampel.start().then(() => Z.drawHud()); Z.drawHud(); } });
    const manual = h('span', { class: 'sz-manual' }, [['g', 'Leise'], ['y', 'Unruhig'], ['r', 'Zu laut']].map(([s, l]) => h('button', { type: 'button', class: 'sz-st sz-' + s, title: l + ' (von Hand)', onclick: () => { if (Ampel.on) return toast('Bei eingeschaltetem Mikrofon schaltet die Szene selbst.'); Ampel.setState(s); } }, l)));
    const settings = h('button', { type: 'button', class: 'sz-btn', onclick: async () => {
      const sel = h('select', { class: 'inp', id: 'szKey' }, h('option', { value: 'auto' }, 'Passend zur Jahreszeit (' + SZENEN[szeneAuto()].name + ')'), Object.entries(SZENEN).map(([k, v]) => h('option', { value: k }, v.name))); sel.value = Z.key;
      let goal = Z.goal, tempo = Z.tempo;
      const ok = await Dialog.open({ title: 'Leise-Szene einstellen', body: [h('label', { class: 'field' }, h('span', 'Szene'), sel), h('div', { class: 'row wrap' }, h('span', 'Ziel'), stepper(goal, 3, 16, (v) => { goal = v; }, (v) => v)), h('div', { class: 'row wrap' }, h('span', 'Tempo'), seg([['langsam', 'langsam'], ['mittel', 'mittel'], ['schnell', 'schnell']], tempo, (v) => { tempo = v; })), h('p', { class: 'hint' }, 'Bei Grün kommt eine Figur dazu, Gelb macht sie unruhig, Rot verscheucht alle.')], buttons: [{ label: 'Abbrechen', value: false }, { label: 'Übernehmen', value: true, primary: true }] });
      if (!ok) return; Z.key = sel.value; Z.goal = goal; Z.tempo = tempo; Store.set('szene.key', Z.key); Store.set('szene.goal', goal); Store.set('szene.tempo', tempo); rebuild();
    } }, icon('gear', 20), 'Szene');
    const hud = h('div', { class: 'sz-hud' }, msg, h('div', { class: 'sz-goal' }, count, h('span', { class: 'sz-bar' }, bar)));
    const foot = h('div', { class: 'sz-foot' }, h('button', { type: 'button', class: 'sz-btn', title: 'Zurück zur Lautstärkeampel', onclick: () => Shell.show('ampel') }, icon('back', 20), 'Ampel'), mic, h('span', { class: 'spacer' }), manual, h('button', { type: 'button', class: 'sz-btn', onclick: () => { Z.flee(); Z.stats = { come: 0, flee: 0 }; Z.won = false; Z.drawHud(); } }, icon('reset', 20), 'Neu'), settings);
    root.append(h('div', { class: 'sz' }, stage, hud, h('div', { class: 'sz-tacho' }, ta.svg), foot));
    const rebuild = () => { const r = Z.build(stage); Z.ui = { stage, msg, count, bar, mic, hud, cv: r.cv, layer: r.layer }; Z.won = false; Z.drawHud(); };
    rebuild(); this.rebuild = rebuild;
  },
  onShow() { Szene.state = Ampel.state; Szene.drawHud(); Szene.start(); },
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && Szene.ui && Szene.ui.stage.isConnected) Szene.start(); });

