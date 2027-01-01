/* Schickt die tägliche Erinnerung des Unterrichtsmanagers als Web Push.
   Die Geräte hinterlegen ihre Anmeldung verschlüsselt in der Datenbank; lesen kann sie nur, wer das Secret ERINNERUNG hat.
   Die Mitteilung selbst enthält keinen Inhalt, den Text setzt das Gerät. In das Protokoll kommen nur Anzahlen. */
import { webcrypto as wc, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const ORT = '014befbe0107a607b3f6e931b8d027fc7699028d35eca3d6f23be962d8809c66';
const DB = (process.env.ERINNERUNG_DB || 'https://unterrichtsmanager-a1ecd-default-rtdb.europe-west1.firebasedatabase.app') + '/sync/' + ORT;
const MAX = 50, FENSTER = 62, NACHHOLEN = 180;
const HOSTS = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/];
const b64 = (b) => Buffer.from(b).toString('base64url');

/* Datum und Minuten seit Mitternacht in Uelsen */
export function jetztHier(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { iso: p.year + '-' + p.month + '-' + p.day, min: +p.hour * 60 + +p.minute + +p.second / 60 };
}
export function schluessel(text) {
  const [v, a, b] = String(text || '').trim().split('.'); if (v !== 'um1' || !a || !b) throw new Error('Secret ERINNERUNG hat nicht die erwartete Form');
  const vapid = createPrivateKey({ key: Buffer.from(a, 'base64url'), format: 'der', type: 'pkcs8' });
  const j = createPublicKey(vapid).export({ format: 'jwk' });
  return { vapid, pub: b64(Buffer.concat([Buffer.from([4]), Buffer.from(j.x, 'base64url'), Buffer.from(j.y, 'base64url')])), box: Buffer.from(b, 'base64url') };
}
export async function oeffnen(rec, box) {
  const S = wc.subtle, ec = { name: 'ECDH', namedCurve: 'P-256' };
  const priv = await S.importKey('pkcs8', box, ec, false, ['deriveBits']), pub = await S.importKey('raw', Buffer.from(rec.e, 'base64'), ec, false, []);
  const key = await S.importKey('raw', await S.digest('SHA-256', await S.deriveBits({ name: 'ECDH', public: pub }, priv, 256)), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await S.decrypt({ name: 'AES-GCM', iv: Buffer.from(rec.iv, 'base64') }, key, Buffer.from(rec.ct, 'base64'))));
}
/* Wie viele Minuten bis zur Mitteilung? null = heute nicht (mehr), 0 = jetzt */
export function wartezeit(x, gesendet, hier, seitHier) {
  if (gesendet === hier.iso || !Array.isArray(x.tage) || !x.tage.includes(hier.iso)) return null;
  const m = /^(\d\d):(\d\d)$/.exec(x.zeit || ''); if (!m) return null;
  const soll = +m[1] * 60 + +m[2], d = soll - hier.min;
  if (d > 0) return d <= FENSTER ? d : null;
  if (-d > NACHHOLEN || (seitHier.iso === hier.iso && seitHier.min > soll)) return null;
  return 0;
}
async function netz(url, opt = {}) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, Object.assign({ signal: AbortSignal.timeout(20000) }, opt)); if (r.status < 500 || i >= 3) return r; } catch (e) { if (i >= 3) throw e; }
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
}
async function schicken(x, K) {
  const u = new URL(x.sub); if (u.protocol !== 'https:' || !HOSTS.some((h) => h.test(u.hostname))) return 410;
  const kopf = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64(JSON.stringify({ aud: u.origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://ostermannivan.github.io/Unterrichtsmanager/' }));
  const jwt = kopf + '.' + b64(sign('sha256', Buffer.from(kopf), { key: K.vapid, dsaEncoding: 'ieee-p1363' }));
  const r = await netz(u.href, { method: 'POST', redirect: 'error', headers: { TTL: '10800', Urgency: 'high', Topic: 'eintragenUM1', Authorization: 'vapid t=' + jwt + ', k=' + K.pub } });
  /* Nur den Grund des Dienstes nennen, nie die Adresse des Geräts */
  if (r.status >= 400) { const t = await r.text().catch(() => ''); let g = ''; try { g = JSON.parse(t).reason; } catch (e) { /* kein JSON */ } console.log('Grund: ' + String(g || '?').replace(/[^A-Za-z0-9 ]/g, '').slice(0, 60) + ' (' + u.hostname.split('.').slice(-2).join('.') + ')'); }
  return r.status;
}
async function lesen(K) {
  const r = await netz(DB + '.json'); if (!r.ok) throw new Error('Datenbank antwortet mit ' + r.status);
  const all = (await r.json()) || {}, out = [];
  for (const [id, rec] of Object.entries(all.u || {}).filter(([k]) => /^[a-z0-9]{6,40}$/i.test(k)).slice(0, MAX)) {
    try { out.push({ id, x: await oeffnen(rec, K.box), gesendet: (all.s || {})[id] || '' }); } catch (e) { /* fremder oder alter Eintrag */ }
  }
  return out;
}
export async function lauf() {
  if (!process.env.ERINNERUNG) { console.log('Das Secret ERINNERUNG fehlt noch. Es wird nichts geschickt.'); return; }
  const K = schluessel(process.env.ERINNERUNG), probe = process.env.PROBE === 'true', ende = Date.now() + (FENSTER + 3) * 60000;
  for (;;) {
    const L = await lesen(K), hier = jetztHier(); let ok = 0, weg = 0, fehler = 0, naechste = Infinity;
    for (const { id, x, gesendet } of L) {
      const w = probe ? 0 : wartezeit(x, gesendet, hier, jetztHier(new Date(x.seit || 0)));
      if (w == null) continue; if (w > 0) { naechste = Math.min(naechste, w); continue; }
      let st = 0; try { st = await schicken(x, K); } catch (e) { /* zählt als Fehler */ }
      if (st === 404 || st === 410) { weg++; await netz(DB + '/u/' + id + '.json', { method: 'DELETE' }); await netz(DB + '/s/' + id + '.json', { method: 'DELETE' }); continue; }
      if (st >= 200 && st < 300) { ok++; if (!probe) await netz(DB + '/s/' + id + '.json', { method: 'PUT', body: JSON.stringify(hier.iso) }); } else { fehler++; console.log('Ablehnung mit Status ' + st); }
    }
    console.log(hier.iso + ': ' + L.length + ' Geräte, ' + ok + ' geschickt, ' + weg + ' abgemeldet, ' + fehler + ' Fehler');
    if (probe || !isFinite(naechste) || Date.now() + naechste * 60000 > ende) { if (fehler) process.exitCode = 1; return; }
    await new Promise((r) => setTimeout(r, naechste * 60000 + 500));
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await lauf();
