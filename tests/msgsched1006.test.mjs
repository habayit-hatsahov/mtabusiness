// §1006 — תזמון הודעה: ה-cron האמיתי של הוורקר מול Firestore / FCM / Brevo מדומים. לא יוצאת לפני הזמן · יוצאת פעם אחת · רישום כמו
// "שליחה עכשיו" · ביטול · נפילה באמצע לא שולחת כפול · שתי הרצות במקביל · עצירה אחרי כשלים חוזרים.
import worker from '../worker/src/index.js';
let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };
const toV = (v) => v === null || v === undefined ? { nullValue: null } : v instanceof Date ? { timestampValue: v.toISOString() } : Array.isArray(v) ? { arrayValue: { values: v.map(toV) } } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v }
  : typeof v === 'number' ? { integerValue: String(v) } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([a, b]) => [a, toV(b)])) } };
const fromV = (v) => 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? new Date(v.timestampValue) : 'integerValue' in v ? Number(v.integerValue)
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(fromV) : 'mapValue' in v ? unf(v.mapValue.fields || {}) : v;
const flds = (o) => Object.fromEntries(Object.entries(o).map(([a, b]) => [a, toV(b)])), unf = (f) => Object.fromEntries(Object.entries(f || {}).map(([a, b]) => [a, fromV(b)]));
const NOW = Date.now();
let db, ver, mails, fcm, hook = null;
const put = (p, f) => { db[p] = f; ver[p] = (ver[p] || 0) + 1; };
const msg = (o = {}) => ({ title: 'שלום', who: 'fans', kind: 'mass', block: 'members', total: 3, ch: { app: true, push: true, mail: true, wa: false }, mailScope: 'all', app: { title: 'שלום', text: 'טקסט', link: '' }, push: { title: 'פוש', body: 'שורה' },
  mail: { subject: 'נושא {name}', body: 'גוף' }, status: 'scheduled', schedAt: new Date(NOW - 1000), sentAt: new Date(NOW - 1000), recips: ['m:f1', 'm:f2', 'b:biz'], sentBy: 'admin1', sentByName: 'רמי', ...o });
