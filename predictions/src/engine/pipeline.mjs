// הניחוש הצהוב - שלב 4: מחזור החיים של משחק + מה הוורקר כותב.
// טהור לגמרי: מקבל מצב, מחזיר מסמכים לכתיבה. בלי רשת, בלי שעון (now מועבר מבחוץ).
// הוורקר רק קורא את הקלט, קורא לפונקציות כאן וכותב את הפלט בדריסה.
import { guessOf } from './guess.mjs';
import { scoreMatchAll, rank, seasonTotals, validateResult, DEFAULT_CONFIG, QUESTION_ORDER, isBonusNum, BONUS_NUM, GUESS_PUBLIC_FROM, guessPublic } from './scoring.mjs';

export const STATUS = Object.freeze({
  DRAFT: 'draft',           // טיוטה - לא נראה לאוהדים
  OPEN: 'open',             // פתוח לניחושים עד lockAt
  LOCKED: 'locked',         // ננעל, מחכה לתוצאה
  PENDING: 'pending',       // תוצאה הוזנה, ממתינה לפרסום (חלון תיקון שקט)
  PUBLISHED: 'published',   // חושב ופורסם
  CANCELLED: 'cancelled',   // בוטל לפני שנוחש/שוחק
  VOID: 'void',             // "לא נספר" - הופסק / נקבע משחק חוזר
});

export const PUBLISH_DELAY_MIN = 30; // סופי (החלטה 27)
export const TOP_N = 100;

