// ══ §864 — מרכז הניהול · "מתנות" (§616: מטבעות ומתנות) ═══════════════════════════════════════
// רמי מכניס ומעדכן את המתנות בעצמו. בשלב הזה הרשימה לא מוצגת לאוהדים בכלל:
// - הנתונים: מסמך אחד, settings/gifts, items = מפה לפי מזהה המתנה. נופל תחת match /settings/{docId}
//   הכללי ב-firestore.rules - קריאה וכתיבה למנהל בלבד. לכן אף אוהד לא יכול לקרוא אותו, עד העלייה.
//   כל שמירה כותבת רק את המתנה שלה (items.<id>), כך ששני מנהלים לא דורסים זה לזה מתנות אחרות.
// - יומן: settings/gifts/activity (create למנהל בלבד, בלי עריכה ובלי מחיקה - לפי החוקים הקיימים).
// - תמונות: Storage תחת landing/gifts/ (כתיבה למנהל בלבד, קריאה ציבורית - כמו שאר תמונות האתר).
//   מוקטנות בדפדפן ל-1000 פיקסל JPEG לפני ההעלאה.
// בעלייה: מעבירים את הרשימה לאוסף ציבורי עם חוקים משלו (רק מתנות מוצגות), ובונים בקשות, אישור וקוד בקופה.
let C = null, root = null;
let G = {}, LOG = [], loaded = false, busy = '', err = '', loadErr = false, msg = '', ed = null, edErr = '', del = null, imgBusy = false;
const PTS_STORE = 5;   // מטבעות לקנייה (§616) - כמו COIN ב-worker/src/gifts.js

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ms = (v) => (v && v.toMillis ? v.toMillis() : v ? +new Date(v) : 0);
const tm = (v) => new Date(ms(v)).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const $ = (s) => root.querySelector(s);
const list = () => Object.entries(G).map(([id, g]) => ({ ...g, id })).sort((a, b) => (a.cost - b.cost) || String(a.name).localeCompare(b.name, 'he'));
const bizList = () => C.businesses().filter((b) => b.status === 'approved' && b.name).sort((a, b) => a.name.localeCompare(b.name, 'he'));

const CSS = `
.yzg{max-width:860px;color:var(--text,#101828)}
.yzg h2{font-size:20px;margin:0 0 4px}.yzg h3{font-size:16.5px;margin:0 0 6px}
.yzg .p{background:#fff;border:1px solid var(--line,#E7E7E0);border-radius:14px;padding:16px;margin:0 0 12px}
.yzg .mut{color:var(--text-muted,#667085);font-size:14px;line-height:1.6;margin:0 0 10px}
.yzg .hd{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 8px}
.yzg button{font:inherit;cursor:pointer}
.yzg .b{font-size:14px;font-weight:600;border:1px solid var(--line,#E7E7E0);background:#fff;color:#0A2A66;border-radius:999px;padding:7px 15px;min-height:36px;margin:4px 0 0 6px}
.yzg .b.f{background:#FFD400;border-color:#FFD400;color:#0A2A66}
.yzg .b:disabled{opacity:.5;cursor:wait}
.yzg .lk{background:none;border:0;color:#3E63B8;font-weight:600;padding:8px 0;font-size:14px}
.yzg .note{background:#FFFBEB;border:1px solid #F5D96B;border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.6;margin:0 0 10px}
.yzg .ok{background:#EEF2FA;border:1px solid #C9D6F0;border-radius:12px;padding:10px 12px;font-size:14px;margin:0 0 10px}
.yzg .row{display:flex;gap:12px;padding:12px 0;border-top:1px solid var(--line,#E7E7E0);align-items:flex-start}
.yzg .row:first-of-type{border-top:0}
.yzg .im{width:72px;height:72px;border-radius:10px;flex:none;object-fit:cover;background:#F3F4F6;display:flex;align-items:center;justify-content:center;font-size:12px;color:#98A2B3;text-align:center}
.yzg .row>div:last-child{min-width:0;flex:1}
.yzg .row b{font-size:15.5px}.yzg .row small{display:block;color:var(--text-sm,#475467);font-size:13.5px;line-height:1.55;margin-top:2px}
.yzg .st{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:2px 9px;margin-inline-start:6px;background:#EEF2FA;color:#0A2A66;vertical-align:2px}
.yzg .st.y{background:#FFF4C2;color:#7A5B00}.yzg .st.g{background:#F2F4F7;color:#475467}
.yzg .fm{display:grid;gap:10px}
.yzg label{display:grid;gap:4px;font-size:13.5px;font-weight:600;color:var(--text-sm,#475467)}
.yzg input,.yzg select,.yzg textarea{font:inherit;font-size:15px;font-weight:400;color:var(--text,#101828);border:1px solid #D0D5DD;border-radius:10px;padding:9px 11px;background:#fff;min-height:42px;box-sizing:border-box;width:100%}
.yzg textarea{min-height:64px;resize:vertical}
.yzg .g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
.yzg .hint{font-size:13px;color:var(--text-muted,#667085);min-height:18px}
.yzg .pic{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.yzg .pic img{width:96px;height:96px;border-radius:12px;object-fit:cover}
.yzg .fl{display:inline-flex;align-items:center;border:1px solid var(--line,#E7E7E0);border-radius:999px;padding:7px 15px;font-size:14px;color:#0A2A66;cursor:pointer;background:#fff}
.yzg .fl input{display:none}
.yzg .lg{font-size:13.5px;color:var(--text-sm,#475467);padding:6px 0;border-top:1px solid var(--line,#E7E7E0)}
@media(max-width:560px){.yzg .g3{grid-template-columns:1fr 1fr}.yzg .im{width:56px;height:56px}}`;

