// §914 "אוהדים" > לפי מחזור (רמי 17.12): לכל משחק של מכבי - כמה רשומים, כמה שיחקו, כמה השלימו, ומה השתנה מול המחזור הקודם,
// בשני האתגרים זה לצד זה. ו"3 חודשים ויותר": המגמה, כמה אוהדים עקביים, מי חזר ומי נעלם.
// הנתונים: אותה בקשה של הלשונית (ylPeople) - שורה לכל אוהד, תו לכל משחק: x לא באתגר, - עוד לא נרשם, 0 לא שיחק, 1 התחיל, 2 השלים.
export const ROUNDS_CSS = `
.ylr-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}.ylr-chips button{flex:0 0 auto;border:1px solid var(--line);background:#fff;border-radius:99px;padding:7px 12px;font:inherit;font-size:13.5px;color:var(--ink2);cursor:pointer;white-space:nowrap}
.ylr-chips button.on{background:var(--ink);color:#fff;border-color:var(--ink)}.ylr-chips small{font-size:11.5px;opacity:.75;margin-inline-start:4px}
.ylr-cols{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ylr-cols>*{min-width:0}.ylr-cols h4{margin:0 0 8px;font-size:14.5px}
.ylr-t{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ylr-t>div{background:var(--soft);border-radius:12px;padding:10px;min-width:0}.ylr-t.q>div{background:#FFF8D6}
.ylr-t span{display:block;font-size:12.5px;color:var(--ink3)}.ylr-t b{display:block;font-size:24px;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums}.ylr-t small{display:block;font-size:12px;color:var(--ink2)}
.ylr-d{font-size:12px;font-weight:700;white-space:nowrap}.ylr-d.up{color:#1E7A4C}.ylr-d.dn{color:var(--ink3)}.ylr-d.eq{color:var(--ink3);font-weight:500}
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
@media(max-width:560px){.ylr-cols{grid-template-columns:1fr}}
@media(min-width:1100px){.ylr-grid{display:grid;grid-template-columns:minmax(0,2.2fr) minmax(300px,1fr);gap:12px;align-items:start}.ylr-grid>.pz-card{margin-bottom:12px}.ylr-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}.ylr-t{grid-template-columns:repeat(4,1fr)}.ylr-t b{font-size:28px}.ylr-bars{height:190px}.ylr-bars>button{max-width:150px}.ylr-bars .w{height:150px}}`;

const el = (c) => c === '0' || c === '1' || c === '2';
const did = (c) => c === '1' || c === '2';
const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const TREND = 13; // ~3 חודשים של משחקים

