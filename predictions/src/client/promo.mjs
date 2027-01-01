// §1077 (רמי, 1.1) שני העסקים המקודמים של הקרוסלה במסכי הליגה: ההטבה במסך הליגה ובסוף החידון, האוהד שמאחורי העסק בסוף הניחוש ובסיכום המחזור.
// התוכן, התאריכים, הלב והעמוד שנפתח - של הקרוסלה (weekly-render.js, WK.promo). כאן רק איפה, מתי ואיך זה נראה בתוך הליגה. בלי WK או בלי תוכן חי = כלום.
import { HOME_DEF, VISIT_MS } from '../engine/homecard.mjs'; // §1081 המספרים והמתג ממרכז הניהול
export { VISIT_MS };
export const SEEN_MS = 1000, TICK_MS = 500, BIG_VISITS = HOME_DEF.promoBig;
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" stroke-linejoin="round"/></svg>';
// נראה באמת: חצי מהאלמנט על המסך ושום דבר לא מכסה אותו. host = האלמנט בדף שהוא יושב בתוכו (shadow)
export const onScreen = (el, host, doc = document) => { const r = el.getBoundingClientRect(), a = Math.max(0, r.top), b = Math.min(doc.documentElement.clientHeight, r.bottom); return !doc.hidden && r.height > 0 && b - a >= r.height / 2 && doc.elementFromPoint(r.left + r.width / 2, (a + b) / 2) === host; };
// במסך הליגה: כרטיס ב-3 הביקורים הראשונים של התקופה, ואחר כך שורה. מי שכבר פתח את ההטבה - ישר שורה
export const sizeOf = (st, period, big = BIG_VISITS) => (st && st.p === period && (st.op || st.n >= big) ? 'line' : 'card');
// ביקור = העסק נראה באמת. חזרה בתוך חצי שעה = אותו ביקור
export const countVisit = (st, period, t) => { const s = st?.p === period ? st : { p: period, n: 0, at: 0 }; return t - s.at > VISIT_MS ? { ...s, n: s.n + 1, at: t } : { ...s, at: t }; };
const SAY = { quiz: (x) => `${x.name} פירגנו לנו. פרגנו להם חזרה`, guess: (x) => `אוהד מפרגן לאוהד. פרגנו ${x.to}`, round: (x) => `רגע לפני המחזור הבא, פרגנו ${x.to}` };

