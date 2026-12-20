// §910 תזכורת אחת לשני המשחקים (רמי 17.12): מי שסיים את המבחן - על הניחוש, מי שסיים את הניחוש - על המבחן, מי שלא את שניהם - על שניהם.
// והזמן: המוקדם מבין התזכורת של הניחוש ו-4 שעות לפני שהמבחן נסגר.
// הרצה: sh tests/quiz/run.sh  (באותו אמולטור - מנקה בהתחלה)
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore } from '../../predictions/src/server/store.mjs';
import { runPredictions, comboText, remindTime, reminderAt } from '../../predictions/src/server/cron.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '..', '..');
const pkg = existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG;
const require = createRequire(pkg);
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400)); } };
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b });
const section = (s) => console.log('\n── ' + s);

const M = { id: 'M', seasonId: 's27', opponent: 'חיפלה', kickoff: '2026-12-21T18:30:00.000Z', lockAt: '2026-12-21T18:30:00.000Z', openedAt: '2026-12-15T10:00:00.000Z', status: 'open' };

section('א. הטקסטים');
const sun = '2026-12-20T18:00:00.000Z';
eq('שניהם, נסגרים בשעות שונות', comboText({ match: M, pTodo: true, qTodo: true, qLock: '2026-12-21T14:00:00.000Z', now: sun }),
  { title: '2 אתגרים מחכים לך לקראת המשחק נגד חיפלה', body: 'חידון המכביסטים נסגר מחר ב-16:00, הניחוש הצהוב מחר ב-20:30.' });
eq('שניהם, נסגרים יחד', comboText({ match: M, pTodo: true, qTodo: true, qLock: M.lockAt, now: sun }).body, 'הניחוש הצהוב וחידון המכביסטים נסגרים מחר ב-20:30.');
eq('רק המבחן', comboText({ match: M, pTodo: false, qTodo: true, qLock: '2026-12-21T14:00:00.000Z', now: sun }),
  { title: 'נשאר לך חידון המכביסטים לקראת המשחק נגד חיפלה', body: 'הניחוש שלך נשמר. 5 שאלות, שעון לכל שאלה – נסגר מחר ב-16:00.' });

section('ב. מתי');
eq('בלי מבחן: כמו קודם', remindTime(M, null), reminderAt(M));
eq('מבחן ב-16:00 ביום המשחק: התזכורת של הניחוש מוקדמת יותר (ראשון 20:30)', new Date(remindTime(M, { lockAt: '2026-12-21T14:00:00.000Z' })).toISOString(), '2026-12-20T18:30:00.000Z');
eq('מבחן בחצות שלפני: 20:00 בערב שלפני', new Date(remindTime(M, { lockAt: '2026-12-20T22:00:00.000Z' })).toISOString(), '2026-12-20T18:00:00.000Z');

