// ══ §699 — מרכז הנתונים · לשונית "אפליקציה ושימוש" ═══════════════════════════════════════════════
// קובץ נפרד מ-admin-dashboard.html בכוונה: הקובץ הגדול נערך במקביל בכמה סשנים, וכאן כל המסך חי
// במקום אחד. admin-dashboard מייבא אותו בפעם הראשונה שנכנסים ללשונית (import דינמי), ומעביר
// ctx עם ה-db, פונקציות Firestore ושני המערכים שכבר טעונים אצלו (MOCK_FANS / MOCK_BUSINESSES).
//
// מקורות (בלי לטעון ~52,000 אירועים כמו המסך הישן):
//   • usageDaily/{יום}   - סיכום יומי מהוורקר (usage-agg.js), יום שהסתיים = מסמך אחד.
//   • אירועי היום        - נטענים חי (8 סוגים, היום בלבד) ומסוכמים באותה פונקציה בדיוק.
//                          §717 - כך גם יום שהסתיים ועוד אין לו סיכום (הוורקר רץ רק ב-05:17).
//   • רשומות חברים ועסקים - מה שמרכז הניהול כבר מחזיק בזיכרון (בלי קריאות נוספות).
// הדמו המאושר: app-usage-demo.html (§640ח-§640י).
import { aggregateUsageDay, USAGE_TYPES, FAN_STEPS, BIZ_STEPS } from './usage-agg.js?v=839';
import { ilDayKey, ilDayRange } from './platform-agg.js?v=829';

const LAUNCH = '2026-10-26';
const MEASURE_FROM = '2026-10-11';
const PUSH_FROM = '2026-10-20';
let C = null;                       // ctx מ-admin-dashboard
let D = null;                       // { days: {key: agg}, today: key, loadedAt }
let loading = false, loadErr = '';
const S = { per: 'today', from: '', to: '', tile: 'ent', table: false, rq: { mode: 'mem', grp: 'all', from: '', to: '', cmp: 'prev', cf: '', ct: '' }, trendK: 'act' };

// ── עזרים ──────────────────────────────────────────────────────────────────────────────────
const f = n => (Number(n) || 0).toLocaleString('he-IL');
const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '-';
const W = (a, b) => (b ? Math.max(a ? 1 : 0, a / b * 100) : 0).toFixed(1);
const esc = s => C && C.esc ? C.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inf = t => `<i class="yzu-inf" tabindex="0">!<span class="yzu-tt">${t}</span></i>`;
const hb = (l, n, max, cls = '') => `<div class="yzu-hb"><span>${l}</span><div class="yzu-tr"><i class="${cls}" style="width:${W(n, max)}%"></i></div><b>${f(n)}</b></div>`;
// ⚡ ilDayKey/ilDayRange בונים Intl.DateTimeFormat בכל קריאה - אלפי קריאות לציור = 4 שניות לכל לחיצה.
// כאן: פורמטר אחד, ומטמון לכל יום / תאריך.
const IL_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' });
const DK = new Map();
const dk = d => { if (!d) return ''; const t = d instanceof Date ? d.getTime() : new Date(d).getTime(); let k = DK.get(t); if (k === undefined) { k = IL_FMT.format(t); DK.set(t, k); } return k; };
const START = new Map();
const dayStart = key => { let s = START.get(key); if (s === undefined) { s = ilDayRange(key)[0].getTime(); START.set(key, s); } return s; };
const addDays = (key, n) => dk(new Date(dayStart(key) + (n * 24 + 12) * 3600e3));
const dayDiff = (k1, k2) => Math.round((dayStart(k2) - dayStart(k1)) / 864e5);
const dayList = (a, b) => { const out = []; for (let k = a; k <= b; k = addDays(k, 1)) out.push(k); return out; };
const short = k => { const [, m, d] = k.split('-'); return (+d) + '.' + (+m); };
const by = (a, fn) => { const o = {}; a.forEach(x => { const k = fn(x); o[k] = (o[k] || 0) + 1; }); return o; };

const SRC = {
  dl: 'כל טלפון מקבל מספר זיהוי בפעם הראשונה שהוא פותח את האפליקציה. "הורדה" = הפעם הראשונה שטלפון פתח אותה. זה לא המספר מחנויות האפליקציות; מי שמחק והתקין מחדש נספר שוב.',
  reg: 'מרשומת החבר - התאריך שבו שלח את טופס ההרשמה. כל אדם פעם אחת, מהאפליקציה או מהאתר, אוהדים ובעלי עסקים.',
  ap: 'מרשומת החבר - התאריך שבו אישרת אותו. כולל מי שנרשם בימים קודמים.',
  rej: 'מרשומת החבר - התאריך שבו נדחה. רק מי שעדיין במצב "נדחה"; מי שתיקן ואושר כבר לא נספר.',
  first: 'חבר מאושר שזה היום הראשון שבו נכנס לאפליקציה או לאתר אחרי שאושר.',
  ret: 'חבר מאושר שנכנס ביום הזה, וכבר נכנס גם ביום קודם (אחרי האישור). ותיקים כלולים.',
  actMem: 'חבר מאושר ומחובר שנכנס לאפליקציה או לאתר, גם אם פתח ישר הודעה מתוך התראה. כל אדם פעם אחת. אותה ספירה כמו בכרטיס "כניסות".',
  retMem: 'חבר מאושר שנכנס בתקופה וזה לא היום הראשון שלו: נכנס גם לפניה, או ביומיים שונים בתוכה. ותיקים כלולים. נמדד מ-11.10.',
  act: 'כמה טלפונים שונים פתחו את האפליקציה בתקופה - כולל מי שעוד לא נרשם.',
  members: 'כל רשומות החברים מאז שהאתר נפתח, בלי מנהלים. "ותיקים" = נרשמו לפני ההשקה (26.10). "פתחו את האפליקציה" = נכנסו לפחות פעם אחת מהאפליקציה (נמדד מ-11.10).',
  dlAll: 'כל הטלפונים שפתחו את האפליקציה מאז שהמדידה התחילה (11.10), בלי טלפונים של מנהלים. לכל טלפון - האם נשלח ממנו טופס, האם נכנסו ממנו לחשבון קיים, או אף אחד מהשניים.',
  biz: 'כל העסקים מאז שהאתר נפתח, לפי המצב שלהם. "בעלי עסקים באפליקציה" = בעל העסק נכנס לפחות פעם אחת מהאפליקציה.',
  fun: 'שלב 1 נספר לפי טלפונים (עוד אין שם). מהשלב השני - לפי אנשים, מרשומת החבר: מתי נרשם, האם אושר, והאם נכנס אחרי האישור.',
  st: 'מרשומת החבר: מצב (ממתין / אושר / נדחה), איך נרשם (קוד / Google / Apple), מאיזה טלפון, ומתי נכנס. כל אדם נספר במצב אחד.',
  regdrop: 'הטופס מדווח על כל שלב שעוברים בו. לכל טלפון שפתח טופס בתקופה ולא שלח - השלב האחרון שהגיע אליו.',
  ent: 'חברים = חבר מאושר ומחובר שפתח את האפליקציה (או את האתר), גם אם נכנס ישר להודעה מתוך התראה. כל אדם פעם אחת ביום. "בפעם הראשונה" = היום הראשון שלו אחרי האישור (נמדד מ-11.10). מסך ההרשמה = טלפונים בלי חשבון שפתחו את האפליקציה. דף הנחיתה = האתר בדפדפן, לפני שהורידו.',
  ret2: 'לכל חבר - באילו ימים נכנס (אחרי האישור, מהאפליקציה או מהאתר). לכל טלפון - באילו ימים פתח את האפליקציה. נמדד מ-11.10.',
  push: 'חבר שהאפליקציה שמרה אצלו אישור לשלוח לו התראות. מחושב מתוך החברים המאושרים שנכנסו לאפליקציה מ-20.10.',
  use: 'בזמן שהמסך פתוח, האפליקציה מדווחת כשעוברים 30 שניות, 2, 5, 15 ו-30 דקות. כך יודעים כמה זמן נמשך כל ביקור.',
  loy: 'חבר פעיל = חבר מאושר שנכנס לפחות פעם אחת ב-7 (או 30) הימים המלאים האחרונים, בלי היום. האחוז הוא מתוך כל החברים שהיו מאושרים באותו תאריך, כולל מי שעוד לא נכנס אף פעם. נמדד מ-11.10.',
  coh: 'חברים שנרשמו מההשקה, מחולקים לפי השבוע שבו נרשמו. לכל חבר סופרים מהיום הראשון שבו נכנס: האם נכנס שוב ב-7 הימים שאחריו, ב-7 הימים הבאים וכן הלאה.',
  trend: 'אותם מקורות כמו בשורת "מה קרה" למעלה - לפי יום.',
  land: 'דף הנחיתה מדווח על כל כניסה אליו ועל כל לחיצה על כפתור חנות. "מאיפה הגיעו" - לפי סימון בסוף הקישור (למשל ?src=ig).',
  dlday: 'כל טופס הרשמה יודע מאיזה טלפון נשלח, ולכל טלפון ידוע היום שבו פתח את האפליקציה בפעם הראשונה. משווים בין שני התאריכים.',
  more: 'הכרטיסים של המסך הקודם - אותו מקור כמו קודם.',
};

// ── טעינה ──────────────────────────────────────────────────────────────────────────────────
// §717 - אילו ימים לחשב חי מהאירועים: היום, וכל יום מ-3 האחרונים שאין לו סיכום (כמו FILL_BACK_DAYS בוורקר).
const liveKeys = (days, today, from) => { const out = [today]; for (let i = 1; i <= 3; i++) { const k = addDays(today, -i); if (k >= from && !days[k]) out.push(k); } return out; };
const liveNote = keys => { const past = keys.filter(k => k !== D.today); return past.length ? ` · ${past.map(short).join(', ')} חושב עכשיו מהאירועים (הסיכום הלילי רץ ב-05:17)` : ''; };
export function init(ctx) { C = ctx; }
export function isLoaded() { return !!D; }
export async function load(force) {
  if (loading || (D && !force)) return;
  loading = true; loadErr = '';
  try {
    const { db, fs } = C;
    const snap = await fs.getDocs(fs.collection(db, 'usageDaily'));
    const days = {};
    snap.docs.forEach(d => { days[d.id] = d.data(); });
    const today = ilDayKey(new Date());
    // היום החי - 8 סוגים (האינדקס הקיים: type + createdAt יורד)
    // §717 - יום שהסתיים ועוד אין לו סיכום (הוורקר רץ ב-05:17) מחושב כאן באותה דרך. עד עכשיו בין חצות ל-05:17 "אתמול" הוצג כאפסים.
    const admins = (C.fans() || []).filter(m => m.isAdmin === true).map(m => m.id);
    const live = liveKeys(days, today, MEASURE_FROM), capped = [];
    let todayEvents = 0;
    await Promise.all(live.map(async key => {
      const [start, end] = ilDayRange(key), evs = [];
      await Promise.all(USAGE_TYPES.map(async ty => {
        const q = fs.query(fs.collection(db, 'events'), fs.where('type', '==', ty), fs.where('createdAt', '>=', start), fs.where('createdAt', '<', end), fs.orderBy('createdAt', 'desc'), fs.limit(10000));   // 10,000 = התקרה של Firestore לשאילתה
        const s = await fs.getDocs(q);
        if (s.docs.length >= 10000 && !capped.includes(key)) capped.push(key);   // יום חריג כמו יום ההשקה - המספרים של אותו יום חלקיים, ונאמר על המסך
        s.docs.forEach(x => { const e = x.data(); evs.push({ type: e.type, path: e.path, blockId: e.blockId, memberId: e.memberId, sessionId: e.sessionId, device: e.device, channel: e.channel }); });
      }));
      days[key] = aggregateUsageDay(evs, admins);
      if (key === today) todayEvents = evs.length;
    }));
    D = { days, today, loadedAt: new Date(), todayEvents, capped, live };
    if (!S.from) { S.from = LAUNCH; S.to = today; }
    if (!S.rq.from) { S.rq.from = addDays(today, -7); S.rq.to = addDays(today, -1); }   // §840 - 7 ימים מלאים, בלי היום
  } catch (e) { console.error(e); loadErr = e.message || String(e); }
  finally { loading = false; C.rerender(); }
}

// ── חישוב ──────────────────────────────────────────────────────────────────────────────────
// כל השאלות שחוצות ימים נענות כאן, מאיחוד הימים. נבנה פעם אחת לכל טעינה (cache לפי loadedAt+מספר חברים).
let X = null, Xkey = '';
function base() {
  const fans = (C.fans() || []).filter(m => m.isAdmin !== true);
  const key = D.loadedAt.getTime() + ':' + fans.length;
  if (X && Xkey === key) return X;
  const keys = Object.keys(D.days).filter(k => k >= MEASURE_FROM).sort();
  const linkFirst = {};   // §840 - היום הראשון שבו הטלפון נרשם / נכנס לחשבון
  const devFirst = {}, devDays = {}, devMem = {}, subDev = new Set(), loginDev = new Set(), subByMem = {}, memDev = {}, far = {}, memActDays = {};
  for (const k of keys) {
    const a = D.days[k] || {};
    (a.appFirst || []).forEach(d => { if (!devFirst[d]) devFirst[d] = k; });
    (a.appActive || []).forEach(d => { (devDays[d] || (devDays[d] = new Set())).add(k); if (!devFirst[d]) devFirst[d] = k; });
    Object.entries(a.devMem || {}).forEach(([d, m]) => { devMem[d] = m; if (!memDev[m]) memDev[m] = d; });
    [...(a.submitDevs || []), ...(a.loginDevs || []), ...Object.keys(a.devMem || {})].forEach(d => { if (!linkFirst[d]) linkFirst[d] = k; });
    (a.submitDevs || []).forEach(d => subDev.add(d));
    (a.loginDevs || []).forEach(d => loginDev.add(d));
    Object.entries(a.submits || {}).forEach(([m, d]) => { if (d && !subByMem[m]) subByMem[m] = d; });
    Object.entries(a.far || {}).forEach(([d, v]) => {
      const cur = far[d];
      if (!cur || (cur[0] === 'b' && v[0] === 'f')) { far[d] = v; return; }
      if (cur[0] !== v[0]) return;
      const order = v[0] === 'f' ? FAN_STEPS : BIZ_STEPS;
      if (order.indexOf(v.slice(2)) > order.indexOf(cur.slice(2))) far[d] = v;
    });
    (a.memHome || []).forEach(m => (memActDays[m] || (memActDays[m] = new Set())).add(k));
  }
  // ביקור שנרשם לפני הכניסה לחשבון (מסך הפתיחה) לא נושא memberId - משייכים את ימי הטלפון לחבר שלו
  for (const k of keys) ((D.days[k] || {}).homeDevs || []).forEach(d => { const m = devMem[d]; if (m) (memActDays[m] || (memActDays[m] = new Set())).add(k); });
  // §840 - מי שפותח התראה נכנס ישר להודעה (profile.html) ולא עובר בדף הבית - כ-20 חברים ביום לא נספרו.
  // אחרי שחבר הגיע לדף הבית פעם אחת, כל פתיחה שלו כשהוא מחובר (memActive) היא כניסה. לפני כן - לא ("אושר ולא נכנס" לא משתנה).
  const homeFirst = {}; for (const [m, s] of Object.entries(memActDays)) homeFirst[m] = [...s].sort()[0];
  for (const k of keys) ((D.days[k] || {}).memActive || []).forEach(m => { if (homeFirst[m] && k >= homeFirst[m]) memActDays[m].add(k); });
  const byId = new Map(fans.map(m => [m.id, m]));
  // ימי פעילות של חבר - רק אחרי האישור, מכל מקום; + יום הכניסה האחרונה מהרשומה
  const memDays = {};
  for (const m of fans) {
    if (m.status !== 'approved') continue;
    const apk = m.approvedAt ? dk(m.approvedAt) : '';
    const s = new Set([...(memActDays[m.id] || [])].filter(k => !apk || k >= apk));
    const ls = m.lastSeenAt ? dk(m.lastSeenAt) : '';
    if (ls && ls >= MEASURE_FROM && (!m.approvedAt || m.lastSeenAt >= m.approvedAt)) s.add(ls);
    if (s.size) memDays[m.id] = s;
  }
  const appMem = new Set(Object.values(devMem));
  const isVet = m => !m.registeredAtKnown || dk(m.registeredAt) < LAUNCH;
  const devClass = d => subDev.has(d) ? 'sub' : (devMem[d] || loginDev.has(d)) ? 'login' : 'none';
  const memDlDay = m => { const d = subByMem[m.id] || memDev[m.id]; return d ? devFirst[d] || '' : ''; };
  X = { linkFirst, fans, byId, keys, devFirst, devDays, devMem, subDev, loginDev, subByMem, memDev, far, memDays, appMem, isVet, devClass, memDlDay };
  Xkey = key;
  return X;
}

