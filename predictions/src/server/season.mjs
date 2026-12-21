// הניחוש הצהוב - נעילה, חישוב ופרסום: קורא מ-Firestore, מפעיל את המנוע, כותב.
// שלושה כללים שמחזיקים את זה:
//   1. המשחק עצמו (סטטוס + scoredHash) נכתב אחרון, בתנאי שלא השתנה בינתיים. נפילה באמצע = ההרצה הבאה מתחילה מחדש ודורסת.
//   2. העונה תמיד נסכמת מחדש מ-predTotals, אף פעם לא "מוסיפים" - אין דרך להכפיל נקודות.
//   3. חכירה (predJobs/lease_*) מונעת משתי הרצות לחשב את אותה עונה במקביל.
import { STATUS, buildLockSnapshot, buildScoringRun, recomputeSeason, enterResult, crowdOf, guessOf, periodStandings, TOP_N } from '../engine/pipeline.mjs';
import { rank, QUESTION_ORDER, guessPublic, leadOf, seasonTotals } from '../engine/scoring.mjs';
import { loadBlocked, safeName } from './names.mjs';

const LEASE_MS = 10 * 60000;
const TOTALS_CHUNK = 5000;
const isoNow = (now) => new Date(now).toISOString();

export async function loadSettings(store) { return (await store.get('settings/predictions'))?.data || null; }

/* ───────── חכירה ───────── */
export async function withLease(store, name, now, fn) {
  const path = `predJobs/lease_${name}`;
  const id = crypto.randomUUID();
  const got = await store.tx(async (t) => {
    const cur = await t.get(path);
    if (cur && Date.parse(cur.data.until) > Date.parse(now)) return false;
    t.set(path, { owner: id, until: isoNow(Date.parse(now) + LEASE_MS) });
    return true;
  });
  if (!got) return { busy: true };
  try { return await fn(); } finally {
    // משחררים רק חכירה שלנו
    await store.tx(async (t) => { const c = await t.get(path); if (c && c.data.owner === id) t.del(path); }).catch(() => {});
  }
}

/* ───────── טעינות ───────── */
// פרופילים לפי uid. מי שאין לו פרופיל לא הצטרף לליגה (לא אישר תקנון); מי שנפסל לא נספר.
export async function loadProfiles(store, uids) {
  const [m, blocked] = await Promise.all([store.getMany([...new Set(uids)].map((u) => `gameProfiles/${u}`)), loadBlocked(store)]);
  const out = {};
  for (const d of m.values()) out[d.id] = { nickname: safeName(d.data.nickname, blocked), joinedAt: d.data.joinedAt, disqualified: d.data.disqualified === true, ...(d.data.photo ? { photo: d.data.photo } : {}) };
  return out;
}
export const activeOnly = (map, profiles) => Object.fromEntries(Object.entries(map).filter(([u]) => profiles[u] && !profiles[u].disqualified));

// times (לא חובה) - מתמלא ב-{uid: updatedAt}: זמן השמירה הסופית, לשובר השוויון של §969. לא חלק מהניחוש (ולא מה-hash)
async function loadPredictions(store, matchId, times = null) {
  const rows = await store.queryAll('predictions', [['matchId', 'EQUAL', matchId]]);
  return Object.fromEntries(rows.map((r) => { const { updatedAt, uid, matchId: _m, ...p } = r.data; if (times) times[uid] = updatedAt; return [uid, p]; }));
}
async function loadLeagues(store, seasonId) {
  return (await store.queryAll('leagues', [['seasonId', 'EQUAL', seasonId]])).map((d) => ({ id: d.id, ...d.data }));
}
export const publishedMatches = async (store, seasonId) =>
  (await store.query('predMatches', [['seasonId', 'EQUAL', seasonId], ['status', 'EQUAL', STATUS.PUBLISHED]], { limit: 300 })).map((d) => d.data);