export function mount(el, ctx) {
  C = ctx;
  if (!document.getElementById('yzgCss')) { const s = document.createElement('style'); s.id = 'yzgCss'; s.textContent = CSS; document.head.append(s); }
  if (!root) { root = document.createElement('div'); root.className = 'yzg'; root.dir = 'rtl'; bind(); }
  if (root.parentNode !== el) el.replaceChildren(root);
  draw();
  if (!loaded && busy !== 'load') load();
}

async function load() {
  busy = 'load'; err = ''; loadErr = false; draw();
  try {
    const { doc, getDoc, collection, getDocs, query, orderBy, limit } = C.fs;
    const [d, l] = await Promise.all([getDoc(doc(C.db, 'settings', 'gifts')),
      getDocs(query(collection(C.db, 'settings', 'gifts', 'activity'), orderBy('at', 'desc'), limit(15)))]);
    G = (d.exists() && d.data().items) || {}; LOG = l.docs.map((x) => x.data()); loaded = true;
  } catch (e) { console.error(e); err = 'הטעינה נכשלה: ' + (e.code || e.message); loadErr = true; }
  busy = ''; draw();
}

/* ── ציור ── */
function status(g) {
  if (!g.on) return ['מוסתרת', 'g'];
  if (g.stock < 1) return ['נגמרה', 'y'];
  if (g.stock <= 2) return ['עומדת להיגמר', 'y'];
  return ['פעילה', ''];
}
const btn = (a, t, cls = '', extra = '') => `<button type="button" class="b ${cls}" data-a="${a}" ${extra}${busy ? ' disabled' : ''}>${t}</button>`;
const buys = (c) => { const n = Math.ceil(c / PTS_STORE); return c > 0 ? (n === 1 ? 'שווה לקנייה אחת בחנות' : `שווה ל-${n} קניות בחנות`) + ` (לפי ${PTS_STORE} מטבעות לקנייה)` : ''; };

function draw() {
  if (!root) return;
  const keep = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  const L = list(), on = L.filter((g) => g.on && g.stock > 0).length;
  let h = `<div class="p"><h2>מתנות</h2><p class="mut" style="margin:0">כאן מכניסים ומעדכנים את המתנות שאוהדים יוכלו לקבל תמורת מטבעות. את המתנות לוקחים בעסק עם קוד, אין משלוחים.</p></div>`;
  h += `<div class="note"><b>מי רואה את זה?</b> רק אוהדים שהמתג של העסקאות פתוח להם ("עסקאות" ← "הגדרות"): כבוי - אף אחד, בדיקה - רק הבודקים. מתנה מוסתרת לא מוצגת לאף אוהד. את הבקשות מאשרים ב"עסקאות" ← "מטבעות ומתנות".</div>`;
  if (err) h += `<div class="note" role="alert">${esc(err)} ${loadErr ? btn('reload', 'לנסות שוב') : ''}</div>`;
  if (!loaded) { root.innerHTML = h + (err ? '' : '<div class="p mut">טוען…</div>'); return; }
  if (ed) h += form();
  h += `<div class="p"><div class="hd"><h3>המתנות (${L.length}${L.length ? `, ${on} פעילות` : ''})</h3>${ed ? '' : btn('new', 'הוספת מתנה', 'f')}</div>`;
  h += `<p class="mut">"פעילה" = תוצג לאוהדים בעלייה. כשהמלאי מגיע ל-0 היא יורדת לבד, וכשמוסיפים מלאי היא חוזרת.</p>`;
  if (msg) h += `<div class="ok" role="status">${msg}</div>`;
  h += L.map(row).join('') || '<p class="mut">עוד אין מתנות. לוחצים "הוספת מתנה".</p>';
  if (L.length) h += `<button type="button" class="lk" data-a="copy">להעתיק את הרשימה</button>`;
  h += '</div>';
  if (LOG.length) h += `<div class="p"><h3>שינויים אחרונים</h3>${LOG.map((x) => `<div class="lg">${tm(x.at)} · ${esc(x.t)}</div>`).join('')}</div>`;
  root.innerHTML = h;
  if (keep) { const e = root.querySelector(`[data-k="${keep}"]`); if (e) e.focus(); }
}