const reset = (m) => { db = {}; ver = {}; mails = []; fcm = []; hook = null;
  put('members/f1', { status: 'approved', firstName: 'איל', lastName: 'מ', email: 'f1@x.co', nativePushTokens: { a: { token: 't1' } }, broadcastEmailDelivery: 'delivered' });
  put('members/f2', { status: 'approved', firstName: 'נועה', email: 'f2@x.co', mailOptOut: true });
  put('members/own', { status: 'approved', firstName: 'שי' });
  put('businesses/biz', { status: 'approved', name: 'מוסך', ownerFirst: 'שי', ownerLast: 'ל', ownerMemberId: 'own', ownerEmail: 'g@x.co' });
  put('memberCodes/f1', { loginCode: '1' }); put('bizTokens/biz', { accessToken: 't' });
  for (let i = 0; i < 20; i++) put('members/n' + i, { status: 'approved', firstName: 'א' + i, email: `n${i}@x.co` });
  put('messages/M1', msg(m)); };
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url), method = o.method || 'GET';
  if (hook) { const r = hook(u, o); if (r) return r; }
  if (u.hostname === 'fcm.googleapis.com') { fcm.push(JSON.parse(o.body).message); return new Response('{}'); }
  if (u.hostname === 'api.brevo.com') { mails.push(JSON.parse(o.body)); return new Response(`{"messageId":"m${mails.length}"}`); }
  if (u.pathname.endsWith(':runQuery')) {
    const q = JSON.parse(o.body).structuredQuery, c = q.from[0].collectionId, ff = q.where && q.where.fieldFilter;
    if (!ff) return new Response('[{}]');
    const v = fromV(ff.value), g = (d) => d[ff.field.fieldPath];
    const rows = Object.entries(db).filter(([p, d]) => p.split('/').length === 2 && p.startsWith(c + '/') && (ff.op === 'LESS_THAN_OR_EQUAL' ? g(d) instanceof Date && g(d) <= v : ff.op === 'EQUAL' && g(d) === v));
    return new Response(JSON.stringify(rows.length ? rows.map(([p, d]) => ({ document: { name: 'x/documents/' + p, fields: flds(d) } })) : [{}]));
  }
  if (u.pathname.endsWith(':commit')) {
    const W = JSON.parse(o.body).writes, path = (w) => w.update.name.split('/documents/')[1];
    if (W.some((w) => w.currentDocument && w.currentDocument.exists !== !!db[path(w)])) return new Response('{"error":"precondition"}', { status: 409 });
    W.forEach((w) => { const p = path(w), f = unf(w.update.fields); if (!w.updateMask) return put(p, f); const n = { ...(db[p] || {}) }; w.updateMask.fieldPaths.forEach((k) => { if (k in f) n[k] = f[k]; else delete n[k]; }); put(p, n); });
    return new Response('{}');
  }
  const p = decodeURIComponent(u.pathname.split('/documents/')[1] || '');
  if (method === 'GET') return db[p] ? new Response(JSON.stringify({ name: 'x/documents/' + p, updateTime: 'v' + ver[p], fields: flds(db[p]) })) : new Response('{}', { status: 404 });
  if (method === 'DELETE') { delete db[p]; return new Response('{}'); }
  const f = unf(JSON.parse(o.body).fields);
  if (method === 'POST') { const d = p + '/' + u.searchParams.get('documentId'); if (db[d]) return new Response('{}', { status: 409 }); put(d, f); return new Response('{}'); }
  const want = u.searchParams.get('currentDocument.updateTime');
  if (want && want !== 'v' + ver[p]) return new Response('{}', { status: 400 });
  put(p, { ...(db[p] || {}), ...f }); return new Response('{}');
};
const env = { FIREBASE_PROJECT_ID: 'p', FIREBASE_WEB_API_KEY: 'k', ALLOWED_ORIGIN: 'x', BREVO_API_KEY: 'b', SENDER_EMAIL: 'i@y.co', FIREBASE_SERVICE_ACCOUNT_JSON: '{"private_key":"x"}',
  RATE_LIMIT_KV: { get: async () => ({ token: 'fake', exp: Math.floor(Date.now() / 1000) + 3600 }), put: async () => {} } };
console.error = () => {}; console.log = ((l) => (...a) => { if (!/^(scheduled|bizPublic|predictions|quiz|podcasts|mail retry|bizGeo|stuck)/.test(String(a[0]))) l(...a); })(console.log);
const tick = async () => { const ps = []; const t = new Date(NOW); t.setUTCMinutes(1); await worker.scheduled({ cron: '* * * * *', scheduledTime: t.getTime() }, env, { waitUntil: (p) => ps.push(p) }); await Promise.all(ps.map((p) => Promise.resolve(p).catch(() => {}))); };
const M = () => db['messages/M1'], row = (id) => db['messages/M1/recipients/' + id];
const free = () => put('messages/M1', { ...M(), schedLease: 0 });   // כאילו עברו 3 דקות

