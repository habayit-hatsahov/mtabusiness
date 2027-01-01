// §867 – עסקאות: קוד בקופה + פנייה במעמד המכירה. הוורקר האמיתי (deals.js) מול Firestore בזיכרון.
// הרצה: node worker/test/deals867.test.mjs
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
  const fs1 = await handleDealsFan({ idToken: F, action: 'fanSay', id: a.id, outcome: 'done', amount: '850', when: T0 }, env, d);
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
{ // §1040 - טיפול ממרכז הניהול
  const now = { t: T0 }, { d, docs, sent } = mkDb(now);
  const A = (b) => handleDealsAdmin({ idToken: 'admin', ...b }, env, d);
  const l = await handleDealsFan({ idToken: F, action: 'contact', bizId: PRO, via: 'wa' }, env, d), p = 'deals/' + l.id, key = docs.get(p).key;
  assert.equal((await handleDealsAdmin({ idToken: 'x', action: 'decide', id: l.id, outcome: 'no' }, env, d)).error, 'not_admin');
  const n0 = sent.push.length;
  assert.ok((await A({ action: 'remind', id: l.id })).ok); assert.equal(sent.push.length, n0 + 1);
  assert.equal((await A({ action: 'remind', id: l.id })).error, 'too_soon'); assert.equal(sent.push.length, n0 + 1, 'לא נשלח שוב');
  now.t += 3600e3 + 1; assert.ok((await A({ action: 'remind', id: l.id })).ok);
  assert.ok((await A({ action: 'log', id: l.id, type: 'call', text: 'לא ענה' })).ok);
  assert.equal((await A({ action: 'log', id: l.id, type: 'note', text: ' ' })).error, 'invalid_request');
  assert.ok((await A({ action: 'follow', id: l.id, days: 3 })).ok);
  // מחלוקת → החלטת מנהל סופית
  await handleDealsFan({ idToken: F, action: 'fanSay', id: l.id, outcome: 'done', amount: 300, when: T0 }, env, d);
  assert.equal((await handleDealsBiz({ d: l.id, k: key, action: 'decide', outcome: 'no' }, env, d)).deal.status, 'dispute');
  assert.equal((await A({ action: 'decide', id: l.id, outcome: 'closed', amount: '' })).error, 'bad_amount');
  assert.ok((await A({ action: 'decide', id: l.id, outcome: 'no', text: 'דיברתי עם שניהם' })).ok);
  assert.equal(docs.get(p).status, 'no', 'לא חוזר לבירור'); assert.equal(docs.get(p).followAt, null);
  assert.equal((await handleDealsBiz({ d: l.id, k: key, action: 'decide', outcome: 'closed', amount: 5 }, env, d)).error, 'not_allowed', 'העסק לא משנה החלטת מנהל');
  await handleDealsFan({ idToken: F, action: 'fanSay', id: l.id, outcome: 'done' }, env, d);
  assert.equal(docs.get(p).status, 'no', 'האוהד לא פותח מחדש החלטת מנהל');
  // בעיה נסגרת
  const c = await handleDealsFan({ idToken: F, action: 'code', bizId: STORE }, env, d);
  await handleDealsFan({ idToken: F, action: 'problem', id: c.id, text: 'לא הכירו' }, env, d);
  assert.ok((await A({ action: 'problemDone', id: c.id })).ok);
  const L = await A({ action: 'list' }), r = L.rows.find((x) => x.id === c.id), r2 = L.rows.find((x) => x.id === l.id);
  assert.ok(r.problem.doneAt && r.problem.text === 'לא הכירו'); assert.ok(r.link.includes('/deal.html?d='));
  assert.deepEqual(r2.log.map((x) => x.type), ['remind', 'remind', 'call', 'follow', 'decide']);
  ok('ניהול: תזכורת יזומה (לא פעמיים בשעה), יומן, מעקב, החלטה סופית, סגירת בעיה');
}
{ // §1040 - האוהד צד גם בחנות
  const now = { t: T0 }, { d, docs, sent } = mkDb(now);
  const fan = (b, who = F) => handleDealsFan({ idToken: who, ...b }, env, d);
  const L = await handleDealsBiz({ accessToken: 'tok_' + STORE, action: 'list' }, env, d), tok = L.link.split('t=')[1];
  const staff = (b) => handleDealsBiz({ t: tok, ...b }, env, d);
  // §1052 - בלי שמות עובדים
  assert.equal((await staff({ action: 'staffAdd', name: 'דנה' })).error, 'invalid_request');
  const a = await fan({ action: 'code', bizId: STORE }), b = await fan({ action: 'code', bizId: STORE }, F2);
  const va = await staff({ action: 'verify', code: a.code, dev: 'device-aaaa' }); assert.equal(va.deal.status, 'eligible'); assert.ok(!('staff' in va.deal));
  // נעילה לפי מכשיר: אותו מכשיר נעול, מכשיר אחר עובד
  assert.equal((await staff({ action: 'verify', code: b.code, dev: 'device-aaaa' })).error, 'pending');
  assert.equal((await staff({ action: 'info', dev: 'device-bbbb' })).pending.length, 0);
  const vb = await staff({ action: 'verify', code: b.code, dev: 'device-bbbb' }); assert.equal(vb.deal.status, 'eligible'); assert.ok(!('dev' in vb.deal));
  // האוהד אומר שקנה - הקופה נשארת נעולה עד שהעובד מסמן, ובלי מטבעות
  assert.equal((await fan({ action: 'fanSay', id: a.id, outcome: 'done', amount: 80 })).deal.status, 'fanSaid');
  assert.equal((await staff({ action: 'info', dev: 'device-aaaa' })).pending.length, 1); assert.equal(docs.get('deals/' + a.id).coins, false);
  assert.equal((await fan({ action: 'review', id: a.id, stars: 5, text: 'שירות מצוין ומהיר' })).error, 'not_allowed', 'ביקורת רק אחרי אישור');
  assert.equal((await staff({ action: 'decide', id: a.id, outcome: 'no' })).deal.status, 'dispute', 'גם בחנות: מחלוקת');
  assert.ok((await handleDealsAdmin({ idToken: 'admin', action: 'decide', id: a.id, outcome: 'closed', amount: 80 }, env, d)).ok);
  // ביקורת: כוכבים בלבד = 0, עם מלל = 2
  assert.equal((await fan({ action: 'review', id: a.id, stars: 6, text: '' })).error, 'no_stars');
  assert.equal((await fan({ action: 'review', id: a.id, stars: 5 })).deal.review.coins, 0);
  assert.equal((await fan({ action: 'review', id: a.id, stars: 5, text: 'שירות מצוין ומהיר' })).deal.review.coins, 2);
  docs.set('couponBuyers/k1', { memberId: F, bizId: 'onl', bizName: 'אתר', amount: 100, orderAt: new Date(T0).toISOString() });
  docs.set('couponBuyers/k2', { memberId: F, bizId: 'onl', bizName: 'אתר', amount: 50, orderAt: new Date(T0).toISOString(), cancelledAt: new Date(T0).toISOString() });
  let mine = await fan({ action: 'mine' }); assert.equal(mine.coins, 5 + 2 + 5, 'עסקה + ביקורת + אונליין; בוטלה לא נספרת');
  assert.equal(mine.rows.find((r) => r.id === 'on_k2').status, 'cancelled');
  // האוהד אומר שלא, ומתחרט
  assert.equal((await fan({ action: 'fanSay', id: b.id, outcome: 'no' }, F2)).deal.status, 'no');
  assert.equal((await fan({ action: 'fanSay', id: b.id, outcome: 'done' }, F2)).deal.status, 'fanSaid');
  assert.equal((await fan({ action: 'fanSay', id: b.id, outcome: 'done' })).error, 'not_found', 'רק האוהד של העסקה');
  // קוד שפג: "רק בדקתי" לא נהיה עסקה, "קניתי" מחכה לעסק ולא נועל קופה
  const c = await fan({ action: 'code', bizId: STORE }), e = await fan({ action: 'code', bizId: STORE }); now.t += CODE_TTL_MS + 1;
  assert.equal((await fan({ action: 'fanSay', id: c.id, outcome: 'just' })).deal.status, 'expired');
  assert.equal((await fan({ action: 'fanSay', id: e.id, outcome: 'done' })).error, 'need_proof'); assert.equal((await fan({ action: 'fanSay', id: e.id, outcome: 'done', amount: 30 })).error, 'need_proof', 'סכום בלי שעה לא מספיק');
  assert.equal((await fan({ action: 'fanSay', id: e.id, outcome: 'done', amount: 30, when: now.t + DAY })).error, 'need_proof', 'לא בעתיד');
  const eo = await fan({ action: 'fanSay', id: e.id, outcome: 'done', amount: 30, when: now.t - 60e3 }); assert.equal(eo.deal.status, 'fanSaid'); assert.equal(eo.deal.fanSaid.when, now.t - 60e3);
  assert.equal((await staff({ action: 'info', dev: 'device-cccc' })).pending.length, 0);
  assert.equal((await handleDealsBiz({ accessToken: 'tok_' + STORE, action: 'decide', id: e.id, outcome: 'closed', amount: 30 }, env, d)).deal.status, 'closed');
  // בלי קליטה: קנייה בלי קוד, פעם ביום לעסק
  const w = await fan({ action: 'bought', bizId: STORE, amount: 45, at: now.t - 3600e3 }); assert.equal(w.deal.status, 'fanSaid'); assert.ok(w.deal.noCode); assert.equal(w.deal.coins, false);
  assert.equal((await fan({ action: 'bought', bizId: STORE }, F2)).error, 'need_proof'); assert.ok((await fan({ action: 'bought', bizId: STORE, amount: 45, at: now.t })).merged); assert.equal((await fan({ action: 'bought', bizId: PRO })).error, 'no_store');
  // קבלה: פרטית, רק תמונה. העסק של העסקה רואה אותה, עסק אחר לא
  assert.equal((await fan({ action: 'file', id: w.deal.id, data: btoa('not an image') })).error, 'bad_file');
  const jpg = btoa(String.fromCharCode(0xff, 0xd8, 0xff, 1, 2, 3, 4, 5, 6, 7));
  assert.equal((await fan({ action: 'file', id: w.deal.id, data: jpg })).files, 1); assert.equal((await fan({ action: 'file', id: w.deal.id, data: jpg }, F2)).error, 'not_found');
  assert.ok((await handleDealsAdmin({ idToken: 'admin', action: 'file', id: w.deal.id, n: 0 }, env, d)).url.endsWith(jpg));
  const wl = await handleDealsBiz({ accessToken: 'tok_' + STORE, action: 'list' }, env, d), wr = wl.rows.find((r) => r.id === w.deal.id);
  assert.ok(!JSON.stringify(wl).includes('dealfiles'), 'בלי הנתיב'); assert.equal(wr.files, 1); assert.equal(wr.fanSaid.when, now.t - 3600e3); assert.equal(wr.fanSaid.amount, 45);
  assert.ok((await handleDealsBiz({ accessToken: 'tok_' + STORE, action: 'file', id: w.deal.id, n: 0 }, env, d)).url.endsWith(jpg));
  assert.equal((await handleDealsBiz({ accessToken: 'tok_' + BOTH, action: 'file', id: w.deal.id, n: 0 }, env, d)).error, 'not_found');
  assert.equal((await staff({ action: 'file', id: w.deal.id, n: 0 })).error, 'invalid_request', 'לא מהקישור של העובדים');
  assert.equal((await handleDealsBiz({ d: w.deal.id, k: docs.get('deals/' + w.deal.id).key, action: 'file', n: 0 }, env, d)).ok, true);
  await fan({ action: 'peek', bizId: STORE }); await fan({ action: 'peek', bizId: STORE });
  assert.equal((await handleDealsAdmin({ idToken: 'admin', action: 'list' }, env, d)).peeks[STORE], 2);
  ok('חנות: נעילה לפי מכשיר, קניתי / לא / רק בדקתי, מחלוקת, בלי קליטה, קבלה, ביקורת, מטבעות, ביטול');
}

