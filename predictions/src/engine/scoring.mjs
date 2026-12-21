// הניחוש הצהוב - מנוע ניקוד טהור (שלב 2).
// בלי רשת, בלי Firestore, בלי שעון. אותו קלט = אותו פלט, תמיד.
// ייכנס לוורקר כמו שהוא. כל ההחלטות מתועדות ב-DISCOVERY.md (יומן + סעיפים 6-7).

/* ───────── הגדרות ברירת מחדל (יעברו ל-settings/predictions) ───────── */
export const DEFAULT_CONFIG = Object.freeze({
  points: Object.freeze({ dir: 10, exact: 25, scorers: 25, ht: 10, cs: 7, ast: 8, sub1: 8, subsc: 7, bonusQ: 10 }),
  // מדרגות בונוס נדירות: [סף עליון באחוזים (לא כולל), תוספת באחוזים]. חצי ומעלה = 0.
  tiers: Object.freeze([[10, 50], [25, 25], [50, 10]]),
  minAnswers: 30,
});

// §925: התקנון (8.2) עודכן ב-19.12.2026. מי שניחש במשחק שנפתח לפני כן הובטח לו שרק חברי הליגה שלו יראו את הניחוש
export const GUESS_PUBLIC_FROM = Date.parse('2026-12-19T22:00:00Z');
// §927 (רמי): בליגת חברים רואים מה כל חבר ניחש גם לפני הנעילה. ממשחק שנפתח אחרי עדכון התקנון
export const GUESS_FRIENDS_FROM = GUESS_PUBLIC_FROM;
// §966 (רמי 21.12: "כן תחשוף"): משחקים שנפתחו לפני עדכון התקנון וההחלטה היא בכל זאת להציג בהם בטבלה הכללית מה כל אחד ניחש (רק התוצאה)
export const GUESS_REVEAL_IDS = Object.freeze(['m20261221_uusl']); // חיפלה, 21.12.2026
export const guessPublic = (m) => !!m && (Date.parse(m.openedAt) >= GUESS_PUBLIC_FROM || GUESS_REVEAL_IDS.includes(m.id));
export const QUESTION_ORDER = ['dir', 'exact', 'scorers', 'ht', 'cs', 'ast', 'sub1', 'subsc', 'bonusQ', 'yc', 'ycp']; // חדשים רק בסוף: predEntries שומר ביט לכל שאלה לפי הסדר
export const OG = 'OG';        // "שער עצמי של היריבה" - נבחר ונספר ככובש רגיל
export const NONE = 'NONE';    // "אף אחד לא יבשל"

/* שאלת בונוס מסוג דקה (match.bonusQ.kind = 'minute'): 1 עד 90, תוספת זמן = 45 או 90. בול = מלא, עד 5 דקות הפרש = חצי */
export const MINUTE_NEAR = 5;
export const isMinute = (v) => /^([1-9]|[1-8]\d|90)$/.test(v);
/* §944 שאלת בונוס מסוג מספר: minute = דקה במשחק, added = דקות תוספת זמן (1 עד 30). near = כמה אפשר לפספס ולקבל חצי */
export const BONUS_NUM = Object.freeze({ minute: { max: 90, near: MINUTE_NEAR }, added: { max: 30, near: 2 } });
export const isBonusNum = (kind, v) => Object.hasOwn(BONUS_NUM, kind) && /^[1-9]\d?$/.test(v) && +v <= BONUS_NUM[kind].max;
/* §954 (רמי 21.12): הניחוש כמו החידון - 5 שאלות, 10 נקודות. מי שניחש שמכבי לא תכבוש עונה "איזה שחקן של מכבי יקבל צהוב" במקום "מי יכבוש".
   שאלת בונוס (לא בכל משחק) = שאלה 6, עוד 2 נקודות. רק במשחק עם match.cards (נדלק בפתיחת המשחק), כדי שמשחק שכבר פתוח לא ישתנה */
