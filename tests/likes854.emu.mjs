// בדיקת §854 - קוד הוורקר האמיתי (worker/src/likesv2.js + syncBizPublic) מול אמולטור Firestore,
// יחד עם לקוחות אמיתיים (SDK + firestore.rules) שכותבים במקביל. מזהים מומצאים בלבד.
// הרצה: cd tests && npm run test:likes854
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { syncLikesFromLegacy, verifyLikes, removePublicLikedBy, reconcileLikes, deleteMemberLikes, setLikesMode, countLikes } from '../worker/src/likesv2.js';
import { syncBizPublic } from '../worker/src/bizpublic.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(process.env.NODE_PATH || path.join(here, 'node_modules'), 'x.js'));
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, getDocs, collection, writeBatch, increment, serverTimestamp, arrayUnion, arrayRemove, updateDoc, deleteDoc, deleteField } = require('firebase/firestore');

const PROJECT = 'demo-yellowzone';
const kvStore = new Map();
const env = {
  FIREBASE_PROJECT_ID: PROJECT,
  FIRESTORE_BASE_URL: `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`,
  RATE_LIMIT_KV: { get: async (k, type) => { const v = kvStore.get(k); return v == null ? null : (type === 'json' ? JSON.parse(v) : v); }, put: async (k, v) => { kvStore.set(k, v); } },
};
const T = 'owner';
async function syncAll() { for (let i = 0; i < 40; i++) { const r = await syncBizPublic(env, T, { full: true }); if (!r.pending) return r; } throw new Error('sync never drained'); }   // האמולטור: Bearer owner עוקף חוקים (כמו service account)

