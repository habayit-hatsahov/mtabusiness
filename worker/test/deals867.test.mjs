// §867 – עסקאות: קוד בקופה + פנייה במעמד המכירה. הוורקר האמיתי (deals.js) מול Firestore בזיכרון.
// הרצה: node worker/test/deals867.test.mjs
import assert from 'node:assert/strict';
import { handleDealsFan, handleDealsBiz, handleDealsAdmin, CODE_TTL_MS, LEAD_MERGE_MS } from '../src/deals.js';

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
  const sent = { push: [], mail: [] };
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
    now: () => nowRef.t, rand: () => codes.shift() ?? 9999, key: () => 'key' + String(++keys).padStart(16, 'x'),
  };
  return { d, docs, sent };
}
const env = {};
let n = 0; const ok = (m) => { n++; console.log('✓', m); };
const T0 = Date.parse('2026-12-16T10:00:00+02:00');
const F = 'fanAAAAAAAAAA1', F2 = 'fanBBBBBBBBBB2';

{ // מתג
  const now = { t: T0 }, { d } = mkDb(now, 'off');
  assert.equal((await handleDealsFan({ idToken: F, action: 'cfg' }, env, d)).on, false);
  assert.equal((await handleDealsFan({ idToken: F, action: 'code', bizId: STORE }, env, d)).error, 'off');
  const t = mkDb(now, 'test');
  assert.equal((await handleDealsFan({ idToken: F, action: 'cfg' }, env, t.d)).on, true);
  assert.equal((await handleDealsFan({ idToken: F2, action: 'cfg' }, env, t.d)).on, false);
  assert.equal((await handleDealsFan({ idToken: '', action: 'cfg' }, env, t.d)).on, false);
  ok('כבוי = אף אחד; בדיקה = רק הבודקים; אורח לא רואה');
}

