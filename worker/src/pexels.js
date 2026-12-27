const PEXELS_SEARCH_URL = 'https://api.pexels.com/v1/search';
const RESULTS_PER_QUERY = 5;

// תגית עברית (כמו ב-business.html/business-dashboard.html) → מונח חיפוש באנגלית — Pexels היא ספריית
// תמונות סטוק גנרית ומחפשת לפי מושגים ויזואליים באנגלית, לא לפי טקסט עברי חופשי. אותה רשימה בדיוק
// כמו ב-image-fallback-demo.html, כדי שלא תהיה סטייה בין הדמו לבין הקוד האמיתי.
const TAG_TO_QUERY = {
  'מסעדות וברים': 'restaurant bar interior',
  'בתי קפה ומאפיות': 'cafe bakery pastries',
  'קצביות ודגים': 'butcher fish market',
  'קייטרינג ומשלוחים': 'catering food delivery',
  'מתוקים וקינוחים': 'desserts sweets bakery',
  'מוזיקה ודיג\'יי': 'dj music concert',
  'אטרקציות ומתנפחים': 'party inflatable attraction',
  'אוכל ואלכוהול לאירועים': 'event catering bar drinks',
  'צילום ומדיה': 'photography camera studio',
  'הפקה, עיצוב וציוד לאירועים': 'event production equipment rental',
  'מקומות אירוח': 'event venue garden pool party',
  'מוסכים וחלקי חילוף': 'car garage mechanic auto parts',
  'מצברים וחשמלאות': 'car battery electrician',
  'ציוד ואביזרי רכיבה': 'motorcycle riding gear',
  'ציוד ואביזרים לרכב, לשטח ולרכיבה': 'off road 4x4 overland gear',   // §644
  'שליחויות ולוגיסטיקה': 'delivery logistics van',
  'שירותי דרך וגרר': 'tow truck roadside assistance',
  'מכירת רכבים וסוכנויות': 'car dealership showroom',
  'בנייה ושיפוצים': 'construction renovation tools',
  'הנדימן': 'handyman home repair tools',   // §853
  'נגרות וריהוט': 'carpentry furniture workshop',
  'טקסטיל וכלי בית': 'home textile bedding towels kitchenware',
  'עיצוב ופיתוח גינות': 'garden landscaping design',
  'ניקיון ואחזקה': 'cleaning service home',
  'הדברה ומנעולנים': 'pest control locksmith',
  'עבודת גינון והדברה': 'gardening pest control service',
  'חשמל, מיזוג אוויר ומנעולנים': 'electrician air conditioning technician',
  'חנות חיות': 'pet shop supplies store',
  'נדל״ן - קבלנים ויזמים': 'real estate construction apartment building',
  'בגדים ואופנה': 'fashion clothing store',
  'תכשיטים ויהלומים': 'jewelry diamonds store',
  'משקפיים ואביזרי אופנה': 'eyewear glasses store',
  'מספרות וטיפוח': 'hair salon barber',
  'מרפאות ורופאים': 'medical clinic doctor',
  'עיסוי ורפואה משלימה': 'massage therapy wellness',
  'קעקועים': 'tattoo studio',
  'חנויות ספורט ובריכות': 'sports store swimming pool',
  'גלישה': 'surfing surf shop board',
  'אטרקציות ופנאי': 'leisure activity fun',
  'כושר ותזונה': 'gym fitness nutrition',
  'פיתוח ואוטומציות': 'software development coding',
  'בניית אתרים ועיצוב גרפי': 'web design digital agency',
  'חבילות תקשורת וסלולר': 'mobile phone telecom',
  'מחשוב ומעבדות תיקון': 'computer repair lab',
  'חנות טלפונים': 'phone store electronics',
  'עורכי דין ומשפט': 'law office lawyer',
  'סוכני ביטוח': 'insurance agent office',
  'ייעוץ משכנתאות ופיננסים': 'financial advisor mortgage',
  'רואי חשבון ומיסוי': 'accountant tax office',
  'קייטרינג ושף פרטי': 'private chef catering',   // §644
  'מתוקים, פיצוחים ופירות יבשים': 'nuts dried fruit sweets shop',   // §644
  'יין ואלכוהול': 'whisky wine liquor bottles',   // §824
  'מכולות וקיוסקים': 'convenience store kiosk grocery',   // §824
  'מוסכים, פחחות וחלקי חילוף': 'car garage body shop auto parts',   // §644
  'הובלות ומנופים': 'moving truck crane furniture lift',   // §644
  'אלומיניום, חלונות ותריסים': 'aluminum windows shutters installation',   // §644
  'חשמל, גז, מים, מיזוג ומנעולנים': 'home technician electrician plumber',   // §644
  'אבטחה, תקשורת ומערכות חכמות': 'security cameras smart home system',   // §644
  'חיות מחמד - חנויות ואילוף': 'pet shop dog training',   // §644
  'מתנות ומארזים': 'gift boxes present wrapping',   // §644
  'פרחים ובלונים': 'flower bouquet balloons',   // §644
  'הדפסה אישית ומוצרי פרסום': 'custom printed mugs merchandise',   // §644
  'אימון אישי, סטודיו כושר ושיקום': 'personal trainer fitness studio',   // §644
  'פיתוח, אוטומציות ובינה מלאכותית': 'software development artificial intelligence',   // §644
  'תוכנות ואפליקציות לעסקים': 'business app dashboard laptop',   // §1053
  'ייעוץ עסקי, פיננסי ומשכנתאות': 'business consultant financial advisor',   // §644
  'רואי חשבון ויועצי מס': 'accountant tax office',   // §644
  'נדל״ן - תיווך, יזמות ושמאות': 'real estate agent apartment building',   // §644
};

// תמונת ברירת מחדל לעסק שלא העלה תמונה משלו — מחפשת לפי התגית הספציפית של העסק (לא הקטגוריה
// הרחבה), כי Pexels היא ספריית תמונות סטוק גנרית ולא מכירה את העסק עצמו. מחזירה כמה מועמדות
// כדי שמנהל יבחר את המתאימה ביותר (ר' docs/PROJECT_CONTEXT.md — אישור עצמאי, לא דרך pendingChanges).
export async function suggestFallbackImages(env, tag) {
  // "modern professional" מוסיף הטיה בדירוג הרלוונטיות של Pexels לכיוון תמונות עדכניות וברמה
  // מקצועית — בלי זה התוצאות נוטות להיות ישנות/גנריות מדי לקהל היעד (ר' docs/PROJECT_CONTEXT.md).
  const query = `${TAG_TO_QUERY[tag] || tag} modern professional`;
  const resp = await fetch(
    `${PEXELS_SEARCH_URL}?query=${encodeURIComponent(query)}&per_page=${RESULTS_PER_QUERY}&orientation=landscape`,
    { headers: { Authorization: env.PEXELS_API_KEY } }
  );
  if (!resp.ok) throw new Error('pexels_call_failed: ' + (await resp.text()));

  const data = await resp.json();
  const photos = data.photos || [];
  return photos.map((p) => ({
    url:       p.src.large,
    thumbUrl:  p.src.medium,
    credit:    p.photographer,
    creditUrl: p.photographer_url || p.url,
  }));
}
