// §1049 סיכום מחזור: מה קרה בכל מחזור של Yellow League, נשמר פעם אחת אחרי הנעילה.
//   ylRounds/{משחק}         - מספרים בלבד (מסך "מדידה").
//   ylRoundUsers/{משחק}_{n} - מצב מקוצר לכל אוהד: { uid: [ניחוש 0-2, חידון 0-2, ליגת חברים משותפת 0/1, מנהל 1] }. מי שהצטרף אחרי הנעילה לא מופיע.
// סגור לדפדפן: אין כלל ב-firestore.rules. מי שנפסל לא מופיע. מנהל נשמר (בשביל התזכורת שלו) ולא נספר בשום מספר. "לא הושלם" נקבע רק כאן, אחרי הנעילה.
import { STATUS } from '../engine/pipeline.mjs';
import { QUESTION_ORDER } from '../engine/scoring.mjs';
import { loadEntries, isFull } from './season.mjs';
import { tallyViews, tallyClicks } from './views.mjs';

const FIVE_KEYS = ['dir', 'exact', 'scorers', 'sub1', 'yc'];
const CHUNK = 5000, HALF_HOUR = 30 * 60000;
const ms = (d) => Date.parse(d);
export const quizState = (a) => (!a ? 0 : a.idx >= (a.order?.length || 5) ? 2 : 1); // הגיע לסוף השאלה האחרונה. done לבד לא מספיק: הוא נדלק גם כשהחידון ננעל באמצע
// §1048 המצב של אוהד במחזור, בכל הליגה: 0 לא שיחק, 1 שיחק ולא סיים הכול, 2 סיים לשחק. hasP / hasQ - אילו אתגרים היו במחזור
export const roundState = (p, q, hasP, hasQ) => (!p && !q ? 0 : (!hasP || p === 2) && (!hasQ || q === 2) ? 2 : 1);
export async function adminSet(store) { return new Set((await store.query('members', [['isAdmin', 'EQUAL', true]], { limit: 100 })).map((d) => d.id)); }
export const median = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
const chunks = (o) => { const k = Object.keys(o).sort(), out = []; for (let i = 0; i === 0 || i < k.length; i += CHUNK) out.push(Object.fromEntries(k.slice(i, i + CHUNK).map((u) => [u, o[u]]))); return out; };

// מחזורים שנספרים: ננעלו, ולא בוטלו. מהישן לחדש
export async function closedMatches(store, seasonId, now) {
  return (await store.query('predMatches', [['seasonId', 'EQUAL', seasonId]], { limit: 300 })).map((d) => d.data)
    .filter((m) => [STATUS.OPEN, STATUS.LOCKED, STATUS.PENDING, STATUS.PUBLISHED].includes(m.status) && ms(m.lockAt) <= ms(now)).sort((a, b) => ms(a.lockAt) - ms(b.lockAt));
}
export async function loadRoundUsers(store, seasonId) {
  const out = {};
  for (const { data: d } of await store.queryAll('ylRoundUsers', [['seasonId', 'EQUAL', seasonId]])) Object.assign((out[d.matchId] ||= {}), JSON.parse(d.s));
  return out;
}

