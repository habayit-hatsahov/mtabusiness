// §879 ליגת הידע - לפני ההשקה לכולם (רמי 16.12): (1) חזרה לאפליקציה אחרי שזמן השאלה / החידון עבר, (2) נעילה ידנית לחידון אחד.
// הרצה: sh tests/quiz/run.sh  (באותו אמולטור - מנקה בהתחלה)
import { createRequire } from 'node:module';
import { readFileSync, existsSync, mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore } from '../../predictions/src/server/store.mjs';
import { handleQuiz, runQuiz } from '../../predictions/src/quiz/index.mjs';
import { _clearCache } from '../../predictions/src/quiz/server.mjs';
import * as E from '../../predictions/src/quiz/engine.mjs';
import { loadQuizFolder } from '../../predictions/tools/quiz-load.mjs';
import { quizInsights, ylPeople, ylMatches } from '../../predictions/src/server/quiz-insights.mjs';
import { leagueQuiz, leagueNick, syncName } from '../../predictions/src/server/leagues.mjs';
import { leagueTable } from '../../predictions/src/server/season.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '..', '..');
const pkg = existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG;
const require = createRequire(pkg);
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const F = require('firebase/firestore');
F.setLogLevel('silent');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400)); } };
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b });
const section = (s) => console.log('\n── ' + s);

section('א. parseLockAt - שעון ישראל');
eq('16:00 בחורף = 14:00Z', E.parseLockAt('2026-12-21T16:00'), '2026-12-21T14:00:00.000Z');
eq('16:00 בקיץ = 13:00Z', E.parseLockAt('2027-04-10T16:00'), '2027-04-10T13:00:00.000Z');
eq('ISO עם Z נשאר', E.parseLockAt('2026-12-21T14:00:00Z'), '2026-12-21T14:00:00.000Z');
eq('ISO עם היסט', E.parseLockAt('2026-12-21T16:00+02:00'), '2026-12-21T14:00:00.000Z');
eq('שעה לא קיימת', E.parseLockAt('2026-12-21T24:00'), null);
eq('תאריך לא קיים', E.parseLockAt('2026-02-30T10:00'), null);
eq('בלי שעה', E.parseLockAt('2026-12-21'), null);
eq('לא מחרוזת', E.parseLockAt(1766325600000), null);
eq('ברירת המחדל לא השתנתה: 00:00 ביום המשחק', E.quizLockAt('2026-12-21T19:00:00Z'), '2026-12-20T22:00:00.000Z');
eq('יום התחרות / החודש לפי הנעילה (16:00 = יום המשחק)', [E.dayOf('2026-12-21T14:00:00.000Z'), E.monthOf('2026-12-21T14:00:00.000Z')], ['2026-12-21', '2026-12']);

/* ═════════ מול האמולטור ═════════ */
const RULES = readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: RULES } });
await env.clearFirestore(); _clearCache();
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
const D = { store, alertAdmins: async () => {}, uidFromIdToken: async (t) => { if (!t) throw new Error('x'); return t; }, verifyAdmin: async (t) => { if (t !== 'ADMIN') throw new Error('x'); return t; }, limited: () => false, imgKey: 'k' };
const T = (s) => new Date(s).toISOString();
const user = (uid, b, now) => handleQuiz('/quiz/league', { idToken: uid, ...b }, D, T(now));
const admin = (b, now) => handleQuiz('/quiz/admin', { idToken: 'ADMIN', ...b }, D, T(now));
const cron = (now) => runQuiz(store, D, T(now));
const doc = async (p) => (await store.get(p))?.data || null;
const FANS = ['U1', 'U2', 'U3', 'U4', 'U5'];
await store.commitAll([
  { path: 'settings/quiz', data: { enabled: true, testersOnly: true, seasonId: 's1' } },
  { path: 'members/ADMIN', data: { status: 'approved', isAdmin: true } },
  ...FANS.flatMap((u) => [{ path: `members/${u}`, data: { status: 'approved', birthDate: '1990-01-01' } }, { path: `predTesters/${u}`, data: { by: 'test' } }]),
  // H = חיפה, שני 21.12 ב-21:00 ישראל (19:00Z). X = משחק שיידחה. Y = משחק שיוקדם
  ...[['H', 'מכבי חיפה', '2026-12-21T19:00:00Z'], ['X', 'באר שבע', '2026-12-27T18:30:00Z'], ['Y', 'בית"ר', '2027-01-03T18:00:00Z']]
    .map(([id, opponent, k]) => ({ path: `predMatches/${id}`, data: { id, seasonId: 'test1', opponent, kickoff: T(k), lockAt: T(k), status: 'open' } })),
]);
const Q5 = [
  { id: 'q1', source: 'https://example.org/s', type: 'mc', text: 'מי?', options: ['א', 'ב', 'ג', 'ד'], answer: 2 },
  { id: 'q2', source: 'https://example.org/s', type: 'mc', text: 'מה?', options: ['א', 'ב', 'ג'], answer: 1 },
  { id: 'q3', source: 'https://example.org/s', type: 'year', text: 'שנה?', answer: 1906, range: [1900, 2030] },
  { id: 'q4', source: 'https://example.org/s', type: 'score', text: 'תוצאה?', answer: [6, 0] },
  { id: 'q5', source: 'https://example.org/s', type: 'order', text: 'סדרו', items: [{ id: 'x', t: '2013' }, { id: 'y', t: '2015' }, { id: 'z', t: '2016' }] },
];
const RIGHT = { mc: (q) => q.answer, year: (q) => q.answer, score: (q) => [...q.answer], order: (q) => q.items.map((x) => x.id) };
const qOf = (id) => Q5.find((q) => q.id === id);

