// §1047 תזכורות אוטומטיות של Yellow League (רמי 27.12): תזכורת אחת לכל היותר לאוהד בכל מחזור, לפי מצבו ברגע השליחה.
// רק לרשומים שהמתג "תזכורת לפני כל משחק" דלוק אצלם. מתג ראשי: settings/predictions.autoPush. מתג, נוסח ומועד: מסך "שליחות".
//   ylPush/config        - לכל קבוצה: כבויה / נוסח קבוע.
//   ylPush/{משחק}        - שינויים למחזור אחד: ביטול, מועד, נוסח.
//   ylPushRuns/{משחק}_{נעילה}      - השליחה עצמה: מצב, מספרים, תוצאות.
//   ylPushUsers/{משחק}_{נעילה}_{n} - מי קיבל: { uid: [קבוצה, מתי, יצא 0/1, ניחוש, חידון] }.
// הכול סגור לדפדפן (אין כלל ב-firestore.rules).
import { GROUPS, DEFAULT_TEXT, TOKENS, LIMIT, render } from '../engine/push-text.mjs';
import { STATUS } from '../engine/pipeline.mjs';
import { allowed, fitTime } from '../engine/quiet.mjs';
import { answeredCount, questionCount } from '../client/pred-client.mjs';
import { ensureRounds, quizState } from './rounds.mjs';

export { GROUPS, DEFAULT_TEXT, TOKENS, LIMIT, render };
export const WAVE = 150;
const MIN = 60000, H = 60 * MIN, SEND = 6, GAP = 20 * H, LAST_CALL = 10 * MIN, MAX_AWAY = 2;
const ms = (d) => Date.parse(d);
const iso = (d) => new Date(d).toISOString();

/* ───────── הקבוצות ───────── */
/* p: 0 כלום, 1 חלקי, 2 מלא. q: 0 לא התחיל, 1 באמצע, 2 סיים. hist = המחזורים שהיה רשום אליהם, מהישן לחדש (true = שיחק).
   פספס מחזור אחד בדיוק - "שיחקו לאחרונה". null = אין על מה להזכיר */
export function groupOf({ p, q, quizOpen }, hist = []) {
  if (p === 2 && (q === 2 || !quizOpen)) return null;
  if (p === 1 || (q === 1 && quizOpen)) return 'mid';
  if (p === 2) return 'needQuiz';
  if (q) return 'needGuess';
  if (!hist.includes(true)) return 'never';
  return hist.slice(-2).includes(true) ? 'recent' : 'away';
}
// מה נפתח בלחיצה. go= נוסף ל-pred=yl: אתר ישן מהמטמון מתעלם ממנו ופותח את מסך הליגה
export const targetOf = (g, { q, quizOpen }) => (g === 'needQuiz' || (g === 'mid' && q === 1 && quizOpen) ? 'quiz' : g === 'needGuess' || g === 'mid' ? 'guess' : null);
export const linkOf = (target, ylOn = true) => (!ylOn ? '/home.html?pred=1' : `/home.html?pred=yl${target ? `&go=${target}` : ''}`);

// מה יוצא בפועל לקבוצה הזאת במחזור הזה: שינוי למחזור > נוסח קבוע > ברירת מחדל
export function groupPlan(g, config, plan) {
  const c = config?.groups?.[g] || {}, x = plan?.groups?.[g] || {};
  return { on: (x.off ?? c.off) !== true, title: x.title || c.title || DEFAULT_TEXT[g].title, body: x.body || c.body || DEFAULT_TEXT[g].body, custom: !!(x.title || x.body), saved: !!(c.title || c.body) };
}

