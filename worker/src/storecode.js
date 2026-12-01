// ══ §816 — קוד אישי לקנייה בחנות (הטבה בלעדית בקרוסלה, מקור: לרט LS2, 2.12-15.12) ══════════════════
// רמי (29.11): "כל אחד שנמצא בחנות יצטרך להקריא קוד אותו החנות תצטרך להזין בלינק ייעודי… זה יאמת להם
// שאוהד זכאי לקבל את ההטבה. ואחרי זה יצטרכו רק להזין סכום. גם האוהד יקבל אחרי זה להזין סכום על העסקה."
//
// • האוהד (חבר מאושר, idToken) מבקש קוד: 4 ספרות, 15 דקות, לקנייה אחת - storeCodes/{bizId}_{code}.
//   רק כשההטבה בקרוסלה באוויר ושל העסק הזה, ויש לה ben.store.
// • העובד פותח store-redeem.html?t=<טוקן> (storeLinks/{t} - סוד, לא בריפו; קישור אחד לכל הסניפים).
//   מזין קוד → "זכאי" + שם פרטי ומשפחה → נוצרת storeRedemptions/{id} מיד (האימות עצמו הוא הנתון) →
//   סניף (בכל עסקה מחדש - לא נשמר). §816יז (רמי, 30.11): "לא צריך בלינק לעובדים את הסכום, גם לא מהלקוח,
//   אנחנו מושכים את זה באינטגרציה" - אין סכום, אין "כמה יצא?" לאוהד ואין פוש.
// • שלושת האוספים - רק לשרת (ולמנהל לקריאה, firestore.rules). אין טלפון/מייל של האוהד לחנות.
import { getGoogleAccessToken, uidFromIdToken, verifyAdminIdToken } from './jwt.js';
import { firestoreGetDoc, firestorePatch, firestoreCreateDoc, firestoreCreateDocWithId, firestoreRunQuery, firestoreListDocs } from './firestore.js';

export const CODE_TTL_MS = 15 * 60 * 1000;

export function ilDay(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
const ms = (v) => (v ? new Date(v).getTime() : 0);
const D = {   // ניתן להחלפה בבדיקות
  getToken: getGoogleAccessToken, uid: uidFromIdToken, get: firestoreGetDoc, patch: firestorePatch,
  create: firestoreCreateDoc, createWithId: firestoreCreateDocWithId, query: firestoreRunQuery,
  now: () => Date.now(), rand: () => 1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000),
};

// ההטבה בקרוסלה באוויר, של העסק הזה ועם קנייה בחנות
export function liveBen(carousel, bizId, now) {
  const b = carousel && carousel.fields && carousel.fields.ben;
  if (!b || !b.store || !Array.isArray(b.biz) || !b.biz[0] || b.biz[0].id !== bizId) return null;
  const day = ilDay(new Date(now));
  if (!b.start || !b.end || day < b.start || day > b.end) return null;
  return b;
}

function fanView(id, r) {
  return { state: 'redeemed', rid: id, at: ms(r.at), branch: r.branch || '' };
}

// ── האוהד ────────────────────────────────────────────────────────────────────────────────
async function memberFrom(idToken, d, env) {
  let uid;
  try { uid = await d.uid(env, idToken); } catch (e) { return { error: 'not_signed_in' }; }
  if (!uid || /^demo_/.test(uid)) return { error: 'not_member' };
  return { uid };
}

export async function handleStoreCode(body, env, d = D) {
  const { idToken, bizId } = body || {};
  if (!bizId || typeof bizId !== 'string' || bizId.length > 60) return { error: 'invalid_request' };
  const m = await memberFrom(idToken, d, env); if (m.error) return m;
  const t = await d.getToken(env), now = d.now();
  const [mem, car] = await Promise.all([d.get(env, t, `members/${m.uid}`), d.get(env, t, 'homeCarousel/current')]);
  if (!mem || mem.fields.status !== 'approved') return { error: 'not_member' };
  const ben = liveBen(car, bizId, now);
  if (!ben) return { error: 'not_live' };
  const name = `${mem.fields.firstName || ''} ${mem.fields.lastName || ''}`.trim() || 'חבר Yellow Zone';
  const doc = { bizId, memberId: m.uid, name, exp: new Date(now + CODE_TTL_MS), benStart: ben.start, createdAt: new Date(now), usedAt: null, rid: '' };
  for (let i = 0; i < 12; i++) {
    const code = String(d.rand());
    const id = `${bizId}_${code}`;
    if (await d.createWithId(env, t, 'storeCodes', id, { code, ...doc })) return { ok: true, code, exp: now + CODE_TTL_MS };
    // תפוס - אפשר למחזר רק קוד שפג ולא נמצא באמצע מימוש
    const ex = await d.get(env, t, `storeCodes/${id}`);
    if (ex && !ex.fields.usedAt && ms(ex.fields.exp) < now) { await d.patch(env, t, `storeCodes/${id}`, { code, ...doc }); return { ok: true, code, exp: now + CODE_TTL_MS }; }
    if (ex && ex.fields.usedAt && ms(ex.fields.exp) < now - 24 * 3600 * 1000) { await d.patch(env, t, `storeCodes/${id}`, { code, ...doc }); return { ok: true, code, exp: now + CODE_TTL_MS }; }
  }
  return { error: 'busy' };
}

