// ══ §867 — מרכז הניהול · "עסקאות" (§616) ═══════════════════════════════════════════════════
// רשימה אחת לכל העסקאות: קוד לקנייה בקופה (חנות), פנייה לבעל מקצוע (מעמד המכירה), הזמנות אונליין בקוד הקופון,
// ומה שהיה עד עכשיו (מימושים בקוד בחנות של §816). מקרא סטטוסים לכל דרך רכישה, סינון לפי עסק / אוהד / יום / סטטוס.
// הנתונים: הוורקר (/deals-admin - עסקאות + ישנות + המתג; /admin-shops redemptions - הזמנות אונליין, כמו במרכז הנתונים).
// המתג (settings/deals): כבוי / בדיקה (רק בודקים) / פעיל. כבוי = אף אוהד ובעל עסק לא רואים כלום.
// §1045: לשונית "מטבעות ומתנות" - admin-coins.js. בפרטי עסקה: מתי האוהד אומר שקנה, ותאריך שתואם עם בעל מקצוע.
import { coinsTab } from './admin-coins.js?v=1052';
let C = null, root = null, CT = null;
let MD = null, mdMsg = '', DEF = {};   // §1087 - טיוטת הנוסחים, והנוסחים המקוריים מהשרת
let RD = null;   // טיוטת ההגדרות של הכללים והתזכורות, עד ששומרים
let ROWS = [], CFG = { mode: 'off', testers: [] }, loaded = false, busy = '', err = '', onlineErr = '', onlineBusy = false, msg = '';
// §1040 - רמי (20.12): דף תפעולי. "לטיפול" = מה שמחכה לי; "כל העסקאות" = כל ההיסטוריה לפי ימים; "הושלמו" = מה שבוצע, לפי יום / עסק / אוהד.
const F = { kind: '', step: '', st: '', q: '', from: '', to: '' };
let view = 'all', group = 'day', rank = 'n', openId = '', draft = { amount: '', text: '', fanQ: '' }, rowMsg = '', rowBusy = false;
const openGroups = new Set();
// מה לראות בתוך עסק / אוהד פתוח (רמי, 20.12: "לראות על העסק את כל העסקאות ולבחור מה לראות"). groupPick: מזהה הקבוצה ← הבחירה
const groupPick = {};
const PICKS = [['done', 'בוצעו', (r) => isDone(r)], ['wait', 'מחכות לעדכון', (r) => OPEN.includes(r.status)], ['care', 'בבירור או בעיה', (r) => r.status === 'dispute' || isProb(r)], ['no', 'לא בוצעו או בוטלו', (r) => r.status === 'no' || r.status === 'cancelled'], ['code', 'קוד שלא הוזן', (r) => r.status === 'code' || r.status === 'expired'], ['legacy', 'מימוש ישן', (r) => r.status === 'legacy']];
function groupBody(id, rs) {
  const av = PICKS.map(([k, l, fn]) => [k, l, rs.filter(fn)]).filter((x) => x[2].length), cur = av.find((x) => x[0] === groupPick[id]), show = cur ? cur[2] : rs, sum = sumOf(show);
  return `<div class="flt gp"><div>${[['', 'הכול', rs], ...av].map(([k, l, a]) => `<button class="b${(cur ? cur[0] : '') === k ? ' on' : ''}" data-pick="${k}" data-gid="${esc(id)}">${l} (${a.length})</button>`).join('')}</div>${sum ? `<b style="font-size:14px">${money(sum)}</b>` : ''}</div>` + show.map((r) => rowHtml(r, true)).join('');
}
let testerQ = '';
const DAY = 24 * 3600e3;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dt = (v) => (v ? new Date(v).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-');
const dm = (v) => new Date(v).toLocaleDateString('he-IL', { timeZone: 'Asia/Jerusalem', weekday: 'long', day: 'numeric', month: 'numeric', year: '2-digit' });
const hm = (v) => new Date(v).toLocaleTimeString('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit' });
const dayKey = (v) => (v ? new Date(v).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }) : '');
const money = (n) => Number(n).toLocaleString('he-IL') + ' ₪';

// ── המקרא: סטטוסים לפי דרך רכישה (רמי, 15.12: "תשים לי מקרא... והסבר על הסטטוסים בכל דרך רכישה") ──
export const KINDS = { store: 'חנות פיזית', sale: 'בעל מקצוע', online: 'אונליין' };
export const STATUS = {
  store: [
    ['code', 'קוד פתוח', 'האוהד לחץ "קוד לקנייה בקופה". הקוד תקף 15 דקות ועוד לא הוזן בחנות.', 'g'],
    ['expired', 'קוד פג', 'עברו 15 דקות והקוד לא הוזן. לא נכנס לרשימת העסקאות. האוהד נשאל באפליקציה: "קנית או רק בדקת?"', 'g'],
    ['eligible', 'זכאי, עוד לא יודעים אם קנה', 'העובד הזין את הקוד וראה "זכאי", ועוד לא סימן מה קרה. מסך הקופה נעול עד שיסמן, וגם האוהד נשאל אם קנה.', 'y'],
    ['fanSaid', 'האוהד אומר שקנה, העסק עוד לא אישר', 'האוהד עדכן שקנה. אם הקוד לא הוזן הוא חייב לצרף קבלה, או סכום ומתי בדיוק, והעסק רואה אותם ומשווה לקופה.', 'y'],
    ['dispute', 'בבירור', 'האוהד אומר שקנה והעסק סימן שלא. לא משנה מתי העסק סימן, גם אחרי שבוע. אתה רואה את הקבלה ומחליט.', 'y'],
    ['later', 'בוצעה, ממתינה לסכום', 'העסק סימן שבוצעה עסקה, הסכום יגיע אחר כך. האוהד כבר זכאי למטבעות.', 'y'],
    ['closed', 'הושלמה', 'בוצעה עסקה עם סכום. האוהד זכאי למטבעות.', 'b'],
    ['no', 'לא בוצעה', 'העסק או האוהד אמרו שלא הייתה קנייה. אם העסק אמר - האוהד מקבל הודעה, ויכול ללחוץ "כן קניתי" או לכתוב לנו.', 'g'],
    ['legacy', 'מימוש ישן', 'מימוש בקוד בחנות מלפני הקוד החדש (ההטבה הבלעדית, §816). אז העסק רק אישר זכאות ולא נשאל אם בוצעה עסקה.', 'g'],
  ],
  sale: [
    ['lead', 'פנייה, מחכה לעדכון', 'אוהד מחובר פנה מהכרטיס בוואטסאפ או בחיוג. בעל העסק קיבל הודעה מיד ועוד לא עדכן.', 'y'],
    ['progress', 'במהלך, עוד לא נסגרה', 'בעל העסק או האוהד עדכנו שהם בקשר ועוד לא סגרו. אם בחרו תאריך, שואלים שוב רק אחריו.', 'y'],
    ['fanSaid', 'האוהד עדכן שסגרו, ממתינה לבעל העסק', 'האוהד סימן שנסגרה עסקה, או שזה סומן בקישור שבוואטסאפ. בעל העסק קיבל בקשה לאשר. מטבעות רק אחרי האישור שלו.', 'y'],
    ['later', 'נסגרה, ממתינה לסכום', 'בעל העסק אישר שנסגרה עסקה, הסכום יגיע אחר כך. האוהד זכאי למטבעות.', 'y'],
    ['closed', 'הושלמה', 'בעל העסק אישר שההזמנה נסגרה, עם סכום. האוהד זכאי למטבעות כבר מהסגירה, גם אם העבודה בעוד כמה חודשים.', 'b'],
    ['cancelled', 'בוטלה', 'ההזמנה נסגרה ואחר כך בוטלה. המטבעות עליה ירדו, והאוהד קיבל הודעה. הוא יכול לומר שלא בוטלה, עם קבלה או צילום מסך של השיחה (ומי שאין לו כותב לנו מה סיכמו), ואז זה עובר לבירור. גם בעל העסק רואה מה צורף.', 'g'],
    ['no', 'לא נסגרה', 'בעל העסק או האוהד אמרו שלא נסגרה עסקה. אם בעל העסק אמר - האוהד מקבל הודעה, ויכול ללחוץ "כן סגרנו" או לכתוב לנו.', 'g'],
    ['dispute', 'בבירור', 'האוהד אומר שסגרו ובעל העסק אומר שלא, או שבוטלה. צריך לברר מולם - בלי מטבעות עד שמתברר.', 'y'],
  ],
  online: [
    ['cancelled', 'בוטלה', 'הלקוח ביטל או החזיר את ההזמנה. אם האוהד כבר קיבל מטבעות, הם יורדים לו.', 'g'],
    ['assigned', 'אושרה', 'הזמנה בקוד הקופון באתר של העסק, ויודעים מי האוהד שקנה: אתה אישרת, או שהטלפון בהזמנה תואם לחבר מאושר אחד. האוהד זכאי למטבעות.', 'b'],
    ['nofan', 'לא חבר שלנו', 'קנו בקוד הקופון, ובדקת שזה לא חבר מאושר. הקנייה נספרת לעסק, בלי מטבעות.', 'g'],
    ['order', 'מחכה לאישור האוהד', 'הזמנה בקוד הקופון באתר, אבל עוד לא אישרת מי האוהד שקנה. לוחצים על ההזמנה ובוחרים.', 'y'],
  ],
};
// פנייה שעודכן בה "עוד לא נסגרה" = במהלך (השדה notYetAt / fanSaid.notyet; במסד הסטטוס נשאר lead)
const stKey = (r) => (r.status === 'lead' && (r.notYetAt || (r.fanSaid && r.fanSaid.outcome === 'notyet')) ? 'progress' : r.status);
const FLAGS = [['old', 'חריג', 'עברו {s} ימים בלי עדכון (בפנייה לבעל מקצוע: {p}). "במהלך" הוא עדכון, וממנו סופרים מחדש. עוברת לבד ל"לטיפול". את מספר הימים משנים בהגדרות.'], ['problem', 'האוהד דיווח על בעיה', 'האוהד לחץ "בעיה בקבלת ההטבה". הפנייה עצמה נמצאת גם ב"פניות".']];
const OPEN = ['eligible', 'later', 'lead', 'fanSaid'];
const stOf = (r) => (STATUS[r.kind] || []).find((s) => s[0] === stKey(r)) || [r.status, r.status, '', 'g'];
// אחרי כמה ימים בלי עדכון העסקה עוברת לרמי כחריג (רמי, 25.12: 5 ימים, גם בבעל מקצוע. "במהלך" הוא עדכון, וממנו סופרים מחדש)
const LIM = { store: 5, sale: 5, ok: 2 };   // נטען מההגדרות (settings/deals)
const limOf = (kind, k) => (kind !== 'sale' ? LIM.store : ['lead', 'progress'].includes(k) ? LIM.sale : k === 'fanSaid' ? LIM.ok : LIM.store);
const nx = (kind, k, x) => x.replace('{d}', limOf(kind, k));
const lm = (x) => x.replace('{s}', LIM.store).replace('{p}', LIM.sale);
const openSince = (r) => r.since || (r.kind === 'store' ? r.eligibleAt || r.at : waitSince(r));   // since - מהוורקר
const openDays = (r) => Math.floor((Date.now() - openSince(r)) / DAY);
const isOld = (r) => OPEN.includes(r.status) && Date.now() - openSince(r) >= limOf(r.kind, stKey(r)) * DAY;
const isProb = (r) => !!(r.problem && !r.problem.doneAt);
const isDone = (r) => ['closed', 'later', 'assigned', 'order', 'nofan'].includes(r.status);
const isSnoozed = (r) => !!(r.followAt && r.followAt > Date.now());
const isDue = (r) => !!(r.followAt && r.followAt <= Date.now());
const biz = (id) => (C.businesses() || []).find((b) => b.id === id) || {};
const owner = (id) => { const b = biz(id); return [b.ownerFirst, b.ownerLast].filter(Boolean).join(' '); };
// הקבוצות של "לטיפול", לפי דחיפות. עסקה מופיעה פעם אחת - בקבוצה הראשונה שמתאימה לה
const TODO = [
  ['due', 'לחזור היום', 'קבעת לחזור לעסקאות האלה.', isDue],
  ['decide', 'להחליט', 'העסק והאוהד לא מסכימים, העסק לא ענה לאוהד, או שהאוהד דיווח על בעיה.', (r) => r.status === 'dispute' || isProb(r) || (r.status === 'fanSaid' && isOld(r))],
  ['order', 'לאשר אוהד', 'הזמנות מהאתר שצריך לאשר מי קנה.', (r) => r.status === 'order'],
  ['old', 'חריגים, אין עדכון', 'הזמן עבר ואף אחד לא עדכן. מדברים עם העסק.', isOld],
  ['wait', 'מחכות', 'עוד בזמן, לא צריך לעשות כלום.', (r) => OPEN.includes(r.status)],
];
// משפט אחד: למה זה אצלי. והכפתור שפותר את זה
const why = (r) => {
  const k = todoOf(r);
  if (isProb(r) && r.status !== 'dispute') return 'האוהד דיווח: ' + [r.problem.reason, r.problem.text].filter(Boolean).join(' - ');
  if (r.status === 'dispute') return `האוהד אומר ${r.kind === 'sale' ? 'שסגרו' : 'שקנה'}${r.fanSaid && r.fanSaid.amount ? ' ב-' + money(r.fanSaid.amount) : ''}${filesN(r) ? ' וצירף קבלה' : ''}. העסק אומר ${r.cancelledAt ? 'שההזמנה בוטלה' : 'שלא'}.`;
  if (r.status === 'fanSaid') return `${r.fanSaid.via === 'wa' ? 'סומן בקישור שבוואטסאפ' : 'האוהד אומר'} ${r.kind === 'sale' ? 'שסגרו' : 'שקנה'}${r.fanSaid.amount ? ' ב-' + money(r.fanSaid.amount) : ''}${filesN(r) ? ' וצירף קבלה' : ''}. העסק לא עונה כבר ${ago(waitSince(r))}.`;
  if (r.status === 'order' && r.phoneHits.length) return `אותו טלפון כמו ${r.phoneHits.map((h) => h.name + (h.status === 'approved' ? '' : ' (עוד לא מאושר)')).join(', ')}.`;
  if (r.status === 'order') { const o = r.openers, n = o.length + r.openersMore, s = o.find((x) => x.same); return s ? `${s.name}: אותו שם כמו בהזמנה, ו${openTxt(s)}.` : r.cand ? `יש אוהד עם אותו שם: ${r.cand.name}.${r.noOpens ? '' : ' הקוד לא נפתח אצלו לפני הקנייה.'}` : n ? (n === 1 ? `${o[0].name}: ${openTxt(o[0])}.` : `${n} אוהדים פתחו את הקוד לפני הקנייה.`) : 'לא ידוע מי קנה.'; }   // §1055
  if (r.status === 'later') return (r.kind === 'sale' ? 'נסגרה' : 'בוצעה') + ', אבל העסק לא כתב סכום.';
  return k === 'due' ? 'קבעת לחזור לזה היום.' : `אף אחד לא עדכן מה קרה כבר ${ago(waitSince(r))}.`;
};
// §1055 - פתיחת קוד לפני קנייה. פתיחה בלי שם זהה היא רמז בלבד, ולכן אין לה כפתור אישור מהיר
const before = (m) => { const a = Math.abs(m), t = a < 1 ? 'רגע' : a < 60 ? (a === 1 ? 'דקה' : a + ' דקות') : a < 1440 ? (Math.round(a / 60) === 1 ? 'שעה' : Math.round(a / 60) === 2 ? 'שעתיים' : Math.round(a / 60) + ' שעות') : Math.round(a / 1440) === 1 ? 'יום' : Math.round(a / 1440) === 2 ? 'יומיים' : Math.round(a / 1440) + ' ימים'; return t + (m < 0 ? ' אחרי הקנייה' : ' לפני הקנייה'); };
const openTxt = (o) => `${o.copied ? 'הקוד הועתק' : o.site ? 'הקוד נפתח, וגם האתר,' : 'הקוד נפתח'} ${before(o.mins)}`;
const quick = (r) => {
  const q = (a, l, x = '') => `<button class="b${x ? '' : ''} m" data-quick="${esc(r.id)}" data-act="${a}"${x}${rowBusy ? ' disabled' : ''}>${l}</button>`, k = todoOf(r), tel = biz(r.bizId).ownerPhone;
  if (r.status === 'order') { const c = r.phoneHits.find((h) => h.status === 'approved') || r.openers.find((o) => o.same && okFan(o)) || (okFan(r.cand) && r.cand) || null; return (c ? q('buyer', 'לאשר: ' + esc(c.name), ` data-m="${esc(c.id)}"`) : '') + q('', c ? 'אוהד אחר' : r.openers.length ? 'לראות מי פתח' : 'לבחור אוהד'); }
  if (k === 'decide') return q('', r.status === 'dispute' || r.status === 'fanSaid' ? 'לראות ולהחליט' : 'לטפל בבעיה');
  return tel ? q('wa', 'וואטסאפ לעסק') + q('call', 'חיוג') : q('', 'לפתוח');
};
let todoTab = '';
const todoOf = (r) => (isSnoozed(r) ? 'snooze' : (TODO.find((x) => x[3](r)) || [''])[0]);