/* ───────── מתי ───────── */
export const stampOf = (match) => String(Math.floor(ms(match.lockAt) / MIN)); // משחק שנדחה למועד חדש = תזכורת חדשה
export const runId = (match) => `${match.id}_${stampOf(match)}`;
export const itemIdOf = (match) => `pred_${match.id}_remind_${stampOf(match)}`;
export function reminderAt(match) {
  const lock = ms(match.lockAt), opened = ms(match.openedAt || match.createdAt);
  return opened <= lock - 24 * H ? lock - 24 * H : lock - 3 * H;
}
// המוקדם מבין יום לפני נעילת הניחוש ל-4 שעות לפני סגירת החידון
export const remindTime = (match, quiz) => Math.min(reminderAt(match), quiz ? ms(quiz.lockAt) - 4 * H : Infinity);
export const firstLock = (match, quiz) => Math.min(ms(match.lockAt), quiz ? ms(quiz.lockAt) : Infinity);
// המועד אחרי שעות הלילה ושבת. null = אין שעה מותרת לפני הנעילה
export function autoTime(match, quiz) {
  const from = ms(match.openedAt || match.createdAt) + 30 * MIN, first = firstLock(match, quiz);
  return fitTime(Math.max(remindTime(match, quiz), from), { from, first });
}
export async function quizOf(store, match, now) {
  try {
    const qs = (await store.get('settings/quiz'))?.data; if (!qs || qs.enabled !== true || qs.testersOnly) return { on: false, quiz: null };
    const qz = (await store.get(`quizzes/${match.id}`))?.data;
    return { on: true, quiz: qz && ['open', 'approved'].includes(qz.status) && qz.lockAt && ms(qz.lockAt) > ms(now) ? { lockAt: qz.lockAt } : null };
  } catch { return { on: false, quiz: null }; }
}
/* מה מצב התזכורת של המחזור עכשיו. autoPushAt = מתי הדליקו את המתג: מועד שעבר לפני ההדלקה לא יוצא לבד */
export function planState({ settings, match, quiz, plan, run, now }) {
  const auto = autoTime(match, quiz), at = plan?.sendAt ? ms(plan.sendAt) : auto, base = { at, auto, set: !!plan?.sendAt }, t = ms(now);
  if (run) return { ...base, state: run.state === 'done' ? 'sent' : run.state === 'wait' ? 'wait' : 'sending' };
  if (plan?.off) return { ...base, state: 'cancelled' };
  if (settings.autoPush !== true) return { ...base, state: 'off' };
  if (at == null) return { ...base, state: 'noTime' };
  if (t >= firstLock(match, quiz) - LAST_CALL) return { ...base, state: 'missed' };
  if (!plan?.sendAt && settings.autoPushAt && at < ms(settings.autoPushAt)) return { ...base, state: 'late' };
  return { ...base, state: t >= at ? 'due' : 'planned' };
}

/* ───────── מי ───────── */
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); })); }
const hasTokens = (m) => m.nativePushTokens && Object.keys(m.nativePushTokens).length > 0;

// ההיסטוריה של כל המחזורים שננעלו לפני המשחק הזה, ומי קיבל תזכורת בכל אחד
export async function loadHistory(store, match, now) {
  const { matches, users } = await ensureRounds(store, match.seasonId, now), prev = matches.filter((m) => m.id !== match.id && users[m.id]);
  const got = {}; for (const { data: d } of await store.queryAll('ylPushUsers', [['seasonId', 'EQUAL', match.seasonId]])) if (d.matchId !== match.id) Object.assign((got[d.matchId] ||= {}), JSON.parse(d.s));
  return (uid) => {
    const hist = []; let nudged = 0; // nudged = תזכורות ברצף שלא הביאו לחזרה
    for (const m of prev) { const x = users[m.id][uid]; if (!x) continue; const did = x[0] > 0 || x[1] > 0; hist.push(did); nudged = did ? 0 : nudged + (got[m.id]?.[uid] ? 1 : 0); }
    return { hist, nudged };
  };
}
/* מצב של עמוד אוהדים, לפי אותו כלל בשליחה ובהערכה: { uid, skip } או { uid, g, target, left, p, q, tokens } */
async function judge(store, page, { match, quiz, only, history }) {
  const docs = await store.getMany(page.flatMap((x) => [`members/${x.id}`, `predictions/${match.id}_${x.id}`, `quizAttempts/${match.id}_${x.id}`])), total = questionCount(match);
  return page.map((x) => {
    const uid = x.id, m = docs.get(`members/${uid}`)?.data, skip = (s) => ({ uid, skip: s });
    if (!m || m.status !== 'approved' || x.data.disqualified || (only && !only.has(uid))) return skip('not_player');
    const n = Math.min(total, answeredCount(docs.get(`predictions/${match.id}_${uid}`)?.data || {}, match)), a = docs.get(`quizAttempts/${match.id}_${uid}`)?.data;
    const st = { p: n >= total ? 2 : n ? 1 : 0, q: quizState(a), quizOpen: !!quiz }, h = history(uid), g = groupOf(st, h.hist);
    if (!g) return skip('complete');
    if (g === 'away' && h.nudged >= MAX_AWAY) return skip('rested');
    if (!hasTokens(m)) return { ...skip('no_token'), g };
    const target = targetOf(g, st), left = target === 'quiz' ? (a?.order?.length || 5) - (a?.idx || 0) : total - n;
    return { uid, g, target, left, p: st.p, q: st.q, tokens: m.nativePushTokens };
  });
}
const testers = async (store, settings) => (settings.testersOnly ? new Set((await store.queryAll('predTesters')).map((d) => d.id)) : null);

