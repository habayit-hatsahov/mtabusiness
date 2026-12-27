// §914 מסך "לפי מחזור" במרכז הנתונים - החישובים מתוך שורות ylPeople (בלי אמולטור). הרצה: node tests/quiz/rounds914.mjs
import { createYlRounds, groupOf } from '../../predictions/src/admin/admin-yl-rounds.mjs';
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '  →  ' + JSON.stringify(x).slice(0, 300)); } };
const esc = (s) => String(s), dayOf = (x) => x.slice(5, 10), go = (k, v, h) => `<a data-k="${k}">${h}</a>`;
// 3 משחקים, האחרון פתוח. A: הכל · B: ניחוש מלא תמיד, חידון רק במשחק 2 · C: נרשם במשחק 2, חלקי בניחוש, לא בחידון · D: שיחק ב-1, נעלם ב-2, חזר ב-3
const D = { now: '2026-12-20T00:00:00Z', matches: [
  { id: 'm1', opponent: 'א', kickoff: '2026-12-01T18:00:00Z' }, { id: 'm2', opponent: 'ב', kickoff: '2026-12-10T18:00:00Z' }, { id: 'm3', opponent: 'ג', kickoff: '2026-12-21T18:00:00Z' }],
  users: [{ uid: 'A', p: '222', q: '222' }, { uid: 'B', p: '222', q: '020' }, { uid: 'C', p: '-10', q: 'xxx' }, { uid: 'D', p: '202', q: '201' }] };
