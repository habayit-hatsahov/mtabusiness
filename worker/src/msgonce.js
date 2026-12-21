// §953 — חבילת הודעות (/send-message) נשלחת פעם אחת, גם כשהדפדפן מנסה שוב.
// מה קרה (21.12): הוורקר ענה לאט מ-3.5 שניות, מרכז הניהול ניתק וניסה דרך כתובת הגיבוי (hbApiFetch), והניסיון
// השני נכשל כי הפריטים כבר היו בתיבות - 8 אוהדים סומנו "נכשל". במייל אותו ניסיון שני היה שולח מכתב כפול.
// הפתרון: הראשון שמגיע יוצר messages/{id}/sends/{key} (יצירה אטומית) ורק הוא שולח. מי שמגיע אחריו עם אותו
// תוכן בדיוק מחכה לתוצאה שלו ומחזיר אותה. האוסף נגיש לוורקר בלבד (אין לו כלל ב-firestore.rules).
import { firestoreGetDoc, firestorePatch, firestoreDeleteDoc, firestoreCreateDocWithId } from './firestore.js';

// אותו תוכן אחרי יותר מזה = שליחה חוזרת בכוונה ("שליחה חוזרת לנכשלים" משתמשת באותו מזהה הודעה), לא ניסיון חוזר
export const RETRY_WINDOW_MS = 60000;
export const T = { every: 1000, tries: 20 };   // הבדיקות מקצרות
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function sendKey(parts) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(parts)));
  return [...new Uint8Array(h)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// send(started) → התשובה. started() נקרא רגע לפני הכתיבה/השליחה הראשונה: כשל לפניו משחרר את הנעילה.
// lost() → תשובה כשהראשון לא סיים לדווח.
export async function sendOnce(env, token, messageId, key, send, lost) {
  const coll = `messages/${messageId}/sends`, path = `${coll}/${key}`, claim = { at: Date.now(), done: false, out: null };
  if (!(await firestoreCreateDocWithId(env, token, coll, key, claim))) {
    let d = await firestoreGetDoc(env, token, path);
    if (d && Date.now() - Number(d.fields.at) < RETRY_WINDOW_MS) {
      for (let i = 0; i < T.tries && d && !d.fields.done; i++) { await wait(T.every); d = await firestoreGetDoc(env, token, path); }
      if (d && d.fields.done) return JSON.parse(d.fields.out);
      console.error('send-message retry: first attempt never reported', path);
      return lost();
    }
    await firestorePatch(env, token, path, claim);
  }
  let begun = false;
  try {
    const out = await send(() => { begun = true; });
    await firestorePatch(env, token, path, { done: true, out: JSON.stringify(out) }).catch((e) => console.error('send-message result not saved', path, e));
    return out;
  } catch (e) {
    if (!begun) await firestoreDeleteDoc(env, token, path).catch(() => {});
    throw e;
  }
}