// ניקוד כל המשחקים שפורסמו: { matchId: { uid: {total, base, exact} } } - מסמך מרוכז לכל 5,000 אוהדים, לא קריאה לכל אוהד
export async function loadTotals(store, matchIds) {
  const out = Object.fromEntries(matchIds.map((id) => [id, {}]));
  if (!matchIds.length) return out;
  const want = new Set(matchIds);
  const chunks = [];
  for (let i = 0; i < matchIds.length; i += 25) chunks.push(...await store.queryAll('predTotals', [['matchId', 'IN', matchIds.slice(i, i + 25)]]));
  for (const c of chunks) if (want.has(c.data.matchId)) for (const [u, [total, base, exact, lead = 0]] of Object.entries(JSON.parse(c.data.s))) out[c.data.matchId][u] = { total, base, exact, lead };
  return out;
}
/* מי הגיש ועל מה ענה: { matchId: { uid: mask } }, ביט לכל שאלה לפי QUESTION_ORDER. נכתב בנעילה, למסך הנתונים בלבד */
const ANSWERED = { dir: (p) => p.dir || p.m != null, exact: (p) => p.m != null, scorers: (p, cards) => p.m != null && (p.m === 0 ? !cards || !!p.ycp : (p.scorers || []).length === p.m),
  /* §954 בחמש השאלות: ארבע הישנות לא נספרות, ובלי שער של מכבי הביט של 'כובשים' = מי יקבל צהוב */
  ...Object.fromEntries(['ht', 'cs', 'ast', 'subsc'].map((k) => [k, (p, cards) => !cards && !!p[k]])) };
const FULL8 = 255, FULL5 = ['dir', 'exact', 'scorers', 'sub1', 'yc'].reduce((n, q) => n | (1 << QUESTION_ORDER.indexOf(q)), 0);
export const isFull = (mask) => (mask & FULL8) === FULL8 || (mask & FULL5) === FULL5; // yc קיים רק בחמש השאלות
export const entryMask = (p, cards = false) => QUESTION_ORDER.reduce((n, q, i) => ((ANSWERED[q] ? ANSWERED[q](p, cards) : p[q]) ? n | (1 << i) : n), 0);
const entriesOf = (preds, cards) => Object.fromEntries(Object.entries(preds).map(([u, p]) => [u, entryMask(p, cards)]));
function entriesWrites(match, predictions) {
  const uids = Object.keys(predictions).sort(), w = [];
  for (let i = 0; i === 0 || i * TOTALS_CHUNK < uids.length; i++) w.push({ path: `predEntries/${match.id}_${i}`, data: { matchId: match.id, seasonId: match.seasonId, s: JSON.stringify(entriesOf(Object.fromEntries(uids.slice(i * TOTALS_CHUNK, (i + 1) * TOTALS_CHUNK).map((u) => [u, predictions[u]])), match.cards)) } });
  return w;
}
// lockedIds מהמסמך המרוכז; openIds (פתוח עכשיו) - מהניחושים עצמם
export async function loadEntries(store, lockedIds, openIds = []) {
  const out = Object.fromEntries([...lockedIds, ...openIds].map((id) => [id, {}])), seen = new Set();
  for (let i = 0; i < lockedIds.length; i += 25) for (const c of await store.queryAll('predEntries', [['matchId', 'IN', lockedIds.slice(i, i + 25)]])) { seen.add(c.data.matchId); Object.assign(out[c.data.matchId], JSON.parse(c.data.s)); }
  for (const id of [...openIds, ...lockedIds.filter((x) => !seen.has(x))]) out[id] = entriesOf(await loadPredictions(store, id), (await store.get(`predMatches/${id}`))?.data.cards);
  return out;
}
function totalsWrites(match, scores) {
  const uids = Object.keys(scores).sort(), w = [];
  for (let i = 0; i === 0 || i * TOTALS_CHUNK < uids.length; i++) {
    const s = Object.fromEntries(uids.slice(i * TOTALS_CHUNK, (i + 1) * TOTALS_CHUNK).map((u) => [u, [scores[u].total, scores[u].base, scores[u].exact || 0, scores[u].lead || 0]]));
    w.push({ path: `predTotals/${match.id}_${i}`, data: { matchId: match.id, seasonId: match.seasonId, s: JSON.stringify(s) } });
  }
  return w;
}

