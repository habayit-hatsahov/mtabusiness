// ── sections-policy.js — מי נמצא ב"עסקים נבחרים" ומי ב"חדש אצלנו", ולמה ───────────
// script קלאסי (לא module), נטען מוקדם — אותה קונבנציה בדיוק כמו hours.js,
// social-links.js, phone-check.js ו-categories.js. חושף window.HB_SECTIONS.
//
// למה זה קיים (2026-09-03, ר' docs/PROJECT_CONTEXT.md §414):
//   1. שני הסקשנים נשלטו עד היום ע"י שני דגלים ידניים על מסמך העסק — isFeatured/isNew
//      עם תאריך תפוגה. איש לא כיבה אותם: **28 עסקים "חדשים" מתוך 62 (45% מהאינדקס)**,
//      15 מהם אושרו לפני 16-19 יום, ו-13 שאושרו באמת ב-14 הימים האחרונים לא סומנו כלל.
//      כלומר מי שהסקשן קיים בשבילו — נעדר ממנו.
//   2. ⚠️ **הבעיה האמיתית אינה תחזוקה אלא הוגנוּת.** 62 עסקים מחכים לחשיפה, ולסקשן יש
//      10 מקומות. בלי תור מפורש, אותם עסקים תופסים אותם מקומות לנצח — נמדד: הנבחרים
//      מחזיקים 674 מתוך 988 הכניסות לכרטיסים באתר (68% מהתנועה).
//   3. §413 תיקן בדיוק את הסימפטום הזה בדף הנחיתה (9 מתוך 19 נבחרים לא הוצגו מעולם),
//      ו**הנוסחה שוכפלה שם בין שני קבצים ונפרדה**. הקובץ הזה הוא המסקנה: מקור-אמת אחד.
//
// המודל — הרכב הסקשן, לא רשימת שמות:
//   המנהל אינו בוחר "מי מוצג היום". הוא בוחר **מדיניות** (כמה מקומות, לכמה זמן, לפי
//   אילו כללים), והמדיניות מייצרת את הרשימה בכל תקופה מחדש. כך אף עסק לא נשכח, ואף
//   עסק לא נשאר בפנים לנצח.
//
//   "עסקים נבחרים" — 3 שכבות שמתחלקות ביניהן במקומות:
//     📌 עוגנים      — נבחרים ידנית, לא זזים. (settings/sectionAnchors, המנגנון הקיים)
//     🔄 סבב         — מהמאגר שסומן ⭐, כל אחד בתורו, סבב עגול מלא.
//     🎯 הזדמנות     — נבחר **אוטומטית** לפי קריטריונים. המנהל בוחר את הכללים, לא את השמות.
//
//   "חדש אצלנו" — **בלי תור ובלי תקופות.** מי שייך: מי שאושר בתוך `days` הימים
//   האחרונים. נכנס ברגע האישור, יוצא לבד. ועל זה שלושה כללי-תצוגה:
//     🔒 תקרה (maxShown) — לעולם לא יותר מזה על המדף
//     🔒 רצפה (minShown) — לעולם לא פחות; אם החלון דליל, משלימים מהבאים בתור
//     🔄 סבב יומי        — כשיש יותר בחלון מהתקרה, המוצגים מתחלפים כל יום
//   ⚠️ **הסבב חל רק על מנת-ההשקה.** מי שאושר באמת לאחרונה תופס את המקומות הראשונים
//   תמיד — "נכנס מיד" גובר על הסבב, תמיד.
//
// ⚠️ **הייתה כאן גרסה עם תור-חשיפה שהעביר את כל 62 העסקים דרך הסקשן, והמשתמש דחה
// אותה בצדק (2026-09-04):** עסק שהצטרף היום היה עלול לא להופיע היום, ועסק ותיק היה
// מופיע "כחדש" אחרי חודש. שני הדברים מכעיסים את בעל העסק, ושניהם גם פשוט לא נכונים.
// **החשיפה למסה עברה כולה לשכבת ההזדמנות של "נבחרים"** — שם המקום שלה.
//
// ⚠️ **שכבת ההזדמנות חייבת היסטוריה, ולכן היא חלק מהמנוע ולא תוספת עליו.** "מי מחכה
// הכי הרבה" ו"אל תבחר מי שהיה שבוע שעבר" אינם ניתנים לחישוב מתוך מסמך העסק — הם
// דורשים רישום של מי הוצג ומתי. ר' settings/sectionState למטה.

