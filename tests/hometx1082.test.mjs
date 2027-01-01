// §1082 הטקסטים של כרטיס הליגה לכל משחק, והספירה ההתחלתית. הרצה: node tests/hometx1082.test.mjs
import { cleanTx, txFor, TX_STATES, maxOf } from '../predictions/src/engine/hometx.mjs';
import { seedKey, seedOf, withSeed, visitOf, bigNow, HOME_DEF } from '../predictions/src/engine/homecard.mjs';
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; if (!c) console.log('✗', n, JSON.stringify(x)); };
const J = JSON.stringify;
ok('ריק = null', cleanTx(null) === null && cleanTx({ done: { t: '  ' } }) === null && cleanTx({ zz: { t: 'א' } }) === null);
ok('מנקה רווחים ושדות זרים', J(cleanTx({ done: { t: ' סיימת   לשחק ', x: 1 }, idle: { s: 'לא קיים כאן' } })) === '{"done":{"t":"סיימת לשחק"}}');
for (const k in TX_STATES) for (const f of TX_STATES[k].f) { let e = 0; try { cleanTx({ [k]: { [f]: 'א'.repeat(maxOf(k, f) + 1) } }); } catch { e = 1; } ok(`ארוך מדי ${k}.${f}`, e && cleanTx({ [k]: { [f]: 'א'.repeat(maxOf(k, f)) } })); }
ok('קריאה', txFor({ homeTx: { done: { t: 'א' } } }, 'done', 't') === 'א' && txFor({}, 'done', 't') === '' && txFor(null, 'done', 't') === '' && txFor({ homeTx: 'x' }, 'done', 't') === '');
// ספירה
const ids = Array.from({ length: 20000 }, (_, i) => 'uid' + i * 7919 + 'Zq'); ok('אין התנגשויות, 6 תווים', new Set(ids.map(seedKey)).size === ids.length && ids.every((x) => /^[0-9a-z]{6}$/.test(seedKey(x))));
const raw = { c: 'm2', u: seedKey('a') + '11' + seedKey('b') + '21' + seedKey('c') + '93' + seedKey('d') + '10' };
ok('מוצא', J(seedOf(raw, 'b')) === '{"c":"m2","t":2,"n":1}' && seedOf(raw, 'zzz') === null && seedOf(null, 'a') === null && seedOf({ u: 5 }, 'a') === null);
const H = 36e5, cfg = { ...HOME_DEF, sizes: true }, play = (kind, uid, key, n) => { let st = null, o = ''; for (let i = 0; i < n; i++) { const v = visitOf(st, key, 1e12 + i * H); o += bigNow(kind, withSeed(v, seedOf(raw, uid), cfg), cfg, false) ? 'ג' : 'ק'; st = v; } return o; };
ok('לא רשום: חדש 3, ראה פעם 2, ראה פעמיים 1, ראה הרבה 1', J(['x', 'a', 'b', 'c'].map((u) => play('none', u, 'none|m2', 4))) === J(['גגגק', 'גגקק', 'גקקק', 'גקקק']), ['x', 'a', 'b', 'c'].map((u) => play('none', u, 'none|m2', 4)));
ok('רשום: חדש 2, ראה 1, ראה הרבה 1, ראה רק במחזור אחר 2', J(['x', 'a', 'c', 'd'].map((u) => play('idle', u, 'reg|m2', 3))) === J(['גגק', 'גקק', 'גקק', 'גגק']), ['x', 'a', 'c', 'd'].map((u) => play('idle', u, 'reg|m2', 3)));
ok('במחזור הבא הספירה הישנה לא נחשבת', play('idle', 'c', 'reg|m3', 3) === 'גגק');
console.log(`${pass} עברו, ${fail} נכשלו`); process.exit(fail ? 1 : 0);
