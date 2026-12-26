// §976 מקורות חובה לאישור (ושני מקורות ל"ראשון"/"יחיד"/"שיא"), וזמנים שנחתמים בחידון בפתיחה. הרצה: sh tests/quiz/run.sh
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createStore } from '../../predictions/src/server/store.mjs';
import { handleQuiz } from '../../predictions/src/quiz/index.mjs';
import { _clearCache, runQuiz } from '../../predictions/src/quiz/server.mjs';
import { TIMES, LEGACY_TIMES, timesOf, sourceProblems, publicQuestion, scoreAttempt } from '../../predictions/src/quiz/engine.mjs';
import { parseText, toEngine, fromEngine, check } from '../../predictions/src/admin/quiz-text.mjs';
const { initializeTestEnvironment } = createRequire(process.env.QUIZ_TESTS_PKG)('@firebase/rules-unit-testing');
let fail = 0; const ok = (n, x, d) => { if (!x) fail++; console.log(`  ${x ? '✓' : '✗'} ${n}${x ? '' : ` → ${JSON.stringify(d)}`}`); };
const A = 'https://he.wikipedia.org/wiki/a', B = 'https://www.maccabipedia.co.il/b';

console.log('\n── §976 מקורות (מנוע)');
ok('בלי מקור', sourceProblems({ text: 'מי כבש?' })[0] === 'חסר קישור למקור');
ok('מקור רגיל מספיק', sourceProblems({ text: 'מי כבש?', source: A }).length === 0);
const first = { text: 'מי כבש את השער הראשון בניצחון הראשון בסמי עופר?', source: A };
ok('"הראשון" עם מקור אחד - חסר מקור שני', /מקור שני/.test(sourceProblems(first)[0] || ''));
ok('"הראשון" עם אותו מקור פעמיים - חסר', sourceProblems({ ...first, source2: A }).length === 1);
ok('"הראשון" עם שני מקורות שונים - עובר', sourceProblems({ ...first, source2: B }).length === 0);
for (const w of ['השחקן היחיד', 'שיא השערים', 'מעולם לא', 'בפעם הראשונה', 'לראשונה']) ok(`"${w}" דורש שני מקורות`, sourceProblems({ text: `שאלה על ${w}?`, source: A }).length === 1);

console.log('\n── §976 זמנים');
ok('§1040: הקלדה, רמזים וסידור 30, תמונה 22, תוצאה 20, בחירה ושנה 18', TIMES.typed === 30 && TIMES.hints === 30 && TIMES.score === 20 && TIMES.mc === 18 && TIMES.image === 22 && TIMES.order === 30 && TIMES.year === 18);
ok('חידון בלי חתימה = הזמנים הישנים', timesOf({}).typed === 18 && timesOf(null).score === 13);
ok('חידון חתום = מה שנחתם', timesOf({ times: { ...TIMES } }).typed === 30);
const qT = { id: 't', type: 'typed', text: 'מי?', accept: ['זהבי'], near: ['פרץ'], tests: { pos: [], neg: ['פרץ'] }, source: A };
ok('האוהד רואה את הזמן של החידון', publicQuestion(qT, 'u', timesOf({ times: { ...TIMES } })).time === 30 && publicQuestion(qT, 'u', timesOf({})).time === 18);
const t0 = Date.parse('2026-12-22T10:00:00Z'), at = (s) => new Date(t0 + s * 1000).toISOString();
const att = { q: { t: { shownAt: at(0), deadline: at(26), last: 'זהבי', lastAt: at(22), lockedAt: at(22) } } };
ok('הניקוד סופר זמן לפי החידון (22 שניות נספרות כשהתקרה 25)', scoreAttempt([qT], att, [], TIMES).time === 22000 && scoreAttempt([qT], att, [], LEGACY_TIMES).time === 18000);

