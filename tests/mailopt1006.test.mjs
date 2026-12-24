// §1006 — הפסקת דיוור במייל: הקישור החתום, המתג בפרופיל, והשליחה עצמה (/send-message) - מול הוורקר האמיתי וענן מדומה.
import { generateKeyPair, exportPKCS8 } from 'jose';
import worker from '../worker/src/index.js';
import { stopSig, mailStopped } from '../worker/src/mailopt.js';

let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
const toV = (v) => v === null || v === undefined ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) }
  : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([a, b]) => [a, toV(b)])) } };
const fromV = (v) => 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? v.timestampValue : 'integerValue' in v ? Number(v.integerValue)
  : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([a, b]) => [a, fromV(b)])) : v;
const flds = (o) => Object.fromEntries(Object.entries(o).map(([a, b]) => [a, toV(b)])), unf = (f) => Object.fromEntries(Object.entries(f).map(([a, b]) => [a, fromV(b)]));
let db, mails;
const reset = () => { mails = []; db = {
  'members/admin1': { isAdmin: true, status: 'approved' },
  'members/fan': { status: 'approved', firstName: 'איל', email: 'a@x.co' },
  'members/own': { status: 'approved', firstName: 'שי', email: 'own@x.co', isBusinessOwner: true, linkedBusinessId: 'biz' },
  'members/liar': { status: 'approved', firstName: 'זר', email: 'z@x.co', linkedBusinessId: 'biz' },
  'businesses/biz': { status: 'approved', name: 'מוסך', ownerMemberId: 'own', ownerEmail: 'garage@x.co', ownerFirst: 'שי' },
  'bizTokens/biz': { accessToken: 'tok' }, 'memberCodes/fan': { loginCode: '111111' }, 'memberCodes/own': { loginCode: '222222' },
}; };
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url);
  if (u.hostname === 'identitytoolkit.googleapis.com') { const t = JSON.parse(o.body).idToken; const id = { ADMIN: 'admin1', FAN: 'fan', OWN: 'own', LIAR: 'liar' }[t]; return new Response(JSON.stringify(id ? { users: [{ localId: id }] } : {}), { status: id ? 200 : 400 }); }
  if (u.hostname === 'api.brevo.com') { mails.push(JSON.parse(o.body)); return new Response('{"messageId":"m"}'); }
  const p = decodeURIComponent(u.pathname.split('/documents/')[1] || '');
  if ((o.method || 'GET') === 'GET') return db[p] ? new Response(JSON.stringify({ name: 'x/documents/' + p, fields: flds(db[p]) })) : new Response('{}', { status: 404 });
  const f = o.body ? unf(JSON.parse(o.body).fields || {}) : {};
  if (o.method === 'POST') { const id = u.searchParams.get('documentId') || 'auto' + Object.keys(db).length; db[p + '/' + id] = f; return new Response(JSON.stringify({ name: 'x/documents/' + p + '/' + id })); }
  if (u.searchParams.get('currentDocument.exists') === 'true' && !db[p]) return new Response('{}', { status: 404 });
  db[p] = { ...(db[p] || {}), ...f }; return new Response('{}');
};
const { privateKey } = await generateKeyPair('RS256', { extractable: true });
const env = { FIREBASE_PROJECT_ID: 'p', FIREBASE_WEB_API_KEY: 'k', ALLOWED_ORIGIN: 'https://yellowzone.co.il', BREVO_API_KEY: 'b', SENDER_EMAIL: 'i@y.co',
  FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({ private_key: await exportPKCS8(privateKey), client_email: 'sa@p.iam.gserviceaccount.com' }),
  RATE_LIMIT_KV: { get: async (k) => String(k).startsWith('rl') || /mailopt/.test(k) ? null : ({ token: 'fake', exp: Math.floor(Date.now() / 1000) + 3600 }), put: async () => {} } };