section('ב. upsert עם נעילה ידנית');
const err = async (b, now) => (await admin({ action: 'upsert', matchId: 'H', questions: Q5, ...b }, now)).body;
ok('נעילה לא תקינה נדחית', (await err({ lockAt: '21.12 16:00' }, '2026-12-16T20:00Z')).error === 'bad_request');
ok('נעילה אחרי השריקה נדחית', /לפני שריקת הפתיחה/.test((await err({ lockAt: '2026-12-21T21:30' }, '2026-12-16T20:00Z')).msg));
ok('נעילה שכבר עברה נדחית', /אחרי עכשיו/.test((await err({ lockAt: '2026-12-15T16:00' }, '2026-12-16T20:00Z')).msg));
let r = await admin({ action: 'upsert', matchId: 'H', questions: Q5, lockAt: '2026-12-21T16:00' }, '2026-12-16T20:00Z');
ok('נעילה 16:00 ביום המשחק נשמרת', r.status === 200 && r.body.lockAt === '2026-12-21T14:00:00.000Z', r.body);
let qz = await doc('quizzes/H');
ok('quizzes/H: lockAt ידני + lockCustom', qz.lockAt === '2026-12-21T14:00:00.000Z' && qz.lockCustom === true, qz);
r = await admin({ action: 'upsert', matchId: 'H', questions: Q5 }, '2026-12-16T20:05Z');
ok('עדכון שאלות בלי lockAt - הנעילה הידנית נשמרת', r.body.lockAt === '2026-12-21T14:00:00.000Z', r.body);
r = await admin({ action: 'upsert', matchId: 'H', questions: Q5, lockAt: 'default' }, '2026-12-16T20:06Z');
ok('lockAt: default - חזרה ל-00:00 ביום המשחק', r.body.lockAt === '2026-12-20T22:00:00.000Z' && (await doc('quizzes/H')).lockCustom === false, r.body);
// סקריפט הטעינה עם --lock
const dir = mkdtempSync(join(tmpdir(), 'yzq-')); mkdirSync(join(dir, 'assets'));
writeFileSync(join(dir, 'engine-import.json'), JSON.stringify({ opponent: 'מכבי חיפה', questions: Q5 }));
const ld = await loadQuizFolder(store, dir, 'H', { by: 'ADMIN', now: T('2026-12-16T20:07Z'), lockAt: '2026-12-21T16:00' });
ok('quiz-load --lock 2026-12-21T16:00', ld.quiz.lockAt === '2026-12-21T14:00:00.000Z', ld.quiz);

