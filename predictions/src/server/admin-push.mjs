// §1049 מסך "שליחות" (רמי 27.12: "שאבין מה נשלח עד עכשיו ולאיזה קבוצה ומה הולך להישלח, עם אופציה לבטל, לשנות תאריך שעה מלל") ומסך "מדידה".
import { STATUS } from '../engine/pipeline.mjs';
import { quietReason, shabbatAt } from '../engine/quiet.mjs';
import { GROUPS, DEFAULT_TEXT, TOKENS, LIMIT, closeRun, estimate, firstLock, groupPlan, planState, quizOf, render, runId } from './push.mjs';
import { ensureRounds } from './rounds.mjs';
import { PredError } from './leagues.mjs';

const bad = (code, msg) => { throw new PredError(code, msg); };
const okId = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v) ? v : bad('bad_request', 'מזהה לא תקין'));
const okGroup = (g) => (GROUPS.includes(g) ? g : bad('bad_request', 'קבוצה לא מוכרת'));
const ms = (d) => Date.parse(d), MIN = 60000, H = 60 * MIN;
const hhmm = (d) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d));
const audit = (t, action, by, now, matchId, after) => t.set(`predAudit/${matchId}_${action}_${ms(now)}`, { action, by, at: now, matchId, before: null, after, reason: null });
const toIso = (v) => (v instanceof Date ? v.toISOString() : v || null);

// משחק שעוד לא נפתח: הוא ייפתח כ-3 שעות אחרי שריקת הפתיחה של הקודם. המועד מחושב לפי זה, ולכן הוא משוער
async function draftQuiz(store, m) { const q = (await store.get(`quizzes/${m.id}`))?.data; return q?.lockAt && !['skipped', 'cancelled'].includes(q.status) ? { lockAt: q.lockAt, ready: ['approved', 'open'].includes(q.status) } : null; }

