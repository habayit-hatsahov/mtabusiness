// Yellow League - חידון המכביסטים: החיבור לוורקר, באותו דפוס של predictions/src/server/index.mjs.
// אין כאן ייבוא מהוורקר: הכול נכנס ב-deps. /quiz/league (אוהד), /quiz/admin (מנהל).
import { quizUserAction, quizAdminAction, runQuiz, purgeQuizPlayer, publishQuiz } from './server.mjs';
import { QuizError } from './engine.mjs';
import { signView } from './images.mjs';
export { serveQuizImage } from './images.mjs';
export { runQuiz, purgeQuizPlayer, publishQuiz };

// ניסיון אחד = 10 עד 20 קריאות. 90 לרבע שעה לאוהד משאיר מקום לרשת גרועה, ועוצר הצפה
export const RATE = { act: [90, 900], join: [10, 900] };

// deps: store, uidFromIdToken(idToken) → uid, verifyAdmin(idToken) → uid, limited(bucket, key, limit, windowSec) → bool, imgKey (חתימת תמונות, §874)
// now מגיע מהשרת בלבד. שום שדה של זמן או ניקוד לא נלקח מגוף הבקשה.
export async function handleQuiz(pathname, body, deps, now = new Date().toISOString()) {
  const fail = (status, error, msg, extra) => ({ status, body: { error, msg, ...extra } });
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'bad_request', 'בקשה לא תקינה');
  const admin = pathname === '/quiz/admin';
  if (!admin && pathname !== '/quiz/league') return fail(404, 'not_found', '');
  let uid;
  try { uid = await (admin ? deps.verifyAdmin : deps.uidFromIdToken)(body.idToken); } catch { return fail(401, 'not_signed_in', 'צריך להתחבר מחדש'); }
  if (!uid) return fail(401, 'not_signed_in', 'צריך להתחבר מחדש');
  if (!admin) { const [n, w] = RATE[body.action === 'join' ? 'join' : 'act']; if (deps.limited('quiz_' + (body.action === 'join' ? 'join' : 'act'), uid, n, w)) return fail(429, 'too_many', 'יותר מדי פעולות. אפשר לנסות שוב בעוד כמה דקות'); }
  try {
    const r = (await (admin ? quizAdminAction : quizUserAction)(deps.store, uid, body, now)) || {};
    if (!admin) await signView(r, deps.imgKey, body.matchId); // §874: 'qimg:' ← כתובת חתומה שפגה עם השאלה
    return { status: 200, body: { ok: true, ...r } };
  } catch (e) {
    if (e instanceof QuizError) return fail(400, e.code, e.message);
    if (e?.conflict) return fail(409, 'busy', 'רגע, מנסים שוב');
    if (admin) return fail(400, 'rejected', String(e?.message || e).slice(0, 300));
    console.error('quiz failed', body.action, e);
    return fail(500, 'failed', 'משהו השתבש. אפשר לנסות שוב');
  }
}
