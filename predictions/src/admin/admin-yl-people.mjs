// §900 "אוהדים" - מבט על שני המשחקים של Yellow League יחד: כל אוהד, לאיזה משחק הצטרף, ומה מילא בכל משחק של מכבי.
// הנתונים בבקשה אחת (ylPeople). שמות אמיתיים נטענים רק למי שמוצג (names), כמו בלשונית "נתונים".
import { label } from '../engine/derby.mjs';
import { createYlRounds, ROUNDS_CSS, groupOf, GROUPS, had } from './admin-yl-rounds.mjs'; // §914 לפי מחזור
const PAGE = 10;
const ST = { 2: 'השלים', 1: 'התחיל ולא סיים', 0: 'לא נכנס', '-': 'עוד לא הצטרף', x: 'לא רשום' }; // אותן מילים בשני האתגרים
export const PEOPLE_CSS = ROUNDS_CSS + `.ylb{display:inline-block;font-size:12px;font-weight:700;border-radius:99px;padding:2px 8px;margin-inline-start:6px;background:var(--soft);color:var(--ink)}.yls{display:flex;gap:6px;flex-wrap:wrap}.yls span{font-size:13px;font-weight:600;border-radius:99px;padding:4px 11px;background:#fff;border:1px solid #C9D0DB;color:var(--ink2)}.yls .s2{background:var(--ink);border-color:var(--ink);color:#fff}.yls .s1{background:var(--y);border-color:var(--y);color:var(--ink)}
[data-ylp]{scroll-margin-top:70px}`;

