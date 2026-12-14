// ליגת הניחושים - החיבור של הוורקר לקוד הליגה (predictions/src/server). כאן רק הדבק: זהות, פוש, התראות.
// מתג הכיבוי: settings/predictions. בלי המסמך או עם enabled:false - אוהד לא יכול לשחק, ונעילה/פרסום/הודעות לא רצים.
import { handlePredictions, runPredictions, purgePlayer, sweepDeleted, createStore } from '../../predictions/src/server/index.mjs';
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

export const purgePredPlayer = (env, token, uid) => purgePlayer(storeFor(env, token), uid);
export const sweepPredDeleted = (env, token) => sweepDeleted(storeFor(env, token));