export const POINTS5 = Object.freeze({ dir: 20, exact: 30, scorers: 25, ycp: 25, sub1: 15, yc: 10, bonusQ: 20 });
export const pointsOf = (match, base = DEFAULT_CONFIG.points) => (match?.cards ? POINTS5 : base);
export const noGoal = (p) => p?.m === 0;
export const fiveOf = (p) => ['dir', 'exact', noGoal(p) ? 'ycp' : 'scorers', 'sub1', 'yc'];
// §948 yc = 'm' מכבי / 'd' אותו מספר / 'o' היריבה (למי יותר צהובים). בתוצאה: yc = מספרים, booked = מי ממכבי קיבל צהוב
export const CARD_ANS = Object.freeze({ yc: ['m', 'd', 'o'] });
export const ycOf = (r) => (r?.yc ? (r.yc.m > r.yc.o ? 'm' : r.yc.m < r.yc.o ? 'o' : 'd') : null);

/* ───────── עזרים ───────── */
const isInt = (n) => Number.isInteger(n) && n >= 0;
const dirOf = (m, o) => (m > o ? 'W' : m === o ? 'D' : 'L');
const has = (v) => v !== undefined && v !== null;

/** חיתוך מרובה: כמה מהבחירות פגעו, כשכל כובש אמיתי "נצרך" פעם אחת. */
export function multisetHits(picked, actual) {
  const left = new Map();
  for (const a of actual) left.set(a, (left.get(a) || 0) + 1);
  let hits = 0;
  for (const p of picked) {
    const n = left.get(p) || 0;
    if (n > 0) { left.set(p, n - 1); hits++; }
  }
  return hits;
}

/** מדרגת הבונוס באחוזים לפי כמה צדקו מתוך כמה ענו. חשבון שלמים בלבד - בלי שגיאות עיגול בגבולות. */
export function rarityPct(correct, answered, config = DEFAULT_CONFIG) {
  if (!isInt(correct) || !isInt(answered) || answered < config.minAnswers || correct === 0) return 0;
  for (const [limit, pct] of config.tiers) {
    if (correct * 100 < limit * answered) return pct;
  }
  return 0;
}

/* ───────── אימות תוצאה ───────── */
/** זורק שגיאה על תוצאה לא עקבית - עדיף לעצור חישוב מאשר לפרסם ניקוד שגוי. */
export function validateResult(r, match = null) {
  const errs = [];
  if (!isInt(r.m) || !isInt(r.o)) errs.push('תוצאת סיום חסרה או לא תקינה');
  if (!r.ht || !isInt(r.ht.m) || !isInt(r.ht.o)) errs.push('תוצאת מחצית חסרה או לא תקינה');
  else if (isInt(r.m) && (r.ht.m > r.m || r.ht.o > r.o)) errs.push('במחצית יותר שערים מאשר בסיום');
  if (!Array.isArray(r.scorers)) errs.push('רשימת כובשים חסרה');
  else if (isInt(r.m) && r.scorers.length !== r.m) errs.push(`מספר הכובשים (${r.scorers.length}) שונה ממספר השערים של מכבי (${r.m})`);
  if (!Array.isArray(r.assists)) errs.push('רשימת מבשלים חסרה (ריקה = אף אחד לא בישל)');
  if (!Array.isArray(r.firstSubs)) errs.push('ראשון מהספסל חסר (ריק = לא היו חילופים)');
  if (!match?.cards && typeof r.subScored !== 'boolean') errs.push('"מחליף כבש" חסר');
  if (match?.cards) {
    const v = match.voided || [];
    if (!v.includes('yc') && (!r.yc || !isInt(r.yc.m) || !isInt(r.yc.o))) errs.push('כרטיסים צהובים חסרים');
    if (!v.includes('ycp') && (!Array.isArray(r.booked) || new Set(r.booked).size !== r.booked.length || (isInt(r.yc?.m) && r.booked.length !== r.yc.m))) errs.push('מי ממכבי קיבל צהוב: מספר השחקנים שונה ממספר הצהובים');
  }
  if (errs.length) throw new Error('תוצאה לא תקינה: ' + errs.join('; '));
}

/* ───────── שלב א: הערכת ניחוש מול תוצאה, בלי בונוס ─────────
   לכל שאלה: answered (האם ענה), got (ניקוד בסיס לפני עיגול), max, full (נכונה במלואה),
   bonusEligible (האם מותר לתת עליה בונוס נדירות), detail (לטקסט ההסבר). */
