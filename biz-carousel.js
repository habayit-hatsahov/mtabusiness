// ══ §816י — "ההטבה הבלעדית שלך / הסיפור שלך בדף הבית": התוצאות בקרוסלה לבעל העסק ═══════════════════════
// רמי (29.11): "כל עסק שעושים לו שיהיה לו את הנתונים" + "כן להראות רכישות בקוד". מאושר מהדמו carousel-results-demo.html.
// הנתונים מהוורקר (/biz-carousel-stats, אימות בעלים כמו "השבוע אצלך"). עסק שלא היה בקרוסלה – בלי כרטיס בכלל.
// סקריפט קלאסי (כמו biz-stats.js). render(host, { load }) – load מחזיר Promise של תשובת הוורקר.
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
  function rowsOf(it) {
    var s = it.stats || {}, r = [];
    var add = function (n, l, pill) { if (n) r.push([n, l, pill]); };
    if (it.kind === 'ben') {
      add(s.opened, 'פתחו את ההטבה לפרטים');
      add(s.code, 'לקחו את קוד הקופון', it.code);
      add(s.site, 'עברו לאתר שלך מההטבה');
      if (s.sales) r.push([s.sales.orders, 'הזמנות באתר שלך בקוד', fmt(s.sales.revenue) + ' ₪']);
      add(s.shop, 'דפדפו במוצרים שלך בתוך ההטבה');
      add(s.instagram, 'נכנסו לאינסטגרם שלך');
      add(s.storeCode, 'לקחו קוד לקנייה בחנות');
      if (s.store && s.store.n) r.push([s.store.n, 'מימשו בחנות בקוד אישי', s.store.sum ? fmt(s.store.sum) + ' ₪' : '']);
      add(s.card, 'נכנסו מההטבה לכרטיס שלך');
      add(s.hearts, 'פירגנו לך בלב 💛');
    } else {
      add(s.opened, 'פתחו את הסיפור');
      add(s.readEnd, 'קראו אותו עד הסוף');
      add(s.hearts, 'פירגנו לך בלב 💛');
      add(s.card, 'נכנסו מהסיפור לכרטיס העסק שלך');
    }
    return r;
  }
  function cardHtml(it, i) {
    var s = it.stats || {}, ben = it.kind === 'ben';
    var title = ben ? '🏆 ההטבה הבלעדית שלך בדף הבית' : '💛 הסיפור שלך בדף הבית';
    var when = (ben ? '' : '"האוהד שמאחורי העסק"' + (it.label ? ' · ' + esc(it.label) : '') + ' · ') + dm(it.start) + ' – ' + dm(it.end) + ' · ' + (it.live ? daysLeft(it.end) : 'הסתיים');
    var rows = rowsOf(it).map(function (r) { return '<div class="bc-row"><span class="bc-n">' + fmt(r[0]) + '</span><span class="bc-l">' + esc(r[1]) + (r[2] ? '<span class="bc-pill">' + esc(r[2]) + '</span>' : '') + '</span></div>'; }).join('');
    var notes = [];
    if (ben && s.sales) notes.push('ההזמנות – מהאתר שלך, לפי הקוד ' + esc(it.code) + ' בתאריכי ההטבה.');
    if (ben && s.store && s.store.n) notes.push('המימושים בחנות – לפי הקודים שהעובדים שלך אישרו בקישור, והסכומים שהוזנו.');
    notes.push('נספרים אוהדים שונים – כל אוהד פעם אחת, בלי הצוות ובלי אותך.' + (it.live ? ' מתעדכן כמה פעמים ביום.' : ''));
    return '<details class="bg-card"' + (i === 0 && it.live ? ' open' : '') + '><summary><span>' + title + '<small class="bc-sum">' + when + '</small></span></summary>' +
      '<div class="bg-body"><div class="bc-hero"><b>' + fmt(s.seen) + '</b><span>אוהדים ראו את ' + (ben ? 'ההטבה' : 'הסיפור') + ' שלך בראש דף הבית</span></div>' +
      rows + '<p class="bc-note">' + notes.join(' ') + '</p></div></details>';
  }
  function render(host, opts) {
    if (!host) return;
    injectStyle();
    host.hidden = true;
    Promise.resolve().then(opts.load).then(function (r) {
      var items = (r && r.ok && r.items) || [];
      if (!items.length) return;
      host.innerHTML = items.map(cardHtml).join('');
      host.hidden = false;
    }).catch(function (e) { console.error('biz carousel stats failed:', e); });
  }
  window.YZBizCarousel = { render: render };
})();
