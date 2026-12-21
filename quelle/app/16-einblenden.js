/* ---------- Einblenden: QR-Code, Großschrift, Wortwolke ---------- */
function fitText(el, box) {
  let lo = 16, hi = 700; const cs = getComputedStyle(box), W = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); if (W < 20 || H < 20) return;
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; el.style.fontSize = mid + 'px'; if (el.scrollWidth <= Math.ceil(W) + 1 && el.offsetHeight <= H) lo = mid; else hi = mid; }
  el.style.fontSize = Math.floor(lo) + 'px';
}
function layoutCloud(W, H, words) {
  if (W < 60 || H < 60 || !words.length) return [];
  const maxW = Math.max(...words.map((w) => w.w)), minW = Math.min(...words.map((w) => w.w)), sorted = words.slice().sort((a, b) => b.w - a.w);
  let base = Math.min(W / 7, H / 4.5, 150), placed = [];
  for (let attempt = 0; attempt < 9; attempt++) {
    placed = []; let ok = true;
    for (const wd of sorted) {
      const rel = maxW === minW ? 0.45 : (wd.w - minW) / (maxW - minW), fs = Math.max(13, base * (0.36 + 0.64 * rel));
      _mctx.font = `700 ${fs}px ${BFONT}`; const tw = _mctx.measureText(wd.t).width + fs * 0.5, th = fs * 1.12; let done = false;
      for (let t = 0; t < 1400; t++) {
        const ang = t * 0.3, r = 2.1 * ang, x = W / 2 + r * Math.cos(ang) * 1.45 - tw / 2, y = H / 2 + r * Math.sin(ang) - th / 2;
        if (x < 4 || y < 4 || x + tw > W - 4 || y + th > H - 4) continue;
        const box = { x, y, w: tw, h: th }; if (!placed.some((p) => rectsTouch(p, box, 1))) { placed.push(Object.assign(box, { wd, fs })); done = true; break; }
      }
      if (!done) { ok = false; break; }
    }
    if (ok) break; base *= 0.82;
  }
  return placed;
}
registerTool({
  id: 'qr', name: 'Einblenden', short: 'Einblenden', icon: 'show', group: 'extra',
  create(root) {
    let tab = Store.get('show.tab', 'qr'); const body = h('div', { class: 'show-body' });
    const tabs = seg([['qr', 'QR-Code'], ['gross', 'Großschrift'], ['wolke', 'Wortwolke']], tab, (v) => { tab = v; Store.set('show.tab', v); draw(); });
    let onResize = null;
    const views = {
      qr() {
        let hist = Store.get('qr.hist', []), cur = Store.get('qr.cur', '');
        const out = h('div', { class: 'qr-out' }), cap = h('div', { class: 'qr-cap' }), list = h('div', { class: 'chips' });
        const inp = h('input', { class: 'inp big', id: 'qrInput', type: 'text', placeholder: 'Link oder Text, z. B. learningapps.org/123456', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
        const norm = (t) => { t = t.trim(); return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t) && !/^\S+@\S+$/.test(t) ? 'https://' + t : t; };
        const show = (t, remember) => {
          cur = norm(t || ''); Store.set('qr.cur', cur);
          if (!cur) { out.replaceChildren(emptyState('qr', 'Link eingeben', 'Der QR-Code erscheint sofort und lässt sich mit der iPad-Kamera scannen.')); cap.textContent = ''; return; }
          try { out.replaceChildren(qrSvg(cur)); cap.textContent = cur; } catch (e) { out.replaceChildren(h('p', { class: 'hint' }, 'Der Text ist zu lang für einen QR-Code.')); cap.textContent = ''; return; }
          if (remember) { hist = [cur, ...hist.filter((x) => x !== cur)].slice(0, 8); Store.set('qr.hist', hist); drawHist(); }
        };
        const drawHist = () => list.replaceChildren(...hist.map((x) => h('button', { type: 'button', class: 'chip', title: x, onclick: () => { inp.value = x; show(x, true); } }, x.replace(/^https?:\/\//, '').slice(0, 34))));
        inp.value = cur; inp.addEventListener('input', () => show(inp.value, false)); inp.addEventListener('change', () => show(inp.value, true));
        body.replaceChildren(h('div', { class: 'qr' }, h('div', { class: 'qr-top' }, h('label', { class: 'field' }, h('span', 'Inhalt des QR-Codes'), inp), list), out, cap));
        drawHist(); show(cur, false);
      },
      gross() {
        const G = Object.assign({ text: 'Bitte leise arbeiten', scheme: 0, hist: [] }, Store.get('gross', {}));
        const SCH = [['#FFFFFF', '#12292B'], ['#0B3A40', '#FFFFFF'], ['#F4B400', '#12292B'], ['#1F4A3D', '#FFFFFF']];
        const txt = h('div', { class: 'gross-text' }), stage = h('div', { class: 'gross-stage' }, txt);
        const ta = h('textarea', { class: 'inp', id: 'grossTa', rows: 2, placeholder: 'Text, der groß erscheinen soll' }); ta.value = G.text;
        const list = h('div', { class: 'chips' });
        const drawHist = () => list.replaceChildren(...G.hist.map((x) => h('button', { type: 'button', class: 'chip', onclick: () => { ta.value = x; G.text = x; upd(); } }, x.length > 28 ? x.slice(0, 27) + '…' : x)));
        const upd = () => { txt.textContent = G.text || ' '; stage.style.background = SCH[G.scheme][0]; stage.style.color = SCH[G.scheme][1]; fitText(txt, stage); Store.set('gross', G); };
        ta.addEventListener('input', () => { G.text = ta.value; upd(); });
        ta.addEventListener('change', () => { const t = G.text.trim(); if (t) { G.hist = [t, ...G.hist.filter((x) => x !== t)].slice(0, 6); Store.set('gross', G); drawHist(); } });
        const sw = SCH.map((s, i) => h('button', { type: 'button', class: 'swatch' + (i === G.scheme ? ' on' : ''), style: `--c:${s[0]}`, title: 'Farben wechseln', 'aria-label': 'Farbschema ' + (i + 1), onclick: () => { G.scheme = i; sw.forEach((b, j) => b.classList.toggle('on', j === i)); upd(); } }));
        body.replaceChildren(h('div', { class: 'gross' }, h('div', { class: 'row gross-top' }, ta, h('div', { class: 'row' }, sw)), list, stage));
        onResize = upd; drawHist(); requestAnimationFrame(upd);
      },
      wolke() {
        const C = Object.assign({ words: [] }, Store.get('wolke', {}));
        const area = h('div', { class: 'wolke-area' }), chips = h('div', { class: 'chips wolke-chips' });
        const inp = h('input', { class: 'inp big', id: 'wolkeInp', placeholder: 'Begriff eintippen und Enter drücken', autocomplete: 'off' });
        const sv_ = () => Store.set('wolke', C);
        const paint = () => {
          if (!C.words.length) return area.replaceChildren(emptyState('cloud', 'Begriffe sammeln', 'Jeder genannte Begriff landet in der Wolke. Wird er noch einmal genannt oder angetippt, wächst er.'));
          const placed = layoutCloud(area.clientWidth, area.clientHeight, C.words);
          area.replaceChildren(...placed.map((p) => h('button', { type: 'button', class: 'wolke-word', title: 'Antippen: noch einmal genannt', style: `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;font-size:${p.fs}px;color:${BRANCH[C.words.indexOf(p.wd) % BRANCH.length]}`, onclick: () => { p.wd.w++; sv_(); draw2(); } }, p.wd.t)));
        };
        const draw2 = () => { chips.replaceChildren(...C.words.map((w) => h('span', { class: 'chip static' }, w.t + (w.w > 1 ? ' ×' + w.w : ''), ibtn('x', 'Entfernen', () => { C.words = C.words.filter((x) => x !== w); sv_(); draw2(); })))); paint(); };
        const add = () => { inp.value.split(/[,;]+/).map((s) => s.trim()).filter(Boolean).forEach((t) => { const ex = C.words.find((w) => w.t.toLowerCase() === t.toLowerCase()); if (ex) ex.w++; else C.words.push({ t: t.slice(0, 40), w: 1 }); }); inp.value = ''; sv_(); draw2(); };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
        body.replaceChildren(h('div', { class: 'wolke' }, h('div', { class: 'row' }, inp, h('button', { type: 'button', class: 'btn primary', onclick: add }, 'Hinzufügen'),
          h('button', { type: 'button', class: 'btn', onclick: async () => { if (C.words.length && (await Dialog.confirm('Alle Begriffe aus der Wolke entfernen?', 'Leeren', true))) { C.words = []; sv_(); draw2(); } } }, 'Leeren'),
          h('button', { type: 'button', class: 'btn', onclick: () => { const c = curClass(); if (!c) return toast('Bitte oben zuerst eine Klasse wählen.'); if (!C.words.length) return; const n = notesFor(c.id); n.text = (n.text ? n.text.replace(/\s+$/, '') + '\n' : '') + fmtDate(Date.now()) + ' Wortwolke: ' + C.words.slice().sort((a, b) => b.w - a.w).map((w) => w.t + (w.w > 1 ? ' (' + w.w + ')' : '')).join(', '); save('notes'); bus.emit('notes'); toast('Die Begriffe stehen in den Notizen der ' + c.name + '.'); } }, 'In Notizen')), area, chips));
        onResize = paint; requestAnimationFrame(draw2);
      },
    };
    const draw = () => { onResize = null; views[tab](); };
    root.append(h('div', { class: 'show' }, h('div', { class: 'row between' }, tabs), body));
    let rt = 0; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (onResize && root.isConnected) onResize(); }, 120); }).observe(body);
    draw();
  },
});