function range() {
  const t = D.today;
  if (S.per === 'today') return [t, t];
  if (S.per === 'yest') { const y = addDays(t, -1); return [y, y]; }
  if (S.per === '7') return [addDays(t, -6), t];
  if (S.per === '30') return [addDays(t, -29), t];
  if (S.per === 'launch') return [LAUNCH, t];
  if (S.per === 'all') return [firstDay(), t];   // §704 - מאז ומתמיד: מההרשמה הראשונה שנשמרה
  return [S.from || LAUNCH, S.to || t];
}
// §704 - "הכול": היום של ההרשמה הראשונה (רשומות החברים); הורדות ופעילות נמדדות רק מ-11.10
let FIRST = '';
function firstDay() { if (!FIRST) { FIRST = MEASURE_FROM; (C.fans() || []).forEach(m => { if (m.registeredAtKnown) { const k = dk(m.registeredAt); if (k < FIRST) FIRST = k; } }); } return FIRST; }
const rangeLabel = ([a, b]) => a === b ? (a === D.today ? 'היום' : a === addDays(D.today, -1) ? 'אתמול' : short(a)) : `${short(a)}-${short(b)}`;

// מה קרה בטווח [a,b]
function period(a, b) {
  const x = base(), keys = dayList(a, b);
  const inR = k => k && k >= a && k <= b;
  const dl = Object.keys(x.devFirst).filter(d => inR(x.devFirst[d]));
  const cls = by(dl, x.devClass);
  const reg = x.fans.filter(m => m.registeredAtKnown && inR(dk(m.registeredAt)));
  const entered = m => m.status === 'approved' && x.memDays[m.id] && [...x.memDays[m.id]].length > 0;
  const rgSt = by(reg, m => m.status || 'pending');
  const rAp = reg.filter(m => m.status === 'approved'), rEnt = rAp.filter(entered);
  const dlw = [0, 0, 0, 0, 0];   // אותו יום / יום לפני / 2-3 / 4+ / לא ידוע
  reg.forEach(m => { const d = x.memDlDay(m); if (!d) return dlw[4]++; const g = dayDiff(d, dk(m.registeredAt)); dlw[g <= 0 ? 0 : g === 1 ? 1 : g <= 3 ? 2 : 3]++; });
  const ap = x.fans.filter(m => m.approvedAt && inR(dk(m.approvedAt))).length;
  const rej = x.fans.filter(m => m.status === 'rejected' && m.rejectedAt && inR(dk(m.rejectedAt))).length;
  let first = 0, ret = 0, active = 0;
  for (const [id, s] of Object.entries(x.memDays)) {
    const ins = [...s].filter(inR); if (!ins.length) continue;
    active++;
    const firstEver = [...s].sort()[0];
    if (inR(firstEver)) { first++; if (ins.length > 1) ret++; } else ret++;
  }
  const act = new Set(); keys.forEach(k => ((D.days[k] || {}).appActive || []).forEach(d => act.add(d)));
  const methodOf = m => m.signupMethod === 'apple' ? 2 : m.signupMethod === 'google' ? 1 : 0;
  const meth = [0, 0, 0], os = [0, 0]; reg.forEach(m => { meth[methodOf(m)]++; if (m.signupOs === 'ios') os[0]++; else if (m.signupOs === 'android') os[1]++; });
  const missing = keys.filter(k => k >= MEASURE_FROM && !D.days[k]);   // לפני 11.10 אין מדידה - זה לא "חסר"
  return { a, b, dl: dl.length, dReg: cls.sub || 0, dLog: cls.login || 0, dNone: cls.none || 0, reg: reg.length, rgSt, rAp: rAp.length, rEnt: rEnt.length,
    rPend: rgSt.pending || 0, rRej: rgSt.rejected || 0, dlw, ap, rej, first, ret, active, act: act.size, meth, os, missing, regList: reg };
}

// ── תצוגה ──────────────────────────────────────────────────────────────────────────────────
const TILES = [
  ['ent', 'כניסות', 'בחירת תאריכים'],
  ['fun', 'מהורדה לכניסה', 'לפי התקופה'], ['regdrop', 'איפה נושרים בהרשמה', 'לפי התקופה'], ['st', 'איפה כל אחד עומד', 'מצב עכשיו'],
  ['ret', 'חזרות', 'בחירת תאריכים'], ['push', 'התראות (פוש)', 'מצב עכשיו'], ['use', 'כמה זמן נשארים', 'לפי התקופה'],
  ['loy', 'חברים פעילים', 'שבוע וחודש'], ['coh', 'חזרה לפי הצטרפות', 'לפי שבוע'],
  ['trend', 'לאורך זמן', 'לפי יום'], ['land', 'דף הנחיתה', 'לפי התקופה'], ['more', 'עוד במסך', 'כרטיסים קודמים'],
];
const SRCKEY = { ret: 'ret2' };
const STEP_HE = { open: 'פתחו ולא התחילו', identity: 'פרטים אישיים', birth: 'תאריך לידה', subscriber: 'שאלת המנוי', route: 'בחירת דרך האימות', proof: 'העלאת ההוכחה', submitTry: 'לחצו שליחה ונעצרו', start: 'שלב 1', step2: 'שלב 2', step3: 'שלב 3', step4: 'שלב 4', step5: 'שלב 5' };

export function html() {
  if (loadErr) return `<div class="yzu">${css()}<div class="yzu-box">הטעינה נכשלה: ${esc(loadErr)} · <button class="yzu-btn" onclick="yzuReload()">לנסות שוב</button></div></div>`;
  if (!D) return `<div class="yzu">${css()}<div class="yzu-box">טוען נתונים…</div></div>`;
  const R = range(), p = period(R[0], R[1]);
  const head = `<div class="yzu-top"><div class="yzu-pbar"><b>תקופה:</b>${[['today', 'היום'], ['yest', 'אתמול'], ['7', '7 ימים'], ['30', '30 ימים'], ['launch', 'מאז ההשקה'], ['all', 'הכול'], ['custom', 'בחירת תאריכים']].map(([k, l]) => `<button class="${S.per === k ? 'on' : ''}" onclick="yzuSet('per','${k}')" ${k === 'all' ? 'title="מאז ומתמיד - מההרשמה הראשונה. הורדות, כניסות וחזרות נמדדים מ-11.10"' : ''}>${l}</button>`).join('')}
      ${S.per === 'custom' ? `<span>מ-<input type="date" value="${S.from}" min="${MEASURE_FROM}" max="${D.today}" onchange="yzuSet('from',this.value)"> עד <input type="date" value="${S.to}" min="${MEASURE_FROM}" max="${D.today}" onchange="yzuSet('to',this.value)"></span>` : ''}</div>
    <div class="yzu-tools"><button class="yzu-btn ${S.table ? 'on' : ''}" onclick="yzuSet('table')">${S.table ? '◧ חזרה לתצוגה הרגילה' : '▦ תצוגת טבלה'}</button><button class="yzu-btn" onclick="yzuReload()" title="טוען מחדש את אירועי היום">↻ רענון</button>
      <span class="yzu-note">נטען ${D.loadedAt.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}${p.missing.length ? ` · ⚠️ חסר סיכום ל-${p.missing.map(short).join(', ')}` : ''}${liveNote(D.live)}${D.capped.length ? ` · ⚠️ ${D.capped.map(short).join(', ')} עבר 10,000 אירועים מאותו סוג - המספרים של אותו יום חלקיים` : ''}</span></div></div>`;
  if (S.table) return `<div class="yzu">${css()}${head}${tableView(p)}</div>`;
  return `<div class="yzu">${css()}<div class="yzu-ov">${overview()}</div>${head}<div class="yzu-day">${dayPanel(p)}</div>
    <div class="yzu-tiles">${TILES.map(([id, nm, u]) => `<button class="yzu-tile${S.tile === id ? ' on' : ''}" onclick="yzuSet('tile','${id}')"><div class="nm"><span>${nm}${inf(SRC[SRCKEY[id] || id])}</span><i>${u}</i></div>${tileBig(id, p)}</button>`).join('')}</div>
    <div class="yzu-det">${(DET[S.tile] || DET.fun)(p).replace('</h2>', inf(SRC[SRCKEY[S.tile] || S.tile]) + '</h2>')}</div></div>`;
}

function overview() {
  const x = base(), L = LAUNCH;
  const all = x.fans, st = by(all, m => m.status || 'pending');
  const ap = all.filter(m => m.status === 'approved');
  const neu = ap.filter(m => !x.isVet(m)), vet = ap.filter(m => x.isVet(m));
  const op = g => g.filter(m => x.appMem.has(m.id)).length;
  const devs = Object.keys(x.devDays), dc = by(devs, x.devClass);
  const vetDevs = devs.filter(d => x.devClass(d) === 'login' && x.byId.get(x.devMem[d]) && x.isVet(x.byId.get(x.devMem[d])));
  const vetPeople = new Set(vetDevs.map(d => x.devMem[d])).size;
  const vetSubPeople = new Set(devs.filter(d => x.devClass(d) === 'sub' && x.byId.get(x.devMem[d]) && x.isVet(x.byId.get(x.devMem[d]))).map(d => x.devMem[d])).size;
  const biz = (C.biz() || []), bst = by(biz, b => b.status || 'pending');
  const owners = new Map(); biz.forEach(b => { const o = b.ownerMemberId; if (!o) return; const c = owners.get(o); if (!c || b.registeredAt < c.registeredAt) owners.set(o, b); });
  const ow = [...owners].filter(([id]) => x.byId.has(id));
  const owOld = ow.filter(([, b]) => !b.registeredAtKnown || dk(b.registeredAt) < L), owNew = ow.filter(([, b]) => b.registeredAtKnown && dk(b.registeredAt) >= L);
  const owOp = g => g.filter(([id]) => x.appMem.has(id)).length;
  const bizNew = biz.filter(b => b.registeredAtKnown && dk(b.registeredAt) >= L), bnst = by(bizNew, b => b.status || 'pending');
  const bar = segs => { const t = segs.reduce((s, [n]) => s + n, 0) || 1; return '<div class="yzu-ovs">' + segs.map(([n, c]) => `<i style="width:${n / t * 100}%;background:${c}"></i>`).join('') + '</div>'; };
  // חדשים - נכנסו לדף הבית אחרי האישור (אותה הגדרה של "איפה כל אחד עומד"). ותיקים - פתחו את האפליקציה אי-פעם (מ-11.10)
  const nNeuOp = neu.filter(m => x.memDays[m.id]).length, nVetOp = op(vet);
  return `<div class="yzu-ovb"><h3><span>חברים - מאז פתיחת האתר${inf(SRC.members)}</span><b>${f(all.length)}</b></h3>
      ${bar([[st.approved || 0, 'var(--yzu-ok)'], [st.pending || 0, 'var(--yzu-acc)'], [st.rejected || 0, 'var(--yzu-bad)']])}
      <div class="yzu-ovr"><span style="--c:var(--yzu-ok)">מאושרים <b>${f(st.approved)}</b></span><span style="--c:var(--yzu-acc)">ממתינים <b>${f(st.pending)}</b></span><span style="--c:var(--yzu-bad)">נדחו <b>${f(st.rejected)}</b></span></div>
      <div class="yzu-ovn"><span class="eq"><b>${f(all.length)}</b> נרשמו אי-פעם = <b>${f(ap.length)}</b> מאושרים + <b>${f(all.length - ap.length)}</b> לא מאושרים (${f(st.pending)} ממתינים + ${f(st.rejected)} נדחו)</span>
        <table><tr><th>המאושרים</th><th class="n">כמה</th><th class="n">נכנסו לאפליקציה</th><th class="n">עוד לא</th></tr>
          <tr><td>נרשמו מההשקה</td><td class="n">${f(neu.length)}</td><td class="n">${f(nNeuOp)}</td><td class="n">${f(neu.length - nNeuOp)}</td></tr>
          <tr><td>ותיקים (נרשמו לפני ההשקה)</td><td class="n">${f(vet.length)}</td><td class="n">${f(nVetOp)}</td><td class="n">${f(vet.length - nVetOp)}</td></tr>
          <tr class="tot"><td>סה"כ</td><td class="n">${f(ap.length)}</td><td class="n">${f(nNeuOp + nVetOp)} (${pc(nNeuOp + nVetOp, ap.length)})</td><td class="n">${f(ap.length - nNeuOp - nVetOp)}</td></tr></table>
        <ul><li><b>${f(neu.length - nNeuOp)} החדשים</b> - נרשמו (ברוב המקרים מהאפליקציה), אושרו, ולא נכנסו מאז.</li>
          <li><b>${f(vet.length - nVetOp)} הוותיקים</b> - אין להם אף פתיחה של האפליקציה. כנראה עוד לא הורידו. (מי שהוריד ולא פתח - אין דרך לדעת.)</li></ul></div></div>
    <div class="yzu-ovb"><h3><span>הורדות - טלפונים שפתחו את האפליקציה${inf(SRC.dlAll)}</span><b>${f(devs.length)}</b></h3>
      ${bar([[dc.sub || 0, 'var(--yzu-ok)'], [dc.login || 0, 'var(--yzu-blue)'], [dc.none || 0, 'var(--yzu-bad)']])}
      <div class="yzu-ovr"><span style="--c:var(--yzu-ok)">נרשמו מהם <b>${f(dc.sub)}</b></span><span style="--c:var(--yzu-blue)">נכנסו לחשבון קיים <b>${f(dc.login)}</b></span><span style="--c:var(--yzu-bad)">לא נרשמו ולא נכנסו <b>${f(dc.none)}</b></span></div>
      <div class="yzu-ovn"><ul><li><b>נרשמו</b> - מהטלפון נשלח טופס הרשמה. כולל ${f(vetSubPeople)} ותיקים שנרשמו מהאפליקציה עצמה בשבוע שלפני ההשקה (20-25.10).</li>
        <li><b>נכנסו לחשבון קיים</b> - כבר היה חבר ולא היה צריך להירשם: ${f(vetDevs.length)} טלפונים של <b>${f(vetPeople)} ותיקים מתוך ${f(vet.length)}</b>, והשאר של חברים שנרשמו מטלפון אחר.</li>
        <li><b>לא נרשמו ולא נכנסו</b> - פתחו ויצאו בלי חשבון. אין לנו עליהם שם (מעקב "הורידו ולא נרשמו").</li></ul>
        יותר הורדות מחברים באפליקציה - כי יש טלפונים בלי חשבון, ממתינים ונדחים, שני טלפונים לאדם, והתקנה מחדש. המספר בחנויות שונה (סופר גם מי שלא פתח).</div></div>
    <div class="yzu-ovb"><h3><span>עסקים - מאז פתיחת האתר${inf(SRC.biz)}</span><b>${f(biz.length)}</b></h3>
      ${bar([[bst.approved || 0, 'var(--yzu-ok)'], [bst.pending || 0, 'var(--yzu-acc)'], [biz.length - (bst.approved || 0) - (bst.pending || 0), 'var(--yzu-bad)']])}
      <div class="yzu-ovr"><span style="--c:var(--yzu-ok)">מאושרים <b>${f(bst.approved)}</b></span><span style="--c:var(--yzu-acc)">ממתינים <b>${f(bst.pending)}</b></span>${biz.length - (bst.approved || 0) - (bst.pending || 0) ? `<span style="--c:var(--yzu-bad)">אחר <b>${f(biz.length - (bst.approved || 0) - (bst.pending || 0))}</b></span>` : ''}</div>
      <div class="yzu-ovn"><span class="eq"><b>${f(bizNew.length)}</b> נרשמו מההשקה = ${f(bnst.approved)} אושרו + ${f(bnst.pending)} ממתינים</span>
        <table><tr><th>בעלי העסקים</th><th class="n">כמה</th><th class="n">פתחו את האפליקציה</th><th class="n">עוד לא פתחו</th></tr>
          <tr><td>ותיקים (העסק לפני ההשקה)</td><td class="n">${f(owOld.length)}</td><td class="n">${f(owOp(owOld))}</td><td class="n">${f(owOld.length - owOp(owOld))}</td></tr>
          <tr><td>חדשים (העסק מההשקה)</td><td class="n">${f(owNew.length)}</td><td class="n">${f(owOp(owNew))}</td><td class="n">${f(owNew.length - owOp(owNew))}</td></tr>
          <tr class="tot"><td>סה"כ</td><td class="n">${f(ow.length)}</td><td class="n">${f(owOp(ow))}</td><td class="n">${f(ow.length - owOp(ow))}</td></tr></table>
        <span style="font-size:12px">כל בעל עסק פעם אחת, לפי העסק הראשון שלו. הרשימה עם וואטסאפ - במעקב "בעלי עסקים בלי האפליקציה".</span></div></div>`;
}

