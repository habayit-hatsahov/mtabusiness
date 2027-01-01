// §1085 "פרס בכל מחזור" (רמי, 1.1): קובעים מראש פרס לכל מחזור, גם למשחקים שעוד לא נפתחו, ורואים מי זכה ומה נמסר.
// בלשונית "דף הבית". נשמר ב-settings/predictions.prizes (engine/prizes.mjs), ישירות מהדפדפן של המנהל ועם שורה ביומן.
// הזוכה מגיע מטבלת המחזור של החידון (quizRoundTables) ולא נשמר בהגדרות: אותן קורא כל אוהד מחובר
import { PRZ_MAX, prizeIn, cleanPrizes } from '../engine/prizes.mjs';
import { teamKey } from '../engine/hometx.mjs';
export const PRIZE_CSS = `.pzrp-m{font-size:13px;font-weight:700;color:var(--ink3);margin:14px 0 2px}.pzrp-r{display:flex!important;width:100%;text-align:right;align-items:center;gap:10px;min-height:54px;padding:9px 0!important;border-top:1px solid var(--line)!important}.pzrp-r>span:first-child{flex:1;min-width:0}.pzrp-r b{display:block;font-size:14.5px}.pzrp-r em{font-style:normal;flex:none;max-width:48%;font-size:14px;font-weight:700;text-align:left}.pzrp-r em.no{color:var(--ink3);font-weight:500}.pzrp-in{padding:4px 0 14px}.pzrp-w{background:var(--tint);border-radius:12px;padding:9px 12px;margin:0 0 10px;font-size:14px;line-height:1.45}`;
const READY = ['100 ₪ לחנות של מכבי', '50 ₪ לחנות של מכבי', 'צעיף מכבי', 'זוג כרטיסים למשחק'], DAY = 864e5, TZ = 'Asia/Jerusalem';
export function createRoundPrizes({ btn, esc, draw, run, openSheet, save, winner, fixtures, when, vsGame, now, quizLockAt }) {
  let open = null, F = null; const WIN = {};
  const day = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(t)), month = (t) => new Intl.DateTimeFormat('he-IL', { timeZone: TZ, month: 'long', year: 'numeric' }).format(new Date(t));
  const list = (O) => (Array.isArray(O.settings.prizes) ? O.settings.prizes : []);
  // כל המחזורים: משחקים שקיימים אצלנו, אחריהם הלוח של העונה, ופרסים שלא נמצא להם משחק
  function rounds(O) {
    const P = list(O), used = new Set(), out = [], t = now();
    const add = (x) => { const p = prizeIn(P.filter((q) => !used.has(q)), x); if (p) used.add(p); out.push({ ...x, p, key: x.id || `${day(x.kickoff)}|${teamKey(x.opponent)}` }); };
    const live = O.matches.filter((m) => !['cancelled', 'void'].includes(m.status)).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
    live.forEach((m) => add({ id: m.id, opponent: m.opponent, kickoff: m.kickoff, movedFrom: m.movedFrom, status: m.status }));
    for (const f of fixtures() || []) if (!live.some((m) => teamKey(m.opponent) === teamKey(f.opponent) && Math.abs(Date.parse(m.kickoff) - Date.parse(f.kickoff)) < 20 * DAY)) add({ opponent: f.opponent, kickoff: f.kickoff, status: 'future' });
    for (const p of P) if (!used.has(p)) out.push({ opponent: p.o, kickoff: `${p.d}T12:00:00Z`, status: 'lost', p, key: `lost|${p.d}|${p.o}` });
    return out.map((r) => ({ ...r, shut: r.status !== 'lost' && quizLockAt(r.kickoff) <= t })).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
  }
  const text = (r) => `${r.p.t}`;
  function winHtml(r) {
    if (r.status !== 'published') return '<div class="pzrp-w">החידון נסגר. הזוכה יופיע כאן אחרי פרסום התוצאות.</div>';
    const w = WIN[r.id]; if (!w) { load(r.id); return '<div class="pzrp-w">מחפש מי זכה…</div>'; }
    if (w.err) return '<div class="pzrp-w">הזוכה לא נטען. אפשר לרענן.</div>'; if (!w.length) return '<div class="pzrp-w">אין תוצאות לחידון הזה.</div>';
    return `<div class="pzrp-w">${w.length > 1 ? `<b>${w.length} בשוויון במקום הראשון, ההכרעה שלכם:</b><br>` : 'במקום הראשון: '}${w.map((x) => `<b>${esc(x.name)}</b> (${esc(x.nickname || '')}) · ${x.total} נק'${x.minor ? ' · מתחת ל-18, הפרס באישור הורה' : ''}`).join('<br>')}</div>`;
  }
  async function load(id) { if (WIN[id] || !winner) return; WIN[id] = null; try { WIN[id] = await winner(id); } catch { WIN[id] = { err: 1 }; } if (open === id) draw(); }
  const same = (R, r) => R.filter((x) => x.key !== r.key && !x.p && !x.shut && x.status !== 'lost' && month(x.kickoff) === month(r.kickoff));
  function editor(R, r) {
    if (r.status === 'lost') return `<div class="pzrp-in"><div class="pzrp-w">אין משחק כזה בלוח. אם המשחק זז לתאריך רחוק, כדאי להסיר כאן ולקבוע את הפרס מחדש.</div>${btn('rpDel', 'להסיר את הפרס')}</div>`;
    if (r.shut) return `<div class="pzrp-in">${r.p ? `${winHtml(r)}<div class="pz-r"><span><b>הפרס נמסר</b><br><span class="pz-note">לסימון פנימי. האוהדים לא רואים</span></span><button class="pz-sw" role="switch" aria-checked="${r.p.done === true}" aria-label="הפרס נמסר" data-a="rpDone"></button></div>` : '<div class="pz-note">החידון של המחזור הזה כבר נסגר, אי אפשר להוסיף פרס.</div>'}</div>`;
    const v = F || { t: r.p?.t || '', x: r.p?.x || '' }, more = same(R, r), chips = [...new Set([...R.filter((x) => x.p).map((x) => x.p.t), ...READY])].slice(0, 6);
    return `<div class="pzrp-in">${r.status === 'open' ? '<div class="pzrp-w">המחזור כבר פתוח, וחלק מהאוהדים אולי כבר שיחקו.</div>' : ''}
      <div class="pz-chips" style="margin-bottom:12px">${chips.map((c) => `<button class="pz-chip ${v.t === c ? 'on' : ''}" data-a="rpChip" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="pz-f"><label for="pzRpt">הפרס <small>עד ${PRZ_MAX.t} תווים</small></label><input id="pzRpt" type="text" maxlength="${PRZ_MAX.t}" data-rp="t" value="${esc(v.t)}" autocomplete="off"></div>
      <div class="pz-f"><label for="pzRpx">פרטים, לא חובה <small>עד ${PRZ_MAX.x} תווים</small></label><input id="pzRpx" type="text" maxlength="${PRZ_MAX.x}" data-rp="x" value="${esc(v.x)}" placeholder="מופיע כשלוחצים על הפרס" autocomplete="off"></div>
      ${btn('rpSave', 'שמירת הפרס', 'main')}${more.length ? btn('rpAll', `אותו פרס גם ל${more.length === 1 ? 'מחזור הנוסף' : `-${more.length} המחזורים`} של ${esc(month(r.kickoff).split(' ')[0])} שאין להם`) : ''}${r.p ? btn('rpDel', 'להסיר את הפרס') : ''}</div>`;
  }
  function view(O) {
    const t = now(), R = rounds(O).filter((r) => r.p || (!r.shut && Date.parse(r.kickoff) > t)), n = R.filter((r) => r.p && !r.shut).length, owe = R.filter((r) => r.p && r.shut && r.status === 'published' && !r.p.done).length; let m = '';
    return `<div class="pz-card" data-sec="prizes"><div class="pz-h">פרס בכל מחזור <small>${n ? (n === 1 ? 'נקבע למחזור אחד' : `נקבע ל-${n} מחזורים`) : 'עוד לא נקבע'}</small></div>
      <div class="pz-note">הפרס הוא למקום הראשון בחידון המכביסטים של אותו מחזור. בניחוש אין פרסים, לפי התקנון. מחזור בלי פרס נשאר כמו היום.</div>${owe ? `<div class="pz-alert" style="margin-top:10px"><span>${owe === 1 ? 'פרס אחד עוד לא סומן כנמסר' : `${owe} פרסים עוד לא סומנו כנמסרו`}</span></div>` : ''}
      ${R.map((r) => { const h = month(r.kickoff), head = h !== m ? `<div class="pzrp-m">${(m = h)}</div>` : '', on = open === r.key; return `${head}<button class="pzrp-r" data-a="rpOpen" data-k="${esc(r.key)}" aria-expanded="${on}"><span><b>${esc(vsGame(r))}</b><span class="pz-note">${r.status === 'lost' ? 'פרס בלי משחק' : `${esc(when(r.kickoff))}${r.shut ? (r.p?.done ? ' · נמסר' : ' · נסגר') : ''}`}</span></span><em class="${r.p ? '' : 'no'}">${r.p ? esc(text(r)) : 'בלי פרס'}</em></button>${on ? editor(R, r) : ''}`; }).join('') || '<div class="pz-note" style="margin-top:10px">אין משחקים בלוח כרגע.</div>'}</div>`;
  }
  const at = (O) => { const R = rounds(O); return [R, R.find((r) => r.key === open)]; };
  const rec = (r, v) => ({ d: day(r.kickoff), o: r.opponent, t: v.t, x: v.x, ...(r.id ? { m: r.id } : {}), ...(r.p?.done ? { done: true } : {}) });
  const put = (O, add, del, log, msg) => run(() => save(cleanPrizes([...list(O).filter((p) => !del.includes(p)), ...add]), log), () => { F = null; return msg; });
  // מחזור פתוח: שואלים לפני שמשנים משהו שאוהדים כבר רואים
  const sure = (r, text2, ok, fn) => (r.status === 'open' ? openSheet({ title: 'המחזור כבר פתוח', text: text2, ok, done: fn }) : fn());
  return { view, reset: () => { open = null; F = null; for (const k in WIN) delete WIN[k]; }, busy: () => !!F,
    input(e, O) { const f = e.target.dataset?.rp; if (!f) return; const [, r] = at(O); F = { ...(F || { t: r?.p?.t || '', x: r?.p?.x || '' }), [f]: e.target.value }; },
    clicks: (O) => ({
      rpOpen: (d) => { open = open === d.k ? null : d.k; F = null; draw(); }, rpChip: (d) => { const [, r] = at(O()); F = { ...(F || { x: r?.p?.x || '' }), t: d.v }; draw(); },
      rpSave: () => { const o = O(), [, r] = at(o), v = F || { t: r.p?.t || '', x: r.p?.x || '' }; if (!v.t.trim()) return openSheet({ title: 'חסר פרס', text: 'צריך לכתוב מה הפרס, או ללחוץ "להסיר את הפרס".', ok: 'הבנתי', done: () => run(async () => {}, 'לא נשמר', () => draw()) });
        return sure(r, r.p ? 'אוהדים כבר רואים את הפרס הקודם. לשנות בכל זאת?' : 'מי שכבר שיחק לא ידע שיש פרס. להוסיף בכל זאת?', 'לשמור', () => put(o, [rec(r, v)], r.p ? [r.p] : [], `${vsGame(r)}: ${v.t.trim()}${r.p && r.p.t !== v.t.trim() ? ` (היה: ${r.p.t})` : ''}`, 'הפרס נשמר')); },
      rpAll: () => { const o = O(), [R, r] = at(o), v = F || { t: r.p?.t || '', x: r.p?.x || '' }, L = same(R, r), all = [r, ...L]; if (!v.t.trim()) return null;
        return openSheet({ title: `אותו פרס ל-${all.length} מחזורים?`, text: `${esc(v.t)}<br><br>${all.map((x) => `${esc(vsGame(x))}, ${esc(when(x.kickoff))}`).join('<br>')}`, ok: 'לשמור לכולם', done: () => put(o, all.map((x) => rec(x, v)), r.p ? [r.p] : [], `${all.length} מחזורים: ${v.t.trim()}`, `הפרס נשמר ל-${all.length} מחזורים`) }); },
      rpDel: () => { const o = O(), [, r] = at(o), go = () => put(o, [], [r.p], `${vsGame(r)}: הפרס הוסר (${r.p.t})`, 'הפרס הוסר'); return sure(r, 'אוהדים כבר רואים את הפרס. להסיר בכל זאת?', 'להסיר', go); },
      rpDone: () => { const o = O(), [, r] = at(o), { done, ...p } = r.p; return put(o, [done ? p : { ...p, done: true }], [r.p], `${vsGame(r)}: ${done ? 'בוטל הסימון "נמסר"' : 'הפרס נמסר'}`, 'נשמר'); },
    }) };
}
