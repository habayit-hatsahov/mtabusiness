// §915 משוב מהאוהדים - "איך היה החידון?" / "איך היה הניחוש?". הרצה: sh tests/quiz/run.sh
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore } from '../../predictions/src/server/store.mjs';
import { quizUserAction } from '../../predictions/src/quiz/server.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '..', '..');
const pkg = existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG;
const require = createRequire(pkg);
const { initializeTestEnvironment, assertFails } = require('@firebase/rules-unit-testing');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400)); } };
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b });
console.log('\n── משוב מהאוהדים');

const RULES = readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: RULES } });
await env.clearFirestore();
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
const NOW = '2026-12-20T10:00:00.000Z', LOCK = '2026-12-21T14:00:00.000Z';
const M = 'm20261221_aaaa', P = 'm20261210_pppp';
const pred = (mid, u) => ({ path: `predictions/${mid}_${u}`, data: { uid: u, matchId: mid, dir: 'W' } });
await store.commitAll([
  { path: 'settings/quiz', data: { enabled: true, testersOnly: false, seasonId: '2026-27' } },
  ...['U', 'V', 'W', 'X'].flatMap((u) => [{ path: `members/${u}`, data: { status: 'approved', birthDate: '1990-01-01' } }, { path: `quizProfiles/${u}`, data: { uid: u, nickname: 'אוהד ' + u, terms: 'quiz-v1', joinedAt: new Date('2026-12-01') } }]),
  { path: `quizzes/${M}`, data: { matchId: M, seasonId: '2026-27', status: 'open', lockAt: new Date(LOCK), kickoff: new Date('2026-12-21T18:30:00Z') } },
  { path: `quizzes/${P}`, data: { matchId: P, seasonId: '2026-27', status: 'published', lockAt: new Date('2026-12-10T14:00:00Z') } },
  { path: `quizAttempts/${M}_U`, data: { matchId: M, uid: 'U', done: true, idx: 5, order: ['a', 'b', 'c', 'd', 'e'], q: {} } },
  { path: `quizAttempts/${M}_V`, data: { matchId: M, uid: 'V', idx: 1, order: ['a', 'b', 'c', 'd', 'e'], q: { a: {} } } },
  { path: `quizAttempts/${P}_U`, data: { matchId: P, uid: 'U', done: true, idx: 5, order: ['a'], q: {} } },
  { path: `predMatches/${M}`, data: { id: M, status: 'open' } }, { path: `predMatches/${P}`, data: { id: P, status: 'published' } },
  pred(M, 'U'), pred(P, 'U'),                                   // U: מחזור קודם אחד → במחזור הזה לא מוצע
  pred(M, 'W'),                                                  // W: המחזור הראשון → מוצע
  pred('m20261101_a', 'X'), pred('m20261110_b', 'X'), pred('m20261120_c', 'X'), pred(M, 'X'), pred('m20261230_z', 'X'), // X: 3 קודמים → מוצע (העתידי לא נספר)
]);
const act = (uid, body, now = NOW) => quizUserAction(store, uid, body, now);
const err = async (p) => { try { await p; return null; } catch (e) { return e.code || e.message; } };

eq('מצב התחלתי של W: אין משוב, הניחוש מוצע (מחזור ראשון)', await act('W', { action: 'fbState', matchId: M }).then((r) => [r.q, r.p, r.pOffer]), [null, null, true]);
eq('U: מחזור אחד קודם → הניחוש לא מוצע במחזור הזה', (await act('U', { action: 'fbState', matchId: M })).pOffer, false);
eq('X: שלושה מחזורים קודמים → מוצע שוב (מחזור עתידי לא נספר)', (await act('X', { action: 'fbState', matchId: M })).pOffer, true);

