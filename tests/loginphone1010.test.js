// בדיקת §1010 — מספר טלפון לא תקין במסך הכניסה: ההודעה מיידית, ושום בקשה לא יוצאת.
// מריץ את הקוד והשדות של welcome.html עצמו ב-jsdom (רק הקטעים של הכניסה), בלי רשת.
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const html = read('welcome.html');
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };
const cut = (a, b, from = 0) => { const i = html.indexOf(a, from); const j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('לא נמצא: ' + a); return html.slice(i, j); };

const classic = html.indexOf('window.heroLogin = function ()'), mod = html.indexOf('window.heroLogin = async function');
const FIELDS = cut('<div class="code-path" id="heroCodePath">', '<!-- ── §322 — "לא מצליחים');
const CHECK = cut('window.heroHideErr = function', '\n};\n', 0) + '\n};\n' + cut('window.heroPhoneCheck = function', '\n};\n') + '\n};\n' + cut('window.heroToggleForgot = function', '\n};\n') + '\n};\n';
const CLASSIC = cut('window.heroLogin = function ()', '// ══ §425');
// במודול מריצים רק את תחילת הפונקציות (עד "בודק..."/"שולח...") - משם והלאה זו כבר בקשה לשרת
const MOD = cut('window.heroLogin = async function', "  const btn = document.getElementById('heroLoginBtn');", mod) + "  window.__sent.push('login'); };\n" +
  cut('window.heroRequestResend = async function', "  const btn = document.getElementById('heroForgotBtn');") + "  window.__sent.push('resend'); };\n";

function page(kind, withCheck = true) {
  const d = new JSDOM('<body>' + FIELDS + '</body>', { runScripts: 'outside-only' });
  // onclick/oninput שבמרקאפ דורשים dangerously; ה-HTML הוא שלנו ואין בו סקריפטים חיצוניים
  const w = new JSDOM('<body>' + FIELDS + '</body>', { runScripts: 'dangerously' }).window; d.window.close();
  w.__sent = [];
  w.eval((withCheck ? read('phone-check.js') : '') + "\nvar _hbLoginVia; function heroShowErr(m){const e=document.getElementById('heroLoginErr');e.textContent=m;e.classList.add('show')}\n" + CHECK +
    (kind === 'module' ? MOD : "function heroQueueUntilReady(f){window.__sent.push(f==='_hbPendingLogin'?'login':'resend')}\n" + CLASSIC));
  const $ = (id) => w.document.getElementById(id);
  return { w, $, sent: w.__sent,
    type: (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event('input', { bubbles: true })); },
    leave: (id) => $(id).dispatchEvent(new w.Event('change', { bubbles: true })),
    msg: (id) => ($(id).classList.contains('show') ? $(id).textContent : '') };
}

for (const kind of ['classic', 'module']) {
  console.log(kind === 'classic' ? 'לפני שהמודול נטען' : 'אחרי שהמודול נטען');
  for (const [field, err, btn, what] of [['heroPhoneInput', 'heroPhoneErr', 'heroLoginBtn', 'login'], ['heroForgotPhoneInput', 'heroForgotPhoneErr', 'heroForgotBtn', 'resend']]) {
    let p = page(kind); p.$('heroCodeInput').value = '123456';
    p.type(field, '05012'); ok(what + ': באמצע הקלדה אין הודעה', p.msg(err) === '');
    p.leave(field); ok(what + ': יצאו מהשדה, קצר מדי', /קצר מדי/.test(p.msg(err)), p.msg(err));
    p.type(field, '05012345678'); ok(what + ': ספרה מיותרת - מיד, תוך כדי הקלדה', /ארוך מדי/.test(p.msg(err)), p.msg(err));
    p.$(btn).click(); ok(what + ': הלחיצה לא שולחת כלום', p.sent.length === 0 && !p.$(btn).disabled, p.sent);
    p.type(field, '0501234567'); ok(what + ': תיקנו - ההודעה נעלמת', p.msg(err) === '');
    p.$(btn).click(); ok(what + ': מספר תקין נשלח', p.sent.join() === what, p.sent);
    p = page(kind); p.$('heroCodeInput').value = '123456'; p.$(field).value = '0651234567'; p.$(btn).click();
    ok(what + ': קידומת שלא קיימת נעצרת בלחיצה', p.sent.length === 0 && /לא תקין/.test(p.msg(err)), p.msg(err));
    for (const v of ['050-1234567', '+972501234567', '+972 50-123-4567', '031234567']) { p = page(kind); p.$('heroCodeInput').value = '123456'; p.type(field, v); p.leave(field); p.$(btn).click(); ok(what + ': תקין ' + v, p.sent.length === 1 && !p.msg(err), p.msg(err)); }
    p = page(kind); p.$(btn).click(); ok(what + ': ריק - ההודעה הקיימת', p.sent.length === 0 && p.msg(err) === '' && /נא להזין מספר/.test(p.msg('heroLoginErr') + p.msg('heroForgotMsg')));
    p = page(kind, false); p.$('heroCodeInput').value = '123456'; p.type(field, '05012345678'); p.$(btn).click();
    ok(what + ': phone-check.js לא נטען - לא חוסמים', p.sent.length === 1);
    ok(what + ': מילוי אוטומטי בינלאומי לא נחתך', +p.$(field).getAttribute('maxlength') >= '+972 50-123-4567'.length);
  }
}
const p = page('module'); p.$('heroPhoneInput').value = '05012345678'; p.$('heroForgotToggle').click();
ok('"שכחתי את הקוד" עם מספר שגוי - ההודעה מחכה שם', /ארוך מדי/.test(p.msg('heroForgotPhoneErr')));
ok('welcome.html טוען את phone-check.js', /<script src="phone-check\.js"/.test(html));
ok('ההודעה לא חושפת אם המספר רשום', !/רשום/.test(cut('window.heroPhoneCheck = function', '\n};\n')));
console.log(`\n${pass} עברו, ${fail} נכשלו`); process.exit(fail ? 1 : 0);
