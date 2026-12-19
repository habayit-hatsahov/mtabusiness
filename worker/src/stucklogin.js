// ══ §769 — "תקועים": חבר מאושר שקיבל מפתח כניסה ולא הגיע לדף הבית ═══════════════════════════════
// רמי: "שהיא תתעדכן כל פעם שנראה שמישהו מאושר לא הצליח להתחבר… שיופיעו בתקלות כניסה, שנדע לחזור אליהם".
//
// (1) noteMemberToken - בכל הנפקת custom token לחבר (קוד, Google, Apple, כניסה לבד מהמכשיר שנרשם) נכתב
//     על הרשומה `tokenAt` + `tokenVia`. זה הרגע שבו **השרת** כבר אישר אותו - מכאן הכול תלוי במכשיר.
// (2) runStuckLogins - בכל 10 דק' (מה-cron): מי שקיבל מפתח לפני 10 דק'+ ולא הגיע לדף הבית מאז
//     (`lastSeenAt` - נכתב ע"י home.html) → אירוע `loginFail` אחד עם channel 'stuck' ב-events, עם memberId
//     וטלפון. הוא נכנס לבד ל"תקלות כניסה" במרכז הניהול ("תקלה שלנו"), וכשהחבר ייכנס - אותו מסך כבר
//     מסמן "✅ נכנס בסוף" (כל אירוע עם memberId אחרי זמן הכשל). createdAt = זמן הכתיבה (ר' למטה).
// 🔑 למה בשרת ולא בדף: אצל מי שנתקע באמת (§766-§767) שום דבר מהמכשיר לא מגיע ל-Firestore - גם לא loginFail.
// ⚠️ פעם אחת לכל מפתח: `stuckFor` = ה-tokenAt שכבר דווח. ניסיון חדש (מפתח חדש) שנתקע - שורה חדשה.
//
// ══ §933 — "נתקע" סימן גם מי שנכנס (19.12) ══════════════════════════════════════════════════
// lastSeenAt נכתב רק אחרי שדף הבית קרא את רשומת החבר מהשרת. מי שסגר מהר (או שהקריאה איטית) - הצפייה בדף
// נרשמה ב-events, אבל lastSeenAt לא, והוא סומן "נתקע". עכשיו, לפני שמסמנים:
//   1. יש pageView של home.html אחרי המפתח → נכנס: בלי שורה, ומשלימים lastSeenAt לזמן הצפייה.
//   2. Firebase Auth אומר שהתחבר אחרי המפתח → channel 'signedIn' ("התחבר, לא הגיע לדף הבית") - לא תקלת התחברות.
//   3. אחרת → 'stuck' כמו קודם. בדיקה 1 שנכשלה = לא מסמנים, וחוזרים בעוד 10 דק'; בדיקה 2 שנכשלה = 'stuck'.
import { getGoogleAccessToken, firebaseLastLogins } from './jwt.js';
import { firestorePatch, firestoreRunRangeQuery, firestoreCreateDoc } from './firestore.js';

export const STUCK_AFTER_MS = 10 * 60 * 1000;
const LOOKBACK_MS = 3 * 24 * 3600 * 1000;

// לא נכשל אף פעם: כניסה שהצליחה לא נופלת בגלל רישום.
export async function noteMemberToken(env, memberId, via, accessToken) {
  try {
    if (typeof memberId !== 'string' || !memberId) return;
    const t = accessToken || await getGoogleAccessToken(env);
    await firestorePatch(env, t, `members/${memberId}`, { tokenAt: new Date(), tokenVia: String(via || '').slice(0, 20) });
  } catch (e) { console.error('noteMemberToken failed', String(e)); }
}

const ms = (v) => { const n = v ? Date.parse(v) : NaN; return Number.isFinite(n) ? n : 0; };

const SLACK_MS = 60 * 1000;   // מרווח לשעונים
const PAGE = 1000, MAX_PAGES = 20;

