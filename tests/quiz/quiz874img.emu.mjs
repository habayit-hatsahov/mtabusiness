// §874 ליגת הידע - תמונות החידון: quizImages + כתובת חתומה שפגה עם השאלה + חשיפה רק אחרי הפרסום + סקריפט הטעינה.
// הרצה: sh tests/quiz/run.sh  (אחרי quiz873.emu.mjs, באותו אמולטור - מנקה בהתחלה)
import { createRequire } from 'node:module';
import { readFileSync, existsSync, mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore } from '../../predictions/src/server/store.mjs';
import { handleQuiz, runQuiz, serveQuizImage } from '../../predictions/src/quiz/index.mjs';
import { _clearCache } from '../../predictions/src/quiz/server.mjs';
import { TIMES } from '../../predictions/src/quiz/engine.mjs';
import * as E from '../../predictions/src/quiz/engine.mjs';
import * as I from '../../predictions/src/quiz/images.mjs';
import { readQuizFolder, loadQuizFolder } from '../../predictions/tools/quiz-load.mjs';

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
const denied = async (n, p) => { try { await p; ok(n, false, 'לא נדחה'); } catch (e) { ok(n, e.code === 'permission-denied', String(e)); } };

const QIMG = readFileSync(join(ROOT, 'predictions', 'bull-welcome.webp')), RIMG = readFileSync(join(ROOT, 'predictions', 'wreath-navy.webp'));
const idOf = async (b) => (await I.sha256(b)).slice(0, 16);
const QID = await idOf(QIMG), RID = await idOf(RIMG);

section('א. בלי אמולטור: סוג הקובץ, הפניות, אימות');
eq('webp לפי הבייטים', I.sniff(QIMG), 'image/webp');
eq('jpeg לפי הבייטים', I.sniff(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0])), 'image/jpeg');
eq('png לפי הבייטים', I.sniff(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0])), 'image/png');
eq('html עם סיומת תמונה נדחה', I.sniff(new TextEncoder().encode('<html><script>x</script>')), null);
const base5 = [
  { id: 'a1', source: 'https://example.org/s', type: 'mc', text: 'מי?', options: ['א', 'ב', 'ג', 'ד'], answer: 2 },
  { id: 'a2', source: 'https://example.org/s', type: 'image', text: 'מה בתמונה?', image: 'qimg:' + QID, revealImage: 'qimg:' + RID, options: ['שור', 'אריה', 'נשר'], answer: 0, explain: 'השור.' },
  { id: 'a3', source: 'https://example.org/s', type: 'year', text: 'שנה?', answer: 1906, range: [1900, 2030] },
  { id: 'a4', source: 'https://example.org/s', type: 'score', text: 'תוצאה?', answer: [6, 2] },
  { id: 'a5', source: 'https://example.org/s', type: 'order', text: 'סדרו', items: [{ id: 'x', t: '2013' }, { id: 'y', t: '2015' }, { id: 'z', t: '2016' }] },
];
ok('qimg:<16 hex> עובר אימות (שאלה + חשיפה)', E.validateQuestions(base5).length === 5);
const badQ = (n, patch) => { try { E.validateQuestions(base5.map((q) => (q.id === 'a2' ? { ...q, ...patch } : q))); ok(n, false, 'עבר'); } catch (e) { ok(n, e.code === 'bad_quiz', String(e)); } };
badQ('qimg קצר נדחה', { image: 'qimg:abc' });
badQ('qimg באותיות גדולות נדחה', { image: 'qimg:' + QID.toUpperCase() });
badQ('http (לא https) נדחה', { image: 'http://x.com/a.webp' });
badQ('חשיפה לא תקינה נדחית', { revealImage: 'qimg:zz' });
eq('הפניות התמונה בחידון', I.imageRefsOf(base5), [QID, RID]);
const pq = E.publicQuestion(base5[1], 'U1');
ok('לאוהד: בלי חשיפה, בלי תשובה', !JSON.stringify(pq).includes(RID) && pq.answer === undefined && pq.image === 'qimg:' + QID, pq);
ok('התמונה בתוך הטביעה: תמונה אחרת = טביעה אחרת', E.questionsHash(base5) !== E.questionsHash(base5.map((q) => (q.id === 'a2' ? { ...q, image: 'qimg:' + RID } : q))));

