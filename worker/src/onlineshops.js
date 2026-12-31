// ══ §796 — עסקים אונליין: סריקת החנות באתר + פרטי האינטגרציה לספירת רכישות בקוד קופון ══════════════
// רמי (22.11): "דף נפרד בדשבורד ניהול… אופציה בעסקים אונליין להזין את הקודים שהם נותנים לי לאינטגרציה.
// כל עסק שיתן יוכל לעלות, אני יסמן לך מהדשבורד".
// POST /admin-shops { idToken, action, bizId?, ... } - מנהל בלבד. admin-shops.html הוא הצרכן היחיד.
//
// שני אוספים חדשים, שניהם **בלי חוקים ב-firestore.rules = סגורים ללקוח** (רק הוורקר, דרך מפתח השירות):
//   • onlineShops/{bizId} - מה שהסריקה מצאה (פלטפורמה, מוצרים, מבצעים) + הסימונים של רמי (שלב, הערה,
//     "מאושר לעלות") + מצב המפתח (פלטפורמה, 4 תווים אחרונים, בדיקה אחרונה). **אין בו סוד.**
//   • shopKeys/{bizId} - הסוד עצמו (מפתח WooCommerce / טוקן Magento / Shopify). לא חוזר לדפדפן לעולם -
//     גם לא למנהל. הריפו פומבי, ולכן הסוד לא נכתב לשום קובץ.
//   • shopFeeds/{bizId} - קישור לפיד המוצרים של החנות (§1069). יש בו מפתח של החנות, ולכן גם הוא לא חוזר לדפדפן.
// ⚠️ הכתובת שאליה נשלח המפתח נגזרת מהאתר שרשום בעסק (בצד הוורקר), לא מהבקשה - כמו SITES ב-benefitsales.js.
//    חריג: Shopify - כתובת ה-myshopify.com שבעל העסק נותן, ורק בתבנית הזאת.
// מה נקרא מהחנויות: רק ספירות (מוצרים, מבצעים, כמה פעמים נוצל הקוד). בלי פרטי לקוחות.
import { verifyAdminIdToken, getGoogleAccessToken } from './jwt.js';
import { loadOpens, whoOpened, openList } from './codeopens.js';   // §1055
import { firestoreListDocs, firestoreGetDoc, firestorePatch, firestoreDeleteDoc, firestoreRunQuery } from './firestore.js';
import { SITES, legacyCouponTotals } from './benefitsales.js';
import { testWix } from './wixapp.js';   // §797
import { MAIL_DOMAIN } from './couponmail.js';   // §804
import { buildShopifyShop, shopifyCats, shopifySearch } from './shopifyshop.js';   // §797ג
import { buildWixShop, wixCats, wixSearch } from './wixshop.js';   // §811
import { loadFeed, buildFeedShop, feedCats, feedSearch, feedUrlOk, feedStats } from './feedshop.js';   // §1069
import { sha256, dropPhone, phoneOk } from './shoporders.js';   // §1054
import { normalizePhoneDigits } from './phone.js';

const T = 15000;
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', 'Accept-Language': 'he,en' };
const STAGES = ['todo', 'sent', 'got', 'live', 'no'];
const SALE_RX = /outlet|sale|אאוטלט|אוטלט|מבצע|סייל|הנח/i;
const dec = s => String(s || '').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'");
const tail = s => '…' + String(s || '').slice(-4);
const err = e => String((e && e.message) || e).slice(0, 80);

async function get(url, headers) {
  return fetch(url, { headers: Object.assign({}, UA, headers || {}), redirect: 'follow', signal: AbortSignal.timeout(T) });
}
async function getJson(url, headers) {
  const r = await get(url, Object.assign({ Accept: 'application/json' }, headers || {}));
  if (!r.ok) throw new Error('http_' + r.status);
  return { r, j: await r.json() };
}
function siteUrl(w) {
  let u = String(w || '').trim();
  if (!u) return null;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; }
}

// ── סריקה: איזו פלטפורמה, כמה מוצרים פתוחים לשליפה, כמה במבצע, אילו קטגוריות מבצע ─────────────────────
// ⚠️ "במבצע" לפי האתר לא תמיד מבצע: ב-Glory וב-STORMO כל המוצרים מסומנים (מחיר מחוק קבוע). allOnSale מסמן את זה.
async function scanSite(website) {
  const u = siteUrl(website);
  if (!u) return { platform: 'none', scanErr: 'אין כתובת תקינה' };
  let r, html;
  try { r = await get(u); html = await r.text(); } catch (e) { return { platform: 'down', scanErr: 'האתר לא נטען (' + err(e) + ')' }; }
  const base = new URL(r.url).origin, has = x => html.includes(x);
  const out = { base, finalUrl: r.url.slice(0, 300), products: null, onSale: null, saleCats: [], open: false };
  if (/instagram\.com|tiktok\.com|facebook\.com|linktr\.ee/i.test(base)) return Object.assign(out, { platform: 'social' });
  if (has('cdn.shopify.com') || has('Shopify.theme')) {
    out.platform = 'shopify';
    let n = 0, sale = 0, page = 1, more = false;
    try {
      for (; page <= 8; page++) {
        const { j } = await getJson(`${base}/products.json?limit=250&page=${page}`);
        const ps = (j && j.products) || [];
        if (!ps.length) break;
        for (const p of ps) { n++; if ((p.variants || []).some(v => v.compare_at_price && +v.compare_at_price > +v.price)) sale++; }
        if (ps.length < 250) break;
        if (page === 8) more = true;
      }
      if (n) Object.assign(out, { open: true, products: n, onSale: sale, more });
    } catch (e) { out.scanErr = 'products.json סגור (' + err(e) + ')'; }
  } else if (has('wp-content') || has('woocommerce')) {
    out.platform = 'wordpress';
    try {
      const p = await get(`${base}/wp-json/wc/store/v1/products?per_page=1`, { Accept: 'application/json' });
      const tot = p.headers.get('x-wp-total');
      if (p.ok && tot != null) {
        out.platform = 'woocommerce'; out.open = true; out.products = +tot;
        const s = await get(`${base}/wp-json/wc/store/v1/products?per_page=1&on_sale=true`, { Accept: 'application/json' });
        out.onSale = s.ok ? +(s.headers.get('x-wp-total') || 0) : null;
        try {
          const { j } = await getJson(`${base}/wp-json/wc/store/v1/products/categories?per_page=100`);
          if (Array.isArray(j)) out.saleCats = j.filter(c => SALE_RX.test(dec(c.name))).map(c => ({ n: dec(c.name), c: +c.count || 0 })).slice(0, 12);
        } catch (e) { /* הקטגוריות לא חובה */ }
      } else if (has('woocommerce')) { out.platform = 'woocommerce'; out.scanErr = 'Store API חסום (' + p.status + ')'; }
    } catch (e) { if (has('woocommerce')) { out.platform = 'woocommerce'; out.scanErr = 'Store API חסום (' + err(e) + ')'; } }
  } else if (has('Magento_') || has('mage/cookies') || has('magento-init')) {
    out.platform = 'magento';
    try {
      const q = encodeURIComponent('{categoryList(filters:{}){product_count children{name product_count}}}');
      const { j } = await getJson(`${base}/graphql?query=${q}`);
      const root = j && j.data && j.data.categoryList && j.data.categoryList[0];
      if (root) {
        Object.assign(out, { open: true, products: +root.product_count || 0 });
        out.saleCats = (root.children || []).filter(c => SALE_RX.test(c.name)).map(c => ({ n: c.name, c: +c.product_count || 0 }));
      }
    } catch (e) { out.scanErr = 'GraphQL סגור (' + err(e) + ')'; }
  } else if (has('static.wixstatic.com') || has('parastorage.com')) {
    out.platform = has('/product-page/') ? 'wixstore' : 'wix';
  } else if (has('konimbo')) out.platform = 'konimbo';
  else if (has('2all.co.il')) out.platform = '2all';
  else if (has('eshopstoresframework')) out.platform = 'eshop';   // §796יח - מערכת ישראלית (Max Sport)
  else if (/Firewall Alert|Access Denied|Attention Required/i.test(html.slice(0, 3000))) Object.assign(out, { platform: 'other', scanErr: 'האתר חוסם סריקה אוטומטית - לבחור מערכת ידנית' });
  else out.platform = 'other';
  if (out.products && out.onSale != null) out.allOnSale = out.onSale >= out.products * 0.9;
  return out;
}