function row(g) {
  const st = status(g), x = (a, t, c = '') => btn(a, t, c, `data-id="${esc(g.id)}"`);
  const pic = g.img ? `<img class="im" src="${esc(g.img)}" alt="">` : '<div class="im">בלי תמונה</div>';
  const details = [g.inc, g.note ? 'תנאים: ' + g.note : ''].filter(Boolean).join(' · ');
  const act = del === g.id
    ? `<div class="note" style="margin:8px 0 0"><b>למחוק את "${esc(g.name)}"?</b> אי אפשר לשחזר. אפשר גם רק להסתיר.<br>${x('delYes', 'כן, למחוק', 'f')}${btn('delNo', 'ביטול')}</div>`
    : `<div>${x('edit', 'עריכה', 'f')}${x('flip', g.on ? 'להסתיר' : 'להפעיל')}${x('del', 'מחיקה')}</div>`;
  return `<div class="row">${pic}<div><b>${esc(g.name)}</b><span class="st ${st[1]}">${st[0]}</span>
    <small>${g.kind === 'voucher' ? 'שובר' : 'מתנה'} מ${g.from === 'yz' ? '-Yellow Zone' : 'העסק'} · ${esc(g.bizName || '')} · ${g.cost} מטבעות · במלאי: ${g.stock}${g.adult ? ' · מגיל 18' : ''}</small>${details ? `<small>${esc(details)}</small>` : ''}${act}</div></div>`;
}

function form() {
  const g = ed, B = bizList(), lost = g.bizId && !B.some((b) => b.id === g.bizId);
  const inp = (k, t, ph, x = 'maxlength="120"') => `<label>${t}<input data-k="${k}" value="${esc(g[k] ?? '')}" placeholder="${ph}" ${x}></label>`;
  const num = 'inputmode="numeric" maxlength="4"';
  return `<div class="p" id="yzgForm"><h3>${g.id ? 'עריכת מתנה' : 'מתנה חדשה'}</h3><div class="fm">
    ${inp('name', 'שם המתנה', 'למשל: קפה ומאפה', 'maxlength="40"')}
    <label>באיזה עסק לוקחים<select data-k="bizId"><option value="">לבחור עסק</option>${lost ? `<option value="${esc(g.bizId)}" selected>${esc(g.bizName)} (לא מאושר כרגע)</option>` : ''}${B.map((b) => `<option value="${esc(b.id)}"${b.id === g.bizId ? ' selected' : ''}>${esc(b.name)}${b.city ? ' · ' + esc(b.city) : ''}</option>`).join('')}</select></label>
    <div class="g3" style="grid-template-columns:1fr 1fr"><label>מי נותן<select data-k="from"><option value="">לבחור</option><option value="yz"${g.from === 'yz' ? ' selected' : ''}>Yellow Zone</option><option value="biz"${g.from === 'biz' ? ' selected' : ''}>העסק</option></select></label><label>מה זה<select data-k="kind"><option value="">מתנה</option><option value="voucher"${g.kind === 'voucher' ? ' selected' : ''}>שובר</option></select></label></div>
    <div class="g3">${inp('cost', 'מחיר במטבעות', '25', num)}${inp('stock', 'כמה יש', '10', num)}<label>גיל<select data-k="adult"><option value="">לכולם</option><option value="1"${g.adult ? ' selected' : ''}>מגיל 18</option></select></label></div>
    <div class="hint" data-hint>${buys(+g.cost)}</div>
    <label>מה מקבלים<textarea data-k="inc" maxlength="200" placeholder="למשל: קפה קטן ומאפה לבחירה">${esc(g.inc || '')}</textarea></label>
    ${inp('note', 'תנאים (לא חובה)', 'למשל: בישיבה במקום', 'maxlength="160"')}
    <div class="pic">${g.img ? `<img src="${esc(g.img)}" alt="">` : ''}<label class="fl"><span>${imgBusy ? 'מעלה…' : g.img ? 'להחליף תמונה' : 'להעלות תמונה'}</span><input type="file" accept="image/*" data-img${imgBusy ? ' disabled' : ''}></label>${g.img ? btn('imgNo', 'להוריד תמונה') : ''}</div>
    <label style="display:flex;align-items:center;gap:8px;font-weight:600"><input type="checkbox" data-k="on" style="width:20px;min-height:20px"${g.on ? ' checked' : ''}> פעילה (תוצג לאוהדים בעלייה)</label>
  </div>${edErr ? `<div class="note" role="alert" style="margin:10px 0 0">${edErr}</div>` : ''}
  <div style="margin-top:8px">${btn('save', busy === 'save' ? 'שומר…' : 'שמירה', 'f', imgBusy ? 'disabled' : '')}${btn('cancel', 'ביטול')}</div></div>`;
}

