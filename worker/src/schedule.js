// ══ §775 — משימות חד-פעמיות בתאריך (הוורקר, כל 5 דק') ═══════════════════════════════════════════
// רמי (12.11): "תעביר את Glory לקרוסלה האמיתית ל-16.11 ותחליף את ה-10% בכרטיס ב-50 ₪ מתנה - תעשה שזה יקרה לבד בתאריך הזה".
// • כל משימה רצה פעם אחת, מהיום שלה (שעון ישראל) ועד until. אחרי שרצה - scheduledJobs/{id} (רק לשרת; בלי חוקים
//   = סגור לכולם) עם התוצאה והגיבוי, וזה גם הסימן שלא להריץ שוב. מחוץ לחלון - בלי שום קריאה ל-Firestore.
// • glory-2611-start (16.11): ההטבה בקרוסלה (homeCarousel/current.ben - כל ה-map, כמו הדמו המאושר glory-preview.html,
//   בלי הקוד: הקוד נקרא מ-bizCodes, לחברים בלבד) + בכרטיס העסק: הטקסט והקוד (MTA50). הערכים הקודמים נשמרים בגיבוי.
// • glory-2611-end (2.12): מחזיר לכרטיס את הטקסט והקוד הקודמים - רק אם לא השתנו מאז (עריכה של רמי / בעל העסק נשארת).
//   הקרוסלה לא משתנה: אחרי 1.12 ההטבה לא בתוקף והתיבה מציגה "בקרוב" לבד.
import { getGoogleAccessToken } from './jwt.js';
import { firestoreGetDoc, firestorePatch, firestoreCreateDocWithId } from './firestore.js';

const GLORY = 'UN1zkEcAjbDaXKl3XYmV';
const GLORY_CARD = { discountText: '50 ₪ מתנה על כל האתר', discountTextFull: '50 ₪ מתנה על כל האתר - ללא הגבלה, כולל כפל מבצעים', discountCode: 'MTA50' };
export const GLORY_BEN = {
  "start": "2026-11-16",
  "end": "2026-12-01",
  "badge": "הטבת אונליין בלעדית",
  "tag2": "",
  "slideTitle": "50 ₪ מתנה",
  "slideHint": "בקוד קופון · באתר",
  "brandLogo": "images/weekly/glory-logo.png",
  "brandLogoCrop": [
    26,
    160,
    660,
    58,
    625
  ],
  "brandLogoClear": true,
  "titleBottom": true,
  "slidePrice": "ללא הגבלה · כולל כפל מבצעים",
  "sizeExtra": "",
  "more": "לפרטים",
  "prices": [],
  "options": [],
  "after": "",
  "img": "",
  "heroImg": "",
  "bg": "",
  "photo": "images/weekly/bull-glory.jpg",
  "photoBg": "#FEDB05",
  "photoH": 300,
  "photoTop": -10,
  "photoLeft": -24,
  "photoFadeBottom": 0,
  "slidePhoto": {
    "photoH": 262,
    "photoTop": 2,
    "photoLeft": -6,
    "photoFadeBottom": 0
  },
  "heroWide": "images/weekly/bull-glory-trio.jpg",
  "title": "50 ₪ מתנה ב-Glory Street",
  "hint": "הטבת אונליין · ללא הגבלה · כולל כפל מבצעים",
  "intro": "Glory Street - מותג אופנת רחוב בהשראת אייקונים מעולם הכדורגל, הכדורסל, ההיפ הופ וה-UFC. לחברי Yellow Zone, לזמן מוגבל, באתר:",
  "gifts": [
    {
      "big": "50 ₪",
      "line": "מתנה",
      "sub": ""
    }
  ],
  "promo": {
    "title": "ובנוסף - המבצע באתר",
    "text": "• 2 חולצות - 50 ₪ הנחה\n• 3 חולצות - 100 ₪ הנחה\nוה-50 ₪ שלנו מצטרפים גם למבצע."
  },
  "shop": {
    "title": "החולצות של Glory Street",
    "url": "https://glory-street.com/",
    "max": 16,
    "site": "glory"
  },
  "cycNote": "ב-1 וב-16 בכל חודש עולה הטבה בלעדית חדשה, רק לחברי Yellow Zone ולזמן מוגבל.",
  "whereTitle": "איפה מממשים · הטבת אונליין",
  "biz": [
    {
      "id": "UN1zkEcAjbDaXKl3XYmV",
      "name": "Glory Street",
      "area": "חנות אונליין · glory-street.com",
      "logo": "https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/businesses%2FUN1zkEcAjbDaXKl3XYmV%2Flogo_1786989109477_thumb?alt=media&token=db86b096-3d25-4708-aedd-2d3c67eee0a3"
    }
  ],
  "coupon": {
    "url": "https://glory-street.com/",
    "siteLabel": "לאתר",
    "btn": "לקבלת קוד הקופון",
    "note": "מזינים את הקוד בקופה באתר - 50 ₪ יורדים מהסכום.",
    "guestLine": "הקוד לחברי Yellow Zone בלבד. מתחברים ומקבלים אותו מיד."
  },
  "howTitle": "איך זה עובד",
  "how": "• לוחצים \"לקבלת קוד הקופון\" ומעתיקים את הקוד\n• נכנסים לאתר Glory Street ובוחרים מה שאוהבים\n• בקופה מזינים את הקוד - 50 ₪ יורדים, גם על מבצעי האתר\n• בתוקף עד {end}",
  "bizNoun": "עסקים"
};

