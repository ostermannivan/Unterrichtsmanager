/* ---------- Zwei Reiter: »Mappe« (nur für mich) und »Unterricht« (für die Klasse, Tafel und Beamer) ---------- */
Object.assign(ICONS, {
  team: '<circle cx="7" cy="8" r="2.6"/><circle cx="17" cy="8" r="2.6"/><path d="M2.5 19c0-2.8 2-4.8 4.5-4.8S11.5 16.2 11.5 19M12.5 19c0-2.8 2-4.8 4.5-4.8s4.5 2 4.5 4.8"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.5 3.7 4.7M16 6h3.5c0 3-1.5 4.5-3.7 4.7M12 13v4M8.5 20.5h7M10 17h4l.5 3.5h-5z"/>',
  seat: '<rect x="4" y="5" width="7" height="5" rx="1.2"/><rect x="13" y="5" width="7" height="5" rx="1.2"/><rect x="4" y="14" width="7" height="5" rx="1.2"/><rect x="13" y="14" width="7" height="5" rx="1.2"/>',
  scene: '<path d="M3 18c3-3 5.5-4.5 9-4.5s6 1.5 9 4.5"/><circle cx="17" cy="7" r="2.5"/><path d="M6.5 13.5 9 9l2.5 4"/><path d="M3 21h18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  users: '<circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  moon: '<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
  group: '<circle cx="12" cy="7" r="2.6"/><circle cx="5.5" cy="10" r="2.2"/><circle cx="18.5" cy="10" r="2.2"/><path d="M7.5 20c0-3 2-5 4.5-5s4.5 2 4.5 5M1.5 19c0-2.4 1.6-4 4-4M22.5 19c0-2.4-1.6-4-4-4"/>',
});

const Mode = {
  MAPPE: ['mappe', 'noten', 'aufgaben', 'klassen', 'archiv', 'heute'],
  cur: Store.get('mode', 'unterricht') === 'mappe' ? 'mappe' : 'unterricht',
  busy: false,
  sw: null,
  init() {
    this.sw = seg([['mappe', 'Mappe'], ['unterricht', 'Unterricht']], this.cur, (v) => this.set(v));
    this.sw.classList.add('mode-sw'); this.sw.title = 'Mappe: nur für dich. Unterricht: das, was die Klasse sehen darf.';
    $('#top').prepend(this.sw);
    this.themeBtn = h('button', { type: 'button', class: 'ibtn', id: 'btnTheme', onclick: () => this.toggleTheme() });
    $('#btnSound').before(this.themeBtn);
    this.applyBody();
  },
  /* Hell oder dunkel: Mappe und Unterricht merken sich ihr Design getrennt */
  isDark() { return document.documentElement.dataset.theme === 'dark'; },
  toggleTheme() {
    const v = this.isDark() ? 'hell' : 'dunkel';
    if (this.cur === 'mappe') S.settings.mappeTheme = v; else S.settings.theme = v;
    save('settings'); Shell.applyTheme();
  },
  paintTheme(dark) {
    if (!this.themeBtn) return;
    const l = dark ? 'Helles Design' : 'Dunkles Design';
    this.themeBtn.replaceChildren(icon(dark ? 'sun' : 'moon', 22)); this.themeBtn.title = l; this.themeBtn.setAttribute('aria-label', l);
  },
  applyBody() {
    document.body.classList.toggle('m-mappe', this.cur === 'mappe');
    if (this.sw) this.sw.set(this.cur, false);
    Shell.applyTheme();
  },
  /* Aufrufe von Shell.show umleiten: Werkzeuge der Mappe öffnen sich in der Mappe, alles andere im Unterricht */
  route(id) {
    if (this.busy || id === 'mappe') return false;
    if (this.MAPPE.includes(id)) { if (this.cur !== 'mappe') this.set('mappe'); Mappe.open(id); return true; }
    if (id === 'einst') { if (this.cur === 'mappe') { Mappe.open('einst'); return true; } return false; }
    if (this.cur === 'mappe') { this.set('unterricht', id); return true; }
    return false;
  },
  set(m, toolId) {
    if (m === this.cur && !toolId) return;
    this.cur = m; Store.set('mode', m); this.busy = true;
    try {
      if (m === 'mappe') {
        Store.set('splitU', Shell.split);
        if (Shell.split) { Shell.toggleSplit(false); Store.set('split', false); }
        this.applyBody();
        Shell.show('mappe', 0);
      } else {
        this.applyBody();
        let id = toolId || Store.get('lastU', 'tafel'); if (!toolById[id] || this.MAPPE.includes(id)) id = 'tafel';
        Shell.show(id, 0);
        if (!toolId && Store.get('splitU', false)) Shell.toggleSplit(true, Store.get('lastU2', null));
      }
    } finally { this.busy = false; }
    Shell.refresh(); Shell.applyWake();
    if (m === 'mappe') Decke.zu(); else Decke.auf(true);
  },
};