// ── עזרים ──
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
export function inputHash(obj) { // FNV-1a 32bit על JSON קנוני - מזהה "אותו קלט בדיוק"
  const s = canon(obj);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
const iso = (d) => new Date(d).toISOString();
function audit(action, by, at, matchId, before, after, reason) {
  return { path: `predAudit/${matchId}_${action}_${Date.parse(at)}`, data: { action, by, at, matchId, before: before ?? null, after: after ?? null, reason: reason || null } };
}

// ── יצירת משחק ──
// lockAt = שעת הפתיחה (החלטה: אין משחק בלי מועד; נעילה בשריקה).
export function createMatch({ id, seasonId, opponent, competition, kickoff, home, stadium, squad, bonusQ, by, now }) {
  if (!id || !seasonId) throw new Error('חסר מזהה משחק או עונה');
  if (!opponent) throw new Error('חסרה יריבה');
  if (!competition) throw new Error('חסרה מסגרת');
  if (!kickoff || isNaN(Date.parse(kickoff))) throw new Error('חסר מועד (תאריך ושעה)');
  if (!home && !(typeof stadium === 'string' && stadium.trim())) throw new Error('במשחק חוץ חובה לרשום איצטדיון');
  if (!Array.isArray(squad) || squad.length < 11) throw new Error('הסגל קצר מ-11 שחקנים');
  if (bonusQ && (!bonusQ.text || (!BONUS_NUM[bonusQ.kind] && (!Array.isArray(bonusQ.options) || bonusQ.options.length < 2)))) throw new Error('שאלת בונוס צריכה נוסח ולפחות 2 תשובות');
  const match = {
    id, seasonId, clubId: 'mta', opponent, competition, home: !!home,
    stadium: (stadium || '').trim() || null, kickoff: iso(kickoff), lockAt: iso(kickoff), status: STATUS.DRAFT,
    squad: [...squad], bonusQ: bonusQ || null, scoringRun: 0, createdAt: iso(now), createdBy: by,
  };
  return { match, writes: [{ path: `predMatches/${id}`, data: match }, audit('create', by, iso(now), id, null, { opponent, kickoff: match.kickoff }, null)] };
}

// ── מעברי סטטוס של המנהל ──
// כל מעבר מחזיר משחק חדש + רשומת יומן. מעבר לא חוקי זורק - הממשק מציג את ההודעה.
const ALLOWED = {
  open: [STATUS.DRAFT],
  reschedule: [STATUS.DRAFT, STATUS.OPEN],               // לפני הנעילה: מזיזים מועד, הנעילה זזה איתו
  reopen: [STATUS.LOCKED],                               // נדחה אחרי הנעילה (החלטה 14) - רק בלי תוצאה
  cancel: [STATUS.DRAFT, STATUS.OPEN],
  void: [STATUS.LOCKED, STATUS.PENDING, STATUS.PUBLISHED], // הופסק / משחק חוזר - "לא נספר"
};
export function transition(match, action, { by, now, kickoff, reason } = {}) {
  const allowed = ALLOWED[action];
  if (!allowed) throw new Error('פעולה לא מוכרת: ' + action);
  let st = match.status;
  if (st === STATUS.OPEN && Date.parse(now) >= Date.parse(match.lockAt)) st = STATUS.LOCKED; // נעול בפועל לפי השעון
  if (!allowed.includes(st)) throw new Error(`אי אפשר ${action} כשהמשחק ${st}`);
  if ((action === 'reopen' || action === 'void' || action === 'cancel') && !reason) throw new Error('חובה לכתוב סיבה');
  const m = { ...match };
  const before = { status: match.status, kickoff: match.kickoff, lockAt: match.lockAt };
  if (action === 'open') { m.status = STATUS.OPEN; m.cards = true; } // §954 חמש שאלות (ולא 8): ממשחק שנפתח מעכשיו
  if (action === 'reschedule' || action === 'reopen') {
    if (!kickoff || isNaN(Date.parse(kickoff))) throw new Error('חסר מועד חדש');
    if (Date.parse(kickoff) <= Date.parse(now)) throw new Error('המועד החדש כבר עבר');
    if (st !== STATUS.DRAFT) m.movedFrom = m.kickoff; // האוהד רואה שהמשחק הוזז
    m.kickoff = iso(kickoff); m.lockAt = iso(kickoff);
    if (action === 'reopen') m.status = STATUS.OPEN; // הניחושים הקיימים נשמרים ונפתחים לעריכה
  }
  if (action === 'cancel') m.status = STATUS.CANCELLED;
  if (action === 'void') { m.status = STATUS.VOID; m.voidedFrom = st; }
  const after = { status: m.status, kickoff: m.kickoff, lockAt: m.lockAt };
  return { match: m, needsSeasonRecompute: action === 'void' && st === STATUS.PUBLISHED, writes: [{ path: `predMatches/${m.id}`, data: m }, audit(action, by, iso(now), m.id, before, after, reason)] };
}

// "מה הצהובים חושבים" באחוזים. §965: משותף לנעילה ולתמונה החיה בזמן שהמשחק פתוח (liveCrowd)
export function crowdOf(match, predictions, now) {
  const uids = Object.keys(predictions).sort();
  const n = uids.length;
  const pct = (c) => (n ? Math.round((c * 100) / n) : 0);
  const dirC = { W: 0, D: 0, L: 0 }, exactC = {}, scorerC = {};
  for (const u of uids) {
    const p = predictions[u];
    const d = p.dir || (p.m != null ? (p.m > p.o ? 'W' : p.m < p.o ? 'L' : 'D') : null);
    if (d) dirC[d]++;
    if (p.m != null) { const k = `${p.m}-${p.o}`; exactC[k] = (exactC[k] || 0) + 1; }
    for (const s of new Set(p.scorers || [])) scorerC[s] = (scorerC[s] || 0) + 1;
  }
  const top = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, k).map(([v, c]) => ({ v, pct: pct(c) }));
  return { matchId: match.id, count: n, dir: { W: pct(dirC.W), D: pct(dirC.D), L: pct(dirC.L) }, exact: top(exactC, 3), scorers: top(scorerC, 5), at: iso(now) };
}

