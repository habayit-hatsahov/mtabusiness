// §943 הכנת חידון מהניהול + לוח המשחקים: node tests/quiz/quizedit943.mjs (בלי רשת)
import { readFileSync } from 'node:fs';
import { parseText, check, toEngine, fromEngine, fresh, brief } from '../../predictions/src/admin/quiz-text.mjs';
import { parseFixtures, compare } from '../../predictions/src/admin/fixtures365.mjs';
import { validateQuestions, isCorrect, publicQuestion } from '../../predictions/src/quiz/engine.mjs';
let bad = 0; const ok = (n, x, d) => { if (!x) bad++; console.log(x ? '  ✓' : '  ✗', n, x ? '' : JSON.stringify(d)); }, thr = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
const TXT = `**מספר:** 1
**רמה:** 1
**סוג:** בחירה
**שאלה:** מי כבש את שער הניצחון?
**תשובות לבחירה:** א. עומר אצילי ב. יונתן כהן ג. איתי שכטר ד. אבי ריקן
**התשובה הנכונה:** ב. יונתן כהן
**הסבר:** ★ הרגע שכולם זוכרים
- עובדה אחת
- עובדה שנייה
**מקור:** [אתר מכבי](https://www.maccabi-tlv.co.il/2020/01/x/)

---
מספר: 2
סוג: תוצאה
שאלה: באיזו תוצאה ניצחה מכבי?
התשובה הנכונה: 6:0 למכבי
הסבר: ★ ערב צהוב
מקור: https://he.wikipedia.org/wiki/x

### שאלה 3
סוג: רמזים והקלדה
שאלה: מי אני?
רמזים: 1. שיחקתי בגרמניה. 2. זכיתי בשלוש אליפויות. 3. עברתי ב-2017.
התשובה הנכונה: גל אלברמן
חלופות שמתקבלות: "אלברמן", Gal Alberman
שמות קרובים שלא מתקבלים: גלזר, גל שיש
הסבר: ★ קפטן
מקור: https://one.co.il/a
מספר: 4
סוג: סידור
שאלה: סדרו מהמוקדם למאוחר
אירועים לסידור:
1. אליפות 2013
2. אליפות 2019
3. אליפות 2024
התשובה הנכונה: 1, 2, 3
הסבר: ★ אליפויות
מקור: https://one.co.il/b
מספר: 5
סוג: שנה
שאלה: באיזו שנה?
תשובה: 1996
הסבר: ★ דאבל
מקור: https://one.co.il/c`;
const q = parseText(TXT), c = check(q), e = q.map(toEngine);
ok('5 שאלות מהטקסט, בלי שגיאות', q.length === 5 && c.ok && !c.warn.flat().length, c);
ok('הסוגים', e.map((x) => x.type).join() === 'mc,score,hints,order,year', e.map((x) => x.type));
ok('התשובה הנכונה נשמרת אחרי הערבוב', e[0].options[e[0].answer] === 'יונתן כהן' && e[0].options.length === 4, e[0]);
ok('תוצאה, רמזים, שנה, מקור', e[1].answer.join() === '6,0' && e[2].clues.length === 3 && e[4].answer === 1996 && e[0].source === 'https://www.maccabi-tlv.co.il/2020/01/x/', e);
ok('הקלדה: מתקבל ונדחה', isCorrect(e[2], 'אלברמן') && isCorrect(e[2], 'gal alberman') && !isCorrect(e[2], 'גל שיש'), e[2]);
ok('ההסבר שומר שורות', e[0].explain.split('\n').length === 3, e[0].explain);
ok('המנוע מקבל', !thr(() => validateQuestions(e)), thr(() => validateQuestions(e)));
const pq = JSON.stringify(e.map((x) => publicQuestion(x, 'u1')));
ok('לאוהד לא נשלחים מקור, הסבר או תשובות', !/source|explain|answer|accept|one\.co\.il|אלברמן/.test(pq), pq);
ok('מזהי הסידור לא מגלים את הסדר', e[3].items.every((x) => x.id.length === 6) && new Set(e[3].items.map((x) => x.id)).size === 3, e[3]);
const back = e.map(fromEngine); ok('שמירה, פתיחה לעריכה, ושוב שמירה', check(back).ok && back.map(toEngine).every((x, i) => (x.type === 'order' ? x.items.map((y) => y.t).join() === e[i].items.map((y) => y.t).join() : JSON.stringify(x) === JSON.stringify(e[i]))), back);
ok('טופס ריק לא עובר', check(fresh()).err.every((x) => x.length));
const two = q.map((x, i) => ({ ...x, type: i ? 'year' : 'mc', year: '1996' })); ok('§951 פחות מ-3 סוגים: אזהרה, לא חסימה', !check(two).all.length && check(two).warn[0].some((w) => /3 סוגים/.test(w)), check(two));
const noSrc = q.map((x) => ({ ...x, source: '' })); ok('בלי מקור נחסם', check(noSrc).err.every((x) => x.includes('חסר קישור למקור')));
const near = q.map((x, i) => (i === 2 ? { ...x, near: 'אלברמן' } : x)); ok('סתירה בין מתקבל ללא מתקבל נתפסת', !check(near).ok, check(near));
ok('טקסט אחר - הודעה', /לא זיהיתי/.test(thr(() => parseText('שלום לכולם'))) && /לא תקין/.test(thr(() => parseText('{"a":'))) && /לא מוכר/.test(thr(() => parseText('[{"type":"x"}]'))));
try { const j = JSON.parse(readFileSync(new URL('../../../predictions/quiz-bank/haifa-2112/engine-import.json', import.meta.url))); const h = parseText(JSON.stringify(j)); ok('חידון חיפלה: רק תמונה ומקורות חסרים', h.length === 5 && check(h).err.flat().every((x) => /תמונה|מקור/.test(x)), check(h)); } catch (x) { if (x.code !== 'ENOENT') throw x; }
ok('ההנחיות כוללות את היריבה', brief({ opponent: 'הפועל תל אביב', competition: 'גביע המדינה' }, 'שבת').includes('ל' + 'הפועל תל אביב') && !/undefined/.test(brief({ opponent: 'א', competition: 'ב' }, 'ג')));

