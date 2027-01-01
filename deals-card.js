// ══ §867 — עסקאות בכרטיס העסק (home.html) ═══════════════════════════════════════════════════
// • "קוד לקנייה בקופה": קוד 4 ספרות, 15 דק', לקנייה אחת. מסך עם הקוד, שעון, ו"✓ ההטבה אושרה" כשהעובד מזין.
//   אותו קוד נשמר בזמן תוקפו (פתיחה חוזרת לא מייצרת קוד חדש). "בעיה בקבלת ההטבה?" בכל מצב.
// • פנייה לבעל מקצוע: וואטסאפ / חיוג של חבר מחובר מהכרטיס = הבקשה להטבה (רשומה + הודעה מיד לבעל העסק).
// • "איך זה נגמר?" בכרטיס העסק - הפניות הפתוחות לעסק הזה (fan-deals.js במצב compact).
// הכול רק כשהמתג (settings/deals) פתוח לחבר הזה: window._yzDealsOn. אחרת הכרטיס נשאר כמו שהוא (תעודת החבר).
// §1040: לפני הקוד שואלים "איפה אתה עכשיו?" ("רק רוצה לראות" = הסבר, בלי קוד ובלי עסקה). אחרי שהעובד הזין / כשהקוד פג - "קנית?"
//   באותו מסך. חזרה מוואטסאפ = "נסגרה עסקה?". שאלה שנשארה פתוחה - פס בראש דף הבית. בלי קליטה בחנות - "קניתי בלי קוד",
//   נשמר במכשיר ונשלח כשחוזרת הקליטה.
import { REASONS, mountDeals, needsAnswer, dtLocal } from './fan-deals.js?v=1087';

