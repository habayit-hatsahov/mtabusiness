// §536 — splash-photo.js: מסך פתיחה עם תמונה מתחלפת. מריץ את הקובץ החי בתוך jsdom.
// הרצה: node scratch_test_splash_photo.js
// ⚠️ userAgent של jsdom לא נקבע בצורה אמינה (ר' זיכרון §446) – "באפליקציה" מדומה ב-?splashtest=1.
const path = require('path');
const fs = require('fs');
const { JSDOM } = require(path.join(__dirname, 'tests', 'node_modules', 'jsdom'));
const SRC = fs.readFileSync(path.join(__dirname, 'splash-photo.js'), 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// עמוד חדש; storage = {ls, ss} מועבר בין "עמודים" (jsdom לא חולק storage בין מופעים)
function page({ app = true, storage = { ls: {}, ss: {} } } = {}) {
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
    url: 'https://yellowzone.co.il/welcome.html' + (app ? '?splashtest=1' : ''), runScripts: 'outside-only',
  });
  const w = dom.window;
  for (const [k, v] of Object.entries(storage.ls)) w.localStorage.setItem(k, v);
  for (const [k, v] of Object.entries(storage.ss)) w.sessionStorage.setItem(k, v);
  w.eval(SRC);
  const dump = () => {
    const o = { ls: {}, ss: {} };
    for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); o.ls[k] = w.localStorage.getItem(k); }
    for (let i = 0; i < w.sessionStorage.length; i++) { const k = w.sessionStorage.key(i); o.ss[k] = w.sessionStorage.getItem(k); }
    return o;
  };
  const el = () => w.document.getElementById('yzSplashPhoto');
  const img = () => el() && el().querySelector('img');
  const load = () => { const i = img(); if (i && i.onload) i.onload(); };
  return { w, el, img, load, dump };
}
const CFG = (urls, enabled = true) => JSON.stringify({ enabled, urls, at: Date.now() });   // §1027 at = מתי הרשימה התעדכנה

let pass = 0, fail = 0;
function ok(name, cond) { if (cond) pass++; else fail++; console.log((cond ? '✅ ' : '❌ ') + name); }

