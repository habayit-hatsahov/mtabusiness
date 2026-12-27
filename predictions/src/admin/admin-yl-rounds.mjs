// §914 "אוהדים" > לפי מחזור (רמי 17.12): לכל משחק של מכבי - כמה רשומים, כמה שיחקו, כמה השלימו, ומה השתנה מול המחזור הקודם,
// בשני האתגרים זה לצד זה. ו"3 חודשים ויותר": המגמה, כמה אוהדים עקביים, מי חזר ומי נעלם.
// הנתונים: אותה בקשה של הלשונית (ylPeople) - שורה לכל אוהד, תו לכל משחק: x לא באתגר, - עוד לא נרשם, 0 לא שיחק, 1 התחיל, 2 השלים.
import { isDerby } from '../engine/derby.mjs';
export const ROUNDS_CSS = `
.ylr-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}.ylr-chips button{flex:0 0 auto;border:1px solid var(--line);background:#fff;border-radius:99px;padding:7px 12px;font:inherit;font-size:13.5px;color:var(--ink2);cursor:pointer;white-space:nowrap}
.ylr-chips button.on{background:var(--ink);color:#fff;border-color:var(--ink)}.ylr-chips small{font-size:11.5px;opacity:.75;margin-inline-start:4px}
.ylr-cols{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ylr-cols>*{min-width:0}.ylr-cols h4{margin:0 0 8px;font-size:14.5px}
.ylr-t{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ylr-t>div{background:var(--soft);border-radius:12px;padding:10px;min-width:0}.ylr-t.q>div{background:#FFF8D6}
.ylr-t span{display:block;font-size:12.5px;color:var(--ink3)}.ylr-t b{display:block;font-size:24px;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums}.ylr-t small{display:block;font-size:12px;color:var(--ink2)}
.ylr-d{font-size:12px;font-weight:700;white-space:nowrap}.ylr-d.up{color:var(--ink)}.ylr-d.dn{color:var(--ink3)}.ylr-d.eq{color:var(--ink3);font-weight:500}
.ylr-both{display:flex;gap:10px;align-items:center;justify-content:space-between;background:var(--ink);color:#fff;border-radius:12px;padding:12px 14px;margin-top:10px}.ylr-both b{font-size:24px}.ylr-both .ylr-d{color:#C9D3EA}.ylr-both .ylr-d.up{color:#9BE3BC}
.ylr-bars{display:flex;align-items:flex-end;gap:4px;height:150px;margin-top:6px;overflow-x:auto}
.ylr-bars>button{flex:1 0 34px;max-width:90px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font:inherit;font-size:11.5px;color:var(--ink3);background:none;border:0;padding:0;cursor:pointer}
.ylr-bars .w{display:flex;align-items:flex-end;gap:3px;height:110px;width:100%;justify-content:center}.ylr-bars .w span{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;font-size:10px;font-weight:700;color:var(--ink);width:44%;height:100%}
.ylr-bars .w i{display:block;width:100%;border-radius:4px 4px 0 0;min-height:2px}.ylr-bars .p i{background:var(--ink)}.ylr-bars .q i{background:var(--y);border:1px solid var(--yd);border-bottom:0}.ylr-bars .on{color:var(--ink);font-weight:800}
.ylr-lg{display:flex;gap:14px;font-size:13px;font-weight:600;margin-bottom:8px}.ylr-dot{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:5px;vertical-align:middle}.ylr-dot.p{background:var(--ink)}.ylr-dot.q{background:var(--y);border:1px solid var(--yd)}
.ylr-two{white-space:nowrap}.ylr-two b{margin-inline-start:4px}
.ylr-n{font:inherit;background:var(--soft);border:0;border-radius:8px;padding:6px 9px;margin-inline-start:4px;cursor:pointer;color:var(--ink)}.ylr-n b{margin:0}
.ylr-sum{display:flex;gap:16px;flex-wrap:wrap;font-size:13.5px;color:var(--ink2);margin:-2px 0 12px}.ylr-sum b{font-size:16px;color:var(--ink)}
.ylr-bars small.o{display:block;font-size:10.5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ylr-grid>.pz-card,.ylr-g2>.pz-card{min-width:0}
.ylr-t.f{grid-template-columns:repeat(3,1fr)}.ylr-dist{margin-top:10px}.ylr-dist div{display:grid;grid-template-columns:38px 1fr 62px;gap:8px;align-items:center;font-size:12.5px;margin:4px 0}.ylr-dist i{display:block;height:10px;border-radius:5px;background:var(--ink)}.ylr-dist.q i{background:var(--y);border:1px solid var(--yd)}.ylr-dist em{font-style:normal;color:var(--ink3);text-align:left}
.ylr-seg{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}.ylr-seg button{border:1px solid var(--line);background:#fff;border-radius:99px;padding:5px 11px;font:inherit;font-size:12.5px;color:var(--ink2);cursor:pointer}.ylr-seg button.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.ylr-cm{display:block}.ylr-cm small{color:var(--ink3);font-size:12px;margin-inline-start:6px}.ylr-cm p{font-size:14px;margin-top:3px;line-height:1.45;white-space:pre-line;color:var(--ink)}.ylr-st{color:var(--yd);letter-spacing:1px}.ylr-st u{color:#C9CFDB;text-decoration:none}
.ylr-qq{display:grid;grid-template-columns:1fr 120px 44px;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--line);font-size:13.5px}.ylr-qq .b{height:10px;background:var(--soft);border-radius:5px;overflow:hidden}.ylr-qq .b i{display:block;height:100%;background:var(--y)}.ylr-qq b{text-align:left}
.ylg-n{font-size:15px;color:var(--ink2);margin:-4px 0 10px}.ylg-n b{font-size:30px;font-weight:800;color:var(--ink);margin-inline-end:4px;vertical-align:-3px}
.ylg-bar{display:flex;gap:3px;height:16px;border-radius:8px;overflow:hidden;background:#fff}.ylg-bar i{display:block;min-width:3px}.ylg-a{background:var(--ink)}.ylg-b{background:var(--y)}.ylg-c{background:#C9D0DB}
.ylg-3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}.pz .ylg-3 button{text-align:right;border:1px solid var(--line);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;align-items:stretch;background:#fff}.pz .ylg-3 button.on{border:2px solid var(--ink);padding:11px 13px}
.ylg-3 b{font-size:32px;font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums}.ylg-3 span{font-size:15px;font-weight:700}.ylg-3 small{font-size:13px;color:var(--ink2);line-height:1.5}.ylg-3 em{font-style:normal;font-size:13px;font-weight:700;text-decoration:underline;margin-top:auto;padding-top:8px}
.ylg-dot{display:inline-block;width:11px;height:11px;border-radius:3px;margin-inline-end:6px;vertical-align:-1px}
.ylg-l{display:flex;justify-content:space-between;align-items:center;padding:7px 0;font-size:15px}.ylg-l b{font-size:18px;font-weight:800;font-variant-numeric:tabular-nums}.ylg-bar+.ylg-l{margin-top:8px}
.ylg-more summary{cursor:pointer;font-size:13px;font-weight:700;text-decoration:underline;margin-top:8px;min-height:32px}
@media(max-width:560px){.ylg-3{grid-template-columns:1fr}}
@media(max-width:560px){.ylr-cols{grid-template-columns:1fr}}
@media(min-width:1100px){.ylr-grid{display:grid;grid-template-columns:minmax(0,2.2fr) minmax(300px,1fr);gap:12px;align-items:start}.ylr-grid>.pz-card{margin-bottom:12px}.ylr-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}.ylr-t{grid-template-columns:repeat(4,1fr)}.ylr-t b{font-size:28px}.ylr-bars{height:190px}.ylr-bars>button{max-width:150px}.ylr-bars .w{height:150px}}`;

