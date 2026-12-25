// §1035 - "צריך לתקן" מקצה לקצה: fetch ו-scheduled האמיתיים של הוורקר מול Firestore/FCM/Brevo/Google/Apple מדומים.
// הרצה: node --conditions=workerd tests/fixflow1035.test.mjs (או דרך all.mjs)
import worker from '../worker/src/index.js';
import { sha256Hex, FIX_ROUTES } from '../worker/src/regstatus.js';
import { generateKeyPair, exportPKCS8, exportJWK, SignJWT } from '../worker/node_modules/jose/dist/node/esm/index.js';

let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };
let db = {}, fcm = [], mails = [], fcmDead = false;
const toV = (v) => v === null || v === undefined ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(toV) } } : typeof v === 'string' ? (/^\d{4}-\d\d-\d\dT/.test(v) ? { timestampValue: v } : { stringValue: v })
  : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([a, b]) => [a, toV(b)])) } };
const fromV = (v) => 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? v.timestampValue : 'integerValue' in v ? Number(v.integerValue)
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(fromV) : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([a, b]) => [a, fromV(b)])) : v;
const docOut = (p) => ({ name: 'x/documents/' + p, fields: Object.fromEntries(Object.entries(db[p]).map(([a, b]) => [a, toV(b)])) });
const apple = await generateKeyPair('RS256', { extractable: true });
const jwk = { ...(await exportJWK(apple.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
globalThis.fetch = async (url, opts = {}) => {
  const u = new URL(typeof url === 'string' ? url : url.url || String(url));
  if (u.hostname === 'appleid.apple.com') return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'Content-Type': 'application/json' } });
  if (u.pathname.includes('tokeninfo')) {
    const [sub, email, ver] = u.searchParams.get('id_token').split('|');
    return new Response(JSON.stringify({ aud: 'gcid', sub, email, email_verified: ver === 'no' ? 'false' : 'true' }));
  }
  if (u.hostname === 'oauth2.googleapis.com') return new Response(JSON.stringify({ access_token: 'fake', expires_in: 3600 }));
  if (u.hostname === 'fcm.googleapis.com') {
    fcm.push(JSON.parse(opts.body).message);
    return fcmDead ? new Response(JSON.stringify({ error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }), { status: 404 }) : new Response('{}');
  }
  if (u.hostname === 'api.brevo.com') { const b = JSON.parse(opts.body); mails.push(b); return b.to[0].email === 'fail@x.co' ? new Response('bad', { status: 400 }) : new Response(JSON.stringify({ messageId: '<m' + mails.length + '@brevo>' })); }
  if (u.pathname.endsWith(':runQuery')) {
    const q = JSON.parse(opts.body).structuredQuery, coll = q.from[0].collectionId, ff = q.where && q.where.fieldFilter;
    const rows = Object.keys(db).filter((p) => p.split('/').length === 2 && p.startsWith(coll + '/') && (!ff || db[p][ff.field.fieldPath] === fromV(ff.value))).slice(0, q.limit || 999);
    return new Response(JSON.stringify(rows.length ? rows.map((p) => ({ document: docOut(p) })) : [{}]));
  }
  const m = u.pathname.match(/documents\/(.+)$/);
  if (!m) return new Response('{}', { status: 404 });
  const path = decodeURIComponent(m[1]);
  const method = opts.method || 'GET';
  if (method === 'GET') return db[path] ? new Response(JSON.stringify(docOut(path))) : new Response('{}', { status: 404 });
  if (method === 'DELETE') { delete db[path]; return new Response('{}'); }
  db[path] = { ...(db[path] || {}), ...Object.fromEntries(Object.entries(JSON.parse(opts.body).fields).map(([a, b]) => [a, fromV(b)])) };
  return new Response('{}');
};
const sa = await generateKeyPair('RS256', { extractable: true });
const kv = new Map();
const env = {
  FIREBASE_PROJECT_ID: 'p', FIREBASE_WEB_API_KEY: 'k', ALLOWED_ORIGIN: 'https://yellowzone.co.il', BREVO_API_KEY: 'b', SENDER_EMAIL: 'info@yellowzone.co.il',
  GOOGLE_CLIENT_ID: 'gcid', APPLE_CLIENT_IDS: 'il.co.yellowzone.app',
  FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({ private_key: await exportPKCS8(sa.privateKey), client_email: 'sa@p.iam.gserviceaccount.com' }),
  RATE_LIMIT_KV: { get: async (k) => kv.get(k) || null, put: async (k, v) => { kv.set(k, v); }, delete: async (k) => { kv.delete(k); } },
};
let ipN = 0;
const post = async (path, body) => {
  const r = await worker.fetch(new Request('https://w' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://yellowzone.co.il', 'CF-Connecting-IP': '10.0.' + (++ipN >> 8) + '.' + (ipN & 255) }, body: JSON.stringify(body) }), env, { waitUntil() {} });
  return r.json();
};
const google = (sub, email, ver) => post('/google-login', { idToken: [sub, email, ver || 'yes'].join('|') });
const appleTok = (sub, email) => new SignJWT({ email, email_verified: 'true' }).setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setSubject(sub).setIssuer('https://appleid.apple.com').setAudience('il.co.yellowzone.app').setIssuedAt().setExpirationTime('5m').sign(apple.privateKey);
const id = (c) => c.repeat(20), T0 = 'T'.repeat(43), H0 = await sha256Hex(T0);
const A = 'members/' + id('A'), B = 'members/' + id('B');
const fix = (o = {}) => ({ status: 'rejected', retryAllowed: true, retryNote: 'חסר גוש', rejectedAt: '2026-12-20T10:00:00.000Z', firstName: 'דני', lastName: 'כהן', phone: '0501112222', email: 'd@gmail.com', isSubscriber: true, verifiedSport: 'football',
  verifyMethod: 'subNumber', subscriberNumber: '48213', subscriberSection: '11', instagramUrl: 'https://www.instagram.com/dani', regTicketHash: H0, ...o });

console.log('כניסה עם Google / Apple כשמחכה תיקון');
db = { [A]: fix() };
let r = await google('g1', 'd@gmail.com');
check('Google לפי מייל מאומת: error rejected + fix', r.error === 'rejected' && r.fix && r.fix.memberId === id('A') && /^[\w-]{43}$/.test(r.fix.ticket) && r.fix.firstName === 'דני', r);
check('המפתח מההרשמה נשאר', db[A].regTicketHash === H0 && /^[0-9a-f]{64}$/.test(db[A].fixTicketHash));
const FT = r.fix.ticket;
let s = await post('/reg-status', { memberId: id('A'), ticket: FT, v: 2 });
check('/reg-status עם המפתח החדש: retry + isSub + sport', s.status === 'retry' && s.isSub === true && s.sport === 'football' && s.note === 'חסר גוש', s);
check('והמפתח הישן עדיין עובד', (await post('/reg-status', { memberId: id('A'), ticket: T0, v: 2 })).status === 'retry');
check('מפתח מומצא נדחה', (await post('/reg-status', { memberId: id('A'), ticket: 'z'.repeat(43), v: 2 })).error === 'invalid');
check('v ישן מקבל rejected', (await post('/reg-status', { memberId: id('A'), ticket: T0 })).status === 'rejected');
r = await google('g1', 'd@gmail.com', 'no');
check('מייל לא מאומת: בלי מפתח', !r.fix && r.error === 'google_not_linked', r);
db = { [A]: fix({ googleSub: 'g1' }) };
check('חשבון מקושר: fix', !!(await google('g1', 'other@gmail.com')).fix);
db = { [A]: fix({ retryAllowed: false }) };
r = await google('g1', 'd@gmail.com');
check('דחייה סופית: בלי fix, בלי כתיבה', r.error === 'rejected' && !r.fix && !db[A].fixTicketHash, r);
db = { [A]: fix(), [B]: fix({ retryAllowed: false, rejectedAt: '2026-12-22T10:00:00.000Z' }) };
check('דחייה סופית מאוחרת יותר - היא שקובעת', !(await google('g1', 'd@gmail.com')).fix);
db = { [A]: fix({ appleSub: 'a1' }) };
r = await post('/apple-login', { idToken: await appleTok('a1', 'd@gmail.com') });
check('Apple: fix', r.error === 'rejected' && !!r.fix, r);

console.log('נדחה, נרשם שוב');
db = { [A]: fix({ googleSub: 'g1', regTicketHash: '' }), [B]: { status: 'pending', email: 'd@gmail.com', phone: '0501112222', firstName: 'דני' } };
r = await google('g1', 'd@gmail.com');
check('הרשומה החדשה ממתינה: pending ולא "נדחתה"', r.error === 'pending', r);
r = await post('/google-attach', { idToken: 'g1|d@gmail.com|yes', memberId: id('B') });
check('attach מעביר את הקישור', r.ok === true && db[B].googleSub === 'g1' && db[A].googleSub === null && db[A].subMovedTo === id('B'), { r, a: db[A] });
db[B].status = 'approved';
check('אושר: Google מכניס', typeof (await google('g1', 'd@gmail.com')).customToken === 'string');
db = { [A]: fix({ googleSub: 'g1' }), [B]: { status: 'approved', email: 'd@gmail.com', phone: '0501112222', firstName: 'דני', lastName: 'כהן' } };
r = await google('g1', 'd@gmail.com');
check('מצב ישן (הקישור תקוע על הנדחית): linkable', r.error === 'google_not_linked' && r.linkable && r.linkable.memberId === id('B'), r);
r = await post('/google-attach', { idToken: 'g1|d@gmail.com|yes', memberId: id('B') });
check('ו-attach מכניס', typeof r.customToken === 'string' && db[B].googleSub === 'g1', r);
db = { [A]: { status: 'approved', email: 'x@gmail.com', googleSub: 'g1' }, [B]: { status: 'pending', email: 'd@gmail.com' } };
check('מקושר לחבר מאושר אחר: עדיין נחסם', (await post('/google-attach', { idToken: 'g1|d@gmail.com|yes', memberId: id('B') })).error === 'google_already_linked' && db[A].googleSub === 'g1');
db = { [A]: fix({ googleSub: 'g1' }), [B]: { status: 'pending', email: 'zzz@gmail.com' } };
r = await post('/google-attach', { idToken: 'g1|d@gmail.com|yes', memberId: id('B') });
check('מייל לא תואם: הקישור לא זז', r.error === 'email_mismatch' && db[A].googleSub === 'g1', r);
db = { [A]: fix({ appleSub: 'a1' }), [B]: { status: 'approved', email: 'd@gmail.com' } };
r = await post('/apple-login', { idToken: await appleTok('a1', 'd@gmail.com') });
check('Apple: linkable + כרטיס', r.error === 'apple_not_linked' && r.linkable.memberId === id('B') && /^[0-9a-f]{48}$/.test(r.ticket), r);
r = await post('/apple-attach', { idToken: await appleTok('a1', 'd@gmail.com'), memberId: id('B') });
check('Apple attach: הקישור עבר', !!r.customToken && db[A].appleSub === null, r);
db = { [A]: { status: 'approved', email: 'd@gmail.com' }, [B]: { status: 'approved', email: 'd@gmail.com' } };
check('שתי רשומות פעילות עם אותו מייל: עצירה', (await google('g9', 'd@gmail.com')).linkable === null);

console.log('טלפון + קוד');
db = { [A]: fix() };
r = await post('/mint-member-token', { phone: '0501112222', code: '111222' });
check('תיקון: rejected + retry, בלי מפתח', r.error === 'rejected' && r.retry === true && !r.fix, r);
db = { [A]: fix(), [B]: { status: 'pending', phone: '0501112222' } };
check('נרשם שוב: pending', (await post('/mint-member-token', { phone: '0501112222', code: '111222' })).error === 'pending');
db = { [A]: fix(), [B]: { status: 'approved', phone: '0501112222' } };
check('אושר ויש רשומה ישנה שנדחתה: קוד שגוי', (await post('/mint-member-token', { phone: '0501112222', code: '111222' })).error === 'invalid_credentials');
db = { [A]: fix({ retryAllowed: false }) };
r = await post('/mint-member-token', { phone: '0501112222', code: '111222' });
check('סופי: rejected בלבד', r.error === 'rejected' && !('retry' in r), r);

console.log('שליחת תיקון של מנוי');
const img = `https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/${encodeURIComponent('members/proofs/' + id('A') + '_1.jpg')}?alt=media&token=x`;
const send = (b, o) => { db = { [A]: fix(o) }; return post('/reg-retry', { memberId: id('A'), ticket: T0, ...b }); };
r = await send({ route: 'seatDetails', section: '7', area: '3', block: '305', row: '12', seat: '8', text: '  הנה הגוש  ' });
check('פרטי מושב: pending + כל השדות', r.ok && db[A].status === 'pending' && db[A].verifyMethod === 'seatDetails' && db[A].verifyTrust === FIX_ROUTES.seatDetails && db[A].subscriberSection === '7' && db[A].seatBlock === '305' && db[A].subscriberNumber === null, { r, d: db[A] });
check('הקודם נשמר לצד', db[A].fixPrev.verifyMethod === 'subNumber' && db[A].fixPrev.subscriberNumber === '48213' && db[A].fixPrev.subscriberSection === '11', db[A].fixPrev);
check('הטקסט נשמר עם התיקון', db[A].fixReplies.length === 1 && db[A].fixReplies[0].text === 'הנה הגוש' && !!db[A].fixReplyAt);
check('הפרופיל לא נגע', db[A].instagramUrl === 'https://www.instagram.com/dani');
check('פעם אחת בלבד', (await post('/reg-retry', { memberId: id('A'), ticket: T0, route: 'subNumber', number: '48213' })).error === 'not_allowed');
r = await send({ route: 'subNumber', number: '59127' });
check('מספר מנוי: השער נשמר, בלי טקסט אין fixReplies', r.ok && db[A].subscriberNumber === '59127' && db[A].subscriberSection === '11' && !db[A].fixReplies, db[A]);
r = await send({ route: 'passScreenshot', photoUrl: img });
check('צילום מנוי', r.ok && db[A].photoProofUrl === img && db[A].verifyTrust === 'high', r);
for (const [n, b, e] of [['מספר חוזר', { route: 'subNumber', number: '1111' }, 'bad_number'], ['רצף', { route: 'subNumber', number: '12345' }, 'bad_number'], ['רצף יורד', { route: 'subNumber', number: '54321' }, 'bad_number'],
  ['בלי גוש', { route: 'seatDetails', section: '7', area: '3', row: '1', seat: '2' }, 'bad_seat'], ['שער לא קיים', { route: 'seatDetails', section: '5', area: '3', block: '1', row: '1', seat: '2' }, 'bad_seat'],
  ['תמונה מכתובת זרה', { route: 'passScreenshot', photoUrl: 'https://evil.example/a.jpg' }, 'bad_photo'], ['תמונה של רשומה אחרת', { route: 'purchaseEmail', photoUrl: img.replace(id('A'), id('B')) }, 'bad_photo'], ['בלי תמונה', { route: 'purchaseEmail' }, 'bad_photo'],
  ['דרך לא קיימת', { route: 'manual' }, 'bad_route'], ['שם פנימי', { route: 'constructor' }, 'bad_route']]) {
  r = await send(b); check(n + ' → ' + e + ', הרשומה לא השתנתה', r.error === e && db[A].status === 'rejected', r);
}
r = await send({ route: 'seatDetails', section: '4', tier: 'upper', row: '3', seat: '9' }, { verifiedSport: 'basketball' });
check('כדורסל: אולם + יציע', r.ok && db[A].subscriberTier === 'upper' && db[A].seatArea === null, r);
check('כדורסל בלי יציע', (await send({ route: 'seatDetails', section: '4', row: '3', seat: '9' }, { verifiedSport: 'basketball' })).error === 'bad_seat');
check('לא-מנוי לא יכול לבחור דרך של מנוי', (await send({ route: 'subNumber', number: '59127' }, { isSubscriber: false })).error === 'bad_route');
r = await send({ photoUrl: img, net: 'instagram', profileUrl: 'https://www.instagram.com/dani2', text: 'שלום' }, { isSubscriber: false, verifyMethod: 'standsPhoto' });
check('לא-מנוי: תמונה + פרופיל + טקסט', r.ok && db[A].status === 'pending' && db[A].instagramUrl.includes('dani2') && db[A].fixReplies[0].text === 'שלום' && !db[A].fixPrev, { r, d: db[A] });
r = await send({ photoUrl: img, net: 'instagram', profileUrl: 'https://www.instagram.com/dani2' });
check('דף ישן מהמטמון (מנוי, בלי route): עדיין עובד', r.ok && db[A].status === 'pending', r);
db = { [A]: fix() };
r = await post('/reg-reply', { memberId: id('A'), ticket: T0, text: 'אין לי את הכרטיס' });
check('הודעה בלבד: נשמרת, ועדיין צריך לתקן', r.ok && db[A].status === 'rejected' && db[A].retryAllowed === true && db[A].fixReplies[0].text === 'אין לי את הכרטיס', r);

console.log('אין הרשמה חוזרת');
const chk = (b) => post('/check-member-exists', b);
const me = { phone: '0501112222', email: 'd@gmail.com' };
db = { [A]: fix() };
r = await chk(me);
check('צריך לתקן: חסום, ומפנה לתיקון', r.registered === true && r.how && r.how.status === 'fix', r);
check('רק טלפון: חסום, בלי לגלות שנדחה', (r = await chk({ phone: me.phone, email: 'zar@x.co' })).registered === true && !r.how, r);
check('מהפרופיל (excludeMemberId): רשומה שנדחתה לא חוסמת', (r = await chk({ phone: me.phone, excludeMemberId: id('B') })).registered === false && !r.how, r);
db = { [A]: fix({ retryAllowed: false }) };
check('דחייה סופית: חסום', (r = await chk(me)).registered === true && r.how.status === 'rejected', r);
db = { [A]: fix(), [B]: { status: 'approved', ...me } };
check('אושר ויש גם ישנה שנדחתה: "כבר נרשמת" רגיל', (r = await chk(me)).how.status === 'approved', r);
db = {};
check('אדם חדש: לא חסום', (r = await chk(me)).registered === false && r.exists === false, r);
for (const [n, o] of [['צריך לתקן', {}], ['דחייה סופית', { retryAllowed: false }]]) {
  db = { [A]: fix(o) };
  r = await post('/submit-member', { memberId: id('C'), data: { firstName: 'Dani', lastName: 'X', ...me, birthDate: '1990-01-01' } });
  check('השרת דוחה הרשמה חוזרת: ' + n, r.error === 'already_registered' && Object.keys(db).filter((k) => k.startsWith('members/')).length === 1, r);
}

console.log('פוש "נשאר תיקון קטן"');
const tok = { iabc: { token: 'tok1', platform: 'ios' } };
const sweep = async () => { fcm = []; mails = []; const jobs = []; await worker.scheduled({ scheduledTime: Date.parse('2026-12-25T12:07:00Z'), cron: '* * * * *' }, env, { waitUntil: (p) => jobs.push(p) }); await Promise.allSettled(jobs); };
db = { [A]: fix({ rejectEmailStatus: 'pending', nativePushTokens: tok }) };
await sweep();
const fp = () => fcm.filter((m) => /תיקון קטן/.test(JSON.stringify(m)));
check('יצא פוש אחד, נפתח ב-welcome', fp().length === 1 && JSON.stringify(fp()[0]).includes('/welcome.html') && db[A].rejectPush === 'sent', { fcm, a: db[A].rejectPush });
check('וגם המייל', mails.some((m) => m.to[0].email === 'd@gmail.com'), mails.length);
db[A].rejectEmailStatus = 'pending'; await sweep();
check('אותה דחייה: לא שוב', fp().length === 0);
db[A].rejectEmailStatus = 'pending'; db[A].rejectedAt = '2026-12-25T11:00:00.000Z'; await sweep();
check('דחייה חדשה: שוב', fp().length === 1);
db = { [A]: fix({ rejectEmailStatus: 'pending', nativePushTokens: tok, email: 'fail@x.co' }) }; await sweep();
check('המייל נכשל: הפוש יצא', fp().length === 1);
db = { [A]: fix({ rejectEmailStatus: 'pending', nativePushTokens: tok, retryAllowed: false }) }; await sweep();
check('דחייה סופית: בלי פוש', fp().length === 0);
fcmDead = true; db = { [A]: fix({ rejectEmailStatus: 'pending', nativePushTokens: tok }) }; await sweep(); fcmDead = false;
check('טלפון שהאפליקציה נמחקה ממנו: הטוקן מתנקה', db[A].rejectPush === 'failed' && !Object.keys(db[A].nativePushTokens || {}).length, db[A]);
db = { [A]: fix({ rejectEmailStatus: 'pending' }) }; await sweep();
check('בלי טוקן: בלי פוש ובלי שגיאה', fp().length === 0 && !('rejectPush' in db[A]) && mails.length === 1, db[A]);

console.log(`\n${fail ? '✗' : '✓'} ${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
