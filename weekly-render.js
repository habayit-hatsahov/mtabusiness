/* weekly-render.js - §539/§610: הקרוסלה בדף הבית (הטבה בלעדית · האוהד שמאחורי העסק · מי אנחנו ·
   איך מממשים · לבעלי עסקים · תביאו את החבר'ה).
   מקור אחד לעיצוב ולתוכן: home.html מרנדר מכאן, ו-admin-carousel.html מרנדר מכאן את התצוגה
   המקדימה - כדי שמה שעורכים שם ייראה בול כמו בדף הבית.
   §610 - באוויר: התוכן ב-homeCarousel/current (קריאה לכולם, כתיבה למנהל). DEFAULTS כאן = הנוסח המאושר,
   והוא מה שמוצג עד שהמסמך מגיע (או אם הקריאה נכשלה) - הקרוסלה אף פעם לא ריקה. המסמך האחרון נשמר
   בטלפון (CACHE) כדי שהפתיחה הבאה תצייר אותו מיד, בלי קפיצה מהנוסח הישן לחדש. */
(function () {
  'use strict';
  var KEY = 'wkDemoData34';          // דמו ישן - לא בשימוש בדף הבית
  var CACHE = 'hb_wk_cache';
  var STORAGE = 'https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/';
  var IMG = {
    patrix: STORAGE + 'businesses%2FPSp6yTsBMgJv2u6H6u7f%2FcoverPhoto_1788329641575?alt=media&token=c4e8f62c-8bfc-4130-9f8e-e3384478950c',
    chompy: STORAGE + 'businesses%2Fa1QIIkYOZBGdWKpLTkKe%2Flogo_1787466418285_thumb?alt=media&token=869d67b7-fe6d-44c8-b299-8faf901f796f',
    casual: STORAGE + 'businesses%2F20rLIqD5Pym3Tt3h3kXZ%2FlogoThumb_1791410240041.webp?alt=media&token=9cfff386-e684-496e-a476-f569c3166177'
  };
  // עסקים שמוכרים לדמו (שם → מזהה/תמונה), כדי שבחירה בשם בדמו הניהול תפתח את הכרטיס האמיתי
  var KNOWN = {
    'פטריקס פארק רחובות': { id: 'PSp6yTsBMgJv2u6H6u7f', cover: IMG.patrix },
    "צ'ומפי": { id: 'a1QIIkYOZBGdWKpLTkKe', logo: IMG.chompy, area: 'ירושלים · רחובות' },
    'Casual tattoo': { id: '20rLIqD5Pym3Tt3h3kXZ', logo: IMG.casual, area: 'רחובות' },
    'אולטראס טאטו': { id: 'AmOjD8WcCP3Zw5SvdDHh' },
    'Kind tattoo shop': { id: 'VLGLZPgme3rNgsG72z57', logo: STORAGE + 'bizUploads%2F183513db-16b1-4bf5-830b-34364f4c10ba%2Flogo_ffcf5294-0ad1-418a-8aed-efd545607fe6?alt=media&token=e95678c8-e145-485f-b985-7315fcc6b6b4' },
    'לארט אופנועים - LS2': { id: 'Tk69An2mwkpNMSjZYVEa' }
  };

  // ── שלושה כיווני נוסח ל"מי אנחנו" (§539 סבב 6; נכתבו מחדש 24.10 לפי הנקודות של רמי: למה קם,
  //    הערך לקהילה, לאוהד, לעסק, בחינם, מה יש בפנים). שורות שמתחילות ב-"• " מוצגות כרשימה.
  var US_DIRS = {
    // א - הכיוון שרמי בחר (24.10), מחובר עם ב: הציטוט, "למה זה חשוב", ההיכרות והבמה
    // (רמי, 24.10) "אוהדים קונים מאוהדים" ביחד בשורה האחרונה - ירידת שורה אחרי המקף
    a: { slideLine: 'קונים כחול צהוב -\nאוהדים קונים מאוהדים', heroTag: 'אוהד שקונה מאוהד - מקבל יותר', quote: 'ביציע אנחנו עומדים כתף אל כתף. כאן זה ממשיך גם ביום-יום.', sections: [
      { h: 'איך זה התחיל', p: 'מחוויות אישיות: שוב ושוב עבדנו עם בעלי מקצוע שהם אוהדי מכבי - ותמיד קיבלנו קצת יותר. הנחה בלי שביקשנו, שירות מעל המצופה וחוויה טובה. Yellow Zone קמה כדי שכל אוהד ייהנה מזה.' },
      { h: 'למה זה חשוב', p: 'כל קנייה אצל אוהד מחזקת עוד משפחה מהיציע. ככה בונים קהילה - לא רק ב-90 דקות.' },
      { h: 'מה זה נותן לכם', p: '• הטבה אמיתית כמעט אצל כל עסק\n• בעל עסק שמבין אתכם מהמשפט הראשון\n• היכרות עם האנשים שמאחורי העסקים\n• כסף שנשאר בתוך המשפחה הצהובה' },
      { h: 'ולבעלי העסקים', p: '• לקוחות שכיף לעבוד איתם - ושחוזרים\n• חיבורים עם בעלי מקצוע אוהדים\n• הזדמנויות עסקיות מתוך הקהילה\n• במה בראש דף הבית - פעמיים בחודש' },
      { h: 'מה קורה כאן', p: '• מעל 100 עסקים של אוהדים, כל אחד באישור הצוות\n• פעמיים בחודש - הטבה בלעדית חדשה\n• פעמיים בחודש - מכירים את האוהד שמאחורי העסק' },
      // (רמי, 24.10) "ההרשמה סגורה - רק לצהובים, ועוברים אימות"
      { h: 'הרשמה סגורה', p: 'רק לצהובים: כל אוהד וכל עסק עוברים אימות לפני שהם בפנים.' },
      { h: 'כמה זה עולה?', p: 'כלום. בחינם לאוהדים ולעסקים - בלי אותיות קטנות.' }
    ] },
    b: { slideLine: 'כשאוהדים קונים מאוהדים - כולנו מרוויחים', heroTag: 'הקהילה הצהובה, גם מחוץ למגרש', quote: 'ביציע אנחנו עומדים כתף אל כתף. כאן זה ממשיך גם ביום-יום.', sections: [
      { h: 'למה זה חשוב', p: 'כל קנייה אצל אוהד מחזקת עוד משפחה מהיציע. ככה בונים קהילה - לא רק ב-90 דקות. והכול התחיל מחוויות שלנו: אצל בעלי מקצוע אוהדי מכבי תמיד קיבלנו קצת יותר.' },
      { h: 'לאוהד', p: '• הטבות אצל עסקים של אוהדים\n• שירות של "אחד משלנו"\n• היכרות עם האנשים שמאחורי העסקים' },
      { h: 'לעסק', p: '• לקוחות מהקהילה, שכיף לעבוד איתם\n• חיבורים עם בעלי מקצוע כמוך\n• במה: פעמיים בחודש עסק אחר בראש דף הבית' },
      { h: 'מה מחכה לכם בפנים', p: '• מעל 100 עסקים של אוהדים\n• הטבה בלעדית שמתחלפת כל חצי חודש\n• "האוהד שמאחורי העסק" - 2 סיפורים בחודש' },
      { h: 'ובחינם', p: 'לאוהדים ולעסקים. בלי אותיות קטנות.' }
    ] },
    c: { slideLine: 'עסקים של אוהדים. הטבות לאוהדים. בחינם.', heroTag: 'עסקים של אוהדים. הטבות לאוהדים. בחינם.', sections: [
      { h: 'בשורה אחת', p: 'גילינו שוב ושוב שאצל בעל מקצוע שהוא אוהד מכבי מקבלים יותר - הנחה, יחס, חוויה. אז ריכזנו את כולם במקום אחד.' },
      { h: 'אוהד מקבל', p: '• הטבות אצל מעל 100 עסקים\n• הטבה בלעדית חדשה כל חצי חודש\n• עסק שמדבר את השפה שלו' },
      { h: 'עסק מקבל', p: '• לקוחות שכיף לעבוד איתם\n• חיבורים והזדמנויות עסקיות בקהילה\n• במה בראש דף הבית - פעמיים בחודש' },
      { h: 'כמה זה עולה?', p: 'כלום. בחינם לאוהדים ולעסקים.' }
    ] }
  };

  function DEFAULTS() {
    return {
      ben: {
        // (רמי, 24.10) בינתיים רק "בקרוב" - null = מציגים את ההטבה עצמה
        // הלוגיקה (רמי, 24.10): 2 הטבות בחודש - אחת עולה ב-1 ואחת ב-16, וכל אחת בתוקף חצי חודש
        soon: { tag: 'בקרוב', kicker: 'הטבות בלעדיות לזמן מוגבל', title: '2 הטבות בלעדיות בכל חודש',
          // (רמי, 24.10) "יותר מדי תוכן על הכרטיס" - קוצר
          line: 'ב-1 וב-16 - הטבה חדשה לחצי חודש' },
        badge: 'הטבה בלעדית משתנה', tag2: 'מבצע השקה',
        slideTitle: 'קעקוע של מכבי במחיר מוזל',
        hint: '{n} מקעקעים מאזורים שונים',   // רמז בתיבה במקום השמות; {n} = מספר המקומות (רמי, 24.10) - דמו: להשוואה בין חלופות לתיבה
        explainTitle: 'הטבה בלעדית שמתחלפת כל חצי חודש',
        explain: 'ב-1 וב-16 בכל חודש - הטבה בלעדית חדשה, רק לחברי Yellow Zone ורק לזמן מוגבל.',
        title: 'קעקוע של מכבי',
        // §610 (רמי, 25.10) ההטבה - סמל מכבי או כיתוב, עד 6 או עד 12 ס"מ; הכיתוב MACCABI כדוגמה
        intro: 'סמל מכבי או כיתוב, עד 6 ס"מ או עד 12 ס"מ - במחיר מיוחד לחברי Yellow Zone, לזמן מוגבל.',
        options: [{ label: 'סמל מכבי', img: 'images/weekly/emblem-bg.png' }, { label: 'או כיתוב, למשל', text: 'MACCABI' }],
        prices: [{ size: 'עד 6 ס"מ', price: '400 ₪', was: '' }, { size: 'עד 12 ס"מ', price: '800 ₪', was: '' }],
        after: 'רוצים להוסיף דמות, סקיצה או כיתוב נוסף? 20% הנחה על התוספת.',
        whereTitle: 'איפה מממשים', bizNoun: 'מקעקעים',
        // (רמי, 25.10) מעל הרשימה, כהנעה לפעולה - לפנות למקעקע שבוחרים
        howTo: 'בחרו את המקעקע הקרוב אליכם, לחצו על הכרטיס שלו ופנו אליו ישירות לקביעת תור:',
        // (רמי, 24.10) בחוץ: "+ הנחה על תוספות" אחרי הגדלים, "לפרטים" ליד החץ, השור עם סמל מכבי על הזרוע.
        // התמונות - הדמיה זמנית (סמל מכבי הודבק על הזרוע של השור); השור המקעקע בפנים - ממתין לתמונה מרמי.
        sizeExtra: '+ הנחה על תוספות', more: 'לפרטים',
        slidePrice: 'קעקוע מכבי החל מ-400 ₪',   // §610 (רמי) משפט אחד במקום "400-800 ₪" + התנאים; ריק = הטווח
        bg: '',   // §610 (רמי, 25.10) "תוריד את הסמל של מכבי" - היה images/weekly/emblem-bg.png
        img: '', heroImg: '',   // (רמי, 24.10) השור הורד - בלי תמונה בתיבה ובגיליון
        // §610ג (רמי, 25.10) השור עם הכובע (סמל מכבי) וקעקוע מכבי על הזרוע - בצד שמאל, כמו בשאר התיבות. רקע התמונה
        // (#EAB900) הוזז כולו ל-#FFD205 (הצהוב האחד של הקרוסלה). הראש (קרניים-סנטר) ~78px ובאותו גובה כמו בשאר
        // השוורים (נמדד זה לצד זה) - לכן התמונה (חצי גוף) לא מגיעה לתחתית, והחלק התחתון שלה נמוג לרקע.
        photo: 'images/weekly/bull-ben2.jpg', photoBg: '#FFD205', photoH: 204, photoTop: -2, photoLeft: -32, photoFadeBottom: 34,
        // §617 (רמי, 26.10) "שהשור יגיע עד למטה של הריבוע" - בתיבה בחוץ בלבד: גדל מעט (204→232) ומגיע עד התחתית
        // (228 במחשב, 212 בטלפון), בלי דהייה. שדה נפרד כי photoH/photoTop/photoLeft שמורים גם ב-homeCarousel/current
        // (העורך לא נוגע בהם) ומשמשים את ראש הגיליון, שנשאר כמו שהיה.
        slidePhoto: { photoH: 232, photoTop: -4, photoLeft: -50, photoFadeBottom: 0 },
        howTitle: 'איך זה עובד',
        how: '• ההטבה לכל מי שקובע תור לקעקוע אצל אחד המקעקעים, עד {end}\n• את הכול - העיצוב, המועד והתשלום - סוגרים ישירות מול המקעקע\n• לוחצים על הכרטיס של המקעקע ופונים אליו',
        // §610 (רמי, 25.10) ההטבה הראשונה עולה בהשקה ורצה עד 15.11 (לא חצי חודש). מחוץ לתאריכים - "בקרוב".
        start: '2026-10-25', end: '2026-11-15',
        // §610 - מזהה, לוגו ואזור מהרשומות (bizPublic: logoThumb||logo, ערי הסניפים), לא מהקוד. העורך בניהול
        // מרענן אותם בכל שמירה. (רמי, 25.10) נוסף סטודיו מון צ׳יילד - 5 מקעקעים, בלי מקום שמור.
        biz: [
          { id: 'a1QIIkYOZBGdWKpLTkKe', name: "צ'ומפי", area: 'ירושלים', logo: IMG.chompy },
          { id: '20rLIqD5Pym3Tt3h3kXZ', name: 'Casual tattoo', area: 'רחובות', logo: IMG.casual },
          // (רמי, 25.10) אזור השרון; הלוגו - התמונה השחורה "logo (3).png" מהגלריה שלו (ברשומה אין לוגו)
          { id: 'AmOjD8WcCP3Zw5SvdDHh', name: 'אולטראס טאטו', area: 'אזור השרון', logo: 'https://firebasestorage.googleapis.com/v0/b/habayit-hatsahov.firebasestorage.app/o/businesses%2FAmOjD8WcCP3Zw5SvdDHh%2Fgallery_1792489257260_0?alt=media&token=8993ef10-23f0-4d5f-9ede-ea31bc0387ab' },
          { id: 'VLGLZPgme3rNgsG72z57', name: 'Kind tattoo shop', area: 'תל אביב', logo: STORAGE + 'bizUploads%2F183513db-16b1-4bf5-830b-34364f4c10ba%2Flogo_ffcf5294-0ad1-418a-8aed-efd545607fe6?alt=media&token=e95678c8-e145-485f-b985-7315fcc6b6b4' },
          { id: 'NdnAHxqCeXY3qcWpAq7l', name: 'סטודיו מון צ׳יילד', area: 'תל אביב', logo: STORAGE + 'bizUploads%2F74f12f89-4b06-4adf-b076-93cbf338a66c%2Flogo_e8c14595-0307-4a9e-ab0b-f1cfb3af1403?alt=media&token=aff96099-eb2d-4274-8df9-12da83a127b3' }
        ]
      },
      fan: {
        soon: { tag: 'בקרוב', kicker: 'האוהד שמאחורי העסק', title: 'מהיציע - אל העסק',
          line: 'הסיפור של האוהדים שמאחורי העסקים' },
        start: '2026-10-25', end: '2026-11-15',   // §610 - עולה יחד עם ההטבה
        biz: 'פטריקס פארק רחובות', bizId: 'PSp6yTsBMgJv2u6H6u7f', cover: IMG.patrix,
        heroImg: 'images/weekly/fan-doron.jpg',   // (רמי, 25.10) התמונה שלו ביציע - בראש הגיליון
        owner: 'דורון אלטל', fanTag: 'מנוי מכבי ת"א בכדורגל', showFan: true,
        cadence: '2 בחודש · הבא ב-{next}',
        explainTitle: '2 אוהדים עם עסק בכל חודש',
        title: 'מהיציע אל הבר',
        slideLine: 'מהיציע אל הבר - פאב-מסעדה עם ליין אחר בכל ערב',
        text: 'דורון אלטל, מנוי של מכבי מגיל 4, פתח לפני 7 שנים ברחובות את פטריקס - בר-מסעדה כשר עם ליין אחר בכל ערב.',
        chips: 'בר · מסעדה, רחובות, כשר, א-ה מ-18:00 · ש מ-20:30',
        // §610 - הסיפור = ציטוט + סעיפים חופשיים (כמו בתוכן הקבוע), מהתשובות של דורון (25.10)
        hasStory: true, quote: 'מכבי בשבילי זה דרך חיים - אהבה ללא גבולות.',
        sections: [
          { h: 'ביציע', p: 'מיום שנולדתי אבא שלי, זיכרונו לברכה, השריש בי את המכביזם - ומגיל 4 אני מנוי. מהיום שמכבי משחקים בבלומפילד אני ביציע כסף, שורה 1, עם החברים לשורה: יעקב ברדוגו, יוסי עטיה - האיש והאגדה, מאור מוגרבי, אוחיון המשוגע ועוד.' },
          { h: 'הרגע שלא יישכח', p: 'חד-משמעית - הגול של ערן ב-3-2.' },
          { h: 'איך נולד פטריקס', p: 'פתחתי את פטריקס ברחובות לפני 7 שנים. הלוגו של הרשת היה כוכב אדום - הפכתי עולמות ושיניתי אותו מול הרשת. בשום מצב לא נכנס לי אדום לעסק!' },
          { h: 'מה מחכה לכם בפטריקס', p: '• משדרים כל משחק של מכבי, עם סאונד לכל הקהל\n• בכל גול של מכבי - צ׳ייסרים על חשבון הבית לכל מי שבמקום\n• 20 ברזים של בירה מהחבית ותפריט עשיר\n• כשר בהשגחת רבנות רחובות, סגור בשבת; בשר חלק וירקות גוש קטיף\n• כל ערב משהו אחר: זמרים ביוונית ובמזרחית, די-ג׳ייז וקריוקי' },
          { h: 'למה לבוא', p: 'אוכל טרי, כשר וטעים - ולפני הכול יחס אישי, שירות מנצח ואווירה פגז.' }
        ],
        stand: '', how: '', why: '',
        cadenceNote: 'כל חודש אנחנו מכירים לכם 2 אוהדים שיש להם עסק - אחד ב-1 ואחד ב-16. הכירו את הסיפור, תנו להם לייק, והבא מגיע ב-{next}.'
      },
      usDir: 'a',
      pages: {
        // (רמי, 24.10) עד ההשקה - תיבה אחת במקום שתי תיבות "בקרוב" (ההטבה + האוהד שמאחורי העסק):
        // "פעמיים בחודש" ואז מה עושים, נפתחת להסבר קצר. מוצגת כל עוד ben.soon וגם fan.soon (ר' order).
        launch: {
          theme: 'yellow', badge: 'בקרוב', badgeInline: true, slideTitle: 'פעמיים בחודש',
          // (רמי, 24.10) "הכיתוב למטה לא ברור" - שתי שורות קצרות, אחת לכל דבר
          slideLine: 'הטבה בלעדית חדשה\n+ מכירים אוהד עם עסק',
          photo: 'images/weekly/bull-drum2.jpg', photoBg: '#FFD205', photoFade: 60, photoH: 285, photoTop: -22, photoLeft: 0,   // (רמי) "יש קו והצהוב משתנה": התמונה צמודה לשפת התיבה, והצד הימני נמוג לצבע שבקצה התמונה
          heroWho: 'מתחילים בהשקה', heroTitle: 'פעמיים בחודש', heroTag: 'הטבה בלעדית חדשה\nאוהד עם עסק שכדאי להכיר',   // (רמי) לא באותה שורה
          sections: [
            { h: 'הטבה בלעדית משתנה', p: '• ב-1 וב-16 בחודש עולה הטבה חדשה\n• הטבה אטרקטיבית ובלעדית - רק לחברי Yellow Zone\n• כל הטבה בתוקף חצי חודש - ואז מתחלפת' },
            // (רמי) "תאחד בנקודות" - באותו מבנה כמו ההטבה
            { h: 'האוהד שמאחורי העסק', p: '• ב-1 וב-16 בחודש - אוהד חדש עם עסק\n• הסיפור שלו והיציע שלו\n• העסק שלו - ולמה כדאי להכיר' },
            { h: 'יש לכם עסק?', p: 'רוצים לתת הטבה בלעדית או להופיע כאוהד שמאחורי העסק? מסמנים עניין בטופס ההרשמה או ב"האזור שלי".' }
          ],
          cta: { label: '', act: '' }
        },
        us: pageFromDir('a'),
        redeem: {
          // למשתמשים ולבעלי עסקים - המדריך מכוון גם את בעל העסק (רמי, 24.10)
          // (רמי, 24.10) השור עם הלפיד בצד שמאל. שולי התמונה בצד הטקסט כחולים (עשן), ולכן התיבה כחולה
          // (slideTheme - גם בראש הגיליון). התווית הוחזרה (רמי), הכיתוב בחוץ קוצר.
          theme: 'soft', slideTheme: 'navy', badge: 'לאוהדים ולעסקים', slideTitle: 'איך מממשים הטבה?', slideLine: 'בחנות, במעמד המכירה\nאו באתר',
          photo: 'images/weekly/bull-flare.jpg', photoBg: '#1A3B80', photoFade: 70, photoH: 330, photoTop: -20, photoLeft: 0,
          heroWho: 'מדריך קצר', heroTitle: 'איך מממשים הטבה', heroTag: '2 צעדים - וההטבה אצלכם', steps: true,
          // (רמי, 24.10) "ממוקד, לפי נקודות, לפי התהליך - קצר, קולע ופשוט, בלי לוותר על פרטים":
          // שלושת המסלולים (חנות / בעל מקצוע / אתר) נכנסו לצעד 2 כנקודות, ומה בודקים - צעד 3
          // (רמי, 25.10 - נוסח מאושר) הכפתור "לקבלת ההטבה"; בחנות - המסך עצמו, לא צילום; במעמד המכירה /
          // השירות - בפגישה המסך, בטלפון/וואטסאפ צילום מסך כשבעל העסק מבקש
          // (רמי, 25.10) לאוהד - רק 2 הצעדים: "מה בודקים" ודוגמת תעודת החבר הורדו (הם לבעל העסק, במדריך שלו)
          sections: [
            // (רמי, 25.10) כמו בתפריט הצד ובכרטיס העסק
            { h: 'נכנסים לכרטיס העסק', p: 'לוחצים "לקבלת ההטבה" - נפתחת תעודת החבר, ומתחתיה פס כחול עם שם העסק ושעון חי. בהטבה באתר בלבד הכפתור נקרא "לקבלת קוד הקופון".' },
            { h: 'מממשים לפי איפה שקונים', p: '• בחנות - מציגים בקופה את המסך עצמו (לא צילום מסך)\n• במעמד המכירה / השירות - בפגישה מציגים את המסך; בטלפון או בוואטסאפ - שולחים בוואטסאפ צילום מסך כשבעל העסק מבקש\n• באתר - מעתיקים את קוד הקופון, לוחצים "לרכישה באתר" ומדביקים את הקוד בהזמנה' }
          ],
          // דוגמת תעודת החבר - הורדה (רמי, 25.10); exBiz ריק = בלי דוגמה
          exTitle: 'ככה נראית תעודת החבר', exBiz: '',
          exCap: 'דוגמה: צילום מסך למימוש אצל {biz}. נותן השירות רואה את שם העסק שלו ואת השעה העדכנית בעת הרכישה.',   // {biz} = שם העסק בדוגמה
          // לבעל העסק: המדריך להורדה באזור האישי של העסק - קיים (biz-guides.js → redemption-guide.html, §507)
          bizNote: 'יש לכם עסק? המדריך שלכם ב"האזור שלי" ← "העסק שלי".',   // (רמי, 25.10) קוצר
          note: 'משהו לא עבד? כתבו לנו ב"האזור שלי" ← "הודעות".',
          cta: { label: '', act: '' }
        },
        forbiz: {
          // (רמי, 24.10) התמונה מדף הנחיתה - האוהדים בבר, האריח שפונה לבעלי עסקים
          // (רמי, 24.10) במקום תמונת הבר - השור בעל המקצוע, על רקע צהוב, כמו שאר השוורים
          photo: 'images/weekly/bull-worker3.jpg', photoBg: '#FFD205', photoFade: 30, photoH: 350, photoTop: -10, photoLeft: 8,
          // (רמי, 24.10) התווית בחוץ "לא יפה שם" - רק בגיליון (noSlideBadge)
          theme: 'yellow', badge: 'לבעלי עסקים', noSlideBadge: true, slideTitle: 'יש לכם עסק?', slideLine: 'לקוחות, חיבורים והזדמנויות - והרישום בחינם',
          // (רמי) "לבעלי עסקים" הופיע פעמיים בראש הגיליון - נשארת רק התווית
          heroWho: '', heroTitle: 'העסק שלכם ב-Yellow Zone', heroTag: 'אוהדים קונים מאוהדים',
          // הערך לעסק (רמי, 24.10): הזדמנויות עסקיות, חיבורים עם בעלי מקצוע, הלקוחות, רישום בחינם
          sections: [
            { h: 'מה מקבלים', p: '• לקוחות מהקהילה - אוהדים שכיף לעבוד איתם, ושחוזרים\n• חיבורים עם בעלי מקצוע אוהדים כמוך\n• הזדמנויות עסקיות ושיתופי פעולה בתוך הקהילה\n• כרטיס עסק באפליקציה עם תמונות, פרטים וההטבה שלכם' },
            // רמי, 24.10 - סטטיסטיקות ירדו (עוד אין); "המלצות" = טיפים לחשיפה
            { h: 'בניהול העסק שלכם', p: '• עריכה זמינה בכל רגע - תמונות, פרטים והטבה\n• טיפים לקבלת חשיפה גדולה וקידום העסק' },
            // (רמי, 24.10) "הרשמה סגורה - אוהדים אמיתיים"
            { h: 'איך מצטרפים', p: 'ההרשמה סגורה - רק לאוהדים אמיתיים. ממלאים טופס קצר עם פרטי העסק וההטבה. הצוות עובר ומאשר, ואז העסק עולה לאוויר. הרישום בחינם.' },
            { h: 'להופיע בראש דף הבית', p: 'פעמיים בחודש אנחנו מציגים בראש דף הבית הטבה בלעדית ועסק של אוהד עם הסיפור שלו. רוצים להשתתף? מסמנים עניין בטופס או ב"האזור שלי".' }
          ],
          cta: { label: 'לרישום העסק - בחינם', act: 'bizSignup' }
        },
        invite: {
          // "שתפו ועקבו" (רמי, 24.10) - שיתוף + מעקב ברשתות באותה תיבה, לא תיבה שביעית
          // (רמי, 24.10) "תביאו את החבר'ה" - ההזמנה במרכז, העקיבה ברשתות בפנים מתחת לכפתורי השיתוף;
          // השור עם הטלפון בצד שמאל, כמו ב"מי אנחנו" (רקע התמונה #FFD205)
          theme: 'yellow', badge: 'קהילה', slideTitle: 'תביאו את החבר\'ה', slideLine: 'שתפו את האפליקציה\nעם אוהד שעוד לא כאן',
          photo: 'images/weekly/bull-phone.jpg?v=2', photoBg: '#FFD205', photoH: 290, photoTop: -25, photoLeft: 18,
          heroWho: 'שתפו ועקבו', heroTitle: 'תביאו את החבר\'ה', heroTag: 'כל מי שמצטרף מחזק את כולנו',
          followTitle: 'עקבו אחרינו',   // כתובת ריקה = הכפתור לא מוצג
          follow: [{ label: 'אינסטגרם', url: 'https://www.instagram.com/Yellowzone.mta' }, { label: 'פייסבוק', url: 'https://www.facebook.com/profile.php?id=61593146773605' }],
          sections: [
            { h: 'חבר אוהד', p: 'כל אוהד שמצטרף מחזק את העסקים של כולנו - ומקבל הטבות אצלם.' },
            { h: 'מכירים אוהד עם עסק?', p: 'שלחו לו - כל עסק חדש זה עוד הטבה לקהילה.' }
          ],
          cta: { label: 'שיתוף לחבר אוהד', act: 'shareFan' },
          cta2: { label: 'שיתוף לאוהד בעל עסק', act: 'shareBiz' },
          fanText: 'אוהדי מכבי קונים כחול-צהוב 💛\nכל העסקים של אוהדי מכבי תל אביב במקום אחד - עם הטבות בלעדיות לחברים. מורידים ונרשמים:',
          bizText: 'יש לך עסק ואתה אוהד מכבי? 💛\nב-Yellow Zone העסקים של האוהדים מגיעים לאוהדים, עם הטבה לחברי הקהילה. נרשמים בכמה דקות:'
        }
      },
      future: {}
    };
  }
  function pageFromDir(d) {
    var v = US_DIRS[d];
    // (רמי, 24.10) המגפון ירד - השור עם שלט Yellow Zone כרקע. רקע התמונה צהוב, ולכן התיבה צהובה
    // באותו גוון (photoBg) והטקסט כחול; הלוגו ירד - הוא כבר על השלט שהשור מחזיק.
    return { theme: 'yellow', badge: '', logo: false, slideTitle: 'מי אנחנו? ', slideAccent: 'Yellow Zone', slideLine: v.slideLine,
      heroWho: 'מי אנחנו', heroTitle: 'Yellow Zone', heroTag: v.heroTag, tagBottom: true, quote: v.quote || '',
      sections: v.sections.map(function (s) { return { h: s.h, p: s.p }; }),
      photo: 'images/weekly/bull-yz2.jpg', photoBg: '#FFD205', photoH: 373, photoTop: -32, photoLeft: -15,
      cta: { label: 'לרישום העסק', act: 'bizSignup' } };
  }

  // ── שמירה (דמו: במכשיר בלבד) ──────────────────────────────────────────────────────────
  // §610 - מסמך (מהשרת או מהמטמון) מעל ברירות המחדל: שדה חסר במסמך לא מוחק את הנוסח המאושר
  function merge(s) {
    var d = DEFAULTS();
    if (s && typeof s === 'object') {
      ['ben', 'fan'].forEach(function (k) { if (s[k]) d[k] = Object.assign(d[k], s[k]); });
      if (s.pages) Object.keys(d.pages).forEach(function (k) { if (s.pages[k]) d.pages[k] = Object.assign(d.pages[k], s.pages[k]); });
      if (s.future) d.future = s.future;
      if (s.usDir) d.usDir = s.usDir;
    }
    return d;
  }
  function readCache() { try { return JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) { return null; } }
  function load() { return merge(readCache()); }
  function save(d) { try { localStorage.setItem(CACHE, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function reset() { try { localStorage.removeItem(CACHE); } catch (e) {} }

  // ── §610 תקופה אמיתית לכל פריט: start/end ('YYYY-MM-DD', כולל), מחצות לחצות בשעון המכשיר ──────────
  function ymd(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; }
  function span(it) {
    var s = it && ymd(it.start), e = it && ymd(it.end);
    return s && e ? { start: s, next: new Date(e.getFullYear(), e.getMonth(), e.getDate() + 1), last: e } : null;
  }
  // באוויר = יש תאריכים והיום בתוכם. אחרת התיבה מציגה את "בקרוב" (soon) - אין מצב ריק
  // דמו Glory Street - WK_DEMO_NOW קובע את "היום" (ההטבה עולה רק ב-16.11)
  function nowD() { return window.WK_DEMO_NOW ? new Date(window.WK_DEMO_NOW) : new Date(); }
  function isLive(it, now) { var p = span(it); now = now || nowD(); return !!p && now >= p.start && now < p.next; }
  function ctxFor(d, now) { now = now || nowD(); return { t: timing(now, isLive(d.ben, now) ? d.ben : d.fan) }; }

  // ── תקופה = חצי חודש: 1-15 / 16-סוף החודש ──────────────────────────────────────────────
  function period(dt) {
    var y = dt.getFullYear(), m = dt.getMonth(), first = dt.getDate() <= 15;
    var start = new Date(y, m, first ? 1 : 16), next = first ? new Date(y, m, 16) : new Date(y, m + 1, 1);
    return { start: start, next: next, last: new Date(next - 1) };
  }
  function dm(x) { return x.getDate() + '.' + (x.getMonth() + 1); }
  function timing(now, it) {
    var p = span(it) || period(now), left = Math.ceil((p.next - now) / 86400000);
    return { p: p, left: left, pct: Math.min(100, Math.max(0, (now - p.start) / (p.next - p.start) * 100)), end: dm(p.last), next: dm(p.next) };
  }

  // ── עזרי רינדור ────────────────────────────────────────────────────────────────────────
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fill(s, ph) { return s ? esc(s) : '<span class="wk-fill">' + esc(ph) + '</span>'; }
  var GO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="m14 6-6 6 6 6"/></svg>';
  var X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  // ── §624 לב ל"האוהד שמאחורי העסק" (רמי, 26.10: "תניע את האנשים לפרגן"; דמו fan-like-demo.html אושר) ─────
  // הלב בראש הגיליון + שורת הנעה מתחת לבעל העסק - שניהם אותו לב.
  // §625 (רמי: "תרשום שם את כמות הלב שיש לו עכשיו") - זה **הלב של העסק עצמו** (likedBy, אותו לב
  // ואותו מספר כמו בכרטיס באינדקס), לא מונה נפרד; like.key = מזהה העסק. home.html מבצע את הלחיצה
  // (toggleLike) ומחזיר את המצב ב-WK.setLike. כאן רק התצוגה, ולכן ציור-מחדש (WK.apply) לא מאבד אותו.
  // §1072 (רמי, 1.1) לב גם על התיבה בחוץ, בהטבה ובסיפור (slideHeart). מחליף את "בלי לב על התיבה בחוץ".
  // בתצוגה המקדימה בעורך - רק מראה, בלי לחיצה.
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" stroke-linejoin="round"/></svg>';
  var like = { key: '', count: null, mine: false, handler: null };
  function likeKey(d) {
    var f = d && d.fan, id = f && (f.bizId || (KNOWN[f.biz] || {}).id);
    return f && id && isLive(f) ? id : '';
  }
  function firstName(d) { return String((d.fan && d.fan.owner) || '').trim().split(/\s+/)[0] || 'לבעל העסק'; }
  function likeHeroInner() {
    var n = like.count;
    return n == null ? '' : n ? n + '<small>פירגנו</small>' : '<small>היו<br>ראשונים</small>';
  }
  // §825 - שם העסק במשפט הלב: fan.likeName (שם קצר, למשל "היידה פיטנס") או fan.biz
  function likeBizName(d) { var f = (d && d.fan) || {}; return String(f.likeName || f.biz || '').trim(); }
  function likeNudgeInner(first, biz, text) {
    var n = like.count || 0;
    // §776 (רמי, 16.11: "פרגנת לעופר ולעסק שלו")
    if (like.mine) return '<b>פירגנת ל' + esc(first) + ' ולעסק שלו 💛</b> ' + (n > 1 ? 'יחד איתך ' + n + ' אוהדים.' : 'היית הראשון!');
    // fan.likeText - משפט משלו ליד הלב, לסיפור מסוים (רמי, 30.12, נתן)
    if (text) return '<b>' + (n > 1 ? n + ' אוהדים כבר פירגנו.</b> ' : n ? 'אוהד אחד כבר פירגן.</b> ' : 'לחיצה על הלב</b> - ') + esc(text);
    // §825 (רמי, 1.12: "בלב - תציע קצת יותר עניין או משפט אחר")
    if (like.count == null) return '<b>אוהד מפרגן לאוהד.</b> לחיצה על הלב - ו' + esc(first) + ' יודע שהיציע מאחוריו.';
    // §825 (רמי, 1.12: "8 אוהדים כבר פירגנו להיידה פיטנס, הצטרפו גם אתם.")
    return n ? '<b>' + (n === 1 ? 'אוהד אחד' : n + ' אוהדים') + '</b> כבר ' + (n === 1 ? 'פירגן' : 'פירגנו') + ' ל' + esc(biz || first) + ', הצטרפו גם אתם.'
      : '<b>אוהד מפרגן לאוהד.</b> לחיצה על הלב - ו' + esc(first) + ' יודע שהיציע מאחוריו.';
  }
  function likeBtn(cls, ctx, label) {
    return '<button type="button" class="' + cls + (like.mine ? ' liked' : '') + '" data-wk-like aria-pressed="' + like.mine + '" aria-label="' + esc(label) + '"' + act(ctx, 'WK.like(this)') + '>' + HEART + '</button>';
  }
  // §1072 - הלב על התיבה בחוץ: אותו מצב ואותו מונה של הלב בגיליון (data-wk-like / data-wk-blike), ולכן מסונכרן לבד.
  // הלחיצה לא פותחת את התיבה. st - like (סיפור) או blike (הטבה).
  function slideHeart(st, ctx, name) {
    var ben = st === blike;
    return '<button type="button" class="wk-sheart' + (st.mine ? ' liked' : '') + '" ' + (ben ? 'data-wk-blike' : 'data-wk-like') + ' aria-pressed="' + st.mine + '" aria-label="' + esc('לפרגן ' + toName(name)) + '"' +
      act(ctx, 'event.stopPropagation();WK.slideLike(this,' + (ben ? 1 : 0) + ')') + '>' + HEART + '<span ' + (ben ? 'data-wk-blike-n' : 'data-wk-like-n') + '>' + (st.count || '') + '</span></button>';
  }
  function toName(n) { return (/^[A-Za-z0-9]/.test(n) ? 'ל-' : 'ל') + n; }
  function slideLike(btn, ben) {
    var st = ben ? blike : like, was = st.mine;
    // רשימת העסקים עוד לא הגיעה - זוכרים את הלחיצה, ו-setLike / setBenLike מבצעים אותה
    if (st.count == null) { st.wait = btn; btn.classList.add('pop'); return; }
    (ben ? benLikeClick : likeClick)(btn);
    if (st.mine === was) return;
    track(ben ? 'ben' : 'fan', st.mine ? 'likeCard' : 'unlikeCard', st.key);   // מאיפה נלחץ; like/unlike נרשמים כרגיל
    var old = btn.parentNode.querySelector('.wk-thx'); if (old) old.remove();
    if (!st.mine) return;
    var b = document.createElement('div'); b.className = 'wk-thx'; b.setAttribute('role', 'status');
    b.textContent = 'פירגנת ' + toName(ben ? ((state.d.ben.biz || [])[0] || {}).name || '' : firstName(state.d)) + ' 💛';
    btn.parentNode.appendChild(b); setTimeout(function () { b.remove(); }, 1800);
  }
  function flushLike(st, ben) {
    if (st.waitOver && st.count != null) { st.waitOver = false; if (!st.mine) likeOver(ben ? 'ben' : 'fan'); }   // §1077
    var btn = st.wait; if (!btn || st.count == null) return;
    st.wait = null;
    if (!st.mine && btn.isConnected) slideLike(btn, ben);   // כבר פירגן קודם - לא מסירים לו את הלב
  }
  // מעדכן במקום כל העותקים (גיליון + תיבה) - בלי לצייר מחדש, כדי שהגלילה והאנימציה לא יקפצו
  function paintLike() {
    var d = state.d; if (!d) return;
    var first = firstName(d);
    [].forEach.call(document.querySelectorAll('[data-wk-like]'), function (b) { b.classList.toggle('liked', like.mine); b.setAttribute('aria-pressed', String(like.mine)); });
    [].forEach.call(document.querySelectorAll('[data-wk-like-count]'), function (el) { el.innerHTML = likeHeroInner(); });
    [].forEach.call(document.querySelectorAll('[data-wk-like-n]'), function (el) { el.textContent = like.count || ''; });
    [].forEach.call(document.querySelectorAll('[data-wk-like-nudge]'), function (el) { el.innerHTML = likeNudgeInner(first, likeBizName(d), ((d || {}).fan || {}).likeText); });
    tell();
  }
  function likeBurst(btn, mine) {
    btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
    if (!(mine == null ? like.mine : mine)) return;
    for (var i = 0; i < 7; i++) {
      var s = document.createElement('span'), a = (Math.PI * 2 * i) / 7;
      s.className = 'wk-burst'; s.textContent = '💛';
      s.style.setProperty('--dx', Math.round(Math.cos(a) * 48) + 'px'); s.style.setProperty('--dy', Math.round(Math.sin(a) * 48) + 'px');
      btn.appendChild(s);
      setTimeout(function (el) { el.remove(); }.bind(null, s), 950);
    }
  }
  // לחיצה: home.html (toggleLike) מעדכן מיד את הלב של העסק וקורא ל-setLike; כשל - הוא מחזיר ומודיע.
  // §775 - לב לעסק של ההטבה (בהטבה עם קוד): אותו לב של העסק כמו בכרטיס (likedBy / effectiveLikes, home.html).
  // מצב נפרד מהלב של "האוהד שמאחורי העסק", כי שניהם יכולים להיות בגיליונות פתוחים באותו זמן.
  var blike = { key: '', count: null, mine: false };
  function benLikeKey(d) { var b = d && d.ben, id = b && b.coupon && ((b.biz || [])[0] || {}).id; return id && isLive(b) ? id : ''; }
  function benLikeNudge(name) {
    var n = blike.count || 0, L = /^[A-Za-z0-9]/.test(name) ? "ל-" : "ל";
    if (blike.mine) return '<b>פירגנת ' + L + esc(name) + ' 💛</b> ' + (n > 1 ? 'יחד איתך ' + n + ' אוהדים.' : 'היית הראשון!');
    if (blike.count == null || !n) return '<b>' + esc(name) + ' פירגנו לנו בהטבה.</b> פרגנו להם חזרה 💛';
    return '<b>' + (n === 1 ? 'אוהד אחד' : n + ' אוהדים') + '</b> כבר ' + (n === 1 ? 'פירגן' : 'פירגנו') + ' ' + L + esc(name) + '. פרגנו להם חזרה גם אתם 💛';
  }
  function benLikeBtn(ctx, label) {
    return '<button type="button" class="wk-heart-mini' + (blike.mine ? ' liked' : '') + '" data-wk-blike aria-pressed="' + blike.mine + '" aria-label="' + esc(label) + '"' + act(ctx, 'WK.benLike(this)') + '>' + HEART + '</button>';
  }
  // §1077 - מסכי הליגה (Shadow DOM, predictions/src/client/promo.mjs) לא נמצאים ב-querySelectorAll: נרשמים כאן ומתעדכנים בכל שינוי
  var watchers = [];
  function tell() { watchers.slice().forEach(function (fn) { try { fn(); } catch (e) {} }); }
  function paintBenLike() {
    var d = state.d, nm = d && ((d.ben.biz || [])[0] || {}).name || '';
    [].forEach.call(document.querySelectorAll('[data-wk-blike]'), function (b) { b.classList.toggle('liked', blike.mine); b.setAttribute('aria-pressed', String(blike.mine)); });
    [].forEach.call(document.querySelectorAll('[data-wk-blike-nudge]'), function (el) { el.innerHTML = benLikeNudge(nm); });
    [].forEach.call(document.querySelectorAll('[data-wk-blike-n]'), function (el) { el.textContent = blike.count || ''; });
    tell();
  }
  function benLikeClick(btn) {
    if (!blike.key) return;
    if (typeof like.handler !== 'function') { alert('הלב עוד נטען - נסו שוב בעוד רגע'); return; }
    var was = blike.mine;
    like.handler(blike.key);
    if (blike.mine !== was) { likeBurst(btn, blike.mine); track('ben', blike.mine ? 'like' : 'unlike', blike.key); }
  }
  function setBenLike(key, count, mine) {
    if (key !== blike.key) return;
    if (count != null) blike.count = Math.max(0, Number(count) || 0);
    if (mine != null) blike.mine = !!mine;
    paintBenLike();
    flushLike(blike, 1);
  }
  function likeClick(btn) {
    if (!like.key) return;
    if (typeof like.handler !== 'function') { alert('הלב עוד נטען - נסו שוב בעוד רגע'); return; }
    var was = like.mine;
    like.handler(like.key);
    if (like.mine !== was) { likeBurst(btn); track('fan', like.mine ? 'like' : 'unlike', like.key); }
  }
  function setLike(key, count, mine) {
    if (key !== like.key) return;
    if (count != null) like.count = Math.max(0, Number(count) || 0);
    if (mine != null) like.mine = !!mine;
    paintLike();
    flushLike(like, 0);
  }
  function act(ctx, js) { return ctx.preview ? '' : ' onclick="' + js + '"'; }
  function bizInfo(b) { var k = KNOWN[b.name] || {}; return { id: b.id || k.id || '', logo: b.logo || k.logo || '', area: b.area || k.area || '' }; }
  // §658 (רמי, 28.10) "לערבב ולשנות מיקומים": מי שראשון ברשימה מקבל הכי הרבה פתיחות (26-28.10: 166/131/130/76/71
  // לפי הסדר). כל יום מתחיל עסק אחר - סיבוב מחזורי לפי התאריך המקומי, כך שכל אחד בכל מקום יום אחד מתוך n,
  // ואותו אוהד רואה אותו סדר כל היום. "מקום שמור" (בלי שם) נשאר בסוף. בעורך (preview) - הסדר השמור.
  function rotated(list, ctx) {
    var named = list.filter(function (x) { return x.name; }), rest = list.filter(function (x) { return !x.name; });
    if (ctx.preview || named.length < 2) return named.concat(rest);
    var n = new Date(), s = Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5) % named.length;
    return named.slice(s).concat(named.slice(0, s), rest);
  }
  function tok(s, t) { return String(s || '').split('{end}').join(t.end).split('{next}').join(t.next); }
  function leftHtml(t) { return t.left === 1 ? '<b>היום אחרון!</b>' : 'נשארו <b>' + t.left + '</b> ימים'; }
  var ORDER = ['ben', 'fan', 'us', 'redeem', 'forbiz', 'invite'];
  // עד ההשקה (שתיהן במצב "בקרוב") - תיבת "פעמיים בחודש" אחת במקומן
  // §865 (רמי, 16.12: זיו 'יהיה הראשון כרגע בלי הטבה בלעדית, מחר נעלה את ההטבה') - סיפור באוויר והטבה לא = הסיפור ראשון, ה'בקרוב' של ההטבה אחריו
  // §1070 (רמי, 1.1: 'תשאיר את נתן בינתיים ראשון ואת זה תעלה שני') ben.second - שניהם באוויר והסיפור ראשון. יושב בהטבה עצמה, ולכן נעלם לבד כשההטבה מתחלפת
  function order(d) { if (d && d.ben && d.ben.second && isLive(d.ben) && isLive(d.fan)) return ['fan', 'ben'].concat(ORDER.slice(2)); return d && !isLive(d.ben) && !isLive(d.fan) && d.pages.launch ? ['launch'].concat(ORDER.slice(2)) : d && !isLive(d.ben) && isLive(d.fan) ? ['fan', 'ben'].concat(ORDER.slice(2)) : ORDER; }
  // תמונה בצד שמאל: photoTop מזיז אותה למעלה/למטה, photoFade - כמה פיקסלים השוליים בצד הטקסט נמוגים לצבע התיבה
  function photoStyle(p) {
    var s = '';
    // (רמי, 24.10) "השור באותו גודל בכל הקרוסלה": כל תמונה מצולמת אחרת, ולכן לכל אחת גובה ומיקום
    // משלה (photoH / photoTop / photoLeft) - כך שהראש יוצא באותו גודל ובאותו מקום בכל התיבות
    if (p.photoH) s += 'height:' + Number(p.photoH) + 'px;';
    if (p.photoTop != null) s += 'top:' + Number(p.photoTop) + 'px;';
    if (p.photoLeft != null) s += 'left:' + Number(p.photoLeft) + 'px;';
    // §868 photoFade + photoFadeBottom יחד: הצד והתחתית נמוגים לצבע התיבה (תמונה עם רקע לא אחיד - הספה)
    if (p.photoFade && p.photoFadeBottom) { var mm = 'linear-gradient(to left,transparent 0,#000 ' + Number(p.photoFade) + 'px),linear-gradient(to top,transparent 0,#000 ' + Number(p.photoFadeBottom) + 'px)'; s += '-webkit-mask-image:' + mm + ';mask-image:' + mm + ';-webkit-mask-composite:source-in;mask-composite:intersect;'; }
    else if (p.photoFade) { var m = 'linear-gradient(to left,transparent 0,#000 ' + Number(p.photoFade) + 'px)'; s += '-webkit-mask-image:' + m + ';mask-image:' + m + ';'; }
    // §610ג - תמונת חצי-גוף: התחתית נמוגה לרקע במקום קו חתוך
    // §868 photoSideFade: 0 - רק התחתית נמוגה, הצד נשאר חד (רמי: "שהסוף לא ייגמר בטשטוש")
    else if (p.photoFadeBottom && p.photoSideFade === 0) { var mo = 'linear-gradient(to top,transparent 0,#000 ' + Number(p.photoFadeBottom) + 'px)'; s += '-webkit-mask-image:' + mo + ';mask-image:' + mo + ';'; }
    else if (p.photoFadeBottom) { var mb = 'linear-gradient(to top,transparent 0,#000 ' + Number(p.photoFadeBottom) + 'px),linear-gradient(to left,transparent 0,#000 22px)'; s += '-webkit-mask-image:' + mb + ';mask-image:' + mb + ';-webkit-mask-composite:source-in;mask-composite:intersect;'; }
    return s ? ' style="' + s + '"' : '';
  }

  // §1072 (רמי, 1.1: "איך אפשר שיבינו שזה מוגבל ומשתנה כל שבועיים?" - נבחרה ג) - התווית על ההטבה:
  // "הטבה בלעדית לשבועיים", וב-5 הימים האחרונים כמה נשאר (כולל היום, כמו בגיליון).
  function benBadge(left) {
    return left > 5 || left < 1 ? 'הטבה בלעדית לשבועיים'
      : (left === 1 ? 'היום האחרון' : left === 2 ? 'נשארו יומיים' : 'נשארו ' + left + ' ימים') + ' להטבה';
  }
  // §1078 - מה שכתוב על התיבות בחוץ, במקום אחד: הקרוסלה (slideHtml) ומסכי הליגה (promo) קוראים מאותן פונקציות
  function benLabel(b, t) { return isLive(b) ? (b.slideBadge && t.left > 5 ? b.slideBadge : benBadge(t.left)) : b.slideBadge || benBadge(99); }
  function benPrices(b) {
    return (b.prices || []).map(function (p) { return { n: parseFloat(String(p.price).replace(/[^\d.]/g, '')), s: parseFloat(p.size), p: p }; })
      .filter(function (x) { return !isNaN(x.n); }).sort(function (x, y) { return x.n - y.n; });
  }
  function priceText(b) {
    var pr = benPrices(b), lo = pr[0], hi = pr[pr.length - 1]; if (!lo) return '';
    var r = pr.length > 1 && hi.n > lo.n, sz = r && !isNaN(lo.s) && !isNaN(hi.s);
    return (r ? lo.n + '-' + hi.n + ' ' + String(hi.p.price).replace(/^[\d.,\s]+/, '') : lo.p.price) + ' ' + (sz ? lo.s + ' עד ' + hi.s + ' ' + String(hi.p.size || '').replace(/^[\d.\s]+/, '') : lo.p.size || '') + ' ' + (b.sizeExtra || '');
  }
  function fanWho(f) {
    return f.owner && (f.slideTag || (f.showFan && f.fanTag) || String(f.biz || '').trim().indexOf(String(f.owner).trim() + ' ') !== 0) ? f.owner + (f.slideTag ? ' - ' + f.slideTag : f.showFan && f.fanTag ? ' · ' + f.fanTag : '') : '';
  }
  function slideHtml(kind, d, ctx) {
    var t = ctx.t, o = act(ctx, "WK.open('" + kind + "')");
    // (רמי, 24.10) "לא נציג את ההטבה ואת האוהד שמאחורי העסק - כן נציג שזה בקרוב יקרה".
    // התיבה לא נלחצת ואין לה גיליון; כל התוכן האמיתי נשאר שמור ויחזור כש-soon יכובה.
    if ((kind === 'ben' || kind === 'fan') && !ctx.preview && !isLive(d[kind])) {
      var sn = d[kind].soon || DEFAULTS()[kind].soon;
      // (רמי, 24.10) בלי סמל מכבי; כותרת ימין למעלה, כיתוב ימין למטה, "בקרוב" שמאל למעלה
      // (רמי, 24.10) הרקע: צעיף כחול-צהוב באלכסון בצד שמאל, במקום העיגול
      return '<div class="wk-slide wk-s-soon ' + kind + '">' +
        '<span class="wk-soon-tag wk-corner"><i></i>' + esc(sn.tag || 'בקרוב') + '</span>' +
        '<div class="has-corner"><div class="wk-soon-k">' + esc(sn.kicker || '') + '</div><div class="t">' + esc(sn.title || '') + '</div></div>' +
        (sn.line ? '<div class="s">' + esc(sn.line) + '</div>' : '<span></span>') + '</div>';
    }
    if (kind === 'ben') {
      // (רמי, 24.10) בלי שמות המקעקעים בחוץ - רק רמז ("אצל 5 מקעקעים מאזורים שונים"); השמות בגיליון.
      // מבנה: למעלה מימין תווית + כותרת + רמז; למטה מימין המחיר, משמאל החץ ומעליו הלב.
      // §1072 (רמי, 1.1: "נוריד את העוד 15 יום ") - בלי עיגול ימים בחוץ; הספירה המלאה נשארת בגיליון. התווית: benBadge.
      // "מבצע השקה" (tag2) מוצג רק בפנים.
      var b = d.ben;
      // המחיר כטווח (רמי, 24.10): "400-800 ₪" ו"6-12 ס"מ"; מחיר אחד - כמו שהוא
      var pr = benPrices(b), lo = pr[0], hi = pr[pr.length - 1], range = pr.length > 1 && hi.n > lo.n;
      // §775 (רמי, 12.11) titleBottom: הכותרת ("50 ₪ מתנה") יורדת למטה, ו-slidePrice ("ללא הגבלה…") מתחתיה
      var price = b.titleBottom ? '<div class="wk-pbot">' + (b.slideAbove ? '<div class="wk-pabove' + (b.slideAbovePill ? ' pill' : '') + '">' + esc(b.slideAbove) + '</div>' : '') + '<div class="t">' + esc(b.slideTitle) + '</div>' + (b.slidePrice ? '<div class="wk-pline"' + (b.slidePriceOneLine ? ' style="white-space:nowrap;font-size:11.5px!important"' : '') + '>' + esc(b.slidePrice) + '</div>' : '') + '</div>' :   // §776 slidePriceOneLine (רמי, 16.11: "באותה השורה")
        b.slidePrice ? '<div class="wk-pline">' + esc(b.slidePrice) + '</div>' : !lo ? '' : '<div class="wk-pfrom"><div><b>' + (range ? '<bdi dir="ltr">' + lo.n + '-' + hi.n + '</bdi>&nbsp;' + esc(String(hi.p.price).replace(/^[\d.,\s]+/, '')) : esc(lo.p.price)) + '</b>' +
        '<span>' + (range && !isNaN(lo.s) && !isNaN(hi.s) ? lo.s + ' עד ' + hi.s + ' ' + esc(String(hi.p.size).replace(/^[\d.\s]+/, '')) : esc(lo.p.size)) +
        (b.sizeExtra ? ' ' + esc(b.sizeExtra) : '') + '</span></div></div>';
      // (רמי, 24.10) השור עם סמל מכבי על הזרוע - משמאל למטה; החץ הופך ל"לפרטים"
      return '<div class="wk-slide wk-s-ben' + (b.img ? ' has-img' : '') + (b.photo ? ' has-photo' : '') + '"' + o + (b.photo && b.photoBg ? ' style="background:' + esc(b.photoBg) + '"' : '') + '>' +
        (b.bg ? '<span class="wk-bgwrap"><img class="wk-bgmark" src="' + esc(b.bg) + '" alt=""></span>' : '') +
        (b.photo ? '<span class="wk-bgwrap"><img class="wk-photo" src="' + esc(b.photo) + '" alt=""' + photoStyle(Object.assign({}, b, b.slidePhoto || {})) + '></span>' : '') +
        (b.img ? '<img class="wk-ben-img" src="' + esc(b.img) + '" alt="">' : '') +
        '<div class="wk-ben-top"><span class="wk-badge">' + esc(benLabel(b, t)) + '</span>' + (b.titleBottom ? '' : '<div class="t">' + esc(b.slideTitle) + '</div>') +
        // §775 (רמי, 12.11) "בוא נפרגן להם" - הלוגו של העסק בתיבה בחוץ
        // §830 (רמי, 2.12) slideBrandLogo - לוגו אחר לתיבה בחוץ (לרט: רק LS2, גדול)
        blogo(b.slideBrandLogo ? Object.assign({}, b, { brandLogo: b.slideBrandLogo, brandLogoCrop: null }) : b, Number(b.slideBrandLogoH || b.brandLogoH) || 28, '') +   // §776 brandLogoH - גובה הלוגו בתיבה בחוץ (רמי, 16.11: "להגדיל את הלוגו")
        // §776 (רמי, 16.11: "מתחת ללוגו… סטייל רחוב בהשראת אגדות… שיבינו מה זה") - brandLine
        (b.brandLine ? '<div class="wk-brand-line">' + esc(b.brandLine) + '</div>' : '') +
        (b.slideHint || b.hint ? '<div class="wk-hint">' + esc(String(b.slideHint || b.hint).split('{n}').join(b.biz.length)) + '</div>' : '') + '</div>' +
        price + (b.heart !== false && (benLikeKey(d) || (ctx.preview && b.coupon)) ? slideHeart(blike, ctx, ((b.biz || [])[0] || {}).name || '') : '') +
        (b.more ? '<span class="wk-more">' + esc(b.more) + GO + '</span>' : '<span class="wk-go">' + GO + '</span>') + '</div>';
    }
    if (kind === 'fan') {
      var f = d.fan, cover = f.cover || (KNOWN[f.biz] || {}).cover || '';
      // §776 (רמי, 16.11: "שהראש לא ייחתך בכרטיס החיצוני") - coverPos (למשל "center top"): חיתוך רק מלמטה
      var fh = !!(likeKey(d) || ctx.preview);
      return '<div class="wk-slide wk-s-fan' + (fh ? ' has-sheart' : '') + (cover && f.coverShade === 'dark' ? ' dark' : '') + '"' + o + (cover ? ' style="background-image:url(\'' + esc(cover) + '\')' + (f.coverPos ? ';background-position:' + esc(f.coverPos) : '') + '"' : '') + '>' +
        // §776 (רמי, 16.11) "2 בחודש" עבר לתמונה הפנימית; בחוץ - slideTag ליד השם ("עופר נדב - שער 13")
        '<div class="wk-fan-top"><span class="wk-badge">האוהד שמאחורי העסק</span></div>' +
        // §1074 (רמי, 1.1): כששם העסק כבר מתחיל בשם האוהד ("נתן שף בשרים") - השם לא חוזר מעליו
        (fanWho(f) ? '<div class="who">' + esc(fanWho(f)) + '</div>' : '') +
        '<div class="t">' + esc(f.biz || 'בחרו עסק') + '</div>' +
        (f.slideLine ? '<div class="s">' + esc(f.slideLine) + '</div>' : '') +
        (fh ? slideHeart(like, ctx, firstName(d)) : '') +
        '<span class="wk-go">' + GO + '</span></div>';
    }
    var p = d.pages[kind];
    // slideTheme - צבע התיבה בחוץ כשהוא שונה מהגיליון בפנים (איך מממשים: כחול בחוץ, בהיר בפנים)
    return '<div class="wk-slide wk-s-page wk-th-' + esc(p.slideTheme || p.theme || 'navy') + (p.bg || p.photo ? ' has-bg' : '') + (p.photo ? ' has-photo' : '') + (p.cover ? ' has-cover' : '') + ((p.badge && !p.noSlideBadge && !p.badgeInline) || p.logo ? ' has-badge' : '') + '"' + o +
      (p.photo && p.photoBg ? ' style="background:' + esc(p.photoBg) + '"' : '') +
      (p.cover ? ' style="background-image:linear-gradient(180deg,rgba(10,42,102,.88) 0,rgba(10,42,102,.25) 42%,rgba(10,42,102,.3) 58%,rgba(10,42,102,.9) 100%),url(\'' + esc(p.cover) + '\')"' : '') + '>' +
      (p.bg ? '<span class="wk-bgwrap"><img class="wk-bgmark" src="' + esc(p.bg) + '" alt=""></span>' : '') +
      (p.photo ? '<span class="wk-bgwrap"><img class="wk-photo" src="' + esc(p.photo) + '" alt=""' + photoStyle(p) + '></span>' : '') +
      // (רמי, 24.10) סדר אחד לכל הקרוסלה: כותרת - ימין למעלה, כיתוב - ימין למטה, תווית - שמאל למעלה, חץ - שמאל למטה
      // noSlideBadge - התווית רק בגיליון (יש לכם עסק: "לא יפה בתווית שם"); badgeInline - "בקרוב" מעל הכותרת
      (p.logo ? '<img class="logo wk-corner" src="images/yellowzone-mark-square.png" alt="">' : (p.badge && !p.noSlideBadge && !p.badgeInline ? '<span class="wk-badge wk-corner">' + esc(p.badge) + '</span>' : '')) +
      '<div class="wk-tblock">' + (p.badgeInline ? '<span class="wk-soon-tag wk-inl"><i></i>' + esc(p.badge) + '</span>' : '') +
      '<div class="t' + ((p.badge && !p.noSlideBadge && !p.badgeInline) || p.logo ? ' has-corner' : '') + '">' + esc(p.slideTitle) + (p.slideAccent ? '<span>' + esc(p.slideAccent) + '</span>' : '') + '</div></div>' +
      (p.slideLine ? '<div class="s">' + esc(p.slideLine) + '</div>' : '<span></span>') +
      '<span class="wk-go">' + GO + '</span></div>';
  }

  // דוגמה לתעודת החבר במימוש - אותו מראה כמו ב-redemption-guide.html (תעודה צהובה + פס כחול עם שם העסק ושעה)
  function passHtml(bizName, cap) {
    var n = new Date(), clk = n.toLocaleDateString('he-IL') + ' · ' + n.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    return '<div class="wk-pass"><div class="wk-pass-ph">' +
      '<div class="yz"><img class="wm" src="images/yellowzone-watermark.png" alt=""><div class="in"><div class="mid"><div><div class="lab">תעודת חבר</div><div class="nm">שומע מ</div></div>' +
      '<img class="logo" src="images/yellowzone-logo-horizontal.png" alt=""></div><div class="flds"><div><div class="fl">מספר חבר</div><div class="fv">#00042</div></div><div><div class="fl">הצטרפות</div><div class="fv">07/26</div></div></div></div></div>' +
      '<div class="st"><div class="h"><div class="r1"><span class="dot"></span><span class="cap">אימות בתוקף עבור ההטבה</span></div><span class="mk">YELLOW ZONE</span></div>' +
      '<div class="ft"><span class="bz">' + esc(bizName) + '</span><span class="clk">' + esc(clk) + '</span></div></div>' +
      '</div>' + (cap ? '<div class="wk-pass-cap">' + esc(String(cap).split('{biz}').join(bizName)) + '</div>' : '') + '</div>';
  }

  // טקסט סעיף: שורות שמתחילות ב-"• " הופכות לרשימה (אפשר לערבב עם שורות רגילות)
  function paraHtml(txt) {
    var lines = String(txt || '').split('\n'), out = '', li = [];
    var flush = function () { if (li.length) { out += '<ul class="wk-ul">' + li.join('') + '</ul>'; li = []; } };
    lines.forEach(function (l) {
      var m = /^\s*•\s*(.*)$/.exec(l);
      if (m) li.push('<li>' + esc(m[1]) + '</li>');
      else { flush(); if (l.trim()) out += '<p>' + esc(l) + '</p>'; }
    });
    flush();
    return out;
  }

  // "עקבו אחרינו" - כפתורי רשתות; כתובת ריקה = לא מוצג
  function followHtml(p, ctx) {
    var f = (p.follow || []).filter(function (x) { return x && x.url; });
    if (!f.length) return '';
    return '<div class="wk-sec wk-follow">' + (p.followTitle ? '<h3>' + esc(p.followTitle) + '</h3>' : '') + '<div>' + f.map(function (x) {
      return '<a class="wk-fbtn" href="' + esc(x.url) + '" target="_blank" rel="noopener"' + (ctx.preview ? ' tabindex="-1" style="pointer-events:none"' : ' onclick="WK.track(\'invite\',\'follow-' + (/instagram/i.test(x.url) ? 'instagram' : /facebook/i.test(x.url) ? 'facebook' : 'other') + '\')"') + '>' + esc(x.label) + '</a>';
    }).join('') + '</div></div>';
  }

  // ── דמו Glory Street: הטבה של חנות אונליין אחת עם קוד קופון (ben.coupon) ──────────────────────
  // בלי טבלת גדלים ובלי רשימת עסקים: תמונה רחבה בראש, "50 ₪ מתנה + 10%", העסק, כפתור לקוד, איך זה עובד, מד התקופה
  // §776 - fan=true: אותו מד ל"האוהד שמאחורי העסק" (רמי, 15.11: "2 אוהדים עם עסק בכל חודש - תעביר למטה כמו בהטבה")
  function cycHtml(t, fan) {
    return '<div class="wk-cyc"><div class="lb"><span><b>' + (fan ? 'הסיפור הנוכחי' : 'ההטבה הנוכחית') + '</b>' + dm(t.p.start) + ' - ' + t.end + '</span><span><b>' + (fan ? 'אוהד חדש' : 'הטבה חדשה') + '</b>מ-' + t.next + '</span></div>' +
      '<div class="tr"><span class="cur"><i style="width:' + t.pct.toFixed(1) + '%"></i><em style="inset-inline-start:' + t.pct.toFixed(1) + '%"></em></span><span class="nx"></span></div>' +
      '<div class="ft">' + (t.left === 1 ? 'יום אחרון ' + (fan ? 'לסיפור הזה' : 'להטבה הזו') : 'עוד ' + t.left + ' ימים ' + (fan ? 'לסיפור הזה' : 'להטבה הזו')) + '</div></div>';
  }
  // §775 - באוויר הקוד לא נמצא במסמך הקרוסלה (הוא ציבורי): נקרא מ-window._hbCodes (bizCodes - חברים בלבד, home.html).
  // c.code - רק בדמואים. אורח (בלי חבר / demo_) → "להתחברות"; חבר שהקודים שלו עוד לא נטענו → "רגע…" וניסיון חוזר.
  function couponCode(b) {
    var c = b.coupon || {}, id = ((b.biz || [])[0] || {}).id, m = window._hbCodes && id && window._hbCodes[id];
    // §1070 codes עם קוד אחד = קוד מיוחד להטבה (extra). אם הוא לא קיים - ריק, ולא הקוד הרגיל של הכרטיס (אחוז אחר)
    var one = (c.codes || []).length === 1 ? c.codes[0] : null;
    if (one && !c.code) return one.code || (m && (one.extra != null ? (m.extraCodes || [])[one.extra] : m.discountCode)) || '';
    return c.code || (m && m.discountCode) || '';
  }
  // §868 - כמה קודים בהטבה אחת (Mugs: כוס אחת / 2 כוסות). coupon.codes = [{label, sub, code?, extra?}]:
  // באוויר הקוד מ-bizCodes - discountCode, או extraCodes[extra] (additionalDiscounts של הכרטיס). code - רק בדמו.
  function couponCodes(b) {
    var c = b.coupon || {}, id = ((b.biz || [])[0] || {}).id, m = window._hbCodes && id && window._hbCodes[id];
    if (!(c.codes || []).length) { var one = couponCode(b); return one ? [{ label: '', code: one }] : []; }
    return c.codes.map(function (x) {
      var k = x.code || (m && (x.extra != null ? (m.extraCodes || [])[x.extra] : m.discountCode)) || '';
      return { label: x.label || '', sub: x.sub || '', code: k };
    });
  }
  function multiCode(b) { return ((b.coupon || {}).codes || []).length > 1; }
  // §1024 (רמי, 24.12: "קוד ל-2 כוסות") - איזה קוד מועתק במעבר לאתר כשיש כמה: קוד שהאוהד כבר העתיק בעצמו, ואם לא -
  // הקוד של המבצע שבכותרת ("2 כוסות ב-75 ₪" ← "2 כוסות"). אין התאמה / הקודים עוד לא נטענו → null (הקישור עובד כמו קודם).
  // מחזיר {i, label, sub, code, others} - i = -1 כשיש קוד אחד
  function siteCode(b) {
    var list = couponCodes(b), i = -1;
    if (!multiCode(b)) return list.length ? { i: -1, code: list[0].code, others: [] } : null;
    if (!list.every(function (x) { return x.code; })) return null;
    if (typeof coupon.copied === 'number') i = coupon.copied;
    else list.forEach(function (x, k) { if (i < 0 && x.label && String(b.title || '').indexOf(x.label) === 0) i = k; });
    if (i < 0 || !list[i]) return null;
    return { i: i, label: list[i].label, sub: list[i].sub, code: list[i].code, others: list.filter(function (x, k) { return k !== i; }) };
  }
  function isGuest() {
    if (window.WK_DEMO_MEMBER === false) return true;
    if (window.WK_DEMO_MEMBER === true) return false;
    var m = ''; try { m = localStorage.getItem('hb_memberId') || ''; } catch (e) {}
    return !m || /^demo_/.test(m);
  }
  function couponBoxInner(b, ctx) {
    var c = b.coupon, st = coupon.state;
    if (st === 'shown' && multiCode(b)) return '<div class="wk-cp-code wk-cp-multi"><small>הקודים שלך</small>' + couponCodes(b).map(function (x, i) {
        return '<div class="wk-cp-mrow"><span class="lb"><b>' + esc(x.label) + '</b>' + (x.sub ? '<em>' + esc(x.sub) + '</em>' : '') + '</span><code dir="ltr">' + esc(x.code) + '</code>' +
          '<button type="button" class="wk-cp-copy" onclick="WK.couponCopy(' + i + ')">' + (coupon.copied === i ? 'הועתק ✓' : 'העתקה') + '</button></div>';
      }).join('') +
      '<div class="wk-cp-btns"><a class="wk-cp-site" href="' + esc(c.url) + '" target="_blank" rel="noopener" onclick="return WK.siteGo(event,this,\'site\')">' + esc(c.siteLabel || 'לאתר') + '</a></div>' +
      (c.note ? '<p>' + esc(c.note) + '</p>' : '') + '</div>';
    if (st === 'shown') return '<div class="wk-cp-code"><small>הקוד שלך</small><b dir="ltr">' + esc(coupon.code || couponCode(b)) + '</b>' +
      '<div class="wk-cp-btns"><button type="button" class="wk-cp-copy" onclick="WK.couponCopy()">' + (coupon.copied ? 'הועתק ✓' : 'העתקת הקוד') + '</button>' +
      '<a class="wk-cp-site" href="' + esc(c.url) + '" target="_blank" rel="noopener" onclick="return WK.siteGo(event,this,\'site\')">' + esc(c.siteLabel || 'לאתר') + '</a></div>' +
      (c.note ? '<p>' + esc(c.note) + '</p>' : '') + '</div>';
    if (st === 'wait') return '<div class="wk-cp-guest"><p>רגע, הקוד נטען…</p></div>';
    if (st === 'guest') return '<div class="wk-cp-guest"><p>' + esc(c.guestLine || 'הקוד לחברי Yellow Zone בלבד') + '</p><a class="wk-cp-site" href="welcome.html">להתחברות / הרשמה</a></div>';
    return '<button type="button" class="wk-cp-btn"' + (ctx.preview ? ' tabindex="-1"' : ' onclick="WK.coupon()"') + '>' + esc(c.btn || 'לקבלת קוד הקופון') + '</button>';
  }
  // §776 (רמי, 16.11: "תוסיף כניסה לאינסטגרם של העסק" + "את הסמל… בצהוב כחול") - שורת אינסטגרם משותפת להטבה ולאוהד
  function igRowHtml(url, ctx, kind, label) {   // label (coupon.igText) - שורת פרגון עם כפתור "לעקוב" גם בהטבה
    var ig = url ? String(url) : '';
    if (!ig) return '';
    var h = ig.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[\/?].*$/, '');
    return '<a class="wk-row wk-row-site wk-row-ig" href="' + esc(ig) + '" target="_blank" rel="noopener"' + (ctx.preview ? ' tabindex="-1" style="pointer-events:none"' : ' onclick="WK.track(\'' + kind + '\',\'instagram\')"') + '>' +
      '<div class="wk-logo wk-ig"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#FFD400" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#FFD400" stroke="none"/></svg></div>' +
      // §825 (רמי, 1.12: "ליד האינסטגרם תניע לפעולה שיכנסו לעקוב") - באוהד: "עקבו באינסטגרם" + כפתור "לעקוב"; בהטבה נשאר כמו שהיה
      (kind === 'fan' || label
        ? '<div class="wk-row-main"><div class="wk-row-name">' + esc(label || 'עקבו באינסטגרם') + '</div><div class="wk-row-sub" dir="ltr">@' + esc(h) + '</div></div><span class="wk-ig-follow">לעקוב</span>'
        : '<div class="wk-row-main"><div class="wk-row-name">אינסטגרם</div><div class="wk-row-sub" dir="ltr">@' + esc(h) + '</div></div>' + GO) + '</a>';
  }
  // §825 (רמי, 1.12: "פס תמונות לגלול, אבל שיהיה ניתן להיכנס אליהם בלחיצה") - לחיצה על תמונה בפס פותחת אותה במסך מלא, עם החלקה בין כל תמונות הפס
  // §1060 (רמי, 30.12) סרטון קצר בסיפור: x.video = {src, poster, cap}. יורד ומנגן רק בלחיצה, עם קול; סגירת הסיפור עוצרת אותו
  function vidHtml(v, ctx) {
    if (!v || !v.src) return '';
    return '<figure class="wk-vid"><div><video src="' + esc(v.src) + '"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : '') + ' preload="none" playsinline webkit-playsinline controlslist="nodownload"></video>' +
      '<button type="button"' + (ctx.preview ? ' tabindex="-1"' : ' onclick="WK.playVid(this)"') + ' aria-label="לנגן את הסרטון"><i></i></button></div>' + (v.cap ? '<figcaption>' + esc(v.cap) + '</figcaption>' : '') + '</figure>';
  }
  function playVid(btn) {
    var v = btn.parentNode.querySelector('video'); if (!v) return;
    btn.style.display = 'none'; v.controls = true;
    v.onended = function () { v.controls = false; btn.style.display = ''; v.load(); };   // load = חזרה לתמונת הפתיחה
    var p = v.play(); if (p && p.catch) p.catch(function () { if (v.paused) { v.controls = false; btn.style.display = ''; } });
    track('fan', 'video');
  }
  function zoom(fig) {
    var figs = [].slice.call(fig.parentNode.children), i = figs.indexOf(fig);
    var ov = document.createElement('div');
    ov.className = 'wk-lb';
    ov.innerHTML = '<button type="button" class="wk-lb-x" aria-label="סגירה">✕</button><div class="wk-lb-track">' + figs.map(function (f) {
      var im = f.querySelector('img'), c = f.querySelector('figcaption');
      return '<figure><img src="' + esc(im ? im.getAttribute('src') : '') + '" alt="">' + (c ? '<figcaption>' + esc(c.textContent) + '</figcaption>' : '') + '</figure>';
    }).join('') + '</div>' + (figs.length > 1 ? '<div class="wk-lb-n" dir="ltr"></div>' : '');
    document.body.appendChild(ov);
    var tr = ov.querySelector('.wk-lb-track'), n = ov.querySelector('.wk-lb-n');
    function paint() { if (n) n.textContent = (Math.round(Math.abs(tr.scrollLeft) / (tr.clientWidth || 1)) + 1) + ' / ' + figs.length; }
    if (tr.children[i]) tr.children[i].scrollIntoView({ inline: 'start', block: 'nearest' });
    paint();
    tr.addEventListener('scroll', paint, { passive: true });
    tr.addEventListener('scrollend', paint);
    function key(e) { if (e.key === 'Escape') shut(); }
    function shut() { ov.remove(); document.removeEventListener('keydown', key); }
    document.addEventListener('keydown', key);
    ov.addEventListener('click', function (e) { var t = e.target; if (t === ov || t.tagName === 'FIGURE' || t.classList.contains('wk-lb-x') || t.classList.contains('wk-lb-track')) shut(); });
    track('fan', 'photo');
  }
  function couponSheet(b, ctx) {
    var t = ctx.t, c = b.coupon, x = (b.biz || [])[0] || {}, inf = bizInfo(x);
    var hero = b.heroWide
      ? '<div class="wk-hero ben wk-hero-wide">' + closeBtn('ben', ctx) + '<img class="wk-wide-img" src="' + esc(b.heroWide) + '" alt=""' + (b.heroWideRatio ? ' style="aspect-ratio:' + esc(b.heroWideRatio) + '"' : '') + '>' +
        '<div class="wk-wide-txt' + (b.wideSlim ? ' slim' : '') + '"><div class="wk-wide-row"><span class="wk-badge">' + esc(b.badge) + (b.tag2 ? ' · ' + esc(b.tag2) : '') + '</span>' +
        blogo(b, Number(b.wideLogoH) || 30, ' big') + '</div>' + (b.kicker ? '<div class="wk-kick">' + esc(b.kicker) + '</div>' : '') + '<div class="t' + (b.titleWas ? ' deal' : '') + '">' + (b.titleWas ? '<s class="was">' + esc(b.titleWas) + '</s>' : '') + esc(b.title) + (b.titleTag ? '<span class="wk-ttag">' + esc(b.titleTag) + '</span>' : '') + (b.wideSlim && b.slimSub ? '<small>' + esc(b.slimSub) + '</small>' : '') + '</div>' + (b.titleSub ? '<div class="wk-tsub">' + esc(b.titleSub) + '</div>' : '') +
        (b.hint ? '<div class="tag' + (b.hintBig ? ' big' : '') + '">' + esc(b.hint) + '</div>' : '') + '</div></div>'
      : '<div class="wk-hero ben">' + closeBtn('ben', ctx) + '<span class="wk-badge">' + esc(b.badge) + '</span><div class="t">' + esc(b.title) + '</div></div>';
    var gifts = (b.gifts || []).map(function (g) { return '<div class="wk-pc wk-gift' + (g.was ? ' wk-gift-was' : '') + '"><span>' + (/^[+\-]/.test(g.big) ? '<bdi dir="ltr">' + esc(g.big) + '</bdi>' : esc(g.big)) + '</span><b>' + esc(g.line) + '</b>' + (g.sub ? '<small>' + esc(g.sub) + '</small>' : '') + '</div>'; }).join('');
    // §775 (רמי, 13.11) השורה של העסק = "כניסה לאתר" עם הכתובת - ישר לאתר (בלי כפתור כרטיס ובלי כפתור אתר כפול)
    // §868 c.siteName / c.siteText - כותרת ושורה קריאה כשהקישור הוא לעמוד מוצר (כתובת מקודדת בעברית)
    var host = c.url ? String(c.url).replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '') : '';
    var logo = inf.logo ? '<img class="wk-logo" src="' + esc(inf.logo) + '" alt="">' : x.name ? '<div class="wk-logo wk-logo-l">' + esc(x.name.charAt(0)) + '</div>' : '';
    var row = c.url ? '<a class="wk-row wk-row-site" href="' + esc(c.url) + '" target="_blank" rel="noopener"' + (ctx.preview ? ' tabindex="-1" style="pointer-events:none"' : ' onclick="return WK.siteGo(event,this,\'siteBtn\')"') + '>' + logo +
        '<div class="wk-row-main"><div class="wk-row-name">' + esc(c.siteName || 'כניסה לאתר') + '</div><div class="wk-row-sub"' + (c.siteText ? '' : ' dir="ltr"') + '>' + esc(c.siteText || host) + '</div>' + siteHint(b, ctx) + '</div>' + GO + '</a>'
      : x.name ? '<div class="wk-row"' + (inf.id ? act(ctx, "WK.biz('" + inf.id + "')") : '') + '>' + logo +
        '<div class="wk-row-main"><div class="wk-row-name">' + esc(x.name) + '</div>' + (inf.area ? '<div class="wk-row-sub">' + esc(inf.area) + '</div>' : '') + '</div>' + GO + '</div>' : '';
    // §868 (רמי, 16.12: "מתחת תן קישור לשאר הכוסות") - c.moreSites: עוד שורות קישור מתחת לשורת האתר, באותו עיצוב
    if (c.url && (c.moreSites || []).length) row += c.moreSites.map(function (m) {
      return '<a class="wk-row wk-row-site" href="' + esc(m.url) + '" target="_blank" rel="noopener"' + (ctx.preview ? ' tabindex="-1" style="pointer-events:none"' : ' onclick="return WK.siteGo(event,this,\'siteMore\')"') + '>' + logo +
        '<div class="wk-row-main"><div class="wk-row-name">' + esc(m.name) + '</div>' + (m.text ? '<div class="wk-row-sub">' + esc(m.text) + '</div>' : '') + '</div>' + GO + '</a>';
    }).join('');
    var igRow = igRowHtml(c.instagram, ctx, 'ben', c.igText);
    return hero + '<div class="wk-in">' +
      '<div class="wk-timer"><div class="row"><span>' + leftHtml(t) + '</span><span>עד ' + t.end + '</span></div><div class="bar"><i style="width:' + t.pct.toFixed(1) + '%"></i></div></div>' +
      (b.introHead ? '<h3 class="wk-ihead"><span>' + esc(b.introHead) + '</span></h3>' : '') +   // §868 כותרת משנה מעל הפתיחה
      (b.intro ? '<p class="wk-p">' + esc(b.intro) + '</p>' : '') +
      (inf.id && b.heart !== false ? '<div class="wk-nudge wk-ben-heart">' + benLikeBtn(ctx, 'לפרגן ל' + x.name) + '<div data-wk-blike-nudge>' + benLikeNudge(x.name) + '</div></div>' : '') +
      (gifts ? '<div class="wk-price">' + gifts + '</div>' : '') +
      // §776 (רמי, 16.11) הקופון מתחת ל-50 ₪, מתחתיו הכניסה לאתר, ואז המבצעים באתר
      // §830 (רמי, 2.12: "עמוס ולא מבינים את ההפרדה בין האתר לחנות") whereHead - כותרת אחת "איפה מממשים?", מתחתיה "באתר" ו"בחנויות" עם קו מפריד
      (b.whereHead ? '<div class="wk-where-head">' + esc(b.whereHead) + '</div>' : '') +
      '<div class="wk-sec wk-cp' + (b.whereHead ? ' wk-where-part' : '') + '"><h3>' + esc(b.whereTitle || 'איפה מממשים') + '</h3>' + (b.whereSub && !b.whereHead ? '<div class="wk-where-sub">' + esc(b.whereSub) + '</div>' : '') +
        '<div class="wk-cp-box" id="wkCouponBox">' + couponBoxInner(b, ctx) + '</div>' + row + (b.whereSub && b.whereHead ? '<p class="wk-where-note">' + esc(b.whereSub) + '</p>' : '') + igRow + '</div>' +
      (b.store ? storeSecHtml(b, ctx) : '') +   // §816
      (b.promo ? '<div class="wk-rot wk-promo"><b>' + esc(b.promo.title || '') + '</b>' + paraHtml(b.promo.text || '') +
        // §775 "כמה שווה לקנות": כמות · מחיר באתר · מה משלמים · לחולצה
        ((b.promo.rows || []).length ? '<div class="wk-worth"><div class="h"><span>קונים</span><span>במקום</span><span>משלמים</span></div>' + b.promo.rows.map(function (r) {
          return '<div class="r"><span>' + esc(r.q) + '</span><s>' + esc(r.was) + '</s><b>' + esc(r.now) + (r.per ? '<small>' + esc(r.per) + '</small>' : '') + '</b></div>'; }).join('') + '</div>' : '') +
        (b.promo.foot ? '<p class="wk-worth-ft">' + esc(b.promo.foot) + '</p>' : '') + '</div>' : '') +
      (b.shop ? shopHtml(b) : '') +
      // §868 (רמי, 16.12) b.moreShop - עוד מוצרים קבועים באתר: כותרת, שורה ותמונה לחיצה, מתחת לריבוע הצהוב שסוגר את המוצרים (רמי: "הריבוע הצהוב התחתון אחרי המוצרים")
      (b.moreShop ? '<div class="wk-xshop">' + (b.moreShop.title ? '<h3>' + esc(b.moreShop.title) + '</h3>' : '') + (b.moreShop.text ? '<p>' + esc(b.moreShop.text) + '</p>' : '') +
        (b.moreShop.img ? (b.moreShop.url ? '<a href="' + esc(b.moreShop.url) + '" target="_blank" rel="noopener"' + (ctx.preview ? ' tabindex="-1" style="pointer-events:none"' : ' onclick="return WK.siteGo(event,this,\'moreImg\')"') + '>' : '') +
          '<img src="' + esc(b.moreShop.img) + '" alt="' + esc(b.moreShop.alt || b.moreShop.title || '') + '" loading="lazy">' + (b.moreShop.url ? '</a>' : '') : '') +
        (b.moreShop.url && b.moreShop.link ? '<a class="wk-xshop-link" href="' + esc(b.moreShop.url) + '" target="_blank" rel="noopener"' + (ctx.preview ? ' tabindex="-1" style="pointer-events:none"' : ' onclick="return WK.siteGo(event,this,\'moreLink\')"') + '>' + esc(b.moreShop.link) + ' ›</a>' : '') + '</div>' : '') +
      (b.how ? '<div class="wk-rot navy"><b>' + esc(b.howTitle || '') + '</b>' + paraHtml(tok(b.how, t)) + '</div>' : '') +
      // (רמי, 12.11) ההסבר על ההטבה המתחלפת - לא בקובייה למעלה אלא משפט קצר מתחת למד
      cycHtml(t).slice(0, -6) + (b.cycNote ? '<p class="wk-cyc-note">' + esc(tok(b.cycNote, t)) + '</p>' : '') + '</div></div>';
  }
  // ── §816 - קנייה בחנות בקוד אישי (ben.store): האוהד מקבל 4 ספרות מהוורקר (/store-code, 15 דק', לקנייה אחת),
  // מקריא לעובד, והעובד מזין בקישור של החנות (store-redeem.html). כאן: הצגת הקוד, בדיקה כל 4 שנ' אם אושר
  // (/store-status). §816יז - בלי סכום (לא מהחנות ולא מהאוהד; מגיע מהאינטגרציה). המצב נשמר במכשיר לפי עסק+תקופה.
  function storeSecHtml(b, ctx) {
    var s = b.store;
    var rows = (s.branches || []).map(function (br) {
      var q = encodeURIComponent(br.a + ' ' + br.c);
      return '<a class="wk-row wk-row-site" href="https://waze.com/ul?q=' + q + '&navigate=yes" target="_blank" rel="noopener"' + (ctx.preview ? ' tabindex="-1" style="pointer-events:none"' : ' onclick="WK.track(\'ben\',\'waze\')"') + '>' +
        '<div class="wk-logo wk-st-pin"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#FFD400" stroke-width="2.2"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></div>' +
        '<div class="wk-row-main"><div class="wk-row-name">' + esc(br.a) + '</div><div class="wk-row-sub">' + esc(br.c) + ' · ניווט ב-Waze</div>' +
        (s.hours ? '<div class="wk-row-sub wk-st-hrs">' + esc(br.hours || s.hours) + '</div>' : '') + '</div>' + GO + '</a>';   // §828 (רמי, 1.12) השעות בתוך כרטיס הסניף, לא שורה בחוץ
    }).join('');
    return '<div class="wk-sec wk-cp' + (b.whereHead ? ' wk-where-part wk-st-sec' : '') + '"><h3>' + esc(s.title || 'איפה מממשים · בחנות') + '</h3>' +
      '<div class="wk-cp-box" id="wkStoreBox">' + storeBoxInner(b, ctx) + '</div>' +
      // §828 (רמי, 1.12) "מעל החנויות תן כותרת שזה החנויות"
      (rows ? '<div class="wk-st-brh">' + esc(s.branchesTitle || ('החנויות של ' + (s.name || 'העסק'))) + '</div>' : '') + rows + '</div>';
  }
  var store = { open: false, busy: false, err: '', res: null, polling: false };
  function stBizId(b) { return ((b.biz || [])[0] || {}).id || ''; }
  function stKey(b) { return 'hb_storeCode_' + stBizId(b); }
  function stGet(b) {
    try { var o = JSON.parse(localStorage.getItem(stKey(b)) || 'null'); return o && o.start === b.start ? o : {}; } catch (e) { return {}; }
  }
  function stSet(b, o) { try { o.start = b.start; localStorage.setItem(stKey(b), JSON.stringify(o)); } catch (e) {} }
  function hm(ts) { var d = new Date(ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function storeBtn(s, ctx, label) {
    return '<button type="button" class="wk-cp-btn' + (s.btnYellow ? ' wk-st-btn' : '') + '"' + (ctx.preview ? ' tabindex="-1"' : ' onclick="WK.storeCode(1)"') + (store.busy ? ' disabled' : '') + '>' + (store.busy ? 'רגע…' : esc(label || s.btn || 'לקוד לקנייה בחנות')) + '</button>';
  }
  function storeBoxInner(b, ctx) {
    var s = b.store;
    if (ctx.preview) return storeBtn(s, ctx) + '<p class="wk-st-pre">בקופה מקריאים לעובד קוד אישי בן 4 ספרות - והוא מאשר את ההנחה.</p>';
    if (isGuest()) return store.open ? '<div class="wk-cp-guest"><p>הקוד לחנות לחברי Yellow Zone בלבד. מתחברים ומקבלים אותו מיד.</p><a class="wk-cp-site" href="welcome.html">להתחברות / הרשמה</a></div>' : storeBtn(s, ctx);
    var st = stGet(b), now = Date.now(), err = store.err ? '<p class="wk-st-err">' + esc(store.err) + '</p>' : '';
    if (st.rid) {
      var r = store.res && store.res.rid === st.rid ? store.res : null;
      if (!r) { if (!store.fails || Date.now() - (store.lastTry || 0) > 5000) storeStatus(b); return '<div class="wk-cp-guest"><p>' + (store.fails > 1 ? 'לא הצלחנו לבדוק את הקנייה - מנסים שוב…' : 'רגע…') + '</p></div>'; }
      if (!r.branch && Date.now() - (store.resAt || 0) > 60000) storeStatus(b);   // העובד בוחר סניף אחרי האימות
      var head = '<div class="wk-st-ok"><b>✓ ההטבה אושרה ב' + esc(s.name || 'חנות') + '</b><span>' + esc(r.branch ? r.branch + ' · ' : '') + hm(r.at) + '</span>';
      var again = '<button type="button" class="wk-st-new" onclick="WK.storeCode(1)">קנייה נוספת - קוד חדש</button>';
      return head + '<p>תודה שקניתם מאוהדים 💛</p>' + again + err + '</div>';
    }
    if (st.code && st.exp > now) {
      var left = Math.max(0, Math.round((st.exp - now) / 1000));
      storePoll(b);
      return '<div class="wk-cp-code wk-st-code"><small>הקוד שלך לחנות</small><b dir="ltr">' + esc(String(st.code).split('').join(' ')) + '</b>' +
        '<p class="wk-st-say">מקריאים את הקוד לעובד בקופה</p>' +
        '<div class="wk-st-timer">בתוקף עוד <b id="wkStLeft" dir="ltr">' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2) + '</b> · לקנייה אחת</div>' +
        '<button type="button" class="wk-st-new" onclick="WK.storeCode(1)">קוד חדש</button>' + err + '</div>';
    }
    if (st.code) return '<div class="wk-cp-guest"><p>תוקף הקוד נגמר.</p>' + storeBtn(s, ctx, 'לקוד חדש') + err + '</div>';
    return storeBtn(s, ctx) + '<p class="wk-st-pre">בקופה מקריאים לעובד קוד אישי בן 4 ספרות - והוא מאשר את ההנחה.</p>' + err;
  }
  function storePaint() {
    var el = document.getElementById('wkStoreBox'); if (!el || !state.d || !state.d.ben || !state.d.ben.store) return;
    el.innerHTML = storeBoxInner(state.d.ben, {});
  }
  // POST לוורקר עם idToken של החבר - אותם שני מארחים כמו /benefit-shop, 8 שנ' לכל אחד
  function storeApi(path, body) {
    var a = window._auth, u = a && a.currentUser;
    var tok = u && u.getIdToken ? u.getIdToken() : Promise.reject(new Error('no_auth'));
    return Promise.resolve(tok).then(function (idToken) {
      var i = 0, payload = JSON.stringify(Object.assign({ idToken: idToken }, body));
      var next = function () {
        if (i >= API_HOSTS.length) return Promise.reject(new Error('network'));
        var ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(function () { if (ac) ac.abort(); }, 8000);
        return fetch(API_HOSTS[i++] + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, signal: ac ? ac.signal : undefined })
          .then(function (r) { clearTimeout(tm); return r.json(); }, function () { clearTimeout(tm); return next(); });
      };
      return next();
    });
  }
  var STORE_ERR = { not_live: 'ההטבה לא בתוקף כרגע.', not_member: 'הקוד לחברי Yellow Zone מאושרים בלבד.', not_signed_in: 'צריך להתחבר מחדש כדי לקבל קוד.', too_many_attempts: 'יותר מדי בקשות - נסו שוב בעוד כמה דקות.' };
  function storeCode() {
    var b = state.d && state.d.ben; if (!b || !b.store) return;
    store.open = true; store.err = '';
    if (isGuest()) { storePaint(); return; }
    if (store.busy) return;
    store.busy = true; storePaint();
    storeApi('/store-code', { bizId: stBizId(b) }).then(function (j) {
      store.busy = false;
      if (j && j.ok) { stSet(b, { code: j.code, exp: j.exp }); store.res = null; track('ben', 'storeCode'); }
      else store.err = STORE_ERR[j && j.error] || 'לא הצלחנו להביא קוד - נסו שוב.';
      storePaint();
    }, function () { store.busy = false; store.err = 'אין חיבור כרגע - נסו שוב.'; storePaint(); });
  }
  function storeStatus(b) {
    if (store.polling) return;
    var st = stGet(b); if (!st.rid && !st.code) return;
    store.polling = true; store.lastTry = Date.now();
    storeApi('/store-status', st.rid ? { rid: st.rid } : { bizId: stBizId(b), code: st.code }).then(function (j) {
      store.polling = false;
      var cur = stGet(b);
      if (!j || (cur.rid && j.state !== 'redeemed' && j.state !== 'none')) { store.fails = (store.fails || 0) + 1; storePaint(); return; }
      store.fails = 0;
      if (j.state === 'redeemed') {
        if (!cur.rid) track('ben', 'storeRedeemed');
        cur.rid = j.rid; stSet(b, cur); store.res = j; store.resAt = Date.now(); storePaint();
      } else if (j.state === 'none' && cur.rid) { try { localStorage.removeItem(stKey(b)); } catch (e) {} store.res = null; storePaint(); }
    }, function () { store.polling = false; store.fails = (store.fails || 0) + 1; storePaint(); });
  }
  var stPollAt = 0;
  function storePoll(b) { if (Date.now() - stPollAt > 4000) { stPollAt = Date.now(); storeStatus(b); } }
  if (typeof window !== 'undefined') setInterval(function () {
    var el = document.getElementById('wkStoreBox'); if (!el || !state.d || !state.d.ben || !state.d.ben.store) return;
    var b = state.d.ben, st = stGet(b);
    // קנייה שאושרה ועוד לא נטען המצב שלה (רשת נפלה) - ניסיון חוזר כל 5 שנ'
    if (st.rid && !(store.res && store.res.rid === st.rid) && !store.polling && Date.now() - (store.lastTry || 0) > 5000) storeStatus(b);
    if (st.code && !st.rid) {
      if (!(st.exp > Date.now())) { storePaint(); return; }
      storePoll(b);
      var lf = document.getElementById('wkStLeft'), left = Math.round((st.exp - Date.now()) / 1000);
      if (lf) lf.textContent = Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
    }
  }, 1000);
  // §775 - "חנות קטנה": לשוניות לפי קטגוריה + שורה נגללת של כרטיסי חולצה (תמונה, שם, מחיר) - כל כרטיס לדף המוצר באתר.
  // הנתונים מ-window.GS_PRODUCTS (בדמו: תמונת מצב מה-Store API הציבורי של האתר)
  var shop = { tab: '', data: null, loading: false, failed: false };
  var API_HOSTS = ['https://api.yellowzone.co.il', 'https://habayit-hatsahov.web.app/api'];
  function shopLoad(b) {
    if (shop.data || shop.loading || shop.failed || window.GS_PRODUCTS || !b.shop || (b.shop.products || []).length || !(b.shop.site || b.shop.biz)) return;   // §868 shop.products - רשימה קבועה במסמך (Wix - בלי /benefit-shop)
    if (typeof fetch !== 'function') { shop.failed = true; return; }
    shop.loading = true;
    var i = 0, next = function () {
      if (i >= API_HOSTS.length) { shop.loading = false; shop.failed = true; shopRepaint(); return; }
      var ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(function () { if (ac) ac.abort(); }, b.shop.biz ? 20000 : 8000);
      fetch(API_HOSTS[i++] + (b.shop.biz ? '/biz-shop?biz=' + encodeURIComponent(b.shop.biz) : '/benefit-shop?site=' + encodeURIComponent(b.shop.site)), ac ? { signal: ac.signal } : {})
        .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then(function (j) { clearTimeout(tm); if (b.shop.biz) j = bizShopData(j); if (!j || !j.products || !j.products.length) throw new Error('empty'); shop.data = j; shop.loading = false; shopRepaint(); })
        .catch(function () { clearTimeout(tm); next(); });
    };
    next();
  }
  // §1070 shop.biz = מזהה העסק: אותה קולקציה בדיוק כמו "מה יש באתר" בכרטיס העסק (/biz-shop - לשוניות עם מוצרים בתוכן).
  // כאן כל מוצר נושא את הלשוניות שלו (c). אותו מוצר בכמה לשוניות נשאר כפול, כדי שהסדר בכל לשונית יהיה כמו בכרטיס.
  function bizShopData(j) {
    var tabs = [], more = {}, products = [];
    ((j && j.tabs) || []).forEach(function (t) {
      tabs.push(t.t); more[t.t] = { url: t.url || '', all: t.count > t.products.length };
      t.products.forEach(function (p) { products.push({ n: p.n, p: p.p, w: p.w, img: p.img, url: p.url, c: [t.t] }); });
    });
    return { tabs: tabs, more: more, products: products };
  }
  function shopRepaint() {
    var el = document.getElementById('wkShop'); if (!el || !state.d) return;
    var tmp = document.createElement('div'); tmp.innerHTML = shopHtml(state.d.ben);
    el.parentNode.replaceChild(tmp.firstChild, el);
  }
  function shopList(b) { var sb = (b && b.shop) || (state.d && state.d.ben && state.d.ben.shop); return (shop.data && shop.data.products) || window.GS_PRODUCTS || (sb && sb.products) || []; }
  function shopTabs(b) { var sb = (b && b.shop) || (state.d && state.d.ben && state.d.ben.shop); return (shop.data && shop.data.tabs) || window.GS_TABS || (sb && sb.tabs) || []; }
  function shopCards(b) {
    var all = shopList(b), tab = shop.tab || shopTabs(b)[0] || '';
    var list = all.filter(function (p) { return !tab || p.c.indexOf(tab) >= 0; }), max = b.shop.max || 16;
    var cards = list.slice(0, max).map(function (p) {
      return '<a class="wk-pr" href="' + esc(p.url) + '" target="_blank" rel="noopener" onclick="return WK.siteGo(event,this,\'p:' + esc(tab) + '\')">' +   // §775 - הקטגוריה נכנסת לערוץ (מרכז הנתונים: "מה עניין בחנות")
        '<span class="im"><img src="' + esc(p.img) + '" alt="" loading="lazy"></span><span class="nm">' + esc(p.n) + '</span>' +
        '<span class="pp"><b>' + p.p + ' ₪</b>' + (p.w > p.p ? '<s>' + p.w + ' ₪</s>' : '') + '</span></a>';
    }).join('');
    var tm = shop.data && shop.data.more && shop.data.more[tab];   // shop.biz - "לכל המוצרים" נפתח בקטגוריה של הלשונית, כמו בכרטיס
    var more = '<a class="wk-pr wk-pr-more" href="' + esc((tm && tm.url) || b.shop.url || b.coupon.url) + '" target="_blank" rel="noopener" onclick="return WK.siteGo(event,this,\'product\')"><span>' + (tm ? (tm.all ? 'לכל המוצרים' : 'לכל החנות') : list.length > max ? 'עוד ' + (list.length - max) + ' ' + esc(b.shop.unit || 'חולצות') : 'לכל החנות') + '</span><small>' + esc(b.shop.siteName || 'באתר Glory Street') + '</small></a>';
    return cards + more;
  }
  function shopHtml(b) {
    var tabs = shopTabs(b), cur = shop.tab || tabs[0] || '';
    shopLoad(b);
    // עוד אין מוצרים: בזמן הטעינה "טוען…", ואם נכשל - בלי הסקשן (שאר הגיליון עובד)
    if (!shopList(b).length) return '<div class="wk-sec wk-shop" id="wkShop">' + (!shop.loading ? '' : '<h3>' + esc(b.shop.title || 'מהחנות') + '</h3><p class="wk-p">טוען…</p>') + '</div>';
    return '<div class="wk-sec wk-shop" id="wkShop"><h3>' + esc(b.shop.title || 'מהחנות') + '</h3>' +
      (tabs.length ? '<div class="wk-gs-tabs">' + tabs.map(function (t) { return '<button type="button" class="' + (t === cur ? 'on' : '') + '" onclick="WK.shopTab(this.textContent)">' + esc(t) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="wk-prow" id="wkShopRow">' + shopCards(b) + '</div>' + shopFootHtml(b, cur) + '</div>';
  }
  // §828 (רמי, 1.12) הכוכבית לא הייתה מובנת - תיבה: כותרת מודגשת + הסבר + דוגמה מהמוצר הראשון (shop.pct)
  function shopFootHtml(b, tab) {
    var sh = b.shop; if (!sh.foot && !sh.footTitle) return '';
    var ex = '';
    if (sh.pct) {
      var p = shopList(b).filter(function (x) { return !tab || x.c.indexOf(tab) >= 0; })[0];
      if (p && p.p) ex = '<span class="wk-shop-ex">לדוגמה: מוצר שמוצג כאן ב-' + p.p + ' ₪ - אחרי ה-' + sh.pct + '% משלמים <b>' + Math.round(p.p * (100 - sh.pct) / 100) + ' ₪</b></span>';   // §828ג (רמי) בלי מחיר מחוק - התבלבל עם המחיר המחוק בכרטיסי המוצרים
    }
    if (!sh.footTitle) return '<p class="wk-shop-ft">' + esc(sh.foot) + '</p>';
    return '<div class="wk-shop-note"><b>' + esc(sh.footTitle) + '</b>' + (sh.foot ? '<span>' + esc(sh.foot) + '</span>' : '') + ex + '</div>';
  }
  function shopTab(t) {
    shop.tab = t; var row = document.getElementById('wkShopRow'); if (!row || !state.d) return;
    row.innerHTML = shopCards(state.d.ben); row.scrollLeft = 0;
    var ch = row.parentNode.querySelectorAll('.wk-gs-tabs button'); for (var i = 0; i < ch.length; i++) ch[i].classList.toggle('on', ch[i].textContent === t);
    track('ben', 'shopTab');
  }
  // מצב הקוד בגיליון: '' (כפתור) / 'shown' / 'guest'. WK_DEMO_MEMBER=false בדמו = אורח
  var coupon = { state: '', copied: false };
  function couponPaint() { var el = document.getElementById('wkCouponBox'); if (el && state.d) el.innerHTML = couponBoxInner(state.d.ben, {}); hintPaint(); }
  // §1024ב - בכניסה מהתראה הגיליון נפתח לפני שהקודים נטענו: siteHint משאיר מקום ריק, ו-home.html קורא לכאן כשהם מגיעים
  function hintPaint() { if (state.d && state.d.ben) [].forEach.call(document.querySelectorAll('.wk-sc-sub'), function (h) { h.outerHTML = siteHint(state.d.ben, {}) || h.outerHTML; }); }
  function couponReveal(again) {
    var b = state.d && state.d.ben; if (!b) return;
    var code = multiCode(b) ? (couponCodes(b).every(function (x) { return x.code; }) ? 'multi' : '') : couponCode(b);
    coupon.copied = false; coupon.code = multiCode(b) ? '' : code;
    coupon.state = isGuest() ? 'guest' : code ? 'shown' : again ? 'guest' : 'wait';
    if (!again || coupon.state === 'shown') track('ben', coupon.state === 'guest' ? 'couponGuest' : coupon.state === 'shown' ? 'coupon' : 'couponWait');
    couponPaint();
    if (coupon.state === 'wait') setTimeout(function () { couponReveal(true); }, 2000);
  }
  function couponCopy(i) {
    var b0 = state.d && state.d.ben;
    var code = typeof i === 'number' ? ((b0 && couponCodes(b0)[i]) || {}).code : coupon.code || (b0 && couponCode(b0)); if (!code) return;
    var done = function () { coupon.copied = typeof i === 'number' ? i : true; couponPaint(); track('ben', 'copy'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, done); else done();
  }
  function couponReset() { coupon.state = ''; coupon.copied = false; couponPaint(); }
  // §790 (רמי, 19.11: "כן, לשלב" - דמו §789) - 51 עברו לאתר ורק 18 לקחו קוד. כל קישור לאתר בהטבה (שורת האתר,
  // "לאתר", חולצה, "לכל החנות") מעתיק קודם את הקוד (מ-§791 בלי חלון - האתר נפתח מיד).
  // אורח / חבר שהקוד שלו עוד לא נטען - הקישור עובד בדיוק כמו קודם. ערוץ חדש במדידה: siteCopy.
  function siteHint(b, ctx) {
    if (ctx.preview || isGuest()) return '';
    var x = siteCode(b);
    return x ? '<div class="wk-sc-sub">הקוד <b dir="ltr">' + esc(x.code) + '</b>' + (x.label ? ' (' + esc(x.label) + ')' : '') + ' מועתק לבד</div>' : '<div class="wk-sc-sub" style="display:none"></div>';
  }
  function copyText(code) {
    var legacy = function () {
      var t = document.createElement('textarea'); t.value = code; t.setAttribute('readonly', '');
      // 16px - אחרת אייפון (ומובייל בכלל) עושה זום כשהתיבה מקבלת פוקוס
      t.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0';
      document.body.appendChild(t); t.select(); try { t.setSelectionRange(0, code.length); } catch (e) {}
      try { document.execCommand('copy'); } catch (e) {}
      t.blur(); document.body.removeChild(t);
    };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(code).catch(legacy); return; } } catch (e) {}
    legacy();
  }
  // §791 (רמי, 19.11: "תוריד את הלחיצה הנוספת") - בלי החלון: הלחיצה מעתיקה את הקוד והאתר נפתח מיד
  // (הקישור עצמו, אותו מסלול כמו קודם). השורה כבר אומרת מראש "הקוד מועתק לבד", ובחזרה לאפליקציה תיבת הקוד = "הועתק ✓".
  function siteGo(ev, el, ch) {
    track('ben', ch);
    var b = state.d && state.d.ben, x = b && !isGuest() ? siteCode(b) : null;
    if (!x) return true;   // אורח / קוד שעוד לא נטען - הקישור נפתח כמו קודם
    copyText(x.code);
    coupon.state = 'shown'; coupon.code = x.i < 0 ? x.code : ''; coupon.copied = x.i < 0 ? true : x.i; couponPaint();
    track('ben', 'siteCopy');
    copiedToast(x);
    // §793 (רמי, 19.11: "עובר ישירות ולא אומר שהקוד הועתק") - באפליקציה: ההודעה על המסך שנייה וחצי, ואז האתר.
    // מעבר לכתובת חיצונית באפליקציה (Capacitor, בלי allowNavigation) נפתח תמיד בדפדפן של הטלפון - גם בלי לחיצה,
    // ולכן location.href מושהה בטוח שם. בדפדפן רגיל - הקישור נפתח מיד בלשונית חדשה, וההודעה מחכה כשחוזרים.
    var href = el && el.getAttribute('href');
    if (href && /YellowZoneApp/.test(navigator.userAgent || '')) {
      if (ev && ev.preventDefault) ev.preventDefault();
      setTimeout(function () { location.href = href; }, x.others.length ? 2200 : 1500);   // §1024 כמה קודים = עוד שורה לקרוא
      return false;
    }
    return true;
  }
  var ctEl = null;
  function copiedToast(x) {
    if (!ctEl) { ctEl = document.createElement('div'); ctEl.className = 'wk-ct'; document.body.appendChild(ctEl); }
    ctEl.innerHTML = '<b>✓ הקוד הועתק</b><span class="c" dir="ltr">' + esc(x.code) + '</span>' + (x.label ? '<small class="d">' + esc(x.label + (x.sub ? ' ב-' + x.sub : '')) + '</small>' : '') + '<small>בקופה באתר מדביקים אותו בשדה "קוד קופון"</small>' +
      x.others.map(function (o) { return '<small class="o">קונים ' + esc(o.label) + '? הקוד הוא <bdi dir="ltr">' + esc(o.code) + '</bdi></small>'; }).join('');
    ctEl.classList.remove('on'); void ctEl.offsetWidth; ctEl.classList.add('on');
    clearTimeout(ctEl._t); ctEl._t = setTimeout(function () { ctEl.classList.remove('on'); }, 4000);
  }

  // §775 הלוגו של העסק - brandLogoCrop = [מלמעלה, מלמטה, רוחב המקור, משמאל?, מימין?]; brandLogoClear = בלי הרקע הלבן, הכיתוב בשחור (הלוגו מהאתר שלו שקוף עם כיתוב בהיר) בפיקסלים של התמונה המקורית: לוגו ריבועי
  // עם שוליים לבנים (Glory: 512×512, הכיתוב בשורות 195-307) נחתך לגובה הכיתוב בלבד, בלי קובץ חדש
  function blogo(b, h, cls) {
    if (!b.brandLogo) return '';
    var c = b.brandLogoCrop, img;
    if (c) { var k = h / (c[1] - c[0]), l = c[3] || 0, r = c[4] || c[2]; img = '<span class="cr" style="height:' + h + 'px;width:' + Math.round((r - l) * k) + 'px"><img src="' + esc(b.brandLogo) + '" alt="" style="width:' + Math.round(c[2] * k) + 'px;height:auto;position:absolute;top:' + Math.round(-c[0] * k) + 'px;left:' + Math.round(-l * k) + 'px"></span>'; }
    else img = '<img src="' + esc(b.brandLogo) + '" alt="" style="height:' + h + 'px">';
    return '<span class="wk-blogo' + cls + (b.brandLogoClear ? ' clear' : '') + (b.brandLogoRound ? ' round' : '') + '">' + img + '</span>';
  }
  function closeBtn(kind, ctx) { return ctx.preview ? '' : '<button type="button" class="wk-close" onclick="WK.close(\'' + kind + '\')" aria-label="סגירה">' + X + '</button>'; }

  function sheetInner(kind, d, ctx) {
    var t = ctx.t;
    if (kind === 'ben' && d.ben.coupon) return couponSheet(d.ben, ctx);
    if (kind === 'ben') {
      var b = d.ben;
      // (רמי, 24.10) בלי עיגול-הדמיית-הגודל ליד כל מחיר - גודל ומחיר בלבד
      var prices = b.prices.map(function (p) {
        return '<div class="wk-pc"><b>' + esc(p.size) + '</b>' + (p.was ? '<s>' + esc(p.was) + '</s>' : '') + '<span>' + esc(p.price) + '</span></div>';
      }).join('');
      var list = rotated(b.biz, ctx);
      var rows = list.map(function (x, i) {
        var inf = bizInfo(x);
        if (!x.name) return '<div class="wk-row wk-row-tbd"><div class="wk-logo"></div><div class="wk-row-main"><div class="wk-row-name">מקום שמור ' + (i + 1) + '</div><div class="wk-row-sub">ייקבע בקרוב</div></div></div>';
        return '<div class="wk-row"' + (inf.id ? act(ctx, "WK.biz('" + inf.id + "')") : '') + '>' +
          (inf.logo ? '<img class="wk-logo" src="' + esc(inf.logo) + '" alt="">' : '<div class="wk-logo wk-logo-l">' + esc(x.name.charAt(0)) + '</div>') +
          '<div class="wk-row-main"><div class="wk-row-name">' + esc(x.name) + '</div>' + (inf.area ? '<div class="wk-row-sub">' + esc(inf.area) + '</div>' : '') + '</div>' + GO + '</div>';
      }).join('');
      // §610ד (רמי, 25.10) ראש הגיליון כמו בכל הגיליונות: צהוב, והשור מהתיבה בחוץ משמאל
      // (רמי, 25.10) "שיגמר בשור, בלי רווח": גובה הראש = עד תחתית התמונה, והשור נחתך בשפה (בלי דהייה למטה)
      return (b.photo ? '<div class="wk-hero page wk-th-yellow has-photo" style="min-height:' + (Number(b.photoH || 0) + Number(b.photoTop || 0)) + 'px' + (b.photoBg ? ';background:' + esc(b.photoBg) : '') + '">' + closeBtn(kind, ctx) +
        '<span class="wk-bgwrap"><img class="wk-photo" src="' + esc(b.photo) + '" alt=""' + photoStyle(Object.assign({}, b, { photoFadeBottom: 0 })) + '></span>' +
        '<span class="wk-badge">' + esc(b.badge) + (b.tag2 ? ' · ' + esc(b.tag2) : '') + '</span><div class="t">' + esc(b.title) + '</div>' +
        // (רמי, 25.10) גם בפנים - "5 מקעקעים מאזורים שונים" מתחת לכותרת, שלא ייראה ריק
        (b.hint ? '<div class="tag">' + esc(String(b.hint).split('{n}').join(b.biz.length)) + '</div>' : '') + '</div>' :
      '<div class="wk-hero ben' + (b.heroImg ? ' has-img' : '') + '">' + closeBtn(kind, ctx) + (b.heroImg ? '<img class="wk-hero-img" src="' + esc(b.heroImg) + '" alt="">' : '') +
        '<span class="wk-badge">' + esc(b.badge) + (b.tag2 ? ' · ' + esc(b.tag2) : '') + '</span><div class="t">' + esc(b.title) + '</div></div>') +
        '<div class="wk-in">' +
        (b.explain ? '<div class="wk-rot"><b>' + esc(b.explainTitle || '') + '</b><p>' + esc(tok(b.explain, t)) + '</p></div>' : '') +
        // (רמי, 24.10) המקעקעים גם למעלה - שורה קומפקטית של לוגואים, בלי לדחוק את ההסבר; הרשימה המלאה נשארת למטה
        '<div class="wk-strip"><h3>' + b.biz.length + ' ' + esc(b.bizNoun || 'עסקים') + ' בהטבה</h3><div>' + list.map(function (x) {
          var inf = bizInfo(x);
          if (!x.name) return '<span class="wk-av tbd"><i>?</i><em>בקרוב</em></span>';
          return '<span class="wk-av"' + (inf.id ? act(ctx, "WK.biz('" + inf.id + "')") : '') + '>' +
            (inf.logo ? '<img src="' + esc(inf.logo) + '" alt="">' : '<i>' + esc(x.name.charAt(0)) + '</i>') + '<em>' + esc(x.name) + '</em></span>';
        }).join('') + '</div></div>' +
        '<div class="wk-timer"><div class="row"><span>' + leftHtml(t) + '</span><span>עד ' + t.end + '</span></div><div class="bar"><i style="width:' + t.pct.toFixed(1) + '%"></i></div></div>' +
        (b.intro ? '<p class="wk-p">' + esc(b.intro) + '</p>' : '') +
        // §610 - מה מקעקעים: סמל או כיתוב (דוגמה)
        ((b.options || []).length ? '<div class="wk-opts">' + b.options.map(function (o) {
          return '<div class="wk-opt">' + (o.img ? '<img src="' + esc(o.img) + '" alt="">' : '<span class="tx">' + esc(o.text || '') + '</span>') + '<small>' + esc(o.label || '') + '</small></div>'; }).join('') + '</div>' : '') +
        '<div class="wk-price">' + prices + '</div>' +
        (b.after ? '<p class="wk-p">' + esc(b.after) + '</p>' : '') +
        // איך זה עובד - סוגרים מול המקעקע (רמי, 24.10)
        (b.how ? '<div class="wk-rot navy"><b>' + esc(b.howTitle || '') + '</b>' + paraHtml(tok(b.how, t)) + '</div>' : '') +
        '<div class="wk-sec"><h3>' + esc(b.whereTitle) + ' · ' + b.biz.length + ' ' + esc(b.bizNoun || 'עסקים') + '</h3>' +
        (b.howTo ? '<p class="wk-cta-line">' + esc(b.howTo) + '</p>' : '') + '<div class="wk-rows">' + rows + '</div></div>' +
        // §617 (רמי, 26.10) במקום המשפט שחזר על ההסבר למעלה - מד: מתי ההטבה הזו נגמרת ומתי מתחילה החדשה
        '<div class="wk-cyc"><div class="lb"><span><b>ההטבה הנוכחית</b>' + dm(t.p.start) + ' - ' + t.end + '</span><span><b>הטבה חדשה</b>מ-' + t.next + '</span></div>' +
          '<div class="tr"><span class="cur"><i style="width:' + t.pct.toFixed(1) + '%"></i><em style="inset-inline-start:' + t.pct.toFixed(1) + '%"></em></span><span class="nx"></span></div>' +
          '<div class="ft">' + (t.left === 1 ? 'יום אחרון להטבה הזו' : 'עוד ' + t.left + ' ימים להטבה הזו') + '</div></div>' +
        '</div>';
    }
    if (kind === 'fan') {
      // §610 - תמונת בעל העסק (heroImg) בראש הגיליון; בלעדיה - תמונת השער של העסק
      // §776 (רמי, 16.11: "בתמונה הפנימית תוריד את הזמנים") - בלי "עד X · 2 בחודש" על התמונה; התאריכים במד למטה
      var f = d.fan, cover = f.heroImg || f.cover || (KNOWN[f.biz] || {}).cover || '', story = f.hasStory;
      var chips = String(f.chips || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var bizId = f.bizId || (KNOWN[f.biz] || {}).id || '';
      var links = (f.bizLinks || []).filter(function (l) { return l && l.id && l.name; });
      var hasLike = !!(likeKey(d) || ctx.preview), first = firstName(d);
      return '<div class="wk-hero' + (f.heroImg ? ' fan-photo' : '') + (hasLike ? ' has-like' : '') + '"' + (cover ? ' style="background-image:url(\'' + esc(cover) + '\')' + (f.heroImg && f.heroPos ? ';background-position:' + esc(f.heroPos) : '') + '"' : '') + '>' + closeBtn(kind, ctx) + // §865 heroPos (רמי, 16.12: "את התמונה הפנימית קצת תעלה")
        (hasLike ? '<div class="wk-hero-like">' + likeBtn('wk-heart', ctx, 'לפרגן ל' + first) + '<div class="wk-like-count" data-wk-like-count>' + likeHeroInner() + '</div></div>' : '') +
        '<div class="wk-fan-top"><span class="wk-badge">האוהד שמאחורי העסק</span>' + (f.cadence ? '<span class="wk-cad">' + esc(tok(f.cadence, t)) + '</span>' : '') + '</div><div class="t">' + esc(f.biz || 'בחרו עסק') + '</div>' +
        // §776 (רמי, 16.11: "את התגיות… תשים מתחת ל'מאמא שושה' בתמונה הפנימית")
        (chips.length ? '<div class="wk-chips wk-chips-hero">' + chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="wk-in wk-in-fan">' +
        (f.owner ? '<div class="wk-owner"><div class="wk-avatar">' + esc(f.owner.charAt(0)) + '</div><div><div class="wk-owner-name">' + esc(f.owner) + '</div>' +
          '<div class="wk-owner-role">בעל העסק' + (f.showFan && f.fanTag ? ' <span class="wk-fan">✓ ' + esc(f.fanTag) + '</span>' : '') + (f.showFan && f.fanTag2 ? ' <span class="wk-fan">' + esc(f.fanTag2) + '</span>' : '') + '</div></div></div>' : '') +
        (hasLike ? '<div class="wk-nudge">' + likeBtn('wk-heart-mini', ctx, 'לפרגן ל' + first) + '<div data-wk-like-nudge>' + likeNudgeInner(first, likeBizName(d), ((d || {}).fan || {}).likeText) + '</div></div>' : '') +
        // §865 (רמי, 16.12: "את לכרטיס העסק נשים למעלה... יש לו 2 עסקים, שים לשניהם ושיפרגנו") - bizLinks: [{id, name}] = כפתורים למעלה במקום הכפתור שבסוף
        (links.length ? '<div class="wk-bizlinks">' + (f.bizLinksLine ? '<p>' + esc(f.bizLinksLine) + '</p>' : '') + '<div class="row">' + links.map(function (l, i) { return '<button type="button" class="' + (i ? 'alt' : '') + '"' + act(ctx, "WK.biz('" + esc(l.id) + "')") + '><small>לכרטיס העסק</small>' + esc(l.name) + '</button>'; }).join('') + '</div></div>' : '') +
        '<div class="wk-lead">' + (f.title ? '<b>' + esc(f.title) + '</b>' : '') + fill(f.text, 'טקסט על האוהד ועל העסק') + '</div>' +
        (story && f.sections && f.sections.length ? (f.quote ? '<div class="wk-quote">"' + esc(f.quote) + '"</div>' : '') +
          f.sections.filter(function (x) { return x.h || x.p || x.big || x.sep; }).map(function (x) {
            // §776 (רמי, 16.11: "תייצר הפרדה… ככה זה פשוט מלא טקסט") - sep: קו מפריד עם כותרת + שורת תמונות נגללת
            if (x.sep) return '<div class="wk-sep">' + (x.logo ? '<img class="wk-sep-logo" src="' + esc(x.logo) + '" alt="">' : '') + '<div class="wk-sep-h"><i></i><span>' + esc(x.sep) + '</span><i></i></div>' + (x.sub ? '<p class="wk-sep-sub">' + esc(x.sub) + '</p>' : '') + vidHtml(x.video, ctx) +
              ((x.imgs || []).length ? '<div class="wk-sep-imgs">' + x.imgs.map(function (m) { return '<figure' + (ctx.preview ? '' : ' onclick="WK.zoom(this)"') + '><img src="' + esc(m.src || m) + '" alt="" loading="lazy">' + (m.cap ? '<figcaption>' + esc(m.cap) + '</figcaption>' : '') + '</figure>'; }).join('') + '</div>' : '') + '</div>';
            // §776 (רמי, 15.11: "את ההטבה תדגיש… שיהיה יותר שווה") - hl: קופסה צהובה עם big/sub ותמונה
            if (x.hl) return '<div class="wk-sec wk-hl">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '') + '<div class="wk-hl-in">' + (x.h ? '<span class="wk-hl-tag">' + esc(x.h) + '</span>' : '') +
              (x.big ? '<div class="wk-hl-big' + (x.oneLine ? ' one' : '') + '">' + esc(x.big) + '</div>' : '') + (x.sub ? '<div class="wk-hl-sub">' + esc(x.sub) + '</div>' : '') + paraHtml(x.p) + '</div></div>';
            return '<div class="wk-sec">' + (x.h ? '<h3>' + esc(x.h) + '</h3>' : '') + paraHtml(x.p) + '</div>'; }).join('') : '') +
        (story && !(f.sections && f.sections.length) ? '<div class="wk-quote">"' + fill(f.quote, 'משפט אחד שלו - מה מכבי בשבילו') + '"</div>' +
          '<div class="wk-sec"><h3>ביציע</h3><p>' + fill(f.stand, 'ממתי במגרש, איפה יושב, עם מי, רגע שלא יישכח - ימולא אחרי השיחה') + '</p></div>' +
          '<div class="wk-sec"><h3>איך הגיע לעסק</h3><p>' + fill(f.how, 'איך נפתח העסק ומה הקשר ליציע - ימולא אחרי השיחה') + '</p></div>' +
          '<div class="wk-sec"><h3>למה Yellow Zone</h3><p>' + fill(f.why, 'במילים שלו: למה חשוב שאוהדים יקנו מאוהדים') + '</p></div>' : '') +
        // §776 (רמי, 15.11: "את המד תשים הכי למטה מתחת לכרטיס העסק") - הכפתור בזרימה (לא צף) ואחריו המד
        igRowHtml(f.instagram, ctx, 'fan') +
        (links.length ? '' : '<div class="wk-bar-btn wk-flow"><button type="button"' + (bizId ? act(ctx, "WK.biz('" + bizId + "')") : '') + '>לכרטיס העסק וההטבה</button></div>') +
        cycHtml(t, true).slice(0, -6) + (f.cadenceNote ? '<p class="wk-cyc-note">' + (f.explainTitle ? '<b>' + esc(f.explainTitle) + '</b> ' : '') + esc(tok(f.cadenceNote, t)) + '</p>' : '') + '</div>' +
        '</div>';
    }
    var p = d.pages[kind];
    var secs = p.steps
      // שורות "• " בצעד = נקודות (paraHtml), כמו בשאר הגיליונות
      ? '<ol class="wk-steps">' + p.sections.map(function (s, i) { return '<li><i>' + (i + 1) + '</i><div><b>' + esc(s.h) + '</b><div class="wk-sp">' + paraHtml(s.p) + '</div>' + (s.img ? passHtml(s.img, s.imgCap) : '') + '</div></li>'; }).join('') + '</ol>'
      : p.sections.map(function (s) { return '<div class="wk-sec">' + (s.h ? '<h3>' + esc(s.h) + '</h3>' : '') + paraHtml(s.p) + (s.img ? passHtml(s.img, s.imgCap) : '') + '</div>'; }).join('');
    if (p.introTitle || p.intro) secs = '<div class="wk-rot"><b>' + esc(p.introTitle || '') + '</b>' + (p.intro ? '<p>' + esc(p.intro) + '</p>' : '') + '</div>' + secs;
    secs += p.exBiz ? '<div class="wk-sec wk-ex">' + (p.exTitle ? '<h3>' + esc(p.exTitle) + '</h3>' : '') + passHtml(p.exBiz, p.exCap) + '</div>' : '';
    secs += p.bizNote ? '<div class="wk-rot navy"><b>לבעלי עסקים</b><p>' + esc(p.bizNote) + '</p></div>' : '';
    secs += p.note ? '<div class="wk-small">' + esc(p.note) + '</div>' : '';
    var cta = function (c) { return c && c.label ? '<button type="button" class="wk-cta"' + act(ctx, "WK.act('" + esc(c.act) + "')") + '>' + esc(c.label) + '</button>' : ''; };
    // (רמי, 24.10) ראש הגיליון בעיצוב של התיבה בחוץ: אותו צבע, אותו שור / אותה תמונה, אותה תווית
    var hs = p.photo && p.photoBg ? ' style="background:' + esc(p.photoBg) + '"'
      : p.cover ? ' style="background-image:linear-gradient(180deg,rgba(10,42,102,.55) 0,rgba(10,42,102,.2) 40%,rgba(10,42,102,.92) 100%),url(\'' + esc(p.cover) + '\')"' : '';
    return '<div class="wk-hero page wk-th-' + esc(p.slideTheme || p.theme || 'navy') + (p.photo ? ' has-photo' : '') + (p.cover ? ' has-cover' : '') + '"' + hs + '>' + closeBtn(kind, ctx) +
      (p.photo ? '<span class="wk-bgwrap"><img class="wk-photo" src="' + esc(p.photo) + '" alt=""' + photoStyle(p) + '></span>' : '') +
      (p.badge ? '<span class="wk-badge">' + esc(p.badge) + '</span>' : '') +
      (p.heroWho ? '<div class="who">' + esc(p.heroWho) + '</div>' : '') + '<div class="t">' + esc(p.heroTitle) + '</div>' +
      // (רמי, 24.10) ב"מי אנחנו" המשפט "אוהד שקונה מאוהד - מקבל יותר" נשאר בכותרת - בחלק התחתון שלה
      (p.heroTag ? '<div class="tag' + (p.tagBottom ? ' low' : '') + '">' + esc(p.heroTag) + '</div>' : '') + '</div>' +
      '<div class="wk-in">' + (p.quote ? '<div class="wk-quote">' + esc(p.quote) + '</div>' : '') + secs +
      (cta(p.cta) || cta(p.cta2) ? '<div class="wk-ctas">' + cta(p.cta) + cta(p.cta2) + '</div>' : '') + followHtml(p, ctx) + '</div>';
  }

  // ── עיצוב (משותף לשני הדמואים) ─────────────────────────────────────────────────────────
  var CSS = [
    '.wk{padding:16px 0 4px}',
    '.wk-track{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding:2px 16px 4px;scroll-padding:0 16px;scrollbar-width:none}',
    '.wk-track::-webkit-scrollbar{display:none}',
    '.wk-slide{position:relative;flex:0 0 86%;height:212px;border-radius:20px;overflow:hidden;scroll-snap-align:start;cursor:pointer;display:flex;flex-direction:column;justify-content:flex-end;padding:14px 16px;color:#fff;-webkit-tap-highlight-color:transparent;box-shadow:0 1px 2px rgba(10,42,102,.08);box-sizing:border-box;font-family:Rubik,sans-serif}',
    '.wk-slide:active{transform:scale(.985)}',
    '.wk-dots{display:flex;justify-content:center;gap:5px;margin-top:10px}',
    '.wk-dots i{width:6px;height:6px;border-radius:999px;background:#D5D9E2;transition:width .2s,background .2s}',
    '.wk-dots i.on{width:18px;background:#0A2A66}',
    '.wk-badge{display:inline-block;align-self:flex-start;padding:4px 10px;border-radius:999px;background:#FFD400;color:#0A2A66;font-size:11px;font-weight:800;letter-spacing:.02em}',
    '.wk-tags{display:flex;gap:5px;flex-wrap:wrap}',
    '.wk-s-ben .wk-badge2{background:#fff;color:#0A2A66}',
    '.wk-rot{background:#FFF7DB;border:1px solid #FFE9A3;border-radius:14px;padding:12px 14px}',
    '.wk-rot b{display:block;font-size:15px;color:#0A2A66;margin-bottom:3px}',
    '.wk-rot p{margin:0;font-size:14px;line-height:1.6;color:#3A4C7A}',
    '.wk-rot.navy{background:#0A2A66;border-color:#0A2A66}.wk-rot.navy b{color:#FFD400}.wk-rot.navy p{color:#fff;opacity:.92}',
    '.wk{position:relative}',
    '.wk-arr{display:none;position:absolute;top:calc(50% - 30px);width:40px;height:40px;border-radius:50%;border:0;background:#fff;color:#0A2A66;box-shadow:0 2px 10px rgba(10,42,102,.22);cursor:pointer;z-index:2;align-items:center;justify-content:center}',
    '.wk-arr[hidden]{display:none!important}',
    '.wk-arr.prev{right:6px}.wk-arr.next{left:6px}',
    '@media (hover:hover) and (pointer:fine){.wk-arr{display:flex}}',
    '.wk-fill{background:#FFF0B3;color:#6B5200;border-radius:4px;padding:0 4px;font-weight:700}',
    '.wk-go{position:absolute;left:14px;bottom:14px;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center}',
    // 1 - הטבה
    '.wk-s-ben{background:#FFD400;color:#0A2A66;justify-content:space-between}',
    '.wk-s-ben .wk-badge{background:#0A2A66;color:#FFD400}.wk-s-ben .wk-ben-top .wk-badge{white-space:nowrap}',
    // (24.10) למעלה מימין: תווית + כותרת + רמז; למעלה משמאל: עיגול הימים; למטה מימין: המחיר; למטה משמאל: החץ
    '.wk-ben-top{display:flex;flex-direction:column;align-items:flex-start;margin-inline-end:80px}',
    '.wk-s-ben .t{font-size:23px;font-weight:800;letter-spacing:-.02em;line-height:1.12;margin-top:8px;text-wrap:balance}',
    '.wk-hint{font-size:13px;font-weight:700;margin-top:6px;opacity:.78}',
    '.wk-pfrom{line-height:1.05;margin-inline-end:96px}',
    '.wk-pfrom small{display:block;font-size:11.5px;font-weight:800;opacity:.75;margin-bottom:1px}',
    '.wk-pfrom div{display:flex;flex-direction:column;align-items:flex-start;gap:2px}',
    // השור עם סמל מכבי על הזרוע (משמאל למטה) + "לפרטים" ליד החץ (רמי, 24.10)
    '.wk-ben-img{position:absolute;left:0;bottom:0;height:100%;width:auto;z-index:0;pointer-events:none;-webkit-mask-image:linear-gradient(to right,#000 62%,transparent);mask-image:linear-gradient(to right,#000 62%,transparent)}',
    '.wk-s-ben .wk-ben-top,.wk-s-ben .wk-pfrom{position:relative;z-index:1}.wk-s-ben .wk-go,.wk-more{z-index:1}',
    '.wk-s-ben.has-img .wk-ben-top,.wk-s-ben.has-img .wk-pfrom{margin-inline-end:112px}',
    // §1072 הלב על התיבה בחוץ: גובה 34, אזור לחיצה 44
    '.wk-sheart{position:absolute!important;left:10px;bottom:54px;z-index:2;display:flex;align-items:center;gap:5px;height:34px;padding:0 11px;border:0;border-radius:999px;background:#fff;color:#0A2A66;font:800 14px/1 Rubik,sans-serif;box-shadow:0 1px 6px rgba(10,42,102,.3);cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.wk-sheart::after{content:"";position:absolute;inset:-5px}',
    '.wk-sheart svg{width:19px;height:19px}.wk-sheart svg path{fill:none;stroke:#0A2A66;stroke-width:2.2}.wk-sheart span:empty{display:none}',
    '.wk-sheart.liked{background:#FFD400}.wk-sheart.liked svg path{fill:#0A2A66}',
    '.wk-sheart:active{transform:scale(.94)}.wk-sheart.pop svg{animation:wkPop .45s ease}',
    '.wk-sheart:focus-visible{outline:3px solid #0A2A66;outline-offset:2px}',
    '.wk-thx{position:absolute!important;left:10px;bottom:96px;z-index:3;padding:7px 11px;border-radius:10px;background:#0A2A66;color:#fff;font-size:13px;font-weight:700;line-height:1.2;max-width:calc(100% - 20px);box-sizing:border-box;pointer-events:none;animation:wkThx 1.8s forwards}',
    '@keyframes wkThx{0%{opacity:0;transform:translateY(6px)}12%,80%{opacity:1;transform:none}100%{opacity:0}}',
    '@media (max-width:359px){.wk-slide.wk-s-ben:has(.wk-pbot) .wk-photo{transform:scale(.82);transform-origin:0 100%}}',
    '@media (max-width:389px){.wk-slide.wk-s-ben .wk-pbot .t{font-size:20px}}',   // §1072 הכותרת לא עולה על השקית של השור במסך צר
    '.wk-s-fan.has-sheart .who,.wk-s-fan.has-sheart .t{margin-inline-end:72px}',
    '@media (prefers-reduced-motion:reduce){.wk-burst{display:none}.wk-thx,.wk-sheart.pop svg{animation:none}}',
    '.wk-more{position:absolute!important;left:10px;bottom:12px;display:flex;align-items:center;gap:2px;height:32px;padding:0 11px 0 6px;border-radius:999px;background:#0A2A66;color:#FFD400;font-size:13px;font-weight:800;box-shadow:0 2px 8px rgba(10,42,102,.25)}',
    '.wk-hero.ben.has-img{min-height:230px;padding-top:70px;justify-content:flex-end}',
    '.wk-hero-img{position:absolute!important;left:0;bottom:0;height:100%;width:auto;pointer-events:none;-webkit-mask-image:linear-gradient(to right,#000 65%,transparent);mask-image:linear-gradient(to right,#000 65%,transparent)}',
    '.wk-hero.ben.has-img > .t{margin-inline-end:42%}',
    '.wk-rot.navy .wk-ul li{color:#fff}',
    '.wk-rot.navy .wk-ul li::before{background:#FFD400;box-shadow:none}',
    '.wk-pfrom b{font-size:26px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}',
    '.wk-pfrom span{font-size:12.5px;font-weight:700;opacity:.8;white-space:nowrap}',
    // דוגמת תעודת החבר
    '.wk-pass{margin-top:12px}',
    '.wk-pass-ph{border:3px solid #0A2A66;border-radius:24px;padding:12px 10px;background:#FBF8EE;max-width:280px;margin:0 auto;color:#0A2A66}',
    '.wk-pass .yz{border-radius:14px;position:relative;overflow:hidden;background:#FFD400}',
    '.wk-pass .yz img.wm{position:absolute;top:-24px;left:-28px;width:150px;opacity:.13;mix-blend-mode:multiply}',
    '.wk-pass .in{position:relative;padding:13px 15px 14px}',
    '.wk-pass .mid{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}',
    '.wk-pass .lab,.wk-pass .fl{color:rgba(10,42,102,.62);font-size:9.5px;font-weight:700;letter-spacing:.1em}',
    '.wk-pass .nm{font-size:18px;font-weight:800}',
    '.wk-pass .logo{height:15px}',
    '.wk-pass .flds{margin-top:18px;display:flex;gap:16px}',
    '.wk-pass .fv{font-size:14px;font-weight:800;direction:ltr;unicode-bidi:isolate}',
    '.wk-pass .st{margin-top:8px;background:linear-gradient(140deg,#0A2A66 0%,#123A82 100%);border-radius:12px;padding:10px 12px 9px;color:#fff}',
    '.wk-pass .st .h{display:flex;justify-content:space-between;align-items:center;gap:6px}',
    '.wk-pass .r1{display:flex;align-items:center;gap:6px}',
    '.wk-pass .dot{width:7px;height:7px;border-radius:50%;background:#22C55E}',
    '.wk-pass .cap,.wk-pass .mk{font-size:9.5px;font-weight:700;color:#FFD400}',
    '.wk-pass .mk{font-size:9px;font-weight:800;letter-spacing:.06em}',
    '.wk-pass .ft{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,255,255,.14)}',
    '.wk-pass .bz{font-size:15px;font-weight:800}',
    '.wk-pass .clk{font-size:9.5px;font-weight:700;color:#C9D8F5;background:rgba(255,255,255,.1);border-radius:6px;padding:3px 7px;direction:ltr;white-space:nowrap}',
    '.wk-pass-cap{font-size:12px;color:#6B7A9B;text-align:center;margin-top:8px;line-height:1.5}',
    '.wk-s-ben .wk-go{background:#0A2A66;color:#FFD400}',
    // 2 - האוהד שמאחורי העסק
    '.wk-s-fan{background:#0A2A66 center/cover no-repeat}',
    '.wk-s-fan::before{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(6,22,56,.94) 0%,rgba(6,22,56,.45) 55%,rgba(6,22,56,.1) 100%)}',
    // coverShade: 'dark' - הצללה שחורה רק מאחורי הטקסט (פינה ימנית למטה) במקום כחולה על כל התיבה
    '.wk-s-fan.dark::before{background:radial-gradient(ellipse 78% 74% at 100% 100%,rgba(10,10,12,.86) 0%,rgba(10,10,12,.74) 45%,rgba(10,10,12,0) 100%)}',
    '.wk-s-fan > *{position:relative}',
    '.wk-fan-top{position:absolute!important;top:14px;right:16px;left:16px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.wk-cad{font-size:11px;font-weight:800;color:#fff;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:3px 9px;backdrop-filter:blur(4px)}',
    '.wk-s-fan .who{font-size:12px;font-weight:700;color:#FFD400;margin-bottom:3px}',
    '.wk-s-fan .t{font-size:22px;font-weight:800;letter-spacing:-.02em;line-height:1.1}',
    '.wk-s-fan .s{font-size:13px;opacity:.88;margin-top:4px;margin-inline-end:44px;line-height:1.4}',
    '.wk-s-fan > .wk-go{position:absolute;background:#FFD400;color:#0A2A66}',
    // 3-6 - עמודים קבועים
    '.wk-s-page{justify-content:space-between}',
    '.wk-s-page::after{content:"";position:absolute;left:-40px;top:-40px;width:170px;height:170px;border-radius:50%;background:rgba(255,212,0,.12)}',
    // סמל ברקע התיבה (רמי, 24.10): מכבי בהטבה, מגפון ב"מי אנחנו"
    '.wk-bgwrap{position:absolute!important;inset:0;overflow:hidden;z-index:0!important;pointer-events:none;border-radius:inherit}',
    '.wk-bgmark{position:absolute;pointer-events:none;user-select:none}',
    '.wk-s-ben .wk-bgmark{width:280px;height:280px;left:-20px;top:-40px;opacity:.16;transform:rotate(-12deg)}',
    '.wk-s-page.has-bg::after{display:none}',
    '.wk-s-page .wk-bgmark{width:300px;height:300px;left:-30px;top:-50px;opacity:.11;transform:rotate(-14deg);filter:brightness(0) invert(1)}',
    '.wk-s-page > *{position:relative;z-index:1}',
    // השור ב"מי אנחנו": משמאל, חתוך מלמטה (ראש + שלט + גוף), הטקסט מימין
    '.wk-photo{position:absolute;left:-4px;top:-6px;height:356px;width:auto;pointer-events:none;user-select:none;-webkit-mask-image:linear-gradient(to left,transparent 0,#000 22px);mask-image:linear-gradient(to left,transparent 0,#000 22px)}',
    '.wk-s-page.has-photo .t,.wk-s-page.has-photo .s{margin-inline-end:142px}',
    '.wk-s-page .s{white-space:pre-line}',
    '.wk-s-page.has-photo .s{font-size:12.5px}',
    // תמונת רקע מלאה (יש לכם עסק?) - הצללה כחולה למעלה ולמטה כדי שהכותרת והכיתוב ייקראו
    '.wk-s-page.has-cover{background-color:#0A2A66;background-position:center 30%;background-size:cover;background-repeat:no-repeat}',
    '.wk-s-page.has-cover::after{display:none}',
    '.wk-s-page.has-cover .t,.wk-s-page.has-cover .s{text-shadow:0 1px 6px rgba(0,0,0,.45)}',
    '.wk-s-page.has-photo.wk-th-yellow .t span{color:#0A2A66}',
    '.wk-s-page.has-photo .wk-go{z-index:2;box-shadow:0 2px 8px rgba(10,42,102,.3)}',
    // בלי תווית (מי אנחנו) - החץ עולה לפינה, כדי לא לכסות את השלט שהשור מחזיק
    '.wk-s-page.has-photo:not(.has-badge) .wk-go{top:14px;bottom:auto}',
    '.wk-s-page.has-photo .wk-badge.wk-corner{box-shadow:0 1px 6px rgba(10,42,102,.3)}',
    // ראש הגיליון עם שור / תמונה - כמו בחוץ
    '.wk-hero.page.has-photo{min-height:250px;justify-content:flex-start;padding-top:64px}',
    '.wk-hero.page.has-photo > .who,.wk-hero.page.has-photo > .t,.wk-hero.page.has-photo > .tag{margin-inline-end:44%}',
    '.wk-hero.page.has-photo .wk-photo{height:400px;top:-10px}',
    '.wk-hero.page.has-photo > .wk-close{z-index:3}',
    '.wk-hero.page.has-cover{min-height:250px;background-color:#0A2A66;background-position:center 30%;background-size:cover;background-repeat:no-repeat}',
    '.wk-hero.page.has-cover .t,.wk-hero.page.has-cover .tag{text-shadow:0 1px 6px rgba(0,0,0,.45)}',
    // מצב "בקרוב" (רמי, 24.10): ההטבה והאוהד שמאחורי העסק עוד לא עולים - רק מודיעים שזה מגיע
    '.wk-s-soon{justify-content:space-between;cursor:default}',
    '.wk-s-soon > *{position:relative;z-index:1}',
    '.wk-s-soon .t{font-size:22px;font-weight:800;line-height:1.15}',
    '.wk-s-soon .s{font-size:13px;margin-top:5px;line-height:1.45;opacity:.9;max-width:300px}',
    '.wk-soon-tag{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:4px 11px;border-radius:999px;font-size:12px;font-weight:800}',
    '.wk-soon-tag i{width:7px;height:7px;border-radius:50%;background:currentColor;animation:wkPulse 1.6s ease-in-out infinite}',
    '@keyframes wkPulse{0%,100%{opacity:1}50%{opacity:.25}}',
    '.wk-s-soon.ben{background:#FFD400;color:#0A2A66}.wk-s-soon.ben .wk-soon-tag{background:#0A2A66;color:#FFD400}',
    // סדר אחד לכל הקרוסלה (רמי, 24.10): התווית בפינה השמאלית העליונה, והכותרת לידה לא נכנסת מתחתיה
    '.wk-corner{position:absolute!important;left:14px;top:14px;z-index:2!important;margin:0}',
    '.wk-s-page .t.has-corner{margin-inline-end:118px}',
    '.wk-s-soon .has-corner{margin-inline-end:86px}',
    '.wk-s-soon.fan{background:#0A2A66;color:#fff}.wk-s-soon.fan .wk-soon-tag{background:#FFD400;color:#0A2A66}',
    '.wk-scarf{position:absolute;left:34px;top:-40px;width:62px;height:300px;transform:rotate(18deg);border-radius:3px;' +
      'background:repeating-linear-gradient(180deg,#0A2A66 0 24px,#FFD400 24px 48px);box-shadow:0 0 0 3px #fff,0 4px 14px rgba(10,42,102,.25)}',
    // (רמי, 24.10) הצעיף ירד מתיבות "בקרוב" - רקע חלק
    '.wk-corner.low{top:auto!important;bottom:20px;left:58px}',
    '.wk-hero .tag.low{margin-top:auto;padding-top:14px;font-weight:700}',
    '.wk-tblock{display:flex;flex-direction:column;align-items:flex-start}',
    '.wk-inl{margin-bottom:7px}',
    '.wk-th-yellow .wk-inl{background:#0A2A66;color:#FFD400}',
    '.wk-th-navy .wk-inl{background:#FFD400;color:#0A2A66}',
    '.wk-soon-k{font-size:12px;font-weight:700;opacity:.75;margin-bottom:3px}',
    '.wk-s-page .logo{width:46px;height:46px;border-radius:12px;background:#fff;padding:6px;box-sizing:border-box}',
    '.wk-s-page .t{font-size:22px;font-weight:800;line-height:1.15}',
    '.wk-s-page .t span{color:#FFD400}',
    '.wk-s-page .s{font-size:13px;opacity:.85;margin-top:4px;margin-inline-end:44px;line-height:1.4}',
    '.wk-s-page .wk-go{position:absolute;background:#FFD400;color:#0A2A66}',
    '.wk-th-navy{background:#0A2A66;color:#fff}',
    '.wk-th-soft{background:#FFF7DB;color:#0A2A66;border:1px solid #FFE9A3}',
    '.wk-th-soft .wk-badge{background:#0A2A66;color:#FFD400}',
    '.wk-s-page.wk-th-soft .t span{color:#0A2A66}.wk-s-page.wk-th-soft::after{background:rgba(255,212,0,.35)}',
    '.wk-s-page.wk-th-soft .wk-go,.wk-s-page.wk-th-yellow .wk-go{background:#0A2A66;color:#FFD400}',
    '.wk-th-yellow{background:#FFD400;color:#0A2A66}',
    '.wk-th-yellow .wk-badge{background:#0A2A66;color:#FFD400}',
    '.wk-s-page.wk-th-yellow::after{background:rgba(10,42,102,.08)}',
    '@media (min-width:761px){.wk{width:100%;max-width:1410px;margin-inline:auto;padding:22px 0 4px}.wk-track{padding:2px 20px 4px;scroll-padding:0 20px}.wk-slide{flex-basis:calc((100% - 20px) / 2.6);height:228px}}',
    // גיליונות
    '.wk-sheet{position:fixed;inset:0;z-index:9999;background:#fff;overflow-y:auto;-webkit-overflow-scrolling:touch;transform:translateY(100%);transition:transform .28s ease;font-family:Rubik,sans-serif;color:#3A4C7A}',
    '.wk-sheet.open{transform:none}',
    '.wk-sheet.wk-inline{position:relative;inset:auto;transform:none;transition:none;overflow:visible;z-index:auto}',
    '.wk-close{position:absolute;top:14px;left:14px;z-index:3;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#0A2A66;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.15)}',
    '.wk-hero{position:relative;min-height:260px;background:#0A2A66 center/cover;color:#fff;display:flex;flex-direction:column;justify-content:flex-end;padding:18px;box-sizing:border-box}',
    '.wk-hero::before{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(6,22,56,.92),rgba(6,22,56,.2) 60%,rgba(6,22,56,.35))}',
    '.wk-hero > *{position:relative}',
    // §610 - תמונת בעל העסק לאורך (ביציע): גבוה יותר, והפנים במרכז ולא נחתכות
    '.wk-hero.fan-photo{min-height:min(440px,72vh);background-position:center 30%}',
    '.wk-hero > .wk-badge{position:absolute;top:18px;right:18px}',
    '.wk-hero > .wk-close{position:absolute}',
    '.wk-hero .who{font-size:12.5px;font-weight:700;color:#FFD400;margin-bottom:4px}',
    '.wk-hero .t{font-size:28px;font-weight:800;line-height:1.1}',
    '.wk-hero .tag{font-size:15px;opacity:.9;margin-top:6px;white-space:pre-line}',
    '.wk-hero.ben{background:#FFD400;color:#0A2A66;min-height:0;padding-top:70px}',
    '.wk-hero.ben::before,.wk-hero.page::before{display:none}',
    '.wk-hero.ben > .wk-badge{background:#0A2A66;color:#FFD400}',
    '.wk-hero.page{min-height:0;padding-top:70px}',
    '.wk-hero.page.wk-th-soft .who,.wk-hero.page.wk-th-yellow .who{color:#6B5200}',
    // ראש גיליון על רקע צהוב (התמונה) - טקסט כחול, אחרת הלבן של .wk-hero לא נקרא
    '.wk-hero.page.wk-th-yellow,.wk-hero.page.wk-th-soft{color:#0A2A66}',
    '.wk-hero.page.wk-th-yellow > .wk-badge{background:#0A2A66;color:#FFD400}',
    '.wk-in{padding:18px 18px 120px;max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:18px;color:#3A4C7A}',
    // §624 - הלב: צהוב-כחול, בלי אדום (רמי). בראש הגיליון משמאל, ממול לשם העסק.
    '.wk-hero-like{position:absolute!important;left:16px;bottom:18px;z-index:3;display:flex;flex-direction:column;align-items:center;gap:4px}',
    '.wk-hero.has-like > .t,.wk-hero.has-like > .who{margin-inline-end:84px}',
    '.wk-heart{position:relative;width:64px;height:64px;border-radius:50%;border:2px solid rgba(255,255,255,.85);background:rgba(10,42,102,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;transition:transform .15s ease,background .2s ease;-webkit-tap-highlight-color:transparent}',
    '.wk-heart svg{width:32px;height:32px}',
    '.wk-heart svg path{fill:none;stroke:#fff;stroke-width:2}',
    '.wk-heart.liked{background:#FFD400;border-color:#FFD400}',
    '.wk-heart.liked svg path{fill:#0A2A66;stroke:#0A2A66}',
    '.wk-heart:active,.wk-heart-mini:active{transform:scale(.92)}',
    '.wk-heart.pop svg,.wk-heart-mini.pop svg{animation:wkPop .45s ease}',
    '@keyframes wkPop{0%{transform:scale(1)}35%{transform:scale(1.45)}70%{transform:scale(.9)}100%{transform:scale(1)}}',
    '.wk-like-count{font-size:15px;font-weight:900;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.5);line-height:1;text-align:center;min-height:15px}',
    '.wk-like-count small{display:block;font-size:10.5px;font-weight:700;color:#FFD400;margin-top:2px}',
    '.wk-burst{position:absolute;left:50%;top:50%;pointer-events:none;font-size:18px;animation:wkFly .9s ease-out forwards}',
    '@keyframes wkFly{from{opacity:1;transform:translate(-50%,-50%) scale(.6)}to{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.2)}}',
    '.wk-nudge{display:flex;align-items:center;gap:10px;background:#FFF8CC;border:1px solid #F3E27A;border-radius:14px;padding:10px 12px;font-size:13.5px;line-height:1.45;color:#0A2A66}',
    '.wk-nudge b{font-weight:800}',
    '.wk-heart-mini{position:relative;flex:none;width:40px;height:40px;border-radius:50%;border:2px solid #0A2A66;background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}',
    '.wk-heart-mini svg{width:22px;height:22px}',
    '.wk-heart-mini svg path{fill:none;stroke:#0A2A66;stroke-width:2.2}',
    '.wk-heart-mini.liked{background:#FFD400;border-color:#FFD400}',
    '.wk-heart-mini.liked svg path{fill:#0A2A66}',
    '.wk-inline .wk-in{padding-bottom:24px}',
    '.wk-p{font-size:15.5px;line-height:1.65;margin:0;white-space:pre-line}',
    '.wk-owner{display:flex;align-items:center;gap:10px}',
    '.wk-avatar{width:46px;height:46px;flex:none;border-radius:50%;background:#FFD400;color:#0A2A66;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;border:2px solid #0A2A66}',
    '.wk-owner-name{font-size:16px;font-weight:800;color:#0A2A66}',
    '.wk-owner-role{font-size:12.5px;color:#6B7A9B;margin-top:2px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.wk-fan{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;color:#0A2A66;background:#FFF7DB;border:1px solid #FFE9A3;border-radius:999px;padding:2px 8px}',
    '.wk-lead{font-size:16px;line-height:1.65;white-space:pre-line}',
    '.wk-lead b{display:block;font-size:19px;color:#0A2A66;margin-bottom:4px}',
    '.wk-chips{display:flex;flex-wrap:wrap;gap:6px}',
    '.wk-chips-hero{margin-top:8px;position:relative}',
    '.wk-chips.wk-chips-hero span{background:rgba(255,255,255,.92)}',
    '.wk-chips span{font-size:12px;font-weight:700;color:#0A2A66;background:#F2F2EC;border-radius:999px;padding:4px 10px}',
    '.wk-quote{font-size:20px;font-weight:800;line-height:1.4;color:#0A2A66;padding-right:14px;border-right:4px solid #FFD400;white-space:pre-line}',
    '.wk-strip h3{font-size:13px;font-weight:800;letter-spacing:.04em;color:#6B7A9B;margin:0 0 8px}',
    '.wk-strip > div{display:flex;gap:6px}',
    '.wk-av{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer}',
    '.wk-av img,.wk-av i{width:52px;height:52px;border-radius:50%;border:2px solid #FFD400;background:#fff;object-fit:contain;padding:4px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;font-size:18px;color:#0A2A66}',
    '.wk-av i{background:#FFF7DB}',
    '.wk-av em{font-style:normal;font-size:11px;font-weight:700;line-height:1.25;color:#0A2A66;max-width:100%;text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;unicode-bidi:plaintext}',
    '.wk-av.tbd{cursor:default}.wk-av.tbd i{border:2px dashed #C9CFDB;background:#F2F2EC;color:#98A2B3}.wk-av.tbd em{color:#98A2B3}',
    '.wk-sec h3{font-size:13px;font-weight:800;letter-spacing:.04em;color:#6B7A9B;margin:0 0 6px}',
    // §825 (רמי, 1.12: "את הכותרות… תדגיש אותם קצת יותר") - בסיפור האוהד בלבד
    '.wk-in-fan .wk-sec:not(.wk-hl) h3{font-size:18px;font-weight:900;letter-spacing:0;color:#0A2A66;margin:0 0 6px;display:inline-block;box-shadow:inset 0 -7px 0 #FFE680}',
    '.wk-sec p{font-size:15.5px;line-height:1.7;margin:0;white-space:pre-line}',
    '.wk-sec p+p,.wk-sec p+.wk-ul,.wk-sec .wk-ul+p{margin-top:6px}',
    '.wk-ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}',
    '.wk-ul li{position:relative;padding-right:18px;font-size:15.5px;line-height:1.55;color:#3A4C7A}',
    '.wk-ul li::before{content:"";position:absolute;right:2px;top:.62em;width:7px;height:7px;border-radius:50%;background:#FFD400;box-shadow:0 0 0 1.5px #0A2A66}',
    '.wk-timer{background:#fff;border:1px solid #FFE9A3;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}',
    '.wk-timer .row{display:flex;justify-content:space-between;font-weight:800;color:#0A2A66}',
    '.wk-timer .row span:last-child{font-size:12px;color:#6B7A9B}',
    '.wk-timer .bar{height:6px;background:#EFE7C4;border-radius:999px;overflow:hidden}',
    '.wk-timer .bar i{display:block;height:100%;background:#0A2A66}',
    // §617 - מד ההטבה הנוכחית מול החדשה (בתחתית גיליון ההטבה)
    '.wk-cyc{background:#fff;border:1px solid #FFE9A3;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:7px;color:#0A2A66}',
    '.wk-cyc .lb{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:#6B7A9B}',
    '.wk-cyc .lb b{display:block;font-size:13px;font-weight:800;color:#0A2A66}',
    '.wk-cyc .lb span:last-child{text-align:left}',
    '.wk-cyc .tr{display:flex;gap:4px;height:10px}',
    '.wk-cyc .cur{position:relative;flex:3;background:#EFE7C4;border-radius:999px}',
    '.wk-cyc .cur i{display:block;height:100%;background:#0A2A66;border-radius:999px}',
    '.wk-cyc .cur em{position:absolute;top:50%;width:14px;height:14px;margin-inline-start:-7px;transform:translateY(-50%);border-radius:50%;background:#FFD400;border:2px solid #0A2A66;box-sizing:border-box}',
    '.wk-cyc .nx{flex:1;border-radius:999px;background:repeating-linear-gradient(-45deg,#FFD400 0 5px,#FFE9A3 5px 10px)}',
    '.wk-cyc .ft{font-size:12px;font-weight:700;color:#6B7A9B}',
    '.wk-price{display:flex;gap:8px}',
    '.wk-s-ben.has-photo .wk-ben-top,.wk-s-ben.has-photo .wk-pline,.wk-s-ben.has-photo .wk-pfrom{margin-inline-end:116px;position:relative;z-index:1}',
    '.wk-s-ben.has-photo .t{font-size:20px}.wk-s-ben.has-photo .wk-hint{font-size:12px}',
    '.wk-s-ben.has-photo .wk-pline{font-size:17px}',
    '.wk-cta-line{font-size:15px;font-weight:700;color:#0A2A66;line-height:1.5;margin:0 0 10px}',
    '.wk-pline{font-size:19px;font-weight:800;line-height:1.25;letter-spacing:-.01em;margin-inline-end:110px}',
    '.wk-opts{display:flex;gap:8px}',
    '.wk-opt{flex:1;background:#fff;border:1px solid #E3E8F2;border-radius:14px;padding:12px 8px 10px;display:flex;flex-direction:column;align-items:center;gap:6px}',
    '.wk-opt img{height:58px;width:auto}',
    '.wk-opt .tx{height:58px;display:flex;align-items:center;font-size:24px;font-weight:900;letter-spacing:.14em;color:#0A2A66;font-style:italic}',
    '.wk-opt small{font-size:12.5px;font-weight:800;color:#6B7A9B}',
    '.wk-pc{flex:1;background:#FFF7DB;border:1px solid #FFE9A3;border-radius:14px;padding:12px 8px;text-align:center;display:flex;flex-direction:column;align-items:center}',
    '.wk-pc .ring{height:58px;display:flex;align-items:center;justify-content:center}',
    '.wk-pc .ring i{display:block;border-radius:50%;border:2.5px dashed #0A2A66;background:#fff}',
    '.wk-pc b{font-size:15px;color:#6B7A9B;font-weight:800;margin-top:6px}',
    '.wk-pc s{font-size:13px;color:#98A2B3;margin-top:2px}',
    '.wk-pc span{font-size:28px;font-weight:800;color:#0A2A66;line-height:1.1}',
    // דמו Glory Street - ראש רחב (תמונת שלושת השוורים), מתנה + 10%, קופסת הקוד
    '.wk-hero.wk-hero-wide{padding:0;min-height:0;display:block;background:#FED102}',
    '.wk-wide-img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover}',
    '.wk-wide-txt{padding:12px 18px 18px;display:flex;flex-direction:column;align-items:flex-start}',
    '.wk-wide-txt .wk-badge{background:#0A2A66;color:#FFD400}',
    '.wk-wide-txt .t{margin-top:8px}',
    // §1070ג b.wideSlim - פס צהוב בשורה אחת: הכותרת מימין והתגית משמאל. §1075 b.slimSub - שורה קטנה מתחת לכותרת
    '.wk-wide-txt.slim{flex-direction:row-reverse;align-items:center;justify-content:space-between;gap:10px;padding:11px 18px}.wk-wide-txt.slim .wk-wide-row{width:auto;flex:none}.wk-wide-txt.slim .t{margin-top:0;font-size:clamp(19px,6vw,24px);white-space:nowrap}.wk-wide-txt.slim .t small{display:block;font-size:14px;font-weight:500;line-height:1.3;margin-top:3px}',
    '.wk-ttag{display:inline-block;vertical-align:middle;margin-inline-start:10px;padding:6px 12px;border-radius:999px;background:#0A2A66;color:#FFD400;font-size:15px;font-weight:800;line-height:1.2;white-space:nowrap}',   // §834 titleTag - תווית ליד הכותרת
    '.wk-gift span{font-size:30px}',
    '.wk-gift b{font-size:14px;color:#0A2A66;margin-top:4px}',
    '.wk-gift small{font-size:12px;color:#6B7A9B;margin-top:3px;line-height:1.35}',
    '.wk-cp .wk-row{margin-bottom:8px}',
    '.wk-ben-heart{margin-top:-4px}',
    '.wk-row-site{text-decoration:none;margin-bottom:10px}.wk-row-site .wk-row-sub{text-align:right;font-weight:700;color:#0A2A66;opacity:.75}',
    '.wk-cp-btn{width:100%;border:0;border-radius:14px;padding:15px;background:#0A2A66;color:#FFD400;font:inherit;font-size:17px;font-weight:800;cursor:pointer}',
    '.wk-cp-code{background:#FFF7DB;border:2px dashed #0A2A66;border-radius:14px;padding:14px;text-align:center;color:#0A2A66}',
    '.wk-cp-mrow{display:flex;align-items:center;gap:8px;background:#fff;border-radius:12px;padding:9px 10px;margin:8px 0;text-align:start}',
    '.wk-cp-mrow .lb{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}.wk-cp-mrow .lb b{font-size:15px;font-weight:900}.wk-cp-mrow .lb em{font-style:normal;font-size:12px;color:#6B7A9B;font-weight:600}',
    '.wk-cp-mrow code{font:900 17px Rubik,sans-serif;letter-spacing:.04em;color:#0A2A66}',
    '.wk-cp-mrow .wk-cp-copy{flex:none;padding:7px 12px;font-size:13px}',
    '.wk-cp-multi .wk-cp-btns{margin-top:10px}',
    '.wk-cp-code small{display:block;font-size:12px;font-weight:800;color:#6B7A9B}',
    '.wk-cp-code > b{display:block;font-size:34px;font-weight:900;letter-spacing:.08em;margin:2px 0 10px}',
    '.wk-cp-code p,.wk-cp-guest p{margin:10px 0 0;font-size:13px;line-height:1.5;color:#3A4C7A}',
    '.wk-cp-btns{display:flex;gap:8px}',
    '.wk-cp-copy,.wk-cp-site{flex:1;display:flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:12px 8px;font:inherit;font-size:15px;font-weight:800;text-decoration:none;cursor:pointer}',
    '.wk-cp-copy{background:#fff;color:#0A2A66;border:1.5px solid #0A2A66}',
    '.wk-cp-site{background:#0A2A66;color:#FFD400}',
    '.wk-cp-guest{background:#FFF7DB;border:1px solid #FFE9A3;border-radius:14px;padding:4px 14px 14px;text-align:center}',
    '.wk-cp-guest p{margin:10px 0}',
    '.wk-gift{flex-direction:row;justify-content:center;gap:10px;padding:14px}.wk-gift b{margin:0;font-size:20px}',
    '.wk-promo{background:#fff;border:1.5px solid #0A2A66}',
    '.wk-blogo{display:inline-flex;align-items:center;background:#fff;border-radius:10px;padding:4px 8px;margin-top:6px;box-shadow:0 1px 4px rgba(10,42,102,.15)}',
    '.wk-blogo img{display:block;max-width:none}.wk-blogo .cr{display:block;overflow:hidden;position:relative}',
    '.wk-blogo.round{background:none;padding:0!important;border-radius:50%!important}.wk-wide-row .wk-blogo.round{align-self:flex-start;margin-bottom:-46px}.wk-blogo.clear{background:none;box-shadow:none;padding:0}.wk-blogo.clear img{filter:brightness(0)}',
    '.wk-pline{white-space:pre-line}',
    '.wk-brand-line{font-size:15px;font-weight:800;line-height:1.2;margin-top:6px;color:inherit}',
    // §816יג heroWideRatio (רמי, 30.11: "בפנימי יש רווח למעלה וצהוב אחר") - יחס תמונת הראש לפי התמונה (למשל 16/9) במקום 3/2 הקבוע
    '.wk-blogo.big{margin:0;padding:7px 10px;border-radius:12px}',
    '.wk-tsub{font-size:19px;font-weight:800;color:#0A2A66;margin-top:2px}',
    '.wk-ihead{margin:0 0 -12px;font-size:20px;font-weight:900;color:#0A2A66;line-height:1.45}.wk-ihead span{background:linear-gradient(transparent 45%,#FFD400 45%,#FFD400 92%,transparent 92%);-webkit-box-decoration-break:clone;box-decoration-break:clone;padding:0 3px}',
    '.wk-xshop{margin:18px 0 0}.wk-xshop h3{margin:0 0 4px;font-size:18px;font-weight:900;color:#0A2A66}.wk-xshop p{margin:0 0 10px;font-size:15px;line-height:1.6;color:#334155}.wk-xshop img{display:block;width:100%;height:auto;border-radius:16px;border:1px solid #E5E7EB}.wk-xshop-link{display:inline-block;margin-top:8px;font-size:14px;font-weight:800;color:#0A2A66;text-decoration:none}',
    '.wk-pabove{font-size:12.5px;font-weight:800;color:#0A2A66;margin-bottom:1px}.wk-pabove.pill{display:inline-block;white-space:pre;line-height:1.25;margin-bottom:5px;padding:4px 10px;border-radius:14px;background:#0A2A66;color:#FFD400;font-size:13px}',
    '.wk-kick{display:inline-block;margin:10px 0 2px;padding:5px 11px;border-radius:999px;background:#0A2A66;color:#FFD400;font-size:13.5px;font-weight:800;line-height:1.35}',   // §868 שורה מעל הכותרת
    '.wk-wide-row{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%}',
    '.wk-pbot{position:relative;z-index:1;margin-inline-end:116px}.wk-pbot .wk-pline{margin:0!important;font-size:13px!important;font-weight:800;opacity:.85}.wk-s-ben .wk-pbot .t{margin:0 0 2px;font-size:24px;white-space:nowrap}',
    '.wk-sep{margin:8px -18px 0;padding:16px 18px 18px;background:#0A2A66;color:#fff}',
    '.wk-sep-logo{display:block;width:76px;height:76px;object-fit:contain;background:#fff;border-radius:16px;margin:0 auto 12px;box-shadow:0 4px 14px rgba(0,0,0,.25)}',
    '.wk-sep-h{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:800;color:#FFD400;white-space:nowrap}',
    '.wk-sep-h i{flex:1;height:2px;background:rgba(255,212,0,.45);border-radius:2px}',
    '.wk-sep-sub{margin:6px 0 0;text-align:center;font-size:13px;opacity:.85}',
    '.wk-vid{margin:14px auto 0;width:min(250px,72%)}.wk-vid>div{position:relative;aspect-ratio:480/848;border-radius:14px;overflow:hidden;background:#051028;box-shadow:0 6px 20px rgba(0,0,0,.3)}.wk-vid video{display:block;width:100%;height:100%;object-fit:cover}',
    '.wk-vid button{position:absolute;inset:0;border:0;padding:0;background:rgba(5,16,40,.12);cursor:pointer;display:block}.wk-vid button i{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:#FFD400 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27%230A2A66%27%3E%3Cpath d=%27M8 5v14l11-7z%27/%3E%3C/svg%3E") center/34px no-repeat;box-shadow:0 4px 14px rgba(0,0,0,.35)}',
    '.wk-vid figcaption{margin-top:8px;text-align:center;font-size:13px;font-weight:700}',
    '.wk-sep-imgs{display:flex;gap:8px;overflow-x:auto;margin:12px -18px 0;padding:0 18px;scrollbar-width:none;-webkit-overflow-scrolling:touch}',
    '.wk-sep-imgs::-webkit-scrollbar{display:none}',
    '.wk-sep-imgs figure{margin:0;flex:0 0 176px;position:relative}',
    '.wk-sep-imgs img{display:block;width:176px;height:132px;object-fit:cover;border-radius:10px}',
    '.wk-sep-imgs figcaption{font-size:11.5px;font-weight:700;margin-top:4px;opacity:.9}',
    '.wk-sep-imgs figure[onclick]{cursor:zoom-in}',
    // §865 (רמי, 15.12: "להגדיל קצת את התמונות... לא ניתן ללחוץ להגדיל") - תמונות גדולות יותר + סמל הגדלה על כל תמונה, שיהיה ברור שאפשר ללחוץ
    '.wk-sep-imgs figure[onclick]::after{content:"";position:absolute;top:6px;left:6px;width:26px;height:26px;border-radius:50%;background:rgba(5,16,40,.62) url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23fff%27 stroke-width=%272.4%27 stroke-linecap=%27round%27%3E%3Cpath d=%27M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7%27/%3E%3C/svg%3E") center/14px no-repeat;pointer-events:none}',
    '.wk-ig-follow{flex:none;background:#FFD400;color:#0A2A66;font-size:14px;font-weight:800;padding:7px 16px;border-radius:999px}',
    '.wk-lb{position:fixed;inset:0;z-index:30000;background:#051028;display:flex;flex-direction:column;justify-content:center}',
    '.wk-lb-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}',
    '.wk-lb-track::-webkit-scrollbar{display:none}',
    '.wk-lb-track figure{flex:0 0 100%;margin:0;scroll-snap-align:start;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 12px;box-sizing:border-box}',
    '.wk-lb-track img{max-width:100%;max-height:78vh;object-fit:contain;border-radius:12px}',
    '.wk-lb-track figcaption{color:#fff;font-size:15px;font-weight:700;margin-top:10px;text-align:center}',
    '.wk-lb-x{position:absolute;top:calc(14px + env(safe-area-inset-top));left:14px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:18px;cursor:pointer}',
    '.wk-lb-n{position:absolute;bottom:calc(18px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#FFD400;font-size:13px;font-weight:800}',
    '.wk-row-ig{margin-top:8px}',
    '.wk-logo.wk-ig{display:flex;align-items:center;justify-content:center;background:#0A2A66;border:0}',
    '.wk-cp-box + .wk-row-site{margin-top:12px}',
    // §816 - כותרת 30%→40%, קובייה מחוקה, שורת משלוחים, הערה מתחת לחנות, וקנייה בחנות בקוד אישי
    '.wk-wide-txt .t.deal{font-size:32px;font-weight:900;line-height:1.1;display:flex;align-items:baseline;flex-wrap:wrap;gap:0 10px}',
    '.wk-wide-txt .t.deal .was{font-size:22px;font-weight:800;color:rgba(10,42,102,.5);text-decoration:line-through;text-decoration-thickness:3px}',
    '.wk-wide-txt .tag.big{font-size:21px;font-weight:900;line-height:1.25;color:#0A2A66;opacity:1;margin-top:8px}',
    '.wk-gift-was{background:#F2F4F8;border-color:#DCE3F0}.wk-gift-was span{text-decoration:line-through;text-decoration-thickness:3px;color:#8A97B5}.wk-gift-was b{color:#8A97B5}',
    '.wk-price .wk-gift{flex-direction:column;gap:2px;padding:12px 8px}.wk-price .wk-gift span{font-size:34px;line-height:1}.wk-price .wk-gift b{font-size:15px;margin-top:4px}.wk-price .wk-gift small{margin-top:2px}',
    '.wk-where-sub{display:flex;align-items:center;gap:8px;margin:-2px 2px 10px;font-size:14px;font-weight:700;color:#0A2A66}',
    '.wk-shop-ft{margin:8px 2px 0;font-size:12.5px;color:#6B7A9B}',
    '.wk-st-pin{background:#0A2A66;display:flex;align-items:center;justify-content:center}',
    '.wk-st-hours{margin:2px 2px 0;font-size:12.5px;color:#6B7A9B}',
    '.wk-where-head + .wk-where-part{margin-top:-14px}',
    '.wk-where-head{margin:4px 2px 2px;font-size:20px;font-weight:900;color:#0A2A66}',
    '.wk-where-part > h3{display:inline-block;margin:6px 0 10px;padding:4px 12px;border-radius:999px;background:#EEF3FB;color:#0A2A66;font-size:14px;letter-spacing:0}',
    '.wk-sec .wk-where-note{margin:8px 2px 0;font-size:13px;font-weight:600;color:#3A4C7A}',
    '.wk-st-sec{margin-top:0;padding-top:16px;border-top:2px dashed #C9D3E6}',
    '.wk-cp-btn.wk-st-btn{background:#FFD400;color:#0A2A66;box-shadow:inset 0 0 0 2px #0A2A66}',
    '.wk-st-hrs{margin-top:2px;font-weight:600;color:#3A4C7A}',
    '.wk-st-brh{margin:16px 2px 8px;font-size:15px;font-weight:800;color:#0A2A66}',
    '.wk-shop > h3{font-size:18px;letter-spacing:0;color:#0A2A66;margin-bottom:10px}',
    '.wk-shop-note{margin:12px 0 0;padding:12px 14px;border-radius:14px;background:#FFF8CC;border:1.5px solid #FFD400;color:#0A2A66;font-size:13px;line-height:1.5}',
    '.wk-shop-note > b{display:block;font-size:14.5px;font-weight:800;margin-bottom:2px}',
    '.wk-shop-note > span{display:block;color:#3A4C7A}',
    '.wk-shop-note .wk-shop-ex{margin-top:6px;font-weight:600;color:#0A2A66}',
    '.wk-shop-ex s{color:#6B7A9B;font-weight:500}.wk-shop-ex b{font-weight:800}',
    '.wk-st-pre{margin:8px 2px 0;font-size:12.5px;line-height:1.5;color:#3A4C7A;text-align:center}',
    '.wk-st-err{margin:10px 0 0;font-size:13px;font-weight:700;color:#0A2A66;text-align:center}',
    '.wk-st-code > b{font-size:44px;letter-spacing:.12em;margin:4px 0 2px}',
    '.wk-st-code .wk-st-say{margin:0 0 8px;font-size:14px;font-weight:700;color:#0A2A66}',
    '.wk-st-timer{font-size:13px;color:#3A4C7A}',
    '.wk-st-new{display:block;margin:10px auto 0;background:none;border:0;color:#0A2A66;font:inherit;font-size:13.5px;font-weight:700;text-decoration:underline;cursor:pointer}',
    '.wk-st-ok{background:#EEF3FB;border:1.5px solid #0A2A66;border-radius:14px;padding:14px;text-align:center;color:#0A2A66}',
    '.wk-st-ok > b{display:block;font-size:17px;font-weight:800}',
    '.wk-st-ok > span{display:block;font-size:13px;color:#3A4C7A;margin-top:2px}',
    '.wk-st-ok p{margin:10px 0 0;font-size:13px;line-height:1.5;color:#3A4C7A}',
    '.wk-st-sum{margin-top:10px;font-size:15px}',
    '.wk-st-sum b{font-size:20px;font-weight:900}',
    '.wk-st-ask{margin-top:12px;text-align:center}',
    '.wk-st-ask label{display:block;font-size:15px;font-weight:800;margin-bottom:8px}',
    '.wk-st-in{display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:10px}',
    '.wk-st-in input{width:130px;font:inherit;font-size:22px;font-weight:800;text-align:center;padding:10px;border:1.5px solid #0A2A66;border-radius:12px;color:#0A2A66;background:#fff}',
    '.wk-st-in span{font-size:20px;font-weight:800}',
    '.wk-ct{position:fixed;left:50%;top:42%;z-index:100000;transform:translate(-50%,-50%) scale(.9);opacity:0;pointer-events:none;background:#0A2A66;color:#fff;border-radius:18px;padding:18px 22px;text-align:center;font-family:Rubik,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.3);min-width:230px}',
    '.wk-ct.on{opacity:1;transform:translate(-50%,-50%) scale(1)}.wk-ct b{display:block;font-size:17px;font-weight:800;color:#7CE0A0}.wk-ct .c{display:inline-block;margin:8px 0 6px;font-size:28px;font-weight:900;letter-spacing:2px;background:#FFD400;color:#0A2A66;border-radius:10px;padding:2px 16px}.wk-ct small{display:block;font-size:13px;opacity:.9}.wk-ct small.d{font-size:15px;font-weight:700;opacity:1;margin-bottom:4px}.wk-ct small.o{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.2);opacity:1}.wk-ct small.o bdi{font-weight:800;color:#FFD400}',
    '.wk-sc-sub{margin-top:3px;font-size:12px;font-weight:700;color:#0A2A66;text-align:right}.wk-sc-sub b{background:#FFD400;border-radius:6px;padding:1px 7px;font-weight:900;letter-spacing:.5px}',
    '.wk-hl{background:#FFD400;border-radius:16px;overflow:hidden;padding:0;color:#0A2A66;box-shadow:0 6px 18px rgba(10,42,102,.14)}',
    '.wk-hl img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}',
    '.wk-hl-in{padding:12px 14px 14px}',
    '.wk-hl-tag{display:inline-block;background:#0A2A66;color:#FFD400;font-size:12px;font-weight:800;border-radius:999px;padding:3px 10px}',
    '.wk-hl-big{font-size:26px;font-weight:900;letter-spacing:-.02em;line-height:1.1;margin-top:8px}',
    '.wk-hl-big.one{font-size:clamp(16px,5.4vw,22px);white-space:nowrap}',
    '.wk-hl-sub{font-size:15px;font-weight:700;margin-top:2px}',
    '.wk-hl p{margin:8px 0 0;font-size:13.5px;line-height:1.5;color:#0A2A66}',
    '.wk-hl .wk-ul{margin:10px 0 0}.wk-hl .wk-ul li{color:#0A2A66;font-weight:700;font-size:15px;line-height:1.45}.wk-hl .wk-ul li::before{background:#0A2A66;box-shadow:none}',
    '.wk-cyc-note{margin:8px 0 0;font-size:12.5px;line-height:1.5;color:#3A4C7A}',
    '.wk-worth{margin-top:10px;border-radius:10px;overflow:hidden;border:1px solid #E7E7E0}',
    '.wk-worth .h,.wk-worth .r{display:grid;grid-template-columns:1.1fr .8fr 1.3fr;align-items:center;gap:6px;padding:8px 10px}',
    '.wk-worth .h{background:#F4F4EF;font-size:12px;font-weight:800;color:#6B7A9B}',
    '.wk-worth .r{border-top:1px solid #EEE;font-size:14px;color:#0A2A66;font-weight:700}',
    '.wk-worth .r s{color:#98A2B3;font-weight:500}',
    '.wk-worth .r b{font-size:17px;font-weight:900}.wk-worth .r b small{display:block;font-size:11.5px;font-weight:700;color:#3A4C7A}',
    '.wk-worth-ft{margin:8px 0 0!important;font-size:12px!important;color:#6B7A9B!important}',
    '.wk-gs-tabs{display:flex;flex-wrap:nowrap;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -18px 10px;padding:0 18px}.wk-gs-tabs::-webkit-scrollbar{display:none}',
    '.wk-gs-tabs button{flex:none;border:1px solid #D5D9E2;background:#fff;color:#0A2A66;border-radius:999px;padding:7px 13px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}',
    '.wk-gs-tabs button.on{background:#0A2A66;border-color:#0A2A66;color:#FFD400}',
    '.wk-prow{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:0 -18px;padding:0 18px 4px}.wk-prow::-webkit-scrollbar{display:none}',
    '.wk-pr{flex:0 0 138px;scroll-snap-align:start;display:flex;flex-direction:column;text-decoration:none;color:#0A2A66;background:#fff;border:1px solid #E7E7E0;border-radius:14px;overflow:hidden}',
    '.wk-pr .im{display:block;aspect-ratio:1;background:#F4F4EF}.wk-pr img{width:100%;height:100%;object-fit:cover;display:block}',
    '.wk-pr .nm{font-size:13px;font-weight:700;line-height:1.3;padding:8px 9px 2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:34px}',
    '.wk-pr .pp{padding:2px 9px 10px;display:flex;gap:6px;align-items:baseline}.wk-pr .pp b{font-size:15px}.wk-pr .pp s{font-size:12px;color:#98A2B3}',
    '.wk-pr-more{align-items:center;justify-content:center;text-align:center;background:#0A2A66;color:#FFD400;border-color:#0A2A66;padding:12px}',
    '.wk-pr-more span{font-size:16px;font-weight:800}.wk-pr-more small{font-size:12px;color:#fff;opacity:.85;margin-top:4px}',
    '.wk-rows{display:flex;flex-direction:column;gap:8px}',
    '.wk-row{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #E7E7E0;border-radius:13px;padding:9px 11px;cursor:pointer;color:#0A2A66}',
    '.wk-logo{width:42px;height:42px;flex:none;border-radius:12px;border:1px solid #E7E7E0;background:#fff;object-fit:contain;padding:3px;box-sizing:border-box}',
    '.wk-logo-l{display:flex;align-items:center;justify-content:center;font-weight:800;background:#FFF7DB}',
    '.wk-row-main{flex:1;min-width:0}',
    '.wk-row-name{font-size:15px;font-weight:800;color:#0A2A66}',
    '.wk-row-sub{font-size:12px;color:#6B7A9B}',
    '.wk-row-tbd{border-style:dashed;cursor:default}',
    '.wk-row-tbd .wk-logo{background:#F2F2EC;border-style:dashed}',
    '.wk-row-tbd .wk-row-name{color:#6B7A9B}',
    '.wk-small{font-size:12.5px;color:#6B7A9B;line-height:1.5}',
    '.wk-steps{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:14px}',
    '.wk-steps li{display:flex;gap:12px;align-items:flex-start;font-size:15.5px;line-height:1.6}',
    '.wk-steps li i{flex:none;width:28px;height:28px;border-radius:50%;background:#FFD400;color:#0A2A66;font:800 14px Rubik,sans-serif;display:flex;align-items:center;justify-content:center;font-style:normal}',
    '.wk-steps li b{display:block;color:#0A2A66;font-size:17px;font-weight:800;margin-bottom:3px}',
    '.wk-steps li > div{flex:1;min-width:0}',
    '.wk-sp{white-space:pre-line}',
    '.wk-ctas{display:flex;flex-direction:column;gap:8px}',
    '.wk-follow > div{display:flex;gap:8px}',
    '.wk-fbtn{flex:1;display:flex;align-items:center;justify-content:center;height:44px;border-radius:12px;border:1.5px solid #0A2A66;background:#fff;color:#0A2A66;font:800 15px Rubik,sans-serif;text-decoration:none}',
    '.wk-cta{display:block;width:100%;height:48px;border-radius:12px;border:0;background:#0A2A66;color:#fff;font:800 16px Rubik,sans-serif;cursor:pointer}',
    '.wk-ctas .wk-cta + .wk-cta{background:#FFD400;color:#0A2A66}',
    '.wk-bar-btn{position:fixed;bottom:0;left:0;right:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(to top,#fff 70%,rgba(255,255,255,0));z-index:3}',
    '.wk-inline .wk-bar-btn{position:sticky}',
    '.wk-bar-btn.wk-flow{position:static;padding:0;background:none}',
    '.wk-bizlinks{margin:2px 0 14px}.wk-bizlinks p{margin:0 0 8px;font-size:14.5px;font-weight:700;color:#0A2A66}',
    '.wk-bizlinks .row{display:flex;gap:8px}.wk-bizlinks button{flex:1 1 0;min-width:0;border:0;border-radius:13px;padding:9px 8px;background:#FFD400;color:#0A2A66;font:800 15.5px Rubik,sans-serif;line-height:1.25;cursor:pointer}',
    '.wk-bizlinks button.alt{background:#0A2A66;color:#FFD400}.wk-bizlinks small{display:block;font-size:12px;font-weight:600;opacity:.85}',
    '.wk-in.wk-in-fan{padding-bottom:calc(28px + env(safe-area-inset-bottom))}',
    '.wk-bar-btn button{width:100%;max-width:640px;display:block;margin:0 auto;height:50px;border:0;border-radius:13px;background:#FFD400;color:#0A2A66;font:800 16px Rubik,sans-serif}'
  ].join('\n');
  function injectCss() {
    if (document.getElementById('wk-style')) return;
    var s = document.createElement('style'); s.id = 'wk-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  // ── הרכבה בדף הבית ──────────────────────────────────────────────────────────────────
  var state = { d: null, open: null, root: null, pending: null };

  // ── §610ז מדידה (רמי, 25.10: "לנתח חשיפות, קליקים ופעולות בקרוסלה, בפרט בהטבה ובהכר את העסק") ─────
  // אירוע אחד, type 'carousel', דרך window.logEvent של home.html (שמודד רק מהדומיין החי):
  //   blockId = התיבה (launch / ben / fan / us / redeem / forbiz / invite)
  //   channel = הפעולה: view (התיבה נראתה ≥50% - פעם אחת לתיבה בסשן) · open (נפתח הגיליון) ·
  //             bizClick (לחיצה על עסק מתוך הגיליון, bizId = העסק - אחריה גם ה-bizClick הרגיל) ·
  //             readEnd (גלל עד סוף הגיליון - פעם אחת לתיבה בסשן) · shareFan / shareBiz / bizSignup ·
  //             follow-instagram / follow-facebook
  // מנהלים נכתבים כמו כולם (יש memberId) - מסננים בניתוח. בתצוגה המקדימה בעורך אין logEvent → שקט.
  var ONCE = 'hb_wk_once';
  function once(key) {
    try {
      var seen = JSON.parse(sessionStorage.getItem(ONCE) || '[]');
      if (seen.indexOf(key) > -1) return false;
      seen.push(key); sessionStorage.setItem(ONCE, JSON.stringify(seen));
    } catch (e) {}
    return true;
  }
  // §695 - תור עד ש-logEvent קיים. home.html מגדיר את window.logEvent רק בסוף ה-module (אחרי הייבוא
  // מ-Firebase), והקרוסלה נבנית מוקדם יותר (WK.mount בגוף הדף). ה-view של התיבה הראשונה - שעל המסך
  // כבר בטעינה - נורה לפני כן: once() סימן "נספר" והאירוע הלך לאיבוד. 49 view מול 599 open (26.10-31.10),
  // כשבשאר התיבות (שנראות רק אחרי החלקה) ה-view גבוה פי 5-10 מה-open. בלי logEvent בכלל (התצוגה
  // המקדימה בעורך) - התור נזרק אחרי 30 שניות.
  var trackQ = [], trackT = null;
  function track(kind, action, bizId) {
    var ev = { blockId: String(kind || '').slice(0, 50), channel: String(action || '').slice(0, 50), bizId: bizId || null };
    if (typeof window.logEvent === 'function') { try { window.logEvent('carousel', ev); } catch (e) {} return; }
    trackQ.push(ev);
    if (trackT) return;
    var tries = 0;
    trackT = setInterval(function () {
      var ready = typeof window.logEvent === 'function';
      if (!ready && ++tries < 60) return;
      clearInterval(trackT); trackT = null;
      trackQ.splice(0).forEach(function (q) { if (ready) try { window.logEvent('carousel', q); } catch (e) {} });
    }, 500);
  }
  var viewObs = null;
  function watchViews(tr) {
    if (viewObs) { viewObs.disconnect(); viewObs = null; }
    if (!('IntersectionObserver' in window)) return;
    viewObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var k = e.target.getAttribute('data-k');
        if (e.isIntersecting && e.intersectionRatio >= 0.5 && k && once('view:' + k)) track(k, 'view');
      });
    }, { threshold: [0.5] });
    [].forEach.call(tr.children, function (el) { viewObs.observe(el); });
  }
  function watchReadEnd(el, k) {
    if (el._wkRead) return; el._wkRead = true;
    el.addEventListener('scroll', function () {
      if (state.open === k && el.scrollTop + el.clientHeight >= el.scrollHeight - 40 && once('readEnd:' + k)) track(k, 'readEnd');
    }, { passive: true });
  }
  // §833 - היעד של קישור ישיר: ?wk= בכתובת (או WK.deep כשהאפליקציה כבר בדף הבית)
  function deepKey() {
    var mk = /[?&#]wk=([a-z]+)/.exec(location.search + location.hash);
    return mk ? mk[1] : '';
  }
  // §833ב - קישור שנפתח כשדף הבית כבר טעון: בלי ניווט. דף שנשאר פתוח מהתקופה הקודמת → מביאים את המסמך מחדש
  function deep(k) {
    if (!state.root || !state.d || ORDER.indexOf(k) < 0) return false;
    if (state.open === k) return true;
    if (state.open) close(state.open);
    state.deepKey = k;
    tryDeep(false);
    if (state.deepKey) {
      if (typeof window.yzReloadWk === 'function') window.yzReloadWk();
      setTimeout(function () { tryDeep(true); }, 15000);
    }
    return true;
  }
  function tryDeep(last) {
    var k = state.deepKey, d = state.d;
    if (!k || !d) return;
    var dated = k === 'ben' || k === 'fan', there = order(d).indexOf(k) >= 0;
    var ready = there && (!dated || isLive(d[k]));
    if (!ready && !last) return;
    state.deepKey = '';
    if (state.open || !there || (k === 'ben' && !ready)) { deepDone(); return; }
    // §974 - מתחת לכיסוי הלבן (home.html) אין מה לחכות לו: נפתח מיד ובלי אנימציית ההחלקה
    var el = document.getElementById('wkSheet-' + k);
    if (el && document.documentElement.classList.contains('wk-deep-wait')) { el.style.transition = 'none'; open(k); void el.offsetHeight; el.style.transition = ''; deepDone(); return; }
    setTimeout(function () { if (!state.open) open(k); deepDone(); }, 350);
  }
  // §974 - הכיסוי של הקישור הישיר יורד: הגיליון פתוח, או שהקישור ויתר (דף הבית מוצג כרגיל)
  function deepDone() { document.documentElement.classList.remove('wk-deep-wait'); }
  // §1020 (רמי: "השור לא הופיע בהתחלה ורק אחרי כמה זמן כן") - התמונה שבראש ההטבה והסיפור של עכשיו נטענת לפני שאר תמונות הדף
  // §1038 (רמי, 26.12: "הקרוסלה לא הופיעה בהתחלה, אחרי זה השור") - קודם מה שרואים בדף עצמו: התמונות של 2 התיבות שמתחלפות.
  // התמונות שבתוך הגיליונות (עוד כ-500KB) התחרו איתן על אותו חיבור, ולכן הן יוצאות רק אחרי שהתיבות ירדו (או אחרי 4 שניות)
  var early = {};
  function heroFirst(d) {
    var ben = isLive(d.ben) && d.ben, fan = isLive(d.fan) && d.fan;
    function get(list, next) {
      var n = 0, went = false;
      function on() { if (!went && next && n <= 0) { went = true; next(); } }
      list.forEach(function (u) {
        if (!u || early[u]) return;
        n++;
        var im = early[u] = new Image(); im.fetchPriority = 'high';
        im.onload = im.onerror = function () { n--; on(); };
        im.src = u;
        if (im.decode) im.decode().catch(function () {});
      });
      on();
      if (n > 0 && next) setTimeout(function () { n = 0; on(); }, 4000);
    }
    get([ben && (ben.photo || ben.img), fan && (fan.cover || (KNOWN[fan.biz] || {}).cover)], function () {
      get([ben && (ben.heroWide || ben.photo || ben.heroImg), fan && (fan.heroImg || fan.cover)]);
    });
  }
  function mount(root, data) {
    injectCss();
    state.root = root;
    var d = state.d = data || load(), ctx = ctxFor(d);
    state.day = nowD().toDateString();
    if (!ctx.preview) { heroFirst(d); }
    var kb = benLikeKey(d);
    if (kb !== blike.key) { blike.key = kb; blike.count = null; blike.mine = false; }
    var k2 = likeKey(d);
    if (k2 !== like.key) { like.key = k2; like.count = null; like.mine = false; }
    root.innerHTML = '<section class="wk" aria-label="הטבה בלעדית, האוהד שמאחורי העסק, Yellow Zone"><div class="wk-track" id="wkTrack">' +
      order(d).map(function (k) { return slideHtml(k, d, ctx); }).join('') + '</div><div class="wk-dots" id="wkDots">' +
      order(d).map(function (k, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' +
      '<button type="button" class="wk-arr prev" aria-label="הקודם" onclick="WK.step(-1)" hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="m10 6 6 6-6 6"/></svg></button>' +
      '<button type="button" class="wk-arr next" aria-label="הבא" onclick="WK.step(1)">' + GO + '</button></section>';
    order(d).forEach(function (k) {
      var old = document.getElementById('wkSheet-' + k); if (old) old.remove();
      var el = document.createElement('div'); el.className = 'wk-sheet'; el.id = 'wkSheet-' + k; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = sheetInner(k, d, ctx); document.body.appendChild(el);
    });
    // §775 - קישור ישיר: ?wk=ben (או ?wk=fan / us …) פותח את הגיליון אחרי הציור הראשון
    // §833 - הציור הראשון הוא מהמטמון בטלפון. מי שלא נכנס מאז שהתקופה התחלפה מקבל שם רק את "launch" (או את
    // האוהד הקודם), והקישור ויתר כאן לפני שהמסמך הגיע. עכשיו מחכים ל-apply; בלי רשת - מוותרים אחרי 15 שנ'.
    if (!state.deep) {
      state.deep = true;
      state.deepKey = deepKey();
      if (state.deepKey) setTimeout(function () { tryDeep(true); }, 15000);
    }
    tryDeep(false);
    var tr = document.getElementById('wkTrack'), dots = document.getElementById('wkDots').children;
    order(d).forEach(function (k, i) { if (tr.children[i]) tr.children[i].setAttribute('data-k', k); });
    watchViews(tr);
    tr.addEventListener('scroll', function () {
      var s = tr.children, best = 0, bd = 1e9, r = tr.getBoundingClientRect();
      for (var i = 0; i < s.length; i++) { var b = s[i].getBoundingClientRect(), dd = Math.abs(b.right - r.right); if (dd < bd) { bd = dd; best = i; } }
      for (var j = 0; j < dots.length; j++) dots[j].classList.toggle('on', j === best);
      arrows();
    }, { passive: true });
    arrows();
  }
  // RTL: scrollLeft מתחיל ב-0 ויורד לשליליים כשמתקדמים שמאלה
  function arrows() {
    var tr = document.getElementById('wkTrack'); if (!tr) return;
    var max = tr.scrollWidth - tr.clientWidth, pos = Math.abs(tr.scrollLeft);
    var p = document.querySelector('.wk-arr.prev'), n = document.querySelector('.wk-arr.next');
    if (p) p.hidden = pos < 8; if (n) n.hidden = pos > max - 8;
  }
  function step(dir) {
    var tr = document.getElementById('wkTrack'), sl = tr && tr.children[0]; if (!sl) return;
    var from = tr.scrollLeft, to = from - dir * (sl.getBoundingClientRect().width + 10);
    tr.scrollTo({ left: to, behavior: 'smooth' });
    // גלילה חלקה לא זזה בכל דפדפן (נמדד: נשארה על 0) - אם לא זזה, קופצים ישר
    setTimeout(function () { if (Math.abs(tr.scrollLeft - from) < 2) { tr.scrollLeft = to; arrows(); } }, 450);
  }
  // דמו: החלפת כיוון הנוסח של "מי אנחנו" ישר מדף הבית (נשמר כמו עריכה בניהול)
  function setUsDir(dir) {
    if (!state.d || !US_DIRS[dir]) return;
    var theme = state.d.pages.us.theme;
    state.d.pages.us = pageFromDir(dir); state.d.pages.us.theme = theme; state.d.usDir = dir; save(state.d);
    var ctx = ctxFor(state.d), sh = document.getElementById('wkSheet-us'), tr = document.getElementById('wkTrack');
    if (sh) { var top = sh.scrollTop; sh.innerHTML = sheetInner('us', state.d, ctx); sh.scrollTop = top; }
    if (tr) { var i = order(state.d).indexOf('us'), tmp = document.createElement('div'); tmp.innerHTML = slideHtml('us', state.d, ctx); tr.replaceChild(tmp.firstChild, tr.children[i]); }
  }
  // §1077 - מה שמסכי הליגה צריכים על ההטבה / האוהד של עכשיו. null = אין תוכן חי, ואז שום דבר לא מופיע שם
  function promo(k) {
    var d = state.d, x = d && d[k]; if (!x || (k !== 'ben' && k !== 'fan') || !isLive(x) || !document.getElementById('wkSheet-' + k)) return null;
    var flat = function (t) { return String(t || '').replace(/\s+/g, ' ').trim(); }, st = k === 'ben' ? blike : like, out,
      join = function (a) { return a.map(flat).filter(Boolean).join(' · '); };   // §1078 - כל שורה שכתובה על התיבה בחוץ
    if (k === 'ben') {
      var one = (x.biz || []).length === 1 ? flat(x.biz[0].name) : '', t = flat(x.slideTitle || x.title);
      out = { title: one && t.indexOf(one) < 0 ? t + (/^[A-Za-z0-9]/.test(one) ? ' ב-' : ' ב') + one : t, kick: benLabel(x, timing(nowD(), x)),
        line: join([x.slidePrice || (x.titleBottom ? '' : priceText(x)), x.titleBottom && x.slideAbove, x.brandLine, String(x.slideHint || x.hint || '').split('{n}').join((x.biz || []).length)]),
        img: x.photo || x.img || x.heroWide || x.bg || '', bg: x.photo ? x.photoBg || '#FFD400' : '#FFD400', pos: '', logo: x.slideBrandLogo || x.brandLogo || '', name: one };
    } else out = { title: flat(x.biz), kick: 'האוהד שמאחורי העסק', line: join([fanWho(x), x.slideLine]), img: x.cover || (KNOWN[x.biz] || {}).cover || '', bg: '', pos: x.coverPos || '', logo: '', name: firstName(d) };
    out.k = k; out.period = [x.start].concat(k === 'ben' ? (x.biz || []).map(function (b) { return b.id || b.name; }) : []).join('|');   // §1078 - הטבה של עסק אחר באותם תאריכים = חדשה
    out.to = toName(out.name); out.key = st.key && (k === 'fan' || x.heart !== false) && out.name ? st.key : ''; out.count = st.count; out.mine = !!st.mine;
    return out;
  }
  // לב ממסכי הליגה: אותו לב, וההודעה הרגילה של הלב (likeThanks ב-home.html) - שם אין גיליון שיודה
  function likeOver(k) {
    var st = k === 'ben' ? blike : like; if (!st.key || typeof window.toggleLike !== 'function') return;
    if (st.count == null) { st.waitOver = true; return; }
    window.toggleLike(st.key);
  }
  // §1077 - הגיליון מעל מסך של הליגה: רשומת היסטוריה משלו, כדי ש"חזור" יסגור אותו ולא את הליגה שמתחתיו.
  // המאזין נרשם כאן, לפני המאזינים של הליגה, ועוצר אותם: המסך שמתחת לא מצויר מחדש ונשאר באותה גלילה.
  var over = null;
  function openOver(k) {
    if (state.open || over) return;
    open(k); if (state.open !== k) return;
    over = { k: k, id: Math.random().toString(36).slice(2) };
    history.pushState({ yzWk: over.id }, '');
  }
  window.addEventListener('popstate', function (e) {
    if (!over) return;
    e.stopImmediatePropagation();
    if (e.state && e.state.yzWk === over.id) return;
    var bo = document.getElementById('bizOverlay');
    if (!over.closing && bo && bo.classList.contains('open') && typeof window.closeBizSheet === 'function') { window.closeBizSheet(); history.pushState({ yzWk: over.id }, ''); return; }   // כרטיס עסק מעל הגיליון - קודם הוא
    var k = over.k, done = over.closing; over = null;
    if (!done) close(k);
  }, true);
  function open(k) {
    var el = document.getElementById('wkSheet-' + k); if (!el) return;
    state.ov = document.documentElement.style.overflow;
    state.open = k; el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); el.scrollTop = 0;
    track(k, 'open'); watchReadEnd(el, k);
    document.documentElement.style.overflow = 'hidden';
  }
  function close(k) {
    var el = document.getElementById('wkSheet-' + k); if (!el) return;
    el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); state.open = null;
    [].forEach.call(el.querySelectorAll('video'), function (v) { v.pause(); });   // §1060
    document.documentElement.style.overflow = state.ov || '';   // §1077 - מעל הליגה הדף נשאר נעול
    ['bizOverlay', 'shareOverlay'].forEach(function (oid) { var o = document.getElementById(oid); if (o) o.style.zIndex = ''; });
    if (state.pending) { var p = state.pending; state.pending = null; apply(p, true); }   // §1078 true - כבר נשמר בטלפון, אבל עוד לא צויר
    if (over && over.k === k && !over.closing) { over.closing = true; history.back(); }
  }
  // §610 - המסמך מהשרת (homeCarousel/current). נשמר בטלפון לפתיחה הבאה; אם הוא זהה למה שכבר מוצג -
  // לא מציירים מחדש. גיליון פתוח לא מוחלף מתחת לאצבע - מחכים לסגירה.
  function apply(raw, force) {
    if (!raw || typeof raw !== 'object') return;
    var same = JSON.stringify(raw) === JSON.stringify(readCache());
    save(raw);
    if (!state.root) return;
    if (state.open) { state.pending = raw; return; }
    if (same && !force && state.d && state.day === nowD().toDateString()) { tryDeep(true); return; }   // §1038 - יום חדש: ההטבה והסיפור מתחלפים גם בלי שהמסמך השתנה
    var x = state.root.querySelector('#wkTrack'), sl = x ? x.scrollLeft : 0;
    mount(state.root, merge(raw));
    if (typeof window.syncWkLike === 'function') window.syncWkLike();   // §1078 - עסק חדש: הלב שלו, גם כשהתוכן הוחלף אחרי שהתמונות ירדו או אחרי סגירת הגיליון
    tell();   // מסך ליגה פתוח מתחלף יחד עם הקרוסלה
    var tr = document.getElementById('wkTrack'); if (tr && sl) { tr.scrollLeft = sl; arrows(); }
    tryDeep(true);
  }
  // §1038 (רמי, 26.12: "2 הריבועים האלה משתנים כל שבועיים וחשוב שזה ייטען כמו שצריך") - מי שחוזר לאפליקציה שנשארה פתוחה:
  // קודם התמונות החדשות יורדות, ורק אז התיבות מתחלפות. בלי תיבה צהובה ריקה מולו
  function refresh(raw) {
    if (!raw || typeof raw !== 'object') return;
    var d = merge(raw), n = 0, went = false;
    function go() { if (!went && n <= 0) { went = true; apply(raw); } }
    [isLive(d.ben) && d.ben.photo, isLive(d.fan) && d.fan.cover].forEach(function (u) {
      if (!u) return;
      n++; var im = new Image(); im.onload = im.onerror = function () { n--; go(); }; im.src = u;
    });
    go(); setTimeout(function () { n = 0; go(); }, 8000);
  }
  // כרטיס העסק נפתח **מעל** הגיליון (לא סוגרים אותו), כך שסגירת הכרטיס מחזירה בדיוק לאותו מקום ברשימה
  function biz(id) {
    if (typeof window.openBiz !== 'function') return;
    track(state.open || 'unknown', 'bizClick', id);
    ['bizOverlay', 'shareOverlay'].forEach(function (oid, i) { var o = document.getElementById(oid); if (o) o.style.zIndex = state.open ? String(10050 + i * 10) : ''; });
    window.openBiz(id);
  }
  function share(text) {
    var url = 'https://yellowzone.co.il/download?src=share';
    if (navigator.share) { navigator.share({ title: 'Yellow Zone', text: text, url: url }).catch(function () {}); return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + url), '_blank');
  }
  function doAct(a) {
    var inv = state.d && state.d.pages.invite;
    track(state.open || 'unknown', a);
    if (a === 'bizSignup') location.href = 'business.html';
    else if (a === 'shareFan') share(inv.fanText);
    else if (a === 'shareBiz') share(inv.bizText);
  }

  window.WK = {
    KEY: KEY, KNOWN: KNOWN, US_DIRS: US_DIRS, ORDER: ORDER,
    DEFAULTS: DEFAULTS, pageFromDir: pageFromDir, load: load, save: save, reset: reset, merge: merge, apply: apply, refresh: refresh,
    period: period, dm: dm, timing: timing, esc: esc, span: span, isLive: isLive, ctxFor: ctxFor, order: order,
    slideHtml: slideHtml, sheetInner: sheetInner, injectCss: injectCss,
    mount: mount, step: step, tok: tok, track: track, setUsDir: setUsDir, deep: deep, usDir: function () { return state.d && state.d.usDir; }, open: open, close: close, biz: biz, act: doAct,
    // §625 - הלב: likeKey() = מזהה העסק, setLike(key, count, mine) מ-home.html, onLike(fn) - fn(bizId) מבצע את הלחיצה
    coupon: couponReveal, codesReady: hintPaint, couponCopy: couponCopy, couponReset: couponReset, shopTab: shopTab, siteGo: siteGo,
    storeCode: storeCode, storePaint: storePaint,   // §816
    zoom: zoom,   // §825
    playVid: playVid,   // §1060
    benLike: benLikeClick, benLikeKey: function () { return blike.key; }, setBenLike: setBenLike,
    slideLike: slideLike,   // §1072
    promo: promo, openOver: openOver, likeOver: likeOver,   // §1077
    watch: function (fn) { watchers.push(fn); return function () { watchers = watchers.filter(function (x) { return x !== fn; }); }; },
    like: likeClick, likeKey: function () { return like.key; }, setLike: setLike, onLike: function (fn) { like.handler = fn; }
  };
})();
