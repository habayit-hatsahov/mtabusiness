// ══ §867 — עסקאות: קוד לקנייה בקופה (חנות) + פנייה לקבלת ההטבה (מעמד המכירה) — §616, החלטות רמי 15.12 ══════════
// מסמך אחד לכל עסקה: deals/{id}. רק הוורקר כותב וקורא (אין חוקים ב-firestore.rules = סגור לכל לקוח).
//
// חנות (kind 'store'):  code → (העובד מזין) eligible → closed (סכום) / later (בוצעה, סכום אחר כך) / no (לא בוצעה)
//   • קוד 4 ספרות, 15 דק', לקנייה אחת: dealCodes/{bizId}_{code} → dealId.
//   • "זכאי" אינו עסקה. אחרי זכאי חייבים לבחור - אי אפשר להזין קוד חדש באותו קישור עד שבוחרים.
// מעמד המכירה (kind 'sale'): lead (פנייה מהאפליקציה בוואטסאפ/חיוג) → closed / later / no
//   • האוהד יכול לעדכן מצדו (fanSaid) - זה דוחף את בעל העסק; מטבעות רק באישור העסק; אי הסכמה = dispute.
//   • כמה פניות של אותו אוהד לאותו עסק בתוך 7 ימים = פנייה אחת.
//   • בעל העסק מקבל הודעה מיד (באפליקציה + פוש, ומייל כשאין פוש) עם קישור לדף העסקה (deal.html?d=&k=).
// מטבעות: coins=true כשהעסקה בוצעה לפי העסק (closed/later). הספירה עצמה - בשלב 5.
// §1040 (רמי 23-25.12):
//   • האוהד צד בכל עסקה: "קניתי / לא קניתי / רק בדקתי", סכום, קבלה או תמונה (פרטי, dealfiles/), וביקורת. ביקורת עם כוכבים + מלל = 2 מטבעות.
//   • "קניתי" בלי שהקוד הוזן (או בלי קוד בכלל - אין קליטה, noCode) = fanSaid: מחכה לאישור העסק, לא עסקה עד אז.
//   • הנעילה בקופה לפי מכשיר (dev). בלי שמות עובדים (רמי, 27.12): מה שחשוב הוא הסכום.
//   • §1045 (רמי, 26.12): "קניתי" בלי שהקוד הוזן, ו"סגרנו" עם בעל מקצוע - חובה הוכחה: קבלה / צילום שיחה, או סכום + מתי בדיוק. העסק רואה אותה ומשווה.
//   • §1046 (רמי, 27.12): בעל מקצוע - מטבעות כשסוגרים את ההזמנה, גם אם העבודה בעוד חצי שנה. בוטלה (cancel) = המטבעות יורדים, והאוהד יכול לערער.
//   • עוד לא סגרו? "עוד לא" עם תאריך (planAt): שואלים שוב רק אחריו, וגם הימים נספרים ממנו.
//   • בלי עדכון limStore / limSale ימים (5) = חריג אצל רמי. "במהלך" הוא עדכון, והספירה מתחילה ממנו מחדש.
//   • תזכורות אוטומטיות (runDealsCron): כבויות עד שרמי מדליק. ימים, שעה ונוסחים בהגדרות.
// מתג: settings/deals { mode: 'off' | 'test' | 'on', testers: [uid] }. בלי המסמך - כבוי. ב-test רק הבודקים רואים.
import { getGoogleAccessToken, uidFromIdToken, verifyAdminIdToken } from './jwt.js';
import { firestoreGetDoc, firestorePatch, firestoreCreateDoc, firestoreCreateDocWithId, firestoreRunQuery, firestoreListDocs, firestoreSetIn, bizIdFromToken } from './firestore.js';
import { sendFcmToMember } from './fcm.js';
import { memberBadge } from './badge.js';
import { sendBroadcastEmail } from './brevo.js';
import { uploadToFirebaseStorage } from './storage.js';
import { giftsFan, giftAtTill, coinsAdmin, coinsOf, bizHasGift, expireGifts } from './gifts.js';   // §1045

export const CODE_TTL_MS = 15 * 60 * 1000;
export const LEAD_MERGE_MS = 7 * 24 * 3600 * 1000;
const DAY = 24 * 3600 * 1000;
export { COIN } from './gifts.js';
export const REVIEW_COINS = 2, REVIEW_MIN = 10;   // מטבעות לעסקה / לביקורת כתובה, ואורך המלל שנחשב ביקורת
const MAX_FILES = 5, MAX_FILE = 3 * 1024 * 1024;
const SITE = 'https://yellowzone.co.il';
const ms = (v) => (v ? new Date(v).getTime() : 0);
const rnd = (n) => { const a = crypto.getRandomValues(new Uint8Array(n)); return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' }[c])); };
export const D = {   // ניתן להחלפה בבדיקות
  getToken: getGoogleAccessToken, uid: uidFromIdToken, admin: verifyAdminIdToken,
  get: firestoreGetDoc, patch: firestorePatch, create: firestoreCreateDoc, createWithId: firestoreCreateDocWithId,
  query: firestoreRunQuery, list: firestoreListDocs, bizTok: bizIdFromToken, push: sendFcmToMember, mail: sendBroadcastEmail,
  upload: uploadToFirebaseStorage, setIn: firestoreSetIn,
  // דרך GCS בלבד: ב-firebasestorage החוקים חלים וה-service account נחשב אנונימי (§1037)
  file: async (env, t, path) => { const r = await fetch(`https://storage.googleapis.com/storage/v1/b/${env.FIREBASE_STORAGE_BUCKET}/o/${encodeURIComponent(path)}?alt=media`, { headers: { Authorization: `Bearer ${t}` } }); return r.ok ? new Uint8Array(await r.arrayBuffer()) : null; },
  now: () => Date.now(), rand: () => 1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000), key: () => rnd(18),
};

const short = (f) => `${(f.firstName || '').trim()} ${(f.lastName || '').trim().slice(0, 1)}${f.lastName ? '.' : ''}`.trim() || 'חבר Yellow Zone';
const modes = (b) => [].concat(b.discountRedeemMode || b.discountTypes || []);
const num = (v) => { const n = Number(String(v ?? '').replace(/[,₪\s]/g, '')); return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) / 100 : null; };
export const DONE = ['closed', 'later'];

