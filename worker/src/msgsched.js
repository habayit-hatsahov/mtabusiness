// §1006 — רמי: "תן תזמון". הודעה ממרכז ההודעות שיוצאת בשעה שנקבעה, גם כשהמחשב כבוי.
// מרכז הניהול (m2Schedule) שומר messages/{id}: status 'scheduled', schedAt = מתי, recips = ['m:<id>','b:<id>'], והתוכן. הוורקר בודק
// כל דקה (שאילתה אחת על schedAt), שולח בחבילות של 8 באותה פונקציה של "שליחה עכשיו", ורושם מה שהדפדפן רושם שם: שורת נמען,
// יומן בכרטיס, חותמת המייל וסיכום. גמר / בוטל = schedAt:null.
// 🔑 חבילה לא נשלחת פעמיים: sends/sched_<n> נוצר (יצירה אטומית) לפני השליחה. הוורקר נפל באמצע → בסבב הבא היא נרשמת לפי
// מה שכבר בתיבות, לא נשלחת שוב. ⚠️ sendOnce (§953) לא מתאים כאן: הוא מתיר שליחה חוזרת של אותו תוכן אחרי דקה.
import { firestoreRunRangeQuery, firestoreGetDoc, firestorePatch, firestoreDeleteDoc, firestoreCreateDocWithId, firestoreClaim, firestoreWriteMany } from './firestore.js';

// תקרות להרצה אחת (Cloudflare: 10,000 קריאות משנה ו-15 דקות להרצה; חבילה ≈ 80 קריאות). מה שנשאר - בהרצה הבאה.
const CHUNK = 8, PER_RUN = 60, BUDGET_MS = 8 * 60000, LEASE_MS = 3 * 60000, MAX_FAILS = 5;
const RESET = ['broadcastEmailDelivery', 'broadcastEmailDeliveryAt', 'broadcastEmailDeliveryReason', 'broadcastEmailOpenedAt', 'broadcastEmailClickedAt'];
const T = {
  app: { written: 'נשמרה באפליקציה', none: 'לא באפליקציה (אין חשבון מאושר)', failed: 'אפליקציה - נכשל' },
  push: { sent: 'פוש נשלח', noToken: 'בלי פוש (לא אישר)', none: 'בלי פוש', failed: 'פוש נכשל' },
  mail: { sent: 'מייל נשלח', skipped: 'בלי מייל (קיבל באפליקציה)', noEmail: 'אין מייל', stopped: 'בלי מייל (ביקש להפסיק דיוור)', none: 'מייל לא נשלח', failed: 'מייל נכשל' },
};
const coll = (t) => (t === 'b' ? 'businesses' : 'members');

// deps: { parts(msg) → {A,P,M}, send({...}) , soFar({...}) } - מ-index.js, אותן פונקציות של /send-message
export async function runScheduledMessages(env, token, deps, now = Date.now()) {
  const due = await firestoreRunRangeQuery(env, token, 'messages', 'schedAt', 'LESS_THAN_OR_EQUAL', new Date(now), 3);
  const out = [], started = Date.now();
  let n = 0;
  for (const d of due) {
    if (n >= PER_RUN || Date.now() - started >= BUDGET_MS) break;
    // תופסים: מ'scheduled' (הדפדפן יכול לבטל באותה שנייה) או המשך של שליחה שהסבב הקודם שלה הסתיים / נפל
    const msg = await firestoreClaim(env, token, `messages/${d.id}`,
      (f) => !!f.schedAt && (f.status === 'scheduled' || (f.status === 'sending' && !(Number(f.schedLease) > now))),
      (f) => ({ status: 'sending', schedLease: now + LEASE_MS, ...(f.status === 'scheduled' ? { sentAt: new Date(now), schedNext: 0 } : {}) }));
    if (!msg) continue;
    const recips = (msg.recips || []).map((s) => ({ t: String(s)[0], id: String(s).slice(2) })).filter((r) => (r.t === 'm' || r.t === 'b') && r.id);
    const tally = { app: 0, push: 0, mail: 0, mailFailed: 0, wa: 0, failed: 0, ...(msg.tally || {}) };
    let next = Number(msg.schedNext) || 0;
    try {
      for (; n < PER_RUN && next < recips.length && Date.now() - started < BUDGET_MS; n++) {
        const results = await sendChunk(env, token, deps, d.id, msg, recips.slice(next, next + CHUNK), next);
        await record(env, token, d.id, msg, results, tally);
        next += CHUNK;
        await firestorePatch(env, token, `messages/${d.id}`, { schedNext: next, tally, schedLease: Date.now() + LEASE_MS, schedFails: 0 });
      }
      await firestorePatch(env, token, `messages/${d.id}`, next >= recips.length
        ? { status: 'sent', tally, doneAt: new Date(), schedAt: null, schedLease: 0 } : { schedLease: 0 });
      out.push({ id: d.id, done: Math.min(next, recips.length), of: recips.length });
    } catch (e) {
      const fails = (Number(msg.schedFails) || 0) + 1, stop = fails >= MAX_FAILS;
      console.error('scheduled message failed', d.id, String(e));
      await firestorePatch(env, token, `messages/${d.id}`, { schedFails: fails, schedLease: 0,
        ...(stop ? { status: 'sent', schedAt: null, tally, doneAt: new Date(), recordError: `נעצר אחרי ${Math.min(next, recips.length)} מתוך ${recips.length}: ${String(e).slice(0, 150)}` } : {}) });
    }
  }
  return out;
}

