// בדיקת §944 - שדות הכרטיסים (yc/rc) במסמך הניחוש. פורט לפי RULES_PORT (ברירת מחדל 8080)
const fs = require('fs');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, setDoc, serverTimestamp, Timestamp } = require('firebase/firestore');
const RULES = require('path').join(__dirname, '..', 'firestore.rules');
let pass = 0, fail = 0;
const check = async (n, p) => { try { await p; pass++; console.log('  ✓ ' + n); } catch (e) { fail++; console.log('  ✗ ' + n + '  →  ' + String(e.message).slice(0, 140)); } };
(async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: +(process.env.RULES_PORT || 8080) } });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => { const d = c.firestore();
    await setDoc(doc(d, 'settings/predictions'), { enabled: true, testersOnly: false });
    await setDoc(doc(d, 'members/u1'), { status: 'approved' });
    await setDoc(doc(d, 'predMatches/M'), { status: 'open', lockAt: Timestamp.fromMillis(Date.now() + 864e5) }); });
  const db = env.authenticatedContext('u1').firestore(), w = (x) => setDoc(doc(db, 'predictions/M_u1'), { uid: 'u1', matchId: 'M', m: 0, o: 0, dir: 'D', updatedAt: serverTimestamp(), ...x });
  await check('בלי כרטיסים - עובר (ניחוש כמו היום)', assertSucceeds(w({})));
  await check('§954 צהובים m/d/o ושחקן - עובר', Promise.all([assertSucceeds(w({ yc: 'm', ycp: 'NONE' })), assertSucceeds(w({ yc: 'd', ycp: 'דור פרץ', sub1: 'דור פרץ', bonusQ: '7' }))]));
  await check('ערך אחר - נחסם', Promise.all([assertFails(w({ yc: 'n' })), assertFails(w({ ycp: '' })), assertFails(w({ ycp: 'x'.repeat(61) })), assertFails(w({ rc: 'n' })), assertFails(w({ yc: 'x' }))]));
  await check('המבנה הישן (מספרים) - נחסם', Promise.all([assertFails(w({ yc: { m: 2, o: 3 } })), assertFails(w({ ycp: 3 }))]));
  await env.cleanup(); console.log(fail ? `❌ ${pass}/${pass + fail}` : `✅ ${pass}/${pass}`); process.exit(fail ? 1 : 0);
})();
