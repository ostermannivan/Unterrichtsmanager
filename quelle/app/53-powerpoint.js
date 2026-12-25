/* ---------- PowerPoint: Folien mit Animationen, Links und Auslösern ---------- */
/* Das Anzeigen der Folien übernimmt pptx.js (eigene Datei, wird erst bei Bedarf geladen). Diese Datei liest die Animationen
   aus der Folie und spielt sie beim Weiterblättern ab. Jeder Klick ist ein Schritt, wie in PowerPoint */
let pptxLibP = null;
function loadPptxLib() {
  if (window.PptxLib) return Promise.resolve(window.PptxLib);
  return (pptxLibP = pptxLibP || new Promise((res, rej) => {
    const s = h('script', { src: './pptx.js' }); s.onload = () => window.PptxLib.loadFonts().then(() => res(window.PptxLib)); s.onerror = () => { pptxLibP = null; s.remove(); rej(new Error('pptx.js fehlt')); };
    document.head.append(s);
  }));
}
async function pptxParse(buf) {
  const L = await loadPptxLib(), files = await L.parseZip(buf.slice(0), Object.assign({}, L.RECOMMENDED_ZIP_LIMITS, { maxEntryUncompressedBytes: 256 << 20, maxTotalUncompressedBytes: 768 << 20, maxMediaBytes: 640 << 20 }));
  const pres = L.buildPresentation(files);
  /* Ausgeblendete Folien überspringt PowerPoint beim Vorführen */
  const shown = pres.slides.filter((s) => !s.hidden), slides = shown.length ? shown : pres.slides;
  return { L, files, pres, slides, media: new Map(), anim: new Map(), step: 0, handle: null };
}
/* Vorschaubild, das PowerPoint selbst in die Datei legt */
async function pptxThumb(buf) {
  try {
    const v = new DataView(buf), n = buf.byteLength; let e = n - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    let p = v.getUint32(e + 16, true); const cnt = v.getUint16(e + 10, true), dec = new TextDecoder();
    for (let i = 0; i < cnt; i++) {
      const m = v.getUint16(p + 10, true), sz = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true), name = dec.decode(new Uint8Array(buf, p + 46, nl));
      if (/^docProps\/thumbnail\.jpe?g$/i.test(name)) {
        const s = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = new Blob([new Uint8Array(buf, s, sz)]);
        const b = m === 8 ? await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : raw;
        return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.replace(/^data:[^;,]*/, 'data:image/jpeg')); f.onerror = () => r(''); f.readAsDataURL(b); });
      }
      p += 46 + nl + xl + cl;
    }
  } catch (err) { /* ohne Vorschaubild */ }
  return '';
}

