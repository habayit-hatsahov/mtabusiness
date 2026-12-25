// §990 — מעבר בין "לא מנוי" ל"מנוי" אחרי שכבר נבחר ענף, בשני טופסי ההרשמה + התקיעה ב"מתחבר…".
//
// מריץ את fan-register.html ואת business.html **עצמם** ב-jsdom, עם Firebase מזויף ובלי רשת
// (סקריפטים חיצוניים לא נטענים, fetch נדחה) - שום דבר לא נכתב לנתונים האמיתיים.
//
//   node subswitch990.test.js                (jsdom מ-tests/node_modules)
//   JSDOM_PATH=... node subswitch990.test.js  (מ-worktree בלי node_modules)
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require(process.env.JSDOM_PATH || 'jsdom');

const ROOT = process.env.SRC_ROOT || path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '\n      ' + extra : '')); }
}

const DRAFT = '_hb_regDraft';
const FORMS = {
  fan: {
    file: 'fan-register.html', yes: 'subYesBtn', no: 'subNoBtn',
    sport: { football: 'sportFootballBtn', basketball: 'sportBasketballBtn', both: 'sportBothBtn' },
    verified: { football: 'verifiedFootballBtn', basketball: 'verifiedBasketballBtn' }, on: 'on',
    gate: 'subscriberSection', tier: 'subscriberTier', route: 'route-seatDetails', verifiedVal: 'verifiedSport',
    verifiedRow: 'verifiedSportToggleRow', status: 'submitStatus', rowsToHide: ['locationRow', 'routeBlock'],
    fill: { firstName: 'Test', lastName: 'Tester', phone: '0501234567', email: 'test@example.com', birthDateText: '01/01/1990' },
    seat: ['seatArea', 'seatBlock', 'seatRow', 'seatNumber'], inject: '',
  },
  biz: {
    file: 'business.html', yes: 'subYesChoice', no: 'subNoChoice',
    sport: { football: 'bizSportFootballChoice', basketball: 'bizSportBasketballChoice', both: 'bizSportBothChoice' },
    verified: { football: 'bizVerifiedFootballChoice', basketball: 'bizVerifiedBasketballChoice' }, on: 'selected',
    gate: 'bizGate', tier: 'bizTier', route: 'bizRoute-seatDetails', verifiedVal: 'bizVerifiedSport',
    verifiedRow: 'bizVerifiedFootballChoice', status: 'submitWait', rowsToHide: ['bizLocationRow'],
    fill: { ownerFirst: 'Test', ownerLast: 'Tester', ownerPhone: '0501234567', ownerEmail: 'test@example.com' },
    seat: ['bizSeatArea', 'bizSeatBlock', 'bizSeatRow', 'bizSeatNumber'],
    // הבדיקה היא על שלב 5 בלבד: שלבים 1-4 מסומנים תקינים, והמסך עובר ל-5
    inject: '\n;validateStep1=validateStep2=validateStep3=validateStep4=()=>true;showStep(5);window.__v5=validateOwnerVerification;',
  },
};

