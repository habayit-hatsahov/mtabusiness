// ══ §867 — "העסקאות שלי" לאוהד ("האזור שלי") ════════════════════════════════════════════════
// כל העסקאות שלו: קוד לקנייה בקופה ופנייה לבעל מקצוע - מהרגע שפנה (רמי, 15.12). בפנייה האוהד מעדכן "איך זה נגמר?"
// (בוצעה + סכום לא חובה / לא בוצעה / עוד לא), וזה דוחף את בעל העסק לאשר. מטבעות רק כשהעסק סימן שבוצעה.
// "בעיה בקבלת ההטבה?" בכל עסקה ובכל מצב - סיבה + מלל חופשי (נוחת ב"פניות").
// ספירת המטבעות והמתנות - בשלב 5 (תקנון מאושר). עד אז: כמה עסקאות מזכות.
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
.fd-empty{background:var(--card-bg,#fff);border:1.5px solid var(--border,#E7E7E0);border-radius:16px;padding:18px;text-align:center;font-size:14px;line-height:1.6;color:var(--text-sm,#3A4C7A)}
`;

// מה האוהד רואה בכל מצב
function view(r) {
  const b = esc(r.bizName);
  if (r.kind === 'store') {
    if (r.status === 'code') return { t: `קוד לקנייה בקופה ב${b}`, s: `תקף עד ${hm(r.exp)}`, pill: ['קוד פתוח', 'y'] };
    if (r.status === 'eligible') return { t: `ההטבה אושרה ב${b} ✓`, s: `${dm(r.at)} · מחכים שהעסק יעדכן שבוצעה עסקה`, pill: ['מחכה לעסק', 'y'] };
    if (r.status === 'later' || r.status === 'closed') return { t: `קנית ב${b} ✓`, s: dm(r.at) + (r.amount ? ' · ' + money(r.amount) : ''), pill: ['מזכה במטבעות', ''] };
    if (r.status === 'no') return { t: `קוד ב${b}`, s: `${dm(r.at)} · העסק סימן שלא בוצעה קנייה`, pill: ['לא בוצעה', 'g'] };
    return null;   // קוד שפג - בלי שורה
  }
  const said = r.fanSaid && r.fanSaid.outcome;
  if (r.status === 'lead') return { t: `פנית ל${b} ב-${dm(r.at)}`, s: said === 'notyet' ? 'עדכנת "עוד לא". איך זה נגמר?' : said === 'no' ? 'עדכנת שלא בוצעה עסקה. משהו השתנה?' : 'איך זה נגמר?', ask: true };
  if (r.status === 'fanSaid') return { t: `פנית ל${b} ב-${dm(r.at)}`, s: 'עדכנת שבוצעה עסקה' + (r.fanSaid.amount ? ' ב-' + money(r.fanSaid.amount) : '') + '. מחכים לאישור של העסק.', pill: ['מחכה לעסק', 'y'] };
  if (r.status === 'later' || r.status === 'closed') return { t: `עסקה עם ${b} ✓`, s: dm(r.at) + (r.amount ? ' · ' + money(r.amount) : ''), pill: ['מזכה במטבעות', ''] };
  if (r.status === 'no') return { t: `פנית ל${b} ב-${dm(r.at)}`, s: 'העסק סימן שלא בוצעה עסקה. אם בוצעה - עדכנו אותנו.', pill: ['לא בוצעה', 'g'], ask: true, askDoneOnly: true };
  if (r.status === 'dispute') return { t: `פנית ל${b} ב-${dm(r.at)}`, s: 'עדכנת שבוצעה עסקה והעסק סימן אחרת. אנחנו בודקים ונחזור אליך.', pill: ['בבדיקה', 'y'] };
  return null;
}

// bizId + compact - בתוך כרטיס העסק: רק הפניות הפתוחות לעסק הזה ("איך זה נגמר?"), בלי הסיכום ובלי "עוד אין"
export function mountDeals({ root, api, onCount, bizId, compact }) {
  if (!document.getElementById('fdCss')) { const s = document.createElement('style'); s.id = 'fdCss'; s.textContent = CSS; document.head.append(s); }
  let rows = [], loaded = false, err = '', busy = '', st = {};   // st[id] = { done, amt, prob, reason, text, msg, err }
  const S = (id) => (st[id] = st[id] || {});
  async function load() {
    try {
      const j = await api({ action: 'mine' });
      if (!j || !j.ok) throw new Error((j && j.error) || 'x');
      rows = (j.rows || []).filter((r) => !bizId || (r.bizId === bizId && r.kind === 'sale' && ['lead', 'fanSaid', 'dispute'].includes(r.status))); err = '';
    } catch (e) { err = 'לא הצלחנו לטעון עכשיו. בדקו את החיבור ונסו שוב.'; }
    loaded = true; draw();
  }
  function rowHtml(r) {
    const v = view(r); if (!v) return '';
    const s = S(r.id), id = esc(r.id), dis = busy === r.id ? ' disabled' : '';
    let h = `<div class="fd-row${v.ask || v.pill?.[1] === 'y' ? ' w' : ''}"><div class="fd-t">${v.t}</div><span class="fd-s">${v.s}</span>${v.pill ? `<span class="fd-ok ${v.pill[1]}">${v.pill[0]}</span>` : ''}`;
    if (v.ask) {
      if (s.done) {
        h += `<input class="fd-in" type="text" inputmode="decimal" placeholder="כמה יצא? (לא חובה)" data-amt="${id}" value="${esc(s.amt || '')}" aria-label="הסכום">
          <div class="fd-btns"><button class="fd-b f" data-say="done" data-id="${id}"${dis}>שליחה</button><button class="fd-b" data-back="${id}">ביטול</button></div>`;
      } else {
        h += `<div class="fd-btns"><button class="fd-b f" data-pick="${id}"${dis}>בוצעה עסקה</button>${v.askDoneOnly ? '' : `<button class="fd-b" data-say="no" data-id="${id}"${dis}>לא בוצעה</button><button class="fd-b" data-say="notyet" data-id="${id}"${dis}>עוד לא</button>`}</div>`;
      }
    }
    if (s.msg) h += `<div class="fd-msg">${esc(s.msg)}</div>`;
    if (s.err) h += `<div class="fd-err" role="alert">${esc(s.err)}</div>`;
    if (r.problem && !s.prob && !s.msg) h += `<div class="fd-msg">דיווחת על בעיה ב-${dm(r.problem.at)}. נחזור אליך ב"הודעות".</div>`;
    if (s.prob) {
      h += `<div class="fd-rs">${REASONS[r.kind].map((x) => `<button type="button" data-reason="${esc(x)}" data-id="${id}" class="${s.reason === x ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>
        <textarea class="fd-in" rows="3" placeholder="ספרו לנו מה קרה" data-text="${id}" aria-label="מה קרה">${esc(s.text || '')}</textarea>
        <div class="fd-btns"><button class="fd-b f" data-send="${id}"${dis}>שליחה</button><button class="fd-b" data-unprob="${id}">ביטול</button></div>`;
    } else h += `<button class="fd-lk" data-prob="${id}">בעיה בקבלת ההטבה?</button>`;
    return h + '</div>';
  }
  function draw() {
    if (compact && (!loaded || err || !rows.length)) { root.innerHTML = ''; return; }
    if (!loaded) { root.innerHTML = '<div class="fd-empty">טוען…</div>'; return; }
    if (err) { root.innerHTML = `<div class="fd-empty">${esc(err)}<div class="fd-btns" style="justify-content:center"><button class="fd-b" data-reload>לנסות שוב</button></div></div>`; return; }
    const shown = rows.filter((r) => view(r));
    const earn = shown.filter((r) => r.coins).length, wait = shown.filter((r) => r.status === 'lead').length;
    if (onCount) onCount(wait);
    if (compact) { root.innerHTML = `<div class="fd">${shown.map(rowHtml).join('')}</div>`; return; }
    let h = `<div class="fd"><div class="fd-sum"><b>${earn}</b><span>עסקאות שמזכות אותך במטבעות<small>מטבעות נצברים על כל קנייה בהטבה שהעסק אישר. הספירה והמתנות - בקרוב.</small></span></div>`;
    h += shown.length ? shown.map(rowHtml).join('') : '<div class="fd-empty">עוד אין עסקאות.<br>בכרטיס של עסק בחנות: "קוד לקנייה בקופה". בעל מקצוע: פונים אליו מהכרטיס בוואטסאפ או בטלפון, והפנייה תופיע כאן.</div>';
    root.innerHTML = h + '</div>';
  }
  async function say(id, outcome) {
    const s = S(id), amt = outcome === 'done' ? (root.querySelector(`[data-amt="${id}"]`) || {}).value || '' : '';
    busy = id; s.err = ''; draw();
    try {
      const j = await api({ action: 'fanSay', id, outcome, amount: amt });
      if (!j || !j.ok) throw new Error();
      rows = rows.map((r) => (r.id === id ? j.deal : r));
      s.done = false; s.amt = '';
      s.msg = outcome === 'done' ? 'תודה! ביקשנו מהעסק לאשר. המטבעות נכנסים אחרי האישור.' : outcome === 'no' ? 'תודה על העדכון.' : 'בסדר, נשאל שוב בהמשך. אפשר לעדכן כאן בכל רגע.';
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
    if (d.back) { S(d.back).done = false; draw(); return; }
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
  });
  draw(); load();
  return { reload: () => { loaded = false; draw(); load(); } };
}
