// §1091 (רמי, 2.1: "הכרטיס קטן, תסתכל שהכל תואם למה שקורה בפועל"): ההדמיה ב"מה כתוב בכרטיס" היא הכרטיס האמיתי של דף הבית.
// אותו קוד שהאוהד מריץ (yl.js, mountYellowLeague), עם אוהד לדוגמה לכל מצב. המשחק, הטקסטים, הפרסים והגדרות הגודל - האמיתיים.
// שום קריאה או כתיבה למסד הנתונים מתוך ההדמיה: F ו-api כאן מקומיים, והכרטיס לא לחיץ.
import { quizLockAt } from '../quiz/engine.mjs';
const H = 36e5, D = 24 * H, iso = (t) => new Date(t).toISOString(), UID = '_preview', LS = `yz_quiz_${UID}_`;
const SMALL = { joinS: 1, idleS: 1 };
export const CAP = { join: 'הכרטיס הגדול, למי שלא נרשם', joinS: 'השורה, למי שלא נרשם', idle: 'הכרטיס הגדול, למי שנרשם ועוד לא שיחק', idleS: 'השורה, למי שנרשם ועוד לא שיחק', leftQ: 'למי ששלח ניחוש ועוד לא שיחק בחידון', leftP: 'למי ששיחק בחידון ועוד לא ניחש', done: 'למי שסיים ניחוש וחידון', lock: 'אחרי שהמשחק התחיל, למי שניחש' };
/** הרגע שבו המצב הזה קורה: עכשיו אם הוא אפשרי עכשיו, אחרת 3 ימים לפני המשחק. אחרי הנעילה: 10 דקות מתחילת המשחק */
export function momentOf(k, kick, now) {
  if (k === 'lock') return kick + 10 * 6e4;
  const shut = Date.parse(quizLockAt(iso(kick))), far = SMALL[k] ? 3 * D : 1; // בשורה: רחוק מהסגירה, אחרת הכרטיס שוב גדול
  return now > kick - 6 * D && now < shut - far ? now : shut - 3 * D;
}
/** הנתונים של האוהד לדוגמה במצב k. txt = { homeTx, tease } של הרמה שעורכים, אחרי ירושה */
export function sampleOf(k, m, txt, now) {
  const kick = Date.parse(m.kickoff) || now + 3 * D, t = momentOf(k, kick, now), reg = k !== 'join' && k !== 'joinS', lock = k === 'lock', g = ['leftQ', 'done', 'lock'].includes(k), q = ['leftP', 'done', 'lock'].includes(k), id = m.id || 'demo';
  const match = { id, opponent: m.opponent, competition: m.competition || '', home: m.home !== false, stadium: m.stadium || null, kickoff: iso(kick), lockAt: iso(kick), status: lock ? 'locked' : 'open', ...txt };
  const P = { on: true, ready: true, joined: reg, profile: reg ? { nickname: 'אוהד' } : null, open: lock ? null : match, last: lock ? match : null, next: null, me: null, score: null, n: g ? 5 : 0, total: 5, qn: 5, bonusLeft: 0, guess: g ? '2:1' : '', lastGuess: lock ? '2:1' : '', lastPred: lock ? { x: 1 } : null, offline: false, unsaved: false };
  const quiz = { matchId: id, seasonId: 's', opponent: m.opponent, kickoff: iso(kick), lockAt: quizLockAt(iso(kick)), status: lock ? 'locked' : 'open' };
  return { t, match, P, quiz, reg, done: q, hc: { c: `${reg ? 'reg' : 'none'}|${id}`, n: SMALL[k] ? 99 : 0, t: SMALL[k] ? 99 : 0, at: t - D } };
}
// load() → המודול yl.js. info() → { contests, seasonPrize } האמיתיים
export function createPreview({ load, info, now }) {
  const host = document.createElement('div'); host.inert = true; host.style.cssText = 'pointer-events:none'; host.setAttribute('aria-hidden', 'true');
  let yl = null, cur = null, key = '', seq = 0, err = '', data = null, mod = null, want = null; // want = הטקסטים האחרונים, גם אם הכרטיס עוד נבנה
  const wipe = () => { try { Object.keys(localStorage).filter((x) => x.startsWith(LS)).forEach((x) => localStorage.removeItem(x)); } catch { /* בלי אחסון */ } };
  const stop = () => { try { yl?.destroy?.(); } catch { /* כבר נסגר */ } yl = null; };
  const put = () => { Object.assign(cur.match, { homeTx: null, tease: null }, want); yl.redraw?.(); };
  // הכרטיס מצויר ברוחב של טלפון ומוקטן למקום שיש, כדי ששבירת השורות תהיה כמו אצל האוהד
  const fit = (slot) => { const w = Math.min(Math.max(window.innerWidth, 320), 390) - 24, k = Math.min(1, slot.clientWidth / w || 1); host.style.width = `${w}px`; host.style.zoom = k; };
  async function build(k, m, txt, O) {
    const my = ++seq; err = '';
    try {
      mod ||= await load(); data ||= await Promise.resolve(info?.()).catch(() => null) || {}; if (my !== seq) return;
      const s = sampleOf(k, m, txt, now()), off = s.t - Date.now(), docs = { [`predMatches/${s.match.id}`]: s.match, [`quizProfiles/${UID}`]: s.reg ? { nickname: 'אוהד' } : null }; stop(); wipe(); cur = s;
      try { localStorage.setItem(LS + 'hc', JSON.stringify(s.hc)); } catch { /* בלי אחסון */ }
      const box = document.createElement('div'), F = { doc: (_, ...p) => p.join('/'), getDoc: async (p) => ({ exists: () => !!docs[p], id: p.split('/').pop(), data: () => docs[p] }), collection: (_, n) => n, where: () => 0, query: (c) => c, getDocs: async (c) => ({ docs: (c === 'quizzes' ? [{ ...s.quiz, id: s.quiz.matchId }] : c === 'quizContests' ? data.contests || [] : []).map((x) => ({ id: x.id, data: () => x })) }), updateDoc: async () => {}, setDoc: async () => {} };
      const one = mod.mountYellowLeague({ card: box, F, db: {}, uid: UID, member: { approved: true }, now: () => Date.now() + off, home: { ...(O.settings.home || {}), sizes: true, promo: false }, prizes: O.settings.prizes || null, settings: { seasonId: 's', enabled: true, ...(data.seasonPrize ? { seasonPrize: data.seasonPrize } : {}) },
        pred: { snap: () => s.P, go() {}, warmLeagues() {}, sheet() {}, roundPart: async () => null }, api: async () => ({ serverNow: iso(Date.now() + off), attempt: s.done ? { done: true } : null }) });
      yl = one; const e = await one.ready; if (my !== seq) { one.destroy?.(); return; } if (e) throw e; host.replaceChildren(box); put();
    } catch (e) { if (my !== seq) return; console.error('preview', e); err = 'ההדמיה לא נטענה. אפשר להמשיך לערוך ולשמור.'; key = ''; host.textContent = err; }
  }
  return {
    /** אחרי כל ציור של המסך: מחזיר את אותו כרטיס למקום, ובונה מחדש רק כשהמצב או המשחק התחלפו */
    show(slot, k, m, txt, O) { const id = JSON.stringify([k, m.id, m.opponent, m.kickoff, O.settings.prizes || 0, O.settings.home || 0]); want = txt; slot.replaceChildren(host); fit(slot); if (id !== key) { key = id; host.style.minHeight = '88px'; return build(k, m, txt, O).then(() => { host.style.minHeight = ''; }); } this.text(txt); return null; },
    text(txt) { want = txt; if (cur && yl) put(); },
    stop() { seq++; stop(); wipe(); key = ''; cur = null; data = null; host.replaceChildren(); },
  };
}
