// ══ §867 — מרכז הניהול · "עסקאות" (§616) ═══════════════════════════════════════════════════
// רשימה אחת לכל העסקאות: קוד לקנייה בקופה (חנות), פנייה לבעל מקצוע (מעמד המכירה), הזמנות אונליין בקוד הקופון,
// ומה שהיה עד עכשיו (מימושים בקוד בחנות של §816). מקרא סטטוסים לכל דרך רכישה, סינון לפי עסק / אוהד / יום / סטטוס.
// הנתונים: הוורקר (/deals-admin - עסקאות + ישנות + המתג; /admin-shops redemptions - הזמנות אונליין, כמו במרכז הנתונים).
// המתג (settings/deals): כבוי / בדיקה (רק בודקים) / פעיל. כבוי = אף אוהד ובעל עסק לא רואים כלום.
let C = null, root = null;
let ROWS = [], CFG = { mode: 'off', testers: [] }, loaded = false, busy = '', err = '', onlineErr = '', onlineBusy = false, msg = '';
const F = { kind: '', st: '', biz: '', fan: '', day: '', flag: '' };
let testerQ = '';
const DAY = 24 * 3600e3, OLD = 7 * DAY;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dt = (v) => (v ? new Date(v).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-');
const dayKey = (v) => (v ? new Date(v).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }) : '');
const money = (n) => Number(n).toLocaleString('he-IL') + ' ₪';
const $ = (s) => root.querySelector(s);

// ── המקרא: סטטוסים לפי דרך רכישה (רמי, 15.12: "תשים לי מקרא... והסבר על הסטטוסים בכל דרך רכישה") ──
export const KINDS = { store: 'קוד בקופה', sale: 'פנייה', online: 'הזמנה אונליין' };
export const STATUS = {
  store: [
    ['code', 'קוד פתוח', 'האוהד לחץ "קוד לקנייה בקופה". הקוד תקף 15 דקות ועוד לא הוזן בחנות.', 'g'],
    ['expired', 'קוד פג', 'עברו 15 דקות והקוד לא הוזן. לא קרה כלום - אין עסקה.', 'g'],
    ['eligible', 'זכאי, לא נבחר', 'העובד הזין את הקוד וראה "זכאי", אבל עוד לא סימן מה קרה. זו לא הוכחה לעסקה. הקישור של העובד נעול עד שיבחר.', 'y'],
    ['later', 'בוצעה, ממתינה לסכום', 'העסק סימן שבוצעה עסקה, הסכום יגיע אחר כך. האוהד כבר זכאי למטבעות.', 'y'],
    ['closed', 'נסגרה', 'בוצעה עסקה עם סכום. האוהד זכאי למטבעות.', 'b'],
    ['no', 'לא בוצעה', 'העסק סימן שלא בוצעה עסקה. בלי מטבעות.', 'g'],
    ['legacy', 'מימוש ישן', 'מימוש בקוד בחנות מלפני הקוד החדש (ההטבה הבלעדית, §816). אז העסק רק אישר זכאות ולא נשאל אם בוצעה עסקה.', 'g'],
  ],
  sale: [
    ['lead', 'פנייה', 'אוהד מחובר פנה מהכרטיס בוואטסאפ או בחיוג. בעל העסק קיבל הודעה מיד ועוד לא עדכן.', 'y'],
    ['fanSaid', 'האוהד עדכן שבוצעה, ממתינה לבעל העסק', 'האוהד סימן שבוצעה עסקה. בעל העסק קיבל בקשה לאשר. מטבעות רק אחרי האישור שלו.', 'y'],
    ['later', 'בוצעה, ממתינה לסכום', 'בעל העסק אישר שבוצעה עסקה, הסכום יגיע אחר כך. האוהד זכאי למטבעות.', 'y'],
    ['closed', 'נסגרה', 'בעל העסק אישר עסקה עם סכום. האוהד זכאי למטבעות.', 'b'],
    ['no', 'לא בוצעה', 'בעל העסק סימן שלא בוצעה עסקה. בלי מטבעות.', 'g'],
    ['dispute', 'בבירור', 'האוהד אומר שבוצעה ובעל העסק אומר שלא. צריך לברר מולם - בלי מטבעות עד שמתברר.', 'y'],
  ],
  online: [
    ['assigned', 'שויכה', 'הזמנה בקוד הקופון באתר של העסק, ויודעים איזה אוהד קנה (שויך במרכז הנתונים או לפי השם).', 'b'],
    ['order', 'לא שויכה', 'הזמנה בקוד הקופון באתר, אבל עוד לא יודעים איזה אוהד. משייכים במרכז הנתונים ← מעורבות ← מימוש קוד קופון.', 'y'],
  ],
};
const FLAGS = [['old', 'פתוחה יותר מ-7 ימים', 'זכאי שלא נבחר, בוצעה בלי סכום, פנייה שלא עודכנה או עדכון של האוהד שלא אושר - יותר משבוע.'], ['problem', 'האוהד דיווח על בעיה', 'האוהד לחץ "בעיה בקבלת ההטבה". הפנייה עצמה נמצאת גם ב"פניות".']];
const OPEN = ['eligible', 'later', 'lead', 'fanSaid'];
const stOf = (r) => (STATUS[r.kind] || []).find((s) => s[0] === r.status) || [r.status, r.status, '', 'g'];
const isOld = (r) => OPEN.includes(r.status) && Date.now() - (r.eligibleAt || r.at) > OLD;