async function load(f, draft) {
  const html = read(f.file)
    // קבצים מקומיים שהטופס נשען עליהם מוטמעים בפנים (jsdom כאן לא טוען קבצים)
    .replace(/<script src="(categories|social-links|phone-check|email-domain-check|hours|cities|pexels)\.js[^"]*"[^>]*><\/script>/g, (m, n) => '<script>' + read(n + '.js').replace(/<\/script/g, '<\\/script') + '</' + 'script>')
    .replace(/<script type="module">([\s\S]*?)<\/script>/g, (m, body) =>
    '<script>(async()=>{try{' +
    body.replace(/^\s*import \{[^}]*\} from [^\n]*$/gm, '').replace(/\bimport\(/g, '__imp(') +
    f.inject + '\n;window.__modOk=true}catch(e){window.__modErr=e.stack}})()</' + 'script>');
  const writes = [], scrolls = [];
  const dom = new JSDOM(html, {
    url: 'https://example.test/' + f.file + '?embed=1', runScripts: 'dangerously',
    virtualConsole: new VirtualConsole(), pretendToBeVisual: true,
    beforeParse(w) {
      if (draft) w.localStorage.setItem(DRAFT, JSON.stringify(draft));
      const doc = { id: 'fakeid' };
      Object.assign(w, {
        db: {}, getStorageLazy: async () => ({}), attachImageGuard() {}, collection: (d, n) => n, doc: () => doc,
        addDoc: async (c, d) => { writes.push(d); return doc; }, setDoc: async (r, d) => { writes.push(d); },
        updateDoc: async () => {}, getDoc: async () => ({ exists: () => false }), serverTimestamp: () => 0,
        ref() {}, uploadBytesResumable() {}, getDownloadURL() {},
        __imp: async () => ({ db: {}, doc() {}, getDoc: async () => ({ exists: () => false }) }),
        fetch: () => Promise.reject(new Error('offline-test')), scrollTo() {},
        matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
      });
      w.AbortSignal.timeout = w.AbortSignal.timeout || (() => undefined);
      // ל-jsdom אין פריסה: נראות = אף אב אינו display:none
      const shown = (e) => { for (; e && e.nodeType === 1; e = e.parentElement) if (w.getComputedStyle(e).display === 'none') return false; return true; };
      w.__shown = shown;
      w.Element.prototype.getClientRects = function () { return shown(this) ? [{}] : []; };
      Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { configurable: true, get() { return shown(this) ? w.document.body : null; } });
      w.Element.prototype.scrollIntoView = function () { scrolls.push(this); };
    },
  });
  await sleep(120);
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  if (!w.__modOk) throw new Error(f.file + ' - המודול לא עלה: ' + w.__modErr);
  const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event('input', { bubbles: true })); $(id).dispatchEvent(new w.Event('change', { bubbles: true })); };
  Object.entries(f.fill).forEach(([k, v]) => set(k, v));
  if ($('ownerBirthYear')) { set('ownerBirthYear', '1990'); set('ownerBirthMonth', '1'); set('ownerBirthDay', '1'); }
  return {
    w, d, $, set, writes, scrolls, vis: (id) => w.__shown($(id)),
    click: (...ids) => ids.forEach((id) => $(id).click()),
    async submit() { scrolls.length = 0; $('submitBtn').click(); await sleep(60); },
    visibleErrors: () => [...d.querySelectorAll('.field-error')].filter((e) => e.style.display === 'block' && w.__shown(e)).map((e) => e.id),
    hiddenErrors: () => [...d.querySelectorAll('.field-error')].filter((e) => e.style.display === 'block' && !w.__shown(e)).map((e) => e.id),
  };
}

