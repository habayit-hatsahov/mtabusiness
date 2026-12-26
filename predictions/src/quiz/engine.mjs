// Yellow League - חידון המכביסטים: המנוע הטהור. בלי רשת ובלי שעון (now מועבר מבחוץ).
// מקור הכללים: אפיון 16.12 + 8 ההחלטות (_private/predictions/YELLOW_LEAGUE_GAP.md סעיף ג) + סבב שלב 1 (סעיף ח).
//   5 שאלות זהות לכולם, סדר יציב לכל אוהד · 2 נקודות לנכונה · ניסיון אחד · שעון לשאלה, בשעון השרת
//   §879 (רמי 16.12): אין יותר תקרה של 120 שניות לכל החידון. יציאה מהאפליקציה לא עוצרת את השאלה הפתוחה, אבל השאלה הבאה מחכה ללחיצה
//   נעילה ב-00:00 (ישראל) ביום המשחק · שאלה פסולה = 2 לכל מי שלחץ "התחל" (החלטה 7) · הקלדה לפי חלופות (החלטה 8)

// §976 (רמי 22.12): בחיפה 30% לא הספיקו ברמזים ו-16% בהקלדה - הקלדה ורמזים 25, תוצאה 16.
// הזמנים נחתמים בחידון כשהוא נפתח (quizzes.times), כך שחידון פתוח לא משנה זמנים באמצע. חידון בלי חתימה = LEGACY_TIMES
// §1040 (רמי 26.12): "לוקח זמן לקרוא וגם לענות" - בחירה 18, תוצאה 20, תמונה 22, הקלדה רמזים וסידור 30
export const TIMES = Object.freeze({ mc: 22, year: 22, score: 25, typed: 35, hints: 35, image: 26, order: 35 }); // שניות
export const LEGACY_TIMES = Object.freeze({ mc: 13, year: 13, score: 13, typed: 18, hints: 18, image: 18, order: 25 }); // §884 17.12 - עד §976
/** הזמנים של חידון מסוים: מה שנחתם בפתיחה, ובלי חתימה - הישנים */
export const timesOf = (qz) => (qz?.times && typeof qz.times === 'object' ? { ...LEGACY_TIMES, ...qz.times } : LEGACY_TIMES);
// AWAY_MS: חזרה יותר מ-3 שניות אחרי שהזמן של השאלה עבר = האוהד לא היה מול המסך. השאלה הבאה מחכה ללחיצה (wait) ולא נחשפת לבד
export const GRACE_MS = 1000, AWAY_MS = 3000, PTS = 2, COUNT = 5, MAX_PTS = PTS * COUNT;
export const QSTATUS = Object.freeze({
  DRAFT: 'draft',         // נבנה, לא אושר
  APPROVED: 'approved',   // רמי אישר; ייפתח לבד ב-opensAt
  OPEN: 'open',           // אפשר לשחק עד lockAt. מכאן השאלות קפואות
  LOCKED: 'locked',       // ננעל, מחכה לפרסום (משותף או לבד ב-10:00 למחרת)
  PUBLISHED: 'published', // התוצאות והתשובות גלויות
  SKIPPED: 'skipped',     // לא אושר עד 24 שעות לפני הנעילה (החלטה 5) - אף אחד לא מקבל 0
  CANCELLED: 'cancelled', // המשחק בוטל לפני שהחידון נפתח
});
const TZ = 'Asia/Jerusalem', H = 3600000;