// ── התהליך (רמי, 21.12: "לכל סוג צריך להיות תהליך שונה... לראות את כל התהליך ואיפה היא עכשיו") ──
// לכל סוג השלבים שלו. כל סטטוס שייך לשלב אחד: או שהעסקה מחכה בו (wait = למי), או שהיא נגמרה בו (end). next = מה יכול לקרות מכאן.
const FLOW = {
  store: { steps: ['האוהד פותח קוד לקנייה', 'הזנת הקוד בקופה', 'קנה או לא? העסק והאוהד מעדכנים', 'סכום הקנייה'], at: {
    code: { s: 2, wait: 'העובד בקופה', next: ['העובד מזין את הקוד ← עוברת לשלב 3', 'עוברות 15 דקות בלי שהוזן ← הקוד פג ולא נכנס לרשימה'] },
    expired: { s: 2, end: 'הקוד לא הוזן, אין עסקה. אם האוהד אומר שבכל זאת קנה - זה עובר לאישור העסק.' },
    eligible: { s: 3, wait: 'העובד בקופה ולאוהד', next: ['העובד מסמן "בוצעה" ← הושלמה, או שלב 4 אם חסר סכום', 'האוהד אומר שקנה והעסק שותק ← העסק מקבל פוש לאשר', 'העובד מסמן "לא בוצעה" ← נסגרת, והאוהד יכול לערער', 'האוהד אומר שלא קנה ← נסגרת', 'אף אחד לא מעדכן {d} ימים ← חריג, עוברת אליך'] },
    fanSaid: { s: 3, wait: 'העסק', next: ['העסק מאשר ← האוהד מקבל מטבעות', 'העסק אומר שלא ← בבירור אצלך', 'העסק שותק {d} ימים ← חריג, עוברת אליך, עם הקבלה של האוהד'] },
    dispute: { s: 3, wait: 'ההחלטה שלך', next: ['אתה קובע שבוצעה ← האוהד מקבל מטבעות', 'אתה קובע שלא בוצעה ← נגמרת, בלי מטבעות'] },
    no: { s: 3, end: 'לא בוצעה עסקה. בלי מטבעות.' },
    later: { s: 4, wait: 'בעל העסק', next: ['מזינים סכום ← הושלמה'] },
    closed: { s: 5 } } },
  sale: { steps: ['האוהד פונה לבעל המקצוע', 'נסגרה עסקה? שניהם מעדכנים', 'בעל העסק מאשר', 'סכום העסקה'], at: {
    lead: { s: 2, wait: 'בעל העסק ולאוהד', next: ['בעל העסק אומר שנסגרה ← עם סכום: הושלמה. בלי סכום: שלב 4', 'האוהד אומר שנסגרה ← שלב 3, לאישור בעל העסק', 'אחד מהם אומר "עוד לא, אנחנו בקשר" ← במהלך, ושואלים שוב אחרי התאריך שבחרו', 'האוהד אומר שלא נסגרה ← נסגרת', 'בעל העסק אומר שלא נסגרה ← נסגרת, והאוהד יכול לערער', 'אין עדכון ← פוש לשניהם. אחרי {d} ימים חריג, עוברת אליך'] },
    progress: { s: 2, wait: 'בעל העסק ולאוהד', next: ['בעל העסק אומר שנסגרה ← עם סכום: הושלמה. בלי סכום: שלב 4', 'האוהד אומר שנסגרה ← שלב 3, לאישור בעל העסק', 'האוהד אומר שלא נסגרה ← נסגרת', 'בעל העסק אומר שלא נסגרה ← נסגרת, והאוהד יכול לערער', 'אין עדכון ← פוש לשניהם. אחרי {d} ימים חריג, עוברת אליך'] },
    no: { s: 2, end: 'לא נסגרה עסקה. בלי מטבעות.' },
    fanSaid: { s: 3, wait: 'בעל העסק', next: ['מאשר ← האוהד מקבל מטבעות', 'אומר שלא נסגרה ← בבירור אצלך', 'שותק {d} ימים ← חריג, עוברת אליך, עם מה שהאוהד צירף'] },
    dispute: { s: 3, wait: 'ההחלטה שלך', next: ['אתה קובע שבוצעה ← האוהד מקבל מטבעות', 'אתה קובע שלא בוצעה ← נגמרת, בלי מטבעות'] },
    later: { s: 4, wait: 'בעל העסק', next: ['מזינים סכום ← הושלמה', 'ההזמנה בוטלה ← נגמרת, והמטבעות יורדים'] },
    cancelled: { s: 4, end: 'ההזמנה בוטלה אחרי שנסגרה. המטבעות ירדו.' },
    closed: { s: 5 } } },
  online: { steps: ['הזמנה באתר עם קוד הקופון', 'מזהים מי האוהד שקנה'], at: {
    order: { s: 2, wait: 'האישור שלך', next: ['בוחרים את האוהד ← הושלמה, האוהד זכאי למטבעות', 'ההזמנה בוטלה באתר ← נגמרת, בלי מטבעות'] },
    cancelled: { s: 2, end: 'ההזמנה בוטלה או הוחזרה.' },
    nofan: { s: 2, end: 'הקונה הוא לא חבר מאושר. בלי מטבעות.' },
    assigned: { s: 3 } } },
};
const SAYS = [['אומר שכן', 'אומר שכן', 'הושלמה, האוהד מקבל מטבעות'], ['אומר שכן', 'לא ענה', 'הושלמה. האישור של העסק מספיק'], ['לא ענה', 'אומר שכן', 'פוש לעסק לאשר. אחרי {s} ימים חריג, עוברת אליך'], ['אומר שלא', 'אומר שכן', 'בבירור. אתה מחליט, עם הקבלה של האוהד'], ['אומר שלא', 'לא ענה', 'נסגרת. האוהד מקבל הודעה ויכול לערער'], ['לא ענה', 'אומר שלא', 'נסגרת. האוהד הוא זה שמוותר על המטבעות'], ['לא ענה', 'לא ענה', 'פוש לשניהם, ואז חריג שעובר אליך: חנות אחרי {s} ימים, בעל מקצוע אחרי {p}']];
const flowOf = (r) => (r.legacy ? null : (FLOW[r.kind] || { at: {} }).at[stKey(r)] || null);
// "לא נסגרה" אחרי שהאוהד אמר שכן - נגמרה בשלב האישור, לא בשלב העדכון
const stepAt = (r) => { const f = flowOf(r); return f ? (r.kind === 'sale' && r.status === 'no' && r.fanSaid && r.fanSaid.outcome === 'done' ? 3 : f.s) : 0; };
const waitSince = (r) => +new Date({ eligible: r.eligibleAt, later: r.decidedAt, progress: Math.max(r.notYetAt || 0, r.fanSaid ? +new Date(r.fanSaid.at) || 0 : 0), fanSaid: r.fanSaid && r.fanSaid.at, dispute: r.decidedAt }[stKey(r)] || r.at);
const ago = (t) => { const m = Math.max(0, Math.floor((Date.now() - t) / 60e3)), h = Math.floor(m / 60), d = Math.floor(h / 24); return d > 1 ? d + ' ימים' : d === 1 ? 'יום' : h > 1 ? h + ' שעות' : h === 1 ? 'שעה' : m > 1 ? m + ' דקות' : 'דקה'; };
const BY = { staff: 'העובד בקופה', link: 'בעל העסק', owner: 'בעל העסק', mgr: 'המנהל', wa: 'בקישור שבוואטסאפ', admin: 'אתה', fan: 'האוהד' };
function stepNote(r, n) {   // מה קרה בכל שלב שכבר עבר: מתי, ומי
  const by = BY[r.decidedBy] || 'העסק', said = r.fanSaid && r.fanSaid.outcome, S = (t, x) => [t ? dt(t) : '', x].filter(Boolean).join(' · ');
  if (n === 1) return S(r.at, r.kind === 'sale' ? (r.via === 'call' ? 'בטלפון' : 'בוואטסאפ') : r.orderNo ? 'הזמנה ' + r.orderNo : '');
  if (r.kind === 'online') return r.status === 'cancelled' ? S(r.cancelAt, 'ההזמנה בוטלה') : r.fanName ? (r.byPhone ? 'זוהה לפי הטלפון: ' : 'אישרת: ') + r.fanName + (r.own ? ' (בעל העסק, בלי מטבעות)' : '') : r.status === 'nofan' ? 'סימנת: לא חבר שלנו' : '';
  if (r.kind === 'store') return n === 2 ? S(r.eligibleAt, r.eligibleAt ? 'זכאי להטבה' : 'הקוד לא הוזן, האוהד אמר שקנה') : n === 3 ? S(r.decidedAt, `${by}: ${r.status === 'no' ? 'לא בוצעה' : 'בוצעה'}`) : S(r.amountAt, r.amount != null ? money(r.amount) : '');
  if (n === 4 && r.status === 'cancelled') return S(r.cancelledAt, `${by}: ההזמנה בוטלה`);
  if (n === 2) return said === 'done' ? S(r.fanSaid.at, (r.fanSaid.via === 'wa' ? 'בקישור שבוואטסאפ' : 'האוהד') + ': נסגרה' + (r.fanSaid.amount ? ', ' + money(r.fanSaid.amount) : '')) : S(r.decidedAt, `${by}: ${r.status === 'no' ? 'לא נסגרה' : 'נסגרה'}`);
  if (n === 3) return said === 'done' ? S(r.decidedAt, `${by}: ${r.status === 'no' ? 'לא נסגרה' : 'נסגרה'}`) : r.decidedBy === 'admin' ? 'נקבע על ידך' : 'בעל העסק עדכן בעצמו, לא צריך אישור נוסף';
  return S(r.amountAt, r.amount != null ? money(r.amount) : '');
}
// מה כל צד אמר (רמי, 23.12). files = קבלה / תמונות שהאוהד צירף, review = ביקורת
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
const filesN = (r) => (typeof r.files === 'number' ? r.files : ((r.fanSaid || {}).files || []).length), PIC = {};   // קבלות פרטיות: נטענות דרך הוורקר רק בלחיצה
function saysHtml(r) {
  if (['code', 'expired'].includes(r.status)) return '';
  const f = r.fanSaid || {}, bz = r.bizSaid || (['staff', 'link', 'owner', 'mgr', 'wa'].includes(r.decidedBy) ? (r.status === 'dispute' ? (r.cancelledAt ? 'cancelled' : 'no') : r.status) : r.notYetAt ? 'notyet' : ''), v = r.review;
  const W = { done: 'קניתי / סגרנו', no: 'לא קניתי / לא סגרנו', notyet: r.planAt ? 'עוד לא. לשאול שוב ב-' + dt(r.planAt).split(',')[0] : 'עוד לא', closed: r.kind === 'sale' ? 'נסגרה' : 'בוצעה', later: r.kind === 'sale' ? 'נסגרה, סכום אחר כך' : 'בוצעה, סכום אחר כך', cancelled: 'ההזמנה בוטלה' };
  const fan = f.outcome ? `<b>${f.outcome === 'done' ? (r.kind === 'sale' ? 'סגרנו' : 'קניתי') : f.outcome === 'no' ? (r.kind === 'sale' ? 'לא סגרנו' : 'לא קניתי') : W[f.outcome]}${f.amount ? ', ' + money(f.amount) : ''}</b>${f.when ? `<small>אומר שזה היה ב-${dt(f.when)}</small>` : ''}${f.at ? `<small>${f.via === 'wa' ? 'סומן בקישור שבוואטסאפ, לא ידוע מי סימן' : 'עדכן'} ב-${dt(f.at)}</small>` : ''}` : '<b class="q">עוד לא ענה</b>';
  const add = (f.text ? `<p>"${esc(f.text)}"</p>` : '') + (filesN(r) ? `<div class="ph">${Array.from({ length: filesN(r) }, (_, i) => { const u = (f.files || [])[i] || PIC[r.id + ':' + i]; return u ? `<a href="${esc(u)}" data-pic><img src="${esc(u)}" alt="קבלה או תמונה מהאוהד"></a>` : `<button class="b" data-pf="${i}">${u === '' ? 'לא נטען, לנסות שוב' : 'להציג תמונה ' + (i + 1)}</button>`; }).join('')}</div>` : f.outcome === 'done' ? `<small>${r.kind === 'sale' ? 'לא צירף קבלה או צילום שיחה' : 'לא צירף קבלה'}</small>` : '');
  return `<h4>מה כל צד אמר</h4><div class="sy"><div><span>האוהד</span>${fan}${add}${v ? `<p><span class="str" aria-label="${v.stars} מתוך 5">${stars(v.stars)}</span> ${esc(v.text || '')} <small>${v.coins === 0 ? 'בלי מלל, בלי מטבעות' : '2 מטבעות על הביקורת'}</small></p>` : ''}</div><div><span>העסק</span>${r.kind === 'online' ? '<b>ההזמנה הגיעה מהאתר</b><small>בעל העסק לא צריך לעדכן</small>' : bz ? `<b>${bz === 'no' ? (r.kind === 'sale' ? 'לא נסגרה' : 'לא בוצעה') : W[bz]}${bz === 'closed' && r.amount && r.decidedBy !== 'admin' ? ', ' + money(r.amount) : ''}</b>${r.decidedAt && r.decidedBy !== 'admin' ? `<small>${dt(r.decidedAt)}</small>` : ''}` : '<b class="q">עוד לא ענה</b>'}</div></div>`;
}
function miniHtml(r) {
  const f = flowOf(r); if (!f) return '';
  const N = FLOW[r.kind].steps.length, at = stepAt(r), fin = at > N;
  const t = fin ? 'עברה את כל השלבים' : f.end ? `נגמרה בשלב ${at} מתוך ${N}` : `שלב ${at} מתוך ${N} · מחכה ל${f.wait.replace(/^ה/, '')}${OPEN.includes(r.status) && openDays(r) >= 1 ? '' : ' ' + ago(waitSince(r))}`;
  return `<span class="mn" aria-hidden="true">${FLOW[r.kind].steps.map((_, i) => `<i class="${i + 1 < at ? 'd' : i + 1 === at ? (f.end ? 'x' : 'c') : ''}"></i>`).join('')}</span><small>${t}</small>`;
}
function trackHtml(r) {
  const f = flowOf(r); if (!f) return '';
  const st = FLOW[r.kind].steps, at = stepAt(r), fin = at > st.length, coin = ['closed', 'later', 'assigned'].includes(r.status) && !r.own;
  const live = r.status === 'code' && r.exp ? `הקוד תקף עד ${hm(r.exp)}` : '';
  const extra = stKey(r) === 'progress' ? `${r.notYetAt ? 'בעל העסק' : 'האוהד'}: ${r.planAt ? 'עוד לא נסגרה, שואלים שוב אחרי ' + dt(r.planAt).split(',')[0] : 'עוד לא נסגרה'}` : r.status === 'lead' && r.fanSaid && r.fanSaid.outcome === 'no' ? 'האוהד: לא נסגרה. מחכים לבעל העסק' : r.status === 'dispute' ? (r.kind === 'sale' ? (r.cancelledAt ? 'בעל העסק אומר שההזמנה בוטלה, האוהד אומר שלא' : 'האוהד אומר שסגרו, בעל העסק אומר שלא') : 'האוהד אומר שקנה, העסק אומר שלא') : live;
  return `<h4 style="margin-top:0">איפה העסקה עומדת</h4><div class="tr2"><ol class="trk">${st.map((n, i) => {
    const k = i + 1, c = k < at ? 'd' : k === at ? (f.end ? 'x' : 'c') : '', nt = k < at || (k === at && f.end) ? stepNote(r, k) : k === at ? extra : '';
    return `<li class="${c}"${c === 'c' ? ' aria-current="step"' : ''}><i>${c === 'd' ? '✓' : c === 'x' ? '–' : k}</i><div><b>${n}</b>${c === 'c' ? `<span class="fl">כאן עכשיו · מחכה ל${f.wait.replace(/^ה/, '')} כבר ${ago(waitSince(r))}</span>` : ''}${c === 'x' && r.status !== 'expired' ? '<span class="st">נגמרה כאן</span>' : ''}${nt && !(c === 'x' && r.status === 'expired') ? `<small>${esc(nt)}</small>` : ''}</div></li>`;
  }).join('')}</ol><div class="nx">${fin ? '<b>העסקה הושלמה</b><p>אין מה לעשות.</p>' : f.end ? `<b>העסקה נגמרה</b><p>${f.end}</p>` : `<b>מה יכול לקרות עכשיו</b><ul>${f.next.map((x) => `<li>${nx(r.kind, stKey(r), x)}</li>`).join('')}</ul>`}<p>מטבעות: ${coin ? 'האוהד זכאי' : f.end || r.own ? 'אין' : 'עוד לא'}</p></div></div>`;
}
// לשונית "קודים שנפתחו" (רמי, 25.12: "תציג לי את כמות הפתיחות שקורות בלי שעסקים יזינו, שנגלה אם יש בעיות")
// קוד נוצר רק אחרי שהאוהד אמר "אני בחנות". מי שרק הסתכל - נספר ב-PEEK ולא נוצר לו קוד.
let codeDays = 30, openCodes = '', PEEK = {}, OPENS = null, codeKind = 'store';
const kindTabs = () => `<div class="flt"><div>${[['store', 'חנות פיזית'], ['online', 'אונליין']].map(([k, l]) => `<button class="b${codeKind === k ? ' on' : ''}" data-ck="${k}" aria-pressed="${codeKind === k}">${l}</button>`).join('')}</div></div>`;
const daysTabs = (A) => `<div class="flt"><div>${A.map(([n, l]) => `<button class="b${codeDays === n ? ' on' : ''}" data-cd="${n}">${l}</button>`).join('')}</div></div>`;
const opensIn = (list, days) => list.filter((x) => x.at >= Date.now() - days * DAY);
// §1055 - רמי (28.12): "באונליין הייתי רוצה לראות כל פתיחת קוד". אוהד שפתח כמה פעמים באותו יום = פתיחה אחת
function codesOnline() {
  if (codeDays > 90) codeDays = 90;
  const top = `<p class="mut">מי פתח קוד קופון של חנות אונליין, ומי מהם קנה. קנייה נספרת אחרי ששויכה לאוהד.</p>${daysTabs([[7, '7 ימים'], [14, '14 ימים'], [30, '30 ימים'], [90, '90 ימים']])}`;
  if (!OPENS) return top + (onlineErr ? `<div class="note">לא נטען: ${esc(onlineErr)}</div>` : '<p class="mut">טוען…</p>');
  const list = OPENS.map((s) => ({ ...s, a: opensIn(s.list, codeDays) })).sort((x, y) => y.a.length - x.a.length), all = [].concat(...list.map((s) => s.a)), box = (n, l) => `<span class="nb"><b>${n}</b> ${l}</span>`, bad = list.filter((s) => s.err).map((s) => s.name), bought = (a) => a.filter((x) => x.order).length;
  const nm = (x) => (fanOf(x.m) || {}).name || 'אוהד';
  return `${top}<div class="stp">${box(all.length, 'פתיחות')}${box(new Set(all.map((x) => x.m)).size, 'אוהדים')}${box(all.filter((x) => x.copied).length, 'קודים הועתקו')}${box(bought(all), 'הסתיימו בקנייה')}</div>
    ${bad.length ? `<div class="note" style="margin:0 0 12px">חלק מהפתיחות לא נטענו: ${esc(bad.join(', '))}</div>` : ''}
    ${list.filter((s) => s.a.length).map((s) => `<div class="li${openCodes === s.id ? ' on' : ''}"><button class="cdr" data-cbiz="${esc(s.id)}" aria-expanded="${openCodes === s.id}"><b>${esc(s.name)}</b><span class="cdb" role="img" aria-label="${bought(s.a)} מתוך ${s.a.length} הסתיימו בקנייה"><i style="width:${Math.round(100 * bought(s.a) / s.a.length)}%"></i></span><span>${s.a.length === 1 ? 'פתיחה אחת' : s.a.length + ' פתיחות'}, ${bought(s.a) === 1 ? 'אחת הסתיימה בקנייה' : bought(s.a) ? bought(s.a) + ' הסתיימו בקנייה' : 'עוד בלי קנייה'}</span></button>${openCodes === s.id ? `<div class="bd">${s.a.map((x) => `<p class="lg1">${dt(x.at)} · <b>${esc(nm(x))}</b> · ${x.copied ? 'הקוד הועתק' : x.site ? 'הקוד נפתח, וגם האתר' : 'הקוד נפתח'}${x.car ? ' · מהקרוסלה' : ''}${x.order ? ` · <button class="lk2" data-ord="${esc('on_' + s.id + '_' + x.order)}">הסתיים בקנייה</button>` : ''}</p>`).join('')}</div>` : ''}</div>`).join('') || '<p class="mut">לא נפתחו קודים בתקופה הזאת.</p>'}
    <p class="mut" style="margin-top:12px">רק חנויות שמחוברות אלינו. בחנות לא מחוברת אי אפשר לדעת אם קנו. בלי הפתיחות שלך ושל בעל העסק.</p>`;
}
function codesHtml() {
  if (codeKind === 'online') return kindTabs() + codesOnline();
  const from = Date.now() - codeDays * DAY, rs = ROWS.filter((r) => r.kind === 'store' && !r.legacy && r.status !== 'code' && r.at >= from);
  const cnt = (a) => { const no = a.filter((r) => !r.eligibleAt), o = (k) => no.filter((r) => r.fanSaid && r.fanSaid.outcome === k).length; return { n: a.length, inn: a.length - no.length, no: no.length, bought: o('done'), just: o('just'), q: no.length - o('done') - o('just') }; };
  const T = cnt(rs), g = new Map(); rs.forEach((r) => g.set(r.bizId, (g.get(r.bizId) || []).concat(r)));
  const sus = (c) => (c.bought ? `${c.bought === 1 ? 'אוהד אחד אומר שקנה' : c.bought + ' אוהדים אומרים שקנו'}, אבל הקוד לא הוזן` : c.n - c.just >= 3 && c.inn / (c.n - c.just) < 0.5 ? 'רוב הקודים לא הוזנו' : '');
  const list = [...g].map(([id, a]) => [id, a, cnt(a)]).sort((x, y) => !!sus(y[2]) - !!sus(x[2]) || y[2].no - x[2].no);
  const pk = Object.values(PEEK).reduce((a, b) => a + b, 0), box = (n, l) => `<span class="nb"><b>${n}</b> ${l}</span>`;
  return `${kindTabs()}<p class="mut">קוד שנפתח ולא הוזן בקופה לא נחשב עסקה. כאן רואים אם זה סתם אוהד שבדק, או עסק שלא מזין קודים.</p>
    <div class="flt"><div>${[[7, '7 ימים'], [30, '30 ימים'], [365, 'שנה']].map(([n, l]) => `<button class="b${codeDays === n ? ' on' : ''}" data-cd="${n}">${l}</button>`).join('')}</div></div>
    <div class="stp">${box(T.n, 'קודים נפתחו')}${box(T.inn, 'הוזנו בקופה')}${box(T.no, 'לא הוזנו')}</div>
    ${T.no ? `<p class="lg1" style="margin:0 0 14px">מתוך מה שלא הוזן: ${T.bought} אמרו שקנו, ${T.just} אמרו שרק בדקו, ${T.q} עוד לא ענו.${pk ? ` חוץ מזה, ${pk} רק רצו לראות איך זה עובד, ולא נפתח להם קוד.` : ''}</p>` : ''}
    ${list.map(([id, a, c]) => `<div class="li${openCodes === id ? ' on' : ''}"><button class="cdr" data-cbiz="${esc(id)}" aria-expanded="${openCodes === id}"><b>${esc(a[0].bizName)}</b><span class="cdb" role="img" aria-label="${c.inn} מתוך ${c.n} הוזנו"><i style="width:${Math.round(100 * c.inn / c.n)}%"></i></span><span>${c.inn} מתוך ${c.n} הוזנו</span>${sus(c) ? `<span class="fl hot">לבדוק: ${sus(c)}</span>` : ''}</button>${openCodes === id ? `<div class="bd">${a.filter((r) => !r.eligibleAt).map((r) => `<p class="lg1">${dt(r.at)} · ${esc(r.fanName || r.fan)} · ${r.fanSaid ? (r.fanSaid.outcome === 'done' ? 'אומר שקנה' : 'רק בדק') : 'לא ענה'}</p>`).join('') || '<p class="lg1">כל הקודים הוזנו.</p>'}<div>${biz(id).ownerPhone ? `<a class="b" style="display:inline-block;text-decoration:none" href="tel:${esc(String(biz(id).ownerPhone).replace(/[^0-9]/g, ''))}">חיוג לבעל העסק</a>` : ''}</div></div>` : ''}</div>`).join('') || '<p class="mut">לא נפתחו קודים בתקופה הזאת.</p>'}`;
}
// לשונית "התהליך": המפה המלאה של כל סוג, וכמה עסקאות עומדות בכל נקודה. מחליפה את המקרא
let flowKind = 'store';
function flowHtml() {
  const f = FLOW[flowKind], N = f.steps.length, by = (k) => ROWS.filter((r) => r.kind === flowKind && stKey(r) === k).length;
  const card = (k) => { const s = STATUS[flowKind].find((x) => x[0] === k), a = f.at[k] || {}, n = by(k);
    return `<div class="fc ${a.wait ? 'w' : a.end ? 'e' : ''}"><div class="fh"><span class="st ${s[3]}">${esc(s[1])}</span><button class="b" data-fst="${k}"${n ? '' : ' disabled style="cursor:default"'}>${n ? (n === 1 ? 'עסקה אחת כאן' : n + ' עסקאות כאן') : 'אין כרגע'}</button></div>${n && OPEN.includes(k === 'progress' ? 'lead' : k) ? `<p><b>הכי ותיקה: ${ago(Math.min(...ROWS.filter((r) => r.kind === flowKind && stKey(r) === k).map(openSince)))} בלי עדכון</b></p>` : ''}<p>${esc(s[2])}</p>${a.wait ? `<p><b>מחכה ל${a.wait.replace(/^ה/, '')}.</b> מה ההמשך:</p><ul>${a.next.map((x) => `<li>${nx(flowKind, k, x)}</li>`).join('')}</ul>` : a.end ? '<p><b>נגמרת כאן.</b></p>' : ''}</div>`; };
  return `<p class="mut">כל סוג עסקה עובר שלבים אחרים. בכל שלב רואים איפה עסקאות מחכות, למי, ומה ההמשך. לחיצה על המספר מציגה את העסקאות.</p>
    <div class="flt"><div>${Object.entries(KINDS).map(([k, l]) => `<button class="b${flowKind === k ? ' on' : ''}" data-fk="${k}">${l}</button>`).join('')}</div></div>
    ${f.steps.map((n, i) => `<section class="fs"><h3><i>${i + 1}</i>${n}</h3>${i ? `<div class="fg">${Object.keys(f.at).filter((k) => f.at[k].s === i + 1).map(card).join('')}</div>` : '<p class="mut">מכאן כל עסקה מתחילה, ועוברת מיד לשלב 2.</p>'}</section>`).join('')}
    <section class="fs fin"><h3><i>✓</i>הושלמה</h3><div class="fg">${card(Object.keys(f.at).find((k) => f.at[k].s === N + 1))}</div></section>
    ${flowKind === 'store' && by('legacy') ? `<section class="fs fin"><h3><i>–</i>מלפני התהליך הזה</h3><div class="fg">${card('legacy')}</div></section>` : ''}
    ${flowKind === 'online' ? '' : `<div class="p"><h3>כשהעסק והאוהד עונים, או לא עונים</h3><div class="sg"><b>העסק</b><b>האוהד</b><b>מה קורה</b>${SAYS.map((x) => x.map((y) => `<span>${lm(y)}</span>`).join('')).join('')}</div></div>`}
    <div class="p"><h3>בכל התהליכים</h3><p class="lg1">מטבעות רק כשהעסק (או אתה) קבע שבוצעה עסקה. בעל מקצוע: כשסוגרים את ההזמנה. בוטלה? המטבעות יורדים. "זכאי" לבד או עדכון של האוהד לבד - לא מספיקים. באונליין - כשהטלפון תואם לחבר מאושר אחד, או אחרי שאישרת מי האוהד.</p>${FLAGS.map(([, l, t]) => `<p class="lg1" style="margin-top:8px"><span class="fl">${esc(l)}</span> ${esc(lm(t))}</p>`).join('')}</div>`;
}