const post = async (path, body) => (await worker.fetch(new Request('https://api.yellowzone.co.il' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://yellowzone.co.il' }, body: JSON.stringify(body) }), env, { waitUntil: () => {} })).json();
const opt = (b) => post('/mail-optout', b);
let n = 0;
const send = (recipients, more = {}) => post('/send-message', { idToken: 'ADMIN', messageId: 'msg_opt' + (++n), block: 'members', recipients, mail: { subject: 'נושא', body: 'שלום {name}', scope: 'all' }, ...more });

console.log('הקישור במייל');
reset();
let r = await send([{ t: 'm', id: 'fan' }, { t: 'b', id: 'biz' }]);
check('שני מיילים יצאו', mails.length === 2 && r.results.every((x) => x.mail === 'sent'), r);
const link = (m) => { const h = m.htmlContent.match(/href="([^"]*mail-stop\.html[^"]*)"/); return h && Object.fromEntries(new URL(h[1].replace(/&amp;/g, '&')).searchParams); };
const lf = link(mails[0]), lb = link(mails[1]);
check('בכל מייל תפוצה יש קישור הפסקה אישי', lf && lf.t === 'm' && lf.id === 'fan' && lb && lb.t === 'b' && lb.id === 'biz', [lf, lb]);
check('גם בגרסת הטקסט', /להפסקת הדיוור \(https:/.test(mails[0].textContent));
check('פתיחת הקישור לבדה לא מפסיקה', (await opt(lf)).stopped === false && !db['members/fan'].mailOptOut);
check('חתימה לא נכונה נדחית', (await opt({ ...lf, k: 'x'.repeat(24), stop: true })).error === 'bad_link' && (await opt({ ...lf, id: 'own', stop: true })).error === 'bad_link');
check('חתימה של אוהד לא עובדת על עסק עם אותו מזהה', (await opt({ t: 'b', id: 'fan', k: lf.k, stop: true })).error === 'bad_link');
check('לחיצה מפסיקה', (await opt({ ...lf, stop: true })).stopped === true && db['members/fan'].mailOptOut === true);
check('נרשם ביומן של האוהד', Object.keys(db).some((p) => p.startsWith('members/fan/activity/')));

console.log('\nהשליחה');
mails = []; r = await send([{ t: 'm', id: 'fan' }, { t: 'm', id: 'own' }]);
check('מי שהפסיק לא מקבל מייל, האחר כן', mails.length === 1 && mails[0].to[0].email === 'own@x.co' && r.results.find((x) => x.id === 'fan').mail === 'stopped', r.results);
mails = []; await opt({ ...lf, stop: false }); await send([{ t: 'm', id: 'fan' }]);
check('חזר - מקבל שוב', mails.length === 1);

console.log('\nבעל עסק = אדם אחד');
check('מהמייל של העסק → גם העסק וגם החבר', (await opt({ ...lb, stop: true })).stopped && db['businesses/biz'].mailOptOut === true && db['members/own'].mailOptOut === true);
mails = []; r = await send([{ t: 'b', id: 'biz' }, { t: 'm', id: 'own' }]);
check('לא מקבל תפוצה באף אחת מהכתובות', mails.length === 0 && r.results.every((x) => x.mail === 'stopped'), r.results);
r = await send([{ t: 'b', id: 'biz' }], { personalBiz: true, block: 'myBiz' });
check('הודעה אישית מכרטיס העסק - כן, ובלי שורת הפסקה', mails.length === 1 && !/mail-stop/.test(mails[0].htmlContent), r.results);

console.log('\nהמתג בפרופיל');
check('מהפרופיל: מחזיר לשניהם', (await opt({ idToken: 'OWN', stop: false })).stopped === false && db['businesses/biz'].mailOptOut === false && db['members/own'].mailOptOut === false);
check('מי שרק קישר את עצמו לעסק של אחר לא משנה את העסק', (await opt({ idToken: 'LIAR', stop: true })).stopped === true && db['businesses/biz'].mailOptOut === false && db['members/liar'].mailOptOut === true);
check('בלי כניסה - נדחה', (await opt({ idToken: 'BAD', stop: true })).error === 'invalid_id_token');
check('כלל הבדיקה', mailStopped('m', { mailOptOut: true }) && !mailStopped('m', {}, { mailOptOut: true }) && mailStopped('b', {}, { mailOptOut: true }) && mailStopped('b', { mailOptOut: true }, {}));
check('החתימה באורך קבוע', (await stopSig(env, 'm', 'fan')).length === 24);

console.log(`\n${fail ? '✗' : '✅'} ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