/* ───── שעון ישראל ───── */
function tzOffsetMin(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ms / 6e4) * 6e4) / 6e4;
}
export const ilDate = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(ms)); // YYYY-MM-DD
/** הרגע שבו בישראל השעה hour ביום day (YYYY-MM-DD). כולל מעבר שעון */
export function ilAt(day, hour = 0) {
  const [y, m, d] = day.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, hour);
  return guess - tzOffsetMin(guess - tzOffsetMin(guess) * 6e4) * 6e4;
}
const nextDay = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10); };
/** 00:00 בישראל ביום המשחק */
export const quizLockAt = (kickoff) => new Date(ilAt(ilDate(Date.parse(kickoff)), 0)).toISOString();
/** §879: נעילה ידנית לחידון אחד. 'YYYY-MM-DDTHH:MM' בלי אזור = שעון ישראל; ISO עם Z/היסט = כמו שהוא. לא תקין = null */
export function parseLockAt(v) {
  if (typeof v !== 'string') return null;
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})$/.exec(v.trim());
  if (m) { const h = +m[2], mi = +m[3]; if (h > 23 || mi > 59) return null; const t = ilAt(m[1], h) + mi * 6e4; return ilDate(t) === m[1] ? new Date(t).toISOString() : null; }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(v.trim())) return null;
  const t = Date.parse(v); return isNaN(t) ? null : new Date(t).toISOString();
}
/** החלטה 3: אין פרסום משותף עד 10:00 למחרת יום המשחק (המקורי) - הידע מתפרסם לבד */
export const fallbackAt = (lockAt) => new Date(ilAt(nextDay(ilDate(Date.parse(lockAt))), 10)).toISOString();
/** היום של המחזור בישראל (יום הנעילה) - לפיו חידון נספר בתחרות */
export const dayOf = (lockAt) => ilDate(Date.parse(lockAt));
/** החודש של המחזור (YYYY-MM) לפי יום הנעילה בישראל - לטבלה החודשית הקבועה (רמי 16.12: "תשאיר גם טבלה חודשית שיהיה תמיד"). בלי פרס אוטומטי */
export const monthOf = (lockAt) => dayOf(lockAt).slice(0, 7);
/** גיל (§858, כמו בחוקים של הניחוש הצהוב): birthDate = 'YYYY-MM-DD', שעון ישראל בקירוב UTC+3 */
export const bornBy = (v, years, now) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
  && +v.replace(/-/g, '') + years * 10000 <= +new Date(Date.parse(now) + 3 * 3600000).toISOString().slice(0, 10).replace(/-/g, '');
/** מגיל 13. 13-17 רק עם אישור הורה - מההרשמה (members.parentOk) או בהצטרפות (quizProfiles.parentOk) */
export function ageProblem(member, profileParentOk, now) {
  if (!bornBy(member?.birthDate, 13, now)) return member?.birthDate ? 'under13' : 'no_birthdate';
  if (!bornBy(member.birthDate, 18, now) && member.parentOk !== true && profileParentOk !== true) return 'parent';
  return null;
}
/** תחרות שהמנהל מגדיר מראש (רמי 16.12): בלי טבלה חודשית אוטומטית. from/to = ימים בישראל, כולל */
export function validateContest(c) {
  const day = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v + 'T00:00:00Z'));
  if (!c || typeof c !== 'object') bad('bad_contest', 'תחרות לא תקינה');
  if (typeof c.id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(c.id)) bad('bad_contest', 'מזהה תחרות לא תקין');
  if (typeof c.name !== 'string' || !c.name.trim() || c.name.length > 80) bad('bad_contest', 'חסר שם לתחרות');
  if (!day(c.from) || !day(c.to) || c.from > c.to) bad('bad_contest', 'תאריכי התחרות לא תקינים');
  if (c.prize != null && (typeof c.prize !== 'string' || c.prize.length > 300)) bad('bad_contest', 'תיאור הפרס ארוך מדי');
  return { id: c.id, name: c.name.trim(), from: c.from, to: c.to, prize: c.prize ? c.prize.trim() || null : null };
}
export const inContest = (c, lockAt) => { const d = dayOf(lockAt); return d >= c.from && d <= c.to; };
/** החלטה 5: חידון שלא אושר עד 24 שעות לפני הנעילה - מדלגים */
export const approveBy = (lockAt) => Date.parse(lockAt) - 24 * H;

