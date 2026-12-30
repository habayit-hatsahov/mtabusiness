// Yellow League - חידון המכביסטים: צד השרת. אותה שכבת store של הניחוש הצהוב (predictions/src/server/store.mjs),
// ולכן אותו קוד רץ מול האמולטור בבדיקות ומול Firestore בייצור.
//
// המודל (סבב שלב 1 מול ChatGPT, GAP סעיף ח):
//   quizzes/{matchId}          סטטוס, מועדים, מידע כללי. בלי שאלות. נקרא לבודקים בחוקים
//   quizSecrets/{matchId}      השאלות, המפתח, החלופות וההסברים. אין כלל בחוקים = סגור לכולם, רק הוורקר
//   quizAttempts/{matchId}_{uid}  הניסיון. נכתב רק בוורקר (אין כלל). Firestore = מקור האמת היחיד, כל שינוי תקף נכתב
//   quizProfiles/{uid}         הצטרפות לחידון המכביסטים (נפרדת מהניחושים)
//   quizTotals/{matchId}_{n}   ניקוד מרוכז לכל המשתתפים במחזור (פרטי) - ממנו כל הטבלאות נסכמות מחדש
//   quizResults/{matchId}_{uid}, quizCrowd/{matchId}, quizReveal/{matchId}, quizRoundTables/{matchId}, quizStandings/{seasonId} + {seasonId}_{YYYY-MM}, quizMe/{seasonId}_{uid}, quizContestTables/{contestId}
//   quizContests/{contestId}   תחרות שהמנהל מגדיר מראש: שם, from/to (ימים בישראל), פרס אופציונלי. הטבלה החודשית הקבועה - בלי פרס; פרס רק דרך תחרות (רמי 16.12)
//                              נכתבים רק בפרסום; החוקים מראים אותם רק כש-quizzes/{matchId} במצב published
//   quizJobs/*                 חכירה, כשלים, עבודות חישוב מחדש. סגור
//   settings/quiz              מתג הכיבוי: { enabled, testersOnly, seasonId }. הבודקים = predTesters (אותה קבוצה)
import { timesOf, sourceProblems, GRACE_MS, AWAY_MS, QSTATUS, QuizError, quizLockAt, parseLockAt, fallbackAt, monthOf, ageProblem, validateContest, inContest, approveBy, orderFor, questionsHash,
  validateQuestions, checkQuestion, cleanValue, publicQuestion, scoreAttempt, rankRows, sumTotals, crowdOf } from './engine.mjs';
import { putQuizImage } from './images.mjs';
import { requireImages, openFields } from './open.mjs'; // §1061
import { createFeedback } from './feedback.mjs';
import { nicknameProblem } from '../client/pred-client.mjs';
import { loadBlocked, safeName } from '../server/names.mjs';

export const QUIZ_TERMS = 'quiz-v1';
const CHUNK = 4000;            // משתתפים במסמך quizTotals אחד (מתחת למגבלת 1MB)
const TOP_N = 100;
const LEASE_MS = 10 * 60000;
const FAIL_ALERT_AT = 3;
const iso = (ms) => new Date(ms).toISOString();
const bad = (code, msg) => { throw new QuizError(code, msg); };
const okId = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v) ? v : bad('bad_request', 'בקשה לא תקינה'));
const attemptPath = (mid, uid) => `quizAttempts/${mid}_${uid}`;

/* ───── השאלות: נקראות פעם אחת למופע וורקר. אחרי הפתיחה הן קפואות, ולכן המטמון בטוח (המפתח כולל את הטביעה) ───── */
const SECRET_CACHE = new Map();
async function secretsFor(store, qz) {
  const key = qz.matchId + '|' + qz.frozenHash;
  if (qz.frozenHash && SECRET_CACHE.has(key)) return SECRET_CACHE.get(key);
  const d = (await store.get(`quizSecrets/${qz.matchId}`))?.data;
  if (!d) bad('closed', 'החידון לא זמין');
  const qs = JSON.parse(d.questions);
  if (qz.frozenHash) {
    if (questionsHash(qs) !== qz.frozenHash) throw new Error('השאלות השתנו אחרי הפתיחה - נעצר'); // לא אמור לקרות: הגנה
    if (SECRET_CACHE.size > 50) SECRET_CACHE.clear();
    SECRET_CACHE.set(key, qs);
  }
  return qs;
}
export const _clearCache = () => SECRET_CACHE.clear();

/* ───── מי רשאי ───── */
export async function loadQuizSettings(store) { return (await store.get('settings/quiz'))?.data || null; }
async function requirePlayer(store, uid, { joined = true, now = new Date().toISOString() } = {}) {
  const docs = await store.getMany([`members/${uid}`, `quizProfiles/${uid}`, 'settings/quiz', `predTesters/${uid}`]);
  const s = docs.get('settings/quiz')?.data;
  if (!s || s.enabled !== true) bad('closed', 'חידון המכביסטים סגור כרגע');
  if (s.testersOnly && !docs.get(`predTesters/${uid}`)) bad('closed', 'חידון המכביסטים ייפתח בקרוב');
  const m = docs.get(`members/${uid}`)?.data;
  if (!m || m.status !== 'approved') bad('not_approved', 'רק חברים מאושרים יכולים לשחק');
  const profile = docs.get(`quizProfiles/${uid}`)?.data || null;
  if (joined && !profile) bad('not_joined', 'קודם מצטרפים לחידון המכביסטים');
  if (profile?.disqualified) bad('disqualified', 'החשבון לא משתתף בחידון המכביסטים');
  if (profile) ageCheck(m, profile.parentOk, now); // גם אחרי ההצטרפות: תאריך שתוקן לגיל מתחת ל-13 עוצר
  return { settings: s, profile, member: m };
}
// §858: אותו מנגנון ואותם שדות של הניחוש הצהוב (members.birthDate, members.parentOk / parentOk בפרופיל)
function ageCheck(member, parentOk, now) {
  const p = ageProblem(member, parentOk, now);
  if (p === 'no_birthdate') bad('no_birthdate', 'צריך תאריך לידה בפרטים האישיים כדי להצטרף');
  if (p === 'under13') bad('under13', 'חידון המכביסטים הוא מגיל 13. אפשר לשחק יחד עם הורה, דרך החשבון שלו');
  if (p === 'parent') bad('parent', 'מגיל 13 עד 17 צריך אישור של הורה כדי להשתתף');
}

/* ───── הצטרפות ───── */
async function join(store, uid, { nickname, terms, parentOk }, now) {
  const { profile, member } = await requirePlayer(store, uid, { joined: false, now });
  if (profile) return { joined: true, already: true };
  if (terms !== QUIZ_TERMS) bad('terms', 'צריך לאשר את התקנון');
  ageCheck(member, parentOk === true, now);
  const minorOk = parentOk === true && ageProblem(member, false, now) === 'parent';
  const game = (await store.get(`gameProfiles/${uid}`))?.data;
  const name = typeof nickname === 'string' && nickname.trim() ? nickname.trim() : game?.nickname, photo = game?.photo ? { photo: game.photo } : {}; // §923
  if (!name) bad('bad_name', 'צריך כינוי');
  const p = nicknameProblem(name);
  if (p) bad('bad_name', p);
  if (safeName(name, await loadBlocked(store)) !== name) bad('bad_name', 'השם הזה לא זמין');
  await store.createOnce(`quizProfiles/${uid}`, { uid, nickname: name, joinedAt: now, terms: QUIZ_TERMS, ...photo, ...(minorOk ? { parentOk: true } : {}) });
  return { joined: true };
}

