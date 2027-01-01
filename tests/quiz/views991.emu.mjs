// §991 צפיות ב-Yellow League: החוקים מקבלים את אירוע 'league', והסיכום בניהול סופר נכון. הרצה: sh tests/quiz/run.sh
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStore } from '../../predictions/src/server/store.mjs';
import { handlePredictions } from '../../predictions/src/server/index.mjs';
import { TEASE_DEFAULT } from '../../predictions/src/engine/tease.mjs';
import { teaseFor } from '../../predictions/src/engine/hometx.mjs';
const teaseOf = (m) => ({ p: teaseFor(m, 'p'), q: teaseFor(m, 'q') });

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '..', '..');
const require = createRequire(existsSync(join(ROOT, 'tests', 'node_modules')) ? join(ROOT, 'tests', 'package.json') : process.env.QUIZ_TESTS_PKG);
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, serverTimestamp } = require('firebase/firestore');
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${n}${c ? '' : '  →  ' + JSON.stringify(x).slice(0, 500)}`); };
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b });
console.log('\n── צפיות בליגה');
const env = await initializeTestEnvironment({ projectId: 'demo-yellowzone', firestore: { rules: readFileSync(join(ROOT, 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n') } });
await env.clearFirestore();
const store = createStore({ projectId: 'demo-yellowzone', token: 'owner', base: `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8094'}/v1` });
// אותו מבנה בדיוק כמו window.logEvent ב-home.html
const ev = (memberId, blockId, channel = 'M1', more = {}) => ({ type: 'league', bizId: null, memberId, sessionId: 'hb_' + memberId, path: '/home.html', referrer: null, device: 'mobile', blockId, channel, createdAt: serverTimestamp(), ...more });
let i = 0; const put = (u, ...a) => setDoc(doc(env.authenticatedContext(u).firestore(), 'events', 'e' + i++), ev(u, ...a));
const good = async (n, p) => { try { await assertSucceeds(p); ok(n, true); } catch (e) { ok(n, false, String(e)); } }, bad = async (n, p) => { try { await assertFails(p); ok(n, true); } catch (e) { ok(n, false, String(e)); } };
await good('החוקים מקבלים צפייה', put('A', 'card'));
await bad('שדה זר נדחה', put('A', 'card', 'M1', { sponsor_id: 'x' }));
await bad('אוהד לא קורא אירועים', getDoc(doc(env.authenticatedContext('A').firestore(), 'events', 'e0')));
for (const x of [['A', 'card'], ['A', 'hub'], ['A', 'table'], ['B', 'card'], ['C', 'hub'], ['ADM', 'card'], ['ADM', 'hub'], ['D', 'card', 'M2'], ['B', 'nonsense']]) await put(...x);
await store.commitAll([{ path: 'settings/predictions', data: { enabled: true, seasonId: 'S' } }, { path: 'members/ADM', data: { isAdmin: true } }, { path: 'members/A', data: { status: 'approved' } },
  { path: 'predictions/M1_A', data: { uid: 'A', matchId: 'M1' } }, { path: 'quizAttempts/M1_A', data: { uid: 'A', matchId: 'M1' } }, { path: 'quizAttempts/M1_Z', data: { uid: 'Z', matchId: 'M1' } }, { path: 'predictions/M1_ADM', data: { uid: 'ADM', matchId: 'M1' } }, { path: 'predictions/M2_D', data: { uid: 'D', matchId: 'M2' } }]);
