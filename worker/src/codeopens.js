// §1055 - אונליין: מי פתח את הקוד, והצלבה עם קנייה. רמי (28.12): "יש חנויות שלא מעבירות לנו טלפון, יש כאלה רק שם...
// במידה ובסוף יש קנייה להצליב את זה עם הפתיחת קוד". הצעה בלבד - בלי טלפון המנהל מאשר, ואין מטבעות לבד.
// שני מקורות באוסף events: כרטיס העסק (benefitRedeem, עם bizId) וההטבה הבלעדית בקרוסלה (carousel / blockId 'ben').
// בקרוסלה אין bizId: העסק נקבע לפי התקופה ב-carouselHistory (רק תקופה עם קוד קופון).
import { fsValue, fieldsToObject } from './firestore.js';
const DAY = 86400e3;
export const BEFORE = 3 * DAY, AFTER = 15 * 60e3;   // עד 3 ימים לפני ההזמנה, ועד 15 דק' אחריה (שעון / התראה מאוחרת)
const CARD = { open: 'open', cardOpen: 'open', couponReveal: 'open', couponCopy: 'copy', siteClick: 'site' };   // לא dealCode (קוד לקופה) ולא וואטסאפ / חיוג
const CAR = { coupon: 'open', copy: 'copy', site: 'site' };

async function eventsWhere(env, t, eq, limit = 5000) {   // כמה שוויונות יחד - בלי אינדקס מורכב
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents:runQuery`, {
    method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'events' }], limit, where: { compositeFilter: { op: 'AND', filters: Object.entries(eq).map(([k, v]) => ({ fieldFilter: { field: { fieldPath: k }, op: 'EQUAL', value: fsValue(v) } })) } } } }),
  });
  if (!r.ok) throw new Error('events ' + r.status);
  return (await r.json()).filter((x) => x.document).map((x) => fieldsToObject(x.document.fields));
}
// שעון ישראל (דצמבר-מרץ UTC+2; בקיץ שעה הפרש בקצות התקופה, זניח)
const inPeriod = (h, t) => t >= Date.parse(h.start + 'T00:00:00+02:00') && (!h.end || t < Date.parse(h.end + 'T00:00:00+02:00') + DAY);

// { bizId: [{ m, t, k: open|copy|site, car }] } לעסקים שביקשו. מקור שנכשל נרשם ב-failed ולא מוצג כ"אף אחד לא פתח".
export async function loadOpens(env, t, bizIds, hist, d = { events: eventsWhere }) {
  const out = Object.fromEntries(bizIds.map((id) => [id, []])), failed = new Set();
  const add = (id, e, k, car) => { const at = Date.parse(String(e.createdAt || '')); if (e.memberId && k && Number.isFinite(at)) out[id].push({ m: e.memberId, t: at, k, car }); };
  const ben = hist.filter((h) => h.kind === 'ben' && h.code && h.start && out[h.bizId]);
  await Promise.all([
    ...bizIds.map(async (id) => { try { for (const e of await d.events(env, t, { type: 'benefitRedeem', bizId: id })) add(id, e, CARD[e.channel], 0); } catch (x) { failed.add(id); } }),
    ...(ben.length ? Object.keys(CAR) : []).map(async (ch) => {
      try { for (const e of await d.events(env, t, { type: 'carousel', blockId: 'ben', channel: ch })) { const at = Date.parse(String(e.createdAt || '')); for (const h of ben) if (inPeriod(h, at)) add(h.bizId, e, CAR[ch], 1); } }
      catch (x) { ben.forEach((h) => failed.add(h.bizId)); }
    }),
  ]);
  return { opens: out, failed };
}

// מי פתח לפני ההזמנה: שורה לאוהד. mins = כמה דקות לפני (שלילי = אחרי). same = גם אותו שם כמו בהזמנה.
// הסדר: אותו שם, העתיק את הקוד, נכנס לאתר, הקרוב ביותר להזמנה.
export function whoOpened(opens, orderAt, sameName = []) {
  const ot = Date.parse(orderAt); if (!Number.isFinite(ot)) return [];
  const by = new Map();
  for (const e of opens) {
    if (e.t < ot - BEFORE || e.t > ot + AFTER) continue;
    const x = by.get(e.m) || { id: e.m, mins: null, copied: false, site: false, car: false, same: sameName.includes(e.m) }, mins = Math.round((ot - e.t) / 60e3);
    if (x.mins == null || Math.abs(mins) < Math.abs(x.mins)) x.mins = mins;
    if (e.k === 'copy') x.copied = true; if (e.k === 'site') x.site = true; if (e.car) x.car = true;
    by.set(e.m, x);
  }
  return [...by.values()].sort((a, b) => b.same - a.same || b.copied - a.copied || b.site - a.site || Math.abs(a.mins) - Math.abs(b.mins));
}

// לרשימת "פתיחות באונליין": שורה לאוהד ליום. order = ההזמנה שלו (ששויכה) בתוך 3 ימים מהפתיחה.
export function openList(opens, orders, { since, skip = [] }) {
  const by = new Map(), day = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
  for (const e of opens.slice().sort((a, b) => a.t - b.t)) {
    if (e.t < since || skip.includes(e.m)) continue;
    const k = e.m + day(e.t), x = by.get(k) || { m: e.m, at: e.t, copied: false, site: false, car: false, order: '' };
    if (e.k === 'copy') x.copied = true; if (e.k === 'site') x.site = true; if (e.car) x.car = true;
    by.set(k, x);
  }
  const rows = [...by.values()];
  for (const o of orders) {   // הזמנה נקשרת לפתיחה אחת בלבד: האחרונה לפניה
    const ot = Date.parse(o.at), hit = rows.filter((x) => x.m === o.m && x.at >= ot - BEFORE - DAY && x.at <= ot + AFTER).sort((a, b) => b.at - a.at)[0];
    if (hit) hit.order = o.key;
  }
  return rows.sort((a, b) => b.at - a.at).slice(0, 500);
}
