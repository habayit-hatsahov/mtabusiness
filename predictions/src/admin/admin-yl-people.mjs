// §900 "אוהדים" - מבט על שני המשחקים של Yellow League יחד: כל אוהד, לאיזה משחק הצטרף, ומה מילא בכל משחק של מכבי.
// הנתונים בבקשה אחת (ylPeople). שמות אמיתיים נטענים רק למי שמוצג (names), כמו בלשונית "נתונים".
import { createYlRounds, ROUNDS_CSS } from './admin-yl-rounds.mjs'; // §914 לפי מחזור
const PAGE = 30;
const PST = { 2: 'ניחש, מלא', 1: 'ניחש חלק', 0: 'לא ניחש', '-': 'עוד לא הצטרף', x: 'לא בניחוש הצהוב' };
const QST = { 2: 'ענה על החידון', 1: 'התחיל ולא סיים', 0: 'לא ענה', '-': 'עוד לא הצטרף', x: 'לא בחידון המכביסטים' };
const GROUP = { all: 'כל האוהדים', both: 'בשני המשחקים', p: 'רק בניחוש הצהוב', q: 'רק בחידון המכביסטים' };
export const PEOPLE_CSS = ROUNDS_CSS + `.yl2{display:inline-grid;gap:3px;vertical-align:middle}.yl2 span{display:flex;gap:3px;align-items:center}.yl2 em{font-style:normal;font-size:11px;color:var(--ink3);width:34px}
.yl2 i{width:13px;height:13px;border-radius:3px;border:1.5px solid var(--ink3);background:#fff}.yl2 .f{background:var(--ink);border-color:var(--ink)}.yl2 .h{background:linear-gradient(135deg,var(--ink) 50%,#fff 50%)}.yl2 .n{border:0;height:2px;background:#B4BDCC;align-self:center}
.ylb{display:inline-block;font-size:12px;font-weight:700;border-radius:99px;padding:2px 8px;margin-inline-start:6px;background:var(--soft);color:var(--ink)}.ylb.on{background:var(--ink);color:#fff}`;