/* ───── §912ג הרשמה אחת ל-Yellow League (רמי: "ההרשמה היא אחת לליגה שהיא מטריה של החידון והניחוש") ─────
   שני הפרופילים - הניחוש (gameProfiles) והחידון (quizProfiles) - באותה טרנזקציה: או שניהם, או כלום.
   הבדיקות: של החידון (join) + של הניחוש כמו בכללים של gameProfiles (פתוח, מאושר, גיל 13 / אישור הורה, שם 2-20). */
async function joinLeague(store, uid, { nickname, terms, pushOptIn, parentOk }, now) {
  const { member } = await requirePlayer(store, uid, { joined: false, now });
  if (terms !== QUIZ_TERMS) bad('terms', 'צריך לאשר את התקנון');
  ageCheck(member, parentOk === true, now);
  const name = typeof nickname === 'string' ? nickname.trim() : '';
  const p = nicknameProblem(name);
  if (p) bad('bad_name', p);
  if (safeName(name, await loadBlocked(store)) !== name) bad('bad_name', 'השם הזה לא זמין');
  const docs = await store.getMany(['settings/predictions', `predTesters/${uid}`]);
  const ps = docs.get('settings/predictions')?.data;
  const predOn = ps?.enabled === true && (!ps.testersOnly || docs.has(`predTesters/${uid}`));
  const minor = parentOk === true && ageProblem(member, false, now) === 'parent' ? { parentOk: true } : {};
  return store.tx(async (t) => {
    const [g, q] = [await t.get(`gameProfiles/${uid}`), await t.get(`quizProfiles/${uid}`)];
    if (predOn) {
      if (g) t.set(`gameProfiles/${uid}`, { nickname: name, pushOptIn: pushOptIn === true, updatedAt: now }, { merge: true });
      else t.set(`gameProfiles/${uid}`, { nickname: name, pushOptIn: pushOptIn === true, updatedAt: now, joinedAt: now, ...minor });
    }
    if (!q) t.set(`quizProfiles/${uid}`, { uid, nickname: name, joinedAt: now, terms: QUIZ_TERMS, ...(g?.data.photo ? { photo: g.data.photo } : {}), ...minor });
    return { joined: true, pred: predOn, quiz: true };
  });
}

/* ───── מצב (קריאה בלבד, בלי שאלות) ───── */
const QUIZ_PUBLIC = ['matchId', 'seasonId', 'opponent', 'kickoff', 'lockAt', 'status', 'count', 'openedAt', 'publishedAt', 'movedTo', 'publishMode'];
const pickQuiz = (q) => Object.fromEntries(QUIZ_PUBLIC.filter((k) => q[k] !== undefined).map((k) => [k, q[k]]));
async function state(store, uid, { matchId }, now) {
  const { settings, profile } = await requirePlayer(store, uid, { joined: false, now });
  let qz;
  if (matchId) qz = (await store.get(`quizzes/${okId(matchId)}`))?.data;
  else {
    const live = (await store.query('quizzes', [['seasonId', 'EQUAL', settings.seasonId], ['status', 'IN', [QSTATUS.OPEN, QSTATUS.LOCKED, QSTATUS.APPROVED]]], { limit: 20 })).map((d) => d.data);
    qz = live.sort((a, b) => Date.parse(a.lockAt) - Date.parse(b.lockAt))[0];
  }
  if (!qz || [QSTATUS.DRAFT, QSTATUS.SKIPPED, QSTATUS.CANCELLED].includes(qz.status)) return { joined: !!profile, quiz: null, serverNow: now };
  const a = profile ? (await store.get(attemptPath(qz.matchId, uid)))?.data : null;
  const t = Date.parse(now), open = qz.status === QSTATUS.OPEN && t < Date.parse(qz.lockAt);
  return {
    joined: !!profile, serverNow: now, quiz: { ...pickQuiz(qz), open },
    attempt: a ? { done: isDone(a, qz, t), waiting: !isDone(a, qz, t) && isWaiting(a, t), startedAt: a.startedAt, answered: answered(a) } : null,
  };
}
const answered = (a) => Object.values(a.q).filter((s) => s.final && s.last != null).length;
// §879: בלי תקרת 120 שניות - החידון נגמר רק כשכל השאלות ננעלו או בנעילת החידון
const isDone = (a, qz, t) => a.done || a.idx >= a.order.length || t >= Date.parse(qz.lockAt);
const isWaiting = (a, t) => { const s = a.q[a.order[a.idx]]; return a.missed != null || !!(s?.shownAt && !s.final && t > Date.parse(s.deadline) + AWAY_MS); };

/* ───── הניסיון ─────
   כל פעולה היא טרנזקציה אחת: קריאה של הניסיון ← החלטה לפי שעון השרת ← כתיבה (אם השתנה משהו).
   התנגשות (שני מכשירים / שתי בקשות במקביל) = ניסיון חוזר של הטרנזקציה, ולכן אין "כתיבה שאבדה". */

/** נועל את השאלה הנוכחית. confirm = לחיצת "אישור" בזמן; אחרת (הזמן נגמר) ננעלת הבחירה האחרונה שנקלטה */
function lockCurrent(a, t, confirm) {
  const qid = a.order[a.idx], s = a.q[qid];
  if (!s) return;
  const inTime = t <= Date.parse(s.deadline);
  s.final = true;
  s.lockedAt = s.last != null ? (confirm && inTime ? iso(t) : s.lastAt) : null;
  a.idx++;
}
/** מוודא שהשאלה הנוכחית חשופה ובתוקף: שאלה שהזמן שלה עבר ננעלת. §879: אם עבר יותר מ-AWAY_MS (האוהד יצא) -
 *  a.missed = מספר השאלה שפגה, והבאה לא נחשפת עד go (השעון שלה מתחיל רק בלחיצה). go = true רק מ-start חדש / go */
