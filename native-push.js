// ══════════════════════════════════════════════════════════════════════════════════════════
//  native-push.js — הרשמה לפוש נייטיב מתוך האפליקציה  (§420ג)
// ══════════════════════════════════════════════════════════════════════════════════════════
//
//  למה הקובץ הזה קיים: Web Push (`home.html`, `enablePushNotifications`) **אינו עובד בתוך
//  האפליקציה**. Android WebView אינו תומך ב-Push API כלל — `reg.pushManager` פשוט לא קיים
//  שם. באייפון Web Push עובד רק אחרי התקנה ידנית למסך הבית, ועברית מוצגת בו כ-"?" (§52).
//  זו כל הסיבה שנבנתה אפליקציה מלכתחילה.
//
//  אותו דפוס בדיוק כמו `app-banner.js` / `sections-policy.js` / `hours.js` — <script src>
//  רגיל שנחשף על `window`, לא module, כדי שגם קוד שאינו module יוכל לקרוא לו.
//
// ── 🔑 הממצא שקבע את כל העיצוב ────────────────────────────────────────────────────────────
//
//  האתר רץ בתוך האפליקציה מהדומיין החי (`server.url`), ולא כנכסים ארוזים. השאלה הייתה אם
//  אפשר בכלל להגיע משם לתוסף נייטיב. **נבדק במקור של Capacitor 8, לא הונח:**
//
//  ✅ הגשר כן מוזרק לדומיין המרוחק — `Bridge.java:242` מוסיף את `server.url` ל-
//     `allowedOriginRules`, ו-`addDocumentStartJavaScript` + `addWebMessageListener` חלים
//     בדיוק על המקורות האלה.
//
//  ✅ ו-`cap.nativePromise(plugin, method, opts)` · `cap.addListener(plugin, event, cb)` ·
//     `cap.getPlatform()` נחשפים ישירות — כלומר **אין צורך לארוז ולו בייט אחד של
//     Capacitor באתר**. זו הסיבה שהמודול הזה משתמש בהם.
//
//  🔴 **תיקון (§420ט, נמדד על Galaxy A52s):** בגרסה הראשונה נכתב כאן ש-`Capacitor.Plugins`
//  אינו מאוכלס בדומיין מרוחק ולכן `isPluginAvailable()` "תמיד יחזיר false". **זה שגוי.**
//  מדידה על המכשיר החזירה `Plugins = [SystemBars, CapacitorCookies, WebView, CapacitorHttp,
//  PushNotifications]`, ו-`Plugins.PushNotifications.register` הוא function תקין.
//
//  🔑 **ואיך נולדה הטעות — כי זה חוזר:** חיפשתי ב-`native-bridge.js` את המקום שממלא את
//  `cap.Plugins`, לא מצאתי, **והסקתי מהיעדר ראיה שזה לא קורה** — ואז כתבתי את זה כאזהרה
//  חד-משמעית. מסקנה שלילית מחיפוש חלקי אינה ממצא. ר' [[feedback_absence_of_evidence]].
//
//  ⚠️ **הקוד עצמו לא השתנה, ובכוונה.** `available()` בודק את הפונקציות עצמן, וזה עובד
//  בשני המצבים ועמיד יותר משתי הדרכים האחרות. מה שהיה שגוי הוא הנימוק, לא המימוש.
//
// ══════════════════════════════════════════════════════════════════════════════════════════