const CSS = `
.yzd{max-width:1000px;color:var(--text,#101828)}
.yzd h2{font-size:20px;margin:0 0 4px}.yzd h3{font-size:16px;margin:0 0 8px}
.yzd .p{background:#fff;border:1px solid var(--line,#E7E7E0);border-radius:14px;padding:14px 16px;margin:0 0 12px}
.yzd .mut{color:var(--text-muted,#667085);font-size:14px;line-height:1.6;margin:0 0 10px}
.yzd button{font:inherit;cursor:pointer}
.yzd .b{font-size:14px;font-weight:600;border:1px solid var(--line,#E7E7E0);background:#fff;color:#0A2A66;border-radius:999px;padding:6px 14px;min-height:34px;margin:3px 0 0 6px}
.yzd .b.on{background:#0A2A66;border-color:#0A2A66;color:#FFD400}
.yzd .b:disabled{opacity:.5;cursor:wait}
.yzd .note{background:#FFFBEB;border:1px solid #F5D96B;border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.6;margin:8px 0 0}
.yzd .ok{background:#EEF2FA;border:1px solid #C9D6F0;border-radius:12px;padding:10px 12px;font-size:14px;margin:0 0 10px}
.yzd .st{display:inline-block;font-size:12.5px;line-height:1.5;font-weight:700;border-radius:999px;padding:1px 9px;white-space:nowrap;background:#F2F4F7;color:#475467}
.yzd .st.y{background:#FFF4C2;color:#7A5B00}.yzd .st.b{background:#E3EBFA;color:#0A2A66}
.yzd .fl{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:2px 8px;margin-inline-start:4px;background:#FFF4C2;color:#7A5B00;border:1px solid #F5D96B}
.yzd .kd{display:inline-block;font-size:12px;font-weight:700;border-radius:6px;padding:1px 7px;background:#F7F9FD;border:1px solid #DCE3F0;color:#25407A;white-space:nowrap}
.yzd details.lg summary{cursor:pointer;font-weight:800;font-size:15.5px;list-style:none}
.yzd details.lg summary::-webkit-details-marker{display:none}
.yzd details.lg summary::after{content:" ▾";font-size:13px}
.yzd .lgc{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin-top:10px}
.yzd .lgc h4{margin:0 0 6px;font-size:14.5px}
.yzd .lgi{font-size:13.5px;line-height:1.55;color:#344054;margin:0 0 8px}
.yzd .lgi .st,.yzd .lgi .fl{margin:0 0 2px}
.yzd .sum{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}
.yzd .chip{border:1px solid var(--line,#E7E7E0);background:#fff;border-radius:12px;padding:8px 12px;font-size:13px;color:#475467;cursor:pointer;text-align:start}
.yzd .chip b{display:block;font-size:19px;color:#0A2A66}
.yzd .chip.on{border-color:#0A2A66;box-shadow:inset 0 0 0 1px #0A2A66}
.yzd .flt{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px}
.yzd .flt input,.yzd .flt select{font:inherit;font-size:14px;border:1px solid var(--line,#E7E7E0);border-radius:10px;padding:6px 10px;min-height:36px;background:#fff;color:#101828}
.yzd table{width:100%;border-collapse:collapse;font-size:14px}
.yzd th{text-align:start;font-size:12.5px;color:#667085;font-weight:700;padding:6px 8px;border-bottom:1px solid var(--line,#E7E7E0)}
.yzd td{padding:9px 8px;border-bottom:1px solid #F0F1F3;vertical-align:top}
.yzd td small{display:block;color:#667085;font-size:12.5px;margin-top:2px;line-height:1.45}
.yzd a.fan{font-weight:700;color:#0A2A66}
.yzd .tw{overflow-x:auto}
.yzd .more{margin:10px 0 0}
@media (max-width:700px){.yzd table,.yzd tbody,.yzd tr,.yzd td{display:block}.yzd thead{display:none}.yzd tr{border-bottom:1px solid var(--line,#E7E7E0);padding:8px 0}.yzd td{border:0;padding:2px 0}}
`;

