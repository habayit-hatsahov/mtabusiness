// בדיקת §1005 — התראה למנהל על תקלות בהרשמה (worker/src/regalerts.js) + השומר בטופס (reg-watch.js)
import fs from 'node:fs';
import vm from 'node:vm';
import { classify, runRegAlerts } from '../worker/src/regalerts.js';

let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };
const realErr = console.error; console.error = () => {};

const NOW = Date.parse('2026-12-23T10:00:00Z');   // 12:00 בישראל
const MIN = 60e3, H = 60 * MIN;
let events = [], state = null, sent = [], delivered = true, queries = 0, sizes = [];
const toV = (v) => (v instanceof Date ? { timestampValue: v.toISOString() } : { stringValue: String(v) });
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url);
  if (u.pathname.endsWith(':runQuery')) {
    queries++;
    const q = JSON.parse(o.body).structuredQuery; let rows;
    if (q.where.fieldFilter) rows = events.filter((e) => e.sessionId === q.where.fieldFilter.value.stringValue);
    else {
      const [ty, a, b] = q.where.compositeFilter.filters.map((f) => f.fieldFilter);
      if (q.orderBy[0].direction !== 'DESCENDING') return new Response('requires an index', { status: 400 });
      const types = ty.value.arrayValue.values.map((v) => v.stringValue), from = Date.parse(a.value.timestampValue), to = Date.parse(b.value.timestampValue);
      rows = events.filter((e) => types.includes(e.type) && e.at > from && e.at <= to).sort((x, y) => y.at - x.at);
    }
    rows = rows.slice(0, q.limit).map((e) => ({ document: { name: 'p/documents/events/' + e.id, fields: { ...Object.fromEntries(['type', 'blockId', 'channel', 'sessionId'].filter((k) => e[k]).map((k) => [k, toV(e[k])])), createdAt: toV(new Date(e.at)) } } }));
    return new Response(JSON.stringify(rows.length ? rows : [{}]));
  }
  if (o.method === 'PATCH') { state = JSON.parse(o.body).fields; sizes.push(o.body.length); return new Response('{}'); }
  return state ? new Response(JSON.stringify({ name: 'p/documents/opsAlerts/reg', fields: state })) : new Response('{}', { status: 404 });
};
const send = async (_e, _t, m) => { sent.push(m); return delivered ? { email: 'sent', push: 1 } : { email: 'failed', push: 0 }; };
const run = (now) => runRegAlerts({ FIREBASE_PROJECT_ID: 'p' }, 't', now, send);
let seq = 0;
const ev = (at, sessionId, type, blockId, channel) => events.push({ id: 'e' + (++seq), at, sessionId, type, blockId, channel });
const step = (at, s, c, b = 'fanRegister') => ev(at, s, 'formStep', b, c);
const reset = async (startAt = NOW - 48 * H) => { events = []; state = null; sent = []; delivered = true; await run(startAt); };
const GS = 'gsNativeFail:init_failed:INIT_TIMEOUT';

console.log('classify - מה תקלה ומה לא');
const c = (type, blockId, channel) => classify({ type, blockId, channel });
check('Google לא נפתח = תקלה, מאדם אחד', c('formStep', 'fanRegister', GS)?.min === 1);
check('שליחה שנכשלה = תקלה, מאדם אחד', c('formError', 'fanRegister', 'permission-denied')?.min === 1);
check('שדה מוסתר = תקלה', c('formStep', 'fanRegister', 'hiddenInvalid:passFile')?.min === 1);
for (const [t, b, ch] of [['formStep', 'fanRegister', 'gsNativeFail:canceled:The_user'], ['formStep', 'fanRegister', 'asNativeFail:canceled'], ['formStep', 'fanRegister', 'invalid:phone'],
  ['formStep', 'fanRegister', 'submitTry'], ['formError', 'fanRegister', 'already_registered'], ['formError', 'fanRegister', 'offline'], ['formError', 'bizForm', 'permission-denied'],
  ['formStep', 'regDiag', 'none:hasMember'], ['formStep', 'directLogin', 'google:google_not_linked'], ['formOpen', 'joinModal', ''], ['formStep', 'fanRegister', undefined]])
  check('לא תקלה: ' + b + ' ' + t + ' ' + ch, c(t, b, ch) === null, c(t, b, ch));

console.log('runRegAlerts');
await reset(); step(NOW - 3 * H, 'old', GS); state = null; sent = [];
await run(NOW); check('הפעלה ראשונה לא מתריעה על תקלות ישנות', sent.length === 0);

