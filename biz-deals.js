// ══ §867 — "העסקאות שלי" לבעל העסק (דשבורד העסק) ═══════════════════════════════════════════
// רמי (15.12): כל העסקאות במקום אחד - שלא יסתמך רק על ההודעה שקיבל. "מחכות לעדכון" למעלה, ומעדכנים בלחיצה.
// חנות: הקישור לעובדים (העתקה / וואטסאפ / החלפה). פנייה: בוצעה (סכום / סכום אחר כך) / לא בוצעה / עוד לא.
// §1045: עסקה שהקוד שלה לא הוזן - "לחפש בקופה" (סכום, תאריך ושעה) והקבלה של האוהד. §1046: בעל מקצוע מסמן כשסוגרים את ההזמנה, ו"ההזמנה בוטלה" מוריד את המטבעות.
// הנתונים מהוורקר (/deals-biz, אימות בעלים כמו "השבוע אצלך"). מתג כבוי, או עסק בלי עסקאות בזמן בדיקה - בלי כרטיס בכלל.
// הקישור למנהל (רמי, 27.12): deals-manager.html טוען את אותו קובץ עם opts.mgr - אותה רשימה, בלי יצירה או החלפה של קישורים.
// סקריפט קלאסי (כמו biz-carousel.js). render(host, { api }) - api(body) מחזיר Promise של תשובת הוורקר.
(function () {
  'use strict';
  function injectStyle() {
    if (document.getElementById('bdStyle')) return;
    var s = document.createElement('style');
    s.id = 'bdStyle';
    s.textContent =
      '.bd-intro{font-size:13.5px;color:var(--text-sm,#3A4C7A);line-height:1.6;margin:0 0 12px}' +
      '.bd-box{background:#F7F9FD;border:1px solid #DCE3F0;border-radius:14px;padding:12px 14px;margin:0 0 14px}' +
      '.bd-box b{font-size:14.5px;color:#0A2A66}.bd-box p{font-size:13px;color:#3A4C7A;line-height:1.55;margin:4px 0 8px}' +
      '.bd-url{direction:ltr;text-align:left;font-size:12.5px;background:#fff;border:1px solid #DCE3F0;border-radius:10px;padding:8px 10px;word-break:break-all;color:#25407A}' +
      '.bd-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}' +
      '.bd-b{font:inherit;font-size:13.5px;font-weight:800;border:1.5px solid #0A2A66;background:#fff;color:#0A2A66;border-radius:12px;padding:8px 12px;cursor:pointer;min-height:40px}' +
      '.bd-b.f{background:#0A2A66;color:#FFD400}.bd-b[disabled]{opacity:.5}' +
      '.bd-lk{background:none;border:0;color:#3E63B8;font:inherit;font-size:13px;font-weight:700;padding:6px 0;cursor:pointer;text-decoration:underline}' +
      '.bd-h{font-size:14.5px;font-weight:900;color:#0A2A66;margin:16px 0 6px}' +
      '.bd-row{border:1.5px solid #E4E8F2;border-radius:14px;padding:12px;margin:0 0 10px}' +
      '.bd-row.w{border-color:#F2C200;background:#FFFCEB}' +
      '.bd-t{font-size:14.5px;font-weight:800;color:#0A2A66;line-height:1.4}' +
      '.bd-s{display:block;font-size:12.5px;font-weight:600;color:var(--text-sm,#6B7A9B);margin-top:2px}' +
      '.bd-said{font-size:13px;font-weight:700;background:#EEF3FB;border-radius:10px;padding:6px 10px;margin-top:8px;color:#0A2A66}' +
      '.bd-said img{display:block;max-width:100%;border-radius:10px;margin-top:8px}.bd-l{display:block;font-size:13.5px;font-weight:800;color:#0A2A66;margin-top:10px}.bd-l input{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:15px;border:1.5px solid #0A2A66;border-radius:12px;padding:8px 10px;margin-top:4px;min-height:44px;color:#0A2A66;background:#fff}' +
      '.bd-amt{display:flex;gap:8px;margin-top:10px}' +
      '.bd-amt input{flex:1;min-width:0;font:inherit;font-size:16px;font-weight:800;border:1.5px solid #0A2A66;border-radius:12px;padding:8px 10px;text-align:center;color:#0A2A66}' +
      '.bd-err{font-size:13px;font-weight:700;background:#FFF4CC;border:1px solid #F2C200;border-radius:10px;padding:8px 10px;margin-top:8px}' +
      '.bd-old{display:flex;gap:10px;align-items:baseline;padding:9px 0;border-bottom:1px solid var(--border,#E7E7E0);font-size:13.5px;color:#0A2A66}' +
      '.bd-old:last-child{border-bottom:none}.bd-old .d{color:#6B7A9B;font-size:12.5px;min-width:74px}.bd-old .m{flex:1}' +
      '.bd-pill{display:inline-block;font-size:12px;font-weight:800;border-radius:999px;padding:2px 9px;background:#F2F4F7;color:#475467;white-space:nowrap}' +
      '.bd-pill.b{background:#E3EBFA;color:#0A2A66}.bd-pill.y{background:#FFF4C2;color:#7A5B00}' +
      '.bd-note{font-size:12.5px;color:var(--text-sm,#6B7A9B);line-height:1.6;margin-top:8px}';
    document.head.appendChild(s);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function when(ts) { var d = new Date(ts); return d.getDate() + '.' + (d.getMonth() + 1) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function waited(ts) { var d = Math.floor((Date.now() - ts) / 864e5); return d < 1 ? '' : d === 1 ? 'יום בלי עדכון' : d + ' ימים בלי עדכון'; }
  function money(n) { return Number(n).toLocaleString('he-IL') + ' ₪'; }
  var WAIT = ['eligible', 'later', 'lead', 'fanSaid'];
  var DONE_L = { closed: ['הושלמה', 'b'], later: ['בוצעה, חסר סכום', 'y'], no: ['לא בוצעה', ''], dispute: ['נבדק מול Yellow Zone', 'y'], cancelled: ['בוטלה', ''] };
  var host = null, O = null, R = null, open = {}, errs = {}, busy = '', more = false, copied = false, newName = '', staffErr = '', pics = {}, plan = {}, mgrErr = '';
  function dmy(ts) { var d = new Date(ts); return d.getDate() + '.' + (d.getMonth() + 1); }
  // מה האוהד שלח כדי שאפשר יהיה לזהות את הקנייה
  function proof(r) {
    var f = r.fanSaid || {}, out = '';
    if (f.amount || f.when) out += '<br>' + (r.kind === 'store' ? 'לחפש בקופה: ' : '') + [f.amount ? money(f.amount) : '', f.when ? when(f.when) : ''].filter(Boolean).join(' · ');
    for (var i = 0; i < (r.files || 0); i++) { var u = pics[r.id + ':' + i]; out += u ? '<img src="' + esc(u) + '" alt="הקבלה או התמונה שהאוהד שלח">' : '<div class="bd-btns"><button class="bd-b" data-pic="' + i + '" data-id="' + esc(r.id) + '">' + (u === '' ? 'לא נטען, לנסות שוב' : r.files > 1 ? 'לראות תמונה ' + (i + 1) : r.kind === 'store' ? 'לראות את הקבלה' : 'לראות מה האוהד צירף') + '</button></div>'; }
    return out;
  }

  function head(r) {
    if (r.kind === 'store') return r.fan + (r.eligibleAt ? ' קיבל את ההטבה בקופה' : ' עדכן שקנה אצלכם') + (r.branch ? ' · ' + r.branch : '');
    return r.fan + (r.via === 'call' ? ' התקשר אליכם' : ' פנה אליכם בוואטסאפ') + (r.phone4 ? ' · טלפון שמסתיים ב-' + r.phone4 : '');
  }
  // האוהד לא מסכים עם מה שסומן: רואים מה צירף, ואפשר לאשר בלי לחכות לבירור
  function dispRow(r) {
    var id = esc(r.id);
    return '<div class="bd-row w"><div class="bd-t">' + esc(head(r)) + '</div><span class="bd-s">' + when(r.eligibleAt || r.at) + '</span><div class="bd-said">' + (r.cancelledAt ? 'סומן שההזמנה בוטלה, ו' + esc(r.fan) + ' אומר שלא.' : 'סומן ש' + (r.kind === 'sale' ? 'לא סגרתם' : 'לא בוצעה עסקה') + ', ו' + esc(r.fan) + ' אומר שכן.') + proof(r) + '</div>' +
      '<div class="bd-btns"><button class="bd-b f" data-do="' + (r.cancelledAt ? 'uncancel' : 'later') + '" data-id="' + id + '"' + (busy ? ' disabled' : '') + '>' + (r.cancelledAt ? 'נכון, ההזמנה לא בוטלה' : r.kind === 'sale' ? 'נכון, סגרנו' : 'נכון, הייתה קנייה') + '</button></div><p class="bd-note">לא נכון? לא צריך לעשות כלום. אנחנו נבדוק ונחזור אליכם.</p>' +
      (errs[r.id] ? '<div class="bd-err" role="alert">' + esc(errs[r.id]) + '</div>' : '') + '</div>';
  }
  // הזמנה שנסגרה ואז בוטלה (רק בעל מקצוע). שואלים פעם אחת לפני, ואפשר לתקן טעות
  var askC = '';
  function cancelH(r) {
    var id = esc(r.id), dis = busy ? ' disabled' : '', b = function (a, l, c) { return '<button class="' + (c || 'bd-b') + '" ' + a + dis + '>' + l + '</button>'; };
    if (r.kind !== 'sale') return '';
    if (r.status === 'cancelled') return r.byAdmin ? '' : b('data-do="uncancel" data-id="' + id + '"', 'הביטול היה טעות, להחזיר', 'bd-lk');
    if ((r.status !== 'closed' && r.status !== 'later') || (r.byAdmin && r.cancelledAt)) return '';
    if (askC !== r.id) return b('data-askc="' + id + '"', 'ההזמנה בוטלה', 'bd-lk');
    return '<div class="bd-said">לסמן שההזמנה בוטלה? המטבעות של האוהד על ההזמנה יירדו, והוא יקבל הודעה.</div><div class="bd-btns">' + b('data-do="cancel" data-id="' + id + '"', 'כן, ההזמנה בוטלה', 'bd-b f') + b('data-askc=""', 'חזרה') + '</div>';
  }
  function waitRow(r) {
    var id = esc(r.id), dis = busy ? ' disabled' : '';
    var said = r.fanSaid && r.fanSaid.outcome === 'done' ? '<div class="bd-said">' + esc(r.fan) + (r.kind === 'store' ? ' עדכן שקנה' : ' עדכן שסגרתם עסקה') + '. מאשרים?' + proof(r) + '</div>' : '';
    if (r.kind === 'sale' && r.status === 'lead' && r.planAt) said = '<div class="bd-said">' + (r.planAt > Date.now() ? 'עוד לא סגרתם. נשאל שוב אחרי ה-' + dmy(r.planAt) + '.' : 'עוד לא סגרתם כשעדכנתם. סגרתם בינתיים?') + '</div>';
    var body, sale = r.kind === 'sale';
    if (r.status === 'later') {
      body = '<div class="bd-amt"><input type="text" inputmode="decimal" placeholder="הסכום ב-₪" data-amt="' + id + '" aria-label="הסכום"><button class="bd-b f" data-do="amount" data-id="' + id + '"' + dis + '>שמירה</button></div>' + cancelH(r);
    } else {
      body = (sale ? '<div class="bd-note">סגרתם את ההזמנה? מסמנים כבר עכשיו, גם אם העבודה בעוד כמה חודשים.</div>' : '') + '<div class="bd-amt"><input type="text" inputmode="decimal" placeholder="סכום ב-₪" data-amt="' + id + '" value="' + (r.fanSaid && r.fanSaid.amount ? esc(r.fanSaid.amount) : '') + '" aria-label="הסכום"><button class="bd-b f" data-do="closed" data-id="' + id + '"' + dis + '>סגירה</button></div>' +
        '<div class="bd-btns"><button class="bd-b" data-do="later" data-id="' + id + '"' + dis + '>' + (sale ? 'סגרנו, סכום אחר כך' : 'בוצעה, סכום אחר כך') + '</button><button class="bd-b" data-do="no" data-id="' + id + '"' + dis + '>' + (sale ? 'לא סגרנו' : 'לא בוצעה') + '</button>' +
        (r.kind === 'sale' ? '<button class="bd-b" data-plan="' + id + '"' + dis + '>' + 'עוד לא, אנחנו בקשר</button>' : '') + '</div>' +
        (plan[r.id] !== undefined ? '<label class="bd-l">מתי לשאול שוב? (לא חובה)<input type="date" data-planat="' + id + '" value="' + esc(plan[r.id]) + '"></label><div class="bd-btns"><button class="bd-b f" data-do="notyet" data-id="' + id + '"' + dis + '>שמירה</button></div>' : '');
    }
    var sub = r.status === 'later' ? (sale ? 'סימנתם שסגרתם עסקה' : 'סימנתם שבוצעה עסקה') + ' - חסר רק הסכום' : r.status === 'eligible' ? 'העובד הזין את הקוד ולא סימן מה קרה' : r.kind === 'store' && !r.eligibleAt ? (r.noCode ? 'לא היה קוד, כנראה בלי קליטה' : 'הקוד לא הוזן בקופה') : r.notYetAt ? 'עדכנתם ב-' + when(r.notYetAt) : '';
    return '<div class="bd-row w"><div class="bd-t">' + esc(head(r)) + '</div><span class="bd-s">' + when(r.eligibleAt || r.at) + (r.staff ? ' · הזין: ' + esc(r.staff) : '') + (sub ? ' · ' + esc(sub) : '') + '</span>' + (waited(r.since || r.at) ? '<span class="bd-pill y" style="margin-top:6px">' + waited(r.since || r.at) + '</span>' : '') + said + body +
      (errs[r.id] ? '<div class="bd-err" role="alert">' + esc(errs[r.id]) + '</div>' : '') + '</div>';
  }
  function draw() {
    if (!host || !R) return;
    var rows = (R.rows || []).filter(function (r) { return r.status !== 'code' && r.status !== 'expired'; });
    var wait = rows.filter(function (r) { return WAIT.indexOf(r.status) >= 0; }), disp = rows.filter(function (r) { return r.status === 'dispute'; }), past = rows.filter(function (r) { return WAIT.indexOf(r.status) < 0 && r.status !== 'dispute'; });
    var done = past.filter(function (r) { return r.status === 'closed'; }), sum = done.reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
    var h = '<p class="bd-intro">כל אוהד שקיבל אצלכם את ההטבה מופיע כאן. ' + (R.sale ? 'גם כל פנייה מהאפליקציה בוואטסאפ או בטלפון. ' : '') +
      '<b>האוהד מקבל מטבעות רק אחרי שמסמנים ' + (R.sale && !R.store ? 'שסגרתם עסקה' : 'שבוצעה עסקה') + '</b> - עם סכום, או "סכום אחר כך".' + (R.sale ? ' הזמנה שסגרתם ובוטלה? מסמנים "ההזמנה בוטלה".' : '') + '</p>';
    var box = '';   // מה שמחכה לעדכון קודם; הקישור והעובדים אחריו
    if (R.store || R.gift) {
      box += '<div class="bd-box"><b>הקישור לעובדים בקופה</b><p>' + (R.gift ? '<b>יש אצלכם מתנה לאוהדים.</b> אוהד שבא לקחת אותה אומר קוד, מזינים אותו כאן ורואים מה לתת. ' : '') + 'העובדים פותחים את הקישור, מזינים את הקוד בן 4 הספרות שהאוהד אומר, ומסמנים מה קרה. לא צריך התחברות. שמרו אותו בטלפון של הקופה.</p>' +
        '<div class="bd-url">' + esc(R.link) + '</div><div class="bd-btns"><button class="bd-b f" data-copy>' + (copied === true ? 'הועתק ✓' : 'העתקה') + '</button><button class="bd-b" data-wa>שליחה בוואטסאפ לעובדים</button>' +
        (O.mgr ? '' : '<button class="bd-lk" data-reset' + (busy ? ' disabled' : '') + '>החלפת הקישור</button>') + '</div></div>';
      var by = {}; rows.forEach(function (r) { if (r.staff && (r.status === 'closed' || r.status === 'later')) by[r.staff] = (by[r.staff] || 0) + 1; });
      var sl = R.staff || [], gone = Object.keys(by).filter(function (n) { return sl.indexOf(n) < 0; });
      box += '<div class="bd-box"><b>העובדים שמזינים</b><p>כל עובד בוחר את השם שלו כשהוא פותח את הקישור, גם בטלפון שלו. ככה רואים מי הזין כל קוד. לא צריך טלפון.</p>' +
        sl.concat(gone).map(function (n) { return '<div class="bd-old"><span class="m">' + esc(n) + (gone.indexOf(n) >= 0 ? ' (הוסר)' : '') + '</span><span class="d">' + (by[n] === 1 ? 'עסקה אחת' : (by[n] || 0) + ' עסקאות') + '</span>' + (gone.indexOf(n) >= 0 ? '' : '<button class="bd-lk" data-unstaff="' + esc(n) + '"' + (busy ? ' disabled' : '') + '>הסרה</button>') + '</div>'; }).join('') +
        '<div class="bd-amt"><input id="bdStaff" type="text" maxlength="20" placeholder="שם העובד" aria-label="שם העובד" value="' + esc(newName) + '"><button class="bd-b f" data-staff' + (busy ? ' disabled' : '') + '>הוספה</button></div>' + (staffErr ? '<div class="bd-err" role="alert">' + esc(staffErr) + '</div>' : '') + '</div>';
    }
    // הקישור למנהל: רק הבעלים רואה, יוצר ומבטל
    if (!O.mgr) box += '<div class="bd-box"><b>קישור למנהל</b><p>לא נמצאים בעסק ביום יום? המנהל פותח את הקישור, רואה את כל העסקאות כמו כאן ומעדכן מה קרה. לא צריך התחברות. אין לו גישה לכרטיס העסק או לחשבון שלכם. שולחים רק למי שסומכים עליו.</p>' +
      (R.mgr ? '<div class="bd-url">' + esc(R.mgr) + '</div><div class="bd-btns"><button class="bd-b f" data-mcopy>' + (copied === 'm' ? 'הועתק ✓' : 'העתקה') + '</button><button class="bd-b" data-mwa>שליחה בוואטסאפ למנהל</button></div><div class="bd-btns"><button class="bd-lk" data-mgr="mgrLink"' + (busy ? ' disabled' : '') + '>החלפת הקישור</button><button class="bd-lk" data-mgr="mgrOff"' + (busy ? ' disabled' : '') + '>ביטול הקישור</button></div>'
        : '<div class="bd-btns"><button class="bd-b f" data-mgr="mgrLink"' + (busy ? ' disabled' : '') + '>יצירת קישור למנהל</button></div>') + (mgrErr ? '<div class="bd-err" role="alert">' + esc(mgrErr) + '</div>' : '') + '</div>';
    if (disp.length) h += '<div class="bd-h">האוהד לא מסכים (' + disp.length + ')</div>' + disp.map(dispRow).join('');
    h += '<div class="bd-h">מחכות לעדכון' + (wait.length ? ' (' + wait.length + ')' : '') + '</div>' + (wait.length ? wait.map(waitRow).join('') : '<p class="bd-note">אין עסקאות שמחכות לעדכון ✓</p>') + box;
    if (past.length) {
      var list = more ? past : past.slice(0, 10);
      h += '<div class="bd-h">עודכנו' + (done.length ? ' · ' + (done.length === 1 ? 'אחת הושלמה' : done.length + ' הושלמו') + (sum ? ' · ' + money(sum) : '') : '') + '</div>' +
        list.map(function (r) { var l = DONE_L[r.status] || [r.status, '']; var ch = (r.byMgr ? '<span class="bd-s">' + (O.mgr ? 'עודכן מהקישור הזה' : 'עודכן מהקישור של המנהל') + '</span>' : '') + (r.files ? proof(r) : '') + cancelH(r) + (errs[r.id] ? '<div class="bd-err" role="alert">' + esc(errs[r.id]) + '</div>' : ''), lab = r.kind === 'sale' && r.status === 'no' ? 'לא נסגרה' : l[0]; return '<div class="bd-old"' + (ch ? ' style="flex-wrap:wrap"' : '') + '><span class="d">' + when(r.eligibleAt || r.at) + '</span><span class="m">' + esc(r.fan) + ' · ' + (r.kind === 'store' ? 'בקופה' + (r.staff ? ' · ' + esc(r.staff) : '') : 'פנייה') + '</span>' + (r.amount ? '<b>' + money(r.amount) + '</b>' : '') + '<span class="bd-pill ' + l[1] + '">' + esc(lab) + '</span>' + (ch ? '<div style="flex:1 0 100%">' + ch + '</div>' : '') + '</div>'; }).join('') +
        (past.length > 10 && !more ? '<button class="bd-lk" data-more>הצגת כל ' + past.length + '</button>' : '');
    }
    var sumEl = host.querySelector('.bd-sumline');
    var body = host.querySelector('.bg-body');
    if (sumEl) sumEl.textContent = [wait.length ? wait.length + ' מחכות לעדכון' : '', disp.length ? disp.length + ' בבירור' : ''].filter(Boolean).join(' · ') || 'הכול מעודכן';
    if (body) body.innerHTML = h;
  }
  function act(id, out) {
    var inp = host.querySelector('[data-amt="' + id + '"]'), amount = inp ? inp.value : '';
    if ((out === 'closed' || out === 'amount') && !String(amount).replace(/\D/g, '')) { var sl = (R.rows.filter(function (r) { return r.id === id; })[0] || {}).kind === 'sale'; errs[id] = 'מקלידים סכום. אין סכום עכשיו? ' + (sl ? '"סגרנו, סכום אחר כך".' : '"בוצעה, סכום אחר כך".'); draw(); return; }
    busy = id; errs[id] = ''; draw();
    O.api({ action: 'decide', id: id, outcome: out, amount: amount, plan: plan[id] || '' }).then(function (j) {
      busy = '';
      if (j && j.ok) { askC = ''; delete plan[id]; R.rows = R.rows.map(function (r) { return r.id === id ? j.deal : r; }); draw(); return; }
      errs[id] = j && j.error === 'bad_amount' ? 'צריך סכום במספרים.' : j && j.error === 'not_allowed' ? 'העסקה הזאת כבר עודכנה.' : 'לא נשמר - נסו שוב.'; draw();
    }, function () { busy = ''; errs[id] = 'אין חיבור - נסו שוב.'; draw(); });
  }
  function setStaff(names) {
    busy = 'staff'; staffErr = ''; draw();
    O.api({ action: 'staffSet', names: names }).then(function (j) { busy = ''; if (j && j.ok) { R.staff = j.staff; newName = ''; } else staffErr = 'לא נשמר - נסו שוב.'; draw(); }, function () { busy = ''; staffErr = 'אין חיבור - נסו שוב.'; draw(); });
  }
  function bind() {
    host.addEventListener('input', function (e) { if (e.target.id === 'bdStaff') newName = e.target.value; var p = e.target.getAttribute('data-planat'); if (p) plan[p] = e.target.value; });
    host.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t || !host.contains(t)) return;
      if (t.hasAttribute('data-do')) { act(t.getAttribute('data-id'), t.getAttribute('data-do')); return; }
      if (t.hasAttribute('data-askc')) { askC = t.getAttribute('data-askc'); draw(); return; }
      if (t.hasAttribute('data-plan')) { var pi = t.getAttribute('data-plan'); if (plan[pi] === undefined) plan[pi] = ''; else delete plan[pi]; draw(); return; }
      if (t.hasAttribute('data-pic')) {
        var fi = t.getAttribute('data-id'), fn = t.getAttribute('data-pic'); t.disabled = true;
        O.api({ action: 'file', id: fi, n: Number(fn) }).then(function (j) { pics[fi + ':' + fn] = j && j.ok ? j.url : ''; draw(); }, function () { pics[fi + ':' + fn] = ''; draw(); });
        return;
      }
      if (t.hasAttribute('data-mgr')) {
        var ma = t.getAttribute('data-mgr');
        if (R.mgr && !confirm(ma === 'mgrOff' ? 'לבטל את הקישור של המנהל?\n\nהוא יפסיק לעבוד מיד.' : 'להחליף את הקישור של המנהל?\n\nהקישור הנוכחי יפסיק לעבוד מיד, וצריך לשלוח למנהל את החדש.')) return;
        busy = 'mgr'; mgrErr = ''; draw();
        O.api({ action: ma }).then(function (j) { busy = ''; if (j && j.ok) R.mgr = j.mgr; else mgrErr = 'לא נשמר - נסו שוב.'; draw(); }, function () { busy = ''; mgrErr = 'אין חיבור - נסו שוב.'; draw(); });
        return;
      }
      if (t.hasAttribute('data-mwa')) { window.open('https://wa.me/?text=' + encodeURIComponent('העסקאות של ' + (R.bizName || 'העסק') + ' ב-Yellow Zone:\n' + R.mgr + '\n\nרואים כאן את כל האוהדים שקנו או פנו, ומעדכנים מה קרה (סכום / סכום אחר כך / לא). הקישור אישי, לא להעביר הלאה.'), '_blank', 'noopener'); return; }
      if (t.hasAttribute('data-staff')) { if (newName.trim()) setStaff((R.staff || []).concat(newName)); return; }
      if (t.hasAttribute('data-unstaff')) { var un = t.getAttribute('data-unstaff'); setStaff((R.staff || []).filter(function (n) { return n !== un; })); return; }
      if (t.hasAttribute('data-more')) { more = true; draw(); return; }
      if (t.hasAttribute('data-copy') || t.hasAttribute('data-mcopy')) {
        var mc = t.hasAttribute('data-mcopy'), url = mc ? R.mgr : R.link, done = function () { copied = mc ? 'm' : true; draw(); setTimeout(function () { copied = false; draw(); }, 2500); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('העתיקו את הקישור:', url); });
        else prompt('העתיקו את הקישור:', url);
        return;
      }
      if (t.hasAttribute('data-wa')) {
        var txt = 'הקישור לאימות הטבות של Yellow Zone בקופה:\n' + R.link + '\n\nהאוהד אומר קוד של 4 ספרות, בוחרים בקישור את השם שלכם, מזינים את הקוד ומסמנים מה קרה (סכום / בוצעה, סכום אחר כך / לא בוצעה).';
        window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
        return;
      }
      if (t.hasAttribute('data-reset')) {
        if (!confirm('להחליף את הקישור?\n\nהקישור הנוכחי יפסיק לעבוד מיד, וצריך לשלוח לעובדים את הקישור החדש. מתאים כשעובד עזב או שהקישור הגיע למי שלא צריך.')) return;
        busy = 'reset'; draw();
        O.api({ action: 'resetLink' }).then(function (j) { busy = ''; if (j && j.ok) R = j; draw(); }, function () { busy = ''; draw(); });
      }
    });
  }
  function render(el, opts) {
    if (!el) return;
    injectStyle();
    host = el; O = opts; host.hidden = true;
    Promise.resolve().then(function () { return O.api({ action: 'list' }); }).then(function (j) {
      if (!j || !j.ok || j.off || (!j.store && !j.sale && !j.gift && !(j.rows || []).length)) { if (O.none) O.none(j && j.error); return; }
      R = j; if (O.ready) O.ready(j);
      var waitN = O.mgr || (j.rows || []).filter(function (r) { return r.status === 'dispute' || WAIT.indexOf(r.status) >= 0; }).length;
      host.innerHTML = '<details class="bg-card" id="bizDealsCard"' + (waitN ? ' open' : '') + '><summary><span>🧾 ' + (O.mgr ? 'כל העסקאות' : 'העסקאות שלי') + '<small class="bd-sumline"></small></span></summary><div class="bg-body" style="padding:0 16px 14px"></div></details>';
      bind(); draw(); host.hidden = false;
      if (/[?&#]deals\b/.test(location.search + location.hash)) { host.querySelector('details').open = true; host.scrollIntoView({ block: 'start' }); }
    }).catch(function (e) { console.error('biz deals failed:', e); if (O.none) O.none('net'); });
  }
  window.YZBizDeals = { render: render };
})();
