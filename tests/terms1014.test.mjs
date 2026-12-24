// §1014 - התקנון: מקור אחד לכל הדפים, ומוצג בכל מקום שאוהד או בעל עסק צריך אותו. בלי רשת ובלי אמולטור.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_TERMS_FAN, DEFAULT_TERMS_BIZ } from '../terms-texts.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(root, f), 'utf8');
let pass = 0, fail = 0;
const check = (n, ok) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); } };

console.log('מקור אחד');
check('סעיף הגיל נמצא בתקנון האוהדים', /ההרשמה היא מגיל 13/.test(DEFAULT_TERMS_FAN) && /אישור של הורה/.test(DEFAULT_TERMS_FAN));
check('שני התקנונים בנויים מכותרות', (DEFAULT_TERMS_FAN.match(/^## /gm) || []).length === 8 && (DEFAULT_TERMS_BIZ.match(/^## /gm) || []).length === 7);
for (const f of ['terms.html', 'admin-dashboard.html', 'business-dashboard.html']) {
  check(f + ' קורא מהקובץ המשותף', /terms-texts\.js\?v=\d+/.test(rd(f)));
  check(f + ' בלי עותק משלו', !rd(f).includes('פלטפורמת תיווך והצגה בלבד') && !rd(f).includes('הקישור לדשבורד הוא אישי ולא להעברה'));
}
const adm = rd('admin-dashboard.html');
check('התבניות במרכז הניהול הן הנוסח שבאתר', /termsFan: DEFAULT_TERMS_FAN,/.test(adm) && /termsBiz: DEFAULT_TERMS_BIZ,/.test(adm));

console.log('איפה זה מוצג');
const has = (f, ...l) => l.every((x) => rd(f).includes(x));
check('הרשמת אוהד: תקנון ופרטיות', has('fan-register.html', 'terms.html?ctx=register"', 'terms.html?doc=privacy&amp;ctx=register"'));
check('הרשמת עסק: תנאי העסק ופרטיות', has('business.html', 'id="bizTermsLink"', 'id="bizPrivacyLink"', 'doc=privacy&ctx=register&from=biz'));
check('האזור שלי: תקנון, תנאי העסק, פרטיות', has('profile.html', '<a href="terms.html" class="setting-row"', 'id="bizTermsRow"', '<a href="terms.html?doc=privacy" class="setting-row"'));
check('אזור העסק: תנאי העסק ופרטיות', has('business-dashboard.html', "switchView('terms')", 'terms.html?doc=biz&amp;ctx=area', 'terms.html?doc=privacy'));
for (const f of ['welcome.html', 'landing.html']) check(f + ': שלושתם', has(f, 'href="terms.html"', 'terms.html?doc=biz&amp;ctx=area', 'terms.html?doc=privacy'));
check('דף הבית: תקנון ופרטיות', has('home.html', 'href="terms.html"', 'terms.html?doc=privacy'));

console.log('הדף הישן');
check('דף האוהדים הישן רק מפנה למרכז הניהול', has('admin-members.html', "location.replace('admin-dashboard.html'") && rd('admin-members.html').length < 1500);
check('אין קישור אליו', !rd('admin.html').includes('admin-members.html'));

console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
