// Yellow League (§874, שלב 2) - הכרטיס המשותף במסך הבית, בית Yellow League, ומסכי חידון המכביסטים. נבנה ל-predictions/yl.js.
// נטען מ-predictions/home.js רק כש-settings/quiz פתוח לאוהד הזה. אחרת הניחוש הצהוב מציירת את הכרטיס שלה בדיוק כמו קודם.
// העיצוב והנוסחים: הדמו המאושר (_private/predictions/unified-demo/src/app.mjs). הנתונים: השרת של שלב 1 (§873).
// mountYellowLeague({ card, F, db, uid, member, pred, api, settings, assets, termsUrl }) → { ready, refresh, destroy }
//   pred      המופע של הניחוש הצהוב (mountPredictions עם yl:true), או null כשהניחושים סגורים לאוהד הזה
//   api       POST /quiz/league (makeApi). settings = settings/quiz שכבר נקרא
// שום זמן או ניקוד לא מחושב כאן: השעון מציג את הדדליין של השרת, והניקוד מגיע מוכן אחרי הפרסום.
import { isDerby, label, against, toward, gameOf, quizTitle } from '../engine/derby.mjs';
import { txFor, teaseFor } from '../engine/hometx.mjs'; // §1062, §1082, §1085
import { prizeIn } from '../engine/prizes.mjs'; // §1085
import { CSS } from './fan-css.mjs';
import { YL_CSS } from './yl-css.mjs';
import { UI_CSS, CUP, TROPHY, TICKET, inviteBlock, nextBar, vsFan, fitTiles } from './ui.mjs';
import { FIXTURES } from './fixtures.mjs';
import { createPromo, PROMO_CSS, onScreen, SEEN_MS, TICK_MS } from './promo.mjs'; // §1077
import { cfgOf, kindOf, visitOf, seedOf, withSeed, bigNow, VISIT_MS } from '../engine/homecard.mjs'; // §1081
import { createQuizClient, sendable, fmtAnswer, rightAnswer, GRACE_MS, MAX } from './quiz-client.mjs';
import { nicknameProblem } from './pred-client.mjs';
import { createAvatars, rkHtml, tieText, zeroRows, placeLine, delta, own } from './photos.mjs';

const TZ = 'Asia/Jerusalem';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P10 = (n) => (n == null ? '-' : String(Math.round(n) / 10)); // ניקוד הניחושים נשמר ×10 (§871)
// §885: "=1" בשוויון נשאר צמוד ובסדר הנכון גם בשורה עברית (בלי bdi הסימן קפץ לשורה אחרת / לצד השני)
const rankTxt = (r) => (r?.pos == null ? '-' : `<bdi dir="ltr" style="white-space:nowrap">${own(r).pos}</bdi>`); // §969 המקום האישי
const sv = (p, a = 'stroke-width="2.2"') => `<svg viewBox="0 0 24 24" fill="none" stroke="#0A2A66" ${a} aria-hidden="true">${p}</svg>`;
const SVG = {
  lock: '<svg viewBox="0 0 24 24" fill="#0A2A66" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#0A2A66" stroke-width="2.4"/></svg>',
  check: sv('<path d="m5 12 5 5 9-10"/>', 'stroke-width="3"'),
  people: sv('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2c2.9.2 5 2.2 5 5"/>'),
  cal: sv('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="#FFD400" stroke-width="2.4" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  home: sv('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),
  info: sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  off: sv('<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0"/><path d="M3 3l18 18"/>'),
};
const JER = (fill, n) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M32 10 44 6q6 8 12 0l12 4 22 16-10 16-10-6v56H30V36l-10 6L10 26z" fill="${fill}" stroke="#0A2A66" stroke-width="3" stroke-linejoin="round"/><text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="36" font-weight="900" fill="${fill === '#FFD400' ? '#0A2A66' : '#fff'}" font-family="Rubik,Arial">${n}</text></svg>`;
const NEW_ALL = Date.parse('2027-01-06T00:00:00+02:00'); // §975 התגית "חדש" על "הליגה של כולם" - שבועיים
const QT = { next: 'הניחוש נשמר', join: 'הצטרפות לחידון המכביסטים', ready: 'לפני החידון', q: 'חידון המכביסטים', done: 'החידון הושלם', results: 'תוצאות החידון', round: 'סיכום המחזור', table: 'טבלאות ודירוג', mine: 'החידונים הקודמים', contests: 'תחרויות' };
const NET = 'אין חיבור. אפשר לנסות שוב';