export function mount(el, ctx) {
  C = ctx;
  if (!document.getElementById('yzdCss')) { const s = document.createElement('style'); s.id = 'yzdCss'; s.textContent = CSS; document.head.append(s); }
  if (!root) { root = document.createElement('div'); root.className = 'yzd'; root.dir = 'rtl'; bind(); }
  if (root.parentNode !== el) el.replaceChildren(root);
  draw();
  if (!loaded && busy !== 'load') load();
}

const bizName = (id, fb) => fb || ((C.businesses() || []).find((b) => b.id === id) || {}).name || 'עסק';
const fanOf = (id) => (C.fans() || []).find((f) => f.id === id);

async function load() {
  busy = 'load'; err = ''; draw();
  try {
    const r = await C.api('/deals-admin', { action: 'list' });
    if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה');
    CFG = r.cfg || CFG;
    ROWS = (r.rows || []).map((x) => ({ ...x, bizName: bizName(x.bizId, x.bizName), fanName: x.fanName || (fanOf(x.memberId) || {}).name || '' }));
    loaded = true;
  } catch (e) { err = e.message || String(e); }
  busy = ''; draw();
  loadOnline();
}
// הזמנות אונליין - אותה קריאה כמו "מימוש קוד קופון" במרכז הנתונים (בודקת מול האתרים, לכן לאט; נטענת אחרי העסקאות)
async function loadOnline() {
  if (onlineBusy) return;
  onlineBusy = true; onlineErr = ''; draw();
  try {
    const r = await C.api('/admin-shops', { action: 'redemptions' });
    if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה');
    const on = [];
    for (const s of r.rows || []) {
      if (s.conn === 'store') continue;   // קוד בחנות ישן - כבר מגיע מ-/deals-admin
      for (const x of s.list || []) {
        on.push({ id: 'on_' + s.id + '_' + x.key, kind: 'online', status: x.buyer ? 'assigned' : 'order', at: x.at ? +new Date(x.at) : 0, bizId: s.id, bizName: bizName(s.id, s.name),
          memberId: x.buyer ? x.buyer.id : '', fanName: x.buyer ? x.buyer.name : '', customer: x.customer || '', amount: x.amount ?? null, orderNo: x.orderNo || '' });
      }
    }
    ROWS = ROWS.filter((x) => x.kind !== 'online').concat(on).sort((a, b) => b.at - a.at);
  } catch (e) { onlineErr = e.message || String(e); }
  onlineBusy = false; draw();
}