// המצב העונתי לפני המשחק הזה. אם predMe כבר נכתב עבור אותו משחק (תיקון, או הרצה שנפלה באמצע) -
// "לפני" הוא מה שנשמר ב-prev, לא המקום שכתבנו הרגע. אחרת החץ ▲▼ היה מתאפס.
async function loadPrevSeason(store, seasonId, matchId) {
  const rows = await store.queryAll('predMe', [['seasonId', 'EQUAL', seasonId]]);
  const out = {};
  for (const { data } of rows) {
    const p = data.prev;
    out[data.uid] = { pos: p && p.matchId === matchId ? p.pos : data.pos, last: data.last ?? null };
  }
  return out;
}

/* ───────── טבלת ליגת חברים ─────────
   §922 (רמי 18.12): מי שמצטרף נכנס עם כל הניקוד שצבר בעונה, בשני האתגרים. מבטל את DISCOVERY 8 ("מצטרף מאוחר מתחיל מאפס"). */
export function leagueTable(league, published, totals, profiles) {
  const rows = league.memberUids.filter((u) => profiles[u] && !profiles[u].disqualified).map((u) => {
    const r = { id: u, total: 0, base: 0, exact: 0, lead: 0, played: 0 };
    for (const m of published) {
      const s = totals[m.id]?.[u];
      if (s) { r.total += s.total; r.base += s.base; r.exact += s.exact || 0; r.lead += s.lead || 0; r.played++; }
    }
    return r;
  });
  return rank(rows);
}
async function leagueSeasonWrites(store, leagues, published, totals, profiles, matchId, now) {
  const prevDocs = await store.getMany(leagues.map((l) => `leagues/${l.id}/snaps/season`));
  return leagues.map((lg) => {
    const old = {};
    for (const m of prevDocs.get(`leagues/${lg.id}/snaps/season`)?.data.members || []) old[m.uid] = matchId && m.prev && m.prev.matchId === matchId ? m.prev.pos : m.pos;
    const members = leagueTable(lg, published, totals, profiles).map((r) => ({
      uid: r.id, nickname: profiles[r.id].nickname, total: r.total, exact: r.exact, played: r.played, pos: r.pos, shared: r.shared, place: r.place,
      change: matchId && old[r.id] != null ? old[r.id] - r.pos : null, prev: matchId ? { matchId, pos: old[r.id] ?? null } : null,
    }));
    return { path: `leagues/${lg.id}/snaps/season`, data: { leagueId: lg.id, members, updatedAt: isoNow(now) } };
  });
}
const inSeasonAtLock = (lg, match) => lg.memberUids.filter((u) => Date.parse(lg.members?.[u]?.joinedAt || lg.createdAt) < Date.parse(match.lockAt));

/* ───────── §965 מה הצהובים מנחשים - בזמן שהמשחק פתוח ─────────
   predCrowd/{matchId} עם live: true, מתעדכן לכל היותר פעם ב-LIVE_EVERY (רק אחוזים, בלי שמות). הנעילה כותבת את אותו מסמך מחדש
   במלואו (בלי live) - זו התמונה הסופית, וממנה אין יותר עדכון חי. מתחת ל-LIVE_MIN מנחשים הלקוח לא מציג כלום */
export const LIVE_EVERY = 20 * 60000, LIVE_MIN = 10;
export async function liveCrowd(store, match, { now }) {
  if (match.status !== STATUS.OPEN || Date.parse(match.lockAt) <= Date.parse(now)) return { skipped: true };
  const cur = (await store.get(`predCrowd/${match.id}`))?.data;
  if (cur && cur.live !== true) return { skipped: true }; // כבר יש תמונה סופית
  if (cur && Date.parse(now) - Date.parse(cur.at) < LIVE_EVERY) return { skipped: true };
  const raw = await loadPredictions(store, match.id);
  const profiles = await loadProfiles(store, Object.keys(raw));
  const crowd = { ...crowdOf(match, activeOnly(raw, profiles), now), scorers: [], live: true };
  await store.commit([{ path: `predCrowd/${match.id}`, data: crowd }]);
  return { live: match.id, count: crowd.count };
}

