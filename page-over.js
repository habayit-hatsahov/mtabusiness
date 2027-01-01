// ══ §1019 - דף שנפתח כשכבה מעל דף הבית, כמו מסך הליגה (רמי: "יש מסך לבן קטן בין לבין, גם שחוזרים למסך הבית...
// צריך שהכל יהיה זהה לתצורה של מסך הליגה") ══
// במעבר בין שני דפים האייפון סוגר דף אחד וטוען אחר, והלבן הוא הרגע שביניהם. כאן דף הבית לא נסגר: podcasts.html נטען
// בתוך מסגרת מעליו, ולכן הכניסה והחזרה מיידיות ודף הבית נשאר בדיוק איפה שהיה. באפליקציה בלבד; בדפדפן קישור רגיל.
//   • חימום: כשהבאנר על המסך (או התפריט נפתח) הדף נטען מוסתר, ומושך נתונים ומודד רק כשנפתח באמת (shown).
//   • בחזרה הדף נשאר מוסתר לפעם הבאה, ושיר ביוטיוב נעצר (yzPageApi.hide).
//   • §1022 - פרק שמנגן: המסגרת לא נסגרת אלא מתכווצת לנגן הקטן ונשארת מעל דף הבית (fit), כך שהסרטון ממשיך בלי הפסקה
//     וגלוי כל הזמן (כללי יוטיוב: לפחות 200x200). גוררים אותו (drag), חוזרים ל-FM (grow), וסגירה מעלימה אותו.
//   • בתוך המסגרת אין Capacitor (iOS: הגשר רק בדף הראשי; Android: פקודות ממסגרת נדחות) - host() נותן לה את של הדף הזה,
//     ומסך-בתוך-מסך שלה נרשם אצלה ולא בהיסטוריה של דף הבית.
//   • לא עלה תוך 8 שנ' - ניווט רגיל, כמו קודם.
// דף נוסף: מוסיפים ל-PAGES, ובדף עצמו yzIn (הסקריפט הראשון ב-head), yzPageApi {back, show, hide} ו-yzIn.leave ביציאה.
(function () {
  'use strict';
  if (window.top !== window || !(window.Capacitor || /YellowZoneApp/i.test(navigator.userAgent || ''))) return;
  var PAGES = { 'podcasts.html': 'Yellow FM' }, root = document.documentElement, L = {}, cur = null;

  var css = document.createElement('style');
  css.textContent = '.yz-pg{position:fixed;inset:0;z-index:6000;background:#F6F6F2;visibility:hidden;pointer-events:none}.yz-pg.on{visibility:visible;pointer-events:auto}' +
    '.yz-pg iframe{position:absolute;inset:0;width:100%;height:100%;border:0;opacity:0}.yz-pg.rdy iframe{opacity:1}.yz-pg.rdy .yz-pg-top{display:none}' +
    '.yz-pg-top{display:flex;align-items:center;min-height:57px;padding:7px 16px;box-sizing:border-box;background:#fff;border-bottom:3px solid #FFD400;box-shadow:0 3px 0 0 #0A2A66}' +
    '.yz-pg-top button{width:44px;height:44px;border:0;padding:0;border-radius:12px;background:#F2F2EC;color:#0A2A66;display:grid;place-items:center}.yz-pg-top img{height:30px;margin-inline-start:auto;display:block}' +
    '.yz-pg.flt{visibility:visible;pointer-events:auto;z-index:10200;inset:auto;background:none}.yz-pg.flt.v{left:10px;bottom:calc(10px + env(safe-area-inset-bottom));width:216px;border-radius:18px;overflow:hidden;box-shadow:0 8px 26px rgba(7,27,68,.45)}' +
    '.yz-pg.flt.a{left:50%;margin-left:calc(min(460px,100vw)/-2);bottom:env(safe-area-inset-bottom);width:min(460px,100vw)}.yz-pg.flt iframe{background:transparent}' +
    'html.yz-pg-on{overflow:hidden;background:#F6F6F2}html.yz-pg-on body{visibility:hidden}';
  document.head.appendChild(css);

  function make(page) {
    if (L[page]) return L[page];
    var el = document.createElement('div'), f = document.createElement('iframe'), p = L[page] = { page: page, el: el, f: f, rdy: false, off: [] };
    p.shown = new Promise(function (ok) { p.first = ok; });
    el.className = 'yz-pg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', PAGES[page]);
    el.innerHTML = '<div class="yz-pg-top"><button type="button" aria-label="חזרה"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></button><img src="images/yellowzone-logo-horizontal.png" alt="Yellow Zone"></div>';
    el.querySelector('button').onclick = close;
    f.title = PAGES[page]; f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write; web-share'; f.allowFullscreen = true;
    f.src = page; el.appendChild(f); document.body.appendChild(el);
    return p;
  }
  function drop(p) { p.off.forEach(function (h) { try { Promise.resolve(h).then(function (x) { if (x && x.remove) x.remove(); }).catch(function () {}); } catch (e) {} }); p.el.remove(); if (L[p.page] === p) delete L[p.page]; }
  function api(p) { try { return p.f.contentWindow.yzPageApi || null; } catch (e) { return null; } }

  function open(page) {
    if (cur) return;
    var p = cur = make(page);
    if (document.getElementById('menuOverlay') && window.closeMenu) window.closeMenu();
    fit(p, null);
    if (p.seen && api(p)) api(p).show();
    p.seen = true; p.el.classList.add('on'); root.classList.add('yz-pg-on'); p.first();
    if (!p.rdy) p.t = setTimeout(function () { if (cur === p && !p.rdy) go(page); }, 8000);
  }
  function close() {
    var p = cur; if (!p) return;
    cur = null; clearTimeout(p.t);
    p.el.classList.remove('on'); root.classList.remove('yz-pg-on');
    if (!p.rdy) return drop(p);                        // חזרו לפני שעלה: מתחילים נקי בפעם הבאה
    try { api(p).hide(); } catch (e) { drop(p); }
  }
  // הנגן הקטן: k = 'v' סרטון / 'a' קול / null לא מוצג. h = הגובה שלו בתוך המסגרת
  function fit(p, k, h) {
    var s = p.el.style, c = p.el.classList;
    if (!k || cur === p) { c.remove('flt', 'v', 'a'); s.cssText = ''; p.flt = p.at = null; return; }
    if (p.flt !== k) { s.cssText = ''; p.at = null; }
    p.flt = k; c.add('flt', k); c.remove(k === 'v' ? 'a' : 'v');
    if (h) s.height = (k === 'v' ? h : h + 26) + 'px';
    if (p.at) put(p, p.at.x, p.at.y);
  }
  function put(p, x, y) {   // תמיד כולו על המסך
    var w = p.el.offsetWidth, h = p.el.offsetHeight, s = p.el.style;
    x = p.flt === 'a' ? (innerWidth - w) / 2 : Math.max(8, Math.min(innerWidth - w - 8, x)); y = Math.max(66, Math.min(innerHeight - h - (p.flt === 'a' ? 0 : 10), y));
    p.at = { x: x, y: y }; s.left = x + 'px'; s.top = y + 'px'; s.bottom = 'auto'; s.marginLeft = '0';
  }
  window.addEventListener('resize', function () { for (var k in L) if (L[k].flt && L[k].at) put(L[k], L[k].at.x, L[k].at.y); });
  function go(u) { if (window.yzNav) window.yzNav(u); else location.href = u; }

  // נקרא מהסקריפט הראשון של הדף שבמסגרת. מחזיר null לכל דף אחר שנפתח במסגרת (הדף מתנהג אז כרגיל)
  function host(w) {
    var p = null; for (var k in L) if (L[k].f.contentWindow === w) p = L[k];
    if (!p) return null;
    var C = window.Capacitor;
    if (C) {
      var P = new Proxy(C, { get: function (t, k) {
        if (k === 'nativePromise') return function (a, m, o) {   // מוסתר: לא שואלים את הנגן פעמיים בשנייה
          return cur !== p && !p.flt && a === 'YZAudio' && m === 'state' ? Promise.reject(new Error('hidden')) : t.nativePromise(a, m, o);
        };
        if (k === 'addListener') return function () { var h = t.addListener.apply(t, arguments); p.off.push(h); return h; };
        var v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      } });
      try { w.Capacitor = P; } catch (e) {} if (w.Capacitor !== P) try { Object.defineProperty(w, 'Capacitor', { value: P, configurable: true }); } catch (e) {}
    }
    var st = [null], H = w.history, copy = function (s) { return s == null ? null : JSON.parse(JSON.stringify(s)); };
    var pop = function () { if (st.length < 2) return; st.pop(); w.setTimeout(function () { w.dispatchEvent(new w.PopStateEvent('popstate', { state: st[st.length - 1] })); }, 0); };
    H.pushState = function (s) { st.push(copy(s)); };
    H.replaceState = function (s) { st[st.length - 1] = copy(s); };
    H.back = pop;
    Object.defineProperty(H, 'state', { configurable: true, get: function () { return st[st.length - 1]; } });
    return {
      shown: p.shown,
      ready: function () { w.setTimeout(function () { p.rdy = true; clearTimeout(p.t); p.el.classList.add('rdy'); }, 0); },
      seen: function () { return cur === p || !!p.flt; },
      fit: function (k, h) { fit(p, k, h); },
      grow: function () { open(p.page); },
      drag: function (dx, dy) { if (dx === undefined) { var b = p.el.getBoundingClientRect(); p.d0 = { x: b.left, y: b.top }; } else put(p, p.d0.x + dx, p.d0.y + dy); },
      top: function () { st.length = 1; st[0] = null; },   // חזרה למסך הראשון של הדף
      leave: function (u) {
        if (/^home\.html$/.test(u)) return close();
        if (u === 'home.html?howto=1' && window.sOpenHowtoGeneral) { close(); return window.sOpenHowtoGeneral(); }
        if (/^home\.html\?/.test(u) && window.yzOpenTarget) { close(); return window.yzOpenTarget('/' + u); }   // הליגה, המפה, הקרוסלה: נפתחים במקום
        go(u);
      }
    };
  }
  window.yzPage = { host: host, open: open, close: close, warm: warm };   // warm - גם fm-launch.js (§1086)

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'), h = a && a.getAttribute('href');
    if (!h || !PAGES[h] || e.defaultPrevented) return;
    e.preventDefault(); open(h);
  }, true);
  // כפתור "חזור" של אנדרואיד: קודם מסך פנימי, ואז סגירה
  (window.yzBackHooks = window.yzBackHooks || []).push(function () {
    if (!cur) return false;
    try { if (cur.rdy) { api(cur).back(); return true; } } catch (e) {}
    close(); return true;
  });

  // §1020 - מסך הפתיחה עוד מוצג: מחכים שיירד, כדי לא להאט את הפתיחה של האפליקציה
  function warm() {
    var sp = document.getElementById('hbSplash');
    if (document.getElementById('yzSplashPhoto') || (sp && sp.classList.contains('show'))) return void setTimeout(warm, 700);
    if (document.hidden || navigator.onLine === false) return; make('podcasts.html');
  }
  function watch() {
    var b = document.getElementById('podBanner'), m = document.getElementById('menuPodItem'), t = 0;
    if (!b || !window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (E) {
      clearTimeout(t);
      if (E[E.length - 1].isIntersecting && b.classList.contains('open')) t = setTimeout(function () { io.disconnect(); warm(); }, 400);
    }, { rootMargin: '200px 0px' });
    io.observe(b);
    var o = document.getElementById('menuOverlay');
    if (o && m) new MutationObserver(function (x, me) { if (o.classList.contains('open') && m.style.display !== 'none') { me.disconnect(); warm(); } }).observe(o, { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'complete') watch(); else window.addEventListener('load', watch);
})();
