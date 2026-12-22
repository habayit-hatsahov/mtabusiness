// §873 Yellow League - ליגת הידע, שלב 1: בדיקות צד השרת מול אמולטור Firestore אמיתי + החוקים של firestore.rules.
// הרצה: sh tests/quiz/run.sh   (פורט 8094). השעון מועבר מבחוץ - עוברים על 3 מחזורים בלי לחכות.
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore } from '../../predictions/src/server/store.mjs';
import { handleQuiz, runQuiz } from '../../predictions/src/quiz/index.mjs';
import { _clearCache } from '../../predictions/src/quiz/server.mjs';
import * as E from '../../predictions/src/quiz/engine.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '..', '..');
const pkg = existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG;
const require = createRequire(pkg);
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const F = require('firebase/firestore');
F.setLogLevel('silent');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400)); } };
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b });
const denied = async (n, p) => { try { await p; ok(n, false, 'לא נדחה'); } catch (e) { ok(n, e.code === 'permission-denied', String(e)); } };
const section = (s) => console.log('\n── ' + s);

/* ═════════ א. המנוע (טהור) ═════════ */
section('א. מנוע: שעון, 7 סוגי שאלות, הקלדה, ניקוד, פסילה, שוויון');
eq('נעילה 00:00 ישראל (חורף)', E.quizLockAt('2026-12-21T19:00:00Z'), '2026-12-20T22:00:00.000Z');
eq('נעילה 00:00 ישראל (קיץ)', E.quizLockAt('2027-04-10T17:00:00Z'), '2027-04-09T21:00:00.000Z');
eq('משחק ב-00:30 - נעילה באותו לילה', E.quizLockAt('2026-12-21T22:30:00Z'), '2026-12-21T22:00:00.000Z');
eq('גיבוי: 10:00 למחרת', E.fallbackAt('2026-12-20T22:00:00.000Z'), '2026-12-22T08:00:00.000Z');
eq('יום המחזור לפי ישראל', E.dayOf('2026-12-31T22:00:00.000Z'), '2027-01-01');
eq('חודש המחזור לפי ישראל (נעילה 00:00 ב-1.1 = ינואר)', E.monthOf('2026-12-31T22:00:00.000Z'), '2027-01');
const NOW = '2026-12-18T10:00:00Z';
ok('גיל: בן 13 היום בדיוק', E.bornBy('2013-12-18', 13, NOW) && !E.bornBy('2013-12-19', 13, NOW));
ok('גיל: שעון ישראל (23:30 UTC = כבר מחר)', E.bornBy('2013-12-19', 13, '2026-12-18T23:30:00Z'));
eq('גיל: מתחת ל-13', E.ageProblem({ birthDate: '2014-01-01' }, false, NOW), 'under13');
eq('גיל: בלי תאריך לידה', E.ageProblem({}, false, NOW), 'no_birthdate');
eq('גיל: 15 בלי אישור הורה', E.ageProblem({ birthDate: '2011-05-05' }, false, NOW), 'parent');
eq('גיל: 15 עם אישור בהרשמה (members.parentOk)', E.ageProblem({ birthDate: '2011-05-05', parentOk: true }, false, NOW), null);
eq('גיל: 15 עם אישור בהצטרפות', E.ageProblem({ birthDate: '2011-05-05' }, true, NOW), null);
eq('גיל: 18 בלי אישור', E.ageProblem({ birthDate: '2008-12-18' }, false, NOW), null);
const badC = (n, c) => { try { E.validateContest(c); ok(n, false, 'עבר'); } catch (e) { ok(n, e.code === 'bad_contest', e.message); } };
badC('תחרות: סיום לפני התחלה נדחה', { id: 'x', name: 'x', from: '2026-12-10', to: '2026-12-01' });
badC('תחרות: תאריך לא תקין נדחה', { id: 'x', name: 'x', from: '2026-13-01', to: '2026-12-31' });
badC('תחרות: בלי שם נדחה', { id: 'x', name: ' ', from: '2026-12-01', to: '2026-12-31' });
ok('תחרות: חידון נספר לפי יום הנעילה בישראל (כולל הקצוות)', E.inContest({ from: '2026-12-21', to: '2026-12-21' }, '2026-12-20T22:00:00.000Z') && !E.inContest({ from: '2026-12-22', to: '2026-12-31' }, '2026-12-20T22:00:00.000Z'));

const qMc = { id: 'mc1', source: 'https://example.org/s', type: 'mc', text: 'מי?', options: ['א', 'ב', 'ג', 'ד'], answer: 2, explain: 'כי.' };
const qImg = { id: 'im1', source: 'https://example.org/s', type: 'image', text: 'המספר?', image: 'https://example.com/a.jpg', options: ['7', '9', '10', '11'], answer: 2 };
const qYear = { id: 'yr1', source: 'https://example.org/s', type: 'year', text: 'שנה?', answer: 1906, range: [1900, 2030] };
const qScore = { id: 'sc1', source: 'https://example.org/s', type: 'score', text: 'תוצאה?', answer: [6, 2] };
const qTyped = { id: 'ty1', source: 'https://example.org/s', type: 'typed', text: 'מאמן?', accept: ['אוסקר גארסיה', 'גארסיה', 'אוסקר גרסיה', 'oscar garcia'], near: ['פאולו סוזה', 'גארסיה פרנו'],
  tests: { pos: ['אוסקר גארסיה!', 'אוסקר גארסיא', 'OSCAR GARCIA', 'אוֹסְקָר גַּרְסִיָּה'], neg: ['אוסקר', 'גרסיה פרנו', 'סוזה', 'גרס'] } };