/* Farben für Klassenordner und Teams. Die ersten vier sind die Parteibänder der Schule. */
const BAND = [['rot', 'Rot', '#E0393E'], ['gelb', 'Gelb', '#F5C518'], ['blau', 'Blau', '#2F6FE0'], ['gruen', 'Grün', '#2EA052'], ['pink', 'Pink', '#EE5FA9'], ['lila', 'Lila', '#8A55D6'],
  ['orange', 'Orange', '#F28A22'], ['tuerkis', 'Türkis', '#17B4B1'], ['schwarz', 'Schwarz', '#2A2A2E'], ['grau', 'Grau', '#8E8E93'], ['braun', 'Braun', '#8B5A2B']];
/* Weiß ist nicht mehr wählbar (auf hellem Grund kaum zu sehen), alte Teams behalten ihre Farbe */
const BAND_ALT = [['weiss', 'Weiß', '#F2F2F2']];
const bandOf = (k) => BAND.find((b) => b[0] === k) || BAND_ALT.find((b) => b[0] === k) || BAND[0];
const bandHex = (k) => bandOf(k)[2];
const bandInk = (k) => (['gelb', 'weiss'].includes(k) ? '#1C1C1E' : '#FFFFFF');
const FOLDER = ['#A9C1FF', '#E4A9F5', '#D9A6F0', '#F6B3AF', '#F7B8B4', '#FAD6A0', '#FFF3A6', '#C8E9B0', '#BFE3FA', '#B5EAD7', '#FFCBA4', '#D7D7DC'];
function classColor(c, i) { return c.farbe || FOLDER[(i == null ? S.classes.indexOf(c) : i) % FOLDER.length]; }
const AVA = ['#7FB3C4', '#C59A7E', '#8FB996', '#B39DDB', '#E6A57E', '#90A4C8', '#C98FA6'];
function initials(name) { if (String(name || '').includes(',')) name = natName(name); const p = String(name || '').trim().split(/\s+/).filter(Boolean); if (!p.length) return '?'; if (p.length === 1) return p[0].slice(0, 2).toUpperCase(); return (p[0][0] + p[p.length - 1][0]).toUpperCase(); }
function avatar(name, size) { return h('span', { class: 'mp-ava', style: `--c:${avaColor(name)}${size ? ';--s:' + size + 'px' : ''}` }, initials(name)); }

/* Daten der Mappe, die zu Schülerinnen und Schülern gehören (Stärken, Sitzplan): im Notenbuch-Speicher */
function mpData(cid) {
  if (!Vault.open()) return null;
  const d = Vault.data; if (!d.mappe) d.mappe = {};
  if (!d.mappe[cid]) d.mappe[cid] = { st: {}, sitz: { pos: {} } };
  const m = d.mappe[cid]; m.st = m.st || {}; m.sitz = m.sitz || { pos: {} }; m.sitz.pos = m.sitz.pos || {};
  return m;
}
/* In einer Gruppe (z. B. Sportgruppe aus mehreren Klassen) gilt die Einschätzung aus der Herkunftsklasse */
function stRef(cid, sid) {
  const c = S.classes.find((x) => x.id === cid), s = c && c.students.find((x) => x.id === sid);
  if (s && Array.isArray(s.from)) { const oc = S.classes.find((x) => x.id === s.from[0]); if (oc && oc.students.some((x) => x.id === s.from[1])) return s.from; }
  return [cid, sid];
}
function stGet(cid, sid, kind) { const [c2, s2] = stRef(cid, sid), m = mpData(c2), v = m && m.st[s2] && m.st[s2][kind]; return v >= 1 && v <= 5 ? v : 0; }
function stSet(cid, sid, kind, v) { const [c2, s2] = stRef(cid, sid), m = mpData(c2); if (!m) return; m.st[s2] = m.st[s2] || {}; if (v) m.st[s2][kind] = v; else delete m.st[s2][kind]; Vault.save(); }
function strengthOf(cid, sid, kind) { return stGet(cid, sid, kind) || 3; }
function hasStrength(c, kind) { return !!c && Vault.open() && c.students.some((s) => stGet(c.id, s.id, kind)); }

