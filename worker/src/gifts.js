// ══ §1045 — מטבעות ומתנות (§616). נקרא מתוך deals.js: אותו מתג (settings/deals), אותם נתיבים ══════════
// היתרה לא נשמרת בשום מקום - תמיד מחושבת מהמקורות, ולכן אי אפשר שתסטה:
//   + 5 על עסקה שהעסק אישר (deals.coins) · + 2 על ביקורת עם מלל · + 5 על הזמנת אונליין משויכת שלא בוטלה (couponBuyers)
//   ± תיקון ידני של רמי (coinMoves, תמיד עם סיבה שהאוהד רואה) · - מחיר של מתנה שמחכה / אושרה / נלקחה (giftRequests)
// המתנות: settings/gifts (מרכז הניהול, admin-gifts.js). המלאי יורד רק כשנלקחה; "שמורה" = בקשה פתוחה, ולכן זמין = מלאי פחות שמורות.
// בקשה (giftRequests/{id}): new → ok (60 יום לקחת, קוד 15 דק' בקופה) → taken. או no / back (המטבעות חוזרים) / bad (העסק לא נתן, אצל רמי).
// כל האוספים סגורים לכל לקוח (אין חוקים ב-firestore.rules); רק הוורקר קורא וכותב.
export const COIN = 5, REQ_DAYS = 7, TAKE_DAYS = 60, FREEZE_DAYS = 14;
const DAY = 24 * 3600e3, HOLD = ['new', 'ok', 'bad'];   // שומרות מלאי
const ms = (v) => (v instanceof Date ? v.getTime() : v ? +new Date(v) || 0 : 0);
const ID = /^[A-Za-z0-9]{6,40}$/;

// ── חישוב היתרה: מקור אחד לאוהד ולמרכז הניהול ──────────────────────────────────────────────
export function entriesOf({ deals = [], buyers = [], moves = [], reqs = [] }) {
  const a = [];
  for (const { fields: f } of deals) {
    if (f.coins && !f.own) a.push({ at: ms(f.decidedAt) || ms(f.createdAt), n: COIN, t: `${f.kind === 'store' ? 'קנייה ב' : 'עסקה עם '}${f.bizName || 'העסק'}` });
    if (f.coins && f.review && f.review.coins && !f.own) a.push({ at: ms(f.review.at), n: f.review.coins, t: `ביקורת על ${f.bizName || 'העסק'}` });
  }
  for (const { fields: f } of buyers) if (f.bizId && !f.cancelledAt) a.push({ at: ms(f.orderAt) || ms(f.at), n: COIN, t: `הזמנה באתר של ${f.bizName || 'העסק'}` });
  for (const { fields: f } of moves) a.push({ at: ms(f.at), n: Number(f.n) || 0, t: `עדכון של Yellow Zone: ${f.text || ''}` });
  for (const { fields: f } of reqs) if (HOLD.concat('taken').includes(f.status)) a.push({ at: ms(f.at), n: -(Number(f.cost) || 0), t: `מתנה: ${f.name}` });
  return a.sort((x, y) => y.at - x.at);
}
export const balOf = (l) => l.reduce((s, x) => s + x.n, 0);
export async function coinsOf(d, env, t, uid, deals) {
  const [dl, buyers, moves, reqs, fz] = await Promise.all([deals || d.query(env, t, 'deals', 'memberId', uid, 500), d.query(env, t, 'couponBuyers', 'memberId', uid, 200), d.query(env, t, 'coinMoves', 'memberId', uid, 200), d.query(env, t, 'giftRequests', 'memberId', uid, 200), d.get(env, t, `coinFreeze/${uid}`)]);
  const ledger = entriesOf({ deals: dl, buyers, moves, reqs });
  return { ledger, bal: balOf(ledger), reqs, until: fz ? ms(fz.fields.until) : 0 };
}

// מי נותן: Yellow Zone או העסק; ומה: מתנה או שובר (רמי, 27.12). בשני המקרים לוקחים בעסק עם קוד. מתנה ישנה בלי השדות = מתנה מהעסק
const typeOf = (g) => ({ from: g.from === 'yz' ? 'yz' : 'biz', kind: g.kind === 'voucher' ? 'voucher' : 'gift' });
const itemsOf = async (d, env, t) => { const g = await d.get(env, t, 'settings/gifts'); return (g && g.fields.items) || {}; };
const heldOf = (reqs) => { const h = {}; for (const { fields: f } of reqs) if (HOLD.includes(f.status)) h[f.giftId] = (h[f.giftId] || 0) + 1; return h; };
export const bizHasGift = async (d, env, t, bizId) => Object.values(await itemsOf(d, env, t)).some((g) => g && g.bizId === bizId && g.on)
  || (await d.query(env, t, 'giftRequests', 'bizId', bizId, 100)).some((r) => r.fields.status === 'ok');
