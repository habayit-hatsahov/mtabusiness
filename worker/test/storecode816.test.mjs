// §816 – קוד אישי לקנייה בחנות. הוורקר האמיתי (storecode.js) מול Firestore בזיכרון.
// הרצה: node worker/test/storecode816.test.mjs
import assert from 'node:assert/strict';
import { handleStoreCode, handleStoreStatus, handleStoreFanAmount, handleStoreInfo, handleStoreVerify, handleStoreAmount, handleStoreAdmin, runStoreAsks, CODE_TTL_MS, ASK_AFTER_MS } from '../src/storecode.js';

const BIZ = 'Tk69An2mwkpNMSjZYVEa', TOK = 'tok_abcdefghijklmnop';
function mkDb(nowRef) {
  const docs = new Map(); let auto = 0; const pushes = [];
  const iso = (v) => (v instanceof Date ? v.toISOString() : v);
  const norm = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, iso(v)]));
  docs.set('members/fan1', { status: 'approved', firstName: 'דני', lastName: 'כהן', nativePushTokens: { a: { token: 'x' } } });
  docs.set('members/fan2', { status: 'pending', firstName: 'רון', lastName: 'לוי' });
  docs.set('homeCarousel/current', { ben: { start: '2026-12-02', end: '2026-12-15', store: { name: 'לרט' }, biz: [{ id: BIZ, name: 'לרט - LS2' }] } });
  docs.set(`storeLinks/${TOK}`, { bizId: BIZ, bizName: 'לרט', branches: ['דרך שלמה 93', 'יצחק שדה 26'], active: true });
  const codes = [1234, 1234, 5678, 4321, 1111, 2222, 3333];
  const d = {
    getToken: async () => 't',
    uid: async (env, tok) => { if (!tok || tok === 'bad') throw new Error('x'); return tok; },
    get: async (env, t, p) => (docs.has(p) ? { id: p.split('/').pop(), fields: { ...docs.get(p) } } : null),
    patch: async (env, t, p, f) => { docs.set(p, { ...(docs.get(p) || {}), ...norm(f) }); },
    create: async (env, t, col, f) => { const id = 'r' + (++auto); docs.set(`${col}/${id}`, norm(f)); return id; },
    createWithId: async (env, t, col, id, f) => { const p = `${col}/${id}`; if (docs.has(p)) return false; docs.set(p, norm(f)); return true; },
    query: async (env, t, col, field, val) => [...docs.entries()].filter(([p, v]) => p.startsWith(col + '/') && v[field] === val).map(([p, v]) => ({ id: p.split('/').pop(), fields: { ...v } })),
    push: async (env, t, tokens, payload) => { pushes.push(payload); return { sent: 1, failed: 0, deadKeys: [] }; },
    now: () => nowRef.t, rand: () => codes.shift() ?? 9999,
  };
  return { d, docs, pushes };
}
const env = {};
let n = 0; const ok = (m) => { n++; console.log('✓', m); };
const T0 = Date.parse('2026-12-02T10:00:00+02:00');