// ── נעילה: פעולה חד-פעמית של ה-cron (מוגנת ב-createDocWithId על lockRuns/{matchId}) ──
// כותבת "מה הצהובים חושבים" באחוזים ותמונות מצב לליגות - בלי ניקוד.
export function buildLockSnapshot({ match, predictions, profiles = {}, leagues = [], now }) {
  const crowd = crowdOf(match, predictions, now);
  const m = { ...match, status: STATUS.LOCKED, lockedAt: iso(now) };
  const writes = [{ path: `predCrowd/${match.id}`, data: crowd }, { path: `predMatches/${match.id}`, data: m }];
  for (const lg of leagues) {
    const members = [...lg.memberUids].sort().map((u) => ({
      uid: u, nickname: profiles[u]?.nickname || 'אוהד', filled: !!predictions[u], pred: predictions[u] ? strip(predictions[u]) : null,
    }));
    writes.push({ path: `leagues/${lg.id}/snaps/${match.id}`, data: { matchId: match.id, leagueId: lg.id, stage: 'locked', members, at: iso(now) } });
  }
  return { crowd, match: m, writes };
}
function strip(p) { const o = {}; for (const k of ['dir', 'm', 'o', 'scorers', 'ht', 'cs', 'ast', 'sub1', 'subsc', 'bonusQ', 'yc', 'ycp']) if (p[k] !== undefined) o[k] = p[k]; return o; }

// ── הזנת תוצאה: נשמרת כ"ממתינה" ולא מתפרסמת מיד ──
// תיקון בחלון ההמתנה = שקט (לא "תיקון רשמי"). אחרי פרסום - correctResult עם סיבה.
export function enterResult(match, result, { by, now, publishNow = false }) {
  let st = match.status;
  if (st === STATUS.OPEN && Date.parse(now) >= Date.parse(match.lockAt)) st = STATUS.LOCKED;
  if (![STATUS.LOCKED, STATUS.PENDING].includes(st)) throw new Error(st === STATUS.PUBLISHED ? 'כבר פורסם - השתמשו ב"תיקון רשמי"' : `אי אפשר להזין תוצאה כשהמשחק ${st}`);
  validateResult(result, match);
  for (const s of [...result.scorers, ...(result.assists || []), ...(result.firstSubs || []), ...(result.booked || [])]) {
    if (s !== 'OG' && s !== 'NONE' && !match.squad.includes(s)) throw new Error('שחקן לא מהסגל: ' + s);
  }
  // דקה: 'NONE' = לא קרה, ואף אחד לא מקבל נקודות
  if (match.bonusQ && result.bonusQ != null && result.bonusQ !== 'ALL' && !(BONUS_NUM[match.bonusQ.kind] ? result.bonusQ === 'NONE' || isBonusNum(match.bonusQ.kind, result.bonusQ) : match.bonusQ.options.includes(result.bonusQ))) throw new Error('תשובת הבונוס לא מהאפשרויות');
  const publishAt = publishNow ? iso(now) : iso(Date.parse(now) + PUBLISH_DELAY_MIN * 60000);
  const m = { ...match, status: STATUS.PENDING, publishAt };
  const res = { ...result, matchId: match.id, published: false, enteredBy: by, enteredAt: iso(now) };
  return {
    match: m,
    writes: [
      { path: `predMatches/${m.id}`, data: m },
      { path: `predResults/${m.id}`, data: res },
      audit(st === STATUS.PENDING ? 'result_edit' : 'result_enter', by, iso(now), m.id, null, result, null),
    ],
  };
}

