// §912 Yellow League = הרשמה אחת לשני האתגרים (רמי 17.12: "אני לא רוצה שזה יקרה"). מי שבניחוש ולא בחידון - נרשם לבד ב-cron של החידון.
// הרצה: sh tests/quiz/run.sh  (באותו אמולטור - מנקה בהתחלה)
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore } from '../../predictions/src/server/store.mjs';
import { runQuiz } from '../../predictions/src/quiz/server.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '..', '..');
const pkg = existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG;
const require = createRequire(pkg);
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400)); } };
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b });
console.log('\n── השלמת ההרשמה לחידון');

const RULES = readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: RULES } });
await env.clearFirestore();
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
const NOW = '2026-12-17T19:00:00.000Z', ago = (min) => new Date(Date.parse(NOW) - min * 60000);
// [דקות מאז ההצטרפות לניחוש, כבר בחידון, סטטוס, תאריך לידה, אישור הורה, נפסל]
const F = {
  A: [10, false, 'approved', '1990-01-01'],          // נכשל בחידון לפני 10 דקות → נרשם
  B: [1, false, 'approved', '1990-01-01'],           // לפני דקה - הטלפון עוד מנסה → לא עכשיו
  C: [600, false, 'approved', '1990-01-01'],         // לפני 10 שעות - מחוץ לחלון
  D: [10, true, 'approved', '1990-01-01'],           // כבר בחידון - לא נוגעים
  E: [10, false, 'approved', '2011-03-01', true],    // בן 15 עם אישור הורה בניחוש → נרשם עם אישור
  G: [10, false, 'pending', '1990-01-01'],           // לא מאושר → לא נרשם
  H: [10, false, 'approved', '1990-01-01', false, true], // נפסל בניחוש → לא נרשם
  I: [10, false, 'approved', '2011-03-01'],          // בן 15 בלי אישור הורה → לא נרשם
};
await store.commitAll([
  { path: 'settings/quiz', data: { enabled: true, testersOnly: false, seasonId: '2026-27' } },
  ...Object.entries(F).flatMap(([u, [min, inQ, status, birthDate, parentOk, dq]]) => [
    { path: `members/${u}`, data: { status, birthDate } },
    { path: `gameProfiles/${u}`, data: { nickname: 'אוהד ' + u, pushOptIn: true, joinedAt: ago(min), ...(parentOk ? { parentOk: true } : {}), ...(dq ? { disqualified: true } : {}) } },
    ...(inQ ? [{ path: `quizProfiles/${u}`, data: { uid: u, nickname: 'שם אחר', terms: 'quiz-v1', joinedAt: ago(100) } }] : []),
  ]),
]);
const log = await runQuiz(store, {}, NOW);
const has = async (u) => (await store.get(`quizProfiles/${u}`))?.data || null;
const step = log.did.find((d) => d.step === 'league');
if (log.errors.length) console.log('ERR', JSON.stringify(log.errors));
eq('נרשמו 2 (A, E)', step?.added, 2);
ok('A נרשם עם אותו כינוי ותקנון החידון', (await has('A'))?.nickname === 'אוהד A' && (await has('A'))?.terms === 'quiz-v1', await has('A'));
ok('E נרשם עם אישור ההורה', (await has('E'))?.parentOk === true, await has('E'));
ok('B (לפני דקה) - עוד לא', !(await has('B')));
ok('C (לפני 10 שעות) - מחוץ לחלון', !(await has('C')));
eq('D - הכינוי בחידון לא נדרס', (await has('D'))?.nickname, 'שם אחר');
ok('G (לא מאושר) - לא נרשם', !(await has('G')));
ok('H (נפסל) - לא נרשם', !(await has('H')));
ok('I (בן 15 בלי אישור הורה) - לא נרשם', !(await has('I')));
ok('G ו-I מופיעים ככישלון ביומן', ['G', 'I'].every((u) => step?.failed?.some((x) => x.startsWith(u + ':'))), step);
const log2 = await runQuiz(store, {}, NOW);
eq('הרצה שנייה: לא נרשם אף אחד נוסף', log2.did.find((d) => d.step === 'league')?.added || 0, 0);
const log3 = await runQuiz(store, {}, new Date(Date.parse(NOW) + 3 * 60000).toISOString());
ok('B אחרי 4 דקות - נרשם', !!(await has('B')), log3.did);

await env.cleanup();
console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
