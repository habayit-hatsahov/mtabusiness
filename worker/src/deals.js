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
// מתג: settings/deals { mode: 'off' | 'test' | 'on', testers: [uid] }. בלי המסמך - כבוי. ב-test רק הבודקים רואים.
import { getGoogleAccessToken, uidFromIdToken, verifyAdminIdToken } from './jwt.js';
import { firestoreGetDoc, firestorePatch, firestoreCreateDoc, firestoreCreateDocWithId, firestoreRunQuery, firestoreListDocs, bizIdFromToken } from './firestore.js';
import { sendFcmToMember } from './fcm.js';
import { memberBadge } from './badge.js';
import { sendBroadcastEmail } from './brevo.js';

export const CODE_TTL_MS = 15 * 60 * 1000;
export const LEAD_MERGE_MS = 7 * 24 * 3600 * 1000;
const SITE = 'https://yellowzone.co.il';
const ms = (v) => (v ? new Date(v).getTime() : 0);
const rnd = (n) => { const a = crypto.getRandomValues(new Uint8Array(n)); return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' }[c])); };
export const D = {   // ניתן להחלפה בבדיקות
  getToken: getGoogleAccessToken, uid: uidFromIdToken, admin: verifyAdminIdToken,
  get: firestoreGetDoc, patch: firestorePatch, create: firestoreCreateDoc, createWithId: firestoreCreateDocWithId,
  query: firestoreRunQuery, list: firestoreListDocs, bizTok: bizIdFromToken, push: sendFcmToMember, mail: sendBroadcastEmail,
  now: () => Date.now(), rand: () => 1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000), key: () => rnd(18),
};

const short = (f) => `${(f.firstName || '').trim()} ${(f.lastName || '').trim().slice(0, 1)}${f.lastName ? '.' : ''}`.trim() || 'חבר Yellow Zone';
const modes = (b) => [].concat(b.discountRedeemMode || b.discountTypes || []);
const num = (v) => { const n = Number(String(v ?? '').replace(/[,₪\s]/g, '')); return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) / 100 : null; };
export const DONE = ['closed', 'later'];

async function cfgOf(d, env, t) {
  const c = await d.get(env, t, 'settings/deals').catch(() => null), f = (c && c.fields) || {};
  return { mode: ['test', 'on'].includes(f.mode) ? f.mode : 'off', testers: Array.isArray(f.testers) ? f.testers : [] };
}
const onFor = (cfg, uid) => cfg.mode === 'on' || (cfg.mode === 'test' && cfg.testers.includes(uid));

// מה כל צד רואה מעסקה
function fanView(id, f, now) {
  const st = f.status === 'code' && ms(f.exp) < now ? 'expired' : f.status;
  return { id, kind: f.kind, bizId: f.bizId, bizName: f.bizName || '', status: st, via: f.via || '', exp: ms(f.exp), at: ms(f.createdAt),
    amount: f.amount ?? null, coins: !!f.coins, fanSaid: f.fanSaid || null, problem: f.problem ? { reason: f.problem.reason, at: ms(f.problem.at) } : null };
}
function bizView(id, f, now) {
  const st = f.status === 'code' && ms(f.exp) < now ? 'expired' : f.status;
  return { id, kind: f.kind, status: st, fan: f.fanShort || '', phone4: f.phone4 || '', via: f.via || '', at: ms(f.createdAt), eligibleAt: ms(f.eligibleAt),
    amount: f.amount ?? null, branch: f.branch || '', fanSaid: f.fanSaid || null, notYetAt: ms(f.notYetAt) };
}

async function member(d, env, t, idToken) {
  let uid;
  try { uid = await d.uid(env, idToken); } catch (e) { return { error: 'not_signed_in' }; }
  if (!uid || /^demo_/.test(uid)) return { error: 'not_member' };
  const m = await d.get(env, t, `members/${uid}`);
  if (!m || m.fields.status !== 'approved') return { error: 'not_member' };
  return { uid, f: m.fields };
}

