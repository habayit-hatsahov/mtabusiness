// §1014 - מחיקת חבר על ידי מנהל מנקה מה שמחיקה עצמית מנקה (/admin-member-cleanup), וקודי הקופון רק לחבר מאושר.
// הוורקר האמיתי והחוקים האמיתיים מול אמולטור Firestore. מזהים ופרטים מומצאים.
// הרצה: node tests/all.mjs cleanup1014
import fs from 'node:fs';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateKeyPair, exportPKCS8 } from 'jose';
import worker from '../worker/src/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(process.env.NODE_PATH || path.join(here, 'node_modules'), 'x.js'));
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, getDocs, collection, updateDoc } = require('firebase/firestore');
const PROJECT = 'demo-yellowzone';
let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
const rule = async (n, p) => { try { await p; check(n, true); } catch (e) { check(n, false, String(e.message)); } };

const real = globalThis.fetch;
let authDeleted = [], authMode = 'ok';
const J = (o, status = 200) => Promise.resolve(new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } }));
globalThis.fetch = (url, o = {}) => {
  const u = new URL(typeof url === 'string' ? url : url.url || String(url));
  if (u.hostname === 'oauth2.googleapis.com') return J({ access_token: 'idt', expires_in: 3600 });
  if (u.hostname === 'identitytoolkit.googleapis.com') {
    const b = JSON.parse(o.body);
    if (u.pathname.endsWith('/projects/' + PROJECT + '/accounts:delete')) {
      if (authMode === 'missing') return J({ error: { message: 'USER_NOT_FOUND' } }, 400);
      if (authMode === 'fail') return J({ error: { message: 'PERMISSION_DENIED' } }, 403);
      authDeleted.push([b.localId, o.headers.Authorization]); return J({});
    }
    return b.idToken === 'BAD' ? J({}, 400) : J({ users: [{ localId: b.idToken }] });
  }
  if (u.hostname === 'firestore.googleapis.com') return real('http://127.0.0.1:8080' + u.pathname + u.search, { ...o, headers: { ...o.headers, Authorization: 'Bearer owner' } });
  return real(url, o);
};
const { privateKey } = await generateKeyPair('RS256', { extractable: true });
const kv = new Map();
const env = { FIREBASE_PROJECT_ID: PROJECT, FIREBASE_WEB_API_KEY: 'k', ALLOWED_ORIGIN: 'https://yellowzone.co.il',
  FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({ private_key: await exportPKCS8(privateKey), client_email: 'sa@p.iam.gserviceaccount.com' }),
  RATE_LIMIT_KV: { get: async (k) => /token/i.test(k) ? { token: 'owner', exp: Math.floor(Date.now() / 1000) + 3600 } : kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); }, delete: async (k) => { kv.delete(k); }, list: async () => ({ keys: [] }) } };