const qHints = { id: 'hn1', source: 'https://example.org/s', type: 'hints', text: 'מי השחקן?', clues: ['שוער', 'הגיע ב-2010'], accept: ['פרדראג ראייקוביץ', 'ראייקוביץ'], tests: { pos: ['ראיקוביץ'], neg: ['רקוביץ', 'פרדי'] } };
const qOrder = { id: 'or1', source: 'https://example.org/s', type: 'order', text: 'סדרו', items: [{ id: 'x', t: '2013' }, { id: 'y', t: '2015' }, { id: 'z', t: '2016' }] };
const ALL7 = [qMc, qImg, qYear, qScore, qTyped, qHints, qOrder];
const RIGHT = { mc: (q) => q.answer, image: (q) => q.answer, year: (q) => q.answer, score: (q) => [...q.answer], typed: (q) => q.accept[0], hints: (q) => q.accept[0], order: (q) => q.items.map((x) => x.id) };
const WRONG = { mc: (q) => (q.answer + 1) % q.options.length, image: (q) => (q.answer + 1) % q.options.length, year: (q) => q.answer + 1, score: (q) => [q.answer[0], q.answer[1] + 1], typed: () => 'לא יודע', hints: () => 'לא יודע', order: (q) => [...q.items].reverse().map((x) => x.id) };
for (const q of ALL7) { ok(`${q.type}: נכונה מתקבלת`, E.isCorrect(q, RIGHT[q.type](q))); ok(`${q.type}: שגויה נדחית`, !E.isCorrect(q, WRONG[q.type](q))); ok(`${q.type}: ריק = שגוי`, !E.isCorrect(q, null) && !E.isCorrect(q, '')); }
for (const p of qTyped.tests.pos) ok(`הקלדה מתקבלת: "${p}"`, E.typedOk(qTyped, p));
for (const n of [...qTyped.tests.neg, ...qTyped.near]) ok(`הקלדה נדחית (קרובה ושגויה): "${n}"`, !E.typedOk(qTyped, n));
ok('שגיאת הקלדה בשם קצר נדחית', !E.typedOk({ accept: ['זהבי'] }, 'זהבו'));
ok('שגיאת הקלדה בשם ארוך מתקבלת', E.typedOk({ accept: ['ערן זהבי'] }, 'ערן זהבו'));
ok('אותה שגיאה נדחית כשיש שם שגוי ידוע קרוב', !E.typedOk({ accept: ['ערן זהבי'], near: ['ערן זהבו'] }, 'ערן זהבו'));
const bad = (n, qs) => { try { E.validateQuestions(qs); ok(n, false, 'עבר'); } catch (e) { ok(n, e.code === 'bad_quiz', String(e.message)); } };
bad('אימות: 4 שאלות נדחות', [qMc, qYear, qScore, qOrder]);
bad('אימות: מקרה שלילי שמתקבל נדחה', [qMc, qYear, qScore, qOrder, { ...qTyped, tests: { pos: [], neg: ['גרסיה'] } }]);
bad('אימות: שאלת הקלדה בלי מקרי בדיקה נדחית', [qMc, qYear, qScore, qOrder, { ...qTyped, tests: undefined }]);
bad('אימות: תמונה בלי https נדחית', [qMc, qYear, qScore, qOrder, { ...qImg, image: 'http://x.com/a.jpg' }]);
bad('אימות: מזהה כפול נדחה', [qMc, qMc, qScore, qOrder, qYear]);
bad('אימות: תמונת חשיפה בלי https נדחית', [qMc, qYear, qScore, qOrder, { ...qImg, revealImage: 'http://x.com/b.jpg' }]);
bad('אימות: תמונת חשיפה בשאלה שאינה תמונה נדחית', [qMc, qYear, qScore, qOrder, { ...qTyped, revealImage: 'https://example.com/b.jpg' }]);
ok('אימות: תמונת חשיפה תקינה עוברת', E.validateQuestions([qMc, qYear, qScore, qOrder, { ...qImg, revealImage: 'https://example.com/b.jpg' }]).length === 5);
ok('תמונה: האוהד לא מקבל את תמונת החשיפה לפני הפרסום', !JSON.stringify(E.publicQuestion({ ...qImg, revealImage: 'https://example.com/b.jpg' }, 'U1')).includes('b.jpg'));
ok('אימות: חידון תקין עובר', E.validateQuestions([qMc, qYear, qScore, qTyped, qOrder]).length === 5);
for (const q of ALL7) {
  const v = E.publicQuestion(q, 'U1');
  ok(`${q.type}: האוהד לא מקבל תשובה/חלופות/הסבר`, !['answer', 'accept', 'near', 'explain', 'tests'].some((k) => k in v) && !JSON.stringify(v).includes('"answer"'));
}
ok('סידור: לא מוגש בסדר הנכון', E.publicQuestion(qOrder, 'U1').items.map((x) => x.id).join() !== 'x,y,z' && E.publicQuestion(qOrder, 'U7').items.map((x) => x.id).join() !== 'x,y,z');
eq('סדר שאלות יציב לאוהד', E.orderFor('U1', 'M1', ALL7), E.orderFor('U1', 'M1', ALL7));
ok('סדר שאלות שונה בין אוהדים', ['U2', 'U3', 'U4', 'U5'].some((u) => E.orderFor(u, 'M1', ALL7).join() !== E.orderFor('U1', 'M1', ALL7).join()));

// ניקוד של ניסיון בנוי ידנית
const Q5 = [qMc, qYear, qScore, qTyped, qOrder];
const T0 = Date.parse('2026-12-18T10:00:00Z');
function att(answers, { took = 3000, seen = 5 } = {}) { // answers[i] = true/false/null
  const a = { q: {} }; let t = T0;
  Q5.forEach((q, i) => { if (i >= seen) return; const v = answers[i] == null ? null : answers[i] ? RIGHT[q.type](q) : WRONG[q.type](q); a.q[q.id] = { shownAt: new Date(t).toISOString(), deadline: new Date(t + E.TIMES[q.type] * 1000 + 1000).toISOString(), last: v, lastAt: v == null ? null : new Date(t + took).toISOString(), lockedAt: v == null ? null : new Date(t + took).toISOString(), final: true }; t += took + 500; });
  return a;
}
for (let k = 0; k <= 5; k++) eq(`ניקוד ${2 * k} מ-10 (${k} נכונות)`, E.scoreAttempt(Q5, att(Q5.map((_, i) => i < k))).points, 2 * k);
const perfect = E.scoreAttempt(Q5, att([1, 1, 1, 1, 1].map(Boolean)));
ok('חידון מושלם: 10, perfect, זמן = 5 × 3 שניות', perfect.perfect && perfect.points === 10 && perfect.time === 15000, perfect);
const lateSel = att([true, true, true, true, true]); lateSel.q.mc1.lastAt = new Date(Date.parse(lateSel.q.mc1.deadline) + 1).toISOString();
ok('בחירה אחרי הדדליין לא נספרת', E.scoreAttempt(Q5, lateSel).points === 8);
const v1 = E.scoreAttempt(Q5, att([false, true, true, null, null]), ['mc1']);
ok('פסולה: 2 גם למי שטעה בה', v1.points === 6 && v1.rows[0].pts === 2 && !v1.rows[0].ok, v1);
eq('פסולה: הזמן = הממוצע האישי על הנכונות', v1.rows[0].ms, 3000);
const v2 = E.scoreAttempt(Q5, att([true, true, true, true, true], { seen: 2 }), ['or1']);
ok('פסולה: 2 גם למי שלא הגיע אליה (לחץ "התחל")', v2.rows[4].pts === 2 && v2.points === 6, v2);
const v3 = E.scoreAttempt(Q5, att([true, true, true, true, false]), ['or1']);
ok('פסולה הופכת חידון למושלם', v3.perfect && v3.points === 10);
const allVoid = E.scoreAttempt(Q5, att([false, false, null, null, null]), Q5.map((q) => q.id));
ok('כל השאלות פסולות: 10 לכולם, מושלם', allVoid.points === 10 && allVoid.perfect && allVoid.correct === 0, allVoid);
eq('כל השאלות פסולות: הזמן = זמן השאלה המלא בכל אחת', allVoid.time, Q5.reduce((s, q) => s + E.LEGACY_TIMES[q.type] * 1000, 0));
const R = E.rankRows([{ uid: 'a', total: 8, perfects: 0, time: 9000 }, { uid: 'b', total: 8, perfects: 1, time: 20000 }, { uid: 'c', total: 8, perfects: 0, time: 7000 }, { uid: 'd', total: 8, perfects: 0, time: 7000 }, { uid: 'e', total: 10, perfects: 0, time: 99999 }]);
eq('שוויון: נקודות ← מושלמים ← זמן ← מקום משותף', R.map((r) => `${r.uid}${r.pos}${r.shared ? '=' : ''}`), ['e1', 'b2', 'c3=', 'd3=', 'a5']);

/* ═════════ ב. מול האמולטור ═════════ */
const RULES = readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: RULES } });
await env.clearFirestore();
const base = `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1`;
// failMatch: הכתיבה לא הגיעה ל-Firestore (הטרנזקציה מבוטלת, כמו שקורה בפקיעת הזמן שלה).
// lostMatch: הכתיבה נשמרה, אבל התשובה לא חזרה לוורקר (ניתוק באמצע)
let failAt = 0, commits = 0, failMatch = null, lostMatch = null;
const fetchFn = async (u, o) => {
  if (u.endsWith(':commit')) {
    commits++;
    if ((failAt && commits === failAt) || (failMatch && String(o.body).includes(failMatch))) {
      failAt = 0; failMatch = null;
      const tr = JSON.parse(o.body).transaction;
      if (tr) await fetch(u.replace(/:commit$/, ':rollback'), { ...o, body: JSON.stringify({ transaction: tr }) });
      throw new Error('הוורקר נהרג');
    }
    if (lostMatch && String(o.body).includes(lostMatch)) { lostMatch = null; await fetch(u, o); throw new Error('התשובה אבדה'); }
  }
  return fetch(u, o);
};
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base, fetchFn });
const alerts = [];
const D = { store, alertAdmins: async (a) => { alerts.push(a); }, uidFromIdToken: async (t) => { if (!t || t === 'BAD') throw new Error('x'); return t; }, verifyAdmin: async (t) => { if (t !== 'ADMIN') throw new Error('not_admin'); return t; }, limited: () => false };
const T = (s) => new Date(s).toISOString();
const user = (uid, b, now) => handleQuiz('/quiz/league', { idToken: uid, ...b }, D, T(now));
const admin = (b, now) => handleQuiz('/quiz/admin', { idToken: 'ADMIN', ...b }, D, T(now));
const cron = (now) => runQuiz(store, D, T(now));
const doc = async (p) => (await store.get(p))?.data || null;
const fan = (uid) => env.authenticatedContext(uid).firestore();