{ // §1045 - בעל מקצוע: "תיאמנו" עם תאריך, והוכחה
  const now = { t: Date.parse('2026-12-14T10:00:00+02:00') }, { d, docs, sent } = mkDb(now), fan = (b) => handleDealsFan({ idToken: F, ...b }, env, d);
  docs.set('settings/deals', { mode: 'on', remind: { on: true, hour: '18:00', store: [1], sale: [1] } });
  const l = await fan({ action: 'contact', bizId: PRO, via: 'wa' }), key = docs.get('deals/' + l.id).key, biz = (b) => handleDealsBiz({ d: l.id, k: key, action: 'decide', ...b }, env, d);
  const p = await biz({ outcome: 'notyet', plan: '2026-12-20' }); assert.equal(p.deal.status, 'lead'); assert.equal(p.deal.since, Date.parse('2026-12-20T12:00:00+02:00'), 'סופרים מהתאריך שתואם');
  assert.equal((await biz({ outcome: 'notyet', plan: '2020-01-01' })).deal.planAt, 0, 'תאריך שעבר לא נשמר'); await biz({ outcome: 'notyet', plan: '2026-12-20' });
  sent.push.length = 0;
  now.t = Date.parse('2026-12-15T18:00:00+02:00'); assert.deepEqual(await runDealsCron(env, 't', d), { biz: 0, fan: 0 }, 'לפני התאריך לא שואלים');
  now.t = Date.parse('2026-12-21T18:00:00+02:00'); assert.deepEqual(await runDealsCron(env, 't', d), { biz: 1, fan: 1 }, 'יום אחרי');
  assert.equal((await fan({ action: 'fanSay', id: l.id, outcome: 'done' })).error, 'need_proof');
  await fan({ action: 'file', id: l.id, data: btoa(String.fromCharCode(0xff, 0xd8, 0xff, 1)) });
  assert.equal((await fan({ action: 'fanSay', id: l.id, outcome: 'done' })).deal.status, 'fanSaid', 'צילום השיחה מספיק'); assert.ok(sent.push.at(-1).body.includes('מצורפת תמונה'));
  assert.equal((await biz({ outcome: 'closed', amount: 900 })).deal.status, 'closed');
  // §1046 - מטבעות מיד בסגירה, בוטלה מורידה אותם, טעות מחזירה, והאוהד יכול לערער
  const coins = async () => (await fan({ action: 'mine' })).coins; assert.equal(await coins(), 5);
  await fan({ action: 'review', id: l.id, stars: 5, text: 'שירות מצוין ומהיר' }); assert.equal(await coins(), 7);
  assert.equal((await biz({ outcome: 'cancel' })).deal.status, 'cancelled'); assert.equal(await coins(), 0, 'גם על הביקורת'); assert.equal((await biz({ outcome: 'cancel' })).error, 'not_allowed');
  assert.ok(docs.get(`members/${F}/inbox/dealfan_${l.id}`).title.includes('בוטלה'));
  const back = await biz({ outcome: 'uncancel' }); assert.equal(back.deal.status, 'closed'); assert.equal(back.deal.amount, 900); assert.equal(await coins(), 7);
  now.t += 1000; await biz({ outcome: 'cancel' }); assert.equal((await fan({ action: 'fanSay', id: l.id, outcome: 'done', amount: 900, when: now.t })).error, 'need_file', 'ערעור על ביטול: התמונה מלפני הביטול לא מספיקה'); { const keep = { ...docs.get('deals/' + l.id) }; assert.equal((await fan({ action: 'fanSay', id: l.id, outcome: 'done', text: 'קצר' })).error, 'need_file'); assert.equal((await fan({ action: 'fanSay', id: l.id, outcome: 'done', text: 'דיברנו אתמול, הכול כרגיל' })).deal.status, 'dispute', 'אין תמונה - הסבר במילים'); assert.ok(!('text' in (await biz({ outcome: 'uncancel' })).deal.fanSaid), 'המלל לא לעסק'); docs.set('deals/' + l.id, keep); } const pic = btoa(String.fromCharCode(0xff, 0xd8, 0xff, 1)), dsp = async () => { await fan({ action: 'file', id: l.id, data: pic }); return (await fan({ action: 'fanSay', id: l.id, outcome: 'done' })).deal.status; };
  sent.push.length = 0; assert.equal(await dsp(), 'dispute'); assert.equal(sent.push.length, 1, 'הודעה אחת לעסק'); assert.ok(sent.push[0].title.includes('לא בוטלה') && sent.push[0].body.includes('מצורפת תמונה'));
  assert.ok((await handleDealsBiz({ d: l.id, k: key, action: 'file', n: 1 }, env, d)).ok, 'העסק רואה את האסמכתא גם בערעור'); await fan({ action: 'file', id: l.id, data: pic }); assert.ok(sent.push.at(-1).title.includes('צירף'));
  assert.equal((await biz({ outcome: 'uncancel' })).deal.status, 'closed', 'העסק מסכים עם האוהד'); assert.equal(await coins(), 7); now.t += 1000; await biz({ outcome: 'cancel' }); assert.equal(await dsp(), 'dispute'); assert.equal(await coins(), 0);
  const adm = (b) => handleDealsAdmin({ idToken: 'admin', action: 'decide', id: l.id, ...b }, env, d); assert.equal((await biz({ outcome: 'cancel' })).error, 'not_allowed'); { const keep = { ...docs.get('deals/' + l.id) }; assert.ok((await adm({ outcome: 'cancel' })).ok, 'הכרעה בערעור: אכן בוטלה'); assert.equal(docs.get('deals/' + l.id).status, 'cancelled'); docs.set('deals/' + l.id, keep); } assert.ok((await adm({ outcome: 'closed', amount: 900 })).ok); assert.equal(await coins(), 7);
  assert.equal((await biz({ outcome: 'cancel' })).error, 'not_allowed', 'אחרי הכרעה על ביטול - סופי');
  assert.ok((await adm({ outcome: 'cancel' })).ok); assert.equal(await coins(), 0); assert.equal((await biz({ outcome: 'uncancel' })).error, 'not_allowed'); assert.equal((await fan({ action: 'fanSay', id: l.id, outcome: 'done' })).deal.status, 'cancelled'); assert.ok((await adm({ outcome: 'uncancel' })).ok);
  docs.get('deals/' + l.id).cancelledAt = null; assert.equal((await biz({ outcome: 'cancel' })).deal.status, 'cancelled', 'ביטול ראשון מותר גם אחרי החלטת מנהל');
  // הקישור למנהל: רק הבעלים יוצר; רואה, מעדכן, לא מחליף קישורים; ביטול עוצר מיד
  const own = (b) => handleDealsBiz({ idToken: docs.get('businesses/' + PRO).ownerMemberId, bizId: PRO, ...b }, env, d); const m1 = (await own({ action: 'list' })).mgr.split('m=')[1]; assert.equal((await own({ action: 'list' })).mgr.split('m=')[1], m1, 'קישור קבוע');
  const M = (m, b) => handleDealsBiz({ m, ...b }, env, d); assert.ok(m1);
  const ml = await M(m1, { action: 'list' }); assert.ok(ml.rows.length && ml.mgr === '' && ml.bizName); for (const a of ['mgrLink', 'resetLink']) assert.equal((await M(m1, { action: a })).error, 'not_allowed');
  assert.equal((await M(m1, { action: 'decide', id: l.id, outcome: 'uncancel' })).deal.byMgr, true); docs.set('deals/otherbiz00001', { memberId: F, kind: 'sale', status: 'lead', bizId: STORE, key: 'z' }); assert.equal((await M(m1, { action: 'decide', id: 'otherbiz00001', outcome: 'no' })).error, 'not_found'); assert.equal((await M(m1, { action: 'file', id: 'otherbiz00001', n: 0 })).error, 'not_found');
  assert.equal((await handleDealsBiz({ t: m1, action: 'info' }, env, d)).error, 'bad_link'); const m2 = (await own({ action: 'mgrLink' })).mgr.split('m=')[1]; assert.equal((await M(m1, { action: 'list' })).error, 'bad_link'); assert.ok((await M(m2, { action: 'list' })).ok); assert.equal((await own({ action: 'mgrOff' })).error, 'invalid_request');
  // חנות: הקוד הוזן והעסק אמר שלא - צריך אסמכתא
  docs.set('deals/storeN0000001', { memberId: F, kind: 'store', status: 'no', decidedBy: 'owner', bizId: STORE, key: 'q', fanShort: 'ד', eligibleAt: new Date(now.t) }); assert.equal((await fan({ action: 'fanSay', id: 'storeN0000001', outcome: 'done' })).error, 'need_proof'); assert.equal((await fan({ action: 'fanSay', id: 'storeN0000001', outcome: 'done', amount: 50, when: now.t })).deal.status, 'dispute');
  docs.set('deals/storeX0000001', { memberId: F, kind: 'store', status: 'closed', bizId: STORE, key: 'kkk', coins: true }); assert.equal((await adm({ id: 'storeX0000001', outcome: 'cancel' })).error, 'not_allowed', 'רק בעל מקצוע');
  ok('בעל מקצוע: תיאמנו לתאריך, שאלה רק אחריו, צילום שיחה כהוכחה');
}

