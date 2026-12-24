// ══════════════════════════════════════════════════════════════════════════════════════════
//  deletion-log.js — יומן מחיקות ושחזור  (§393)
// ══════════════════════════════════════════════════════════════════════════════════════════
//
//  למה הקובץ הזה קיים:
//  ב-§392 נמחקה רשומת-חבר אמיתית, **ולא הייתה שום דרך לברר מי מחק אותה.** deleteDoc מוחק
//  ולא משאיר עקבות; ל-Firestore אין לוג-ביקורת מובנה; ולוג-הכתיבות של Cloud Logging מעולם
//  לא הופעל בפרויקט. בדיקה על 24 שעות החזירה אפס רשומות. כלומר: הרשומה נעלמה, וזהו.
//
//  🔑 **הסדר הוא כל העניין: רושמים, ורק אם הרישום הצליח — מוחקים.**
//  רישום *אחרי* המחיקה נראה כמעט זהה בקוד, ומייצר בדיוק את המצב של §392 בכל פעם שהכתיבה
//  נכשלת (הרשאות, רשת, שדה חורג) — הרשומה נעלמת והיומן ריק. לכן addDoc כאן אינו עטוף
//  ב-catch: כשל שלו מבטל את המחיקה. זו ההפך הגמור מ-logActivity, שם כשל-רישום *כן* נבלע
//  בכוונה — כי שם הפעולה עצמה כבר קרתה ואי-אפשר להחזיר אותה.
//
//  🔑 **הצילום נקרא מ-Firestore ולא מהזיכרון של המסך.** MOCK_FANS/members/businesses הם
//  גרסאות מעובדות (hydrate, המרות תאריך, שדות שמוזרקים ממקורות אחרים) — צילום מהן היה
//  משחזר משהו *דומה* לרשומה, לא אותה. getDoc נותן את המסמך כפי שהוא.
//
//  ⚠️ **מה הצילום לא כולל, ולמה זה בסדר:** deleteDoc ב-Firestore **אינו מוחק תת-אוספים.**
//  members/{id}/activity ו-businesses/{id}/activity שורדים את המחיקה כיתומים, וברגע
//  שמסמך-האב משוחזר על אותו ID — היומן ההיסטורי חוזר איתו מעצמו. גם memberCodes/{id},
//  bizProofs/{id} ו-bizTokens/{id} הם מסמכים נפרדים שהמחיקה כלל לא נוגעת בהם.
//
//  ⚠️ **קבצי Storage** (תמונות עסק/ראיות-אימות) גם הם אינם נמחקים, ולכן הכתובות בצילום
//  ממשיכות להצביע על קבצים קיימים אחרי שחזור.
//
// ══════════════════════════════════════════════════════════════════════════════════════════

import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  serverTimestamp, query, orderBy, limit, where
} from 'https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js';

export const DELETION_LOG = 'deletionLog';

// §578/§579 — מסמכים נלווים באוספים נפרדים, באותו מזהה, שנמחקים ומשוחזרים יחד עם הרשומה.
// כל אחד נרשם ביומן ברשומה משלו (כדי שיהיה אפשר להחזיר אותו), ומוסתר ממסך "מחיקות ושחזור".
export const SIDE_DOCS = {
  members: ['memberCodes'],               // קוד הכניסה (§248)
  businesses: ['bizTokens', 'bizProofs'], // קישור הדשבורד (§248) + תמונת-האימות של הבעלים (§382)
};
export const SIDE_COLLECTIONS = Object.values(SIDE_DOCS).flat();

