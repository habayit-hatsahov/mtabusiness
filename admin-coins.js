// ══ §1045 — מרכז הניהול · "מטבעות ומתנות" (לשונית בתוך "עסקאות", admin-deals.js) ═══════════════════════
// רמי (20.12): "חשוב לי שגם ננהל פה את כל המטבעות והמתנות". בקשות / מטבעות של אוהדים / מתנות ומלאי.
// הנתונים: הוורקר (/deals-admin: coins, giftSet, coinMove, coinFreeze - worker/src/gifts.js). היתרה מחושבת בשרת, אותה יתרה שהאוהד רואה.
const DAY = 24 * 3600e3;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dt = (v) => (v ? new Date(v).toLocaleDateString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: '2-digit' }) : '-');
const RST = { new: ['מחכה לאישור שלך', 'y'], ok: ['אושרה, האוהד עוד לא לקח', 'b'], bad: ['העסק לא נתן את המתנה', 'y'], taken: ['נלקחה', ''], no: ['לא אושרה, המטבעות חזרו', ''], back: ['בוטלה, המטבעות חזרו', ''] };
const ERR = { no_why: 'חייבים לכתוב סיבה. האוהד רואה אותה.', no_stock: 'אין במלאי, אי אפשר לאשר.', bad_n: 'כותבים כמה מטבעות, במספר (עד 1,000).', not_allowed: 'הבקשה השתנתה בינתיים. לחץ "רענון".' };
const daysTo = (t) => Math.ceil((t - Date.now()) / DAY);
const inDays = (n, what) => (n < 0 ? `עבר הזמן ${what}` : n <= 1 ? `יום אחרון ${what}` : `נשארו ${n} ימים ${what}`);

