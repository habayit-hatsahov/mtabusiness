// בדיקת §854 מול אמולטור Firestore אמיתי - לבבות v2 (bizLikes/{bizId}/likes/{uid} + bizPublic.likesCount)
// ומתג המעבר settings/likesMode. הכתיבות בנויות כמו שהלקוח יכתוב:
//   v2:     batch של set(likes/uid,{uid,at}) + update(bizPublic,{likesCount: increment(±1)})
//   legacy: batch של update(businesses,{likedBy}) + update(bizPublic,{likedBy})  (home.html היום)
// מזהים כאן מומצאים בלבד.
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const {
  doc, setDoc, getDoc, getDocs, deleteDoc, updateDoc, writeBatch, increment, serverTimestamp,
  arrayUnion, arrayRemove, collection, collectionGroup, query, where,
} = require('firebase/firestore');

const RULES = fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8');

let pass = 0, fail = 0;
async function check(name, p) {
  try { await p; pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + '  →  ' + String(e && e.message).slice(0, 160)); }
}

function like(db, uid, biz = 'X') {
  const b = writeBatch(db);
  b.set(doc(db, 'bizLikes', biz, 'likes', uid), { uid, at: serverTimestamp() });
  b.update(doc(db, 'bizPublic', biz), { likesCount: increment(1) });
  return b.commit();
}
function unlike(db, uid, biz = 'X') {
  const b = writeBatch(db);
  b.delete(doc(db, 'bizLikes', biz, 'likes', uid));
  b.update(doc(db, 'bizPublic', biz), { likesCount: increment(-1) });
  return b.commit();
}
function legacyLike(db, uid, biz = 'X', on = true) {
  const change = { likedBy: on ? arrayUnion(uid) : arrayRemove(uid) };
  const b = writeBatch(db);
  b.update(doc(db, 'businesses', biz), change);
  b.update(doc(db, 'bizPublic', biz), change);
  return b.commit();
}

