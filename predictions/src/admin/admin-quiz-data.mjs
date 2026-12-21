// §899 חידון המכביסטים - לשונית במסך הניהול: הצטרפות, מי שיחק בכל חידון, ניקוד ותחרות החודש עם שמות אמיתיים.
// הנתונים בבקשה אחת (quizData). אותו עיצוב של לשונית "נתונים" של הניחוש הצהוב (DATA_CSS).
import { isDerby } from '../engine/derby.mjs';
const DAY = 86400000, PAGE = 30;
const QST = { open: 'פתוח עכשיו', locked: 'ננעל, מחכה לפרסום', published: 'פורסם' };

export function createQuizData({ root, api, searchMembers, esc, dayOf, btn, top, draw }) {
  let D = null, path = [], more = 1, tab = 'yes', q = '', found = null, t = 0, rootY = 0;
  const names = {};
  const cur = () => path[path.length - 1] || null;
  const nm = (u) => `<span data-qn="${esc(u)}">${esc(names[u] || D.by[u]?.nick || 'אוהד')}</span>`;
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const bar = (p) => `<div class="pzd-bar"><i style="width:${p || 0}%"></i></div>`;
  const go = (k, v, html) => `<button class="pzd-r" data-a="qd" data-k="${k}" data-v="${esc(v)}">${html}</button>`;
  const vs = (x) => `חידון המכביסטים ${isDerby(x.opponent) ? 'לדרבי' : `מול ${x.opponent || ''}`}`;
  const P = (n) => (n == null ? '-' : String(n));

  function set(d) {
    if (!d || D?.raw === d) return;
    D = { ...d, raw: d, by: Object.fromEntries((d.players || []).map((p) => [p.uid, p])) };
  }
  async function fill() {
    const want = [...new Set([...root.querySelectorAll('[data-qn]')].map((e) => e.dataset.qn))].filter((u) => !names[u]);
    for (let i = 0; i < want.length; i += 100) { try { Object.assign(names, (await api({ action: 'names', uids: want.slice(i, i + 100) })).names); } catch { return; } }
    for (const e of root.querySelectorAll('[data-qn]')) if (names[e.dataset.qn]) e.textContent = names[e.dataset.qn];
  }
  const strip = (p) => `<span class="pzd-s" aria-hidden="true">${[...p.h].slice(-8).map((c) => `<i class="${c === '-' ? 'n' : c !== '0' ? 'f' : ''}"></i>`).join('')}</span>`;
  const LEG = '<div class="pz-note" style="margin-bottom:6px">כל ריבוע הוא חידון, והאחרון משמאל. מלא - שיחק, ריק - לא שיחק, קו - עוד לא הצטרף.</div>';
  const person = (p) => go('player', p.uid, `<span class="pzd-l"><span><b>${nm(p.uid)}</b>${p.minor ? ' <span class="pz-note">· מתחת ל-18, באישור הורה</span>' : ''}</span>${strip(p)}</span><span class="pz-note">הצטרף ${p.at ? dayOf(p.at) : '-'} · ${p.played === 1 ? 'שיחק בחידון אחד' : `שיחק ב-${p.played} חידונים`} · ${P(p.total)} נק'</span>`);
  const list = (ps) => (ps.slice(0, more * PAGE).map(person).join('') || '<div class="pz-note">אין כאן אף אחד כרגע.</div>') + (ps.length > more * PAGE ? btn('qMore', `להציג עוד (נשארו ${ps.length - more * PAGE})`) : '');

  function weeks(dates) {
    const n = 6, b = Array(n).fill(0), now = Date.parse(D.now);
    for (const d of dates) { const i = Math.floor((now - Date.parse(d)) / (7 * DAY)); if (i >= 0 && i < n) b[n - 1 - i]++; }
    const max = Math.max(1, ...b);
    return `<div class="pz-card"><div class="pz-h">הצטרפו לחידון המכביסטים <small>לפי שבוע</small></div><div class="pzd-c">${b.map((v, i) => `<div><b>${v}</b><i style="height:${Math.round((v / max) * 52)}px"></i>${dayOf(now - (n - i) * 7 * DAY + DAY)}</div>`).join('')}</div></div>`;
  }
  const quizRow = (x) => go('quiz', x.id, `<span class="pzd-l"><span><b>${esc(vs(x))}</b> <span class="pz-note">${dayOf(x.kickoff)} · ${QST[x.status] || ''}</span></span><b class="pzd-go">${x.started} מתוך ${x.elig}</b></span>${bar(pc(x.started, x.elig))}<span class="pz-note">סיימו ${x.done}${x.avg != null ? ` · ממוצע ${x.avg} נק' · ${x.perfect} עם 10` : ''}</span>`);
  function contestCard(c, all) {
    const rows = all ? c.rows : c.rows.slice(0, 10);
    const head = `<div class="pz-h">${esc(c.name)} <small>מ-${dayOf(c.from)} עד ${dayOf(c.to)}</small></div><div class="pz-note">${c.prize ? `הפרס: ${esc(c.prize)} · ` : ''}${c.quizzes ? `${c.quizzes === 1 ? 'חידון אחד נספר' : `${c.quizzes} חידונים נספרו`} · ${c.n} בטבלה` : 'הטבלה תתמלא אחרי שהחידון הראשון בתחרות יפורסם.'}</div>`;
    if (!rows.length) return `<div class="pz-card">${head}</div>`;
    const tie = c.rows.filter((r) => r.pos === 1).length > 1;
    return `<div class="pz-card">${head}${tie ? '<div class="pz-note" style="margin-top:6px"><b>שוויון במקום הראשון</b> - מוכרע לפי התקנון.</div>' : ''}${rows.map((r) => `<div class="pz-r"><span><b>${r.pos}${r.shared ? '=' : ''}.</b> ${esc(r.name)} <span class="pz-note">(${esc(r.nickname || '')})${r.minor ? ' · מתחת ל-18 - הפרס באישור הורה' : ''}</span></span><b>${r.total} נק'</b></div>`).join('')}${!all && c.rows.length > 10 ? btn('qd', `כל ${c.rows.length} הראשונים`, '', `data-k="contest" data-v="${esc(c.id)}"`) : ''}</div>`;
  }
  function home() {
    if (D.off) return '<div class="pz-card pz-note">חידון המכביסטים עוד לא הוקם.</div>';
    const ps = D.players, n = ps.length, Q = D.quizzes, last = Q[Q.length - 1], c = D.contests.find((x) => Date.parse(D.now) >= Date.parse(x.from) && Date.parse(D.now) <= Date.parse(x.to) + DAY) || D.contests[D.contests.length - 1];
    const lead = c?.rows.filter((r) => r.pos === 1) || [];
    return `${!D.settings.enabled ? '<div class="pz-alert"><span>חידון המכביסטים כבוי.</span></div>' : D.settings.testersOnly ? '<div class="pz-alert"><span>חידון המכביסטים פתוח רק לבודקים.</span></div>' : ''}
      <div class="pzd-k">
      <div><b>${n}</b><span>הצטרפו</span><small>${pc(n, D.approved)}% מ-${D.approved.toLocaleString('he-IL')} החברים המאושרים</small></div>
      <div><b>${last ? last.started : '-'}</b><span>${last?.status === 'open' ? 'שיחקו בחידון הפתוח' : 'שיחקו בחידון האחרון'}</span><small>${last ? `${pc(last.started, last.elig)}% מהמצטרפים · סיימו ${last.done}` : 'עוד אין חידון'}</small></div>
      <div><b>${ps.filter((p) => Date.parse(D.now) - Date.parse(p.at) < DAY).length}</b><span>הצטרפו ב-24 שעות</span><small>${ps.filter((p) => Date.parse(D.now) - Date.parse(p.at) < 7 * DAY).length} ב-7 ימים</small></div>
      <div><b>${lead.length ? esc(lead.length > 1 ? `${lead.length} בשוויון` : lead[0].name) : '-'}</b><span>מוביל בתחרות</span><small>${c ? esc(c.name) : 'אין תחרות'}</small></div></div>
      ${go('all', 'all', `<span class="pzd-l"><span><b>כל המשתתפים וחיפוש לפי שם</b></span><b class="pzd-go">${n}</b></span>`).replace('class="pzd-r"', 'class="pzd-r pz-card" style="padding:12px!important"')}
      <div class="pz-card"><div class="pz-h">כמה שיחקו בכל חידון <small>מתוך מי שכבר הצטרף</small></div>${Q.length ? [...Q].reverse().map(quizRow).join('') : '<div class="pz-note">עוד אין חידון.</div>'}</div>
      ${D.contests.map((x) => contestCard(x, false)).join('')}
      ${weeks(ps.map((p) => p.at).filter(Boolean))}`;
  }
  function segPeople() {
    let ps = D.players;
    if (q.length >= 2) ps = ps.filter((p) => found?.has(p.uid) || p.nick.includes(q) || names[p.uid]?.includes(q));
    return [...ps].sort((a, b) => b.total - a.total || b.played - a.played || Date.parse(b.at) - Date.parse(a.at));
  }
  function inner() {
    const { k, v } = cur();
    if (k === 'all') return top(`כל המשתתפים (${D.players.length})`) + `<div class="pz-card"><div class="pz-f"><label for="pzqQ">חיפוש לפי שם או טלפון</label><input id="pzqQ" data-qq value="${esc(q)}" autocomplete="off"></div>${LEG}<div data-ql>${list(segPeople())}</div></div>`;
    if (k === 'contest') { const c = D.contests.find((x) => x.id === v); return top(esc(c.name)) + contestCard(c, true); }
    if (k === 'quiz') {
      const i = D.quizzes.findIndex((x) => x.id === v), x = D.quizzes[i], yes = D.players.filter((p) => p.h[i] && p.h[i] !== '0' && p.h[i] !== '-'), no = D.players.filter((p) => p.h[i] === '0');
      const s = (id, t2) => `<button data-a="qTab" data-v="${id}" class="${tab === id ? 'on' : ''}" aria-pressed="${tab === id}">${t2}</button>`;
      return top(esc(vs(x))) + `<div class="pz-card"><div class="pz-h">שיחקו ${x.started} מתוך ${x.elig} <small>${dayOf(x.kickoff)} · ${QST[x.status] || ''}</small></div>${bar(pc(x.started, x.elig))}<div class="pz-note" style="margin-top:6px">סיימו את כל השאלות: ${x.done}${x.avg != null ? ` · ממוצע ${x.avg} נק' · ${x.perfect} עם 10` : ''}</div></div>
        <div class="pz-card"><div class="pz-seg" style="margin-bottom:10px">${s('yes', `שיחקו (${yes.length})`)}${s('no', `${x.status === 'open' ? 'עוד לא' : 'לא'} שיחקו (${no.length})`)}</div>${LEG}${list(tab === 'yes' ? yes : no)}</div>`;
    }
    const p = D.by[v], ST = { 2: 'שיחק וסיים', 1: 'התחיל ולא סיים', 0: 'לא שיחק', '-': 'עוד לא הצטרף' };
    return top(nm(v)) + `<div class="pz-card"><div class="pz-note">השם בטבלאות: ${esc(p.nick)}<br>הצטרף: ${p.at ? dayOf(p.at) : 'לא ידוע'}${p.minor ? '<br>מתחת ל-18 - הצטרף באישור הורה' : ''}<br>נקודות בעונה: ${p.total}</div></div>
      <div class="pz-card"><div class="pz-h">חידונים <small>שיחק ${p.played}</small></div>${D.quizzes.map((x, i) => [x, i]).reverse().map(([x, i]) => `<div class="pz-r"><span>${esc(vs(x))} <span class="pz-note">${dayOf(x.kickoff)}</span></span><span class="pz-note">${ST[p.h[i]] || '-'}</span></div>`).join('')}</div>`;
  }
  const alive = (c) => ({ quiz: () => D.quizzes.some((x) => x.id === c.v), contest: () => D.contests.some((x) => x.id === c.v), player: () => !!D.by[c.v] }[c.k] || (() => true))();
  const nav = (fn) => { const keep = window.scrollY; if (cur()) cur().y = keep; else rootY = keep; fn(); draw(); };
  return {
    inside: () => path.length > 0,
    reset: () => { path = []; more = 1; q = ''; found = null; rootY = 0; },
    view(d) { set(d); while (cur() && !alive(cur())) path.pop(); queueMicrotask(fill); return cur() ? inner() : home(); },
    back: () => { path.pop(); more = cur()?.more || 1; tab = cur()?.tab || 'yes'; draw(); window.scrollTo(0, cur() ? cur().y || 0 : rootY); },
    click: {
      qd: (x) => { nav(() => { if (cur()) { cur().more = more; cur().tab = tab; } path.push({ k: x.k, v: x.v }); more = 1; tab = 'yes'; if (x.k === 'all') { q = ''; found = null; } }); window.scrollTo(0, 0); },
      qMore: () => { more++; draw(); }, qTab: (x) => { tab = x.v; more = 1; draw(); },
    },
    input(e) {
      if (!('qq' in e.target.dataset)) return;
      q = e.target.value.trim(); more = 1; found = null; clearTimeout(t);
      const show = () => { const el = root.querySelector('[data-ql]'); if (el) { el.innerHTML = list(segPeople()); fill(); } };
      show();
      if (q.length >= 2) t = setTimeout(async () => { const my = q; try { const r = await searchMembers(my); if (my === q) { found = new Set(r.map((x) => x.uid)); show(); } } catch { /* נשאר החיפוש לפי הכינוי */ } }, 250);
    },
  };
}