const FANS = ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8'];
await store.commitAll([
  { path: 'settings/quiz', data: { enabled: true, testersOnly: true, seasonId: 's1' } },
  { path: 'members/ADMIN', data: { status: 'approved', isAdmin: true } },
  { path: 'members/OUT', data: { status: 'approved' } },
  ...FANS.flatMap((u) => [{ path: `members/${u}`, data: { status: 'approved', birthDate: '1990-01-01' } }, { path: `predTesters/${u}`, data: { by: 'test' } }]),
  // גיל (§858): בן 12, בן 15 בלי אישור, בן 15 עם אישור בהרשמה, בלי תאריך לידה, בן 13 היום בדיוק
  ...[['KID', '2014-06-01'], ['TEEN', '2011-05-05'], ['TEENOK', '2011-05-05', true], ['NOBD', null], ['B13', '2013-12-18']].flatMap(([u, bd, p]) => [
    { path: `members/${u}`, data: { status: 'approved', ...(bd ? { birthDate: bd } : {}), ...(p ? { parentOk: true } : {}) } }, { path: `predTesters/${u}`, data: { by: 'test' } }]),
  { path: 'members/PEND', data: { status: 'pending' } }, { path: 'predTesters/PEND', data: { by: 'test' } },
  // משחקי ליגת הניחושים (מקור המועדים). M1+M2 בדצמבר, M3 בינואר
  ...[['M1', 'חיפה', '2026-12-21T19:00:00Z'], ['M2', 'באר שבע', '2026-12-27T18:30:00Z'], ['M3', 'בית"ר', '2027-01-03T18:00:00Z'], ['M4', 'נתניה', '2027-01-10T18:00:00Z'], ['M5', 'אשדוד', '2027-01-17T18:00:00Z']]
    .map(([id, opponent, k]) => ({ path: `predMatches/${id}`, data: { id, seasonId: 'test1', opponent, kickoff: T(k), lockAt: T(k), status: 'open' } })),
]);
const QUIZ = {
  M1: [qMc, qYear, qScore, qTyped, qOrder],
  M2: [{ ...qImg, id: 'b1' }, { ...qHints, id: 'b2' }, { ...qMc, id: 'b3', answer: 0 }, { ...qTyped, id: 'b4' }, { ...qYear, id: 'b5', answer: 1999 }],
  M3: [{ ...qOrder, id: 'c1' }, { ...qScore, id: 'c2', answer: [1, 0] }, { ...qMc, id: 'c3', answer: 3 }, { ...qImg, id: 'c4', answer: 1 }, { ...qHints, id: 'c5' }],
};
const qOf = (mid, id) => QUIZ[mid].find((q) => q.id === id);
const at = (base, sec) => new Date(Date.parse(base) + sec * 1000).toISOString();

/** משחק שלם של אוהד: plan[i] = 'R' נכונה / 'W' שגויה / '-' לא עונה (הזמן נגמר). took = שניות לכל שאלה */
async function play(uid, mid, t0, plan, took = 3) {
  let r = await user(uid, { action: 'start', matchId: mid }, t0), t = Date.parse(t0), seq = 1;
  if (r.status !== 200) return r;
  for (let i = 0; i < 5 && !r.body.done; i++) {
    const q = qOf(mid, r.body.q.id), p = plan[i];
    if (p === '-') { t = Date.parse(r.body.q.deadline) + 500; r = await user(uid, { action: 'next', matchId: mid, qid: q.id }, t); continue; }
    t += took * 1000;
    const v = p === 'R' ? RIGHT[q.type](q) : WRONG[q.type](q);
    await user(uid, { action: 'select', matchId: mid, qid: q.id, value: v, seq: seq++ }, t);
    r = await user(uid, { action: 'next', matchId: mid, qid: q.id, value: v, seq: seq++ }, t + 200);
    t += 400;
  }
  return r;
}

section('ב. מחזור 1 (M1): יצירה, אישור, פתיחה, הצטרפות');
ok('אוהד לא יכול לפעול בנתיב הניהול', (await handleQuiz('/quiz/admin', { idToken: 'U1', action: 'get', matchId: 'M1' }, D, T('2026-12-18T08:00Z'))).status === 401);
ok('בלי טוקן = 401', (await handleQuiz('/quiz/league', { action: 'state' }, D, T('2026-12-18T08:00Z'))).status === 401);
let r = await admin({ action: 'upsert', matchId: 'M1', questions: QUIZ.M1, opensAt: '2026-12-18T09:00:00Z' }, '2026-12-18T08:00Z');
ok('מנהל יוצר חידון', r.status === 200 && r.body.lockAt === '2026-12-20T22:00:00.000Z', r);
ok('חידון לא תקין נדחה בייבוא', (await admin({ action: 'upsert', matchId: 'M1', questions: QUIZ.M1.slice(0, 4) }, '2026-12-18T08:00Z')).status === 400);
ok('טיוטה לא נפתחת לבד', (await cron('2026-12-18T09:05Z')) && (await doc('quizzes/M1')).status === 'draft');
ok('מנהל מאשר', (await admin({ action: 'approve', matchId: 'M1' }, '2026-12-18T09:06Z')).status === 200);
await cron('2026-12-18T09:10Z');
const qz1 = await doc('quizzes/M1');
ok('ה-cron פותח ומקפיא (טביעה)', qz1.status === 'open' && !!qz1.frozenHash, qz1);
ok('quizzes/{id} בלי שאלות ובלי תשובות', !JSON.stringify(qz1).match(/answer|accept|options|"text"/), qz1);
ok('עריכה אחרי פתיחה נחסמת', (await admin({ action: 'upsert', matchId: 'M1', questions: QUIZ.M1 }, '2026-12-18T09:11Z')).body.error === 'frozen');
ok('לא בודק - סגור', (await user('OUT', { action: 'state' }, '2026-12-18T10:00Z')).body.error === 'closed');
ok('חבר לא מאושר - חסום', (await user('PEND', { action: 'join', nickname: 'בודק', terms: 'quiz-v1' }, '2026-12-18T10:00Z')).body.error === 'not_approved');
ok('בלי הצטרפות אי אפשר להתחיל', (await user('U1', { action: 'start', matchId: 'M1' }, '2026-12-18T10:00Z')).body.error === 'not_joined');
ok('הצטרפות בלי תקנון נדחית', (await user('U1', { action: 'join', nickname: 'אלון', terms: 'x' }, '2026-12-18T10:00Z')).body.error === 'terms');
for (const [i, u] of FANS.entries()) await user(u, { action: 'join', nickname: 'אוהד' + (i + 1), terms: 'quiz-v1' }, '2026-12-18T10:00Z');
ok('8 הצטרפו', (await store.queryAll('quizProfiles')).length === 8);
const J = (u, extra = {}) => user(u, { action: 'join', nickname: 'צעיר ' + u.slice(0, 2), terms: 'quiz-v1', ...extra }, '2026-12-18T10:00Z');
eq('גיל בהצטרפות: בן 12 נחסם', (await J('KID', { parentOk: true })).body.error, 'under13');
eq('גיל בהצטרפות: בלי תאריך לידה נחסם', (await J('NOBD')).body.error, 'no_birthdate');
eq('גיל בהצטרפות: בן 15 בלי אישור הורה נחסם', (await J('TEEN')).body.error, 'parent');
ok('גיל בהצטרפות: בן 15 עם אישור הורה מצטרף, ונשמר parentOk', (await J('TEEN', { parentOk: true })).body.joined && (await doc('quizProfiles/TEEN')).parentOk === true);
ok('גיל בהצטרפות: בן 15 עם אישור מההרשמה מצטרף בלי לסמן', (await J('TEENOK')).body.joined && !(await doc('quizProfiles/TEENOK')).parentOk);
ok('גיל בהצטרפות: בן 13 היום בדיוק (עם אישור) מצטרף', (await J('B13', { parentOk: true })).body.joined);
ok('parentOk מבוגר לא נשמר בפרופיל', !(await doc('quizProfiles/U1')).parentOk);
await store.commit([{ path: 'members/TEENOK', data: { birthDate: '2015-01-01' }, merge: true }]);
eq('תאריך שתוקן לפחות מ-13 אחרי ההצטרפות: אי אפשר להתחיל', (await user('TEENOK', { action: 'start', matchId: 'M1' }, '2026-12-18T10:01Z')).body.error, 'under13');
// תחרויות (רמי: בלי חודש אוטומטי). A = דצמבר עם פרס, C = נגמרת באמצע (רק M1). B (חופפת) תיווצר אחרי מחזור 2
ok('מנהל יוצר תחרות עם פרס', (await admin({ action: 'contest', contest: { id: 'A', name: 'החודש הראשון', from: '2026-12-01', to: '2026-12-31', prize: '100 ₪ בחנות של מכבי' } }, '2026-12-18T10:02Z')).status === 200);
ok('מנהל יוצר תחרות קצרה', (await admin({ action: 'contest', contest: { id: 'C', name: 'קצרה', from: '2026-12-01', to: '2026-12-21' } }, '2026-12-18T10:02Z')).status === 200);
ok('אוהד לא יוצר תחרות', (await handleQuiz('/quiz/admin', { idToken: 'U1', action: 'contest', contest: { id: 'Z', name: 'z', from: '2026-12-01', to: '2026-12-02' } }, D, T('2026-12-18T10:02Z'))).status === 401);
ok('תחרות גלויה לקריאה לכל מחובר', (await F.getDoc(F.doc(fan('OUT'), 'quizContests/A'))).data().prize === '100 ₪ בחנות של מכבי');
await denied('אוהד לא כותב תחרות', F.setDoc(F.doc(fan('U1'), 'quizContests/A'), { name: 'שלי', from: '2026-01-01', to: '2030-01-01' }));
await denied('טבלת תחרות בלי מחזור שפורסם מוסתרת', F.getDoc(F.doc(fan('U1'), 'quizContestTables/A')));
const st = await user('U1', { action: 'state' }, '2026-12-18T10:01Z');
ok('מצב: החידון הנוכחי, פתוח, בלי שאלות', st.body.quiz?.matchId === 'M1' && st.body.quiz.open && !JSON.stringify(st.body).includes('options'), st.body);

