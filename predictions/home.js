// הניחוש הצהוב במסך הבית. נטען בעצלתיים מ-home.html אחרי שרשומת החבר נקראה.
// הליגה כבויה, או בודקים בלבד והאוהד לא ברשימה: שום דבר לא מוצג, והקוד הגדול (fan.js) לא יורד בכלל.
import * as F0 from 'https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js';
import { makeApi } from './api.js?v=919';
import { netF } from './net.js?v=919';

const ASSETS = new URL('./', import.meta.url).pathname;
const VER = new URL(import.meta.url).searchParams.get('v') || ''; // §1027 צילום מגרסה קודמת לא מוצג
const H_KEY = 'yz_pred_h', LINK = 'hb_pred_link', YL_KEY = 'yz_pred_yl';

// הקישור שחיכה (home.html שומר אותו בראש הדף). נקרא פעם אחת
function takeLink() {
  let q = null;
  try {
    q = JSON.parse(sessionStorage.getItem(LINK) || 'null') || JSON.parse(localStorage.getItem(LINK) || 'null');
    sessionStorage.removeItem(LINK); localStorage.removeItem(LINK);
  } catch { q = null; }
  return q && (q.league || q.pred) && Date.now() - (q.at || 0) < 30 * 864e5 ? q : null;
}

// כשקישור הבדיקה לא עבד והליגה לא נטענה: נשאר עד לחיצה, כדי שלא יפספסו
function notice(text) {
  const el = document.createElement('button'); el.type = 'button'; el.setAttribute('role', 'alert'); el.textContent = `${text}  ✕`; el.onclick = () => el.remove();
  el.style.cssText = 'position:fixed;bottom:calc(24px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:9999;max-width:88vw;padding:13px 18px;border-radius:14px;background:#0A2A66;color:#fff;font-size:15px;font-weight:600;font-family:inherit;border:0;text-align:center;direction:rtl';
  document.body.append(el);
}
const isTesterCode = (q) => /^0/.test(q?.league || ''); // קודי ליגות אף פעם לא מתחילים ב-0
// §881 - מציץ בקישור בלי לצרוך אותו (הצטרפות כבודק לפני שמחליטים איזה כרטיס להציג)
function peekLink() {
  try { const q = JSON.parse(sessionStorage.getItem(LINK) || 'null') || JSON.parse(localStorage.getItem(LINK) || 'null'); return q && Date.now() - (q.at || 0) < 30 * 864e5 ? q : null; } catch { return null; }
}

// §897 - חימום: home.html קורא לזה מיד כשהכניסה מוכנה, במקביל לקריאת רשומת החבר (שלוקחת שניות בטלפון).
// ההגדרות, רשימת הבודקים והקוד של שני המשחקים כבר בדרך כש-start נקרא
let W = null, F = null;
// §919 - כל הקריאות והשמירות של הליגה עם דרך חלופית כשה-SDK נתקע (net.js)
const useNet = (db, auth, rest) => (F ||= netF(F0, { db, getIdToken: rest?.token || (() => auth.currentUser?.getIdToken()), base: rest?.base }));
// רשומת החבר בדרך הישירה, כשהקריאה של דף הבית מאחרת
export async function memberDoc({ db, auth, uid }) { useNet(db, auth); const s = await F.getDoc(F.doc(db, 'members', uid)); if (!s.exists()) throw new Error('no member'); return s; }
export function warm({ db, auth, uid }) {
  useNet(db, auth);
  if (W?.uid === uid) return;
  const read = async (...p) => { const s = await F.getDoc(F.doc(db, ...p)); return s.exists() ? s.data() : null; };
  W = { uid, sp: read('settings', 'predictions').catch((e) => ({ __err: e })), quiz: read('settings', 'quiz'), tester: read('predTesters', uid).catch(() => null), yl: import('./yl.js?v=1085').catch(() => null), fan: import('./fan.js?v=1085').catch(() => null) };
  W.quiz.catch(() => {});
}

