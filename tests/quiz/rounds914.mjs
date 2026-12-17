// §914 מסך "לפי מחזור" במרכז הנתונים - החישובים מתוך שורות ylPeople (בלי אמולטור). הרצה: node tests/quiz/rounds914.mjs
import { createYlRounds } from '../../predictions/src/admin/admin-yl-rounds.mjs';
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + JSON.stringify(x).slice(0, 300)); } };
const esc = (s) => String(s), dayOf = (x) => x.slice(5, 10), go = (k, v, h) => `<a data-k="${k}">${h}</a>`;
// 3 משחקים, האחרון פתוח. A: הכל · B: ניחוש מלא תמיד, חידון רק במשחק 2 · C: נרשם במשחק 2, חלקי בניחוש, לא בחידון · D: שיחק ב-1, נעלם ב-2, חזר ב-3
const D = { now: '2026-12-20T00:00:00Z', matches: [
  { id: 'm1', opponent: 'א', kickoff: '2026-12-01T18:00:00Z' }, { id: 'm2', opponent: 'ב', kickoff: '2026-12-10T18:00:00Z' }, { id: 'm3', opponent: 'ג', kickoff: '2026-12-21T18:00:00Z' }],
  users: [{ uid: 'A', p: '222', q: '222' }, { uid: 'B', p: '222', q: '020' }, { uid: 'C', p: '-10', q: 'xxx' }, { uid: 'D', p: '202', q: '201' }] };
const r = createYlRounds({ esc, dayOf, go });
const h3 = r.view(D);
ok('ברירת מחדל: המחזור הקרוב (ג), פתוח', h3.includes('מכבי נגד ג') && h3.includes('פתוח'), h3.slice(0, 200));
ok('ניחוש במחזור ג: 4 רשומים, 3 שיחקו (A,B,D)', /רשומים<\/span><b>4<\/b>/.test(h3) && /שיחקו<\/span><b>3<\/b>/.test(h3));
ok('השלימו את שניהם בג: 1 (A)', /<b>1<\/b> <span[^>]*>· 25% מהליגה/.test(h3), h3.match(/ylr-both.{0,200}/)?.[0]);
ok('יש השוואה מול ב', h3.includes('מול המחזור הקודם (נגד ב)'));
r.click.yrSel({ v: '0' }, () => {}); const h1 = r.view(D);
ok('מחזור ראשון: בלי ▲▼', !/▲|▼/.test(h1) && h1.includes('זה המחזור הראשון'));
r.click.yrSel({ v: '1' }, () => {}); r.click.yrMode({ v: 'trend' }, () => {}); const t = r.view(D);
const mvB = r.moved(D, 'q.back.1'), mvG = r.moved(D, 'p.gone.1'), mvK = r.moved(D, 'p.kept.1');
ok('חידון, ב מול א: B חזר', JSON.stringify(mvB.uids) === '["B"]', mvB.uids);
ok('ניחוש, ב מול א: D נעלם', JSON.stringify(mvG.uids) === '["D"]', mvG.uids);
ok('ניחוש, ב מול א: A ו-B המשיכו (C לא היה רשום ב-א)', JSON.stringify(mvK.uids) === '["A","B"]', mvK.uids);
ok('עקביות: 4 אוהדים עם 2 מחזורים שהסתיימו לפחות... (A,B,D; C רק 1)', t.includes('3 אוהדים שהיו רשומים ל-2 מחזורים לפחות'), t.match(/\d+ אוהדים שהיו.{0,60}/)?.[0]);
ok('3 עמודות בגרף', (t.match(/data-a="yrSel"/g) || []).length === 6);
console.log(`\n${pass} עברו, ${fail} נכשלו`); process.exit(fail ? 1 : 0);
