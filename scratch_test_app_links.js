// §499 — בדיקות ל-app-links.js: הקוד נטען מהקובץ עצמו, הגשר של Capacitor מדומה.
// הרצה: node scratch_test_app_links.js
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/app-links.js', 'utf8');
let fail = 0;
const eq = (n, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) fail++; console.log(ok ? 'OK  ' : 'FAIL', n, ok ? '' : `got ${JSON.stringify(g)} want ${JSON.stringify(w)}`); };

// session = sessionStorage משותף בין טעינות-דף באותה הפעלה של האפליקציה
async function load({ capacitor = true, plugin = true, launchUrl = null, ua = 'YellowZoneApp', session = {}, path = null, hook = null, win = {}, ready = 'complete' } = {}) {
  const nav = [], loads = [];
  let listener = null;
  const link = { attrs: { target: '_blank' }, removeAttribute(k) { delete this.attrs[k]; } };
  const env = {
    window: Object.assign({ addEventListener(n, f) { if (n === 'load') loads.push(f); } }, win),
    navigator: { userAgent: ua },
    document: { readyState: ready, querySelectorAll: (q) => (q.startsWith('a.menu-add-biz') && link.attrs.target ? [link] : []), addEventListener() {} },
    location: path ? { pathname: path, get href() { return 'https://yellowzone.co.il' + path; }, set href(u) { nav.push(u); } } : { set href(u) { nav.push(u); } },
    sessionStorage: { getItem: (k) => (k in session ? session[k] : null), setItem: (k, v) => { session[k] = String(v); }, removeItem: (k) => { delete session[k]; } },
    URL, JSON, Date,
  };
  if (hook) env.window.yzOpenSharedBiz = hook;
  if (capacitor) env.window.Capacitor = {
    isPluginAvailable: (p) => plugin && p === 'App',
    addListener: (p, ev, cb) => { if (p === 'App' && ev === 'appUrlOpen') listener = cb; },
    nativePromise: (p, m) => (p === 'App' && m === 'getLaunchUrl' ? Promise.resolve(launchUrl ? { url: launchUrl } : {}) : Promise.reject(new Error('x'))),
  };
  new Function(...Object.keys(env), src)(...Object.values(env));
  await new Promise((r) => setTimeout(r, 5));
  return { win: env.window, fireLoad: () => loads.forEach((f) => f()), nav, fire: (url) => listener && listener({ url }), hasListener: () => !!listener, link };
}

const BIZ = 'https://yellowzone.co.il/open?biz=' + encodeURIComponent('שחר-גייזר');
const TARGET = 'home.html?biz=' + encodeURIComponent('שחר-גייזר');