export function createYlRounds({ esc, dayOf, go }) {
  let sel = null, mode = 'round';
  // המספרים של משחק אחד. k: 'p' / 'q'
  function stat(D, i) {
    const s = { p: { reg: 0, pl: 0, cp: 0, st: 0 }, q: { reg: 0, pl: 0, cp: 0, st: 0 }, league: 0, both: 0, onlyP: 0, onlyQ: 0, none: 0, idle: 0, fresh: 0 };
    for (const u of D.users) {
      const a = u.p[i], c = u.q[i];
      for (const [k, v] of [['p', a], ['q', c]]) if (el(v)) { const x = s[k]; x.reg++; if (did(v)) x.pl++; if (v === '2') x.cp++; if (v === '1') x.st++; }
      if (!el(a) && !el(c)) continue;
      s.league++;
      if (i > 0 && !el(u.p[i - 1]) && !el(u.q[i - 1])) s.fresh++;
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
  function col(k, s, ps, open) {
    const x = s[k], y = ps?.[k];
    return `<div><h4><i class="ylr-dot ${k}"></i>${k === 'p' ? 'הניחוש הצהוב' : 'חידון המכביסטים'}</h4><div class="ylr-t ${k === 'q' ? 'q' : ''}">
      ${tile('רשומים', x.reg, open ? 'עד עכשיו' : 'עד הנעילה', dl(x.reg, y?.reg))}
      ${tile('שיחקו', x.pl, `${pc(x.pl, x.reg)}% מהרשומים · ${x.reg - x.pl} לא נכנסו`, dl(pc(x.pl, x.reg), y && pc(y.pl, y.reg), '%'))}
      ${tile('השלימו', x.cp, `${pc(x.cp, x.pl)}% ממי ששיחק`, dl(pc(x.cp, x.pl), y && pc(y.cp, y.pl), '%'))}
      ${tile('לא השלימו', x.st, k === 'p' ? 'התחילו לנחש ולא סיימו' : 'פתחו את החידון ולא סיימו', dl(x.st, y?.st, '', true))}</div></div>`;
  }
  const vs = (m) => `מכבי נגד ${esc(m.opponent)}`;

  function round(D) {
    const n = D.matches.length, i = sel ?? n - 1, m = D.matches[i], s = stat(D, i), ps = i > 0 ? stat(D, i - 1) : null, open = !ended(D, i);
    const chips = D.matches.map((x, j) => [x, j]).reverse().map(([x, j]) => `<button data-a="yrSel" data-v="${j}" class="${j === i ? 'on' : ''}">${j === n - 1 && !ended(D, j) ? 'הקרוב · ' : ''}${esc(x.opponent)}<small>${dayOf(x.kickoff)}</small></button>`).join('');
    const rows = [['השלימו את שניהם', s.both], ['השלימו רק את הניחוש', s.onlyP], ['השלימו רק את החידון', s.onlyQ], ['התחילו ולא השלימו אף אחד', s.none], ['לא נכנסו לאף אחד', s.idle]];
    return `<div class="pz-card"><div class="pz-h">בחירת מחזור <small>מהחדש לישן</small></div><div class="ylr-chips">${chips}</div></div>
      <div class="ylr-grid"><div class="pz-card"><div class="pz-h">${vs(m)} <small>${open ? 'פתוח' : 'הסתיים'} · ${dayOf(m.kickoff)}</small></div>
        <div class="ylr-sum"><span><b>${s.league}</b> בליגה במחזור</span>${i > 0 ? `<span><b>${s.fresh}</b> הצטרפו מאז המחזור הקודם</span>` : ''}</div>
        <div class="ylr-cols">${col('p', s, ps, open)}${col('q', s, ps, open)}</div>
        <div class="ylr-both"><div><div style="font-size:13px;opacity:.85">השלימו את שני האתגרים</div><b>${s.both}</b> <span style="font-size:13px;opacity:.85">· ${pc(s.both, s.league)}% מהליגה</span></div><div>${ps ? dl(s.both, ps.both) : ''}</div></div>
        <div class="pz-note" style="margin-top:8px">${ps ? `▲▼ מול המחזור הקודם (נגד ${esc(D.matches[i - 1].opponent)}), באחוזים – בנקודות אחוז.` : 'זה המחזור הראשון, אז אין עוד השוואה.'}${open ? ' המחזור עוד פתוח – המספרים יעלו עד הנעילה, וההשוואה היא מול המחזור הקודם כפי שנסגר.' : ''}</div></div>
      <div class="pz-card ylr-side"><div class="pz-h">מי השלים מה <small>${open ? 'עוד אפשר להשלים' : 'סופי'} · מתוך ${s.league}</small></div>
        ${rows.map(([t, v]) => go('match', m.id, `<span class="pzd-l"><span>${t}</span><b class="pzd-go">${v} · ${pc(v, s.league)}%</b></span>`)).join('')}
        <div class="pz-note">לחיצה פותחת את רשימת האוהדים של המחזור.</div></div></div>`;
  }

  // מי חזר ומי נעלם: מחזור i מול i-1, רק מי שהיה רשום בשניהם
  function moves(D, i, k) {
    const r = { kept: [], gone: [], back: [] };
    if (i < 1) return r;
    for (const u of D.users) {
      const a = u[k][i - 1], b = u[k][i];
      if (!el(a) || !el(b)) continue;
      if (did(a) && did(b)) r.kept.push(u.uid); else if (did(a)) r.gone.push(u.uid); else if (did(b)) r.back.push(u.uid);
    }
    return r;
  }
  function trend(D) {
    const done = D.matches.map((m, i) => i).filter((i) => ended(D, i)), from = Math.max(0, D.matches.length - TREND);
    const idx = D.matches.map((_, i) => i).slice(from), S = Object.fromEntries(idx.map((i) => [i, stat(D, i)]));
    const mx = Math.max(1, ...idx.flatMap((i) => [S[i].p.pl, S[i].q.pl]));
    const bars = (f) => `<div class="ylr-bars">${idx.map((i) => { const [a, b] = [f(S[i].p), f(S[i].q)]; return `<button data-a="yrSel" data-v="${i}" class="${i === (sel ?? D.matches.length - 1) ? 'on' : ''}"><span class="w"><span class="p">${a.t}<i style="height:${a.h * 0.82}%"></i></span><span class="q">${b.t}<i style="height:${b.h * 0.82}%"></i></span></span>${dayOf(D.matches[i].kickoff)}<small class="o">${esc(D.matches[i].opponent)}</small></button>`; }).join('')}</div>`;
    const LG = '<div class="ylr-lg"><span><i class="ylr-dot p"></i>הניחוש הצהוב</span><span><i class="ylr-dot q"></i>חידון המכביסטים</span></div>';
    const avg = (k) => (done.length ? Math.round(done.reduce((s, i) => { const x = stat(D, i)[k]; return s + pc(x.cp, x.reg); }, 0) / done.length) : null);
    // עקביות: ב-12 המחזורים האחרונים שהסתיימו, מי שהיה רשום ל-2 לפחות
    const last = done.slice(-12), B = { p: [0, 0, 0, 0], q: [0, 0, 0, 0] }; let base = 0;
    for (const u of D.users) {
      let counted = false;
      for (const k of ['p', 'q']) {
        const e = last.filter((i) => el(u[k][i])), n = e.length, h = e.filter((i) => did(u[k][i])).length;
        if (n < 2) continue; counted = true;
        B[k][h === n ? 0 : h * 2 >= n ? 1 : h > 0 ? 2 : 3]++;
      }
      if (counted) base++;
    }
    const two = (a, b) => `<span class="ylr-two"><b>${a}</b> <i class="ylr-dot p"></i> <b>${b}</b> <i class="ylr-dot q"></i></span>`;
    const cons = base ? ['שיחקו בכל המחזורים', 'שיחקו ברוב המחזורים', 'שיחקו בפחות מחצי', 'נרשמו ולא שיחקו אף פעם'].map((t, j) => `<div class="pz-r"><span>${t}</span>${two(B.p[j], B.q[j])}</div>`).join('') + `<div class="pz-note">${base} אוהדים שהיו רשומים ל-2 מחזורים לפחות, ב-${last.length} המחזורים האחרונים שהסתיימו.</div>`
      : '<div class="pz-note">יתמלא אחרי ששני מחזורים יסתיימו.</div>';
    const i = sel ?? D.matches.length - 1, mp = moves(D, i, 'p'), mq = moves(D, i, 'q');
    const mv = i > 0 ? [['kept', 'שיחקו בשני המחזורים'], ['gone', 'שיחקו בקודם ולא בזה (נעלמו)'], ['back', 'לא שיחקו בקודם ושיחקו בזה (חזרו)']]
      .map(([k, t]) => `<div class="pz-r"><span>${t}</span><span class="ylr-two"><button class="ylr-n" data-a="yd" data-k="mv" data-v="p.${k}.${i}"><b>${mp[k].length}</b> <i class="ylr-dot p"></i></button><button class="ylr-n" data-a="yd" data-k="mv" data-v="q.${k}.${i}"><b>${mq[k].length}</b> <i class="ylr-dot q"></i></button></span></div>`).join('')
      + `<div class="pz-note">נגד ${esc(D.matches[i].opponent)} מול נגד ${esc(D.matches[i - 1].opponent)}. לוחצים על מספר כדי לראות מי.${ended(D, i) ? '' : ' המחזור עוד פתוח – חלק מ"נעלמו" עוד יכולים לשחק.'}</div>`
      : '<div class="pz-note">יתמלא מהמחזור השני.</div>';
    return `<div class="ylr-g2"><div class="pz-card"><div class="pz-h">כמה שיחקו בכל מחזור <small>${idx.length > 1 ? `${idx.length} המחזורים האחרונים · ` : ''}לוחצים כדי לפתוח</small></div>${LG}${bars((x) => ({ t: x.pl, h: Math.round((x.pl / mx) * 100) }))}</div>
      <div class="pz-card"><div class="pz-h">כמה השלימו מתוך הרשומים <small>באחוזים, מחזור מול מחזור</small></div>${LG}${bars((x) => { const v = pc(x.cp, x.reg); return { t: v + '%', h: Math.round(v) }; })}
        ${done.length ? `<div class="pz-note">ממוצע המחזורים שהסתיימו: הניחוש ${avg('p')}% · החידון ${avg('q')}%.</div>` : ''}</div>
      </div><div class="ylr-g2"><div class="pz-card"><div class="pz-h">כמה אוהדים עקביים <small>שיחקו בכמה מהמחזורים</small></div>${cons}</div>
      <div class="pz-card"><div class="pz-h">חזרו או נעלמו <small>${esc(D.matches[i].opponent)} מול המחזור הקודם</small></div>${mv}</div></div>`;
  }

  return {
    view(D) {
      if (!D.matches.length) return '';
      if (sel != null && sel >= D.matches.length) sel = null;
      return `<div class="pz-seg" style="margin-bottom:10px"><button data-a="yrMode" data-v="round" class="${mode === 'round' ? 'on' : ''}" aria-pressed="${mode === 'round'}">לפי מחזור</button><button data-a="yrMode" data-v="trend" class="${mode === 'trend' ? 'on' : ''}" aria-pressed="${mode === 'trend'}">3 חודשים ויותר</button></div>${mode === 'round' ? round(D) : trend(D)}`;
    },
    // רשימת "חזרו / נעלמו": v = 'p.gone.5'
    moved(D, v) { const [k, kind, i] = v.split('.'); return { title: `${k === 'p' ? 'הניחוש הצהוב' : 'חידון המכביסטים'} – ${{ kept: 'שיחקו בשני המחזורים', gone: 'נעלמו', back: 'חזרו' }[kind]}`, uids: moves(D, +i, k)[kind] || [], m: D.matches[+i] }; },
    click: { yrSel: (x, draw) => { sel = +x.v; mode = 'round'; draw(); }, yrMode: (x, draw) => { mode = x.v; draw(); } },
    reset: () => { sel = null; mode = 'round'; },
  };
}