function settle(a, qz, qs, t, go = false) {
  let changed = false;
  for (let guard = 0; guard < 10; guard++) {
    if (a.done) return changed;
    const lockAt = Date.parse(qz.lockAt);
    const qid = a.order[a.idx], s = qid && a.q[qid];
    if (s?.shownAt && t > Date.parse(s.deadline)) { if (t > Date.parse(s.deadline) + AWAY_MS) a.missed = a.idx + 1; lockCurrent(a, t, false); changed = true; continue; }
    if (a.idx >= a.order.length || t >= lockAt) {
      if (s?.shownAt && !s.final) lockCurrent(a, t, false);
      a.done = true; return true;
    }
    if (!s?.shownAt) {
      if (a.missed != null && !go) return changed; // מחכה ללחיצה. שום דבר מהשאלה הבאה לא יוצא מהשרת
      a.missed = null;
      const q = qs.find((x) => x.id === qid);
      const deadline = Math.min(t + timesOf(qz)[q.type] * 1000 + GRACE_MS, lockAt); // הנעילה בלי סובלנות
      a.q[qid] = { shownAt: iso(t), deadline: iso(deadline), last: null, lastAt: null, seq: 0, final: false, lockedAt: null };
      changed = true;
    }
    return changed;
  }
  return changed;
}
function view(a, qz, qs, uid, now) {
  const base = { serverNow: now, answered: answered(a), ver: a.ver };
  if (a.done) return { ...base, done: true, missed: a.missed ?? null };
  const qid = a.order[a.idx], s = a.q[qid], q = qs.find((x) => x.id === qid);
  if (!s?.shownAt) return { ...base, done: false, wait: { missed: a.missed, n: a.idx + 1, of: a.order.length } }; // §879: בלי תוכן השאלה
  return { ...base, done: false, q: { ...publicQuestion(q, uid, timesOf(qz)), n: a.idx + 1, of: a.order.length, shownAt: s.shownAt, deadline: s.deadline, last: s.last, seq: s.seq } };
}
async function withAttempt(store, uid, matchId, now, fn) {
  const mid = okId(matchId), t = Date.parse(now);
  await requirePlayer(store, uid, { now });
  return store.tx(async (tx) => {
    const qz = (await tx.get(`quizzes/${mid}`))?.data;
    if (!qz || ![QSTATUS.OPEN, QSTATUS.LOCKED, QSTATUS.PUBLISHED].includes(qz.status)) bad('closed', 'החידון סגור');
    const qs = await secretsFor(store, qz);
    const cur = await tx.get(attemptPath(mid, uid));
    const out = await fn({ qz, qs, a: cur?.data || null, t, tx, mid });
    if (out.write) tx.set(attemptPath(mid, uid), { ...out.write, ver: (out.write.ver || 0) + 1 });
    return out.res;
  });
}

/** "התחל" - אידמפוטנטי: לחיצה שנייה (או מכשיר שני) מחזירה את אותו ניסיון, אף פעם לא מתחילה מחדש */
async function start(store, uid, { matchId }, now) {
  return withAttempt(store, uid, matchId, now, ({ qz, qs, a, t, mid }) => {
    if (a) { const ch = settle(a, qz, qs, t); return { write: ch ? a : null, res: { ...view(a, qz, qs, uid, now), resumed: true } }; }
    if (qz.status !== QSTATUS.OPEN || t >= Date.parse(qz.lockAt)) bad('closed', 'החידון סגור');
    const na = { uid, matchId: mid, seasonId: qz.seasonId, startedAt: now, order: orderFor(uid, mid, qs), idx: 0, q: {}, done: false, ver: 0 };
    settle(na, qz, qs, t, true);
    return { write: na, res: view(na, qz, qs, uid, now) };
  });
}
const seqOf = (v) => (Number.isSafeInteger(v) && v > 0 ? v : bad('bad_request', 'חסר מספר פעולה'));

/** שינוי בחירה. seq = מספר פעולה עולה של המכשיר: בקשה ישנה שמגיעה אחרי חדשה לא דורסת אותה */
async function select(store, uid, { matchId, qid, value, seq }, now) {
  const n = seqOf(seq);
  return withAttempt(store, uid, matchId, now, ({ qz, qs, a, t }) => {
    if (!a) bad('no_attempt', 'עוד לא התחלת');
    const cur = a.order[a.idx], s = a.q[qid];
    if (a.done || qid !== cur || !s || s.final) return { res: { ok: false, why: 'not_current', ...view(a, qz, qs, uid, now) } };
    if (t > Date.parse(s.deadline)) return { res: { ok: false, why: 'late', ...view(a, qz, qs, uid, now) } };
    if (n <= s.seq) return { res: { ok: true, stale: true, seq: s.seq, last: s.last } };
    const v = cleanValue(qs.find((x) => x.id === qid), value);
    Object.assign(s, { last: v, lastAt: now, seq: n });
    return { write: a, res: { ok: true, seq: n, last: v, deadline: s.deadline, serverNow: now } };
  });
}

/** אישור / הזמן נגמר: נועל את qid ומחזיר את הבאה. אישור כפול על אותה שאלה לא מדלג על שאלה */
async function next(store, uid, { matchId, qid, value, seq }, now) {
  return withAttempt(store, uid, matchId, now, ({ qz, qs, a, t }) => {
    if (!a) bad('no_attempt', 'עוד לא התחלת');
    if (!a.order.includes(qid)) bad('bad_request', 'שאלה לא מוכרת');
    let changed = false;
    if (!a.done && a.order[a.idx] === qid && a.q[qid] && !a.q[qid].final) {
      const s = a.q[qid], inTime = t <= Date.parse(s.deadline);
      if (value !== undefined && inTime && seqOf(seq) > s.seq) Object.assign(s, { last: cleanValue(qs.find((x) => x.id === qid), value), lastAt: now, seq });
      if (t > Date.parse(s.deadline) + AWAY_MS) a.missed = a.idx + 1; // §879: הקריאה של הלקוח כשהזמן נגמר הגיעה רק כשחזר - מחכים ללחיצה
      lockCurrent(a, t, value !== undefined);
      changed = true;
    }
    changed = settle(a, qz, qs, t) || changed;
    return { write: changed ? a : null, res: view(a, qz, qs, uid, now) };
  });
}

/** §879: לחיצה על לשאלה הבאה אחרי שהזמן של שאלה נגמר בזמן שיצא. השעון של הבאה מתחיל עכשיו. אידמפוטנטי (לחיצה כפולה לא מדלגת) */
async function go(store, uid, { matchId }, now) {
  return withAttempt(store, uid, matchId, now, ({ qz, qs, a, t }) => {
    if (!a) bad('no_attempt', 'עוד לא התחלת');
    const ch = settle(a, qz, qs, t, true);
    return { write: ch ? a : null, res: view(a, qz, qs, uid, now) };
  });
}

/** חזרה לאפליקציה / רענון / מכשיר אחר */
async function resume(store, uid, { matchId }, now) {
  return withAttempt(store, uid, matchId, now, ({ qz, qs, a, t }) => {
    if (!a) return { res: { done: false, notStarted: true, serverNow: now } };
    const ch = settle(a, qz, qs, t);
    return { write: ch ? a : null, res: view(a, qz, qs, uid, now) };
  });
}

/* ───── תוצאות אחרי פרסום (גם החוקים פותחים אותן, אבל המסך יכול לקבל מכאן) ───── */
async function myResult(store, uid, { matchId }) {
  const mid = okId(matchId);
  const qz = (await store.get(`quizzes/${mid}`))?.data;
  if (qz?.status !== QSTATUS.PUBLISHED) bad('not_published', 'התוצאות יתפרסמו יחד עם תוצאות הניחושים');
  const [r, rev] = [await store.get(`quizResults/${mid}_${uid}`), await store.get(`quizReveal/${mid}`)];
  return { result: r?.data ? { ...r.data, rows: JSON.parse(r.data.rows) } : null, reveal: rev ? JSON.parse(rev.data.questions) : null };
}

