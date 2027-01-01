// §1069 - מוצרים מפיד: קריאה, הסתרת קבוצות אחרות, לשוניות, שמירת הקישור רק אחרי בדיקה, ושהקישור לא חוזר למסך. רשת ו-Firestore מדומים
import assert from 'node:assert/strict';
import { isRival, isMta, feedUrlOk, loadFeed, buildFeedShop, feedCats } from '../src/feedshop.js';
import { handleOnlineShops, handleBizShop, handleShopOwner } from '../src/onlineshops.js';
const docs = new Map(), kv = new Map(), P = 'projects/p/databases/(default)/documents/', BASE = 'https://www.shop.test', FEED = BASE + '/feed.asp?key=SECRETKEY&p=1';
const enc = (v) => v == null ? { nullValue: null } : v instanceof Date ? { timestampValue: v.toISOString() } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { doubleValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encF(v) } };
const encF = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = (v) => 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : 'mapValue' in v ? decF(v.mapValue.fields || {}) : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : Object.values(v)[0];
const decF = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, dec(v)]));
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s }), D = (k) => ({ name: P + k, fields: encF(docs.get(k)) });
let feed = '', feedStatus = 200;
globalThis.fetch = async (u, o = {}) => {
  u = String(u); if (u.includes('accounts:lookup')) return J({ users: [{ localId: 'ADMINADMIN1' }] });
  if (u.startsWith(BASE)) return Object.defineProperty(new Response(feed, { status: feedStatus }), 'url', { value: u });
  if (!u.includes('firestore.googleapis.com')) throw new Error('רשת לא צפויה: ' + u);
  if (u.endsWith(':runQuery')) return J([]);
  const k = decodeURIComponent(new URL(u).pathname.split('/documents/')[1]), m = o.method || 'GET';
  if (m === 'PATCH') { docs.set(k, { ...docs.get(k), ...decF(JSON.parse(o.body).fields) }); return J(D(k)); }
  if (m === 'DELETE') { docs.delete(k); return J({}); }
  if (!k.includes('/')) return J({ documents: [...docs.keys()].filter((x) => x.startsWith(k + '/')).map(D) });
  return docs.has(k) ? J(D(k)) : J({}, 404);
};
const env = { FIREBASE_PROJECT_ID: 'p', FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({ private_key: 'x' }), RATE_LIMIT_KV: { get: async (k) => k.startsWith('bizShop2:') ? (kv.has(k) ? JSON.parse(kv.get(k)) : null) : { token: 't', exp: 9e12 }, put: async (k, v) => { kv.set(k, v); } } };
const item = (id, n, cat, o = {}) => `<item><g:id>${id}</g:id><g:product_type><![CDATA[${cat}]]></g:product_type><g:title><![CDATA[${n}]]></g:title><g:price>${o.p || 100}.00 ILS</g:price>${o.s ? `<g:sale_price>${o.s}.00 ILS</g:sale_price>` : ''}<g:availability>${o.out ? 'out_of_stock' : 'in_stock'}</g:availability><g:shipping><g:price>29.00 ILS</g:price></g:shipping><g:link><![CDATA[${o.link || BASE + '/product/' + id + '?aff=GoogleMerchant'}]]></g:link><g:image_link><![CDATA[${BASE}/images/${id}_${o.day || '01012026'}120000.jpg]]></g:image_link></item>`;
const rss = (x) => `<?xml version="1.0"?><rss version="2.0"><channel>${x.join('')}</channel></rss>`;
const items = [...Array(20)].map((_, i) => item(i + 1, 'נעל ' + (i + 1), i % 2 ? 'כדורגל > נעלי נייקי' : 'כדורסל', { s: i < 4 ? 60 : 0 }));
items.push(item(30, 'כדור חדש', 'כדורגל > כדורים', { day: '31122026' }), item(31, "צעיף בית''ר ירושלים", 'מוצרי אוהדים'), item(32, 'כובע', 'מוצרי אוהדים > מכבי חיפה'), item(33, 'צעיף מכבי תל אביב', 'מוצרי אוהדים'),
  item(34, 'אזל', 'כדורגל', { out: true }), item(35, 'ביטוח', 'בדיקה-אישופ >'), item(36, 'זר', 'כדורגל', { link: 'https://evil.test/x' }), item('A_1', "גובה 162 ס''מ", 'כדורסל'));

