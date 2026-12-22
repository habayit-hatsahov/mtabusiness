// §999 - המספר על אייקון האפליקציה: אותה ספירה של area-badge.js (הודעות שלא נקראו + שיחות עם תשובה חדשה).
// נקרא מ-fcm.js רק כשיש לחבר מכשיר שמסומן badge (iOS 1.0.4 ומעלה), כדי שלא יישאר מספר תקוע בגרסה שלא יודעת למחוק אותו.
import { firestoreCount, firestoreRunQuery } from './firestore.js';

const ms = (t) => (t ? +new Date(t) || 0 : 0);
export const unreadConvs = (list) => list.filter(({ fields: c }) => c.lastFrom === 'admin' && (!c.memberReadAt || ms(c.memberReadAt) < ms(c.lastAt))).length;

export async function memberBadge(env, accessToken, memberId) {
  const [inbox, convs] = await Promise.all([
    firestoreCount(env, accessToken, { from: [{ collectionId: 'inbox' }], where: { unaryFilter: { field: { fieldPath: 'readAt' }, op: 'IS_NULL' } } }, `members/${encodeURIComponent(memberId)}`),
    firestoreRunQuery(env, accessToken, 'conversations', 'memberId', memberId, 50),
  ]);
  return Math.max(1, inbox + unreadConvs(convs));   // הפוש עצמו הוא לפחות דבר אחד חדש
}