const el = (c) => c === '0' || c === '1' || c === '2';
const did = (c) => c === '1' || c === '2';
const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
// §937 §1048 הקבוצה של אוהד במחזור i בכל הליגה, רק אחת מכל שלוש: done סיים לשחק (כל האתגרים שהיו במחזור) · part שיחק ולא סיים הכול · none לא שיחק. null = לא היה בליגה במחזור.
// m = המשחק (pred / quiz = null כשהאתגר לא היה במחזור)
// אותה הגדרה בכרטיסים, ברשימת השמות ובמספרים, כדי שהכל יתחבר לאותו סכום
export const had = (m) => ({ p: m?.pred !== null, q: m?.quiz !== null });
export function groupOf(u, i, m = null) {
  if (u.l) return { 2: 'done', 1: 'part', 0: 'none' }[u.l[i]] || null; // מהשרת
  const a = u.p[i], c = u.q[i], h = had(m);
  if (!el(a) && !el(c)) return null;
  return !did(a) && !did(c) ? 'none' : (!h.p || a === '2') && (!h.q || c === '2') ? 'done' : 'part';
}
export const GROUPS = { done: 'סיימו לשחק', part: 'שיחקו ולא סיימו', none: 'לא שיחקו' };
const TREND = 13; // ~3 חודשים של משחקים

