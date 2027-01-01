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
/* §1082 (רמי: "להוריד לפחות אחד, שלכל מי שראה יהיו עוד 2 ביקורים או 1"): מי שראה את הכרטיס לפני שהגדלים הודלקו לא מתחיל מאפס.
   settings/predictions.homeSeed = { c: המחזור שבו נספר, u: "xxxxxxTC..." }: 6 תווים של גיבוב המזהה, T ביקורים בסך הכול, C ביקורים במחזור c. בלי מזהים ובלי שמות */
export function seedKey(uid) { let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of String(uid)) { const c = ch.charCodeAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); return ((a >>> 0) % 36 ** 6).toString(36).padStart(6, '0'); }
export function seedOf(raw, uid) {
  const u = typeof raw?.u === 'string' ? raw.u : '', k = seedKey(uid);
  for (let i = 0; i + 8 <= u.length; i += 8) if (u.startsWith(k, i)) return { c: raw.c, t: +u[i + 6] || 0, n: +u[i + 7] || 0 };
  return null;
}
/* מוסיף לביקורים שבמכשיר את מה שראו קודם. תמיד נשאר לפחות ביקור גדול אחד */
export const withSeed = (v, sd, cfg) => (sd ? { ...v, t: v.t + Math.min(sd.t, cfg.none - 1), n: v.c === `reg|${sd.c}` ? v.n + Math.min(sd.n, cfg.idle - 1) : v.n } : v);
/* גדול = כמו היום. v = visitOf */
export function bigNow(kind, v, cfg, near) {
  if (kind === 'none') return v.t <= cfg.none || v.n <= 1; // אחרי זה: ביקור אחד בכל מחזור חדש
  if (kind === 'idle') return near || v.n <= cfg.idle;
  if (kind === 'half') return v.n <= cfg.idle;
  return kind === 'one' || kind === 'keep';
}
