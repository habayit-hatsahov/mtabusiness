// §1049 תזכורות לפי מצב האוהד, מסך השליחות, וסיכום המחזור. מחליף את quiz910 (תזכורת אחת בנוסח אחיד).
// הרצה: node tests/all.mjs push1049
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore, handlePredictions, runPredictions, purgePlayer } from '../../predictions/src/server/index.mjs';
import { groupOf, targetOf, linkOf, render, remindTime, reminderAt, autoTime, itemIdOf, GROUPS, DEFAULT_TEXT } from '../../predictions/src/server/push.mjs';
import { shabbatAt, quietReason, fitTime, sunset } from '../../predictions/src/engine/quiet.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '..', '..');
const pkg = existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG;
const { initializeTestEnvironment } = createRequire(pkg)('@firebase/rules-unit-testing');
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 700)); } };
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b });
const section = (s) => console.log('\n── ' + s);
const T = (s) => new Date(s).toISOString(), ms = Date.parse;

section('א. שבת ושעות שקטות');
const il = (t) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t);
ok('שקיעה 26.12.2026 בין 16:38 ל-16:45', il(sunset(2026, 12, 26)) >= '16:38' && il(sunset(2026, 12, 26)) <= '16:45', il(sunset(2026, 12, 26)));
ok('שקיעה 26.6.2027 בין 19:46 ל-19:53 (שעון קיץ)', il(sunset(2027, 6, 26)) >= '19:46' && il(sunset(2027, 6, 26)) <= '19:53', il(sunset(2027, 6, 26)));
eq('שישי 15:00 לא שבת, 16:15 שבת', [!!shabbatAt(ms('2026-12-25T13:00Z')), !!shabbatAt(ms('2026-12-25T14:15Z'))], [false, true]);
eq('שבת 17:00 שבת, 17:45 כבר לא', [!!shabbatAt(ms('2026-12-26T15:00Z')), !!shabbatAt(ms('2026-12-26T15:45Z'))], [true, false]);
eq('לילה', [quietReason(ms('2026-12-27T05:00Z')), quietReason(ms('2026-12-27T07:00Z')), quietReason(ms('2026-12-27T20:00Z'))], ['night', null, 'night']);
const M = { id: 'm20261227_ab12', seasonId: 's27', opponent: 'חיפלה', cards: true, home: true, status: 'open', kickoff: T('2026-12-27T18:00Z'), lockAt: T('2026-12-27T18:00Z'), openedAt: T('2026-12-21T20:45Z') };
const Z = { lockAt: T('2026-12-27T14:00Z') };
eq('בלי חידון: יום לפני', remindTime(M, null), reminderAt(M));
eq('ראשון 20:00: תזכורת במוצ"ש 20:00', T(autoTime(M, Z)), T('2026-12-26T18:00Z'));
const sat = { ...M, kickoff: T('2027-01-02T18:00Z'), lockAt: T('2027-01-02T18:00Z') };
eq('משחק במוצ"ש 20:00: המועד בשישי בערב נופל בשבת. אחרי צאת השבת יש יותר משעתיים', [il(autoTime(sat, null)) >= '17:30', il(autoTime(sat, null)) <= '17:50', autoTime(sat, null) > ms('2027-01-02T10:00Z')], [true, true, true]);
const satQ = autoTime(sat, { lockAt: T('2027-01-02T14:00Z') });
ok('אותו משחק, חידון שנסגר בשבת ב-16:00: יוצא לפני כניסת השבת', satQ && satQ < ms('2027-01-01T14:10Z') && !shabbatAt(satQ), satQ && T(satQ));
eq('נפתח בתוך השבת ונסגר בתוכה: אין שעה', fitTime(ms('2027-01-02T08:00Z'), { from: ms('2027-01-02T06:00Z'), first: ms('2027-01-02T14:00Z') }), null);
eq('02:00 בלילה: מקדימים ל-21:30 בערב שלפני', T(fitTime(ms('2026-12-29T00:00Z'), { from: ms('2026-12-27T00:00Z'), first: ms('2026-12-30T00:00Z') })), T('2026-12-28T19:30Z'));