const D = { store, verifyAdmin: async (t) => { if (t !== 'ADMIN') throw new Error('x'); return t; }, uidFromIdToken: async (t) => t, limited: () => false };
const call = (b, path = '/pred/admin') => handlePredictions(path, { idToken: 'ADMIN', action: 'views', ...b }, D);
const r = (await call({ matchId: 'M1' })).body;
eq('3 אוהדים שונים, בלי המנהל ובלי מחזור אחר', [r.fans, r.views], [3, 6]);
eq('נכנסו לליגה: A, C', r.inside, 2);
eq('שיחקו 2 (A, Z), מתוכם 1 נראה במדידה', [r.played, r.seenPlayed], [2, 1]);
eq('כרטיס: 2 אוהדים, 3 צפיות', r.screens.card, { fans: 2, views: 3 });
eq('מחזור בלי מדידה', (await call({ matchId: 'M9' })).body.fans, 0);
eq('מזהה לא תקין נדחה', (await call({ matchId: 'a/b' })).status, 400);
eq('אוהד לא יכול לקרוא את הסיכום', (await call({ matchId: 'M1', idToken: 'A' })).status, 401);
ok('אין מזהי אוהדים בתשובה', !/"(A|B|C|Z)"/.test(JSON.stringify(r)), r);
// §1062 לחיצות מהכרטיס בדף הבית, כל כניסה לבד
for (const x of [['A', 'card_hub'], ['A', 'card_quiz'], ['J', 'card_join'], ['B', 'card_guess'], ['E', 'card_guess'], ['ADM', 'card_quiz'], ['D', 'card_quiz', 'M2']]) await put(...x);
const r2 = (await call({ matchId: 'M1' })).body;
eq('לחיצות: ליגה 1, ניחוש 2, חידון 1, הצטרפות 1. בלי מנהל ובלי מחזור אחר', [r2.clicks.hub.fans, r2.clicks.guess.fans, r2.clicks.quiz.fans, r2.clicks.join.fans, r2.clicks.any], [1, 2, 1, 1, 4]);
eq('מי שלחץ נספר גם כמי שראה (A, B, E, J)', r2.clicks.seen, 4);
eq('הלחיצות לא משנות את ספירת הצפיות', [r2.fans, r2.views, r2.inside], [r.fans, r.views, r.inside]);
// §1062 המסר לכל אתגר נשמר במשחק
const T0 = '2026-12-30T10:00:00.000Z', K = '2027-01-04T18:30:00.000Z', adm = (b) => handlePredictions('/pred/admin', { idToken: 'ADMIN', ...b }, D, T0), tz = async () => (await store.get('predMatches/T')).data.tease;
await store.commitAll([{ path: 'predMatches/T', data: { id: 'T', seasonId: 'S', opponent: 'הפועל תל אביב', competition: 'ליגת העל', home: true, stadium: 'בלומפילד', kickoff: K, lockAt: '2027-01-04T17:00:00.000Z', status: 'open', squad: Array.from({ length: 12 }, (_, i) => 'שחקן ' + i), createdAt: T0 } }]);
eq('שמירה במחזור פתוח', [(await adm({ action: 'update', matchId: 'T', patch: { tease: { p: '  מי   כובש ראשון? ', q: '' } } })).status, await tz()], [200, { p: 'מי כובש ראשון?', q: '' }]);
eq('ארוך מדי נדחה', [(await adm({ action: 'update', matchId: 'T', patch: { tease: { p: 'א'.repeat(25), q: '' } } })).status, (await tz()).p], [400, 'מי כובש ראשון?']);
eq('שעת הנעילה לא זזה', (await store.get('predMatches/T')).data.lockAt, '2027-01-04T17:00:00.000Z');
eq('האוהד רואה: מה שנכתב, והמסר הקבוע בשדה הריק', teaseOf((await store.get('predMatches/T')).data), { p: 'מי כובש ראשון?', q: TEASE_DEFAULT.q });
eq('ניקוי חוזר למסר הקבוע', [(await adm({ action: 'update', matchId: 'T', patch: { tease: { p: '', q: ' ' } } })).status, await tz(), teaseOf((await store.get('predMatches/T')).data).p], [200, null, TEASE_DEFAULT.p]);
console.log(`\n${pass} עברו, ${fail} נכשלו`);
await env.cleanup(); setTimeout(() => process.exit(fail ? 1 : 0), 500); // השהיה: יציאה מיידית קורסת ב-Windows
