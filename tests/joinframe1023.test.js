// §1023 - חלון ההרשמה לא נשאר לבן: סימן טעינה, ניסיון נוסף לבד, הודעה וכפתור, ופתיחה חוזרת שטוענת מחדש.
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'welcome.html'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('לא נמצא: ' + a); return html.slice(i, j); };
const code = cut('function openJoinModal(opts)', '// ── §668');
let pass = 0, fail = 0;
const is = (n, a, b) => { if (a === b) pass++; else { fail++; console.log('✗', n, '| קיבלנו', a, '| ציפינו', b); } };

function make() {
  const cls = () => { const s = new Set(); return { add: (x) => s.add(x), remove: (x) => s.delete(x), contains: (x) => s.has(x) }; };
  const state = { loads: 0, reused: 0, logs: [], tick: null, ready: false, started: false };
  const mk = () => ({
    attrs: {}, cloneNode() { const n = mk(); Object.assign(n.attrs, this.attrs); n.isNew = true; return n; }, replaceWith(n) { n.isNew = false; els.joinFrame = n; }, getAttribute(k) { return this.attrs[k] || null; }, removeAttribute(k) { delete this.attrs[k]; },
    set src(v) { this.attrs.src = v; state.loads++; if (!this.isNew) state.reused++; }, get src() { return this.attrs.src; },
    contentWindow: { location: { get href() { return state.started || state.ready ? 'https://x/fan-register.html' : 'about:blank'; }, replace() { state.loads++; state.reused++; } }, getComputedStyle: () => ({ display: 'none' }) },
    get contentDocument() { return { readyState: 'loading', body: { textContent: '' }, getElementById: (id) => (state.ready && id === 'submitBtn' ? {} : null) }; },
  });
  const els = { joinFrame: mk(), joinOverlay: { classList: cls() }, joinWait: { classList: cls(), hidden: true } };
  const ctx = {
    document: { getElementById: (id) => els[id], body: { style: {} }, hidden: false }, location: { href: 'https://x/welcome.html' }, navigator: { onLine: true },
    URL, Date, setInterval: (f) => { state.tick = f; return 1; }, clearInterval: () => { state.tick = null; }, yzPushModalState() {},
  };
  ctx.window = { logEvent: (t, d) => state.logs.push(d.channel || t) };
  vm.createContext(ctx); vm.runInContext(code, ctx);
  return { ctx, els, state, run: (n) => { for (let i = 0; i < n && state.tick; i++) state.tick(); } };
}

{ // תקין
  const t = make(); t.ctx.openJoinModal();
  is('סימן טעינה מוצג', t.els.joinWait.hidden, false); is('טעינה אחת', t.state.loads, 1);
  t.state.ready = true; t.run(1); is('הטופס עלה: הסימן ירד', t.els.joinWait.hidden, true); is('המעקב נעצר', t.state.tick, null);
  t.ctx.openJoinModal(); is('פתיחה חוזרת לא מוחקת מה שמולא', t.state.loads, 1); is('ובלי סימן טעינה', t.els.joinWait.hidden, true);
}
{ // נתקע ואז עלה
  const t = make(); t.ctx.openJoinModal(); t.run(29); is('לפני 6 שניות: בלי ניסיון נוסף', t.state.loads, 1);
  t.run(1); is('אחרי 6 שניות: ניסיון נוסף', t.state.loads, 2); t.state.ready = true; t.run(1);
  is('נרשם שהניסיון עזר', t.state.logs.join().includes('frameRetryOk'), true); is('בלי התראת תקלה', t.state.logs.join().includes('moduleDead'), false);
}
{ // רשת איטית
  const t = make(); t.ctx.openJoinModal(); t.state.started = true; t.run(59); is('הדף כבר מגיע: לא קוטעים לפני 12 שניות', t.state.loads, 1);
}
{ // לא עולה בכלל
  const t = make(); t.ctx.openJoinModal(); t.run(80); is('הודעה וכפתור', t.els.joinWait.classList.contains('fail'), true);
  is('התראה אחת לשרת', t.state.logs.filter((x) => x === 'moduleDead:frame').length, 1); t.run(100); is('ורק אחת', t.state.logs.filter((x) => x === 'moduleDead:frame').length, 1);
  const n = t.state.loads; t.ctx.yzJoinRetry(); is('הכפתור טוען שוב', t.state.loads, n + 1); is('וההודעה יורדת', t.els.joinWait.classList.contains('fail'), false);
  t.els.joinOverlay.classList.remove('open'); t.run(1); is('נסגר: המעקב נעצר', t.state.tick, null);
  t.ctx.openJoinModal(); is('פתיחה חוזרת אחרי תקיעה טוענת מחדש', t.state.loads, n + 2);
}
{ // §1028 - אף טעינה לא רצה במסגרת קיימת: אחרת ✕ מחזיר את הטופס הקודם במקום לסגור
  const t = make(); t.ctx.openJoinModal(); t.state.ready = true; t.run(1);
  t.ctx.openJoinModal({ resume: true }); t.ctx.openJoinModal({ fresh: true }); t.ctx.yzJoinRetry();
  is('4 טעינות', t.state.loads, 4); is('כולן במסגרת חדשה', t.state.reused, 0);
  is('resume נשמר בכתובת', /resume=1/.test(html.slice(html.indexOf('function openJoinModal'))), true);
  is('ואין השמת src למסגרת הקיימת בשום מקום', /joinFrame'\)\.src\s*=|\bf\.removeAttribute\('src'\)/.test(html), false);
}
{ // ברקע / בלי קליטה
  const t = make(); t.ctx.openJoinModal(); t.ctx.document.hidden = true; t.run(200); is('ברקע לא נספר', t.state.loads, 1);
  const o = make(); o.ctx.navigator.onLine = false; o.ctx.openJoinModal(); o.run(80); is('בלי קליטה: הודעה', o.els.joinWait.classList.contains('fail'), true); is('ובלי התראת תקלה', o.state.logs.includes('moduleDead:frame'), false);
}
console.log(`${fail ? '✗' : '✓'} ${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