const ageOf = (birth, now) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(birth || '')) return null; const [y, m, dd] = birth.split('-').map(Number), n = new Date(now); return n.getFullYear() - y - (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < dd) ? 1 : 0); };
const reqView = (id, f, now) => ({ id, giftId: f.giftId, name: f.name, bizId: f.bizId, bizName: f.bizName, cost: f.cost, inc: f.inc || '', note: f.note || '', img: f.img || '', adult: !!f.adult, ...typeOf(f), status: f.status, why: f.why || '', at: ms(f.at),
  okAt: ms(f.okAt), takenAt: ms(f.takenAt), staff: f.staff || '', takeBy: f.okAt ? ms(f.okAt) + TAKE_DAYS * DAY : 0, code: f.status === 'ok' && f.code && ms(f.codeExp) > now + 30e3 ? { code: f.code, exp: ms(f.codeExp) } : null });

// ── האוהד. m = { uid, f } - חבר מאושר שהמתג פתוח לו ───────────────────────────────────────────
export async function giftsFan({ d, env, t, now, m, newCode }, body) {
  const a = body.action, me = await coinsOf(d, env, t, m.uid), frozen = me.until > now, age = ageOf(m.f.birthDate, now);
  const page = async (x = me) => {
    const items = await itemsOf(d, env, t), held = heldOf(await d.list(env, t, 'giftRequests', 5000));
    const gifts = Object.entries(items).filter(([, g]) => g && g.on).map(([id, g]) => ({ id, name: g.name, bizId: g.bizId, bizName: g.bizName || '', cost: g.cost, inc: g.inc || '', note: g.note || '', img: g.img || '', adult: !!g.adult, ...typeOf(g), left: Math.max(0, (Number(g.stock) || 0) - (held[id] || 0)) })).sort((p, q) => p.cost - q.cost);
    return { ok: true, coins: x.bal, frozenUntil: x.until > now ? x.until : 0, age18: age === null ? null : age >= 18, gifts, reqs: x.reqs.map((r) => reqView(r.id, r.fields, now)).sort((p, q) => q.at - p.at), ledger: x.ledger.slice(0, 100) };
  };
  if (a === 'gifts') return page();
  if (a === 'giftAsk') {
    const id = String(body.giftId || ''), items = await itemsOf(d, env, t), g = Object.prototype.hasOwnProperty.call(items, id) ? items[id] : null;
    if (!g || !g.on) return { error: 'gone' };
    if (frozen) return { error: 'frozen' };
    if (age !== null && age < 18 && m.f.parentOk !== true) return { error: 'parent' };
    if (g.adult && !(age >= 18)) return { error: age === null ? 'no_birth' : 'adult' };
    if (me.bal < g.cost) return { error: 'coins' };
    if (me.reqs.some((r) => r.fields.giftId === id && r.fields.status === 'new')) return { error: 'asked' };
    const left = async () => (Number(g.stock) || 0) - (heldOf(await d.list(env, t, 'giftRequests', 5000))[id] || 0);
    if (await left() < 1) return { error: 'gone' };
    const rid = await d.create(env, t, 'giftRequests', { memberId: m.uid, fanName: `${m.f.firstName || ''} ${m.f.lastName || ''}`.trim(), fanShort: m.short, giftId: id, name: g.name, bizId: g.bizId, bizName: g.bizName || '', cost: g.cost, inc: g.inc || '', note: g.note || '', img: g.img || '', adult: !!g.adult, ...typeOf(g), status: 'new', at: new Date(now) });
    // שתי לחיצות / שני אוהדים באותו רגע: בודקים שוב אחרי הכתיבה, ומי שחרג מתבטל
    const x = await coinsOf(d, env, t, m.uid);
    if (x.bal < 0 || await left() < 0) { await d.patch(env, t, `giftRequests/${rid}`, { status: 'back', why: 'הבקשה לא נקלטה', backAt: new Date(now) }); return { error: x.bal < 0 ? 'coins' : 'gone' }; }
    return page(x);
  }
  const rid = String(body.id || ''), r = ID.test(rid) ? await d.get(env, t, `giftRequests/${rid}`) : null;
  if (!r || r.fields.memberId !== m.uid) return { error: 'not_found' };
  const f = r.fields;
  if (a === 'giftCancel') {
    if (f.status !== 'new') return { error: 'not_allowed' };
    await d.patch(env, t, `giftRequests/${rid}`, { status: 'back', why: 'ביטלת את הבקשה', backAt: new Date(now) });
    return page(await coinsOf(d, env, t, m.uid));
  }
  if (a === 'giftCode') {
    if (f.status !== 'ok' || ms(f.okAt) + TAKE_DAYS * DAY < now) return { error: 'not_allowed' };
    if (frozen) return { error: 'frozen' };
    const v = reqView(rid, f, now); if (v.code) return { ok: true, req: v };
    const c = await newCode(f.bizId, { giftReq: rid }); if (!c) return { error: 'busy' };
    await d.patch(env, t, `giftRequests/${rid}`, { code: c.code, codeExp: c.exp });
    return { ok: true, req: reqView(rid, { ...f, code: c.code, codeExp: c.exp }, now) };
  }
  if (a === 'giftProblem') {
    const text = String(body.text || '').trim().slice(0, 500);
    if (!text) return { error: 'empty' };
    if (f.status !== 'ok') return { error: 'not_allowed' };
    await d.patch(env, t, `giftRequests/${rid}`, { status: 'bad', why: text, badAt: new Date(now) });
    return page(await coinsOf(d, env, t, m.uid));
  }
  return { error: 'invalid_request' };
}