async function setMode(mode, testers) {
  if (mode === 'on' && CFG.mode !== 'on' && !confirm('להפעיל לכולם?\n\nכל האוהדים המאושרים יראו "קוד לקנייה בקופה", ופנייה מהכרטיס תירשם ותישלח לבעל העסק.')) return;
  busy = 'cfg'; msg = ''; draw();
  try {
    const r = await C.api('/deals-admin', { action: 'setCfg', mode, testers: testers || CFG.testers });
    if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה');
    CFG = { mode, testers: testers || CFG.testers }; msg = 'נשמר ✓';
  } catch (e) { msg = 'לא נשמר: ' + (e.message || e); }
  busy = ''; draw();
}

function filtered() {
  const b = F.biz.trim().toLowerCase(), f = F.fan.trim().toLowerCase();
  return ROWS.filter((r) => (!F.kind || r.kind === F.kind) && (!F.st || r.status === F.st)
    && (!b || String(r.bizName).toLowerCase().includes(b)) && (!f || String(r.fanName || r.customer || '').toLowerCase().includes(f))
    && (!F.day || dayKey(r.at) === F.day) && (!F.flag || (F.flag === 'old' ? isOld(r) : F.flag === 'problem' ? !!r.problem : F.flag === 'wait' ? OPEN.includes(r.status) : F.flag === 'dispute' ? r.status === 'dispute' : true)));
}

function legendHtml() {
  const col = (k) => `<div><h4><span class="kd">${KINDS[k]}</span></h4>${STATUS[k].map(([, l, t, c]) => `<div class="lgi"><span class="st ${c}">${esc(l)}</span><br>${esc(t)}</div>`).join('')}</div>`;
  return `<details class="p lg"><summary>מקרא - מה אומר כל סטטוס</summary>
    <p class="mut" style="margin-top:8px">מטבעות רק כשהעסק סימן שבוצעה עסקה (עם סכום או "סכום אחר כך"). "זכאי" לבד או עדכון של האוהד לבד - לא מספיקים.</p>
    <div class="lgc">${col('store')}${col('sale')}${col('online')}
    <div><h4>סימונים נוספים</h4>${FLAGS.map(([, l, t]) => `<div class="lgi"><span class="fl">${esc(l)}</span><br>${esc(t)}</div>`).join('')}</div></div></details>`;
}

function cfgHtml() {
  const M = [['off', 'כבוי'], ['test', 'בדיקה'], ['on', 'פעיל לכולם']];
  const names = CFG.testers.map((id) => { const f = fanOf(id); return `<span class="kd" style="margin:3px 0 0 6px">${esc(f ? f.name : id)} <button class="lk" data-untest="${esc(id)}" style="background:none;border:0;color:#3E63B8;padding:0 2px" aria-label="הסרה">✕</button></span>`; }).join('');
  const q = testerQ.trim().toLowerCase();
  const hits = q.length >= 2 ? (C.fans() || []).filter((f) => f.status === 'approved' && f.name && f.name.toLowerCase().includes(q) && !CFG.testers.includes(f.id)).slice(0, 8) : [];
  return `<div class="p"><h3>מצב</h3>
    <div>${M.map(([k, l]) => `<button class="b${CFG.mode === k ? ' on' : ''}" data-mode="${k}"${busy ? ' disabled' : ''}>${l}</button>`).join('')}</div>
    <p class="mut" style="margin:8px 0 0">${CFG.mode === 'off' ? 'כבוי: אף אוהד לא רואה "קוד לקנייה בקופה" ופנייה מהכרטיס לא נרשמת. מה שכבר נרשם נשאר.' : CFG.mode === 'test' ? 'בדיקה: רק הבודקים כאן רואים את הקוד, והפניות שלהם נרשמות ונשלחות לבעל העסק כרגיל.' : 'פעיל לכל האוהדים המאושרים.'}</p>
    ${CFG.mode === 'test' ? `<div style="margin-top:8px"><b style="font-size:14px">בודקים:</b> ${names || '<span class="mut">אין עדיין</span>'}
      <div class="flt" style="margin-top:6px"><input id="yzdTq" type="text" placeholder="הוספת בודק - שם האוהד" value="${esc(testerQ)}"></div>
      ${hits.map((f) => `<button class="b" data-test="${esc(f.id)}">${esc(f.name)}</button>`).join('')}</div>` : ''}
    ${msg ? `<div class="ok" style="margin-top:8px">${esc(msg)}</div>` : ''}</div>`;
}