const CSS = `
.yzd{max-width:1000px;color:var(--text,#101828)}
.yzd h2{font-size:20px;margin:0 0 4px}.yzd h3{font-size:16px;margin:0 0 8px}
.yzd .p{background:#fff;border:1px solid var(--line,#E7E7E0);border-radius:14px;padding:14px 16px;margin:0 0 12px}
.yzd .mut{color:var(--text-muted,#667085);font-size:14px;line-height:1.6;margin:0 0 10px}
.yzd button{font:inherit;cursor:pointer}
.yzd .b{font-size:14px;font-weight:600;border:1px solid var(--line,#E7E7E0);background:#fff;color:#0A2A66;border-radius:999px;padding:6px 14px;min-height:34px;margin:3px 0 0 6px}
.yzd .b.on{background:#0A2A66;border-color:#0A2A66;color:#FFD400}
.yzd .b:disabled{opacity:.5;cursor:wait}
.yzd .note{background:#FFFBEB;border:1px solid #F5D96B;border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.6;margin:8px 0 0}
.yzd .ok{background:#EEF2FA;border:1px solid #C9D6F0;border-radius:12px;padding:10px 12px;font-size:14px;margin:0 0 10px}
.yzd .st{display:inline-block;font-size:12.5px;line-height:1.5;font-weight:700;border-radius:999px;padding:1px 9px;white-space:nowrap;background:#F2F4F7;color:#475467}
.yzd .st.y{background:#FFF4C2;color:#7A5B00}.yzd .st.b{background:#E3EBFA;color:#0A2A66}
.yzd .fl{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:2px 8px;margin-inline-start:4px;background:#FFF4C2;color:#7A5B00;border:1px solid #F5D96B}
.yzd .kd{display:inline-block;font-size:12px;font-weight:700;border-radius:6px;padding:1px 7px;background:#F7F9FD;border:1px solid #DCE3F0;color:#25407A;white-space:nowrap}
.yzd details.lg summary{cursor:pointer;font-weight:800;font-size:15.5px;list-style:none}
.yzd details.lg summary::-webkit-details-marker{display:none}
.yzd details.lg summary::after{content:" ▾";font-size:13px}
.yzd .lgc{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin-top:10px}
.yzd .lgc h4{margin:0 0 6px;font-size:14.5px}
.yzd .lgi{font-size:13.5px;line-height:1.55;color:#344054;margin:0 0 8px}
.yzd .lgi .st,.yzd .lgi .fl{margin:0 0 2px}
.yzd .flt{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px}
.yzd .flt input,.yzd .flt select{font:inherit;font-size:14px;border:1px solid var(--line,#E7E7E0);border-radius:10px;padding:6px 10px;min-height:36px;background:#fff;color:#101828}
.yzd .more{margin:10px 0 0}
.yzd .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px;align-items:center}
.yzd .tab{font-size:15px;font-weight:700;border:1px solid var(--line,#E7E7E0);background:#fff;color:#0A2A66;border-radius:12px;padding:9px 16px;min-height:42px}
.yzd .tab.on{background:#0A2A66;border-color:#0A2A66;color:#FFD400}
.yzd .tab i{font-style:normal;font-size:12.5px;background:#FFD400;color:#0A2A66;border-radius:999px;padding:1px 8px;margin-inline-start:6px}
.yzd .gh{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;margin:16px 0 6px}.yzd .gh h3{margin:0}.yzd .gh span{font-size:13.5px;color:#667085}
.yzd button.gh{width:100%;background:#fff;border:1px solid var(--line,#E7E7E0);border-radius:12px;padding:11px 14px;text-align:start;margin:0 0 8px;color:inherit}
.yzd button.gh b{font-size:15.5px;color:#0A2A66}.yzd button.gh .w{background:#FFF4C2;color:#7A5B00;border-radius:999px;padding:1px 9px;font-weight:700}
.yzd .gin{margin:0 0 16px;padding-inline-start:12px;border-inline-start:3px solid #FFD400}
.yzd .li{background:#fff;border:1px solid var(--line,#E7E7E0);border-radius:14px;margin:0 0 8px;overflow:hidden}
.yzd .li.on{border-color:#0A2A66}
.yzd .lh{display:grid;grid-template-columns:52px minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.1fr) 84px;gap:4px 12px;align-items:center;width:100%;background:none;border:0;padding:11px 14px;text-align:start;color:inherit}
.yzd .lh.wd{grid-template-columns:104px minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.1fr) 84px}
.yzd .lh.cr{grid-template-columns:minmax(0,1.4fr) minmax(0,1.4fr) 96px}
.yzd .lh .t{font-size:13.5px;color:#667085}.yzd .lh b{font-size:15px;display:block;overflow-wrap:anywhere}.yzd .lh small{display:block;font-size:12.5px;color:#667085;line-height:1.45}
.yzd .lh .st{white-space:normal}.yzd .st.b{min-height:0;margin:0;border:0;padding:1px 9px;font-size:12.5px;font-weight:700}
.yzd .lh .am{font-weight:800;color:#0A2A66;font-size:15px;text-align:end;white-space:nowrap}
.yzd .bd{border-top:1px solid #F0F1F3;padding:12px 14px;background:#FAFBFD}
.yzd .bd h4{margin:14px 0 6px;font-size:14px}
.yzd .bd input{font:inherit;font-size:14px;border:1px solid var(--line,#E7E7E0);border-radius:10px;padding:7px 10px;min-height:38px;background:#fff;color:#101828;max-width:100%;box-sizing:border-box}
.yzd .bd input[data-d=text]{width:100%}
.yzd .lg1{font-size:13.5px;line-height:1.6;color:#344054;margin:0}
.yzd .mn{display:flex;gap:3px;margin:5px 0 2px}.yzd .mn i{height:5px;width:22px;border-radius:9px;background:#E3E5EA}.yzd .mn i.d{background:#0A2A66}.yzd .mn i.c{background:#FFD400}.yzd .mn i.x{background:#98A2B3}
.yzd .tr2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:14px;margin:0 0 12px}
.yzd .trk{list-style:none;margin:0;padding:0}.yzd .trk li{display:flex;gap:10px;position:relative;padding:0 0 14px;color:#667085}.yzd .trk li:last-child{padding:0}
.yzd .trk li:not(:last-child)::before{content:"";position:absolute;inset-inline-start:12px;top:26px;bottom:0;width:2px;background:#E3E5EA}.yzd .trk li.d:not(:last-child)::before{background:#0A2A66}
.yzd .trk i,.yzd .fs h3 i{flex:none;width:26px;height:26px;border-radius:50%;display:inline-grid;place-items:center;font-style:normal;font-size:13px;font-weight:700;background:#fff;border:2px solid #D0D5DD;box-sizing:border-box}
.yzd .trk .d i,.yzd .fs h3 i{background:#0A2A66;border-color:#0A2A66;color:#fff}.yzd .trk .c i{background:#FFD400;border-color:#FFD400;color:#0A2A66}.yzd .trk .x i{background:#667085;border-color:#667085;color:#fff}
.yzd .trk b{font-size:14.5px;line-height:26px;margin-inline-end:6px}.yzd .trk .d b,.yzd .trk .c b,.yzd .trk .x b{color:#101828}.yzd .trk small{display:block;font-size:13px;line-height:1.5;color:#475467}.yzd .trk .fl{margin:0}
.yzd .nx{background:#fff;border:1px solid var(--line,#E7E7E0);border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.6;align-self:start}.yzd .nx b{font-size:14.5px}.yzd .nx p{margin:6px 0 0}.yzd .nx ul,.yzd .fc ul{margin:6px 0 0;padding-inline-start:18px}.yzd .nx li,.yzd .fc li{margin:0 0 4px}
.yzd .fs{position:relative;padding:0 0 18px;padding-inline-start:38px}.yzd .fs::before{content:"";position:absolute;inset-inline-start:12px;top:28px;bottom:2px;width:2px;background:#C9D6F0}.yzd .fs.fin::before{display:none}
.yzd .fs h3{margin:0 0 8px;line-height:26px}.yzd .fs h3 i{position:absolute;inset-inline-start:0}.yzd .fg{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:10px}
.yzd .fc{background:#fff;border:1px solid var(--line,#E7E7E0);border-radius:14px;padding:12px 14px;font-size:13.5px;line-height:1.6;color:#344054}.yzd .fc.w{border-color:#F5D96B}.yzd .fc.e{background:#FAFAF7}.yzd .fc p{margin:6px 0 0}.yzd .fh{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.yzd .fh .st{white-space:normal}.yzd .fh .b{margin:0}
.yzd .stp{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.yzd .stp button{display:flex;align-items:center;gap:8px;text-align:start;border:1px solid var(--line,#E7E7E0);background:#fff;color:#0A2A66;border-radius:12px;padding:7px 12px;font-size:14px;font-weight:600;min-height:42px}.yzd .stp b{font-size:18px}.yzd .stp .on{background:#0A2A66;color:#FFD400;border-color:#0A2A66}.yzd .stp .z:not(.on){color:#98A2B3}
.yzd .wy{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-top:1px solid #F0F1F3;background:#FFFDF2;padding:9px 14px;font-size:14.5px;line-height:1.5}.yzd .wy span{flex:1;min-width:200px;overflow-wrap:anywhere}.yzd .wy .b{margin:0 0 0 6px}.yzd .wy .b:first-child{background:#0A2A66;color:#FFD400;border-color:#0A2A66}
.yzd .sy{display:grid;grid-template-columns:1fr 1fr;gap:10px}.yzd .sy>div{background:#fff;border:1px solid var(--line,#E7E7E0);border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.5}.yzd .sy span:first-child{display:block;color:#667085;font-size:12.5px}.yzd .sy b{font-size:15px}.yzd .sy .q{color:#667085;font-weight:600}.yzd .sy small{display:block;color:#667085}.yzd .sy p{margin:6px 0 0}.yzd .ph{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 0}.yzd .ph img{width:64px;height:78px;object-fit:cover;border-radius:8px;border:1px solid #DCE3F0;display:block}.yzd .str{display:inline!important;color:#7A5B00;font-size:15px!important;letter-spacing:1px}
.yzd .sg{display:grid;grid-template-columns:auto auto minmax(0,1fr);font-size:14px;line-height:1.5}.yzd .sg>*{padding:7px 0;padding-inline-end:16px;border-top:1px solid #F0F1F3}.yzd .sg>b{border:0}
.yzd .wb{display:flex;align-items:center;gap:4px 8px;flex-wrap:wrap;border:1px solid var(--line,#E7E7E0);background:#fff;border-radius:12px;padding:5px 10px;margin:0 0 6px}.yzd .wb.hot{border-color:#E0B800;background:#FFFBEB}.yzd .wb .b{margin:0 0 0 6px}.yzd .wb .mut{margin:0}
.yzd .lk2{background:none;border:0;padding:4px;color:#25407A;text-decoration:underline;font-weight:600}
.yzd .ms{border-top:1px solid #E3E8F2;padding:12px 0 14px}.yzd .ms h4{margin:0 0 4px;font-size:15px}.yzd .ms .mut{margin:0 0 6px}.yzd .ms label{display:block;margin:8px 0;font-size:14px;font-weight:600}.yzd .ms label span{display:block;margin-bottom:3px}.yzd .ms textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;font-weight:400;line-height:1.45;padding:9px 11px;border:1px solid #C9D3E6;border-radius:10px;resize:vertical;field-sizing:content;color:#0A2A66;background:#fff}.yzd .mp{max-width:420px;background:#F2F4F7;border-radius:14px;padding:11px 13px;margin:8px 0;font-size:14px;line-height:1.5;overflow-wrap:anywhere}.yzd .mp.wa{background:#DDF6D3;white-space:pre-wrap}.yzd .mp.ye{background:#FFD400}.yzd .mp b,.yzd .mp>span{display:block}.yzd .mp .co{background:#FFF6CC;border-radius:10px;padding:8px 10px;margin:8px 0;font-weight:700}.yzd .mp i{display:inline-block;font-style:normal;font-weight:700;background:#fff;border:1px solid #C9D3E6;border-radius:10px;padding:5px 10px;margin:8px 0 0 6px}
.yzd .rm{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0;font-size:14px}.yzd .rm span{min-width:200px}.yzd .rm input{width:130px;font:inherit;font-size:15px;padding:8px 10px;border:1px solid #C9D3E6;border-radius:10px}.yzd .rm input.wd{flex:1;min-width:220px}.yzd [data-pic].big img{width:auto;height:auto;max-width:100%;max-height:none}
.yzd .fl.hot{background:#FFD400;color:#0A2A66;border-color:#E0B800}.yzd .nb{border:1px solid var(--line,#E7E7E0);background:#fff;border-radius:12px;padding:7px 12px;font-size:14px}.yzd .cdr{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;width:100%;border:0;background:none;color:inherit;padding:12px 14px;text-align:start;font-size:14px}.yzd .cdr>b{min-width:130px;font-size:15px}.yzd .cdb{width:140px;height:8px;border-radius:9px;background:#E3E5EA;overflow:hidden}.yzd .cdb i{display:block;height:100%;background:#0A2A66}
@media (max-width:700px){.yzd .tr2{grid-template-columns:minmax(0,1fr)}.yzd .fs{padding-inline-start:34px}}
@media (max-width:700px){.yzd .lh,.yzd .lh.wd,.yzd .lh.cr{grid-template-columns:minmax(0,1fr) auto}.yzd .lh>span{grid-column:1/-1}.yzd .lh .stc{grid-column:1}.yzd .lh .am{grid-column:2}}
`;