{ // §1040 - תזכורות
  const now = { t: Date.parse('2026-12-14T10:00:00+02:00') }, { d, docs, sent } = mkDb(now);   // יום שני
  const A = (b) => handleDealsAdmin({ idToken: 'admin', ...b }, env, d), at = (s) => { now.t = Date.parse(s + '+02:00'); }, run = () => runDealsCron(env, 't', d);
  const l = await handleDealsFan({ idToken: F, action: 'contact', bizId: PRO, via: 'wa' }, env, d); await handleDealsFan({ idToken: F2, action: 'contact', bizId: PRO, via: 'wa' }, env, d);
  sent.push.length = 0;
  at('2026-12-15T18:05:00'); assert.deepEqual(await run(), { biz: 0, fan: 0 }, 'כבוי כברירת מחדל'); assert.equal(sent.push.length, 0);
  assert.equal((await A({ action: 'setRules', limStore: 0, limSale: 5 })).error, 'bad_days');
  const R = { on: true, hour: '18:00', store: [1, 3], sale: [1, 3] };
  const cfg = (await A({ action: 'setRules', limStore: 5, limSale: 5, remind: R })).cfg; assert.equal(cfg.limSale, 5); assert.ok(cfg.remind.on);
  assert.deepEqual(await run(), { biz: 0, fan: 0 }, 'הדלקה אחרי השעה - ממחר');
  at('2026-12-16T18:05:00'); assert.deepEqual(await run(), { biz: 0, fan: 0 }, 'יום 2 לא ברשימה');
  at('2026-12-17T17:55:00'); assert.deepEqual(await run(), { biz: 0, fan: 0 }, 'לפני השעה');
  at('2026-12-17T18:00:00'); assert.deepEqual(await run(), { biz: 1, fan: 2 }, 'הודעה אחת לעסק על שתי פניות');
  assert.deepEqual(await run(), { biz: 0, fan: 0 }, 'לא פעמיים באותו יום');
  assert.ok(docs.get(`members/${F}/inbox/dealfan_${l.id}`).link.includes('tab=deals')); assert.equal(docs.get('deals/' + l.id).log.at(-1).type, 'auto');
  // "במהלך" מאפס את הספירה; 18.12 = יום אחרי
  await handleDealsFan({ idToken: F, action: 'fanSay', id: l.id, outcome: 'notyet' }, env, d);
  at('2026-12-18T18:00:00'); assert.deepEqual(await run(), { biz: 1, fan: 1 });
  const s = await handleDealsFan({ idToken: F, action: 'contact', bizId: BOTH, via: 'wa' }, env, d);
  at('2026-12-19T18:00:00'); assert.deepEqual(await run(), { biz: 0, fan: 0 }, 'לא בשבת');
  // העסק אומר שלא - האוהד מקבל הודעה
  await handleDealsBiz({ d: s.id, k: docs.get('deals/' + s.id).key, action: 'decide', outcome: 'no' }, env, d);
  assert.ok(docs.get(`members/${F}/inbox/dealfan_${s.id}`).text.includes('גם וגם'));
  ok('תזכורות: כבוי כברירת מחדל, ימים ושעה, פעם ביום, לא בשבת, "במהלך" מאפס, הודעה לאוהד כשהעסק אמר שלא');
}
{ // §1040 - הרבה עסקאות: הסבב ממשיך ולא נתקע
  const now = { t: Date.parse('2026-12-15T18:00:00+02:00') }, { d, docs, sent } = mkDb(now);
  docs.set('settings/deals', { mode: 'on', remind: { on: true, hour: '18:00', store: [1], sale: [1] } });
  for (let i = 0; i < 100; i++) { docs.set('businesses/b' + i, { status: 'approved', name: 'ע' + i, ownerEmail: i + '@x.co' }); docs.set('deals/d' + i, { kind: 'sale', status: 'later', bizId: i < 60 ? 'b0' : 'b' + i, memberId: 'x', key: 'k', createdAt: '2026-12-14T10:00:00Z' }); }
  const r = [await runDealsCron(env, 't', d), await runDealsCron(env, 't', d), await runDealsCron(env, 't', d)].map((x) => x.biz);
  assert.deepEqual(r, [40, 1, 0]); assert.equal(sent.mail.length, 41);
  ok('תזכורות: 100 עסקאות בסבבים, בלי כפל');
}
{ // §1087 - נוסחים ממרכז הניהול
  const now = { t: T0 }, { d, docs, sent } = mkDb(now), A = (b) => handleDealsAdmin({ idToken: 'admin', ...b }, env, d);
  docs.get('businesses/' + PRO).discount = '<b>10%</b> הנחה $& קבוע';
  const c0 = await handleDealsFan({ idToken: F, action: 'cfg' }, env, d); assert.match(c0.msgs.wa, /אני \{אוהד\} מ-Yellow Zone/); assert.match(c0.msgs.askB, /מתנות/);
  await handleDealsFan({ idToken: F, action: 'contact', bizId: PRO, via: 'wa' }, env, d);
  assert.equal(sent.push[0].title, 'דני כ. פנה אליכם בוואטסאפ מ-Yellow Zone לגבי ההטבה'); assert.match(sent.push[0].body, /^נסגרה עסקה\?/);
  assert.equal((await handleDealsAdmin({ idToken: 'x', action: 'setMsgs', msgs: {} }, env, d)).error, 'not_admin');
  assert.equal((await A({ action: 'setMsgs' })).error, 'invalid_request');
  const r = await A({ action: 'setMsgs', msgs: { callT: 'שיחה מ{אוהד} ל{עסק}', callB: 'לגבי {הטבה}', waT: '  ', wa: 'א'.repeat(900), hack: 'x' } });
  assert.equal(r.cfg.mode, 'on'); assert.equal(r.cfg.msgs.wa.length, 300); assert.ok(!('hack' in r.cfg.msgs)); assert.match(r.cfg.msgs.waT, /פנה אליכם/, 'ריק = המקורי');
  await handleDealsFan({ idToken: F2, action: 'contact', bizId: PRO, via: 'call' }, env, d);
  assert.equal(sent.push[1].title, 'שיחה מרון ל. לשיפוצים לדוגמה'); assert.equal(sent.push[1].body, 'לגבי 10% הנחה $& קבוע');
  assert.ok((await handleDealsFan({ idToken: F, action: 'mine' }, env, d)).askS);
  docs.set('settings/deals', { mode: 'off' }); assert.ok(!(await handleDealsFan({ idToken: F, action: 'cfg' }, env, d)).msgs);
  ok('נוסחים: מקורי, עריכה, ריק חוזר למקור, תקרה, ולא נחשף כשכבוי');
}
{ // §1089 - הקישור שבוואטסאפ: מדווח, לא מאשר
  const now = { t: T0 }, { d, docs, sent } = mkDb(now), W1 = 'w'.repeat(24), W2 = 'z'.repeat(24);
  const fan = (b) => handleDealsFan({ idToken: F, ...b }, env, d), biz = (b) => handleDealsBiz(b, env, d), deal = () => docs.get('deals/' + id);
  const id = (await fan({ action: 'contact', bizId: PRO, via: 'wa', w: W1 })).id, key = deal().key;
  const v = await biz({ action: 'one', w: W1 }); assert.ok(v.wa); assert.equal(v.deal.phone4, ''); assert.ok(!('phone' in v)); assert.ok(!JSON.stringify(v).includes(key), 'המפתח של בעל העסק לא יוצא');
  assert.equal((await biz({ action: 'one', d: id, k: key })).phone, '0501234821');
  assert.equal((await biz({ action: 'one', w: 'q'.repeat(24) })).error, 'not_found'); assert.equal((await biz({ action: 'file', w: W1, n: 0 })).error, 'invalid_request');
  await handleDealsFan({ idToken: F2, action: 'contact', bizId: PRO, via: 'wa', w: W1 }, env, d); assert.equal(docs.get('dealWa/' + W1).dealId, id, 'אסימון קיים לא נדרס');
  await fan({ action: 'contact', bizId: PRO, via: 'wa', w: W2 }); assert.equal((await biz({ action: 'one', w: W2 })).deal.id, id, 'פנייה חוזרת = אותה עסקה');
  const n0 = sent.push.length; assert.equal((await biz({ action: 'decide', w: W1, outcome: 'closed', amount: '' })).error, 'bad_amount');
  const r = await biz({ action: 'decide', w: W1, outcome: 'closed', amount: 900 }); assert.equal(r.deal.status, 'fanSaid');
  assert.equal(deal().coins, false); assert.equal((await fan({ action: 'mine' })).coins, 0); assert.equal(sent.push.length, n0 + 1); assert.match(sent.push.at(-1).title, /סומן בוואטסאפ.*900/); assert.ok(sent.push.at(-1).data.link.includes(key));
  await biz({ action: 'decide', w: W1, outcome: 'later' }); assert.equal(sent.push.length, n0 + 1, 'בלי הודעה שנייה'); assert.equal(deal().fanSaid.amount, 900);
  for (const o of ['amount', 'cancel', 'uncancel']) assert.equal((await biz({ action: 'decide', w: W1, outcome: o, amount: 5 })).error, 'not_allowed');
  assert.equal((await biz({ action: 'decide', d: id, k: key, outcome: 'later' })).deal.status, 'later'); assert.equal((await fan({ action: 'mine' })).coins, 5);
  assert.equal((await fan({ action: 'review', id, stars: 5, text: 'שירות מצוין ומהיר' })).error, 'wait_amount');
  assert.equal((await biz({ action: 'decide', w: W1, outcome: 'no' })).error, 'not_allowed', 'אחרי אישור הקישור לא משנה כלום');
  await biz({ action: 'decide', d: id, k: key, outcome: 'amount', amount: 900 }); assert.ok((await fan({ action: 'review', id, stars: 5, text: 'שירות מצוין ומהיר' })).ok);
  // בעל העסק אומר שלא, כשרק הקישור סומן = לא נסגרה, לא בירור. כשהאוהד עצמו אמר = בירור
  docs.set('deals/' + id, { ...deal(), status: 'fanSaid', coins: false, decidedBy: '' }); assert.equal((await biz({ action: 'decide', d: id, k: key, outcome: 'no' })).deal.status, 'no');
  docs.set('deals/' + id, { ...deal(), status: 'lead', fanSaid: null, decidedBy: '' }); await fan({ action: 'fanSay', id, outcome: 'done', amount: 50, when: now.t }); assert.equal(deal().status, 'fanSaid');
  assert.equal((await biz({ action: 'decide', d: id, k: key, outcome: 'no' })).deal.status, 'dispute');
  assert.equal((await handleDealsAdmin({ idToken: 'admin', action: 'setRules', limStore: 5, limSale: 5 }, env, d)).cfg.limOk, 2);
  assert.equal((await handleDealsAdmin({ idToken: 'admin', action: 'setRules', limStore: 5, limSale: 5, limOk: 3 }, env, d)).cfg.limOk, 3);
  ok('קישור בוואטסאפ: דיווח בלבד, אישור רק של בעל העסק; ביקורת אחרי סכום; טלפון מלא רק בקישור הפרטי');
}
console.log(`\n${n} בדיקות עברו`);
