// ══ §775 — מכירות בקוד קופון של הטבה בלעדית (WooCommerce של העסק) ═══════════════════════════════
// רמי: "עכשיו גם יש לנו חיבור לקוד ואנחנו יודעים כמה מוכרים? תחבר לי את זה עם הנתונים על הקרוסלה".
// מרכז הנתונים (לשונית "מעורבות" ← "הטבות בלעדיות") שולח idToken של מנהל + אתר + קוד + תאריכים,
// והוורקר קורא מ-WooCommerce **רק סיכומים**: כמה הזמנות, מכירות, פריטים, ממוצע, סכום ההנחה, ולפי יום.
// בלי שמות / טלפונים / כתובות של לקוחות - לא נקראים ולא נשמרים.
// 🔑 המפתחות (Read בלבד) - סודות בוורקר: GS_WC_KEY / GS_WC_SECRET. הריפו פומבי - לעולם לא בקוד.
// ⚠️ רק אתרים מהרשימה כאן: הוורקר לא שולח את המפתח לכתובת שמגיעה מהבקשה.
import { verifyAdminIdToken, getGoogleAccessToken } from './jwt.js';
import { firestoreGetDoc, firestorePatch } from './firestore.js';

export const SITES = {   // §796 - מיוצא: admin-shops מסמן עסק שכבר מחובר כאן (Glory) כ"מחובר"
  // §831 - codes: כל הקודים של העסק לטבלת "מימוש קוד קופון" (גם קוד של הטבה שהסתיימה), בנוסף לקוד שבכרטיס
  glory: { base: 'https://glory-street.com', key: 'GS_WC_KEY', secret: 'GS_WC_SECRET', codes: ['MTA10', 'MTA50'] },
};
const TIMEOUT_MS = 15000;
const ymd = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const num = v => { const n = Number(v); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; };

// §836 - עסק שהתחבר במרכז הניהול (admin-shops / הקישור לבעל העסק): המפתח ב-shopKeys/{bizId}, לא סוד בוורקר. כך הטבה של עסק
// כזה (לרט) מקבלת מכירות בקוד לבד מרגע החיבור. רק WooCommerce; הכתובת - מה ששמור עם המפתח. null = עוד לא מחובר.
async function siteOfBiz(env, t, bizId) {
  if (!/^[A-Za-z0-9_-]{6,60}$/.test(String(bizId || ''))) return null;
  const d = await firestoreGetDoc(env, t, 'shopKeys/' + bizId), k = d && d.fields;
  return k && k.platform === 'woocommerce' && k.base && k.creds && k.creds.ck && k.creds.cs ? { base: k.base, creds: k.creds } : null;
}

