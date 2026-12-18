// Yellow League - חידון המכביסטים, שכבת הנתונים של האוהד (§874, שלב 2). בלי UI.
// קריאות: ישר מ-Firestore לפי החוקים (קטע "חידון המכביסטים" ב-firestore.rules). כל מה שאחרי הפרסום נפתח רק כשהחידון published.
// פעולות: POST /quiz/league בוורקר (state/join/start/select/next/resume). השאלות, המפתח והזמן - רק מהשרת.
// F = מודול Firestore (CDN בדפדפן, npm בבדיקות). api = makeApi(... '/quiz/league').

export const QUIZ_TERMS = 'quiz-v1'; // = QUIZ_TERMS בשרת (predictions/src/quiz/server.mjs)
export const GRACE_MS = 1000;       // = GRACE_MS במנוע: הדדליין שהשרת שולח כולל שנייה של סובלנות
export const POINTS = 2, COUNT = 5, MAX = 10;

export function createQuizClient(F, db, uid, { api, now = () => Date.now() } = {}) {
  const ms = (t) => (t == null ? null : typeof t === 'string' ? Date.parse(t) : t.toMillis ? t.toMillis() : +t);
  const denied = (e) => /permission|PERMISSION_DENIED/i.test(String(e && (e.code || e.message)));
  // מסמך שהחוקים עוד לא פותחים (לפני פרסום, או שלא קיים) = null. שגיאת רשת נזרקת
  const read = async (...p) => { try { const s = await F.getDoc(F.doc(db, ...p)); return s.exists() ? { id: s.id, ...s.data() } : null; } catch (e) { if (denied(e)) return null; throw e; } };
  const list = async (q) => { try { return (await F.getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() })); } catch (e) { if (denied(e)) return []; throw e; } };
  const json = (s, d = null) => { try { return typeof s === 'string' ? JSON.parse(s) : s ?? d; } catch { return d; } };

  /* ───── השעון: רק מהשרת. skew = שעון השרת פחות שעון המכשיר, מכל תשובה ───── */
  let skew = 0;
  const serverNow = () => now() + skew;
  const sync = (r) => { if (r?.serverNow) { const s = Date.parse(r.serverNow) - now(); if (!isNaN(s)) skew = s; } return r; };

  /* ───── קריאות ───── */
  const settings = () => read('settings', 'quiz');
  const isTester = async () => !!(await read('predTesters', uid));
  const profile = () => read('quizProfiles', uid);
  const gameNick = async () => (await read('gameProfiles', uid))?.nickname || null;
  const match = (id) => read('predMatches', id);
  // רק החידונים שסביב היום (אינדקס אוטומטי על kickoff), כמו nearMatches של הניחושים
  async function near(seasonId, backDays = 21) {
    const q = F.query(F.collection(db, 'quizzes'), F.where('kickoff', '>=', new Date(now() - backDays * 864e5)));
    return (await list(q)).filter((x) => x.seasonId === seasonId).sort((a, b) => ms(a.lockAt) - ms(b.lockAt));
  }
  async function published(seasonId) {
    const q = F.query(F.collection(db, 'quizzes'), F.where('seasonId', '==', seasonId), F.where('status', '==', 'published'));
    return (await list(q)).sort((a, b) => ms(b.lockAt) - ms(a.lockAt));
  }
  const contests = async (seasonId) => (await list(F.query(F.collection(db, 'quizContests'), F.where('seasonId', '==', seasonId)))).sort((a, b) => (a.from < b.from ? -1 : 1));
  const me = (seasonId) => read('quizMe', `${seasonId}_${uid}`);
  async function result(matchId) {
    const r = await read('quizResults', `${matchId}_${uid}`);
    return r && { ...r, rows: json(r.rows, []) };
  }
  async function reveal(matchId) { const r = await read('quizReveal', matchId); return r ? json(r.questions, null) : null; }
  async function crowd(matchId) { const r = await read('quizCrowd', matchId); return r ? { ...r, pct: json(r.pct, {}) } : null; }
  const roundTable = (matchId) => read('quizRoundTables', matchId);
  const seasonTable = (seasonId) => read('quizStandings', seasonId);
  const monthTable = (seasonId, ym) => read('quizStandings', `${seasonId}_${ym}`);
  const contestTable = (id) => read('quizContestTables', id);
  async function saveBirthDate(birthDate) { await F.updateDoc(F.doc(db, 'members', uid), { birthDate }); }

  /* ───── פעולות בוורקר ───── */
  const call = async (body, o) => sync(await api(body, o));
  const state = (matchId) => call({ action: 'state', ...(matchId ? { matchId } : {}) }, { ms: 4000 });
  const join = ({ nickname, parentOk }) => call({ action: 'join', nickname, terms: QUIZ_TERMS, parentOk: parentOk === true });
  // §912ג הרשמה אחת לשני האתגרים - בקשה אחת, השרת כותב את שניהם יחד
  const joinLeague = ({ nickname, pushOptIn, parentOk }) => call({ action: 'joinLeague', nickname, terms: QUIZ_TERMS, pushOptIn: pushOptIn === true, parentOk: parentOk === true });
  const start = (matchId) => call({ action: 'start', matchId });
  const resume = (matchId) => call({ action: 'resume', matchId });
  const go = (matchId) => call({ action: 'go', matchId }); // §879: לשאלה הבאה אחרי שהזמן נגמר בזמן שיצא
  // seq = מספר פעולה עולה. לפי שעון השרת, כך שגם מכשיר שני (או טעינה מחדש) ממשיך מעל מה שכבר נקלט
  let lastSeq = 0;
  const nextSeq = (min = 0) => (lastSeq = Math.max(lastSeq + 1, Math.floor(serverNow()), min + 1));
  const select = (matchId, qid, value, seq) => call({ action: 'select', matchId, qid, value, seq });
  // §915 משוב: כוכבים + טקסט, ומצב המשוב של האוהד במחזור
  const feedback = ({ game, matchId, stars, text }) => call({ action: 'feedback', game, matchId, stars, text });
  const fbState = (matchId) => call({ action: 'fbState', matchId });
  const next = (matchId, qid, value, seq) => call({ action: 'next', matchId, qid, ...(value !== undefined ? { value, seq } : {}) });

  return { ms, serverNow, sync, nextSeq, settings, isTester, profile, gameNick, match, near, published, contests, me, result, reveal, crowd, roundTable, seasonTable, monthTable, contestTable, saveBirthDate,
    state, join, joinLeague, start, resume, go, select, next, feedback, fbState };
}