export function mount(el, ctx) {
  C = ctx;
  if (!document.getElementById('yzdCss')) { const s = document.createElement('style'); s.id = 'yzdCss'; s.textContent = CSS; document.head.append(s); }
  if (!root) { root = document.createElement('div'); root.className = 'yzd'; root.dir = 'rtl'; bind(); }
  if (root.parentNode !== el) el.replaceChildren(root);
  draw();
  if (!CT) CT = coinsTab({ api: (p, b) => C.api(p, b), fanOf, redraw: draw });
  if (!loaded && busy !== 'load') load();
  if (!CT.loaded) CT.load();
}

const bizName = (id, fb) => fb || ((C.businesses() || []).find((b) => b.id === id) || {}).name || 'עסק';
// §1054 - משייכים קנייה רק לחבר מאושר (רמי, 28.12)
const okFan = (x) => !!x && (fanOf(x.id) || {}).status === 'approved';
const digits = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.startsWith('972') ? '0' + d.slice(3) : d; };
const fanOf = (id) => (C.fans() || []).find((f) => f.id === id);

async function load() {
  busy = 'load'; err = ''; draw();
  try {
    const r = await C.api('/deals-admin', { action: 'list' });
    if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה');
    CFG = r.cfg || CFG; DEF = r.msgsDef || DEF; if (CFG.limStore) { LIM.store = CFG.limStore; LIM.sale = CFG.limSale; LIM.ok = CFG.limOk || 2; }
    ROWS = withOnline(r.rows || []); PEEK = r.peeks || {};
    loaded = true;
  } catch (e) { err = e.message || String(e); }
  busy = ''; draw();
  loadOnline();
}
// הזמנות אונליין - אותה קריאה כמו "מימוש קוד קופון" במרכז הנתונים (בודקת מול האתרים, לכן לאט; נטענת אחרי העסקאות)
async function loadOnline() {
  if (onlineBusy) return;
  onlineBusy = true; onlineErr = ''; draw();
  try {
    const r = await C.api('/admin-shops', { action: 'redemptions' });
    if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה');
    const on = [], op = [];
    for (const s of r.rows || []) {
      if (s.conn === 'store') continue;   // קוד בחנות ישן - כבר מגיע מ-/deals-admin
      for (const x of (s.list || []).concat(s.goneList || [])) {
        on.push({ id: 'on_' + s.id + '_' + x.key, kind: 'online', status: x.cancelled ? 'cancelled' : x.buyer ? 'assigned' : x.none ? 'nofan' : 'order', cancelAt: x.cancelled ? +new Date(x.cancelled) : 0, at: x.at ? +new Date(x.at) : 0, bizId: s.id, bizName: bizName(s.id, s.name),
          memberId: x.buyer ? x.buyer.id : '', fanName: x.buyer ? x.buyer.name : '', customer: x.customer || '', amount: x.amount ?? null, orderNo: x.orderNo || '', key: x.key || '', cand: x.member && x.member.id ? x.member : null, openers: x.openers || [], openersMore: x.openersMore || 0, noOpens: !!s.opensErr, phone: x.phone || '', phoneHits: x.phoneHits || [], byPhone: !!(x.buyer && x.buyer.by === 'phone'), own: !!(x.buyer && x.buyer.own) });
      }
    }
    for (const s of r.rows || []) if (s.opens) op.push({ id: s.id, name: bizName(s.id, s.name), err: !!s.opensErr, list: s.opens });   // §1055
    OPENS = op;
    ROWS = ROWS.filter((x) => x.kind !== 'online').concat(on).sort((a, b) => b.at - a.at);
  } catch (e) { onlineErr = e.message || String(e); }
  onlineBusy = false; draw();
}