/* כמה היו מקבלים אם זה היה יוצא עכשיו */
export async function estimate(store, match, settings, now) {
  const { quiz } = await quizOf(store, match, now), history = await loadHistory(store, match, now);
  const page = (await store.queryAll('gameProfiles', [['pushOptIn', 'EQUAL', true]])), rows = await judge(store, page, { match, quiz, only: await testers(store, settings), history });
  const n = Object.fromEntries(GROUPS.map((g) => [g, 0])), skip = {};
  for (const r of rows) if (r.skip) skip[r.skip] = (skip[r.skip] || 0) + 1; else n[r.g]++;
  return { n, skip };
}

/* ───────── שליחה ───────── */
const tallyUsers = (packs) => { const c = {}; for (const s of packs) for (const [g, , ok] of Object.values(s)) { const x = (c[g] ||= { sent: 0, failed: 0 }); if (ok) x.sent++; else x.failed++; } return c; };
const packsOf = async (store, id) => (await store.queryAll('ylPushUsers', [['run', 'EQUAL', id]])).map((d) => ({ id: d.id, s: JSON.parse(d.data.s) }));

/** תזכורת של משחק פתוח אחד. נקרא כל 5 דקות; עושה משהו רק כשהגיע המועד. מחזיר null כשאין מה לעשות */
export async function pushWave(store, deps, match, settings, now) {
  const id = runId(match), runPath = `ylPushRuns/${id}`, t = ms(now);
  let run = (await store.get(runPath))?.data;
  if (run?.state === 'done') return null;
  if (!allowed(t)) return null; // לילה / שבת: מחכים, גם באמצע שליחה
  const { on: ylOn, quiz } = await quizOf(store, match, now), first = firstLock(match, quiz);
  if (!run) {
    // התוכנית נקראת ונתפסת באותה טרנזקציה: ביטול או עריכה באותה שנייה - או שנכנסו, או שנדחו
    run = await store.tx(async (tx) => {
      const [cfg, plan, cur] = [(await tx.get('ylPush/config'))?.data, (await tx.get(`ylPush/${match.id}`))?.data, (await tx.get(runPath))?.data];
      if (cur) return cur;
      const st = planState({ settings, match, quiz, plan, now }); if (st.state !== 'due') return null;
      const texts = Object.fromEntries(GROUPS.map((g) => { const { on, title, body } = groupPlan(g, cfg, plan); return [g, { on, title, body }]; }));
      const r = { matchId: match.id, seasonId: match.seasonId, opponent: match.opponent, state: 'running', pass: 1, cursor: null, page: 0, counts: {}, skips: {}, texts, planned: iso(st.at), startedAt: iso(now) };
      tx.set(runPath, r); return r;
    });
    if (!run) return null;
  } else if (run.state === 'wait') {
    if (t < ms(run.retryAt)) return null;
    if (t >= first - LAST_CALL) { await store.commit([{ path: runPath, data: { state: 'done', doneAt: iso(now), gaveUp: true, later: [] }, merge: true }]); return { done: true }; }
    run = { ...run, state: 'running', pass: 2, cursor: null };
  } else if (t >= ms(match.lockAt) - LAST_CALL) return null;

  const size = deps.wave || WAVE, itemId = itemIdOf(match), later = [];
  let page;
  if (run.pass === 2) { const ids = (run.later || []).slice(run.cursor || 0, (run.cursor || 0) + size); page = [...(await store.getMany(ids.map((u) => `gameProfiles/${u}`))).values()].filter((d) => d.data.pushOptIn === true); page.seen = ids.length; }
  else { page = await store.query('gameProfiles', [['pushOptIn', 'EQUAL', true]], { limit: size, after: run.cursor }); page.seen = page.length; }
  const [history, only] = [await loadHistory(store, match, now), await testers(store, settings)], skips = { ...run.skips }; let retry = run.retryAt ? ms(run.retryAt) : 0; const bump = (k) => (skips[k] = (skips[k] || 0) + 1), sent = {};
  await pool(await judge(store, page, { match, quiz, only, history }), SEND, async (r) => {
    if (r.skip) return bump(r.skip);
    const tpl = run.texts[r.g]; if (!tpl.on) return bump('group_off');
    // פוש אחר ב-20 השעות האחרונות: מחכה לסבב השני, אם יעברו 20 שעות לפחות חצי שעה לפני הסגירה הראשונה
    const last = (await store.under(`members/${r.uid}`, 'inbox', 'sentAt', iso(t - GAP), 20)).find((d) => d.data.pushed === true && d.id !== itemId);
    if (last) {
      const ready = ms(last.data.sentAt) + GAP + MIN, at = run.pass === 1 ? fitTime(ready, { from: ready, first: first - 30 * MIN }) : null;
      if (at) { later.push(r.uid); retry = Math.max(retry, at); } else bump('recent_push');
      return;
    }
    const text = render(tpl, { match, quiz, left: r.left, target: r.target, now }), link = linkOf(r.target, ylOn);
    // פריט עם מזהה קבוע ו"רק אם לא קיים" הוא מה שמונע פוש כפול, גם אם ההרצה נפלה באמצע או ששתי הרצות חופפות
    const made = await store.createOnce(`members/${r.uid}/inbox/${itemId}`, { kind: 'update', block: 'predictions', title: text.title, text: text.body, link, bizId: null, bizName: null, pushed: true, sentAt: iso(now), readAt: null });
    let ok = 1;
    if (made) { const res = await deps.sendPush(r.uid, r.tokens, { title: text.title, body: text.body, data: { link: itemId.length <= 40 ? `${link}&mi=${itemId}` : `/profile.html?tab=msgs&item=${itemId}` } }).catch(() => null); ok = res?.sent ? 1 : 0; }
    sent[r.uid] = [r.g, t, ok, r.p, r.q];
  });
  const end = page.seen < size, all = [...(run.later || []), ...(run.pass === 1 ? later : [])], pack = `${id}_${run.page || 0}`;
  await store.commit([{ path: `ylPushUsers/${pack}`, data: { run: id, matchId: match.id, seasonId: match.seasonId, s: JSON.stringify(sent) } }]);
  const next = { ...run, skips, counts: tallyUsers((await packsOf(store, id)).map((x) => x.s)), page: (run.page || 0) + 1, later: all, at: iso(now),
    ...(retry ? { retryAt: iso(retry) } : {}), cursor: run.pass === 2 ? (run.cursor || 0) + page.seen : page.length ? page[page.length - 1].id : run.cursor };
  if (end) {
    if (run.pass === 1 && all.length) next.state = 'wait';
    else Object.assign(next, { state: 'done', doneAt: iso(now), later: [] });
  }
  await store.commit([{ path: runPath, data: next }]);
  return { done: next.state === 'done', counts: next.counts, skips: next.skips };
}

