// §816 – "קנייה בחנות בקוד אישי" במרכז הניהול: הקישור לעובדי החנות (העתקה / וואטסאפ / פתיחה) + המימושים.
// משותף ל-admin-carousel.html (כל הקישורים) ולכרטיס העסק ב-admin-dashboard.html (רק של העסק).
// הנתונים דרך הוורקר (/store-admin, מנהל בלבד) – האוספים storeLinks / storeRedemptions סגורים לכל לקוח.
(function () {
  var HOSTS = ['https://api.yellowzone.co.il', 'https://habayit-hatsahov.web.app/api'];
  var SITE = 'https://yellowzone.co.il/store-redeem.html?t=';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return Math.round(Number(n) || 0).toLocaleString('he-IL') + ' ₪'; }
  function day(ts) { var d = new Date(ts); return d.getDate() + '.' + (d.getMonth() + 1); }
  function hm(ts) { var d = new Date(ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function post(path, body) {
    var i = 0, payload = JSON.stringify(body);
    function next() {
      if (i >= HOSTS.length) return Promise.reject(new Error('network'));
      var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, 10000);
      return fetch(HOSTS[i++] + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, signal: ac.signal })
        .then(function (r) { clearTimeout(tm); return r.json(); }, function () { clearTimeout(tm); return next(); });
    }
    return next();
  }
  function load(getIdToken, bizId) {
    return Promise.resolve(getIdToken()).then(function (idToken) { return post('/store-admin', { idToken: idToken, bizId: bizId || '' }); });
  }
  var CSS = '.yz-sa{border:1.5px solid #DCE3F0;border-radius:14px;padding:12px 14px;margin:10px 0;background:#fff;color:#0A2A66;font-size:13px;line-height:1.55}' +
    '.yz-sa h4{margin:0 0 6px;font-size:15px;font-weight:800}.yz-sa .u{direction:ltr;text-align:left;font-size:12px;color:#3A4C7A;word-break:break-all;background:#F4F6FB;border-radius:8px;padding:6px 8px;margin:4px 0 8px}' +
    '.yz-sa .b{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.yz-sa .b a,.yz-sa .b button{font:inherit;font-size:13px;font-weight:700;border:1.5px solid #0A2A66;background:#fff;color:#0A2A66;border-radius:10px;padding:6px 10px;cursor:pointer;text-decoration:none}' +
    '.yz-sa .b .p{background:#0A2A66;color:#FFD400}.yz-sa .s{margin:4px 0}.yz-sa .w{background:#FFF8CC;border:1px solid #F0E08A;border-radius:8px;padding:6px 8px;margin:6px 0}' +
    '.yz-sa details{margin-top:6px}.yz-sa summary{cursor:pointer;font-weight:700}.yz-sa .r{display:flex;gap:8px;padding:6px 0;border-top:1px solid #EEF1F7}.yz-sa .r .t{color:#6B7A9B;min-width:70px}.yz-sa .r .m{flex:1}.yz-sa .r .a{white-space:nowrap;font-weight:700}';
  function injectCss() { if (document.getElementById('yzSaCss')) return; var s = document.createElement('style'); s.id = 'yzSaCss'; s.textContent = CSS; document.head.appendChild(s); }
  function linkHtml(l, rows) {
    var url = SITE + l.t;
    var wa = 'https://wa.me/?text=' + encodeURIComponent('הקישור לאימות הטבת Yellow Zone ב' + (l.bizName || 'חנות') + ':\n' + url + '\nהאוהד מקריא קוד בן 4 ספרות מהאפליקציה – מזינים אותו כאן, בוחרים סניף ומזינים את הסכום ששולם.');
    var h = '<div class="yz-sa"><h4>🏪 קנייה בחנות – הקישור לעובדי ' + esc(l.bizName || '') + '</h4>' +
      '<div class="s">קישור אחד לכל הסניפים (' + esc((l.branches || []).join(' · ')) + '). מפיצים לעובדים – מי שיש לו את הקישור יכול לאשר קודים.</div>' +
      '<div class="u">' + esc(url) + '</div>' +
      '<div class="b"><button type="button" class="p" data-sa-copy="' + esc(url) + '" onclick="YZStoreAdmin.copy(this)">📋 העתקת הקישור</button><a href="' + esc(wa) + '" target="_blank" rel="noopener">וואטסאפ</a><a href="' + esc(url) + '" target="_blank" rel="noopener">פתיחה ↗</a></div>';
    if (rows) h += rowsHtml(rows);
    return h + '</div>';
  }
  function rowsHtml(rows) {
    if (!rows.length) return '<div class="s">עוד אין מימושים בחנות.</div>';
    var store = rows.filter(function (r) { return r.amount; }), fan = rows.filter(function (r) { return !r.amount && r.fanAmount; });
    var sum = function (a, k) { return a.reduce(function (x, r) { return x + (r[k] || 0); }, 0); };
    var byBr = {}; rows.forEach(function (r) { var k = r.branch || 'בלי סניף'; byBr[k] = (byBr[k] || 0) + 1; });
    var perDay = {}; rows.forEach(function (r) { var k = r.memberId + '|' + day(r.at); perDay[k] = perDay[k] || { name: r.name, d: day(r.at), n: 0 }; perDay[k].n++; });
    var many = Object.keys(perDay).map(function (k) { return perDay[k]; }).filter(function (x) { return x.n > 1; });
    var h = '<div class="s"><b>' + rows.length + ' מימושים</b> · סכום מהחנות: <b>' + money(sum(store, 'amount')) + '</b> (' + store.length + ')' +
      (fan.length ? ' · מהאוהדים: <b>' + money(sum(fan, 'fanAmount')) + '</b> (' + fan.length + ')' : '') +
      ' · בלי סכום: ' + (rows.length - store.length - fan.length) + '</div>' +
      '<div class="s">לפי סניף: ' + Object.keys(byBr).map(function (k) { return esc(k) + ' ' + byBr[k]; }).join(' · ') + '</div>' +
      (many.length ? '<div class="w">⚠️ אותו אוהד כמה פעמים באותו יום: ' + many.map(function (x) { return esc(x.name) + ' (' + x.n + ', ' + x.d + ')'; }).join(' · ') + '</div>' : '');
    h += '<details><summary>כל המימושים</summary>' + rows.map(function (r) {
      var a = r.amount ? money(r.amount) : r.fanAmount ? money(r.fanAmount) + ' <small>(האוהד)</small>' : r.askPush ? 'נשאל – עוד לא ענה' : 'עוד אין סכום';
      return '<div class="r"><span class="t">' + day(r.at) + ' ' + hm(r.at) + '</span><span class="m">' + esc(r.name) + ' · ' + esc(r.branch || 'בלי סניף') + '</span><span class="a">' + a + '</span></div>';
    }).join('') + '</details>';
    return h;
  }
  // onclick בתוך ה-HTML (ולא מאזין) – מרכז הניהול בונה את הכרטיס מחדש מהמטמון, ומאזין היה הולך לאיבוד
  function copy(b) {
      {
        var u = b.getAttribute('data-sa-copy'), done = function () { b.textContent = '✓ הועתק'; setTimeout(function () { b.textContent = '📋 העתקת הקישור'; }, 2500); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function () { prompt('להעתקה:', u); });
        else prompt('להעתקה:', u);
      }
  }
  function bindCopy() {}
  // כל הקישורים (admin-carousel) – לכל קישור גם המימושים של העסק שלו
  function mountAll(el, getIdToken) {
    injectCss(); el.innerHTML = '<div class="yz-sa">🏪 קנייה בחנות – טוען…</div>';
    return load(getIdToken, '').then(function (j) {
      if (!j || !j.ok) { el.innerHTML = '<div class="yz-sa">🏪 קנייה בחנות – לא נטען (' + esc(j && j.error || 'שגיאה') + ')</div>'; return; }
      if (!j.links.length) { el.innerHTML = ''; return; }
      return Promise.all(j.links.map(function (l) { return load(getIdToken, l.bizId).then(function (x) { return linkHtml(l, (x && x.rows) || []); }); }))
        .then(function (parts) { el.innerHTML = parts.join(''); bindCopy(el); });
    }, function () { el.innerHTML = '<div class="yz-sa">🏪 קנייה בחנות – אין חיבור</div>'; });
  }
  // עסק אחד (כרטיס העסק) – מחזיר '' אם אין לו קישור
  // רשימת הקישורים נטענת פעם אחת; רק לעסק שיש לו קישור נטענים המימושים (שאר הכרטיסים – בלי קריאה נוספת)
  var cache = {}, linksP = null;
  function bizHtml(bizId, getIdToken, onReady) {
    injectCss();
    var c = cache[bizId];
    if (c === undefined) {
      cache[bizId] = null;
      if (!linksP) linksP = load(getIdToken, '').then(function (j) { return (j && j.ok && j.links) || []; }, function () { linksP = null; return []; });
      linksP.then(function (links) {
        if (!links.some(function (l) { return l.bizId === bizId; })) return { ok: true, links: [] };
        return load(getIdToken, bizId);
      }).then(function (j) {
        var l = j && j.ok && j.links.filter(function (x) { return x.bizId === bizId; })[0];
        cache[bizId] = l ? linkHtml(l, j.rows || []) : '';
        onReady && onReady(cache[bizId]);
      }, function () { cache[bizId] = ''; onReady && onReady(''); });
      return '';
    }
    return c || '';
  }
  window.YZStoreAdmin = { mountAll: mountAll, bizHtml: bizHtml, bindCopy: bindCopy, copy: copy };
})();
