// §1045 – מטבעות ומתנות: יתרה, בקשה, אישור, קוד בקופה, מלאי, תוקף. הרצה: node worker/test/gifts1045.test.mjs
import assert from 'node:assert/strict';
import { handleDealsFan, handleDealsBiz, handleDealsAdmin, runDealsCron, CODE_TTL_MS, LEAD_MERGE_MS } from '../src/deals.js';

const STORE = 'StoreBiz000000000001', PRO = 'ProBiz00000000000001', BOTH = 'BothBiz0000000000001';
function mkDb(nowRef, mode = 'on') {
  const docs = new Map(); let auto = 0, keys = 0;
  const iso = (v) => (v instanceof Date ? v.toISOString() : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, iso(x)])) : v);
  docs.set('settings/deals', { mode, testers: ['fanAAAAAAAAAA1'] });
  docs.set('members/fanAAAAAAAAAA1', { status: 'approved', firstName: 'דני', lastName: 'כהן', phone: '050-1234821' });
  docs.set('members/fanBBBBBBBBBB2', { status: 'approved', firstName: 'רון', lastName: 'לוי' });
  docs.set('members/fanCCCCCCCCCC3', { status: 'pending', firstName: 'אבי', lastName: 'ב' });
  docs.set('members/ownerPPPPPPPP9', { status: 'approved', firstName: 'יוסי', nativePushTokens: { a: { token: 'x' } } });
  docs.set(`businesses/${STORE}`, { status: 'approved', name: 'חנות לדוגמה', hasDiscount: true, discountRedeemMode: ['physical'] });
  docs.set(`businesses/${PRO}`, { status: 'approved', name: 'שיפוצים לדוגמה', hasDiscount: true, discountRedeemMode: ['sale'], ownerMemberId: 'ownerPPPPPPPP9' });
  docs.set(`businesses/${BOTH}`, { status: 'approved', name: 'גם וגם', hasDiscount: true, discountRedeemMode: ['physical', 'sale'], ownerEmail: 'o@example.com', ownerMemberId: 'ownerQQQQQQQQ8' });
  docs.set('members/ownerQQQQQQQQ8', { status: 'approved', firstName: 'רינה' });
  const codes = [1234, 1234, 5678, 4321, 1111, 2222, 3333, 4444];
  const sent = { push: [], mail: [], files: new Map() };
  const d = {
    getToken: async () => 't',
    uid: async (env, tok) => { if (!tok || tok === 'bad') throw new Error('x'); return tok; },
    bizTok: async (env, t, tok) => (String(tok).startsWith('tok_') ? tok.slice(4) : null),
    admin: async (env, tok) => { if (tok !== 'admin') throw new Error('no'); },
    get: async (env, t, p) => (docs.has(p) ? { id: p.split('/').pop(), fields: JSON.parse(JSON.stringify(docs.get(p))) } : null),
    patch: async (env, t, p, f) => { docs.set(p, { ...(docs.get(p) || {}), ...iso(f) }); },
    create: async (env, t, col, f) => { const id = 'deal' + String(++auto).padStart(10, '0'); docs.set(`${col}/${id}`, iso(f)); return id; },
    query: async (env, t, col, field, val) => [...docs.entries()].filter(([p, v]) => p.split('/').length === 2 && p.startsWith(col + '/') && v[field] === val).map(([p, v]) => ({ id: p.split('/').pop(), fields: JSON.parse(JSON.stringify(v)) })),
    list: async (env, t, col) => [...docs.entries()].filter(([p]) => p.split('/').length === 2 && p.startsWith(col + '/')).map(([p, v]) => ({ id: p.split('/').pop(), fields: JSON.parse(JSON.stringify(v)) })),
    push: async (env, t, tok, payload) => { sent.push.push(payload); return { sent: 1, deadKeys: [] }; },
    mail: async (env, m) => { sent.mail.push(m); },
    setIn: async (env, t, p, k, v) => { const x = docs.get(p); let o = x; for (const i of k.slice(0, -1)) o = o[i]; o[k.at(-1)] = v; },
    upload: async (env, t, p, b) => { sent.files.set(p, b); }, file: async (env, t, p) => sent.files.get(p) || null,
    now: () => nowRef.t, rand: () => codes.shift() ?? 9999, key: () => 'key' + String(++keys).padStart(16, 'x'),
  };
  return { d, docs, sent };
}
const env = {};
let n = 0; const ok = (m) => { n++; console.log('✓', m); };
const DAY = 864e5, T0 = Date.parse('2026-12-16T10:00:00+02:00');
const F = 'fanAAAAAAAAAA1', F2 = 'fanBBBBBBBBBB2';
const now = { t: T0 }, { d, docs, sent } = mkDb(now);
const fan = (b, who = F) => handleDealsFan({ idToken: who, ...b }, env, d), adm = (b) => handleDealsAdmin({ idToken: 'admin', ...b }, env, d);
const bal = async (who = F) => (await fan({ action: 'gifts' }, who)).coins;
Object.assign(docs.get('members/' + F), { birthDate: '1990-05-01' }); Object.assign(docs.get('members/' + F2), { birthDate: '2010-05-01', parentOk: true });
docs.set('settings/gifts', { items: { g1: { name: 'קפה', bizId: PRO, bizName: 'שיפוצים', cost: 15, stock: 1, on: true, from: 'yz', kind: 'voucher' }, g2: { name: 'בירה', bizId: STORE, bizName: 'חנות', cost: 5, stock: 9, on: true, adult: true }, g3: { name: 'מוסתרת', bizId: STORE, cost: 1, stock: 9, on: false } } });
const deal = (id, who, x) => docs.set('deals/' + id, { memberId: who, kind: 'store', bizName: 'חנות', bizId: STORE, status: 'closed', coins: true, createdAt: new Date(T0 - DAY).toISOString(), ...x });
{ // יתרה
  for (const i of [1, 2, 3]) deal('seed' + i, F, i === 1 ? { review: { stars: 5, text: 'טוב מאוד', coins: 2 } } : {});
  deal('own1', F, { own: true }); deal('no1', F, { status: 'no', coins: false });
  assert.equal(await bal(), 17, 'בלי קנייה בעסק שלי ובלי מה שלא אושר');
  assert.equal((await fan({ action: 'mine' })).coins, 17, 'אותו מספר בשני המסכים');
  const p = await fan({ action: 'gifts' }); assert.deepEqual(p.gifts.map((g) => g.id), ['g2', 'g1'], 'מוסתרת לא מוצגת'); assert.deepEqual(p.gifts.map((g) => [g.from, g.kind]), [['biz', 'gift'], ['yz', 'voucher']], 'מי נותן ומה'); assert.equal(p.ledger.length, 4);
  ok('יתרה: עסקאות וביקורות, בלי העסק שלי, אותו מספר בכל מקום');
}
{ // בקשה, מלאי, כפל
  assert.equal((await fan({ action: 'giftAsk', giftId: 'g3' })).error, 'gone'); assert.equal((await fan({ action: 'giftAsk', giftId: '__proto__' })).error, 'gone');
  assert.equal((await fan({ action: 'giftAsk', giftId: 'g1' }, F2)).error, 'coins');
  for (const i of [1, 2, 3, 4]) deal('f2' + i, F2);
  assert.equal((await fan({ action: 'giftAsk', giftId: 'g2' }, F2)).error, 'adult');
  const a = await fan({ action: 'giftAsk', giftId: 'g1' }); assert.equal(a.coins, 2); assert.equal(a.gifts.find((g) => g.id === 'g1').left, 0, 'שמורה');
  assert.equal(docs.get('settings/gifts').items.g1.stock, 1, 'המלאי עצמו יורד רק כשנלקחה');
  assert.equal((await fan({ action: 'giftAsk', giftId: 'g1' }, F2)).error, 'gone', 'האחרונה כבר שמורה');
  assert.equal((await fan({ action: 'giftCancel', id: a.reqs[0].id }, F2)).error, 'not_found');
  assert.equal((await fan({ action: 'giftCancel', id: a.reqs[0].id })).coins, 17);
  const two = await Promise.all([fan({ action: 'giftAsk', giftId: 'g1' }), fan({ action: 'giftAsk', giftId: 'g1' })]);
  assert.ok((await bal()) >= 0); assert.ok(two.filter((x) => x.ok).length <= 1, 'לחיצה כפולה לא מוציאה פעמיים');
  for (const [k, v] of docs) if (k.startsWith('giftRequests/') && v.status === 'new') v.status = 'back';
  delete docs.get('members/' + F2).parentOk; assert.equal((await fan({ action: 'giftAsk', giftId: 'g1' }, F2)).error, 'parent'); docs.get('members/' + F2).parentOk = true;
  ok('בקשה: גיל, אישור הורה, יתרה, מלאי שמור, ביטול, לחיצה כפולה');
}
{ // אישור → קוד → קופה
  const id = (await fan({ action: 'giftAsk', giftId: 'g1' })).reqs.find((r) => r.status === 'new').id;
  assert.equal((await fan({ action: 'giftCode', id })).error, 'not_allowed', 'לפני אישור אין קוד');
  assert.equal((await adm({ action: 'giftSet', id, to: 'taken' })).error, 'not_allowed'); assert.equal((await adm({ action: 'giftSet', id, to: 'no' })).error, 'no_why');
  sent.push.length = 0; assert.ok((await adm({ action: 'giftSet', id, to: 'ok' })).ok);
  assert.ok(docs.get(`members/${F}/inbox/dealfan_gift_${id}`).title.includes('אושרה'));
  const own = docs.get(`members/ownerPPPPPPPP9/inbox/deal_gift_${id}`); assert.ok(own.link.startsWith('/deals-staff.html?t='), 'גם עסק בלי קוד קנייה מקבל קישור לקופה');
  const L = await handleDealsBiz({ accessToken: 'tok_' + PRO, action: 'list' }, env, d); assert.ok(L.link && L.gift && !L.store);
  const till = (b) => handleDealsBiz({ t: L.link.split('t=')[1], ...b }, env, d);
  const c = (await fan({ action: 'giftCode', id })).req.code; assert.match(c.code, /^\d{4}$/); assert.equal((await fan({ action: 'giftCode', id })).req.code.code, c.code, 'אותו קוד בזמן תוקפו');
  const v = await till({ action: 'verify', code: c.code }); assert.equal(v.gift.name, 'קפה'); assert.equal(v.gift.kind, 'voucher', 'הקופה יודעת שזה שובר'); assert.equal(docs.get('giftRequests/' + id).status, 'ok', 'בדיקה לא סוגרת');
  assert.ok((await till({ action: 'giftGive', code: c.code, staff: 'דנה' })).given);
  assert.equal(docs.get('giftRequests/' + id).status, 'taken'); assert.equal(docs.get('giftRequests/' + id).staff, 'דנה'); assert.equal(docs.get('settings/gifts').items.g1.stock, 0);
  assert.equal((await till({ action: 'giftGive', code: c.code })).error, 'used'); assert.equal((await till({ action: 'verify', code: c.code })).error, 'used');
  assert.equal(await bal(), 2);
  ok('אישור, הודעה לאוהד ולעסק, קוד, מה לתת, "נתתי" פעם אחת, המלאי יורד');
}
{ // תיקון ידני, הקפאה, העסק לא נתן, 60 יום
  assert.equal((await adm({ action: 'coinMove', memberId: F, n: 10 })).error, 'no_why'); await adm({ action: 'coinMove', memberId: F, n: 10, why: 'תקלה בקופה' }); assert.equal(await bal(), 12);
  await adm({ action: 'coinFreeze', memberId: F, on: true, why: 'בודקים קנייה' }); assert.equal((await fan({ action: 'giftAsk', giftId: 'g2' })).error, 'frozen');
  await adm({ action: 'coinFreeze', memberId: F, on: false });
  let id = (await fan({ action: 'giftAsk', giftId: 'g2' })).reqs.find((r) => r.status === 'new').id; await adm({ action: 'giftSet', id, to: 'ok' });
  assert.equal((await fan({ action: 'giftProblem', id, text: '' })).error, 'empty'); await fan({ action: 'giftProblem', id, text: 'לא הכירו' }); assert.equal(docs.get('giftRequests/' + id).status, 'bad');
  assert.ok((await adm({ action: 'giftSet', id, to: 'back', why: 'העסק לא נתן' })).ok); assert.equal(await bal(), 12);
  id = (await fan({ action: 'giftAsk', giftId: 'g2' })).reqs.find((r) => r.status === 'new').id; await adm({ action: 'giftSet', id, to: 'ok' });
  now.t += 59 * DAY; await runDealsCron(env, 't', d); assert.equal(docs.get('giftRequests/' + id).status, 'ok');
  now.t += 2 * DAY; await runDealsCron(env, 't', d); assert.equal(docs.get('giftRequests/' + id).status, 'back'); assert.equal(await bal(), 12);
  const A = await adm({ action: 'coins' }), me = A.fans.find((x) => x.id === F); assert.equal(me.bal, 12); assert.equal(me.got, 27); assert.ok(A.reqs.every((r) => r.code === null));
  assert.equal((await handleDealsAdmin({ idToken: 'x', action: 'coins' }, env, d)).error, 'not_admin');
  docs.get('settings/deals').mode = 'off'; assert.equal((await fan({ action: 'gifts' })).error, 'off');
  ok('תיקון ידני עם סיבה, הקפאה, העסק לא נתן, 60 יום, מרכז הניהול, מתג כבוי');
}
console.log(`\n${n} בדיקות עברו`);
