// §1013 — שינוי טלפון או מייל מ"האזור שלי" (/my-details): הוורקר האמיתי מול אמולטור Firestore. מזהים ופרטים מומצאים.
// הרצה: node tests/all.mjs mydetails1013
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateKeyPair, exportPKCS8 } from 'jose';
import worker from '../worker/src/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(process.env.NODE_PATH || path.join(here, 'node_modules'), 'x.js'));
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, getDocs, collection, Timestamp } = require('firebase/firestore');
const PROJECT = 'demo-yellowzone';
let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };

const real = globalThis.fetch;
globalThis.fetch = (url, o = {}) => {
  const u = new URL(typeof url === 'string' ? url : url.url || String(url));
  if (u.hostname === 'identitytoolkit.googleapis.com') { const id = JSON.parse(o.body).idToken; return Promise.resolve(id === 'BAD' ? new Response('{}', { status: 400 }) : new Response(JSON.stringify({ users: [{ localId: id }] }))); }
  if (u.hostname === 'firestore.googleapis.com') return real('http://127.0.0.1:8080' + u.pathname + u.search, { ...o, headers: { ...o.headers, Authorization: 'Bearer owner' } });
  return real(url, o);
};
const { privateKey } = await generateKeyPair('RS256', { extractable: true });
let hits = 0;
const env = { FIREBASE_PROJECT_ID: PROJECT, FIREBASE_WEB_API_KEY: 'k', ALLOWED_ORIGIN: 'https://yellowzone.co.il',
  FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({ private_key: await exportPKCS8(privateKey), client_email: 'sa@p.iam.gserviceaccount.com' }),
  RATE_LIMIT_KV: { get: async (k) => /mydetails/.test(k) ? (hits ? String(hits) : null) : /token/i.test(k) ? { token: 'owner', exp: Math.floor(Date.now() / 1000) + 3600 } : null, put: async () => {} } };
const post = async (b) => (await worker.fetch(new Request('https://api.yellowzone.co.il/my-details', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://yellowzone.co.il' }, body: JSON.stringify(b) }), env, { waitUntil: () => {} })).json();

const tenv = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: '127.0.0.1', port: 8080 } });
const raw = async (fn) => { let v; await tenv.withSecurityRulesDisabled(async (c) => { v = await fn(c.firestore()); }); return v; };
const read = (p) => raw(async (d) => (await getDoc(doc(d, ...p.split('/')))).data());
const list = (p) => raw(async (d) => (await getDocs(collection(d, ...p.split('/')))).docs.map((x) => x.data()));
const until = Timestamp.fromDate(new Date('2027-01-05T10:00:00Z'));
await raw(async (d) => { for (const [p, v] of Object.entries({
  'members/fan': { status: 'approved', firstName: 'א', phone: '050-1111111', email: 'old@x.co', birthDate: '1990-01-01' },
  'members/other': { status: 'approved', phone: '0502222222', email: 'taken@x.co' },
  'members/gone': { status: 'rejected', phone: '0503333333', email: 'gone@x.co' },
  'members/own': { status: 'approved', phone: '0504444444', email: 'own@x.co', isBusinessOwner: true, linkedBusinessId: 'biz' },
  'members/liar': { status: 'approved', phone: '0505555555', email: 'liar@x.co', linkedBusinessId: 'biz' },
  'businesses/biz': { status: 'approved', ownerMemberId: 'own', ownerPhone: '0504444444', ownerEmail: 'own@x.co', pendingChanges: { hours: 'א-ה', until } },
})) await setDoc(doc(d, ...p.split('/')), v); });

console.log('בדיקות קלט');
check('בלי כניסה - נדחה', (await post({ idToken: 'BAD', phone: '0506666666' })).error === 'invalid_id_token');
check('טלפון לא תקין', (await post({ idToken: 'fan', phone: '05066' })).error === 'bad_phone' && (await post({ idToken: 'fan', phone: '' })).error === 'bad_phone');
check('מייל לא תקין', (await post({ idToken: 'fan', email: 'abc' })).error === 'bad_email');
check('בלי שום שינוי', (await post({ idToken: 'fan' })).error === 'invalid_request');
let r = await post({ idToken: 'fan', phone: '0502222222', email: 'taken@x.co' });
check('שניהם שייכים לחבר אחר - לא נשמר, וכתוב מה תפוס', r.error === 'taken' && r.taken.join() === 'phone,email' && (await read('members/fan')).phone === '050-1111111', r);
r = await post({ idToken: 'fan', phone: '0506666666', email: 'taken@x.co' });
check('רק המייל תפוס - גם הטלפון לא נשמר', r.error === 'taken' && r.taken.join() === 'email' && (await read('members/fan')).phone === '050-1111111', r);