await reset(NOW - 10 * MIN); step(NOW - 5 * MIN, 'a', GS); ev(NOW - 6 * MIN, 'a', 'visit', 'd_1', 'app:android:return');
await run(NOW);
check('תקלת Google אחת → התראה אחת', sent.length === 1 && /Google/.test(sent[0].line), sent);
const cell = (k) => sent[0]?.rows.find((r) => r[0] === k)?.[1];
check('כמה / מאיפה / קוד', cell('כמה') === 'אדם אחד ביממה האחרונה' && cell('מאיפה') === 'אפליקציה, אנדרואיד' && cell('קוד לתיקון') === GS, sent[0]);
step(NOW + 5 * MIN, 'a', GS); await run(NOW + 10 * MIN);
check('אותה תקלה שוב → בלי הצפה', sent.length === 1);
step(NOW + 12 * MIN, 'b', GS); step(NOW + 13 * MIN, 'c', GS); await run(NOW + 20 * MIN);
check('גדלה פי 3 → התראה נוספת', sent.length === 2 && /3 אנשים/.test(sent[1].line), sent[1]);
await run(NOW + 25 * H); check('אחרי יממה בלי מקרים חדשים → שקט', sent.length === 2);
step(NOW + 25 * H + MIN, 'd', GS); await run(NOW + 25 * H + 10 * MIN);
check('אחרי יממה עם מקרה חדש → שוב', sent.length === 3);

await reset(NOW - 10 * MIN); step(NOW - 5 * MIN, 'a', 'asNativeFail:error'); await run(NOW);
check('Apple: אדם אחד לא מספיק', sent.length === 0);
step(NOW + MIN, 'a', 'asNativeFail:error'); await run(NOW + 10 * MIN); check('אותו אדם פעמיים עדיין אחד', sent.length === 0);
step(NOW + 11 * MIN, 'b', 'asNativeFail:error'); await run(NOW + 20 * MIN); check('שני אנשים → התראה', sent.length === 1);

const night = Date.parse('2026-12-23T01:00:00Z');   // 03:00 בישראל
await reset(night - 10 * MIN); step(night - 5 * MIN, 'a', GS); await run(night);
check('בלילה לא שולחים', sent.length === 0);
for (let t = night + 10 * MIN; t <= night + 5 * H; t += 10 * MIN) await run(t);
check('ובבוקר כן, פעם אחת', sent.length === 1, sent.length);

await reset(NOW - 10 * MIN); step(NOW - 5 * MIN, 'a', GS); delivered = false; await run(NOW);
delivered = true; await run(NOW + 10 * MIN); check('המשלוח נכשל → מנסים שוב', sent.length === 2);
await run(NOW + 20 * MIN); check('ואחרי שנשלח מפסיקים', sent.length === 2);

console.log('שקט - פתחו ואף אחד לא נרשם');
await reset(); for (let i = 0; i < 8; i++) ev(NOW - 2 * H + i * MIN, 's' + i, 'formOpen', 'joinModal');
await run(NOW); check('8 פתחו, 0 נרשמו → התראה', sent.length === 1 && /8 אנשים/.test(sent[0].line) && /אף אחד לא נרשם/.test(sent[0].line), sent);
await run(NOW + 10 * MIN); check('ולא חוזרת', sent.length === 1);
await reset(); for (let i = 0; i < 7; i++) ev(NOW - 2 * H + i * MIN, 's' + i, 'formOpen', 'joinModal');
await run(NOW); check('7 לא מספיקים', sent.length === 0);
ev(NOW + MIN, 's8', 'formOpen', 'joinModal'); ev(NOW + 2 * MIN, 's1', 'formSubmit', 'fanRegister');
await run(NOW + 10 * MIN); check('נרשם אחד → שקט', sent.length === 0);
await reset(NOW - H); for (let i = 0; i < 9; i++) ev(NOW - 30 * MIN + i * MIN, 's' + i, 'formOpen', 'joinModal');
await run(NOW); check('בשעה הראשונה אחרי ההפעלה לא מסיקים', sent.length === 0);

console.log('§1026 - טלפונים ולא ביקורים');
const dv = (at, s, d) => ev(at, s, 'formStep', 'regDiag|d_' + d.padEnd(12, '0'), 'none');
await reset(); for (let i = 0; i < 13; i++) { dv(NOW - 2 * H + i * MIN, 's' + i, 'p' + (i % 5)); ev(NOW - 2 * H + i * MIN + 1000, 's' + i, 'formOpen', 'joinModal'); }
await run(NOW); check('13 פתיחות מ-5 טלפונים → שקט', sent.length === 0, sent);
await reset(); for (let i = 0; i < 13; i++) { dv(NOW - 2 * H + i * MIN, 's' + i, 'p' + (i % 8)); ev(NOW - 2 * H + i * MIN + 1000, 's' + i, 'formOpen', 'joinModal'); }
await run(NOW); check('13 פתיחות מ-8 טלפונים → התראה על 8', sent.length === 1 && /8 אנשים/.test(sent[0].line), sent);
await reset(NOW - 10 * MIN); for (const s of ['a', 'b']) { dv(NOW - 5 * MIN, s, 'same'); step(NOW - 4 * MIN, s, 'asNativeFail:error'); }
await run(NOW); check('אותה תקלה בשני ביקורים מאותו טלפון = אדם אחד', sent.length === 0);
dv(NOW + MIN, 'c', 'other'); await run(NOW + 5 * MIN); step(NOW + 6 * MIN, 'c', 'asNativeFail:error'); await run(NOW + 10 * MIN);
check('הטלפון נזכר גם מסיבוב קודם', sent.length === 1 && /2 אנשים/.test(sent[0].line), sent);
await reset(NOW - H); for (let i = 0; i < 4000; i++) dv(NOW - 50 * MIN + i * 500, 'v' + i, 'q' + i);
for (let t = NOW - 40 * MIN; t <= NOW; t += 10 * MIN) await run(t);
check('רשימת הטלפונים לא גדלה בלי סוף', Object.keys(JSON.parse(state.state.stringValue).dev).length <= 1500 && Math.max(...sizes) < 500e3, Math.max(...sizes));