// ── קבוצות
for (const n of ["כדורגל בית''ר ירושלים", 'צעיף בית״ר', 'כובע מכבי חיפה', 'דגל הפועל', 'צעיף הפועל ת"א', 'מ.ס אשדוד', 'כדורסל ירושלים', 'מכבי פתח-תקווה']) assert.equal(isRival(n, ''), true, n);
for (const n of ['צעיף מכבי תל אביב', 'מחזיק מכבי ת"א', 'שעון הפועל על סוללה', 'ביתר קלות', 'כדורגל ברצלונה', 'חליפת ישראל', 'מכבי']) assert.equal(isRival(n, ''), false, n);
for (const n of ["כובע פטריה מכבי ת''א", 'מכבי ת"א - צעיף', 'סט מכבי תל אביב- צעיף', 'Maccabi Tel Aviv cap']) assert.ok(isMta(n, ''), n);
for (const n of ['מכבי חיפה', 'חוף תל אביב', 'מכבי תאילנד', 'הפועל תל אביב']) assert.ok(!isMta(n, ''), n);
assert.ok(isMta('בקבוק', 'מוצרי אוהדים > מכבי תל אביב'));
// ── כתובת הפיד: רק https ורק באתר של העסק
assert.ok(feedUrlOk(FEED, BASE) && feedUrlOk('https://shop.test/x', BASE));
for (const u of ['http://www.shop.test/x', 'https://evil.test/x', 'https://shop.test.evil.test/', 'https://u:p@www.shop.test/', 'https://www.shop.test:8080/', '', 'x']) assert.equal(feedUrlOk(u, BASE), null, u);
// ── קריאה
feed = rss(items);
const all = await loadFeed(FEED, BASE), names = all.map((p) => p.n);
assert.equal(all.length, 23); assert.equal(names[0], 'כדור חדש'); assert.ok(names.includes('גובה 162 ס"מ') && names.includes('צעיף מכבי תל אביב'));
assert.deepEqual([all.find((p) => p.id === 1).p, all.find((p) => p.id === 1).w], [60, 100]); assert.ok(all.every((p) => !p.url.includes('aff=')));
assert.equal(new Set(all.map((p) => p.id)).size, 23);