async function setMode(mode, testers) {
  if (mode === 'on' && CFG.mode !== 'on' && !confirm('להפעיל לכולם?\n\nכל האוהדים המאושרים יראו "קוד לקנייה בקופה", ופנייה מהכרטיס תירשם ותישלח לבעל העסק.')) return;
  busy = 'cfg'; msg = ''; draw();
  try {
    const r = await C.api('/deals-admin', { action: 'setCfg', mode, testers: testers || CFG.testers });
    if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה');
    CFG = { ...CFG, mode, testers: testers || CFG.testers }; msg = 'נשמר ✓';
  } catch (e) { msg = 'לא נשמר: ' + (e.message || e); }
  busy = ''; draw();
}

// חיפוש אחד על הכול: עסק, בעל העסק, אוהד, לקוח, מספר הזמנה, טלפון
function hay(r) {
  const f = r.memberId ? fanOf(r.memberId) || {} : {};
  return [r.bizName, owner(r.bizId), r.fanName, r.customer, r.orderNo, r.phone, biz(r.bizId).ownerPhone, f.phone, r.phone4].filter(Boolean).join(' ').toLowerCase();
}
// קוד שנפתח ולא הוזן בקופה = סתם פתיחה (רמי, 23.12) - לא ברשימה, אלא אם ביקשו לראות
let showCodes = false;
const isCheck = (r) => r.status === 'code' || r.status === 'expired';
const stepKey = (r) => { const f = flowOf(r); return !f || f.end ? 'end' : stepAt(r) > FLOW[r.kind].steps.length ? 'fin' : String(stepAt(r)); };
function filtered(noStep) {
  const ws = F.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return ROWS.filter((r) => {
    if (F.kind && r.kind !== F.kind) return false;
    if (F.st && stKey(r) !== F.st) return false;
    if (F.step && !noStep && stepKey(r) !== F.step) return false;
    if (isCheck(r) && !showCodes && !F.st && !(F.step === '2')) return false;
    const k = dayKey(r.at);
    if (F.from && (!k || k < F.from)) return false;
    if (F.to && (!k || k > F.to)) return false;
    if (ws.length) { const h = hay(r); if (!ws.every((w) => h.includes(w))) return false; }
    return true;
  });
}

function cfgHtml() {
  const M = [['off', 'כבוי'], ['test', 'בדיקה'], ['on', 'פעיל לכולם']];
  const names = CFG.testers.map((id) => { const f = fanOf(id); return `<span class="kd" style="margin:3px 0 0 6px">${esc(f ? f.name : id)} <button class="lk" data-untest="${esc(id)}" style="background:none;border:0;color:#3E63B8;padding:0 2px" aria-label="הסרה">✕</button></span>`; }).join('');
  const q = testerQ.trim().toLowerCase();
  const hits = q.length >= 2 ? (C.fans() || []).filter((f) => f.status === 'approved' && f.name && f.name.toLowerCase().includes(q) && !CFG.testers.includes(f.id)).slice(0, 8) : [];
  return `<div class="p"><h3>מצב</h3>
    <div>${M.map(([k, l]) => `<button class="b${CFG.mode === k ? ' on' : ''}" data-mode="${k}"${busy ? ' disabled' : ''}>${l}</button>`).join('')}</div>
    <p class="mut" style="margin:8px 0 0">${CFG.mode === 'off' ? 'כבוי: אף אוהד לא רואה "קוד לקנייה בקופה" ופנייה מהכרטיס לא נרשמת. מה שכבר נרשם נשאר.' : CFG.mode === 'test' ? 'בדיקה: רק הבודקים כאן רואים את הקוד, והפניות שלהם נרשמות ונשלחות לבעל העסק כרגיל.' : 'פעיל לכל האוהדים המאושרים.'}</p>
    ${CFG.mode === 'test' ? `<div style="margin-top:8px"><b style="font-size:14px">בודקים:</b> ${names || '<span class="mut">אין עדיין</span>'}
      <div class="flt" style="margin-top:6px"><input id="yzdTq" type="text" placeholder="הוספת בודק - שם האוהד" value="${esc(testerQ)}"></div>
      ${hits.map((f) => `<button class="b" data-test="${esc(f.id)}">${esc(f.name)}</button>`).join('')}</div>` : ''}
    ${msg ? `<div class="ok" style="margin-top:8px">${esc(msg)}</div>` : ''}</div>` + msgsHtml() + rulesHtml();
}
// §1087 - הנוסחים של פנייה לבעל מקצוע (רמי, 2.1: "תן לי אופציה לנהל את ההודעות"), עם תצוגה חיה
const MSG_UI = [
  ['וואטסאפ שהאוהד שולח לבעל המקצוע', 'נפתח מוכן אצל האוהד. הוא יכול לשנות אותו לפני השליחה. במקום {קישור} נכנס הקישור לעדכון העסקה; אם מוחקים אותו, הוא נוסף בסוף.', [['wa', 'הנוסח']], 'wa'],
  ['ההתראה לבעל המקצוע, אחרי לחיצה על וואטסאפ', 'באפליקציה ובהתראה לטלפון. אם ההתראה לא יצאה, נשלח מייל. לחיצה פותחת את דף העסקה.', [['waT', 'כותרת'], ['waB', 'תוכן']], 'push'],
  ['ההתראה לבעל המקצוע, אחרי לחיצה על חיוג', '', [['callT', 'כותרת'], ['callB', 'תוכן']], 'push'],
  ['מה בעל המקצוע רואה אחרי שעדכן', 'באותו דף אפשר להשלים את הסכום.', [['okT', 'כותרת'], ['okB', 'סגרנו, סכום אחר כך'], ['okC', 'סגרנו, עם סכום'], ['okW', 'כשסימנו מהקישור שבוואטסאפ']], 'ok'],
  ['ההודעה לאוהד כשהוא חוזר לאפליקציה', 'עולה אחרי דקה לפחות מחוץ לאפליקציה. שם העסק והתשובות קבועים. הכותרת ושורת המטבעות מופיעות גם בשאלה על קנייה בחנות.', [['askT', 'כותרת'], ['askB', 'שורת המטבעות'], ['askS', 'ההסבר ליד השאלה']], 'ask'],
  ['הפס בראש דף הבית, אם האוהד עוד לא ענה', 'הכותרת לבעל מקצוע. השורה השנייה מופיעה גם אחרי קנייה בחנות.', [['homeT', 'כותרת'], ['homeB', 'שורה שנייה']], 'home'],
];
const msgFill = (s, short) => esc(s).replace(/\{אוהד\}/g, short ? 'דני' : 'דני כ.').replace(/\{עסק\}/g, 'מטבחים לדוגמה').replace(/\{הטבה\}/g, '10% הנחה על כל מטבח').replace(/\{קישור\}/g, '<u>yellowzone.co.il/deal...</u>');
function msgPrev(kind, ks) {
  const v = (k) => String(MD[k]).trim() || (DEF[k] || {}).text || '', f = (k) => msgFill(v(k), kind === 'wa');
  if (kind === 'wa') return `<div class="mp wa">${f('wa')}</div>`;
  if (kind === 'ok') return ['okB', 'okC', 'okW'].map((k) => `<div class="mp"><b>${f('okT')}</b><span>${f(k)}</span></div>`).join('');
  if (kind === 'push') return `<div class="mp"><b>${f(ks[0])}</b><span>${f(ks[1])}</span></div>`;
  if (kind === 'home') return `<div class="mp ye"><b>${f('homeT')}</b><span>${f('homeB')}</span></div>`;
  return `<div class="mp"><b>${f('askT')}</b><span>מטבחים לדוגמה</span><span class="co">${f('askB')}</span><b>פנית למטבחים לדוגמה ב-2.1</b><span>סגרתם? ${f('askS')}</span><i>כן, סגרנו</i><i>לא סגרנו</i><i>עוד לא, אנחנו בקשר</i></div>`;
}
function msgsHtml() {
  if (!CFG.msgs) return '';
  if (!MD) MD = { ...CFG.msgs };
  return `<div class="p" id="yzdMsgs"><h3>הנוסחים של פנייה לבעל מקצוע</h3><p class="mut">במקום {אוהד}, {עסק} ו-{הטבה} נכנסים השם, העסק וההטבה עצמם.</p>${MSG_UI.map(([h, sub, fs, kind], i) => `<div class="ms"><h4>${h}</h4>${sub ? `<p class="mut">${sub}</p>` : ''}
    ${fs.map(([k, l]) => `<label><span>${l}</span><textarea data-md="${k}" data-i="${i}" id="yzdM_${k}" rows="${/T$|homeB/.test(k) ? 1 : 3}" maxlength="${(DEF[k] || {}).max || 160}">${esc(MD[k])}</textarea></label>`).join('')}
    <div data-mp="${i}">${msgPrev(kind, fs.map((x) => x[0]))}</div>${fs.some(([k]) => DEF[k] && MD[k] !== DEF[k].text) ? `<button class="b" data-mdef="${i}">להחזיר לנוסח המקורי</button>` : ''}</div>`).join('')}
    <div><button class="b on" data-mdsave${busy ? ' disabled' : ''}>לשמור את הנוסחים</button>${mdMsg ? ` <span class="ok" role="status">${esc(mdMsg)}</span>` : ''}</div></div>`;
}
async function saveMsgs() {
  busy = 'cfg'; mdMsg = ''; draw();
  try {
    const r = await C.api('/deals-admin', { action: 'setMsgs', msgs: MD });
    if (!r || !r.ok) throw new Error((r && r.error) || '');
    CFG = r.cfg; MD = null; mdMsg = 'נשמר ✓ הפניות הבאות יוצאות בנוסח הזה.';
  } catch (e) { mdMsg = 'לא נשמר - נסה שוב.'; }
  busy = ''; draw();
}
// כללים ותזכורות (רמי, 20.12: "חשוב לי שתתן לי אופציה לשלוט בזה תמיד לשנות ולעדכן ולהגדיר מחדש")
function rulesHtml() {
  if (!CFG.remind) return '';
  const R = RD || (RD = { ...CFG.remind, store: CFG.remind.store.join(', '), sale: CFG.remind.sale.join(', '), limStore: CFG.limStore, limSale: CFG.limSale, limOk: CFG.limOk || 2 });
  const f = (k, l, w) => `<label class="rm"><span>${l}</span><input data-rl="${k}" id="yzdR_${k}" type="${k === 'hour' ? 'time' : 'text'}" value="${esc(R[k])}"${w ? ' class="wd"' : ''}></label>`;
  return `<div class="p"><h3>מתי עסקה הופכת לחריג</h3><p class="mut">אחרי כמה ימים בלי עדכון היא עוברת ל"לטיפול". כשמישהו מעדכן "במהלך", סופרים מחדש.</p>${f('limStore', 'חנות פיזית: ימים')}${f('limSale', 'בעל מקצוע: ימים')}${f('limOk', 'בעל מקצוע: סומן שנסגרה, והעסק לא אישר')}</div>
    <div class="p"><h3>תזכורות אוטומטיות</h3><div><button class="b${R.on ? '' : ' on'}" data-rlon="">כבוי</button><button class="b${R.on ? ' on' : ''}" data-rlon="1">פעיל</button></div>
    <p class="mut" style="margin-top:8px">פוש והודעה באפליקציה לעסק (מייל לעסק שאין לו פוש), ולאוהד אם עוד לא ענה. נעצרות ברגע שמעדכנים. לא בשבת, ולכל היותר הודעה אחת ביום לכל אחד.</p>
    ${f('store', 'חנות פיזית: אחרי כמה ימים')}${f('sale', 'בעל מקצוע: אחרי כמה ימים')}${f('hour', 'באיזו שעה')}${f('biz', 'הנוסח לעסק', 1)}${f('fan', 'הנוסח לאוהד', 1)}${f('no', 'לאוהד, כשהעסק אמר שלא', 1)}</div>
    <div><button class="b on" data-rlsave${busy ? ' disabled' : ''}>לשמור את ההגדרות</button>${rlMsg ? ` <span class="ok">${esc(rlMsg)}</span>` : ''}</div>`;
}
let rlMsg = '';
async function saveRules() {
  const L = (s) => String(s).split(/[^\d]+/).filter(Boolean).map(Number), bad = [RD.limStore, RD.limSale, RD.limOk].some((n) => !/^\d+$/.test(String(n).trim()) || +n < 1 || +n > 60) || L(RD.store).concat(L(RD.sale)).some((n) => n < 1 || n > 60);
  if (bad) { rlMsg = 'ימים הם מספר בין 1 ל-60.'; draw(); return; }
  if (RD.on && !CFG.remind.on && !confirm('להפעיל תזכורות אוטומטיות?\n\nמהפעם הבאה בשעה ' + RD.hour + ' יישלחו הודעות לעסקים ולאוהדים שיש להם עסקה בלי עדכון.')) return;
  busy = 'cfg'; rlMsg = ''; draw();
  try {
    const r = await C.api('/deals-admin', { action: 'setRules', limStore: +RD.limStore, limSale: +RD.limSale, limOk: +RD.limOk, remind: { ...RD, store: L(RD.store), sale: L(RD.sale) } });
    if (!r || !r.ok) throw new Error((r && r.error) || '');
    CFG = r.cfg; LIM.store = CFG.limStore; LIM.sale = CFG.limSale; LIM.ok = CFG.limOk || 2; RD = null; rlMsg = 'נשמר ✓';
  } catch (e) { rlMsg = 'לא נשמר - נסה שוב.'; }
  busy = ''; draw();
}