const FB = createFeedback({ bad, okId, requirePlayer, isDone, attemptPath }); // §915
export const USER_ACTIONS = { state, join, joinLeague, start, select, next, go, resume, result: myResult, feedback: FB.feedback, fbState: FB.fbState };
export async function quizUserAction(store, uid, body, now) {
  const fn = Object.hasOwn(USER_ACTIONS, body.action) ? USER_ACTIONS[body.action] : bad('bad_request', 'פעולה לא מוכרת');
  return fn(store, uid, body, now);
}

/* ═════════ ניהול ═════════ */
function audit(matchId, action, by, now, info) { return { path: `quizAudit/${matchId}_${action}_${Date.parse(now)}`, data: { matchId, action, by, at: now, info: info ? JSON.stringify(info) : null } }; }

/** יצירה / עדכון של חידון. רק לפני הפתיחה. עריכה אחרי אישור מחזירה לטיוטה (צריך לאשר שוב).
 *  §879 lockAt (רשות): נעילה ידנית לחידון הזה - אחרי עכשיו ולפני שריקת הפתיחה. בלי = 00:00 ביום המשחק,
 *  חוץ מעדכון של חידון שכבר יש לו נעילה ידנית (lockCustom) - היא נשמרת. lockAt: 'default' = חזרה לברירת המחדל */
