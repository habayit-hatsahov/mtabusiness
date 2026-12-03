// §838 - רכישות באתר שמעדכנים ידנית (עסק בלי חיבור). הרצה: node worker/test/manualsales838.test.mjs
import assert from 'node:assert/strict';
import { handleBenefitSales } from '../src/benefitsales.js';
import { handleBizCarouselStats } from '../src/carouselstats.js';

const L = 'laretlaret', P = `carouselHistory/ben_2026-12-02_${L}`;
const docs = new Map([[`businesses/${L}`, {}], [P, { kind: 'ben', bizId: L, start: '2026-12-02', end: '2026-12-15', code: 'MTA40', site: '', store: true }]]);
let live = null;
const get = async (e, t, p) => (docs.has(p) ? { id: p.split('/').pop(), fields: docs.get(p) } : null);
const patch = async (e, t, p, f) => { docs.set(p, { ...(docs.get(p) || {}), ...f }); };
const d = { admin: async (e, tok) => { if (tok !== 'A') throw new Error('x'); }, getToken: async () => 't', get, patch };
const d2 = { getToken: async () => 't', verifyAdmin: async () => 1, now: () => Date.parse('2026-12-04T12:00:00+02:00'), events: async () => [], sales: async () => null, salesBiz: async () => live,
  get, patch, createWithId: async () => false, query: async (e, t, c, f, v) => [...docs].filter(([p, x]) => p.startsWith(c + '/') && x[f] === v).map(([p, x]) => ({ id: p.split('/').pop(), fields: x })) };
globalThis.fetch = async () => new Response('{}', { status: 404 });   // shopKeys - אין
const set = (o) => handleBenefitSales({ idToken: 'A', action: 'setManual', bizId: L, from: '2026-12-02', day: '2026-12-03', orders: 2, revenue: 500, ...o }, { FIREBASE_PROJECT_ID: 'p' }, d);
const card = async () => (await handleBizCarouselStats({ admin: true, bizId: L }, {}, d2)).items[0].stats.sales;

assert.equal(await card(), undefined);
assert.equal((await set({ idToken: 'B' })).error, 'not_admin');
for (const o of [{ orders: -1 }, { orders: 1.5 }, { orders: '2' }, { revenue: -5 }, { revenue: NaN }]) assert.equal((await set(o)).error, 'bad_amount');
assert.equal((await set({ day: '2026-12-16' })).error, 'bad_dates');
assert.equal((await set({ from: '2026-12-01' })).error, 'not_found');
assert.equal(docs.get(P).manualSales, undefined);
await set(); await set({ day: '2026-12-04', orders: 1, revenue: 0 });
assert.deepEqual(await card(), { orders: 3, revenue: 500, manual: true });   // מיד, למרות המטמון
await set({ orders: 4, revenue: 900.5 });   // אותו יום - מחליף
assert.deepEqual(await card(), { orders: 5, revenue: 900.5, manual: true });
const r = await handleBenefitSales({ idToken: 'A', bizId: L, code: 'MTA40', from: '2026-12-02', to: '2026-12-04' }, { FIREBASE_PROJECT_ID: 'p' }, d);
assert.equal(r.error, 'not_connected'); assert.equal(r.manual.days.length, 2);
await set({ orders: 0, revenue: 0 });
assert.deepEqual(await card(), { orders: 1, revenue: 0, manual: true });
live = { orders: 9, revenue: 99 }; docs.delete(`carouselStats/ben_2026-12-02_${L}`);
assert.deepEqual(await card(), live);
assert.equal(docs.get(P).code, 'MTA40');
console.log('✓ הרשאה, תקינות, החלפה, מחיקה, כרטיס מיד, אתר מחובר גובר');