export function coinsTab({ api, fanOf, redraw }) {
  const V = { tab: 'req', q: '', can: false, open: '', amt: '', why: '', msg: '' };
  let P = null, err = '', busy = false, shown = 100;
  const nameOf = (id) => (fanOf(id) || {}).name || ((P && P.reqs.find((r) => r.memberId === id)) || {}).fanName || 'אוהד';
  const fanRow = (id) => (P.fans.find((f) => f.id === id)) || { id, bal: 0, got: 0, ledger: [], frozenUntil: 0 };
  const ageOf = (id) => { const b = (fanOf(id) || {}).birthDate; if (!/^\d{4}-\d{2}-\d{2}$/.test(b || '')) return null; const [y, m, d] = b.split('-').map(Number), n = new Date(); return n.getFullYear() - y - (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d) ? 1 : 0); };
  const canGet = (f) => (f.frozenUntil ? [] : P.gifts.filter((g) => { const a = ageOf(f.id); return g.on && g.stock - g.held > 0 && g.cost <= f.bal && !(g.adult && a !== null && a < 18); }));
  async function load() {
    busy = true; err = ''; redraw();
    try { const r = await api('/deals-admin', { action: 'coins' }); if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה'); P = r; } catch (e) { err = e.message || String(e); }
    busy = false; redraw();
  }
  async function run(body, okMsg) {
    if (busy) return;
    busy = true; V.msg = ''; redraw();
    let m;
    try { const r = await api('/deals-admin', body); if (r && r.ok) { m = okMsg; V.why = V.amt = ''; } else m = ERR[r && r.error] || 'לא נשמר - נסה שוב.'; } catch (e) { m = 'לא נשמר - נסה שוב.'; }
    if (m === okMsg) { try { const r = await api('/deals-admin', { action: 'coins' }); if (!r || !r.ok) throw 0; P = r; } catch (e) { m += ' הרשימה לא התעדכנה - לחץ "רענון".'; } }
    busy = false; V.msg = m; redraw();
  }
  const b = (a, l, x = '') => `<button class="b" data-c="${a}"${x}${busy ? ' disabled' : ''}>${l}</button>`;
  const why = (ph) => `<input id="yzcWhy" data-ci="why" type="text" maxlength="300" placeholder="${ph}" aria-label="סיבה" value="${esc(V.why)}" style="width:min(420px,100%);margin-top:8px">`;
  function reqHtml(r) {
    const on = V.open === r.id, s = RST[r.status], g = P.gifts.find((x) => x.id === r.giftId), f = fanRow(r.memberId);
    const left = r.status === 'new' ? inDays(daysTo(r.at + 7 * DAY), 'לענות') : r.status === 'ok' ? inDays(daysTo(r.takeBy), 'לקחת') : r.status === 'taken' ? `ב-${dt(r.takenAt)}${r.staff ? ', נתן: ' + esc(r.staff) : ''}` : '';
    let h = '';
    if (on) {
      h = `<div class="bd">${V.msg ? `<div class="ok" role="status">${esc(V.msg)}</div>` : ''}<p class="lg1">${esc(r.name)} · ${r.kind === 'voucher' ? 'שובר' : 'מתנה'} מ${r.from === 'yz' ? '-Yellow Zone' : 'העסק'} · לוקחים ב${esc(r.bizName)} · ${r.cost} מטבעות${r.adult ? ' · מגיל 18' : ''} · ${g ? `במלאי: ${g.stock}, מתוכן שמורות לאוהדים: ${g.held}` : 'המתנה נמחקה מהרשימה'}</p>
        <p class="lg1">היתרה של ${esc(nameOf(r.memberId))} אחרי המתנה הזאת: ${f.bal} מטבעות${f.frozenUntil ? ' · המטבעות מוקפאים' : ''}</p>${r.why ? `<p class="lg1"><b>${esc(r.why)}</b></p>` : ''}<div>${b('gofan', 'המטבעות של האוהד', ` data-f="${esc(r.memberId)}"`)}</div>`;
      if (r.status === 'new') h += `<h4>מה עושים?</h4><div>${g && g.stock > 0 ? b('ok', 'לאשר') : '<span class="mut">אין במלאי, אי אפשר לאשר.</span>'}</div>${why('למה לא? (האוהד יראה את זה)')}<div>${b('no', 'לא לאשר, להחזיר מטבעות')}</div>`;
      if (r.status === 'ok') h += `<h4>פעולות</h4><div>${b('taken', 'האוהד לקח')}</div>${why('למה מבטלים? (האוהד יראה את זה)')}<div>${b('back', 'לבטל ולהחזיר מטבעות')}</div>`;
      if (r.status === 'bad') h += `<h4>אחרי שמבררים מול העסק</h4><div>${b('ok', 'העסק ייתן, להפעיל מחדש')}${b('taken', 'האוהד כן קיבל')}</div>${why('מה לכתוב לאוהד?')}<div>${b('back', 'להחזיר מטבעות')}</div>`;
      h += '</div>';
    }
    return `<div class="li${on ? ' on' : ''}"><button class="lh wd" data-c="open" data-id="${esc(r.id)}" aria-expanded="${on}"><span class="t">${dt(r.at)}</span><span><b>${esc(r.name)}</b><small>${esc(r.bizName)}</small></span><span><b>${esc(nameOf(r.memberId))}</b></span><span class="stc"><span class="st ${s[1]}">${s[0]}</span>${left ? `<small>${left}</small>` : ''}</span><span class="am">${r.cost}</span></button>${h}</div>`;
  }
  function fanHtml(f) {
    const on = V.open === f.id, can = canGet(f), used = f.got - f.bal, next = P.gifts.filter((g) => g.on && g.stock - g.held > 0 && g.cost > f.bal)[0];
    let h = '';
    if (on) h = `<div class="bd">${V.msg ? `<div class="ok" role="status">${esc(V.msg)}</div>` : ''}<h4 style="margin-top:0">מתנות שאפשר לקבל עכשיו</h4>${f.frozenUntil ? `<p class="lg1">המטבעות מוקפאים לבדיקה עד ${dt(f.frozenUntil)}. אי אפשר לבקש מתנה.</p>` : can.length ? can.map((g) => `<p class="lg1">${esc(g.name)} · ${esc(g.bizName)} · ${g.cost} מטבעות</p>`).join('') : '<p class="lg1">עוד אין מספיק מטבעות למתנה.</p>'}${next && !f.frozenUntil ? `<p class="mut" style="margin:4px 0 0">חסרים ${next.cost - f.bal} מטבעות ל${esc(next.name)}</p>` : ''}
      <h4>לתקן ידנית</h4><p class="mut" style="margin:0 0 6px">חייבים לכתוב סיבה. האוהד מקבל הודעה ורואה אותה.</p><input id="yzcAmt" data-ci="amt" type="text" inputmode="numeric" placeholder="כמה" aria-label="כמה מטבעות" style="width:90px" value="${esc(V.amt)}"> ${why('סיבה')}<div>${b('add', 'להוסיף')}${b('sub', 'להוריד')}${b('freeze', f.frozenUntil ? 'לבטל הקפאה' : 'להקפיא לבדיקה (14 יום)')}</div>
      <h4>כל התנועות</h4>${f.ledger.map((x) => `<p class="lg1">${dt(x.at)} · <b><bdi>${x.n > 0 ? '+' : ''}${x.n}</bdi></b> · ${esc(x.t)}</p>`).join('')}</div>`;
    return `<div class="li${on ? ' on' : ''}"><button class="lh cr" data-c="open" data-id="${esc(f.id)}" aria-expanded="${on}"><span><b>${esc(nameOf(f.id))}</b><small>נכנסו ${f.got}, יצאו ${used}</small></span><span class="stc">${f.frozenUntil ? '<span class="st y">מוקפא</span>' : can.length ? `<span class="st b">רשאי לקבל</span><small>${esc(can.map((g) => g.name).join(', '))}</small>` : '<span class="st">עוד לא מספיק</span>'}</span><span class="am">${f.bal}<small>מטבעות</small></span></button>${h}</div>`;
  }
  const count = () => (P ? P.reqs.filter((r) => ['new', 'bad'].includes(r.status)).length : 0);
  function html() {
    if (!P) return err ? `<div class="note">לא נטען: ${esc(err)}</div>` : '<p class="mut">טוען…</p>';
    const fans = P.fans.slice().sort((x, y) => y.bal - x.bal), n = fans.filter((f) => canGet(f).length).length;
    let h = err ? `<div class="note">הרענון נכשל, מוצג מה שנטען קודם: ${esc(err)}</div>` : '';
    h += `<div class="flt"><div>${[['req', `בקשות למתנות${count() ? ` (${count()} לטיפול)` : ''}`], ['fans', 'מטבעות של אוהדים'], ['gifts', 'המתנות והמלאי']].map(([k, l]) => `<button class="b${V.tab === k ? ' on' : ''}" data-c="tab" data-k="${k}">${l}</button>`).join('')}</div></div>
      <p class="mut">${n === 1 ? 'אוהד אחד רשאי' : n ? n + ' אוהדים רשאים' : 'אף אוהד עוד לא רשאי'} לקבל מתנה עכשיו · ${fans.reduce((s, f) => s + f.bal, 0)} מטבעות אצל האוהדים · 5 מטבעות לכל קנייה שאושרה, 2 לביקורת כתובה</p>`;
    if (V.tab === 'req') {
      const O = { bad: 0, new: 1, ok: 2, taken: 3, no: 4, back: 5 }, L = P.reqs.slice().sort((x, y) => O[x.status] - O[y.status] || (O[x.status] < 3 ? x.at - y.at : y.at - x.at));
      h += (L.slice(0, shown).map(reqHtml).join('') || '<p class="mut">עוד אין בקשות למתנות.</p>') + (L.length > shown ? b('more', 'להציג עוד') : '');
    } else if (V.tab === 'fans') {
      const q = V.q.trim().toLowerCase(), L = fans.filter((f) => (!q || nameOf(f.id).toLowerCase().includes(q) || String((fanOf(f.id) || {}).phone || '').includes(q)) && (!V.can || canGet(f).length));
      h += `<div class="flt"><input id="yzcQ" data-ci="q" type="search" placeholder="חיפוש אוהד: שם או טלפון" aria-label="חיפוש אוהד" value="${esc(V.q)}" style="flex:1;min-width:200px"><button class="b${V.can ? ' on' : ''}" data-c="can" aria-pressed="${V.can}">רק מי שרשאי לקבל מתנה</button></div>` + (L.slice(0, shown).map(fanHtml).join('') || `<p class="mut">${fans.length ? 'אין אוהדים שמתאימים.' : 'עוד אין אוהדים עם מטבעות.'}</p>`) + (L.length > shown ? b('more', 'להציג עוד') : '');
    } else h += (P.gifts.map((g) => { const a = g.stock - g.held; return `<div class="li"><div class="lh cr"><span><b>${esc(g.name)}</b><small>${g.kind === 'voucher' ? 'שובר' : 'מתנה'} מ${g.from === 'yz' ? '-Yellow Zone' : 'העסק'} · ${esc(g.bizName)}${g.adult ? ' · מגיל 18' : ''}${g.on ? '' : ' · מוסתרת מהאוהדים'}</small></span><span class="stc"><span class="st ${a < 3 ? 'y' : 'b'}">${a < 1 ? 'נגמרה' : a < 3 ? 'עומדת להיגמר, נשארו ' + a : 'פנויות: ' + a}</span>${g.held ? `<small>${g.held === 1 ? 'אחת שמורה לאוהד שביקש' : g.held + ' שמורות לאוהדים שביקשו'}</small>` : ''}</span><span class="am">${g.cost}<small>מטבעות</small></span></div></div>`; }).join('') || '<p class="mut">עוד אין מתנות.</p>') + '<p class="mut">מוסיפים ועורכים מתנות, תמונות ומלאי בלשונית "מתנות" במרכז הניהול.</p>';
    return h;
  }
  function click(t) {
    const D = t.dataset, a = D.c, w = V.why.trim();
    const fresh = () => { V.msg = V.why = V.amt = ''; };
    if (a === 'tab') { V.tab = D.k; V.open = ''; shown = 100; fresh(); }
    else if (a === 'open') { V.open = V.open === D.id ? '' : D.id; fresh(); }
    else if (a === 'can') V.can = !V.can;
    else if (a === 'more') shown += 100;
    else if (a === 'gofan') { V.tab = 'fans'; V.q = nameOf(D.f) === 'אוהד' ? '' : nameOf(D.f); V.can = false; V.open = D.f; fresh(); }
    else if (['ok', 'no', 'taken', 'back'].includes(a)) {
      if ((a === 'no' || a === 'back') && !w) { V.msg = 'כותבים לאוהד למה, ואז לוחצים.'; redraw(); return; }
      run({ action: 'giftSet', id: V.open, to: a, why: w }, { ok: 'אושרה ✓ האוהד והעסק מקבלים הודעה. יש לאוהד 60 יום לקחת.', no: 'לא אושרה ✓ המטבעות חזרו לאוהד.', taken: 'סומן שנלקחה ✓ המלאי ירד באחת.', back: 'בוטלה ✓ המטבעות חזרו לאוהד.' }[a]); return;
    } else if (a === 'freeze') { const on = !fanRow(V.open).frozenUntil; if (on && !w) { V.msg = ERR.no_why; redraw(); return; } run({ action: 'coinFreeze', memberId: V.open, on, why: w }, on ? 'הוקפא ל-14 יום ✓ האוהד קיבל הודעה.' : 'ההקפאה בוטלה ✓'); return; }
    else if (a === 'add' || a === 'sub') {
      const n = Number(V.amt); if (!Number.isInteger(n) || n < 1) { V.msg = ERR.bad_n; redraw(); return; } if (!w) { V.msg = ERR.no_why; redraw(); return; }
      run({ action: 'coinMove', memberId: V.open, n: a === 'add' ? n : -n, why: w }, 'נשמר ✓ האוהד קיבל הודעה.'); return;
    }
    redraw();
  }
  const input = (e) => { V[e.dataset.ci] = e.value; if (e.dataset.ci === 'q') { shown = 100; redraw(); } };
  return { html, click, input, load, count, get loaded() { return !!P; } };
}
