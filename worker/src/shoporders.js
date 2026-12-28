// ══ §1054 — הזמנות עם קוד הקופון שהאתר של העסק שולח אלינו (בלי מפתח ובלי גישה לאתר שלו) ══════════════════
// רמי (28.12): רוזנפלד לא רוצה לתת מפתח מטעמי אבטחה. במקום שנקרא מהאתר - האתר שולח, ורק הזמנות עם הקוד שלנו.
// POST /shop-order · כותרות: X-YZ-Shop (מזהה העסק), X-YZ-Key (סוד לכתיבה בלבד - לא פותח שום מידע).
// גוף: { ping:true } או { order, code, amount, status, date, first, last, phone }.
// WooCommerce - התוסף yellow-zone-orders.txt (admin-shops.html מוריד אותו עם הסוד). מערכת אחרת עם Webhook - אותו מבנה.
//
// זיהוי (החלטות רמי, 28.12): טלפון שתואם לחבר *מאושר* אחד ← שיוך לבד (מטבעות), והטלפון לא נשמר.
// אין התאמה ← הטלפון נשמר עד שהמנהל משייך או דוחה, ולכל היותר 30 יום (purgeOrderPhones). שם בלבד - תמיד אישור מנהל.
// אוספים סגורים לכל לקוח (אין חוקים ב-firestore.rules): shopPush/{bizId} = גיבוב הסוד · shopOrders/{bizId}_{order}.
// השיוך עצמו ב-couponBuyers, באותו מפתח 'k:<biz>:<order>' כמו חנות עם מפתח - ולכן עסקאות ומטבעות עובדים בלי שינוי.
import { getGoogleAccessToken } from './jwt.js';
import { firestoreGetDoc, firestorePatch, firestoreRunQuery } from './firestore.js';
import { normalizePhoneDigits, phoneCandidates } from './phone.js';

export const PHONE_DAYS = 30;
const DAY = 24 * 3600e3, MAX_BODY = 10000;
const GONE = /refund|cancel|void|בוטל|ביטול|זיכוי|זוכה|הוחזר|החזר/i;
export const D = { token: getGoogleAccessToken, get: firestoreGetDoc, patch: firestorePatch, query: firestoreRunQuery, now: () => Date.now() };

export async function sha256(s) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const same = (a, b) => { if (!a || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const txt = (v, n) => String(v ?? '').replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const money = (v) => { const n = Number(String(v ?? '').replace(/[,₪\s]/g, '')); return String(v ?? '').trim() && Number.isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) / 100 : null; };
const ms = (v) => (v ? +new Date(v) || 0 : 0);
const whenOf = (v, now) => { const n = /^\d{10}$/.test(String(v)) ? Number(v) * 1000 : Date.parse(String(v || '')); return Number.isFinite(n) && n > Date.UTC(2020, 0, 1) && n < now + DAY ? n : now; };
export const keyOf = (bizId, order) => `k:${bizId}:${order}`;
const fanName = (f) => `${f.firstName || ''} ${f.lastName || ''}`.trim();
export const phoneOk = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 9 && d.length <= 13; };

// חבר מאושר אחד בדיוק עם הטלפון הזה, אחרת null (הורה וילד על אותו מספר = המנהל מחליט)
export async function memberByPhone(d, env, t, phone) {
  if (!phoneOk(phone)) return null;
  const by = new Map();
  for (const c of phoneCandidates(phone)) for (const r of await d.query(env, t, 'members', 'phone', c)) if (r.fields.status === 'approved') by.set(r.id, r.fields);
  if (by.size !== 1) return null;
  const [[id, f]] = [...by];
  return { id, name: fanName(f) };
}

