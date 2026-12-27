// §1048 "נתונים" > "הליגה": Yellow League כמקשה אחת. שיחק = התחיל לפחות אתגר אחד. סיים לשחק = השלים את כל האתגרים שהיו במחזור
// (ניחוש מלא + חידון עד הסוף; במחזור בלי חידון - הניחוש לבד). אותן הגדרות של "מדידה" (rounds.mjs). בלי מנהלים. קריאה בלבד.
// בנוי מ-insights + quizInsights, בלי קריאות נוספות מלבד רשימת המנהלים.
import { insights, segmentOf, RECENT, pct } from './insights.mjs';
import { quizInsights } from './quiz-insights.mjs';
import { roundState, adminSet } from './rounds.mjs';
import { table as guessTable, memberNames, under18 } from './admin-read.mjs';

const ms = (d) => Date.parse(d);

export async function leagueInsights(store, by, _b, now, settings) {
  const skip = await adminSet(store);
  const [P, Q0] = await Promise.all([insights(store, by, { skip }, now, settings), quizInsights(store, by, { skip }, now)]);
  const Q = Q0.off ? { players: [], quizzes: [] } : Q0;
  const pi = new Map(P.matches.map((m, i) => [m.id, i])), qi = new Map(Q.quizzes.map((x, i) => [x.id, i]));
  const matches = [...new Set([...pi.keys(), ...qi.keys()])].map((id) => {
    const m = P.matches[pi.get(id)], x = Q.quizzes[qi.get(id)];
    return { id, opponent: (m || x).opponent, home: m ? m.home : true, kickoff: (m || x).kickoff, lockAt: m?.lockAt || x.lockAt, status: m?.status || x.status, hasP: !!m, hasQ: !!x, quizOpen: x?.status === 'open',
      elig: 0, played: 0, done: 0, one: 0, guess: 0, guessFull: 0, quiz: 0, quizDone: 0 };
  }).sort((a, b) => ms(a.lockAt) - ms(b.lockAt) || (a.id < b.id ? -1 : 1));
  const isOpen = (m) => m.status === 'open', recent = new Set(matches.map((m, i) => (isOpen(m) ? -1 : i)).filter((i) => i >= 0).slice(-RECENT));
  const pBy = new Map(P.players.map((p) => [p.uid, p])), qBy = new Map(Q.players.map((p) => [p.uid, p]));
  const inL = {}; for (const l of P.leagues) for (const u of l.uids) inL[u] = (inL[u] || 0) + 1;
  const segs = { steady: 0, mixed: 0, new: 0, risk: 0, quit: 0, never: 0 }, cmp = { league: [0, 0], noLeague: [0, 0], push: [0, 0], noPush: [0, 0] };
  const num = (c) => (c === '1' || c === '2' ? +c : 0);

  const players = [...new Set([...pBy.keys(), ...qBy.keys()])].map((uid) => {
    const p = pBy.get(uid), q = qBy.get(uid), at = [p?.at, q?.at].filter(Boolean).sort((a, b) => ms(a) - ms(b))[0] || null, joined = at ? ms(at) : 0;
    const past = []; let open = false, h = '', pl = '', ql = '', sub = 0, done = 0;
    matches.forEach((m, i) => {
      const a = num(p?.h[pi.get(m.id)]), b = num(q?.h[qi.get(m.id)]);
      if (!a && !b && joined >= ms(m.lockAt)) { h += '-'; pl += '-'; ql += '-'; return; }
      const s = roundState(a, b, m.hasP, m.hasQ);
      m.elig++; if (s) m.played++; if (s === 2) m.done++; if (s === 1 && (a === 2 || b === 2)) m.one++;
      if (a) m.guess++; if (a === 2) m.guessFull++; if (b) m.quiz++; if (b === 2) m.quizDone++;
      h += s; pl += a; ql += b;
      if (isOpen(m)) { if (s) open = true; return; }
      past.push(s > 0); if (s) sub++; if (s === 2) done++;
      if (recent.has(i)) for (const k of [inL[uid] ? 'league' : 'noLeague', p?.push ? 'push' : 'noPush']) { cmp[k][1]++; if (s) cmp[k][0]++; }
    });
    const seg = segmentOf(past, open); segs[seg]++;
    return { uid, nick: p?.nick || q?.nick || 'אוהד', at, push: !!p?.push, lg: inL[uid] || 0, h, p: pl, q: ql, sub, done, of: past.length, open, seg };
  });
  return { kind: 'league', now, approved: P.approved, players, segs, recent: recent.size, matches, leagues: P.leagues, compare: Object.fromEntries(Object.entries(cmp).map(([k, v]) => [k, { pct: pct(v), of: v[1] }])) };
}
// שני האתגרים בנפרד, באותה לשונית: גם הם בלי מנהלים, כדי שהמספרים יתאימו למבט על הליגה
export const guessData = async (store, by, _b, now, settings) => insights(store, by, { skip: await adminSet(store) }, now, settings);
export const quizData = async (store, by, _b, now) => quizInsights(store, by, { skip: await adminSet(store) }, now);

// לשונית "טבלה": שני האתגרים. אין ניקוד משותף לליגה (§923), ולכן כל אתגר בטבלה שלו. תחרויות החידון כוללות פרס - עם השמות האמיתיים
export async function leagueTables(store, by, b, now, settings) {
  const [guess, s] = await Promise.all([guessTable(store, by, b, now, settings), store.get('settings/quiz').then((d) => d?.data)]);
  if (!s?.seasonId) return { ...guess, quiz: null };
  const [season, cs] = await Promise.all([store.get(`quizStandings/${s.seasonId}`), store.queryAll('quizContests', [['seasonId', 'EQUAL', s.seasonId]])]);
  const tabs = await store.getMany(cs.map((c) => `quizContestTables/${c.data.id}`));
  const list = [{ id: 'season', name: 'כל העונה', n: season?.data.n || 0, top: season?.data.top || [] },
    ...cs.map((d) => d.data).sort((a, b2) => (a.from < b2.from ? 1 : -1)).map((c) => { const t = tabs.get(`quizContestTables/${c.id}`)?.data; return { id: c.id, name: c.name, from: c.from, to: c.to, prize: c.prize ?? null, n: t?.n || 0, top: t?.top || [] }; })];
  const uids = [...new Set(list.flatMap((t) => t.top.slice(0, 30).map((r) => r.uid)))], [nm, mem] = await Promise.all([memberNames(store, uids), store.getMany(uids.map((u) => `members/${u}`))]);
  return { ...guess, quiz: list.map(({ top, ...t }) => ({ ...t, rows: top.slice(0, 30).map((r) => ({ name: nm[r.uid] || 'נמחק', nickname: r.nickname, pos: r.pos, shared: !!r.shared, total: r.total, played: r.played, minor: under18(mem.get(`members/${r.uid}`)?.data.birthDate, now) })) })) };
}
