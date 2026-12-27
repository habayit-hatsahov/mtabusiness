// הניחוש הצהוב - מה רץ לבד. נקרא מה-cron הקיים של הוורקר כל 5 דקות, אין טריגר חדש.
// כל שלב עומד בפני עצמו: כשל באחד נרשם ולא עוצר את האחרים. הכול לפי מצב ("מה עוד לא נעשה"), לא לפי אירוע -
// cron שהתפספס משלים בהרצה הבאה.
import { isDerby, against, toward } from '../engine/derby.mjs';
import { STATUS, transition, overdueResults, duePublish } from '../engine/pipeline.mjs';
import { answeredCount, questionCount } from '../client/pred-client.mjs';
import { loadSettings, lockMatch, scoreMatch, rebuildSeason, liveCrowd, revealRoundGuesses, backfillPlaces } from './season.mjs';
import { GUESS_REVEAL_IDS } from '../engine/scoring.mjs';
import { scrubName } from './names.mjs';

export const WAVE = 150;                 // נמענים בהרצה אחת. עד 3 בקשות רשת לנמען, 2 גלים בהרצה - מתחת ל-1,000 בקשות
const H = 3600000, SEND = 6;             // 6 חיבורים במקביל - התקרה של Cloudflare
const AUTO_OPEN_AFTER = 3 * H;           // §932 (רמי): המחזור הבא נפתח כשעה אחרי סיום המשחק (משחק = כשעתיים מהשריקה)
const FAIL_ALERT_AT = 3;

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}
const ilTime = (d) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d));
const ilDay = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(d));
// הניקוד נשמר ×10 (83 = 8.3 נקודות) - §871
const points = (n) => (n === 10 ? 'נקודה אחת' : `${Math.round(n) / 10} נק'`);