function rowHtml(r) {
  const s = stOf(r), fan = r.memberId ? `<a href="#" class="fan" data-fan="${esc(r.memberId)}">${esc(r.fanName || r.fan || 'אוהד')}</a>` : esc(r.customer || r.fanName || '-');
  const sub = [r.branch, r.via === 'call' ? 'חיוג' : r.via === 'wa' ? 'וואטסאפ' : '', r.orderNo ? 'הזמנה ' + r.orderNo : '', r.decidedBy === 'staff' ? 'סומן ע"י העובד' : r.decidedBy === 'owner' || r.decidedBy === 'link' ? 'סומן ע"י בעל העסק' : ''].filter(Boolean).join(' · ');
  const fanSaid = r.fanSaid && r.fanSaid.outcome ? `<small>האוהד: ${r.fanSaid.outcome === 'done' ? 'בוצעה' + (r.fanSaid.amount ? ' · ' + money(r.fanSaid.amount) : '') : r.fanSaid.outcome === 'no' ? 'לא בוצעה' : 'עוד לא'}</small>` : '';
  const prob = r.problem ? `<small>בעיה: ${esc([r.problem.reason, r.problem.text].filter(Boolean).join(' - '))}</small>` : '';
  return `<tr><td>${dt(r.at)}</td><td><span class="kd">${KINDS[r.kind] || ''}</span></td><td>${esc(r.bizName)}${sub ? `<small>${esc(sub)}</small>` : ''}</td><td>${fan}</td>
    <td><span class="st ${s[3]}">${esc(s[1])}</span>${isOld(r) ? '<span class="fl">7+ ימים</span>' : ''}${r.problem ? '<span class="fl">בעיה</span>' : ''}${fanSaid}${prob}</td>
    <td>${r.amount != null ? money(r.amount) : '<span class="mut" style="font-size:13px">-</span>'}</td></tr>`;
}

