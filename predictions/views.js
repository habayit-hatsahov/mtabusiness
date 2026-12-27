// §991 - צפיות ב-Yellow League: מי ראה את הליגה, גם בלי לשחק. אותו כלל של חשיפות לעסקים (§418ה): חצי מהכרטיס / מסך פתוח, שנייה לפחות,
// פעם אחת לכל מסך, מחזור ויום בכל ביקור. נכתב כאירוע אחד: type 'league', blockId = המסך, channel = המשחק של המחזור (בלי משחק: 'none').
// ⚠️ 'league' חייב להיות ב-firestore.rules לפני שהקובץ הזה עולה, אחרת האירועים נדחים בשקט. מדידה שנכשלת לא עוצרת את הליגה.
export const DWELL_MS = 1000, TICK_MS = 500;
// מזהה של מסך בקוד → השם שנמדד. מסך שלא כאן (מעברים, עריכת שם, ניהול ליגה) לא נספר
export const SCREEN = {
  card: 'card', hub: 'hub', league: 'hub', predict: 'predict', ready: 'quiz', q: 'quiz', done: 'quiz', table: 'table', contests: 'table',
  reveal: 'results', results: 'results', round: 'results', mine: 'results', group: 'friends', glast: 'friends', join: 'join', signup: 'join', code: 'join',
};
const ilDay = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(t);

// mid() = המשחק של המחזור עכשיו. log(type, { blockId, channel }) = window.logEvent
export function createViews({ log, mid = () => null, store = globalThis.sessionStorage, doc = globalThis.document, now = () => Date.now(), IO = globalThis.IntersectionObserver }) {
  const mem = new Set(); let cur = null, timer = null, el = null, inView = false, tick = null, hits = 0, io = null;
  const safeMid = () => { try { return mid(); } catch { return null; } };
  const keyOf = (s, m) => `${s}|${String(m || safeMid() || 'none').slice(0, 50)}`;
  function seen(k) {
    const day = `yz_lv_${ilDay(now())}`; let a = [];
    try { a = JSON.parse(store.getItem(day) || '[]'); } catch { /* אין אחסון */ }
    return { has: mem.has(`${day}|${k}`) || a.includes(k), add() { mem.add(`${day}|${k}`); try { store.setItem(day, JSON.stringify([...a, k])); } catch { /* אין אחסון */ } } };
  }
  function mark(s, m) {
    const k = keyOf(s, m), v = seen(k); if (v.has) return;
    const [blockId, channel] = k.split('|');
    try { log('league', { blockId, channel }); v.add(); } catch { /* מדידה בלבד */ }
  }
  function arm() { clearTimeout(timer); if (cur && !doc.hidden) { const c = cur; timer = setTimeout(() => { if (cur === c && !doc.hidden) mark(c.s, c.m); }, DWELL_MS); } }
  // מסך של הליגה נפתח (id של המסך בקוד). null = כל המסכים נסגרו. m = משחק מסוים (סיכום / תוצאות)
  function screen(id, m) { const s = SCREEN[id]; cur = s ? { s, m } : null; arm(); }

  /* הכרטיס בדף הבית. IntersectionObserver לא יודע אם מסך אחר מכסה את הכרטיס, לכן בודקים גם מה באמת מצויר באמצע שלו */
  function uncovered() {
    const r = el.getBoundingClientRect(), H = doc.documentElement.clientHeight, a = Math.max(0, r.top), b = Math.min(H, r.bottom);
    if (b <= a) return false;
    const x = doc.elementFromPoint(r.left + r.width / 2, (a + b) / 2);
    return !!x && el.contains(x);
  }
  const stop = () => { clearInterval(tick); tick = null; hits = 0; };
  function watch() {
    stop(); if (!el || !inView || doc.hidden || seen(keyOf('card')).has) return;
    tick = setInterval(() => { hits = uncovered() ? hits + 1 : 0; if (hits > DWELL_MS / TICK_MS) { stop(); mark('card'); } }, TICK_MS); // גלוי ברצף שנייה
  }
  function card(node) {
    if (!IO || !node) return; io?.disconnect(); el = node;
    io = new IO((es) => { const v = es[es.length - 1].isIntersecting; if (v !== inView) { inView = v; watch(); } }, { threshold: 0.5 }); io.observe(node);
  }
  const onVis = () => { arm(); watch(); };
  doc.addEventListener('visibilitychange', onVis);
  // §1047 mark(k, m): סימון חד-פעמי שאינו מסך (pred_start / pred_done) - מתי התחיל ומתי סיים את הניחוש
  return { screen, card, mark, destroy() { clearTimeout(timer); stop(); io?.disconnect(); doc.removeEventListener('visibilitychange', onVis); } };
}