/* ───────── טקסטים ───────── */
// §1047: "עד יום רביעי 30.12 ב-19:00" - השעה האמיתית של הנעילה, שיכולה להיות לפני השריקה
export const lockText = (t) => { const f = (o) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', ...o }).format(new Date(t)); return `עד ${f({ weekday: 'long' })} ${f({ day: 'numeric', month: 'numeric' })} ב-${ilTime(t)}`; };
// opponent = שם התצוגה של היריבה, כבר במסמך המשחק
export function reminderText({ match, missing, last, lastOpponent, pos, now }) {
  const days = Math.round((Date.parse(ilDay(match.lockAt)) - Date.parse(ilDay(now))) / 86400000);
  const when = (days <= 0 ? 'היום' : days === 1 ? 'מחר' : 'בקרוב') + ` ב-${ilTime(match.lockAt)}`;
  const title = missing >= questionCount(match) ? `עוד לא ניחשת ${against(match.opponent)}` : missing === 1 ? `חסרה לך שאלה אחת ${against(match.opponent)}` : `חסרות לך ${missing} שאלות ${against(match.opponent)}`;
  const prev = last && lastOpponent ? `צברת ${points(last.total)} ${against(lastOpponent)}${pos ? ` ואתה במקום ${pos}` : ''}. ` : '';
  return { title, body: `${prev}הניחושים ננעלים ${when}.` };
}
// §910 (רמי): תזכורת אחת לשני המשחקים - לפי מה שחסר לכל אוהד. qLock = מתי חידון המכביסטים נסגר
const whenOf = (lock, now) => { const days = Math.round((Date.parse(ilDay(lock)) - Date.parse(ilDay(now))) / 86400000); return (days <= 0 ? 'היום' : days === 1 ? 'מחר' : 'בקרוב') + ` ב-${ilTime(lock)}`; };
export function comboText({ match, pTodo, qTodo, qLock, now }) {
  const to = toward(match.opponent), wp = whenOf(match.lockAt, now), wq = whenOf(qLock || match.lockAt, now);
  if (pTodo && qTodo) return { title: `2 אתגרים מחכים לך ${to}`, body: wq === wp ? `הניחוש הצהוב וחידון המכביסטים נסגרים ${wp}.` : `חידון המכביסטים נסגר ${wq}, הניחוש הצהוב ${wp}.` };
  return { title: `נשאר לך חידון המכביסטים ${to}`, body: `הניחוש שלך נשמר. 5 שאלות, שעון לכל שאלה – נסגר ${wq}.` };
}
// חידון המכביסטים של אותו משחק (אותו מזהה), אם פתוח עכשיו לכולם: { lockAt }, אחרת null
export async function openQuizOf(store, match, now) {
  try {
    const qs = (await store.get('settings/quiz'))?.data; if (!qs || qs.enabled !== true || qs.testersOnly) return null;
    const qz = (await store.get(`quizzes/${match.id}`))?.data;
    return qz && ['open', 'approved'].includes(qz.status) && qz.lockAt && Date.parse(qz.lockAt) > Date.parse(now) ? { lockAt: qz.lockAt } : null;
  } catch { return null; }
}
// מתי התזכורת: המוקדם מבין התזכורת של הניחוש (24/3 שעות לפני) ו-4 שעות לפני שהמבחן נסגר (חצות = 20:00 בערב שלפני)
export const remindTime = (match, quiz) => Math.min(reminderAt(match), quiz ? Date.parse(quiz.lockAt) - 4 * H : Infinity);
export function resultsText({ match, score, me }) {
  const c = me?.change;
  const move = !me?.pos ? '' : c > 0 ? `עלית ${c === 1 ? 'מקום אחד' : c + ' מקומות'} - אתה במקום ${me.pos}. ` : `אתה במקום ${me.pos}. `;
  return { title: `צברת ${points(score.total)} ${against(match.opponent)}`, body: `${move}מי צדק ומי לא? לסיכום המשחק.` };
}

/* ───────── מתי תזכורת (החלטות 3 + 33) ───────── */
export function reminderAt(match) {
  const lock = Date.parse(match.lockAt), opened = Date.parse(match.openedAt || match.createdAt);
  return opened <= lock - 24 * H ? lock - 24 * H : lock - 3 * H;
}

/* ───────── גל של הודעות ───────── */
// פריט בתיבה עם מזהה קבוע ו"רק אם לא קיים" הוא מה שמונע כפילות: מי שהפריט שלו כבר נוצר לא מקבל פוש שוב,
// גם אם ההרצה נפלה באמצע או ששתי הרצות חופפות. המחיר: נפילה בדיוק בין השניים = אוהד אחד בלי פוש.
async function deliver(store, deps, { uid, itemId, text, link, push, tokens }, now) {
  const made = await store.createOnce(`members/${uid}/inbox/${itemId}`, { kind: 'update', block: 'predictions', title: text.title, text: text.body, link, bizId: null, bizName: null, pushed: !!push, sentAt: new Date(now).toISOString(), readAt: null });
  if (!made) return 'dup';
  if (!push) return 'inbox';
  const r = await deps.sendPush(uid, tokens, { title: text.title, body: text.body, data: { link: `/profile.html?tab=msgs&item=${itemId}` } });
  return r && r.sent ? 'push' : 'push_failed';
}
const wantsFootball = (m) => (m.verifiedSport || m.fanSport) !== 'basketball';
const hasTokens = (m) => m.nativePushTokens && Object.keys(m.nativePushTokens).length > 0;

// בהרצה סגורה שום הודעה לא יוצאת למי שלא ברשימת הבודקים, גם אם הצטרף קודם. null = פתוח לכולם
const testerSet = async (store, settings) => (settings.testersOnly ? new Set((await store.queryAll('predTesters')).map((d) => d.id)) : null);
async function reminderWave(store, deps, match, settings, now, quiz = null) {
  const stamp = String(Math.floor(Date.parse(match.lockAt) / 60000)); // משחק שנדחה למועד חדש = תזכורת חדשה
  const jobPath = `predJobs/remind_${match.id}_${stamp}`, itemId = `pred_${match.id}_remind_${stamp}`;
  const job = (await store.get(jobPath))?.data || { type: 'remind', matchId: match.id, state: 'running', cursor: null, counts: {} };
  if (job.state === 'done') return null;
  const page = await store.query('gameProfiles', [['pushOptIn', 'EQUAL', true]], { limit: deps.wave || WAVE, after: job.cursor });
  const counts = { ...job.counts }, bump = (k) => (counts[k] = (counts[k] || 0) + 1);
  const docs = await store.getMany(page.flatMap((p) => [`members/${p.id}`, `predictions/${match.id}_${p.id}`, `predMe/${match.seasonId}_${p.id}`, ...(quiz ? [`quizAttempts/${match.id}_${p.id}`] : [])]));
  const only = await testerSet(store, settings);
  const lastIds = [...new Set([...docs.values()].filter((d) => d.path.startsWith('predMe/') && d.data.last).map((d) => d.data.last.matchId))];
  const lastMatches = await store.getMany(lastIds.map((id) => `predMatches/${id}`));
  await pool(page, SEND, async (p) => {
    const m = docs.get(`members/${p.id}`)?.data;
    if (!m || m.status !== 'approved' || p.data.disqualified || (only && !only.has(p.id))) return bump('not_player');
    if (!wantsFootball(m)) return bump('basketball');
    if (!hasTokens(m)) return bump('no_token');
    const answered = answeredCount(docs.get(`predictions/${match.id}_${p.id}`)?.data || {}, match);
    const a = quiz ? docs.get(`quizAttempts/${match.id}_${p.id}`)?.data : null;
    const pTodo = answered < questionCount(match), qTodo = !!quiz && !(a && (a.done || a.idx >= (a.order?.length || 5))); // §910: מי שלא במבחן - גם 'חסר' (הקישור מזמין אותו)
    if (!pTodo && !qTodo) return bump('complete');
    const me = docs.get(`predMe/${match.seasonId}_${p.id}`)?.data;
    const text = qTodo ? comboText({ match, pTodo, qTodo, qLock: quiz.lockAt, now }) : reminderText({ match, missing: questionCount(match) - answered, last: me?.last, lastOpponent: lastMatches.get(`predMatches/${me?.last?.matchId}`)?.data.opponent, pos: me?.pos, now });
    if (qTodo) bump(pTodo ? 'both' : 'quiz_only');
    bump(await deliver(store, deps, { uid: p.id, itemId, text, link: qTodo ? '/home.html?pred=yl' : '/home.html?pred=1', push: true, tokens: m.nativePushTokens }, now));
  });
  const done = page.length < (deps.wave || WAVE);
  await store.commit([{ path: jobPath, data: { ...job, matchId: match.id, state: done ? 'done' : 'running', cursor: page.length ? page[page.length - 1].id : job.cursor, counts, at: new Date(now).toISOString() } }]);
  return { done, counts };
}

// תוצאות: פריט בתיבה לכל מי שניחש. פוש רק אם settings.resultsPush דלוק והאוהד השאיר את המתג שלו דלוק
async function resultsWave(store, deps, jobDoc, settings, now) {
  const job = jobDoc.data, size = deps.wave || WAVE, itemId = `pred_${job.matchId}_result`;
  const match = (await store.get(`predMatches/${job.matchId}`))?.data;
  if (!match || match.status !== STATUS.PUBLISHED) { await store.commit([{ path: jobDoc.path, data: { state: 'cancelled' }, merge: true }]); return { cancelled: true }; }
  const page = await store.query('predScores', [['matchId', 'EQUAL', job.matchId]], { limit: size, after: job.cursor });
  const counts = { ...(job.counts || {}) }, bump = (k) => (counts[k] = (counts[k] || 0) + 1);
  const docs = await store.getMany(page.flatMap(({ data: s }) => [`members/${s.uid}`, `gameProfiles/${s.uid}`, `predMe/${job.seasonId}_${s.uid}`]));
  const only = await testerSet(store, settings);
  await pool(page, SEND, async ({ data: s }) => {
    const m = docs.get(`members/${s.uid}`)?.data, p = docs.get(`gameProfiles/${s.uid}`)?.data;
    if (!m || m.status !== 'approved' || !p || p.disqualified || (only && !only.has(s.uid))) return bump('not_player');
    const push = settings.autoPush === true && settings.resultsPush === true && p.pushOptIn === true && wantsFootball(m) && hasTokens(m);
    bump(await deliver(store, deps, { uid: s.uid, itemId, text: resultsText({ match, score: s, me: docs.get(`predMe/${job.seasonId}_${s.uid}`)?.data }), link: `/home.html?pred=${job.matchId}`, push, tokens: m.nativePushTokens }, now));
  });
  const done = page.length < size;
  await store.commit([{ path: jobDoc.path, data: { state: done ? 'done' : 'todo', cursor: page.length ? page[page.length - 1].id : job.cursor, counts }, merge: true }]);
  return { done, counts };
}

// "הניחושים נפתחו": לתיבה בלבד, בלי פוש (DISCOVERY 9 סעיף 2)
async function openedWave(store, deps, match, settings, now) {
  const jobPath = `predJobs/opened_${match.id}`, size = deps.wave || WAVE;
  const job = (await store.get(jobPath))?.data || { type: 'opened', matchId: match.id, state: 'running', cursor: null, counts: {} };
  if (job.state === 'done') return null;
  const page = await store.query('gameProfiles', [], { limit: size, after: job.cursor });
  const members = await store.getMany(page.map((p) => `members/${p.id}`));
  const counts = { ...job.counts }, only = await testerSet(store, settings);
  await pool(page, SEND, async (p) => {
    const ok = members.get(`members/${p.id}`)?.data.status === 'approved' && !p.data.disqualified && (!only || only.has(p.id));
    const k = ok ? await deliver(store, deps, { uid: p.id, itemId: `pred_${match.id}_open`, text: { title: `הניחושים ${isDerby(match.opponent) ? 'לדרבי' : `מול ${match.opponent}`} נפתחו`, body: `אפשר לנחש ולשנות ${lockText(match.lockAt)}.` }, link: '/home.html?pred=1', push: false }, now) : 'not_player';
    counts[k] = (counts[k] || 0) + 1;
  });
  const done = page.length < size;
  await store.commit([{ path: jobPath, data: { ...job, state: done ? 'done' : 'running', cursor: page.length ? page[page.length - 1].id : job.cursor, counts, at: new Date(now).toISOString() } }]);
  return { done, counts };
}

/* ───────── פתיחת המשחק הבא ───────── */
// נפתח כשאין משחק פתוח שעוד לא ננעל, והקודם נגמר לפני כשעה. פורסמו התוצאות קודם - נפתח מיד איתן, שתמיד יהיה לאן להמשיך.
// רק טיוטה שהמנהל סימן ready. חידון המכביסטים של אותו משחק נפתח באותה הרצה (quiz/server.mjs).
async function autoOpen(store, matches, now) {
  const t = Date.parse(now);
  if (matches.some((m) => m.status === STATUS.OPEN && Date.parse(m.lockAt) > t)) return null;
  if (matches.some((m) => [STATUS.OPEN, STATUS.LOCKED, STATUS.PENDING].includes(m.status) && t - Date.parse(m.kickoff) < AUTO_OPEN_AFTER)) return null;
  const next = matches.filter((m) => m.status === STATUS.DRAFT && m.ready === true && Date.parse(m.lockAt) > t).sort((a, b) => Date.parse(a.lockAt) - Date.parse(b.lockAt))[0];
  if (!next) return null;
  await store.tx(async (tx) => {
    const cur = (await tx.get(`predMatches/${next.id}`))?.data;
    if (!cur || cur.status !== STATUS.DRAFT) return;
    for (const w of transition(cur, 'open', { by: 'cron', now }).writes) tx.set(w.path, w.path.startsWith('predMatches/') ? { ...w.data, openedAt: new Date(now).toISOString() } : w.data);
  });
  return next.id;
}

/* ───────── הריצה ───────── */
// deps: sendPush(uid, tokens, {title, body, data}) → {sent}, alertAdmins({title, line, rows}), wave?
export async function runPredictions(store, deps, now = new Date().toISOString()) {
  const settings = await loadSettings(store);
  if (!settings || settings.enabled !== true || !settings.seasonId) return { off: true };
  const log = { did: [], errors: [] };
  const note = (step, r) => { if (r && !r.skipped && !r.busy && !r.noop) log.did.push({ step, ...(typeof r === 'object' ? r : { id: r }) }); };
  const guard = async (step, id, fn) => {
    const path = `predJobs/fail_${step}_${id}`;
    try { const r = await fn(); note(step, r); return r; } catch (e) {
      const error = String(e?.message || e).slice(0, 300);
      log.errors.push({ step, id, error });
      try {
        const n = ((await store.get(path))?.data.count || 0) + 1;
        await store.commit([{ path, data: { type: 'fail', step, id, count: n, error, at: now } }]);
        if (n === FAIL_ALERT_AT) await deps.alertAdmins({ title: 'הניחוש הצהוב: פעולה אוטומטית נכשלת', line: `${step} · ${id}`, rows: [['פעולה', step], ['מזהה', id], ['שגיאה', error]] });
      } catch (e2) { log.errors.push({ step: 'fail_log', error: String(e2?.message || e2) }); }
      return null;
    }
  };
  // רק משחקים "חיים" - לא קוראים את כל העונה כל 5 דקות
  const load = async () => (await store.query('predMatches', [['seasonId', 'EQUAL', settings.seasonId], ['status', 'IN', [STATUS.DRAFT, STATUS.OPEN, STATUS.LOCKED, STATUS.PENDING]]], { limit: 200 })).map((d) => d.data);
  let matches = await load();

  // תיקון / חישוב עונה שהתחילו ולא הסתיימו
  for (const j of await store.query('predJobs', [['state', 'EQUAL', 'todo'], ['type', 'IN', ['rescore', 'rebuild', 'names']]], { limit: 20 })) await guard('job', j.id, () => runJob(store, j, settings, now));
  for (const m of matches.filter((x) => x.status === STATUS.OPEN && Date.parse(x.lockAt) <= Date.parse(now))) await guard('lock', m.id, () => lockMatch(store, m.id, { now }));
  for (const id of duePublish(matches, now)) await guard('publish', id, () => scoreMatch(store, id, { now, by: 'cron', settings }));
  matches = await load();
  if (settings.autoOpen !== false) { await guard('open', 'next', () => autoOpen(store, matches, now)); matches = await load(); }
  for (const m of matches.filter((x) => x.status === STATUS.OPEN && Date.parse(x.lockAt) > Date.parse(now))) await guard('opened', m.id, () => openedWave(store, deps, m, settings, now));
  for (const m of matches.filter((x) => x.status === STATUS.OPEN && Date.parse(x.lockAt) > Date.parse(now))) await guard('crowd', m.id, () => liveCrowd(store, m, { now })); // §965
  // §910: התזכורת לפי מה שנסגר קודם - הניחוש או חידון המכביסטים של אותו משחק
  // §934 (רמי): שום פוש אוטומטי של הליגה, אלא אם settings.autoPush דלוק. חסר = כבוי
  if (settings.autoPush === true) for (const m of matches.filter((x) => x.status === STATUS.OPEN && Date.parse(now) < Date.parse(x.lockAt) - 10 * 60000)) {
    const qz = await openQuizOf(store, m, now);
    if (Date.parse(now) >= remindTime(m, qz)) await guard('remind', m.id, () => reminderWave(store, deps, m, settings, now, qz));
  }
  for (const id of GUESS_REVEAL_IDS) await guard('reveal', id, () => revealRoundGuesses(store, id)); // §966 - אחרי הפעם הראשונה: קריאה אחת ודילוג
  await guard('places', settings.seasonId, () => backfillPlaces(store, settings.seasonId, { now, settings })); // §969 - פעם אחת לעונה, אחר כך קריאה אחת ודילוג
  for (const j of await store.query('predJobs', [['state', 'EQUAL', 'todo'], ['type', 'EQUAL', 'results']], { limit: 5 })) await guard('results', j.id, () => resultsWave(store, deps, j, settings, now));
  for (const id of overdueResults(matches, now)) await guard('overdue', id, async () => {
    if (!await store.createOnce(`predJobs/overdue_${id}`, { type: 'overdue', matchId: id, state: 'done', at: now })) return null;
    const m = matches.find((x) => x.id === id);
    await deps.alertAdmins({ title: `חסרה תוצאה: מכבי נגד ${m.opponent}`, line: 'המשחק נגמר והתוצאה עוד לא הוזנה. בלי תוצאה הניקוד לא מתפרסם.', rows: [['משחק', `מכבי נגד ${m.opponent}`], ['שעת פתיחה', ilTime(m.kickoff)]] });
    return id;
  });
  return log;
}

// עבודה שנשמרה לפני שהתחילה: תיקון רשמי / חישוב עונה. נפלה באמצע - ה-cron ממשיך אותה.
export async function runJob(store, j, settings, now) {
  const d = j.data;
  const r = d.type === 'names' ? await scrubName(store, settings.seasonId, d.key, { now }) : d.type === 'rescore'
    ? await scoreMatch(store, d.matchId, { now, by: d.by, result: d.result ? JSON.parse(d.result) : null, reason: d.reason, settings })
    : await rebuildSeason(store, d.seasonId, { now, by: d.by, reason: d.reason, matchId: d.matchId, settings });
  if (r.busy) return r; // נשאר todo, ההרצה הבאה תיקח
  await store.commit([{ path: j.path, data: { state: 'done', doneAt: now }, merge: true }]);
  return r;
}