async function sendChunk(env, token, deps, id, msg, chunk, next) {
  const { A, P, M } = deps.parts(msg), sends = `messages/${id}/sends`, key = 'sched_' + next, path = `${sends}/${key}`;
  if (!(await firestoreCreateDocWithId(env, token, sends, key, { at: Date.now(), done: false, out: null }))) {
    const prev = await firestoreGetDoc(env, token, path);
    if (prev && prev.fields.done) return JSON.parse(prev.fields.out);
    return (await deps.soFar({ env, accessToken: token, messageId: id, recipients: chunk, A })).results;
  }
  let begun = false;
  try {
    // לפני השליחה: שורת הנמען קיימת (ה-webhook של Brevo כותב רק לשורה קיימת, §561), והמדידה של השידור הקודם מתאפסת
    const rows = await Promise.all(chunk.map(async (r) => ({ r, d: await firestoreGetDoc(env, token, `${coll(r.t)}/${encodeURIComponent(r.id)}`) })));
    await firestoreWriteMany(env, token, rows.flatMap(({ r, d }) => [
      { path: `messages/${id}/recipients/${r.id}`, fields: { id: r.id, t: r.t, name: nameOf(r.t, d), createdAt: new Date() } },
      ...(M && d ? [{ path: `${coll(r.t)}/${r.id}`, fields: {}, del: RESET, mustExist: true }] : []),
    ]));
    const res = await deps.send({ env, accessToken: token, messageId: id, block: msg.block, recipients: chunk, personalBiz: false, A, P, M, started: () => { begun = true; } });
    const results = res.results.map((x) => ({ ...x, name: nameOf(x.t, rows.find((y) => y.r.id === x.id)?.d) || x.name }));
    await firestorePatch(env, token, path, { done: true, out: JSON.stringify(results) }).catch((e) => console.error('sched result not saved', path, String(e)));
    return results;
  } catch (e) {
    if (!begun) await firestoreDeleteDoc(env, token, path).catch(() => {});   // לא יצא כלום - הסבב הבא ינסה שוב
    throw e;
  }
}
const nameOf = (t, d) => { const f = (d && d.fields) || {}; return t === 'b' ? `${f.ownerFirst || ''} ${f.ownerLast || ''}`.trim() + ' - ' + (f.name || '') : `${f.firstName || ''} ${f.lastName || ''}`.trim(); };

// הרישום - אותם שדות ש-m2DoSend כותב מהדפדפן
async function record(env, token, id, msg, results, tally) {
  const writes = [], at = new Date();
  for (const r of results) {
    if (r.app === 'written') tally.app++;
    if (r.push === 'sent') tally.push++;
    if (r.mail === 'sent') tally.mail++;
    if (r.mail === 'failed') tally.mailFailed++;
    if (r.app === 'failed' || r.push === 'failed') tally.failed++;
    writes.push({ path: `messages/${id}/recipients/${r.id}`, fields: { id: r.id, t: r.t, memberId: r.memberId || null, ...(r.name ? { name: r.name } : {}), app: r.app || null, push: r.push || null,
      pushDevices: r.pushDevices || 0, mail: r.mail || null, mailId: r.mailId || null, mailError: r.mailError || null, wa: null } });
    if (r.gone) continue;
    const parts = [r.app && '🔔 ' + (T.app[r.app] || r.app), r.push && '📲 ' + (T.push[r.push] || r.push), r.mail && '✉️ ' + (T.mail[r.mail] || r.mail)].filter(Boolean);
    writes.push({ path: `${coll(r.t)}/${r.id}/activity/${id}`, fields: { type: 'message', title: `הודעה: "${msg.title || ''}"`, detail: parts.join(' · ') + ' · נשלחה בתזמון', field: 'channel', before: null, after: 'message',
      messageId: id, actorUid: msg.sentBy || null, actorName: msg.sentByName || '', source: 'admin', createdAt: at } });
    if (r.mail === 'sent') writes.push({ path: `${coll(r.t)}/${r.id}`, mustExist: true, fields: { broadcastEmailSentAt: at, broadcastEmailSubject: String((msg.mail || {}).subject || '').slice(0, 150),
      ...(msg.svcMsg && r.t === 'b' ? { serviceMsgAt: at.toISOString() } : {}) } });
  }
  // כשל ברישום לא עוצר ולא שולח שוב
  try { await firestoreWriteMany(env, token, writes); }
  catch (e) { console.error('scheduled record failed', id, String(e)); await firestorePatch(env, token, `messages/${id}`, { recordError: String(e).slice(0, 200) }).catch(() => {}); }
}
