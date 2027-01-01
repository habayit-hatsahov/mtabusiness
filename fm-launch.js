// ══ §1086 - חלון ההשקה של Yellow FM (רמי, 1.1: "באנר קופץ לכל אחד שנכנס לאפליקציה"; העיצוב אושר בדמו) ══
// מתי: רק כש-window.YZ_FM_POP (fm-config.js: 14 יום מתאריך ההשקה). עד אז הקובץ לא עושה כלום.
// למי: כל מי שמחובר, באפליקציה, פעם אחת (yz_fm_pop_<חבר>, נשמר במכשיר). לא לאורח, ולא למי שכבר נכנס ל-Yellow FM.
// איפה: מעל דף הבית, אחרי שתמונת הפתיחה ירדה. לא בכניסה מהתראה או מקישור (_yzLinkEntry), ולא כשמשהו אחר כבר פתוח -
//   אז הוא מחכה לכניסה הבאה ולא נחשב שראו אותו.
// תצוגה למנהל (§1090): /go?wk=fmpop פותח את האפליקציה ומציג את החלון, גם כשההשקה כבויה. רק למי שרשומת החבר שלו אומרת מנהל
//   (_hbIsAdmin); כל אחד אחר מקבל את דף הבית הרגיל. לא נמדד ולא נחשב שראו. כל לחיצה על הקישור מציגה שוב.
// מדידה: אירוע 'section' עם blockId 'fmPopup', channel = shown / listen / close. מוצג במרכז הנתונים (admin-engage.js, find).
(function () {
  'use strict';
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var prev = /[?&]wk=fmpop(&|$)/i.test(location.search);
  if (!(window.YZ_FM_POP || prev) || window.top !== window || !(local || window.Capacitor || /YellowZoneApp/i.test(navigator.userAgent || ''))) return;
  var me = ''; try { me = localStorage.getItem('hb_memberId') || ''; } catch (e) {}
  if (!me || (/^demo_/.test(me) && !local)) return;
  var KEY = 'yz_fm_pop_' + me, AWAY = 30 * 60e3, ov = null, t = 0, left = 0, at = 0, lock = '';

  function seen() { if (prev) return prev === 'done'; try { return !!localStorage.getItem(KEY); } catch (e) { return true; } }   // אין זיכרון במכשיר = לא מציגים, אחרת יחזור בכל כניסה
  function mark(on) { if (prev) return; try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) {} }
  function log(ch) { if (prev) return; try { if (window.logEvent) window.logEvent('section', { blockId: 'fmPopup', channel: ch }); } catch (e) {} }
  function linked() { return !prev && window._yzLinkEntry; }
  function link() { return document.querySelector('#podBanner.open.fm a[href="podcasts.html"]'); }
  function splash() {
    var s = document.getElementById('hbSplash');
    return !window._hbSplashReady || !!document.getElementById('yzSplashPhoto') || !!(s && s.classList.contains('show'));
  }
  // משהו כבר פתוח מעל דף הבית? מה שבאמצע המסך יושב בתוך שכבה קבועה
  function covered() {
    if (document.querySelector('html.yz-pg-on, html.wk-deep-wait, .pok-ov')) return true;
    for (var el = document.elementFromPoint(innerWidth / 2, innerHeight / 2); el && el !== document.body; el = el.parentElement) if (getComputedStyle(el).position === 'fixed') return true;
    return false;
  }

  function start(wait) {
    clearTimeout(t); if (ov || seen()) return;
    left = 20;                                    // עד 20 ניסיונות אחרי שתמונת הפתיחה ירדה, ואז בכניסה הבאה
    t = setTimeout(tick, wait);
  }
  function tick() {
    if (ov || seen() || linked()) return;
    if (document.hidden) return;                  // חוזרים: visibilitychange
    if (splash()) { t = setTimeout(tick, 300); return; }
    if (!link() || (prev && window._hbIsAdmin !== true)) {   // מנהל: עד שרשומת החבר נקראת
      if (left-- > 0) t = setTimeout(tick, 500); return; }
    var im = new Image(), go = function () { clearTimeout(t); if (!ov && !seen() && !document.hidden && !linked() && !covered()) show(); };
    im.onload = im.onerror = function () { im.onload = im.onerror = null; clearTimeout(t); t = setTimeout(go, 500); };
    t = setTimeout(im.onload, 4000);
    im.src = 'images/podcasts/bull-studio.webp';
  }

  var CSS = '.yzl{position:fixed;inset:0;z-index:5900;display:grid;place-items:center;overflow-y:auto;overscroll-behavior:contain;padding:calc(20px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom));background:rgba(5,18,48,.66);font-family:Rubik,sans-serif;animation:yzlF .22s both;-webkit-tap-highlight-color:transparent}' +
    '.yzl.bye{opacity:0;transition:opacity .18s}.yzl *{box-sizing:border-box;margin:0}' +
    '.yzl-c{position:relative;width:100%;max-width:330px;border-radius:26px;overflow:hidden;background:#0A2A66;color:#fff;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.45);animation:yzlR .34s cubic-bezier(.2,.9,.3,1.15) both}' +
    '.yzl-p{height:min(246px,36vh);background:#FDC507 url(images/podcasts/bull-studio.webp) 47% 0/auto 118% no-repeat;border-bottom:5px solid #FFD400}' +
    '.yzl-n{position:absolute;top:14px;right:14px;background:#0A2A66;color:#FFD400;font-weight:800;font-size:15px;line-height:1.4;border-radius:99px;padding:5px 15px}' +
    '.yzl button{font:inherit;border:0;cursor:pointer;padding:0}.yzl button:focus-visible{outline:3px solid #fff;outline-offset:-5px}' +
    '.yzl .yzl-x{position:absolute;top:8px;left:8px;width:44px;height:44px;display:grid;place-items:center;background:none}.yzl-x span{width:36px;height:36px;border-radius:50%;background:#fff;color:#0A2A66;display:grid;place-items:center;box-shadow:0 2px 8px rgba(10,42,102,.3)}' +
    '.yzl-t{padding:18px 20px 20px}.yzl h2{display:flex;justify-content:center;align-items:center;gap:10px;font-size:34px;font-weight:900;line-height:1.1;letter-spacing:-.01em;color:#fff;white-space:nowrap}' +
    '.yzl strong{display:block;color:#FFD400;font-size:20px;font-weight:700;line-height:1.4;margin-top:4px}.yzl p{font-size:16px;line-height:1.4;margin:10px auto 0;max-width:260px;text-wrap:balance}' +
    '.yzl .yzl-g{display:block;width:100%;min-height:54px;border-radius:16px;background:#FFD400;color:#0A2A66;font-size:19px;font-weight:800;margin-top:18px}.yzl .yzl-g:focus-visible{outline-color:#0A2A66}.yzl-g:active{transform:scale(.98)}' +
    '@keyframes yzlF{from{opacity:0}}@keyframes yzlR{from{opacity:0;transform:translateY(26px) scale(.96)}}@media(prefers-reduced-motion:reduce){.yzl,.yzl-c{animation:none}}';
  // cassette-navy.svg בצהוב
  var TAPE = '<svg width="45" height="32" viewBox="0 0 48 34" aria-hidden="true"><mask id="yzlM"><rect width="48" height="34" fill="#fff"/><rect x="7" y="7" width="34" height="14" rx="7" fill="#000"/><g fill="#fff"><circle cx="14.4" cy="14" r="5"/><circle cx="33.6" cy="14" r="5"/><rect x="21.5" y="10.5" width="5" height="7" rx="1"/></g><circle cx="14.4" cy="14" r="1.9" fill="#000"/><circle cx="33.6" cy="14" r="1.9" fill="#000"/><path d="M11 34 14.2 25.6h19.6L37 34" fill="none" stroke="#000" stroke-width="2" stroke-linejoin="round"/></mask><rect x="1" y="1" width="46" height="32" rx="5" fill="#FFD400" mask="url(#yzlM)"/></svg>';

  function show() {
    if (!document.getElementById('yzlCss')) { var s = document.createElement('style'); s.id = 'yzlCss'; s.textContent = CSS; document.head.appendChild(s); }
    ov = document.createElement('div'); ov.className = 'yzl';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'yzlT');
    ov.innerHTML = '<div class="yzl-c"><div class="yzl-p"></div><span class="yzl-n">חדש</span>' +
      '<div class="yzl-t"><h2 id="yzlT">' + TAPE + 'Yellow FM</h2><strong>הקול של מכבי</strong><p>פודקאסטים, שירי אליפות, דיסקים של היציע ועוד</p><button type="button" class="yzl-g">לכניסה</button></div>' +
      '<button type="button" class="yzl-x" aria-label="סגירה"><span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg></span></button></div>';
    ov.addEventListener('click', function (e) {
      if (e.target.closest('.yzl-g')) { var a = link(); log('listen'); if (a) a.click(); hide(true); }   // אותה כניסה כמו הבאנר: page-over.js פותח כשכבה, תמיד על הפודקאסטים (§1092)
      else if (e.target === ov || e.target.closest('.yzl-x')) { log('close'); hide(); }
    });
    lock = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(ov); at = Date.now(); mark(true); log('shown'); if (prev) prev = 'done';
    ov.querySelector('.yzl-g').focus({ preventScroll: true, focusVisible: false });
    if (window.yzPage && window.yzPage.warm) window.yzPage.warm();   // Yellow FM נטען מאחור, כדי ש"לכניסה" ייפתח מיד
  }
  function hide(now) {
    var el = ov; if (!el) return; ov = null;
    document.documentElement.style.overflow = lock;
    if (now) return el.remove();
    el.classList.add('bye'); el.style.pointerEvents = 'none'; setTimeout(function () { el.remove(); }, 180);
  }

  // app-links.js: נפתחו קישור או התראה. אם החלון עלה ממש עכשיו ועוד לא הספיקו לראות אותו - הוא יחזור בכניסה הבאה
  window.yzFmPopLink = function () { if (!ov) return; if (Date.now() - at < 2000) mark(false); hide(true); };
  (window.yzBackHooks = window.yzBackHooks || []).push(function () { if (!ov) return false; log('close'); hide(); return true; });   // "חזור" באנדרואיד
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov) { log('close'); hide(); } });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a[href="podcasts.html"]')) mark(true); }, true);
  // האפליקציה נשארה פתוחה ברקע: חזרה אחרי חצי שעה = כניסה חדשה. 1.5 שנ', כדי שלחיצה על התראה תספיק להגיע לפני החלון
  var away = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { away = Date.now(); return; }
    if (Date.now() - away > AWAY) window._yzLinkEntry = 0;
    start(1500);
  });
  start(300);
})();
