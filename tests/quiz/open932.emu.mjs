// §932 (רמי): הניחוש והחידון של המחזור הבא נפתחים יחד, כשעה אחרי סיום המשחק. הרצה: sh tests/quiz/run.sh
import { createRequire } from 'node:module';
import { createStore } from '../../predictions/src/server/store.mjs';
import { runPredictions } from '../../predictions/src/server/cron.mjs';
import { handlePredictions } from '../../predictions/src/server/index.mjs';
import { runQuiz } from '../../predictions/src/quiz/index.mjs';
import { _clearCache } from '../../predictions/src/quiz/server.mjs';
const { initializeTestEnvironment } = createRequire(process.env.QUIZ_TESTS_PKG)('@firebase/rules-unit-testing');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone' });
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
let fail = 0; const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fail++; console.log(`  ${ok ? '✓' : '✗'} ${n}${ok ? '' : ` → ${JSON.stringify(a)}`}`); };
const D = { sendPush: async () => ({ sent: 0 }), alertAdmins: async () => {} };
const K = '2026-12-21T18:30:00.000Z', K2 = '2026-12-24T18:30:00.000Z';
const qs = JSON.stringify([1, 2, 3, 4, 5].map((i) => ({ id: 'q' + i, type: 'mc', text: 'מי?', options: ['א', 'ב', 'ג'], answer: 1 })));
async function setup({ ready = true, quiz = 'approved', a = 'locked', predOn = true } = {}) {
  await env.clearFirestore(); _clearCache();
  const m = (id, k, x) => ({ path: `predMatches/${id}`, data: { id, seasonId: 's', opponent: 'חיפלה', competition: 'ליגת העל', home: true, stadium: 'בלומפילד', kickoff: k, lockAt: k, createdAt: '2026-12-01T10:00:00.000Z', squad: [], ...x } });
  await store.commitAll([
    { path: 'settings/predictions', data: { enabled: predOn, seasonId: 's' } }, { path: 'settings/quiz', data: { enabled: true, seasonId: 's' } },
    m('A', K, { status: a }), m('B', K2, { status: 'draft', ready }),
    { path: 'quizzes/B', data: { matchId: 'B', seasonId: 's', opponent: 'חיפלה', kickoff: K2, lockAt: '2026-12-23T22:00:00.000Z', count: 5, status: quiz, opensAt: '2026-12-20T10:00:00.000Z', approvedAt: '2026-12-20T10:00:00.000Z', voided: [], calcRun: 0 } },
    { path: 'quizSecrets/B', data: { matchId: 'B', questions: qs } },
  ]);
}
const tick = async (now) => { await runPredictions(store, D, now); await runQuiz(store, D, now); return [(await store.get('predMatches/B')).data.status, (await store.get('quizzes/B')).data.status]; };
console.log('\n── §932 הניחוש והחידון נפתחים יחד');
await setup(); eq('לפני המשחק - שניהם סגורים, גם כשהחידון מאושר', await tick('2026-12-21T12:00:00.000Z'), ['draft', 'approved']);
eq('2:55 שעות אחרי השריקה - עוד סגורים', await tick('2026-12-21T21:25:00.000Z'), ['draft', 'approved']);
eq('3 שעות אחרי השריקה - שניהם נפתחים באותה הרצה', await tick('2026-12-21T21:30:00.000Z'), ['open', 'open']);
await setup({ a: 'pending' }); eq('התוצאה הוזנה ועוד לא פורסמה - לא נפתח מוקדם', await tick('2026-12-21T20:40:00.000Z'), ['draft', 'approved']);
await setup({ a: 'published' }); eq('התוצאות פורסמו מוקדם - שניהם נפתחים מיד', await tick('2026-12-21T20:45:00.000Z'), ['open', 'open']);
await setup({ quiz: 'draft' }); eq('החידון לא אושר - הניחוש לא נתקע בגללו', await tick('2026-12-21T21:30:00.000Z'), ['open', 'draft']);
await store.commit([{ path: 'quizzes/B', data: { status: 'approved' }, merge: true }]); eq('אושר אחר כך - נפתח בהרצה הבאה', await tick('2026-12-21T22:00:00.000Z'), ['open', 'open']);
await setup({ ready: false }); eq('לא סומן "לפתוח לבד" - שניהם מחכים', await tick('2026-12-21T21:30:00.000Z'), ['draft', 'approved']);
await setup({ predOn: false }); eq('הניחוש כבוי - החידון נפתח לבד', (await tick('2026-12-21T21:30:00.000Z'))[1], 'open');
// §1061 (רמי: "תמיד זה הכלל"): השניים נפתחים באותה כתיבה, בלי לחכות ל-runQuiz
const both = async () => [(await store.get('predMatches/B')).data.status, (await store.get('quizzes/B')).data];
await setup(); await runPredictions(store, D, '2026-12-21T21:30:00.000Z');
{ const [p, q] = await both(); eq('§1061 פתיחה אוטומטית: החידון פתוח עוד לפני הריצה שלו', [p, q.status, q.openedAt, !!q.frozenHash, !!q.times], ['open', 'open', '2026-12-21T21:30:00.000Z', true, true]); }
await setup({ a: 'published' });
{ const r = await handlePredictions('/pred/admin', { idToken: 'ADMIN', action: 'transition', matchId: 'B', to: 'open' }, { ...D, store, limited: () => false, uidFromIdToken: async (t) => t, verifyAdmin: async (t) => t }, '2026-12-21T20:41:00.000Z'); const [p, q] = await both(); eq('§1061 פתיחה ידנית של המנהל: שניהם מיד', [r.status, p, q.status], [200, 'open', 'open']); }
await setup(); await store.commit([{ path: 'quizSecrets/B', data: { matchId: 'B', questions: '[]' } }]); await runPredictions(store, D, '2026-12-21T21:30:00.000Z');
{ const [p, q] = await both(); eq('§1061 חידון תקול לא עוצר את הניחוש', [p, q.status], ['open', 'approved']); }
await setup(); await store.commit([{ path: 'quizzes/Z', data: { matchId: 'Z', seasonId: 's', status: 'open', lockAt: '2026-12-22T22:00:00.000Z', kickoff: K2 } }]); await runPredictions(store, D, '2026-12-21T21:30:00.000Z');
{ const [p, q] = await both(); eq('§1061 חידון אחר עוד פתוח - מחכה לו, כמו קודם', [p, q.status], ['open', 'approved']); }
await env.cleanup(); console.log(fail ? `נכשלו ${fail}` : 'עבר'); process.exit(fail ? 1 : 0);