/* Teams bilden. Mit Stärken: abwechselnd verteilen (1-2-3-3-2-1 …), dann so lange tauschen, bis die Summen möglichst gleich sind. */
function makeTeams(people, g, opts = {}) {
  g = clamp(g, 1, Math.max(1, people.length));
  const teams = Array.from({ length: g }, () => []);
  if (!opts.balance) { shuffled(people).forEach((p, i) => teams[i % g].push(p)); return fixApart(teams, apartAll()); }
  const mix = (ts) => shuffled(ts.map((t) => shuffled(t)));
  const list = shuffled(people).map((p) => ({ p, k: p.st + (Math.random() - 0.5) * 0.6 })).sort((a, b) => b.k - a.k).map((x) => x.p);
  if (opts.pairs === 'aehnlich' && g === Math.ceil(people.length / 2)) {
    list.forEach((p, i) => teams[Math.floor(i / 2)].push(p));
    return fixApart(mix(teams), apartAll());
  }
  list.forEach((p, i) => { const r = Math.floor(i / g), j = i % g; teams[r % 2 ? g - 1 - j : j].push(p); });
  const sum = (t) => t.reduce((a, p) => a + p.st, 0);
  for (let it = 0; it < 400; it++) {
    let best = null;
    for (let a = 0; a < g; a++) for (let b = a + 1; b < g; b++) {
      const sa = sum(teams[a]), sb = sum(teams[b]), diff = Math.abs(sa - sb); if (diff < 1) continue;
      for (let i = 0; i < teams[a].length; i++) for (let j = 0; j < teams[b].length; j++) {
        const d = teams[a][i].st - teams[b][j].st, nd = Math.abs(sa - d - (sb + d));
        if (nd < diff - 0.01 && (!best || diff - nd > best.gain)) best = { a, b, i, j, gain: diff - nd };
      }
    }
    if (!best) break;
    const t = teams[best.a][best.i]; teams[best.a][best.i] = teams[best.b][best.j]; teams[best.b][best.j] = t;
  }
  /* Reihenfolge in jedem Team mischen: Wer zuerst steht, sagt nichts über die Stärke */
  return fixApart(mix(teams), apartAll());
}
/* Anwesenheit für heute: »fehlt« (ids) und »kann nicht mitmachen« (out, z. B. verletzt oder krank) */
Object.assign(Zufall, {
  dayOf(cid) { const a = this.absent[cid]; return a && a.date === this.today() ? a : null; },
  absentOf(cid) { const a = this.dayOf(cid), ids = a ? a.ids || [] : [], here = a ? a.here || [] : []; return [...new Set([...ids, ...mpAbsentToday(cid).filter((x) => !here.includes(x))])]; },
  outOf(cid) { const a = this.dayOf(cid); return a ? a.out || [] : []; },
  setDay(cid, ids, out) {
    ids = [...ids]; const here = mpAbsentToday(cid).filter((x) => !ids.includes(x));
    this.absent[cid] = { date: this.today(), ids, out: [...out], here }; Store.set('absent', this.absent); this.drawn = []; bus.emit('absent');
  },
});
/* Wer spielt heute mit? Ohne Fehlende und ohne alle, die nicht mitmachen können. Die Stärke bleibt intern. */
function presentPeople(c, kind) {
  if (!c) return Zufall.pool().map((n) => ({ name: n, st: 3 }));
  const ab = Zufall.absentOf(c.id), out = Zufall.outOf(c.id);
  return c.students.filter((s) => !ab.includes(s.id) && !out.includes(s.id)).map((s) => ({ id: s.id, name: s.name, st: strengthOf(c.id, s.id, kind) }));
}
/* Ausgleich nach Stärke: eine Einstellung aus der Mappe, die auch für Tafel und Zufall gilt */
const teamPrefs = () => Object.assign({ kind: 'sp', balance: true }, Store.get('mp.teams', {}));
/* Die zuletzt gebildeten Teams: im Unterricht groß anzeigen */

