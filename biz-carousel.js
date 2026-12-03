// ══ §816י — "ההטבה הבלעדית שלך / הסיפור שלך בדף הבית": התוצאות בקרוסלה לבעל העסק ═══════════════════════
// רמי (29.11): "כל עסק שעושים לו שיהיה לו את הנתונים" + "כן להראות רכישות בקוד". מאושר מהדמו carousel-results-demo.html.
// הנתונים מהוורקר (/biz-carousel-stats, אימות בעלים כמו "השבוע אצלך"). עסק שלא היה בקרוסלה - בלי כרטיס בכלל.
// סקריפט קלאסי (כמו biz-stats.js). render(host, { load }) - load מחזיר Promise של תשובת הוורקר.
(function () {
  'use strict';
  function injectStyle() {
    if (document.getElementById('bcStyle')) return;
    var s = document.createElement('style');
    s.id = 'bcStyle';
    s.textContent =
      '.bc-sum{display:block;font-size:12.5px;font-weight:600;color:var(--text-sm,#6B7A9B);margin-top:2px}' +
      '.bc-hero{background:#FFD400;border-radius:14px;padding:14px;margin:2px 0 6px;display:flex;align-items:center;gap:12px;color:#0A2A66}' +
      '.bc-hero b{font-size:36px;font-weight:900;line-height:1}.bc-hero span{font-size:14px;font-weight:700;line-height:1.35}' +
      '.bc-row{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--border,#E7E7E0)}' +
      '.bc-row:last-of-type{border-bottom:none}' +
      '.bc-n{font-size:22px;font-weight:900;min-width:52px}' +
      '.bc-l{font-size:14px;font-weight:600;flex:1;line-height:1.4}' +
      '.bc-c{display:block;font-size:12.5px;font-weight:600;color:var(--text-sm,#6B7A9B);margin-top:1px}.bc-hero .bc-c{color:#0A2A66;opacity:.75}' +
      '.bc-pill{display:inline-block;font-size:12px;font-weight:800;border-radius:999px;padding:2px 9px;background:#EEF3FB;color:#0A2A66;margin-inline-start:6px}' +
      '.bc-note{font-size:12.5px;color:var(--text-sm,#6B7A9B);line-height:1.6;margin-top:8px}';
    document.head.appendChild(s);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('he-IL'); }
  function dm(s) { var p = String(s || '').split('-'); return p.length === 3 ? (+p[2]) + '.' + (+p[1]) : ''; }
  function daysLeft(end) {
    var e = new Date(end + 'T23:59:59+02:00').getTime(), n = Math.ceil((e - Date.now()) / 86400000);
    return n <= 1 ? 'יום אחרון' : n === 2 ? 'נשארו יומיים' : 'נשארו ' + n + ' ימים';
  }
  // §823 - אותו כרטיס בדיוק לבעל העסק ולמרכז הנתונים (רמי, 1.12: "תמיד מראים את אותם הנתונים לנו ולבעל העסק").
  // כל שורה: המספר הגדול = אוהדים שונים, ומתחתיו = כמה לחיצות (s.clk, מהוורקר). A = מרכז הנתונים - רק הניסוח בלי "שלך".
  function rowsOf(it, A) {
    var s = it.stats || {}, c = s.clk || {}, r = [], my = A ? '' : ' שלך';
    var add = function (k, l, pill) { if (s[k]) r.push([s[k], l, pill, c[k] != null ? fmt(c[k]) + ' לחיצות' : '']); };
    if (it.kind === 'ben') {
      add('opened', 'פתחו את ההטבה לפרטים');
      add('readEnd', 'קראו עד הסוף');
      add('code', 'לקחו את קוד הקופון', it.code);
      add('site', 'עברו לאתר' + my + ' מההטבה');
      if (s.sales) r.push([s.sales.orders, 'הזמנות באתר' + my + ' בקוד', s.sales.manual && !s.sales.revenue ? '' : fmt(s.sales.revenue) + ' ₪', s.sales.manual ? 'לפי עדכון מהעסק' : 'מהאתר, לפי הקוד']);   // §838
      add('shop', 'דפדפו במוצרים' + my + ' בתוך ההטבה');
      add('instagram', 'נכנסו לאינסטגרם' + my);
      add('storeCode', 'לקחו קוד לקנייה בחנות');
      if (s.store && s.store.n) r.push([s.store.n, 'מימשו בחנות בקוד אישי', '', '']);
      add('card', 'נכנסו מההטבה לכרטיס' + my);
      add('hearts', (A ? 'פירגנו בלב' : 'פירגנו לך בלב') + ' 💛');
    } else {
      add('opened', 'פתחו את הסיפור');
      add('readEnd', 'קראו אותו עד הסוף');
      add('hearts', (A ? 'פירגנו בלב' : 'פירגנו לך בלב') + ' 💛');
      add('card', 'נכנסו מהסיפור לכרטיס העסק' + my);
    }
    return r;
  }
  function cardHtml(it, i, A) {
    var s = it.stats || {}, ben = it.kind === 'ben', c = s.clk || {};
    var title = A ? (ben ? '🏆 ההטבה הבלעדית בדף הבית' : '💛 הסיפור בדף הבית') : (ben ? '🏆 ההטבה הבלעדית שלך בדף הבית' : '💛 הסיפור שלך בדף הבית');
    var when = (ben ? '' : '"האוהד שמאחורי העסק"' + (it.label ? ' · ' + esc(it.label) : '') + ' · ') + dm(it.start) + ' - ' + dm(it.end) + ' · ' + (it.live ? daysLeft(it.end) : 'הסתיים');
    var rows = rowsOf(it, A).map(function (r) { return '<div class="bc-row"><span class="bc-n">' + fmt(r[0]) + '</span><span class="bc-l">' + esc(r[1]) + (r[2] ? '<span class="bc-pill">' + esc(r[2]) + '</span>' : '') + (r[3] ? '<small class="bc-c">' + esc(r[3]) + '</small>' : '') + '</span></div>'; }).join('');
    var notes = [];
    if (ben && s.sales && !s.sales.manual) notes.push('ההזמנות - מהאתר' + (A ? ' של העסק' : ' שלך') + ', לפי הקוד ' + esc(it.code) + ' בתאריכי ההטבה.');
    if (ben && s.store && s.store.n) notes.push('המימושים בחנות - לפי הקודים שהעובדים' + (A ? ' של העסק' : ' שלך') + ' אישרו בקישור.');
    notes.push('המספר הגדול - אוהדים שונים, כל אוהד פעם אחת. מתחתיו - כמה לחיצות היו בסך הכול. בלי הצוות ובלי ' + (A ? 'בעל העסק' : 'אותך') + '.' + (it.live ? ' מתעדכן כמה פעמים ביום.' : ''));
    return '<details class="bg-card"' + (i === 0 && (it.live || A) ? ' open' : '') + '><summary><span>' + title + '<small class="bc-sum">' + when + '</small></span></summary>' +
      '<div class="bg-body"><div class="bc-hero"><b>' + fmt(s.seen) + '</b><span>אוהדים ראו את ' + (ben ? 'ההטבה' : 'הסיפור') + (A ? '' : ' שלך') + ' בראש דף הבית' +
      (c.seen != null ? '<small class="bc-c">' + fmt(c.seen) + ' פעמים בסך הכול</small>' : '') + '</span></div>' +
      rows + '<p class="bc-note">' + notes.join(' ') + '</p></div></details>';
  }
  // opts.admin - מרכז הנתונים; opts.filter(it) - אילו תקופות להציג; opts.empty - טקסט כשאין
  function render(host, opts) {
    if (!host) return;
    injectStyle();
    var A = !!opts.admin;
    if (!A) host.hidden = true;
    Promise.resolve().then(opts.load).then(function (r) {
      var items = ((r && r.ok && r.items) || []).filter(opts.filter || function () { return true; });
      if (!items.length) { if (A) host.innerHTML = '<p class="bc-note">' + esc(r && r.error ? 'לא נטען: ' + r.error : (opts.empty || 'אין עדיין נתונים')) + '</p>'; return; }
      host.innerHTML = items.map(function (it, i) { return cardHtml(it, i, A); }).join('');
      host.hidden = false;
    }).catch(function (e) { console.error('biz carousel stats failed:', e); if (A) host.innerHTML = '<p class="bc-note">לא נטען</p>'; });
  }
  // §823 - מרכז הנתונים: אותו כרטיס כמחרוזת (המסך שם נבנה מחדש כל הזמן). הסגנון של bg-card מוגדר כאן, כי שם אין אותו
  function adminHtml(items) {
    injectStyle();
    if (!document.getElementById('bcAdmStyle')) {
      var s = document.createElement('style'); s.id = 'bcAdmStyle';
      s.textContent = '.bc-adm .bg-card{background:#fff;border:1px solid #E4E8F2;border-radius:16px;margin-bottom:12px;max-width:560px}' +
        '.bc-adm summary{list-style:none;cursor:pointer;padding:14px 16px;font-size:16px;font-weight:800;color:#0A2A66}.bc-adm summary::-webkit-details-marker{display:none}' +
        '.bc-adm .bg-body{padding:0 16px 14px;color:#0A2A66}';
      document.head.appendChild(s);
    }
    return '<div class="bc-adm">' + items.map(function (it, i) { return cardHtml(it, i, true); }).join('') + '</div>';
  }
  window.YZBizCarousel = { render: render, adminHtml: adminHtml };
})();
