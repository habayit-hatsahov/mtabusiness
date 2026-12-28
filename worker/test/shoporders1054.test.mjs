// §1054 - הזמנה שהאתר שולח: סוד, קוד, זיהוי לפי טלפון, ביטול, מחיקת טלפון - ועד דף העסקאות והמטבעות. Firestore מדומה דרך fetch.
import assert from 'node:assert/strict';
import { handleShopOrder, purgeOrderPhones, sha256 } from '../src/shoporders.js';
import { handleOnlineShops, markPush } from '../src/onlineshops.js';
import { entriesOf, balOf } from '../src/gifts.js';
const docs = new Map(), P = 'projects/p/databases/(default)/documents/';
const enc = (v) => v == null ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { doubleValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encF(v) } };
const encF = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = (v) => 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : 'mapValue' in v ? decF(v.mapValue.fields || {}) : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : Object.values(v)[0];
const decF = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, dec(v)]));
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s }), D = (k) => ({ name: P + k, fields: encF(docs.get(k)) });
globalThis.fetch = async (u, o = {}) => {
  u = String(u); if (u.includes('accounts:lookup')) return J({ users: [{ localId: 'ADMINADMIN1' }] });
  if (!u.includes('firestore.googleapis.com')) throw new Error('רשת לא צפויה: ' + u);
  if (u.endsWith(':runQuery')) { const q = JSON.parse(o.body).structuredQuery, fs = q.where.compositeFilter ? q.where.compositeFilter.filters : [q.where]; return J([...docs.keys()].filter((k) => k.startsWith(q.from[0].collectionId + '/') && fs.every(({ fieldFilter: f }) => docs.get(k)[f.field.fieldPath] === dec(f.value))).slice(0, q.limit).map((k) => ({ document: D(k) }))); }
  const k = decodeURIComponent(new URL(u).pathname.split('/documents/')[1]), m = o.method || 'GET';
  if (m === 'PATCH') { docs.set(k, { ...docs.get(k), ...decF(JSON.parse(o.body).fields) }); return J(D(k)); }
  if (m === 'DELETE') { docs.delete(k); return J({}); }
  if (!k.includes('/')) return J({ documents: [...docs.keys()].filter((x) => x.startsWith(k + '/')).map(D) });
  return docs.has(k) ? J(D(k)) : J({}, 404);
};
const env = { FIREBASE_PROJECT_ID: 'p', RATE_LIMIT_KV: { get: async () => ({ token: 't', exp: 9e12 }), put: async () => {} } };
const B = 'BizAAAAAAAAAA1', OWN = 'ownerOWNER1', FAN = 'fanFANfan11', PEND = 'pendPEND111', T1 = 'twinTWIN111', T2 = 'twinTWIN222';
docs.set('businesses/' + B, { name: 'חנות', status: 'approved', discountCode: 'Yellow5', website: 'https://shop.test', ownerMemberId: OWN });
docs.set('onlineShops/' + B, { platform: 'woocommerce', open: true, base: 'https://shop.test', stage: 'sent' });
const mem = (id, firstName, lastName, phone, status = 'approved') => docs.set('members/' + id, { firstName, lastName, phone, status });
docs.set('members/ADMINADMIN1', { isAdmin: true, firstName: 'מ', lastName: 'נ' });
mem(FAN, 'דני', 'כהן', '050-1111111'); mem(OWN, 'בעל', 'עסק', '0502222222'); mem(PEND, 'עוד', 'לא', '0503333333', 'pending'); mem(T1, 'אב', 'לוי', '0504444444'); mem(T2, 'בן', 'לוי', '+972504444444');
const admin = (b) => handleOnlineShops({ idToken: 'x', ...b }, env), so = (o) => docs.get(`shopOrders/${B}_${o}`), cb = (o) => docs.get(`couponBuyers/k:${B}:${o}`);
const coins = (id) => balOf(entriesOf({ buyers: [...docs].filter(([k, f]) => k.startsWith('couponBuyers/') && f.memberId === id).map(([, fields]) => ({ fields })) }));

const pk = await admin({ action: 'pushKey', bizId: B }); assert.ok(pk.ok, pk.error); assert.equal(pk.code, 'Yellow5');
assert.equal(docs.get('shopPush/' + B).hash, await sha256(pk.secret)); assert.ok(!JSON.stringify([...docs]).includes(pk.secret), 'הסוד לא נשמר');
const send = (body, key = pk.secret) => handleShopOrder({ shop: B, key, body, onConnect: (t, id) => markPush(env, t, id) }, env);
const order = (n, phone, x = {}) => send({ order: String(n), code: 'yellow5', amount: 120.5, status: 'processing', date: 1798000000, first: 'אמא', last: 'של דני', phone, ...x });