// ── החישוב עצמו: מה נכתב בפרסום ובכל תיקון ──
// input: match, result, predictions {uid: pred}, profiles {uid:{nickname}}, leagues [{id, memberUids}],
//        otherScores {matchId: {uid: {total, base}}} - ניקוד שאר המשחקים שפורסמו בעונה (מ-predScores),
//        prevScores {uid: {total}} - הניקוד הקודם של המשחק הזה אם זה תיקון (לשורת "עודכן"),
//        prevSeason {uid: {pos}} - מיקום עונתי לפני המשחק (לחץ שינוי).
// idempotent: אותו קלט → אותם מסמכים בדיוק. דריסה, לא תוספת; העונה מחושבת מסכום כל המשחקים.
// §925 (רמי 19.12): "ניחש 2:1" בטבלאות לפי מחזור. רק התוצאה (או הכיוון, אם לא מולאה תוצאה), ורק אחרי הפרסום.
// בטבלה הכללית - רק ממשחק שנפתח אחרי GUESS_PUBLIC_FROM
export { guessOf };
export function buildScoringRun({ match, result, predictions, profiles = {}, leagues = [], otherScores = {}, prevScores = null, prevSeason = {}, periods = [], kickoffs = {}, leads = {}, by, now, reason = null, config = DEFAULT_CONFIG }) {
  const hash = inputHash({ result: strip2(result), predictions: Object.fromEntries(Object.keys(predictions).sort().map((u) => [u, strip(predictions[u])])), bonusQ: match.bonusQ, voided: match.voided || [], config });
  if (match.scoredHash === hash) return { noop: true, hash, writes: [] }; // חישוב כפול על אותו קלט - לא נוגעים
  const isCorrection = (match.scoringRun || 0) > 0;
  if (isCorrection && !reason) throw new Error('תיקון אחרי פרסום חייב סיבה כתובה');
  const run = (match.scoringRun || 0) + 1;
  const at = iso(now);
  const { scores, crowd } = scoreMatchAll(predictions, result, match, config);
  const uids = Object.keys(scores).sort();
  for (const u of uids) scores[u].lead = leads[u] || 0; // §969 שובר השוויון של המקום האישי - מחוץ ל-hash, לא משנה ניקוד

  // דירוג המשחק
  const pick = (s) => ({ total: s.total, base: s.base, exact: s.exact || 0, lead: s.lead || 0 });
  const matchRank = rank(uids.map((u) => ({ id: u, ...pick(scores[u]) })));
  const matchPos = Object.fromEntries(matchRank.map((r) => [r.id, r]));

  // דירוג עונתי - מכל המשחקים שפורסמו, כשהמשחק הזה מוחלף (לא מתווסף)
  const all = { ...otherScores, [match.id]: Object.fromEntries(uids.map((u) => [u, pick(scores[u])])) };
  const seasonRank = rank(seasonTotals(Object.keys(all).sort().map((k) => all[k])));
  const writes = [];

  for (const u of uids) {
    const s = scores[u];
    const updated = isCorrection && prevScores && prevScores[u] && prevScores[u].total !== s.total
      ? { from: prevScores[u].total, at } : null;
    writes.push({ path: `predScores/${match.id}_${u}`, data: {
      uid: u, matchId: match.id, seasonId: match.seasonId, rows: s.rows, base: s.base, bonus: s.bonus, total: s.total, exact: s.exact || 0,
      pos: matchPos[u].pos, shared: matchPos[u].shared, place: matchPos[u].place, of: uids.length, scoringRun: run, updated,
    } });
  }
  const nick = (u) => profiles[u]?.nickname || 'אוהד', pic = (u) => (profiles[u]?.photo ? { photo: profiles[u].photo } : {}); // §923 תמונה ליד השם
  const joined = (u) => profiles[u]?.joinedAt;
  const periodRanks = periodStandings(periods, all, { ...kickoffs, [match.id]: match.kickoff });
  writes.push(...seasonWrites(match.seasonId, seasonRank, nick, prevSeason, (u) => (scores[u] ? { matchId: match.id, total: scores[u].total } : undefined), run, at, periodRanks, joined, pic));
  const shown = guessPublic(match), g = (u) => (shown && guessOf(predictions[u]) ? { g: guessOf(predictions[u]) } : {});
  writes.push({ path: `predStandings/${match.seasonId}_m_${match.id}`, data: {
    seasonId: match.seasonId, matchId: match.id, count: matchRank.length, scoringRun: run,
    top: matchRank.slice(0, TOP_N).map((r) => ({ nickname: nick(r.id), ...pic(r.id), ...g(r.id), total: r.total, pos: r.pos, shared: r.shared, place: r.place })),
  } });
  // כמה צדקו בכל שאלה - לצד "מה הצהובים חושבים" (מיזוג למסמך הנעילה)
  const correctPct = {};
  for (const q of QUESTION_ORDER) if (crowd[q] && crowd[q].answered) correctPct[q] = Math.round((crowd[q].correct * 100) / crowd[q].answered);
  writes.push({ path: `predCrowd/${match.id}`, merge: true, data: { correctPct, scoringRun: run } });

  // ליגות: הניחושים + הניקוד + הדירוג בתוך הליגה (למשחק ולעונה)
  for (const lg of leagues) {
    const mem = [...lg.memberUids].sort();
    const lgMatch = rank(mem.filter((u) => scores[u]).map((u) => ({ id: u, ...pick(scores[u]) })));
    const lgSeason = rank(seasonRank.filter((r) => mem.includes(r.id)).map((r) => ({ id: r.id, total: r.total, base: r.base, exact: r.exact, lead: r.lead })));
    const posM = Object.fromEntries(lgMatch.map((r) => [r.id, r.pos])), plM = Object.fromEntries(lgMatch.map((r) => [r.id, r.place]));
    const posS = Object.fromEntries(lgSeason.map((r) => [r.id, r.pos])), plS = Object.fromEntries(lgSeason.map((r) => [r.id, r.place]));
    writes.push({ path: `leagues/${lg.id}/snaps/${match.id}`, data: {
      matchId: match.id, leagueId: lg.id, stage: 'scored', scoringRun: run, at,
      members: mem.map((u) => ({ uid: u, nickname: nick(u), filled: !!predictions[u], pred: predictions[u] ? strip(predictions[u]) : null,
        total: scores[u]?.total ?? 0, matchPos: posM[u] ?? null, matchPlace: plM[u] ?? null, seasonTotal: seasonRank.find((r) => r.id === u)?.total ?? 0, seasonPos: posS[u] ?? null, seasonPlace: plS[u] ?? null })),
    } });
  }

  const m = { ...match, status: STATUS.PUBLISHED, scoringRun: run, scoredHash: hash, publishedAt: match.publishedAt || at, correctedAt: isCorrection ? at : null };
  writes.push({ path: `predMatches/${match.id}`, data: m });
  writes.push({ path: `predResults/${match.id}`, merge: true, data: { published: true, scoringRun: run } });
  writes.push(audit(isCorrection ? 'correct' : 'publish', by, at, match.id, isCorrection ? { scoringRun: run - 1 } : null, { scoringRun: run, players: uids.length }, reason));
  // פוש רק בפרסום הראשון. תיקון = שורת "עודכן" בלי פוש (החלטה 19).
  return { noop: false, hash, run, isCorrection, push: !isCorrection, match: m, scores, writes };
}
function strip2(r) { const o = { ...r }; delete o.published; delete o.enteredBy; delete o.enteredAt; delete o.scoringRun; delete o.matchId; return o; }

