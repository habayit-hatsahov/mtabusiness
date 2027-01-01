// §1082 "מה כתוב בכרטיס": הטקסטים של כרטיס הליגה בדף הבית, לכל משחק ולכל מצב, עם הדמיה בזמן הכתיבה (רמי, 1.1).
// בלשונית "דף הבית". נשמר ישירות ב-predMatches/{id} (homeTx, tease), עם שורה ביומן. בלי שרת.
import { TX_STATES, maxOf, cleanTx } from '../engine/hometx.mjs';
import { TEASE_DEFAULT, TEASE_MAX, cleanTease } from '../engine/tease.mjs';
export const TEXT_CSS = `.pzt-row{display:flex!important;width:100%;text-align:right;align-items:center;gap:10px;min-height:52px;padding:9px 0!important;border-top:1px solid var(--line)!important}.pzt-row>span{flex:1;min-width:0}.pzt-row b{display:block;font-size:14.5px}.pzt-row i{font-style:normal;color:var(--ink3);font-size:18px;transition:transform .15s}.pzt-row[aria-expanded=true] i{transform:rotate(-90deg)}.pzt-in{padding:2px 0 14px}
.pzt-c{background:linear-gradient(160deg,#FFDD33,#FFD400);border-radius:20px;padding:11px 12px;color:var(--ink);margin:4px 0 14px;max-width:375px}.pzt-l{display:flex;align-items:center;gap:10px}.pzt-l>div{flex:1;min-width:0}.pzt-l b{display:block;font-size:17px;font-weight:900;line-height:1.2;text-wrap:balance}.pzt-l small{display:block;font-size:14px;font-weight:500;line-height:1.35;margin-top:2px}.pzt-l small:empty{display:none}.pzt-l u{font-size:14px;font-weight:600;text-underline-offset:3px;display:block;margin-top:3px}
.pzt-g{flex:none;background:var(--ink);color:var(--y);font-weight:900;font-style:italic;font-size:14px;line-height:1.05;padding:8px 10px;border-radius:5px 13px;direction:ltr;text-align:center}.pzt-b{flex:none;display:block;background:var(--ink);color:#fff;border-radius:99px;font-size:15px;font-weight:800;padding:11px 14px;white-space:nowrap;text-align:center}.pzt-b.w{background:#fff;color:var(--ink)}.pzt-c>.pzt-b{margin-top:10px}.pzt-d{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.pzt-d span{background:#fff;border-radius:14px;padding:11px;font-size:14.5px;font-weight:700;line-height:1.25}`;
const LBL = { t: 'כותרת', s: 'שורה שנייה', b: 'כפתור' };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function createHomeTexts({ btn, esc, draw, run, save, when, vsGame }) {
  let W = {}, open = null; // W[id] = { tx, tease }: מה שנכתב ועוד לא נשמר, לכל משחק. open = המצב הפתוח
  const list = (O) => O.matches.filter((m) => ['draft', 'open', 'locked'].includes(m.status)).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff)).slice(0, 3);
  let sel = null; const cur = (O) => { const L = list(O); return L.find((m) => m.id === sel) || L.find((m) => m.status !== 'draft') || L[0] || null; };
  const copy = (x) => JSON.parse(JSON.stringify(x || {}));
  const form = (m) => (W[m.id] || { tx: copy(m.homeTx), tease: { p: m.tease?.p || '', q: m.tease?.q || '' } });
  const clean = (w) => ({ homeTx: cleanTx(w.tx), tease: cleanTease(w.tease) });
  const norm = (m) => ({ homeTx: cleanTx(m.homeTx), tease: cleanTease(m.tease) });
  const dirty = (m) => { try { return !!W[m.id] && !same(clean(W[m.id]), norm(m)); } catch { return true; } };
  // הטקסט הקבוע, כמו ב-yellow-league.mjs. מופיע באפור בשדה הריק ובהדמיה
  const def = (m, k) => { const g = vsGame(m), d = /^הדרבי/.test(g); return { join: { t: 'Yellow League', s: 'ליגה אחת, 2 אתגרים לפני כל משחק', b: 'להצטרף ל-Yellow League' }, joinS: { t: '2 אתגרים לפני כל משחק', s: 'הפרס של החודש', b: 'להצטרף' }, idle: { t: g }, idleS: { t: d ? 'הדרבי מחכה לך' : g, s: 'מתי נסגר, מתעדכן לבד', b: 'כנסו לשחק' },
    leftQ: { t: 'נשאר לך החידון', b: 'לחידון' }, leftP: { t: 'נשאר לך הניחוש', b: 'לנחש' }, done: { t: 'השלמת הכול', s: '', b: 'לדירוגים' }, lock: { t: 'הניחושים ננעלו', s: '', b: 'לדירוגים' } }[k]; };
  const val = (w, m, k, f) => { const v = String(w.tx[k]?.[f] || '').trim(); return v || def(m, k)[f] || ''; };
  const LOGO = '<span class="pzt-g">Yellow<br>League</span>';
  function demo(w, m, k) {
    const v = (f) => `<span data-pv="${f}">${esc(val(w, m, k, f))}</span>`, b = (c = '') => `<span class="pzt-b ${c}">${v('b')} ›</span>`, tz = (f) => `<span data-pv="z${f}">${esc(w.tease[f].trim() || TEASE_DEFAULT[f])}</span>`;
    if (k === 'join') return `<div class="pzt-c"><div class="pzt-l"><div><b>${v('t')}</b><small>${v('s')}</small></div>${LOGO}</div>${b()}</div>`;
    if (k === 'idle') return `<div class="pzt-c"><div class="pzt-l"><div><b>${v('t')}</b><small>${esc(when(m.kickoff))}</small></div>${LOGO}</div><div class="pzt-d">${tz('p')}${tz('q')}</div></div>`;
    if (k === 'leftQ' || k === 'leftP') return `<div class="pzt-c"><div class="pzt-l"><div><b>${v('t')}</b><small>${esc(when(m.kickoff))}</small></div>${b()}</div></div>`;
    const u = k === 'lock' ? '<u>מה חשבו כולם</u>' : '';
    return `<div class="pzt-c"><div class="pzt-l">${LOGO}<div><b>${v('t')}</b><small>${v('s')}</small>${u}</div>${b(k === 'done' || k === 'lock' ? 'w' : '')}</div></div>`;
  }
  const field = (id, l, v, ph, max, at) => `<div class="pz-f"><label for="${id}">${l} <small>עד ${max} תווים</small></label><input id="${id}" type="text" maxlength="${max}" placeholder="${esc(ph || 'ריק')}" value="${esc(v)}" ${at}></div>`;
  const NOTE = { idleS: 'שורה שנכתבת כאן מחליפה את מועד הסגירה.', joinS: 'שורה שנכתבת כאן מחליפה את הפרס.', lock: 'מי שלא ניחש רואה בשורה השנייה מתי יגיעו התוצאות, אלא אם כתבת משהו אחר.' };
  function view(O) {
    const L = list(O), m = cur(O); if (!m) return '<div class="pz-card"><div class="pz-h">מה כתוב בכרטיס</div><div class="pz-note">אין משחק קרוב. כשיהיה, אפשר יהיה לשנות כאן את הטקסטים שלו.</div></div>';
    const w = form(m), mine = (k) => [...TX_STATES[k].f].some((f) => String(w.tx[k]?.[f] || '').trim()) || (k === 'idle' && (w.tease.p.trim() || w.tease.q.trim()));
    return `<div class="pz-card" data-sec="texts"><div class="pz-h">מה כתוב בכרטיס <small>${esc(vsGame(m))} · ${esc(when(m.kickoff))}</small></div>${L.length > 1 ? `<div class="pz-chips" style="margin-bottom:10px">${L.map((x) => `<button class="pz-chip ${x.id === m.id ? 'on' : ''}" data-a="txGame" data-id="${esc(x.id)}" aria-pressed="${x.id === m.id}">${esc(vsGame(x))}</button>`).join('')}</div>` : ''}
      <div class="pz-note" style="margin-bottom:6px">הטקסטים של המשחק הזה בלבד. שדה ריק = הטקסט הקבוע, שמופיע באפור.</div>
      ${Object.entries(TX_STATES).map(([k, st]) => `<button class="pzt-row" data-a="txOpen" data-k="${k}" aria-expanded="${open === k}"><span><b>${st.n}</b><span class="pz-note">${esc([val(w, m, k, 't'), k !== 'idleS' && val(w, m, k, 's')].filter(Boolean).join(' · '))}</span></span>${mine(k) ? '<span class="pz-pill y" style="flex:none">שונה</span>' : ''}<i aria-hidden="true">‹</i></button>${open === k ? `<div class="pzt-in">${demo(w, m, k)}${[...st.f].map((f) => field(`pzTx${f}`, LBL[f], w.tx[k]?.[f] || '', def(m, k)[f], maxOf(k, f), `data-tx="${f}"`)).join('')}${k === 'idle' ? field('pzTxzp', 'הריבוע של הניחוש', w.tease.p, TEASE_DEFAULT.p, TEASE_MAX, 'data-tx="zp"') + field('pzTxzq', 'הריבוע של החידון', w.tease.q, TEASE_DEFAULT.q, TEASE_MAX, 'data-tx="zq"') : ''}${NOTE[k] ? `<div class="pz-note">${NOTE[k]}</div>` : ''}</div>` : ''}`).join('')}
      <div class="pz-two" data-txbar${dirty(m) ? '' : ' hidden style="display:none"'}>${btn('txSave', 'שמירת הטקסטים', 'main')}${btn('txUndo', 'ביטול')}</div>
      <div class="pz-note" style="margin-top:8px">מועד המשחק, משחק שנדחה או בוטל ושעת הסגירה מתעדכנים לבד ולא נערכים כאן.</div></div>`;
  }
  // תיאור ליומן: רק מה שהשתנה
  const diff = (a, b) => { const o = []; for (const [k, st] of Object.entries(TX_STATES)) for (const f of st.f) { const x = a.homeTx?.[k]?.[f] || '', y = b.homeTx?.[k]?.[f] || ''; if (x !== y) o.push(`${st.n}, ${LBL[f]}: ${y || 'חזר לקבוע'}`); } for (const [f, n] of [['p', 'הניחוש'], ['q', 'החידון']]) { const x = a.tease?.[f] || '', y = b.tease?.[f] || ''; if (x !== y) o.push(`הריבוע של ${n}: ${y || 'חזר לקבוע'}`); } return o.join(' · '); };
  return { view, reset: () => { W = {}; open = null; sel = null; }, pick: (id) => { sel = id; },
    input(e, O) { const f = e.target.dataset?.tx; if (!f) return; const m = cur(O), w = W[m.id] = form(m), v = e.target.value, box = e.target.closest('[data-sec]');
      if (f[0] === 'z') w.tease[f[1]] = v; else (w.tx[open] ||= {})[f] = v;
      const p = box.querySelector(`[data-pv="${f}"]`); if (p) p.textContent = f[0] === 'z' ? v.trim() || TEASE_DEFAULT[f[1]] : val(w, m, open, f);
      const bar = box.querySelector('[data-txbar]'), d = dirty(m); bar.hidden = !d; bar.style.display = d ? '' : 'none'; },
    clicks: (O) => ({
      txGame: (d) => { if (d.id !== sel) { sel = d.id; draw(); } }, txOpen: (d) => { open = open === d.k ? null : d.k; draw(); }, txUndo: () => { delete W[cur(O()).id]; draw(); },
      txSave: () => { const m = cur(O()); return run(() => { const c = clean(form(m)); return save(m.id, c, diff(norm(m), c)); }, () => { delete W[m.id]; return 'הטקסטים נשמרו'; }); },
    }) };
}
