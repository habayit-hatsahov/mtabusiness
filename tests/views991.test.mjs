// §991 - מדידת הצפיות של Yellow League בלקוח (predictions/views.js). הרצה: node tests/views991.test.mjs
import { createViews, SCREEN } from '../predictions/views.js';
let pass = 0, fail = 0;
const eq = (n, a, b) => { const x = JSON.stringify(a) === JSON.stringify(b); x ? pass++ : fail++; console.log(`  ${x ? '✓' : '✗'} ${n}${x ? '' : '  → ' + JSON.stringify(a)}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function env({ mid = () => 'M1', store, log } = {}) {
  const L = {}, out = [], mem = {}; let fire = null, covered = false, t = Date.parse('2026-12-26T18:00:00Z');
  const el = { getBoundingClientRect: () => ({ top: 100, bottom: 400, left: 0, width: 300 }), contains: (x) => x === 'card' };
  const doc = { hidden: false, documentElement: { clientHeight: 800 }, elementFromPoint: () => (covered ? 'layer' : 'card'), addEventListener: (k, f) => { L[k] = f; }, removeEventListener: (k) => { delete L[k]; } };
  const IO = class { constructor(cb) { fire = (v) => cb([{ isIntersecting: v }]); } observe() {} disconnect() {} };
  const v = createViews({ mid, doc, IO, now: () => t, store: store || { getItem: (k) => mem[k] ?? null, setItem: (k, x) => { mem[k] = x; } }, log: log || ((ty, x) => out.push(`${ty}:${x.blockId}:${x.channel}`)) });
  return { v, out, el, doc, L, fire: (x) => fire(x), cover: (x) => { covered = x; }, day: () => { t += 864e5; } };
}
{ const e = env(); e.v.screen('hub'); await wait(400); eq('לפני שנייה לא נספר', e.out, []); await wait(800); eq('אחרי שנייה נספר', e.out, ['league:hub:M1']);
  e.v.screen('hub'); await wait(1200); eq('אותו מסך באותו יום - פעם אחת', e.out.length, 1);
  e.day(); e.v.screen('hub'); await wait(1200); eq('יום חדש נספר שוב', e.out.length, 2); }
{ const e = env(); e.v.screen('hub'); await wait(300); e.v.screen('predict'); await wait(1200); eq('מעבר מהיר: רק המסך שנשארו בו', e.out, ['league:predict:M1']);
  e.v.screen('results', 'M0'); await wait(1200); eq('תוצאות נספרות למשחק שלהן', e.out[1], 'league:results:M0');
  e.v.screen('names'); await wait(1200); e.v.screen('hub'); await wait(300); e.v.screen(null); await wait(1200); eq('מסך שלא נמדד וסגירה לא נספרים', e.out.length, 2); }
{ const e = env({ mid: () => null }); e.v.screen('table'); await wait(1200); eq('בלי משחק: none', e.out, ['league:table:none']); }
{ const e = env(); e.v.screen('hub'); e.doc.hidden = true; e.L.visibilitychange(); await wait(1200); eq('אפליקציה ברקע לא נספרת', e.out, []); e.doc.hidden = false; e.L.visibilitychange(); await wait(1200); eq('חזרה מהרקע נספרת', e.out.length, 1); }
{ const e = env(); e.v.card(e.el); e.cover(true); e.fire(true); await wait(1800); eq('כרטיס מכוסה במסך אחר לא נספר', e.out, []); e.cover(false); await wait(1900); eq('כרטיס גלוי נספר פעם אחת', e.out, ['league:card:M1']);
  e.fire(false); e.fire(true); await wait(1900); eq('גלילה הלוך וחזור לא מנפחת', e.out.length, 1); }
{ const e = env(); e.v.card(e.el); e.fire(true); await wait(600); e.fire(false); await wait(1200); eq('גלילה מהירה על הכרטיס לא נספרת', e.out, []); }
{ const e = env({ store: { getItem() { throw 1; }, setItem() { throw 1; } } }); e.v.screen('hub'); await wait(1200); e.v.screen('hub'); await wait(1200); eq('אחסון חסום: עדיין פעם אחת', e.out.length, 1); }
{ let n = 0; const e = env({ log: () => { if (!n++) throw new Error('x'); } }); e.v.screen('hub'); await wait(1200); e.v.screen('hub'); await wait(1200); eq('כשל ברישום לא מפיל, ומנסים שוב', n, 2); }
eq('כל שם מסך נכנס למגבלת האורך של החוקים', Object.values(SCREEN).every((x) => x.length <= 50), true);
console.log(`\n${pass} עברו, ${fail} נכשלו`); process.exit(fail ? 1 : 0);
