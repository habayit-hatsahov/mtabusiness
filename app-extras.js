// ══ §999 - תוספות של האפליקציה באייפון (iOS 1.0.4 ומעלה): רטט, מספר על האייקון ובקשת דירוג ══
// הצד השני: app/ios/App/App/YZExtras.swift. בדפדפן, באנדרואיד ובגרסה ישנה הכול כאן לא עושה כלום.
// tap() = נגיעה קלה · ok() = הצליח · badge(n) = מספר על האייקון · good() = רגע טוב, אפשר לבקש דירוג
(function () {
  'use strict';
  var on = /YZExtras\/1/.test(navigator.userAgent || '');
  var KEY = 'yz_review', DAY = 864e5, WAIT = 120 * DAY, MIN_DAYS = 3;
  function call(name, args) {
    try { var c = window.Capacitor; if (on && c && typeof c.nativePromise === 'function') c.nativePromise('YZExtras', name, args || {}).catch(function () {}); } catch (e) {}
  }
  function mem() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(m) { try { localStorage.setItem(KEY, JSON.stringify(m)); return true; } catch (e) { return false; } }
  // בכמה ימים שונים נכנסו - סופרים רק עד הסף
  if (on) { var m0 = mem(), d = new Date().toDateString(); if (m0.day !== d && (m0.days || 0) < MIN_DAYS) { m0.day = d; m0.days = (m0.days || 0) + 1; save(m0); } }
  window.YZFeel = {
    on: on,
    tap: function () { call('haptic', { kind: 'tap' }); },
    ok: function () { call('haptic', { kind: 'ok' }); },
    badge: function (n) { call('badge', { n: Math.max(0, n | 0) }); },
    // ⚠️ לא לקרוא מכפתור "דרגו אותנו": אפל לא תמיד מציגה את החלון, וכפתור כזה נראה שבור
    good: function (delay) {
      var m = mem();
      if (!on || (m.days || 0) < MIN_DAYS || Date.now() - (m.at || 0) < WAIT) return;
      setTimeout(function () {
        if (document.visibilityState !== 'visible') return;
        var x = mem(); if (Date.now() - (x.at || 0) < WAIT) return;
        x.at = Date.now(); if (save(x)) call('review');
      }, delay || 1200);
    }
  };
  // יצאו מהחשבון - לא נשאר מספר של מישהו אחר
  try { if (on && !localStorage.getItem('hb_memberId')) window.YZFeel.badge(0); } catch (e) {}
})();