/* ───────── §966 חשיפת הניחושים בטבלת מחזור שכבר פורסמה (GUESS_REVEAL_IDS) ─────────
   מוסיף לכל שורה ב-predStandings/{season}_m_{id} את התוצאה שניחש (g), בלי לגעת בניקוד. הדירוג מחושב מחדש מ-predScores באותה
   דרך כמו בפרסום, ונכתב רק אם הוא זהה לשורות שכבר בטבלה (שם, נקודות, מקום) - אחרת שגיאה ולא כותבים כלום. פעם אחת: יש g = דילוג */
export async function revealRoundGuesses(store, matchId) {
  const match = (await store.get(`predMatches/${matchId}`))?.data;
  if (!match || match.status !== STATUS.PUBLISHED || !guessPublic({ ...match, id: matchId })) return { skipped: true };
  const path = `predStandings/${match.seasonId}_m_${matchId}`, st = (await store.get(path))?.data;
  if (!st?.top?.length || st.top.some((r) => r.g)) return { skipped: true };
  const [scores, raw] = await Promise.all([store.queryAll('predScores', [['matchId', 'EQUAL', matchId]]), loadPredictions(store, matchId)]);
  const profiles = await loadProfiles(store, scores.map((d) => d.data.uid));
  const sc = scores.map((d) => d.data).filter((x) => profiles[x.uid] && !profiles[x.uid].disqualified).sort((a, b) => (a.uid < b.uid ? -1 : 1));
  const top = rank(sc.map((x) => ({ id: x.uid, total: x.total, base: x.base, exact: x.exact || 0 }))).slice(0, TOP_N);
  const same = top.length === st.top.length && top.every((r, i) => st.top[i].total === r.total && st.top[i].pos === r.pos);
  if (!same) throw new Error('הטבלה של המחזור לא תואמת את הניקוד - לא נכתב כלום');
  // מי בכל שורה: באותו מקום ובאותו שם. מי ששינה שם מאז הפרסום (או שם כפול באותו מקום) - בלי ניחוש, לא מנחשים מי זה
  const nk = (u) => profiles[u]?.nickname || 'אוהד';
  const rows = st.top.map((row) => { const c = top.filter((r) => r.pos === row.pos && nk(r.id) === row.nickname); const g = c.length === 1 ? guessOf(raw[c[0].id]) : null; return g ? { ...row, g } : row; });
  await store.commit([{ path, merge: true, data: { top: rows } }]);
  return { revealed: matchId, rows: rows.filter((r) => r.g).length };
}

/* ───────── §969 מקום אישי (place) למה שכבר פורסם - פעם אחת לכל עונה ─────────
   (1) predTotals נכתבים מחדש עם הרכיב הרביעי lead (מה-updatedAt של הניחושים מול lockAt); (2) place נוסף ל-predScores, predMe
   (כולל תקופות), טבלאות המחזור/העונה/התקופות וטבלאות העונה של ליגות החברים. הניקוד, pos ו-shared לא משתנים: הדירוג מחושב
   מחדש ונבדק מול מה שכבר כתוב - אי-התאמה = שגיאה ולא נכתב כלום. חץ השינוי, הניחוש (g) ו-prev נשמרים. בסוף - סימן predJobs/places969_* */
