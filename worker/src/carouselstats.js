// ══ §816י — התוצאות בקרוסלה לבעל העסק (הטבה בלעדית / "האוהד שמאחורי העסק") ═══════════════════════════
// רמי (29.11): "המטרה שבעל העסק יראה את התוצאות… כל עסק שעושים לו שיהיה לו את הנתונים" + "כן להראות רכישות בקוד".
//
// • carouselHistory/{kind}_{start}_{bizId} - כל תקופה שעסק היה בקרוסלה (kind = ben / fan). נוצר לבד מ-homeCarousel/current
//   (cron פעם בשעה + בכל בקשה של בעלים), כך שכל הטבה/סיפור עתידיים נכנסים בלי עבודה ידנית. התקופות שלפני §816 נזרעו פעם אחת.
//   code / site נלקחים בזמן הצילום: הקוד מכרטיס העסק (discountCode), האתר - רק אם מחובר ב-SITES (benefitsales.js).
// • carouselStats/{histId} - תוצאה מחושבת (מטמון): אירועי carousel בתקופה (אוהדים שונים לפי memberId/sessionId, בלי מנהלים
//   ובלי בעל העסק), רכישות בקוד מ-WooCommerce (אם מחובר), מימושים בחנות (storeRedemptions). מחושב מחדש כל 3 שעות בזמן שבאוויר,
//   ופעם אחרונה אחרי שהתקופה נגמרה - אחר כך נקרא בלבד (שאילתת events בתקופה = אלפי קריאות; לא בכל פתיחה של האזור).
// • שני האוספים בלי חוקים = סגורים לכל לקוח. POST /biz-carousel-stats - אימות בעלים כמו /biz-weekly-stats.
import { getGoogleAccessToken, uidFromIdToken, verifyAdminIdToken } from './jwt.js';
import { firestoreGetDoc, firestorePatch, firestoreCreateDocWithId, firestoreRunQuery, bizIdFromToken } from './firestore.js';
import { SITES, couponSalesRange, couponSalesRangeBiz, manualSalesOf } from './benefitsales.js';

const BASE = (p) => `https://firestore.googleapis.com/v1/projects/${p}/databases/(default)/documents`;
const LIVE_TTL_MS = 3 * 3600 * 1000;
const dayStartIL = (d) => new Date(d + 'T00:00:00+02:00').getTime();   // דצמבר-מרץ: UTC+2 (בקיץ שעה הפרש - זניח לתקופה)
const nextDay = (d) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
export const histId = (kind, start, bizId) => `${kind}_${start}_${bizId}`;

const D = {
  getToken: getGoogleAccessToken, uid: uidFromIdToken, get: firestoreGetDoc, patch: firestorePatch, createWithId: firestoreCreateDocWithId,
  query: firestoreRunQuery, bizFromToken: bizIdFromToken, now: () => Date.now(), verifyAdmin: verifyAdminIdToken,
  events: eventsInRange, sales: (site, code, from, to, env) => couponSalesRange(site, code, from, to, env),
  salesBiz: (bizId, code, from, to, env, t) => couponSalesRangeBiz(bizId, code, from, to, env, t),
};

