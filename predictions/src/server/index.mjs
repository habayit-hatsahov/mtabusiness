// הניחוש הצהוב - החיבור לוורקר. אין כאן ייבוא מהוורקר: הכול נכנס ב-deps, ר' INTEGRATION.md.
import { leagueAction, PredError, purgePlayer, sweepDeleted } from './leagues.mjs';
import { adminAction } from './admin.mjs';
import { runPredictions } from './cron.mjs';
export { createStore } from './store.mjs';
export { servePhoto } from './photos.mjs';
export { runPredictions, purgePlayer, sweepDeleted };

// deps: store, uidFromIdToken(idToken) → uid, verifyAdmin(idToken) → uid, limited(bucket, key, limit, windowSec) → bool
// מחזיר { status, body }. הודעות השגיאה בעברית ומוכנות להצגה.
export async function handlePredictions(pathname, body, deps, now = new Date().toISOString()) {
  const fail = (status, error, msg) => ({ status, body: { error, msg } });
  if (!body || typeof body !== 'object') return fail(400, 'bad_request', 'בקשה לא תקינה');
  const admin = pathname === '/pred/admin';
  if (!admin && pathname !== '/pred/league') return fail(404, 'not_found', '');
  let uid;
  try { uid = await (admin ? deps.verifyAdmin : deps.uidFromIdToken)(body.idToken); } catch { return fail(401, 'not_signed_in', 'צריך להתחבר מחדש'); }
  // ניחוש קודים: 20 ניסיונות לרבע שעה לאוהד
  // §922: טבלת הליגה היא קריאה בלבד ונטענת בכל כניסה - מכסה משלה, כדי שלא תחסום פעולות
  const kind = ['peek', 'join', 'testerJoin'].includes(body.action) ? 'code' : ['quizTable', 'roundTable', 'inside'].includes(body.action) ? 'read' : body.action === 'photo' ? 'photo' : 'act';
  if (!admin && deps.limited('pred_' + kind, uid, kind === 'read' ? 80 : kind === 'photo' ? 10 : 20, 900)) return fail(429, 'too_many', 'יותר מדי ניסיונות. אפשר לנסות שוב בעוד כמה דקות');
  try {
    const { alert, ...r } = (await (admin ? adminAction : leagueAction)(deps.store, uid, body, now)) || {};
    if (alert) await deps.alertAdmins?.(alert); // דיווח חדש על שם. כבר נשמר, ולכן כשל בהתראה לא מגיע לאוהד
    return { status: 200, body: { ok: true, ...r } };
  } catch (e) {
    if (e instanceof PredError) return fail(400, e.code, e.message);
    if (e?.conflict) return fail(409, 'busy', 'מישהו עדכן באותו רגע. אפשר לנסות שוב');
    // למנהל: הודעות המנוע ("הסגל קצר מ-11"...) הן ההסבר. לאוהד: לא חושפים פנים
    if (admin) return fail(400, 'rejected', String(e?.message || e).slice(0, 300));
    console.error('pred failed', body.action, e);
    return fail(500, 'failed', 'משהו השתבש. אפשר לנסות שוב');
  }
}