export const PLACES_MARK = (seasonId) => `predJobs/places969_${seasonId}`;
export async function backfillPlaces(store, seasonId, { now, settings }) {
  if (await store.get(PLACES_MARK(seasonId))) return { skipped: true };
  return withLease(store, 'season', now, async () => {
    const published = await publishedMatches(store, seasonId);
    const ids = published.map((m) => m.id);
    const [totals, leagues, meRows, scoreRows] = await Promise.all([loadTotals(store, ids), loadLeagues(store, seasonId),
      store.queryAll('predMe', [['seasonId', 'EQUAL', seasonId]]), Promise.all(ids.map((id) => store.queryAll('predScores', [['matchId', 'EQUAL', id]])))]);
    const raws = {}, w = [], bad = (what) => { throw new Error(`§969 ${what}: הדירוג החדש לא תואם את מה שכתוב - לא נכתב כלום`); };
    for (const m of published) {
      const times = {};
      raws[m.id] = await loadPredictions(store, m.id, times);
      for (const [u, s] of Object.entries(totals[m.id])) s.lead = leadOf(times[u], m.lockAt);
      w.push(...totalsWrites(m, totals[m.id]));
    }
    const everyone = new Set([...meRows.map((d) => d.data.uid), ...leagues.flatMap((l) => l.memberUids), ...Object.values(totals).flatMap((t) => Object.keys(t))]);
    const profiles = await loadProfiles(store, [...everyone]);
    const nick = (u) => profiles[u]?.nickname || 'אוהד', pic = (u) => (profiles[u]?.photo ? { photo: profiles[u].photo } : {});
    const sameTop = (old, rows) => old.length === rows.length && rows.every((r, i) => old[i].total === r.total && old[i].pos === r.pos);
    const standings = await store.getMany([...ids.map((id) => `predStandings/${seasonId}_m_${id}`), `predStandings/${seasonId}`, ...(settings?.periods || []).map((p) => `predStandings/${seasonId}_p_${p.id}`)]);

    // המחזור: אותה קבוצה שדורגה בפרסום (כל מי שיש לו predScores)
    published.forEach((m, i) => {
      const docs = scoreRows[i].map((d) => d.data), lead = (u) => totals[m.id][u]?.lead || 0;
      const rk = rank(docs.map((x) => ({ id: x.uid, total: x.total, base: x.base, exact: x.exact || 0, lead: lead(x.uid) })));
      const by = Object.fromEntries(rk.map((r) => [r.id, r]));
      if (docs.some((x) => by[x.uid].pos !== x.pos)) bad(`מחזור ${m.id}`);
      for (const x of docs) w.push({ path: `predScores/${m.id}_${x.uid}`, merge: true, data: { place: by[x.uid].place } });
      const sp = `predStandings/${seasonId}_m_${m.id}`, st = standings.get(sp)?.data;
      if (!st) return;
      const shown = guessPublic(m), g = (u) => (shown && guessOf(raws[m.id][u]) ? { g: guessOf(raws[m.id][u]) } : {});
      const top = rk.slice(0, TOP_N).map((r) => ({ nickname: nick(r.id), ...pic(r.id), ...g(r.id), total: r.total, pos: r.pos, shared: r.shared, place: r.place }));
      if (!sameTop(st.top || [], top)) bad(`טבלת מחזור ${m.id}`);
      w.push({ path: sp, merge: true, data: { top } });
    });

    // העונה והתקופות: כמו בחישוב - רק אוהדים פעילים
    const scoresByMatch = Object.fromEntries(Object.entries(totals).map(([id, t]) => [id, activeOnly(t, profiles)]));
    const seasonRank = rank(seasonTotals(ids.map((id) => scoresByMatch[id])));
    const periodRanks = periodStandings(settings?.periods || [], scoresByMatch, Object.fromEntries(published.map((m) => [m.id, m.kickoff])));
    const sBy = Object.fromEntries(seasonRank.map((r) => [r.id, r])), me = Object.fromEntries(meRows.map((d) => [d.data.uid, d.data]));
    for (const d of Object.values(me)) {
      const r = sBy[d.uid];
      if ((r?.pos ?? null) !== (d.pos ?? null)) bad(`עונה ${d.uid}`);
      if (!r) continue;
      const data = { place: r.place };
      if (d.periods) {
        data.periods = {};
        for (const [pid, v] of Object.entries(d.periods)) {
          const pr = periodRanks.find((x) => x.period.id === pid)?.rank.find((x) => x.id === d.uid);
          if (v && pr?.pos !== v.pos) bad(`תקופה ${pid} ${d.uid}`);
          data.periods[pid] = v ? { ...v, place: pr.place } : v;
        }
      }
      w.push({ path: `predMe/${seasonId}_${d.uid}`, merge: true, data });
    }
    const ss = standings.get(`predStandings/${seasonId}`)?.data;
    if (ss) {
      const top = seasonRank.slice(0, TOP_N).map((r) => ({ nickname: nick(r.id), ...pic(r.id), total: r.total, exact: r.exact || 0, pos: r.pos, shared: r.shared, place: r.place, played: r.played, change: me[r.id]?.change ?? null }));
      if (!sameTop(ss.top || [], top)) bad('טבלת העונה');
      w.push({ path: `predStandings/${seasonId}`, merge: true, data: { top } });
    }
    for (const pr of periodRanks) {
      const pp = `predStandings/${seasonId}_p_${pr.period.id}`, ps = standings.get(pp)?.data;
      if (!ps) continue;
      const top = pr.rank.slice(0, TOP_N).map((r) => ({ nickname: nick(r.id), ...pic(r.id), total: r.total, exact: r.exact || 0, pos: r.pos, shared: r.shared, place: r.place, played: r.played }));
      if (!sameTop(ps.top || [], top)) bad(`טבלת תקופה ${pr.period.id}`);
      w.push({ path: pp, merge: true, data: { top } });
    }

    // ליגות החברים - טבלת העונה (השינוי וה-prev של כל חבר נשמרים)
    const snaps = await store.getMany(leagues.map((l) => `leagues/${l.id}/snaps/season`));
    for (const lg of leagues) {
      const sp = `leagues/${lg.id}/snaps/season`, old = snaps.get(sp)?.data;
      if (!old?.members) continue;
      const ob = Object.fromEntries(old.members.map((x) => [x.uid, x])), tbl = leagueTable(lg, published, scoresByMatch, profiles);
      if (tbl.length !== old.members.length || tbl.some((r) => ob[r.id]?.pos !== r.pos)) bad(`ליגה ${lg.id}`);
      w.push({ path: sp, merge: true, data: { members: tbl.map((r) => ({ ...ob[r.id], place: r.place })) } });
    }
    await store.commitAll(w);
    await store.commit([{ path: PLACES_MARK(seasonId), data: { at: isoNow(now), matches: ids, writes: w.length } }]);
    return { backfilled: seasonId, matches: ids.length, writes: w.length };
  });
}

