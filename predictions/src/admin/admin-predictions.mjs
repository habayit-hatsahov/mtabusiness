// הניחוש הצהוב - מסך הניהול. מודול אחד שנכנס לתוך אלמנט: mount(root, deps).
// לא קורא ולא כותב ל-Firestore: כל פעולה היא בקשה אחת ל-/pred/admin, והשרת מחליט אם היא מותרת.
// deps: api(body) → גוף התשובה (זורק Error עם הודעה בעברית), searchMembers(q) → [{uid, name, phone}]
import { isDerby, gameOf } from '../engine/derby.mjs';
import { load365 } from './scores365.mjs';
import { loadFixtures, stadiumOf, compare } from './fixtures365.mjs'; // §943
import { createQuizEdit, QUIZ_EDIT_CSS } from './admin-quiz-edit.mjs'; // §943
import { approveBy, quizLockAt } from '../quiz/engine.mjs';
import { validateResult, isBonusNum, QUESTION_ORDER, DEFAULT_CONFIG, pointsOf, POINTS5, fiveOf } from '../engine/scoring.mjs';
import { shareText, fromEngine, KIND, LV, parseText, toEngine, check as quizCheck } from './quiz-text.mjs'; // §945
import { createData, DATA_CSS } from './admin-pred-data.mjs';
import { createQuizData } from './admin-quiz-data.mjs'; // §899
import { createYlPeople, PEOPLE_CSS } from './admin-yl-people.mjs'; // §900
import { createCompare, COMPARE_CSS } from './admin-yl-compare.mjs'; // §901
import { createPushes, PUSH_CSS } from './admin-yl-push.mjs'; // §1049
import { splitRows, splitLine, doneLabel, BOTH_NOTE } from './admin-yl-split.mjs'; // §1051
import { createMeasure } from './admin-yl-measure.mjs'; // §1049
import { createHomeCfg, HOME_LBL, HOME_CSS } from './admin-yl-home.mjs'; // §1081
import { createHomeTexts, TEXT_CSS } from './admin-yl-texts.mjs'; // §1082
import { createPreview } from './admin-yl-preview.mjs'; // §1091
import { createRoundPrizes, PRIZE_CSS } from './admin-yl-prizes.mjs'; // §1085
import { teamKey } from '../engine/hometx.mjs';
import { prizeIn } from '../engine/prizes.mjs';
// הניקוד נשמר ×10 (83 = 8.3) - מוצג כאן כמו אצל האוהד
const P = (n) => (n == null ? n : String(Math.round(n) / 10));
import { TEAMS, HOME_STADIUM, COMPS } from '../server/season-data.mjs';

const H = 3600000, TZ = 'Asia/Jerusalem', OTHER = '__other';
const POS = { GK: 'שוערים', DF: 'הגנה', MF: 'קישור', FW: 'התקפה' };
const Q = { dir: 'כיוון', exact: 'תוצאה מדויקת', scorers: 'כובשים', ht: 'מחצית', cs: 'שער נקי', ast: 'מבשל', sub1: 'ראשון מהספסל', subsc: 'מחליף יכבוש', bonusQ: 'שאלת בונוס', yc: 'למי יותר צהובים', ycp: 'איזה שחקן יקבל צהוב' };
const ST = { draft: ['טיוטה', ''], open: ['פתוח לשחק', 'y'], locked: ['ננעל - מחכה לתוצאה', 'b'], pending: ['ממתין לפרסום', 't'], published: ['פורסם', ''], cancelled: ['בוטל', ''], void: ['לא נספר', ''] };
const ACT = { push_config: 'תזכורות: נוסח קבוע או מתג של קבוצה', push_edit: 'תזכורת: שינוי למחזור אחד', push_time: 'תזכורת: מועד', push_cancel: 'תזכורת בוטלה', push_restore: 'תזכורת הוחזרה', create: 'משחק נוצר', update: 'משחק נערך', home_text: 'טקסטים בדף הבית', round_prize: 'פרס של מחזור', open: 'המחזור נפתח', reschedule: 'מועד שונה', reopen: 'נפתח מחדש אחרי דחייה', cancel: 'משחק בוטל', void: 'סומן "לא נספר"', result_enter: 'תוצאה הוזנה', result_edit: 'תוצאה תוקנה בהמתנה', publish: 'פורסם וחושב', publish_now: 'פורסם בלי להמתין', correct: 'תיקון רשמי', void_q: 'שאלה בוטלה', season_recompute: 'העונה חושבה מחדש', add_player: 'שחקן נוסף לסגל', disqualify: 'משתתף נפסל', requalify: 'משתתף הוחזר', delete_league: 'ליגת חברים נמחקה', setup: 'העונה הוקמה', settings: 'הגדרות שונו', squad: 'הסגל שונה', tester_on: 'בודק נוסף', tester_off: 'בודק הוסר', link_on: 'נוצר קישור בדיקה', link_off: 'קישור הבדיקה בוטל', name_reset: 'שם אופס', name_keep: 'דיווח על שם נסגר, השם נשאר', name_unblock: 'חסימת שם בוטלה' };
// §901 מצב החידון של משחק, בלשונית "משחקים"
const QZ = { draft: ['טיוטה - מחכה לאישור', 't'], approved: ['אושר, ייפתח יחד עם הניחוש', ''], open: ['פתוח לשחק', 'y'], locked: ['ננעל, מחכה לפרסום', 'b'], published: ['פורסם', ''], skipped: ['לא אושר בזמן - דולג', ''], cancelled: ['בוטל', ''] };
const SET_LBL = { enabled: 'הניחוש הצהוב פועל', testersOnly: 'בודקים בלבד', autoOpen: 'פתיחה אוטומטית', autoPush: 'תזכורות אוטומטיות', resultsPush: 'פוש תוצאות', periods: 'תאריכי החודש הראשון', ...HOME_LBL };
const STEP = { lock: 'נעילת משחק', publish: 'פרסום תוצאה', open: 'פתיחת המשחק הבא', opened: 'הודעת "נפתחו הניחושים"', remind: 'שליחת תזכורת', round: 'סיכום המחזור', results: 'שליחת תוצאות', overdue: 'תזכורת לתוצאה חסרה', job: 'חישוב מחדש' };
const FIXED = [
  ['נעילה', 'בשריקת הפתיחה, או בשעה שנקבעה למשחק. לפי שעון השרת'], ['פרסום תוצאה', '30 דקות אחרי ההזנה, או "פרסום מיד"'],
  ['תזכורת לאוהדים', 'תזכורת אחת לכל היותר לאוהד בכל מחזור, רק למי שביקש ולא השלים. לא בשבת, ורק בין 09:00 ל-21:30. ניהול: "שליחות"'],
  ['אליך', 'התראה אם אין תוצאה שעתיים אחרי השריקה'], ['ניקוד בניחוש', '5 שאלות, עד 10 נקודות. שאלת בונוס, כשיש - עוד 2. ניחוש נדיר מזכה רק מ-30 עונים. מי שניחש שמכבי לא תכבוש נשאל איזה שחקן יקבל צהוב במקום מי יכבוש'],
  ['ליגות חברים', 'עד 50 חברים, עד 10 ליגות לאוהד. מי שהוסר לא חוזר עם אותו קוד'], ['ניקוד בחידון', '5 שאלות, 2 נקודות לתשובה נכונה. ניסיון אחד, עם שעון לכל שאלה'], ['שוויון בניחוש', 'תוצאות מדויקות, אז נקודות בסיס, אז מי ששמר מוקדם יותר. לכל אחד מקום משלו. אין פרסים בניחוש הצהוב'],
];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (x) => String(x).replace(/["'״׳`-]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const fmt = (d) => new Intl.DateTimeFormat('he-IL', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d));
const dayOf = (d) => new Intl.DateTimeFormat('he-IL', { timeZone: TZ, day: 'numeric', month: 'numeric' }).format(new Date(d));
const hhmm = (d) => new Intl.DateTimeFormat('he-IL', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d));
// שדה תאריך ושעה תמיד בשעון ישראל, גם אם המחשב באזור זמן אחר
export function toLocal(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(d)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export function fromLocal(v) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v || '')) return null;
  const want = Date.parse(v + ':00Z');
  if (isNaN(want)) return null;
  let t = want;
  for (let i = 0; i < 3; i++) t += want - Date.parse(toLocal(t) + ':00Z');
  return new Date(t).toISOString();
}
const vs = (m) => (isDerby(m.opponent) ? 'הדרבי' : m.home ? `מכבי - ${m.opponent}` : `${m.opponent} - מכבי`);
const pname = (x) => (x === 'OG' ? 'שער עצמי' : x);

export const CSS = `
.pz{--y:#FFD400;--yd:#E6C200;--ink:#0A2A66;--ink2:#3A4C7A;--ink3:#5F6E90;--line:#E3E7EC;--soft:#F2F3F6;--tint:#FFF6C7;max-width:820px;margin:0 auto;color:var(--ink);font-size:15px;line-height:1.45}.pz.pz-wide{max-width:1480px}
.pz *{box-sizing:border-box}.pz button,.pz input,.pz select,.pz textarea{font:inherit;color:inherit}.pz button{border:0;background:none;cursor:pointer}
.pz button:focus-visible,.pz input:focus-visible,.pz select:focus-visible,.pz textarea:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.pz-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:14px;overflow-x:auto;scrollbar-width:none}.pz-tabs::-webkit-scrollbar{display:none}
.pz .pz-tabs button{padding:11px 14px;font-weight:700;color:var(--ink3);white-space:nowrap;min-height:44px;border-bottom:3px solid transparent}.pz .pz-tabs .on{color:var(--ink);border-bottom-color:var(--y)}
.pz-top{display:flex;align-items:center;gap:10px;margin-bottom:12px}.pz-top h2{font-size:19px;font-weight:800;margin:0;flex:1}
.pz-back{width:44px;height:44px;border-radius:50%;background:var(--soft)!important;font-size:20px;flex:none}
.pz-card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:15px;margin-bottom:12px}
.pz-h{font-size:15.5px;font-weight:800;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.pz-h small,.pz-note{font-size:13px;color:var(--ink3);font-weight:500}
.pz-btn{display:block;width:100%;min-height:48px;padding:11px 14px;border-radius:12px;background:var(--soft)!important;font-weight:700;margin-top:8px}
.pz-btn.main{background:var(--y)!important;font-weight:800}.pz-btn.navy{background:var(--ink)!important;color:#fff!important}.pz-btn:disabled,.pz-chip:disabled{opacity:.45;cursor:not-allowed}
.pz-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pz-two>*,.pz-two input{min-width:0}
.pz-pill{font-size:12px;font-weight:700;padding:4px 10px;border-radius:99px;background:var(--soft);color:var(--ink2);white-space:nowrap}.pz-pill.y{background:var(--y);color:var(--ink)}.pz-pill.b{background:var(--ink);color:#fff}.pz-pill.t{background:var(--tint);color:var(--ink)}
.pz-m{display:flex!important;width:100%;text-align:right;align-items:center;gap:10px}.pz-m>span:first-child{flex:1;min-width:0}.pz-m b{font-size:16px;display:block}
.pz-alert{background:var(--tint);border:1px solid var(--yd);border-radius:12px;padding:11px 13px;font-weight:600;font-size:14px;margin-bottom:10px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.pz-alert button{text-decoration:underline;font-weight:800;min-height:32px}
.pz-f{margin-bottom:13px}.pz-f>label,.pz-l{display:block;font-size:13px;font-weight:600;color:var(--ink3);margin-bottom:5px}
.pz input[type=text],.pz input[type=number],.pz input[type=date],.pz input[type=datetime-local],.pz select,.pz textarea{width:100%;min-height:46px;padding:10px 12px;border:1px solid #C9D0DB;border-radius:10px;background:#fff;font-size:16px}.pz textarea{min-height:76px}
.pz-seg{display:flex;background:var(--soft);border-radius:12px;padding:3px;gap:3px}.pz-seg button{flex:1;min-height:44px;padding:6px;border-radius:10px;font-weight:700;font-size:14px;color:var(--ink2)}.pz-seg .on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(10,42,102,.18)}
.pz-score{display:flex;align-items:center;justify-content:center;gap:14px}.pz-score small{display:block;text-align:center;color:var(--ink3);font-weight:600;margin-bottom:4px}
.pz-step{display:flex;align-items:center;gap:6px}.pz-step button{width:44px;height:44px;border-radius:12px;background:var(--soft);font-size:21px;font-weight:700}.pz-step b{min-width:34px;text-align:center;font-size:28px;font-variant-numeric:tabular-nums}
.pz-chips{display:flex;flex-wrap:wrap;gap:7px}.pz-chip{min-height:40px;padding:7px 12px;border-radius:99px;background:var(--soft)!important;font-size:14px;font-weight:600}.pz-chip.on{background:var(--y)!important;font-weight:800}.pz-chip.alt{background:#fff!important;border:1px dashed #9AA6C0!important}.pz-chip.alt.on{background:var(--ink)!important;color:#fff!important}
.pz-iss{background:#EEF2FA;border-radius:12px;padding:11px 13px;font-size:14px;margin:10px 0}.pz-iss.ok{background:var(--tint)}
.pz-r{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:14px}.pz-h+.pz-r{border-top:0}.pz-r>span:first-child{min-width:0}.pz-r .lnk{font-size:13px;text-decoration:underline;color:var(--ink2);min-height:36px;flex:none}
.pz-k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;margin-bottom:10px}.pz-k div{background:var(--soft);border-radius:12px;padding:9px 4px}.pz-k b{display:block;font-size:20px}.pz-k span{font-size:12px;color:var(--ink3)}
.pz-bar{height:6px;background:var(--soft);border-radius:9px;overflow:hidden;margin-top:4px}.pz-bar i{display:block;height:100%;background:var(--y)}
.pz-sw{width:52px;height:30px;border-radius:99px;background:#B4BDCC!important;position:relative;flex:none}.pz-sw::after{content:"";position:absolute;top:3px;right:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:right .15s}.pz-sw[aria-checked=true]{background:var(--ink)!important}.pz-sw[aria-checked=true]::after{right:25px}
.pz-bg{position:fixed;inset:0;background:rgba(10,42,102,.45);z-index:9000;display:flex;align-items:center;justify-content:center;padding:14px}.pz-sh{background:#fff;border-radius:16px;padding:18px;width:100%;max-width:440px;max-height:88vh;overflow:auto}.pz-sh h3{margin:0 0 6px;font-size:18px}
.pz-toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:var(--ink);color:#fff;padding:12px 18px;border-radius:12px;z-index:9100;max-width:92vw;text-align:center;font-size:14.5px}
.pz-card[data-sec]{scroll-margin-top:80px}.pz-card.need{border:2px solid var(--yd);background:#FFFDF0}
@media(max-width:560px){.pz-tabs{gap:0}.pz .pz-tabs button{flex:1;padding:11px 4px;font-size:14px}.pz-score{gap:8px}}
@media(prefers-reduced-motion:reduce){.pz-sw::after{transition:none}}`;