// §841 - "מה קרה": שתי שאלות בלבד. 1. כמה חברים נכנסו (חדשים + חוזרים = הסכום). 2. כמה חדשים הגיעו: דף הנחיתה, הורדות, הרשמות.
// כל השאר (אישורים, מתי הורידו, איך נרשמו, מכשירים) - בפירוט הסגור.
function dayPanel(p) {
  const x = base(), single = p.a === p.b, now = p.b === D.today, n = dayDiff(p.a, p.b) + 1, pa = addDays(p.a, -n), prev = pa >= MEASURE_FROM ? period(pa, addDays(p.a, -1)) : null;
  const l = landSum(p), pl = prev ? landSum(prev) : null, back = p.ret, past = p.dlw[1] + p.dlw[2] + p.dlw[3];
  // §843 - חץ מגמה. היום עוד לא נגמר: חץ רק אם כבר עברנו את אתמול, אחרת כל בוקר היה נראה כירידה
  const was = (v, c) => { if (!prev) return ''; const df = c - v, half = single && now && df < 0;
    return `<div class="yzu-was">${half || !df ? '' : `<b class="${df > 0 ? 'up' : 'dn'}">${df > 0 ? '▲' : '▼'} ${f(Math.abs(df))}</b> `}${single ? (now ? 'אתמול, כל היום' : 'ביום הקודם') : `${n} הימים שלפני`}: ${f(v)}${!df ? ' (אותו דבר)' : ''}</div>`; };
  // עמודות לפי יום: הימים שנבחרו; ביום בודד - השבוע שסביבו, והיום מסומן
  const ce = single ? [D.today, addDays(p.a, 3)].sort()[0] : p.b, cs = single ? addDays(ce, -6) : p.a, c0 = cs < MEASURE_FROM ? MEASURE_FROM : cs;
  const E = c0 <= ce ? entStats(c0, ce).per : [], dd = {}, rr = {}; E.forEach(r => { dd[r.k] = [0, 0]; rr[r.k] = [0, 0]; });
  for (const [d, k] of Object.entries(x.devFirst)) if (dd[k]) dd[k][x.devClass(d) === 'sub' ? 0 : 1]++;
  x.fans.forEach(m => { const k = m.registeredAtKnown && dk(m.registeredAt); if (!k || !rr[k]) return; const dl = x.memDlDay(m); rr[k][dl && dl < k ? 0 : 1]++; });
  const ch = (t, la, lb, get, sm) => E.length < 2 ? '' : `<div class="yzu-ch">${t ? `<b>${t}</b>` : ''}${dayBars(E.map(r => { const [a, b] = get(r); return { k: r.k, a, b, t: `${a} ${la}, ${b} ${lb}` }; }), null, { fn: 'yzuDay', sel: single ? p.a : '', sm })}${legend(la, lb)}</div>`;
  const kp = (t, src, n, sub, w, hl) => `<div class="kp${hl ? ' hl' : ''}"><small>${t}${inf(SRC[src])}</small><b>${f(n)}</b><div class="dt">${sub || '&nbsp;'}</div>${was(w, n)}</div>`;
  const av = single ? null : entStats(p.a < MEASURE_FROM ? MEASURE_FROM : p.a, p.b).avg;
  return `<h2>מה קרה - ${rangeLabel([p.a, p.b])}${single && now ? ' <small class="muted">(עד עכשיו)</small>' : ''}</h2>
  <div class="yzu-what">
    <div class="yzu-box"><h3>חברים שנכנסו לדף הבית</h3>
      <div class="yzu-kpis" style="grid-template-columns:repeat(3,1fr)">${kp('סה"כ חברים', 'actMem', p.active, av ? `${f(av.mem)} ביום בממוצע` : '', prev && prev.active, 1)}${kp('חדשים', 'first', p.first, 'נכנסו בפעם הראשונה', prev && prev.first)}${kp('חוזרים', 'retMem', back, single ? 'כבר נכנסו קודם' : 'נכנסו ביותר מיום אחד', prev && prev.ret)}</div>
      ${ch('', 'חדשים', 'חוזרים', r => [r.first, r.ret])}
      <p class="yzu-note">${single ? `${f(p.first)} חדשים + ${f(back)} חוזרים = ${f(p.active)}. כל אדם נספר פעם אחת ביום.` : 'כל אדם נספר פעם אחת בתקופה. מי שנכנס בפעם הראשונה וחזר ביום אחר נמצא גם ב"חדשים" וגם ב"חוזרים".'}</p></div>
    <div class="yzu-box"><h3>אנשים חדשים: דף הנחיתה, הורדות והרשמות</h3>
      <div class="yzu-kpis" style="grid-template-columns:repeat(3,1fr)">${kp('כניסות לדף הנחיתה', 'land', l.sessions, `${f(l.clickSessions)} לחצו להורדה`, pl && pl.sessions, 1)}${kp('הורדות', 'dl', p.dl, `${f(p.dReg)} נרשמו · ${f(p.dLog)} כבר חברים · ${f(p.dNone)} לא נרשמו`, prev && prev.dl)}${kp('הרשמות', 'reg', p.reg, `<b class="k">${f(past)} כבר הורידו לפני יום ההרשמה</b><br>${f(p.dlw[0])} הורידו ונרשמו באותו יום${p.dlw[4] ? `<br>${f(p.dlw[4])} לא ידוע מתי הורידו` : ''}`, prev && prev.reg)}</div>
      <div class="yzu-ch3">${ch('כניסות לדף הנחיתה', 'לחצו להורדה', 'לא לחצו', r => [r.clk, Math.max(0, r.land - r.clk)], 1)}${ch('הורדות', 'נרשמו', 'לא נרשמו', r => dd[r.k], 1)}${ch('הרשמות', 'הורידו קודם', 'באותו יום (או לא ידוע)', r => rr[r.k], 1)}</div>
      <p class="yzu-note">ההורדות וההרשמות הן של כולם, גם של מי שהגיע ישר לחנות בלי לעבור בדף הנחיתה. מהדפדפן לאפליקציה אי אפשר לזהות שזה אותו אדם, ולכן "מתוכם" נספר עד הלחיצה להורדה.</p></div>
  </div>
  <details class="yzu-more"${S.dayMore ? ' open' : ''} ontoggle="yzuDayMore(this.open)"><summary>פירוט: אישורים, מתי הורידו, איך נרשמו</summary>
    <div class="yzu-cols">
      <div class="yzu-box"><h3>מה עשית בתקופה</h3><div class="flow"><b>${f(p.ap)} אישרת</b>${inf(SRC.ap)} · <b>${f(p.rej)} דחית</b>${inf(SRC.rej)}</div><p class="yzu-note">כולל מי שנרשם לפני התקופה.</p>
        <div class="flow sep">${f(p.act)} טלפונים פתחו את האפליקציה, עם חשבון ובלי${inf(SRC.act)}</div></div>
      <div class="yzu-box"><h3>${f(p.reg)} שנרשמו - מתי הורידו ואיך נרשמו</h3>
        <div class="flow">${f(p.dlw[0])} באותו יום · ${f(p.dlw[1])} יום לפני · ${f(p.dlw[2])} 2-3 ימים לפני · ${f(p.dlw[3])} 4+ ימים לפני${p.dlw[4] ? ` · ${f(p.dlw[4])} לא ידוע` : ''}${inf(SRC.dlday)}</div>
        <div class="flow sep">קוד ${f(p.meth[0])} · Google ${f(p.meth[1])} · Apple ${f(p.meth[2])} &nbsp;|&nbsp; אייפון ${f(p.os[0])} · אנדרואיד ${f(p.os[1])}</div>
        <p class="yzu-note">${f(p.rAp)} אושרו (${f(p.rEnt)} מהם כבר נכנסו) · ${f(p.rPend)} ממתינים · ${f(p.rRej)} נדחו.</p></div>
    </div></details>`;
}

function tileBig(id, p) {
  const x = base(), s = (big, sm, pct) => `<div class="big">${big} <small>${sm}</small></div><div class="pct">${pct}</div>`;
  if (id === 'fun') return s(f(p.rEnt), 'נכנסו', `מתוך ${f(p.reg)} שנרשמו בתקופה`);
  if (id === 'regdrop') { const r = drop(p); return s(f(r.fan.stop + r.biz.stop), 'עצרו בטופס', `אוהדים ${f(r.fan.stop)} · עסקים ${f(r.biz.stop)}`); }
  if (id === 'st') { const r = statuses(); return s(f(r.total), 'נרשמו מההשקה', `5 מצבים · ${f(r.rows[4].n)} חזרו`); }
  if (id === 'ent') { const e = entStats(S.rq.from, S.rq.to); return s(f(e.avg.mem), e.one ? 'חברים' : 'חברים ביום', `${f(e.avg.ret)} חוזרים · ${f(e.avg.first)} בפעם הראשונה · ${rqLabel(S.rq.from, S.rq.to)}`); }
  if (id === 'ret') { const r = retStats(); return s(f(r.back), 'חוזרים', `${pc(r.back, r.act)} מ-${f(r.act)} פעילים · ${rqLabel(r.a, r.b)}`); }
  if (id === 'push') { const r = pushStats(); return s(f(r.on), 'מחוברים', `${pc(r.on, r.ent)} ממי שנכנס`); }
  if (id === 'use') { const u = useSum(p); const t = u.in.reduce((a, b) => a + b, 0); return s(pc(u.in.slice(2).reduce((a, b) => a + b, 0), t), 'מעל 2 דק׳', 'בתוך האפליקציה'); }
  if (id === 'loy') { const r = loyStats()[0]; return s(pc(r.w, r.ap), 'פעילים בשבוע', `${f(r.w)} חברים · בחודש ${r.m == null ? '-' : pc(r.m, r.ap)}`); }
  if (id === 'coh') { const r = cohStats().filter(c => c.ret[0]).pop(); return s(r ? pc(...r.ret[0]) : '-', 'חזרו תוך שבוע', r ? `מי שנרשם ב-${short(r.a)}-${short(r.b)}` : 'עוד אין מספיק ימים'); }
  if (id === 'trend') return s(f(p.act), 'פעילים', rangeLabel([p.a, p.b]));
  if (id === 'land') { const l = landSum(p); return s(f(l.sessions), 'ביקורים', `${pc(l.clickSessions, l.sessions)} לחצו על חנות`); }
  return s('↗', 'המסך הקודם', 'מקורות, כניסות שנכשלו, רשימות');
}

