// ══ §702 — מרכז הנתונים · לשונית "מעורבות" ══════════════════════════════════════════════════════
// הדמו המאושר: engagement-demo.html (§640ט) + המפרט של §695 (חשיפות ושיתופים, §640י).
// מקורות:
//   • engageDaily/{יום}  - סיכום יומי מהוורקר (engage-agg.js): פתיחות, לבבות, פניות, קישורים, מימוש,
//                          קרוסלות, שיתופים, ולכל עסק - כולל חשיפות מ-statsDaily (imp).
//   • היום               - אירועי היום (7 סוגים) + statsDaily של היום לכל עסק, חי.
//                          §717 - כך גם יום שהסתיים ועוד אין לו סיכום (הוורקר רץ רק ב-05:17).
//   • מסירת הודעות       - messages/*/recipients, נטען רק כשפותחים את האריח (לפי התקופה).
// העיצוב, בחירת התקופה ו"!" - מ-admin-usage.js (shared), כמו בשתי הלשוניות האחרות.
import { aggregateEngageDay, ENGAGE_TYPES } from './engage-agg.js?v=829';
import { shared as U } from './admin-usage.js?v=843';

const LAUNCH = '2026-10-26', SHARE_FROM = '2026-11-01', BENVIEW_FROM = '2026-11-01';
// §775 - ההטבות הבלעדיות (היסטוריה + הנוכחית + הבאה). מסמך הקרוסלה (homeCarousel/current) שומר רק את ההטבה של עכשיו,
// ולכן ההיסטוריה כאן. הטבה חדשה = שורה חדשה למעלה. coupon.site - אתר שמוגדר בוורקר (benefitsales.js), עם מפתח Read.
// §836 - coupon.biz (במקום site) = עסק שמתחבר במרכז הניהול (shopKeys); store:true = גם קנייה בחנות בקוד אישי (storeRedemptions).
const BENEFITS = [
  { id: 'mugs-1612', title: '2 כוסות ב-75 ₪ ב-Mugs', sub: 'אונליין · MUG40 (כוס אחת ב-40) / 2MUGS75 · 6 עיצובי מכבי + כל הכוסות באתר · משלוח או איסוף מאור יהודה', start: '2026-12-16', end: '2026-12-31',
    biz: ['cc8q9fdVBztExczNgUXD'], coupon: { biz: 'cc8q9fdVBztExczNgUXD', code: 'MUG40 / 2MUGS75' } },
  { id: 'laret-0212', title: '40% הנחה בלרט - LS2', sub: 'באתר בקוד MTA40 · בחנויות בקוד אישי · חוץ מדיבוריות, כולל כפל מבצעים', start: '2026-12-02', end: '2026-12-15',
    biz: ['Tk69An2mwkpNMSjZYVEa'], coupon: { biz: 'Tk69An2mwkpNMSjZYVEa', code: 'MTA40' }, store: true },
  { id: 'glory-2611', title: '50 ₪ מתנה ב-Glory Street', sub: 'חנות אונליין · קוד MTA50 · ללא הגבלה, כולל כפל מבצעים', start: '2026-11-16', end: '2026-12-01',
    biz: ['UN1zkEcAjbDaXKl3XYmV'], coupon: { site: 'glory', code: 'MTA50', gift: 50 } },
  { id: 'tattoo-2610', title: 'קעקוע של מכבי - מבצע השקה', sub: '5 מקעקעים · 400-800 ₪ · 20% הנחה על תוספות', start: '2026-10-25', end: '2026-11-15',
    biz: ['a1QIIkYOZBGdWKpLTkKe', '20rLIqD5Pym3Tt3h3kXZ', 'AmOjD8WcCP3Zw5SvdDHh', 'VLGLZPgme3rNgsG72z57', 'NdnAHxqCeXY3qcWpAq7l'] },
];
const SALES = {};   // id → { loading, data, err } - מכירות בקוד מהוורקר, פעם אחת לכל טעינה של הדף (↻ רענון - מחדש)
let E = null, loading = false, err = '';
const S = { per: 'launch', from: '', to: '', tile: 'trend', table: false, trK: 'open', sort: 'o', q: '', cOpen: '', pick: '', pickQ: null };
const MSG = { key: '', data: null, loading: false, err: '' };

const f = n => U.f(n), pc = (a, b) => U.pc(a, b), inf = t => U.inf(t);
const SRC = {
  imp: 'כמה פעמים כרטיס של עסק הופיע על המסך (חשיפה). נספר בדף הבית לכל עסק ולכל יום. כל אוהד נספר פעם אחת לעסק בכל כניסה, ורק אם הכרטיס נשאר על המסך שנייה. בלי מנהלים, ובלי בעל העסק בכרטיס של עצמו. ⚠️ החשיפות נספרות לפי שעון UTC: "יום" של חשיפות מתחיל ב-02:00 בלילה (בקיץ 03:00), ולכן בשעות הראשונות של היום כאן עדיין 0.',
  open: 'כל פעם שאוהד פותח כרטיס של עסק - מהרשימה, מהחיפוש או מהקרוסלה. "אוהדים" = כמה אנשים שונים.',
  heart: 'כל לחיצה על לב בתקופה. המספר שעל העסק הוא הסך הכולל מאז ומעולם; כאן - רק מה שנלחץ בתקופה.',
  contact: 'לחיצה על וואטסאפ או על מספר הטלפון בכרטיס העסק או בחלון "איך מממשים". נספרות גם ב"פניות" שבעל העסק רואה.',
  link: 'לחיצה על אתר, אינסטגרם, פייסבוק, מפות או Waze בכרטיס העסק.',
  redeem: 'פתיחת החלון "איך מממשים", ומה עשו בתוכו: העתיקו קוד, עברו לאתר, פנו בוואטסאפ או התקשרו.',
  car: 'הקרוסלה בדף הבית מדווחת לכל תיבה: נראתה, נפתחה, נקראה עד הסוף, לחצו על עסק, לב, שיתוף. כל ביקור נספר פעם אחת.',
  share: 'לחיצה על שיתוף: אוהד משתף עסק, בעל עסק משתף את העסק שלו, או "הזמינו חברים" - ודרך מה (וואטסאפ / שיתוף של הטלפון / העתקת קישור). נמדד מ-1.11.',
  biz: 'אותן לחיצות, מקובצות לפי עסק, יחד עם החשיפות שלו. "% פתיחה" = פתיחות ÷ חשיפות באותה תקופה.',
  msg: 'לכל הודעה נשמר מה יצא לכל נמען: באפליקציה, בפוש ובמייל. שירות המיילים (Brevo) מחזיר לנו אם המייל נמסר, חזר, נפתח או נלחץ.',
  trend: 'אותם מקורות - לפי יום.',
  coupon: 'רכישות שנעשו בקוד הקופון של Yellow Zone בחנויות האונליין המחוברות - מאז ומעולם, לא לפי התקופה. מפתח ואפליקציה נבדקים חי מול האתר; חנות שמחוברת במייל - כל התראה שהגיעה לכתובת האישית שלה היא הזמנה אחת.',
  ben: 'לכל הטבה בלעדית - בתאריכים שלה, בלי קשר לתקופה שנבחרה למעלה: מה קרה בתיבה בקרוסלה (ראו, פתחו, קראו, לחצו על עסק, לקחו קוד, עברו לאתר), מה עשו בכרטיסים של העסקים שבה, ובהטבה עם קוד - כמה קנו בקוד באתר של העסק (WooCommerce, סיכומים בלבד, בלי פרטי לקוחות).',
  find: 'מה אוהדים מקלידים בחיפוש (ואם נמצא משהו), אילו סינונים מפעילים, ואילו קטגוריות וסקשנים פותחים בדף הבית. חיפוש נספר פעם אחת כשמפסיקים להקליד.',
};

// ── טעינה ──────────────────────────────────────────────────────────────────────────────────
export async function load(force) {
  // ⚠️ אחרי כשל - לא לנסות שוב לבד: renderMain קורא ל-load בכל ציור, וכשל חוזר = לולאה שמקפיאה את הדף
  if (loading || ((E || err) && !force)) return;
  if (!U.D) return;   // מחכה לנתוני "אפליקציה ושימוש" (היום, הרשימות)
  loading = true; err = '';
  const C = U.C, { db, fs } = C;
  try {
    const snap = await fs.getDocs(fs.collection(db, 'engageDaily'));
    const days = {}; snap.docs.forEach(d => { days[d.id] = d.data(); });
    const today = U.D.today, { ilDayRange } = await import('./platform-agg.js?v=829');
    const admins = (C.fans() || []).filter(m => m.isAdmin === true).map(m => m.id);
    // §717 - יום שהסתיים ועוד אין לו סיכום (הוורקר רץ ב-05:17) מחושב כאן באותה דרך, כמו ב"אפליקציה ושימוש"
    const live = U.liveKeys(days, today, LAUNCH);
    await Promise.all(live.map(async key => {
      const [start, end] = ilDayRange(key), evs = [];
      await Promise.all(ENGAGE_TYPES.map(async ty => {
        const s = await fs.getDocs(fs.query(fs.collection(db, 'events'), fs.where('type', '==', ty), fs.where('createdAt', '>=', start), fs.where('createdAt', '<', end), fs.orderBy('createdAt', 'desc'), fs.limit(10000)));
        s.docs.forEach(x => { const e = x.data(); evs.push({ type: e.type, blockId: e.blockId, memberId: e.memberId, sessionId: e.sessionId, channel: e.channel, bizId: e.bizId }); });
      }));
      // חשיפות - statsDaily לכל עסק, לפי תאריך היום (כמו engagedaily.js בוורקר).
      // §717 - היה "התאריך של עכשיו ב-UTC": בין חצות ל-02:00 זה עדיין התאריך של אתמול, ו"היום" הציג את חשיפות אתמול (1,042 ב-01:30).
      const imp = {}; let impTotal = 0;
      await Promise.all((C.biz() || []).map(async b => { try { const d = await fs.getDoc(fs.doc(db, 'businesses', b.id, 'statsDaily', key)); const v = d.exists() ? Number(d.data().imp) || 0 : 0; if (v) { imp[b.id] = v; impTotal += v; } } catch (e) { /* בלי חשיפות לעסק הזה */ } }));
      days[key] = { ...aggregateEngageDay(evs, admins), imp, impTotal };
    }));
    E = { days, loadedAt: new Date(), live };
    if (!S.from) { S.from = LAUNCH; S.to = today; }
  } catch (e) { console.error(e); err = e.message || String(e); }
  finally { loading = false; C.rerender(); }
}
export const isLoaded = () => !!E;