// §816 — לרט LS2 (2.12-15.12): 40% על הכול חוץ מדיבוריות - באתר בקוד MTA40 ובשתי החנויות בקוד אישי (storecode.js).
//   הקוד MTA40 לא במסמך הקרוסלה (ציבורי) - נכנס לכרטיס העסק (discountCode) → bizCodes, לחברים בלבד. הכרטיס עצמו
//   נשאר "30%" ו-discountRedeemMode נשאר ['physical'] (ולכן הקוד לא משנה את התצוגה בכרטיס). ב-16.12 הקוד חוזר.
//   התמונות - בהמשך (רמי, 29.11): heroWide = תמונת השער מהכרטיס; התיבה בחוץ = השור של ברירת המחדל.
const LARET = 'Tk69An2mwkpNMSjZYVEa';
const LARET_CARD = { discountCode: 'MTA40' };
export const LARET_BEN = {
  "start": "2026-12-02",
  "end": "2026-12-15",
  "badge": "הטבה בלעדית",
  "tag2": "באתר או בחנויות",
  "slideTitle": "40% הנחה",
  "brandLogo": "images/weekly/laret-ls2-logo.png?v=2",
  "brandLogoClear": true,
  "brandLogoH": 56,
  "slideBrandLogo": "images/weekly/ls2-logo.png?v=1",
  "slideBrandLogoH": 40,
  "wideLogoH": 46,
  "slideHint": "ציוד ואביזרים לאופנועים",
  "titleBottom": true,
  "slidePrice": "מתמגנים לקראת החורף",
  "sizeExtra": "",
  "more": "לפרטים",
  "prices": [],
  "options": [],
  "after": "",
  "img": "",
  "heroImg": "",
  "bg": "",
  "photo": "images/weekly/bull-ls2.jpg",
  "photoBg": "#FED904",
  "photoH": 300,
  "photoTop": -10,
  "photoLeft": -24,
  "photoFadeBottom": 0,
  "slidePhoto": {
    "photoH": 262,
    "photoTop": 20,
    "photoLeft": 0,
    "photoFadeBottom": 0
  },
  "heroWide": "images/weekly/bull-ls2-four.jpg?v=2",
  "heroWideRatio": "16/9",
  "title": "40% הנחה",
  "titleWas": "30%",
  "hint": "לרט - LS2 · ציוד ואביזרים לאופנועים",
  "hintBig": true,
  "intro": "לרט - LS2 - היבואנים של LS2, Kovix ו-Coocase. קסדות, מעילים, כפפות, מיגון, מעמדים לטלפון, מנעולים ועוד - וגם קסדות לאופניים חשמליים. החורף מתחיל, זה הזמן להצטייד. משלוחים לכל הארץ. לחברי Yellow Zone, לזמן מוגבל:",
  "gifts": [
    {
      "big": "30%",
      "line": "ההטבה הקבועה",
      "sub": "לחברי Yellow Zone",
      "was": true
    },
    {
      "big": "40%",
      "line": "לשבועיים הקרובים",
      "sub": "חוץ מדיבוריות"
    }
  ],
  "shop": {
    "title": "מה יש בחנות",
    "url": "https://laret.co.il/",
    "max": 16,
    "site": "laret",
    "unit": "מוצרים",
    "siteName": "באתר לרט",
    "footTitle": "המחירים כאן - לפני ה-40% שלכם",
    "foot": "אלה המחירים באתר, כבר אחרי המבצע שלהם. ה-40% יורדים מהמחיר המודגש - הנמוך.",
    "pct": 40
  },
  "cycNote": "ב-1 וב-16 בכל חודש עולה הטבה בלעדית חדשה, רק לחברי Yellow Zone ולזמן מוגבל.",
  "whereHead": "איפה מממשים?",
  "whereTitle": "באתר",
  "whereSub": "משלוחים לכל הארץ · או איסוף עצמי מהחנות",
  "biz": [
    {
      "id": "Tk69An2mwkpNMSjZYVEa",
      "name": "לרט - LS2",
      "area": "תל אביב · 2 סניפים",
      "logo": "https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/businesses%2FTk69An2mwkpNMSjZYVEa%2Flogo_1787478298078_thumb?alt=media&token=5b3e81be-4fe8-47f6-9c08-ff1167611d06"
    }
  ],
  "coupon": {
    "url": "https://laret.co.il/",
    "siteLabel": "לאתר",
    "btn": "לקבלת קוד הקופון לאתר",
    "note": "מזינים את הקוד בקופה באתר - 40% יורדים.",
    "guestLine": "הקוד לחברי Yellow Zone בלבד. מתחברים ומקבלים אותו מיד."
  },
  "store": {
    "name": "לרט",
    "title": "בחנויות",
    "btnYellow": true,
    "btn": "לקוד לקנייה בחנות",
    "hours": "א-ה 09:00-18:00 · ו 09:00-14:00 · שבת סגור",
    "branches": [
      {
        "c": "תל אביב",
        "a": "דרך שלמה 93"
      },
      {
        "c": "תל אביב",
        "a": "יצחק שדה 26"
      }
    ]
  },
  "howTitle": "איך זה עובד",
  "how": "• באתר: לוחצים \"לקבלת קוד הקופון לאתר\" ומזינים אותו בקופה באתר\n• בחנות: לוחצים \"לקוד לקנייה בחנות\" ומקריאים לעובד את 4 הספרות\n• 40% על הכול חוץ מדיבוריות, במקום 30% הקבועים, בתוקף עד {end}",
  "bizNoun": "עסקים"
};

