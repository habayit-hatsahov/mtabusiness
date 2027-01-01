// §1082 "מה כתוב בכרטיס": הטקסטים של כרטיס הליגה בדף הבית, לכל מצב, עם הדמיה בזמן הכתיבה (רמי, 1.1).
// §1085 שלוש רמות: למשחק אחד (predMatches/{id}), מול יריבה ("מול קבוצה") וקבוע (settings/predictions.homeTx). הקרובה למשחק מנצחת, שדה-שדה.
// הכתיבה ישירה מהדפדפן של המנהל, עם שורה ביומן. בלי שרת.
import { TX_STATES, TOK, maxOf, fill, lenOf, teamKey, txAt, teaseAt, cleanTx, cleanLevel, putLevel } from '../engine/hometx.mjs';
import { TEASE_DEFAULT, TEASE_MAX, cleanTease } from '../engine/tease.mjs';
import { IDEAS } from '../engine/hometx-ideas.mjs';
import { isDerby } from '../engine/derby.mjs';
export const TEXT_CSS = `.pzt-row{display:flex!important;width:100%;text-align:right;align-items:center;gap:10px;min-height:52px;padding:9px 0!important;border-top:1px solid var(--line)!important}.pzt-row>span{flex:1;min-width:0}.pzt-row b{display:block;font-size:14.5px}.pzt-row i{font-style:normal;color:var(--ink3);font-size:18px;transition:transform .15s}.pzt-row[aria-expanded=true] i{transform:rotate(-90deg)}.pzt-in{padding:2px 0 14px}
.pzt-c{background:linear-gradient(160deg,#FFDD33,#FFD400);border-radius:20px;padding:11px 12px;color:var(--ink);margin:4px 0 14px;max-width:375px}.pzt-l{display:flex;align-items:center;gap:10px}.pzt-l>div{flex:1;min-width:0}.pzt-l b{display:block;font-size:17px;font-weight:900;line-height:1.2;text-wrap:balance}.pzt-l small{display:block;font-size:14px;font-weight:500;line-height:1.35;margin-top:2px}.pzt-l small:empty{display:none}.pzt-l u{font-size:14px;font-weight:600;text-underline-offset:3px;display:block;margin-top:3px}
.pzt-g{flex:none;background:var(--ink);color:var(--y);font-weight:900;font-style:italic;font-size:14px;line-height:1.05;padding:8px 10px;border-radius:5px 13px;direction:ltr;text-align:center}.pzt-b{flex:none;display:block;background:var(--ink);color:#fff;border-radius:99px;font-size:15px;font-weight:800;padding:11px 14px;white-space:nowrap;text-align:center}.pzt-b.w{background:#fff;color:var(--ink)}.pzt-c>.pzt-b{margin-top:10px}.pzt-d{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.pzt-d span{background:#fff;border-radius:14px;padding:11px;font-size:14.5px;font-weight:700;line-height:1.25}
.pzt-i{display:flex;flex-direction:column;gap:6px;margin:0 0 14px}.pzt-i button{display:block;width:100%;text-align:right;min-height:44px;padding:8px 12px!important;border:1px solid var(--line)!important;border-radius:12px!important;background:#fff!important;color:var(--ink);font-size:14px;line-height:1.35}.pzt-i button.on{border-color:var(--ink)!important;box-shadow:inset 0 0 0 1px var(--ink)}.pzt-i small{color:var(--ink3);font-size:13px}.pzt-from{display:block;font-size:12.5px;color:var(--ink3);margin:4px 2px 0}.pzt-tm{display:flex;gap:8px;align-items:center;margin-bottom:10px}.pzt-tm select{flex:1;min-width:0;min-height:46px}`;
const LBL = { t: 'כותרת', s: 'שורה שנייה', b: 'כפתור' }, LV = { match: 'למשחק אחד', team: 'מול קבוצה', all: 'קבוע' };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// teams = [{ name, kickoff? }] מהמשחק הקרוב והלאה. save(matchId, {homeTx,tease}, texts) למשחק, saveAll(homeTx, texts) לשתי הרמות האחרות
export function createHomeTexts({ btn, esc, draw, run, save, saveAll, when, day, vsGame, teams, prizeOf }) {
  let W = {}, open = null, lv = 'all', sel = null, team = null, toks = null; // W[רמה:מזהה] = { tx, tease }: מה שנכתב ועוד לא נשמר. open = המצב הפתוח
  const list = (O) => O.matches.filter((m) => ['draft', 'open', 'locked'].includes(m.status)).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff)).slice(0, 3);
  const cur = (O) => { const L = list(O); return L.find((m) => m.id === sel) || L.find((m) => m.status !== 'draft') || L[0] || null; };
  const copy = (x) => JSON.parse(JSON.stringify(x || {})), G = (O) => O.settings.homeTx || null;
  const tms = (O) => teams(O), curT = (O) => { const T = tms(O); return T.find((t) => t.name === team) || T[0]; };
  // ההקשר: על איזה משחק מדגימים, מה שמור ברמה הזו, ומה יופיע כשהשדה ריק
  function ctx(O) {
    const T = lv === 'team' ? curT(O) : null, near = cur(O), m = lv === 'match' ? near : T ? O.matches.find((x) => ['draft', 'open', 'locked'].includes(x.status) && teamKey(x.opponent) === teamKey(T.name)) || { opponent: T.name, kickoff: T.kickoff || null } : near || { opponent: '', kickoff: null };
    if (lv === 'match') return { id: m && `m:${m.id}`, m, raw: m && { tx: m.homeTx, tease: m.tease }, under: G(O) };
    const x = lv === 'team' ? G(O)?.teams?.[teamKey(T.name)] : G(O)?.all;
    return { id: lv === 'team' ? `t:${teamKey(T.name)}` : 'all', m, T, raw: { tx: x, tease: x?.tease }, under: lv === 'team' ? { all: G(O)?.all } : null };
  }
  const form = (c) => W[c.id] || { tx: cleanTx(copy(c.raw.tx)) || {}, tease: { p: c.raw.tease?.p || '', q: c.raw.tease?.q || '' } };
  const clean = (w) => ({ homeTx: cleanTx(w.tx), tease: cleanTease(w.tease) }), norm = (c) => clean({ tx: c.raw.tx, tease: c.raw.tease ?? null });
  const dirty = (c) => { try { return !!W[c.id] && !same(clean(W[c.id]), norm(c)); } catch { return true; } };
  // הטקסט המובנה, כמו ב-yellow-league.mjs. מופיע באפור בשדה הריק ובהדמיה
  const def = (c, k) => { const m = c.m, derby = isDerby(m.opponent), any = lv === 'all', g = any ? 'היריבה הבאה' : vsGame(m), pz = !any && prizeOf(m); return { join: { t: 'Yellow League', s: 'ליגה אחת, 2 אתגרים לפני כל משחק', b: 'להצטרף ל-Yellow League' }, joinS: { t: '2 אתגרים לפני כל משחק', s: pz ? `הפרס: ${pz.t}` : 'הפרס של המחזור או של החודש', b: 'להצטרף' }, idle: { t: g }, idleS: { t: derby && !any ? 'הדרבי מחכה לך' : g, s: 'הפרס או מתי נסגר, מתעדכן לבד', b: 'כנסו לשחק' },
    leftQ: { t: 'נשאר לך החידון', b: 'לחידון' }, leftP: { t: 'נשאר לך הניחוש', b: 'לנחש' }, done: { t: 'השלמת הכול', s: '', b: 'לדירוגים' }, lock: { t: 'הניחושים ננעלו', s: '', b: 'לדירוגים' } }[k]; };
  // מה שהאוהד יראה בשדה ריק: { v, from }
  const back = (c, k, f) => { const x = k === 'z' ? teaseAt({ opponent: c.m.opponent }, f, c.under) : txAt({ opponent: c.m.opponent }, k, f, c.under); return x.from ? x : { v: k === 'z' ? TEASE_DEFAULT[f] : def(c, k)[f] || '', from: null }; };
  const own = (w, k, f) => String((k === 'z' ? w.tease[f] : w.tx[k]?.[f]) || '').trim();
  const val = (w, c, k, f) => fill(own(w, k, f) || back(c, k, f).v, c.m.opponent, k === 'z' ? TEASE_MAX : maxOf(k, f));
  const LOGO = '<span class="pzt-g">Yellow<br>League</span>';
  function demo(w, c, k) {
    const m = c.m, at = m.kickoff ? esc(when(m.kickoff)) : 'מועד המשחק', v = (f) => `<span data-pv="${f}">${esc(val(w, c, k, f))}</span>`, b = (x = '') => `<span class="pzt-b ${x}">${v('b')} ›</span>`, tz = (f) => `<span data-pv="z${f}">${esc(val(w, c, 'z', f))}</span>`;
    if (k === 'join') return `<div class="pzt-c"><div class="pzt-l"><div><b>${v('t')}</b><small>${v('s')}</small></div>${LOGO}</div>${b()}</div>`;
    if (k === 'idle') return `<div class="pzt-c"><div class="pzt-l"><div><b>${v('t')}</b><small>${at}</small></div>${LOGO}</div><div class="pzt-d">${tz('p')}${tz('q')}</div></div>`;
    if (k === 'leftQ' || k === 'leftP') return `<div class="pzt-c"><div class="pzt-l"><div><b>${v('t')}</b><small>${at}</small></div>${b()}</div></div>`;
    const u = k === 'lock' ? '<u>מה חשבו כולם</u>' : '';
    return `<div class="pzt-c"><div class="pzt-l">${LOGO}<div><b>${v('t')}</b><small>${v('s')}</small>${u}</div>${b(k === 'done' || k === 'lock' ? 'w' : '')}</div></div>`;
  }
  const FROM = { team: 'מהטקסט של הקבוצה הזו', all: 'מהטקסט הקבוע שלך' };
  const field = (id, l, v, b, max, at) => `<div class="pz-f"><label for="${id}">${l} <small>עד ${max} תווים</small></label><input id="${id}" type="text" maxlength="${max + TOK.length}" placeholder="${esc(b.v || 'ריק')}" value="${esc(v)}" ${at} autocomplete="off">${b.from ? `<span class="pzt-from">כשהשדה ריק: ${FROM[b.from]}</span>` : ''}</div>`;
  const NOTE = { idleS: 'שורה שנכתבת כאן מחליפה את מועד הסגירה ואת הפרס.', joinS: 'שורה שנכתבת כאן מחליפה את הפרס.', lock: 'מי שלא ניחש רואה בשורה השנייה מתי יגיעו התוצאות, אלא אם כתבת משהו אחר.' };
  const ideas = (c, k) => (IDEAS[k] || []).map((x, i) => [x, i]).filter(([x]) => !x.d || (lv !== 'all' && isDerby(c.m.opponent)));
  const isIdea = (w, k, x) => TX_STATES[k].f.split('').every((f) => own(w, k, f) === (x[f] || '')) && (k !== 'idle' || (own(w, 'z', 'p') === (x.zp || '') && own(w, 'z', 'q') === (x.zq || '')));
  const say1 = (c, v, k, f) => (lv === 'all' ? v.replaceAll(TOK, '[שם היריבה]') : fill(v, c.m.opponent, maxOf(k, f)));
  const ideasHtml = (w, c, k) => `<div class="pz-l">רעיונות, לחיצה ממלאת את השדות</div><div class="pzt-i">${ideas(c, k).map(([x, i]) => `<button data-a="txIdea" data-i="${i}" class="${isIdea(w, k, x) ? 'on' : ''}" aria-pressed="${isIdea(w, k, x)}"><b>${esc(say1(c, x.t, k, 't'))}</b>${[x.s && say1(c, x.s, k, 's'), x.zp, x.zq].filter(Boolean).map((y) => `<br><small>${esc(y)}</small>`).join('')}</button>`).join('')}</div>`;
  function view(O) {
    const L = list(O), c = ctx(O), seg = `<div class="pz-seg" style="margin-bottom:12px" role="group" aria-label="על מה חל הטקסט">${['all', 'team', 'match'].map((k) => `<button data-a="txLv" data-v="${k}" class="${lv === k ? 'on' : ''}" aria-pressed="${lv === k}">${LV[k]}</button>`).join('')}</div>`;
    const head = (x) => `<div class="pz-card" data-sec="texts"><div class="pz-h">מה כתוב בכרטיס <small>${x}</small></div>${seg}`;
    if (!c.m) return `${head('')}<div class="pz-note">אין משחק קרוב. טקסט קבוע וטקסט מול קבוצה אפשר לכתוב גם עכשיו.</div></div>`;
    const w = form(c), mine = (k) => [...TX_STATES[k].f].some((f) => own(w, k, f)) || (k === 'idle' && (own(w, 'z', 'p') || own(w, 'z', 'q')));
    const has = (n) => !!G(O)?.teams?.[teamKey(n)];
    const pickr = lv === 'match' ? (L.length > 1 ? `<div class="pz-chips" style="margin-bottom:10px">${L.map((x) => `<button class="pz-chip ${x.id === c.m.id ? 'on' : ''}" data-a="txGame" data-id="${esc(x.id)}" aria-pressed="${x.id === c.m.id}">${esc(vsGame(x))}</button>`).join('')}</div>` : '')
      : lv === 'team' ? `<div class="pzt-tm"><select data-txteam aria-label="קבוצה">${tms(O).map((t) => `<option value="${esc(t.name)}" ${t.name === c.T.name ? 'selected' : ''}>${esc(t.name)}${t.kickoff ? ` · ${esc(day(t.kickoff))}` : ''}${has(t.name) ? ' · יש טקסט' : ''}</option>`).join('')}</select></div>` : '';
    const say = { all: 'מופיע בכל המשחקים, עד שכותבים משהו אחר מול קבוצה או למשחק אחד.', team: 'מופיע לבד בכל משחק מול הקבוצה הזו, גם בפעם הבאה. גובר על הטקסט הקבוע.', match: 'למשחק הזה בלבד. גובר על הטקסט הקבוע ועל הטקסט של הקבוצה.' }[lv];
    return `${head(lv === 'all' ? '' : `${esc(vsGame(c.m))}${c.m.kickoff ? ` · ${esc(when(c.m.kickoff))}` : ''}`)}${pickr}
      <div class="pz-note" style="margin-bottom:6px">${say} שדה ריק = מה שמופיע באפור.</div>
      ${Object.entries(TX_STATES).map(([k, st]) => `<button class="pzt-row" data-a="txOpen" data-k="${k}" aria-expanded="${open === k}"><span><b>${st.n}</b><span class="pz-note">${esc([val(w, c, k, 't'), k !== 'idleS' && val(w, c, k, 's')].filter(Boolean).join(' · '))}</span></span>${mine(k) ? '<span class="pz-pill y" style="flex:none">שונה</span>' : ''}<i aria-hidden="true">‹</i></button>${open === k ? `<div class="pzt-in">${demo(w, c, k)}${ideasHtml(w, c, k)}${[...st.f].map((f) => field(`pzTx${f}`, LBL[f], w.tx[k]?.[f] || '', back(c, k, f), maxOf(k, f), `data-tx="${f}"`)).join('')}${k === 'idle' ? field('pzTxzp', 'הריבוע של הניחוש', w.tease.p, back(c, 'z', 'p'), TEASE_MAX, 'data-tx="zp"') + field('pzTxzq', 'הריבוע של החידון', w.tease.q, back(c, 'z', 'q'), TEASE_MAX, 'data-tx="zq"') : ''}<button class="pz-chip alt" data-a="txTok">+ שם היריבה</button><div class="pz-note" style="margin-top:8px">שם היריבה מתחלף לבד בכל משחק. בדרבי כתוב "הדרבי", ושם ארוך מדי הופך ל"המשחק".${NOTE[k] ? `<br>${NOTE[k]}` : ''}</div></div>` : ''}`).join('')}
      <div class="pz-two" data-txbar${dirty(c) ? '' : ' hidden style="display:none"'}>${btn('txSave', { all: 'שמירה קבועה', team: 'שמירה לקבוצה', match: 'שמירה למשחק' }[lv], 'main')}${btn('txUndo', 'ביטול')}</div>
      <div class="pz-note" style="margin-top:8px">מועד המשחק, משחק שנדחה או בוטל ושעת הסגירה מתעדכנים לבד ולא נערכים כאן.</div></div>`;
  }
  // תיאור ליומן: רק מה שהשתנה
  const diff = (a, b) => { const o = []; for (const [k, st] of Object.entries(TX_STATES)) for (const f of st.f) { const x = a.homeTx?.[k]?.[f] || '', y = b.homeTx?.[k]?.[f] || ''; if (x !== y) o.push(`${st.n}, ${LBL[f]}: ${y || 'נמחק'}`); } for (const [f, n] of [['p', 'הניחוש'], ['q', 'החידון']]) { const x = a.tease?.[f] || '', y = b.tease?.[f] || ''; if (x !== y) o.push(`הריבוע של ${n}: ${y || 'נמחק'}`); } return o.join(' · '); };
  const bar = (box, c) => { const el = box.querySelector('[data-txbar]'), d = dirty(c); el.hidden = !d; el.style.display = d ? '' : 'none'; };
  const put = (w, f, v) => { if (f[0] === 'z') w.tease[f[1]] = v; else (w.tx[open] ||= {})[f] = v; };
  return { view, busy: () => Object.keys(W).length > 0, reset: () => { W = {}; open = null; sel = null; team = null; lv = 'all'; }, pick: (id) => { sel = id; lv = 'match'; },
    input(e, O) { const f = e.target.dataset?.tx; if (!f) return; const c = ctx(O), w = W[c.id] = form(c), v = e.target.value, box = e.target.closest('[data-sec]'); toks = e.target.id;
      put(w, f, v); const z = f[0] === 'z', max = z ? TEASE_MAX : maxOf(open, f); e.target.setAttribute('aria-invalid', String(lenOf(v) > max));
      const p = box.querySelector(`[data-pv="${f}"]`); if (p) p.textContent = z ? val(w, c, 'z', f[1]) : val(w, c, open, f); bar(box, c); },
    focus(e) { if (e.target.dataset?.tx) toks = e.target.id; },
    change(e) { if (!('txteam' in (e.target.dataset || {}))) return false; team = e.target.value; draw(); return true; },
    clicks: (O) => ({
      txLv: (d) => { if (d.v !== lv) { lv = d.v; draw(); } },
      txGame: (d) => { if (d.id !== sel) { sel = d.id; draw(); } }, txOpen: (d) => { open = open === d.k ? null : d.k; toks = null; draw(); }, txUndo: () => { delete W[ctx(O()).id]; draw(); },
      txIdea: (d) => { const c = ctx(O()), w = W[c.id] = form(c), x = IDEAS[open][+d.i], off = isIdea(w, open, x); for (const f of TX_STATES[open].f) put(w, f, off ? '' : x[f] || ''); if (open === 'idle') { w.tease.p = off ? '' : x.zp || ''; w.tease.q = off ? '' : x.zq || ''; } draw(); },
      txTok: (d, el) => { const box = el.closest('[data-sec]'), i = (toks && box.querySelector(`#${toks}`)) || box.querySelector('input[data-tx]'), a = i.selectionStart ?? i.value.length, b = i.selectionEnd ?? a; i.value = i.value.slice(0, a) + TOK + i.value.slice(b); i.focus(); i.setSelectionRange(a + TOK.length, a + TOK.length); i.dispatchEvent(new Event('input', { bubbles: true })); },
      txSave: () => { const o = O(), c = ctx(o), at = lv; return run(() => { const x = clean(form(c)), t = diff(norm(c), x); return at === 'match' ? save(c.m.id, x, t) : saveAll(putLevel(G(o), at === 'team' ? c.T.name : null, cleanLevel(form(c).tx, form(c).tease)), `${at === 'team' ? `מול ${c.T.name}` : 'קבוע'} · ${t}`); }, () => { delete W[c.id]; return { all: 'נשמר לכל המשחקים', team: 'נשמר לקבוצה הזו', match: 'נשמר למשחק הזה' }[at]; }); },
    }) };
}
