// §836 - הטבה של עסק שלא ב-SITES: המכירות מהמפתח שב-shopKeys, גם אם התחבר באמצע ההטבה.
// הרצה: node worker/test/carouselstats836.test.mjs
import assert from 'node:assert/strict';
import { handleBizCarouselStats } from '../src/carouselstats.js';
import { couponSalesRangeBiz } from '../src/benefitsales.js';

const L = 'laretlaret', H = `ben_2026-12-02_${L}`;
const docs = new Map([
  [`businesses/${L}`, { discountCode: 'MTA40' }],
  [`carouselHistory/${H}`, { kind: 'ben', bizId: L, start: '2026-12-02', end: '2026-12-15', code: 'MTA40', site: '', store: true }],
  ['storeRedemptions/1', { bizId: L, benStart: '2026-12-02' }], ['storeRedemptions/2', { bizId: L, benStart: '2026-01-01' }]]);
let conn = false, now = Date.parse('2026-12-02T12:00:00+02:00');
const d = {
  getToken: async () => 't', verifyAdmin: async () => 'a', now: () => now, events: async () => [], sales: async () => assert.fail('site ריק'),
  salesBiz: async (b, c, f, t) => { assert.deepEqual([b, c, f, t], [L, 'MTA40', '2026-12-02', '2026-12-15']); return conn ? { orders: 2, revenue: 300 } : null; },
  get: async (e, t, p) => (docs.has(p) ? { id: p.split('/').pop(), fields: docs.get(p) } : null),
  patch: async (e, t, p, f) => { docs.set(p, f); }, createWithId: async () => false,
  query: async (e, t, c, f, v) => [...docs].filter(([p, x]) => p.startsWith(c + '/') && x[f] === v).map(([p, x]) => ({ id: p.split('/').pop(), fields: x })),
};
const go = async () => (await handleBizCarouselStats({ admin: true, bizId: L }, {}, d)).items[0].stats;
let s = await go();
assert.equal(s.sales, undefined); assert.equal(s.store.n, 1);
conn = true; now += 4 * 3600e3; s = await go();
assert.deepEqual(s.sales, { orders: 2, revenue: 300 });
console.log('✓ לפני החיבור בלי מכירות; אחרי החיבור הן נכנסות לאותה הטבה');

// הקריאה האמיתית: המפתח נשלח רק לכתובת ששמורה איתו
const calls = []; let key = null;
globalThis.fetch = async (u, o) => {
  u = String(u); calls.push([u, o && o.headers && o.headers.Authorization]);
  if (u.includes('firestore.googleapis')) return key ? new Response(JSON.stringify({ name: 'x/shopKeys/' + L, fields: key })) : new Response('{}', { status: 404 });
  return new Response(JSON.stringify(u.includes('/coupons?') ? [{ id: 9 }] : { totals: { orders_count: 2, net_revenue: 300 } }));
};
const args = [L, 'MTA40', '2026-12-02', '2026-12-15', { FIREBASE_PROJECT_ID: 'p' }, 't'];
assert.equal(await couponSalesRangeBiz(...args), null);
const sv = (x) => ({ stringValue: x });
key = { platform: sv('woocommerce'), base: sv('https://laret.co.il'), creds: { mapValue: { fields: { ck: sv('ck_1'), cs: sv('cs_1') } } } };
calls.length = 0;
assert.deepEqual(await couponSalesRangeBiz(...args), { orders: 2, revenue: 300 });
const wc = calls.slice(1);
assert.ok(wc.length === 2 && wc.every(([u, a]) => u.startsWith('https://laret.co.il/') && a === 'Basic ' + btoa('ck_1:cs_1')));
console.log('✓ shopKeys → WooCommerce');