// ── מסמכי העונה: predMe לכל אוהד + 100 המובילים. משותף לחישוב ולחישוב-עונה-מחדש ──
// last(u) מחזיר undefined = "לא נוגעים בניקוד האחרון" (נשמר מהמסמך הקיים במיזוג).
function seasonWrites(seasonId, seasonRank, nick, prevSeason, last, run, at, periodRanks = [], joined = () => undefined, pic = () => ({})) {
  const out = [];
  for (const r of seasonRank) {
    const prev = prevSeason[r.id]?.pos ?? null;
    const data = { uid: r.id, seasonId, total: r.total, base: r.base, exact: r.exact || 0, played: r.played, pos: r.pos, shared: r.shared, place: r.place,
      of: seasonRank.length, change: prev == null ? null : prev - r.pos, scoringRun: run };
    const l = last(r.id);
    data.last = l === undefined ? (prevSeason[r.id]?.last ?? null) : l;
    // מקום בתקופות פרס (למשל "החודש הראשון") - בתוך מסמך העונה, בלי כתיבה נוספת לכל אוהד
    if (periodRanks.length) {
      data.periods = {};
      for (const pr of periodRanks) { const me = pr.rank.find((x) => x.id === r.id); data.periods[pr.period.id] = me ? { pos: me.pos, shared: me.shared, place: me.place, total: me.total, of: pr.rank.length } : null; }
    }
    out.push({ path: `predMe/${seasonId}_${r.id}`, data });
  }
  out.push({ path: `predStandings/${seasonId}`, data: {
    seasonId, count: seasonRank.length, updatedAt: at, scoringRun: run, prizeLeader: prizeLeader(seasonRank, nick, joined),
    top: seasonRank.slice(0, TOP_N).map((r) => ({ nickname: nick(r.id), ...pic(r.id), total: r.total, exact: r.exact || 0, pos: r.pos, shared: r.shared, place: r.place, played: r.played,
      change: prevSeason[r.id]?.pos != null ? prevSeason[r.id].pos - r.pos : null })),
  } });
  // טבלת תקופה: predStandings/{season}_p_{periodId}. closed = התקופה נגמרה, המקום הראשון הוא הזוכה
  for (const pr of periodRanks) {
    out.push({ path: `predStandings/${seasonId}_p_${pr.period.id}`, data: {
      seasonId, periodId: pr.period.id, label: pr.period.label || null, from: pr.period.from, to: pr.period.to,
      matches: pr.matches, count: pr.rank.length, updatedAt: at, scoringRun: run, prizeLeader: prizeLeader(pr.rank, nick, joined), closed: !!at && Date.parse(at) >= Date.parse(pr.period.to),
      top: pr.rank.slice(0, TOP_N).map((r) => ({ nickname: nick(r.id), ...pic(r.id), total: r.total, exact: r.exact || 0, pos: r.pos, shared: r.shared, place: r.place, played: r.played })),
    } });
  }
  return out;
}

