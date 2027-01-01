// §1091 ההדמיה בניהול: הרגע והאוהד לדוגמה בכל מצב. הרצה: node tests/preview1091.test.mjs
import { momentOf, CAP } from '../predictions/src/admin/admin-yl-preview.mjs';
import { TX_STATES } from '../predictions/src/engine/hometx.mjs';
import { quizLockAt } from '../predictions/src/quiz/engine.mjs';
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; if (!c) console.log('✗', n, x); };
const kick = Date.parse('2027-01-04T18:30:00Z'), shut = Date.parse(quizLockAt(new Date(kick).toISOString())), H = 36e5;
ok('כיתוב לכל מצב', Object.keys(TX_STATES).every((k) => CAP[k]));
for (const k of Object.keys(TX_STATES)) for (let h = -24 * 60; h <= 48; h += 5) { const now = kick + h * H, t = momentOf(k, kick, now); ok(`${k} ${h}`, k === 'lock' ? t > kick : t < shut && (!/S$/.test(k) || shut - t >= 72 * H), new Date(t)); }
ok('עכשיו, כשהמצב אפשרי עכשיו', momentOf('idle', kick, shut - 20 * H) === shut - 20 * H);
console.log(`${pass} עברו, ${fail} נכשלו`); process.exit(fail ? 1 : 0);