/* ── פעולות ── */
function bind() {
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.k; if (!k || !ed) return;
    ed[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (k === 'cost') { const h = $('[data-hint]'); if (h) h.textContent = buys(+ed.cost); }
  });
  root.addEventListener('change', (e) => {
    if (e.target.dataset.k && ed) { const k = e.target.dataset.k; ed[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; }
    if (e.target.matches('[data-img]') && e.target.files[0]) upload(e.target.files[0]);
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const id = b.dataset.id, a = b.dataset.a;
    if (a === 'reload') { loaded = false; load(); return; }
    if (a === 'new') { ed = { on: true }; edErr = ''; msg = ''; del = null; draw(); toForm(); return; }
    if (a === 'edit') { ed = { ...G[id], id }; edErr = ''; msg = ''; del = null; draw(); toForm(); return; }
    if (a === 'cancel') { ed = null; edErr = ''; draw(); return; }
    if (a === 'imgNo') { ed.img = ''; draw(); return; }
    if (a === 'save') { save(); return; }
    if (a === 'flip') { const g = G[id]; write(id, { ...g, on: !g.on }, `"${g.name}" ${g.on ? 'הוסתרה' : 'הופעלה'}`); return; }
    if (a === 'del') { del = id; msg = ''; draw(); return; }
    if (a === 'delNo') { del = null; draw(); return; }
    if (a === 'delYes') { const g = G[id]; del = null; if (ed && ed.id === id) ed = null; write(id, null, `"${g.name}" נמחקה`); return; }
    if (a === 'copy') copy();
  });
}
function toForm() { setTimeout(() => { const f = $('#yzgForm'); if (f) { f.scrollIntoView({ block: 'start', behavior: 'smooth' }); f.querySelector('input').focus({ preventScroll: true }); } }, 0); }