/** מה נשלח ומה עומד להישלח. ההערכה (כמה אוהדים בכל קבוצה עכשיו) רק למשחק הפתוח */
export async function pushes(store, by, _b, now, settings) {
  const [rows, cfg, runs, msgs, planned] = await Promise.all([
    store.query('predMatches', [['seasonId', 'EQUAL', settings.seasonId]], { limit: 300 }), store.get('ylPush/config'), store.queryAll('ylPushRuns', [['seasonId', 'EQUAL', settings.seasonId]]), store.recent('messages', 'sentAt', 80), store.query('messages', [['status', 'EQUAL', 'scheduled']], { limit: 50 }),
  ]);
  const all = rows.map((d) => d.data).sort((a, b) => ms(a.lockAt) - ms(b.lockAt)), t = ms(now), config = cfg?.data || {};
  const next = all.filter((m) => ms(m.lockAt) > t && (m.status === STATUS.OPEN || m.status === STATUS.DRAFT)).slice(0, 3), upcoming = [];
  for (const m of next) {
    const open = m.status === STATUS.OPEN, prev = all.filter((x) => ms(x.lockAt) < ms(m.lockAt) && ![STATUS.CANCELLED, STATUS.VOID].includes(x.status)).pop();
    const match = open ? m : { ...m, openedAt: new Date(prev ? Math.max(t, ms(prev.kickoff) + 3 * H) : t).toISOString() };
    const quiz = open ? (await quizOf(store, m, now)).quiz : await draftQuiz(store, m);
    const plan = (await store.get(`ylPush/${m.id}`))?.data || null, run = runs.find((r) => r.id === runId(m))?.data || null, st = planState({ settings, match, quiz, plan, run, now });
    const est = open && st.state !== 'sent' ? await estimate(store, m, settings, now) : null;
    upcoming.push({ matchId: m.id, opponent: m.opponent, home: m.home !== false, kickoff: m.kickoff, lockAt: m.lockAt, open, ready: m.ready === true, quizLockAt: quiz?.lockAt || null, quizReady: open ? !!quiz : !!quiz?.ready,
      state: st.state, at: st.at ? new Date(st.at).toISOString() : null, autoAt: st.auto ? new Date(st.auto).toISOString() : null, set: st.set, first: new Date(firstLock(match, quiz)).toISOString(), retryAt: run?.retryAt || null, counts: run?.counts || null, est,
      groups: GROUPS.map((k) => { const g = groupPlan(k, config, plan), target = k === 'needQuiz' ? 'quiz' : null; return { k, ...g, view: render(g, { match: m, quiz, left: 2, target, now: st.at ? new Date(st.at).toISOString() : now }) }; }) });
  }
  const byId = Object.fromEntries(all.map((m) => [m.id, m]));
  const past = all.filter((m) => m.status !== STATUS.DRAFT).slice(-12), jobs = await store.getMany(past.flatMap((m) => [`predJobs/opened_${m.id}`, `predJobs/results_${m.id}`]));
  const sent = runs.map((r) => r.data).sort((a, b) => ms(b.startedAt) - ms(a.startedAt)).slice(0, 30).map((r) => ({ kind: 'auto', matchId: r.matchId, opponent: byId[r.matchId]?.opponent || r.opponent, at: r.startedAt, state: r.state, counts: r.counts || {}, skips: r.skips || {}, result: r.result || null, texts: r.texts }));
  // הודעות אוטומטיות שנכנסות רק להודעות באפליקציה: "הניחושים נפתחו" וסיכום המחזור. push > 0 רק אם פוש התוצאות דלוק
  const inbox = [...jobs.values()].map((d) => { const j = d.data, c = j.counts || {}, m = byId[j.matchId]; return { kind: 'inbox', what: j.type, matchId: j.matchId, opponent: m?.opponent || '', at: toIso(j.at), app: (c.inbox || 0) + (c.push || 0) + (c.push_failed || 0), push: c.push || 0 }; }).filter((x) => x.app);
  // הודעות ידניות ממרכז ההודעות שהקישור שלהן פותח את הליגה, כולל מתוזמנות
  const manual = [...msgs.filter((d) => d.data.status !== 'scheduled'), ...planned].map((d) => ({ id: d.id, ...d.data })).filter((x) => /[?&](pred|league)=/.test(x.app?.link?.path || '')).map((x) => ({ kind: 'manual', id: x.id, status: x.status || 'sent', at: toIso(x.status === 'scheduled' ? x.schedAt : x.sentAt), title: x.title || '', body: x.push?.body || x.app?.text || '', who: x.audLabel || '', total: x.total || 0, app: x.tally?.app ?? null, push: x.ch?.push ? x.tally?.push ?? null : null, by: x.sentByName || '' }));
  return { now, master: settings.autoPush === true, resultsPush: settings.autoPush === true && settings.resultsPush === true, seg: GROUPS, tokens: TOKENS, limit: LIMIT, upcoming, sent, inbox, manual, config: GROUPS.map((k) => ({ k, ...groupPlan(k, config, null), def: DEFAULT_TEXT[k] })) };
}

