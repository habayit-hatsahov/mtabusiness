// §1051 (רמי: "126 סיימו אבל למטה 133 בניחוש ו-138 בחידון, זה לא מסתדר"): פילוח שבו כל אוהד נספר פעם אחת, והסכום = "שיחקו".
// "השלימו ניחוש" ו"סיימו חידון" לבד חופפים (מי שסיים את שניהם נמצא בשניהם), ולכן לא מוצגים ככה מתחת ל"סיימו".
export function split({ played, done, guessFull, quizDone, hasP = true, hasQ = true }) {
  const two = hasP && hasQ, p = two ? guessFull - done : 0, q = two ? quizDone - done : 0;
  return { two, done, p, q, mid: played - done - p - q };
}
export const doneLabel = (x) => (x.hasP !== false && x.hasQ !== false ? 'סיימו את שני האתגרים' : 'סיימו לשחק');
const parts = (s) => (s.two ? [['סיימו רק את הניחוש', s.p], ['סיימו רק את החידון', s.q], ['התחילו ולא סיימו אף אתגר', s.mid]] : [['התחילו ולא סיימו', s.mid]]);
// שורות, לכרטיס של משחק אחד
export const splitRows = (x) => { const s = split(x); return `<div class="pz-r"><span>${doneLabel(x)}</span><b>${s.done}</b></div>${parts(s).map(([t, n]) => `<div class="pz-r"><span>${t}</span><b>${n}</b></div>`).join('')}<div class="pz-r"><span><b>סך הכול שיחקו</b></span><b>${x.played}</b></div>`; };
// שורה קצרה, לרשימות
export const splitLine = (x) => { const s = split(x); return s.two ? `רק ניחוש: ${s.p} · רק חידון: ${s.q} · לא סיימו אף אתגר: ${s.mid}` : `התחילו ולא סיימו: ${s.mid}`; };
export const BOTH_NOTE = 'מי שסיים את שניהם נספר כאן פעמיים, פעם בכל אתגר.';
