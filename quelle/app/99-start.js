/* ---------- Start ---------- */
(function init() {
  const chip = $('#timerChip'); chip.prepend(icon('timer', 18)); chip.onclick = () => Shell.show('timer');
  $('#ampelDot').onclick = () => Shell.show('ampel');
  Shell.init();
  Vault.load();
  Sync.start();
  Timer.draw(); Ampel.draw();
  bus.on('theme', () => Ampel.drawLog());
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* nicht verfügbar */ }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  Erinnern.offen(); Erinnern.kick();
  window.addEventListener('beforeunload', () => { for (const id of ['mindmap', 'tafel']) { const t = toolById[id]; if (t && t.board) t.board.saveNow(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) for (const id of ['mindmap', 'tafel']) { const t = toolById[id]; if (t && t.board) t.board.saveNow(); } });
  /* iPad: kein Doppeltipp-Zoom und kein Gummiband-Scrollen der ganzen Seite */
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => { if (!e.target.closest('input,textarea')) e.preventDefault(); }, { passive: false });
})();

