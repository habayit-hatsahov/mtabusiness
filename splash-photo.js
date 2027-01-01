// ══ §536 — מסך פתיחה עם תמונה מתחלפת (באפליקציה בלבד) ═════════════════════════════════════════
// אחרי המסך הנייטיב - שכבה לבנה (§536ט), ועליה התמונה הבאה בתור על כל המסך.
// התמונות מנוהלות במרכז הניהול ← "מסך פתיחה" (settings/splashScreen).
//
// איך זה עובד:
//   • נטען **סינכרונית מיד בתחילת body** ב-welcome.html וב-home.html - כך השכבה היא הדבר הראשון שנצבע.
//   • פעם אחת לכל פתיחה של האפליקציה (sessionStorage): נבחרת התמונה הבאה בתור מהרשימה השמורה
//     (localStorage), והמונה מתקדם. אותה תמונה ממשיכה גם אחרי welcome → home, בלי הבהוב.
//   • התמונה מוצגת לפחות 1.5 שנ' מהרגע שהופיעה; השכבה יורדת רק כשהדף מוכן (yzSplashPhotoDone).
//     אם התמונה לא נטענה עד שהדף מוכן - לא מחכים לה (השכבה יורדת בלי להציג אותה).
//   • הרשימה מתעדכנת ברקע (yzSplashPhotoStore מהמודול של הדף), והבאה בתור נטענת מראש - כדי
//     שבפתיחה הבאה היא כבר במטמון ותופיע מיד. פתיחה ראשונה אחרי התקנה = בלי תמונה (אין עדיין רשימה).
//   • אין רשימה / הכול כבוי / דפדפן - כלום לא משתנה, הלוגו כמו קודם.
// ?splashtest=1 - תצוגה בדפדפן (לבדיקה בלבד).
// §536ד - window.YZ_SPLASH_PREVIEW = כתובת: מצב תצוגה (splash-preview.html) - אותה תמונה, אותו עיצוב, בלי
//   תור/מונה/sessionStorage, נשארת על המסך; לחיצה = פתיחה מחדש.
// §536ד - html.yz-app-boot: רקע צהוב בהפעלה. §536ט - הוסר מ-index/welcome/home לבקשת רמי (לבן → צהוב →
//   תמונה נראה כהבהוב); unboot() כאן נשאר בלי נזק, למקרה שהמחלקה תוחזר.
(function () {
  'use strict';
  var LS_CFG = 'yz_splash_cfg', LS_IDX = 'yz_splash_idx';
  var SS_PICK = 'yz_splash_pick', SS_T0 = 'yz_splash_t0', SS_DONE = 'yz_splash_done';
  var SS_SEEN = 'yz_splash_seen';   // §918 - תמונת הפתיחה כבר הוצגה בפתיחה הזאת: home.html לא מציג אחריה עוד מסך צהוב
  // §536ט (רמי: "מהבהב לבן, אז צהוב, אז התמונה - תוריד את הצהוב") - השכבה לבנה עד שהתמונה נטענת
  var MIN_MS = 1500, MAX_MS = 12000, BG = '#0A2A65';   // §1038: היה לבן ("שלא יציג מסך לבן"). הרקע של תמונת הפתיחה
  // §536ח (רמי: "שים אותן איך שהן, הן עם רקע צהוב - כרגע זה נראה תמונה בתוך רקע") - התמונה על כל המסך
  // (cover), בלי הקטנה, בלי מסגרת ובלי טשטוש. נוסו ונדחו: contain+טשטוש (§536ג), צהוב חלק סביב (§536ו),
  // קצוות נמסים (§536ז). ⚠️ עותק של העיצוב ב-admin-dashboard.html (".sp-phone img") - שינוי כאן מחייב שם.
  var IMG_CSS = 'position:absolute;inset:0;z-index:1;width:100%;height:100%;object-fit:cover;object-position:center';
  var preview = typeof window.YZ_SPLASH_PREVIEW === 'string' ? window.YZ_SPLASH_PREVIEW : '';
  var inApp = /YellowZoneApp/i.test(navigator.userAgent || '') || /[?&]splashtest=1/.test(location.search);
  // §936 - הרקע הזמני מה-head (welcome/home) מפנה מקום לשכבה שנבנית כאן, באותו ציור
  if (window._yzEarlyBg) { document.documentElement.style.background = ''; document.documentElement.style.minHeight = ''; }
  // §1038 (רמי: "מסך הכניסה מופיע... שלא יציג מסך לבן ועוד דפים") - תמונת הפתיחה של היום, ידועה גם בלי רשימה שמורה ובלי קליטה.
  // מחליפים כאן כשמחליפים את התמונה הקבועה (settings/splashScreen), וגם LATEST ב-YZSplash.java / AppDelegate.swift
  var LATEST = 'https://yellowzone.co.il/images/splash/yl-launch-3.jpg';
  // הדף (home / welcome של מי שמחובר) מחליט לבד מתי מסך הפתיחה יורד: אין טיימר שחושף דף חצי מוכן
  var owned = window.YZ_ENTRY_OWNED === true;
  function unboot() { document.documentElement.classList.remove('yz-app-boot'); }

  // §1017 (רמי: "לפעמים זז קצת למעלה ורואים למטה לבן קצת") - באייפון התמונה של האפליקציה נמתחת עד תחתית המסך, אבל
  // לדף האתר יש גובה בלי אזור הפס התחתון (34). השכבה של האתר יצאה נמוכה יותר: התמונה זזה 17 למעלה ומתחתיה נראה הדף.
  // לכן: השכבה בגובה של האפליקציה (fullH), וכל עוד היא מוצגת הדף עצמו בצבע התמונה, מוסתר ולא נגרר באצבע.
  var iphone = inApp && !preview && /iPhone/i.test(navigator.userAgent || '');
  function fullH() {   // הגובה משורת השעה ועד תחתית המסך; 0 = לא ידוע, נשארים עם inset:0
    if (!iphone || window.innerWidth > window.innerHeight) return 0;
    var d = screen.height - window.innerHeight;       // שורת השעה (20-68), ועם אזור הפס התחתון 78 ומעלה
    if (!(d >= 18 && d <= 110)) return 0;
    return screen.height - (d >= 73 ? d - 34 : d);
  }
  var pageEl = null, fitted = [];
  function noDrag(e) { if (e.cancelable) e.preventDefault(); }
  function fit() {
    var h = fullH();
    fitted.forEach(function (n) { n.style.bottom = h ? 'auto' : '0'; n.style.height = h ? h + 'px' : ''; });
    if (h) ss('yz_splash_h', h + 'px');               // ל-head של welcome/home
    if (pageEl) pageEl.textContent = 'html,body{background:' + pageEl.getAttribute('data-c') + '!important}' +
      'html{min-height:' + (h ? h + 'px' : '100vh') + '}body{visibility:hidden!important}';
  }
  function pageOn(layer, url) {
    if (!iphone) return;
    fitted.push(layer);
    if (!pageEl) {
      pageEl = document.createElement('style'); pageEl.id = 'yzSplashPage';
      (document.head || document.documentElement).appendChild(pageEl);
      document.addEventListener('touchmove', noDrag, { passive: false });
      window.addEventListener('resize', fit);
    }
    pageEl.setAttribute('data-c', url ? baseColor(url) : BG);
    fit();
  }
  function pageOff() {
    if (!pageEl) return;
    if (pageEl.parentNode) pageEl.parentNode.removeChild(pageEl);
    pageEl = null;
    document.removeEventListener('touchmove', noDrag, { passive: false });
    window.removeEventListener('resize', fit);
  }
  function baseColor(url) { return /yl-launch/.test(url) ? '#0A2A65' : '#ECC94B'; }

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function readCfg() {
    try {
      var c = JSON.parse(ls(LS_CFG) || 'null');
      // §895 - מסך השקה זמני (takeover) נגמר: חוזרים לרשימה הרגילה גם לפני שהרשימה התעדכנה מהשרת
      if (c && c.until && !(Date.now() < Date.parse(c.until))) c = c.base || null;
      return c && c.enabled !== false && Array.isArray(c.urls) ? c.urls.filter(function (u) { return typeof u === 'string' && u; }) : [];
    } catch (e) { return []; }
  }
  // §1027 (רמי: "אני רואה את המסך הישן בכניסה... יש הרבה משתמשים שנכנסים אחרי הרבה זמן") - הרשימה השמורה מהביקור הקודם
  // יכולה להיות ישנה בשבועות. אחרי 6 שעות (או בלי רשימה) שואלים את השרת כבר בתחילת הדף, עד 2.5 שניות, ומציגים את התמונה של היום.
  var OLD_MS = 6 * 3600e3, FRESH_WAIT = 2500, LS_SENT = 'yz_splash_sent', SS_NIDX = 'yz_splash_nidx';
  var CFG_URL = 'https://firestore.googleapis.com/v1/projects/habayit-hatsahov/databases/(default)/documents/settings/splashScreen';
  function outdated() {
    try { var c = JSON.parse(ls(LS_CFG) || 'null'), a = Date.now() - ((c && c.at) || 0); return !(a >= 0 && a < OLD_MS); } catch (e) { return true; }
  }
  function plain(v) {   // ערך של Firestore REST -> ערך רגיל
    if (!v) return null;
    if (v.mapValue) return plainMap(v.mapValue.fields);
    if (v.arrayValue) return (v.arrayValue.values || []).map(plain);
    return 'booleanValue' in v ? v.booleanValue : 'stringValue' in v ? v.stringValue : null;
  }
  function plainMap(m) { var o = {}; Object.keys(m || {}).forEach(function (k) { o[k] = plain(m[k]); }); return o; }
  var freshP = null;
  function fresh() {    // תמיד מסתיים: רשימה עדכנית, או שנגמר הזמן ונשארים עם השמורה
    return freshP || (freshP = new Promise(function (ok) {
      if (!outdated() || typeof fetch !== 'function') return ok();
      setTimeout(ok, FRESH_WAIT);
      fetch(CFG_URL, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && j.fields) window.yzSplashPhotoStore(plainMap(j.fields)); }).catch(function () {}).then(ok);
    }));
  }
  // התמונה שהאפליקציה הציגה כבר לא ברשימה של היום - ממשיכים עם זו של היום
  function today(url) { var l = readCfg(); return l.length && l.indexOf(url) < 0 ? l[(+ls(LS_IDX) || 0) % l.length] : url; }

  function preload(url) { if (url) { var im = new Image(); im.decoding = 'async'; im.onload = function () { savePreview(url, im); }; im.src = url; } }

  // §930 (רמי: "אחרי הפוסטר לפעמים יש מסך לבן") - השכבה של האתר נראית כמו התמונה עצמה: עותק קטן ששמור במכשיר, ובלעדיו
  // צבע הרקע של התמונה. §936: נשמרים שני עותקים (הנוכחית והבאה בתור), והתמונה המלאה מצוירת מעל העותק ברגע שנטענה
  var LS_PREV = 'yz_splash_prev', SS_URL = 'yz_splash_url';
  function previews() {
    try {
      var p = JSON.parse(ls(LS_PREV) || '[]');
      return (Array.isArray(p) ? p : [p]).filter(function (x) { return x && x.url && /^data:image\//.test(x.data || ''); });
    } catch (e) { return []; }
  }
  function backdrop(url) {
    var c = baseColor(url);
    var p = previews().filter(function (x) { return x.url === url; })[0];
    var full = 'url("' + String(url).replace(/["\\\n]/g, '') + '") center / cover no-repeat';
    return full + (p ? ', url("' + p.data + '") center / cover no-repeat' : '') + ' ' + c;
  }
  function savePreview(url, im) {
    try {
      var list = previews();
      if (list.some(function (x) { return x.url === url; })) return;
      var w = 360, h = Math.round(w * im.naturalHeight / im.naturalWidth);
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(im, 0, 0, w, h);
      var d = c.toDataURL('image/jpeg', 0.7);
      if (d.length < 120000) ls(LS_PREV, JSON.stringify([{ url: url, data: d }].concat(list).slice(0, 2)));
    } catch (e) {}   // תמונה מדומיין אחר / אין מקום - נשאר צבע הרקע
  }
  // §936 (רמי: "תמיד יהיה במסך הכניסה, בלי מסך לבן, בלי מסכים צהובים קודמים, כל עוד זה נטען הוא מופיע") - באפליקציה
  // גם המסכים הצהובים עצמם (.lp-splash ב-welcome, .hb-splash ב-home) נראים כמו תמונת הפתיחה. בדפדפן לא משתנה כלום
  function dress(url) {
    if (!url) return;
    ss(SS_URL, url); ss('yz_splash_bg', backdrop(url));   // נקרא ב-head של welcome/home, עוד לפני שהקובץ הזה נטען
    var st = document.getElementById('yzSplashDress');
    if (!st) { st = document.createElement('style'); st.id = 'yzSplashDress'; (document.head || document.documentElement).appendChild(st); }
    var h = fullH();
    st.textContent = '.lp-splash,.hb-splash{background:' + backdrop(url) + '!important' + (h ? ';bottom:auto!important;height:' + h + 'px!important' : '') + '}' +
      '.lp-splash>img,.hb-splash>img{display:none!important}' +
      '.hb-splash-note{bottom:' + (h ? 'calc(3% + ' + Math.max(0, h - window.innerHeight) + 'px)' : '3%') + '!important;left:20px!important;right:20px!important;padding:12px 16px!important;background:#fff;border-radius:16px}';
  }
  function off() { try { var c = JSON.parse(ls(LS_CFG) || 'null'); return !!c && c.enabled === false; } catch (e) { return false; } }   // כבוי במרכז הניהול
  function known() { return ss(SS_URL) || ss(SS_PICK) || (outdated() ? '' : readCfg()[0]) || (off() ? '' : LATEST); }

  // ══ §1038 — ההודעה על מסך הכניסה, ובדיקה אמיתית שיש קליטה ════════════════════════════════════
  // yzEntry.note('off' | 'slow' | '')  אותו מסך, רק עם שורה למטה. לא עוברים לדף אחר ולא יורדת התמונה.
  // yzEntry.probe(ms)                  HEAD קטן לאתר: navigator.onLine אומר "מחובר" גם כשיש 4G בלי נתונים. HEAD לא עובר ב-SW.
  // yzEntry.go(דף)                     עוברים דף רק אחרי שהוא כבר ירד לטלפון. נכשל = נשארים כאן ומנסים שוב לבד.
  var noteEl = null, noteKind = '';
  function note(kind, onTry) {
    if (!inApp || kind === noteKind) return;
    noteKind = kind;
    if (noteEl && noteEl.parentNode) noteEl.parentNode.removeChild(noteEl);
    noteEl = null;
    if (!kind) return;
    noteEl = document.createElement('div');
    noteEl.id = 'yzEntryNote'; noteEl.setAttribute('role', 'status'); noteEl.dir = 'rtl';
    noteEl.style.cssText = 'position:fixed;left:16px;right:16px;bottom:12px;z-index:1000002;visibility:visible;box-sizing:border-box;max-width:460px;margin:0 auto;' +
      'background:#fff;color:#0A2A66;border-radius:18px;padding:10px 14px;display:flex;align-items:center;gap:12px;text-align:right;font-family:Rubik,-apple-system,"Segoe UI",Arial,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.28)';
    var t = document.createElement('div'); t.style.cssText = 'flex:1;min-width:0';
    var b = document.createElement('div'); b.style.cssText = 'font-size:17px;font-weight:800;line-height:1.3';
    var p = document.createElement('div'); p.style.cssText = 'font-size:14px;font-weight:500;line-height:1.45;margin-top:2px;color:#3A4C7A';
    b.textContent = kind === 'off' ? 'אין קליטה כרגע' : 'החיבור חלש';
    p.textContent = kind === 'off' ? 'כשהקליטה תחזור, ניכנס לבד.' : 'עוד רגע נכנסים.';
    t.appendChild(b); t.appendChild(p); noteEl.appendChild(t);
    if (kind === 'off' && onTry) {
      var k = document.createElement('button'); k.type = 'button'; k.textContent = 'לנסות שוב';
      k.style.cssText = 'flex:none;font:inherit;font-size:15px;font-weight:700;background:#FFD400;color:#0A2A66;border:0;border-radius:14px;min-height:44px;padding:0 16px;cursor:pointer';
      k.onclick = function () {
        if (k.disabled) return;
        k.disabled = true; k.textContent = 'בודקים…';
        onTry(function () { k.disabled = false; k.textContent = 'לנסות שוב'; });
      };
      noteEl.appendChild(k);
    }
    (document.body || document.documentElement).appendChild(noteEl);
    if (nativeMode) natQuiet('hide');   // התמונה של האפליקציה מעל האתר - מתחתיה אותה תמונה, עם ההודעה
  }
  function probe(ms) {
    return new Promise(function (ok) {
      if (navigator.onLine === false) return ok(false);
      var c = window.AbortController ? new AbortController() : null;
      var t = setTimeout(function () { ok(false); if (c) c.abort(); }, ms || 6000);
      fetch('manifest.json?net=' + Date.now(), { method: 'HEAD', cache: 'no-store', signal: c ? c.signal : undefined })
        .then(function (r) { clearTimeout(t); ok(r.status < 500); }, function () { clearTimeout(t); ok(false); });
    });
  }
  function load(page) {   // הדף כולו כבר בטלפון (אייפון: במטמון של הדפדפן. אנדרואיד: ה-SW שומר, ולכן מספיק לדעת שיש קליטה)
    if (navigator.serviceWorker && navigator.serviceWorker.controller) return probe(8000);
    return new Promise(function (ok) {
      if (navigator.onLine === false) return ok(false);
      var c = window.AbortController ? new AbortController() : null, t = 0, end = false, came = false;
      function fin(x) { if (end) return; end = true; clearTimeout(t); ok(x); if (!x && c) c.abort(); }
      // 5 שניות בלי הדף: בודקים אם בכלל יש קליטה. אין = ההודעה עכשיו. יש = ממשיכים לחכות לו, עד 30 שניות
      t = setTimeout(function () { probe(6000).then(function (net) { if (!net && !came) fin(false); else if (!end) t = setTimeout(function () { fin(false); }, 20000); }); }, 5000);
      fetch(page, { credentials: 'same-origin', signal: c ? c.signal : undefined }).then(function (r) { came = true; return r.ok ? r.text() : ''; })   // §1088: הדף כבר יורד - קליטה חלשה, לא "אין קליטה"
        .then(function (x) {
          // גם הקבצים שהדף מחכה להם לפני שהמסך שלו עולה: בלעדיהם, אם הקליטה נופלת בדיוק במעבר, נשארים על התמונה בלי הודעה
          var head = x.slice(0, x.indexOf('src="splash-photo.js') + 60), re = /<script src="([^":]+)"><\/script>/g, m, all = [];
          while ((m = re.exec(head))) all.push(fetch(m[1], c ? { signal: c.signal } : {}).then(function (r) { return r.text(); }));
          return Promise.all(all).then(function () { fin(!!x); });
        }).catch(function () { fin(false); });
    });
  }
  // §1012 - באייפון יציאה מדף שעוד נטען היא "ביטול", והאפליקציה מציגה עליו את דף השגיאה שלה. מחכים שהדף הזה יסיים (הוא מכוסה בתמונה)
  function leave(page) {
    var gone = false, nav = function () { if (gone) return; gone = true; location.replace(page); };
    if (document.readyState === 'complete') { nav(); return; }
    window.addEventListener('load', function () { setTimeout(nav, 50); });
    setTimeout(nav, 15000);
  }
  function go(page, isOff) {   // isOff - כבר ידוע שאין קליטה: ההודעה מיד, ואז מנסים
    var busy = false, went = false, n = 0, timer = 0, waits = [2000, 3000, 5000, 8000];
    function attempt(back) {
      if (busy || went) return;
      busy = true; clearTimeout(timer);
      var slow = setTimeout(function () { if (!noteKind) note('slow'); }, 7000);
      load(page).then(function (ok) {
        busy = false; clearTimeout(slow);
        if (back) back();
        if (ok) { went = true; leave(page); return; }
        note('off', attempt);
        timer = setTimeout(attempt, waits[Math.min(n++, waits.length - 1)]);
      });
    }
    window.addEventListener('online', function () { attempt(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) attempt(); });
    if (isOff) note('off', attempt);
    attempt();
  }
  window.yzEntry = { note: note, probe: probe, load: load, go: go, kind: function () { return noteKind; } };

  // ══ §559 — בנייה עם תמונה נייטיב (UA "YZPhoto/1": iOS 1.0.1+, Android 1.3+) ══════════════════
  // רמי: "אין אופציה לבטל את המסך הלבן ושיהיה ישר את התמונות?". האפליקציה מציגה את התמונה הבאה
  // בתור כבר בפריים הראשון (YZSplash ב-AppDelegate.swift / YZSplash.java) ובוחרת אותה בעצמה.
  // כאן רק ממשיכים אותה: שואלים `current`, מציירים מתחת **את אותה כתובת**, ורק אחרי שהתמונה
  // מפוענחת ומצוירת - `hide`. כל הזמן יש על המסך אותה תמונה, אז אין רגע ריק ואין קפיצה.
  // דף-מעבר (YZ_SPLASH_HOLD) לא עושה כלום - התמונה של האפליקציה מכסה גם את המעברים בין הדפים.
  // בנייה ישנה בלי הסימן - הכול כמו קודם (הקוד שמתחת).
  var nativeMode = inApp && /YZPhoto\/1/.test(navigator.userAgent || '') &&
    !!(window.Capacitor && typeof window.Capacitor.nativePromise === 'function');
  function nat(method, opts) {
    try { return window.Capacitor.nativePromise('YZSplash', method, opts || {}); }
    catch (e) { return Promise.reject(e); }
  }
  function natQuiet(method, opts) { nat(method, opts).catch(function () {}); }
  var natCurP = null; // §898 התמונה שהאפליקציה הציגה בפתיחה הזאת ('' אם אף אחת)
  function natCur() { return natCurP || (natCurP = nat('current').then(function (r) { return (r && r.url) || ''; }, function () { return ''; })); }
  function runNative() {
    window.yzSplashNative = true;
    if (ss(SS_DONE) === '1') { natQuiet('hide'); return; }
    if (window.YZ_SPLASH_HOLD === true) {
      // דף-מעבר. אם בכל זאת נחשף (welcome שהתברר שהוא אורח) - התמונה של האפליקציה יורדת.
      // §930: בלי SS_DONE - אם בסוף עוברים ל-home, הוא מכוסה באותה תמונה עד שהוא מוכן, ולא עולה ריק
      // §936: ומתחתיה אותה תמונה גם בדף עצמו - האפליקציה מורידה את שלה אחרי 8 שנ', ובחיבור איטי נחשף דף לבן / המסך הצהוב
      var cover = document.createElement('div');
      cover.id = 'yzSplashPhoto';
      cover.setAttribute('aria-hidden', 'true');
      cover.style.cssText = 'position:fixed;inset:0;z-index:1000000;visibility:visible;pointer-events:auto;background:' + (known() ? backdrop(known()) : BG);
      (document.body || document.documentElement).appendChild(cover);
      pageOn(cover, known());
      (window.YZ_SPLASH_STAY === true ? natCur() : fresh().then(natCur)).then(function (u) { if (u) { u = today(u); dress(u); cover.style.background = backdrop(u); if (pageEl) pageOn(cover, u); } });
      var uncover = function () { note(''); pageOff(); if (cover.parentNode) cover.parentNode.removeChild(cover); };
      window.yzSplashPhotoDone = function () { uncover(); natQuiet('hide'); };
      if (window.YZ_SPLASH_STAY !== true && !owned) setTimeout(uncover, 15000);   // רשת ביטחון; index הוא דף ריק - אין מה לחשוף
      return;
    }
    var el = document.createElement('div');
    el.id = 'yzSplashPhoto';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;inset:0;z-index:1000000;visibility:visible;background:' + BG +
      ';transition:opacity .35s ease;pointer-events:auto';
    if (known()) el.style.background = backdrop(known());
    var img = document.createElement('img');
    img.alt = '';
    img.style.cssText = IMG_CSS + ';opacity:0';
    el.appendChild(img);
    (document.body || document.documentElement).appendChild(el);
    pageOn(el, known());

    var ready = false, handed = false, late = false, gone = false, shownAt = 0;
    function finish() {                       // השכבה של האתר יורדת (התמונה של האפליקציה כבר ירדה)
      if (gone) return;
      gone = true; ss(SS_DONE, '1'); ss(SS_SEEN, '1');
      if (!handed) natQuiet('hide');
      note(''); pageOff();
      if (owned) { if (el.parentNode) el.parentNode.removeChild(el); return; }   // §1038: דף הבית מוכן כולו - חיתוך נקי, בלי שני מסכים זה על זה
      el.style.opacity = '0'; el.style.pointerEvents = 'none';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 400);
    }
    function abort() {                        // אין תמונה להמשיך - בלי שכבה לבנה ביניים
      if (gone) return;
      if (owned) { late = true; shownAt = 0; maybeFinish(); return; }   // §1038: גם בלי תמונה - כחול עד שדף הבית מוכן, לא המסך הצהוב
      gone = true; ss(SS_DONE, '1');
      pageOff();
      if (el.parentNode) el.parentNode.removeChild(el);
      natQuiet('hide');
    }
    function maybeFinish() {
      if (!ready || gone || (!handed && !late)) return;
      var left = MIN_MS - (Date.now() - shownAt);
      if (left > 0) setTimeout(finish, left); else finish();
    }
    window.yzSplashPhotoDone = function () { if (gone) return; ready = true; maybeFinish(); };
    // §918 (רמי: "מסך צהוב אחרי הכחול") - התמונה של האתר לא נטענה בזמן סביר: היה abort, שהוריד את התמונה וחשף את
    // המסך הצהוב של home. עכשיו לא מחכים לה יותר, אבל השכבה יורדת רק כשהדף מוכן - ישר לדף הבית
    function giveUp() { late = true; maybeFinish(); }
    var timer = setTimeout(giveUp, 6000);
    if (!owned) setTimeout(function () { ready = true; late = true; maybeFinish(); }, MAX_MS);   // רשת ביטחון
    fresh().then(function () { return nat('current'); }).then(function (r) {
      if (gone) return;
      // §918: shown=false עם כתובת = האפליקציה כבר הורידה את התמונה (8 שנ') והדף עוד נטען - ממשיכים אותה, לא צהוב
      // §936: האפליקציה בלי תמונה (הקובץ עוד לא ירד) - מציגים את זו שהאתר מכיר, לא מסך צהוב
      var url = (r && r.url) || known();
      if (!url) { clearTimeout(timer); abort(); return; }
      var was = url; url = today(url);              // §1027: תמונה ישנה באפליקציה - מתחלפת ברכות בזו של היום
      shownAt = +(r && r.shownAt) || Date.now();
      dress(url);
      el.style.background = backdrop(url);
      pageOn(el, url);
      img.onerror = function () { clearTimeout(timer); giveUp(); };
      img.onload = function () {
        var painted = function () {
          if (gone) return;
          img.style.opacity = '1';
          // שני פריימים + מרווח קטן: התמונה באמת על המסך לפני שהעליונה יורדת
          requestAnimationFrame(function () { requestAnimationFrame(function () {
            setTimeout(function () {
              if (gone) return;
              clearTimeout(timer); handed = true; if (url !== was) shownAt = Date.now();
              natQuiet('hide');
              maybeFinish();
              setTimeout(function () { savePreview(url, img); }, 0);
            }, 60);
          }); });
        };
        if (img.decode) img.decode().then(painted, painted); else painted();
      };
      img.src = url;
    }, function () { clearTimeout(timer); if (owned && known()) giveUp(); else abort(); });
  }

  function readSent() {
    try { var s = JSON.parse(ls(LS_SENT) || 'null'); if (Array.isArray(s) && s.length) return s; } catch (e) {}
    var c = readCfg(); if (c.length) return c;
    return [1, 2, 3, 4, 5, 6].map(function (n) { return 'https://yellowzone.co.il/images/splash/splash-' + n + '-s.jpg'; });   // הרשימה שבחבילה
  }

  // ── שמירת הרשימה (נקרא מהמודול של הדף אחרי getDoc(settings/splashScreen)) ──
  window.yzSplashPhotoStore = function (data) {
    if (!inApp) return;
    var items = data && Array.isArray(data.items) ? data.items : [];
    var urls = items.filter(function (it) { return it && it.on !== false && typeof it.url === 'string' && it.url; })
      .map(function (it) { return it.url; });
    var cfg = { enabled: !!(data && data.enabled), urls: urls };
    // §895 - takeover: { url, from, until } ב-settings/splashScreen. בתוך התאריכים מוצגת רק התמונה הזאת, לכולם,
    // במקום התמונות המתחלפות. אחרי until - חוזר לבד לרשימה הרגילה (כאן, ובפתיחה הבאה גם בלי רשת - readCfg)
    var tk = data && data.takeover, now = Date.now();
    if (tk && typeof tk.url === 'string' && tk.url && !(now < Date.parse(tk.from || 0)) && now < Date.parse(tk.until)) {
      // §935 (רמי 20.12): העיצוב החדש של מסך ההשקה, באותם תאריכים. כתובת אחרת ב-takeover מוצגת כמו שהיא
      cfg = { enabled: true, urls: [tk.url.replace(/yl-launch-2\.png$/, 'yl-launch-3.jpg')], until: tk.until, base: cfg };
    }
    var before = readSent();                                      // §1027 הרשימה שהאפליקציה עבדה איתה בפתיחה הזאת
    cfg.at = now; ls(LS_CFG, JSON.stringify(cfg));
    // §559 — בבנייה עם תמונה נייטיב: אותה רשימה עוברת לאפליקציה, שמורידה את התמונות לפתיחה הבאה
    // §898 - בהחלפת רשימה (למשל מסך ההשקה, או החזרה לשוורים) האפליקציה מוחקת מיד את התמונות הישנות ומורידה את החדשות ברקע.
    // אם נפתחה שוב לפני שהחדשה ירדה - לא הייתה תמונה בכלל (המסך הצהוב הישן של האייפון). לכן התמונה שמוצגת עכשיו
    // נשארת ברשימה עד הפתיחה שבה האפליקציה כבר מציגה תמונה מהרשימה החדשה - אף פעם לא מסך ריק
    if (nativeMode) natCur().then(function (u) {
      var list = cfg.urls.slice();
      if (u && cfg.enabled && list.length && list.indexOf(u) < 0) {
        // §1027 - המונה של האפליקציה ממשיך מהרשימה הישנה, והתמונה הישנה יכלה לצאת גם בפתיחה הבאה. שמים אותה במקום שהמונה לא מצביע עליו
        if (ss(SS_NIDX) === null) ss(SS_NIDX, String((before.indexOf(u) + 1) % (before.length || 1)));
        if ((+ss(SS_NIDX) || 0) % (list.length + 1) === list.length) list.unshift(u); else list.push(u);
        // §1038 (רמי: "לפעמים מופיע השור הצהוב הישן") - [חדשה, ישנה] והאפליקציה מחליפה ביניהן בכל פתיחה. בלי קליטה הרשימה לא
        // מתעדכנת, ולכן הישנה חזרה כל פתיחה שנייה. אחרי שהחדשה ירדה, הישנה עוברת למקום הכי רחוק מהמונה: 23 פתיחות לפניה, והיא רק גיבוי.
        // (לא מיד: האפליקציה באייפון מורידה כל כתובת ברשימה, וכפילויות היו מורידות את אותה תמונה שוב ושוב)
        var L = 24, back = ((+ss(SS_NIDX) || 0) % L + L - 1) % L, wide = [];
        for (var w = 0; w < L; w++) wide.push(w === back ? u : cfg.urls[w % cfg.urls.length]);
        var im = new Image();
        im.onload = function () { setTimeout(function () { ls(LS_SENT, JSON.stringify(wide)); natQuiet('setList', { enabled: true, urls: wide }); }, 10000); };
        im.src = cfg.urls[0];
      }
      ls(LS_SENT, JSON.stringify(list));
      nat('setList', { enabled: cfg.enabled, urls: list });
    });
    var list = readCfg();
    if (!list.length) return;
    // נקודת ההתחלה האקראית נקבעת כבר כאן, כדי שהתמונה שנטענת מראש היא זו שתוצג בפתיחה הבאה
    if (ls(LS_IDX) === null) ls(LS_IDX, String(Math.floor(Math.random() * list.length)));
    preload(list[(+ls(LS_IDX) || 0) % list.length]);
  };

  window.yzSplashPhotoInApp = inApp;   // הדפים קוראים את settings/splashScreen רק כשזה true
  window.yzSplashPhotoDone = function () {};
  if (inApp && !preview) dress(known());   // §936
  if (nativeMode && !preview) { runNative(); return; }
  if (!preview && (!inApp || ss(SS_DONE) === '1')) { unboot(); return; }

  // §1038 (רמי: "בלי 3 שניות כחול ובלי כלום") - גרסה ישנה של האפליקציה והרשימה השמורה ישנה: ישר התמונה של היום (LATEST).
  // הרשימה מתעדכנת ברקע לפתיחה הבאה, ושום דבר לא מתחלף על המסך
  if (!preview && ss(SS_PICK) === null && outdated() && !off()) { ss(SS_PICK, LATEST); fresh(); }
  runWeb();
  function runWeb() {

  var pick = preview || ss(SS_PICK);
  if (pick === null) {
    // פתיחה חדשה של האפליקציה - הבאה בתור
    var list = readCfg();
    pick = '';
    if (list.length) {
      // נקודת התחלה אקראית לכל מכשיר (פעם אחת) - לא כולם מתחילים מתמונה 1; משם לפי הסדר, בלי חזרות
      if (ls(LS_IDX) === null) ls(LS_IDX, String(Math.floor(Math.random() * list.length)));
      var i = (+ls(LS_IDX) || 0) % list.length;
      pick = list[i];
      ls(LS_IDX, String((i + 1) % list.length));
    }
    ss(SS_PICK, pick);
  }
  if (!pick) { ss(SS_DONE, '1'); unboot(); pageOff(); return; }
  if (!preview) dress(pick);

  // ── השכבה ──
  // visibility:visible - דורס את visibility:hidden של body ב-lp-checking/hb-checking (כמו .lp-splash)
  var el = document.createElement('div');
  el.id = 'yzSplashPhoto';
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;inset:0;z-index:1000000;visibility:visible;background:' + (preview ? BG : backdrop(pick)) +
    ';transition:opacity .35s ease;pointer-events:auto';
  var img = document.createElement('img');
  img.alt = '';
  img.style.cssText = IMG_CSS + ';opacity:0;transition:opacity .25s ease';
  el.appendChild(img);
  (document.body || document.documentElement).appendChild(el);
  if (preview) {
    el.onclick = function () { location.reload(); };
    img.onload = function () { img.style.opacity = '1'; };
    img.src = pick;
    return;
  }
  pageOn(el, pick);

  // §557ב (רמי: "אני לא רוצה שזה יקרה בכלל") - דף-מעבר (index, ו-welcome כשבדרך ל-home) לא מציג את התמונה:
  // השכבה נשארת לבנה והתמונה רק נטענת ברקע. היא מופיעה פעם אחת, בדף האחרון, וממשיכה בו עד הסוף -
  // כך אין מעבר-דף באמצע התמונה ואין מה שיקפוץ. הדף מסמן window.YZ_SPLASH_HOLD = true לפני הסקריפט.
  var hold = window.YZ_SPLASH_HOLD === true;
  var shownAt = +ss(SS_T0) || 0, ready = false, gone = false;
  // §557 (רמי, סרטון 19.10: "קפיצה אחת") - במעבר index → welcome → home כל דף בונה את השכבה מחדש, והתמונה
  // מצוירת רק אחרי שהיא נטענת ומפוענחת שוב → ~0.3 שנ' לבן באמצע. התיקון: בדף הראשון שומרים עותק זעיר של
  // התמונה (sessionStorage), ובדפים הבאים הוא רקע השכבה מהציור הראשון - במקום לבן; התמונה החדה מכסה אותו.
  var SS_THUMB = 'yz_splash_thumb';
  function saveThumb() {
    try {
      var w = 72, h = Math.round(w * img.naturalHeight / img.naturalWidth);
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      ss(SS_THUMB, c.toDataURL('image/jpeg', 0.7));
    } catch (e) {}   // תמונה מדומיין אחר (canvas נגוע) - בלי עותק, כמו קודם
  }
  if (shownAt) {
    var thumb = ss(SS_THUMB);
    if (thumb && !previews().some(function (x) { return x.url === pick; })) el.style.background = backdrop(pick).replace(/ (#\w+)$/, ', url("' + thumb + '") center / cover no-repeat $1');
    img.decoding = 'sync';                   // אם התמונה כבר בזיכרון - לצייר אותה כבר בציור הראשון
  }
  function show() {
    if (hold || gone || ready && !shownAt) return;   // הדף כבר מוכן והתמונה עוד לא הופיעה - לא מציגים לרגע
    if (!shownAt) {
      shownAt = Date.now(); ss(SS_T0, String(shownAt)); img.style.transition = 'opacity .25s ease';
      saveThumb(); savePreview(pick, img);
    }
    else img.style.transition = 'none';      // ממשיכים מהדף הקודם - מיד, בלי עמעום שני
    img.style.opacity = '1';
  }
  img.onload = show;
  img.src = pick;
  if (img.complete && img.naturalWidth) show();

  function hide() {
    if (gone) return;
    gone = true;
    ss(SS_DONE, '1');
    if (shownAt) ss(SS_SEEN, '1');
    unboot();
    note(''); pageOff();
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    if (owned) { if (el.parentNode) el.parentNode.removeChild(el); }   // §1038: חיתוך נקי
    else setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 400);
    var next = readCfg();
    if (next.length) preload(next[(+ls(LS_IDX) || 0) % next.length]);
  }
  window.yzSplashPhotoDone = function () {
    if (gone) return;
    ready = true;
    if (!shownAt) { hide(); return; }
    var left = MIN_MS - (Date.now() - shownAt);
    if (left > 0) setTimeout(hide, left); else hide();
  };
  // רשת ביטחון - לעולם לא נשארים תקועים על התמונה
  if (window.YZ_SPLASH_STAY !== true && !owned) setTimeout(hide, MAX_MS);
  }
})();
