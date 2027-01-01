// ── §499 — קישור לעסק שנפתח באפליקציה → כרטיס העסק ─────────────────────────────────────────
// `yellowzone.co.il/open?biz=<slug>` (קישור "שתפו את העסק") רשום כ-Universal Link (AASA, §495) וכ-App
// Link (intent-filter, §496). כשהאפליקציה מותקנת היא נפתחת במקום הדפדפן — אבל במסך שבו הייתה: ה-WebView
// טוען את server.url ולא את הקישור. התוסף `@capacitor/app` מוסר את הכתובת לכאן, ומכאן → home.html?biz=,
// שפותח את הכרטיס (§474; גם אצל מי שלא מחובר — נשמר, ונפתח אחרי הכניסה).
//   • אפליקציה פתוחה ברקע  → אירוע `appUrlOpen`.
//   • אפליקציה סגורה (cold start) → `getLaunchUrl()`.
// אותו גשר ישיר כמו native-push.js (`nativePromise` / `addListener`) — בלי לארוז Capacitor באתר.
// בלי התוסף (iOS 1.0 / Android 1.2, ודפדפן) — שום דבר לא קורה, והאפליקציה פשוט נפתחת כמו קודם.
//
// §510 — "➕ הוסיפו עסק" כבר לא נושא target="_blank" במרקאפ עצמו (4 הדפים). §499 הסיר אותו כאן
// בזמן-ריצה, ובכל זאת רמי דיווח (12.10) שבאפליקציה זה עדיין יוצא לדפדפן — ההסרה מהמקור לא
// תלויה בשום תנאי-זיהוי או סדר-טעינה.
(function () {
  'use strict';
  var c = window.Capacitor;
  if (!c || typeof c.addListener !== 'function' || typeof c.nativePromise !== 'function') return;

  // ── §1012 — לחיצה כפולה על לוגו / קישור באייפון → "מתחברים…" עם קליטה מלאה ─────────────────────
  // Capacitor ל-iOS טוען את error.html על כל ניווט שבוטל, ולחיצה שנייה בזמן שהדף הבא נטען מבטלת את הראשונה.
  // גם יציאה בלחיצה אחת, כשהדף הנוכחי עוד לא סיים להיטען (תמונות, סרטון), היא ביטול של הטעינה שלו.
  // לכן: אחרי לחיצה על קישור לדף שלנו מחכים שהדף הנוכחי יסיים (עד 3 שנ'), ולחיצות נוספות לא
  // נספרות עד שהדף הבא עולה. window.yzNav(כתובת) = אותו מעבר מתוך קוד.
  // §1015 (רמי: "לא יפה שהמסך מתעמעם, מעבר חד ופשוט כמו בליגה") - בלי עמעום: הדף נשאר כמו שהוא עד שהבא מחליף אותו.
  // בנוסף לשומר בקוד של iOS 1.0.4 (§1009); מכסה גם את מי שעוד לא עדכן. podcasts.html: ר' leave() (§1007).
  try { if (typeof c.getPlatform === 'function' && c.getPlatform() === 'ios') oneNav(); } catch (e) {}
  function oneNav() {
    var busy = 0, backAt = 0;
    function free() { clearTimeout(busy); busy = 0; }
    function stop(e) { e.preventDefault(); e.stopImmediatePropagation(); }
    window.yzNav = function (u) {
      var went = false;
      function nav() { if (went) return; went = true; clearTimeout(busy); busy = setTimeout(free, 10000); location.href = u; }
      clearTimeout(busy); busy = setTimeout(free, 15000);
      if (document.readyState === 'complete') return nav();
      window.addEventListener('load', function () { setTimeout(nav, 50); });
      setTimeout(nav, 3000);
    };
    window.addEventListener('pageshow', function (e) { if (e.persisted) free(); });
    window.addEventListener('click', function (e) {
      if (busy) return stop(e);
      if (!e.target.closest || !e.target.closest('.nav-back-btn, .page-back-link')) return;   // "חזרה": פעם אחת
      if (Date.now() - backAt < 1500) return stop(e);
      backAt = Date.now();
    }, true);
    // בסוף הדרך, אחרי ה-onclick של הדף: קישור שהדף טיפל בו בעצמו (return false) הוא לא ניווט
    window.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || busy || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
      if (a.protocol !== location.protocol || a.host !== location.host) return;
      if (a.pathname === location.pathname && a.search === location.search && a.hash) return;   // עוגן באותו דף
      e.preventDefault(); window.yzNav(a.href);
    });
  }
  var hasApp = false;
  try { hasApp = (typeof c.isPluginAvailable === 'function' && c.isPluginAvailable('App')) || !!(c.Plugins && c.Plugins.App); } catch (e) {}
  if (!hasApp) return;

  // §501 — גם /open?conv=<id> (הכפתור במייל "הצוות ענה לך") → השיחה בלשונית "הודעות".
  // §820 - גם /go (קישור-הגשר מאינסטגרם, go.html), ?wk=<תיבה> (הקרוסלה), והסכמה של Google באייפון
  // (com.googleusercontent.apps…://open?…) - הדרך היחידה לפתוח את אפליקציית ה-iOS מתוך הדפדפן של
  // אינסטגרם בלי גרסה חדשה. כתובת של הכניסה עם Google עצמה (בלי host "open") לא נוגעים בה.
  var IOS_SCHEME = 'com.googleusercontent.apps.459607487972-aoig6ldhm1d9jotvqcl2t10n5h8he473:';
  function targetFrom(url) {
    try {
      var u = new URL(url);
      if (u.protocol === IOS_SCHEME) {
        if (u.hostname !== 'open') return '';
      } else {
        if (!/^(www\.)?yellowzone\.co\.il$/.test(u.hostname)) return '';
        if (!/^\/(open|go)(\.html)?\/?$/.test(u.pathname)) return '';
      }
      var conv = u.searchParams.get('conv') || '';
      if (conv) return 'profile.html?conv=' + encodeURIComponent(conv);
      // §860 - /open?pod=1 (הפודקאסטים), עם ep / from / to / n = פרק או קטע ששותף
      if (u.searchParams.get('pod') === '1') {
        var ps = [];
        [['ep', 'open'], ['from', 'from'], ['to', 'to'], ['n', 'n']].forEach(function (k) {
          var v = (u.searchParams.get(k[0]) || '').slice(0, 120); if (v) ps.push(k[1] + '=' + encodeURIComponent(v));
        });
        return 'podcasts.html' + (ps.length ? '?' + ps.join('&') : '');
      }
      var wk = (u.searchParams.get('wk') || '').toLowerCase();
      if (/^[a-z]{2,12}$/.test(wk)) return 'home.html?wk=' + wk;
      var biz = u.searchParams.get('biz') || '';
      if (biz) return 'home.html?biz=' + encodeURIComponent(biz);
      // §912 - /go?pred=yl (סטורי / ביו באינסטגרם) → Yellow League
      if ((u.searchParams.get('pred') || '').toLowerCase() === 'yl') return 'home.html?pred=yl';
      // §857 - הזמנה לליגת חברים
      var league = (u.searchParams.get('league') || '').toUpperCase();
      return /^[A-Z0-9]{6}$/.test(league) ? 'home.html?league=' + league : '';
    } catch (e) { return ''; }
  }

  // ⚠️ בהפעלה קרה שני המקורות מוסרים את אותה כתובת (האירוע נשמר עד שיש מאזין), ו-getLaunchUrl
  // מחזיר אותה בכל טעינת דף עד שהאפליקציה נסגרת — בלי השמירה, כל מעבר דף היה קופץ שוב לעסק.
  var KEY = 'yz_handled_link';
  function go(url, fromLaunch) {
    var target = targetFrom(url);
    if (!target) return;
    var last = null;
    try { last = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (last && last.url === url && (fromLaunch || Date.now() - last.at < 5000)) return;
    try { sessionStorage.setItem(KEY, JSON.stringify({ url: url, at: Date.now() })); } catch (e) {}
    openTarget(target);
  }

  // ── §833ב - ניווט אחד בלבד (גם לקישור וגם ללחיצה על התראה - native-push.js) ──────────────────
  // 🔴 רמי (2.12, אייפון): הקישור הראה "מתחברים… אין קליטה" ורק אחרי כמה שניות את הסיפור. באייפון Capacitor
  // טוען את error.html על **כל** ניווט שנקטע, גם כשניווט אחר החליף אותו: הקישור ניווט מתוך welcome/home בזמן
  // ש-welcome הפנה ל-home.html או שהדף עוד נטען. לכן:
  //   • welcome ומחובר → לא מנווטים. welcome עושה את ההפניה היחידה, ישר ליעד (_yzLinkTarget).
  //   • welcome ולא מחובר → נשארים במסך הכניסה; היעד נפתח אחרי הכניסה (heroGoHome).
  //   • כבר בדף הבית → הסיפור / העסק נפתח במקום, בלי טעינה.
  //   • כל השאר → מנווטים רק אחרי שהדף הנוכחי סיים להיטען.
  var NEXT = 'yz_next_target';
  function openTarget(target) {
    window._yzLinkEntry = 1; if (window.yzFmPopLink) window.yzFmPopLink();   // §1086 - חלון ההשקה לא עולה על מה שנפתח מקישור או מהתראה
    var wk = '', biz = '', league = '', pred = '', go = '', only = false;
    // §913 - mi=<מזהה הודעה> (פוש ישיר): נשמר לרישום "נפתח מהפוש" ויורד מהיעד, כדי שפתיחה במקום
    // (בלי טעינה, למטה) תמשיך לעבוד. בטעינה מלאה home.html קורא את hb_push_open אחרי שער החיבור.
    var inPlace = function () { try { if (typeof window.yzFlushPushOpen === 'function') window.yzFlushPushOpen(); } catch (e) {} };
    try {
      if (typeof target === 'string' && target.charAt(0) === '/' && target.charAt(1) !== '/') {
        var tu = new URL(target, 'https://yellowzone.co.il/'), mi = tu.searchParams.get('mi') || '';
        if (tu.searchParams.has('mi')) {
          if (/^[A-Za-z0-9_-]{6,40}$/.test(mi)) sessionStorage.setItem('hb_push_open', JSON.stringify({ id: mi, at: Date.now() }));
          tu.searchParams.delete('mi');
          target = tu.pathname + tu.search + tu.hash;
        }
      }
    } catch (e) {}
    try {
      var u = new URL(target, 'https://yellowzone.co.il/');
      wk = u.searchParams.get('wk') || ''; biz = u.searchParams.get('biz') || '';
      league = u.searchParams.get('league') || ''; pred = u.searchParams.get('pred') || '';   // §857
      go = pred === 'yl' && /^(quiz|guess)$/.test(u.searchParams.get('go') || '') ? u.searchParams.get('go') : '';   // §1049
      only = /\/home(\.html)?$/.test(u.pathname) && (u.search.indexOf('&') < 0 || (go && u.search === '?pred=yl&go=' + go)) && !!(wk || biz || league || pred);
    } catch (e) {}
    var path = location.pathname || '';
    if (/\/welcome(\.html)?$/.test(path)) {
      if (window._yzGoingHome) {   // ההפניה ל-home כבר יצאה - היעד נפתח משם
        try { sessionStorage.setItem(NEXT, JSON.stringify({ t: target, at: Date.now() })); } catch (e) {}
      } else window._yzLinkTarget = target;
      return;
    }
    if (only && /\/home(\.html)?$/.test(path)) {
      // §851 - wk=map: המפה, לא הקרוסלה
      try { if (wk === 'map' && typeof window.yzOpenMap === 'function' && window.yzOpenMap()) { inPlace(); return; } } catch (e) {}
      try { if (wk && wk !== 'map' && window.WK && window.WK.deep && window.WK.deep(wk)) { inPlace(); return; } } catch (e) {}
      // §591 — כבר בדף הבית? פותחים את הכרטיס במקום, בלי טעינה שנייה של הדף (ר' yzOpenSharedBiz).
      try { if (biz && typeof window.yzOpenSharedBiz === 'function' && window.yzOpenSharedBiz(biz)) { inPlace(); return; } } catch (e) {}
      try { if ((league || pred) && typeof window.yzOpenPred === 'function' && window.yzOpenPred(go ? { league: league, pred: pred, go: go } : { league: league, pred: pred })) { inPlace(); return; } } catch (e) {}
    }
    var went = false, nav = function () { if (went) return; went = true; location.href = target; };
    if (document.readyState === 'complete') return nav();
    window.addEventListener('load', function () { setTimeout(nav, 0); });
    setTimeout(nav, 8000);
  }
  window.yzOpenTarget = openTarget;
  try {
    var nx = JSON.parse(sessionStorage.getItem(NEXT) || 'null');
    if (nx && !/\/welcome(\.html)?$/.test(location.pathname || '')) {
      sessionStorage.removeItem(NEXT);
      if (Date.now() - nx.at < 60000) openTarget(nx.t);
    }
  } catch (e) {}

  try { c.addListener('App', 'appUrlOpen', function (e) { go(e && e.url, false); }); } catch (e) {}
  try {
    c.nativePromise('App', 'getLaunchUrl').then(function (r) { if (r && r.url) go(r.url, true); }).catch(function () {});
  } catch (e) {}

  // ── §785 — כפתור "חזור" של אנדרואיד ─────────────────────────────────────────────────────────
  // 🔴 מאז ש-`@capacitor/app` נכנס לאנדרואיד (1.3+) התוסף לוקח את "חזור": בלי מאזין הוא עושה
  // goBack רק אם יש היסטוריה - ואם אין, **לא קורה כלום** (גם לא יציאה). רוב החלונות (גיליון העסק,
  // התפריט, צור קשר, שיתוף, תמונה מוגדלת, עזרה) נפתחים בלי רשומת היסטוריה, אז "חזור" מתוכם לא הגיב.
  // הסדר: 1. החלון העליון שפתוח נסגר - כל השכבות באתר בנויות `onclick="if(event.target===this)closeX()"`,
  //          ולחיצה על השכבה עצמה (el.click → target===el) מריצה בדיוק את הסגירה שלה, כולל תופעות-הלוואי
  //          (חזרה לתפריט מ"צור קשר", history.back במודאלים של welcome/profile).
  //       2. "ווים" של הדף (window.yzBackHooks - פונקציה שמחזירה true אם סגרה משהו), למשל פאנל הסינון.
  //       3. יש היסטוריה → history.back().  4. אין → מזעור האפליקציה (ההתנהגות הרגילה באנדרואיד).
  // מאזין לכל טעינת דף: הגשר מנקה את המאזינים ב-onPageStarted. iOS לא שולח את האירוע.
  var OVERLAY_SEL = '[onclick*="event.target===this"], #howtoOv';
  function shown(el) {
    if (!el.getClientRects().length) return false;
    var s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && s.pointerEvents !== 'none' && parseFloat(s.opacity) > 0.05;
  }
  function topOverlay() {
    var best = null, bestZ = -Infinity, list = document.querySelectorAll(OVERLAY_SEL);
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!shown(el)) continue;
      var z = parseInt(getComputedStyle(el).zIndex, 10); if (isNaN(z)) z = 0;
      if (z >= bestZ) { best = el; bestZ = z; }   // שוויון → המאוחר ב-DOM (מעל)
    }
    return best;
  }
  var lastBack = 0;
  function onBack(e) {
    var now = Date.now();
    if (now - lastBack < 350) return;   // הגנה מרישום כפול (pageshow מ-bfcache)
    lastBack = now;
    // §857 - מסך של ליגת הניחושים פתוח (הוא תמיד השכבה העליונה, וכל מסך בו הוא רשומת היסטוריה)
    try { if (window._yzPred && history.state && history.state.yzPred) { history.back(); return; } } catch (err) {}
    try { var ov = topOverlay(); if (ov) { ov.click(); return; } } catch (err) {}
    var hooks = window.yzBackHooks || [];
    for (var i = hooks.length - 1; i >= 0; i--) { try { if (hooks[i]()) return; } catch (err) {} }
    if (e && e.canGoBack) { history.back(); return; }
    try { c.nativePromise('App', 'minimizeApp').catch(function () {}); } catch (err) {}
  }
  function listenBack() { try { c.addListener('App', 'backButton', onBack); } catch (e) {} }
  listenBack();
  window.addEventListener('pageshow', function (ev) { if (ev.persisted) listenBack(); });
})();
