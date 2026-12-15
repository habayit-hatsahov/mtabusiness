// ══ §867 — עסקאות בכרטיס העסק (home.html) ═══════════════════════════════════════════════════
// • "קוד לקנייה בקופה": קוד 4 ספרות, 15 דק', לקנייה אחת. מסך עם הקוד, שעון, ו"✓ ההטבה אושרה" כשהעובד מזין.
//   אותו קוד נשמר בזמן תוקפו (פתיחה חוזרת לא מייצרת קוד חדש). "בעיה בקבלת ההטבה?" בכל מצב.
// • פנייה לבעל מקצוע: וואטסאפ / חיוג של חבר מחובר מהכרטיס = הבקשה להטבה (רשומה + הודעה מיד לבעל העסק).
// • "איך זה נגמר?" בכרטיס העסק - הפניות הפתוחות לעסק הזה (fan-deals.js במצב compact).
// הכול רק כשהמתג (settings/deals) פתוח לחבר הזה: window._yzDealsOn. אחרת הכרטיס נשאר כמו שהוא (תעודת החבר).
import { REASONS, mountDeals } from './fan-deals.js?v=867';

let API = null, first = '';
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
#yzCodeOv .cs-b{width:100%;font:inherit;font-size:16px;font-weight:800;border:0;border-radius:14px;padding:14px;background:#0A2A66;color:#FFD400;cursor:pointer;margin:0 0 8px;min-height:50px}
#yzCodeOv .cs-b.s{background:#fff;color:#0A2A66;border:1.5px solid #0A2A66}
#yzCodeOv .cs-lk{display:block;margin:4px auto 0;background:none;border:0;color:#3E63B8;font:inherit;font-size:14px;font-weight:700;text-decoration:underline;cursor:pointer;padding:8px}
#yzCodeOv .cs-rs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
#yzCodeOv .cs-rs button{font:inherit;font-size:13.5px;font-weight:700;border:1.5px solid #C9D3E6;background:#fff;color:#0A2A66;border-radius:999px;padding:7px 12px;cursor:pointer}
#yzCodeOv .cs-rs button.on{background:#0A2A66;border-color:#0A2A66;color:#FFD400}
#yzCodeOv textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;border:1.5px solid #C9D3E6;border-radius:12px;padding:9px 12px;color:#0A2A66;margin:0 0 8px}
#yzCodeOv .cs-msg{font-size:14px;font-weight:700;background:#EEF3FB;border-radius:12px;padding:10px 12px;margin:0 0 10px}
#yzCodeOv .cs-err{font-size:14px;font-weight:700;background:#FFF4CC;border:1px solid #F2C200;border-radius:12px;padding:10px 12px;margin:0 0 10px}
.yz-deal-out{margin:0 0 12px}
`;

export async function init({ api, me }) {
  API = api;
  if (!document.getElementById('yzDealsCss')) { const s = document.createElement('style'); s.id = 'yzDealsCss'; s.textContent = CSS; document.head.append(s); }
  try { const c = await api({ action: 'cfg' }); window._yzDealsOn = !!(c && c.on); } catch (e) { window._yzDealsOn = false; }
  if (!window._yzDealsOn) return;
  try { const m = await me(); first = String((m && m.firstName) || '').trim(); } catch (e) { /* בלי שם - הנוסח בלי "אני X" */ }
  window.YZDeals = { openCode, contact, outcome, waText };
}

// ── פנייה ─────────────────────────────────────────────────────────────────────────────
export function waText(benefit) { return `היי, ${first ? 'אני ' + first + ' ' : ''}מ-Yellow Zone, לגבי ההטבה שלכם: ${String(benefit || '').replace(/<[^>]*>/g, '').trim()}`; }
function contact(bizId, via) {
  if (!API) return;
  // לא מחכים - הוואטסאפ / החיוג נפתחים מיד. keepalive בוורקר לא נדרש: הדף נשאר פתוח מאחור.
  API({ action: 'contact', bizId, via }).then((j) => { if (j && j.ok) refreshOutcome(bizId); }).catch(() => {});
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
  await newCode();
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
    window.logEvent && window.logEvent('dealCode', { bizId: S.bizId });
    start();
  } catch (e) { S.status = 'error'; S.err = 'אין חיבור כרגע. בדקו את האינטרנט ונסו שוב.'; draw(); }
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
    o.addEventListener('click', onClick); o.addEventListener('input', (e) => { if (e.target.tagName === 'TEXTAREA' && S) S.text = e.target.value; });
    document.body.append(o);
  }
  const b = esc(S.bizName);
  let h = `<div class="cs"><button class="cs-x" data-x aria-label="סגירה">✕</button><h3>קוד לקנייה בקופה</h3><p class="cs-sub">${b}</p>`;
  if (S.status === 'loading') h += '<p class="cs-sub" style="text-align:center;padding:30px 0">מביאים קוד…</p>';
  else if (S.status === 'error') h += `<div class="cs-err">${esc(S.err)}</div><button class="cs-b" data-new>לנסות שוב</button>`;
  else if (S.status === 'code') {
    h += `<div class="cs-code" aria-label="הקוד">${esc(S.code)}</div><div class="cs-time">תקף עוד ${left()} דקות</div>
      <div class="cs-how">אומרים את הקוד בקופה. העובד מזין אותו ורואה שאתם זכאים להטבה. הקוד לקנייה אחת.<br>אחרי שהעסק מסמן שבוצעה קנייה - נצברים לכם מטבעות.</div>`;
  } else if (S.status === 'expired') {
    h += `<div class="cs-ok"><b>הקוד פג</b><span>עברו 15 דקות. אפשר לקחת קוד חדש כשאתם ליד הקופה.</span></div><button class="cs-b" data-new>קוד חדש</button>`;
  } else if (S.status === 'eligible' || S.status === 'later' || S.status === 'closed') {
    h += `<div class="cs-ok"><b>✓ ההטבה אושרה ב${b}</b><span>${S.status === 'eligible' ? 'מחכים שהעסק יסמן שבוצעה קנייה - ואז נצברים לכם מטבעות.' : 'הקנייה נרשמה ונצברים לכם מטבעות.'}</span></div>
      <button class="cs-b" data-x>סגירה</button><button class="cs-b s" data-new>קוד לקנייה נוספת</button>`;
  } else if (S.status === 'no') {
    h += `<div class="cs-ok"><b>העסק סימן שלא בוצעה קנייה</b><span>אם קניתם - ספרו לנו כאן למטה ונבדוק.</span></div>`;
  }
  if (S.msg) h += `<div class="cs-msg">${esc(S.msg)}</div>`;
  if (S.id && S.status !== 'loading') {
    if (S.prob) {
      h += `<div class="cs-rs">${REASONS.store.map((x) => `<button type="button" data-reason="${esc(x)}" class="${S.reason === x ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>
        <textarea rows="3" placeholder="ספרו לנו מה קרה" aria-label="מה קרה">${esc(S.text || '')}</textarea>
        ${S.err && S.status !== 'error' ? `<div class="cs-err">${esc(S.err)}</div>` : ''}
        <button class="cs-b" data-send${S.busy ? ' disabled' : ''}>שליחה</button><button class="cs-b s" data-unprob>ביטול</button>`;
    } else h += '<button class="cs-lk" data-prob>בעיה בקבלת ההטבה?</button>';
  }
  o.innerHTML = h + '</div>';
}
async function onClick(e) {
  if (e.target.id === 'yzCodeOv') { close(); return; }
  const t = e.target.closest('button'); if (!t || !S) return;
  const d = t.dataset;
  if (d.x !== undefined) { close(); return; }
  if (d.new !== undefined) { stop(); forget(); Object.assign(S, { id: '', code: '', prob: false, msg: '' }); await newCode(); return; }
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