// ── תווית-זיהוי לרשומה שנמחקת ───────────────────────────────────────────────────────────────
// 🔑 **זה השורש המדויק של §392.** חלון-האישור הציג שם בלבד — ובאותו ערב היו במערכת *שתי*
// רשומות בשם "רמי בנטולילה" (האמיתית, ורשומת-בדיקה שנרשמה עם חשבון העבודה). אישור שמציג
// שם משותף לשתי רשומות אינו אישור: הוא נראה בדיוק אותו דבר בשני המקרים.
// לכן כל מקום שמאשר מחיקה — ובכל שלוש הדלתות — מציג מכאן גם טלפון, מייל ומספר-חבר.
export function deletionLabel(collectionName, data) {
  const d = data || {};
  if (collectionName === 'members') {
    const name = `${d.firstName || ''} ${d.lastName || ''}`.trim() || d.name || '(ללא שם)';
    return {
      name,
      lines: [
        d.phone ? `טלפון: ${d.phone}` : '',
        d.email ? `מייל: ${d.email}` : '',
        d.memberNumber ? `חבר מספר ${d.memberNumber}` : '',
        d.status ? `סטטוס: ${d.status}` : '',
      ].filter(Boolean),
    };
  }
  const owner = `${d.ownerFirst || ''} ${d.ownerLast || ''}`.trim();
  return {
    name: d.name || '(ללא שם)',
    lines: [
      owner ? `בעלים: ${owner}` : '',
      (d.ownerPhone || d.phone) ? `טלפון: ${d.ownerPhone || d.phone}` : '',
      d.ownerEmail ? `מייל: ${d.ownerEmail}` : '',
      d.status ? `סטטוס: ${d.status}` : '',
    ].filter(Boolean),
  };
}

// טקסט חלון-האישור. אותו נוסח בשלוש הדלתות — כולל שורות-הזיהוי, ובלי ההבטחה הישנה
// "לא ניתן לשחזר", שמהיום פשוט אינה נכונה.
export function deletionConfirmText(collectionName, data) {
  const { name, lines } = deletionLabel(collectionName, data);
  const what = collectionName === 'members' ? 'האוהד' : 'העסק';
  return [
    `למחוק לצמיתות את "${name}"?`,
    '',
    ...lines,
    '',
    '⚠️ ודא/י שזו הרשומה הנכונה - ייתכנו כמה רשומות באותו שם.',
    '',
    'הרשומה תירשם ביומן המחיקות (מי מחק, מתי, ותוכן מלא) וניתן יהיה לשחזר אותה משם.',
    `אם רק רצית ש${what} לא יופיע - "דחייה" עדיפה על מחיקה.`,
  ].join('\n');
}

// ── זהות המוחק ──────────────────────────────────────────────────────────────────────────────
// admin-dashboard.html מחזיק CURRENT_ADMIN מוכן; שני הדפים הישנים לא מחזיקים זהות כלל, ולכן
// כאן שולפים אותה מרשומת-החבר של המשתמש המחובר. נכשל? נרשם uid בלבד — **שם חסר לא מבטל
// את הרישום**, כי uid לבדו כבר עונה על השאלה "מי מחק".
export async function resolveActor(db, user, fallback) {
  if (fallback && fallback.uid && fallback.name) return fallback;
  if (!user) return { uid: null, name: '(לא ידוע)', email: '' };
  try {
    const s = await getDoc(doc(db, 'members', user.uid));
    const d = s.exists() ? s.data() : {};
    const name = `${d.firstName || ''} ${d.lastName || ''}`.trim() || d.email || user.email || user.uid;
    return { uid: user.uid, name, email: d.email || user.email || '' };
  } catch {
    return { uid: user.uid, name: user.email || user.uid, email: user.email || '' };
  }
}