section('ב. הקבוצות');
const g = (p, q, quizOpen = true, h = []) => groupOf({ p, q, quizOpen }, h);
eq('סיים הכול / סיים ניחוש והחידון סגור', [g(2, 2), g(2, 0, false), g(2, 1, false)], [null, null, null]);
eq('התחיל', [g(1, 0), g(1, 2), g(0, 1), g(2, 1)], ['mid', 'mid', 'mid', 'mid']);
eq('חסר אחד', [g(2, 0), g(0, 2), g(0, 1, false)], ['needQuiz', 'needGuess', 'needGuess']);
eq('לא התחיל: אף פעם / פספס 0, 1, 2 מחזורים', [g(0, 0, true, []), g(0, 0, true, [false]), g(0, 0, true, [true]), g(0, 0, true, [true, false]), g(0, 0, true, [true, false, false])], ['never', 'never', 'recent', 'recent', 'away']);
eq('הקישורים', [linkOf(targetOf('needQuiz', { q: 0, quizOpen: true })), linkOf(targetOf('mid', { q: 1, quizOpen: true })), linkOf(targetOf('mid', { q: 0, quizOpen: true })), linkOf(targetOf('recent', {})), linkOf('quiz', false)],
  ['/home.html?pred=yl&go=quiz', '/home.html?pred=yl&go=quiz', '/home.html?pred=yl&go=guess', '/home.html?pred=yl', '/home.html?pred=1']);
const R = (k, x) => render(DEFAULT_TEXT[k], { match: M, quiz: Z, now: T('2026-12-26T18:00Z'), ...x });
eq('התחיל: יחיד ורבים', [R('mid', { left: 1 }).title, R('mid', { left: 3 }).title], ['חסרה לך שאלה אחת מול חיפלה', 'חסרות לך 3 שאלות מול חיפלה']);
eq('חידון: השעה של החידון', R('needQuiz', { target: 'quiz' }).body, 'הניחוש שלך מול חיפלה נשמר. 5 שאלות, והחידון נסגר מחר ב-16:00.');
eq('ניחוש: השעה של הניחוש', R('needGuess', { target: 'guess' }).body, '5 ניחושים מול חיפלה. אפשר לנחש עד מחר ב-20:00.');
eq('שתי סגירות', R('recent').body, 'אפשר לצבור עוד נקודות. החידון נסגר מחר ב-16:00, והניחוש מחר ב-20:00.');
eq('בלי חידון', render(DEFAULT_TEXT.recent, { match: M, quiz: null, now: T('2026-12-26T18:00Z') }).body, 'אפשר לצבור עוד נקודות. הניחושים ננעלים מחר ב-20:00.');
eq('דרבי', render(DEFAULT_TEXT.recent, { match: { ...M, opponent: 'הפועל תל אביב' }, quiz: null, now: T('2026-12-26T18:00Z') }).title, 'המחזור לדרבי פתוח');
ok('כל הנוסחים בגבולות, בלי סוגריים', GROUPS.every((k) => { const x = R(k, { left: 4, target: 'quiz' }); return x.title.length <= 60 && x.body.length <= 160 && !/[{}]/.test(x.title + x.body); }));

