// §1085 טקסט קבוע / מול קבוצה / למשחק, הרעיונות המוכנים, ופרס בכל מחזור. הרצה: node tests/home1085.test.mjs
import { TX_STATES, maxOf, fill, lenOf, teamKey, txAt, txFor, teaseFor, cleanTx, cleanLevel, putLevel } from '../predictions/src/engine/hometx.mjs';
import { IDEAS } from '../predictions/src/engine/hometx-ideas.mjs';
import { prizeIn, cleanPrizes, PRZ_MAX } from '../predictions/src/engine/prizes.mjs';
import { TEAMS } from '../predictions/src/server/season-data.mjs';
let pass = 0, fail = 0; const J = JSON.stringify, ok = (n, c, x) => { c ? pass++ : fail++; if (!c) console.log('✗', n, J(x)); }, eq = (n, a, b) => ok(n, J(a) === J(b), [a, b]);
const D = 'הפועל תל אביב', H = 'מכבי חיפה', throws = (f) => { try { f(); return false; } catch (e) { return /[א-ת]/.test(e.message); } };
// הרמות: שדה-שדה, הקרובה למשחק מנצחת
const G = { all: { done: { t: 'קבוע', s: 'קבוע2', b: 'קבוע3' }, tease: { p: 'קפ', q: '' } }, teams: { [teamKey(H)]: { done: { s: 'חיפה2' }, tease: { p: '', q: 'חק' } } } }, m = { opponent: H, homeTx: { done: { t: 'משחק' } } };
eq('שלוש רמות', ['t', 's', 'b'].map((f) => txFor(m, 'done', f, G)), ['משחק', 'חיפה2', 'קבוע3']); eq('מאיפה', ['t', 's', 'b'].map((f) => txAt(m, 'done', f, G).from), ['match', 'team', 'all']);
eq('יריבה אחרת = קבוע', txFor({ opponent: D }, 'done', 's', G), 'קבוע2'); eq('בלי משחק = קבוע', txFor(null, 'done', 't', G), 'קבוע'); eq('בלי כלום = המובנה', txFor(m, 'idle', 't', G), ''); eq('נתון שבור', txFor({ opponent: H, homeTx: 5 }, 'done', 't', { teams: 'x', all: 7 }), '');
eq('ריבועים', [teaseFor(m, 'p', G), teaseFor(m, 'q', G), teaseFor({ opponent: D }, 'q', G), teaseFor(null, 'p')], ['קפ', 'חק', 'כמה אתם מכירים את מכבי?', 'מה הניחוש שלכם?']);
eq('אותה קבוצה בכתיבים שונים', [teamKey('בית"ר ירושלים') === teamKey('ביתר ירושלים'), teamKey('הפועל תל-אביב') === teamKey('הפועל ת"א'), teamKey('הפועל באר שבע') === teamKey('הפועל באר-שבע')], [true, true, true]);
// שם היריבה
eq('דרבי', ['מוכנים ל{יריבה}?', 'מה יהיה מול {יריבה}?', '{יריבה} מחכה', 'ערב של {יריבה}', 'מחכים כבר ל{יריבה}'].map((t) => fill(t, D, 40)), ['מוכנים לדרבי?', 'מה יהיה בדרבי?', 'הדרבי מחכה', 'ערב של הדרבי', 'מחכים כבר לדרבי']);
eq('קבוצה', fill('מוכנים ל{יריבה}?', H, 24), 'מוכנים למכבי חיפה?'); eq('שם ארוך = המשחק', fill('מחכים כולנו ל{יריבה}', 'עירוני קריית שמונה', 24), 'מחכים כולנו למשחק'); eq('בלי יריבה', fill('{יריבה} מחכה לך', '', 24), 'המשחק מחכה לך');
ok('הגבול נספר לפי מה שיוצג', lenOf('{יריבה}') === 5 && !!cleanTx({ done: { t: 'א'.repeat(19) + '{יריבה}' } }) && throws(() => cleanTx({ done: { t: 'א'.repeat(20) + '{יריבה}' } })));
// שמירת רמה
let g = putLevel(null, null, cleanLevel({ done: { t: 'א' } }, { p: '', q: '' })); eq('קבוע', g, { all: { done: { t: 'א' } } }); g = putLevel(g, D, cleanLevel({}, { p: 'ב', q: '' })); eq('קבוצה', g, { all: { done: { t: 'א' } }, teams: { [D]: { tease: { p: 'ב', q: '' } } } }); eq('ריק מסיר', putLevel(putLevel(g, D, null), null, null), {}); ok('לא משנה את המקור', g.teams[D].tease.p === 'ב');
// הרעיונות: כל אחד, מול כל קבוצה, בתוך הגבולות
for (const k in TX_STATES) { ok(`יש רעיונות: ${k}`, IDEAS[k]?.length >= 3); for (const x of IDEAS[k]) { ok(`נשמר ${k} ${x.t}`, !throws(() => cleanLevel({ [k]: x }, { p: x.zp, q: x.zq })), x); ok(`בלי וי, מקף ארוך וריק ${x.t}`, !/[✓✔–—]/.test(J(x)) && Object.keys(x).every((f) => f === 'd' || TX_STATES[k].f.includes(f) || (k === 'idle' && ['zp', 'zq'].includes(f)))); ok(`דרבי מסומן ${x.t}`, !!x.d === /דרבי/.test(J(x)));
  for (const o of ['', ...TEAMS.map((t) => t.name)]) for (const f of TX_STATES[k].f) if (x[f]) { const v = fill(x[f], o, maxOf(k, f)); ok(`אורך ${k}.${f} ${o}`, [...v].length <= maxOf(k, f) && !v.includes('{') && !/[לב]הדרבי|[לב]המשחק|מול ה(דרבי|משחק)/.test(v), v); } } }