const T = (id, name) => ({ id, name }), M = T(566, 'מכבי תל אביב'), G = (id, startTime, h, a, comp = 42, cn = 'ליגת העל') => ({ id, startTime, homeCompetitor: h, awayCompetitor: a, competitionId: comp, competitionDisplayName: cn });
const now = Date.parse('2026-12-20T20:00:00Z'), fx = parseFixtures([G(1, '2026-12-21T20:30:00+02:00', T(562, 'מכבי חיפה'), M), G(2, '2026-12-27T20:00:00+02:00', T(567, 'הפועל תל אביב'), M, 49, 'גביע המדינה - 32 האחרונות'), G(3, '2027-01-04T20:30:00+02:00', T(567, 'הפועל תל אביב'), M), G(4, '2027-02-20T19:00:00+02:00', T(571, 'הפועל פתח תקוה'), M), G(5, '2027-02-27T19:00:00+02:00', M, T(563, 'עירוני קרית שמונה')), G(6, '2026-12-01T19:00:00+02:00', M, T(563, 'עירוני קרית שמונה'))], now);
ok('שמות היריבות כמו אצלנו', fx.map((f) => f.opponent).join() === 'חיפלה,הפועל תל אביב,הפועל תל אביב,הפועל פתח תקווה,עירוני קריית שמונה', fx);
ok('מסגרת, בית וחוץ, ורק עתידי', fx.length === 5 && fx[1].competition === 'גביע המדינה' && fx[4].home && !fx[0].home, fx);
const ours = [{ id: 'a', opponent: 'חיפלה', competition: 'ליגת העל', home: false, kickoff: '2026-12-21T18:30:00Z', status: 'open' }, { id: 'b', opponent: 'הפועל תל אביב', competition: 'גביע המדינה', home: false, kickoff: '2026-12-26T18:00:00Z', status: 'draft' }, { id: 'x', opponent: 'עירוני קריית שמונה', competition: 'ליגת העל', home: true, kickoff: '2027-02-27T17:00:00Z', status: 'cancelled' }];
const d = compare(fx, ours); ok('משחק שזז מזוהה, והשאר חסרים', d.moved.length === 1 && d.moved[0].id === 'b' && d.missing.map((f) => f.gid).join() === '3,4,5', d);
console.log(bad ? `${bad} נכשלו` : 'הכול עבר'); process.exit(bad ? 1 : 0);