section('ג. אישור (lockAt פחות 24 שעות) ופתיחה');
ok('אישור יותר מ-24 שעות לפני 16:00 - עובר', (await admin({ action: 'approve', matchId: 'H' }, '2026-12-20T13:00Z')).status === 200);
await cron('2026-12-20T13:05Z');
ok('נפתח', (await doc('quizzes/H')).status === 'open');
// ביקורת: חידון אחר עם 16:00 - אישור 23 שעות לפני כבר מאוחר מדי
await admin({ action: 'upsert', matchId: 'X', questions: Q5, lockAt: '2026-12-27T16:00' }, '2026-12-16T20:00Z');
ok('אישור פחות מ-24 שעות לפני הנעילה הידנית - נדחה', (await admin({ action: 'approve', matchId: 'X' }, '2026-12-26T15:00Z')).body.error === 'too_late');
for (const u of FANS) await user(u, { action: 'join', nickname: 'אוהד ' + u, terms: 'quiz-v1' }, '2026-12-20T14:00Z');

section('ג2. §1063 שינוי שעת הסגירה של חידון פתוח');
{ const L = (lockAt, now, id = 'H', tok = 'ADMIN') => handleQuiz('/quiz/admin', { idToken: tok, action: 'lock', matchId: id, lockAt }, D, T(now)), before = await doc('quizSecrets/H'), N = '2026-12-20T14:10Z';
  ok('אוהד לא יכול לשנות', (await L('2026-12-21T18:00', N, 'H', 'U1')).status !== 200 && (await doc('quizzes/H')).lockAt === '2026-12-21T14:00:00.000Z');
  ok('אחרי השריקה / בשריקה / בעבר / לא תקין - נדחה', (await Promise.all(['2026-12-21T21:30', '2026-12-21T21:00', '2026-12-20T10:00', 'x', undefined].map((v) => L(v, N)))).every((x) => x.body.error === 'bad_request'));
  ok('טיוטה - נדחה', (await L('2026-12-27T18:00', N, 'X')).body.error === 'bad_state');
  let z = await L('2026-12-21T18:00', N); ok('18:00 נשמר, החידון נשאר פתוח', z.body.lockAt === '2026-12-21T16:00:00.000Z' && (await doc('quizzes/H')).status === 'open' && (await doc('quizzes/H')).lockCustom === true, z.body);
  ok('האוהד רואה את השעה החדשה', JSON.stringify((await user('U1', { action: 'state' }, N)).body).includes('2026-12-21T16:00:00.000Z'));
  ok('השאלות לא השתנו', JSON.stringify(await doc('quizSecrets/H')) === JSON.stringify(before));
  z = await L('2026-12-21T14:00:00.000Z', N); ok('חזרה ל-16:00 (ISO, כמו שהמסך שולח)', (await doc('quizzes/H')).lockAt === '2026-12-21T14:00:00.000Z', z.body);
  ok('אחרי הסגירה - נדחה', (await L('2026-12-21T18:00', '2026-12-21T14:00:01Z')).body.error === 'bad_state'); }

section('ד. ביום המשחק: פתוח אחרי 00:00 ועד 16:00 (ולא נסגר בחצות)');
r = await user('U1', { action: 'state' }, '2026-12-21T08:00Z');
ok('10:00 ביום המשחק: עדיין פתוח לאוהד', r.status === 200 && JSON.stringify(r.body).includes('2026-12-21T14:00:00.000Z'), r.body);
await cron('2026-12-20T22:30Z');
ok('ה-cron לא נועל בחצות', (await doc('quizzes/H')).status === 'open');
r = await user('U5', { action: 'start', matchId: 'H' }, '2026-12-21T13:59:00Z');
ok('התחלה ב-15:59: מותר, השעון של השאלה נחתך בנעילה', r.status === 200 && Date.parse(r.body.q.deadline) <= Date.parse('2026-12-21T14:00:00Z'), r.body.q);
ok('16:00: אי אפשר להתחיל', (await user('U4', { action: 'start', matchId: 'H' }, '2026-12-21T14:00:01Z')).body.error === 'closed');
await cron('2026-12-21T13:58Z');
ok('ה-cron לא נועל לפני 16:00', (await doc('quizzes/H')).status === 'open');

