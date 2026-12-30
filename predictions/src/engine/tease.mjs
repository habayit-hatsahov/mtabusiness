// §1062 (רמי): המסר בכרטיס של דף הבית למי שעוד לא התחיל. מסר נפרד לכל אתגר, ונקבע לכל מחזור במרכז הניהול.
// נשמר ב-predMatches/{id}.tease = { p, q }. ריק = המסר הקבוע שכאן. משותף ללקוח, לשרת ולמסך הניהול.
import { isDerby } from './derby.mjs';

export const TEASE_MAX = 24; // עד שתי שורות בריבוע, גם במסך צר. הכרטיס נשאר באותו גובה (fitTz ב-yellow-league.mjs)
export const teaseDefault = (opponent) => ({ p: isDerby(opponent) ? 'איך ייגמר הדרבי?' : 'מה תהיה התוצאה?', q: 'תצליחו 5 מתוך 5?' });
const clean = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/** מה שהאוהד רואה */
export const teaseOf = (match) => { const d = teaseDefault(match?.opponent), t = match?.tease || {}; return { p: clean(t.p) || d.p, q: clean(t.q) || d.q }; };

/** מה שנשמר. שני המסרים ריקים = null. ארוך מדי = שגיאה בעברית */
export function cleanTease(raw) {
  if (raw == null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new Error('המסר לא תקין');
  const p = clean(raw.p), q = clean(raw.q);
  for (const [n, v] of [['הניחוש', p], ['החידון', q]]) if ([...v].length > TEASE_MAX) throw new Error(`המסר של ${n} ארוך מדי. עד ${TEASE_MAX} תווים`);
  return p || q ? { p, q } : null;
}