// ── בדיקת חיבור: המפתח עובד? כמה פעמים נוצל הקוד? (ספירה בלבד) ──────────────────────────────────────
async function testKey(k, code, env) {
  const at = new Date().toISOString();
  try {
    if (k.platform === 'woocommerce') {
      const H = { Authorization: 'Basic ' + btoa(k.creds.ck + ':' + k.creds.cs) };
      const any = await get(`${k.base}/wp-json/wc/v3/coupons?per_page=1`, Object.assign({ Accept: 'application/json' }, H));
      if (any.status === 401 || any.status === 403) return { ok: false, err: 'המפתח לא מתקבל באתר (' + any.status + ') - לבדוק שההרשאה היא קריאה ושהקודים הועתקו במלואם', at };
      if (!any.ok) return { ok: false, err: 'האתר החזיר ' + any.status, at };
      if (!code) return { ok: true, keyOk: true, found: null, at };
      const { j } = await getJson(`${k.base}/wp-json/wc/v3/coupons?code=${encodeURIComponent(code.toLowerCase())}`, H);
      const c = Array.isArray(j) && j[0];
      return c ? { ok: true, keyOk: true, found: true, usage: +c.usage_count || 0, amount: String(c.amount || ''), type: String(c.discount_type || ''), at }
        : { ok: true, keyOk: true, found: false, at };
    }
    if (k.platform === 'magento') {
      const H = { Authorization: 'Bearer ' + k.creds.token };
      const f = 'searchCriteria[filterGroups][0][filters][0][field]=code&searchCriteria[filterGroups][0][filters][0][value]=' + encodeURIComponent(code || '___') + '&searchCriteria[filterGroups][0][filters][0][conditionType]=eq';
      const r = await get(`${k.base}/rest/V1/coupons/search?${f}`, Object.assign({ Accept: 'application/json' }, H));
      if (r.status === 401 || r.status === 403) return { ok: false, err: 'הטוקן לא מתקבל באתר (' + r.status + ') - צריך הרשאה ל-Marketing/Cart Price Rules', at };
      if (!r.ok) return { ok: false, err: 'האתר החזיר ' + r.status, at };
      const j = await r.json(), c = j && j.items && j.items[0];
      if (!code) return { ok: true, keyOk: true, found: null, at };
      return c ? { ok: true, keyOk: true, found: true, usage: +c.times_used || 0, at } : { ok: true, keyOk: true, found: false, at };
    }
    if (k.platform === 'shopify') {
      // אפליקציה מה-Dev Dashboard (מ-1.1.2026 אין יצירת מפתח ישן מהניהול): client credentials → טוקן קצר → GraphQL
      const tr = await fetch(`https://${k.creds.shop}/admin/oauth/access_token`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({ grant_type: 'client_credentials', client_id: k.creds.clientId, client_secret: k.creds.clientSecret }), signal: AbortSignal.timeout(T),
      });
      if (!tr.ok) return { ok: false, err: 'Shopify לא נתן טוקן (' + tr.status + ') - לבדוק שהאפליקציה מותקנת בחנות ושהפרטים נכונים', at };
      const { access_token } = await tr.json();
      if (!code) return { ok: true, keyOk: true, found: null, at };
      const gq = await fetch(`https://${k.creds.shop}/admin/api/2025-10/graphql.json`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': access_token },
        body: JSON.stringify({ query: 'query($c:String!){codeDiscountNodeByCode(code:$c){codeDiscount{... on DiscountCodeBasic{asyncUsageCount} ... on DiscountCodeFreeShipping{asyncUsageCount} ... on DiscountCodeBxgy{asyncUsageCount}}}}', variables: { c: code } }),
        signal: AbortSignal.timeout(T),
      });
      const j = await gq.json();
      if (j.errors) return { ok: false, keyOk: true, err: 'טוקן תקין, אבל חסרה הרשאה לקריאת הנחות (read_discounts)', at };
      const n = j.data && j.data.codeDiscountNodeByCode;
      return n ? { ok: true, keyOk: true, found: true, usage: +((n.codeDiscount || {}).asyncUsageCount) || 0, at } : { ok: true, keyOk: true, found: false, at };
    }
    // §797 - Wix: מחובר דרך אפליקציית Yellow Zone (instanceId מה-webhook), לא מפתח שהוזן ידנית
    if ((k.platform === 'wix' || k.platform === 'wixstore') && k.creds && k.creds.instanceId) return testWix(env, k, code);
    return { ok: null, note: 'נשמר בלבד - לפלטפורמה הזאת עוד אין בדיקה אוטומטית', at };
  } catch (e) { return { ok: false, err: err(e), at }; }
}

// §821 - רמי: "אצל כולם שיהיה ככה תמיד סכום". testKey סופר רק שימושים; כאן - הזמנות בקוד, סכום, ורשימה (תאריך · סכום ·
// שם החיוב בלבד, לשיוך לאוהד כמו ב-Glory). רק לטבלת המימושים במרכז הנתונים - לא נשמר ב-onlineShops.test.
// Wix כבר מחזיר sum מ-testWix. מחזיר { ok, orders, revenue, list } או { ok:false, err } (אז מוצג למה אין סכום).
const num2 = v => { const n = Number(v); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; };
const BAD_ST = /refunded|cancel|failed|closed/i;
const GONE = /^(wc-)?(refunded|cancelled|canceled|closed)$/i;   // §1040 - בוטלה / הוחזרה כולה (לא החזר חלקי ולא תשלום שנכשל): gone = המפתחות שלהן
// פרטי ההזמנה נשמרים עם השיוך, כדי ש"העסקאות שלי" של האוהד לא תצטרך לפנות לאתר של העסק
const orderOf = b => (/^[A-Za-z0-9_-]{4,64}$/.test(String(b.bizId || '')) ? { bizId: String(b.bizId), bizName: String(b.bizName || '').slice(0, 80), amount: Number.isFinite(b.amount) ? b.amount : null, orderAt: Number.isFinite(b.orderAt) ? new Date(b.orderAt) : null } : {});
export async function couponSales(k, code, bizId) {
  const key = id => 'k:' + bizId + ':' + id;
  try {
    if (k.platform === 'woocommerce') {
      const H = { Authorization: 'Basic ' + btoa(k.creds.ck + ':' + k.creds.cs) };
      const { j: cs } = await getJson(`${k.base}/wp-json/wc/v3/coupons?code=${encodeURIComponent(code.toLowerCase())}`, H);
      const c = Array.isArray(cs) && cs[0];
      if (!c) return { ok: true, orders: 0, revenue: 0, list: [] };
      const tm = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10), rng = `coupon_includes=${c.id}&after=2020-01-01T00:00:00&before=${tm}T00:00:00`;
      const { j: st } = await getJson(`${k.base}/wp-json/wc-analytics/reports/orders/stats?${rng}&interval=year`, H);
      const t = (st && st.totals) || {};
      let list = [], gone = [];
      try {
        const { j: os } = await getJson(`${k.base}/wp-json/wc-analytics/reports/orders?${rng}&per_page=100&orderby=date&order=desc`, H);
        gone = (Array.isArray(os) ? os : []).filter(o => GONE.test(String(o.status || ''))).map(o => key(o.order_id));
        list = (Array.isArray(os) ? os : []).filter(o => !BAD_ST.test(String(o.status || ''))).map(o => ({ id: o.order_id, at: String(o.date_created || o.date || ''), amount: num2(o.net_total), customer: '' }));
        const ids = list.map(x => x.id).filter(Boolean).slice(0, 100);
        if (ids.length) {
          const { j: od } = await getJson(`${k.base}/wp-json/wc/v3/orders?include=${ids.join(',')}&per_page=${ids.length}&_fields=id,billing`, H);
          const nm = {}; (Array.isArray(od) ? od : []).forEach(o => { const b = o.billing || {}; nm[o.id] = [b.first_name, b.last_name].filter(Boolean).join(' ').trim().slice(0, 60); });
          list.forEach(x => { x.customer = nm[x.id] || ''; });
        }
      } catch (e) { /* רשימה ושמות לא חובה - הסיכום נשאר */ }
      list.forEach(x => { x.key = key(x.id); delete x.id; });
      return { ok: true, orders: num2(t.orders_count), revenue: num2(t.net_revenue), list, gone };
    }
    if (k.platform === 'magento') {
      const H = { Authorization: 'Bearer ' + k.creds.token, Accept: 'application/json' };
      const f = 'searchCriteria[filterGroups][0][filters][0][field]=coupon_code&searchCriteria[filterGroups][0][filters][0][value]=' + encodeURIComponent(code) + '&searchCriteria[filterGroups][0][filters][0][conditionType]=eq&searchCriteria[pageSize]=100';
      const r = await get(`${k.base}/rest/V1/orders?${f}&fields=items[entity_id,created_at,grand_total,status,customer_firstname,customer_lastname]`, H);
      if (r.status === 401 || r.status === 403) return { ok: false, err: 'אין הרשאה לקריאת הזמנות (Sales) בטוקן' };
      if (!r.ok) return { ok: false, err: 'קריאת ההזמנות נכשלה (' + r.status + ')' };
      const j = await r.json();
      const gone = ((j && j.items) || []).filter(o => GONE.test(String(o.status || ''))).map(o => key(o.entity_id));
      const list = ((j && j.items) || []).filter(o => !BAD_ST.test(String(o.status || ''))).map(o => ({ key: key(o.entity_id), at: String(o.created_at || ''), amount: num2(o.grand_total), customer: [o.customer_firstname, o.customer_lastname].filter(Boolean).join(' ').trim().slice(0, 60) }));
      return { ok: true, orders: list.length, revenue: num2(list.reduce((s, x) => s + x.amount, 0)), list, gone };
    }
    if (k.platform === 'shopify') {
      const tr = await fetch(`https://${k.creds.shop}/admin/oauth/access_token`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({ grant_type: 'client_credentials', client_id: k.creds.clientId, client_secret: k.creds.clientSecret }), signal: AbortSignal.timeout(T),
      });
      if (!tr.ok) return { ok: false, err: 'Shopify לא נתן טוקן (' + tr.status + ')' };
      const { access_token } = await tr.json();
      const gq = await fetch(`https://${k.creds.shop}/admin/api/2025-10/graphql.json`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': access_token },
        body: JSON.stringify({ query: 'query($q:String!){orders(first:100,query:$q,sortKey:CREATED_AT,reverse:true){nodes{legacyResourceId createdAt cancelledAt displayFinancialStatus currentTotalPriceSet{shopMoney{amount}} billingAddress{firstName lastName}}}}', variables: { q: 'discount_code:' + JSON.stringify(String(code)) } }),
        signal: AbortSignal.timeout(T),
      });
      const j = await gq.json();
      if (j.errors) return { ok: false, err: 'חסרה הרשאה לקריאת הזמנות (read_orders) באפליקציה' };
      const gone = (((j.data || {}).orders || {}).nodes || []).filter(o => o.cancelledAt || /^(REFUNDED|VOIDED)$/.test(String(o.displayFinancialStatus || ''))).map(o => key(o.legacyResourceId));
      const list = (((j.data || {}).orders || {}).nodes || []).filter(o => !o.cancelledAt && !/REFUNDED|VOIDED/.test(String(o.displayFinancialStatus || '')))
        .map(o => { const b = o.billingAddress || {}; return { key: key(o.legacyResourceId), at: String(o.createdAt || ''), amount: num2(o.currentTotalPriceSet && o.currentTotalPriceSet.shopMoney && o.currentTotalPriceSet.shopMoney.amount), customer: [b.firstName, b.lastName].filter(Boolean).join(' ').trim().slice(0, 60) }; });
      return { ok: true, orders: list.length, revenue: num2(list.reduce((s, x) => s + x.amount, 0)), list, gone };
    }
    return { ok: false, err: 'למערכת הזאת עוד אין קריאת סכום' };
  } catch (e) { return { ok: false, err: 'קריאת הסכום נכשלה (' + err(e) + ')' }; }
}