async function testForm(key) {
  const f = FORMS[key], S = f.sport;
  console.log('\n— ' + f.file + ' —');
  let p;

  p = await load(f); p.click(f.yes, S.football);
  ok('בקרה: מנוי ← כדורגל, השער ודרך האימות נפתחים', p.vis(f.gate) && p.vis(f.route));

  p = await load(f); p.click(f.no, S.football, f.yes);
  ok('לא מנוי ← כדורגל ← מנוי: השער ודרך האימות נפתחים', p.vis(f.gate) && p.vis(f.route));
  await p.submit();
  ok('  שליחה חסרה: כל השגיאות גלויות, והגלילה לשדה גלוי',
    p.hiddenErrors().length === 0 && p.visibleErrors().length > 0 && p.scrolls.length === 1 && p.w.__shown(p.scrolls[0]),
    'מוסתרות: ' + p.hiddenErrors() + ' · גלויות: ' + p.visibleErrors());

  p = await load(f); p.click(f.no, S.basketball, f.yes);
  ok('לא מנוי ← כדורסל ← מנוי: שדות האולם (12 + עליון/תחתון)',
    p.vis(f.gate) && p.vis(f.tier) && p.$(f.gate).options.length === 13 && p.$(f.verifiedVal).value === 'basketball');

  p = await load(f); p.click(f.no, S.both, f.yes);
  ok('לא מנוי ← שניהם ← מנוי: נשאל לאיזה ענף לאמת, בלי שער עדיין', p.vis(f.verifiedRow) && !p.vis(f.gate));
  p.click(f.verified.football);
  ok('  אחרי בחירת ענף לאימות השער נפתח', p.vis(f.gate) && p.vis(f.route));

  p = await load(f); p.click(f.yes, S.football); p.set(f.gate, '7'); p.click(f.no);
  ok('מנוי ← לא מנוי: שדות המנוי נסגרים', !p.vis(f.gate) && !p.vis(f.route));
  p.click(f.yes);
  ok('  וחזרה למנוי שומרת על השער שנבחר', p.vis(f.gate) && p.$(f.gate).value === '7');

  p = await load(f); p.click(f.yes, S.football, f.no, S.basketball, f.yes);
  ok('ענף שהוחלף בזמן "לא מנוי" מתעדכן גם באימות',
    p.$(f.verifiedVal).value === 'basketball' && p.vis(f.tier) && p.$(f.gate).options.length === 13);

  p = await load(f); p.click(f.yes, S.both, f.verified.basketball, f.no, f.yes);
  ok('"שניהם" + ענף אימות נשמרים במעבר הלוך-חזור',
    p.$(f.verifiedVal).value === 'basketball' && p.$(f.verified.basketball).classList.contains(f.on) && p.vis(f.gate));

  p = await load(f); p.click(f.yes, S.both, f.verified.basketball, S.football, f.no, S.both, f.yes);
  ok('ענף האימות המסומן תמיד זהה לערך שנשלח',
    p.$(f.verified[p.$(f.verifiedVal).value] || f.gate).classList.contains(f.on) || p.$(f.verifiedVal).value === '');

  // מסלול מלא דרך המעבר: עובר את הבדיקה ובאמת נשלח
  p = await load(f); p.click(f.no, S.football, f.yes);
  const reachable = p.vis(f.gate) && p.vis(f.route);   // אדם ממלא רק מה שהוא רואה
  p.set(f.gate, '7'); p.click(f.route);
  f.seat.forEach((id, i) => p.set(id, String(i + 1)));
  if (key === 'fan') {
    await p.submit(); await sleep(400);
    const rec = p.writes.find((x) => x && x.firstName);
    ok('טופס מלא אחרי המעבר נשלח, עם השער והמסלול',
      reachable && rec && rec.isSubscriber === true && rec.subscriberSection === '7' && rec.verifyMethod === 'seatDetails' && rec.verifiedSport === 'football',
      JSON.stringify(p.visibleErrors()));
  } else {
    ok('שלב 5 מלא אחרי המעבר עובר את הבדיקה', reachable && p.w.__v5() === true, JSON.stringify(p.visibleErrors()));
  }

  if (key === 'fan') {   // §1034 - בלי "האם היית מנוי בעבר?"; השער נשאר חובה לכל מנוי, בכל דרך אימות
    p = await load(f); p.click(f.yes, S.basketball, 'route-subNumber'); p.set('subscriberNumber', '4827193');
    await p.submit(); await sleep(400);
    ok('מנוי עם מספר מנוי: בלי שער ויציע נעצר, והשגיאה גלויה', ['err-subscriberSection', 'err-subscriberTier'].every((e) => p.visibleErrors().includes(e)) && !p.writes.some((x) => x && x.firstName));
    p = await load(f); p.click(f.yes, S.football, 'route-subNumber'); p.set(f.gate, '7'); p.set('subscriberNumber', '4827193');
    await p.submit(); await sleep(400);
    let rec = p.writes.find((x) => x && x.firstName);
    ok('  ועם שער נשלח, והשער נשמר', rec && rec.subscriberSection === '7' && rec.subscriberNumber === '4827193' && !('wasSubscriber' in rec), JSON.stringify(p.visibleErrors()));
    p = await load(f); p.click(f.no, S.football);
    ok('לא מנוי: אין שאלה על מנוי בעבר', p.vis('nonSubFields') && !p.$('wasSubscriber') && !/מנוי בעבר/.test(p.$('nonSubFields').textContent));
    await p.submit();
    ok('  ונשארו רק תמונה ופרופיל', p.visibleErrors().slice().sort().join() === 'err-facebookUrl,err-fansPhoto', String(p.visibleErrors()));
    p = await load(f, { isSubscriber: 'no', fanSport: 'football', wasSubscriber: 'yes', facebookUrl: 'https://www.instagram.com/someone' });
    ok('טיוטה ישנה עם התשובה שהוסרה נפתחת כרגיל', p.vis('nonSubFields') && p.$('fanSport').value === 'football' && /someone/.test(p.$('facebookUrl').value));
  }

  // רשת ביטחון: גם אם שדה חובה יישאר מוסתר בעתיד מסיבה אחרת - לא שותקים
  p = await load(f); p.click(f.yes, S.football);
  f.rowsToHide.forEach((id) => { p.$(id).classList.remove('show'); p.$(id).style.display = 'none'; });
  await p.submit();
  ok('שגיאה רק בשדה מוסתר: מוצגת הודעה ליד כפתור השליחה, וגוללים אליה',
    p.vis(f.status) && /לא נשלחה/.test(p.$(f.status).textContent) && p.scrolls.includes(p.$(f.status)),
    'טקסט: ' + JSON.stringify(p.$(f.status).textContent));
  f.rowsToHide.forEach((id) => { p.$(id).style.display = ''; });
  p.click(S.football); await p.submit();
  ok('  וההודעה יורדת כשהשגיאה גלויה', !/לא נשלחה/.test(p.$(f.status).textContent) || !p.vis(f.status));
}

