// ══ §1069 — "מה יש באתר" מפיד מוצרים (Google Merchant RSS), לחנות שאין לנו חיבור למערכת שלה (רמי, 31.12: Max Sport, eShop) ══
// אותו פלט כמו buildBizShop / buildShopifyShop / buildWixShop - home.html, הדמו ודף הבחירה לא יודעים מה המקור.
// הקישור לפיד מכיל מפתח וסיסמה של החנות: נשמר רק ב-shopFeeds/{bizId} (אוסף בלי חוקים = סגור ללקוח), ולא חוזר למסך.
// מה אין בפיד: "הכי נמכרים" וכתובות של קטגוריות. לכן יש לשונית "חדשים באתר" (כמו ב-Wix), והקישור בסוף השורה הוא לחנות.
// מזהי קטגוריה: מספר מגובב מהשם (לוח הבחירה ו-tabPins עובדים עם מספרים). מפתח לשונית: 'top' או 'c<hash>'.
const T = 15000, MAX_BYTES = 12e6, MAX_ITEMS = 6000;
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', 'Accept-Language': 'he,en' };
const JUNK = /בדיקה|^(all|הכל|כל המוצרים|כללי)$/i;
const SALE_ID = hid('sale:');
function hid(s) { let h = 0x811c9dc5; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h || 1; }
const un = s => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&');
const clean = s => s.replace(/''/g, '"').replace(/\s+/g, ' ').trim();   // eShop כותבת גרשיים כשני גרש: ס''מ