let pass = 0, fail = 0;
async function check(name, fn) {
  try {
    const r = await Promise.race([fn(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 180s')), 180000))]);
    if (r === false) throw new Error('false'); pass++; console.log('  ✓ ' + name);
  }
  catch (e) { fail++; console.log('  ✗ ' + name + '  →  ' + String(e && e.message).slice(0, 200)); }
}
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what || ''} ${JSON.stringify(a)} != ${JSON.stringify(b)}`); return true; };
const throwsWith = async (p, re) => { try { await p; } catch (e) { if (re.test(String(e.message))) return true; throw new Error('wrong error: ' + e.message); } throw new Error('did not throw'); };

const rules = fs.readFileSync(path.join(here, '..', 'firestore.rules'), 'utf8');
const tenv = await initializeTestEnvironment({ projectId: PROJECT, firestore: { rules, host: '127.0.0.1', port: 8080 } });
const raw = async (fn) => tenv.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
const read = async (p) => { let v; await raw(async (d) => { const s = await getDoc(doc(d, ...p.split('/'))); v = s.exists() ? s.data() : null; }); return v; };
const mode = (m, reachedV2 = m === 'v2') => raw((d) => setDoc(doc(d, 'settings', 'likesMode'), { mode: m, reachedV2, by: 'seed', at: new Date(), reason: 'seed' }));
const client = (uid) => tenv.authenticatedContext(uid).firestore();
const like = (uid, biz) => { const db = client(uid); const b = writeBatch(db); b.set(doc(db, 'bizLikes', biz, 'likes', uid), { uid, at: serverTimestamp() }); b.update(doc(db, 'bizPublic', biz), { likesCount: increment(1) }); return b.commit(); };
const unlike = (uid, biz) => { const db = client(uid); const b = writeBatch(db); b.delete(doc(db, 'bizLikes', biz, 'likes', uid)); b.update(doc(db, 'bizPublic', biz), { likesCount: increment(-1) }); return b.commit(); };
const legacyToggle = (uid, biz, on) => { const db = client(uid); const ch = { likedBy: on ? arrayUnion(uid) : arrayRemove(uid) }; const b = writeBatch(db); b.update(doc(db, 'businesses', biz), ch); b.update(doc(db, 'bizPublic', biz), ch); return b.commit(); };

// נפח מייצג (לפי ספירה מהייצור 6.12): 186 עסקים, ~1150 לבבות, עד 49 לעסק, ~300 אוהדים
const NB = 186, NU = 300;
const uidOf = (i) => 'u' + String(i).padStart(5, '0') + 'xxxxxxxxxxxxxxx';
async function seedVolume() {
  await tenv.clearFirestore(); kvStore.clear();
  let total = 0;
  await raw(async (d) => {
    for (let i = 0; i < NU; i++) await setDoc(doc(d, 'members', uidOf(i)), { status: 'approved' });
    for (let b = 0; b < NB; b++) {
      const n = b === 0 ? 49 : (b * 7) % 12;     // עסק אחד "כבד", השאר 0-11
      const likedBy = [...new Set(Array.from({ length: n }, (_, k) => uidOf((b * 13 + k * 17) % NU)))];
      total += likedBy.length;
      const f = { status: b < NB - 3 ? 'approved' : 'pending', name: 'biz' + b, website: 'https://x' + b, likedBy, clicks: b };
      await setDoc(doc(d, 'businesses', 'B' + b), f);
      if (f.status === 'approved') await setDoc(doc(d, 'bizPublic', 'B' + b), { status: 'approved', name: f.name, website: f.website, likedBy, clicks: b });
    }
  });
  seedVolume.total = total;
}

console.log('המתג');
await seedVolume(); await mode('legacy');
await check('setLikesMode: v2 נדחה לפני הסרת החשיפה', () => throwsWith(setLikesMode(env, T, 'v2', 'בדיקה'), /refused v2: public likedBy not removed/));
await check('setLikesMode: lockNoReturn רק ב-freeze', () => throwsWith(setLikesMode(env, T, 'paused', 'x', { lockNoReturn: true }), /only in freeze/));
await check('setLikesMode: לפני האל-חזור freeze->legacy מותר', async () => { await setLikesMode(env, T, 'freeze', 'x'); return eq(await setLikesMode(env, T, 'legacy', 'x'), { mode: 'legacy', reachedV2: false }); });
await check('setLikesMode: v2 אחרי מיגרציה מלאה', async () => {
  await setLikesMode(env, T, 'freeze', 'x'); await syncLikesFromLegacy(env, T, { dryRun: false }); await removePublicLikedBy(env, T);
  return eq((await setLikesMode(env, T, 'v2', 'בדיקה')).reachedV2, true);
});
await check('setLikesMode: אחרי v2 אין legacy', () => throwsWith(setLikesMode(env, T, 'legacy', 'x'), /no way back/));
await check('setLikesMode: paused שומר reachedV2', async () => eq(await setLikesMode(env, T, 'paused', 'x'), { mode: 'paused', reachedV2: true }));
await check('setLikesMode בלי סיבה נדחה', () => throwsWith(setLikesMode(env, T, 'freeze', ''), /reason/));

console.log('syncBizPublic - לא דורס מונים');
await seedVolume(); await mode('legacy');
await raw(async (d) => {
  await updateDoc(doc(d, 'bizPublic', 'B1'), { likesCount: 7, clicks: 999 });
  await updateDoc(doc(d, 'businesses', 'B1'), { name: 'שם חדש', website: deleteField() });
});
await syncBizPublic(env, T, { force: true, full: true });
await check('שדה ציבורי מתעדכן', async () => eq((await read('bizPublic/B1')).name, 'שם חדש'));
await check('שדה ציבורי שנמחק מהמקור נמחק גם בהעתק', async () => eq('website' in (await read('bizPublic/B1')), false));
await check('likesCount לא נדרס', async () => eq((await read('bizPublic/B1')).likesCount, 7));
await check('clicks לא נדרס', async () => eq((await read('bizPublic/B1')).clicks, 999));
await check('likedBy של הלקוח לא נדרס בסנכרון (legacy)', async () => eq((await read('bizPublic/B1')).likedBy.length, (await read('businesses/B1')).likedBy.length));
await check('לב legacy בזמן סנכרון לא הולך לאיבוד', async () => {
  await raw((d) => updateDoc(doc(d, 'businesses', 'B2'), { name: 'שינוי שמחייב כתיבה' }));
  const before = (await read('bizPublic/B2')).likedBy.length;
  const uid = uidOf(299);
  await Promise.all([syncBizPublic(env, T, { force: true, full: true }), legacyToggle(uid, 'B2', true)]);
  const p = await read('bizPublic/B2');
  return eq(p.likedBy.includes(uid) && p.likedBy.length === before + 1, true, 'likedBy');
});
await check('עסק שחזר לאישור במצב legacy: נוצר עם likedBy מהמקור', async () => {
  await raw((d) => updateDoc(doc(d, 'businesses', 'B' + (NB - 1)), { status: 'approved', likedBy: [uidOf(1), uidOf(2)] }));
  await syncAll();
  const p = await read('bizPublic/B' + (NB - 1));
  return eq([p && p.likedBy.length, p && p.likesCount], [2, 0]);   // likesCount = מסמכי לב (עוד אין); לא נקרא ב-legacy
});
await check('עסק חדש כשהמתג לא legacy: נוצר בלי likedBy', async () => {
  await mode('freeze');
  await raw((d) => updateDoc(doc(d, 'businesses', 'B' + (NB - 2)), { status: 'approved', likedBy: [uidOf(3)] }));
  await syncAll();
  return eq('likedBy' in (await read('bizPublic/B' + (NB - 2))), false);
});

console.log('M2 העתקה מוקדמת + M3 השלמה, על נפח מייצג');
await seedVolume(); await mode('legacy');
await check('ריצה יבשה: לא כותבת כלום, סופרת', async () => {
  const r = await syncLikesFromLegacy(env, T, { dryRun: true });
  return eq([r.created, r.legacyLikes, await countLikes(env, T, 'B0')], [seedVolume.total, seedVolume.total, 0]);
});
let t0 = Date.now();
await check('העתקה מוקדמת (legacy): יוצרת את כל מסמכי הלב', async () => {
  const r = await syncLikesFromLegacy(env, T, { dryRun: false });
  console.log(`      ⏱ ${Date.now() - t0}ms ל-${seedVolume.total} לבבות ב-${NB} עסקים (אמולטור)`);
  return eq([r.created, r.removed, r.tooBig.length], [seedVolume.total, 0, 0]);
});
await check('ריצה שנייה: אידמפוטנטית (0 שינויים)', async () => { const r = await syncLikesFromLegacy(env, T, { dryRun: false }); return eq([r.created, r.removed, r.countFixed], [0, 0, 0]); });
await check('אימות עובר (זהות + ספירה)', async () => { const v = await verifyLikes(env, T); return eq([v.pass, v.ok], [true, NB]); });
await check('הסרה אחרי ההעתקה (legacy) -> מסמך עודף נמחק בהשלמה', async () => {
  const uid = (await read('businesses/B0')).likedBy[0];
  await legacyToggle(uid, 'B0', false);
  const r = await syncLikesFromLegacy(env, T, { dryRun: false, onlyBiz: ['B0'] });
  return eq([r.removed, await countLikes(env, T, 'B0'), (await read('bizPublic/B0')).likesCount], [1, 48, 48]);
});
await check('אימות מזהה אי-התאמה בזהות גם כשהספירה שווה', async () => {
  await raw(async (d) => { const l = (await getDoc(doc(d, 'businesses', 'B3'))).data().likedBy; await deleteDoc(doc(d, 'bizLikes', 'B3', 'likes', l[0])); await setDoc(doc(d, 'bizLikes', 'B3', 'likes', uidOf(298)), { uid: uidOf(298), at: new Date() }); });
  const v = await verifyLikes(env, T);
  return eq([v.pass, v.identityMismatch.includes('B3'), v.countMismatch.includes('B3')], [false, true, false]);
});
await check('הסרת החשיפה נדחית ב-legacy', () => throwsWith(removePublicLikedBy(env, T), /only in freeze/));
await mode('freeze');
await check('הסרת החשיפה נדחית כשהאימות נכשל', () => throwsWith(removePublicLikedBy(env, T), /verification failed/));
await check('freeze: לקוח ישן נכשל (הלב לא נשמר, לא "נעלם")', async () => { try { await legacyToggle(uidOf(5), 'B5', true); } catch (e) { return true; } throw new Error('הצליח'); });
await check('השלמה סופית ב-freeze מתקנת את B3', async () => { const r = await syncLikesFromLegacy(env, T, { dryRun: false }); return eq([r.created, r.removed], [1, 1]); });
t0 = Date.now();
await check('השלמה סופית שנייה: 0 שינויים', async () => { const r = await syncLikesFromLegacy(env, T, { dryRun: false }); console.log(`      ⏱ השלמה סופית ריקה: ${Date.now() - t0}ms`); return eq([r.created, r.removed], [0, 0]); });
await check('מיגרציה שנקטעה באמצע ומופעלת מחדש: מסתיימת תקינה', async () => {
  await raw(async (d) => { for (const b of ['B10', 'B11', 'B12']) for (const u of (await getDoc(doc(d, 'businesses', b))).data().likedBy) await deleteDoc(doc(d, 'bizLikes', b, 'likes', u)); });
  await syncLikesFromLegacy(env, T, { dryRun: false, onlyBiz: ['B10'] });   // "נקטע" אחרי עסק אחד
  await syncLikesFromLegacy(env, T, { dryRun: false });
  return eq((await verifyLikes(env, T)).pass, true);
});
t0 = Date.now();
await check('הסרת החשיפה (freeze, אימות עבר): אף bizPublic עם likedBy', async () => {
  const r = await removePublicLikedBy(env, T);
  console.log(`      ⏱ הסרת החשיפה (כולל אימות): ${Date.now() - t0}ms`);
  return eq([r.remaining.length, (await verifyLikes(env, T)).publicLikedBy.length], [0, 0]);
});
await check('ההסרה נעלה את נקודת האל-חזור כבר ב-freeze (reachedV2 בלי v2)', async () => { const m = await read('settings/likesMode'); return eq([m.mode, m.reachedV2], ['freeze', true]); });
await check('אחרי ההסרה: חזרה ל-legacy נדחית בשרת', () => throwsWith(setLikesMode(env, T, 'legacy', 'x'), /no way back/));
await check('אחרי ההסרה: השלמה מהמערך הפרטי נדחית (לא משחזרים ממקור שהתיישן)', () => throwsWith(syncLikesFromLegacy(env, T, { dryRun: false }), /source of truth/));
await check('אנונימי לא רואה likedBy בשום העתק', async () => {
  const anon = tenv.unauthenticatedContext().firestore();
  const s = await getDocs(collection(anon, 'bizPublic'));
  return eq(s.docs.filter((x) => 'likedBy' in x.data()).length, 0);
});
await check('סנכרון אחרי ההסרה לא מחזיר likedBy', async () => {
  await raw((d) => updateDoc(doc(d, 'businesses', 'B4'), { name: 'עוד שינוי' }));
  await syncBizPublic(env, T, { force: true, full: true });
  return eq((await verifyLikes(env, T)).publicLikedBy.length, 0);
});
await check('מעבר ל-v2 נדחה כשמונה לא תואם ברגע המעבר', async () => {
  const before = (await read('bizPublic/B4')).likesCount;
  await raw((d) => updateDoc(doc(d, 'bizPublic', 'B4'), { likesCount: before + 5 }));
  try { await throwsWith(setLikesMode(env, T, 'v2', 'מעבר'), /refused v2: verification failed \(1 count/); }
  finally { await raw((d) => updateDoc(doc(d, 'bizPublic', 'B4'), { likesCount: before })); }
  return eq((await read('settings/likesMode')).mode, 'freeze');
});
await check('השלמה מ-likedBy נדחית אחרי v2', async () => { await setLikesMode(env, T, 'v2', 'מעבר'); return throwsWith(syncLikesFromLegacy(env, T, { dryRun: false }), /source of truth/); });

console.log('v2 - לקוחות + התאמה במקביל');
await check('לב/ביטול מלקוח אחרי v2 מזיז את המונה', async () => {
  const before = (await read('bizPublic/B6')).likesCount;
  const u = uidOf(297);
  await like(u, 'B6');
  const a = (await read('bizPublic/B6')).likesCount;
  await unlike(u, 'B6');
  return eq([a, (await read('bizPublic/B6')).likesCount], [before + 1, before]);
});
await check('התאמה במצב דיווח: מזהה פער ולא מתקנת', async () => {
  await raw((d) => updateDoc(doc(d, 'bizPublic', 'B7'), { likesCount: 1000 }));
  const r = await reconcileLikes(env, T, { fix: false });
  return eq([r.mismatched.length, r.fixed, (await read('bizPublic/B7')).likesCount], [1, 0, 1000]);
});
await check('התאמה עם תיקון, במקביל ל-20 לבבות של לקוחות על אותו עסק: הכול תואם בסוף', async () => {
  const likers = Array.from({ length: 20 }, (_, i) => uidOf(200 + i));
  await raw(async (d) => { for (const u of likers) await deleteDoc(doc(d, 'bizLikes', 'B7', 'likes', u)); });
  const before = await countLikes(env, T, 'B7');
  const res = await Promise.allSettled([reconcileLikes(env, T, { fix: true }), ...likers.map((u) => like(u, 'B7'))]);
  const okLikes = res.slice(1).filter((x) => x.status === 'fulfilled').length;
  const after = await reconcileLikes(env, T, { fix: false });
  if (after.mismatched.length) throw new Error('נשאר פער ' + JSON.stringify(after.mismatched));
  return eq([await countLikes(env, T, 'B7'), (await read('bizPublic/B7')).likesCount], [before + okLikes, before + okLikes]);
});
await check('עסק יורד מאישור וחוזר: המונה נבנה מחדש ממסמכי הלב', async () => {
  const n = await countLikes(env, T, 'B8');
  await raw((d) => updateDoc(doc(d, 'businesses', 'B8'), { status: 'pending' }));
  await syncAll();
  const gone = await read('bizPublic/B8');
  await raw((d) => updateDoc(doc(d, 'businesses', 'B8'), { status: 'approved' }));
  await syncAll();
  const back = await read('bizPublic/B8');
  return eq([gone, back.likesCount, 'likedBy' in back], [null, n, false]);
});

console.log('מחיקת חשבון - הזהות נמחקת, הלב נשאר בספירה (רמי 7.12)');
const retained = async (b) => ((await read('bizLikes/' + b)) || {}).retainedLikes || 0;
const mineCount = async (u) => { let n = 0; await raw(async (d) => { const { query, where, collectionGroup } = require('firebase/firestore'); n = (await getDocs(query(collectionGroup(d, 'likes'), where('uid', '==', u)))).size; }); return n; };
await check('v2: מסמכי הלב נמחקים, likesCount לא זז, retained+1 - גם בעסק לא מאושר; ריצה חוזרת = 0', async () => {
  const u = uidOf(296);
  await like(u, 'B9');
  const pend = 'B' + (NB - 3);
  await raw((d) => setDoc(doc(d, 'bizLikes', pend, 'likes', u), { uid: u, at: new Date() }));
  const c9 = (await read('bizPublic/B9')).likesCount, r9 = await retained('B9'), rp = await retained(pend), cPend = await countLikes(env, T, pend);
  const mine = await mineCount(u);
  const r1 = await deleteMemberLikes(env, T, u);
  const r2 = await deleteMemberLikes(env, T, u);   // ריצה חוזרת (כאילו נקטע)
  return eq([r1.likeDocs, r2.likeDocs, (await read('bizPublic/B9')).likesCount, await retained('B9'), await retained(pend), await countLikes(env, T, pend), await mineCount(u)],
    [mine, 0, c9, r9 + 1, rp + 1, cPend - 1, 0]);
});
await check('אחרי מחיקה: אימות והתאמה לילית נקיים (מסמכים + retained = מונה)', async () => {
  const v = await verifyLikes(env, T, { expectLegacy: false }); const r = await reconcileLikes(env, T, { fix: false });
  return eq([v.pass, r.mismatched.length], [true, 0]);
});
await check('לב והסרה חדשים בעסק עם retained: המונה זז ב-1 והכול תואם', async () => {
  const c = (await read('bizPublic/B9')).likesCount; const u = uidOf(295);
  await like(u, 'B9'); const a = (await read('bizPublic/B9')).likesCount; await unlike(u, 'B9');
  return eq([a, (await read('bizPublic/B9')).likesCount, (await reconcileLikes(env, T, { fix: false })).mismatched.length], [c + 1, c, 0]);
});
await check('נרשם מחדש (uid חדש) יכול לסמן שוב - נספר מעל ה-retained', async () => {
  const c = (await read('bizPublic/B9')).likesCount; const u = 'reReg' + 'x'.repeat(23);
  await raw((d) => setDoc(doc(d, 'members', u), { status: 'approved' }));
  await like(u, 'B9');
  return eq((await read('bizPublic/B9')).likesCount, c + 1);
});
await check('מחיקה במקביל להתאמה עם תיקון: המונה לא יורד ואין פער', async () => {
  const u = uidOf(294); await like(u, 'B10');
  const c = (await read('bizPublic/B10')).likesCount;
  await Promise.all([deleteMemberLikes(env, T, u), reconcileLikes(env, T, { fix: true, onlyBiz: ['B10'] }), reconcileLikes(env, T, { fix: true, onlyBiz: ['B10'] })]);
  return eq([(await read('bizPublic/B10')).likesCount, (await reconcileLikes(env, T, { fix: false, onlyBiz: ['B10'] })).mismatched.length, (await retained('B10')) > 0], [c, 0, true]);
});
await check('עסק עם retained יורד מאישור וחוזר: המונה כולל את ה-retained', async () => {
  const c = (await read('bizPublic/B9')).likesCount;
  await raw((d) => updateDoc(doc(d, 'businesses', 'B9'), { status: 'pending' })); await syncAll();
  await raw((d) => updateDoc(doc(d, 'businesses', 'B9'), { status: 'approved' })); await syncAll();
  return eq((await read('bizPublic/B9')).likesCount, c);
});
await check('מונה שמור שנעלם: ההתאמה מתריעה ולא מורידה את המונה (גם עם תיקון)', async () => {
  const c = (await read('bizPublic/B9')).likesCount; const r = await retained('B9');
  await raw((d) => deleteDoc(doc(d, 'bizLikes', 'B9')));
  const rec = await reconcileLikes(env, T, { fix: true });
  const g = rec.mismatched.find((x) => x.bizId === 'B9');
  await raw((d) => setDoc(doc(d, 'bizLikes', 'B9'), { retainedLikes: r }));
  return eq([!!(g && g.retainedMissing), (await read('bizPublic/B9')).likesCount], [true, c]);
});

console.log('legacy + מיגרציה עם חשבונות שנמחקו');
await check('legacy: ה-uid מוחלף באסימון אקראי - אותו אסימון בשני המסמכים, האורך לא משתנה, הזהות לא נשארת', async () => {
  await seedVolume(); await mode('legacy');
  const before = await read('businesses/B1'); const u = before.likedBy[0];
  await deleteMemberLikes(env, T, u);
  const a = await read('businesses/B1'), p = await read('bizPublic/B1');
  const tokA = a.likedBy.filter((x) => !before.likedBy.includes(x)), tokP = p.likedBy.filter((x) => !before.likedBy.includes(x));
  return eq([a.likedBy.length, p.likedBy.length, JSON.stringify(a).includes(u), JSON.stringify(p).includes(u), tokA.length, tokA[0] === tokP[0], /^anon_[0-9a-f]{24}$/.test(tokA[0])],
    [before.likedBy.length, before.likedBy.length, false, false, 1, true, true]);
});
await check('אסימון שונה לכל עסק: אי אפשר לקשר בין העסקים שאותו חשבון אהב', async () => {
  let u = null; await raw(async (d) => { const cnt = new Map(); (await getDocs(collection(d, 'businesses'))).forEach((x) => (x.data().likedBy || []).forEach((v) => { if (!v.startsWith('anon_')) cnt.set(v, (cnt.get(v) || 0) + 1); })); u = [...cnt].find(([, n]) => n >= 3)[0]; });
  const before = new Set(); await raw(async (d) => { (await getDocs(collection(d, 'businesses'))).forEach((x) => (x.data().likedBy || []).forEach((v) => v.startsWith('anon_') && before.add(v))); });
  await deleteMemberLikes(env, T, u);
  const toks = []; await raw(async (d) => { (await getDocs(collection(d, 'businesses'))).forEach((x) => (x.data().likedBy || []).forEach((v) => { if (v.startsWith('anon_') && !before.has(v)) toks.push(v); })); });
  return eq([toks.length >= 3, new Set(toks).size === toks.length], [true, true]);
});
await check('יתום ב-likedBy (uid בלי רשומת חבר) + אסימון: לא מקבלים מסמך, נספרים ב-retained, והיתום הופך לאסימון', async () => {
  const orphan = 'oldAdmin' + 'z'.repeat(20);
  await raw(async (d) => { for (const b of ['B2', 'B3']) for (const c of ['businesses', 'bizPublic']) await updateDoc(doc(d, c, b), { likedBy: arrayUnion(orphan) }); });
  const lens = { B1: (await read('businesses/B1')).likedBy.length, B2: (await read('businesses/B2')).likedBy.length };
  let tokens = 0; await raw(async (d) => { (await getDocs(collection(d, 'businesses'))).forEach((x) => { tokens += (x.data().likedBy || []).filter((u) => u.startsWith('anon_')).length; }); });
  syncLikesFromLegacy.expRetained = tokens + 2;   // החשבון שנמחק סימן כמה עסקים + היתום בשני עסקים
  const r = await syncLikesFromLegacy(env, T, { dryRun: false });
  const b2 = await read('businesses/B2'), p2 = await read('bizPublic/B2');
  return eq([r.retained, r.anonymized, await retained('B1'), await retained('B2'), (await read('bizPublic/B1')).likesCount, p2.likesCount, JSON.stringify(b2).includes(orphan), JSON.stringify(p2).includes(orphan), b2.likedBy.length, await read(`bizLikes/B2/likes/${orphan}`)],
    [syncLikesFromLegacy.expRetained, 2, 1, 1, lens.B1, lens.B2, false, false, lens.B2, null]);
});
await check('השלמה חוזרת לא מכפילה את הלבבות השמורים', async () => {
  const r = await syncLikesFromLegacy(env, T, { dryRun: false });
  return eq([r.created, r.removed, r.countFixed, r.anonymized, r.retained, await retained('B2')], [0, 0, 0, 0, syncLikesFromLegacy.expRetained, 1]);
});
await check('כל הלבבות נשמרים במיגרציה: סכום אורכי likedBy == מסמכים + retained', async () => {
  const biz = []; await raw(async (d) => { (await getDocs(collection(d, 'businesses'))).forEach((x) => biz.push((x.data().likedBy || []).length)); });
  const v = await verifyLikes(env, T, { expectLegacy: true });
  return eq([v.pass, v.totalLikes], [true, biz.reduce((a, b) => a + b, 0)]);
});
await check('מחיקה ב-freeze לפני האל-חזור (אחרי העתקה מוקדמת): ההשלמה הסופית עקבית והמונה לא יורד', async () => {
  await mode('freeze');
  const u = (await read('businesses/B4')).likedBy.find((x) => !x.startsWith('anon_'));
  const c = (await read('bizPublic/B4')).likesCount;
  await deleteMemberLikes(env, T, u);
  const mid = await verifyLikes(env, T, { expectLegacy: true });
  await syncLikesFromLegacy(env, T, { dryRun: false });
  const v = await verifyLikes(env, T, { expectLegacy: true });
  return eq([mid.pass, v.pass, (await read('bizPublic/B4')).likesCount], [true, true, c]);
});
await check('אחרי ההסרה (אל-חזור) ו-v2: retained לא מחושב מחדש מ-likedBy, והמספרים זהים', async () => {
  const before = (await verifyLikes(env, T, { expectLegacy: true })).totalLikes;
  await removePublicLikedBy(env, T); await setLikesMode(env, T, 'v2', 'מעבר');
  const v = await verifyLikes(env, T, { expectLegacy: false });
  return eq([v.pass, v.totalLikes, await throwsWith(syncLikesFromLegacy(env, T, { dryRun: false }), /source of truth/)], [true, before, true]);
});

await tenv.cleanup();
console.log(`\n${fail ? '❌' : '✅'} ${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