ok('אין רעיון כפול, גם בדרבי', Object.keys(IDEAS).every((k) => { const L = IDEAS[k].map((x) => ['t', 's', 'b'].map((f) => fill(x[f] || '', D, 40)).join('|')); return new Set(L).size === L.length; }));
// פרסים
const P = cleanPrizes([{ d: '2027-02-06', o: H, t: ' 100 ₪  לחנות ' }, { d: '2027-01-30', o: D, t: 'צעיף', x: 'נמסר ביציע', done: true, זר: 1 }, { d: 'x', o: H, t: 'א' }, { d: '2027-02-20', o: H, t: '' }]);
eq('ניקוי וסדר', P, [{ d: '2027-01-30', o: D, t: 'צעיף', x: 'נמסר ביציע', done: true }, { d: '2027-02-06', o: H, t: '100 ₪ לחנות' }]);
const at = (o, kickoff, x) => prizeIn(P, { opponent: o, kickoff, ...x })?.t || null;
eq('מציאה', [at(H, '2027-02-06T18:00:00Z'), at(H, '2027-02-09T18:00:00Z'), at(H, '2027-02-20T18:00:00Z'), at('בני סכנין', '2027-02-06T18:00:00Z'), at('הפועל תל-אביב', '2027-01-30T18:00:00Z')], ['100 ₪ לחנות', '100 ₪ לחנות', null, null, 'צעיף']);
eq('נדחה בחודש: לפי המועד המקורי', at(H, '2027-03-10T18:00:00Z', { movedFrom: '2027-02-06T18:00:00Z' }), '100 ₪ לחנות'); const T = { toMillis: () => Date.parse('2027-02-06T18:00:00Z') }; eq('Timestamp', at(H, T), '100 ₪ לחנות');
const Q = [{ d: '2027-02-06', o: H, t: 'א', m: 'm9' }]; eq('מזהה קודם לתאריך', [prizeIn(Q, { id: 'm9', opponent: H, kickoff: '2027-05-01T18:00:00Z' })?.t, prizeIn(Q, { id: 'm8', opponent: H, kickoff: '2027-02-06T18:00:00Z' })], ['א', null]); eq('קלט שבור', [prizeIn(null, {}), prizeIn('x', { opponent: H }), prizeIn([null, 5], { opponent: H, kickoff: 1 })], [null, null, null]);
ok('ארוך מדי', throws(() => cleanPrizes([{ d: '2027-02-06', o: H, t: 'א'.repeat(PRZ_MAX.t + 1) }]))); ok('השורה בכרטיס הקטן נכנסת', [...`פרס המחזור: ${'א'.repeat(PRZ_MAX.t)}`].length <= 34);
console.log(`${pass} עברו, ${fail} נכשלו`); process.exit(fail ? 1 : 0);
