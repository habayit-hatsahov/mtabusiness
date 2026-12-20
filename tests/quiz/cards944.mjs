// §944 כרטיסים ב-0:0 + תוספת זמן + שיתוף: node tests/quiz/cards944.mjs (בלי רשת)
import { evaluate, finalize, computeCrowd, scoreMatchAll, validateResult, isBonusNum, QUESTION_ORDER } from '../../predictions/src/engine/scoring.mjs';
import { createMatch, transition, enterResult } from '../../predictions/src/engine/pipeline.mjs';
import { toPredDoc, answeredCount } from '../../predictions/src/client/pred-client.mjs';
import { shareText, fresh } from '../../predictions/src/admin/quiz-text.mjs';
let bad = 0; const ok = (n, x, d = '') => { if (!x) bad++; console.log(x ? '  ✓' : '  ✗', n, x ? '' : JSON.stringify(d)); }, thr = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
const C = { cards: true }, R0 = { m: 0, o: 0, ht: { m: 0, o: 0 }, scorers: [], assists: [], firstSubs: ['A'], subScored: false, yc: { m: 2, o: 3 }, rc: { m: 0, o: 1 } };
const tot = (p, r, m) => { const e = evaluate(toPredDoc(p), r, m); return finalize(e, computeCrowd([e])).total; };
const full = { m: 0, o: 0, sub1: 'A', yc: 'o', rc: 'o' };
ok('הסדר הישן לא זז (ביטים ב-predEntries)', QUESTION_ORDER.slice(0, 9).join() === 'dir,exact,scorers,ht,cs,ast,sub1,subsc,bonusQ' && QUESTION_ORDER.slice(9).join() === 'yc,rc');
ok('0:0 מושלם = 100', tot(full, R0, C) === 100, tot(full, R0, C));
ok('0:0 בלי תוספות = 77 (7.7 כמו בהסבר)', tot({ m: 0, o: 0 }, R0, C) === 77);
ok('צהובים: טעות = 0 (בלי חצי)', tot({ ...full, yc: 'd' }, R0, C) === 92 && tot({ ...full, yc: 'm' }, R0, C) === 92);
ok('אדום: טעות = 0', tot({ ...full, rc: 'n' }, R0, C) === 93);
const R3 = { ...R0, yc: { m: 2, o: 2 }, rc: { m: 1, o: 2, first: 'm' } };
ok('שתיהן קיבלו אדום: נקבע לפי first; שוויון בצהובים', tot({ ...full, yc: 'd', rc: 'm' }, R3, C) === 100 && tot({ ...full, yc: 'd', rc: 'o' }, R3, C) === 93);
ok('שתיהן קיבלו אדום בלי first - התוצאה נחסמת', /ראשון אדום/.test(thr(() => validateResult({ ...R3, rc: { m: 1, o: 1 } }, C))) && !thr(() => validateResult(R3, C)));
ok('מסמך במבנה הישן (מספרים) לא נשמר', !('yc' in toPredDoc({ m: 0, o: 0, yc: { m: 1, o: 1 } })) && toPredDoc(full).yc === 'o');
ok('משחק פתוח בלי cards: 0:0 כמו קודם, 100', tot({ m: 0, o: 0, sub1: 'A' }, { ...R0, yc: undefined, rc: undefined }, {}) === 100);
const R2 = { m: 2, o: 1, ht: { m: 1, o: 0 }, scorers: ['A', 'B'], assists: ['B'], firstSubs: ['D'], subScored: false, yc: { m: 1, o: 1 }, rc: { m: 0, o: 0 } };
const p2 = { m: 2, o: 1, ht: { m: 1, o: 0 }, scorers: ['A', 'B'], ast: 'B', sub1: 'D', subsc: 'N' };
ok('ניחוש אחר: כרטיסים לא נספרים ולא משנים, 100', tot(p2, R2, C) === 100 && !evaluate(toPredDoc(p2), R2, C).yc && tot(p2, R2, {}) === 100);
ok('ניחש 0:0 ונגמר 2:1: רק הכרטיסים', tot({ m: 0, o: 0, yc: 'd', rc: 'n' }, R2, C) === 15, tot({ m: 0, o: 0, yc: 'd', rc: 'n' }, R2, C));
ok('0:1 נשאר כמו קודם', !evaluate(toPredDoc({ m: 0, o: 1 }), R2, C).yc && !!evaluate(toPredDoc({ m: 0, o: 1 }), R2, C).ast);
ok('שינוי מ-0:0 ל-1:0 מוחק כרטיסים מהמסמך', !('yc' in toPredDoc({ ...full, m: 1 })));
ok('ביטול שאלת צהובים', tot(full, R0, { cards: true, voided: ['yc'] }) === 92);
ok('הגדרות ניקוד ישנות בלי yc/rc', finalize(evaluate(toPredDoc(full), R0, C, { points: { dir: 10, exact: 25, scorers: 25, ht: 10, cs: 7, ast: 8, sub1: 8, subsc: 7, bonusQ: 10 }, tiers: [], minAnswers: 30 }), {}, { tiers: [], minAnswers: 30 }).total === 100);
ok('תוצאה בלי כרטיסים נחסמת רק במשחק חדש', /צהובים/.test(thr(() => validateResult({ ...R0, yc: undefined }, C))) && !thr(() => validateResult({ ...R0, yc: undefined, rc: undefined })));
const n = (x, m) => answeredCount(toPredDoc(x), m);
ok('"השלים": 0:0 צריך גם כרטיסים', n({ m: 0, o: 0, sub1: 'A' }, C) === 6 && n(full, C) === 8 && n({ m: 0, o: 0, sub1: 'A' }, {}) === 8 && n(p2, C) === 8);
// תוספת זמן
ok('1 עד 30 בלבד', ['1', '30'].every((v) => isBonusNum('added', v)) && ['0', '31', '05', '1.5', 'NONE', '-1'].every((v) => !isBonusNum('added', v)) && isBonusNum('minute', '90') && !isBonusNum('minute', '91'));
const B = { bonusQ: { text: 'x', kind: 'added', options: [] } }, b = (a, r) => evaluate({ bonusQ: a }, { ...R2, bonusQ: r }, B).bonusQ.got;
ok('בול 10, הפרש 2 = 5, הפרש 3 = 0, לא קרה = 0', b('7', '7') === 10 && b('9', '7') === 5 && b('10', '7') === 0 && b('7', 'NONE') === 0);
const Bm = { bonusQ: { text: 'x', kind: 'minute', options: [] } };
ok('שאלת דקה כמו קודם (5)', evaluate({ bonusQ: '12' }, { ...R2, bonusQ: '7' }, Bm).bonusQ.got === 5 && evaluate({ bonusQ: '13' }, { ...R2, bonusQ: '7' }, Bm).bonusQ.got === 0);
// מחזור חיים
const now = '2026-12-22T10:00:00Z', squad = ['A', 'B', 'D', ...'EFGHIJKL'], { match } = createMatch({ id: 'x', seasonId: 's', opponent: 'הפועל תל אביב', competition: 'גביע', kickoff: '2026-12-27T18:00:00Z', home: false, stadium: 'בלומפילד', squad, bonusQ: B.bonusQ, by: 'me', now });
const op = transition(match, 'open', { by: 'me', now }).match; ok('הדגל נדלק רק בפתיחה', !match.cards && op.cards === true);
const en = (r) => thr(() => enterResult(op, r, { by: 'me', now: '2026-12-27T20:00:00Z' }));
ok('הזנת תוצאה', !en({ ...R2, bonusQ: '7' }) && /הבונוס/.test(en({ ...R2, bonusQ: '31' })) && /אדומים/.test(en({ ...R2, rc: null, bonusQ: '7' })));
ok('הרצה מלאה', scoreMatchAll({ u: toPredDoc(full), v: toPredDoc(p2) }, R0, C).scores.u.total >= 100);
// שיתוף
const q = fresh(); Object.assign(q[0], { text: 'מי?', opts: ['א1', 'ב1', 'ג1', 'ד1'], ans: 1, source: 'https://x.y/z' }); Object.assign(q[2], { text: 'מי אני?', clues: ['r1', 'r2', 'r3'], accept: 'ניר קלינגר, קלינגר' });
const a = shareText(q, { opponent: 'הפועל' }), z = shareText(q, { opponent: 'הפועל' }, { ans: true });
ok('שיתוף בלי תשובות לא מגלה', /אמריקאית/.test(a) && /רמז 3: r3/.test(a) && !/תשובה:|קלינגר|https/.test(a)); ok('שיתוף עם תשובות', /תשובה: ב1/.test(z) && /תשובה: ניר קלינגר/.test(z) && /https:\/\/x/.test(z));
ok('שאלה אחת', !/שאלה 1/.test(shareText(q, { opponent: 'ה' }, { only: 2 })));
console.log(bad ? `נכשלו ${bad}` : 'הכול עבר'); process.exit(bad ? 1 : 0);
