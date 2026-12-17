// Yellow League - חידון המכביסטים: תמונות החידון (§874, החלטת רמי 16.12).
// התמונה לא יושבת בכתובת ציבורית שאפשר לנחש לפני שהשאלה נחשפת:
//   quizImages/{id}   הבייטים (base64). אין כלל בחוקים = סגור לכולם, רק הוורקר.
//   id = 16 תווי hex ראשונים של sha256 של הקובץ. בשאלה נכתב 'qimg:<id>', ולכן התמונה עצמה בתוך טביעת השאלות (frozenHash):
//   תמונה אחרת = מזהה אחר = טביעה אחרת. מסמך קיים לא נדרס, וההגשה בודקת שה-sha עדיין תואם.
//   בזמן המשחק: השרת מחליף את 'qimg:<id>' בכתובת חתומה (HMAC) שפגה עם ה-deadline של השאלה.
//   אחרי הפרסום: כתובת בלי חתימה, רק לתמונה שמופיעה ב-quizReveal של אותו משחק (כולל תמונת החשיפה).
export const IMG_MAX = 600 * 1024;
import { QuizError } from './engine.mjs';
const REF = /^qimg:([0-9a-f]{16})$/;
const enc = new TextEncoder();

export const imgRef = (v) => (typeof v === 'string' && REF.test(v) ? v.slice(5) : null);
export const isImgSrc = (v) => imgRef(v) !== null || (typeof v === 'string' && /^https:\/\/[^\s"'<>]{8,500}$/.test(v));

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const sha256 = async (bytes) => hex(await crypto.subtle.digest('SHA-256', bytes));
const b64 = {
  from: (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
  to: (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); },
};

/** סוג הקובץ לפי הבייטים עצמם, לא לפי מה שהלקוח אמר */
export function sniff(u8) {
  if (u8.length > 12 && u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 && u8[8] === 0x57 && u8[9] === 0x45 && u8[10] === 0x42 && u8[11] === 0x50) return 'image/webp';
  if (u8.length > 3 && u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff) return 'image/jpeg';
  if (u8.length > 8 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47) return 'image/png';
  return null;
}

/** העלאה (מנהל / סקריפט הטעינה). אותה תמונה פעמיים = אותו מזהה, בלי כתיבה */
export async function putQuizImage(store, by, data, now) {
  if (typeof data !== 'string' || data.length > IMG_MAX * 1.4) throw new QuizError('bad_image', 'התמונה גדולה מדי (עד 600KB)');
  let u8; try { u8 = b64.from(data); } catch { throw new QuizError('bad_image', 'קובץ לא תקין'); }
  const type = sniff(u8);
  if (!type) throw new QuizError('bad_image', 'רק webp / jpeg / png');
  if (u8.length > IMG_MAX) throw new QuizError('bad_image', 'התמונה גדולה מדי (עד 600KB)');
  const sha = await sha256(u8), id = sha.slice(0, 16), path = `quizImages/${id}`;
  const cur = (await store.get(path))?.data;
  if (cur && cur.sha !== sha) throw new Error('התנגשות מזהה תמונה - נעצר');
  if (!cur) await store.commit([{ path, data: { sha, type, size: u8.length, b64: b64.to(u8), at: now, by } }]);
  return { ref: 'qimg:' + id, type, size: u8.length, existed: !!cur };
}

/** כל הפניות התמונה בשאלות (שאלה + חשיפה) */
export const imageRefsOf = (qs) => qs.flatMap((q) => [q.image, q.revealImage].map(imgRef).filter(Boolean));

/* ───── חתימה ───── */
async function hmac(keyMaterial, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(keyMaterial), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode('yz-quiz-img|v1|' + msg))).slice(0, 32);
}
const sameStr = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

/** כתובת יחסית: הלקוח מצמיד אותה לכתובת הוורקר שענתה לו (או לכתובת-המילוט) */
export async function signedImgPath(key, matchId, id, expMs) {
  const e = Math.floor(expMs / 1000);
  return `/quiz/img?m=${encodeURIComponent(matchId)}&i=${id}&e=${e}&s=${await hmac(key, `${matchId}|${id}|${e}`)}`;
}
export const revealImgPath = (matchId, id) => `/quiz/img?m=${encodeURIComponent(matchId)}&i=${id}`;

/** בתשובה לאוהד: 'qimg:<id>' בשאלה הנוכחית ← כתובת חתומה שפגה עם השאלה. https רגיל נשאר כמו שהוא */
export async function signView(res, key, matchId) {
  const q = res?.q, id = q && imgRef(q.image);
  if (!id) return res;
  if (!key) throw new Error('quiz images: no signing key');
  q.image = await signedImgPath(key, matchId, id, Date.parse(q.deadline));
  return res;
}

/* ───── ההגשה (GET /quiz/img) ─────
   מחזיר { status, bytes?, type?, cache } - בלי Response, כדי שאותו קוד ירוץ בבדיקות */
export async function serveQuizImage(store, key, params, nowMs, { load } = {}) {
  const no = (status) => ({ status, cache: 'no-store' });
  const m = params.get('m') || '', id = params.get('i') || '', e = params.get('e'), s = params.get('s');
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(m) || !/^[0-9a-f]{16}$/.test(id)) return no(400);
  let cache;
  if (s != null || e != null) {
    if (!key || !/^\d{9,11}$/.test(e || '') || !/^[0-9a-f]{32}$/.test(s || '')) return no(403);
    if (!sameStr(await hmac(key, `${m}|${id}|${e}`), s)) return no(403);
    const left = +e * 1000 - nowMs;
    if (left <= 0) return no(410); // השאלה נסגרה: החתימה פגה
    cache = `private, max-age=${Math.min(600, Math.ceil(left / 1000))}`;
  } else {
    // בלי חתימה: רק אחרי הפרסום, ורק תמונה שמופיעה בחשיפה של אותו משחק
    const [qz, rev] = await Promise.all([store.get(`quizzes/${m}`), store.get(`quizReveal/${m}`)]);
    if (qz?.data?.status !== 'published' || !rev?.data?.questions?.includes(`"qimg:${id}"`)) return no(404);
    cache = 'public, max-age=86400';
  }
  const d = load ? await load(id) : (await store.get(`quizImages/${id}`))?.data;
  if (!d?.b64) return no(404);
  const bytes = b64.from(d.b64);
  if (!d.sha?.startsWith(id) || (await sha256(bytes)) !== d.sha) return no(500); // התוכן לא תואם למזהה - לא מגישים
  return { status: 200, bytes, type: d.type || sniff(bytes) || 'application/octet-stream', cache };
}
