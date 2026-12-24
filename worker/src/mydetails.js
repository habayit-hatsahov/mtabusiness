// ══ §1013 — האוהד משנה טלפון או מייל ב"האזור שלי" ══
// עד היום הדף כתב ישר על הרשומה: הפרט הקודם נמחק, הצוות לא ידע, ובעל עסק נשאר עם הפרטים הישנים בעסק.
// רמי (24.12): "במייל זה לא טוב כי הם לא עונים לנו" - לכן בלי מייל אימות: האוהד מאשר על המסך לפני השמירה,
// והפרט הקודם נשמר אצלנו ומופיע במרכז הניהול.
//
// POST /my-details { idToken, phone?, email?, alsoBiz? }
//   phone / email - רק מה שהשתנה. טלפון או מייל של חבר פעיל אחר - לא נשמר.
//   alsoBiz - גם בעסק שלו: נכנס כבקשת שינוי (pendingChanges) ומחכה לאישור, כמו כל שינוי של בעל עסק.
// contactLog על החבר: עד 5 הפרטים הקודמים [{ f, was, at }]. ⚠️ הערכים נשמרים **רק** על רשומת החבר ולא ב-activity:
// יומן הפעילות שורד מחיקת חשבון (deletion-log.js), והרשומה עצמה לא.
import { firestoreGetDoc, firestorePatchIfExists, firestoreCreateDoc, firestoreWriteMany } from './firestore.js';
import { getGoogleAccessToken, uidFromIdToken } from './jwt.js';
import { normalizePhoneDigits } from './phone.js';

const IL_PHONE = /^0(?:[57]\d{8}|[23489]\d{7})$/;   // כמו phone-check.js
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LABEL = { phone: 'טלפון', email: 'מייל' }, BIZ_FIELD = { phone: 'ownerPhone', email: 'ownerEmail' };
const LOG_MAX = 5;
const same = (f, a, b) => f === 'phone' ? normalizePhoneDigits(a) === normalizePhoneDigits(b) : String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

export async function handleMyDetails(input, env, { findMembersByContact }) {
  const { idToken, phone, email, alsoBiz } = (input && typeof input === 'object') ? input : {};
  let uid;
  try { uid = await uidFromIdToken(env, idToken); } catch (e) { return { error: 'invalid_id_token' }; }

  const next = {};
  if (phone !== undefined) {
    const p = typeof phone === 'string' && phone.trim() ? normalizePhoneDigits(phone) : '';
    if (!IL_PHONE.test(p)) return { error: 'bad_phone' };
    next.phone = p;
  }
  if (email !== undefined) {
    const e = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!EMAIL.test(e) || e.length > 254) return { error: 'bad_email' };
    next.email = e;
  }
  if (!Object.keys(next).length) return { error: 'invalid_request' };

  const at = await getGoogleAccessToken(env);
  const doc = await firestoreGetDoc(env, at, `members/${uid}`);
  if (!doc) return { error: 'member_not_found' };
  const m = doc.fields;
  const changed = Object.keys(next).filter((f) => !same(f, next[f], m[f]));

  // שייך לחבר פעיל אחר? כל שדה נבדק לבד, כדי לומר לו איזה מהם תפוס
  const taken = (await Promise.all(changed.map(async (f) => {
    const rows = await findMembersByContact(env, at, f === 'phone' ? next.phone : '', f === 'email' ? next.email : '');
    return rows.some((r) => r.id !== uid && r.fields.status !== 'rejected') ? f : null;
  }))).filter(Boolean);
  if (taken.length) return { error: 'taken', taken };

  const now = new Date();
  if (changed.length) {
    const log = Array.isArray(m.contactLog) ? m.contactLog : [];
    const add = changed.filter((f) => m[f]).map((f) => ({ f, was: String(m[f]), at: now.toISOString() }));
    const ok = await firestorePatchIfExists(env, at, `members/${uid}`, { ...next, contactLog: [...add, ...log].slice(0, LOG_MAX), contactChangedAt: now });
    if (!ok) return { error: 'member_not_found' };
    await firestoreCreateDoc(env, at, `members/${uid}/activity`, {
      type: 'edit', title: 'שינה ' + changed.map((f) => LABEL[f]).join(' ו'), detail: 'מ"האזור שלי". הפרט הקודם מופיע בכרטיס',
      field: changed.join(','), before: null, after: null, actorUid: uid, actorName: 'המשתמש עצמו', source: 'self', createdAt: now,
    }).catch((e) => console.error('my-details activity failed', String(e)));
  }

  let biz = null;
  if (alsoBiz === true && m.linkedBusinessId) {
    try { biz = await requestBizChange(env, at, uid, m.linkedBusinessId, next, now); }
    catch (e) { console.error('my-details biz request failed', String(e)); biz = 'failed'; }   // הפרטים שלו כבר נשמרו
  }
  return { ok: true, saved: next, biz };
}

// 'sent' - נשלח לאישור · 'same' - בעסק כבר רשום אותו דבר · null - לא העסק שלו / לא פעיל
async function requestBizChange(env, at, uid, bizId, next, now) {
  const d = await firestoreGetDoc(env, at, `businesses/${bizId}`);
  const b = d && d.fields;
  if (!b || b.ownerMemberId !== uid || !(b.status === 'approved' || (b.status === 'pending' && b.inReview === true))) return null;
  const pending = b.pendingChanges || {}, patch = {};
  for (const f of Object.keys(next)) {
    const k = BIZ_FIELD[f];
    if (!same(f, next[f], k in pending ? pending[k] : b[k])) patch[k] = next[f];
  }
  if (!Object.keys(patch).length) return 'same';
  // רק השדות האלה בתוך pendingChanges - בקשה אחרת שמחכה (שעות, תמונות) לא נכתבת מחדש
  await firestoreWriteMany(env, at, [{ path: `businesses/${bizId}`, mustExist: true, fields: { pendingChanges: patch, pendingChangesAt: now },
    mask: [...Object.keys(patch).map((k) => 'pendingChanges.' + k), 'pendingChangesAt'] }]);
  await firestoreCreateDoc(env, at, `businesses/${bizId}/activity`, {
    type: 'edit', title: 'ביקש לעדכן ' + Object.keys(next).filter((f) => BIZ_FIELD[f] in patch).map((f) => LABEL[f]).join(' ו') + ' של בעל העסק', detail: 'מ"האזור שלי". מחכה לאישור',
    field: Object.keys(patch).join(','), before: null, after: null, actorUid: uid, actorName: 'בעל העסק', source: 'self', createdAt: now,
  }).catch((e) => console.error('my-details biz activity failed', String(e)));
  return 'sent';
}