section('ג. מול האמולטור');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n') } });
await env.clearFirestore();
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
const FULL = { dir: 'W', m: 1, o: 0, scorers: ['א'], sub1: 'ב', yc: 'o' }, HALF = { dir: 'W' }, DONE = { done: true, idx: 5, order: [1, 2, 3, 4, 5] }, MID = { done: false, idx: 2, order: [1, 2, 3, 4, 5] };
// שני מחזורים שעברו: P1, P2. [ניחוש, חידון] בכל מחזור, ואז מה שעשה עכשיו
const fans = {
  done: { h: [[FULL, DONE], [FULL, DONE]], now: [FULL, DONE] }, gmid: { h: [[FULL], [FULL]], now: [HALF] }, qmid: { h: [[FULL], [FULL]], now: [null, MID] }, needq: { h: [[FULL], [FULL]], now: [FULL] }, needg: { h: [[FULL], [FULL]], now: [null, DONE] },
  never: { h: [[], []], now: [] }, fresh: { h: null, now: [] }, spam: { h: [[FULL], [FULL]], now: [] }, recent: { h: [[FULL], []], now: [] }, away: { h: [[], []], now: [], old: true },
  off: { h: [[FULL], [FULL]], now: [], push: false }, notok: { h: [[FULL], [FULL]], now: [], tok: false }, basket: { h: [[FULL], [FULL]], now: [], sport: 'basketball' }, gone: { h: [[FULL], [FULL]], now: [], status: 'suspended' }, busy: { h: [[FULL], [FULL]], now: [] }, dq: { h: [[FULL], [FULL]], now: [], dq: true }, boss: { h: [[FULL], [FULL]], now: [], admin: true },
};
const P0 = { ...M, id: 'P0', status: 'published', kickoff: T('2026-12-07T18:00Z'), lockAt: T('2026-12-07T18:00Z') }, P1 = { ...M, id: 'P1', status: 'published', kickoff: T('2026-12-14T18:00Z'), lockAt: T('2026-12-14T18:00Z') }, P2 = { ...M, id: 'P2', status: 'published', kickoff: T('2026-12-21T18:00Z'), lockAt: T('2026-12-21T18:00Z') };
const doc = async (p) => (await store.get(p))?.data || null;
const play = (id, u, [p, a] = []) => [...(p ? [{ path: `predictions/${id}_${u}`, data: { uid: u, matchId: id, ...p } }] : []), ...(a ? [{ path: `quizAttempts/${id}_${u}`, data: { uid: u, matchId: id, startedAt: T('2026-12-20T10:00Z'), q: {}, ...a } }] : [])];
const S0 = { enabled: true, testersOnly: false, seasonId: 's27', autoOpen: false };
await store.commitAll([
  { path: 'settings/predictions', data: S0 }, { path: 'settings/quiz', data: { enabled: true, testersOnly: false, seasonId: '2026-27' } }, { path: 'members/ADMIN', data: { status: 'approved', isAdmin: true } },
  ...[P0, P1, P2, M].flatMap((m) => [{ path: `predMatches/${m.id}`, data: m }]), { path: `quizzes/${M.id}`, data: { matchId: M.id, status: 'open', lockAt: Z.lockAt } },
  ...Object.entries(fans).flatMap(([u, f]) => [
    { path: `members/${u}`, data: { status: f.status || 'approved', ...(f.admin ? { isAdmin: true } : {}), ...(f.sport ? { fanSport: f.sport } : {}), ...(f.tok === false ? {} : { nativePushTokens: { t: { token: 'x' } } }) } },
    { path: `gameProfiles/${u}`, data: { nickname: u, pushOptIn: f.push !== false, joinedAt: f.h ? T('2026-12-01T10:00Z') : T('2026-12-22T10:00Z'), ...(f.dq ? { disqualified: true } : {}) } }, { path: `quizProfiles/${u}`, data: { uid: u, nickname: u, joinedAt: f.h ? T('2026-12-01T10:00Z') : T('2026-12-22T10:00Z') } },
    ...(f.h ? [...play('P1', u, f.h[0]), ...play('P2', u, f.h[1])] : []), ...(f.old ? play('P0', u, [FULL]) : []), ...play(M.id, u, f.now) ]),
  { path: 'members/busy/inbox/other1', data: { title: 'x', pushed: true, sentAt: T('2026-12-26T10:00Z') } }, { path: 'members/recent/inbox/other2', data: { title: 'x', pushed: false, sentAt: T('2026-12-26T10:00Z') } }, { path: 'members/never/inbox/other3', data: { title: 'x', pushed: true, sentAt: T('2026-12-25T10:00Z') } },
  { path: 'members/spam/inbox/other4', data: { title: 'x', pushed: true, sentAt: T('2026-12-26T18:50Z') } },
  { path: 'leagues/L1', data: { seasonId: 's27', name: 'ל', managerUid: 'done', createdAt: T('2026-12-02T10:00Z'), memberUids: ['done', 'recent'], members: { done: { name: 'a', joinedAt: T('2026-12-02T10:00Z') }, recent: { name: 'b', joinedAt: T('2026-12-23T10:00Z') } } } },
]);
const sent = {}, order = [];
const D = { store, wave: 4, alertAdmins: async () => {}, limited: () => false, uidFromIdToken: async (t) => t, verifyAdmin: async (t) => { if (t !== 'ADMIN') throw new Error('x'); return t; },
  sendPush: async (uid, _t, m) => { order.push(uid); sent[uid] = m; return { sent: uid === 'needg' ? 0 : 1 }; } };
