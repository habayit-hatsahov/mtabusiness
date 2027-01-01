// §1081 (רמי, 1.1) גודל כרטיס הליגה בדף הבית, והעסקים בתוך הליגה: כל המספרים והמתגים במקום אחד.
// נשמר ב-settings/predictions.home (מרכז הניהול > הליגה > "דף הבית"). שדה חסר או לא תקין = ברירת המחדל שכאן. משותף ללקוח ולניהול.
// sizes כבוי = הכרטיס כמו לפני §1081. none / idle = כמה ביקורים הכרטיס גדול, hours = כמה שעות לפני הסגירה הוא חוזר לגדול
export const HOME_DEF = { sizes: false, none: 3, idle: 2, hours: 24, promo: true, promoBig: 3 };
export const HOME_LIM = { none: [1, 10], idle: [1, 10], hours: [6, 72], promoBig: [1, 10] };
export const cfgOf = (raw) => Object.fromEntries(Object.entries(HOME_DEF).map(([k, d]) => { const v = raw?.[k], l = HOME_LIM[k]; return [k, l ? (Number.isInteger(v) && v >= l[0] && v <= l[1] ? v : d) : typeof v === 'boolean' ? v : d]; }));

export const VISIT_MS = 30 * 60e3; // חזרה בתוך חצי שעה = אותו ביקור, כמו בשאר דף הבית

/* מה מצב האוהד. f = עובדות: pJ/qJ רשום, pTodo/qTodo פתוח ועוד לא הושלם, pFin/qFin הושלם, started התחיל אחד מהם, canJoin האתגר השני פתוח להרשמה,
   odd = מצב מיוחד (נשמר רק במכשיר, נגמר הזמן באמצע, נפסל) - הכרטיס הרגיל, שיודע להסביר אותו */
export function kindOf(f) {
  if (!f.pJ && !f.qJ) return 'none';
  if (f.odd) return 'keep';
  const left = (f.pTodo ? 1 : 0) + (f.qTodo ? 1 : 0);
  if (left === 2) return f.started ? 'keep' : 'idle';
  if (left === 1) return (f.pTodo ? f.qFin : f.pFin) ? 'one' : f.started ? 'keep' : 'idle';
  if (f.canJoin) return 'half';
  return 'shut'; // אין מה לעשות עכשיו: ננעל, בוטל, עוד לא נפתח, או שנשאר רק מה שכבר הושלם
}

/* ביקורים, במכשיר בלבד: { c: קבוצה|מחזור, n: ביקורים במחזור, t: ביקורים לפני שנרשם, at }. הביקור הנוכחי כלול במספר */
export function visitOf(st, key, t) {
  const same = !!st && t - st.at <= VISIT_MS, s = st || { n: 0, t: 0 };
  return { c: key, n: s.c === key ? s.n + (same ? 0 : 1) : 1, t: key.startsWith('none|') ? (s.t || 0) + (same && s.t ? 0 : 1) : s.t || 0, at: t };
}
/* גדול = כמו היום. v = visitOf */
export function bigNow(kind, v, cfg, near) {
  if (kind === 'none') return v.t <= cfg.none || v.n <= 1; // אחרי זה: ביקור אחד בכל מחזור חדש
  if (kind === 'idle') return near || v.n <= cfg.idle;
  if (kind === 'half') return v.n <= cfg.idle;
  return kind === 'one' || kind === 'keep';
}