async function upsert(store, by, { matchId, questions, opensAt, lockAt: lockIn }, now) {
  const mid = okId(matchId), qs = validateQuestions(questions);
  if (opensAt != null && isNaN(Date.parse(opensAt))) bad('bad_request', 'מועד פתיחה לא תקין');
  const pm = (await store.get(`predMatches/${mid}`))?.data;
  if (!pm) bad('no_match', 'אין משחק כזה בניחוש הצהוב');
  const settings = await loadQuizSettings(store);
  if (!settings?.seasonId) bad('closed', 'אין עונה פעילה לחידון המכביסטים (settings/quiz)');
  await requireImages(store, qs);
  return store.tx(async (tx) => {
    const cur = (await tx.get(`quizzes/${mid}`))?.data, sec = (await tx.get(`quizSecrets/${mid}`))?.data;
    if (cur && ![QSTATUS.DRAFT, QSTATUS.APPROVED].includes(cur.status)) bad('frozen', 'החידון כבר נפתח - השאלות קפואות');
    const custom = lockIn != null && lockIn !== 'default' ? (parseLockAt(lockIn) || bad('bad_request', 'מועד נעילה לא תקין (YYYY-MM-DDTHH:MM בשעון ישראל)'))
      : lockIn == null && cur?.lockCustom && Date.parse(cur.lockAt) > Date.parse(now) && Date.parse(cur.lockAt) < Date.parse(pm.kickoff) ? cur.lockAt : null;
    if (custom && !(Date.parse(custom) > Date.parse(now) && Date.parse(custom) < Date.parse(pm.kickoff))) bad('bad_request', 'מועד הנעילה חייב להיות אחרי עכשיו ולפני שריקת הפתיחה');
    const lockAt = custom || quizLockAt(pm.kickoff);
    tx.set(`quizSecrets/${mid}`, { matchId: mid, questions: JSON.stringify(qs), ...(sec?.extras ? { extras: sec.extras } : {}), updatedAt: now }); // §948 השאלות הנוספות נשארות
    tx.set(`quizzes/${mid}`, { matchId: mid, seasonId: settings.seasonId, opponent: pm.opponent || null, kickoff: pm.kickoff, lockAt, lockCustom: !!custom, count: qs.length,
      status: QSTATUS.DRAFT, opensAt: opensAt ? iso(Date.parse(opensAt)) : null, createdAt: cur?.createdAt || now, updatedAt: now, voided: [], calcRun: 0 });
    const w = audit(mid, cur ? 'edit' : 'create', by, now, { types: qs.map((q) => q.type) }); tx.set(w.path, w.data);
    return { matchId: mid, status: QSTATUS.DRAFT, lockAt };
  });
}
async function approve(store, by, { matchId }, now) {
  const mid = okId(matchId);
  return store.tx(async (tx) => {
    const cur = (await tx.get(`quizzes/${mid}`))?.data;
    if (!cur || cur.status !== QSTATUS.DRAFT) bad('bad_state', 'אפשר לאשר רק טיוטה');
    if (Date.parse(now) > approveBy(cur.lockAt)) bad('too_late', 'פחות מ-24 שעות לנעילה - החידון ידולג במחזור הזה');
    // §976: בלי מקור לא מאשרים, ו"ראשון"/"יחיד"/"שיא" צריכים שני מקורות
    const sec = (await tx.get(`quizSecrets/${mid}`))?.data, qs = sec ? JSON.parse(sec.questions) : [];
    if (!qs.length) bad('bad_state', 'אין שאלות לחידון');
    const miss = qs.flatMap((q, i) => sourceProblems(q).map((p) => `שאלה ${i + 1}: ${p}`));
    if (miss.length) bad('no_source', `אי אפשר לאשר: ${miss.join(' · ')}`);
    tx.set(`quizzes/${mid}`, { status: QSTATUS.APPROVED, approvedAt: now, approvedBy: by, opensAt: cur.opensAt || now }, { merge: true });
    const w = audit(mid, 'approve', by, now); tx.set(w.path, w.data);
    return { matchId: mid, status: QSTATUS.APPROVED };
  });
}
/** החלטה 7. אחרי פרסום - חישוב מחדש של המחזור וכל הטבלאות (עבודה שה-cron משלים אם נפלה) */
async function voidQuestion(store, by, { matchId, qid, reason }, now) {
  const mid = okId(matchId);
  if (!reason || typeof reason !== 'string') bad('bad_request', 'חובה לכתוב סיבה');
  const res = await store.tx(async (tx) => {
    const cur = (await tx.get(`quizzes/${mid}`))?.data;
    if (!cur || ![QSTATUS.OPEN, QSTATUS.LOCKED, QSTATUS.PUBLISHED].includes(cur.status)) bad('bad_state', 'לפני הפתיחה פשוט מתקנים את השאלה');
    const qs = JSON.parse((await tx.get(`quizSecrets/${mid}`)).data.questions);
    if (!qs.some((q) => q.id === qid)) bad('bad_request', 'אין שאלה כזו');
    if ((cur.voided || []).includes(qid)) return { already: true, status: cur.status };
    tx.set(`quizzes/${mid}`, { voided: [...(cur.voided || []), qid], updatedAt: now }, { merge: true });
    if (cur.status === QSTATUS.PUBLISHED) tx.set(`quizJobs/recalc_${mid}`, { type: 'recalc', matchId: mid, state: 'todo', by, at: now });
    const w = audit(mid, 'void', by, now, { qid, reason }); tx.set(w.path, w.data);
    return { status: cur.status };
  });
  if (res.status === QSTATUS.PUBLISHED && !res.already) {
    const r = await runRecalcJob(store, mid, now).catch((e) => ({ error: String(e?.message || e) }));
    return { voided: qid, recalc: r };
  }
  return { voided: qid, ...res };
}
async function publishNow(store, by, { matchId }, now) {
  const mid = okId(matchId);
  const qz = (await store.get(`quizzes/${mid}`))?.data;
  if (qz?.status !== QSTATUS.LOCKED) bad('bad_state', 'אפשר לפרסם רק חידון נעול');
  return publishQuiz(store, mid, { now, mode: 'manual', by });
}
async function adminGet(store, by, { matchId }) {
  const mid = okId(matchId);
  const [q, s] = [await store.get(`quizzes/${mid}`), await store.get(`quizSecrets/${mid}`)];
  return { quiz: q?.data || null, questions: s ? JSON.parse(s.data.questions) : null, extras: s?.data.extras ? JSON.parse(s.data.extras) : [] };
}
/** §1063 שעת הסגירה של חידון שכבר פתוח (השאלות קפואות, השעה לא). אחרי עכשיו ולפני השריקה. מי שבאמצע שאלה - השעון שלו נחתך בשעה החדשה */
async function lock(store, by, { matchId, lockAt }, now) {
  const mid = okId(matchId), at = parseLockAt(lockAt) || bad('bad_request', 'מועד סגירה לא תקין');
  return store.tx(async (tx) => {
    const cur = (await tx.get(`quizzes/${mid}`))?.data, m = (await tx.get(`predMatches/${mid}`))?.data, t = Date.parse(now);
    if (!cur || cur.status !== QSTATUS.OPEN || t >= Date.parse(cur.lockAt)) bad('bad_state', 'אפשר לשנות את שעת הסגירה רק כשהחידון פתוח');
    if (!(Date.parse(at) > t && Date.parse(at) < Date.parse(m?.kickoff || cur.kickoff))) bad('bad_request', 'שעת הסגירה צריכה להיות אחרי עכשיו ולפני שריקת הפתיחה');
    tx.set(`quizzes/${mid}`, { lockAt: at, lockCustom: true, updatedAt: now }, { merge: true });
    const w = audit(mid, 'lock', by, now, { from: cur.lockAt, to: at }); tx.set(w.path, w.data);
    return { matchId: mid, lockAt: at };
  });
}
/** §948 שאלות נוספות לבחירה: עד 12, כל אחת נבדקת כמו שאלה בחידון. לא נכנסות לחידון ולא נראות לאוהדים */
async function extras(store, by, { matchId, extras: list }, now) {
  const mid = okId(matchId);
  if (!Array.isArray(list) || list.length > 12) bad('bad_request', 'עד 12 שאלות נוספות');
  const qs = list.map((q, i) => { checkQuestion(q, `שאלה נוספת ${i + 1}: `); return JSON.parse(JSON.stringify(q)); });
  await requireImages(store, qs);
  return store.tx(async (tx) => {
    const sec = (await tx.get(`quizSecrets/${mid}`))?.data;
    if (!sec) bad('no_quiz', 'קודם מכינים את החידון עצמו');
    tx.set(`quizSecrets/${mid}`, { ...sec, extras: JSON.stringify(qs), updatedAt: now });
    const w = audit(mid, 'extras', by, now, { n: qs.length }); tx.set(w.path, w.data);
    return { matchId: mid, extras: qs.length };
  });
}
/** יצירה / עריכה של תחרות. הטבלה שלה מחושבת מחדש מיד (גם כשהתאריכים זזו) */
async function contest(store, by, { contest: raw }, now) {
  const c = validateContest(raw), settings = await loadQuizSettings(store);
  if (!settings?.seasonId) bad('closed', 'אין עונה פעילה לחידון המכביסטים (settings/quiz)');
  const cur = (await store.get(`quizContests/${c.id}`))?.data;
  if (cur && cur.seasonId !== settings.seasonId) bad('bad_contest', 'התחרות שייכת לעונה אחרת');
  await store.commit([{ path: `quizContests/${c.id}`, data: { ...c, seasonId: settings.seasonId, createdAt: cur?.createdAt || now, updatedAt: now, by } }, audit(c.id, cur ? 'contest_edit' : 'contest_create', by, now, c)]);
  const r = await withLease(store, now, () => recomputeContests(store, settings.seasonId, now));
  return { contest: c, tables: r.busy ? 'busy' : r.tables };
}
const image = (store, by, { data }, now) => putQuizImage(store, by, data, now);
/** §943 לוח המשחקים הבאים (מ-365Scores, נשלח ממסך הניהול) ← settings/quiz.fixtures: הרשימה "אילו משחקים נכללים?" אצל האוהד. תצוגה בלבד, לא פותח כלום */
async function fixtures(store, by, { list }, now) {
  const txt = (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 40;
  if (!Array.isArray(list) || !list.length || list.length > 60 || !list.every((f) => f && /^\d{4}-\d{2}-\d{2}$/.test(f.date) && !isNaN(Date.parse(f.date)) && txt(f.opponent) && txt(f.comp))) bad('bad_request', 'לוח המשחקים לא תקין');
  const s = await loadQuizSettings(store);
  if (!s) bad('closed', 'חידון המכביסטים עוד לא הוקם');
  const row = (f) => ({ date: f.date, opponent: f.opponent.trim(), comp: f.comp.trim(), ...(f.soft === true ? { soft: true } : {}) }), next = list.map(row);
  if (JSON.stringify(next) === JSON.stringify((Array.isArray(s.fixtures) ? s.fixtures : []).map(row))) return { changed: false };
  await store.commit([{ path: 'settings/quiz', data: { fixtures: next }, merge: true }, audit('fixtures', 'sync', by, now, { n: next.length })]);
  return { changed: true, n: next.length };
}
export const ADMIN_ACTIONS = { get: adminGet, upsert, extras, approve, lock, void: voidQuestion, publish: publishNow, contest, image, fixtures };
export async function quizAdminAction(store, by, body, now) {
  const fn = Object.hasOwn(ADMIN_ACTIONS, body.action) ? ADMIN_ACTIONS[body.action] : bad('bad_request', 'פעולה לא מוכרת');
  return fn(store, by, body, now);
}

/* ═════════ פרסום וחישוב מחדש ═════════
   1. הכול נסכם מאפס מ-quizTotals של כל המחזורים שפורסמו - פסילה / חישוב חוזר לא מכפילים.
   2. quizzes/{matchId} (הסטטוס) נכתב אחרון, בתנאי שלא השתנה בינתיים. נפילה באמצע = מה שנכתב מוסתר בחוקים, וההרצה הבאה דורסת.
   3. חכירה מונעת שני חישובים במקביל. */
async function withLease(store, now, fn) {
  const path = 'quizJobs/lease_quiz', id = crypto.randomUUID();
  const got = await store.tx(async (t) => {
    const cur = await t.get(path);
    if (cur && Date.parse(cur.data.until) > Date.parse(now)) return false;
    t.set(path, { owner: id, until: iso(Date.parse(now) + LEASE_MS) });
    return true;
  });
  if (!got) return { busy: true };
  try { return await fn(); } finally {
    await store.tx(async (t) => { const c = await t.get(path); if (c && c.data.owner === id) t.del(path); }).catch(() => {});
  }
}
async function loadTotals(store, matchIds) {
  const out = Object.fromEntries(matchIds.map((id) => [id, {}]));
  for (let i = 0; i < matchIds.length; i += 25) for (const c of await store.queryAll('quizTotals', [['matchId', 'IN', matchIds.slice(i, i + 25)]])) Object.assign(out[c.data.matchId], JSON.parse(c.data.s));
  return out;
}

export async function publishQuiz(store, matchId, { now, mode, by = 'cron' }) {
  return withLease(store, now, async () => {
    const doc = await store.get(`quizzes/${matchId}`), qz = doc?.data;
    if (!qz || ![QSTATUS.LOCKED, QSTATUS.PUBLISHED].includes(qz.status)) return { skipped: qz?.status || 'missing' };
    const qs = await secretsFor(store, qz), voided = qz.voided || [];
    const attempts = (await store.queryAll('quizAttempts', [['matchId', 'EQUAL', matchId]])).map((d) => d.data);
    const published = (await store.query('quizzes', [['seasonId', 'EQUAL', qz.seasonId], ['status', 'EQUAL', QSTATUS.PUBLISHED]], { limit: 300 })).map((d) => d.data).filter((q) => q.matchId !== matchId);
    const totals = await loadTotals(store, published.map((q) => q.matchId));
    const everyone = new Set([...attempts.map((a) => a.uid), ...Object.values(totals).flatMap((t) => Object.keys(t))]);
    const [profDocs, blocked] = [await store.getMany([...everyone].map((u) => `quizProfiles/${u}`)), await loadBlocked(store)];
    const pic = picOf(profDocs), prof = {}; for (const d of profDocs.values()) if (!d.data.disqualified) prof[d.id] = safeName(d.data.nickname, blocked);
    const keep = (u) => Object.hasOwn(prof, u); // נמחק / נפסל = לא נספר בשום טבלה

    // המחזור הזה
    const per = {};
    for (const a of attempts) if (keep(a.uid)) per[a.uid] = scoreAttempt(qs, a, voided, timesOf(qz));
    const round = rankRows(Object.entries(per).map(([uid, r]) => ({ uid, total: r.points, perfects: r.perfect ? 1 : 0, time: r.time })));
    const mine = Object.fromEntries(Object.entries(per).map(([u, r]) => [u, [r.points, r.perfect ? 1 : 0, r.time, r.correct]]));
    const allTotals = { ...totals, [matchId]: mine };
    const allIds = [...published.map((q) => q.matchId), matchId];
    const season = rankRows(sumTotals(allTotals, allIds, keep));
    const latest = [...published, qz].reduce((a, b) => (Date.parse(b.lockAt) > Date.parse(a.lockAt) ? b : a)).matchId; // §928 גם בתיקון של מחזור ישן: מול המחזור הקודם לאחרון
    const before = new Map(rankRows(sumTotals(allTotals, allIds.filter((x) => x !== latest), keep)).map((r) => [r.uid, r.pos]));
    const roundBy = new Map(round.map((r) => [r.uid, r]));
    const avg = round.length ? Math.round((round.reduce((s, r) => s + r.total, 0) / round.length) * 10) / 10 : null;
    const run = (qz.calcRun || 0) + 1;

    const w = [];
    for (const [uid, r] of Object.entries(per)) {
      const x = roundBy.get(uid);
      w.push({ path: `quizResults/${matchId}_${uid}`, data: { uid, matchId, seasonId: qz.seasonId, points: r.points, correct: r.correct, perfect: r.perfect, time: r.time, rows: JSON.stringify(r.rows), roundPos: x.pos, roundShared: x.shared, roundN: round.length, calcRun: run } });
    }
    // משתתף שנפסל אחרי פרסום קודם - השורה שלו יורדת
    for (const d of await store.queryAll('quizResults', [['matchId', 'EQUAL', matchId]])) if (!per[d.data.uid]) w.push({ path: d.path, delete: true });
    const uids = Object.keys(mine).sort();
    for (let i = 0; i === 0 || i * CHUNK < uids.length; i++) w.push({ path: `quizTotals/${matchId}_${i}`, data: { matchId, seasonId: qz.seasonId, s: JSON.stringify(Object.fromEntries(uids.slice(i * CHUNK, (i + 1) * CHUNK).map((u) => [u, mine[u]]))) } });
    for (let i = Math.max(1, Math.ceil(uids.length / CHUNK)); i < (qz.totalsChunks || 0); i++) w.push({ path: `quizTotals/${matchId}_${i}`, delete: true });
    w.push({ path: `quizCrowd/${matchId}`, data: { matchId, pct: JSON.stringify(crowdOf(qs, per, voided)), avg, n: round.length, calcRun: run } });
    const top = (rows) => rows.slice(0, TOP_N).map((r) => ({ uid: r.uid, nickname: prof[r.uid], ...pic(r.uid), pos: r.pos, shared: r.shared, total: r.total, perfects: r.perfects, played: r.played }));
    // 4 סוגי טבלאות, כולן מאפס ובאותו סדר שוויון: מחזור, חודש קבוע, עונה, תחרויות
    w.push({ path: `quizRoundTables/${matchId}`, data: { matchId, seasonId: qz.seasonId, n: round.length, top: round.slice(0, TOP_N).map((r) => ({ uid: r.uid, nickname: prof[r.uid], ...pic(r.uid), pos: r.pos, shared: r.shared, total: r.total, time: r.time })), calcRun: run } });
    w.push({ path: `quizStandings/${qz.seasonId}`, data: { seasonId: qz.seasonId, matchId, n: season.length, top: top(season), calcRun: run } });
    const allQz = [...published, qz].sort((a, b) => Date.parse(a.lockAt) - Date.parse(b.lockAt)), month = monthOf(qz.lockAt);
    let monthRank = [];
    for (const m of [...new Set(allQz.map((q) => monthOf(q.lockAt)))]) {
      const inM = allQz.filter((q) => monthOf(q.lockAt) === m), rows = rankRows(sumTotals(allTotals, inM.map((q) => q.matchId), keep));
      if (m === month) monthRank = rows;
      // matchId = המחזור האחרון בחודש: החוקים מראים את הטבלה רק כשהוא פורסם
      w.push({ path: `quizStandings/${qz.seasonId}_${m}`, data: { seasonId: qz.seasonId, month: m, matchId: inM[inM.length - 1].matchId, matchIds: inM.map((q) => q.matchId), n: rows.length, top: top(rows), calcRun: run } });
    }
    const monthBy = new Map(monthRank.map((r) => [r.uid, r]));
    const cw = contestWrites(await loadContests(store, qz.seasonId), [...published, { ...qz, status: QSTATUS.PUBLISHED }], allTotals, keep, prof, now, pic);
    w.push(...cw.writes);
    for (const r of season) {
      const res = per[r.uid], b = before.get(r.uid), mr = monthBy.get(r.uid);
      w.push({ path: `quizMe/${qz.seasonId}_${r.uid}`, data: { uid: r.uid, seasonId: qz.seasonId, matchId, pos: r.pos, shared: r.shared, total: r.total, perfects: r.perfects, played: r.played,
        change: b != null ? b - r.pos : null, month, monthPos: mr?.pos ?? null, monthShared: mr?.shared ?? false, monthTotal: mr?.total ?? 0, contests: cw.mine[r.uid] || [], last: res ? { matchId, points: res.points, correct: res.correct } : null, calcRun: run } });
    }
    await store.commitAll(w);
    // הסוף: התשובות + הסטטוס, באותה כתיבה. או ששניהם קרו או שאף אחד
    const reveal = qs.map((q) => ({ ...q, voided: voided.includes(q.id) }));
    await store.commit([
      { path: `quizReveal/${matchId}`, data: { matchId, questions: JSON.stringify(reveal), calcRun: run } },
      { path: `quizzes/${matchId}`, data: { ...qz, status: QSTATUS.PUBLISHED, publishedAt: qz.publishedAt || now, publishMode: qz.publishMode || mode, calcRun: run, calcAt: now, totalsChunks: Math.max(1, Math.ceil(uids.length / CHUNK)), players: round.length }, ifUpdateTime: doc.updateTime },
      audit(matchId, run === 1 ? 'publish' : 'recalc', by, now, { mode, players: round.length, voided }),
    ]);
    return { published: true, run, players: round.length, mode };
  });
}
/* ───── תחרויות: כל אחת טבלה משלה, נסכמת מאפס מ-quizTotals, באותו סדר שוויון. אפשר כמה במקביל ובחפיפה ───── */
async function loadContests(store, seasonId) { return (await store.queryAll('quizContests', [['seasonId', 'EQUAL', seasonId]])).map((d) => d.data); }
const picOf = (docs) => (u) => { const p = docs.get(`quizProfiles/${u}`)?.data.photo; return p ? { photo: p } : {}; }; // §923 התמונה ליד השם בטבלאות
function contestWrites(contests, published, totals, keep, prof, now, pic) {
  const writes = [], mine = {}, tables = {};
  for (const c of contests) {
    const qs = published.filter((q) => inContest(c, q.lockAt)).sort((a, b) => Date.parse(a.lockAt) - Date.parse(b.lockAt));
    const rows = rankRows(sumTotals(totals, qs.map((q) => q.matchId), keep));
    for (const r of rows) (mine[r.uid] ||= []).push({ id: c.id, pos: r.pos, shared: r.shared, total: r.total });
    tables[c.id] = { quizzes: qs.length, players: rows.length };
    // matchId = המחזור האחרון שנספר בה (החוקים מראים את הטבלה רק כשהוא פורסם). בלי מחזורים - null, ולכן מוסתרת
    writes.push({ path: `quizContestTables/${c.id}`, data: { contestId: c.id, seasonId: c.seasonId, name: c.name, from: c.from, to: c.to, prize: c.prize ?? null,
      matchId: qs.length ? qs[qs.length - 1].matchId : null, matchIds: qs.map((q) => q.matchId), n: rows.length,
      top: rows.slice(0, TOP_N).map((r) => ({ uid: r.uid, nickname: prof[r.uid], ...pic(r.uid), pos: r.pos, shared: r.shared, total: r.total, perfects: r.perfects, played: r.played })), calcAt: now } });
  }
  return { writes, mine, tables };
}
async function loadSeasonState(store, seasonId) {
  const published = (await store.query('quizzes', [['seasonId', 'EQUAL', seasonId], ['status', 'EQUAL', QSTATUS.PUBLISHED]], { limit: 300 })).map((d) => d.data);
  const totals = await loadTotals(store, published.map((q) => q.matchId));
  const everyone = new Set(Object.values(totals).flatMap((t) => Object.keys(t)));
  const [profDocs, blocked] = [await store.getMany([...everyone].map((u) => `quizProfiles/${u}`)), await loadBlocked(store)];
  const pic = picOf(profDocs), prof = {}; for (const d of profDocs.values()) if (!d.data.disqualified) prof[d.id] = safeName(d.data.nickname, blocked);
  return { published, totals, prof, pic, keep: (u) => Object.hasOwn(prof, u) };
}
/** אחרי יצירה / עריכה של תחרות: הטבלאות של כל התחרויות + השורה של כל אוהד ב-quizMe */
async function recomputeContests(store, seasonId, now) {
  const { published, totals, prof, pic, keep } = await loadSeasonState(store, seasonId);
  const cw = contestWrites(await loadContests(store, seasonId), published, totals, keep, prof, now, pic);
  const me = await store.queryAll('quizMe', [['seasonId', 'EQUAL', seasonId]]);
  await store.commitAll([...cw.writes, ...me.map((d) => ({ path: d.path, data: { contests: cw.mine[d.data.uid] || [] }, merge: true }))]);
  return { tables: cw.tables };
}
async function runRecalcJob(store, matchId, now) {
  const r = await publishQuiz(store, matchId, { now, mode: 'recalc', by: 'recalc' });
  if (r.busy) return r;
  await store.commit([{ path: `quizJobs/recalc_${matchId}`, data: { state: 'done', doneAt: now }, merge: true }]);
  return r;
}

/* ═════════ cron: כל 5 דקות, לפי מצב ולא לפי אירוע ═════════
   predPublished(match) = האם הניחושים של המשחק פורסמו (הפרסום המשותף, החלטה 3) */
export async function runQuiz(store, deps = {}, now = new Date().toISOString()) {
  const settings = await loadQuizSettings(store);
  if (!settings || settings.enabled !== true || !settings.seasonId) return { off: true };
  const t = Date.parse(now), log = { did: [], errors: [] };
  const guard = async (step, id, fn) => {
    try { const r = await fn(); if (r && !r.skipped && !r.busy) log.did.push({ step, id, ...(typeof r === 'object' ? r : {}) }); return r; } catch (e) {
      const error = String(e?.message || e).slice(0, 300), path = `quizJobs/fail_${step}_${id}`;
      log.errors.push({ step, id, error });
      try {
        const n = ((await store.get(path))?.data.count || 0) + 1;
        await store.commit([{ path, data: { type: 'fail', step, id, count: n, error, at: now } }]);
        if (n === FAIL_ALERT_AT) await deps.alertAdmins?.({ title: 'חידון המכביסטים: פעולה אוטומטית נכשלת', line: `${step} · ${id}`, rows: [['פעולה', step], ['מזהה', id], ['שגיאה', error]] });
      } catch (e2) { log.errors.push({ step: 'fail_log', error: String(e2?.message || e2) }); }
      return null;
    }
  };
  const load = async () => (await store.query('quizzes', [['seasonId', 'EQUAL', settings.seasonId], ['status', 'IN', [QSTATUS.DRAFT, QSTATUS.APPROVED, QSTATUS.OPEN, QSTATUS.LOCKED]]], { limit: 100 })).map((d) => d.data);
  let quizzes = await load();
  const pms = await store.getMany(quizzes.map((q) => `predMatches/${q.matchId}`));
  const pm = (q) => pms.get(`predMatches/${q.matchId}`)?.data || null;

  for (const j of await store.query('quizJobs', [['state', 'EQUAL', 'todo'], ['type', 'EQUAL', 'recalc']], { limit: 10 })) await guard('recalc', j.data.matchId, () => runRecalcJob(store, j.data.matchId, now));

  // 1. מעקב אחרי המשחק: דחייה / ביטול לפני הפתיחה (החלטה 4), דילוג על חידון שלא אושר (החלטה 5)
  for (const q of quizzes.filter((x) => [QSTATUS.DRAFT, QSTATUS.APPROVED].includes(x.status))) await guard('sync', q.matchId, () => store.tx(async (tx) => {
    const cur = (await tx.get(`quizzes/${q.matchId}`))?.data, m = pm(q);
    if (!cur || ![QSTATUS.DRAFT, QSTATUS.APPROVED].includes(cur.status)) return { skipped: true };
    if (m && ['cancelled', 'void'].includes(m.status)) { tx.set(`quizzes/${q.matchId}`, { status: QSTATUS.CANCELLED, updatedAt: now }, { merge: true }); return { cancelled: true }; }
    let lockAt = cur.lockAt;
    // §879: נעילה ידנית נשארת אם היא עדיין לפני השריקה החדשה; אחרת חוזרים ל-00:00 ביום המשחק החדש
    if (m && m.kickoff !== cur.kickoff) { const keep = cur.lockCustom && Date.parse(cur.lockAt) < Date.parse(m.kickoff); lockAt = keep ? cur.lockAt : quizLockAt(m.kickoff); if (!keep && cur.lockCustom) tx.set(`quizzes/${q.matchId}`, { lockCustom: false }, { merge: true }); tx.set(`quizzes/${q.matchId}`, { kickoff: m.kickoff, lockAt, movedFrom: cur.kickoff, updatedAt: now }, { merge: true }); }
    if (cur.status === QSTATUS.DRAFT && t >= approveBy(lockAt)) { tx.set(`quizzes/${q.matchId}`, { status: QSTATUS.SKIPPED, skippedAt: now }, { merge: true }); return { skippedCycle: true }; }
    return lockAt !== cur.lockAt ? { moved: lockAt } : { skipped: true };
  }));
  quizzes = await load();

  // 2. דחייה אחרי הפתיחה: החידון נשאר בחלון המקורי ונספר. רק מסמנים לאוהד
  for (const q of quizzes.filter((x) => [QSTATUS.OPEN, QSTATUS.LOCKED].includes(x.status))) {
    const m = pm(q);
    if (m && m.kickoff !== q.kickoff && q.movedTo !== m.kickoff) await guard('moved', q.matchId, async () => { await store.commit([{ path: `quizzes/${q.matchId}`, data: { movedTo: m.kickoff }, merge: true }]); return { movedTo: m.kickoff }; });
  }
  // 3. נעילה
  for (const q of quizzes.filter((x) => x.status === QSTATUS.OPEN && t >= Date.parse(x.lockAt))) await guard('lock', q.matchId, () => store.tx(async (tx) => {
    const cur = (await tx.get(`quizzes/${q.matchId}`))?.data;
    if (cur?.status !== QSTATUS.OPEN) return { skipped: true };
    tx.set(`quizzes/${q.matchId}`, { status: QSTATUS.LOCKED, lockedAt: now }, { merge: true });
    return { locked: true };
  }));
  quizzes = await load();
  // 4. פתיחה: מאושר, הגיע מועד הפתיחה, ואין חידון פתוח שננעל לפניו (שני משחקים צמודים - החלטה 4)
  // §932 (רמי): הניחוש והחידון תמיד עולים יחד. כל עוד הניחוש של אותו משחק לא נפתח - החידון המאושר מחכה לו. §1061: בדרך כלל כבר נפתח יחד עם הניחוש (open.mjs), וכאן הגיבוי: אושר אחרי הניחוש, או שהפתיחה המשותפת נכשלה
  const predOn = (await store.get('settings/predictions'))?.data?.enabled === true, waits = (q) => predOn && pm(q)?.status === 'draft';
  for (const q of quizzes.filter((x) => x.status === QSTATUS.APPROVED && !waits(x) && t >= Date.parse(x.opensAt || x.approvedAt) && t < Date.parse(x.lockAt)).sort((a, b) => Date.parse(a.lockAt) - Date.parse(b.lockAt))) {
    if (quizzes.some((o) => o.status === QSTATUS.OPEN && o.matchId !== q.matchId)) break;
    const r = await guard('open', q.matchId, () => store.tx(async (tx) => {
      const cur = (await tx.get(`quizzes/${q.matchId}`))?.data;
      if (cur?.status !== QSTATUS.APPROVED) return { skipped: true };
      tx.set(`quizzes/${q.matchId}`, await openFields(store, tx, q.matchId, now), { merge: true });
      return { opened: true };
    }));
    if (r?.opened) { quizzes = await load(); break; }
  }
  // 5. פרסום: יחד עם הניחושים, או לבד ב-10:00 למחרת (גם בדחייה ובביטול)
  for (const q of quizzes.filter((x) => x.status === QSTATUS.LOCKED)) {
    const m = pm(q), joint = m?.status === 'published', alone = t >= Date.parse(fallbackAt(q.lockAt));
    if (joint || alone) await guard('publish', q.matchId, () => publishQuiz(store, q.matchId, { now, mode: joint ? 'joint' : 'alone' }));
  }
  // 6. §912 (רמי: "אני לא רוצה שזה יקרה"): Yellow League = הרשמה אחת לשני האתגרים. מי שנרשם לניחוש ולא נכנס לחידון
  //    (ההצטרפות לחידון נכשלה ברשת / בשרת - 3 אוהדים בערב הפוש של 17.12) נרשם כאן לבד, דרך אותה join ואותן בדיקות
  await guard('league', 'sync', () => syncLeague(store, now));
  return log;
}
const SYNC_WINDOW = 6 * 3600000, SYNC_GRACE = 3 * 60000; // 3 דקות לנסיונות של הטלפון עצמו, חלון של 6 שעות (cron שהתפספס)
async function syncLeague(store, now) {
  const t = Date.parse(now);
  const fresh = (await store.since('gameProfiles', 'joinedAt', new Date(t - SYNC_WINDOW)))
    .filter((d) => !d.data.disqualified && t - Date.parse(d.data.joinedAt) >= SYNC_GRACE);
  if (!fresh.length) return { skipped: true };
  const have = await store.getMany(fresh.map((d) => `quizProfiles/${d.id}`));
  const added = [], failed = [];
  for (const d of fresh.filter((x) => !have.has(`quizProfiles/${x.id}`))) {
    try { const r = await join(store, d.id, { nickname: d.data.nickname, terms: QUIZ_TERMS, parentOk: d.data.parentOk === true }, now); if (!r.already) added.push(d.id); }
    catch (e) { failed.push(`${d.id}:${e.code || e.message}`); }
  }
  return added.length || failed.length ? { added: added.length, failed } : { skipped: true };
}

/* ───── מחיקת חשבון ───── */
export async function purgeQuizPlayer(store, uid) {
  let n = 0;
  for (const c of ['quizAttempts', 'quizResults', 'quizMe']) {
    const rows = await store.queryAll(c, [['uid', 'EQUAL', uid]]);
    await store.commitAll(rows.map((r) => ({ path: r.path, delete: true }))); n += rows.length;
  }
  await store.commit([{ path: `quizProfiles/${uid}`, delete: true }, { path: 'ylInside/list', delete: true }]);
  return { deleted: n + 1 };
}