let API = null, first = '';
// §1087 - הנוסחים מגיעים מהשרת (מרכז הניהול > עסקאות > הגדרות). אלה רק למקרה שאין תשובה
let TX = { wa: 'היי, אני {אוהד} מ-Yellow Zone, לגבי ההטבה שלכם: {הטבה}', askT: 'איך זה נגמר?', askB: '', homeT: 'סגרת עם {עסק}?', homeB: 'עונים בלחיצה ומקבלים מטבעות למתנות' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CSS = `
#yzCodeOv{position:fixed;inset:0;z-index:10050;background:rgba(10,20,45,.55);display:flex;align-items:flex-end;justify-content:center}
#yzCodeOv .cs{background:#fff;width:100%;max-width:480px;border-radius:22px 22px 0 0;padding:20px 18px calc(22px + env(safe-area-inset-bottom));color:#0A2A66;font-family:inherit;max-height:92vh;overflow:auto;direction:rtl}
#yzCodeOv .cs-x{float:left;background:#F2F4F7;border:0;border-radius:50%;width:36px;height:36px;font-size:18px;font-weight:800;color:#0A2A66;cursor:pointer}
#yzCodeOv h3{margin:4px 0 2px;font-size:18px;font-weight:900}
#yzCodeOv .cs-sub{font-size:14px;font-weight:600;color:#3A4C7A;margin:0 0 14px;line-height:1.5}
#yzCodeOv .cs-code{direction:ltr;text-align:center;font-size:56px;font-weight:900;letter-spacing:.28em;padding:14px 0 14px .28em;background:#FFD400;border-radius:18px;margin:0 0 10px}
#yzCodeOv .cs-time{text-align:center;font-size:14.5px;font-weight:800;margin:0 0 12px}
#yzCodeOv .cs-how{font-size:14px;line-height:1.6;color:#3A4C7A;background:#F7F9FD;border:1px solid #DCE3F0;border-radius:14px;padding:10px 12px;margin:0 0 12px}
#yzCodeOv .cs-ok{text-align:center;background:#EEF3FB;border:1.5px solid #0A2A66;border-radius:18px;padding:18px 12px;margin:0 0 12px}
#yzCodeOv .cs-ok b{display:block;font-size:22px;font-weight:900}#yzCodeOv .cs-ok span{display:block;font-size:14px;font-weight:600;color:#3A4C7A;margin-top:6px;line-height:1.5}
#yzCodeOv .cs-coin{background:#FFF6CC;border-radius:14px;padding:12px 14px;margin:0 0 14px;font-size:14.5px;font-weight:700;line-height:1.5}
#yzCodeOv .cs-b{width:100%;font:inherit;font-size:16px;font-weight:800;border:0;border-radius:14px;padding:14px;background:#0A2A66;color:#FFD400;cursor:pointer;margin:0 0 8px;min-height:50px}
#yzCodeOv .cs-b.s{background:#fff;color:#0A2A66;border:1.5px solid #0A2A66}
#yzCodeOv .cs-lk{display:block;margin:4px auto 0;background:none;border:0;color:#3E63B8;font:inherit;font-size:14px;font-weight:700;text-decoration:underline;cursor:pointer;padding:8px}
#yzCodeOv .cs-rs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
#yzCodeOv .cs-rs button{font:inherit;font-size:13.5px;font-weight:700;border:1.5px solid #C9D3E6;background:#fff;color:#0A2A66;border-radius:999px;padding:7px 12px;cursor:pointer}
#yzCodeOv .cs-rs button.on{background:#0A2A66;border-color:#0A2A66;color:#FFD400}
#yzCodeOv textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;border:1.5px solid #C9D3E6;border-radius:12px;padding:9px 12px;color:#0A2A66;margin:0 0 8px}
#yzCodeOv .cs-msg{font-size:14px;font-weight:700;background:#EEF3FB;border-radius:12px;padding:10px 12px;margin:0 0 10px}
#yzCodeOv .cs-err{font-size:14px;font-weight:700;background:#FFF4CC;border:1px solid #F2C200;border-radius:12px;padding:10px 12px;margin:0 0 10px}
#yzCodeOv .cs-q{font-size:20px;font-weight:900;margin:0 0 12px}#yzCodeOv .cs-ol{margin:0 0 12px;padding-inline-start:22px;font-size:15px;line-height:1.7}
#yzCodeOv label{display:block;font-size:14px;font-weight:800;margin:0 0 10px}#yzCodeOv label input{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:16px;font-weight:600;border:1.5px solid #C9D3E6;border-radius:12px;padding:10px 12px;margin-top:4px;min-height:46px;color:#0A2A66;background:#fff}
#yzCodeOv [data-deal]{margin:0 0 4px}
.yz-deal-out{margin:0 0 12px}
#yzDealAsk{display:flex;align-items:center;gap:4px;max-width:640px;margin:0 auto 14px;background:#FFD400;border-radius:16px;color:#0A2A66;width:calc(100% - 32px);direction:rtl}
#yzDealAsk button{font:inherit;background:none;border:0;color:inherit;cursor:pointer;min-height:44px}#yzDealAsk [data-go]{flex:1;text-align:right;padding:12px 16px}#yzDealAsk b{display:block;font-size:16px;font-weight:900}#yzDealAsk span{font-size:13.5px;font-weight:600}#yzDealAsk [data-no]{width:44px;font-size:16px;font-weight:800}
`;

export async function init({ api, me }) {
  API = api;
  if (!document.getElementById('yzDealsCss')) { const s = document.createElement('style'); s.id = 'yzDealsCss'; s.textContent = CSS; document.head.append(s); }
  // נפתח בלי קליטה (בחנות): לפי התשובה האחרונה מהשרת, כדי שהכרטיס לא יחזור לתעודת החבר
  const ON = 'yz_deals_on';
  try { const c = await api({ action: 'cfg' }); window._yzDealsOn = !!(c && c.on); if (c && c.msgs) TX = { ...TX, ...c.msgs }; localStorage.setItem(ON, window._yzDealsOn ? '1' : ''); }
  catch (e) { try { window._yzDealsOn = localStorage.getItem(ON) === '1'; } catch (x) { window._yzDealsOn = false; } }
  if (!window._yzDealsOn) return;
  try { const m = await me(); first = String((m && m.firstName) || '').trim(); } catch (e) { /* בלי שם - הנוסח בלי "אני X" */ }
  window.YZDeals = { openCode, contact, outcome, waText };
  await flushBought(); window.addEventListener('online', flushBought);
  document.addEventListener('visibilitychange', onBack);
  askHome();
}

// ── פנייה ─────────────────────────────────────────────────────────────────────────────
export function waText(benefit) {
  const biz = (document.getElementById('sheetName') || {}).textContent || '';
  return TX.wa.replace(first ? /\{אוהד\}/g : / ?\{אוהד\}/g, () => first).replace(/\{עסק\}/g, () => biz.trim()).replace(/\{הטבה\}/g, () => String(benefit || '').replace(/<[^>]*>/g, '').trim());
}
let away = null;   // הפנייה האחרונה: כשחוזרים מוואטסאפ לאפליקציה שואלים עליה, פעם אחת
function onBack() {
  if (!away) return;
  if (document.visibilityState === 'hidden') { away.left = Date.now(); return; }
  if (!away.left || !away.id) return;
  const a = away, out = Date.now() - a.left; away = null;
  if (out > 60e3) askSheet(a.id, a.bizName); else away = { ...a, left: 0 };   // הציץ וחזר - עוד לא דיברו
}
function contact(bizId, via) {
  if (!API) return;
  const a = away = { id: '', bizName: (document.getElementById('sheetName') || {}).textContent || '', left: document.visibilityState === 'hidden' ? Date.now() : 0 };
  // לא מחכים - הוואטסאפ / החיוג נפתחים מיד. keepalive בוורקר לא נדרש: הדף נשאר פתוח מאחור.
  API({ action: 'contact', bizId, via }).then((j) => { if (j && j.ok) { a.id = j.id; if (document.visibilityState === 'visible') onBack(); refreshOutcome(bizId); } }).catch(() => {});
}
let outEl = null, outBiz = '';
function outcome(area, bizId) {
  if (!API || !area) return;
  const el = document.createElement('div'); el.className = 'yz-deal-out';
  area.prepend(el); outEl = el; outBiz = bizId;
  mountDeals({ root: el, api: API, bizId, compact: true });
}
function refreshOutcome(bizId) {
  if (!outEl || outBiz !== bizId || !outEl.isConnected) return;
  const area = outEl.parentNode; outEl.remove(); setTimeout(() => outcome(area, bizId), 1500);
}

// שאלה על עסקה אחת, במסך משלה
function askSheet(id, bizName) { stop(); S = { id, bizName: bizName || '', status: 'ask', bare: true }; draw(); }
// פס בראש דף הבית: השאלה הפתוחה הכי חדשה. ✕ סוגר ליום. קוד שפג נשאל רק 3 ימים, פנייה אחרי 3 שעות
const LATER = 'yz_dealask_later', H = 3600e3;
async function askHome() {
  try {
    const hero = document.querySelector('.hero'); if (!hero || Date.now() - Number(localStorage.getItem(LATER) || 0) < 20 * H) return;
    const j = await API({ action: 'mine' }); if (!j || !j.ok) return;
    const now = Date.now(), r = (j.rows || []).find((x) => needsAnswer(x) && (x.status === 'expired' ? now - x.at < 72 * H : x.kind === 'sale' ? now - x.since > (x.fanSaid ? 48 : 3) * H : true)); if (!r) return;
    const el = document.createElement('div'); el.id = 'yzDealAsk';
    el.innerHTML = `<button type="button" data-go><b>${r.kind === 'sale' ? esc(TX.homeT.replace(/\{עסק\}/g, () => r.bizName)) : `קנית ב${esc(r.bizName)}?`}</b><span>${r.status === 'expired' ? 'או שרק בדקת? עונים בלחיצה' : esc(TX.homeB)}</span></button><button type="button" data-no aria-label="לא עכשיו">✕</button>`;
    el.addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t) return; el.remove(); if ('go' in t.dataset) askSheet(r.id, r.bizName); else localStorage.setItem(LATER, Date.now()); });
    hero.after(el);
  } catch (e) { /* בלי הפס; השאלה מחכה ב"העסקאות שלי" */ }
}
// קנייה בלי קוד, כשאין קליטה: במכשיר עד שנשלח
const BK = 'yz_deal_bought';
const queue = () => { try { return JSON.parse(localStorage.getItem(BK) || '[]'); } catch (e) { return []; } };
let flushing = false;
async function flushBought() {
  if (flushing) return; flushing = true;
  try {
    for (const q of queue()) {
      const j = await API({ action: 'bought', ...q }); if (!j) break;
      if (!j.ok && ['too_many_attempts', 'not_signed_in'].includes(j.error)) break;   // ננסה שוב. תשובה סופית אחרת - יורד מהתור
      localStorage.setItem(BK, JSON.stringify(queue().filter((x) => x.at !== q.at)));
    }
  } catch (e) { /* עדיין אין קליטה */ }
  flushing = false;
}