// ── חישוב לתקופה ────────────────────────────────────────────────────────────────────────────
function range() {
  const t = U.D.today;
  if (S.per === 'today') return [t, t];
  if (S.per === 'yest') { const y = U.addDays(t, -1); return [y, y]; }
  if (S.per === '7') return [U.addDays(t, -6), t];
  if (S.per === '30') return [U.addDays(t, -29), t];
  if (S.per === 'launch' || S.per === 'all') return [LAUNCH, t];   // §704 - "הכול" = מתחילת המדידה של המעורבות (26.10)
  return [S.from < LAUNCH ? LAUNCH : S.from, S.to || t];
}
const lbl = ([a, b]) => a === b ? (a === U.D.today ? 'היום' : a === U.addDays(U.D.today, -1) ? 'אתמול' : U.short(a)) : `${U.short(a)}-${U.short(b)}`;
function sum(a, b) {
  const keys = U.dayList(a, b).filter(k => k >= LAUNCH);
  const T = { n: {}, imp: 0, openers: new Set(), redeemers: new Set(), linkCh: {}, shareCh: {}, car: {}, carBiz: {}, biz: {}, impBiz: {}, qs: {}, qz: {}, filt: {}, sec: {}, findDays: 0, perDay: [], missing: [] };
  const add = (o, src) => { for (const [k, v] of Object.entries(src || {})) o[k] = (o[k] || 0) + v; };
  for (const k of keys) {
    const d = E.days[k];
    if (!d) { T.missing.push(k); T.perDay.push({ k }); continue; }
    add(T.n, d.n); T.imp += d.impTotal || 0;
    (d.openers || []).forEach(x => T.openers.add(x)); (d.redeemers || []).forEach(x => T.redeemers.add(x));
    add(T.linkCh, d.linkCh); add(T.shareCh, d.shareCh); add(T.carBiz, d.carBiz); add(T.impBiz, d.imp);
    if (d.qs) { T.findDays++; add(T.qs, d.qs); add(T.qz, d.qz); add(T.filt, d.filt); add(T.sec, d.sec); }   // §708
    for (const [kind, acts] of Object.entries(d.car || {})) add(T.car[kind] || (T.car[kind] = {}), acts);
    for (const [id, r] of Object.entries(d.biz || {})) add(T.biz[id] || (T.biz[id] = {}), r);
    T.perDay.push({ k, ...d.n, imp: d.impTotal || 0, car: Object.values(d.car || {}).reduce((s, x) => s + (x.open || 0), 0) });
  }
  return T;
}

// ── תצוגה ──────────────────────────────────────────────────────────────────────────────────
const TILES = [['trend', 'לאורך זמן', 'לפי יום'], ['biz', 'עסקים', 'טבלה'], ['card', 'מה עושים בכרטיס העסק', 'פעולות'], ['redeem', 'הטבות ומימוש', 'פעולות'],
  ['ben', 'הטבות בלעדיות', 'לפי הטבה'], ['coupon', 'מימוש קוד קופון', 'חנויות אונליין'], ['car', 'קרוסלות', '6 תיבות'], ['share', 'שיתופים', 'מ-1.11'], ['msg', 'מסירת הודעות', 'מייל · פוש · אפליקציה'], ['find', 'חיפוש וקטגוריות', 'מה מחפשים']];
const SRCK = { coupon: 'coupon', ben: 'ben', trend: 'trend', biz: 'biz', card: 'contact', redeem: 'redeem', car: 'car', share: 'share', msg: 'msg', find: 'find' };
const bizName = id => { const b = (U.C.biz() || []).find(x => x.id === id); return b ? b.name : '(עסק שנמחק)'; };
const catName = id => { const b = (U.C.biz() || []).find(x => x.id === id); const c = b && (window.CATEGORIES || []).find(x => x.key === b.catKey); return c ? c.label : ''; };

export function html() {
  if (err) return `<div class="yzu">${U.css()}<div class="yzu-box">הטעינה נכשלה: ${U.esc(err)} · <button class="yzu-btn" onclick="yzeReload()">לנסות שוב</button></div></div>`;
  if (!E) return '<div class="placeholder-note">טוען את נתוני המעורבות…</div>';
  const R = range(), T = sum(R[0], R[1]), today = U.D.today;
  const head = `<div class="yzu-top"><div class="yzu-pbar"><b>תקופה:</b>${[['today', 'היום'], ['yest', 'אתמול'], ['7', '7 ימים'], ['30', '30 ימים'], ['launch', 'מאז ההשקה'], ['all', 'הכול'], ['custom', 'בחירת תאריכים']].map(([k, l]) => `<button class="${S.per === k ? 'on' : ''}" onclick="yzeSet('per','${k}')" ${k === 'all' ? 'title="מאז ומתמיד - נתוני המעורבות נמדדים מ-26.10"' : ''}>${l}</button>`).join('')}
      ${S.per === 'custom' ? `<span>מ-<input type="date" value="${S.from}" min="${LAUNCH}" max="${today}" onchange="yzeSet('from',this.value)"> עד <input type="date" value="${S.to}" min="${LAUNCH}" max="${today}" onchange="yzeSet('to',this.value)"></span>` : ''}</div>
    <div class="yzu-tools"><button class="yzu-btn ${S.table ? 'on' : ''}" onclick="yzeSet('table')">${S.table ? '◧ חזרה לתצוגה הרגילה' : '▦ תצוגת טבלה'}</button><button class="yzu-btn" onclick="yzeReload()">↻ רענון</button>
      <span class="yzu-note">נטען ${E.loadedAt.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })} · נמדד מ-26.10${U.liveNote(E.live)}${T.missing.length ? ` · ⚠️ חסר סיכום ל-${T.missing.map(U.short).join(', ')}` : ''}</span></div></div>`;
  if (S.table) return `<div class="yzu">${U.css()}${css()}${head}${tableView(R, T)}</div>`;
  const n = T.n, kp = (k, l, v, sub, hl) => `<div class="kp${hl ? ' hl' : ''}"><small>${l}${inf(SRC[k])}</small><b>${v}</b><div class="dt">${sub || '&nbsp;'}</div></div>`;
  const shareOk = R[1] >= SHARE_FROM;
  return `<div class="yzu">${U.css()}${css()}${head}
    <div class="yzu-day"><h2>תמונת מצב - ${lbl(R)}</h2>
      <div class="yzu-kpis" style="grid-template-columns:repeat(8,1fr)">
        ${kp('imp', 'חשיפות לעסקים', f(T.imp), `${pc(n.open || 0, T.imp)} נפתחו`, 1)}
        ${kp('open', 'פתיחות כרטיס עסק', f(n.open || 0), `${f(T.openers.size)} אוהדים שונים`, 1)}
        ${kp('heart', 'לבבות', f(n.heart || 0))}
        ${kp('contact', 'וואטסאפ / חיוג', f((n.wa || 0) + (n.phone || 0) + (n.rWa || 0) + (n.rPhone || 0)), `וואטסאפ ${f((n.wa || 0) + (n.rWa || 0))} · חיוג ${f((n.phone || 0) + (n.rPhone || 0))}`)}
        ${kp('link', 'אתר / אינסטגרם / ניווט', f((n.link || 0) + (n.rSite || 0)))}
        ${kp('redeem', 'פתחו "איך מממשים"', f(n.rOpen || 0), `${f(T.redeemers.size)} אוהדים · ${f(n.rCopy || 0)} העתיקו קוד`)}
        ${kp('car', 'פתיחות בקרוסלה', f(Object.values(T.car).reduce((s, x) => s + (x.open || 0), 0)))}
        ${kp('share', 'שיתופים', shareOk ? f(n.share || 0) : '-', shareOk ? '' : 'נמדד מ-1.11')}
      </div></div>
    <div class="yzu-tiles">${TILES.map(([id, nm, u]) => `<button class="yzu-tile${S.tile === id ? ' on' : ''}" onclick="yzeSet('tile','${id}')"><div class="nm"><span>${nm}${inf(SRC[SRCK[id]])}</span><i>${u}</i></div>${big(id, T, R)}</button>`).join('')}</div>
    <div class="yzu-det">${(DET[S.tile] || DET.trend)(T, R).replace('</h2>', inf(SRC[SRCK[S.tile]]) + '</h2>')}</div></div>`;
}

function big(id, T, R) {
  const n = T.n, s = (b, sm, p) => `<div class="big">${b} <small>${sm}</small></div><div class="pct">${p}</div>`;
  if (id === 'trend') return s(f(n.open || 0), 'פתיחות', lbl(R));
  if (id === 'biz') { const ids = Object.keys(T.biz).filter(k => (T.biz[k].o || 0) > 0); return s(f(ids.length), `מ-${f((U.C.biz() || []).filter(b => b.status === 'approved').length)} נפתחו`, 'מי מקבל תשומת לב, ומה עושים בו'); }
  if (id === 'card') { const act = (n.wa || 0) + (n.phone || 0); return s(pc(act, n.open || 0), 'פנו לעסק', `${f(act)} פניות מ-${f(n.open || 0)} פתיחות`); }
  if (id === 'redeem') return s(f(n.rOpen || 0), 'פתחו "איך מממשים"', `${f(n.rCopy || 0)} העתיקו קוד`);
  if (id === 'coupon') { const rs = (RED.data && RED.data.rows) || [], o = rs.reduce((a, r) => a + (r.orders || 0), 0), m = rs.reduce((a, r) => a + (r.revenue || 0), 0); redLoad();
    // §806 - רמי: "אני רואה בריבוע, אבל לא רואה את השם" - על הריבוע: איזו חנות מימשה אחרונה (או מי שמימשו)
    const used = rs.filter(r => (r.orders || 0) > 0), lastAt = r => (r.list || []).map(x => x.at).filter(Boolean).sort().pop() || '';
    const lastR = used.slice().sort((x, y) => lastAt(y).localeCompare(lastAt(x)))[0];
    const who = used.length === 1 ? used[0].name : lastR ? 'אחרון: ' + lastR.name : '';
    return RED.data ? s(f(o), 'מימושים', `${who ? U.esc(String(who).split(' - ')[0]) + ' · ' : ''}${f(Math.round(m))} ₪`) : s('…', '', 'בודק מול האתרים'); }
  if (id === 'ben') { const b = benCur(), c = benSum(b).T.car.ben || {}; return s(f(c.open || 0), 'פתחו', U.esc(b.title)); }
  if (id === 'car') return s(f(Object.values(T.carBiz).reduce((a, b) => a + b, 0)), 'לחיצות על עסק', 'מתוך הקרוסלה');
  if (id === 'share') return R[1] >= SHARE_FROM ? s(f(n.share || 0), 'שיתופים', 'עסק · עסק שלי · הזמנת חברים') : s('-', '', 'נמדד מ-1.11');
  if (id === 'msg') return s('↗', 'מייל · פוש', 'נמסר / נפתח / נלחץ');
  return T.findDays ? s(f(n.search || 0), 'חיפושים', `${f(n.searchZero || 0)} בלי תוצאה`) : s('-', '', 'נמדד מ-§707');
}

