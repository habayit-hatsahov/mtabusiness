// §923 תמונות של אוהדים וליגות חברים + טבלת ליגה לפי מחזור. הרצה: sh tests/quiz/run.sh (באותו אמולטור - מנקה בהתחלה)
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore } from '../../predictions/src/server/store.mjs';
import { handlePredictions } from '../../predictions/src/server/index.mjs';
import { purgeQuizPlayer } from '../../predictions/src/quiz/index.mjs';
import { purgePlayer } from '../../predictions/src/server/leagues.mjs';
import { servePhoto } from '../../predictions/src/server/photos.mjs';
import { nameLists } from '../../predictions/src/server/names.mjs';
import { initials, guessText, zeroRows, moves, delta } from '../../predictions/src/client/photos.mjs';
import { buildScoringRun } from '../../predictions/src/engine/pipeline.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '..', '..');
const pkg = existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG;
const require = createRequire(pkg);
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const F = require('firebase/firestore'); F.setLogLevel('silent');
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400)); } };
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n') } });
await env.clearFirestore();
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1` });
const doc = async (p) => (await store.get(p))?.data, NOW = '2026-12-19T10:00:00.000Z', alerts = [];
const D = { store, uidFromIdToken: async (t) => t, verifyAdmin: async (t) => { if (t !== 'ADMIN') throw new Error('x'); return t; }, limited: () => false, alertAdmins: async (a) => { alerts.push(a); } };
const act = async (uid, b) => { const r = await handlePredictions('/pred/league', { idToken: uid, ...b }, D, NOW); return { s: r.status, ...r.body }; };
const adm = async (b) => { const r = await handlePredictions('/pred/admin', { idToken: 'ADMIN', ...b }, D, NOW); return { s: r.status, ...r.body }; };
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).toString('base64');

const names = { A: 'רמי בנטולילה', B: 'דני', C: 'יוסי לוי' }, w = [
  { path: 'settings/predictions', data: { enabled: true, seasonId: 'S' } }, { path: 'settings/quiz', data: { enabled: true, seasonId: 'Q' } },
  { path: 'leagues/L', data: { name: 'החברה מהשער', seasonId: 'S', managerUid: 'A', code: 'ABCDEF', createdAt: NOW, memberUids: ['A', 'B'], members: { A: { name: names.A, joinedAt: NOW }, B: { name: names.B, joinedAt: NOW } } } }, { path: 'leagueInvites/ABCDEF', data: { leagueId: 'L' } },
  { path: 'predStandings/S', data: { seasonId: 'S', top: [{ nickname: names.C, total: 90, pos: 1, shared: false }, { nickname: names.A, total: 80, pos: 2, shared: false }] } },
  { path: 'quizStandings/Q', data: { seasonId: 'Q', matchId: 'M1', top: [{ uid: 'A', nickname: names.A, total: 8, pos: 1 }, { uid: 'B', nickname: names.B, total: 4, pos: 2 }] } },
  { path: 'predMe/S_A', data: { uid: 'A', seasonId: 'S', pos: 2, total: 80 } }];
for (const [u, n] of Object.entries(names)) w.push({ path: `members/${u}`, data: { status: 'approved', firstName: n } }, { path: `gameProfiles/${u}`, data: { nickname: n, pushOptIn: false, joinedAt: NOW, leagueIds: u === 'C' ? [] : ['L'] } }, { path: `quizProfiles/${u}`, data: { uid: u, nickname: n } });
await store.commitAll(w);

console.log('\n── אותיות');
ok('שתי מילים, מילה אחת, נקודה, אימוג׳י, ריק', [initials('רמי בנטולילה'), initials('רמי'), initials('אבי ל.'), initials('💛 דני כהן'), initials('')].join() === 'רב,ר,אל,דכ,?', [initials('רמי בנטולילה'), initials('רמי'), initials('אבי ל.'), initials('💛 דני כהן'), initials('')]);

console.log('\n── התמונה שלי');
const p1 = await act('A', { action: 'photo', data: JPG });
ok('נשמרה בשני הפרופילים', p1.s === 200 && /^[0-9a-f]{32}$/.test(p1.photo) && (await doc('gameProfiles/A')).photo === p1.photo && (await doc('quizProfiles/A')).photo === p1.photo, p1);
ok('שאר הפרופיל לא השתנה', (await doc('gameProfiles/A')).nickname === names.A && (await doc('gameProfiles/A')).leagueIds.join() === 'L');
let T = await doc('predStandings/S'), QT = await doc('quizStandings/Q');
ok('הופיעה מיד בטבלת הניחוש, רק אצלי', T.top[1].photo === p1.photo && !T.top[0].photo && T.top[1].total === 80, T.top);
ok('הופיעה מיד בטבלת החידון, רק אצלי', QT.top[0].photo === p1.photo && !QT.top[1].photo, QT.top);
const im = await servePhoto(store, p1.photo); ok('מוגשת לפי המזהה', im.status === 200 && im.type === 'image/jpeg' && im.bytes.length === 14, im.status);
ok('מזהה לא תקין / לא קיים', (await servePhoto(store, '../x')).status === 400 && (await servePhoto(store, 'a'.repeat(32))).status === 404);
const p2 = await act('A', { action: 'photo', data: JPG }); T = await doc('predStandings/S');
ok('החלפה: הישנה נמחקה והטבלה על החדשה', p2.photo !== p1.photo && !(await doc(`ylPhotos/${p1.photo}`)) && T.top[1].photo === p2.photo, T.top);
ok('קובץ שהוא לא תמונה נדחה', (await act('A', { action: 'photo', data: Buffer.from('<svg onload=1>hello').toString('base64') })).error === 'bad_photo' && (await act('A', { action: 'photo', data: '%%%' })).error === 'bad_photo' && (await act('A', { action: 'photo', data: 'A'.repeat(90000) })).error === 'bad_photo');
ok('מי שלא חבר מאושר לא מעלה', (await act('Z', { action: 'photo', data: JPG })).error === 'not_approved');
const lq = await act('B', { action: 'quizTable', leagueId: 'L' }); ok('החברים בליגה מקבלים את התמונה', lq.rows.A.photo === p2.photo && !('photo' in lq.rows.B), lq);

console.log('\n── החוקים');
const dbOf = (u) => env.authenticatedContext(u).firestore();
ok('אי אפשר לקרוא או לכתוב תמונות ישירות', await Promise.all([assertFails(F.getDoc(F.doc(dbOf('B'), `ylPhotos/${p2.photo}`))), assertFails(F.setDoc(F.doc(dbOf('B'), 'ylPhotos/x'), { b64: 'a' })), assertFails(F.updateDoc(F.doc(dbOf('A'), 'gameProfiles/A'), { photo: 'x' }))]).then(() => true, () => false));
ok('שינוי שם והתראות ממשיך לעבוד אחרי שיש תמונה', await assertSucceeds(F.updateDoc(F.doc(dbOf('A'), 'gameProfiles/A'), { nickname: names.A, pushOptIn: true, updatedAt: F.serverTimestamp() })).then(() => true, () => false));
const cv = F.doc(F.collection(dbOf('A'), 'conversations')), st = F.serverTimestamp;
ok('"כתבו לנו": שיחה ואז הודעה, בדיוק מה שהמסך שולח', await assertSucceeds(F.setDoc(cv, { memberId: 'A', status: 'open', subject: 'בנוגע ל: Yellow League', source: 'app', createdAt: st(), lastAt: st(), lastFrom: 'member', memberReadAt: st() })).then(() => assertSucceeds(F.setDoc(F.doc(F.collection(dbOf('A'), 'conversations', cv.id, 'messages')), { from: 'member', text: 'שלום', createdAt: st() }))).then(() => true, (e) => (console.log(e), false)));

console.log('\n── התמונה של הליגה');
const gB = await act('B', { action: 'photo', leagueId: 'L', data: JPG });
ok('כל חבר בליגה יכול להחליף את הרקע, ומי שלא בליגה לא', gB.s === 200 && (await doc('leagues/L')).photo === gB.photo && (await doc('leagues/L')).managerUid === 'A' && (await act('C', { action: 'photo', leagueId: 'L', data: JPG })).error === 'not_member');
const g = await act('A', { action: 'photo', leagueId: 'L', data: JPG });
ok('נשמרה בליגה, והתמונה שלי לא השתנתה', (await doc('leagues/L')).photo === g.photo && (await doc('gameProfiles/A')).photo === p2.photo && (await doc('leagues/L')).memberUids.length === 2);

const BIG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(80 * 1024)]).toString('base64'), g0 = (await doc('leagues/L')).photo;
ok('רקע של ליגה עד 100KB, תמונה של אוהד עד 60KB', (await act('A', { action: 'photo', data: BIG })).error === 'bad_photo' && (await act('A', { action: 'photo', leagueId: 'L', mine: true, data: BIG })).error === 'bad_photo' && g0 === g.photo);
const gb = await act('A', { action: 'photo', leagueId: 'L', data: BIG }); ok('רקע גדול נשמר והישן נמחק', gb.s === 200 && (await doc('leagues/L')).photo === gb.photo && !(await doc(`ylPhotos/${g0}`)), gb); g.photo = gb.photo;

console.log('\n── תמונה אחרת בכל ליגה');
await store.commitAll([{ path: 'leagues/L2', data: { ...(await doc('leagues/L')), name: 'שנייה', code: 'ZZZZZZ', photo: null } }, { path: 'leagueInvites/ZZZZZZ', data: { leagueId: 'L2' } }, { path: 'gameProfiles/A', data: { leagueIds: ['L', 'L2'] }, merge: true }, { path: 'gameProfiles/B', data: { leagueIds: ['L', 'L2'] }, merge: true }]);
const inL = async (id) => (await act('B', { action: 'quizTable', leagueId: id })).rows.A.photo || null;
const m1 = await act('A', { action: 'photo', leagueId: 'L', mine: true, data: JPG });
ok('רק בליגה הזאת: הכללית, הליגה השנייה והטבלאות לא השתנו', m1.s === 200 && (await inL('L')) === m1.photo && (await inL('L2')) === p2.photo && (await doc('gameProfiles/A')).photo === p2.photo && (await doc('predStandings/S')).top[1].photo === p2.photo && (await doc('leagues/L')).photo === g.photo, m1);
ok('שם התפקיד בליגה לא השתנו', (await doc('leagues/L')).members.A.name === names.A && (await doc('leagues/L')).members.A.joinedAt === NOW);
await act('A', { action: 'photo', leagueId: 'L2', mine: true, data: null });
ok('בלי תמונה בליגה אחת: אותיות רק שם', (await inL('L2')) === null && (await inL('L')) === m1.photo);
await act('A', { action: 'myName', leagueId: 'L', name: 'רמי אחר' }); ok('החלפת שם בליגה שומרת על התמונה', (await inL('L')) === m1.photo && (await doc('leagues/L')).members.A.name === 'רמי אחר', await doc('leagues/L'));
await act('A', { action: 'photo', leagueId: 'L', mine: true, data: null, general: true }); await act('A', { action: 'photo', leagueId: 'L2', mine: true, data: null, general: true });
ok('חזרה לכללית: בשתי הליגות, והישנה נמחקה', (await inL('L')) === p2.photo && (await inL('L2')) === p2.photo && !(await doc(`ylPhotos/${m1.photo}`)));
ok('מי שלא בליגה לא יכול', (await act('C', { action: 'photo', leagueId: 'L', mine: true, data: JPG })).error === 'not_member');
const mb = await act('B', { action: 'photo', leagueId: 'L2', mine: true, data: JPG }); await act('A', { action: 'report', what: 'photo', photo: mb.photo });
ok('דיווח על תמונה של חבר בליגה: השם שלו, לא של הליגה', (await nameLists(store)).reports[0]?.name === names.B && (await nameLists(store)).reports[0].member === true, await nameLists(store));
await adm({ action: 'dropPhoto', reportId: `p_${mb.photo}` }); ok('הוסרה בליגה, והליגה עצמה תקינה', !('photo' in (await doc('leagues/L2')).members.B) && (await doc('leagues/L2')).memberUids.length === 2 && !(await doc(`ylPhotos/${mb.photo}`)));
const mb2 = await act('B', { action: 'photo', leagueId: 'L2', mine: true, data: JPG }); await act('B', { action: 'leave', leagueId: 'L2' }); ok('עזיבת ליגה מוחקת את התמונה שלו בה', mb2.s === 200 && !(await doc(`ylPhotos/${mb2.photo}`)));
alerts.length = 0;

console.log('\n── דיווח והסרה');
ok('אי אפשר לדווח על עצמי', (await act('A', { action: 'report', what: 'photo', photo: p2.photo })).error === 'self');
const r1 = await act('B', { action: 'report', what: 'photo', photo: p2.photo }); await act('C', { action: 'report', what: 'photo', photo: p2.photo });
const NL = await nameLists(store); ok('דיווח אחד עם 2 מדווחים, התראה אחת', r1.reported && NL.reports.length === 1 && NL.reports[0].kind === 'photo' && NL.reports[0].count === 2 && NL.reports[0].photo === p2.photo && alerts.length === 1, { NL, alerts });
ok('איפוס שם לא פועל על דיווח תמונה', (await adm({ action: 'resetName', reportId: `p_${p2.photo}` })).s !== 200 && (await doc('gameProfiles/A')).nickname === names.A);
const dr = await adm({ action: 'dropPhoto', reportId: `p_${p2.photo}` });
ok('המנהל הסיר: נעלמה מכל מקום', dr.s === 200 && (await doc('gameProfiles/A')).photo === null && (await servePhoto(store, p2.photo)).status === 404 && (await nameLists(store)).reports.length === 0, dr);
ok('התמונה של הליגה נשארה', (await doc('leagues/L')).photo === g.photo);
await act('B', { action: 'report', what: 'photo', photo: g.photo }); await adm({ action: 'dropPhoto', reportId: `p_${g.photo}` });
ok('אחרי 2 הסרות אי אפשר להעלות שוב', (await doc('leagues/L')).photo === null && (await act('A', { action: 'photo', data: JPG })).error === 'photo_off');
await store.commit([{ path: 'gameProfiles/B', data: { photoStrikes: 0 }, merge: true }]);
const b1 = await act('B', { action: 'photo', data: JPG }), b0 = await act('B', { action: 'photo', data: null });
ok('הסרה עצמית מנקה גם את הטבלה', b1.s === 200 && b0.photo === null && !('photo' in (await doc('quizStandings/Q')).top[1]) && !(await doc(`ylPhotos/${b1.photo}`)));

console.log('\n── טבלה לפי מחזור');
ok('לפני שפורסם משהו: רשימה ריקה', (await act('A', { action: 'roundTable', leagueId: 'L' })).rounds?.length === 0);
await store.commitAll([
  { path: 'predMatches/M1', data: { id: 'M1', seasonId: 'S', status: 'published', opponent: 'חיפה', kickoff: '2026-12-01T18:00:00.000Z' } }, { path: 'predMatches/M2', data: { id: 'M2', seasonId: 'S', status: 'published', opponent: 'באר שבע', kickoff: '2026-12-08T18:00:00.000Z' } }, { path: 'predMatches/M3', data: { id: 'M3', seasonId: 'S', status: 'locked', opponent: 'סוד', kickoff: '2026-12-18T18:00:00.000Z' } },
  { path: 'quizzes/M1', data: { matchId: 'M1', seasonId: 'Q', status: 'published', opponent: 'חיפה', kickoff: '2026-12-01T18:00:00.000Z' } },
  { path: 'predScores/M1_A', data: { uid: 'A', matchId: 'M1', total: 45 } }, { path: 'predScores/M2_B', data: { uid: 'B', matchId: 'M2', total: 30 } }, { path: 'predScores/M3_A', data: { uid: 'A', matchId: 'M3', total: 99 } },
  { path: 'quizResults/M1_A', data: { uid: 'A', matchId: 'M1', points: 8 } }, { path: 'quizResults/M1_B', data: { uid: 'B', matchId: 'M1', points: 6 } }, { path: 'quizResults/M2_B', data: { uid: 'B', matchId: 'M2', points: 10 } }]);
const t0 = await act('A', { action: 'roundTable', leagueId: 'L' });
ok('המחזור האחרון שפורסם, בלי משחק שעוד לא פורסם', t0.id === 'M2' && t0.rounds.map((r) => r.id).join() === 'M2,M1', t0);
ok('חידון שלא פורסם במחזור לא נחשף', t0.rounds[0].q === false && t0.rows.B.q === null && t0.rows.B.p === 30 && t0.rows.A.p === null, t0.rows);
const t1 = await act('A', { action: 'roundTable', leagueId: 'L', matchId: 'M1' }); ok('מחזור קודם: שני האתגרים', t1.rows.A.p === 45 && t1.rows.A.q === 8 && t1.rows.B.p === null && t1.rows.B.q === 6, t1.rows);
const t3 = await act('A', { action: 'roundTable', leagueId: 'L', matchId: 'M3' }); ok('משחק שלא פורסם: בלי ניקוד', t3.id === null && Object.keys(t3.rows).length === 0, t3);
ok('רק חברי הליגה', (await act('C', { action: 'roundTable', leagueId: 'L' })).error === 'not_member');

console.log('\n── §925 ניחש 2:1');
await store.commitAll([{ path: 'predictions/M1_A', data: { uid: 'A', matchId: 'M1', m: 2, o: 1, dir: 'W', scorers: ['x'] } }, { path: 'predictions/M1_B', data: { uid: 'B', matchId: 'M1', dir: 'D' } }, { path: 'predictions/M3_A', data: { uid: 'A', matchId: 'M3', m: 5, o: 0 } }]);
const g1 = await act('B', { action: 'roundTable', leagueId: 'L', matchId: 'M1' }); ok('בליגה: רק התוצאה, או הכיוון. בלי שאר הניחוש', g1.rows.A.g === '2:1' && g1.rows.B.g === 'D' && !JSON.stringify(g1).includes('scorers'), g1.rows);
ok('משחק שלא פורסם: הניחוש לא נחשף', !JSON.stringify(await act('B', { action: 'roundTable', leagueId: 'L', matchId: 'M3' })).includes('5:0'));
const runOf = (openedAt) => buildScoringRun({ match: { id: 'Z', seasonId: 'S', status: 'pending', opponent: 'חיפה', kickoff: '2026-12-27T18:00:00.000Z', lockAt: '2026-12-27T18:00:00.000Z', squad: [], openedAt }, result: { m: 0, o: 1, ht: { m: 0, o: 0 }, scorers: [], assists: [], firstSubs: [], subScored: false }, predictions: { A: { m: 2, o: 1 }, B: { dir: 'W' }, C: { cs: 'Y' } }, profiles: { A: { nickname: 'א' }, B: { nickname: 'ב' }, C: { nickname: 'ג' } }, by: 'x', now: NOW }).writes.find((x) => x.path === 'predStandings/S_m_Z').data.top;
const n1 = runOf('2026-12-22T10:00:00.000Z'), n0 = runOf('2026-12-18T10:00:00.000Z'), gBy = (r) => Object.fromEntries(r.map((x) => [x.nickname, x.g ?? null]));
ok('בכללית: ממשחק שנפתח אחרי עדכון התקנון', gBy(n1)['א'] === '2:1' && gBy(n1)['ב'] === 'W' && gBy(n1)['ג'] === null && n1.every((r) => !('uid' in r)), n1);
ok('בכללית: משחק שנפתח לפני העדכון, או בלי תאריך - בלי ניחושים', [...n0, ...runOf(undefined)].every((r) => !('g' in r)), n0);
ok('הנוסח', [guessText('2:1'), guessText('W'), guessText('<b>'), guessText(undefined)].join('|') === 'ניחש 2:1|ניחש ניצחון||');

console.log('\n── §925 כבר בפנים');
await store.commitAll([{ path: 'quizProfiles/Q1', data: { uid: 'Q1', nickname: 'רק חידון', joinedAt: NOW } }, { path: 'members/Q1', data: { status: 'approved' } }, { path: 'members/N1', data: { status: 'approved' } }, { path: 'gameProfiles/X1', data: { nickname: 'נפסל', disqualified: true, joinedAt: NOW } }]);
const i1 = await act('A', { action: 'inside' }), nm1 = i1.list?.map((x) => x.name) || [];
ok('כולם פעם אחת, גם מי שרק בחידון, בלי מי שנפסל', i1.n === 4 && nm1.length === 4 && new Set(nm1).size === 4 && nm1.includes('רק חידון') && !nm1.includes('נפסל'), i1);
ok('רק שם ותמונה', i1.list.every((x) => Object.keys(x).every((k) => ['name', 'photo', 'p', 'q', 'me'].includes(k))) && i1.list.filter((x) => x.me).length === 1, i1.list);
ok('מי שרק בחידון רואה, מי שלא הצטרף לא', (await act('Q1', { action: 'inside' })).n === 4 && (await act('N1', { action: 'inside' })).error === 'not_joined');
await store.commit([{ path: 'gameProfiles/Y1', data: { nickname: 'חדשה', joinedAt: NOW } }]);
const at = async (iso) => (await handlePredictions('/pred/league', { idToken: 'A', action: 'inside' }, D, iso)).body;
ok('לא נבנה מחדש בכל כניסה, וכן אחרי 10 דקות אם נוסף מישהו', (await at(NOW)).n === 4 && (await at('2026-12-19T10:11:00.000Z')).n === 5);
{ const sids = (await store.getMany(['settings/predictions', 'settings/quiz'])), ps = sids.get('settings/predictions').data.seasonId, b = (await at('2026-12-19T10:11:10.000Z')).list.find((x) => x.name === names.B);
  await store.commitAll([{ path: `predMe/${ps}_B`, data: { uid: 'B', seasonId: ps, pos: 1, total: 100 } }, { path: `predMe/${ps}_A`, data: { uid: 'A', seasonId: ps, pos: null, total: 0 } }, { path: `predStandings/${ps}`, data: { seasonId: ps, scoringRun: 77, updatedAt: '2026-12-19T10:11:15.000Z', count: 1, top: [] } }]);
  const l = await at('2026-12-19T10:11:20.000Z'), get = (n) => l.list.find((x) => x.name === n);
  ok('§926: ניקוד חדש מסמן מיד מי כבר בטבלה, ומי שאופס נשאר עם 0', !!get(names.B).p && !get(names.A).p && l.n === 5, [b, l]);
  const z = zeroRows(l, 'p', 1, false); ok('§926: שורות האפס - בלי מי שכבר צבר, ואני פעם אחת', z.rows.length === 4 && !z.rows.some((x) => x.name === names.B) && z.rows.filter((x) => x.me).length === 1 && !z.more && zeroRows(l, 'p', 1, true).rows.length === 3, z);
  const big = { n: 500, list: Array.from({ length: 500 }, (_, i) => ({ name: 'x' + i, ...(i === 450 ? { me: 1 } : {}) })) }, zb = zeroRows(big, 'p', 0, false); ok('§926: רשימה ארוכה נחתכת ב-300 ואני תמיד בפנים; טבלה של 100 - בלי אפסים', zb.rows.length === 301 && zb.more && zb.rows.at(-1).me === 1 && zeroRows(big, 'p', 100, false).rows.length === 0 && zeroRows(null, 'p', 0).rows.length === 0); }
console.log('\n── §927 כולם גם במחזור ובחודש, ניחושים לפני הנעילה');
{ const T = (b) => act('A', { action: 'inside', ...b }), by = (r, n) => r.list.find((x) => x.name === n);
  const r1 = await T({ g: 'p', t: 'round', id: 'M1' }), r2 = await T({ g: 'q', t: 'round', id: 'M1' }), r3 = await T({ g: 'p', t: 'round', id: 'M1' });
  ok('מחזור: מסומן רק מי שמופיע בטבלה שלו', by(r1, names.A).t === 1 && !by(r1, names.B).t && by(r2, names.A).t === 1 && by(r2, names.B).t === 1 && !by(r2, 'רק חידון').t && JSON.stringify(r1.list) === JSON.stringify(r3.list), [r1, r2]);
  ok('שורות האפס של המחזור: כל השאר, פעם אחת', zeroRows(r1, 't', 1, true).rows.length === r1.n - 1);
  ok('משחק שלא פורסם או קלט לא תקין: שגיאה', (await T({ g: 'p', t: 'round', id: 'M3' })).error === 'bad_request' && (await T({ g: 'p', t: 'round', id: '../x' })).error === 'bad_request' && (await T({ g: 'z', t: 'round', id: 'M1' })).error === 'bad_request');
  const ps = (await doc('settings/predictions')).seasonId, qs = (await doc('settings/quiz')).seasonId;
  await store.commitAll([{ path: `predMe/${ps}_B`, data: { periods: { m1: { pos: 1, total: 30 } } }, merge: true }, { path: `quizMe/${qs}_A`, data: { uid: 'A', seasonId: qs, month: '2026-12', monthPos: 1 }, merge: true }]);
  const m1 = await T({ g: 'p', t: 'month', id: 'm1' }), m2 = await T({ g: 'q', t: 'month', id: '2026-12' });
  ok('חודש: בשני האתגרים', by(m1, names.B).t === 1 && !by(m1, names.A).t && by(m2, names.A).t === 1 && !by(m2, 'רק חידון').t, [m1, m2]);
  await store.commitAll([{ path: 'predMatches/N1', data: { id: 'N1', seasonId: ps, status: 'open', opponent: 'חדש', openedAt: '2026-12-21T10:00:00.000Z' } }, { path: 'predMatches/N0', data: { id: 'N0', seasonId: ps, status: 'open', opponent: 'ישן', openedAt: '2026-12-18T10:00:00.000Z' } },
    { path: 'predictions/N1_B', data: { uid: 'B', matchId: 'N1', m: 3, o: 1, dir: 'W', scorers: ['x'], ast: 'סוד' } }, { path: 'predictions/N0_B', data: { uid: 'B', matchId: 'N0', m: 3, o: 1 } }]);
  const q = (u, m) => act(u, { action: 'quizTable', leagueId: 'L', matchId: m }), g1 = await q('A', 'N1'), g0 = await q('A', 'N0');
  ok('חבר בליגה רואה תוצאה וכובשים לפני הנעילה, ולא את השאר', g1.rows.B.guess?.g === '3:1' && g1.rows.B.guess.s.join() === 'x' && !g1.rows.A.guess && !JSON.stringify(g1).includes('סוד'), g1.rows);
  ok('משחק שנפתח לפני עדכון התקנון: רק מצב, בלי ניחוש', !g0.rows.B.guess && g0.rows.B.now.p === 'started', g0.rows);
  ok('מי שלא בליגה לא רואה', (await q('C', 'N1')).error === 'not_member'); }
console.log('\n── §928 שינוי מקום מהמחזור הקודם');
{ const r = await act('A', { action: 'quizTable', leagueId: 'L' });
  ok('המחזור האחרון בכל אתגר והנקודות בו', r.last.p === 'M2' && r.last.q === 'M1' && r.last.all === 'M2' && r.rows.B.lp === 30 && r.rows.A.lp === 0 && r.rows.A.lq === 8 && r.rows.B.lq === 6, r);
  const now = { a: 50, b: 60, c: 10 }, was = { a: 50, b: 20, c: 10 }, mv = moves(['a', 'b', 'c'], (u) => now[u], (u) => was[u]);
  ok('עלה, ירד, ללא שינוי', mv.a === -1 && mv.b === 1 && mv.c === 0, mv);
  ok('אין מחזור קודם: אין חצים', Object.keys(moves(['a', 'b'], (u) => now[u], () => 0)).length === 0);
  ok('חץ רק כשיש שינוי, אותו צבע', delta(0) === '' && delta(null) === '' && delta(2).includes('▲2') && delta(-1).includes('▼1')); }
ok('הרשימה סגורה לקריאה ישירה', await assertFails(F.getDoc(F.doc(dbOf('A'), 'ylInside/list'))).then(() => true, () => false));

console.log('\n── מחיקת חשבון');
const c1 = await act('C', { action: 'photo', data: JPG }); await purgePlayer(store, 'C'); await purgeQuizPlayer(store, 'C'); ok('מי שמחק חשבון יורד מיד מ"כבר בפנים"', !(await at('2026-12-19T10:12:00.000Z')).list.some((x) => x.name === names.C)); ok('התמונה נמחקת עם החשבון', c1.s === 200 && !(await doc(`ylPhotos/${c1.photo}`)));

await env.cleanup();
console.log('\n── §939 מחיקת ליגה מהניהול');
await store.commitAll([{ path: 'leagues/DEL', data: { name: 'על', seasonId: 'S', managerUid: 'A', code: 'DELDEL', createdAt: NOW, memberUids: ['A', 'B'], photo: 'phL', members: { A: { name: 'א', joinedAt: NOW, photo: 'phA' }, B: { name: 'ב', joinedAt: NOW } } } }, { path: 'leagueInvites/DELDEL', data: { leagueId: 'DEL' } },
  { path: 'leagues/KEEP', data: { name: 'נשארת', seasonId: 'S', managerUid: 'A', code: 'KEEPKP', createdAt: NOW, memberUids: ['A'], members: { A: { name: 'א', joinedAt: NOW } } } }, { path: 'leagueInvites/KEEPKP', data: { leagueId: 'KEEP' } },
  { path: 'ylPhotos/phL', data: { x: 1 } }, { path: 'ylPhotos/phA', data: { x: 1 } }, { path: 'gameProfiles/A', data: { nickname: 'א', leagueIds: ['KEEP', 'DEL'] } }, { path: 'gameProfiles/B', data: { nickname: 'ב', leagueIds: ['DEL'] } }]);
{
  const me = await doc('predMe/S_A');
  const ins = await adm({ action: 'insights' });
  ok('§939 נתונים: מתי כל חבר הצטרף לליגה', ins.leagues?.find((x) => x.id === 'DEL')?.joined.B === NOW, ins.leagues || ins);
  const u = await act('A', { action: 'deleteLeague', leagueId: 'DEL', count: 2 });
  ok('אוהד לא יכול למחוק דרך הפעולה הזאת', u.s !== 200 && !!(await doc('leagues/DEL')), u);
  const c = await adm({ action: 'deleteLeague', leagueId: 'DEL', count: 1 });
  ok('מספר החברים השתנה: לא נמחק', c.s !== 200 && !!(await doc('leagues/DEL')) && (await doc('gameProfiles/B')).leagueIds.length === 1, c);
  const r = await adm({ action: 'deleteLeague', leagueId: 'DEL', count: 2 });
  ok('נמחקה: הליגה, הקוד והתמונות', r.s === 200 && !(await doc('leagues/DEL')) && !(await doc('leagueInvites/DELDEL')) && !(await doc('ylPhotos/phL')) && !(await doc('ylPhotos/phA')), r);
  const a = await doc('gameProfiles/A'), b = await doc('gameProfiles/B');
  ok('ירדה מהרשימה של כל חבר, והשאר נשאר', JSON.stringify(a.leagueIds) === '["KEEP"]' && b.leagueIds.length === 0 && a.nickname === 'א', { a, b });
  ok('ליגה אחרת והניקוד לא השתנו', !!(await doc('leagues/KEEP')) && !!(await doc('leagueInvites/KEEPKP')) && JSON.stringify(await doc('predMe/S_A')) === JSON.stringify(me));
  const log = await adm({ action: 'audit' });
  ok('נרשם ביומן עם השם', log.rows.some((x) => x.action === 'delete_league' && x.after.name === 'על' && x.after.members === 2), log.rows?.slice(0, 2));
  ok('מחיקה שנייה: הודעה ברורה', /כבר לא קיימת/.test(JSON.stringify(await adm({ action: 'deleteLeague', leagueId: 'DEL', count: 2 }))));
}
console.log('\n── §940 מי הזמין');
{
  const U = ['M', 'N', 'O', 'Q', 'R', 'T'], codes = {}, g = (c) => doc('leagueInvites/' + c);
  await store.commitAll(U.flatMap((u) => [{ path: 'members/' + u, data: { status: 'approved', firstName: u } }, { path: 'gameProfiles/' + u, data: { nickname: 'כינוי ' + u, joinedAt: NOW, leagueIds: u === 'M' ? ['IV'] : [] } }]));
  await store.commitAll([{ path: 'leagues/IV', data: { name: 'הזמנות', seasonId: 'S', managerUid: 'M', code: 'MANCDE', createdAt: NOW, memberUids: ['M'], members: { M: { name: 'מנהל', joinedAt: NOW } } } }, { path: 'leagueInvites/MANCDE', data: { leagueId: 'IV', blocked: [], createdAt: NOW } }]);
  const mine = async (u) => (await act(u, { action: 'myInvite', leagueId: 'IV' })), join = (u, code) => act(u, { action: 'join', code });
  ok('מי שלא בליגה לא מקבל קוד', (await mine('N')).s !== 200);
  const two = await Promise.all([mine('M'), mine('M')]); codes.M = two[0].code;
  ok('קוד אישי: 6 תווים, שונה מקוד הליגה, ותמיד אותו אחד', /^[A-Z2-9]{6}$/.test(codes.M) && codes.M !== 'MANCDE' && two[1].code === codes.M && (await mine('M')).code === codes.M, two);
  const pk = await act('N', { action: 'peek', code: codes.M });
  ok('הקישור האישי פותח את אותה הזמנה', pk.name === 'הזמנות' && pk.manager === 'מנהל' && pk.count === 1 && !('by' in pk), pk);
  await join('N', codes.M); codes.N = (await mine('N')).code; await join('O', codes.N); const old = await join('Q', 'MANCDE');
  ok('קוד הליגה הישן ממשיך לעבוד', old.s === 200 && (await doc('leagues/IV')).memberUids.length === 4, old);
  const iv = await act('M', { action: 'inviters', leagueId: 'IV' });
  ok('המנהל רואה: M הזמין את N, N הזמין את O, Q לא ידוע', iv.by.N?.uid === 'M' && iv.by.O?.uid === 'N' && iv.by.O.name === 'כינוי N' && !iv.by.Q, iv);
  ok('חבר רגיל לא רואה מי הזמין, וזה לא במסמך הליגה', (await act('N', { action: 'inviters', leagueId: 'IV' })).s !== 200 && !/joinedBy|"by"/.test(JSON.stringify(await doc('leagues/IV'))));
  const ai = (await adm({ action: 'insights' })).leagues.find((x) => x.id === 'IV');
  ok('מרכז הניהול: אותם נתונים', ai.by.N === 'M' && ai.by.O === 'N' && !ai.by.Q, ai);
  await act('M', { action: 'remove', leagueId: 'IV', memberUid: 'N' });
  ok('מי שהוסר לא חוזר - לא בקוד הליגה ולא בקישור של חבר אחר', (await join('N', 'MANCDE')).s !== 200 && (await join('N', codes.M)).s !== 200);
  ok('הקישור של מי שהוסר כבר לא מכניס', (await join('R', codes.N)).s !== 200 && (await act('R', { action: 'peek', code: codes.N })).s !== 200);
  ok('מי שהוזמן על ידו נשאר, בלי שם', (await act('M', { action: 'inviters', leagueId: 'IV' })).by.O?.name === '');
  codes.O = (await mine('O')).code; await join('T', codes.O); await act('O', { action: 'leave', leagueId: 'IV' });
  ok('מי שעזב מרצון: הקישור שלו ממשיך לעבוד', (await join('R', codes.O)).s === 200);
  await act('R', { action: 'leave', leagueId: 'IV' }); await join('R', 'MANCDE');
  ok('עזב וחזר מקוד הליגה: אין רישום ישן', !(await act('M', { action: 'inviters', leagueId: 'IV' })).by.R);
  await purgePlayer(store, 'O');
  ok('מחיקת חשבון: הקוד נמחק ולא נשאר רשום כמי שהזמין', !(await g(codes.O)) && !JSON.stringify(await g('MANCDE')).includes('"O"'), await g('MANCDE'));
  const n = (await doc('leagues/IV')).memberUids.length, left = Object.values((await g('MANCDE')).codes);
  const del = await adm({ action: 'deleteLeague', leagueId: 'IV', count: n });
  ok('מחיקת הליגה מוחקת גם את כל הקודים האישיים', del.s === 200 && left.length > 0 && !(await g('MANCDE')) && (await Promise.all(left.map(g))).every((x) => !x), { del, left });
}
console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