// ── Google: "מתחבר…" שלא נגמר ─────────────────────────────────────────────────────────────
async function testGoogle() {
  console.log('\n— native-google.js —');
  const SPEED = 100;   // 5 שנ' → 50ms
  async function run(plugin) {
    const dom = new JSDOM('<div id="h"></div>', { url: 'https://example.test/', runScripts: 'outside-only', virtualConsole: new VirtualConsole() });
    const w = dom.window, calls = [], fails = [], creds = [];
    const st = w.setTimeout.bind(w); w.setTimeout = (fn, ms) => st(fn, ms / SPEED);
    w.Capacitor = { Plugins: { GoogleSignIn: {} }, nativePromise: (p, m) => { calls.push(m); return plugin(m, calls); } };
    w.eval(read('native-google.js'));
    w.YZNativeGoogle.renderButton(w.document.getElementById('h'), { onCredential: (r) => creds.push(r), onFail: (t) => fails.push(t) });
    const btn = w.document.querySelector('.yz-ng-btn'), msg = w.document.querySelector('.yz-ng-msg');
    return { btn, msg, calls, fails, creds };
  }
  let g = await run(() => new Promise(() => {}));
  g.btn.click(); await sleep(20);
  ok('בזמן ההמתנה מוצג "מתחבר…"', g.msg.textContent === 'מתחבר…' && g.btn.disabled);
  await sleep(350);
  ok('הכנה שלא חוזרת: תוך 5 שנ\' הכפתור משתחרר עם הודעה', !g.btn.disabled && g.msg.textContent !== 'מתחבר…' && g.msg.classList.contains('show'), g.msg.textContent);
  ok('  והכשל נרשם', g.fails.length === 1 && /^init_failed/.test(g.fails[0]), String(g.fails));
  g.btn.click(); await sleep(20);
  ok('  ולחיצה נוספת מנסה הכנה מחדש', g.calls.filter((c) => c === 'initialize').length === 2);

  g = await run((m) => m === 'initialize' ? Promise.resolve() : new Promise((r) => setTimeout(() => r({ idToken: 'tok' }), 400)));
  g.btn.click(); await sleep(600);
  ok('בחירת חשבון ארוכה (40 שנ\') לא נקטעת', g.creds.length === 1 && g.creds[0].credential === 'tok' && g.fails.length === 0, String(g.fails));

  // §1003 — הטופס בתוך welcome.html (iframe). באנדרואיד יש גשר גם במסגרת, אבל הוא לא עונה לעולם.
  async function framed(localBridge, parentBridge) {
    const dom = new JSDOM('<iframe id="f"></iframe>', { url: 'https://example.test/', runScripts: 'outside-only', virtualConsole: new VirtualConsole() });
    const top = dom.window, w = top.document.getElementById('f').contentWindow, local = [], parent = [], creds = [];
    const cap = (log, answer) => ({ Plugins: { GoogleSignIn: {} }, nativePromise: (p, m) => { log.push(m); return answer ? Promise.resolve(m === 'signIn' ? { idToken: 'tok' } : {}) : new Promise(() => {}); } });
    if (parentBridge) top.Capacitor = cap(parent, true);
    if (localBridge) w.Capacitor = cap(local, false);
    w.eval(read('native-google.js'));
    const h = w.document.createElement('div'); w.document.body.appendChild(h);
    w.YZNativeGoogle.renderButton(h, { onCredential: (r) => creds.push(r) });
    h.querySelector('.yz-ng-btn').click(); await sleep(60);
    return { local, parent, creds, btn: h.querySelector('.yz-ng-btn') };
  }
  g = await framed(true, true);
  ok('במסגרת באנדרואיד: הקריאה הולכת לדף העליון והכניסה מצליחה', g.creds.length === 1 && g.parent.join() === 'initialize,signIn' && !g.btn.disabled, 'parent=' + g.parent + ' local=' + g.local);
  ok('  והגשר של המסגרת לא נקרא', g.local.length === 0, String(g.local));
  g = await framed(false, true);
  ok('במסגרת באייפון (אין גשר מקומי): הכניסה מצליחה', g.creds.length === 1);
}

(async () => {
  const only = process.argv[2];
  for (const [k, fn] of [['fan', () => testForm('fan')], ['biz', () => testForm('biz')], ['google', testGoogle]]) {
    if (only && only !== k) continue;
    try { await fn(); } catch (e) { fail++; console.log('  ✗ נפל: ' + e.stack); }
  }
  console.log(`\n${pass} עברו, ${fail} נכשלו`);
  process.exit(fail ? 1 : 0);
})();