const cbar = (vals, labels, mx) => `<div class="yzu-cbar" style="gap:${vals.length > 21 ? 2 : 8}px">${vals.map((v, i) => `<div class="c" title="${labels[i]}: ${v}">${vals.length > 21 ? '' : `<em>${f(v)}</em>`}<i class="r" style="height:${v / Math.max(1, mx) * 100}%;border-radius:4px 4px 0 0"></i></div>`).join('')}</div>
  <div class="yzu-cdays" style="gap:${vals.length > 21 ? 2 : 8}px">${labels.map((l, i) => `<span>${vals.length <= 21 || i % 5 === 0 ? l : ''}</span>`).join('')}</div>`;

const DET = {
  coupon: () => couponHtml(),
  ben: () => benHtml(),
  trend: (T, R) => {
    const M = { open: 'פתיחות כרטיס עסק', imp: 'חשיפות', heart: 'לבבות', wa: 'וואטסאפ', link: 'קישורים', rOpen: '"איך מממשים"', rCopy: 'העתקת קוד', car: 'פתיחות קרוסלה', share: 'שיתופים' };
    const v = T.perDay.map(d => d[S.trK] || 0), labels = T.perDay.map(d => U.short(d.k));
    return `<h2>לאורך זמן - ${lbl(R)}</h2><p class="yzu-def">בוחרים מדד ורואים אותו לפי יום, בתקופה שנבחרה למעלה.</p>
      <div class="yzu-chips">${Object.entries(M).map(([k, l]) => `<button class="${S.trK === k ? 'on' : ''}" onclick="yzeSet('trK','${k}')">${l}</button>`).join('')}</div>
      <div class="yzu-box">${cbar(v, labels, Math.max(...v))}</div>
      <div class="yzu-box yzu-tw"><table><tr><th>יום</th>${Object.values(M).map(l => `<th class="n">${l}</th>`).join('')}</tr>
        ${T.perDay.slice().reverse().map(d => `<tr><td>${U.short(d.k)}</td>${Object.keys(M).map(k => `<td class="n">${d.open === undefined ? '-' : f(d[k] || 0)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  },
  biz: (T, R) => {
    const all = (U.C.biz() || []).filter(b => b.status === 'approved' || T.biz[b.id]);
    const rows = all.map(b => { const r = T.biz[b.id] || {}; const imp = T.impBiz[b.id] || 0;
      return { id: b.id, name: b.name, cat: catName(b.id), imp, o: r.o || 0, pct: imp ? (r.o || 0) / imp : -1, h: r.h || 0, c2: (r.wa || 0) + (r.ph || 0), l: r.l || 0, r: r.r || 0, c: r.c || 0, car: r.car || 0, sh: r.sh || 0, likes: b.likesOverride ?? b.likes ?? 0, clicks: b.clicks || 0 }; })
      .filter(x => !S.q || String(x.name).includes(S.q) || String(x.cat).includes(S.q))
      .sort((a, b) => (b[S.sort] || 0) - (a[S.sort] || 0));
    const th = (k, l) => `<th class="n"><a class="yze-sort${S.sort === k ? ' on' : ''}" onclick="yzeSet('sort','${k}')">${l}</a></th>`;
    const noOpen = all.filter(b => b.status === 'approved' && !(T.biz[b.id] && T.biz[b.id].o)).length;
    return `<h2>עסקים - ${lbl(R)}</h2><p class="yzu-def">כל העסקים המאושרים, עם החשיפות והפעולות בתקופה. לחיצה על כותרת עמודה ממיינת. ${noOpen ? `<b>${f(noOpen)} עסקים</b> לא נפתחו אף פעם בתקופה.` : ''}</p>
      <div class="yzu-chips"><input type="text" placeholder="חיפוש עסק או קטגוריה" value="${U.esc(S.q)}" oninput="yzeQ(this.value)" style="font:inherit;font-size:13px;padding:6px 10px;border-radius:9px;border:1px solid var(--yzu-line);min-width:220px"></div>
      <div class="yzu-box yzu-tw" style="max-height:620px;overflow-y:auto"><table>
        <tr><th>עסק</th>${th('imp', 'חשיפות')}${th('o', 'פתיחות')}${th('pct', '% פתיחה')}${th('h', 'לבבות')}${th('c2', 'וואטסאפ / חיוג')}${th('l', 'קישורים')}${th('r', '"איך מממשים"')}${th('c', 'העתיקו קוד')}${th('car', 'מהקרוסלה')}${th('sh', 'שיתופים')}${th('likes', 'סה"כ לבבות')}${th('clicks', 'סה"כ לחיצות')}</tr>
        ${rows.map(x => `<tr><td>${U.esc(x.name)}<div class="yzu-note" style="margin:0">${U.esc(x.cat)}</div></td><td class="n">${x.imp ? f(x.imp) : '-'}</td><td class="n"><b>${f(x.o)}</b></td><td class="n">${x.pct >= 0 ? Math.round(x.pct * 100) + '%' : '-'}</td><td class="n">${f(x.h)}</td><td class="n">${f(x.c2)}</td><td class="n">${f(x.l)}</td><td class="n">${f(x.r)}</td><td class="n">${f(x.c)}</td><td class="n">${f(x.car)}</td><td class="n">${R[1] >= SHARE_FROM ? f(x.sh) : '-'}</td><td class="n">${f(x.likes)}</td><td class="n">${f(x.clicks)}</td></tr>`).join('')}
      </table></div>
      <p class="yzu-note">"סה"כ לבבות / לחיצות" = המונה שעל העסק מאז ומעולם (מה שהיה במרכז הנתונים הקודם). שאר העמודות - רק בתקופה שנבחרה.</p>`;
  },
  card: (T, R) => {
    const n = T.n, act = [['לבבות', n.heart || 0, 'acc'], ['קישורים (אתר, אינסטגרם…)', n.link || 0, 'ok'], ['וואטסאפ', n.wa || 0, 'ok'], ['חיוג', n.phone || 0, 'ok']], mx = Math.max(1, ...act.map(a => a[1]));
    const L = Object.entries(T.linkCh).sort((a, b) => b[1] - a[1]), NM = { website: 'אתר', instagram: 'אינסטגרם', facebook: 'פייסבוק', maps: 'מפות', waze: 'Waze', email: 'מייל' };
    const sumAct = act.reduce((s, a) => s + a[1], 0);
    return `<h2>מה עושים בכרטיס העסק - ${lbl(R)}</h2><p class="yzu-def">אחרי שפותחים כרטיס עסק - לאן ממשיכים.</p>
      <div class="yzu-cols"><div class="yzu-box"><h3>מ-${f(n.open || 0)} פתיחות כרטיס</h3>${act.map(([l, v, c]) => U.hb(l, v, mx, c)).join('')}
        <p class="yzu-note">על כל 100 פתיחות - ${n.open ? Math.round(sumAct / n.open * 100) : 0} פעולות. פנייה ישירה לעסק - ${n.open ? (((n.wa || 0) + (n.phone || 0)) / n.open * 100).toFixed(1) : 0} לכל 100.</p></div>
        <div class="yzu-box"><h3>קישורים - לאן</h3>${L.length ? L.map(([k, v]) => U.hb(NM[k] || k, v, L[0][1])).join('') : '<p class="yzu-note">אין בתקופה</p>'}</div></div>`;
  },
  redeem: (T, R) => {
    const n = T.n, rows = [['עברו לאתר העסק', n.rSite || 0], ['העתיקו קוד קופון', n.rCopy || 0], ['פנו בוואטסאפ מהחלון', n.rWa || 0], ['התקשרו מהחלון', n.rPhone || 0]], mx = Math.max(1, n.rOpen || 0);
    return `<h2>הטבות ומימוש - ${lbl(R)}</h2><p class="yzu-def">"איך מממשים" = חלון ההטבה בכרטיס העסק. הפעולות בתוכו נספרות בנפרד.</p>
      <div class="yzu-cols"><div class="yzu-box"><h3>מ-${f(n.rOpen || 0)} פתיחות "איך מממשים" (${f(T.redeemers.size)} אוהדים)</h3>${rows.map(([l, v]) => U.hb(l, v, mx, 'ok')).join('')}
        <p class="yzu-note">מימוש בחנות (מראים את המסך) לא נמדד - ולכן מי שלא עשה פעולה כאן לא בהכרח לא מימש.</p></div>
        <div class="yzu-box"><h3>לפי עסק</h3>${Object.entries(T.biz).filter(([, r]) => r.r).sort((a, b) => b[1].r - a[1].r).slice(0, 10).map(([id, r]) => U.hb(U.esc(bizName(id)), r.r, Math.max(...Object.values(T.biz).map(x => x.r || 0)))).join('') || '<p class="yzu-note">אין בתקופה</p>'}</div></div>`;
  },
  car: (T, R) => {
    const K = [['ben', 'הטבה בלעדית'], ['fan', 'האוהד שמאחורי העסק'], ['us', 'מי אנחנו'], ['redeem', 'איך מממשים'], ['forbiz', 'לבעלי עסקים'], ['invite', 'הזמינו חברים']];
    const benViewOk = R[0] >= BENVIEW_FROM;
    const acts = c => [c.like ? `${f(c.like)} לבבות` : '', c.shareFan ? `${f(c.shareFan)} שיתפו לחבר` : '', c.shareBiz ? `${f(c.shareBiz)} שיתפו לעסק` : '', c.bizSignup ? `${f(c.bizSignup)} לחצו "הרשמת עסק"` : '', (c['follow-instagram'] || 0) + (c['follow-facebook'] || 0) ? `${f((c['follow-instagram'] || 0) + (c['follow-facebook'] || 0))} עקבו` : ''].filter(Boolean).join(' · ');
    const benBiz = Object.entries(T.carBiz).filter(([k]) => k.startsWith('ben|')).map(([k, v]) => [bizName(k.split('|')[1]), v]).sort((a, b) => b[1] - a[1]);
    const fanBiz = Object.entries(T.carBiz).filter(([k]) => k.startsWith('fan|')).map(([k, v]) => [bizName(k.split('|')[1]), v]);
    return `<h2>קרוסלות בדף הבית - ${lbl(R)}</h2><p class="yzu-def">לכל תיבה: ראו → פתחו → קראו עד הסוף → פעולה. לפי ביקור.${benViewOk ? '' : ' ⚠️ "ראו" של ההטבה הבלעדית נמדד נכון רק מ-1.11 (§695), ולכן בתקופה הזו לא מוצג.'}</p>
      <div class="yzu-box yzu-tw"><table><tr><th>תיבה</th><th class="n">ראו</th><th class="n">פתחו</th><th class="n">% פתיחה</th><th class="n">קראו עד הסוף</th><th class="n">לחצו על עסק</th><th>פעולות</th></tr>
        ${K.map(([k, l]) => { const c = T.car[k] || {}; const view = k === 'ben' && !benViewOk ? null : c.view || 0;
          return `<tr><td><b>${l}</b></td><td class="n">${view === null ? '-' : f(view)}</td><td class="n">${f(c.open || 0)}</td><td class="n">${view ? pc(c.open || 0, view) : '-'}</td><td class="n">${f(c.readEnd || 0)}</td><td class="n">${c.bizClick ? f(c.bizClick) : '-'}</td><td class="yzu-note" style="margin:0">${acts(c)}</td></tr>`; }).join('')}</table></div>
      <div class="yzu-cols"><div class="yzu-box"><h3>הטבה בלעדית - לאן לחצו</h3>${benBiz.length ? benBiz.map(([nm, v]) => U.hb(U.esc(nm), v, benBiz[0][1])).join('') : '<p class="yzu-note">אין בתקופה</p>'}</div>
        <div class="yzu-box"><h3>האוהד שמאחורי העסק - לאן לחצו</h3>${fanBiz.length ? fanBiz.map(([nm, v]) => U.hb(U.esc(nm), v, Math.max(...fanBiz.map(x => x[1])))).join('') : '<p class="yzu-note">אין בתקופה</p>'}</div></div>`;
  },
  share: (T, R) => {
    if (R[1] < SHARE_FROM) return `<h2>שיתופים</h2><div class="yzu-how">השיתוף נמדד מ-1.11 (§695). התקופה שנבחרה מסתיימת לפני כן.</div>`;
    const CTX = { 'biz-sheet': 'אוהד משתף עסק', 'biz-menu': 'בעל עסק משתף את העסק שלו', app: '"הזמינו חברים"' }, CH = { whatsapp: 'וואטסאפ', native: 'שיתוף של הטלפון', copy: 'העתקת קישור' };
    const byCtx = {}, byCh = {};
    Object.entries(T.shareCh).forEach(([k, v]) => { const [c, ch] = k.split('|'); byCtx[c] = (byCtx[c] || 0) + v; byCh[ch] = (byCh[ch] || 0) + v; });
    const top = Object.entries(T.biz).filter(([, r]) => r.sh).sort((a, b) => b[1].sh - a[1].sh).slice(0, 10);
    const carShare = (T.car.invite || {}).shareFan || 0;
    return `<h2>שיתופים - ${lbl(R)}</h2><p class="yzu-def">${R[0] < SHARE_FROM ? '⚠️ נמדד מ-1.11 - הימים שלפני כן בתקופה לא נספרים. ' : ''}שיתוף = הגעה של אנשים חדשים.</p>
      <div class="yzu-cols"><div class="yzu-box"><h3>מי שיתף - ${f(T.n.share || 0)}</h3>${Object.entries(byCtx).map(([k, v]) => U.hb(CTX[k] || k, v, T.n.share || 1, 'ok')).join('') || '<p class="yzu-note">אין בתקופה</p>'}
        <div style="height:8px"></div>${Object.entries(byCh).map(([k, v]) => U.hb(CH[k] || k, v, T.n.share || 1)).join('')}
        <p class="yzu-note">בנוסף: ${f(carShare)} שיתופים מהתיבה "הזמינו חברים" בקרוסלה (נמדדים שם).</p></div>
        <div class="yzu-box"><h3>העסקים ששותפו הכי הרבה</h3>${top.length ? top.map(([id, r]) => U.hb(U.esc(bizName(id)), r.sh, top[0][1].sh, 'ok')).join('') : '<p class="yzu-note">אין בתקופה</p>'}</div></div>`;
  },
  msg: (T, R) => {
    const key = R.join('|');
    if (MSG.key !== key && !MSG.loading) { MSG.key = key; MSG.data = null; loadMsgs(R); }
    if (MSG.err) return `<h2>מסירת הודעות</h2><div class="yzu-box">הטעינה נכשלה: ${U.esc(MSG.err)}</div>`;
    if (!MSG.data) return `<h2>מסירת הודעות - ${lbl(R)}</h2><div class="yzu-box">טוען את ההודעות של התקופה…</div>`;
    const d = MSG.data, row = (l, x) => `<tr><td>${l}</td><td class="n">${f(x.n)}</td><td class="n">${f(x.mail)}</td><td class="n">${f(x.del)} (${pc(x.del, x.mail)})</td><td class="n">${f(x.bad)}</td><td class="n">${f(x.open)} (${pc(x.open, x.mail)})</td><td class="n">${f(x.click)}</td><td class="n">${f(x.app)}</td><td class="n">${f(x.push)}</td></tr>`;
    const TPL = { tpl_login: 'אושרתם + קוד כניסה', tpl_rejectRetry: '"האימות לא עבר - נסו שוב"', tpl_combined: 'אישור + הודעה (משולב)', tpl_resend: 'שליחה חוזרת של הקוד', tpl_rejectFinal: 'נדחה סופית' };
    return `<h2>מסירת הודעות - ${lbl(R)}</h2><p class="yzu-def">מייל: Brevo מדווח נמסר / חזר / נפתח / נלחץ. פוש: יודעים שנשלח למכשיר. באפליקציה: נכתב לתיבת ההודעות. הפירוט לכל הודעה - בהיסטוריה של מרכז ההודעות.</p>
      <div class="yzu-box yzu-tw"><table><tr><th>הודעה</th><th class="n">נמענים</th><th class="n">מייל נשלח</th><th class="n">נמסר</th><th class="n">חזר</th><th class="n">נפתח</th><th class="n">נלחץ</th><th class="n">באפליקציה</th><th class="n">פוש</th></tr>
        ${Object.entries(d.tpl).filter(([, x]) => x.n).map(([k, x]) => row(TPL[k] || k, x)).join('')}
        ${row(`ממרכז ההודעות - ${f(d.sends)} שליחות (${f(d.pick)} אישיות · ${f(d.mass)} תפוצה)`, d.manual)}</table></div>
      <p class="yzu-note">"נפתח" במייל נמדד בתמונה קטנה במייל - כתובות מוסתרות של Apple (${f(d.relay)} בתקופה) לא מדווחות פתיחה בכלל, וחלק משירותי הדואר חוסמים אותה.</p>`;
  },
  find: (T, R) => {
    if (!T.findDays) return `<h2>חיפוש וקטגוריות</h2><div class="yzu-how">המדידה נוספה ב-§707 - בתקופה שנבחרה עוד אין נתונים. מה יופיע כאן: מה מחפשים, <b>חיפושים בלי תוצאה</b> (= עסק שחסר לנו), סינונים, ואילו קטגוריות וסקשנים פותחים.</div>`;
    const top = (o, k = 12) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, k);
    const n = T.n, cats = window.CATEGORIES || [], catNm = key => (cats.find(c => c.key === key) || {}).label || key;
    const SEC = { featured: 'נבחרים', new: 'חדש אצלנו', deals: 'מבצעים', loved: 'הכי אהובים', popular: 'הכי פופולריים', online: 'אונליין', everyone: 'לכולם', myLoved: 'העסקים שאהבתי' };
    const FIL = { now: 'פתוח עכשיו', coupon: 'יש קוד קופון', comes: 'מגיעים אליי', 'kosher:yes': 'כשר', 'kosher:no': 'לא כשר', 'sat:open': 'פתוח בשבת', 'sat:closed': 'סגור בשבת' };
    const filNm = k => FIL[k] || (k.startsWith('city:') ? 'עיר: ' + k.slice(5) : k.startsWith('region:') ? 'אזור: ' + k.slice(7) : k);
    // §1086 - חלון ההשקה של Yellow FM נרשם כ-section / fmPopup (בלי סוג אירוע חדש בחוקים). יוצא מהרשימה ומקבל תיבה משלו
    const FM = k => T.sec[k + '|fmPopup'] || 0, fm = [['ראו את החלון', FM('shown')], ['לחצו "לכניסה"', FM('listen')], ['סגרו', FM('close')]], fmN = fm.reduce((s, x) => s + x[1], 0);
    const secs = top(Object.fromEntries(Object.entries(T.sec).filter(([k]) => !k.endsWith('|fmPopup'))), 15).map(([k, v]) => { const [kind, id] = k.split('|'); return [(kind === 'cat' ? 'קטגוריה: ' : 'סקשן: ') + (SEC[id] || catNm(id)), v]; });
    const box = (t, rows, cls, empty) => `<div class="yzu-box"><h3>${t}</h3>${rows.length ? rows.map(([l, v]) => U.hb(U.esc(l), v, rows[0][1], cls)).join('') : `<p class="yzu-note">${empty || 'אין בתקופה'}</p>`}</div>`;
    return `<h2>חיפוש וקטגוריות - ${lbl(R)}</h2><p class="yzu-def">${f(n.search || 0)} חיפושים, <b>${f(n.searchZero || 0)} בלי אף תוצאה</b> (${pc(n.searchZero || 0, n.search || 0)}). ${f(n.filter || 0)} פעמים הופעל סינון. ${f((n.section || 0) - fmN)} פתיחות של קטגוריה או סקשן.${T.findDays < T.perDay.length ? ' ⚠️ נמדד רק בחלק מהתקופה (מ-§707).' : ''}</p>
      ${fm[0][1] ? box(`חלון ההשקה של Yellow FM - ${pc(fm[1][1], fm[0][1])} לחצו לכניסה`, fm, 'ok') : ''}
      <div class="yzu-cols">${box('חיפושים בלי תוצאה - עסקים שחסרים לנו', top(T.qz), 'hot', 'אף חיפוש לא נשאר בלי תוצאה')}${box('מה מחפשים הכי הרבה', top(T.qs), '')}</div>
      <div class="yzu-cols">${box('קטגוריות וסקשנים שפותחים', secs, 'ok')}${box('סינונים שמפעילים', top(T.filt).map(([k, v]) => [filNm(k), v]), 'acc')}</div>`;
  },
};

// ── מסירת הודעות - נטען רק לאריח, לפי התקופה ──────────────────────────────────────────────────
async function loadMsgs(R) {
  MSG.loading = true; MSG.err = '';
  const { db, fs } = U.C, { ilDayRange } = await import('./platform-agg.js?v=829');
  const from = ilDayRange(R[0])[0], to = ilDayRange(R[1])[1];
  const z = () => ({ n: 0, mail: 0, del: 0, bad: 0, open: 0, click: 0, app: 0, push: 0 });
  const out = { tpl: {}, manual: z(), sends: 0, pick: 0, mass: 0, relay: 0 };
  const acc = (x, r) => { x.n++; if (r.mail === 'sent') { x.mail++; if (r.mailDelivery === 'delivered') x.del++; else if (r.mailDelivery) x.bad++; if (r.mailOpenedAt) x.open++; if (r.mailClickedAt) x.click++; if (/privaterelay/i.test(r.email || '')) out.relay++; } if (r.app === 'written') x.app++; if (r.push === 'sent') x.push++; };
  try {
    await Promise.all(['tpl_login', 'tpl_rejectRetry', 'tpl_combined', 'tpl_resend', 'tpl_rejectFinal'].map(async t => {
      const s = await fs.getDocs(fs.query(fs.collection(db, 'messages', t, 'recipients'), fs.where('sentAt', '>=', from), fs.where('sentAt', '<', to)));
      const x = out.tpl[t] = z(); s.docs.forEach(d => acc(x, d.data()));
    }));
    const ms = await fs.getDocs(fs.query(fs.collection(db, 'messages'), fs.where('sentAt', '>=', from), fs.where('sentAt', '<', to)));
    out.sends = ms.size;
    await Promise.all(ms.docs.map(async m => {
      const md = m.data(); if (md.kind === 'mass') out.mass++; else out.pick++;
      const s = await fs.getDocs(fs.collection(db, 'messages', m.id, 'recipients')); s.docs.forEach(d => acc(out.manual, d.data()));
    }));
    MSG.data = out;
  } catch (e) { console.error(e); MSG.err = e.message || String(e); }
  finally { MSG.loading = false; U.C.rerender(); }
}

// ── תצוגת טבלה ────────────────────────────────────────────────────────────────────────────
function tableView(R, T) {
  const n = T.n, K = [['ben', 'הטבה בלעדית'], ['fan', 'האוהד שמאחורי העסק'], ['us', 'מי אנחנו'], ['redeem', 'איך מממשים'], ['forbiz', 'לבעלי עסקים'], ['invite', 'הזמינו חברים']];
  const secs = [
    [`תמונת מצב - ${lbl(R)}`, [['חשיפות לעסקים', T.imp], ['פתיחות כרטיס עסק', n.open || 0], ['אוהדים שפתחו עסק', T.openers.size], ['לבבות', n.heart || 0], ['וואטסאפ', (n.wa || 0) + (n.rWa || 0)], ['חיוג', (n.phone || 0) + (n.rPhone || 0)], ['קישורים', (n.link || 0) + (n.rSite || 0)], ['פתחו "איך מממשים"', n.rOpen || 0], ['העתיקו קוד', n.rCopy || 0], ['שיתופים (מ-1.11)', n.share || 0]]],
    ['קרוסלות - פתחו / לחצו על עסק', K.map(([k, l]) => [l, `${f((T.car[k] || {}).open || 0)} / ${f((T.car[k] || {}).bizClick || 0)}`])],
    ['עסקים - 15 הכי נפתחים (פתיחות / חשיפות)', Object.entries(T.biz).sort((a, b) => (b[1].o || 0) - (a[1].o || 0)).slice(0, 15).map(([id, r]) => [bizName(id), `${f(r.o || 0)} / ${f(T.impBiz[id] || 0)}`])],
  ];
  return `<div class="yzu-box yzu-tw"><table class="yzu-big"><tr><th>נתון</th><th class="n">כמה</th></tr>
    ${secs.map(([t, rows]) => `<tr class="sec"><td colspan="2">${t}</td></tr>` + rows.map(([l, v]) => `<tr><td>${U.esc(l)}</td><td class="n">${typeof v === 'number' ? f(v) : v}</td></tr>`).join('')).join('')}
    <tr class="sec"><td colspan="2">לפי יום (פתיחות / חשיפות / לבבות)</td></tr>
    ${T.perDay.slice().reverse().map(d => `<tr><td>${U.short(d.k)}</td><td class="n">${d.open === undefined ? '-' : `${f(d.open || 0)} / ${f(d.imp || 0)} / ${f(d.heart || 0)}`}</td></tr>`).join('')}</table></div>`;
}

window.yzeSet = (k, v) => { if (k === 'table') S.table = !S.table; else if (k === 'sort') S.sort = v; else S[k] = v; if (k === 'pick') S.pickQ = null; U.C.rerender(); };
// §812 - שיוך הקונה לאוהד (couponBuyers דרך /admin-shops setBuyer). מעדכן מקומית ומצייר מחדש, בלי לטעון מחדש מול האתרים.
window.yzeBuyerQ = (v) => { S.pickQ = v; clearTimeout(window.__yzeBQ); window.__yzeBQ = setTimeout(() => { U.C.rerender(); const i = document.querySelector('.yze-ct input[type=text]'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 300); };
window.yzeBuyer = async (key, memberId) => {
  try {
    // §1054 - עם העסק והסכום: בלעדיהם ההזמנה לא נספרה במטבעות ולא הופיעה בעסקאות של האוהד
    const row = ((RED.data && RED.data.rows) || []).find(z => (z.list || []).some(x => x.key === key)), o = row && row.list.find(x => x.key === key);
    const r = await U.C.api('/admin-shops', Object.assign({ action: 'setBuyer', key, memberId }, row ? { bizId: row.id, bizName: row.name, amount: o.amount ?? null, orderAt: o.at ? +new Date(o.at) : null } : {}));
    if (!r || !r.ok) { alert('השיוך נכשל: ' + ((r && r.error) || '')); return; }
    ((RED.data && RED.data.rows) || []).forEach(row => (row.list || []).forEach(x => { if (x.key === key) x.buyer = r.buyer || null; }));
    S.pick = ''; S.pickQ = null; U.C.rerender();
  } catch (e) { alert('השיוך נכשל: ' + (e.message || e)); }
};
window.yzeQ = (v) => { S.q = v; clearTimeout(window.__yzeQT); window.__yzeQT = setTimeout(() => { U.C.rerender(); const i = document.querySelector('.yzu-chips input[type=text]'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 350); };
window.yzeReload = () => { E = null; MSG.key = ''; RED.data = null; RED.err = ''; for (const k in SALES) delete SALES[k]; for (const k in CAR) delete CAR[k]; for (const k in STORE) delete STORE[k]; load(true); U.C.rerender(); };
// ── §775 הטבות בלעדיות: לכל הטבה - הקרוסלה, העסקים שבה, ומכירות בקוד (WooCommerce) ─────────────────
// בתאריכים של ההטבה עצמה (לא לפי "תקופה" שלמעלה). רמי: "תחבר לי את זה עם הנתונים על הקרוסלה ביחד על
// הכרטיס של ההטבה" + "תתן היסטוריה של הטבה קודמת … את כל הנתונים של הקרוסלה שם".
const benStatus = b => { const t = U.D.today; return t < b.start ? 'soon' : t > b.end ? 'past' : 'live'; };
function benCur() {
  const pick = BENEFITS.find(b => b.id === S.ben);
  return pick || BENEFITS.find(b => benStatus(b) === 'live') || BENEFITS.find(b => benStatus(b) === 'past') || BENEFITS[0];
}
function benSum(b) {
  const t = U.D.today, a = b.start < LAUNCH ? LAUNCH : b.start, z = b.end > t ? t : b.end;
  return { a, z, T: a <= z ? sum(a, z) : sum(t, U.addDays(t, -1)) };   // עוד לא התחילה - סיכום ריק
}
// §838 - אתר לא מחובר: רכישות שרמי מעדכן ידנית, לפי יום (carouselHistory.manualSales בוורקר; מוצג גם לבעל העסק)
const offData = m => ({ totals: { orders: (m && m.orders) || 0, revenue: (m && m.revenue) || 0 }, days: (m && m.days) || [] });
const MAN = {};   // טיוטת הטופס - רינדור מחדש לא מוחק מה שהוקלד
const manOf = b => (MAN[b.id] = MAN[b.id] || { day: U.D.today > b.end ? b.end : U.D.today, o: '', r: '' });
window.yzeMan = (k, v) => { manOf(benCur())[k] = v; };
window.yzeManEdit = (d) => { const b = benCur(), x = (SALES[b.id].data.days || []).find(y => y.d === d); if (x) { MAN[b.id] = { day: d, o: String(x.o), r: String(x.r) }; U.C.rerender(); } };
window.yzeManSave = async (delDay) => {
  const b = benCur(), m = manOf(b); if (m.busy) return;
  const day = delDay || m.day, o = delDay ? 0 : Number(m.o), r = delDay ? 0 : Number(m.r || 0);
  if (delDay && !confirm('למחוק את הרכישות של ' + U.short(delDay) + '?')) return;
  if (!delDay && (!Number.isInteger(o) || o < 1 || !(r >= 0))) { alert('צריך לכתוב כמה הזמנות היו, במספר שלם. הסכום לא חובה.'); return; }
  if (!day || day < b.start || day > b.end) { alert('התאריך צריך להיות בתאריכי ההטבה.'); return; }
  const was = ((SALES[b.id].data || {}).days || []).find(x => x.d === day);
  if (!delDay && was && (was.o !== o || was.r !== r) && !confirm('ל-' + U.short(day) + ' כבר רשומות ' + was.o + ' הזמנות. להחליף ל-' + o + '?')) return;
  m.busy = true;
  try {
    const x = await U.C.api('/admin-benefit-sales', { action: 'setManual', bizId: b.coupon.biz, from: b.start, day, orders: o, revenue: r });
    if (!x || !x.ok) throw new Error((x && x.error) || 'שגיאה');
    SALES[b.id] = { off: true, data: offData(x.manual) }; delete MAN[b.id]; delete CAR[b.id];   // הכרטיס למעלה נטען מחדש עם המספר
  } catch (e) { m.busy = false; alert('לא נשמר: ' + (e.message || e)); }
  U.C.rerender();
};
function manHtml(b, sd) {
  const m = manOf(b), D = sd.days, W = sd.totals, t = U.D.today, inp = 'style="padding:8px;border:1px solid var(--yzu-line);border-radius:8px;font:inherit;max-width:150px"';
  return `<div class="yzu-box yzu-tw"><h3>רכישות באתר - עדכון ידני</h3>
    <div class="yzu-kpis" style="grid-template-columns:repeat(2,1fr)"><div class="kp"><small>הזמנות בקוד ${U.esc(b.coupon.code)}</small><b>${f(W.orders)}</b></div><div class="kp"><small>מכירות</small><b>${f(Math.round(W.revenue))} ₪</b></div></div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:12px 0">
      <label>תאריך<br><input type="date" ${inp} min="${b.start}" max="${t < b.end ? t : b.end}" value="${U.esc(m.day)}" onchange="yzeMan('day',this.value)"></label>
      <label>כמה הזמנות<br><input type="number" min="1" step="1" inputmode="numeric" ${inp} value="${U.esc(m.o)}" oninput="yzeMan('o',this.value)"></label>
      <label>סכום כולל ב-₪ (לא חובה)<br><input type="number" min="0" step="any" inputmode="decimal" ${inp} value="${U.esc(m.r)}" oninput="yzeMan('r',this.value)"></label>
      <button type="button" onclick="yzeManSave()" style="padding:9px 18px;border:0;border-radius:8px;background:#0A2A66;color:#fff;font:inherit;font-weight:800;cursor:pointer">שמירה</button></div>
    ${D.length ? `<table><tr><th>יום</th><th class="n">הזמנות</th><th class="n">סכום</th><th></th></tr>${D.slice().reverse().map(x => `<tr><td>${U.short(x.d)}</td><td class="n"><b>${f(x.o)}</b></td><td class="n">${x.r ? f(Math.round(x.r)) + ' ₪' : '-'}</td><td><a href="#" onclick="event.preventDefault();yzeManEdit('${x.d}')">עריכה</a> · <a href="#" onclick="event.preventDefault();yzeManSave('${x.d}')">מחיקה</a></td></tr>`).join('')}</table>` : ''}
    <p class="yzu-note">כותבים את הסך הכול של אותו יום. מופיע גם לבעל העסק בכרטיס שלו. אם האתר יתחבר, המספרים יגיעו ממנו במקום העדכון הידני.</p></div>`;
}
function benSales(b) {
  if (!b.coupon || !U.C.api) return null;
  const st = SALES[b.id];
  if (st) return st;
  const t = U.D.today, z = b.end > t ? t : b.end;
  if (b.start > t) return (SALES[b.id] = { data: { ok: true, found: true, totals: { orders: 0, revenue: 0, items: 0, avg: 0, discount: 0 }, days: [], notYet: true } });
  SALES[b.id] = { loading: true };
  U.C.api('/admin-benefit-sales', { site: b.coupon.site, bizId: b.coupon.biz, code: b.coupon.code, from: b.start, to: z })
    .then(r => { SALES[b.id] = r && r.error === 'not_connected' ? { off: true, data: offData(r.manual) } : r && r.ok && r.found ? { data: r } : { err: r && r.ok ? 'not_found' : (r && r.error) || 'שגיאה' }; })
    .catch(e => { SALES[b.id] = { err: e.message || String(e) }; })
    .finally(() => U.C.rerender());
  return SALES[b.id];
}
// §804 - רמי: "תעשה לי שם מימוש קוד קופון לכל החנויות שאני מחבר… יש היום לגלורי - עדיף שורה".
// שורה לכל חנות מחוברת: מפתח (WooCommerce/Shopify), אפליקציה (Wix), ותיק בוורקר (Glory), או מייל (couponMails).
// "מאז ומעולם" - לא לפי התקופה. נטען פעם אחת לטעינה (↻ רענון - מחדש), כי מפתח ואפליקציה נבדקים חי מול האתר.
const RED = { loading: false, data: null, err: '' };
const CONN_L = { key: 'מפתח קריאה', app: 'אפליקציה', mail: 'מייל', push: 'תוסף באתר', store: 'קוד בחנות' };   // §866 store
const PLAT_L = { woocommerce: 'WooCommerce', shopify: 'Shopify', wix: 'Wix', wixstore: 'Wix', magento: 'Magento' };
function redLoad() {
  if (!U.C.api || RED.data || RED.loading || RED.err) return;
  RED.loading = true;
  U.C.api('/admin-shops', { action: 'redemptions' })
    .then(r => { if (r && r.ok) RED.data = r; else RED.err = (r && r.error) || 'שגיאה'; })
    .catch(e => { RED.err = e.message || String(e); })
    .finally(() => { RED.loading = false; U.C.rerender(); });
}
// §805 - רמי: "בריבוע נפרד של מימוש קוד קופון - טבלה שבה רואים אם יש מימוש, מאיזו חנות ובאיזה סכום. לא עם ההטבה הבלעדית".
// למעלה: כל מימוש בשורה (תאריך · חנות · סכום) - מחנויות במייל ומחנות עם דוח הזמנות (Glory). למטה: סיכום לכל חנות.
function couponHtml() {
  redLoad();
  const h2 = '<h2>מימוש קוד קופון</h2><p class="yzu-def">רכישות בקוד הקופון של Yellow Zone בחנויות האונליין המחוברות, ומימושים בקוד בחנות (§866). מאז ומעולם - בלי קשר לתקופה שנבחרה למעלה.</p>';
  if (RED.err) return h2 + `<div class="yzu-how">⚠️ לא נטען: ${U.esc(RED.err)}</div>`;
  if (!RED.data) return h2 + '<p class="yzu-note">בודק מול האתרים של העסקים…</p>';
  const rows = RED.data.rows || [];
  if (!rows.length) return h2 + '<p class="yzu-note">עוד אין חנויות מחוברות.</p>';
  // §812 - רמי: "את השעה תזיז טיפה מהתאריך - צמוד מדי"
  const dt = x => x ? U.esc(new Date(x).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: '2-digit' })) + '<span style="opacity:.6;margin-inline-start:10px">' + U.esc(new Date(x).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })) + '</span>' : '-';
  const short = n => U.esc(String(n || '').split(' - ')[0]);
  const codeTag = x => x.code ? `<div class="yzu-note" style="font-weight:400">${U.esc(x.code)}</div>` : '';   // §831 - באיזה קוד
  const amt = v => v == null ? '<span class="yzu-note">בלי סכום</span>' : f(Math.round(v * 100) / 100) + ' ₪';
  // §808 - רמי: "חשוב לי לדעת מי היוזרים שלי שרוכשים": שם הלקוח (כשהחנות שולחת) ↔ חבר רשום
  // §812 - רמי: "לראות את שם הקונה, עם קישור בלחיצה לכרטיס האוהד לאחר שאנחנו מאשרים שזה הוא, ואופציה להחליף…
  // ואם לא מזהה - לבחור מישהו אחר". אושר (couponBuyers) → קישור לכרטיס + "החלפה". התאמה אוטומטית → "זה הוא? ✓ / אחר".
  // בלי התאמה → "בחירת אוהד". הבחירה: חיפוש בשם מתוך רשימת האוהדים שכבר טעונה במרכז הניהול.
  const btn = (lbl, js, on) => `<button class="yzu-btn${on ? ' on' : ''}" style="padding:2px 8px;font-size:12px;margin-inline-start:6px" onclick="event.stopPropagation();${js}">${lbl}</button>`;
  const fanLink = b => `<a href="#" onclick="event.preventDefault();event.stopPropagation();window.openFanFullCard&&openFanFullCard('${U.esc(b.id)}')" style="font-weight:800;color:var(--yzu-ink,#0A2A66)">✓ ${U.esc(b.name || 'אוהד')}</a>`;
  const picker = x => {
    if (S.pick !== x.key) return '';
    const q = (S.pickQ == null ? (x.customer || '') : S.pickQ).trim().toLowerCase();
    const fans = (U.C.fans() || []).filter(m => m.name && m.name !== '-' && (!q || m.name.toLowerCase().includes(q) || q.split(/\s+/).every(w => m.name.toLowerCase().includes(w)))).slice(0, 8);
    return `<div style="margin-top:6px" onclick="event.stopPropagation()"><input type="text" value="${U.esc(S.pickQ == null ? (x.customer || '') : S.pickQ)}" placeholder="שם האוהד…" oninput="yzeBuyerQ(this.value)" style="font:inherit;font-size:13px;padding:4px 8px;border:1px solid #D5D9E2;border-radius:8px;width:180px">${btn('ביטול', "yzeSet('pick','')")}
      <div>${fans.length ? fans.map(m => btn(U.esc(m.name) + (m.status === 'approved' ? '' : ' · ' + U.esc(m.status || '')), `yzeBuyer('${U.esc(x.key)}','${U.esc(m.id)}')`)).join('') : '<span class="yzu-note">לא נמצא אוהד בשם הזה</span>'}</div></div>`;
  };
  // §827 - בלי שיוך ובלי אוהד בשם: מי פתח את ההטבה של העסק סמוך להזמנה (עד 72 שעות לפני). הצעה - "✓ זה הוא" משייך.
  const ago = m => m < 0 ? Math.abs(m) + ' דק\' אחרי' : m < 60 ? m + ' דק\' לפני' : m < 48 * 60 ? Math.round(m / 60) + ' שע\' לפני' : Math.round(m / 1440) + ' ימים לפני';
  const opener = x => x.opener ? `<div class="yzu-note" style="margin-top:2px">פתח את ההטבה ${ago(x.opener.mins)}: <b>${U.esc(x.opener.name)}</b>${x.opener.others ? ` (ועוד ${x.opener.others})` : ''}${btn('✓ זה הוא', `yzeBuyer('${U.esc(x.key)}','${U.esc(x.opener.id)}')`, 1)}</div>` : '';
  const who = x => {
    if (!x.key) return x.customer ? U.esc(x.customer) : '<span class="yzu-note">-</span>';
    if (x.fixed) return x.buyer ? fanLink(x.buyer) : (x.customer ? U.esc(x.customer) : '<span class="yzu-note">-</span>');   // §866 - קוד בחנות: האוהד ידוע, בלי שיוך
    const nm = x.customer ? U.esc(x.customer) : '<span class="yzu-note">בלי שם</span>';
    let h;
    if (x.buyer) h = fanLink(x.buyer) + (x.customer && x.customer !== x.buyer.name ? ` <span class="yzu-note">(בהזמנה: ${U.esc(x.customer)})</span>` : '') + btn('החלפה', `yzeSet('pick','${U.esc(x.key)}')`);
    else if (x.member && x.member.id) h = nm + ` <span class="yzu-note">זה ${U.esc(x.member.name)}?</span>` + btn('✓ זה הוא', `yzeBuyer('${U.esc(x.key)}','${U.esc(x.member.id)}')`, 1) + btn('אחר', `yzeSet('pick','${U.esc(x.key)}')`);
    else h = nm + (x.member && x.member.many ? ` <span class="yzu-note">${x.member.many} אוהדים בשם הזה</span>` : x.customer ? ' <span class="yzu-note">לא נמצא ברשומים</span>' : '') + opener(x) + btn(x.opener ? 'אחר' : 'בחירת אוהד', `yzeSet('pick','${U.esc(x.key)}')`);
    return h + picker(x);
  };
  // §808 - "למעלה - טבלה של כל רכישה לפי הזמן שלה: באיזה עסק, מה הסכום, שם הלקוח אם יש"
  const all = rows.flatMap(r => (r.list || []).map(x => Object.assign({ name: r.name }, x))).sort((x, y) => String(y.at).localeCompare(String(x.at)));
  const allBox = `<style>.yze-ct td,.yze-ct th{padding-top:5px!important;padding-bottom:5px!important}</style><div class="yzu-box yzu-tw"><h3>כל הרכישות - ${f(all.length)}</h3>${all.length ? `<table class="yze-ct"><tr><th>מתי</th><th>עסק</th><th class="n">סכום</th><th>לקוח</th></tr>
    ${all.slice(0, 300).map(x => `<tr><td>${dt(x.at)}</td><td><b>${short(x.name)}</b></td><td class="n"><b>${amt(x.amount)}</b>${codeTag(x)}</td><td>${who(x)}</td></tr>`).join('')}</table>`
      : '<p class="yzu-note">עוד אין רכישות ברשימה.</p>'}
    <p class="yzu-note">ברשימה: חנויות שמחוברות במייל (כל התראה = רכישה) וחנויות עם מפתח (מההזמנות באתר - תאריך, סכום ושם החיוב). "זה הוא?" = יש אוהד בדיוק בשם שבהזמנה - מאשרים, או בוחרים אוהד אחר. אחרי אישור - לחיצה על השם פותחת את כרטיס האוהד.</p></div>`;
  // לפי חנות - לחיצה על שורה פותחת את הרכישות שלה לפי תאריך (§808)
  const lastOf = r => (r.list || []).map(x => x.at).filter(Boolean).sort().pop() || (r.conn === 'mail' ? r.last : null);
  const tot = rows.reduce((a2, r) => a2 + (r.orders || 0), 0), totM = rows.reduce((a2, r) => a2 + (r.revenue || 0), 0);
  const tr = rows.map(r => {
    const L = (r.list || []).slice().sort((x, y) => String(y.at).localeCompare(String(x.at))), open = S.cOpen === r.id && L.length;
    const head = `<tr${L.length ? ` style="cursor:pointer" onclick="yzeSet('cOpen','${open ? '' : r.id}')"` : ''}><td>${L.length ? (open ? '▾ ' : '◂ ') : ''}<b>${U.esc(r.name)}</b><div class="yzu-note">${U.esc(PLAT_L[r.platform] || r.platform || '')}${r.conn ? ' · ' + (CONN_L[r.conn] || r.conn) : ''}</div>${(r.codes || []).length > 1 ? `<div class="yzu-note">${r.codes.map(c => U.esc(c.code) + ': ' + f(c.usage)).join(' · ')}</div>` : ''}${r.err ? `<div class="yzu-note">⚠️ ${U.esc(r.err)}</div>` : ''}</td>
      <td class="n"><b>${r.orders == null ? '-' : f(r.orders)}</b></td>
      <td class="n">${r.revenue == null ? `<span class="yzu-note">${U.esc(r.amountErr || 'הסכום לא נקרא')}</span>` : f(Math.round(r.revenue)) + ' ₪'}${r.noAmount ? `<div class="yzu-note">${f(r.noAmount)} בלי סכום</div>` : ''}</td>
      <td>${dt(lastOf(r))}</td></tr>`;
    const sub = open ? L.map(x => `<tr style="background:var(--yzu-soft,#FAFAF5)"><td style="padding-inline-start:22px">${dt(x.at)}</td><td class="n">1</td><td class="n">${amt(x.amount)}${codeTag(x)}</td><td>${who(x)}</td></tr>`).join('') : '';
    return head + sub;
  }).join('');
  const sumBox = `<div class="yzu-box yzu-tw"><h3>לפי חנות - ${f(tot)} מימושים · ${f(Math.round(totM))} ₪</h3>
    <table class="yze-ct"><tr><th>חנות</th><th class="n">מימושים</th><th class="n">סכום</th><th>מימוש אחרון / לקוח</th></tr>${tr}</table>
    <p class="yzu-note">לחיצה על חנות פותחת את הרכישות שלה לפי תאריך. מפתח ואפליקציה - נבדק עכשיו מול האתר. מייל - כל התראה שהגיעה לכתובת האישית של החנות = מימוש אחד.${RED.data.unmatched ? ` · ${f(RED.data.unmatched)} מיילים הגיעו לכתובת שלא שייכת לחנות.` : ''}</p></div>`;
  return h2 + allBox + sumBox;
}
// §823 - הכרטיס של ההטבה = בדיוק מה שבעל העסק רואה (אותה קריאה לוורקר, /biz-carousel-stats כמנהל). פעם אחת לכל טעינה
const CAR = {};
function benCard(b) {
  if (!U.C.api || !window.YZBizCarousel) return '';
  const st = CAR[b.id];
  if (!st) {
    CAR[b.id] = { loading: true };
    U.C.api('/biz-carousel-stats', { admin: true, bizId: b.biz[0] })
      .then(r => { CAR[b.id] = r && r.ok ? { items: (r.items || []).filter(x => x.kind === 'ben' && x.start === b.start) } : { err: (r && r.error) || 'שגיאה' }; })
      .catch(e => { CAR[b.id] = { err: e.message }; }).then(() => U.C.rerender());
    return '<p class="yzu-note">טוען את הנתונים של ההטבה…</p>';
  }
  if (st.loading) return '<p class="yzu-note">טוען את הנתונים של ההטבה…</p>';
  if (st.err) return `<div class="yzu-how">⚠️ הנתונים לא נטענו: ${U.esc(st.err)}</div>`;
  if (!st.items.length) return '<p class="yzu-note">אין עדיין נתונים להטבה הזו.</p>';
  return window.YZBizCarousel.adminHtml(st.items) + (b.biz.length > 1 ? '<p class="yzu-note">"נכנסו מההטבה לכרטיס" - של ' + U.esc(bizName(b.biz[0])) + '. שאר העסקים - בטבלה למטה.</p>' : '');
}
// §836 - קנייה בחנות בקוד אישי: כל המימושים של ההטבה, חי (/store-admin, מנהל). פעם אחת לכל טעינה
const STORE = {};
function benStore(b) {
  if (!b.store || !U.C.api) return null;
  if (!STORE[b.id]) {
    STORE[b.id] = { loading: true };
    U.C.api('/store-admin', { bizId: b.biz[0] })
      .then(r => { STORE[b.id] = r && r.ok ? { rows: (r.rows || []).filter(x => x.benStart === b.start), branches: ((r.links || [])[0] || {}).branches || [] } : { err: (r && r.error) || 'שגיאה' }; })
      .catch(e => { STORE[b.id] = { err: e.message || String(e) }; }).then(() => U.C.rerender());
  }
  return STORE[b.id];
}
const ilDay = x => new Date(x).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
function storeHtml(b, took) {
  const st = benStore(b);
  if (!st) return '';
  const box = h => `<div class="yzu-box yzu-tw"><h3>מימוש קוד בחנות</h3>${h}</div>`;
  if (st.err) return box(`<div class="yzu-how">⚠️ המימושים בחנות לא נטענו: ${U.esc(BEN_ERR[st.err] || st.err)}</div>`);
  if (st.loading) return box('<p class="yzu-note">טוען את המימושים בחנות…</p>');
  const R = st.rows, br = x => x.branch || 'בלי סניף', k = (l, v, sub) => `<div class="kp"><small>${l}</small><b>${v}</b><div class="dt">${sub || '&nbsp;'}</div></div>`;
  const names = [...new Set(st.branches.concat(R.map(br)))];
  return box(`<div class="yzu-kpis" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${k('לקחו קוד לחנות', f(took), 'ביקורים')}${k('מימשו בחנות', f(R.length), R.length ? f(new Set(R.map(x => x.memberId)).size) + ' אוהדים' : '')}
      ${names.map(n => k(U.esc(n), f(R.filter(x => br(x) === n).length), 'מימושים')).join('')}</div>
    ${R.length ? `<table><tr><th>מתי</th><th>אוהד</th><th>סניף</th></tr>${R.slice(0, 300).map(x => `<tr><td>${U.esc(new Date(x.at).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }))}</td><td>${x.memberId ? `<a href="#" onclick="event.preventDefault();window.openFanFullCard&&openFanFullCard('${U.esc(x.memberId)}')"><b>${U.esc(x.name || 'אוהד')}</b></a>` : U.esc(x.name)}</td><td>${U.esc(br(x))}</td></tr>`).join('')}</table>` : '<p class="yzu-note">עוד אין מימושים בחנות.</p>'}
    <p class="yzu-note">מימוש = עובד בחנות הזין את הקוד של האוהד ואושר. בלי סכום.</p>`);
}
const BEN_ERR = { no_key: 'המפתח של WooCommerce עוד לא נשמר בוורקר', not_admin: 'אין הרשאת מנהל', unknown_site: 'האתר לא מוגדר בוורקר', not_found: 'הקוד לא נמצא באתר של העסק' };
function benHtml() {
  const b = benCur(), st = benStatus(b), { a, z, T } = benSum(b), c = T.car.ben || {};
  const viewOk = a >= BENVIEW_FROM;
  const prod = Object.entries(c).filter(([k]) => k.startsWith('p:')).map(([k, v]) => [k.slice(2) || 'ללא קטגוריה', v]).sort((x, y) => y[1] - x[1]);
  const prodN = prod.reduce((s2, x) => s2 + x[1], 0) + (c.product || 0);
  const S2 = benSales(b), W = S2 && S2.data && S2.data.totals;
  const pill = { live: `<span class="yze-pill live">באוויר · עד ${U.short(b.end)}</span>`, past: '<span class="yze-pill">הסתיימה</span>', soon: `<span class="yze-pill">עולה ב-${U.short(b.start)}</span>` }[st];
  const chips = BENEFITS.map(x => `<button class="${x.id === b.id ? 'on' : ''}" onclick="yzeSet('ben','${x.id}')">${U.esc(x.title)} · ${U.short(x.start)}-${U.short(x.end)}</button>`).join('');
  // מכירות. §838 (רמי, 3.12: לרט לא מתחבר כרגע) - אתר שלא מחובר: עדכון ידני (manHtml), ועמודות הזמנות/מכירות רק כשיש מה להציג
  const offSite = !!(S2 && S2.off), noCols = offSite && !S2.data.days.length;
  let sales = '';
  if (b.coupon && !offSite) {
    const err = S2 && S2.err, ld = !S2 || S2.loading;
    const k = (l, v, sub, hl) => `<div class="kp${hl ? ' hl' : ''}"><small>${l}</small><b>${v}</b><div class="dt">${sub || '&nbsp;'}</div></div>`;
    sales = err ? `<div class="yzu-how">⚠️ המכירות לא נטענו: ${U.esc(BEN_ERR[err] || err)}</div>`
      : ld ? '<p class="yzu-note">טוען את המכירות מהאתר של העסק…</p>'
      : `<div class="yzu-kpis" style="grid-template-columns:repeat(4,1fr)">${k('הזמנות בקוד', f(W.orders), c.coupon ? pc(W.orders, c.coupon) + ' ממי שלקחו קוד' : (S2.data.notYet ? 'ההטבה עוד לא עלתה' : ''), 1)}
          ${k('מכירות לעסק', f(Math.round(W.revenue)) + ' ₪', 'אחרי ההנחות', 1)}${k('פריטים', f(W.items), W.orders ? (W.items / W.orders).toFixed(1) + ' להזמנה' : '')}
          ${k('ממוצע להזמנה', f(Math.round(W.avg)) + ' ₪', W.discount ? 'הנחה שניתנה: ' + f(Math.round(W.discount)) + ' ₪' : '')}</div>
        ${W.orders && W.discount ? `<p class="yzu-note">על כל 1 ₪ הנחה - ${(W.revenue / W.discount).toFixed(1)} ₪ מכירות לעסק.</p>` : ''}
        ${S2.data.coupon ? `<p class="yzu-note">הקוד באתר: ${f(S2.data.coupon.usage)} שימושים מאז ומעולם${S2.data.coupon.expires ? ' · פג ב-' + U.short(String(S2.data.coupon.expires).slice(0, 10)) : ' · ⚠️ בלי תאריך תפוגה'}${S2.data.coupon.individual ? ' · ⚠️ לא מצטבר עם קודים אחרים' : ''}.</p>` : ''}`;
  }
  // העסקים שבהטבה - מה קרה בכרטיסים שלהם בתאריכי ההטבה
  const rows = b.biz.map(id => { const r = T.biz[id] || {}; return { id, car: T.carBiz['ben|' + id] || 0, imp: T.impBiz[id] || 0, o: r.o || 0, c2: (r.wa || 0) + (r.ph || 0), l: r.l || 0, r: r.r || 0, c: r.c || 0, h: r.h || 0 }; })
    .sort((x, y) => (y.car - x.car) || (y.o - x.o));
  const bizT = `<div class="yzu-box yzu-tw"><h3>${b.biz.length > 1 ? 'העסקים בהטבה' : 'העסק'} - בתאריכי ההטבה</h3><table><tr><th>עסק</th><th class="n">מהקרוסלה</th><th class="n">חשיפות</th><th class="n">פתיחות כרטיס</th><th class="n">וואטסאפ / חיוג</th><th class="n">קישורים</th><th class="n">"איך מממשים"</th><th class="n">העתיקו קוד</th><th class="n">לבבות</th></tr>
    ${rows.map(r => `<tr><td><b>${U.esc(bizName(r.id))}</b></td><td class="n"><b>${f(r.car)}</b></td><td class="n">${f(r.imp)}</td><td class="n">${f(r.o)}</td><td class="n">${f(r.c2)}</td><td class="n">${f(r.l)}</td><td class="n">${f(r.r)}</td><td class="n">${f(r.c)}</td><td class="n">${f(r.h)}</td></tr>`).join('')}</table>
    <p class="yzu-note">"מהקרוסלה" = לחיצות על העסק מתוך ההטבה. שאר העמודות - מכל מקום באפליקציה, באותם ימים.</p></div>`;
  // כל שאר הפעולות שנמדדו בתיבה (לייק, שיתוף, לשוניות בחנות וכו')
  const KN = { view: 1, open: 1, readEnd: 1, bizClick: 1, coupon: 1, copy: 1, site: 1, siteBtn: 1, product: 1, storeCode: 1 };   // §784 - siteBtn = שורת האתר מתחת לקוד (§776)
  const NM = { siteCopy: 'עברו לאתר עם הקוד מועתק (מ-19.11)', shopTab: 'החליפו לשונית בחנות', like: 'לב', shareFan: 'שיתפו', unlike: 'הורידו לב', instagram: 'אינסטגרם', bizSignup: 'הרשמת עסק' };
  const other = Object.entries(c).filter(([k2]) => !KN[k2] && !k2.startsWith('p:'));
  const prodBox = b.coupon ? `<div class="yzu-box"><h3>מה עניין בחנות - ${f(prodN)} לחיצות על מוצרים</h3>${prod.length ? prod.map(([nm, v]) => U.hb(U.esc(nm), v, prod[0][1])).join('') : '<p class="yzu-note">אין עדיין</p>'}
      ${other.length ? `<p class="yzu-note">${other.map(([k2, v]) => `${U.esc(NM[k2] || k2)}: ${f(v)}`).join(' · ')}</p>` : ''}</div>` : (other.length ? `<div class="yzu-box"><h3>עוד פעולות בתיבה</h3><p class="yzu-note">${other.map(([k2, v]) => `${U.esc(NM[k2] || k2)}: ${f(v)}`).join(' · ')}</p></div>` : '');
  // לפי יום
  const sRows = (benStore(b) || {}).rows, sDay = {}; (sRows || []).forEach(x => { const q = ilDay(x.at); sDay[q] = (sDay[q] || 0) + 1; });
  const noW = !(S2 && S2.data);   // האתר לא מחובר / לא נטען = "-", לא 0
  const wDay = {}; ((S2 && S2.data && S2.data.days) || []).forEach(x => { wDay[x.d] = x; });
  const days = a <= z ? U.dayList(a, z) : [];
  const dayT = days.length ? `<div class="yzu-box yzu-tw"><h3>לפי יום</h3><p class="yzu-note">ביקורים בכל יום (אוהד שחזר ביום אחר נספר שוב באותו יום).</p><table><tr><th>יום</th>${viewOk ? '<th class="n">ראו</th>' : ''}<th class="n">פתחו</th>${b.coupon ? '<th class="n">לקחו קוד</th><th class="n">עברו לאתר</th>' + (noCols ? '' : '<th class="n">הזמנות</th><th class="n">מכירות</th>') + (b.store ? '<th class="n">קוד לחנות</th><th class="n">מימשו בחנות</th>' : '') : '<th class="n">לחצו על עסק</th>'}</tr>
    ${days.slice().reverse().map(k2 => { const d = E.days[k2], cb = (d && d.car && d.car.ben) || {}, w = wDay[k2] || {};
      const site = (cb.site || 0) + (cb.siteBtn || 0) + Object.entries(cb).filter(([q]) => q.startsWith('p:') || q === 'product').reduce((s2, [, v]) => s2 + v, 0);
      return `<tr><td>${U.short(k2)}${d ? '' : ' ⚠️'}</td>${viewOk ? `<td class="n">${f(cb.view || 0)}</td>` : ''}<td class="n">${f(cb.open || 0)}</td>${b.coupon ? `<td class="n">${f(cb.coupon || 0)}</td><td class="n">${f(site)}</td>${noCols ? '' : `<td class="n"><b>${noW ? '-' : f(w.o || 0)}</b></td><td class="n">${noW ? '-' : f(Math.round(w.r || 0)) + ' ₪'}</td>`}${b.store ? `<td class="n">${f(cb.storeCode || 0)}</td><td class="n"><b>${sRows ? f(sDay[k2] || 0) : '-'}</b></td>` : ''}` : `<td class="n">${f(cb.bizClick || 0)}</td>`}</tr>`; }).join('')}</table></div>` : '';
  // §823 (רמי, 1.12: "תמיד מראים את אותם הנתונים לנו ולבעל העסק") - למעלה הכרטיס של בעל העסק, אחד לאחד.
  // המשפך הישן (ביקורים) הוסר; מתחת - פירוט נוסף שרק אצלנו (מכירות מהאתר, מוצרים, עסקים, לפי יום)
  return `<h2>הטבות בלעדיות</h2><p class="yzu-def">כל הטבה בתאריכים שלה - בלי קשר לתקופה שנבחרה למעלה. הכרטיס למעלה - בדיוק מה שבעל העסק רואה: המספר הגדול = אוהדים שונים, מתחתיו = לחיצות. בלי מנהלים ובלי בעל העסק.</p>
    <div class="yzu-pbar yze-bens">${chips}</div>
    <div class="yze-bhead"><b>${U.esc(b.title)}</b> ${pill}<div class="yzu-note">${U.esc(b.sub || '')} · ${U.short(b.start)}-${U.short(b.end)}</div></div>
    ${benCard(b)}
    ${storeHtml(b, c.storeCode || 0)}
    ${offSite ? manHtml(b, S2.data) : ''}
    ${b.coupon && !offSite ? `<div class="yzu-box"><h3>${b.store ? 'מימוש קוד הקופון באתר - ' + U.esc(b.coupon.code) : 'עוד מהאתר של העסק - עכשיו'}</h3>${sales}${noW ? '' : '<p class="yzu-note">נקרא עכשיו מהאתר (בכרטיס - מתעדכן כמה פעמים ביום). כולל מי שקיבל את הקוד מחבר ולא דרך האפליקציה.</p>'}</div>` : ''}
    <div class="yzu-cols">${prodBox || ''}</div>
    ${bizT}${dayT}`;
}

function css() { return `<style>.yze-sort{cursor:pointer;color:inherit;text-decoration:none}.yze-sort.on{color:var(--yzu-ink);font-weight:800;text-decoration:underline}.yze-bens{flex-wrap:wrap;margin-bottom:10px}.yze-bhead{margin-bottom:12px}.yze-bhead > b{font-size:17px}.yze-pill{display:inline-block;margin-inline-start:6px;background:var(--yzu-acc-soft);border:1px solid var(--yzu-acc-line);border-radius:999px;padding:2px 9px;font-size:12px;font-weight:700}.yze-pill.live{background:var(--yzu-ok-soft);border-color:#BFE5CC;color:var(--yzu-ok)}.yze-fun{display:flex;flex-direction:column;gap:7px}.yze-fs{display:grid;grid-template-columns:220px 1fr 120px;gap:12px;align-items:center;border:1px solid var(--yzu-line);border-radius:12px;padding:8px 12px;background:#fff}.yze-fs .l{font-weight:700;font-size:13.5px}.yze-fs .l small{display:block;font-weight:500;color:var(--yzu-muted);font-size:11.5px}.yze-fs .src{font-size:10.5px;font-weight:800;border-radius:6px;padding:1px 6px;margin-inline-start:6px;background:var(--yzu-gray);color:var(--yzu-muted)}.yze-fs.wc{border-color:var(--yzu-acc);background:var(--yzu-acc-soft)}.yze-fs.wc .src{background:#EDE7F6;color:#5B3E96}.yze-fs .v{text-align:left;font-weight:900;font-size:16px}.yze-fs .v small{display:block;font-weight:600;font-size:11px;color:var(--yzu-muted)}@media (max-width:720px){.yze-fs{grid-template-columns:1fr}}</style>`; }
