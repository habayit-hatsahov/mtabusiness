// §874 Yellow League שלב 2 - שרת פיתוח מקומי לבדיקת המסכים: אותו קוד שרת (ניחושים + ידע) מול אמולטור Firestore עם firestore.rules.
// הרצה: sh tests/quiz/stage2/run-dev.sh  →  http://127.0.0.1:5874/tests/quiz/stage2/harness.html
// הזהות בפיתוח: ה-idToken הוא ה-uid עצמו (רק כאן). /dev/* = הקמת תרחישים ומתג "אין רשת".
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { createStore, handlePredictions, runPredictions, servePhoto } from '../../../predictions/src/server/index.mjs';
import { handleQuiz, runQuiz, serveQuizImage } from '../../../predictions/src/quiz/index.mjs';
import { _clearCache } from '../../../predictions/src/quiz/server.mjs';
import { readQuizFolder, loadQuizFolder } from '../../../predictions/tools/quiz-load.mjs';
import { ilAt, ilDate } from '../../../predictions/src/quiz/engine.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '..', '..', '..');
const pkg = existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG;
const require = createRequire(pkg);
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const PORT = +(process.env.DEV_PORT || 5874), EMU = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8095';
const RULES = readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: RULES } });
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${EMU}/v1` });
const D = { store, wave: 3, sendPush: async () => ({ sent: 0 }), alertAdmins: async () => {}, limited: () => false, imgKey: 'dev-img-key',
  uidFromIdToken: async (t) => { if (!t) throw new Error('x'); return t; }, verifyAdmin: async (t) => { if (t !== 'ADMIN') throw new Error('not_admin'); return t; } };
// §874: settings/quiz.seasonPrize - אותו נוסח שנכתב בייצור (ר' PROJECT_CONTEXT)
const SEASON_PRIZE = { title: 'פרס אלוף העונה', text: 'כרטיס למשחק חוץ מול מכבי חיפה או לדרבי', note: 'למקום הראשון בטבלת העונה · איזה משחק ומתי - לפי החלטתנו, בעונה הבאה' };
const T = (ms) => new Date(ms).toISOString();
const must = (r, what) => { if (r.status !== 200) throw new Error(`${what}: ${JSON.stringify(r.body)}`); return r.body; };
const padm = async (b, now) => must(await handlePredictions('/pred/admin', { idToken: 'ADMIN', ...b }, D, T(now)), 'pred ' + b.action);
const qadm = async (b, now) => must(await handleQuiz('/quiz/admin', { idToken: 'ADMIN', ...b }, D, T(now)), 'quiz ' + b.action);
const quser = async (uid, b, now) => must(await handleQuiz('/quiz/league', { idToken: uid, ...b }, D, T(now)), 'quiz user ' + b.action);
const cron = async (now) => { const p = await runPredictions(store, D, T(now)); const q = await runQuiz(store, D, T(now)); return { p, q }; };

/* ───── שאלות לבדיקה: שני חידונים = כל 7 הסוגים ───── */
const IMG = 'https://yellowzone.co.il/predictions/bull-welcome.webp';
// set=haifa: החידון האמיתי למשחק מול חיפה (21.12). נקרא בזמן ריצה מ-_private של הריפו הראשי - לא מועתק לקוד המוגש.
// התמונות נטענות ל-quizImages דרך predictions/tools/quiz-load.mjs (אותו סקריפט של הייצור) ומוגשות ב-/quiz/img חתומות, כמו בוורקר.
const MAIN = process.env.YL_MAIN || join(dirname(pkg), '..'), HAIFA = join(MAIN, '_private', 'predictions', 'quiz-bank', 'haifa-2112');
async function upsertQs(mid, qs, t, lockAt) { if (qs.haifa) await loadQuizFolder(store, HAIFA, mid, { by: 'ADMIN', now: T(t), lockAt }); else await qadm({ action: 'upsert', matchId: mid, questions: qs, ...(lockAt ? { lockAt } : {}) }, t); }
const Q_A = [
  { id: 'a1', source: 'https://example.org/s', type: 'mc', text: 'באיזו שנה נוסדה מכבי תל אביב?', options: ['1906', '1923', '1932', '1948'], answer: 0, explain: 'המועדון נוסד ב-1906.' },
  { id: 'a2', source: 'https://example.org/s', type: 'image', text: 'מה מופיע בתמונה?', image: IMG, options: ['שור', 'אריה', 'נשר', 'זאב'], answer: 0, explain: 'השור של Yellow Zone.' },
  { id: 'a3', source: 'https://example.org/s', type: 'year', text: 'באיזו שנה זכתה מכבי בגביע אסיה לאלופות?', range: [1960, 2026], answer: 1967, explain: 'ב-1967 וב-1971.' },
  { id: 'a4', source: 'https://example.org/s', type: 'score', text: 'מה הייתה התוצאה במשחק הבדיקה?', answer: [3, 1], explain: 'מכבי ניצחה 3:1.' },
  { id: 'a5', source: 'https://example.org/s', type: 'typed', text: 'מי המאמן שהוביל לאליפות 2013?', accept: ['אוסקר גארסיה', 'גארסיה', 'אוסקר גרסיה'], near: ['פאולו סוזה'], tests: { pos: ['אוסקר גארסיא'], neg: ['סוזה', 'אוסקר'] }, explain: 'אוסקר גארסיה, 2012/13.' },
];
const Q_B = [
  { id: 'b1', source: 'https://example.org/s', type: 'hints', text: 'מי השחקן?', clues: ['שוער', 'הגיע ב-2010', 'סרבי'], accept: ['פרדראג ראייקוביץ', 'ראייקוביץ'], tests: { pos: ['ראיקוביץ'], neg: ['רקוביץ'] }, explain: 'פרדראג ראייקוביץ.' },
  { id: 'b2', source: 'https://example.org/s', type: 'order', text: 'סדרו לפי הסדר: מהמוקדם למאוחר', items: [{ id: 'x', t: 'אליפות 2013' }, { id: 'y', t: 'אליפות 2015' }, { id: 'z', t: 'אליפות 2019' }], explain: '2013, 2015, 2019.' },
  { id: 'b3', source: 'https://example.org/s', type: 'mc', text: 'איך נקרא האצטדיון הביתי?', options: ['בלומפילד', 'סמי עופר', 'טדי', 'טרנר'], answer: 0, explain: 'בלומפילד ביפו.' },
  { id: 'b4', source: 'https://example.org/s', type: 'year', text: 'באיזו שנה נפתח בלומפילד המחודש?', range: [1960, 2026], answer: 2019, explain: 'ב-2019.' },
  { id: 'b5', source: 'https://example.org/s', type: 'score', text: 'מה הייתה התוצאה בדרבי הבדיקה?', answer: [2, 0], explain: '2:0.' },
];
const RIGHT = { mc: (q) => q.answer, image: (q) => q.answer, year: (q) => q.answer, score: (q) => [...q.answer], typed: (q) => q.accept[0], hints: (q) => q.accept[0], order: (q) => q.items.map((x) => x.id) };
const WRONG = { mc: (q) => (q.answer + 1) % q.options.length, image: (q) => (q.answer + 1) % q.options.length, year: (q) => q.answer + 1, score: (q) => [q.answer[0], q.answer[1] + 1], typed: () => 'לא יודע', hints: () => 'לא יודע', order: (q) => [...q.items].reverse().map((x) => x.id) };
const SQ = ['אסטר סוקלר', 'דור פרץ', 'הליו וארלה', 'אושר דוידה', 'שגיב יחזקאל', 'אלעד מדמון', 'איתמר נוי', 'עילאי בן סימון', 'דן גלזר', 'רז שלמה', 'רועי משפתי', 'יונס מלדה'];
const FULL = { dir: 'W', m: 2, o: 1, scorers: [SQ[0], SQ[1]], ht: { m: 1, o: 0 }, cs: 'N', ast: SQ[3], sub1: SQ[6], subsc: 'N', yc: 'o' };
const PART = { dir: 'W', m: 2, o: 1 };
const RES = { m: 2, o: 1, ht: { m: 1, o: 0 }, scorers: [SQ[0], SQ[1]], assists: [SQ[3]], firstSubs: [SQ[6]], subScored: false, yc: { m: 1, o: 2 }, booked: [SQ[8]] };
const FANS = { F2: 'עידן כהן', F3: 'יוסי לוי', F4: 'נועה פ.', F5: 'שי א.', F6: 'גיל ר.' };
const ME = 'U1';

/* ───── זמנים סביב עכשיו (שעון אמיתי - החוקים משווים ל-request.time) ───── */
const dayOf = (offset) => ilDate(Date.now() + offset * 864e5);
const atIL = (day, h, m = 0) => ilAt(day, h) + m * 6e4;

// משחק חי עכשיו: answers[i] = true/false/null, כל תשובה אחרי 3 שניות
async function play(uid, mid, qs, answers, t) {
  const order = (await quser(uid, { action: 'start', matchId: mid }, t));
  let v = order, seq = 1;
  for (let i = 0; i < 5 && !v.done; i++) {
    t += 3000; const q = qs.find((x) => x.id === v.q.id), a = answers[i];
    v = await quser(uid, { action: 'next', matchId: mid, qid: q.id, ...(a == null ? {} : { value: (a ? RIGHT : WRONG)[q.type](q), seq: seq++ }) }, t);
  }
  return t;
}

/* §1049 תרחיש למסך "שליחות" ול"מדידה": שני מחזורים שננעלו + מחזור פתוח + טיוטה, 60 אוהדים בדויים בכל המצבים.
   push=1 מדליק תזכורות. at=שעות עד הנעילה. sent=1 גם שולח (אם השעה מותרת) */
async function seedPush(o) {
  await env.clearFirestore(); _clearCache();
  const now = Date.now(), lock = atIL(dayOf(2), 20), mk = (id, opponent, kick, status, x = {}) => ({ path: `predMatches/${id}`, data: { id, seasonId: 'S27', opponent, competition: 'ליגת העל', home: true, stadium: 'בלומפילד', cards: true, squad: SQ, status, kickoff: T(kick), lockAt: T(kick), createdAt: T(kick - 6 * 864e5), openedAt: T(kick - 6 * 864e5), ready: true, ...x } });
  const w = [{ path: 'members/ADMIN', data: { status: 'approved', isAdmin: true } }, { path: 'settings/predictions', data: { enabled: true, testersOnly: false, seasonId: 'S27', autoOpen: false, autoPush: o.push === '1', autoPushAt: T(now - 864e5) } }, { path: 'settings/quiz', data: { enabled: true, testersOnly: false, seasonId: 'Q27' } },
    mk('A1', 'מכבי חיפה', now - 12 * 864e5, 'published'), mk('A2', 'הפועל תל אביב', now - 5 * 864e5, 'published'), mk('A3', 'הפועל באר שבע', lock, 'open'), mk('A4', 'הפועל ירושלים', lock + 6 * 864e5, 'draft', { openedAt: null }),
    ...[['A1', 'מכבי חיפה', 12], ['A2', 'הפועל תל אביב', 5]].map(([id, opponent, d]) => ({ path: `quizzes/${id}`, data: { matchId: id, seasonId: 'Q27', opponent, status: 'locked', kickoff: T(now - d * 864e5), lockAt: T(now - d * 864e5 - 4 * 36e5) } })),
    { path: 'quizzes/A3', data: { matchId: 'A3', seasonId: 'Q27', kickoff: T(lock), opponent: 'הפועל באר שבע', status: 'open', lockAt: T(lock - 4 * 36e5) } }, { path: 'quizzes/A4', data: { matchId: 'A4', seasonId: 'Q27', kickoff: T(lock + 6 * 864e5), opponent: 'הפועל ירושלים', status: 'draft', lockAt: T(lock + 6 * 864e5 - 4 * 36e5) } },
    { path: 'predJobs/opened_A2', data: { type: 'opened', matchId: 'A2', state: 'done', counts: { inbox: 58 }, at: T(now - 11 * 864e5) } }, { path: 'predJobs/results_A2', data: { type: 'results', matchId: 'A2', state: 'done', counts: { inbox: 41 }, at: T(now - 5 * 864e5) } },
    { path: 'messages/msg00001', data: { title: 'הדרבי מתקרב. כבר ניחשת?', audLabel: 'רשומים שעוד לא השלימו', status: 'sent', total: 37, sentAt: T(now - 6 * 864e5), sentByName: 'רמי', ch: { app: true, push: true }, tally: { app: 37, push: 33 }, app: { text: 'x', link: { path: '/home.html?pred=yl' } }, push: { title: 'x', body: 'הניחוש ננעל בשריקת הפתיחה.' } } },
    ...['A1', 'A2'].map((id) => ({ path: `predEntries/${id}_0`, data: { matchId: id, seasonId: 'S27', s: '{}' } }))];
  const ent = { A1: {}, A2: {} }, DN = { done: true, idx: 5, order: [1, 2, 3, 4, 5] }, F31 = 0b1001000111;
  for (let i = 1; i <= 60; i++) {
    const u = 'P' + i, r = (n) => (i * 7 + n * 13) % 10;
    w.push({ path: `members/${u}`, data: { status: 'approved', firstName: 'אוהד ' + i, ...(i % 9 ? { nativePushTokens: { t: { token: 'x' } } } : {}) } }, { path: `gameProfiles/${u}`, data: { nickname: 'אוהד ' + i, pushOptIn: i % 11 !== 0, joinedAt: T(now - 20 * 864e5) } }, { path: `quizProfiles/${u}`, data: { uid: u, nickname: 'אוהד ' + i, joinedAt: T(now - 20 * 864e5) } });
    for (const [n, id] of [[1, 'A1'], [2, 'A2']]) { if (r(n) > 2) ent[id][u] = r(n) > 3 ? F31 : 1; if (r(n) > 4) w.push({ path: `quizAttempts/${id}_${u}`, data: { uid: u, matchId: id, startedAt: T(now - 6 * 864e5), q: { a: { lockedAt: T(now - 6 * 864e5 + (60 + i * 3) * 1000) } }, ...(r(n) === 5 ? { done: true, idx: 3, order: DN.order } : DN) } }); }
    if (i % 3 === 0) w.push({ path: `predictions/A3_${u}`, data: { uid: u, matchId: 'A3', ...(i % 5 ? FULL : PART) } }); if (i % 4 === 0) w.push({ path: `quizAttempts/A3_${u}`, data: { uid: u, matchId: 'A3', startedAt: T(now - 36e5), q: {}, ...(i % 8 ? DN : { idx: 2, order: DN.order }) } });
  }
  w.push({ path: 'leagues/LG1', data: { seasonId: 'S27', name: 'החבר׳ה מהיציע', code: 'AAAA', managerUid: 'P3', createdAt: T(now - 15 * 864e5), memberUids: ['P3', 'P4', 'P5', 'P6'], members: Object.fromEntries(['P3', 'P4', 'P5', 'P6'].map((u) => [u, { name: u, joinedAt: T(now - 14 * 864e5) }])) } });
  for (const id of ['A1', 'A2']) w.push({ path: `predEntries/${id}_0`, data: { matchId: id, seasonId: 'S27', s: JSON.stringify(ent[id]) } });
  await store.commitAll(w.filter((x, i) => !(x.path.startsWith('predEntries') && w.findLastIndex((y) => y.path === x.path) !== i)));
  if (o.sent) { // תזכורת של הדרבי, עם תוצאות
    const m = (await store.get('predMatches/A2')).data, id = `A2_${Math.floor(Date.parse(m.lockAt) / 6e4)}`;
    await store.commit([{ path: `ylPushRuns/${id}`, data: { matchId: 'A2', seasonId: 'S27', opponent: m.opponent, state: 'done', startedAt: T(now - 6 * 864e5), counts: { mid: { sent: 6, failed: 0 }, needQuiz: { sent: 5, failed: 0 }, recent: { sent: 14, failed: 1 }, never: { sent: 4, failed: 0 } }, skips: { complete: 22, no_token: 3, recent_push: 2 }, texts: {}, result: { mid: { sent: 6, opened: 4, played: 4, goal: 3, direct: 2 }, needQuiz: { sent: 5, opened: 3, played: 3, goal: 3, direct: 2 }, recent: { sent: 14, opened: 6, played: 7, goal: 6, direct: 4 }, never: { sent: 4, opened: 1, played: 1, goal: 0, direct: 0 } } } }]);
  }
  return { ok: true, scenario: 'push', lock: T(lock) };
}

async function seed(o) {
  if (o.s === 'push') return seedPush(o);
  await env.clearFirestore(); _clearCache();
  const now = Date.now(), birth = o.age ? `${new Date(now).getFullYear() - +o.age}-01-01` : '1990-03-25';
  const w = [
    { path: `members/${ME}`, data: { status: o.pending ? 'pending' : 'approved', firstName: 'אבי', lastName: 'לוי', ...(o.nobirth ? {} : { birthDate: birth }) } },
    { path: 'members/ADMIN', data: { status: 'approved', isAdmin: true } },
    { path: `predTesters/${ME}`, data: { by: 'manual', at: T(now) } },
    { path: 'settings/predictions', data: { enabled: o.predoff ? false : true, testersOnly: true, seasonId: 'S27' } },
  ];
  w.push({ path: 'settings/quiz', data: { enabled: true, testersOnly: true, seasonId: 'Q27', ...(o.sprize === '0' ? {} : { seasonPrize: SEASON_PRIZE }) } });
  if (o.notester) w.splice(2, 1);
  for (const [u, n] of Object.entries(FANS)) w.push({ path: `members/${u}`, data: { status: 'approved', firstName: n, birthDate: '1988-05-05' } }, { path: `predTesters/${u}`, data: { by: 'manual' } }, { path: `gameProfiles/${u}`, data: { nickname: n, pushOptIn: false, joinedAt: T(now - 10 * 864e5) } });
  await store.commitAll(w);
  const joinFans = async (t) => { for (const [u, n] of Object.entries(FANS)) await quser(u, { action: 'join', nickname: n, terms: 'quiz-v1' }, t); };
  const joinMe = async (t) => {
    if (o.p) await store.commit([{ path: `gameProfiles/${ME}`, data: { nickname: 'אבי ל.', pushOptIn: true, joinedAt: T(t) } }]);
    if (o.q) await quser(ME, { action: 'join', nickname: 'אבי ל.', terms: 'quiz-v1' }, t);
  };
  const qs = o.set === 'haifa' ? Object.assign((await readQuizFolder(HAIFA)).questions, { haifa: true }) : o.set === 'b' ? Q_B : Q_A;
  const contest = async (t) => { if (o.prize !== '0') await qadm({ action: 'contest', contest: { id: 'first', name: 'החודש הראשון', from: dayOf(-5), to: dayOf(25), prize: '100 ₪ בחנות של מכבי' } }, t); };
  const sc = o.s || 'open';

  if (['open', 'cancelled', 'moved', 'soon', 'early'].includes(sc)) {
    // משחק בעוד יומיים ב-19:30. החידון ננעל ב-00:00 ביום המשחק
    const kick = atIL(dayOf(+(o.days || 2)), 19, 30), t = now - 60e3; /* §1067 days = בעוד כמה ימים המשחק */
    await padm({ action: 'create', match: { id: 'M1', opponent: o.derby ? 'הפועל תל אביב' : 'מכבי חיפה', competition: o.derby ? 'גביע המדינה' : 'ליגת העל', home: true, kickoff: T(kick), squad: SQ, ready: true, ...(o.added ? { bonusQ: { text: 'כמה דקות תוספת זמן יהיו במחצית הראשונה, כולל עצירות על פירוטכניקה?', kind: 'added', options: [] } } : {}) } }, t - 864e5);
    if (sc !== 'early') await padm({ action: 'transition', matchId: 'M1', to: 'open' }, t - 864e5);
    if (o.nocards) await store.commit([{ path: 'predMatches/M1', data: { cards: false }, merge: true }]); // §944 משחק שנפתח לפני השינוי
    await upsertQs('M1', qs, t - 864e5, o.lock ? `${dayOf(+(o.lockDay ?? o.days ?? 2))}T${o.lock}` : undefined); // §879: lock=16:00 (ו-lockDay=0 להיום) = נעילה ידנית
    if (sc !== 'soon') { await qadm({ action: 'approve', matchId: 'M1' }, t - 864e5); await cron(t - 864e5 + 1000); }
    else await qadm({ action: 'approve', matchId: 'M1', }, t - 864e5).then(() => store.commit([{ path: 'quizzes/M1', data: { opensAt: T(now + 6 * 36e5) }, merge: true }]));
    await joinFans(t); await joinMe(t); await contest(t);
    if (o.p && o.pp) await store.commit([{ path: `predictions/M1_${ME}`, data: { uid: ME, matchId: 'M1', ...(o.pp === 'full' ? FULL : PART), updatedAt: T(t) } }]);
    if (sc !== 'soon') {
      for (const u of Object.keys(FANS)) await play(u, 'M1', qs, [true, true, false, true, null], t - 36e5);
      if (o.q && o.qp === 'done') await play(ME, 'M1', qs, [true, true, true, false, true], t - 18e5);
      if (o.q && o.qp === 'going') await quser(ME, { action: 'start', matchId: 'M1' }, Date.now()); // חי: השעון רץ עכשיו
    }
    if (sc === 'cancelled') await padm({ action: 'transition', matchId: 'M1', to: 'cancel', reason: 'בדיקה' }, now - 5000), await cron(now - 4000);
    if (sc === 'moved') await padm({ action: 'transition', matchId: 'M1', to: 'reschedule', kickoff: T(kick + 3 * 864e5) }, now - 5000), await cron(now - 4000);
    return { ok: true, scenario: sc, kickoff: T(kick) };
  }
  if (['results', 'split', 'void'].includes(sc)) {
    // המשחק היה לפני 5 שעות. 3 ימים לפני: פתיחה. נעילת החידון ב-00:00 של אותו יום, פרסום משותף אחרי התוצאה
    const kick = now - (+o.ago || 5) * 36e5, t0 = kick - 3 * 864e5; // §977 ago = כמה שעות עברו מהמשחק
    await padm({ action: 'create', match: { id: 'M0', opponent: 'הפועל באר שבע', competition: 'ליגת העל', home: false, stadium: 'טרנר', kickoff: T(kick), squad: SQ, ready: true } }, t0);
    await padm({ action: 'transition', matchId: 'M0', to: 'open' }, t0);
    await upsertQs('M0', qs, t0); await qadm({ action: 'approve', matchId: 'M0' }, t0); await cron(t0 + 1000);
    await joinFans(t0 + 2000); await joinMe(t0 + 2000); await contest(t0 + 3000);
    const answers = { F2: [true, true, true, true, true], F3: [true, false, true, true, null], F4: [false, false, true, null, null], F5: [true, true, true, true, false], F6: [true, true, false, false, false] };
    let t = t0 + 36e5;
    for (const u of Object.keys(FANS)) { t = await play(u, 'M0', qs, answers[u], t) + 60e3; await store.commit([{ path: `predictions/M0_${u}`, data: { uid: u, matchId: 'M0', ...(u === 'F4' ? PART : FULL), updatedAt: T(t) } }]); }
    if (o.q && o.qp !== 'none') await play(ME, 'M0', qs, [true, true, true, false, true], t + 60e3);
    if (o.p && o.pp !== 'none') await store.commit([{ path: `predictions/M0_${ME}`, data: { uid: ME, matchId: 'M0', ...(o.pp === 'partial' ? PART : FULL), updatedAt: T(t) } }]);
    const lock = Date.parse((await store.get('quizzes/M0')).data.lockAt);
    await cron(Math.max(lock, t + 120e3) + 60e3); await cron(kick + 60e3);
    if (sc === 'split') { await qadm({ action: 'publish', matchId: 'M0' }, kick + 3 * 36e5); return { ok: true, scenario: sc }; }
    await padm({ action: 'result', matchId: 'M0', result: RES }, kick + 2 * 36e5);
    await cron(kick + 2 * 36e5 + 31 * 6e4); await cron(kick + 2 * 36e5 + 36 * 6e4);
    if (sc === 'void') await qadm({ action: 'void', matchId: 'M0', qid: qs[3].id, reason: 'בדיקה: התשובה הייתה שגויה' }, kick + 3 * 36e5);
    if (o.next) { // §979 next=1: המחזור הבא כבר פתוח (משחק בעוד יומיים), כמו אחרי שרמי פותח אותו
      const k2 = atIL(dayOf(2), 19, 30), t2 = now - 60e3;
      await padm({ action: 'create', match: { id: 'M1', opponent: 'הפועל תל אביב', competition: 'ליגת העל', home: true, kickoff: T(k2), squad: SQ, ready: true } }, t2 - 864e5);
      await padm({ action: 'transition', matchId: 'M1', to: 'open' }, t2 - 864e5);
      await upsertQs('M1', Q_B, t2 - 864e5); await qadm({ action: 'approve', matchId: 'M1' }, t2 - 864e5); await cron(t2 - 864e5 + 1000);
    }
    const st = (await store.get('quizzes/M0')).data.status, ps = (await store.get('predMatches/M0')).data.status;
    return { ok: true, scenario: sc, quiz: st, pred: ps };
  }
  throw new Error('תרחיש לא מוכר: ' + sc);
}

/* ───── השרת ───── */
let netDown = false;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.md': 'text/markdown; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const body = (req) => new Promise((ok) => { let s = ''; req.on('data', (c) => { s += c; }); req.on('end', () => { try { ok(JSON.parse(s || 'null')); } catch { ok(null); } }); });
const send = (res, status, obj) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  try {
    // §899 מסך הניהול בבדיקה מקומית (admin.html): המנהל המדומה ADMIN
    if (req.method === 'POST' && u.pathname === '/pred/admin') { const b = await body(req), r = await handlePredictions('/pred/admin', { ...b, idToken: 'ADMIN' }, D); return send(res, r.status, r.body); }
    if (req.method === 'POST' && u.pathname === '/quiz/admin') { const b = await body(req), r = await handleQuiz('/quiz/admin', { ...b, idToken: 'ADMIN' }, D); return send(res, r.status, r.body); } // §1063
    if (req.method === 'POST' && (u.pathname === '/pred/league' || u.pathname === '/quiz/league')) {
      if (netDown) { req.socket.destroy(); return; }
      const b = await body(req), r = await (u.pathname === '/pred/league' ? handlePredictions : handleQuiz)(u.pathname, b, D);
      return send(res, r.status, r.body);
    }
    if (u.pathname === '/dev/seed') { const o = Object.fromEntries(u.searchParams), r = await seed(o); if (o.quizoff) await store.commit([{ path: 'settings/quiz', data: { enabled: false, testersOnly: true, seasonId: 'Q27' } }]); return send(res, 200, r); } // כבוי רק בסוף: השרת סוגר הצטרפות כשכבוי
    if (u.pathname === '/dev/net') { netDown = u.searchParams.get('down') === '1'; return send(res, 200, { netDown }); }
    if (u.pathname === '/dev/cron') return send(res, 200, await cron(Date.now()));
    if (u.pathname === '/dev/doc') return send(res, 200, (await store.get(u.searchParams.get('p')))?.data || null);
    if (req.method === 'GET' && u.pathname === '/quiz/img') { // כמו handleQuizImage בוורקר
      const r = await serveQuizImage(store, D.imgKey, u.searchParams, Date.now());
      res.writeHead(r.status, { 'Cache-Control': r.cache, ...(r.bytes ? { 'Content-Type': r.type } : {}) }); return res.end(r.bytes ? Buffer.from(r.bytes) : undefined);
    }
    if (req.method === 'GET' && u.pathname === '/pred/img') { const r = await servePhoto(store, u.searchParams.get('i')); res.writeHead(r.status, { 'Cache-Control': 'no-store', ...(r.bytes ? { 'Content-Type': r.type } : {}) }); return res.end(r.bytes ? Buffer.from(r.bytes) : undefined); } // §923
    if (u.pathname === '/dev/emu') return send(res, 200, { host: EMU });
    const p = normalize(join(ROOT, decodeURIComponent(u.pathname)));
    if (!p.startsWith(ROOT) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(readFileSync(p));
  } catch (e) { console.error(e); send(res, 500, { error: 'dev', msg: String(e?.message || e) }); }
}).listen(PORT, '127.0.0.1', () => console.log(`dev: http://127.0.0.1:${PORT}/tests/quiz/stage2/harness.html  (emulator ${EMU})`));