/* ───────── מה קרה אחרי ───────── */
/** אחרי שהמחזור סוכם: לכל קבוצה - כמה קיבלו, פתחו מההתראה, שיחקו אחריה, השלימו אחריה, וכמה השלימו אחרי שנכנסו ממנה.
    "אחריה" הוא סמיכות בזמן ולא הוכחה. "נכנסו ממנה והשלימו" הוא הקשר הישיר היחיד שאפשר למדוד */
export async function closeRun(store, match, now) {
  const id = runId(match), run = (await store.get(`ylPushRuns/${id}`))?.data;
  if (!run || run.result) return null;
  const users = {}; for (const { data: d } of await store.queryAll('ylRoundUsers', [['matchId', 'EQUAL', match.id]])) Object.assign(users, JSON.parse(d.s));
  if (!Object.keys(users).length) return null;
  const got = Object.assign({}, ...(await packsOf(store, id)).map((x) => x.s)), ids = Object.keys(got).filter((u) => got[u][2] && users[u] && !users[u][3]);
  const items = await store.getMany(ids.map((u) => `members/${u}/inbox/${itemIdOf(match)}`)), result = {};
  for (const u of ids) {
    const [g, , , p0, q0] = got[u], [p, q] = users[u], open = !!items.get(`members/${u}/inbox/${itemIdOf(match)}`)?.data.pushOpenedAt;
    const goal = (p === 2 && p0 < 2) || (q === 2 && q0 < 2), x = (result[g] ||= { sent: 0, opened: 0, played: 0, goal: 0, direct: 0 });
    x.sent++; if (open) x.opened++; if (p > p0 || q > q0) x.played++; if (goal) x.goal++; if (goal && open) x.direct++;
  }
  await store.commit([{ path: `ylPushRuns/${id}`, data: { result, state: 'done', later: [] }, merge: true }]);
  return { result };
}