async function wc(site, env, path) {
  const auth = 'Basic ' + (site.creds ? btoa(site.creds.ck + ':' + site.creds.cs) : btoa(env[site.key] + ':' + env[site.secret]));
  const r = await fetch(site.base + path, { headers: { Authorization: auth, Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!r.ok) throw new Error('wc_' + r.status);
  return r.json();
}

// §804 - לטבלת "מימושי קוד קופון" במרכז הנתונים: אתר ותיק (Glory) - שימושים + הזמנות וסכום מתחילת 2026
// §831 - רמי: "תוסיף לטבלה את שני הקודים של גלורי". ב-2.12 הכרטיס חזר מ-MTA50 ל-MTA10 והטבלה (שקראה רק את הקוד
//    שבכרטיס) התרוקנה. עכשיו: הקוד שבכרטיס + כל הקודים שב-SITES[..].codes, כל רכישה עם הקוד שלה (x.code).
export async function legacyCouponTotals(siteId, code, env) {
  const site = SITES[siteId];
  if (!site || !env[site.key] || !env[site.secret]) return null;
  const want = [...new Set([code, ...(site.codes || [])].filter(Boolean).map(s => String(s).toUpperCase()))];
  if (!want.length) return null;
  const found = [];
  for (const k of want) {
    const cs = await wc(site, env, '/wp-json/wc/v3/coupons?code=' + encodeURIComponent(k.toLowerCase()));
    const c = Array.isArray(cs) && cs[0];
    if (c) found.push({ code: k, id: c.id, usage: num(c.usage_count) });
  }
  if (!found.length) return { found: false };
  const tm = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  // סיכום אחד לכל הקודים יחד (coupon_includes עם כמה מזהים - הזמנה עם שני קודים נספרת פעם אחת)
  const st = await wc(site, env, `/wp-json/wc-analytics/reports/orders/stats?coupon_includes=${found.map(c => c.id).join(',')}&after=2026-01-01T00:00:00&before=${tm}T00:00:00&interval=year`);
  const t = (st && st.totals) || {};
  // §805 - רשימת המימושים עצמם (תאריך + סכום בלבד; שום פרט לקוח לא נשמר או מוחזר)
  let list = [];
  try {
    const seen = new Set();
    for (const c of found) {
      const os = await wc(site, env, `/wp-json/wc-analytics/reports/orders?coupon_includes=${c.id}&after=2026-01-01T00:00:00&before=${tm}T00:00:00&per_page=100&orderby=date&order=desc`);
      for (const o of (Array.isArray(os) ? os : [])) {
        if (/refunded|cancelled|failed/.test(String(o.status || ''))) continue;
        if (seen.has(o.order_id)) { const p = list.find(x => x.id === o.order_id); if (p) p.code += ' + ' + c.code; continue; }
        seen.add(o.order_id);
        list.push({ id: o.order_id, at: String(o.date_created || o.date || ''), amount: num(o.net_total), code: c.code });
      }
    }
    list.sort((x, y) => String(y.at).localeCompare(String(x.at)));
    list = list.slice(0, 100);
    // §810 - רמי: "תמשוך מגלורי את השמות" (לניקוד לאוהד שרכש). רק שם החיוב בהזמנות עם הקוד; שאר פרטי החיוב
    // (טלפון, מייל, כתובת) נזרקים כאן ולא יוצאים מהוורקר. בקשה אחת לכל ההזמנות.
    const ids = list.map(x => x.id).filter(Boolean).slice(0, 100);
    if (ids.length) {
      const od = await wc(site, env, `/wp-json/wc/v3/orders?include=${ids.join(',')}&per_page=${ids.length}&_fields=id,billing`);
      const nm = {}; (Array.isArray(od) ? od : []).forEach(o => { const b = o.billing || {}; nm[o.id] = [b.first_name, b.last_name].filter(Boolean).join(' ').trim().slice(0, 60); });
      list.forEach(x => { x.customer = nm[x.id] || ''; });
    }
    list.forEach(x => { x.key = 'wc:' + siteId + ':' + x.id; delete x.id; });   // §812 - מפתח יציב לשיוך הקונה לאוהד
  } catch (e) { list.forEach(x => { if (x.id) x.key = 'wc:' + siteId + ':' + x.id; delete x.id; }); /* רשימה ושמות לא חובה - הסיכום נשאר */ }
  return { found: true, usage: found.reduce((s2, c) => s2 + c.usage, 0), codes: found.map(c => ({ code: c.code, usage: c.usage })), orders: num(t.orders_count), revenue: num(t.net_revenue), list };
}

// §816י - רכישות בקוד בתקופה, לבעל העסק (התוצאות בקרוסלה): רק מספר הזמנות וסכום. בלי פרטי לקוחות. null = אין חיבור.
export async function couponSalesRange(siteId, code, from, to, env) {
  const site = SITES[siteId];
  if (!site || !env[site.key] || !env[site.secret]) return null;
  return salesRange(site, code, from, to, env);
}
// §836 - אותו דבר לפי העסק (shopKeys)
export async function couponSalesRangeBiz(bizId, code, from, to, env, t) {
  const site = await siteOfBiz(env, t, bizId);
  return site ? salesRange(site, code, from, to, env) : null;
}
async function salesRange(site, code, from, to, env) {
  if (!code || !ymd(from) || !ymd(to)) return null;
  const cs = await wc(site, env, '/wp-json/wc/v3/coupons?code=' + encodeURIComponent(String(code).toLowerCase()));
  const c = Array.isArray(cs) && cs[0];
  if (!c) return { orders: 0, revenue: 0 };
  const end = new Date(to + 'T00:00:00Z'); end.setUTCDate(end.getUTCDate() + 1);
  const st = await wc(site, env, '/wp-json/wc-analytics/reports/orders/stats?coupon_includes=' + c.id + '&after=' + from + 'T00:00:00&before=' + end.toISOString().slice(0, 10) + 'T00:00:00&interval=year');
  const t = (st && st.totals) || {};
  return { orders: num(t.orders_count), revenue: num(t.net_revenue) };
}

// §838 - רכישות באתר שרמי מעדכן ידנית (עסק בלי חיבור, כמו לרט): carouselHistory/{ben_..}.manualSales = JSON { 'YYYY-MM-DD': { o, r } }.
// שמירה לאותו יום מחליפה את היום (לא מוסיפה); 0 הזמנות = מוחק את היום. אתר שמחובר - תמיד הנתון מהאתר.
export function manualSalesOf(h) {
  let m = null;
  try { m = h && h.manualSales ? JSON.parse(h.manualSales) : null; } catch (e) { m = null; }
  const days = Object.entries(m || {}).map(([d, x]) => ({ d, o: num(x.o), r: num(x.r) })).filter((x) => x.o > 0).sort((a, b) => a.d.localeCompare(b.d));
  return { days, orders: days.reduce((s, x) => s + x.o, 0), revenue: num(days.reduce((s, x) => s + x.r, 0)) };
}
const DF = { admin: verifyAdminIdToken, getToken: getGoogleAccessToken, get: firestoreGetDoc, patch: firestorePatch };
const histPath = (bizId, start) => 'carouselHistory/ben_' + start + '_' + bizId;
async function setManualSales(body, env, d) {
  const { bizId, from, day, orders, revenue } = body;
  if (!/^[A-Za-z0-9_-]{6,60}$/.test(String(bizId || '')) || !ymd(from) || !ymd(day)) return { error: 'bad_request' };
  if (!Number.isInteger(orders) || orders < 0 || orders > 9999 || typeof revenue !== 'number' || !(revenue >= 0 && revenue <= 9999999)) return { error: 'bad_amount' };
  const t = await d.getToken(env), p = histPath(bizId, from), h = await d.get(env, t, p);
  if (!h) return { error: 'not_found' };
  if (day < h.fields.start || day > h.fields.end) return { error: 'bad_dates' };
  const m = {};
  manualSalesOf(h.fields).days.forEach((x) => { m[x.d] = { o: x.o, r: x.r }; });
  if (orders) m[day] = { o: orders, r: num(revenue) }; else delete m[day];
  const manualSales = JSON.stringify(m);
  await d.patch(env, t, p, { manualSales, manualSalesAt: new Date() });
  return { ok: true, manual: manualSalesOf({ manualSales }) };
}

export async function handleBenefitSales(body, env, d = DF) {
  const { idToken, site: siteId, bizId, code, from, to } = body || {};
  try { await d.admin(env, idToken); } catch (e) { return { error: 'not_admin' }; }
  if (body.action === 'setManual') return setManualSales(body, env, d);
  let site = SITES[siteId];
  if (!site && bizId) {   // §836
    const t = await d.getToken(env);
    site = await siteOfBiz(env, t, bizId);
    if (!site) { const h = ymd(from) ? await d.get(env, t, histPath(bizId, from)) : null; return { error: 'not_connected', manual: manualSalesOf(h && h.fields) }; }   // §838
  }
  if (!site) return { error: 'unknown_site' };
  if (!site.creds && (!env[site.key] || !env[site.secret])) return { error: 'no_key' };
  if (typeof code !== 'string' || !/^[\p{L}\p{N}_+-]{1,40}$/u.test(code)) return { error: 'bad_code' };
  if (!ymd(from) || !ymd(to) || from > to) return { error: 'bad_dates' };
  try {
    const cs = await wc(site, env, '/wp-json/wc/v3/coupons?code=' + encodeURIComponent(code.toLowerCase()));
    const c = Array.isArray(cs) && cs[0];
    if (!c) return { ok: true, found: false };
    // before = היום שאחרי "to", כדי לכלול את כל היום האחרון (שעון האתר)
    const end = new Date(to + 'T00:00:00Z'); end.setUTCDate(end.getUTCDate() + 1);
    const q = `coupon_includes=${c.id}&after=${from}T00:00:00&before=${end.toISOString().slice(0, 10)}T00:00:00&interval=day&per_page=100`;
    const st = await wc(site, env, '/wp-json/wc-analytics/reports/orders/stats?' + q);
    const t = (st && st.totals) || {};
    const days = ((st && st.intervals) || []).map(x => ({ d: String(x.interval || '').slice(0, 10), o: num(x.subtotals && x.subtotals.orders_count), r: num(x.subtotals && x.subtotals.net_revenue) }))
      .filter(x => x.o || x.r);
    return {
      ok: true, found: true,
      coupon: { amount: num(c.amount), type: String(c.discount_type || ''), usage: num(c.usage_count), expires: c.date_expires || null, individual: !!c.individual_use },
      totals: { orders: num(t.orders_count), revenue: num(t.net_revenue), items: num(t.num_items_sold), avg: num(t.avg_order_value), discount: num(t.coupons) },
      days, at: new Date().toISOString(),
    };
  } catch (e) {
    console.error('benefitSales failed', String(e));
    return { error: String(e.message || e).slice(0, 60) };
  }
}

// ══ §775 — "החנות" בגיליון ההטבה: מוצרים מה-Store API הציבורי של האתר (בלי מפתח) ═══════════════════
// GET /benefit-shop?site=glory → { tabs, products:[{n,p,w,img,url,c}] }. רק במלאי (אאוטלט - בלשונית משלו), רק בקטגוריות
// שבלשוניות. נשמר ב-KV ומתרענן כל 6 שעות - האתר שלו לא נקרא בכל פתיחה של הגיליון.
// מידע ציבורי (אותו דבר שבאתר שלו), ולכן Access-Control-Allow-Origin: *.
const SHOP = {
  glory: { base: 'https://glory-street.com', tabs: [['הכי נמכרים החודש', 'הכי נמכרים'], ['חולצות שחקני כדורגל', 'כדורגל'], ['חולצות שחקני כדורסל', 'כדורסל'], ['חולצות UFC ואיגרוף', 'UFC ואיגרוף'], ['חולצות היפ הופ', 'היפ הופ'], ['חולצות אייקוניות', 'אייקוניות'], ['OUTLET', 'אאוטלט']], solo: ['OUTLET'] },
  // §816 - לרט: לשוניות לפי מזהי קטגוריה (שמות כמו 'קסדות'/'מעילים' חוזרים בכמה ענפים באתר שלהם). דיבוריות לא בהטבה (רמי, 29.11) -
  //    כל מוצר בקטגוריית דיבוריות (147/354) או עם 'דיבורית' בשם לא נכנס לשום לשונית. בלי Visor/חלקים.
  laret: { base: 'https://laret.co.il', byId: true, tabs: [
    ['קסדות', [64, 66, 68, 65, 69, 67, 546, 551, 79, 82, 98, 101, 115, 122, 139, 142]], ['מעילים', [162, 348, 163, 185, 188, 187, 190]],
    ['ציוד חורף', [150, 369, 151, 160, 198, 153, 155, 157, 185, 204]], ['כפפות', [351, 153, 155, 157, 159, 206, 158, 518, 211, 204]],
    ['מיגון', [216, 355, 519, 217]], ['מנעולים', [161, 356]], ['ארגזים ותיקים', [146, 357, 499]]],
    excludeIds: [147, 354], excludeRe: /דיבורית|intercom|airide/i },
};
const SHOP_TTL = 6 * 3600;
const dec = s => String(s || '').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'");

async function buildShop(cfg) {
  const all = [];
  for (let page = 1; page <= 5; page++) {
    const r = await fetch(`${cfg.base}/wp-json/wc/store/v1/products?per_page=100&page=${page}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!r.ok) throw new Error('store_' + r.status);
    const a = await r.json();
    if (!Array.isArray(a) || !a.length) break;
    all.push(...a);
    if (a.length < 100) break;
  }
  const products = [];
  for (const p of all) {
    if (!p.is_in_stock || !p.images || !p.images[0]) continue;
    const cn = (p.categories || []).map(c => dec(c.name));
    if (cfg.byId) {   // §816
      const ids = (p.categories || []).map(c => c.id);
      if ((cfg.excludeIds || []).some(i => ids.includes(i)) || (cfg.excludeRe && cfg.excludeRe.test(dec(p.name)))) continue;
      const c = cfg.tabs.filter(t => t[1].some(i => ids.includes(i))).map(t => t[0]);
      if (!c.length) continue;
      const pr = p.prices || {}, div = Math.pow(10, pr.currency_minor_unit || 0);
      if (!(Number(pr.price) > 0)) continue;   // מוצר בלי מחיר ("צרו קשר") - לא בכרטיסים
      products.push({ n: dec(p.name), p: Number(pr.price) / div, w: Number(pr.regular_price) / div, img: p.images[0].thumbnail || p.images[0].src, url: p.permalink, c });
      continue;
    }
    // §775 (רמי, 13.11) אאוטלט - לשונית אחרונה; מוצר אאוטלט מופיע רק בה (לא גם בכדורגל וכו', כי המחיר והמידות שונים)
    const solo = (cfg.solo || []).find(x => cn.includes(x));
    const c = solo ? cfg.tabs.filter(t => t[0] === solo).map(t => t[1]) : cfg.tabs.filter(t => cn.includes(t[0])).map(t => t[1]);
    if (!c.length) continue;
    const pr = p.prices || {}, div = Math.pow(10, pr.currency_minor_unit || 0);
    products.push({ n: dec(p.name).replace(/\s*[-–]\s*חולצת גרפיקס$/, '').replace(/\s*[-–]\s*מחיר OUTLET$/i, ''), p: Number(pr.price) / div, w: Number(pr.regular_price) / div, img: p.images[0].thumbnail || p.images[0].src, url: p.permalink, c });
  }
  const tabs = cfg.byId ? cfg.tabs.map(t => t[0]).filter(t => products.some(x => x.c.includes(t))) : cfg.tabs.map(t => t[1]);
  return { tabs, products, at: new Date().toISOString() };
}

// ⚡ (13.11) בנייה מהאתר שלו לוקחת ~12 שנ' (4 עמודים של 100), יותר מגבול 8 השנ' בגיליון. לכן הרשימה נשמרת ב-KV
//    (גלובלי - לא לפי מרכז נתונים כמו caches.default): בקשה תמיד מקבלת מה ששמור מיד, ורשימה בת יותר מ-6 שעות
//    מתרעננת ברקע. בנוסף הוורקר מרענן פעם בשעה מה-cron (refreshBenefitShops) - כך שמשתמש כמעט אף פעם לא מחכה.
//    כתיבות KV: עד ~4 ביום לאתר (התקרה החינמית 1,000).
const kvKey = id => 'benefitShop:' + id;
async function refreshShop(env, id) {
  const body = JSON.stringify(await buildShop(SHOP[id]));
  await env.RATE_LIMIT_KV.put(kvKey(id), JSON.stringify({ t: Date.now(), body }));
  return body;
}
export async function refreshBenefitShops(env, force) {
  const out = {};
  for (const id of Object.keys(SHOP)) {
    const c = await env.RATE_LIMIT_KV.get(kvKey(id), 'json');
    if (!force && c && Date.now() - c.t < SHOP_TTL * 1000) { out[id] = 'fresh'; continue; }
    try { await refreshShop(env, id); out[id] = 'refreshed'; } catch (e) { out[id] = 'failed: ' + String(e.message || e).slice(0, 40); }
  }
  return out;
}

export async function handleBenefitShop(url, ctx, env) {
  const id = url.searchParams.get('site'), cfg = SHOP[id];
  const H = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=1800' };
  if (!cfg) return new Response(JSON.stringify({ error: 'unknown_site' }), { status: 404, headers: H });
  try {
    const c = await env.RATE_LIMIT_KV.get(kvKey(id), 'json');
    if (c && c.body) {
      if (Date.now() - c.t > SHOP_TTL * 1000) ctx.waitUntil(refreshShop(env, id).catch(e => console.error('benefitShop refresh failed', String(e))));
      return new Response(c.body, { headers: H });
    }
    return new Response(await refreshShop(env, id), { headers: H });
  } catch (e) {
    console.error('benefitShop failed', String(e));
    return new Response(JSON.stringify({ error: 'store_unavailable' }), { status: 502, headers: H });
  }
}