const cron = (now) => runPredictions(store, D, T(now)), adm = (b, now) => handlePredictions('/pred/admin', { idToken: 'ADMIN', ...b }, D, T(now));
const many = async (now, n = 6) => { let r; for (let i = 0; i < n; i++) { r = await cron(now); if (r.errors.length) ok('בלי שגיאות', false, r.errors); } return r; };
const RUN = `ylPushRuns/${M.id}_${Math.floor(ms(M.lockAt) / 60000)}`, SAT8 = '2026-12-26T18:01Z';

await many(SAT8); eq('המתג הראשי כבוי: לא יוצא כלום ולא נרשמת שליחה', [order, await doc(RUN)], [[], null]);
let r = (await adm({ action: 'pushes' }, '2026-12-26T12:00Z')).body;
eq('המסך כשהמתג כבוי', [r.master, r.upcoming[0].state, r.upcoming[0].at], [false, 'off', T('2026-12-26T18:00Z')]);
eq('הערכה: כמה בכל קבוצה', r.upcoming[0].est.n, { mid: 2, needQuiz: 1, needGuess: 1, never: 2, recent: 5, away: 1 });
ok('בלי מזהים בתשובת המסך', !/"(gmid|basket|busy|notok)"/.test(JSON.stringify(r)));

section('ד. הדלקה אחרי המועד, שבת, ביטול ומועד');
await adm({ action: 'settings', patch: { autoPush: true } }, '2026-12-26T18:30Z');
await many('2026-12-26T18:35Z'); eq('הודלק אחרי המועד: לא יוצא לבד', order, []);
eq('והמסך אומר את זה', (await adm({ action: 'pushes' }, '2026-12-26T18:35Z')).body.upcoming[0].state, 'late');
const setS = (x) => store.commit([{ path: 'settings/predictions', data: { ...S0, autoPush: true, ...x } }]);
await setS({ autoPushAt: T('2026-12-26T08:00Z') });
const plan = (b, now = '2026-12-26T08:00Z') => adm({ action: 'pushPlan', matchId: M.id, ...b }, now), err = async (p) => (await p).body.error || 'ok';
eq('מועד: שבת, לילה, עבר, קרוב לנעילה, לא תאריך', [await err(plan({ sendAt: T('2026-12-26T10:00Z') })), await err(plan({ sendAt: T('2026-12-26T21:00Z') })), await err(plan({ sendAt: T('2026-12-24T10:00Z') })), await err(plan({ sendAt: T('2026-12-27T13:45Z') })), await err(plan({ sendAt: 'x' }))], ['shabbat', 'night', 'past', 'too_late', 'bad_date']);
ok('ההודעה על שבת אומרת ממתי אפשר', /אפשר אחרי 17:\d\d/.test((await plan({ sendAt: T('2026-12-26T10:00Z') })).body.msg));
eq('נוסח: ארוך, סוגריים לא מוכרים', [await err(plan({ group: 'recent', title: 'א'.repeat(61) })), await err(plan({ group: 'recent', body: 'שלום {שם}' })), await err(plan({ group: 'recent', body: 'שלום {מול' })), await err(plan({ group: 'zzz', body: 'a' }))], ['too_long', 'bad_token', 'bad_token', 'bad_request']);
await plan({ off: true }); await many(SAT8); eq('בוטל: לא יוצא', [order, (await adm({ action: 'pushes' }, SAT8)).body.upcoming[0].state], [[], 'cancelled']);
await plan({ off: false }); eq('הוחזר', (await adm({ action: 'pushes' }, '2026-12-26T16:00Z')).body.upcoming[0].state, 'planned');
await plan({ sendAt: T('2026-12-26T19:00Z') }); await many('2026-12-26T18:30Z'); eq('מועד מאוחר יותר: עוד לא', order, []);
eq('מנהל בלבד', (await handlePredictions('/pred/admin', { idToken: 'done', action: 'pushPlan', matchId: M.id, off: true }, D, T(SAT8))).status, 401);

