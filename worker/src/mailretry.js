// §1006 — רמי: "תעשה שמייל עם קוד שנכשל ישלח לבד שוב". מיילי האישור (קוד כניסה, המאוחד, מייל העסק).
// עד עכשיו כשל = status 'failed' עד שרמי לוחץ "שליחה חוזרת" ב"תקלות מייל".
// איך: כשל זמני בשליחה (Brevo לא זמין / עומס / מכסה / רשת) רושם מתי לנסות שוב. הסטטוס נשאר 'failed' (מרכז הניהול מציג את
// האמת), ופעם ב-5 דקות מי שהגיע זמנו חוזר לתור הרגיל - עם כל הבדיקות שלו (מאושר, יש קוד).
// 🔑 כתובת לא תקינה (400) לא מנסים שוב - היא תיכשל תמיד. כישלונות מלפני השינוי: אין להם RetryAt, ולכן לא נשלחים פתאום.
import { firestoreRunRangeQuery, firestorePatch } from './firestore.js';

export const RETRY_MINUTES = [5, 30, 180];   // אחרי הכשל הראשון / השני / השלישי. כשל רביעי = נשאר לטיפול ידני

// prefix: 'loginCodeEmail' (members) / 'ownerEmail' (businesses)
export function failFields(prefix, fields, err, now = Date.now()) {
  const tries = Number(fields[prefix + 'Tries']) || 0;
  const again = !!(err && err.retry) && tries < RETRY_MINUTES.length;
  return {
    [prefix + 'Status']: 'failed',
    [prefix + 'Error']: String(err).slice(0, 500),
    [prefix + 'RetryAt']: again ? new Date(now + RETRY_MINUTES[tries] * 60000) : null,
    [prefix + 'Tries']: again ? tries + 1 : 0,
  };
}
// הצליח: מנקים רק אם היה כשל קודם
export const okFields = (prefix, fields) =>
  fields[prefix + 'RetryAt'] || fields[prefix + 'Tries'] ? { [prefix + 'RetryAt']: null, [prefix + 'Tries']: 0 } : {};

export async function requeueFailedMails(env, token, now = Date.now()) {
  let n = 0;
  for (const [coll, prefix] of [['members', 'loginCodeEmail'], ['businesses', 'ownerEmail']]) {
    const due = await firestoreRunRangeQuery(env, token, coll, prefix + 'RetryAt', 'LESS_THAN_OR_EQUAL', new Date(now), 20);
    for (const d of due) {
      // בינתיים נשלח ידנית / כבר בתור / כבר לא מאושר - רק מנקים
      const go = d.fields[prefix + 'Status'] === 'failed' && d.fields.status === 'approved';
      await firestorePatch(env, token, `${coll}/${d.id}`, { [prefix + 'RetryAt']: null, ...(go ? { [prefix + 'Status']: 'pending', [prefix + 'QueuedAt']: new Date(now) } : {}) });
      if (go) n++;
    }
  }
  return n;
}