function cleanText(v, k) {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim(), name = k === 'title' ? 'הכותרת' : 'הטקסט';
  if (!s) return null; // ריק = חזרה לנוסח הרגיל
  if (s.length > LIMIT[k]) bad('too_long', `${name}: עד ${LIMIT[k]} תווים`);
  const odd = (s.match(/\{[^{}]*\}?/g) || []).find((x) => !TOKENS.includes(x)); if (odd || /\}/.test(s.replace(/\{[^{}]*\}/g, ''))) bad('bad_token', `${name}: "${odd || '}'}" לא מוכר. אפשר רק ${TOKENS.join(' ')}`);
  return s;
}
function editGroup(cur = {}, b) {
  const g = { ...cur };
  if ('off' in b) g.off = b.off === true;
  for (const k of ['title', 'body']) if (k in b) { const v = cleanText(b[k], k); if (v) g[k] = v; else delete g[k]; }
  return g;
}
// הנוסח והמתג הקבועים של קבוצה
export async function pushConfig(store, by, b, now) {
  const g = okGroup(b.group);
  return store.tx(async (t) => {
    const cur = (await t.get('ylPush/config'))?.data || {}, groups = { ...cur.groups, [g]: editGroup(cur.groups?.[g], b) };
    t.set('ylPush/config', { groups, by, editedAt: now }); audit(t, 'push_config', by, now, 'settings', { group: g, ...groups[g] });
    return { ok: true };
  });
}
/** שינוי למחזור אחד: { off } ביטול / החזרה · { sendAt } מועד, null = המועד הרגיל · { sendNow } · { group, off?, title?, body? } */
export async function pushPlan(store, by, b, now) {
  const id = okId(b.matchId);
  return store.tx(async (t) => {
    const m = (await t.get(`predMatches/${id}`))?.data || bad('no_match', 'המשחק לא קיים');
    if (![STATUS.OPEN, STATUS.DRAFT].includes(m.status) || ms(m.lockAt) <= ms(now)) bad('locked', 'המשחק כבר ננעל');
    const run = (await t.get(`ylPushRuns/${runId(m)}`))?.data;
    if (run?.state === 'wait' && b.off === true) { t.set(`ylPushRuns/${runId(m)}`, { state: 'done', doneAt: now, stopped: true, later: [] }, { merge: true }); audit(t, 'push_cancel', by, now, id, { rest: true }); return { ok: true }; }
    if (run) bad('started', 'התזכורת כבר יצאה, ואי אפשר לשנות אותה');
    const q = (await t.get(`quizzes/${id}`))?.data, quiz = q?.lockAt && ms(q.lockAt) > ms(now) && ['open', 'approved', 'draft'].includes(q.status) ? { lockAt: q.lockAt } : null;
    const p = { ...((await t.get(`ylPush/${id}`))?.data || {}), matchId: id, by, editedAt: now }; let act = 'push_edit', after = {};
    if (b.group) { const g = okGroup(b.group); p.groups = { ...p.groups, [g]: editGroup(p.groups?.[g], b) }; after = { group: g, ...p.groups[g] }; }
    else if ('sendAt' in b || b.sendNow === true) {
      if (b.sendAt === null && !b.sendNow) { delete p.sendAt; after = { sendAt: null }; }
      else {
        const at = b.sendNow === true ? ms(now) : ms(b.sendAt), why = isNaN(at) ? 'bad' : quietReason(at);
        if (why === 'bad') bad('bad_date', 'צריך לבחור תאריך ושעה');
        if (b.sendNow === true && m.status !== STATUS.OPEN) bad('not_open', 'המשחק עוד לא פתוח לניחושים');
        if (at < ms(now) - MIN) bad('past', 'המועד כבר עבר');
        if (why === 'shabbat') bad('shabbat', `בשבת לא נשלחות תזכורות. אפשר אחרי ${hhmm(Math.ceil(shabbatAt(at).to / (5 * MIN)) * 5 * MIN)}`);
        if (why === 'night') bad('night', 'תזכורות נשלחות רק בין 09:00 ל-21:30');
        if (at > firstLock(m, quiz) - 30 * MIN) bad('too_late', `צריך לשלוח לפחות חצי שעה לפני הסגירה (${hhmm(firstLock(m, quiz))})`);
        p.sendAt = new Date(at).toISOString(); p.off = false; after = { sendAt: p.sendAt };
      }
      act = 'push_time';
    } else if ('off' in b) { p.off = b.off === true; act = p.off ? 'push_cancel' : 'push_restore'; }
    else bad('bad_request', 'אין מה לשמור');
    t.set(`ylPush/${id}`, p); audit(t, act, by, now, id, after);
    return { ok: true };
  });
}
/** מסך "מדידה": סיכומי המחזורים שננעלו, ותוצאות התזכורות. בונה מה שחסר (מחזורים ישנים, פעם אחת) */
export async function rounds(store, by, _b, now, settings) {
  const { matches } = await ensureRounds(store, settings.seasonId, now);
  for (const m of matches) await closeRun(store, m, now);
  const docs = await store.getMany(matches.flatMap((m) => [`ylRounds/${m.id}`, `ylPushRuns/${runId(m)}`]));
  return { now, rounds: matches.map((m) => ({ ...(docs.get(`ylRounds/${m.id}`)?.data || { matchId: m.id, opponent: m.opponent, lockAt: m.lockAt, n: null }), push: docs.get(`ylPushRuns/${runId(m)}`)?.data.result || null })).reverse() };
}
