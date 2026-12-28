// §1055 - פתיחת קוד מול קנייה: שני המקורות, התקופה בקרוסלה, חלון הזמן, הסדר, ועד התשובה של דף העסקאות. Firestore מדומה דרך fetch.
import assert from 'node:assert/strict';
import { loadOpens, whoOpened, openList } from '../src/codeopens.js';
import { handleOnlineShops } from '../src/onlineshops.js';
const M = 60e3, H = 60 * M, T = Date.parse('2026-12-20T13:17:00Z'), iso = (t) => new Date(t).toISOString();
const ev = (m, t, x) => ({ memberId: m, createdAt: iso(t), ...x }), A = 'BizAAAAAAAAAA1', B = 'BizBBBBBBBBBB2';
const db = [ev('m1', T - 20 * M, { type: 'benefitRedeem', bizId: A, channel: 'open' }), ev('m1', T - 19 * M, { type: 'benefitRedeem', bizId: A, channel: 'couponCopy' }), ev('m2', T - 5 * M, { type: 'benefitRedeem', bizId: A, channel: 'open' }),
  ev('m3', T - 73 * H, { type: 'benefitRedeem', bizId: A, channel: 'open' }), ev('m4', T + 16 * M, { type: 'benefitRedeem', bizId: A, channel: 'open' }), ev('m5', T - H, { type: 'benefitRedeem', bizId: A, channel: 'dealCode' }), ev('m6', T - H, { type: 'benefitRedeem', bizId: A, channel: 'contactPhone' }),
  ev('m7', T - 2 * H, { type: 'carousel', blockId: 'ben', channel: 'coupon' }), ev('m8', T - 2 * H, { type: 'carousel', blockId: 'fan', channel: 'coupon' }), ev('m9', Date.parse('2026-12-10T10:00:00Z'), { type: 'carousel', blockId: 'ben', channel: 'copy' })];
const events = async (e, t, eq) => db.filter((x) => Object.entries(eq).every(([k, v]) => x[k] === v));
const hist = [{ kind: 'ben', bizId: A, start: '2026-12-16', end: '2026-12-31', code: 'X' }, { kind: 'ben', bizId: B, start: '2026-12-02', end: '2026-12-15', code: '' }];
const { opens, failed } = await loadOpens({}, 't', [A, B], hist, { events });
assert.equal(failed.size, 0); assert.deepEqual([...new Set(opens[A].map((e) => e.m))].sort(), ['m1', 'm2', 'm3', 'm4', 'm7']); assert.equal(opens[B].length, 0, 'תקופה בלי קוד קופון לא נספרת');
const w = whoOpened(opens[A], iso(T), ['m7']);
assert.deepEqual(w.map((x) => x.id), ['m7', 'm1', 'm2'], 'אותו שם, אחריו מי שהעתיק, אחריו הקרוב'); assert.equal(w[0].same, true); assert.equal(w[0].car, true); assert.equal(w[1].mins, 19); assert.equal(w[1].copied, true); assert.equal(w[2].copied, false);
assert.deepEqual(whoOpened(opens[A], ''), []);
const l = openList(opens[A], [{ key: 'k1', at: iso(T), m: 'm1' }], { since: T - 30 * 24 * H, skip: ['m2'] });
assert.equal(l.filter((x) => x.m === 'm1').length, 1, 'פתיחה והעתקה באותו יום = שורה אחת'); assert.equal(l.find((x) => x.m === 'm1').order, 'k1'); assert.ok(!l.some((x) => x.m === 'm2')); assert.equal(l.filter((x) => x.order).length, 1);
const bad = await loadOpens({}, 't', [A], hist, { events: async (e, t, eq) => { if (eq.type === 'carousel') throw 1; return []; } }); assert.ok(bad.failed.has(A), 'קריאה שנכשלה לא נראית כמו "אף אחד לא פתח"');

// דרך הפעולה האמיתית
const docs = new Map(), P = 'projects/p/databases/(default)/documents/';
const enc = (v) => v == null ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { doubleValue: v } : { mapValue: { fields: encF(v) } }, encF = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s }), D = (k) => ({ name: P + k, fields: encF(docs.get(k)) });
globalThis.fetch = async (u, o = {}) => {
  u = String(u); if (u.includes('accounts:lookup')) return J({ users: [{ localId: 'ADMINADMIN1' }] });
  if (u.endsWith(':runQuery')) { const q = JSON.parse(o.body).structuredQuery, fs = q.where.compositeFilter ? q.where.compositeFilter.filters : [q.where]; return J([...docs.keys()].filter((k) => k.startsWith(q.from[0].collectionId + '/') && fs.every(({ fieldFilter: f }) => docs.get(k)[f.field.fieldPath] === Object.values(f.value)[0])).map((k) => ({ document: D(k) }))); }
  const k = decodeURIComponent(new URL(u).pathname.split('/documents/')[1]);
  if (!k.includes('/')) return J({ documents: [...docs.keys()].filter((x) => x.startsWith(k + '/')).map(D) });
  return docs.has(k) ? J(D(k)) : J({}, 404);
};
const env = { FIREBASE_PROJECT_ID: 'p', RATE_LIMIT_KV: { get: async () => ({ token: 't', exp: 9e12 }), put: async () => {} } }, now = Date.now();
docs.set('businesses/' + A, { name: 'חנות', status: 'approved', discountCode: 'X', ownerMemberId: 'ownerOWNER1' });
docs.set('onlineShops/' + A, { platform: 'wixstore', connMode: 'mail', mailKey: 'abc', stage: 'live' });
docs.set('carouselHistory/a', { kind: 'ben', bizId: A, start: iso(now - 9 * 24 * H).slice(0, 10), end: iso(now + 9 * 24 * H).slice(0, 10), code: 'X' });
const mem = (id, firstName, lastName, x = {}) => docs.set('members/' + id, { firstName, lastName, status: 'approved', ...x });
mem('ADMINADMIN1', 'מ', 'נ', { isAdmin: true }); mem('twinTWIN111', 'דני', 'כהן'); mem('twinTWIN222', 'דני', 'כהן'); mem('otherOTHER1', 'רון', 'אביב');
let n = 0; const put = (m, t, channel) => docs.set('events/e' + n++, { type: 'carousel', blockId: 'ben', channel, memberId: m, createdAt: iso(t) });
put('twinTWIN222', now - 3 * H, 'copy'); put('otherOTHER1', now - 2.2 * H, 'coupon'); put('ADMINADMIN1', now - 5 * H, 'coupon');
docs.set('couponMails/mailMAIL0001', { bizId: A, at: iso(now - 2 * H), amount: 90, orderNo: '1', customer: 'דני כהן' });
const r = await handleOnlineShops({ idToken: 'x', action: 'redemptions' }, env); assert.ok(r.ok, r.error);
const row = r.rows.find((x) => x.id === A), x = row.list[0];
assert.equal(x.member.many, 2, 'שני חברים באותו שם'); assert.equal(x.openers[0].id, 'twinTWIN222', 'הפתיחה מכריעה מי מהם'); assert.equal(x.openers[0].same, true); assert.equal(x.openers[0].name, 'דני כהן'); assert.equal(x.openers.length, 3);
assert.ok(!('_same' in x)); assert.equal(row.opens.length, 2, 'בלי המנהל'); assert.equal(row.opensErr, undefined); assert.equal(x.buyer, undefined, 'הצעה בלבד');
console.log('ok codeopens1055');