// ── מי מוביל לפרס: המקום הראשון. שוויון מלא במקום הראשון - מי שהצטרף לליגה ראשון (החלטה 26) ──
export function prizeLeader(ranked, nick, joined = () => undefined) {
  const firsts = ranked.filter((r) => r.pos === 1);
  if (!firsts.length) return null;
  const t = (u) => { const v = Date.parse(joined(u)); return Number.isFinite(v) ? v : Infinity; };
  const w = [...firsts].sort((a, b) => t(a.id) - t(b.id) || (a.id < b.id ? -1 : 1))[0];
  return { nickname: nick(w.id), total: w.total, byJoin: firsts.length > 1 };
}

// ── תקופות פרס: periods = [{ id, label, from, to }] (מ-עד, לפי שעת המשחק). kickoffs = { matchId: iso } ──
// משחק נספר בתקופה אם שעת הפתיחה שלו בתוך [from, to). סכום, לא מצטבר - כמו העונה.
export function periodStandings(periods, scoresByMatch, kickoffs) {
  return periods.map((period) => {
    const from = Date.parse(period.from), to = Date.parse(period.to);
    if (!(from < to)) throw new Error(`תקופה ${period.id}: מועד התחלה חייב להיות לפני הסיום`);
    const ids = Object.keys(scoresByMatch).sort().filter((id) => { const k = Date.parse(kickoffs[id]); return k >= from && k < to; });
    return { period, matches: ids, rank: rank(seasonTotals(ids.map((id) => scoresByMatch[id]))) };
  });
}