/* ═════════ ב. מול האמולטור ═════════ */
const RULES = readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: RULES } });
await env.clearFirestore(); _clearCache();
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
const KEY = 'test-img-key';
const D = { store, alertAdmins: async () => {}, uidFromIdToken: async (t) => { if (!t) throw new Error('x'); return t; }, verifyAdmin: async (t) => { if (t !== 'ADMIN') throw new Error('x'); return t; }, limited: () => false, imgKey: KEY };
const T = (s) => new Date(s).toISOString();
const user = (uid, b, now, d = D) => handleQuiz('/quiz/league', { idToken: uid, ...b }, d, T(now));
const admin = (b, now) => handleQuiz('/quiz/admin', { idToken: 'ADMIN', ...b }, D, T(now));
const doc = async (p) => (await store.get(p))?.data || null;
const serve = (path, nowMs, key = KEY) => serveQuizImage(store, key, new URL('http://x' + path).searchParams, nowMs);
await store.commitAll([
  { path: 'settings/quiz', data: { enabled: true, testersOnly: true, seasonId: 's1' } },
  { path: 'members/ADMIN', data: { status: 'approved', isAdmin: true } },
  ...['U1', 'U2'].flatMap((u) => [{ path: `members/${u}`, data: { status: 'approved', birthDate: '1990-01-01' } }, { path: `predTesters/${u}`, data: { by: 'test' } }]),
  ...[['M1', 'חיפה', '2026-12-21T19:00:00Z'], ['M2', 'באר שבע', '2026-12-27T18:30:00Z']].map(([id, opponent, k]) => ({ path: `predMatches/${id}`, data: { id, seasonId: 'test1', opponent, kickoff: T(k), lockAt: T(k), status: 'open' } })),
]);

section('ב. העלאה (מנהל) והחוקים');
let r = await admin({ action: 'image', data: QIMG.toString('base64') }, '2026-12-18T08:00Z');
ok('מנהל מעלה תמונה ← qimg:<sha256>', r.status === 200 && r.body.ref === 'qimg:' + QID && r.body.type === 'image/webp' && !r.body.existed, r.body);
r = await admin({ action: 'image', data: QIMG.toString('base64') }, '2026-12-18T08:01Z');
ok('אותה תמונה שוב = אותו מזהה, בלי כתיבה', r.body.ref === 'qimg:' + QID && r.body.existed === true, r.body);
ok('קובץ שאינו תמונה נדחה', (await admin({ action: 'image', data: Buffer.from('<svg onload=x>').toString('base64') }, '2026-12-18T08:02Z')).body.error === 'bad_image');
ok('תמונה מעל 600KB נדחית', (await admin({ action: 'image', data: Buffer.concat([QIMG, Buffer.alloc(620 * 1024)]).toString('base64') }, '2026-12-18T08:02Z')).body.error === 'bad_image');
ok('אוהד לא יכול להעלות', (await handleQuiz('/quiz/admin', { idToken: 'U1', action: 'image', data: QIMG.toString('base64') }, D, T('2026-12-18T08:02Z'))).status === 401);
const d0 = await doc(`quizImages/${QID}`);
ok('נשמר: sha מלא, סוג, גודל', d0.sha.startsWith(QID) && d0.type === 'image/webp' && d0.size === QIMG.length, { ...d0, b64: undefined });
await denied('אוהד לא קורא את quizImages (אין כלל = סגור)', F.getDoc(F.doc(env.authenticatedContext('U1').firestore(), `quizImages/${QID}`)));
await denied('אורח לא קורא את quizImages', F.getDoc(F.doc(env.unauthenticatedContext().firestore(), `quizImages/${QID}`)));
r = await admin({ action: 'upsert', matchId: 'M1', questions: base5 }, '2026-12-18T08:03Z');
ok('חידון עם תמונת חשיפה שלא הועלתה נדחה', r.status === 400 && /חסרה תמונה/.test(r.body.msg), r.body);