// ── חישובי האריחים ─────────────────────────────────────────────────────────────────────────
function drop(p) {
  const x = base(), keys = dayList(p.a, p.b);
  const seen = new Set(); keys.forEach(k => Object.keys((D.days[k] || {}).far || {}).forEach(d => seen.add(d)));
  const r = { fan: { opened: 0, sub: 0, stop: 0, at: {} }, biz: { opened: 0, sub: 0, stop: 0, at: {} } };
  seen.forEach(d => { const v = x.far[d]; if (!v) return; const g = v[0] === 'f' ? r.fan : r.biz; g.opened++; if (x.subDev.has(d)) g.sub++; else { g.stop++; const st = v.slice(2); g.at[st] = (g.at[st] || 0) + 1; } });
  return r;
}
function statuses() {
  const x = base();
  const reg = x.fans.filter(m => m.registeredAtKnown && dk(m.registeredAt) >= LAUNCH);
  const st = m => m.status === 'pending' || !m.status ? 0 : m.status === 'rejected' ? 1 : !x.memDays[m.id] ? 2 : x.memDays[m.id].size >= 2 ? 4 : 3;
  const rows = [['var(--yzu-acc)', 'ממתין לאישור', 'מחכה לך'], ['var(--yzu-bad)', 'נדחה', 'קיבל "האימות לא עבר" והזדמנות שנייה'], ['#E8833A', 'אושר ולא נכנס', 'צריך להיכנס'], ['var(--yzu-blue)', 'נכנס ביום אחד', 'צריך לחזור ביום נוסף'], ['var(--yzu-ok)', 'חזר 2+ ימים', 'פעיל']]
    .map(([c, l, note]) => ({ c, l, note, n: 0, m: [0, 0, 0], o: [0, 0] }));
  reg.forEach(m => { const r = rows[st(m)]; r.n++; r.m[m.signupMethod === 'apple' ? 2 : m.signupMethod === 'google' ? 1 : 0]++; if (m.signupOs === 'ios') r.o[0]++; else if (m.signupOs === 'android') r.o[1]++; });
  return { total: reg.length, rows };
}
function retStats(a = S.rq.from, b = S.rq.to) {
  const x = base(), rq = S.rq;
  const inR = k => k >= a && k <= b, days = dayList(a, b);
  let rows;
  if (rq.mode === 'mem') rows = Object.entries(x.memDays).filter(([id]) => { const m = x.byId.get(id); return rq.grp === 'all' || (rq.grp === 'vet') === x.isVet(m); }).map(([, s]) => [...s].sort());
  else rows = Object.entries(x.devDays).filter(([d]) => rq.grp === 'all' || (rq.grp === 'reg') === (x.devClass(d) !== 'none')).map(([, s]) => [...s].sort());
  const per = days.map(k => [k, 0, 0]); let act = 0, newIn = 0, back = 0, nb = 0, b7 = 0, b7n = 0; const hist = [0, 0, 0, 0, 0], gap = [0, 0, 0, 0, 0];
  const lastK = D.today, diff = dayDiff;
  rows.forEach(d => {
    const ins = d.filter(inR); if (!ins.length) return;
    act++;
    d.forEach((k, j) => { if (inR(k)) per[days.indexOf(k)][j ? 2 : 1]++; });
    const first = inR(d[0]); if (first) { newIn++; if (d.length > 1) nb++; if (diff(d[0], lastK) >= 7) { b7n++; if (d.some(k => k > d[0] && diff(d[0], k) <= 7)) b7++; } }
    if (!first || ins.length >= 2) back++;
    if (a === b && !first) { const g = diff(d[d.indexOf(a) - 1], a); gap[g === 1 ? 0 : g <= 3 ? 1 : g <= 7 ? 2 : g <= 30 ? 3 : 4]++; }   // §840 - יום בודד: מתי היה כאן קודם
    const n = ins.length; hist[n >= 7 ? 4 : n >= 4 ? 3 : n - 1]++;
  });
  // §839 - ממוצע על ימים מלאים בלבד: היום עוד לא נגמר ומוריד אותו. רק אם הטווח הוא היום עצמו - היום.
  const full = per.filter(p => p[0] !== D.today), av = full.length ? full : per, mean = i => av.reduce((s, p) => s + p[i], 0) / Math.max(1, av.length);
  const avg = Math.round(mean(1) + mean(2)), avgRet = Math.round(mean(2));
  return { a, b, per, act, newIn, back, nb, b7, b7n, hist, gap, avg, avgRet, avgNew: Math.max(0, avg - avgRet), avgDays: full.length };
}
// §840 - כניסות ליום: חברים (ראשונה / חוזרים) · מסך ההרשמה באפליקציה (טלפונים בלי חשבון) · דף הנחיתה באתר
function entStats(a, b) {
  const x = base(), days = dayList(a, b), one = a === b, mem = {};
  days.forEach(k => mem[k] = [0, 0, 0]);   // ראשונה / חוזרים / מהראשונה - ותיקים
  for (const [id, s] of Object.entries(x.memDays)) { let f0 = ''; s.forEach(k => { if (!f0 || k < f0) f0 = k; }); s.forEach(k => { const m = mem[k]; if (!m) return; if (k === f0) { m[0]++; if (x.isVet(x.byId.get(id))) m[2]++; } else m[1]++; }); }
  const per = days.map(k => {
    const A = D.days[k] || {}, sub = new Set(A.submitDevs || []), home = new Set(A.homeDevs || []), far = A.far || {}, l = A.land || {};
    const r = { k, first: mem[k][0], ret: mem[k][1], vet: mem[k][2], mem: mem[k][0] + mem[k][1], reg: 0, regNew: 0, regBack: 0, look: 0, form: 0, sent: 0, wait: 0, land: l.sessions || 0, clk: l.clickSessions || 0 };
    (A.appActive || []).forEach(d => {
      const c = sub.has(d) ? 'sent' : home.has(d) || (x.memDays[x.devMem[d]] && x.memDays[x.devMem[d]].has(k)) ? '' : x.linkFirst[d] && x.linkFirst[d] <= k ? 'wait' : far[d] ? 'form' : 'look';
      if (!c) return; r[c]++; if (c === 'wait') return;
      r.reg++; r[x.devFirst[d] === k ? 'regNew' : 'regBack']++;
    });
    return r;
  });
  const full = per.filter(r => r.k !== D.today), src = full.length ? full : per, raw = {}, avg = {};
  ['mem', 'first', 'ret', 'vet', 'reg', 'regNew', 'regBack', 'look', 'form', 'sent', 'wait', 'land', 'clk'].forEach(q => { raw[q] = src.reduce((t, r) => t + r[q], 0) / Math.max(1, src.length); avg[q] = Math.round(raw[q]); });
  avg.first = Math.max(0, avg.mem - avg.ret); avg.regBack = Math.max(0, avg.reg - avg.regNew);   // שהחלקים יסתכמו למספר הגדול
  return { a, b, one, per, raw, avg, n: src.length };
}
// §842 - חברים פעילים: בכל סוף שבוע (אחורה מאתמול) - כמה מהמאושרים אז נכנסו ב-7 וב-30 הימים שלפניו. [0] = עכשיו
function loyStats() {
  const x = base(), out = [], ok = x.fans.filter(m => m.status === 'approved');
  for (let e = addDays(D.today, -1); !out.length || addDays(e, -6) >= LAUNCH; e = addDays(e, -7)) {
    const w0 = addDays(e, -6), m0 = addDays(e, -29), hasM = m0 >= MEASURE_FROM, r = { a: w0, b: e, ap: 0, w: 0, m: hasM ? 0 : null, old: 0, never: 0 };
    ok.forEach(m => {
      if (m.approvedAt && dk(m.approvedAt) > e) return;
      r.ap++; let last = ''; (x.memDays[m.id] || []).forEach(k => { if (k <= e && k > last) last = k; });
      if (!last) r.never++; else if (last >= w0) r.w++; else if (last < m0) r.old++;
      if (hasM && last && last >= m0) r.m++;
    });
    out.push(r);
  }
  return out;
}
// §842 - חזרה לפי שבוע הצטרפות: 7 ימים מההשקה ואילך, לפי יום ההרשמה. הימים נספרים מהכניסה הראשונה של כל חבר.
// תא מוצג רק כשכל הקבוצה כבר יכלה להספיק (סוף השבוע + 7*n), ונספרים בו רק מי שעברו להם הימים האלה.
const COH_N = 4;
function cohStats() {
  const x = base(), y = addDays(D.today, -1), out = [];
  for (let a = LAUNCH; a <= y; a = addDays(a, 7)) out.push({ a, b: addDays(a, 6), reg: 0, ap: 0, ent: 0, ret: [] , _f: [] });
  x.fans.forEach(m => {
    if (x.isVet(m)) return; const c = out[Math.floor(dayDiff(LAUNCH, dk(m.registeredAt)) / 7)]; if (!c) return;
    c.reg++; if (m.status !== 'approved') return; c.ap++;
    const d = x.memDays[m.id]; if (!d) return; const s = [...d].sort(); c.ent++; c._f.push([s[0], s.map(k => dayDiff(s[0], k))]);
  });
  out.forEach(c => { for (let n = 1; n <= COH_N; n++) {
    if (addDays(c.b, 7 * n) > y) { c.ret.push(null); continue; }
    const g = c._f.filter(([k]) => dayDiff(k, y) >= 7 * n);
    c.ret.push(g.length ? [g.filter(([, d]) => d.some(v => v > 7 * (n - 1) && v <= 7 * n)).length, g.length] : null);
  } });
  return out;
}
// ── בורר התאריכים וההשוואה - משותף ל"כניסות" ול"חזרות" ──
const rqLabel = (a, b) => a === b ? (a === D.today ? 'היום' : a === addDays(D.today, -1) ? 'אתמול' : dayName(a) + ' ' + short(a)) : short(a) + '-' + short(b);
const dayName = k => ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'][new Date(k + 'T12:00:00Z').getUTCDay()];
function cmpRange() {
  const q = S.rq, n = dayDiff(q.from, q.to) + 1;
  if (!q.cmp) return null;
  if (q.cmp === 'custom') return q.cf && q.ct ? { a: q.cf, b: q.ct, ok: true } : null;
  const back = q.cmp === 'week' ? Math.ceil(n / 7) * 7 : n, a = addDays(q.from, -back), b = addDays(q.to, -back);
  return { a, b, ok: a >= MEASURE_FROM };
}
function picker() {
  const q = S.rq, t = D.today, y = addDays(t, -1), one = q.from === q.to, c = cmpRange(), n7 = (dayDiff(q.from, q.to) + 1) % 7 === 0;   // בשבועות שלמים "התקופה שלפני" היא כבר אותם ימים
  const pre = (l, a, b) => `<button class="${q.from === a && q.to === b ? 'on' : ''}" onclick="yzuRq('${a}','${b}')">${l}</button>`;
  const cb = (k, l) => `<button class="${q.cmp === k ? 'on' : ''}" onclick="yzuCmp('${k}')">${l}</button>`;
  const di = (v, fn) => `<input type="date" value="${v}" min="${MEASURE_FROM}" max="${t}" onchange="${fn}">`;
  return `<div class="yzu-pick"><div class="yzu-chips"><b>מה לראות:</b>${pre('היום', t, t)}${pre('אתמול', y, y)}${pre('7 ימים', addDays(t, -7), y)}${pre('14 ימים', addDays(t, -14), y)}${pre('30 ימים', addDays(t, -30), y)}${pre('מאז ההשקה', LAUNCH, t)}${pre('הכול', MEASURE_FROM, t)}</div>
    <div class="yzu-chips"><span class="yzu-pk">יום אחד: <button onclick="yzuStep(-1)" title="אחורה">›</button>${di(one ? q.from : '', 'this.value&&yzuRq(this.value,this.value)')}<button onclick="yzuStep(1)" title="קדימה" ${q.to >= t ? 'disabled' : ''}>‹</button></span>
      <span class="yzu-pk">טווח: מ-${di(q.from, "yzuRqSet('from',this.value)")} עד ${di(q.to, "yzuRqSet('to',this.value)")}</span></div>
    <div class="yzu-chips" style="margin:0"><b>להשוות ל:</b>${cb('prev', one ? 'יום לפני' : 'התקופה שלפני')}${n7 && q.cmp !== 'week' ? '' : cb('week', one ? 'אותו יום בשבוע שעבר' : 'אותם ימים בשבוע, קודם')}${cb('custom', 'תאריכים שאבחר')}${cb('', 'בלי השוואה')}
      ${q.cmp === 'custom' ? `<span class="yzu-pk">מ-${di(q.cf, "yzuRqSet('cf',this.value)")} עד ${di(q.ct, "yzuRqSet('ct',this.value)")}</span>` : ''}</div>
    <p class="yzu-note">מוצג: <b>${rqLabel(q.from, q.to)}</b>${c && c.ok ? ` · מושווה ל: <b>${rqLabel(c.a, c.b)}</b>` : c ? ' · אין נתונים להשוואה - המדידה התחילה ב-11.10' : ''}${q.to === t ? (one ? ' · היום עוד לא נגמר, לכן המספר עוד יעלה' : ' · הממוצעים בלי היום, שעוד לא נגמר') : ''}${c && c.ok && dayDiff(c.a, c.b) !== dayDiff(q.from, q.to) ? ' · התקופות באורך שונה - להשוות ממוצעים ולא סכומים' : ''}</p></div>`;
}
// "לעומת 66 · ▲ 12%" - תמיד מהמספרים המדויקים, לא מהמעוגלים
const vs = (now, was, pctMode) => { if (was == null) return ''; const d = now - was, r = v => pctMode ? Math.round(v) + '%' : f(Math.round(v)); const same = Math.round(now) === Math.round(was);
  return `<div class="yzu-vs ${same ? '' : d > 0 ? 'up' : 'dn'}">${same ? '=' : d > 0 ? '▲' : '▼'} ${pctMode ? (same ? '' : Math.abs(Math.round(now) - Math.round(was)) + ' נק׳ · ') : was >= 10 && !same ? Math.abs(Math.round(d / was * 100)) + '% · ' : ''}היה ${r(was)}</div>`; };