section('ג. גל התזכורות מול האמולטור');
const RULES = readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: RULES } });
await env.clearFirestore();
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
const FULL = { dir: 'H', m: 0, ht: 'x', cs: 'x', ast: 'x', sub1: 'x', subsc: 'x' };
// A: כלום · B: ניחש, במבחן ולא ענה · C: לא ניחש, סיים מבחן · D: סיים שניהם · E: ניחש, לא במבחן · F: ניחש חלקית, באמצע המבחן
const fans = { A: [null, false, null], B: [FULL, true, null], C: [null, true, { done: true, idx: 5, order: [1, 2, 3, 4, 5] }], D: [FULL, true, { done: true, idx: 5, order: [1, 2, 3, 4, 5] }], E: [FULL, false, null], F: [{ dir: 'H' }, true, { done: false, idx: 2, order: [1, 2, 3, 4, 5] }] };
await store.commitAll([
  { path: 'settings/predictions', data: { enabled: true, seasonId: 's27', autoOpen: false, autoPush: true } },
  { path: 'settings/quiz', data: { enabled: true, testersOnly: false, seasonId: '2026-27' } },
  { path: 'predMatches/M', data: M },
  { path: 'quizzes/M', data: { matchId: 'M', status: 'open', lockAt: '2026-12-21T14:00:00.000Z' } },
  ...Object.entries(fans).flatMap(([u, [p, inQ, a]]) => [
    { path: `members/${u}`, data: { status: 'approved', nativePushTokens: { t: 1 } } },
    { path: `gameProfiles/${u}`, data: { uid: u, nickname: u, pushOptIn: true } },
    ...(p ? [{ path: `predictions/M_${u}`, data: { uid: u, matchId: 'M', ...p } }] : []),
    ...(inQ ? [{ path: `quizProfiles/${u}`, data: { uid: u, nickname: u } }] : []),
    ...(a ? [{ path: `quizAttempts/M_${u}`, data: { uid: u, matchId: 'M', ...a } }] : []),
  ]),
]);
const sent = {};
const deps = { sendPush: async (uid, t, m) => { sent[uid] = m; return { sent: 1 }; }, alertAdmins: async () => {} };
// §934 (רמי): בלי autoPush בהגדרות (או כבוי) - שום פוש, שום פריט בתיבה, והתזכורת לא מסומנת כבוצעה
for (const v of [null, false]) {
  await store.commit([{ path: 'settings/predictions', data: { enabled: true, seasonId: 's27', autoOpen: false, resultsPush: true, ...(v === null ? {} : { autoPush: v }) } }]);
  const r = await runPredictions(store, deps, '2026-12-20T18:31:00.000Z');
  eq(`פושים אוטומטיים ${v === null ? 'בלי הגדרה' : 'כבויים'}: לא נשלח כלום`, [Object.keys(sent), r.did.some((x) => x.step === 'remind'), r.errors], [[], false, []]);
}
await store.commit([{ path: 'settings/predictions', data: { enabled: true, seasonId: 's27', autoOpen: false, autoPush: true } }]);
await runPredictions(store, deps, '2026-12-20T18:00:00.000Z');
eq('לפני הזמן (ראשון 20:00): לא נשלח כלום', Object.keys(sent), []);
await runPredictions(store, deps, '2026-12-20T18:31:00.000Z');
eq('A (כלום) - על שניהם', sent.A?.title, '2 אתגרים מחכים לך לקראת המשחק נגד חיפלה');
eq('B (ניחש, לא ענה) - על המבחן', sent.B?.title, 'נשאר לך חידון המכביסטים לקראת המשחק נגד חיפלה');
eq('C (סיים מבחן) - על הניחוש, הנוסח הקיים', sent.C?.title, 'עוד לא ניחשת מול חיפלה');
ok('D (סיים שניהם) - לא נשלח', !sent.D, sent.D);
eq('E (ניחש, לא במבחן) - הזמנה למבחן', sent.E?.title, 'נשאר לך חידון המכביסטים לקראת המשחק נגד חיפלה');
eq('F (ניחש חלקית, באמצע המבחן) - על שניהם', sent.F?.title, '2 אתגרים מחכים לך לקראת המשחק נגד חיפלה');
const inbox = (await store.get('members/A/inbox/pred_M_remind_' + Math.floor(Date.parse(M.lockAt) / 60000)))?.data;
eq('בתיבה: הקישור פותח את Yellow League', inbox?.link, '/home.html?pred=yl');
const inboxC = (await store.get('members/C/inbox/pred_M_remind_' + Math.floor(Date.parse(M.lockAt) / 60000)))?.data;
eq('מי שחסר לו רק הניחוש - הקישור הקיים', inboxC?.link, '/home.html?pred=1');
for (const k of Object.keys(sent)) delete sent[k];
await runPredictions(store, deps, '2026-12-21T10:00:00.000Z');
eq('הרצה נוספת: אף אחד לא מקבל פעמיים', Object.keys(sent), []);

section('ד. מבחן כבוי - חוזר בדיוק להתנהגות הקודמת');
await env.clearFirestore();
await store.commitAll([
  { path: 'settings/predictions', data: { enabled: true, seasonId: 's27', autoOpen: false, autoPush: true } },
  { path: 'settings/quiz', data: { enabled: false } },
  { path: 'predMatches/M', data: M },
  { path: 'quizzes/M', data: { matchId: 'M', status: 'open', lockAt: '2026-12-21T14:00:00.000Z' } },
  ...['A', 'D'].flatMap((u) => [{ path: `members/${u}`, data: { status: 'approved', nativePushTokens: { t: 1 } } }, { path: `gameProfiles/${u}`, data: { uid: u, nickname: u, pushOptIn: true } }]),
  { path: 'predictions/M_D', data: { uid: 'D', matchId: 'M', ...FULL } },
]);
await runPredictions(store, deps, '2026-12-20T18:31:00.000Z');
eq('A - רק הניחוש', sent.A?.title, 'עוד לא ניחשת מול חיפלה');
ok('D (ניחש) - לא נשלח', !sent.D, sent.D);

await env.cleanup();
console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
