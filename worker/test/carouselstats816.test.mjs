// §816י – התוצאות בקרוסלה לבעל העסק. הוורקר האמיתי (carouselstats.js) מול Firestore בזיכרון.
// הרצה: node worker/test/carouselstats816.test.mjs
import assert from 'node:assert/strict';
import { handleBizCarouselStats, entriesFromCarousel, computeStats } from '../src/carouselstats.js';

const GLORY = 'UN1zkEcAjbDaXKl3XYmV', SHUSHA = 'K0dssGSr7B2aUOw3NYLD';
function mkDb(nowRef) {
  const docs = new Map(); let evCalls = 0, salesCalls = 0;
  const iso = (v) => (v instanceof Date ? v.toISOString() : v);
  docs.set('homeCarousel/current', { ben: { start: '2026-11-16', end: '2026-12-01', slideTitle: '50 ₪ מתנה', coupon: {}, shop: { site: 'glory' }, biz: [{ id: GLORY }] }, fan: { start: '2026-11-16', end: '2026-12-01', bizId: SHUSHA, name: 'עופר' } });
  docs.set(`businesses/${GLORY}`, { ownerMemberId: 'ownerG', discountCode: 'MTA50' });
  docs.set(`businesses/${SHUSHA}`, { ownerMemberId: 'ownerS', discountCode: '' });
  docs.set('members/adm', { isAdmin: true });
  const EV = [
    { blockId: 'ben', channel: 'view', memberId: 'a' }, { blockId: 'ben', channel: 'view', memberId: 'a' }, { blockId: 'ben', channel: 'view', memberId: 'b' },
    { blockId: 'ben', channel: 'view', memberId: 'adm' }, { blockId: 'ben', channel: 'view', memberId: 'ownerG' }, { blockId: 'ben', channel: 'view', sessionId: 's1' },
    { blockId: 'ben', channel: 'open', memberId: 'a' }, { blockId: 'ben', channel: 'coupon', memberId: 'a' }, { blockId: 'ben', channel: 'siteCopy', memberId: 'a' },
    { blockId: 'ben', channel: 'p:כדורגל', memberId: 'b' }, { blockId: 'ben', channel: 'like', memberId: 'a' }, { blockId: 'ben', channel: 'like', memberId: 'b' }, { blockId: 'ben', channel: 'unlike', memberId: 'b' },
    { blockId: 'fan', channel: 'view', memberId: 'a' }, { blockId: 'fan', channel: 'open', memberId: 'a' }, { blockId: 'fan', channel: 'readEnd', memberId: 'a' }, { blockId: 'fan', channel: 'bizClick', memberId: 'a', bizId: SHUSHA },
  ];
  const d = {
    getToken: async () => 't',
    uid: async (env, tok) => { if (tok === 'bad') throw new Error('x'); return tok; },
    get: async (env, t, p) => (docs.has(p) ? { id: p.split('/').pop(), fields: { ...docs.get(p) } } : null),
    patch: async (env, t, p, f) => { docs.set(p, { ...(docs.get(p) || {}), ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, iso(v)])) }); },
    createWithId: async (env, t, col, id, f) => { const p = `${col}/${id}`; if (docs.has(p)) return false; docs.set(p, Object.fromEntries(Object.entries(f).map(([k, v]) => [k, iso(v)]))); return true; },
    query: async (env, t, col, field, val) => [...docs.entries()].filter(([p, v]) => p.startsWith(col + '/') && p.split('/').length === 2 && v[field] === val).map(([p, v]) => ({ id: p.split('/').pop(), fields: { ...v } })),
    bizFromToken: async (env, t, tok) => (tok === 'tokG' ? GLORY : null),
    now: () => nowRef.t,
    events: async () => { evCalls++; return EV; },
    sales: async (site, code) => { salesCalls++; assert.equal(site, 'glory'); assert.equal(code, 'MTA50'); return { orders: 7, revenue: 1890 }; },
  };
  return { d, docs, calls: () => ({ evCalls, salesCalls }) };
}
const env = {};
let n = 0; const ok = (m) => { n++; console.log('✓', m); };
const NOW = Date.parse('2026-11-29T20:00:00+02:00');