// ── הקופה: אותו שדה קוד. קוד של מתנה מציג מה לתת, ו"נתתי" סוגר ───────────────────────────────────
export async function giftAtTill({ d, env, t, now }, c, give) {
  const id = c.fields.giftReq, r = await d.get(env, t, `giftRequests/${id}`), f = r && r.fields;
  if (!f || f.status !== 'ok' || f.bizId !== c.fields.bizId) return { error: f && f.status === 'taken' ? 'used' : 'bad_code', at: f ? ms(f.takenAt) : 0 };
  const gift = { name: f.name, inc: f.inc || '', note: f.note || '', adult: !!f.adult, ...typeOf(f), fan: f.fanShort || '' };
  if (!give) return { ok: true, gift };
  await d.patch(env, t, `giftRequests/${id}`, { status: 'taken', takenAt: new Date(now), staff: give });
  await takeStock(d, env, t, f.giftId);
  return { ok: true, gift, given: true };
}
async function takeStock(d, env, t, giftId) {
  const g = (await itemsOf(d, env, t))[giftId];
  if (g && Number(g.stock) > 0) await d.setIn(env, t, 'settings/gifts', ['items', giftId, 'stock'], Number(g.stock) - 1);
}

// ── מרכז הניהול ────────────────────────────────────────────────────────────────────────────
export async function coinsAdmin({ d, env, t, now, tellFan, tellBiz }, body) {
  const a = body.action;
  if (a === 'coins') {
    const [deals, buyers, moves, reqs, fz, items] = await Promise.all([d.list(env, t, 'deals', 5000), d.list(env, t, 'couponBuyers', 5000), d.list(env, t, 'coinMoves', 5000), d.list(env, t, 'giftRequests', 5000), d.list(env, t, 'coinFreeze', 2000), itemsOf(d, env, t)]);
    const by = {}, put = (k, l) => { for (const x of l) { const u = x.fields.memberId; if (u) ((by[u] ||= {})[k] ||= []).push(x); } };
    put('deals', deals); put('buyers', buyers); put('moves', moves); put('reqs', reqs);
    const until = Object.fromEntries(fz.map((x) => [x.id, ms(x.fields.until)])), held = heldOf(reqs);
    const fans = Object.entries(by).map(([id, x]) => { const ledger = entriesOf(x); return { id, bal: balOf(ledger), got: ledger.reduce((s, y) => s + (y.n > 0 ? y.n : 0), 0), frozenUntil: until[id] > now ? until[id] : 0, ledger: ledger.slice(0, 200) }; }).filter((x) => x.ledger.length || x.frozenUntil);
    return { ok: true, fans, reqs: reqs.map((r) => ({ ...reqView(r.id, r.fields, now), code: null, memberId: r.fields.memberId, fanName: r.fields.fanName || '' })).sort((p, q) => q.at - p.at),
      gifts: Object.entries(items).map(([id, g]) => ({ id, name: g.name, bizName: g.bizName || '', cost: g.cost, stock: Number(g.stock) || 0, held: held[id] || 0, on: !!g.on, adult: !!g.adult, ...typeOf(g) })).sort((p, q) => p.cost - q.cost) };
  }
  const why = String(body.why || '').trim().slice(0, 300);
  if (a === 'coinMove' || a === 'coinFreeze') {
    const uid = String(body.memberId || ''); if (!/^[A-Za-z0-9]{10,40}$/.test(uid) || !(await d.get(env, t, `members/${uid}`))) return { error: 'not_found' };
    if (a === 'coinMove') {
      const n = Number(body.n); if (!Number.isInteger(n) || !n || Math.abs(n) > 1000) return { error: 'bad_n' };
      if (!why) return { error: 'no_why' };
      await d.create(env, t, 'coinMoves', { memberId: uid, n, text: why, at: new Date(now) });
      await tellFan(uid, 'coins', n > 0 ? `נוספו לך ${n} מטבעות` : `ירדו לך ${-n} מטבעות`, why);
      return { ok: true };
    }
    if (body.on && !why) return { error: 'no_why' };
    const until = body.on ? new Date(now + FREEZE_DAYS * DAY) : null;
    await d.patch(env, t, `coinFreeze/${uid}`, { until, why, at: new Date(now) });
    await tellFan(uid, 'coins', body.on ? 'המטבעות שלך בבדיקה' : 'הבדיקה הסתיימה', body.on ? `${why}. הבדיקה נמשכת עד ${FREEZE_DAYS} ימים, ובינתיים אי אפשר לבקש מתנה. אפשר לכתוב לנו מהתפריט.` : 'אפשר שוב להשתמש במטבעות ולבקש מתנות.');
    return { ok: true };
  }
  if (a === 'giftSet') {
    const id = String(body.id || ''), r = ID.test(id) ? await d.get(env, t, `giftRequests/${id}`) : null; if (!r) return { error: 'not_found' };
    const f = r.fields, to = body.to, from = { ok: ['new', 'bad'], no: ['new'], taken: ['ok', 'bad'], back: ['ok', 'bad'] }[to];
    if (!from || !from.includes(f.status)) return { error: 'not_allowed' };
    if ((to === 'no' || to === 'back') && !why) return { error: 'no_why' };
    if (to === 'ok' && f.status === 'new') { const g = (await itemsOf(d, env, t))[f.giftId]; if (!g || Number(g.stock) < 1) return { error: 'no_stock' }; }
    const s = new Date(now), upd = { ok: { status: 'ok', okAt: s, why: '', code: '', codeExp: null }, no: { status: 'no', why, backAt: s }, taken: { status: 'taken', takenAt: s, staff: '' }, back: { status: 'back', why, backAt: s } }[to];
    await d.patch(env, t, `giftRequests/${id}`, upd);
    if (to === 'taken') await takeStock(d, env, t, f.giftId);
    if (to === 'ok') {
      await tellFan(f.memberId, id, 'המתנה שלך אושרה', `${f.name}: לוקחים ב${f.bizName} עד ${TAKE_DAYS} יום מהיום. ליד הקופה פותחים קוד.`);
      await tellBiz(f.bizId, id, `${f.fanShort} יבוא לקחת מתנה: ${f.name}`, 'האוהד יגיד קוד של 4 ספרות. מזינים אותו בקישור של הקופה, ורואים מה לתת.');
    } else if (to !== 'taken') await tellFan(f.memberId, id, to === 'no' ? 'הבקשה למתנה לא אושרה' : 'המתנה בוטלה', `${f.name}: ${why}. ${f.cost} המטבעות חזרו אליך.`);
    return { ok: true };
  }
  return { error: 'invalid_request' };
}

// מתנה שאושרה ולא נלקחה 60 יום: המטבעות חוזרים. פעם ביום, מ-10:00
export async function expireGifts({ d, env, t, now, tellFan }, day, hm) {
  if (hm < '10:00') return 0;
  const run = await d.get(env, t, 'settings/giftsRun'); if (run && run.fields.day === day) return 0;
  await d.patch(env, t, 'settings/giftsRun', { day });
  let n = 0;
  for (const { id, fields: f } of await d.query(env, t, 'giftRequests', 'status', 'ok', 1000)) {
    if (ms(f.okAt) + TAKE_DAYS * DAY > now) continue;
    await d.patch(env, t, `giftRequests/${id}`, { status: 'back', why: `לא נלקחה תוך ${TAKE_DAYS} יום`, backAt: new Date(now) });
    await tellFan(f.memberId, id, 'המתנה לא נלקחה בזמן', `${f.name}: עברו ${TAKE_DAYS} יום, ולכן ${f.cost} המטבעות חזרו אליך.`).catch((e) => console.error('gift', e));
    n++;
  }
  return n;
}
