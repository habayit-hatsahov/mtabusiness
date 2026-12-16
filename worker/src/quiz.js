// Yellow League - ליגת הידע: החיבור של הוורקר לקוד (predictions/src/quiz). כאן רק הדבק: זהות וחשבון שירות.
// מתג הכיבוי: settings/quiz. בלי המסמך או עם enabled:false - אוהד לא יכול לשחק, וה-cron לא עושה כלום.
import { handleQuiz, runQuiz, purgeQuizPlayer, serveQuizImage } from '../../predictions/src/quiz/index.mjs';
import { createStore } from '../../predictions/src/server/index.mjs';
import { getGoogleAccessToken, uidFromIdToken, verifyAdminIdToken } from './jwt.js';
import { alertAdmins } from './bizfix.js';

const storeFor = (env, token) => createStore({ projectId: env.FIREBASE_PROJECT_ID, token });
// §874 - מפתח החתימה של תמונות החידון. QUIZ_IMG_KEY אם הוגדר; אחרת חשבון השירות (סוד שכבר קיים) - בלי סוד חדש בפריסה
const imgKey = (env) => env.QUIZ_IMG_KEY || env.FIREBASE_SERVICE_ACCOUNT_JSON || null;

export async function handleQuizRoute(pathname, request, env, limited) {
  const body = await request.json().catch(() => null), token = await getGoogleAccessToken(env);
  return handleQuiz(pathname, body, {
    store: storeFor(env, token),
    uidFromIdToken: (t) => uidFromIdToken(env, t),
    verifyAdmin: (t) => verifyAdminIdToken(env, t),
    limited,
    imgKey: imgKey(env),
  });
}

// §874 - GET /quiz/img: תמונת שאלה בכתובת חתומה (פגה עם השאלה), או אחרי הפרסום - רק מה שבחשיפה של אותו משחק.
// הבייטים לא משתנים (המזהה = sha256), ולכן נשמרים במטמון של קלאודפלייר וקריאת Firestore אחת לכל תמונה, לא לכל אוהד.
export async function handleQuizImage(url, env, ctx) {
  const token = await getGoogleAccessToken(env), store = storeFor(env, token), cache = caches.default;
  const load = async (id) => {
    const k = new Request(`https://yz-internal.invalid/quiz-img/${id}`);
    const hit = await cache.match(k);
    if (hit) return hit.json();
    const d = (await store.get(`quizImages/${id}`))?.data;
    if (d) ctx.waitUntil(cache.put(k, new Response(JSON.stringify(d), { headers: { 'Cache-Control': 'public, max-age=2592000', 'Content-Type': 'application/json' } })));
    return d;
  };
  const r = await serveQuizImage(store, imgKey(env), url.searchParams, Date.now(), { load });
  const headers = { 'Cache-Control': r.cache, 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*' };
  if (r.status !== 200) return new Response(null, { status: r.status, headers });
  return new Response(r.bytes, { status: 200, headers: { ...headers, 'Content-Type': r.type } });
}
// כל 5 דקות, מיד אחרי ליגת הניחושים באותה ריצה - כדי שהפרסום המשותף יקרה באותו סבב
export const runQuizCron = (env, token) => runQuiz(storeFor(env, token), { alertAdmins: (a) => alertAdmins(env, token, a) });
export const purgeQuizMember = (env, token, uid) => purgeQuizPlayer(storeFor(env, token), uid);
