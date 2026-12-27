// הניחוש הצהוב - שלב 5: שכבת הנתונים של האוהד (מה ש-home.html יקרא).
// לא מייבא את Firebase בעצמו: מקבל את הפונקציות מבחוץ, כך שאותו קוד רץ בדפדפן (CDN 12.14)
// ובבדיקה מול האמולטור (npm). אין כאן UI - רק נתונים, שמירה וטקסטים.
//
// שימוש בדפדפן:
//   import * as F from 'https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js';
//   const pc = createPredClient(F, db, uid);

import { CARD_ANS, fiveOf } from '../engine/scoring.mjs';
export const PRED_FIELDS = ['dir', 'm', 'o', 'scorers', 'ht', 'cs', 'ast', 'sub1', 'subsc', 'bonusQ', 'yc', 'ycp'];
export const questionCount = (match) => (match?.cards ? 5 : 8); // §954 בלי שאלת הבונוס
export const SAVE_DEBOUNCE_MS = 1500;

/* ───────── השם בטבלאות ───────── */
const BLOCK = ['זונה', 'שרמוטה', 'כוס', 'מניאק', 'בן זונה', 'fuck', 'shit', 'nazi', 'נאצי', 'admin', 'מנהל', 'yellowzone', 'הבית הצהוב'];
// נרמול לצורך מסנן המילים בלבד: אותיות קטנות, בלי סימנים, רווחים → _.
export function normalizeNickname(raw) {
  return String(raw || '').trim().toLowerCase().replace(/[ךםןףץ]/g, (c) => ({ 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c]))
    .replace(/[^0-9a-zא-ת _]/g, '').replace(/[\s_]+/g, '_').replace(/^_|_$/g, '');
}
export function nicknameProblem(raw) {
  const n = String(raw || '').trim(), norm = normalizeNickname(n);
  if (n.length < 2) return 'לפחות 2 תווים';
  if (n.length > 20) return 'עד 20 תווים';
  if (norm.length < 2) return 'צריך לפחות 2 אותיות או ספרות';
  if (/[^0-9A-Za-zא-ת _.\-'"]/.test(n)) return 'רק אותיות, ספרות, רווח, נקודה, מקף';
  const flat = norm.replace(/_/g, '');
  if (BLOCK.some((b) => flat.includes(normalizeNickname(b).replace(/_/g, '')))) return 'השם הזה לא אפשרי';
  return null;
}

/* ───────── ניחוש: מצב הממשק → מסמך שהחוקים יקבלו ───────── */
// מנקה ומאמת לפי אותם תנאים של ה-rules, כך שהלקוח לא שולח מסמך שיידחה (חוץ מנעילה).
const isScore = (v) => Number.isInteger(v) && v >= 0 && v <= 15;
const isName = (v) => typeof v === 'string' && v.trim().length >= 1 && v.trim().length <= 60;
export function toPredDoc(a = {}) {
  const d = {};
  if (['W', 'D', 'L'].includes(a.dir)) d.dir = a.dir;
  if (isScore(a.m) && isScore(a.o)) {
    d.m = a.m; d.o = a.o;
    const dirOf = a.m > a.o ? 'W' : a.m < a.o ? 'L' : 'D';
    if (d.dir && d.dir !== dirOf) d.dir = dirOf; // תוצאה גוברת על כיוון סותר (כמו בממשק)
    if (Array.isArray(a.scorers)) { const s = a.scorers.filter(isName).map((x) => x.trim()).slice(0, a.m); if (s.length) d.scorers = s; }
  }
  if (a.ht && isScore(a.ht.m) && isScore(a.ht.o)) d.ht = { m: a.ht.m, o: a.ht.o };
  if (a.cs === 'Y' || a.cs === 'N') d.cs = a.cs;
  if (d.o != null) d.cs = d.o === 0 ? 'Y' : 'N'; // שער נקי נגזר מהתוצאה
  if (a.subsc === 'Y' || a.subsc === 'N') d.subsc = a.subsc;
  for (const k of ['ast', 'sub1', 'bonusQ']) if (isName(a[k])) d[k] = a[k].trim();
  // מכבי לא כובשת = אין מבשל ואין מחליף שכובש. 0:0 = גם המחצית 0:0
  if (d.m === 0) { d.ast = 'NONE'; d.subsc = 'N'; if (d.o === 0) d.ht = { m: 0, o: 0 }; }
  if (CARD_ANS.yc.includes(a.yc)) d.yc = a.yc; // §951 צהובים: בכל תוצאה
  if (d.m === 0 && isName(a.ycp)) d.ycp = a.ycp.trim(); // §954 רק כשמכבי לא כובשת
  return d;
}
// כמה מהשאלות הקבועות נענו (כיוון נגזר מתוצאה; כובשים נחשבים כשמולאו לפי מספר השערים או כש-0 שערים)
export function answeredCount(d, match = null) {
  let n = 0;
  if (match?.cards) return fiveOf(d).filter((k) => (k === 'dir' ? d.dir || d.m != null : k === 'exact' ? d.m != null : k === 'scorers' ? d.m > 0 && (d.scorers || []).length === d.m : d[k])).length;
  if (d.dir || d.m != null) n++;
  if (d.m != null) n++;
  if (d.m != null && (d.m === 0 || (d.scorers || []).length === d.m)) n++;
  if (d.ht) n++;
  if (d.cs) n++;
  if (d.ast) n++;
  if (d.sub1) n++;
  if (d.subsc) n++;
  return n;
}

/* ───────── טקסטים לאוהד ───────── */
// הניקוד נשמר ×10 (83 = 8.3 נקודות) - §871
const P10 = (n) => String(Math.round(n) / 10);
const Q_TITLE = { dir: 'מי ינצח', exact: 'תוצאה מדויקת', scorers: 'כובשים', ht: 'תוצאת מחצית', cs: 'שער נקי', ast: 'מבשל', sub1: 'ראשון מהספסל', subsc: 'מחליף יכבוש', bonusQ: 'שאלת בונוס', yc: 'כרטיסים צהובים', ycp: 'מי יקבל צהוב' };
export function explainScore(score, { fmtDate } = {}) {
  const lines = score.rows.filter((r) => !r.voided).map((r) => {
    let why = !r.answered ? 'לא ענית' : r.full ? 'צדקת' : r.got ? 'צדקת בחלק' : 'לא הפעם';
    if (r.bonus) why += `. רק ${r.sharePct}% צדקו כמוך, אז קיבלת עוד ${r.bonus === 10 ? 'נקודת בונוס אחת' : P10(r.bonus) + ' נקודות בונוס'}.`;
    return { q: r.q, title: Q_TITLE[r.q] || r.q, got: r.got, bonus: r.bonus, max: r.max, text: why };
  });
  const voided = score.rows.filter((r) => r.voided).map((r) => Q_TITLE[r.q] || r.q);
  const notes = [];
  if (voided.length) notes.push(`${voided.join(', ')} ${voided.length > 1 ? 'בוטלו' : 'בוטלה'} לכולם ולא נספרים.`);
  if (score.updated) notes.push(`הניקוד עודכן${fmtDate ? ' ב-' + fmtDate(score.updated.at) : ''} בעקבות תיקון רשמי (היה ${P10(score.updated.from)}).`);
  return { lines, notes, base: score.base, bonus: score.bonus, total: score.total };
}
export const LOCKED_OFFLINE_MSG = 'השינוי האחרון לא נשמר, כי הניחושים כבר ננעלו';

/* ───────── הלקוח ───────── */
export function createPredClient(F, db, uid, { now = () => Date.now(), onState = () => {} } = {}) {
  const ms = (t) => (t == null ? null : typeof t === 'string' ? Date.parse(t) : t.toMillis ? t.toMillis() : +t);
  const isDenied = (e) => /permission|PERMISSION_DENIED/i.test(String(e && (e.code || e.message)));

  // ── השם בטבלאות ── לא ייחודי (החלטה 22): בדיקה מקומית בלבד, ושמירה בכתיבה אחת.
  async function checkNickname(raw) {
    const p = nicknameProblem(raw);
    return p ? { ok: false, reason: p } : { ok: true };
  }
  // תאריך הלידה נשמר ברשומת החבר (אותו שדה של ההרשמה). נקרא רק כשהוא חסר, ורק אחרי שהגיל נבדק.
  async function saveBirthDate(birthDate) { await F.updateDoc(F.doc(db, 'members', uid), { birthDate }); }
  async function saveProfile({ nickname, pushOptIn, parentOk }) {
    const p = nicknameProblem(nickname); if (p) throw new Error(p);
    const pref = F.doc(db, 'gameProfiles', uid);
    const cur = await F.getDoc(pref);
    const data = { nickname: nickname.trim(), pushOptIn: !!pushOptIn, updatedAt: F.serverTimestamp() };
    if (cur.exists()) await F.updateDoc(pref, data); else await F.setDoc(pref, { ...data, ...(parentOk ? { parentOk: true } : {}), joinedAt: F.serverTimestamp() });
    return { nickname: data.nickname };
  }
  async function getProfile() { const s = await F.getDoc(F.doc(db, 'gameProfiles', uid)); return s.exists() ? s.data() : null; }

  // ── המשחק הנוכחי ──
  // מה האוהד רואה: הפתוח; אם אין - האחרון שנגמר (ממתין/פורסם). שאילתה לפי עונה בלבד (אינדקס אוטומטי), מיון אצלנו.
  async function currentMatch(seasonId) {
    const q = F.query(F.collection(db, 'predMatches'), F.where('seasonId', '==', seasonId));
    const all = (await F.getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() })).filter((m) => !['draft', 'cancelled'].includes(m.status));
    const t = now();
    const open = all.filter((m) => m.status === 'open' && ms(m.lockAt) > t).sort((a, b) => ms(a.lockAt) - ms(b.lockAt));
    if (open.length) return { match: open[0], phase: 'open' };
    const past = all.filter((m) => ms(m.lockAt || m.kickoff) <= t).sort((a, b) => ms(b.kickoff) - ms(a.kickoff));
    if (!past.length) return { match: null, phase: 'none' };
    const m = past[0];
    return { match: m, phase: m.status === 'published' ? 'scored' : m.status === 'void' ? 'void' : 'locked' };
  }

  async function myPrediction(matchId) {
    const s = await F.getDoc(F.doc(db, 'predictions', `${matchId}_${uid}`));
    return s.exists() ? s.data() : null;
  }

  // ── שמירה מרוכזת: שינוי → מחכים 1.5 שנ' לשקט → כתיבה אחת. flush ביציאה מהמסך. ──
  // state: idle | dirty | saving | saved | locked | error. offline: הכתיבה ממתינה במטמון ונשלחת כשהקליטה חוזרת.
  function createSaver(match, { leagues = [] } = {}) {
    let pending = null, timer = null, inflight = Promise.resolve(), lastStatus = {};
    const st = (state, extra = {}) => onState({ state, matchId: match.id, ...extra });
    async function write(answers) {
      if (now() >= ms(match.lockAt)) { st('locked', { message: 'הניחושים ננעלו' }); return 'locked'; }
      const d = toPredDoc(answers);
      st('saving');
      try {
        await F.setDoc(F.doc(db, 'predictions', `${match.id}_${uid}`), { uid, matchId: match.id, ...d, updatedAt: F.serverTimestamp() });
      } catch (e) {
        // המסמך כבר נוקה לפי החוקים, כך שדחייה לאוהד מאושר = הנעילה בשרת. שעון המכשיר לא קובע:
        // אם הוא עוד "לפני" - המכשיר מפגר או שהכתיבה חיכתה בלי קליטה עד אחרי הנעילה.
        if (isDenied(e)) { st('locked', { message: now() < ms(match.lockAt) ? LOCKED_OFFLINE_MSG : 'הניחושים ננעלו' }); return 'locked'; }
        st('error', { message: 'השמירה נכשלה - ננסה שוב בשינוי הבא' }); return 'error';
      }
      // "מי מילא" בליגות: כותבים רק כשהמצב משתנה (עד 2 כתיבות לליגה למשחק)
      const state = answeredCount(d, match) >= questionCount(match) ? 'complete' : 'started';
      for (const lg of leagues) {
        if (lastStatus[lg] === state) continue;
        try {
          await F.setDoc(F.doc(db, 'leagues', lg, 'status', `${match.id}_${uid}`), { uid, matchId: match.id, state, updatedAt: F.serverTimestamp() });
          lastStatus[lg] = state;
        } catch (e) { /* לא חוסם את הניחוש עצמו; ננסה בשמירה הבאה */ }
      }
      st('saved', { answered: answeredCount(d, match) });
      return 'saved';
    }
    return {
      change(answers) { pending = answers; st('dirty'); clearTimeout(timer); timer = setTimeout(() => this.flush(), SAVE_DEBOUNCE_MS); },
      flush() {
        clearTimeout(timer); timer = null;
        if (!pending) return inflight;
        const a = pending; pending = null;
        inflight = inflight.then(() => write(a));
        return inflight;
      },
      get dirty() { return !!pending; },
    };
  }

  // ── אחרי המשחק ──
  async function matchResults(matchId) {
    const get = async (path) => { try { const s = await F.getDoc(F.doc(db, ...path)); return s.exists() ? s.data() : null; } catch (e) { if (isDenied(e)) return null; throw e; } };
    const [score, result, crowd] = await Promise.all([
      get(['predScores', `${matchId}_${uid}`]), get(['predResults', matchId]), get(['predCrowd', matchId]),
    ]);
    return { score, result, crowd, explain: score ? explainScore(score) : null };
  }
  // 2 קריאות: המיקום שלי + 100 המובילים
  async function season(seasonId) {
    const [me, st] = await Promise.all([
      F.getDoc(F.doc(db, 'predMe', `${seasonId}_${uid}`)), F.getDoc(F.doc(db, 'predStandings', seasonId)),
    ]);
    return { me: me.exists() ? me.data() : null, standings: st.exists() ? st.data() : null };
  }
  async function leagueSnap(leagueId, matchId) {
    const s = await F.getDoc(F.doc(db, 'leagues', leagueId, 'snaps', matchId));
    return s.exists() ? s.data() : null;
  }

  // ── למסכים ──
  const read = async (...path) => { const s = await F.getDoc(F.doc(db, ...path)); return s.exists() ? { id: s.id, ...s.data() } : null; };
  const settings = () => read('settings', 'predictions');
  const isTester = async () => !!(await read('predTesters', uid));
  const match = (id) => read('predMatches', id);
  // §923: הטבלה הכללית לפי מחזור - רשימת המשחקים שפורסמו, והטבלה + הציון שלי במשחק אחד
  async function rounds(seasonId) {
    const s = await F.getDocs(F.query(F.collection(db, 'predMatches'), F.where('seasonId', '==', seasonId), F.where('status', '==', 'published')));
    return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.kickoff) - ms(a.kickoff));
  }
  const matchTable = async (seasonId, id) => { const [t, me, crowd] = await Promise.all([read('predStandings', `${seasonId}_m_${id}`), read('predScores', `${id}_${uid}`), read('predCrowd', id).catch(() => null)]); return { t, me, crowd }; };
  const period = (seasonId, id) => read('predStandings', `${seasonId}_p_${id}`);
  // רק המשחקים שסביב היום (אינדקס אוטומטי על kickoff), לא כל העונה: הקריאה הזאת חוזרת בכל פתיחה של מסך הבית
  async function nearMatches(seasonId, backDays = 21) {
    const q = F.query(F.collection(db, 'predMatches'), F.where('kickoff', '>=', new Date(now() - backDays * 864e5)));
    const all = (await F.getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() })).filter((m) => m.seasonId === seasonId && m.status !== 'cancelled').sort((a, b) => ms(a.kickoff) - ms(b.kickoff));
    const t = now(), live = all.filter((m) => m.status !== 'draft');
    return {
      open: live.find((m) => m.status === 'open' && ms(m.lockAt) > t) || null,
      // גם לפי מצב המשחק בשרת: אצל מי ששעון הטלפון שלו מפגר המשחק כבר ננעל
      // §1047: לפי הנעילה ולא לפי השריקה - אחרת בדקות שבין הנעילה לבין העדכון בשרת חוזר המשחק הקודם
      last: live.filter((m) => ms(m.lockAt || m.kickoff) <= t || m.status !== 'open').slice(-1)[0] || null,
      next: all.find((m) => m.status === 'draft' && m.ready === true && ms(m.kickoff) > t) || null,
    };
  }
  // ליגה שהוסרתי ממנה בינתיים = אין הרשאה לקרוא = לא מוצגת
  async function myLeagues(ids = []) {
    const out = await Promise.all(ids.map(async (id) => {
      try { const [lg, snap] = await Promise.all([read('leagues', id), read('leagues', id, 'snaps', 'season')]); return lg && { ...lg, snap }; } catch (e) { if (isDenied(e)) return null; throw e; }
    }));
    return out.filter(Boolean);
  }
  async function leagueStatus(leagueId, matchId) {
    const s = await F.getDocs(F.query(F.collection(db, 'leagues', leagueId, 'status'), F.where('matchId', '==', matchId)));
    return Object.fromEntries(s.docs.map((d) => [d.data().uid, d.data().state]));
  }
  return { checkNickname, saveBirthDate, saveProfile, getProfile, currentMatch, myPrediction, createSaver, matchResults, season, leagueSnap,
    settings, isTester, match, period, rounds, matchTable, nearMatches, myLeagues, leagueStatus, ms };
}