assert.equal((await send({ ping: true }, 'A'.repeat(44))).status, 401); assert.equal(docs.get('onlineShops/' + B).connMode, undefined);
assert.ok((await send({ ping: true })).connected); assert.equal(docs.get('onlineShops/' + B).connMode, 'push'); assert.equal(docs.get('onlineShops/' + B).showProducts, true);
// בלי הקוד שלנו - לא נשמר כלום
assert.ok((await order(1, '0501111111', { code: 'OTHER' })).ignored); assert.equal(so(1), undefined);
// חבר מאושר אחד, גם כשהטלפון כתוב אחרת - שיוך לבד, בלי טלפון, 5 מטבעות
assert.equal((await order(2, '+972 50-111-1111')).matched, true); assert.equal(cb(2).memberId, FAN); assert.equal(so(2).phone, null); assert.equal(coins(FAN), 5);
await order(2, '0501111111', { status: 'completed' }); assert.equal(coins(FAN), 5, 'אותה הזמנה פעמיים');
// לא מאושר / שני מאושרים / לא מוכר - הטלפון מחכה למנהל
for (const [n, p] of [[3, '0503333333'], [4, '0504444444'], [5, '0509999999']]) { assert.equal((await order(n, p)).matched, false); assert.equal(so(n).phone, p); assert.equal(cb(n), undefined); }
// בעל העסק קונה אצל עצמו - משויך, בלי מטבעות
await order(6, '0502222222'); assert.equal(cb(6).own, true); assert.equal(coins(OWN), 0);
// ביטול באתר, וחזרה
await send({ order: '2', code: 'yellow5', status: 'refunded' }); assert.ok(cb(2).cancelledAt); assert.equal(coins(FAN), 0);
await order(2, '0501111111', { status: 'completed' }); assert.equal(cb(2).cancelledAt, null); assert.equal(coins(FAN), 5);
assert.ok((await send({ order: '77', code: 'yellow5', status: 'cancelled' })).ignored);
// דף העסקאות
let r = await admin({ action: 'redemptions' }); assert.ok(r.ok, r.error); let row = r.rows.find((x) => x.id === B), of = (n) => row.list.find((x) => x.orderNo === String(n));
assert.equal(row.conn, 'push'); assert.equal(row.orders, 5); assert.equal(row.revenue, 602.5); assert.equal(of(2).buyer.by, 'phone'); assert.equal(of(2).phone, ''); assert.equal(of(3).phoneHits[0].status, 'pending'); assert.equal(of(4).phoneHits.length, 2); assert.equal(of(5).phone, '0509999999');
// המנהל: לא מאושר נחסם, מאושר משויך, דחייה - והטלפון נמחק
const buyer = (n, memberId) => admin({ action: 'setBuyer', key: `k:${B}:${n}`, memberId });
assert.match((await buyer(3, PEND)).error, /מאושר/); assert.equal(so(3).phone, '0503333333');
assert.ok((await buyer(5, FAN)).ok); assert.equal(so(5).phone, null); assert.equal(cb(5).bizId, B); assert.equal(coins(FAN), 10);
assert.ok((await admin({ action: 'setNone', key: `k:${B}:3` })).ok); assert.equal(so(3).phone, null); await order(3, '0503333333', { status: 'completed' }); assert.equal(so(3).phone, null, 'אחרי דחייה הטלפון לא חוזר');
r = await admin({ action: 'redemptions' }); row = r.rows.find((x) => x.id === B); assert.equal(of(3).none, true);
// שיוך שהמנהל ביטל לא חוזר לבד
await buyer(2, ''); await order(2, '0501111111', { status: 'completed' }); assert.equal(cb(2), undefined);
// 30 יום
assert.equal(await purgeOrderPhones(env), 0); docs.get(`shopOrders/${B}_4`).phoneUntil = '2026-01-01T00:00:00Z';
assert.equal(await purgeOrderPhones(env), 1); assert.equal(so(4).phone, null); assert.ok(so(4).orderNo); await order(4, '0504444444', { status: 'completed' }); assert.equal(so(4).phone, null);
// סוד חדש מבטל את הקודם
await admin({ action: 'pushKey', bizId: B }); assert.equal((await order(9, '0501111111')).status, 401);
console.log('✓ הזמנות מהאתר: סוד, קוד, טלפון, ביטול, מנהל, 30 יום');