section('ה. השליחה');
await plan({ group: 'recent', title: 'בואו {מול}' }); await adm({ action: 'pushConfig', group: 'away', off: true }, '2026-12-26T08:00Z');
await cron('2026-12-26T19:01Z'); eq('בין מנות: אי אפשר לשנות', await err(plan({ off: true }, '2026-12-26T19:02Z')), 'started');
await many('2026-12-26T19:05Z');
eq('מי קיבל', Object.keys(sent).sort(), ['basket', 'boss', 'fresh', 'gmid', 'needg', 'needq', 'never', 'qmid', 'recent']);
eq('נוסח שהוחלף למחזור הזה', sent.recent.title, 'בואו מול חיפלה');
eq('התחיל חידון: כמה נשארו, והקישור לחידון עם מזהה ההודעה', [sent.qmid.title, sent.qmid.data.link], ['חסרות לך 3 שאלות מול חיפלה', `/home.html?pred=yl&go=quiz&mi=${itemIdOf(M)}`]);
eq('התחיל ניחוש', [sent.gmid.title, sent.gmid.data.link.split('&mi')[0]], ['חסרות לך 4 שאלות מול חיפלה', '/home.html?pred=yl&go=guess']);
ok('מזהה ההודעה עובר את הבדיקה של דף הבית', /^[A-Za-z0-9_-]{6,40}$/.test(itemIdOf(M)));
eq('בתיבה: אותו קישור', (await doc(`members/needq/inbox/${itemIdOf(M)}`)).link, '/home.html?pred=yl&go=quiz');
let run = await doc(RUN);
eq('מי שקיבל פוש ב-20 השעות האחרונות מחכה', [run.state, run.later, run.retryAt], ['wait', ['busy'], T('2026-12-27T07:00Z')]); // 20 שעות עוברות ב-08:00, והשליחה מתחילה ב-09:00
eq('כל סיבה', Object.entries(run.skips).sort(), [['complete', 1], ['group_off', 1], ['no_token', 1], ['not_player', 2], ['recent_push', 1]]);
const sorted = (o) => Object.fromEntries(Object.entries(o).sort());
eq('המספרים לפי קבוצה', sorted(run.counts), sorted({ recent: { sent: 3, failed: 0 }, never: { sent: 2, failed: 0 }, mid: { sent: 2, failed: 0 }, needGuess: { sent: 0, failed: 1 }, needQuiz: { sent: 1, failed: 0 } }));
const n0 = order.length; await many('2026-12-26T19:20Z'); eq('אף אחד לא מקבל פעמיים', order.length, n0);

section('ו. הסבב השני');
await many('2026-12-27T06:30Z'); eq('08:30: עוד לא', !!sent.busy, false);
await store.commit([{ path: `predictions/${M.id}_recent`, data: { uid: 'recent', matchId: M.id, ...FULL } }]);
await many('2026-12-27T07:01Z'); ok('09:01: מי שחיכה קיבל, והשעה בטקסט מעודכנת', /היום ב-16:00/.test(sent.busy?.body || ''), sent.busy);
run = await doc(RUN); eq('הסתיים, ורשימת הממתינים נמחקה', [run.state, run.later, run.counts.recent.sent], ['done', [], 4]);
eq('מי שקיבל פוש ממש לפני: אין זמן לסבב נוסף', !!sent.spam, false);
r = (await adm({ action: 'pushes' }, '2026-12-27T07:10Z')).body;
eq('במסך: נשלח, עם המספרים', [r.sent.length, r.sent[0].counts.recent.sent, r.upcoming[0].state], [1, 4, 'sent']);