// ── קבוצות אחרות (רמי, 31.12: "תסתיר קבוצות אחרות כמובן") - קבוצות ישראליות שאינן מכבי תל אביב, לפי שם המוצר או הקטגוריה.
// הרשימה לפי מועדון + עיר, כדי ש"שעון הפועל על סוללה" או "ביתר קלות" לא ייפלו. קבוצות ונבחרות מחו"ל נשארות.
const CITY = 'חיפה|נתניה|פתח תקו?וה|פת|הרצליה|אשדוד|אשקלון|באר שבע|ירושלים|חולון|חדרה|עכו|עפולה|כפר סבא|רמת גן|רמת השרון|גבעתיים|ראשון לציון|ראשלצ|רעננה|רחובות|יבנה|לוד|נצרת|נוף הגליל|אילת|גליל|העמק|קריי?ת|בני ריינה|אום אל פחם|אלוני|מרמורק|דימונה|טבריה|נס ציונה';
const RIVAL = new RegExp('(^| )(?:מכבי (?:' + CITY + ')|הפועל(?: (?:' + CITY + '|תל אביב|תא)|$)|ביתר(?: (?:' + CITY + '|תל אביב)|$)|בני (?:סכנין|יהודה|הרצליה)|(?:עירוני|מועדון ספורט|מס) (?:' + CITY + ')|מס אשדוד|אליצור (?:' + CITY + ')|(?:כדורסל|כדורגל|כדור סל|כדור רגל) (?:ירושלים|חיפה|באר שבע))(?= |$)');
const bare = s => String(s || '').replace(/["'׳״`.]/g, '').replace(/[\-–—,:()|/>]+/g, ' ').replace(/\s+/g, ' ').trim();
export const isRival = (name, cat) => RIVAL.test(bare(name)) || String(cat || '').split('>').some(x => RIVAL.test(bare(x)));

// ── §1071 - מוצרי מכבי תל אביב הם הלשונית הראשונה (רמי, 1.1). לפי שם המוצר או הקטגוריה. פחות מ-3 במלאי = אין לשונית
const MTA = /(^| )(?:מכבי (?:תל אביב|תא)|maccabi (?:tel[ -]?aviv|tlv))(?= |$)/i, MTA_ID = hid('mta:');
export const isMta = (name, cat) => MTA.test(bare(name)) || String(cat || '').split('>').some(x => MTA.test(bare(x)));
const mtaOf = all => { const list = all.filter(p => isMta(p.n, p.cat.join('>'))); return list.length >= 3 ? { id: MTA_ID, t: 'מכבי תל אביב', list } : null; };

function parse(xml, host) {
  const out = [], seen = new Set();
  let i = xml.indexOf('<item>');
  while (i >= 0 && out.length < MAX_ITEMS) {
    const e = xml.indexOf('</item>', i); if (e < 0) break;
    const s = xml.slice(i, e).replace(/<g:shipping>[\s\S]*?<\/g:shipping>/g, '');   // גם במשלוח יש g:price
    i = xml.indexOf('<item>', e);
    const g = k => { const m = s.match(new RegExp('<(?:g:)?' + k + '>\\s*(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([^<]*))')); return m ? (m[1] != null ? m[1] : un(m[2])).trim() : ''; };
    const n = clean(g('title')).slice(0, 120), price = parseFloat(g('price')) || 0, sale = parseFloat(g('sale_price')) || 0;
    const cat = g('product_type').split('>').map(x => clean(x)).filter(Boolean).slice(0, 3);
    if (!n || !price || !/in[ _]stock/i.test(g('availability') || 'in stock')) continue;
    if (JUNK.test(cat[0] || '') || isRival(n, cat.join('>'))) continue;
    let url, img;
    try { url = new URL(g('link')); img = new URL(g('image_link')); } catch (x) { continue; }
    // רק קישורים לאתר של העסק עצמו. הסימון "הגיע מגוגל" יורד, אחרת קניות מאיתנו נרשמות אצלם כגוגל
    if (!/^https?:$/.test(url.protocol) || img.protocol !== 'https:' || bareHost(url.hostname) !== host) continue;
    url.protocol = 'https:'; for (const k of ['aff', 'utm_source', 'utm_medium', 'utm_campaign']) url.searchParams.delete(k);
    const gid = g('id'), id = /^[1-9]\d{0,14}$/.test(gid) ? +gid : hid(gid || url.href);
    if (seen.has(id)) continue; seen.add(id);
    const d = img.pathname.match(/_(\d\d)(\d\d)(20\d\d)\d{4,9}\.\w+$/);   // eShop: תאריך העלאת התמונה בשם הקובץ
    out.push({ id, n, p: sale && sale < price ? sale : price, w: price, img: img.href, url: url.href, cat, day: d ? +(d[3] + d[2] + d[1]) : 0, i: out.length });
  }
  return out.sort((a, b) => b.day - a.day || b.i - a.i);   // החדש קודם
}
export const bareHost = h => String(h || '').toLowerCase().replace(/^www\./, '');

// הקישור חייב להיות באתר של העסק עצמו, ב-https. מחזיר כתובת או null
export function feedUrlOk(raw, base) {
  try { const u = new URL(String(raw || '').trim()), b = new URL(base); return u.protocol === 'https:' && !u.port && !u.username && bareHost(u.hostname) === bareHost(b.hostname) && u.href.length <= 600 ? u.href : null; } catch (e) { return null; }
}
export async function loadFeed(url, base) {
  const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(T) });
  if (!r.ok) throw new Error('http_' + r.status);
  if (+(r.headers.get('content-length') || 0) > MAX_BYTES) throw new Error('הקובץ גדול מדי');
  const x = await r.text();
  if (x.length > MAX_BYTES) throw new Error('הקובץ גדול מדי');
  if (!/<rss[\s>]/i.test(x.slice(0, 2000))) throw new Error('לא התקבל פיד מוצרים. ייתכן שהאתר חוסם את השרת שלנו');
  return parse(x, bareHost(new URL(base).hostname));
}
const onSale = all => all.filter(p => p.w > p.p);
// "במבצע" על כמעט הכול = מחיר מחוק קבוע, לא מבצע (אותו כלל כמו allOnSale בסריקה)
const saleOf = all => { const s = onSale(all); return s.length >= 3 && s.length < all.length * 0.9 ? { id: SALE_ID, t: 'מבצעים', list: s, sale: true } : null; };
// רמה ראשונה ("כדורגל") ורמה שנייה ("כדורגל › כפפות שוער"). שנייה רק לבחירה ידנית
function catsOf(all) {
  const m = new Map();
  for (const p of all) for (let d = 1; d <= Math.min(2, p.cat.length); d++) {
    const path = p.cat.slice(0, d).join(' > '), id = hid('cat:' + path);
    if (!m.has(id)) m.set(id, { id, t: p.cat[d - 1], n: p.cat.slice(0, d).join(' › '), d, list: [] });
    m.get(id).list.push(p);
  }
  return [...m.values()].sort((a, b) => b.list.length - a.list.length);
}
const out = x => ({ id: x.id, n: x.n, p: x.p, w: x.w, img: x.img, url: x.url });