async function cfgOf(d, env, t) {
  const c = await d.get(env, t, 'settings/deals').catch(() => null), f = (c && c.fields) || {};
  return { mode: ['test', 'on'].includes(f.mode) ? f.mode : 'off', testers: Array.isArray(f.testers) ? f.testers : [],
    limStore: days1(f.limStore, 5), limSale: days1(f.limSale, 5), limOk: days1(f.limOk, 2), remind: remindOf(f.remind), msgs: msgsOf(f.msgs) };
}
const days1 = (v, def) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 60 ? Number(v) : def);
const dayList = (v, def) => (Array.isArray(v) ? [...new Set(v.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 60))].sort((a, b) => a - b).slice(0, 6) : def);
export const REMIND = { on: false, hour: '18:00', store: [1, 3], sale: [1, 3], biz: 'מה קרה עם {אוהד}? מעדכנים בלחיצה אחת.', fan: 'איך היה ב{עסק}? מעדכנים ומקבלים מטבעות.', no: '{עסק} עדכן שלא הייתה עסקה. זה לא נכון? מעדכנים כאן.' };
function remindOf(r) {
  const f = r && typeof r === 'object' ? r : {}, tx = (k) => String(f[k] || '').trim().slice(0, 160) || REMIND[k];
  return { on: f.on === true, hour: /^([01]\d|2[0-3]):[0-5]\d$/.test(f.hour) ? f.hour : REMIND.hour, store: dayList(f.store, REMIND.store), sale: dayList(f.sale, REMIND.sale), biz: tx('biz'), fan: tx('fan'), no: tx('no') };
}
// §1087 - הנוסחים של פנייה לבעל מקצוע, בשליטת רמי ("הגדרות" בלשונית עסקאות). שדה ריק = הנוסח המקורי. [נוסח, תקרת תווים]
export const MSGS = {
  wa: ['היי, אני {אוהד} מ-Yellow Zone, לגבי ההטבה שלכם: {הטבה}\n\nסגרנו? מעדכנים כאן:\n{קישור}', 300],
  waT: ['{אוהד} פנה אליכם בוואטסאפ מ-Yellow Zone לגבי ההטבה', 80], waB: ['נסגרה עסקה? מעדכנים בלחיצה אחת - ככה האוהד מקבל מטבעות.', 160],
  callT: ['{אוהד} התקשר אליכם מ-Yellow Zone לגבי ההטבה', 80], callB: ['נסגרה עסקה? מעדכנים בלחיצה אחת - ככה האוהד מקבל מטבעות.', 160],
  askT: ['איך זה נגמר?', 60], askS: ['מעדכנים כשסוגרים, גם אם העבודה בעוד כמה חודשים.', 160],
  askB: ['מעדכנים כאן וצוברים מטבעות למתנות שוות מעסקים ולמרצ\'נדייז כחול-צהוב.', 200],
  okT: ['איזה כיף, סגרתם עסקה!', 60], okB: ['נשאר לעדכן את הסכום. רק אחרי זה {אוהד} יכול לכתוב עליכם ביקורת ולפרגן לעסק שלכם.', 200],
  okC: ['תודה שעדכנתם את הסכום. עכשיו {אוהד} יכול לכתוב עליכם ביקורת ולפרגן לעסק שלכם.', 200],
  okW: ['שלחנו לבעל העסק הודעה לאישור. אחרי האישור {אוהד} מקבל מטבעות.', 200],
  homeT: ['סגרת עם {עסק}?', 60], homeB: ['עונים בלחיצה ומקבלים מטבעות למתנות', 80],
};
function msgsOf(m) {
  const f = m && typeof m === 'object' ? m : {};
  return Object.fromEntries(Object.entries(MSGS).map(([k, [def, max]]) => [k, String(f[k] || '').trim().slice(0, max) || def]));
}
// ממתי מחכים לעדכון. "במהלך" (של העסק או של האוהד) הוא עדכון - סופרים ממנו
export function sinceOf(f) {
  const said = f.fanSaid ? ms(f.fanSaid.at) : 0;
  if (f.kind === 'store') return ms(f.eligibleAt) || (f.status === 'fanSaid' && said) || ms(f.createdAt);
  if (f.status === 'fanSaid') return Math.max(said, ms(f.notYetAt));
  if (f.status === 'later') return ms(f.decidedAt) || ms(f.createdAt);
  return Math.max(ms(f.createdAt), ms(f.notYetAt), ms(f.planAt), f.fanSaid && f.fanSaid.outcome === 'notyet' ? said : 0);
}
const onFor = (cfg, uid) => cfg.mode === 'on' || (cfg.mode === 'test' && cfg.testers.includes(uid));

// מה כל צד רואה מעסקה
function fanView(id, f, now) {
  const st = f.status === 'code' && ms(f.exp) < now ? 'expired' : f.status;
  return { id, kind: f.kind, bizId: f.bizId, bizName: f.bizName || '', status: st, via: f.via || '', exp: ms(f.exp), at: ms(f.createdAt),
    amount: f.amount ?? null, coins: !!f.coins && !f.own, decidedBy: f.decidedBy || '', noCode: !!f.noCode, eligibleAt: ms(f.eligibleAt), since: sinceOf(f),
    fanSaid: f.fanSaid ? { outcome: f.fanSaid.outcome, amount: f.fanSaid.amount ?? null, when: ms(f.fanSaid.when), text: f.fanSaid.text || '', at: ms(f.fanSaid.at), via: f.fanSaid.via || '' } : null, files: (f.files || []).length, planAt: ms(f.planAt), cancelledAt: ms(f.cancelledAt), own: !!f.own,
    review: f.review ? { stars: f.review.stars, text: f.review.text || '', coins: f.review.coins || 0 } : null, problem: f.problem ? { reason: f.problem.reason, at: ms(f.problem.at) } : null };
}
function bizView(id, f, now) {
  const st = f.status === 'code' && ms(f.exp) < now ? 'expired' : f.status;
  return { id, kind: f.kind, status: st, fan: f.fanShort || '', phone4: f.phone4 || '', via: f.via || '', at: ms(f.createdAt), eligibleAt: ms(f.eligibleAt),
    amount: f.amount ?? null, branch: f.branch || '', noCode: !!f.noCode, since: sinceOf(f), notYetAt: ms(f.notYetAt),
    fanSaid: f.fanSaid ? { outcome: f.fanSaid.outcome, amount: f.fanSaid.amount ?? null, when: ms(f.fanSaid.when), at: ms(f.fanSaid.at), via: f.fanSaid.via || '' } : null,
    planAt: ms(f.planAt), cancelledAt: ms(f.cancelledAt), byAdmin: f.decidedBy === 'admin', byMgr: f.decidedBy === 'mgr', files: (f.files || []).length };   // הקבלה - גם לעסק, כדי להשוות לקופה (רמי, 26.12). המלל של האוהד - רק אצלנו
}

async function member(d, env, t, idToken) {
  let uid;
  try { uid = await d.uid(env, idToken); } catch (e) { return { error: 'not_signed_in' }; }
  if (!uid || /^demo_/.test(uid)) return { error: 'not_member' };
  const m = await d.get(env, t, `members/${uid}`);
  if (!m || m.fields.status !== 'approved') return { error: 'not_member' };
  return { uid, f: m.fields };
}

// הוכחה לקנייה שהעסק לא ראה: תמונה, או סכום + מתי בדיוק
const whenOf = (v, now) => { const n = Number(v); return n && n <= now + 5 * 60e3 && now - n < 60 * DAY ? n : 0; };
const planOf = (v, now) => { const n = /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? Date.parse(v + 'T12:00:00+02:00') : 0; return n && n > now - DAY && n < now + 366 * DAY ? new Date(n) : null; };
const ilWhen = (v) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(v)).map((x) => [x.type, x.value])); return `${Number(p.day)}.${Number(p.month)} בשעה ${p.hour}:${p.minute}`; };
// קוד 4 ספרות פנוי לעסק. משותף לקנייה ולמתנה, כי מזינים את שניהם באותו שדה בקופה
async function newCode(d, env, t, bizId, now, make) {
  const exp = new Date(now + CODE_TTL_MS);
  for (let i = 0; i < 12; i++) {
    const code = String(d.rand()), cid = `${bizId}_${code}`, ex = await d.get(env, t, `dealCodes/${cid}`);
    if (ex && (ms(ex.fields.exp) > now || (ex.fields.used && ms(ex.fields.exp) > now - 24 * 3600e3))) continue;   // תפוס
    const link = await make(code, exp);
    await d.patch(env, t, `dealCodes/${cid}`, { dealId: '', giftReq: '', ...link, bizId, code, exp, used: false });
    return { ...link, code, exp };
  }
  return null;
}
async function dealFile(d, env, t, x, n) {
  const fl = x && (x.fields.files || [])[Number(n)], b = fl && await d.file(env, t, fl.path); if (!b) return { error: 'not_found' };
  let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return { ok: true, url: `data:${fl.type};base64,${btoa(s)}` };
}