const LOG = { auto: 'תזכורת אוטומטית', remind: 'נשלחה תזכורת', wa: 'וואטסאפ לבעל העסק', call: 'שיחה עם בעל העסק', note: 'הערה', follow: 'מעקב', decide: 'החלטה שלך', problemDone: 'הבעיה נסגרה' };
const btn = (a, l, x = '') => `<button class="b" data-act="${a}"${x}${rowBusy ? ' disabled' : ''}>${l}</button>`;

function bodyHtml(r) {
  const b = biz(r.bizId), own = owner(r.bizId), real = !r.legacy && r.kind !== 'online', waits = OPEN.includes(r.status) || r.status === 'dispute';
  // מה שמחכה להחלטה - ההחלטה מיד אחרי מה שכל צד אמר
  const first = r.status === 'dispute' || r.status === 'fanSaid';
  let dec = '';
  if (real && !['code', 'expired'].includes(r.status)) {
    dec = `<h4>לקבוע מה קרה</h4><p class="mut" style="margin:0 0 6px">ההחלטה שלך סופית: אחריה בעל העסק והאוהד לא יכולים לשנות אותה.</p>
      <input data-d="amount" id="yzdAmt" type="text" inputmode="decimal" placeholder="סכום ב-₪" aria-label="סכום" value="${esc(draft.amount)}" style="width:130px">
      ${btn('decide', r.status === 'closed' ? 'לתקן את הסכום' : r.kind === 'sale' ? 'נסגרה, עם הסכום' : 'בוצעה, עם הסכום', ' data-o="closed"')}${r.status === 'later' || r.status === 'closed' ? '' : btn('decide', r.kind === 'sale' ? 'נסגרה, סכום אחר כך' : 'בוצעה, סכום אחר כך', ' data-o="later"')}${r.status === 'no' ? '' : r.status === 'dispute' && r.cancelledAt ? btn('decide', 'ההזמנה אכן בוטלה', ' data-o="cancel"') : btn('decide', r.kind === 'sale' ? 'לא נסגרה' : 'לא בוצעה', ' data-o="no"')}`;
    if (r.kind === 'sale') dec += ['closed', 'later'].includes(r.status) ? `<h4>ההזמנה בוטלה?</h4><p class="mut" style="margin:0">המטבעות של האוהד על ההזמנה יורדים, והוא מקבל הודעה.</p>${btn('decide', 'לסמן שבוטלה', ' data-o="cancel"')}` : r.status === 'cancelled' ? `<div>${btn('decide', 'הביטול היה טעות, להחזיר', ' data-o="uncancel"')}</div>` : '';
  }
  let h = trackHtml(r) + saysHtml(r) + (first ? dec : '') + `<h4>העסק והאוהד</h4><p class="lg1"><b>${esc(r.bizName)}</b>${own ? ' · ' + esc(own) : ''}${b.ownerPhone ? ` · <bdi>${esc(b.ownerPhone)}</bdi>` : ''}</p><div>${r.bizId ? btn('biz', 'כרטיס העסק') + btn('allBiz', 'כל העסקאות של העסק') : ''}${r.memberId ? btn('fan', 'כרטיס האוהד') + btn('allFan', 'כל העסקאות של האוהד') : ''}</div>`;
  if (r.problem) h += `<h4>הבעיה שהאוהד דיווח</h4><p class="lg1">${esc([r.problem.reason, r.problem.text].filter(Boolean).join(' - '))}${r.problem.at ? ' · ' + dt(r.problem.at) : ''}${r.problem.doneAt ? ' · נסגרה ' + dt(r.problem.doneAt) : ''}</p>${isProb(r) && real ? btn('problemDone', 'הבעיה טופלה') : ''}`;
  if (real && (waits || isProb(r) || r.followAt)) {
    h += '<h4>לפנות לבעל העסק</h4><div>' + (waits ? btn('remind', 'תזכורת מהאפליקציה') : '') + (b.ownerPhone ? btn('wa', 'וואטסאפ') + btn('call', 'חיוג') : '') + '</div>';
    h += '<h4>לחזור לזה</h4><div>' + [[1, 'מחר'], [3, 'בעוד 3 ימים'], [7, 'בעוד שבוע']].map(([n, l]) => btn('follow', l, ` data-n="${n}"`)).join('') + (r.followAt ? btn('follow', 'לבטל מעקב', ' data-n="0"') + `<span class="mut"> נקבע ל-${dt(r.followAt)}</span>` : '') + '</div>';
  }
  if (!first) h += dec;
  if (real) h += `<h4>הערה</h4><input data-d="text" id="yzdTxt" type="text" maxlength="500" placeholder="מה סוכם? (רק אצלנו, נשמר גם עם ההחלטה)" aria-label="הערה" value="${esc(draft.text)}"><div>${btn('note', 'לשמור הערה')}</div>`;
  if (r.kind === 'online' && r.key && r.status !== 'cancelled') {
    // §1054 - חיפוש גם לפי טלפון. למי שעוד לא מאושר אין כפתור שיוך
    const q = draft.fanQ.trim().toLowerCase(), qd = digits(q), sug = [];
    const one = (id, n, w) => `<div>${okFan({ id }) ? btn('buyer', esc(n), ` data-m="${esc(id)}"`) : `<b>${esc(n)}</b> <span class="fl">עוד לא חבר מאושר</span>`} <span class="mut">${esc(w)}</span></div>`;
    // §1055 - שורה אחת לכל אוהד, עם כל הסיבות יחד: טלפון, שם, פתיחת קוד
    if (!r.memberId) {
      const by = new Map(), add = (o, w, hot) => { const x = by.get(o.id) || { id: o.id, name: o.name, w: [], hot: false }; x.w.push(w); x.hot = x.hot || hot; by.set(o.id, x); };
      r.phoneHits.forEach((x) => add(x, 'אותו טלפון כמו בהזמנה', true));
      r.openers.filter((o) => o.same).forEach((o) => add(o, 'אותו שם, ו' + openTxt(o), true));
      if (r.cand && !r.openers.some((o) => o.same)) add(r.cand, r.noOpens ? 'אותו שם כמו בהזמנה' : 'אותו שם, אבל הקוד לא נפתח אצלו ב-3 הימים שלפני הקנייה', false);
      r.openers.filter((o) => !o.same).forEach((o) => add(o, openTxt(o), false));
      sug.push(...by.values());
    }
    const hits = q.length >= 2 ? (C.fans() || []).filter((f) => f.name && (f.name.toLowerCase().includes(q) || (qd.length >= 4 && digits(f.phone).includes(qd)))).slice(0, 8) : [];
    const who = `<h4>${r.memberId ? 'להחליף אוהד' : 'מי קנה?'}</h4>${r.customer ? `<p class="lg1">שם הלקוח בהזמנה: ${esc(r.customer)}</p>` : ''}${r.phone ? `<p class="lg1">הטלפון בהזמנה: <bdi>${esc(r.phone)}</bdi> <span class="mut">נמחק אחרי שמחליטים, ולכל היותר אחרי 30 יום</span></p>` : ''}
      ${sug.map((x) => `<div class="wb${x.hot ? ' hot' : ''}">${one(x.id, x.name, x.w.join(' · '))}${x.hot ? '<span class="fl hot">התאמה חזקה</span>' : ''}</div>`).join('')}${r.openersMore ? `<p class="mut">ועוד ${r.openersMore} שפתחו מוקדם יותר.</p>` : ''}${!r.memberId && r.noOpens ? '<p class="mut">פתיחות הקוד לא נטענו, אז חסרים כאן שמות.</p>' : !r.memberId && !sug.length ? '<p class="lg1">אף אוהד לא פתח את הקוד ב-3 הימים שלפני הקנייה.</p>' : ''}
      <input data-d="fanQ" id="yzdFq" type="text" placeholder="חיפוש אוהד לפי שם או טלפון" aria-label="חיפוש אוהד" value="${esc(draft.fanQ)}" style="margin-top:6px"> ${hits.map((f) => one(f.id, f.name, f.phone || '')).join('')}${r.memberId ? btn('buyer', 'לבטל את השיוך', ' data-m=""') : r.status === 'order' ? `<div>${btn('nofan', 'לא חבר שלנו')} <span class="mut">יורדת מ"לטיפול", בלי מטבעות</span></div>` : ''}`;
    h = r.status === 'order' ? `<div style="margin-bottom:16px">${who}</div>` + h : h + who;   // §1055 - זו ההחלטה, אז היא ראשונה
  }
  if (r.kind === 'online' && r.key && r.status !== 'cancelled') h += `<h4>ההזמנה בוטלה?</h4><p class="mut" style="margin:0">${r.memberId ? 'המטבעות של האוהד על ההזמנה הזאת יורדים.' : 'ההזמנה יורדת מהרשימה של "לטיפול".'}</p>${btn('cancel', 'לסמן שבוטלה')}`;
  if (r.kind === 'online' && r.status === 'cancelled') h += `<div>${btn('uncancel', 'הביטול היה טעות, להחזיר')}</div>`;
  if (r.legacy) h += '<p class="mut" style="margin-top:8px">מימוש מלפני הקוד החדש - לצפייה בלבד.</p>';
  if ((r.log || []).length) h += `<h4>מה נעשה</h4>${r.log.slice().reverse().map((l) => `<p class="lg1">${dt(l.at)} · ${LOG[l.type] || ''}${l.text ? ': ' + esc(l.text) : ''}</p>`).join('')}`;
  return `<div class="bd">${rowMsg ? `<div class="ok">${esc(rowMsg)}</div>` : ''}${h}</div>`;
}

