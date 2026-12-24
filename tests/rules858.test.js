// בדיקת §858 - הרשמה מגיל 13 בחוקים: מתחת ל-13 נחסם; תאריך חסר עובר (בעל עסק, דף ישן ששמור במכשיר).
const fs = require('fs');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, setDoc, updateDoc, serverTimestamp, deleteField } = require('firebase/firestore');
const RULES = require('path').join(__dirname, '..', 'firestore.rules');
let pass = 0, fail = 0;
const check = async (n, p) => { try { await p; pass++; console.log('  ✓ ' + n); } catch (e) { fail++; console.log('  ✗ ' + n + '  →  ' + String(e.message).slice(0, 140)); } };
// נולד לפני n שנים, בהיסט של d ימים (שעון ישראל בקירוב, כמו בחוקים)
const born = (n, d = 0) => { const t = new Date(Date.now() + 3 * 36e5 + d * 864e5).toISOString().slice(0, 10); return (+t.slice(0, 4) - n) + t.slice(4); };
(async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: 8080 } });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), 'members/old11'), { status: 'approved', firstName: 'קיים', birthDate: born(11) }));
  const anon = env.unauthenticatedContext().firestore(); let i = 0;
  const reg = (x) => setDoc(doc(anon, 'members/new' + i++), { status: 'pending', firstName: 'בדיקה', lastName: 'א', phone: '0500000000', email: 'a@x.co', ...x });
  await check('בן 13 היום - עובר', assertSucceeds(reg({ birthDate: born(13), parentOk: true })));
  await check('בן 13 מחר - נחסם', assertFails(reg({ birthDate: born(13, 1), parentOk: true })));
  await check('בן 5 - נחסם', assertFails(reg({ birthDate: born(5) })));
  await check('תאריך עתידי - נחסם', assertFails(reg({ birthDate: born(0, 5) })));
  await check('מבוגר - עובר', assertSucceeds(reg({ birthDate: '1980-02-29' })));
  await check('דף ישן בלי תאריך - עובר', assertSucceeds(reg({})));
  await check('דף ישן עם תאריך ריק - עובר', assertSucceeds(reg({ birthDate: '' })));
  await check('תאריך null - עובר', assertSucceeds(reg({ birthDate: null })));
  // §1030 - אישור הורה ובעל עסק מגיל 18
  await check('בן 13 בלי אישור הורה - נחסם', assertFails(reg({ birthDate: born(13) })));
  await check('בן 17 בלי אישור הורה - נחסם', assertFails(reg({ birthDate: born(18, 1) })));
  await check('בן 17 עם parentOk false - נחסם', assertFails(reg({ birthDate: born(17), parentOk: false })));
  await check('בן 17 עם אישור הורה - עובר', assertSucceeds(reg({ birthDate: born(17), parentOk: true })));
  await check('בן 18 היום בלי אישור - עובר', assertSucceeds(reg({ birthDate: born(18) })));
  await check('בעל עסק בן 17, גם עם אישור הורה - נחסם', assertFails(reg({ birthDate: born(17), parentOk: true, isBusinessOwner: true })));
  await check('בעל עסק בן 18 - עובר', assertSucceeds(reg({ birthDate: born(18), isBusinessOwner: true })));
  await check('בעל עסק בלי תאריך (דף ישן) - עובר', assertSucceeds(reg({ birthDate: null, isBusinessOwner: true })));
  const self = env.authenticatedContext('old11', { role: 'member' }).firestore();
  await check('חבר קיים מתחת ל-13 לא נחסם מעדכון הפרטים שלו', assertSucceeds(updateDoc(doc(self, 'members/old11'), { birthDate: '1990-01-01' })));
  // §1030 - השלמת אישור הורה בדף הבית
  await env.withSecurityRulesDisabled(async (c) => { for (const id of ['teen', 'teen2']) await setDoc(doc(c.firestore(), 'members/' + id), { status: 'approved', firstName: 'נער', birthDate: born(15) }); });
  const teen = env.authenticatedContext('teen', { role: 'member' }).firestore(), T = doc(teen, 'members/teen');
  await check('אישור עם תאריך מומצא - נחסם', assertFails(updateDoc(T, { parentOk: true, parentOkAt: new Date(2020, 1, 1) })));
  await check('אישור בלי תאריך - נחסם', assertFails(updateDoc(T, { parentOk: true })));
  await check('parentOk false - נחסם', assertFails(updateDoc(T, { parentOk: false, parentOkAt: serverTimestamp() })));
  await check('חבר מוסיף אישור הורה לעצמו - עובר', assertSucceeds(updateDoc(T, { parentOk: true, parentOkAt: serverTimestamp() })));
  await check('ביטול האישור - נחסם', assertFails(updateDoc(T, { parentOk: deleteField(), parentOkAt: deleteField() })));
  await check('אישור לחבר אחר - נחסם', assertFails(updateDoc(doc(teen, 'members/teen2'), { parentOk: true, parentOkAt: serverTimestamp() })));
  await check('אחרי האישור עדכון רגיל עדיין עובד', assertSucceeds(updateDoc(T, { phone: '0500000009' })));
  await env.cleanup(); console.log(fail ? `❌ ${pass}/${pass + fail}` : `✅ ${pass}/${pass}`); process.exit(fail ? 1 : 0);
})();