section('ה. יציאה באמצע שאלה 2 וחזרה (רמי 16.12: השאלה הבאה מחכה ללחיצה, אין תקרה לחידון)');
// U1: חוזר לפני ה-deadline - אותה שאלה. U2: אחרי ה-deadline - הודעה + כפתור, ושאלה 3 עם שעון מלא מהלחיצה. U3: אחרי 10 דקות - ממשיכים. U4: מול המסך
async function toQ2(uid, t0) {
  let r = await user(uid, { action: 'start', matchId: 'H' }, t0), t = Date.parse(t0);
  const q1 = qOf(r.body.q.id);
  await user(uid, { action: 'select', matchId: 'H', qid: q1.id, value: RIGHT[q1.type](q1), seq: 1 }, t + 2000);
  r = await user(uid, { action: 'next', matchId: 'H', qid: q1.id, value: RIGHT[q1.type](q1), seq: 2 }, t + 2500);
  const q2 = qOf(r.body.q.id);
  await user(uid, { action: 'select', matchId: 'H', qid: q2.id, value: RIGHT[q2.type](q2), seq: 3 }, t + 4000); // בחר ולא אישר - ויצא
  return { q2, r, t };
}
let { q2, r: v, t } = await toQ2('U1', '2026-12-21T09:00:00Z');
r = await user('U1', { action: 'resume', matchId: 'H' }, t + 6000);
ok('לפני ה-deadline: אותה שאלה, הבחירה שמורה', r.body.q.n === 2 && r.body.q.id === q2.id && JSON.stringify(r.body.q.last) === JSON.stringify(RIGHT[q2.type](q2)), r.body.q);

({ q2, r: v, t } = await toQ2('U2', '2026-12-21T09:10:00Z'));
const back = Date.parse(v.body.q.deadline) + 30000;
r = await user('U2', { action: 'resume', matchId: 'H' }, back);
ok('אחרי ה-deadline: מחכה ללחיצה (wait), הזמן לשאלה 2 נגמר', r.body.done === false && r.body.wait?.missed === 2 && r.body.wait.n === 3 && r.body.wait.of === 5, r.body);
ok('בטיחות: בזמן ההמתנה שום דבר מהשאלה הבאה לא יוצא', !r.body.q && !/"(text|options|items|clues|image)"/.test(JSON.stringify(r.body)), r.body);
let att = await doc('quizAttempts/H_U2');
ok('בטיחות: השאלה הבאה לא נחשפה בשרת (אין shownAt) והשעון שלה לא רץ', Object.keys(att.q).length === 2 && att.missed === 2, att);
ok('שאלה 2 ננעלה עם הבחירה שנקלטה בזמן', att.q[q2.id].final === true && JSON.stringify(att.q[q2.id].last) === JSON.stringify(RIGHT[q2.type](q2)), att.q[q2.id]);
ok('resume נוסף בזמן ההמתנה - עדיין מחכה', (await user('U2', { action: 'resume', matchId: 'H' }, back + 60000)).body.wait?.n === 3);
ok('"התחל" בזמן ההמתנה - עדיין מחכה (לא חושף)', (await user('U2', { action: 'start', matchId: 'H' }, back + 61000)).body.wait?.n === 3);
ok('בחירה לשאלה שעוד לא נחשפה נדחית', (await user('U2', { action: 'select', matchId: 'H', qid: att.order[2], value: 1, seq: 9 }, back + 62000)).body.why === 'not_current');
const st2 = await user('U2', { action: 'state' }, back + 63000);
ok('state: החידון באמצע ומחכה (waiting), לא נגמר', st2.body.attempt?.done === false && st2.body.attempt.waiting === true, st2.body.attempt);
const tap = back + 90000;
const [g1, g2] = await Promise.all([user('U2', { action: 'go', matchId: 'H' }, tap), user('U2', { action: 'go', matchId: 'H' }, tap + 100)]);
const q3 = g1.body.q;
const tShown = Date.parse(q3?.shownAt); // שתי לחיצות במקביל: מי שנכנסה ראשונה קובעת את רגע החשיפה
ok('לחיצה: שאלה 3, השעון מתחיל מהלחיצה (שעון מלא)', q3?.n === 3 && (tShown === tap || tShown === tap + 100) && q3.deadline === T(tShown + (E.TIMES[qOf(q3.id).type] + 1) * 1000), g1.body);
ok('לחיצה כפולה לא מדלגת', g2.body.q?.id === q3.id && (await doc('quizAttempts/H_U2')).idx === 2);
eq('2 תשובות נספרות', g1.body.answered, 2);
ok('אחרי הלחיצה אין יותר missed', (await doc('quizAttempts/H_U2')).missed === null);