// ── חישוב עונה מחדש בלי משחק: אחרי "לא נספר" למשחק שכבר פורסם ──
// scoresByMatch: ניקוד כל המשחקים שנספרים (בלי המשחק שבוטל). מי שנשאר בלי משחקים - מאופס, לא נמחק.
export function recomputeSeason({ seasonId, scoresByMatch, profiles = {}, prevSeason = {}, periods = [], kickoffs = {}, by, now, reason, matchId }) {
  const at = iso(now);
  const seasonRank = rank(seasonTotals(Object.keys(scoresByMatch).sort().map((k) => scoresByMatch[k])));
  const nick = (u) => profiles[u]?.nickname || 'אוהד', pic = (u) => (profiles[u]?.photo ? { photo: profiles[u].photo } : {}); // §923 תמונה ליד השם
  const writes = seasonWrites(seasonId, seasonRank, nick, prevSeason, () => undefined, null, at, periodStandings(periods, scoresByMatch, kickoffs), (u) => profiles[u]?.joinedAt, pic);
  const have = new Set(seasonRank.map((r) => r.id));
  for (const u of Object.keys(prevSeason).sort()) if (!have.has(u)) {
    writes.push({ path: `predMe/${seasonId}_${u}`, data: { uid: u, seasonId, total: 0, base: 0, played: 0, pos: null, shared: false, of: seasonRank.length, change: null, last: null, scoringRun: null } });
  }
  writes.push(audit('season_recompute', by, at, matchId, null, { players: seasonRank.length }, reason));
  return { writes, seasonRank };
}

// ── ביטול שאלה לכולם (שאלה שלא ניתן להכריע) ──
export function voidQuestion(match, q, { by, now, reason }) {
  if (!reason) throw new Error('חובה לכתוב סיבה');
  if (!QUESTION_ORDER.includes(q)) throw new Error('שאלה לא מוכרת: ' + q);
  const voided = [...new Set([...(match.voided || []), q])].sort();
  const m = { ...match, voided };
  return { match: m, writes: [{ path: `predMatches/${m.id}`, data: m }, audit('void_q', by, iso(now), m.id, { voided: match.voided || [] }, { voided }, reason)] };
}

// ── התראה למנהל: משחק שנגמר בלי תוצאה (שעתיים אחרי הפתיחה) ──
export function overdueResults(matches, now) {
  return matches.filter((m) => [STATUS.OPEN, STATUS.LOCKED].includes(m.status) && Date.parse(now) - Date.parse(m.kickoff) >= 2 * 3600000).map((m) => m.id);
}
// ── מה ה-cron מפרסם עכשיו: ממתינים שחלון ההמתנה שלהם עבר ──
export function duePublish(matches, now) {
  return matches.filter((m) => m.status === STATUS.PENDING && Date.parse(m.publishAt) <= Date.parse(now)).map((m) => m.id);
}

// ── לפני כתיבה ל-Firestore: שדות זמן חייבים להיות Timestamp, לא טקסט ──
// החוקים משווים request.time < lockAt; מחרוזת מול זמן = שגיאה = חסימה תמידית. הוורקר ממיר לפי הרשימה הזו.
export const TIMESTAMP_FIELDS = ['kickoff', 'lockAt', 'publishAt', 'createdAt', 'lockedAt', 'publishedAt', 'correctedAt', 'enteredAt', 'at', 'updatedAt'];
export function convertTimes(data, toTs) {
  if (Array.isArray(data)) return data.map((x) => convertTimes(x, toTs));
  if (!data || typeof data !== 'object') return data;
  const o = {};
  for (const [k, v] of Object.entries(data)) o[k] = TIMESTAMP_FIELDS.includes(k) && typeof v === 'string' && !isNaN(Date.parse(v)) ? toTs(v) : convertTimes(v, toTs);
  return o;
}