export function createYlRounds({ esc, dayOf, go, nm = null }) {
  let sel = null, mode = 'round';
  // המספרים של משחק אחד. k: 'p' / 'q'
  function stat(D, i) {
    const s = { p: { reg: 0, pl: 0, cp: 0, st: 0 }, q: { reg: 0, pl: 0, cp: 0, st: 0 }, league: 0, both: 0, onlyP: 0, onlyQ: 0, none: 0, idle: 0, fresh: 0 };
    for (const u of D.users) {
      const a = u.p[i], c = u.q[i];
      for (const [k, v] of [['p', a], ['q', c]]) if (el(v)) { const x = s[k]; x.reg++; if (did(v)) x.pl++; if (v === '2') x.cp++; if (v === '1') x.st++; }
      if (!groupOf(u, i, D.matches[i])) continue;
      s.league++;
      if (i > 0 && !groupOf(u, i - 1, D.matches[i - 1])) s.fresh++;
      if (a === '2' && c === '2') s.both++; else if (a === '2') s.onlyP++; else if (c === '2') s.onlyQ++; else if (did(a) || did(c)) s.none++; else s.idle++;
    }
    return s;
  }
  const ended = (D, i) => Date.parse(D.matches[i].kickoff) <= Date.parse(D.now);
  const dl = (now, prev, unit = '', bad = false) => { // bad: עלייה היא סימן רע (לא השלימו)
    if (prev == null) return ''; // מחזור ראשון - ההערה למטה אומרת את זה פעם אחת
    const x = now - prev;
    return x === 0 ? '<span class="ylr-d eq">כמו הקודם</span>' : `<span class="ylr-d ${(x > 0) !== bad ? 'up' : 'dn'}">${x > 0 ? '▲' : '▼'} <bdi dir="ltr">${x > 0 ? '+' : ''}${x}${unit}</bdi></span>`;
  };
  const tile = (l, v, sub, d) => `<div><span>${l}</span><b>${v}</b><small>${sub}</small>${d}</div>`;
  const vs = (m) => (isDerby(m.opponent) ? 'הדרבי' : `מכבי נגד ${esc(m.opponent)}`);

  /* ───── §915 משוב מהאוהדים ───── */
  let fbF = 'all', fbMore = 1;
  const stars = (n) => `<span class="ylr-st" aria-label="${n} מתוך 5">${'★'.repeat(n)}<u>${'★'.repeat(5 - n)}</u></span>`;
  function agg(D, i, g) {
    const a = D.fb?.[D.matches[i]?.id]?.[g] || [], dist = [0, 0, 0, 0, 0]; let sum = 0;
    for (const x of a) { dist[x.s - 1]++; sum += x.s; }
    // מי שהמשוב הוצג לו: בחידון - מי שסיים; בניחוש - מי שניחש והמחזור הזה הוא הראשון שלו או כל שלישי (כמו בשרת)
    let base = 0;
    for (const u of D.users) {
      if (g === 'q') { if (u.q[i] === '2') base++; continue; }
      if (!did(u.p[i])) continue;
      let k = 0; for (let j = 0; j < i; j++) if (did(u.p[j])) k++;
      if (k % 3 === 0) base++;
    }
    return { n: a.length, avg: a.length ? Math.round((sum / a.length) * 10) / 10 : null, dist, words: a.filter((x) => x.t).length, base };
  }
  const dl1 = (now, prev) => { if (now == null || prev == null) return ''; const x = Math.round((now - prev) * 10) / 10; return x === 0 ? '<span class="ylr-d eq">כמו הקודם</span>' : `<span class="ylr-d ${x > 0 ? 'up' : 'dn'}">${x > 0 ? '▲' : '▼'} <bdi dir="ltr">${x > 0 ? '+' : ''}${x}</bdi></span>`; };
  function fbCol(D, i, g) {
    const a = agg(D, i, g), b = i > 0 ? agg(D, i - 1, g) : null, mx = Math.max(1, ...a.dist);
    return `<div><h4><i class="ylr-dot ${g}"></i>${g === 'p' ? 'הניחוש הצהוב' : 'חידון המכביסטים'}</h4><div class="ylr-t f ${g === 'q' ? 'q' : ''}">
      ${tile('דירוג ממוצע', a.avg == null ? '-' : `${a.avg} ★`, a.n ? `מתוך ${a.n} משובים` : 'עוד אין משוב', dl1(a.avg, b?.avg))}
      ${tile('נתנו משוב', a.n, `${pc(a.n, a.base)}% ${g === 'q' ? 'ממי שסיים' : 'ממי שהוצג לו'}`, b && b.base ? dl(pc(a.n, a.base), pc(b.n, b.base), '%') : '')}
      ${tile('כתבו מילים', a.words, `מתוך ${a.n}`, '')}</div>
      ${a.n ? `<div class="ylr-dist ${g}">${[4, 3, 2, 1, 0].map((j) => `<div><span>${j + 1} ★</span><i style="width:${(a.dist[j] / mx) * 100}%"></i><em>${a.dist[j]} · ${pc(a.dist[j], a.n)}%</em></div>`).join('')}</div>` : ''}</div>`;
  }
  function fbCards(D, i) {
    const m = D.matches[i], all = [...(D.fb?.[m.id]?.q || []).map((x) => ({ ...x, g: 'q' })), ...(D.fb?.[m.id]?.p || []).map((x) => ({ ...x, g: 'p' }))].filter((x) => x.t).sort((a, b) => (a.at < b.at ? 1 : -1));
    const F = { all: () => true, q: (x) => x.g === 'q', p: (x) => x.g === 'p', low: (x) => x.s <= 2 }, L = all.filter(F[fbF] || F.all);
    const seg = [['all', 'הכל'], ['q', 'החידון'], ['p', 'הניחוש'], ['low', '1–2 כוכבים']].map(([k, t]) => `<button data-a="yrFb" data-v="${k}" class="${fbF === k ? 'on' : ''}">${t} · ${all.filter(F[k]).length}</button>`).join('');
    const when = (x) => { const d = new Date(x); return `${d.getDate()}.${d.getMonth() + 1} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
    const nick = (u) => (nm ? nm(u) : esc(D.users.find((x) => x.uid === u)?.nick || 'אוהד'));
    const qq = D.qq?.[m.id];
    const sum = (g, t) => { const a = agg(D, i, g); return `<div class="ylg-l"><span>${t}</span><span>${a.n ? `<b>${a.avg} ★</b> <span class="pz-note">${a.n} דירגו</span>` : '<span class="pz-note">עוד אין דירוג</span>'}</span></div>`; };
    return `<div class="ylr-grid"><div class="pz-card"><div class="pz-h">מה האוהדים אמרו</div>${sum('p', 'הניחוש הצהוב')}${sum('q', 'חידון המכביסטים')}
        <details class="ylg-more"><summary>פירוט הדירוגים</summary><div class="ylr-cols" style="margin-top:8px">${fbCol(D, i, 'p')}${fbCol(D, i, 'q')}</div>
        <div class="pz-note" style="margin-top:8px">בניחוש המשוב מוצג במחזור הראשון של כל אוהד ואחר כך פעם ב-3 מחזורים שבהם השתתף.${i > 0 ? " ▲▼ מול המחזור הקודם." : ""}</div></details>
        <div class="pz-h" style="margin-top:14px">תגובות שכתבו</div>${all.length > 5 ? `<div class="ylr-seg">${seg}</div>` : ''}
        ${L.slice(0, fbMore * 30).map((x) => go('user', x.uid, `<span class="ylr-cm"><b>${nick(x.uid)}</b><small>${x.g === 'q' ? 'חידון' : 'ניחוש'} · ${stars(x.s)} · ${when(x.at)}</small><p>${esc(x.t)}</p></span>`)).join('') || '<div class="pz-note">עוד אין תגובות כתובות כאן.</div>'}
        ${L.length > fbMore * 30 ? `<button class="pz-btn" data-a="yrFbMore">להציג עוד</button>` : ''}</div>
      <div class="pz-card ylr-side"><div class="pz-h">אחוז ההצלחה בכל שאלה <small>חידון המכביסטים</small></div>
        ${qq ? qq.map((q, j) => `<div class="ylr-qq"><span>${j + 1}. ${esc(q.text)}</span><span class="b"><i style="width:${q.pct || 0}%"></i></span><b>${q.voided ? 'בוטלה' : q.pct == null ? '-' : q.pct + '%'}</b></div>`).join('') : '<div class="pz-note">יוצג אחרי פרסום תוצאות החידון של המחזור.</div>'}</div></div>`;
  }

  const curI = (D) => (sel != null && sel < D.matches.length ? sel : D.matches.length - 1);
  function groups(D, i) {
    const g = { done: 0, part: 0, none: 0, missP: 0, missQ: 0, missB: 0 };
    for (const u of D.users) {
      const k = groupOf(u, i, D.matches[i]); if (!k) continue; g[k]++;
      if (k !== 'part') continue;
      const h = had(D.matches[i]), a = h.p && u.p[i] !== '2', c = h.q && u.q[i] !== '2';
      if (a && c) g.missB++; else if (a) g.missP++; else g.missQ++;
    }
    return { ...g, played: g.done + g.part, all: g.done + g.part + g.none };
  }
  const bar = (a, b, c) => `<div class="ylg-bar" aria-hidden="true">${[[a, 'a'], [b, 'b'], [c, 'c']].filter((x) => x[0]).map(([n, k]) => `<i class="ylg-${k}" style="flex:${n}"></i>`).join('')}</div>`;
  const ln = (k, t, n, d = '') => `<div class="ylg-l"><span><i class="ylg-dot ylg-${k}"></i>${t}</span><span>${d} <b>${n}</b></span></div>`;
  function game(k, s, ps) {
    const x = s[k], y = ps?.[k];
    return `<div class="pz-card"><div class="pz-h">${k === 'p' ? 'הניחוש הצהוב' : 'חידון המכביסטים'} <small>${x.reg} אוהדים</small></div><div class="pz-note" style="margin-bottom:6px">שיחקו ${x.pl}, השלימו ${x.cp}</div>${bar(x.cp, x.st, x.reg - x.pl)}
      ${ln('a', 'השלימו', x.cp, dl(pc(x.cp, x.reg), y && pc(y.cp, y.reg), '%'))}${ln('b', 'התחילו ולא סיימו', x.st)}${ln('c', 'לא נכנסו', x.reg - x.pl)}</div>`;
  }
  function round(D, grp) {
    const n = D.matches.length, i = curI(D), m = D.matches[i], s = stat(D, i), ps = i > 0 ? stat(D, i - 1) : null, open = !ended(D, i), g = groups(D, i), pg = i > 0 ? groups(D, i - 1) : null;
    const chips = D.matches.map((x, j) => [x, j]).reverse().map(([x, j]) => `<button data-a="yrSel" data-v="${j}" class="${j === i ? 'on' : ''}">${j === n - 1 && !ended(D, j) ? 'הקרוב · ' : ''}${esc(x.opponent)}<small>${dayOf(x.kickoff)}</small></button>`).join('');
    const miss = [[g.missQ, 'חסר רק החידון'], [g.missP, 'חסר רק הניחוש'], [g.missB, 'חסרים שניהם']].filter((x) => x[0]).map(([v, t]) => `${t}: ${v}`).join('<br>');
    const sub = { done: `${pc(g.done, g.all)}% מהליגה${pg ? ' ' + dl(pc(g.done, g.all), pc(pg.done, pg.all), '%') : ''}`, part: miss || 'אין כאלה', none: `${pc(g.none, g.all)}% מהליגה` };
    const box = (k, c) => `<button data-a="yGrp" data-v="${k}" data-go="1" class="${grp === k ? 'on' : ''}"><span><i class="ylg-dot ylg-${c}"></i>${GROUPS[k]}</span><b>${g[k]}</b><small>${sub[k]}</small><em>לשמות</em></button>`;
    return `${n > 1 ? `<div class="pz-card"><div class="ylr-chips">${chips}</div></div>` : ''}
      <div class="pz-card"><div class="pz-h">${vs(m)} <small>${open ? 'עוד פתוח' : 'הסתיים'} · ${dayOf(m.kickoff)}</small></div>
        <div class="ylg-n"><b>${g.played}</b> שיחקו מתוך ${g.all} רשומים (${pc(g.played, g.all)}%)${pg ? ' ' + dl(pc(g.played, g.all), pc(pg.played, pg.all), '%') : ''}${i > 0 && s.fresh ? ` · ${s.fresh} חדשים מאז המחזור הקודם` : ''}</div>
        ${bar(g.done, g.part, g.none)}<div class="ylg-3">${box('done', 'a')}${box('part', 'b')}${box('none', 'c')}</div>
        ${ps ? `<div class="pz-note" style="margin-top:10px">▲▼ שינוי באחוזים מול המחזור הקודם (נגד ${esc(D.matches[i - 1].opponent)}).</div>` : ''}</div>
      <div class="pz-l" style="margin:4px 2px 8px">כל אתגר בנפרד${had(m).p && had(m).q ? '. <span class="pz-note">מי שסיים את שניהם נספר כאן פעמיים, פעם בכל אתגר.</span>' : ''}</div><div class="ylr-cols">${had(m).p ? game('p', s, ps) : ''}${had(m).q ? game('q', s, ps) : '<div class="pz-card pz-note">לא היה חידון במחזור הזה.</div>'}</div>`;
  }

  // מי חזר ומי נעלם: מחזור i מול i-1, רק מי שהיה רשום בשניהם
  function moves(D, i, k) {
    const r = { kept: [], gone: [], back: [] };
    if (i < 1) return r;
    const L = (u, j) => (k === 'l' ? { done: '2', part: '1', none: '0' }[groupOf(u, j, D.matches[j])] || '-' : u[k][j]);
    for (const u of D.users) {
      const a = L(u, i - 1), b = L(u, i);
      if (!el(a) || !el(b)) continue;
      if (did(a) && did(b)) r.kept.push(u.uid); else if (did(a)) r.gone.push(u.uid); else if (did(b)) r.back.push(u.uid);
    }
    return r;
  }
  function trend(D) {
    const done = D.matches.map((m, i) => i).filter((i) => ended(D, i)), from = Math.max(0, D.matches.length - TREND);
    const idx = D.matches.map((_, i) => i).slice(from), S = Object.fromEntries(idx.map((i) => [i, stat(D, i)]));
    const mx = Math.max(1, ...idx.flatMap((i) => [S[i].p.pl, S[i].q.pl])), G = Object.fromEntries(D.matches.map((_, i) => [i, groups(D, i)])), gx = Math.max(1, ...idx.map((i) => G[i].played));
    const bars = (f) => `<div class="ylr-bars">${idx.map((i) => { const [a, b] = [f(S[i].p, 'p', i), f(S[i].q, 'q', i)]; return `<button data-a="yrSel" data-v="${i}" class="${i === (sel ?? D.matches.length - 1) ? 'on' : ''}"><span class="w"><span class="p">${a.t}<i style="height:${a.h * 0.82}%"></i></span><span class="q">${b.t}<i style="height:${b.h * 0.82}%"></i></span></span>${dayOf(D.matches[i].kickoff)}<small class="o">${esc(D.matches[i].opponent)}</small></button>`; }).join('')}</div>`;
    const LG = '<div class="ylr-lg"><span><i class="ylr-dot p"></i>הניחוש הצהוב</span><span><i class="ylr-dot q"></i>חידון המכביסטים</span></div>';
    // §1048 הליגה כולה: שתי עמודות = שיחקו, סיימו לשחק
    const lbars = (f) => `<div class="ylr-bars">${idx.map((i) => { const [a, b] = f(G[i]); return `<button data-a="yrSel" data-v="${i}" class="${i === (sel ?? D.matches.length - 1) ? 'on' : ''}"><span class="w"><span class="p">${a.t}<i style="height:${a.h * 0.82}%"></i></span><span class="q">${b.t}<i style="height:${b.h * 0.82}%"></i></span></span>${dayOf(D.matches[i].kickoff)}<small class="o">${esc(D.matches[i].opponent)}</small></button>`; }).join('')}</div>`;
    const LL = '<div class="ylr-lg"><span><i class="ylr-dot p"></i>שיחקו</span><span><i class="ylr-dot q"></i>סיימו לשחק</span></div>', lavg = (k) => Math.round(done.reduce((x, i) => x + pc(G[i][k], G[i].all), 0) / done.length);
    const avg = (k) => (done.length ? Math.round(done.reduce((s, i) => { const x = stat(D, i)[k]; return s + pc(x.cp, x.reg); }, 0) / done.length) : null);
    // עקביות: ב-12 המחזורים האחרונים שהסתיימו, מי שהיה רשום ל-2 לפחות
    const last = done.slice(-12), B = [0, 0, 0, 0]; let base = 0;
    for (const u of D.users) {
      const e = last.map((i) => groupOf(u, i, D.matches[i])).filter(Boolean), n = e.length, h = e.filter((x) => x !== 'none').length;
      if (n < 2) continue; base++;
      B[h === n ? 0 : h * 2 >= n ? 1 : h > 0 ? 2 : 3]++;
    }
    const cons = base ? ['שיחקו בכל המחזורים', 'שיחקו ברוב המחזורים', 'שיחקו בפחות מחצי', 'נרשמו ולא שיחקו אף פעם'].map((t, j) => `<div class="pz-r"><span>${t}</span><b>${B[j]} <span class="pz-note">${pc(B[j], base)}%</span></b></div>`).join('') + `<div class="pz-note">${base} אוהדים שהיו רשומים ל-2 מחזורים לפחות, ב-${last.length} המחזורים האחרונים שהסתיימו.</div>`
      : '<div class="pz-note">יתמלא אחרי ששני מחזורים יסתיימו.</div>';
    const i = sel ?? D.matches.length - 1, ml = moves(D, i, 'l');
    const mv = i > 0 ? [['kept', 'שיחקו בשני המחזורים'], ['gone', 'שיחקו בקודם ולא בזה (נעלמו)'], ['back', 'לא שיחקו בקודם ושיחקו בזה (חזרו)']]
      .map(([k, t]) => `<div class="pz-r"><span>${t}</span><button class="ylr-n" data-a="yd" data-k="mv" data-v="l.${k}.${i}"><b>${ml[k].length}</b></button></div>`).join('')
      + `<div class="pz-note">נגד ${esc(D.matches[i].opponent)} מול נגד ${esc(D.matches[i - 1].opponent)}. לוחצים על מספר כדי לראות מי.${ended(D, i) ? '' : ' המחזור עוד פתוח – חלק מ"נעלמו" עוד יכולים לשחק.'}</div>`
      : '<div class="pz-note">יתמלא מהמחזור השני.</div>';
    return `<div class="ylr-g2"><div class="pz-card"><div class="pz-h">כמה שיחקו בכל מחזור <small>${idx.length > 1 ? `${idx.length} המחזורים האחרונים · ` : ''}לוחצים כדי לפתוח</small></div>${LL}${lbars((g) => [{ t: g.played, h: Math.round((g.played / gx) * 100) }, { t: g.done, h: Math.round((g.done / gx) * 100) }])}</div>
      <div class="pz-card"><div class="pz-h">כמה מתוך הרשומים <small>באחוזים, מחזור מול מחזור</small></div>${LL}${lbars((g) => [pc(g.played, g.all), pc(g.done, g.all)].map((v) => ({ t: v + '%', h: v })))}
        ${done.length ? `<div class="pz-note">ממוצע המחזורים שהסתיימו: שיחקו ${lavg('played')}%, סיימו לשחק ${lavg('done')}%.</div>` : ''}</div>
      </div><div class="ylr-g2"><div class="pz-card"><div class="pz-h">כמה אוהדים עקביים <small>שיחקו בכמה מהמחזורים</small></div>${cons}</div>
      <div class="pz-card"><div class="pz-h">חזרו או נעלמו <small>${esc(D.matches[i].opponent)} מול המחזור הקודם</small></div>${mv}</div></div>
      <div class="pz-l" style="margin:4px 2px 8px">לפי אתגר</div><div class="ylr-g2"><div class="pz-card"><div class="pz-h">כמה שיחקו בכל אתגר</div>${LG}${bars((x) => ({ t: x.pl, h: Math.round((x.pl / mx) * 100) }))}</div>
      <div class="pz-card"><div class="pz-h">דירוג ממוצע במשוב <small>מתוך 5 כוכבים</small></div>${LG}${bars((x, g, i) => { const a = agg(D, i, g); return { t: a.avg ?? '', h: a.avg ? Math.round((a.avg / 5) * 100) : 0 }; })}</div>
      <div class="pz-card"><div class="pz-h">כמה השלימו כל אתגר <small>באחוזים, מתוך הרשומים</small></div>${LG}${bars((x) => { const v = pc(x.cp, x.reg); return { t: v + '%', h: Math.round(v) }; })}
        ${done.length ? `<div class="pz-note">ממוצע המחזורים שהסתיימו: הניחוש ${avg('p')}% · החידון ${avg('q')}%.</div>` : ''}</div>
      </div>`;
  }

  return {
    cur: (D) => curI(D), counts: (D) => groups(D, curI(D)), after: (D) => (mode === 'round' && D.matches.length ? fbCards(D, curI(D)) : ''),
    view(D, grp = 'all') {
      if (!D.matches.length) return '';
      if (sel != null && sel >= D.matches.length) sel = null;
      return `<div class="pz-seg" style="margin-bottom:10px"><button data-a="yrMode" data-v="round" class="${mode === 'round' ? 'on' : ''}" aria-pressed="${mode === 'round'}">המחזור</button><button data-a="yrMode" data-v="trend" class="${mode === 'trend' ? 'on' : ''}" aria-pressed="${mode === 'trend'}">לאורך זמן</button></div>${mode === 'round' ? round(D, grp) : trend(D)}`;
    },
    // רשימת "חזרו / נעלמו": v = 'p.gone.5'
    moved(D, v) { const [k, kind, i] = v.split('.'); return { title: `${{ l: 'הליגה', p: 'הניחוש הצהוב', q: 'חידון המכביסטים' }[k]}: ${{ kept: 'שיחקו בשני המחזורים', gone: 'נעלמו', back: 'חזרו' }[kind]}`, uids: moves(D, +i, k)[kind] || [], m: D.matches[+i] }; },
    click: { yrSel: (x, draw) => { sel = +x.v; mode = 'round'; fbMore = 1; draw(); }, yrMode: (x, draw) => { mode = x.v; draw(); }, yrFb: (x, draw) => { fbF = x.v; fbMore = 1; draw(); }, yrFbMore: (x, draw) => { fbMore++; draw(); } },
    reset: () => { sel = null; mode = 'round'; fbF = 'all'; fbMore = 1; },
  };
}