/* ───────── נעילה ───────── */
export async function lockMatch(store, matchId, { now }) {
  return withLease(store, 'season', now, async () => {
    const doc = await store.get(`predMatches/${matchId}`);
    const match = doc?.data;
    if (!match || match.status !== STATUS.OPEN || Date.parse(match.lockAt) > Date.parse(now)) return { skipped: true };
    const [raw, leaguesAll] = await Promise.all([loadPredictions(store, matchId), loadLeagues(store, match.seasonId)]);
    const leagues = leaguesAll.map((l) => ({ ...l, memberUids: inSeasonAtLock(l, match) })).filter((l) => l.memberUids.length);
    const profiles = await loadProfiles(store, [...Object.keys(raw), ...leagues.flatMap((l) => l.memberUids)]);
    const predictions = activeOnly(raw, profiles);
    const { writes } = buildLockSnapshot({ match, predictions, profiles, leagues, now });
    addUids(writes, leagues);
    const last = writes.filter((w) => w.path === `predMatches/${matchId}`).map((w) => ({ ...w, ifUpdateTime: doc.updateTime }));
    await store.commitAll([...writes.filter((w) => w.path !== `predMatches/${matchId}`), ...entriesWrites(match, predictions)]);
    await store.commit(last);
    return { locked: true, players: Object.keys(predictions).length, leagues: leagues.length };
  });
}
// השורות בתמונת הליגה מסודרות לפי uid ממוין. מוסיפים uid כדי שהאוהד יזהה את השורה שלו גם כשיש שני "יוסי לוי".
// נקרא רק לחברי הליגה, שרואים את memberUids ממילא.
function addUids(writes, leagues) {
  const by = new Map(leagues.map((l) => [l.id, [...l.memberUids].sort()]));
  for (const w of writes) {
    const m = /^leagues\/([^/]+)\/snaps\//.exec(w.path);
    if (m) w.data.members = w.data.members.map((x, i) => ({ ...x, uid: by.get(m[1])[i] }));
  }
}

