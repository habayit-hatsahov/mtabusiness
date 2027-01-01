// §1077 העסקים המקודמים במסכי הליגה (predictions/src/client/promo.mjs). בלי דפדפן: node tests/promo1077.test.mjs
import { createPromo, sizeOf, countVisit, VISIT_MS } from '../predictions/src/client/promo.mjs';
let ok = 0, bad = 0; const check = (n, v, x) => { if (v) ok++; else { bad++; console.log('  ✗', n, x ?? ''); } };
const P1 = '2027-01-01', P2 = '2027-01-16';
check('בלי היסטוריה = כרטיס', sizeOf(null, P1) === 'card');
let s = null; for (let i = 0; i < 3; i++) { check(`ביקור ${i + 1} = כרטיס`, sizeOf(s, P1) === 'card'); s = countVisit(s, P1, i * 2 * VISIT_MS + 1e12); }
check('ביקור 4 = שורה', s.n === 3 && sizeOf(s, P1) === 'line', s);
check('תקופה חדשה = כרטיס', sizeOf(s, P2) === 'card' && countVisit(s, P2, 2e12).n === 1);
check('חזרה בתוך חצי שעה = אותו ביקור', countVisit(countVisit(null, P1, 1e12), P1, 1e12 + 60e3).n === 1);
check('פתח את ההטבה = שורה', sizeOf({ p: P1, n: 1, op: 1 }, P1) === 'line');
const mem = {}, calls = []; let data = { ben: { k: 'ben', period: P1, title: '11% <b>', line: 'x', img: 'a', bg: '', pos: '', logo: '', name: 'גולפיט', to: 'לגולפיט', key: 'b1', count: 3, mine: false }, fan: { k: 'fan', period: P1, title: 'עסק', line: '', img: '', name: 'נתן', to: 'לנתן', key: '', count: null, mine: false } };
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mk = () => createPromo({ esc, get: (k) => mem[k] ?? null, set: (k, v) => { mem[k] = v; }, wk: () => ({ promo: (k) => data[k], track: (...a) => calls.push(a.join(':')), openOver: (k) => calls.push('open ' + k), likeOver: () => { data.ben.mine = !data.ben.mine; } }), doc: null });
let z = mk();
check('טקסט של עסק עובר ניקוי', !z.hub(false).includes('<b>11% <b>') && z.hub(false).includes('11% &#60;b&#62;'));
check('סוף חידון: פעם ראשונה כן', z.end('ben', 'quiz', 'm1').includes('פירגנו לנו'));
check('ציור חוזר של אותו מסך: נשאר', z.end('ben', 'quiz', 'm1') !== ''); z.home();
check('כניסה חוזרת: לא', z.end('ben', 'quiz', 'm1') === '' && z.end('ben', 'quiz', 'm2') !== '');
check('בלי מזהה עסק אין לב ואין משפט', !/data-pzh|data-pzs/.test(z.end('fan', 'round', 'm1')));
z.hub(true); z.open('ben', 'hub');
check('הגודל לא משתנה מול העיניים', z.hub(true).includes('ybc')); z.left(); check('אחרי יציאה: שורה', z.hub(true).includes('ybl'));
z.like('ben', 'hub'); check('לב נמדד לפי מקום', calls.includes('ben:lgLike:hub:b1') && calls.includes('open ben'), calls);
data = {}; check('אין תוכן חי = כלום', z.hub(true) === '' && z.end('fan', 'round', 'm9') === '' && !z.has('fan'));
check('ולא נרשם כנצפה', !mem.pzs.includes('rm9'));
z = createPromo({ esc, get: () => null, set() {}, wk: () => undefined, doc: null }); check('בלי קרוסלה בדף = כלום, בלי שגיאה', z.hub(true) === '' && z.end('ben', 'quiz', 'm') === '');
console.log(`${ok} עברו, ${bad} נכשלו`); process.exit(bad ? 1 : 0);