(async () => {
  let t = await load();
  t.fire(BIZ);
  eq('warm: business link → card', t.nav, [TARGET]);

  t = await load();
  t.fire('https://yellowzone.co.il/download?src=mail');
  eq('warm: /download (mail button) → stays where it is', t.nav, []);

  t = await load();
  t.fire('https://evil.example/open?biz=x');
  eq('other domain → ignored', t.nav, []);

  t = await load();
  t.fire('https://yellowzone.co.il/open.html?biz=x');
  eq('/open.html also works', t.nav, ['home.html?biz=x']);

  // הפעלה קרה: גם getLaunchUrl וגם appUrlOpen מוסרים את אותה כתובת
  const s = {};
  t = await load({ launchUrl: BIZ, session: s });
  t.fire(BIZ);
  eq('cold start: navigates exactly once', t.nav, [TARGET]);
  t = await load({ launchUrl: BIZ, session: s });
  eq('next page in same launch: launch URL not replayed', t.nav, []);

  t = await load({ plugin: false, launchUrl: BIZ });
  eq('no plugin (old build): nothing, no listener', [t.nav, t.hasListener()], [[], false]);

  t = await load({ capacitor: false, ua: 'Mozilla' });
  eq('browser: add-business link keeps target=_blank', t.link.attrs.target, '_blank');

  // §591 — כבר בדף הבית: פותחים במקום, בלי טעינה שנייה
  let got = [];
  t = await load({ path: '/home.html', hook: (b) => { got.push(b); return true; } });
  t.fire(BIZ);
  eq('§591 on home: card opened in place, no reload', [t.nav, got], [[], ['שחר-גייזר']]);
  t = await load({ path: '/home', hook: () => true });
  t.fire(BIZ);
  eq('§591 on /home (no .html): also in place', t.nav, []);
  t = await load({ path: '/home.html', hook: () => false });
  t.fire(BIZ);
  eq('§591 business not found → regular navigation', t.nav, [TARGET]);
  t = await load({ path: '/home.html', hook: () => { throw new Error('x'); } });
  t.fire(BIZ);
  eq('§591 hook throws → regular navigation', t.nav, [TARGET]);
  got = [];
  t = await load({ path: '/welcome.html', hook: (b) => { got.push(b); return true; } });
  t.fire(BIZ);
  eq('§591 on welcome: hook not called, target handed over', [t.nav, got, t.win._yzLinkTarget], [[], [], TARGET]);
  t = await load({ path: '/home.html' });
  t.fire(BIZ);
  eq('§591 home without the hook (old cached page) → navigation', t.nav, [TARGET]);
  t = await load({ path: '/home.html', hook: () => true });
  t.fire('https://yellowzone.co.il/open?conv=abc');
  eq('§591 conversation link from home → profile as before', t.nav, ['profile.html?conv=abc']);

  // §833ב - welcome לא מנווט: היעד נמסר ל-_yzLinkTarget, וההפניה היחידה היא של welcome
  const GO = 'https://yellowzone.co.il/go?wk=fan', IOS = 'com.googleusercontent.apps.459607487972-aoig6ldhm1d9jotvqcl2t10n5h8he473://open?wk=fan';
  for (const u of [GO, IOS]) {
    t = await load({ path: '/welcome.html', launchUrl: u });
    eq('§833b welcome: no navigation, target handed over', [t.nav, t.win._yzLinkTarget], [[], 'home.html?wk=fan']);
  }
  const s2 = {};
  t = await load({ path: '/welcome.html', launchUrl: GO, session: s2, win: { _yzGoingHome: true } });
  eq('§833b welcome already leaving: nothing cancelled', [t.nav, !!s2.yz_next_target], [[], true]);
  const deep = [];
  t = await load({ path: '/home.html', launchUrl: GO, session: s2, win: { WK: { deep: (k) => { deep.push(k); return true; } } } });
  eq('§833b then home opens it once, in place', [t.nav, deep, s2.yz_next_target || ''], [[], ['fan'], '']);
  t = await load({ path: '/home.html', ready: 'loading' });
  t.win.yzOpenTarget('/profile.html?conv=1');
  const before = t.nav.slice(); t.fireLoad(); await new Promise((r) => setTimeout(r, 5));
  eq('§833b page still loading: waits for load', [before, t.nav], [[], ['/profile.html?conv=1']]);

  // §851 - /go?wk=map
  const IOSMAP = 'com.googleusercontent.apps.459607487972-aoig6ldhm1d9jotvqcl2t10n5h8he473://open?wk=map';
  let maps = 0, wkd = [];
  t = await load({ path: '/home.html', win: { yzOpenMap: () => { maps++; return true; }, WK: { deep: (k) => { wkd.push(k); return true; } } } });
  t.fire('https://yellowzone.co.il/go?wk=map');
  eq('§851 on home: map opened in place, carousel untouched', [maps, wkd, t.nav], [1, [], []]);
  t = await load({ path: '/home.html', launchUrl: IOSMAP, win: { yzOpenMap: () => { maps++; return true; } } });
  eq('§851 iPhone scheme cold start on home: map in place', [maps, t.nav], [2, []]);
  t = await load({ path: '/home.html', win: { WK: { deep: () => true } } });
  t.fire('https://yellowzone.co.il/go?wk=map');
  eq('§851 old cached home without hook → navigation', t.nav, ['home.html?wk=map']);
  const s3 = {};
  t = await load({ path: '/welcome.html', session: s3 });
  t.fire('https://yellowzone.co.il/go?wk=map');
  eq('§851 welcome: target handed over', [t.nav, t.win._yzLinkTarget], [[], 'home.html?wk=map']);

  // §857 - הזמנה לליגת חברים + קישור להודעה של ליגת הניחושים
  const LG = 'https://yellowzone.co.il/go?league=hc2763', opened = [];
  t = await load(); t.fire(LG);
  eq('§857 invite from another page → home with the code', t.nav, ['home.html?league=HC2763']);
  t = await load({ path: '/home.html', win: { yzOpenPred: (q) => { opened.push(q); return true; } } });
  t.fire(LG); t.win.yzOpenTarget('/home.html?pred=m1');
  eq('§857 on home: opened in place', [t.nav, opened], [[], [{ league: 'HC2763', pred: '' }, { league: '', pred: 'm1' }]]);
  t = await load({ path: '/home.html' }); t.fire(LG);
  eq('§857 old cached home without hook → navigation', t.nav, ['home.html?league=HC2763']);
  t = await load(); t.fire('https://yellowzone.co.il/go?league=<script>');
  eq('§857 bad code ignored', t.nav, []);

  // §1047 - תזכורת שפותחת אתגר מסוים
  const op2 = [], s4 = {};
  t = await load({ path: '/home.html', session: s4, win: { yzOpenPred: (q) => { op2.push(q); return true; } } });
  t.win.yzOpenTarget('/home.html?pred=yl&go=quiz&mi=pred_m1_remind_123'); t.win.yzOpenTarget('/home.html?pred=yl');
  eq('§1047 on home: challenge opened in place', [t.nav, op2, JSON.parse(s4.hb_push_open || '{}').id], [[], [{ league: '', pred: 'yl', go: 'quiz' }, { league: '', pred: 'yl' }], 'pred_m1_remind_123']);
  t = await load({ path: '/profile.html' }); t.win.yzOpenTarget('/home.html?pred=yl&go=guess&mi=pred_m1_remind_123'); await new Promise((r) => setTimeout(r, 5));
  eq('§1047 from another page → home with the challenge', t.nav, ['/home.html?pred=yl&go=guess']);

  console.log(fail ? `${fail} FAILED` : 'all passed');
  process.exit(fail ? 1 : 0);
})();
