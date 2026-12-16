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
  { id: 'q1', type: 'mc', text: 'מי?', options: ['א', 'ב', 'ג', 'ד'], answer: 2 },
  { id: 'q2', type: 'mc', text: 'מה?', options: ['א', 'ב', 'ג'], answer: 1 },
  { id: 'q3', type: 'year', text: 'שנה?', answer: 1906, range: [1900, 2030] },
  { id: 'q4', type: 'score', text: 'תוצאה?', answer: [6, 0] },
  { id: 'q5', type: 'order', text: 'סדרו', items: [{ id: 'x', t: '2013' }, { id: 'y', t: '2015' }, { id: 'z', t: '2016' }] },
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

section('ה. יציאה באמצע שאלה 2 וחזרה');
// U1: חוזר לפני ה-deadline - אותה שאלה. U2: אחרי ה-deadline - השאלה הבאה, והבחירה שנקלטה נספרת. U3: אחרי 120 שניות - הסוף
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
ok('אחרי ה-deadline: שאלה 3', r.body.q.n === 3 && r.body.q.id !== q2.id, r.body.q);
eq('השעון של שאלה 3 מתחיל עכשיו (בחזרה), לא כשיצא', r.body.q.shownAt, T(back));
const att = await doc('quizAttempts/H_U2');
ok('שאלה 2 ננעלה עם הבחירה שנקלטה בזמן', att.q[q2.id].final === true && JSON.stringify(att.q[q2.id].last) === JSON.stringify(RIGHT[q2.type](q2)), att.q[q2.id]);
eq('2 תשובות נספרות', r.body.answered, 2);
({ q2, r: v, t } = await toQ2('U3', '2026-12-21T09:20:00Z'));
r = await user('U3', { action: 'resume', matchId: 'H' }, t + 125000);
ok('אחרי 120 שניות: החידון נגמר', r.body.done === true && r.body.answered === 2, r.body);

section('ו. אחרי 16:00: ה-cron נועל ומפרסם לפי הנעילה הידנית');
await cron('2026-12-21T14:01Z');
ok('נעול ב-16:01', (await doc('quizzes/H')).status === 'locked');
await store.commit([{ path: 'predMatches/H', data: { status: 'published' }, merge: true }]);
await cron('2026-12-21T22:00Z');
ok('פורסם עם הניחושים', (await doc('quizzes/H')).status === 'published', await doc('quizzes/H'));
const res = await doc('quizResults/H_U2');
ok('U2: שאלות 1 ו-2 נכונות (נספרה הבחירה מלפני היציאה)', res && JSON.parse(res.rows).filter((x) => x.ok).length === 2, res && JSON.parse(res.rows));
ok('התחרות / החודש לפי יום הנעילה (21.12)', E.monthOf((await doc('quizzes/H')).lockAt) === '2026-12');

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
