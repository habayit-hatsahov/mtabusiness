// הניחוש הצהוב - נתונים לקבלת החלטות: מי הצטרף, מי מגיש, מי הפסיק, ומה קורה בליגות החברים.
// השתתפות נקראת מ-predEntries (מסמך מרוכז שנכתב בנעילה), לא מכל הניחושים: 3,000 אוהדים × 30 משחקים = 90,000 קריאות בכל פתיחה של המסך.
import { STATUS } from '../engine/pipeline.mjs';
import { QUESTION_ORDER } from '../engine/scoring.mjs';
import { loadEntries, isFull } from './season.mjs';
import { memberNames } from './admin-read.mjs';
import { PredError } from './leagues.mjs';

export const RECENT = 3;
export const pct = ([a, b]) => (b ? Math.round((a / b) * 100) : null);

/* קבוצה אחת בדיוק לכל משתתף. h = משחקים שננעלו מאז שהצטרף, מהישן לחדש (true = הגיש); open = כבר ניחש למשחק שפתוח עכשיו.
   מי שחזר לנחש למשחק הפתוח לא נחשב "הפסיק". */
export function segmentOf(h, open = false) {
  const x = open ? [...h, true] : h;
  if (!x.length) return 'new';
  if (!x.includes(true)) return 'never';
  let miss = 0; while (!x[x.length - 1 - miss]) miss++;
  if (miss >= RECENT) return 'quit';
  if (miss) return 'risk';
  if (x.length < RECENT) return 'new';
  return x.slice(-RECENT).every(Boolean) ? 'steady' : 'mixed';
}

// opt.skip (Set, רק מתוך השרת) - מי לא נספר: מנהלים, בלשונית "נתונים" (§1048)
export async function insights(store, by, opt, now, settings) {
  const skip = opt?.skip instanceof Set ? opt.skip : new Set();
  const S = [['seasonId', 'EQUAL', settings.seasonId]];
  const [mDocs, pDocs, lDocs, approved, iDocs] = await Promise.all([
    store.query('predMatches', S, { limit: 300 }), store.queryAll('gameProfiles'), store.queryAll('leagues', S), store.count('members', [['status', 'EQUAL', 'approved']]), store.queryAll('leagueInvites'),
  ]);
  const invBy = Object.fromEntries(iDocs.map((d) => [d.id, d.data.joinedBy || {}])); // §940 מי הזמין
  const counted = [STATUS.OPEN, STATUS.LOCKED, STATUS.PENDING, STATUS.PUBLISHED, STATUS.VOID];
  const matches = mDocs.map((d) => d.data).filter((m) => counted.includes(m.status) && (m.status !== STATUS.VOID || m.lockedAt))
    .sort((a, b) => Date.parse(a.lockAt) - Date.parse(b.lockAt) || (a.id < b.id ? -1 : 1));
  const isOpen = (m) => m.status === STATUS.OPEN;
  const entries = await loadEntries(store, matches.filter((m) => !isOpen(m)).map((m) => m.id), matches.filter(isOpen).map((m) => m.id));

  const inLeagues = {};
  for (const l of lDocs) for (const u of l.data.memberUids) inLeagues[u] = (inLeagues[u] || 0) + 1;
  const stat = matches.map((m) => ({ elig: 0, sub: 0, full: 0, q: QUESTION_ORDER.map(() => 0) }));
  const cmp = { league: [0, 0], noLeague: [0, 0], push: [0, 0], noPush: [0, 0] };
  const closedIdx = matches.map((m, i) => (isOpen(m) ? -1 : i)).filter((i) => i >= 0), recent = new Set(closedIdx.slice(-RECENT));
  const segs = { steady: 0, mixed: 0, new: 0, risk: 0, quit: 0, never: 0 };

  const players = pDocs.filter((p) => p.data.disqualified !== true && !skip.has(p.id)).map(({ id, data: p }) => {
    const joined = Date.parse(p.joinedAt) || 0, lg = inLeagues[id] || 0, past = []; let open = false, h = '', sub = 0;
    matches.forEach((m, i) => {
      const mask = entries[m.id][id] || 0;
      if (!mask && joined >= Date.parse(m.lockAt)) { h += '-'; return; }
      const s = stat[i]; s.elig++;
      if (mask) { s.sub++; if (isFull(mask)) s.full++; QUESTION_ORDER.forEach((_, b) => { if (mask & (1 << b)) s.q[b]++; }); }
      h += !mask ? '0' : isFull(mask) ? '2' : '1';
      if (isOpen(m)) { if (mask) open = true; return; }
      past.push(!!mask); if (mask) sub++;
      if (recent.has(i)) for (const k of [lg ? 'league' : 'noLeague', p.pushOptIn ? 'push' : 'noPush']) { cmp[k][1]++; if (mask) cmp[k][0]++; }
    });
    const seg = segmentOf(past, open); segs[seg]++;
    return { uid: id, nick: p.nickname || 'אוהד', at: p.joinedAt || null, push: p.pushOptIn === true, lg, h, sub, of: past.length, open, seg };
  });
  return {
    now, approved, players, segs, recent: recent.size,
    matches: matches.map((m, i) => ({ id: m.id, opponent: m.opponent, home: m.home, kickoff: m.kickoff, lockAt: m.lockAt, status: m.status, bonus: !!m.bonusQ, five: !!m.cards, ...stat[i] })),
    leagues: lDocs.map(({ id, data: l }) => ({ id, name: l.name, at: l.createdAt, manager: l.managerUid, uids: l.memberUids, nicks: Object.fromEntries(Object.entries(l.members || {}).map(([u, m]) => [u, m.name || ''])), joined: Object.fromEntries(Object.entries(l.members || {}).map(([u, m]) => [u, m.joinedAt || null])) /* §939 מתי כל חבר הצטרף לליגה הזאת */, by: invBy[l.code] || {} })), // §906: השם של כל חבר בתוך הליגה
    compare: Object.fromEntries(Object.entries(cmp).map(([k, v]) => [k, { pct: pct(v), of: v[1] }])),
  };
}

// שמות אמיתיים רק למי שמוצג עכשיו על המסך
export async function names(store, by, { uids }) {
  if (!Array.isArray(uids) || uids.length > 100 || !uids.every((u) => typeof u === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u))) throw new PredError('bad_request', 'בקשה לא תקינה');
  return { names: uids.length ? await memberNames(store, uids) : {} };
}