// ── קלט המפתח לפי פלטפורמה. מחזיר { creds, hint } או { error } ─────────────────────────────────────
function parseCreds(platform, c) {
  const s = v => String(v || '').trim();
  if (platform === 'woocommerce') {
    const ck = s(c.ck), cs = s(c.cs);
    if (!/^ck_[a-f0-9]{30,60}$/i.test(ck) || !/^cs_[a-f0-9]{30,60}$/i.test(cs)) return { error: 'צריך שני קודים: אחד שמתחיל ב-ck_ ואחד שמתחיל ב-cs_ (להעתיק במלואם)' };
    return { creds: { ck, cs }, hint: tail(ck) };
  }
  if (platform === 'magento') {
    const token = s(c.token);
    if (!/^[A-Za-z0-9._-]{20,400}$/.test(token)) return { error: 'הטוקן לא נראה תקין (Access Token מ-System ← Integrations)' };
    return { creds: { token }, hint: tail(token) };
  }
  if (platform === 'shopify') {
    const shop = s(c.shop).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!/^[a-z0-9][a-z0-9-]{0,60}\.myshopify\.com$/.test(shop)) return { error: 'כתובת החנות צריכה להסתיים ב-myshopify.com' };
    const clientId = s(c.clientId), clientSecret = s(c.clientSecret);
    if (!clientId && !clientSecret) return { creds: { shop }, hint: shop, partial: true };
    if (!/^[A-Za-z0-9]{16,80}$/.test(clientId) || !/^[A-Za-z0-9_-]{16,120}$/.test(clientSecret)) return { error: 'Client ID / Client secret לא נראים תקינים' };
    return { creds: { shop, clientId, clientSecret }, hint: shop };
  }
  const text = s(c.text);
  if (!text || text.length > 2000) return { error: 'להדביק את הפרטים שבעל העסק נתן (עד 2,000 תווים)' };
  return { creds: { text }, hint: tail(text) };
}

// ══ §796ד/יב — "מה יש באתר" לכל עסק WooCommerce: לשוניות + מוצרים (רמי, 23.11) ═══════════════════════
// עד 6 לשוניות קטגוריה, 12 מוצרים בכל אחת. (§796יב, רמי: "אל תחייב לשים מומלצים, שפשוט יהיה 6 קטגוריות"
// + "הוא יכול לבחור בכל קטגוריה איזה מוצר ולא רק בראשונה?") - אין לשונית "מומלצים" נפרדת. שני מצבים:
//   • auto - "הכי נמכרים" + 4 הקטגוריות שהכי מופיעות בין 100 הנמכרים + קטגוריית מבצעים/אאוטלט אם יש (אחרת 5).
//   • manual - עד 6 הקטגוריות שבעל העסק בחר, בסדר שלו (shopCats).
// בכל לשונית: המוצרים שנבחרו לה (tabPins[k], בסדר 1-12) ראשונים, ואחריהם הנמכרים ביותר עד 12.
// מפתח לשונית: 'top' = הכי נמכרים, 'c<id>' = קטגוריה. מוצר שהוסר (hidden) לא מופיע באף לשונית, אלא אם נבחר במפורש.
// "הכי נמכרים" = orderby=popularity של WooCommerce עצמו (מונה המכירות של כל מוצר, מתחילת הדרך).
// מידע ציבורי (Store API, בלי מפתח). נשמר ב-KV לכל עסק, מתרענן כל 6 שעות ומתבטל בשמירת הגדרות.
const SHOP_MAX = 12, TABS_MAX = 6, BIZSHOP_TTL = 6 * 3600 * 1000;
const JUNK_CAT = /^(upsell|uncategorized|ללא קטגוריה|כללי|all|הכל|כל המוצרים)$/i;
// (§797ג) היה /^(top|cd{1,12})$/ - בק-סלאש שנבלע ב-heredoc: tabPins של לשוניות קטגוריה נזרקו בשמירה. Shopify: מזהי collection של 12+ ספרות.
const TABKEY_RX = /^(top|c\d{1,15})$/;
// §797ג - חנות שאפשר להציג: WooCommerce פתוחה, או Shopify (נסרקה כפתוחה, או סומנה ידנית כ-Shopify). platformManual גובר.
const platOf = f => (f && (f.platformManual || f.platform)) || '';
// §804 - חיבור במייל: חנות בלי API (למשל Wix בלי האפליקציה) מפנה את התראת ההזמנה בקוד ל-<mailKey>@in.yellowzone.co.il
const mailOk = f => !!(f && f.connMode === 'mail' && f.mailKey);
// §1054 - האתר שולח אלינו הזמנות עם הקוד (shoporders.js). pushAt = הקריאה הראשונה שהתקבלה
const pushOk = f => !!(f && f.connMode === 'push' && f.pushAt);
const linkOk = f => shopOk(f) || mailOk(f);
const isWix = f => /^wix/.test(platOf(f));   // §811 - 'wix' / 'wixstore' (הסריקה) - קטלוג מדפים ציבוריים
// §1069 - חנות בלי חיבור למערכת שלה, שנתנה קישור לפיד מוצרים (shopFeeds/{bizId}). הפיד גובר על המערכת
const feedOk = f => !!(f && f.feed && f.base);
async function feedOf(env, at, id, s) {
  const d = await firestoreGetDoc(env, at, 'shopFeeds/' + id);
  if (!d || !d.fields.url) throw new Error('אין קישור לפיד');
  return loadFeed(d.fields.url, s.base);
}
const shopOk = f => feedOk(f) || !!(f && f.base && ((platOf(f) === 'woocommerce' && f.open) || (platOf(f) === 'shopify' && (f.open || f.platformManual === 'shopify')) || (isWix(f) && f.isShop !== false)));
const sapi = (base, q) => getJson(`${base}/wp-json/wc/store/v1/${q}`).then(x => x.j);
const prodOut = p => {
  const pr = p.prices || {}, div = Math.pow(10, pr.currency_minor_unit || 0);
  return { id: p.id, n: dec(p.name), p: Number(pr.price) / div, w: Number(pr.regular_price) / div, img: (p.images && p.images[0] && (p.images[0].thumbnail || p.images[0].src)) || '', url: p.permalink };
};
const usable = p => p && p.is_in_stock !== false && p.images && p.images[0];
// מוצרים שנבחרו ללשוניות. תאימות: pinned הישן (רשימה אחת, §796ד-יא) = הבחירה של הלשונית הראשונה.
function tabPinsOf(shop, firstKey) {
  const tp = Object.assign({}, shop.tabPins || {});
  if (!shop.tabPins && (shop.pinned || []).length && firstKey) tp[firstKey] = shop.pinned;
  return tp;
}
export async function buildBizShop(shop) {
  if (platOf(shop) === 'shopify') return buildShopifyShop(shop, { SHOP_MAX, TABS_MAX, SALE_RX, tabPinsOf });   // §797ג
  if (isWix(shop)) return buildWixShop(shop, { SHOP_MAX, TABS_MAX, SALE_RX, tabPinsOf });   // §811
  const base = shop.base;
  const auto = !(shop.shopMode === 'manual' && (shop.shopCats || []).length);
  const wantTop = auto || shop.shopCats.some(x => x.id === TOP_ID);   // §826
  const [catsR, topR] = await Promise.all([
    sapi(base, 'products/categories?per_page=100'),
    wantTop ? sapi(base, 'products?per_page=100&orderby=popularity&order=desc') : null,
  ]);
  const cats = catsR || [];
  const total = shop.products || 0;
  const cat = id => cats.find(c => c.id === id);
  const plan = [];   // { k, t, cat?, sale?, url, count }
  // §814 - hideCats: קטגוריות שרמי הסתיר (למשל "כל רחבי הארץ" בהר המתנות - קטגוריית משלוח, לא מוצרים). לא עולות כלשונית בשום מצב.
  const hideC = new Set((shop.hideCats || []).map(Number).filter(Number.isFinite));
  if (!auto) {
    for (const x of shop.shopCats) {
      if (plan.length >= TABS_MAX) break;
      if (x.id === TOP_ID) { plan.push({ k: 'top', t: 'הכי נמכרים', url: base, count: total }); continue; }   // §826 - "הכי נמכרים" כבחירה
      const c = cat(x.id); if (c && !hideC.has(c.id)) plan.push({ k: 'c' + c.id, t: dec(c.name), cat: c, url: c.permalink || base, count: c.count, sale: SALE_RX.test(dec(c.name)) });
    }
  } else {
    plan.push({ k: 'top', t: 'הכי נמכרים', url: base, count: total });
    const freq = {};
    for (const p of topR || []) for (const c of p.categories || []) freq[c.id] = (freq[c.id] || 0) + 1;
    // קטגוריה בשם "הכי נמכרים…" של האתר היא כפילות של הלשונית שלנו (נמדד ב-Glory: "הכי נמכרים החודש")
    const ok = c => c && !hideC.has(c.id) && c.count >= 3 && !JUNK_CAT.test(dec(c.name).trim()) && !SALE_RX.test(dec(c.name)) && !/הכי נמכר|נמכרים ביותר|best ?sell/i.test(dec(c.name)) && !(total && c.count > total * 0.8);
    const sale = cats.filter(c => !hideC.has(c.id) && c.count >= 3 && SALE_RX.test(dec(c.name)) && !JUNK_CAT.test(dec(c.name))).sort((a, b) => b.count - a.count)[0];
    const want = TABS_MAX - 1 - (sale ? 1 : 0);
    const chosen = Object.keys(freq).map(Number).map(cat).filter(ok).sort((a, b) => freq[b.id] - freq[a.id] || b.count - a.count).slice(0, want);
    if (chosen.length < want) chosen.push(...cats.filter(c => ok(c) && !chosen.includes(c)).sort((a, b) => b.count - a.count).slice(0, want - chosen.length));
    for (const c of chosen) plan.push({ k: 'c' + c.id, t: dec(c.name), cat: c, url: c.permalink || base, count: c.count });
    if (sale) plan.push({ k: 'c' + sale.id, t: dec(sale.name), cat: sale, url: sale.permalink || base, count: sale.count, sale: true });
  }
  const tp = tabPinsOf(shop, plan[0] && plan[0].k);
  const pinsFor = k => (tp[k] || []).map(x => x.id).filter(Number.isFinite).slice(0, SHOP_MAX);
  const allPinned = [...new Set(plan.flatMap(x => pinsFor(x.k)))];
  const hide = new Set((shop.hidden || []).map(x => x.id).filter(Number.isFinite));
  // במקביל (ברצף זה לקח ~15 שנ' מול האתרים - נמדד 23.11): המוצרים שנבחרו (בקשה אחת) + כל קטגוריה
  const [pinR, ...lists] = await Promise.all([
    allPinned.length ? sapi(base, `products?include=${allPinned.slice(0, 100).join(',')}&per_page=${Math.min(100, allPinned.length)}`).catch(() => []) : null,
    ...plan.map(x => x.cat ? sapi(base, `products?per_page=30&orderby=popularity&order=desc&category=${x.cat.id}`).catch(() => []) : Promise.resolve(topR || [])),
  ]);
  const byId = Object.fromEntries((pinR || []).filter(usable).map(p => [p.id, prodOut(p)]));
  const tabs = [];
  plan.forEach((x, i) => {
    const pins = pinsFor(x.k).map(id => byId[id]).filter(Boolean);
    const taken = new Set(pins.map(p => p.id));
    const fill = (lists[i] || []).filter(p => usable(p) && !hide.has(p.id) && !taken.has(p.id)).map(prodOut);
    const products = pins.concat(fill).slice(0, SHOP_MAX);
    if (products.length >= 3) tabs.push({ k: x.k, t: x.t, products, pinned: pins.length, url: x.url, count: x.count, sale: !!x.sale });
  });
  const deal = tabs.find(t => t.sale);
  return { base, total, mode: auto ? 'auto' : 'manual', tabs, deal: deal ? { t: deal.t, count: deal.count } : null, at: new Date().toISOString() };
}
const bizShopKey = id => 'bizShop2:' + id;   // §796יב - מפתח חדש: התצוגות הישנות (עם לשונית "מומלצים") לא נקראות יותר
async function bizShopFresh(env, at, id, force) {
  if (!force) {
    const c = await env.RATE_LIMIT_KV.get(bizShopKey(id), 'json');
    if (c && c.body && Date.now() - c.t < BIZSHOP_TTL) return c.body;
  }
  let sd = await firestoreGetDoc(env, at, 'onlineShops/' + id);
  // עסק שעוד לא נסרק (רמי לא הריץ "סריקת האתרים") - נסרק כאן פעם אחת, כדי שקישור הדוגמה לא ייצא ריק
  if (!sd) {
    const bd = await firestoreGetDoc(env, at, 'businesses/' + id);
    if (!bd || bd.fields.status !== 'approved' || !bd.fields.website) throw new Error('not_open_woo');
    const s = await scanSite(bd.fields.website);
    const rec = { platform: s.platform, base: s.base || null, finalUrl: s.finalUrl || null, open: !!s.open, products: s.products ?? null, onSale: s.onSale ?? null,
      allOnSale: !!s.allOnSale, more: !!s.more, saleCats: s.saleCats || [], scanErr: s.scanErr || null, scannedAt: new Date() };
    await firestorePatch(env, at, 'onlineShops/' + id, rec);
    sd = { fields: rec };
  }
  if (!shopOk(sd.fields)) throw new Error('not_open_woo');
  const body = JSON.stringify(feedOk(sd.fields) ? buildFeedShop(sd.fields, await feedOf(env, at, id, sd.fields), { SHOP_MAX, TABS_MAX, tabPinsOf }) : await buildBizShop(sd.fields));
  await env.RATE_LIMIT_KV.put(bizShopKey(id), JSON.stringify({ t: Date.now(), body }));
  return body;
}
// GET /biz-shop?biz=<id> - ציבורי (אותו מידע שבאתר של העסק). ל-biz-shop-demo.html ובהמשך לכרטיס העסק.
export async function handleBizShop(url, env) {
  const id = url.searchParams.get('biz') || '';
  const H = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=600' };
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return new Response('{"error":"bad_biz"}', { status: 400, headers: H });
  try {
    return new Response(await bizShopFresh(env, await getGoogleAccessToken(env), id, false), { headers: H });
  } catch (e) {
    const m = err(e);
    return new Response(JSON.stringify({ error: m === 'not_open_woo' ? m : 'shop_unavailable' }), { status: m === 'not_open_woo' ? 404 : 502, headers: H });
  }
}