{ // לפני ההטבה / עסק אחר / לא מאושר / לא מחובר
  const now = { t: Date.parse('2026-12-01T12:00:00+02:00') }, { d } = mkDb(now);
  assert.equal((await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d)).error, 'not_live');
  now.t = T0;
  assert.equal((await handleStoreCode({ idToken: 'fan1', bizId: 'other' }, env, d)).error, 'not_live');
  assert.equal((await handleStoreCode({ idToken: 'fan2', bizId: BIZ }, env, d)).error, 'not_member');
  assert.equal((await handleStoreCode({ idToken: 'bad', bizId: BIZ }, env, d)).error, 'not_signed_in');
  assert.equal((await handleStoreCode({ idToken: 'demo_x', bizId: BIZ }, env, d)).error, 'not_member');
  ok('קוד רק לחבר מאושר, רק כשההטבה של העסק באוויר');
}
{ // מסלול מלא: קוד → אימות → סכום מהחנות → האוהד לא נשאל
  const now = { t: T0 }, { d, docs, pushes } = mkDb(now);
  const c = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  assert.equal(c.code, '1234'); assert.equal(c.exp, T0 + CODE_TTL_MS);
  // קוד שני לאוהד אחר מקבל מספר אחר (1234 תפוס)
  const c2 = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  assert.equal(c2.code, '5678');
  assert.equal((await handleStoreStatus({ idToken: 'fan1', bizId: BIZ, code: '1234' }, env, d)).state, 'waiting');
  assert.equal((await handleStoreStatus({ idToken: 'fan2', bizId: BIZ, code: '1234' }, env, d)).state, 'none');
  assert.equal((await handleStoreVerify({ t: 'tok_wrongwrongwrong', code: '1234' }, env, d)).error, 'bad_link');
  assert.equal((await handleStoreVerify({ t: TOK, code: '9999' }, env, d)).error, 'bad_code');
  const v = await handleStoreVerify({ t: TOK, code: '1234' }, env, d);
  assert.equal(v.ok, true); assert.equal(v.name, 'דני כהן'); assert.deepEqual(v.branches, ['דרך שלמה 93', 'יצחק שדה 26']);
  assert.equal((await handleStoreVerify({ t: TOK, code: '1234' }, env, d)).error, 'used');
  const st = await handleStoreStatus({ idToken: 'fan1', bizId: BIZ, code: '1234' }, env, d);
  assert.equal(st.state, 'redeemed'); assert.equal(st.ask, false); assert.equal(st.rid, v.rid);
  assert.equal((await handleStoreAmount({ t: TOK, rid: v.rid, amount: 640 }, env, d)).error, 'bad_branch');
  assert.equal((await handleStoreAmount({ t: TOK, rid: v.rid, branch: 'רחוב אחר', amount: 640 }, env, d)).error, 'bad_branch');
  assert.equal((await handleStoreAmount({ t: TOK, rid: v.rid, branch: 'דרך שלמה 93', amount: 0 }, env, d)).error, 'bad_amount');
  assert.equal((await handleStoreAmount({ t: TOK, rid: v.rid, branch: 'דרך שלמה 93', amount: 640 }, env, d)).ok, true);
  const r = docs.get(`storeRedemptions/${v.rid}`);
  assert.equal(r.amount, 640); assert.equal(r.branch, 'דרך שלמה 93'); assert.equal(r.pendingAsk, false);
  // האוהד מנסה להזין – לא דורס
  assert.equal((await handleStoreFanAmount({ idToken: 'fan1', rid: v.rid, amount: 999 }, env, d)).kept, 'store');
  assert.equal(docs.get(`storeRedemptions/${v.rid}`).fanAmount, 0);
  now.t = T0 + ASK_AFTER_MS + 60000;
  const a = await runStoreAsks(env, 't', d);
  assert.equal(a.pushed, 0); assert.equal(pushes.length, 0);
  const info = await handleStoreInfo({ t: TOK }, env, d);
  assert.equal(info.live, true); assert.equal(info.rows.length, 1); assert.equal(info.rows[0].amount, 640);
  ok('קוד → זכאי + שם → סניף + סכום; קוד משומש נדחה; האוהד לא נשאל ולא דורס');
}
{ // בלי סכום מהחנות: "סיום בלי סכום" → האוהד נשאל מיד בגיליון; פוש אחרי 30 דק'; האוהד מזין
  const now = { t: T0 }, { d, docs, pushes } = mkDb(now);
  const c = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  const v = await handleStoreVerify({ t: TOK, code: c.code }, env, d);
  assert.equal((await handleStoreStatus({ idToken: 'fan1', rid: v.rid }, env, d)).ask, false);
  await handleStoreAmount({ t: TOK, rid: v.rid, branch: 'יצחק שדה 26', none: true }, env, d);
  assert.equal((await handleStoreStatus({ idToken: 'fan1', rid: v.rid }, env, d)).ask, true);
  now.t = T0 + 10 * 60000;
  assert.equal((await runStoreAsks(env, 't', d)).pushed, 0);   // עוד לא 30 דק'
  now.t = T0 + ASK_AFTER_MS + 1000;
  assert.equal((await runStoreAsks(env, 't', d)).pushed, 1);
  assert.match(pushes[0].title, /לרט/); assert.match(pushes[0].body, /^דני, /); assert.equal(pushes[0].data.link, '/home.html?wk=ben');
  assert.equal((await runStoreAsks(env, 't', d)).pushed, 0);   // פעם אחת בלבד
  assert.equal((await handleStoreFanAmount({ idToken: 'fan2', rid: v.rid, amount: 500 }, env, d)).error, 'not_found');
  assert.equal((await handleStoreFanAmount({ idToken: 'fan1', rid: v.rid, amount: 720 }, env, d)).ok, true);
  const st = await handleStoreStatus({ idToken: 'fan1', rid: v.rid }, env, d);
  assert.equal(st.fanAmount, 720); assert.equal(st.ask, false);
  ok('בלי סכום מהחנות – האוהד נשאל (גיליון מיד, פוש אחרי 30 דק\' פעם אחת) ומזין');
}
{ // קוד שפג: לא מתקבל; המספר ממוחזר לאוהד הבא
  const now = { t: T0 }, { d } = mkDb(now);
  const c = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  now.t = T0 + CODE_TTL_MS + 1000;
  assert.equal((await handleStoreVerify({ t: TOK, code: c.code }, env, d)).error, 'bad_code');
  assert.equal((await handleStoreStatus({ idToken: 'fan1', bizId: BIZ, code: c.code }, env, d)).state, 'expired');
  // הבא בתור בהגרלה = 1234 שוב (רשימת הקודים בבדיקה) – תפוס אבל פג → ממוחזר
  const c2 = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  assert.equal(c2.code, '1234');
  assert.equal((await handleStoreStatus({ idToken: 'fan1', bizId: BIZ, code: '1234' }, env, d)).state, 'waiting');
  ok('קוד שפג נדחה, והמספר ממוחזר');
}
{ // מרכז הניהול – מנהל בלבד; קישור + מימושים של העסק
  const now = { t: T0 }, { d, docs } = mkDb(now);
  d.admin = async (env, tok) => { if (tok !== 'admin') throw new Error('not_admin'); return tok; };
  d.list = async (env, t, col) => [...docs.entries()].filter(([p]) => p.startsWith(col + '/')).map(([p, v]) => ({ id: p.split('/').pop(), fields: { ...v } }));
  const c = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  const v = await handleStoreVerify({ t: TOK, code: c.code }, env, d);
  await handleStoreAmount({ t: TOK, rid: v.rid, branch: 'דרך שלמה 93', amount: 300 }, env, d);
  assert.equal((await handleStoreAdmin({ idToken: 'fan1', bizId: BIZ }, env, d)).error, 'not_admin');
  const a = await handleStoreAdmin({ idToken: 'admin', bizId: BIZ }, env, d);
  assert.equal(a.links[0].t, TOK); assert.equal(a.rows.length, 1); assert.equal(a.rows[0].amount, 300); assert.equal(a.rows[0].memberId, 'fan1');
  ok('מרכז הניהול: רק מנהל; הקישור והמימושים');
}
console.log(`\n${n}/5 עברו`);
