// §901 לשונית "נתונים" > "השוואה": אותם מדדים לשני המשחקים של Yellow League, זה לצד זה.
// הנתונים: insights (הניחוש הצהוב) + quizData (חידון המכביסטים), שנטענים יחד. אין כאן קריאה נוספת לשרת.
import { label } from '../engine/derby.mjs';
const DAY = 86400000;
export const COMPARE_CSS = `
.pzc-t{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:0 10px;align-items:baseline}.pzc-t>*{padding:9px 0;border-top:1px solid var(--line);min-width:0}.pzc-t>.hd{border-top:0;padding-top:0;font-size:12.5px;font-weight:700;color:var(--ink3)}
.pzc-t b{font-size:18px;font-variant-numeric:tabular-nums}.pzc-t small{display:block;font-size:12px;color:var(--ink3)}
.pzc-dot{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:5px;vertical-align:middle}.pzc-dot.p{background:var(--ink)}.pzc-dot.q{background:var(--y);border:1px solid var(--yd)}
.pzc-m{padding:10px 0;border-top:1px solid var(--line)}.pz-h+.pzc-m{border-top:0}.pzc-m .pzd-l{margin-top:4px;font-size:13.5px}
.pzc-bar{height:7px;background:var(--soft);border-radius:4px;overflow:hidden;margin-top:3px}.pzc-bar i{display:block;height:100%;border-radius:4px}.pzc-bar .p{background:var(--ink)}.pzc-bar .q{background:var(--y)}
.pzc-c{display:flex;align-items:flex-end;gap:8px;height:110px}.pzc-c>div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%;text-align:center;font-size:12px;color:var(--ink3);min-width:0}
.pzc-c .w{display:flex;align-items:flex-end;justify-content:center;gap:3px;height:70px}.pzc-c .w span{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:11.5px;font-weight:700;color:var(--ink);width:44%;max-width:22px}
.pzc-c .w i{display:block;width:100%;min-height:2px;border-radius:3px 3px 0 0}.pzc-c .w .p i{background:var(--ink)}.pzc-c .w .q i{background:var(--y);border:1px solid var(--yd);border-bottom:0}
.pzc-lg{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;font-weight:600;margin-bottom:8px}`;