(function () {
  'use strict';

  var DAY_MS = 86400000;
  var FRESH_MS = 2 * DAY_MS;   // §662 — "טרי" ב"חדש אצלנו": אושר ב-48 השעות האחרונות

  // §589 — 🐛 **approvedAt מגיע בשלוש צורות, ו-new Date() מבין רק שתיים.** מרכז הניהול
  // ממיר ל-Date (toJsDate), אבל home.html מעביר את ה-Timestamp של Firestore כמו שהוא,
  // ומהמטמון המקומי הוא חוזר כ-{seconds, nanoseconds}. new Date(Timestamp) = NaN, ו-NaN
  // עובר את כל הבדיקות ("NaN < cut" הוא false) — כלומר **כל** 76 העסקים נכנסו לחלון,
  // והמדף הציג 12 שרירותיים במקום 11 שאושרו השבוע. מרכז הניהול הראה את הרשימה הנכונה,
  // ולכן איש לא ראה את הפער. null = אין תאריך תקין.
  function toMs(v) {
    if (v == null || v === '') return null;
    var t;
    if (typeof v.toMillis === 'function') t = v.toMillis();
    else if (typeof v === 'object' && !(v instanceof Date) && typeof v.seconds === 'number') t = v.seconds * 1000 + Math.floor((v.nanoseconds || 0) / 1e6);
    else t = new Date(v).getTime();
    return isFinite(t) ? t : null;
  }

  // ── מדיניות ברירת-מחדל ────────────────────────────────────────────────────────
  // enabled:false בכוונה — כל עוד המנהל לא הפעיל, שני הסקשנים מתנהגים **בדיוק** כמו
  // קודם (isFeatured/isNew הידניים). אין שינוי באתר החי ברגע שהקובץ נטען.
  var DEFAULT_POLICY = {
    featured: {
      enabled: false,
      size: 10,          // סך המקומות בסקשן
      anchors: 0,        // כמה מהם שמורים לעוגנים ידניים
      opportunity: 2,    // כמה מהם לשכבת ההזדמנות
      // סבב = size - anchors - opportunity   (נגזר תמיד, לא נשמר — כך אי אפשר לשמור סכום שגוי)
      periodDays: 7,     // כל כמה זמן הסבב מתחלף
      cooldown: 2,       // כמה תקופות עסק "נח" אחרי הזדמנות, לפני שיוכל לחזור
      criteria: ['neverShown', 'leastClicks']
    },
    'new': {
      enabled: false,
      days: 15,          // כמה ימים עסק נשאר "חדש" (החלטת המשתמש, 2026-09-04)
      maxShown: 12,      // 🔒 תקרה — לעולם לא יותר מזה על המדף. 0 = בלי תקרה.
      minShown: 6,       // 🔒 רצפה — לעולם לא פחות מזה. משלימים מהעסקים הבאים בתור.
      periodDays: 7,     // ⚠️ **רק לרישום ההיסטוריה.** אינו משפיע על מי מוצג — ר' buildNew.
      criteria: [],      // סינון בלבד
      // §594 — כמה עסקים מקטגוריה מסוימת יכולים להיות על המדף **באותו יום**. מי שמעבר
      // לזה לא נעלם: הם מתחלפים ביניהם כל יום (ר' limitCats). רמי: פיננסים ומשפט "לא
      // עסקים אטרקטיביים" - שיקבלו את התור, אבל לא במקביל, כדי לפנות מקום לאחרים.
      catCaps: { finance: 1 }   // §594ב - רמי הוריד מ-2 ל-1 (22.10)
    },
    startAt: null,       // ISO — מתי התקופה הראשונה של הסבב ב"נבחרים" מתחילה. null = מיד.

    // ── 🚀 יום ההשקה ─────────────────────────────────────────────────────────
    // 🔑 **"חדש" נמדד מרגע שהאוהד יכול היה לראות אותך, לא מרגע שאישרנו אותך.**
    // 62 העסקים אושרו לפני שבועות-חודשיים, אבל הפלטפורמה נפתחת לאוהדים רק עכשיו —
    // כלומר **אף אחד מהם לא נחשף לאף אוהד**. למדוד אותם מ-approvedAt היה מוציא את
    // כולם מ"חדש אצלנו" ביום הראשון, בזמן שלגולש הם כולם חדשים לחלוטין.
    // ולכן: עסק שאושר **לפני** התאריך הזה נספר כאילו אושר **בו**.
    // null = אין השקה מוגדרת, והמדידה היא מ-approvedAt בלבד (ההתנהגות הרגילה מכאן ואילך).
    launchAt: null
  };

  // ── הקריטריונים של שכבת ההזדמנות ──────────────────────────────────────────────
  // שני סוגים, ובכוונה מופרדים: **סינון** קובע מי בכלל מועמד, **דירוג** קובע מי ראשון
  // בתור. ערבוב של השניים לציון-משוקלל אחד היה עושה את הבחירה בלתי-ניתנת-להסבר, וזה
  // בדיוק מה שהמנהל צריך להסביר לבעל-עסק ששואל "למה הוא ולא אני".
  var CRITERIA = [
    // ── דירוג — מי ראשון בתור ────────────────────────────────────────────────────
    {
      key: 'neverShown', kind: 'order', label: 'מי שמעולם לא קיבל חשיפה',
      desc: 'עסקים שלא היו אף פעם בנבחרים נכנסים ראשונים. אחרי שכולם קיבלו תור, הקריטריון הזה כבר לא משפיע והבא בתור מכריע.',
      why: 'זה הקריטריון שמרוקן את המסה שנצברה. בלעדיו - מי שנכנס מוקדם ממשיך להיכנס.'
    },
    {
      key: 'longestWait', kind: 'order', label: 'מי שהכי הרבה זמן לא קיבל חשיפה',
      desc: 'לפי מתי היה בפעם האחרונה בנבחרים. מי שהיה לפני הכי הרבה זמן - ראשון.',
      why: 'ההמשך הטבעי של הקודם: אחרי סבב ראשון מלא, זה מה שממשיך לסובב את כולם בהוגנות.'
    },
    {
      key: 'leastClicks', kind: 'order', label: 'מי שקיבל הכי מעט כניסות לכרטיס',
      desc: 'לפי מונה הכניסות לכרטיס העסק (clicks). הנמוך ביותר - ראשון.',
      why: 'מכוון את החשיפה למי שבפועל לא נראה, ולא רק למי שלא סומן. נמדד: 3 עסקים עם 0 כניסות.'
    },
    // ⚠️ §418 — הקריטריון 'completeProfile' ("מי שהפרופיל שלו הכי מלא") **הוסר בבקשת
    // המשתמש.** מדיניות שנשמרה עם הקריטריון הזה תמשיך לעבוד: criterionByKey מחזיר
    // undefined והוא מסונן החוצה גם ברשימת-הדירוג וגם ברשימת-הסינון, כלומר הוא פשוט
    // מפסיק להשפיע — ולא מפיל את הבנייה. אין צורך במיגרציה של המסמך.
    {
      key: 'lovedButUnseen', kind: 'order', label: 'אהוב אבל לא נראה',
      desc: 'יחס לבבות לכניסות. עסק שהרבה ממי שכן ראה אותו אהב - אבל מעטים ראו.',
      why: 'הסימן החזק ביותר ל"זה יעבוד אם רק יראו אותו". מבוסס על התנהגות אוהדים, לא על הערכה.'
    },
    {
      key: 'manualPriority', kind: 'order', label: '⭑ עדיפות ידנית שקבעתי',
      desc: 'לפי דירוג 0-3 שאתה קובע בכרטיס העסק ("עדיפות חשיפה"). 3 = ראשון בתור, 0 = רגיל.',
      why: 'לא כל שיקול ניתן למדידה. עסק של חבר, מישהו מוכר ביציע, או עסק שפשוט מגיע לו - ' +
           'זה המקום להביע את זה **בלי לוותר על ההוגנות של כל השאר**. ⚠️ בניגוד לעיגון 📌, ' +
           'עדיפות אינה נועלת מקום: היא רק דוחפת קדימה בתור, והעסק עדיין מתחלף בבוא הזמן.',
      manual: true
    },
    {
      key: 'newestFirst', kind: 'order', label: 'הכי חדש באינדקס',
      desc: 'לפי תאריך האישור, החדש ביותר ראשון.',
      why: 'אם רוצים ששכבת ההזדמנות תשמש כקבלת-פנים ולא כפיצוי. ⚠️ מבטל בפועל את מטרת השכבה אם נבחר לבדו.'
    },
    // ── סינון — מי בכלל מועמד ────────────────────────────────────────────────────
    {
      key: 'onlyWithCover', kind: 'filter', label: 'רק עם תמונה מייצגת',
      desc: 'עסק בלי תמונה מייצגת לא ייכנס לשכבת ההזדמנות.',
      why: 'הכרטיס בשורה העליונה נשען על התמונה. בלעדיה הוא ריק ליד תשעה מלאים.',
      test: function (b) { return !!(b.coverPhoto || b.coverPhotoThumb); }
    },
    {
      key: 'onlyWithLogo', kind: 'filter', label: 'רק עם לוגו',
      desc: 'עסק בלי לוגו לא ייכנס לשכבת ההזדמנות.',
      why: 'משלים לקודם. ⚠️ שני הסינונים יחד מצמצמים את המאגר משמעותית - כדאי להסתכל בתצוגה המקדימה.',
      test: function (b) { return !!(b.logo || b.logoThumb); }
    },
    {
      key: 'onlyWithDiscount', kind: 'filter', label: 'רק עם הטבה מוגדרת',
      desc: 'רק עסקים שהגדירו הטבה בפועל בדשבורד שלהם.',
      why: 'החשיפה שווה יותר לאוהד כשיש מאחוריה הטבה, ושווה יותר לעסק כשהיא ממירה.',
      test: function (b) { return !!(b.hasDiscount || b.discountText); }
    },
    {
      key: 'onlyWithHours', kind: 'filter', label: 'רק עם שעות פעילות',
      desc: 'רק עסקים שמילאו שעות פעילות (מובנות או בטקסט חופשי שאושר).',
      why: 'סימן לפרופיל שתוחזק בפועל, ולא נזנח אחרי ההרשמה.',
      test: function (b) { return !!(b.hours || b.hoursOther || (b.hoursDays && b.hoursDays.length)); }
    },
    {
      key: 'excludeSubscribers', kind: 'filter', label: 'רק עסקים שאינם של מנויים',
      desc: 'מוציא עסקים של בעלי מנוי מהשכבה האוטומטית.',
      why: 'אם מנויים מקבלים חשיפה בדרכים אחרות, זה מפנה את שכבת ההזדמנות למי שאין לו אותן. ⚠️ נמדד: רק 5 מתוך 62 העסקים אינם של מנויים - סינון צר מאוד, כדאי להסתכל בתצוגה המקדימה לפני שמפעילים.',
      // ⚠️ **isSubscriber שמור כמחרוזת 'yes'/'no', לא כבוליאני.** `!b.isSubscriber` היה
      // מחזיר false על **שני** הערכים (שניהם truthy) ומרוקן את המאגר לגמרי — הרנס-הבדיקה
      // תפס את זה בפועל (0 מתוך 62 עברו). אותה מלכודת בדיוק כמו הדגלים ב-weekly_interest.
      test: function (b) { return b.isSubscriber !== true && b.isSubscriber !== 'yes'; }
    }
  ];

  function criterionByKey(k) {
    for (var i = 0; i < CRITERIA.length; i++) if (CRITERIA[i].key === k) return CRITERIA[i];
    return null;
  }

  // ── עזרי סדר יציב ─────────────────────────────────────────────────────────────
  // זהה בכוונה ל-home.html/§413: מיון לפי id לפני הערבוב, כי שאילתת Firestore בלי
  // orderBy אינה מבטיחה סדר יציב בין קריאות — וסבב שנשען על סדר-קלט משתנה אינו סבב.
  function seedFromString(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
    return h;
  }
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function stableShuffle(arr, seedStr) {
    var rand = mulberry32(seedFromString(seedStr));
    var a = arr.slice().sort(function (x, y) { return String(x.id).localeCompare(String(y.id)); });
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function rotate(arr, offset) {
    if (!arr.length) return arr.slice();
    var o = ((offset % arr.length) + arr.length) % arr.length;
    return arr.slice(o).concat(arr.slice(0, o));
  }

  // ── תקופות ────────────────────────────────────────────────────────────────────
  // מספר-התקופה נמדד מ-startAt (או מ-epoch אם לא נקבע), לפי השעון **המקומי** — כדי
  // שהחלפת-תקופה תקרה בחצות ולא בשלוש לפנות בוקר, כמו כל שאר המנגנונים היומיים באתר.
  function localDayIndex(ms) {
    return Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / DAY_MS);
  }
  function periodIndex(policy, sectionKey, nowMs) {
    var sec = policy[sectionKey] || {};
    var days = Math.max(1, sec.periodDays || 7);
    var today = localDayIndex(nowMs == null ? Date.now() : nowMs);
    var start = policy.startAt ? localDayIndex(new Date(policy.startAt).getTime()) : 0;
    return Math.floor((today - start) / days);
  }
  function periodRange(policy, sectionKey, idx) {
    var sec = policy[sectionKey] || {};
    var days = Math.max(1, sec.periodDays || 7);
    var start = policy.startAt ? localDayIndex(new Date(policy.startAt).getTime()) : 0;
    var dayNo = start + idx * days;
    // בונים תאריך מקומי מתוך מספר-היום המקומי, ולא new Date(dayNo*DAY_MS) — שהוא UTC
    // ולכן היה מזיז את גבול התקופה בשעתיים-שלוש בישראל.
    var probe = new Date(dayNo * DAY_MS);
    var from = new Date(probe.getTime() + probe.getTimezoneOffset() * 60000);
    var to = new Date(from.getTime() + days * DAY_MS - 1);
    return { from: from, to: to };
  }

  // ── היסטוריה ──────────────────────────────────────────────────────────────────
  // state.log = [{ s:'featured'|'new', p:periodIdx, from:ISO, to:ISO, ids:[bizId...] }, ...]
  // כאן רק **קריאה** ממנו; הכתיבה היא באחריות מרכז הניהול (הוא היחיד שמורשה לכתוב).
  function historyFor(state, sectionKey) {
    var log = (state && state.log) || [];
    var out = [];
    for (var i = 0; i < log.length; i++) if (log[i] && log[i].s === sectionKey) out.push(log[i]);
    out.sort(function (a, b) { return b.p - a.p; });
    return out;
  }
  // bizId → { count, lastPeriod }  לפי סקשן
  function exposureIndex(state, sectionKey) {
    var hist = historyFor(state, sectionKey), map = {};
    for (var i = 0; i < hist.length; i++) {
      var ids = hist[i].ids || [];
      for (var j = 0; j < ids.length; j++) {
        var e = map[ids[j]];
        if (!e) map[ids[j]] = { count: 1, lastPeriod: hist[i].p };
        else { e.count++; if (hist[i].p > e.lastPeriod) e.lastPeriod = hist[i].p; }
      }
    }
    return map;
  }
  // כל התקופות שעסק מסוים הופיע בהן — לכרטיס העסק במרכז הניהול
  function bizHistory(state, bizId) {
    var log = (state && state.log) || [], out = [];
    for (var i = 0; i < log.length; i++) {
      var ids = (log[i] && log[i].ids) || [];
      if (ids.indexOf(bizId) >= 0) {
        out.push({ section: log[i].s, period: log[i].p, from: log[i].from, to: log[i].to });
      }
    }
    out.sort(function (a, b) { return b.period - a.period; });
    return out;
  }

  // ── דירוג לפי הקריטריונים שנבחרו ──────────────────────────────────────────────
  // כל קריטריון-דירוג מחזיר מיקום (0 = ראשון). הציון הסופי = **סכום המיקומים**, לא
  // סכום ערכים מנורמלים: כך קריטריון עם סקאלה גדולה (clicks) אינו מבליע קריטריון עם
  // סקאלה קטנה (לבבות), וכל קריטריון שנבחר שוקל בדיוק כמו האחרים.
  function profileScore(b) {
    var s = 0;
    if (b.logo || b.logoThumb) s++;
    if (b.coverPhoto || b.coverPhotoThumb) s++;
    if (b.desc && String(b.desc).trim().length > 30) s++;
    if (b.hours || b.hoursOther || (b.hoursDays && b.hoursDays.length)) s++;
    if (b.hasDiscount || b.discountText) s++;
    if (b.tags && b.tags.length) s++;
    if (b.photos && b.photos.length) s++;
    return s;
  }
  // ערכים גבוהים = "ראוי יותר לחשיפה". כל הקריטריונים מדברים באותו כיוון, כך שאי אפשר
  // להתבלבל בסימן כשמוסיפים קריטריון חדש.
  // §854 - מספר הלבבות: אותו כלל של הדף (home.html likeCountOf / admin-dashboard bizLikeCount, דרך
  // window.likeCountOf). בלי - likedBy אם עוד קיים, אחרת המונה הציבורי likesCount.
  function likeCount(b) {
    if (typeof window !== 'undefined' && typeof window.likeCountOf === 'function') return Number(window.likeCountOf(b)) || 0;
    if (Array.isArray(b.likedBy)) return b.likedBy.length;
    return typeof b.likesCount === 'number' ? b.likesCount : 0;
  }
  function metricFor(key, b, exp) {
    var e = exp[b.id];
    if (key === 'neverShown') return e ? 0 : 1;
    if (key === 'longestWait') return e ? -e.lastPeriod : Number.MAX_SAFE_INTEGER;
    if (key === 'leastClicks') return -(Number(b.clicks) || 0);
    if (key === 'completeProfile') return profileScore(b);
    if (key === 'lovedButUnseen') return (likeCount(b) + 1) / ((Number(b.clicks) || 0) + 3);
    if (key === 'newestFirst') return toMs(b.approvedAt) || 0;
    // ⚠️ נשמר כמספר על מסמך העסק (0-3). `Number(undefined) || 0` מכסה גם עסקים ישנים
    // שאין להם את השדה בכלל — הם פשוט 0, כלומר "רגיל".
    if (key === 'manualPriority') return Math.max(0, Math.min(3, Number(b.exposurePriority) || 0));
    return 0;
  }
  function rankCandidates(list, keys, exp) {
    var orderKeys = [];
    for (var i = 0; i < keys.length; i++) {
      var c = criterionByKey(keys[i]);
      if (c && c.kind === 'order') orderKeys.push(keys[i]);
    }
    // בלי קריטריון-דירוג נבחר, "מי מחכה הכי הרבה" הוא ברירת-המחדל — לא סדר שרירותי.
    if (!orderKeys.length) orderKeys = ['neverShown', 'longestWait'];

    var rankSum = {};
    orderKeys.forEach(function (key) {
      var sorted = list.slice().sort(function (a, b) {
        var d = metricFor(key, b, exp) - metricFor(key, a, exp);
        return d !== 0 ? d : String(a.id).localeCompare(String(b.id));
      });
      sorted.forEach(function (b, r) { rankSum[b.id] = (rankSum[b.id] || 0) + r; });
    });
    return list.slice().sort(function (a, b) {
      var d = (rankSum[a.id] || 0) - (rankSum[b.id] || 0);
      return d !== 0 ? d : String(a.id).localeCompare(String(b.id));
    });
  }

  // ── "האם מסומן ⭐/✨ ידנית" — הנוסחה של home.html, מקור-אמת אחד ────────────────
  // ⚠️ §413 תיקן את הפיצול הזה בין home.html ל-welcome.html. מכאן והלאה — כאן בלבד.
  function isFlaggedFeatured(b, nowMs) {
    var now = nowMs == null ? Date.now() : nowMs;
    return !!(b.isFeatured && (!b.featuredUntil || now < new Date(b.featuredUntil).getTime()));
  }
  function isFlaggedNew(b, nowMs) {
    var now = nowMs == null ? Date.now() : nowMs;
    return !!(b.isNew && b.newUntil && now < new Date(b.newUntil).getTime());
  }

  // ── בניית "עסקים נבחרים" ──────────────────────────────────────────────────────
  // מחזיר תמיד את שלוש השכבות בנפרד **וגם** את הרשימה המאוחדת — מרכז הניהול צריך
  // לדעת למה כל עסק נמצא שם, לא רק שהוא נמצא.
  // ── §418 — העברה ידנית של מקום בתור ─────────────────────────────────────────────
  // 🔑 המשתמש שאל "איך אני משנה את התור?", והתשובה "רק דרך הקריטריונים" לא הספיקה.
  // `sectionQueuePos` (1-based, על מסמך העסק) שותל עסק במקום מבוקש **בלי למחוק את
  // הדירוג**: כל השאר נשארים בסדר שהקריטריונים קבעו ופשוט נדחפים מקום אחד אחורה.
  // ⚠️ זו דחיפה ולא דריסה — עסק שנדחף החוצה מהעשירייה עדיין בתור, וזה בדיוק מה
  // שמונע את "למה אני אף פעם לא מופיע".
  function applyManualQueue(ranked) {
    var manual = [], auto = [];
    ranked.forEach(function (b) {
      var p = Number(b.sectionQueuePos);
      if (p >= 1 && isFinite(p)) manual.push(b); else auto.push(b);
    });
    if (!manual.length) return ranked;
    manual.sort(function (a, b) { return Number(a.sectionQueuePos) - Number(b.sectionQueuePos); });
    var out = auto.slice();
    manual.forEach(function (b) {
      var at = Math.min(Math.max(0, Number(b.sectionQueuePos) - 1), out.length);
      out.splice(at, 0, b);
    });
    return out;
  }

  function buildFeatured(businesses, policy, opts) {
    opts = opts || {};
    var pol = normalizePolicy(policy);
    var cfg = pol.featured;
    var now = opts.now == null ? Date.now() : opts.now;
    var state = opts.state || {};
    var pIdx = opts.periodIndex == null ? periodIndex(pol, 'featured', now) : opts.periodIndex;

    var pool = businesses.filter(function (b) { return isFlaggedFeatured(b, now); });

    if (!cfg.enabled) {
      // מצב כבוי = ההתנהגות ההיסטורית במדויק: כל מי שמסומן ⭐, בלי חיתוך ובלי שכבות.
      return {
        enabled: false, periodIndex: pIdx, poolSize: pool.length,
        anchors: [], rotation: pool, opportunity: [], list: pool,
        oppPoolSize: 0, oppCooledSize: 0
      };
    }

    var byId = {};
    businesses.forEach(function (b) { byId[b.id] = b; });

    // 📌 עוגנים — מגיעים מבחוץ (settings/sectionAnchors, המנגנון הקיים), נחתכים למכסה.
    var anchors = [];
    (opts.anchorIds || []).forEach(function (id) {
      if (anchors.length >= cfg.anchors) return;
      var b = byId[id];
      if (b && anchors.indexOf(b) < 0) anchors.push(b);
    });
    var taken = {};
    anchors.forEach(function (b) { taken[b.id] = 1; });

    // 🎯 הזדמנות — מחוץ למאגר ה-⭐, לפי הקריטריונים, בלי מי שהיה לאחרונה.
    var expF = exposureIndex(state, 'featured');
    var filters = cfg.criteria.map(criterionByKey).filter(function (c) { return c && c.kind === 'filter'; });
    var oppPool = businesses.filter(function (b) {
      if (taken[b.id]) return false;
      if (isFlaggedFeatured(b, now)) return false;   // הנבחרים הקבועים מקבלים את הסבב, לא את ההזדמנות
      // §418 — הוצאה ידנית מהתורנות. ⚠️ **ברירת-המחדל היא השתתפות**: השדה נכתב רק
      // כשהמנהל עונה "לא" במסך המעבר, ולכן `=== false` ולא `!b.sectionTurn` — אחרת
      // כל 63 העסקים שטרם נשאלו היו נעלמים מהשכבה בשקט ביום שהשדה נוסף.
      if (b.sectionTurn === false) return false;
      for (var i = 0; i < filters.length; i++) if (!filters[i].test(b)) return false;
      return true;
    });
    // ⚠️ **הצינון הוא לב השכבה, לא עידון שלה.** הדירוג יציב מטבעו — בלי צינון, אותו
    // עסק מנצח שבוע אחרי שבוע, וזה בדיוק ההפך ממה שהשכבה נועדה לו.
    var cool = Math.max(0, cfg.cooldown);
    var cooled = oppPool.filter(function (b) {
      var e = expF[b.id];
      return !e || (pIdx - e.lastPeriod) > cool;
    });
    // אם הצינון חיסל את המאגר — עדיף לחזור על עסק מאשר להשאיר מקום ריק. הדירוג עצמו
    // כבר מעדיף את מי שנח הכי הרבה זמן, ולכן החזרה אינה שרירותית.
    var oppRanked = applyManualQueue(rankCandidates(cooled.length >= cfg.opportunity ? cooled : oppPool, cfg.criteria, expF));
    var opportunity = oppRanked.slice(0, Math.max(0, cfg.opportunity));
    opportunity.forEach(function (b) { taken[b.id] = 1; });

    // 🔄 סבב — סבב עגול מלא על מאגר ה-⭐. אותו מנגנון שנבדק ב-§413.
    var rotCount = Math.max(0, cfg.size - anchors.length - opportunity.length);
    var rotPool = pool.filter(function (b) { return !taken[b.id]; });
    var rotation = [];
    if (rotPool.length && rotCount) {
      var base = stableShuffle(rotPool, 'yz-featured-pool');
      // הקידום הוא rotCount לתקופה — כך התקופה הבאה מתחילה בדיוק במקום שבו זו נגמרה,
      // וכל עסק במאגר מקבל תור אחת לכל ceil(pool/rotCount) תקופות.
      rotation = rotate(base, (pIdx * rotCount) % base.length).slice(0, rotCount);
    }

    return {
      enabled: true, periodIndex: pIdx, poolSize: pool.length,
      anchors: anchors, rotation: rotation, opportunity: opportunity,
      list: anchors.concat(rotation, opportunity),
      oppPoolSize: oppPool.length, oppCooledSize: cooled.length,
      periodsToCyclePool: rotCount > 0 ? Math.ceil(rotPool.length / rotCount) : Infinity
    };
  }

  // ── בניית "חדש אצלנו" ─────────────────────────────────────────────────────────
  // 🔑 **אין כאן תור, ואין תקופות.** הייתה כאן גרסה עם תור-חשיפה שהעביר את כל 62
  // העסקים דרך הסקשן, והמשתמש דחה אותה בצדק (2026-09-04): עסק שהצטרף היום היה עלול
  // לא להופיע היום, ועסק ותיק היה מופיע "כחדש" אחרי חודש. שני הדברים מכעיסים את בעל
  // העסק, ושניהם גם פשוט לא נכונים — "חדש" חייב להיות מה שהמילה אומרת.
  //
  // הכלל היחיד: **אושר בתוך `days` הימים האחרונים.** נכנס ברגע האישור, יוצא לבד.
  // ⚠️ ולכן הפונקציה הזו **חסרת-מצב לגמרי** — אינה נוגעת ב-state ואינה תלויה בשום
  // רישום. עסק שאושר לפני שנייה מופיע בטעינת הדף הבאה, בלי שאיש ייכנס למרכז הניהול.
  function buildNew(businesses, policy, opts) {
    opts = opts || {};
    var pol = normalizePolicy(policy);
    var cfg = pol['new'];
    var now = opts.now == null ? Date.now() : opts.now;
    var pIdx = opts.periodIndex == null ? periodIndex(pol, 'new', now) : opts.periodIndex;

    if (!cfg.enabled) {
      var flagged = businesses.filter(function (b) { return isFlaggedNew(b, now); });
      return { enabled: false, periodIndex: pIdx, list: flagged, inWindow: flagged.length, trimmed: [] };
    }

    var filters = cfg.criteria.map(criterionByKey).filter(function (c) { return c && c.kind === 'filter'; });
    var cut = now - Math.max(0, cfg.days) * DAY_MS;
    var inWindow = businesses.filter(function (b) {
      // ⚠️ עסק שתאריך-האישור שלו בעתיד אינו מוצג, גם אם החלון "מכסה" אותו. זה נראה
      // תיאורטי, אבל לפני ההשקה **כל** מנת-ההשקה מקבלת תאריך-התחלה אפקטיבי עתידי
      // (יום ההשקה) — ובלי ההפרדה הזאת לא היה אפשר להבדיל בין השניים.
      if ((toMs(b.approvedAt) || 0) > now) return false;
      var eff = effectiveNewStart(b, pol);
      if (eff == null || eff < cut) return false;
      for (var i = 0; i < filters.length; i++) if (!filters[i].test(b)) return false;
      return true;
    }).sort(function (a, b) {
      // מיון לפי הזמן שממנו נספר "חדש". ⚠️ שובר-השוויון הוא `approvedAt` האמיתי, וזה
      // חשוב דווקא במנת-ההשקה: לכולם אותו תאריך-התחלה אפקטיבי, ובלי שובר-שוויון הסדר
      // היה נקבע לפי מזהה — כלומר שרירותי. כך מי שנרשם אחרון עדיין מוצג ראשון.
      var d = effectiveNewStart(b, pol) - effectiveNewStart(a, pol);
      if (d !== 0) return d;
      var d2 = (toMs(b.approvedAt) || 0) - (toMs(a.approvedAt) || 0);
      return d2 !== 0 ? d2 : String(a.id).localeCompare(String(b.id));
    });

    // ── תקרה, רצפה, וסבב יומי ────────────────────────────────────────────────
    // 🔑 **שלושה כללים שפותרים יחד את שתי התקלות שהמשתמש הצביע עליהן (2026-09-04):**
    // *"ביום אחד אין עסקים ובהתחלה יש שם המון עסקים, מה נשים 50 עסקים ביחד?"*
    //
    //   🔒 תקרה  — לעולם לא יותר מ-maxShown על המדף. 50 כרטיסים ברצף אינם "מדף חדשים",
    //              הם רשימה. זה פותר את הקצה העמוס.
    //   🔒 רצפה  — לעולם לא פחות מ-minShown. אם החלון התרוקן, משלימים מהעסקים הבאים
    //              בתור (החדשים ביותר שמחוץ לחלון). זה פותר את "ביום אחד אין עסקים":
    //              **אין צוק, יש התכנסות.** המדף פשוט מפסיק להתחדש, אבל לא נעלם.
    //   🔄 סבב   — כשיש יותר בחלון מהתקרה, המוצגים **מתחלפים כל יום**. כך במנת-ההשקה
    //              כל 62 העסקים מקבלים חשיפה תוך כמה ימים, בלי להעמיס 62 כרטיסים בבת אחת.
    //
    // ⚠️ **הסבב חל רק על מנת-ההשקה, לעולם לא על מי שהצטרף באמת לאחרונה.** עסק שאושר
    // אחרי ההשקה תופס את המקומות הראשונים תמיד — זו הדרישה המקורית ("נכנס מיד"), והיא
    // גוברת על הסבב. הסבב מחלק רק את מה שנשאר.
    var cap = cfg.maxShown > 0 ? cfg.maxShown : inWindow.length;

    // §594 — תקרה לקטגוריה: מי שמעבר לה היום עובר ל-trimmed, והמקום שלו הולך לבא בתור.
    var held = limitCats(inWindow, cfg.catCaps, now);
    var eligible = inWindow.filter(function (b) { return !held[b.id]; });

    // §662 — רמי (28.10, 50 עסקים ביומיים ועוד 35 בדרך): "אני רוצה שכולם יקבלו חשיפה". עד עכשיו
    // החדשים האמיתיים לא הסתובבו - המדף הציג תמיד את ה-N האחרונים, ומי שאושר יומיים קודם נדחק
    // ממנו ביום אחד. עכשיו: מי שאושר ב-48 השעות האחרונות ("טרי") מקבל עדיפות - עד חצי מהמדף,
    // או יותר כשאין מי שימלא - וכל השאר בחלון (כולל מנת-ההשקה וטריים שלא נכנסו) **מתחלפים כל יום**.
    // אותו סבב יומי דטרמיניסטי כמו קודם (בסיס יציב, מסובב לפי מספר-היום) - זהה בכל המכשירים ובמרכז הניהול.
    var day = localDayIndex(now);
    var fresh = [], rest = [];
    eligible.forEach(function (b) {
      var t = toMs(b.approvedAt);
      (!isLaunchCohort(b, pol) && t != null && now - t < FRESH_MS ? fresh : rest).push(b);
    });
    var cohort = eligible.filter(function (b) { return isLaunchCohort(b, pol); });

    var freshTake = Math.min(fresh.length, Math.max(cap - rest.length, Math.ceil(cap / 2)));
    var freshShown = fresh.length <= freshTake ? fresh.slice()
      : rotate(stableShuffle(fresh, 'yz-new-fresh'), (day * freshTake) % fresh.length).slice(0, freshTake);
    var shownF = {};
    freshShown.forEach(function (b) { shownF[b.id] = 1; });
    var pool = rest.concat(fresh.filter(function (b) { return !shownF[b.id]; }));
    var slotsLeft = cap - freshShown.length;
    var rotated = [];
    if (slotsLeft > 0 && pool.length) {
      rotated = pool.length <= slotsLeft ? pool.slice()
        : rotate(stableShuffle(pool, 'yz-new-pool'), (day * slotsLeft) % pool.length).slice(0, slotsLeft);
    }
    // סדר התצוגה: הטריים קודם, ובכל קבוצה - החדש ביותר ראשון (סדר inWindow)
    var pos = {};
    inWindow.forEach(function (b, i) { pos[b.id] = i; });
    var byWindow = function (a, b) { return pos[a.id] - pos[b.id]; };
    var list = freshShown.sort(byWindow).concat(rotated.sort(byWindow));

    // 🔒 הרצפה — משלימים מהחדשים ביותר שמחוץ לחלון, לפי אותו סדר בדיוק.
    var floorAdded = [];
    if (cfg.minShown > 0 && list.length < cfg.minShown) {
      var inList = {};
      var catUsed = {};
      list.forEach(function (b) { inList[b.id] = 1; var k = catKeyOf(b); catUsed[k] = (catUsed[k] || 0) + 1; });
      var spare = businesses.filter(function (b) {
        if (inList[b.id] || held[b.id] || toMs(b.approvedAt) == null) return false;
        if (toMs(b.approvedAt) > now) return false;
        for (var i = 0; i < filters.length; i++) if (!filters[i].test(b)) return false;
        return true;
      }).sort(function (a, b) {
        return effectiveNewStart(b, pol) - effectiveNewStart(a, pol);
      });
      var caps = cfg.catCaps || {};
      for (var s = 0; s < spare.length && list.length + floorAdded.length < cfg.minShown; s++) {
        var ck = catKeyOf(spare[s]);
        if (caps[ck] != null && (catUsed[ck] || 0) >= caps[ck]) continue;
        catUsed[ck] = (catUsed[ck] || 0) + 1;
        floorAdded.push(spare[s]);
      }
      list = list.concat(floorAdded);
    }

    var shownIds = {};
    list.forEach(function (b) { shownIds[b.id] = 1; });
    return {
      enabled: true, periodIndex: pIdx,
      list: list,
      trimmed: inWindow.filter(function (b) { return !shownIds[b.id]; }),
      floorAdded: floorAdded,
      inWindow: inWindow.length,
      cohortInWindow: cohort.length,
      // §662 — "סבב" = יש בחלון יותר ממה שנכנס למדף (לא רק במנת-ההשקה)
      rotatingCohort: pool.length > slotsLeft || fresh.length > freshTake,
      // כל כמה ימים כל מי שבחלון עולה למדף לפחות פעם — המספר שהמנהל שואל עליו
      cohortCycleDays: slotsLeft > 0 && pool.length ? Math.ceil(pool.length / slotsLeft) : 0,
      // §662 — מי שבחלון (ל"עסק חדש בכל משבצת שלישית" ב-home.html)
      windowIds: inWindow.map(function (b) { return b.id; }),
      launchCohort: businesses.filter(function (b) { return isLaunchCohort(b, pol); }).length
    };
  }
  // §594 — הקטגוריה כמו שדף הבית מציג אותה (mapCatKey ב-home.html: legal → finance).
  function catKeyOf(b) {
    var c = b && b.categoryPrimary;
    return c === 'legal' ? 'finance' : (c || '');
  }
  // מחזיר {id:1} של מי שנדחה **היום** בגלל תקרת-הקטגוריה. 🔑 לא "החדש ביותר מנצח":
  // אז מי שהצטרף שני מתוך שלושה היה מחכה עד שהראשון יוצא מהחלון, ואולי לא מגיע בכלל.
  // במקום זה סבב יומי דטרמיניסטי (אותו מנגנון כמו מנת-ההשקה) - כל אחד מקבל ימים על
  // המדף לאורך החלון, ואותו יום נראה אותו דבר בכל המכשירים ובמרכז הניהול.
  function limitCats(list, caps, now) {
    var held = {};
    if (!caps) return held;
    Object.keys(caps).forEach(function (k) {
      var max = Math.max(0, Number(caps[k]) || 0);
      var group = list.filter(function (b) { return catKeyOf(b) === k; });
      if (group.length <= max) return;
      var base = stableShuffle(group, 'yz-new-cat-' + k);
      var keep = {};
      rotate(base, (localDayIndex(now) * max) % base.length).slice(0, max)
        .forEach(function (b) { keep[b.id] = 1; });
      group.forEach(function (b) { if (!keep[b.id]) held[b.id] = 1; });
    });
    return held;
  }
  // מאיזה רגע נספרים ה"ימים כחדש" — הרגע שבו אוהד יכול היה לראות את העסק לראשונה.
  function effectiveNewStart(b, policy) {
    var t = toMs(b.approvedAt);
    if (t == null) return null;
    var pol = policy && policy.featured ? policy : normalizePolicy(policy);
    if (!pol.launchAt) return t;
    var L = new Date(pol.launchAt).getTime();
    return t < L ? L : t;
  }
  // עסק שאושר לפני ההשקה — כלומר כזה שהחלון שלו נמדד מיום ההשקה ולא מהאישור
  function isLaunchCohort(b, policy) {
    var pol = policy && policy.featured ? policy : normalizePolicy(policy);
    var t = toMs(b.approvedAt);
    if (!pol.launchAt || t == null) return false;
    return t < new Date(pol.launchAt).getTime();
  }
  // מתי עסק מסוים יוצא מ"חדש אצלנו" — לכרטיס העסק ולתצוגת המנהל
  function newExitDate(b, policy) {
    var pol = normalizePolicy(policy);
    var eff = effectiveNewStart(b, pol);
    if (eff == null) return null;
    return new Date(eff + Math.max(0, pol['new'].days) * DAY_MS);
  }

  // ── נרמול ─────────────────────────────────────────────────────────────────────
  // ⚠️ הסכום נאכף כאן ולא בממשק: anchors+opportunity לא יכולים לחרוג מ-size, אחרת
  // שכבת הסבב מקבלת מספר שלילי ונעלמת בשקט — בדיוק סוג התקלה שאין לה הודעת שגיאה.
  function normalizePolicy(raw) {
    var p = {
      startAt: (raw && raw.startAt) || DEFAULT_POLICY.startAt,
      launchAt: (raw && raw.launchAt) || DEFAULT_POLICY.launchAt
    };
    ['featured', 'new'].forEach(function (k) {
      var d = DEFAULT_POLICY[k], r = (raw && raw[k]) || {};
      var o = {};
      Object.keys(d).forEach(function (f) { o[f] = (r[f] === undefined || r[f] === null) ? d[f] : r[f]; });
      o.enabled = !!o.enabled;
      o.periodDays = Math.max(1, Math.min(90, Number(o.periodDays) || d.periodDays));
      o.criteria = Array.isArray(o.criteria) ? o.criteria.filter(criterionByKey) : [];
      if (k === 'featured') {
        o.size = Math.max(1, Math.min(40, Number(o.size) || d.size));
        o.anchors = Math.max(0, Math.min(o.size, Number(o.anchors) || 0));
        o.opportunity = Math.max(0, Math.min(o.size - o.anchors, Number(o.opportunity) || 0));
        o.cooldown = Math.max(0, Math.min(52, Number(o.cooldown) || 0));
      } else {
        // ל"חדש אצלנו" אין size ואין שכבות לחלק: החברוּת נגזרת מ-days בלבד, ו-maxShown
        // הוא תקרת-תצוגה שחותכת מהוותיק. ר' buildNew.
        o.days = Math.max(1, Math.min(365, Number(o.days) || d.days));
        // 0 מותר במפורש ומשמעותו "בלי תקרה" — ולכן אי אפשר להשתמש כאן ב-`|| d.maxShown`,
        // שהיה הופך 0 לברירת-המחדל ומחזיר תקרה שהמנהל ביטל בכוונה.
        o.maxShown = Math.max(0, Math.min(60, Number(o.maxShown) || 0));
        o.minShown = Math.max(0, Math.min(60, Number(o.minShown) || 0));
        // הרצפה לא יכולה לחרוג מהתקרה — אחרת התקרה חותכת ואז הרצפה מוסיפה בחזרה, בלולאה
        // שנראית כאילו התקרה פשוט אינה עובדת.
        if (o.maxShown > 0 && o.minShown > o.maxShown) o.minShown = o.maxShown;
        if (!o.catCaps || typeof o.catCaps !== 'object' || Array.isArray(o.catCaps)) o.catCaps = d.catCaps;
      }
      p[k] = o;
    });
    // §418יז — שדות-מנהל שאינם משתתפים בחישוב, אך **חייבים לשרוד את הנרמול**.
    // 🐛 השמירה כותבת את התוצאה עם merge:false, ולכן כל שדה שאינו מועתק לכאן נמחק
    // מהמסמך בשמירה הבאה — בשקט, בלי שגיאה. בדיוק כך נמחק dealsOptIn: המתג הודלק,
    // savePolicyDraft רץ מיד אחריו ומחק אותו, ו"הטבות שוות" חזר לאוטומטי מעצמו.
    p.dealsOptIn = !!(raw && raw.dealsOptIn);
    p.launchDone = (raw && raw.launchDone && typeof raw.launchDone === 'object'
      && !Array.isArray(raw.launchDone)) ? raw.launchDone : {};
    return p;
  }
  function rotationCount(policy) {
    var c = normalizePolicy(policy).featured;
    return Math.max(0, c.size - c.anchors - c.opportunity);
  }

  window.HB_SECTIONS = {
    DEFAULT_POLICY: DEFAULT_POLICY,
    CRITERIA: CRITERIA,
    criterionByKey: criterionByKey,
    normalizePolicy: normalizePolicy,
    rotationCount: rotationCount,
    periodIndex: periodIndex,
    periodRange: periodRange,
    buildFeatured: buildFeatured,
    buildNew: buildNew,
    isFlaggedFeatured: isFlaggedFeatured,
    isFlaggedNew: isFlaggedNew,
    exposureIndex: exposureIndex,
    historyFor: historyFor,
    bizHistory: bizHistory,
    profileScore: profileScore,
    newExitDate: newExitDate,
    effectiveNewStart: effectiveNewStart,
    isLaunchCohort: isLaunchCohort
  };
})();