// ── שמירה מהמרכז
const B = 'BizAAAAAAAAAA1', path = 'onlineShops/' + B, admin = (b) => handleOnlineShops({ idToken: 'x', bizId: B, ...b }, env);
docs.set('members/ADMINADMIN1', { isAdmin: true });
docs.set('businesses/' + B, { name: 'חנות', status: 'pending', discountCode: 'Yellow5', website: 'www.shop.test' });
docs.set(path, { platform: 'other', platformManual: 'eshop', open: false, base: BASE, stage: 'sent' });
assert.ok((await admin({ action: 'feedSet', url: 'https://evil.test/f' })).error);
feedStatus = 403; assert.match((await admin({ action: 'feedSet', url: FEED })).error, /לא נפתח.*403/); feedStatus = 200;
feed = '<html>Loading</html>'; assert.match((await admin({ action: 'feedSet', url: FEED })).error, /חוסם/);
feed = rss(items.slice(-3)); assert.ok((await admin({ action: 'feedSet', url: FEED })).error);
assert.ok(!docs.has('shopFeeds/' + B) && !docs.get(path).feed);   // כשל לא שומר כלום
feed = rss(items);
const set = await admin({ action: 'feedSet', url: FEED });
assert.deepEqual([set.ok, set.products, set.onSale, set.live, set.rebuild], [true, 23, 4, true, null]);
assert.equal(docs.get('shopFeeds/' + B).url, FEED); assert.deepEqual([docs.get(path).showProducts, docs.get(path).stage], [true, 'sent']);
const list = JSON.stringify(await admin({ action: 'list' })); assert.ok(list.includes('setupUrl') && !list.includes('SECRETKEY'));
// ── הכרטיס
const shop = async () => { const r = await handleBizShop(new URL('https://a/biz-shop?biz=' + B), env); return { s: r.status, j: await r.json() }; };
let c = await shop(); assert.equal(c.s, 200); assert.ok(!JSON.stringify(c.j).includes('SECRETKEY'));
assert.deepEqual(c.j.tabs.map((t) => t.t), ['חדשים באתר', 'כדורגל', 'כדורסל', 'מבצעים']); assert.equal(c.j.deal.t, 'מבצעים');
assert.ok(c.j.tabs.every((t) => t.count === t.products.length && t.products.length <= 12));
// ── בחירה ידנית, חיפוש, סריקה שלא מוחקת
const cats = (await admin({ action: 'cats' })).cats; assert.deepEqual([cats[0].n, cats[1].n], ['חדשים באתר', 'מבצעים']); assert.ok(cats.some((x) => x.n === 'כדורגל › נעלי נייקי'));
const nike = cats.find((x) => x.n === 'כדורגל › נעלי נייקי');
await admin({ action: 'set', shopMode: 'manual', shopCats: [nike, cats[1]], tabPins: { ['c' + nike.id]: [{ id: 30, n: 'x' }, { id: 6, n: 'x' }] } });
c = await shop(); assert.deepEqual(c.j.tabs.map((t) => t.t), ['נעלי נייקי', 'מבצעים']); assert.deepEqual([c.j.tabs[0].products[0].id, c.j.tabs[0].products[1].id, c.j.tabs[0].pinned], [30, 6, 2]);
assert.deepEqual((await admin({ action: 'searchProducts', q: 'ירושלים' })).products, []); assert.equal((await admin({ action: 'searchProducts', q: 'מכבי' })).products.length, 1);
await admin({ action: 'scan' }); assert.ok(docs.get(path).feed && docs.get(path).base === BASE && docs.get(path).products === 23);
// ── הקישור של בעל העסק
const u = new URL((await admin({ action: 'ownerLink' })).url), k = u.searchParams.get('k'), o = await handleShopOwner({ biz: B, k, action: 'get' }, env);
assert.deepEqual([o.ok, o.key], [true, { connected: true, feed: true, orders: false }]); assert.ok(!JSON.stringify(o).includes('SECRETKEY'));
assert.ok((await handleShopOwner({ biz: B, k, action: 'save', shopMode: 'auto', shopCats: [], tabPins: {}, hidden: [{ id: 30, n: 'x' }] }, env)).ok);
c = await shop(); assert.equal(c.j.mode, 'auto'); assert.ok(!c.j.tabs[0].products.some((p) => p.id === 30));
assert.ok((await handleShopOwner({ biz: B, k, action: 'saveKey', creds: {} }, env)).error);
// ── רמי ביטל הצגה: פיד חדש לא מחזיר. הסרה מנקה
docs.get(path).showProducts = false; assert.equal((await admin({ action: 'feedSet', url: FEED })).live, false); assert.equal(docs.get(path).showProducts, false);
await admin({ action: 'feedOff' }); assert.ok(!docs.has('shopFeeds/' + B) && !docs.get(path).feed);
// ── חנות שיש לה חיבור רגיל לא מקבלת פיד
docs.set(path, { platform: 'woocommerce', open: true, base: BASE }); assert.ok((await admin({ action: 'feedSet', url: FEED })).error);
// ── §1071 - מכבי תל אביב לשונית ראשונה מ-3 מוצרים, ובבחירה ידנית לפי מה שנבחר
{
  feed = rss(items.concat(item(51, "כובע מכבי ת''א", 'חורף'), item(52, 'בקבוק', 'מוצרי אוהדים > מכבי תל אביב')));
  const a = await loadFeed(FEED, BASE), opt = { SHOP_MAX: 12, TABS_MAX: 6, tabPinsOf: () => ({}) };
  let r = buildFeedShop({ base: BASE }, a, opt); assert.deepEqual(r.tabs.map((t) => t.t), ['מכבי תל אביב', 'חדשים באתר', 'כדורגל', 'כדורסל', 'מבצעים']);
  assert.deepEqual(r.tabs[0].products.map((p) => p.id).sort(), [33, 51, 52]);
  const m = feedCats(a)[0]; assert.deepEqual([m.n, m.c], ['מכבי תל אביב', 3]);
  r = buildFeedShop({ base: BASE, shopMode: 'manual', shopCats: [{ id: 0 }, { id: m.id }] }, a, opt); assert.deepEqual(r.tabs.map((t) => t.t), ['חדשים באתר', 'מכבי תל אביב']);
  r = buildFeedShop({ base: BASE, hideCats: [m.id] }, a, opt); assert.equal(r.tabs[0].t, 'חדשים באתר');
  assert.equal(buildFeedShop({ base: BASE }, all, opt).tabs[0].t, 'חדשים באתר');   // מוצר אחד בלבד
}
console.log('feedshop1069 ✓');
