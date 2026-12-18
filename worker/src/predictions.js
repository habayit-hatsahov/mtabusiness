// ליגת הניחושים - החיבור של הוורקר לקוד הליגה (predictions/src/server). כאן רק הדבק: זהות, פוש, התראות.
// מתג הכיבוי: settings/predictions. בלי המסמך או עם enabled:false - אוהד לא יכול לשחק, ונעילה/פרסום/הודעות לא רצים.
import { handlePredictions, runPredictions, purgePlayer, sweepDeleted, createStore, servePhoto } from '../../predictions/src/server/index.mjs';
import { getGoogleAccessToken, uidFromIdToken, verifyAdminIdToken } from './jwt.js';
import { firestorePatch } from './firestore.js';
import { sendFcmToMember } from './fcm.js';
import { alertAdmins } from './bizfix.js';

const storeFor = (env, token) => createStore({ projectId: env.FIREBASE_PROJECT_ID, token });

export async function handlePred(pathname, request, env, limited, ctx) {
  const body = await request.json().catch(() => null), token = await getGoogleAccessToken(env);
  return handlePredictions(pathname, body, {
    store: storeFor(env, token),
    uidFromIdToken: (t) => uidFromIdToken(env, t),
    verifyAdmin: (t) => verifyAdminIdToken(env, t),
    limited,
    // ברקע: האוהד שדיווח לא מחכה למייל ולפוש שלנו
    alertAdmins: (a) => { const p = alertAdmins(env, token, a).catch((e) => console.error('pred report alert failed', String(e))); if (ctx?.waitUntil) ctx.waitUntil(p); else return p; },
  });
}

// כל 5 דקות: נעילה, פרסום, פתיחת המשחק הבא, הודעות. כבוי = קריאה אחת ויציאה
export async function runPredCron(env, token) {
  return runPredictions(storeFor(env, token), {
    sendPush: async (uid, tokens, msg) => {
      const r = await sendFcmToMember(env, token, tokens, msg);
      if (r.deadKeys.length) {
        const left = Object.fromEntries(Object.entries(tokens).filter(([k]) => !r.deadKeys.includes(k)));
        await firestorePatch(env, token, `members/${uid}`, { nativePushTokens: left }).catch((e) => console.error('pred push cleanup failed', uid, String(e)));
      }
      return { sent: r.sent };
    },
    alertAdmins: (a) => alertAdmins(env, token, a),
  });
}

// §923 - GET /pred/img: תמונה של אוהד / ליגת חברים לפי מזהה אקראי. שעה במטמון של קלאודפלייר, כדי שהסרה תתפוס מהר
export async function handlePredImage(url, env, ctx) {
  const id = url.searchParams.get('i'), store = storeFor(env, await getGoogleAccessToken(env)), cache = caches.default;
  const load = async () => {
    const k = new Request(`https://yz-internal.invalid/pred-img/${id}`), hit = await cache.match(k);
    if (hit) return hit.json();
    const d = (await store.get(`ylPhotos/${id}`))?.data;
    if (d) ctx.waitUntil(cache.put(k, new Response(JSON.stringify({ b64: d.b64 }), { headers: { 'Cache-Control': 'public, max-age=3600', 'Content-Type': 'application/json' } })));
    return d;
  };
  const r = await servePhoto(store, id, { load }), headers = { 'Cache-Control': r.cache, 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*' };
  return r.status === 200 ? new Response(r.bytes, { status: 200, headers: { ...headers, 'Content-Type': r.type } }) : new Response(null, { status: r.status, headers });
}

export const purgePredPlayer = (env, token, uid) => purgePlayer(storeFor(env, token), uid);
export const sweepPredDeleted = (env, token) => sweepDeleted(storeFor(env, token));