// ── רישום ואז מחיקה ─────────────────────────────────────────────────────────────────────────
// מחזירה { ok, reason }. reason === 'missing' = לא היה מה למחוק (המסמך כבר לא שם) — מצב
// אמיתי ולא שגיאה, ולכן הוא **נאמר** ולא נבלע בשקט כ"הצלחה".
export async function logAndDelete(db, collectionName, docId, actor, source) {
  const snap = await getDoc(doc(db, collectionName, docId));
  if (!snap.exists()) return { ok: false, reason: 'missing' };
  const data = snap.data();
  const { name } = deletionLabel(collectionName, data);

  // ⚠️ בלי catch, ובכוונה — ר' ההערה בראש הקובץ. כשל כאן מפיל את הפונקציה כולה, והמחיקה
  // למטה לא מגיעה לרוץ. זו הנקודה שכל §393 קיים בשבילה.
  const logRef = await addDoc(collection(db, DELETION_LOG), {
    collectionName, docId, data, label: name,
    actorUid: (actor && actor.uid) || null,
    actorName: (actor && actor.name) || '(לא ידוע)',
    actorEmail: (actor && actor.email) || '',
    source: source || 'admin',
    deletedAt: serverTimestamp(),
    // 'attempted' עד שהמחיקה עצמה חוזרת בהצלחה. רשומה שנתקעה כאן אומרת "ניסינו ולא ידוע
    // אם הצליח" — וזה בדיוק המידע שהיה חסר ב-§392, ולא ערך שראוי להמציא לו ודאות.
    state: 'attempted',
    restoredAt: null, restoredBy: null,
    // §1014 - השרת מנקה את שאר הנתונים של החבר (לבבות, ניחושים, חידונים, פודקאסטים, חשבון כניסה, Apple).
    // נרשם לפני המחיקה: אם הקריאה לשרת לא הגיעה, הריצה הלילית משלימה.
    ...(collectionName === 'members' ? { cleanup: 'pending' } : {}),
  });

  await deleteDoc(doc(db, collectionName, docId));
  // כשל כאן משאיר את הרשומה על 'attempted' — מצב עקבי: המסמך עדיין קיים, והשחזור יסרב
  // ממילא כי הוא בודק חי אם היעד תפוס.
  try { await updateDoc(logRef, { state: 'deleted' }); }
  catch (e) { console.error('deletion-log state update failed:', e); }
  if (collectionName === 'members') cleanupAfterDelete(logRef.id);
  // ── §578 — קוד הכניסה נמחק עם החבר ───────────────────────────────────────────────────────
  // רמי (20.10): "תסדר שמחיקת חבר תמחק גם את הקוד שלו". הקוד יושב באוסף נפרד
  // (`memberCodes/{memberId}`, §248), ומחיקת החבר השאירה אותו - 6 קודים יתומים נמצאו.
  // נמחק **דרך היומן** (רשומת-יומן משלו), כדי ש-restoreDeleted יחזיר אותו עם החבר - חבר
  // משוחזר בלי קוד לא יכול להיכנס. כשל כאן לא מבטל את מחיקת החבר שכבר קרתה - הקוד פשוט נשאר.
  // §579 — אותו דבר לעסק: קישור הדשבורד (`bizTokens`) ותמונת-האימות של הבעלים (`bizProofs`) -
  // 15 ו-4 יתומים נמצאו. bizPublic/bizCodes **לא כאן**: הוורקר מסנכרן אותם מהעסק ומוחק מה שאין לו עסק.
  for (const side of (SIDE_DOCS[collectionName] || [])) {
    try { await logAndDelete(db, side, docId, actor, (source || 'admin') + ':with:' + collectionName); }
    catch (e) { console.error(side + ' delete with ' + collectionName + ' failed (left in place):', e); }
  }
  return { ok: true, logId: logRef.id, name };
}

// ── §1014 (במקור §460ח) — ניקוי אחרי מחיקת חבר על ידי מנהל ──────────────────────────────
// מחיקת מנהל מוחקת עכשיו בדיוק מה שמחיקה עצמית מוחקת. **אחרי** המחיקה ו**בלי await** אצל הקורא: כשל כאן
// אינו סיבה לבטל מחיקה שכבר קרתה. השרת קורא את המזהה מהצילום ביומן (לא מכאן), מוודא שהרשומה באמת נמחקה,
// ורושם את התוצאה באותה רשומת יומן (cleanup / adminAppleRevoke). מה שנכשל - הריצה הלילית מנסה שוב.
const API_HOSTS = [
  'https://api.yellowzone.co.il',
  'https://habayit-hatsahov.web.app/api',
  'https://habayit-hatsahov-worker.yellowzone.workers.dev',
];
async function cleanupAfterDelete(logId) {
  try {
    const user = getAuth().currentUser;
    if (!user) { console.error('admin-member-cleanup: no signed-in user'); return; }
    const idToken = await user.getIdToken();
    const body = JSON.stringify({ idToken, logId });
    for (let i = 0; i < API_HOSTS.length; i++) {
      // רק כשל-רשת מקדם לכתובת הבאה; תשובה (גם שגיאה) היא תשובה.
      try {
        const ac = new AbortController();
        const t = setTimeout(() => ac.abort(), 25000);
        const r = await fetch(API_HOSTS[i] + '/admin-member-cleanup', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: ac.signal,
        });
        clearTimeout(t);
        const j = await r.json().catch(() => ({}));
        console.log('admin-member-cleanup:', j.error || j.cleanup);
        return;
      } catch (e) {
        if (i === API_HOSTS.length - 1) console.error('admin-member-cleanup failed:', e);
      }
    }
  } catch (e) { console.error('admin-member-cleanup failed:', e); }
}