console.log('\n── §976 הטופס בניהול');
const TXT = /const TXT = `([\s\S]*?)`;/.exec(readFileSync(new URL('./quizedit943.mjs', import.meta.url), 'utf8'))[1];
const fs = parseText(TXT);
ok('חידון רגיל עם מקור לכל שאלה - עובר', check(fs).ok, check(fs));
const f1 = JSON.parse(JSON.stringify(fs)); f1[4].text = 'מי כבש את השער הראשון בניצחון הראשון בסמי עופר?';
let c = check(f1); ok('שאלה על "הראשון" בלי מקור שני - חסום בטופס', !c.ok && c.err[4].some((e) => /מקור שני/.test(e)), c.err[4]);
f1[4].source2 = B; c = check(f1); ok('עם מקור שני - עובר', c.ok, c);
ok('המקור השני נשמר ונטען חזרה', fromEngine(toEngine(f1[4], 4)).source2 === B && !('source2' in toEngine(fs[0], 0)));
const pasted = parseText('מספר: 5\nרמה: 3\nסוג: הקלדה\nשאלה: מי כבש את השער הראשון?\nהתשובה הנכונה: ערן זהבי\nשמות קרובים שלא מתקבלים: פרץ\nהסבר: ★ רגע\nמקור: ' + A + '\nמקור שני: ' + B);
ok('הדבקה עם "מקור שני:" - שני הקישורים נכנסים', pasted[0].source === A && pasted[0].source2 === B, pasted[0]);

console.log('\n── §976 אישור ופתיחה מול השרת');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone' });
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
await env.clearFirestore(); _clearCache();
const NOW = '2026-12-22T10:00:00.000Z', K = '2026-12-27T18:00:00.000Z', deps = { store, verifyAdmin: async (t) => (t === 'admin' ? 'boss' : null), uidFromIdToken: async () => 'u1', limited: () => false };
const call = (body, now = NOW) => handleQuiz('/quiz/admin', { idToken: 'admin', ...body }, deps, now);
await store.commitAll([{ path: 'settings/quiz', data: { enabled: true, testersOnly: false, seasonId: 's' } }, { path: 'predMatches/C', data: { id: 'C', seasonId: 's', opponent: 'הפועל תל אביב', kickoff: K, lockAt: K, status: 'draft', home: false } }]);
const qs = fs.map(toEngine), noSrc = qs.map((q, i) => (i === 2 ? { ...q, source: '' } : q));
let r = await call({ action: 'upsert', matchId: 'C', questions: noSrc, lockAt: 'default' }); ok('טיוטה בלי מקור נשמרת (אפשר להשלים אחר כך)', r.body.status === 'draft', r);
r = await call({ action: 'approve', matchId: 'C' }); ok('אישור בלי מקור נחסם, עם מספר השאלה', r.status === 400 && /שאלה 3: חסר קישור למקור/.test(r.body.msg), r);
const strong = qs.map((q, i) => (i === 4 ? { ...q, text: 'מי כבש את השער הראשון בניצחון הראשון בסמי עופר?' } : q));
await call({ action: 'upsert', matchId: 'C', questions: strong, lockAt: 'default' });
r = await call({ action: 'approve', matchId: 'C' }); ok('"הראשון" עם מקור אחד - אישור נחסם', r.status === 400 && /שאלה 5: .*מקור שני/.test(r.body.msg), r);
await call({ action: 'upsert', matchId: 'C', questions: strong.map((q, i) => (i === 4 ? { ...q, source2: B } : q)), lockAt: 'default' });
r = await call({ action: 'approve', matchId: 'C' }); ok('עם שני מקורות - מאושר', r.body.status === 'approved', r);
r = await call({ action: 'upsert', matchId: 'C', questions: qs.map((q) => ({ ...q, source2: 'לא קישור' })), lockAt: 'default' }); ok('מקור שני שאינו קישור - נדחה בשמירה', r.status === 400, r);
await runQuiz(store, {}, '2026-12-22T10:05:00.000Z');
const z = (await store.get('quizzes/C')).data;
ok('בפתיחה: החידון נפתח והזמנים החדשים נחתמו בו', z.status === 'open' && z.times?.typed === 30 && z.times?.score === 20 && timesOf(z).hints === 30, z);

await env.cleanup(); console.log(fail ? `נכשלו ${fail}` : 'עבר'); process.exit(fail ? 1 : 0);