{ // חנות: קוד → זכאי → חייבים לבחור → סגירה
  const now = { t: T0 }, { d, docs } = mkDb(now);
  assert.equal((await handleDealsFan({ idToken: 'fanCCCCCCCCCC3', action: 'code', bizId: STORE }, env, d)).error, 'not_member');
  assert.equal((await handleDealsFan({ idToken: F, action: 'code', bizId: PRO }, env, d)).error, 'no_store');
  const c1 = await handleDealsFan({ idToken: F, action: 'code', bizId: STORE }, env, d);
  assert.equal(c1.code, '1234'); assert.equal(c1.exp, T0 + CODE_TTL_MS);
  const c2 = await handleDealsFan({ idToken: F2, action: 'code', bizId: STORE }, env, d);
  assert.equal(c2.code, '5678', 'קוד תפוס לא ניתן פעמיים');
  // בעל העסק מקבל קישור
  const L = await handleDealsBiz({ accessToken: 'tok_' + STORE, action: 'list' }, env, d);
  assert.ok(L.store && L.link.includes('deals-staff.html?t='));
  const tok = L.link.split('t=')[1];
  assert.equal((await handleDealsBiz({ accessToken: 'tok_' + STORE, action: 'list' }, env, d)).link, L.link, 'אותו קישור');
  assert.equal((await handleDealsBiz({ t: tok, action: 'verify', code: '9999' }, env, d)).error, 'bad_code');
  const v = await handleDealsBiz({ t: tok, action: 'verify', code: '1234' }, env, d);
  assert.equal(v.deal.status, 'eligible'); assert.equal(v.deal.fan, 'דני כ.');
  assert.equal((await handleDealsFan({ idToken: F, action: 'status', id: c1.id }, env, d)).deal.status, 'eligible');
  // אסור לעבור לקוד הבא בלי לבחור
  const blocked = await handleDealsBiz({ t: tok, action: 'verify', code: '5678' }, env, d);
  assert.equal(blocked.error, 'pending'); assert.equal(blocked.deal.id, c1.id);
  assert.equal((await handleDealsBiz({ t: tok, action: 'info' }, env, d)).pending.length, 1, 'גם אחרי רענון הדף');
  assert.equal((await handleDealsBiz({ t: tok, action: 'decide', id: c1.id, outcome: 'closed', amount: '' }, env, d)).error, 'bad_amount');
  const dec = await handleDealsBiz({ t: tok, action: 'decide', id: c1.id, outcome: 'later' }, env, d);
  assert.equal(dec.deal.status, 'later'); assert.equal(dec.pending.length, 0);
  assert.equal(docs.get(`deals/${c1.id}`).coins, true, 'בוצעה = מטבעות');
  const v2 = await handleDealsBiz({ t: tok, action: 'verify', code: '5678' }, env, d);
  assert.equal(v2.deal.status, 'eligible');
  assert.equal((await handleDealsBiz({ t: tok, action: 'decide', id: c2.id, outcome: 'no' }, env, d)).deal.status, 'no');
  assert.equal(docs.get(`deals/${c2.id}`).coins, false, 'לא בוצעה = בלי מטבעות');
  // השלמת סכום
  assert.equal((await handleDealsBiz({ t: tok, action: 'decide', id: c1.id, outcome: 'amount', amount: '1,250 ₪' }, env, d)).deal.amount, 1250);
  assert.equal(docs.get(`deals/${c1.id}`).status, 'closed');
  // קוד שכבר שומש / פג
  assert.equal((await handleDealsBiz({ t: tok, action: 'verify', code: '1234' }, env, d)).error, 'used');
  const c3 = await handleDealsFan({ idToken: F, action: 'code', bizId: STORE }, env, d);
  now.t += CODE_TTL_MS + 1;
  assert.equal((await handleDealsBiz({ t: tok, action: 'verify', code: c3.code }, env, d)).error, 'expired');
  assert.equal((await handleDealsFan({ idToken: F, action: 'status', id: c3.id }, env, d)).deal.status, 'expired');
  // קישור שהוחלף לא עובד
  const R = await handleDealsBiz({ accessToken: 'tok_' + STORE, action: 'resetLink' }, env, d);
  assert.notEqual(R.link, L.link);
  assert.equal((await handleDealsBiz({ t: tok, action: 'info' }, env, d)).error, 'bad_link');
  // עסק אחר לא נוגע
  assert.equal((await handleDealsBiz({ idToken: 'ownerQQQQQQQQ8', bizId: BOTH, action: 'decide', id: c1.id, outcome: 'no' }, env, d)).error, 'not_found');
  assert.equal((await handleDealsBiz({ accessToken: 'bad', action: 'list' }, env, d)).error, 'not_business');
  assert.equal((await handleDealsBiz({ idToken: F, bizId: STORE, action: 'list' }, env, d)).error, 'not_business', 'רק הבעלים');
  assert.equal((await handleDealsBiz({ idToken: 'ownerQQQQQQQQ8', bizId: BOTH, action: 'list' }, env, d)).store, true, 'כניסה כחבר + bizId');
  ok('חנות: קוד, זכאי, חסימה עד בחירה, סגירה, סכום אחר כך, פג, שומש, החלפת קישור');
}

{ // בעיה: תמיד גם מלל חופשי, נוחת בפניות
  const now = { t: T0 }, { d, docs } = mkDb(now);
  const c = await handleDealsFan({ idToken: F, action: 'code', bizId: STORE }, env, d);
  assert.equal((await handleDealsFan({ idToken: F, action: 'problem', id: c.id }, env, d)).error, 'empty');
  assert.equal((await handleDealsFan({ idToken: F2, action: 'problem', id: c.id, text: 'x' }, env, d)).error, 'not_found');
  await handleDealsFan({ idToken: F, action: 'problem', id: c.id, reason: 'לא הכירו את הקוד', text: 'העובד אמר שאין לו קישור' }, env, d);
  const h = [...docs.entries()].find(([p]) => p.startsWith('helpRequests/'))[1];
  assert.equal(h.source, 'deal'); assert.ok(h.message.includes('לא הכירו את הקוד - העובד אמר שאין לו קישור'));
  assert.equal(docs.get(`deals/${c.id}`).problem.text, 'העובד אמר שאין לו קישור');
  ok('בעיה בקבלת ההטבה: סיבה + מלל, נוחת בפניות ועל העסקה');
}