// GET /biz-shop-list → { ids:[...] } - העסקים שרמי סימן "מאושר לעלות לכרטיס" (showProducts) ושיש להם חנות WooCommerce פתוחה.
// home.html קורא פעם אחת לטעינה, ורק לעסק ברשימה פונה ל-/biz-shop כשהכרטיס נפתח (לא בקשה על כל עסק).
// Cache API של Cloudflare ל-10 דקות (בלי כתיבות KV - התקרה החינמית 1,000 ביום); סימון חדש עולה תוך ≤10 דק'.
export async function handleBizShopList(request, env, ctx) {
  const H = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=600' };
  const cache = caches.default, key = new Request(new URL('/biz-shop-list', request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const at = await getGoogleAccessToken(env);
    const rows = await firestoreRunQuery(env, at, 'onlineShops', 'showProducts', true, 300);
    const ids = rows.filter(r => shopOk(r.fields)).map(r => r.id);
    const res = new Response(JSON.stringify({ ids }), { headers: H });
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    console.error('bizShopList failed', String(e));
    return new Response('{"ids":[]}', { headers: Object.assign({}, H, { 'Cache-Control': 'no-store' }) });
  }
}

// ══ §796ו — קישור לבעל העסק: בוחר בעצמו אוטומטי / 5 קטגוריות + מוצרים ראשונים (רמי, 23.11) ══════════════
// shop-setup.html?biz=<id>&k=<חתימה>. החתימה = HMAC-SHA256 של "<bizId>:<linkVer>" במפתח שנגזר מהמפתח הפרטי של
// חשבון השירות (סוד קיים בוורקר - בלי סוד חדש). "קישור חדש" ב-admin מעלה את linkVer ← הקישור הקודם מפסיק לעבוד.
// הקישור נותן רק את השדות האלה (shopMode / shopCats / tabPins / hidden) - לא מפתחות, לא שלב, לא אישור לעלות.
let _linkKey = null;
async function linkKey(env) {
  if (_linkKey) return _linkKey;
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sa.private_key + '|shop-owner-link-v1'));
  _linkKey = await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return _linkKey;
}
async function linkSig(env, bizId, ver) {
  const s = await crypto.subtle.sign('HMAC', await linkKey(env), new TextEncoder().encode(bizId + ':' + (ver || 1)));
  return btoa(String.fromCharCode(...new Uint8Array(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 24);
}
const sameStr = (a, b) => { a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
// §826 - רמי: "הכי נמכרים נעלם אם זה אופציה בחירה". במצב ידני "הכי נמכרים" היא אפשרות בחירה כמו קטגוריה: id 0
// (מזהי קטגוריה תמיד > 0). 0 רק כשנשלח במפורש 0 - לא מ-id ריק/חסר (+'' === 0), שנזרק כמו קודם.
const TOP_ID = 0;
const cleanCat = c => {
  const z = !!c && (c.id === 0 || c.id === '0'), id = z ? TOP_ID : Math.trunc(+(c && c.id));
  return { id: id === 0 && !z ? -1 : id, n: String((c && c.n) || '').slice(0, 80) };
};
const withTop = (cats, plat, total) => [{ id: TOP_ID, n: /^(wix|feed)/.test(plat || '') ? 'חדשים באתר' : 'הכי נמכרים', c: total || 0, top: true }].concat(cats || []);
function cleanShopFields(body) {
  const f = {};
  if ('shopMode' in body) f.shopMode = body.shopMode === 'manual' ? 'manual' : 'auto';
  if ('shopCats' in body) f.shopCats = [].concat(body.shopCats || []).slice(0, TABS_MAX).map(cleanCat).filter(c => c.id >= 0);
  if ('pinned' in body) f.pinned = [].concat(body.pinned || []).slice(0, SHOP_MAX)
    .map(p => ({ id: Math.trunc(+p.id), n: String(p.n || '').slice(0, 120), img: String(p.img || '').slice(0, 400) })).filter((p, i, a) => p.id > 0 && a.findIndex(x => x.id === p.id) === i);
  if ('tabPins' in body) {
    const tp = {}, src = body.tabPins && typeof body.tabPins === 'object' ? body.tabPins : {};
    for (const k of Object.keys(src).filter(k => TABKEY_RX.test(k)).slice(0, 20)) {
      const arr = [].concat(src[k] || []).slice(0, SHOP_MAX).map(p => ({ id: Math.trunc(+p.id), n: String(p.n || '').slice(0, 120), img: String(p.img || '').slice(0, 400) })).filter((p, i, a2) => p.id > 0 && a2.findIndex(x => x.id === p.id) === i);
      if (arr.length) tp[k] = arr;
    }
    f.tabPins = tp; f.pinned = [];   // pinned הישן מתבטל ברגע שיש tabPins
  }
  if ('hidden' in body) f.hidden = [].concat(body.hidden || []).slice(0, 200)
    .map(p => ({ id: Math.trunc(+p.id), n: String(p.n || '').slice(0, 120), img: String(p.img || '').slice(0, 400) })).filter((p, i, a) => p.id > 0 && a.findIndex(x => x.id === p.id) === i);
  return f;
}
async function siteCats(base, plat, total) {
  return withTop(await siteCats0(base, plat), plat, total);   // §826
}
async function siteCats0(base, plat) {
  if (plat === 'shopify') return shopifyCats(base);   // §797ג
  if (/^wix/.test(plat)) return wixCats(base);   // §811
  const cs = await sapi(base, 'products/categories?per_page=100');
  return (cs || []).filter(c => c.count > 0 && !JUNK_CAT.test(dec(c.name).trim())).map(c => ({ id: c.id, n: dec(c.name), c: c.count })).sort((a, b) => b.c - a.c);
}
async function siteSearch(base, q, plat) {
  if (plat === 'shopify') return shopifySearch(base, q);   // §797ג
  if (/^wix/.test(plat)) return wixSearch(base, q);   // §811
  q = String(q || '').trim().slice(0, 60);
  if (q.length < 2) return [];
  const a = await sapi(base, 'products?per_page=12&search=' + encodeURIComponent(q));
  return (a || []).filter(usable).map(prodOut);
}
// התצוגה הנוכחית (מה-KV או בנייה) - לרשימת "המוצרים שבכרטיס עכשיו" בדף הבחירה
async function currentShop(env, at, id) {
  try { const j = JSON.parse(await bizShopFresh(env, at, id, false)); return { tabs: (j.tabs || []).map(t => ({ k: t.k, t: t.t, pinned: t.pinned || 0, products: t.products })) }; } catch (e) { return null; }
}
// §796יג - האם האתר מחובר לספירת הקופון: מפתח שנבדק ועבד, או סוד ותיק בוורקר (Glory, SITES ב-benefitsales.js)
// §818 - רמי: "לא מעניין אותי אם בחר בקטגוריות, כל עוד נתן את פרטי האינטגרציה אפשר לעלות אותו וסיימנו טיפול; הבחירה אוטומטית ותמיד יכול מהאזור האישי".
// חיבור שעבר בדיקה = עולה לכרטיס לבד (showProducts + stage live). לא דורס: עסק ש"לא מעוניין", או שסימון "מאושר לעלות" בוטל ידנית (false מפורש).
const autoLive = (s, f) => { if (s.showProducts === false || s.stage === 'no' || s.showProducts === true) return; if (!shopOk(Object.assign({}, s, f))) return; f.showProducts = true; f.stage = 'live'; };
// §1054 - קריאה ראשונה מהאתר = מחובר, ועולה לכרטיס לבד כמו כל חיבור שעבר בדיקה
export async function markPush(env, at, bizId) {
  const sd = await firestoreGetDoc(env, at, 'onlineShops/' + bizId), s = (sd && sd.fields) || {};
  if (pushOk(s)) return;
  const f = { connMode: 'push', pushAt: new Date(), updatedAt: new Date(), updatedBy: 'shop-order' };
  if (!s.stage || s.stage === 'todo' || s.stage === 'sent') f.stage = 'got';
  autoLive(s, f);
  await firestorePatch(env, at, 'onlineShops/' + bizId, f);
}
function keyState(env, s) {
  const host = u => { try { return new URL(u).hostname.replace(/^www./, ''); } catch (e) { return ''; } };
  const legacy = s.base && Object.values(SITES).some(x => env[x.key] && env[x.secret] && host(x.base) === host(s.base));
  if (legacy) return { connected: true, legacy: true };
  if (mailOk(s)) return { connected: true, mail: true };   // §804
  if (pushOk(s)) return { connected: true, push: true };   // §1054
  if (s.key && !s.key.partial && (!s.test || s.test.ok !== false)) return { connected: true, hint: s.key.hint, found: s.test ? s.test.found : null };
  return { connected: false, err: s.test && s.test.ok === false ? s.test.err : null };
}
// POST /shop-owner { biz, k, action: 'get' | 'search' | 'save', ... } - ציבורי, מאומת בחתימה בלבד
export async function handleShopOwner(body, env) {
  const { biz, k, action } = body || {};
  if (typeof biz !== 'string' || !/^[A-Za-z0-9_-]{4,64}$/.test(biz) || typeof k !== 'string') return { error: 'bad_link' };
  const at = await getGoogleAccessToken(env);
  const sd = await firestoreGetDoc(env, at, 'onlineShops/' + biz);
  if (!sd || !sameStr(k, await linkSig(env, biz, sd.fields.linkVer || 1))) return { error: 'bad_link' };
  const s = sd.fields;
  if (!linkOk(s)) return { error: 'not_open_woo' };
  const plat = platOf(s);
  try {
    // §804 - מצב מייל: הדף מציג רק את הוראות ההפניה + כמה התראות כבר התקבלו (בלי לשוניות ומוצרים - אין קטלוג)
    if (!shopOk(s)) {
      if (action !== 'get') return { error: 'not_open_woo' };
      const bd = await firestoreGetDoc(env, at, 'businesses/' + biz);
      const mails = await firestoreRunQuery(env, at, 'couponMails', 'bizId', biz, 200).catch(() => []);
      const last = mails.map(m => m.fields.at).filter(Boolean).sort().pop() || null;
      return { ok: true, mailMode: true, mailAddr: s.mailKey + '@' + MAIL_DOMAIN, mails: mails.length, withAmount: mails.filter(m => m.fields.amount != null).length, last,
        code: (bd && bd.fields.discountCode) || '', name: (bd && bd.fields.name) || '', platform: plat };
    }
    if (action === 'get') {
      const bd = await firestoreGetDoc(env, at, 'businesses/' + biz);
      const shop = await currentShop(env, at, biz);
      const first = shop && shop.tabs[0] && shop.tabs[0].k;
      // §811 - חנות שמחוברת במייל וגם מציגה מוצרים (MUGS): שלב 1 בדף = הכתובת + סטטוס ההתראות, במקום מפתח
      let mail = null;
      if (mailOk(s)) { const ms = await firestoreRunQuery(env, at, 'couponMails', 'bizId', biz, 200).catch(() => []); mail = { addr: s.mailKey + '@' + MAIL_DOMAIN, mails: ms.length, withAmount: ms.filter(m => m.fields.amount != null).length, last: ms.map(m => m.fields.at).filter(Boolean).sort().pop() || null }; }
      const ks = keyState(env, s), all = feedOk(s) ? await feedOf(env, at, biz, s) : null;   // §1069
      return { ok: true, mail, key: all ? { connected: true, feed: true, orders: ks.connected } : ks, code: (bd && bd.fields.discountCode) || '', name: (bd && bd.fields.name) || '', site: s.base, total: s.products || 0, mode: s.shopMode === 'manual' ? 'manual' : 'auto', cats: s.shopCats || [], tabPins: tabPinsOf(s, first), hidden: s.hidden || [], allCats: all ? withTop(feedCats(all), 'feed', all.length) : await siteCats(s.base, plat, s.products), shop, platform: plat };
    }
    if (action === 'search') return { ok: true, products: feedOk(s) ? feedSearch(await feedOf(env, at, biz, s), body.q) : await siteSearch(s.base, body.q, plat) };
    // §796יג - בעל העסק מחבר את האתר בעצמו (מפתח קריאה של WooCommerce): נבדק מיד, ורק אם עבד - נשמר כמחובר
    if (action === 'saveKey') {
      // §801 - רמי: "תנעל את האפשרות לגעת בקודים". אתר שכבר מחובר - החיבור לא מוחלף מהקישור (רק דרכנו, ב-admin-shops).
      if (keyState(env, s).connected || feedOk(s)) return { error: 'האתר כבר מחובר. לשינוי החיבור - כתבו לנו 💛' };
      const pc = parseCreds(plat, body.creds || {});   // §797ג - Shopify: myshopify + Client ID + Client secret
      if (pc.error) return { error: pc.error };
      if (pc.partial) return { error: 'צריך גם את ה-Client ID וגם את ה-Client secret' };
      const bd = await firestoreGetDoc(env, at, 'businesses/' + biz);
      const k = { platform: plat, base: s.base, creds: pc.creds, savedAt: new Date(), savedBy: 'owner-link' };
      const test = await testKey(k, (bd && bd.fields.discountCode) || '', env);
      if (test.ok !== true) return { error: test.err || (plat === 'shopify' ? 'החיבור לא הצליח - בדקו את כתובת ה-myshopify ושהעתקתם את Client ID ו-Client secret במלואם' : 'החיבור לא הצליח - בדקו שהעתקתם את שני הקודים במלואם ושההרשאה היא "קריאה"') };
      await firestorePatch(env, at, 'shopKeys/' + biz, k);
      const f = { key: { platform: plat, hint: pc.hint, savedAt: new Date(), partial: false }, test, updatedAt: new Date(), updatedBy: 'owner-link' };
      if (!s.stage || s.stage === 'todo' || s.stage === 'sent') f.stage = 'got';
      autoLive(s, f);   // §818
      await firestorePatch(env, at, 'onlineShops/' + biz, f);
      return { ok: true, key: { connected: true, hint: pc.hint, found: test.found } };
    }
    if (action === 'save') {
      // (23.11) רמי: חיבור האתר הוא חובה בקישור - "זה מדרבן אותם"
      if (!keyState(env, s).connected && !feedOk(s)) return { error: 'קודם מחברים את האתר (שלב 1) - ואז שומרים' };
      const f = cleanShopFields(body);
      if (f.shopMode === 'manual' && !(f.shopCats || []).length) return { error: 'במצב ידני צריך לבחור לפחות קטגוריה אחת' };
      f.updatedAt = new Date(); f.updatedBy = 'owner-link'; f.ownerSetAt = new Date();
      // §801/§802 - רמי: "לא רוצה לאשר, זו החלטה שלו - רק חשוב לי לדעת… אבל בשינויים מבעל העסק".
      // נכנס לתוקף מיד; על מסמך העסק נרשם shopOwnerChangeAt + תקציר → תגית "🛍️ שינה את 'מה יש באתר'" ליד השם במרכז הניהול.
      // (במקום המייל+פוש של §801.) כשל ברישום לא מפיל את השמירה.
      await firestorePatch(env, at, 'onlineShops/' + biz, f);
      try {
        const pinsN = Object.values(f.tabPins || {}).reduce((n, x) => n + x.length, 0);
        const sum = (f.shopMode === 'manual' ? 'ידני: ' + (f.shopCats || []).map(c => c.n).join(' · ') : 'אוטומטי') + ' · ' + pinsN + ' קבועים · ' + (f.hidden || []).length + ' הוסרו';
        await firestorePatch(env, at, 'businesses/' + biz, { shopOwnerChangeAt: new Date(), shopOwnerChange: sum.slice(0, 300) });
      } catch (e) { console.error('owner shop change mark failed', e); }
      try { await bizShopFresh(env, at, biz, true); } catch (e) { return { ok: true, rebuild: err(e) }; }
      return { ok: true, shop: await currentShop(env, at, biz) };
    }
  } catch (e) { return { error: 'האתר לא ענה (' + err(e) + ')' }; }
  return { error: 'bad_action' };
}

// POST /biz-shop-link { accessToken } או { idToken, bizId } - מהאזור האישי של העסק (business-dashboard.html):
// אותו אימות כמו /biz-weekly-stats, ומחזיר את הקישור החתום ל-shop-setup.html. רק לעסק שכבר "עלה לכרטיס" (showProducts).
export async function handleBizShopLink(body, env, ownerBizId) {
  const bizId = await ownerBizId(body);
  if (!bizId) return { error: 'not_owner' };
  const at = await getGoogleAccessToken(env);
  let sd = await firestoreGetDoc(env, at, 'onlineShops/' + bizId);
  // §796יב - עסק חדש (עוד לא נסרק): נסרק כאן, כדי שכל עסק עם חנות יקבל את הבחירה כבר אחרי ההרשמה, בלי פעולה של רמי
  if (!sd) {
    const bd = await firestoreGetDoc(env, at, 'businesses/' + bizId);
    if (!bd || bd.fields.status !== 'approved' || !bd.fields.website) return { ok: true, shop: false };
    const sc = await scanSite(bd.fields.website);
    const rec = { platform: sc.platform, base: sc.base || null, finalUrl: sc.finalUrl || null, open: !!sc.open, products: sc.products ?? null, onSale: sc.onSale ?? null,
      allOnSale: !!sc.allOnSale, more: !!sc.more, saleCats: sc.saleCats || [], scanErr: sc.scanErr || null, scannedAt: new Date() };
    await firestorePatch(env, at, 'onlineShops/' + bizId, rec);
    sd = { fields: rec };
  }
  const f = sd.fields;
  if (mailOk(f) && !shopOk(f)) return { ok: true, shop: true, mailMode: true, url: await setupUrl(env, bizId, f.linkVer || 1) };   // §804
  if (!shopOk(f) || f.isShop === false) return { ok: true, shop: false };
  return { ok: true, shop: true, live: !!f.showProducts, filled: !!f.ownerSetAt, url: await setupUrl(env, bizId, f.linkVer || 1), mode: f.shopMode === 'manual' ? 'manual' : 'auto',
    pinned: Object.values(f.tabPins || {}).reduce((n, x) => n + x.length, 0) || (f.pinned || []).length, cats: (f.shopCats || []).map(c => c.n) };
}
const setupUrl = async (env, bizId, ver) => `https://yellowzone.co.il/shop-setup.html?biz=${bizId}&k=${await linkSig(env, bizId, ver)}`;

const pickBiz = (id, f) => ({
  id, name: f.name || '', website: f.website || '', status: f.status || '',
  code: f.discountCode || '', redeem: [].concat(f.discountRedeemMode || []), discountText: f.discountText || '',
  phone: f.whatsapp || f.ownerPhone || f.phone || '', owner: [f.ownerFirst, f.ownerLast].filter(Boolean).join(' '),
});

export async function handleOnlineShops(body, env) {
  const { idToken, action, bizId } = body || {};
  let admin;
  try { admin = await verifyAdminIdToken(env, idToken); } catch (e) { return { error: 'not_admin' }; }
  const by = typeof admin === 'string' ? admin : 'admin';
  const at = await getGoogleAccessToken(env);
  if (action === 'list') {
    const [bs, ss] = await Promise.all([firestoreListDocs(env, at, 'businesses'), firestoreListDocs(env, at, 'onlineShops')]);
    const shops = Object.fromEntries(ss.map(d => [d.id, d.fields]));
    // עסק שכבר מחובר ב-benefitsales.js (סוד בוורקר, Glory) - מסומן legacyKey כדי שלא ייראה "בלי מפתח"
    const legacy = Object.values(SITES).filter(s => env[s.key] && env[s.secret]).map(s => new URL(s.base).hostname.replace(/^www\./, ''));
    const host = w => { const u = siteUrl(w); try { return u ? new URL(u).hostname.replace(/^www\./, '') : ''; } catch (e) { return ''; } };
    // §796יח - גם עסקים שממתינים לאישור (רמי: "העסק שממתין מקס ספורט… תוסיף אותו לרשימה")
    const rows = bs.filter(d => (d.fields.status === 'approved' || d.fields.status === 'pending') && String(d.fields.website || '').trim())
      .map(d => Object.assign(pickBiz(d.id, d.fields), { shop: shops[d.id] || null, legacyKey: legacy.includes(host(d.fields.website)) }));
    // §796ח - הקישור לבעל העסק ליד כל חנות WooCommerce פתוחה (רמי: "את הלינק תוסיף לרשימה ליד כל עסק")
    for (const r of rows) if (linkOk(r.shop)) r.setupUrl = await setupUrl(env, r.id, r.shop.linkVer || 1);
    return { ok: true, rows };
  }
  // §804 - מרכז הנתונים: "מימושי קוד קופון" - שורה לכל חנות מחוברת (מפתח / אפליקציה / ותיק בוורקר / מייל).
  // מפתח ואפליקציה - בדיקה חיה (testKey, כמו "בדיקה" ב-admin-shops); ותיק - benefitsales; מייל - סיכום couponMails.
  if (action === 'redemptions') {
    const [bs, ss, mails, pushed] = await Promise.all([firestoreListDocs(env, at, 'businesses'), firestoreListDocs(env, at, 'onlineShops'), firestoreListDocs(env, at, 'couponMails').catch(() => []), firestoreListDocs(env, at, 'shopOrders', 5000).catch(() => [])]);
    const bizF = Object.fromEntries(bs.map(d => [d.id, d.fields]));
    const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
    const rows = await Promise.all(ss.filter(d => bizF[d.id] && keyState(env, d.fields).connected).map(async d => {
      const f = d.fields, b = bizF[d.id], code = b.discountCode || '', ks = keyState(env, f);
      const r = { id: d.id, name: b.name || '', platform: platOf(f) || '', code, conn: ks.mail ? 'mail' : ks.push ? 'push' : ks.legacy ? 'key' : platOf(f) === 'wix' || platOf(f) === 'wixstore' ? 'app' : 'key', orders: null, revenue: null, last: null, err: '' };
      try {
        if (ks.mail) {
          // §807 - אותה הזמנה (מספר הזמנה) שהגיעה פעמיים = מימוש אחד; תאריך = תאריך ההזמנה מההתראה, אחרת רגע ההגעה
          const seen = new Set(), m = mails.filter(x => x.fields.bizId === d.id).filter(x => { const no = x.fields.orderNo; if (!no) return true; if (seen.has(no)) return false; seen.add(no); return true; })
            .map(x => ({ id: x.id, fields: Object.assign({}, x.fields, { at: x.fields.orderAt || x.fields.at }) }));
          r.orders = m.length; r.revenue = m.reduce((s2, x) => s2 + (Number(x.fields.amount) || 0), 0);
          r.noAmount = m.filter(x => x.fields.amount == null).length;
          r.last = m.map(x => x.fields.at).filter(Boolean).sort().pop() || null; r.mailAddr = f.mailKey + '@' + MAIL_DOMAIN;
          r.list = m.map(x => ({ key: 'm:' + x.id, at: x.fields.at || '', amount: x.fields.amount == null ? null : Number(x.fields.amount), orderNo: x.fields.orderNo || '', customer: x.fields.customer || '' }));   // §805 / §808
        } else if (ks.push) {   // §1054
          const m = pushed.filter(x => x.fields.bizId === d.id), live = m.filter(x => !x.fields.gone), k = x => 'k:' + d.id + ':' + x.fields.orderNo;
          r.orders = live.length; r.revenue = live.reduce((s2, x) => s2 + (Number(x.fields.amount) || 0), 0); r.noAmount = live.filter(x => x.fields.amount == null).length;
          r.list = live.map(x => ({ key: k(x), at: x.fields.orderAt || x.fields.at || '', amount: x.fields.amount ?? null, orderNo: x.fields.orderNo || '', customer: x.fields.customer || '', phone: x.fields.phoneHeld && Date.parse(x.fields.phoneUntil) > Date.now() ? x.fields.phone : '' }));
          r.gone = m.filter(x => x.fields.gone).map(k); r.last = r.list.map(x => x.at).filter(Boolean).sort().pop() || f.pushAt || null;
        } else if (ks.legacy) {
          const sid = Object.keys(SITES).find(k => host(SITES[k].base) === host(f.base));
          const t = await legacyCouponTotals(sid, code, env);
          if (t && t.found) { r.orders = t.orders; r.revenue = t.revenue; r.usage = t.usage; r.list = t.list || []; r.codes = t.codes || []; } else r.err = 'הקוד לא נמצא באתר';   // §831 - כל הקודים
          r.last = new Date().toISOString();
        } else {
          const kd = await firestoreGetDoc(env, at, 'shopKeys/' + d.id);
          const t = kd ? await testKey(kd.fields, code, env) : null;
          if (t && t.ok) {
            r.orders = t.usage ?? null; r.revenue = t.sum ?? null; if (t.found === false) r.err = 'הקוד לא נמצא באתר'; await firestorePatch(env, at, 'onlineShops/' + d.id, { test: t });
            // §821 - סכום לכולם: הבדיקה לא החזירה סכום (Woo / Magento / Shopify) → קריאת ההזמנות בקוד
            if (r.revenue == null && code) {
              const sl = await couponSales(kd.fields, code, d.id);
              if (sl.ok) { r.revenue = sl.revenue; r.list = sl.list; r.gone = sl.gone || []; if (sl.orders > (r.orders || 0)) r.orders = sl.orders; }
              else r.amountErr = sl.err;
            }
          }
          else r.err = (t && t.err) || 'אין מפתח שמור';
          r.last = (t && t.at) || null;
        }
      } catch (e) { r.err = err(e); }
      return r;
    }));
    rows.sort((x, y) => (y.orders || 0) - (x.orders || 0));
    // §808 - רמי: "חשוב לי לדעת מי היוזרים שלי שרוכשים". שם הלקוח (רק כשבעל העסק שולח אותו) ↔ שם פרטי + משפחה של חבר.
    // התאמה מדויקת אחרי נרמול (רווחים, גרשיים, אותיות קטנות), גם בסדר הפוך. כמה חברים באותו שם = "כמה אפשרויות", לא מנחשים.
    if (rows.some(r => (r.list || []).some(x => x.customer || x.phone))) {
      const mem = await firestoreListDocs(env, at, 'members', 20000).catch(() => []);
      const nz = s => String(s || '').toLowerCase().replace(/[׳'"״`.\-]/g, '').replace(/\s+/g, ' ').trim();
      const idx = {}, tel = {};
      for (const m2 of mem) {
        if (phoneOk(m2.fields.phone)) { const p = normalizePhoneDigits(m2.fields.phone); (tel[p] = tel[p] || []).push({ id: m2.id, name: ((m2.fields.firstName || '') + ' ' + (m2.fields.lastName || '')).trim(), status: m2.fields.status || '' }); }   // §1054
        const fn = nz(m2.fields.firstName), ln = nz(m2.fields.lastName);
        if (!fn || !ln) continue;
        for (const k of [fn + ' ' + ln, ln + ' ' + fn]) (idx[k] = idx[k] || []).push({ id: m2.id, name: (m2.fields.firstName || '') + ' ' + (m2.fields.lastName || ''), status: m2.fields.status || '' });
      }
      for (const r of rows) for (const x of r.list || []) {
        if (x.phone && tel[x.phone]) x.phoneHits = tel[x.phone].slice(0, 5);   // §1054 - אותו טלפון, אבל לא חבר מאושר אחד
        if (!x.customer) continue;
        const hits = idx[nz(x.customer)] || [];
        const uniq = [...new Map(hits.map(h => [h.id, h])).values()];
        x._same = uniq.map(h => h.id);   // §1055 - גם כשיש כמה באותו שם
        x.member = uniq.length === 1 ? uniq[0] : uniq.length > 1 ? { many: uniq.length } : null;
      }
    }
    // §812 - שיוך שאושר ידנית (רמי: "לאחר שאנחנו מאשרים שזה הוא… אופציה להחליף… לבחור מישהו אחר"): couponBuyers/{key}
    const buyers = await firestoreListDocs(env, at, 'couponBuyers').catch(() => []);
    const bmap = Object.fromEntries(buyers.map(d => [d.id, d.fields]));
    for (const r of rows) for (const x of r.list || []) { const bk = x.key && bmap[x.key.replace(/[/]/g, '_')]; if (bk && bk.memberId) x.buyer = { id: bk.memberId, name: bk.memberName || '', by: bk.by === 'phone' ? 'phone' : '', own: !!bk.own }; if (bk && bk.none && !bk.memberId) x.none = true; if (bk && bk.cancelledAt) x.cancelled = bk.cancelledAt; }
    // §1040 - הזמנה ששויכה לאוהד ובוטלה באתר: מסומנת לבד (המטבעות יורדים) ומוחזרת לרשימה כ"בוטלה"
    for (const r of rows) for (const k of r.gone || []) {
      const id = k.replace(/[/]/g, '_'), bk = bmap[id]; if (!bk || !bk.memberId) continue;
      if (!bk.cancelledAt) { bk.cancelledAt = new Date().toISOString(); await firestorePatch(env, at, 'couponBuyers/' + id, { cancelledAt: new Date(), cancelledBy: 'site' }).catch(() => {}); }
      (r.goneList = r.goneList || []).push({ key: k, at: bk.orderAt || bk.at || '', amount: bk.amount ?? null, customer: '', buyer: { id: bk.memberId, name: bk.memberName || '' }, cancelled: bk.cancelledAt });
    }
    // §827 + §1055 - מי פתח את הקוד לפני ההזמנה (עד 3 ימים), כולם ולא רק הקרוב, וגם מי שפתח דרך ההטבה הבלעדית בקרוסלה.
    // הצעה בלבד, לא שיוך. opener (אחד + מספר האחרים) נשאר למרכז הנתונים, רק כשאין אוהד יחיד באותו שם.
    if (rows.length) {
      const [hist, admins] = await Promise.all([firestoreListDocs(env, at, 'carouselHistory', 500).then(a => a.map(d => d.fields), () => null), firestoreRunQuery(env, at, 'members', 'isAdmin', true, 50).catch(() => [])]);
      const { opens, failed } = await loadOpens(env, at, rows.map(r => r.id), hist || []);
      const names = {};
      for (const r of rows) {
        for (const x of r.list || []) {
          if (!x.key || !x.at || x.buyer || x.none) continue;
          const w = whoOpened(opens[r.id], x.at, x._same); if (!w.length) continue;
          x.openers = w.slice(0, 10); x.openersMore = Math.max(0, w.length - 10); x.openers.forEach(o => { names[o.id] = ''; });
          if (x.member && x.member.id) continue;
          const c = w.slice().sort((a, b) => Math.abs(a.mins) - Math.abs(b.mins))[0]; x.opener = { id: c.id, mins: c.mins, others: w.length - 1 }; names[c.id] = '';
        }
        r.opens = openList(opens[r.id], (r.list || []).filter(x => x.buyer && x.at && !x.cancelled).map(x => ({ key: x.key, at: x.at, m: x.buyer.id })), { since: Date.now() - 90 * 86400e3, skip: admins.map(d => d.id).concat(bizF[r.id].ownerMemberId || []) });
        if (failed.has(r.id) || !hist) r.opensErr = true;
      }
      await Promise.all(Object.keys(names).map(async id => { const md = await firestoreGetDoc(env, at, 'members/' + id).catch(() => null); names[id] = md ? ((md.fields.firstName || '') + ' ' + (md.fields.lastName || '')).trim() : ''; }));
      for (const r of rows) for (const x of r.list || []) { delete x._same; for (const o of [x.opener, ...(x.openers || [])]) if (o) o.name = names[o.id] || 'אוהד'; }
    }
    // §866 - רמי (15.12): "תוסיף את מה שהיה עד עכשיו כבר למרכז ניהול לרשימת עסקאות". מימושים בקוד בחנות (§816, storeRedemptions)
    // נכנסים לאותה רשימה. האוהד ידוע (הוא ביקש את הקוד) - אין שיוך ואין החלפה. אין סכום (§816יז).
    const reds = await firestoreListDocs(env, at, 'storeRedemptions', 5000).catch(() => []);
    const byBiz = {};
    for (const x of reds) { const f = x.fields || {}; if (f.bizId) (byBiz[f.bizId] = byBiz[f.bizId] || []).push({ key: 'sr:' + x.id, at: f.at || '', amount: null, code: 'קוד בחנות' + (f.branch ? ' · ' + f.branch : ''), fixed: true, buyer: f.memberId ? { id: f.memberId, name: f.name || 'אוהד' } : null, customer: f.memberId ? '' : (f.name || '') }); }
    for (const [id, list] of Object.entries(byBiz)) {
      const b = bizF[id] || {};
      rows.push({ id: 'store:' + id, name: b.name || 'עסק', platform: '', code: '', conn: 'store', orders: list.length, revenue: null, amountErr: 'בלי סכום בחנות', last: list.map(x => x.at).filter(Boolean).sort().pop() || null, err: '', list });
    }
    return { ok: true, rows, unmatched: mails.filter(x => !x.fields.bizId).length };
  }
  // §812 - שיוך / החלפה / ביטול של הקונה לאוהד. key = 'm:<couponMail>' או 'wc:<site>:<order>'. memberId ריק = ביטול.
  if (action === 'setBuyer' || action === 'setCancel' || action === 'setNone') {
    const key = String(body.key || '');
    if (!/^(m:[A-Za-z0-9]{10,40}|wc:[a-z0-9_-]{1,30}:\d{1,12}|k:[A-Za-z0-9]{10,40}:\d{1,15})$/.test(key)) return { error: 'bad_key' };
    // §1040 - הזמנה שבוטלה או הוחזרה (רמי, 25.12). המטבעות נספרים מהמסמך הזה, אז הסימון מוריד אותם
    if (action === 'setCancel') { await firestorePatch(env, at, 'couponBuyers/' + key.replace(/[/]/g, '_'), { key, cancelledAt: body.cancelled ? new Date() : null, cancelledBy: body.cancelled ? by : null }); return { ok: true }; }
    const docId = key.replace(/[/]/g, '_');
    // §1054 - "לא חבר שלנו": יורדת מ"לטיפול", בלי מטבעות, והטלפון נמחק
    if (action === 'setNone') { await firestorePatch(env, at, 'couponBuyers/' + docId, { key, memberId: null, memberName: null, none: true, by, at: new Date() }); await dropPhone(env, at, key); return { ok: true, none: true }; }
    const mid = String(body.memberId || '');
    if (!mid) { await firestoreDeleteDoc(env, at, 'couponBuyers/' + docId).catch(() => {}); return { ok: true, cleared: true }; }
    if (!/^[A-Za-z0-9]{10,40}$/.test(mid)) return { error: 'bad_member' };
    const md = await firestoreGetDoc(env, at, 'members/' + mid);
    if (!md) return { error: 'האוהד לא נמצא' };
    if (md.fields.status !== 'approved') return { error: 'האוהד עוד לא חבר מאושר, ולכן אי אפשר לשייך אליו.' };   // §1054 - רמי, 28.12
    // §1054 - שיוך ממרכז הנתונים בא בלי העסק, ואז המטבעות לא נספרו. בהזמנה עם 'k:' העסק נמצא במפתח
    const o = orderOf(body); if (!o.bizId) { const mk = /^k:([A-Za-z0-9]{10,40}):/.exec(key); if (mk) o.bizId = mk[1]; }
    const obd = o.bizId ? await firestoreGetDoc(env, at, 'businesses/' + o.bizId) : null;
    if (obd && !o.bizName) o.bizName = String(obd.fields.name || '').slice(0, 80);
    const memberName = ((md.fields.firstName || '') + ' ' + (md.fields.lastName || '')).trim();
    await firestorePatch(env, at, 'couponBuyers/' + docId, { key, memberId: mid, memberName, by, at: new Date(), none: null, own: !!(obd && obd.fields.ownerMemberId === mid), ...o });
    await dropPhone(env, at, key);
    return { ok: true, buyer: { id: mid, name: memberName, own: !!(obd && obd.fields.ownerMemberId === mid) } };
  }
  if (typeof bizId !== 'string' || !/^[A-Za-z0-9_-]{4,64}$/.test(bizId)) return { error: 'bad_biz' };
  const bd = await firestoreGetDoc(env, at, 'businesses/' + bizId);
  if (!bd) return { error: 'no_biz' };
  const biz = bd.fields, path = 'onlineShops/' + bizId;
  // §1054 - סוד חדש לתוסף שהעסק מתקין באתר. נשמר רק הגיבוב; סוד חדש מבטל את הקודם. מוצג פעם אחת, בתוך הקובץ שיורד
  if (action === 'pushKey') {
    if (!String(biz.discountCode || '').trim()) return { error: 'לעסק אין קוד קופון' };
    const secret = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(33)))).replace(/[+/]/g, c => (c === '+' ? '-' : '_'));
    await firestorePatch(env, at, 'shopPush/' + bizId, { hash: await sha256(secret), createdAt: new Date(), by });
    return { ok: true, secret, code: String(biz.discountCode).trim() };
  }
  if (action === 'pushOff') {
    await firestoreDeleteDoc(env, at, 'shopPush/' + bizId).catch(() => {});
    await firestorePatch(env, at, path, { connMode: null, pushAt: null, updatedAt: new Date(), updatedBy: by });
    return { ok: true };
  }
  // §1069 - קישור לפיד מוצרים: נבדק מהשרת מיד, ונשמר רק אם יש בו מוצרים להציג. עולה לכרטיס לבד, כמו כל חיבור שעבר בדיקה
  if (action === 'feedSet') {
    const cd = await firestoreGetDoc(env, at, path), s = (cd && cd.fields) || {};
    if (!platOf(s) || ['woocommerce', 'shopify'].includes(platOf(s)) || isWix(s)) return { error: 'לחנות הזאת יש חיבור רגיל, לא צריך פיד' };
    const base = s.base || (siteUrl(biz.website) && new URL(siteUrl(biz.website)).origin);
    if (!base) return { error: 'לעסק אין כתובת אתר' };
    const url = feedUrlOk(body.url, base);
    if (!url) return { error: 'הקישור צריך להתחיל ב-https ולהיות באתר של העסק (' + new URL(base).hostname + ')' };
    let all;
    try { all = await loadFeed(url, base); } catch (e) { return { error: 'הפיד לא נפתח מהשרת שלנו (' + err(e) + ')' }; }
    if (all.length < 3) return { error: 'הפיד נפתח, אבל אין בו מוצרים במלאי עם תמונה ומחיר' };
    await firestorePatch(env, at, 'shopFeeds/' + bizId, { url, savedAt: new Date(), by });
    const st = feedStats(all), f = { base, feed: true, feedAt: new Date(), products: st.products, onSale: st.onSale, allOnSale: false, updatedAt: new Date(), updatedBy: by };
    if (s.showProducts !== false && s.stage !== 'no') f.showProducts = true;   // השלב לא משתנה: ההזמנות עם הקוד הן חיבור נפרד
    await firestorePatch(env, at, path, f);
    let rebuild = null; try { await bizShopFresh(env, at, bizId, true); } catch (e) { rebuild = err(e); }
    return { ok: true, products: st.products, onSale: st.onSale, live: f.showProducts === true || s.showProducts === true, rebuild };
  }
  if (action === 'feedOff') {
    await firestoreDeleteDoc(env, at, 'shopFeeds/' + bizId).catch(() => {});
    await firestorePatch(env, at, path, { feed: null, feedAt: null, products: null, onSale: null, showProducts: null, updatedAt: new Date(), updatedBy: by });
    return { ok: true };
  }
  if (action === 'scan') {
    const s = await scanSite(biz.website);
    const rec = Object.assign({ platform: s.platform, base: s.base || null, finalUrl: s.finalUrl || null, open: !!s.open, products: s.products ?? null,
      onSale: s.onSale ?? null, allOnSale: !!s.allOnSale, more: !!s.more, saleCats: s.saleCats || [], scanErr: s.scanErr || null }, { scannedAt: new Date() });
    const cd = await firestoreGetDoc(env, at, path);
    if (feedOk(cd && cd.fields)) for (const k of ['base', 'products', 'onSale', 'allOnSale']) delete rec[k];   // §1069 - האתר חוסם סריקה, והפיד ממשיך לעבוד
    await firestorePatch(env, at, path, rec);
    return { ok: true, shop: rec };
  }
  if (action === 'set') {
    const f = {};
    if ('stage' in body) { if (!STAGES.includes(body.stage)) return { error: 'bad_stage' }; f.stage = body.stage; }
    if ('isShop' in body) f.isShop = body.isShop === true ? true : body.isShop === false ? false : null;
    if ('showProducts' in body) f.showProducts = body.showProducts === true;
    if ('note' in body) f.note = String(body.note || '').slice(0, 1000);
    if ('platformManual' in body) f.platformManual = ['', 'woocommerce', 'shopify', 'magento', 'wix', 'konimbo', '2all', 'eshop', 'other'].includes(body.platformManual) ? (body.platformManual || null) : null;   // §796יח - כשהסריקה לא מזהה
    if ('focus' in body) f.focus = body.focus === true;
    // §804 - חיבור במייל + הכתובת האישית (<mailKey>@in.yellowzone.co.il). mailKey ייחודי - נבדק מול שאר החנויות.
    if ('connMode' in body) f.connMode = body.connMode === 'mail' ? 'mail' : null;
    if ('mailKey' in body) {
      const mk = String(body.mailKey || '').toLowerCase().trim();
      if (mk && !/^[a-z0-9][a-z0-9-]{1,30}$/.test(mk)) return { error: 'mailKey: אותיות אנגליות קטנות, ספרות ומקף' };
      if (mk) { const dup = await firestoreRunQuery(env, at, 'onlineShops', 'mailKey', mk, 2); if (dup.some(d => d.id !== bizId)) return { error: 'הכתובת תפוסה לעסק אחר' }; }
      f.mailKey = mk || null;
    }   // §796טו - "📞 לטיפול" בראש הרשימה
    // §796ד - מה מוצג בכרטיס: אוטומטי / 5 קטגוריות ידניות / מוצרים ראשונים
    if ('shopMode' in body) f.shopMode = body.shopMode === 'manual' ? 'manual' : 'auto';
    if ('shopCats' in body) f.shopCats = [].concat(body.shopCats || []).slice(0, TABS_MAX).map(cleanCat).filter(c => c.id >= 0);   // §826
    if ('pinned' in body) f.pinned = [].concat(body.pinned || []).slice(0, SHOP_MAX)
      .map(p => ({ id: Math.trunc(+p.id), n: String(p.n || '').slice(0, 120), img: String(p.img || '').slice(0, 400) })).filter(p => p.id > 0);
    if ('hidden' in body) f.hidden = cleanShopFields({ hidden: body.hidden }).hidden;
    if ('tabPins' in body) Object.assign(f, cleanShopFields({ tabPins: body.tabPins }));
    if ('hideCats' in body) f.hideCats = [].concat(body.hideCats || []).map(x => Math.trunc(+x)).filter(x => x > 0).slice(0, 50);   // §814 - מנהל בלבד
    if (!Object.keys(f).length) return { error: 'nothing' };
    if (f.connMode === 'mail' && f.mailKey && !('showProducts' in f)) { const cd = await firestoreGetDoc(env, at, path); if (cd) autoLive(cd.fields, f); }   // §818 - חיבור במייל = חיבור
    f.updatedAt = new Date(); f.updatedBy = by;
    await firestorePatch(env, at, path, f);
    if ('shopMode' in f || 'shopCats' in f || 'pinned' in f || 'hidden' in f || 'tabPins' in f || 'hideCats' in f) {
      try { await bizShopFresh(env, at, bizId, true); } catch (e) { return { ok: true, rebuild: err(e) }; }
    }
    return { ok: true };
  }
  // §802 - רמי: "בכרטיס של העסק במרכז הניהול - לראות את הלינק, האם הוא מחובר באינטגרציה ולאיזו מערכת"
  if (action === 'bizInfo') {
    const sd = await firestoreGetDoc(env, at, path);
    if (!sd) return { ok: true, scanned: false, website: !!String(biz.website || '').trim() };
    const f = sd.fields, ok = linkOk(f);
    return { ok: true, scanned: true, isShop: f.isShop !== false && (ok || !!platOf(f)), platform: platOf(f) || '', open: !!f.open,
      mailMode: mailOk(f), mailAddr: mailOk(f) ? f.mailKey + '@' + MAIL_DOMAIN : '',
      connected: keyState(env, f).connected, live: !!f.showProducts, ownerSetAt: f.ownerSetAt || null,
      url: ok ? await setupUrl(env, bizId, f.linkVer || 1) : '' };
  }
  if (action === 'ownerLink') {
    const sd = await firestoreGetDoc(env, at, path);
    if (!sd || !linkOk(sd.fields)) return { error: 'רק לחנות WooCommerce / Shopify שנסרקה, או חנות שמחוברת במייל' };
    let ver = sd.fields.linkVer || 1;
    if (body.renew) { ver += 1; await firestorePatch(env, at, path, { linkVer: ver }); }
    else if (!sd.fields.linkVer) await firestorePatch(env, at, path, { linkVer: 1 });
    return { ok: true, url: await setupUrl(env, bizId, ver) };
  }
  if (action === 'cats' || action === 'searchProducts') {
    const sd = await firestoreGetDoc(env, at, path);
    const base = sd && sd.fields.base;
    if (!base || !shopOk(sd.fields)) return { error: 'רק לחנות WooCommerce / Shopify שנסרקה' };
    try {
      if (feedOk(sd.fields)) { const all = await feedOf(env, at, bizId, sd.fields); return action === 'cats' ? { ok: true, cats: withTop(feedCats(all), 'feed', all.length) } : { ok: true, products: feedSearch(all, body.q) }; }   // §1069
      if (platOf(sd.fields) === 'shopify') return action === 'cats' ? { ok: true, cats: withTop(await shopifyCats(base), 'shopify', sd.fields.products) } : { ok: true, products: await shopifySearch(base, body.q) };   // §797ג
      if (action === 'cats') {
        const cs = await sapi(base, 'products/categories?per_page=100');
        return { ok: true, cats: withTop((cs || []).filter(c => c.count > 0 && !JUNK_CAT.test(dec(c.name).trim())).map(c => ({ id: c.id, n: dec(c.name), c: c.count, parent: c.parent || 0 })).sort((a, b) => b.c - a.c), 'woocommerce', sd.fields.products) };   // §826
      }
      const q = String(body.q || '').trim().slice(0, 60);
      if (q.length < 2) return { ok: true, products: [] };
      const a = await sapi(base, 'products?per_page=12&search=' + encodeURIComponent(q));
      return { ok: true, products: (a || []).filter(usable).map(prodOut) };
    } catch (e) { return { error: 'האתר לא ענה (' + err(e) + ')' }; }
  }
  if (action === 'saveKey') {
    const cur = await firestoreGetDoc(env, at, path);
    const platform = String(body.platform || (cur && cur.fields.platform) || '');
    if (!['woocommerce', 'magento', 'shopify', 'wixstore', 'wix', 'konimbo', '2all', 'other'].includes(platform)) return { error: 'bad_platform' };
    const p = parseCreds(platform, body.creds || {});
    if (p.error) return { error: p.error };
    const base = (cur && cur.fields.base) || (siteUrl(biz.website) && new URL(siteUrl(biz.website)).origin);
    if (!base && platform !== 'shopify') return { error: 'קודם לסרוק את האתר' };
    const k = { platform, base, creds: p.creds, savedAt: new Date(), savedBy: by };
    const test = p.partial ? { ok: null, note: 'נשמרה רק כתובת החנות - ממתין ל-Client ID ו-Client secret', at: new Date().toISOString() } : await testKey(k, biz.discountCode || '', env);
    await firestorePatch(env, at, 'shopKeys/' + bizId, k);
    const key = { platform, hint: p.hint, savedAt: new Date(), partial: !!p.partial };
    const f = { key, test, updatedAt: new Date(), updatedBy: by };
    if (!cur || !cur.fields.stage || cur.fields.stage === 'todo' || cur.fields.stage === 'sent') f.stage = 'got';
    if (test.ok === true && cur) autoLive(cur.fields, f);   // §818
    await firestorePatch(env, at, path, f);
    return { ok: true, key, test, stage: f.stage, live: f.showProducts === true };
  }
  if (action === 'test') {
    const kd = await firestoreGetDoc(env, at, 'shopKeys/' + bizId);
    if (!kd) return { error: 'no_key' };
    const test = await testKey(kd.fields, biz.discountCode || '', env);
    await firestorePatch(env, at, path, { test });
    return { ok: true, test };
  }
  if (action === 'delKey') {
    await firestoreDeleteDoc(env, at, 'shopKeys/' + bizId);
    await firestorePatch(env, at, path, { key: null, test: null, updatedAt: new Date(), updatedBy: by });
    return { ok: true };
  }
  return { error: 'bad_action' };
}