/* ───────── חישוב ופרסום (וגם תיקון רשמי) ─────────
   result/reason: רק בתיקון. בלי result - מחשבים לפי מה ששמור ב-predResults. */
export async function scoreMatch(store, matchId, { now, by, result = null, reason = null, settings }) {
  return withLease(store, 'season', now, async () => {
    const [mDoc, rDoc] = [await store.get(`predMatches/${matchId}`), await store.get(`predResults/${matchId}`)];
    const match = mDoc?.data;
    if (!match) throw new Error('המשחק לא קיים');
    if (![STATUS.PENDING, STATUS.PUBLISHED].includes(match.status)) return { skipped: match.status };
    if (!rDoc && !result) throw new Error('אין תוצאה למשחק');
    const res = result || rDoc.data;
    if (result) checkResult(match, result, { by, now });

    const others = (await publishedMatches(store, match.seasonId)).filter((m) => m.id !== matchId);
    const times = {};
    const [raw, leaguesAll, prevSeason, totals, oldScores] = await Promise.all([
      loadPredictions(store, matchId, times), loadLeagues(store, match.seasonId), loadPrevSeason(store, match.seasonId, matchId),
      loadTotals(store, others.map((m) => m.id)), store.queryAll('predScores', [['matchId', 'EQUAL', matchId]]),
    ]);
    const leagues = leaguesAll.map((l) => ({ ...l, memberUids: inSeasonAtLock(l, match) })).filter((l) => l.memberUids.length);
    const everyone = new Set([...Object.keys(raw), ...Object.keys(prevSeason), ...leaguesAll.flatMap((l) => l.memberUids), ...Object.values(totals).flatMap((t) => Object.keys(t))]);
    const profiles = await loadProfiles(store, [...everyone]);
    const predictions = activeOnly(raw, profiles);
    const otherScores = Object.fromEntries(Object.entries(totals).map(([id, t]) => [id, activeOnly(t, profiles)]));
    const run = (match.scoringRun || 0) + 1;
    // הניקוד הקודם לשורת "עודכן". אם ההרצה הזו כבר כתבה ונפלה - לוקחים את ה-from שלה, לא את מה שדרסנו
    const prevScores = Object.fromEntries(oldScores.map(({ data: s }) => [s.uid, { total: s.scoringRun === run ? (s.updated ? s.updated.from : s.total) : s.total }]));

    const out = buildScoringRun({ match, result: res, predictions, profiles, leagues, otherScores, prevScores, prevSeason,
      periods: settings?.periods || [], kickoffs: Object.fromEntries(others.map((m) => [m.id, m.kickoff])), leads: Object.fromEntries(Object.keys(predictions).map((u) => [u, leadOf(times[u], match.lockAt)])), by, now, reason, ...(settings?.scoring ? { config: settings.scoring } : {}) });
    if (out.noop) return { noop: true };

    const published = [...others, out.match];
    const allTotals = { ...otherScores, [matchId]: out.scores };
    addUids(out.writes, leagues);
    const lgById = new Map(leagues.map((l) => [l.id, new Map(leagueTable(l, published, allTotals, profiles).map((r) => [r.id, r]))]));
    for (const w of out.writes) {
      if (w.path.startsWith('predMe/')) w.data.prev = { matchId, pos: prevSeason[w.data.uid]?.pos ?? null };
      const m = /^leagues\/([^/]+)\/snaps\//.exec(w.path);
      if (m) for (const x of w.data.members) { const r = lgById.get(m[1]).get(x.uid); x.seasonTotal = r?.total ?? 0; x.seasonPos = r?.pos ?? null; x.seasonPlace = r?.place ?? null; }
      if (w.path === `predCrowd/${matchId}`) { const t = Object.values(out.scores).map((x) => x.total); w.data.avg = t.length ? Math.round(t.reduce((a, b) => a + b, 0) / t.length) : null; }
      if (w.path === `predResults/${matchId}` && result) w.data = { ...result, matchId, ...w.data, correctedBy: by };
    }
    const isFinal = (w) => w.path === `predMatches/${matchId}` || w.path === `predResults/${matchId}` || w.path.startsWith('predAudit/');
    await store.commitAll([
      ...out.writes.filter((w) => !isFinal(w)), ...totalsWrites(match, out.scores),
      ...await leagueSeasonWrites(store, leaguesAll, published, allTotals, profiles, matchId, now),
    ]);
    const final = out.writes.filter(isFinal).map((w) => (w.path === `predMatches/${matchId}` ? { ...w, ifUpdateTime: mDoc.updateTime } : w));
    // עבודת "תוצאות" לאוהדים נפתחת באותה כתיבה של הפרסום - או ששניהם קרו או שאף אחד
    if (out.push) final.push({ path: `predJobs/results_${matchId}`, data: { type: 'results', matchId, seasonId: match.seasonId, state: 'todo', cursor: null, at: isoNow(now) } });
    await store.commit(final);
    return { published: true, run: out.run, correction: out.isCorrection, players: Object.keys(out.scores).length };
  });
}
// אותן בדיקות של הזנת תוצאה (סגל, עקביות, בונוס) גם לתיקון רשמי
function checkResult(match, result, { by, now }) { enterResult({ ...match, status: STATUS.PENDING }, result, { by, now }); }