export function mount(root, { api, searchMembers, quizApi = null, saveHome = null, saveTexts = null, saveAllTexts = null, savePrizes = null, roundWinner = null, loadCard = null, cardInfo = null }) {
  let dg = 'league', O = null, view = 'matches', arg = null, D = null, F = null, sheet = null, busy = false, period = null, hits = null, seq = 0;
  root.classList.add('pz'); root.dir = 'rtl';
  if (!document.getElementById('pzCss')) { const s = document.createElement('style'); s.id = 'pzCss'; s.textContent = CSS + DATA_CSS + PEOPLE_CSS + COMPARE_CSS + QUIZ_EDIT_CSS + PUSH_CSS + HOME_CSS + TEXT_CSS + PRIZE_CSS; document.head.append(s); }
  root.innerHTML = '<div data-main></div><div data-sheet></div><div data-toast role="status" aria-live="polite"></div>';
  const $ = (s) => root.querySelector(s), main = $('[data-main]');
  const now = () => Date.parse(O.now);
  const status = (m) => (m.status === 'open' && now() >= Date.parse(m.lockAt) ? 'locked' : m.status);
  const pill = (m) => `<span class="pz-pill ${ST[status(m)][1]}">${ST[status(m)][0]}</span>`;
  const btn = (a, t, c = '', extra = '') => `<button class="pz-btn ${c}" data-a="${a}" ${extra}>${t}</button>`;
  function toast(t) { const el = $('[data-toast]'); el.innerHTML = `<div class="pz-toast">${esc(t)}</div>`; clearTimeout(toast.h); toast.h = setTimeout(() => { el.innerHTML = ''; }, 4000); }

  /* ── טעינה וניווט ── */
  const data = createData({ root, api, searchMembers, esc, dayOf, fmt, vs, btn, top: (t) => top(t), qLabel: Q, qOrder: QUESTION_ORDER, draw: () => draw() });
  const qdata = createQuizData({ root, api, searchMembers, esc, dayOf, btn, top: (t) => top(t), draw: () => draw() }); // §899
  const cmp = createCompare({ esc, dayOf }); // §901
  const ylp = createYlPeople({ root, api, searchMembers, esc, dayOf, btn, top: (t) => top(t), draw: () => draw() }); // §900
  const psh = createPushes({ root, esc, fmt, vs, btn, draw: () => draw(), run: (...a) => run(...a), openSheet: (s) => openSheet(s), toLocal, fromLocal, now }), msr = createMeasure({ esc, dayOf, qLabel: Q }); psh.setApi(api); // §1049
  const hcf = createHomeCfg({ btn, draw: () => draw(), run: (...a) => run(...a), openSheet: (s) => openSheet(s), save: (...a) => saveHome(...a) });
  // §1082, §1085 מה כתוב בכרטיס, ופרס בכל מחזור
  const vsG = (m) => (isDerby(m.opponent) ? 'הדרבי' : gameOf(m.opponent)), soonT = (o) => { const S = new Map(), put = (name, kickoff) => { const k = teamKey(name); if (k && !S.has(k)) S.set(k, { name: isDerby(name) ? 'הפועל תל אביב' : name, kickoff }); }; [...o.matches.filter((m) => ['draft', 'open', 'locked'].includes(m.status)), ...(FX.list || [])].sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff)).forEach((m) => put(m.opponent, m.kickoff)); [...TEAMS.map((t) => t.name), ...Object.keys(o.settings.homeTx?.teams || {})].forEach((n) => put(n)); return [...S.values()]; };
  const htx = createHomeTexts({ btn, esc, draw: () => draw(), run: (...a) => run(...a), save: (...a) => saveTexts(...a), saveAll: (...a) => saveAllTexts(...a), when: (d) => fmt(d), day: (d) => dayOf(d), vsGame: vsG, teams: soonT, prizeOf: (m) => prizeIn(O?.settings.prizes, m), preview: createPreview({ load: loadCard, info: cardInfo, now }) });
  const rpz = createRoundPrizes({ btn, esc, draw: () => draw(), run: (...a) => run(...a), openSheet: (s) => openSheet(s), save: (...a) => savePrizes(...a), winner: roundWinner, fixtures: () => FX.list, when: (d) => fmt(d), vsGame: vsG, now, quizLockAt: (k) => Date.parse(quizLockAt(k)) });
  // §943 הכנת החידון מתוך המשחק
  const qed = createQuizEdit({ root, quizApi, esc, fmt, btn, top: (t) => top(t), draw: () => draw(), go: (...a) => go(...a), run: (...a) => run(...a), toast, openSheet: (s) => openSheet(s), closeSheet: () => CLICK.close(), toLocal, fromLocal, where: (m) => `${fmt(m.kickoff)}, ${m.home ? HOME_STADIUM : m.stadium}`, now, share });
  const LOAD = { pushes: () => api({ action: 'pushes' }), fans: () => api({ action: 'ylPeople' }), // §901 נתונים: הניחוש הצהוב / חידון המכביסטים / השוואה. §1048 קודם הליגה כולה. משחקים: גם מצב החידון של כל משחק (בלי לעכב את הרשימה אם נכשל)
    data: () => (dg === 'quiz' ? api({ action: 'quizData' }) : dg === 'msr' ? api({ action: 'rounds' }) : dg === 'cmp' ? Promise.all([api({ action: 'insights' }), api({ action: 'quizData' })]).then(([P, Q]) => ({ P, Q })) : api({ action: dg === 'pred' ? 'insights' : 'league' })),
    matches: () => api({ action: 'ylMatches' }).catch(() => ({ failed: true })),
    quizq: async () => { const d = await api({ action: 'match', matchId: arg }); await qed.load(d.match); return d; },
    match: () => Promise.all([api({ action: 'match', matchId: arg }), api({ action: 'ylMatches', matchId: arg }).catch(() => null), quizApi ? quizApi({ action: 'get', matchId: arg }).catch(() => null) : null]).then(([m, y, qz]) => ({ ...m, yl: y, qz })), /* §945 גם שאלות החידון */ table: () => api({ action: 'table', period }), audit: () => api({ action: 'audit' }), settings: async () => ({ ...(await api({ action: 'people' })), ...(await api({ action: 'duplicates' })) }) };
  // משחקים שהתחילו ועוד לא פורסמה להם תוצאה, מהישן לחדש. §943: בראש "משחקים", בלי לשונית נפרדת
  const toApprove = (o) => o.matches.filter((m) => m.status === 'pending' || m.status === 'locked' || (m.status === 'open' && Date.parse(o.now) >= Date.parse(m.lockAt))).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
  async function go(v, a = null, keep = false) {
    const my = ++seq;
    if (v === 'quiz') { dg = 'quiz'; v = 'data'; } // הלשונית הישנה "חידון המכביסטים" נמצאת עכשיו בתוך "נתונים"
    view = v; arg = a; hits = null; if (!keep) { D = null; data.reset(); qdata.reset(); ylp.reset(); psh.reset(); hcf.reset(); htx.reset(); rpz.reset(); if (v === 'home' && a) htx.pick(a); }
    if (!O) main.innerHTML = '<div class="pz-card pz-note">טוען…</div>'; else if (!keep) draw();
    try {
      const [o, d] = await Promise.all([api({ action: 'overview' }), LOAD[v] ? LOAD[v]() : null]);
      if (my !== seq) return; // עברו למסך אחר בזמן הטעינה
      O = o; D = d; draw(); if (v === 'home' && a && !keep) $('[data-sec=texts]')?.scrollIntoView({ block: 'start' }); if (v === 'matches' || v === 'home') loadFx(); if (v === 'match' && d.match.status !== 'draft') loadViews(a);
    } catch (e) { if (my === seq) main.innerHTML = `<div class="pz-card"><div class="pz-h">הטעינה נכשלה</div><div class="pz-note">${esc(e.message)}</div>${btn('reload', 'לנסות שוב', 'main')}</div>`; }
  }
  // פעולה אחת בכל פעם: לחיצה כפולה לא שולחת פעמיים. כשל = ההודעה של השרת, והטופס נשאר כמו שהיה
  async function run(body, okMsg, then) {
    if (busy) return; busy = true;
    root.querySelectorAll('.pz-btn,.pz-sw').forEach((b) => { b.disabled = true; });
    try {
      const r = await (typeof body === 'function' ? body() : api(body));
      busy = false; sheet = null; drawSheet(); toast(typeof okMsg === 'function' ? okMsg(r) : okMsg);
      await (then ? then(r) : go(view, arg, true));
    } catch (e) { busy = false; if (sheet) { sheet.err = e.message; drawSheet(); } else { if (F) F.err = e.message; draw(); } toast(e.message); }
  }
  function draw() {
    root.classList.toggle('pz-wide', view === 'fans'); // §914 האוהדים על כל רוחב המסך
    if (O.setup) { main.innerHTML = vSetup(); return; }
    const V = { matches: vMatches, data: vData, fans: () => ylp.view(D), table: vTable, squad: vSquad, audit: vAudit, settings: vSettings, pushes: () => psh.view(D), home: () => (saveTexts ? htx.view(O) : '') + (savePrizes ? rpz.view(O) : '') + hcf.view(O), quizq: () => qed.view(), match: vMatch, edit: vEdit, result: vResult }[view];
    const sub = ['match', 'edit', 'result', 'quizq'].includes(view) || (view === 'data' && dIn()) || (view === 'fans' && ylp.inside());
    const tabs = [['matches', 'משחקים'], ['fans', 'אוהדים'], ['pushes', 'שליחות'], ...(saveHome ? [['home', 'דף הבית']] : []), ['data', 'נתונים'], ['table', 'טבלה'], ['squad', 'סגל'], ['audit', 'יומן'], ['settings', 'הגדרות']];
    main.innerHTML = (sub ? '' : `<nav class="pz-tabs">${tabs.map(([k, t]) => `<button data-a="tab" data-v="${k}" class="${k === view ? 'on' : ''}" ${k === view ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav>`)
      + (LOAD[view] && !D && view !== 'matches' ? '<div class="pz-card pz-note">טוען…</div>' : V());
    if (saveTexts) htx.after(main, O); // §1091
    if (view === 'result') markNeed();
    const n = main.querySelector('.pz-tabs'), on = n?.querySelector('.on'); if (on) { const d = on.getBoundingClientRect().left - n.getBoundingClientRect().left; if (d < 0) n.scrollLeft += d; } // בטלפון: הלשונית הפתוחה תמיד נראית
  }
  // §1048 (רמי): מסתכלים על הליגה כמקשה אחת. הפילוח לפי אתגר - בלשונית משלו
  const dIn = () => (dg === 'quiz' ? qdata.inside() : ['league', 'pred'].includes(dg) && data.inside());
  function vData() {
    const by = !['league', 'msr'].includes(dg);
    const seg = (k, t) => `<button data-a="dg" data-v="${k}" class="${dg === k ? 'on' : ''}" aria-pressed="${dg === k}">${t}</button>`;
    return (dIn() ? '' : `<div class="pz-seg" style="margin-bottom:12px">${seg('league', 'הליגה')}${seg('msr', 'מדידה')}<button data-a="dg" data-v="cmp" class="${by ? 'on' : ''}" aria-pressed="${by}">לפי אתגר</button></div>${by ? `<div class="pz-seg" style="margin-bottom:12px">${seg('cmp', 'השוואה')}${seg('pred', 'הניחוש הצהוב')}${seg('quiz', 'חידון המכביסטים')}</div>` : ''}`)
      + (dg === 'quiz' ? qdata.view(D) : dg === 'cmp' ? cmp.view(D) : dg === 'msr' ? msr.view(D) : data.view(D));
  }
  const top = (t) => `<div class="pz-top"><button class="pz-back" data-a="back" aria-label="חזרה">→</button><h2>${t}</h2></div>`;

  /* ── הקמה ── */
  const vSetup = () => `<div class="pz-card"><div class="pz-h">הניחוש הצהוב עוד לא הוקם</div><div class="pz-note">קודם עונת בדיקה: משחקים בה רק הבודקים, בלי פרסים, והנקודות לא עוברות לעונה האמיתית. הליגה נשארת כבויה עד שמפעילים ב"הגדרות".</div>${btn('setup', 'הקמת עונת בדיקה', 'main')}</div>`;

  /* ── משחקים ── */
  const mode = () => (!O.settings.enabled ? 'off' : O.settings.testersOnly ? 'test' : 'on');
  function alerts() {
    let h = '';
    if (mode() === 'off') h += `<div class="pz-alert"><span>הניחוש הצהוב כבוי: אוהדים לא יכולים לשחק, ושום דבר לא קורה לבד.</span><button data-a="tab" data-v="settings">להגדרות</button></div>`;
    if (mode() === 'test') h += `<div class="pz-alert"><span>הרצה סגורה: רק הבודקים שברשימה משחקים.</span><button data-a="tab" data-v="settings">לרשימה</button></div>`;
    if (O.reports) h += `<div class="pz-alert"><span>${O.reports === 1 ? 'דיווח אחד על שם או תמונה מחכה לבדיקה.' : `${O.reports} דיווחים על שמות ותמונות מחכים לבדיקה.`}</span><button data-a="tab" data-v="settings">לבדיקה</button></div>`;
    for (const id of O.overdue) { const m = O.matches.find((x) => x.id === id); h += `<div class="pz-alert"><span>${esc(gameOf(m.opponent))} נגמר ועדיין אין תוצאה.</span><button data-a="match" data-id="${id}">להזנה</button></div>`; }
    for (const f of O.fails) h += `<div class="pz-alert"><span>פעולה אוטומטית נכשלה: ${STEP[f.step] || esc(f.step)} (${f.count} פעמים, אחרון ${fmt(f.at)}). המערכת מנסה שוב כל 5 דקות.<br><small>${esc(f.error)}</small></span></div>`;
    if (O.waiting.length) h += '<div class="pz-alert"><span>חישוב מחדש ממתין להשלמה. הטבלאות יתעדכנו תוך כמה דקות.</span></div>';
    return h;
  }
  // §932 (רמי): מי שבא לראות תוצאות תמיד מקבל את המחזור הבא. המשחק והחידון נפתחים לבד רק אם הוכנו - לכן מתריעים מראש
  function nextAlert(Y) {
    const t = now(), n = O.matches.filter((m) => m.status === 'draft' && Date.parse(m.lockAt || m.kickoff) > t).sort((x, y) => Date.parse(x.kickoff) - Date.parse(y.kickoff))[0];
    const op = O.matches.find((m) => m.status === 'open' && Date.parse(m.lockAt) > t), oq = op && Y && !Y.quizOff ? Y.quizzes[op.id]?.status : 'x';
    const now2 = !oq || oq === 'draft' ? `<div class="pz-alert"><span><b>החידון לא פתוח:</b> ${esc(vs(op))}. נשאר ${oq ? 'לאשר את החידון' : 'להכין חידון'}.</span><button data-a="match" data-id="${esc(op.id)}">למשחק</button></div>` : '';
    const fx = FX.diff?.().missing[0];
    if (!n) return now2 + `<div class="pz-alert"><span><b>המחזור הבא לא מוכן:</b> ${fx ? `${esc(vs(fx))}, ${fmt(fx.kickoff)}, עוד לא במערכת.` : 'אין משחק הבא במערכת. אחרי התוצאות לא יהיה לאוהדים מה למלא.'}</span><button data-a="${fx ? 'fxAdd' : 'new'}" ${fx ? `data-id="${fx.gid}"` : ''}>להוסיף</button></div>`;
    const q = Y && !Y.quizOff ? Y.quizzes[n.id]?.status : 'x', miss = [n.ready === false && 'לסמן במשחק "לפתוח לבד"', !q && 'להכין חידון', q === 'draft' && 'לאשר את החידון'].filter(Boolean);
    return now2 + (miss.length ? `<div class="pz-alert"><span><b>המחזור הבא לא מוכן:</b> ${esc(vs(n))}. נשאר ${miss.join(' ו')}${quizDue(n)}.</span><button data-a="match" data-id="${esc(n.id)}">למשחק</button></div>` : '');
  }
  // עד מתי צריך לאשר את החידון, כל עוד אפשר
  const quizDue = (m) => { const at = approveBy(quizLockAt(m.kickoff)); return at > now() && ['draft', undefined].includes(D?.quizzes?.[m.id]?.status) ? `. החידון צריך אישור עד ${fmt(at)}` : ''; };
  // §943 לוח המשחקים מ-365Scores: נטען לבד בכניסה ל"משחקים", פעם ב-10 דקות. לא יוצר ולא מזיז כלום בלי לחיצה
  const FX = { list: null, at: 0, err: null, all: false, diff: null };
  async function loadFx(force) {
    if (!quizApi || FX.busy || !force && FX.at && Date.now() - FX.at < 10 * 6e4) return;
    FX.busy = true; FX.err = null;
    try {
      FX.list = await loadFixtures(now()); FX.at = Date.now(); FX.diff = () => compare(FX.list, O.matches);
      // אותו לוח גם ל"אילו משחקים נכללים?" אצל האוהדים. רחוק מ-17 ימים = המועד עוד עשוי לזוז
      if (FX.list.length) quizApi({ action: 'fixtures', list: FX.list.map((f) => ({ date: toLocal(f.kickoff).slice(0, 10), opponent: f.opponent, comp: f.competition, ...(Date.parse(f.kickoff) - now() > 17 * 24 * H ? { soft: true } : {}) })) }).catch((e) => console.warn('fixtures sync', e.message));
    } catch (e) { FX.err = e.message; }
    FX.busy = false; if (view === 'matches' && D && !sheet) draw(); if (view === 'home' && O && !sheet && !root.contains(document.activeElement?.closest?.('input,select') || null)) draw(); // §1085 הלוח נכנס לרשימות בלי להפריע להקלדה
  }
  function vFixtures() {
    if (!quizApi) return '';
    const head = '<div class="pz-l" style="margin:16px 2px 8px">המשחקים הבאים, מ-365Scores</div>';
    if (FX.err) return `${head}<div class="pz-card"><div class="pz-note">${esc(FX.err)}</div>${btn('fxLoad', 'לנסות שוב')}</div>`;
    if (!FX.diff) return `${head}<div class="pz-card pz-note">טוען את לוח המשחקים…</div>`;
    const { missing } = FX.diff(), l = FX.all ? missing : missing.slice(0, 4);
    if (!missing.length) return `${head}<div class="pz-card pz-note">${FX.list.length ? 'כל המשחקים שפורסמו כבר במערכת.' : 'עוד לא פורסמו משחקים נוספים.'}</div>`;
    return `${head}<div class="pz-card">${l.map((f, i) => `<div class="pz-r" ${i ? '' : 'style="border:0"'}><span><b>${esc(vs(f))}</b><br><span class="pz-note">${esc(f.competition)} · ${fmt(f.kickoff)}</span></span><button class="pz-chip" data-a="fxAdd" data-id="${f.gid}" aria-label="להוסיף את ${esc(vs(f))}">להוסיף</button></div>`).join('')}${missing.length > 4 ? btn('fxAll', FX.all ? 'להציג פחות' : `עוד ${missing.length - 4} משחקים`) : ''}</div>`;
  }
  const vMoved = () => (FX.diff ? FX.diff().moved : []).map((f) => `<div class="pz-alert"><span><b>המועד של ${esc(vs(f))} השתנה:</b> ב-365Scores ${fmt(f.kickoff)}, אצלנו ${fmt(f.was)}.</span><button data-a="fxMove" data-id="${f.gid}">לעדכן</button></div>`).join('');
  const fxOf = (d) => FX.list.find((f) => String(f.gid) === d.id);
  function fxAdd(f) {
    const id = `m${toLocal(f.kickoff).slice(0, 10).replace(/-/g, '')}_${Math.random().toString(36).slice(2, 6)}`;
    return run(async () => api({ action: 'create', match: { id, opponent: f.opponent, competition: f.competition, kickoff: f.kickoff, home: f.home, stadium: f.home ? '' : await stadiumOf(f), bonusQ: null, squad: O.squad.map((x) => x.name), ready: true } }), 'המשחק נוסף. עכשיו אפשר להכין את החידון', () => go('match', id));
  }
  const meta = (m) => `${esc(m.competition)} · ${esc(m.home ? HOME_STADIUM : m.stadium)} · ${fmt(m.kickoff)}`;
  // §1048 (רמי): קודם הליגה - כמה שיחקו וכמה סיימו לשחק. הניחוש והחידון - פילוח מתחת
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const flat = (id, Y) => { const x = Y?.league?.[id]; return x && { ...x, guessFull: Y.pred?.[id]?.full || 0, quizDone: Y.quizzes?.[id]?.done || 0 }; };
  const lgLine = (x) => (x ? `<span style="display:block;margin-top:5px;font-size:14.5px"><span style="display:block"><b style="display:inline;font-size:17px">${x.played}</b> שיחקו <span class="pz-note">(${pct(x.played, x.elig)}% מ-${x.elig} רשומים)</span></span><span style="display:block"><b style="display:inline;font-size:17px">${x.done}</b> ${doneLabel(x)}</span><span class="pz-note" style="display:block">${splitLine(x)}</span></span>` : '');
  const qzLine = (x) => (!x ? 'אין חידון' : `${QZ[x.status]?.[0] || esc(x.status)}`);
  function twoGames(m) {
    const Y = D && !D.failed && D.quizzes ? D : null;
    return `${lgLine(flat(m.id, Y))}${m.status === 'draft' ? '<span class="pz-note" style="display:block;margin-top:3px">הניחוש הצהוב: עוד לא נפתח</span>' : ''}<span class="pz-note" style="display:block">חידון המכביסטים: ${Y ? (Y.quizOff ? 'לא הוקם' : qzLine(Y.quizzes[m.id])) : '…'}</span>`;
  }
  function vMatches() {
    const live = O.matches.filter((m) => ['draft', 'open', 'locked', 'pending'].includes(m.status) && !toApprove(O).includes(m)).reverse(), past = O.matches.filter((m) => !live.includes(m) && !toApprove(O).includes(m));
    const row = (m) => `<div class="pz-card"><button class="pz-m" data-a="match" data-id="${esc(m.id)}"><span><b>${esc(vs(m))}</b><span class="pz-note">${meta(m)}</span>${twoGames(m)}</span>${pill(m)}</button></div>`;
    const Y = D && !D.failed ? D : null;
    return alerts() + vApprove() + vMoved() + nextAlert(Y) + `<div class="pz-k" style="grid-template-columns:repeat(2,1fr)">${(() => { const m = O.matches.find((x) => x.status === 'open') || O.matches.find((x) => ['locked', 'pending', 'published'].includes(x.status)), x = m && Y?.league?.[m.id], w = m ? esc(gameOf(m.opponent)) : ''; return `<div><b>${Y ? Y.joined.league : O.players}</b><span>נרשמו לליגה</span></div><div><b>${x ? x.played : '-'}</b><span>שיחקו${w ? `: ${w}` : ''}</span></div><div><b>${x ? x.done : '-'}</b><span>${x ? doneLabel(x) : 'סיימו לשחק'}${w ? `: ${w}` : ''}</span></div>`; })()}<div><b>${O.leagues}</b><span>ליגות חברים</span></div></div>`
      + (Y && !Y.quizOff && !Y.quizEnabled ? '<div class="pz-alert"><span>חידון המכביסטים כבוי.</span></div>' : Y?.quizTestersOnly ? '<div class="pz-alert"><span>חידון המכביסטים פתוח רק לבודקים.</span></div>' : '')
            + (live.length ? live.map(row).join('') : '<div class="pz-card pz-note">אין משחקים פעילים.</div>')
      + vFixtures() + btn('new', 'הוספת משחק ידנית')
      + (past.length ? `<div class="pz-l" style="margin:16px 2px 8px">משחקים קודמים</div>${past.map(row).join('')}` : '');
  }

  /* ── משחק אחד ── */
  const bar = (t, p) => `<div style="padding:5px 0;font-size:14px"><div style="display:flex;justify-content:space-between"><span>${t}</span><b>${p}%</b></div><div class="pz-bar"><i style="width:${p}%"></i></div></div>`;
  function crowdCard() {
    const c = D.crowd; if (!c?.dir) return '';
    return `<div class="pz-card"><div class="pz-h">מה הצהובים ניחשו <small>${c.count} ניחושים</small></div>${bar('ניצחון', c.dir.W)}${bar('תיקו', c.dir.D)}${bar('הפסד', c.dir.L)}<div class="pz-note" style="margin-top:6px">תוצאות מובילות: ${c.exact.map((e) => `<bdi>${e.v}</bdi> (${e.pct}%)`).join(' · ') || 'אין'}. המספר הראשון הוא מכבי.</div></div>`;
  }
  function summary(r) {
    return !r ? '' : `<div style="font-size:14.5px;line-height:1.7">סיום: מכבי <b>${r.m}</b>, ${esc(D.match.opponent)} <b>${r.o}</b> · מחצית ${r.ht.m} ו-${r.ht.o}<br>כובשים: ${r.scorers.map((x) => esc(pname(x))).join(', ') || 'אין'}${D.match.cards ? '' : `<br>מבשלים: ${r.assists.map(esc).join(', ') || 'אף אחד'}`}<br>ראשון מהספסל: ${r.firstSubs.map(esc).join(', ') || 'לא היו חילופים'}${typeof r.subScored === 'boolean' ? ` · מחליף כבש: ${r.subScored ? 'כן' : 'לא'}` : ''}${r.yc ? `<br>צהובים: מכבי ${r.yc.m}, היריבה ${r.yc.o}${r.booked?.length ? ` (${r.booked.map(esc).join(', ')})` : ''}` : ''}${r.bonusQ ? '<br>בונוס: ' + esc(bonusTxt(D.match, r.bonusQ)) : ''}</div>`;
  }
  // §949 כפתור 365: לחיץ רק אחרי שריקת הסיום. עד אז אפור עם השעה, והמסך מתרענן לבד ברגע הזה
  let fillTimer = null;
  const fillBtn = (m, extra = '') => {
    const end = Date.parse(m.kickoff) + 105 * 6e4, wait = end - now();
    if (wait > 0 && wait < 12 * H && !fillTimer) fillTimer = setTimeout(() => { fillTimer = null; draw(); }, wait + 1000);
    return btn('apFill', 'למלא תוצאה מ-365Scores', 'main', `${extra}${wait > 0 ? ' disabled aria-disabled="true"' : ''}`) + (wait > 0 ? `<div class="pz-note" style="text-align:center;margin-top:-4px">יהיה לחיץ אחרי שריקת הסיום, בסביבות ${hhmm(end)}</div>` : '');
  };
  function vApprove() {
    return toApprove(O).map((m) => `<div class="pz-card need"><div class="pz-h"><span>${esc(vs(m))}</span>${pill(m)}</div><div class="pz-note">${meta(m)}</div>${status(m) === 'pending'
      ? `<div class="pz-note" style="margin-top:10px">${Date.parse(m.publishAt) > now() ? `התוצאה נשמרה ותפורסם בסביבות ${hhmm(m.publishAt)}.` : 'התוצאה נשמרה ומתפרסמת בדקות הקרובות.'}</div>${btn('match', 'לבדיקה ולפרסום', 'main', `data-id="${esc(m.id)}"`)}`
      : `<div class="pz-note" style="margin-top:10px">${now() < Date.parse(m.kickoff) + 105 * 6e4 ? 'המשחק עוד לא הסתיים. ממלאים אחרי שריקת הסיום.' : 'המשחק הסתיים ועוד אין תוצאה.'}</div>${fillBtn(m, `data-id="${esc(m.id)}"`)}${btn('match', 'למשחק', '', `data-id="${esc(m.id)}"`)}`}</div>`).join('');
  }
  // §991 צפיות: נטען אחרי המסך, כדי לא לעכב את מילוי התוצאה
  const LV = {}, LV_N = { card: 'כרטיס בדף הבית', hub: 'מסך הליגה', predict: 'מילוי ניחוש', quiz: 'חידון', table: 'טבלאות', results: 'סיכום ותוצאות', friends: 'ליגות חברים', join: 'הצטרפות' };
  async function loadViews(id) {
    try { LV[id] = await api({ action: 'views', matchId: id }); } catch (e) { LV[id] = { err: e.message }; }
    const el = root.querySelector('[data-lv]'); if (el?.dataset.lv === id) el.innerHTML = vViews(id);
  }
  function vViews(id) {
    const v = LV[id], hd = (s) => `<div class="pz-h">מי ראה את הליגה <small>${s}</small></div>`;
    if (!v) return hd('') + '<div class="pz-note">טוען…</div>';
    if (v.err) return hd('') + `<div class="pz-note">${esc(v.err)}</div>${btn('lvLoad', 'לנסות שוב')}`;
    if (!v.fans) return hd('') + '<div class="pz-note">אין נתוני צפייה למשחק הזה. נמדדים רק מחזורים שהתחילו אחרי שהמדידה עלתה.</div>';
    const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0), rows = Object.entries(LV_N).filter(([k]) => v.screens[k]?.fans);
    return hd('בלי מנהלים') + `<div class="pz-k"><div><b>${v.fans}</b><span>אוהדים ראו</span></div><div><b>${v.inside}</b><span>נכנסו לליגה (${pc(v.inside, v.fans)}%)</span></div><div><b>${v.seenPlayed}</b><span>ראו ושיחקו (${pc(v.seenPlayed, v.fans)}%)</span></div></div>`
      + rows.map(([k, n]) => `<div class="pz-r"><span>${n}<br><span class="pz-note">${v.screens[k].views === 1 ? 'צפייה אחת' : `${v.screens[k].views} צפיות`}, ${(v.screens[k].views / v.screens[k].fans).toFixed(1)} לאוהד</span></span><b>${v.screens[k].fans === 1 ? 'אוהד אחד' : `${v.screens[k].fans} אוהדים`}</b></div>`).join('')
      + (v.clicks?.any ? `<div class="pz-l" style="margin-top:14px">לחיצות מהכרטיס בדף הבית</div>${[['hub', 'כניסה לליגה'], ['guess', 'כניסה לניחוש'], ['quiz', 'כניסה לחידון'], ...(v.clicks.join?.fans ? [['join', 'להצטרף (מי שלא רשום)']] : [])].map(([k, n]) => `<div class="pz-r"><span>${n}<br><span class="pz-note">${pc(v.clicks[k].fans, v.clicks.seen)}% ממי שראו את הכרטיס</span></span><b>${v.clicks[k].fans === 1 ? 'אוהד אחד' : `${v.clicks[k].fans} אוהדים`}</b></div>`).join('')}<div class="pz-note" style="margin-top:8px">${v.clicks.any} מתוך ${v.clicks.seen} שראו את הכרטיס לחצו עליו. אוהד שנכנס גם לניחוש וגם לחידון נספר בשניהם.</div>` : '')
      + `<div class="pz-note" style="margin-top:8px">סך הכול ${v.views} צפיות. צפייה נספרת אחרי שנייה על המסך, פעם אחת למסך ביום בכל ביקור. אוהד שראה כמה מסכים נספר פעם אחת ב"אוהדים ראו".${v.played > v.seenPlayed ? ` ${v.played - v.seenPlayed} שיחקו בלי שנרשמה צפייה (למשל לפני שהמדידה עלתה, או באפליקציה שלא התרעננה).` : ''}</div>`;
  }
  // §1048 הליגה במשחק הזה, לפני כל אתגר בנפרד
  function leagueCard() {
    const id = D.match.id, x = flat(id, D.yl), p = D.yl?.pred?.[id], q = D.yl?.quizzes?.[id]; if (!x) return '';
    return `<div class="pz-card"><div class="pz-h">כמה שיחקו <small>בלי מנהלים</small></div><div class="pz-k" style="grid-template-columns:repeat(2,1fr)"><div><b>${x.played}</b><span>שיחקו (${pct(x.played, x.elig)}% מ-${x.elig} רשומים)</span></div><div><b>${x.done}</b><span>${doneLabel(x)} (${pct(x.done, x.played)}% ממי ששיחק)</span></div></div>
      ${splitRows(x)}<div class="pz-l" style="margin-top:14px">כל אתגר בנפרד${x.hasQ ? `. <span class="pz-note">${BOTH_NOTE}</span>` : ''}</div>
      <div class="pz-r"><span>הניחוש הצהוב</span><span><b>${p.n}</b> התחילו, <b>${p.full}</b> השלימו</span></div>${x.hasQ ? `<div class="pz-r"><span>חידון המכביסטים</span><span><b>${q.started}</b> התחילו, <b>${q.done}</b> סיימו</span></div>` : '<div class="pz-note">אין חידון במחזור הזה.</div>'}</div>`;
  }
  const textsCard = (m) => (saveTexts ? `<div class="pz-card"><div class="pz-h">מה כתוב בכרטיס של דף הבית</div><div class="pz-note">הטקסטים של המשחק הזה, לכל מצב של האוהד.</div>${btn('homeTx', 'לטקסטים', 'navy', `data-id="${esc(m.id)}"`)}</div>` : ''); // §1082 במקום המסר של §1062
  function vMatch() {
    const m = D.match, st = status(m);
    let h = top(esc(vs(m))) + `<div class="pz-card"><div class="pz-h"><span>${esc(m.competition)}</span>${pill(m)}</div><div class="pz-note">${Date.parse(m.lockAt || m.kickoff) === Date.parse(m.kickoff) ? `שריקה ונעילה: <b>${fmt(m.kickoff)}</b>` : `שריקה: <b>${fmt(m.kickoff)}</b><br>נעילת הניחושים: <b>${fmt(m.lockAt)}</b>`}<br>${m.home ? 'בית, ' + HOME_STADIUM : 'חוץ, ' + esc(m.stadium)} · ${m.squad.length} שחקנים לבחירה${m.bonusQ ? `<br>שאלת בונוס: ${esc(m.bonusQ.text)} (${isMin(m) ? 'כותבים דקה' : isAdd(m) ? 'בוחרים מספר, 1 עד 30' : m.bonusQ.options.map(esc).join(' / ')})` : ''}${m.voided?.length ? '<br>שאלות שבוטלו: ' + m.voided.map((q) => Q[q]).join(', ') : ''}${D.reminder ? `<br>תזכורת בפוש: נשלחה ל-${D.reminder.push || 0}` : ''}</div></div>`;
    h += leagueCard();
    if (st === 'draft') h += `<div class="pz-card"><div class="pz-r" style="border:0;padding-top:0"><span><b>לפתוח לבד</b><br><span class="pz-note">נפתח לאוהדים כשעה אחרי שהמשחק הקודם נגמר, יחד עם החידון</span></span>${sw('ready', m.ready === true, 'לפתוח לבד')}</div>${btn('act', 'פתיחת המחזור עכשיו', 'main', 'data-to="open"')}<div class="pz-two">${btn('edit', 'עריכה')}${btn('ask', 'ביטול משחק', '', 'data-to="cancel"')}</div></div>`;
    if (st === 'open') h += `<div class="pz-card"><div class="pz-h">פתוח לשחק</div><div class="pz-note">הניחוש ננעל לבד: ${fmt(m.lockAt)}. אחרי הסיום ממלאים מכאן את התוצאה:</div>${fillBtn(m)}${m.bonusQ ? '' : btn('addQ', 'הוספת שאלת בונוס')}<div class="pz-two">${btn('ask', 'שינוי מועד', '', 'data-to="reschedule"')}${btn('ask', 'ביטול משחק', '', 'data-to="cancel"')}</div></div>`;
    if (['draft', 'open', 'locked'].includes(st)) h += textsCard(m);
    if (st === 'locked') h += `<div class="pz-card">${fillBtn(m)}${btn('result', 'למלא ידנית')}<div class="pz-two">${btn('ask', 'נדחה - לפתוח מחדש', '', 'data-to="reopen"')}${btn('ask', 'לא נספר', '', 'data-to="void"')}</div></div>` + crowdCard();
    if (st === 'pending') h += `<div class="pz-card"><div class="pz-h">ממתין לפרסום <small>${Date.parse(m.publishAt) > now() ? 'יפורסם בסביבות ' + hhmm(m.publishAt) : 'מתפרסם בדקות הקרובות'}</small></div>${summary(D.result)}<div class="pz-note" style="margin-top:8px">עד הפרסום אפשר לתקן בשקט. אחר כך זה כבר תיקון רשמי.${mode() === 'off' ? ' <b>הניחוש הצהוב כבוי, ולכן הפרסום לא יקרה לבד.</b>' : ''}</div><div class="pz-two">${btn('result', 'תיקון התוצאה')}${btn('publish', 'פרסום עכשיו', 'navy')}</div>${btn('ask', 'לא נספר', '', 'data-to="void"')}</div>` + crowdCard();
    if (st === 'published') {
      const s = D.stats;
      h += `<div class="pz-card"><div class="pz-h"><span>תוצאות הניחוש הצהוב</span>${m.scoringRun > 1 ? '<span class="pz-pill t">עודכן</span>' : ''}</div><div class="pz-k"><div><b>${s.players}</b><span>קיבלו ניקוד</span></div><div><b>${P(s.avg)}</b><span>ממוצע נקודות</span></div><div><b>${P(s.max)}</b><span>הכי גבוה</span></div></div>${summary(D.result)}</div>`;
      if (D.changed?.count) h += `<div class="pz-card"><div class="pz-h">העדכון שינה ניקוד ל-${D.changed.count} <small>בלי פוש</small></div>${D.changed.rows.slice(0, 8).map((r) => `<div class="pz-r"><span>${esc(r.name)}</span><span>היה ${r.from}, עכשיו <b>${r.to}</b></span></div>`).join('')}</div>`;
      h += `<div class="pz-card"><div class="pz-h">המובילים בניחוש הצהוב</div>${D.top.slice(0, 5).map((r) => `<div class="pz-r"><span>${r.pos}. ${esc(r.nickname)}</span><b>${P(r.total)}</b></div>`).join('') || '<div class="pz-note">אף אחד לא ניחש את המשחק הזה.</div>'}</div>`;
      const c = Object.entries(D.crowd?.correctPct || {});
      if (c.length) h += `<div class="pz-card"><div class="pz-h">כמה צדקו בכל שאלה <small>הניחוש הצהוב</small></div>${c.map(([q, p]) => bar(Q[q] || esc(q), p)).join('')}</div>`;
      h += `<div class="pz-card"><div class="pz-h">שינוי אחרי הפרסום</div>${btn('result', 'תיקון רשמי של התוצאה')}<div class="pz-two">${btn('askQ', 'ביטול שאלה')}${btn('ask', 'לא נספר', '', 'data-to="void"')}</div></div>`;
    }
    if (st !== 'draft') h += `<div class="pz-card" data-lv="${esc(m.id)}">${vViews(m.id)}</div>`;
    h += predQs() + quizCard();
    if (st === 'void') h += '<div class="pz-card pz-note">המשחק לא נספר: הניקוד שלו לא נכנס לעונה.</div>';
    if (st === 'cancelled') h += '<div class="pz-card pz-note">המשחק בוטל.</div>';
    return h;
  }
  // §945 (רמי: "כל השאלות של החידון והניחוש במשחק"): השאלות, הסוג והנקודות של כל אחת, ומה אפשר לשנות עכשיו
  const XP = { on: false, raw: '', err: null }; // §948 תיבת ההדבקה של השאלות הנוספות
  function predQs() {
    const m = D.match, st = status(m), pts = pointsOf({ cards: m.cards || st === 'draft' }, { ...DEFAULT_CONFIG.points, ...(O.settings?.scoring?.points || {}) }), W = m.cards || st === 'draft' ? ['2 נקודות', 'נקודה'] : ['נקודה', 'חצי'], vo = m.voided || [], P1 = (n) => `${n / 10} נק'`;
    const row = (n, k, more = '') => `<div class="pz-r"><span><b>${n}. ${Q[k]}</b><br><span class="pz-note">${HOW[k]}${more}</span></span><span>${vo.includes(k) ? 'בוטלה' : P1(pts[k])}</span></div>`;
    const b = m.bonusQ, zero = m.cards || st === 'draft', fixed = fixedQs(zero);
    const bType = b ? (isAdd(m) ? `בוחרים בלוח, 1 עד 30 דקות. בול = ${W[0]}, עד 2 דקות = ${W[1]}` : isMin(m) ? `כותבים דקה, 1 עד 90. בול = ${W[0]}, עד 5 דקות = ${W[1]}` : `בוחרים: ${b.options.map(esc).join(' / ')}`) : '';
    const bEdit = st === 'draft' ? btn('editQ', b ? 'עריכת שאלת הבונוס' : 'הוספת שאלת בונוס') : st === 'open' && !b ? btn('addQ', 'הוספת שאלת בונוס') : '';
    const bNote = b && st === 'open' ? '<div class="pz-note">אוהדים כבר רואים את שאלת הבונוס, ולכן היא לא משתנה. אחרי המשחק אפשר לבטל אותה.</div>' : '';
    let n = 0; const sub = (t2, s2) => `<div class="pz-h" style="margin-top:16px"><span>${t2}</span><small>${s2}</small></div>`;
    const pred = fixed.map((k) => row(++n, k)).join('')
      + (zero ? `<div class="pz-note" style="margin:8px 0 2px">מי שמנחש שמכבי לא תכבוש מקבל את זו במקום שאלה 3:</div>${row(3, 'ycp')}` : '<div class="pz-note" style="margin-top:8px">מהמשחק הבא שנפתח יש 5 שאלות.</div>')
      + (b ? `<div class="pz-r"><span><b>${++n}. שאלת בונוס: ${esc(b.text)}</b><br><span class="pz-note">${bType}</span></span><span>${vo.includes('bonusQ') ? 'בוטלה' : P1(pts.bonusQ) + ' מעל ה-10'}</span></div>` : '<div class="pz-note" style="margin-top:8px">אין שאלת בונוס.</div>') + bNote + bEdit + (st === 'published' ? btn('askQ', 'ביטול שאלה') : '');
    const l = D.qz?.questions, x = D.yl?.quizzes?.[m.id], ans = (q) => (q.options ? q.options[q.answer] : q.type === 'score' ? `מכבי ${q.answer[0]}, היריבה ${q.answer[1]}` : q.type === 'year' ? q.answer : q.items ? q.items.map((y) => y.t).join(' ← ') : q.accept?.[0]) || '';
    const quiz = l?.length ? l.map((q, i) => `<div class="pz-r"><span><b>${i + 1}. ${esc(q.text)}</b><br><span class="pz-note">${LV[i]?.[0] || ''} · ${KIND[q.type] || q.type}${q.clues ? ` · ${q.clues.length} רמזים` : ''} · תשובה: ${esc(ans(q))}</span></span></div>`).join('') : '<div class="pz-note">עוד אין שאלות לחידון.</div>';
    const qEdit = !quizApi || x?.status === 'cancelled' ? '' : btn('quizOpen', !x ? 'הכנת החידון' : ['draft', 'approved'].includes(x.status) ? 'עריכת שאלות החידון' : 'לשאלות החידון');
    // §948 שאלות נוספות: לא בחידון ולא אצל האוהדים. אפשר להחליף אחת מהן עם שאלה בחידון כל עוד הוא טיוטה או מאושר
    const ex = D.qz?.extras || [], can = !!l?.length && ['draft', 'approved'].includes(x?.status);
    const exRows = ex.map((q, j) => `<div class="pz-r" style="display:block"><b>${esc(q.text)}</b><div class="pz-note">${KIND[q.type] || q.type}${q.clues ? ` · ${q.clues.length} רמזים` : ''} · תשובה: ${esc(ans(q))}</div><div class="pz-chips" style="margin-top:6px">${can ? l.map((_, i) => `<button class="pz-chip" data-a="exSwap" data-i="${i}" data-j="${j}">במקום ${i + 1}</button>`).join('') : ''}<button class="pz-chip alt" data-a="exDel" data-j="${j}">להסיר</button></div></div>`).join('');
    const exAdd = !l?.length ? '<div class="pz-note">אחרי שמכינים את החידון אפשר להוסיף כאן שאלות לבחירה.</div>' : XP.on ? `<div class="pz-f" style="margin-top:10px"><label for="exRaw">מדביקים שאלות באותו פורמט של החידון</label><textarea id="exRaw" class="pzq-paste">${esc(XP.raw)}</textarea></div>${XP.err ? `<div class="pz-iss" role="alert">${esc(XP.err)}</div>` : ''}<div class="pz-two">${btn('exAdd', 'הוספה', 'main')}${btn('exOn', 'ביטול')}</div>` : ex.length < 12 ? btn('exOn', 'הוספת שאלות נוספות') : '';
    const extra = !quizApi || !x || x.status === 'cancelled' ? '' : `${sub('שאלות נוספות לבחירה', ex.length ? `${ex.length} · לא נכנסות לחידון` : 'לא נכנסות לחידון')}<div class="pz-note">רק 5 השאלות למעלה נכנסות לחידון. "במקום" מחליף, והשאלה שיצאה עוברת לכאן.${x.status === 'approved' ? ' אחרי החלפה החידון חוזר לטיוטה, וצריך לאשר שוב.' : ''}</div>${exRows}${exAdd}`;
    return `<div class="pz-card" data-sec="predQs"><div class="pz-h"><span>כל השאלות של המשחק</span><small>ניחוש ${n} · חידון ${l?.length || 0}</small></div>
      ${sub('הניחוש הצהוב', `${fixed.length} קבועות${zero ? ', אחת מתחלפת' : ''}${b ? ', בונוס' : ''}`)}${pred}
      ${sub('חידון המכביסטים', x ? QZ[x.status]?.[0] || esc(x.status) : 'אין עדיין')}${quiz}${qEdit}${extra}
      ${sub('להתייעץ עם חברים', 'הכול בטקסט אחד')}<div class="pz-note">מעתיק את כל שאלות הניחוש והחידון, עם הסוג של כל שאלה. מי שמשחק בליגה עדיף שלא יקבל את התשובות.</div><div class="pz-two">${btn('consult', 'בלי תשובות')}${btn('consult', 'עם תשובות', '', 'data-ans="1"')}</div></div>`;
  }
  // §945 להתייעצות: הניחוש והחידון בטקסט אחד
  const consult = () => `<div class="pz-card"><div class="pz-h">להתייעץ עם חברים</div><div class="pz-note">מעתיק את שאלות הניחוש והחידון כטקסט, עם הסוג של כל שאלה. מי שמשחק בליגה עדיף שלא יקבל את התשובות.</div><div class="pz-two">${btn('consult', 'בלי תשובות')}${btn('consult', 'עם תשובות', '', 'data-ans="1"')}</div></div>`;
  const consultText = (ans) => { const l = D.qz?.questions; let q = ''; try { q = l?.length ? '\n\n' + shareText(l.map(fromEngine), D.match, { ans }) : '\n\n*חידון המכביסטים*\nעוד אין שאלות'; } catch { q = ''; } return predText(D.match) + q; };

  // §901 חידון המכביסטים של אותו משחק - קריאה בלבד; העריכה עצמה במסך החידונים
  function quizCard() {
    const y = D.yl; if (!y) return '';
    const x = y.quizzes?.[D.match.id];
    const head = `<div class="pz-h"><span>חידון המכביסטים</span>${x ? `<span class="pz-pill ${QZ[x.status]?.[1] || ''}">${QZ[x.status]?.[0] || esc(x.status)}</span>` : ''}</div>`;
    if (y.quizOff) return `<div class="pz-card">${head}<div class="pz-note">חידון המכביסטים עוד לא הוקם.</div></div>`;
    const go2 = (t, c) => (quizApi ? btn('quizOpen', t, c) : '');
    if (!x) {
      const at = approveBy(quizLockAt(D.match.kickoff)), soon = ['draft', 'open'].includes(status(D.match)) && now() < Date.parse(D.match.kickoff) - 24 * H;
      return `<div class="pz-card">${head}<div class="pz-note">אין חידון למשחק הזה.${soon ? at > now() ? ` צריך להכין ולאשר עד <b>${fmt(at)}</b>.` : ' כדי להספיק, קובעים לו סגירה מאוחרת יותר ביום המשחק.' : ''}</div></div>`;
    }
    return `<div class="pz-card">${head}<div class="pz-note">${x.lockAt ? `נעילה: ${fmt(x.lockAt)}` : ''}${x.status === 'approved' && x.opensAt ? ` · נפתח: ${fmt(x.opensAt)}` : ''}</div>${x.status === 'draft' ? go2('לעבור על השאלות ולאשר', 'main') : ''}${quizApi && x.status === 'open' && Date.parse(x.lockAt) > now() ? btn('quizLock', 'שינוי שעת הסגירה') : ''}</div>`;
  }
  const sw = (k, on, label) => `<button class="pz-sw" role="switch" aria-checked="${on}" aria-label="${label}" data-a="sw" data-k="${k}"></button>`;

  /* ── חלון אישור ── */
  const ASK = { reschedule: ['שינוי מועד', 'הנעילה זזה יחד עם המועד.'], reopen: ['המשחק נדחה', 'הניחושים נשמרים ונפתחים לעריכה עד המועד החדש. מה שכבר נחשף לחברים בליגות יורד.'], cancel: ['ביטול משחק', 'המשחק ייסגר לניחושים ולא ייספר. אי אפשר להחזיר אותו.'], void: ['לא נספר', 'הניקוד של המשחק יוצא מהעונה והטבלאות מחושבות מחדש. אי אפשר להחזיר.'] };
  function drawSheet() {
    const el = $('[data-sheet]'); if (!sheet) { el.innerHTML = ''; return; }
    const s = sheet, keep = !!el.firstChild;
    el.innerHTML = `<div class="pz-bg" data-a="bg"><div class="pz-sh" role="dialog" aria-modal="true" aria-label="${esc(s.title)}"><h3>${s.title}</h3><div class="pz-note" style="margin-bottom:12px">${s.text}</div>
      ${s.date ? `<div class="pz-f"><label for="pzDate">מועד חדש, שעון ישראל</label><input id="pzDate" type="datetime-local" data-s="date" value="${s.date}"></div>` : ''}
      ${s.opts ? `<div class="pz-f"><label for="pzOpt">איזו שאלה</label><select id="pzOpt" data-s="opt"><option value="" disabled ${s.opt ? '' : 'selected'}>בחירה</option>${s.opts.map(([v, t]) => `<option value="${v}" ${v === s.opt ? 'selected' : ''}>${t}</option>`).join('')}</select></div>` : ''}
      ${s.reason != null ? `<div class="pz-f"><label for="pzReason">סיבה (חובה, נשמרת ביומן)</label><textarea id="pzReason" data-s="reason">${esc(s.reason)}</textarea></div>` : ''}
      ${s.err ? `<div class="pz-iss" role="alert">${esc(s.err)}</div>` : ''}${btn('sheetOk', s.ok, 'main')}${btn('close', 'חזרה')}</div></div>`;
    if (!keep) el.querySelector('input,textarea,select,.pz-btn')?.focus();
  }
  const openSheet = (s) => { sheet = s; drawSheet(); };
  const needReason = () => { if (sheet.opts && !sheet.opt) { sheet.err = 'צריך לבחור שאלה'; drawSheet(); return false; } if (sheet.reason != null && !sheet.reason.trim()) { sheet.err = 'חסרה סיבה'; drawSheet(); return false; } return true; };

  // §944 שיתוף טקסט: חלון השיתוף של הטלפון, ובמחשב העתקה
  async function share(text) {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('הועתק. אפשר להדביק בוואטסאפ'); } catch { toast('ההעתקה נחסמה בדפדפן'); }
  }
  const HOW = { dir: 'מכבי, תיקו או היריבה', exact: 'בוחרים תוצאה', scorers: 'שחקן לכל שער', ht: 'בוחרים תוצאה', cs: 'כן או לא', ast: 'בוחרים שחקן', sub1: 'בוחרים שחקן', subsc: 'כן או לא', yc: 'מכבי, אותו מספר או היריבה', ycp: 'שחקן של מכבי, או אף אחד' };
  // §954 5 שאלות בכל משחק מהדרבי והלאה
  const fixedQs = (cards) => (cards ? fiveOf() : ['dir', 'exact', 'scorers', 'ht', 'cs', 'ast', 'sub1', 'subsc']);
  const predText = (m) => { const b = m.bonusQ, cards = m.cards || status(m) === 'draft', l = fixedQs(cards), row = (q, i) => `${i + 1}. ${Q[q]} (${HOW[q]})`;
    return `*הניחוש הצהוב: ${vs(m)}*\n\n${l.map(row).join('\n')}${cards ? `\n\n*מי שמנחש שמכבי לא תכבוש* נשאל במקום שאלה 3:\n${row('ycp', 2)}` : ''}${b ? `\n\n*שאלת בונוס* (${l.length + 1})\n${b.text}\n(${isAdd(m) ? 'בוחרים מספר, 1 עד 30' : isMin(m) ? 'כותבים דקה, 1 עד 90' : b.options.join(' / ')})` : ''}`; };

  /* ── יצירה ועריכה ── */
  const isMin = (m) => m.bonusQ?.kind === 'minute', isAdd = (m) => m.bonusQ?.kind === 'added', isNum = (m) => isMin(m) || isAdd(m), bonusTxt = (m, v) => (v === 'ALL' ? (m.cards ? 'כולם מקבלים את 2 הנקודות' : 'כולם מקבלים את הנקודה') : !isNum(m) ? v : v === 'NONE' ? 'לא קרה' : isAdd(m) ? `${v} דקות` : `דקה ${v}`);
  function startEdit(m, only) {
    F = m ? { id: m.id, other: !TEAMS.some((t) => t.name === m.opponent), opponent: m.opponent, competition: m.competition, when: toLocal(m.kickoff), home: m.home, stadium: m.stadium || '', bq: !!m.bonusQ, text: m.bonusQ?.text || '', opts: (m.bonusQ?.options?.length ? m.bonusQ.options : ['כן', 'לא']).join(', '), ready: m.ready === true, kind: m.bonusQ?.kind || 'opts' }
      : { id: null, other: false, opponent: '', competition: COMPS[0], when: '', home: true, stadium: '', bq: false, text: '', opts: 'כן, לא', ready: true, kind: 'opts' };
    if (only) { F.only = true; F.bq = true; } // משחק פתוח: רק מוסיפים שאלת בונוס
    view = 'edit'; draw(); window.scrollTo(0, 0);
  }
  function vEdit() {
    const f = F, seg = (k, v, t, on) => `<button data-a="f" data-k="${k}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${!!on}">${t}</button>`;
    const ask = `<div class="pz-f" style="margin-top:12px"><label for="pzQ">השאלה</label><input id="pzQ" type="text" data-f="text" maxlength="80" placeholder="למשל: יהיה פנדל במשחק?" value="${esc(f.text)}"></div><div class="pz-f"><div class="pz-l">איך עונים</div><div class="pz-seg">${seg('kind', 'opts', 'בוחרים תשובה', f.kind === 'opts')}${seg('kind', 'minute', 'כותבים דקה', f.kind === 'minute')}${seg('kind', 'added', 'תוספת זמן, 1-30', f.kind === 'added')}</div></div>${f.kind === 'added' ? '<div class="pz-note">האוהד בוחר מספר דקות בין 1 ל-30. פגיעה בול: 2 נקודות. עד 2 דקות הפרש: נקודה אחת. נחשב המספר שהשופט מכריז.</div>' : f.kind === 'minute' ? '<div class="pz-note">דקה בין 1 ל-90. פגיעה בול: 2 נקודות. עד 5 דקות הפרש: נקודה אחת.</div>' : `<div class="pz-f"><label for="pzO">תשובות, מופרדות בפסיק</label><input id="pzO" type="text" data-f="opts" value="${esc(f.opts)}"></div>`}`, err = f.err ? `<div class="pz-iss" role="alert">${esc(f.err)}</div>` : '';
    if (f.only) return top('הוספת שאלת בונוס') + `<div class="pz-card"><div class="pz-h">שאלת בונוס <small>עוד 2 נקודות</small></div>${ask}</div><div class="pz-card pz-note">המשחק כבר פתוח. מי שניחש לא מאבד כלום, ויראה שנוספה לו שאלה. אחרי השמירה אי אפשר לשנות אותה.</div>${err}${btn('saveMatch', 'הוספת השאלה', 'main')}`;
    return top(f.id ? 'עריכת משחק' : 'משחק חדש') + `<div class="pz-card">
      <div class="pz-f"><label for="pzOpp">יריבה</label><select id="pzOpp" data-f="team"><option value="" ${!f.opponent && !f.other ? 'selected' : ''} disabled>בחירה</option>${TEAMS.map((t) => `<option value="${esc(t.name)}" ${!f.other && t.name === f.opponent ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}<option value="${OTHER}" ${f.other ? 'selected' : ''}>יריבה אחרת (גביע / אירופה)</option></select>
      ${f.other ? `<input type="text" data-f="opponent" aria-label="שם היריבה" placeholder="שם היריבה" maxlength="40" style="margin-top:8px" value="${esc(f.opponent)}">` : ''}</div>
      <div class="pz-f"><label for="pzComp">מסגרת</label><select id="pzComp" data-f="competition">${COMPS.map((c) => `<option ${c === f.competition ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div class="pz-f"><label for="pzWhen">שריקת הפתיחה, שעון ישראל. הניחושים ננעלים בדיוק בה</label><input id="pzWhen" type="datetime-local" data-f="when" value="${f.when}"></div>
      <div class="pz-f" style="margin:0"><div class="pz-l">איפה</div><div class="pz-seg">${seg('home', 1, 'בית', f.home)}${seg('home', '', 'חוץ', !f.home)}</div>
      ${f.home ? `<div class="pz-note" style="margin-top:6px">${HOME_STADIUM}</div>` : `<label class="pz-l" for="pzStad" style="margin-top:10px">איצטדיון</label><input id="pzStad" type="text" data-f="stadium" maxlength="40" value="${esc(f.stadium)}">`}</div></div>
      <div class="pz-card"><div class="pz-h">שאלת בונוס <small>עוד 2 נקודות</small></div><div class="pz-seg">${seg('bq', '', 'בלי', !f.bq)}${seg('bq', 1, 'עם שאלה', f.bq)}</div>
      ${f.bq ? ask + '<div class="pz-note" style="margin-top:8px">אחרי הפתיחה אי אפשר לשנות את השאלה.</div>' : ''}</div>
      <div class="pz-card pz-note">הסגל (${O.squad.length} שחקנים) נלקח מלשונית "סגל" ברגע השמירה. 8 השאלות הקבועות נוצרות לבד. מי שמנחש 0:0 נשאל על כרטיסים צהובים ואדומים.</div>
      ${err}${btn('saveMatch', f.id ? 'שמירה' : 'יצירת המשחק', 'main')}`;
  }
  function saveMatch() {
    const f = F, fail = (t) => { f.err = t; draw(); }, kickoff = fromLocal(f.when);
    if (!f.opponent.trim()) return fail('חסרה יריבה');
    if (!kickoff) return fail('חסר מועד (תאריך ושעה)');
    const min = f.kind !== 'opts', options = min ? [] : f.opts.split(',').map((s) => s.trim()).filter(Boolean);
    if (f.bq && !f.text.trim()) return fail('חסר נוסח לשאלת הבונוס');
    if (f.bq && !min && new Set(options).size < 2) return fail('שאלת בונוס צריכה לפחות 2 תשובות שונות');
    f.err = null;
    const bonusQ = f.bq ? { text: f.text.trim(), options, ...(min ? { kind: f.kind } : {}) } : null;
    if (f.only) return run({ action: 'update', matchId: f.id, patch: { bonusQ } }, 'השאלה נוספה', () => go('match', f.id));
    const p = { opponent: f.opponent.trim(), competition: f.competition, kickoff, home: f.home, stadium: f.home ? '' : f.stadium.trim(), bonusQ, squad: O.squad.map((x) => x.name), ready: f.ready };
    if (f.id) return run({ action: 'update', matchId: f.id, patch: p }, 'נשמר', () => go('match', f.id));
    const id = 'm' + toLocal(kickoff).slice(0, 10).replace(/-/g, '') + '_' + Math.random().toString(36).slice(2, 6);
    return run({ action: 'create', match: { id, ...p } }, 'המשחק נוצר', () => go('match', id));
  }

  /* ── טופס התוצאה ── */
  function startResult() {
    const r = D.result;
    F = { id: D.match.id, M: D.match, fix: D.match.status === 'published', reason: '', m: r?.m ?? 0, o: r?.o ?? 0, hm: r?.ht.m ?? 0, ho: r?.ht.o ?? 0, scorers: [...(r?.scorers || [])], ast: [...(r?.assists || [])], noAst: !!r && !r.assists.length, subs: [...(r?.firstSubs || [])], noSubs: !!r && !r.firstSubs.length, subScored: r ? r.subScored : null, bonusQ: r?.bonusQ ?? null, ym: r?.yc?.m ?? 0, yo: r?.yc?.o ?? 0, booked: [...(r?.booked || [])], cardsOk: !!r?.yc, q: {}, np: null };
    view = 'result'; draw(); window.scrollTo(0, 0);
  }
  const buildRes = () => ({ m: F.m, o: F.o, ht: { m: F.hm, o: F.ho }, scorers: F.scorers, assists: F.m && !F.noAst && !F.M.cards ? F.ast : [], firstSubs: F.noSubs ? [] : F.subs, subScored: F.M.cards ? null : F.subScored, ...(F.M.cards ? { yc: { m: F.ym, o: F.yo }, booked: F.booked } : {}), ...(F.M.bonusQ ? { bonusQ: F.bonusQ } : {}) });
  function issues() {
    const f = F, out = [];
    if (f.hm > f.m || f.ho > f.o) out.push(['במחצית יותר שערים מאשר בסיום', 'score']);
    if (f.scorers.length !== f.m) out.push([`כובשים: נבחרו ${f.scorers.length} מתוך ${f.m}`, 'scorers']);
    if (!f.M.cards && f.m > 0 && !f.noAst && !f.ast.length) out.push(['מבשלים, או "אף אחד לא בישל"', 'ast']);
    if (!f.noSubs && !f.subs.length) out.push(['ראשון מהספסל, או "לא היו חילופים"', 'subs']);
    if (!f.M.cards && f.subScored === null) out.push(['מחליף כבש, כן או לא', 'subs']);
    if (f.M.cards && !f.cardsOk) out.push(['כרטיסים: ממלאים ומסמנים "המספרים נכונים"', 'cards']);
    if (f.M.cards && f.booked.length !== f.ym) out.push([`מי ממכבי קיבל צהוב: נבחרו ${f.booked.length} מתוך ${f.ym}`, 'cards']);
    if (f.M.bonusQ && f.bonusQ !== 'ALL' && (isNum(f.M) ? f.bonusQ !== 'NONE' && !isBonusNum(f.M.bonusQ.kind, f.bonusQ) : f.bonusQ == null)) out.push([isAdd(f.M) ? 'כמה דקות הוכרזו (1 עד 30), או "לא קרה"' : isMin(f.M) ? 'דקה לשאלת הבונוס (1 עד 90), או "לא קרה"' : 'תשובה לשאלת הבונוס', 'bonus']);
    for (const x of f.g?.miss || []) out.push([`${x.role}: ${x.name}. ממלאים ידנית ומסמנים "טופל"`, 'g365']);
    if (f.fix && !f.reason.trim()) out.push(['סיבת התיקון', 'reason']);
    if (!out.length) { try { validateResult(buildRes(), F.M); } catch (e) { out.push([e.message, 'score']); } }
    return out;
  }
  const ALLCHIP = (f) => `<button class="pz-chip alt ${f.bonusQ === 'ALL' ? 'on' : ''}" data-a="bonus" data-n="ALL" aria-pressed="${f.bonusQ === 'ALL'}">${f.M.cards ? 'כולם מקבלים את 2 הנקודות' : 'כולם מקבלים את הנקודה'}</button>`; // §950
  const step = (k, l) => `<div class="pz-step"><button data-a="bump" data-k="${k}" data-d="1" aria-label="${l}: להוסיף">+</button><b>${F[k]}</b><button data-a="bump" data-k="${k}" data-d="-1" aria-label="${l}: להוריד">-</button></div>`;
  function pickBody(kind) {
    const f = F, q = norm(f.q[kind] || ''), list = kind === 'scorers' ? f.scorers : kind === 'ast' ? f.ast : kind === 'booked' ? f.booked : f.subs;
    const info = (n) => O.squad.find((p) => p.name === n);
    const chip = (n) => { const c = list.filter((x) => x === n).length; return `<button class="pz-chip ${c ? 'on' : ''}" aria-pressed="${!!c}" data-a="pick" data-k="${kind}" data-n="${esc(n)}">${info(n)?.n ? `<small>${info(n).n}</small> ` : ''}${esc(pname(n))}${c > 1 ? ` <b>×${c}</b>` : ''}</button>`; };
    if (q) {
      const hit = f.M.squad.filter((n) => norm(n).includes(q));
      if (hit.length) return `<div class="pz-chips">${hit.map(chip).join('')}</div>`;
      return `<div class="pz-note">אין בסגל שחקן כזה.</div>${q.length >= 2 ? `<div class="pz-l" style="margin-top:8px">הוספת "${esc(f.q[kind].trim())}" לסגל, עמדה:</div><div class="pz-chips">${Object.entries(POS).reverse().map(([p, t]) => `<button class="pz-chip alt" data-a="addP" data-k="${kind}" data-p="${p}">${t}</button>`).join('')}</div>` : ''}`;
    }
    return ['FW', 'MF', 'DF', 'GK'].map((p) => [p, f.M.squad.filter((n) => (info(n)?.pos || 'MF') === p)]).filter(([, l]) => l.length).map(([p, l]) => `<div class="pz-l" style="margin:10px 0 5px">${POS[p]}</div><div class="pz-chips">${l.map(chip).join('')}</div>`).join('') + (kind === 'scorers' ? `<div class="pz-l" style="margin:10px 0 5px">אחר</div><div class="pz-chips">${chip('OG')}</div>` : '');
  }
  const picker = (kind, l) => `<input type="text" data-q="${kind}" aria-label="חיפוש ${l}" placeholder="חיפוש שם" value="${esc(F.q[kind] || '')}"><div data-pk="${kind}" style="margin-top:8px">${pickBody(kind)}</div>`;
  const issBox = () => { const i = issues(); return `<div class="pz-iss ${i.length ? '' : 'ok'}" data-iss>${i.length ? '<b>לפני הפרסום צריך להשלים:</b><br>' + i.map((x) => esc(x[0])).join('<br>') : 'התוצאה שלמה ועקבית'}</div>`; };
  // §941 מילוי מ-365Scores: רק ממלא את הטופס. הבדיקה והפרסום נשארים ידניים
  const g365 = (f) => `<div class="pz-card" data-sec="g365"><div class="pz-h">מילוי אוטומטי</div><div class="pz-note" style="margin-bottom:10px">${f.g ? `מולא מ-365Scores: <b>${esc(f.g.title)}</b>. כדאי לעבור על הכול לפני הפרסום.${f.M.bonusQ ? ' את שאלת הבונוס ממלאים ידנית.' : ''}${f.g.notes.map((n) => `<br>${esc(n)}.`).join('')}` : 'ממלא תוצאה, מחצית, כובשים, חילופים וכרטיסים מ-365Scores. שום דבר לא מתפרסם לפני אישור.'}</div>${f.gErr ? `<div class="pz-iss" role="alert">${esc(f.gErr)}</div>` : ''}${(f.g?.miss || []).map((x, i) => `<div class="pz-r"><span><b>${esc(x.name)}</b><br><span class="pz-note">${esc(x.role)}${x.id ? ', לא זוהה בסגל' : ''}</span></span><button class="lnk" data-a="g365ok" data-i="${i}">טופל</button></div>`).join('')}${btn('g365', f.gBusy ? 'ממלא...' : f.g ? 'למלא שוב' : 'למלא מ-365Scores', f.g ? '' : 'main', f.gBusy ? 'disabled' : '')}</div>`;
  async function fill365() {
    const f = F; if (f.gBusy) return; f.gBusy = true; f.gErr = null; draw();
    try { const { title, notes, miss, ...v } = await load365(f.M, f.M.squad, (n) => O.squad.find((p) => p.name === n)); Object.assign(f, v, { g: { title, notes, miss }, q: {}, err: null }); } catch (e) { f.gErr = e.message; }
    f.gBusy = false; if (F === f && view === 'result') draw();
  }
  function vResult() {
    const f = F, m = f.M, tg = (k, v, t, on) => `<button data-a="f" data-k="${k}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${t}</button>`;
    const picked = f.scorers.length ? `<div class="pz-chips" style="margin-bottom:10px">${f.scorers.map((s, i) => `<button class="pz-chip on" data-a="unpick" data-i="${i}" aria-label="להסיר ${esc(pname(s))}">${esc(pname(s))} ×</button>`).join('')}</div>` : '';
    return top(`${f.fix ? 'תיקון רשמי' : 'תוצאה'}: ${esc(vs(m))}`) + g365(f) + `<div class="pz-card" data-sec="score"><div class="pz-h">סיום <small>90 דקות כולל תוספת, בלי הארכה</small></div><div class="pz-score"><div><small>מכבי</small>${step('m', 'שערי מכבי')}</div><div><small>${esc(m.opponent)}</small>${step('o', 'שערי היריבה')}</div></div>
      <div class="pz-h" style="margin-top:16px">מחצית</div><div class="pz-score"><div><small>מכבי</small>${step('hm', 'מכבי במחצית')}</div><div><small>${esc(m.opponent)}</small>${step('ho', 'היריבה במחצית')}</div></div></div>
      ${f.m ? `<div class="pz-card" data-sec="scorers"><div class="pz-h">כובשים <small>${f.scorers.length} מתוך ${f.m}. כבש פעמיים - לוחצים פעמיים</small></div>${picked}${picker('scorers', 'כובש')}</div>
      ${m.cards ? '' : `<div class="pz-card" data-sec="ast"><div class="pz-h">מבשלים</div><div class="pz-chips" style="margin-bottom:10px"><button class="pz-chip alt ${f.noAst ? 'on' : ''}" data-a="noAst" aria-pressed="${f.noAst}">אף אחד לא בישל</button></div>${f.noAst ? '' : picker('ast', 'מבשל')}</div>`}` : ''}
      <div class="pz-card" data-sec="subs"><div class="pz-h">ראשון מהספסל <small>חילוף כפול - בוחרים שניים</small></div><div class="pz-chips" style="margin-bottom:10px"><button class="pz-chip alt ${f.noSubs ? 'on' : ''}" data-a="noSubs" aria-pressed="${f.noSubs}">לא היו חילופים</button></div>${f.noSubs ? '' : picker('subs', 'מחליף')}${m.cards ? '' : `
      <div class="pz-h" style="margin-top:16px">מחליף של מכבי כבש?</div><div class="pz-seg">${tg('subScored', 1, 'כן', f.subScored === true)}${tg('subScored', '', 'לא', f.subScored === false)}</div>`}</div>
      ${m.cards ? `<div class="pz-card" data-sec="cards"><div class="pz-h">כרטיסים צהובים <small>לשחקנים בלבד. צהוב שני לא נספר שוב</small></div><div class="pz-score"><div><small>מכבי</small>${step('ym', 'צהובים למכבי')}</div><div><small>${esc(m.opponent)}</small>${step('yo', 'צהובים ליריבה')}</div></div>${f.ym ? `<div class="pz-h" style="margin-top:16px">מי ממכבי קיבל צהוב <small>${f.booked.length} מתוך ${f.ym}</small></div>${picker('booked', 'שחקן שקיבל צהוב')}` : ''}<div class="pz-chips" style="margin-top:10px"><button class="pz-chip alt ${f.cardsOk ? 'on' : ''}" data-a="cardsOk" aria-pressed="${f.cardsOk}">המספרים נכונים</button></div></div>` : ''}
      ${m.bonusQ ? `<div class="pz-card" data-sec="bonus"><div class="pz-h">${esc(m.bonusQ.text)}</div>${isNum(m) ? `<div class="pz-f"><label for="pzMin">${isAdd(m) ? 'כמה דקות השופט הכריז. יותר מ-30 = 30' : 'הדקה. תוספת זמן = 45 או 90'}</label><input id="pzMin" type="number" min="1" max="${isAdd(m) ? 30 : 90}" data-f="bonusQ" value="${['NONE', 'ALL'].includes(f.bonusQ) ? '' : esc(f.bonusQ ?? '')}"></div><div class="pz-chips"><button class="pz-chip alt ${f.bonusQ === 'NONE' ? 'on' : ''}" data-a="bonus" data-n="NONE" aria-pressed="${f.bonusQ === 'NONE'}">לא קרה, אף אחד לא מקבל נקודות</button>${ALLCHIP(f)}</div>` : `<div class="pz-chips">${m.bonusQ.options.map((o) => `<button class="pz-chip ${f.bonusQ === o ? 'on' : ''}" data-a="bonus" data-n="${esc(o)}" aria-pressed="${f.bonusQ === o}">${esc(o)}</button>`).join('')}</div>`}</div>` : ''}
      ${f.fix ? `<div class="pz-card" data-sec="reason"><div class="pz-f" style="margin:0"><label for="pzFix">סיבת התיקון (חובה, נשמרת ביומן)</label><textarea id="pzFix" data-f="reason">${esc(f.reason)}</textarea></div><div class="pz-note">הניקוד מחושב מחדש לכולם, בלי פוש. מי שהניקוד שלו השתנה רואה "עודכן".</div></div>` : ''}
      ${issBox()}${f.err ? `<div class="pz-iss" role="alert">${esc(f.err)}</div>` : ''}
      ${f.fix ? btn('saveRes', 'פרסום התיקון', 'main') : btn('saveRes', 'שמירה. יפורסם בעוד 30 דקות', 'main') + btn('saveRes', 'שמירה ופרסום מיד', 'navy', 'data-now="1"')}`;
  }
  // אחרי ניסיון שמירה: מסגרת על כל חלק שחסר בו משהו, ונעלמת כשמשלימים
  function markNeed() { const need = F.tried ? issues().map((x) => x[1]) : []; main.querySelectorAll('[data-sec]').forEach((c) => c.classList.toggle('need', need.includes(c.dataset.sec))); }
  function refreshIssues() { const b = $('[data-iss]'); if (b) b.outerHTML = issBox(); markNeed(); }
  function saveRes(publishNow) {
    const miss = issues();
    if (miss.length) { F.tried = true; draw(); toast('חסר: ' + miss[0][0]); const c = main.querySelector(`[data-sec="${miss[0][1]}"]`); c?.scrollIntoView({ block: miss[0][1] === 'reason' ? 'center' : 'start' }); if (miss[0][1] === 'reason') $('#pzFix').focus({ preventScroll: true }); return; }
    F.err = null; const result = buildRes(), back = () => go('match', F.id);
    if (F.fix) return run({ action: 'correct', matchId: F.id, result, reason: F.reason.trim() }, (r) => (r.noop ? 'אין שינוי בתוצאה, לא חושב מחדש' : r.busy ? 'התיקון נשמר ויושלם תוך כמה דקות' : 'התיקון פורסם'), back);
    return run({ action: 'result', matchId: F.id, result, publishNow }, (r) => (r.published ? `פורסם. חושב ניקוד ל-${r.players}` : r.busy ? 'התוצאה נשמרה ותפורסם תוך כמה דקות' : `נשמר. יפורסם בסביבות ${hhmm(r.publishAt)}`), back);
  }
  function pick(kind, n) {
    const f = F, two = (l, max, msg) => { const i = l.indexOf(n); if (i >= 0) l.splice(i, 1); else if (l.length < max) l.push(n); else toast(msg); };
    if (kind === 'scorers') { if (f.scorers.length < f.m) f.scorers.push(n); else toast(`כבר נבחרו ${f.m}. להסרה לוחצים על השם למעלה`); }
    if (kind === 'ast') two(f.ast, f.m, 'לא יותר מבשלים משערים');
    if (kind === 'booked') two(f.booked, f.ym, `כבר נבחרו ${f.ym}, כמספר הצהובים של מכבי`);
    if (kind === 'subs') two(f.subs, 2, 'עד שניים, בחילוף כפול');
    if (f.subs.some((s) => f.scorers.includes(s))) f.subScored = true; // המחליף הראשון ברשימת הכובשים = בטוח "כן"
    f.q[kind] = ''; draw();
  }

  /* ── טבלה (בלי פרסים - YELLOW LEAGUE, §871) ── */
  // §1048 בטאב הזה הליגה כולה. אין ניקוד משותף (§923), ולכן שני האתגרים אחד אחרי השני: למעלה מי מוביל בכל אחד
  let qt = 'season';
  function vTable() {
    const Z = D.quiz, z = Z?.find((x) => x.id === qt) || Z?.[0], a = D.rows[0], s1 = Z?.[0]?.rows.filter((r) => r.pos === 1) || [];
    const lead = (t, n, sub) => `<div><b style="font-size:18px">${n}</b><span>${t}</span><small class="pz-note" style="display:block">${sub}</small></div>`;
    const head = `<div class="pz-card"><div class="pz-h">מי מוביל בליגה <small>לכל אתגר ניקוד משלו</small></div><div class="pz-k" style="grid-template-columns:repeat(2,1fr)">${lead('הניחוש הצהוב', a ? esc(a.name) : '-', a ? `${P(a.total)} נק'${period ? '' : ' העונה'}` : 'עוד אין ניקוד')}${lead('חידון המכביסטים', s1.length > 1 ? `${s1.length} בשוויון` : s1.length ? esc(s1[0].name) : '-', s1.length ? `${s1[0].total} נק' העונה` : 'עוד אין ניקוד')}</div></div>`;
    const quiz = !z ? '' : `<div class="pz-l" style="margin:18px 2px 8px">חידון המכביסטים</div>${Z.length > 1 ? `<div class="pz-seg" style="margin-bottom:12px;flex-wrap:wrap">${Z.map((x) => `<button data-a="qtab" data-v="${esc(x.id)}" class="${x === z ? 'on' : ''}" aria-pressed="${x === z}">${esc(x.name)}</button>`).join('')}</div>` : ''}
      <div class="pz-card"><div class="pz-h">${z.n > 30 ? '30 הראשונים' : 'הטבלה'} <small>${z.n} משתתפים</small></div>${z.from ? `<div class="pz-note">${dayOf(z.from)} עד ${dayOf(z.to)}${z.prize ? ` · הפרס: ${esc(z.prize)}` : ''}</div>` : ''}${z.rows.filter((r) => r.pos === 1).length > 1 ? '<div class="pz-note"><b>שוויון במקום הראשון</b> - מוכרע לפי התקנון.</div>' : ''}${z.rows.map((r) => `<div class="pz-r"><span><b>${r.pos}${r.shared ? '=' : ''}.</b> ${esc(r.name)}<br><span class="pz-note">${esc(r.nickname || '')} · חידונים: ${r.played}${r.minor ? ' · מתחת ל-18, הפרס באישור הורה' : ''}</span></span><b>${r.total}</b></div>`).join('') || '<div class="pz-note">הטבלה תתמלא אחרי שחידון יפורסם.</div>'}</div>`;
    return `${head}<div class="pz-l" style="margin:18px 2px 8px">הניחוש הצהוב</div>${vGuessTable()}${quiz}`;
  }
  function vGuessTable() {
    const ps = O.settings.periods || [], p = ps.find((x) => x.id === period), first = D.rows[0], lead = first;
    const tabs = `<div class="pz-seg" style="margin-bottom:12px"><button data-a="period" data-v="" class="${period ? '' : 'on'}">כל העונה</button>${ps.map((x) => `<button data-a="period" data-v="${esc(x.id)}" class="${x.id === period ? 'on' : ''}">${esc(x.label)}</button>`).join('')}</div>`;
    if (!lead) return tabs + '<div class="pz-card pz-note">עוד אין ניקוד. הטבלה מתמלאת אחרי שהמשחק הראשון מתפרסם.</div>';
    const final = p && D.closed;
    return tabs + `<div class="pz-card"><div class="pz-h">${final ? 'במקום הראשון' : 'מוביל כרגע'} <small>משחקים: ${D.matches} · משתתפים: ${D.count}</small></div><div style="font-size:19px;font-weight:800">${esc(lead.name)}</div><div class="pz-note">בטבלה: ${esc(lead.nickname)} · ${P(lead.total)} נק' · תוצאות מדויקות: ${lead.exact}${p && !final ? `<br>${D.open ? `משחקים בתקופה שעוד לא פורסמו: ${D.open}.` : `נספרים משחקים עד ${dayOf(Date.parse(p.to) - 1)} כולל.`}` : ''}</div></div>
      <div class="pz-card"><div class="pz-h">30 הראשונים בניחוש הצהוב <small>השם האמיתי גלוי רק כאן</small></div>${D.rows.map((r) => `<div class="pz-r"><span><b>${r.pos}.</b> ${esc(r.name)}<br><span class="pz-note">${esc(r.nickname)} · משחקים: ${r.played} · מדויקות: ${r.exact}</span></span><span style="display:flex;gap:14px;align-items:center"><b>${P(r.total)}</b><button class="lnk" data-a="dq" data-id="${esc(r.uid)}" data-n="${esc(r.name)}">פסילה</button>${r.nickname === 'אוהד' ? '' : `<button class="lnk" data-a="nameReset" data-uid="${esc(r.uid)}" data-n="${esc(r.nickname)}">איפוס שם</button>`}</span></div>`).join('')}</div>`;
  }

  /* ── סגל ── */
  const vSquad = () => `<div class="pz-card"><div class="pz-h">הוספת שחקן</div><div class="pz-two"><div class="pz-f"><label for="pzPn">שם</label><input id="pzPn" type="text" maxlength="60"></div><div class="pz-f"><label for="pzPp">עמדה</label><select id="pzPp">${Object.entries(POS).map(([k, v]) => `<option value="${k}" ${k === 'MF' ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div><div class="pz-f"><label for="pzPm">מספר (לא חובה)</label><input id="pzPm" type="number" min="1" max="99"></div>${btn('squadAdd', 'הוספה לסגל', 'main')}<div class="pz-note" style="margin-top:8px">כל משחק שומר את הסגל שהיה ברגע היצירה. שחקן שחסר בזמן הזנת תוצאה אפשר להוסיף גם משם.</div></div>`
    + Object.entries(POS).map(([p, t]) => [t, O.squad.filter((x) => x.pos === p)]).filter(([, l]) => l.length).map(([t, l]) => `<div class="pz-card"><div class="pz-h">${t} <small>${l.length}</small></div>${l.map((x) => `<div class="pz-r"><span><small>${x.n ?? ''}</small> ${esc(x.name)}</span><button class="lnk" data-a="squadDel" data-n="${esc(x.name)}" aria-label="להסיר את ${esc(x.name)}">הסרה</button></div>`).join('')}</div>`).join('');

  /* ── יומן ── */
  function after(a) {
    const x = a.after; if (!x) return '';
    if (a.action.startsWith('push_')) return psh.after(x);
    if (a.action.startsWith('result')) return `מכבי ${x.m}, יריבה ${x.o} · כובשים: ${x.scorers.map(pname).join(', ') || 'אין'}`;
    if (a.action === 'settings') return Object.entries(x).map(([k, v]) => `${SET_LBL[k] || k}: ${v === true ? 'כן' : v === false ? 'לא' : k === 'periods' ? v.split(' - ').map((x, i) => dayOf(Date.parse(x) - i)).join(' עד ') : v}`).join(' · ');
    if (a.action === 'home_text' || a.action === 'round_prize') return x.texts;
    if (a.action === 'delete_league') return `${x.name} · ${x.members === 1 ? 'חבר אחד' : `${x.members} חברים`}`;
    if (a.action === 'squad' || a.action === 'add_player') return x.add ? `נוסף: ${x.add}` : `הוסר: ${x.remove}`;
    if (a.action.startsWith('name_')) return x.name;
    if (a.action === 'void_q') return x.voided.map((q) => Q[q]).join(', ');
    if (x.players != null) return `${x.players} משתתפים`;
    if (x.kickoff && ['create', 'reschedule', 'reopen'].includes(a.action)) return `מועד: ${fmt(x.kickoff)}`;
    return '';
  }
  const vAudit = () => `<div class="pz-card"><div class="pz-h">80 הפעולות האחרונות <small>אי אפשר לערוך או למחוק</small></div>${D.rows.map((a) => `<div class="pz-r" style="display:block"><b>${ACT[a.action] || esc(a.action)}</b>${a.subject ? ' · ' + esc(a.subject) : ''}<div class="pz-note">${fmt(a.at)} · ${esc(a.byName)}</div>${after(a) ? `<div class="pz-note">${esc(after(a))}</div>` : ''}${a.reason ? `<div>סיבה: ${esc(a.reason)}</div>` : ''}</div>`).join('')}</div>`;

  /* ── הגדרות ── */
  function vSettings() {
    const s = O.settings, p = s.periods?.[0], md = mode();
    const m = (v, t) => `<button data-a="mode" data-v="${v}" class="${md === v ? 'on' : ''}" aria-pressed="${md === v}">${t}</button>`;
    const t = (k, title, sub) => `<div class="pz-r"><span><b>${title}</b><br><span class="pz-note">${sub}</span></span>${sw(k, s[k] === true, title)}</div>`;
    return `${vReports()}<div class="pz-card"><div class="pz-h">מי רואה את הליגה</div><div class="pz-l">הניחוש הצהוב</div><div class="pz-seg">${m('off', 'כבויה')}${m('test', 'בודקים בלבד')}${m('on', 'פתוחה לכולם')}</div><div class="pz-note" style="margin-top:8px">${{ off: 'אף אחד לא משחק, ואין נעילה, פרסום או הודעות.', test: 'רק מי שברשימה למטה משחק ומקבל הודעות.', on: 'כל חבר מאושר יכול להצטרף.' }[md]}</div>${O.quizMode ? `<div class="pz-r" style="margin-top:10px"><span>חידון המכביסטים<br><span class="pz-note">מוגדר בנפרד מהניחוש, ולא משתנה מכאן</span></span><b>${{ off: 'כבוי', test: 'בודקים בלבד', on: 'פתוח לכולם' }[O.quizMode]}</b></div>` : ''}${/^test/.test(s.seasonId || '') ? `<div class="pz-note" style="margin-top:8px">עכשיו זו עונת בדיקה, בלי פרסים. לפני שפותחים לכולם צריך להקים את העונה האמיתית.</div>${btn('season', 'הקמת העונה האמיתית')}` : ''}</div>
      ${vLink(md)}
      <div class="pz-card"><div class="pz-h">בודקים <small>${D.testers.length}</small></div><div class="pz-f"><label for="pzT">הוספה לפי שם או טלפון</label><input id="pzT" type="text" data-find autocomplete="off"></div><div data-hits>${vHits()}</div>${D.testers.map((x) => `<div class="pz-r"><span>${esc(x.name)}${x.link ? ' <span class="pz-note">נכנס מהקישור</span>' : ''}</span><button class="lnk" data-a="testerOff" data-id="${esc(x.uid)}">הסרה</button></div>`).join('') || '<div class="pz-note">עוד אין בודקים ברשימה.</div>'}</div>
      <div class="pz-card"><div class="pz-h">מה קורה לבד</div>${t('autoOpen', 'פתיחת המשחק הבא', 'אחרי שהמשחק הקודם נגמר, אם סימנתם במשחק "לפתוח לבד"')}${t('autoPush', 'תזכורות אוטומטיות', 'כבוי: הליגה לא שולחת שום פוש לבד. מה יוצא, למי ומתי: בלשונית "שליחות"')}${t('resultsPush', 'פוש תוצאות', 'כבוי: התוצאות מחכות בתיבה ובתזכורת הבאה. דלוק: גם פוש אחרי כל פרסום, למי שלא כיבה התראות')}</div>
      ${p ? `<div class="pz-card"><div class="pz-h">אלוף החודש הראשון</div><div class="pz-two"><div class="pz-f"><label for="pzFrom">מתאריך</label><input id="pzFrom" type="date" value="${toLocal(p.from).slice(0, 10)}"></div><div class="pz-f"><label for="pzTo">עד תאריך, כולל</label><input id="pzTo" type="date" value="${toLocal(Date.parse(p.to) - 1).slice(0, 10)}"></div></div>${btn('period$', 'שמירת התאריכים')}<div class="pz-note" style="margin-top:8px">התאריכים כתובים גם בתקנון. אם משנים כאן, צריך לעדכן גם שם.</div></div>` : ''}
      <div class="pz-card"><div class="pz-h">חשבונות שנראים כפולים <small>${D.groups.length}</small></div>${D.groups.map((g) => `<div class="pz-r" style="display:block"><b>אותו ${g.why.join(' ואותו ')}</b>${g.players.map((x) => `<div class="pz-r" style="border:0;padding:2px 0"><span>${esc(x.name)}</span>${x.disqualified ? '<span class="pz-pill">נפסל</span>' : `<button class="lnk" data-a="dq" data-id="${esc(x.uid)}" data-n="${esc(x.name)}">פסילה</button>`}</div>`).join('')}</div>`).join('') || '<div class="pz-note">אין כרגע. זה רק סימון, ההחלטה שלכם.</div>'}</div>
      ${D.disqualified.length ? `<div class="pz-card"><div class="pz-h">נפסלו</div>${D.disqualified.map((x) => `<div class="pz-r"><span>${esc(x.name)}</span><button class="lnk" data-a="rq" data-id="${esc(x.uid)}" data-n="${esc(x.name)}">החזרה</button></div>`).join('')}</div>` : ''}
      ${D.blocked.length ? `<div class="pz-card"><div class="pz-h">שמות שאופסו <small>אי אפשר לבחור אותם שוב</small></div>${D.blocked.map((x) => `<div class="pz-r"><span style="overflow-wrap:anywhere"><bdi>${esc(x.name)}</bdi></span><button class="lnk" data-a="nameFree" data-id="${esc(x.key)}" data-n="${esc(x.name)}">ביטול החסימה</button></div>`).join('')}</div>` : ''}
      <div class="pz-card"><div class="pz-h">כללים קבועים <small>לשינוי צריך עדכון קוד</small></div>${FIXED.map(([k, v]) => `<div class="pz-r"><span style="flex:none;width:32%" class="pz-note">${k}</span><span style="flex:1">${v}</span></div>`).join('')}</div>`;
  }
  // דיווחים של אוהדים. השם האמיתי כאן בלבד
  const vReports = () => (!D.reports.length ? '' : `<div class="pz-card" data-sec="reports"><div class="pz-h">דיווחים על שמות ותמונות <small>${D.reports.length}</small></div>${D.reports.map((r) => `<div class="pz-r" style="display:block">${r.photo ? `<img src="https://api.yellowzone.co.il/pred/img?i=${esc(r.photo)}" alt="התמונה שדווחה" style="display:block;width:132px;height:132px;border-radius:14px;object-fit:cover;margin-bottom:8px">` : ''}<b style="overflow-wrap:anywhere;font-size:16px"><bdi>${esc(r.name)}</bdi></b><div class="pz-note">${r.kind === 'photo' ? `${r.member ? 'תמונה של משתתף בליגת חברים' : r.league ? 'תמונה של ליגת חברים. העלה' : 'תמונה של משתתף'}: ${r.who.map(esc).join(', ') || 'לא נמצא'}` : r.kind === 'league' ? `שם של ליגת חברים${r.league && r.league !== r.name ? ' (השם כבר הוחלף)' : ''}. מנהל: ${r.who.map(esc).join(', ')}` : `שם של משתתף: ${r.who.map(esc).join(', ') || 'לא נמצא'}${r.more ? ` ועוד ${r.more}` : ''}`}<br>${r.count === 1 ? 'מדווח אחד' : `${r.count} מדווחים`} · ${fmt(r.at)}</div><div class="pz-two">${r.kind === 'photo' ? btn('photoDrop', 'הסרת התמונה', 'main', `data-id="${esc(r.id)}" data-n="${esc(r.name)}"`) : btn('nameReset', 'איפוס השם', 'main', `data-id="${esc(r.id)}" data-n="${esc(r.name)}" data-k="${r.kind}"`)}${btn('nameKeep', r.kind === 'photo' ? 'התמונה בסדר' : 'השם בסדר', '', `data-id="${esc(r.id)}"`)}</div></div>`).join('')}</div>`);
  // קישור בדיקה: מי שנכנס ממנו ויש לו חשבון מאושר נוסף לבד לבודקים
  const testUrl = () => `https://yellowzone.co.il/go?league=${D.link.code}`;
  const vLink = (md) => (md === 'on' ? '' : `<div class="pz-card"><div class="pz-h">קישור בדיקה${D.link ? ` <small>נכנסו ${D.link.used} מתוך ${D.link.max}</small>` : ''}</div>${D.link
    ? `<div class="pz-note" style="margin-bottom:10px">שולחים למי שרוצים. מי שיש לו את האפליקציה וחשבון מאושר נכנס ישר לליגה, ומופיע כאן ברשימה. שאר האוהדים לא רואים כלום.${md === 'off' ? ' <b>הניחוש הצהוב כבוי כרגע, אז הקישור עוד לא עובד.</b>' : ''}</div><div class="pz-f"><input type="text" readonly dir="ltr" value="${testUrl()}" aria-label="קישור הבדיקה"></div>${btn('linkCopy', 'העתקת הקישור', 'main')}${btn('linkOff', 'ביטול הקישור')}`
    : `<div class="pz-note" style="margin-bottom:10px">קישור אחד ששולחים לבודקים, בלי להוסיף אותם לרשימה. עד 20 נכנסים, ואפשר לבטל בכל רגע.</div>${btn('linkOn', 'יצירת קישור בדיקה', 'main')}`}</div>`);
  const vHits = () => (hits ? hits.map((x) => `<div class="pz-r"><span>${esc(x.name)} <span class="pz-note"><bdi>${esc(x.phone || '')}</bdi></span></span><button class="lnk" data-a="testerOn" data-id="${esc(x.uid)}">הוספה</button></div>`).join('') || '<div class="pz-note" style="margin-bottom:8px">לא נמצא חבר מאושר.</div>' : '');
  const askDq = (uid, name, off) => openSheet({ title: off ? `להחזיר את ${esc(name)}?` : `לפסול את ${esc(name)}?`, text: off ? 'הניקוד חוזר במלואו והטבלאות מחושבות מחדש.' : 'יוצא מכל הטבלאות ולא יכול לנחש או להצטרף לליגות. אפשר להחזיר.', reason: '', ok: off ? 'החזרה' : 'פסילה', done: (s) => run({ action: 'disqualify', uid, off, reason: s.reason.trim() }, (r) => (r.busy ? 'נשמר. הטבלאות יתעדכנו תוך כמה דקות' : 'הטבלאות חושבו מחדש')) });

  /* ── אירועים: מאזין אחד לכל המסך ── */
  const CLICK = {
    ...hcf.clicks(() => O), ...htx.clicks(() => O), ...rpz.clicks(() => O),
    reload: () => go(view, arg),
    lvLoad: () => { delete LV[arg]; draw(); loadViews(arg); },
    exOn: () => { XP.on = !XP.on; XP.err = null; XP.raw = ''; draw(); },
    exAdd: () => {
      const raw = root.querySelector('#exRaw')?.value || ''; XP.raw = raw; let add;
      try { add = parseText(raw); if (!add.length) throw new Error('לא נמצאו שאלות בטקסט'); add = add.map((f, i) => toEngine(f, i)); } catch (e) { XP.err = e.message; draw(); return; }
      const all = [...(D.qz?.extras || []), ...add]; if (all.length > 12) { XP.err = 'עד 12 שאלות נוספות'; draw(); return; }
      run(() => quizApi({ action: 'extras', matchId: D.match.id, extras: all }), `נוספו ${add.length} שאלות`, () => { Object.assign(XP, { on: false, raw: '', err: null }); return go(view, arg, true); });
    },
    exDel: (d) => { const ex = D.qz.extras, j = +d.j; openSheet({ title: 'להסיר את השאלה?', text: esc(ex[j].text), ok: 'להסיר', done: () => run(() => quizApi({ action: 'extras', matchId: D.match.id, extras: ex.filter((_, k) => k !== j) }), 'השאלה הוסרה') }); },
    exSwap: (d) => {
      const qs = D.qz.questions, ex = D.qz.extras, i = +d.i, j = +d.j, nq = qs.map((q, k) => (k === i ? ex[j] : q)), nex = ex.map((q, k) => (k === j ? qs[i] : q));
      let c; try { c = quizCheck(nq.map(fromEngine)); } catch (e) { toast(e.message); return; }
      if (!c.ok) { toast(c.all[0] || `השאלה לא עומדת בכללים: ${c.err.flat()[0] || ''}`); return; }
      openSheet({ title: `להכניס במקום שאלה ${i + 1}?`, text: `נכנסת: ${esc(ex[j].text)}<br>יוצאת לשאלות הנוספות: ${esc(qs[i].text)}${D.qz.quiz?.status === 'approved' ? '<br><br>החידון חוזר לטיוטה, וצריך לאשר אותו שוב.' : ''}`, ok: 'להחליף',
        done: () => run(async () => { await quizApi({ action: 'upsert', matchId: D.match.id, questions: nq.map((q, k) => ({ ...q, id: `q0${k + 1}` })) }); return quizApi({ action: 'extras', matchId: D.match.id, extras: nex }); }, 'השאלה הוחלפה') });
    }, setup: () => run({ action: 'setup', seasonId: 'test1', name: 'עונת בדיקה' }, 'עונת הבדיקה הוקמה'),
    season: () => openSheet({ title: 'להקים את העונה האמיתית?', text: 'כולם מתחילים מאפס. המשחקים והנקודות של הבדיקה נשמרים בצד ולא נספרים. הליגה נכבית עד שמפעילים אותה שוב. אי אפשר לחזור לעונת הבדיקה מכאן.', ok: 'הקמת העונה', done: () => run({ action: 'setup' }, 'העונה הוקמה') }), tab: (d) => go(d.v), dg: (d) => { if (dg !== d.v) { dg = d.v; go('data'); } }, match: (d) => go('match', d.id),
    back: () => (view === 'data' ? (dg === 'quiz' ? qdata.back() : data.back()) : view === 'fans' ? ylp.back() : view === 'match' ? go('matches') : view === 'quizq' ? (D ? qed.back() : go('match', arg)) : F?.id ? go('match', F.id) : go('matches')),
    new: () => startEdit(null), edit: () => startEdit(D.match), addQ: () => startEdit(D.match, true), saveMatch, result: startResult, apFill: async (d) => { if (d.id) { await go('match', d.id); if (view !== 'match' || D?.match?.id !== d.id) return; } startResult(); fill365(); },
    quizOpen: () => go('quizq', D.match.id), fxLoad: () => { loadFx(true); draw(); }, fxAll: () => { FX.all = !FX.all; draw(); }, fxAdd: (d) => fxAdd(fxOf(d)),
    fxMove: (d) => { const f = FX.diff().moved.find((x) => String(x.gid) === d.id); if (f) openSheet({ title: 'לעדכן את המועד?', text: `${esc(vs(f))}. הנעילה של הניחוש זזה יחד עם המועד. אם כבר יש חידון, שעת הסגירה שלו מתעדכנת לבד.`, date: toLocal(f.kickoff), ok: 'עדכון המועד', done: (s) => run({ action: 'transition', matchId: f.id, to: 'reschedule', kickoff: fromLocal(s.date) }, 'המועד עודכן') }); }, g365: fill365, g365ok: (d) => { F.g.miss.splice(Number(d.i), 1); draw(); }, saveRes: (d) => saveRes(d.now === '1'),
    act: (d) => openSheet({ title: 'לפתוח את המחזור?', text: `האוהדים יוכלו לשחק. הניחוש פתוח עד ${fmt(D.match.lockAt)}.${O.matches.some((m) => m.id !== D.match.id && status(m) === 'open') ? ' <b>שימו לב: יש כבר משחק אחר פתוח.</b>' : ''}`, ok: 'פתיחה', done: () => run({ action: 'transition', matchId: D.match.id, to: d.to }, 'נפתח לניחושים') }),
    quizLock: () => { const m = D.match, x = D.yl.quizzes[m.id]; openSheet({ title: 'שעת הסגירה של החידון', text: `עכשיו: <b>${fmt(x.lockAt)}</b>. אפשר לבחור כל שעה עד השריקה, ${fmt(m.kickoff)}. השעה מתעדכנת אצל האוהדים לבד, והשאלות לא משתנות.`, date: toLocal(x.lockAt), ok: 'עדכון', done: (s) => run(() => quizApi({ action: 'lock', matchId: m.id, lockAt: fromLocal(s.date) }), 'שעת הסגירה עודכנה') }); }, // §1063
    ask: (d) => { const to = d.to, m = D.match, [title, text] = ASK[to]; openSheet({ title, text, date: ['reschedule', 'reopen'].includes(to) ? toLocal(Math.max(Date.parse(m.kickoff), now()) + 24 * H) : null, reason: to === 'reschedule' ? null : '', ok: 'אישור',
      done: (s) => run({ action: 'transition', matchId: m.id, to, ...(s.date ? { kickoff: fromLocal(s.date) } : {}), reason: s.reason?.trim() }, { reschedule: 'המועד והנעילה עודכנו', reopen: 'נפתח מחדש, הניחושים נשמרו', cancel: 'המשחק בוטל', void: 'לא נספר. הטבלאות עודכנו' }[to]) }); },
    askQ: () => { const m = D.match, opts = QUESTION_ORDER.filter((q) => !['exact', 'dir'].includes(q) && !(m.voided || []).includes(q) && (q !== 'bonusQ' || m.bonusQ) && (m.cards ? q in POINTS5 : !['yc', 'ycp'].includes(q))).map((q) => [q, Q[q]]); openSheet({ title: 'ביטול שאלה לכולם', text: 'לשאלה שאי אפשר להכריע. היא יוצאת מהניקוד של כולם, בלי פוש. אי אפשר להחזיר.', opts, opt: '', reason: '', ok: 'ביטול השאלה', done: (s) => run({ action: 'voidQuestion', matchId: m.id, q: s.opt, reason: s.reason.trim() }, 'השאלה בוטלה והניקוד עודכן') }); },
    publish: () => openSheet({ title: 'לפרסם עכשיו?', text: 'הניקוד יופיע אצל כולם מיד. אחר כך כל שינוי הוא תיקון רשמי.', ok: 'פרסום', done: () => run({ action: 'publish', matchId: D.match.id }, (r) => (r.published ? `פורסם. חושב ניקוד ל-${r.players}` : 'יפורסם תוך כמה דקות')) }),
    sheetOk: () => { if (needReason()) sheet.done(sheet); }, close: () => { sheet = null; drawSheet(); },
    f: (d) => { const v = d.k === 'subScored' || d.k === 'home' || d.k === 'bq' ? !!d.v : d.v; F[d.k] = v; if (d.k === 'home') F.stadium = v ? '' : TEAMS.find((t) => t.name === F.opponent)?.stadium || ''; draw(); },
    bump: (d) => { const f = F; f[d.k] = Math.max(0, Math.min(15, f[d.k] + Number(d.d))); if (d.k === 'm') { f.scorers = f.scorers.slice(0, f.m); f.ast = f.ast.slice(0, f.m); f.hm = Math.min(f.hm, f.m); } if (d.k === 'o') f.ho = Math.min(f.ho, f.o); if (/^y[mo]$/.test(d.k)) { f.cardsOk = false; f.booked = f.booked.slice(0, f.ym); } draw(); }, consult: (d) => share(consultText(!!d.ans)), editQ: () => startEdit(D.match, true), cardsOk: () => { F.cardsOk = !F.cardsOk; draw(); },
    pick: (d) => pick(d.k, d.n), unpick: (d) => { F.scorers.splice(Number(d.i), 1); draw(); }, bonus: (d) => { F.bonusQ = d.n; draw(); },
    noAst: () => { F.noAst = !F.noAst; F.ast = []; draw(); }, noSubs: () => { F.noSubs = !F.noSubs; F.subs = []; draw(); },
    addP: (d) => { const name = F.q[d.k].replace(/\s+/g, ' ').trim(); run({ action: 'addPlayer', matchId: F.id, player: { name, pos: d.p } }, `נוסף לסגל: ${name}`, (r) => { if (!F.M.squad.includes(r.name)) F.M.squad.push(r.name); if (!O.squad.some((x) => x.name === r.name)) O.squad.push({ n: null, name: r.name, pos: d.p }); pick(d.k, r.name); }); },
    qtab: (d) => { qt = d.v; draw(); },
    period: (d) => { period = d.v || null; go('table'); },
    squadAdd: () => { const n = parseInt($('#pzPm').value, 10); run({ action: 'squad', add: { name: $('#pzPn').value, pos: $('#pzPp').value, n: Number.isInteger(n) ? n : null } }, 'נוסף לסגל'); },
    squadDel: (d) => openSheet({ title: `להסיר את ${esc(d.n)}?`, text: 'לא יופיע לבחירה במשחקים חדשים. משחקים קיימים לא משתנים.', ok: 'הסרה', done: () => run({ action: 'squad', remove: d.n }, 'הוסר מהסגל') }),
    mode: (d) => { if (d.v === mode()) return; const T = { off: ['לכבות את הניחוש הצהוב?', 'אף אחד לא יוכל לנחש, ונעילה, פרסום והודעות נעצרים. הנתונים נשמרים.', 'כיבוי'], test: ['לעבור להרצה סגורה?', 'רק הבודקים שברשימה ישחקו.', 'אישור'], on: ['לפתוח לכולם?', 'כל חבר מאושר יוכל להצטרף, והודעות יתחילו לצאת לאוהדים.', 'פתיחה לכולם'] }[d.v];
      openSheet({ title: T[0], text: T[1], ok: T[2], done: () => run({ action: 'settings', patch: d.v === 'off' ? { enabled: false } : { enabled: true, testersOnly: d.v === 'test' } }, 'נשמר') }); },
    homeTx: (d) => go('home', d.id),
    sw: (d, el) => { const on = el.getAttribute('aria-checked') !== 'true'; if (d.k === 'ready') return run({ action: 'update', matchId: D.match.id, patch: { ready: on } }, on ? 'ייפתח לבד' : 'לא ייפתח לבד'); return run({ action: 'settings', patch: { [d.k]: on } }, `${SET_LBL[d.k]}: ${on ? 'דלוק' : 'כבוי'}`); },
    period$: () => { const from = fromLocal($('#pzFrom').value + 'T00:00'), last = $('#pzTo').value; const next = last && new Date(Date.parse(last + 'T12:00Z') + 24 * H).toISOString().slice(0, 10); run({ action: 'settings', patch: { period: { id: O.settings.periods[0].id, from, to: fromLocal(next + 'T00:00') } } }, 'התאריכים נשמרו. הטבלה תתעדכן בפרסום הבא'); },
    linkOn: () => run({ action: 'testerLink' }, 'הקישור מוכן'),
    linkCopy: async () => { try { await navigator.clipboard.writeText(testUrl()); toast('הקישור הועתק'); } catch { const el = root.querySelector('input[readonly]'); el?.select(); toast('סימנו את הקישור. אפשר להעתיק אותו'); } },
    linkOff: () => openSheet({ title: 'לבטל את הקישור?', text: 'אף אחד חדש לא יוכל להיכנס ממנו. מי שכבר נכנס נשאר ברשימה, ואפשר להסיר אותו משם. קישור חדש יהיה עם כתובת אחרת.', ok: 'ביטול הקישור', done: () => run({ action: 'testerLink', off: true }, 'הקישור בוטל') }),
    testerOn: (d) => run({ action: 'tester', uid: d.id }, 'נוסף לבודקים'), testerOff: (d) => run({ action: 'tester', uid: d.id, off: true }, 'הוסר מהבודקים'),
    nameReset: (d) => openSheet({ title: 'לאפס את השם?', text: `<b style="overflow-wrap:anywhere"><bdi>${esc(d.n)}</bdi></b><br>${d.k === 'league' ? 'במקומו יופיע "ליגת חברים". מנהל הליגה יוכל לבחור שם אחר.' : 'אצל כל מי שבחר בו יופיע "אוהד", גם בטבלאות שכבר פורסמו. אפשר לבחור שם אחר. הניקוד לא משתנה.'}`, ok: 'איפוס השם', done: () => run({ action: 'resetName', ...(d.id ? { reportId: d.id } : { uid: d.uid }) }, (r) => (r.busy ? 'השם נחסם. הטבלאות יתעדכנו תוך כמה דקות' : 'השם אופס')) }),
    nameKeep: (d) => run({ action: 'keepName', reportId: d.id }, 'הדיווח נסגר'),
    photoDrop: (d) => openSheet({ title: 'להסיר את התמונה?', text: `<b style="overflow-wrap:anywhere"><bdi>${esc(d.n)}</bdi></b><br>במקומה יופיעו האותיות של השם. אחרי שתי תמונות שהוסרו אי אפשר להעלות שוב מאותו חשבון.`, ok: 'הסרת התמונה', done: () => run({ action: 'dropPhoto', reportId: d.id }, 'התמונה הוסרה') }),
    nameFree: (d) => openSheet({ title: 'לבטל את החסימה?', text: `אפשר יהיה לבחור שוב את השם <b><bdi>${esc(d.n)}</bdi></b>. הוא לא חוזר לבד.`, ok: 'ביטול החסימה', done: () => run({ action: 'unblockName', key: d.id }, 'החסימה בוטלה') }),
    lgDel: (d) => openSheet({ title: 'למחוק את הליגה?', text: `<b style="overflow-wrap:anywhere"><bdi>${esc(d.n)}</bdi></b> · ${d.c === '1' ? 'חבר אחד' : `${esc(d.c)} חברים`}<br>הליגה וקוד ההזמנה נמחקים אצל כל מי שנמצא בה, ואי אפשר להחזיר. הניחושים והניקוד של החברים נשארים.`, ok: 'מחיקת הליגה', done: () => run({ action: 'deleteLeague', leagueId: d.id, count: Number(d.c) }, 'הליגה נמחקה', () => { data.back(); return go(view, arg, true); }) }),
    dq: (d) => askDq(d.id, d.n, false), rq: (d) => askDq(d.id, d.n, true),
  };
  Object.assign(CLICK, data.click, qdata.click, ylp.click, qed.click, psh.click);
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
    if (el.dataset.a === 'bg') { if (e.target === el && !busy) CLICK.close(); return; }
    if (!busy) CLICK[el.dataset.a]?.(el.dataset, el);
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet && !busy) CLICK.close(); });
  root.addEventListener('focusin', (e) => htx.focus(e));
  let findT = 0;
  root.addEventListener('input', (e) => {
    const d = e.target.dataset;
    data.input(e); qdata.input(e); ylp.input(e); psh.input(e); if (view === 'quizq') qed.input(e);
    if (d.s) sheet[d.s] = e.target.value;
    htx.input(e, O); rpz.input(e, O);
    if (d.q) { F.q[d.q] = e.target.value; $(`[data-pk="${d.q}"]`).innerHTML = pickBody(d.q); }
    if (d.f && d.f !== 'team') { F[d.f] = e.target.value; if (d.f === 'bonusQ') root.querySelector('[data-n="NONE"]')?.classList.remove('on'); if (view === 'result') refreshIssues(); }
    if ('find' in d) { const v = e.target.value.trim(); clearTimeout(findT); findT = setTimeout(async () => { hits = v.length < 2 ? null : (await searchMembers(v)).slice(0, 8); const h = $('[data-hits]'); if (h) h.innerHTML = vHits(); }, 250); }
  });
  root.addEventListener('change', (e) => {
    if (view === 'quizq') { qed.change(e); return; }
    if (htx.change(e)) return;
    if (e.target.dataset.f !== 'team') return;
    const v = e.target.value; F.other = v === OTHER; F.opponent = F.other ? '' : v;
    if (!F.home) F.stadium = TEAMS.find((t) => t.name === v)?.stadium || ''; draw();
  });
  go('matches');
  return { reload: () => go(['edit', 'result'].includes(view) ? 'matches' : view, ['edit', 'result'].includes(view) ? null : arg, true) };
}