// עמודות לפי יום, לחיצה על יום פותחת אותו. mk = הקו של תקופת ההשוואה
const DAY1 = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
function dayBars(rows, mk, o = {}) {
  const many = rows.length > (o.sm ? 10 : 21), mx = Math.max(1, ...rows.map(r => r.a + r.b), ...(mk || [0]));
  return `<div class="yzu-cbar${o.sm ? ' sm' : ''}" style="gap:${many ? 2 : o.sm ? 4 : 8}px">${rows.map((r, i) => `<div class="c go${o.sel === r.k ? ' sel' : ''}" onclick="${o.fn ? `${o.fn}('${r.k}')` : `yzuRq('${r.k}','${r.k}')`}" title="${esc(dayName(r.k) + ' ' + short(r.k) + ': ' + r.t + (mk && mk[i] != null ? ' · בהשוואה: ' + mk[i] : ''))}">${many ? '' : `<em style="top:auto;bottom:calc(${(Math.max(r.a + r.b, mk && Math.abs(mk[i] - r.a - r.b) / mx < .12 ? mk[i] : 0)) / mx * 100}% + 3px)">${f(r.a + r.b)}</em>`}<i class="f" style="height:${r.a / mx * 100}%"></i><i class="r" style="height:${r.b / mx * 100}%"></i>${mk && mk[i] != null ? `<u style="bottom:${mk[i] / mx * 100}%"></u>` : ''}</div>`).join('')}</div>
    <div class="yzu-cdays" style="gap:${many ? 2 : o.sm ? 4 : 8}px">${rows.map((r, i) => `<span${o.sel === r.k ? ' class="sel"' : ''}>${!many || i % (o.sm ? Math.ceil(rows.length / 5) : 5) === 0 ? short(r.k) + (many ? '' : '<br>' + (o.sm ? DAY1[new Date(r.k + 'T12:00:00Z').getUTCDay()] : dayName(r.k))) : ''}</span>`).join('')}</div>`;
}
const legend = (a, b, c) => `<div class="yzu-legend"><span style="--c:var(--yzu-acc)">${a}</span><span style="--c:var(--yzu-blue)">${b}</span>${c ? '<span style="--c:var(--yzu-ink)">הקו - תקופת ההשוואה</span>' : ''}</div>`;
function pushStats() {
  const x = base();
  const ent = x.fans.filter(m => m.status === 'approved' && m.lastSeenAt && dk(m.lastSeenAt) >= PUSH_FROM);
  const on = m => { const p = C.pushInfo(m); return !!(p && p.app); };
  const g = (list, fn) => { const o = {}; list.forEach(m => { const k = fn(m); const r = o[k] || (o[k] = [0, 0]); r[0]++; if (on(m)) r[1]++; }); return o; };
  return { ent: ent.length, on: ent.filter(on).length, os: g(ent, m => m.signupOs === 'ios' ? 'אייפון' : m.signupOs === 'android' ? 'אנדרואיד' : 'לא ידוע'),
    meth: g(ent.filter(m => !x.isVet(m)), m => m.signupMethod === 'apple' ? 'Apple' : m.signupMethod === 'google' ? 'Google' : 'קוד'),
    grp: g(ent, m => x.isVet(m) ? 'ותיקים' : 'נרשמו מההשקה') };
}
// §708 - הכרטיס "רוצים שנעדכן אתכם?": הוצג → לחצו כן / לא → מה מערכת ההפעלה ענתה. ביקורים, לפי התקופה למעלה.
function pushCardHtml() {
  const R = range(), pcS = {}; let days = 0;
  dayList(R[0], R[1]).forEach(k => { const d = (D.days[k] || {}).pushCard; if (!d) return; days++; Object.entries(d).forEach(([s, n]) => pcS[s] = (pcS[s] || 0) + n); });
  if (!days) return '<div class="yzu-how">הכרטיס "רוצים שנעדכן אתכם?" - המדידה נוספה ב-§707; בתקופה שנבחרה עוד אין נתונים. כאן יופיע כמה ראו אותו, כמה אישרו וכמה סירבו - כדי לדעת למה יש מי שנכנס בלי פוש.</div>';
  const sh = pcS.shown || 0, rows = [['הכרטיס הוצג', sh, ''], ['לחצו "כן"', pcS.accept || 0, 'ok'], ['לחצו "לא" / סגרו', pcS.decline || 0, 'hot'], ['הטלפון אישר התראות', pcS.granted || 0, 'ok'], ['הטלפון חסם (סירבו בחלון של המערכת)', pcS.denied || 0, 'hot'], ['כשל טכני (הכרטיס יחזור)', pcS.error || 0, '']];
  return `<div class="yzu-box"><h3>הכרטיס "רוצים שנעדכן אתכם?" - ${rangeLabel(R)}</h3>${rows.map(([l2, v, c]) => hb(l2, v, Math.max(1, sh), c)).join('')}
    <p class="yzu-note">ביקורים. מתוך מי שראה את הכרטיס: ${pc(pcS.accept || 0, sh)} אישרו, ${pc(pcS.decline || 0, sh)} סירבו.</p></div>`;
}
function useSum(p) { const u = { in: [0, 0, 0, 0, 0, 0], out: [0, 0, 0, 0, 0, 0] }; dayList(p.a, p.b).forEach(k => { const d = (D.days[k] || {}).use; if (!d) return; for (let i = 0; i < 6; i++) { u.in[i] += (d.in || [])[i] || 0; u.out[i] += (d.out || [])[i] || 0; } }); return u; }
function landSum(p) {
  const l = { views: 0, sessions: 0, mobile: 0, desktop: 0, clicks: 0, clickSessions: 0, ios: 0, android: 0, src: {}, depth: {}, depthDays: 0, perDay: [] };
  dayList(p.a, p.b).forEach(k => { const d = (D.days[k] || {}).land || {}; ['views', 'sessions', 'mobile', 'desktop', 'clicks', 'clickSessions', 'ios', 'android'].forEach(f2 => l[f2] += d[f2] || 0); Object.entries(d.src || {}).forEach(([s, n]) => l.src[s] = (l.src[s] || 0) + n); if (d.depth) { l.depthDays++; Object.entries(d.depth).forEach(([s, n]) => l.depth[s] = (l.depth[s] || 0) + n); } l.perDay.push([k, d.sessions || 0, d.clickSessions || 0]); });
  return l;
}
function trendRows(p) {
  const x = base(), regBy = {}, apBy = {};
  x.fans.forEach(m => { if (m.registeredAtKnown) { const k = dk(m.registeredAt); regBy[k] = (regBy[k] || 0) + 1; } if (m.approvedAt) { const k = dk(m.approvedAt); apBy[k] = (apBy[k] || 0) + 1; } });
  return dayList(p.a, p.b).map(k => {
    const a = D.days[k] || {};
    return { k, dl: (a.appFirst || []).length, act: (a.appActive || []).length, reg: regBy[k] || 0, ap: apBy[k] || 0 };
  });
}