section('ג. ניסיון: שעון שרת, שאלה אחת בכל פעם, אידמפוטנטיות');
const s0 = '2026-12-18T12:00:00Z';
r = await user('U2', { action: 'start', matchId: 'M1' }, s0);
const first = r.body.q;
ok('התחלה: שאלה אחת בלבד, בלי תשובה', r.status === 200 && first && first.n === 1 && !('answer' in first) && Object.keys(r.body).every((k) => k !== 'questions'), r.body);
eq('דדליין = זמן השאלה + שנייה', first.deadline, at(s0, E.TIMES[first.type] + 1));
ok('§879: אין תקרת 120 שניות לחידון (אין endAt)', !('endAt' in r.body) && !('endAt' in (await doc('quizAttempts/M1_U2'))), r.body);
const again = await user('U2', { action: 'start', matchId: 'M1', startedAt: '2026-12-18T11:00:00Z' }, at(s0, 2));
ok('"התחל" שוב לא מתחיל מחדש (אותה שאלה, אותו shownAt)', again.body.resumed && again.body.q.id === first.id && again.body.q.shownAt === first.shownAt, again.body);
// בקשות מקבילות + סדר הפוך
const q1 = qOf('M1', first.id), vals = [WRONG[q1.type](q1), RIGHT[q1.type](q1)];
const res = await Promise.all([5, 3, 9, 7, 1].map((n) => user('U2', { action: 'select', matchId: 'M1', qid: q1.id, value: vals[n === 9 ? 1 : 0], seq: n }, at(s0, 3))));
ok('5 בחירות במקביל - כולן נענו', res.every((x) => x.status === 200 && x.body.ok), res.map((x) => x.body));
let a2 = await doc('quizAttempts/M1_U2');
ok('במקביל: נשמרה הבחירה עם המספר הגבוה (9)', a2.q[q1.id].seq === 9 && JSON.stringify(a2.q[q1.id].last) === JSON.stringify(vals[1]), a2.q[q1.id]);
const stale = await user('U2', { action: 'select', matchId: 'M1', qid: q1.id, value: vals[0], seq: 4 }, at(s0, 4));
ok('סדר הפוך: בקשה ישנה שמגיעה מאוחר לא דורסת', stale.body.stale && (await doc('quizAttempts/M1_U2')).q[q1.id].seq === 9, stale.body);
ok('ערך לא תקין נדחה ולא נשמר', (await user('U2', { action: 'select', matchId: 'M1', qid: q1.id, value: 'זבל'.repeat(40), seq: 10 }, at(s0, 4))).body.error === 'bad_value' && (await doc('quizAttempts/M1_U2')).q[q1.id].seq === 9);
ok('בחירה לשאלה שעוד לא נחשפה נדחית', (await user('U2', { action: 'select', matchId: 'M1', qid: QUIZ.M1.find((q) => q.id !== first.id).id, value: 1, seq: 11 }, at(s0, 4))).body.why === 'not_current');
// אישור כפול
const [n1, n2] = await Promise.all([1, 2].map(() => user('U2', { action: 'next', matchId: 'M1', qid: q1.id }, at(s0, 5))));
a2 = await doc('quizAttempts/M1_U2');
ok('אישור כפול במקביל: התקדמות אחת בלבד', a2.idx === 1 && n1.body.q.id === n2.body.q.id && n1.body.q.n === 2, { idx: a2.idx, a: n1.body.q?.id, b: n2.body.q?.id });
ok('אישור כפול: נשמרה הבחירה שאושרה', JSON.stringify(a2.q[q1.id].last) === JSON.stringify(vals[1]) && a2.q[q1.id].final);
const second = n1.body.q;
eq('השאלה השנייה נחשפת רק עכשיו (shownAt = רגע האישור)', second.shownAt, at(s0, 5));
ok('אישור חוזר על שאלה שננעלה לא מדלג', (await user('U2', { action: 'next', matchId: 'M1', qid: q1.id }, at(s0, 6))).body.q.id === second.id);
// timeout: הבחירה האחרונה שנקלטה ננעלת
const q2 = qOf('M1', second.id);
await user('U2', { action: 'select', matchId: 'M1', qid: q2.id, value: RIGHT[q2.type](q2), seq: 1 }, at(s0, 8));
const lateR = await user('U2', { action: 'select', matchId: 'M1', qid: q2.id, value: WRONG[q2.type](q2), seq: 2 }, Date.parse(second.deadline) + 1);
ok('בחירה אחרי הדדליין (שנייה אחת) נדחית', lateR.body.why === 'late', lateR.body);
const res2 = await user('U2', { action: 'resume', matchId: 'M1' }, Date.parse(second.deadline) + 3000);
a2 = await doc('quizAttempts/M1_U2');
ok('חזרה אחרי שהזמן נגמר: הבחירה האחרונה שנקלטה ננעלה', a2.q[q2.id].final && JSON.stringify(a2.q[q2.id].last) === JSON.stringify(RIGHT[q2.type](q2)), a2.q[q2.id]);
ok('חזרה עד 3 שניות אחרי הדדליין (היה מול המסך): הבאה נחשפת עכשיו עם שעון מלא', res2.body.q.n === 3 && res2.body.q.deadline === at(res2.body.q.shownAt, E.TIMES[qOf('M1', res2.body.q.id).type] + 1), res2.body.q);
// שבירת שעון: הלקוח שולח זמנים - מתעלמים
const q3 = qOf('M1', res2.body.q.id), tq3 = at(res2.body.q.shownAt, 2);
await user('U2', { action: 'select', matchId: 'M1', qid: q3.id, value: RIGHT[q3.type](q3), seq: 1, now: '2026-12-18T12:00:01Z', lastAt: '2026-12-18T12:00:01Z', deadline: '2030-01-01T00:00:00Z' }, tq3);
a2 = await doc('quizAttempts/M1_U2');
ok('זמנים מהלקוח לא נקלטים (lastAt = שעון השרת)', a2.q[q3.id].lastAt === tq3 && a2.q[q3.id].deadline !== '2030-01-01T00:00:00.000Z', a2.q[q3.id]);
const over = await user('U2', { action: 'next', matchId: 'M1', qid: q3.id }, at(s0, 125));
ok('§879: "הזמן נגמר" שהגיע רק בחזרה (125 שניות): מחכה ללחיצה, השאלה הבאה לא נחשפת', over.body.done === false && over.body.wait?.missed === 3 && over.body.wait.n === 4 && !over.body.q && Object.keys((await doc('quizAttempts/M1_U2')).q).length === 3, over.body);
const goR = await user('U2', { action: 'go', matchId: 'M1' }, at(s0, 600));
ok('§879: לחיצה אחרי 10 דקות: שאלה 4 עם שעון מלא מרגע הלחיצה', goR.body.q?.n === 4 && goR.body.q.shownAt === at(s0, 600), goR.body);
for (let i = 0; i < 2; i++) { const a = await doc('quizAttempts/M1_U2'); await user('U2', { action: 'next', matchId: 'M1', qid: a.order[a.idx] }, at(s0, 601 + i)); }
ok('אחרי הסיום: התחלה חוזרת = done, בלי שאלה', (await user('U2', { action: 'start', matchId: 'M1' }, at(s0, 700))).body.done === true);

