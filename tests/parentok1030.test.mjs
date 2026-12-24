// §1030 - מי רואה את הבקשה לאישור הורה בדף הבית (parent-ok.js)
import { ageOf, needsParentOk } from '../parent-ok.js';
let pass = 0, fail = 0;
const check = (n, ok) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); } };
const now = new Date(2026, 11, 24, 12), m = (birthDate, x) => ({ status: 'approved', birthDate, ...x });
check('יום ההולדת היום נספר', ageOf('2013-12-24', now) === 13);
check('יום ההולדת מחר לא נספר', ageOf('2013-12-25', now) === 12);
check('תאריך חסר', ageOf('', now) === null);
check('בן 13 בלי אישור - רואה', needsParentOk(m('2013-12-24'), 0, now));
check('בן 17 בלי אישור - רואה', needsParentOk(m('2008-12-25'), 0, now));
check('בן 18 - לא רואה', !needsParentOk(m('2008-12-24'), 0, now));
check('בן 12 - לא רואה', !needsParentOk(m('2013-12-25'), 0, now));
check('כבר אישר - לא רואה', !needsParentOk(m('2010-01-01', { parentOk: true }), 0, now));
check('ממתין לאישור - לא רואה', !needsParentOk(m('2010-01-01', { status: 'pending' }), 0, now));
check('בלי תאריך לידה - לא רואה', !needsParentOk(m(''), 0, now));
check('"עוד לא" לפני שעה - לא חוזר', !needsParentOk(m('2010-01-01'), now - 36e5, now));
check('"עוד לא" לפני יממה - חוזר', needsParentOk(m('2010-01-01'), now - 864e5, now));
console.log(fail ? `❌ ${pass}/${pass + fail}` : `✅ ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
