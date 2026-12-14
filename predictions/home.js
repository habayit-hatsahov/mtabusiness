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

export async function start({ db, auth, uid, member, hosts, card }) {
  const off = () => { card.hidden = true; card.style.minHeight = ''; try { localStorage.removeItem(H_KEY); } catch { /* אין אחסון */ } };
  const read = async (...p) => { const s = await F.getDoc(F.doc(db, ...p)); return s.exists() ? s.data() : null; };
  let s;
  try { s = await read('settings', 'predictions'); } catch (e) { off(); if (e.code !== 'permission-denied') console.warn('pred settings', e.code || e.message); return null; }
  if (!s || s.enabled !== true || (s.testersOnly && !(await read('predTesters', uid).catch(() => null)))) { off(); takeLink(); return null; }

  const { mountPredictions } = await import('./fan.js?v=857');
  card.hidden = false;
  const pred = mountPredictions({
    card, F, db, uid, member, assets: ASSETS, termsUrl: ASSETS + 'terms.md?v=857',
    api: makeApi({ hosts, path: '/pred/league', getIdToken: () => auth.currentUser?.getIdToken() }),
  });
  await pred.ready;
  // בפעם הבאה המקום נשמר מראש, כדי שמסך הבית לא יקפוץ כשהכרטיס מגיע
  requestAnimationFrame(() => { card.style.minHeight = ''; const h = Math.round(card.getBoundingClientRect().height); if (h < 20) return off(); try { localStorage.setItem(H_KEY, String(h)); } catch { /* אין אחסון */ } });
  window._yzPred = pred;
  const q = takeLink();
  if (q) await pred.open(q);
  return pred;
}
