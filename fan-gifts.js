// ══ §1045 — "מטבעות ומתנות" לאוהד (§616). חלק מלשונית "העסקאות שלי" (fan-deals.js מחליף בין השניים) ═══════
// יתרה ← הבקשות שלי ← המתנות ← כל התנועות. הנתונים מהוורקר (/deals-fan, actions gift* - worker/src/gifts.js), אותו מתג של העסקאות.
// לוקחים מתנה: מבקשים ← Yellow Zone מאשר (עד 7 ימים) ← 60 יום לבוא לעסק, ובקופה פותחים קוד של 15 דק'.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dm = (ts) => { const d = new Date(ts); return d.getDate() + '.' + (d.getMonth() + 1); };
const coinsT = (n) => (n === 1 ? 'מטבע אחד' : n + ' מטבעות');
const CSS = `
.fg-h{font-size:16px;font-weight:900;margin:18px 0 8px;color:var(--text,#0A2A66)}
.fg-s{font-size:14px;font-weight:800;margin:12px 0 6px;opacity:.8}
.fg-g{display:flex;gap:12px;align-items:flex-start}.fg-g>div{flex:1;min-width:0}
.fg-im{width:76px;height:76px;border-radius:12px;object-fit:cover;flex:none;background:#EEF3FB}
.fg-c{font-size:15px;font-weight:900;white-space:nowrap}
.fg-code{direction:ltr;text-align:center;font-size:48px;font-weight:900;letter-spacing:.25em;padding:12px 0 12px .25em;background:#FFD400;color:#0A2A66;border-radius:16px;margin:10px 0 6px}
.fg-lg{display:flex;gap:10px;font-size:14px;line-height:1.5;padding:8px 0;border-top:1px solid var(--border,#E7E7E0)}.fg-lg:first-of-type{border:0}.fg-lg span:first-child{min-width:42px;opacity:.75}.fg-lg b{margin-inline-start:auto;white-space:nowrap}
.fg-d summary{cursor:pointer;font-size:15px;font-weight:800;padding:12px 0;min-height:44px}
`;
const ERR = { coins: 'אין מספיק מטבעות למתנה הזאת.', gone: 'המתנה הזאת נגמרה.', asked: 'כבר ביקשת את המתנה הזאת. מחכים לאישור.', frozen: 'המטבעות שלך בבדיקה, ובינתיים אי אפשר לבקש מתנה.', adult: 'המתנה הזאת מגיל 18.', no_birth: 'המתנה מגיל 18, וחסר תאריך לידה בפרופיל שלך. אפשר לכתוב לנו מהתפריט.', parent: 'עד גיל 18 צריך אישור הורה. אפשר לכתוב לנו מהתפריט.', busy: 'לא הצלחנו להביא קוד. נסו שוב.', not_allowed: 'משהו השתנה בינתיים. רעננו את הדף.' };

