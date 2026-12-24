// §1006 — רמי: "צריך לתת דרך להפסיק דיוור במייל ובפרופיל, זה רק מהמיילים כן כי התראות זה בנפרד לכבות".
// mailOptOut:true על החבר ועל העסק שלו = לא מקבל הודעות תפוצה במייל (מרכז ההודעות). ממשיכים להגיע: קוד כניסה, אישור,
// דחייה, תשובות מהצוות והודעה אישית מכרטיס העסק. האפליקציה והפוש - לא מושפעים.
// שתי דרכים: הקישור בתחתית המייל (חתום, בלי כניסה לחשבון) → mail-stop.html, והמתג ב"האזור שלי" → הגדרות (idToken).
import { firestoreGetDoc, firestorePatchIfExists, firestoreCreateDoc } from './firestore.js';
import { getGoogleAccessToken, uidFromIdToken } from './jwt.js';

const SITE = 'https://yellowzone.co.il/';
const ID = /^[A-Za-z0-9_-]{1,128}$/;

// החתימה: אותה שיטה כמו קישור החנות (onlineshops.js linkSig) - מפתח שנגזר מהמפתח הפרטי של חשבון השירות, בלי סוד חדש
let keys = new Map();
async function key(env) {
  const src = env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!keys.has(src)) {
    const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.parse(src).private_key + '|mail-stop-v1'));
    keys = new Map([[src, await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])]]);
  }
  return keys.get(src);
}
export async function stopSig(env, t, id) {
  const s = await crypto.subtle.sign('HMAC', await key(env), new TextEncoder().encode(t + ':' + id));
  return btoa(String.fromCharCode(...new Uint8Array(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 24);
}
export const stopLink = async (env, t, id) => `${SITE}mail-stop.html?t=${t}&id=${encodeURIComponent(id)}&k=${await stopSig(env, t, id)}`;
const same = (a, b) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };

// t: 'm' אוהד / 'b' עסק. לעסק נבדק גם הבעלים - אותו אדם
export const mailStopped = (t, mf, bf) => (mf || {}).mailOptOut === true || (t === 'b' && (bf || {}).mailOptOut === true);

// POST /mail-optout { t, id, k } או { idToken } · stop: true/false לשינוי, בלי stop = רק המצב
export async function handleMailOptOut({ t, id, k, idToken, stop }, env) {
  if (idToken) {
    try { id = await uidFromIdToken(env, idToken); t = 'm'; } catch (e) { return { error: 'invalid_id_token' }; }
  } else if ((t !== 'm' && t !== 'b') || !ID.test(String(id || '')) || !same(String(k || ''), await stopSig(env, t, id))) return { error: 'bad_link' };

  const token = await getGoogleAccessToken(env);
  // האדם: החבר + העסק שהוא הבעלים שלו (מכל כיוון שממנו הגיע)
  let biz = t === 'b' ? await firestoreGetDoc(env, token, `businesses/${id}`) : null;
  const memberId = t === 'm' ? id : (biz && biz.fields.ownerMemberId) || null;
  const member = memberId ? await firestoreGetDoc(env, token, `members/${memberId}`) : null;
  if (t === 'm' && member && member.fields.linkedBusinessId) {
    biz = await firestoreGetDoc(env, token, `businesses/${member.fields.linkedBusinessId}`);
    if (biz && biz.fields.ownerMemberId !== id) biz = null;
  }
  if (!member && !biz) return { error: 'not_found' };
  const now = mailStopped('b', member && member.fields, biz && biz.fields);
  if (typeof stop !== 'boolean' || stop === now) return { ok: true, stopped: now };

  for (const [coll, d] of [['members', member], ['businesses', biz]]) {
    if (!d) continue;
    await firestorePatchIfExists(env, token, `${coll}/${d.id}`, { mailOptOut: stop, mailOptOutAt: new Date() });
    await firestoreCreateDoc(env, token, `${coll}/${d.id}/activity`, {
      type: 'edit', title: stop ? 'הפסיק לקבל דיוור במייל' : 'חזר לקבל דיוור במייל', detail: idToken ? 'מהפרופיל באפליקציה' : 'מהקישור בתחתית המייל',
      field: 'mailOptOut', before: !stop, after: stop, actorUid: memberId, actorName: 'המשתמש עצמו', source: 'self', createdAt: new Date(),
    }).catch((e) => console.error('mail optout activity failed', String(e)));
  }
  return { ok: true, stopped: stop };
}