{ // מעמד המכירה: פנייה, הודעה מיד, איחוד 7 ימים, האוהד מעדכן, מחלוקת
  const now = { t: T0 }, { d, docs, sent } = mkDb(now);
  assert.equal((await handleDealsFan({ idToken: F, action: 'contact', bizId: STORE, via: 'wa' }, env, d)).error, 'no_sale');
  const a = await handleDealsFan({ idToken: F, action: 'contact', bizId: PRO, via: 'wa' }, env, d);
  assert.ok(a.id && !a.merged);
  const inbox = docs.get(`members/ownerPPPPPPPP9/inbox/deal_${a.id}`);
  assert.ok(inbox && inbox.title.includes('דני כ.') && inbox.link.startsWith('/deal.html?d='), 'הודעה מיד לבעל העסק');
  assert.equal(sent.push.length, 1);
  const b = await handleDealsFan({ idToken: F, action: 'contact', bizId: PRO, via: 'call' }, env, d);
  assert.equal(b.id, a.id); assert.ok(b.merged, 'פנייה שנייה בתוך 7 ימים = אותה פנייה');
  assert.equal(sent.push.length, 1, 'בלי הודעה שנייה');
  // דף העסקה בלי כניסה
  const key = docs.get(`deals/${a.id}`).key;
  assert.equal((await handleDealsBiz({ d: a.id, k: 'wrong', action: 'one' }, env, d)).error, 'not_found');
  const one = await handleDealsBiz({ d: a.id, k: key, action: 'one' }, env, d);
  assert.equal(one.deal.status, 'lead'); assert.equal(one.deal.phone4, '4821');
  assert.equal((await handleDealsBiz({ d: a.id, k: key, action: 'decide', outcome: 'notyet' }, env, d)).deal.status, 'lead');
  // האוהד מעדכן שבוצעה → העסק מקבל דחיפה
  const fs1 = await handleDealsFan({ idToken: F, action: 'fanSay', id: a.id, outcome: 'done', amount: '850' }, env, d);
  assert.equal(fs1.deal.status, 'fanSaid'); assert.equal(sent.push.length, 2);
  assert.equal(docs.get(`deals/${a.id}`).coins, false, 'עדכון האוהד לבד לא נותן מטבעות');
  // העסק אומר שלא → בירור
  assert.equal((await handleDealsBiz({ d: a.id, k: key, action: 'decide', outcome: 'no' }, env, d)).deal.status, 'dispute');
  assert.equal(docs.get(`deals/${a.id}`).coins, false);
  // אחרי 7 ימים - פנייה חדשה
  now.t += LEAD_MERGE_MS + 1;
  const c = await handleDealsFan({ idToken: F, action: 'contact', bizId: PRO, via: 'wa' }, env, d);
  assert.notEqual(c.id, a.id);
  // בעל עסק בלי חבר מקושר - מייל
  await handleDealsFan({ idToken: F, action: 'contact', bizId: BOTH, via: 'call' }, env, d);
  assert.equal(sent.mail.length, 1); assert.ok(sent.mail[0].vars.link.startsWith('https://yellowzone.co.il/deal.html?d='));
  // בחנות אין לאוהד עדכון
  const s = await handleDealsFan({ idToken: F, action: 'code', bizId: BOTH }, env, d);
  assert.equal((await handleDealsFan({ idToken: F, action: 'fanSay', id: s.id, outcome: 'done' }, env, d)).error, 'not_allowed');
  ok('פנייה: הודעה מיד, איחוד 7 ימים, דף בלי כניסה, האוהד מעדכן, מחלוקת, מייל כשאין חבר');
}

{ // מרכז הניהול
  const now = { t: T0 }, { d, docs } = mkDb(now, 'off');
  docs.set('storeRedemptions/r1', { bizId: STORE, memberId: F, name: 'דני כהן', at: '2026-12-03T10:00:00Z', branch: 'סניף א' });
  assert.equal((await handleDealsAdmin({ idToken: 'x', action: 'list' }, env, d)).error, 'not_admin');
  await handleDealsAdmin({ idToken: 'admin', action: 'setCfg', mode: 'test', testers: [F] }, env, d);
  assert.equal(docs.get('settings/deals').mode, 'test');
  await handleDealsFan({ idToken: F, action: 'code', bizId: STORE }, env, d);
  const L = await handleDealsAdmin({ idToken: 'admin', action: 'list' }, env, d);
  assert.equal(L.rows.length, 2); assert.ok(L.rows.some((r) => r.legacy && r.fanName === 'דני כהן'));
  ok('ניהול: מתג, כל העסקאות + מה שהיה עד עכשיו');
}
console.log(`\n${n} בדיקות עברו`);