// ── פירוט כל אריח ──────────────────────────────────────────────────────────────────────────
const bars = (rows, max, cls) => rows.map(([l, n]) => hb(l, n, max, cls)).join('');
const cbar = (cols, many) => `<div class="yzu-cbar" style="gap:${many ? 2 : 8}px">${cols.map(c => `<div class="c" title="${esc(c.t)}">${many ? '' : `<em>${f(c.a + c.b)}</em>`}<i class="f" style="height:${c.ha}%"></i><i class="r" style="height:${c.hb}%"></i></div>`).join('')}</div>`;
const DET = {
  loy: () => {
    const L = loyStats(), r = L[0], p = L[1], sh = (n, d) => d ? n / d * 100 : 0, rows = L.slice().reverse(), mx = Math.max(1, ...L.map(q => sh(q.w, q.ap)));
    const k = (l, v, sub, v2, hl) => `<div class="kp${hl ? ' hl' : ''}"><small>${l}</small><b>${v}</b>${v2 || ''}<div class="dt">${sub}</div></div>`;
    return `<h2>חברים פעילים - כמה מהחברים באמת משתמשים</h2><p class="yzu-def">פעיל = נכנס לפחות פעם אחת. מתוך כל החברים המאושרים, ${f(r.ap)} נכון ל-${short(r.b)}. ימים מלאים בלבד, בלי היום.</p>
    <div class="yzu-kpis" style="grid-template-columns:repeat(2,1fr)">${k('פעילים בשבוע האחרון', pc(r.w, r.ap), `${f(r.w)} חברים · ${short(r.a)}-${short(r.b)}`, p ? vs(sh(r.w, r.ap), sh(p.w, p.ap), 1) : '', 1)}${k('פעילים ב-30 הימים האחרונים', r.m == null ? '-' : pc(r.m, r.ap), r.m == null ? 'עוד אין 30 ימי מדידה' : f(r.m) + ' חברים', p && p.m != null && r.m != null ? vs(sh(r.m, r.ap), sh(p.m, p.ap), 1) : '')}</div>
    <div class="yzu-cols"><div class="yzu-box"><h3>אחוז הפעילים בכל שבוע</h3>
      <div class="yzu-cbar" style="gap:10px">${rows.map(q => `<div class="c" title="${short(q.a)}-${short(q.b)}: ${f(q.w)} מתוך ${f(q.ap)}"><em style="top:auto;bottom:calc(${sh(q.w, q.ap) / mx * 100}% + 3px)">${pc(q.w, q.ap)}</em><i class="r" style="height:${sh(q.w, q.ap) / mx * 100}%"></i></div>`).join('')}</div>
      <div class="yzu-cdays" style="gap:10px">${rows.map(q => `<span>${short(q.a)}-${short(q.b)}</span>`).join('')}</div></div>
    <div class="yzu-box"><h3>מתי כל חבר נכנס לאחרונה</h3>${[['בשבוע האחרון', r.w, 'ok'], ['לפני 8-30 יום', r.ap - r.w - r.old - r.never, 'acc'], ['לפני יותר מ-30 יום', r.old, ''], ['עוד לא נכנסו (מ-11.10)', r.never, 'ink']].map(([l, n, c]) => hb(l + ` <small class="muted">${pc(n, r.ap)}</small>`, n, r.ap, c)).join('')}<p class="yzu-note">ביחד ${f(r.ap)} חברים מאושרים.</p></div></div>
    <div class="yzu-box yzu-tw"><table><tr><th>שבוע</th><th class="n">מאושרים אז</th><th class="n">פעילים בשבוע</th><th class="n">%</th><th class="n">פעילים ב-30 יום</th><th class="n">%</th></tr>${L.map(q => `<tr><td>${short(q.a)}-${short(q.b)}</td><td class="n">${f(q.ap)}</td><td class="n"><b>${f(q.w)}</b></td><td class="n"><b>${pc(q.w, q.ap)}</b></td><td class="n">${q.m == null ? '-' : f(q.m)}</td><td class="n">${q.m == null ? '-' : pc(q.m, q.ap)}</td></tr>`).join('')}</table>
      <p class="yzu-note">"-" = עוד לא היו אז 30 ימי מדידה (התחילה ב-11.10).</p></div>`;
  },
  coh: () => {
    const R = cohStats(), cell = c => c ? `<td class="n" style="background:rgba(47,111,214,${(c[0] / c[1] * .45).toFixed(2)})"><b>${pc(c[0], c[1])}</b><br><small class="muted">${f(c[0])} מ-${f(c[1])}</small></td>` : '<td class="n muted">עוד לא</td>';
    return `<h2>חזרה לפי שבוע הצטרפות</h2><p class="yzu-def">כל שורה היא מי שנרשמו באותו שבוע. האחוזים: כמה ממי שנכנסו לאפליקציה חזרו אליה שוב, ומתי - נספר מהכניסה הראשונה של כל אחד. קוראים מלמעלה למטה: אם האחוז בטור עולה, המצטרפים החדשים חוזרים יותר.</p>
    <div class="yzu-box yzu-tw"><table><tr><th>נרשמו בשבוע</th><th class="n">נרשמו</th><th class="n">אושרו</th><th class="n">נכנסו</th><th class="n">חזרו בימים 1-7</th><th class="n">בימים 8-14</th><th class="n">בימים 15-21</th><th class="n">בימים 22-28</th></tr>
      ${R.map(c => `<tr><td>${short(c.a)}-${short(c.b)}${c.a === LAUNCH ? ' (ההשקה)' : c.b >= D.today ? ' (עוד לא נגמר)' : ''}</td><td class="n">${f(c.reg)}</td><td class="n">${f(c.ap)}</td><td class="n">${f(c.ent)}</td>${c.ret.map(cell).join('')}</tr>`).join('')}</table>
      <p class="yzu-note">"עוד לא" = עוד לא עברו מספיק ימים לכל מי שנרשם באותו שבוע. כשיש בשורה פחות מ-50 איש, כמה אנשים בודדים כבר משנים את האחוז.</p></div>`;
  },
  ent: () => {
    const q = S.rq, e = entStats(q.from, q.to), cr = cmpRange(), c = cr && cr.ok ? entStats(cr.a, cr.b) : null, A = e.avg, w = e.raw, o = c ? c.raw : {};
    const un = e.one ? '' : ' ביום, בממוצע', k = (l, v, key, sub, hl) => `<div class="kp${hl ? ' hl' : ''}"><small>${l}</small><b>${w[key] > 0 && w[key] < 1 ? w[key].toFixed(1) : f(v)}</b>${vs(w[key], o[key])}<div class="dt">${sub || ''}</div></div>`;
    const mk = key => c && c.per.length === e.per.length && !e.one ? c.per.map(r => r[key]) : null;
    return `<h2>כניסות לאפליקציה - ${rqLabel(e.a, e.b)}</h2>${picker()}
    <div class="yzu-box"><h3>1. חברים שנכנסו${un}</h3><p class="yzu-def">חברים מאושרים שפתחו את האפליקציה - דרך דף הבית או ישר להודעה מתוך התראה. כל אדם נספר פעם אחת ביום.</p>
      <div class="yzu-kpis" style="grid-template-columns:repeat(3,1fr)">${k('סה"כ חברים', A.mem, 'mem', e.one ? '' : `${e.n} ימים`, 1)}${k('חוזרים', A.ret, 'ret', pc(w.ret, w.mem) + ' מהנכנסים')}${k('כניסה ראשונה', A.first, 'first', A.vet ? `מתוכם ${f(A.vet)} ותיקים שנרשמו לפני ההשקה` : 'חדשים')}</div>
      ${e.one ? '' : dayBars(e.per.map(r => ({ k: r.k, a: r.first, b: r.ret, t: r.first + ' כניסה ראשונה, ' + r.ret + ' חוזרים' })), mk('mem')) + legend('כניסה ראשונה', 'חוזרים', mk('mem'))}</div>
    <div class="yzu-box"><h3>2. מסך ההרשמה באפליקציה${un}</h3><p class="yzu-def">טלפונים בלי חשבון שפתחו את האפליקציה וראו את מסך הפתיחה עם ההרשמה. נספר לפי טלפון, כי עוד אין שם.</p>
      <div class="yzu-kpis" style="grid-template-columns:repeat(4,1fr)">${k('סה"כ טלפונים', A.reg, 'reg', e.one ? '' : `${e.n} ימים`, 1)}${k('פתחו בפעם הראשונה', A.regNew, 'regNew', 'הורדות חדשות')}${k('חזרו למסך ההרשמה', A.regBack, 'regBack', 'פתחו גם ביום קודם ועוד לא היו רשומים')}${k('שלחו הרשמה', A.sent, 'sent', pc(w.sent, w.reg) + ' מהטלפונים')}</div>
      ${e.one ? '' : dayBars(e.per.map(r => ({ k: r.k, a: r.regNew, b: r.regBack, t: r.regNew + ' פעם ראשונה, ' + r.regBack + ' חזרו' })), mk('reg')) + legend('פתחו בפעם הראשונה', 'חזרו למסך ההרשמה', mk('reg'))}
      <p class="yzu-note">מה עשו שם${un}: ${f(A.look)} פתחו ויצאו · ${f(A.form)} פתחו טופס ולא שלחו · ${f(A.sent)} שלחו. בנפרד, לא בסכום: ${f(A.wait)} טלפונים שכבר נרשמו ועוד לא יכולים להיכנס או לא נכנסו (מחכים לאישור, נדחו, או לא השלימו כניסה).</p></div>
    <div class="yzu-box"><h3>3. דף הנחיתה באתר${un}</h3><p class="yzu-def">ביקורים ב-yellowzone.co.il מדפדפן, לפני ההורדה. לא חלק מהכניסות לאפליקציה.</p>
      <div class="yzu-kpis" style="grid-template-columns:repeat(2,1fr);margin:0">${k('ביקורים', A.land, 'land')}${k('לחצו על כפתור חנות', A.clk, 'clk', pc(w.clk, w.land) + ' מהביקורים')}</div></div>
    <div class="yzu-box yzu-tw"><h3>יום אחרי יום - לחיצה על יום פותחת אותו</h3><table><tr><th>יום</th><th class="n">חברים</th><th class="n">חוזרים</th><th class="n">ראשונה</th><th class="n">מסך הרשמה</th><th class="n">פעם ראשונה</th><th class="n">חזרו</th><th class="n">שלחו הרשמה</th><th class="n">דף נחיתה</th></tr>
      ${e.per.slice().reverse().map(r => `<tr class="go" onclick="yzuRq('${r.k}','${r.k}')"><td>${dayName(r.k)} ${short(r.k)}${r.k === D.today ? ' (עד עכשיו)' : ''}</td><td class="n"><b>${f(r.mem)}</b></td><td class="n">${f(r.ret)}</td><td class="n">${f(r.first)}</td><td class="n"><b>${f(r.reg)}</b></td><td class="n">${f(r.regNew)}</td><td class="n">${f(r.regBack)}</td><td class="n">${f(r.sent)}</td><td class="n">${f(r.land)}</td></tr>`).join('')}</table></div>`;
  },
  fun: p => {
    const top = Math.max(1, p.dl), notEnt = p.rAp - p.rEnt;
    const step = (n, l, u, big, gap) => `<div class="yzu-fs"><div class="lbl">${n}. ${l}<span class="u">${u}</span><b>${f(big)}</b></div><div><div class="bar"><i style="width:${W(big, top)}%"></i></div><div class="gap">${gap}</div></div></div>`;
    return `<h2>מהורדה לכניסה - ${rangeLabel([p.a, p.b])}</h2>
    <p class="yzu-def">מי שהוריד בתקופה ומי שנרשם בתקופה - ומה קרה להם עד עכשיו. מתחת לכל שלב, בקטן - מי שלא עבר לשלב הבא. שלב 1 נספר לפי טלפון; משלב 2 - אנשים.</p>
    <div class="yzu-fun">
      ${step(1, 'הורידו ופתחו', 'מכשירים', p.dl, `<span class="d">${f(p.dNone)} לא נרשמו ולא נכנסו (${pc(p.dNone, p.dl)})</span> - מעקב "הורידו ולא נרשמו"<br>${f(p.dLog)} לא נרשמו כי כבר היו חברים - נכנסו לחשבון קיים`)}
      ${step(2, 'נרשמו', 'אנשים', p.reg, `<span class="w">${f(p.rPend)} ממתינים לאישור שלך</span> · <span class="d">${f(p.rRej)} נדחו</span><br>מתוכם ${f(p.dlw[0])} הורידו באותו יום, ${f(p.dlw[1] + p.dlw[2] + p.dlw[3])} הורידו קודם${p.dlw[4] ? `, ${f(p.dlw[4])} לא ידוע` : ''}`)}
      ${step(3, 'אושרו', 'אנשים', p.rAp, `<span class="d">${f(notEnt)} עוד לא נכנסו אף פעם (${pc(notEnt, p.rAp)})</span> - מעקב "אושרו ולא נכנסו"`)}
      ${step(4, 'נכנסו לאפליקציה', 'אנשים', p.rEnt, 'מתוך מי שנרשם בתקופה')}
    </div>
    <div class="yzu-how"><b>הפער כאן או במעקב?</b> כאן רואים את הפער לתקופה שנבחרה, כולל מי שהצטרף היום. במעקבים - קבוצה קבועה מתאריך, ובודקים כמה ממנה כבר טופלו. כאן רואים; שם פועלים.</div>`;
  },
  regdrop: p => {
    const r = drop(p), FAN = [['open', 'פתחו ולא התחילו'], ['identity', 'בפרטים האישיים'], ['birth', 'בתאריך הלידה'], ['subscriber', 'בשאלת המנוי'], ['route', 'בבחירת דרך האימות'], ['proof', 'בהעלאת ההוכחה'], ['submitTry', 'לחצו "שליחה" ונעצרו']];
    const BIZ = [['open', 'פתחו ולא התחילו'], ['start', 'בשלב 1'], ['step2', 'בשלב 2'], ['step3', 'בשלב 3'], ['step4', 'בשלב 4'], ['step5', 'בשלב 5 (האחרון)'], ['submitTry', 'לחצו "שליחה" ונעצרו']];
    const mf = Math.max(1, ...FAN.map(([k]) => r.fan.at[k] || 0)), mb = Math.max(1, ...BIZ.map(([k]) => r.biz.at[k] || 0));
    const proof = (r.fan.at.route || 0) + (r.fan.at.proof || 0);
    return `<h2>איפה נושרים בהרשמה - ${rangeLabel([p.a, p.b])}</h2>
    <p class="yzu-def">לכל טלפון שפתח טופס בתקופה - השלב הכי רחוק שהגיע אליו. מי ששלח לא נספר כאן.</p>
    <div class="yzu-cols">
      <div class="yzu-box"><h3>טופס אוהד - ${f(r.fan.opened)} פתחו · ${f(r.fan.sub)} שלחו (${pc(r.fan.sub, r.fan.opened)}) · ${f(r.fan.stop)} עצרו</h3>
        ${FAN.map(([k, l]) => hb(l, r.fan.at[k] || 0, mf, k === 'route' || k === 'proof' ? 'hot' : '')).join('')}
        <p class="yzu-note"><b>${f(proof)} מתוך ${f(r.fan.stop)} (${pc(proof, r.fan.stop)}) עצרו באימות</b> - בבחירת הדרך או בהעלאת ההוכחה.</p></div>
      <div class="yzu-box"><h3>טופס עסק - ${f(r.biz.opened)} פתחו · ${f(r.biz.sub)} שלחו (${pc(r.biz.sub, r.biz.opened)}) · ${f(r.biz.stop)} עצרו</h3>
        ${BIZ.map(([k, l]) => hb(l, r.biz.at[k] || 0, mb, k === 'open' ? 'hot' : '')).join('')}
        <p class="yzu-note">מכשיר שפתח גם טופס אוהד וגם טופס עסק נספר כאוהד.</p></div>
    </div>`;
  },
  st: () => {
    const r = statuses(), t = Math.max(1, r.total);
    return `<h2>איפה כל אחד עומד עכשיו - ${f(r.total)} שנרשמו מאז ההשקה</h2>
    <p class="yzu-def">כל אדם נמצא במצב אחד בלבד. סכום המצבים = כל מי שנרשם.</p>
    <div class="yzu-ovs" style="height:26px">${r.rows.map(x => `<i title="${x.l}" style="width:${x.n / t * 100}%;background:${x.c}"></i>`).join('')}</div>
    <div class="yzu-box yzu-tw"><table><tr><th>מצב</th><th class="n">סה"כ</th><th class="n">%</th><th class="n">קוד</th><th class="n">Google</th><th class="n">Apple</th><th class="n">אייפון</th><th class="n">אנדרואיד</th><th>מה חסר לשלב הבא</th></tr>
      ${r.rows.map(x => `<tr><td><span class="dot" style="background:${x.c}"></span>${x.l}</td><td class="n"><b>${f(x.n)}</b></td><td class="n">${pc(x.n, t)}</td><td class="n">${f(x.m[0])}</td><td class="n">${f(x.m[1])}</td><td class="n">${f(x.m[2])}</td><td class="n">${f(x.o[0])}</td><td class="n">${f(x.o[1])}</td><td class="muted">${x.note}</td></tr>`).join('')}
      <tr class="tot"><td>סה"כ</td><td class="n">${f(r.total)}</td><td class="n">100%</td>${[0, 1, 2].map(i => `<td class="n">${f(r.rows.reduce((s, x) => s + x.m[i], 0))}</td>`).join('')}${[0, 1].map(i => `<td class="n">${f(r.rows.reduce((s, x) => s + x.o[i], 0))}</td>`).join('')}<td></td></tr></table></div>`;
  },
  ret: () => {
    const rq = S.rq, r = retStats(), one = r.a === r.b, cr = cmpRange(), c = cr && cr.ok ? retStats(cr.a, cr.b) : null;
    const unit = rq.mode === 'mem' ? 'חברים' : 'מכשירים', o = c || {}, share = (n, d) => d ? n / d * 100 : 0;
    const grp = rq.mode === 'mem' ? [['all', 'כולם'], ['new', 'נרשמו מההשקה'], ['vet', 'ותיקים']] : [['all', 'כל המכשירים'], ['reg', 'נרשמו / נכנסו'], ['none', 'בלי חשבון']];
    const k = (l, v, now, was, sub, pctMode, hl) => `<div class="kp${hl ? ' hl' : ''}"><small>${l}</small><b>${v}</b>${c ? vs(now, was, pctMode) : ''}<div class="dt">${sub}</div></div>`;
    const mk = c && !one && c.per.length === r.per.length ? c.per.map(x => x[1] + x[2]) : null;
    const b7 = k('מהחדשים - חזרו תוך 7 ימים', r.b7n ? pc(r.b7, r.b7n) : '-', share(r.b7, r.b7n), r.b7n >= 20 && o.b7n >= 20 ? share(o.b7, o.b7n) : null, r.b7n ? `${f(r.b7)} מ-${f(r.b7n)} שכבר עברו להם 7 ימים` : 'עוד לא עברו להם 7 ימים', 1);
    const G = ['יום לפני', '2-3 ימים לפני', '4-7 ימים לפני', '8-30 יום לפני', 'יותר מ-30 יום'], H = ['יום אחד', '2 ימים', '3 ימים', '4-6 ימים', '7+ ימים'];
    const dist = (names, now, was) => { const tn = now.reduce((a, b) => a + b, 0), mx = Math.max(1, ...now); return names.map((l, i) => hb(l + ` <small class="muted">${pc(now[i], tn)}${was ? ' · היה ' + pc(was[i], was.reduce((a, b) => a + b, 0)) : ''}</small>`, now[i], mx, 'ok')).join(''); };
    return `<h2>חזרות - מי חוזר, ובכמה ימים - ${rqLabel(r.a, r.b)}</h2>
    <p class="yzu-def"><b>חוזר</b> = היה פעיל גם לפני אותו יום. <b>לפי חבר</b> - ימים אחרי האישור, מהאפליקציה או מהאתר. <b>לפי מכשיר</b> - כל טלפון שפתח את האפליקציה, גם בלי הרשמה. נמדד מ-11.10.</p>
    ${picker()}
    <div class="yzu-chips"><b>מי:</b><button class="${rq.mode === 'mem' ? 'on' : ''}" onclick="yzuRqSet('mode','mem')">לפי חבר</button><button class="${rq.mode === 'dev' ? 'on' : ''}" onclick="yzuRqSet('mode','dev')">לפי מכשיר</button><span style="width:10px"></span>
      ${grp.map(([g, l]) => `<button class="${rq.grp === g ? 'on' : ''}" onclick="yzuRqSet('grp','${g}')">${l}</button>`).join('')}</div>
    ${one ? `<div class="yzu-kpis" style="grid-template-columns:repeat(4,1fr)">${k(unit + ' שנכנסו', f(r.act), r.act, o.act, '', 0, 1)}${k('חוזרים', f(r.back), r.back, o.back, pc(r.back, r.act) + ' מהנכנסים')}${k('בפעם הראשונה', f(r.newIn), r.newIn, o.newIn, '')}${b7}</div>
    <div class="yzu-box"><h3>החוזרים - מתי היו כאן בפעם הקודמת</h3>${dist(G, r.gap, c && c.a === c.b ? c.gap : null)}</div>`
    : `<div class="yzu-kpis" style="grid-template-columns:repeat(5,1fr)">${k('ממוצע ' + unit + ' ביום', f(r.avg), r.avg, o.avg, `${f(r.avgRet)} חוזרים + ${f(r.avgNew)} בפעם הראשונה`, 0, 1)}${k(unit + ' שונים בתקופה', f(r.act), r.act, o.act, r.per.length + ' ימים')}${k('מהם חוזרים', f(r.back), r.back, o.back, pc(r.back, r.act) + ' - היו גם לפני, או ביומיים ומעלה בתקופה')}${k('בפעם הראשונה', f(r.newIn), r.newIn, o.newIn, 'היום הראשון שלהם בתקופה')}${b7}</div>
    <div class="yzu-cols">
      <div class="yzu-box"><h3>${unit} בכל יום - לחיצה על יום פותחת אותו</h3>
        ${dayBars(r.per.map(([d, a, b]) => ({ k: d, a, b, t: a + ' בפעם הראשונה, ' + b + ' חוזרים' })), mk)}${legend('בפעם הראשונה', 'חוזרים', mk)}</div>
      <div class="yzu-box"><h3>בכמה ימים שונים נכנסו בתקופה</h3>${dist(H, r.hist, c && c.per.length === r.per.length ? c.hist : null)}</div></div>
    <div class="yzu-box yzu-tw"><table><tr><th>יום</th><th class="n">${unit}</th><th class="n">ראשונה</th><th class="n">חוזרים</th><th class="n">% חוזרים</th>${mk ? '<th>מושווה ל</th><th class="n">היו</th><th class="n">הפרש</th>' : ''}</tr>
      ${r.per.map(([d, a, b], i) => `<tr class="go" onclick="yzuRq('${d}','${d}')"><td>${dayName(d)} ${short(d)}${d === D.today ? ' (עד עכשיו)' : ''}</td><td class="n"><b>${f(a + b)}</b></td><td class="n">${f(a)}</td><td class="n">${f(b)}</td><td class="n">${pc(b, a + b)}</td>${mk ? `<td class="muted">${dayName(c.per[i][0])} ${short(c.per[i][0])}</td><td class="n">${f(mk[i])}</td><td class="n" dir="ltr">${a + b - mk[i] > 0 ? '+' : ''}${f(a + b - mk[i])}</td>` : ''}</tr>`).reverse().join('')}</table></div>`}`;
  },
  push: () => {
    const r = pushStats(), tb = o => Object.entries(o).map(([k, [n, on]]) => `<tr><td>${k}</td><td class="n">${f(n)}</td><td class="n">${f(on)}</td><td class="n">${pc(on, n)}</td></tr>`).join('');
    const head = '<tr><th></th><th class="n">נכנסו</th><th class="n">עם פוש</th><th class="n">%</th></tr>';
    return `<h2>התראות - מי יכול לקבל פוש</h2>
    <p class="yzu-def">מצב עכשיו. המכנה הוא <b>מי שנכנס לאפליקציה</b> (מ-20.10), כי רק מי שנכנס יכול להפעיל התראות.</p>
    <div class="yzu-kpis" style="grid-template-columns:repeat(3,1fr)"><div class="kp hl"><small>מחוברים להתראות</small><b>${f(r.on)}</b><div class="dt">${pc(r.on, r.ent)} מ-${f(r.ent)} שנכנסו</div></div>
      <div class="kp"><small>נכנסו בלי פוש</small><b>${f(r.ent - r.on)}</b><div class="dt">לא ידוע אם סירבו או לא ראו את הכרטיס</div></div></div>
    <div class="yzu-cols"><div class="yzu-box"><h3>לפי מכשיר</h3><table>${head}${tb(r.os)}</table><div style="height:10px"></div><table>${head}${tb(r.grp)}</table></div>
      <div class="yzu-box"><h3>נרשמו מההשקה - לפי דרך ההרשמה</h3><table>${head}${tb(r.meth)}</table></div></div>
    ${pushCardHtml()}`;
  },
  use: p => {
    const u = useSum(p), L = ['פחות מ-30 שנ׳', '30 שנ׳-2 דק׳', '2-5 דק׳', '5-15 דק׳', '15-30 דק׳', 'מעל 30 דק׳'];
    const ti = u.in.reduce((a, b) => a + b, 0), to = u.out.reduce((a, b) => a + b, 0);
    return `<h2>כמה זמן נשארים בכל ביקור - ${rangeLabel([p.a, p.b])}</h2>
    <p class="yzu-def">זמן שהמסך היה פתוח בפועל, באפליקציה. "בתוך האפליקציה" = ביקור שבו היה חבר מחובר או בדף הבית. השאר = מסך הפתיחה, הטופס, חלון הכניסה, ומי שמחכה לאישור.</p>
    <div class="yzu-cols"><div class="yzu-box"><h3>בתוך האפליקציה - ${f(ti)} ביקורים</h3>${L.map((l, i) => hb(l, u.in[i], Math.max(1, ...u.in), 'ok')).join('')}<p class="yzu-note">${pc(u.in.slice(2).reduce((a, b) => a + b, 0), ti)} נשארו יותר מ-2 דקות.</p></div>
      <div class="yzu-box"><h3>בהרשמה ובכניסה - ${f(to)} ביקורים</h3>${L.map((l, i) => hb(l, u.out[i], Math.max(1, ...u.out))).join('')}</div></div>`;
  },
  trend: p => {
    const rows = trendRows(p), M = { act: 'מכשירים פעילים', dl: 'הורדות', reg: 'הרשמות', ap: 'אושרו' }, k = S.trendK;
    const mx = Math.max(1, ...rows.map(r => r[k])), many = rows.length > 21;
    return `<h2>לאורך זמן - יום אחרי יום</h2>
    <p class="yzu-def">בוחרים מדד ורואים אותו לפי יום, בתקופה שנבחרה למעלה. ל"הכול" - לבחור תאריכים מ-11.10.</p>
    <div class="yzu-chips">${Object.entries(M).map(([kk, l]) => `<button class="${k === kk ? 'on' : ''}" onclick="yzuSet('trendK','${kk}')">${l}</button>`).join('')}</div>
    <div class="yzu-box">${cbar(rows.map(r => ({ t: `${short(r.k)}: ${r[k]}`, a: 0, b: r[k], ha: 0, hb: r[k] / mx * 100 })).map(c => ({ ...c, a: 0 })), many).replace(/<em>0<\/em>/g, '')}
      <div class="yzu-cdays" style="gap:${many ? 2 : 8}px">${rows.map((r, i) => `<span>${!many || i % 5 === 0 ? short(r.k) : ''}</span>`).join('')}</div></div>
    <div class="yzu-box yzu-tw"><table><tr><th>יום</th>${Object.values(M).map(l => `<th class="n">${l}</th>`).join('')}</tr>
      ${rows.slice().reverse().map(r => `<tr><td>${short(r.k)}</td><td class="n">${f(r.act)}</td><td class="n">${f(r.dl)}</td><td class="n">${f(r.reg)}</td><td class="n">${f(r.ap)}</td></tr>`).join('')}
      <tr class="tot"><td>סה"כ</td><td class="n">-</td><td class="n">${f(rows.reduce((s, r) => s + r.dl, 0))}</td><td class="n">${f(rows.reduce((s, r) => s + r.reg, 0))}</td><td class="n">${f(rows.reduce((s, r) => s + r.ap, 0))}</td></tr></table></div>`;
  },
  land: p => {
    const l = landSum(p), mx = Math.max(1, ...l.perDay.map(x => x[1])), many = l.perDay.length > 21;
    const src = Object.entries(l.src).sort((a, b) => b[1] - a[1]);
    return `<h2>דף הנחיתה - yellowzone.co.il - ${rangeLabel([p.a, p.b])}</h2>
    <p class="yzu-def">מי שנכנס לכתובת מדפדפן מגיע לדף הנחיתה. מי שפותח את האפליקציה מגיע למסך הפתיחה שלה - שני דפים שונים.</p>
    <div class="yzu-kpis" style="grid-template-columns:repeat(4,1fr)">
      <div class="kp hl"><small>ביקורים</small><b>${f(l.sessions)}</b><div class="dt">מובייל ${f(l.mobile)} · מחשב ${f(l.desktop)} (צפיות)</div></div>
      <div class="kp hl"><small>לחצו על חנות</small><b>${f(l.clickSessions)}</b><div class="dt">${pc(l.clickSessions, l.sessions)} מהביקורים</div></div>
      <div class="kp"><small>App Store / Google Play</small><b>${f(l.ios)} / ${f(l.android)}</b><div class="dt">לחיצות</div></div>
      <div class="kp"><small>הגיעו עם סימון מקור</small><b>${f(src.filter(([k]) => k !== 'direct').reduce((s, [, n]) => s + n, 0))}</b><div class="dt">${src.filter(([k]) => k !== 'direct').map(([k, n]) => `${esc(k)} ${n}`).join(' · ') || 'אין'}</div></div></div>
    <div class="yzu-box"><h3>ביקורים ולחיצות על חנות - לפי יום</h3>
      ${cbar(l.perDay.map(([k, v, c]) => ({ t: `${short(k)}: ${v} ביקורים, ${c} לחצו`, a: v - c, b: c, ha: (v - c) / mx * 100, hb: c / mx * 100 })), many)}
      <div class="yzu-cdays" style="gap:${many ? 2 : 8}px">${l.perDay.map(([k], i) => `<span>${!many || i % 5 === 0 ? short(k) : ''}</span>`).join('')}</div>
      <div class="yzu-legend"><span style="--c:var(--yzu-acc)">ביקרו ולא לחצו</span><span style="--c:var(--yzu-blue)">לחצו על חנות</span></div></div>
    ${(() => { const ORD = ['how', 'preview', 'biz', 'final'], NM = { how: 'איך זה עובד', preview: 'תצוגת העסקים', biz: 'העסקים', final: 'סוף הדף' };
      const dp = Object.entries(l.depth).sort((x, y) => (ORD.indexOf(x[0]) + 1 || 99) - (ORD.indexOf(y[0]) + 1 || 99)).map(([k, v]) => [NM[k] || k, v]);   // §708 - גלילה בדף הנחיתה
      return dp.length ? `<div class="yzu-box"><h3>עד לאן גוללים בדף הנחיתה</h3>${dp.map(([k, v]) => hb(esc(k), v, Math.max(1, l.sessions, ...dp.map(x => x[1])), 'acc')).join('')}<p class="yzu-note">מתוך ${f(l.sessions)} ביקורים. כל נקודה נספרת פעם אחת לביקור, כשהיא מופיעה על המסך.${l.depthDays < l.perDay.length ? ' ⚠️ נמדד רק בחלק מהתקופה (מ-§707).' : ''}</p></div>`
        : '<div class="yzu-how">עד לאן גוללים בדף הנחיתה - המדידה נוספה ב-§707; בתקופה שנבחרה עוד אין נתונים.</div>'; })()}`;
  },
  more: () => `<h2>עוד במסך - הכרטיסים הקודמים</h2>
    <p class="yzu-def">הכרטיסים שלא עברו עדיין לתצוגה החדשה, באותו מקור כמו קודם: מאיפה הגיעו לקישור, מאיפה הגיעו לדף הבית, כניסות שנכשלו, ההורדות בתקופה, נרשמים בתקופה, והורדות לפי מקור מהחנויות.</p>
    <div class="yzu-box">⚠️ פתיחת המסך הקודם טוענת הרבה אירועים (עשרות אלפי קריאות) - לפתוח רק כשצריך.<div style="margin-top:10px"><button class="yzu-btn on" onclick="yzuOpenOld()">פתיחת הכרטיסים הקודמים ↗</button></div></div>`,
};

