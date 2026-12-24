// ══ §860 — מרכז הנתונים · לשונית "פודקאסטים" ═══════════════════════════════════════════════
// נתונים: מחושבים כאן מהמסמכים עצמם (podcastPlays / podcastActs / podcastFans / podcastPushes) - מספר אחד לכל דבר.
// ניהול: קריאה ישירה מ-Firestore, כתיבה רק דרך הוורקר (/admin-podcasts, worker/src/podcasts.js).
// המסך מצייר את עצמו לתוך #yzpRoot; admin-dashboard לא מצייר אותו מחדש כשהוא כבר על המסך, כדי לא לקטוע הקלדה.
let C = null, root = null;
let tab = 'data', per = 7, who = 'all', sort = 'l', loaded = 0, busy = '', err = '', msg = '', dirty = false, draft = null, testQ = '', note = '', folQ = '', folG = 'all', folAll = false;
// §983 זמן באפליקציה: מהיום שבו השעון התחיל לרוץ גם בדף הפודקאסטים. לפני כן ביקור עם פודקאסט נראה קצר מדי
const T0 = '2026-12-23';
let TV = null, tvFor = '', tvErr = '';   // TV = ביקורים באפליקציה [{at, who, m: האבן הגבוהה בשניות}]
let SH = [], IX = {}, RUN = {}, PU = [], FANS = [], PL = [], AC = [], M = null, EP = new Map();

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = n => Math.round(n || 0).toLocaleString('he-IL'), pct = x => Math.round((x || 0) * 100) + '%', DAY = 864e5;
const IL = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' });
const key = t => IL.format(t), dnum = k => Date.parse(k + 'T00:00:00Z') / DAY, dkey = n => new Date(n * DAY).toISOString().slice(0, 10), dstr = k => { const [, m, d] = k.split('-'); return +d + '.' + +m; };
const ms = v => (v && v.toMillis ? v.toMillis() : v ? +new Date(v) : 0);
const tm = v => new Date(ms(v)).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const span = h => h >= 1 ? nf(h) + ' שעות' : nf(h * 60) + " דק'", img = s => esc(s.art || 'images/share-z.png');
const $ = s => root.querySelector(s);

export function init(ctx) { C = ctx; }
export function mount(el) {
  if (root && el.contains(root)) return;
  if (!root) { root = document.createElement('div'); root.className = 'yzp'; bind(); }
  el.appendChild(root); draw(); if (loaded < per * 2 && !busy) load();
}

async function load() {
  busy = 'load'; err = ''; draw();
  try {
    const { collection, getDocs, query, where, orderBy, limit, doc, getDoc } = C.fs, db = C.db, from = dkey(dnum(key(Date.now())) - per * 2 + 1);
    const all = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
    const [ix, sh, run, pu, fa, pl, ac] = await Promise.all([
      getDoc(doc(db, 'podcasts', '_index')), getDocs(collection(db, 'podcasts')), getDoc(doc(db, 'podcastState', '_run')),
      getDocs(query(collection(db, 'podcastPushes'), orderBy('createdAt', 'desc'), limit(60))), getDocs(collection(db, 'podcastFans')),
      getDocs(query(collection(db, 'podcastPlays'), where('day', '>=', from))), getDocs(query(collection(db, 'podcastActs'), where('day', '>=', from)))]);
    IX = ix.exists() ? ix.data() : {}; SH = all(sh).filter(s => s.id !== '_index').sort((a, b) => (a.order ?? 99) - (b.order ?? 99)); RUN = run.exists() ? run.data() : {};
    PU = all(pu); FANS = all(fa); PL = all(pl); AC = all(ac); loaded = per * 2;
    EP = new Map(SH.flatMap(s => (s.eps || []).map(e => [e.id, { ...e, p: s }])));
    if (!dirty) M = { mode: IX.mode || 'off', pushTitle: IX.pushTitle || '', pushBody: IX.pushBody || '', quiet: IX.quiet !== false, shows: SH.map(s => ({ id: s.id, name: s.name || '', visible: s.visible === true, push: s.push !== false })) };
  } catch (e) { console.error(e); err = e.code || e.message; }
  busy = ''; draw(); if (!err) loadTime();
}
// ביקור = אירוע visit; כל אבן-דרך (engaged) שייכת לביקור האחרון של אותו מכשיר שהתחיל לפניה (כמו auCompute במרכז הניהול)
async function loadTime() {
  const id = per + '|' + loaded, a = dkey(dnum(key(Date.now())) - per + 1), from = a > T0 ? a : T0; tvFor = id; TV = null; tvErr = ''; paintTime();
  try {
    const { collection, getDocs, query, where, orderBy, limit, startAfter } = C.fs, E = [], N = 5000; let last = null, full = false;
    for (let i = 0; i < 10; i++) {
      const c = [where('type', 'in', ['visit', 'engaged']), where('createdAt', '>=', new Date(from + 'T00:00:00+02:00')), orderBy('createdAt', 'desc')]; if (last) c.push(startAfter(last));
      const s = await getDocs(query(collection(C.db, 'events'), ...c, limit(N))); if (tvFor !== id) return;
      s.docs.forEach(d => { const x = d.data(), p = String(x.channel || '').split(':'); if (p[0] === 'app') E.push({ at: ms(x.createdAt), v: x.type === 'visit', dev: x.blockId, who: x.memberId || '', m: { '30s': 30, '2m': 120, '5m': 300, '15m': 900, '30m': 1800 }[p[1]] || 0 }); });
      if (s.docs.length < N) { full = true; break; } last = s.docs[N - 1];
    }
    if (!full) throw new Error('יותר מדי ביקורים בתקופה. בחרו תקופה קצרה יותר');
    const by = new Map(), V = []; E.sort((x, y) => x.at - y.at || y.v - x.v);
    for (const e of E) { if (e.v) { const v = { at: e.at, who: e.who, m: 0 }; by.set(e.dev, v); V.push(v); continue; } const v = by.get(e.dev); if (v) { v.m = Math.max(v.m, e.m); v.who ||= e.who; } }
    TV = V;
  } catch (e) { console.error(e); if (tvFor !== id) return; tvErr = e.code || e.message; }
  paintTime();
}