// §991 - צפיות בליגה דרך האירועים של דף הבית (window.logEvent: רק מהאתר החי, עם מזהה החבר).
// נטען בצד ולא ב-import רגיל: אם המדידה לא עולה, הליגה עובדת כרגיל
function newViews(mid) {
  let v = null, el = null, last = null, dead = false; const wait = []; // §1062: לחיצה לפני שהמדידה נטענה לא הולכת לאיבוד
  import('./views.js?v=1085').then(({ createViews }) => {
    if (dead) return;
    v = createViews({ mid, log: (t, x) => { if (!window.logEvent) throw new Error('no log'); window.logEvent(t, x); } });
    if (el) v.card(el); if (last) v.screen(...last); wait.splice(0).forEach((a) => v.mark(...a));
  }).catch((e) => console.warn('league views', e));
  return { mark: (...a) => { if (v) v.mark(...a); else if (wait.length < 20) wait.push(a); }, screen: (...a) => { last = a; v?.screen(...a); }, card: (n) => { el = n; v?.card(n); }, destroy() { dead = true; v?.destroy(); } };
}

let running = null;
export function start(args) {
  window._yzPredRetry = () => start(args); // קישור שנלחץ כשדף הבית כבר פתוח והליגה עוד לא מוצגת
  return running || (running = begin(args).finally(() => { running = null; const sh = window._yzYLShell; if (sh?.isOpen() && !sh.failed) sh.close(); }));
}

async function begin({ db, auth, uid, member, hosts, card, rest }) {
  useNet(db, auth, rest);
  const api = makeApi({ hosts, path: '/pred/league', getIdToken: () => auth.currentUser?.getIdToken() });
  const off = () => { window._yzPredWait?.done(); card.hidden = true; try { localStorage.removeItem(H_KEY); localStorage.removeItem(YL_KEY); localStorage.removeItem('yz_yl_snap'); } catch { /* אין אחסון */ } };
  const read = async (...p) => { const s = await F.getDoc(F.doc(db, ...p)); return s.exists() ? s.data() : null; };
  // §874 Yellow League: חידון המכביסטים פתוחה לאוהד הזה = הכרטיס המשותף (yl.js). אחרת - הניחוש הצהוב בדיוק כמו קודם
  // §887 - טעינה במקביל: ההגדרות, רשימת הבודקים והקוד של Yellow League יוצאים יחד, ולא אחד אחרי השני (באייפון בפתיחה קרה עבר 12 שניות)
  const w = W?.uid === uid ? W : null; W = null; // §897 מה שהחימום כבר התחיל
  const pre = w || { sp: read('settings', 'predictions').catch((e) => ({ __err: e })), tester: read('predTesters', uid).catch(() => null), yl: import('./yl.js?v=1085').catch(() => null) };
  const qs = await quizFor(read, uid, api, member, pre);
  if (qs?.__err && window._yzPredWait?.fail()) return null; // §919: תקלה = מנסים שוב לבד, ולא הכרטיס הישן
  if (qs && !qs.__err) return beginYL({ db, auth, uid, member, hosts, card }, { api, read, off, qs, pre });
  try { localStorage.removeItem(YL_KEY); } catch { /* אין אחסון */ }
  let s;
  try { s = await read('settings', 'predictions'); } catch (e) { if (e.code === 'permission-denied') off(); else { console.warn('pred settings', e.code || e.message); if (!window._yzPredWait?.fail()) off(); } return null; }
  if (!s || s.enabled !== true) { off(); takeLink(); return null; }
  let link = null;
  let netErr = false;
  if (s.testersOnly && !(await read('predTesters', uid).catch((e) => { netErr = e.code !== 'permission-denied'; return null; }))) {
    if (netErr && window._yzPredWait?.fail()) return null; // אין קליטה ≠ לא בודק
    if (member.approved === false) { off(); return null; } // הקישור ממשיך לחכות לאישור החשבון
    link = takeLink();
    if (!isTesterCode(link)) { off(); return null; }
    try { await api({ action: 'testerJoin', code: link.league }); } catch (e) { off(); notice(e.message); return null; }
  }

  const { mountPredictions } = await import('./fan.js?v=1085');
  card.hidden = false;
  let live = null; const views = newViews(() => live?.mid()); // §991
  const pred = live = mountPredictions({ onView: views.screen, onMark: views.mark,
    card, F, db, uid, member, assets: ASSETS, termsUrl: ASSETS + 'terms.md?v=1047',
    api, hosts,
    // §910: נפל לכרטיס הגיבוי בגלל תקלה בקריאת המבחן - ההרשמה עדיין לשני המשחקים, ישר מול השרת
    quiz: qs?.__err ? (() => { const qa = makeApi({ hosts, path: '/quiz/league', getIdToken: () => auth.currentUser?.getIdToken() }); return { joined: () => false, join: (x) => qa({ action: 'join', nickname: x.nickname, terms: 'quiz-v1', parentOk: x.parentOk === true }), joinLeague: (x) => qa({ action: 'joinLeague', nickname: x.nickname, terms: 'quiz-v1', pushOptIn: x.pushOptIn === true, parentOk: x.parentOk === true }), openJoin: () => {}, termsUrl: ASSETS + 'quiz-terms.md?v=1085' }; })() : undefined,
  });
  const err = await pred.ready;
  if (err && window._yzPredWait?.fail()) { pred.destroy(); views.destroy(); return null; }
  window._yzPredWait?.done();
  if (!err) views.card(card);
  // בפעם הבאה המקום נשמר מראש, כדי שמסך הבית לא יקפוץ כשהכרטיס מגיע
  requestAnimationFrame(() => { const h = Math.round(card.getBoundingClientRect().height); if (h < 20) return off(); try { localStorage.setItem(H_KEY, String(h)); } catch { /* אין אחסון */ } });
  window._yzPred = pred;
  const q = link || takeLink();
  if (q) await pred.open(q);
  return pred;
}

