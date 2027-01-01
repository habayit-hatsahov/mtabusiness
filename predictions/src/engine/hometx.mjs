// §1082 (רמי, 1.1): "אופציה לשנות הכול במסך הבית בהתאם למשחק". מה כתוב בכרטיס הליגה בדף הבית, לכל מצב ולכל משחק.
// נשמר ב-predMatches/{id}.homeTx = { מצב: { t כותרת, s שורה, b כפתור } }. ריק = הטקסט הקבוע. משותף ללקוח ולמסך הניהול.
// מה שאינו כאן לא ניתן לשינוי בכוונה: מועד, נדחה, בוטל ושעת סגירה הם עובדות, ומתעדכנים לבד
export const TX_MAX = { t: 24, s: 34, b: 10 };
export const TX_STATES = {
  join: { n: 'לא רשום, כרטיס גדול', f: 'tsb', max: { b: 24 } },
  joinS: { n: 'לא רשום, שורה', f: 'tsb' },
  idle: { n: 'רשום ולא שיחק, כרטיס גדול', f: 't' }, // המסרים בריבועים: tease.mjs
  idleS: { n: 'רשום ולא שיחק, שורה', f: 'tsb' },
  leftQ: { n: 'נשאר רק החידון', f: 'tb' },
  leftP: { n: 'נשאר רק הניחוש', f: 'tb' },
  done: { n: 'השלים הכול', f: 'tsb' },
  lock: { n: 'אחרי הנעילה', f: 'tsb' },
};
export const maxOf = (k, f) => TX_STATES[k].max?.[f] || TX_MAX[f];
const clean = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
const pick = (raw, fn) => { const o = {}; for (const [k, st] of Object.entries(TX_STATES)) for (const f of st.f) { const v = clean(raw?.[k]?.[f]); if (v) { fn?.(k, f, v); (o[k] ||= {})[f] = v; } } return o; };
/** מה שהמנהל כתב למצב הזה. שדה שלא נכתב = חסר */
export const txOf = (match, k) => pick(match?.homeTx)[k] || {};
/** מה שנשמר. הכול ריק = null. ארוך מדי = שגיאה בעברית */
export function cleanTx(raw) {
  const o = pick(raw, (k, f, v) => { if ([...v].length > maxOf(k, f)) throw new Error(`"${TX_STATES[k].n}": הטקסט ארוך מדי. עד ${maxOf(k, f)} תווים`); });
  return Object.keys(o).length ? o : null;
}
