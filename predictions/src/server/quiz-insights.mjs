// §899 מבחן המכביסטים - לשונית במסך הניהול של Yellow League: מי הצטרף, מי שיחק בכל חידון, ניקוד, ותחרות החודש עם שמות אמיתיים.
// קריאה בלבד. כל השמות האמיתיים נטענים כאן, אחרי בדיקת מנהל ב-index.mjs (כמו insights של הניחוש הצהוב).
import { memberNames, under18 } from './admin-read.mjs';

const IN = 25;
export async function quizInsights(store, by, _b, now) {
  const s = (await store.get('settings/quiz'))?.data || null;
  if (!s?.seasonId) return { now, off: true };
  const S = [['seasonId', 'EQUAL', s.seasonId]];
  const [pDocs, qDocs, cDocs, approved] = await Promise.all([
    store.queryAll('quizProfiles'), store.query('quizzes', S, { limit: 300 }), store.queryAll('quizContests', S), store.count('members', [['status', 'EQUAL', 'approved']]),
  ]);
  const quizzes = qDocs.map((d) => d.data).filter((q) => ['open', 'locked', 'published'].includes(q.status))
    .sort((a, b) => Date.parse(a.lockAt) - Date.parse(b.lockAt) || (a.matchId < b.matchId ? -1 : 1));
  // ניסיונות: מי התחיל ומי סיים. ניקוד - רק לחידון שפורסם (quizTotals)
  const att = {}, pts = {};
  await Promise.all(quizzes.map(async (q) => {
    att[q.matchId] = {};
    for (const d of await store.queryAll('quizAttempts', [['matchId', 'EQUAL', q.matchId]])) att[q.matchId][d.data.uid] = d.data.done ? 2 : 1;
  }));
  const pub = quizzes.filter((q) => q.status === 'published').map((q) => q.matchId);
  for (let i = 0; i < pub.length; i += IN) for (const c of await store.queryAll('quizTotals', [['matchId', 'IN', pub.slice(i, i + IN)]])) Object.assign((pts[c.data.matchId] ||= {}), JSON.parse(c.data.s));

  const stat = quizzes.map(() => ({ elig: 0, started: 0, done: 0 }));
  const players = pDocs.filter((p) => p.data.disqualified !== true).map(({ id, data: p }) => {
    const joined = Date.parse(p.joinedAt) || 0; let h = '', played = 0, total = 0;
    quizzes.forEach((q, i) => {
      const a = att[q.matchId][id] || 0;
      if (!a && joined >= Date.parse(q.lockAt)) { h += '-'; return; }
      stat[i].elig++;
      if (a) { stat[i].started++; played++; }
      if (a === 2) stat[i].done++;
      h += String(a);
      total += pts[q.matchId]?.[id]?.[0] || 0;
    });
    return { uid: id, nick: p.nickname || 'אוהד', at: p.joinedAt || null, minor: p.parentOk === true, h, played, total };
  });

  // טבלאות התחרויות (עם פרס) - עם השמות האמיתיים, כדי לדעת למי למסור
  const contests = [];
  for (const { data: c } of cDocs.sort((a, b) => (a.data.from < b.data.from ? -1 : 1))) {
    const t = (await store.get(`quizContestTables/${c.id}`))?.data;
    const top = (t?.top || []).slice(0, 30);
    const [nm, mem] = await Promise.all([memberNames(store, top.map((r) => r.uid)), store.getMany(top.map((r) => `members/${r.uid}`))]);
    contests.push({ id: c.id, name: c.name, from: c.from, to: c.to, prize: c.prize ?? null, n: t?.n || 0, quizzes: (t?.matchIds || []).length,
      rows: top.map((r) => ({ uid: r.uid, name: nm[r.uid] || 'נמחק', nickname: r.nickname, pos: r.pos, shared: r.shared, total: r.total, perfects: r.perfects || 0, played: r.played, minor: under18(mem.get(`members/${r.uid}`)?.data.birthDate, now) })) });
  }
  return {
    now, settings: { enabled: s.enabled === true, testersOnly: s.testersOnly === true, seasonId: s.seasonId }, approved, players, contests,
    quizzes: quizzes.map((q, i) => {
      const v = Object.values(pts[q.matchId] || {}).map((x) => x[0]);
      return { id: q.matchId, opponent: q.opponent, kickoff: q.kickoff, lockAt: q.lockAt, status: q.status, ...stat[i],
        avg: v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null, perfect: Object.values(pts[q.matchId] || {}).filter((x) => x[1]).length };
    }),
  };
}
