// בדיקת §522 — /send-message: ה-fetch handler האמיתי של הוורקר, מול Firestore/FCM/Brevo/Identity מדומים.
// מה נבדק: אימות מנהל · ולידציה (חבילה גדולה, בלוק, פוש בלי אפליקציה) · פריט אחד בתיבה לכל נמען במזהה
// ההודעה · עסק → פריט אצל הבעלים (myBiz עם שם העסק) · ממתין/נדחה לא באפליקציה · פוש רק למי שהפריט נכתב
// אצלו, עם data.link · טוקן מת מנוקה · מייל לכולם / רק למי שלא קיבל באפליקציה · משתנים · messageId נשמר.
import worker from '../worker/src/index.js';
import { T, RETRY_WINDOW_MS } from '../worker/src/msgonce.js';
T.every = 20;

let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };

let db, commits, fcm, mails, patches, hook = null;
const reset = () => {
  commits = []; fcm = []; mails = []; patches = [];
  db = {
    'members/admin1': { isAdmin: true, status: 'approved' },
    'members/fanA': { status: 'approved', firstName: 'איל', lastName: 'מ', email: 'a@x.co', nativePushTokens: { i1: { token: 'tokA' } } },
    'members/fanB': { status: 'approved', firstName: 'נועה', lastName: 'כ', email: 'b@x.co' },
    'members/fanP': { status: 'pending', firstName: 'ממתין', email: 'p@x.co' },
    'members/fanDead': { status: 'approved', firstName: 'מת', email: '', nativePushTokens: { i1: { token: 'DEAD' }, i2: { token: 'tokOK' } } },
    'members/owner1': { status: 'approved', firstName: 'שי', nativePushTokens: { i1: { token: 'tokO' } } },
    'businesses/biz1': { status: 'approved', name: 'פלאפל הזהב', ownerMemberId: 'owner1', ownerEmail: 'owner@x.co', ownerFirst: 'שי' },
    'businesses/bizNoOwner': { status: 'approved', name: 'מוסך', ownerEmail: 'garage@x.co', ownerFirst: 'דן' },
    'businesses/bizPend': { status: 'pending', name: 'ממתין בע"מ', ownerMemberId: 'owner1', ownerEmail: 'owner@x.co', ownerFirst: 'שי' },   // §698
    'businesses/bizRej': { status: 'rejected', name: 'נדחה', ownerMemberId: 'owner1', ownerEmail: 'owner@x.co', ownerFirst: 'שי' },
    'memberCodes/fanA': { loginCode: '111111' }, 'memberCodes/fanB': { loginCode: '222222' },
    'bizTokens/biz1': { accessToken: 'tok-biz1' }, 'bizTokens/bizNoOwner': { accessToken: 'tok-garage' },
  };
};
const toV = (v) => v === null || v === undefined ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(toV) } } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v }
  : typeof v === 'number' ? { integerValue: String(v) } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([a, b]) => [a, toV(b)])) } };
const fromV = (v) => 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? v.timestampValue
  : 'integerValue' in v ? Number(v.integerValue) : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([a, b]) => [a, fromV(b)])) : v;