/* ───── אקראיות יציבה לכל אוהד ───── */
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export function shuffle(a, seed) { const r = [...a]; let s = seed >>> 0; for (let i = r.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }
export const orderFor = (uid, matchId, qs) => shuffle(qs.map((q) => q.id), hash(uid + '|' + matchId));
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
/** טביעת אצבע של השאלות. נקבעת בפתיחה; פרסום עם טביעה אחרת נעצר (השאלות קפואות אחרי פתיחה) */
export const questionsHash = (qs) => hash(canon(qs)).toString(16).padStart(8, '0') + ':' + hash('x' + canon(qs)).toString(16).padStart(8, '0');

/* ───── בדיקת תשובה (דטרמיניסטית, בלי AI) - החלטה 8 ───── */
export const norm = (s) => String(s ?? '').normalize('NFKD').replace(/[֑-ׇ]/g, '').replace(/[״"'׳`.,\-–־()]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
export function dist1(a, b) { // האם מרחק העריכה לכל היותר 1
  if (a === b) return true; if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return e + (a.length - i) + (b.length - j) <= 1;
}
const LONG = 5; // שגיאת הקלדה אחת רק בשם של 5 תווים ומעלה (בלי רווחים)
/** רשימת חלופות מפורשת + נרמול; שגיאת הקלדה אחת רק בשם ארוך, ורק אם אף שם שגוי ידוע (near) לא קרוב באותה מידה */
export function typedOk(q, raw) {
  const v = norm(raw); if (!v) return false;
  const ok = q.accept.map(norm);
  if (ok.includes(v)) return true;
  if ((q.near || []).map(norm).includes(v)) return false;
  if (v.replace(/ /g, '').length < LONG) return false;
  return ok.some((a) => a.replace(/ /g, '').length >= LONG && dist1(v, a)) && !(q.near || []).map(norm).some((n) => dist1(v, n));
}
export function isCorrect(q, v) {
  if (v == null || v === '') return false;
  switch (q.type) {
    case 'mc': case 'image': return v === q.answer;
    case 'year': return v === q.answer;
    case 'score': return Array.isArray(v) && v[0] === q.answer[0] && v[1] === q.answer[1];
    case 'typed': case 'hints': return typedOk(q, v);
    case 'order': return Array.isArray(v) && v.join('|') === q.items.map((x) => x.id).join('|');
    default: return false;
  }
}

/* ───── אימות קלט ───── */
export class QuizError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (code, msg) => { throw new QuizError(code, msg); };
const isInt = (v) => Number.isInteger(v);
/** ערך שהאוהד שלח לשאלה: מנורמל או שגיאה. ערך שגוי לא נשמר בכלל */
export function cleanValue(q, v) {
  switch (q.type) {
    case 'mc': case 'image': return isInt(v) && v >= 0 && v < q.options.length ? v : bad('bad_value', 'בחירה לא תקינה');
    case 'year': return isInt(v) && v >= q.range[0] && v <= q.range[1] ? v : bad('bad_value', 'שנה לא תקינה');
    case 'score': return Array.isArray(v) && v.length === 2 && v.every((x) => isInt(x) && x >= 0 && x <= 15) ? [v[0], v[1]] : bad('bad_value', 'תוצאה לא תקינה');
    case 'typed': case 'hints': return typeof v === 'string' && v.length <= 60 ? v : bad('bad_value', 'תשובה ארוכה מדי');
    case 'order': {
      const ids = q.items.map((x) => x.id);
      return Array.isArray(v) && v.length === ids.length && new Set(v).size === ids.length && v.every((x) => ids.includes(x)) ? [...v] : bad('bad_value', 'סדר לא תקין');
    }
    default: return bad('bad_value', 'סוג שאלה לא מוכר');
  }
}
const str = (v, max) => typeof v === 'string' && v.trim().length >= 1 && v.length <= max;
/** החידון שהמנהל מייבא. זורק עם הסבר בעברית. כולל מקרי הבדיקה של כל שאלת הקלדה (החלטה 8) */
// §874: תמונה = 'qimg:<id>' (quizImages, נחתם בזמן המשחק - images.mjs) או https (תאימות)
const imgSrcOk = (v) => typeof v === 'string' && (/^qimg:[0-9a-f]{16}$/.test(v) || /^https:\/\/[^\s"'<>]{8,500}$/.test(v));
export function validateQuestions(qs) {
  if (!Array.isArray(qs) || qs.length !== COUNT) bad('bad_quiz', `חידון = בדיוק ${COUNT} שאלות`);
  const ids = new Set();
  qs.forEach((q, i) => checkQuestion(q, `שאלה ${i + 1}: `, ids));
  return qs.map((q) => JSON.parse(JSON.stringify(q)));
}
/** §948 שאלה אחת (גם לשאלות הנוספות שמחוץ לחידון) */
export function checkQuestion(q, at = '', ids = new Set()) {
    if (!q || typeof q !== 'object') bad('bad_quiz', at + 'חסרה');
    if (typeof q.id !== 'string' || !/^[A-Za-z0-9_-]{1,20}$/.test(q.id) || ids.has(q.id)) bad('bad_quiz', at + 'מזהה חסר או כפול');
    ids.add(q.id);
    if (!Object.hasOwn(TIMES, q.type)) bad('bad_quiz', at + 'סוג לא מוכר');
    if (!str(q.text, 300)) bad('bad_quiz', at + 'חסר נוסח');
    if (q.explain != null && !str(q.explain, 600)) bad('bad_quiz', at + 'הסבר ארוך מדי');
    if (q.revealImage != null && q.type !== 'image') bad('bad_quiz', at + 'תמונת חשיפה רק בשאלת תמונה');
    for (const k of ['source', 'source2']) if (q[k] != null && q[k] !== '' && !isUrl(q[k])) bad('bad_quiz', at + 'הקישור למקור לא תקין');
    switch (q.type) {
      case 'image':
        if (!imgSrcOk(q.image)) bad('bad_quiz', at + 'חסרה תמונה (qimg:<id> או https)');
        // §874: תמונת החשיפה (התשובה בתמונה) - רק בתוצאות, אחרי הפרסום (quizReveal). אף פעם לא ב-publicQuestion
        if (q.revealImage != null && !imgSrcOk(q.revealImage)) bad('bad_quiz', at + 'תמונת החשיפה לא תקינה (qimg:<id> או https)');
      // falls through
      case 'mc':
        if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6 || !q.options.every((o) => str(o, 80))) bad('bad_quiz', at + 'צריך 2 עד 6 תשובות');
        if (new Set(q.options.map(norm)).size !== q.options.length) bad('bad_quiz', at + 'תשובות כפולות');
        if (!isInt(q.answer) || q.answer < 0 || q.answer >= q.options.length) bad('bad_quiz', at + 'התשובה הנכונה לא ברשימה');
        break;
      case 'year':
        if (!Array.isArray(q.range) || !isInt(q.range[0]) || !isInt(q.range[1]) || q.range[0] >= q.range[1]) bad('bad_quiz', at + 'טווח שנים לא תקין');
        if (!isInt(q.answer) || q.answer < q.range[0] || q.answer > q.range[1]) bad('bad_quiz', at + 'השנה מחוץ לטווח');
        break;
      case 'score':
        if (!Array.isArray(q.answer) || q.answer.length !== 2 || !q.answer.every((x) => isInt(x) && x >= 0 && x <= 15)) bad('bad_quiz', at + 'תוצאה לא תקינה');
        break;
      case 'hints':
        if (!Array.isArray(q.clues) || q.clues.length < 2 || q.clues.length > 4 || !q.clues.every((c) => str(c, 120))) bad('bad_quiz', at + 'צריך 2 עד 4 רמזים');
      // falls through
      case 'typed': {
        if (!Array.isArray(q.accept) || !q.accept.length || !q.accept.every((a) => str(a, 60))) bad('bad_quiz', at + 'חסרה רשימת תשובות מותרות');
        if (q.near != null && (!Array.isArray(q.near) || !q.near.every((a) => str(a, 60)))) bad('bad_quiz', at + 'רשימת "קרובות ושגויות" לא תקינה');
        const t = q.tests || {};
        if (!Array.isArray(t.pos) || !Array.isArray(t.neg) || !t.neg.length) bad('bad_quiz', at + 'חסרים מקרי בדיקה (נכונות ושגויות)');
        for (const p of [...q.accept, ...t.pos]) if (!typedOk(q, p)) bad('bad_quiz', at + `"${p}" אמורה להתקבל ונדחית`);
        for (const n of [...(q.near || []), ...t.neg]) if (typedOk(q, n)) bad('bad_quiz', at + `"${n}" אמורה להידחות ומתקבלת`);
        break;
      }
      case 'order':
        if (!Array.isArray(q.items) || q.items.length < 3 || q.items.length > 5) bad('bad_quiz', at + 'צריך 3 עד 5 פריטים לסידור');
        if (!q.items.every((x) => x && typeof x.id === 'string' && /^[A-Za-z0-9_-]{1,12}$/.test(x.id) && str(x.t, 80)) || new Set(q.items.map((x) => x.id)).size !== q.items.length) bad('bad_quiz', at + 'פריט לא תקין');
        break;
    }
}

/* ───── §976 מקורות: בלי מקור לא מאשרים. "ראשון", "יחיד", "שיא" = שני מקורות שונים ───── */
// הלקח מחיפה 21.12: "הניצחון הראשון בסמי עופר" נכנס בלי מקור עם תשובה שגויה. טענות כאלה הכי קל לפספס
const isUrl = (v) => typeof v === 'string' && /^https?:\/\/\S{4,500}$/.test(v.trim());
export const STRONG_RX = /ראשון|ראשונה|לראשונה|יחיד|שיא|מעולם|אף פעם|בכל הזמנים|הכי /;
export const needsTwoSources = (q) => STRONG_RX.test(String(q?.text || ''));
export function sourceProblems(q) {
  if (!isUrl(q?.source)) return ['חסר קישור למקור'];
  if (needsTwoSources(q) && !(isUrl(q.source2) && q.source2.trim() !== q.source.trim())) return ['שאלה על "ראשון", "יחיד" או "שיא" צריכה מקור שני, שונה מהראשון'];
  return [];
}

/* ───── מה האוהד רואה (בלי תשובות) ───── */
/** השאלה הנוכחית בלבד. התמונה נשלחת רק כאן, עם החשיפה (החלטה 6) */
export function publicQuestion(q, uid, times = LEGACY_TIMES) {
  const v = { id: q.id, type: q.type, text: q.text, time: times[q.type] };
  if (q.type === 'mc' || q.type === 'image') v.options = shuffle(q.options.map((t, i) => ({ id: i, t })), hash(uid + q.id));
  if (q.type === 'image') v.image = q.image;
  if (q.type === 'hints') v.clues = [...q.clues];
  if (q.type === 'year') v.range = [...q.range];
  if (q.type === 'order') {
    let items = shuffle(q.items.map(({ id, t }) => ({ id, t })), hash(uid + q.id + 'o'));
    if (items.map((x) => x.id).join('|') === q.items.map((x) => x.id).join('|')) items = [...items.slice(1), items[0]]; // לא מגישים את הסדר הנכון
    v.items = items;
  }
  return v;
}

/* ───── ניקוד ניסיון אחד ───── */
/** a.q[qid] = { shownAt, deadline, last, lastAt, lockedAt, final } . הבחירה האחרונה שנקלטה בתוך הזמן היא התשובה */
export function scoreAttempt(qs, a, voided = [], TIMES = LEGACY_TIMES) {
  const vo = new Set(voided);
  const rows = qs.map((q) => {
    const s = a.q?.[q.id] || {}, isVoid = vo.has(q.id);
    const given = s.shownAt && s.lastAt && Date.parse(s.lastAt) <= Date.parse(s.deadline) ? s.last ?? null : null;
    const ok = !isVoid && isCorrect(q, given);
    const at = s.lockedAt || s.lastAt;
    const ms = ok ? Math.max(0, Math.min(Date.parse(at) - Date.parse(s.shownAt), TIMES[q.type] * 1000)) : null;
    return { id: q.id, given, ok, voided: isVoid, seen: !!s.shownAt, ms, pts: isVoid || ok ? PTS : 0 };
  });
  const okRows = rows.filter((r) => r.ok);
  const avg = okRows.length ? Math.round(okRows.reduce((s, r) => s + r.ms, 0) / okRows.length) : null;
  for (const r of rows) if (r.voided) r.ms = avg ?? TIMES[qs.find((q) => q.id === r.id).type] * 1000; // החלטה 7
  const points = rows.reduce((s, r) => s + r.pts, 0);
  return { points, correct: okRows.length, perfect: points === MAX_PTS, time: rows.filter((r) => r.ok || r.voided).reduce((s, r) => s + r.ms, 0), rows };
}

/* ───── דירוג ───── */
/** סך הנקודות ← יותר חידונים מושלמים ← פחות זמן על התשובות שנספרו ← מקום משותף */
export function rankRows(rows) {
  const s = [...rows].sort((a, b) => b.total - a.total || b.perfects - a.perfects || a.time - b.time || (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0));
  const same = (a, b) => a && b && a.total === b.total && a.perfects === b.perfects && a.time === b.time;
  let pos = 0;
  return s.map((r, i) => { if (!same(s[i - 1], r)) pos = i + 1; return { ...r, pos, shared: !!(same(s[i - 1], r) || same(s[i + 1], r)) }; });
}
/** סכימה מאפס מכל המחזורים שפורסמו - אף פעם לא "מוסיפים", ולכן חישוב מחדש לא מכפיל.
 *  totals: { matchId: { uid: [points, perfect(0/1), time, correct] } } */
export function sumTotals(totals, matchIds, keep = () => true) {
  const acc = {};
  for (const mid of matchIds) for (const [uid, [p, pf, t]] of Object.entries(totals[mid] || {})) {
    if (!keep(uid)) continue;
    const o = (acc[uid] ||= { uid, total: 0, perfects: 0, time: 0, played: 0 });
    o.total += p; o.perfects += pf; o.time += t; o.played++;
  }
  return Object.values(acc);
}
export function crowdOf(qs, results, voided = []) {
  const vo = new Set(voided), c = Object.fromEntries(qs.map((q) => [q.id, { ok: 0, n: 0 }]));
  for (const r of Object.values(results)) for (const row of r.rows) if (!vo.has(row.id) && row.seen) { c[row.id].n++; if (row.ok) c[row.id].ok++; }
  return Object.fromEntries(Object.entries(c).map(([k, x]) => [k, x.n ? Math.round((x.ok * 100) / x.n) : null]));
}