let shown = 100;
function draw() {
  if (!root) return;
  const ae = document.activeElement, focusId = ae && root.contains(ae) ? ae.id : '', caret = focusId && ae.selectionStart;
  let h = `<h2>עסקאות</h2><p class="mut">כל דרכי הרכישה במקום אחד: קוד לקנייה בקופה, פנייה לבעל מקצוע, הזמנות אונליין בקוד הקופון ומימושים ישנים בקוד בחנות.</p>`;
  if (busy === 'load' && !loaded) { root.innerHTML = h + '<p class="mut">טוען…</p>'; return; }
  if (err && !loaded) { root.innerHTML = h + `<div class="note">לא נטען: ${esc(err)} <button class="b" data-reload>לנסות שוב</button></div>`; return; }
  const all = ROWS, cnt = (fn) => all.filter(fn).length;
  const chips = [['wait', 'מחכות לעדכון', (r) => OPEN.includes(r.status)], ['old', 'פתוחות 7+ ימים', isOld], ['dispute', 'בבירור', (r) => r.status === 'dispute'], ['problem', 'דיווחי בעיה', (r) => !!r.problem]];
  const done = all.filter((r) => r.status === 'closed' || r.status === 'later'), sum = done.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  h += cfgHtml() + legendHtml();
  h += `<div class="sum">${chips.map(([k, l, fn]) => `<button class="chip${F.flag === k ? ' on' : ''}" data-flag="${k}"><b>${cnt(fn)}</b>${l}</button>`).join('')}
    <div class="chip" style="cursor:default"><b>${done.length}</b>עסקאות שבוצעו (קופה + פנייה)${sum ? ' · ' + money(sum) : ''}</div></div>`;
  const sts = F.kind ? STATUS[F.kind] : [].concat(...Object.values(STATUS)).filter((s, i, a) => a.findIndex((x) => x[0] === s[0]) === i);
  h += `<div class="flt">
    <select id="yzdK" aria-label="דרך רכישה"><option value="">כל הדרכים</option>${Object.entries(KINDS).map(([k, l]) => `<option value="${k}"${F.kind === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
    <select id="yzdS" aria-label="סטטוס"><option value="">כל הסטטוסים</option>${sts.map(([k, l]) => `<option value="${k}"${F.st === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <input id="yzdB" type="text" placeholder="עסק" value="${esc(F.biz)}" aria-label="עסק">
    <input id="yzdF" type="text" placeholder="אוהד" value="${esc(F.fan)}" aria-label="אוהד">
    <input id="yzdD" type="date" value="${esc(F.day)}" aria-label="יום">
    ${F.kind || F.st || F.biz || F.fan || F.day || F.flag ? '<button class="b" data-clear>ניקוי</button>' : ''}
    <button class="b" data-reload${busy ? ' disabled' : ''}>↻ רענון</button></div>`;
  if (onlineBusy) h += '<p class="mut">בודק הזמנות אונליין מול האתרים…</p>';
  if (onlineErr) h += `<div class="note">הזמנות אונליין לא נטענו: ${esc(onlineErr)}</div>`;
  const rows = filtered();
  h += rows.length ? `<div class="p tw"><table><thead><tr><th>מתי</th><th>דרך</th><th>עסק</th><th>אוהד</th><th>סטטוס</th><th>סכום</th></tr></thead><tbody>${rows.slice(0, shown).map(rowHtml).join('')}</tbody></table>
    ${rows.length > shown ? `<button class="b more" data-more>עוד ${Math.min(100, rows.length - shown)} (מתוך ${rows.length})</button>` : ''}</div>` : `<p class="mut">${all.length ? 'אין עסקאות שמתאימות לסינון.' : 'עוד אין עסקאות.'}</p>`;
  root.innerHTML = h;
  if (focusId) { const e = root.querySelector('#' + focusId); if (e) { e.focus(); try { if (caret != null) e.setSelectionRange(caret, caret); } catch (x) { /* date */ } } }
}

function bind() {
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button,a'); if (!t) return;
    if (t.dataset.fan) { e.preventDefault(); window.openFanFullCard && window.openFanFullCard(t.dataset.fan); return; }
    if (t.hasAttribute('data-reload')) { loaded = false; load(); return; }
    if (t.dataset.mode) { if (t.dataset.mode !== CFG.mode) setMode(t.dataset.mode); return; }
    if (t.dataset.test) { testerQ = ''; setMode(CFG.mode, CFG.testers.concat(t.dataset.test)); return; }
    if (t.dataset.untest) { setMode(CFG.mode, CFG.testers.filter((x) => x !== t.dataset.untest)); return; }
    if (t.dataset.flag) { F.flag = F.flag === t.dataset.flag ? '' : t.dataset.flag; shown = 100; draw(); return; }
    if (t.hasAttribute('data-clear')) { Object.keys(F).forEach((k) => { F[k] = ''; }); shown = 100; draw(); return; }
    if (t.hasAttribute('data-more')) { shown += 100; draw(); }
  });
  root.addEventListener('input', (e) => {
    const id = e.target.id, v = e.target.value;
    if (id === 'yzdTq') { testerQ = v; draw(); return; }
    const k = { yzdK: 'kind', yzdS: 'st', yzdB: 'biz', yzdF: 'fan', yzdD: 'day' }[id]; if (!k) return;
    F[k] = v; if (k === 'kind') F.st = ''; shown = 100; draw();
  });
}
