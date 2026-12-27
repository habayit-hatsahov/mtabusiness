// לשונית "נתונים" במסך הניהול. §1048 (רמי): קודם הליגה כמקשה אחת - כמה שיחקו וכמה סיימו לשחק (action league).
// אותו מסך משמש גם לפילוח של הניחוש הצהוב לבד (action insights). LG() = מבט על כל הליגה.
// כל המספרים מגיעים מהשרת בבקשה אחת . הניווט פנימה לא טוען שוב; שמות אמיתיים נטענים רק למי שמוצג.
import { splitRows, splitLine, doneLabel, BOTH_NOTE } from './admin-yl-split.mjs';
const DAY = 86400000, PAGE = 30;
export const SEG = {
  steady: ['קבועים', 'שיחקו בכל 3 המשחקים האחרונים'],
  mixed: ['לסירוגין', 'שיחקו לאחרונה, אבל לא בכל 3 המשחקים האחרונים'],
  new: ['חדשים', 'עוד לא עברו 3 משחקים מאז שהצטרפו'],
  risk: ['מתחילים להיעלם', 'שיחקו בעבר, ופספסו את המשחק האחרון או את שני האחרונים'],
  quit: ['הפסיקו', 'שיחקו בעבר, ופספסו 3 משחקים ברצף או יותר'],
  never: ['אף פעם לא שיחקו', 'נרשמו, היה לפחות משחק אחד, ולא שיחקו'],
};
export const DATA_CSS = `
.pzd-k{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}.pzd-k>div{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px}.pzd-k b{display:block;font-size:25px;font-weight:800;line-height:1.2}.pzd-k span{display:block;font-size:13.5px;font-weight:700}.pzd-k small{font-size:12.5px;color:var(--ink3)}
.pzd-r{display:block!important;width:100%;text-align:right;padding:10px 0!important;border-top:1px solid var(--line)!important;min-height:44px}.pz-h+.pzd-r,.pz-h+.pz-note+.pzd-r{border-top:0!important}
.pzd-l{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-size:14.5px}.pzd-l>span{min-width:0}.pzd-l>b{flex:none;font-variant-numeric:tabular-nums}
.pzd-bar{height:8px;background:var(--soft);border-radius:4px;overflow:hidden;margin-top:6px}.pzd-bar i{display:block;height:100%;background:var(--ink);border-radius:4px}
.pzd-go::after{content:"‹";color:var(--ink3);font-weight:700;margin-inline-start:8px}
.pzd-s{display:inline-flex;gap:3px;vertical-align:middle}.pzd-s i{width:13px;height:13px;border-radius:3px;border:1.5px solid var(--ink3);background:#fff}.pzd-s .f{background:var(--ink);border-color:var(--ink)}.pzd-s .h{background:linear-gradient(to top,var(--ink) 50%,#fff 50%);border-color:var(--ink)}
.pzd-bar.two{position:relative}.pzd-bar.two i{position:absolute;inset-inline-start:0;top:0;background:#B4BDCC}.pzd-bar.two i.d{background:var(--ink)}.pzd-2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0;font-size:14px;font-weight:600}.pzd-2 b{font-size:20px;font-weight:800}.pzd-2 .pz-note{display:block;font-weight:400}
.pzd-s .n{border:0;height:2px;background:#B4BDCC;align-self:center}
.pzd-c{display:flex;align-items:flex-end;gap:6px;height:96px}.pzd-c div{flex:1;text-align:center;font-size:12px;color:var(--ink3);display:flex;flex-direction:column;justify-content:flex-end;height:100%;min-width:0}.pzd-c b{color:var(--ink);font-size:13.5px}.pzd-c i{display:block;background:var(--ink);border-radius:4px 4px 0 0;max-width:34px;width:100%;margin:2px auto 4px;min-height:2px}
.pzd-g{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pzd-g .pz-card{margin:0 0 12px}
@media(max-width:560px){.pzd-k{grid-template-columns:1fr 1fr}.pzd-g{grid-template-columns:1fr;gap:0}}`;