// ── האוהד ───────────────────────────────────────────────────────────────────────────────────
export async function handleDealsFan(body, env, d = D) {
  const { idToken, action } = body || {};
  const t = await d.getToken(env), now = d.now(), cfg = await cfgOf(d, env, t);
  if (action === 'cfg') {
    let uid = ''; try { uid = await d.uid(env, idToken); } catch (e) { /* אורח */ }
    const on = onFor(cfg, uid), { wa, askT, askB, homeT, homeB } = cfg.msgs;
    return { ok: true, on, ...(on ? { msgs: { wa, askT, askB, homeT, homeB } } : {}) };
  }
  const m = await member(d, env, t, idToken); if (m.error) return m;
  if (!onFor(cfg, m.uid)) return { error: 'off' };

  // §1045 - מטבעות ומתנות
  if (/^gift/.test(String(action))) return giftsFan({ d, env, t, now, m: { ...m, short: short(m.f) }, newCode: (bizId, link) => newCode(d, env, t, bizId, now, async () => link) }, body);

  if (action === 'mine') {
    const raw = await d.query(env, t, 'deals', 'memberId', m.uid, 500), rows = raw.map((x) => fanView(x.id, x.fields, now)).sort((a, b) => b.at - a.at);
    const online = (await d.query(env, t, 'couponBuyers', 'memberId', m.uid, 100)).filter((x) => x.fields.bizId).map(({ id, fields: f }) => ({ id: 'on_' + id, kind: 'online', bizId: f.bizId, bizName: f.bizName || '', status: f.cancelledAt ? 'cancelled' : 'assigned', at: ms(f.orderAt) || ms(f.at), amount: f.amount ?? null, coins: !f.cancelledAt && !f.own }));
    const all = rows.concat(online).sort((a, b) => b.at - a.at);
    return { ok: true, rows: all, askS: cfg.msgs.askS, coins: (await coinsOf(d, env, t, m.uid, raw)).bal };
  }

  // "רק רוצה לראות איך זה עובד" - לא נפתח קוד ולא נרשמת עסקה, רק מונה לעסק
  if (action === 'peek') {
    const bizId = String(body.bizId || ''); if (!/^[A-Za-z0-9_-]{6,60}$/.test(bizId)) return { error: 'invalid_request' };
    const b = await d.get(env, t, `businesses/${bizId}`); if (!b || b.fields.status !== 'approved') return { error: 'invalid_request' };
    const p = await d.get(env, t, `dealPeeks/${bizId}`);
    await d.patch(env, t, `dealPeeks/${bizId}`, { n: Number((p && p.fields.n) || 0) + 1, at: new Date(now) });
    return { ok: true };
  }

  // קנייה בלי קוד: לאוהד לא הייתה קליטה בחנות. חובה סכום ומתי (קבלה אפשר להוסיף אחר כך). מחכה לאישור העסק. אחת ביום לעסק.
  if (action === 'bought') {
    const bizId = String(body.bizId || ''); if (!/^[A-Za-z0-9_-]{6,60}$/.test(bizId)) return { error: 'invalid_request' };
    const b = await d.get(env, t, `businesses/${bizId}`);
    if (!b || b.fields.status !== 'approved' || !b.fields.hasDiscount || !modes(b.fields).includes('physical')) return { error: 'no_store' };
    const same = (await d.query(env, t, 'deals', 'memberId', m.uid, 300)).find((x) => x.fields.bizId === bizId && x.fields.noCode && now - ms(x.fields.createdAt) < DAY);
    if (same) return { ok: true, deal: fanView(same.id, same.fields, now), merged: true };
    const at = whenOf(body.at, now), amount = num(body.amount); if (!at || !amount) return { error: 'need_proof' };   // נשמר במכשיר ונשלח כשחזרה הקליטה
    const f = { bizId, bizName: String(b.fields.name || ''), memberId: m.uid, fanName: `${m.f.firstName || ''} ${m.f.lastName || ''}`.trim(), fanShort: short(m.f), kind: 'store', status: 'fanSaid', noCode: true,
      own: b.fields.ownerMemberId === m.uid,
      createdAt: new Date(at), updatedAt: new Date(now), amount: null, coins: false, key: d.key(), fanSaid: { outcome: 'done', amount, when: new Date(at), text: '', at: new Date(now) } };
    const id = await d.create(env, t, 'deals', f);
    await askBiz(d, env, t, b, id, f);
    return { ok: true, deal: fanView(id, f, now) };
  }

  if (action === 'code' || action === 'contact') {
    const bizId = String(body.bizId || '');
    if (!/^[A-Za-z0-9_-]{6,60}$/.test(bizId)) return { error: 'invalid_request' };
    const b = await d.get(env, t, `businesses/${bizId}`);
    if (!b || b.fields.status !== 'approved' || !b.fields.hasDiscount) return { error: 'no_benefit' };
    const base = { bizId, bizName: String(b.fields.name || ''), memberId: m.uid, fanName: `${m.f.firstName || ''} ${m.f.lastName || ''}`.trim(), fanShort: short(m.f), own: b.fields.ownerMemberId === m.uid,
      createdAt: new Date(now), updatedAt: new Date(now), amount: null, coins: false };

    if (action === 'code') {
      if (!modes(b.fields).includes('physical')) return { error: 'no_store' };
      const c = await newCode(d, env, t, bizId, now, async (code, exp) => ({ dealId: await d.create(env, t, 'deals', { ...base, kind: 'store', status: 'code', code, exp, key: d.key() }) }));
      return c ? { ok: true, id: c.dealId, code: c.code, exp: c.exp.getTime() } : { error: 'busy' };
    }

    // פנייה (וואטסאפ / חיוג) - רק בעסק עם מעמד המכירה
    const via = body.via === 'call' ? 'call' : 'wa';
    if (!modes(b.fields).includes('sale')) return { error: 'no_sale' };
    const open = (await d.query(env, t, 'deals', 'memberId', m.uid, 300))
      .find((x) => x.fields.bizId === bizId && x.fields.kind === 'sale' && ['lead', 'fanSaid'].includes(x.fields.status) && now - ms(x.fields.createdAt) < LEAD_MERGE_MS);
    // §1089 - הקישור שבוואטסאפ: האסימון נוצר במכשיר (ההודעה נפתחת לפני התשובה שלנו) ונקשר כאן לעסקה. קיים - לא נדרס
    const tieW = async (dealId) => { const w = wOf(body.w); if (w && !(await d.get(env, t, `dealWa/${w}`))) await d.patch(env, t, `dealWa/${w}`, { dealId, createdAt: new Date(now) }); };
    if (open) { await tieW(open.id); await d.patch(env, t, `deals/${open.id}`, { lastContactAt: new Date(now), lastVia: via }); return { ok: true, id: open.id, merged: true }; }
    const phone4 = String(m.f.phone || '').replace(/\D/g, '').slice(-4);
    const key = d.key();
    const id = await d.create(env, t, 'deals', { ...base, kind: 'sale', status: 'lead', via, phone4, key, lastContactAt: new Date(now) });
    await tieW(id);
    const say = { ...base, benefit: String(b.fields.discountFull || b.fields.discount || '').replace(/<[^>]*>/g, '').trim() };
    await notifyBiz(d, env, t, b, id, key, fill(cfg.msgs[via + 'T'], say), fill(cfg.msgs[via + 'B'], say)).catch((e) => console.error('deal notify', e));
    return { ok: true, id };
  }

  const id = String(body.id || '');
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return { error: 'invalid_request' };
  const x = await d.get(env, t, `deals/${id}`);
  if (!x || x.fields.memberId !== m.uid) return { error: 'not_found' };
  const f = x.fields;

  if (action === 'status') return { ok: true, deal: fanView(id, f, now) };

  // דיווח על בעיה - תמיד גם מלל חופשי. נוחת ב"פניות" (helpRequests) ועל העסקה עצמה
  if (action === 'problem') {
    const reason = String(body.reason || '').slice(0, 80), text = String(body.text || '').trim().slice(0, 1000);
    if (!reason && !text) return { error: 'empty' };
    await d.create(env, t, 'helpRequests', {
      name: (f.fanName || 'אוהד').slice(0, 80), contact: String(m.f.phone || m.f.email || '').slice(0, 120) || 'לא ידוע',
      message: `בעיה בקבלת ההטבה ב${f.bizName}: ${[reason, text].filter(Boolean).join(' - ')}`, source: 'deal', dealId: id, bizId: f.bizId,
      device: 'app', path: '/home.html', memberId: m.uid, status: 'new', createdAt: new Date(now),
    });
    await d.patch(env, t, `deals/${id}`, { problem: { reason, text, at: new Date(now) }, updatedAt: new Date(now) });
    return { ok: true };
  }

  // קבלה או תמונה: נשמרת פרטית. רואים מרכז הניהול והעסק של העסקה הזאת. base64 מהלקוח, אחרי הקטנה במכשיר
  if (action === 'file') {
    const files = f.files || [];
    if (files.length >= MAX_FILES) return { error: 'too_many_files' };
    let b; try { b = Uint8Array.from(atob(String(body.data || '').slice(0, MAX_FILE * 1.4)), (c) => c.charCodeAt(0)); } catch (e) { return { error: 'bad_file' }; }
    const type = b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b[0] === 0x89 && b[1] === 0x50 ? 'image/png' : b[8] === 0x57 && b[9] === 0x45 ? 'image/webp' : '';
    if (!type || b.length > MAX_FILE) return { error: 'bad_file' };
    const path = `dealfiles/${id}/${d.key()}`;
    await d.upload(env, t, path, b, type);
    await d.patch(env, t, `deals/${id}`, { files: files.concat({ path, type, at: new Date(now) }), updatedAt: new Date(now) });
    // אסמכתא שנוספה אחרי הדיווח - העסק יודע שיש מה לראות
    if (['fanSaid', 'dispute'].includes(f.status)) { const biz = await d.get(env, t, `businesses/${f.bizId}`); if (biz) await notifyBiz(d, env, t, biz, id, f.key, `${f.fanShort} צירף קבלה או צילום`, 'רואים אותו בעסקה, ומעדכנים מה קרה.').catch((e) => console.error('deal notify', e)); }
    return { ok: true, files: files.length + 1 };
  }

  // ביקורת: רק אחרי שהעסקה אושרה. כוכבים לבד נשמרים, מטבעות רק כשיש גם מלל (רמי, 25.12)
  if (action === 'review') {
    if (!DONE.includes(f.status)) return { error: 'not_allowed' };
    if (f.status !== 'closed') return { error: 'wait_amount' };   // §1089 (רמי, 2.1): ביקורת רק אחרי שהעסק עדכן סכום
    const stars = Number(body.stars), text = String(body.text || '').trim().slice(0, 1000);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return { error: 'no_stars' };
    const review = { stars, text, at: new Date(now), coins: text.length >= REVIEW_MIN ? REVIEW_COINS : 0 };
    await d.patch(env, t, `deals/${id}`, { review, updatedAt: new Date(now) });
    return { ok: true, deal: fanView(id, { ...f, review }, now) };
  }

  // האוהד מעדכן מה קרה, בכל סוג עסקה. just = "רק בדקתי" (קוד שלא הוזן)
  if (action === 'fanSay') {
    const store = f.kind === 'store', unused = f.status === 'code';
    const out = ['done', 'no', ...(store ? (unused ? ['just'] : []) : ['notyet'])].includes(body.outcome) ? body.outcome : null;
    if (!out) return { error: 'invalid_request' };
    const o = f.fanSaid || {}, amount = out === 'done' ? num(body.amount) || (o.outcome === 'done' ? o.amount : null) || null : null;
    if (out !== 'done' && !['code', 'eligible', 'lead', 'fanSaid'].includes(f.status)) return { error: 'not_allowed' };
    const when = out === 'done' ? whenOf(body.when, now) || (o.outcome === 'done' && ms(o.when)) || 0 : 0;
    // הקוד לא הוזן / בעל מקצוע: בלי הוכחה העסק לא יכול לזהות את העסקה
    // גם כשהקוד הוזן והעסק אמר שלא. ערעור על ביטול: תמונה שצורפה אחרי הביטול, ומי שאין לו מסביר במילים (המלל רק אצלנו)
    const fl = f.files || [], denied = f.status === 'no' && f.decidedBy !== 'fan';
    if (out === 'done' && f.decidedBy !== 'admin' && f.status === 'cancelled' && fl.length < MAX_FILES && String(body.text || '').trim().length < REVIEW_MIN && !fl.some((x) => ms(x.at) >= ms(f.cancelledAt))) return { error: 'need_file' };
    if (out === 'done' && f.decidedBy !== 'admin' && (!f.eligibleAt || denied) && !DONE.includes(f.status) && f.status !== 'cancelled' && !fl.length && !(amount && when)) return { error: 'need_proof' };
    const said = { outcome: out, amount, when: when ? new Date(when) : null, text: String(body.text || '').trim().slice(0, 500) || (out === 'done' && o.text) || '', at: out === 'done' && o.outcome === 'done' ? new Date(o.at) : new Date(now) };   // תוספת סכום / קבלה לא מאפסת את ספירת הימים
    const upd = { fanSaid: said, updatedAt: new Date(now) };
    if (out === 'done' && ['lead', 'code', 'eligible'].includes(f.status)) upd.status = 'fanSaid';
    if (out === 'done' && f.status === 'no' && f.decidedBy === 'fan') Object.assign(upd, { status: 'fanSaid', decidedBy: '', decidedAt: null });   // הוא עצמו אמר שלא, והתחרט
    else if (out === 'done' && ['no', 'cancelled'].includes(f.status) && f.decidedBy !== 'admin') upd.status = 'dispute';   // §1040 - החלטת מנהל סופית
    if (out === 'no' && f.status !== 'code') Object.assign(upd, { status: 'no', decidedBy: 'fan', decidedAt: new Date(now), coins: false });
    if (out === 'notyet') { upd.planAt = planOf(body.plan, now); if (f.status === 'fanSaid') upd.status = 'lead'; }
    await d.patch(env, t, `deals/${id}`, upd);
    if (['fanSaid', 'dispute'].includes(upd.status) && f.status !== upd.status) { const b = await d.get(env, t, `businesses/${f.bizId}`); if (b) await (upd.status === 'dispute' ? tellDispute : askBiz)(d, env, t, b, id, { ...f, ...upd }); }
    return { ok: true, deal: fanView(id, { ...f, ...upd }, now) };
  }
  return { error: 'invalid_request' };
}