// קטגוריות לבחירה (במרכז הניהול ובדף של בעל העסק): { id, n, c }
export function feedCats(all) {
  const s = saleOf(all), m = mtaOf(all);
  return (m ? [{ id: m.id, n: m.t, c: m.list.length }] : []).concat(s ? [{ id: s.id, n: s.t, c: s.list.length }] : [], catsOf(all).map(c => ({ id: c.id, n: c.n, c: c.list.length })));
}
export function feedSearch(all, q) {
  q = clean(String(q || '')).toLowerCase().slice(0, 60);
  return q.length < 2 ? [] : all.filter(p => p.n.toLowerCase().includes(q)).slice(0, 12).map(out);
}
// opt = { SHOP_MAX, TABS_MAX, tabPinsOf } מ-onlineshops.js - אותם כללים כמו בשאר החנויות
export function buildFeedShop(shop, all, opt) {
  const { SHOP_MAX, TABS_MAX, tabPinsOf } = opt, base = shop.base;
  const auto = !(shop.shopMode === 'manual' && (shop.shopCats || []).length);
  const hideC = new Set((shop.hideCats || []).map(Number)), cats = catsOf(all).filter(c => !hideC.has(c.id)), sale = saleOf(all), m0 = mtaOf(all), mta = m0 && !hideC.has(m0.id) ? m0 : null;
  const top = { k: 'top', t: 'חדשים באתר', list: all }, tab = c => ({ k: 'c' + c.id, t: c.t, list: c.list, sale: !!c.sale });
  const plan = !auto
    ? shop.shopCats.map(x => x.id === 0 ? top : sale && x.id === sale.id ? tab(sale) : mta && x.id === mta.id ? tab(mta) : (c => c && tab(c))(cats.find(c => c.id === x.id))).filter(Boolean).slice(0, TABS_MAX)
    : (mta ? [tab(mta)] : []).concat(top, cats.filter(c => c.d === 1 && c.list.length >= 3 && c.list.length <= all.length * 0.8).slice(0, TABS_MAX - 1 - (sale ? 1 : 0) - (mta ? 1 : 0)).map(tab), sale ? [tab(sale)] : []);
  const tp = tabPinsOf(shop, plan[0] && plan[0].k), byId = new Map(all.map(p => [p.id, p])), hide = new Set((shop.hidden || []).map(x => x.id));
  const tabs = [];
  for (const x of plan) {
    const pins = (tp[x.k] || []).map(p => byId.get(p.id)).filter(Boolean).slice(0, SHOP_MAX), taken = new Set(pins.map(p => p.id));
    const products = pins.concat(x.list.filter(p => !hide.has(p.id) && !taken.has(p.id))).slice(0, SHOP_MAX).map(out);
    // count = כמה שמוצג: אין בפיד כתובת של הקטגוריה, ולכן בכרטיס כתוב "לכל החנות" ולא "לכל המוצרים"
    if (products.length >= 3) tabs.push({ k: x.k, t: x.t, products, pinned: pins.length, url: base, count: products.length, sale: !!x.sale });
  }
  const deal = tabs.find(t => t.sale);
  return { base, total: all.length, mode: auto ? 'auto' : 'manual', tabs, deal: deal ? { t: deal.t, count: sale.list.length } : null, at: new Date().toISOString(), platform: 'feed' };
}
export const feedStats = all => ({ products: all.length, onSale: onSale(all).length });