export function evaluate(pred, res, match = {}, config = DEFAULT_CONFIG) {
  const P = pointsOf(match, config.points);
  const voided = new Set(match.voided || []);
  const out = {};
  const dirR = dirOf(res.m, res.o);

  // תוצאה מדויקת: קיימת רק אם שני המספרים מולאו
  const hasExact = isInt(pred.m) && isInt(pred.o);
  // כיוון: מה שהאוהד בחר; אם לא בחר ויש תוצאה מדויקת - נגזר ממנה (הממשק עושה את אותו הדבר)
  const pDir = has(pred.dir) ? pred.dir : hasExact ? dirOf(pred.m, pred.o) : null;
  // תוצאה שסותרת את הכיוון לא שווה כלום (הממשק מונע; השרת לא סומך עליו)
  const exactConsistent = hasExact && (!has(pred.dir) || dirOf(pred.m, pred.o) === pred.dir);
  const exactOk = exactConsistent && pred.m === res.m && pred.o === res.o;

  // 1. כיוון
  {
    const answered = !!pDir;
    const full = answered && pDir === dirR;
    out.dir = { answered, max: P.dir, got: full ? P.dir : 0, full, bonusEligible: full && pDir !== 'L', detail: { mine: pDir, right: dirR } };
  }
  // 2. תוצאה מדויקת - אין בונוס על תוצאה מדויקת של הפסד
  out.exact = { answered: hasExact, max: P.exact, got: exactOk ? P.exact : 0, full: exactOk, bonusEligible: exactOk && dirR !== 'L', detail: { mine: hasExact ? `${pred.m}:${pred.o}` : null, right: `${res.m}:${res.o}`, consistent: exactConsistent } };

  // 3. כובשים: 25 × פגיעות ÷ max(שערים שנוחשו, שערים בפועל). בלי תוצאה מדויקת עקבית - אין שאלה.
  {
    const answered = exactConsistent;
    let got = 0, full = false, hits = 0, denom = 0;
    if (answered) {
      const G = pred.m, A = res.m;
      const picks = (pred.scorers || []).slice(0, G); // בחירות עודפות לא נספרות (הממשק מונע)
      hits = multisetHits(picks, res.scorers);
      denom = Math.max(G, A);
      got = G === 0 && A === 0 ? P.scorers : G === 0 || A === 0 ? 0 : (P.scorers * hits) / denom;
      full = got === P.scorers;
    }
    // אין בונוס כשנוחשו 0 שערים (החלטה 1)
    out.scorers = { answered, max: P.scorers, got, full, bonusEligible: full && pred.m > 0, detail: { hits, denom } };
  }
  // 4. מחצית - בלי בונוס על מחצית שמכבי מפסידה בה (באותו היגיון של "אין בונוס על הפסד")
  {
    const answered = !!pred.ht && isInt(pred.ht.m) && isInt(pred.ht.o);
    const full = answered && pred.ht.m === res.ht.m && pred.ht.o === res.ht.o;
    out.ht = { answered, max: P.ht, got: full ? P.ht : 0, full, bonusEligible: full && dirOf(res.ht.m, res.ht.o) !== 'L', detail: { mine: answered ? `${pred.ht.m}:${pred.ht.o}` : null, right: `${res.ht.m}:${res.ht.o}` } };
  }
  // 5. שער נקי - נגזר מהתוצאה המדויקת כשיש כזו; בונוס רק למי שלא פגע בתוצאה המדויקת
  {
    const mine = exactConsistent ? (pred.o === 0 ? 'Y' : 'N') : pred.cs === 'Y' || pred.cs === 'N' ? pred.cs : null;
    const right = res.o === 0 ? 'Y' : 'N';
    const answered = !!mine;
    const full = answered && mine === right;
    out.cs = { answered, max: P.cs, got: full ? P.cs : 0, full, bonusEligible: full && !exactOk, detail: { mine, right, derived: exactConsistent } };
  }
  // 6. מבשל - נכון אם בישל לפחות שער אחד; NONE נכון רק כשאף אחד לא בישל
  {
    const answered = has(pred.ast);
    const full = answered && (pred.ast === NONE ? res.assists.length === 0 : res.assists.includes(pred.ast));
    out.ast = { answered, max: P.ast, got: full ? P.ast : 0, full, bonusEligible: full, detail: { mine: pred.ast ?? null, right: res.assists } };
  }
  // 7. ראשון מהספסל - חילוף כפול: כל מי שנכנס באותו חילוף ראשון נכון
  {
    const answered = has(pred.sub1);
    const full = answered && res.firstSubs.includes(pred.sub1);
    out.sub1 = { answered, max: P.sub1, got: full ? P.sub1 : 0, full, bonusEligible: full, detail: { mine: pred.sub1 ?? null, right: res.firstSubs } };
  }
  // 8. מחליף יכבוש - שער עצמי של היריבה לא נחשב (נקבע בהזנת subScored)
  {
    const answered = pred.subsc === 'Y' || pred.subsc === 'N';
    const right = res.subScored ? 'Y' : 'N';
    const full = answered && pred.subsc === right;
    out.subsc = { answered, max: P.subsc, got: full ? P.subsc : 0, full, bonusEligible: full, detail: { mine: answered ? pred.subsc : null, right } };
  }
  // 9. שאלת בונוס - רק במשחק שיש בו, 10 מעל ה-100
  if (match.bonusQ && res.bonusQ === 'ALL') { // §950 כולם מקבלים את הנקודה
    out.bonusQ = { answered: has(pred.bonusQ), max: P.bonusQ, got: P.bonusQ, full: true, bonusEligible: false, detail: { mine: pred.bonusQ ?? null, right: 'ALL' } };
  } else if (match.bonusQ) {
    const answered = has(pred.bonusQ);
    const full = answered && has(res.bonusQ) && pred.bonusQ === res.bonusQ;
    const near = !full && isBonusNum(match.bonusQ.kind, pred.bonusQ) && isBonusNum(match.bonusQ.kind, res.bonusQ) && Math.abs(pred.bonusQ - res.bonusQ) <= BONUS_NUM[match.bonusQ.kind].near;
    out.bonusQ = { answered, max: P.bonusQ, got: full ? P.bonusQ : near ? P.bonusQ / 2 : 0, full, bonusEligible: full, detail: { mine: pred.bonusQ ?? null, right: res.bonusQ ?? null } };
  }
  // 10. §954 חמש השאלות: יורדות מחצית, שער נקי, מבשל ומחליף. בלי שער של מכבי - צהוב לשחקן במקום כובש
  if (match.cards) {
    for (const k of ['ht', 'cs', 'ast', 'subsc']) delete out[k];
    const a = pred.yc, b = ycOf(res), answered = CARD_ANS.yc.includes(a), full = answered && a === b;
    out.yc = { answered, max: P.yc, got: full ? P.yc : 0, full, bonusEligible: full, detail: { mine: answered ? a : null, right: b } };
    if (noGoal(pred)) {
      delete out.scorers;
      const l = res.booked || [], said = has(pred.ycp), ok = said && (pred.ycp === NONE ? !l.length : l.includes(pred.ycp));
      out.ycp = { answered: said, max: P.ycp, got: ok ? P.ycp : 0, full: ok, bonusEligible: ok, detail: { mine: pred.ycp ?? null, right: l } };
    }
  }
  // שאלה שבוטלה: 0 לכולם, לא נספרת בכלל (גם לא במכנה הנדירות)
  for (const q of Object.keys(out)) {
    if (voided.has(q)) out[q] = { answered: false, max: 0, got: 0, full: false, bonusEligible: false, voided: true, detail: {} };
  }
  return out;
}