const askBiz = (d, env, t, b, id, f) => notifyBiz(d, env, t, b, id, f.key, `${f.fanShort} ${f.kind === 'store' ? 'עדכן שקנה אצלכם' : 'עדכן שסגרתם עסקה'}${f.fanSaid.amount ? ` ב-${f.fanSaid.amount.toLocaleString('he-IL')} ₪` : ''}`, [f.fanSaid.when ? ilWhen(f.fanSaid.when) : '', (f.files || []).length ? 'מצורפת תמונה' : ''].filter(Boolean).join(', ').replace(/(.+)/, '$1. ') + (f.kind === 'store' ? 'משווים לקופה ומאשרים.' : 'מאשרים בלחיצה אחת.')).catch((e) => console.error('deal notify', e));

// §1089 - סומן מהקישור שבוואטסאפ. גם האוהד מחזיק בו, ולכן זה דיווח ולא אישור: בעל העסק מאשר מההודעה שלו, ורק אז מטבעות
const wOf = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(v) ? v : '');
async function decideW(d, env, t, id, f, body, now) {
  const out = body.outcome;
  if (!['closed', 'later', 'no', 'notyet'].includes(out) || !['lead', 'fanSaid'].includes(f.status)) return { error: 'not_allowed' };
  if (out === 'no' || out === 'notyet') return decide(d, env, t, id, f, body, 'wa', now);
  const amount = out === 'closed' ? num(body.amount) : null; if (out === 'closed' && !amount) return { error: 'bad_amount' };
  const o = f.fanSaid && f.fanSaid.outcome === 'done' && f.status === 'fanSaid' ? f.fanSaid : null;
  const fanSaid = o ? { ...o, amount: amount || o.amount || null } : { outcome: 'done', amount, when: null, text: '', via: 'wa', at: new Date(now) };
  const upd = { status: 'fanSaid', fanSaid, updatedAt: new Date(now) };
  await d.patch(env, t, `deals/${id}`, upd);
  const b = o ? null : await d.get(env, t, `businesses/${f.bizId}`);   // כבר מחכה לאישור - בלי הודעה שנייה
  if (b) await notifyBiz(d, env, t, b, id, f.key, `סומן בוואטסאפ שסגרתם עם ${f.fanShort}${amount ? ` ב-${amount.toLocaleString('he-IL')} ₪` : ''}`, 'נכון? מאשרים בלחיצה אחת, ורק אז האוהד מקבל מטבעות.').catch((e) => console.error('deal notify', e));
  return { ok: true, deal: wView(id, { ...f, ...upd }, now) };
}
// מה רואים מהקישור שבוואטסאפ: בלי טלפון, בלי קבלות
const wView = (id, f, now) => ({ ...bizView(id, f, now), phone4: '', files: 0 });
const okTx = (c, f) => Object.fromEntries(['okT', 'okB', 'okC', 'okW'].map((k) => [k, fill(c.msgs[k], f)]));

