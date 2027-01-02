/* ===================== Notenbuch mit Face ID oder Touch ID öffnen ===================== */
/* Das Passwort bleibt die Grundlage. Es liegt zusätzlich verschlüsselt auf diesem Gerät; den Schlüssel dafür gibt der
   Passkey nur nach Face ID oder Touch ID heraus (WebAuthn mit PRF). Ohne das Gesicht ist der Eintrag wertlos. */
ICONS.faceid = '<path d="M4 8.500V6.500A2.500 2.500 0 0 1 6.500 4h2M15.500 4h2A2.500 2.500 0 0 1 20 6.500v2M20 15.500v2a2.500 2.500 0 0 1-2.500 2.500h-2M8.500 20h-2A2.500 2.500 0 0 1 4 17.500v-2"/><path d="M9 9v1.300M15 9v1.300M12 9v3.800h-.9M9 15.200c1.800 1.500 4.200 1.500 6 0"/>';
const BIO_NAME = 'Face ID oder Touch ID';
const Bio = {
  versucht: false,
  get rec() { return Store.get('vault.bio', null); },
  async geht() { try { return !!(window.PublicKeyCredential && Vault.ok() && (await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())); } catch (e) { return false; } },
  ext: () => ({ prf: { eval: { first: new TextEncoder().encode('unterrichtsmanager-notenbuch') } } }),
  zahl: (n) => crypto.getRandomValues(new Uint8Array(n)),
  async key(roh) { const k = await crypto.subtle.importKey('raw', roh, 'HKDF', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode('um-bio') }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); },
  prf(c) { const r = c && c.getClientExtensionResults().prf; return r && r.results && r.results.first ? r.results.first : null; },
  /* Eine noch offene Frage nach dem Gesicht zuerst beenden, sonst lehnt der Browser die neue ab */
  ende() { if (this.ac) this.ac.abort(); this.ac = null; },
  async hol(id) { this.ende(); this.ac = new AbortController(); return this.prf(await navigator.credentials.get({ signal: this.ac.signal, publicKey: { challenge: this.zahl(32), allowCredentials: [{ type: 'public-key', id: b64d(id), transports: ['internal'] }], userVerification: 'required', timeout: 60000, extensions: this.ext() } })); },
  async leg(id, roh, pw) { const iv = this.zahl(12), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.key(roh), new TextEncoder().encode(pw)); Store.set('vault.bio', { id, iv: b64e(iv), ct: b64e(ct) }); },
  async an(pw) {
    const c = await navigator.credentials.create({ publicKey: { challenge: this.zahl(32), rp: { name: 'Unterrichtsmanager' }, user: { id: this.zahl(16), name: 'Notenbuch', displayName: 'Notenbuch' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }, timeout: 60000, extensions: this.ext() } });
    const id = b64e(c.rawId), p = c.getClientExtensionResults().prf; let roh = this.prf(c);
    if (!roh && !(p && p.enabled)) throw new Error('prf');
    /* Manche Geräte geben den Schlüssel erst bei der zweiten Bestätigung heraus, dafür braucht es einen neuen Tipp */
    if (!roh) { if (!(await Dialog.confirm('Bestätige noch einmal mit ' + BIO_NAME + '.', 'Bestätigen'))) throw new Error('ab'); roh = await this.hol(id); }
    if (!roh) throw new Error('prf'); await this.leg(id, roh, pw);
  },
  aus() { Store.set('vault.bio', null); },
  async auf() { const r = this.rec; if (!r) return; const pw = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(r.iv) }, await this.key(await this.hol(r.id)), b64d(r.ct))); await Vault.unlock(pw); },
  /* Nach einem neuen Passwort den Eintrag erneuern, sonst ausschalten */
  async neuesPw(pw) { const r = this.rec; if (!r) return; try { await this.leg(r.id, await this.hol(r.id), pw); } catch (e) { this.aus(); toast(BIO_NAME + ' ist aus. Schalte es in den Einstellungen wieder ein.'); } },
  /* Knopf auf dem Sperrbild; beim Öffnen der Mappe fragt das Gerät von selbst */
  knopf(err) {
    if (!this.rec) return null;
    const los = async (still) => { try { await this.auf(); } catch (e) { if (still || e.name === 'AbortError') return; err.textContent = e.message === 'passwort' ? 'Das Passwort wurde geändert. Gib es einmal ein.' : 'Das hat nicht geklappt. Versuche es noch einmal oder nimm das Passwort.'; if (e.message === 'passwort') this.aus(); } };
    const b = h('button', { type: 'button', class: 'btn primary big bio', onclick: () => los(false) }, icon('faceid', 24), BIO_NAME);
    if (!this.versucht && Mode.cur === 'mappe') { this.versucht = true; setTimeout(() => { if (b.isConnected && !Decke.el && !document.hidden) los(true); else this.versucht = false; }, 350); }
    return b;
  },
};
bus.on('vault', () => { if (Vault.open()) { Bio.versucht = false; Bio.ende(); } });
/* Zeile in den Einstellungen; erscheint nur, wo das Gerät es kann */
function bioRow(neu, pwDialog) {
  const sw = toggle('Mit ' + BIO_NAME + ' öffnen', !!Bio.rec, async (v) => {
    if (!v) { Bio.aus(); return neu(); }
    const enc = Vault.isEnc(), a = h('input', { class: 'inp', type: 'password', id: 'bioPw', autocomplete: enc ? 'current-password' : 'new-password', 'data-focus': '' }), b = h('input', { class: 'inp', type: 'password', id: 'bioPw2', autocomplete: 'new-password' });
    const ok = await pwDialog(BIO_NAME, enc ? [h('label', { class: 'field' }, h('span', 'Passwort des Notenbuchs'), a)] : [h('p', { class: 'hint' }, 'Lege zuerst ein Passwort fest. Es öffnet das Notenbuch, falls ' + BIO_NAME + ' einmal nicht geht.'), h('label', { class: 'field' }, h('span', 'Passwort (mindestens 8 Zeichen)'), a), h('label', { class: 'field' }, h('span', 'Passwort wiederholen'), b)], 'Weiter');
    if (!ok) return neu();
    try {
      if (enc) { const r = Vault.rec; await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(r.iv) }, await Vault.derive(a.value, new Uint8Array(r.salt), r.iter), r.ct).catch(() => { throw new Error('passwort'); }); }
      else if (a.value.length < 8) throw new Error('kurz'); else if (a.value !== b.value) throw new Error('ungleich');
      await Bio.an(a.value); if (!enc) try { await Vault.enablePw(a.value); } catch (e) { Bio.aus(); throw e; } toast(BIO_NAME + ' ist eingeschaltet');
    } catch (e) { const m = { passwort: 'Das Passwort stimmt nicht.', kurz: 'Bitte mindestens 8 Zeichen verwenden.', ungleich: 'Die beiden Eingaben stimmen nicht überein.', prf: 'Dafür braucht das iPad mindestens iPadOS 18 und der Mac macOS 15.' }[e.message]; if (m) Dialog.alert(m, 'Nicht eingeschaltet'); else toast('Nicht eingeschaltet'); }
    neu();
  }, 'set-bio');
  const r = iosRow(sw); r.hidden = !Bio.rec; if (!Bio.rec) Bio.geht().then((g) => { r.hidden = !g; }); return r;
}