(function () {
  'use strict';

  const INSTALL_KEY = 'yz_push_install';
  // הטוקן מגיע באירוע ולא בהחזרה של register(). אירוע שלא נורה אינו נכשל — הוא פשוט
  // לא קורה, וההמתנה עליו נתקעת לנצח. ר' [[feedback_bound_every_network_await]].
  const REGISTER_TIMEOUT_MS = 15000;

  // §576 — במסגרת הגשר המקומי קיים אבל לא עונה (ר' למטה), ולכן הוא לא נחשב: במסגרת localCap()
  // = null, וההאזנות (לחיצה על התראה, באנר, ערוץ) רצות רק בדף העליון.
  let FRAMED = false;
  try { FRAMED = window.parent !== window; } catch (e) { FRAMED = true; }
  function localCap() {
    if (FRAMED) return null;
    return (typeof window !== 'undefined' && window.Capacitor) || null;
  }
  // ── §573 — הרשמה בתוך מסגרת (iframe) ─────────────────────────────────────────────────────
  // רמי (20.10, אנדרואיד): "עדיין אין" תיבת התראות בהרשמה. באפליקציה ההרשמה נפתחת
  // ב-welcome.html בתוך `<iframe id="joinFrame" src="fan-register.html?embed=1">`, ו-Capacitor
  // מזריק את הגשר **רק לדף העליון**. בתוך המסגרת `window.Capacitor` לא קיים → available()=false
  // → אין תיבה, ואין גם את כרטיס §502 שקדם לה - כלומר בהרשמה באפליקציה **אף פעם** לא נשאלו.
  // המסגרת היא same-origin, ולכן משתמשים בגשר של ההורה. ההאזנות (לחיצה על התראה, באנר,
  // ערוץ) נשארות `localCap()` - רק בדף העליון, אחרת היו נרשמות פעמיים ומנווטות את המסגרת.
  function cap() {
    const c = localCap();
    if (c) return c;
    try {
      if (window.parent && window.parent !== window && window.parent.Capacitor) return window.parent.Capacitor;
    } catch (e) {}   // הורה מדומיין אחר - אין גישה, וזה בסדר
    return null;
  }

  // 🔑 הבדיקה היא על הפונקציות עצמן ולא על isPluginAvailable/Plugins — ר' ההערה בראש.
  function available() {
    const c = cap();
    if (!(c && typeof c.nativePromise === 'function' && typeof c.addListener === 'function')) return false;
    // ── §457 — 🔴 באייפון אין עדיין ערוץ פוש, ולכן אין כפתור ─────────────────────────────
    // נבדק בקבצי `app/ios` (23.9), וכל אחד מהשלושה לבדו מפיל את ההרשמה:
    //   1. `App.entitlements` — אין `aps-environment` (רק applesignin) → iOS מסרב לרשום
    //   2. `AppDelegate.swift` — אין `didRegisterForRemoteNotificationsWithDeviceToken` →
    //      אירוע `registration` לא נורה, וההמתנה נגמרת ב-timeout אחרי 15 שניות
    //   3. אין Firebase Messaging ל-iOS — וגם טוקן APNs גולמי לא היה עובר דרך `fcm.js`
    // כלומר בודק של אפל שלוחץ "הפעל התראות" מקבל "לא הצלחנו" — פיצ'ר שבור = Guideline 2.1.
    // 🔑 **כאן ולא ב-home.html:** זה השער היחיד — `updatePushMenuItem` מסתיר את הפריט כשהוא
    // false, ו-`enableNativePush` אינו מנסה להירשם. אנדרואיד **אינו מושפע** (§420ט, עובד).
    // ⚠️ **להסרה רק יחד עם שלושת החלקים למעלה** — ר' §457 ב-PROJECT_CONTEXT.
    // ── §558 — שלושת החלקים נבנו (AppDelegate + aps-environment + Firebase Messaging) ──────
    // אבל רק בבנייה החדשה. הבנייה שבחנות (1.0) עדיין בלעדיהם, והאתר החי משרת את שתיהן. לכן
    // השער לפי סימן שהבנייה החדשה מוסיפה ל-User-Agent (`ios.appendUserAgent` ב-capacitor.config.json):
    // `YZPush/1`. בלעדיו - כמו קודם, בלי כפתור. כך אפשר לפרוס את האתר לפני שהגרסה מאושרת.
    if (platform() === 'ios' && !/YZPush\/1/.test((typeof navigator !== 'undefined' && navigator.userAgent) || '')) return false;
    return true;
  }

  function platform() {
    const c = cap();
    try { return (c && typeof c.getPlatform === 'function') ? c.getPlatform() : 'web'; }
    catch (e) { return 'web'; }
  }

  // ── מזהה התקנה יציב ────────────────────────────────────────────────────────────────────
  // 🔑 **המפתח במפה הוא מזהה-ההתקנה, לא הטוקן.** טוקני FCM מתחלפים (רוטציה יזומה של גוגל,
  // ניקוי נתוני-אפליקציה, שחזור-גיבוי). מפתח לפי הטוקן היה מייצר רשומה חדשה בכל רוטציה
  // ומשאיר את הישנה כזבל שאיש לא מנקה — בדיוק כמו ש-`pushSubscriptions` ממופה לפי endpoint
  // ולא לפי המנוי כולו.
  function installId() {
    try {
      let id = localStorage.getItem(INSTALL_KEY);
      if (!id) {
        id = 'i' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem(INSTALL_KEY, id);
      }
      return id;
    } catch (e) {
      // אחסון חסום (מצב פרטי/הגדרה נוקשה) — מזהה חד-פעמי. הרשומה תיווצר מחדש בכל פתיחה,
      // וזה עדיין עדיף על היעדר הרשמה. הניקוי של טוקנים מתים בשרת מטפל בשאריות.
      return 'tmp' + Math.random().toString(36).slice(2, 10);
    }
  }

  // ── הרשאה ──────────────────────────────────────────────────────────────────────────────
  // ⚠️ **לא לדלג על checkPermissions כש-granted.** באנדרואיד 13+ ההרשאה היא הרשאת-ריצה
  // אמיתית, ו-requestPermissions על הרשאה שכבר ניתנה מחזיר מיד — אבל על הרשאה ש**נדחתה**
  // הוא אינו מציג דבר, ו-`granted` לעולם לא יגיע. הבחנה בין השתיים היא ההבדל בין
  // "המשתמש עוד לא נשאל" לבין "המשתמש אמר לא", ורק הראשון שווה בקשה.
  async function ensurePermission() {
    const c = cap();
    let st;
    try { st = await Promise.race([c.nativePromise('PushNotifications', 'checkPermissions', {}), new Promise((res) => setTimeout(() => res({ receive: 'timeout' }), 4000))]); }   // §575
    catch (e) { return { ok: false, reason: 'check_failed' }; }

    if (st && st.receive === 'granted') return { ok: true };
    if (st && st.receive === 'denied') return { ok: false, reason: 'denied' };
    if (st && st.receive === 'timeout') return { ok: false, reason: 'timeout' };

    let res;
    try { res = await c.nativePromise('PushNotifications', 'requestPermissions', {}); }
    catch (e) { return { ok: false, reason: 'request_failed' }; }
    if (res && res.receive === 'granted') return { ok: true };
    return { ok: false, reason: 'declined' };
  }

  // ── ההרשמה עצמה ────────────────────────────────────────────────────────────────────────
  // ⚠️ **המאזין נרשם לפני register(), ולא אחריו.** `register()` מחזיר void ומפעיל את
  // התהליך; הטוקן מגיע באירוע `registration`. רישום המאזין אחרי הקריאה הוא מרוץ שמפסידים
  // בו דווקא במכשירים המהירים.
  function awaitToken() {
    const c = cap();
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => {
        if (done) return;
        done = true;
        try { if (hOk && hOk.remove) hOk.remove(); } catch (e) {}
        try { if (hErr && hErr.remove) hErr.remove(); } catch (e) {}
        clearTimeout(timer);
        resolve(v);
      };
      const hOk = c.addListener('PushNotifications', 'registration', (t) => {
        finish({ ok: true, token: (t && (t.value || t.token)) || '' });
      });
      const hErr = c.addListener('PushNotifications', 'registrationError', (e) => {
        finish({ ok: false, reason: 'registration_error', detail: (e && (e.error || e.message)) || '' });
      });
      const timer = setTimeout(() => finish({ ok: false, reason: 'timeout' }), REGISTER_TIMEOUT_MS);

      // ⚠️ כשל של register() עצמו אינו יורה registrationError — הוא דוחה את ה-Promise.
      // בלי ה-catch הזה הכשל היה נבלע וההמתנה הייתה נגמרת רק בפסק-הזמן, 15 שניות אחרי
      // שכבר ידענו שנכשל.
      c.nativePromise('PushNotifications', 'register', {})
        .catch((e) => finish({ ok: false, reason: 'register_failed', detail: String(e && e.message || e) }));
    });
  }

  // ── ה-API הציבורי ──────────────────────────────────────────────────────────────────────
  //
  //  register() מחזיר { ok, token, platform, installId, reason }.
  //  ⚠️ **הוא אינו כותב ל-Firestore בעצמו, ובכוונה.** הקובץ הזה הוא script רגיל ואין לו
  //  גישה ל-SDK; הכתיבה נעשית בדף שכבר מחזיק db ו-memberId. אותה הפרדה כמו ב-app-banner.js.
  //
  //  ⚠️ **אינו מבקש הרשאה מעצמו בטעינה.** בקשת-הרשאה שקופצת בלי הקשר היא הדרך הבטוחה
  //  לקבל "לא" — הקריאה חייבת לבוא מלחיצה של המשתמש.
  async function register() {
    if (!available()) return { ok: false, reason: 'no_bridge' };
    const perm = await ensurePermission();
    if (!perm.ok) return { ok: false, reason: perm.reason };

    const res = await awaitToken();
    if (!res.ok) return res;
    if (!res.token) return { ok: false, reason: 'empty_token' };

    return {
      ok: true,
      token: res.token,
      platform: platform(),
      installId: installId(),
    };
  }

  // האם המשתמש כבר אישר, בלי לבקש כלום — לצורך תצוגת מצב הכפתור.
  async function permissionState() {
    if (!available()) return 'unavailable';
    // §575 — גבול-זמן. קריאה לגשר שלא חוזרת (חשד: מתוך מסגרת, §573) הייתה תוקעת את כל מי
    // שממתין לה - התיבה בהרשמה ואבחון §574 - בלי שום סימן.
    try {
      const st = await Promise.race([
        cap().nativePromise('PushNotifications', 'checkPermissions', {}),
        new Promise((res) => setTimeout(() => res({ receive: 'timeout' }), 4000)),
      ]);
      return (st && st.receive) || 'unknown';
    } catch (e) { return 'unknown'; }
  }

  // ── §420ו — פיקדון: טוקן שהתקבל לפני שיש למי לשייך אותו ────────────────────────────
  //
  //  🔑 **האילוץ שהכתיב את המנגנון:** `nativePushTokens` נכתב על `members/{uid}`, והחוק
  //  דורש `request.auth.uid == memberId`. במסך הכניסה עדיין אין זהות — כלומר טוקן שהתקבל
  //  שם אין לאן לשמור באותו רגע.
  //
  //  ⚠️ **והתשובה אינה "לבקש רק אחרי הכניסה".** `heroFinishLogin` מנווט **מיד**
  //  (`heroGoHome()`), ובקשת-הרשאה שם הייתה עוצרת אדם שבדיוק מנסה להיכנס — או נקטעת
  //  בניווט, בדיוק כמו האירוע ב-§410 שלא הספיק לצאת.
  //
  //  לכן: הטוקן נשמר מקומית, ומי שכן מחזיק זהות (home.html אחרי הכניסה) פורק אותו.
  //  ⚠️ הפיקדון **אינו** ההרשמה עצמה — הרשאה שניתנה תקפה בין אם הפריקה הצליחה ובין אם לא,
  //  ולכן הפריקה חוזרת ומנסה בכל טעינה עד שהיא מצליחה.
  const STASH_KEY = 'yz_push_stash';

  function stash(res) {
    try {
      localStorage.setItem(STASH_KEY, JSON.stringify({
        token: res.token, platform: res.platform, installId: res.installId,
      }));
      return true;
    } catch (e) { return false; }
  }

  function peekStash() {
    try {
      const raw = localStorage.getItem(STASH_KEY);
      if (!raw) return null;
      const v = JSON.parse(raw);
      return (v && v.token && v.installId) ? v : null;
    } catch (e) { return null; }
  }

  // ⚠️ מנוקה **רק** אחרי שהכתיבה ל-Firestore הצליחה — הקורא מנקה במפורש, ולא הפונקציה
  // שקוראת. ניקוי בקריאה היה מאבד את הטוקן בכל כשל-רשת חולף.
  function clearStash() {
    try { localStorage.removeItem(STASH_KEY); } catch (e) {}
  }

  // נרשם ומפקיד. למסכים שאין בהם זהות (welcome.html).
  async function registerAndStash() {
    const res = await register();
    if (res.ok) stash(res);
    return res;
  }

  // ── §501 — לחיצה על פוש פותחת את מה שהוא מדבר עליו ────────────────────────────────────
  // הוורקר שולח ב-data את `link` (נתיב יחסי, למשל '/profile.html?conv=<id>'). בלי המאזין
  // הזה הלחיצה פותחת את האפליקציה במסך שבו הייתה, והאדם צריך לחפש את התשובה בעצמו.
  // ⚠️ רק נתיב שמתחיל ב-'/' ולא '//' — פוש הוא קלט מבחוץ, וניווט לכתובת חיצונית שהגיעה
  // בו היה פותח דף זר בתוך האפליקציה.
  // ⚠️ האירוע נשמר עד שיש מאזין (הפעלה קרה), ונמסר בכל דף שנטען — השמירה ב-sessionStorage
  // מונעת קפיצה חוזרת אחרי שכבר ניווטנו (אותו דפוס של app-links.js).
  (function listenTaps() {
    const c = localCap();   // §573 — רק בדף העליון: מסגרת פנימית לא מנווטת ולא מציגה באנר
    if (!(c && typeof c.addListener === 'function')) return;
    const KEY = 'yz_push_tap';
    try {
      c.addListener('PushNotifications', 'pushNotificationActionPerformed', function (e) {
        const n = e && e.notification;
        const link = n && n.data && n.data.link;
        if (typeof link !== 'string' || link.charAt(0) !== '/' || link.charAt(1) === '/') return;
        const id = (n && n.id) || link;
        try { if (sessionStorage.getItem(KEY) === id) return; sessionStorage.setItem(KEY, id); } catch (err) {}
        if (location.pathname + location.search === link) return;
        // §833ב - דרך yzOpenTarget (app-links.js, defer): ניווט אחד בלבד, אחרת באייפון עולה "מתחברים…"
        const run = function () { if (window.yzOpenTarget) window.yzOpenTarget(link); else location.href = link; };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
      });
    } catch (e) {}
  })();

  // ── §501ב — ערוץ התראות משלנו, בעדיפות גבוהה ──────────────────────────────────────────
  // 🔴 נמדד ב-§420 ושוב ב-12.10 על המכשיר של רמי: בלי ערוץ משלנו ההתראה נכנסת לערוץ ברירת
  // המחדל של FCM (importance 3) — בלי לקפוץ על המסך, ולפעמים בלי צליל, "כאילו לא הגיעה".
  // importance 4 (HIGH) = באנר על המסך + צליל. הוורקר שולח channel_id זהה (fcm.js).
  // 🔑 createChannel אידמפוטנטי — אפשר לקרוא בכל טעינה. ⚠️ אנדרואיד **לא** משנה importance של
  // ערוץ קיים, ולכן שינוי עתידי בהגדרות = מזהה ערוץ חדש, לא אותו מזהה.
  // ערוץ שעוד לא נוצר במכשיר (האפליקציה לא נפתחה מאז) → FCM נופל לברירת המחדל, לא מפיל.
  const CHANNEL_ID = 'yz_main';
  (function ensureChannel() {
    const c = localCap();
    if (!(c && typeof c.nativePromise === 'function') || platform() !== 'android') return;
    try {
      c.nativePromise('PushNotifications', 'createChannel', {
        id: CHANNEL_ID, name: 'הודעות Yellow Zone', description: 'תשובות מהצוות ועדכונים',
        importance: 4, visibility: 1, vibration: true,
      }).catch(function () {});
    } catch (e) {}
  })();

  // ── §501ב — פוש שמגיע כשהאפליקציה פתוחה ──────────────────────────────────────────────
  // 🔴 **אנדרואיד לא מציג התראה כשהאפליקציה בחזית** — ההודעה נמסרת רק לקוד (אין
  // presentationOptions בתצורה, ובכוונה: שינוי שם דורש בנייה חדשה). בלי המאזין הזה, מי
  // שמסתכל על האפליקציה ברגע התשובה לא רואה כלום — זה מה שקרה לרמי בבדיקה הראשונה.
  // באנר בראש המסך; לחיצה מנווטת ל-data.link (אותו כלל: נתיב יחסי בלבד).
  function showBanner(title, body, link) {
    try {
      const old = document.getElementById('yzPushBanner');
      if (old) old.remove();
      const b = document.createElement('div');
      b.id = 'yzPushBanner';
      b.setAttribute('role', 'alert');
      b.style.cssText = 'position:fixed;top:10px;left:10px;right:10px;z-index:100000;background:#0A2A66;color:#fff;' +
        'border-radius:14px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.25);font-family:inherit;direction:rtl;' +
        'display:flex;gap:10px;align-items:flex-start;cursor:pointer;border-bottom:3px solid #FFD400';
      const t = document.createElement('div');
      t.style.cssText = 'flex:1;min-width:0;line-height:1.45';
      const h = document.createElement('div'); h.style.cssText = 'font-weight:800;font-size:14.5px'; h.textContent = title || 'Yellow Zone';
      const p = document.createElement('div'); p.style.cssText = 'font-size:13px;opacity:.9;margin-top:2px'; p.textContent = body || '';
      t.appendChild(h); t.appendChild(p);
      const x = document.createElement('button');
      x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'סגירה');
      x.style.cssText = 'background:none;border:none;color:#fff;font-size:16px;cursor:pointer;padding:0 2px';
      b.appendChild(t); b.appendChild(x);
      const close = function () { b.remove(); };
      x.addEventListener('click', function (e) { e.stopPropagation(); close(); });
      b.addEventListener('click', function () {
        close();
        if (typeof link === 'string' && link.charAt(0) === '/' && link.charAt(1) !== '/' &&
            location.pathname + location.search !== link) location.href = link;
      });
      (document.body || document.documentElement).appendChild(b);
      setTimeout(close, 12000);
    } catch (e) {}
  }
  (function listenForeground() {
    const c = localCap();
    if (!(c && typeof c.addListener === 'function')) return;
    try {
      c.addListener('PushNotifications', 'pushNotificationReceived', function (n) {
        const d = (n && n.data) || {};
        showBanner(n && n.title, n && n.body, d.link);
      });
    } catch (e) {}
  })();

  // §575 — בתוך מסגרת, בלי גשר מקומי: להשתמש ב-YZNativePush **של הדף העליון** (welcome.html
  // טוען את הקובץ הזה). כך כל קריאה לגשר נעשית בדף שהגשר שייך לו, ולא מתוך המסגרת דרך
  // parent.Capacitor (§573) - שם התשובה לא חזרה (§574ב: HTML חדש, אף שורת אבחון).
  let parentNP = null;
  try {
    // §576 — **גם כשיש גשר מקומי.** אבחון מהטלפון (19:30): במסגרת `window.Capacitor` *קיים*
    // (L1) אבל לא עונה - checkPermissions נגמר ב-timeout. התשובות של הגשר נשלחות לדף העליון
    // בלבד. לכן במסגרת - תמיד האובייקט של ההורה כשהוא קיים.
    if (window.parent && window.parent !== window && window.parent.YZNativePush) parentNP = window.parent.YZNativePush;
  } catch (e) {}
  window.YZNativePush = parentNP || {
    available: available,
    platform: platform,
    installId: installId,
    permissionState: permissionState,
    register: register,
    registerAndStash: registerAndStash,
    peekStash: peekStash,
    clearStash: clearStash,
  };
})();