section('ד. שני מכשירים, זיוף זהות, ניקוד מהלקוח, כשל כתיבה, ריסטרט');
const s5 = '2026-12-18T13:00:00Z';
const [dA, dB] = await Promise.all([user('U5', { action: 'start', matchId: 'M1' }, s5), user('U5', { action: 'start', matchId: 'M1' }, at(s5, 0.1))]);
ok('שני מכשירים מתחילים יחד = ניסיון אחד', dA.body.q.id === dB.body.q.id && dA.body.q.shownAt === dB.body.q.shownAt);
const q5 = qOf('M1', dA.body.q.id);
await Promise.all([user('U5', { action: 'select', matchId: 'M1', qid: q5.id, value: WRONG[q5.type](q5), seq: 100 }, at(s5, 2)), user('U5', { action: 'select', matchId: 'M1', qid: q5.id, value: RIGHT[q5.type](q5), seq: 200 }, at(s5, 2.1))]);
ok('שני מכשירים: הפעולה המאוחרת (seq גבוה) קובעת', (await doc('quizAttempts/M1_U5')).q[q5.id].seq === 200);
await user('U6', { action: 'start', matchId: 'M1', uid: 'U5' }, s5);
ok('זיוף uid בגוף הבקשה: הניסיון נרשם לבעל הטוקן', !!(await doc('quizAttempts/M1_U6')) && (await doc('quizAttempts/M1_U5')).q[q5.id].seq === 200);
const fakeScore = await user('U6', { action: 'next', matchId: 'M1', qid: (await doc('quizAttempts/M1_U6')).order[0], points: 10, correct: 5, perfect: true, ms: 1 }, at(s5, 1));
ok('ניקוד מהלקוח: אין לו לאן להיכנס', fakeScore.status === 200 && !JSON.stringify(await doc('quizAttempts/M1_U6')).match(/points|perfect/));
// כשל כתיבה: הבחירה שלא אושרה לא נחשבת, זו שאושרה נשמרת
const q5b = q5;
failMatch = 'quizAttempts/M1_U5';
const wf = await user('U5', { action: 'select', matchId: 'M1', qid: q5b.id, value: WRONG[q5b.type](q5b), seq: 300 }, at(s5, 3));
ok('כשל כתיבה: האוהד מקבל שגיאה (לא "נשמר")', wf.status === 500 && !wf.body.ok, wf);
ok('כשל כתיבה: הבחירה שהשרת אישר קודם לא אבדה', (await doc('quizAttempts/M1_U5')).q[q5b.id].seq === 200);
ok('ניסיון חוזר אחרי הכשל נקלט', (await user('U5', { action: 'select', matchId: 'M1', qid: q5b.id, value: RIGHT[q5b.type](q5b), seq: 301 }, at(s5, 4))).body.ok);
lostMatch = 'quizAttempts/M1_U5';
const lost = await user('U5', { action: 'select', matchId: 'M1', qid: q5b.id, value: WRONG[q5b.type](q5b), seq: 302 }, at(s5, 4.2));
ok('תשובה שאבדה בדרך: האוהד מקבל שגיאה', lost.status === 500);
const retry = await user('U5', { action: 'select', matchId: 'M1', qid: q5b.id, value: WRONG[q5b.type](q5b), seq: 302 }, at(s5, 4.4));
ok('שליחה חוזרת של אותה פעולה: אידמפוטנטי, בלי כתיבה כפולה', retry.body.ok && retry.body.stale && retry.body.seq === 302, retry.body);
ok('ומחזירים לנכונה', (await user('U5', { action: 'select', matchId: 'M1', qid: q5b.id, value: RIGHT[q5b.type](q5b), seq: 303 }, at(s5, 4.6))).body.ok);
_clearCache(); // ריסטרט של הוורקר באמצע ניסיון: אין מצב בזיכרון שהולך לאיבוד
const afterRestart = await user('U5', { action: 'resume', matchId: 'M1' }, at(s5, 5));
ok('ריסטרט של הוורקר: ממשיכים מאותה שאלה ואותה בחירה', afterRestart.body.q.id === q5b.id && afterRestart.body.q.seq === 303, afterRestart.body);
// אבטחה מול החוקים (קריאה ישירה מהמכשיר)
await denied('אוהד לא קורא את השאלות והמפתח (quizSecrets)', F.getDoc(F.doc(fan('U1'), 'quizSecrets/M1')));
await denied('אוהד לא קורא שאלות של חידון עתידי', F.getDoc(F.doc(fan('U1'), 'quizSecrets/M2')));
await denied('אוהד לא קורא ניסיון (גם לא שלו)', F.getDoc(F.doc(fan('U2'), 'quizAttempts/M1_U2')));
await denied('מנהל לא קורא את quizSecrets ישירות (רק דרך הוורקר)', F.getDoc(F.doc(fan('ADMIN'), 'quizSecrets/M1')));
await denied('אוהד לא כותב ניסיון', F.setDoc(F.doc(fan('U1'), 'quizAttempts/M1_U1'), { uid: 'U1', matchId: 'M1', q: {} }));
await denied('אוהד לא כותב תוצאה / ניקוד', F.setDoc(F.doc(fan('U1'), 'quizResults/M1_U1'), { uid: 'U1', matchId: 'M1', points: 10 }));
await denied('אוהד לא מזייף הצטרפות', F.setDoc(F.doc(fan('U1'), 'quizProfiles/U1'), { nickname: 'x' }));
await denied('גם מנהל לא כותב טבלה ישירות', F.setDoc(F.doc(fan('ADMIN'), 'quizStandings/s1'), { top: [] }));
ok('בודק קורא את quizzes/M1', (await F.getDoc(F.doc(fan('U1'), 'quizzes/M1'))).exists());
await denied('לא בודק לא קורא את quizzes', F.getDoc(F.doc(fan('OUT'), 'quizzes/M1')));
ok('בפעולת אוהד אין "get" של מנהל', (await user('U1', { action: 'get', matchId: 'M1' }, at(s5, 6))).body.error === 'bad_request');

