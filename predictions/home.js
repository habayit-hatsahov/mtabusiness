// ליגת הניחושים במסך הבית. נטען בעצלתיים מ-home.html אחרי שרשומת החבר נקראה.
// הליגה כבויה, או בודקים בלבד והאוהד לא ברשימה: שום דבר לא מוצג, והקוד הגדול (fan.js) לא יורד בכלל.
import * as F from 'https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js';
import { makeApi } from './api.js?v=857';

const ASSETS = new URL('./', import.meta.url).pathname;
const H_KEY = 'yz_pred_h', LINK = 'hb_pred_link';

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

let running = null;
export function start(args) {
  window._yzPredRetry = () => start(args); // קישור שנלחץ כשדף הבית כבר פתוח והליגה עוד לא מוצגת
  return running || (running = begin(args).finally(() => { running = null; }));
}

async function begin({ db, auth, uid, member, hosts, card }) {
  const api = makeApi({ hosts, path: '/pred/league', getIdToken: () => auth.currentUser?.getIdToken() });
  const off = () => { window._yzPredWait?.done(); card.hidden = true; try { localStorage.removeItem(H_KEY); } catch { /* אין אחסון */ } };
  const read = async (...p) => { const s = await F.getDoc(F.doc(db, ...p)); return s.exists() ? s.data() : null; };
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

  const { mountPredictions } = await import('./fan.js?v=871');
  card.hidden = false;
  const pred = mountPredictions({
    card, F, db, uid, member, assets: ASSETS, termsUrl: ASSETS + 'terms.md?v=871',
    api,
  });
  const err = await pred.ready;
  if (err && window._yzPredWait?.fail()) { pred.destroy(); return null; }
  window._yzPredWait?.done();
  // בפעם הבאה המקום נשמר מראש, כדי שמסך הבית לא יקפוץ כשהכרטיס מגיע
  requestAnimationFrame(() => { const h = Math.round(card.getBoundingClientRect().height); if (h < 20) return off(); try { localStorage.setItem(H_KEY, String(h)); } catch { /* אין אחסון */ } });
  window._yzPred = pred;
  const q = link || takeLink();
  if (q) await pred.open(q);
  return pred;
}