(async () => {
  // 1. דפדפן רגיל – כלום
  {
    const p = page({ app: false, storage: { ls: { yz_splash_cfg: CFG(['a.jpg', 'b.jpg']) }, ss: {} } });
    ok('דפדפן: אין שכבה', !p.el());
    ok('דפדפן: המונה לא זז', p.dump().ls.yz_splash_idx === undefined);
    p.w.yzSplashPhotoStore({ enabled: true, items: [{ url: 'x.jpg', on: true }] });
    ok('דפדפן: store לא שומר', JSON.parse(p.dump().ls.yz_splash_cfg).urls[0] === 'a.jpg');
  }
  // 2. אפליקציה בלי רשימה (התקנה טרייה / בלי קליטה) – §1038 התמונה של היום, מיד
  {
    const p = page();
    ok('בלי רשימה: התמונה של היום, מיד', p.img() && /yl-launch-3\.jpg$/.test(p.img().src));
    p.w.yzSplashPhotoDone();
    ok('בלי רשימה: יורדת כשהדף מוכן, ומסומן done', p.dump().ss.yz_splash_done === '1');
  }
  // 3. כבוי (enabled:false) – כלום
  {
    const p = page({ storage: { ls: { yz_splash_cfg: CFG(['a.jpg'], false) }, ss: {} } });
    ok('כבוי: אין שכבה', !p.el());
  }
  // 4. הבאה בתור + מינימום 1.5 שנ'
  {
    const p = page({ storage: { ls: { yz_splash_cfg: CFG(['a.jpg', 'b.jpg', 'c.jpg']), yz_splash_idx: '1' }, ss: {} } });
    ok('תור: התמונה השנייה', p.img() && /b\.jpg$/.test(p.img().src));
    ok('תור: המונה התקדם ל-2', p.dump().ls.yz_splash_idx === '2');
    p.load();
    ok('נטענה: גלויה', p.img().style.opacity === '1');
    p.w.yzSplashPhotoDone();
    await wait(300);
    ok('done אחרי 0.3 שנ\': עדיין על המסך', p.el() && p.el().style.opacity !== '0');
    await wait(1400);
    ok('אחרי 1.5 שנ\': יורדת', !p.el() || p.el().style.opacity === '0');
  }
  // 5. סוף הרשימה – חוזר להתחלה
  {
    const p = page({ storage: { ls: { yz_splash_cfg: CFG(['a.jpg', 'b.jpg']), yz_splash_idx: '1' }, ss: {} } });
    ok('מעגל: b ואז המונה 0', /b\.jpg$/.test(p.img().src) && p.dump().ls.yz_splash_idx === '0');
  }
  // 6. הדף מוכן לפני שהתמונה נטענה – לא מחכים לה, והיא לא קופצת אחר כך
  {
    const p = page({ storage: { ls: { yz_splash_cfg: CFG(['a.jpg']) }, ss: {} } });
    p.w.yzSplashPhotoDone();
    ok('לא נטענה: יורדת מיד', p.el().style.opacity === '0');
    p.load();
    ok('לא נטענה: לא מופיעה באיחור', p.img().style.opacity !== '1');
  }
  // 7. welcome → home באותה פתיחה: אותה תמונה, המונה לא זז שוב, הזמן ממשיך
  {
    const a = page({ storage: { ls: { yz_splash_cfg: CFG(['a.jpg', 'b.jpg']), yz_splash_idx: '0' }, ss: {} } });
    a.load();
    await wait(1000);
    const st = a.dump();               // "ניווט" – בלי done בעמוד הראשון
    const b = page({ storage: st });
    ok('מעבר: אותה תמונה', /a\.jpg$/.test(b.img().src));
    ok('מעבר: המונה לא זז שוב', b.dump().ls.yz_splash_idx === '1');
    b.load();
    ok('מעבר: מיד, בלי עמעום שני', b.img().style.transition === 'none' && b.img().style.opacity === '1');
    b.w.yzSplashPhotoDone();
    await wait(650);                   // 1000 + 650 > 1500 מאז שהופיעה בעמוד הקודם
    ok('מעבר: המינימום נספר מהעמוד הקודם', b.el().style.opacity === '0');
  }
  // 8. אחרי שירדה – עמוד נוסף באותה פתיחה לא מציג שוב
  {
    const a = page({ storage: { ls: { yz_splash_cfg: CFG(['a.jpg']) }, ss: {} } });
    a.w.yzSplashPhotoDone();
    const b = page({ storage: a.dump() });
    ok('אחרי done: אין שכבה בעמוד הבא', !b.el());
  }
  // 9. store: רק פעילות, לפי הסדר; enabled נשמר
  {
    const p = page();
    p.w.yzSplashPhotoStore({ enabled: true, items: [{ url: 'a.jpg', on: true }, { url: 'b.jpg', on: false }, { url: 'c.jpg' }, { url: '' }] });
    const c = JSON.parse(p.dump().ls.yz_splash_cfg);
    ok('store: a,c בלבד', c.enabled === true && c.urls.join(',') === 'a.jpg,c.jpg');
    p.w.yzSplashPhotoStore(null);
    ok('store(null) = כבוי', JSON.parse(p.dump().ls.yz_splash_cfg).enabled === false);
  }
  // 9ב. מכשיר חדש: נקודת התחלה אקראית בטווח, ו-store טוען מראש בדיוק את מה שיוצג
  {
    const seen = new Set();
    for (let k = 0; k < 40; k++) {
      const p = page({ storage: { ls: { yz_splash_cfg: CFG(['a.jpg', 'b.jpg', 'c.jpg']) }, ss: {} } });
      seen.add(p.img().src.split('/').pop());
    }
    ok('התחלה אקראית: יותר מתמונה אחת ב-40 מכשירים', seen.size > 1);
    const p = page();
    p.w.yzSplashPhotoStore({ enabled: true, items: [{ url: 'a.jpg' }, { url: 'b.jpg' }, { url: 'c.jpg' }] });
    const idx = p.dump().ls.yz_splash_idx;
    const q = page({ storage: { ls: p.dump().ls, ss: {} } });
    ok('store קובע את ההתחלה, והיא מה שמוצג', idx !== undefined && q.img().src.endsWith(['a.jpg', 'b.jpg', 'c.jpg'][+idx]));
  }
  // 9ג. רקע צהוב בהפעלה (yz-app-boot) – מוסר בכל מסלול
  {
    const boot = (opts, pre) => {
      const dom = new JSDOM('<!doctype html><html class="yz-app-boot"><body></body></html>', {
        url: 'https://yellowzone.co.il/welcome.html' + (opts.app === false ? '' : '?splashtest=1'), runScripts: 'outside-only' });
      for (const [k, v] of Object.entries(opts.ls || {})) dom.window.localStorage.setItem(k, v);
      if (pre) pre(dom.window);
      dom.window.eval(SRC);
      return dom.window;
    };
    ok('boot: דפדפן – מוסר מיד', !boot({ app: false }).document.documentElement.classList.contains('yz-app-boot'));
    const nl = boot({}); nl.yzSplashPhotoDone();   // §1038 גם בלי רשימה יש תמונה
    ok('boot: בלי רשימה – מוסר כשהדף מוכן', !nl.document.documentElement.classList.contains('yz-app-boot'));
    const w = boot({ ls: { yz_splash_cfg: CFG(['a.jpg']) } });
    ok('boot: עם תמונה – נשאר עד שהשכבה יורדת', w.document.documentElement.classList.contains('yz-app-boot'));
    w.yzSplashPhotoDone();
    ok('boot: done – מוסר', !w.document.documentElement.classList.contains('yz-app-boot'));
    // מצב תצוגה (splash-preview.html): התמונה מהקישור, בלי לגעת במונה/סשן
    const pv = boot({ app: false }, (win) => { win.YZ_SPLASH_PREVIEW = 'https://yellowzone.co.il/images/splash/splash-7.jpg'; });
    const imgs = pv.document.querySelectorAll('#yzSplashPhoto img');
    ok('תצוגה: התמונה מהקישור, תמונה אחת', imgs.length === 1 && imgs[0].src.endsWith('splash-7.jpg'));
    ok('תצוגה: על כל המסך, כמו באפליקציה', imgs[0].style.objectFit === 'cover');
    ok('תצוגה: לא נוגע במונה ובסשן', pv.localStorage.getItem('yz_splash_idx') === null && pv.sessionStorage.getItem('yz_splash_pick') === null);
  }
  // 9ד. §536ח – התמונה כמו שהיא: על כל המסך, בלי הקטנה/מסכה/טשטוש
  {
    const p = page({ storage: { ls: { yz_splash_cfg: CFG(['a.jpg']) }, ss: {} } });
    const st = p.img().style;
    ok('כמו שהיא: cover על כל המסך', st.objectFit === 'cover' && st.width === '100%' && st.height === '100%');
    ok('כמו שהיא: בלי הקטנה ובלי מסכה', !st.maxWidth && !/mask/.test(p.img().getAttribute('style')) && !/scale/.test(st.transform || ''));
    ok('כמו שהיא: תמונה אחת (בלי רקע מטושטש)', p.el().querySelectorAll('img').length === 1);
  }
  // 9ה. §1038 – ההודעה על מסך הכניסה, ורשימה ישנה מוחלפת מיד בתמונה של היום
  {
    const p = page({ storage: { ls: { yz_splash_cfg: JSON.stringify({ enabled: true, urls: ['old.jpg'], at: Date.now() - 30 * 86400e3 }) }, ss: {} } });
    ok('רשימה בת חודש: התמונה של היום, לא הישנה', /yl-launch-3\.jpg$/.test(p.img().src));
    const box = () => p.w.document.getElementById('yzEntryNote');
    p.w.yzEntry.note('slow');
    ok('הודעה: חיבור חלש, בלי כפתור', /החיבור חלש/.test(box().textContent) && !box().querySelector('button'));
    let tried = 0;
    p.w.yzEntry.note('off', () => tried++);
    ok('הודעה: אין קליטה, אחת בלבד, עם "לנסות שוב"', /אין קליטה כרגע/.test(box().textContent) && p.w.document.querySelectorAll('#yzEntryNote').length === 1);
    box().querySelector('button').click(); box().querySelector('button').click();
    ok('הודעה: לחיצה כפולה = ניסיון אחד', tried === 1);
    p.w.yzEntry.note('');
    ok('הודעה: יורדת', !box());
    ok('אין לבן: הרקע כחול', /BG = '#0A2A65'/.test(SRC));
  }
  // 10. רשת ביטחון – לעולם לא תקועים
  {
    const p = page({ storage: { ls: { yz_splash_cfg: CFG(['a.jpg']) }, ss: {} } });
    p.load();
    ok('רשת ביטחון: קיימת (12 שנ\')', /setTimeout\(hide, MAX_MS\)/.test(SRC) && /MAX_MS = 12000/.test(SRC));
  }
  console.log(`\n${pass}/${pass + fail}`);
  process.exit(fail ? 1 : 0);
})();
