// §925 (רמי 19.12): כל מי שהצטרף ל-Yellow League, שם ותמונה בלבד. בלי ניקוד ובלי מזהים.
// §926 (רמי 19.12): כולם מופיעים גם בטבלה של העונה, עם 0. p / q = כבר יש לו ניקוד בניחוש / בחידון (אז הוא כבר בטבלה), me = אני.
// הרשימה נשמרת ב-ylInside/list (אין כלל בחוקים = רק הוורקר), כדי שלא נקרא את כל הפרופילים בכל כניסה לטבלה:
// ניקוד חדש (calcRun / scoringRun) = בנייה מחדש מיד, כדי שאף אחד לא יופיע פעמיים. מספר המצטרפים:
// בודקים פעם ב-10 דקות אם המספר השתנה, ובונים מחדש רק אם כן, או אחרי 3 שעות (שמות ותמונות שהוחלפו).
import { requirePlayer, PredError } from './leagues.mjs';
import { loadBlocked, safeName } from './names.mjs';

const DOC = 'ylInside/list', CHECK = 10 * 60e3, REBUILD = 3 * 3600e3, MAX = 1000;
// §927 (רמי): גם במחזור ובחודש כולם מופיעים, ולכן המקום הוא מתוך כל מי שהצטרף. body = { g: 'p' / 'q', t: 'round' / 'month', id } -
// t:1 = כבר מופיע בטבלה הזאת. נשמר ליד הרשימה (tb, לפי המיקום בה), ותקף רק לאותה בנייה של הרשימה
export async function insideList(store, uid, body, now) {
  const { profile } = await requirePlayer(store, uid, { joined: false });
  if (!profile && !(await store.get(`quizProfiles/${uid}`))) throw new PredError('not_joined', 'קודם מצטרפים ל-Yellow League');
  const t = Date.parse(now), [c, blocked, set] = await Promise.all([store.get(DOC), loadBlocked(store), store.getMany(['settings/predictions', 'settings/quiz'])]);
  const ps = set.get('settings/predictions')?.data?.seasonId, qs = set.get('settings/quiz')?.data?.seasonId, st = await store.getMany([...(ps ? [`predStandings/${ps}`] : []), ...(qs ? [`quizStandings/${qs}`] : [])]);
  const p = st.get(`predStandings/${ps}`)?.data, q = st.get(`quizStandings/${qs}`)?.data, run = JSON.stringify([ps, p?.scoringRun, p?.updatedAt, p?.count, qs, q?.matchId, q?.calcRun, q?.n]);
  let d = c?.data;
  if (d?.run !== run) d = null;
  if (!d || t - d.chk >= CHECK) {
    const sum = (await Promise.all([store.count('gameProfiles'), store.count('quizProfiles')])).join();
    if (d && d.sum === sum && t - d.built < REBUILD) await store.commit([{ path: DOC, data: { chk: t }, merge: true }]);
    else { d = { sum, run, built: t, chk: t, ...(await build(store, ps, qs)) }; await store.commit([{ path: DOC, data: d }]); }
  }
  const raw = JSON.parse(d.s), inT = body?.t ? await inTable(store, d, raw, body, ps, qs) : null;
  return { n: d.n, list: raw.map(([name, photo, id, f], i) => ({ name: safeName(name, blocked), ...(photo ? { photo } : {}), ...(f & 1 ? { p: 1 } : {}), ...(f & 2 ? { q: 1 } : {}), ...(inT?.has(i) ? { t: 1 } : {}), ...(id === uid ? { me: 1 } : {}) })) };
}
async function inTable(store, d, raw, { g, t, id }, ps, qs) {
  if (!['p', 'q'].includes(g) || !['round', 'month'].includes(t) || typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new PredError('bad_request', 'בקשה לא תקינה');
  const sid = g === 'p' ? ps : qs, key = [g, t, id].join('|'); let tb = null; try { tb = JSON.parse(d.tb); } catch { /* עוד לא נשמר */ }
  if (tb?.b !== d.built) tb = { b: d.built, k: {} };
  if (Object.hasOwn(tb.k, key)) return new Set(tb.k[key]);
  let who = [];
  if (!sid) return new Set();
  if (t === 'round') {
    const m = (await store.get(g === 'p' ? `predMatches/${id}` : `quizzes/${id}`))?.data; // רק משחק שפורסם
    if (m?.seasonId !== sid || m.status !== 'published') throw new PredError('bad_request', 'המחזור הזה עוד לא פורסם');
    who = (await store.queryAll(g === 'p' ? 'predScores' : 'quizResults', [['matchId', 'EQUAL', id]])).map((r) => r.data.uid);
  } else who = (await store.queryAll(g === 'p' ? 'predMe' : 'quizMe', [['seasonId', 'EQUAL', sid]])).filter(({ data: x }) => (g === 'p' ? x.periods?.[id]?.pos : x.month === id && x.monthPos)).map((r) => r.data.uid);
  const s = new Set(who), idx = raw.flatMap((r, i) => (s.has(r[2]) ? [i] : []));
  tb.k = Object.fromEntries([...Object.entries(tb.k), [key, idx]].slice(-80));
  await store.commit([{ path: DOC, data: { tb: JSON.stringify(tb) }, merge: true }]);
  return new Set(idx);
}
async function build(store, ps, qs) {
  const mine = async (col, sid) => new Set(sid ? (await store.queryAll(col, [['seasonId', 'EQUAL', sid]])).filter((r) => r.data.pos).map((r) => r.data.uid) : []);
  const [g, q, pd, qd] = await Promise.all([store.queryAll('gameProfiles'), store.queryAll('quizProfiles'), mine('predMe', ps), mine('quizMe', qs)]), by = new Map();
  for (const { id, data: p } of [...q, ...g]) { const o = by.get(id); by.set(id, { id, name: p.nickname, photo: p.photo || o?.photo || null, at: Math.min(Date.parse(p.joinedAt) || Infinity, o?.at ?? Infinity), off: o?.off || p.disqualified === true }); }
  // קודם מי שיש לו תמונה, ואחריו לפי סדר ההצטרפות
  const all = [...by.values()].filter((p) => !p.off && p.name).sort((a, b) => !!b.photo - !!a.photo || (a.at === b.at ? 0 : a.at - b.at));
  return { n: all.length, s: JSON.stringify(all.slice(0, MAX).map((p) => [p.name, p.photo, p.id, (pd.has(p.id) ? 1 : 0) + (qd.has(p.id) ? 2 : 0)])) };
}