export async function handleStoreStatus(body, env, d = D) {
  const { idToken, bizId, code, rid } = body || {};
  const m = await memberFrom(idToken, d, env); if (m.error) return m;
  const t = await d.getToken(env), now = d.now();
  if (rid) {
    const r = await d.get(env, t, `storeRedemptions/${rid}`);
    if (!r || r.fields.memberId !== m.uid) return { state: 'none' };
    return fanView(rid, r.fields);
  }
  if (!bizId || !/^\d{4}$/.test(String(code || ''))) return { error: 'invalid_request' };
  const c = await d.get(env, t, `storeCodes/${bizId}_${code}`);
  if (!c || c.fields.memberId !== m.uid) return { state: 'none' };
  if (c.fields.rid) {
    const r = await d.get(env, t, `storeRedemptions/${c.fields.rid}`);
    if (r) return fanView(c.fields.rid, r.fields);
  }
  if (ms(c.fields.exp) < now) return { state: 'expired' };
  return { state: 'waiting', exp: ms(c.fields.exp) };
}

// ── החנות (הקישור לעובדים) ────────────────────────────────────────────────────────────────
async function linkFrom(tok, d, env, t) {
  if (!tok || typeof tok !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(tok)) return null;
  const l = await d.get(env, t, `storeLinks/${tok}`);
  return l && l.fields.active !== false && l.fields.bizId ? l.fields : null;
}

export async function handleStoreInfo(body, env, d = D) {
  const t = await d.getToken(env), now = d.now();
  const link = await linkFrom(body && body.t, d, env, t);
  if (!link) return { error: 'bad_link' };
  const car = await d.get(env, t, 'homeCarousel/current');
  const b = car && car.fields && car.fields.ben, mine = b && Array.isArray(b.biz) && b.biz[0] && b.biz[0].id === link.bizId && b.store;
  const today = ilDay(new Date(now));
  const rows = (await d.query(env, t, 'storeRedemptions', 'bizId', link.bizId, 300))
    .filter((r) => ilDay(new Date(ms(r.fields.at))) === today)
    .sort((a, b2) => ms(b2.fields.at) - ms(a.fields.at))
    .slice(0, 40)
    .map((r) => ({ rid: r.id, at: ms(r.fields.at), name: r.fields.name || '', branch: r.fields.branch || '' }));
  return {
    ok: true, bizName: link.bizName || '', logo: link.logo || '', label: link.label || '', branches: link.branches || [], rows,
    ben: mine ? { start: b.start, end: b.end } : null,
    live: !!(mine && today >= b.start && today <= b.end),
  };
}

export async function handleStoreVerify(body, env, d = D) {
  const code = String((body && body.code) || '');
  if (!/^\d{4}$/.test(code)) return { error: 'bad_code' };
  const t = await d.getToken(env), now = d.now();
  const link = await linkFrom(body && body.t, d, env, t);
  if (!link) return { error: 'bad_link' };
  const c = await d.get(env, t, `storeCodes/${link.bizId}_${code}`);
  if (!c) return { error: 'bad_code' };
  if (c.fields.usedAt) return { error: 'used', at: ms(c.fields.usedAt) };
  if (ms(c.fields.exp) < now) return { error: 'bad_code' };
  const at = new Date(now);
  const rid = await d.create(env, t, 'storeRedemptions', {
    bizId: link.bizId, benStart: c.fields.benStart || '', memberId: c.fields.memberId, name: c.fields.name || '', code,
    at, branch: '', link: String(body.t).slice(0, 6),
  });
  await d.patch(env, t, `storeCodes/${link.bizId}_${code}`, { usedAt: at, rid });
  return { ok: true, rid, name: c.fields.name || '', branches: link.branches || [] };
}

// העובד בוחר סניף (בכל עסקה מחדש) - זה הכול; הסכום מגיע מהאינטגרציה (§816יז)
export async function handleStoreBranch(body, env, d = D) {
  const { rid, branch } = body || {};
  if (!rid || typeof rid !== 'string') return { error: 'invalid_request' };
  const t = await d.getToken(env), now = d.now();
  const link = await linkFrom(body && body.t, d, env, t);
  if (!link) return { error: 'bad_link' };
  const r = await d.get(env, t, `storeRedemptions/${rid}`);
  if (!r || r.fields.bizId !== link.bizId) return { error: 'not_found' };
  if (!branch || !(link.branches || []).includes(branch)) return { error: 'bad_branch' };
  await d.patch(env, t, `storeRedemptions/${rid}`, { branch, branchAt: new Date(now) });
  return { ok: true };
}

// ── מרכז הניהול (מנהל בלבד, idToken): הקישורים לעובדים + כל המימושים בחנות של עסק ─────────────────
// דרך הוורקר ולא דרך חוקי Firestore - שלושת האוספים נשארים סגורים לכל לקוח (אין להם חוקים = אין גישה).
export async function handleStoreAdmin(body, env, d = D) {
  const { idToken, bizId } = body || {};
  try { await (d.admin || verifyAdminIdToken)(env, idToken); } catch (e) { return { error: 'not_admin' }; }
  const t = await d.getToken(env);
  const links = (await (d.list || firestoreListDocs)(env, t, 'storeLinks', 200))
    .filter((l) => !bizId || l.fields.bizId === bizId)
    .map((l) => ({ t: l.id, bizId: l.fields.bizId, bizName: l.fields.bizName || '', branches: l.fields.branches || [], active: l.fields.active !== false }));
  const rows = bizId ? (await d.query(env, t, 'storeRedemptions', 'bizId', bizId, 1000))
    .map((r) => ({ rid: r.id, at: ms(r.fields.at), name: r.fields.name || '', memberId: r.fields.memberId || '', branch: r.fields.branch || '',
      benStart: r.fields.benStart || '' }))
    .sort((a, b) => b.at - a.at) : [];
  return { ok: true, links, rows };
}