// ── קריאת היומן ─────────────────────────────────────────────────────────────────────────────
export async function fetchDeletionLog(db, max) {
  const s = await getDocs(query(collection(db, DELETION_LOG), orderBy('deletedAt', 'desc'), limit(max || 200)));
  return s.docs.map(d => Object.assign({ id: d.id }, d.data()));
}

// ── שחזור ───────────────────────────────────────────────────────────────────────────────────
// 🔑 **הבדיקה היא חיה, לא מהרשומה.** state/restoredAt ביומן הם צילום-עבר; מה שקובע אם מותר
// לכתוב הוא האם ה-ID תפוס **עכשיו**. זה בדיוק הלקח של §392 — כשמדידה חיה סותרת רשומה ישנה,
// החיה צודקת. בלי הבדיקה הזאת, "שחזור" של רשומה שנרשמה מחדש בינתיים היה **דורס** אותה
// בגרסה ישנה, בלי שום סימן.
export async function restoreDeleted(db, logId, actor) {
  const logSnap = await getDoc(doc(db, DELETION_LOG, logId));
  if (!logSnap.exists()) return { ok: false, reason: 'noLog' };
  const entry = logSnap.data();
  if (!entry.data || !entry.collectionName || !entry.docId) return { ok: false, reason: 'noData' };

  const target = doc(db, entry.collectionName, entry.docId);
  const cur = await getDoc(target);
  if (cur.exists()) return { ok: false, reason: 'occupied' };

  await setDoc(target, entry.data);
  await updateDoc(doc(db, DELETION_LOG, logId), {
    state: 'restored',
    restoredAt: serverTimestamp(),
    restoredBy: (actor && actor.name) || '(לא ידוע)',
  });
  // §578 — חבר משוחזר מקבל בחזרה את קוד הכניסה שנמחק איתו (רשומת-היומן האחרונה של memberCodes
  // לאותו מזהה, במצב 'deleted'). אם כבר יש קוד - לא נוגעים. כשל כאן לא מבטל את שחזור החבר.
  // §579 — כל מסמך נלווה (SIDE_DOCS) משוחזר מרשומת-היומן האחרונה שלו במצב 'deleted'.
  const sideRestored = [];
  if (SIDE_DOCS[entry.collectionName]) {
    try {
      const s = await getDocs(query(collection(db, DELETION_LOG), where('docId', '==', entry.docId)));
      const all = s.docs.map(d => Object.assign({ id: d.id }, d.data()));
      const ms = (e) => (e.deletedAt && e.deletedAt.toMillis ? e.deletedAt.toMillis() : 0);
      for (const side of SIDE_DOCS[entry.collectionName]) {
        const last = all.filter(e => e.collectionName === side && e.state === 'deleted' && e.data).sort((x, y) => ms(y) - ms(x))[0];
        if (!last) continue;
        try { const r = await restoreDeleted(db, last.id, actor); if (r.ok) sideRestored.push(side); }
        catch (e) { console.error(side + ' restore failed:', e); }
      }
    } catch (e) { console.error('side docs restore failed:', e); }
  }
  return { ok: true, name: entry.label || entry.docId, codeRestored: sideRestored.includes('memberCodes'), sideRestored };
}