/* ───────── שלב ב: "כמה צדקו מתוך כמה ענו" - מכל הניחושים במשחק ───────── */
export function computeCrowd(evaluations) {
  const crowd = {};
  for (const ev of evaluations) {
    for (const [q, e] of Object.entries(ev)) {
      if (!crowd[q]) crowd[q] = { answered: 0, correct: 0 };
      if (e.answered) { crowd[q].answered++; if (e.full) crowd[q].correct++; }
    }
  }
  return crowd;
}

/* ───────── שלב ג: ניקוד סופי לאוהד - בסיס + בונוס, מספרים שלמים בלבד ───────── */
export function finalize(ev, crowd, config = DEFAULT_CONFIG) {
  const rows = [];
  let base = 0, bonus = 0;
  for (const q of QUESTION_ORDER) {
    const e = ev[q];
    if (!e) continue;
    const c = crowd[q] || { answered: 0, correct: 0 };
    const pct = e.bonusEligible ? rarityPct(c.correct, c.answered, config) : 0;
    const got = Math.round(e.got);                    // חצי מעוגל למעלה
    const b = pct ? Math.round((e.max * pct) / 100) : 0;
    base += got; bonus += b;
    rows.push({
      q, max: e.max, got, bonus: b, bonusPct: pct, full: e.full, answered: e.answered, voided: !!e.voided,
      sharePct: c.answered ? Math.round((c.correct * 100) / c.answered) : null, // לטקסט "רק X% צדקו כמוך"
      detail: e.detail,
    });
  }
  // תוצאות מדויקות: שובר השוויון הראשון בטבלאות (החלטה 23)
  const exact = ev.exact && ev.exact.full && !ev.exact.voided ? 1 : 0;
  return { rows, base, bonus, total: base + bonus, exact };
}

