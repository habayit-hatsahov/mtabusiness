// §1085 (רמי, 1.1): "חודש הבא כל מחזור פרס". הפרס של כל מחזור, גם למשחקים שעוד לא נוצרו במערכת.
// settings/predictions.prizes = [{ d: 'YYYY-MM-DD', o: יריבה, t: הפרס, x?: פרטים, m?: מזהה המשחק, done?: true (נמסר) }]
// הפרס הוא על חידון המכביסטים בלבד: בתקנון הניחוש הצהוב כתוב שאין בו פרסים. הזוכה = המקום הראשון ב-quizRoundTables/{matchId}.
// הרשימה נקראת אצל כל אוהד מחובר: לא שומרים בה שם או מזהה של זוכה
import { teamKey } from './hometx.mjs';
export const PRZ_MAX = { t: 22, x: 60 }; // t נכנס עם "פרס המחזור: " בשורה אחת של הכרטיס הקטן (34 תווים)
const DAY = 864e5, NEAR = 4 * DAY + 36e5, clean = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : ''), at = (d) => Date.parse(`${d}T12:00:00Z`), ms = (t) => (t == null ? NaN : typeof t === 'string' ? Date.parse(t) : t.toMillis ? t.toMillis() : +t);
export const okPrize = (p) => !!p && /^\d{4}-\d{2}-\d{2}$/.test(p.d || '') && !!clean(p.o) && !!clean(p.t);
/** הפרס של משחק: לפי המזהה, ואם אין - אותה יריבה עד 4 ימים מהמועד (או מהמועד שלפני הדחייה) */
export function prizeIn(list, m) {
  if (!Array.isArray(list) || !m?.opponent) return null;
  const ok = list.filter(okPrize), byId = m.id && ok.find((p) => p.m === m.id); if (byId) return byId;
  const k = teamKey(m.opponent), gap = (p) => Math.min(...[m.kickoff, m.movedFrom].map(ms).filter(Number.isFinite).map((t) => Math.abs(at(p.d) - t)));
  return ok.filter((p) => (!p.m || !m.id) && teamKey(p.o) === k && gap(p) <= NEAR).sort((a, b) => gap(a) - gap(b))[0] || null;
}
/** מה שנשמר: מסודר לפי תאריך, בלי כפולים, שגיאה בעברית אם ארוך */
export function cleanPrizes(list) {
  const seen = new Set(), out = [];
  for (const p of Array.isArray(list) ? list : []) {
    if (!okPrize(p)) continue;
    const t = clean(p.t), x = clean(p.x), o = clean(p.o), key = p.m || `${p.d}|${teamKey(o)}`; if (seen.has(key)) continue; seen.add(key);
    for (const [n, v, max] of [['הפרס', t, PRZ_MAX.t], ['הפרטים', x, PRZ_MAX.x]]) if ([...v].length > max) throw new Error(`${n}: הטקסט ארוך מדי. עד ${max} תווים`);
    out.push({ d: p.d, o, t, ...(x ? { x } : {}), ...(p.m ? { m: p.m } : {}), ...(p.done === true ? { done: true } : {}) });
  }
  return out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
}