export function mountYellowLeague({ card, F, db, uid, member = {}, pred = null, api, settings, assets = '/predictions/', termsUrl = '/predictions/quiz-terms.md', now = () => Date.now(), hosts = [], waitFor = null, home: homeCfg, homeSeed = null, homeTx = null, prizes: roundPrizes = null, onView = () => {}, onMark = () => {} }) {
  const qc = createQuizClient(F, db, uid, { api, now });
  const ms = qc.ms, sid = settings.seasonId, HC = cfgOf(homeCfg), SD = seedOf(homeSeed, uid); // §1081 settings/predictions.home, §1082 homeSeed
  const TX = (m, k, f, d) => { const v = txFor(m, k, f, homeTx); return v ? esc(v) : d; }; // §1082, §1085 מה שרמי כתב: למשחק, מול היריבה או קבוע. אחרת הטקסט המובנה
  // §874: תמונת שאלה. '/quiz/img?...' (חתומה מהשרת) או 'qimg:<id>' (בחשיפה אחרי הפרסום) ← כתובת הוורקר; לא נטענה = הכתובת הבאה (גם כתובת-המילוט)
  const qimgPath = (src, mid) => { const m = /^qimg:([0-9a-f]{16})$/.exec(src || ''); return m ? `/quiz/img?m=${encodeURIComponent(mid)}&i=${m[1]}` : src || ''; };
  const qimgTag = (src, mid, cls = '', lazy = false) => { const p = qimgPath(src, mid), rel = p.startsWith('/'); return `<img${cls ? ` class="${cls}"` : ''} src="${esc(rel ? (hosts[0] || '') + p : p)}"${rel ? ` data-qp="${esc(p)}" data-qh="0"` : ''} alt=""${lazy ? ' loading="lazy"' : ''}>`; };
  const onImgErr = (e) => { const im = e.target; if (im?.tagName !== 'IMG' || !im.dataset.qp) return; const k = +im.dataset.qh + 1; if (k < hosts.length) { im.dataset.qh = k; im.src = hosts[k] + im.dataset.qp; } };
  const img = (n) => `${assets}${n}`, BULL = (k) => img(`bull-${k}.webp`);
  const ICO = { ball: `<img src="${img('ball-yellow.webp')}" alt="">`, wreath: `<img src="${img('wreath-navy.webp')}" alt="">` };
  const S = { ready: false, profile: null, nick: null, quizzes: [], contests: [], me: null, att: {}, res: {}, pm: {}, off: false, fb: {} };
  let dead = false;

  /* ───── זיכרון במכשיר: רק "החידון הזה כבר הושלם", כדי לא לשאול את השרת בכל כניסה ───── */
  const lk = (k) => `yz_quiz_${uid}_${k}`;
  const memGet = (k) => { try { return JSON.parse(localStorage.getItem(lk(k))); } catch { return null; } };
  const memSet = (k, v) => { try { if (v == null) localStorage.removeItem(lk(k)); else localStorage.setItem(lk(k), JSON.stringify(v)); } catch { /* חסום */ } };

  /* ───── תאריכים (שעון ישראל, לפי שעון השרת) ───── */
  const t0 = () => qc.serverNow();
  const fmt = (t, o) => new Intl.DateTimeFormat('he-IL', { timeZone: TZ, ...o }).format(new Date(ms(t)));
  const wday = (t) => fmt(t, { weekday: 'long' }).replace('יום ', '');
  const hour = (t) => fmt(t, { hour: '2-digit', minute: '2-digit', hour12: false });
  const dm = (t) => fmt(t, { day: 'numeric', month: 'numeric' });
  const dayKey = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(ms(t)));
  const monthName = (ym) => (ym ? new Intl.DateTimeFormat('he-IL', { month: 'long', timeZone: 'UTC' }).format(new Date(ym + '-15T12:00:00Z')) : '');
  const lockWord = (t) => (dayKey(t) === dayKey(t0()) ? 'היום' : dayKey(t) === dayKey(t0() + 864e5) ? 'מחר' : `ב${wday(t)}`);
  // §918 (רמי): עד מתי אפשר למלא/לשנות את הניחוש - היום והשעה של הנעילה, ולא "נשמר לבד" / "שריקת הפתיחה"
  const till = (t) => (dayKey(t) === dayKey(t0()) ? `היום ב-${hour(t)}` : `${wday(t)} ${dm(t)} ב-${hour(t)}`);
  // הנעילה ב-00:00 ביום המשחק = "עד 23:59" ביום שלפני
  // §879: נעילה ידנית (למשל 16:00 ביום המשחק) - השעה האמיתית מ-lockAt, לא מחושבת מהשריקה
  const lockMidnight = (lockAt) => hour(ms(lockAt) - 1) === '23:59';
  const quizClose = (lockAt) => { if (!lockMidnight(lockAt)) { const L = ms(lockAt); return `אפשר לשחק עד ${dayKey(L) === dayKey(t0()) ? 'היום' : `${wday(L)} ${dm(L)}`} ב-${hour(L)}`; } const d = ms(lockAt) - 1; return dayKey(d) === dayKey(t0()) ? 'אפשר לשחק עד הלילה ב-23:59' : `אפשר לשחק עד ${wday(d)} ${dm(d)} ב-23:59`; };
  // §885: "11.12 עד 10.1" - כל תאריך ב-bdi, אחרת בשורה עברית "11.12–10.1" התהפך ונקרא "11.1–12.12"
  const dd = (k) => `<bdi dir="ltr">${k.split('-').reverse().slice(0, 2).map(Number).join('.')}</bdi>`;
  const dates = (c) => `${dd(c.from)} עד ${dd(c.to)}`;

  /* ───── טעינה ───── */
  const quizOf = (id) => S.quizzes.find((x) => x.matchId === id) || null;
  let loading = null, loadedAt = 0;
  const load = () => (loading ||= doLoad().finally(() => { loading = null; }));
  async function doLoad() {
    const [profile, quizzes, contests, nick] = await Promise.all([qc.profile(), qc.near(sid), qc.contests(sid), qc.gameNick().catch(() => null)]);
    Object.assign(S, { profile, quizzes, contests, nick });
    const t = t0(), live = quizzes.filter((q) => ['open', 'locked', 'published', 'cancelled', 'approved'].includes(q.status) && ms(q.lockAt) > t - 4 * 864e5);
    const pmsP = Promise.all(live.filter((q) => !(q.matchId in S.pm)).map(async (q) => { S.pm[q.matchId] = await qc.match(q.matchId).catch(() => null); }));
    if (profile) {
      await Promise.all([qc.me(sid).then((x) => { S.me = x; }), ...live.map(async (q) => {
        if (q.status === 'published') { if (!(q.matchId in S.res) || !S.res[q.matchId]) S.res[q.matchId] = (await qc.result(q.matchId)) || null; return; }
        if (!['open', 'locked'].includes(q.status)) return;
        if (memGet('done_' + q.matchId)) { S.att[q.matchId] = { done: true }; return; }
        // §919: לא מעכב את הליגה מעבר ל-2.5 שניות. תשובה שמאחרת מעדכנת את המסך כשהיא מגיעה
        const st = qc.state(q.matchId).then((r) => { S.att[q.matchId] = r.attempt || null; if (r.attempt?.done) memSet('done_' + q.matchId, 1); }, (e) => { if (e.code === 'closed') S.off = true; else S.att[q.matchId] ??= undefined; });
        let late = false; await Promise.race([st, new Promise((r) => setTimeout(() => { late = true; r(); }, 2500))]);
        if (late) st.then(() => { if (!dead) drawCard(); });
      })]);
    }
    await pmsP; // §918: פרטי המשחקים, המקום שלי ומצב החידון יוצאים יחד ולא אחד אחרי השני
    S.ready = true; loadedAt = Date.now();
    try { const mm = model().m; if (mm && (profile || model().p?.joined)) fbLoad(mm.id); } catch {} // §915
    finishPend();
  }

  /* ───── מודל: המשחק שהכרטיס מראה, ומה המצב של כל ליגה (4 מצבי חברות × פעולה עצמאית) ───── */
  // fwd (§932, רמי: "תמיד המחזור הבא למעלה, ומתחתיו התוצאות"): מסך הליגה וליגת החברים מדלגים על מצב התוצאות ומראים את המחזור הבא,
  // גם כשעוד לא נפתח. התוצאות עצמן - בכרטיס הסיכום (lastSum). אותו כלל גם בכרטיס של דף הבית
  function model(fwd) {
    const t = t0(), P = pred?.snap?.(), pOn = !!(P && P.on && P.ready);
    const withPm = (m) => m && { ...(S.pm[m.id || m.matchId] || {}), ...m, id: m.id || m.matchId };
    let m = null, cycle = 'pause', skip = false;
    if (pOn) {
      const { open, last, next } = P;
      const res = last?.status === 'published' && !open && t - ms(last.publishedAt || last.kickoff) < 24 * 36e5; skip = !!fwd && res;
      if (res && !fwd) { m = last; cycle = 'results'; }
      else if (open) { m = open; cycle = 'open'; }
      else if (last && ['open', 'locked', 'pending'].includes(last.status)) { m = last; cycle = 'locked'; }
      else if (next) { m = next; cycle = 'soon'; }
    }
    // החידון נפתח באישור, לפעמים לפני הניחושים, ונשאר ונספר גם כשהמשחק נדחה או בוטל: אם בצד הניחושים אין כלום פעיל - החידון מוביל
    if (cycle === 'soon' || cycle === 'pause') {
      const qOpen = S.quizzes.find((x) => x.status === 'open' && ms(x.lockAt) > t);
      const qLast = S.quizzes.filter((x) => (['locked', 'published'].includes(x.status) || (x.status === 'open' && ms(x.lockAt) <= t)) && t - ms(x.lockAt) < 2 * 864e5 && !(fwd && (x.status === 'published' || (P?.last?.id === x.matchId && P.last.status === 'published')))).pop();
      const qSoon = S.quizzes.find((x) => x.status === 'approved' && ms(x.lockAt) > t);
      const qz = qOpen || qLast || (!m && qSoon);
      if (qz && (!m || qz.matchId !== m.id || qOpen)) {
        const pm = S.pm[qz.matchId];
        m = { ...(P?.next?.id === qz.matchId ? P.next : {}), ...withPm({ matchId: qz.matchId, opponent: qz.opponent, kickoff: pm?.kickoff || qz.kickoff }) };
        cycle = pm?.status === 'cancelled' ? 'cancelled' : qz.status === 'published' && t - ms(qz.publishedAt) < 24 * 36e5 ? 'results' : qOpen ? (cycle === 'soon' ? 'soon' : 'quiz') : qz === qSoon ? 'soon' : 'locked';
      }
    }
    m = withPm(m);
    const qz = m && quizOf(m.id);
    // ניחושים
    let p = null;
    if (pOn) {
      p = { joined: P.joined, me: P.me, P };
      if (!m) p.state = skip ? 'soon' : 'pause';
      else if (cycle === 'cancelled' || m.status === 'cancelled') p.state = 'cancelled';
      else if (P.open?.id === m.id) { p.n = P.n; p.total = P.total; p.state = P.n >= P.total ? 'full' : P.n ? 'partial' : 'none'; p.lockAt = P.open.lockAt; }
      else if (P.last?.id === m.id) p.state = m.status === 'void' ? 'void' : m.status === 'published' ? (P.score ? 'results' : 'missed') : P.lastPred ? 'locked' : 'missed';
      else p.state = 'soon';
      p.score = P.last?.id === m?.id ? P.score : null;
    }
    // ידע
    const q = { joined: !!S.profile, me: S.me, qz };
    if (!m) q.state = skip ? 'soon' : 'pause';
    else if (!qz || qz.status === 'skipped' || qz.status === 'draft') q.state = cycle === 'soon' && !qz ? 'soon' : 'none';
    else if (qz.status === 'approved') q.state = 'soon';
    else if (qz.status === 'cancelled') q.state = 'cancelled';
    else if (qz.status === 'published') { q.res = S.res[m.id]; q.state = q.res ? 'results' : 'missed'; }
    else {
      const a = S.att[m.id], isOpen = qz.status === 'open' && t < ms(qz.lockAt);
      q.a = a; q.lockAt = qz.lockAt;
      q.state = isOpen ? (!a ? 'todo' : a.done ? 'done' : 'going') : a ? 'done' : 'missed'; // §879: בלי תקרת 120 שניות
    }
    if (q.joined && S.off) q.state = 'pause';
    return { t, m, cycle, p, q, skip, result: cycle === 'results' && P?.last?.id === m?.id ? P.lastRes?.result : null };
  }

  // המחזור שעליו פועלים בחידון: כשהבית עוד על התוצאות והחידון הבא כבר פתוח - הבא
  const actM = () => { const n = model(true); return n.q.qz?.status === 'open' && ms(n.q.qz.lockAt) > n.t ? n : model(); };

  /* ───── קטעים משותפים ───── */
  const prizeContest = () => S.contests.find((c) => c.prize && c.to >= dayKey(t0())) || null;
  // §1085 (רמי, 1.1): "כל מחזור פרס". settings/predictions.prizes, על חידון המכביסטים בלבד. משחק שבוטל או שאין בו חידון - בלי פרס
  const roundPrize = (m) => (m && m.status !== 'cancelled' ? prizeIn(roundPrizes, m) : null);
  const RP = (M = model(true)) => (M.cycle === 'cancelled' || ['none', 'cancelled', 'pause', 'results'].includes(M.q.state) ? null : roundPrize(M.m));
  // §874 (רמי 16.12): פרס קבוע לאלוף העונה - ליד טבלת העונה בלבד, בלי התחייבות למשחק מסוים (תקנון סעיף 6)
  const SP = () => { const p = settings.seasonPrize; return p && p.title && p.text ? p : null; }; // settings/quiz.seasonPrize - משתנה בלי פריסה; בלי השדה לא מוצג כלום
  const seasonPrz = () => { const p = SP(); return p ? `<div class="prz">${CUP}<div><b>${esc(p.title)}</b><span>${esc(p.text)}</span>${p.note ? `<small>${esc(p.note)}</small>` : ''}</div></div>` : ''; };
  const przHtml = (extra = '') => { const c = prizeContest(); return c ? `<div class="prz">${CUP}<div><b>תחרות עם פרסים</b><span>${esc(c.name)} · ${esc(c.prize)}</span><small>${dates(c)} · התנאים מתפרסמים לפני שהתחרות מתחילה</small>${extra}</div></div>` : ''; };
  // §880 (רמי 16.12): בדף הבית ובכרטיס של ה-hub - רק פרס החודש, רק למי שעוד לא בחידון המכביסטים, ובתוך הבלוק של חידון המכביסטים.
  // פרס אלוף העונה לא מופיע בדף הבית בכלל - רק בפנים, באזור הפרסים ובטבלת העונה
  // §880 (רמי 17.12): תיבה נמוכה - שורת כותרת ("פרס החודש הראשון בחידון המכביסטים" כשהתחרות נקראת "החודש…") ושורת הפרס, בלי שורת תאריכים
  // §886 (רמי): בבית חידון המכביסטים - תיבה אחת לכל הפרסים. התחרות הפעילה ("החודש הראשון") מודגשת בצהוב, השאר טקסט רגיל
  // §932 (רמי 20.12: "יותר חד וחגיגי, פחות מלל"): שני כרטיסים זה לצד זה, רק שם הפרס ומה זוכים. כל השאר בלחיצה
  // רמי: "בדרבי או בחיפה - זה כל השווה". short = שורה קטנה | שורה גדולה. טקסט פרס אחר בהגדרות - מוצג כמו שהוא
  const spShort = (s) => { const [a, b] = String(s.short || (/^כרטיס למשחק חוץ/.test(s.text) && /חיפה/.test(s.text) && /דרבי/.test(s.text) ? 'כרטיס למשחק חוץ|בדרבי או בחיפה' : s.text)).split('|'); return b ? `<u>${esc(a)}</u>${esc(b)}` : esc(a); };
  const spName = (s) => String(s.title).replace(/^פרס\s+/, '');
  const przCard = (cls, act, art, name, big, small) => `<button class="pzc ${cls}" data-a="sheet:${act}" aria-label="${name}: ${big.replace(/<[^>]+>/g, ' ').trim()}. לפרטים">${art}<i aria-hidden="true">i</i><small>${name}</small><b class="${small ? 't' : ''}">${big}</b></button>`;
  const przAll = () => { const c = prizeContest(), s = SP(), r = RP(); if (!c && !s && !r) return ''; const x = c && /^([\d,.]+\s?(?:₪|ש"ח))/.exec(String(c.prize).trim()); return `<div class="przall"><div class="pah"><b>הפרסים</b></div>${r ? `<button class="pzf rnd" data-a="sheet:rnp" aria-label="פרס המחזור: ${esc(r.t)}. לפרטים">${przRound(r)}<i aria-hidden="true">i</i></button>` : ''}<div class="pzg ${c && s ? '' : 'one'}">${c ? przCard('', `ctm:${esc(c.id)}`, TROPHY, esc(c.name), esc(x ? x[1] : c.prize), !x) : ''}${s ? przCard('gold', 'szp', TICKET, esc(spName(s)), spShort(s), 1) : ''}</div></div>`; };
  // §932 (רמי 20.12: "חגיגי קצת יותר, לא בלבן"): הסכום בגדול, והשאר בשורה קטנה. פרס בלי סכום - הטקסט עצמו בגדול
  const przIn = (c) => { const nm = String(c.name || '').trim(), x = /^([\d,.]+\s?(?:₪|ש"ח))\s*(.*)$/.exec(String(c.prize).trim()); return `${TROPHY}<div><small>פרס ${/^החודש/.test(nm) ? esc(nm) : 'החודש'}</small><b class="${x ? '' : 't'}">${esc(x ? x[1] : c.prize)}</b>${x?.[2] ? `<span>${esc(x[2])}</span>` : ''}</div>`; };
  const przRound = (r) => `${TROPHY}<div><small>פרס המחזור בחידון</small><b class="t">${esc(r.t)}</b></div>`;
  const przJoin = () => { const r = RP(), c = prizeContest(); return r ? `<div class="pzf">${przRound(r)}</div>` : c ? `<div class="pzf">${przIn(c)}</div>` : ''; }; // §1085 פרס המחזור קודם לפרס החודש
  // §886 (רמי): בלי סלוגן ('בואו נראה כמה אתם באמת מכביסטים') - שורה פשוטה שאומרת מה זה, באותו קול לשני המשחקים
  const nP = () => pred?.snap?.().qn || 5, descP = () => `${nP()} ניחושים על המשחק הקרוב: תוצאה, כובשים ועוד. טבלה וליגות חברים.`, DESC_Q = '5 שאלות על מכבי והיריבה לפני כל משחק. שעון לכל שאלה.';
  const versus = (m) => (isDerby(m.opponent) ? 'הדרבי' : `מכבי <i>נגד</i> ${esc(m.opponent)}`);
  const whereWhen = (m) => `${wday(m.kickoff)} ${dm(m.kickoff)} · ${hour(m.kickoff)} · <span style="white-space:nowrap">${SVG.pin}${esc(m.home ? 'בלומפילד' : m.stadium || 'חוץ')}</span>`;
  // נדחה: לפני פתיחת החידון המועדים זזים (movedFrom), אחריה החידון נשאר בחלון המקורי (movedTo). בניחושים - movedFrom במשחק
  const movedKick = (M) => { const m = M.m, qz = M.q.qz; if (!m) return null; if (qz?.movedTo) return qz.movedTo; if (m.movedFrom && ms(m.movedFrom) !== ms(m.kickoff)) return m.kickoff; return null; };
  const movedLine = (k) => `<b class="pp">המשחק נדחה</b> עכשיו ב${wday(k)} ${dm(k)} · ${hour(k)}`;
  const row = (ico, b, s) => `<div class="prow"><div class="pico">${ico}</div><div class="ptxt"><b>${b}</b><span>${s}</span></div></div>`;
  // §901 (רמי): "המחזור שלך" - שני המשחקים הם מחזור אחד. מי שמילא רק אחד רואה שחסר לו חצי
  const roundOf = (M) => {
    const { m, p, q } = M;
    if (!m || !p || !q.qz || !['open', 'quiz', 'soon'].includes(M.cycle)) return null;
    const pOpen = ['none', 'partial', 'full'].includes(p.state), qOpen = q.qz.status === 'open' && ms(q.qz.lockAt) > M.t;
    if (!pOpen && !qOpen) return null;
    const pDone = p.joined && ['full', 'locked'].includes(p.state), qDone = q.joined && ['done', 'results'].includes(q.state);
    return { pDone, qDone, n: (pDone ? 1 : 0) + (qDone ? 1 : 0) };
  };
  const roundHtml = (M, sm) => {
    const r = roundOf(M); if (!r) return '';
    const pill = (on, t) => `<span class="${on ? 'on' : ''}">${on ? '' : '<i></i>'}${on ? t : 'נשאר: ' + t}</span>`; // §911: תמיד רואים מה עוד לא מילאו
    return `<div class="ylround ${sm ? 'sm' : ''}">${r.n === 2 ? '' : `<b>השלמת ${r.n} מתוך 2 אתגרים</b>`}${pill(r.pDone, 'הניחוש')}${pill(r.qDone, 'החידון')}</div>`;
  };
  // §918 (רמי): במקום התגיות עם ה-✓ - מד קטן בתוך השורה של כל אתגר: ריק / חלקי / מלא. רק כשהאתגר פתוח או הושלם
  const meter = (n, of) => `<div class="ylmt ${n >= of ? 'full' : ''}" role="img" aria-label="${n >= of ? 'הושלם' : `${n} מתוך ${of}`}"><span>${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span><bdi dir="ltr">${n}/${of}</bdi></div>`;
  const meterP = (p) => (p?.joined && ['none', 'partial', 'full'].includes(p.state) && p.total ? meter(Math.min(p.n || 0, p.total), p.total) : '');
  const meterQ = (M) => { const s = M.q.state; return !M.q.joined || !['todo', 'going', 'done'].includes(s) ? '' : meter(s === 'done' ? 5 : s === 'todo' ? 0 : Math.max(0, Math.min(4, (memGet('qn_' + M.m.id) || 1) - 1)), 5); };
  // מה עוד צריך לעשות במחזור (כולל משחק שעוד לא הצטרף אליו, כשהוא פתוח)
  const needP = (M) => !!M.p && ['none', 'partial'].includes(M.p.state) || (!!M.p && !M.p.joined && ['full', 'soon'].includes(M.p.state));
  const needQ = (M) => (M.q.joined ? ['todo', 'going'].includes(M.q.state) : M.q.state !== 'pause' && !!M.q.qz && ['open', 'approved'].includes(M.q.qz.status) && ms(M.q.qz.lockAt) > M.t);

  /* ───── הכרטיס במסך הבית ───── */
  const { av, names: avNames, onErr: onAvErr } = createAvatars(hosts); // §923 עיגול עם תמונה או אותיות
  const mk = (parent, html) => { const h = document.createElement('div'), r = h.attachShadow({ mode: 'open' }); r.innerHTML = `<style>${CSS}${YL_CSS}${UI_CSS}${PROMO_CSS}</style><div class="w">${html}</div>`; r.addEventListener('error', onImgErr, true); r.addEventListener('error', onAvErr, true); parent.append(h); return { h, r, $: (s) => r.querySelector(s) }; };
  const C = mk(card, '<div class="ylwrap" id="card"></div>');
  // §931 (רמי): המשחק הבא כבר נפתח, והסיכום של המחזור האחרון נשאר בהישג יד. 24 שעות מהפרסום - כפתור בבית ובמסך הליגה,
  // ואחר כך שורה במסך הליגה, מתחת לשני האתגרים. מי שרק בחידון מגיע לתוצאות החידון
  // all (§932, מסך הליגה): גם כשהחידון של אותו מחזור עוד לא פורסם, וגם מי שלא השתתף - כי המצב הזה כבר לא מופיע בריבועים
  function lastSum(M, all) {
    if (M.cycle === 'results') return null; // התוצאות עצמן על המסך
    const l = gotLast(M), P = l?.status === 'published' && M.p.P.score, H24 = 24 * 36e5;
    const qs = S.quizzes.filter((x) => x.status === 'published' && x.matchId !== M.m?.id && S.res[x.matchId]).sort((x, y) => ms(x.lockAt) - ms(y.lockAt));
    const z = P ? qs.find((x) => x.matchId === l.id) : qs.pop(); // שני האתגרים של אותו משחק
    const items = [P && { n: 'הניחוש הצהוב', k: 'סיכום הניחושים', pts: `${P10(P.total)} נק׳`, act: 'p:last', vk: `p${l.id}` }, z && { n: 'חידון המכביסטים', k: 'תוצאות החידון', pts: `${S.res[z.matchId].points} מתוך ${MAX}`, act: `q:res:${z.matchId}`, vk: `q${z.matchId}` }].filter(Boolean);
    const t = Math.max(l?.status === 'published' ? ms(l.publishedAt || l.kickoff) : 0, z ? ms(z.publishedAt) || 0 : 0), res = l?.status === 'published' && (!z || z.matchId === l.id) ? M.p.P.lastRes?.result : null;
    if (all && l?.status === 'published' && M.t - t < H24) {
      const w = !z && S.profile && quizOf(l.id); if (w && ['open', 'locked'].includes(w.status) && S.att[l.id]) items.push({ k: 'תוצאות החידון', pts: 'בקרוב' });
      if (!items.length) return { opp: l.opponent, items, res, fresh: true, kick: ms(l.kickoff) };
    }
    return items.length ? { mid: P ? l.id : z?.matchId, opp: P || !z ? l.opponent : z.opponent, items, res, up: (P && M.p.me?.change > 0) || (z && (M.q.me?.change > 0 || S.res[z.matchId].points >= 8)), kick: ms((P || !z ? l : z)?.kickoff), fresh: M.t - Math.max(P ? ms(l.publishedAt || l.kickoff) : 0, z ? ms(z.publishedAt) || 0 : 0) < H24 } : null;
  }
  // הסיכום במסך הליגה (§932): כחול, התוצאה בצהוב, ושתי כניסות. השור - רק כשיש סיבה לחגוג (כמו בכרטיס של הבית)
  // §972 (רמי: "אחרי שצפיתי בסיכום אל תציג אותו במסך הבית"): מה שכבר נפתח יורד מכרטיס הבית (נשמר במכשיר). במסך הליגה - נשאר
  const sumSeen = () => memGet('sumSeen') || [];
  const markSum = (k) => { const a = sumSeen(); if (k && !a.includes(k)) { memSet('sumSeen', [...a, k].slice(-20)); drawCard(); } };
  const predSeen = () => { try { return JSON.parse(localStorage.getItem(`yz_pred_${uid}_seen`)); } catch { return null; } }; // הניחוש הצהוב שומר את המשחק שהסיכום שלו נצפה (גם מפוש / מהריבוע)
  // §977 (רמי: "להוריד למי שראה, או אם עברו 3 ימים מהמשחק"): בבית - עד שנצפה, ולכל היותר 3 ימים מהמשחק. במסך הליגה הסיכום נשאר
  const homeWin = (M, s) => (Number.isFinite(s.kick) ? M.t - s.kick < 3 * 864e5 : s.fresh);
  // §978 (רמי: "כשנכנסים לסיכום - שלא יופיע יותר בדף הבית, לא רק חידון אחד"): כניסה לאחד מהשניים מורידה את כל הסיכום מהבית
  const homeSum = (s) => { const v = [...sumSeen(), `p${predSeen()}`]; return s.items.some((i) => i.vk && v.includes(i.vk)) ? '' : sumHub(s, 1); };
  // §980 (רמי): כל הבאנר הכחול לחיץ, לא רק הכפתור הלבן
  const sumHub = (s, home) => `<div class="sumc ${home ? 'hm' : s.up ? 'up' : ''}${s.mid && s.items.length ? ' go' : ''}"${s.mid && s.items.length ? ` data-a="q:round:${esc(s.mid)}"` : ''}>${s.up && !home ? `<img src="${BULL('celebrate')}" alt="">` : ''}<div class="x"><b><small>סיכום המחזור הקודם</small>${esc(vsFan(s.opp))}</b>${s.res ? `<em>${s.res.m}:${s.res.o}</em>` : ''}</div>${s.items.length ? (s.mid ? `<button class="sum1" data-a="q:round:${esc(s.mid)}"><span class="pt">${s.items.map((i) => `<i class="${/חידון/.test(i.n || i.k) ? 'q' : ''}"><small>${/חידון/.test(i.n || i.k) ? 'החידון' : 'הניחוש'}</small>${i.pts}</i>`).join('')}</span><b>לסיכום ›</b></button>` : `<div class="g ${s.items.length === 1 ? 'one' : ''}">${s.items.map((i) => `<div>${i.k}<strong>${i.pts}</strong></div>`).join('')}</div>`) : '<p>הפעם לא השתתפת. נתראה במחזור הבא.</p>'}</div>`; // §979 כפתור אחד לדף הסיכום
  // §1067 (רמי): על הריבועים שעת הסגירה מופיעה רק ביומיים האחרונים, בשני הריבועים יחד (לפי מה שנסגר ראשון) כדי שהשורות יהיו באותו גובה. במסך "מוכנים?" ובסיכום הניחוש - תמיד
  const closeNear = (M) => { const e = [M.p?.lockAt, M.q.lockAt].map((x) => ms(x)).filter((x) => x > M.t); return !e.length || Math.min(...e) - M.t <= 2 * 864e5; };
  const shutTxt = (M, x) => (closeNear(M) ? (h) => h : (h) => h.replace(/(<span class="d">)נסגר [^<]*/g, '$1'))(x.replace(/אפשר ל\S+ עד (\S+)( \d+\.\d+)?(?= ב-)/, (_, d, dt) => `נסגר ${/^(היום|מחר|הלילה|הערב)$/.test(d) ? '' : 'ב'}${d}${M.m && ms(M.m.kickoff) - M.t < 6 * 864e5 ? '' : dt || ''}`));
  // §932 (רמי): גם בדף הבית המחזור הבא תמיד למעלה, שני האתגרים זה ליד זה, והתוצאות מתחתיהם. אותם ריבועים, מצבים ופעולות כמו במסך הליגה
  function cardHtml(next) {
    const M = model(true), m = M.m, p = M.p, q = M.q, mk2 = movedKick(M);
    const inL = p?.joined || q.joined, tag = '<i class="tag">Yellow<br>League</i>';
    const frame = (t, sub, body) => `<div class="hmc"><button class="hmh" data-a="hub"><span><b>${t}</b><small>${sub}</small></span>${inL ? `<span class="hml">${tag}<u>לליגה ולדירוגים</u></span>` : tag}</button>${body}</div>`;
    const z = HC.sizes ? sized(M, tag, next) : null; if (z != null) return z;
    if (!p?.joined && !q.joined) {
      const t = (cls, ico, n, d) => `<button class="tl ${cls}" data-a="hub"><span class="hd2"><span class="ic">${ico}</span><strong>${n}</strong></span><span class="d">${d}</span></button>`;
      return frame(TX(m, 'join', 't', 'Yellow League'), `${TX(m, 'join', 's', p ? 'ליגה אחת, 2 אתגרים לפני כל משחק' : 'כמה אתם מכירים את מכבי?')}${m ? `<br><b>המשחק הבא:</b> ${isDerby(m.opponent) ? 'הדרבי' : `נגד ${esc(m.opponent)}`}<br>${wday(m.kickoff)} ${dm(m.kickoff)} · ${hour(m.kickoff)}` : ''}`,
        `<div class="duo2 ${p ? '' : 'one'}">${p ? t('', ICO.ball, 'הניחוש<br>הצהוב', `${nP()} ניחושים על המשחק הקרוב: תוצאה, כובשים ועוד`) : ''}${t('q', ICO.wreath, 'חידון<br>המכביסטים', '5 שאלות על מכבי והיריבה, עם שעון לכל שאלה')}</div>${przJoin()}<button class="btn" data-a="hub">${TX(m, 'join', 'b', 'להצטרף ל-Yellow League')} ›</button>`);
    }
    const sub = M.cycle === 'cancelled' ? (['done', 'todo', 'going'].includes(q.state) ? 'המשחק בוטל · החידון נשאר ונספר' : 'המשחק בוטל') : mk2 ? movedLine(mk2) : m ? whereWhen(m) : M.skip ? 'ייפתח בקרוב' : 'Yellow League חוזרת יחד עם מכבי';
    const miss = p && !(p.joined && q.joined) && member.approved !== false ? `<p class="hmj">נשאר להשלים את ההרשמה ל${p.joined ? 'חידון המכביסטים' : 'ניחוש הצהוב'}</p>${p.joined ? przJoin() : ''}` : '';
    // רמי: בדף הבית כמה שיותר נקי - "נסגר בראשון ב-23:59" במקום "אפשר לשחק עד...". התאריך רק כשהמשחק רחוק משישה ימים
    const s = lastSum(M, true), last = s && homeWin(M, s) ? homeSum(s) : '';
    if (allDone(M) && !mk2) return smallCard(M, tag, last);
    return frame(m ? (hcKind(M) === 'idle' && !mk2 ? TX(m, 'idle', 't', versus(m)) : versus(m)) : M.skip ? 'המחזור הבא' : 'אין משחק בימים הקרובים', sub, `<div class="duo2 ${p ? '' : 'one'}">${p ? tileP(M, 1).replace(/<span class="ed">[^<]*<\/span>/, '') : ''}${tileQ(M, 1)}</div>${miss || (hcKind(M) === 'idle' && !mk2 && q.state === 'todo' && RP(M) ? `<p class="hmj hmz">${CUP}<span>פרס המחזור בחידון: <b>${esc(RP(M).t)}</b></span></p>` : '')}${last}`);
  }
  // §1073 (רמי, 1.1: "הליגה אמורה להיות קטנה יותר? כי השלמתי את שניהם"): מי שסיים ניחוש וחידון רואה בדף הבית שורה אחת, עד המחזור הבא.
  // לפי מה ששמור בשרת, ולכן גם מי שסיים לפני השינוי. חסרה שאלת בונוס, הניחוש עוד לא נשלח, המשחק נדחה או בוטל - הכרטיס הרגיל
  const allDone = (M) => !!M.m && M.cycle !== 'cancelled' && M.q.joined && qFin(M) && !!M.p?.joined && (pFin(M) || (M.p.state === 'locked' && !!M.p.P.lastGuess));
  function smallCard(M, tag, last) {
    const lk = M.p.state === 'locked', x = dataP(M), k = lk ? 'lock' : 'done', s = TX(M.m, k, 's', '');
    return `<div class="hmc hms"><div class="hmr"><button class="hmg" data-a="hub" aria-label="Yellow League">${tag}</button><div><b class="wr">${TX(M.m, k, 't', lk ? 'הניחושים ננעלו' : 'השלמת הכול')}</b>${sub1(s)}${lk ? lnk(x[3], 'מה חשבו כולם') : ''}</div><button class="hmo" data-a="hub">${TX(M.m, k, 'b', 'לדירוגים')} ›</button></div>${last}</div>`;
  }
  // §1081 (רמי, 1.1, אפיון מאושר): הכרטיס גדול כשיש סיבה וקטן כשאין. עובד רק כשהמתג במרכז הניהול דלוק. null = הכרטיס הרגיל.
  // הגודל נקבע בתחילת ביקור ולא מתחלף מול העיניים. פעולה של האוהד (הצטרף, השלים) או שינוי במחזור - מיד. next = איך ייראה בביקור הבא (לצילום)
  let hcV = 0, hcBig = null, hcSeen = null, hcHid = 0;
  const pTodo = (M) => !!M.p?.joined && ['none', 'partial', 'full'].includes(M.p.state) && !pFin(M), qTodo = (M) => M.q.joined && ['todo', 'going'].includes(M.q.state);
  const hcKind = (M) => kindOf({ pJ: !!M.p?.joined, qJ: M.q.joined, pTodo: pTodo(M), qTodo: qTodo(M), pFin: pFin(M), qFin: qFin(M), started: M.p?.state === 'partial' || (M.p?.state === 'full' && !pFin(M)) || M.q.state === 'going',
    canJoin: member.approved !== false && !!M.p && M.p.joined !== M.q.joined && (M.p.joined ? needQ(M) : needP(M)), odd: !!S.off || qAway(M) || !!M.p?.P.profile?.disqualified || !!(M.p?.joined && (M.p.P.unsaved || M.p.P.offline)) });
  const hcKey = (M, k) => `${k === 'none' ? 'none' : 'reg'}|${M.m?.id || '-'}`;
  const firstShut = (M) => Math.min(...[pTodo(M) && M.p.lockAt, qTodo(M) && M.q.lockAt].filter(Boolean).map(ms));
  function hcSize(M, k, next) {
    const key = hcKey(M, k), t = t0(), near = k === 'idle' && firstShut(M) - t <= HC.hours * 36e5, st = memGet('hc');
    const see = (x) => withSeed(visitOf(x, key, t), SD, HC);
    if (next) return bigNow(k, see(st && { ...st, at: 0 }), HC, near);
    const id = `${hcV}|${k}|${key}`; if (hcBig?.id !== id) hcBig = { id, on: bigNow(k, see(st), HC, near) };
    return hcBig.on;
  }
  const strip = (tag, b, s, act, go, last = '', navy = 1) => `<div class="hmc hms"><div class="hmr"><button class="hmg" data-a="hub" aria-label="Yellow League">${tag}</button><div><b class="wr">${b}</b>${s}</div><button class="hmo${navy ? ' nv' : ''}" data-a="${act}">${go} ›</button></div>${last}</div>`;
  const sub1 = (t) => (t ? `<span class="hms2">${t}</span>` : ''), lnk = (act, t) => `<button class="hml2" data-a="${act}">${t}</button>`;
  const vsGame = (m) => (isDerby(m.opponent) ? 'הדרבי' : esc(vsFan(m.opponent)));
  function sized(M, tag, next) {
    const { m, p, q } = M, k = hcKind(M), mv = movedKick(M); if (k === 'keep') return null;
    const sm = lastSum(M, true), last = sm && homeWin(M, sm) ? homeSum(sm) : '';
    if (allDone(M)) return mv ? strip(tag, `נדחה ל${wday(mv)} ${dm(mv)}`, sub1('הניחוש והחידון נשמרו'), 'hub', 'לדירוגים', last, 0) : null; // בלי דחייה: §1073. §1082ב (רמי): "לשנות את הניחוש" ירד מדף הבית, משנים ממסך הליגה
    const big = hcSize(M, k, next);
    if (k === 'none') {
      if (big) return null; const c = prizeContest(), x = c && /^([\d,.]+\s?(?:₪|ש"ח))/.exec(String(c.prize).trim());
      const own = TX(m, 'joinS', 's', ''), rp = RP(M);
      return strip(tag, TX(m, 'joinS', 't', p ? '2 אתגרים לפני כל משחק' : '5 שאלות לפני כל משחק'), own ? sub1(own) : rp ? lnk('hub', `הפרס: ${esc(rp.t)}`) : x ? lnk('hub', `${esc(x[1])}${SP() ? ' ועוד פרסים' : ' לאלוף החודש'}`) : sub1('ניחוש וחידון על מכבי'), 'hub', TX(m, 'joinS', 'b', 'להצטרף'));
    }
    if (k === 'idle') {
      if (big) return null; const two = pTodo(M) && qTodo(M), pq = pTodo(M);
      const rp = qTodo(M) && !mv && !closeNear(M) && RP(M); // §1085 כשהסגירה רחוקה - הפרס במקום התאריך
      const when = rp ? `הפרס: ${esc(rp.t)}` : closeNear(M) ? shutTxt(M, qTodo(M) && (!pq || ms(q.lockAt) <= ms(p.lockAt)) ? quizClose(q.lockAt) : `אפשר לנחש עד ${till(p.lockAt)}`) : `${mv ? 'ל' : ''}${wday(m.kickoff)} ${dm(m.kickoff)} · ${two ? '2 אתגרים' : pq ? 'ניחוש' : 'חידון'}`;
      return strip(tag, mv ? 'המשחק נדחה' : TX(m, 'idleS', 't', isDerby(m.opponent) ? 'הדרבי מחכה לך' : esc(vsFan(m.opponent))), sub1(mv ? when : TX(m, 'idleS', 's', when)), two ? 'hub' : pq ? 'p:predict' : 'q:ready', TX(m, 'idleS', 'b', 'כנסו לשחק'), last);
    }
    if (k === 'one' || k === 'half') {
      const toP = k === 'one' ? pTodo(M) : !p.joined, x = toP ? dataP(M) : dataQ(M), nm = toP ? 'הניחוש הצהוב' : 'חידון המכביסטים';
      if (!big) return strip(tag, toP ? 'החידון נשמר' : 'הניחוש נשמר', lnk(toP ? 'p:join' : 'q:join', toP ? 'להצטרף גם לניחוש' : 'להצטרף גם לחידון'), 'hub', 'לדירוגים', last, 0);
      const going = toP ? p.state !== 'none' : q.state === 'going', shut = closeNear(M) ? shutTxt(M, toP ? `אפשר לנחש עד ${till(p.lockAt)}` : quizClose(q.lockAt)) : '';
      const d = k === 'half' ? (toP ? `${nP()} ניחושים לפני כל משחק` : '5 שאלות לפני כל משחק') : going && !/^אפשר/.test(x[1]) && x[1] ? x[1] : shut || (going ? x[0] : toP ? `${p.total || nP()} ניחושים` : '5 שאלות, ניסיון אחד');
      const row = toP ? (qFin(M) ? '<div class="hmd"><span>החידון נשמר</span></div>' : '') : pFin(M) ? `<div class="hmd"><span>הניחוש נשמר${p.P.guess ? `: <bdi>${esc(p.P.guess)}</bdi>` : ''}</span></div>` : '';
      return `<div class="hmc"><button class="hmh" data-a="hub"><span><b>${TX(m, toP ? 'leftP' : 'leftQ', 't', toP ? 'נשאר לך הניחוש' : 'נשאר לך החידון')}</b><small>${mv ? movedLine(mv) : `${vsGame(m)} · ${wday(m.kickoff)} ${dm(m.kickoff)} · ${hour(m.kickoff)}`}</small></span><span class="hml">${tag}<u>לליגה ולדירוגים</u></span></button><div class="hmw${toP ? '' : ' q'}"><span class="ic">${toP ? ICO.ball : ICO.wreath}</span><div><b>${nm}</b><small>${d}${!toP && RP(M) ? `<br>הפרס: <b class="pz1">${esc(RP(M).t)}</b>` : ''}</small></div><button class="hmo nv" data-a="${x[3] || (toP ? 'p:join' : 'q:join')}">${k === 'half' ? 'להצטרף' : going ? 'להמשיך' : TX(m, toP ? 'leftP' : 'leftQ', 'b', toP ? 'לנחש' : 'לחידון')} ›</button></div>${row}${last}</div>`;
    }
    // אין מה לעשות עכשיו
    const rank = (b, s) => strip(tag, b, s, 'hub', 'לדירוגים', last, 0);
    if (!m) return rank(M.skip ? 'המחזור הבא' : 'אין משחק בקרוב', sub1(M.skip ? 'ייפתח בקרוב' : 'חוזרים יחד עם מכבי'));
    if (M.cycle === 'cancelled' || p?.state === 'cancelled') return rank('המשחק בוטל', sub1(q.state === 'done' ? 'החידון נשאר ונספר' : 'נתראה במשחק הבא'));
    if (p?.state === 'void') return rank('המשחק לא נספר', sub1('נתראה במשחק הבא'));
    if (pFin(M)) return rank('הניחוש נשמר', sub1(p.P.guess ? `ניחשת <bdi>${esc(p.P.guess)}</bdi>` : ''));
    if (p?.joined && p.state === 'locked' && p.P.lastGuess) return rank(TX(m, 'lock', 't', 'הניחושים ננעלו'), sub1(TX(m, 'lock', 's', '')) + lnk('p:reveal', 'מה חשבו כולם'));
    if (['locked', 'missed'].includes(p?.state)) return rank(TX(m, 'lock', 't', 'הניחושים ננעלו'), sub1(TX(m, 'lock', 's', 'התוצאות בערך שעה אחרי המשחק')));
    if (M.cycle === 'soon' || p?.state === 'soon') return rank('ייפתח בקרוב', sub1(`${vsGame(m)} · ${wday(m.kickoff)} ${dm(m.kickoff)}`));
    return qFin(M) ? rank('החידון נשמר', sub1('התוצאות אחרי המשחק')) : q.state === 'missed' ? rank('החידון נסגר', sub1('נתראה בחידון הבא')) : null;
  }
  // ביקור נספר רק כשהכרטיס נראה באמת: חצי ממנו על המסך, שנייה ברצף, ושום מסך לא מכסה אותו. פעם אחת בביקור
  let hcHits = 0;
  const hcTick = !HC.sizes ? null : setInterval(() => {
    if (dead || !S.ready || hcSeen === hcV || document.hidden) return;
    const el = C.r.querySelector('.hmc'); hcHits = el && !nav.length && onScreen(el, C.h) ? hcHits + 1 : 0; if (hcHits <= SEEN_MS / TICK_MS) return;
    hcHits = 0; hcSeen = hcV; const M = model(true), k = hcKind(M); memSet('hc', visitOf(memGet('hc'), hcKey(M, k), t0()));
    try { onMark(C.r.querySelector('.hms') ? 'card_small' : 'card_big'); } catch { /* מדידה בלבד */ }
  }, TICK_MS);
  // חזרו לאפליקציה אחרי חצי שעה ברקע = ביקור חדש, והגודל נקבע מחדש לפני שרואים אותו
  const hcVis = () => { if (!HC.sizes) return; if (document.hidden) { hcHid = Date.now(); return; } if (hcHid && Date.now() - hcHid > VISIT_MS) { hcV++; drawCard(); } hcHid = 0; };
  document.addEventListener('visibilitychange', hcVis);
  const fitTz = (L = C) => { fitTiles(L.r); requestAnimationFrame(() => { if (!dead) fitTiles(L.r); }); }; // פעם שנייה אחרי שהמסך מוצג
  document.fonts?.ready?.then?.(() => { if (!dead) [C, HUB, QV].forEach((L) => fitTz(L)); });
  function drawCard() {
    if (dead || !S.ready) return;
    const el = C.$('#card'), h = cardHtml();
    if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; fitTz(); }
    if (top()?.l === 'hub' && shown(HUB)) drawHub(true);
  }

  /* ───── שכבות מסך מלא: בית Yellow League (מתחת לניחוש הצהוב) וחידון המכביסטים (מעליה) ───── */
  function layer(title, z) {
    const L = mk(document.body, `<div class="app" style="z-index:${z};display:none"><div class="top"><button class="ico back" data-a="back" aria-label="חזרה">›</button><h1 id="title">${title}</h1><button class="ico" data-a="exit" aria-label="מסך הבית">${SVG.home}</button></div><section class="scr" id="scr"></section></div><div class="toast" id="toast" role="status" style="z-index:5020"></div>`);
    L.r.addEventListener('click', onClick); L.r.addEventListener('input', onInput); L.r.addEventListener('toggle', (e) => { const k = e.target.dataset?.wh; if (k) (S.wo ||= {})[k] = e.target.open; }, true); L.r.addEventListener('keydown', onKey);
    return L;
  }
  const HUB = layer('Yellow League', 4990), QV = layer('חידון המכביסטים', 5001);
  const PZ = createPromo({ esc, get: memGet, set: memSet, now: t0, redraw: () => { if (top()?.l === 'hub' && shown(HUB)) drawHub(true); }, on: HC.promo, big: HC.promoBig }); [HUB, QV].forEach((L) => PZ.layer(L)); // §1077 העסקים המקודמים של הקרוסלה
  const shown = (L) => L.$('.app').style.display !== 'none';
  const showL = (L, on) => { L.$('.app').style.display = on ? '' : 'none'; };

  /* ───── ניווט: כל מסך = רשומה בהיסטוריה (כפתור החזרה של הטלפון). nav[0..] ───── */
  const RUN = Math.random().toString(36).slice(2);
  let nav = [], fromLg = null; // fromLg = ליגת החברים שממנה נכנסו לחידון
  const top = () => nav[nav.length - 1] || null;
  function push(scr, replace) {
    if (replace && nav.length) { nav[nav.length - 1] = scr; history.replaceState({ yl: nav.length, run: RUN }, ''); } else { nav.push(scr); history.pushState({ yl: nav.length, run: RUN }, ''); }
    if (scr.l === 'hub') HUB.$('.app').scrollTop = 0; // §920: בחזרה ממסך פנימי נשארים באותו מקום ברשימה
    render();
  }
  function render() {
    const c = top();
    onView(c && (c.l === 'hub' ? 'hub' : c.id), c?.p?.mid); // §991 מדידת צפיות
    if (!c) { PZ.left(); showL(HUB, false); showL(QV, false); document.documentElement.style.overflow = ''; stopTick(); stopCd(); drawCard(); return; }
    document.documentElement.style.overflow = 'hidden';
    if (c.l === 'hub') { PZ.home(); pred?.warmLeagues?.(); showL(QV, false); showL(HUB, true); stopTick(); drawHub(); nudgeBoth(); return; }
    showL(HUB, nav.some((x) => x.l === 'hub')); showL(QV, true); stopCd();
    QV.$('#title').textContent = QT[c.id] || 'חידון המכביסטים'; QV.$('.app').scrollTop = 0; if (c.id !== 'table') QV.$('#scr').style.minHeight = '';
    QV.$('.top .back').style.visibility = ''; QV.$('[data-a="exit"]').style.visibility = '';
    if (c.id !== 'q') stopTick();
    Promise.resolve(QR[c.id](c.p || {})).catch((e) => { console.error('yl screen', c.id, e); qset(`<div class="card">${row(SVG.off, 'לא הצלחנו לטעון', 'כדאי לבדוק את החיבור ולנסות שוב')}<button class="btn" data-a="q:retry">לנסות שוב</button></div>`); });
  }
  function onPop(e) {
    const st = e.state;
    if (st?.run === RUN && st.yl) {
      // באמצע שאלה אין חזרה: השעון ממשיך, ואי אפשר לחזור לשאלה שעברה
      if (top()?.id === 'q' && Qs?.q && st.yl < nav.length) { history.pushState({ yl: nav.length, run: RUN }, ''); toast('אין חזרה לשאלה שעברה. השעון ממשיך לרוץ', 2600); return; } // §879: ממסך ההמתנה אפשר לצאת
      if (st.yl <= nav.length) { nav = nav.slice(0, st.yl); render(); }
      if (fromLg && top()?.l === 'hub') { const id = fromLg; fromLg = null; setTimeout(() => { if (top()?.l === 'hub') goPred('group:' + id); }, 0); } // §922: נכנסו לחידון מליגת חברים - חוזרים אליה
      return;
    }
    if (st?.yzPred) return; // מסך של הניחוש הצהוב מעל הבית - היא מטפלת
    fromLg = null;
    if (nav.length) { if (Qs) leaveQuiz(); nav = []; render(); }
  }
  window.addEventListener('popstate', onPop);
  // חזרה עד עומק d (0 = מסך הבית) ואז המשך - למשל לפני פתיחת מסך של הניחוש הצהוב
  const backTo = (d) => new Promise((ok) => {
    if (nav.length <= d) { ok(); return; }
    const h = () => { window.removeEventListener('popstate', h); setTimeout(ok, 0); };
    window.addEventListener('popstate', h); history.go(d - nav.length);
  });
  const openHub = () => { if (top()?.l === 'hub') return render(); const i = nav.findIndex((x) => x.l === 'hub'); if (i >= 0) return backTo(i + 1); push({ l: 'hub' }); };
  // §920: סוף כל מסך של אתגר = מסך הליגה. אם הוא לא מתחת - הוא מחליף את המסך הנוכחי, ולא נערם מעליו
  const home = () => (nav.length && !nav.some((x) => x.l === 'hub') ? push({ l: 'hub' }, true) : openHub());
  const openQ = (id, p = {}, replace) => push({ l: 'q', id, p }, replace);

  /* ───── בית Yellow League ───── */
  let cdT = null;
  const stopCd = () => { clearInterval(cdT); cdT = null; };
  function cdTarget(M) { const qOpen = M.q.state === 'todo' || M.q.state === 'going'; return qOpen ? [ms(M.q.lockAt), 'עד סגירת החידון'] : M.p?.state && ['none', 'partial', 'full'].includes(M.p.state) ? [ms(M.p.lockAt), 'עד נעילת הניחושים'] : null; }
  function cdHtml(target) {
    // §886 (רמי): שעון רק ב-24 השעות האחרונות (cdOn), תמיד עם שניות. לפני כן - רק פרטי המשחק
    const left = Math.max(0, target - t0()), units = [[36e5, 24, 'שעות'], [6e4, 60, 'דק׳'], [1e3, 60, 'שנ׳']];
    return units.map(([u, mod, l]) => `<div><b>${String(Math.floor(left / u) % mod).padStart(2, '0')}</b><span>${l}</span></div>`).join('');
  }
  const cdOn = (cd) => !!cd && cd[0] - t0() < 864e5;
  let hubH = '';
  // §920 (רמי): מסך הליגה מוקטן - שני ריבועים שנכנסים ישר לשחק, ליגות החברים, וכל השאר בשורות. אין יותר מסך ביניים לכל אתגר
  const gotLast = (M) => { const l = M.p?.joined && M.p.P.last; return l && l.id !== M.m?.id ? l : null; }; // המשחק הקודם, כשהמסך כבר על המשחק הבא
  function dataP(M) {
    const p = M.p, m = M.m, off = member.approved === false, P = p.P;
    const x = !p.joined ? [`${P.qn} ניחושים למשחק`, 'תוצאה, כובשים ועוד', off || !M.q.joined ? '' : 'להצטרף ›', 'p:join']
      : P.profile?.disqualified ? ['החשבון לא משתתף', 'לשאלות: "כתבו לנו"']
      : P.offline && ['none', 'partial', 'full'].includes(p.state) ? ['נשמר במכשיר', 'יישלח לבד כשהחיבור יחזור', 'לניחוש', 'p:predict', 1]
      : { none: ['עוד לא ניחשת', p.lockAt ? `אפשר לנחש עד ${till(p.lockAt)}` : '', 'לנחש ›', 'p:predict'], partial: ['עוד לא סיימת', p.lockAt ? `אפשר למלא עד ${till(p.lockAt)}` : '', 'להמשיך ›', 'p:predict'], full: [`ניחשת ${esc(P.guess)}`, P.bonusLeft ? 'נשארה שאלת הבונוס, עוד 2 נקודות' : p.lockAt ? `אפשר לשנות עד ${till(p.lockAt)}` : '', 'לשנות', 'p:predict', 1],
        locked: [P.lastGuess ? `ניחשת ${esc(P.lastGuess)}` : 'הניחושים ננעלו', 'ננעל. הניקוד אחרי המשחק', 'מה חשבו כולם ›', 'p:reveal', 1], results: [`${P10(p.score?.total)} נקודות`, M.result ? `התוצאה: ${M.result.m}:${M.result.o}` : '', 'לסיכום ›', 'p:reveal'],
        missed: ['הפעם לא ניחשת', 'נתראה במשחק הבא'], void: ['המשחק לא נספר', 'אף אחד לא מקבל עליו נקודות'], cancelled: ['המשחק בוטל', 'הניחושים למשחק הזה לא נספרים'], soon: ['ייפתח בקרוב', m ? esc(label(m.opponent)) : ''], pause: ['אין משחק בקרוב', 'חוזרים יחד עם מכבי'] }[p.state] || ['', ''];
    return x;
  }
  // §1011 (רמי: "צריך להיות הרבה יותר ברור לאוהד בהסתכלות ראשונית"): ניחוש מלא שנשמר = אותו סימון בדיוק כמו חידון שהושלם. חסרה שאלת בונוס, או שאין עדיין אישור מהשרת (unsaved) - עוד לא
  const pFin = (M) => { const p = M.p; return !!p?.joined && p.state === 'full' && !p.P.bonusLeft && !p.P.unsaved && !p.P.profile?.disqualified; };
  // הושלם = שורה אחת כמו בחידון: בלי "אפשר לשנות עד..." (רמי: "הרבה מלל וצד שני ריק"). המועד כתוב בכותרת המשחק ובסיכום הניחוש
  const xP = (M) => { const x = dataP(M); return pFin(M) ? [x[0], '', ...x.slice(2)] : x; };
  // §1064-1065 (רמי, 31.12): שני הריבועים תמיד לבנים, ורק מה שהושלם נצבע (.fin). במקום ההדגשה הכחולה של הצעד הבא (§942)
  // §1062 בדף הבית, §1066 בכל מקום (רמי: "שיהיה כמו במסך הבית"): מי שעוד לא התחיל רואה מסר במקום "עוד לא ניחשת / ענית", ואת מספר השאלות במקום מד 0/5. מי שהתחיל - כמו קודם
  const fresh = (x, was, t, act, go = x[2]) => (x[0] === was && x[3] === act ? [`<span class="tz">${esc(t)}</span>`, x[1], go, ...x.slice(3)] : null), cntHtml = (n, w) => `<div class="tzn">${n} ${w}</div>`;
  const freshP = (M) => (M.p.joined && M.p.state === 'none' ? fresh(dataP(M), 'עוד לא ניחשת', (teaseFor(M.m, 'p', homeTx)), 'p:predict', 'כנסו לשחק ›') : null), freshQ = (M) => (M.q.joined && M.q.state === 'todo' ? fresh(dataQ(M), 'עוד לא ענית', (teaseFor(M.m, 'q', homeTx)), 'q:ready') : null);
  const tileP = (M, lg) => shutTxt(M, tile(M.p.state === 'soon' && M.p.joined ? 'wait' : '', ICO.ball, 'הניחוש<br>הצהוב', freshP(M) || (lg && M.p.joined && M.p.state === 'locked' ? xP(M).map((x, i) => (i === 1 ? 'התוצאות בערך שעה אחרי המשחק' : x)) : xP(M)), pFin(M) ? cntHtml(M.p.total || nP(), 'ניחושים') : M.p.state === 'full' ? '' : freshP(M) ? cntHtml(M.p.total || nP(), 'ניחושים') : meterP(M.p), !lg && M.p.joined ? [M.p.me, P10(M.p.me?.total)] : null, pFin(M)));
  const qAway = (M) => M.q.state === 'done' && !!M.m && memGet('qn_' + M.m.id) != null, qFin = (M) => M.q.state === 'done' && !qAway(M);
  function dataQ(M) {
    const q = M.q, L = q.lockAt, away = qAway(M);
    const x = !q.joined ? ['5 שאלות למשחק', L && q.qz?.status === 'open' ? quizClose(L) : 'על מכבי ועל היריבה', member.approved === false || (M.p && !M.p.joined) ? '' : 'להצטרף ›', 'q:join']
      : { todo: ['עוד לא ענית', L ? quizClose(L) : '', 'לחידון ›', 'q:ready'], going: ['עוד לא סיימת', q.a?.waiting ? 'השאלה הבאה מחכה לך' : 'השעון של השאלה ממשיך לרוץ', 'להמשיך ›', 'q:resume'],
        done: ['החידון הושלם', M.cycle === 'cancelled' ? 'החידון נספר. התוצאות למחרת ב-10:00' : away ? 'נגמר בזמן שיצאת' : '', away ? 'לסיכום ›' : '', 'q:resume'], results: [`${q.res?.points} מתוך ${MAX}`, q.res?.correct != null ? `${q.res.correct} תשובות נכונות` : '', 'לתוצאות ›', 'q:results'],
        missed: ['החידון נסגר', 'נתראה בחידון הבא'], none: ['אין חידון הפעם', 'נתראה בחידון הבא'], cancelled: ['המשחק בוטל', 'אין חידון במחזור הזה'], soon: ['ייפתח בקרוב', M.m ? esc(label(M.m.opponent)) : ''], pause: ['אין חידון בקרוב', 'חוזרים יחד עם מכבי'] }[q.state] || ['', ''];
    return x;
  }
  const tileQ = (M, lg) => shutTxt(M, tile(M.q.state === 'soon' && M.q.joined ? 'q wait' : 'q', ICO.wreath, 'חידון<br>המכביסטים', freshQ(M) || dataQ(M), qFin(M) || freshQ(M) ? cntHtml(5, 'שאלות') : meterQ(M), !lg && M.q.joined ? [M.q.me, M.q.me?.total] : null, qFin(M)));
  // §922: מה שמסך ליגת החברים צריך - אותם שני אתגרים, אותם מצבים ואותן פעולות כמו בריבועים
  // §932 (רמי): "מי עוד לא השלים?" לא מופיע ב-48 השעות שאחרי המשחק הקודם. משחקים צמודים (עד 3.5 ימים ביניהם, למשל שני וחמישי) - מופיע מיד
  const REST = 48 * 36e5, TIGHT = 84 * 36e5;
  function whoNow(M) {
    const L = M.p?.P.last, id = M.m?.id, prev = Math.max(0, ...[L && L.id !== id ? ms(L.kickoff) : 0, ...S.quizzes.filter((x) => x.matchId !== id && S.pm[x.matchId]?.status !== 'cancelled').map((x) => ms(S.pm[x.matchId]?.kickoff || x.kickoff))].filter((k) => k <= M.t));
    return !prev || M.t - prev >= REST || ms(M.m?.kickoff) - prev <= TIGHT;
  }
  function duoNow() {
    if (!S.ready) return null;
    const M = model(true), p = M.p, q = M.q, pOpen = !!p && ['none', 'partial', 'full'].includes(p.state), qOpen = !!q.qz && q.qz.status === 'open' && ms(q.qz.lockAt) > M.t;
    return { mid: M.m?.id || null, opp: M.m?.opponent || '', pOpen, qOpen, pDone: !!p?.joined && p.state === 'full', qDone: q.joined && q.state === 'done', qJoined: q.joined, pJoined: !!p?.joined, who: whoNow(M), tiles: `<div class="duo2 ${p ? '' : 'one'}">${p ? tileP(M, 1) : ''}${tileQ(M, 1)}</div>`.replace(/data-a="/g, 'data-a="duo:'), prizes: !!(prizeContest() || SP() || RP()),
      pWhen: pOpen && p.lockAt ? `אפשר לנחש עד ${till(p.lockAt)}` : '', qWhen: qOpen ? quizClose(q.qz.lockAt).replace('לשחק', 'לענות על החידון') : '',
      rows: [...(p ? [{ k: 'p', ico: ICO.ball, n: 'הניחוש הצהוב', x: dataP(M) }] : []), { k: 'q', ico: ICO.wreath, n: 'חידון המכביסטים', x: dataQ(M), fin: qFin(M) }] };
  }
  // x = [כותרת, שורת הסבר, כפתור, פעולה, כפתור לבן]. כל הריבוע לחיץ. בלי פעולה - ריבוע רגיל
  // §921 (רמי): fin = האתגר הושלם ואין מה לשנות - "נשמר" במקום הכפתור (§1073ב, רמי: בלי ווי לעולם), וכל הריבוע כהה יותר
  // §1011: fin עם פעולה (הניחוש, שאפשר לשנות עד הנעילה) - "נשמר" באותו מקום, ו"לשנות" כקישור בשורה של "ניחשת 2:1". כל הריבוע עדיין לחיץ
  function tile(cls, ico, name, x, meter, rank, fin) {
    const on = x[2] && x[3], T = on ? 'button' : 'div';
    return `<${T} class="tl ${cls} ${fin ? 'fin' : ''}" ${on ? `data-a="${x[3]}"` : ''}><span class="hd2"><span class="ic">${ico}</span><strong>${name}</strong></span><span class="s">${on && fin ? `<span>${x[0]}</span><span class="ed">${x[2]}</span>` : x[0]}</span><span class="d">${x[1] || ''}</span>${meter}<span class="sp"></span>${fin ? `<span class="cta ok">נשמר</span>` : on ? `<span class="cta ${x[4] ? 'gh' : ''}">${x[2]}</span>` : ''}${rank ? `<span class="ft">${rank[0]?.pos ? `<b>מקום ${rankTxt(rank[0])}</b> · ${rank[1]} נק׳ ${delta(rank[0].change)}` : 'עוד אין ניקוד'}</span>` : ''}</${T}>`;
  }
  const rw = (t, act, sub = '') => `<button class="rw" data-a="${act}"><span>${t}</span>${sub ? `<em>${sub}</em>` : ''}<u aria-hidden="true">‹</u></button>`;
  // §922 (רמי): ליגת החברים מושכת להזמין, גם מי שעוד לא באפליקציה. קצר, עם דוגמאות לקבוצות ואזכור הפרסים
  const callHtml = (btn) => inviteBlock(BULL('welcome'), 'בואו להזמין חברים להתחרות', `החבר׳ה מהיציע, מהעבודה או מהמשפחה. גם מי שעוד לא באפליקציה, רק לצהובים.${prizeContest() || SP() || RP() ? ' ויש גם פרסים למובילים ב-Yellow League.' : ''}`, btn);
  function friendsBox(p) {
    if (!p) return '';
    if (!p.joined) return member.approved === false ? '' : `<div class="box">${callHtml()}${rw('ליגה עם חברים', 'p:join', 'להצטרף ולפתוח')}</div>`;
    const L = p.P.leagues, list = L?.list || [], few = S.lgAll ? list : list.slice(0, 4), wait = !list.length && (L?.failed || L?.loading);
    const sub = (l) => (l.n === 1 ? 'רק אתה בינתיים' : l.pos ? `מקום ${rankTxt(l)} מתוך ${l.n}` : `${l.n} חברים`);
    return `<div class="box"><div class="fh"><b>ליגות החברים שלי</b><button data-a="sheet:lg">פתיחה / הצטרפות</button></div>${few.map((l) => `<button class="rw" data-a="p:group:${l.id}">${av(l.name, l.photo, { cls: 'lg' })}<span class="${l.ch ? 'lch' : ''}"><bdi>${esc(l.name)}</bdi>${l.ch ? `<i class="chn">${CUP}<span>${l.ch}</span></i>` : ''}</span><em>${sub(l)}</em><u aria-hidden="true">‹</u></button>`).join('')}${list.length > few.length ? `<button class="rw more" data-a="lgall"><span>עוד ${list.length - few.length === 1 ? 'ליגה אחת' : `${list.length - few.length} ליגות`}</span></button>` : ''}${wait ? `<p class="nolg">${L.failed ? 'הליגות לא נטענו. ננסה שוב בכניסה הבאה.' : 'טוען...'}</p>` : ''}${callHtml(wait ? null : [list.length ? 'להזמין חברים לליגות' : 'לפתוח ליגה ולהזמין', 'sheet:inv'])}</div>`;
  }
  // §965 (רמי): "מה הצהובים מנחשים" בזמן שהניחוש פתוח - predCrowd/{id} עם live, שה-cron מעדכן כל 20 דק' (אחוזים בלבד, בלי שמות. §1043: ובלי כמה ניחשו).
  // נקרא לכל היותר פעם בשתי דקות; פחות מ-10 מנחשים = לא מוצג
  const LV = {};
  function liveOf(id) {
    if (!id) return null;
    const x = LV[id];
    if (!x || Date.now() - x.t > 120000) {
      LV[id] = { t: Date.now(), c: x?.c || null };
      F.getDoc(F.doc(db, 'predCrowd', id)).then((d) => { const c = d.exists() ? d.data() : null; const was = JSON.stringify(LV[id].c); LV[id].c = c?.live === true && c.count >= 10 ? c : null; if (!dead && JSON.stringify(LV[id].c) !== was) drawCard(); }).catch(() => {});
    }
    return LV[id].c;
  }
  const DIR3 = [['W', 'ניצחון'], ['D', 'תיקו'], ['L', 'הפסד']];
  function liveBox(M) {
    const P = pred?.snap?.(), id = P?.open?.id;
    if (!id || M.m?.id !== id || ms(P.open.lockAt) <= t0()) return '';
    const c = liveOf(id); if (!c?.dir) return '';
    const ex = (c.exact || []).filter((x) => x.pct > 0 && x.pct === c.exact[0].pct).map((x) => x.v.replace('-', ':'));
    return `<div class="box lvc"><div class="fh"><b>מה הצהובים מנחשים</b></div><div class="meter">${DIR3.map(([k, l]) => `<div class="mrow"><span>${l}</span><div class="tr"><i style="width:${c.dir[k] || 0}%"></i></div><b>${c.dir[k] || 0}%</b></div>`).join('')}</div>${ex.length ? `<p>${ex.length === 1 ? 'התוצאה הכי נפוצה' : 'התוצאות הכי נפוצות'}: <b dir="ltr">${ex.join(' / ')}</b></p>` : ''}</div>`;
  }
  // §1044 (רמי: "שאנשים יבינו"): מה קורה אחרי המשחק. מוצג למי שסיים את שלו, ולכולם מהנעילה ועד התוצאות
  const AFTER = 'בערך שעה אחרי המשחק מתפרסמות התוצאות ונפתחים המשחקים למחזור הבא.';
  const afterHtml = (M) => `<div class="ylinfo">${SVG.cal}<span>${M.p?.P?.next ? AFTER : 'התוצאות מתפרסמות בערך שעה אחרי המשחק.'}</span></div>`;
  const allIn = (M) => (M.p ? pFin(M) : true) && qFin(M);
  function hubView() {
    const M = model(true), m = M.m, p = M.p, q = M.q, cd = cdTarget(M), mk2 = movedKick(M), off = member.approved === false;
    const sub = M.cycle === 'cancelled' ? '<b class="pp">המשחק בוטל</b>' : mk2 ? movedLine(mk2) : m ? whereWhen(m).replace(/ · (?=<svg)/, '<br>') : M.skip ? 'ייפתח בקרוב' : 'נתראה במחזור הבא';
    const arena = `<div class="strip hb"><div class="hr"><div class="sx"><b>${m ? versus(m).replace('</i> ', '</i><br>') : M.skip ? 'המחזור הבא' : 'אין משחק בימים הקרובים'}</b><small>${sub}</small></div><div class="tag">Yellow<br>League</div><span class="fc"><img src="${BULL('welcome')}" alt=""></span></div>${cdOn(cd) ? `<div class="scd"><div class="ylcap">${cd[1]}</div><div class="ylcd" id="ylcd">${cdHtml(cd[0])}</div></div>` : ''}</div>`;
    const last = gotLast(M);
    const info = (M.cycle === 'cancelled' && q.qz && ['open', 'locked'].includes(q.qz.status)
      ? `<div class="ylinfo">${SVG.info}<span><b>המשחק בוטל, אבל החידון נשאר ונספר.</b> ${q.state === 'todo' || q.state === 'going' ? `${quizClose(q.lockAt)}. ` : ''}התוצאות למחרת ב-10:00.</span></div>`
      : mk2 ? `<div class="ylinfo">${SVG.cal}<span><b>המשחק נדחה ל${wday(mk2)} ${dm(mk2)} ב-${hour(mk2)}.</b>${p ? ' הניחושים נשמרו ואפשר לשנות אותם עד המועד החדש.' : ''}${q.qz?.movedTo && q.lockAt ? ` החידון נשאר במועד המקורי: עד ${wday(ms(q.lockAt) - 1)} ${dm(ms(q.lockAt) - 1)} ב-23:59, ונספר כרגיל.` : ''}</span></div>` : '')
      + (last?.status === 'void' && p.P.lastPred ? `<div class="ylinfo">${SVG.info}<span>${esc(gameOf(last.opponent))} לא נספר, ואף אחד לא מקבל עליו נקודות.</span></div>` : '')
      + (!mk2 && ((M.cycle === 'locked' && (p?.joined || q.joined)) || (M.cycle === 'open' && allIn(M))) ? afterHtml(M) : '');
    const none = !p?.joined && !q.joined; // לא רשום בכלל: כפתור הצטרפות אחד, מעל הריבועים
    const join = none ? `<div class="ylsec">${p ? 'הרשמה אחת פותחת את שני האתגרים שלפני כל משחק.' : DESC_Q}</div>${off ? '<button class="btn" disabled>להצטרף ל-Yellow League ›</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>' : `<button class="btn" data-a="${p ? 'p:join' : 'q:join'}">להצטרף ${p ? 'ל-Yellow League' : 'לחידון המכביסטים'} ›</button>`}`
      : p && !(p.joined && q.joined) ? `<div class="ylsec">נשאר להשלים את ההרשמה ל${p.joined ? 'חידון המכביסטים' : 'ניחוש הצהוב'}</div>` : '';
    const tiles = `<div class="duo2 ${p ? '' : 'one'}">${p ? tileP(M) : ''}${tileQ(M)}</div>`;
    const nick = p?.P.profile?.nickname;
    const ls = lastSum(M, true), sum = !ls ? '' : ls.fresh ? sumHub(ls) : `<div class="box"><div class="fh"><b>${isDerby(ls.opp) ? 'סיכום הדרבי' : `הסיכום מול ${esc(ls.opp)}`}</b></div>${ls.mid ? rw('סיכום המחזור', `q:round:${esc(ls.mid)}`, ls.items.map((i) => `${/חידון/.test(i.n || i.k) ? 'חידון' : 'ניחוש'} ${i.pts}`).join(' · ')) : ls.items.map((i) => rw(i.n, i.act, i.pts)).join('')}</div>`;
    const rows = [none ? '' : rw('טבלאות ודירוג', 'q:table'), q.joined ? rw('החידונים הקודמים', 'q:mine') : '',
      p?.joined ? rw('השם והתמונה שלי', 'p:names', `<bdi>${esc(nick)}</bdi>`) : '', p?.joined ? rw('התראות', 'sheet:me', p.P.profile?.pushOptIn ? 'פועלות' : 'כבויות') : '',
      rw('איך זה עובד', 'sheet:how', p ? 'וחוקי הניקוד' : ''), rw('התקנון', 'sheet:terms'), rw('כתבו לנו', 'sheet:write')].join('');
    // §975 (רמי): "הליגה של כולם" - שורה אחת מודגשת מתחת לסיכום, בלי מקומות (המקום כבר בריבועים). לחיצה = הטבלה הכללית, בניחוש ישר למחזור האחרון (שם מה כל אחד ניחש)
    const all = none ? '' : `<div class="box gl ylall"><button class="rw" data-a="q:all"><span>${t0() < NEW_ALL ? '<i class="nw">חדש</i>' : ''}הליגה של כולם</span><em>ומה כל אחד ניחש</em><u aria-hidden="true">‹</u></button></div>`;
    return { h: `${arena}${info}${join}${tiles}${liveBox(M)}${sum}${none ? '' : PZ.hub(top()?.l === 'hub')}${all}${friendsBox(p)}${przAll()}<div class="box">${rows}</div>`, cd };
  }
  function drawHub(quiet) {
    const { h, cd } = hubView();
    if (!quiet || h !== hubH) { hubH = h; HUB.$('#scr').innerHTML = h; fitTz(HUB); PZ.drawn(HUB); }
    stopCd(); if (cd) cdT = setInterval(() => { const el = HUB.$('#ylcd'); if (!shown(HUB)) return stopCd(); if (!el) { if (cdOn(cd)) drawHub(true); return; } el.innerHTML = cdHtml(cd[0]); if (cd[0] <= t0()) { load().then(() => { drawCard(); }).catch(() => {}); stopCd(); } }, 1000);
  }

  /* ═════════ חידון המכביסטים ═════════ */
  const QR = {};
  const qset = (h) => { QV.$('#scr').innerHTML = h; if (h.includes('class="tz"')) fitTz(QV); if (h.includes('data-pz=')) PZ.drawn(QV); };
  const curM = () => actM().m;
  // §901 (רמי): אחרי ששולחים ניחוש - חידון שמחכה על אותו משחק, או הזמנה לחידון המכביסטים
  const nickNow = () => S.nick || pred?.snap?.()?.profile?.nickname || null;
  const quickOk = () => !!nickNow() && member.approved !== false && age() !== null && age() >= 13;
  QR.next = () => {
    const M = actM(), m = M.m, p = M.p, q = M.q;
    const top2 = `<div class="qend" style="padding-bottom:6px"><img src="${BULL('welcome')}" alt="" style="height:148px;width:auto"><h2>הניחוש נשמר!</h2><p>${p?.state === 'full' ? `ניחשת ${esc(p.P.guess)} ${esc(against(m.opponent))}. ` : ''}אפשר לשנות עד ${p?.lockAt ? till(p.lockAt) : 'שעת הנעילה'}.</p></div>${roundHtml(M)}`;
    let box;
    if (q.joined && !needQ(M)) box = ''; // §915: החידון כבר הושלם/נסגר - נשאר רק המשוב
    else if (q.joined && q.state === 'going') box = `<div class="card nxt"><div class="h2">החידון ${esc(toward(m.opponent))} באמצע</div><p class="empty">${q.a?.waiting ? 'השאלה הבאה מחכה לך.' : 'השעון של השאלה ממשיך לרוץ.'}</p><button class="btn" data-a="q:resume" style="margin-top:10px">חזרה לחידון ›</button></div>`;
    else if (q.joined) box = `<div class="card nxt"><small class="gn q">חידון המכביסטים</small><div class="h2" style="margin-top:4px">נשאר לך החידון ${esc(toward(m.opponent))}</div><p class="empty">5 שאלות שעוד לא ענית עליהן. ${q.lockAt ? quizClose(q.lockAt) + '.' : ''}</p><button class="btn" data-a="q:ready" style="margin-top:10px">לחידון ›</button></div>`;
    else box = `<div class="card nxt"><small class="gn q">האתגר השני</small><div class="h2" style="margin-top:4px">עכשיו – חידון המכביסטים</div><p class="empty">${DESC_Q}${q.lockAt && q.qz?.status === 'open' ? ` ${quizClose(q.lockAt)}.` : ''}</p>${przJoin()}
      ${quickOk() ? `<p class="empty" style="margin-top:10px">נכנסים עם אותו שם: <b>${esc(nickNow())}</b></p><div id="qage">${ageHtml()}</div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="ck ${jf.ok ? 'on' : ''}" data-a="q:jok" role="checkbox" aria-checked="${jf.ok}" style="width:auto"><i>${jf.ok ? '✓' : ''}</i><span>${pred ? 'קראתי ואני מסכים לכללים של חידון המכביסטים' : 'קראתי ואני מסכים לתקנון חידון המכביסטים'}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div><div class="err" id="err"></div><button class="btn" data-a="q:quick" style="margin-top:6px">להצטרפות לחידון המכביסטים עכשיו ›</button>`
        : `<button class="btn" data-a="q:join" style="margin-top:10px">להצטרפות לחידון המכביסטים עכשיו ›</button>`}</div>`;
    qset(`${top2}${box || (allIn(M) ? afterHtml(M) : '')}${fbBox('p', m.id)}${box ? '' : PZ.end('fan', 'guess', m.id)}<button class="btn ghost" data-a="hub" style="margin-top:10px">${box ? 'אחר כך' : 'חזרה ל-Yellow League'}</button>`);
  };
  // §907 (רמי): מי שבמשחק אחד בלבד (הניחוש) - פעם אחת בכל פתיחה של האפליקציה, מסך "עוד צעד אחד" עם הצטרפות בלחיצה
  // §910: ההרשמה לשני המשחקים נכשלה בחלק של המבחן - משלימים לבד, בשקט (האוהד כבר אישר את שני התקנונים)
  let pendBusy = false;
  function finishPend() {
    if (pendBusy || S.profile || S.off) return; let p = null; try { p = JSON.parse(localStorage.getItem('yz_qpend_' + uid)); } catch { p = null; } if (!p?.nickname) return;
    pendBusy = true; qc.join(p).then(async () => { try { localStorage.removeItem('yz_qpend_' + uid); } catch { /* אין אחסון */ } S.profile = await qc.profile().catch(() => null) || { nickname: p.nickname }; if (!dead) { await load().catch(() => {}); drawCard(); } }).catch(() => {}).finally(() => { pendBusy = false; });
  }
  function nudgeBoth() {
    if (S.nudged || !S.ready || S.off || S.profile || member.approved === false) return;
    const M = model(); if (!M.p?.joined || (age() !== null && age() < 13)) return;
    S.nudged = true; setTimeout(() => { if (top()?.l === 'hub') openQ('both'); }, 350);
  }
  QR.both = () => {
    const M = actM(), q = M.q, m = M.m;
    qset(`<div class="qend" style="padding-bottom:6px"><img src="${BULL('welcome')}" alt="" style="height:148px;width:auto"><h2>עוד צעד אחד</h2><p>ההרשמה שלך ל-Yellow League עוד לא שלמה. בליגה 2 אתגרים לפני כל משחק, וחידון המכביסטים עוד סגור בשבילך.</p></div>${roundHtml(M)}
      <div class="card"><small class="gn q">חידון המכביסטים</small><div class="h2" style="margin-top:4px">5 שאלות על מכבי והיריבה</div><p class="empty">${DESC_Q}${m && q.lockAt && q.qz?.status === 'open' ? ` ${quizClose(q.lockAt)}.` : ''} הנקודות נספרות גם בליגות החברים.</p>${przJoin()}
      ${quickOk() ? `<p class="empty" style="margin-top:10px">נכנסים עם אותו שם: <b>${esc(nickNow())}</b></p><div id="qage">${ageHtml()}</div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="ck ${jf.ok ? 'on' : ''}" data-a="q:jok" role="checkbox" aria-checked="${jf.ok}" style="width:auto"><i>${jf.ok ? '✓' : ''}</i><span>${pred ? 'קראתי ואני מסכים לכללים של חידון המכביסטים' : 'קראתי ואני מסכים לתקנון חידון המכביסטים'}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div><div class="err" id="err"></div><button class="btn" data-a="q:quick" style="margin-top:6px">להשלים את ההרשמה לליגה ›</button>`
        : `<button class="btn" data-a="q:join" style="margin-top:10px">להשלים את ההרשמה לליגה ›</button>`}</div><button class="btn ghost" data-a="hub" style="margin-top:10px">אחר כך</button>`);
  };
  /* ───── הצטרפות: כינוי, גיל 13+ (13-17 עם אישור הורה, §858), תקנון ───── */
  const jf = { nick: null, ok: false, birth: '', parent: false }; // §875: אישור הורה לא מסומן מראש
  const ageOf = (b) => { const [y, mo, d] = String(b || '').split('-').map(Number); if (!d) return null; const n = new Date(t0()); return n.getFullYear() - y - ((n.getMonth() + 1) * 100 + n.getDate() < mo * 100 + d ? 1 : 0); };
  const isoOf = (s) => { const g = s.replace(/\D/g, ''), [d, mo, y] = [+g.slice(0, 2), +g.slice(2, 4), +g.slice(4, 8)], x = new Date(y, mo - 1, d); return g.length === 8 && x.getFullYear() === y && x.getMonth() === mo - 1 && x.getDate() === d && y > 1900 && x <= new Date(t0()) ? `${g.slice(4, 8)}-${g.slice(2, 4)}-${g.slice(0, 2)}` : ''; };
  const birth = () => member.birthDate || isoOf(jf.birth), age = () => ageOf(birth());
  const suggested = () => S.nick || [member.firstName, member.lastName ? member.lastName[0] + '.' : ''].filter(Boolean).join(' ').slice(0, 20);
  const ageHtml = () => {
    const a = age(); if (a === null || a >= 18) return '';
    if (a < 13) return `<div class="info"><span><b>חידון המכביסטים הוא מגיל 13.</b> אפשר לשחק יחד עם הורה, דרך החשבון שלו.${member.birthDate ? ' התאריך אצלנו לא נכון? אפשר לתקן אותו בפרטים האישיים.' : ''}</span></div>`;
    return member.parentOk ? '' : `<button class="ck ${jf.parent ? 'on' : ''}" data-a="q:jpar" role="checkbox" aria-checked="${jf.parent}"><i>${jf.parent ? '✓' : ''}</i><span>יש לי אישור מהורה להשתתף</span></button>`;
  };
  const keepJ = () => { const n = QV.$('#qn'), b = QV.$('#qbd'); if (n) jf.nick = n.value; if (b) jf.birth = b.value; };
  QR.join = () => {
    qset(`<div class="qhero"><div class="qhh"><h2>ברוכים הבאים<br>לחידון המכביסטים</h2><div class="tag">Yellow<br>League</div></div><p>5 שאלות על מכבי והיריבה לפני כל משחק. צוברים נקודות לאורך העונה ומטפסים בטבלאות.${prizeContest() ? ' יש תחרות עם פרסים.' : ''}</p></div>
      <div class="card"><div class="fld" style="margin-top:0"><label for="qn">השם שלך בטבלאות</label><input type="text" id="qn" value="${esc(jf.nick ?? suggested())}" maxlength="20" autocomplete="off"><small>${S.nick ? 'אותו שם כמו בניחוש הצהוב, אפשר לבחור אחר.' : 'ככה תופיע בטבלאות של חידון המכביסטים.'}</small></div>
      ${member.birthDate ? '' : `<div class="fld"><label for="qbd">תאריך לידה</label><input type="text" id="qbd" value="${esc(jf.birth)}" placeholder="DD/MM/YYYY" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="off" style="text-align:center"><small>נשמר בפרטים האישיים שלך, ולא מוצג לאחרים.</small></div>`}</div>
      <div id="qage">${ageHtml()}</div>
      <div style="display:flex;align-items:center;gap:6px"><button class="ck ${jf.ok ? 'on' : ''}" data-a="q:jok" role="checkbox" aria-checked="${jf.ok}" style="width:auto"><i>${jf.ok ? '✓' : ''}</i><span>${pred ? 'קראתי ואני מסכים לכללים של חידון המכביסטים' : 'קראתי ואני מסכים לתקנון חידון המכביסטים'}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div>
      <div class="err" id="err"></div>${member.approved === false ? '<button class="btn" disabled>להצטרף לחידון המכביסטים</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>' : `<button class="btn" data-a="q:dojoin">${pred ? 'להשלים את ההרשמה לליגה' : 'להצטרף לחידון המכביסטים'}</button>`}`);
  };
  function fail(msg) { const e = QV.$('#err'); if (!e) return toast(msg, 3000); e.textContent = msg; e.style.display = 'block'; }
  async function doJoin() {
    keepJ();
    const n = (jf.nick ?? suggested()).trim(), bad = nicknameProblem(n);
    if (bad) return fail('השם: ' + bad);
    const a = age();
    if (a === null) return fail('צריך למלא תאריך לידה מלא, למשל 25/03/1990');
    if (a < 13) return fail('חידון המכביסטים הוא מגיל 13. אפשר לשחק יחד עם הורה, דרך החשבון שלו');
    const minor = a < 18 && !member.parentOk;
    if (minor && !jf.parent) return fail('מגיל 13 עד 17 צריך אישור של הורה כדי להשתתף');
    if (!jf.ok) return fail('צריך לאשר את התקנון כדי להצטרף');
    try {
      if (!member.birthDate) { const b = birth(); await qc.saveBirthDate(b); member.birthDate = b; }
      await qc.join({ nickname: n, parentOk: minor });
    } catch (e) { return fail(e instanceof TypeError ? NET : e.message); }
    S.profile = await qc.profile().catch(() => S.profile) || { nickname: n };
    Object.assign(jf, { nick: null, ok: false });
    await load().catch(() => {}); drawCard();
    const M = model(); toast('ברוך הבא לחידון המכביסטים', 2400);
    if (M.q.state === 'todo') openQ('ready', {}, true); else home();
  }

  /* ───── לפני החידון + 3-2-1 ───── */
  QR.ready = () => {
    const M = actM();
    if (M.q.state !== 'todo') return home();
    qset(`<div class="qhero"><h2 style="margin-top:0">מוכנים?</h2><p>${esc(quizTitle(M.m.opponent))}. ${quizClose(M.q.lockAt)}.</p></div>
      <div class="card"><ul class="rules"><li><i>5</i><span><b>5 שאלות</b> · 2 נקודות לכל תשובה נכונה</span></li><li><i>⏱</i><span><b>שעון לכל שאלה</b> · 22 עד 35 שניות</span></li><li><i>1</i><span><b>ניסיון אחד</b> · בוחרים ומאשרים, בלי חזרה</span></li><li><i>!</i><span><b>יציאה לא עוצרת את השעון</b></span></li></ul></div>${RP(M) ? `<div class="pzf" style="margin-top:12px">${przRound(RP(M))}</div>` : ''}
      <button class="btn" data-a="q:start" style="margin-top:14px">יאללה, מתחילים</button><p class="note">בלי לחפש ובלי עזרה - כולם באותם תנאים. התשובות אחרי המשחק.</p>`);
  };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  async function countdown(opp) {
    const cnt = document.createElement('div'); cnt.className = 'cnt'; QV.r.append(cnt);
    for (const n of [3, 2, 1, 0]) {
      cnt.innerHTML = `<div class="cnt-top"><div class="tag">Yellow<br>League</div><span>${esc(quizTitle(opp))}</span></div><div class="cnt-dial ${n ? '' : 'go'}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg ${calm() ? '' : 'run'}"/></svg>${n ? `<b>${n}</b>` : `<img src="${img('wreath-navy.webp')}" alt="">`}</div><div class="cnt-facts"><span><b>5</b> שאלות</span><span><b>2</b> דקות</span><span><b>1</b> ניסיון</span></div><p class="cnt-tip ${n ? '' : 'go'}">${['יאללה!', 'עוד לא... עוד לא... עוד לא...', 'עוד לא... עוד לא...', 'עוד לא...'][n]}</p>`;
      if (n) navigator.vibrate?.(20);
      await new Promise((r) => setTimeout(r, n ? 800 : 550));
    }
    return cnt;
  }
  let starting = false;
  async function startQuiz() {
    const M = actM(); if (starting || !M.m) return; starting = true;
    const mid = M.m.id, cnt = await countdown(M.m.opponent);
    try { const r = await qc.start(mid); cnt.remove(); applyView(mid, r, null, true); }
    catch (e) { cnt.remove(); toast(e instanceof TypeError ? 'אין חיבור. החידון לא התחיל, ואפשר לנסות שוב' : e.message, 3500); if (e.code === 'closed') { await load().catch(() => {}); drawCard(); render(); } }
    finally { starting = false; }
  }

  /* ───── השאלה: אחת בכל פעם, רק מהשרת. השעון מציג את הדדליין של השרת ───── */
  // Qs = { mid, q (view.q: id,type,text,time,n,of,shownAt,deadline,last,seq,...), val, dirty, inflight, again, busy } או { mid, wait: { missed, n, of } }
  let Qs = null, tick = null, sendT = null, retryT = null, hot = false;
  const clone = (v) => (Array.isArray(v) ? [...v] : v);
  const leftQ = () => (Qs?.q ? ms(Qs.q.deadline) - GRACE_MS - t0() : 0);
  // §879 (רמי 16.12): חזרה לאפליקציה אחרי שזמן השאלה עבר - השרת נועל אותה (נספרת הבחירה האחרונה שנקלטה בזמן) ומציג עכשיו את הבאה.
  // האוהד צריך לדעת שזה קרה: הודעה קבועה מעל השאלה החדשה (לא טוסט שנעלם), או במסך הסיום כשכל זמן החידון עבר.
  // away = חזרה מבחוץ (resume). המספר האחרון שהוצג נשמר גם ב-localStorage, כדי שזה יעבוד גם אחרי שהאפליקציה נסגרה.
  function applyView(mid, r, wasN, fresh, away = false) {
    if (r.notStarted) { Qs = null; return openQ('ready', {}, true); }
    if (r.done) { Qs = null; S.att[mid] = { done: true }; memSet('done_' + mid, 1); memSet('qn_' + mid, null); drawCard(); return openQ('done', { mid, answered: r.answered, away: away && wasN != null, missed: r.missed }, true); }
    // §879 (רמי 16.12): הזמן של שאלה נגמר בזמן שיצא - השרת מחכה ללחיצה, והשעון של הבאה מתחיל רק אז
    if (r.wait) { stopTick(); Qs = { mid, wait: r.wait }; S.att[mid] = { done: false, waiting: true }; memSet('qn_' + mid, r.wait.n); drawCard(); if (top()?.id !== 'q') openQ('q', {}, fresh || top()?.id === 'ready'); else QR.q(); return; }
    const moved = Qs && Qs.mid === mid && Qs.q?.id !== r.q.id;
    if (!Qs || moved || Qs.mid !== mid) Qs = { mid, val: r.q.last ?? null, dirty: false };
    else if (!Qs.dirty && !Qs.inflight) Qs.val = r.q.last ?? Qs.val;
    Object.assign(Qs, { q: r.q, busy: false });
    S.att[mid] = { done: false };
    memSet('qn_' + mid, r.q.n);
    if (wasN && r.q.n > wasN) Qs.note = `הזמן לשאלה ${wasN} נגמר${away ? ' בזמן שיצאת' : ''}. ממשיכים לשאלה ${r.q.n}.${away ? ' בחירה שנקלטה לפני שיצאת נספרת.' : ''}`;
    if (top()?.id !== 'q') openQ('q', {}, fresh || top()?.id === 'ready'); else QR.q();
  }
  QR.q = () => {
    const q = Qs?.q;
    QV.$('.top .back').style.visibility = q ? 'hidden' : ''; QV.$('[data-a="exit"]').style.visibility = q ? 'hidden' : '';
    if (Qs?.wait) { // §879: מסך ההמתנה. אין כאן שום דבר מהשאלה הבאה
      const w = Qs.wait;
      return qset(`<div class="qbar"><div class="n"><b>שאלה ${w.n} מתוך ${w.of}</b></div></div>
        <div class="prog">${Array.from({ length: w.of }, (_, i) => `<i class="${i + 1 < w.n ? 'f' : ''}"></i>`).join('')}</div>
        ${w.missed ? `<div class="qnote" role="status">הזמן לשאלה ${w.missed} נגמר בזמן שיצאת. בחירה שנקלטה בזמן נספרת.</div>` : ''}
        <div class="qwait"><b>שאלה ${w.n} מחכה לך</b><span>השעון שלה מתחיל רק כשלוחצים.</span></div>
        <button class="btn" data-a="q:go" ${Qs.going ? 'disabled' : ''}>לשאלה ${w.n} ›</button><div id="netq"></div>`);
    }
    if (!q) return qset('<p class="empty" style="text-align:center;margin-top:30px">חוזרים לחידון...</p>');
    const v = Qs.val;
    const opts = (q.options || []).map((o) => `<button class="opt ${v === o.id ? 'on' : ''}" aria-pressed="${v === o.id}" data-a="v:${o.id}">${esc(o.t)}</button>`).join('');
    let body = '';
    if (q.type === 'mc') body = `<div class="big4">${opts}</div>`;
    if (q.type === 'image') body = `<button class="qimg" data-a="zoom" aria-label="הגדלת התמונה">${qimgTag(q.image, Qs.mid)}</button><div class="big4">${opts}</div>`;
    if (q.type === 'year') body = `<div class="yr"><input id="qin" type="text" inputmode="numeric" maxlength="4" dir="ltr" placeholder="שנה" value="${v ?? ''}" autocomplete="off" aria-label="שנה"></div><p class="qhint">שנה בין ${q.range[0]} ל-${q.range[1]}</p>`;
    if (q.type === 'typed' || q.type === 'hints') body = `${(q.clues || []).map((c) => `<div class="clue">${esc(c)}</div>`).join('')}<input class="tin" id="qin" type="text" placeholder="מקלידים שם" value="${esc(v ?? '')}" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="התשובה"><p class="note">בלי השלמה אוטומטית. מספיק שם משפחה, אם הוא חד-משמעי.</p>`;
    if (q.type === 'score') {
      const [a, b] = v || ['-', '-'], st = (i, x) => `<div class="stp"><button data-a="sc:${i}:1" aria-label="עוד שער" ${x !== '-' && x >= 15 ? 'aria-disabled="true"' : ''}>+</button><button data-a="sc:${i}:-1" aria-label="פחות שער" ${x === '-' || !x ? 'aria-disabled="true"' : ''}>−</button></div>`;
      body = `<div class="jers" style="direction:rtl"><div class="jer">${JER('#FFD400', a)}<div class="nm">מכבי</div>${st(0, a)}</div><div class="colon">:</div><div class="jer">${JER('#1E4FB8', b)}<div class="nm">היריבה</div>${st(1, b)}</div></div>`;
    }
    if (q.type === 'order') { const o = v || []; body = `<p class="qs">לוחצים לפי הסדר: הראשון קודם. לחיצה שנייה מבטלת.</p><div class="ord">${q.items.map((it) => { const i = o.indexOf(it.id); return `<button class="${i >= 0 ? 'on' : ''}" data-a="or:${it.id}"><i>${i >= 0 ? i + 1 : ''}</i><span>${esc(it.t)}</span></button>`; }).join('')}</div>`; }
    qset(`<div class="qbar"><div class="n"><b>שאלה ${q.n} מתוך ${q.of}</b><span id="tot"></span></div><div class="ring" id="ring"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="27"/><circle class="fg" cx="32" cy="32" r="27" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><b id="sec"></b></div></div>
      <div class="prog">${Array.from({ length: q.of }, (_, i) => `<i class="${i + 1 < q.n ? 'f' : i + 1 === q.n ? 'c' : ''}"></i>`).join('')}</div>
      ${Qs.note ? `<div class="qnote" role="status">${esc(Qs.note)}</div>` : ''}<div class="qtext">${esc(q.text)}</div>${body}
      <div class="cfw"><button class="btn conf2" data-a="q:confirm">אישור תשובה</button></div><div id="netq"></div>`); // §885: הכפתור בתוך פס צף עם רקע - תשובה שגוללת מתחתיו לא נראית "מכוסה"
    setConfirm(); startTick();
  };
  const setConfirm = () => { const b = QV.$('[data-a="q:confirm"]'); if (!b || !Qs) return; const ok = sendable(Qs.q, Qs.val) && !Qs.busy; b.disabled = !ok; b.style.opacity = ok ? '' : '.45'; };
  let hotFor = null;
  function startTick() { stopTick(); if (hotFor !== Qs?.q.id) { hot = false; hotFor = Qs?.q.id; } tick = setInterval(onTick, 200); onTick(); }
  function stopTick() { clearInterval(tick); tick = null; }
  function onTick() {
    if (!Qs || top()?.id !== 'q') return stopTick();
    if (!Qs.q) return stopTick();
    const left = leftQ(), sec = Math.max(0, Math.ceil(left / 1000));
    const fg = QV.$('.ring .fg'); if (!fg) return;
    fg.style.strokeDashoffset = String(169.6 * (1 - Math.max(0, Math.min(1, left / (Qs.q.time * 1000)))));
    QV.$('#sec').textContent = sec;
    const h = sec <= 3; if (h !== hot) { hot = h; QV.$('#ring').classList.toggle('hot', h); if (h) navigator.vibrate?.(40); }
    if (left <= 1500 && Qs.dirty && !Qs.inflight) flushSel(); // השנייה האחרונה: בלי השהיה
    if (left <= 0 && !Qs.busy) { stopTick(); advance(false); }
  }
  // כל שינוי בחירה נשלח לשרת. לחיצה - מיד; הקלדה - אחרי 300ms של שקט. אחת בכל פעם, האחרונה גוברת (seq)
  function changed(immediate) {
    setConfirm();
    if (!Qs || !sendable(Qs.q, Qs.val)) return;
    Qs.dirty = true; clearTimeout(sendT);
    if (immediate || leftQ() < 2000) flushSel(); else sendT = setTimeout(flushSel, 300);
  }
  async function flushSel() {
    clearTimeout(sendT);
    if (!Qs?.dirty) return;
    if (Qs.inflight) { Qs.again = true; return; }
    const S0 = Qs, q = S0.q, v = clone(S0.val), seq = qc.nextSeq(q.seq || 0);
    S0.dirty = false; S0.inflight = true;
    try {
      const r = await qc.select(S0.mid, q.id, v, seq);
      if (Qs !== S0 || Qs.q.id !== q.id) return;
      if (r.ok === false) { if (r.why === 'not_current' || r.why === 'late') { if (r.done || r.q || r.wait) applyView(S0.mid, r, q.n); } return; }
      if (r.seq) q.seq = r.seq;
      netMsg('');
    } catch (e) {
      if (Qs !== S0) return;
      if (e instanceof TypeError || e.code === 'busy') { S0.dirty = true; netMsg('אין חיבור: הבחירה עוד לא נקלטה. השעון ממשיך לרוץ.'); clearTimeout(retryT); retryT = setTimeout(() => { if (Qs === S0 && leftQ() > 0) flushSel(); }, 1500); }
      else if (e.code !== 'bad_value') netMsg(esc(e.message));
    } finally { S0.inflight = false; if (S0.again && Qs === S0) { S0.again = false; flushSel(); } }
  }
  function netMsg(m) { const el = QV.$('#netq'); if (el) el.innerHTML = m ? `<div class="netbad">${m}</div>` : ''; }
  // אישור / הזמן נגמר: השרת נועל את השאלה ומחזיר את הבאה. אישור כפול לא מדלג (qid)
  async function advance(confirm) {
    if (!Qs?.q || Qs.busy) return;
    const S0 = Qs, q = S0.q; S0.busy = true; stopTick(); clearTimeout(sendT); setConfirm();
    const v = (confirm || S0.dirty) && sendable(q, S0.val) ? clone(S0.val) : undefined;
    try { const r = await qc.next(S0.mid, q.id, v, v !== undefined ? qc.nextSeq(q.seq || 0) : undefined); if (Qs === S0) { S0.dirty = false; applyView(S0.mid, r, null); } }
    catch (e) {
      if (Qs !== S0) return;
      S0.busy = false;
      if (e instanceof TypeError || e.code === 'busy') { netMsg('אין חיבור. התשובות שכבר נקלטו שמורות. כשהחיבור יחזור ממשיכים מהשאלה הנוכחית, אם הזמן שלה עוד לא עבר.'); waitOnline(); }
      else { toast(e.message, 3000); resumeQ(); }
    }
  }
  let onlineWait = null;
  function waitOnline() {
    clearInterval(onlineWait);
    onlineWait = setInterval(() => { if (!Qs || top()?.id !== 'q') return clearInterval(onlineWait); if (navigator.onLine !== false) { clearInterval(onlineWait); resumeQ(); } }, 2000);
  }
  async function resumeQ(mid) {
    mid ||= Qs?.mid || curM()?.id; if (!mid) return;
    const wasN = (Qs?.mid === mid ? Qs.q?.n : null) ?? memGet('qn_' + mid);
    try { const r = await qc.resume(mid); applyView(mid, r, wasN, false, true); netMsg(''); }
    catch (e) { if (e instanceof TypeError) { if (top()?.id === 'q') { netMsg('אין חיבור. ננסה שוב לבד כשהחיבור יחזור.'); waitOnline(); } else toast(NET, 2600); } else toast(e.message, 3000); }
  }
  function leaveQuiz() { if (Qs?.dirty) flushSel(); stopTick(); clearInterval(onlineWait); }
  async function goNext() {
    const S0 = Qs; if (!S0?.wait || S0.going) return;
    S0.going = true; QR.q();
    try { const r = await qc.go(S0.mid); if (Qs === S0) applyView(S0.mid, r, null); }
    catch (e) { if (Qs !== S0) return; S0.going = false; QR.q(); netMsg(e instanceof TypeError || e.code === 'busy' ? 'אין חיבור. אפשר ללחוץ שוב כשהחיבור יחזור.' : esc(e.message)); }
  }

  QR.done = ({ mid, answered = 0, away = false, missed = null }) => {
    const M = actM(), n = 5, miss = n - answered, predTodo = M.p?.joined && ['none', 'partial'].includes(M.p.state), predJoin = M.m?.id === mid && !!M.p && !M.p.joined && member.approved !== false && (!M.p.lockAt || ms(M.p.lockAt) > M.t);
    qset(`${away ? `<div class="qnote" role="status">${missed ? `הזמן לשאלה ${missed} נגמר בזמן שיצאת` : 'החידון ננעל בזמן שיצאת'}. התשובות שנקלטו בזמן נספרות.</div>` : ''}<div class="qend"><img src="${BULL('welcome')}" alt=""><h2>עשית את שלך!</h2><p>החידון הושלם</p><div class="okline">${answered} מתוך ${n} תשובות נקלטו בשרת</div>${miss > 0 ? `<p class="empty" style="margin-top:8px">${miss === 1 ? 'שאלה אחת נשארה' : `${miss} שאלות נשארו`} בלי תשובה: הזמן נגמר לפני שנקלטה תשובה.</p>` : ''}</div>
      ${M.m?.id === mid ? roundHtml(M) : ''}${predTodo && M.m?.id === mid ? `<div class="card nxt"><small class="gn">הניחוש הצהוב</small><div class="h2" style="margin-top:4px">${M.p.state === 'partial' ? `נשאר להשלים את הניחוש ${isDerby(M.m.opponent) ? 'לדרבי' : `למשחק נגד ${esc(M.m.opponent)}`}` : `נשאר לך לנחש את ${isDerby(M.m.opponent) ? 'הדרבי' : `המשחק נגד ${esc(M.m.opponent)}`}`}</div><p class="empty">${M.p.state === 'partial' ? `מילאת ${M.p.n} מתוך ${M.p.total}. ` : ''}${M.p.lockAt ? `ננעל ${lockWord(M.p.lockAt)} ב-${hour(M.p.lockAt)}.` : ''}</p><button class="btn" data-a="p:predict" style="margin-top:10px">המשך לנחש ›</button></div>`
        : predJoin ? `<div class="card nxt"><small class="gn">האתגר השני</small><div class="h2" style="margin-top:4px">עכשיו – הניחוש הצהוב</div><p class="empty">${descP()}${M.p.lockAt ? ` ננעל ${lockWord(M.p.lockAt)} ב-${hour(M.p.lockAt)}.` : ''} הנקודות נספרות גם בליגות החברים.</p><button class="btn" data-a="p:join" style="margin-top:10px">להשלים את ההרשמה לליגה ›</button></div>` : M.m?.id === mid && M.cycle !== 'cancelled' ? afterHtml(M) : ''}${fbBox('q', mid)}${PZ.end('ben', 'quiz', mid)}<button class="btn ghost" data-a="hub" style="margin-top:10px">חזרה ל-Yellow League</button>`); // §908 (רמי): בסוף החידון - הניחוש שמחכה או הזמנה אליו
  };

  /* ───── תוצאות אחרי הפרסום: תשובות, הסברים, אחוז שצדקו, מקום ───── */
  // §886: הסבר בנקודות - כל שורה ב-explain היא נקודה ("- "/"• " בהתחלה לא חובה). הסבר ישן בפסקה: עד 2 משפטים, כל אחד מקוצר. עד 3 נקודות
  // §889 (רמי: "משהו מרגש לכל שאלה"): שורה שמתחילה ב-★ היא "הרגע" - מוצגת מודגשת מעל הנקודות
  const bullets = (t) => { if (!t) return ''; const s = String(t).trim(), all = s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean), mo = all.find((x) => x.startsWith('★')), ln = all.filter((x) => x !== mo).map((x) => x.replace(/^[-•·*]\s*/, '')); const pts = (ln.length > 1 || mo ? ln : s.split(/(?<=[.!?])\s+/).slice(0, 2)).slice(0, 3).map((x) => (x.length > 80 ? `${x.slice(0, 78).replace(/\s+\S*$/, '')}…` : x)); return `${pts.length ? `<ul class="qb">${pts.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`; };
  // §892 (רמי: "לראות את כל הרגעים בלי ללחוץ"): שורת ה-★ מוצגת כבר בשורה הסגורה, מתחת לתשובה הנכונה. הנקודות נשארות בפתיחה
  const moment = (t) => { const mo = String(t || '').split(/\r?\n/).map((x) => x.trim()).find((x) => x.startsWith('★')); return mo ? `<span class="qm">★ ${esc(mo.replace(/^★\s*/, ''))}</span>` : ''; };
  // §886 (רמי: "איפה הוא ביחס לאחרים"): שורה אחת מהדירוג של המחזור. "יותר טוב מ-X%" רק כשאין שוויון (בשוויון אין לנו כמה חולקים את המקום)
  // §889 (רמי: "כמה צדק ביחס לכולם"): שורה שנייה מהממוצע של המחזור (quizCrowd.avg, בנקודות - כבר מחושב בשרת)
  const avgLine = (r, cr) => (cr?.avg == null ? '' : `<span class="sav">הממוצע של כולם: <b>${String(cr.avg)}</b> נק׳ · ${r.points > cr.avg ? 'היית מעל הממוצע' : r.points === cr.avg ? 'בדיוק בממוצע' : 'הפעם מתחת לממוצע'}</span>`);
  const standLine = (r, cr) => { if (r.roundPos == null || !r.roundN) return cr?.avg != null ? `<div class="stand">${avgLine(r, cr)}</div>` : ''; const better = !r.roundShared && r.roundN > 1 ? Math.round(((r.roundN - r.roundPos) / (r.roundN - 1)) * 100) : null; return `<div class="stand"><b>מקום <bdi dir="ltr">${r.roundPos}</bdi></b>${better != null && better > 0 ? `<span>יותר טוב מ-${better}% מהמשתתפים</span>` : r.roundShared ? '<span>בשוויון עם אחרים</span>' : ''}${avgLine(r, cr)}</div>`; };
  // §979: "שאלה אחרי שאלה" של החידון - משותף לתוצאות החידון ולסיכום המחזור
  function quizList(mid, r, rev, cr) {
    const pct = cr?.pct || {};
    const rows = r ? r.rows : rev.map((q) => ({ id: q.id, given: null, ok: false, voided: q.voided, ms: null, pts: q.voided ? 2 : 0, none: true }));
    return rows.map((x) => {
      const q = rev.find((y) => y.id === x.id); if (!q) return '';
      const vd = x.voided || q.voided, mine = fmtAnswer(q, x.given);
      // §886 (רמי: "המון תוכן"): סגור = שורה אחת (✓/✗, השאלה בקצרה, התשובה הנכונה, נקודות). פתוח = השאלה המלאה, מה ענית (רק כשטעית), תמונה, הסבר, ושורה קטנה אחת של אחוז+זמן
      // §886 (רמי: "בנקודות, לא לספר סיפור. ומה ענו נכון תדגיש"): התשובה הנכונה בתגית, אחוז שצדקו לידה, ההסבר בנקודות (bullets)
      const meta = x.ok && x.ms != null ? `ענית ב-${(x.ms / 1000).toFixed(1)} שנ׳` : '', pc = pct[x.id] != null && !vd ? `<span class="pc">${pct[x.id]}% צדקו</span>` : '';
      return `<details class="qa"><summary><span class="mk ${vd ? 'vd' : x.ok ? 'ok' : ''}">${vd ? '+' : x.ok ? '✓' : '✗'}</span><div><small>${esc(q.text)}</small><span class="ar"><b class="ans">${vd ? 'השאלה נפסלה' : `✓ ${rightAnswer(q)}`}</b>${pc}</span>${vd ? '' : moment(q.explain)}</div>${r ? `<em>${x.pts}</em>` : ''}<i class="chv" aria-hidden="true">‹</i></summary><div class="qd">${vd ? `<span class="vdn">השאלה נפסלה. כל מי שהתחיל את החידון מקבל עליה 2 נקודות.</span>` : ''}<span class="qfull">${esc(q.text)}</span>${r && !vd && !x.ok ? `ענית: <b>${mine ?? 'לא ענית'}</b>` : ''}${q.type === 'image' && (q.revealImage || q.image) ? qimgTag(q.revealImage || q.image, mid, 'rimg', true) : ''}${bullets(q.explain)}${meta ? `<small class="meta">${meta}</small>` : ''}</div></details>`;
    }).join('');
  }
  QR.results = async ({ mid }) => {
    mid ||= curM()?.id;
    qset('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');
    const qz = S.quizzes.find((x) => x.matchId === mid) || S.pub?.find((x) => x.matchId === mid) || { opponent: '' };
    const [r, rev, cr] = await Promise.all([qc.result(mid), qc.reveal(mid), qc.crowd(mid)]);
    if (top()?.id !== 'results') return;
    if (!rev) return qset(`<div class="card">${row(SVG.cal, 'התוצאות עוד לא פורסמו', 'הן יתפרסמו בערך שעה אחרי המשחק, יחד עם תוצאות הניחושים.')}</div>`);
    S.res[mid] = r || null; markSum(`q${mid}`);
    const me = S.me, list = quizList(mid, r, rev, cr);
    const bar = nextBar(duoNow(), 'q', {}, esc); // §932
    if (!r) return qset(`<div class="card">${row(SVG.cal, 'לא השתתפת בחידון הזה', 'אלה היו השאלות והתשובות. נתראה בחידון הבא.')}</div><div class="card"><div class="h2">השאלות והתשובות</div>${list}</div><button class="btn ghost" data-a="q:table" style="margin-top:12px">לטבלאות</button>${bar}`);
    const high = r.points >= 8, up = me?.change > 0 || (cr?.avg != null && r.points > cr.avg);
    const monthTxt = me?.month ? `ב${monthName(me.month)}` : 'בחודש';
    qset(`<div class="card rev"><div class="res10"><div><div class="lbl">${esc(quizTitle(qz.opponent))}</div><div class="big" dir="ltr">${r.points}<small>/${MAX}</small></div><div class="lbl">${r.correct} תשובות נכונות מתוך 5</div><p style="font-weight:800;margin-top:6px">${high ? 'רואים שאתה חי את מכבי' : 'במחזור הבא חוזרים חזקים'}</p></div><img src="${BULL(high || up ? 'celebrate' : 'encourage')}" alt=""></div>
      ${standLine(r, cr)}<div class="rk3" style="grid-template-columns:1fr 1fr"><div><b>${rankTxt(me)} ${delta(me?.change)}</b><span>בעונה</span></div><div><b>${me?.monthPos != null ? rankTxt({ pos: me.monthPos, shared: me.monthShared }) : '-'}</b><span>${monthTxt}</span></div></div></div>
      ${pred?.spoil?.(mid, 'p:') || ''}<div class="card"><div class="h2">שאלה אחרי שאלה</div><p class="qhint">לוחצים על שאלה להסבר קצר</p>${list}</div>
      <div class="two"><button class="btn ghost" data-a="q:share:${esc(mid)}">שיתוף התוצאה</button><button class="btn ghost" data-a="q:table">לטבלאות</button></div><p class="note">בשיתוף: ניקוד ומקום. בלי התשובות.</p>${bar}`);
    if (high || up) confetti();
  };

  /* ───── §979 סיכום המחזור: הניחוש והחידון בדף אחד (רמי: "דף אחד שלא יצטרכו להיכנס גם לזה וגם לזה"). המחזור הבא - למטה, בריבועים ובפס הקבוע ───── */
  // §1085 פרס המחזור בסיכום: רק אחרי הפרסום, ורק כשהיה פרס. שוויון - בלי שם, כי ההכרעה של Yellow Zone
  async function winBox(qz) {
    const r = roundPrize({ id: qz.matchId, opponent: qz.opponent, kickoff: qz.kickoff || qz.lockAt }); if (!r) return '';
    const tb = await qc.roundTable(qz.matchId).catch(() => null), w = (tb?.top || []).filter((x) => x.pos === 1); if (!w.length) return '';
    const me1 = w.some((x) => x.uid === uid), t = w.length > 1 ? (me1 ? 'סיימת במקום הראשון, בשוויון' : `${w.length} בשוויון במקום הראשון`) : me1 ? 'סיימת במקום הראשון' : `<bdi>${esc(w[0].nickname || 'אוהד')}</bdi> במקום הראשון`;
    return `<div class="pzf" style="margin-top:12px">${TROPHY}<div><small>פרס המחזור: ${esc(r.t)}</small><b class="t">${t}</b>${w.length > 1 ? '<span>ההכרעה של Yellow Zone</span>' : me1 ? '<span>ניצור קשר לגבי הפרס</span>' : ''}</div></div>`;
  }
  QR.round = async ({ mid }) => {
    qset('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');
    const qz = S.quizzes.find((x) => x.matchId === mid) || S.pub?.find((x) => x.matchId === mid) || null, qPub = qz?.status === 'published';
    const [Pp, Qq] = await Promise.all([pred?.roundPart ? pred.roundPart(mid).catch(() => null) : null, qPub ? Promise.all([qc.result(mid), qc.reveal(mid), qc.crowd(mid)]).catch(() => null) : null]), win = qPub ? await winBox(qz) : '';
    if (top()?.id !== 'round' || top().p?.mid !== mid) return;
    const [r, rev, cr] = Qq || [], Q = rev ? { r: r || null, rev, cr } : null;
    if (Q) S.res[mid] = Q.r;
    markSum(`q${mid}`); markSum(`p${mid}`);
    const opp = Pp?.m?.opponent || qz?.opponent || '', res = Pp?.res, d = duoNow();
    const kP = !Pp ? '' : Pp.total != null ? `<button class="k" data-a="q:jump:rp"><small>${ICO.ball}הניחוש הצהוב</small><b>${Pp.total} <span>נק׳</span></b><i>${Pp.avg != null ? `הממוצע: ${Pp.avg}` : ''}</i></button>`
      : `<div class="k off"><small>${ICO.ball}הניחוש הצהוב</small><b>${Pp.voided ? 'המשחק לא נספר' : !Pp.pred ? 'הפעם לא ניחשת' : 'הניקוד אחרי שהתוצאה תאושר'}</b></div>`;
    const kQ = !qz ? '' : Q?.r ? `<button class="k q" data-a="q:jump:rq"><small>${ICO.wreath}חידון המכביסטים</small><b><bdi dir="ltr">${Q.r.points}<span>/${MAX}</span></bdi></b><i>${Q.r.roundPos != null ? `מקום ${Q.r.roundPos} במחזור` : ''}</i></button>`
      : `<div class="k off"><small>${ICO.wreath}חידון המכביסטים</small><b>${Q ? 'הפעם לא שיחקת' : 'התוצאות עוד לא פורסמו'}</b></div>`;
    const both = !!(Pp?.total != null && Q?.r), high = (Q?.r?.points >= 8) || Pp?.up;
    const secP = !Pp ? '' : Pp.total != null ? `<div class="card rsec" id="rp"><div class="h2">הניחוש הצהוב <small>בסיס ${Pp.base} · בונוס ${Pp.bonus}</small></div>${Pp.rows}${Pp.nMore ? `<details class="rmore"><summary>עוד ${Pp.nMore === 1 ? 'ניחוש אחד' : `${Pp.nMore} ניחושים`}</summary>${Pp.more}</details>` : ''}${Pp.meter ? `<div class="h2" style="margin-top:14px">מה הצהובים חשבו</div>${Pp.meter}` : ''}</div>`
      : `<div class="card rsec" id="rp">${row(ICO.ball, 'הניחוש הצהוב', Pp.voided ? 'אף אחד לא מקבל על המשחק הזה נקודות' : !Pp.pred ? 'לא ניחשת במשחק הזה' : 'הניקוד יופיע כאן כשהתוצאה תאושר')}${Pp.meter ? `<div class="h2" style="margin-top:14px">מה הצהובים חשבו</div>${Pp.meter}` : ''}</div>`;
    const secQ = !qz ? '' : !Q ? `<div class="card rsec" id="rq">${row(SVG.cal, 'חידון המכביסטים', 'התוצאות יתפרסמו אחרי המשחק')}</div>`
      : `<div class="card rsec" id="rq"><div class="h2">חידון המכביסטים <small>${Q.r ? `${Q.r.correct} נכונות מתוך 5${Q.cr?.avg != null ? ` · הממוצע ${Q.cr.avg}` : ''}` : 'לא שיחקת. אלה השאלות והתשובות'}</small></div><p class="qhint">לוחצים על שאלה להסבר קצר</p>${quizList(mid, Q.r, Q.rev, Q.cr)}</div>${win}`;
    const pS = Pp?.season, qS = S.me;
    const seas = (pS || qS?.pos != null) ? `<div class="card"><div class="h2">בעונה</div><div class="rseas">${pS ? `<div><b>מקום ${rankTxt(pS)} ${delta(Pp.change)}</b><span>הניחוש הצהוב</span></div>` : ''}${qS?.pos != null ? `<div><b>מקום ${rankTxt(qS)} ${delta(qS.change)}</b><span>חידון המכביסטים</span></div>` : ''}</div></div>` : '';
    const next = d && (d.pOpen || d.qOpen) && d.opp ? `<div class="h2" style="margin:18px 2px 0">המחזור הבא · ${esc(vsFan(d.opp))}</div>${d.tiles}` : '';
    qset(`<div class="rhero"><div class="sc"><span>מכבי</span>${res ? `<em>${res.m}</em><em>:</em><em>${res.o}</em>` : '<i>נגד</i>'}<span>${esc(opp)}</span></div>${Pp?.m?.competition ? `<div class="cm">${esc(Pp.m.competition)}</div>` : ''}<div class="two2 ${kP && kQ ? '' : 'one'}">${kP}${kQ}</div>${both && high ? '<div class="bt">רואים שאתה חי את מכבי</div>' : ''}</div>
      ${secP && secQ ? '<div class="rjump"><button data-a="q:jump:rp">הניחוש</button><button data-a="q:jump:rq">החידון</button></div>' : ''}${secP}${secQ}${seas}
      <div class="box gl" style="margin-top:12px"><button class="rw" data-a="q:all"><span>הליגה של כולם</span><em>ומה כל אחד ניחש</em><u aria-hidden="true">‹</u></button></div>
      ${PZ.end('fan', 'round', mid)}${Q?.r || Pp?.total != null ? `<button class="btn ghost" data-a="q:rshare:${esc(mid)}" style="margin-top:12px">שיתוף המחזור</button>` : ''}${next}${nextBar(d, 'p', {}, esc)}`);
    S.rshare = { mid, opp, p: Pp?.total, q: Q?.r ? `${Q.r.points}/${MAX}` : null, pos: Q?.r?.roundPos };
    requestAnimationFrame(() => requestAnimationFrame(() => QV.r.querySelectorAll('.meter i').forEach((i) => { i.style.width = i.dataset.w + '%'; })));
    if (both && high) confetti();
  };
  async function rshare(mid) {
    const x = S.rshare; if (!x || x.mid !== mid) return;
    const text = `Yellow League, ${isDerby(x.opp) ? 'הדרבי' : `מכבי נגד ${x.opp}`}: ${[x.p != null && `הניחוש הצהוב ${x.p} נק׳`, x.q && `חידון המכביסטים ${x.q}${x.pos != null ? ` (מקום ${x.pos} במחזור)` : ''}`].filter(Boolean).join(' · ')}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('הועתק'); } } catch (e) { if (e.name !== 'AbortError') toast(text, 4000); }
  }

  /* ───── 4 טבלאות: מחזור, חודש (קבועה, בלי פרס), עונה, תחרויות ───── */
  // §923: התמונה שלי לחיצה (החלפה), תמונה של אחר נפתחת בגדול (§924). בלי תמונה - אותיות
  const tAv = (r, mine) => { const me = mine && pred?.snap?.().profile; if (me) return av(r.nickname, me.photo, { cls: 'ed', act: 'sheet:photo:me', label: 'להחליף את התמונה שלי' }); return av(r.nickname || 'אוהד', r.photo, { view: !!pred }); };
  const trq = (r, mine, rows) => `<div class="trq ${mine ? 'me' : ''}">${rkHtml(r, rows, rankTxt(r), own(r).pos <= 3)}${tAv(r, mine)}<span><bdi>${esc(r.nickname || 'אוהד')}</bdi>${mine ? ' (אני)' : ''}</span><b>${r.total}</b></div>`;
  const tableHtml = (top100, myRow, empty, ins, g = 'q') => {
    const rows = (top100 || []).slice(0, 100), inTop = rows.some((r) => r.uid === uid);
    const z = zeroRows(ins, g, rows.length, inTop || !!myRow?.pos); // §926 כולם עם 0 עד הניקוד הראשון
    if (!rows.length && !z.rows.length) return `<div class="card"><p class="empty">${empty}</p></div>`;
    return rows.map((r) => trq(r, r.uid === uid, rows)).join('') + z.rows.map((x) => trq({ nickname: x.name, photo: x.photo, total: 0 }, !!x.me, rows)).join('') + (z.more ? '<button class="btn ghost" data-a="inside">לכל המכביסטים שהצטרפו</button>' : '') + (!inTop && myRow?.pos ? `<div class="dots">⋯</div>${trq({ ...myRow, nickname: S.profile?.nickname }, true, rows)}` : '');
  };
  const gameSeg = (g) => (model().p?.joined && S.profile ? `<div class="tabs2 gm">${[['p', 'הניחוש הצהוב'], ['q', 'חידון המכביסטים']].map(([k, l]) => `<button class="${g === k ? 'on' : ''}" data-a="q:game:${k}">${l}</button>`).join('')}</div>` : '');
  // §923 (רמי): באנר גם לטבלה הכללית - של כולם: הלוגו של הליגה מימין, של Yellow Zone משמאל. והמעבר בין מחזורים, בשני האתגרים
  const allBanner = () => `<div class="lgb all"><div class="t"><div class="tag">Yellow<br>League</div><img class="lo" src="/images/yellowzone-logo-horizontal.png" alt="Yellow Zone"></div><div class="b"><h2>הליגה של כולם</h2><span>הטבלה הכללית של הצהובים</span></div></div>`;
  const rnav = (list, i, act) => (list[i] ? `<div class="rnav card"><button data-a="${act}:${esc(list[i + 1]?.id || '')}" ${list[i + 1] ? '' : 'disabled'} aria-label="למחזור הקודם">› <span>הקודם</span></button><div><b>${esc(label(list[i].opponent))}</b><small>${list[i].sub}</small></div><button data-a="${act}:${esc(list[i - 1]?.id || '')}" ${list[i - 1] ? '' : 'disabled'} aria-label="למחזור הבא"><span>הבא</span> ‹</button></div>` : '');
  // מעבר בתוך הטבלה: בלי קפיצה לראש המסך. הגובה נשמר עד שהטבלה החדשה מוצגת
  const swap = (p) => { const a = QV.$('.app'), s = QV.$('#scr'), y = a.scrollTop, h = s.offsetHeight; nav[nav.length - 1] = { ...top(), p }; s.style.minHeight = `${h}px`; render(); a.scrollTop = y; };
  const tset = (h) => { qset(h); QV.$('#scr').style.minHeight = ''; };
  // §923 (רמי: "מקום 1 ניקוד 1 לא אומר כלום, תראה ביחס לאנשים איפה אתה"): שני האתגרים יחד, כל אחד עם הניקוד שלו, מתוך כמה, ומה חסר למקום הבא.
  // אין טבלה כללית משותפת: הפרסים הם של החידון בלבד, ולא כולם משחקים בשניהם
  const num = (n) => String(Math.round(n * 10) / 10);
  function standRow(cls, ico, name, me, cnt, rows, div, last, extra = '') {
    me = own(me); rows = rows && rows.map(own); // §969 בניחוש: מקום אישי, בלי "ביחד עם"
    const hd = `<div class="hd2"><span class="ic">${ico}</span><strong>${name}</strong></div>`;
    if (!me?.pos) return `<div class="wh tl ${cls}">${hd}<p class="empty">עוד אין לך ניקוד. המקום יופיע אחרי המשחק הראשון שתשחק.</p></div>`;
    const of = Math.max(cnt || 0, S.ins?.n || 0, me.pos), list = rows || [], same = list.filter((r) => r.pos === me.pos).length, cut = !same || list.at(-1)?.pos === me.pos && cnt > list.length; // of = כל מי שהצטרף (§927), cnt = מי שצבר ניקוד. // cut = לא כל השווים לי ברשימה של 100
    const below = cut ? (me.shared ? null : of - me.pos) : of - me.pos - same + 1, up = list.filter((r) => r.pos < me.pos).at(-1), down = list.find((r) => r.pos > me.pos), f = [];
    if (me.pos === 1 && of > 1) f.push(same > 1 ? `בפסגה ביחד עם עוד ${same - 1 === 1 ? 'משתתף אחד' : `${same - 1} משתתפים`}` : down && me.total > down.total ? `בפסגה, ${num((me.total - down.total) / div)} נק׳ לפני מקום ${down.pos}` : 'בפסגה');
    else if (same > 1) f.push(`ביחד עם עוד ${same - 1 === 1 ? 'משתתף אחד' : `${same - 1} משתתפים`}`);
    if (below > 0 && of >= 20) f.push(`לפני ${Math.round((below / of) * 100)}% מהמשתתפים`); // §929 בלי מספר המשתתפים
    if (up && up.total > me.total) f.push(`עוד ${num((up.total - me.total) / div)} נק׳ למקום ${up.pos}`);
    return `<details class="wh tl ${cls}" data-wh="${cls || 'p'}" ${S.wo?.[cls || 'p'] ? 'open' : ''}><summary>${hd}<div class="wpl"><b>מקום ${me.pos}</b> ${delta(me.change)} <small>${num(me.total / div)} נק׳</small></div>${of > 1 ? `<div class="br" aria-hidden="true"><i style="width:${Math.max(4, Math.round(((of - me.pos) / (of - 1)) * 100))}%"></i></div>` : ''}${last ? `<small class="wt">${last.replace(/, הממוצע.*/, '')}</small>` : ''}<span class="wpl wpm"><u>פירוט <i aria-hidden="true">⌄</i></u></span></summary>${f.length ? `<p>${f.join(' · ')}</p>` : ''}${last || extra ? `<div class="ls"><span>${last}</span>${extra}</div>` : ''}</details>`;
  }
  // §925 (רמי): כמה תמונות של מי שהצטרף, ולחיצה פותחת את כל השמות. §926: בלי המספר
  const insRow = () => { const d = S.ins; return d?.n > 1 ? `<button class="card insr" data-a="inside"><span class="st">${d.list.slice(0, 5).map((x) => av(x.name, x.photo)).join('')}</span><b>לכל המכביסטים שהצטרפו</b><u aria-hidden="true">‹</u></button>` : ''; };
  // §927 מי כבר מופיע בטבלה של מחזור / חודש אחד, כדי להוסיף את כל השאר עם 0. לא נטען = הטבלה בלי האפסים
  const insT = (g, t, id) => { if (!pred || !id) return null; const k = [g, t, id].join('|'), M = (S.it ||= {}), o = M[k]; return o && Date.now() - o.at < 3e5 ? o : pred.inside({ g, t, id }).then((d) => (M[k] = { ...d, at: Date.now() })).catch(() => o || null); };
  async function standCard() {
    if (S.stand && Date.now() - S.stand.at < 60000) return S.stand.h();
    const insP = !pred ? null : S.ins && Date.now() - S.ins.at < 3e5 ? S.ins : pred.inside().then((d) => (S.ins = { ...d, at: Date.now() })).catch(() => S.ins || null);
    const p = model().p, pj = !!p?.joined, [ps, qt, qa] = await Promise.all([pj ? pred.rank().catch(() => null) : null, S.profile ? qc.seasonTable(sid).catch(() => null) : null, S.profile && S.me?.last ? qc.crowd(S.me.last.matchId).catch(() => null) : null]), last = p?.P.last, pm = ps?.me || p?.me, q = S.me; await insP;
    const h = () => `<div class="card whc"><div class="h2">איפה אני מול כולם</div>${pj ? standRow('', ICO.ball, 'הניחוש<br>הצהוב', pm, pm?.of || ps?.standings?.count, ps?.standings?.top, 10, pm?.last ? `במשחק האחרון: ${P10(pm.last.total)} נק׳` : '', last?.status === 'published' && p.P.score ? `<button class="lk" data-a="p:last">לסיכום המשחק</button>` : '') : ''}${S.profile ? standRow('q', ICO.wreath, 'חידון<br>המכביסטים', q, qt?.n, qt?.top, 1, q?.last ? `בחידון האחרון: ${q.last.points} מתוך ${MAX}${qa?.avg != null && qa.n > 1 ? `, הממוצע של כולם ${num(qa.avg)}` : ''}` : '', q?.last ? `<button class="lk" data-a="q:res:${q.last.matchId}">לתוצאות החידון</button>` : '') : ''}</div>${insRow()}`;
    if ((!pj || ps) && (!S.profile || qt)) S.stand = { at: Date.now(), h }; return h();
  }
  const standNow = () => (S.stand ? S.stand.h() : '<div class="card whc"><div class="h2">איפה אני מול כולם</div><p class="empty">טוען...</p></div>');
  async function predTable(t = 'season', rid) {
    const top1 = () => allBanner() + standNow(), seg = gameSeg('p'); if (t === 'month') t = 'season'; // §932 (רמי): "החודש הראשון" הוא רק בחידון
    const tabs = `<div class="tabs2">${[['round', 'מחזור'], ['season', 'עונה']].map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-a="q:ptab:${k}">${l}</button>`).join('')}</div>`;
    const now0 = top(), sc = standCard();
    qset(`${top1()}${seg}${tabs}<p class="empty" style="text-align:center;margin-top:20px">טוען...</p>`);
    let nv = '';
    if (t === 'round') { const list = (S.prd ||= (await pred.rounds()).map((m) => ({ id: m.id, opponent: m.opponent, sub: pred.when(m) }))), i = Math.max(0, list.findIndex((x) => x.id === rid)); if (!list.length) S.prd = null; rid = list[i]?.id; nv = rnav(list, i, 'q:prd'); }
    const [body, sh] = await Promise.all([pred.table(t, rid, t === 'season' ? sc.then(() => S.ins) : insT('p', t, rid)), sc]); if (top() !== now0) return;
    tset(`${allBanner()}${sh}${seg}${tabs}${nv}${body}`);
  }
  QR.table = async ({ g, t, c, r: rid } = {}) => {
    const now0 = top(), P = model().p;
    if ((g || (P?.joined && !S.profile ? 'p' : 'q')) === 'p' && P?.joined) return predTable(t, rid);
    const me = S.me, ym = me?.month || dayKey(t0()).slice(0, 7);
    const lastPub = me?.matchId || S.quizzes.filter((x) => x.status === 'published').pop()?.matchId;
    t ||= lastPub ? 'round' : 'season'; // §926 לפני החידון הראשון: ישר לרשימה של כולם
    const tabs = `<div class="tabs2 four">${[['round', 'מחזור'], ['month', monthName(ym)], ['season', 'עונה'], ['contests', 'תחרויות']].map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-a="q:tab:${k}">${l}</button>`).join('')}</div>`;
    const seg = gameSeg('q');
    const sc = standCard();
    qset(`${allBanner()}${standNow()}${seg}${tabs}<p class="empty" style="text-align:center;margin-top:20px">טוען...</p>`);
    let body = '', zs = false; // zs = הטבלה כוללת גם את מי שעם 0
    if (t === 'round') {
      const all = await qc.published(sid), i = Math.max(0, all.findIndex((x) => x.matchId === (rid || lastPub))), mid = all[i]?.matchId;
      const [tb, r, it] = mid ? await Promise.all([qc.roundTable(mid), qc.result(mid), insT('q', 'round', mid)]) : [null, null, null], mine = r && { pos: r.roundPos, shared: r.roundShared, total: r.points };
      body = `${rnav(all.map((x) => ({ id: x.matchId, opponent: x.opponent, sub: dm(x.kickoff) })), i, 'q:qrd')}${mid ? placeLine(mine, Math.max(it?.n || 0, tb?.n || 0), mine?.total, 'במחזור הזה') : ''}${tableHtml(tb?.top, mine, 'הטבלה של המחזור תופיע אחרי פרסום החידון.', it, 't')}`; zs = !!it;
    } else if (t === 'month') {
      const [tb, it] = await Promise.all([qc.monthTable(sid, ym), insT('q', 'month', ym)]), mine = me?.month === ym && me.monthPos ? { pos: me.monthPos, shared: me.monthShared, total: me.monthTotal } : null; zs = !!it;
      body = `${placeLine(mine, Math.max(it?.n || 0, tb?.n || 0), mine?.total, 'בחודש הזה')}${tableHtml(tb?.top, mine, 'הטבלה החודשית תתמלא אחרי החידון הראשון בחודש.', it, 't')}<p class="note">טבלה חודשית קבועה. כל חודש מתחיל מאפס.</p>`;
    } else if (t === 'season') {
      const tb = await qc.seasonTable(sid);
      await sc; body = seasonPrz() + placeLine(me, Math.max(S.ins?.n || 0, tb?.n || 0), me?.total, 'העונה', me?.change) + tableHtml(tb?.top, me, 'הטבלה תתמלא אחרי החידון הראשון.', S.ins); zs = !!S.ins;
    } else {
      const list = S.contests;
      if (!list.length) body = '<div class="card"><p class="empty">כרגע אין תחרות. כשתיפתח תחרות, התאריכים והתנאים יתפרסמו כאן מראש.</p></div>';
      else {
        const sel = list.find((x) => x.id === c) || list.find((x) => x.from <= dayKey(t0()) && x.to >= dayKey(t0())) || list[list.length - 1];
        const tb = await qc.contestTable(sel.id), mine = (me?.contests || []).find((x) => x.id === sel.id);
        body = (list.length < 2 ? '' : list.map((x) => `<button class="ctl ${x.id === sel.id ? 'on' : ''}" data-a="q:ct:${esc(x.id)}"><b>${esc(x.name)}</b><span>${dates(x)}</span></button>`).join(''))
          + `<button class="pb" data-a="sheet:ctm:${esc(sel.id)}">${CUP}<span>${sel.prize ? `<b>${esc(sel.prize)}</b>למקום הראשון בתחרות "${esc(sel.name)}"` : `<b>${esc(sel.name)}</b>`}<br>${dates(sel)}<br><u>אילו משחקים נכללים?</u></span></button>${tableHtml(tb?.top, mine, sel.from > dayKey(t0()) ? `התחרות מתחילה ב-${dd(sel.from)}.` : 'הטבלה תתמלא אחרי החידון הראשון בתחרות.')}`;
      }
    }
    const sh = await sc; if (top() !== now0) return;
    tset(`${allBanner()}${sh}${seg}${tabs}${body}<p class="note">${zs ? 'כל מי שהצטרף מופיע כאן. מי שעוד לא צבר נקודות - עם 0. ' : '100 המובילים. '}השורה שלך מסומנת, ואם אינך ביניהם - היא למטה. בשוויון: יותר חידונים מושלמים (10 מתוך 10), ואז זמן כולל קצר יותר בתשובות הנכונות. אין הגרלה. מספר עם קו מתחתיו = מקום משותף, לחיצה עליו מסבירה.</p>`);
  };
  QR.contests = () => openQ('table', { g: 'q', t: 'contests' }, true);
  QR.mine = async () => {
    qset('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');
    const pub = (S.pub = (await qc.published(sid)).slice(0, 12)), res = await Promise.all(pub.map((x) => qc.result(x.matchId)));
    if (top()?.id !== 'mine') return;
    qset(pub.length ? pub.map((x, i) => `<button class="trq" style="width:100%" data-a="q:res:${esc(x.matchId)}"><span>${esc(label(x.opponent))} · ${dm(x.kickoff)}</span><b>${res[i] ? `${res[i].points}/${MAX}` : '-'}</b></button>`).join('') + '<p class="note">אין משחק חוזר על חידון שעבר. אפשר לראות את התשובות וההסברים אחרי הפרסום.</p>' : '<div class="card"><p class="empty">עוד לא פורסם חידון.</p></div>');
  };

  /* ───── גיליונות קטנים ───── */
  const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\r?\n\s*\r?\n/).map((b) => b.trim()).filter((b) => b && b !== '---' && !b.startsWith('&gt;')).map((b) => (b.startsWith('## ') ? `<h2>${b.slice(3)}</h2>` : b.startsWith('# ') ? `<h1>${b.slice(2)}</h1>` : b.startsWith('- ') ? `<ul>${b.split('\n').map((x) => `<li>${x.replace(/^- /, '')}</li>`).join('')}</ul>` : `<p>${b}</p>`)).join('');
  // §972 החלקה למטה סוגרת את החלון: רק כשהוא גלול לראש (אחרת זו גלילה רגילה של התוכן). פחות מ-90 פיקסלים - חוזר למקום
  function swipeClose(sh, close) {
    let y0 = null, dy = 0;
    sh.addEventListener('touchstart', (e) => { y0 = sh.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
    sh.addEventListener('touchmove', (e) => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; } }, { passive: true });
    sh.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; sh.style.transition = 'transform .2s'; if (dy > 90) { sh.style.transform = 'translateY(100%)'; setTimeout(close, 180); } else sh.style.transform = 'none'; });
  }
  // §1085 פרטי פרס המחזור. אותם כללים כמו בתקנון, סעיף 6
  const roundSheet = () => { const M = model(true), r = RP(M); return r ? `<div class="pzh">${TROPHY}<small>פרס המחזור</small><b>${esc(r.t)}</b><span>${esc(quizTitle(M.m.opponent))}</span></div><ul class="pzl">${[r.x, 'למקום הראשון בטבלת החידון של המחזור הזה', 'שוויון במקום הראשון מוכרע על ידי Yellow Zone', 'זוכה בגיל 13 עד 17 מקבל באישור הורה', 'הפרס הוא על חידון המכביסטים בלבד'].filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="empty">אין פרס במחזור הזה.</p>'; };
  function sheet(kind, ...a) {
    const mine = kind === 'inv' ? pred?.snap?.().leagues?.list || [] : [];
    if (kind === 'inv' && mine.length < 2) return mine.length ? pred.sheet('invite', mine[0].id) : goPred('create'); // §922: ליגה אחת - ישר להזמנה
    if (['me', 'rules', 'report', 'photo', 'pic', 'inside'].includes(kind)) return pred?.sheet(kind, ...a); // §920: התראות, חוקי הניקוד ודיווח על שם - של הניחוש הצהוב
    const L = shown(QV) ? QV : HUB;
    const body = {
      // §886 (רמי: "המון תוכן"): 3-4 שורות קצרות, אייקון לכל שורה, בלי פסקאות
      how: `<b style="font-size:18px">איך זה עובד</b>${pred ? '<p class="empty" style="margin:4px 0 0">Yellow League היא ליגה אחת: הרשמה אחת, ו-2 אתגרים לפני כל משחק של מכבי.</p>' : ''}<div class="hw">${[pred && [ICO.ball, '', `<b>הניחוש הצהוב:</b> ${nP()} ניחושים על המשחק. אפשר לשנות עד ${actM().p?.lockAt ? till(actM().p.lockAt) : 'שעת הנעילה'}.`], [ICO.wreath, 'q', `<b>חידון המכביסטים:</b> 5 שאלות, שעון לכל שאלה. ${actM().q?.lockAt ? quizClose(actM().q.lockAt) + '.' : 'נסגר לפני המשחק.'}`], [SVG.check, 'n', pred ? 'לכל משחק ניקוד וטבלה משלו.' : 'טבלה למחזור, לחודש ולעונה.'], [SVG.cal, 'n', AFTER]].filter(Boolean).map(([i, c, t]) => `<div><span class="li ${c}">${i}</span><p>${t}</p></div>`).join('')}</div>${pred ? '<button class="btn ghost" data-a="sheet:rules" data-x="1" style="margin-top:12px">איך מקבלים נקודות בניחוש ›</button>' : ''}`,
      prizes: przAll().replace('class="przall"', 'class="przall" style="margin-top:4px;box-shadow:none;border:0;padding:0"').replace(/data-a="/g, 'data-x="1" data-a="'),
      inv: `<b style="font-size:18px">לאיזו ליגה להזמין?</b><div style="margin-top:8px">${mine.map((l) => `<button class="rw" data-a="inv:${l.id}" data-x="1"><span><bdi>${esc(l.name)}</bdi></span><em>${l.n === 1 ? 'רק אתה בינתיים' : `${l.n} חברים`}</em><u aria-hidden="true">‹</u></button>`).join('')}</div>`,
      // §923 (רמי): כותבים מכאן, בלי לצאת למסך הפרופיל. אותה שיחה עם הצוות (conversations.js), והתשובה מגיעה לשם
      write: `<div id="fwb"><b style="font-size:18px">כתבו לנו</b><p class="empty" style="margin:4px 0 10px">ההודעה מגיעה ישר לצוות. התשובה תחכה לך ב"הודעות" באזור האישי.</p><textarea id="fwt" class="fwt" maxlength="2000" rows="5" placeholder="מה רצית להגיד לנו?" aria-label="ההודעה">${esc(fw.text)}</textarea><div class="err" id="fwe"></div><button class="btn" data-a="fwsend" style="margin-top:10px">לשליחה</button></div>`,
      lg: '<b style="font-size:18px">ליגת חברים</b><p class="empty" style="margin:4px 0 0">טבלה משותפת לשני האתגרים, עד 50 חברים.</p><button class="btn" data-a="p:create" data-x="1" style="margin-top:12px">לפתוח ליגה חדשה</button><button class="btn ghost" data-a="p:code" data-x="1">להצטרף עם קוד</button>',
      // §932 (רמי): לחיצה על פרס לא מעבירה לטבלה - חלון עם המשחקים שנכללים
      rnp: kind === 'rnp' ? roundSheet() : '', // §1085
      ctm: `<div id="ctm"><p class="load">טוען...</p></div>`,
      szp: SP() ? `<div class="pzh gold">${TICKET}<small>${esc(spName(SP()))}</small><b>${esc(SP().text)}</b></div><ul class="pzl">${[...String(SP().note || '').split(' · '), 'נספרים כל החידונים של העונה', 'הפרס הוא על חידון המכביסטים בלבד'].filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '',
      terms: `${pred ? '<b style="font-size:18px">התקנון של Yellow League</b><p class="empty" style="margin:4px 0 8px">ליגה אחת ותקנון אחד. בליגה 2 אתגרים, ולכל אחד כללים משלו.</p>' : ''}<div class="terms" id="terms"><p class="load">טוען את התקנון...</p></div>`,
    }[kind];
    const ov = document.createElement('div');
    ov.innerHTML = `<div class="ov on vis" style="z-index:5300;display:flex;opacity:1"><div class="sheet" style="transform:none;position:relative" role="dialog" aria-modal="true"><div class="grab"></div><button class="shx" data-x="1" aria-label="סגירה" style="position:absolute;top:12px;left:12px;z-index:2;box-shadow:0 1px 6px rgba(10,42,102,.18)">×</button>${body}<button class="btn ${kind === 'write' ? 'ghost' : ''}" data-x="1" style="margin-top:${kind === 'write' ? 8 : 14}px">סגירה</button></div></div>`;
    L.r.querySelector('.w').append(ov);
    ov.addEventListener('click', (e) => { if (e.target.closest('[data-x]') || e.target.classList.contains('ov')) ov.remove(); });
    swipeClose(ov.querySelector('.sheet'), () => ov.remove()); // §972 (רמי): X למעלה + החלקה למטה סוגרת
    if (kind === 'ctm') contestGames(a[0]).then((h) => { const el = ov.querySelector('#ctm'); if (el) el.innerHTML = h; }).catch(() => { const el = ov.querySelector('#ctm .load'); if (el) el.textContent = 'הרשימה לא נטענה. אפשר לנסות שוב.'; });
    const get = (u) => fetch(u).then((x) => (x.ok ? x.text() : Promise.reject(x.status)));
    if (kind === 'terms') (pred ? Promise.all([get(assets + 'terms.md?v=1047'), get(termsUrl)]).then(([a, b]) => `<h3>אתגר 1 – הניחוש הצהוב</h3>${md(a)}<h3>אתגר 2 – חידון המכביסטים</h3>${md(b)}`) : get(termsUrl).then(md)).then((h) => { const el = ov.querySelector('#terms'); if (el) el.innerHTML = h; }).catch(() => { const el = ov.querySelector('#terms'); if (el) el.innerHTML = '<p>התקנון לא נטען. אפשר לנסות שוב.</p>'; });
  }

  // החידונים שנספרים בתחרות: אותו כלל כמו בשרת (inContest) - היום שבו החידון ננעל, בשעון ישראל, בין from ל-to
  async function contestGames(id) {
    const c = S.contests.find((x) => x.id === id), all = new Map([...(await qc.published(sid)), ...S.quizzes].map((x) => [x.matchId, x]));
    if (!c) throw new Error('contest');
    const list = [...all.values()].filter((x) => ['approved', 'open', 'locked', 'published'].includes(x.status) && dayKey(x.lockAt) >= c.from && dayKey(x.lockAt) <= c.to).sort((a, b) => ms(a.lockAt) - ms(b.lockAt));
    const res = await Promise.all(list.map((x) => (x.status === 'published' && S.profile ? S.res[x.matchId] || qc.result(x.matchId) : null)));
    const st = (x, r) => (x.status === 'published' ? [r ? `${r.points} נק׳` : 'לא השתתפת'] : x.status === 'approved' ? ['ייפתח בקרוב'] : x.status === 'open' && ms(x.lockAt) > t0() ? (S.att[x.matchId]?.done ? ['השלמת'] : ['פתוח עכשיו', 1]) : ['התוצאות בקרוב']);
    // §932 (רמי): גם המשחקים שעוד אין להם חידון. משחק שכבר יש לו - מגיע מהחידון עצמו. הנעילה היא בלילה שלפני המשחק
    const day = (d) => Date.parse(d + 'T12:00:00Z'), soon = (Array.isArray(settings.fixtures) ? settings.fixtures : FIXTURES).filter((f) => { const lock = dayKey(day(f.date) - 864e5); return lock >= c.from && lock <= c.to && f.date >= dayKey(t0()) && ![...all.values()].some((x) => Math.abs(ms(S.pm[x.matchId]?.kickoff || x.kickoff || x.lockAt) - day(f.date)) < (x.opponent === f.opponent ? 4 : 1.5) * 864e5); });
    const later = soon.map((f) => `<div class="cmr"><div><b>${esc(f.opponent)}</b><small>${f.soft ? `${dm(day(f.date))} בערך, המועד לא סופי` : `${wday(day(f.date))} ${dm(day(f.date))}`}${f.comp && f.comp !== 'ליגת העל' ? ` · ${esc(f.comp)}` : ''}</small></div><em>בהמשך</em></div>`).join('');
    return `${c.prize ? `<div class="pzh">${TROPHY}<small>${esc(c.name)}</small><b>${esc(c.prize)}</b><span>למקום הראשון בחידון המכביסטים<br>${dates(c)} כולל</span></div>` : ''}<b style="display:block;font-size:18px;font-weight:900;margin:${c.prize ? 14 : 0}px 0 4px">אילו משחקים נכללים?</b>${c.prize ? '' : `<p class="empty" style="margin:3px 0 8px">תחרות "${esc(c.name)}" · ${dates(c)}</p>`}${list.map((x, i) => { const [w, y] = st(x, res[i]), k = S.pm[x.matchId]?.kickoff || x.kickoff; return `<div class="cmr"><div><b>${esc(x.opponent)}</b><small>${wday(k)} ${dm(k)}</small></div><em class="${y ? 'y' : ''}">${w}</em></div>`; }).join('')}${later}<p class="empty" style="margin-top:10px">כל חידון שנסגר בתאריכים האלה נספר. המועדים יכולים להשתנות.</p>`;
  }

  // §923: הודעה לצוות. קודם השיחה ואז ההודעה (החוקים דורשים שהשיחה קיימת). ניסיון חוזר ממשיך מאותה נקודה ולא פותח שיחה שנייה
  const fw = { text: '', ref: null, made: null, sent: null };
  async function sendWrite() {
    const L = shown(QV) ? QV : HUB, box = L.$('#fwb'), er = L.$('#fwe'), say = (m) => { er.textContent = m; er.style.display = 'block'; };
    const text = fw.text.trim(); if (!text) return say('כתבו לנו משהו קודם');
    const ts = () => F.serverTimestamp(), cap = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), 15000))]);
    try {
      fw.ref ||= F.doc(F.collection(db, 'conversations'));
      fw.made ||= F.setDoc(fw.ref, { memberId: uid, status: 'open', subject: 'בנוגע ל: Yellow League', source: 'app', createdAt: ts(), lastAt: ts(), lastFrom: 'member', memberReadAt: ts() }).catch((e) => { fw.made = null; throw e; });
      await cap(fw.made);
      fw.sent ||= F.setDoc(F.doc(F.collection(db, 'conversations', fw.ref.id, 'messages')), { from: 'member', text: text.slice(0, 2000), createdAt: ts() }).catch((e) => { fw.sent = null; throw e; });
      await cap(fw.sent);
    } catch (e) { console.warn('yl write', e?.code || e?.message); return say('ההודעה עוד לא נשלחה. כדאי לבדוק את החיבור ולנסות שוב'); }
    Object.assign(fw, { text: '', ref: null, made: null, sent: null });
    if (box) box.innerHTML = '<div style="text-align:center;padding:14px 0 4px"><b style="font-size:20px">ההודעה נשלחה, תודה!</b><p class="empty" style="margin-top:6px">נחזור אליך ב"הודעות" באזור האישי.</p></div>';
  }

  /* ───── כלים ───── */
  let tt;
  function toast(m, t = 2200) { const L = shown(QV) ? QV : shown(HUB) ? HUB : QV; const el = L.$('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), t); }
  function confetti() { if (calm()) return; const c = document.createElement('div'); c.className = 'conf'; c.style.zIndex = 5200; c.innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#FFD400', '#0A2A66', '#1E4FB8', '#fff'][i % 4]};animation-delay:${Math.random() * 0.4}s"></i>`).join(''); QV.r.querySelector('.w').append(c); setTimeout(() => c.remove(), 1800); }
  async function share(mid) {
    const r = S.res[mid], qz = S.quizzes.find((x) => x.matchId === mid);
    if (!r) return;
    const text = `${r.points}/${MAX} בחידון המכביסטים של Yellow League${qz ? `, ${quizTitle(qz.opponent)}` : ''}. מקום ${r.roundPos}${r.roundShared ? ' (בשוויון)' : ''} במחזור.`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('הועתק'); } } catch (e) { if (e.name !== 'AbortError') toast(text, 4000); }
  }

  /* ───── לחיצות ───── */
  async function goPred(k) {
    if (!pred) return;
    fromLg = null;
    const M = model();
    if (Qs) leaveQuiz();
    Qs = null;
    // הבית של Yellow League נשאר מתחת: חזרה מהניחוש הצהוב מגיעה אליו
    const i = nav.findIndex((x) => x.l === 'hub'); await backTo(i >= 0 ? i + 1 : 0);
    if (i < 0) { nav = []; render(); }
    const [a, id] = k.split(':');
    if (['predict', 'join', 'names', 'code', 'create'].includes(a)) return pred.go(a);
    if (a === 'group') return pred.go('group', { id });
    if (a === 'last') return pred.go('reveal', { id: M.p?.P.last?.id });
    if (k === 'reveal') return pred.go('reveal', { id: M.m?.id });
    if (i < 0) openHub(); // p:league / p:leagues מצילום ישן
  }
  /* ───── §915 משוב מהאוהדים: כרטיס קטן בסוף החידון ובסוף הניחוש, לפני פרסום התוצאות. לא חוסם, לא משפיע על הניקוד ───── */
  const fbUI = {}, FB_T = { q: 'איך היה החידון?', p: 'איך היה הניחוש?' }, FB_L = ['', 'לא אהבתי', 'לא משהו', 'בסדר', 'טוב', 'מעולה'];
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg>';
  function fbLoad(mid) {
    if (!mid || mid in S.fb) return; S.fb[mid] = null;
    qc.fbState(mid).then((r) => { S.fb[mid] = r; fbPaint(); }).catch(() => { delete S.fb[mid]; });
  }
  function fbHtml(g, mid) {
    const f = S.fb[mid]; if (!f) return '';
    const mine = f[g], k = g + mid, ui = (fbUI[k] ||= { s: 0, t: '', edit: false });
    if (g === 'p' && !f.pOffer && !mine) return '';
    if (mine && !ui.edit) return `<div class="card fbk"><div class="fbt"><i>✓</i><div><b>תודה! המשוב התקבל</b><span>נתת <span class="fbm" aria-label="${mine.stars} מתוך 5">${'★'.repeat(mine.stars)}<u>${'★'.repeat(5 - mine.stars)}</u></span> · <button data-a="fbk:edit:${g}:${mid}">לשנות</button></span></div></div></div>`;
    const s = ui.s;
    return `<div class="card fbk"><div class="h2">${FB_T[g]}</div><p class="fbs">לא חובה ולא משפיע על הניקוד. עוזר לנו לשפר.</p><div class="fbst" role="radiogroup" aria-label="דירוג">${[1, 2, 3, 4, 5].map((i) => `<button data-a="fbk:star:${g}:${mid}:${i}" role="radio" aria-checked="${i === s}" aria-label="${i} מתוך 5" class="${i <= s ? 'on' : ''}">${STAR}</button>`).join('')}</div><div class="fbl">${s ? FB_L[s] : ''}</div>${s ? `<textarea id="fbt" maxlength="500" rows="2" placeholder="מה אהבתם? מה הייתם משנים?">${esc(ui.t)}</textarea><div class="fbc">${ui.t.length}/500</div><button class="btn" data-a="fbk:send:${g}:${mid}" style="margin-top:8px">שליחת המשוב</button>` : ''}<div class="err" id="fbe"></div></div>`;
  }
  const fbBox = (g, mid) => { fbLoad(mid); return `<div data-fbx="${g + mid}" data-g="${g}" data-mid="${esc(mid)}">${fbHtml(g, mid)}</div>`; };
  function fbPaint() { for (const L of [QV, HUB]) L.r.querySelectorAll('[data-fbx]').forEach((b) => { b.innerHTML = fbHtml(b.dataset.g, b.dataset.mid); }); }
  async function fbAct(op, g, mid, n) {
    const k = g + mid, ui = (fbUI[k] ||= { s: 0, t: '', edit: false }), f = S.fb[mid];
    if (op === 'star') { ui.s = +n; fbPaint(); return; }
    if (op === 'edit') { Object.assign(ui, { edit: true, s: f?.[g]?.stars || 0, t: f?.[g]?.text || '' }); fbPaint(); return; }
    if (op !== 'send' || !ui.s) return;
    const box = QV.r.querySelector(`[data-fbx="${k}"]`), er = box?.querySelector('#fbe');
    try {
      const r = await qc.feedback({ game: g, matchId: mid, stars: ui.s, text: ui.t });
      S.fb[mid] = { ...(S.fb[mid] || {}), [g]: { stars: r.stars, text: r.text } }; ui.edit = false; fbPaint();
    } catch (e) { if (er) er.textContent = e?.code === 'closed' || e?.code === 'not_done' || e?.code === 'bad_value' ? e.message : 'השליחה לא הצליחה. אפשר לנסות שוב'; }
  }
  const ACT = {
    pz: (k, place) => PZ.open(k, place), pzl: (k, place) => PZ.like(k, place, [HUB, QV].map((L) => shown(L) && L.$(`[data-pz="${k}:${place}"] [data-pzh]`)).find(Boolean)), // §1077
    // §915 משוב: fbk:star:g:mid:n / fbk:send:g:mid / fbk:edit:g:mid
    fbk: (op, g, mid, n) => fbAct(op, g, mid, n),
    hub: () => openHub(),
    fb: () => sheet('write'), fwsend: () => sendWrite(), inside: () => S.ins && pred?.sheet('inside', S.ins), pic: (id) => pred?.sheet('pic', id, avNames[id]), // §923
    back: () => history.back(),
    exit: () => { if (Qs && top()?.id === 'q') return; if (top()?.l === 'q') return home(); backTo(0); }, // §981 (רמי): הבית במסך פנימי = מסך הליגה; ממסך הליגה - לבית של האפליקציה
    'q:retry': () => render(),
    // §910: אוהד שעוד לא באף משחק - גם מכפתור המבחן מגיע להרשמה המשותפת (לשני המשחקים), לא להרשמה למבחן לבד
    'q:join': () => { const p = model().p; if (!S.profile && pred && p && !p.joined && member.approved !== false) return goPred('join'); return S.profile ? home() : openQ('join'); },
    'q:home': () => home(),
    'q:ready': () => openQ(S.profile ? 'ready' : 'join'),
    'q:resume': () => { const M = actM(); Qs = null; openQ('q'); return resumeQ(M.m?.id); },
    'q:start': () => startQuiz(),
    'q:results': () => openQ('results', { mid: model().m?.id }),
    'q:res': (mid) => openQ('results', { mid }),
    'q:round': (mid) => openQ('round', { mid }), 'q:rshare': (mid) => rshare(mid), // §979
    'q:jump': (id) => { const a = QV.$('.app'), el = QV.$('#' + id); if (a && el) a.scrollTop += el.getBoundingClientRect().top - a.getBoundingClientRect().top - (QV.$('.top')?.offsetHeight || 0) - (QV.$('.rjump')?.offsetHeight || 0) - 6; }, // קפיצה מיידית: גלילה חלקה לא זזה בתוך השכבה
    'q:table': () => openQ('table', { g: model().p?.joined ? 'p' : 'q' }),
    'q:all': () => openQ('table', model().p?.joined ? { g: 'p', t: 'round' } : { g: 'q' }),
    'q:mine': () => openQ('mine'),
    'q:contests': () => openQ('table', { g: 'q', t: 'contests' }),
    'q:season': () => openQ('table', { g: 'q', t: 'season' }),
    'q:tab': (t) => swap({ g: 'q', t }), 'q:ptab': (t) => swap({ g: 'p', t }), 'q:qrd': (r) => r && swap({ g: 'q', t: 'round', r }), 'q:prd': (r) => r && swap({ g: 'p', t: 'round', r }),
    'q:game': (g) => { const t = top().p?.t; swap({ g, ...(['round', 'month', 'season'].includes(t) ? { t } : {}) }); }, // §923: נשארים באותה תצוגה
    inv: (id) => pred?.sheet('invite', id),
    lgall: () => { S.lgAll = true; drawHub(); },
    'q:ct': (c) => swap({ g: 'q', t: 'contests', c }),
    'q:share': (mid) => share(mid),
    'q:jok': () => { keepJ(); jf.ok = !jf.ok; QR[['next', 'both'].includes(top()?.id) ? top().id : 'join'](); },
    'q:jpar': () => { keepJ(); jf.parent = !jf.parent; QR[['next', 'both'].includes(top()?.id) ? top().id : 'join'](); },
    'q:quick': () => { jf.nick = nickNow(); return doJoin(); },
    'q:dojoin': () => doJoin(),
    'q:go': () => goNext(),
    'q:confirm': () => { if (Qs && sendable(Qs.q, Qs.val)) return advance(true); },
    tie: (p, n, cut) => toast(tieText(p, n, cut), 3500),
    sheet: (...x) => sheet(...x),
    zoom: () => { const z = document.createElement('div'); z.className = 'ov on'; z.style.cssText = 'z-index:5400;display:grid;place-items:center;padding:20px;opacity:1'; z.innerHTML = `<div class="zoomimg">${qimgTag(Qs?.q.image, Qs?.mid)}</div>`; QV.r.querySelector('.w').append(z); z.addEventListener('click', () => z.remove()); },
    v: (id) => { // בלי לצייר מחדש: התמונה לא נטענת שוב
      if (!Qs || Qs.busy) return; Qs.val = Number(id);
      QV.r.querySelectorAll('.opt[data-a^="v:"]').forEach((b) => { const on = b.dataset.a === `v:${Qs.val}`; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      changed(true);
    },
    sc: (i, d) => {
      if (!Qs || Qs.busy) return; i = +i; d = +d;
      const v = Array.isArray(Qs.val) ? [...Qs.val] : ['-', '-'];
      const cur = v[i] === '-' ? (d > 0 ? -1 : 0) : v[i]; v[i] = Math.max(0, Math.min(15, cur + d)); if (v[1 - i] === '-') v[1 - i] = 0;
      Qs.val = v; QR.q(); changed(true);
    },
    or: (id) => { if (!Qs || Qs.busy) return; const v = [...(Qs.val || [])], i = v.indexOf(id); if (i >= 0) v.splice(i); else v.push(id); Qs.val = v; QR.q(); changed(true); },
  };
  async function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b || b.dataset.busy || b.disabled) return;
    const raw = b.dataset.a;
    if (b.dataset.v) markSum(b.dataset.v); // §972 נפתח מהסיכום
    if (raw.startsWith('p:')) return goPred(raw.slice(2));
    const [k, ...x] = raw.startsWith('q:') ? (() => { const s = raw.split(':'); return [`q:${s[1]}`, ...s.slice(2)]; })() : raw.split(':');
    const fn = ACT[k]; if (!fn) return;
    const r = fn(...x); if (!r?.then) return;
    b.dataset.busy = '1'; const dim = setTimeout(() => { b.style.opacity = '.5'; }, 150);
    try { await r; } catch (err) { console.error('yl action', k, err); toast('משהו השתבש. אפשר לנסות שוב', 3000); } finally { clearTimeout(dim); delete b.dataset.busy; b.style.opacity = ''; }
  }
  // §1062 לאן נכנסו מהכרטיס של דף הבית: הליגה, הניחוש או החידון. כל אחד נספר לבד (views.js). "להצטרף" של מי שלא רשום - בנפרד
  const cardMark = (a) => { const k = a === 'hub' ? 'card_hub' : a === 'p:predict' ? 'card_guess' : /^q:(ready|resume)$/.test(a) ? 'card_quiz' : /^[pq]:join$/.test(a) ? 'card_join' : ''; if (k) try { onMark(k); } catch { /* מדידה בלבד */ } };
  C.r.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.dataset.busy && !b.disabled) cardMark(b.dataset.a); });
  C.r.addEventListener('click', onClick);
  HUB.r.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.hd[data-a]')) { e.preventDefault(); e.target.click(); } });
  function onInput(e) {
    const id = e.target.id;
    if (id === 'fbt') { const b = e.target.closest('[data-fbx]'); if (b) (fbUI[b.dataset.fbx] ||= {}).t = e.target.value; const c = b?.querySelector('.fbc'); if (c) c.textContent = `${e.target.value.length}/500`; }
    if (id === 'fwt') fw.text = e.target.value;
    if (id === 'qn') keepJ();
    if (id === 'qbd') { const g = e.target.value.replace(/\D/g, '').slice(0, 8); e.target.value = [g.slice(0, 2), g.slice(2, 4), g.slice(4)].filter(Boolean).join('/'); keepJ(); QV.$('#qage').innerHTML = ageHtml(); const er = QV.$('#err'); if (er) er.style.display = 'none'; }
    if (id === 'qin' && Qs) {
      if (Qs.q.type === 'year') { const d = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = d; Qs.val = d ? Number(d) : null; }
      else Qs.val = e.target.value;
      changed(false);
    }
  }
  function onKey(e) { if (e.key !== 'Enter') return; if (e.target.id === 'qin') { e.preventDefault(); ACT['q:confirm'](); } if (e.target.id === 'qn' || e.target.id === 'qbd') { e.preventDefault(); doJoin(); } }

  /* ───── חזרה לאפליקציה / רשת ───── */
  const onVis = () => {
    if (document.hidden) { if (Qs?.dirty) flushSel(); return; }
    if (Qs && top()?.id === 'q') { resumeQ(); return; }
    if (Date.now() - loadedAt > 60000) load().then(() => { drawCard(); }).catch(() => {});
  };
  const onNet = () => { if (Qs && top()?.id === 'q' && navigator.onLine !== false) { resumeQ(); if (Qs?.dirty) flushSel(); } drawCard(); };
  document.addEventListener('visibilitychange', onVis); window.addEventListener('online', onNet); window.addEventListener('offline', onNet);
  const every = setInterval(() => { if (!document.hidden) drawCard(); }, 30000);

  // §889: waitFor = הטעינה של הניחוש הצהוב, שרצה במקביל. מציירים פעם אחת כששתיהן מוכנות - בלי קפיצה
  const ready = Promise.all([load(), waitFor]).then(() => { drawCard(); return null; }).catch((e) => { console.error('yl load', e); return e; });
  return {
    ready,
    redraw: (w) => { drawCard(); if (w === 'photo' && top()?.id === 'table') render(); }, // §923: התמונה שלי התחלפה מתוך הטבלה
    // §901: אחרי ניחוש מלא - מחזיר פונקציה שפותחת את ההמשך (חידון שמחכה / הזמנה), או null
    afterPred: () => { const M = model(), f = M.m && S.fb[M.m.id]; return M.m && M.p?.joined && (needQ(M) || (f && f.pOffer && !f.p) || (allDone(M) && PZ.has('fan') && PZ.fresh('guess', M.m.id))) ? () => openQ('next') : null; }, // §915: גם כשמגיע משוב על הניחוש
    quizApi: { // §932 אלוף המחזור: opp = היריבה, half = החידון של המחזור הזה עוד לא פורסם, אז מוקדם להכריז
      opp: (id) => quizOf(id)?.opponent || '', half: (id) => ['open', 'locked'].includes(quizOf(id)?.status),
      // §932 (רמי): "הפרסים השווים" במסך ההצטרפות. ריק = אין פרסים, והסעיף לא מוצג
      prizes: () => { const c = prizeContest(), s = SP(), r = RP(), j = [r && `${r.t} לראשון בחידון של המחזור`, c && `${c.prize} לאלוף ${/^(ה|תחרות)/.test(c.name) ? c.name : `תחרות ${c.name}`}`, s && `${spShort(s).replace(/<u>(.*?)<\/u>/, '$1 ')} לאלוף העונה`].filter(Boolean); return j.length ? `${j.join(', ו')}. בחידון המכביסטים.` : ''; },
      joined: () => !!S.profile || !!S.off, // §907: גם כשהמבחן עוד נטען - המתג 'להצטרף גם' מוצג (ההצטרפות בשרת בטוחה לחזרה)
      // §1056 pending = רשום לחידון של המשחק הזה ועוד לא התחיל. asks = מגיע לו משוב על הניחוש (§915), ואז מסך ההמשך נשאר
      pending: (id) => { const M = actM(); return M.m?.id === id && !!M.q.joined && M.q.state === 'todo'; }, asks: (id) => { const f = S.fb[id]; return !!(f && f.pOffer && !f.p); },
      duo: () => duoNow(), play: async (act, id) => { await openHub(); fromLg = id; return ACT[act]?.(); }, // §922 ממסך ליגת החברים ישר לחידון
      termsUrl, openJoin: () => (S.profile ? home() : openQ('join')), join: async (x) => { await qc.join(x); S.profile = await qc.profile().catch(() => S.profile) || { nickname: x.nickname }; load().then(drawCard).catch(() => {}); },
      // §912ג הרשמה אחת: השרת כותב את הניחוש ואת החידון יחד
      joinLeague: async (x) => { await qc.joinLeague(x); S.profile = await qc.profile().catch(() => S.profile) || { nickname: x.nickname }; load().then(drawCard).catch(() => {}); } },
    // §918: לחיצה על הכרטיס מהזיכרון, לפני שהחי היה מוכן - אותה פעולה. הכפתור כבר לא קיים (המצב השתנה) = המסך של הליגה
    act: async (path, y = 0) => {
      await ready; cardMark(path[0]); const hub = path[0] === 'hub', rest = hub ? path.slice(1) : path;
      if (hub) { HUB.$('#scr').style.animation = 'none'; openHub(); HUB.$('.app').scrollTop = y; } // בלי הופעה הדרגתית: אותו מסך כבר מוצג
      if (!rest[0]) return;
      const b = [...(hub ? HUB : C).r.querySelectorAll('[data-a]')].find((x) => x.dataset.a === rest[0]); if (b) b.click(); else if (!hub) openHub();
    },
    mid: () => model().m?.id || null, // §991 המשחק של המחזור, למדידת הצפיות
    nextCard: () => { if (!HC.sizes || !S.ready) return null; const h = cardHtml(true), el = C.$('#card'); return h === el.dataset.h ? null : C.r.innerHTML.replace(el.innerHTML, () => h); }, // §1081 הצילום לביקור הבא, כשהגודל עומד להשתנות
    hubShot: () => { try { return hubView().h; } catch { return ''; } }, // מסך הליגה לפתיחה הבאה (home.html)
    home: async (msg) => { await ready; await openHub(); if (msg) toast(msg, 3000); }, // §920: סוף של מסך בניחוש הצהוב
    // §1049 go: תזכורת על אתגר מסוים פותחת אותו מעל מסך הליגה (חזרה = הליגה). כבר הושלם / נסגר / לא רשום = מסך הליגה.
    // חידון שעוד לא התחיל נפתח במסך ההסבר - השעון מתחיל רק כשלוחצים
    open: async (go) => {
      await ready; await openHub(); if (!go) return; const M = model();
      if (go === 'quiz' && S.profile && M.q.state === 'todo') openQ('ready');
      else if (go === 'quiz' && S.profile && M.q.state === 'going') await ACT['q:resume']();
      else if (go === 'guess' && M.p?.joined && ['none', 'partial'].includes(M.p.state)) await goPred('predict');
    }, // §895 קישור /home.html?pred=yl (פוש ההשקה) - ישר למסך של Yellow League
    refresh: async () => { await load(); drawCard(); },
    destroy() { dead = true; clearInterval(hcTick); document.removeEventListener('visibilitychange', hcVis); PZ.destroy(); stopTick(); stopCd(); clearInterval(every); window.removeEventListener('popstate', onPop); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', onNet); window.removeEventListener('offline', onNet); C.h.remove(); HUB.h.remove(); QV.h.remove(); document.documentElement.style.overflow = ''; },
  };
}
