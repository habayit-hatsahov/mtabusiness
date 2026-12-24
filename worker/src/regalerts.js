// ══ §1005 — התראה למנהל על תקלות בהרשמה ═════════════════════════════════════════════════════
// רמי (23.12): "האם אפשר לבנות לי מנגנון כאשר יש שגיאה כזאת בהרשמה? כרגע זה רק מחברים שמתריעים לי".
// §1003 נרשם ביומן (INIT_TIMEOUT) ואיש לא ידע עד שחבר שלח סרטון. כל 10 דק' (מה-cron) קוראים רק את
// האירועים החדשים, ואם יש תקלה **אצלנו** - פוש ומייל למנהלים (alertAdmins, כמו §672).
//
// שני סוגים:
//   1. תקלה שנרשמה - classify(): מפתח, הסבר, ומכמה אנשים שונים (min) מתריעים.
//      טעות של הנרשם (ביטול, כבר רשום, אין קליטה, שדה חסר) היא לא תקלה, ולא מתריעים עליה.
//   2. שקט - הרבה פתחו את הטופס ואף אחד לא נרשם. תופס גם תקלה שלא רושמת כלום.
//      הסף נבדק על 9-23.12: אפס התראות שווא.
// בלי הצפה: אותה תקלה - פעם אחת, שוב אם מספר האנשים גדל פי 3, ואחרת רק אחרי יממה. בלילה מחכים ל-8:00.
// הרשמת עסק שלא נשמרה מתריעה כבר ב-bizregfail.js (§548), ולכן formError של bizForm לא נספר כאן.
// §1026 - סופרים טלפונים ולא ביקורים. רמי קיבל "13 אנשים" שהיו 9 טלפונים: מי שסוגר ופותח את האפליקציה הוא ביקור חדש.
// הטלפון מגיע מאירוע regDiag|d_… של אותו ביקור (§783). אין כזה - הביקור נספר לבדו, כמו קודם.
// המצב: opsAlerts/reg - שרת בלבד (בלי חוק ב-firestore.rules = חסום לכולם).
import { firestoreGetDoc, firestorePatch, firestoreStructured } from './firestore.js';
import { alertAdmins } from './bizfix.js';

const DAY = 24 * 3600 * 1000, HOUR = 3600 * 1000;
const PAGE = 500, MAX_PAGES = 6, MAX_KEEP = 1500;
const SETTLE_MS = 20 * 1000;            // אירוע שנכתב ממש עכשיו נקרא בסיבוב הבא
export const SILENCE = [{ ms: 3 * HOUR, opens: 8, text: 'ב-3 השעות האחרונות' }, { ms: DAY, opens: 8, text: 'ביממה האחרונה' }];

const T = (key, what, min = 1) => ({ key, what, min });

// אירוע → תקלה אצלנו, או null
export function classify({ type, blockId = '', channel = '' }) {
  const c = String(channel || ''), form = blockId === 'bizForm' ? 'biz' : 'fan';
  const [head, a = ''] = c.split(':');
  if (type === 'formError') {
    if (blockId !== 'fanRegister' || c === 'already_registered' || c === 'offline') return null;
    if (head === 'pu') return T('fan:photo', 'תמונת האימות לא עלתה', 2);
    return T('fan:submit:' + c.slice(0, 30), 'לחצו "שלח" וההרשמה לא נקלטה');
  }
  if (type !== 'formStep' || !['fanRegister', 'bizForm', 'directLogin'].includes(blockId)) return null;
  if (head === 'gsNativeFail') {
    if (a === 'canceled' || a === 'no_account') return null;
    if (a === 'timeout') return T(form + ':google:timeout', 'חלון Google נפתח ולא חזרה תשובה', 3);
    return T(form + ':google:' + a, 'כפתור Google לא עובד באפליקציה');
  }
  if (head === 'gsBlocked') return T(form + ':google:blocked', 'כפתור Google לא מופיע בדפדפן', 3);
  if (head === 'asNativeFail') return a === 'canceled' ? null : T(form + ':apple:' + a, 'כפתור Apple לא עובד באפליקציה', 2);
  if (head === 'asBlocked') return T(form + ':apple:blocked', 'כפתור Apple לא מופיע', 3);
  if (head === 'hiddenInvalid') return T(form + ':hidden', 'לחצו "שלח" ולא קרה כלום: חסר שדה שלא רואים אותו');
  if (head === 'jsErr') return T(form + ':js:' + c.slice(6, 46), 'שגיאה בקוד של טופס ההרשמה', 2);
  if (head === 'moduleDead') return T(form + ':dead', 'טופס ההרשמה נפתח ולא סיים להיטען', 3);
  if (head === 'queued') return T('fan:queued', 'ההרשמה נשמרה בטלפון ולא הגיעה לשרת', 3);
  if (blockId === 'directLogin' && a === 'net') return T('fan:login:net', 'השרת לא ענה אחרי בחירת חשבון', 3);
  return null;
}

