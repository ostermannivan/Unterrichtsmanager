/* ---------- Farben für Fächer und Notenkategorien ---------- */
const PASTELL = ['#CFE3CF', '#F6DDB3', '#D3DDF2', '#F4CCCB', '#E2D5EE', '#CDE7F5', '#F7D3E3', '#FBE3C5', '#D2EEDF', '#E9E2C9', '#D9D3F7', '#F8D3C3'];
function fachKey(name) { return fold(name).trim().replace(/\s+/g, ' '); }
const FACH_STD = [[/^(mathe|ma\b)/, '#D3DDF2'], [/^(deutsch|de\b)/, '#F4CCCB'], [/^(englisch|en\b)/, '#F6DDB3'], [/^sport/, '#CFE3CF'], [/^(physik|ph\b|informatik)/, '#CDE7F5'], [/^(chemie|biologie|bio|naturwiss|nawi)/, '#D2EEDF'], [/^(kunst|textil)/, '#F7D3E3'], [/^musik/, '#E2D5EE'], [/^(religion|reli|werte|philo)/, '#E9E2C9'], [/^(geschichte|gesellschaft|gsw|erdkunde|politik|wirtschaft)/, '#FBE3C5'], [/^(franz|spanisch|niederl|latein)/, '#F8D3C3'], [/^(technik|ags|ag\b|hauswirt|gesundheit)/, '#D9D3F7']];
function fachColor(name) {
  const k = fachKey(name); if (!k) return null;
  const m = S.settings.fachFarben || {}; if (m[k]) return m[k];
  /* Neues Fach: passende Standardfarbe oder die am wenigsten benutzte Pastellfarbe, dann merken */
  const std = FACH_STD.find(([re]) => re.test(k)), used = Object.values(m);
  let col = std && !used.includes(std[1]) ? std[1] : null;
  if (!col) { const cnt = (c) => used.filter((x) => x === c).length; col = (std ? [std[1]] : []).concat(PASTELL).reduce((a, c) => (cnt(c) < cnt(a) ? c : a), std ? std[1] : PASTELL[0]); }
  S.settings.fachFarben = Object.assign({}, m, { [k]: col }); try { save('settings'); } catch (e) { /* egal */ }
  return col;
}
function setFachColor(name, col) { const k = fachKey(name); if (!k) return; S.settings.fachFarben = Object.assign({}, S.settings.fachFarben, { [k]: col }); save('settings'); bus.emit('fachfarben'); }
/* Farbwahl: Pastell-Felder plus freie Farbe */
function colorPicker(cur, onpick, palette = PASTELL) {
  const box = h('div', { class: 'cpick' });
  const paint = (v) => {
    const free = h('input', { type: 'color', class: 'cpick-free', value: /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#cccccc', 'aria-label': 'Eigene Farbe', title: 'Eigene Farbe' });
    free.addEventListener('input', () => { onpick(free.value); });
    free.addEventListener('change', () => { onpick(free.value); paint(free.value); });
    box.replaceChildren(...palette.map((c) => h('button', { type: 'button', class: 'cpick-sw' + (String(v).toLowerCase() === c.toLowerCase() ? ' on' : ''), style: `--c:${c}`, 'aria-label': 'Farbe ' + c, onclick: () => { onpick(c); paint(c); } })), h('label', { class: 'cpick-own', style: `--c:${palette.some((c) => c.toLowerCase() === String(v).toLowerCase()) ? 'transparent' : v}` }, free, h('span', '+')));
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
function nbKats(F, C) {
  if (!Array.isArray(F.kats) || !F.kats.length) {
    const w = F.w || { s: 50, m: 50, f: 0 }, used = new Set(C ? C.bew.filter((b) => b.fid === F.id).map((b) => b.kat) : []);
    F.kats = ['s', 'm', 'f'].filter((k) => (w[k] || 0) > 0 || used.has(k)).map((k, i) => ({ id: k, name: KAT_DEF[k][0], kurz: KAT_DEF[k][1], farbe: KAT_COLORS[i], w: w[k] || 0, fb: k === 'f' ? 'm' : null }));
    if (!F.kats.length) F.kats = [{ id: 'm', name: 'Mündlich', kurz: 'MÜ', farbe: KAT_COLORS[1], w: 100 }];
  }
  if (C) C.bew.forEach((b) => { if (b.fid === F.id && !F.kats.some((k) => k.id === b.kat)) { const d = KAT_DEF[b.kat]; F.kats.push({ id: b.kat, name: d ? d[0] : 'Weitere', kurz: d ? d[1] : 'WE', farbe: KAT_COLORS[F.kats.length % KAT_COLORS.length], w: 0 }); } });
  return F.kats;
}
const nbKat = (F, id) => (F.kats || []).find((k) => k.id === id) || { id, name: (KAT_DEF[id] || ['Weitere'])[0], kurz: (KAT_DEF[id] || ['', 'WE'])[1], farbe: '#E5E5EA', w: 0 };
function nbOralKat(F, C) { const K = nbKats(F, C); const k = K.find((x) => x.id === 'm') || K.find((x) => /münd|mitarbeit/i.test(x.name)) || K[K.length - 1]; return k.id; }
/* Gewichtung einer einzelnen Note: ½ bis 3 */
const NB_GW = [[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2'], [3, '3'], [4, '4'], [5, '5']];
const gwLabel = (g) => { const x = NB_GW.find((p) => p[0] === g); return '×' + (x ? x[1] : String(g).replace('.', ',')); };