console.log('\nשמירה');
r = await post({ idToken: 'fan', phone: '050-6666666' });
let m = await read('members/fan');
check('הטלפון נשמר בפורמט אחיד', r.ok && r.saved.phone === '0506666666' && m.phone === '0506666666', r);
check('הקודם נשמר על הרשומה, ויש תאריך שינוי', m.contactLog.length === 1 && m.contactLog[0].f === 'phone' && m.contactLog[0].was === '050-1111111' && !!m.contactChangedAt, m);
check('שאר הרשומה לא נגעה', m.email === 'old@x.co' && m.birthDate === '1990-01-01' && m.status === 'approved' && m.firstName === 'א');
let a = await list('members/fan/activity');
check('ביומן כתוב שהשתנה, בלי המספר עצמו', a.length === 1 && /שינה טלפון/.test(a[0].title) && !/0501111111|1111111|6666666/.test(JSON.stringify(a)), a);
await post({ idToken: 'fan', phone: '+972 50-666-6666' });
m = await read('members/fan');
check('אותו מספר בכתיבה אחרת - לא נחשב שינוי', m.contactLog.length === 1 && (await list('members/fan/activity')).length === 1, m.contactLog);
r = await post({ idToken: 'fan', phone: '0503333333', email: 'GONE@x.co' });
check('פרטים של מי שנדחה - מותר, והמייל באותיות קטנות', r.ok && (await read('members/fan')).email === 'gone@x.co', r);
for (const n of [1, 2, 3, 4]) await post({ idToken: 'fan', phone: '05077777' + n + '0' });
m = await read('members/fan');
check('נשמרים רק 5 הקודמים, החדש ראשון', m.contactLog.length === 5 && m.contactLog[0].was === '0507777730', m.contactLog);

console.log('\nבעל עסק');
r = await post({ idToken: 'own', phone: '0508888888' });
let b = await read('businesses/biz');
check('בלי הסימון - העסק לא משתנה', r.ok && r.biz === null && !('ownerPhone' in b.pendingChanges) && !b.pendingChangesAt, b);
r = await post({ idToken: 'own', phone: '0508888888', email: 'new@x.co', alsoBiz: true });
b = await read('businesses/biz');
check('עם הסימון - נכנסת בקשה שמחכה לאישור', r.biz === 'sent' && b.pendingChanges.ownerPhone === '0508888888' && b.pendingChanges.ownerEmail === 'new@x.co' && !!b.pendingChangesAt, b);
check('הפרטים שמופיעים בעסק לא השתנו עד האישור', b.ownerPhone === '0504444444' && b.ownerEmail === 'own@x.co');
check('בקשה אחרת שחיכתה נשארה בדיוק כמו שהייתה', b.pendingChanges.hours === 'א-ה' && b.pendingChanges.until instanceof Timestamp, b.pendingChanges);
const before = b.pendingChangesAt.toMillis();
r = await post({ idToken: 'own', phone: '0508888888', email: 'new@x.co', alsoBiz: true });
check('שליחה חוזרת - בלי בקשה נוספת', r.ok && r.biz === 'same' && (await read('businesses/biz')).pendingChangesAt.toMillis() === before, r);
r = await post({ idToken: 'liar', phone: '0509999999', alsoBiz: true });
b = await read('businesses/biz');
check('מי שלא הבעלים לא יכול לבקש שינוי בעסק', r.ok && r.biz === null && b.pendingChanges.ownerPhone === '0508888888', r);
hits = 999;
check('יותר מדי ניסיונות - נחסם', (await post({ idToken: 'fan', phone: '0501231231' })).error === 'too_many_attempts');

console.log(`\n${fail ? '✗' : '✅'} ${pass}/${pass + fail}`);
await tenv.cleanup();
process.exit(fail ? 1 : 0);