// §825 - "האוהד שמאחורי העסק": חן גרסי / היידה פיטנס קלאב, 2.12-15.12 (כמו ההטבה של לרט, §815). רמי (1.12): "מאשר לעלות אותו היום ב-12 בלילה עם ההטבה של לארט".
// מחליף את כל homeCarousel/current.fan (כמו הדמו המאושר fan-hen-preview.html). הערכים הקודמים נשמרים בגיבוי (before).
export const HEN_FAN = {
  "soon": {
    "tag": "בקרוב",
    "kicker": "האוהד שמאחורי העסק",
    "title": "מהיציע - אל העסק",
    "line": "הסיפור של האוהדים שמאחורי העסקים"
  },
  "start": "2026-12-02",
  "end": "2026-12-15",
  "biz": "היידה פיטנס קלאב",
  "likeName": "היידה פיטנס",
  "bizId": "muAbhbshfcuArTseE7bG",
  "instagram": "https://www.instagram.com/highde_fit/",
  "cover": "images/weekly/fan-hen-slide.jpg",
  "coverPos": "center top",
  "heroImg": "images/weekly/fan-hen-hero.jpg",
  "owner": "חן גרסי",
  "fanTag": "מנוי שער 8 עם אבא - בכדורגל",
  "fanTag2": "",
  "slideTag": "שער 8",
  "showFan": true,
  "cadence": "2 בחודש · הבא ב-{next}",
  "explainTitle": "2 אוהדים עם עסק בכל חודש",
  "title": "בלי אדום - גם בסטודיו",
  "slideLine": "סטודיו כושר, אימוני כוח ופילאטיס בראשון לציון",
  "text": "חן גרסי, בן 33, אוהד מכבי מגיל קטן שמגיע לכל משחק בית וחוץ, מחזיק עם השותף שלו את היידה פיטנס קלאב - סטודיו כושר, אימוני כוח ופילאטיס בראשון לציון, שמציע מגוון הטבות לאוהדי מכבי.",
  "chips": "סטודיו כושר ופילאטיס, אימוני כוח, ראשון לציון, א-ה 08:00 עד 21:00 · ו 07:00 עד 14:00",
  "hasStory": true,
  "quote": "מה מכבי בשבילי? הכול. מקום ראשון.\nואם אתה לא חלק מזה, אתה לעולם לא תבין.",
  "sections": [
    {
      "hl": true,
      "h": "לחברי Yellow Zone",
      "big": "מגוון הטבות לאוהדי מכבי",
      "p": "• מתנת הצטרפות: מגבת ובקבוק חלבון\n• 20% הנחה על כרטיסיית אימונים אישיים/זוגיים\n• 50% הנחה על החודש הראשון במנוי לקבוצות נשים/גברים"
    },
    {
      "h": "ביציע",
      "p": "מגיל 7 אבא לקח אותי לבלומפילד, ומאז התאהבתי בצהוב. היום אני בכל משחק בית וחוץ - בבית לרוב עם אבא בשער 8, ובחוץ עם החברים משער 11.\nהמשחק שחרוט לי: בגיל 9, 5-0 על בני יהודה עם שלושער של נמני. וכמובן, ה-3-2 של זהבי בדרבי."
    },
    {
      "h": "מהמגרש - לסטודיו",
      "p": "אני הייתי כדורסלן, והשותף שלי כדורגלן - היום הוא בנבחרת ישראל בכדורגל אולמות. כשפתחנו את הסטודיו הראשון, הכניסה הייתה בלי אדום - ככה זה כשאתה פאנט. מי שבאה בצהוב קיבלה צופר ומתנה, ובימי משחק אין אדום בכלל. יש אווירה."
    },
    {
      "h": "למה Yellow Zone",
      "p": "עסקים בצהוב שמרימים לעסקים בצהוב - זה משהו שיש רק בקהילה הצהובה. לקדם אחד את השני באהבה ובחיוך, ולהשאיר את הפרנסה אצל המכביסטים הטובים, שהולכים לכל משחק ונותנים מלא זמן וכסף בשביל הקבוצה. והאפליקציה הזאת? פשוט מדהימה - תשתמשו בה, ותקנו בצהוב."
    },
    {
      "sep": "ומהיציע - אל היידה פיטנס",
      "logo": "https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/bizUploads%2F292de053-da8e-4fc6-876d-6205a6509ca2%2Flogo_950bc7a2-e82a-4219-9627-b20dc293f08b?alt=media&token=964342dc-4512-4754-877b-f2ee213d628a",
      "sub": "כוח, אירובי, אימונים אישיים ופילאטיס מכשירים · הכשרת הישוב 5, ראשון לציון",
      "imgs": [
        {
          "src": "images/weekly/fan-hen-ajax.jpg",
          "cap": "מהיציע באמסטרדם"
        },
        {
          "src": "images/weekly/fan-hen-walk.jpg",
          "cap": "בדרך הביתה מהמשחק"
        },
        {
          "src": "images/weekly/fan-hen-purim.jpg",
          "cap": "פורים בהיידה"
        },
        {
          "src": "https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/bizUploads%2F292de053-da8e-4fc6-876d-6205a6509ca2%2Fgallery_0b189358-6f35-4c2f-8e6f-b02511f5ecee?alt=media&token=b94aa09f-90ea-4712-ab2e-1499d8018149",
          "cap": "אימון כוח בקבוצה"
        },
        {
          "src": "https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/bizUploads%2F292de053-da8e-4fc6-876d-6205a6509ca2%2Fgallery_0961d03a-28fb-47ce-b0c0-040ab7087e75?alt=media&token=2f7d2203-c7a7-479e-8121-7b80121a26b4",
          "cap": "פילאטיס מכשירים"
        },
        {
          "src": "https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/bizUploads%2F292de053-da8e-4fc6-876d-6205a6509ca2%2Fgallery_21b1766c-dd1c-4bd7-8ba8-97592273df2c?alt=media&token=eee5f92b-3e26-4447-b428-bf0b64d423c1",
          "cap": "הסטודיו"
        }
      ]
    }
  ],
  "stand": "",
  "how": "",
  "why": "",
  "cadenceNote": "כל חודש אנחנו מכירים לכם 2 אוהדים שיש להם עסק - אחד ב-1 ואחד ב-16. הכירו את הסיפור, תנו להם לייק, והבא מגיע ב-{next}."
};