const ilHour = (now) => +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', hourCycle: 'h23' }).format(now);
const ilTime = (at) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }).format(at);
const DEV = /^regDiag\|(d_[a-z0-9]{12})$/;
const uniq = (list, dev) => new Set(list.map(([sid]) => dev[sid] || sid)).size;
const people = (n) => (n === 1 ? 'אדם אחד' : n + ' אנשים');

// האירועים שאחרי since ועד until, מהחדש לישן (האינדקס הקיים: type + createdAt יורד)
async function readEvents(env, t, since, until) {
  const out = []; let to = until;
  for (let p = 0; p < MAX_PAGES; p++) {
    const f = (fieldPath, op, value) => ({ fieldFilter: { field: { fieldPath }, op, value } });
    const rows = await firestoreStructured(env, t, {
      from: [{ collectionId: 'events' }],
      select: { fields: ['type', 'blockId', 'channel', 'sessionId', 'createdAt'].map((fieldPath) => ({ fieldPath })) },
      where: { compositeFilter: { op: 'AND', filters: [
        f('type', 'IN', { arrayValue: { values: ['formOpen', 'formStep', 'formError', 'formSubmit'].map((stringValue) => ({ stringValue })) } }),
        f('createdAt', 'GREATER_THAN', { timestampValue: new Date(since).toISOString() }),
        f('createdAt', 'LESS_THAN_OR_EQUAL', { timestampValue: new Date(to).toISOString() }),
      ] } },
      orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }], limit: PAGE,
    });
    out.push(...rows.map((r) => ({ ...r.fields, id: r.id, at: Date.parse(r.fields.createdAt) })));
    if (rows.length < PAGE) break;
    to = out[out.length - 1].at;
  }
  return [...new Map(out.map((e) => [e.id, e])).values()];
}

// "אפליקציה, אנדרואיד" - מאירוע visit של אותו ביקור. כשל = בלי הפרט הזה.
async function whereFrom(env, t, sessions) {
  const seen = {};
  const S = { app: 'אפליקציה', pwa: 'קיצור דרך', web: 'דפדפן' }, O = { android: 'אנדרואיד', ios: 'אייפון', desktop: 'מחשב' };
  for (const sid of sessions.slice(0, 3)) {
    try {
      const rows = await firestoreStructured(env, t, { from: [{ collectionId: 'events' }], where: { fieldFilter: { field: { fieldPath: 'sessionId' }, op: 'EQUAL', value: { stringValue: sid } } }, limit: 60 });
      const v = rows.map((r) => r.fields).find((f) => f.type === 'visit' && f.channel);
      if (v) { const [s, o] = v.channel.split(':'); const k = [S[s] || s, O[o] || o].filter(Boolean).join(', '); seen[k] = 1; }
    } catch (e) { console.error('regAlerts visit lookup failed', String(e)); }
  }
  return Object.keys(seen).join(' · ');
}

