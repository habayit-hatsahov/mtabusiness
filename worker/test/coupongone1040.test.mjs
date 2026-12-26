// §1040 - הזמנה שבוטלה באתר של העסק: יוצאת מהרכישות (כמו קודם) ומופיעה ב-gone. החזר חלקי / תשלום שנכשל - לא "בוטלה".
import assert from 'node:assert/strict';
import { couponSales } from '../src/onlineshops.js';
const J = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
let H; globalThis.fetch = async (u) => H(String(u));
const B = 'BizAAAAAAAAAA1', keys = (r) => r.list.map((x) => x.key);
H = (u) => u.includes('access_token') ? J({ access_token: 'x' }) : J({ data: { orders: { nodes: [['1', null, 'PAID'], ['2', '2026-12-20', 'PAID'], ['3', null, 'REFUNDED'], ['4', null, 'PARTIALLY_REFUNDED']].map(([id, c, s]) => ({ legacyResourceId: id, createdAt: '2026-12-19', cancelledAt: c, displayFinancialStatus: s, currentTotalPriceSet: { shopMoney: { amount: '100' } } })) } } });
let r = await couponSales({ platform: 'shopify', base: 'https://a', creds: { shop: 'a.myshopify.com', clientId: '1', clientSecret: '2' } }, 'YZ', B);
assert.ok(r.ok, r.err); assert.deepEqual(r.gone, ['k:' + B + ':2', 'k:' + B + ':3']); assert.deepEqual(keys(r), ['k:' + B + ':1']);
H = () => J({ items: [['1', 'complete'], ['2', 'canceled'], ['3', 'closed']].map(([e, status]) => ({ entity_id: e, status, grand_total: 50, created_at: '2026-12-19' })) });
r = await couponSales({ platform: 'magento', base: 'https://b', creds: { token: 't' } }, 'YZ', B);
assert.ok(r.ok, r.err); assert.deepEqual(r.gone, ['k:' + B + ':2', 'k:' + B + ':3']); assert.equal(r.orders, 1);
H = (u) => u.includes('/coupons') ? J([{ id: 9 }]) : u.includes('orders/stats') ? J({ totals: { orders_count: 1, net_revenue: 80 } }) : u.includes('reports/orders') ? J([['1', 'completed'], ['2', 'wc-refunded'], ['3', 'cancelled'], ['4', 'failed']].map(([order_id, status]) => ({ order_id, status, net_total: 80 }))) : J([]);
r = await couponSales({ platform: 'woocommerce', base: 'https://c', creds: { ck: 'a', cs: 'b' } }, 'YZ', B);
assert.ok(r.ok, r.err); assert.deepEqual(r.gone, ['k:' + B + ':2', 'k:' + B + ':3']); assert.deepEqual(keys(r), ['k:' + B + ':1']);
console.log('✓ ביטולים: Shopify, Magento, WooCommerce');