section('ג. סקריפט הטעינה (predictions/tools/quiz-load.mjs)');
const dir = mkdtempSync(join(tmpdir(), 'yzq-')); mkdirSync(join(dir, 'assets'));
writeFileSync(join(dir, 'engine-import.json'), JSON.stringify({ opponent: 'חיפה', questions: base5.map((q) => (q.id === 'a2' ? { ...q, image: 'https://PLACEHOLDER.example/a2.webp', revealImage: undefined } : q)) }));
writeFileSync(join(dir, 'assets', 'a2.webp'), QIMG); writeFileSync(join(dir, 'assets', 'a2-reveal.webp'), RIMG);
const rf = await readQuizFolder(dir);
ok('קורא את התיקייה: שאלה + חשיפה לפי שם הקובץ', rf.questions[1].image === 'qimg:' + QID && rf.questions[1].revealImage === 'qimg:' + RID, rf.questions[1]);
const ld = await loadQuizFolder(store, dir, 'M1', { by: 'ADMIN', now: T('2026-12-18T08:04Z') });
ok('טוען: 2 תמונות + טיוטה', ld.images.length === 2 && ld.quiz.status === 'draft' && ld.images[0].existed && !ld.images[1].existed, ld);
ok('השאלות נשמרו עם ההפניות', JSON.parse((await doc('quizSecrets/M1')).questions)[1].revealImage === 'qimg:' + RID);
const HAIFA = join(process.env.QUIZ_TESTS_PKG ? dirname(dirname(process.env.QUIZ_TESTS_PKG)) : ROOT, '_private', 'predictions', 'quiz-bank', 'haifa-2112');
if (existsSync(HAIFA)) {
  const h = await readQuizFolder(HAIFA), q4 = h.questions.find((q) => q.type === 'image');
  ok('חידון חיפה האמיתי: תקין, תמונה + חשיפה מ-assets', h.questions.length === 5 && /^qimg:/.test(q4.image) && /^qimg:/.test(q4.revealImage) && h.imgs.length === 2, h.imgs.map((x) => x.file));
} else console.log('  (חידון חיפה לא נמצא - דילוג)');

section('ד. משחק: כתובת חתומה שפגה עם השאלה');
ok('מנהל מאשר', (await admin({ action: 'approve', matchId: 'M1' }, '2026-12-18T08:05Z')).status === 200);
await runQuiz(store, D, T('2026-12-18T08:10Z'));
ok('נפתח', (await doc('quizzes/M1')).status === 'open');
await user('U1', { action: 'join', nickname: 'אלון', terms: 'quiz-v1' }, '2026-12-18T09:00Z');
await user('U2', { action: 'join', nickname: 'בני', terms: 'quiz-v1' }, '2026-12-18T09:00Z');
let t = Date.parse('2026-12-18T10:00:00Z');
r = await user('U1', { action: 'start', matchId: 'M1' }, t);
for (let i = 0; i < 5 && r.body.q.type !== 'image'; i++) { t += 1000; r = await user('U1', { action: 'next', matchId: 'M1', qid: r.body.q.id }, t); }
const iq = r.body.q;
ok('השאלה הגיעה עם כתובת חתומה, לא qimg', iq.type === 'image' && iq.image.startsWith('/quiz/img?m=M1&i=' + QID + '&e=') && /&s=[0-9a-f]{32}$/.test(iq.image), iq.image);
ok('בתשובה אין את תמונת החשיפה ואין qimg', !JSON.stringify(r.body).includes(RID) && !JSON.stringify(r.body).includes('qimg:'));
const e = +new URL('http://x' + iq.image).searchParams.get('e');
eq('התוקף = ה-deadline של השאלה', e, Math.floor(Date.parse(iq.deadline) / 1000));
let s = await serve(iq.image, t + 500);
ok('הכתובת החתומה מגישה את הבייטים המקוריים', s.status === 200 && s.type === 'image/webp' && Buffer.from(s.bytes).equals(QIMG), { status: s.status });
ok('מטמון פרטי, לא יותר מהזמן שנשאר', /^private, max-age=(\d+)$/.test(s.cache) && +s.cache.split('=')[1] <= TIMES.image + 1, s.cache);
eq('אחרי ה-deadline: פג (410)', (await serve(iq.image, e * 1000 + 1)).status, 410);
eq('חתימה שזויפה: 403', (await serve(iq.image.replace(/s=./, (m) => 's=' + (m[2] === '0' ? '1' : '0')), t)).status, 403);
eq('אותה חתימה לתמונת החשיפה: 403', (await serve(iq.image.replace(QID, RID), t)).status, 403);
eq('אותה חתימה עם תוקף ארוך יותר: 403', (await serve(iq.image.replace(/e=\d+/, 'e=' + (e + 3600)), t)).status, 403);
eq('אותה חתימה למשחק אחר: 403', (await serve(iq.image.replace('m=M1', 'm=M2'), t)).status, 403);
eq('מפתח אחר (וורקר אחר): 403', (await serve(iq.image, t, 'other-key')).status, 403);
eq('לפני הפרסום: בלי חתימה - 404', (await serve(`/quiz/img?m=M1&i=${QID}`, t)).status, 404);
eq('לפני הפרסום: החשיפה בלי חתימה - 404', (await serve(`/quiz/img?m=M1&i=${RID}`, t)).status, 404);
eq('פרמטרים לא תקינים: 400', (await serve(`/quiz/img?m=M1&i=../../x`, t)).status, 400);
const noKey = await user('U2', { action: 'start', matchId: 'M1' }, t, { ...D, imgKey: null });
ok('בלי מפתח חתימה: כשל גלוי, לא qimg לאוהד', noKey.status !== 200 || !JSON.stringify(noKey.body).includes('qimg:'), noKey.body);