/* ---------- Animationen lesen ---------- */
const PX_NS = 'http://schemas.openxmlformats.org/presentationml/2006/main';
const pxKids = (el, name) => (el ? [...el.children].filter((x) => !name || x.localName === name) : []);
const pxKid = (el, ...path) => path.reduce((x, n) => x && pxKids(x, n)[0], el) || null;
const pxDeep = (el, name) => (el ? [...el.getElementsByTagNameNS('*', name)] : []);
function pxDelay(ctn) { const c = pxKids(pxKid(ctn, 'stCondLst'), 'cond')[0], d = c && c.getAttribute('delay'); return d && d !== 'indefinite' ? +d || 0 : 0; }
/* Eine Animation: Ziel (Form, Absätze), Art (Eingang, Ausgang, Hervorheben, Pfad), Beginn und Dauer in Millisekunden */
function pxEffect(ctn, base) {
  const cls = ctn.getAttribute('presetClass') || '', tgt = pxDeep(ctn, 'spTgt')[0]; if (!tgt) return null;
  const rg = pxDeep(tgt, 'pRg')[0], durs = pxDeep(ctn, 'cTn').filter((x) => x !== ctn).map((x) => (+x.getAttribute('dur') || 0) + pxDelay(x));
  const E = { sp: tgt.getAttribute('spid'), cls, id: +ctn.getAttribute('presetID') || 0, sub: +ctn.getAttribute('presetSubtype') || 0, at: base + pxDelay(ctn), dur: Math.min(8000, Math.max(0, ...durs)), rep: Math.min(20, (+ctn.getAttribute('repeatCount') || 1000) / 1000) || 20 };
  if (rg) E.p = [+rg.getAttribute('st'), +rg.getAttribute('end')];
  const mo = pxDeep(ctn, 'animMotion')[0]; if (mo) E.path = mo.getAttribute('path');
  const sc = pxDeep(ctn, 'animScale')[0], by = sc && (pxKid(sc, 'by') || pxKid(sc, 'to')); if (by) E.by = [(+by.getAttribute('x') || 100000) / 100000, (+by.getAttribute('y') || 100000) / 100000];
  const ro = pxDeep(ctn, 'animRot')[0]; if (ro) E.rot = (+ro.getAttribute('by') || 0) / 60000;
  if (cls === 'mediacall' || pxDeep(ctn, 'cmd').length) E.media = (pxDeep(ctn, 'cmd')[0] || ctn).getAttribute('cmd') || 'playFrom';
  return E;
}
/* Klick-Schritte einer Folge: drei Ebenen (Klick, »Nach vorheriger«, einzelne Animation) */
function pxSteps(seq) {
  const out = [];
  pxKids(pxKid(seq, 'cTn', 'childTnLst'), 'par').forEach((click, i) => {
    const eff = []; let auto = false;
    pxKids(pxKid(click, 'cTn', 'childTnLst'), 'par').forEach((grp) => {
      const g = pxKid(grp, 'cTn'), t = pxDelay(g);
      pxKids(pxKid(g, 'childTnLst'), 'par').forEach((x) => { const c = pxKid(x, 'cTn'); if (!c) return; if (!eff.length && i === 0 && /^(after|with)Effect$/.test(c.getAttribute('nodeType') || '')) auto = true; const E = pxEffect(c, t); if (E) eff.push(E); });
    });
    if (eff.length) out.push(Object.assign(eff, { auto }));
  });
  return out;
}
function pptxTiming(P, slide) {
  if (P.anim.has(slide)) return P.anim.get(slide);
  const T = { steps: [], trig: [], fade: false };
  try {
    const doc = new DOMParser().parseFromString(P.files.slides.get(slide.slidePath) || '', 'application/xml');
    T.fade = doc.getElementsByTagNameNS(PX_NS, 'transition').length > 0;
    pxDeep(doc, 'seq').forEach((seq) => {
      const c = pxKid(seq, 'cTn'), kind = c && c.getAttribute('nodeType');
      if (kind === 'mainSeq') T.steps = pxSteps(seq);
      else if (kind === 'interactiveSeq') { const on = pxDeep(pxKid(c, 'stCondLst'), 'spTgt')[0]; if (on) T.trig.push({ on: on.getAttribute('spid'), steps: pxSteps(seq), i: 0 }); }
    });
  } catch (e) { console.error(e); }
  P.anim.set(slide, T); return T;
}