async function eventsInRange(env, t, fromMs, toMs) {
  const r = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}:runQuery`, {
    method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: 'events' }],
      where: { compositeFilter: { op: 'AND', filters: [
        { fieldFilter: { field: { fieldPath: 'type' }, op: 'EQUAL', value: { stringValue: 'carousel' } } },
        { fieldFilter: { field: { fieldPath: 'createdAt' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: new Date(fromMs).toISOString() } } },
        { fieldFilter: { field: { fieldPath: 'createdAt' }, op: 'LESS_THAN', value: { timestampValue: new Date(toMs).toISOString() } } }] } },
      orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],   // האינדקס type ASC + createdAt DESC (§586ג)
      select: { fields: [{ fieldPath: 'blockId' }, { fieldPath: 'channel' }, { fieldPath: 'memberId' }, { fieldPath: 'sessionId' }, { fieldPath: 'bizId' }, { fieldPath: 'createdAt' }] },
      limit: 40000 } }),
  });
  if (!r.ok) throw new Error('events_query_failed: ' + (await r.text()).slice(0, 200));
  const S = (f, k) => (f && f[k] && (f[k].stringValue || f[k].timestampValue)) || '';
  return (await r.json()).filter((x) => x.document).map((x) => { const f = x.document.fields || {}; return { blockId: S(f, 'blockId'), channel: S(f, 'channel'), memberId: S(f, 'memberId'), sessionId: S(f, 'sessionId'), bizId: S(f, 'bizId'), at: S(f, 'createdAt') }; });
}

// ── מהמסמך החי של הקרוסלה: התקופות הנוכחיות (לכל עסק בהטבה, ולעסק של האוהד) ────────────────────────
export function entriesFromCarousel(car) {
  const f = car && car.fields, out = [];
  if (!f) return out;
  const b = f.ben;
  if (b && b.start && b.end && Array.isArray(b.biz)) {
    const ids = b.biz.map((x) => x && x.id).filter(Boolean);
    for (const id of ids) out.push({ kind: 'ben', bizId: id, start: b.start, end: b.end, label: b.slideTitle || b.title || '', multi: ids.length > 1,
      site: (b.shop && SITES[b.shop.site]) ? b.shop.site : '', store: !!b.store, coupon: !!b.coupon });
  }
  const fn = f.fan;
  if (fn && fn.start && fn.end && fn.bizId) out.push({ kind: 'fan', bizId: fn.bizId, start: fn.start, end: fn.end, label: fn.owner || fn.name || '', multi: false, site: '', store: false, coupon: false });
  return out;
}

// צילום לתוך carouselHistory (רק מה שעוד לא קיים). הקוד - מכרטיס העסק ברגע הצילום (בזמן ההטבה = קוד ההטבה)
export async function snapshotCarousel(env, t, d = D) {
  const car = await d.get(env, t, 'homeCarousel/current');
  let made = 0;
  for (const e of entriesFromCarousel(car)) {
    const id = histId(e.kind, e.start, e.bizId);
    if (await d.get(env, t, `carouselHistory/${id}`)) continue;
    let code = '';
    if (e.kind === 'ben' && e.coupon) { const bz = await d.get(env, t, `businesses/${e.bizId}`); code = (bz && bz.fields.discountCode) || ''; }
    if (await d.createWithId(env, t, 'carouselHistory', id, { ...e, code, createdAt: new Date(d.now()) })) made++;
  }
  return made;
}

// §823 - אותם נתונים לבעל העסק ולמרכז הנתונים (רמי, 1.12: "תמיד מראים את אותם הנתונים לנו ולבעל העסק… שיהיה קבוע").
// כל שורה: מספר = אוהדים שונים (memberId / sessionId), clk[שורה] = כמה לחיצות בסך הכול. STATS_V - גרסת החישוב במטמון.
export const STATS_V = 2;
const uniq = (rows) => { const s = new Set(); for (const r of rows) { const k = r.memberId || r.sessionId; if (k) s.add(k); } return s.size; };
const has = (chs) => (r) => chs.some((c) => (c instanceof RegExp ? c.test(r.channel) : r.channel === c));

export function computeStats(h, events, skip, extra) {
  const ev = events.filter((r) => r.blockId === h.kind && !(r.memberId && skip.has(r.memberId)));
  const s = {}, clk = {};
  const put = (k, rows, clicks) => { s[k] = uniq(rows); clk[k] = clicks == null ? rows.length : clicks; };
  // לב - לפי המצב בסוף (מי שהוריד ונתן שוב - נספר). האירועים לפי הזמן, מהישן לחדש
  const lk = {}; let likeN = 0;
  for (const r of ev.slice().sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')))) {
    const k = r.memberId || r.sessionId; if (!k) continue;
    if (r.channel === 'like') { lk[k] = 1; likeN++; } else if (r.channel === 'unlike') lk[k] = 0;
  }
  put('seen', ev.filter(has(['view']))); put('opened', ev.filter(has(['open'])));
  // §695: view של התיבה נספר חסר עד 31.10 - "ראו" לא יכול להיות פחות מ"פתחו"
  if (s.seen < s.opened) s.seen = s.opened;
  put('readEnd', ev.filter(has(['readEnd'])));
  s.hearts = Object.values(lk).filter(Boolean).length; clk.hearts = likeN;
  if (h.kind === 'ben') {
    put('code', ev.filter(has(['coupon', 'copy', 'siteCopy'])));
    // siteCopy נרשם יחד עם הכפתור שנלחץ (siteGo ב-weekly-render) - נספר באוהדים, לא כלחיצה נוספת
    const site = ev.filter(has(['siteCopy', 'siteBtn', 'site', 'product', /^p:/]));
    put('site', site, site.filter((r) => r.channel !== 'siteCopy').length);
    put('shop', ev.filter(has(['shopTab', 'product', /^p:/])));
    put('instagram', ev.filter(has(['instagram'])));
    put('storeCode', ev.filter(has(['storeCode'])));
    if (h.multi) put('card', ev.filter((r) => r.channel === 'bizClick' && r.bizId === h.bizId));
  } else {
    put('card', ev.filter(has(['bizClick'])));
  }
  return Object.assign(s, { clk, v: STATS_V }, extra || {});
}

async function statsFor(env, t, h, skip, d) {
  const now = d.now(), cacheId = h.id, fromMs = dayStartIL(h.start), endMs = dayStartIL(nextDay(h.end));
  const c = await d.get(env, t, `carouselStats/${cacheId}`);
  const at = c ? new Date(c.fields.at).getTime() : 0, ended = now >= endMs;
  const cached = c && c.fields.json ? JSON.parse(c.fields.json) : null;
  if (cached && cached.v === STATS_V && ((ended && at >= endMs) || (!ended && now - at < LIVE_TTL_MS))) return cached;
  const events = await d.events(env, t, fromMs, Math.min(now, endMs));
  const extra = {};
  if (h.kind === 'ben' && h.code) {   // §836 - בלי site (לא ב-SITES): המפתח שהעסק נתן במרכז הניהול, גם אם התחבר באמצע ההטבה
    try { const sr = h.site ? await d.sales(h.site, h.code, h.start, h.end, env) : await d.salesBiz(h.bizId, h.code, h.start, h.end, env, t); if (sr) extra.sales = sr; } catch (e) { console.error('carousel sales failed', h.id, String(e)); }
  }
  if (h.store) {
    const rs = (await d.query(env, t, 'storeRedemptions', 'bizId', h.bizId, 2000)).map((r) => r.fields).filter((r) => r.benStart === h.start);
    extra.store = { n: rs.length };   // §816יז - בלי סכומים מהחנות/מהאוהד (מגיעים מהאינטגרציה)
  }
  const st = computeStats(h, events, skip, extra);
  await d.patch(env, t, `carouselStats/${cacheId}`, { json: JSON.stringify(st), at: new Date(now) });
  return st;
}

export async function handleBizCarouselStats(body, env, d = D) {
  const { accessToken: bizToken, idToken, bizId: reqBizId, admin } = body || {};
  const t = await d.getToken(env);
  let bizId = null;
  // §823 - מרכז הנתונים קורא את אותו חישוב בדיוק (מנהל + bizId)
  if (admin) {
    try { await d.verifyAdmin(env, idToken); } catch (e) { return { error: 'not_admin' }; }
    const b = reqBizId ? await d.get(env, t, `businesses/${encodeURIComponent(reqBizId)}`) : null;
    if (!b) return { error: 'not_found' };
    bizId = b.id;
  } else if (bizToken) bizId = await d.bizFromToken(env, t, bizToken);
  else if (idToken && reqBizId) {
    let uid = null;
    try { uid = await d.uid(env, idToken); } catch (e) { return { error: 'invalid_id_token' }; }
    const b = await d.get(env, t, `businesses/${encodeURIComponent(reqBizId)}`);
    if (b && b.fields.ownerMemberId === uid) bizId = b.id;
  }
  if (!bizId) return { error: 'not_owner' };
  try { await snapshotCarousel(env, t, d); } catch (e) { console.error('carousel snapshot failed', String(e)); }
  const hist = (await d.query(env, t, 'carouselHistory', 'bizId', bizId, 50)).map((r) => ({ id: r.id, ...r.fields }))
    .sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  if (!hist.length) return { ok: true, items: [] };
  const biz = await d.get(env, t, `businesses/${bizId}`);
  const admins = await d.query(env, t, 'members', 'isAdmin', true, 50);
  const skip = new Set(admins.map((a) => a.id)); if (biz && biz.fields.ownerMemberId) skip.add(biz.fields.ownerMemberId);
  const now = d.now(), items = [];
  for (const h of hist) {
    if (dayStartIL(h.start) > now) continue;   // עוד לא התחיל
    let st = await statsFor(env, t, h, skip, d);
    // §838 - בלי חיבור לאתר: מה שרמי עדכן ידנית. מחוץ למטמון - עדכון נראה מיד, גם אחרי שההטבה נגמרה
    if (h.kind === 'ben' && !st.sales) { const m = manualSalesOf(h); if (m.orders) st = { ...st, sales: { orders: m.orders, revenue: m.revenue, manual: true } }; }
    items.push({ kind: h.kind, start: h.start, end: h.end, label: h.label || '', code: h.code || '', store: !!h.store, multi: !!h.multi,
      live: now < dayStartIL(nextDay(h.end)), stats: st });
  }
  return { ok: true, items };
}
