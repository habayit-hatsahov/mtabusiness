// §1049 "נתונים" > "מדידה": מחזור מול מחזור, אחרי הנעילה בלבד. הנתונים: rounds (ylRounds + תוצאות התזכורת).
// מוצג רק מה שנמדד. אין נתון (למשל זמן מילוי לפני §1049) = כתוב "לא נמדד", לא אפס.
import { splitRows, doneLabel, BOTH_NOTE } from './admin-yl-split.mjs';
const X = (n) => ({ played: n.played, done: n.both, guessFull: n.guessFull, quizDone: n.quizDone, hasP: true, hasQ: n.hasQuiz !== false });
import { gameOf } from '../engine/derby.mjs';
import { GN } from './admin-yl-push.mjs';
export function createMeasure({ esc, dayOf, qLabel }) {
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0), no = '<span class="pz-note">לא נמדד</span>';
  const mmss = (s) => (s < 60 ? `${Math.round(s)} שניות` : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')} דקות`);
  const bar = (t, n, of, sub = '') => `<div class="pzc-m"><div class="pzd-l"><span>${t}${sub ? `<br><span class="pz-note">${sub}</span>` : ''}</span><b>${n} <span class="pz-note">${pc(n, of)}%</span></b></div><div class="pz-bar"><i style="width:${pc(n, of)}%"></i></div></div>`;
  const few = (r) => (r[1] < 20 ? ' <span class="pz-note">(מעט אוהדים, לא להסיק)</span>' : '');
  function round(r) {
    const n = r.n; if (!n) return `<div class="pz-card"><div class="pz-h">${esc(gameOf(r.opponent))}</div><div class="pz-note">הסיכום עוד לא מוכן. הוא נבנה כמה דקות אחרי הנעילה.</div></div>`;
    const ret = r.ret, row = (t, x) => (!x[1] ? `<div class="pz-r"><span>${t}</span><span class="pz-note">לא היו כאלה</span></div>` : `<div class="pz-r"><span>${t}${few(x)}</span><b>${x[0]} מתוך ${x[1]} (${pc(x[0], x[1])}%)</b></div>`), blanks = Object.entries(r.blank || {}).sort((a, b) => b[1] - a[1]), stops = Object.entries(r.stop || {});
    const P = r.push && Object.entries(r.push), T = (k) => P.reduce((a, [, x]) => a + x[k], 0);
    return `<div class="pz-card"><div class="pz-h"><span>${esc(gameOf(r.opponent))}</span><small>${dayOf(r.lockAt)}</small></div>
      <div class="pz-k"><div><b>${n.played}</b><span>שיחקו (${pc(n.played, n.eligible)}% מהרשומים)</span></div><div><b>${n.both}</b><span>${doneLabel(X(n))} (${pc(n.both, n.played)}% ממי ששיחק)</span></div><div><b>${ret ? `${pc(...ret.all)}%` : '-'}</b><span>${ret ? 'חזרו מהמחזור הקודם' : 'מחזור ראשון'}</span></div></div>
      ${splitRows(X(n))}<div class="pz-l" style="margin-top:14px">כל אתגר בנפרד, מתוך ${n.eligible} רשומים${n.hasQuiz === false ? '' : `. <span class="pz-note">${BOTH_NOTE}</span>`}</div>${bar('התחילו ניחוש', n.guess, n.eligible)}${bar('השלימו ניחוש', n.guessFull, n.guess, 'מתוך מי שהתחילו')}${n.hasQuiz === false ? '<div class="pz-note">לא היה חידון במחזור הזה.</div>' : bar('התחילו חידון', n.quiz, n.eligible) + bar('סיימו חידון', n.quizDone, n.quiz, 'מתוך מי שהתחילו')}
      <div class="pz-r"><span>לא הושלם עד הנעילה</span><b>ניחוש ${n.guess - n.guessFull}, חידון ${n.quiz - n.quizDone}</b></div>
      ${blanks.length ? `<div class="pz-r"><span>מה נשאר ריק בניחוש<br><span class="pz-note">סדר המילוי לא נמדד, רק מה נשאר ריק</span></span><span>${blanks.map(([k, v]) => `${esc(qLabel[k] || k)} ${v}`).join(', ')}</span></div>` : ''}
      ${stops.length ? `<div class="pz-r"><span>באיזו שאלה נעצרו בחידון</span><span>${stops.map(([k, v]) => `שאלה ${k}: ${v}`).join(', ')}</span></div>` : ''}
      <div class="pz-r"><span>זמן אמצעי למילוי ניחוש</span><b>${r.time?.guess != null ? mmss(r.time.guess) : no}</b></div><div class="pz-r"><span>זמן אמצעי לחידון</span><b>${r.time?.quiz != null ? mmss(r.time.quiz) : no}</b></div>
      <div class="pz-r"><span>ראו את הליגה (עם או בלי לשחק)</span><b>${r.views ? r.views.fans : no}</b></div>
      ${ret ? `<div class="pz-l" style="margin-top:14px">מי חזר מהמחזור הקודם</div>${row('סיימו לשחק', ret.both)}${row('שיחקו ולא סיימו הכול', ret.part)}${row('בליגת חברים עם עוד אוהדים', ret.shared)}${row('לא בליגת חברים כזאת', ret.solo)}` : ''}
      ${P?.length ? `<div class="pz-l" style="margin-top:14px">תזכורת אוטומטית</div><table class="pzp-t"><thead><tr><th>קבוצה</th><th>קיבלו</th><th>פתחו</th><th>השלימו אחרי</th><th>מהן דרך ההתראה</th></tr></thead><tbody>${P.map(([k, x]) => `<tr><td>${GN[k]?.[0] || esc(k)}</td><td>${x.sent}</td><td>${x.opened}</td><td>${x.goal}</td><td>${x.direct}</td></tr>`).join('')}<tr><td><b>סך הכול</b></td>${['sent', 'opened', 'goal', 'direct'].map((k) => `<td><b>${T(k)}</b></td>`).join('')}</tr></tbody></table><div class="pz-note" style="margin-top:6px">"השלימו אחרי" = השלימו אתגר אחרי שקיבלו, לא בהכרח בגלל התזכורת. "דרך ההתראה" = פתחו אותה והשלימו.</div>` : ''}</div>`;
  }
  return { view: (d) => `<div class="pz-note" style="margin:0 2px 10px">כל מחזור נספר פעם אחת, אחרי שהניחוש ננעל. שיחקו: התחילו לפחות אתגר אחד. סיימו לשחק: השלימו את כל האתגרים של המחזור. בלי מנהלים.</div>${d.rounds.map(round).join('') || '<div class="pz-card pz-note">עוד לא ננעל אף מחזור.</div>'}` };
}
