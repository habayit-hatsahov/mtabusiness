// הניחוש הצהוב - מסכי האוהד (YELLOW ARENA). העיצוב והנוסחים מהדמו המאושר, הנתונים מהשרת.
// mountPredictions({ card, F, db, uid, member, api, now, assets, termsUrl, shareBase }) → { ready, open, refresh, destroy }
//   card    אלמנט במסך הבית שהכרטיס נכנס אליו. הליגה סגורה (או הרצה סגורה ואני לא בודק) = לא מוצג כלום
//   api     async (body) => תשובה מ-POST /pred/league. זורק Error עם הודעה בעברית
//   member  { firstName, lastName, approved, birthDate, parentOk }  - הליגה מגיל 13, הפרסים מגיל 18
// אין כאן לוגיקת ניקוד או נעילה: הנעילה נאכפת בחוקים לפי שעון השרת, והניקוד מגיע מוכן.
import { createFriends } from './friends.mjs';
import { createAvatars, shrink, openPhoto, cropPhoto, placer, photoIn, rkHtml, tieText, initials, guessText, zeroRows, placeLine, delta, own } from './photos.mjs';
import { createPredClient, toPredDoc, LOCKED_OFFLINE_MSG } from './pred-client.mjs';
import { CSS } from './fan-css.mjs';
import { UI_CSS, inviteCard, nextBar, fitTiles } from './ui.mjs';
import { isDerby, label, against, gameOf } from '../engine/derby.mjs';
import { guessOf } from '../engine/guess.mjs';
import { isMinute, fiveOf, CARD_ANS, ycOf, GUESS_PUBLIC_FROM, GUESS_FRIENDS_FROM } from '../engine/scoring.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TZ = 'Asia/Jerusalem';
const svg = (p, a = 'stroke-width="2.2"') => `<svg viewBox="0 0 24 24" fill="none" stroke="#0A2A66" ${a} aria-hidden="true">${p}</svg>`;
const ICO = {
  cal: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  pen: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>'),
  lock: '<svg viewBox="0 0 24 24" fill="#0A2A66" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#0A2A66" stroke-width="2.4"/></svg>',
  check: svg('<path d="m5 12 5 5 9-10"/>', 'stroke-width="3"'),
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="#6B7A9B" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  off: svg('<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0"/><path d="M3 3l18 18"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  home: svg('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),
};
const CUP = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 6h16v8a8 8 0 0 1-16 0z" fill="#FFD400" stroke="#0A2A66" stroke-width="2"/><path d="M12 9H7a5 5 0 0 0 5 7M28 9h5a5 5 0 0 1-5 7" fill="none" stroke="#0A2A66" stroke-width="2"/><path d="M20 22v6M14 34h12l-2-6h-8z" fill="#0A2A66"/></svg>';
const GIFT = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="10" width="30" height="20" rx="4" fill="#FFD400" stroke="#0A2A66" stroke-width="2"/><path d="M5 16h30" stroke="#0A2A66" stroke-width="2"/><text x="20" y="27" text-anchor="middle" font-size="9" font-weight="900" fill="#0A2A66">100</text></svg>';
const MAC = (n) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M32 10 44 6q6 8 12 0l12 4 22 16-10 16-10-6v56H30V36l-10 6L10 26z" fill="#FFD400" stroke="#0A2A66" stroke-width="3" stroke-linejoin="round"/><path d="M44 6q6 9 12 0" fill="none" stroke="#0A2A66" stroke-width="3"/>${n === '' ? '' : `<text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="36" font-weight="900" fill="#0A2A66" font-family="Rubik,Arial">${n}</text>`}</svg>`;
const OG = 'OG', NONE = 'NONE';
const who = (v) => (v === OG ? 'שער עצמי של היריבה' : v === NONE ? 'אף אחד' : v);
// צמד: "דור פרץ ×2" ולא השם פעמיים
const names = (a) => [...new Set(a || [])].map((p) => { const n = a.filter((x) => x === p).length; return who(p) + (n > 1 ? ` ×${n}` : ''); }).join(', ');
const yn = (v) => (v === 'Y' || v === true ? 'כן' : v === 'N' || v === false ? 'לא' : null);
const dirOf = (m, o) => (m > o ? 'W' : m < o ? 'L' : 'D');
// §885: "=1" בשוויון נשאר צמוד ובסדר הנכון גם בשורה עברית (בלי bdi הסימן קפץ לשורה אחרת / לצד השני)
const rankTxt = (r) => (r?.pos == null ? '-' : `<bdi dir="ltr" style="white-space:nowrap">${own(r).pos}</bdi>`); // §969 המקום האישי
const people = (n) => (n === 1 ? 'חבר אחד' : `${n} חברים`);
const P = (n) => (n == null ? n : String(Math.round(n) / 10));
const points = (n) => (n === 10 ? 'נקודה אחת' : `${P(n)} נקודות`);
const TITLES = { glast: 'המשחק האחרון', names: 'השם והתמונה שלי', join: 'הניחוש הצהוב', signup: 'הצטרפות לניחוש הצהוב', league: 'הניחוש הצהוב', predict: 'הניחוש שלי', reveal: 'סיכום המשחק', table: 'הטבלה', code: 'הצטרפות לקבוצה', create: 'ליגה חדשה', group: 'ליגת חברים', manage: 'ניהול הליגה' };
const ASK = { dir: 'מי ינצח?', exact: 'תוצאה מדויקת', scorers: 'מי יכבוש למכבי?', ht: 'מה יהיה במחצית?', cs: 'מכבי תסיים בלי לספוג?', ast: 'מי יבשל למכבי?', sub1: 'מי ייכנס ראשון מהספסל?', subsc: 'מחליף של מכבי יכבוש?' };
const CARDS = { yc: 'למי יהיו יותר כרטיסים צהובים?', ycp: 'איזה שחקן של מכבי יקבל כרטיס צהוב?' }; // §954 ycp: רק למי שניחש שמכבי לא תכבוש, במקום "מי יכבוש"
const PTS = { dir: "עד 1 נק'", exact: "עד 2.5 נק'", scorers: "עד 2.5 נק'", ht: "עד 1 נק'", cs: "0.7 נק'", ast: "0.8 נק'", sub1: "0.8 נק'", subsc: "0.7 נק'", bonusQ: "1 נק' בונוס", };
const PTS5 = { dir: "2 נק'", exact: "3 נק'", scorers: "עד 2.5 נק'", ycp: "2.5 נק'", sub1: "1.5 נק'", yc: "1 נק'", bonusQ: "עד 2 נק' בונוס" }; // §954
const SEARCH = `<div class="srch">${ICO.search}<input id="ps" type="text" aria-label="חיפוש שחקן" placeholder="הקלידו שם של שחקן" autocomplete="off"></div><div class="plist" id="pl"></div>`;

