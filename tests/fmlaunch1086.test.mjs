// §1086 ההשקה של Yellow FM: תאריך אחד ב-fm-config.js פותח לכולם ומציג את החלון ל-14 יום. node tests/fmlaunch1086.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { aggregateEngageDay } from '../engage-agg.js';
let ok = 0, bad = 0; const check = (n, v, x) => { if (v) ok++; else { bad++; console.log('  ✗', n, x ?? ''); } };
const cfg = fs.readFileSync(new URL('../fm-config.js', import.meta.url), 'utf8');
const LAUNCH = '2027-01-20T18:00:00+02:00', T = Date.parse(LAUNCH), DAY = 864e5;
const run = ({ launch, now = T, path = '/home.html', top = true }) => {
  const src = launch === undefined ? cfg : cfg.replace(/window\.YZ_FM_LAUNCH = '[^']*';/, `window.YZ_FM_LAUNCH = '${launch}';`);
  const store = { hb_memberId: 'm1' }, D = class extends Date { static now() { return now; } };
  const w = { location: { hostname: 'yellowzone.co.il', pathname: path, search: '' }, Date: D, URLSearchParams, document: { querySelectorAll: () => [] },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } };
  w.window = w; w.top = top ? w : {}; vm.runInNewContext(src, w); return { open: w.YZ_FM_OPEN, pop: w.YZ_FM_POP, seen: store.yz_fm_pop_m1 };
};
const launched = /window\.YZ_FM_LAUNCH = '[^']+'/.test(cfg);
if (!launched) { const r = run({}); check('כרגע באתר: סגור לאוהדים, בלי חלון', r.open === false && r.pop === false, r); }
for (const [n, o, open, pop] of [['בלי תאריך', { launch: '' }, false, false], ['תאריך לא תקין', { launch: 'מחר' }, false, false], ['דקה לפני', { launch: LAUNCH, now: T - 6e4 }, false, false],
  ['ברגע ההשקה', { launch: LAUNCH }, true, true], ['אחרי 13 יום', { launch: LAUNCH, now: T + 13 * DAY }, true, true], ['אחרי 14 יום: החלון יורד, Yellow FM נשאר', { launch: LAUNCH, now: T + 14 * DAY }, true, false]]) {
  const r = run(o); check(n, r.open === open && r.pop === pop, r);
}
check('מי שנכנס ל-Yellow FM לא יראה את החלון', run({ launch: LAUNCH, path: '/podcasts.html' }).seen === '1');
check('טעינה מראש מעל דף הבית לא נחשבת כניסה', run({ launch: LAUNCH, path: '/podcasts.html', top: false }).seen === undefined);
// המדידה: אותו סיכום יומי של הוורקר, בלי סוג אירוע חדש
const ev = (memberId, channel) => ({ type: 'section', blockId: 'fmPopup', channel, memberId, sessionId: 's' + memberId });
const d = aggregateEngageDay([ev('a', 'shown'), ev('a', 'listen'), ev('b', 'shown'), ev('b', 'close'), ev('admin', 'shown')], ['admin']);
check('ראו / לחצו / סגרו, בלי מנהלים', d.sec['shown|fmPopup'] === 2 && d.sec['listen|fmPopup'] === 1 && d.sec['close|fmPopup'] === 1, d.sec);
const home = fs.readFileSync(new URL('../home.html', import.meta.url), 'utf8');
check('fm-config נטען לפני fm-launch', home.indexOf('fm-config.js?v=') > 0 && home.indexOf('fm-config.js?v=') < home.indexOf('fm-launch.js?v='));
// §1090 תצוגה למנהל: /go?wk=fmpop
const js = fs.readFileSync(new URL('../fm-launch.js', import.meta.url), 'utf8'), go = fs.readFileSync(new URL('../go.html', import.meta.url), 'utf8'), al = fs.readFileSync(new URL('../app-links.js', import.meta.url), 'utf8');
check('go.html ו-app-links.js מעבירים את wk=fmpop', /^[a-z]{2,12}$/.test('fmpop') && go.includes('/^[a-z]{2,12}$/.test(wk)') && al.includes("if (/^[a-z]{2,12}$/.test(wk)) return 'home.html?wk=' + wk;"));
check('רק מי שרשומת החבר שלו אומרת מנהל', js.includes('(prev && window._hbIsAdmin !== true)'));
check('תצוגה לא נמדדת ולא נחשבת שראו', js.includes('function mark(on) { if (prev) return;') && js.includes('function log(ch) { if (prev) return;'));
{ const m = home.match(/if \((\/\[\?&\]wk=\(\?!.*?\/i)\.test\(location\.search\)\)/), re = m && eval(m[1]);
  check('בלי כיסוי של 6 שניות על דף הבית, והקישורים האחרים כמו קודם', re && !re.test('?wk=fmpop') && !re.test('?wk=map') && re.test('?wk=ben') && re.test('?wk=fan'), m && m[1]); }
// §1092 הכפתור "לכניסה", והעמוד נפתח על הפודקאסטים - בכניסה ראשונה וגם אחרי ביקור באזור אחר
const pod = fs.readFileSync(new URL('../podcasts.html', import.meta.url), 'utf8'), yfm = fs.readFileSync(new URL('../yellow-fm.js', import.meta.url), 'utf8');
check('הכפתור בחלון: לכניסה', js.includes('class="yzl-g">לכניסה</button>'));
check('הפודקאסטים ראשונים, וכל יציאה מאפסת אליהם', yfm.includes("const TABS = { pods: [") && pod.includes("yzIn.top(); view = { v: 'list', d: 0 }") && pod.includes("YZFM.top('pods')"));
check('§1093 גם בבאנר בדף הבית: לכניסה', home.includes("open ? 'לכניסה' : 'בקרוב'") && !home.includes('להאזנה'));
console.log(`${ok} עברו, ${bad} נכשלו`); process.exit(bad ? 1 : 0);