({ q2, r: v, t } = await toQ2('U3', '2026-12-21T09:20:00Z'));
r = await user('U3', { action: 'resume', matchId: 'H' }, t + 600000);
ok('אחרי 10 דקות: החידון לא נגמר, מחכה לשאלה 3', r.body.done === false && r.body.wait?.n === 3, r.body);
r = await user('U3', { action: 'go', matchId: 'H' }, t + 605000);
ok('ממשיכים: שאלה 3 עם שעון מלא', r.body.q?.n === 3 && r.body.q.shownAt === T(t + 605000), r.body);
for (let i = 3; i <= 5; i++) { const a = await doc('quizAttempts/H_U3'); r = await user('U3', { action: 'next', matchId: 'H', qid: a.order[a.idx] }, t + 606000 + i * 1000); }
ok('מסיימים את כל 5 השאלות (בלי תקרה של 120 שניות)', r.body.done === true, r.body);

// U4 מול המסך: "הזמן נגמר" של הלקוח מגיע בזמן - השאלה הבאה מיד, בלי המתנה
({ q2, r: v, t } = await toQ2('U4', '2026-12-21T09:30:00Z'));
r = await user('U4', { action: 'next', matchId: 'H', qid: q2.id }, Date.parse(v.body.q.deadline) + 500);
ok('מול המסך: כשהזמן נגמר עוברים לבד לשאלה 3', r.body.q?.n === 3 && !r.body.wait, r.body);
// U4 יצא בשאלה האחרונה: חוזר - החידון הושלם, עם מספר השאלה שהזמן שלה נגמר
for (let i = 3; i <= 4; i++) { const a = await doc('quizAttempts/H_U4'); r = await user('U4', { action: 'next', matchId: 'H', qid: a.order[a.idx] }, Date.parse(r.body.q.shownAt) + 1000); }
r = await user('U4', { action: 'resume', matchId: 'H' }, Date.parse(r.body.q.deadline) + 60000);
ok('יצא בשאלה 5 וחזר: הושלם, missed = 5', r.body.done === true && r.body.missed === 5, r.body);

section('ו. אחרי 16:00: ה-cron נועל ומפרסם לפי הנעילה הידנית');
await cron('2026-12-21T14:01Z');
ok('נעול ב-16:01', (await doc('quizzes/H')).status === 'locked');
await store.commit([{ path: 'predMatches/H', data: { status: 'published' }, merge: true }]);
await cron('2026-12-21T22:00Z');
ok('פורסם עם הניחושים', (await doc('quizzes/H')).status === 'published', await doc('quizzes/H'));
const res = await doc('quizResults/H_U2');
ok('U2: שאלות 1 ו-2 נכונות (נספרה הבחירה מלפני היציאה)', res && JSON.parse(res.rows).filter((x) => x.ok).length >= 2, res && JSON.parse(res.rows));
ok('התחרות / החודש לפי יום הנעילה (21.12)', E.monthOf((await doc('quizzes/H')).lockAt) === '2026-12');

