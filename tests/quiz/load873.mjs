// §873 ליגת הידע - סימולציית עומס ועלות מול האמולטור. סופרת בקשות לוורקר, קריאות וכתיבות ב-Firestore
// וקריאות רשת מהוורקר (subrequests) לכל ניסיון, ומחשבת ל-5,000 משתתפים מול המכסות.
// הרצה: בתוך tests/quiz/run.sh (אחרי הבדיקות), או: node load873.mjs [N]   (ברירת מחדל N=300)
import { createStore } from '../../predictions/src/server/store.mjs';
import { handleQuiz, runQuiz } from '../../predictions/src/quiz/index.mjs';

const N = Number(process.argv.find((a) => /^\d+$/.test(a)) || 300), PAR = 50, TARGET = 5000;
const base = `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1`;
await fetch(base.replace('/v1', '') + '/emulator/v1/projects/demo-yellowzone/databases/(default)/documents', { method: 'DELETE' });
const net = { calls: 0, tx: 0 };
const fetchFn = async (u, o) => { net.calls++; if (u.endsWith(':beginTransaction')) net.tx++; return fetch(u, o); };
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base, fetchFn });
const D = { store, uidFromIdToken: async (t) => t, verifyAdmin: async (t) => t, limited: () => false, alertAdmins: async () => {} };
const T = (ms) => new Date(ms).toISOString();
let seed = 7; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);

const Q = [
  { id: 'a', source: 'https://example.org/s', type: 'mc', text: 'x', options: ['1', '2', '3', '4'], answer: 1 },
  { id: 'b', source: 'https://example.org/s', type: 'year', text: 'x', answer: 1906, range: [1900, 2030] },
  { id: 'c', source: 'https://example.org/s', type: 'score', text: 'x', answer: [2, 1] },
  { id: 'd', source: 'https://example.org/s', type: 'typed', text: 'x', accept: ['ערן זהבי', 'זהבי'], tests: { pos: ['ערן זהבו'], neg: ['זהב'] } },
  { id: 'e', source: 'https://example.org/s', type: 'order', text: 'x', items: [{ id: 'x', t: '1' }, { id: 'y', t: '2' }, { id: 'z', t: '3' }] },
];
const VAL = { mc: () => Math.floor(rnd() * 4), year: () => 1900 + Math.floor(rnd() * 20), score: () => [Math.floor(rnd() * 3), 1], typed: () => (rnd() < 0.6 ? 'זהבי' : 'לא יודע'), order: () => (rnd() < 0.5 ? ['x', 'y', 'z'] : ['z', 'y', 'x']) };
const KICK = Date.parse('2027-02-10T18:00:00Z');
const uids = Array.from({ length: N }, (_, i) => 'L' + String(i).padStart(5, '0'));
const w = [{ path: 'settings/quiz', data: { enabled: true, testersOnly: false, seasonId: 'load' } }, { path: 'predMatches/LM', data: { id: 'LM', opponent: 'יריבה', kickoff: T(KICK), lockAt: T(KICK), status: 'open' } }];
for (const u of uids) w.push({ path: `members/${u}`, data: { status: 'approved', birthDate: '1990-01-01' } }, { path: `quizProfiles/${u}`, data: { uid: u, nickname: 'אוהד ' + u.slice(-3), joinedAt: T(KICK - 9e8), terms: 'quiz-v1' } });
await store.commitAll(w);
const t0 = KICK - 5 * 86400000;
await handleQuiz('/quiz/admin', { idToken: 'A', action: 'upsert', matchId: 'LM', questions: Q }, D, T(t0));
await handleQuiz('/quiz/admin', { idToken: 'A', action: 'approve', matchId: 'LM' }, D, T(t0 + 1000));
await runQuiz(store, D, T(t0 + 60000));

const snap = () => ({ ...store.stats, net: net.calls, tx: net.tx });
const diff = (a, b) => Object.fromEntries(Object.keys(b).map((k) => [k, b[k] - a[k]]));
const counters = { req: 0, maxNet: 0, errors: 0, busy: 0 };
let solo = false; // המקסימום לבקשה נמדד רק כשאוהד אחד משחק לבד (במקביל המונה משותף)
async function call(uid, body, now) {
  const before = net.calls;
  const r = await handleQuiz('/quiz/league', { idToken: uid, ...body }, D, T(now));
  counters.req++; if (solo) counters.maxNet = Math.max(counters.maxNet, net.calls - before);
  if (r.status !== 200) { counters.errors++; if (r.status === 409) counters.busy++; }
  return r;
}
// התנהגות: 1-3 שינויי בחירה לשאלה, אישור. 10% - הזמן נגמר בשאלה. 5% - יציאה וחזרה (resume). 3% - "התחל" כפול
async function player(uid, start) {
  let t = start, seq = 1;
  let r = await call(uid, { action: 'start', matchId: 'LM' }, t);
  if (rnd() < 0.03) await call(uid, { action: 'start', matchId: 'LM' }, t + 300);
  for (let i = 0; i < 5 && r.body.q; i++) {
    const q = r.body.q, type = q.type;
    if (rnd() < 0.1) { t = Date.parse(q.deadline) + 400; r = await call(uid, { action: 'next', matchId: 'LM', qid: q.id }, t); continue; }
    const k = 1 + Math.floor(rnd() * 3);
    let v;
    for (let j = 0; j < k; j++) { t += 800 + rnd() * 1500; v = VAL[type](); await call(uid, { action: 'select', matchId: 'LM', qid: q.id, value: v, seq: seq++ }, t); }
    if (rnd() < 0.05) await call(uid, { action: 'resume', matchId: 'LM' }, t + 100);
    t += 300; r = await call(uid, { action: 'next', matchId: 'LM', qid: q.id, value: v, seq: seq++ }, t);
  }
}
const s0 = snap(), wall0 = Date.now();
solo = true; await player(uids[0], t0 + 3600000); solo = false;
for (let i = 1; i < N; i += PAR) await Promise.all(uids.slice(i, i + PAR).map((u, j) => player(u, t0 + 3600000 + (i + j) * 2000)));
const play = diff(s0, snap()), wallPlay = Date.now() - wall0;
await runQuiz(store, D, T(Date.parse((await store.get('quizzes/LM')).data.lockAt) + 60000));
await store.commit([{ path: 'predMatches/LM', data: { status: 'published' }, merge: true }]);
const s1 = snap(), wall1 = Date.now();
const pubLog = await runQuiz(store, D, T(KICK + 3 * 3600000));
const pub = diff(s1, snap()), wallPub = Date.now() - wall1;
const s2 = snap();
await runQuiz(store, D, T(KICK + 4 * 3600000));
const idle = diff(s2, snap());
const qz = (await store.get('quizzes/LM')).data;