// ── האוהד ───────────────────────────────────────────────────────────────────────────────────
export async function handleDealsFan(body, env, d = D) {
  const { idToken, action } = body || {};
  const t = await d.getToken(env), now = d.now(), cfg = await cfgOf(d, env, t);
  if (action === 'cfg') {
    let uid = ''; try { uid = await d.uid(env, idToken); } catch (e) { /* אורח */ }
    return { ok: true, on: onFor(cfg, uid) };
  }
  const m = await member(d, env, t, idToken); if (m.error) return m;
  if (!onFor(cfg, m.uid)) return { error: 'off' };

  if (action === 'mine') {
    const rows = (await d.query(env, t, 'deals', 'memberId', m.uid, 300)).map((x) => fanView(x.id, x.fields, now)).sort((a, b) => b.at - a.at);
    return { ok: true, rows };
  }

  if (action === 'code' || action === 'contact') {
    const bizId = String(body.bizId || '');
    if (!/^[A-Za-z0-9_-]{6,60}$/.test(bizId)) return { error: 'invalid_request' };
    const b = await d.get(env, t, `businesses/${bizId}`);
    if (!b || b.fields.status !== 'approved' || !b.fields.hasDiscount) return { error: 'no_benefit' };
    const base = { bizId, bizName: String(b.fields.name || ''), memberId: m.uid, fanName: `${m.f.firstName || ''} ${m.f.lastName || ''}`.trim(), fanShort: short(m.f),
      createdAt: new Date(now), updatedAt: new Date(now), amount: null, coins: false };

    if (action === 'code') {
      if (!modes(b.fields).includes('physical')) return { error: 'no_store' };
      const exp = new Date(now + CODE_TTL_MS);
      for (let i = 0; i < 12; i++) {
        const code = String(d.rand()), cid = `${bizId}_${code}`;
        const ex = await d.get(env, t, `dealCodes/${cid}`);
        if (ex && (ms(ex.fields.exp) > now || (ex.fields.used && ms(ex.fields.exp) > now - 24 * 3600e3))) continue;   // תפוס
        const dealId = await d.create(env, t, 'deals', { ...base, kind: 'store', status: 'code', code, exp });
        await d.patch(env, t, `dealCodes/${cid}`, { dealId, bizId, code, exp, used: false });
        return { ok: true, id: dealId, code, exp: exp.getTime() };
      }
      return { error: 'busy' };
    }

    // פנייה (וואטסאפ / חיוג) - רק בעסק עם מעמד המכירה
    const via = body.via === 'call' ? 'call' : 'wa';
    if (!modes(b.fields).includes('sale')) return { error: 'no_sale' };
    const open = (await d.query(env, t, 'deals', 'memberId', m.uid, 300))
      .find((x) => x.fields.bizId === bizId && x.fields.kind === 'sale' && ['lead', 'fanSaid'].includes(x.fields.status) && now - ms(x.fields.createdAt) < LEAD_MERGE_MS);
    if (open) { await d.patch(env, t, `deals/${open.id}`, { lastContactAt: new Date(now), lastVia: via }); return { ok: true, id: open.id, merged: true }; }
    const phone4 = String(m.f.phone || '').replace(/\D/g, '').slice(-4);
    const key = d.key();
    const id = await d.create(env, t, 'deals', { ...base, kind: 'sale', status: 'lead', via, phone4, key, lastContactAt: new Date(now) });
    await notifyBiz(d, env, t, b, id, key, via === 'call' ? `${base.fanShort} התקשר אליכם מ-Yellow Zone לגבי ההטבה` : `${base.fanShort} פנה אליכם בוואטסאפ מ-Yellow Zone לגבי ההטבה`,
      'נסגרה עסקה? מעדכנים בלחיצה אחת - ככה האוהד מקבל מטבעות.').catch((e) => console.error('deal notify', e));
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

  // מעמד המכירה בלבד: האוהד מעדכן מה קרה
  if (action === 'fanSay') {
    if (f.kind !== 'sale') return { error: 'not_allowed' };
    const out = ['done', 'no', 'notyet'].includes(body.outcome) ? body.outcome : null;
    if (!out) return { error: 'invalid_request' };
    const amount = out === 'done' ? num(body.amount) : null;
    const said = { outcome: out, amount, at: new Date(now) };
    const upd = { fanSaid: said, updatedAt: new Date(now) };
    if (out === 'done' && f.status === 'lead') upd.status = 'fanSaid';
    if (out === 'done' && f.status === 'no') upd.status = 'dispute';
    await d.patch(env, t, `deals/${id}`, upd);
    if (out === 'done' && (f.status === 'lead' || f.status === 'no')) {
      const b = await d.get(env, t, `businesses/${f.bizId}`);
      if (b) await notifyBiz(d, env, t, b, id, f.key, `${f.fanShort} עדכן שבוצעה עסקה${amount ? ` ב-${amount.toLocaleString('he-IL')} ₪` : ''}`, 'מאשרים? בלחיצה אחת, ככה האוהד מקבל מטבעות.').catch((e) => console.error('deal notify', e));
    }
    return { ok: true, deal: fanView(id, { ...f, ...upd }, now) };
  }
  return { error: 'invalid_request' };
}

// הודעה לבעל העסק: באפליקציה (+ פוש), ומייל כשאין פוש. הקישור פותח את העסקה בלי כניסה.
async function notifyBiz(d, env, t, b, dealId, key, title, text) {
  const bf = b.fields, link = `/deal.html?d=${dealId}&k=${key}`;
  const owner = bf.ownerMemberId ? await d.get(env, t, `members/${bf.ownerMemberId}`) : null;
  let pushed = false;
  if (owner && owner.fields.status === 'approved') {
    await d.patch(env, t, `members/${owner.id}/inbox/deal_${dealId}`, {
      kind: 'update', block: 'myBiz', title: title.slice(0, 80), text, link, bizId: b.id, bizName: String(bf.name || ''),
      pushed: true, sentAt: new Date(d.now()), readAt: null, clickedAt: null, pushOpenedAt: null, deal: dealId,
    });
    const tokens = owner.fields.nativePushTokens || {};
    if (Object.keys(tokens).length) { const r = await d.push(env, t, tokens, { title: title.slice(0, 60), body: text.slice(0, 160), data: { link }, badge: () => memberBadge(env, t, owner.id) }).catch(() => null); pushed = !!(r && r.sent); }
  }
  if (!pushed && bf.ownerEmail) {
    await d.mail(env, { toEmail: bf.ownerEmail, toName: String(bf.ownerFirst || ''), subject: title, body: `${text}\n\n{link}`, vars: { link: SITE + link }, msgTag: 'deal' }).catch((e) => console.error('deal mail', e));
  }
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
const pending = (rows) => rows.filter((r) => r.status === 'eligible');

async function bizRows(d, env, t, bizId, now, lim = 400) {
  return (await d.query(env, t, 'deals', 'bizId', bizId, lim)).map((x) => bizView(x.id, x.fields, now)).sort((a, b) => b.at - a.at);
}

// החלטה על עסקה (עובד / בעל עסק / דף עסקה). outcome: closed (עם סכום) / later / no / notyet (רק פנייה) / amount (השלמת סכום ל-later)
async function decide(d, env, t, id, f, body, by, now) {
  const out = body.outcome;
  const upd = { updatedAt: new Date(now), decidedBy: by };
  if (out === 'amount') {
    if (f.status !== 'later') return { error: 'not_allowed' };
    const a = num(body.amount); if (!a) return { error: 'bad_amount' };
    Object.assign(upd, { status: 'closed', amount: a, amountAt: new Date(now) });
  } else if (out === 'closed' || out === 'later' || out === 'no') {
    const okFrom = f.kind === 'store' ? ['eligible', 'later', 'closed', 'no'] : ['lead', 'fanSaid', 'later', 'closed', 'no', 'dispute'];
    if (!okFrom.includes(f.status)) return { error: 'not_allowed' };
    if (out === 'closed') { const a = num(body.amount); if (!a) return { error: 'bad_amount' }; upd.amount = a; upd.amountAt = new Date(now); }
    upd.status = out;
    upd.decidedAt = new Date(now);
    if (out === 'no') upd.amount = null;
    // האוהד אמר שבוצעה והעסק אומר שלא - בירור אצל רמי
    if (out === 'no' && f.kind === 'sale' && f.fanSaid && f.fanSaid.outcome === 'done') upd.status = 'dispute';
  } else if (out === 'notyet') {
    if (f.kind !== 'sale' || !['lead', 'fanSaid'].includes(f.status)) return { error: 'not_allowed' };
    upd.notYetAt = new Date(now);
  } else return { error: 'invalid_request' };
  if (body.branch && typeof body.branch === 'string') upd.branch = body.branch.slice(0, 60);
  if (upd.status) upd.coins = DONE.includes(upd.status);
  await d.patch(env, t, `deals/${id}`, upd);
  return { ok: true, deal: bizView(id, { ...f, ...upd }, now) };
}

export async function handleDealsBiz(body, env, d = D) {
  const { action } = body || {};
  const t = await d.getToken(env), now = d.now();

  // דף עסקה אחת בלי כניסה (מההודעה / מהמייל)
  if (body && body.d && body.k) {
    const id = String(body.d);
    if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return { error: 'not_found' };
    const x = await d.get(env, t, `deals/${id}`);
    if (!x || !x.fields.key || x.fields.key !== body.k) return { error: 'not_found' };
    if (action === 'one') return { ok: true, bizName: x.fields.bizName || '', deal: bizView(id, x.fields, now) };
    if (action === 'decide') return decide(d, env, t, id, x.fields, body, 'link', now);
    return { error: 'invalid_request' };
  }

  // הקישור לעובדים
  if (body && body.t) {
    const link = await linkOf(d, env, t, body.t);
    if (!link) return { error: 'bad_link' };
    const b = await d.get(env, t, `businesses/${link.bizId}`);
    const branches = (b && Array.isArray(b.fields.dealBranches)) ? b.fields.dealBranches : [];
    let rows = await bizRows(d, env, t, link.bizId, now, 300);
    const info = () => ({ ok: true, bizName: (b && b.fields.name) || link.bizName || '', branches, pending: pending(rows),
      later: rows.filter((r) => r.status === 'later').slice(0, 30), today: rows.filter((r) => r.kind === 'store' && r.eligibleAt && now - r.eligibleAt < 18 * 3600e3).slice(0, 30) });
    if (action === 'info') return info();
    if (action === 'verify') {
      const code = String(body.code || '');
      if (!/^\d{4}$/.test(code)) return { error: 'bad_code' };
      const p = pending(rows); if (p.length) return { error: 'pending', deal: p[0] };   // אסור לעבור לעסקה הבאה בלי לבחור
      const c = await d.get(env, t, `dealCodes/${link.bizId}_${code}`);
      if (!c) return { error: 'bad_code' };
      if (c.fields.used) { const u = await d.get(env, t, `deals/${c.fields.dealId}`); return { error: 'used', at: u ? ms(u.fields.eligibleAt) : 0 }; }
      if (ms(c.fields.exp) < now) return { error: 'expired' };
      const x = await d.get(env, t, `deals/${c.fields.dealId}`);
      if (!x || x.fields.status !== 'code') return { error: 'bad_code' };
      await d.patch(env, t, `dealCodes/${link.bizId}_${code}`, { used: true, usedAt: new Date(now) });
      const upd = { status: 'eligible', eligibleAt: new Date(now), updatedAt: new Date(now), link: link.tok.slice(0, 6) };
      await d.patch(env, t, `deals/${x.id}`, upd);
      return { ok: true, deal: bizView(x.id, { ...x.fields, ...upd }, now), branches };
    }
    if (action === 'decide') {
      const id = String(body.id || ''), x = /^[A-Za-z0-9]{10,40}$/.test(id) ? await d.get(env, t, `deals/${id}`) : null;
      if (!x || x.fields.bizId !== link.bizId) return { error: 'not_found' };
      const r = await decide(d, env, t, id, x.fields, body, 'staff', now);
      if (r.error) return r;
      rows = await bizRows(d, env, t, link.bizId, now, 300);
      return { ...info(), deal: r.deal };
    }
    return { error: 'invalid_request' };
  }

  // בעל העסק בדשבורד העסק - אותו אימות כמו /biz-weekly-stats: טוקן העסק (accessToken), או כניסה כחבר (idToken) + bizId שהוא הבעלים שלו
  let b = null;
  if (body && body.accessToken) { const id = await d.bizTok(env, t, body.accessToken).catch(() => null); b = id ? await d.get(env, t, `businesses/${id}`) : null; }
  else if (body && body.idToken && /^[A-Za-z0-9_-]{6,60}$/.test(String(body.bizId || ''))) {
    let uid = null; try { uid = await d.uid(env, body.idToken); } catch (e) { return { error: 'not_signed_in' }; }
    const x = await d.get(env, t, `businesses/${body.bizId}`);
    b = x && uid && x.fields.ownerMemberId === uid ? x : null;
  }
  if (!b) return { error: 'not_business' };
  const bizId = b.id;
  const cfg = await cfgOf(d, env, t);
  if (cfg.mode === 'off') return { ok: true, off: true };
  if (action === 'list' || action === 'resetLink') {
    const rows = await bizRows(d, env, t, bizId, now);
    if (cfg.mode === 'test' && !cfg.testers.includes(b.fields.ownerMemberId) && !rows.length) return { ok: true, off: true };   // בבדיקה - רק עסק של בודק או עסק שכבר יש לו עסקאות
    const store = modes(b.fields).includes('physical');
    const tok = store ? await bizLink(d, env, t, bizId, String(b.fields.name || ''), action === 'resetLink') : '';
    return { ok: true, store, sale: modes(b.fields).includes('sale'), link: tok ? `${SITE}/deals-staff.html?t=${tok}` : '', rows };
  }
  if (action === 'decide') {
    const id = String(body.id || ''), x = /^[A-Za-z0-9]{10,40}$/.test(id) ? await d.get(env, t, `deals/${id}`) : null;
    if (!x || x.fields.bizId !== bizId) return { error: 'not_found' };
    return decide(d, env, t, id, x.fields, body, 'owner', now);
  }
  return { error: 'invalid_request' };
}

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
  if (body.action === 'list') {
    const cfg = await cfgOf(d, env, t);
    const deals = (await d.list(env, t, 'deals', 5000)).map((x) => {
      const f = x.fields, v = bizView(x.id, f, now);
      return { ...v, bizId: f.bizId, bizName: f.bizName || '', memberId: f.memberId || '', fanName: f.fanName || '', coins: !!f.coins,
        problem: f.problem ? { reason: f.problem.reason || '', text: f.problem.text || '', at: ms(f.problem.at) } : null, decidedBy: f.decidedBy || '' };
    });
    // מה שהיה עד עכשיו: מימושים בקוד בחנות של ההטבה הבלעדית (§816) - "בוצעה" (העסק אישר זכאות; אז עוד לא שאלנו)
    const old = (await d.list(env, t, 'storeRedemptions', 5000)).map((x) => ({ id: 'sr_' + x.id, kind: 'store', status: 'legacy', legacy: true, at: ms(x.fields.at),
      bizId: x.fields.bizId || '', bizName: '', memberId: x.fields.memberId || '', fanName: x.fields.name || '', fan: x.fields.name || '', amount: null, branch: x.fields.branch || '' }));
    return { ok: true, cfg, rows: deals.concat(old).sort((a, b) => b.at - a.at) };
  }
  return { error: 'invalid_request' };
}
