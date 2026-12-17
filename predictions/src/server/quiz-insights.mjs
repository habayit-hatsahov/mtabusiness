// §899 חידון המכביסטים - לשונית במסך הניהול של Yellow League: מי הצטרף, מי שיחק בכל חידון, ניקוד, ותחרות החודש עם שמות אמיתיים.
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

// §900 "אוהדים" - מבט על שני המשחקים יחד: כל אוהד, לאיזה משחק הצטרף, ומה מילא בכל משחק של מכבי.
// p/q לכל משחק: '-' עוד לא הצטרף לפני הנעילה, 'x' לא הצטרף למשחק הזה בכלל, '0' לא מילא, '1' חלקי/התחיל, '2' מלא/סיים
import { insights } from './insights.mjs';
export async function ylPeople(store, by, b, now, settings) {
  const [P, Q] = await Promise.all([settings?.seasonId ? insights(store, by, b, now, settings) : null, quizInsights(store, by, b, now)]);
  const pm = P?.matches || [], qm = Q.off ? [] : Q.quizzes;
  const ids = [...new Set([...pm.map((m) => m.id), ...qm.map((x) => x.id)])];
  const info = (id) => { const a = pm.find((m) => m.id === id), c = qm.find((x) => x.id === id); return { id, opponent: a?.opponent || c?.opponent || '', kickoff: a?.kickoff || c?.kickoff, pred: a?.status || null, quiz: c?.status || null }; };
  const matches = ids.map(info).sort((a, b2) => Date.parse(a.kickoff) - Date.parse(b2.kickoff));
  const pi = matches.map((m) => pm.findIndex((x) => x.id === m.id)), qi = matches.map((m) => qm.findIndex((x) => x.id === m.id));
  const pBy = Object.fromEntries((P?.players || []).map((x) => [x.uid, x])), qBy = Object.fromEntries((Q.players || []).map((x) => [x.uid, x]));
  const users = [...new Set([...Object.keys(pBy), ...Object.keys(qBy)])].map((uid) => {
    const p = pBy[uid], q = qBy[uid];
    const line = (pl, idx) => matches.map((_, i) => (!pl ? 'x' : idx[i] < 0 ? 'x' : pl.h[idx[i]] || '-')).join('');
    return { uid, nick: p?.nick || q?.nick || 'אוהד', pAt: p?.at || null, qAt: q?.at || null, minor: !!q?.minor, push: !!p?.push, p: line(p, pi), q: line(q, qi), qTotal: q?.total || 0 };
  });
  const did = (c) => c === '1' || c === '2';
  const stat = matches.map((m, i) => {
    const s = { both: 0, onlyP: 0, onlyQ: 0, none: 0 };
    for (const u of users) {
      const a = u.p[i], c = u.q[i];
      if (!['0', '1', '2'].includes(a) && !['0', '1', '2'].includes(c)) continue; // לא היה בשום משחק בזמן הזה
      if (did(a) && did(c)) s.both++; else if (did(a)) s.onlyP++; else if (did(c)) s.onlyQ++; else s.none++;
    }
    return { ...m, ...s };
  });
  // §915 משוב (ylFeedback) + אחוז ההצלחה בכל שאלה בחידונים שפורסמו (quizCrowd + quizReveal)
  const ids2 = new Set(matches.map((m) => m.id)), fb = {}, qq = {};
  for (const { data: d } of await store.queryAll('ylFeedback')) if (ids2.has(d.matchId) && (d.game === 'q' || d.game === 'p')) ((fb[d.matchId] ||= { q: [], p: [] })[d.game]).push({ uid: d.uid, s: d.stars, t: d.text || '', at: d.at });
  const pub = qm.filter((x) => x.status === 'published').map((x) => x.id);
  const cr = await store.getMany(pub.flatMap((id) => [`quizCrowd/${id}`, `quizReveal/${id}`]));
  for (const id of pub) {
    const pct = JSON.parse(cr.get(`quizCrowd/${id}`)?.data?.pct || '{}'), qs = JSON.parse(cr.get(`quizReveal/${id}`)?.data?.questions || '[]');
    qq[id] = qs.map((q) => ({ text: String(q.text || '').slice(0, 140), type: q.type, pct: q.voided ? null : pct[q.id] ?? null, voided: !!q.voided }));
  }
  return { now, approved: Q.approved ?? P?.approved ?? 0, matches: stat, users, fb, qq };
}

// §901 לשונית "משחקים": לכל משחק של מכבי - מספרי הניחוש הצהוב ומצב חידון המכביסטים זה לצד זה. קריאה בלבד.
// elig = מי שהצטרף לפני הנעילה (בחידון - או ששיחק). pred.n = ניחושים שנשמרו; quiz.started/done - כמו ב-quizData
export async function ylMatches(store, by, b, now, settings) {
  const s = (await store.get('settings/quiz'))?.data || null;
  const one = typeof b?.matchId === 'string' ? b.matchId : null;
  const [qDocs, qpDocs, mDocs, gpDocs] = await Promise.all([
    s?.seasonId ? store.query('quizzes', [['seasonId', 'EQUAL', s.seasonId]], { limit: 300 }) : [], s?.seasonId ? store.queryAll('quizProfiles') : [],
    settings?.seasonId ? store.query('predMatches', [['seasonId', 'EQUAL', settings.seasonId]], { limit: 300 }) : [], store.queryAll('gameProfiles'),
  ]);
  const joinMap = (docs) => new Map(docs.filter((p) => p.data.disqualified !== true).map((p) => [p.id, Date.parse(p.data.joinedAt) || 0]));
  const qp = joinMap(qpDocs), gp = joinMap(gpDocs);
  const before = (m, lock, extra = null) => [...m].filter(([u, j]) => extra?.has(u) || j < lock).length;
  const quizzes = {}, pred = {};
  await Promise.all([
    ...qDocs.map((d) => d.data).filter((q) => !one || q.matchId === one).map(async (q) => {
      const att = ['open', 'locked', 'published'].includes(q.status) ? (await store.queryAll('quizAttempts', [['matchId', 'EQUAL', q.matchId]])).map((d) => d.data).filter((a) => qp.has(a.uid)) : [];
      quizzes[q.matchId] = { status: q.status, lockAt: q.lockAt || null, opensAt: q.opensAt || null, started: att.length, done: att.filter((a) => a.done).length,
        elig: before(qp, Date.parse(q.lockAt), new Set(att.map((a) => a.uid))) };
    }),
    ...mDocs.map((d) => d.data).filter((m) => (!one || m.id === one) && m.status !== 'draft').map(async (m) => {
      pred[m.id] = { n: await store.count('predictions', [['matchId', 'EQUAL', m.id]]), elig: before(gp, Date.parse(m.lockAt)) };
    }),
  ]);
  return { now, quizOff: !s?.seasonId, quizEnabled: s?.enabled === true, quizTestersOnly: s?.testersOnly === true, joined: { pred: gp.size, quiz: qp.size }, quizzes, pred };
}