section('ה. תמונה שהשתנתה אחרי הפתיחה - לא מוגשת');
const good = await doc(`quizImages/${QID}`);
await store.commit([{ path: `quizImages/${QID}`, data: { ...good, b64: RIMG.toString('base64') } }]);
eq('התוכן לא תואם למזהה: 500 ולא תמונה אחרת', (await serve(iq.image, t + 600)).status, 500);
await store.commit([{ path: `quizImages/${QID}`, data: good }]);
ok('ניסיון להעלות תוכן אחר לאותו מזהה נכשל', await I.putQuizImage({ get: async () => ({ data: { sha: 'f'.repeat(64) } }), commit: async () => { throw new Error('נכתב'); } }, 'ADMIN', QIMG.toString('base64'), T(t)).then(() => false, (er) => /התנגשות/.test(er.message)));

section('ו. אחרי הפרסום: החשיפה בלי חתימה, רק לתמונות של אותו משחק');
await store.commit([{ path: 'predMatches/M1', data: { status: 'published' }, merge: true }]);
await runQuiz(store, D, T('2026-12-21T22:10Z'));
await runQuiz(store, D, T('2026-12-22T08:10Z'));
ok('פורסם', (await doc('quizzes/M1')).status === 'published', await doc('quizzes/M1'));
const res = await user('U1', { action: 'result', matchId: 'M1' }, '2026-12-22T09:00Z');
ok('בתוצאות: qimg של השאלה ושל החשיפה', res.body.reveal?.find((q) => q.id === 'a2')?.revealImage === 'qimg:' + RID, res.body.reveal?.[1]);
s = await serve(`/quiz/img?m=M1&i=${RID}`, Date.parse('2026-12-22T09:00Z'));
ok('החשיפה מוגשת אחרי הפרסום, מטמון ציבורי', s.status === 200 && Buffer.from(s.bytes).equals(RIMG) && s.cache.startsWith('public'), { status: s.status, cache: s.cache });
eq('תמונת השאלה גם', (await serve(`/quiz/img?m=M1&i=${QID}`, Date.parse('2026-12-22T09:00Z'))).status, 200);
eq('תמונה של משחק אחר דרך M1: 404', (await serve(`/quiz/img?m=M1&i=${'0'.repeat(16)}`, Date.parse('2026-12-22T09:00Z'))).status, 404);
eq('משחק שלא פורסם (M2): 404', (await serve(`/quiz/img?m=M2&i=${RID}`, Date.parse('2026-12-22T09:00Z'))).status, 404);

await env.cleanup();
console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
