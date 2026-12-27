// §1047 (רמי): נעילה לפני השריקה לשני האתגרים (באר שבע: 19:00, השריקה ב-20:30). הרצה: node tests/all.mjs lock1047
import { createRequire } from 'node:module';
import { createStore } from '../../predictions/src/server/store.mjs';
import { runPredictions, lockText } from '../../predictions/src/server/cron.mjs';
import { adminAction } from '../../predictions/src/server/admin.mjs';
import { runQuiz } from '../../predictions/src/quiz/index.mjs';
import { _clearCache } from '../../predictions/src/quiz/server.mjs';
import { createPredClient } from '../../predictions/src/client/pred-client.mjs';
const { initializeTestEnvironment } = createRequire(process.env.QUIZ_TESTS_PKG)('@firebase/rules-unit-testing');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone' });
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
let fail = 0; const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fail++; console.log(`  ${ok ? '✓' : '✗'} ${n}${ok ? '' : ` → ${JSON.stringify(a)}`}`); };
const D = { sendPush: async () => ({ sent: 0 }), alertAdmins: async () => {} };
const K = '2026-12-27T18:00:00.000Z', K2 = '2026-12-30T18:30:00.000Z', L2 = '2026-12-30T17:00:00.000Z', K3 = '2027-01-04T18:30:00.000Z';
const squad = Array.from({ length: 12 }, (_, i) => 'שחקן ' + i);
const qs = JSON.stringify([1, 2, 3, 4, 5].map((i) => ({ id: 'q' + i, type: 'mc', text: 'מי?', options: ['א', 'ב', 'ג'], answer: 1 })));
await env.clearFirestore(); _clearCache();
const m = (id, k, x) => ({ path: `predMatches/${id}`, data: { id, seasonId: 's', opponent: 'הפועל באר שבע', competition: 'ליגת העל', home: true, stadium: null, kickoff: k, lockAt: k, createdAt: '2026-12-01T10:00:00.000Z', squad, bonusQ: null, scoringRun: 0, ...x } });
await store.commitAll([
  { path: 'settings/predictions', data: { enabled: true, seasonId: 's' } }, { path: 'settings/quiz', data: { enabled: true, seasonId: 's' } },
  { path: 'gameProfiles/u1', data: { nickname: 'א' } }, { path: 'members/u1', data: { status: 'approved' } },
  m('A', K, { status: 'locked' }), m('B', K2, { status: 'draft', ready: true, lockAt: L2 }), m('C', K3, { status: 'draft', ready: true }),
  { path: 'quizzes/B', data: { matchId: 'B', seasonId: 's', opponent: 'הפועל באר שבע', kickoff: K2, lockAt: L2, lockCustom: true, count: 5, status: 'approved', opensAt: '2026-12-27T09:00:00.000Z', approvedAt: '2026-12-27T09:00:00.000Z', voided: [], calcRun: 0 } },
  { path: 'quizSecrets/B', data: { matchId: 'B', questions: qs } },
]);
const get = async (p) => (await store.get(p))?.data;
const tick = async (now) => { await runPredictions(store, D, now); await runQuiz(store, D, now); return [(await get('predMatches/B')).status, (await get('quizzes/B')).status, (await get('predMatches/C')).status]; };

console.log('\n── §1047 מרכז הניהול: שמירת הטופס לא מוחקת את שעת הנעילה');
const upd = (patch, now = '2026-12-27T12:00:00.000Z') => adminAction(store, 'admin', { action: 'update', matchId: 'B', patch }, now);
await upd({ kickoff: K2, bonusQ: { text: 'יהיה פנדל?', options: ['כן', 'לא'] } });
eq('הוסיפו שאלת בונוס, אותו מועד - הנעילה נשארת 19:00', [Date.parse((await get('predMatches/B')).lockAt), (await get('predMatches/B')).bonusQ.text], [Date.parse(L2), 'יהיה פנדל?']);
await upd({ kickoff: '2026-12-30T19:00:00.000Z' });
eq('המועד השתנה - הנעילה זזה איתו, כמו תמיד', Date.parse((await get('predMatches/B')).lockAt), Date.parse('2026-12-30T19:00:00.000Z'));
await store.commit([{ path: 'predMatches/B', data: { kickoff: K2, lockAt: L2 }, merge: true }]);

console.log('\n── §1047 השרת');
eq('שניהם נפתחים 3 שעות אחרי שריקת הדרבי', await tick('2026-12-27T21:00:00.000Z'), ['open', 'open', 'draft']);
eq('ההודעה באפליקציה אומרת עד מתי', (await get('members/u1/inbox/pred_B_open'))?.text, 'אפשר לנחש ולשנות עד יום רביעי 30.12 ב-19:00.');
eq('הנוסח של שעת הנעילה', lockText(L2), 'עד יום רביעי 30.12 ב-19:00');
eq('18:55 - שניהם פתוחים', await tick('2026-12-30T16:55:00.000Z'), ['open', 'open', 'draft']);
eq('19:00 - שניהם ננעלים, והמחזור הבא לא נפתח', await tick('2026-12-30T17:00:00.000Z'), ['locked', 'locked', 'draft']);
eq('שעתיים אחרי הנעילה, המשחק באמצע - הבא עוד סגור', (await tick('2026-12-30T19:30:00.000Z'))[2], 'draft');
eq('3 שעות אחרי השריקה - הבא נפתח', (await tick('2026-12-30T21:30:00.000Z'))[2], 'open');

console.log('\n── §1047 הטלפון: בין הנעילה לשריקה רואים את המשחק שננעל, ולא את הקודם');
const rows = [{ id: 'A', seasonId: 's', status: 'published', kickoff: K, lockAt: K }, { id: 'B', seasonId: 's', status: 'open', kickoff: K2, lockAt: L2 }];
const F = { query: () => 0, collection: () => 0, where: () => 0, getDocs: async () => ({ docs: rows.map((r) => ({ id: r.id, data: () => r })) }) };
const near = async (t) => { const c = createPredClient(F, {}, 'u', { now: () => Date.parse(t) }), r = await c.nearMatches('s'), q = await c.currentMatch('s'); return [r.open?.id || null, r.last?.id || null, q.match.id, q.phase]; };
eq('18:59 - פתוח', await near('2026-12-30T16:59:00.000Z'), ['B', 'A', 'B', 'open']);
eq('19:01, לפני שהשרת עדכן', await near('2026-12-30T17:01:00.000Z'), [null, 'B', 'B', 'locked']);
rows[1].status = 'locked';
eq('19:10, אחרי שהשרת עדכן', await near('2026-12-30T17:10:00.000Z'), [null, 'B', 'B', 'locked']);
await env.cleanup(); console.log(fail ? `נכשלו ${fail}` : 'עבר'); process.exit(fail ? 1 : 0);