/* ── חישוב ── האזנה = אדם אחד ששמע פרק אחד ביום אחד לפחות 30 שניות. §1024 צפייה = אותו דבר בסרטון (vsec). צפייה נספרת גם כהאזנה */
const okW = x => who === 'all' || x.show === who;
function agg(a, b, w = who) {
  const R = PL.filter(x => x.day >= a && x.day <= b && (w === 'all' || x.show === w)), L = R.filter(x => x.sec >= 30), V = R.filter(x => x.vsec >= 30), best = new Map();
  for (const x of L) { const k = x.who + '|' + x.ep; best.set(k, Math.max(best.get(k) || 0, x.max || 0)); }
  const A = AC.filter(x => x.day >= a && x.day <= b && (w === 'all' || x.show === w)), n = f => A.filter(f).length, ppl = new Set(L.map(x => x.who));
  return { R, L, A, v: V.length, vu: new Set(V.map(x => x.who)).size, vh: R.reduce((s, x) => s + (x.vsec || 0), 0) / 3600, l: L.length, uniq: ppl.size, guests: [...ppl].filter(x => x.startsWith('g_')).length, hrs: R.reduce((s, x) => s + x.sec, 0) / 3600, keep: best.size ? [...best.values()].reduce((s, x) => s + x, 0) / best.size / 100 : 0, best, shares: n(x => x.act === 'share' || x.act === 'shareClip'), cuts: n(x => x.act === 'cut'), fol: n(x => x.act === 'follow') - n(x => x.act === 'unfollow'), off: n(x => x.act === 'unfollow') };
}
const fanN = (k, id) => FANS.filter(f => (f[k] || []).includes(id)).length;
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const followers = () => FANS.filter(f => (f.follow || []).some(i => who === 'all' || i === who)).length;
// §961 מי במעקב ומי מהם באמת יכול לקבל פוש: מאושר + אפליקציה עם התראות. בשמות מוצג רק המעקב - האזנות נשארות מספרים (terms.html: סטטיסטיקה מצטברת)
const folIn = f => (f.follow || []).filter(i => (who === 'all' || i === who) && SH.some(s => s.id === i));
function folList() {
  const by = new Map((C.fans ? C.fans() : []).map(f => [f.id, f]));
  return FANS.filter(f => folIn(f).length && by.has(f.id)).map(f => { const m = by.get(f.id); return { n: `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name || 'בלי שם', phone: m.phone || '', ok: m.status === 'approved' && !!(C.canPush && C.canPush(m)), quiet: f.quiet === true, shows: folIn(f).map(i => SH.find(s => s.id === i).name) }; }).sort((a, b) => a.n.localeCompare(b.n, 'he'));
}
function folView(F) {
  const q = folQ.trim(), g = F.filter(x => folG === 'all' || x.ok === (folG === 'ok')), R = q ? g.filter(x => (x.n + ' ' + x.phone).includes(q)) : g, cut = folAll || q ? R : R.slice(0, 30), nOk = F.filter(x => x.ok).length;
  const p = (id, t, n) => `<button class="pill" data-folg="${id}" aria-pressed="${folG === id}">${t} (${nf(n)})</button>`;
  return `<div class="yzp-c"><h2>מי במעקב</h2><div class="mut">מי שלא יכול לקבל פוש: לא אישר התראות, או שאין לו אפליקציה.</div>${F.length ? `<div class="flt" style="margin:12px 0 10px">${p('all', 'כולם', F.length)}${p('ok', 'יכולים לקבל פוש', nOk)}${p('no', 'לא יכולים לקבל', F.length - nOk)}<input class="fld" id="yzpF" style="max-width:240px" placeholder="שם או טלפון" aria-label="חיפוש במעקב" value="${esc(folQ)}"></div>
  <div class="sw"><table><thead><tr><th>אוהד</th><th>פודקאסטים במעקב</th><th>פוש</th></tr></thead><tbody>${cut.map(x => `<tr><td><b>${esc(x.n)}</b><div class="mut" dir="ltr" style="text-align:right">${esc(x.phone)}</div></td><td>${esc(x.shows.join(', '))}</td><td>${x.ok ? 'יכול לקבל' + (x.quiet ? '<div class="mut">לא בין 23:00 ל-08:00</div>' : '') : '<span class="mut">לא יכול לקבל</span>'}</td></tr>`).join('') || '<tr><td colspan="3" class="mut">לא נמצאו אוהדים.</td></tr>'}</tbody></table></div>${cut.length < R.length ? `<button class="btn" data-folall style="margin-top:10px">להציג את כל ה-${nf(R.length)}</button>` : ''}` : '<div class="mut" style="margin-top:8px">עוד אין אוהדים במעקב.</div>'}</div>`;
}
// §983 אותם אוהדים, שני סוגי ביקורים: כאלה שנכנסו בהם לפודקאסטים, וכל השאר. מנהלים לא נספרים
function timeCmp(a) {
  const adm = new Set((C.fans ? C.fans() : []).filter(f => f.isAdmin === true).map(f => f.id)), by = new Map();
  for (const v of TV) if (v.who && !adm.has(v.who) && key(v.at) >= a) (by.get(v.who) || by.set(v.who, []).get(v.who)).push(v);
  const pod = new Set(), ppl = new Set();
  for (const x of AC) { if (x.act !== 'open' || x.day < T0 || x.day < a) continue; const t = ms(x.at) + 6e4, v = (by.get(x.who) || []).filter(v => v.at <= t).pop(); if (v) { pod.add(v); ppl.add(x.who); } }   // דקה: הכניסה והביקור נרשמים כמעט יחד
  const W = [...pod], O = [...ppl].flatMap(w => by.get(w).filter(v => !pod.has(v))), sh = (L, s) => L.length ? L.filter(v => v.m >= s).length / L.length : 0;
  return { ppl: ppl.size, w: W.length, o: O.length, rows: [[120, 'נשארו מעל 2 דקות'], [300, 'נשארו מעל 5 דקות'], [900, 'נשארו מעל 15 דקות']].map(([s, t]) => ({ s, t, w: sh(W, s), o: sh(O, s) })) };
}
// רק הכרטיס הזה מתחלף, כדי לא לקטוע הקלדה בחיפוש או בטופס
const paintTime = () => { const el = root && root.querySelector('#yzpTime'); if (el) el.outerHTML = timeView(dkey(dnum(key(Date.now())) - per + 1)); };
function timeView(a) {
  if (who !== 'all') return '';
  const box = x => `<div class="yzp-c" id="yzpTime"><h2>כמה זמן נשארים באפליקציה</h2>${x}</div>`, mut = t => `<div class="mut">${t}</div>`;
  if (tvErr) return box(mut('הנתון לא נטען: ' + esc(tvErr)));
  if (!TV) return box(mut('טוען…'));
  const t = timeCmp(a); if (!t.w) return box(mut(`נמדד מ-${dstr(T0)}. עוד אין ביקורים עם פודקאסטים בתקופה הזאת.`));
  const bar = (l, v, c) => `<div class="hb"><span>${l}</span><span><i style="width:${v * 100}%${c}"></i></span><span class="n">${pct(v)}</span></div>`, r = t.rows[1], d = Math.round((r.w - r.o) * 100);
  const sum_ = t.w < 30 || t.o < 30 ? 'עוד מוקדם למסקנה. צריך לפחות 30 ביקורים מכל סוג.' : Math.abs(d) < 5 ? 'אין הבדל של ממש בין שני סוגי הביקורים.' : `כשנכנסים לפודקאסטים, ${pct(r.w)} מהביקורים נמשכים מעל 5 דקות. בביקורים האחרים של אותם אוהדים: ${pct(r.o)}.`;
  return box(mut(`אותם ${t.ppl === 1 ? 'אוהד אחד' : nf(t.ppl) + ' אוהדים'}: ${nf(t.w)} ביקורים עם פודקאסטים, ${nf(t.o)} ביקורים בלי.`) + `<b style="display:block;margin:10px 0 4px">${sum_}</b><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:6px 28px;margin-top:10px">${t.rows.map(x => `<div><div style="font-weight:600;margin-bottom:4px">${x.t}</div>${bar('עם פודקאסטים', x.w, '')}${bar('בלי פודקאסטים', x.o, ';background:#B9C3D6')}</div>`).join('')}</div>` + `<div class="mut" style="margin-top:10px">נספר רק זמן שהאפליקציה פתוחה על המסך. האזנה במסך נעול לא נכללת. נמדד מ-${dstr(T0)}.</div>`);
}
const cmp = (n, o) => !o ? 'אין עדיין תקופה קודמת להשוואה' : (n >= o ? '↑ ' : '↓ ') + pct(Math.abs(n - o) / o) + ' מהתקופה הקודמת';

function dataView() {
  const T = dnum(key(Date.now())), a = dkey(T - per + 1), b = dkey(T), A = agg(a, b), B = agg(dkey(T - per * 2 + 1), dkey(T - per)), by = SH.map(p => ({ p, ...agg(a, b, p.id) })), vis = by.filter(x => (who === 'all' || x.p.id === who) && (x.p.visible || x.l)).sort((x, y) => y.l - x.l);
  const k = (t, v, s) => `<div class="yzp-c"><span class="mut">${t}</span><b>${v}</b><span class="mut">${s}</span></div>`;
  const flt = `<div class="flt">${[[1, 'היום'], [7, '7 ימים'], [30, '30 ימים']].map(x => `<button class="pill" data-per="${x[0]}" aria-pressed="${per === x[0]}">${x[1]}</button>`).join('')}<span class="gap"></span><button class="pill" data-who="all" aria-pressed="${who === 'all'}">כל הפודקאסטים</button>${SH.map(p => `<button class="pill" data-who="${esc(p.id)}" aria-pressed="${who === p.id}">${esc(p.name)}</button>`).join('')}<span class="gap"></span><button class="pill" data-reload>רענון</button></div>`;
  const likes = x => sum(FANS, f => (f.likeEps || []).filter(i => x === 'all' || EP.get(i)?.p.id === x).length), loves = sum(SH.filter(p => who === 'all' || p.id === who), p => fanN('likeShows', p.id));
  const F = folList(), sv = FANS.map(f => (f.saved || []).filter(s => who === 'all' || s.show === who || EP.get(s.id)?.p.id === who).length);
  const kp = `<div class="kp">${k('אוהדים שהאזינו', nf(A.uniq), A.guests ? `מהם ${nf(A.guests)} בלי חשבון, מקישור ששותף` : who === 'all' ? `מתוך ${nf(new Set(AC.filter(x => x.act === 'open' && x.day >= a).map(x => x.who)).size)} שנכנסו לדף` : cmp(A.uniq, B.uniq))}${k('האזנות', nf(A.l), cmp(A.l, B.l))}${k('זמן האזנה', span(A.hrs), cmp(A.hrs, B.hrs))}${k('כמה שומעים מפרק', A.l ? pct(A.keep) : '-', 'בממוצע')}${k('במעקב ועדכונים', nf(followers()), `${A.fol >= 0 ? '+' : '-'}${nf(Math.abs(A.fol))} בתקופה`)}${k('יכולים לקבל פוש', nf(F.filter(x => x.ok).length), `מתוך ${nf(F.length)} במעקב`)}${k('פרקים שנשמרו', nf(sum(sv, x => x)), sv.filter(Boolean).length === 1 ? 'אוהד אחד שמר, מאז ההתחלה' : `${nf(sv.filter(Boolean).length)} אוהדים שמרו, מאז ההתחלה`)}${k('לבבות', nf(likes(who)), `על פרקים. ועוד ${nf(loves)} על הפודקאסטים, מאז ההתחלה`)}</div>
  <div class="mut" style="margin:-4px 0 14px">האזנה = אוהד אחד ששמע פרק אחד ביום אחד, לפחות 30 שניות. מי שצפה בסרטון נספר גם כאן.</div>
  <div class="yzp-c"><h2>צפייה בסרטונים</h2>${A.v ? `<b style="display:block;margin:6px 0 2px">${A.v === 1 ? 'צפייה אחת' : nf(A.v) + ' צפיות'} של ${A.vu === 1 ? 'אוהד אחד' : nf(A.vu) + ' אוהדים'}, ${span(A.vh)}</b><div class="mut">${pct(A.v / A.l)} מההאזנות היו עם סרטון. ` : '<div class="mut">עוד אין צפיות בתקופה הזאת. '}צפייה = לפחות 30 שניות של סרטון. נמדד מ-24.12. ${IX.tv === 'on' ? 'הסרטונים פתוחים לכולם.' : 'הסרטונים פתוחים כרגע רק לצוות.'}</div></div>`;
  if (!PL.length && !AC.length) return flt + kp + folView(F) + `<div class="yzp-c"><h2>עוד אין האזנות</h2><div class="mut">${IX.mode === 'on' ? 'הסקשן פתוח. ברגע שאוהדים יאזינו, המספרים יופיעו כאן.' : 'הסקשן עוד לא פתוח לאוהדים. פותחים אותו בלשונית "ניהול".'}</div></div>`;

  const days = Array.from({ length: per }, (_, i) => dkey(T - per + 1 + i)), dv = days.map(d => A.L.filter(x => x.day === d).length), mx = Math.max(...dv, 1);
  const hr = Array(12).fill(0); A.L.forEach(x => { hr[Math.floor((x.hour || 0) / 2)]++; }); const hm = Math.max(...hr, 1);
  const rows = [...new Set([...A.L.map(x => x.ep), ...FANS.flatMap(f => (f.saved || []).map(s => s.id)).filter(i => EP.has(i) && (who === 'all' || EP.get(i).p.id === who))])].map(id => { const L = A.L.filter(x => x.ep === id), pm = [...A.best].filter(([q]) => q.endsWith('|' + id)).map(x => x[1]); return { id, e: EP.get(id), l: L.length, keep: pm.length ? sum(pm, x => x) / pm.length / 100 : 0, hearts: fanN('likeEps', id), saves: FANS.filter(f => (f.saved || []).some(s => s.id === id)).length, shares: A.A.filter(x => x.ep === id && (x.act === 'share' || x.act === 'shareClip')).length, cuts: A.A.filter(x => x.ep === id && x.act === 'cut').length, d: EP.get(id)?.d || '' }; }).sort((x, y) => sort === 'd' ? y.d.localeCompare(x.d) : y[sort] - x[sort]).slice(0, 30);
  const th = (id, t) => `<th ${sort === id ? 'aria-sort="descending"' : ''}><button data-sort="${id}">${t}</button></th>`, hb = (l, v, m) => `<div class="hb"><span>${l}</span><span><i style="width:${m ? v / m * 100 : 0}%"></i></span><span class="n">${nf(v)}</span></div>`;

  // מסקנות רק כשיש מספיק נתונים - פחות מ-30 האזנות זה מקרה, לא מסקנה
  const I = [], act = by.filter(x => x.l >= 10);
  if (who === 'all' && A.l >= 30 && act.length > 1) {
    const t = [...act].sort((x, y) => y.l - x.l)[0], g = [...act].sort((x, y) => y.keep - x.keep), n = g[g.length - 1];
    I.push([`הכי הרבה האזנות: ${t.p.name}`, `${nf(t.l)} האזנות, ${pct(t.l / A.l)} מהכול.`, 'מתאים להיות ראשון במסך הפודקאסטים']);
    if (g[0].keep - n.keep >= .05) I.push([`הכי נשארים עד הסוף: ${g[0].p.name}`, `${pct(g[0].keep)} מהפרק בממוצע, לעומת ${pct(n.keep)} אצל ${n.p.name}.`, 'קהל שמקשיב עד הסוף: המקום הנכון לחשיפה של עסק']);
    const ph = hr.indexOf(hm); I.push([`השעות החזקות: ${String(ph * 2).padStart(2, '0')}:00 עד ${String(ph * 2 + 2).padStart(2, '0')}:00`, `${pct(hm / A.l)} מההאזנות מתחילות אז.`, 'זה הזמן לשתף קטע או להעלות סטורי']);
    const ep = rows.filter(r => r.l >= 10 && r.e).sort((x, y) => y.shares - x.shares)[0]; if (ep && ep.shares >= 3) I.push(['הפרק שהכי משתפים', `"${ep.e.t}": ${nf(ep.shares)} שיתופים.`, 'לחתוך ממנו קטע קצר לאינסטגרם']);
  }
  const ins = `<div class="yzp-c"><h2>מה כדאי לדעת</h2>${I.length ? `<div class="ins">${I.map(x => `<div><b dir="auto">${esc(x[0])}</b>${esc(x[1])}<div class="do">${esc(x[2])}</div></div>`).join('')}</div>` : `<div class="mut">${who !== 'all' ? 'המסקנות מוצגות כשמסתכלים על כל הפודקאסטים יחד.' : 'עוד מוקדם. המסקנות יופיעו מ-30 האזנות בתקופה, כדי לא להסיק ממקרה אחד או שניים.'}</div>`}</div>`;
  const pe = PU.filter(x => okW(x) && key(ms(x.createdAt)) >= a && x.status !== 'cancelled'), pid = new Set(pe.map(x => x.ep)), sent = sum(pe, x => x.sent || 0), opened = new Set(A.A.filter(x => x.act === 'pushOpen' && pid.has(x.ep)).map(x => x.who + x.ep)).size, heard = new Set(A.L.filter(x => x.src === 'push' && pid.has(x.ep)).map(x => x.who + x.ep)).size;
  const lands = new Set(A.A.filter(x => x.act === 'land').map(x => x.who + x.ep)).size, lg = new Set(A.L.filter(x => x.who.startsWith('g_')).map(x => x.who + x.ep)).size, dl = new Set(A.A.filter(x => x.act === 'dl').map(x => x.who)).size, sm = Math.max(A.shares, lands, 1);
  return flt + kp + ins + timeView(a) + `<div class="two"><div class="yzp-c"><h2>האזנות לפי יום</h2><div class="ch"><span class="ymax">${nf(mx)}</span><div class="cols">${days.map((d, i) => `<i tabindex="0" style="--h:${dv[i] / mx * 100}%" data-tip="${dstr(d)}\n${nf(dv[i])} האזנות"></i>`).join('')}</div><div class="ax"><span>${dstr(a)}</span>${per > 1 ? `<span>${dstr(b)}</span>` : ''}</div></div></div>
  <div class="yzp-c"><h2>מתי מאזינים</h2><div class="ch"><span class="ymax">${nf(hm)}</span><div class="cols">${hr.map((v, i) => `<i tabindex="0" style="--h:${v / hm * 100}%" data-tip="${String(i * 2).padStart(2, '0')}:00-${String(i * 2 + 2).padStart(2, '0')}:00\n${nf(v)} האזנות"></i>`).join('')}</div><div class="ax"><span>00:00</span><span>12:00</span><span>24:00</span></div></div></div></div>
  <div class="yzp-c"><h2>השוואה בין הפודקאסטים</h2><div class="sw"><table><thead><tr><th>פודקאסט</th><th>האזנות</th><th>זמן האזנה</th><th>שומעים מפרק</th><th>במעקב</th><th>לבבות לפודקאסט</th><th>שיתופים</th><th>קטעים שנחתכו</th></tr></thead><tbody>${vis.map(x => `<tr><td><div class="who"><img src="${img(x.p)}" alt=""><b>${esc(x.p.name)}</b></div></td><td class="n">${nf(x.l)}</td><td class="n">${span(x.hrs)}</td><td class="n">${x.l ? pct(x.keep) : '-'}</td><td class="n">${nf(fanN('follow', x.p.id))}</td><td class="n">${nf(fanN('likeShows', x.p.id))}</td><td class="n">${nf(x.shares)}</td><td class="n">${nf(x.cuts)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="yzp-c"><h2>הפרקים</h2><div class="mut">לוחצים על כותרת כדי למיין, ועל פרק כדי לראות איפה הפסיקו להאזין. לבבות ושמירות: מאז ההתחלה.</div><div class="sw"><table><thead><tr><th>פרק</th>${th('d', 'עלה')}${th('l', 'האזנות')}${th('keep', 'שומעים מהפרק')}${th('hearts', 'לבבות')}${th('saves', 'שמירות')}${th('shares', 'שיתופים')}${th('cuts', 'קטעים')}</tr></thead><tbody>${rows.map(r => `<tr class="lnk" data-ep="${esc(r.id)}"><td><div class="who">${r.e ? `<img src="${img(r.e.p)}" alt="">` : ''}<div><button dir="auto">${esc(r.e?.t || 'פרק ישן')}</button><div class="mut">${esc(r.e?.p.name || '')}</div></div></div></td><td class="n">${r.d ? dstr(key(new Date(r.d))) : '-'}</td><td class="n">${nf(r.l)}</td><td class="n">${r.l ? pct(r.keep) : '-'}</td><td class="n">${nf(r.hearts)}</td><td class="n">${nf(r.saves)}</td><td class="n">${nf(r.shares)}</td><td class="n">${nf(r.cuts)}</td></tr>`).join('') || '<tr><td colspan="8" class="mut">אין האזנות בתקופה הזאת.</td></tr>'}</tbody></table></div></div>
  <div class="two"><div class="yzp-c"><h2>התראות על פרק חדש</h2><div class="mut">${pe.length === 1 ? 'התראה אחת בתקופה' : nf(pe.length) + ' התראות בתקופה'}</div>${sent ? hb('נשלחו', sent, sent) + hb('פתחו', opened, sent) + hb('האזינו', heard, sent) + `<div class="mut">אחוז פתיחה: ${pct(opened / sent)}. הפסיקו לעקוב: ${nf(A.off)}</div>` : '<div class="mut">לא נשלחו התראות בתקופה הזאת.</div>'}</div>
  <div class="yzp-c"><h2>שיתופים</h2><div class="mut">מהשיתוף ועד לחיצה על הורדה</div>${hb('שיתפו', A.shares, sm)}${hb('פתחו קישור', lands, sm)}${hb('האזינו בלי חשבון', lg, sm)}${hb('לחצו לאפליקציה', dl, sm)}</div></div>${folView(F)}`;
}

/* ── ניהול ── */
const MODES = [['off', 'סגור', 'אף אחד לא רואה את הפודקאסטים, ולא נשלחות התראות.'], ['team', 'רק לצוות', 'רואים רק מנהלים ומי שהוספת כאן למטה. ככה בודקים לפני שפותחים.'], ['on', 'פתוח לכולם', 'כל האוהדים רואים את הרצועה בדף הבית ואת מסך הפודקאסטים.']];
const ST = { queued: 'ממתינה', sending: 'נשלחת עכשיו', sent: 'נשלחה', cancelled: 'בוטלה' };
function manageView() {
  if (!M) return '<div class="mut">טוען…</div>';
  if (!SH.length) return '<div class="yzp-c"><h2>השרת עוד לא משך את הפודקאסטים</h2><div class="mut">זה קורה לבד תוך 5 דקות מהפריסה.</div></div>';
  const by = id => SH.find(s => s.id === id), ex = by(M.shows.find(s => s.visible)?.id) || SH[0], e = ex.eps?.[0] || { t: 'שם הפרק' }, fill = s => esc(s.replaceAll('{podcast}', ex.name).replaceAll('{episode}', e.t));
  const sx = (i, k, t) => `<label class="sx"><input type="checkbox" data-i="${i}" data-k="${k}" ${M.shows[i][k] ? 'checked' : ''}>${t}</label>`, fans = C.fans ? C.fans() : [], nm = f => `${f.firstName || ''} ${f.lastName || ''}`.trim() || f.name || 'בלי שם';
  const T = FANS.filter(f => f.tester === true), q = testQ.trim(), hit = q.length > 1 ? fans.filter(f => (nm(f) + ' ' + (f.phone || '')).includes(q)).slice(0, 6) : [];
  return `<div class="yzp-c"><h2>מי רואה את הפודקאסטים</h2><div class="flt" style="margin:10px 0 6px">${MODES.map(m => `<button class="pill" data-mode="${m[0]}" aria-pressed="${M.mode === m[0]}">${m[1]}</button>`).join('')}</div><div class="mut">${MODES.find(m => m[0] === M.mode)[2]}${M.mode !== IX.mode ? ' <b>עוד לא נשמר.</b>' : ''}</div>
  ${M.mode === 'team' || T.length ? `<label class="l" for="yzpT">להוסיף מישהו לבדיקה</label><input class="fld" id="yzpT" style="max-width:360px" placeholder="שם או טלפון" value="${esc(testQ)}"><div id="yzpHit">${hit.map(f => `<button class="btn" data-test="${esc(f.id)}" data-on="1">${esc(nm(f))} +</button>`).join(' ')}</div><div style="margin-top:8px">${T.map(t => `<button class="btn" data-test="${esc(t.id)}">${esc(nm(fans.find(f => f.id === t.id) || {}))} ✕</button>`).join(' ') || '<span class="mut">עוד לא הוספת אף אחד. מנהלים רואים תמיד.</span>'}</div>` : ''}</div>
  <div class="two"><div class="yzp-c"><h2>הפודקאסטים שלנו</h2><div class="mut">הסדר כאן הוא הסדר בדף הבית ובמסך הפודקאסטים ("הכל"). אפשר לשנות שם בלחיצה עליו. פרק חדש נכנס לבד.</div>
  ${M.shows.map((x, i) => { const p = by(x.id); return `<div class="pm"><img class="${x.visible ? '' : 'off'}" src="${img(p)}" alt=""><div><input class="fld nm" data-nm="${i}" maxlength="80" dir="auto" aria-label="השם שמוצג לאוהדים" title="השם שמוצג לאוהדים. משיכת הפרקים לא משנה אותו" value="${esc(x.name ?? p.name)}"><div class="mut" dir="auto">${nf(p.total)} פרקים · אחרון: ${esc(p.eps?.[0]?.t || '')}</div><div class="tg">${sx(i, 'visible', 'מוצג לאוהדים')}${sx(i, 'push', 'התראות על פרק חדש')}<span><button class="btn" data-mv="-1" data-i="${i}" ${i ? '' : 'disabled'} aria-label="${esc(p.name)}: למעלה">↑</button> <button class="btn" data-mv="1" data-i="${i}" ${i < M.shows.length - 1 ? '' : 'disabled'} aria-label="${esc(p.name)}: למטה">↓</button></span></div></div></div>`; }).join('')}
  <div class="mut" style="margin-top:8px">${RUN.at ? 'בדיקת פרקים אחרונה: ' + tm(RUN.at) : ''}${RUN.errors?.length ? `<br><b>לא הצלחנו למשוך:</b> <span dir="ltr">${esc(RUN.errors.join(', '))}</span>` : ''} <button class="btn" data-pull ${busy ? 'disabled' : ''}>לבדוק עכשיו</button></div></div>
  <div><div class="yzp-c"><h2>הוספת פודקאסט</h2><div class="mut">מדביקים את כתובת ה-RSS, והשם, התמונה והפרקים נמשכים לבד.</div><form class="row" id="yzpAdd"><input class="fld" id="yzpRss" type="url" dir="ltr" placeholder="https://..." aria-label="כתובת RSS" required value="${esc(draft?.feed || '')}"><button class="btn" ${busy ? 'disabled' : ''}>בדיקה</button></form><div>${draft?.name ? `<div class="ph"><img src="${img(draft)}" alt=""><div style="flex:1"><b>${esc(draft.name)}</b><span class="mut">${nf(draft.total)} פרקים</span></div><button class="btn p" data-add ${busy ? 'disabled' : ''}>הוספה</button></div>` : draft?.err ? `<div class="mut" style="margin-top:10px">${esc(draft.err)}</div>` : ''}</div></div>
  <div class="yzp-c"><h2>ההתראה לאוהדים</h2><div class="mut">נשלחת רק למי שלחץ "למעקב ועדכונים"</div><label class="l" for="yzpPt">כותרת</label><input class="fld" id="yzpPt" data-m="pushTitle" maxlength="60" value="${esc(M.pushTitle)}"><label class="l" for="yzpPb">טקסט</label><input class="fld" id="yzpPb" data-m="pushBody" maxlength="120" value="${esc(M.pushBody)}"><div class="mut" style="margin-top:4px">{podcast} = שם הפודקאסט, {episode} = שם הפרק</div>
  <div class="ph"><img src="${img(ex)}" alt=""><div><b id="yzpV1">${fill(M.pushTitle)}</b><span id="yzpV2" dir="auto">${fill(M.pushBody)}</span></div></div>
  <label class="sx" style="margin-top:12px"><input type="checkbox" data-q ${M.quiet ? 'checked' : ''}>לעכב התראות בין 23:00 ל-08:00 (לכל הפודקאסטים)</label><div class="mut" style="margin-top:4px">${M.quiet ? 'עכשיו: פרק שעולה בין 23:00 ל-08:00 יישלח לכולם רק ב-08:00 בבוקר.' : 'עכשיו: ההתראה יוצאת מיד כשהפרק עולה, בכל שעה. אוהד שבחר "לא בין 23:00 ל-08:00" יקבל אותה ב-08:00.'} מסמנים כדי לעכב לבוקר, מורידים את הסימון כדי לשלוח מיד. ${nf(FANS.filter(x => x.quiet === true).length)} אוהדים בחרו "לא בין 23:00 ל-08:00".</div></div></div></div>
  <div class="yzp-save"><button class="btn p" data-save ${dirty && !busy ? '' : 'disabled'}>${busy === 'save' ? 'שומר…' : 'שמירת השינויים'}</button><span class="mut">${esc(msg) || (dirty ? 'יש שינויים שלא נשמרו' : '')}</span></div>
  <div class="yzp-c"><h2>התראות אחרונות</h2>${PU.length ? `<div class="sw"><table><thead><tr><th>פרק</th><th>מצב</th><th>מתי</th><th>הגיעו</th><th>בלי התראות בטלפון</th><th>נכשלו</th><th></th></tr></thead><tbody>${PU.slice(0, 15).map(p => `<tr><td><b>${esc(p.showName)}</b><div class="mut" dir="auto">${esc(p.title)}</div>${p.onlyQuiet ? '<div class="mut">ב-08:00, למי שבחר לא לקבל בין 23:00 ל-08:00</div>' : p.skipQuiet ? '<div class="mut">מיד, לכל השאר</div>' : ''}</td><td>${ST[p.status] || ''}</td><td class="n">${tm(p.sentAt || p.sendAt)}</td><td class="n">${nf(p.sent)}</td><td class="n">${nf(p.noDevice)}</td><td class="n">${nf(p.failed)}</td><td>${p.status === 'queued' ? `<button class="btn" data-cancel="${esc(p.id)}">ביטול</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="mut">עוד לא נשלחו התראות.</div>'}</div>
  <div class="yzp-c"><h2>משימה פתוחה: תמלול וכתוביות</h2><div class="mut">נדחה, נחזור לזה בהמשך. העלות שחושבה: בערך 0.61 דולר לחודש לכל הפודקאסטים, תשלום פעם אחת לפרק.</div><ul style="margin:8px 0 0;padding-inline-start:18px;line-height:1.7"><li>להחליט אם מתמללים, ולאילו פודקאסטים</li><li>לקבל אישור מהיוצרים לתמלל</li><li>לתמלל שני פרקים לניסיון ולבדוק את הדיוק בעברית</li><li>לתמלל רק פרקים חדשים, לא את כל הארכיון</li></ul></div>`;
}
function draw() {
  if (!root) return;
  const body = err ? `<div class="yzp-c"><h2>הנתונים לא נטענו</h2><div class="mut">${esc(err)}</div><button class="btn" data-reload style="margin-top:10px">ניסיון נוסף</button></div>` : busy === 'load' && !SH.length ? '<div class="yzp-c mut">טוען נתונים…</div>' : tab === 'data' ? dataView() : manageView();
  root.innerHTML = `<style>${CSS}</style><div class="flt"><button class="pill" data-tab="data" aria-pressed="${tab === 'data'}">נתונים</button><button class="pill" data-tab="manage" aria-pressed="${tab === 'manage'}">ניהול</button>${busy === 'load' ? '<span class="mut">מרענן…</span>' : ''}</div>${note ? `<div class="note">${esc(note)}</div>` : ''}${body}<div class="yzp-ov"></div><div class="yzp-tip" hidden></div>`;
}

/* פרק אחד: איפה הפסיקו להאזין. מחושב מהנקודה הכי רחוקה שכל מאזין הגיע אליה */
function epOpen(id) {
  const T = dnum(key(Date.now())), A = agg(dkey(T - per + 1), dkey(T), 'all'), far = [...A.best].filter(([q]) => q.endsWith('|' + id)).map(x => x[1]), e = EP.get(id); if (!far.length || !e) return;
  const n = 20, W = 600, H = 190, pts = Array.from({ length: n + 1 }, (_, i) => far.filter(m => m >= i / n * 100).length / far.length), X = i => 8 + i / n * (W - 50), Y = v => 12 + (1 - v) * (H - 42), half = pts.findIndex(v => v <= .5), mm = s => clock(s);
  $('.yzp-ov').innerHTML = `<div class="ov"><div class="yzp-c" role="dialog" aria-modal="true" aria-label="פרטי פרק"><button class="x" data-x aria-label="סגירה">✕</button><h2 dir="auto">${esc(e.t)}</h2><div class="mut">${esc(e.p.name)} · עלה ב-${tm(e.d)} · ${mm(e.s)}</div>
  <h2 style="margin-top:16px">כמה עדיין מאזינים בכל רגע</h2><div class="mut">${far.length === 1 ? 'מאזין אחד' : nf(far.length) + ' מאזינים'} בתקופה. ${far.length < 10 ? 'מעט מדי בשביל מסקנה.' : half > 0 ? `חצי מהמאזינים הפסיקו עד ${mm(half / n * e.s)}.` : 'יותר מחצי מהמאזינים נשארו עד הסוף.'}</div>
  <svg viewBox="0 0 ${W} ${H}" style="width:100%;direction:ltr;display:block" role="img" aria-label="עקומת האזנה לאורך הפרק">${[1, .5, 0].map(v => `<line x1="8" x2="${W - 42}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E7E7E0"/><text x="${W - 36}" y="${Y(v) + 4}">${v * 100}%</text>`).join('')}<path d="M${pts.map((v, i) => X(i) + ' ' + Y(v)).join('L')}" fill="none" stroke="#3E63B8" stroke-width="2" stroke-linejoin="round"/>${pts.map((v, i) => `<rect x="${X(i) - 13}" y="0" width="27" height="${H - 24}" fill="transparent" data-tip="${mm(i / n * e.s)}\n${pct(v)} עדיין מאזינים"/>`).join('')}<text x="8" y="${H - 6}">0:00</text><text x="${W - 42}" y="${H - 6}" text-anchor="end">${mm(e.s)}</text></svg></div></div>`;
  $('[data-x]').focus();
}
const clock = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
function tip(x, y, t) { const T = $('.yzp-tip'); T.textContent = t; T.hidden = false; const r = T.getBoundingClientRect(); T.style.left = Math.max(6, Math.min(innerWidth - r.width - 6, x - r.width / 2)) + 'px'; T.style.top = Math.max(6, y - r.height - 14) + 'px'; }

async function api(body, kind) {
  busy = kind; msg = ''; draw();
  let r; try { r = await C.api('/admin-podcasts', body); } catch (e) { r = { error: 'net' }; }
  busy = ''; return r || { error: 'net' };
}
const ERR = { not_admin: 'צריך להתחבר מחדש כמנהל', net: 'אין חיבור לשרת. נסו שוב.', invalid_request: 'חסר נוסח להתראה', bad_feed: 'לא מצאנו כאן פודקאסט. צריך כתובת RSS מלאה, לא קישור לספוטיפיי.', exists: 'הפודקאסט הזה כבר ברשימה', too_late: 'ההתראה כבר נשלחה' };
function bind() {
  const touch = () => { dirty = true; msg = ''; };
  root.addEventListener('pointermove', ev => { const b = ev.target.closest('[data-tip]'); if (b) tip(ev.clientX, ev.clientY, b.dataset.tip); else { const t = $('.yzp-tip'); if (t) t.hidden = true; } });
  root.addEventListener('focusin', ev => { const b = ev.target.closest('[data-tip]'); if (b) { const r = b.getBoundingClientRect(); tip(r.x + r.width / 2, r.y + 30, b.dataset.tip); } });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && root.isConnected) { const o = $('.yzp-ov'); if (o) o.innerHTML = ''; } });
  root.addEventListener('click', async ev => {
    if (ev.target.matches('.ov') || ev.target.closest('[data-x]')) { $('.yzp-ov').innerHTML = ''; return; }
    const row = ev.target.closest('tr.lnk'); if (row) return epOpen(row.dataset.ep);
    const b = ev.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.tab) { tab = d.tab; note = ''; } else if (d.per) { per = +d.per; if (loaded < per * 2) return load(); } else if (d.who) who = d.who; else if (d.sort) sort = d.sort;
    else if (d.folg) { folG = d.folg; folAll = false; } else if ('folall' in d) folAll = true;
    else if ('reload' in d) return load();
    else if (d.mode) { M.mode = d.mode; touch(); }
    else if (d.mv) { const i = +d.i, j = i + +d.mv; [M.shows[i], M.shows[j]] = [M.shows[j], M.shows[i]]; touch(); }
    else if ('save' in d) {
      if (M.mode === 'on' && IX.mode !== 'on' && !confirm('לפתוח את הפודקאסטים לכל האוהדים?')) return;
      const r = await api({ op: 'save', ...M }, 'save'); if (r.ok) { dirty = false; await load(); msg = 'נשמר'; } else msg = 'לא נשמר. ' + (ERR[r.error] || r.error);
    }
    else if ('pull' in d) { const r = await api({ op: 'refresh' }, 'pull'); if (r.ok) await load(); note = r.ok ? (r.errors.length ? 'חלק מהפודקאסטים לא נמשכו, הפירוט מתחת לרשימה' : 'הפרקים מעודכנים') : ERR[r.error] || r.error; }
    else if ('add' in d) { const r = await api({ op: 'add', feed: draft.feed }, 'add'); if (r.ok) { note = `${draft.name} נוסף. הוא מוסתר עד שתדליק "מוצג לאוהדים" ותשמור`; draft = null; if (M) M.shows.push({ id: r.id, name: draft.name, visible: false, push: true }); await load(); } else draft = { ...draft, name: '', err: ERR[r.error] || r.error }; }
    else if (d.test) { const r = await api({ op: 'tester', uid: d.test, on: d.on === '1' }, 'test'); if (r.ok) { testQ = ''; await load(); } else note = ERR[r.error] || r.error; }
    else if (d.cancel) { const r = await api({ op: 'cancelPush', id: d.cancel }, 'cancel'); note = r.ok ? 'ההתראה בוטלה' : ERR[r.error] || r.error; await load(); }
    else return;
    draw();
  });
  root.addEventListener('change', ev => { const t = ev.target; if (t.dataset.k) { M.shows[t.dataset.i][t.dataset.k] = t.checked; touch(); draw(); root.querySelector(`[data-i="${t.dataset.i}"][data-k="${t.dataset.k}"]`)?.focus(); } else if ('q' in t.dataset) { M.quiet = t.checked; touch(); draw(); } });
  root.addEventListener('input', ev => {
    const t = ev.target;
    if (t.id === 'yzpT') { testQ = t.value; const p = t.selectionStart; draw(); const n = $('#yzpT'); n.focus(); n.setSelectionRange(p, p); return; }
    if (t.id === 'yzpF') { folQ = t.value; const p = t.selectionStart; draw(); const n = $('#yzpF'); n.focus(); n.setSelectionRange(p, p); return; }
    if (t.dataset.nm) { M.shows[t.dataset.nm].name = t.value; touch(); $('[data-save]').disabled = false; $('.yzp-save .mut').textContent = 'יש שינויים שלא נשמרו'; return; }
    if (!t.dataset.m) return; M[t.dataset.m] = t.value; touch(); $('[data-save]').disabled = false;
    const ex = SH.find(s => s.id === M.shows.find(x => x.visible)?.id) || SH[0], f = s => s.replaceAll('{podcast}', ex.name).replaceAll('{episode}', ex.eps?.[0]?.t || ''); $('#yzpV1').textContent = f(M.pushTitle); $('#yzpV2').textContent = f(M.pushBody);
  });
  root.addEventListener('submit', async ev => {
    ev.preventDefault(); const feed = $('#yzpRss').value.trim(); draft = { feed }; const r = await api({ op: 'preview', feed }, 'preview');
    draft = r.ok ? { ...r, feed } : { feed, err: ERR[r.error] || r.error }; draw();
  });
}

const CSS = `.yzp{--ink:#0A2A66;--mut:#5B6B8C;--ln:#E7E7E0;--acc:#FFD400;--gray:#EEF0F5;--blue:#3E63B8;color:var(--ink);font-size:14px;line-height:1.45}.yzp *{box-sizing:border-box}.yzp [hidden]{display:none!important}.yzp button{cursor:pointer;font:inherit;color:inherit}.yzp input{font:inherit;color:inherit}.yzp :focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.yzp .pill{font-size:14px;font-weight:600;border:1px solid var(--ln);background:#fff;border-radius:999px;padding:7px 16px;min-height:36px}.yzp .pill[aria-pressed=true]{background:var(--ink);color:#fff;border-color:var(--ink)}
.yzp .flt{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:14px}.yzp .flt .gap{width:14px}.yzp .note{background:#FFF7DB;border:1px solid #F2D46B;border-radius:12px;padding:10px 14px;margin-bottom:14px;font-weight:500}
.yzp-c{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:16px;margin-bottom:14px;min-width:0}.yzp h2{font-size:16px;margin:0 0 2px;font-weight:700}.yzp .mut{color:var(--mut);font-size:13px}
.yzp .kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}.yzp .kp .yzp-c{margin:0;padding:13px 14px}.yzp .kp b{display:block;font-size:26px;font-weight:700;line-height:1.2;margin:2px 0}.yzp .two{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px}@media(max-width:900px){.yzp .two{grid-template-columns:minmax(0,1fr)}}@media(max-width:640px){.yzp .kp{grid-template-columns:repeat(2,minmax(0,1fr))}}.yzp .sw table tbody td{color:var(--ink)!important}.yzp .sw table tbody td .mut{color:var(--mut)}
.yzp .ins{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:10px}.yzp .ins>div{background:var(--gray);border-radius:12px;padding:12px 14px}.yzp .ins b{display:block;margin-bottom:3px}.yzp .ins .do{margin-top:8px;font-weight:600;color:var(--blue)}
.yzp .sw{overflow-x:auto}.yzp table{width:100%;border-collapse:collapse;font-size:13.5px}.yzp th,.yzp td{text-align:right;padding:9px 8px;border-top:1px solid var(--ln);vertical-align:middle}.yzp th{border-top:0;color:var(--mut);font-weight:600;font-size:12.5px;white-space:nowrap}.yzp th button{background:none;border:0;padding:4px 0;font-weight:600}.yzp th[aria-sort] button{color:var(--ink);text-decoration:underline;text-underline-offset:3px}.yzp .n{font-variant-numeric:tabular-nums;white-space:nowrap}
.yzp tr.lnk{cursor:pointer}.yzp tr.lnk:hover td{background:#FAFAF7}.yzp .who{display:flex;align-items:center;gap:10px;min-width:180px}.yzp .who img{width:38px;height:38px;border-radius:8px;flex:none}.yzp .who div{min-width:0}.yzp .who button{background:none;border:0;padding:0;text-align:right;font-weight:600}
.yzp .ch{direction:ltr;position:relative;margin-top:26px}.yzp .cols{display:flex;align-items:flex-end;gap:2px;height:170px;border-bottom:1px solid #C9CEDA;background:linear-gradient(var(--ln) 1px,transparent 1px) 0 0/100% 50%}.yzp .cols>i{flex:1;min-width:0;height:100%;display:flex;align-items:flex-end;justify-content:center}.yzp .cols>i::after{content:'';width:100%;max-width:24px;height:var(--h);background:var(--blue);border-radius:4px 4px 0 0}.yzp .cols>i:hover::after,.yzp .cols>i:focus::after{background:var(--ink)}.yzp .ax{display:flex;justify-content:space-between;font-size:12px;color:var(--mut);margin-top:5px}.yzp .ymax{position:absolute;top:-18px;left:0;font-size:12px;color:var(--mut)}
.yzp .hb{display:grid;grid-template-columns:120px 1fr 48px;gap:8px;align-items:center;margin:9px 0;font-size:13.5px}.yzp .hb span:nth-child(2){height:14px}.yzp .hb span i{display:block;height:100%;background:var(--blue);border-radius:4px 0 0 4px}
.yzp-tip{position:fixed;z-index:9990;background:var(--ink);color:#fff;padding:7px 10px;border-radius:8px;font-size:13px;pointer-events:none;white-space:pre}.yzp .ov{position:fixed;inset:0;background:rgba(10,42,102,.5);z-index:9980;display:grid;place-items:center;padding:16px}.yzp .ov .yzp-c{width:min(680px,100%);max-height:92vh;overflow:auto;margin:0}.yzp .x{float:left;width:40px;height:40px;border:0;border-radius:10px;background:var(--gray);font-size:17px}.yzp svg text{font:12px Rubik,sans-serif;fill:var(--mut)}
.yzp .pm{display:grid;grid-template-columns:64px minmax(0,1fr);gap:14px;padding:14px 0;border-top:1px solid var(--ln)}.yzp .pm>img{width:64px;height:64px;border-radius:12px}.yzp .pm .nm{font-weight:700;font-size:15px;min-height:38px;padding:6px 10px;margin-bottom:2px}.yzp .pm .tg{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:10px;align-items:center}.yzp .off{opacity:.55}
.yzp .sx{display:inline-flex;align-items:center;gap:8px;min-height:36px;cursor:pointer}.yzp .sx input{appearance:none;width:40px;height:24px;border-radius:99px;background:#B8C0D0;position:relative;margin:0;cursor:pointer}.yzp .sx input::after{content:'';position:absolute;width:18px;height:18px;border-radius:50%;background:#fff;top:3px;right:3px;transition:right .15s}.yzp .sx input:checked{background:var(--ink)}.yzp .sx input:checked::after{right:19px}
.yzp .btn{border:1px solid var(--ln);background:#fff;border-radius:10px;padding:8px 14px;min-height:40px;font-weight:600}.yzp .btn.p{background:var(--acc);border-color:var(--acc);font-weight:700}.yzp .btn:disabled{opacity:.45;cursor:default}.yzp .fld{width:100%;border:1px solid #B9C0D0;border-radius:10px;padding:9px 12px;min-height:42px;background:#fff}.yzp label.l{display:block;font-weight:600;margin:12px 0 4px}.yzp .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.yzp .row .fld{flex:1;width:auto;min-width:200px}
.yzp .ph{background:var(--gray);border-radius:14px;padding:12px;display:flex;gap:10px;align-items:center;margin-top:12px}.yzp .ph img{width:42px;height:42px;border-radius:10px}.yzp .ph b{display:block}.yzp-save{position:sticky;bottom:0;z-index:5;background:#fff;border:1px solid var(--ln);border-radius:14px;padding:10px 14px;margin-bottom:14px;display:flex;gap:12px;align-items:center;box-shadow:0 -4px 14px rgba(10,42,102,.08)}`;
