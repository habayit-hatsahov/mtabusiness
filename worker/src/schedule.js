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
  "slidePrice": "כולל כפל מבצעים\nמתמגנים לקראת החורף",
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
  "titleTag": "כולל כפל מבצעים",
  "hint": "לרט - LS2 · ציוד ואביזרים לאופנועים",
  "hintBig": true,
  "intro": "לרט - LS2 - היבואנים של LS2, Kovix ו-Coocase. קסדות, מעילים, כפפות, מיגון, מעמדים לטלפון, מנעולים ועוד - וגם קסדות לאופניים חשמליים. החורף מתחיל, זה הזמן להצטייד. משלוחים לכל הארץ. לחברי Yellow Zone, לזמן מוגבל:",
  "gifts": [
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

// §868 - Mugs (16.12-31.12): 2 כוסות ב-75 ₪ / כוס אחת ב-40 ₪ - באתר בשני קודים. רמי (16.12): "פצצה תעלה".
//   עלה ידנית ב-16.12 (claude:mugs-1612) - ההטבה של לרט נגמרה ב-15.12. כאן לתיעוד (מה עלה) ולסיום.
//   הקודים לא במסמך הקרוסלה: שתי "הטבות נוספות" בכרטיס (additionalDiscounts → bizCodes.extraCodes[0/1], לחברים בלבד);
//   הקוד הקבוע Maccabi7 (10%) נשאר. mugs-0101-end (1.1) מסיר את שתיהן - רק אם לא השתנו מאז (עריכה של רמי / חן נשארת).
const MUGS = 'cc8q9fdVBztExczNgUXD';
export const MUGS_EXTRAS = [
  { text: 'כוס אחת ב-40 ₪ (במקום 48 ₪) - עד 31.12', redeemMode: ['online'], code: 'MUG40' },
  { text: '2 כוסות ב-75 ₪ - עד 31.12', redeemMode: ['online'], code: '2MUGS75' },
];
export const MUGS_BEN = {
  "start": "2026-12-16",
  "end": "2026-12-31",
  "badge": "הטבה בלעדית",
  "tag2": "הטבת אונליין · קוד קופון",
  "slideTitle": "2 ב-75 ₪",
  "slideHint": "ספלים שעוצבו במיוחד עבורנו - לכבוד ה-120",
  "slideAbove": "אונליין בקוד קופון",
  "titleBottom": true,
  "slidePrice": "משלוח או איסוף עצמי",
  "sizeExtra": "",
  "more": "לפרטים",
  "prices": [],
  "options": [],
  "after": "",
  "img": "",
  "heroImg": "",
  "bg": "",
  "photo": "images/weekly/bull-mugs-plain.webp",
  "photoBg": "#FACC28",
  "photoH": 300,
  "photoTop": -10,
  "photoLeft": -24,
  "photoFadeBottom": 0,
  "slidePhoto": {
    "photoH": 212,
    "photoTop": 0,
    "photoLeft": 0,
    "photoSideFade": 0,
    "photoFadeBottom": 1,
    "photoBg": "#FACC28"
  },
  "heroWide": "images/weekly/bull-mugs.webp",
  "heroWideRatio": "4/5",
  "title": "2 כוסות ב-75 ₪",
  "titleSub": "או כוס אחת ב-40 ₪",
  "introHead": "ספלי מכבי שעוצבו במיוחד בשבילנו לכבוד ה-120",
  "hint": "Mugs · משלוח בתשלום, או איסוף עצמי מאור יהודה ללא עלות",
  "hintBig": true,
  "intro": "6 ספלי מכבי שעוצבו במיוחד לחברי Yellow Zone, והם זמינים רק בשבועיים האלה. ואפשר גם להדפיס כוסות בהתאמה אישית, עם כל איור או משפט שרוצים - המבצע על כל הכוסות באתר:",
  "gifts": [
    {
      "big": "40 ₪",
      "line": "כוס אחת",
      "sub": "במקום 48 ₪"
    },
    {
      "big": "75 ₪",
      "line": "2 כוסות",
      "sub": "37.5 ₪ לכוס"
    }
  ],
  "shop": {
    "title": "בוחרים כוס",
    "url": "https://www.chenhayek.com/mugs",
    "max": 16,
    "unit": "כוסות",
    "siteName": "באתר Mugs",
    "footTitle": "כל כוס באתר - 40 ₪, ו-2 כוסות - 75 ₪",
    "foot": "המבצע על כל הכוסות - עיצובי מכבי וגם כל השאר. המחיר המחוק הוא המחיר הרגיל באתר. 48 ₪ = המחיר עם ה-10% הקבועים שלכם.",
    "products": [
      {
        "n": "120 שנה למכבי - צהוב",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_be5810d41d00473799737f02a17ec319~mv2.jpeg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/%D7%A1%D7%A4%D7%9C%D7%99-yellowzone-%D7%9C%D7%90%D7%95%D7%94%D7%93%D7%99-%D7%9E%D7%9B%D7%91%D7%99",
        "c": [
          "עיצובי מכבי"
        ]
      },
      {
        "n": "מהיציע - אייקונים",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_127c6e4f6df947ea88727a8a4effe800~mv2.jpeg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/%D7%A1%D7%A4%D7%9C%D7%99-yellowzone-%D7%9C%D7%90%D7%95%D7%94%D7%93%D7%99-%D7%9E%D7%9B%D7%91%D7%99",
        "c": [
          "עיצובי מכבי"
        ]
      },
      {
        "n": "120 שנה למכבי - כחול",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_2439df02a1a24d038e96a64fb97ca877~mv2.jpeg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/%D7%A1%D7%A4%D7%9C%D7%99-yellowzone-%D7%9C%D7%90%D7%95%D7%94%D7%93%D7%99-%D7%9E%D7%9B%D7%91%D7%99",
        "c": [
          "עיצובי מכבי"
        ]
      },
      {
        "n": "הדגל המשובץ",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_77217235918549c1893bcd630735282d~mv2.jpeg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/%D7%A1%D7%A4%D7%9C%D7%99-yellowzone-%D7%9C%D7%90%D7%95%D7%94%D7%93%D7%99-%D7%9E%D7%9B%D7%91%D7%99",
        "c": [
          "עיצובי מכבי"
        ]
      },
      {
        "n": "MTA 1906",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_8f4327fbc75e44b5898d5b79e7eeb96b~mv2.jpeg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/%D7%A1%D7%A4%D7%9C%D7%99-yellowzone-%D7%9C%D7%90%D7%95%D7%94%D7%93%D7%99-%D7%9E%D7%9B%D7%91%D7%99",
        "c": [
          "עיצובי מכבי"
        ]
      },
      {
        "n": "השור של Yellow Zone",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_e1cc23c53e1f4e19ad1088e8e0298011~mv2.jpeg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/%D7%A1%D7%A4%D7%9C%D7%99-yellowzone-%D7%9C%D7%90%D7%95%D7%94%D7%93%D7%99-%D7%9E%D7%9B%D7%91%D7%99",
        "c": [
          "עיצובי מכבי"
        ]
      },
      {
        "n": "ועוד 9 עיצובים לאוהדי מכבי",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_86b071bacfd845cc94ced575ba115d9b~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/%D7%A1%D7%A4%D7%9C%D7%99%D7%9D-%D7%9C%D7%90%D7%95%D7%94%D7%93%D7%99-%D7%9E%D7%9B%D7%91%D7%99-%D7%AA%D7%9C-%D7%90%D7%91%D7%99%D7%91",
        "c": [
          "עיצובי מכבי"
        ]
      },
      {
        "n": "סבתא מספר 1",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_c8b6bea36d844309ba2384c96b1caf56~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/סבתא-מספר-1",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "סבא מספר 1 – אמא אמרה לא? לא שמעתי!",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_150981840e1946adbf59c7bed66e2e49~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/סבא-מספר-1-אמא-אמרה-לא-לא-שמעתי",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "אבא מספר 1",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_8d25060b6b124fb5b2eff25386b575e0~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/אבא-מספר-1",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "סבתא מספר 1 – אכלת? מצוין, יש עוד!",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_62a5d06b09f24dd38b9e3ab90ba7ee35~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/סבתא-מספר-1-אכלת-מצוין-יש-עוד",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "סבא מספר 1",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_9dcc829abfe64b15a9f1e25d4d106c81~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/סבא-מספר-1",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "I LOVE TO FART",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_dbf23e14644045828120f851f394f9b0~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/i-love-to-fart",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "למה את לא מחייכת",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_f4ea8d39516f4d6daea5fcfd69f29abc~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/למה-את-לא-מחייכת",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "כל שאר הכוסות במדיח",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_2f8fe70622f84302b40afa43256ef902~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/כל-שאר-הכוסות-במדיח",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "More Than Anything מכבי תל אביב",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_da037835e061475aa78e8b07167db9cb~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/more-than-anything-מכבי-תל-אביב",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "STUMA",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_0754c5c76aea405bb1eb3a62fd1789b3~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/stuma",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "YALDA KAKA",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_00e787a0d09744089cb696bec6f78721~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/yalda-kaka",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "adobe gpt",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_d23908cfffd24612bb423ef5468988a0~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/adobe-gpt",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "ספל קרמיקה",
        "p": 40,
        "w": 55,
        "img": "https://static.wixstatic.com/media/988d89_b139cac25f414a1f920b90b4e8b89338~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/כוס-קרמיקה",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "משלמים לי על זה",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_229985dac3a24d028deb76aee5977883~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/משלמים-לי-על-זה",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "I LOVE POT",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_808afb966fe54611a7cac907ac4a297f~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/i-love-pot",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "יש לך זכויות יוצרים על הלב שלי",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_193db364533841c79a07e3d2edbb825c~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/יש-לך-זכויות-יוצרים-על-הלב-שלי",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "יאדה יאדה יאדה",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_5241d97f68e4457fbad6565ea2c78223~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/יאדה-יאדה-יאדה",
        "c": [
          "כל הכוסות"
        ]
      },
      {
        "n": "מחרטט בביטחון",
        "p": 40,
        "w": 53,
        "img": "https://static.wixstatic.com/media/988d89_6b4c21278e4f4aa98188e0860b533e1b~mv2.jpg/v1/fit/w_500,h_500,q_90/file.jpg",
        "url": "https://www.chenhayek.com/product-page/מחרטט-בביטחון",
        "c": [
          "כל הכוסות"
        ]
      }
    ],
    "tabs": [
      "עיצובי מכבי",
      "כל הכוסות"
    ]
  },
  "cycNote": "ב-1 וב-16 בכל חודש עולה הטבה בלעדית חדשה, רק לחברי Yellow Zone ולזמן מוגבל.",
  "whereHead": "איפה מממשים?",
  "whereTitle": "באתר",
  "whereSub": "משלוח בתשלום, או איסוף עצמי מאור יהודה ללא עלות",
  "biz": [
    {
      "id": "cc8q9fdVBztExczNgUXD",
      "name": "Mugs",
      "area": "חנות אונליין · איסוף מאור יהודה",
      "logo": "https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/bizUploads%2F054a4fcd-3ef8-4f40-91b4-d2f3afcfeb10%2Flogo_5a6dac03-ce1a-4be9-a1b9-2cfc6d4a919b?alt=media&token=10a54348-698c-401f-9af5-4c4c4a642926"
    }
  ],
  "coupon": {
    "codes": [
      {
        "label": "כוס אחת",
        "sub": "40 ₪",
        "extra": 0
      },
      {
        "label": "2 כוסות",
        "sub": "75 ₪",
        "extra": 1
      }
    ],
    "url": "https://www.chenhayek.com/product-page/%D7%A1%D7%A4%D7%9C%D7%99-yellowzone-%D7%9C%D7%90%D7%95%D7%94%D7%93%D7%99-%D7%9E%D7%9B%D7%91%D7%99",
    "siteLabel": "לכוסות שלנו באתר",
    "siteName": "הכוסות של Yellow Zone באתר",
    "siteText": "6 עיצובי מכבי שעוצבו במיוחד - רק לשבועיים",
    "moreSites": [
      {
        "name": "כל שאר הכוסות באתר",
        "text": "גם עליהן המבצע - 40 ₪ לכוס, 2 ב-75 ₪",
        "url": "https://www.chenhayek.com/mugs"
      }
    ],
    "btn": "לקבלת קודי הקופון",
    "note": "מזינים בקופה באתר את הקוד שמתאים לכמות.",
    "guestLine": "הקוד לחברי Yellow Zone בלבד. מתחברים ומקבלים אותו מיד."
  },
  "moreShop": { "title": "עוד ספלים לאוהדי מכבי", "text": "9 עיצובים נוספים שקבועים באתר של Mugs - גם הם ניתנים לרכישה, וגם עליהם המבצע.", "img": "images/weekly/mugs-maccabi-9.webp", "url": "https://www.chenhayek.com/mugs", "link": "לכל הספלים לאוהדי מכבי", "alt": "ספלים לאוהדי מכבי ת\"א" },
  "howTitle": "איך זה עובד",
  "how": "• בוחרים כוס - אחד מעיצובי מכבי שלנו, או כל כוס אחרת באתר: המבצע על כל הכוסות\n• לוחצים \"לקבלת קודי הקופון\": כוס אחת - קוד אחד, 2 כוסות - קוד אחר\n• מזינים בקופה את הקוד שמתאים · בלי הגבלה\n• משלוח בתשלום, או איסוף עצמי מאור יהודה ללא עלות\n• בתוקף עד {end}",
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

// "האוהד שמאחורי העסק": נתן שף בשרים, 1.1-15.1. רמי אישר את הנוסח ב-29.12. מחליף את כל homeCarousel/current.fan (כמו הדמו fan-natan-preview.html).
export const NATAN_FAN = {
  "soon": {
    "tag": "בקרוב",
    "kicker": "האוהד שמאחורי העסק",
    "title": "מהיציע - אל העסק",
    "line": "הסיפור של האוהדים שמאחורי העסקים"
  },
  "start": "2027-01-01",
  "end": "2027-01-15",
  "biz": "נתן שף בשרים",
  "likeName": "נתן שף בשרים",
  "bizId": "ckyGYDCVoQfeyMsW7HDw",
  "instagram": "https://www.instagram.com/natan_asulin",
  "cover": "images/weekly/fan-natan-duo.jpg",
  "coverShade": "dark",
  "coverPos": "0% 50%",
  "heroImg": "images/weekly/fan-natan-hero.jpg",
  "heroPos": "center top",
  "owner": "נתן",
  "fanTag": "",
  "slideTag": "שער 11 / 8 עליון",
  "showFan": true,
  "cadence": "2 בחודש · הבא ב-{next}",
  "explainTitle": "2 אוהדים עם עסק בכל חודש",
  "title": "מהיציע - אל האש",
  "slideLine": "שף פרטי - לבית ולאירועים",
  "text": "נתן, מכביסט מגיל 6, הוא שף בשרים פרטי ודור שלישי במשפחה של קצבים. הוא מגיע עד אליכם, בכל הארץ, ועושה מהארוחה שואו.",
  "chips": "שף פרטי, אירועים, דור שלישי לקצבים",
  "hasStory": true,
  "quote": "מה מכבי בשבילי?\nמקום הבריחה שלי. אני מרגיש שלם כשאני שם.",
  "sections": [
    {
      "h": "ביציע",
      "p": "רוב הזמן אני משיג כרטיס לשער 11 או ל-8 עליון (כמובן שאם יש אופציה לעשות מנוי, אני הראשון).\nמכבי אצלי בחיים מגיל 6. התאהבתי דרך הקלפים של הסופרגול, ומשם היסטוריה."
    },
    {
      "hl": true,
      "h": "לחברי Yellow Zone",
      "big": "15% הנחה לאירוע מעל 20 אנשים",
      "oneLine": true
    },
    {
      "sep": "ומהיציע - אל השולחן",
      "logo": "https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/bizUploads%2F5877581f-3274-4452-9847-5c67ba93493b%2Fcover_58f53a6e-7a69-4324-8f25-0367cbbf5771?alt=media&token=096f2d1e-e3c9-450d-9a95-280a5a071a84",
      "sub": "שף בשרים פרטי · אירועים פרטיים · כל הארץ",
      "video": {
        "src": "images/weekly/fan-natan-video.mp4",
        "poster": "images/weekly/fan-natan-video.jpg",
        "cap": "נתן על האש - 26 שניות"
      },
      "imgs": [
        {
          "src": "images/weekly/fan-natan-yellow.jpg",
          "cap": "בצהוב, כמו תמיד"
        },
        {
          "src": "images/weekly/fan-natan-board.jpg",
          "cap": "על הקרש"
        },
        {
          "src": "images/weekly/fan-natan-plate.jpg",
          "cap": "מגש הבשרים"
        },
        {
          "src": "images/weekly/fan-natan-starters.jpg",
          "cap": "מנות ראשונות"
        },
        {
          "src": "images/weekly/fan-natan-cut.jpg",
          "cap": "ישר מהאש"
        },
        {
          "src": "images/weekly/fan-natan-table.jpg",
          "cap": "השולחן מוכן"
        },
        {
          "src": "images/weekly/fan-natan-eggplant.jpg",
          "cap": "חצילים"
        },
        {
          "src": "images/weekly/fan-natan-rolls.jpg",
          "cap": "עם פיסטוקים מעל"
        },
        {
          "src": "images/weekly/fan-natan-sweet.jpg",
          "cap": "בטטות"
        },
        {
          "src": "images/weekly/fan-natan-event.jpg",
          "cap": "לפני שמתיישבים"
        },
        {
          "src": "images/weekly/fan-natan-fruit.jpg",
          "cap": "פירות לסיום"
        }
      ]
    },
    {
      "h": "דור שלישי של קצבים",
      "p": "אני דור שלישי במשפחה של קצבים, ולקחתי את זה לכיוון של אוכל ואירועים פרטיים. האירוע הראשון שלי היה לאח של חבר שלי: 70 איש."
    },
    {
      "h": "מה מחכה לכם באירוע",
      "p": "אני מגיע לעשות שואו וחוויה. מהלקוח אני דורש להגיע רעב, עם אנרגיה, ועם צ׳ייסר לסיום.\nאצלי זו הפתעה, אני מפתיע את עצמי מחדש מאירוע לאירוע. דבר אחד בטוח: אני לא מתפשר."
    },
    {
      "h": "הטיפ של נתן",
      "p": "כולם משאירים את הבשרים הטובים לסוף, כשכבר אין מקום בבטן אחרי כל הסלטים והמנות הראשונות. פשוט תשלבו הכול ביחד, קצת מכל דבר"
    },
    {
      "h": "השולחן של זהבי",
      "p": "את מי הייתי מזמין? את השחקן שגדלתי עליו, ערן זהבי. הייתי מגיש לו טורנדו פילה בקר, בליווי כבד אווז ושקדי עגל. שמעו לי ותנסו: זה פשוטו כמשמעו טורנדו בפה.\nואיזה נתח הוא מכבי? כבד אווז. לא כולם אוהבים אותו, הוא יקר ועם נוכחות, ומי שכן אוהב אותו - מבין עניין."
    },
    {
      "h": "למה Yellow Zone",
      "p": "שמעתי על Yellow Zone באינסטגרם, וברגע שהבנתי את המשמעות ידעתי שאני חייב להיות שם. אם אני יכול לפרנס את האחים שלי מהיציע, זה הדבר הראשון שאעשה.\nכבר גרמתי לחברים שלי מהיציע להצטרף ולפרסם את העסק שלהם. כדי שנגדל ביחד, וכי אין לנו מקום אחר. זה הבית שלנו"
    }
  ],
  "stand": "",
  "how": "",
  "why": "",
  "cadenceNote": "כל חודש אנחנו מכירים לכם 2 אוהדים שיש להם עסק - אחד ב-1 ואחד ב-16. הכירו את הסיפור, תנו להם לייק, והבא מגיע ב-{next}.",
  "fanTag2": "לא מנוי",
  "likeText": "בואו נעמוד כל היציע מאחורי נתן ונפרגן לו"
};

// §1070ד — גולפיט: עד 15.1 הכרטיס אומר 11% (רמי, 1.1: "תשנה בינתיים עד שתסתיים ההטבה"). הטקסט נכתב ידנית ב-1.1;
//   ב-16.1 חוזר ל-7% - רק שדה שלא נערך מאז. הקוד (MTA) לא משתנה כאן: העסק משנה את האחוז אצלו.
const GOLFIT = 'Ttdb33hHSjrqUZXDUewg';
export const GOLFIT_CARD = {
  discountText: ['11% הנחה על הכל', '7% הנחה על הכל'],
  discountTextFull: ['11% הנחה עד 15.1 - לא כולל כפל מבצעים', '7% הנחה - לא כולל כפל מבצעים'],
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
  { id: 'mugs-0101-end', day: '2027-01-01', until: '2027-01-05', async run(env, t) {
    const b = await firestoreGetDoc(env, t, `businesses/${MUGS}`);
    const cur = (b && b.fields && b.fields.additionalDiscounts) || [];
    const mine = (x) => MUGS_EXTRAS.some((e) => x && x.code === e.code && x.text === e.text);
    const keep = Array.isArray(cur) ? cur.filter((x) => !mine(x)) : cur;
    if (!Array.isArray(cur) || keep.length === cur.length) return { skipped: 'not_found' };
    await firestorePatch(env, t, `businesses/${MUGS}`, { additionalDiscounts: keep });
    return { removed: cur.length - keep.length, kept: keep.length };
  } },
  { id: 'hen-0212-fan', day: '2026-12-02', until: '2026-12-06', async run(env, t) {
    const c = await firestoreGetDoc(env, t, 'homeCarousel/current');
    const before = c && c.fields && c.fields.fan ? { biz: c.fields.fan.biz || '', start: c.fields.fan.start || '', end: c.fields.fan.end || '' } : {};
    await firestorePatch(env, t, 'homeCarousel/current', { fan: HEN_FAN, updatedAt: new Date(), updatedBy: 'schedule:hen-0212' });
    return { before };
  } },
  { id: 'natan-0101-fan', day: '2027-01-01', until: '2027-01-05', async run(env, t) {
    const c = await firestoreGetDoc(env, t, 'homeCarousel/current');
    const before = c && c.fields && c.fields.fan ? { biz: c.fields.fan.biz || '', start: c.fields.fan.start || '', end: c.fields.fan.end || '' } : {};
    // אם כבר שובץ סיפור אחר שמתחיל מ-1.1 (עריכה ידנית של רמי) - לא דורסים אותו
    if (before.start >= NATAN_FAN.start) return { skipped: 'already_set', before };
    await firestorePatch(env, t, 'homeCarousel/current', { fan: NATAN_FAN, updatedAt: new Date(), updatedBy: 'schedule:natan-0101' });
    return { before };
  } },
  { id: 'goalfit-1601-end', day: '2027-01-16', until: '2027-01-20', async run(env, t) {
    const b = await firestoreGetDoc(env, t, `businesses/${GOLFIT}`);
    const restore = {}, kept = [];
    for (const [k, [now, back]] of Object.entries(GOLFIT_CARD)) { if (b && b.fields[k] === now) restore[k] = back; else kept.push(k); }
    if (Object.keys(restore).length) await firestorePatch(env, t, `businesses/${GOLFIT}`, restore);
    return { restored: Object.keys(restore), kept };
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