// האוהד לא מסכים עם מה שהעסק סימן: העסק רואה את האסמכתא, ויכול לאשר לבד בלי לחכות לנו
const tellDispute = (d, env, t, b, id, f) => notifyBiz(d, env, t, b, id, f.key, `${f.fanShort} אומר ש${f.cancelledAt ? 'ההזמנה לא בוטלה' : f.kind === 'store' ? 'כן קנה אצלכם' : 'כן סגרתם עסקה'}`, `${(f.files || []).length ? 'מצורפת תמונה. ' : ''}נכון? מאשרים בלחיצה. לא נכון? אנחנו נבדוק ונחזור אליכם.`).catch((e) => console.error('deal notify', e));

// הודעה לאוהד: באפליקציה + פוש, ופותחת ישר את "העסקאות שלי". בלי מייל ובלי וואטסאפ
async function notifyFan(d, env, t, uid, dealId, title, text) {
  const x = await d.get(env, t, `members/${uid}`); if (!x || x.fields.status !== 'approved') return { app: false, push: false };
  const link = '/profile.html?tab=deals';
  await d.patch(env, t, `members/${uid}/inbox/dealfan_${dealId}`, { kind: 'update', block: 'personal', title: title.slice(0, 80), text, link, pushed: true, sentAt: new Date(d.now()), readAt: null, clickedAt: null, pushOpenedAt: null, deal: dealId });
  const tokens = x.fields.nativePushTokens || {};
  const r = Object.keys(tokens).length ? await d.push(env, t, tokens, { title: title.slice(0, 60), body: text.slice(0, 160), data: { link }, badge: () => memberBadge(env, t, uid) }).catch(() => null) : null;
  return { app: true, push: !!(r && r.sent) };
}
const fill = (s, f) => s.replace(/\{אוהד\}/g, () => f.fanShort || 'האוהד').replace(/\{עסק\}/g, () => f.bizName || 'העסק').replace(/\{הטבה\}/g, () => f.benefit || 'ההטבה');

// הודעה לבעל העסק: באפליקציה (+ פוש), ומייל כשאין פוש. הקישור פותח את העסקה בלי כניסה.
async function notifyBiz(d, env, t, b, dealId, key, title, text, to) {
  const bf = b.fields, link = to || `/deal.html?d=${dealId}&k=${key}`;
  const owner = bf.ownerMemberId ? await d.get(env, t, `members/${bf.ownerMemberId}`) : null;
  let pushed = false, app = false, mail = false;
  if (owner && owner.fields.status === 'approved') {
    await d.patch(env, t, `members/${owner.id}/inbox/deal_${dealId}`, {
      kind: 'update', block: 'myBiz', title: title.slice(0, 80), text, link, bizId: b.id, bizName: String(bf.name || ''),
      pushed: true, sentAt: new Date(d.now()), readAt: null, clickedAt: null, pushOpenedAt: null, deal: dealId,
    });
    app = true;
    const tokens = owner.fields.nativePushTokens || {};
    if (Object.keys(tokens).length) { const r = await d.push(env, t, tokens, { title: title.slice(0, 60), body: text.slice(0, 160), data: { link }, badge: () => memberBadge(env, t, owner.id) }).catch(() => null); pushed = !!(r && r.sent); }
  }
  if (!pushed && bf.ownerEmail) {
    await d.mail(env, { toEmail: bf.ownerEmail, toName: String(bf.ownerFirst || ''), subject: title, body: `${text}\n\n{link}`, vars: { link: SITE + link }, msgTag: 'deal' }).then(() => { mail = true; }, (e) => console.error('deal mail', e));
  }
  return { app, push: pushed, mail };
}

// ── העסק: קישור לעובדים (t) / בעל העסק מחובר (idToken של העסק, uid = bizId) / דף עסקה בלי כניסה (d + k) ────────
async function linkOf(d, env, t, tok) {
  if (!tok || typeof tok !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(tok)) return null;
  const l = await d.get(env, t, `dealLinks/${tok}`);
  return l && l.fields.active !== false && l.fields.bizId ? { ...l.fields, tok } : null;
}
async function bizLink(d, env, t, bizId, bizName, reset) {
  const cur = (await d.query(env, t, 'dealLinks', 'bizId', bizId, 20)).filter((l) => l.fields.active !== false);
  if (cur.length && !reset) return cur[0].id;
  for (const l of cur) await d.patch(env, t, `dealLinks/${l.id}`, { active: false, offAt: new Date(d.now()) });
  const tok = d.key();
  await d.patch(env, t, `dealLinks/${tok}`, { bizId, bizName, active: true, createdAt: new Date(d.now()) });
  return tok;
}
// הקישור למנהל (רמי, 27.12): לבעלים שלא נמצא בעסק. רואה את כל העסקאות ומעדכן, בלי כניסה לחשבון. אוסף נפרד מהקישור לקופה, כי ההרשאה רחבה יותר
async function mgrOf(d, env, t, tok) {
  if (typeof tok !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(tok)) return null;
  const l = await d.get(env, t, `dealMgrs/${tok}`);
  return l && l.fields.active === true && l.fields.bizId ? d.get(env, t, `businesses/${l.fields.bizId}`) : null;
}
const mgrTok = async (d, env, t, bizId) => ((await d.query(env, t, 'dealMgrs', 'bizId', bizId, 50)).find((l) => l.fields.active === true) || {}).id || '';
async function mgrNew(d, env, t, bizId) {   // החלפה: הקודם נכבה מיד
  for (const l of await d.query(env, t, 'dealMgrs', 'bizId', bizId, 50)) if (l.fields.active === true) await d.patch(env, t, `dealMgrs/${l.id}`, { active: false, offAt: new Date(d.now()) });
  const tok = d.key(); await d.patch(env, t, `dealMgrs/${tok}`, { bizId, active: true, createdAt: new Date(d.now()) });
  return tok;
}
const mgrUrl = (tok) => (tok ? `${SITE}/deals-manager.html?m=${tok}` : '');
// מה שנעול עכשיו בקופה: הוזן, והעסק עוד לא סימן - גם אם האוהד כבר עדכן. לפי המכשיר שהזין (בלי מזהה מכשיר - כולם, כמו קודם)
const pending = (rows, dev) => rows.filter((r) => r.kind === 'store' && r.eligibleAt && ['eligible', 'fanSaid'].includes(r.status) && (!r.dev || !dev || r.dev === dev));
const devOf = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(v) ? v : '');

async function bizRows(d, env, t, bizId, now, lim = 400) {
  return (await d.query(env, t, 'deals', 'bizId', bizId, lim)).map((x) => bizView(x.id, x.fields, now)).sort((a, b) => b.at - a.at);
}