console.log('עומס');
await reset(NOW - H); for (let i = 0; i < 1200; i++) step(NOW - 50 * MIN + i * 1000, 'x' + (i % 300), i % 2 ? 'submitTry' : 'jsErr:a.1:x'); queries = 0; await run(NOW);
check('1,200 אירועים נקראים בדפים ונספרים פעם אחת', JSON.parse(state.state.stringValue).issues['fan:js:a.1:x'].hits.length === 600 && queries >= 3, queries);
check('המצב נשאר קטן ממסמך Firestore', Math.max(...sizes) < 500e3);

console.log('reg-watch.js');
const src = fs.readFileSync(new URL('../reg-watch.js', import.meta.url), 'utf8');
function page(path = '/fan-register.html') {
  const L = {}, T = [], posts = [], w = { innerWidth: 390, addEventListener: (t, f) => { L[t] = f; } };
  const x = { window: w, location: { origin: 'https://yellowzone.co.il', hostname: 'yellowzone.co.il', pathname: path }, document: { visibilityState: 'visible' },
    sessionStorage: { getItem: () => 'hb_s' }, setTimeout: (f) => T.push(f), fetch: async (u, o) => { posts.push(JSON.parse(o.body)); return {}; } };
  vm.runInNewContext(src, x); return { w, L, T, posts, log: [] };
}
const O = 'https://yellowzone.co.il/';
let p = page();
p.L.error({ message: 'Uncaught TypeError: x is not a function', filename: O + 'google-signup.js?v=1', lineno: 12 });
p.w.YZRegWatch.start((ch) => p.log.push(ch));
check('שגיאה מלפני שהטופס עלה נשמרת ונרשמת', p.log[0] === 'jsErr:google-signup.12:TypeError_x_is_not_a_functi'.slice(0, 50) || /^jsErr:google-signup\.12:TypeError/.test(p.log[0]), p.log);
p.L.error({ message: 'Script error.' }); p.L.error({ message: 'boom', filename: 'https://other.com/a.js', lineno: 1 });
p.L.error({ message: 'Uncaught TypeError: x is not a function', filename: O + 'google-signup.js?v=1', lineno: 12 });
p.L.unhandledrejection({ reason: { message: 'denied', code: 'permission-denied', stack: 'at ' + O + 'a.js:1:2' } });
p.L.unhandledrejection({ reason: new TypeError('Failed to fetch') });
check('רעש, אתר אחר, כפולות ורשת לא נרשמים', p.log.length === 1, p.log);
p.L.unhandledrejection({ reason: { message: 'y is undefined', stack: 'TypeError\n at f (' + O + 'fan-register.html:2300:5)' } });
check('הבטחה שנפלה בקוד שלנו נרשמת', /^jsErr:fan-register\.2300:y_is/.test(p.log[1]), p.log);
for (let i = 0; i < 9; i++) p.L.error({ message: 'e' + i, filename: O + 'a.js', lineno: i });
check('עד 3 לביקור, ועד 50 תווים', p.log.length === 3 && p.log.every((l) => l.length <= 50));
p.T[0](); check('הטופס עלה → אין moduleDead', p.posts.length === 0);
p = page('/business.html'); p.T[0]();
check('הטופס לא עלה → moduleDead לשרת, עם הטופס הנכון', p.posts.length === 1 && p.posts[0].channel === 'moduleDead' && p.posts[0].blockId === 'bizForm', p.posts);
const { validateEvent } = await import('../worker/src/events.js');
check('השרת מקבל את האירוע', !!validateEvent(p.posts[0]));

console.log('חיבור');
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r/g, '');
for (const f of ['fan-register.html', 'business.html']) {
  const h = read(f), scripts = [...h.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  check(f + ': reg-watch ראשון', /^reg-watch\.js\?v=/.test(scripts[0]), scripts[0]);
  const mod = h.slice(h.indexOf('<script type="module">\n  import { db'));
  check(f + ': start בסוף קוד הטופס', /window\.YZRegWatch\?\.start\([^\n]+\n$/.test(mod.slice(0, mod.indexOf('</script>'))));
}
check('השרת מריץ את הבדיקה', /minute % 10 === 6[\s\S]{0,120}runRegAlerts/.test(read('worker/src/index.js')));

console.error = realErr;
console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