// ── קוד לקנייה בקופה ──────────────────────────────────────────────────────────────────────
let S = null, tick = null, poll = null;   // S = { bizId, bizName, id, code, exp, status, prob, reason, text, msg, err, busy }
const keyOf = (bizId) => 'yz_dealcode_' + bizId;
function saved(bizId) {
  try { const x = JSON.parse(sessionStorage.getItem(keyOf(bizId)) || 'null'); return x && x.exp > Date.now() + 30e3 ? x : null; } catch (e) { return null; }
}
async function openCode(bizId, bizName) {
  stop();
  S = { bizId, bizName: bizName || (document.getElementById('sheetName') || {}).textContent || '', status: 'loading' };
  draw();
  const old = saved(bizId);
  if (old) { Object.assign(S, old, { status: 'code' }); start(); check(); return; }
  S.status = 'where'; draw();
}
async function newCode() {
  S.status = 'loading'; S.err = ''; S.msg = ''; draw();
  try {
    const j = await API({ action: 'code', bizId: S.bizId });
    if (!j || !j.ok) {
      S.status = 'error';
      S.err = j && j.error === 'not_member' ? 'הקוד מיועד לחברים מאושרים בלבד.' : j && j.error === 'too_many_attempts' ? 'יותר מדי בקשות - נסו שוב בעוד כמה דקות.' : 'לא הצלחנו להביא קוד עכשיו. בדקו את החיבור ונסו שוב.';
      draw(); return;
    }
    Object.assign(S, { id: j.id, code: j.code, exp: j.exp, status: 'code' });
    try { sessionStorage.setItem(keyOf(S.bizId), JSON.stringify({ id: j.id, code: j.code, exp: j.exp })); } catch (e) { /* מצב פרטי */ }
    window.logEvent && window.logEvent('benefitRedeem', { bizId: S.bizId, channel: 'dealCode' });   // סוג שכבר מותר במדידה
    start();
  } catch (e) { S.status = 'offline'; S.err = ''; draw(); }
}
function start() {
  draw();
  tick = setInterval(() => { if (S && S.status === 'code' && S.exp <= Date.now()) { S.status = 'expired'; forget(); draw(); } else updTime(); }, 1000);
  poll = setInterval(check, 4000);
}
function stop() { clearInterval(tick); clearInterval(poll); tick = poll = null; }
function forget() { try { sessionStorage.removeItem(keyOf(S.bizId)); } catch (e) { /* */ } }
async function check() {
  if (!S || !S.id || document.visibilityState !== 'visible') return;
  try {
    const j = await API({ action: 'status', id: S.id });
    if (!j || !j.ok || !S) return;
    const st = j.deal.status;
    if (st !== S.status && st !== 'code') { S.status = st; if (st !== 'expired') { forget(); clearInterval(poll); } draw(); }
  } catch (e) { /* ננסה בסיבוב הבא */ }
}
function close() { stop(); S = null; const o = document.getElementById('yzCodeOv'); if (o) o.remove(); }
function left() { const s = Math.max(0, Math.round((S.exp - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function updTime() { const t = document.querySelector('#yzCodeOv .cs-time'); if (t && S) t.textContent = 'תקף עוד ' + left() + ' דקות'; }

function draw() {
  if (!S) return;
  let o = document.getElementById('yzCodeOv');
  if (!o) {
    o = document.createElement('div'); o.id = 'yzCodeOv'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.addEventListener('click', onClick); o.addEventListener('input', (e) => { if (!S) return; const t = e.target; if (t.closest('[data-deal]')) return; if (t.tagName === 'TEXTAREA') S.text = t.value; if ('ba' in t.dataset) S.ba = t.value; if ('bw' in t.dataset) S.bw = t.value; });
    document.body.append(o);
  }
  const b = esc(S.bizName);
  let h = `<div class="cs"><button class="cs-x" data-x aria-label="סגירה">✕</button><h3>${S.bare ? esc(TX.askT.replace(/\{עסק\}/g, () => S.bizName)) : 'קוד לקנייה בקופה'}</h3><p class="cs-sub">${b}</p>${S.bare && TX.askB ? `<p class="cs-coin">${esc(TX.askB)}</p>` : ''}`, ask = '';
  if (S.status === 'loading') h += '<p class="cs-sub" style="text-align:center;padding:30px 0">מביאים קוד…</p>';
  else if (S.status === 'where') h += '<p class="cs-q">איפה אתה עכשיו?</p><button class="cs-b" data-new>בחנות, ליד הקופה</button><button class="cs-b s" data-peek>רק רוצה לראות איך זה עובד</button>';
  else if (S.status === 'peek') h += '<ol class="cs-ol"><li>כשנמצאים ליד הקופה, פותחים כאן קוד של 4 ספרות.</li><li>אומרים אותו לעובד ומקבלים את ההטבה.</li><li>אחרי שהעסק מאשר את הקנייה, נכנסים לך 5 מטבעות.</li></ol><div class="cs-how">עוד לא נפתח קוד. הקוד תקף 15 דקות, ולכן פותחים אותו רק בחנות.</div><button class="cs-b" data-where>הבנתי</button>';
  else if (S.status === 'offline') h += `<div class="cs-ok"><b>אין קליטה</b><span>${first ? esc(first) + ', חבר' : 'חבר'} Yellow Zone. אפשר להראות את המסך הזה בקופה ולבקש את ההטבה.</span></div><button class="cs-b" data-new>לנסות שוב</button><button class="cs-b s" data-bform>קניתי, לעדכן בלי קוד</button>`;
  else if (S.status === 'bform') h += `<p class="cs-sub">הקוד לא הוזן, ולכן העסק צריך לזהות את הקנייה בקופה.</p><label>כמה יצא?<input data-ba type="text" inputmode="decimal" placeholder="סכום ב-₪" value="${esc(S.ba || '')}"></label><label>מתי זה היה?<input data-bw type="datetime-local" max="${dtLocal(Date.now())}" value="${esc(S.bw)}"></label>${S.err ? `<div class="cs-err" role="alert">${esc(S.err)}</div>` : ''}<div class="cs-how">שומרים את הקבלה. כשתחזור הקליטה מצרפים אותה באזור שלי, ב"העסקאות שלי", והעסק רואה אותה ומאשר.</div><button class="cs-b" data-bought>שמירה</button>`;
  else if (S.status === 'saved') h += '<div class="cs-ok"><b>נשמר ✓</b><span>נשלח לעסק לאישור כשתהיה קליטה. המטבעות נכנסים אחרי האישור.</span></div><button class="cs-b" data-x>סגירה</button>';
  else if (S.status === 'error') h += `<div class="cs-err">${esc(S.err)}</div><button class="cs-b" data-new>לנסות שוב</button>`;
  else if (S.status === 'code') {
    h += `<div class="cs-code" aria-label="הקוד">${esc(S.code)}</div><div class="cs-time">תקף עוד ${left()} דקות</div>
      <div class="cs-how">אומרים את הקוד בקופה. העובד מזין אותו ורואה שאתם זכאים להטבה. הקוד לקנייה אחת.<br>אחרי שהעסק מאשר את הקנייה, נכנסים 5 מטבעות.</div><button class="cs-lk" data-noentry>בחנות אין קליטה, או שלא הצליחו להזין?</button>`;
    if (S.noentry) h += '<div class="cs-how">מראים לעובד את המסך הזה, הוא נותן את ההטבה. אחרי הקנייה לוחצים כאן ומצרפים קבלה, והעסק מאשר אחר כך.</div><button class="cs-b s" data-said>קניתי, הקוד לא הוזן</button>';
  } else if (S.status === 'expired') {
    h += `<div class="cs-ok"><b>הקוד פג</b><span>עברו 15 דקות. ליד הקופה אפשר לפתוח קוד חדש.</span></div>`; ask = '<button class="cs-b s" data-new>קוד חדש</button>';
  } else if (!['ask', 'said'].includes(S.status)) { ask = '<button class="cs-b s" data-new>קוד לקנייה נוספת</button>'; }
  // מכאן והלאה השאלות, הקבלה, הביקורת ו"בעיה" - אותו רכיב של "העסקאות שלי", על העסקה הזאת בלבד
  const mount = !['loading', 'where', 'peek', 'offline', 'bform', 'saved', 'error', 'code'].includes(S.status);
  if (mount) h += '<div data-deal></div>' + ask;
  if (S.msg) h += `<div class="cs-msg">${esc(S.msg)}</div>`;
  if (S.id && S.status === 'code') {
    if (S.prob) {
      h += `<div class="cs-rs">${REASONS.store.map((x) => `<button type="button" data-reason="${esc(x)}" class="${S.reason === x ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>
        <textarea rows="3" placeholder="ספרו לנו מה קרה" aria-label="מה קרה">${esc(S.text || '')}</textarea>
        ${S.err && S.status !== 'error' ? `<div class="cs-err">${esc(S.err)}</div>` : ''}
        <button class="cs-b" data-send${S.busy ? ' disabled' : ''}>שליחה</button><button class="cs-b s" data-unprob>ביטול</button>`;
    } else h += '<button class="cs-lk" data-prob>בעיה בקבלת ההטבה?</button>';
  }
  o.innerHTML = h + '</div>';
  if (mount) mountDeals({ root: o.querySelector('[data-deal]'), api: API, onlyId: S.id, compact: true, openForm: S.status === 'said' });
}
async function onClick(e) {
  if (e.target.id === 'yzCodeOv') { close(); return; }
  const t = e.target.closest('button'); if (!t || !S) return;
  const d = t.dataset;
  if (t.closest('[data-deal]')) return;   // הרכיב של העסקה מטפל בעצמו
  if (d.x !== undefined) { close(); return; }
  if (d.where !== undefined) { S.status = 'where'; draw(); return; }
  if (d.peek !== undefined) { S.status = 'peek'; draw(); API({ action: 'peek', bizId: S.bizId }).catch(() => {}); return; }
  if (d.noentry !== undefined) { S.noentry = !S.noentry; draw(); return; }
  if (d.bform !== undefined) { S.status = 'bform'; S.bw = S.bw || dtLocal(Date.now()); draw(); return; }
  if (d.bought !== undefined) {
    const amount = Number(String(S.ba || '').replace(/[,₪\s]/g, '')), at = +new Date(S.bw);
    S.err = !(amount > 0) ? 'כותבים כמה יצא, במספרים.' : !at || at > Date.now() + 6e4 ? 'בוחרים מתי זה היה.' : ''; if (S.err) { draw(); return; }
    try { localStorage.setItem(BK, JSON.stringify(queue().concat({ bizId: S.bizId, at, amount }))); S.status = 'saved'; } catch (x) { S.status = 'error'; S.err = 'לא נשמר במכשיר. אפשר לעדכן אותנו מהתפריט, ב"כתבו לנו".'; } draw(); flushBought(); return; }
  if (d.said !== undefined) {
    // הקוד לא הוזן: קבלה, או סכום ומתי (רמי, 26.12). בלי קליטה - הטופס שנשמר במכשיר
    stop(); S.busy = true;
    try { const j = await API({ action: 'status', id: S.id }); if (!j || !j.ok) throw new Error(); if (S) S.status = ['code', 'expired'].includes(j.deal.status) ? 'said' : j.deal.status; }
    catch (x) { if (S) { S.status = 'bform'; S.bw = dtLocal(Date.now()); } }
    if (S) { S.busy = false; forget(); draw(); } return;
  }
  if (d.new !== undefined) { stop(); forget(); Object.assign(S, { id: '', code: '', prob: false, msg: '', noentry: false }); await newCode(); return; }
  if (d.prob !== undefined) { S.prob = true; S.msg = ''; draw(); return; }
  if (d.unprob !== undefined) { S.prob = false; S.err = ''; draw(); return; }
  if (d.reason) { S.reason = S.reason === d.reason ? '' : d.reason; draw(); return; }
  if (d.send !== undefined) {
    if (!S.reason && !String(S.text || '').trim()) { S.err = 'בחרו סיבה או כתבו מה קרה.'; draw(); return; }
    S.busy = true; S.err = ''; draw();
    try {
      const j = await API({ action: 'problem', id: S.id, reason: S.reason || '', text: S.text || '' });
      if (!j || !j.ok) throw new Error();
      Object.assign(S, { prob: false, reason: '', text: '', msg: 'קיבלנו. נבדוק מול העסק ונחזור אליכם ב"האזור שלי" ← "הודעות".' });
    } catch (x) { S.err = 'לא נשלח - נסו שוב.'; }
    S.busy = false; draw();
  }
}
