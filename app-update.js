// ══ §959 - "יש גרסה חדשה" למי שהאפליקציה שלו לא מעודכנת ══
// הזיהוי: כל גרסה מוסיפה תווית ל-User-Agent (app/capacitor.config.json). מי שבאפליקציה ובלי תווית הגרסה האחרונה = לא עדכן.
// ⚠️ בגרסה חדשה בחנות: להוסיף תווית חדשה ב-capacitor.config ולעדכן את LATEST - רק אחרי שהגרסה זמינה ל-100% בשתי החנויות.
(function () {
  'use strict';
  var LATEST = { ios: 'YZAudio/1', android: 'YZAudio/1' };   // iOS 1.0.3 · אנדרואיד 1.5
  var STORE = { ios: 'https://apps.apple.com/il/app/yellow-zone/id6815345699', android: 'https://play.google.com/store/apps/details?id=il.co.yellowzone.app' };
  var ua = navigator.userAgent || '', os = /iPhone|iPad|iPod|Macintosh/i.test(ua) ? 'ios' : 'android';
  var old = /YellowZoneApp/i.test(ua) && ua.indexOf(LATEST[os]) === -1;
  var ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-4.5-4L12 15.5 16.5 11M5 20h14"/></svg>';
  var CSS = '.yz-upd{display:flex;align-items:center;gap:11px;background:#FFF8CC;border:1px solid #F3E27A;border-radius:14px;padding:11px 12px;color:#0A2A66;font-size:14px;line-height:1.4;text-align:right}' +
    '.yz-upd>i{flex:none;width:40px;height:40px;border-radius:50%;background:#FFD400;display:grid;place-items:center}.yz-upd>div{flex:1;min-width:0}.yz-upd b{display:block;font-size:15px;font-weight:800}' +
    '.yz-upd>a{flex:none;display:flex;align-items:center;min-height:44px;padding:0 16px;border-radius:11px;background:#0A2A66;color:#fff;font-weight:700;font-size:14.5px;text-decoration:none}';
  var TXT = {
    pod: 'רוצים להאזין גם כשהמסך נעול? עדכנו את האפליקציה.',
    area: '<b>יש גרסה חדשה לאפליקציה</b>הגרסה שמותקנת אצלכם לא הכי מעודכנת.'
  };
  function html(kind) {
    if (!old) return '';
    if (!document.getElementById('yzUpdCss')) { var s = document.createElement('style'); s.id = 'yzUpdCss'; s.textContent = CSS; document.head.appendChild(s); }
    return '<div class="yz-upd"><i>' + ICON + '</i><div>' + TXT[kind] + '</div><a href="' + STORE[os] + '" target="_blank" rel="noopener">לעדכון</a></div>';
  }
  window.YZUpdate = { old: old, html: html, css: CSS };
  function fill() { [].forEach.call(document.querySelectorAll('[data-yz-update]'), function (el) { el.innerHTML = html(el.getAttribute('data-yz-update')); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();
})();