export function createCompare({ esc, dayOf }) {
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const LG = '<div class="pzc-lg"><span><i class="pzc-dot p"></i>הניחוש הצהוב</span><span><i class="pzc-dot q"></i>חידון המכביסטים</span></div>';
  const cell = (v, sub = '') => `<div><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const row = (label, a, b) => `<div><span>${label}</span></div>${a}${b}`;
  const twoBars = (p, q) => `<div class="pzc-bar"><i class="p" style="width:${p || 0}%"></i></div><div class="pzc-bar"><i class="q" style="width:${q || 0}%"></i></div>`;

  function view(D) {
    const P = D?.P || null, Q = D?.Q && !D.Q.off ? D.Q : null;
    const pp = P?.players || [], qp = Q?.players || [], now = Date.parse(D?.P?.now || D?.Q?.now || Date.now());
    const approved = P?.approved ?? Q?.approved ?? 0;
    const inDays = (ps, d) => ps.filter((p) => p.at && now - Date.parse(p.at) < d * DAY).length;
    const pSet = new Set(pp.map((p) => p.uid)), qSet = new Set(qp.map((p) => p.uid));
    const both = [...pSet].filter((u) => qSet.has(u)).length, all = new Set([...pSet, ...qSet]).size;

    // משחקים: איחוד לפי מזהה המשחק של מכבי
    const pm = (P?.matches || []).filter((m) => m.status !== 'void'), qm = Q?.quizzes || [];
    const ids = [...new Set([...pm.map((m) => m.id), ...qm.map((x) => x.id)])];
    const ms = ids.map((id) => { const a = pm.find((m) => m.id === id), c = qm.find((x) => x.id === id); return { id, opponent: a?.opponent || c?.opponent || '', kickoff: a?.kickoff || c?.kickoff, p: a || null, q: c || null }; })
      .sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff));
    const cur = ms[0] || null;
    const pCell = (m) => (m ? cell(`${pc(m.sub, m.elig)}%`, `${m.sub} מתוך ${m.elig} · השלימו ${m.full}${m.status === 'open' ? ' · פתוח' : ''}`) : cell('-', 'אין משחק'));
    const qCell = (x) => (x ? cell(`${pc(x.started, x.elig)}%`, `${x.started} מתוך ${x.elig} · סיימו ${x.done}${x.status === 'open' ? ' · פתוח' : ''}`) : cell('-', 'אין חידון'));

    const head = `<div class="pzc-t"><div class="hd"></div><div class="hd"><i class="pzc-dot p"></i>הניחוש הצהוב</div><div class="hd"><i class="pzc-dot q"></i>חידון המכביסטים</div>`;
    const joinCard = `<div class="pz-card"><div class="pz-h">הצטרפות <small>${approved.toLocaleString('he-IL')} חברים מאושרים</small></div>${head}
      ${row('הצטרפו', cell(pp.length, `${pc(pp.length, approved)}% מהחברים`), cell(Q ? qp.length : '-', Q ? `${pc(qp.length, approved)}% מהחברים` : 'עוד לא הוקם'))}
      ${row('ב-24 שעות', cell(inDays(pp, 1)), cell(Q ? inDays(qp, 1) : '-'))}
      ${row('ב-7 ימים', cell(inDays(pp, 7)), cell(Q ? inDays(qp, 7) : '-'))}
      ${row('רק במשחק הזה', cell(pSet.size - both, `${pc(pSet.size - both, all)}% מכל האוהדים`), cell(qSet.size - both, `${pc(qSet.size - both, all)}% מכל האוהדים`))}</div>
      <div class="pz-note" style="margin-top:8px"><b>בשני המשחקים: ${both}</b> מתוך ${all} אוהדים (${pc(both, all)}%).</div></div>`;
    const curCard = cur ? `<div class="pz-card"><div class="pz-h">${cur.p?.status === 'open' || cur.q?.status === 'open' ? 'המשחק הנוכחי' : 'המשחק האחרון'} <small>${esc(label(cur.opponent))} · ${dayOf(cur.kickoff)}</small></div>${head}
      ${row('השתתפו מתוך מי שהצטרף', pCell(cur.p), qCell(cur.q))}</div></div>` : '';
    const mRow = (m) => `<div class="pzc-m"><div class="pzd-l"><span><b>${esc(label(m.opponent))}</b> <span class="pz-note">${dayOf(m.kickoff)}</span></span></div>
      <div class="pzd-l"><span><i class="pzc-dot p"></i>${m.p ? `ניחשו ${m.p.sub} מתוך ${m.p.elig}` : 'לא היה ניחוש'}</span><b>${m.p ? pc(m.p.sub, m.p.elig) + '%' : '-'}</b></div>
      <div class="pzd-l"><span><i class="pzc-dot q"></i>${m.q ? `שיחקו ${m.q.started} מתוך ${m.q.elig}` : 'לא היה חידון'}</span><b>${m.q ? pc(m.q.started, m.q.elig) + '%' : '-'}</b></div>
      ${twoBars(m.p ? pc(m.p.sub, m.p.elig) : 0, m.q ? pc(m.q.started, m.q.elig) : 0)}</div>`;
    const mCard = `<div class="pz-card"><div class="pz-h">השתתפות בכל משחק <small>מתוך מי שכבר הצטרף לכל משחק</small></div>${ms.length ? ms.slice(0, 12).map(mRow).join('') : '<div class="pz-note">עוד לא נפתח משחק.</div>'}</div>`;

    const n = 6, wk = (ps) => { const b = Array(n).fill(0); for (const p of ps) { if (!p.at) continue; const i = Math.floor((now - Date.parse(p.at)) / (7 * DAY)); if (i >= 0 && i < n) b[n - 1 - i]++; } return b; };
    const bp = wk(pp), bq = wk(qp), max = Math.max(1, ...bp, ...bq);
    const chart = `<div class="pz-card"><div class="pz-h">הצטרפו לפי שבוע</div>${LG}<div class="pzc-c">${bp.map((v, i) => `<div><div class="w"><span class="p">${v}<i style="height:${Math.round((v / max) * 56)}px"></i></span><span class="q">${bq[i]}<i style="height:${Math.round((bq[i] / max) * 56)}px"></i></span></div>${dayOf(now - (n - i) * 7 * DAY + DAY)}</div>`).join('')}</div><div class="pz-note" style="margin-top:6px">התאריך הוא תחילת השבוע. העמודה השמאלית היא 7 הימים האחרונים.</div></div>`;

    return (!P ? '<div class="pz-alert"><span>נתוני הניחוש הצהוב לא נטענו.</span></div>' : '') + joinCard + curCard + mCard + chart;
  }
  return { view };
}