/* ---------- Animationen abspielen ---------- */
const PX_DIR = { 1: [0, -1], 2: [1, 0], 4: [0, 1], 8: [-1, 0], 3: [1, -1], 6: [1, 1], 9: [-1, -1], 12: [-1, 1] };
const pptxStage = {
  el: null, P: null, T: null, step: 0, w: 0, h: 0, timers: [], run: [],
  mount(P, slide, el, step) {
    this.clear(); this.P = P; this.el = el; this.w = P.pres.width; this.h = P.pres.height; this.T = pptxTiming(P, slide); this.T.trig.forEach((t) => { t.i = 0; });
    const auto = this.T.steps[0] && this.T.steps[0].auto;
    this.step = Math.min(step, this.T.steps.length); this.settle();
    if (auto && !step) this.forward();
  },
  clear() { this.timers.forEach(clearTimeout); this.timers = []; this.run.forEach((a) => { try { a.cancel(); } catch (e) { /* vorbei */ } }); this.run = []; },
  targets(E) {
    const n = this.el && this.el.querySelector('[data-nid="' + CSS.escape(E.sp || '') + '"]'); if (!n) return [];
    if (!E.p) return [n];
    return [...n.querySelectorAll('[data-pi]')].filter((x) => +x.dataset.pi >= E.p[0] && +x.dataset.pi <= E.p[1]);
  },
  st(n) { return n._px || (n._px = { x: 0, y: 0, sx: 1, sy: 1, rot: 0, hid: false }); },
  put(n) { const s = this.st(n); n.style.visibility = s.hid ? 'hidden' : ''; n.style.translate = s.x || s.y ? s.x + 'px ' + s.y + 'px' : ''; n.style.scale = s.sx !== 1 || s.sy !== 1 ? s.sx + ' ' + s.sy : ''; n.style.rotate = s.rot ? s.rot + 'deg' : ''; },
  end(E, n) {
    const s = this.st(n);
    if (E.cls === 'entr') s.hid = false; else if (E.cls === 'exit') s.hid = true;
    else if (E.cls === 'path' && E.path) { const pts = this.motion(E.path); if (pts.length) { const l = pts[pts.length - 1]; s.x += l[0]; s.y += l[1]; } }
    else if (E.cls === 'emph') { if (E.by) { s.sx *= E.by[0]; s.sy *= E.by[1]; } if (E.rot) s.rot += E.rot; }
  },
  /* Zustand vor dem nächsten Klick ohne Bewegung herstellen */
  settle() {
    this.clear(); const seen = new Set(), all = [...this.T.steps.flat(), ...this.T.trig.flatMap((t) => t.steps.flat())];
    all.forEach((E) => this.targets(E).forEach((n) => { n._px = null; }));
    all.forEach((E) => this.targets(E).forEach((n) => { if (seen.has(n)) return; if (E.cls === 'entr' || E.cls === 'exit') { seen.add(n); this.st(n).hid = E.cls === 'entr'; } }));
    this.T.steps.slice(0, this.step).forEach((s) => s.forEach((E) => this.targets(E).forEach((n) => this.end(E, n))));
    this.T.trig.forEach((t) => t.steps.slice(0, t.i).forEach((s) => s.forEach((E) => this.targets(E).forEach((n) => this.end(E, n)))));
    all.forEach((E) => this.targets(E).forEach((n) => this.put(n)));
  },
  motion(path) {
    const p = sv('path', { d: String(path).replace(/E\s*$/i, '').trim() }), out = [];
    try { const L = p.getTotalLength(); for (let i = 0; i <= 40; i++) { const q = p.getPointAtLength((L * i) / 40); out.push([q.x * this.w, q.y * this.h]); } } catch (e) { /* kein Pfad */ }
    return out;
  },
  frames(E, n) {
    const s = this.st(n), r = { x: n.offsetLeft || 0, y: n.offsetTop || 0, w: n.offsetWidth || 1, h: n.offsetHeight || 1 }, T = (x, y) => s.x + x + 'px ' + (s.y + y) + 'px', S = (k) => s.sx * k + ' ' + s.sy * k;
    if (E.cls === 'entr' || E.cls === 'exit') {
      const d = PX_DIR[E.sub] || [0, 1], far = (k) => T(d[0] * (d[0] > 0 ? this.w - r.x : r.x + r.w) * k, d[1] * (d[1] > 0 ? this.h - r.y : r.y + r.h) * k); let f;
      if (E.id === 1) f = null;
      else if (E.id === 2 || E.id === 7 || E.id === 12 || E.id === 26) f = [{ translate: far(1), opacity: 1 }, { translate: T(0, 0), opacity: 1 }];
      else if (E.id === 22 || E.id === 16 || E.id === 18 || E.id === 3 || E.id === 5) { const c = { 1: 'inset(0 0 100% 0)', 2: 'inset(0 0 0 100%)', 4: 'inset(100% 0 0 0)', 8: 'inset(0 100% 0 0)' }[E.sub] || 'inset(0 100% 0 0)'; f = [{ clipPath: c }, { clipPath: 'inset(0 0 0 0)' }]; }
      else if (E.id === 6 || E.id === 4 || E.id === 8 || E.id === 20 || E.id === 21) f = [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }];
      else if (E.id === 23 || E.id === 53 || E.id === 17 || E.id === 50) f = [{ scale: S(0.05), opacity: 0 }, { scale: S(1), opacity: 1 }];
      else if (E.id === 31 || E.id === 49 || E.id === 19 || E.id === 45) f = [{ scale: S(0.05), rotate: s.rot - 180 + 'deg', opacity: 0 }, { scale: S(1), rotate: s.rot + 'deg', opacity: 1 }];
      else if (E.id === 42 || E.id === 37 || E.id === 47) f = [{ translate: T(0, this.h * 0.1), opacity: 0 }, { translate: T(0, 0), opacity: 1 }];
      else f = [{ opacity: 0 }, { opacity: 1 }];
      return f && (E.cls === 'exit' ? f.reverse() : f);
    }
    if (E.cls === 'path' && E.path) return this.motion(E.path).map(([x, y]) => ({ translate: T(x, y) }));
    if (E.cls === 'emph') {
      const a = { scale: S(1), rotate: s.rot + 'deg' }; if (E.by) return [a, { scale: s.sx * E.by[0] + ' ' + s.sy * E.by[1], rotate: a.rotate }];
      if (E.rot) return [a, { scale: a.scale, rotate: s.rot + E.rot + 'deg' }];
      return [a, { scale: S(1.06), rotate: a.rotate }, a];
    }
    return null;
  },
  play(step) {
    step.forEach((E) => {
      const go = () => this.targets(E).forEach((n) => {
        if (E.media) { const m = n.matches('video,audio') ? n : n.querySelector('video,audio'); if (m) { if (/^pause|toggle/i.test(E.media)) (m.paused ? m.play().catch(() => {}) : m.pause()); else if (/^stop/i.test(E.media)) { m.pause(); m.currentTime = 0; } else m.play().catch(() => {}); } if (!/entr|exit|emph|path/.test(E.cls)) return; }
        const f = reduceMotion() ? null : this.frames(E, n), dur = Math.max(E.dur, E.id === 1 ? 0 : 200);
        if (E.cls === 'entr') { this.st(n).hid = false; this.put(n); }
        if (!f || !dur) { this.end(E, n); this.put(n); return; }
        const a = n.animate(f, { duration: dur, easing: E.cls === 'path' ? 'ease-in-out' : 'ease-out', fill: 'both', iterations: E.rep }); this.run.push(a);
        a.onfinish = () => { this.end(E, n); this.put(n); a.cancel(); };
      });
      if (E.at > 0) this.timers.push(setTimeout(go, E.at)); else go();
    });
  },
  busy() { return this.timers.length > 0 && this.run.some((a) => a.playState === 'running'); },
  forward() { if (!this.T || this.step >= this.T.steps.length) return false; this.settle(); const s = this.T.steps[this.step++]; this.play(s); return true; },
  back() { const min = this.T && this.T.steps[0] && this.T.steps[0].auto ? 1 : 0; if (!this.T || this.step <= min) return false; this.step--; this.settle(); return true; },
  /* Antippen: Auslöser, Link, Video. Liefert true, wenn etwas davon getroffen ist */
  tap(x, y) {
    const root = this.el && this.el.getRootNode(); if (!root) return false;
    for (const n of root.elementsFromPoint(x, y)) {
      if (!this.el.contains(n) || n === this.el) continue;
      const box = n.closest('[data-nid]'), t = box && this.T.trig.find((q) => q.on === box.dataset.nid);
      if (t) { this.settle(); if (t.i >= t.steps.length) { t.i = 0; this.settle(); } this.play(t.steps[t.i++]); return true; }
      const m = n.closest('video,audio'); if (m) { if (m.paused) m.play().catch(() => {}); else m.pause(); return true; }
      const a = n.closest('a[href],[role=link]'); if (a) { a.click(); return true; }
      for (let q = n; q && q !== this.el; q = q.parentElement) if (q.style.cursor === 'pointer') { q.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); return true; }
      if (getComputedStyle(n).visibility !== 'hidden' && box) return false;
    }
    return false;
  },
};
/* Folie als Element in voller Größe, passend verkleinert; eigene Gestaltung bleibt durch das Schatten-DOM getrennt */
function pptxSlide(P, index, w, step) {
  if (P.handle) { P.handle.dispose(); P.handle = null; }
  const slide = P.slides[index], host = h('div', { class: 'pptx-host' }), root = host.attachShadow({ mode: 'open' });
  const go = (t) => {
    if (t.url) { window.open(t.url, '_blank', 'noopener'); return; }
    const target = P.pres.slides[t.slideIndex], i = P.slides.indexOf(target); if (i >= 0) { Pres.page = i + 1; Pres.enter = 0; presRender(); }
  };
  const H = P.handle = P.L.renderSlide(P.pres, slide, { mediaUrlCache: P.media, externalMedia: 'block', pdfjs: false, onNavigate: go, onNodeError: (id, e) => console.warn('PowerPoint-Element', id, e) });
  H.element.style.transform = 'scale(' + w / P.pres.width + ')'; H.element.style.transformOrigin = '0 0';
  root.append(h('style', '*{box-sizing:content-box} video,audio{pointer-events:auto}'), H.element);
  return { host, start: () => { pptxStage.mount(P, slide, H.element, step); if (pptxStage.T.fade && !step && !reduceMotion()) host.animate([{ opacity: 0 }, { opacity: 1 }], 350); } };
}
function pptxClose(P) { pptxStage.clear(); pptxStage.el = null; pptxStage.T = null; if (P.handle) P.handle.dispose(); P.media.forEach((u) => URL.revokeObjectURL(u)); }
