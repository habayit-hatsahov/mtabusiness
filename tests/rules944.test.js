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
  await check('צהובים ואדומים תקינים - עובר', assertSucceeds(w({ yc: { m: 2, o: 3 }, rc: { m: 0, o: 1 } })));
  await check('0:0 בכרטיסים - עובר', assertSucceeds(w({ yc: { m: 0, o: 0 }, rc: { m: 0, o: 0 } })));
  await check('חסר צד - נחסם', assertFails(w({ yc: { m: 2 } })));
  await check('שדה נוסף - נחסם', assertFails(w({ yc: { m: 2, o: 1, x: 1 } })));
  await check('שבר / מחרוזת / שלילי - נחסם', Promise.all([assertFails(w({ rc: { m: 1.5, o: 0 } })), assertFails(w({ rc: { m: '1', o: 0 } })), assertFails(w({ yc: { m: -1, o: 0 } }))]));
  await check('יותר מ-15 - נחסם', assertFails(w({ yc: { m: 16, o: 0 } })));
  await check('לא מפה - נחסם', assertFails(w({ yc: 3 })));
  await env.cleanup(); console.log(fail ? `❌ ${pass}/${pass + fail}` : `✅ ${pass}/${pass}`); process.exit(fail ? 1 : 0);
})();
