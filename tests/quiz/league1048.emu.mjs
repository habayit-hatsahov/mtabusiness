// §1048 "נתונים" > "הליגה": כמה שיחקו וכמה סיימו לשחק בכל הליגה, ולא רק בניחוש. אותם מספרים גם ב"מדידה".
// הרצה: node tests/all.mjs league1048
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore, handlePredictions } from '../../predictions/src/server/index.mjs';
import { groupOf } from '../../predictions/src/admin/admin-yl-rounds.mjs';
import { ensureRound, roundState } from '../../predictions/src/server/rounds.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const pkg = existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG;
const { initializeTestEnvironment } = createRequire(pkg)('@firebase/rules-unit-testing');
let pass = 0, fail = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + JSON.stringify({ got: a, want: b }).slice(0, 900)); } };
const T = (s) => new Date(s).toISOString();

eq('המצב במחזור', [roundState(0, 0, 1, 1), roundState(2, 0, 1, 1), roundState(2, 1, 1, 1), roundState(2, 2, 1, 1), roundState(2, 0, 1, 0), roundState(1, 0, 1, 0), roundState(0, 2, 0, 1)], [0, 1, 1, 2, 2, 1, 2]);

const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n') } });
await env.clearFirestore();
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
const FULL = { dir: 'W', m: 1, o: 0, scorers: ['א'], sub1: 'ב', yc: 'o' }, HALF = { dir: 'W' }, order = [1, 2, 3, 4, 5], DONE = { done: true, idx: 5, order }, CUT = { done: true, idx: 2, order }; // CUT: ננעל באמצע
const m = (id, status, at) => ({ id, seasonId: 's27', opponent: id, cards: true, home: true, status, kickoff: T(at), lockAt: T(at) });
const A = m('A', 'published', '2026-12-14T18:00Z'), B = m('B', 'published', '2026-12-21T18:00Z'), C = m('C', 'open', '2026-12-28T18:00Z'); // ב-B לא היה חידון (נשאר טיוטה)
const play = { all: { A: [FULL, DONE], B: [FULL], C: [FULL, DONE] }, guess: { A: [FULL], B: [HALF] }, quiz: { A: [null, DONE], C: [null, { idx: 1, done: false, order }] }, cut: { A: [FULL, CUT] }, none: {}, late: { C: [HALF] }, boss: { A: [FULL, DONE], B: [FULL], C: [FULL, DONE] }, dq: { A: [FULL, DONE] } };
await store.commitAll([
  { path: 'settings/predictions', data: { enabled: true, seasonId: 's27' } }, { path: 'settings/quiz', data: { enabled: true, seasonId: 'q27' } },
  ...[A, B, C].map((x) => ({ path: `predMatches/${x.id}`, data: x })),
  ...[['A', 'published', '2026-12-14T14:00Z'], ['B', 'draft', '2026-12-21T14:00Z'], ['C', 'open', '2026-12-28T14:00Z']].map(([id, status, at]) => ({ path: `quizzes/${id}`, data: { matchId: id, seasonId: 'q27', opponent: id, status, kickoff: T(at), lockAt: T(at) } })),
  ...Object.entries(play).flatMap(([u, h]) => [
    { path: `members/${u}`, data: { status: 'approved', ...(u === 'boss' ? { isAdmin: true } : {}) } },
    ...['gameProfiles', 'quizProfiles'].filter((c) => !(u === 'quiz' && c === 'gameProfiles')).map((c) => ({ path: `${c}/${u}`, data: { nickname: u, pushOptIn: true, joinedAt: T(u === 'late' ? '2026-12-22T10:00Z' : '2026-12-01T10:00Z'), ...(u === 'dq' ? { disqualified: true } : {}) } })),
    ...Object.entries(h).flatMap(([id, [p, q]]) => [...(p ? [{ path: `predictions/${id}_${u}`, data: { uid: u, matchId: id, ...p } }] : []), ...(q ? [{ path: `quizAttempts/${id}_${u}`, data: { uid: u, matchId: id, startedAt: T('2026-12-14T10:00Z'), q: {}, ...q } }] : [])]),
  ]),
]);
const D = { store, alertAdmins: async () => {}, limited: () => false, uidFromIdToken: async (t) => t, verifyAdmin: async (t) => { if (t !== 'boss') throw new Error('x'); return t; }, sendPush: async () => ({ sent: 0 }) }, NOW = T('2026-12-27T10:00Z');
const adm = async (action) => (await handlePredictions('/pred/admin', { idToken: 'boss', action }, D, NOW)).body;
const L = await adm('league'), by = Object.fromEntries(L.players.map((p) => [p.uid, p])), row = (id) => { const x = L.matches.find((y) => y.id === id); return [x.elig, x.played, x.done, x.one, x.guess, x.guessFull, x.quiz, x.quizDone, x.hasQ]; };
eq('בלי מנהל ובלי מי שנפסל, כולל מי שרק בחידון', Object.keys(by).sort(), ['all', 'cut', 'guess', 'late', 'none', 'quiz']);
eq('A: 5 רשומים, 4 שיחקו, 1 סיים הכול, 3 סיימו אתגר אחד; חידון שננעל באמצע לא נספר כ"סיים"', row('A'), [5, 4, 1, 3, 3, 3, 3, 2, true]);
eq('B בלי חידון: ניחוש מלא = סיים לשחק', row('B'), [5, 2, 1, 0, 2, 1, 0, 0, false]);
eq('C פתוח: גם מי שרק התחיל נספר כשיחק', row('C'), [6, 3, 1, 0, 2, 1, 2, 1, true]);
eq('שורת המחזורים של כל אוהד', ['all', 'guess', 'quiz', 'none', 'late'].map((u) => by[u].h), ['222', '110', '101', '000', '--1']);
eq('מי ששיחק רק בחידון לא נחשב "אף פעם לא שיחק"', [by.quiz.seg === 'never', by.none.seg, by.quiz.sub, by.all.done], [false, 'never', 1, 2]);
eq('סך הקבוצות = כל הרשומים', Object.values(L.segs).reduce((a, b) => a + b, 0), 6);
const G = await adm('insights'), Q = await adm('quizData'), g = G.matches.find((x) => x.id === 'A'), q = Q.quizzes.find((x) => x.id === 'A');
eq('הפילוח מתאים למבט על הליגה', [g.sub, g.full, q.started, q.done], [3, 3, 3, 2]);
const Y = await adm('ylMatches'), P = await adm('ylPeople'), lg = (id) => { const x = Y.league[id]; return [x.elig, x.played, x.done, x.hasQ]; };
eq('"משחקים": אותם מספרים של הליגה', [lg('A'), lg('B'), lg('C'), Y.joined.league], [[5, 4, 1, true], [5, 2, 1, false], [6, 3, 1, true], 6]);
eq('"משחקים": הפילוח', [Y.pred.A.n, Y.pred.A.full, Y.quizzes.A.started, Y.quizzes.A.done], [3, 3, 3, 2]);
const { split } = await import('../../predictions/src/admin/admin-yl-split.mjs'), LG = await adm('league');
const byHand = (i) => { const o = { two: LG.matches[i].hasP && LG.matches[i].hasQ, done: 0, p: 0, q: 0, mid: 0 }; for (const u of LG.players) { const h = u.h[i], a = u.p[i], b = u.q[i]; if (h === '2') o.done++; else if (h === '1') { if (o.two && a === '2') o.p++; else if (o.two && b === '2') o.q++; else o.mid++; } } return o; };
LG.matches.forEach((m, i) => { const s = split(m); eq(`§1051 ${m.id}: הפילוח נספר אוהד אוהד, והסכום = שיחקו`, [s, s.done + s.p + s.q + s.mid], [byHand(i), m.played]); eq(`§1051 ${m.id}: אותו פילוח ב"משחקים"`, split({ ...Y.league[m.id], guessFull: Y.pred[m.id].full, quizDone: Y.quizzes[m.id]?.done || 0 }), s); });
const PU = P.users.filter((u) => !u.adm), cnt = (id) => { const i = P.matches.findIndex((m) => m.id === id), g2 = PU.map((u) => groupOf(u, i, P.matches[i])).filter(Boolean); return [g2.length, g2.filter((x) => x !== 'none').length, g2.filter((x) => x === 'done').length]; };
eq('"אוהדים": אותם מספרים של הליגה', [cnt('A'), cnt('B'), cnt('C')], [[5, 4, 1], [5, 2, 1], [6, 3, 1]]);
const Rw = (uid, pos, total) => ({ uid, nickname: 'כינוי ' + uid, pos, shared: false, total, perfects: 0, played: 1 });
await store.commitAll([{ path: 'quizStandings/q27', data: { seasonId: 'q27', n: 2, top: [Rw('all', 1, 10), Rw('quiz', 2, 8)] } }, { path: 'quizContests/c1', data: { id: 'c1', seasonId: 'q27', name: 'החודש הראשון', from: T('2026-12-13T22:00Z'), to: T('2027-01-13T21:59Z'), prize: 'פרס' } }, { path: 'quizContestTables/c1', data: { contestId: 'c1', n: 1, top: [Rw('all', 1, 10)] } }, { path: 'members/all', data: { firstName: 'שם', lastName: 'בדיקה' }, merge: true }]);
const tb = await adm('table'); eq('"טבלה": גם החידון, עונה ותחרות, עם השם האמיתי', [Array.isArray(tb.rows), tb.quiz.map((x) => [x.id, x.n, x.rows.length]), tb.quiz[0].rows[0].name, tb.quiz[1].prize], [true, [['season', 2, 2], ['c1', 1, 1]], 'שם בדיקה', 'פרס']);
const rA = await ensureRound(store, A, NOW), users = JSON.parse((await store.get('ylRoundUsers/A_0')).data.s), rB = await ensureRound(store, B, NOW, { id: 'A', users });
eq('"מדידה": אותם מספרים', [[rA.n.eligible, rA.n.played, rA.n.both], [rB.n.eligible, rB.n.played, rB.n.both, rB.n.hasQuiz]], [[5, 4, 1], [5, 2, 1, false]]);
eq('חזרה מ-A ל-B', [rB.ret.all, rB.ret.both, rB.ret.part], [[2, 4], [1, 1], [1, 3]]);
eq('מי שאינו מנהל לא מקבל נתונים', (await handlePredictions('/pred/admin', { idToken: 'all', action: 'league' }, D, NOW).then((r) => r.status >= 400, () => true)), true);
await env.cleanup();
console.log(`\n${pass} עברו, ${fail} נכשלו`); process.exit(fail ? 1 : 0);