section('ה. סיום מחזור 1: שאר האוהדים, נעילה, פרסום משותף');
await play('U1', 'M1', '2026-12-19T10:00:00Z', 'RRRRR', 2);
await play('U4', 'M1', '2026-12-19T11:00:00Z', 'RRWRR', 4);
await play('U7', 'M1', '2026-12-19T12:00:00Z', 'RRWRR', 4);   // שוויון מלא עם U4 → מקום משותף
await play('U8', 'M1', '2026-12-19T13:00:00Z', 'RRRRR', 5);   // מושלם, איטי מ-U1
// U6 התחיל ונעלם; U3 לא שיחק (מחזור מוחמץ); U5 באמצע עם בחירה נכונה בשאלה 1
await cron('2026-12-20T21:00Z');
ok('לפני 00:00 - עדיין פתוח', (await doc('quizzes/M1')).status === 'open');
const lateStart = await user('U3', { action: 'start', matchId: 'M1' }, '2026-12-20T22:00:00Z');
ok('התחלה ב-00:00 בדיוק נדחית (בלי סובלנות)', lateStart.body.error === 'closed', lateStart.body);
await cron('2026-12-20T22:05Z');
ok('נעילה ב-00:00', (await doc('quizzes/M1')).status === 'locked');
ok('פעולה אחרי נעילה: בחירה לא נקלטת', (await user('U5', { action: 'select', matchId: 'M1', qid: q5b.id, value: WRONG[q5b.type](q5b), seq: 999 }, '2026-12-20T22:06Z')).body.ok === false);
ok('נעול ולא פורסם: אין תוצאות', (await user('U1', { action: 'result', matchId: 'M1' }, '2026-12-20T22:06Z')).body.error === 'not_published');
await cron('2026-12-21T21:00Z');
ok('בלי פרסום הניחושים ולפני 10:00 למחרת - לא מתפרסם', (await doc('quizzes/M1')).status === 'locked');
await store.commit([{ path: 'predMatches/M1', data: { status: 'published' }, merge: true }]);
await cron('2026-12-21T21:05Z');
let p1 = await doc('quizzes/M1');
ok('פרסום משותף עם הניחושים', p1.status === 'published' && p1.publishMode === 'joint', p1);
const res1 = Object.fromEntries((await store.queryAll('quizResults', [['matchId', 'EQUAL', 'M1']])).map((d) => [d.data.uid, d.data]));
eq('משתתפים = מי שלחץ "התחל" (U3 לא)', Object.keys(res1).sort(), ['U1', 'U2', 'U4', 'U5', 'U6', 'U7', 'U8']);
ok('U1 מושלם 10', res1.U1.points === 10 && res1.U1.perfect);
ok('U5 (באמצע כשננעל): הבחירה האחרונה שנקלטה נספרה', res1.U5.points === 2, res1.U5);
ok('U6 (התחיל ונעלם): 0, לא נעלם מהרשימה', res1.U6.points === 0);
ok('מקום במחזור: U1 לפני U8 (אותו ניקוד, מהיר יותר)', res1.U1.roundPos === 1 && res1.U8.roundPos === 2);
ok('שוויון מלא U4/U7 = מקום משותף', res1.U4.roundPos === res1.U7.roundPos && res1.U4.roundShared, [res1.U4, res1.U7]);
ok('תוצאה של אוהד אחר לא נקראת', await F.getDoc(F.doc(fan('U2'), 'quizResults/M1_U1')).then(() => false, (e) => e.code === 'permission-denied'));
ok('אחרי פרסום: אוהד קורא את התוצאה שלו', (await F.getDoc(F.doc(fan('U1'), 'quizResults/M1_U1'))).data().points === 10);
const rev = await user('U1', { action: 'result', matchId: 'M1' }, '2026-12-21T21:06Z');
ok('אחרי פרסום: התשובות, החלופות וההסברים נחשפים', rev.body.reveal?.length === 5 && rev.body.reveal.find((q) => q.type === 'typed')?.accept?.length > 0 && rev.body.reveal.find((q) => q.type === 'mc')?.explain === 'כי.', rev.body);
const crowd1 = await F.getDoc(F.doc(fan('U3'), 'quizCrowd/M1'));
const rt1 = await F.getDoc(F.doc(fan('U3'), 'quizRoundTables/M1'));
ok('טבלת מחזור: גלויה לבודק אחרי הפרסום', rt1.exists());
eq('טבלת מחזור: הסדר = המקום במחזור של כל אוהד', rt1.data().top.map((x) => [x.uid, x.pos]), Object.values(res1).sort((a, b) => a.roundPos - b.roundPos || (a.uid < b.uid ? -1 : 1)).map((x) => [x.uid, x.roundPos]));
ok('טבלת מחזור: נקודות ← זמן ← מקום משותף', rt1.data().top[0].uid === 'U1' && rt1.data().top[1].uid === 'U8' && rt1.data().top.filter((x) => ['U4', 'U7'].includes(x.uid)).every((x) => x.shared && x.pos === res1.U4.roundPos));
ok('אחרי פרסום: אחוז הנכונות לכל שאלה', crowd1.exists() && Object.keys(JSON.parse(crowd1.data().pct)).length === 5);

section('ו. מחזור 2 (M2): דחייה לפני הפתיחה, דחייה אחרי הפתיחה, כשל בפרסום, גיבוי לבד');
await admin({ action: 'upsert', matchId: 'M2', questions: QUIZ.M2 }, '2026-12-22T08:00Z');
await admin({ action: 'approve', matchId: 'M2' }, '2026-12-22T08:01Z');
ok('מאושר עם opensAt = עכשיו', (await doc('quizzes/M2')).status === 'approved');
// דחייה לפני הפתיחה: המועדים מתעדכנים. כדי לבדוק לפני פתיחה - מזיזים לפני ה-cron
await store.commit([{ path: 'predMatches/M2', data: { kickoff: T('2026-12-28T18:30:00Z'), lockAt: T('2026-12-28T18:30:00Z') }, merge: true }]);
await cron('2026-12-22T08:05Z');
let qz2 = await doc('quizzes/M2');
ok('דחייה לפני הפתיחה: הנעילה זזה ל-00:00 של היום החדש', qz2.lockAt === '2026-12-27T22:00:00.000Z' && qz2.movedFrom === '2026-12-27T18:30:00.000Z', qz2);
ok('ואחרי העדכון נפתח', qz2.status === 'open');
for (const [u, plan, t0] of [['U1', 'RRRRW', '2026-12-23T10:00:00Z'], ['U2', 'RRRRR', '2026-12-23T10:00:00Z'], ['U3', 'RWRWR', '2026-12-23T11:00:00Z'], ['U4', '-RRRR', '2026-12-23T12:00:00Z'], ['U8', 'WWWWW', '2026-12-23T13:00:00Z']]) await play(u, 'M2', t0, plan, 3);
// דחייה אחרי הפתיחה: החידון בחלון המקורי ונספר
await store.commit([{ path: 'predMatches/M2', data: { kickoff: T('2027-01-05T18:00:00Z'), lockAt: T('2027-01-05T18:00:00Z') }, merge: true }]);
await cron('2026-12-24T08:00Z');
qz2 = await doc('quizzes/M2');
ok('דחייה אחרי הפתיחה: החלון המקורי נשאר, מסומן "נדחה"', qz2.status === 'open' && qz2.lockAt === '2026-12-27T22:00:00.000Z' && qz2.movedTo === '2027-01-05T18:00:00.000Z', qz2);
ok('האוהד רואה שהמשחק נדחה', (await user('U5', { action: 'state', matchId: 'M2' }, '2026-12-24T08:01Z')).body.quiz.movedTo === '2027-01-05T18:00:00.000Z');
await cron('2026-12-27T22:01Z');
ok('ננעל בזמן המקורי', (await doc('quizzes/M2')).status === 'locked');
await cron('2026-12-29T07:55Z');
ok('לפני 10:00 למחרת (לפי היום המקורי) - לא מתפרסם', (await doc('quizzes/M2')).status === 'locked');
// כשל בפרסום: הכתיבה האחרונה (הסטטוס) נופלת
failMatch = 'quizReveal/M2';
const cronFail = await cron('2026-12-29T08:00Z');
ok('כשל בפרסום נרשם', cronFail.errors?.some((e) => e.step === 'publish' && e.id === 'M2'), cronFail);
ok('אחרי הכשל: הסטטוס נשאר "נעול"', (await doc('quizzes/M2')).status === 'locked');
ok('אחרי הכשל: התוצאות שנכתבו קיימות אבל מוסתרות מהאוהד', !!(await doc('quizResults/M2_U2')) && await F.getDoc(F.doc(fan('U2'), 'quizResults/M2_U2')).then(() => false, (e) => e.code === 'permission-denied'));
await denied('אחרי הכשל: התשובות לא נחשפו', F.getDoc(F.doc(fan('U2'), 'quizReveal/M2')));
ok('אחרי הכשל: טבלת המחזור נכתבה', !!(await doc('quizRoundTables/M2')));
await denied('אחרי הכשל: טבלת המחזור מוסתרת', F.getDoc(F.doc(fan('U2'), 'quizRoundTables/M2')));
await denied('אחרי הכשל: הטבלה החודשית החדשה מוסתרת', F.getDoc(F.doc(fan('U2'), 'quizStandings/s1_2026-12')));
await denied('אחרי הכשל: הטבלה החדשה מוסתרת', F.getDoc(F.doc(fan('U2'), 'quizStandings/s1')));
await cron('2026-12-29T08:05Z');
const p2 = await doc('quizzes/M2');
ok('תחרות חופפת B נוצרת אחרי מחזור 2', (await admin({ action: 'contest', contest: { id: 'B', name: 'סוף השנה', from: '2026-12-25', to: '2027-01-10' } }, '2026-12-29T09:00Z')).body.tables?.B?.quizzes === 1);
ok('ההרצה הבאה משלימה: פורסם לבד (הניחושים נדחו)', p2.status === 'published' && p2.publishMode === 'alone' && p2.calcRun === 1, p2);
ok('אחרי ההשלמה: הטבלה גלויה', (await F.getDoc(F.doc(fan('U2'), 'quizStandings/s1'))).exists());
const r2 = Object.fromEntries((await store.queryAll('quizResults', [['matchId', 'EQUAL', 'M2']])).map((d) => [d.data.uid, d.data.points]));
eq('ניקוד מחזור 2', r2, { U1: 8, U2: 10, U3: 6, U4: 8, U8: 0 });
ok('U4 (הזמן נגמר בשאלה 1): 0 עליה, השאר נספרו', JSON.parse((await doc('quizResults/M2_U4')).rows).filter((x) => x.ok).length === 4);