// ── תצוגת טבלה: כל נתוני הלשונית בטבלה אחת, מחולקת לפי הריבועים ──────────────────────────────
function tableView(p) {
  const x = base(), r = statuses(), d = drop(p), rs = retStats(), pu = pushStats(), u = useSum(p), l = landSum(p), tr = trendRows(p);
  const ap = x.fans.filter(m => m.status === 'approved'), st = by(x.fans, m => m.status || 'pending');
  // אותה הגדרה של תמונת המצב: חדש - נכנס לדף הבית אחרי האישור; ותיק - פתח את האפליקציה
  const entered = m => x.isVet(m) ? x.appMem.has(m.id) : !!x.memDays[m.id];
  const devs = Object.keys(x.devDays), dc = by(devs, x.devClass), biz = C.biz() || [], bst = by(biz, b => b.status || 'pending');
  const secs = [
    ['תמונת מצב - חברים (מאז פתיחת האתר)', [['נרשמו אי-פעם', x.fans.length], ['מאושרים', st.approved || 0], ['ממתינים', st.pending || 0], ['נדחו', st.rejected || 0], ['מאושרים שנכנסו לאפליקציה', ap.filter(entered).length], ['מאושרים שעוד לא', ap.filter(m => !entered(m)).length], ['ותיקים מאושרים', ap.filter(x.isVet).length]]],
    ['תמונת מצב - הורדות (מ-11.10)', [['טלפונים שפתחו את האפליקציה', devs.length], ['נשלחה מהם הרשמה', dc.sub || 0], ['נכנסו לחשבון קיים', dc.login || 0], ['לא נרשמו ולא נכנסו', dc.none || 0]]],
    ['חברים פעילים (ימים מלאים, בלי היום)', [['מאושרים', loyStats()[0].ap], ['פעילים בשבוע האחרון', loyStats()[0].w], ['פעילים ב-30 הימים האחרונים', loyStats()[0].m ?? '-']]],
    ['תמונת מצב - עסקים', [['עסקים', biz.length], ['מאושרים', bst.approved || 0], ['ממתינים', bst.pending || 0]]],
    [`מה קרה - ${rangeLabel([p.a, p.b])}`, [['הורדות', p.dl], ['הרשמות', p.reg], ['אושרו', p.ap], ['נדחו', p.rej], ['חברים שנכנסו לדף הבית', p.active], ['מהם חדשים (פעם ראשונה)', p.first], ['מהם חוזרים', p.ret], ['כניסות לדף הנחיתה', l.sessions], ['לחצו להורדה', l.clickSessions], ['טלפונים שפתחו את האפליקציה', p.act],
      ['מההורדות - נרשמו', p.dReg], ['מההורדות - נכנסו לחשבון קיים', p.dLog], ['מההורדות - עוד לא נרשמו', p.dNone],
      ['מהנרשמים - הורידו באותו יום', p.dlw[0]], ['מהנרשמים - הורידו יום לפני', p.dlw[1]], ['מהנרשמים - הורידו 2-3 ימים לפני', p.dlw[2]], ['מהנרשמים - הורידו 4+ ימים לפני', p.dlw[3]], ['מהנרשמים - לא ידוע', p.dlw[4]],
      ['מהנרשמים - אושרו', p.rAp], ['מהנרשמים - כבר נכנסו', p.rEnt], ['מהנרשמים - ממתינים', p.rPend], ['מהנרשמים - נדחו', p.rRej]]],
    [`איפה נושרים - טופס אוהד (${rangeLabel([p.a, p.b])})`, [['פתחו', d.fan.opened], ['שלחו', d.fan.sub], ['עצרו', d.fan.stop], ...FAN_STEPS.map(k => [`עצרו - ${STEP_HE[k]}`, d.fan.at[k] || 0])]],
    [`איפה נושרים - טופס עסק (${rangeLabel([p.a, p.b])})`, [['פתחו', d.biz.opened], ['שלחו', d.biz.sub], ['עצרו', d.biz.stop], ...BIZ_STEPS.map(k => [`עצרו - ${STEP_HE[k]}`, d.biz.at[k] || 0])]],
    ['איפה כל אחד עומד (נרשמו מההשקה)', r.rows.map(x2 => [x2.l, x2.n])],
    [`חזרות (${S.rq.mode === 'mem' ? 'חברים' : 'מכשירים'}, ${short(rs.a)}-${short(rs.b)})`, [['פעילים בטווח', rs.act], ['חוזרים', rs.back], ['חדשים בטווח', rs.newIn], ['מהחדשים חזרו ביום נוסף', rs.nb], ['ממוצע ביום', rs.avg], ['ממוצע ביום - חוזרים', rs.avgRet], ['ממוצע ביום - בפעם הראשונה', rs.avgNew]]],
    [`כניסות לאפליקציה (${rqLabel(S.rq.from, S.rq.to)}, ממוצע ביום)`, (e => [['חברים', e.mem], ['חוזרים', e.ret], ['כניסה ראשונה', e.first], ['מסך ההרשמה - טלפונים', e.reg], ['מסך ההרשמה - פתחו בפעם הראשונה', e.regNew], ['מסך ההרשמה - חזרו', e.regBack], ['מסך ההרשמה - שלחו הרשמה', e.sent], ['דף הנחיתה - ביקורים', e.land]])(entStats(S.rq.from, S.rq.to).avg)],
    ['התראות', [['נכנסו מ-20.10', pu.ent], ['מחוברים להתראות', pu.on], ['בלי התראות', pu.ent - pu.on]]],
    [`כמה זמן נשארים (${rangeLabel([p.a, p.b])})`, ['פחות מ-30 שנ׳', '30 שנ׳-2 דק׳', '2-5 דק׳', '5-15 דק׳', '15-30 דק׳', 'מעל 30 דק׳'].map((lb, i) => [`בפנים: ${lb}`, u.in[i]]).concat(['פחות מ-30 שנ׳', '30 שנ׳-2 דק׳', '2-5 דק׳'].map((lb, i) => [`בהרשמה/כניסה: ${lb}`, u.out[i]]))],
    [`דף הנחיתה (${rangeLabel([p.a, p.b])})`, [['ביקורים', l.sessions], ['לחצו על חנות', l.clickSessions], ['לחיצות App Store', l.ios], ['לחיצות Google Play', l.android]]],
  ];
  return `<div class="yzu-box yzu-tw"><table class="yzu-big"><tr><th>נתון</th><th class="n">כמה</th></tr>
    ${secs.map(([t, rows]) => `<tr class="sec"><td colspan="2">${t}</td></tr>` + rows.map(([lb, n]) => `<tr><td>${lb}</td><td class="n">${f(n)}</td></tr>`).join('')).join('')}
    <tr class="sec"><td colspan="2">לאורך זמן - לפי יום (הורדות / הרשמות / אושרו / פעילים)</td></tr>
    ${tr.slice().reverse().map(rw => `<tr><td>${short(rw.k)}</td><td class="n">${f(rw.dl)} / ${f(rw.reg)} / ${f(rw.ap)} / ${f(rw.act)}</td></tr>`).join('')}</table></div>`;
}