/* ───────── חישוב משחק שלם: כל הניחושים בבת אחת ─────────
   predictions: { [uid]: prediction }. מחזיר { [uid]: {rows, base, bonus, total} } ואת ה-crowd. */
export function scoreMatchAll(predictions, result, match = {}, config = DEFAULT_CONFIG) {
  validateResult(result, match);
  const uids = Object.keys(predictions).sort(); // סדר קבוע = פלט זהה בכל הרצה
  const evals = {};
  for (const uid of uids) evals[uid] = evaluate(predictions[uid], result, match, config);
  const crowd = computeCrowd(uids.map((u) => evals[u]));
  const scores = {};
  for (const uid of uids) scores[uid] = finalize(evals[uid], crowd, config);
  return { scores, crowd };
}

/* ───────── דירוג: סך הכול, אחר כך יותר תוצאות מדויקות (החלטה 23), אחר כך בסיס, אחר כך מקום משותף ───────── */
// §969 (רמי: "כל אחד והמקום שלו"): place = מקום אישי וייחודי, לתצוגה בטבלאות. בשוויון מלא - מי שניחש ראשון:
// lead = כמה שניות לפני הנעילה נשמר הניחוש הסופי (בעונה/חודש - סכום מכל המשחקים). pos/shared הרשמיים בלי שינוי - הפרסים לפיהם.
export function rank(entries) {
  // entries: [{ id, total, base, exact?, lead? }]
  const ex = (e) => e.exact || 0, ld = (e) => e.lead || 0;
  const same = (a, b) => a.total === b.total && ex(a) === ex(b) && a.base === b.base;
  const sorted = [...entries].sort((a, b) => b.total - a.total || ex(b) - ex(a) || b.base - a.base || ld(b) - ld(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let pos = 0;
  return sorted.map((e, i) => {
    const prev = sorted[i - 1];
    if (!prev || !same(prev, e)) pos = i + 1;
    const next = sorted[i + 1];
    const shared = (prev && same(prev, e)) || (next && same(next, e));
    return { ...e, pos, shared: !!shared, place: i + 1 };
  });
}
// §969 כמה שניות לפני הנעילה נשמר הניחוש הסופי (updatedAt מול lockAt). בלי זמן, או אחרי הנעילה = 0
export const leadOf = (updatedAt, lockAt) => { const u = Date.parse(updatedAt), l = Date.parse(lockAt); return Number.isFinite(u) && Number.isFinite(l) && l > u ? Math.round((l - u) / 1000) : 0; };

/** טבלה עונתית = סכום המשחקים. מחושבת מחדש מהסכום, לא מצטברת, כדי שתיקון של משחק יתוקן גם בעונה. */
export function seasonTotals(matchScores) {
  // matchScores: [{ [uid]: {total, base, exact?} }]
  const acc = {};
  for (const ms of matchScores) {
    for (const [uid, s] of Object.entries(ms)) {
      if (!acc[uid]) acc[uid] = { id: uid, total: 0, base: 0, exact: 0, lead: 0, played: 0 };
      acc[uid].total += s.total; acc[uid].base += s.base; acc[uid].exact += s.exact || 0; acc[uid].lead += s.lead || 0; acc[uid].played++;
    }
  }
  return Object.values(acc);
}