function rowHtml(r, wd) {
  const s = stOf(r), own = owner(r.bizId), on = openId === r.id;
  const sub = [KINDS[r.kind], r.branch, r.via === 'call' ? 'חיוג' : r.via === 'wa' ? 'וואטסאפ' : '', r.orderNo ? 'הזמנה ' + r.orderNo : ''].filter(Boolean).join(' · ');
  const reminds = (r.log || []).filter((l) => l.type === 'remind').length;
  const flags = (isOld(r) ? `<span class="fl hot">חריג · ${openDays(r)} ימים בלי עדכון</span>` : OPEN.includes(r.status) && openDays(r) >= 1 ? `<span class="fl">${openDays(r) === 1 ? 'יום' : openDays(r) + ' ימים'} בלי עדכון</span>` : '') + (isProb(r) ? '<span class="fl">בעיה</span>' : '') + (r.decidedBy === 'admin' ? '<span class="fl">החלטה שלך</span>' : '');
  return `<div class="li${on ? ' on' : ''}"><button class="lh${wd ? ' wd' : ''}" data-row="${esc(r.id)}" aria-expanded="${on}">
    <span class="t">${r.at ? (wd ? dt(r.at) : hm(r.at)) : '-'}</span><span><b>${esc(r.bizName)}</b><small>${esc([own, sub].filter(Boolean).join(' · '))}</small></span>
    <span><b>${esc(r.fanName || r.fan || r.customer || 'לא ידוע מי קנה')}</b>${!r.memberId && r.customer ? '<small>לקוח באתר, לא שויך</small>' : ''}${reminds ? `<small>${reminds === 1 ? 'תזכורת אחת' : reminds + ' תזכורות'}</small>` : ''}</span>
    <span class="stc"><span class="st ${s[3]}">${esc(s[1])}</span>${flags}${miniHtml(r)}</span><span class="am">${r.amount != null ? money(r.amount) : ''}</span></button>${on ? bodyHtml(r) : view === 'todo' && todoOf(r) !== 'snooze' ? `<div class="wy"><span>${esc(why(r))}</span><div>${quick(r)}</div></div>` : ''}</div>`;
}

const sumOf = (rows) => rows.filter(isDone).reduce((a, r) => a + (Number(r.amount) || 0), 0);
const nDeals = (n) => (n === 1 ? 'רשומה אחת' : n + ' רשומות');
function groupsHtml(rows) {
  const g = new Map();
  for (const r of rows) {
    const k = group === 'day' ? dayKey(r.at) : group === 'biz' ? r.bizId || r.bizName : r.memberId || (r.customer ? 'c:' + r.customer : '');
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(r);
  }
  const list = [...g.entries()];
  // דירוג: לפי מה שבאמת בוצע (לא קודים שפגו / פניות). מי שלא ידוע מי הוא - בסוף
  const nDone = (rs) => rs.filter(isDone).length, nWait = (rs) => rs.filter((r) => OPEN.includes(r.status)).length;
  const score = { n: (rs) => [nDone(rs), sumOf(rs)], sum: (rs) => [sumOf(rs), nDone(rs)], wait: (rs) => [nWait(rs), rs.filter(isOld).length] }[rank];
  const known = (rs) => (group === 'biz' || rs[0].memberId ? 1 : 0);
  if (group !== 'day') list.sort((a, b) => { const x = score(a[1]), y = score(b[1]); return known(b[1]) - known(a[1]) || y[0] - x[0] || y[1] - x[1] || b[1].length - a[1].length; });
  let pos = 0;
  let left = shown, h = '', more = false;
  for (const [k, rs] of list) {
    if (left <= 0) { more = true; break; }
    const sum = sumOf(rs), meta = nDeals(rs.length) + (sum ? ' · ' + money(sum) : '');
    if (group === 'day') {
      h += `<div class="gh"><h3>${k ? dm(rs[0].at) : 'בלי תאריך'}</h3><span>${meta}</span></div>` + rs.slice(0, left).map((r) => rowHtml(r)).join('');
      if (rs.length > left) more = true;
      left -= rs.length; continue;
    }
    const id = group + ':' + k, on = openGroups.has(id), wait = rs.filter((r) => OPEN.includes(r.status)).length, old = rs.filter(isOld).length;
    const name = group === 'biz' ? rs[0].bizName + (owner(rs[0].bizId) ? ' · ' + owner(rs[0].bizId) : '') : rs[0].fanName || (rs[0].customer ? rs[0].customer + ' (לקוח באתר, לא שויך)' : 'לא ידוע מי קנה');
    const d = nDone(rs), rest = rs.filter((r) => !isDone(r) && !OPEN.includes(r.status)).length;
    h += `<button class="gh" data-grp="${esc(id)}" aria-expanded="${on}"><b>${known(rs) ? ++pos + '. ' : ''}${esc(name)}</b><span><b>${!d ? 'עוד אין עסקאות שבוצעו' : d === 1 ? 'עסקה אחת' : d + ' עסקאות'}</b>${sum ? ' · ' + money(sum) : ''}${rest ? ` · ועוד ${rest === 1 ? 'רשומה אחת אחרת' : rest + ' רשומות אחרות'}` : ''}</span>${wait ? `<span class="w">${wait === 1 ? 'אחת מחכה' : wait + ' מחכות'} לעדכון${!old ? '' : old === wait ? ' מעל שבוע' : `, ${old === 1 ? 'אחת' : old} מעל שבוע`}</span>` : ''}<span>${on ? '▴' : '▾'}</span></button>` + (on ? `<div class="gin">${groupBody(id, rs)}</div>` : '');
    left -= 1;
  }
  return h + (more ? '<button class="b more" data-more>להציג עוד</button>' : '');
}