section('ז. מחזור 3 (M3, ינואר) + חידון שלא אושר + משחק שבוטל + פסילה וחישוב מחדש');
await admin({ action: 'upsert', matchId: 'M3', questions: QUIZ.M3 }, '2026-12-30T08:00Z');
await admin({ action: 'upsert', matchId: 'M4', questions: QUIZ.M1 }, '2026-12-30T08:00Z');
await admin({ action: 'upsert', matchId: 'M5', questions: QUIZ.M2 }, '2026-12-30T08:00Z');
await admin({ action: 'approve', matchId: 'M3' }, '2026-12-30T08:01Z');
await admin({ action: 'approve', matchId: 'M5' }, '2026-12-30T08:01Z');
await store.commit([{ path: 'predMatches/M5', data: { status: 'cancelled' }, merge: true }]);
await cron('2026-12-30T08:05Z');
ok('משחק שבוטל לפני הפתיחה: החידון בוטל', (await doc('quizzes/M5')).status === 'cancelled');
ok('M3 נפתח', (await doc('quizzes/M3')).status === 'open');
ok('M4 לא נפתח (טיוטה)', (await doc('quizzes/M4')).status === 'draft');
for (const [u, plan, t0] of [['U1', 'RRRRR', '2027-01-01T10:00:00Z'], ['U2', 'RRRRW', '2027-01-01T10:00:00Z'], ['U3', 'RRRRR', '2027-01-01T11:00:00Z'], ['U8', 'RWRWR', '2027-01-01T13:00:00Z']]) await play(u, 'M3', t0, plan, 3);
await cron('2027-01-02T22:01Z');
await store.commit([{ path: 'predMatches/M3', data: { status: 'published' }, merge: true }]);
await cron('2027-01-03T20:05Z');
ok('M3 פורסם במשותף', (await doc('quizzes/M3')).publishMode === 'joint');
ok('אישור פחות מ-24 שעות לפני הנעילה נדחה', (await admin({ action: 'approve', matchId: 'M4' }, '2027-01-09T00:00Z')).body.error === 'too_late');
await cron('2027-01-09T00:05Z');
ok('חידון שלא אושר עד 24 שעות לפני: דולג', (await doc('quizzes/M4')).status === 'skipped');
ok('ואף אחד לא קיבל 0', (await store.queryAll('quizResults', [['matchId', 'EQUAL', 'M4']])).length === 0 && (await store.queryAll('quizAttempts', [['matchId', 'EQUAL', 'M4']])).length === 0);

// הטבלה העונתית והתחרויות - חישוב עצמאי מהתוצאות מול מה שהשרת כתב. יום הנעילה בישראל: M1 21.12, M2 28.12, M3 3.1
async function expected() {
  const rows = (await store.queryAll('quizResults')).map((d) => d.data);
  const day = { M1: '2026-12-21', M2: '2026-12-28', M3: '2027-01-03' };
  const sum = (filter) => { const acc = {}; for (const x of rows.filter(filter)) { const o = (acc[x.uid] ||= { uid: x.uid, total: 0, perfects: 0, time: 0, played: 0 }); o.total += x.points; o.perfects += x.perfect ? 1 : 0; o.time += x.time; o.played++; } return E.rankRows(Object.values(acc)); };
  const cs = Object.fromEntries((await store.queryAll('quizContests')).map((d) => [d.id, sum((x) => day[x.matchId] >= d.data.from && day[x.matchId] <= d.data.to)]));
  const mon = { M1: '2026-12', M2: '2026-12', M3: '2027-01' };
  return { season: sum(() => true), before: sum((x) => x.matchId !== 'M3'), cs, dec: sum((x) => mon[x.matchId] === '2026-12'), jan: sum((x) => mon[x.matchId] === '2027-01') };
}
const tbl = async (id) => (await doc('quizContestTables/' + id)).top.map((r) => [r.uid, r.total, r.pos]);
const exT = (ex, id) => ex.cs[id].map((r) => [r.uid, r.total, r.pos]);
let ex = await expected(), stS = await doc('quizStandings/s1');
eq('טבלה עונתית = סכום 3 המחזורים', stS.top.map((r) => [r.uid, r.total, r.pos]), ex.season.map((r) => [r.uid, r.total, r.pos]));
// §928 השינוי = מול הטבלה בלי המחזור האחרון (M3). מי שלא היה בה - null
const mvOf = (ex) => ex.season.map((r) => { const b = ex.before.find((x) => x.uid === r.uid); return [r.uid, b ? b.pos - r.pos : null]; });
const meMv = (ex) => Promise.all(ex.season.map(async (r) => [r.uid, (await doc(`quizMe/s1_${r.uid}`)).change]));
eq('שינוי מקום מהמחזור הקודם בטבלה העונתית', await meMv(ex), mvOf(ex));
const mt = async (m) => (await doc('quizStandings/s1_' + m)).top.map((r) => [r.uid, r.total, r.pos]);
eq('טבלה חודשית קבועה - דצמבר (M1+M2)', await mt('2026-12'), ex.dec.map((r) => [r.uid, r.total, r.pos]));
eq('טבלה חודשית קבועה - ינואר (M3)', await mt('2027-01'), ex.jan.map((r) => [r.uid, r.total, r.pos]));
eq('טבלה חודשית: המחזורים שנספרו', (await doc('quizStandings/s1_2026-12')).matchIds, ['M1', 'M2']);
ok('טבלה חודשית בלי פרס', !('prize' in (await doc('quizStandings/s1_2026-12'))));
ok('טבלה חודשית גלויה לבודק', (await F.getDoc(F.doc(fan('U5'), 'quizStandings/s1_2027-01'))).exists());
const me1 = await doc('quizMe/s1_U1');
ok('quizMe: חודש המחזור האחרון ומקום בו', me1.month === '2027-01' && me1.monthPos === ex.jan.find((r) => r.uid === 'U1').pos, me1);
const tA = await F.getDoc(F.doc(fan('U1'), 'quizContestTables/A'));
ok('תחרות "החודש הראשון" עם פרס: גלויה, עם השם והפרס', tA.data().name === 'החודש הראשון' && tA.data().prize === '100 ₪ בחנות של מכבי');
eq('תחרות "החודש הראשון" = הטבלה החודשית של דצמבר', (await tbl('A')), await mt('2026-12'));
eq('תחרות A (דצמבר): M1+M2', await tbl('A'), exT(ex, 'A'));
eq('תחרות A: המחזורים שנספרו', (await doc('quizContestTables/A')).matchIds, ['M1', 'M2']);
eq('תחרות C שנגמרה באמצע (עד 21.12): רק M1', (await doc('quizContestTables/C')).matchIds, ['M1']);
eq('תחרות C: הטבלה', await tbl('C'), exT(ex, 'C'));
eq('תחרות B החופפת (25.12-10.1): M2+M3', (await doc('quizContestTables/B')).matchIds, ['M2', 'M3']);
eq('תחרות B: הטבלה', await tbl('B'), exT(ex, 'B'));
ok('U3 בתחרות B, לא בתחרות C', (await doc('quizMe/s1_U3')).contests.some((c) => c.id === 'B') && !(await doc('quizMe/s1_U3')).contests.some((c) => c.id === 'C'), (await doc('quizMe/s1_U3')).contests);
ok('טבלת תחרות גלויה לבודק אחרי הפרסום', (await F.getDoc(F.doc(fan('U1'), 'quizContestTables/B'))).exists());
// עריכת תאריכים: C מתארכת עד 28.12 - מחושבת מחדש מיד
r = await admin({ action: 'contest', contest: { id: 'C', name: 'קצרה', from: '2026-12-01', to: '2026-12-28' } }, '2027-01-03T21:00Z');
ok('עריכת תחרות: חושבה מחדש מיד', r.status === 200 && r.body.tables?.C?.quizzes === 2, r.body);
ex = await expected();
eq('אחרי עריכה: C = M1+M2', await tbl('C'), exT(ex, 'C'));
const me3 = await doc('quizMe/s1_U3');
ok('מחזור מוחמץ: U3 שיחק 2 מ-3, בלי עונש', me3.played === 2 && me3.total === 6 + 10, me3);