export function createData({ root, api, searchMembers, esc, dayOf, fmt, vs, btn, top, qLabel, qOrder, draw }) {
  let D = null, path = [], more = 1, tab = 'yes', q = '', found = null, t = 0;
  const names = {};
  const LG = () => D?.kind === 'league';
  const cur = () => path[path.length - 1] || null;
  const nm = (u) => `<span data-nm="${esc(u)}">${esc(names[u] || D.by[u]?.nick || 'אוהד')}</span>`;
  const bar = (p) => `<div class="pzd-bar"><i style="width:${p || 0}%"></i></div>`;
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const go = (k, v, html) => `<button class="pzd-r" data-a="d" data-k="${k}" data-v="${esc(v)}">${html}</button>`;
  const lastClosed = () => D.closed[D.closed.length - 1] ?? -1;
  const ok = (p, i) => p.h[i] === '1' || p.h[i] === '2';

  function set(d) {
    if (!d || D?.raw === d) return;
    D = { ...d, raw: d, by: Object.fromEntries(d.players.map((p) => [p.uid, p])), closed: d.matches.map((m, i) => (m.status === 'open' ? -1 : i)).filter((i) => i >= 0) };
  }
  // רק מה שמוצג, עד 100 בבקשה; ממלא במקום בלי לצייר מחדש
  async function fill() {
    const want = [...new Set([...root.querySelectorAll('[data-nm]')].map((e) => e.dataset.nm))].filter((u) => !names[u]);
    for (let i = 0; i < want.length; i += 100) { try { Object.assign(names, (await api({ action: 'names', uids: want.slice(i, i + 100) })).names); } catch { return; } } // נשאר השם שבטבלאות
    for (const e of root.querySelectorAll('[data-nm]')) if (names[e.dataset.nm]) e.textContent = names[e.dataset.nm];
  }
  const strip = (p) => `<span class="pzd-s" aria-hidden="true">${D.closed.slice(-8).map((i) => `<i class="${p.h[i] === '-' ? 'n' : p.h[i] === '2' ? 'f' : p.h[i] === '1' ? 'h' : ''}"></i>`).join('')}</span>`;
  const LEG = () => `<div class="pz-note" style="margin-bottom:6px">כל ריבוע הוא משחק, והאחרון משמאל. מלא - ${LG() ? 'סיים לשחק' : 'השלים ניחוש'}, חצי - ${LG() ? 'שיחק ולא סיים הכול' : 'ניחש חלק'}, ריק - לא ${LG() ? 'שיחק' : 'ניחש'}, קו - עוד לא נרשם.</div>`;
  // מה עשה בכל אתגר במחזור אחד
  const each = (p, i) => { const m = D.matches[i], a = ['לא ניחש', 'ניחוש חלקי', 'השלים ניחוש'], b = ['לא שיחק בחידון', 'חידון באמצע', 'סיים חידון']; return [m.hasP && a[p.p[i]], m.hasQ && b[p.q[i]]].filter(Boolean).join(', '); };
  const person = (p, lgNick, lgAt, lgBy, mi = -1) => go('player', p.uid, `<span class="pzd-l"><span><b>${nm(p.uid)}</b></span>${strip(p)}</span><span class="pz-note">${lgNick ? `בליגה: ${esc(lgNick)}${lgAt ? ` · הצטרף לליגה: ${fmt(lgAt)}` : ''}${lgBy ? ` · ${lgBy}` : ''} · ` : `בטבלאות: ${esc(p.nick)} · `}${mi >= 0 ? `${each(p, mi)} · ` : ''}${p.of ? (LG() ? `שיחק ב-${p.sub} מתוך ${p.of} משחקים` : `ניחש ${p.sub} מתוך ${p.of}`) : 'עוד לא נסגר משחק מאז שנרשם'}${p.open ? ` · כבר ${LG() ? 'שיחק במשחק' : 'ניחש למשחק'} הפתוח` : ''}${p.lg ? '' : ' · לא בליגת חברים'}</span>`);
  const list = (ps, l, mi = -1) => (ps.slice(0, more * PAGE).map((p) => person(p, l?.nicks?.[p.uid], l?.joined?.[p.uid], l && p.uid !== l.manager ? (l.by?.[p.uid] ? `הוזמן על ידי ${nm(l.by[p.uid])}` : 'לא ידוע מי הזמין') : '', mi)).join('') || '<div class="pz-note">אין כאן אף אחד כרגע.</div>') + (ps.length > more * PAGE ? btn('dMore', `להציג עוד (נשארו ${ps.length - more * PAGE})`) : '');

  /* ── ראשי ── */
  function weeks(title, dates) {
    const n = 6, b = Array(n).fill(0), now = Date.parse(D.now);
    for (const d of dates) { const i = Math.floor((now - Date.parse(d)) / (7 * DAY)); if (i >= 0 && i < n) b[n - 1 - i]++; }
    const max = Math.max(1, ...b);
    return `<div class="pz-card"><div class="pz-h">${title} <small>לפי שבוע</small></div><div class="pzd-c">${b.map((v, i) => `<div><b>${v}</b><i style="height:${Math.round((v / max) * 52)}px"></i>${dayOf(now - (n - i) * 7 * DAY + DAY)}</div>`).join('')}</div><div class="pz-note" style="margin-top:6px">התאריך הוא תחילת השבוע. העמודה השמאלית היא 7 הימים האחרונים.</div></div>`;
  }
  // המשחק שמוצג למעלה: הפתוח עכשיו, ואם אין - האחרון שנסגר
  const curIdx = () => { const o = openIdx(); return o >= 0 ? o : lastClosed(); };
  function home() {
    if (!D.players.length) return '<div class="pz-card pz-note">עוד אף אחד לא הצטרף. הנתונים יופיעו כאן אחרי ההצטרפות הראשונה.</div>';
    return LG() ? homeLeague() : homeGuess();
  }
  const matchesCard = (title) => { const recent = [...D.matches].reverse(); return `<div class="pz-card"><div class="pz-h">${title} <small>מתוך מי שכבר נרשם</small></div>${recent.length ? recent.slice(0, 10).map(matchRow).join('') + (recent.length > 10 ? btn('d', `כל ${recent.length} המשחקים`, '', 'data-k="matches"') : '') : '<div class="pz-note">עוד לא נפתח משחק.</div>'}</div>`; };
  const when = (m) => `${esc(vs(m))}${m.status === 'open' ? ', פתוח עכשיו' : ''}`;
  // §1048 הליגה כמקשה אחת: שיחקו = התחילו לפחות אתגר אחד, סיימו לשחק = השלימו את כל האתגרים של המחזור
  function homeLeague() {
    const ps = D.players, n = ps.length, L = D.leagues, m = D.matches[curIdx()], now = Date.parse(D.now), c = D.compare;
    const wk = (at) => now - Date.parse(at) < 7 * DAY, inL = ps.filter((p) => p.lg).length, solo = L.filter((l) => l.uids.length === 1).length;
    const pair = (title, a, al, b, bl) => (a.of && b.of ? `<div style="padding:8px 0"><div class="pz-l">${title}</div>${[[al, a], [bl, b]].map(([l, x]) => `<div style="margin-bottom:8px"><div class="pzd-l"><span>${l}</span><b>${x.pct}%</b></div>${bar(x.pct)}</div>`).join('')}</div>` : '');
    const cmp = pair('ליגת חברים', c.league, 'נמצאים בליגת חברים', c.noLeague, 'לא נמצאים') + pair('תזכורת לפני כל משחק', c.push, 'הפעילו', c.noPush, 'לא הפעילו');
    return `<div class="pzd-k">
      <div><b>${n}</b><span>נרשמו לליגה</span><small>${pc(n, D.approved)}% מ-${D.approved.toLocaleString('he-IL')} החברים המאושרים</small></div>
      <div><b>${m ? m.played : '-'}</b><span>שיחקו</span><small>${m ? `${pc(m.played, m.elig)}% מהרשומים · ${when(m)}` : 'עוד לא היה משחק'}</small></div>
      <div><b>${m ? m.done : '-'}</b><span>${m ? doneLabel(m) : 'סיימו לשחק'}</span><small>${m ? `${pc(m.done, m.played)}% ממי ששיחק · ${when(m)}` : 'עוד לא היה משחק'}</small></div>
      <div><b>${D.segs.quit}</b><span>הפסיקו</span><small>פספסו 3 ברצף או יותר</small></div></div>
      <div class="pz-note" style="margin:0 2px 12px">שיחקו: התחילו לפחות אתגר אחד. סיימו: השלימו את כל האתגרים של המחזור. בכל משחק כל אוהד נספר פעם אחת. בלי מנהלים.</div>
      ${matchesCard('כמה שיחקו בכל משחק')}
      <div class="pz-card"><div class="pz-h">מי משחק ומי נעלם <small>לוחצים כדי לראות מי</small></div>${Object.entries(SEG).map(([k, [t, sub]]) => go('seg', k, `<span class="pzd-l"><span><b>${t}</b></span><b class="pzd-go">${D.segs[k]} · ${pc(D.segs[k], n)}%</b></span><span class="pz-note">${sub}</span>${bar(pc(D.segs[k], n))}`)).join('')}${btn('d', 'כל המשתתפים וחיפוש לפי שם', '', 'data-k="seg" data-v="all"')}</div>
      <div class="pzd-g">${weeks('נרשמו לליגה', ps.map((p) => p.at).filter(Boolean))}${weeks('ליגות חברים שנפתחו', L.map((l) => l.at))}</div>
      <div class="pz-card"><div class="pz-h">ליגות חברים <small>${inL} מתוך ${n} משתתפים נמצאים בליגה · ${L.filter((l) => wk(l.at)).length} נפתחו ב-7 ימים</small></div>${L.length ? `<div class="pz-note">בממוצע ${(L.reduce((a, l) => a + l.uids.length, 0) / L.length).toFixed(1)} חברים בליגה. ליגות עם חבר אחד בלבד: ${solo}.</div>${leagueSum(L)}${[...L].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 5).map(leagueRow).join('')}${L.length > 5 ? btn('d', `כל ${L.length} הליגות, לפי פעילות`, '', 'data-k="leagues"') : ''}${solo ? btn('d', `ליגות של חבר אחד (${solo})`, '', 'data-k="leagues" data-v="solo"') : ''}` : '<div class="pz-note">עוד לא נפתחה ליגת חברים.</div>'}</div>
      ${cmp ? `<div class="pz-card"><div class="pz-h">מי משחק יותר <small>${D.recent === 1 ? 'במשחק האחרון' : `ב-${D.recent} המשחקים האחרונים`}</small></div>${cmp}<div class="pz-note">ההפרש מראה קשר, לא סיבה: ייתכן שמי שמשקיע יותר גם מצטרף לליגת חברים.</div></div>` : ''}`;
  }
  // הניחוש הצהוב לבד: רק מה ששייך לניחוש. מי נעלם, הרשמה וליגות חברים - במבט על הליגה
  function homeGuess() {
    const m = D.matches[curIdx()], lastQ = D.closed.slice(-3).map((i) => D.matches[i]).filter((x) => x.sub);
    const qs = qOrder.map((k, i) => { const ms = lastQ.filter((x) => (k === 'bonusQ' ? x.bonus : ['ht', 'cs', 'ast', 'subsc'].includes(k) ? !x.five : k !== 'yc' || x.five)); return [k, ms.reduce((a, x) => a + x.q[i], 0), ms.reduce((a, x) => a + x.sub, 0)]; }).filter((x) => x[2] && x[0] !== 'ycp').map(([k, a, b]) => [k, pc(a, b)]).sort((a, b) => a[1] - b[1]);
    return `<div class="pzd-k">
      <div><b>${m ? m.sub : '-'}</b><span>התחילו לנחש</span><small>${m ? `${pc(m.sub, m.elig)}% מהרשומים · ${when(m)}` : 'עוד לא היה משחק'}</small></div>
      <div><b>${m ? m.full : '-'}</b><span>השלימו את הניחוש</span><small>${m ? `${pc(m.full, m.sub)}% ממי שהתחיל · ${when(m)}` : 'עוד לא היה משחק'}</small></div></div>
      ${matchesCard('כמה ניחשו בכל משחק')}
      ${qs.length ? `<div class="pz-card"><div class="pz-h">על מה עונים ועל מה מדלגים <small>ב-${lastQ.length} המשחקים האחרונים</small></div>${qs.map(([k, p]) => `<div style="padding:6px 0"><div class="pzd-l"><span>${k === 'subsc' ? 'מחליף יכבוש / למי יותר צהובים' : qLabel[k]}</span><b>${p}%</b></div>${bar(p)}</div>`).join('')}<div class="pz-note" style="margin-top:6px">מתוך מי שניחש. השאלה שהכי מדלגים עליה למעלה.</div></div>` : ''}`;
  }
  const tail = (x) => `<span class="pz-note">${dayOf(x.kickoff)}${x.status === 'open' ? ' · פתוח עכשיו' : x.status === 'void' ? ' · לא נספר' : ''}</span>`;
  const parts = (x) => [splitLine(x), !x.hasQ && 'לא היה חידון'].filter(Boolean).map((t) => `<span class="pz-note" style="display:block">${t}</span>`).join('');
  const bar2 = (a, b, of) => `<div class="pzd-bar two"><i style="width:${pc(a, of)}%"></i><i class="d" style="width:${pc(b, of)}%"></i></div>`;
  const matchRow = (x) => go('match', x.id, LG()
    ? `<span class="pzd-l"><span><b>${esc(vs(x))}</b> ${tail(x)}</span><b class="pzd-go"></b></span><span class="pzd-2"><span><b>${x.played}</b> שיחקו <span class="pz-note">${pc(x.played, x.elig)}% מ-${x.elig} רשומים</span></span><span><b>${x.done}</b> ${doneLabel(x)} <span class="pz-note">${pc(x.done, x.played)}% ממי ששיחק</span></span></span>${bar2(x.played, x.done, x.elig)}${parts(x)}`
    : `<span class="pzd-l"><span><b>${esc(vs(x))}</b> ${tail(x)}</span><b class="pzd-go">${pc(x.sub, x.elig)}%</b></span><span class="pz-note">ניחשו ${x.sub} מתוך ${x.elig}${x.sub ? ` · ענו על כל השאלות: ${x.full}` : ''}</span>${bar(pc(x.sub, x.elig))}`);
  // §946 (רמי: "אחוזי פעילות של הקבוצות מבחוץ"): המשחק הפתוח עכשיו, והאחרון שנסגר
  const openIdx = () => { const i = D.matches.findIndex((m) => m.status === 'open'); return i; };
  const inMatch = (l, i) => { if (i < 0) return null; const el = l.uids.map((u) => D.by[u]).filter((p) => p && p.h[i] !== '-'); return { n: el.filter((p) => ok(p, i)).length, of: el.length }; };
  const act = (l) => { const o = inMatch(l, openIdx()), c = inMatch(l, lastClosed()), inv = Object.keys(l.by || {}).length; return { o, c, inv, pct: o?.of ? pc(o.n, o.of) : c?.of ? pc(c.n, c.of) : 0 }; };
  function leagueRow(l) {
    const a = act(l), x = (s, v) => (v?.of ? ` · ${s}: ${v.n} מתוך ${v.of}` : '');
    return go('league', l.id, `<span class="pzd-l"><span><b>${esc(l.name)}</b></span><b class="pzd-go">${l.uids.length === 1 ? 'חבר אחד' : l.uids.length + ' חברים'} · ${a.pct}%</b></span><span class="pz-note">נפתחה ${dayOf(l.at)} · מנהל: ${nm(l.manager)} · הצטרפו בהזמנה: ${a.inv}${x('שיחקו עכשיו', a.o)}${x('במשחק האחרון', a.c)}</span>${bar(a.pct)}`);
  }
  // סיכום לכל הליגות: כמה פעילות, כמה של חבר אחד, ואחוז המשחקים של כולן יחד
  function leagueSum(L) {
    const all = L.map(act), now = all.filter((a) => a.o?.of), on = now.filter((a) => a.o.n).length, sum = (k) => all.reduce((s, a) => s + (a.o?.[k] || 0), 0), solo = L.filter((l) => l.uids.length === 1).length;
    return `<div class="pz-k"><div><b>${L.length}</b><span>ליגות</span></div><div><b>${on}</b><span>עם מישהו ששיחק עכשיו</span></div><div><b>${sum('of') ? pc(sum('n'), sum('of')) + '%' : '-'}</b><span>מהחברים בליגות שיחקו</span></div><div><b>${solo}</b><span>של חבר אחד</span></div></div>`;
  }

  /* ── פנימה ── */
  const SORT = { quit: (a, b) => b.sub - a.sub, risk: (a, b) => b.sub - a.sub, never: (a, b) => b.of - a.of, new: (a, b) => Date.parse(b.at) - Date.parse(a.at) };
  function segPeople(v) {
    let ps = v === 'all' ? D.players : D.players.filter((p) => p.seg === v);
    if (v === 'all' && q.length >= 2) ps = ps.filter((p) => found?.has(p.uid) || p.nick.includes(q) || names[p.uid]?.includes(q));
    return [...ps].sort(SORT[v] || ((a, b) => b.sub - a.sub || a.of - b.of));
  }
  function inner() {
    const { k, v } = cur();
    if (k === 'matches') return top('כל המשחקים') + `<div class="pz-card">${[...D.matches].reverse().map(matchRow).join('')}</div>`;
    if (k === 'leagues') { const solo = v === 'solo', L = solo ? D.leagues.filter((l) => l.uids.length === 1) : [...D.leagues].sort((a, b) => b.uids.length - a.uids.length || act(b).pct - act(a).pct);
      return top(solo ? 'ליגות של חבר אחד' : 'כל ליגות החברים') + (solo ? '<div class="pz-card pz-note">פתחו ליגה ועוד אף אחד לא הצטרף. הליגה לא מפריעה לאף אחד, והמנהל עדיין יכול להזמין. אפשר למחוק ליגה מתוך המסך שלה.</div>' : `<div class="pz-card">${leagueSum(D.leagues)}</div>`) + `<div class="pz-card">${L.slice(0, more * PAGE).map(leagueRow).join('') || '<div class="pz-note">אין.</div>'}${L.length > more * PAGE ? btn('dMore', 'להציג עוד') : ''}</div>`; }
    if (k === 'seg') {
      const ps = segPeople(v), [t2, sub] = SEG[v] || ['כל המשתתפים', ''];
      return top(`${t2} (${v === 'all' ? D.players.length : ps.length})`) + `<div class="pz-card">${sub ? `<div class="pz-note" style="margin-bottom:6px">${sub}.</div>` : `<div class="pz-f"><label for="pzdQ">חיפוש לפי שם או טלפון</label><input id="pzdQ" type="text" data-dq autocomplete="off" value="${esc(q)}"></div>`}${LEG()}<div data-dl>${list(ps)}</div></div>`;
    }
    if (k === 'match') {
      const i = D.matches.findIndex((m) => m.id === v), m = D.matches[i], by = (c) => D.players.filter((p) => p.h[i] === c).sort((a, b) => b.sub - a.sub), yes = LG() ? by('2') : D.players.filter((p) => ok(p, i)).sort((a, b) => b.sub - a.sub), half = LG() ? by('1') : [], no = by('0'), op = m.status === 'open' ? 'עוד לא' : 'לא';
      const s = (id, t2) => `<button data-a="dTab" data-v="${id}" class="${tab === id ? 'on' : ''}" aria-pressed="${tab === id}">${t2}</button>`, l = { yes, half, no }[tab] || yes;
      const head = LG() ? `<div class="pz-h">${tail(m)}</div><div class="pz-k" style="grid-template-columns:repeat(2,1fr)"><div><b>${m.played}</b><span>שיחקו (${pc(m.played, m.elig)}% מ-${m.elig} רשומים)</span></div><div><b>${m.done}</b><span>${doneLabel(m)} (${pc(m.done, m.played)}% ממי ששיחק)</span></div></div>${bar2(m.played, m.done, m.elig)}${splitRows(m)}
        <div class="pz-l" style="margin-top:14px">כל אתגר בנפרד${m.hasP && m.hasQ ? `. <span class="pz-note">${BOTH_NOTE}</span>` : ''}</div>${m.hasP ? `<div class="pz-r"><span>הניחוש הצהוב</span><span><b>${m.guess}</b> התחילו, <b>${m.guessFull}</b> השלימו</span></div>` : ''}${m.hasQ ? `<div class="pz-r"><span>חידון המכביסטים</span><span><b>${m.quiz}</b> התחילו, <b>${m.quizDone}</b> סיימו</span></div>` : '<div class="pz-note">לא היה חידון במחזור הזה.</div>'}`
        : `<div class="pz-h">ניחשו ${m.sub} מתוך ${m.elig} ${tail(m)}</div>${bar(pc(m.sub, m.elig))}<div class="pz-note" style="margin-top:8px">ענו על כל השאלות: ${m.full}. ענו על חלק: ${m.sub - m.full}.</div>`;
      return top(esc(vs(m))) + `<div class="pz-card">${head}</div>
        <div class="pz-card"><div class="pz-seg" style="margin-bottom:10px">${LG() ? s('yes', `סיימו (${yes.length})`) + s('half', `לא סיימו הכול (${half.length})`) + s('no', `${op} שיחקו (${no.length})`) : s('yes', `ניחשו (${yes.length})`) + s('no', `${op} ניחשו (${no.length})`)}</div>${LEG()}${list(l, null, LG() && tab === 'half' ? i : -1)}</div>`;
    }
    if (k === 'league') {
      const l = D.leagues.find((x) => x.id === v), ps = l.uids.map((u) => D.by[u]).filter(Boolean).sort((a, b) => b.sub - a.sub);
      return top(esc(l.name)) + `<div class="pz-card"><div class="pz-note">נפתחה ${dayOf(l.at)} · מנהל: ${nm(l.manager)} · חברים: ${l.uids.length}</div></div><div class="pz-card"><div class="pz-h">החברים <small>השם האמיתי, והשם שמופיע בליגה</small></div>${LEG()}${list(ps, l)}</div>${btn('lgDel', 'מחיקת הליגה', '', `data-id="${esc(l.id)}" data-n="${esc(l.name)}" data-c="${l.uids.length}"`)}`;
    }
    const p = D.by[v], ls = D.leagues.filter((l) => l.uids.includes(v));
    const ST = LG() ? { 2: 'סיים לשחק', 1: 'שיחק, לא סיים הכול', 0: 'לא שיחק', '-': 'עוד לא נרשם' } : { 2: 'השלים ניחוש', 1: 'ניחש חלק', 0: 'לא ניחש', '-': 'עוד לא נרשם' };
    return top(nm(v)) + `<div class="pz-card"><div class="pz-h">${SEG[p.seg][0]} <small>${SEG[p.seg][1]}</small></div><div class="pz-note">השם בטבלאות: ${esc(p.nick)}<br>נרשם: ${p.at ? dayOf(p.at) : 'לא ידוע'}<br>תזכורת לפני כל משחק: ${p.push ? 'הפעיל' : 'לא הפעיל'}<br>ליגות חברים: ${ls.map((l) => esc(l.name) + (l.nicks?.[v] && l.nicks[v] !== p.nick ? ` (בליגה: ${esc(l.nicks[v])})` : '')).join(', ') || 'אין'}</div></div>
      <div class="pz-card"><div class="pz-h">משחקים <small>${LG() ? `שיחק ב-${p.sub} מתוך ${p.of}, סיים לשחק ב-${p.done}` : `ניחש ${p.sub} מתוך ${p.of}`}</small></div>${D.matches.map((m, i) => [m, i]).reverse().map(([m, i]) => `<div class="pz-r"><span>${esc(vs(m))} <span class="pz-note">${dayOf(m.kickoff)}</span>${LG() && p.h[i] === '1' ? `<br><span class="pz-note">${each(p, i)}</span>` : ''}</span><span>${m.status === 'open' && p.h[i] === '0' ? `פתוח, עוד לא ${LG() ? 'שיחק' : 'ניחש'}` : ST[p.h[i]]}</span></div>`).join('') || '<div class="pz-note">עוד לא היה משחק.</div>'}</div>`;
  }
  // אחרי טעינה מחדש ייתכן שהמשתתף או הליגה כבר לא קיימים
  const alive = (c) => ({ match: () => D.matches.some((m) => m.id === c.v), league: () => D.leagues.some((l) => l.id === c.v), player: () => !!D.by[c.v] }[c.k] || (() => true))();
  const nav = (fn) => { const keep = window.scrollY; if (cur()) cur().y = keep; else rootY = keep; fn(); draw(); };
  let rootY = 0;
  return {
    inside: () => path.length > 0,
    reset: () => { path = []; more = 1; q = ''; found = null; rootY = 0; },
    view(d) { set(d); while (cur() && !alive(cur())) path.pop(); queueMicrotask(fill); return cur() ? inner() : home(); },
    back: () => { path.pop(); more = cur()?.more || 1; tab = cur()?.tab || 'yes'; draw(); window.scrollTo(0, cur() ? cur().y || 0 : rootY); },
    click: {
      d: (x) => { nav(() => { if (cur()) { cur().more = more; cur().tab = tab; } path.push({ k: x.k, v: x.v }); more = 1; tab = 'yes'; if (x.k === 'seg') { q = ''; found = null; } }); window.scrollTo(0, 0); },
      dMore: () => { more++; draw(); }, dTab: (x) => { tab = x.v; more = 1; draw(); },
    },
    input(e) {
      if (!('dq' in e.target.dataset)) return;
      q = e.target.value.trim(); more = 1; found = null; clearTimeout(t);
      const show = () => { const el = root.querySelector('[data-dl]'); if (el) { el.innerHTML = list(segPeople('all')); fill(); } };
      show();
      if (q.length >= 2) t = setTimeout(async () => { const my = q; try { const r = await searchMembers(my); if (my === q) { found = new Set(r.map((x) => x.uid)); show(); } } catch { /* נשאר החיפוש לפי השם בטבלאות */ } }, 250);
    },
  };
}