console.log('בזמן');
reset({ schedAt: new Date(NOW + 10 * 60000) }); await tick();
check('לפני השעה - לא יוצא כלום', !mails.length && M().status === 'scheduled');
reset(); await tick();
check('בשעה - יצאה', M().status === 'sent' && M().schedAt === null, M());
check('מייל: f1 והעסק. מי שהפסיק דיוור - לא', mails.map((m) => m.to[0].email).sort().join() === 'f1@x.co,g@x.co' && row('f2').mail === 'stopped', mails.map((m) => m.to));
check('באפליקציה: שלושתם (העסק - אצל הבעלים), כולל מי שהפסיק דיוור', !!db['members/f1/inbox/M1'] && !!db['members/f2/inbox/M1'] && !!db['members/own/inbox/M1']);
check('פוש למי שאישר', fcm.length === 1 && fcm[0].token === 't1');
check('סיכום', JSON.stringify(M().tally) === JSON.stringify({ app: 3, push: 1, mail: 2, mailFailed: 0, wa: 0, failed: 0 }), M().tally);
check('שורה לכל נמען עם מזהה המייל', row('f1').mail === 'sent' && !!row('f1').mailId && row('biz').t === 'b' && row('biz').name === 'שי ל - מוסך', row('biz'));
check('יומן בכרטיס, בשם רמי', db['members/f1/activity/M1'].actorName === 'רמי' && /נשלחה בתזמון/.test(db['businesses/biz/activity/M1'].detail));
check('חותמת מייל, והמדידה של השידור הקודם אופסה', db['members/f1'].broadcastEmailSubject === 'נושא {name}' && !('broadcastEmailDelivery' in db['members/f1']) && db['members/f1'].firstName === 'איל', db['members/f1']);
check('sentAt = מתי יצאה בפועל', M().sentAt instanceof Date && Math.abs(M().sentAt - Date.now()) < 60000);
const n1 = mails.length; await tick(); await tick();
check('לא יוצאת שוב', mails.length === n1);

console.log('\nביטול');
reset({ status: 'canceled', schedAt: null }); await tick(); check('בוטלה - לא יוצאת', !mails.length && M().status === 'canceled');
reset(); { let done = false; hook = (u, o) => { if (!done && (o.method === 'PATCH') && /messages\/M1$/.test(u.pathname)) { done = true; put('messages/M1', { ...M(), status: 'canceled', schedAt: null }); } return null; }; }
await tick(); hook = null; check('בוטלה באותה שנייה - לא יוצאת', !mails.length && M().status === 'canceled', M());

console.log('\nשתי הרצות במקביל');
reset(); await Promise.all([tick(), tick()]); check('כל אחד קיבל פעם אחת', mails.length === 2 && fcm.length === 1, mails.length);

console.log('\nנפילה באמצע');
const many = { recips: Array.from({ length: 20 }, (_, i) => 'm:n' + i), total: 20, ch: { app: true, mail: true }, push: null };
reset(many); await tick(); check('20 נמענים (3 חבילות) - כולם, פעם אחת', mails.length === 20 && new Set(mails.map((m) => m.to[0].email)).size === 20 && M().tally.mail === 20 && M().schedNext >= 20);
reset(many); hook = (u, o) => /messages\/M1$/.test(u.pathname) && o.method === 'PATCH' && u.searchParams.getAll('updateMask.fieldPaths').includes('schedNext') && mails.length === 8 ? new Response('down', { status: 500 }) : null;
await tick(); hook = null;
check('השרת נפל אחרי שחבילה יצאה ולפני שנרשם', mails.length === 8 && M().status === 'sending', [mails.length, M().status]);
free(); await tick();
check('ההמשך: בלי כפולים, כולם קיבלו', mails.length === 20 && new Set(mails.map((m) => m.to[0].email)).size === 20 && M().status === 'sent', mails.length);
check('הסיכום שלם', M().tally.mail === 20 && M().tally.app === 20, M().tally);

console.log('\nתקלה מתמשכת');
reset(); hook = (u) => /sends/.test(u.pathname) || /sends/.test(u.search) ? new Response('down', { status: 500 }) : null;
for (let i = 0; i < 6; i++) { await tick(); free(); }
hook = null;
check('אחרי 5 ניסיונות נעצרת ואומרת כמה יצא', !mails.length && M().schedAt === null && /נעצר אחרי 0 מתוך 3/.test(M().recordError || ''), M());
await tick(); check('ולא מתעוררת לבד אחר כך', !mails.length);

console.log(`\n${fail ? '✗' : '✅'} ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