// החלטה על עסקה (עובד / בעל עסק / דף עסקה). outcome: closed (עם סכום) / later / no / notyet (רק פנייה) / amount (השלמת סכום ל-later)
async function decide(d, env, t, id, f, body, by, now) {
  const out = body.outcome;
  // החלטת מנהל סופית. חריג: ביטול ראשון של הזמנה - זה קורה אחרי ההחלטה
  if (f.decidedBy === 'admin' && by !== 'admin' && out !== 'amount' && !(out === 'cancel' && !f.cancelledAt)) return { error: 'not_allowed' };
  const upd = { updatedAt: new Date(now), decidedBy: by };
  if (out === 'amount') {
    if (f.status !== 'later') return { error: 'not_allowed' };
    const a = num(body.amount); if (!a) return { error: 'bad_amount' };
    Object.assign(upd, { status: 'closed', amount: a, amountAt: new Date(now) });
  } else if (out === 'closed' || out === 'later' || out === 'no') {
    const okFrom = f.kind === 'store' ? ['eligible', 'fanSaid', 'later', 'closed', 'no', 'dispute'] : ['lead', 'fanSaid', 'later', 'closed', 'no', 'dispute'].concat(by === 'admin' ? 'cancelled' : []);
    if (!okFrom.includes(f.status)) return { error: 'not_allowed' };
    if (out === 'closed') { const a = num(body.amount); if (!a) return { error: 'bad_amount' }; upd.amount = a; upd.amountAt = new Date(now); }
    upd.status = out;
    upd.decidedAt = new Date(now);
    if (out === 'no') upd.amount = null;
    // האוהד אמר שבוצעה והעסק אומר שלא - בירור אצל רמי
    if (out === 'no' && by !== 'admin' && f.fanSaid && f.fanSaid.outcome === 'done' && f.fanSaid.via !== 'wa') upd.status = 'dispute';
  } else if (out === 'cancel') {   // ההזמנה נסגרה ואז בוטלה: המטבעות יורדים. הסכום נשאר, למקרה שזו טעות
    if (f.kind !== 'sale' || !(DONE.includes(f.status) || (by === 'admin' && f.status === 'dispute' && f.cancelledAt))) return { error: 'not_allowed' };
    upd.status = 'cancelled'; upd.cancelledAt = new Date(now);
  } else if (out === 'uncancel') {
    if (f.kind !== 'sale' || !(f.status === 'cancelled' || (f.status === 'dispute' && f.cancelledAt))) return { error: 'not_allowed' };
    upd.status = f.amount ? 'closed' : 'later'; if (by !== 'admin') upd.cancelledAt = null;   // אחרי הכרעה של רמי העסק לא מבטל שוב
  } else if (out === 'notyet') {
    if (f.kind !== 'sale' || !['lead', 'fanSaid'].includes(f.status)) return { error: 'not_allowed' };
    upd.notYetAt = new Date(now); upd.planAt = planOf(body.plan, now); delete upd.decidedBy; if (f.status === 'fanSaid' && f.fanSaid && f.fanSaid.via === 'wa') Object.assign(upd, { status: 'lead', fanSaid: null });
  } else return { error: 'invalid_request' };
  if (body.branch && typeof body.branch === 'string') upd.branch = body.branch.slice(0, 60);
  if (upd.status) upd.coins = DONE.includes(upd.status);
  await d.patch(env, t, `deals/${id}`, upd);
  // ירדו או חזרו מטבעות - האוהד תמיד יודע (לא תזכורת, ולכן לא תלוי במתג התזכורות)
  if (out === 'cancel' || out === 'uncancel') await notifyFan(d, env, t, f.memberId, id, out === 'cancel' ? `ההזמנה עם ${f.bizName || 'העסק'} בוטלה` : `ההזמנה עם ${f.bizName || 'העסק'} חזרה`, out === 'uncancel' ? 'הביטול היה טעות. המטבעות חזרו אליך.' : f.own ? 'סומן שההזמנה בוטלה.' : 'המטבעות עליה ירדו.' + (by === 'admin' ? '' : ' לא ביטלתם? מעדכנים כאן ונבדוק.')).catch((e) => console.error('deal fan', e));
  // העסק אמר שלא הייתה עסקה - האוהד מקבל הודעה ויכול לערער. רק כשרמי הדליק את ההודעות האוטומטיות
  if (upd.status === 'no' && f.status !== 'no' && by !== 'admin') {
    const c = await cfgOf(d, env, t);
    if (c.remind.on) await notifyFan(d, env, t, f.memberId, id, 'העסק עדכן את העסקה', fill(c.remind.no, f)).catch((e) => console.error('deal fan', e));
  }
  return { ok: true, deal: bizView(id, { ...f, ...upd }, now) };
}

export async function handleDealsBiz(body, env, d = D) {
  const { action } = body || {};
  const t = await d.getToken(env), now = d.now();

  // §1089 - אותו דף, מהקישור שבוואטסאפ: מעדכנים, והאישור הסופי אצל בעל העסק
  if (body && body.w) {
    const w = wOf(body.w), l = w && await d.get(env, t, `dealWa/${w}`), x = l && await d.get(env, t, `deals/${l.fields.dealId}`);
    if (!x) return { error: 'not_found' };
    const tx = okTx(await cfgOf(d, env, t), x.fields);
    if (action === 'one') return { ok: true, wa: true, tx, bizName: x.fields.bizName || '', deal: wView(x.id, x.fields, now) };
    if (action === 'decide') { const r = await decideW(d, env, t, x.id, x.fields, body, now); return r.ok ? { ...r, deal: { ...r.deal, phone4: '', files: 0 } } : r; }
    return { error: 'invalid_request' };
  }

  // דף עסקה אחת בלי כניסה (מההודעה / מהמייל)
  if (body && body.d && body.k) {
    const id = String(body.d);
    if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return { error: 'not_found' };
    const x = await d.get(env, t, `deals/${id}`);
    if (!x || !x.fields.key || x.fields.key !== body.k) return { error: 'not_found' };
    if (action === 'file') return dealFile(d, env, t, x, body.n);
    if (action === 'one') {
      // הטלפון המלא רק לבעל המקצוע שהאוהד פנה אליו בעצמו, ורק מהקישור הפרטי שלו
      const m = x.fields.kind === 'sale' ? await d.get(env, t, `members/${x.fields.memberId}`) : null;
      return { ok: true, tx: okTx(await cfgOf(d, env, t), x.fields), phone: String((m && m.fields.phone) || '').replace(/[^\d+]/g, '').slice(0, 16), bizName: x.fields.bizName || '', deal: bizView(id, x.fields, now) };
    }
    if (action === 'decide') return decide(d, env, t, id, x.fields, body, 'link', now);
    return { error: 'invalid_request' };
  }

  // הקישור לעובדים
  if (body && body.t) {
    const link = await linkOf(d, env, t, body.t);
    if (!link) return { error: 'bad_link' };
    const b = await d.get(env, t, `businesses/${link.bizId}`);
    const branches = (b && Array.isArray(b.fields.dealBranches)) ? b.fields.dealBranches : [];
    const dev = devOf(body.dev), load = async () => (await d.query(env, t, 'deals', 'bizId', link.bizId, 300)).map((x) => ({ ...bizView(x.id, x.fields, now), dev: x.fields.dev || '' })).sort((a, z) => z.at - a.at);
    const bare = (l) => l.map(({ dev: _, ...r }) => r);
    let rows = await load();
    const info = () => ({ ok: true, bizName: (b && b.fields.name) || link.bizName || '', branches, pending: bare(pending(rows, dev)),
      later: bare(rows.filter((r) => r.kind === 'store' && r.status === 'later').slice(0, 30)), today: bare(rows.filter((r) => r.kind === 'store' && r.eligibleAt && now - r.eligibleAt < 18 * 3600e3).slice(0, 30)) });
    if (action === 'info') return info();
    if (action === 'verify') {
      const code = String(body.code || '');
      if (!/^\d{4}$/.test(code)) return { error: 'bad_code' };
      const p = bare(pending(rows, dev)); if (p.length) return { error: 'pending', deal: p[0] };   // אסור לעבור לעסקה הבאה בלי לבחור
      const c = await d.get(env, t, `dealCodes/${link.bizId}_${code}`);
      if (!c) return { error: 'bad_code' };
      if (c.fields.used) { const u = await d.get(env, t, `deals/${c.fields.dealId}`); return { error: 'used', at: u ? ms(u.fields.eligibleAt) : 0 }; }
      if (ms(c.fields.exp) < now) return { error: 'expired' };
      if (c.fields.giftReq) return giftAtTill({ d, env, t, now }, c);   // קוד של מתנה: מציג מה לתת
      const x = await d.get(env, t, `deals/${c.fields.dealId}`);
      if (!x || !(x.fields.status === 'code' || (x.fields.status === 'fanSaid' && !x.fields.eligibleAt))) return { error: 'bad_code' };
      await d.patch(env, t, `dealCodes/${link.bizId}_${code}`, { used: true, usedAt: new Date(now) });
      const upd = { ...(x.fields.status === 'code' ? { status: 'eligible' } : {}), dev, eligibleAt: new Date(now), updatedAt: new Date(now), link: link.tok.slice(0, 6) };
      await d.patch(env, t, `deals/${x.id}`, upd);
      return { ok: true, deal: bizView(x.id, { ...x.fields, ...upd }, now), branches };
    }
    if (action === 'giftGive') {
      const code = String(body.code || ''), c = /^\d{4}$/.test(code) ? await d.get(env, t, `dealCodes/${link.bizId}_${code}`) : null;
      if (!c || !c.fields.giftReq) return { error: 'bad_code' };
      if (c.fields.used) return { error: 'used' };
      if (ms(c.fields.exp) < now - 15 * 60e3) return { error: 'expired' };   // נבדק בזמן; הלחיצה "נתתי" יכולה להגיע קצת אחרי
      await d.patch(env, t, `dealCodes/${link.bizId}_${code}`, { used: true, usedAt: new Date(now) });
      return giftAtTill({ d, env, t, now }, c, 'קופה');
    }
    if (action === 'decide') {
      const id = String(body.id || ''), x = /^[A-Za-z0-9]{10,40}$/.test(id) ? await d.get(env, t, `deals/${id}`) : null;
      if (!x || x.fields.bizId !== link.bizId) return { error: 'not_found' };
      const r = await decide(d, env, t, id, x.fields, body, 'staff', now);
      if (r.error) return r;
      rows = await load();
      return { ...info(), deal: r.deal };
    }
    return { error: 'invalid_request' };
  }

  // בעל העסק בדשבורד העסק - אותו אימות כמו /biz-weekly-stats: טוקן העסק (accessToken), או כניסה כחבר (idToken) + bizId שהוא הבעלים שלו
  let b = null; const mgr = !!(body && body.m);
  if (mgr) { b = await mgrOf(d, env, t, body.m); if (!b) return { error: 'bad_link' }; }
  else if (body && body.accessToken) { const id = await d.bizTok(env, t, body.accessToken).catch(() => null); b = id ? await d.get(env, t, `businesses/${id}`) : null; }
  else if (body && body.idToken && /^[A-Za-z0-9_-]{6,60}$/.test(String(body.bizId || ''))) {
    let uid = null; try { uid = await d.uid(env, body.idToken); } catch (e) { return { error: 'not_signed_in' }; }
    const x = await d.get(env, t, `businesses/${body.bizId}`);
    b = x && uid && x.fields.ownerMemberId === uid ? x : null;
  }
  if (!b) return { error: 'not_business' };
  const bizId = b.id;
  const cfg = await cfgOf(d, env, t);
  if (cfg.mode === 'off') return { ok: true, off: true };
  if (mgr && !['list', 'decide', 'file'].includes(action)) return { error: 'not_allowed' };   // קישורים מחליף רק הבעלים
  if (action === 'mgrLink') return { ok: true, mgr: mgrUrl(await mgrNew(d, env, t, bizId)) };
  if (action === 'list' || action === 'resetLink') {
    const rows = await bizRows(d, env, t, bizId, now);
    const gift = await bizHasGift(d, env, t, bizId);
    if (cfg.mode === 'test' && !cfg.testers.includes(b.fields.ownerMemberId) && !rows.length) return { ok: true, off: true };   // בבדיקה - רק עסק של בודק או עסק שכבר יש לו עסקאות
    const store = modes(b.fields).includes('physical'), till = store || gift;   // עסק שנותן מתנה צריך קופה להזין בה את הקוד
    const tok = till ? await bizLink(d, env, t, bizId, String(b.fields.name || ''), action === 'resetLink') : '';
    return { ok: true, store, sale: modes(b.fields).includes('sale'), link: tok ? `${SITE}/deals-staff.html?t=${tok}` : '', rows, gift, bizName: String(b.fields.name || ''), mgr: mgr ? '' : mgrUrl((await mgrTok(d, env, t, bizId)) || await mgrNew(d, env, t, bizId)) };
  }
  if (action === 'decide') {
    const id = String(body.id || ''), x = /^[A-Za-z0-9]{10,40}$/.test(id) ? await d.get(env, t, `deals/${id}`) : null;
    if (!x || x.fields.bizId !== bizId) return { error: 'not_found' };
    return decide(d, env, t, id, x.fields, body, mgr ? 'mgr' : 'owner', now);
  }
  if (action === 'file') {
    const x = /^[A-Za-z0-9]{10,40}$/.test(String(body.id || '')) ? await d.get(env, t, `deals/${body.id}`) : null;
    return x && x.fields.bizId === bizId ? dealFile(d, env, t, x, body.n) : { error: 'not_found' };
  }
  return { error: 'invalid_request' };
}