const r1 = await act('U', { action: 'feedback', game: 'q', matchId: M, stars: 4, text: '  שאלת התמונה הייתה מעולה\r\nעוד כאלה  ' });
eq('U שלח משוב על החידון', [r1.ok, r1.stars, r1.text], [true, 4, 'שאלת התמונה הייתה מעולה\nעוד כאלה']);
const d1 = (await store.get(`ylFeedback/q_${M}_U`))?.data;
ok('נשמר ב-ylFeedback/q_{match}_{uid}', d1?.stars === 4 && d1.game === 'q' && d1.uid === 'U' && d1.matchId === M, d1);
await act('U', { action: 'feedback', game: 'q', matchId: M, stars: 5, text: '' }, '2026-12-20T11:00:00.000Z');
const d2 = (await store.get(`ylFeedback/q_${M}_U`))?.data;
ok('שליחה חוזרת מעדכנת את אותו משוב (אחד לאוהד), firstAt נשמר', d2?.stars === 5 && d2.text === '' && +new Date(d2.firstAt) === +new Date(d1.firstAt) && +new Date(d2.at) > +new Date(d1.at), d2);
eq('fbState מחזיר את המשוב השמור', (await act('U', { action: 'fbState', matchId: M })).q, { stars: 5, text: '' });

eq('V לא סיים את החידון → עוד אי אפשר', await err(act('V', { action: 'feedback', game: 'q', matchId: M, stars: 3 })), 'not_done');
eq('אחרי פרסום התוצאות - סגור (חידון)', await err(act('U', { action: 'feedback', game: 'q', matchId: P, stars: 3 })), 'closed');
eq('אחרי פרסום התוצאות - סגור (ניחוש)', await err(act('U', { action: 'feedback', game: 'p', matchId: P, stars: 3 })), 'closed');
for (const s of [0, 6, 2.5, '3', null]) eq(`כוכבים לא תקינים (${JSON.stringify(s)})`, await err(act('U', { action: 'feedback', game: 'q', matchId: M, stars: s })), 'bad_value');
eq('טקסט ארוך מ-500', await err(act('U', { action: 'feedback', game: 'q', matchId: M, stars: 3, text: 'א'.repeat(501) })), 'bad_value');
eq('משחק לא מוכר', await err(act('U', { action: 'feedback', game: 'x', matchId: M, stars: 3 })), 'bad_request');
eq('מזהה משחק לא תקין', await err(act('U', { action: 'feedback', game: 'q', matchId: '../x', stars: 3 })), 'bad_request');

eq('W ניחש → משוב על הניחוש נשמר', (await act('W', { action: 'feedback', game: 'p', matchId: M, stars: 3, text: 'קצר וטוב' })).ok, true);
eq('V לא ניחש → אי אפשר משוב על הניחוש', await err(act('V', { action: 'feedback', game: 'p', matchId: M, stars: 3 })), 'not_done');
await store.commit([{ path: `predMatches/${M}`, data: { status: 'pending' }, merge: true }]);
eq('תוצאה הוזנה ועוד לא פורסמה (pending) - עדיין פתוח', (await act('W', { action: 'feedback', game: 'p', matchId: M, stars: 4 })).ok, true);

await store.commit([{ path: 'members/W', data: { status: 'pending' }, merge: true }]);
eq('חבר שלא מאושר - לא', await err(act('W', { action: 'feedback', game: 'p', matchId: M, stars: 4 })), 'not_approved');

// החוקים: אף אחד לא קורא או כותב ylFeedback מהדפדפן
const u = env.authenticatedContext('U').firestore();
await assertFails(u.doc(`ylFeedback/q_${M}_U`).get()).then(() => ok('אוהד לא קורא משוב (גם לא שלו) מהדפדפן', true), (e) => ok('קריאה נחסמה', false, e.message));
await assertFails(u.doc(`ylFeedback/q_${M}_U`).set({ stars: 5 })).then(() => ok('אוהד לא כותב משוב ישירות', true), (e) => ok('כתיבה נחסמה', false, e.message));

await env.cleanup();
console.log(`\n${pass} עברו, ${fail} נכשלו`); process.exit(fail ? 1 : 0);