export function createYlPeople({ root, api, searchMembers, esc, dayOf, btn, top, draw }) {
  let D = null, path = [], more = 1, grp = 'all', q = '', found = null, t = 0, rootY = 0;
  const names = {};
  const cur = () => path[path.length - 1] || null;
  const nm = (u) => `<span data-yn="${esc(u)}">${esc(names[u] || D.by[u]?.nick || 'אוהד')}</span>`;
  const go = (k, v, html) => `<button class="pzd-r" data-a="yd" data-k="${k}" data-v="${esc(v)}">${html}</button>`;
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const vs = (m) => `מול ${m.opponent}`;
  const inP = (u) => /[^x]/.test(u.p), inQ = (u) => /[^x]/.test(u.q);
  const grpOf = (u) => (inP(u) && inQ(u) ? 'both' : inP(u) ? 'p' : 'q');
  const did = (c) => c === '1' || c === '2';
  const rounds = createYlRounds({ esc, dayOf, go, nm: (u) => nm(u) });

  function set(d) { if (!d || D?.raw === d) return; D = { ...d, raw: d, by: Object.fromEntries(d.users.map((u) => [u.uid, u])) }; }
  async function fill() {
    const want = [...new Set([...root.querySelectorAll('[data-yn]')].map((e) => e.dataset.yn))].filter((u) => !names[u]);
    for (let i = 0; i < want.length; i += 100) { try { Object.assign(names, (await api({ action: 'names', uids: want.slice(i, i + 100) })).names); } catch { return; } }
    for (const e of root.querySelectorAll('[data-yn]')) if (names[e.dataset.yn]) e.textContent = names[e.dataset.yn];
  }
  // שתי שורות: הניחוש הצהוב וחידון המכביסטים, 8 המשחקים האחרונים (האחרון משמאל)
  const sq = (c) => `<i class="${c === '2' ? 'f' : c === '1' ? 'h' : c === '0' ? '' : 'n'}"></i>`;
  const strip = (u) => { const n = D.matches.length, s = Math.max(0, n - 8); return `<span class="yl2" aria-hidden="true"><span><em>ניחוש</em>${[...u.p].slice(s).map(sq).join('')}</span><span><em>חידון</em>${[...u.q].slice(s).map(sq).join('')}</span></span>`; };
  const LEG = '<div class="pz-note" style="margin-bottom:6px">כל ריבוע הוא משחק של מכבי, והאחרון משמאל. מלא - מילא, חצי - חלקי, ריק - לא מילא, קו - לא היה במשחק הזה.</div>';
  const last = () => D.matches.length - 1;
  const tags = (u) => `${inP(u) ? '<span class="ylb">ניחוש</span>' : ''}${inQ(u) ? '<span class="ylb">חידון</span>' : ''}`;
  const person = (u) => { const i = last(); return go('user', u.uid, `<span class="pzd-l"><span><b>${nm(u.uid)}</b>${tags(u)}</span>${strip(u)}</span>${i >= 0 ? `<span class="pz-note">${esc(vs(D.matches[i]))}: ${PST[u.p[i]]} · ${QST[u.q[i]]}</span>` : ''}`); };
  const list = (us) => (us.slice(0, more * PAGE).map(person).join('') || '<div class="pz-note">אין כאן אף אחד כרגע.</div>') + (us.length > more * PAGE ? btn('yMore', `להציג עוד (נשארו ${us.length - more * PAGE})`) : '');
  const seg = (id, t2, n) => `<button data-a="yGrp" data-v="${id}" class="${grp === id ? 'on' : ''}" aria-pressed="${grp === id}">${t2} (${n})</button>`;
  function people() {
    let us = grp === 'all' ? D.users : D.users.filter((u) => grpOf(u) === grp);
    if (q.length >= 2) us = us.filter((u) => found?.has(u.uid) || u.nick.includes(q) || names[u.uid]?.includes(q));
    const score = (u) => [...u.p, ...u.q].filter(did).length;
    return [...us].sort((a, b) => score(b) - score(a));
  }
  const matchRow = (m) => { const n = m.both + m.onlyP + m.onlyQ + m.none; return go('match', m.id, `<span class="pzd-l"><span><b>${esc(vs(m))}</b> <span class="pz-note">${dayOf(m.kickoff)}</span></span><b class="pzd-go">${m.both + m.onlyP + m.onlyQ} מתוך ${n}</b></span><span class="pz-note">את שניהם ${m.both} · רק ניחוש ${m.onlyP} · רק חידון ${m.onlyQ} · כלום ${m.none}</span>`); };

  function home() {
    const us = D.users, n = us.length, c = { both: 0, p: 0, q: 0 };
    for (const u of us) c[grpOf(u)]++;
    if (!n) return '<div class="pz-card pz-note">עוד אף אחד לא הצטרף ל-Yellow League.</div>';
    return `<div class="pzd-k">
      <div><b>${n}</b><span>ב-Yellow League</span><small>${n && pc(n, D.approved) === 0 ? 'פחות מ-1%' : pc(n, D.approved) + '%'} מ-${D.approved.toLocaleString('he-IL')} החברים</small></div>
      <div><b>${c.both}</b><span>בשני המשחקים</span><small>${pc(c.both, n)}% מהם</small></div>
      <div><b>${c.p}</b><span>רק בניחוש הצהוב</span><small>לא הצטרפו לחידון</small></div>
      <div><b>${c.q}</b><span>רק בחידון המכביסטים</span><small>לא הצטרפו לניחוש</small></div></div>
      ${rounds.view(D)}
      <div class="pz-card"><div class="pz-h">מה מילאו בכל משחק <small>מתוך מי שהיה ב-Yellow League</small></div>${D.matches.length ? [...D.matches].reverse().map(matchRow).join('') : '<div class="pz-note">עוד אין משחק.</div>'}</div>
      <div class="pz-card"><div class="pz-h">האוהדים <small>לוחצים על אוהד כדי לראות כל משחק</small></div>
        <div class="pz-seg" style="margin-bottom:10px;flex-wrap:wrap">${seg('all', 'הכל', n)}${seg('both', 'שניהם', c.both)}${seg('p', 'רק ניחוש', c.p)}${seg('q', 'רק חידון', c.q)}</div>
        <div class="pz-f"><label for="ylQ">חיפוש לפי שם או טלפון</label><input id="ylQ" data-yq value="${esc(q)}" autocomplete="off"></div>${LEG}<div data-yl>${list(people())}</div></div>`;
  }
  function inner() {
    const { k, v } = cur();
    if (k === 'mv') { const r = rounds.moved(D, v); return top(esc(r.title)) + `<div class="pz-card pz-note">נגד ${esc(r.m.opponent)} · ${dayOf(r.m.kickoff)} מול המחזור הקודם</div><div class="pz-card"><div class="pz-h">האוהדים <small>${r.uids.length}</small></div>${list(r.uids.map((u) => D.by[u]).filter(Boolean))}</div>`; }
    if (k === 'match') {
      const i = D.matches.findIndex((m) => m.id === v), m = D.matches[i];
      const by = (f) => D.users.filter((u) => ['0', '1', '2'].includes(u.p[i]) || ['0', '1', '2'].includes(u.q[i])).filter(f);
      const sec = (t2, us) => `<div class="pz-card"><div class="pz-h">${t2} <small>${us.length}</small></div>${list(us)}</div>`;
      return top(esc(vs(m))) + `<div class="pz-card pz-note">${dayOf(m.kickoff)} · מי שהיה ב-Yellow League בזמן המשחק</div>`
        + sec('מילאו את שניהם', by((u) => did(u.p[i]) && did(u.q[i]))) + sec('רק את הניחוש', by((u) => did(u.p[i]) && !did(u.q[i])))
        + sec('רק את החידון', by((u) => !did(u.p[i]) && did(u.q[i]))) + sec('לא מילאו כלום', by((u) => !did(u.p[i]) && !did(u.q[i])));
    }
    const u = D.by[v];
    return top(nm(v)) + `<div class="pz-card"><div class="pz-note">הניחוש הצהוב: ${u.pAt ? `הצטרף ${dayOf(u.pAt)}` : inP(u) ? 'הצטרף' : 'לא הצטרף'}${u.push ? ' · אישר תזכורת בפוש' : ''}<br>חידון המכביסטים: ${u.qAt ? `הצטרף ${dayOf(u.qAt)} · ${u.qTotal} נק' בעונה` : inQ(u) ? 'הצטרף' : 'לא הצטרף'}${u.minor ? '<br>מתחת ל-18 - באישור הורה' : ''}<br>השם בטבלאות: ${esc(u.nick)}</div></div>
      <div class="pz-card"><div class="pz-h">כל משחק</div>${D.matches.map((m, i) => [m, i]).reverse().map(([m, i]) => `<div class="pz-r" style="display:block"><b>${esc(vs(m))}</b> <span class="pz-note">${dayOf(m.kickoff)}</span><div class="pz-note">ניחוש: ${PST[u.p[i]]} · חידון: ${QST[u.q[i]]}</div></div>`).join('')}</div>`;
  }
  const alive = (c) => ({ match: () => D.matches.some((m) => m.id === c.v), user: () => !!D.by[c.v], mv: () => +c.v.split('.')[2] < D.matches.length }[c.k] || (() => true))();
  const nav = (fn) => { const keep = window.scrollY; if (cur()) cur().y = keep; else rootY = keep; fn(); draw(); };
  return {
    inside: () => path.length > 0,
    reset: () => { path = []; more = 1; q = ''; found = null; rootY = 0; rounds.reset(); },
    view(d) { set(d); while (cur() && !alive(cur())) path.pop(); queueMicrotask(fill); return cur() ? inner() : home(); },
    back: () => { path.pop(); more = cur()?.more || 1; draw(); window.scrollTo(0, cur() ? cur().y || 0 : rootY); },
    click: {
      yd: (x) => { nav(() => { if (cur()) cur().more = more; path.push({ k: x.k, v: x.v }); more = 1; }); window.scrollTo(0, 0); },
      yMore: () => { more++; draw(); }, yrSel: (x) => rounds.click.yrSel(x, draw), yrMode: (x) => rounds.click.yrMode(x, draw), yrFb: (x) => rounds.click.yrFb(x, draw), yrFbMore: (x) => rounds.click.yrFbMore(x, draw), yGrp: (x) => { grp = x.v; more = 1; draw(); },
    },
    input(e) {
      if (!('yq' in e.target.dataset)) return;
      q = e.target.value.trim(); more = 1; found = null; clearTimeout(t);
      const show = () => { const el = root.querySelector('[data-yl]'); if (el) { el.innerHTML = list(people()); fill(); } };
      show();
      if (q.length >= 2) t = setTimeout(async () => { const my = q; try { const r = await searchMembers(my); if (my === q) { found = new Set(r.map((x) => x.uid)); show(); } } catch { /* נשאר החיפוש לפי הכינוי */ } }, 250);
    },
  };
}