export async function handleShopOrder({ shop, key, body, onConnect }, env, d = D) {
  if (!/^[A-Za-z0-9]{10,40}$/.test(shop || '') || !/^[A-Za-z0-9_-]{30,80}$/.test(key || '')) return { status: 401, error: 'bad_key' };
  const t = await d.token(env), sec = await d.get(env, t, 'shopPush/' + shop);
  if (!sec || !same(String(sec.fields.hash || ''), await sha256(key))) return { status: 401, error: 'bad_key' };
  if (!body || typeof body !== 'object') return { status: 400, error: 'bad_body' };
  const b = await d.get(env, t, 'businesses/' + shop);
  if (!b) return { status: 404, error: 'no_biz' };
  if (onConnect) await onConnect(t, shop);
  if (body.ping) return { ok: true, connected: true };

  const order = String(body.order ?? '').trim(), code = String(b.fields.discountCode || '').trim().toLowerCase();
  if (!/^\d{1,15}$/.test(order)) return { status: 400, error: 'bad_order' };
  // הזמנה בלי הקוד שלנו: לא נשמר ממנה כלום
  const codes = [].concat(body.code || []).join(',').toLowerCase().split(',').map((x) => x.trim());
  if (!code || !codes.includes(code)) return { ok: true, ignored: true };

  const now = d.now(), path = `shopOrders/${shop}_${order}`, bkey = keyOf(shop, order), bpath = 'couponBuyers/' + bkey;
  const [cur, buyer] = await Promise.all([d.get(env, t, path), d.get(env, t, bpath)]);
  const c = cur ? cur.fields : {}, bf = buyer ? buyer.fields : {}, status = txt(body.status, 40);

  if (GONE.test(status)) {
    if (!cur) return { ok: true, ignored: true };   // בוטלה לפני ששולמה
    await d.patch(env, t, path, { status, gone: true, updatedAt: new Date(now), phone: null, phoneHeld: false });
    if (bf.memberId && !bf.cancelledAt) await d.patch(env, t, bpath, { cancelledAt: new Date(now), cancelledBy: 'site' });
    return { ok: true, cancelled: true };
  }

  const amount = money(body.amount), at = whenOf(body.date, now), customer = txt(`${body.first || ''} ${body.last || ''}`, 60);
  const rec = { bizId: shop, orderNo: order, code, amount, orderAt: new Date(at), status, gone: false, customer: /\d{3,}|@/.test(customer) ? '' : customer, updatedAt: new Date(now), phone: null, phoneHeld: false };
  if (!cur) rec.at = new Date(now);
  let matched = !!bf.memberId;
  if (bf.memberId) {
    // כבר משויכת (לבד או על ידי המנהל): לא מחליפים אוהד. ביטול שהגיע מהאתר והתהפך - חוזר; ביטול של המנהל - נשאר
    const f = {}; if (bf.cancelledAt && bf.cancelledBy === 'site') Object.assign(f, { cancelledAt: null, cancelledBy: null });
    if (amount != null && amount !== bf.amount) f.amount = amount;
    if (Object.keys(f).length) await d.patch(env, t, bpath, f);
  } else if (!bf.none && (!cur || c.phoneHeld || c.gone)) {   // רק בפעם הראשונה או כשעוד מחכה: שיוך שהמנהל ביטל לא חוזר לבד
    const m = await memberByPhone(d, env, t, body.phone);
    if (m) {
      await d.patch(env, t, bpath, { key: bkey, memberId: m.id, memberName: m.name, by: 'phone', at: new Date(now), bizId: shop, bizName: txt(b.fields.name, 80), amount, orderAt: new Date(at), own: b.fields.ownerMemberId === m.id });
      matched = true;
    } else if (phoneOk(body.phone)) {
      const until = ms(c.phoneUntil) || now + PHONE_DAYS * DAY;   // 30 יום מהפעם הראשונה, גם אם האתר שולח שוב
      if (until > now) Object.assign(rec, { phone: normalizePhoneDigits(body.phone), phoneHeld: true, phoneUntil: new Date(until) });
    }
  }
  await d.patch(env, t, path, rec);
  return { ok: true, matched };
}

export async function shopOrderRequest(request, env, onConnect) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return { status: 413, error: 'too_big' };
  let body = null; try { body = JSON.parse(raw); } catch (e) { /* bad_body */ }
  return handleShopOrder({ shop: request.headers.get('X-YZ-Shop'), key: request.headers.get('X-YZ-Key'), body, onConnect }, env);
}

// המנהל שייך או דחה - הטלפון כבר לא נחוץ
export async function dropPhone(env, t, key, d = D) {
  const m = /^k:([A-Za-z0-9]{10,40}):(\d{1,15})$/.exec(key || ''); if (!m) return;
  const path = `shopOrders/${m[1]}_${m[2]}`, x = await d.get(env, t, path);
  if (x && x.fields.phoneHeld) await d.patch(env, t, path, { phone: null, phoneHeld: false });
}
// פעם ביום: טלפונים שעברו 30 יום בלי החלטה. ההזמנה עצמה נשארת
export async function purgeOrderPhones(env, d = D) {
  const t = await d.token(env), now = d.now(), rows = await d.query(env, t, 'shopOrders', 'phoneHeld', true, 1000);
  let n = 0;
  for (const r of rows) if (!(ms(r.fields.phoneUntil) > now)) { await d.patch(env, t, 'shopOrders/' + r.id, { phone: null, phoneHeld: false }); n++; }
  return n;
}