export function createPromo({ esc, get, set, now = () => Date.now(), wk = () => globalThis.window?.WK, doc = globalThis.document, redraw = null, on: live = true, big = BIG_VISITS }) {
  const layers = []; let hubSize = null, on = null, stop = null, tick = null, sig = null, per = null;
  const item = (k) => { if (!live) return null; try { return wk()?.promo?.(k) || null; } catch { return null; } };
  const st = () => get('pz');
  const heart = (x, place) => (x.key ? `<button class="ybh" data-a="pzl:${x.k}:${place}" data-pzh="${x.k}" aria-pressed="false" aria-label="${esc(`לפרגן ${x.to}`)}">${HEART}<span></span></button>` : '');
  // המספר והמצב של הלב לא נכנסים ל-HTML (paint ממלא אותם), כדי שלב לא יצייר מחדש את כל מסך הליגה
  function html(k, place, size = 'card') {
    const x = item(k); if (!x) return '';
    const go = `data-a="pz:${k}:${place}"`, name = esc(x.title), kick = esc(x.kick);
    const pic = (c, src, bg, pos) => `<span class="${c}" style="${bg ? `background-color:${esc(bg)};` : ''}${src ? `background-image:url('${esc(src)}')` : ''}${pos ? `;background-position:${esc(pos)}` : ''}"></span>`;
    if (size === 'line') return `<div class="ybl" data-pz="${k}:${place}"><button class="ybg" ${go}>${pic('ybi', x.logo || x.img, x.logo ? '' : x.bg, x.logo ? '' : x.pos)}<span class="ybt"><small>${kick}</small><b>${name}</b></span></button>${heart(x, place)}<button class="yba" ${go} aria-hidden="true" tabindex="-1">‹</button></div>`;
    const say = SAY[place] && x.key ? SAY[place](x) : '';
    return `<div class="ybc" data-pz="${k}:${place}"><div class="ybm"><button class="ybp" ${go} aria-hidden="true" tabindex="-1">${pic('', x.img, x.bg, x.pos)}</button><div class="ybx"><small>${kick}</small><b>${name}</b>${x.line ? `<span class="ybd">${esc(x.line)}</span>` : ''}<div class="ybr"><button class="ybb" ${go}>${k === 'ben' ? 'לקבלת ההטבה' : 'לסיפור'} ›</button>${say ? '' : heart(x, place)}</div></div></div>${say ? `<div class="ybs"><span data-pzs="${k}" data-t="${esc(say)}">${esc(say)}</span>${heart(x, place)}</div>` : ''}</div>`;
  }
  // מסך הליגה: הגודל נקבע כשנכנסים ונשאר עד שיוצאים. shot = צילום לפתיחה הבאה, לפי המצב עכשיו
  function hub(open) {
    const x = item('ben'); if (!x) return '';
    const s = sizeOf(st(), x.period, big); return html('ben', 'hub', open ? (hubSize ||= s) : s);
  }
  // מסכי הסיום והסיכום: פעם אחת לכל אתגר ומחזור. ציור חוזר של אותו מסך - נשאר
  const fresh = (place, mid) => { const key = `${place[0]}${mid}`; return on === key || !(get('pzs') || []).includes(key); };
  function end(k, place, mid) {
    const h = mid && fresh(place, mid) ? html(k, place) : ''; if (!h) return '';
    const key = `${place[0]}${mid}`, a = get('pzs') || [];
    if (on !== key) { on = key; if (!a.includes(key)) set('pzs', [...a, key].slice(-30)); }
    return h;
  }
  // §1078 (רמי, 1.1: "כל מה שאני משנה בהטבה הבלעדית והכר את העסק משתנה בהתאם בליגה"): התוכן בקרוסלה התחלף בזמן שמסך ליגה פתוח -
  // הוא מתחלף גם שם, באותו מקום ובאותו גודל. תוכן שירד - העסק נעלם. לב לא משנה את החתימה ולכן לא מצייר מחדש
  const sigNow = () => html('ben', 'hub') + html('fan', 'round');
  function changed() {
    const s = sigNow(), p = item('ben')?.period; if (s === sig) return; const first = sig === null; sig = s;
    if (p !== per) { per = p; if (!first) hubSize = null; } if (first) return;
    for (const L of layers) for (const el of L.r.querySelectorAll('[data-pz]')) {
      const [k, place] = el.dataset.pz.split(':'); if (!item(k)) { el.remove(); continue; }
      const h = html(k, place, place === 'hub' ? hubSize ||= sizeOf(st(), p, big) : 'card');
      const t = doc.createElement('template'); t.innerHTML = h; const n = t.content.firstChild; n._seen = el._seen; el.replaceWith(n); if (!n._seen) watch(L);
    }
    redraw?.(); // מסך הליגה: גם הטבה שעלתה עכשיו ולא הייתה שם
  }
  const onWk = () => { changed(); layers.forEach((l) => paint(l.r)); };
  function paint(root) {
    for (const k of ['ben', 'fan']) {
      const x = item(k); if (!x) continue;
      root.querySelectorAll(`[data-pzh="${k}"]`).forEach((b) => { b.classList.toggle('on', x.mine); b.setAttribute('aria-pressed', String(x.mine)); b.querySelector('span').textContent = x.count || ''; });
      root.querySelectorAll(`[data-pzs="${k}"]`).forEach((e) => { const t = x.mine ? `פירגנת ${x.to} 💛` : e.dataset.t; if (e.textContent !== t) e.textContent = t; });
    }
  }
  // נראה באמת: חצי מהעסק על המסך ושום דבר לא מכסה אותו, שנייה ברצף. פעם אחת בכל פתיחה של מסך
  function watch(L) {
    clearInterval(tick); const el = L.r.querySelector('[data-pz]'); if (!el || el._seen) return;
    let hits = 0; const [k, place] = el.dataset.pz.split(':');
    tick = setInterval(() => {
      if (!el.isConnected) return clearInterval(tick);
      hits = onScreen(el, L.h, doc) ? hits + 1 : 0; if (hits <= SEEN_MS / TICK_MS) return;
      clearInterval(tick); el._seen = true; wk()?.track?.(k, `lgView:${place}`);
      if (place === 'hub') { const x = item(k); if (x) set('pz', countVisit(st(), x.period, now())); }
    }, TICK_MS);
  }
  return {
    html, hub, end, fresh, has: (k) => !!item(k),
    layer(L) { layers.push(L); stop ||= wk()?.watch?.(onWk) || null; },
    drawn(L) { stop ||= wk()?.watch?.(onWk) || null; if (sig === null) changed(); paint(L.r); watch(L); },
    home() { on = null; }, // חזרו למסך הליגה: כניסה חדשה לסיכום כבר לא הצפייה הראשונה
    left() { hubSize = null; on = null; clearInterval(tick); },
    open(k, place) { const x = item(k); if (!x) return; if (k === 'ben') set('pz', { ...(st()?.p === x.period ? st() : { p: x.period, n: 0, at: 0 }), op: 1 }); wk().track?.(k, `lgOpen:${place}`); wk().openOver(k); },
    like(k, place, b) { const was = item(k)?.mine; wk()?.likeOver?.(k); const is = item(k)?.mine; if (is === was) return; wk().track?.(k, `${is ? 'lgLike' : 'lgUnlike'}:${place}`, item(k).key); if (is && b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } },
    destroy() { clearInterval(tick); stop?.(); },
  };
}