// הודעות על מתנות. כשל בהודעה לא מבטל את הפעולה עצמה
const giftTell = (d, env, t) => ({
  tellFan: (uid, id, title, text) => notifyFan(d, env, t, uid, id === 'coins' ? 'coins_' + d.now() : 'gift_' + id, title, text).catch((e) => console.error('gift fan', e)),
  tellBiz: async (bizId, id, title, text) => {
    try { const b = await d.get(env, t, `businesses/${bizId}`); if (b) await notifyBiz(d, env, t, b, 'gift_' + id, '', title, text, `/deals-staff.html?t=${await bizLink(d, env, t, bizId, String(b.fields.name || ''))}`); } catch (e) { console.error('gift biz', e); }
  },
});

// ── מרכז הניהול ────────────────────────────────────────────────────────────────────────────
export async function handleDealsAdmin(body, env, d = D) {
  try { await d.admin(env, body && body.idToken); } catch (e) { return { error: 'not_admin' }; }
  const t = await d.getToken(env), now = d.now();
  if (body.action === 'setCfg') {
    const mode = ['off', 'test', 'on'].includes(body.mode) ? body.mode : null;
    if (!mode) return { error: 'invalid_request' };
    const testers = Array.isArray(body.testers) ? body.testers.filter((x) => typeof x === 'string' && /^[A-Za-z0-9]{10,40}$/.test(x)).slice(0, 50) : undefined;
    await d.patch(env, t, 'settings/deals', { mode, ...(testers ? { testers } : {}), updatedAt: new Date(now) });
    return { ok: true };
  }
  // §1045 - מטבעות ומתנות
  if (['coins', 'coinMove', 'coinFreeze', 'giftSet'].includes(body.action)) {
    return coinsAdmin({ d, env, t, now, ...giftTell(d, env, t) }, body);
  }
  if (body.action === 'setMsgs') {
    if (!body.msgs || typeof body.msgs !== 'object') return { error: 'invalid_request' };
    await d.patch(env, t, 'settings/deals', { msgs: msgsOf(body.msgs), updatedAt: new Date(now) });
    return { ok: true, cfg: await cfgOf(d, env, t) };
  }
  // כללים ותזכורות - הכול בשליטת רמי, מרכז הניהול בלבד
  if (body.action === 'setRules') {
    const remind = remindOf(body.remind), limStore = days1(body.limStore, 0), limSale = days1(body.limSale, 0), limOk = days1(body.limOk ?? 2, 0);
    if (!limStore || !limSale || !limOk) return { error: 'bad_days' };
    const was = await cfgOf(d, env, t);
    // הדלקה אחרי השעה של היום מתחילה ממחר, כדי שלא ייצא גל הודעות ברגע הלחיצה
    if (remind.on && (!was.remind.on || was.remind.hour !== remind.hour) && ilHm(now) >= remind.hour) await d.patch(env, t, 'settings/dealsRun', { day: ilDay(now), done: true });
    await d.patch(env, t, 'settings/deals', { remind, limStore, limSale, limOk, updatedAt: new Date(now) });
    return { ok: true, cfg: await cfgOf(d, env, t) };
  }
  if (body.action === 'file') {
    return dealFile(d, env, t, /^[A-Za-z0-9]{10,40}$/.test(String(body.id || '')) ? await d.get(env, t, `deals/${body.id}`) : null, body.n);
  }
  if (body.action === 'list') {
    const cfg = await cfgOf(d, env, t);
    const deals = (await d.list(env, t, 'deals', 5000)).map((x) => {
      const f = x.fields, v = bizView(x.id, f, now);
      return { ...v, bizId: f.bizId, bizName: f.bizName || '', memberId: f.memberId || '', fanName: f.fanName || '', coins: !!f.coins,
        fanSaid: f.fanSaid ? { ...v.fanSaid, text: f.fanSaid.text || '' } : null, files: (f.files || []).length, review: f.review ? { stars: f.review.stars, text: f.review.text || '', coins: f.review.coins || 0, at: ms(f.review.at) } : null,
        problem: f.problem ? { reason: f.problem.reason || '', text: f.problem.text || '', at: ms(f.problem.at), doneAt: ms(f.problem.doneAt) } : null, decidedBy: f.decidedBy || '',
        exp: ms(f.exp), decidedAt: ms(f.decidedAt), amountAt: ms(f.amountAt), followAt: ms(f.followAt), link: f.key ? `${SITE}/deal.html?d=${x.id}&k=${f.key}` : '',
        log: (Array.isArray(f.log) ? f.log : []).map((l) => ({ type: l.type, text: l.text || '', at: ms(l.at) })) };
    });
    // מה שהיה עד עכשיו: מימושים בקוד בחנות של ההטבה הבלעדית (§816) - "בוצעה" (העסק אישר זכאות; אז עוד לא שאלנו)
    const old = (await d.list(env, t, 'storeRedemptions', 5000)).map((x) => ({ id: 'sr_' + x.id, kind: 'store', status: 'legacy', legacy: true, at: ms(x.fields.at),
      bizId: x.fields.bizId || '', bizName: '', memberId: x.fields.memberId || '', fanName: x.fields.name || '', fan: x.fields.name || '', amount: null, branch: x.fields.branch || '' }));
    const peeks = Object.fromEntries((await d.list(env, t, 'dealPeeks', 2000)).map((x) => [x.id, Number(x.fields.n) || 0]));
    return { ok: true, cfg, msgsDef: Object.fromEntries(Object.entries(MSGS).map(([k, [text, max]]) => [k, { text, max }])), peeks, rows: deals.concat(old).sort((a, b) => b.at - a.at) };
  }
  // §1040 - טיפול בעסקה ממרכז הניהול. כל פעולה נרשמת ביומן של העסקה (log), שמוצג רק במרכז הניהול.
  if (['decide', 'log', 'remind', 'follow', 'problemDone'].includes(body.action)) {
    const id = String(body.id || ''), x = /^[A-Za-z0-9]{10,40}$/.test(id) ? await d.get(env, t, `deals/${id}`) : null;
    if (!x) return { error: 'not_found' };
    const f = x.fields, text = String(body.text || '').trim().slice(0, 500);
    const entry = (type, tx) => ({ log: (Array.isArray(f.log) ? f.log : []).concat({ type, text: tx || '', at: new Date(now) }).slice(-60), updatedAt: new Date(now) });
    let upd;
    if (body.action === 'decide') {
      if (!['closed', 'later', 'no', 'amount', 'cancel', 'uncancel'].includes(body.outcome)) return { error: 'invalid_request' };
      const r = await decide(d, env, t, id, f, body, 'admin', now);
      if (r.error) return r;
      const L = { closed: 'בוצעה, ' + r.deal.amount + ' ₪', later: 'בוצעה, סכום אחר כך', no: 'לא בוצעה', amount: 'הסכום: ' + r.deal.amount + ' ₪', cancel: 'ההזמנה בוטלה', uncancel: 'הביטול היה טעות' }[body.outcome];
      upd = { ...entry('decide', [L, text].filter(Boolean).join(' - ')), followAt: null };
    } else if (body.action === 'log') {
      if (!['wa', 'call', 'note'].includes(body.type) || (body.type === 'note' && !text)) return { error: 'invalid_request' };
      upd = entry(body.type, text);
    } else if (body.action === 'follow') {
      const days = Number(body.days);
      if (!Number.isInteger(days) || days < 0 || days > 60) return { error: 'invalid_request' };
      upd = { ...entry('follow', days ? `לחזור לזה בעוד ${days} ימים` : 'המעקב בוטל'), followAt: days ? new Date(now + days * 24 * 3600e3) : null };
    } else if (body.action === 'problemDone') {
      if (!f.problem) return { error: 'not_allowed' };
      upd = { ...entry('problemDone', text), problem: { ...f.problem, doneAt: new Date(now) } };
    } else {
      // תזכורת יזומה לבעל העסק. רק על עסקה שמחכה לו, ולכל היותר אחת בשעה לעסקה
      if (!['eligible', 'later', 'lead', 'fanSaid', 'dispute'].includes(f.status) || !f.key) return { error: 'not_allowed' };
      const last = (Array.isArray(f.log) ? f.log : []).filter((l) => l.type === 'remind').pop();
      if (last && now - ms(last.at) < 3600e3) return { error: 'too_soon' };
      const b = await d.get(env, t, `businesses/${f.bizId}`);
      if (!b) return { error: 'not_found' };
      const title = f.status === 'later' ? `חסר סכום לעסקה עם ${f.fanShort}` : `מה קרה בסוף עם ${f.fanShort}?`;
      const sent = await notifyBiz(d, env, t, b, id, f.key, title, 'מעדכנים בלחיצה אחת, וככה האוהד מקבל מטבעות.');
      if (!sent.app && !sent.mail) return { error: 'no_channel' };
      upd = entry('remind', [sent.push ? 'פוש' : '', sent.app ? 'הודעה באפליקציה' : '', sent.mail ? 'מייל' : ''].filter(Boolean).join(' + '));
    }
    await d.patch(env, t, `deals/${id}`, upd);
    return { ok: true };
  }
  return { error: 'invalid_request' };
}