/* ───── ערך תקין לשליחה (אותם תנאים של cleanValue בשרת - ערך חלקי לא נשלח) ───── */
export function sendable(q, v) {
  if (v == null) return false;
  switch (q.type) {
    case 'mc': case 'image': return Number.isInteger(v);
    case 'year': return Number.isInteger(v) && v >= q.range[0] && v <= q.range[1];
    case 'score': return Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x) && x >= 0 && x <= 15);
    case 'typed': case 'hints': return typeof v === 'string' && v.trim().length > 0 && v.length <= 60;
    case 'order': return Array.isArray(v) && v.length === q.items.length;
    default: return false;
  }
}

/* ───── תצוגת תשובות אחרי הפרסום ───── */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function fmtAnswer(q, v) {
  if (v == null || v === '') return null;
  switch (q.type) {
    case 'mc': case 'image': return esc(q.options[v]);
    case 'score': return `<bdi dir="ltr">${v[0]}:${v[1]}</bdi>`;
    case 'order': return v.map((id, i) => `${i + 1}. ${esc(q.items.find((x) => x.id === id)?.t)}`).join(' · ');
    default: return esc(v);
  }
}
export function rightAnswer(q) {
  switch (q.type) {
    case 'mc': case 'image': return esc(q.options[q.answer]);
    case 'score': return `<bdi dir="ltr">${q.answer[0]}:${q.answer[1]}</bdi>`;
    case 'order': return q.items.map((x, i) => `${i + 1}. ${esc(x.t)}`).join(' · ');
    case 'typed': case 'hints': return esc(q.accept[0]);
    default: return esc(q.answer);
  }
}