export const PROMO_CSS = `
/* §1077 עסק מקודם בתוך הליגה */
.ybc{background:#fff;border-radius:18px;box-shadow:var(--sh);overflow:hidden;margin-top:12px;text-align:start}.ybm{display:flex;min-height:128px}
.ybp{flex:none;width:104px;padding:0;align-self:stretch}.ybp span{display:block;width:100%;height:100%;min-height:128px;background-size:cover;background-position:50% 0;background-repeat:no-repeat}
.ybx{flex:1;min-width:0;padding:11px 12px}.ybx small,.ybt small{display:block;font-size:13px;font-weight:700;color:var(--ink2)}.ybx>b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:17px;font-weight:900;line-height:1.2;margin-top:1px;color:var(--ink)}
.ybd{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;line-height:1.3;color:var(--ink2);margin-top:2px}.ybr{display:flex;align-items:center;gap:8px;margin-top:8px}
.ybb{min-height:40px;border-radius:99px;background:#0A2A66;color:#fff;font-size:14px;font-weight:800;padding:0 13px;white-space:nowrap}
.ybh{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:44px;min-height:40px;padding:0 11px;border-radius:99px;background:#fff;border:2px solid #0A2A66;color:#0A2A66;font-size:14px;font-weight:800;line-height:1}
.ybh::after{content:"";position:absolute;inset:-4px}.ybh svg{flex:none;width:19px;height:19px;fill:none;stroke:#0A2A66;stroke-width:2.2}.ybh span:empty{display:none}.ybh.on{background:#FFD400}.ybh.on svg{fill:#0A2A66}
.ybh.pop svg{animation:pzpop .35s ease-out}@keyframes pzpop{40%{transform:scale(1.45)}}@media(prefers-reduced-motion:reduce){.ybh.pop svg{animation:none}}
.ybs{display:flex;align-items:center;gap:10px;background:#FFF1B8;padding:8px 12px}.ybs>span{flex:1;min-width:0;font-size:15px;font-weight:700;line-height:1.3}
.ybl{display:flex;align-items:center;gap:8px;min-height:58px;background:#fff;border-radius:16px;box-shadow:var(--sh);padding:7px 12px;margin-top:12px}.ybg{flex:1;min-width:0;display:flex;align-items:center;gap:10px;min-height:44px;text-align:start}
.ybi{flex:none;width:40px;height:40px;border-radius:50%;background-size:cover;background-position:center}.ybt{flex:1;min-width:0}.ybt b{display:block;font-size:15px;font-weight:800;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.yba{flex:none;font-size:18px;font-weight:800;min-width:20px;min-height:44px}
.ybc+.btn.ghost,.ybl+.btn.ghost{margin-top:12px!important}
`;