section('ז. סיכום המחזור');
await store.commit([...play(M.id, 'gmid', [FULL]), { path: `members/gmid/inbox/${itemIdOf(M)}`, data: { pushOpenedAt: T('2026-12-26T19:10Z') }, merge: true }, { path: `members/busy/inbox/${itemIdOf(M)}`, data: { pushOpenedAt: T('2026-12-27T07:10Z') }, merge: true },
  ...[['card', 'never'], ['hub', 'gmid'], ['predict', 'gmid'], ['pred_start', 'gmid'], ['card', 'boss']].map(([b, u], i) => ({ path: `events/e${i}`, data: { type: 'league', channel: M.id, blockId: b, memberId: u, sessionId: 's' + i, createdAt: T('2026-12-26T19:10Z') } })), { path: 'events/e9', data: { type: 'league', channel: M.id, blockId: 'pred_done', memberId: 'gmid', sessionId: 's9', createdAt: T('2026-12-26T19:12Z') } }]);
await many('2026-12-27T18:01Z', 4);
const rd = await doc(`ylRounds/${M.id}`); // רשומים שנספרים: כולם חוץ מהמנהל ומי שנפסל
eq('מספרים', rd?.n, { eligible: 15, played: 6, guess: 4, guessFull: 4, quiz: 3, quizDone: 2, both: 1, hasQuiz: true, onlyGuess: 3, onlyQuiz: 2, shared: 2 });
eq('חידון שלא הושלם: באיזו שאלה נעצר', rd.stop, { 3: 1 });
eq('חזרה מהמחזור הקודם', [rd.ret.from, rd.ret.all[1] > 0, rd.ret.both[1]], ['P2', true, 1]);
eq('כניסות בלי מנהלים, וזמן מילוי', [rd.views.card, rd.views.hub, rd.time.guess, rd.time.guessN], [1, 1, 120, 1]);
ok('בסיכום אין מזהים', !/gmid|needq|busy/.test(JSON.stringify(rd)));
const res = (await doc(RUN)).result;
eq('תוצאות: התחיל והשלים אחרי שנכנס מההתראה', res.mid, { sent: 2, opened: 1, played: 1, goal: 1, direct: 1 });
eq('השלים בלי לפתוח את ההתראה: לא נספר כקשר ישיר', [res.recent.goal, res.recent.direct, res.recent.opened], [1, 0, 1]);
r = (await adm({ action: 'rounds' }, '2026-12-27T18:10Z')).body;
eq('מסך מדידה: כל המחזורים, גם הישנים, מהחדש לישן', [r.rounds.map((x) => x.matchId), !!r.rounds[0].push], [[M.id, 'P2', 'P1', 'P0'], true]);
const nR = order.length; await many('2026-12-27T18:20Z', 2); eq('אחרי הנעילה לא יוצא כלום', order.length, nR);

section('ח. מחיקת חשבון ופרטיות');
await purgePlayer(store, 'gmid', T('2026-12-27T18:30Z'));
const packs = [...await store.queryAll('ylRoundUsers'), ...await store.queryAll('ylPushUsers'), ...await store.queryAll('predEntries')];
ok('המזהה ירד מכל המסמכים המרוכזים', packs.length > 3 && !packs.some((d) => 'gmid' in JSON.parse(d.data.s)));
ok('ואחרים נשארו', packs.some((d) => 'busy' in JSON.parse(d.data.s)));
const { assertFails } = createRequire(pkg)('@firebase/rules-unit-testing'), { doc: fdoc, getDoc } = createRequire(pkg)('firebase/firestore'), me = env.authenticatedContext('busy').firestore();
let closed = 0; for (const p of ['ylPush/config', RUN, `ylPushUsers/${M.id}_1_0`, `ylRounds/${M.id}`, 'ylRoundUsers/x']) { try { await assertFails(getDoc(fdoc(me, p))); closed++; } catch { /* פתוח */ } }
eq('סגור לאוהד', closed, 5);

await env.cleanup();
console.log(`\n${fail ? '✗' : '✓'} ${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
