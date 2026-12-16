// Yellow League - ליגת הידע: החיבור של הוורקר לקוד (predictions/src/quiz). כאן רק הדבק: זהות וחשבון שירות.
// מתג הכיבוי: settings/quiz. בלי המסמך או עם enabled:false - אוהד לא יכול לשחק, וה-cron לא עושה כלום.
import { handleQuiz, runQuiz, purgeQuizPlayer } from '../../predictions/src/quiz/index.mjs';
import { createStore } from '../../predictions/src/server/index.mjs';
import { getGoogleAccessToken, uidFromIdToken, verifyAdminIdToken } from './jwt.js';
import { alertAdmins } from './bizfix.js';

const storeFor = (env, token) => createStore({ projectId: env.FIREBASE_PROJECT_ID, token });

export async function handleQuizRoute(pathname, request, env, limited) {
  const body = await request.json().catch(() => null), token = await getGoogleAccessToken(env);
  return handleQuiz(pathname, body, {
    store: storeFor(env, token),
    uidFromIdToken: (t) => uidFromIdToken(env, t),
    verifyAdmin: (t) => verifyAdminIdToken(env, t),
    limited,
  });
}
// כל 5 דקות, מיד אחרי ליגת הניחושים באותה ריצה - כדי שהפרסום המשותף יקרה באותו סבב
export const runQuizCron = (env, token) => runQuiz(storeFor(env, token), { alertAdmins: (a) => alertAdmins(env, token, a) });
export const purgeQuizMember = (env, token, uid) => purgeQuizPlayer(storeFor(env, token), uid);