const pick = (f, keys) => Object.fromEntries(keys.map(k => [k, typeof f[k] === 'string' ? f[k] : '']));

export const JOBS = [
  { id: 'glory-2611-start', day: '2026-11-16', until: '2026-11-20', async run(env, t) {
    const b = await firestoreGetDoc(env, t, `businesses/${GLORY}`);
    if (!b) throw new Error('glory_missing');
    const before = pick(b.fields, Object.keys(GLORY_CARD));
    await firestorePatch(env, t, 'homeCarousel/current', { ben: GLORY_BEN, updatedAt: new Date(), updatedBy: 'schedule:glory-2611' });
    await firestorePatch(env, t, `businesses/${GLORY}`, GLORY_CARD);
    return { before };
  } },
  { id: 'glory-2611-end', day: '2026-12-02', until: '2026-12-06', async run(env, t) {
    const st = await firestoreGetDoc(env, t, 'scheduledJobs/glory-2611-start');
    const before = st && st.fields && st.fields.before;
    if (!before) return { skipped: 'no_backup' };
    const b = await firestoreGetDoc(env, t, `businesses/${GLORY}`);
    const restore = {}, kept = [];
    for (const k of Object.keys(GLORY_CARD)) { if (b && b.fields[k] === GLORY_CARD[k]) restore[k] = before[k] || ''; else kept.push(k); }
    if (Object.keys(restore).length) await firestorePatch(env, t, `businesses/${GLORY}`, restore);
    return { restored: Object.keys(restore), kept };
  } },
  { id: 'laret-0212-start', day: '2026-12-02', until: '2026-12-06', async run(env, t) {
    const b = await firestoreGetDoc(env, t, `businesses/${LARET}`);
    if (!b) throw new Error('laret_missing');
    const before = pick(b.fields, Object.keys(LARET_CARD));
    await firestorePatch(env, t, 'homeCarousel/current', { ben: LARET_BEN, updatedAt: new Date(), updatedBy: 'schedule:laret-0212' });
    await firestorePatch(env, t, `businesses/${LARET}`, LARET_CARD);
    return { before };
  } },
  { id: 'laret-1612-end', day: '2026-12-16', until: '2026-12-20', async run(env, t) {
    const st = await firestoreGetDoc(env, t, 'scheduledJobs/laret-0212-start');
    const before = st && st.fields && st.fields.before;
    if (!before) return { skipped: 'no_backup' };
    const b = await firestoreGetDoc(env, t, `businesses/${LARET}`);
    const restore = {}, kept = [];
    for (const k of Object.keys(LARET_CARD)) { if (b && b.fields[k] === LARET_CARD[k]) restore[k] = before[k] || ''; else kept.push(k); }
    if (Object.keys(restore).length) await firestorePatch(env, t, `businesses/${LARET}`, restore);
    return { restored: Object.keys(restore), kept };
  } },
  { id: 'hen-0212-fan', day: '2026-12-02', until: '2026-12-06', async run(env, t) {
    const c = await firestoreGetDoc(env, t, 'homeCarousel/current');
    const before = c && c.fields && c.fields.fan ? { biz: c.fields.fan.biz || '', start: c.fields.fan.start || '', end: c.fields.fan.end || '' } : {};
    await firestorePatch(env, t, 'homeCarousel/current', { fan: HEN_FAN, updatedAt: new Date(), updatedBy: 'schedule:hen-0212' });
    return { before };
  } },
];

export function ilDay(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

export async function runScheduledJobs(env, now = new Date(), jobs = JOBS) {
  const day = ilDay(now), due = jobs.filter(j => day >= j.day && day <= j.until), ran = [];
  if (!due.length) return { day, ran };
  const t = await getGoogleAccessToken(env);
  for (const j of due) {
    if (await firestoreGetDoc(env, t, `scheduledJobs/${j.id}`)) continue;   // כבר רצה
    const res = await j.run(env, t);
    await firestoreCreateDocWithId(env, t, 'scheduledJobs', j.id, { ...res, ranAt: now, day });
    ran.push(j.id);
  }
  return { day, ran };
}