// ── תזכורות אוטומטיות ────────────────────────────────────────────────────────────────────────
// פעם ביום בשעה שרמי קבע, לא בשבת. לעסק: כל מה שמחכה לו. לאוהד: רק אם עוד לא ענה. הודעה אחת ביום לכל אחד.
// נעצרות לבד: מי שעודכן כבר לא ברשימה. נקרא מה-cron כל 5 דקות; כבוי = קריאה אחת ויציאה.
const ilDay = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
const ilHm = (t) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(t));
const dayGap = (a, b) => Math.round((Date.parse(ilDay(b)) - Date.parse(ilDay(a))) / DAY);
const BATCH = 40;   // כל עסקה = כמה קריאות רשת; השאר בסבב הבא, 5 דקות אחר כך
export async function runDealsCron(env, t, d = D) {
  const cfg = await cfgOf(d, env, t), now = d.now(), day = ilDay(now), out = { biz: 0, fan: 0 };
  if (cfg.mode !== 'off') await expireGifts({ d, env, t, now, ...giftTell(d, env, t) }, day, ilHm(now)).catch((e) => console.error('gifts expire', e));
  if (cfg.mode === 'off' || !cfg.remind.on || ilHm(now) < cfg.remind.hour || new Date(day).getUTCDay() === 6) return out;
  const run = ((await d.get(env, t, 'settings/dealsRun')) || { fields: {} }).fields, same = run.day === day;
  if (same && run.done) return out;
  const told = new Set(same && Array.isArray(run.told) ? run.told : []);
  const due = (await d.list(env, t, 'deals', 5000)).filter(({ fields: f }) => ['eligible', 'later', 'lead', 'fanSaid'].includes(f.status) && f.autoDay !== day && cfg.remind[f.kind === 'store' ? 'store' : 'sale'].includes(dayGap(sinceOf(f), now)));
  let n = 0, done = true;
  for (const { id, fields: f } of due) {
    const sent = [], toBiz = !told.has('b:' + f.bizId), said = f.fanSaid && f.fanSaid.outcome;
    const toFan = ['eligible', 'lead'].includes(f.status) && (!said || said === 'notyet') && !told.has('m:' + f.memberId);
    if (!toBiz && !toFan) continue;
    if (n++ >= BATCH) { done = false; break; }
    await d.patch(env, t, `deals/${id}`, { autoDay: day });   // לפני השליחה: כשל באמצע לא שולח פעמיים
    try {
      if (toBiz) { told.add('b:' + f.bizId); const b = await d.get(env, t, `businesses/${f.bizId}`); if (b) { const r = await notifyBiz(d, env, t, b, id, f.key, f.status === 'later' ? `חסר סכום לעסקה עם ${f.fanShort}` : 'עסקה מחכה לעדכון', fill(cfg.remind.biz, f)); if (r.app || r.mail) { out.biz++; sent.push('לעסק'); } } }
      if (toFan) { told.add('m:' + f.memberId); const r = await notifyFan(d, env, t, f.memberId, id, f.kind === 'store' ? `קנית ב${f.bizName}?` : `סגרת עם ${f.bizName}?`, fill(cfg.remind.fan, f)); if (r.app) { out.fan++; sent.push('לאוהד'); } }
    } catch (e) { console.error('deal remind', id, String(e)); }
    if (sent.length) await d.patch(env, t, `deals/${id}`, { log: (Array.isArray(f.log) ? f.log : []).concat({ type: 'auto', text: sent.join(' + '), at: new Date(now) }).slice(-60) });
  }
  await d.patch(env, t, 'settings/dealsRun', { day, done, told: [...told] });
  return out;
}
