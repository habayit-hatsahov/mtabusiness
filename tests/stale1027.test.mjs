// §1027 - מי שחוזר אחרי הרבה זמן לא רואה מסך ישן שמתחלף מולו
import fs from 'node:fs';
import assert from 'node:assert';
const home = fs.readFileSync(new URL('../home.html', import.meta.url), 'utf8');
const vs = [...home.matchAll(/predictions\/home\.js\?v=(\w+)/g)].map((m) => m[1]);
assert(vs.length >= 5 && new Set(vs).size === 1, 'גרסת predictions/home.js זהה בכל home.html (אחרת צילום הכרטיס תמיד נחשב ישן): ' + vs);
assert(/snap\.v === PV/.test(home) && /v: VER/.test(fs.readFileSync(new URL('../predictions/home.js', import.meta.url), 'utf8')), 'הצילום נשמר ונבדק עם גרסה');
for (const part of ['live', 'week', 'league']) assert(home.includes(`_hbMarkReady('${part}')`), 'מסומן מוכן: ' + part);
// הלוגיקה האמיתית של ההמתנה, מתוך הדף
const fn = /window\._hbWaitFresh = (function \(p\) \{.*?\});\n/s.exec(home.replace(/\r\n/g, '\n'))[1];
const run = (ago, p) => new Function('window', 'p', `return (${fn})(p)`)({ _hbSplashStart: Date.now() - ago, _hbFreshMax: 6000 }, p);
assert.equal(run(1000, { live: false }), true);
assert.equal(run(1000, { live: true, week: true, league: false }), true);
assert.equal(run(1000, { live: true, week: true }), false);
assert.equal(run(6100, { live: false }), false, 'אחרי 6 שניות נפתח בכל מקרה');
const ver = ['index.html', 'welcome.html', 'home.html'].map((f) => /splash-photo\.js\?v=(\w+)/.exec(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'))[1]);
assert.equal(new Set(ver).size, 1, 'אותה גרסה של splash-photo.js בשלושת הדפים');
console.log('✅ stale1027');