const post = async (b, p = '/admin-member-cleanup') => (await worker.fetch(new Request('https://api.yellowzone.co.il' + p, { method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://yellowzone.co.il' }, body: JSON.stringify(b) }), env, { waitUntil() {}, passThroughOnException() {} })).json();

const tenv = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync(path.join(here, '..', 'firestore.rules'), 'utf8') } });
const raw = async (fn) => { let v; await tenv.withSecurityRulesDisabled(async (c) => { v = await fn(c.firestore()); }); return v; };
const read = (p) => raw(async (d) => (await getDoc(doc(d, ...p.split('/')))).data());
const put = (o) => raw(async (d) => { for (const [p, v] of Object.entries(o)) await setDoc(doc(d, ...p.split('/')), v); });
const footprint = (u) => ({
  [`bizLikes/bizA/likes/${u}`]: { uid: u, at: new Date() },
  [`gameProfiles/${u}`]: { displayName: 'שם', leagueIds: [] }, [`predictions/m1_${u}`]: { uid: u, matchId: 'm1' }, [`predScores/m1_${u}`]: { uid: u, matchId: 'm1' },
  [`quizProfiles/${u}`]: { name: 'שם' }, [`quizAttempts/q1_${u}`]: { uid: u }, [`quizResults/q1_${u}`]: { uid: u }, [`quizMe/s_${u}`]: { uid: u },
  [`podcastFans/${u}`]: { follow: ['p'] }, [`podcastPlays/x_${u}`]: { who: u }, [`podcastActs/y_${u}`]: { who: u },
});
const left = async (u) => { const out = []; for (const p of Object.keys(footprint(u))) if (await read(p)) out.push(p); return out; };
await put({
  'members/admin1': { status: 'approved', isAdmin: true }, 'members/plain': { status: 'approved' },
  'members/other0001': { status: 'approved' }, 'businesses/bizA': { status: 'approved', name: 'א' }, 'bizPublic/bizA': { name: 'א', likesCount: 2 },
  ...footprint('gone00001'), ...footprint('other0001'), ...footprint('alive0001'), ...footprint('night0001'), ...footprint('back00001'),
  'members/alive0001': { status: 'approved' }, 'members/back00001': { status: 'approved' },
  'deletionLog/L1': { collectionName: 'members', docId: 'gone00001', data: { status: 'approved' }, cleanup: 'pending', state: 'deleted', deletedAt: new Date() },
  'deletionLog/L2': { collectionName: 'members', docId: 'alive0001', data: {}, cleanup: 'pending', state: 'attempted', deletedAt: new Date() },
  'deletionLog/L3': { collectionName: 'businesses', docId: 'bizA', data: {}, state: 'deleted', deletedAt: new Date() },
});

console.log('הרשאות');
check('בלי כניסה', (await post({ idToken: 'BAD', logId: 'L1' })).error === 'not_admin');
check('חבר רגיל לא יכול', (await post({ idToken: 'plain', logId: 'L1' })).error === 'not_admin' && (await left('gone00001')).length === 11);
check('רשומת יומן שלא קיימת / של עסק', (await post({ idToken: 'admin1', logId: 'nope' })).error === 'log_not_found' && (await post({ idToken: 'admin1', logId: 'L3' })).error === 'not_member_deletion');

console.log('ניקוי');
let r = await post({ idToken: 'admin1', logId: 'L1' });
check('הכל נוקה', r.ok && r.cleanup === 'done' && (await left('gone00001')).length === 0, [r, await left('gone00001')]);
check('חשבון הכניסה נמחק, עם הרשאת השרת', authDeleted.length === 1 && authDeleted[0][0] === 'gone00001' && authDeleted[0][1] === 'Bearer idt', authDeleted);
check('הלב נשאר בספירה של העסק', (await read('bizPublic/bizA')).likesCount === 2);
check('חבר אחר לא נפגע', (await left('other0001')).length === 11);
let L = await read('deletionLog/L1');
check('נרשם ביומן', L.cleanup === 'done' && L.adminAppleRevoke === 'not_apple' && !!L.cleanupAt && L.data.status === 'approved', L);
authMode = 'missing'; r = await post({ idToken: 'admin1', logId: 'L1' }, '/admin-apple-revoke');
check('פעם שנייה, גם בכתובת הישנה - בלי שגיאה', r.cleanup === 'done' && r.result === 'not_apple', r);
r = await post({ idToken: 'admin1', logId: 'L2' });
check('הרשומה עוד קיימת - לא נוגעים בכלום', r.cleanup === 'member_exists' && (await left('alive0001')).length === 11, r);

console.log('הריצה הלילית');
await put({ 'deletionLog/N1': { collectionName: 'members', docId: 'night0001', data: {}, cleanup: 'pending', state: 'deleted', deletedAt: new Date() },
  'deletionLog/N2': { collectionName: 'members', docId: 'back00001', data: {}, cleanup: 'partial:quiz', state: 'restored', deletedAt: new Date() } });
const night = async () => { const w = []; await worker.scheduled({ scheduledTime: Date.UTC(2027, 0, 5, 1, 17), cron: '* * * * *' }, env, { waitUntil: (p) => w.push(p) }); await Promise.allSettled(w); };
authMode = 'fail'; await night();
check('חשבון הכניסה נכשל - נרשם מה חסר, והשאר נוקה', (await read('deletionLog/N1')).cleanup === 'partial:login' && (await left('night0001')).length === 0, await read('deletionLog/N1'));
check('חבר ששוחזר לא נפגע', (await left('back00001')).length === 11 && (await read('deletionLog/N2')).cleanup === 'member_exists');
authMode = 'ok'; await night();
check('בלילה הבא מושלם', (await read('deletionLog/N1')).cleanup === 'done' && authDeleted.at(-1)[0] === 'night0001');

console.log('קודי הקופון');
await put({ 'bizCodes/bizA': { discountCode: 'TEST' }, 'members/rej': { status: 'rejected' }, 'members/pend': { status: 'pending' }, 'members/nostatus': { firstName: 'א' }, 'members/admin2': { status: 'pending', isAdmin: true } });
const as = (u, c = { role: 'member' }) => tenv.authenticatedContext(u, c).firestore();
const codes = (d) => getDocs(collection(d, 'bizCodes'));
await rule('חבר מאושר קורא את הרשימה', assertSucceeds(codes(as('plain'))));
await rule('חבר מאושר קורא קוד אחד', assertSucceeds(getDoc(doc(as('plain'), 'bizCodes/bizA'))));
await rule('מנהל', assertSucceeds(codes(as('admin2'))));
await rule('מי שנדחה - לא', assertFails(codes(as('rej'))));
await rule('מי שממתין - לא', assertFails(codes(as('pend'))));
await rule('רשומה בלי סטטוס - לא', assertFails(codes(as('nostatus'))));
await rule('מחובר בלי רשומת חבר - לא', assertFails(codes(as('bizA', { role: 'business_owner' }))));
await rule('אורח בלינק תצוגה - לא', assertFails(codes(as('demo_1', { role: 'demo' }))));
await rule('בלי כניסה - לא', assertFails(codes(tenv.unauthenticatedContext().firestore())));
await rule('אף אחד לא כותב', assertFails(updateDoc(doc(as('plain'), 'bizCodes/bizA'), { discountCode: 'X' })));

console.log(`\n${pass} עברו, ${fail} נכשלו`);
await tenv.cleanup();
process.exit(fail ? 1 : 0);