{ const e = entriesFromCarousel({ fields: { ben: { start: '2026-10-25', end: '2026-11-15', biz: [{ id: 'x' }, { id: 'y' }, {}] }, fan: { start: '2026-10-25', end: '2026-11-15', bizId: 'z' } } });
  assert.equal(e.length, 3); assert.equal(e[0].multi, true); assert.equal(e[2].kind, 'fan');
  ok('תקופות מהקרוסלה: כל עסק בהטבה (multi) + העסק של האוהד'); }
{ const now = { t: NOW }, { d, docs, calls } = mkDb(now);
  assert.equal((await handleBizCarouselStats({ accessToken: 'nope' }, env, d)).error, 'not_owner');
  assert.equal((await handleBizCarouselStats({ idToken: 'ownerS', bizId: GLORY }, env, d)).error, 'not_owner');
  const r = await handleBizCarouselStats({ accessToken: 'tokG' }, env, d);
  assert.equal(r.items.length, 1); const it = r.items[0];
  assert.equal(it.kind, 'ben'); assert.equal(it.code, 'MTA50'); assert.equal(it.live, true);
  assert.equal(it.stats.seen, 3);   // a, b, s1 – בלי מנהל ובלי בעל העסק, a פעם אחת
  assert.equal(it.stats.opened, 1); assert.equal(it.stats.code, 1); assert.equal(it.stats.site, 2); assert.equal(it.stats.shop, 1); assert.equal(it.stats.hearts, 1);
  assert.deepEqual(it.stats.sales, { orders: 7, revenue: 1890 });
  assert.ok(docs.has(`carouselHistory/ben_2026-11-16_${GLORY}`) && docs.has(`carouselHistory/fan_2026-11-16_${SHUSHA}`));
  // מטמון: בקשה שנייה תוך 3 שעות – בלי שאילתת events ובלי WooCommerce
  await handleBizCarouselStats({ accessToken: 'tokG' }, env, d);
  assert.deepEqual(calls(), { evCalls: 1, salesCalls: 1 });
  now.t = NOW + 4 * 3600 * 1000;
  await handleBizCarouselStats({ accessToken: 'tokG' }, env, d);
  assert.equal(calls().evCalls, 2);
  ok('בעל Glory: אוהדים שונים בלי מנהל/בעלים, הקוד מהכרטיס, רכישות בקוד, מטמון 3 שעות');
  // סיפור – בעלת מאמא שושה דרך idToken
  const s = await handleBizCarouselStats({ idToken: 'ownerS', bizId: SHUSHA }, env, d);
  assert.equal(s.items[0].kind, 'fan'); assert.equal(s.items[0].label, 'עופר');
  assert.deepEqual([s.items[0].stats.seen, s.items[0].stats.opened, s.items[0].stats.readEnd, s.items[0].stats.card], [1, 1, 1, 1]);
  ok('בעל העסק של האוהד: ראו/פתחו/קראו עד הסוף/נכנסו לכרטיס');
  // אחרי שהתקופה נגמרה: חישוב אחרון אחד, ואז מהמטמון לתמיד
  now.t = Date.parse('2026-12-03T10:00:00+02:00'); docs.delete('homeCarousel/current');
  const before = calls().evCalls;
  const f1 = await handleBizCarouselStats({ accessToken: 'tokG' }, env, d); assert.equal(f1.items[0].live, false);
  await handleBizCarouselStats({ accessToken: 'tokG' }, env, d);
  assert.equal(calls().evCalls, before + 1);
  ok('תקופה שנגמרה נשארת אצל בעל העסק, חישוב אחרון אחד ואז מהמטמון'); }
{ const st = computeStats({ kind: 'ben', multi: true, bizId: 'x' }, [{ blockId: 'ben', channel: 'bizClick', bizId: 'x', memberId: 'm' }, { blockId: 'ben', channel: 'bizClick', bizId: 'y', memberId: 'n' }], new Set(), {});
  assert.equal(st.card, 1); ok('הטבה עם כמה עסקים: "נכנסו לכרטיס שלך" רק לחיצות על העסק הזה'); }
// §823 – אוהדים + לחיצות, לב לפי המצב בסוף, siteCopy לא לחיצה נוספת
{ const E = [
    { blockId: 'ben', channel: 'like', memberId: 'r', at: '2026-11-20T10:00:00Z' }, { blockId: 'ben', channel: 'unlike', memberId: 'r', at: '2026-11-20T10:01:00Z' }, { blockId: 'ben', channel: 'like', memberId: 'r', at: '2026-11-20T10:02:00Z' },
    { blockId: 'ben', channel: 'like', memberId: 'q', at: '2026-11-21T10:00:00Z' }, { blockId: 'ben', channel: 'unlike', memberId: 'q', at: '2026-11-21T10:05:00Z' },
    { blockId: 'ben', channel: 'siteBtn', memberId: 'r' }, { blockId: 'ben', channel: 'siteCopy', memberId: 'r' }, { blockId: 'ben', channel: 'p:x', memberId: 'r' }, { blockId: 'ben', channel: 'siteCopy', memberId: 'r' },
    { blockId: 'ben', channel: 'open', memberId: 'r' }, { blockId: 'ben', channel: 'open', memberId: 'r' }, { blockId: 'ben', channel: 'readEnd', memberId: 'q' }];
  const st = computeStats({ kind: 'ben' }, E.slice().reverse(), new Set(), {});   // הפוך – כמו השאילתה (DESC)
  assert.equal(st.hearts, 1); assert.equal(st.clk.hearts, 3);
  assert.equal(st.site, 1); assert.equal(st.clk.site, 2);
  assert.equal(st.code, 1); assert.equal(st.clk.code, 2);
  assert.deepEqual([st.opened, st.clk.opened, st.readEnd, st.v], [1, 2, 1, 2]);
  ok('לב לפי המצב בסוף (הוריד ונתן שוב = נספר), מעבר לאתר בלי לחיצה כפולה, אוהדים + לחיצות'); }
// §823 – מרכז הנתונים: אותו חישוב, רק למנהל; מטמון בגרסה ישנה מחושב מחדש
{ const now = { t: NOW }, { d, docs, calls } = mkDb(now);
  d.verifyAdmin = async (env, tok) => { if (tok !== 'admTok') throw new Error('no'); };
  assert.equal((await handleBizCarouselStats({ admin: true, idToken: 'x', bizId: GLORY }, env, d)).error, 'not_admin');
  const o = await handleBizCarouselStats({ accessToken: 'tokG' }, env, d);
  const a = await handleBizCarouselStats({ admin: true, idToken: 'admTok', bizId: GLORY }, env, d);
  assert.deepEqual(a.items, o.items);
  docs.set('carouselStats/ben_2026-11-16_' + GLORY, { json: JSON.stringify({ seen: 99 }), at: new Date(NOW).toISOString() });
  const before = calls().evCalls;
  const r = await handleBizCarouselStats({ accessToken: 'tokG' }, env, d);
  assert.equal(r.items[0].stats.seen, 3); assert.equal(calls().evCalls, before + 1);
  ok('מנהל רואה בדיוק מה שבעל העסק רואה; מטמון בגרסה ישנה מחושב מחדש'); }
console.log(`\n${n}/7 עברו`);
