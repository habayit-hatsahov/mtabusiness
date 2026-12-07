// ══ §848ב - "הכי פופולריים" לפי 30 הימים האחרונים ═══════════════════════════════════════════
// רמי: "רואים כל הזמן את אותם עסקים". `clicks` על מסמך העסק מצטבר מההשקה, ומי שעלה לסקשן מקבל
// עוד לחיצות כי הוא בסקשן. כאן: סכום פתיחות הכרטיס (biz[id].o) מ-engageDaily של 30 הימים האחרונים
// (בלי מנהלים - ר' engage-agg.js) → settings/popular30 {counts}, שדף הבית קורא (קריאה ציבורית, כתיבה רק מכאן).
// רץ על הטריגר היומי אחרי runPlatformDaily (שכותב את engageDaily של אתמול). 30 קריאות + כתיבה אחת.
import { ilDayKey } from '../../platform-agg.js';
import { firestoreGetDoc, firestorePatch } from './firestore.js';

export const POPULAR_DAYS = 30;

export async function runPopular30(env, token, now = new Date()) {
  const keys = [];
  for (let i = 1; i <= POPULAR_DAYS; i++) keys.push(ilDayKey(new Date(now.getTime() - i * 864e5)));
  const docs = await Promise.all([...new Set(keys)].map((k) => firestoreGetDoc(env, token, `engageDaily/${k}`).catch(() => null)));
  const counts = {};
  let days = 0;
  for (const d of docs) {
    const biz = d && d.fields && d.fields.biz;
    if (!biz || typeof biz !== 'object') continue;
    days++;
    for (const [id, x] of Object.entries(biz)) {
      const o = Number(x && x.o) || 0;
      if (o > 0 && /^[A-Za-z0-9_-]{1,64}$/.test(id)) counts[id] = (counts[id] || 0) + o;
    }
  }
  // יום בלי סיכום (תקלה בלילה) לא מוחק את הקיים: בלי אף יום - לא כותבים.
  if (!days) return { wrote: false, days };
  await firestorePatch(env, token, 'settings/popular30', {
    counts, days, from: keys[keys.length - 1], to: keys[0], updatedAt: new Date(),
  });
  return { wrote: true, days, biz: Object.keys(counts).length };
}