// ── פעולות ─────────────────────────────────────────────────────────────────────────────────
window.yzuSet = (k, v) => {
  if (k === 'table') S.table = !S.table;
  else if (k === 'per') { S.per = v; if (v === 'custom' && !S.from) { S.from = LAUNCH; S.to = D.today; } }
  else S[k] = v;
  C.rerender();
};
window.yzuRq = (a, b) => { S.rq.from = a; S.rq.to = b; C.rerender(); };
window.yzuRqSet = (k, v) => { const q = S.rq; if (!v && k !== 'grp') return; q[k] = v; if (k === 'mode') q.grp = 'all'; if (q.from > q.to) [q.from, q.to] = [q.to, q.from]; if (q.cf && q.ct && q.cf > q.ct) [q.cf, q.ct] = [q.ct, q.cf]; C.rerender(); };
// §840 - השוואה, ומעבר יום/תקופה אחורה וקדימה
window.yzuDay = k => { S.per = 'custom'; S.from = S.to = k; C.rerender(); };
window.yzuDayMore = o => { S.dayMore = o; };
window.yzuCmp = k => { const q = S.rq; if (k === 'custom' && !q.cf) { const c = cmpRange(), ok = c && c.ok; q.cf = ok ? c.a : q.from; q.ct = ok ? c.b : q.to; } q.cmp = k; C.rerender(); };
window.yzuStep = n => { const q = S.rq, k = q.from === q.to ? addDays(q.to, n) : n < 0 ? q.to : addDays(q.to, 1); if (k < MEASURE_FROM || k > D.today) return; q.from = q.to = k; C.rerender(); };
window.yzuReload = () => { X = null; load(true); C.rerender(); };
window.yzuOpenOld = () => C.openOld();

function css() {
  return `<style>
  .yzu{--yzu-ink:#0A2A66;--yzu-muted:#5B6B8C;--yzu-line:#E7E7E0;--yzu-acc:#FFD400;--yzu-acc-soft:#FFF7DB;--yzu-acc-line:#FFE9A3;--yzu-ok:#1B8A4B;--yzu-ok-soft:#E7F6EC;--yzu-bad:#B42318;--yzu-gray:#EEF0F5;--yzu-blue:#3E63B8;color:var(--yzu-ink);font-size:14px}
  .yzu table{width:100%;border-collapse:collapse;font-size:13px}.yzu th,.yzu td{text-align:right;padding:6px 8px;border-top:1px solid var(--yzu-line);vertical-align:top}.yzu th{color:var(--yzu-muted);font-weight:600;font-size:12px;border-top:0}.yzu .n{text-align:left;font-variant-numeric:tabular-nums}.yzu tr.tot td{font-weight:700;background:var(--yzu-gray)}.yzu .muted{color:var(--yzu-muted);font-size:12.5px}
  .yzu-inf{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:var(--yzu-gray);color:var(--yzu-muted);font-size:11px;font-weight:800;font-style:normal;cursor:help;position:relative;vertical-align:1px;margin-inline-start:5px}
  .yzu-inf:hover,.yzu-inf:focus{background:var(--yzu-ink);color:#fff;outline:none}.yzu-tt{display:none;position:absolute;top:20px;inset-inline-end:-8px;width:250px;background:var(--yzu-ink);color:#fff;font-size:12px;font-weight:400;line-height:1.55;padding:8px 10px;border-radius:9px;z-index:20;text-align:right;white-space:normal}.yzu-inf:hover .yzu-tt,.yzu-inf:focus .yzu-tt{display:block}
  .yzu-ov{display:grid;grid-template-columns:1.15fr 1fr .85fr;gap:10px;margin-bottom:12px}@media(max-width:1100px){.yzu-ov{grid-template-columns:1fr}}
  .yzu-ovb,.yzu-day,.yzu-det{background:#fff;border:1px solid var(--yzu-line);border-radius:14px;padding:12px 14px}.yzu-ovb h3{margin:0 0 8px;font-size:14px;display:flex;justify-content:space-between;align-items:center}.yzu-ovb h3 b{font-size:22px}
  .yzu-ovs{display:flex;height:10px;border-radius:6px;overflow:hidden;margin-bottom:8px;background:var(--yzu-gray)}.yzu-ovr{display:flex;gap:12px;flex-wrap:wrap;font-size:12.8px;color:var(--yzu-muted)}.yzu-ovr b{color:var(--yzu-ink);font-size:14px}.yzu-ovr span::before,.yzu-legend span::before{content:'';display:inline-block;width:9px;height:9px;border-radius:3px;margin-inline-end:5px;background:var(--c)}
  .yzu-ovn{font-size:12.5px;color:var(--yzu-muted);margin-top:8px;line-height:1.6;border-top:1px dashed var(--yzu-line);padding-top:7px}.yzu-ovn .eq{display:block;background:var(--yzu-gray);border-radius:8px;padding:6px 9px;margin:4px 0;color:var(--yzu-ink);font-size:13px}.yzu-ovn ul{margin:4px 0 0;padding-inline-start:18px}
  .yzu-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:4px 0 10px}.yzu-pbar,.yzu-chips,.yzu-tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.yzu-chips{margin-bottom:10px}
  .yzu-pbar button,.yzu-chips button,.yzu-btn{font:inherit;font-size:13px;border:1px solid var(--yzu-line);background:#fff;border-radius:999px;padding:5px 12px;cursor:pointer;color:var(--yzu-ink)}.yzu-pbar button.on,.yzu-chips button.on,.yzu-btn.on{background:var(--yzu-ink);color:#fff;border-color:var(--yzu-ink)}
  .yzu input[type=date]{font:inherit;font-size:13px;padding:4px 7px;border-radius:9px;border:1px solid var(--yzu-line);background:#fff;color:var(--yzu-ink);color-scheme:light}
  .yzu-note{font-size:12.5px;color:var(--yzu-muted);line-height:1.6;margin:6px 0 0}.yzu-def{margin:0 0 12px;color:var(--yzu-muted);font-size:13.5px;line-height:1.6}
  .yzu-day{margin-bottom:12px}.yzu-day h2,.yzu-det h2{margin:0 0 10px;font-size:17px}
  .yzu-kpis{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin-bottom:10px}@media(max-width:1100px){.yzu-kpis{grid-template-columns:repeat(4,1fr)!important}}@media(max-width:600px){.yzu-kpis{grid-template-columns:repeat(2,1fr)!important}}
  .yzu .kp{border:1px solid var(--yzu-line);border-radius:12px;padding:9px 11px;background:#FCFCFA}.yzu .kp small{display:block;font-size:12px;color:var(--yzu-muted)}.yzu .kp b{display:block;font-size:22px;font-weight:800;margin:2px 0}.yzu .kp .dt{font-size:11.5px;color:var(--yzu-muted)}.yzu .kp .dt.up{color:var(--yzu-ok)}.yzu .kp .dt.down{color:var(--yzu-bad)}.yzu .kp.hl{border-color:var(--yzu-acc-line);background:var(--yzu-acc-soft)}
  .yzu-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:900px){.yzu-cols{grid-template-columns:1fr}}
  .yzu-box{border:1px solid var(--yzu-line);border-radius:12px;padding:12px;background:#FCFCFA;min-width:0;margin-bottom:12px}.yzu-box h3{font-size:14px;margin:0 0 10px}.yzu-tw{overflow-x:auto}
  .yzu .flow{font-size:13px;line-height:1.9}.yzu .flow.sep{border-top:1px dashed var(--yzu-line);margin-top:6px;padding-top:6px}.yzu .g{color:var(--yzu-ok);font-weight:700}.yzu .y{color:#8A6A00;font-weight:700}.yzu .r,.yzu .d{color:var(--yzu-bad);font-weight:700}.yzu .w{color:#8A6A00;font-weight:700}
  .yzu-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin-bottom:12px}
  .yzu-tile{background:#fff;border:2px solid var(--yzu-line);border-radius:14px;padding:10px 12px;cursor:pointer;text-align:right;font:inherit;color:inherit}.yzu-tile.on{border-color:var(--yzu-ink);box-shadow:0 2px 8px rgba(10,42,102,.12)}
  .yzu-tile .nm{font-size:13px;font-weight:700;display:flex;justify-content:space-between;gap:6px}.yzu-tile .nm i{font-style:normal;font-size:11px;font-weight:600;color:var(--yzu-muted);background:var(--yzu-gray);border-radius:6px;padding:0 5px;white-space:nowrap}.yzu-tile .nm .yzu-inf{margin-inline-start:4px;background:var(--yzu-gray);padding:0}
  .yzu-tile .big{font-size:22px;font-weight:800;margin:6px 0 2px}.yzu-tile .big small{font-size:12px;color:var(--yzu-muted);font-weight:500}.yzu-tile .pct{font-size:12px;color:var(--yzu-muted);line-height:1.5}
  .yzu-hb{display:grid;grid-template-columns:170px 1fr 54px;gap:8px;align-items:center;font-size:13px;margin-bottom:6px}.yzu-tr{height:15px;background:var(--yzu-gray);border-radius:4px;overflow:hidden}.yzu-tr i{display:block;height:100%;background:var(--yzu-blue);border-radius:4px}.yzu-tr i.hot{background:var(--yzu-bad)}.yzu-tr i.ok{background:var(--yzu-ok)}.yzu-tr i.acc{background:var(--yzu-acc)}.yzu-hb b{text-align:left}
  .yzu-fun{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}.yzu-fs{display:grid;grid-template-columns:200px 1fr;gap:12px;align-items:center;border:1px solid var(--yzu-line);border-radius:12px;padding:10px 12px;background:#FCFCFA}.yzu-fs .lbl{font-size:13px;color:var(--yzu-muted)}.yzu-fs .lbl b{display:block;font-size:22px;color:var(--yzu-ink);font-weight:800}.yzu-fs .u{font-size:11px;background:var(--yzu-gray);border-radius:6px;padding:0 5px;margin-inline-start:4px}
  .yzu-fs .bar{height:12px;background:var(--yzu-gray);border-radius:6px;overflow:hidden}.yzu-fs .bar i{display:block;height:100%;background:var(--yzu-acc)}.yzu-fs .gap{font-size:12.5px;color:var(--yzu-muted);margin-top:6px;line-height:1.6}
  .yzu-how{background:var(--yzu-acc-soft);border:1px solid var(--yzu-acc-line);border-radius:10px;padding:8px 10px;font-size:12.8px;line-height:1.6}
  .yzu-cbar{display:flex;align-items:flex-end;height:160px;padding:20px 4px 0;border-bottom:1px solid var(--yzu-line)}.yzu-cbar .c{flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%;position:relative}.yzu-cbar .c i{display:block}.yzu-cbar .c i.f{background:var(--yzu-acc)}.yzu-cbar .c i.r{background:var(--yzu-blue)}.yzu-cbar .c em{position:absolute;top:-18px;left:0;right:0;text-align:center;font-style:normal;font-size:11px;color:var(--yzu-muted)}
  .yzu-cdays{display:flex;padding:4px 4px 0}.yzu-cdays span{flex:1;text-align:center;font-size:11px;color:var(--yzu-muted)}.yzu-legend{display:flex;gap:14px;font-size:12.5px;color:var(--yzu-muted);margin-top:8px}
  .yzu .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-inline-end:6px}
  .yzu-pick{background:var(--yzu-gray);border-radius:12px;padding:10px 12px;margin-bottom:12px}.yzu-pk{display:inline-flex;align-items:center;gap:5px;font-size:13px;flex-wrap:wrap}.yzu-chips button:disabled{opacity:.35;cursor:default}
  .yzu-vs{font-size:12px;font-weight:700;color:var(--yzu-muted)}.yzu-vs.up{color:var(--yzu-ok)}.yzu-vs.dn{color:#8A6A00}
  .yzu .go{cursor:pointer}.yzu tr.go:hover td{background:var(--yzu-acc-soft)}.yzu-cbar .c.go:hover{background:var(--yzu-acc-soft)}.yzu-cbar .c u{position:absolute;left:-2px;right:-2px;height:0;border-top:2px dashed var(--yzu-ink);pointer-events:none}
  .yzu-was b.up{color:var(--yzu-ok)}.yzu-was b.dn{color:var(--yzu-bad)}.yzu .kp .yzu-was b{display:inline;font-size:13.5px;margin:0}.yzu .kp .dt b.k{display:inline;font-size:12px;color:var(--yzu-ink)}.yzu-ch3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:10px}.yzu-ch>b{font-size:12.5px}.yzu-cbar.sm{height:110px}.yzu-ch .yzu-legend{gap:8px;flex-wrap:wrap;font-size:11.5px}.yzu-cbar .c.sel{background:var(--yzu-acc-soft);outline:2px solid var(--yzu-ink);outline-offset:1px;border-radius:4px}.yzu-cdays span.sel{font-weight:800;color:var(--yzu-ink)}@media(max-width:600px){.yzu-ch3{grid-template-columns:1fr}}
  .yzu-tr i.ink{background:var(--yzu-ink)}.yzu-what{display:grid;grid-template-columns:1fr 1fr;gap:10px}.yzu-what .yzu-kpis{margin-bottom:6px;grid-template-columns:repeat(3,1fr)!important}.yzu-what .kp b{font-size:26px}.yzu-was{font-size:11.5px;color:var(--yzu-muted);margin-top:3px}.yzu-more{margin-top:10px}.yzu-more summary{cursor:pointer;font-size:13px;font-weight:700;margin-bottom:8px}@media(max-width:1000px){.yzu-what{grid-template-columns:1fr}}
  .yzu-big tr.sec td{background:var(--yzu-ink);color:#fff;font-weight:700}
  </style>`;
}

// ── שיתוף עם לשונית "מעקבים" (admin-trackers.js) - אותם נתונים טעונים, בלי קריאות נוספות ──────────
export const shared = {
  get C() { return C; }, get D() { return D; }, base: () => base(),
  dk, addDays, dayList, dayDiff, short, f, pc, W, inf, hb, esc, css, LAUNCH, MEASURE_FROM, liveKeys, liveNote,
};