// פסילה במחזור 1 אחרי הפרסום: חישוב מחדש בלי כפל
const before = stS.top.map((r) => [r.uid, r.total]);
const vq = QUIZ.M1.find((q) => q.type === 'order').id;
r = await admin({ action: 'void', matchId: 'M1', qid: vq, reason: 'התשובה שנויה במחלוקת' }, '2027-01-04T10:00Z');
ok('פסילה אחרי פרסום: חושב מחדש מיד', r.status === 200 && r.body.recalc?.run === 2, r.body);
ok('פסילה בלי סיבה נדחית', (await admin({ action: 'void', matchId: 'M1', qid: vq }, '2027-01-04T10:00Z')).status === 400);
ok('פסילה כפולה לא מחשבת שוב', (await admin({ action: 'void', matchId: 'M1', qid: vq, reason: 'שוב' }, '2027-01-04T10:01Z')).body.already === true);
const res1b = Object.fromEntries((await store.queryAll('quizResults', [['matchId', 'EQUAL', 'M1']])).map((d) => [d.data.uid, d.data]));
ok('אחרי פסילה: U6 (התחיל, ענה 0) מקבל 2', res1b.U6.points === 2, res1b.U6);
ok('אחרי פסילה: U1 נשאר 10 (לא 12)', res1b.U1.points === 10);
ok('אחרי פסילה: מי שטעה בה ועבר את השאר - מושלם', Object.values(res1b).every((x) => x.points <= 10));
ex = await expected(); stS = await doc('quizStandings/s1');
eq('אחרי פסילה: הטבלה העונתית = סכום מאפס (בלי כפל)', stS.top.map((r) => [r.uid, r.total, r.pos]), ex.season.map((r) => [r.uid, r.total, r.pos]));
eq('תיקון של מחזור ישן: השינוי עדיין מול המחזור הקודם לאחרון', await meMv(ex), mvOf(ex));
eq('פסילה בתוך תחרות: A עודכנה', await tbl('A'), exT(ex, 'A'));
eq('פסילה בתוך תחרות: C עודכנה', await tbl('C'), exT(ex, 'C'));
eq('פסילה מחוץ לתחרות: B לא השתנתה', await tbl('B'), exT(ex, 'B'));
eq('פסילה: הטבלה החודשית של דצמבר עודכנה', await mt('2026-12'), ex.dec.map((r) => [r.uid, r.total, r.pos]));
eq('פסילה: הטבלה החודשית של ינואר לא השתנתה', await mt('2027-01'), ex.jan.map((r) => [r.uid, r.total, r.pos]));
ok('פסילה: טבלת המחזור M1 עודכנה (U6 = 2)', (await doc('quizRoundTables/M1')).top.find((x) => x.uid === 'U6').total === 2);
ok('אחרי פסילה: U6 עלה בטבלת A', (await doc('quizContestTables/A')).top.find((x) => x.uid === 'U6').total === 2);
ok('אחרי פסילה: הסכום העונתי גדל רק במה שהפסילה הוסיפה', before.reduce((s, [, t]) => s + t, 0) < stS.top.reduce((s, r) => s + r.total, 0));
// חישוב מחדש שנופל באמצע - ה-cron משלים, ושוב בלי כפל
await store.commit([{ path: 'quizJobs/recalc_M2', data: { type: 'recalc', matchId: 'M2', state: 'todo', by: 'test', at: T('2027-01-04T11:00Z') } }]);
failMatch = 'quizReveal/M2';
await cron('2027-01-04T11:00Z');
ok('חישוב מחדש שנפל נשאר בתור', (await doc('quizJobs/recalc_M2')).state === 'todo');
await cron('2027-01-04T11:05Z');
ex = await expected(); stS = await doc('quizStandings/s1');
ok('ה-cron השלים, והטבלה עדיין = סכום מאפס', (await doc('quizJobs/recalc_M2')).state === 'done' && JSON.stringify(stS.top.map((r) => [r.uid, r.total])) === JSON.stringify(ex.season.map((r) => [r.uid, r.total])));
ok('שתי ריצות חוזרות על אותו מחזור לא משנות את הסכום', stS.top.reduce((s, r) => s + r.total, 0) === ex.season.reduce((s, r) => s + r.total, 0));
eq('תחרות אחרי חישוב מחדש של M2: A = סכום מאפס', await tbl('A'), exT(ex, 'A'));
eq('תחרות אחרי חישוב מחדש של M2: B = סכום מאפס', await tbl('B'), exT(ex, 'B'));

section('ח. מתג הכיבוי ומחיקת חשבון');
await store.commit([{ path: 'settings/quiz', data: { enabled: false }, merge: true }]);
ok('כבוי: אוהד לא יכול לפעול', (await user('U1', { action: 'state' }, '2027-01-05T10:00Z')).body.error === 'closed');
ok('כבוי: ה-cron לא עושה כלום', (await cron('2027-01-05T10:00Z')).off === true);
await denied('כבוי: גם quizzes סגור לבודקים', F.getDoc(F.doc(fan('U1'), 'quizzes/M1')));
const { purgeQuizPlayer } = await import('../../predictions/src/quiz/index.mjs');
await purgeQuizPlayer(store, 'U8');
ok('מחיקת חשבון: אין שאריות', !(await doc('quizProfiles/U8')) && !(await store.queryAll('quizResults', [['uid', 'EQUAL', 'U8']])).length && !(await store.queryAll('quizAttempts', [['uid', 'EQUAL', 'U8']])).length);

console.log(`\n${pass} עברו, ${fail} נכשלו`);
await env.cleanup();
process.exit(fail ? 1 : 0);