export function mountGifts({ root, api, onCoins }) {
  if (!document.getElementById('fgCss')) { const s = document.createElement('style'); s.id = 'fgCss'; s.textContent = CSS; document.head.append(s); }
  let P = null, err = '', busy = false, ask = '', bad = '', badText = '', msg = '', rowErr = '';   // ask = מתנה שמאשרים, bad = בקשה שמדווחים עליה
  let timer = null;
  const alive = () => root.isConnected && !!root.closest('body');
  async function load(quiet) {
    try {
      const j = await api({ action: 'gifts' }); if (!j || !j.ok) throw new Error((j && j.error) || 'x');
      P = j; err = ''; if (onCoins) onCoins(j.coins);
    } catch (e) { if (!quiet) err = 'לא הצלחנו לטעון עכשיו. בדקו את החיבור ונסו שוב.'; }
    draw();
  }
  async function go(body, okMsg) {
    if (busy) return false;
    busy = true; rowErr = ''; msg = ''; draw();
    let ok = false;
    try {
      const j = await api(body);
      if (j && j.ok) { ok = true; if (j.gifts) { P = j; if (onCoins) onCoins(j.coins); } else if (j.req) P.reqs = P.reqs.map((r) => (r.id === j.req.id ? j.req : r)); msg = okMsg || ''; }
      else { rowErr = ERR[j && j.error] || 'לא נשמר - נסו שוב.'; }
    } catch (e) { rowErr = 'אין חיבור - נסו שוב.'; }
    busy = false; draw(); return ok;
  }
  const left = (exp) => { const s = Math.max(0, Math.round((exp - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function reqHtml(r) {
    const id = esc(r.id), dis = busy ? ' disabled' : '', code = r.status === 'ok' && r.code && r.code.exp > Date.now() ? r.code : null;
    const T = { new: ['מחכה לאישור', 'y', `ביקשת ב-${dm(r.at)}. עונים עד 7 ימים, ב"הודעות".`], ok: ['אושרה', '', `לוקחים ב${esc(r.bizName)} עד ${dm(r.takeBy)}.`], bad: ['בבדיקה', 'y', 'אנחנו מבררים מול העסק ונחזור אליך.'], taken: ['קיבלת', 'g', `ב-${dm(r.takenAt)}, ב${esc(r.bizName)}.`], no: ['לא אושרה', 'g', `${esc(r.why)}. המטבעות חזרו אליך.`], back: ['בוטלה', 'g', `${esc(r.why)}. המטבעות חזרו אליך.`] }[r.status];
    let h = `<div class="fd-row${['ok', 'new', 'bad'].includes(r.status) ? ' w' : ''}"><div class="fd-t">${esc(r.name)}</div><span class="fd-s">${T[2]}</span><span class="fd-ok ${T[1]}">${T[0]}</span>`;
    if (r.status === 'new') h += `<button class="fd-lk" data-cancel="${id}"${dis}>לבטל את הבקשה</button>`;
    if (r.status === 'ok') {
      if (r.note) h += `<span class="fd-s">${esc(r.note)}</span>`;
      h += code ? `<div class="fg-code" aria-label="הקוד">${esc(code.code)}</div><span class="fd-s" data-left="${code.exp}">תקף עוד ${left(code.exp)} דקות</span><span class="fd-s">אומרים את הקוד בקופה, והעובד רואה מה לתת לך.</span>`
        : `<div class="fd-btns"><button class="fd-b f" data-code="${id}"${dis}>אני בעסק, לפתוח קוד</button></div><span class="fd-s">פותחים רק ליד הקופה. הקוד תקף 15 דקות.</span>`;
      h += bad === r.id ? `<textarea class="fd-in" rows="3" maxlength="500" placeholder="מה קרה בעסק?" data-btext aria-label="מה קרה">${esc(badText)}</textarea><div class="fd-btns"><button class="fd-b f" data-badsend="${id}"${dis}>שליחה</button><button class="fd-b" data-unbad>ביטול</button></div>` : `<button class="fd-lk" data-bad="${id}">העסק לא נתן את המתנה?</button>`;
    }
    return h + '</div>';
  }
  function giftHtml(g) {
    const id = esc(g.id), miss = g.cost - P.coins, young = g.adult && P.age18 === false, asked = P.reqs.some((r) => r.giftId === g.id && r.status === 'new');
    const can = miss <= 0 && g.left > 0 && !young && !asked && !P.frozenUntil;
    const no = asked ? 'ביקשת, מחכה לאישור' : g.left < 1 ? 'נגמרה' : young ? 'מגיל 18' : miss > 0 ? `חסרים לך ${coinsT(miss)}` : '';
    let h = `<div class="fd-row"><div class="fg-g">${g.img ? `<img class="fg-im" src="${esc(g.img)}" alt="" loading="lazy">` : ''}<div><div class="fd-t">${esc(g.name)}</div><span class="fd-s">${g.kind === 'voucher' ? 'שובר ל' : 'לוקחים ב'}${esc(g.bizName)}${g.adult ? ' · מגיל 18' : ''}</span>${g.inc ? `<span class="fd-s">כולל: ${esc(g.inc)}</span>` : ''}${g.note ? `<span class="fd-s">${esc(g.note)}</span>` : ''}${no ? `<span class="fd-ok g">${no}</span>` : ''}</div><span class="fg-c">${coinsT(g.cost)}</span></div>`;
    if (ask === g.id && can) h += `<div class="fd-msg">לבקש ${esc(g.name)} ב-${coinsT(g.cost)}? יישארו לך ${coinsT(P.coins - g.cost)}.</div><div class="fd-btns"><button class="fd-b f" data-yes="${id}"${busy ? ' disabled' : ''}>${busy ? 'שולח…' : 'כן, לבקש'}</button><button class="fd-b" data-unask>ביטול</button></div>`;
    else if (can) h += `<div class="fd-btns"><button class="fd-b f" data-ask="${id}">לבקש את ${g.kind === 'voucher' ? 'השובר' : 'המתנה'}</button></div>`;
    return h + '</div>';
  }
  // שתי קבוצות: מה ש-Yellow Zone נותן, ומה שהעסקים נותנים (מתנות ושוברים). קבוצה ריקה לא מוצגת
  const groups = () => [['yz', 'מ-Yellow Zone'], ['biz', 'מהעסקים שלנו']].map(([k, l]) => { const L = P.gifts.filter((g) => (g.from === 'yz' ? 'yz' : 'biz') === k); return L.length ? `<div class="fg-s">${l}</div>${L.map(giftHtml).join('')}` : ''; }).join('');
  function draw() {
    if (!P) { root.innerHTML = `<div class="fd-empty">${err ? `${esc(err)}<div class="fd-btns" style="justify-content:center"><button class="fd-b" data-reload>לנסות שוב</button></div>` : 'טוען…'}</div>`; return; }
    const O = { ok: 0, bad: 1, new: 2 }, open = P.reqs.filter((r) => r.status in O).sort((a, b) => O[a.status] - O[b.status]), old = P.reqs.filter((r) => !(r.status in O));
    let h = `<div class="fd-sum"><b><bdi>${P.coins}</bdi></b><span>${P.coins === 1 ? 'מטבע אחד' : 'מטבעות'} אצלך<small>5 על כל קנייה שהעסק אישר, ועוד 2 על ביקורת עם כוכבים וכמה מילים.</small></span></div>`;
    if (P.frozenUntil) h += `<div class="fd-err">המטבעות שלך בבדיקה עד ${dm(P.frozenUntil)}. בינתיים אי אפשר לבקש מתנה.</div>`;
    if (msg) h += `<div class="fd-msg" role="status">${esc(msg)}</div>`;
    if (rowErr) h += `<div class="fd-err" role="alert">${esc(rowErr)}</div>`;
    if (open.length) h += `<div class="fg-h">המתנות שלי</div>${open.map(reqHtml).join('')}`;
    h += `<div class="fg-h">מתנות ושוברים</div>${P.gifts.length ? groups() : '<div class="fd-empty">עוד אין מתנות. המטבעות נשמרים לך.</div>'}`;
    if (old.length) h += `<details class="fg-d"${root.querySelector('[data-old][open]') ? ' open' : ''} data-old><summary>מתנות קודמות (${old.length})</summary>${old.map(reqHtml).join('')}</details>`;
    h += `<details class="fg-d"${root.querySelector('[data-led][open]') ? ' open' : ''} data-led><summary>כל התנועות במטבעות</summary>${P.ledger.length ? P.ledger.map((x) => `<div class="fg-lg"><span>${dm(x.at)}</span><span>${esc(x.t)}</span><b><bdi>${x.n > 0 ? '+' : ''}${x.n}</bdi></b></div>`).join('') : '<p class="fd-s">עוד אין תנועות.</p>'}</details>`;
    root.innerHTML = h;
    const live = P.reqs.some((r) => r.status === 'ok' && r.code && r.code.exp > Date.now());
    if (live && !timer) { let n = 0; timer = setInterval(tick, 1000); function tick() {
      if (!alive()) { clearInterval(timer); timer = null; return; }
      const e = root.querySelector('[data-left]'); if (!e) return;
      if (Number(e.dataset.left) <= Date.now()) { clearInterval(timer); timer = null; draw(); return; }
      e.textContent = 'תקף עוד ' + left(Number(e.dataset.left)) + ' דקות';
      if (++n % 10 === 0 && !busy && !bad && document.visibilityState === 'visible') load(true);   // העובד סימן "נתתי"
    } } else if (!live && timer) { clearInterval(timer); timer = null; }
  }
  root.addEventListener('click', async (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const D = t.dataset;
    if ('reload' in D) { err = ''; draw(); load(); return; }
    if (D.ask) { ask = D.ask; msg = rowErr = ''; draw(); return; }
    if ('unask' in D) { ask = ''; draw(); return; }
    if (D.yes) { if (await go({ action: 'giftAsk', giftId: D.yes }, 'הבקשה נשלחה ✓ עונים עד 7 ימים, ותהיה לך הודעה.')) ask = ''; draw(); root.scrollIntoView({ block: 'start' }); return; }
    if (D.cancel) { go({ action: 'giftCancel', id: D.cancel }, 'הבקשה בוטלה, והמטבעות חזרו.'); return; }
    if (D.code) { go({ action: 'giftCode', id: D.code }); return; }
    if (D.bad) { bad = D.bad; badText = ''; draw(); return; }
    if ('unbad' in D) { bad = ''; draw(); return; }
    if (D.badsend) { if (!badText.trim()) { rowErr = 'כותבים מה קרה ואז שולחים.'; draw(); return; } if (await go({ action: 'giftProblem', id: D.badsend, text: badText }, 'קיבלנו. נברר מול העסק ונחזור אליך ב"הודעות".')) { bad = ''; draw(); } }
  });
  root.addEventListener('input', (e) => { if ('btext' in e.target.dataset) badText = e.target.value; });
  draw(); load();
}