const RANGES = [['היום', 0], ['7 ימים', 6], ['30 ימים', 29]];
const rangeFrom = (n) => dayKey(Date.now() - n * DAY);
function stepsHtml() {
  if (!F.kind || view !== 'all') return '';
  const rows = filtered(true), st = FLOW[F.kind].steps, n = (k) => (k === '2' && F.kind === 'store' ? ROWS.filter((r) => r.status === 'code').length : rows.filter((r) => stepKey(r) === k).length);
  const L = [['', 'כל השלבים', rows.length], ...st.map((t, i) => [String(i + 1), `${i + 1}. ${t}`, n(String(i + 1))]).slice(1), ['fin', 'הושלמו', n('fin')], ['end', 'נגמרו בלי עסקה', n('end')]];
  return `<div class="stp" role="group" aria-label="שלב בתהליך">${L.map(([k, l, c]) => `<button data-step="${k}" class="${F.step === k && !F.st ? 'on' : ''}${c ? '' : ' z'}" aria-pressed="${F.step === k}"><b>${c}</b>${l}</button>`).join('')}</div>`;
}
function filtersHtml() {
  const any = F.step || F.kind || F.st || F.q || F.from || F.to, td = dayKey(Date.now());
  const sts = (F.kind ? STATUS[F.kind] : [].concat(...Object.values(STATUS))).filter((s, i, a) => a.findIndex((x) => x[0] === s[0]) === i);
  return `<div class="flt"><input id="yzdQ" type="search" style="flex:1;min-width:220px" placeholder="חיפוש: עסק, בעל העסק, לקוח, טלפון, מספר הזמנה" aria-label="חיפוש" value="${esc(F.q)}"></div>
    <div class="flt"><div>${[['', 'הכול'], ...Object.entries(KINDS)].map(([k, l]) => `<button class="b${F.kind === k ? ' on' : ''}" data-kind="${k}">${l}</button>`).join('')}</div></div>${stepsHtml()}
    <div class="flt"><div>${RANGES.map(([l, n]) => `<button class="b${F.to === td && F.from === rangeFrom(n) ? ' on' : ''}" data-range="${n}">${l}</button>`).join('')}</div>
      <label class="mut" style="margin:0">מתאריך <input id="yzdFrom" type="date" value="${esc(F.from)}"></label><label class="mut" style="margin:0">עד <input id="yzdTo" type="date" value="${esc(F.to)}"></label>
      ${view === 'all' && (!F.kind || F.st) ? `<select id="yzdS" aria-label="סטטוס"><option value="">כל הסטטוסים</option>${sts.map(([k, l]) => `<option value="${k}"${F.st === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
      ${any ? '<button class="b" data-clear>ניקוי</button>' : ''}</div>`;
}

let shown = 100;
function draw() {
  if (!root) return;
  const ae = document.activeElement, focusId = ae && root.contains(ae) ? ae.id : '', caret = focusId && ae.type !== 'date' ? ae.selectionStart : null;
  let h = '<h2>עסקאות</h2>';
  if (busy === 'load' && !loaded) { root.innerHTML = h + '<p class="mut">טוען…</p>'; return; }
  if (err && !loaded) { root.innerHTML = h + `<div class="note">לא נטען: ${esc(err)} <button class="b" data-reload>לנסות שוב</button></div>`; return; }
  const todoN = ROWS.filter((r) => !['', 'wait', 'snooze'].includes(todoOf(r))).length;
  h += `<div class="tabs">${[['all', 'כל העסקאות'], ['todo', 'לטיפול'], ['done', 'הושלמו'], ['codes', 'קודים שנפתחו'], ['coins', 'מטבעות ומתנות'], ['flow', 'התהליך'], ['cfg', 'הגדרות']].map(([k, l]) => { const n = k === 'todo' ? todoN : k === 'coins' && CT ? CT.count() : 0; return `<button class="tab${view === k ? ' on' : ''}" data-view="${k}">${l}${n ? `<i>${n}</i>` : ''}</button>`; }).join('')}
    <button class="b" data-reload${busy ? ' disabled' : ''}>↻ רענון</button></div>`;
  if (err) h += `<div class="note">הרענון נכשל, מוצג מה שנטען קודם: ${esc(err)}</div>`;
  if (view === 'cfg') { root.innerHTML = h + cfgHtml(); refocus(focusId, caret); return; }
  if (view === 'codes') { root.innerHTML = h + codesHtml(); refocus(focusId, caret); return; }
  if (view === 'coins') { root.innerHTML = h + CT.html(); refocus(focusId, caret); return; }
  if (view === 'flow') { root.innerHTML = h + flowHtml(); refocus(focusId, caret); return; }
  h += filtersHtml();
  if (onlineBusy) h += '<p class="mut">בודק הזמנות אונליין מול האתרים…</p>';
  if (onlineErr) h += `<div class="note">הזמנות אונליין לא נטענו: ${esc(onlineErr)}</div>`;
  const rows = filtered();
  if (view === 'todo') {
    const by = {}, G = TODO.filter((x) => x[0] !== 'wait');
    for (const r of rows) { const k = todoOf(r); if (k) (by[k] = by[k] || []).push(r); }
    const n = (k) => (by[k] || []).length, all = G.reduce((a, x) => a + n(x[0]), 0);
    h += `<div class="stp"><button data-todo="" class="${todoTab ? '' : 'on'}"><b>${all}</b>הכול</button>${G.map(([k, l]) => `<button data-todo="${k}" class="${todoTab === k ? 'on' : ''}${n(k) ? '' : ' z'}"><b>${n(k)}</b>${l}</button>`).join('')}</div>`;
    if (!all) h += '<p class="mut">אין כרגע מה לטפל.</p>';
    for (const [k, l, t] of G) {
      if (!n(k) || (todoTab && todoTab !== k)) continue;
      const rs = by[k].sort((a, b) => a.at - b.at), id = 'todo:' + k, m = openGroups.has(id) ? rs.length : 10;
      h += `<div class="gh"><h3>${l} (${rs.length})</h3><span>${t}</span></div>` + rs.slice(0, m).map((r) => rowHtml(r, true)).join('') + (rs.length > m ? `<button class="b" data-grp="${id}">להציג את כל ה-${rs.length}</button>` : '');
    }
    if (n('snooze') && !todoTab) h += `<button class="gh" data-grp="todo:sn" aria-expanded="${openGroups.has('todo:sn')}"><b>במעקב לתאריך (${n('snooze')})</b><span>יחזרו לכאן ביום שקבעת ${openGroups.has('todo:sn') ? '▴' : '▾'}</span></button>` + (openGroups.has('todo:sn') ? by.snooze.map((r) => rowHtml(r, true)).join('') : '');
    if (n('wait')) h += `<p class="mut" style="margin-top:14px">עוד ${n('wait')} עסקאות מחכות לעדכון ועדיין בזמן. הן לא צריכות אותך כרגע, ונמצאות ב"כל העסקאות".</p>`;
  } else {
    const list = view === 'done' ? rows.filter(isDone) : rows, sum = sumOf(list);
    h += `<div class="flt"><span class="mut" style="margin:0">לפי</span><div>${[['day', 'יום'], ['biz', 'עסק'], ['fan', 'אוהד']].map(([k, l]) => `<button class="b${group === k ? ' on' : ''}" data-group="${k}">${l}</button>`).join('')}</div>
      ${group === 'day' ? '' : `<select id="yzdRank" aria-label="סדר">${[['n', 'הכי הרבה עסקאות'], ['sum', 'הסכום הכי גבוה'], ['wait', 'הכי הרבה מחכות לעדכון']].map(([k, l]) => `<option value="${k}"${rank === k ? ' selected' : ''}>${l}</option>`).join('')}</select>`}
      <b style="font-size:15px">${nDeals(list.length)}${sum ? ` · ${money(sum)} בעסקאות שבוצעו` : ''}</b></div>`;
    const ck = ROWS.filter(isCheck).length;
    if (view === 'all' && ck && !F.st && !F.step && F.kind !== 'sale' && F.kind !== 'online') h += `<p class="mut">${ck === 1 ? 'קוד אחד נפתח ולא הוזן' : ck + ' קודים נפתחו ולא הוזנו'} בקופה, ולכן ${ck === 1 ? 'הוא לא ברשימה' : 'הם לא ברשימה'}. <button class="lk2" data-codes>${showCodes ? 'להסתיר' : 'להציג'}</button></p>`;
    if (F.kind === 'online' && OPENS) { const n = OPENS.reduce((a, s) => a + opensIn(s.list, 14).length, 0); h += `<p class="mut">${n === 1 ? 'פתיחת קוד אחת' : n + ' פתיחות קוד'} ב-14 הימים האחרונים. <button class="lk2" data-onop>לראות מי פתח</button></p>`; }   // §1055
    h += list.length ? groupsHtml(list) : `<p class="mut">${ROWS.length ? 'אין עסקאות שמתאימות.' : 'עוד אין עסקאות.'}</p>`;
  }
  root.innerHTML = h;
  refocus(focusId, caret);
}
function refocus(id, caret) {
  const e = id && root.querySelector('#' + id); if (!e) return;
  e.focus(); try { if (caret != null) e.setSelectionRange(caret, caret); } catch (x) { /* date / select */ }
}

// ── טיפול בעסקה ─────────────────────────────────────────────────────────────────────────────
const ERR = { bad_amount: 'צריך סכום במספרים.', too_soon: 'כבר נשלחה תזכורת בשעה האחרונה.', no_channel: 'התזכורת לא נשלחה: אין לבעל העסק חשבון מחובר או מייל. אפשר בוואטסאפ או בטלפון.', not_allowed: 'אי אפשר לעשות את זה בסטטוס הזה.' };
const named = (rows) => rows.map((x) => ({ ...x, bizName: bizName(x.bizId, x.bizName), fanName: x.fanName || (fanOf(x.memberId) || {}).name || '' }));
const withOnline = (rows) => named(rows).concat(ROWS.filter((x) => x.kind === 'online')).sort((a, b) => b.at - a.at);
async function act(body, okMsg) {
  if (rowBusy) return;
  rowBusy = true; rowMsg = ''; draw();
  const mine = openId;
  let m = '', ok = false;
  try {
    const r = await C.api('/deals-admin', body);
    if (!r || !r.ok) m = ERR[r && r.error] || 'לא נשמר - נסה שוב.';
    else { ok = true; m = okMsg; }
  } catch (e) { m = 'לא נשמר - נסה שוב.'; }
  if (ok) {
    if (openId === mine) { if (body.text) draft.text = ''; if (body.action === 'decide') draft.amount = ''; }
    try { const r = await C.api('/deals-admin', { action: 'list' }); if (!r || !r.ok) throw new Error('list'); ROWS = withOnline(r.rows || []); }
    catch (e) { m += ' הרשימה לא התעדכנה - לחץ "רענון".'; }
  }
  rowBusy = false; if (openId === mine) rowMsg = m;
  draw();
}
function linkOpen(r) {   // §1055 - אותו כלל כמו בשרת: הפתיחה האחרונה שלו לפני הקנייה
  const s = (OPENS || []).find((x) => x.id === r.bizId); if (!s) return;
  s.list.forEach((x) => { if (x.order === r.key) x.order = ''; });
  const hit = r.memberId && s.list.filter((x) => x.m === r.memberId && x.at <= r.at + 15 * 60e3 && x.at >= r.at - 4 * DAY).sort((a, b) => b.at - a.at)[0]; if (hit) hit.order = r.key;
}
async function setBuyer(r, mid) {
  if (rowBusy) return;
  rowBusy = true; rowMsg = ''; draw();
  try {
    const x = await C.api('/admin-shops', { action: 'setBuyer', key: r.key, memberId: mid, bizId: r.bizId, bizName: r.bizName, amount: r.amount, orderAt: r.at || null });
    if (!x || !x.ok) throw new Error((x && x.error) || '');
    const cur = ROWS.find((y) => y.id === r.id) || r;
    Object.assign(cur, { memberId: x.buyer ? x.buyer.id : '', fanName: x.buyer ? x.buyer.name : '', status: x.buyer ? 'assigned' : 'order', byPhone: false, own: !!(x.buyer && x.buyer.own), phone: '', phoneHits: [] });
    linkOpen(cur);
    draft.fanQ = ''; rowMsg = x.buyer ? 'שויכה ל' + x.buyer.name + ' ✓' : 'השיוך בוטל ✓';
  } catch (e) { rowMsg = /[א-ת]/.test(e.message) ? e.message : 'השיוך לא נשמר - נסה שוב.'; }
  rowBusy = false; draw();
}
async function setNoFan(r) {   // §1054
  if (rowBusy) return;
  rowBusy = true; rowMsg = ''; draw();
  try {
    const x = await C.api('/admin-shops', { action: 'setNone', key: r.key });
    if (!x || !x.ok) throw new Error('');
    Object.assign(ROWS.find((y) => y.id === r.id) || r, { status: 'nofan', phone: '', phoneHits: [] });
    rowMsg = 'סומנה: לא חבר שלנו ✓';
  } catch (e) { rowMsg = 'לא נשמר - נסה שוב.'; }
  rowBusy = false; draw();
}
async function setCancel(r, on) {
  if (rowBusy) return;
  rowBusy = true; rowMsg = ''; draw();
  try {
    const x = await C.api('/admin-shops', { action: 'setCancel', key: r.key, cancelled: on });
    if (!x || !x.ok) throw new Error((x && x.error) || '');
    const cur = ROWS.find((y) => y.id === r.id) || r;
    cur.cancelAt = on ? Date.now() : 0; cur.status = on ? 'cancelled' : cur.memberId ? 'assigned' : 'order';
    rowMsg = on ? 'סומנה כבוטלה ✓' : 'הוחזרה ✓';
  } catch (e) { rowMsg = 'לא נשמר - נסה שוב.'; }
  rowBusy = false; draw();
}
function waText(r) {
  const fan = r.fan || r.fanName, who = biz(r.bizId).ownerFirst;
  const what = r.status === 'fanSaid' && r.kind === 'store' ? `${fan} עדכן שקנה אצלכם ב-${dt(r.at)}` : r.kind === 'store' ? `${fan} קיבל את ההטבה אצלכם ב-${dt(r.eligibleAt || r.at)}` : `${fan} פנה אליכם מהאפליקציה ב-${dt(r.at)}`;
  return `היי${who ? ' ' + who : ''}, כאן רמי מ-Yellow Zone. ${what}. ${r.status === 'later' ? 'חסר לנו רק הסכום, אפשר' : 'מה קרה בסוף? אפשר'} לעדכן כאן בלחיצה:\n${r.link}`;
}
function doAct(t) {
  const r = ROWS.find((x) => x.id === openId); if (!r) return;
  const a = t.dataset.act, text = draft.text.trim(), tel = String(biz(r.bizId).ownerPhone || '').replace(/\D/g, '');
  if (a === 'fan') { if (window.openFanFullCard) window.openFanFullCard(r.memberId); return; }
  if (a === 'biz') { if (window.openBizFromFan) window.openBizFromFan(r.bizId); return; }
  if (a === 'allBiz' || a === 'allFan') {   // קפיצה לרשימה המלאה של העסק / האוהד - בלי הסינון שהיה, ורק הוא פתוח
    Object.keys(F).forEach((k) => { F[k] = ''; }); view = 'all'; group = a === 'allBiz' ? 'biz' : 'fan'; openId = ''; rowMsg = '';
    const gid = group + ':' + (group === 'biz' ? r.bizId : r.memberId);
    openGroups.clear(); openGroups.add(gid); delete groupPick[gid]; shown = Math.max(shown, ROWS.length); draw();
    const el = [...root.querySelectorAll('[data-grp]')].find((x) => x.dataset.grp === gid); if (el) { el.scrollIntoView({ block: 'start' }); el.focus({ preventScroll: true }); }
    return;
  }
  if (a === 'cancel' || a === 'uncancel') { setCancel(r, a === 'cancel'); return; }
  if (a === 'nofan') { setNoFan(r); return; }
  if (a === 'buyer') { setBuyer(r, t.dataset.m); return; }
  if (a === 'remind') { act({ action: 'remind', id: r.id }, 'התזכורת נשלחה ✓'); return; }
  if (a === 'wa') { window.open(`https://wa.me/${tel.replace(/^0/, '972')}?text=${encodeURIComponent(waText(r))}`, '_blank', 'noopener'); act({ action: 'log', id: r.id, type: 'wa' }, 'הוואטסאפ נפתח ונרשם ✓'); return; }
  if (a === 'call') { window.open('tel:' + tel, '_self'); act({ action: 'log', id: r.id, type: 'call' }, 'השיחה נרשמה ✓ אפשר להוסיף הערה מה סוכם.'); return; }
  if (a === 'note') { if (!text) { rowMsg = 'כותבים הערה ואז שומרים.'; draw(); return; } act({ action: 'log', id: r.id, type: 'note', text }, 'ההערה נשמרה ✓'); return; }
  if (a === 'follow') { const n = Number(t.dataset.n); act({ action: 'follow', id: r.id, days: n }, n ? 'נקבע מעקב ✓' : 'המעקב בוטל ✓'); return; }
  if (a === 'problemDone') { act({ action: 'problemDone', id: r.id, text }, 'הבעיה נסגרה ✓'); return; }
  if (a === 'decide') {
    const o = t.dataset.o;
    if (o === 'closed' && !draft.amount.replace(/\D/g, '')) { rowMsg = ERR.bad_amount; draw(); return; }
    act({ action: 'decide', id: r.id, outcome: o, amount: draft.amount, text }, 'ההחלטה נשמרה ✓');
  }
}

function newDraft() { const r = ROWS.find((x) => x.id === openId), a = r && r.fanSaid && ['dispute', 'fanSaid'].includes(r.status) && r.fanSaid.amount; draft = { amount: a ? String(a) : '', text: '', fanQ: '' }; }
function bind() {
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const D = t.dataset;
    if (D.quick) { openId = D.quick; newDraft(); rowMsg = ''; if (D.act) doAct(t); else draw(); return; }
    if ('todo' in D) { todoTab = D.todo; openId = ''; draw(); return; }
    if (D.act) { doAct(t); return; }
    if (D.row) { openId = openId === D.row ? '' : D.row; newDraft(); rowMsg = ''; draw(); return; }
    if (D.view) { view = D.view; F.st = F.step = ''; todoTab = ''; openId = ''; rowMsg = ''; shown = 100; draw(); return; }
    if (D.ck) { codeKind = D.ck; codeDays = 30; openCodes = ''; draw(); return; }   // §1055
    if ('onop' in D) { view = 'codes'; codeKind = 'online'; codeDays = 14; openCodes = ''; draw(); return; }
    if (D.ord) { Object.keys(F).forEach((k) => { F[k] = ''; }); F.kind = 'online'; view = 'all'; group = 'day'; openId = D.ord; newDraft(); rowMsg = ''; shown = 1000; draw(); root.querySelector('.li.on')?.scrollIntoView({ block: 'center' }); return; }
    if (D.cd) { codeDays = Number(D.cd); draw(); return; }
    if (D.cbiz) { openCodes = openCodes === D.cbiz ? '' : D.cbiz; draw(); return; }
    if (D.fk) { flowKind = D.fk; draw(); return; }
    if (D.fst) { Object.keys(F).forEach((k) => { F[k] = ''; }); F.kind = flowKind; F.st = D.fst; view = 'all'; group = 'day'; openId = ''; rowMsg = ''; shown = 100; draw(); return; }
    if (D.group) { group = D.group; openId = ''; shown = 100; draw(); return; }
    if ('pick' in D) { groupPick[D.gid] = D.pick; openId = ''; draw(); return; }
    if (D.grp) { if (!openGroups.delete(D.grp)) openGroups.add(D.grp); draw(); return; }
    if ('step' in D) { F.step = D.step; F.st = ''; openId = ''; shown = 100; draw(); return; }
    if ('codes' in D) { showCodes = !showCodes; draw(); return; }
    if ('kind' in D) { F.kind = D.kind; F.st = F.step = ''; shown = 100; draw(); return; }
    if (D.range) { const from = rangeFrom(Number(D.range)), to = dayKey(Date.now()), same = F.from === from && F.to === to; F.from = same ? '' : from; F.to = same ? '' : to; shown = 100; draw(); return; }
    if (D.c) { CT.click(t); return; }
    if ('reload' in D) { load(); CT.load(); return; }
    if ('rlon' in D) { RD.on = !!D.rlon; rlMsg = ''; draw(); return; }
    if ('rlsave' in D) { saveRules(); return; }
    if ('mdsave' in D) { saveMsgs(); return; }
    if (D.mdef) { for (const [k] of MSG_UI[D.mdef][2]) if (DEF[k]) MD[k] = DEF[k].text; mdMsg = 'עוד לא נשמר.'; draw(); return; }
    if (D.pf) { const k = openId + ':' + D.pf; t.disabled = true; C.api('/deals-admin', { action: 'file', id: openId, n: Number(D.pf) }).then((x) => { PIC[k] = x && x.ok ? x.url : ''; }, () => { PIC[k] = ''; }).then(draw); return; }
    if (D.mode) { if (D.mode !== CFG.mode) setMode(D.mode); return; }
    if (D.test) { testerQ = ''; setMode(CFG.mode, CFG.testers.concat(D.test)); return; }
    if (D.untest) { setMode(CFG.mode, CFG.testers.filter((x) => x !== D.untest)); return; }
    if ('clear' in D) { Object.keys(F).forEach((k) => { F[k] = ''; }); shown = 100; draw(); return; }
    if ('more' in D) { shown += 100; draw(); }
  });
  // תמונה נטענת כ-data:, ודפדפנים לא פותחים כזאת בלשונית - מגדילים במקום
  root.addEventListener('click', (e) => { const a = e.target.closest('[data-pic]'); if (a) { e.preventDefault(); a.classList.toggle('big'); } });
  root.addEventListener('input', (e) => {
    if (e.target.dataset.ci) { CT.input(e.target); return; }
    if (e.target.dataset.md) { const t = e.target.dataset, u = MSG_UI[t.i]; MD[t.md] = e.target.value.replace(/\n/g, t.md === 'wa' ? '\n' : ' '); mdMsg = ''; root.querySelector(`[data-mp="${t.i}"]`).innerHTML = msgPrev(u[3], u[2].map((x) => x[0])); return; }
    if (e.target.dataset.rl) { RD[e.target.dataset.rl] = e.target.value; rlMsg = ''; return; }
    const id = e.target.id, v = e.target.value, d = e.target.dataset.d;
    if (d) { draft[d] = v; if (d === 'fanQ') draw(); return; }
    if (id === 'yzdTq') { testerQ = v; draw(); return; }
    if (id === 'yzdRank') { rank = v; shown = 100; draw(); return; }
    const k = { yzdS: 'st', yzdQ: 'q', yzdFrom: 'from', yzdTo: 'to' }[id]; if (!k) return;
    F[k] = v; shown = 100; draw();
  });
}