/* בונה סיכום אם אין. prevUsers = המחזור הקודם ({uid: [p,q,lg]}), בשביל החזרה */
export async function ensureRound(store, match, now, prev = null) {
  if (await store.get(`ylRounds/${match.id}`)) return null;
  const lock = ms(match.lockAt), id = match.id;
  if (!(lock <= ms(now)) || match.status === STATUS.OPEN) return null; // הנעילה עצמה כותבת את predEntries
  const [G, Q, entries, atts, leagues, admins, evs, qz] = await Promise.all([
    store.queryAll('gameProfiles'), store.queryAll('quizProfiles'), loadEntries(store, [id]).then((e) => e[id]), store.queryAll('quizAttempts', [['matchId', 'EQUAL', id]]),
    store.queryAll('leagues', [['seasonId', 'EQUAL', match.seasonId]]), store.query('members', [['isAdmin', 'EQUAL', true]], { limit: 100 }), store.queryAll('events', [['type', 'EQUAL', 'league'], ['channel', 'EQUAL', id]]), store.get(`quizzes/${id}`),
  ]);
  const hasQ = atts.length > 0 || ['open', 'locked', 'published'].includes(qz?.data.status), fin = (x, q = hasQ) => x[0] === 2 && (!q || x[1] === 2); // סיים לשחק = כל האתגרים שהיו במחזור
  const adm = new Set(admins.map((d) => d.id)), bad = new Set([...G, ...Q].filter((p) => p.data.disqualified === true).map((p) => p.id));
  const joined = {}; for (const p of [...G, ...Q]) { const t = ms(p.data.joinedAt) || 0; joined[p.id] = Math.min(joined[p.id] ?? Infinity, t); }
  const att = Object.fromEntries(atts.map((d) => [d.data.uid, d.data]));
  const shared = new Set(); // ליגת חברים עם עוד מישהו, כבר לפני הנעילה
  for (const { data: l } of leagues) { const m = (l.memberUids || []).filter((u) => ms(l.members?.[u]?.joinedAt || l.createdAt) < lock); if (m.length > 1) m.forEach((u) => shared.add(u)); }
  const users = {}, full = (u) => (isFull(entries[u]) ? 2 : 1);
  for (const u of Object.keys(joined)) {
    if (bad.has(u)) continue;
    const p = entries[u] ? full(u) : 0, q = quizState(att[u]);
    if (p || q || joined[u] < lock) users[u] = [p, q, shared.has(u) ? 1 : 0, ...(adm.has(u) ? [1] : [])];
  }
  const L = Object.entries(users).filter(([, x]) => !x[3]), n = (f) => L.filter(([, x]) => f(x)).length, did = (x) => x[0] > 0 || x[1] > 0;
  const blank = {}; // איפה נשארה תשובה ריקה בניחוש חלקי. סדר המילוי עצמו לא נמדד
  for (const [u, x] of L) if (x[0] === 1) FIVE_KEYS.forEach((k) => { if (!(entries[u] & (1 << QUESTION_ORDER.indexOf(k)))) blank[k] = (blank[k] || 0) + 1; });
  const stop = {}, took = [];
  for (const [u, x] of L) {
    const a = att[u]; if (!a) continue;
    if (x[1] === 1) { const k = String(Math.min((a.idx || 0) + 1, 5)); stop[k] = (stop[k] || 0) + 1; continue; }
    const ends = Object.values(a.q || {}).map((s) => ms(s.lockedAt || s.deadline)).filter(Boolean), s = ms(a.startedAt), d = ends.length ? Math.max(...ends) - s : NaN;
    if (d > 0 && d <= HALF_HOUR) took.push(Math.round(d / 1000));
  }
  const first = {}, last = {}; // pred_start / pred_done: רק מי שהתחיל וסיים בתוך חצי שעה
  for (const { data: e } of evs) { const t = ms(e.createdAt), u = e.memberId; if (!u || !users[u] || users[u][3]) continue; if (e.blockId === 'pred_start') first[u] = Math.min(first[u] ?? Infinity, t); if (e.blockId === 'pred_done') last[u] = Math.min(last[u] ?? Infinity, t); }
  const gt = Object.keys(last).map((u) => last[u] - first[u]).filter((d) => d >= 0 && d <= HALF_HOUR).map((d) => Math.round(d / 1000));
  const ret = prev && (() => {
    const P = Object.entries(prev.users).filter(([, x]) => did(x) && !x[3]), pq = P.some(([, x]) => x[1] > 0), r = (f) => { const l = P.filter(([, x]) => f(x)); return [l.filter(([u]) => users[u] && did(users[u])).length, l.length]; };
    return { from: prev.id, all: r(() => true), both: r((x) => fin(x, pq)), part: r((x) => !fin(x, pq)), shared: r((x) => x[2] === 1), solo: r((x) => x[2] !== 1) };
  })();
  const v = tallyViews(evs, adm), fans = (k) => v.screens[k].fans;
  const doc = {
    matchId: id, seasonId: match.seasonId, opponent: match.opponent, home: match.home !== false, lockAt: match.lockAt, builtAt: new Date(now).toISOString(),
    n: { eligible: L.length, played: n(did), guess: n((x) => x[0] > 0), guessFull: n((x) => x[0] === 2), quiz: n((x) => x[1] > 0), quizDone: n((x) => x[1] === 2), both: n((x) => fin(x)), hasQuiz: hasQ, onlyGuess: n((x) => x[0] > 0 && !x[1]), onlyQuiz: n((x) => !x[0] && x[1] > 0), shared: n((x) => x[2] === 1) },
    blank, stop, time: { guess: median(gt), guessN: gt.length, quiz: median(took), quizN: took.length }, ret,
    views: v.fans ? { fans: v.fans, card: fans('card'), hub: fans('hub'), predict: fans('predict'), quiz: fans('quiz') } : null,
    clicks: (({ seen, any, hub, guess, quiz, join }) => (any ? { seen, any, hub: hub.fans, guess: guess.fans, quiz: quiz.fans, join: join.fans } : null))(tallyClicks(evs, adm)), // §1062
  };
  // הפירוט קודם, הסיכום אחרון: נפילה באמצע = נבנה מחדש בהרצה הבאה
  await store.commitAll(chunks(users).map((s, i) => ({ path: `ylRoundUsers/${id}_${i}`, data: { matchId: id, seasonId: match.seasonId, s: JSON.stringify(s) } })));
  await store.commit([{ path: `ylRounds/${id}`, data: doc }]);
  return doc;
}
// כל המחזורים שננעלו ועוד אין להם סיכום, לפי הסדר (כולל מחזורים שהיו לפני §1049). מחזיר גם את המצב של כל אוהד
export async function ensureRounds(store, seasonId, now) {
  const matches = await closedMatches(store, seasonId, now), have = new Set((await store.getMany(matches.map((m) => `ylRounds/${m.id}`))).keys()), built = [];
  let users = await loadRoundUsers(store, seasonId);
  for (let i = 0; i < matches.length; i++) {
    if (have.has(`ylRounds/${matches[i].id}`)) continue;
    const p = matches[i - 1];
    if (await ensureRound(store, matches[i], now, p && users[p.id] ? { id: p.id, users: users[p.id] } : null)) { built.push(matches[i].id); users = await loadRoundUsers(store, seasonId); }
  }
  return { matches, users, built };
}
// משחק שנפתח מחדש אחרי הנעילה: הסיכום נבנה שוב בנעילה הבאה
export async function dropRound(store, matchId) {
  const rows = await store.queryAll('ylRoundUsers', [['matchId', 'EQUAL', matchId]]);
  await store.commitAll([{ path: `ylRounds/${matchId}`, delete: true }, ...rows.map((r) => ({ path: r.path, delete: true }))]);
}
// מחיקת חשבון: המזהה יורד מהמסמכים המרוכזים. המספרים של מחזור שכבר סוכם לא משתנים
export async function forgetInPacks(store, uid) {
  let n = 0;
  for (const c of ['predEntries', 'ylRoundUsers', 'ylPushUsers']) for (const d of await store.queryAll(c)) {
    const o = JSON.parse(d.data.s || '{}'); if (!Object.hasOwn(o, uid)) continue;
    delete o[uid]; await store.commit([{ path: d.path, data: { s: JSON.stringify(o) }, merge: true, ifUpdateTime: d.updateTime }]); n++;
  }
  return n;
}