/* ───────── חישוב עונה מחדש: אחרי "לא נספר" או פסילה ───────── */
export async function rebuildSeason(store, seasonId, { now, by, reason, matchId, settings }) {
  return withLease(store, 'season', now, async () => {
    const published = await publishedMatches(store, seasonId);
    const ids = new Set(published.map((m) => m.id));
    const [totals, leagues, prev] = await Promise.all([loadTotals(store, [...ids]), loadLeagues(store, seasonId), loadPrevSeason(store, seasonId, null)]);
    const profiles = await loadProfiles(store, [...Object.keys(prev), ...leagues.flatMap((l) => l.memberUids), ...Object.values(totals).flatMap((t) => Object.keys(t))]);
    const scoresByMatch = Object.fromEntries(Object.entries(totals).map(([id, t]) => [id, activeOnly(t, profiles)]));
    // "המשחק האחרון" שבוטל לא נשאר על המסך
    for (const u of Object.keys(prev)) if (prev[u].last && !ids.has(prev[u].last.matchId)) prev[u].last = null;
    const { writes, seasonRank } = recomputeSeason({ seasonId, scoresByMatch, profiles, prevSeason: prev, periods: settings?.periods || [],
      kickoffs: Object.fromEntries(published.map((m) => [m.id, m.kickoff])), by, now, reason, matchId: matchId || seasonId });
    // חץ ▲▼ שנובע מביטול משחק מטעה - מנקים
    for (const w of writes) {
      if (w.path.startsWith('predMe/')) { w.data.change = null; w.data.prev = null; }
      if (w.path === `predStandings/${seasonId}`) w.data.top = w.data.top.map((r) => ({ ...r, change: null }));
    }
    await store.commitAll([...writes, ...await leagueSeasonWrites(store, leagues, published, scoresByMatch, profiles, null, now)]);
    return { rebuilt: true, players: seasonRank.length };
  });
}
