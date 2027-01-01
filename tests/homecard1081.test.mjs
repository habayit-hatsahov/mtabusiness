// §1081 גודל כרטיס הליגה בדף הבית (predictions/src/engine/homecard.mjs). בלי דפדפן: node tests/homecard1081.test.mjs
import { cfgOf, kindOf, visitOf, bigNow, HOME_DEF, VISIT_MS } from '../predictions/src/engine/homecard.mjs';
import { createPromo } from '../predictions/src/client/promo.mjs';
let ok = 0, bad = 0; const check = (n, v, x) => { if (v) ok++; else { bad++; console.log('  ✗', n, x ?? ''); } };
const eq = (n, a, b) => check(n, JSON.stringify(a) === JSON.stringify(b), a);
eq('בלי הגדרות = ברירת מחדל, והגדלים כבויים', cfgOf(null), HOME_DEF); check('כבוי כברירת מחדל', HOME_DEF.sizes === false && HOME_DEF.promo === true);
eq('ערך לא תקין = ברירת מחדל', cfgOf({ sizes: 'yes', none: 0, idle: 2.5, hours: 500, promo: null, promoBig: '3', x: 1 }), HOME_DEF);
eq('ערך תקין נשמר', cfgOf({ sizes: true, none: 5, idle: 1, hours: 48, promo: false, promoBig: 2 }), { sizes: true, none: 5, idle: 1, hours: 48, promo: false, promoBig: 2 });
const K = (o) => kindOf({ pJ: true, qJ: true, ...o });
eq('מצבים', [K({ pJ: false, qJ: false }), K({ pTodo: true, qTodo: true }), K({ pTodo: true, qTodo: true, started: true }), K({ pFin: true, qTodo: true }), K({ qFin: true, pTodo: true, started: true }), K({ pTodo: true }), K({ pTodo: true, started: true }), K({}), K({ pFin: true }), K({ qJ: false, pFin: true, canJoin: true }), K({ odd: true, pTodo: true })],
  ['none', 'idle', 'keep', 'one', 'one', 'idle', 'keep', 'shut', 'shut', 'half', 'keep']);
const C = cfgOf(null), T = 1e12, GAP = VISIT_MS + 1;
const walk = (kind, keys, near = false) => { let st = null; return keys.map((k, i) => { const t = T + i * GAP, v = visitOf(st, k, t), b = bigNow(kind, v, C, near); st = v; return b ? 'ג' : 'ק'; }).join(''); };
eq('לא רשום: 3 גדולים, ואז קטן. מחזור חדש: אחד גדול', walk('none', ['none|a', 'none|a', 'none|a', 'none|a', 'none|a', 'none|b', 'none|b', 'none|c']), 'גגגקקגקג');
eq('רשום ולא שיחק: 2 בכל מחזור', walk('idle', ['reg|a', 'reg|a', 'reg|a', 'reg|a', 'reg|b', 'reg|b', 'reg|b']), 'גגקקגגק');
eq('24 שעות לפני הסגירה: תמיד גדול', walk('idle', ['reg|a', 'reg|a', 'reg|a', 'reg|a'], true), 'גגגג');
eq('נשאר אתגר אחד: לא קטן', walk('one', ['reg|a', 'reg|a', 'reg|a', 'reg|a']), 'גגגג'); eq('אין מה לעשות: תמיד קטן', walk('shut', ['reg|a', 'reg|b']), 'קק');
eq('רשום לאחד: 2 ואז קטן, והחודש הקרוב לסגירה לא משנה', walk('half', ['reg|a', 'reg|a', 'reg|a'], true), 'גגק');
{ let s = null; for (let i = 0; i < 20; i++) s = visitOf(s, 'reg|a', T + i * 60e3); check('כניסות בתוך חצי שעה = ביקור אחד', s.n === 1, s); }
{ let s = null; for (let i = 0; i < 3; i++) s = visitOf(s, 'none|a', T + i * GAP); const j = visitOf(s, 'reg|a', T + 2 * GAP + 1e3); check('נרשם באמצע ביקור: הספירה של הרשום מתחילה מ-1', j.n === 1 && bigNow('idle', j, C, false), j); }
{ const s = visitOf(null, 'none|a', T), b = visitOf(s, 'none|b', T + 1e3); check('מחזור התחלף בתוך אותו ביקור: לא נספר פעמיים', b.t === 1 && b.n === 1, b); }
const P = (o) => createPromo({ esc: String, get: (k) => (k === 'pz' ? { p: 'x', n: 1, at: 0 } : null), set() {}, doc: null, wk: () => ({ promo: (k) => ({ k, kick: '', title: 't', period: 'x', key: '', to: '', name: '' }) }), ...o });
check('עסקים כבויים = שום דבר בשום מסך', P({ on: false }).hub(true) === '' && P({ on: false }).end('fan', 'guess', 'm') === '' && !P({ on: false }).has('fan'));
check('מספר הביקורים של ההטבה מההגדרות', P({ big: 1 }).hub(true).includes('ybl') && P({ big: 2 }).hub(true).includes('ybc') && P({}).hub(true).includes('ybc'));
console.log(`${ok} עברו, ${bad} נכשלו`); process.exit(bad ? 1 : 0);
