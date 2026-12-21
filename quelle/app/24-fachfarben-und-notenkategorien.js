/* ---------- Farben für Fächer und Notenkategorien ---------- */
/* Ivans Fachfarben in seiner Reihenfolge, danach weitere Fächer. Name erscheint beim Darüberfahren. */
const FACH_FARBEN = [
  ['Mathematik', '#D3DDF2', /^(mathe|ma\b)/],
  ['Biologie', '#CFE3CF', /^(bio|biologie)/],
  ['Physik', '#F6DDB3', /^(physik|ph\b)/],
  ['Erdkunde', '#DCC6AE', /^(erdkunde|ek\b|geogra)/],
  ['Geschichte', '#D6D8DC', /^(geschichte|ge\b|gesch\b|gesellschaft|gsw|politik)/],
  ['Sport', '#F8CDB8', /^(sport|sp\b)/],
  ['Informatik', '#C6EBE6', /^(informatik|inf\b|info\b)/],
  ['Gesundheit und Soziales', '#EBCDEB', /^(gesundheit|gus\b)/],
];
const FACH_WEITERE = [
  ['Deutsch', '#F4CCCB', /^(deutsch|de\b)/], ['Englisch', '#E3EDC4', /^(englisch|en\b)/], ['Chemie', '#D2EEDF', /^(chemie|ch\b|naturwiss|nawi)/], ['Musik', '#E2D5EE', /^musik/],
  ['Kunst', '#F7D3E3', /^(kunst|textil)/], ['Religion und Werte', '#E9E2C9', /^(religion|reli|werte|philo)/], ['Technik und Wirtschaft', '#D9D3F7', /^(technik|wirtschaft|ags|ag\b|hauswirt)/], ['Fremdsprachen', '#CDE7F5', /^(franz|spanisch|niederl|latein)/],
];
const PASTELL = FACH_FARBEN.concat(FACH_WEITERE).map((x) => x[1]);
const FARB_NAME = Object.fromEntries(FACH_FARBEN.concat(FACH_WEITERE).map((x) => [x[1], x[0]]));
function fachKey(name) { return fold(name).trim().replace(/\s+/g, ' '); }
const FACH_STD = FACH_FARBEN.concat(FACH_WEITERE).map((x) => [x[2], x[1]]);
/* Farbe ohne sie zu speichern (für die Vorschau beim Tippen) */
function fachColorPeek(name) {
  const k = fachKey(name); if (!k) return null;
  const m = S.settings.fachFarben || {}; if (m[k]) return m[k];
  const std = FACH_STD.find(([re]) => re.test(k)); return std ? std[1] : null;
}
/* Neue Fächer bekommen sofort eine eigene Farbe: erst eine freie aus den weiteren Farben, dann neue Pastelltöne */
function fachNewColor(used) {
  const U = new Set(used.map((c) => String(c).toUpperCase()));
  const free = FACH_WEITERE.map((x) => x[1]).find((c) => !U.has(c)); if (free) return free;
  for (let i = 0; i < 360; i++) {
    const hue = Math.round((i * 137.508 + 20) % 360), col = hslHex(hue, 62, 86);
    if (!U.has(col) && !PASTELL.includes(col)) return col;
  }
  return FACH_WEITERE[0][1];
}
function hslHex(hh, ss, ll) {
  const s2 = ss / 100, l2 = ll / 100, a = s2 * Math.min(l2, 1 - l2);
  const f = (n) => { const k = (n + hh / 30) % 12, c = l2 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); };
  return ('#' + f(0) + f(8) + f(4)).toUpperCase();
}
function fachRemember(name) { const k = fachKey(name); if (!k || !String(name).trim()) return; const n = S.settings.fachNamen || {}; if (n[k] !== String(name).trim()) S.settings.fachNamen = Object.assign({}, n, { [k]: String(name).trim() }); }
function fachColor(name) {
  const k = fachKey(name); if (!k) return null;
  const m = S.settings.fachFarben || {}; if (m[k]) return m[k];
  const std = FACH_STD.find(([re]) => re.test(k));
  const col = std ? std[1] : fachNewColor(Object.values(m));
  fachRemember(name);
  S.settings.fachFarben = Object.assign({}, m, { [k]: col }); try { save('settings'); } catch (e) { /* egal */ }
  return col;
}
function setFachColor(name, col) { const k = fachKey(name); if (!k) return; fachRemember(name); S.settings.fachFarben = Object.assign({}, S.settings.fachFarben, { [k]: col }); save('settings'); bus.emit('fachfarben'); }
/* Fächer, die gerade irgendwo stehen: Stundenplan, Notenbuch, Wochenplanung */
function fachInUse() {
  const set = new Set(), add = (n) => { const k = fachKey(n); if (k) set.add(k); };
  try { Object.values(S.plan.cells || {}).forEach((c) => add(c && c.fach)); } catch (e) { /* egal */ }
  try { if (typeof Vault !== 'undefined' && Vault.open() && Vault.data.classes) Object.values(Vault.data.classes).forEach((C) => ((C && C.faecher) || []).forEach((F) => add(F.name))); } catch (e) { /* egal */ }
  try { if (typeof LP !== 'undefined') Object.values(LP.all()).forEach((e) => add(e && e.f)); } catch (e) { /* egal */ }
  return set;
}
/* Name zur Farbe: die Fächer, die sie gerade tragen, sonst der vorgesehene Name */
function farbLabel(c) {
  const C = String(c).toUpperCase(), m = S.settings.fachFarben || {}, n = S.settings.fachNamen || {};
  const fix = FACH_FARBEN.find((x) => x[1] === C); if (fix) return fix[0];
  const iu = fachInUse(), fs = Object.keys(m).filter((k) => iu.has(k) && String(m[k]).toUpperCase() === C).map((k) => n[k] || k.charAt(0).toUpperCase() + k.slice(1));
  return fs.length ? fs.join(', ') : FARB_NAME[C] || 'Freie Farbe';
}
/* Farbwahl: Pastell-Felder plus freie Farbe */
function colorPicker(cur, onpick, palette = PASTELL) {
  const box = h('div', { class: 'cpick' }), isF = palette === PASTELL;
  /* Nur Ivans Fächer plus Farben von Fächern, die er wirklich eingetragen hat */
  if (isF) { const own = FACH_FARBEN.map((x) => x[1]), m = S.settings.fachFarben || {}, inUse = fachInUse(), extra = [...new Set(Object.keys(m).filter((k) => inUse.has(k)).map((k) => String(m[k]).toUpperCase()))].filter((c) => /^#[0-9A-F]{6}$/.test(c) && !own.includes(c)); palette = own.concat(extra); }
  const paint = (v) => {
    const free = h('input', { type: 'color', class: 'cpick-free', value: /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#cccccc', 'aria-label': 'Eigene Farbe', title: 'Eigene Farbe' });
    free.addEventListener('input', () => { onpick(free.value); });
    free.addEventListener('change', () => { onpick(free.value); paint(free.value); });
    box.replaceChildren(...palette.flatMap((c, i) => [isF && i === FACH_FARBEN.length ? h('i', { class: 'cpick-br' }) : null, h('button', { type: 'button', class: 'cpick-sw' + (String(v).toLowerCase() === c.toLowerCase() ? ' on' : ''), style: `--c:${c}`, title: isF ? farbLabel(c) : 'Farbe ' + c, 'aria-label': isF ? farbLabel(c) : 'Farbe ' + c, onclick: () => { onpick(c); paint(c); } })].filter(Boolean)), h('label', { class: 'cpick-own', style: `--c:${palette.some((c) => c.toLowerCase() === String(v).toLowerCase()) ? 'transparent' : v}` }, free, h('span', '+')));
  };
  paint(cur); return box;
}

/* Notenkategorien je Fach: Name, Kürzel, Farbe, Gewichtung. Ältere Daten (s, m, f) werden übernommen. */
const KAT_COLORS = ['#BFD8C2', '#F2D7A7', '#C9D6EE', '#F4CCCB', '#E2D5EE', '#CDE7F5', '#F7D3E3', '#E9E2C9'];
const KAT_DEF = { s: ['Schriftlich', 'KA'], m: ['Mündlich', 'MÜ'], f: ['Fachspezifisch', 'FS'] };
const KAT_PRESETS = [
  ['Hauptfach 60 / 40', [['Klassenarbeiten', 'KA', 60], ['Mündlich', 'MÜ', 40]]],
  ['Nebenfach 40 / 50 / 10', [['Schriftlich', 'KA', 40], ['Mündlich', 'MÜ', 50], ['Fachspezifisch', 'FS', 10]]],
  ['Sport 20 / 80', [['Theorie', 'TH', 20], ['Praxis', 'PR', 80]]],
  ['Gleich verteilt 50 / 50', [['Schriftlich', 'KA', 50], ['Mündlich', 'MÜ', 50]]],
];
/* Kategorie-Farben wie in der Klassenmappe; alte Standardfarben werden ersetzt */
const KM_KC = { s: '#F4C7C7', m: '#CDE8C3', f: '#C9D6EE' };
const KAT_OLD = ['#BFD8C2', '#F2D7A7', '#C9D6EE'];
function nbKats(F, C) {
  if (!Array.isArray(F.kats) || !F.kats.length) {
    const w = F.w || { s: 50, m: 50, f: 0 }, used = new Set(C ? C.bew.filter((b) => b.fid === F.id).map((b) => b.kat) : []);
    F.kats = ['s', 'm', 'f'].filter((k) => (w[k] || 0) > 0 || used.has(k)).map((k, i) => ({ id: k, name: KAT_DEF[k][0], kurz: KAT_DEF[k][1], farbe: KAT_COLORS[i], w: w[k] || 0, fb: k === 'f' ? 'm' : null }));
    if (!F.kats.length) F.kats = [{ id: 'm', name: 'Mündlich', kurz: 'MÜ', farbe: KAT_COLORS[1], w: 100 }];
  }
  if (C) C.bew.forEach((b) => { if (b.fid === F.id && !F.kats.some((k) => k.id === b.kat)) { const d = KAT_DEF[b.kat]; F.kats.push({ id: b.kat, name: d ? d[0] : 'Weitere', kurz: d ? d[1] : 'WE', farbe: KAT_COLORS[F.kats.length % KAT_COLORS.length], w: 0 }); } });
  F.kats.forEach((k) => { if (KM_KC[k.id] && (KAT_OLD.includes(k.farbe) || Object.values(KM_KC).includes(k.farbe)) && k.farbe !== KM_KC[k.id]) k.farbe = KM_KC[k.id]; });
  return F.kats;
}
const nbKat = (F, id) => (F.kats || []).find((k) => k.id === id) || { id, name: (KAT_DEF[id] || ['Weitere'])[0], kurz: (KAT_DEF[id] || ['', 'WE'])[1], farbe: '#E5E5EA', w: 0 };
function nbOralKat(F, C) { const K = nbKats(F, C); const k = K.find((x) => x.id === 'm') || K.find((x) => /münd|mitarbeit/i.test(x.name)) || K[K.length - 1]; return k.id; }
/* Gewichtung einer einzelnen Note: ½ bis 3 */
const NB_GW = [[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2'], [3, '3'], [4, '4'], [5, '5']];
const gwLabel = (g) => { const x = NB_GW.find((p) => p[0] === g); return '×' + (x ? x[1] : String(g).replace('.', ',')); };


/* Einmalig: Ivans Fächer bekommen ihre festen Farben, auch im Stundenplan */
(() => {
  if (Store.get('ff.v53', false)) return;
  const m = Object.assign({}, S.settings.fachFarben || {});
  Object.keys(m).forEach((k) => { const f = FACH_FARBEN.find((x) => x[2].test(k)); if (f) m[k] = f[1]; });
  S.settings.fachFarben = m; save('settings'); Store.set('ff.v53', true);
})();