export function mountPredictions({ card, F, db, uid, member = {}, api, now = () => Date.now(), assets = '/pred-assets/', termsUrl = '/pred-terms.md', shareBase = 'https://yellowzone.co.il/go?league=', yl = false, onChange = null, onSent = null, onHome = null, onView = () => {}, onMark = () => {}, quiz = null, hosts = [], logo = '/images/yellowzone-logo-horizontal.png' }) {
  // §901 quiz = { joined(), join({nickname, parentOk}), termsUrl } - חידון המכביסטים מ-yl.js: הצטרפות אחת לשניהם. onSent() אחרי ניחוש מלא: פונקציה = יוצאים ומראים את ההמשך (חידון שמחכה / הזמנה)
  // yl = מצב Yellow League (§874): הכרטיס במסך הבית והבית המשותף מצוירים ב-yl.js, וכאן רק מודיעים על שינוי (onChange). בלי yl - בדיוק כמו קודם
  const TT = yl ? { ...TITLES, league: 'הניחוש הצהוב', ...(quiz ? { join: 'Yellow League', signup: 'הצטרפות ל-Yellow League', code: 'הזמנה ל-Yellow League' } : {}) } : TITLES;
  const bull = (k) => `${assets}bull-${k}.webp`;
  const S = { on: false, ready: false, settings: null, profile: null, open: null, last: null, next: null, me: null, score: null, pred: null, leagues: null, invite: null };
  let ans = { scorers: [] }, saver = null, save = { state: 'idle' }, stack = [], dead = false;
  const pc = createPredClient(F, db, uid, { now, onState });
  const ms = pc.ms, joined = () => !!S.profile;

  /* ───── מארחים: הכרטיס במסך הבית, והליגה עצמה במסך מלא מעל הדף ───── */
  const mk = (parent, html) => { const h = document.createElement('div'), r = h.attachShadow({ mode: 'open' }); r.innerHTML = `<style>${CSS}${UI_CSS}</style><div class="w">${html}</div>`; parent.append(h); return { h, r, $: (q) => r.querySelector(q) }; };
  const { av, names: avNames, onErr, bg } = createAvatars(hosts); // §923
  const C = mk(card, '<div class="hcard" id="card"></div>');
  const A = mk(document.body, `<div class="app" id="app" style="display:none"><div class="top"><button class="ico back" data-a="back" aria-label="חזרה">›</button><h1 id="title"></h1><button class="ico" data-a="exit" aria-label="מסך הבית">${ICO.home}</button></div><section class="scr" id="scr"></section></div><div class="ov" id="ov" style="z-index:5010"><div class="sheet" id="sheet" role="dialog" aria-modal="true"></div></div><div class="toast" id="toast" role="status" style="z-index:5020"></div>`);
  const $ = A.$, set = (h) => { $('#scr').innerHTML = h; if (h.includes('class="tz"')) { fitTiles(A.r); requestAnimationFrame(() => fitTiles(A.r)); } };

  /* ───── זיכרון במכשיר ───── */
  const key = (k) => `yz_pred_${uid}_${k}`;
  const mem = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(key(k))); } catch { return null; } },
    set: (k, v) => { try { if (v == null) localStorage.removeItem(key(k)); else localStorage.setItem(key(k), JSON.stringify(v)); } catch { /* אחסון חסום: ממשיכים בלי */ } },
  };

  /* ───── תאריכים ───── */
  const fmt = (t, o) => new Intl.DateTimeFormat('he-IL', { timeZone: TZ, ...o }).format(new Date(ms(t)));
  const wday = (t) => fmt(t, { weekday: 'long' }).replace('יום שבת', 'שבת');
  const hour = (t) => fmt(t, { hour: '2-digit', minute: '2-digit', hour12: false });
  const dm = (t) => fmt(t, { day: 'numeric', month: 'numeric' });
  const when = (m) => `${wday(m.kickoff)} ${dm(m.kickoff)} · ${hour(m.kickoff)}`;
  // §1047 (רמי): הנעילה יכולה להיות לפני השריקה (למשל 19:00). תמיד השעה האמיתית מ-lockAt; אין משחק פתוח - בלי שעה
  const until = (m) => (m?.lockAt ? `עד ${wday(m.lockAt)} ${dm(m.lockAt)} ב-${hour(m.lockAt)}` : 'עד שעת הנעילה');
  const place = (m) => (m.home ? 'בית' : m.stadium ? `חוץ, ${m.stadium}` : 'חוץ');
  const versus = (m) => (isDerby(m.opponent) ? 'הדרבי' : `מכבי <i>נגד</i> ${esc(m.opponent)}`);

  /* ───── טעינה ───── */
  let loading = null, loadedAt = 0;
  const load = () => (loading ||= doLoad().finally(() => { loading = null; }));
  async function doLoad() {
    S.settings = await pc.settings();
    S.on = !!S.settings?.enabled && (!S.settings.testersOnly || await pc.isTester());
    if (S.on) {
      const sid = S.settings.seasonId;
      const [profile, near] = await Promise.all([pc.getProfile(), pc.nearMatches(sid)]);
      if (profile) {
        const last = near.last;
        const [season, pred, lastPred, res] = await Promise.all([pc.season(sid), near.open && pc.myPrediction(near.open.id), last && pc.myPrediction(last.id), last?.status === 'published' ? pc.matchResults(last.id) : null]);
        Object.assign(S, near, { profile, me: season.me, pred, lastPred, score: res?.score || null, lastRes: res });
        openDraft();
      } else Object.assign(S, near, { profile });
    }
    S.ready = true; loadedAt = Date.now();
  }
  // מה שנגזר מ"מכבי לא תכבוש" לא נטען כבחירה של האוהד: אם ישנה את התוצאה, השאלות האלה ייפתחו ריקות
  const fromDoc = (d) => { const o = {}; for (const k of ['dir', 'm', 'o', 'ht', 'cs', 'ast', 'sub1', 'subsc', 'bonusQ', 'yc', 'ycp']) if (d[k] != null) o[k] = d[k]; if (o.yc != null && !CARD_ANS.yc.includes(o.yc)) delete o.yc; if (d.m === 0) { delete o.ast; delete o.subsc; if (d.o === 0) delete o.ht; } o.scorers = [...(d.scorers || [])]; return o; };
  const copy = () => ({ ...ans, scorers: [...ans.scorers] });
  const newSaver = () => { saver = { id: S.open.id, s: pc.createSaver(S.open, { leagues: S.profile.leagueIds || [] }) }; };
  const unsaved = () => ['dirty', 'saving', 'error'].includes(save.state);
  const CLOCK_SLACK = 10 * 60e3; // שעון טלפון שמפגר בכמה דקות לא מוחק שינוי שלא נקלט
  // טיוטה מהמכשיר: שינוי שלא נקלט בשרת (האפליקציה נסגרה בלי קליטה). חדשה ממה שבשרת = נשלחת שוב. המשחק ננעל בינתיים = נזרקת, ואומרים
  function openDraft() {
    const was = mem.get('draft');
    if (was && was.id !== S.open?.id) { mem.set('draft', null); if (S.last?.id === was.id) toast(LOCKED_OFFLINE_MSG, 4500); }
    if (!S.open) { saver = null; ans = { scorers: [] }; save = { state: 'idle' }; return; }
    if (saver?.id === S.open.id && (saver.s.dirty || unsaved())) return; // באמצע מילוי: לא דורסים
    const d = was?.id === S.open.id ? was : null, newer = d && d.at + CLOCK_SLACK > (ms(S.pred?.updatedAt) || 0);
    ans = fromDoc(newer ? d.a : S.pred || {}); save = { state: S.pred ? 'saved' : 'idle' }; newSaver();
    if (newer) { saver.s.change(copy()); saver.s.flush(); } else if (d) mem.set('draft', null);
  }
  let slow;
  function onState(e) {
    if (e.matchId !== S.open?.id) return;
    clearTimeout(slow); save = e;
    if (e.state === 'saving') slow = setTimeout(() => { save = { ...e, slow: true }; showSave(); drawCard(); }, 4000); // אין אישור מהשרת = לא אומרים "נשמר"
    if (e.state === 'saved') { if (!saver?.s.dirty) mem.set('draft', null); S.pred = toPredDoc(ans); if (e.answered >= (S.open.cards ? 5 : 8)) ylMark('pred_done'); }
    if (e.state === 'locked') { mem.set('draft', null); toast(e.message, 4000); load().then(() => { drawCard(); if (cur().id === 'predict') go('league', {}, true); }).catch(() => {}); }
    showSave(); drawCard();
  }
  const ylMark = (k) => { try { onMark(k, S.open.id); } catch { /* מדידה בלבד: לא עוצרת שמירה */ } }; // §1049 מתי התחיל וסיים
  function change() { if (!S.pred) ylMark('pred_start'); mem.set('draft', { id: S.open.id, at: now(), a: ans }); saver.s.change(copy()); }
  const offline = () => navigator.onLine === false || !!save.slow;
  // §1056 הניחוש מלא והחידון של אותו משחק עוד לא התחיל: הסיכום מוביל ישר אליו. בכל מצב אחר - "סיימתי", כמו קודם
  const toQuiz = () => !!yl && !!S.open && done() === steps().length && !!quiz?.pending?.(S.open.id);
  function showSave() {
    const nx = $('#nxs'); if (nx) nx.innerHTML = save.state === 'saved' ? `${ICO.check}הניחוש נשמר. נשאר לך עוד אתגר אחד` : 'נשאר לך עוד אתגר אחד';
    const el = $('#sv'); if (!el) return;
    if (nx && save.state === 'saved') { el.innerHTML = ''; return; } // כבר כתוב מעל הכפתור
    el.innerHTML = unsaved() && offline() ? `<div class="info" style="text-align:start">${ICO.off}<span><b>נשמר במכשיר, עוד לא נקלט.</b> יישלח לבד כשהחיבור יחזור. אם הנעילה תעבור קודם, הניחוש לא ייקלט.</span></div>`
      : save.state === 'error' ? esc(save.message) : unsaved() ? 'שומר...' : save.state === 'saved' ? 'נשמר' : 'כל שינוי נשמר לבד. אין חובה לענות על הכול.';
  }

  /* ───── שאלות ───── */
  const qs = (m, a = ans) => [...(m?.cards ? fiveOf(a) : Object.keys(ASK)), ...(m?.bonusQ ? ['bonusQ'] : [])].filter((k) => !(m?.voided || []).includes(k));
  const title = (k, m) => (k === 'bonusQ' ? `שאלת בונוס: ${m.bonusQ?.text || ''}` : ASK[k] || CARDS[k]);
  // מכבי לא כובשת: פחות שאלות, אותן 10 נקודות (engine/scoring.mjs: הכול חוץ מ"ראשון מהספסל" נגזר מ-0:0)
  const zeroNote = () => (ans.m !== 0 || S.open?.cards ? '' : `<details class="card zn"><summary><b>איך נספרות הנקודות בניחוש ${ans.m}:${ans.o}</b></summary><p style="margin-top:6px;line-height:1.5">${ans.o === 0
    ? 'ענית על פחות שאלות, אבל אפשר לקבל את אותן 10 נקודות. התשובות שלא שאלנו עליהן נקבעו לפי התוצאה, והן נספרות כרגיל.<br><br>אם זו תהיה התוצאה, מקבלים 9.2 נקודות. עוד 0.8 למי שצדק גם בראשון מהספסל.<br><br>אם ייכנס שער, מפסידים את רוב הנקודות ביחד. כמעט הכול תלוי בתוצאה אחת.'
    : 'ענית על פחות שאלות, אבל אפשר לקבל את אותן 10 נקודות. כובש, מבשל ומחליף שכובש נקבעו לפי התוצאה, והם שווים יחד 4 נקודות.<br><br>אם מכבי לא תכבוש, מקבלים את כל ה-4.<br><br>אם מכבי תכבוש, מפסידים את רובן ביחד.'}</p></details>`); // §916 מקופל - שהסיכום יישאר במסך אחד
  const near = (m, n) => `פגיעה בול: ${m.cards ? '2 נקודות' : 'נקודה אחת'}. עד ${n} דקות הפרש: ${m.cards ? 'נקודה אחת' : 'חצי נקודה'}.`;
  const isMin = (m) => m.bonusQ?.kind === 'minute', isAdd = (m) => m.bonusQ?.kind === 'added';
  const mins = (v) => (+v === 1 ? 'דקה אחת' : `${v} דקות`), cardOps = (k, m) => [['m', 'מכבי'], ['d', 'אותו מספר'], ['o', m.opponent]], cardsTxt = (k, v, m) => cardOps(k, m).find((x) => x[0] === v)?.[1] || '';
  const short = (k, m) => title(k, m).replace('שאלת בונוס', 'בונוס');
  // שאלה שהתשובה שלה כבר נקבעה מהתוצאה המדויקת - לא שואלים
  const fixed = (k) => ans.m != null && (k === 'cs' || (ans.m === 0 && (['scorers', 'ast', 'subsc'].includes(k) || (k === 'ht' && ans.o === 0))));
  function has(k, a = toPredDoc(ans)) {
    if (k === 'dir') return !!a.dir || a.m != null;
    if (k === 'exact') return a.m != null && a.o != null;
    if (k === 'scorers') return a.m != null && (a.scorers || []).length === a.m;
    if (k === 'ht') return a.ht?.m != null && a.ht?.o != null;
    return a[k] != null;
  }
  // §885: סופרים רק את השלבים שהאוהד עובר (שאלה שנגזרת מהתוצאה - שער נקי, ובלי שערים גם כובשים/מבשל - לא נספרת), כדי ש"מילאת X מתוך Y" בכרטיס, "שאלה X מתוך Y" והסיכום יהיו אותו מספר
  const steps = () => qs(S.open).filter((k) => !fixed(k));
  const done = () => steps().filter((k) => has(k)).length;
  // §954 (רמי): המד במסך הבית וב-Yellow League = 5 השאלות הקבועות. הבונוס לא נספר בו, ורק מזכירים שנשאר
  const base = () => steps().filter((k) => !S.open.cards || k !== 'bonusQ'), baseDone = () => base().filter((k) => has(k)).length, bonusLeft = () => !!S.open?.cards && steps().includes('bonusQ') && !has('bonusQ');
  const dirName = (d, m) => ({ W: 'מכבי', D: 'תיקו', L: m.opponent }[d] || null);
  function said(k, a, m) {
    if (!a || (!has(k, a) && !(k === 'scorers' && a.scorers?.length))) return null;
    if (k === 'dir') return dirName(a.dir || dirOf(a.m, a.o), m);
    if (k === 'exact') return `${a.m}:${a.o}`;
    if (k === 'scorers') return a.m === 0 ? 'בלי כובשים' : names(a.scorers);
    if (k === 'ht') return `${a.ht.m}:${a.ht.o}`;
    if (k === 'bonusQ' && isMin(m)) return `דקה ${a[k]}`;
    if (k === 'bonusQ' && isAdd(m)) return mins(a[k]);
    if (k === 'yc') return cardsTxt(k, a[k], m);
    return k === 'cs' || k === 'subsc' ? yn(a[k]) : who(a[k]);
  }
  function real(k, r, m) {
    const list = (a) => names(a) || 'אף אחד';
    const v = { dir: () => dirName(dirOf(r.m, r.o), m), exact: () => `${r.m}:${r.o}`, scorers: () => list(r.scorers), ht: () => r.ht && `${r.ht.m}:${r.ht.o}`, cs: () => yn(r.o === 0), ast: () => list(r.assists), sub1: () => list(r.firstSubs), subsc: () => yn(!!r.subScored), yc: () => cardsTxt('yc', ycOf(r), m), ycp: () => list(r.booked), bonusQ: () => (r.bonusQ === 'ALL' ? 'כולם קיבלו את הנקודה' : isAdd(m) && r.bonusQ ? (r.bonusQ === NONE ? 'לא הייתה' : mins(r.bonusQ)) : !isMin(m) || !r.bonusQ ? r.bonusQ : r.bonusQ === NONE ? 'לא קרה' : `דקה ${r.bonusQ}`) }[k]();
    return v || '-';
  }
  const guess = (a, m) => (a?.m != null ? `${a.m}:${a.o}` : a?.dir ? dirName(a.dir, m) : '');

  /* ───── כרטיס מסך הבית ───── */
  const seen = (id) => mem.get('seen') === id;
  const myPlace = () => (S.me?.pos ? `<div class="stat"><b>${rankTxt(S.me)}</b><span>מקום</span></div>` : '');
  const row = (ico, b, s, extra = '') => `<div class="prow"><div class="pico">${ico}</div><div class="ptxt"><b>${b}</b><span>${s}</span></div>${extra}</div>`;
  // §886 (רמי): בלי תמונה - המשחק בצד הימני ותגית Yellow League בצד השמאלי, כמו ברצועה של Yellow League ובחידון המכביסטים
  const arena = (head, sub, body, pic) => `<div class="arena"><div class="ahead"${pic ? ' style="align-items:center"' : ''}>${pic ? `<img class="ebull" style="margin-top:0" src="${bull('encourage')}" alt="">` : ''}<div class="match"><b>${head}</b><small>${sub}</small></div>${pic ? '' : '<div class="tag">Yellow<br>League</div>'}</div>${body}</div>`;
  const panel = (h, st = '') => `<div class="panel"${st}>${h}</div>`;
  function phase() {
    const l = S.last;
    if (l?.status === 'published' && S.score && !seen(l.id) && now() - ms(l.kickoff) < 7 * 864e5) return 'result';
    if (S.open) return 'open';
    if (l && ['open', 'locked', 'pending'].includes(l.status)) return S.lastPred ? 'locked' : ms(S.profile?.joinedAt) > ms(l.lockAt) ? 'late' : 'missed';
    return S.next ? 'soon' : 'break';
  }
  // בכרטיס שבמסך הבית: כניסה לכל הליגה, באותה שורה עם הכפתור הראשי כדי לא להגביה את הכרטיס
  const duo = (b, full) => (full ? b : `<div class="duo">${b}<button class="btn ghost" data-a="go:league">לניחוש הצהוב</button></div>`);
  function openPanel(full) {
    const m = S.open, n = baseDone(), t = base().length;
    if (S.profile.disqualified) return row(ICO.info, 'החשבון לא משתתף בניחוש הצהוב', 'לשאלות: "צור קשר" באפליקציה') + duo('', full);
    if (n && unsaved() && offline()) return row(ICO.off, 'נשמר במכשיר, עוד לא נקלט', 'יישלח לבד כשהחיבור יחזור') + duo('<button class="btn ghost" data-a="go:predict">לניחוש</button>', full);
    if (n >= t) return row(ICO.check, `ניחשת ${esc(guess(ans, m))}`, bonusLeft() ? 'נשארה שאלת הבונוס, עוד 2 נקודות' : `אפשר לשנות ${until(m)}`, myPlace()) + duo('<button class="btn ghost" data-a="go:predict">לשנות</button>', full);
    if (n) return row(ICO.pen, `מילאת ${n} מתוך ${t}`, `אפשר למלא עד ${wday(m.lockAt)} ${dm(m.lockAt)} ב-${hour(m.lockAt)}`, myPlace()) + duo('<button class="btn" data-a="go:predict">להמשיך ›</button>', full);
    return row(ICO.pen, 'עוד לא ניחשת', `ננעל ב${wday(m.lockAt)} ב-${hour(m.lockAt)}`, myPlace()) + duo('<button class="btn" data-a="go:predict">בוא ננחש ›</button>', full);
  }
  const moved = (m) => (m.movedFrom && ms(m.movedFrom) !== ms(m.kickoff) ? `<div class="info">${ICO.cal}<span><b>המשחק הוזז ל${when(m)}.</b>${S.pred ? ' הניחוש שלך נשמר, ואפשר לשנות אותו.' : ''}</span></div>` : '');
  // full = בית הליגה (עם שעון), אחרת הכרטיס הקטן במסך הבית
  function arenaNow(full) {
    const p = phase(), l = S.last, o = S.open, n = S.next;
    const then = n ? row(ICO.cal, 'הניחושים ייפתחו בקרוב', `${esc(label(n.opponent))}, ${when(n)}`) : row(ICO.cal, 'המשחק הבא עוד לא נקבע', 'נפתח את הניחושים כשיהיה מועד');
    const more = full ? '' : duo('');
    if (p === 'result' && !full) {
      const r = S.lastRes?.result, up = S.me?.last?.matchId === l.id && S.me.change > 0;
      return arena(versus(l), when(l), panel(`<div class="prow"><div><div style="font-size:12px;color:var(--ink3)">תוצאה סופית</div><div class="score" style="text-align:center">${r ? `${r.m}:${r.o}` : '-'}</div></div><div class="stat"><b>${P(S.score.total)}</b><span>נק'</span></div>${S.me?.pos ? `<div class="stat"><b>${rankTxt(S.me)}</b><span>מקום ${delta(S.me.change)}</span></div>` : ''}${up ? `<img class="hbull" src="${bull('celebrate')}" alt="">` : ''}</div>${duo(`<button class="btn" data-a="reveal:${l.id}">לסיכום ›</button>`)}`));
    }
    if (o) return arena(versus(o), `${when(o)} · ${esc(place(o))}${full && o.competition ? ` · ${esc(o.competition)}` : ''}`, (full ? '<div class="cd" id="cd" style="display:none"></div><div class="cdcap" id="cdcap" style="display:none">עד נעילת הניחושים</div>' : '') + panel(openPanel(full) + moved(o), full ? ' style="margin-top:10px"' : ''));
    if (p === 'locked') return arena(versus(l), when(l), panel(row(ICO.lock, 'הניחושים ננעלו', now() < ms(l.kickoff) ? 'הניקוד יופיע כאן אחרי המשחק' : now() - ms(l.kickoff) < 2 * 36e5 ? 'המשחק בעיצומו' : 'הניקוד יופיע כאן כשהתוצאה תאושר', guess(S.lastPred, l) && `<div class="stat"><span>הניחוש שלך</span><b>${esc(guess(S.lastPred, l))}</b></div>`) + (full ? `<button class="btn ghost" data-a="reveal:${l.id}">מה הצהובים חשבו ›</button>` : duo(''))));
    if (p === 'missed') return arena('פספסת את הנעילה?', n ? 'קורה לכולם. הבא כבר מחכה.' : 'קורה לכולם.', panel(then + more), true);
    if (p === 'late') return arena(versus(l), 'המשחק הזה ננעל לפני שהצטרפת', panel(then + more));
    if (n) return arena(versus(n), `${when(n)} · ${esc(place(n))}`, panel(row(ICO.cal, 'הניחושים ייפתחו בקרוב', 'חוזרים לכאן כדי לנחש לפני המשחק', myPlace()) + more));
    return arena('אין משחק בימים הקרובים', 'חוזרים יחד עם מכבי', panel(row(ICO.cal, 'המשחק הבא עוד לא נקבע', 'נפתח את הניחושים כשיהיה מועד', myPlace()) + more));
  }
  function drawCard() {
    if (dead) return;
    const el = C.$('#card'), m = S.open || S.next;
    if (!S.ready || !S.on) { el.innerHTML = ''; return; }
    const h = joined() ? arenaNow(false) : arena(m ? versus(m) : 'הניחוש הצהוב', m ? when(m) : 'של הצהובים', panel(`<div class="prow"><div class="ptxt"><b>בוא לנחש עם הצהובים</b><span>${qn()} שאלות לפני כל משחק, נקודות${prizes() ? ', טבלה ופרסים' : ' וטבלה'}.</span></div><img class="nbull" src="${bull('welcome')}" alt=""></div><button class="btn" data-a="enter">איך מצטרפים? ›</button>`));
    if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
    onChange?.();
  }

  /* ───── הצטרפות ───── */
  const period = () => { const p = S.settings?.periods?.[0]; return p && now() < ms(p.to) ? p : null; };
  /* הרצה לבודקים היא בלי פרסים: שום מסך לא מציג פרס עד שהליגה נפתחת לכולם */
  const prizes = () => false; // YELLOW LEAGUE: אין פרסים בניחושים
  const qn = () => (S.open && !S.open.cards ? 8 : 5); // §954 המשחק שכבר פתוח נשאר עם 8
  const R = {};
  R.join = () => {
    const m = S.open || S.next, item = (i, b, s) => `<div class="step"><i>${i}</i><div><b>${b}</b><span>${s}</span></div></div>`;
    // §911 (רמי): הרשמה לליגה אחת, ובה 2 אתגרים - כשהמבחן פתוח, הפתיחה מציגה את הליגה ולא רק את הניחוש
    const lg = withQuiz();
    set(`<div class="join"><div class="jhero"><div><div class="tag" style="display:inline-block">Yellow<br>League</div>${lg ? '<h2>ליגה אחת,<br>2 אתגרים</h2><p>לפני כל משחק של מכבי: מנחשים את המשחק ועונים על חידון קצר. הרשמה אחת לשניהם.</p>' : '<h2>הניחוש<br>הצהוב</h2><p>מנחשים לפני כל משחק של מכבי, צוברים נקודות ומתחרים באוהדים אחרים.</p>'}</div><img src="${bull('welcome')}" alt=""></div>
    ${lg ? `<div class="card"><div class="h2" style="margin-bottom:2px">מה יש בליגה</div>${item(1, 'הניחוש הצהוב', `${qn()} שאלות על המשחק: תוצאה, כובשים, ${qn() === 5 ? 'כרטיסים' : 'מבשל'} ועוד. אפשר לשנות ${until(S.open)}.`)}${item(2, 'חידון המכביסטים', '5 שאלות על מכבי והיריבה, שעון לכל שאלה.')}${item(3, 'טבלאות וליגת חברים', 'נקודות בכל אתגר, וליגה עם החברים שסופרת את שניהם יחד.')}${quiz?.prizes?.() ? item(4, 'פרסים שווים', esc(quiz.prizes())) : ''}</div>` : `<div class="card"><div class="h2" style="margin-bottom:2px">איך זה עובד</div>${item(1, 'מנחשים', `${qn()} שאלות קצרות: תוצאה, כובשים, ${qn() === 5 ? 'כרטיסים' : 'מבשל'} ועוד. אפשר לשנות ${until(S.open)}.`)}${item(2, 'צוברים נקודות', 'עד 10 נקודות במשחק, ובונוס כשצודקים במשהו שמעטים ניחשו.')}${item(3, 'מטפסים בטבלה', 'מול כל הצהובים, וגם בליגה פרטית עם החברים.')}</div>`}
    ${prizes() ? `<div class="card"><div class="h2" style="margin-bottom:2px">מה אפשר לזכות</div>${item('★', 'אלוף העונה', 'כרטיס למשחק חוץ בחיפה או לדרבי')}${period() ? item('★', 'אלוף החודש הראשון', '100 ₪ לקנייה בחנות של מכבי') : ''}<p class="empty" style="margin-top:8px">הפרסים מגיל 18. משחקים מגיל 13.</p></div>` : ''}
    <div class="card"><div class="h2" style="margin-bottom:4px">חבר הזמין אותך?</div><p class="empty">אפשר להצטרף ישר לליגה שלו עם הקוד ששלח.</p><button class="btn ghost" data-a="go:code">יש לי קוד מחבר</button></div>
    <div class="stick">${member.approved === false ? `<button class="btn" disabled>אני רוצה להצטרף ›</button><small>${mem.get('invite') ? 'ההזמנה של החבר נשמרה. ' : ''}אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</small>` : `<button class="btn" data-a="go:signup">אני רוצה להצטרף ›</button>${m ? `<small>המשחק הקרוב: ${isDerby(m.opponent) ? 'הדרבי' : `מכבי נגד ${esc(m.opponent)}`}, ${when(m)}</small>` : ''}`}</div></div>`);
  };
  const suggested = () => [member.firstName, member.lastName ? member.lastName[0] + '.' : ''].filter(Boolean).join(' ').slice(0, 20);
  /* גיל: 13 ומעלה משחק, 13-17 עם אישור הורה (מסומן מראש), פרסים מגיל 18. נאכף גם בחוקים. */
  const ageOf = (b) => { const [y, m, d] = String(b || '').split('-').map(Number); if (!d) return null; const n = new Date(now()); return n.getFullYear() - y - ((n.getMonth() + 1) * 100 + n.getDate() < m * 100 + d ? 1 : 0); };
  const isoOf = (t) => { const g = t.replace(/\D/g, ''), [d, m, y] = [+g.slice(0, 2), +g.slice(2, 4), +g.slice(4, 8)], x = new Date(y, m - 1, d); return g.length === 8 && x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d && y > 1900 && x <= new Date(now()) ? `${g.slice(4, 8)}-${g.slice(2, 4)}-${g.slice(0, 2)}` : ''; };
  const birth = () => member.birthDate || isoOf(form.birth), age = () => ageOf(birth());
  const ageHtml = () => {
    const a = age(); if (a === null || a >= 18) return '';
    if (a < 13) return `<div class="info"><span><b>הניחוש הצהוב הוא מגיל 13.</b> אפשר לשחק יחד עם הורה, דרך החשבון שלו.${member.birthDate ? ' התאריך אצלנו לא נכון? אפשר לתקן אותו בפרטים האישיים.' : ''}</span></div>`;
    return `${prizes() ? '<div class="info"><span>הפרסים הם מגיל 18. עד אז משחקים ומופיעים בטבלה כרגיל.</span></div>' : ''}${member.parentOk ? '' : `<button class="ck ${form.parent ? 'on' : ''}" data-a="fpar" role="checkbox" aria-checked="${form.parent}"><i>${form.parent ? '✓' : ''}</i><span>יש לי אישור מהורה להשתתף</span></button>`}`;
  };
  const form = { push: true, ok: false, nick: null, birth: '', parent: false, quiz: true, photo: null }   // §875 אישור הורה לא מסומן מראש;
  R.signup = () => {
    const v = S.invite;
    set(`${withQuiz() ? '<div class="info" style="display:block;margin:0 0 12px"><b>הרשמה אחת ל-Yellow League.</b> ליגה אחת, ובה 2 אתגרים לפני כל משחק של מכבי: הניחוש הצהוב וחידון המכביסטים. הטבלאות, הליגות עם החברים והתזכורות – לשניהם יחד.</div>' : ''}${v ? `<div class="info" style="margin:0 0 12px"><b>${esc(v.manager)} מחכה לך ב"${esc(v.name)}". נכנסים לשם מיד אחרי ההצטרפות.</b></div>` : ''}
    <div class="card" style="margin-top:0">${yl ? `<div class="sgp"><label><span class="avt huge ${form.photo ? '' : 'ed'}">${form.photo ? `<img src="${form.photo}" alt="">` : `<b>${esc(initials(form.nick ?? suggested()))}</b>`}</span><span class="tx"><b>${form.photo ? 'להחליף תמונה' : 'להוסיף תמונה'}</b><small>לא חובה. מופיעה ליד השם שלך בטבלאות, וכל המשתתפים רואים אותה.</small></span><input type="file" id="sgf" accept="image/*" aria-label="תמונה"></label>${form.photo ? '<button class="lk" data-a="fphdel">בלי תמונה</button>' : ''}</div>` : ''}<div class="fld" ${yl ? '' : 'style="margin-top:0"'}><label for="nick">השם שלך בטבלאות</label><input type="text" id="nick" value="${esc(form.nick ?? suggested())}" maxlength="20" autocomplete="off"><small>ככה החברים יזהו אותך. אפשר לשנות אחר כך.</small></div>${member.birthDate ? '' : `<div class="fld"><label for="bd">תאריך לידה</label><input type="text" id="bd" value="${esc(form.birth)}" placeholder="DD/MM/YYYY" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="off" style="text-align:center"><small>נשמר בפרטים האישיים שלך, ולא מוצג לאחרים.</small></div>`}</div>
    <div id="age">${ageHtml()}</div>
    <button class="tg" data-a="fpush" role="switch" aria-checked="${form.push}"><div><b>תזכורת לפני כל משחק</b><span>פוש אחד לפני כל משחק, על מה שעוד חסר לך. בנפרד מההודעות הרגילות.</span></div><i class="sw ${form.push ? 'on' : ''}"></i></button>
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="ck ${form.ok ? 'on' : ''}" data-a="fok" role="checkbox" aria-checked="${form.ok}" style="width:auto"><i>${form.ok ? '✓' : ''}</i><span>${withQuiz() ? 'קראתי ואני מסכים לתקנון של Yellow League' : 'קראתי ואני מסכים'}</span></button>${withQuiz() ? '' : '<button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button>'}</div>${withQuiz() ? '<p class="note" style="margin-top:0">בליגה 2 אתגרים, ולכל אחד כללים משלו: <button data-a="sheet:terms" style="text-decoration:underline;min-height:40px">הניחוש הצהוב</button> · <button data-a="sheet:qterms" style="text-decoration:underline;min-height:40px">חידון המכביסטים</button></p>' : ''}
    <div class="err" id="err"></div><button class="btn" data-a="signup">${withQuiz() ? 'להצטרף ל-Yellow League' : 'להצטרף לניחוש הצהוב'}</button>`);
  };

  /* ───── בית הליגה ───── */
  function tick() {
    const o = S.open; if (!o) return;
    const left = ms(o.lockAt) - now();
    if (left <= 3000 && saver?.s.dirty) saver.s.flush(); // שינוי של הרגע האחרון לא מחכה לשקט
    if (left <= 0) {
      Object.assign(S, { last: o, lastPred: S.pred, lastRes: null, score: null, open: null });
      if (cur().id === 'predict') { toast('הניחושים ננעלו', 3000); go('league', {}, true); } else if (cur().id === 'league') show(true);
      drawCard(); load().then(drawCard).catch(() => {}); return;
    }
    const el = $('#cd'), cap = $('#cdcap'); if (!el) return;
    // §886 (רמי: "להוריד את הדקות"): שעון רק ב-24 השעות האחרונות, עם שניות. לפני כן - רק פרטי המשחק
    const on = left < 864e5; el.style.display = on ? '' : 'none'; if (cap) cap.style.display = on ? '' : 'none'; if (!on) return;
    el.innerHTML = [[36e5, 24, 'שעות'], [6e4, 60, 'דק׳'], [1e3, 60, 'שנ׳']].map(([u, mod, l]) => `<div><b>${String(Math.floor(left / u) % mod).padStart(2, '0')}</b><span>${l}</span></div>`).join('');
  }
  function lgRow(l) {
    const rows = (l.snap?.members || []).filter((x) => l.memberUids.includes(x.uid)), mine = rows.find((x) => x.uid === uid), n = l.memberUids.length;
    const my = mine?.total || 0, top = Math.max(0, ...rows.filter((x) => x.uid !== uid).map((x) => x.total)), any = rows.some((x) => x.played);
    const t = n === 1 ? 'רק אתה בינתיים · הזמן חברים' : `${people(n)} · ${!any ? 'מתחיל מהמשחק הבא' : my > top ? `מוביל ב-${P(my - top)}` : my === top ? 'שווה לראשון' : `${points(top - my)} מהראשון`}`;
    return `<button class="lg" data-a="group:${l.id}"><i class="rk" style="font-style:normal">${mine && any && n > 1 ? rankTxt(mine) : '-'}</i><div><b>${esc(l.name)}</b><span>${t}</span></div>${any ? delta(mine?.change) : ''}</button>`;
  }
  // §918: הרשימה מהפעם הקודמת מוצגת מיד (לתצוגה בלבד), והחדשה מחליפה אותה כשהיא מגיעה
  const lgSaved = () => (mem.get('lgs') || []).filter((l) => l?.id && l.memberUids && S.profile.leagueIds?.includes(l.id));
  const leaguesHtml = () => (S.leagues || lgSaved()).map(lgRow).join('') || '<p class="empty">עוד אין לך ליגת חברים. אפשר לפתוח אחת, או להצטרף לליגה של חבר.</p>';
  R.league = () => {
    const me = S.me, l = S.last, per = period(), mp = per && me?.periods?.[per.id], unseen = phase() === 'result';
    set(`${arenaNow(true)}
    ${unseen ? `<div class="card">${row(ICO.check, 'הסיכום מוכן', `${esc(label(l.opponent))} · ${P(S.score.total)} נק'`)}<button class="btn" data-a="reveal:${l.id}">לסיכום המשחק ›</button></div>` : ''}${l?.status === 'void' && S.lastPred ? `<div class="info">${ICO.info}<span>${esc(gameOf(l.opponent))} לא נספר, ואף אחד לא מקבל עליו נקודות.</span></div>` : ''}
    <div class="card"><div class="h2">העונה שלי<button data-a="go:table">לטבלה המלאה</button></div>${!me?.pos ? `<p class="empty">עוד אין ניקוד. הנקודות והמקום הראשונים שלך יופיעו ${S.open ? `אחרי ${esc(gameOf(S.open.opponent))}` : phase() === 'locked' ? `כשהתוצאה ${esc(against(l.opponent))} תאושר` : 'אחרי המשחק הראשון שתנחש'}.</p>` : `<div class="trio"><div><b>${rankTxt(me)}</b><span>מקום ${delta(me.change)}</span></div><div><b>${P(me.total)}</b><span>נקודות בעונה</span></div><div><b>${me.last ? P(me.last.total) : '-'}</b><span>במשחק האחרון</span></div></div>${S.score && !unseen ? `<button class="btn ghost" data-a="reveal:${l.id}">${isDerby(l.opponent) ? 'סיכום הדרבי' : `הסיכום מול ${esc(l.opponent)}`}</button>` : ''}`}</div>
    <div class="card"><div class="h2">הליגות שלי</div><div id="lgs">${S.leagues || lgSaved().length ? leaguesHtml() : `<p class="empty">${S.profile.leagueIds?.length ? 'טוען...' : 'עוד אין לך ליגת חברים. אפשר לפתוח אחת, או להצטרף לליגה של חבר.'}</p>`}</div><div class="two"><button class="btn" data-a="go:code">הצטרפות לקבוצה</button><button class="btn ghost" data-a="go:create">+ ליגה חדשה</button></div></div>
    ${prizes() ? `<div class="card"><div class="h2">הפרסים<button data-a="sheet:prizes">פרטים</button></div><div class="prize">${CUP}<div><b>אלוף העונה</b><span>כרטיס למשחק חוץ בחיפה או לדרבי</span></div></div>${per ? `<div class="prize">${GIFT}<div><b>אלוף החודש הראשון</b><span>100 ₪ בחנות של מכבי${mp?.pos ? ` · אתה כרגע במקום ${mp.pos}` : ''}</span></div></div>` : ''}</div>` : ''}
    <div class="links"><button data-a="go:table">טבלה כללית</button><button data-a="sheet:rules">חוקים וניקוד</button><button data-a="go:names">השם שלי</button><button data-a="sheet:me">התראות</button></div>`);
    tick(); loadLeagues();
    if (cur().p?.lg) requestAnimationFrame(() => $('#lgs')?.closest('.card')?.scrollIntoView({ block: 'start' }));
  };
  let lgAt = 0, lgBad = false;
  const lgView = () => { const saved = mem.get('lgpos') || {}, list = S.leagues || lgSaved(), ids = S.profile?.leagueIds || []; return { loading: !S.leagues && ids.length > 0, failed: lgBad, list: list.map((l) => ({ id: l.id, name: l.name, photo: l.photo || null, n: l.memberUids.length, ...(S.lq?.[l.id] ? { ...lgPos(l), ch: FR.champLine(l) } : l.memberUids.length > 1 ? saved[l.id] : null) })) }; };
  function lgPos(l) {
    const v = (u) => FR.pred(l, u) + (S.lq[l.id]?.[u]?.total || 0) * 10, all = l.memberUids.map(v);
    return l.memberUids.length < 2 || !all.some((x) => x > 0) ? null : { pos: FR.order(l, l.memberUids, v).indexOf(uid) + 1, shared: false }; // §969 מקום משלו, כמו בטבלה של הליגה
  }
  // §932 (רמי 20.12): הפס הכחול בסיכום של המשחק האחרון - "ספוילר" למה שמחכה בליגה. אלוף המחזור בליגת חברים; אחרת המקום שלי והשינוי. pre = 'p:' כשהוא מוצג ב-yl.js (תוצאות החידון)
  function spoil(mid, pre = '') {
    if (!yl || !mid || S.last?.id !== mid || S.last.status !== 'published') return '';
    const cs = (S.leagues || []).map((l) => [l, FR.champ(l)]).filter(([, x]) => x?.id === mid), [l, x] = cs.find((c) => c[1].me) || cs[0] || [];
    const me = S.me?.last?.matchId === mid && S.me.pos ? S.me : null, all = me && !pre ? `מקום ${rankTxt(me)} בטבלת הניחוש${delta(me.change)}` : '', to = `data-a="${pre}${l ? `group:${l.id}` : 'go:table'}"`;
    if (x?.me) return `<button class="spl win" ${to}>${CUP}<div><small>${x.win.length > 1 ? 'אלופי המחזור' : 'אלוף המחזור'} בליגת "<bdi>${esc(l.name)}</bdi>"</small><b>המחזור הזה שלך!</b><p>${P(x.pts)} נקודות בשני האתגרים${all ? `<br>${all}` : ''}</p></div><i aria-hidden="true">‹</i></button>`;
    const g = l && lgPos(l);
    if (!me && !g) return '';
    if (pre && !g) return ''; // בתוצאות החידון המקום הכללי כבר מופיע בכרטיס
    return `<button class="spl" ${to}><em>${g && (pre || !me) ? g.pos : own(me).pos}</em><div>${me && !pre ? `<small>המקום שלך בטבלת הניחוש</small><b>${me.change ? `${me.change > 0 ? 'עלית' : 'ירדת'} ${Math.abs(me.change) === 1 ? 'מקום אחד' : `${Math.abs(me.change)} מקומות`}` : 'בלי שינוי מהמחזור הקודם'}</b>${g ? `<p>מקום ${g.pos} בליגת "<bdi>${esc(l.name)}</bdi>"<br>${FR.champLine(l)}</p>` : '<p>לטבלה המלאה</p>'}` : `<small>המקום שלך בליגת "<bdi>${esc(l.name)}</bdi>"</small><b>${FR.champLine(l)}</b>`}</div><i aria-hidden="true">‹</i></button>`;
  }
  // הניקוד של החידון בליגות שמוצגות (עד 4), פעם אחת בכל פתיחה. גם הטבלה עצמה נפתחת אחר כך בלי המתנה
  // §964 - נקרא פעמיים כמעט באותו רגע (שתי טעינות של הליגות) ושלח כל בקשה פעמיים, ליגה אחרי ליגה. עכשיו: קריאה אחת בכל רגע, והליגות במקביל
  let lgQ = null;
  const lgQuiz = () => (lgQ ||= (async () => {
    await Promise.all((S.leagues || []).slice(0, 4).filter((l) => !S.lq?.[l.id] && l.memberUids.length >= 2).map((l) => FR.rows(l.id).catch(() => {})));
    mem.set('lgpos', Object.fromEntries((S.leagues || []).filter((l) => S.lq?.[l.id]).map((l) => [l.id, { ...lgPos(l), ch: FR.champLine(l) }])));
  })().finally(() => { lgQ = null; }));
  async function loadLeagues() {
    try { S.leagues = await pc.myLeagues(S.profile.leagueIds); lgBad = false; lgAt = Date.now(); if (yl) { onChange?.(); lgQuiz().then(() => onChange?.()); } mem.set('lgs', S.leagues.map((l) => ({ id: l.id, name: l.name, photo: l.photo || null, memberUids: l.memberUids, snap: l.snap && { members: (l.snap.members || []).map(({ uid: u, pos, shared, total, change, played }) => ({ uid: u, pos, shared, total, change, played })) } }))); const el = $('#lgs'); if (el) el.innerHTML = leaguesHtml(); }
    catch { lgBad = true; onChange?.(); const el = $('#lgs'); if (el && !S.leagues && !lgSaved().length) el.innerHTML = '<p class="empty">הליגות לא נטענו. אפשר לנסות שוב בכניסה הבאה.</p>'; }
  }

  /* ───── הניחוש ───── */
  // one = עריכה של שאלה אחת מהסיכום. owed = מה שהיה מלא לפני העריכה: אם השינוי רוקן אותו (תוצאה חדשה = כובשים חדשים), משלימים רק אותו
  let qi = 0, sum = false, one = null;
  const owedNext = () => qs(S.open).find((k) => (one.owed.has(k) || (k === 'ycp' && one.owed.has('scorers')) || (k === 'scorers' && one.owed.has('ycp'))) && !has(k));
  const pubGuess = (m) => ms(m?.openedAt) >= GUESS_PUBLIC_FROM;
  R.predict = ({ fresh } = {}) => {
    const m = S.open; if (!m || S.profile.disqualified) { go('league', {}, true); return; }
    const L = qs(m);
    if (fresh) { const i = L.findIndex((k) => !has(k)); one = null; sum = i < 0; qi = Math.max(0, i); cur().p = {}; }
    const asked = L.filter((k) => !fixed(k)), bar = (head, pts, c) => `<div class="qtop"><span>${head}</span><span>${pts}</span></div><div class="prog">${asked.map((k, i) => `<i class="${i === c ? 'c' : has(k) ? 'f' : ''}"></i>`).join('')}</div>`;
    if (sum) {
      // §916 (רמי: "הכל במסך אחד"): ריבועים בשתי עמודות, כותרת משחק בשורה אחת, והכפתור צף בתחתית - בלי לגלול
      const nx = toQuiz(); if (nx) ylMark('next_show');
      let no = 0; set(`${bar('סיכום', `${done()} מתוך ${asked.length}`, -1)}<div class="qbody sumv"><div class="mhead sm"><b>${versus(m)}</b><span>${when(m)}</span></div><div class="sumg">${L.map((k, i) => { const v = said(k, toPredDoc(ans), m), f = fixed(k), el = f ? 'div' : 'button'; return `<${el} class="sumt${f ? ' fx' : ''}"${f ? '' : ` data-a="edit:${i}" aria-label="${esc(short(k, m))}: ${esc(v || 'לא מולא')}. לשנות"`}><span class="l"><i>${f ? '·' : ++no}</i>${esc(short(k, m))}</span><b class="${v ? '' : 'e'}">${esc(v || 'לא מולא')}</b>${f ? '<small>לפי התוצאה שניחשת</small>' : `<em aria-hidden="true">${ICO.pen}</em>`}</${el}>`; }).join('')}</div>${zeroNote()}</div>
      <div class="sumf">${nx ? '<div class="sumnx" id="nxs" role="status"></div><button class="btn" data-a="send:quiz">ממשיכים לחידון ›</button><button class="sumd" data-a="send:later">סיימתי, אחר כך</button>' : `<button class="btn" data-a="send">${done() ? 'סיימתי' : 'לניחוש הצהוב'}</button>`}<div class="sumi">${ICO.lock}לוחצים על ריבוע כדי לשנות. אפשר ${until(S.open)}</div>${yl && S.profile?.leagueIds?.length && ms(S.open?.openedAt) >= GUESS_FRIENDS_FROM ? '<div class="sumi">החברים בליגות שלך רואים את התוצאה והכובשים שניחשת</div>' : ''}${pubGuess(S.open) ? '<div class="sumi">אחרי המשחק, התוצאה שניחשת תופיע בטבלאות ליד השם שלך</div>' : ''}</div><div class="sv" id="sv"></div>`);
      showSave(); return;
    }
    const k = L[qi];
    let h = `<div class="qbody">${one?.chain ? '<div class="auto" style="margin:0 0 12px">התוצאה השתנתה, אז צריך לענות שוב גם כאן.</div>' : ''}<div class="qt">${esc(title(k, m))}</div>`;
    if (k === 'dir') {
      h += `${m.cards && m.bonusQ && !(m.voided || []).includes('bonusQ') ? '<div class="auto" style="margin:0 0 12px">יש שאלת בונוס במחזור הזה. אפשר להגיע ל-12 נקודות.</div>' : ''}<div class="qs">${m.cards ? '2 נקודות' : 'נקודה אחת'} על כיוון נכון. מתעדכן לבד לפי התוצאה המדויקת.</div>${[['W', 'מכבי', MAC('')], ['D', 'תיקו', ''], ['L', m.opponent, '']].map(([v, l, j]) => `<button class="opt ${ans.dir === v ? 'on' : ''}" aria-pressed="${ans.dir === v}" data-a="dir:${v}">${j}${esc(l)}</button>`).join('')}`;
    } else if (k === 'exact' || k === 'ht') {
      const a = k === 'ht' ? ans.ht || {} : ans, st = (s, l) => `<div class="stp"><button data-a="st:${s}+" aria-label="עוד שער ל${esc(l)}" ${a[s] >= 9 ? 'aria-disabled="true"' : ''}>+</button><button data-a="st:${s}-" aria-label="פחות שער ל${esc(l)}" ${!a[s] ? 'aria-disabled="true"' : ''}>−</button></div>`; // §870: כבוי ב-0/9
      h += `<div class="qs">${k === 'ht' ? 'התוצאה בהפסקה. נקודה אחת על תוצאה מדויקת.' : `${m.cards ? '3 נקודות, בנוסף ל-2 של הכיוון' : '2.5 נקודות, בנוסף לנקודה של הכיוון'}. 90 דקות כולל תוספת.`}</div><div class="jers"><div class="jer"><div id="jm">${MAC(a.m ?? '-')}</div><div class="nm">מכבי</div>${st('m', 'מכבי')}</div><div class="colon">:</div><div class="jer"><div id="jo"><div class="tile">${a.o ?? '-'}</div></div><div class="nm">${esc(m.opponent)}</div>${st('o', m.opponent)}</div></div>`;
      // §885: cs חסר (ניחוש ישן / חלקי) נגזר מהתוצאה; בלי ערך - בלי "שער נקי" (אף פעם לא null על המסך)
      if (k === 'exact' && has('exact')) h += `<div class="auto">הכיוון עודכן: ${esc(dirName(ans.dir, m))}${((c) => (c && !m.cards ? ` · שער נקי: ${c}` : ''))(yn(ans.cs ?? (ans.o != null ? (ans.o === 0 ? 'Y' : 'N') : null)))}${ans.m ? '' : m.cards ? '<br>בלי שערים של מכבי אין כובש. במקום זה נשאל איזה שחקן של מכבי יקבל כרטיס צהוב.' : `<br>בלי שערים של מכבי אין כובש, מבשל או מחליף שכובש${ans.o ? '' : ', וגם המחצית 0:0'}. נדלג על השאלות האלה, והנקודות עליהן נשארות.`}</div>`;
      if (k === 'ht' && has('exact') && ((a.m ?? 0) > ans.m || (a.o ?? 0) > ans.o)) h += `<div class="auto">במחצית יש יותר שערים מבתוצאה הסופית שניחשת (${ans.m}:${ans.o}). כדאי לבדוק.</div>`;
    } else if (k === 'scorers') {
      if (!has('exact')) h += `<div class="qs">מספר הכובשים נקבע לפי מספר השערים של מכבי.</div><div class="auto">קודם צריך לנחש תוצאה מדויקת.</div><button class="btn ghost" data-a="edit:${L.indexOf('exact')}">לתוצאה המדויקת</button>`;
      else h += `<div class="qs">כובש לכל שער שניחשת. אפשר לבחור שחקן כמה פעמים. הסדר לא משנה.</div><div class="slots">${Array.from({ length: ans.m }, (_, i) => (ans.scorers[i] ? `<span class="slot f">${esc(who(ans.scorers[i]))}<button data-a="unpick:${i}" aria-label="להסיר את ${esc(who(ans.scorers[i]))}">×</button></span>` : `<span class="slot">שער ${i + 1}</span>`)).join('')}</div>${SEARCH}`;
    } else if (k === 'ast' || k === 'sub1' || k === 'ycp') {
      h += `<div class="qs">${k === 'ast' ? '0.8 נקודות אם השחקן שבחרת בישל לפחות שער אחד.' : k === 'ycp' ? '2.5 נקודות אם השחקן שבחרת יקבל כרטיס צהוב ב-90 הדקות.' : `${m.cards ? '1.5' : '0.8'} נקודות. חילוף כפול - שניהם נחשבים.`}</div>${SEARCH}`;
    } else if (k === 'yc') {
      h += `<div class="qs">נקודה אחת. רק כרטיסים לשחקנים, ב-90 הדקות.</div><div>${cardOps(k, m).map(([v, l], i) => `<button class="opt ${ans[k] === v ? 'on' : ''}" aria-pressed="${ans[k] === v}" data-a="cdp:${i}">${esc(l)}</button>`).join('')}</div>`;
    } else if (k === 'bonusQ' && isAdd(m)) {
      h += `<div class="qs">המספר שהשופט יכריז. ${near(m, 2)}</div><div class="brd"><div class="brdf"><span class="brdt">תוספת זמן</span><b id="bn" aria-live="polite">${ans.bonusQ ? `+${ans.bonusQ}` : '?'}</b><span class="brdt">דקות</span></div><div class="stp"><button data-a="num:+" aria-label="עוד דקה" ${+ans.bonusQ >= 30 ? 'aria-disabled="true"' : ''}>+</button><button data-a="num:-" aria-label="פחות דקה" ${!ans.bonusQ ? 'aria-disabled="true"' : ''}>−</button></div></div>`; // §945 (רמי): לוח כמו במגרש, לא רשת מספרים
    } else if (k === 'bonusQ' && isMin(m)) {
      h += `<div class="qs">כותבים דקה בין 1 ל-90. תוספת זמן נחשבת 45 או 90. ${near(m, 5)}</div><div class="min"><input id="mn" type="text" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="דקה" aria-label="דקה, בין 1 ל-90" value="${esc(ans.bonusQ || '')}"></div><div class="err" id="err" style="text-align:center"></div>`;
    } else {
      const ops = k === 'bonusQ' ? m.bonusQ.options.map((v) => [v, v]) : [['Y', 'כן'], ['N', 'לא']], small = ops.length === 2 && ops.every((x) => x[1].length < 7);
      h += `<div class="qs">${{ cs: 'שער עצמי של מכבי נחשב ספיגה.', subsc: 'שער עצמי של היריבה לא נחשב.', bonusQ: m.cards ? '2 נקודות, מעל ה-10 הרגילות.' : 'שאלה מיוחדת למשחק הזה, מעבר ל-10 הרגילות.' }[k]}</div><div class="${small ? 'yn' : ''}">${ops.map(([v, l], i) => `<button class="opt ${ans[k] === v ? 'on' : ''}" aria-pressed="${ans[k] === v}" data-a="pick1:${i}">${esc(l)}</button>`).join('')}</div>`;
    }
    const at = asked.indexOf(k), last = one ? !owedNext() : at === asked.length - 1;
    set(`${bar(one ? 'שינוי תשובה' : `שאלה ${at + 1} מתוך ${asked.length}`, (m.cards ? PTS5 : PTS)[k], at)}${h}</div><div class="nav">${one ? '' : `<button class="btn ghost" data-a="prevq" ${at ? '' : 'disabled'}>הקודמת</button>`}<button class="btn" data-a="nextq">${last ? 'לסיכום' : 'הבאה ›'}</button></div><div class="sv" id="sv"></div>`);
    if ($('#pl')) players('');
    showSave();
  };
  const plain = (s) => s.replace(/['"׳״\s]/g, '').replace(/[ךםןףץ]/g, (c) => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
  function players(q) {
    const k = qs(S.open)[qi], hit = (s) => plain(s).includes(plain(q));
    const found = [...((k === 'ast' || k === 'ycp') && !q ? [NONE] : []), ...[...S.open.squad].reverse().filter(hit), /* הסגל רשום משוער לחלוץ; כאן ההתקפה קודם */ ...(k === 'scorers' && hit(who(OG)) ? [OG] : [])];
    $('#pl').innerHTML = found.map((p) => { const on = k !== 'scorers' && ans[k] === p; return `<button class="pl ${on ? 'on' : ''}" data-a="pl:${esc(p)}">${p === NONE || p === OG ? '' : MAC('')}<span>${p === NONE ? (k === 'ycp' ? 'אף שחקן של מכבי לא יקבל' : 'אף אחד לא יבשל') : esc(who(p))}</span>${k === 'scorers' ? '<b>+</b>' : '<i class="rd"></i>'}</button>`; }).join('') || '<p class="note">לא נמצא שחקן בשם הזה</p>';
  }
  function setExact(m, o) { ans.m = m; ans.o = o; ans.dir = dirOf(m, o); ans.cs = o === 0 ? 'Y' : 'N'; }
  const draw = () => R.predict();
  function step(d) {
    const L = qs(S.open);
    if (one) { const k = owedNext(); if (k) { one.owed.delete(k); if (k === 'ycp' || k === 'scorers') { one.owed.delete('ycp'); one.owed.delete('scorers'); } one.chain = true; qi = L.indexOf(k); } else { one = null; sum = true; } }
    else { let i = qi + d; while (L[i] && fixed(L[i])) i += d; if (i >= L.length) sum = true; else qi = Math.max(0, i); }
    draw(); $('#app').scrollTop = 0; }
  function autoNext(k) { setTimeout(() => { if (cur().id === 'predict' && S.open && !sum && qs(S.open)[qi] === k) step(1); }, 260); }

  /* ───── סיכום משחק ───── */
  // §979: השורות ומד "מה הצהובים חשבו" משותפים למסך הזה ולסיכום המחזור האחד ב-Yellow League (roundPart)
  const crowdMeter = (cr, dir) => `<div class="meter">${[['ניצחון', 'W'], ['תיקו', 'D'], ['הפסד', 'L']].map(([l, d]) => `<div class="mrow ${d === dir ? 'me' : ''}"><span>${l}</span><div class="tr"><i data-w="${cr.dir[d]}"></i></div><b>${cr.dir[d]}%</b></div>`).join('')}</div>${cr.exact?.length ? `<p class="empty" style="margin-top:8px">התוצאות הכי נפוצות: ${cr.exact.map((x) => `${x.v.replace('-', ':')} (${x.pct}%)`).join(', ')}</p>` : ''}`;
  const scoreRows = (m, sc, res, pred, anim, from = 0, to) => sc.rows.slice(from, to).map((x, j) => {
    const i = from + j, fact = res ? ` · בפועל ${real(x.q, res, m)}` : '';
    const why = x.voided ? 'השאלה בוטלה לכולם ולא נספרת' : `${x.answered && said(x.q, pred, m) ? `ניחשת ${said(x.q, pred, m)}` : 'לא ענית'}${fact}${x.bonus ? `. רק ${x.sharePct}% צדקו` : ''}`;
    return `<div class="qr" style="animation-delay:${anim ? 0.9 + i * 0.08 : 0}s"><span class="mk ${x.voided ? '' : x.full ? 'ok' : x.got ? 'half' : ''}">${x.voided ? '-' : x.full ? '✓' : x.got ? '½' : '0'}</span><div><b>${esc(short(x.q, m))}</b><span>${esc(why)}</span></div>${x.voided ? '' : `<em>${P(x.got)}${x.bonus ? ` +${P(x.bonus)}` : ''} <small>/ ${P(x.max)}</small></em>`}</div>`;
  }).join('');
  // §979 סיכום המחזור האחד: מה שמסך הסיכום מראה, בלי המסגרת. null = אין מה להראות (המשחק עוד לא ננעל / הניחוש כבוי). הכניסה מסמנת את הסיכום כנצפה, כמו המסך המלא
  async function roundPart(id) {
    await ready; if (!S.on) return null;
    const m = [S.last, S.open].find((x) => x?.id === id) || await pc.match(id).catch(() => null);
    if (!m || m.status === 'draft' || (m.status === 'open' && ms(m.lockAt) > now())) return null;
    const [r, pred] = await Promise.all([pc.matchResults(id), pc.myPrediction(id)]);
    const voided = m.status === 'void', sc = voided ? null : r.score, res = r.result;
    if (sc && id === S.last?.id) { mem.set('seen', id); drawCard(); }
    const mine = S.me?.last?.matchId === id;
    return { m, res: voided ? null : res, voided, joined: joined(), pred: !!pred, total: sc ? P(sc.total) : null, base: sc ? P(sc.base) : null, bonus: sc ? P(sc.bonus) : null, avg: r.crowd?.avg != null ? P(r.crowd.avg) : null,
      rows: sc ? scoreRows(m, sc, res, pred, false, 0, 4) : '', more: sc ? scoreRows(m, sc, res, pred, false, 4) : '', nMore: sc ? Math.max(0, sc.rows.length - 4) : 0,
      meter: r.crowd && !voided ? crowdMeter(r.crowd, res ? dirOf(res.m, res.o) : null) : '', season: S.me?.pos != null || S.me?.place != null ? S.me : null, change: mine ? S.me.change || 0 : 0, up: (mine && S.me.change > 0) || (sc && r.crowd?.avg != null && sc.total > r.crowd.avg) };
  }
  R.reveal = async ({ id }, alive) => {
    set('<p class="load">טוען את הסיכום...</p>');
    const m = [S.last, S.open].find((x) => x?.id === id) || await pc.match(id);
    if (!alive()) return;
    if (!m || m.status === 'draft' || (m.status === 'open' && ms(m.lockAt) > now())) { go('league', {}, true); return; }
    const [r, pred] = await Promise.all([pc.matchResults(id), pc.myPrediction(id)]);
    if (!alive()) return;
    const sc = r.score, res = r.result, cr = r.crowd, voided = m.status === 'void';
    // §970 (רמי: "נראה 1-0 לחיפלה"): בין שמות הקבוצות כל מספר ליד הקבוצה שלו - &rlm; שובר את רצף הספרות, אחרת 1:0 מתהפך ויוצא ליד היריבה
    const head = `<div class="mhead"><b>${res && !voided ? `מכבי ${res.m}&rlm; : &rlm;${res.o} <i>${esc(m.opponent)}</i>` : versus(m)}</b><span>${esc(m.competition)}${res?.ht && !voided ? ` · מחצית ${res.ht.m}:${res.ht.o}` : ` · ${when(m)}`}</span></div>`;
    // §932 (רמי): מי שנכנס לראות תוצאות ממשיך לאתגר הבא. פס קבוע למטה, רק כשנשאר לו משהו פתוח
    const bar = yl && quiz ? nextBar(quiz.duo?.(), 'p', { p: 'go:predict', q: 'qplay' }, esc) : '';
    const next = bar || (!yl || !quiz) && S.open && S.open.id !== id ? bar || `<button class="btn" data-a="go:predict">לנחש את ${esc(gameOf(S.open.opponent))}</button>` : `<button class="btn ghost" data-a="go:league">${yl ? 'חזרה ל-Yellow League' : 'לניחוש הצהוב'}</button>`;
    const dir = res ? dirOf(res.m, res.o) : null;
    const meter = !cr ? '' : `<div class="card"><div class="h2">מה הצהובים חשבו</div>${crowdMeter(cr, dir)}</div>`;
    if (!sc || voided) {
      set(`${head}<div class="card">${voided ? row(ICO.info, 'המשחק לא נספר', 'אף אחד לא מקבל עליו נקודות') : pred ? row(ICO.lock, 'הניחושים ננעלו', 'הניקוד יופיע כאן כשהתוצאה תאושר') : `<div class="prow"><img class="ebull" style="margin:0" src="${bull('encourage')}" alt=""><div class="ptxt"><b>לא ניחשת במשחק הזה</b><span>קורה לכולם.${S.open || S.next ? ' הבא כבר מחכה.' : ''}</span></div></div>`}</div>
      ${pred ? `<div class="card"><div class="h2">הניחוש שלך</div>${qs(m, pred).map((k) => `<div class="qr" style="opacity:1;animation:none"><div><b>${esc(short(k, m))}</b></div><span>${esc(said(k, pred, m) || 'לא מולא')}</span></div>`).join('')}</div>` : ''}${voided ? '' : meter}${next}`);
    } else {
      const anim = !seen(id) && id === S.last?.id, mine = S.me?.last?.matchId === id && S.me.pos, ch = mine ? S.me.change || 0 : 0, party = ch > 0 || (cr?.avg != null && sc.total > cr.avg);
      const rows = scoreRows(m, sc, res, pred, anim);
      set(`${head}<div class="card rev ${party ? '' : 'nob'}"><div class="rvg"><div><div class="lbl">צברת במשחק הזה</div><div class="big" id="bigN">${anim ? 0 : P(sc.total)}</div><div class="lbl">בסיס ${P(sc.base)} · בונוס נדירות ${P(sc.bonus)}</div>${mine && !yl ? `<div class="rankline">מקום <b id="rkN">${anim ? own(S.me).pos + ch : own(S.me).pos}</b> ${delta(ch)}</div>` : ''}${cr?.avg != null ? `<div class="avg">ממוצע המשחק: ${P(cr.avg)} נק'</div>` : ''}</div>${party ? `<img class="rbull" src="${bull('celebrate')}" alt="" ${anim ? '' : 'style="animation:none"'}>` : ''}</div></div>
      <div id="spl">${spoil(id)}</div>${sc.updated ? `<div class="info">${ICO.info}<span>הניקוד עודכן בעקבות תיקון רשמי. לפני התיקון היה ${P(sc.updated.from)}.</span></div>` : ''}<div class="card"><div class="h2">שאלה אחרי שאלה</div>${rows}</div>${meter}${next}`);
      if (id === S.last?.id) { mem.set('seen', id); drawCard(); }
      if (yl && S.profile?.leagueIds?.length && !S.leagues?.every((l) => S.lq?.[l.id])) (S.leagues ? lgQuiz() : loadLeagues().then(() => lgQuiz())).then(() => { const el = alive() && $('#spl'); if (el) el.innerHTML = spoil(id); }).catch(() => {}); // נכנסו ישר לסיכום לפני שהליגות נטענו
      if (anim) { countUp($('#bigN'), 0, sc.total, 900, true); if (ch && !yl) setTimeout(() => alive() && countUp($('#rkN'), own(S.me).pos + ch, own(S.me).pos, 300), 900); if (party) { setTimeout(() => alive() && confetti(), 350); window.YZFeel?.good(3500); } }
    }
    requestAnimationFrame(() => requestAnimationFrame(() => A.r.querySelectorAll('.meter i').forEach((i) => { i.style.width = i.dataset.w + '%'; })));
  };

  /* ───── דיווח על שם ─────
     לחיצה על שם של אוהד אחר בכל מקום שרואים אותו. למי מדווחים נשמר כאן ולא בכפתור, כי שם יכול להכיל כל תו */
  let rep = [], repNow = null;
  const nm = (name, body, photo) => { if (!name || name === 'אוהד') return `<bdi>${esc(name)}</bdi>`; rep.push({ name, body, photo }); return `<button class="nm" data-a="sheet:report:${rep.length - 1}" aria-label="${esc(name)}, לדווח על השם"><bdi>${esc(name)}</bdi></button>`; };
  const REPORT_TIP = 'ראית שם או תמונה פוגעניים? לוחצים על השם ומדווחים לנו.';

  /* ───── טבלה ───── */
  R.table = async ({ t = 'season' }, alive) => {
    const per = S.settings.periods?.[0], month = t === 'month', tabs = per ? `<div class="tabs"><button class="${month ? '' : 'on'}" data-a="tab:season">עונה</button><button class="${month ? 'on' : ''}" data-a="tab:month">${esc(per.label || 'חודש')}</button></div>` : '';
    set(tabs + '<p class="load">טוען...</p>');
    const h = await tableBody(t); if (alive()) set(tabs + h);
  };
  const meAv = () => av(S.profile.nickname, S.profile.photo, { cls: 'ed', act: 'sheet:photo:me', label: 'להחליף את התמונה שלי' }); // §923
  // §925: מה כולם ניחשו, מעל הטבלה של המחזור. פחות מ-5 משתתפים - לא אומר כלום
  function crowdLine(c) {
    if (!c?.dir || c.count < 5) return '';
    const [d, n] = Object.entries(c.dir).sort((a, b) => b[1] - a[1])[0], ex = (c.exact || []).filter((x) => x.pct === c.exact[0].pct && x.pct > 0).map((x) => x.v.replace('-', ':'));
    return `<div class="card crw"><b>${n}% ניחשו ${{ W: 'ניצחון של מכבי', D: 'תיקו', L: 'הפסד' }[d]}</b>${ex.length === 1 ? `<span>התוצאה הכי נפוצה: ${ex[0]}</span>` : ex.length ? `<span>התוצאות הכי נפוצות: ${ex.join(', ')}</span>` : ''}</div>`;
  }
  const gs = (r) => (guessText(r?.g) ? `<small>${guessText(r.g)}</small>` : '');
  async function tableBody(t, rid, insP) {
    const per = S.settings.periods?.[0], rnd = t === 'round', month = t === 'month' || rnd; // month = בלי חץ שינוי מקום
    if (rnd && !rid) return '<div class="card"><p class="empty">הטבלה של המחזור תופיע אחרי שהתוצאות של המשחק הראשון יפורסמו.</p></div>';
    const sid = S.settings.seasonId, [s, doc, ins] = await Promise.all([rnd ? pc.matchTable(sid, rid) : pc.season(sid), t === 'month' ? pc.period(sid, per.id) : null, insP]);
    const T = rnd ? s.t : month ? doc : s.standings, me = rnd ? s.me : month ? s.me?.periods?.[per.id] : s.me; rep = [];
    // §885: הטבלה הציבורית בלי uid - "אני" = הכינוי שלי באותו מקום. אם אני כבר ברשימה: מסומן שם "(אני)", בלי שורה כפולה אחרי ⋯
    const myIdx = me?.pos ? (T?.top || []).findIndex((r) => r.nickname === S.profile.nickname && own(r).pos === own(me).pos) : -1;
    const z = zeroRows(ins, month ? 't' : 'p', T?.top?.length || 0, !!me?.pos), zMe = z.rows.some((x) => x.me); // §926 כולם עם 0 עד הניקוד הראשון
    const zero = z.rows.map((x) => `<div class="tr3${x.me ? ' me' : ''}">${rkHtml(null, null, '-')}${x.me ? meAv() : av(x.name, x.photo, { view: true })}<span>${x.me ? `<bdi>${esc(x.name)}</bdi> (אני)` : nm(x.name, { name: x.name }, x.photo)}</span><b>0</b></div>`).join('') + (z.more ? '<button class="btn ghost" data-a="inside">לכל המכביסטים שהצטרפו</button>' : '');
    return `${placeLine(me, Math.max(ins?.n || 0, T?.count || 0), P(me?.total ?? 0), rnd ? 'במחזור הזה' : month ? 'בחודש הזה' : 'העונה', month ? 0 : me?.change)}${rnd ? crowdLine(s.crowd) : ''}${T?.top?.length ? T.top.map((r, i) => `<div class="tr3${i === myIdx ? ' me' : ''}">${rkHtml(r, T.top, rankTxt(r), own(r).pos <= 3)}${i === myIdx ? meAv() : av(r.nickname, r.photo, { view: true })}<span>${i === myIdx ? `<bdi>${esc(r.nickname)}</bdi> (אני)` : nm(r.nickname, { name: r.nickname }, r.photo)}${gs(r)}</span><b>${P(r.total)}</b></div>`).join('') : zero ? '' : '<div class="card"><p class="empty">הטבלה תתמלא אחרי המשחק הראשון.</p></div>'}${zero}${myIdx >= 0 || zMe ? '' : `<div class="dots">⋯</div><div class="tr3 me">${rkHtml(me, T?.top, rankTxt(me))}${meAv()}<span><bdi>${esc(S.profile.nickname)}</bdi> (אני) ${me?.pos ? '' : rnd ? '· לא השתתפת במחזור הזה' : '· עוד אין ניקוד'}</span><b>${rnd && !me ? '' : P(me?.total ?? 0)}</b></div>`}<p class="note">${zero ? 'כל מי שהצטרף מופיע כאן. מי שעוד לא צבר נקודות - עם 0. ' : '100 המובילים. '}השורה שלך מסומנת, ואם אינך ביניהם - היא למטה. בשוויון: קודם התוצאות המדויקות.${T?.top?.some((r) => r.shared) ? ' מספר עם קו מתחתיו = מקום משותף, לחיצה עליו מסבירה.' : ''}${T?.top?.length ? `<br>${REPORT_TIP}` : ''}</p>`;
  }

  /* ───── ליגות חברים ───── */
  let code = '';
  R.code = () => {
    const v = S.invite, wait = member.approved === false;
    if (v) {
      rep = [];
      set(`${inviteCard(bull('welcome'), `<bdi>${esc(v.manager)}</bdi>`, `<bdi>${esc(v.name)}</bdi>`, `${v.count >= 3 ? `${people(v.count)} · ` : ''}נכנסים עם הנקודות שכבר צברת העונה`)}${yl && quiz ? `<div class="card"><div class="h2" style="margin-bottom:2px">בליגה הזאת 2 אתגרים</div><div class="ivr">${row(`<img src="${assets}ball-yellow.webp" alt="">`, 'הניחוש הצהוב', `${qn()} ניחושים על המשחק של מכבי`)}${row(`<img src="${assets}wreath-navy.webp" alt="">`, 'חידון המכביסטים', '5 שאלות על מכבי והיריבה')}</div><p class="empty" style="margin-top:6px">הטבלה של הליגה סופרת את שניהם יחד.${joined() ? '' : ' בהצטרפות אפשר להיכנס לשניהם בבת אחת.'}</p></div>` : ''}${v.full ? `<div class="info">${ICO.info}הקבוצה מלאה. אפשר לבקש מהחבר לפתוח עוד אחת.</div>` : `<button class="btn" data-a="joinlg" ${wait ? 'disabled' : ''}>להצטרף לליגה</button><p class="note">${wait ? 'אפשר להצטרף מיד אחרי שהחשבון שלך יאושר. ההזמנה תחכה כאן.' : joined() ? 'אפשר לעזוב בכל רגע.' : 'עוד לא הצטרפת לניחוש הצהוב, אז קודם נמלא שם ונאשר תקנון, ומשם ישר לליגה של החברים.'}</p>`}<div class="err" id="err"></div><button class="btn ghost" data-a="othercode">קוד אחר</button>${lgLink(v.name, { code: v.code, what: 'league' })}`);
      return;
    }
    set(`<div class="card" style="margin-top:0"><div class="h2">הצטרפות לקבוצה</div><p class="empty">קיבלת קוד מחבר? מקלידים אותו כאן. מי שקיבל קישור פשוט לוחץ עליו, בלי קוד.</p><div class="fld"><label for="cdIn">קוד הקבוצה</label><input class="codein" id="cdIn" type="text" maxlength="6" placeholder="K7WMQ3" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(code)}"><small>6 תווים, אותיות באנגלית ומספרים</small></div><div class="err" id="err"></div><button class="btn" data-a="peek">המשך</button></div>${joined() ? '<button class="btn ghost" data-a="go:create">אין לי קוד, לפתוח ליגה חדשה</button>' : ''}`);
  };
  R.create = () => set('<div class="card" style="margin-top:0"><div class="h2">ליגה חדשה</div><p class="empty">תנו לה שם ושלחו לחברים, גם למי שעוד לא באפליקציה. כל אחד נכנס עם הנקודות שכבר צבר העונה.' + (yl && quiz ? ' הליגה סופרת את שני האתגרים – הניחוש הצהוב וחידון המכביסטים – עם טבלה לכל אחד וטבלה משותפת.' : '') + '</p><div class="fld"><label for="lgName">שם הליגה</label><input type="text" id="lgName" placeholder="לדוגמה: החבר\'ה מהשער" maxlength="30" autocomplete="off"></div><div class="err" id="err"></div><button class="btn" data-a="make">לפתוח ליגה</button></div>');
  const group = (id) => S.leagues?.find((l) => l.id === id);
  const lgLink = (name, body, photo) => { if (name === 'ליגת חברים' && !photo) return ''; rep.push({ name, body, photo }); return `<button class="lk" data-a="sheet:report:${rep.length - 1}">${photo ? 'לדווח על שם הליגה או על הרקע' : 'לדווח על שם הליגה'}</button>`; };
  const lost = () => { go('league', {}, true); toast('הליגה הזאת כבר לא ברשימה שלך'); };
  async function getGroup(id) { if (!group(id)) { S.profile = await pc.getProfile(); S.leagues = await pc.myLeagues(S.profile.leagueIds); } return group(id); }
  const gLine = (l) => (u, left, sub, right) => `<div class="tr3 ${u === uid ? 'mine' : ''}">${left}<span>${u === uid ? `<bdi>${esc(l.members[u]?.name)}</bdi> (אני)` : nm(l.members[u]?.name, { leagueId: l.id, memberUid: u })}${sub ? `<small>${sub}</small>` : ''}</span>${right}</div>`;
  const gEmpty = (x) => `<div class="card"><p class="empty">${x}</p></div>`;
  function lastRows(l, sn, last) {
    const rows = (sn?.members || []).filter((x) => l.memberUids.includes(x.uid)).sort((a, b) => (b.total ?? 0) - (a.total ?? 0));
    const what = (x) => (!x.filled ? 'לא השתתף' : esc([guess(x.pred, last), x.pred.scorers?.length ? 'כובשים: ' + names(x.pred.scorers) : ''].filter(Boolean).join(' · ')) || 'מילא חלק מהשאלות');
    return !rows.length ? gEmpty('עוד לא ננעל משחק מאז שהליגה נפתחה.') : `<p class="note" style="margin:0 0 12px">${esc(label(last.opponent))}, ${when(last)}</p>${rows.map((x) => gLine(l)(x.uid, '', what(x), sn.stage === 'scored' ? `<b>${P(x.total)}</b>` : '')).join('')}`;
  }
  // §922: ליגת החברים של Yellow League - friends.mjs. "המשחק האחרון" (מה כל אחד ניחש) הוא שורה ולא לשונית
  const FR = createFriends({ bull, ms, names, mine: () => (ms(S.open?.openedAt) >= GUESS_FRIENDS_FROM && guessOf(ans) ? { g: guessOf(ans), s: ans.scorers || [] } : null), S, uid, yl, quiz, esc, P, people, nm, av, bg, logo, group, getGroup, lost, lgLink, set, $, shareBase, codeOf: (l) => codeOf(l), REPORT_TIP, onChange, cur: () => cur(), when, call: (b) => call(b), resetReports: () => { rep = []; } });
  R.glast = async ({ id }, alive) => {
    set('<p class="load">טוען...</p>'); const l = await getGroup(id); if (!alive()) return; if (!l) { lost(); return; }
    const last = S.last, sn = last && await pc.leagueSnap(id, last.id); if (!alive()) return;
    rep = []; set(`<div class="lgh" style="margin-bottom:10px"><h2><bdi>${esc(l.name)}</bdi></h2><span>מה כל אחד ניחש בניחוש הצהוב</span></div>${lastRows(l, sn, last)}`);
  };
  R.group = async ({ id, t = 'season' }, alive) => {
    if (FR.duo()) return FR.screen({ id }, alive);
    if (!group(id)) set('<p class="load">טוען...</p>');
    const l = await getGroup(id); if (!alive()) return; if (!l) { lost(); return; } myCode(id);
    rep = [];
    const boss = l.managerUid === uid, m = S.open, last = S.last;
    const head = `<div class="mhead"><b>${esc(l.name)}</b><span>${people(l.memberUids.length)} · מנהל: ${esc(l.members[l.managerUid]?.name)}</span><button data-a="go:manage:${id}" style="display:block;margin:6px auto 0;color:#FFD400;font-size:14px;font-weight:700;text-decoration:underline;min-height:36px">${boss ? (l.memberUids.length === 1 ? 'עריכת השם או מחיקה' : 'עריכת השם, חברים ויציאה') : 'יציאה מהליגה'}</button></div><div class="t3">${[['season', 'טבלת העונה'], ['next', 'המשחק הקרוב'], ['last', 'משחק אחרון']].map(([k, x]) => `<button class="${t === k ? 'on' : ''}" data-a="gtab:${k}">${x}</button>`).join('')}</div>`;
    const foot = `<button class="btn" data-a="sheet:invite:${id}">להזמין חברים</button><button class="btn ghost" data-a="go:manage:${id}">${boss ? (l.memberUids.length === 1 ? 'עריכת השם או מחיקת הליגה' : 'ניהול הליגה – שם, חברים ויציאה') : 'חברים ויציאה מהליגה'}</button>${l.memberUids.length > 1 ? `<p class="note">${REPORT_TIP}</p>` : ''}${boss ? '' : lgLink(l.name, { leagueId: id, what: 'league' })}`;
    const line = gLine(l), empty = gEmpty;
    let body;
    if (t === 'season') {
      const by = Object.fromEntries((l.snap?.members || []).map((x) => [x.uid, x])), scored = l.memberUids.some((u) => by[u]?.played);
      const list = [...l.memberUids].sort((a, b) => (by[a]?.place ?? by[a]?.pos ?? 999) - (by[b]?.place ?? by[b]?.pos ?? 999));
      body = list.map((u) => { const x = by[u]; return line(u, `<i class="rk ${scored && x?.pos <= 3 ? 'g' : ''}" style="font-style:normal">${scored ? rankTxt(x) : '-'}</i>`, scored && !x?.played ? 'עוד אין ניקוד בליגה הזאת' : '', `${scored ? delta(x?.change) : ''}<b>${P(x?.total ?? 0)}</b>`); }).join('') + (scored ? '' : '<p class="note">הניקוד יופיע אחרי המשחק הבא.</p>');
    } else if (t === 'next') {
      if (!m) body = empty('אין כרגע משחק פתוח לניחושים.');
      else {
        set(head + '<p class="load">טוען...</p>'); const st = await pc.leagueStatus(id, m.id); if (!alive()) return;
        body = `<p class="note" style="margin:0 0 12px">${esc(label(m.opponent))}, ${when(m)}. עד הנעילה רואים רק מי מילא, לא מה ניחשו.</p>${l.memberUids.map((u) => line(u, '', '', `<em class="pill ${st[u] === 'complete' ? 'y' : ''}" style="font-style:normal">${{ complete: 'מילא', started: 'התחיל' }[st[u]] || 'עוד לא'}</em>`)).join('')}`;
      }
    } else {
      set(head + '<p class="load">טוען...</p>'); const sn = last && await pc.leagueSnap(id, last.id); if (!alive()) return;
      body = lastRows(l, sn, last);
    }
    set(head + body + foot);
  };
  R.manage = async ({ id }, alive) => {
    const l = await getGroup(id); if (!alive()) return; if (!l) { lost(); return; }
    const boss = l.managerUid === uid, at = (u) => ms(l.members[u].joinedAt), list = [...l.memberUids].sort((a, b) => (b === l.managerUid) - (a === l.managerUid) || at(a) - at(b));
    set(`<div class="card" style="margin-top:0"><div class="h2">${boss ? 'ניהול הליגה' : esc(l.name)}<span style="font-size:13px;color:var(--ink3);font-weight:500">${l.memberUids.length} מתוך 50</span></div>${boss ? `<div class="fld" style="margin-top:0"><label for="lgRen">שם הליגה</label><input type="text" id="lgRen" value="${esc(l.name)}" maxlength="30" autocomplete="off"></div><div class="err" id="err"></div><button class="btn ghost" data-a="rename:${id}">לשמור את שם הליגה</button>` : ''}<div class="nmrow">${av(l.name, l.photo, { cls: 'lg' })}<div><b style="font-size:15px">תמונת הרקע של הליגה</b></div><button data-a="sheet:photo:${id}">${l.photo ? 'להחליף' : 'להוסיף'}</button></div>
    <div class="nmrow"><div><small>השם שלי בליגה הזאת</small><b><bdi>${esc(l.members[uid].name)}</bdi></b></div><button data-a="go:names">לשינוי השם</button></div>
    <div style="margin-top:12px">${list.map((u) => `<div class="mem">${av(l.members[u].name, photoIn(l.members[u], u === uid ? S.profile.photo : S.lq?.[id]?.[u]?.photo), { view: true })}<div><b><bdi>${esc(l.members[u].name)}</bdi>${u === uid ? ' (אני)' : ''}</b><span>${u === l.managerUid ? 'מנהל' : `הצטרף ב-${dm(l.members[u].joinedAt)}<span data-by="${esc(u)}"></span>`}</span></div>${boss && u !== uid ? `<button data-a="sheet:remove:${id}:${u}">להסיר</button>` : ''}</div>`).join('')}</div>
    ${l.memberUids.length === 1 ? `<button class="btn ghost" data-a="sheet:leave:${id}">למחוק את הליגה</button><p class="note">אין עוד חברים בליגה, אז היא תימחק. הניקוד שלך בטבלה הכללית נשאר.</p>` : `<button class="btn ghost" data-a="sheet:leave:${id}">לצאת מהליגה</button><p class="note">${boss ? 'מנהל שיוצא - הניהול עובר לחבר הוותיק ביותר, והליגה ממשיכה בלעדיך.' : 'הליגה ממשיכה בלעדיך.'} ניקוד וחוקים לא משתנים.</p>`}</div>`);
    // §940 מי הזמין - רק למנהל הליגה, ורק על מי שהצטרף מקישור אישי
    if (boss && l.memberUids.length > 1) call({ action: 'inviters', leagueId: id }).then(({ by }) => { if (alive()) for (const e of $('#scr').querySelectorAll('[data-by]')) { const b = by?.[e.dataset.by]; if (b) e.textContent = b.uid === uid ? ' · הוזמן על ידך' : ` · הוזמן על ידי ${b.name || 'חבר שעזב'}`; } }).catch(() => {});
  };

  /* ───── §918 (רמי: "חד וברור"): מסך אחד לכל השמות - הראשי, ושם אחר בכל ליגת חברים. כל "שינוי שם" באפליקציה מגיע לכאן ───── */
  R.names = async (_, alive) => {
    if (!S.leagues && S.profile.leagueIds?.length) { set('<p class="load">טוען...</p>'); await loadLeagues(); if (!alive()) return; }
    const lgs = (S.leagues || []).filter((l) => l.members?.[uid]), failed = !S.leagues && S.profile.leagueIds?.length, main = S.profile.nickname;
    set(`<div class="card" style="margin-top:0"><div class="nmrow" style="margin:0 0 14px">${av(main, S.profile.photo, { cls: 'big' })}<div><b style="font-size:15px">התמונה הכללית שלי</b><small>בטבלאות הכלליות, ובכל ליגה שלא בחרת בה תמונה אחרת</small></div><button data-a="sheet:photo:me">${S.profile.photo ? 'להחליף' : 'להוסיף'}</button></div><div class="fld" style="margin-top:0"><label for="nmMain">השם הראשי שלי</label><input type="text" id="nmMain" value="${esc(main)}" maxlength="20" autocomplete="off"><small>מופיע בטבלאות של Yellow League${lgs.length ? ', ובכל ליגת חברים שלא בחרת בה שם אחר' : ''}. בטבלאות הכלליות מתעדכן אחרי המשחק הבא.</small></div><div class="err" data-nerr="main"></div></div>
    ${lgs.length ? `<div class="card"><div class="h2">בליגות החברים</div><p class="empty">אפשר שם ותמונה אחרים בכל ליגה. שדה ריק = השם הראשי.</p>${lgs.map((l) => { const me = l.members[uid], own = typeof me.photo === 'string'; return `<div class="lgme"><div class="nmrow">${av(me.name, photoIn(me, S.profile.photo), { cls: 'big' })}<div><b><bdi>${esc(l.name)}</bdi></b><small>${me.photo ? 'תמונה אחרת בליגה הזאת' : own ? 'בלי תמונה בליגה הזאת' : 'התמונה הכללית'}</small></div><button data-a="sheet:photo:m:${l.id}">להחליף</button></div><div class="fld"><label for="nm_${l.id}">השם שלי בליגה</label><input type="text" id="nm_${l.id}" data-lg="${l.id}" value="${l.members[uid].own ? esc(l.members[uid].name) : ''}" placeholder="${esc(main)}" maxlength="20" autocomplete="off"><div class="err" data-nerr="${l.id}"></div></div></div>`; }).join('')}</div>` : failed ? '<div class="card"><p class="empty">ליגות החברים לא נטענו. אפשר לשנות את השם הראשי, ולנסות שוב אחר כך.</p></div>' : ''}
    <button class="btn" data-a="savenames" style="margin-top:14px">לשמור</button>`);
  };

  /* ───── גיליונות ───── */
  let ph = { k: 'me', data: null }; // §923 התמונה שנבחרה ועוד לא נשמרה
  const repPhoto = () => `${H('לדווח על התמונה?')}<div class="card" style="display:flex;align-items:center;gap:10px">${av(repNow.name, repNow.photo, { cls: 'big' })}<b style="overflow-wrap:anywhere"><bdi>${esc(repNow.name)}</bdi></b></div><p class="empty" style="margin-top:10px">תמונה פוגענית או לא מתאימה? נבדוק, ואם צריך נסיר. אף אחד לא יידע שדיווחת.</p><div class="err" id="serr"></div><button class="btn" data-a="report">שליחת דיווח</button><button class="btn ghost" data-a="close">ביטול</button>`;
  async function pickPhoto(f) {
    if (!f) return; const me = ph; $('#serr').style.display = 'none';
    try {
      const ban = ph.lid && !ph.mine, d = await (ban ? openPhoto(f) : shrink(f)); if (me !== ph || !$('#phv')) return;
      if (ban) { ph.cv = d; ph.pos = { x: 0.5, y: 0.4, z: 1 }; $('#phv').innerHTML = `${FR.banner(group(ph.lid), people(group(ph.lid).memberUids.length), false, true)}<div class="plc"><b>גוררים את התמונה כדי להזיז אותה</b><label><span>הגדלה</span><input type="range" id="phz" min="1" max="3" step="0.01" value="1"></label></div>`; placer($('#phv .lgb'), d, ph.pos, $('#phz')); }
      else { ph.data = d; $('#phv').innerHTML = `<span class="avt huge"><img src="${d}" alt=""></span>`; }
      $('#phs').hidden = false; $('#phl').classList.add('ghost'); $('#phl span').textContent = 'לבחור תמונה אחרת';
    } catch (e) { fail(e.message, '#serr'); }
  }
  async function savePhoto(data, general) {
    const { lid, mine } = ph;
    try {
      const r = await call({ action: 'photo', data, ...(lid ? { leagueId: lid } : {}), ...(mine ? { mine: true, ...(general ? { general: true } : {}) } : {}) });
      if (lid) await regroup().catch(() => {}); else S.profile = { ...S.profile, photo: r.photo };
      const typed = [...A.r.querySelectorAll('#nmMain,[data-lg]')].map((i) => [i.id, i.value]); // שם שהוקלד ועוד לא נשמר לא נמחק
      await closeSheet(); if (stack.length) { await show(true); for (const [i, v] of typed) { const el = A.r.getElementById(i); if (el) el.value = v; } } onChange?.('photo'); toast(data ? 'התמונה נשמרה' : general ? 'חזרת לתמונה הכללית' : 'התמונה הוסרה');
    } catch (e) { fail(e.message, '#serr'); }
  }
  const H = (t) => `<div class="h2" style="font-size:20px">${t}</div>`, GOT = '<button class="btn ghost" data-a="terms">לתקנון המלא</button><button class="btn" data-a="close">הבנתי</button>';
  const SH = {
    prizes: () => `${H('הפרסים')}<div class="card"><b>אלוף העונה</b><p class="empty">כרטיס למשחק חוץ של מכבי בחיפה, או לדרבי.</p></div>${period() ? `<div class="card"><b>אלוף החודש הראשון</b><p class="empty">100 ₪ לקנייה בחנות של מכבי. נספרים המשחקים עד ${dm(ms(period().to) - 1)}.</p></div>` : ''}<p class="note">הזוכה הוא המקום הראשון בטבלה הכללית. בשוויון - קודם התוצאות המדויקות. הפרסים מגיל 18: אם המקום הראשון צעיר יותר, הפרס עובר לבא אחריו.</p>${GOT}`,
    rules: () => `${H('איך מקבלים נקודות')}<div class="card">${(qn() === 8 ? [['כיוון', 10], ['תוצאה מדויקת', 25], ['כובשים', 25], ['מחצית', 10], ['ראשון מהספסל', 8], ['מי יבשל', 8], ['שער נקי', 7], ['מחליף יכבוש', 7]] : [['כיוון', 20], ['תוצאה מדויקת', 30], ['כובשים', 25], ['ראשון מהספסל', 15], ['יותר צהובים', 10]]).map(([l, n]) => `<div class="pts"><span>${l}</span><div class="tr"><i style="width:${n * (qn() === 8 ? 4 : 3.3)}%"></i></div><b>${P(n)}</b></div>`).join('')}<div class="pts" style="border-top:1px solid var(--line);padding-top:8px"><b style="text-align:start">סה"כ</b><span></span><b>10</b></div></div><div class="card"><div class="h2" style="margin-bottom:2px">בונוסים</div><div class="pts bon"><span>שאלת בונוס</span><div class="tr"><i style="width:40%"></i></div><b><bdi dir="ltr">+${qn() === 8 ? 1 : 2}</bdi></b></div><div class="pts bon"><span>בונוס נדירות</span><div class="tr"><i style="width:50%"></i></div><b><bdi dir="ltr">+50%</bdi></b></div><p class="empty" style="margin-top:6px;font-size:13px">שאלת בונוס - כשיש. נדירות - כשצדקת ופחות מחצי צדקו: עוד 10% עד 50% מהשאלה. מעוגל לעשירית. 90 דקות כולל תוספת.</p></div>${qn() === 5 ? '<div class="card"><div class="h2" style="margin-bottom:2px">ניחשת שמכבי לא תכבוש?</div><p class="empty" style="margin-top:4px">במקום מי יכבוש, שואלים איזה שחקן של מכבי יקבל כרטיס צהוב (2.5). גם כאן אפשר להגיע ל-10.</p></div>' : ''}${GOT}`,
    me: () => `${H('התראות')}<button class="tg" data-a="push" role="switch" aria-checked="${!!S.profile.pushOptIn}"><div><b>תזכורת לפני כל משחק</b><span>פוש אחד, יום לפני הנעילה, רק אם עוד לא ניחשת</span></div><i class="sw ${S.profile.pushOptIn ? 'on' : ''}"></i></button><p class="note">התוצאות מחכות ${yl ? 'ב-Yellow League' : 'במסך הניחוש הצהוב'} ובתיבת ההודעות. ליגת חברים לא שולחת התראות.</p><div class="err" id="serr"></div><button class="btn" data-a="saveme">לשמור</button>`,
    invite: (id) => FR.invite(group(id)), rem: (id, u) => FR.remind(group(id), u),
    remove: (id, u) => `${H(`להסיר את ${esc(group(id).members[u].name)}?`)}<p class="empty">מי שהוסר לא יכול לחזור לליגה הזאת עם אותו קוד. הניקוד שלו בטבלה הכללית נשאר.</p><div class="err" id="serr"></div><button class="btn" data-a="remove:${id}:${u}">להסיר מהליגה</button><button class="btn ghost" data-a="close">ביטול</button>`,
    leave: (id) => { const l = group(id), solo = l.memberUids.length === 1; return `${H(solo ? `למחוק את "${esc(l.name)}"?` : `לצאת מ"${esc(l.name)}"?`)}<p class="empty">${l.memberUids.length === 1 ? 'אתה היחיד בליגה, אז היא תימחק.' : `${l.managerUid === uid ? 'הניהול יעבור לחבר הוותיק ביותר. ' : ''}אפשר לחזור עם הקישור, והניקוד נשמר.`} הניקוד שלך בטבלה הכללית נשאר.</p><div class="err" id="serr"></div><button class="btn" data-a="leave:${id}">${solo ? 'למחוק' : 'לצאת'}</button><button class="btn ghost" data-a="close">ביטול</button>`; },
    report: (i) => { repNow = rep[i]; const lg = repNow.body.what === 'league'; return `${H(repNow.photo ? 'על מה לדווח?' : lg ? 'לדווח על שם הליגה?' : 'לדווח על השם?')}<div class="card" style="display:flex;align-items:center;gap:10px">${repNow.photo ? av(repNow.name, repNow.photo, { cls: 'big' }) : ''}<b style="overflow-wrap:anywhere"><bdi>${esc(repNow.name)}</bdi></b></div><p class="empty" style="margin-top:10px">${repNow.photo ? 'שם או תמונה פוגעניים, מתחזים או לא מתאימים? נבדוק, ואם צריך נחליף.' : 'שם פוגעני, מתחזה או לא מתאים? נבדוק אותו, ואם צריך נחליף.'} אף אחד לא יידע שדיווחת.</p><div class="err" id="serr"></div><button class="btn" data-a="report">${repNow.photo ? 'לדווח על השם' : 'שליחת דיווח'}</button>${repNow.photo ? '<button class="btn" data-a="report:img">לדווח על התמונה</button>' : ''}<button class="btn ghost" data-a="close">ביטול</button>`; },
    // §923: התמונה שלי / של הליגה. בוחרים, רואים איך זה ייראה, ורק אז שומרים
    photo: (k, mid) => {
      const mine = k === 'm', l = k === 'me' ? null : group(mine ? mid : k), me = mine && l.members[uid], n = mine ? me.name : l ? l.name : S.profile.nickname, cur = mine ? photoIn(me, S.profile.photo) : l ? l.photo : S.profile.photo; ph = { k, lid: l?.id || null, mine, data: null };
      const off = !mine ? (cur ? `<button class="lk" data-a="phdel">${l ? 'להסיר את התמונה ולחזור לרקע צהוב' : 'להסיר את התמונה ולחזור לאותיות'}</button>` : '') : `${typeof me.photo === 'string' && S.profile.photo ? '<button class="btn ghost" data-a="phgen">להשתמש בתמונה הכללית שלי</button>' : ''}${cur ? '<button class="lk" data-a="phdel">בלי תמונה בליגה הזאת, רק אותיות</button>' : ''}`;
      return `${H(mine ? 'התמונה שלי בליגה' : l ? 'תמונת הרקע של הליגה' : 'התמונה הכללית שלי')}<div class="phv ${l && !mine ? 'wide' : ''}" id="phv">${l && !mine ? FR.banner(l, people(l.memberUids.length), false) : av(n, cur, { cls: 'huge' })}</div><p class="empty" style="text-align:center">${mine ? `רק בליגה "<bdi>${esc(l.name)}</bdi>". בשאר המקומות מופיעה התמונה הכללית.` : l ? 'ממלאת את כל הבאנר, ומופיעה גם בעיגול ליד שם הליגה. כדאי תמונה לרוחב. כל חבר בליגה רואה אותה ויכול להחליף אותה.' : 'מופיעה בטבלאות הכלליות, וכל המשתתפים רואים אותה. גם בליגות החברים, אם לא בחרת שם תמונה אחרת.'} תמונה פוגענית תוסר.</p><div class="err" id="serr"></div><label class="btn ${cur ? 'ghost' : ''}" id="phl" style="display:grid;place-items:center;cursor:pointer"><span>${cur ? 'לבחור תמונה אחרת' : 'לבחור תמונה'}</span><input type="file" id="phf" accept="image/*" style="position:absolute;width:1px;height:1px;opacity:0"></label><button class="btn" id="phs" data-a="phsave" hidden>לשמור</button>${off}`;
    },
    // §924 (רמי): התמונה של האוהד בגדול. הדיווח כאן, במקום בלחיצה על העיגול
    pic: (id, n) => { if (n) avNames[id] = n; const name = avNames[id] || 'אוהד'; return `<div class="pic">${av(name, id, { cls: 'full' })}<h3><bdi>${esc(name)}</bdi></h3></div><button class="btn" data-a="close">סגירה</button>${joined() ? `<button class="lk" data-a="sheet:repimg:${id}">לדווח על התמונה</button>` : ''}`; },
    // §925 (רמי): כל מי שהצטרף. בלי מקום ובלי ניקוד
    inside: (d) => { rep = []; return `${H('כל המכביסטים שהצטרפו')}<div class="ins">${d.list.map((x) => `<div>${av(x.name, x.photo, { view: true })}${nm(x.name, { name: x.name }, x.photo)}</div>`).join('')}</div><p class="note">${REPORT_TIP}</p><button class="btn" data-a="close">סגירה</button>`; },
    repimg: (id, n = avNames[id] || 'אוהד') => { repNow = { name: n, photo: id, body: { what: 'photo', photo: id } }; return repPhoto(); },
    terms: () => '<div class="terms" id="terms"><p class="load">טוען את התקנון...</p></div><button class="btn" data-a="close">סגירה</button>',
    qterms: () => '<div class="terms" id="terms"><p class="load">טוען את התקנון...</p></div><button class="btn" data-a="close">סגירה</button>',
  };
  const withQuiz = () => !!quiz && !quiz.joined();
  const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\r?\n\s*\r?\n/).map((b) => b.trim()).filter((b) => b && b !== '---' && !b.startsWith('&gt;')).map((b) => (b.startsWith('## ') ? `<h2>${b.slice(3)}</h2>` : b.startsWith('# ') ? `<h1>${b.slice(2)}</h1>` : b.startsWith('- ') ? `<ul>${b.split('\n').map((x) => `<li>${x.replace(/^- /, '')}</li>`).join('')}</ul>` : `<p>${b}</p>`)).join('');
  async function fillTerms(u = termsUrl) {
    let h; try { const x = await fetch(u); if (!x.ok) throw new Error(x.status); h = '' + md(await x.text()); } catch { h = '<p>התקנון לא נטען. אפשר לנסות שוב.</p>'; }
    const el = $('#terms'); if (el) el.innerHTML = h;
  }
  const RUN = Math.random().toString(36).slice(2), mark = () => ({ yzPred: stack.length, run: RUN });
  let sheetTimer, sheetOn = false, skipPop = null;
  function sheet(k, ...a) {
    clearTimeout(sheetTimer);
    $('#sheet').innerHTML = `<div class="grab"></div><button class="shx" data-a="close" aria-label="סגירה">×</button>${SH[k](...a)}`; $('#sheet').scrollTop = 0;
    if (k === 'invite') myCode(a[0]);
    if (k === 'terms') fillTerms(); if (k === 'qterms') fillTerms(quiz?.termsUrl);
    $('#ov').classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => sheetOn && $('#ov').classList.add('vis')));
    if (!sheetOn) { sheetOn = true; history.pushState(mark(), ''); }
  }
  function hideSheet() { sheetOn = false; $('#ov').classList.remove('vis'); clearTimeout(sheetTimer); sheetTimer = setTimeout(() => $('#ov').classList.remove('on'), 250); }
  // סגירה מהקוד: מחכים ל"חזרה" לפני שממשיכים, כדי שמעבר מיד אחריה לא ייסגר יחד איתה
  const closeSheet = () => new Promise((ok) => { if (!sheetOn) { ok(); return; } hideSheet(); skipPop = ok; history.back(); });

  /* ───── ניווט: כל מסך = רשומה בהיסטוריה, כך שכפתור החזרה של הטלפון עובד ───── */
  const cur = () => stack.slice(-1)[0] || { id: null };
  let token = 0, clock = null, floor = 0;
  function show(stay) {
    const c = cur(), t = ++token, y = $('#app').scrollTop;
    onView(c.id, c.id === 'reveal' ? c.p?.id : null); // §991 מדידת צפיות
    $('#title').textContent = TT[c.id];
    const el = $('#scr'); if (!stay) { $('#app').scrollTop = 0; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    Promise.resolve().then(() => R[c.id](c.p, () => t === token && !!stack.length)).then(() => { if (stay && t === token) $('#app').scrollTop = y; })
      .catch((e) => { if (t !== token) return; console.error('pred screen', c.id, e); set(`<div class="card">${row(ICO.off, 'לא הצלחנו לטעון', 'כדאי לבדוק את החיבור ולנסות שוב')}<button class="btn" data-a="retry">לנסות שוב</button></div>`); });
  }
  // §920: ב-Yellow League אין מסך ביניים לניחוש. כל מה שחוזר ל'league' סוגר את המסכים ונוחת במסך של הליגה (onHome)
  let leaving = false;
  function toHome() {
    if (leaving) return; leaving = true;
    const end = () => { leaving = false; onHome(); };
    if (!stack.length) return end();
    const h = () => { window.removeEventListener('popstate', h); setTimeout(end, 0); };
    window.addEventListener('popstate', h); history.go(-stack.length);
  }
  // סוגר את כל המסכים כאן ומחכה שזה קרה (לפני מעבר לשכבה של החידון)
  const leaveStack = () => new Promise((ok) => { if (!stack.length) return ok(); const h = () => { window.removeEventListener('popstate', h); setTimeout(ok, 0); }; window.addEventListener('popstate', h); history.go(-stack.length); });
  // סוף הניחוש. to: 'quiz' = ישר למסך "מוכנים?" של החידון, 'later' = למסך הליגה (או למשוב, אם מגיע), ריק = "סיימתי" (§901)
  let sending = false;
  async function send(to) {
    if (done()) {
      const r = await Promise.race([saver.s.flush(), new Promise((x) => setTimeout(() => x('slow'), 4000))]); if (r === 'locked') return;
      if (to === 'quiz' && (navigator.onLine === false || save.state === 'error')) { toast(save.state === 'error' ? save.message : unsaved() ? 'אין חיבור. הניחוש נשמר במכשיר ויישלח כשהחיבור יחזור' : 'אין חיבור. אפשר להמשיך לחידון כשהחיבור יחזור', 3500); return; } // החידון לא ייפתח בלי רשת
      if (to) ylMark(to === 'quiz' ? 'next_go' : 'next_later');
      const kept = () => (unsaved() ? 'נשמר במכשיר ויישלח כשהחיבור יחזור' : 'הניחוש נשמר. אפשר לשנות עד הנעילה');
      if (to === 'quiz') { await leaveStack(); quiz.play('q:ready', null); return; }
      if (to === 'later' && !quiz?.asks?.(S.open?.id)) { const t = kept(); await leaveStack(); onHome?.(t); return; }
      const nx = onSent?.();
      if (nx) { await new Promise((ok) => { const h = () => { window.removeEventListener('popstate', h); setTimeout(ok, 0); }; window.addEventListener('popstate', h); history.go(-stack.length); }); nx(); return; }
      window.YZFeel?.ok(); // §999
      toast(kept(), 2600);
    }
    if (stack.length > 1) history.back(); else go('league', {}, true);
  }
  function go(id, p = {}, replace = false) {
    if (!joined() && !['join', 'signup', 'code'].includes(id)) id = 'join';
    if (joined() && ['join', 'signup'].includes(id)) id = 'league';
    if (id === 'league' && yl && onHome) return toHome();
    if (id === 'predict') p = { fresh: true };
    if (cur().id === 'predict' && id !== 'predict') saver?.s.flush();
    if (!stack.length) { $('#app').style.display = ''; document.documentElement.style.overflow = 'hidden'; clock = setInterval(tick, 1000); }
    if (replace && stack.length) { stack[stack.length - 1] = { id, p }; history.replaceState(mark(), ''); } else { stack.push({ id, p }); history.pushState(mark(), ''); }
    show();
  }
  function closeApp() { onView(null); saver?.s.flush(); stack = []; floor = 0; token++; clearInterval(clock); $('#app').style.display = 'none'; document.documentElement.style.overflow = ''; drawCard(); load().then(drawCard).catch(() => {}); }
  function onPop(e) {
    if (skipPop) { const ok = skipPop; skipPop = null; ok(); return; }
    if (sheetOn) { hideSheet(); return; } // גם בלי מסך פתוח: גיליון שנפתח ממסך הליגה (§920)
    if (!stack.length) return;
    const d = e.state?.run === RUN ? e.state.yzPred : 0; // רשומה מטעינה קודמת של הדף = מחוץ לליגה
    if (!d) { closeApp(); return; }
    if (cur().id === 'predict') saver?.s.flush();
    stack = stack.slice(0, d);
    if (d < floor) { history.go(-d); return; } // המסכים שלפני ההצטרפות כבר לא רלוונטיים: חזרה = יציאה
    if (cur().id === 'predict') cur().p = { fresh: true };
    show();
  }

  /* ───── כלים קטנים ───── */
  let tt; function toast(m, t = 2200) { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), t); }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function confetti() { if (calm) return; const c = document.createElement('div'); c.className = 'conf'; c.style.zIndex = 5015; c.innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#FFD400', '#0A2A66', '#FFD400', '#1E4FB8', '#fff'][i % 5]};animation-delay:${Math.random() * 0.35}s"></i>`).join(''); $('.w').append(c); setTimeout(() => c.remove(), 2000); }
  function countUp(el, a, b, t, dec) { if (calm || document.hidden) { el.textContent = dec ? P(b) : b; return; } const t0 = performance.now(); const f = (x) => { const p = Math.min(1, Math.max(0, (x - t0) / t)); el.textContent = dec ? P(a + (b - a) * (1 - (1 - p) ** 3)) : Math.round(a + (b - a) * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => { el.textContent = dec ? P(b) : b; }, t + 400); } // גם אם הדפדפן עצר את האנימציה, המספר הסופי תמיד נכון
  function fail(msg, q = '#err') { const e = $(q); if (!e) { toast(msg, 3000); return; } e.textContent = msg; e.style.display = 'block'; }
  const NET = 'אין חיבור. אפשר לנסות שוב';
  const call = async (b) => { try { return await api(b); } catch (e) { throw e instanceof TypeError ? new Error(NET) : e; } };
  const timed = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(NET)), 12000))]);
  const denied = (e) => (/permission/i.test(`${e.code} ${e.message}`) ? 'לא הצלחנו לשמור. ייתכן שהניחוש הצהוב סגור כרגע' : e.message);
  async function regroup() { // אחרי שינוי בליגות: רשימה חדשה, וגם "מי מילא" לליגה שנוספה
    S.profile = await pc.getProfile(); S.leagues = await pc.myLeagues(S.profile.leagueIds);
    if (S.open && saver) { await Promise.race([saver.s.flush(), new Promise((x) => setTimeout(x, 3000))]); newSaver(); if (done()) { saver.s.change(copy()); saver.s.flush(); } }
  }
  async function enterInvite() { const r = await call({ action: 'join', code: S.invite.code }); S.invite = null; code = ''; mem.set('invite', null); await regroup(); return r; }
  // §940 קוד ההזמנה האישי שלי בכל ליגה. עד שהוא מגיע (או אם נכשל) משתפים את קוד הליגה, וההזמנה עובדת כרגיל
  const myc = mem.get('mycodes') || {}, mycWait = {};
  const codeOf = (l) => myc[l.id] || l.code;
  function myCode(id) {
    if (myc[id]) return Promise.resolve();
    return mycWait[id] ||= call({ action: 'myInvite', leagueId: id }).then((r) => { if (r.code) { myc[id] = r.code; mem.set('mycodes', myc); if (sheetOn && $('#sheet [data-inv]')?.dataset.inv === id) sheet('invite', id); } }).catch(() => {}).finally(() => { delete mycWait[id]; });
  }
  async function peek(c) { const v = await call({ action: 'peek', code: c }); if (!v.member) { S.invite = { ...v, code: c }; mem.set('invite', c); } return v; }

  /* ───── פעולות ───── */
  const keep = () => { const e = $('#nick'), b = $('#bd'); if (e) form.nick = e.value; if (b) form.birth = b.value; };
  async function signPhoto(f) { if (!f) return; try { const d = await shrink(f); if (cur().id !== 'signup') return; keep(); form.photo = d; R.signup(); } catch (e) { if (cur().id === 'signup') fail(e.message); } } // §927
  const typeBirth = (e) => { const g = e.value.replace(/\D/g, '').slice(0, 8); e.value = [g.slice(0, 2), g.slice(2, 4), g.slice(4)].filter(Boolean).join('/'); keep(); $('#age').innerHTML = ageHtml(); $('#err').style.display = 'none'; };
  const typeMinute = (e) => { const v = e.value.replace(/\D/g, ''), n = String(+v), ok = isMinute(n); e.value = v; if (ok) ans.bonusQ = n; else delete ans.bonusQ; change(); showSave(); if (v && !ok) fail('הדקה צריכה להיות בין 1 ל-90'); else $('#err').style.display = 'none'; };
  const pushOn = () => $('[data-a="push"]').getAttribute('aria-checked') === 'true';
  const ACT = {
    back: () => history.back(), exit: () => (yl && onHome ? toHome() : history.go(-stack.length)), /* §982 (רמי): ב-Yellow League הבית = מסך הליגה */ enter: () => open({}), close: () => closeSheet(),
    retry: async () => { await load(); drawCard(); show(); },
    go: (id, x) => go(id, x ? { id: x } : {}), reveal: (id) => go('reveal', { id }), group: (id) => go('group', { id }), sheet, terms: () => sheet('terms'),
    tab: (t) => { cur().p = { t }; show(); }, gtab: (t) => { cur().p = { ...cur().p, t }; show(); }, gsub: (v) => { cur().p = { ...cur().p, v }; show(true); }, gmv: () => { cur().p = { ...cur().p, mv: !cur().p?.mv }; show(true); }, gview: (w) => { cur().p = { ...cur().p, w }; show(true); }, ground: (r) => { if (r) { cur().p = { ...cur().p, r }; show(true); } }, // §923: בלי קפיצה לראש המסך
    fpush: () => { keep(); form.push = !form.push; R.signup(); }, fok: () => { keep(); form.ok = !form.ok; R.signup(); }, fpar: () => { keep(); form.parent = !form.parent; R.signup(); }, fquiz: () => { keep(); form.quiz = !form.quiz; R.signup(); },
    fphdel: () => { keep(); form.photo = null; R.signup(); },
    signup: async () => {
      keep(); const n = form.nick.trim(), c = await pc.checkNickname(n);
      if (!c.ok) return fail('השם: ' + c.reason);
      const a = age();
      if (a === null) return fail('צריך למלא תאריך לידה מלא, למשל 25/03/1990');
      if (a < 13) return fail('הניחוש הצהוב הוא מגיל 13. אפשר לשחק יחד עם הורה, דרך החשבון שלו');
      const minor = a < 18 && !member.parentOk;
      if (minor && !form.parent) return fail('מגיל 13 עד 17 צריך אישור של הורה כדי להשתתף');
      if (!form.ok) return fail('צריך לאשר את התקנון כדי להצטרף');
      const both0 = withQuiz() && !!quiz.joinLeague;
      try {
        if (!member.birthDate) { const b = birth(); await timed(pc.saveBirthDate(b)); member.birthDate = b; }
        if (both0) {
          // §912ג (רמי: "ההרשמה היא אחת לליגה"): בקשה אחת, והשרת כותב את הניחוש ואת החידון יחד - או כלום.
          // רשת: עוד 2 ניסיונות. השרת סירב (שם, גיל, תקנון): ההודעה שלו לאוהד, ולא נשמר שום דבר
          let err = null;
          for (const w of [0, 1500, 4000]) { if (w) await new Promise((r) => setTimeout(r, w)); try { await timed(quiz.joinLeague({ nickname: n, pushOptIn: form.push, parentOk: minor })); err = null; break; } catch (e) { err = e; if (e?.code && !(e.status >= 500)) break; } }
          if (err) throw err;
        } else await timed(pc.saveProfile({ nickname: n, pushOptIn: form.push, parentOk: minor }));
        S.profile = await pc.getProfile(); } catch (e) { return fail(denied(e)); }
      // §927 התמונה נשלחת אחרי שההרשמה נשמרה. לא עלתה = ההרשמה תקינה, והאוהד יודע איפה להוסיף
      let noPic = false; if (form.photo) { try { S.profile = { ...S.profile, photo: (await timed(call({ action: 'photo', data: form.photo.split(',')[1] }))).photo }; } catch { noPic = true; } form.photo = null; }
      const v = S.invite; let msg = 'ברוך הבא לניחוש הצהוב';
      // §910 גיבוי בלבד (בלי joinLeague): המבחן - 3 ניסיונות, ואם עדיין נכשל: נשמר ונשלם לבד בפתיחה הבאה (yz_qpend_)
      if (both0) msg = 'ברוך הבא ל-Yellow League';
      else if (withQuiz()) { const qj = { nickname: n, parentOk: minor }; let ok = false; for (const w of [0, 1500, 4000]) { if (w) await new Promise((r) => setTimeout(r, w)); try { await timed(quiz.join(qj)); ok = true; break; } catch { /* עוד ניסיון */ } } try { if (ok) localStorage.removeItem('yz_qpend_' + uid); else localStorage.setItem('yz_qpend_' + uid, JSON.stringify(qj)); } catch { /* אין אחסון */ } msg = 'ברוך הבא ל-Yellow League'; }
      let lgId = null, both = msg === 'ברוך הבא ל-Yellow League';
      if (v) { try { lgId = (await enterInvite()).leagueId; msg = `${both ? 'הצטרפת ל-Yellow League' : 'הצטרפת'}, וגם לליגה "${v.name}"`; } catch (e) { msg = `הצטרפת. לליגה "${v.name}" לא נכנסת: ${e.message}`; S.invite = null; mem.set('invite', null); } }
      await load(); drawCard(); if (yl && onHome) { if (lgId) { go('group', { id: lgId }, true); floor = stack.length; } else go('league'); } else { go('league', {}, true); if (lgId) go('group', { id: lgId }); floor = stack.length - (lgId ? 1 : 0); } toast(noPic ? `${msg}. התמונה לא עלתה, אפשר להוסיף אותה ב"השם והתמונה שלי"` : msg, noPic ? 5000 : 3000); // §902: חבר שהוזמן נוחת בטבלת הליגה
    },
    dir: (v) => {
      const on = ans.dir === v;
      if (ans.m != null && (on || dirOf(ans.m, ans.o) !== v)) { delete ans.m; delete ans.o; delete ans.cs; ans.scorers = []; toast('התוצאה המדויקת נוקתה כי היא לא מתאימה לכיוון'); }
      if (on) delete ans.dir; else ans.dir = v;
      change(); draw(); if (!on) autoNext('dir');
    },
    st: (x) => {
      const ht = qs(S.open)[qi] === 'ht', s = x[0], a = { m: 0, o: 0, ...(ht ? ans.ht : ans.m != null ? { m: ans.m, o: ans.o } : {}) };
      a[s] = Math.max(0, Math.min(9, a[s] + (x[1] === '+' ? 1 : -1)));
      if (ht) ans.ht = a; else setExact(a.m, a.o);
      change(); draw(); $(s === 'm' ? '#jm' : '#jo').classList.add('bump');
    },
    cdp: (i) => { const k = qs(S.open)[qi], v = CARD_ANS[k][i], on = ans[k] === v; if (on) delete ans[k]; else ans[k] = v; change(); draw(); if (!on) autoNext(k); }, // §948
    num: (x) => { const v = Math.min(30, (+ans.bonusQ || 0) + (x === '+' ? 1 : -1)); if (v < 1) delete ans.bonusQ; else ans.bonusQ = String(v); change(); draw(); $('#bn').classList.add('bump'); },
    pick1: (i) => {
      const k = qs(S.open)[qi], v = k === 'bonusQ' ? S.open.bonusQ.options[i] : 'YN'[i], on = ans[k] === v;
      if (on) delete ans[k]; else ans[k] = v;
      change(); draw(); if (!on && k !== 'bonusQ') autoNext(k); // §884: שאלת הבונוס (האחרונה) מחכה ל"הבא" - לא קופצים לסיכום
    },
    pl: (...p) => {
      const n = p.join(':'), k = qs(S.open)[qi], q = $('#ps').value, y = $('#pl').scrollTop;
      if (k === 'scorers') { ans.scorers = ans.scorers.slice(0, ans.m); if (ans.scorers.length >= ans.m) { toast('כל השערים כבר קיבלו כובש'); return; } ans.scorers.push(n); change(); draw(); return; }
      const off = ans[k] === n; if (off) delete ans[k]; else ans[k] = n;
      if (one && !off) autoNext(k);
      change(); draw(); $('#ps').value = q; players(q.trim()); $('#pl').scrollTop = y;
    },
    unpick: (i) => { ans.scorers = ans.scorers.slice(0, ans.m); ans.scorers.splice(+i, 1); change(); draw(); },
    edit: (i) => {
      const L = qs(S.open);
      if (sum) one = { owed: new Set(L.filter((k, j) => j !== +i && has(k))) }; else one?.owed.add(L[qi]);
      sum = false; qi = +i; draw(); $('#app').scrollTop = 0; }, prevq: () => step(-1), nextq: () => step(1),
    send: async (to) => {
      if (sending) return; sending = true; try { await send(to); } finally { sending = false; } // לחיצה כפולה לא חוזרת פעמיים אחורה
    },
    // §922: מליגת החברים לאתגר. הניחוש והסיכום נפתחים מעל הליגה; החידון בשכבה שלו, וממנו חוזרים לליגה
    duo: async (g, what) => { const id = cur().p?.id; if (g === 'q') { await leaveStack(); return quiz.play(`q:${what}`, id); } return what === 'reveal' ? go('reveal', { id: S.last?.id }) : go(what); },
    qplay: async () => { const a = quiz.duo()?.rows.find((x) => x.k === 'q')?.x[3]; await leaveStack(); return quiz.play(a, null); }, // §932 מהסיכום ישר לחידון
    champ: async (id) => { const text = FR.champText(group(id)), url = shareBase.replace(/league=$/, 'pred=yl'); if (!text) return; try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('הועתק'); } } catch (e) { if (e.name !== 'AbortError') toast(text, 4000); } }, // §932
    saidall: () => { cur().p = { ...cur().p, said: 1 }; show(true); },
    whall: () => { cur().p = { ...cur().p, all: 1 }; show(true); },
    peek: async () => {
      code = $('#cdIn').value.trim().toUpperCase(); if (code.length !== 6) return fail('הקוד צריך להיות 6 תווים');
      try { const v = await peek(code); if (v.member) { go('league', {}, true); toast('אתה כבר בליגה הזאת'); } else show(); } catch (e) { fail(e.message); }
    },
    othercode: () => { S.invite = null; code = ''; mem.set('invite', null); show(); },
    joinlg: async () => { if (!joined()) { go('signup'); return; } try { const r = await enterInvite(); go('group', { id: r.leagueId }, true); toast(r.already ? 'אתה כבר בליגה הזאת' : `הצטרפת לליגה "${r.name}"`); } catch (e) { fail(e.message); } },
    make: async () => { const n = $('#lgName').value.trim(); if (n.length < 2) return fail('צריך לתת לליגה שם, לפחות 2 תווים'); try { const r = await call({ action: 'create', name: n, reqId: [...crypto.getRandomValues(new Uint8Array(20))].map((x) => (x % 36).toString(36)).join('') }); await regroup(); go('group', { id: r.leagueId }, true); sheet('invite', r.leagueId); } catch (e) { fail(e.message); } },
    // §918: שומר רק מה שהשתנה. קודם השם הראשי (מתעדכן גם בחידון ובליגות), ואז השם בכל ליגה. שגיאה מוצגת ליד השדה שלה
    savenames: async () => {
      const err = (k, m) => { const e = A.r.querySelector(`[data-nerr="${k}"]`); if (e) { e.textContent = m || ''; e.style.display = m ? 'block' : 'none'; if (m) e.scrollIntoView({ block: 'center' }); } };
      const main = $('#nmMain').value.trim(), was = S.profile.nickname, jobs = [];
      A.r.querySelectorAll('[data-nerr]').forEach((e) => { e.style.display = 'none'; });
      let bad = null; const c = await pc.checkNickname(main); if (!c.ok) { err('main', c.reason); bad = 1; }
      for (const el of A.r.querySelectorAll('[data-lg]')) {
        const l = group(el.dataset.lg), m = l?.members[uid]; if (!m) continue;
        const raw = el.value.trim(), want = raw === main ? '' : raw, cur = m.own ? m.name : '';
        if (want === cur) continue;
        if (want) { const k = await pc.checkNickname(want); if (!k.ok) { err(l.id, k.reason); bad = 1; continue; } }
        jobs.push({ id: l.id, name: want });
      }
      if (bad) return;
      if (main === was && !jobs.length) return toast('אין שינוי לשמור');
      let blocked = false, partial = false;
      if (main !== was) {
        try { await timed(pc.saveProfile({ nickname: main, pushOptIn: !!S.profile.pushOptIn })); } catch (e) { return err('main', denied(e)); }
        S.profile = { ...S.profile, nickname: main };
        try { blocked = !!(await call({ action: 'syncName' }))?.blocked; } catch { partial = true; }
      }
      const errs = [];
      for (const j of jobs) { try { await call({ action: 'myName', leagueId: j.id, name: j.name }); } catch (e) { errs.push([j.id, e.message]); } }
      const typed = Object.fromEntries([...A.r.querySelectorAll('[data-lg]')].map((e) => [e.dataset.lg, e.value]));
      await regroup().catch(() => {}); onChange?.();
      if (cur().id !== 'names') return;
      show(true); await new Promise((r) => setTimeout(r, 0));
      for (const [k, m] of errs) { const el = A.r.querySelector(`[data-lg="${k}"]`); if (el) el.value = typed[k]; err(k, m); }
      toast(blocked ? 'השם הזה לא אפשרי. עד שייבחר שם אחר יופיע "אוהד"' : errs.length ? 'חלק מהשמות לא נשמרו' : partial ? 'השם הראשי נשמר, אבל עוד לא התעדכן בליגות. כדאי לנסות שוב' : 'השמות נשמרו', blocked || errs.length || partial ? 4500 : 2200);
    },
    rename: async (id) => { try { await call({ action: 'rename', leagueId: id, name: $('#lgRen').value.trim() }); await regroup(); show(true); toast('השם נשמר'); } catch (e) { fail(e.message); } },
    remove: async (id, u) => { try { await call({ action: 'remove', leagueId: id, memberUid: u }); await regroup(); await closeSheet(); show(true); toast('הוסר מהליגה. הניקוד שלו נשאר בטבלה הכללית', 2600); } catch (e) { fail(e.message, '#serr'); } },
    leave: async (id) => { const n = group(id).name, solo = group(id).memberUids.length === 1; try { await call({ action: 'leave', leagueId: id }); await regroup(); await closeSheet(); go('league', {}, true); toast(solo ? `הליגה "${n}" נמחקה` : `יצאת מ"${n}"`); } catch (e) { fail(e.message, '#serr'); } },
    pic: (id) => sheet('pic', id),
    phsave: () => { if (ph.cv) try { ph.data = cropPhoto(ph.cv, 960, 500, 130000, ph.pos); } catch (e) { return fail(e.message, '#serr'); } return ph.data && savePhoto(ph.data.split(',')[1]); }, phdel: () => savePhoto(null), phgen: () => savePhoto(null, true), tie: (p, n, cut) => toast(tieText(p, n, cut), 3500),
    report: async (x) => { try { await call({ action: 'report', ...(x === 'img' ? { what: 'photo', photo: repNow.photo } : repNow.body) }); await closeSheet(); toast('תודה, נבדוק ונטפל', 3000); } catch (e) { fail(e.message, '#serr'); } },
    share: async (id) => {
      const l = group(id), url = shareBase + codeOf(l), text = FR.inviteText(l); // §904 (רמי): בלי הקוד - הקישור מספיק
      try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('ההזמנה הועתקה'); } } catch (e) { if (e.name !== 'AbortError') toast(`הקוד לשליחה: ${codeOf(l)}`, 4000); }
    },
    copylink: async (c) => { const u = shareBase + c; try { await navigator.clipboard.writeText(u); toast('הקישור הועתק'); } catch { toast(u, 5000); } }, // §903
    copy: async (c) => { try { await navigator.clipboard.writeText(c); toast('הקוד הועתק'); } catch { toast(`הקוד: ${c}`, 4000); } },
    push: () => { const el = $('[data-a="push"]'), on = !pushOn(); el.setAttribute('aria-checked', on); el.querySelector('.sw').classList.toggle('on', on); },
    saveme: async () => {
      try { await timed(pc.saveProfile({ nickname: S.profile.nickname, pushOptIn: pushOn() })); S.profile = await pc.getProfile(); await closeSheet(); if (stack.length) show(true); else onChange?.(); toast('נשמר'); } catch (e) { fail(denied(e), '#serr'); }
    },

  };
  async function onClick(e) {
    if (e.target.id === 'ov') { closeSheet(); return; }
    const b = e.target.closest?.('[data-a]'); if (!b || b.dataset.busy) return;
    const [a, ...x] = b.dataset.a.split(':'), r = ACT[a](...x);
    if (!r?.then) return;
    b.dataset.busy = '1'; const dim = setTimeout(() => { b.style.opacity = '.5'; }, 150);
    try { await r; } catch (err) { console.error('pred action', a, err); toast('משהו השתבש. אפשר לנסות שוב', 3000); } finally { clearTimeout(dim); delete b.dataset.busy; b.style.opacity = ''; }
  }
  A.r.addEventListener('click', onClick); C.r.addEventListener('click', onClick);
  A.r.addEventListener('input', (e) => { if (e.target.id === 'ps') players(e.target.value.trim()); if (e.target.id === 'mn') typeMinute(e.target); if (e.target.id === 'nick') keep(); if (e.target.id === 'bd') typeBirth(e.target); });
  A.r.addEventListener('change', (e) => { if (e.target.id === 'sgf') signPhoto(e.target.files?.[0]); if (e.target.id === 'phf') { pickPhoto(e.target.files?.[0]); e.target.value = ''; } }); A.r.addEventListener('error', onErr, true); // §923
  A.r.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; const a = { cdIn: 'peek', lgName: 'make', nick: 'signup', bd: 'signup', nmMain: 'savenames', mn: 'nextq' }[e.target.id]; if (a) $(`[data-a="${a}"]`)?.click(); });
  // חזרה לאפליקציה: רענון לכל היותר פעם בדקה. מסך שממלאים בו לא מתחלף מתחת לידיים
  const sig = () => (S.ready && S.on ? phase() + (S.open?.id || '') : '');
  async function refresh() { const was = sig(); await load(); drawCard(); if (stack.length && !sheetOn && (cur().id === 'league' || (cur().id === 'predict' && sig() !== was))) show(true); }
  const onVis = () => { if (document.hidden) saver?.s.flush(); else if (Date.now() - loadedAt > 60000) refresh().catch(() => {}); };
  const onNet = () => { showSave(); drawCard(); };
  window.addEventListener('popstate', onPop); document.addEventListener('visibilitychange', onVis); window.addEventListener('online', onNet); window.addEventListener('offline', onNet);

  // pred = '1' (בית הליגה) או מזהה משחק (הסיכום שלו). league = קוד הזמנה מקישור
  async function open({ pred, league } = {}) {
    await ready; if (!S.on) return false;
    if (/^0/.test(league || '')) league = ''; // קישור בדיקה: הכניסה כבר טופלה ב-home.js, כאן רק פותחים
    const c = String(league || (!joined() && mem.get('invite')) || '').toUpperCase();
    if (c && member.approved === false) mem.set('invite', c); // עוד לא אושר: ההזמנה מחכה במכשיר, ונפתחת בכניסה הראשונה אחרי האישור
    else if (c) {
      try { const v = await peek(c); code = c; if (v.member && league) toast('אתה כבר בליגה הזאת'); } catch (e) { if (!(e.message === NET)) mem.set('invite', null); if (league) toast(e.message, 3500); }
      if (S.invite) { go('code'); return true; }
    }
    if (pred && pred !== '1' && joined()) go('reveal', { id: pred }); else go('league');
    return true;
  }
  const ready = load().then(drawCard).catch((e) => { console.error('pred load', e); return e; }); // מוחזר ל-home.js: אם הוצג "הליגה נטענת" הוא הופך ל"לנסות שוב", אחרת הכרטיס פשוט לא מופיע
  return {
    ready, refresh, open,
    spoil, roundPart, warmLeagues: () => { if (S.profile?.leagueIds?.length && Date.now() - lgAt > 60000) loadLeagues(); }, // §918: הליגות נטענות כבר כשנכנסים ל-Yellow League
    // §874 Yellow League: הכרטיס המשותף קורא מכאן את המצב, וקופץ ישר למסך
    mid: () => S.open?.id || S.last?.id || S.next?.id || null, // §991
    go: async (id, p) => { await ready; if (!S.on) return; go(id, p || {}); },
    // §920 למסך הליגה: גיליון (התראות / חוקי ניקוד / דיווח), הטבלה הכללית והתקופה
    sheet: async (k, ...a) => { await ready; if (!S.on || (k === 'invite' && !(await getGroup(a[0])))) return; sheet(k, ...a); }, table: (t, rid, insP) => tableBody(t, rid, insP), rounds: () => pc.rounds(S.settings.seasonId), inside: (x) => call({ action: 'inside', ...x }), avatar: av, rank: () => pc.season(S.settings.seasonId), when, period: () => S.settings?.periods?.[0] || null,
    snap: () => ({ leagues: S.profile ? lgView() : null, on: S.on, ready: S.ready, joined: joined(), profile: S.profile, open: S.open, last: S.last, next: S.next, me: S.me, score: S.score, lastRes: S.lastRes, lastPred: S.lastPred,
      n: S.open && S.profile ? baseDone() : 0, total: S.open ? base().length : 5, qn: qn(), bonusLeft: bonusLeft(), guess: S.open ? guess(ans, S.open) : '', lastGuess: S.last ? guess(S.lastPred, S.last) : '', offline: unsaved() && offline(), unsaved: unsaved() }),
    destroy() { dead = true; saver?.s.flush(); clearInterval(clock); window.removeEventListener('popstate', onPop); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', onNet); window.removeEventListener('offline', onNet); A.h.remove(); C.h.remove(); document.documentElement.style.overflow = ''; },
  };
}