// { memberId: ms } - הצפייה האחרונה של כל אחד בדף הבית מאז fromMs. לפי האינדקס הקיים: type + createdAt יורד.
async function homeViewsSince(env, accessToken, fromMs, ids) {
  const want = new Set(ids), out = {};
  let before = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents:runQuery`, {
      method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: 'events' }],
        select: { fields: [{ fieldPath: 'memberId' }, { fieldPath: 'path' }, { fieldPath: 'createdAt' }] },
        where: { compositeFilter: { op: 'AND', filters: [
          { fieldFilter: { field: { fieldPath: 'type' }, op: 'EQUAL', value: { stringValue: 'pageView' } } },
          { fieldFilter: { field: { fieldPath: 'createdAt' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: new Date(fromMs).toISOString() } } },
        ] } },
        orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
        ...(before ? { startAt: { values: [{ timestampValue: before }], before: false } } : {}),
        limit: PAGE,
      } }),
    });
    if (!r.ok) throw new Error('stuck_home_query_failed: ' + (await r.text()).slice(0, 300));
    const docs = (await r.json()).filter((x) => x.document).map((x) => x.document.fields || {});
    for (const f of docs) {
      const id = f.memberId && f.memberId.stringValue;
      if (!want.has(id) || out[id] || !/home/i.test((f.path && f.path.stringValue) || '')) continue;
      out[id] = ms(f.createdAt && f.createdAt.timestampValue);
    }
    if (docs.length < PAGE) return out;
    before = docs[docs.length - 1].createdAt.timestampValue;
  }
  throw new Error('stuck_home_query_too_many');   // לא ודאי = לא מסמנים
}

export async function runStuckLogins(env, accessToken, now = Date.now(), lastLogins = firebaseLastLogins) {
  const rows = await firestoreRunRangeQuery(env, accessToken, 'members', 'tokenAt', 'GREATER_THAN_OR_EQUAL', new Date(now - LOOKBACK_MS), 300);
  const cand = rows.filter(({ fields: f }) => {
    const tok = ms(f.tokenAt);
    if (!tok || now - tok < STUCK_AFTER_MS) return false;       // עוד לא עברו 10 דק'
    if (f.status !== 'approved' || f.isAdmin === true) return false;
    if (ms(f.lastSeenAt) >= tok - SLACK_MS) return false;       // הגיע לדף הבית אחרי המפתח
    return f.stuckFor !== f.tokenAt;                             // כבר דווח על המפתח הזה
  });
  if (!cand.length) return { checked: rows.length, wrote: 0, signedIn: 0, entered: 0 };
  const home = await homeViewsSince(env, accessToken, Math.min(...cand.map((c) => ms(c.fields.tokenAt))) - SLACK_MS, cand.map((c) => c.id));
  const left = cand.filter((c) => !(home[c.id] >= ms(c.fields.tokenAt) - SLACK_MS));
  let logins = {};
  if (left.length) {
    try { logins = await lastLogins(env, left.map((c) => c.id)); }
    catch (e) { console.error('stuckLogins: auth lookup failed', String(e)); }
  }
  let wrote = 0, signedIn = 0, entered = 0;
  for (const { id, fields: f } of cand) {
    const tok = ms(f.tokenAt);
    if (home[id] >= tok - SLACK_MS) {   // §933 - נכנס, רק הזמן לא נשמר
      await firestorePatch(env, accessToken, `members/${id}`, { lastSeenAt: new Date(home[id]) });
      entered++;
      continue;
    }
    const channel = logins[id] >= tok - SLACK_MS ? 'signedIn' : 'stuck';
    if (channel === 'signedIn') signedIn++;
    await firestoreCreateDoc(env, accessToken, 'events', {
      type: 'loginFail', bizId: null, memberId: id,
      sessionId: ('srv_' + id.slice(0, 10) + '_' + tok.toString(36)).slice(0, 50),
      path: '/welcome.html', referrer: null, device: 'mobile',
      blockId: ('via:' + (f.tokenVia || '?')).slice(0, 50), channel,
      ...(typeof f.phone === 'string' && f.phone ? { phone: f.phone.slice(0, 20) } : {}),
      // ⚠️ זמן הכתיבה ולא זמן המפתח: מרכז הניהול טוען את האירועים בהשלמה (delta) רק מ'האחרון שכבר יש לו פחות 15 דק'',
      // ואירוע עם זמן בעבר לא נשלף לעולם (נתפס חי, 11.11). 'נכנס בסוף' לא נפגע: נכתב רק למי שלא הגיע לדף הבית מאז המפתח.
      createdAt: new Date(now),
    });
    await firestorePatch(env, accessToken, `members/${id}`, { stuckFor: f.tokenAt });
    wrote++;
  }
  return { checked: rows.length, wrote, signedIn, entered };
}
