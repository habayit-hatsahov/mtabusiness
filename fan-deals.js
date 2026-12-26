// ══ §867 — "העסקאות שלי" לאוהד ("האזור שלי") ════════════════════════════════════════════════
// כל העסקאות שלו: קוד לקנייה בקופה ופנייה לבעל מקצוע - מהרגע שפנה (רמי, 15.12). בפנייה האוהד מעדכן "איך זה נגמר?"
// (בוצעה + סכום לא חובה / לא בוצעה / עוד לא), וזה דוחף את בעל העסק לאשר. מטבעות רק כשהעסק סימן שבוצעה.
// "בעיה בקבלת ההטבה?" בכל עסקה ובכל מצב - סיבה + מלל חופשי (נוחת ב"פניות").
// §1040: האוהד מעדכן בכל סוג עסקה (קניתי / לא קניתי / רק בדקתי), מוסיף סכום וקבלה, וכותב ביקורת (כוכבים + מלל = 2 מטבעות).
// onlyId - עסקה אחת בלבד: מסך הקוד בקופה, והשאלה כשחוזרים מוואטסאפ (deals-card.js).
// מטבעות: הספירה מהוורקר. המתנות עצמן - עם דף המתנות והתקנון.
// הלשונית מוצגת רק כשהמתג (settings/deals) פתוח לאוהד הזה - הוורקר עונה ב-cfg.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dm = (ts) => { const d = new Date(ts); return d.getDate() + '.' + (d.getMonth() + 1); };
const hm = (ts) => { const d = new Date(ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
const money = (n) => Number(n).toLocaleString('he-IL') + ' ₪';
export const REASONS = {
  store: ['לא הכירו את הקוד', 'הקוד לא עבד', 'לא קיבלתי את ההנחה', 'אחר'],
  sale: ['לא חזרו אליי', 'לא קיבלתי את ההטבה', 'אחר'],
};
const CSS = `
.fd{max-width:640px;margin:0 auto}
.fd-sum{background:#FFD400;border-radius:16px;padding:14px 16px;margin:0 0 14px;color:#0A2A66;display:flex;gap:12px;align-items:center}
.fd-sum b{font-size:34px;font-weight:900;line-height:1}.fd-sum span{font-size:14px;font-weight:700;line-height:1.45}
.fd-sum small{display:block;font-size:12.5px;font-weight:600;opacity:.8}
.fd-row{background:var(--card-bg,#fff);border:1.5px solid var(--border,#E7E7E0);border-radius:16px;padding:14px;margin:0 0 10px;color:var(--text,#0A2A66)}
.fd-row.w{border-color:#F2C200}
.fd-t{font-size:15px;font-weight:800;line-height:1.4}
.fd-s{display:block;font-size:13px;font-weight:600;color:var(--text-sm,#6B7A9B);margin-top:3px;line-height:1.5}
.fd-ok{display:inline-block;font-size:12.5px;font-weight:800;border-radius:999px;padding:2px 10px;background:#E3EBFA;color:#0A2A66;margin-top:6px}
.fd-ok.y{background:#FFF4C2;color:#7A5B00}.fd-ok.g{background:#F2F4F7;color:#475467}
.fd-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.fd-b{font:inherit;font-size:14px;font-weight:800;border:1.5px solid #0A2A66;background:#fff;color:#0A2A66;border-radius:12px;padding:9px 14px;cursor:pointer;min-height:42px}
.fd-b.f{background:#0A2A66;color:#FFD400}.fd-b[disabled]{opacity:.5}
.fd-in{width:100%;font:inherit;font-size:15px;border:1.5px solid #C9D3E6;border-radius:12px;padding:9px 12px;margin-top:8px;color:#0A2A66;background:#fff;box-sizing:border-box}
.fd-lk{display:block;background:none;border:0;color:#3E63B8;font:inherit;font-size:13px;font-weight:700;padding:8px 0 0;cursor:pointer;text-decoration:underline}
.fd-rs{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.fd-rs button{font:inherit;font-size:13px;font-weight:700;border:1.5px solid #C9D3E6;background:#fff;color:#0A2A66;border-radius:999px;padding:6px 12px;cursor:pointer}
.fd-rs button.on{background:#0A2A66;border-color:#0A2A66;color:#FFD400}
.fd-msg{font-size:13px;font-weight:700;background:#EEF3FB;border-radius:10px;padding:8px 10px;margin-top:8px}
.fd-err{font-size:13px;font-weight:700;background:#FFF4CC;border:1px solid #F2C200;border-radius:10px;padding:8px 10px;margin-top:8px}
.fd-file{display:block;position:relative;font-size:14px;font-weight:700;border:1.5px dashed #8FA3CC;border-radius:12px;padding:11px 12px;margin-top:8px;cursor:pointer}.fd-file input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}.fd-file:focus-within{outline:3px solid #FFD400}
.fd-stars{display:flex;gap:2px;margin-top:8px;direction:rtl}.fd-stars button{font-size:30px;line-height:1;background:none;border:0;color:#0A2A66;padding:6px;min-width:44px;min-height:44px;cursor:pointer}
.fd-empty{background:var(--card-bg,#fff);border:1.5px solid var(--border,#E7E7E0);border-radius:16px;padding:18px;text-align:center;font-size:14px;line-height:1.6;color:var(--text-sm,#3A4C7A)}
`;

// מה האוהד רואה בכל מצב. ask = השאלה הפתוחה: [כן, לא, "עוד לא" / "רק בדקתי"]
const Q = { store: ['כן, קניתי', 'לא קניתי'], just: ['כן, קניתי', '', 'רק בדקתי'], sale: ['כן, סגרנו', 'לא סגרנו', 'עוד לא, זה במהלך'] };
export const needsAnswer = (r) => { const o = r.fanSaid && r.fanSaid.outcome; return (r.kind === 'store' && !o && ['eligible', 'expired'].includes(r.status)) || (r.kind === 'sale' && r.status === 'lead' && o !== 'no'); };
function view(r) {
  const b = esc(r.bizName);
  const said = r.fanSaid && r.fanSaid.outcome;
  if (r.kind === 'store') {
    if (r.status === 'code') return { t: `קוד לקנייה בקופה ב${b}`, s: `תקף עד ${hm(r.exp)}`, pill: ['קוד פתוח', 'y'] };
    if (r.status === 'expired') return said === 'just' ? null : { t: `פתחת קוד ב${b}`, s: `${dm(r.at)} · הקוד לא הוזן בקופה. קנית, או רק בדקת?`, ask: 'just' };
    if (r.status === 'eligible') return { t: `ההטבה אושרה ב${b} ✓`, s: `${dm(r.at)} · קנית?`, ask: 'store' };
    if (r.status === 'fanSaid') return { t: `קנית ב${b}`, s: `${dm(r.at)}${r.fanSaid.amount ? ' · ' + money(r.fanSaid.amount) : ''} · מחכים לאישור של העסק`, pill: ['מחכה לעסק', 'y'], add: true };
    if (r.status === 'dispute') return { t: `קנית ב${b}`, s: 'עדכנת שקנית והעסק סימן אחרת. אנחנו בודקים ונחזור אליך. קבלה תעזור לנו.', pill: ['בבדיקה', 'y'], add: true };
    if (r.status === 'later' || r.status === 'closed') return { t: `קנית ב${b} ✓`, s: dm(r.at) + (r.amount ? ' · ' + money(r.amount) : ''), pill: ['5 מטבעות', ''], add: true, rev: true };
    if (r.status === 'no') return { t: `קוד ב${b}`, s: `${dm(r.at)} · ${r.decidedBy === 'fan' ? 'עדכנת שלא קנית' : 'העסק סימן שלא קנית. זה לא נכון?'}`, pill: ['לא בוצעה', 'g'], still: r.decidedBy !== 'admin' && 'בעצם כן קניתי' };
    return null;
  }
  if (r.kind === 'online') return r.status === 'cancelled' ? { t: `ההזמנה ב${b} בוטלה`, s: `${dm(r.at)} · המטבעות על ההזמנה הזאת ירדו`, pill: ['בוטלה', 'g'], noProb: true } : { t: `הזמנת ב${b} ✓`, s: dm(r.at) + (r.amount ? ' · ' + money(r.amount) : ''), pill: ['5 מטבעות', ''], noProb: true };
  if (r.status === 'lead') return { t: `פנית ל${b} ב-${dm(r.at)}`, s: said === 'notyet' ? 'עדכנת שזה במהלך. נסגרה עסקה?' : 'נסגרה עסקה?', ask: 'sale' };
  if (r.status === 'fanSaid') return { t: `פנית ל${b} ב-${dm(r.at)}`, s: 'עדכנת שבוצעה עסקה' + (r.fanSaid.amount ? ' ב-' + money(r.fanSaid.amount) : '') + '. מחכים לאישור של העסק.', pill: ['מחכה לעסק', 'y'], add: true };
  if (r.status === 'later' || r.status === 'closed') return { t: `עסקה עם ${b} ✓`, s: dm(r.at) + (r.amount ? ' · ' + money(r.amount) : ''), pill: ['5 מטבעות', ''], add: true, rev: true };
  if (r.status === 'no') return { t: `פנית ל${b} ב-${dm(r.at)}`, s: r.decidedBy === 'fan' ? 'עדכנת שלא סגרתם.' : 'העסק סימן שלא נסגרה עסקה. זה לא נכון?', pill: ['לא נסגרה', 'g'], still: r.decidedBy !== 'admin' && 'בעצם כן סגרנו' };
  if (r.status === 'dispute') return { t: `פנית ל${b} ב-${dm(r.at)}`, s: 'עדכנת שבוצעה עסקה והעסק סימן אחרת. אנחנו בודקים ונחזור אליך. קבלה תעזור לנו.', pill: ['בבדיקה', 'y'], add: true };
  return null;
}

// הקטנה במכשיר לפני שליחה: צד ארוך 1600, JPEG. מחזיר base64 בלי הקידומת
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8).split(',')[1];
  } finally { URL.revokeObjectURL(url); }
}