// §874 - חידון המכביסטים: settings/quiz פתוח (ובמצב בודקים - האוהד ב-predTesters). כל כשל = null = הנתיב הקיים של הניחושים
async function quizFor(read, uid, api, member, pre) {
  try {
    const qs = await Promise.race([pre.quiz ? pre.quiz.catch(() => read('settings', 'quiz')) : read('settings', 'quiz'), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 15000))]); // §887: היה 6 שניות - בפתיחה קרה נפל לכרטיס הישן
    if (!qs || qs.enabled !== true || !qs.seasonId) return null;
    if (qs.testersOnly && !(await pre.tester)) {
      // §881 - בודק חדש שנכנס מקישור הבדיקה: מצטרף כבודק עכשיו ומקבל מיד את Yellow League, ולא את הכרטיס הישן של הניחושים
      const link = peekLink();
      if (!isTesterCode(link) || member?.approved === false) return null;
      await api({ action: 'testerJoin', code: link.league });
      takeLink();
    }
    return qs;
  } catch { return { __err: true }; } // §910: תקלה/איטיות ≠ מבחן כבוי - ההרשמה בכרטיס הגיבוי עדיין לשני המשחקים
}
// Yellow League: הכרטיס המשותף במקום הכרטיס של הניחושים. הניחוש הצהוב עולה מוסתרת (yl:true), והמסכים שלה נשארים אותם מסכים
async function beginYL({ db, auth, uid, member, hosts, card }, { api, read, off, qs, pre }) {
  const fail = () => window._yzPredWait?.fail();
  let s = null, predOn = false;
  try { s = await pre.sp; if (s?.__err) throw s.__err; predOn = !!s && s.enabled === true && (!s.testersOnly || !!(await pre.tester) || !!(await read('predTesters', uid))); } catch { s = null; predOn = false; }
  if (!predOn && s?.enabled === true && member.approved !== false) { // קישור בדיקה של הניחוש הצהוב - כמו בנתיב הרגיל
    const link = takeLink();
    if (isTesterCode(link)) { try { await api({ action: 'testerJoin', code: link.league }); predOn = true; } catch (e) { notice(e.message); } }
  }
  const qapi = makeApi({ hosts, path: '/quiz/league', getIdToken: () => auth.currentUser?.getIdToken() });
  const [{ mountYellowLeague }, fan] = await Promise.all([pre.yl.then((m) => m || import('./yl.js?v=1085')), predOn ? (pre.fan || Promise.resolve(null)).then((m) => m || import('./fan.js?v=1085')) : null]);
  let yl = null, pred = null, pReady = null;
  const views = newViews(() => yl?.mid()); // §991
  if (predOn) {
    const hidden = document.createElement('div'); hidden.hidden = true; document.body.append(hidden);
    pred = fan.mountPredictions({ card: hidden, F, db, uid, member, assets: ASSETS, termsUrl: ASSETS + 'terms.md?v=1047', api, hosts, yl: true, onView: views.screen, onMark: views.mark, onChange: (w) => yl?.redraw(w),
      // §901 הצטרפות אחת לשני המשחקים + אחרי ניחוש: החידון שמחכה / הזמנה לחידון המכביסטים
      onSent: () => yl?.afterPred?.() || null, onHome: (m) => yl?.home?.(m), quiz: { joined: () => !yl?.quizApi || yl.quizApi.joined(), join: (x) => yl.quizApi.join(x), joinLeague: (x) => yl.quizApi.joinLeague(x), openJoin: () => yl?.quizApi?.openJoin(), prizes: () => yl?.quizApi?.prizes?.() || '', duo: () => yl?.quizApi?.duo?.() || null, pending: (id) => !!yl?.quizApi?.pending?.(id), asks: (id) => !!yl?.quizApi?.asks?.(id), play: (a, id) => yl?.quizApi?.play(a, id), get termsUrl() { return yl?.quizApi?.termsUrl; } } });
    pReady = pred.ready; // §889: במקביל לחידון המכביסטים, לא לפניו
  }
  card.hidden = false;
  const mountYL = () => mountYellowLeague({ card, F, db, uid, member, pred, api: qapi, settings: qs, home: s?.home, homeSeed: s?.homeSeed, homeTx: s?.homeTx, prizes: s?.prizes, assets: ASSETS, termsUrl: ASSETS + 'quiz-terms.md?v=1042', hosts, waitFor: pReady, onView: views.screen, onMark: views.mark });
  yl = mountYL();
  let err = await yl.ready;
  if (!err && pred && await pReady) { pred.destroy(); pred = null; pReady = null; yl.destroy(); yl = mountYL(); err = await yl.ready; } // הניחושים לא נטענו: חידון המכביסטים לבד
  if (err) { yl.destroy(); await new Promise((r) => setTimeout(r, 1500)); yl = mountYL(); err = await yl.ready; } // §887: ניסיון שקט אחד לפני "לנסות שוב"
  if (err) { yl.destroy(); pred?.destroy(); views.destroy(); if (!fail()) off(); return null; }
  window._yzPredWait?.done();
  views.card(card);
  // §896 - מדידה כשהדף ברקע נותנת 0, וזה מחק את הצילום והדגלים ('נטענת' בפתיחה הבאה). מודדים רק כשהדף גלוי
  const keep = () => { if (document.visibilityState === 'hidden') return; const h = Math.round(card.getBoundingClientRect().height); if (h < 20) return; try { localStorage.setItem(H_KEY, String(h)); localStorage.setItem(YL_KEY, '1'); } catch { /* אין אחסון */ } };
  requestAnimationFrame(keep);
  window._yzYL = yl;
  // §890 - צילום של הכרטיס לפתיחה הבאה (home.html מציג אותו מיד). מתעדכן גם כשיוצאים מהאפליקציה, כדי שיהיה המצב האחרון
  const snap = () => { try { const r = [...card.children].find((e) => e.shadowRoot)?.shadowRoot; const h = r?.innerHTML || ''; if (h.length > 200 && h.length < 400000) localStorage.setItem('yz_yl_snap', JSON.stringify({ u: uid, at: Date.now(), v: VER, h, h2: yl.nextCard() || undefined, hub: yl.hubShot() })); } catch { /* אחסון מלא/חסום */ } };
  requestAnimationFrame(() => { snap(); keep(); }); setTimeout(snap, 1500); setTimeout(snap, 6000); // §896 מיד, ושוב כשהנתונים התייצבו
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') snap(); });
  // §881 - קישור הבדיקה (קוד שמתחיל ב-0) נוחת על כרטיס Yellow League ולא נכנס לליגת הניחושים. הזמנה לליגת חברים - כן נפתחת
  // §895 pred=yl (פוש ההשקה): ישר למסך של Yellow League, גם כשהניחוש הצהוב לא פעיל
  if (pred) window._yzPred = pred;
  const q = takeLink();
  // §918: לחצו על הצילום לפני שהכרטיס היה מוכן - מסך הפתיחה כבר מוצג (home.html), והחי נפתח מעליו באותו מקום
  const sh = window._yzYLShell;
  if (sh?.isOpen()) {
    const { path, y } = await sh.release();
    if (q) sh.remove(true);
    else { try { await yl.act(path, y); await new Promise((r) => setTimeout(r, 150)); } finally { sh.remove(); } return pred || yl; }
  }
  if (q?.pred === 'yl' && !q.league) await yl.open(q.go); // §1049 go = 'quiz' / 'guess': ישר לאתגר שחסר
  else if (pred && q && !isTesterCode(q)) await pred.open(q);
  return pred || yl;
}
