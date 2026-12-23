// בדיקת §1001 — רישום "עסקים נבחרים" במרכז הניהול לא מוחק את היומן, גם כשהוא רץ לפני שהיומן נטען.
// מריץ את recordCurrentPeriods מתוך admin-dashboard.html עצמו, מול sections-policy.js האמיתי. בלי רשת.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };

const win = {};
new Function('window', file('sections-policy.js'))(win);
const S = win.HB_SECTIONS;
const html = file('admin-dashboard.html');
const from = html.indexOf('async function recordCurrentPeriods('), to = html.indexOf('window.recordCurrentPeriodsNow', from);
if (from < 0 || to < 0) throw new Error('recordCurrentPeriods לא נמצאה ב-admin-dashboard.html');

const DAY = 864e5, T0 = Date.parse('2026-12-23T08:00:00Z');
const POLICY = { featured: { enabled: true, size: 13, opportunity: 6, anchors: 0, periodDays: 1, cooldown: 8, criteria: ['neverShown', 'leastClicks'] },
  new: { enabled: true, days: 15, minShown: 6, maxShown: 20, periodDays: 7, criteria: [] } };
// 5 קבועים + 85 בתורנות, כמו באתר ב-23.12
const BIZ = Array.from({ length: 90 }, (_, i) => ({ id: 'b' + String(i).padStart(2, '0'), name: 'b' + i, isFeatured: i < 5, clicks: 10 + i, approvedAt: new Date(T0 - 60 * DAY).toISOString() }));

// server = המסמך בשרת. SECTION_STATE מתחיל ריק בכל פתיחה: זה המצב שבו היומן עוד לא נטען.
let server = { log: [] }, writes = 0, failRead = false, race = null;
const clone = (x) => JSON.parse(JSON.stringify(x));
async function openAdmin(now, force = false) {
  const deps = {
    HBS: () => S, SECTION_POLICY: POLICY, approvedForSections: () => BIZ, anchorIdsFor: () => [], db: {}, doc: () => 'ref',
    setDoc: async (_r, d) => { server = clone(d); writes++; },
    runTransaction: async (_db, fn) => {
      for (let i = 0; ; i++) {
        if (failRead) throw new Error('offline');
        const seen = JSON.stringify(server); let next = null;
        const out = await fn({ get: async () => ({ exists: () => !!server, data: () => clone(server) }), set: (_r, d) => { next = clone(d); } });
        if (race) { race(); race = null; }
        if (JSON.stringify(server) !== seen && i < 5) continue;   // מישהו כתב באמצע: Firestore מריץ שוב
        if (next) { server = next; writes++; }
        return out;
      }
    },
    console: { error() {} }, Date: Object.assign(function (x) { return new Date(x === undefined ? now : x); }, { now: () => now }),
  };
  const run = new Function(...Object.keys(deps), `let SECTION_STATE = { log: [] }, _periodWriteInFlight = false;\n${html.slice(from, to)}\nreturn (f) => recordCurrentPeriods(f);`)(...Object.values(deps));
  await run(force);
}
const featured = () => server.log.filter((e) => e.s === 'featured').sort((a, b) => a.p - b.p);
const turn = (e) => e.ids.filter((id) => Number(id.slice(1)) >= 5);

for (let d = 0; d < 20; d++) await openAdmin(T0 + d * DAY);
const days = featured();
check('20 ימים של פתיחה = 20 רשומות ביומן', days.length === 20, days.length);
check('6 בתורנות בכל יום', days.every((e) => turn(e).length === 6), days.map((e) => turn(e).length));
const early = days.flatMap((e, i) => turn(e).filter((id) => days.slice(Math.max(0, i - 8), i).some((p) => p.ids.includes(id))));
check('אף עסק בתורנות לא חוזר בתוך 8 ימים', early.length === 0, early);
const reached = new Set(days.slice(0, 15).flatMap(turn)).size;
check('התורנות מתחלפת: יותר מ-60 עסקים שונים ב-15 ימים (עם יומן מחוק: 6)', reached > 60, reached);

const before = JSON.stringify(server), w = writes;
await openAdmin(T0 + 19 * DAY + 3600e3);
check('פתיחה שנייה באותו יום לא משנה כלום', JSON.stringify(server) === before && writes === w);
await openAdmin(T0 + 19 * DAY + 7200e3, true);
check('שמירת הגדרות באותו יום לא מוחקת היסטוריה', featured().length === 20, featured().length);

failRead = true;
const kept = JSON.stringify(server);
await openAdmin(T0 + 20 * DAY);
check('היומן לא נקרא = לא נכתב דבר', JSON.stringify(server) === kept);
failRead = false;

race = () => { server.log.push({ s: 'featured', p: 1, from: '', to: '', ids: ['b50'] }); };
await openAdmin(T0 + 21 * DAY);
check('שני מנהלים במקביל: אף רשומה לא נדרסת', featured().length === 22 && featured()[0].p === 1, featured().length);

console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