const per = (x) => x / N;
const r1 = (x) => Math.round(x * 10) / 10;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const reqPer = per(counters.req), wrPer = per(play.writes), rdPer = per(play.reads);
const pubWrPer = per(pub.writes), pubRdPer = per(pub.reads);
const at = (n) => ({ req: n * reqPer, writes: n * (wrPer + pubWrPer), reads: n * (rdPer + pubRdPer) });
const X = at(TARGET);
// מחירים: Workers Paid - 10M בקשות בחודש כלולות, אחר כך 0.30$ למיליון. Firestore: הקריאה נמדדה ~₪1.7 למיליון (28.10, החשבון בפועל),
// כתיבה = פי 3 מקריאה במחירון (יחס קבוע), כלומר ~₪5.1 למיליון. 20K כתיבות ו-50K קריאות ביום חינם.
const ILS_READ_M = 1.7, ILS_WRITE_M = 5.1;
const costIls = (x) => (Math.max(0, x.reads - 50000) / 1e6) * ILS_READ_M + (Math.max(0, x.writes - 20000) / 1e6) * ILS_WRITE_M;
console.log(`\n── סימולציית עומס: ${N} משתתפים בחידון אחד (${PAR} במקביל), אמולטור`);
console.log(`  פורסם: ${qz.status}, ${qz.players} משתתפים, ${pubLog.did?.[0]?.mode || '-'} · שגיאות: ${counters.errors} (busy ${counters.busy}) · זמן משחק בסימולציה ${r1(wallPlay / 1000)} שנ', פרסום ${r1(wallPub / 1000)} שנ'`);
console.log(`  לניסיון: ${r1(reqPer)} בקשות לוורקר · ${r1(wrPer)} כתיבות · ${r1(rdPer)} קריאות · ${r1(per(play.net))} קריאות רשת מהוורקר (מקסימום לבקשה אחת: ${counters.maxNet}) · ${r1(per(play.tx))} טרנזקציות`);
console.log(`  הפרסום: ${fmt(pub.writes)} כתיבות, ${fmt(pub.reads)} קריאות (${r1(pubWrPer)} / ${r1(pubRdPer)} למשתתף) · cron בלי עבודה: ${idle.reads} קריאות, ${idle.writes} כתיבות`);
console.log(`\n── ל-${fmt(TARGET)} משתתפים בחידון:`);
console.log(`  בקשות לוורקר: ${fmt(X.req)}  (מכסת החינם של Workers: 100,000 ביום. בתוכנית Paid: 10M בחודש כלולות)`);
console.log(`  כתיבות Firestore: ${fmt(X.writes)}  (חינם: 20,000 ביום) · קריאות: ${fmt(X.reads)}  (חינם: 50,000 ביום)`);
console.log(`  עלות Firestore לחידון מעבר לחינם: כ-₪${r1(costIls(X))} · ל-8 חידונים בחודש: כ-₪${r1(costIls(X) * 8)}`);
console.log(`  Workers לחודש (8 חידונים): ${fmt(X.req * 8)} בקשות - אנחנו ב-Workers Paid (25.10): בתוך ה-10M הכלולות ב-5$, ₪0 נוספים`);
for (const n of [1000, 5000, 10000]) { const y = at(n), c = costIls(y); console.log(`  ${fmt(n)} משתתפים: ${fmt(y.req)} בקשות · ${fmt(y.writes)} כתיבות · ${fmt(y.reads)} קריאות · כ-₪${Math.round(c * 100) / 100} למשחק, כ-₪${r1(c * 8)} לחודש (8 משחקים)`); }
console.log(`  cron כבוי/בלי עבודה כל 5 דקות: ${idle.reads * 288} קריאות ביום`);
const okRun = qz.status === 'published' && qz.players === N && counters.errors === 0;
console.log(okRun ? '\nסימולציה: עבר' : '\nסימולציה: נכשל');
process.exit(okRun ? 0 : 1);
