// §941 מילוי תוצאה מ-365Scores: node tests/quiz/scores365.mjs (בלי רשת, נתונים מדומים במבנה האמיתי)
import { parseGame } from '../../predictions/src/admin/scores365.mjs';
let bad = 0; const ok = (n, x, d) => { if (!x) bad++; console.log(x ? '  ✓' : '  ✗', n, x ? '' : JSON.stringify(d)); };
const N = ['מוחמד עלי קמארה', "ג'יימס טברנייר", 'דור פרץ', 'אושר דוידה', 'איתמר נוי', 'נועם שוורץ', 'נועם בן הרוש'], info = () => null;
const M = ['', 'מוחמד עלי קאמארה', "ג'יימס טאברנייר", 'דור פרץ', 'אושר דוידה', 'איתמר נוי', 'נועם כהן', 'יריב'].map((name, id) => ({ id, name }));
const st = (id, h, a) => ({ id, homeCompetitorScore: h, awayCompetitorScore: a }), ev = (t, time, playerId, x = {}) => ({ competitorId: 566, stageId: time <= 45 ? 7 : 9, gameTime: time, addedTime: 0, playerId, eventType: { id: t, subTypeId: x.sub ?? 1 }, ...(x.by ? { extraPlayers: [x.by] } : {}), ...x.o });
const G = (o) => ({ homeCompetitor: { id: 1, name: 'יריבה' }, awayCompetitor: { id: 566, name: 'מכבי' }, members: M, stages: [st(7, 1, 0), st(9, 1, 3)], events: [], ...o });
const a = parseGame(G({ events: [ev(1000, 60, 4, { by: 3 }), ev(1000, 60, 5, { by: 2 }), ev(1, 50, 1, { by: 2 }), ev(1, 70, 4), ev(1, 80, 7, { sub: 2 }), ev(11, 85, 3), ev(1, 100, 3, { o: { stageId: 11 } })] }), N, info);
ok('חוץ: מכבי 3, יריבה 1, מחצית 0-1', a.m === 3 && a.o === 1 && a.hm === 0 && a.ho === 1, a);
ok('כתיב אחר זוהה, שער עצמי, ובלי שער פסול או הארכה', a.scorers.join() === 'מוחמד עלי קמארה,אושר דוידה,OG', a.scorers);
ok('מבשל וחילוף כפול', a.ast.join() === "ג'יימס טברנייר" && a.subs.join() === 'אושר דוידה,איתמר נוי' && a.subScored === true && !a.miss.length, a);
const b = parseGame(G({ events: [ev(1, 50, 6), ev(1, 51, 3), ev(1, 52, 3), ev(1000, 46, 5)] }), N, info);
ok('שם פרטי זהה בלבד לא מנוחש', b.miss.length === 1 && b.miss[0].name === 'נועם כהן' && b.scorers.length === 2, b);
const c = parseGame(G({ stages: [st(7, -1, -1), st(9, 0, 1)] }), N, info);
ok('בלי פרטים: מחצית חוסמת, שום ניחוש', c.miss[0].role === 'מחצית' && c.subScored === null && !c.noAst && c.scorers.length === 0, c);
const y = (t, id, x) => ev(2, t, id, x), d = parseGame(G({ events: [y(20, 3), y(30, 3), y(44, 99, { o: { competitorId: 1 } }), y(80, 4), y(105, 5, { o: { stageId: 11 } })] }), N, info);
ok('§954 צהובים: כמה לכל קבוצה ומי ממכבי, בלי ההארכה ובלי צהוב שני', d.ym === 2 && d.yo === 1 && d.booked.join() === 'דור פרץ,אושר דוידה', d);
let e = ''; try { parseGame(G({ stages: [st(9, -1, -1)] }), N, info); } catch (x) { e = x.message; } ok('אין תוצאה - הודעה', /תוצאת סיום/.test(e), e);
console.log(bad ? `${bad} נכשלו` : 'הכול עבר'); process.exit(bad ? 1 : 0);