(async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: RULES } });
  const raw = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
  const setMode = (mode, reachedV2 = mode === 'v2') => raw((d) => setDoc(doc(d, 'settings', 'likesMode'), { mode, reachedV2, by: 'seed', at: new Date(), reason: 'seed' }));
  const count = async (biz = 'X') => { let n; await raw(async (d) => { const s = await getDoc(doc(d, 'bizPublic', biz)); n = s.exists() ? (s.data().likesCount ?? 0) : null; }); return n; };
  const expect = async (n, biz = 'X') => { const c = await count(biz); if (c !== n) throw new Error('likesCount=' + c + ' צפוי ' + n); };
  const seed = async () => {
    await env.clearFirestore();
    await raw(async (d) => {
      for (const id of ['A', 'B', 'C']) await setDoc(doc(d, 'members', id), { status: 'approved' });
      await setDoc(doc(d, 'members', 'ADM'), { status: 'approved', isAdmin: true });
      for (const id of ['X', 'Y']) {
        await setDoc(doc(d, 'businesses', id), { status: 'approved', name: id, likedBy: [], clicks: 0, ownerMemberId: 'C' });
        await setDoc(doc(d, 'bizPublic', id), { status: 'approved', name: id, likedBy: [], clicks: 0, likesCount: 0 });
      }
      // עסק שירד מאישור: יש מסמך מלא, אין העתק ציבורי
      await setDoc(doc(d, 'businesses', 'Z'), { status: 'pending', name: 'Z', likedBy: [], clicks: 0 });
    });
  };
  const A = env.authenticatedContext('A').firestore();
  const B = env.authenticatedContext('B').firestore();
  const C = env.authenticatedContext('C').firestore();
  const ADM = env.authenticatedContext('ADM').firestore();
  const N = env.authenticatedContext('NOMEMBER').firestore();
  const D = env.authenticatedContext('demo_x', { role: 'demo' }).firestore();
  const OWNER = env.authenticatedContext('X', { role: 'business_owner' }).firestore();   // טוקן עסק: uid = bizId
  const anon = env.unauthenticatedContext().firestore();
  const clicks = (db, coll = 'bizPublic', biz = 'X') => updateDoc(doc(db, coll, biz), { clicks: increment(1) });

  // ───────────────────────────────────────────────────────────────────────────
  console.log('מתג חסר = כשל בטוח');
  await seed();
  await check('בלי מסמך מתג: לב v2 נדחה', assertFails(like(A, 'A')));
  await check('בלי מסמך מתג: לב legacy נדחה', assertFails(legacyLike(A, 'A')));
  await check('בלי מסמך מתג: clicks ב-bizPublic עובד', assertSucceeds(clicks(A)));
  await check('בלי מסמך מתג: clicks ב-businesses עובד', assertSucceeds(clicks(A, 'businesses')));
  await raw((d) => setDoc(doc(d, 'settings', 'likesMode'), { mode: 'bogus', reachedV2: false, by: 'seed', at: new Date(), reason: 'x' }));
  await check('ערך מתג לא מוכר: לב v2 נדחה', assertFails(like(A, 'A')));
  await check('ערך מתג לא מוכר: לב legacy נדחה', assertFails(legacyLike(A, 'A')));

  // ───────────────────────────────────────────────────────────────────────────
  console.log('legacy - בדיוק כמו היום');
  await seed(); await setMode('legacy');
  await check('legacy: לב ישן (שני המסמכים) עובר', assertSucceeds(legacyLike(A, 'A')));
  await check('legacy: הסרת לב ישן עוברת', assertSucceeds(legacyLike(A, 'A', 'X', false)));
  await check('legacy: לב ישן בשם אחר נדחה', assertFails(legacyLike(A, 'B')));
  await check('legacy: לב v2 נדחה', assertFails(like(A, 'A')));
  await check('legacy: clicks עובד', assertSucceeds(clicks(A)));
  await check('legacy: likesCount ישירות נדחה', assertFails(updateDoc(doc(A, 'bizPublic', 'X'), { likesCount: increment(1) })));

  // ───────────────────────────────────────────────────────────────────────────
  console.log('freeze - שום כתיבת לב');
  await seed(); await setMode('freeze');
  await check('freeze: לב ישן נדחה (לקוח ישן מקבל כישלון)', assertFails(legacyLike(A, 'A')));
  await check('freeze: likedBy ב-businesses לבד נדחה', assertFails(updateDoc(doc(A, 'businesses', 'X'), { likedBy: arrayUnion('A') })));
  await check('freeze: likedBy ב-bizPublic לבד נדחה', assertFails(updateDoc(doc(A, 'bizPublic', 'X'), { likedBy: arrayUnion('A') })));
  await check('freeze: לב v2 נדחה', assertFails(like(A, 'A')));
  await check('freeze: clicks עובד', assertSucceeds(clicks(A)));

  console.log('paused - שום כתיבת לב');
  await setMode('paused', true);
  await check('paused: לב v2 נדחה', assertFails(like(A, 'A')));
  await check('paused: לב ישן נדחה', assertFails(legacyLike(A, 'A')));
  await check('paused: clicks עובד', assertSucceeds(clicks(A)));

  // ───────────────────────────────────────────────────────────────────────────
  console.log('v2 - לב / ביטול / ספירה');
  await seed(); await setMode('v2');
  await check('A נותן לב', assertSucceeds(like(A, 'A')));
  await check('המונה = 1', expect(1));
  await check('A לא נותן לב פעמיים', assertFails(like(A, 'A')));
  await check('B נותן לב', assertSucceeds(like(B, 'B')));
  await check('המונה = 2', expect(2));
  await check('A מבטל', assertSucceeds(unlike(A, 'A')));
  await check('המונה = 1', expect(1));
  await check('A לא מבטל פעמיים', assertFails(unlike(A, 'A')));
  await check('A נותן לב שוב', assertSucceeds(like(A, 'A')));
  await check('המונה = 2', expect(2));
  await check('לב על עסק אחר לא נוגע במונה של X', (async () => { await assertSucceeds(like(A, 'A', 'Y')); await expect(2, 'X'); await expect(1, 'Y'); })());

  console.log('v2 - ניסיונות לשבור');
  await check('אנונימי לא נותן לב', assertFails(like(anon, 'Q')));
  await check('מחובר בלי רשומת חבר לא נותן לב', assertFails(like(N, 'NOMEMBER')));
  await check('אורח (demo) לא נותן לב', assertFails(like(D, 'demo_x')));
  await check('A לא נותן לב בשם C', assertFails(like(A, 'C')));
  await check('A לא מבטל את הלב של B', assertFails(unlike(A, 'B')));
  await check('A לא מוחק את מסמך הלב של B (בלי מונה)', assertFails(deleteDoc(doc(A, 'bizLikes', 'X', 'likes', 'B'))));
  await check('uid במסמך שונה מהנתיב', assertFails((() => { const b = writeBatch(C); b.set(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'A', at: serverTimestamp() }); b.update(doc(C, 'bizPublic', 'X'), { likesCount: increment(1) }); return b.commit(); })()));
  await check('at שאינו זמן השרת', assertFails((() => { const b = writeBatch(C); b.set(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'C', at: new Date(0) }); b.update(doc(C, 'bizPublic', 'X'), { likesCount: increment(1) }); return b.commit(); })()));
  await check('שדה זר במסמך הלב', assertFails((() => { const b = writeBatch(C); b.set(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'C', at: serverTimestamp(), x: 1 }); b.update(doc(C, 'bizPublic', 'X'), { likesCount: increment(1) }); return b.commit(); })()));
  await check('ניפוח המונה בלי לב', assertFails(updateDoc(doc(C, 'bizPublic', 'X'), { likesCount: increment(1) })));
  await check('הורדת המונה בלי ביטול לב', assertFails(updateDoc(doc(C, 'bizPublic', 'X'), { likesCount: increment(-1) })));
  await check('מסמך לב בלי להזיז מונה', assertFails(setDoc(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'C', at: serverTimestamp() })));
  await check('+2 עם לב אחד', assertFails((() => { const b = writeBatch(C); b.set(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'C', at: serverTimestamp() }); b.update(doc(C, 'bizPublic', 'X'), { likesCount: increment(2) }); return b.commit(); })()));
  await check('ערך מונה מחושב (קפיצה ל-100)', assertFails((() => { const b = writeBatch(C); b.set(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'C', at: serverTimestamp() }); b.update(doc(C, 'bizPublic', 'X'), { likesCount: 100 }); return b.commit(); })()));
  await check('מונה שאינו מספר שלם', assertFails((() => { const b = writeBatch(C); b.set(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'C', at: serverTimestamp() }); b.update(doc(C, 'bizPublic', 'X'), { likesCount: 2.5 }); return b.commit(); })()));
  await check('לב על X + מונה של Y', assertFails((() => { const b = writeBatch(C); b.set(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'C', at: serverTimestamp() }); b.update(doc(C, 'bizPublic', 'Y'), { likesCount: increment(1) }); return b.commit(); })()));
  await check('לב + שינוי שדה אחר בהעתק הציבורי', assertFails((() => { const b = writeBatch(C); b.set(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'C', at: serverTimestamp() }); b.update(doc(C, 'bizPublic', 'X'), { likesCount: increment(1), name: 'hacked' }); return b.commit(); })()));
  await check('לב + clicks באותו עדכון', assertFails((() => { const b = writeBatch(C); b.set(doc(C, 'bizLikes', 'X', 'likes', 'C'), { uid: 'C', at: serverTimestamp() }); b.update(doc(C, 'bizPublic', 'X'), { likesCount: increment(1), clicks: increment(1) }); return b.commit(); })()));
  await check('עדכון מסמך לב קיים', assertFails(updateDoc(doc(A, 'bizLikes', 'X', 'likes', 'A'), { at: serverTimestamp() })));
  await check('לב ישן (likedBy) במצב v2 נדחה', assertFails(legacyLike(C, 'C')));
  await check('מסמך האב bizLikes/X לא נכתב', assertFails(setDoc(doc(A, 'bizLikes', 'X'), { n: 1 })));
  await check('בעל העסק (טוקן עסק) לא מזיז מונה', assertFails(updateDoc(doc(OWNER, 'bizPublic', 'X'), { likesCount: increment(1) })));
  await check('בעל העסק לא משנה likesCount דרך businesses', assertFails(updateDoc(doc(OWNER, 'businesses', 'X'), { likesCount: 50 })));
  await check('המונה עדיין 2', expect(2));

  console.log('v2 - עסק לא מאושר (אין העתק ציבורי)');
  await check('לב לעסק בלי העתק ציבורי נדחה', assertFails((() => { const b = writeBatch(B); b.set(doc(B, 'bizLikes', 'Z', 'likes', 'B'), { uid: 'B', at: serverTimestamp() }); return b.commit(); })()));
  await raw((d) => setDoc(doc(d, 'bizLikes', 'Z', 'likes', 'B'), { uid: 'B', at: new Date() }));   // לב מלפני שהעסק ירד
  await check('ביטול לב בעסק שירד מאישור - בלי מונה', assertSucceeds(deleteDoc(doc(B, 'bizLikes', 'Z', 'likes', 'B'))));

  console.log('v2 - מקבילות');
  await seed(); await setMode('v2');
  await check('A ו-B במקביל: שניהם עוברים', assertSucceeds(Promise.all([like(A, 'A'), like(B, 'B')])));
  await check('המונה = 2 אחרי מקבילות', expect(2));
  await check('A משני מכשירים במקביל: לב אחד בלבד', (async () => {
    const A2 = env.authenticatedContext('A').firestore();
    await unlike(A, 'A');
    const r = await Promise.allSettled([like(A, 'A'), like(A2, 'A')]);
    const ok = r.filter((x) => x.status === 'fulfilled').length;
    if (ok !== 1) throw new Error('הצליחו ' + ok);
    await expect(2);
  })());

  // ───────────────────────────────────────────────────────────────────────────
  console.log('קריאה - אף אחד לא רואה מי סימן לב חוץ מעצמו');
  await check('אנונימי קורא את bizPublic (המונה)', assertSucceeds(getDoc(doc(anon, 'bizPublic', 'X'))));
  await check('אנונימי לא קורא מסמך לב', assertFails(getDoc(doc(anon, 'bizLikes', 'X', 'likes', 'A'))));
  await check('A קורא את הלב שלו', assertSucceeds(getDoc(doc(A, 'bizLikes', 'X', 'likes', 'A'))));
  await check('A לא קורא את הלב של B', assertFails(getDoc(doc(A, 'bizLikes', 'X', 'likes', 'B'))));
  await check('A לא מונה את הלבבות של X', assertFails(getDocs(collection(A, 'bizLikes', 'X', 'likes'))));
  await check('בעל העסק לא מונה את הלבבות שלו', assertFails(getDocs(collection(OWNER, 'bizLikes', 'X', 'likes'))));
  await check('בעל העסק לא קורא לב בודד', assertFails(getDoc(doc(OWNER, 'bizLikes', 'X', 'likes', 'A'))));
  await check('"מה אהבתי": collectionGroup עם uid==A ע"י A', (async () => {
    const s = await assertSucceeds(getDocs(query(collectionGroup(A, 'likes'), where('uid', '==', 'A'))));
    if (s.size !== 1) throw new Error('size=' + s.size);
  })());
  await check('collectionGroup בלי סינון נדחה', assertFails(getDocs(collectionGroup(A, 'likes'))));
  await check('collectionGroup עם uid==B ע"י A נדחה', assertFails(getDocs(query(collectionGroup(A, 'likes'), where('uid', '==', 'B')))));
  await check('collectionGroup אנונימי נדחה', assertFails(getDocs(query(collectionGroup(anon, 'likes'), where('uid', '==', 'A')))));
  await check('מנהל מונה את הלבבות של X', assertSucceeds(getDocs(collection(ADM, 'bizLikes', 'X', 'likes'))));
  await check('מנהל - collectionGroup', assertSucceeds(getDocs(collectionGroup(ADM, 'likes'))));
  // לבבות שנשמרו בלי זהות (bizLikes/{bizId}.retainedLikes) - רק השרת
  await check('retained: חבר לא קורא', assertFails(getDoc(doc(A, 'bizLikes', 'X'))));
  await check('retained: בעל העסק לא קורא', assertFails(getDoc(doc(OWNER, 'bizLikes', 'X'))));
  await check('retained: אנונימי לא קורא', assertFails(getDoc(doc(anon, 'bizLikes', 'X'))));
  await check('retained: חבר לא כותב', assertFails(setDoc(doc(A, 'bizLikes', 'X'), { retainedLikes: 99 })));
  await check('retained: בעל העסק לא מנפח', assertFails(setDoc(doc(OWNER, 'bizLikes', 'X'), { retainedLikes: 99 }, { merge: true })));
  await check('retained: גם מנהל מהדפדפן לא כותב', assertFails(setDoc(doc(ADM, 'bizLikes', 'X'), { retainedLikes: 99 })));
  await check('retained: לא מוחקים', assertFails(deleteDoc(doc(ADM, 'bizLikes', 'X'))));

  // ───────────────────────────────────────────────────────────────────────────
  console.log('המתג עצמו');
  await seed();
  const sw = (db, mode, reachedV2, extra = {}) => setDoc(doc(db, 'settings', 'likesMode'), { mode, reachedV2, by: 'ADM', at: serverTimestamp(), reason: 'בדיקה', ...extra });
  await check('אנונימי קורא את המתג', assertSucceeds(getDoc(doc(anon, 'settings', 'likesMode'))));
  await check('חבר רגיל לא כותב מתג', assertFails(setDoc(doc(A, 'settings', 'likesMode'), { mode: 'v2', reachedV2: true, by: 'A', at: serverTimestamp(), reason: 'x' })));
  await check('מנהל: legacy', assertSucceeds(sw(ADM, 'legacy', false)));
  await check('מנהל: freeze', assertSucceeds(sw(ADM, 'freeze', false)));
  await check('מנהל: חזרה ל-legacy לפני v2 מותרת', assertSucceeds(sw(ADM, 'legacy', false)));
  await check('מנהל בלי סיבה נדחה', assertFails(sw(ADM, 'freeze', false, { reason: '' })));
  await check('מנהל בשם אחר נדחה', assertFails(sw(ADM, 'freeze', false, { by: 'A' })));
  await check('מנהל עם זמן מזויף נדחה', assertFails(sw(ADM, 'freeze', false, { at: new Date(0) })));
  await check('מנהל עם שדה זר נדחה', assertFails(sw(ADM, 'freeze', false, { x: 1 })));
  await check('ערך לא מוכר נדחה', assertFails(sw(ADM, 'bogus', false)));
  await check('v2 בלי reachedV2 נדחה', assertFails(sw(ADM, 'v2', false)));
  await check('reachedV2 לא נדלק ב-legacy', assertFails(sw(ADM, 'legacy', true)));
  await check('reachedV2 לא נדלק ב-paused לפני האל-חזור', assertFails(sw(ADM, 'paused', true)));
  await check('reachedV2 שאינו בוליאני נדחה', assertFails(sw(ADM, 'freeze', 'yes')));
  await check('נקודת אל-חזור ב-freeze (לפני הסרת החשיפה)', assertSucceeds(sw(ADM, 'freeze', true)));
  await check('אחרי נקודת האל-חזור ב-freeze: legacy נדחה', assertFails(sw(ADM, 'legacy', false)));
  await check('אחרי נקודת האל-חזור ב-freeze: כיבוי reachedV2 נדחה', assertFails(sw(ADM, 'freeze', false)));
  await check('אחרי נקודת האל-חזור: paused מותר', assertSucceeds(sw(ADM, 'paused', true)));
  await check('מנהל: v2', assertSucceeds(sw(ADM, 'v2', true)));
  await check('אחרי v2: חזרה ל-legacy נדחית', assertFails(sw(ADM, 'legacy', true)));
  await check('אחרי v2: legacy עם reachedV2=false נדחה', assertFails(sw(ADM, 'legacy', false)));
  await check('אחרי v2: paused מותר', assertSucceeds(sw(ADM, 'paused', true)));
  await check('אחרי v2: paused עם reachedV2=false נדחה', assertFails(sw(ADM, 'paused', false)));
  await check('אחרי v2: freeze מותר', assertSucceeds(sw(ADM, 'freeze', true)));
  await check('אחרי v2: legacy מ-freeze נדחה', assertFails(sw(ADM, 'legacy', true)));
  await check('מחיקת המתג נדחית', assertFails(deleteDoc(doc(ADM, 'settings', 'likesMode'))));
  await check('שאר מסמכי settings עדיין למנהל', assertSucceeds(setDoc(doc(ADM, 'settings', 'messageTemplates'), { a: 1 })));

  await env.cleanup();
  console.log(`\n${fail ? '❌' : '✅'} ${pass} עברו, ${fail} נכשלו`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