globalThis.fetch = async (url, opts = {}) => {
  const u = new URL(url);
  if (u.hostname === 'identitytoolkit.googleapis.com') {
    const t = JSON.parse(opts.body).idToken;
    return new Response(JSON.stringify(t === 'ADMIN' ? { users: [{ localId: 'admin1' }] } : t === 'FAN' ? { users: [{ localId: 'fanA' }] } : {}), { status: t ? 200 : 400 });
  }
  if (u.hostname === 'fcm.googleapis.com') {
    const tok = JSON.parse(opts.body).message.token;
    fcm.push(JSON.parse(opts.body).message);
    return tok === 'DEAD' ? new Response('{"error":{"status":"NOT_FOUND","message":"UNREGISTERED"}}', { status: 404 }) : new Response('{}');
  }
  if (u.hostname === 'api.brevo.com') {
    const b = JSON.parse(opts.body); mails.push(b);
    if (b.to[0].email === 'fail@x.co') return new Response('bad', { status: 400 });
    return new Response(JSON.stringify({ messageId: '<m' + mails.length + '@brevo>' }));
  }
  if (u.pathname.endsWith(':commit')) {
    const b = JSON.parse(opts.body);
    b.writes.forEach((w) => {
      const p = w.update.name.split('/documents/')[1];
      if (w.currentDocument && w.currentDocument.exists === false && db[p]) throw new Error('exists');
      db[p] = Object.fromEntries(Object.entries(w.update.fields).map(([a, v]) => [a, fromV(v)]));
    });
    commits.push(b.writes.length);
    return new Response('{}');
  }
  const m = u.pathname.match(/documents\/(.+)$/);
  if (hook) await hook(u, opts);
  if (u.searchParams.get('documentId')) {
    const p = decodeURIComponent(m[1]) + '/' + u.searchParams.get('documentId');
    if (db[p]) return new Response('{}', { status: 409 });
    db[p] = Object.fromEntries(Object.entries(JSON.parse(opts.body).fields).map(([a, v]) => [a, fromV(v)]));
    return new Response('{}');
  }
  if (opts.method === 'DELETE') { delete db[decodeURIComponent(m[1])]; return new Response('{}'); }
  const path = decodeURIComponent(m[1]);
  if ((opts.method || 'GET') === 'GET') {
    if (!db[path]) return new Response('{}', { status: 404 });
    return new Response(JSON.stringify({ name: 'x/documents/' + path, fields: Object.fromEntries(Object.entries(db[path]).map(([a, b]) => [a, toV(b)])) }));
  }
  const body = JSON.parse(opts.body); patches.push(path);
  db[path] = { ...(db[path] || {}), ...Object.fromEntries(Object.entries(body.fields).map(([a, b]) => [a, fromV(b)])) };
  return new Response('{}');
};
const env = {
  FIREBASE_PROJECT_ID: 'p', FIREBASE_WEB_API_KEY: 'k', ALLOWED_ORIGIN: 'https://yellowzone.co.il', BREVO_API_KEY: 'b', FIREBASE_SERVICE_ACCOUNT_JSON: '{"private_key":"x"}', SENDER_EMAIL: 'info@yellowzone.co.il',
  RATE_LIMIT_KV: { get: async () => ({ token: 'fake', exp: Math.floor(Date.now() / 1000) + 3600 }), put: async () => {} },
};
let bg = [];
const ctx = { waitUntil: (p) => bg.push(p) };
const call = async (body) => {
  const r = await worker.fetch(new Request('https://api.yellowzone.co.il/send-message', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://yellowzone.co.il' }, body: JSON.stringify(body) }), env, ctx);
  return r.json();
};
const base = { idToken: 'ADMIN', messageId: 'msg_test01' };
const by = (r, id) => r.results.find((x) => x.id === id);

console.log('הרשאות וולידציה');
reset();
let r = await call({ ...base, idToken: 'FAN', block: 'members', recipients: [{ t: 'm', id: 'fanA' }], app: { title: 'ת', text: 'ט' } });
check('לא מנהל – נחסם', r.error === 'not_admin', r);
r = await call({ ...base, block: 'members', recipients: Array.from({ length: 9 }, (_, i) => ({ t: 'm', id: 'f' + i })), app: { title: 'ת', text: 'ט' } });
check('חבילה מעל 8 – נדחית', r.error === 'chunk_too_big', r);
r = await call({ ...base, block: 'xxx', recipients: [{ t: 'm', id: 'fanA' }], app: { title: 'ת', text: 'ט' } });
check('בלוק לא מוכר – נדחה', r.error === 'bad_block', r);
r = await call({ ...base, block: 'members', recipients: [{ t: 'm', id: 'fanA' }], push: { title: 'ת', body: 'ט' } });
check('פוש בלי אפליקציה – נדחה (§504ו)', r.error === 'push_needs_app', r);
r = await call({ ...base, messageId: 'a b', block: 'members', recipients: [{ t: 'm', id: 'fanA' }], app: { title: 'ת', text: 'ט' } });
check('מזהה הודעה לא תקין – נדחה', r.error === 'bad_message_id', r);
check('שום דבר לא נשלח בבקשות שנדחו', !commits.length && !fcm.length && !mails.length);

console.log('אוהדים: אפליקציה + פוש + מייל לכולם');
reset();
r = await call({ ...base, block: 'members', recipients: ['fanA', 'fanB', 'fanP', 'fanDead', 'nobody'].map((id) => ({ t: 'm', id })),
  app: { title: 'משחק בשבת', text: 'בואו לשער 11', link: 'https://yellowzone.co.il/home.html' }, push: { title: 'משחק בשבת', body: 'בואו' }, mail: { subject: 'שלום {name}', body: 'היי {name}\n\n{code}' } });
check('ok', r.ok === true, r);
check('פריט אחד לכל מאושר, במזהה ההודעה', !!db['members/fanA/inbox/msg_test01'] && !!db['members/fanB/inbox/msg_test01'] && !!db['members/fanDead/inbox/msg_test01'], Object.keys(db));
check('ממתין – לא באפליקציה', !db['members/fanP/inbox/msg_test01'] && by(r, 'fanP').app === 'none');
check('הפריט: בלוק, קישור כנתיב, pushed, readAt=null', db['members/fanA/inbox/msg_test01'].block === 'members' && db['members/fanA/inbox/msg_test01'].link === '/home.html' && db['members/fanA/inbox/msg_test01'].pushed === true && db['members/fanA/inbox/msg_test01'].readAt === null, db['members/fanA/inbox/msg_test01']);
check('כתיבה אחת מרוכזת לתיבות', commits.length === 1 && commits[0] === 3, commits);
check('פוש: fanA נשלח, fanB בלי טוקן', by(r, 'fanA').push === 'sent' && by(r, 'fanB').push === 'noToken', r.results);
check('פוש לא לממתין', by(r, 'fanP').push === 'none');
check('פוש: data.link לפריט עצמו, בערוץ yz_main', fcm[0].data.link === '/profile.html?tab=msgs&item=msg_test01' && fcm[0].android.notification.channel_id === 'yz_main', fcm[0]);
check('טוקן מת נוקה, החי נשאר', by(r, 'fanDead').push === 'sent' && patches.includes('members/fanDead') && Object.keys(db['members/fanDead'].nativePushTokens).join() === 'i2', db['members/fanDead']);
check('מייל: fanA/fanB/ממתין נשלחו, fanDead בלי מייל', by(r, 'fanA').mail === 'sent' && by(r, 'fanB').mail === 'sent' && by(r, 'fanP').mail === 'sent' && by(r, 'fanDead').mail === 'noEmail', r.results);
check('מייל: משתנים הוחלפו בנושא', mails.some((m) => m.subject === 'שלום איל') && mails.some((m) => m.subject === 'שלום נועה'), mails.map((m) => m.subject));
check('מייל: הקוד של כל אחד בגוף', mails.find((m) => m.subject === 'שלום איל').htmlContent.includes('111111'));
check('מייל: תג broadcast (§415)', mails.every((m) => (m.tags || []).includes('broadcast')));
check('messageId של Brevo חוזר', /^<m\d+@brevo>$/.test(by(r, 'fanA').mailId), by(r, 'fanA'));
check('נמען שלא קיים – gone, בלי כלום', by(r, 'nobody').gone === true && by(r, 'nobody').app === 'none' && by(r, 'nobody').mail === 'none', by(r, 'nobody'));

console.log('מייל רק למי שלא קיבל באפליקציה');
reset();
r = await call({ ...base, block: 'members', recipients: ['fanA', 'fanP'].map((id) => ({ t: 'm', id })), app: { title: 'ת', text: 'ט' }, mail: { subject: 'ס', body: 'ג', scope: 'missing' } });
check('fanA קיבל באפליקציה – מייל דולג', by(r, 'fanA').mail === 'skipped', r.results);
check('הממתין – רק מייל', by(r, 'fanP').app === 'none' && by(r, 'fanP').mail === 'sent');
check('נשלח מייל אחד בלבד', mails.length === 1 && mails[0].to[0].email === 'p@x.co', mails.map((m) => m.to[0].email));

console.log('עסקים מסוימים');
reset();
r = await call({ ...base, block: 'myBiz', recipients: [{ t: 'b', id: 'biz1' }, { t: 'b', id: 'bizNoOwner' }], app: { title: 'הכרטיס שלך', text: 'חסרה תמונה' }, push: { title: 'הכרטיס', body: 'חסרה' }, mail: { subject: '{business}', body: 'היי {name}\n\n{link}' } });
check('פריט אצל הבעלים, עם שם העסק', db['members/owner1/inbox/msg_test01'] && db['members/owner1/inbox/msg_test01'].block === 'myBiz' && db['members/owner1/inbox/msg_test01'].bizName === 'פלאפל הזהב' && db['members/owner1/inbox/msg_test01'].bizId === 'biz1', db['members/owner1/inbox/msg_test01']);
check('memberId של הבעלים חוזר', by(r, 'biz1').memberId === 'owner1');
check('פוש לבעלים', by(r, 'biz1').push === 'sent' && fcm.some((m) => m.token === 'tokO'));
check('עסק בלי בעלים – לא באפליקציה, כן במייל', by(r, 'bizNoOwner').app === 'none' && by(r, 'bizNoOwner').mail === 'sent', by(r, 'bizNoOwner'));
check('מייל לכתובת שעל העסק, עם שם העסק וקישור אישי', mails.some((m) => m.to[0].email === 'owner@x.co' && m.subject === 'פלאפל הזהב' && m.htmlContent.includes('tok-biz1')), mails.map((m) => [m.to[0].email, m.subject]));

console.log('§698 – עסק ממתין');
reset();
r = await call({ ...base, block: 'myBiz', recipients: [{ t: 'b', id: 'bizPend' }], app: { title: 'נשאר עוד צעד', text: 'חסרה תמונה' }, push: { title: 'נשאר', body: 'חסרה' }, mail: { subject: 'נ', body: 'ג' }, personalBiz: true });
check('הודעה אישית לעסק ממתין (בעלים מאושר) – נכנסת לתיבה', by(r, 'bizPend').app === 'written' && !!db['members/owner1/inbox/msg_test01'], by(r, 'bizPend'));
reset();
r = await call({ ...base, block: 'myBiz', recipients: [{ t: 'b', id: 'bizPend' }], app: { title: 'שידור', text: 'לכולם' }, mail: { subject: 'נ', body: 'ג' } });
check('שידור (בלי personalBiz) לעסק ממתין – לא באפליקציה, כמו קודם', by(r, 'bizPend').app === 'none', by(r, 'bizPend'));
reset();
r = await call({ ...base, block: 'myBiz', recipients: [{ t: 'b', id: 'bizRej' }], app: { title: 'x', text: 'y' }, mail: { subject: 'נ', body: 'ג' }, personalBiz: true });
check('עסק שנדחה – לא באפליקציה גם עם personalBiz', by(r, 'bizRej').app === 'none', by(r, 'bizRej'));

console.log('כשל מייל');
reset();
db['members/fanB'].email = 'fail@x.co';
r = await call({ ...base, block: 'personal', recipients: [{ t: 'm', id: 'fanB' }], mail: { subject: 'ס', body: 'ג' } });
check('מייל שנכשל – failed עם סיבה, בלי לזרוק', by(r, 'fanB').mail === 'failed' && /brevo_send_failed/.test(by(r, 'fanB').mailError), by(r, 'fanB'));
check('בלי אפליקציה – app null', by(r, 'fanB').app === null);

console.log('§710 – {service}');
reset();
Object.assign(db['businesses/biz1'], { serviceModes: ['toClient', 'remote'], regions: ['השרון', 'גוש דן'] });
Object.assign(db['businesses/bizNoOwner'], { serviceModes: ['atMine'], branches: [{ city: 'חולון', address: 'הרצל 1' }] });
mails.length = 0;
r = await call({ ...base, block: 'myBiz', recipients: [{ t: 'b', id: 'biz1' }, { t: 'b', id: 'bizNoOwner' }, { t: 'b', id: 'bizPend' }], mail: { subject: '{business}', body: 'אצלכם מופיע:\n{service}' } });
const mOf = (sub) => (mails.find((m) => m.subject === sub) || {}).htmlContent || '';
check('עד אליך + אזורים, ומרחוק', mOf('פלאפל הזהב').includes('🚗 עד אליך · השרון, גוש דן') && mOf('פלאפל הזהב').includes('💻 מרחוק'), mOf('פלאפל הזהב').slice(0, 300));
check('מגיעים אליו + העיר מהסניף', mOf('מוסך').includes('📍 מגיעים אליו · חולון'), mOf('מוסך').slice(0, 300));
check('עסק בלי תשובה – בלי {service} גולמי במייל', mOf('ממתין בע"מ') !== '' && !mOf('ממתין בע"מ').includes('{service}'), mails.map((m) => m.subject));

// §895 - push.direct: לחיצה על הפוש פותחת ישר את הקישור. בלי קישור - כמו קודם
console.log('פוש ישיר לקישור (§895)');
reset();
r = await call({ ...base, block: 'members', recipients: [{ t: 'm', id: 'fanA' }], app: { title: 'השקה', text: 'ט', link: 'https://yellowzone.co.il/home.html?pred=yl' }, push: { title: 'ת', body: 'ט', direct: true } });
check('direct + קישור: data.link = הקישור + mi (§913)', fcm[0] && fcm[0].data.link === '/home.html?pred=yl&mi=msg_test01', fcm[0]);
check('direct: הפריט עדיין בתיבה', !!db['members/fanA/inbox/msg_test01']);
reset();
r = await call({ ...base, block: 'members', recipients: [{ t: 'm', id: 'fanA' }], app: { title: 'השקה', text: 'ט' }, push: { title: 'ת', body: 'ט', direct: true } });
check('direct בלי קישור: לפריט כמו קודם', fcm[0] && fcm[0].data.link === '/profile.html?tab=msgs&item=msg_test01', fcm[0]);
reset();
r = await call({ ...base, block: 'members', recipients: [{ t: 'm', id: 'fanA' }], app: { title: 'השקה', text: 'ט', link: 'https://evil.com/x' }, push: { title: 'ת', body: 'ט', direct: true } });
check('direct עם קישור חיצוני: נזרק, לפריט', fcm[0] && fcm[0].data.link === '/profile.html?tab=msgs&item=msg_test01', fcm[0]);
reset();
r = await call({ ...base, block: 'members', recipients: [{ t: 'm', id: 'fanA' }], app: { title: 'השקה', text: 'ט', link: '/home.html#top' }, push: { title: 'ת', body: 'ט', direct: true } });
check('§913 direct בלי פרמטרים ועם #: mi לפני ה-#', fcm[0] && fcm[0].data.link === '/home.html?mi=msg_test01#top', fcm[0]);
reset();
r = await call({ ...base, block: 'members', recipients: [{ t: 'm', id: 'fanA' }], app: { title: 'השקה', text: 'ט', link: '/home.html?pred=yl' }, push: { title: 'ת', body: 'ט' } });
check('§913 בלי direct: לפריט, בלי mi', fcm[0] && fcm[0].data.link === '/profile.html?tab=msgs&item=msg_test01', fcm[0]);

console.log('§953 – ניסיון חוזר של הדפדפן');
const pack = { ...base, block: 'personal', recipients: ['fanA', 'fanB', 'fanDead'].map((id) => ({ t: 'm', id })), app: { title: 'ת', text: 'ט' }, push: { title: 'ת', body: 'ט' }, mail: { subject: 'ס', body: 'ג' } };
const pick = (x) => JSON.stringify(x.results.map((o) => [o.id, o.app, o.push, o.mail]));
reset();
let [r1, r2, r3] = await Promise.all([call(pack), new Promise((k) => setTimeout(k, 5)).then(() => call(pack)), call(pack)]);
check('3 ניסיונות במקביל: אותה תשובה, "נשמר" ולא "נכשל"', pick(r1) === pick(r2) && pick(r1) === pick(r3) && by(r2, 'fanA').app === 'written' && by(r2, 'fanA').push === 'sent', [r1, r2, r3]);
check('פוש אחד ומייל אחד לכל אחד', commits.length === 1 && fcm.filter((x) => x.token === 'tokA').length === 1 && mails.length === 2, [commits, fcm.length, mails.length]);
r2 = await call(pack);
check('ניסיון אחרי שהראשון סיים: אותה תשובה, בלי שליחה', pick(r1) === pick(r2) && mails.length === 2 && commits.length === 1);
r2 = await call({ ...pack, recipients: [{ t: 'm', id: 'fanP' }] });
check('חבילה אחרת באותה הודעה נשלחת כרגיל', by(r2, 'fanP').mail === 'sent' && mails.length === 3, r2);
const again = { ...pack, app: null, push: null, recipients: [{ t: 'm', id: 'fanB' }] }; await call(again); const n0 = mails.length;
for (const k of Object.keys(db)) if (k.includes('/sends/')) db[k].at -= RETRY_WINDOW_MS + 1;
r2 = await call(again);
check('"שליחה חוזרת לנכשלים" אחרי יותר מדקה: נשלח באמת', mails.length === n0 + 1 && by(r2, 'fanB').mail === 'sent', [n0, mails.length]);
check('waitUntil: השליחה ממשיכה גם אם הדפדפן התנתק', bg.length > 0 && bg.every((p) => p instanceof Promise));
reset(); let once = true;
hook = (u, o) => { if (once && (o.method || 'GET') === 'GET' && u.pathname.endsWith('/members/fanB')) { once = false; throw new Error('net'); } };
r1 = await call(pack).catch((e) => ({ error: String(e) })); hook = null;
check('כשל לפני שמשהו נשלח: שגיאה, והנעילה משתחררת', !!r1.error && !mails.length && !Object.keys(db).some((k) => k.includes('/sends/')), r1);
r2 = await call(pack); check('ואז ניסיון חוזר שולח', by(r2, 'fanB').app === 'written' && mails.length === 2, r2);
for (const k of Object.keys(db)) if (k.includes('/sends/')) db[k].done = false; delete db['members/fanB/inbox/msg_test01'];
r2 = await call(pack);
check('הראשון לא דיווח: נבדק בתיבה, פוש/מייל לא ידוע, בלי שליחה', by(r2, 'fanA').app === 'written' && by(r2, 'fanB').app === 'failed' && by(r2, 'fanA').push === null && mails.length === 2, r2);

console.log(`\n${fail ? '✗' : '✅'} ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