function save() {
  const g = ed, t = (k) => String(g[k] ?? '').trim(), miss = [];
  if (!t('name')) miss.push('שם המתנה');
  const biz = bizList().find((b) => b.id === g.bizId) || (g.id && G[g.id] && G[g.id].bizId === g.bizId ? { id: g.bizId, name: G[g.id].bizName } : null);
  if (!biz) miss.push('באיזה עסק לוקחים');
  if (!['yz', 'biz'].includes(g.from)) miss.push('מי נותן');
  if (!/^[1-9]\d{0,3}$/.test(t('cost'))) miss.push('מחיר במטבעות (מספר מ-1)');
  if (!/^\d{1,4}$/.test(t('stock'))) miss.push('כמה יש (מספר, 0 ומעלה)');
  if (miss.length) { edErr = 'חסר: ' + miss.join(', ') + '.'; draw(); return; }
  const id = g.id || 'g' + Date.now().toString(36);
  const o = { name: t('name'), bizId: biz.id, bizName: biz.name, cost: +t('cost'), stock: +t('stock'), inc: t('inc'), note: t('note'), adult: !!g.adult, from: g.from, kind: g.kind === 'voucher' ? 'voucher' : 'gift', img: g.img || '', on: !!g.on };
  const before = G[id], what = !before ? `נוספה "${o.name}"` : changes(before, o);
  write(id, o, what, () => { ed = null; edErr = ''; });
}
function changes(a, b) {
  const d = [];
  if (a.name !== b.name) d.push(`שם: ${b.name}`);
  if (a.bizId !== b.bizId) d.push(`עסק: ${b.bizName}`);
  if (a.cost !== b.cost) d.push(`מחיר: ${a.cost} ← ${b.cost}`);
  if (a.stock !== b.stock) d.push(`מלאי: ${a.stock} ← ${b.stock}`);
  if (a.on !== b.on) d.push(b.on ? 'הופעלה' : 'הוסתרה');
  if (!!a.adult !== b.adult) d.push(b.adult ? 'מגיל 18' : 'לכולם');
  if (a.from !== b.from) d.push('נותן: ' + (b.from === 'yz' ? 'Yellow Zone' : 'העסק'));
  if ((a.kind || 'gift') !== b.kind) d.push(b.kind === 'voucher' ? 'שובר' : 'מתנה');
  if (a.img !== b.img) d.push('תמונה');
  if (a.inc !== b.inc || a.note !== b.note) d.push('פרטים');
  return `"${b.name}" עודכנה` + (d.length ? ': ' + d.join(', ') : ' (בלי שינוי)');
}

async function write(id, data, what, after) {
  busy = 'save'; err = ''; draw();
  try {
    const { doc, setDoc, deleteField, serverTimestamp, addDoc, collection } = C.fs, by = C.uid();
    const v = data ? { ...data, updatedAt: serverTimestamp(), updatedBy: by, ...(G[id] ? {} : { createdAt: serverTimestamp() }) } : deleteField();
    // setDoc עם merge: המסמך נוצר בשמירה הראשונה, ונוגעים רק במתנה הזאת
    await setDoc(doc(C.db, 'settings', 'gifts'), { items: { [id]: v }, updatedAt: serverTimestamp() }, { merge: true });
    if (data) G[id] = { ...(G[id] || {}), ...data, updatedAt: new Date() }; else delete G[id];
    LOG.unshift({ at: new Date(), t: what }); LOG = LOG.slice(0, 15);
    addDoc(collection(C.db, 'settings', 'gifts', 'activity'), { at: serverTimestamp(), by, id, t: what }).catch((e) => console.warn('gifts log', e));
    msg = esc(what) + '.'; if (after) after();
  } catch (e) {
    console.error(e);
    const m = 'השמירה נכשלה, שום דבר לא השתנה: ' + (e.code || e.message);
    if (ed && data) edErr = esc(m); else err = m;
  }
  busy = ''; draw();
}

// מקטינים ל-1000 פיקסל JPEG ומעלים ל-Storage
async function upload(file) {
  if (!/^image\//.test(file.type)) { edErr = 'זה לא קובץ תמונה.'; draw(); return; }
  imgBusy = true; edErr = ''; draw();
  try {
    const blob = await shrink(file, 1000, 0.85);
    const f = new File([blob], 'gift.jpg', { type: 'image/jpeg' });
    const url = await C.uploadFile(f, `landing/gifts/${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}.jpg`);
    if (ed) ed.img = url;
  } catch (e) { console.error(e); edErr = 'העלאת התמונה נכשלה: ' + esc(e.code || e.message); }
  imgBusy = false; draw();
}
function shrink(file, max, q) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('לא הצלחנו לקרוא את התמונה')); };
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob((b) => (b ? res(b) : rej(new Error('הכיווץ נכשל'))), 'image/jpeg', q);
    };
    im.src = u;
  });
}

function copy() {
  const t = list().map((g) => [g.name, g.bizName, (g.kind === 'voucher' ? 'שובר' : 'מתנה') + (g.from === 'yz' ? ' מ-Yellow Zone' : ' מהעסק'), g.cost + ' מטבעות', g.stock + ' במלאי', g.inc, g.note ? 'תנאים: ' + g.note : '', g.adult ? 'מגיל 18' : '', g.on ? '' : 'מוסתרת'].filter(Boolean).join(' | ')).join('\n');
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
    .then(() => { msg = 'הרשימה הועתקה.'; draw(); }, () => { msg = 'ההעתקה לא הצליחה.'; draw(); });
}