section('ו2. מסך הניהול (§899): הצטרפות, מי שיחק, תחרות עם שמות אמיתיים');
await store.commit([{ path: 'members/U2', data: { firstName: 'נועה', lastName: 'כהן' }, merge: true }]);
ok('תחרות עם פרס נוצרת', (await admin({ action: 'contest', contest: { id: 'M1', name: 'החודש הראשון', from: '2026-12-17', to: '2027-01-16', prize: '100 ₪' } }, '2026-12-21T22:05Z')).status === 200);
const QI = await quizInsights(store, 'ADMIN', {}, T('2026-12-21T22:10Z'));
const profN = (await store.queryAll('quizProfiles')).filter((d) => !d.data.disqualified).length;
ok('כל המצטרפים ברשימה', QI.players.length === profN && profN > 0, { n: QI.players.length, profN });
const qH = QI.quizzes.find((x) => x.id === 'H');
ok('חידון חיפה: פורסם, מי התחיל ומי סיים, ממוצע', qH && qH.status === 'published' && qH.started >= 3 && qH.done <= qH.started && qH.avg != null, qH);
ok('ניסיונות מול ההיסטוריה של כל משתתף', QI.players.filter((p) => p.h[QI.quizzes.indexOf(qH)] > '0').length === qH.started);
const c1 = QI.contests.find((c) => c.id === 'M1');
ok('התחרות: שם, פרס, חידון אחד נספר, שמות אמיתיים', c1 && c1.prize === '100 ₪' && c1.quizzes === 1 && c1.rows.length === c1.n && c1.rows.some((r) => r.name === 'נועה כהן'), c1);
ok('המקום הראשון הוא בעל הניקוד הגבוה', c1.rows[0].total === Math.max(...c1.rows.map((r) => r.total)));
const off = await quizInsights({ get: async () => null }, 'ADMIN', {}, T('2026-12-21T22:10Z'));
ok('בלי הגדרות: off', off.off === true);
await store.commit([{ path: 'gameProfiles/U2', data: { nickname: 'נועה', joinedAt: '2026-12-01T10:00:00.000Z' } }, { path: 'gameProfiles/PZ', data: { nickname: 'רק ניחוש', joinedAt: '2026-12-01T10:00:00.000Z' } }]);
const YP = await ylPeople(store, 'ADMIN', {}, T('2026-12-21T22:10Z'), { seasonId: 'test1' });
const inP = (u) => /[^x]/.test(u.p), inQ = (u) => /[^x]/.test(u.q);
ok('אוהדים: כל מי שבאחד המשחקים', YP.users.length >= profN + 1 && YP.users.some((u) => u.uid === 'PZ'), YP.users.length);
ok('אוהדים: U2 בשניהם, PZ רק בניחוש, U1 רק בחידון', inP(YP.users.find((u) => u.uid === 'U2')) && inQ(YP.users.find((u) => u.uid === 'U2')) && !inQ(YP.users.find((u) => u.uid === 'PZ')) && !inP(YP.users.find((u) => u.uid === 'U1') || { p: 'x' }));
ok('אוהדים: שורה לכל אוהד באורך המשחקים', YP.users.every((u) => u.p.length === YP.matches.length && u.q.length === YP.matches.length) && YP.matches.some((m) => m.id === 'H'));
const mH = YP.matches.find((m) => m.id === 'H');
ok('אוהדים: מי שענה על חיפה נספר', mH.both + mH.onlyQ === QI.players.filter((p) => p.h[QI.quizzes.indexOf(qH)] > '0').length, mH);
// §901 לשונית "משחקים": מצב החידון ליד מספרי הניחוש הצהוב
const YM = await ylMatches(store, 'ADMIN', {}, T('2026-12-21T22:10Z'), { seasonId: 'test1' });
ok('משחקים (§901): חידון חיפה - מצב, שיחקו, סיימו וזכאים כמו ב-quizData', YM.quizzes.H?.status === 'published' && YM.quizzes.H.started === qH.started && YM.quizzes.H.done === qH.done && YM.quizzes.H.elig === qH.elig, { ym: YM.quizzes.H, qH });
ok('משחקים: הצטרפו לכל משחק + ניחושים למשחק חיפה', YM.joined.quiz === profN && YM.joined.pred >= 2 && YM.pred.H && typeof YM.pred.H.n === 'number' && YM.pred.H.elig >= 2, { j: YM.joined, p: YM.pred.H });
const YM1 = await ylMatches(store, 'ADMIN', { matchId: 'H' }, T('2026-12-21T22:10Z'), { seasonId: 'test1' });
ok('משחקים: משחק אחד מחזיר רק אותו', Object.keys(YM1.quizzes).join() === 'H' && Object.keys(YM1.pred).join() === 'H' && YM1.quizzes.H.started === qH.started, YM1);
const YM0 = await ylMatches({ get: async () => null, queryAll: async () => [], query: async () => [] }, 'ADMIN', {}, T('2026-12-21T22:10Z'), {});
ok('משחקים: בלי חידון ובלי עונה - quizOff, בלי שגיאה', YM0.quizOff === true && Object.keys(YM0.quizzes).length === 0, YM0);
await store.commit([{ path: 'gameProfiles/U2', delete: true }, { path: 'gameProfiles/PZ', delete: true }]);
await store.commit([{ path: 'leagues/LQ', data: { name: 'חברים', managerUid: 'U2', memberUids: ['U2', 'PZ'], members: {} } }]);
const LQ = await leagueQuiz(store, 'U2', { leagueId: 'LQ' });
const sidQ = (await doc('settings/quiz')).seasonId, meU2 = await doc(`quizMe/${sidQ}_U2`);
ok('ליגה לשני המשחקים: ניקוד המבחן של כל חבר', LQ.rows.U2.joined === true && LQ.rows.U2.total === (meU2?.total || 0) && LQ.rows.PZ.joined === false && LQ.rows.PZ.total === 0, LQ.rows);
let notMember = null; try { await leagueQuiz(store, 'U1', { leagueId: 'LQ' }); } catch (e) { notMember = e.code; }
ok('ליגה לשני המשחקים: רק חברי הליגה', notMember === 'not_member');
// §922 (רמי): מי שמצטרף נכנס עם כל הניקוד של העונה, והליגה רואה מי השלים - רק מצב, בלי תשובות
const set922 = await doc('settings/predictions'), ps922 = set922?.seasonId || 'P922';
if (!set922?.seasonId) await store.commit([{ path: 'settings/predictions', data: { seasonId: ps922 }, merge: true }]);
await store.commit([{ path: `predMe/${ps922}_PZ`, data: { total: 385 } }, { path: 'predictions/M922_PZ', data: { uid: 'PZ', matchId: 'M922', dir: 'W', m: 2, o: 0, scorers: ['א', 'ב'], ht: { m: 1, o: 0 }, cs: 'Y', ast: 'א', sub1: 'ב', subsc: 'N' } }, { path: 'predictions/M922_U2', data: { uid: 'U2', matchId: 'M922', dir: 'W' } }, { path: 'quizAttempts/M922_U2', data: { done: true, order: ['a'], idx: 1 } }, { path: 'quizAttempts/M922_PZ', data: { order: ['a', 'b', 'c', 'd', 'e'], idx: 2 } }]);
const L922 = (await leagueQuiz(store, 'U2', { leagueId: 'LQ', matchId: 'M922' })).rows;
ok('§922 ליגה: הניקוד המלא של הניחוש לכל חבר', L922.PZ.pred === 385 && L922.U2.pred === ((await doc(`predMe/${ps922}_U2`))?.total || 0), L922);
ok('§922 ליגה: מי השלים ומי באמצע', L922.PZ.now.p === 'done' && L922.PZ.now.q === 'started' && L922.U2.now.p === 'started' && L922.U2.now.q === 'done', L922);
ok('§922 ליגה: בלי תשובות וניחושים בתשובה', Object.values(L922).every((r) => Object.keys(r).sort().join() === 'joined,lp,lq,now,played,pred,total' && Object.keys(r.now).join() === 'p,q'), L922);
ok('§922 ליגה: בלי משחק אין מצב השלמה', LQ.rows.U2.now === undefined);
let badM = null; try { await leagueQuiz(store, 'U2', { leagueId: 'LQ', matchId: '../x' }); } catch (e) { badM = e.code; }
ok('§922 ליגה: מזהה משחק לא תקין נחסם', !!badM, badM);
const LT = leagueTable({ memberUids: ['A', 'B'], createdAt: '2026-12-10T00:00:00Z', members: { A: { joinedAt: '2026-12-10T00:00:00Z' }, B: { joinedAt: '2026-12-15T00:00:00Z' } } }, [{ id: 'm1', lockAt: '2026-12-01T00:00:00Z' }, { id: 'm2', lockAt: '2026-12-12T00:00:00Z' }], { m1: { A: { total: 10, base: 10 }, B: { total: 30, base: 30 } }, m2: { A: { total: 5, base: 5 } } }, { A: {}, B: {} });
ok('§922 טבלת הליגה: נספרים גם משחקים מלפני ההצטרפות', JSON.stringify(LT).includes('"total":30') && JSON.stringify(LT).includes('"total":15'), LT);
await store.commit([...['predictions/M922_PZ', 'predictions/M922_U2', 'quizAttempts/M922_U2', 'quizAttempts/M922_PZ', `predMe/${ps922}_PZ`, ...(set922 ? [] : ['settings/predictions'])].map((path) => ({ path, delete: true }))]);
await store.commit([{ path: 'leagues/LQ', delete: true }]);
// §905 (רמי): שם אחר בכל ליגה
await store.commit([{ path: 'gameProfiles/N1', data: { nickname: 'שומע מ', leagueIds: ['LN'] } }, { path: 'leagues/LN', data: { name: 'חברים', managerUid: 'N1', memberUids: ['N1', 'N2'], members: { N1: { name: 'שומע מ', joinedAt: '2026-12-01T00:00:00.000Z' }, N2: { name: 'דני', joinedAt: '2026-12-01T00:00:00.000Z' } } } }]);
const n1 = await leagueNick(store, 'N1', { leagueId: 'LN', name: 'רמי הגדול' }); let ln = await doc('leagues/LN');
ok('שם בליגה: נשמר רק בליגה, עם own, joinedAt נשאר', n1.own === true && ln.members.N1.name === 'רמי הגדול' && ln.members.N1.own === true && ln.members.N1.joinedAt === '2026-12-01T00:00:00.000Z' && (await doc('gameProfiles/N1')).nickname === 'שומע מ', ln.members);
let taken = null; try { await leagueNick(store, 'N1', { leagueId: 'LN', name: 'דני' }); } catch (e) { taken = e.code; }
ok('שם בליגה: שם של חבר אחר בליגה נחסם', taken === 'taken', taken);
let badN = null; try { await leagueNick(store, 'N1', { leagueId: 'LN', name: 'א' }); } catch (e) { badN = e.code; }
ok('שם בליגה: שם לא תקין נחסם', badN === 'bad_name', badN);
let notM = null; try { await leagueNick(store, 'N3', { leagueId: 'LN', name: 'מישהו' }); } catch (e) { notM = e.code; }
ok('שם בליגה: רק חבר בליגה', notM === 'not_member', notM);
await store.commit([{ path: 'gameProfiles/N1', data: { nickname: 'רמי בנטולילה' }, merge: true }]); await syncName(store, 'N1'); ln = await doc('leagues/LN');
ok('שם בליגה: שינוי השם הרגיל לא דורס את השם בליגה', ln.members.N1.name === 'רמי הגדול', ln.members.N1);
const n0 = await leagueNick(store, 'N1', { leagueId: 'LN', name: '' }); ln = await doc('leagues/LN');
ok('שם בליגה: חזרה לשם הרגיל מוחקת own', n0.own === false && ln.members.N1.name === 'רמי בנטולילה' && !('own' in ln.members.N1), ln.members.N1);
await store.commit([{ path: 'gameProfiles/N1', data: { nickname: 'רמי ב' }, merge: true }]); await syncName(store, 'N1'); ln = await doc('leagues/LN');
ok('שם בליגה: אחרי החזרה השם הרגיל שוב מתעדכן', ln.members.N1.name === 'רמי ב', ln.members.N1);
// §918: שם ראשי אחד - גם בחידון המכביסטים
await store.commit([{ path: 'quizProfiles/N1', data: { uid: 'N1', nickname: 'שם ישן', joinedAt: '2026-12-01T00:00:00.000Z', terms: 'quiz-v1' } }]);
const sy = await syncName(store, 'N1'), qp = await doc('quizProfiles/N1');
ok('שם ראשי: מתעדכן גם בפרופיל של החידון, ושאר השדות נשארים', sy.quiz === true && qp.nickname === 'רמי ב' && qp.terms === 'quiz-v1' && qp.uid === 'N1', qp);
ok('שם ראשי: בלי שינוי - לא נכתב שוב', (await syncName(store, 'N1')).quiz === false);
await store.commit([{ path: 'quizProfiles/N1', delete: true }]); await syncName(store, 'N1');
ok('שם ראשי: מי שלא בחידון - לא נוצר לו פרופיל', !(await doc('quizProfiles/N1')));
await store.commit([{ path: 'leagues/LN', delete: true }, { path: 'gameProfiles/N1', delete: true }]);

section('ז. דחייה לפני הפתיחה');
await admin({ action: 'upsert', matchId: 'Y', questions: Q5, lockAt: '2027-01-03T16:00' }, '2026-12-20T10:00Z');
await store.commit([{ path: 'predMatches/Y', data: { kickoff: '2027-01-04T18:00:00.000Z' }, merge: true }]);
await cron('2026-12-22T10:00Z');
let y = await doc('quizzes/Y');
ok('נדחה למחרת: הנעילה הידנית נשארת (עדיין לפני השריקה)', y.lockAt === '2027-01-03T14:00:00.000Z' && y.lockCustom === true && y.kickoff === '2027-01-04T18:00:00.000Z', y);
await store.commit([{ path: 'predMatches/Y', data: { kickoff: '2027-01-03T12:00:00.000Z' }, merge: true }]);
await cron('2026-12-22T10:05Z');
y = await doc('quizzes/Y');
ok('הוקדם לפני 16:00: חזרה ל-00:00 ביום המשחק', y.lockAt === E.quizLockAt('2027-01-03T12:00:00.000Z') && y.lockCustom === false, y);

await env.cleanup();
console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
