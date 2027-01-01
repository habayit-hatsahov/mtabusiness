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
const mem = {}, calls = []; let data = { ben: { k: 'ben', kick: 'הטבה בלעדית לשבועיים', period: P1, title: '11% <b>', line: 'x', img: 'a', bg: '', pos: '', logo: '', name: 'גולפיט', to: 'לגולפיט', key: 'b1', count: 3, mine: false }, fan: { k: 'fan', kick: 'האוהד', period: P1, title: 'עסק', line: '', img: '', name: 'נתן', to: 'לנתן', key: '', count: null, mine: false } };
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
// §1078 - התיבה בקרוסלה ומסכי הליגה קוראים מאותן פונקציות: כל טקסט שבתיבה בחוץ מופיע גם ב-WK.promo
import { readFileSync } from 'node:fs';
{
  const store = {}, el = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, appendChild() {}, remove() {}, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, getBoundingClientRect: () => ({ right: 0, left: 0, width: 0 }), children: [], dataset: {} });
  const w = { addEventListener() {}, matchMedia: () => ({ matches: false }) }, doc = { ...el(), getElementById: el, createElement: el, head: el(), body: el(), documentElement: el(), addEventListener() {} };
  w.window = w; w.WK_DEMO_NOW = '2027-01-05T12:00:00';
  new Function('window', 'document', 'localStorage', 'location', 'navigator', 'setTimeout', 'IntersectionObserver', 'Image', readFileSync(new URL('../weekly-render.js', import.meta.url), 'utf8'))(w, doc, { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem() {} }, { search: '', hash: '', href: '' }, {}, () => 0, class { observe() {} disconnect() {} }, class {});
  const WK = w.WK, base = { ben: { start: '2027-01-01', end: '2027-01-15', slideTitle: 'כותרת-א', slideBadge: 'תווית-א', titleBottom: true, slideAbove: 'מעל-א', slidePrice: 'מחיר-א', slideHint: 'רמז-א', brandLine: 'סגנון-א', prices: [], biz: [{ id: 'b1', name: 'עסק' }], coupon: {}, photo: 'p.webp' }, fan: { start: '2027-01-01', end: '2027-01-15', biz: 'מסעדה', bizId: 'f1', owner: 'דנה', slideTag: 'שער 9', slideLine: 'שורה-א', cover: 'c.jpg' } };
  const texts = (k, d) => WK.slideHtml(k, d, WK.ctxFor(d)).replace(/<svg.*?<\/svg>/g, '').match(/>([^<>]+)</g).map((t) => t.slice(1, -1).trim()).filter((t) => t && !/^\d*$/.test(t) && t !== 'לפרטים');
  const run = (name, k, over) => { const raw = JSON.parse(JSON.stringify(base)); Object.assign(raw[k], over); const d = WK.merge(raw); WK.mount(el(), d); const p = WK.promo(k), all = p && [p.kick, p.title, p.line].join(' | '), no = p ? texts(k, d).filter((t) => !all.includes(t.replace(/&quot;/g, '"'))) : ['אין']; check('עובר לליגה: ' + name, !no.length, [no, all]); return p; };
  run('ההטבה', 'ben', {}); run('מחירים במקום שורה', 'ben', { titleBottom: false, slidePrice: '', prices: [{ price: '400 ₪', size: '' }] }); run('ימים אחרונים', 'ben', { end: '2027-01-07' });
  run('האוהד', 'fan', {}); run('שם בלי תגית', 'fan', { slideTag: '' });
  const a = run('עסק אחד', 'ben', {}), b = run('עסק אחר', 'ben', { biz: [{ id: 'b2', name: 'אחר' }] }); check('עסק אחר באותם תאריכים = תקופה חדשה', a.period !== b.period);
  WK.mount(el(), WK.merge({ ...base, ben: { ...base.ben, end: '2027-01-03' } })); check('הטבה שנגמרה = לא מופיעה בליגה', WK.promo('ben') === null);
}
console.log(`${ok} עברו, ${bad} נכשלו`); process.exit(bad ? 1 : 0);