export function createYlPeople({ root, api, searchMembers, esc, dayOf, btn, top, draw }) {
  let D = null, path = [], more = 1, grp = 'all', q = '', found = null, t = 0, rootY = 0;
  const names = {};
  const cur = () => path[path.length - 1] || null;
  const nm = (u) => `<span data-yn="${esc(u)}">${esc(names[u] || D.by[u]?.nick || 'אוהד')}</span>`;
  const go = (k, v, html) => `<button class="pzd-r" data-a="yd" data-k="${k}" data-v="${esc(v)}">${html}</button>`;
  const vs = (m) => label(m.opponent);
  const inP = (u) => /[^x]/.test(u.p), inQ = (u) => /[^x]/.test(u.q);
  const did = (c) => c === '1' || c === '2';
  const rounds = createYlRounds({ esc, dayOf, go, nm: (u) => nm(u) });

  function set(d) { if (!d || D?.raw === d) return; const users = d.users.filter((u) => !u.adm); /* §1048 בלי מנהלים, כמו בכל מספרי הליגה */ D = { ...d, users, raw: d, by: Object.fromEntries(users.map((u) => [u.uid, u])) }; }
  const G1 = { done: 'סיים לשחק', part: 'שיחק, לא סיים הכול', none: 'לא שיחק' };
  async function fill() {
    const want = [...new Set([...root.querySelectorAll('[data-yn]')].map((e) => e.dataset.yn))].filter((u) => !names[u]);
    for (let i = 0; i < want.length; i += 100) { try { Object.assign(names, (await api({ action: 'names', uids: want.slice(i, i + 100) })).names); } catch { return; } }
    for (const e of root.querySelectorAll('[data-yn]')) if (names[e.dataset.yn]) e.textContent = names[e.dataset.yn];
  }
  const pills = (u, i) => `<span class="yls">${had(D.matches[i]).p ? `<span class="s${u.p[i]}">ניחוש: ${ST[u.p[i]]}</span>` : ''}${had(D.matches[i]).q ? `<span class="s${u.q[i]}">חידון: ${ST[u.q[i]]}</span>` : '<span>לא היה חידון</span>'}</span>`;
  const person = (u) => go('user', u.uid, `<span class="pzd-l" style="align-items:center;flex-wrap:wrap"><b>${nm(u.uid)}</b>${D.matches.length ? pills(u, rounds.cur(D)) : ''}</span>`);
  const list = (us) => (us.slice(0, more * PAGE).map(person).join('') || '<div class="pz-note">אין כאן אף אחד כרגע.</div>') + (us.length > more * PAGE ? btn('yMore', `להציג עוד (נשארו ${us.length - more * PAGE})`) : '');
  const seg = (id, t2, n) => `<button data-a="yGrp" data-v="${id}" class="${grp === id ? 'on' : ''}" aria-pressed="${grp === id}">${t2} (${n})</button>`;
  function people() {
    let us = grp === 'all' ? D.users : D.users.filter((u) => groupOf(u, rounds.cur(D), D.matches[rounds.cur(D)]) === grp);
    if (q.length >= 2) us = us.filter((u) => found?.has(u.uid) || u.nick.includes(q) || names[u.uid]?.includes(q));
    const score = (u) => [...u.p, ...u.q].filter(did).length;
    return [...us].sort((a, b) => score(b) - score(a));
  }
  function home() {
    const n = D.users.length;
    if (!n) return '<div class="pz-card pz-note">עוד אף אחד לא הצטרף ל-Yellow League.</div>';
    const c = rounds.counts(D), has = D.matches.length > 0;
    return `${rounds.view(D, grp)}
      <div class="pz-card" data-ylp><div class="pz-h">${grp === 'all' ? 'כל האוהדים בליגה' : GROUPS[grp]} <small>לוחצים על שם כדי לראות את כל המחזורים</small></div>
        ${has ? `<div class="pz-seg" style="margin-bottom:10px;flex-wrap:wrap">${seg('all', 'כולם', n)}${Object.entries(GROUPS).map(([k, t2]) => seg(k, t2, c[k])).join('')}</div>` : ''}
        <div class="pz-f"><label for="ylQ">חיפוש לפי שם או טלפון</label><input id="ylQ" type="text" data-yq value="${esc(q)}" autocomplete="off"></div><div data-yl>${list(people())}</div></div>
      ${rounds.after(D)}`;
  }
  function inner() {
    const { k, v } = cur();
    if (k === 'mv') { const r = rounds.moved(D, v); return top(esc(r.title)) + `<div class="pz-card pz-note">נגד ${esc(r.m.opponent)} · ${dayOf(r.m.kickoff)} מול המחזור הקודם</div><div class="pz-card"><div class="pz-h">האוהדים <small>${r.uids.length}</small></div>${list(r.uids.map((u) => D.by[u]).filter(Boolean))}</div>`; }
    const u = D.by[v], gs = D.matches.map((m, i) => groupOf(u, i, m)), at = [u.pAt, u.qAt].filter(Boolean).sort()[0], inn = gs.filter(Boolean);
    return top(nm(v)) + `<div class="pz-card"><div class="pz-note">נרשם לליגה: ${at ? dayOf(at) : 'לא ידוע'}${!inP(u) ? ' · רק לחידון' : !inQ(u) ? ' · רק לניחוש' : ''}<br><b>שיחק ב-${inn.filter((x) => x !== 'none').length} מתוך ${inn.length} מחזורים, סיים לשחק ב-${inn.filter((x) => x === 'done').length}</b><br>תזכורת לפני כל משחק: ${u.push ? 'הפעיל' : 'לא הפעיל'}<br>נקודות בחידון העונה: ${u.qTotal}${u.minor ? '<br>מתחת ל-18 - באישור הורה' : ''}<br>השם בטבלאות: ${esc(u.nick)}</div></div>
      <div class="pz-card"><div class="pz-h">כל משחק</div>${D.matches.map((m, i) => [m, i]).reverse().map(([m, i]) => `<div class="pz-r" style="display:block"><b>${esc(vs(m))}</b> <span class="pz-note">${dayOf(m.kickoff)}</span> · <b>${G1[gs[i]] || 'עוד לא נרשם'}</b><div class="pz-note">${pills(u, i)}</div></div>`).join('')}</div>`;
  }
  const alive = (c) => ({ user: () => !!D.by[c.v], mv: () => +c.v.split('.')[2] < D.matches.length }[c.k] || (() => true))();
  const nav = (fn) => { const keep = window.scrollY; if (cur()) cur().y = keep; else rootY = keep; fn(); draw(); };
  return {
    inside: () => path.length > 0,
    reset: () => { path = []; more = 1; q = ''; found = null; rootY = 0; rounds.reset(); },
    view(d) { set(d); while (cur() && !alive(cur())) path.pop(); queueMicrotask(fill); return cur() ? inner() : home(); },
    back: () => { path.pop(); more = cur()?.more || 1; draw(); window.scrollTo(0, cur() ? cur().y || 0 : rootY); },
    click: {
      yd: (x) => { nav(() => { if (cur()) cur().more = more; path.push({ k: x.k, v: x.v }); more = 1; }); window.scrollTo(0, 0); },
      yMore: () => { more++; draw(); }, yrSel: (x) => rounds.click.yrSel(x, draw), yrMode: (x) => rounds.click.yrMode(x, draw), yrFb: (x) => rounds.click.yrFb(x, draw), yrFbMore: (x) => rounds.click.yrFbMore(x, draw), yGrp: (x) => { grp = x.v; more = 1; draw(); if (x.go) root.querySelector('[data-ylp]')?.scrollIntoView({ behavior: 'smooth' }); },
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