const r0 = createYlRounds({ esc, dayOf, go }), r = { ...r0, view: (d, g) => r0.view(d, g) + r0.after(d) };
const h3 = r.view(D);
ok('ברירת מחדל: המחזור הקרוב (ג), פתוח', h3.includes('מכבי נגד ג') && h3.includes('פתוח'), h3.slice(0, 200));
const txt = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok('ניחוש בג: 3 השלימו, 0 באמצע, 1 לא נכנס = 4', /הניחוש הצהוב 4 אוהדים שיחקו 3, השלימו 3 השלימו .*?3 התחילו ולא סיימו 0 לא נכנסו 1/.test(txt(h3)), txt(h3).slice(0, 700));
ok('חידון בג: 1 + 1 + 1 = 3 (C לא רשום)', /חידון המכביסטים 3 אוהדים שיחקו 2, השלימו 1 השלימו .*?1 התחילו ולא סיימו 1 לא נכנסו 1/.test(txt(h3)), txt(h3).slice(0, 700));
const g3 = r0.counts(D);
ok('§937 הקבוצות בג: סיימו 1, חסר 2, לא התחילו 1 = 4', JSON.stringify([g3.done, g3.part, g3.none, g3.all]) === '[1,2,1,4]', g3);
ok('§937 מה חסר מתחבר לקבוצה', g3.missP + g3.missQ + g3.missB === g3.part && g3.missQ === 2, g3);
ok('§937 כל אוהד בקבוצה אחת, והמספר בכרטיס = השמות ברשימה', ['done', 'part', 'none'].every((k) => D.users.filter((u) => groupOf(u, 2) === k).length === g3[k]));
ok('§937 מי שעוד לא הצטרף במחזור לא נספר', groupOf(D.users[2], 0) === null && groupOf(D.users[2], 1) === 'part');
ok('§1048 בג: 3 שיחקו מתוך 4, סיימו לשחק 1', txt(h3).includes('3 שיחקו מתוך 4 רשומים (75%)') && txt(h3).includes('סיימו לשחק 1 25% מהליגה'), txt(h3).slice(0, 400));
ok('יש השוואה מול ב', h3.includes('מול המחזור הקודם (נגד ב)'));
r.click.yrSel({ v: '0' }, () => {}); const h1 = r.view(D);
ok('מחזור ראשון: בלי ▲▼', !/▲|▼/.test(h1) && !h1.includes('מול המחזור הקודם'));
r.click.yrSel({ v: '1' }, () => {}); r.click.yrMode({ v: 'trend' }, () => {}); const t = r.view(D);
const mvB = r.moved(D, 'q.back.1'), mvG = r.moved(D, 'p.gone.1'), mvK = r.moved(D, 'p.kept.1');
ok('חידון, ב מול א: B חזר', JSON.stringify(mvB.uids) === '["B"]', mvB.uids);
ok('ניחוש, ב מול א: D נעלם', JSON.stringify(mvG.uids) === '["D"]', mvG.uids);
ok('ניחוש, ב מול א: A ו-B המשיכו (C לא היה רשום ב-א)', JSON.stringify(mvK.uids) === '["A","B"]', mvK.uids);
ok('עקביות: 4 אוהדים עם 2 מחזורים שהסתיימו לפחות... (A,B,D; C רק 1)', t.includes('3 אוהדים שהיו רשומים ל-2 מחזורים לפחות'), t.match(/\d+ אוהדים שהיו.{0,60}/)?.[0]);
const mvL = [r.moved(D, 'l.back.1').uids, r.moved(D, 'l.gone.1').uids, r.moved(D, 'l.kept.1').uids];
ok('§1048 כל הליגה, ב מול א: A ו-B המשיכו, D נעלם, אף אחד לא חזר', JSON.stringify(mvL) === '[[],["D"],["A","B"]]', mvL);
ok('§1048 מחזור בלי חידון: ניחוש מלא = סיים לשחק', groupOf({ p: '2', q: 'x' }, 0, { pred: 'published', quiz: null }) === 'done' && groupOf({ p: '2', q: '0' }, 0, { pred: 'published', quiz: 'published' }) === 'part');
ok('3 עמודות בכל אחד מ-5 הגרפים', (t.match(/data-a="yrSel"/g) || []).length === 15, (t.match(/data-a="yrSel"/g) || []).length);
// §915 משוב במסך המחזור
D.fb = { m3: { q: [{ uid: 'A', s: 5, t: 'מעולה', at: '2026-12-20T10:00:00Z' }, { uid: 'B', s: 2, t: '', at: '2026-12-20T11:00:00Z' }], p: [{ uid: 'A', s: 4, t: 'טוב', at: '2026-12-20T09:00:00Z' }] }, m2: { q: [{ uid: 'A', s: 3, t: '', at: '2026-12-11T10:00:00Z' }] } };
D.qq = { m2: [{ text: 'שאלה ראשונה', pct: 82 }, { text: 'שאלה שבוטלה', pct: null, voided: true }] };
r.reset(); const f3 = r.view(D);
ok('משוב: ממוצע החידון 3.5 ▲ +0.5 מול ב', f3.includes('3.5 ★') && f3.includes('+0.5'), f3.match(/דירוג ממוצע.{0,200}/)?.[0]);
ok('משוב: נתנו משוב בחידון 2 מתוך מי שסיים (A, B סיימו בג? B לא) ', /נתנו משוב<\/span><b>2<\/b>/.test(f3));
ok('ניחוש: הוצג רק למי שזה המחזור הראשון/כל שלישי שלו', /ממי שהוצג לו/.test(f3));
ok('תגובות כתובות בלבד ברשימה (2), החדשה ראשונה', (f3.match(/class="ylr-cm"/g) || []).length === 2 && f3.indexOf('מעולה') < f3.indexOf('>טוב<'));
r.click.yrFb({ v: 'low' }, () => {}); const lo = r.view(D);
ok('סינון 1–2 כוכבים: אין תגובה כתובה', !lo.includes('class="ylr-cm"') && lo.includes('עוד אין תגובות'));
ok('אחוז הצלחה: במחזור שלא פורסם - הודעה', f3.includes('יוצג אחרי פרסום'));
r.click.yrSel({ v: '1' }, () => {}); const f2 = r.view(D);
ok('אחוז הצלחה בכל שאלה + שאלה שבוטלה', f2.includes('82%') && f2.includes('בוטלה'));
r.click.yrMode({ v: 'trend' }, () => {}); ok('מגמה: גרף דירוג ממוצע', r.view(D).includes('דירוג ממוצע במשוב'));
console.log(`\n${pass} עברו, ${fail} נכשלו`); process.exit(fail ? 1 : 0);