// bizId + compact - בתוך כרטיס העסק: רק הפניות הפתוחות לעסק הזה ("איך זה נגמר?"), בלי הסיכום ובלי "עוד אין"
export function mountDeals({ root, api, onCount, onChange, bizId, compact, onlyId }) {
  if (!document.getElementById('fdCss')) { const s = document.createElement('style'); s.id = 'fdCss'; s.textContent = CSS; document.head.append(s); }
  let rows = [], coins = 0, loaded = false, err = '', busy = '', st = {};   // st[id] = { done, amt, prob, reason, text, msg, err }
  const S = (id) => (st[id] = st[id] || {});
  async function load() {
    try {
      const j = await api({ action: 'mine' });
      if (!j || !j.ok) throw new Error((j && j.error) || 'x');
      coins = j.coins || 0;
      rows = (j.rows || []).filter((r) => (onlyId ? r.id === onlyId : !bizId || (r.bizId === bizId && (needsAnswer(r) || (r.kind === 'sale' && ['fanSaid', 'dispute'].includes(r.status)))))); err = '';
    } catch (e) { err = 'לא הצלחנו לטעון עכשיו. בדקו את החיבור ונסו שוב.'; }
    loaded = true; draw();
  }
  function rowHtml(r) {
    const v = view(r); if (!v) return '';
    const s = S(r.id), id = esc(r.id), dis = busy === r.id ? ' disabled' : '';
    let h = `<div class="fd-row${v.ask || v.pill?.[1] === 'y' ? ' w' : ''}"><div class="fd-t">${v.t}</div><span class="fd-s">${v.s}</span>${v.pill ? `<span class="fd-ok ${v.pill[1]}">${v.pill[0]}</span>` : ''}`;
    if (v.ask) {
      const [y, n, x] = Q[v.ask];
      if (!s.done) h += `<div class="fd-btns"><button class="fd-b f" data-pick="${id}"${dis}>${y}</button>${n ? `<button class="fd-b" data-say="no" data-id="${id}"${dis}>${n}</button>` : ''}${x ? `<button class="fd-b" data-say="${v.ask === 'just' ? 'just' : 'notyet'}" data-id="${id}"${dis}>${x}</button>` : ''}</div>`;
    } else if (v.still && !s.done) h += `<div class="fd-btns"><button class="fd-b" data-pick="${id}"${dis}>${v.still}</button></div>`;
    if (s.done) {
      h += `<input class="fd-in" type="text" inputmode="decimal" placeholder="כמה יצא? (לא חובה)" data-amt="${id}" value="${esc(s.amt || '')}" aria-label="הסכום">
        <label class="fd-file"><input type="file" accept="image/*" data-file="${id}">${s.file ? 'צורפה תמונה ✓ להחליף' : 'לצרף קבלה או תמונה (לא חובה)'}</label>
        <div class="fd-btns"><button class="fd-b f" data-say="done" data-id="${id}"${dis}>${busy === r.id ? 'שולח…' : 'שליחה'}</button><button class="fd-b" data-back="${id}">ביטול</button></div>`;
    } else if (v.add && !s.rev) h += `<button class="fd-lk" data-pick="${id}">${r.files ? `${r.files === 1 ? 'צורפה תמונה אחת' : `צורפו ${r.files} תמונות`}. להוסיף עוד` : 'להוסיף סכום או קבלה'}</button>`;
    if (v.rev && !s.done) {
      const w = r.review;
      if (w && w.coins && !s.rev) h += `<div class="fd-msg">${'★'.repeat(w.stars)}${'☆'.repeat(5 - w.stars)} ${esc(w.text)}<br>תודה על הביקורת, קיבלת עליה ${w.coins} מטבעות.</div>`;
      else if (!s.rev) h += `<div class="fd-btns"><button class="fd-b f" data-rev="${id}">${w ? 'להוסיף כמה מילים ולקבל 2 מטבעות' : 'לכתוב ביקורת ולקבל 2 מטבעות'}</button></div>`;
      else h += `<div class="fd-stars" role="group" aria-label="כמה כוכבים">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" data-id="${id}" aria-label="${n} מתוך 5" aria-pressed="${s.stars === n}">${n <= (s.stars || 0) ? '★' : '☆'}</button>`).join('')}</div>
        <textarea class="fd-in" rows="3" maxlength="1000" placeholder="איך היה? כמה מילים על השירות" data-rtext="${id}" aria-label="הביקורת">${esc(s.rtext || '')}</textarea>
        <span class="fd-s">2 המטבעות הם על כוכבים וגם כמה מילים. כוכבים בלי מילים נשמרים בלי מטבעות.</span>
        <div class="fd-btns"><button class="fd-b f" data-revsend="${id}"${dis}>שליחה</button><button class="fd-b" data-unrev="${id}">ביטול</button></div>`;
    }
    if (s.msg) h += `<div class="fd-msg">${esc(s.msg)}</div>`;
    if (s.err) h += `<div class="fd-err" role="alert">${esc(s.err)}</div>`;
    if (r.problem && !s.prob && !s.msg) h += `<div class="fd-msg">דיווחת על בעיה ב-${dm(r.problem.at)}. נחזור אליך ב"הודעות".</div>`;
    if (s.prob) {
      h += `<div class="fd-rs">${REASONS[r.kind].map((x) => `<button type="button" data-reason="${esc(x)}" data-id="${id}" class="${s.reason === x ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>
        <textarea class="fd-in" rows="3" placeholder="ספרו לנו מה קרה" data-text="${id}" aria-label="מה קרה">${esc(s.text || '')}</textarea>
        <div class="fd-btns"><button class="fd-b f" data-send="${id}"${dis}>שליחה</button><button class="fd-b" data-unprob="${id}">ביטול</button></div>`;
    } else if (!v.noProb) h += `<button class="fd-lk" data-prob="${id}">בעיה בקבלת ההטבה?</button>`;
    return h + '</div>';
  }
  function draw() {
    if (compact && (!loaded || err || !rows.length)) { root.innerHTML = ''; return; }
    if (!loaded) { root.innerHTML = '<div class="fd-empty">טוען…</div>'; return; }
    if (err) { root.innerHTML = `<div class="fd-empty">${esc(err)}<div class="fd-btns" style="justify-content:center"><button class="fd-b" data-reload>לנסות שוב</button></div></div>`; return; }
    const shown = rows.filter((r) => view(r));
    const earn = shown.filter((r) => r.coins).length, wait = shown.filter(needsAnswer).length;
    if (onCount) onCount(wait);
    if (compact) { root.innerHTML = `<div class="fd">${shown.map(rowHtml).join('')}</div>`; return; }
    let h = `<div class="fd"><div class="fd-sum"><b>${coins}</b><span>${coins === 1 ? 'מטבע אחד' : 'מטבעות'} ${earn === 1 ? 'מעסקה אחת' : `מ-${earn} עסקאות`}<small>5 מטבעות על כל קנייה שהעסק אישר, ועוד 2 על ביקורת עם כוכבים וכמה מילים.</small></span></div>`;
    h += shown.length ? shown.map(rowHtml).join('') : '<div class="fd-empty">עוד אין עסקאות.<br>בכרטיס של עסק בחנות: "קוד לקנייה בקופה". בעל מקצוע: פונים אליו מהכרטיס בוואטסאפ או בטלפון, והפנייה תופיע כאן.</div>';
    root.innerHTML = h + '</div>';
  }
  async function say(id, outcome) {
    if (busy) return;
    const s = S(id), amt = outcome === 'done' ? s.amt || '' : '', was = rows.find((r) => r.id === id) || {};
    if (amt && !(Number(amt.replace(/[,₪\s]/g, '')) > 0)) { s.err = 'סכום במספרים, או להשאיר ריק.'; draw(); return; }
    busy = id; s.err = ''; draw();
    try {
      const j = await api({ action: 'fanSay', id, outcome, amount: amt });
      if (!j || !j.ok) throw new Error();
      let bad = '';
      if (outcome === 'done' && s.file) { const u = await api({ action: 'file', id, data: s.file }).catch(() => null); if (u && u.ok) j.deal.files = u.files; else bad = u && u.error === 'too_many_files' ? ' כבר צורפו 5 תמונות, אז האחרונה לא נוספה.' : ' התמונה לא נשלחה, אפשר לנסות שוב מכאן.'; }
      rows = rows.map((r) => (r.id === id ? j.deal : r));
      s.done = false; s.amt = ''; s.file = '';
      s.msg = (outcome === 'done' ? (['later', 'closed', 'dispute', 'fanSaid'].includes(was.status) ? 'נשמר, תודה.' : was.status === 'no' && j.deal.status === 'dispute' ? 'קיבלנו. נבדוק מול העסק ונחזור אליך.' : 'תודה! ביקשנו מהעסק לאשר. המטבעות נכנסים אחרי האישור.') : outcome === 'notyet' ? 'בסדר, נשאל שוב בהמשך. אפשר לעדכן כאן בכל רגע.' : 'תודה על העדכון.') + bad;
      if (onChange) onChange(j.deal);
    } catch (e) { s.err = 'לא נשמר - נסו שוב.'; }
    busy = ''; draw();
  }
  async function sendReview(id) {
    const s = S(id); if (busy) return;
    if (!s.stars) { s.err = 'בוחרים כמה כוכבים ואז שולחים.'; draw(); return; }
    busy = id; s.err = ''; draw();
    try {
      const j = await api({ action: 'review', id, stars: s.stars, text: s.rtext || '' });
      if (!j || !j.ok) throw new Error();
      const old = (rows.find((r) => r.id === id) || {}).review;
      coins += (j.deal.review.coins || 0) - ((old && old.coins) || 0);
      rows = rows.map((r) => (r.id === id ? { ...j.deal, files: r.files } : r)); s.rev = false;
      s.msg = j.deal.review.coins ? '' : 'הכוכבים נשמרו. כמה מילים, ומקבלים גם 2 מטבעות.';
    } catch (e) { s.err = 'לא נשמר - נסו שוב.'; }
    busy = ''; draw();
  }
  async function sendProblem(id) {
    const s = S(id); s.text = (root.querySelector(`[data-text="${id}"]`) || {}).value || s.text || '';
    if (!s.reason && !s.text.trim()) { s.err = 'בחרו סיבה או כתבו מה קרה.'; draw(); return; }
    busy = id; s.err = ''; draw();
    try {
      const j = await api({ action: 'problem', id, reason: s.reason || '', text: s.text });
      if (!j || !j.ok) throw new Error();
      rows = rows.map((r) => (r.id === id ? { ...r, problem: { reason: s.reason || '', at: Date.now() } } : r));
      s.prob = false; s.reason = ''; s.text = ''; s.msg = 'קיבלנו. נבדוק מול העסק ונחזור אליך ב"הודעות".';
    } catch (e) { s.err = 'לא נשלח - נסו שוב.'; }
    busy = ''; draw();
  }
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    const d = t.dataset;
    if (d.reload !== undefined) { loaded = false; draw(); load(); return; }
    if (d.pick) { S(d.pick).done = true; S(d.pick).msg = ''; draw(); return; }
    if (d.back) { Object.assign(S(d.back), { done: false, file: '', err: '' }); draw(); return; }
    if (d.rev) { const s = S(d.rev), w = (rows.find((r) => r.id === d.rev) || {}).review; Object.assign(s, { rev: true, msg: '', stars: (w && w.stars) || 0, rtext: (w && w.text) || '' }); draw(); return; }
    if (d.star) { S(d.id).stars = Number(d.star); S(d.id).err = ''; draw(); const e2 = root.querySelector(`[data-star="${d.star}"][data-id="${d.id}"]`); if (e2) e2.focus(); return; }
    if (d.unrev) { Object.assign(S(d.unrev), { rev: false, err: '' }); draw(); return; }
    if (d.revsend) { sendReview(d.revsend); return; }
    if (d.say) { say(d.id, d.say); return; }
    if (d.prob) { S(d.prob).prob = true; S(d.prob).msg = ''; draw(); return; }
    if (d.unprob) { S(d.unprob).prob = false; S(d.unprob).err = ''; draw(); return; }
    if (d.reason) { const s = S(d.id); s.text = (root.querySelector(`[data-text="${d.id}"]`) || {}).value || ''; s.reason = s.reason === d.reason ? '' : d.reason; draw(); return; }
    if (d.send) { sendProblem(d.send); }
  });
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.amt) S(t.dataset.amt).amt = t.value;
    if (t.dataset.text) S(t.dataset.text).text = t.value;
    if (t.dataset.rtext) S(t.dataset.rtext).rtext = t.value;
  });
  root.addEventListener('change', async (e) => {
    const id = e.target.dataset.file, f = e.target.files && e.target.files[0]; if (!id || !f) return;
    const s = S(id);
    try { s.file = await shrink(f); s.err = ''; } catch (x) { s.file = ''; s.err = 'אי אפשר לפתוח את התמונה הזאת. אפשר לצלם מסך ולצרף.'; }
    draw();
  });
  draw(); load();
  return { reload: () => { loaded = false; draw(); load(); } };
}
