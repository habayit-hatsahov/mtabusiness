// §1047 מתי מותר לשלוח תזכורת: 09:00-21:30 בשעון ישראל, ולא בשבת (רמי 27.12: "לא בשבת, עד צאת השבת").
// שבת = 40 דקות לפני השקיעה ביום שישי עד 45 דקות אחרי השקיעה בשבת. חישוב אסטרונומי, בלי שירות חיצוני. חגים לא מחושבים: משנים שעה ידנית.
const MIN = 60000, DAY = 86400000, TZ = 'Asia/Jerusalem', LAT = 31.95, LON = 34.9;
export const FROM_MIN = 9 * 60, TO_MIN = 21 * 60 + 30;
const F = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' });
const parts = (t) => Object.fromEntries(F.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
const rad = (d) => (d * Math.PI) / 180;

// השקיעה (UTC, ms) ביום הלועזי של ישראל. נוסחת NOAA, דיוק של כדקה-שתיים
export function sunset(year, month, day) {
  const utc0 = Date.UTC(year, month - 1, day), n = (utc0 - Date.UTC(year, 0, 1)) / DAY + 1, g = (2 * Math.PI / 365) * (n - 1 + 0.25);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(rad(90.833)) / (Math.cos(rad(LAT)) * Math.cos(dec)) - Math.tan(rad(LAT)) * Math.tan(dec)) * 180 / Math.PI;
  return utc0 + (720 - 4 * (LON - ha) - eq) * MIN;
}
// השבת של הרגע הזה: { from, to } אם t בתוכה, אחרת null
export function shabbatAt(t) {
  const p = parts(t), wd = p.weekday; if (wd !== 'Fri' && wd !== 'Sat') return null;
  const sun = (ms) => { const d = new Date(ms); return sunset(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
  const day = Date.UTC(+p.year, p.month - 1, +p.day), fri = wd === 'Fri' ? day : day - DAY;
  const from = sun(fri) - 40 * MIN, to = sun(fri + DAY) + 45 * MIN;
  return t >= from && t < to ? { from, to } : null;
}
export function quietReason(t) {
  if (shabbatAt(t)) return 'shabbat';
  const p = parts(t), m = p.hour * 60 + +p.minute;
  return m < FROM_MIN || m > TO_MIN ? 'night' : null;
}
export const allowed = (t) => !quietReason(t);

/* מזיז מועד לשעה מותרת. from = לא לפני (המשחק נפתח), first = מה שננעל ראשון.
   לילה: מקדימים לערב שלפני. שבת: אחרי צאת השבת אם נשארות לפחות שעתיים לנעילה, אחרת לפני כניסתה. אין אפשרות = null */
export function fitTime(at, { from = -Infinity, first }) {
  const why = quietReason(at), S = 5 * MIN, LIMIT = 4 * DAY / S;
  if (!why) return at >= from && at < first ? at : null;
  const scan = (dir) => { let t = dir > 0 ? Math.ceil(at / S) * S : Math.floor(at / S) * S; for (let i = 0; i < LIMIT; i++, t += dir * S) if (allowed(t)) return t; return null; };
  const next = scan(1), prev = scan(-1);
  const okNext = (gap) => next != null && next >= from && next <= first - gap, okPrev = prev != null && prev >= from;
  if (why === 'shabbat' && okNext(120 * MIN)) return next;
  if (okPrev) return prev;
  return okNext(30 * MIN) ? next : null;
}