export async function runRegAlerts(env, accessToken, now = Date.now(), send = alertAdmins) {
  const doc = await firestoreGetDoc(env, accessToken, 'opsAlerts/reg');
  let st = {};
  try { st = JSON.parse((doc && doc.fields.state) || '{}'); } catch (e) { console.error('regAlerts state broken', String(e)); }
  const until = now - SETTLE_MS;
  // הפעלה ראשונה מתחילה מעכשיו: לא מתריעים על תקלות ישנות שכבר טופלו. אחרי השבתה - עד יממה אחורה.
  const since = st.until ? Math.max(st.until, now - DAY) : until;
  const S = { until, started: st.started || now, opens: st.opens || [], submits: st.submits || [], issues: st.issues || {}, silent: st.silent || 0, dev: st.dev || {} };

  for (const e of since < until ? await readEvents(env, accessToken, since, until) : []) {
    const hit = [e.sessionId || '?', e.at];
    const d = DEV.exec(e.blockId || '');
    if (d && e.sessionId) S.dev[e.sessionId] = d[1];
    if (e.type === 'formOpen' && e.blockId === 'joinModal') S.opens.push(hit);
    if (e.type === 'formSubmit' && e.blockId === 'fanRegister') S.submits.push(hit);
    const c = classify(e);
    if (!c) continue;
    const i = (S.issues[c.key] = S.issues[c.key] || { hits: [], alertedAt: 0, alertedN: 0 });
    Object.assign(i, { what: c.what, min: c.min, code: e.channel, biz: e.blockId === 'bizForm' });
    i.hits.push(hit);
  }
  const keep = (l) => l.filter(([, at]) => at > now - DAY).slice(-MAX_KEEP);
  S.opens = keep(S.opens); S.submits = keep(S.submits);
  for (const [k, i] of Object.entries(S.issues)) { i.hits = keep(i.hits); if (!i.hits.length && i.alertedAt < now - DAY) delete S.issues[k]; }

  // נשמר טלפון רק לביקורים מהיממה האחרונה, גם אם עוד לא פתחו את הטופס: ההתראה רצה כל 10 דק' והפתיחה יכולה להגיע בסיבוב הבא
  const sids = Object.keys(S.dev);
  if (sids.length > MAX_KEEP) {
    const used = new Set([S.opens, S.submits, ...Object.values(S.issues).map((i) => i.hits)].flat().map((h) => h[0]));
    const keepSid = new Set([...sids.filter((s) => used.has(s)), ...sids.slice(-MAX_KEEP / 2)]);
    for (const s of sids) if (!keepSid.has(s)) delete S.dev[s];
  }

  const due = [];
  for (const i of Object.values(S.issues)) {
    const n = uniq(i.hits, S.dev);
    const fresh = i.alertedAt < now - DAY && i.hits.some(([, at]) => at > i.alertedAt);
    const grew = i.alertedAt >= now - DAY && n >= i.alertedN * 3;
    if (n >= i.min && (fresh || grew)) due.push([i, n]);
  }
  let silence = null;
  if (S.silent < now - DAY) silence = SILENCE.find((w) => {
    if (S.started > now - w.ms) return false;    // עוד לא נאסף חלון שלם
    const inWin = (l) => uniq(l.filter(([, at]) => at > now - w.ms), S.dev);
    return inWin(S.opens) >= w.opens && inWin(S.submits) === 0;
  }) || null;

  const h = ilHour(now), awake = h >= 8 && h < 23;
  let sent = 0;
  if (awake && (due.length || silence)) {
    const rows = [];
    if (silence) {
      const n = uniq(S.opens.filter(([, at]) => at > now - silence.ms), S.dev);
      rows.push(['מה קורה', `${n} אנשים פתחו את טופס ההרשמה ${silence.text}, ואף אחד לא נרשם`]);
    }
    for (const [i, n] of due) {
      rows.push([i.biz ? 'הרשמת עסק' : 'הרשמת אוהד', i.what], ['כמה', people(n) + ' ביממה האחרונה'],
        ['פעם אחרונה', ilTime(Math.max(...i.hits.map((x) => x[1])))],
        ['מאיפה', await whereFrom(env, accessToken, [...new Set(i.hits.map((x) => x[0]))].reverse())], ['קוד לתיקון', i.code]);
    }
    const line = silence ? rows[0][1] : `${due[0][0].what} (${people(due[0][1])})` + (due.length > 1 ? ` ועוד ${due.length - 1}` : '');
    const r = await send(env, accessToken, { title: '⚠️ תקלה בהרשמה', line, rows });
    // לא יצא כלום → לא מסמנים, והסיבוב הבא ינסה שוב
    if (r.email === 'sent' || r.push > 0) {
      for (const [i, n] of due) { i.alertedAt = now; i.alertedN = n; }
      if (silence) S.silent = now;
      sent = due.length + (silence ? 1 : 0);
    }
  }
  await firestorePatch(env, accessToken, 'opsAlerts/reg', { state: JSON.stringify(S), updatedAt: new Date(now) });
  return { due: due.length, silence: !!silence, sent };
}
