// ══ §1005 — שומר על טופסי ההרשמה: רושם תקלות שאף אחד לא רואה ═════════════════════════════════
// שגיאת קוד בטופס, או טופס שלא סיים להיטען, לא נרשמו בשום מקום. כאן הן נרשמות כ-formStep
// (jsErr:… / moduleDead), והשרת מתריע למנהל (worker/src/regalerts.js).
// ⚠️ ראשון ב-<head>, לפני כל קובץ אחר - אחרת שגיאה בקובץ שלפניו לא נתפסת.
// הטופס קורא ל-YZRegWatch.start(log) כשהקוד שלו סיים להיטען.
(function () {
  'use strict';
  if (window.YZRegWatch) return;
  var DEAD_MS = 25000, MAX = 3;
  var log = null, waiting = [], seen = {}, count = 0;
  // רעש שלא קשור אלינו: רשת, ביטול, תוספי דפדפן, קוד של אתר אחר
  var NOISE = /Script error|ResizeObserver|AbortError|aborted|Failed to fetch|Load failed|NetworkError|network|offline|timeout|QuotaExceeded|dynamically imported/i;

  function note(message, file, line) {
    try {
      message = String(message || '');
      if (!message || NOISE.test(message)) return;
      if (file && String(file).indexOf(location.origin) !== 0) return;
      var where = file ? String(file).split('/').pop().split('?')[0].replace(/\.(js|html)$/, '') + '.' + (line || 0) : '';
      var ch = ('jsErr:' + where + ':' + message.replace(/^Uncaught\s+/, '').replace(/[^\w.-]+/g, '_')).slice(0, 50);
      if (seen[ch] || count >= MAX) return;
      seen[ch] = 1; count++;
      if (log) log(ch); else waiting.push(ch);
    } catch (e) {}
  }
  window.addEventListener('error', function (e) { if (e && e.message) note(e.message, e.filename, e.lineno); });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    if (!r || r.code) return;            // שגיאת Firebase / תוסף: מטופלת ונרשמת במקום שלה
    var m = String(r.stack || '').match(/(https?:\/\/[^\s)]+?):(\d+):\d+/);
    if (m) note(r.message, m[1], m[2]);
  });

  // הקוד של הטופס לא התחיל: אין דרך לרשום דרכו, ולכן ישר לשרת
  function dead() {
    if (log) return;
    if (document.visibilityState === 'hidden') { setTimeout(dead, DEAD_MS); return; }
    if (['yellowzone.co.il', 'www.yellowzone.co.il'].indexOf(location.hostname) < 0) return;
    try {
      var sid = sessionStorage.getItem('hb_session_id') || 'hb_' + Date.now().toString(36);
      var form = /business/.test(location.pathname) ? 'bizForm' : 'fanRegister';
      ['moduleDead'].concat(waiting).forEach(function (ch) {
        fetch('https://api.yellowzone.co.il/event', {
          method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'formStep', sessionId: sid, device: window.innerWidth <= 700 ? 'mobile' : 'desktop', path: location.pathname, blockId: form, channel: ch }),
        }).catch(function () {});
      });
      waiting = [];
    } catch (e) {}
  }
  setTimeout(dead, DEAD_MS);

  window.YZRegWatch = {
    start: function (fn) { log = fn; waiting.splice(0).forEach(function (ch) { fn(ch); }); },
  };
})();
