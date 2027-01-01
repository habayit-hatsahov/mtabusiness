// בדיקת §854 — לבבות v2 בצד הלקוח (home.html), הקוד האמיתי: מחלץ מ-home.html את הקטעים המסומנים
// (§854-HELPERS / §854-TOGGLE / §854-MODULE / §854-TOGGLEFS + _hbCacheReplacer) ומריץ אותם ב-vm עם
// Firestore מדומה שרושם כל batch. בלי רשת ובלי Firestore אמיתי.
//   node tests/likes854client.test.mjs
// 1. likeCountOf / isLikedByMe בכל מצב (legacy / לא ידוע / freeze לפני ואחרי v2 / v2 / paused).
// 2. legacy כותב בדיוק את ה-batch הישן (likedBy בשני המסמכים) - ושום דבר אחר.
// 3. v2 כותב רק מסמך לב + likesCount ±1; כשל = הלב חוזר + הודעה.
// 4. freeze: לא כותב, הלב נשאר; נשלח לבד כשהמתג עובר ל-v2 / legacy; לחיצה ולחיצה חוזרת = אין כתיבה;
//    paused אחרי freeze = הלב חוזר + הודעה.
// 5. paused / מסמך חסר = כשל כן מיד. מצב לא ידוע = ממתין למתג.
// 6. "מה אהבתי" מהמטמון המקומי (רק של המשתמש הנוכחי), מהשאילתה, ומיזוג עם לחיצה שממתינה.
// 7. המונה לא חוזר אחורה ברינדור מאותה קריאה של bizPublic; מתיישר בקריאה חדשה.
// 8. המטמון המקומי של העסקים בלי likedBy מחוץ ל-legacy.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML = fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8').replace(/\r\n/g, '\n');
function between(a, b) {
  const i = HTML.indexOf(a), j = HTML.indexOf(b, i + 1);
  if (i < 0 || j < 0) throw new Error('marker not found: ' + a + ' / ' + b);
  return HTML.slice(i, j);
}
const HELPERS = between('// §854-HELPERS-BEGIN', '\nfunction heartIconSvg');   // כולל effectiveLikes
const TOGGLE = between('// §854-TOGGLE-BEGIN', '// §854-TOGGLE-END');
const MODULE = between('// §854-MODULE-BEGIN', '// §854-MODULE-END');
const TOGGLEFS = between('// §854-TOGGLEFS-BEGIN', '// §854-TOGGLEFS-END');
const REPLACER = between('function _hbCacheReplacer(k, v) {', '\n}\n') + '\n}\n';

const UID = 'u_test_1';

const STUBS = `
var window = globalThis;
class LS { getItem(k) { return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; }
  setItem(k, v) { this[k] = String(v); } removeItem(k) { delete this[k]; } }
var localStorage = new LS();
Object.assign(localStorage, __init.ls || {});
var __elems = {}, setInterval = () => 0, clearInterval = () => {};
var document = {
  getElementById: id => __elems[id] || null,
  createElement: () => { const el = { style: {}, classList: { add() {}, remove() {} }, setAttribute() {} }; return new Proxy(el, { set(t, k, v) { t[k] = v; if (k === 'id') __elems[v] = t; return true; } }); },
  body: { appendChild() {} },
  querySelectorAll: () => [],
  addEventListener() {},
};
window.addEventListener = () => {};
window.innerHeight = 800; window.scrollY = 0; window.scrollTo = () => {};
var T = { batches: [], events: [], renders: 0, listeners: {}, getDocsCalls: [], commitMode: 'ok', myLikesServer: [] };
window.logEvent = (type, extra) => T.events.push({ type, ...extra });
function currentMemberId() { return localStorage.getItem('hb_memberId') || ''; }
function syncLiveCardFields() {}
function refreshSheetIfOpen() {}
let businesses = [];
// Firestore מדומה
var db = {}, auth = { currentUser: { uid: __init.uid } };
const doc = (_db, ...p) => ({ path: p.join('/') });
const collection = (_db, ...p) => ({ coll: p.join('/') });
const collectionGroup = (_db, id) => ({ group: id });
const where = (f, op, v) => ({ f, op, v });
const query = (base, ...w) => ({ base, w });
const arrayUnion = x => ({ union: x }), arrayRemove = x => ({ remove: x }), increment = n => ({ inc: n }), serverTimestamp = () => ({ ts: true });
function writeBatch() {
  const ops = [];
  return {
    update(r, d) { ops.push(['update', r.path, d]); }, set(r, d) { ops.push(['set', r.path, d]); }, delete(r) { ops.push(['delete', r.path]); },
    commit() { T.batches.push(ops); return T.commitMode === 'ok' ? Promise.resolve() : Promise.reject(Object.assign(new Error('permission-denied'), { code: 'permission-denied' })); },
  };
}
function onSnapshot(ref, cb, err) { T.listeners[ref.path] = { cb, err }; return () => {}; }
function getDocs(q) {
  T.getDocsCalls.push(q);
  return Promise.resolve({ docs: T.myLikesServer.map(id => ({ ref: { parent: { parent: { id } } } })) });
}
let _hbPubSnap = null;
function _hbRenderBusinesses() { T.renders++; }
`;

function load(init = {}) {
  // console.error של הקוד ('like failed') צפוי בבדיקות הכשל - נבלע כדי שהפלט יישאר קריא
  const quiet = { ...console, error: () => {}, warn: () => {} };
  const ctx = vm.createContext({ __init: { uid: UID, ...init }, console: quiet, setTimeout, clearTimeout, Promise });
  const src = STUBS + HELPERS + '\n' + TOGGLE + '\n' + REPLACER + '\n' + MODULE + '\n' + TOGGLEFS + `
_hbGateOpenResolve();
T.mode = (m, r) => T.listeners['settings/likesMode'].cb({ exists: () => m !== null, data: () => ({ mode: m, reachedV2: !!r }) });
T.setBiz = list => { businesses = list; };
T.biz = id => businesses.find(b => b.id === id);
T.apply = () => _applyPendingLikes();
// note = הודעת כשל בלבד; thanks = "פירגנת ל..." (§1076)
T.thanks = () => { const t = (__elems.likeNote || {}).textContent || ''; return t.startsWith('פירגנת') ? t : ''; };
T.note = () => T.thanks() ? '' : (__elems.likeNote || {}).textContent || '';
T.replacer = _hbCacheReplacer;
T.parked = () => _likeParked.size;
`;
  vm.runInContext(src, ctx, { filename: 'home854.js' });
  return ctx;
}
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
const flush = async () => { for (let i = 0; i < 6; i++) await tick(); };

let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };
const J = x => JSON.stringify(x);
const mk = (o = {}) => ({ id: 'b1', name: 'עסק', clicks: 0, ...o });

// ── 1. העזרים ──────────────────────────────────────────────────────────────────────────────
console.log('likeCountOf / isLikedByMe');
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  const withArr = mk({ likedBy: [UID, 'x'], likesCount: 9 });
  const noArr = mk({ likesCount: 9 });
  check('לא ידוע + likedBy: סופר מ-likedBy', c.likeCountOf(withArr) === 2 && c.isLikedByMe(withArr, UID) === true);
  check('לא ידוע בלי likedBy: המונה, לא סימנתי', c.likeCountOf(noArr) === 9 && c.isLikedByMe(noArr, UID) === false);
  T.mode('legacy');
  check('legacy: likedBy בלבד (המונה לא נחשב)', c.likeCountOf(withArr) === 2 && c.likeCountOf(noArr) === 0 && c.isLikedByMe(withArr, UID) && !c.isLikedByMe(noArr, UID));
  T.mode('freeze', false);
  check('freeze לפני v2: likedBy', c.likeCountOf(withArr) === 2 && c.isLikedByMe(withArr, UID));
  T.mode('freeze', true);
  check('freeze אחרי v2: המונה', c.likeCountOf(withArr) === 9);
  T.mode('v2', true);
  check('v2: המונה', c.likeCountOf(withArr) === 9 && c.likeCountOf(mk({ likedBy: ['a'] })) === 1);
  check('v2 לפני שהרשימה שלי נטענה: likedBy (בלי הבהוב)', c.window._myLikesReady === false && c.isLikedByMe(withArr, UID) === true);
  c.window._myLikes = new Set(['b2']); c.window._myLikesUid = UID; c.window._myLikesReady = true;
  check('v2 עם הרשימה שלי: לפי הרשימה, לא likedBy', c.isLikedByMe(withArr, UID) === false && c.isLikedByMe(mk({ id: 'b2' }), UID) === true);
  check('v2: משתמש אחר לא מקבל את הרשימה', c.isLikedByMe(mk({ id: 'b2' }), 'other') === false);
  T.mode('paused', true);
  check('paused אחרי v2: המונה והרשימה', c.likeCountOf(withArr) === 9 && c.isLikedByMe(mk({ id: 'b2' }), UID));
  const ov = mk({ likesCount: 9, likesOverride: 50 });
  check('effectiveLikes: override גובר', c.effectiveLikes(ov) === 50 && c.effectiveLikes(noArr) === 9);
  check('בלי משתמש: לא סימנתי', c.isLikedByMe(withArr, '') === false);
}

console.log('"מה אהבתי" מהמטמון המקומי');
{
  const c = load({ ls: { hb_memberId: UID, ['hb_my_likes_' + UID]: J(['b1', 'b3']), hb_my_likes_someone_else: J(['b9']) } });
  check('נטען למשתמש הנוכחי', c.window._myLikesReady && c.window._myLikesUid === UID && c.window._myLikes.has('b3'));
  check('של משתמש אחר נמחק', c.localStorage.getItem('hb_my_likes_someone_else') === null);
  const c2 = load({ ls: { hb_my_likes_x: J(['b1']) } });
  check('בלי משתמש: הכול נמחק ולא נטען', c2.localStorage.getItem('hb_my_likes_x') === null && !c2.window._myLikesReady);
}

// ── 2. legacy ───────────────────────────────────────────────────────────────────────────────
console.log('legacy - ה-batch הישן בדיוק');
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.mode('legacy');
  T.setBiz([mk({ likedBy: ['x'], likesCount: 1 })]);
  c.toggleLike('b1');
  await flush();
  check('batch אחד, 2 פעולות: likedBy ב-businesses וב-bizPublic', J(T.batches) === J([[
    ['update', 'businesses/b1', { likedBy: { union: UID } }], ['update', 'bizPublic/b1', { likedBy: { union: UID } }]]]), T.batches);
  check('הלב מלא, המספר 2', c.isLikedByMe(T.biz('b1'), UID) && c.likeCountOf(T.biz('b1')) === 2);
  check('אירוע heart עם channel v2c', T.events.length === 1 && T.events[0].type === 'heart' && T.events[0].channel === 'v2c' && T.events[0].bizId === 'b1');
  check('אין "מה אהבתי" שמור ב-legacy', c.localStorage.getItem('hb_my_likes_' + UID) === null);
  await tick(650);
  c.toggleLike('b1');
  await flush();
  check('הסרה: arrayRemove בשני המסמכים', J(T.batches[1]) === J([
    ['update', 'businesses/b1', { likedBy: { remove: UID } }], ['update', 'bizPublic/b1', { likedBy: { remove: UID } }]]), T.batches[1]);
  check('אין אירוע על הסרה', T.events.length === 1);
}

// ── 3. v2 ───────────────────────────────────────────────────────────────────────────────────
console.log('v2 - מסמך לב + מונה');
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.myLikesServer = [];
  T.mode('v2', true);
  await flush();
  check('"מה אהבתי" נטען בשאילתת collectionGroup(likes) where uid == אני', T.getDocsCalls.length === 1 &&
    J(T.getDocsCalls[0]) === J({ base: { group: 'likes' }, w: [{ f: 'uid', op: '==', v: UID }] }) && c.window._myLikesReady, T.getDocsCalls);
  T.setBiz([mk({ likesCount: 5 })]);
  c.window._hbPubSnapAt = Date.now() - 1000;
  c.toggleLike('b1');
  await flush();
  check('batch: set מסמך הלב + increment(1) ב-bizPublic, ותו לא', J(T.batches) === J([[
    ['set', 'bizLikes/b1/likes/' + UID, { uid: UID, at: { ts: true } }], ['update', 'bizPublic/b1', { likesCount: { inc: 1 } }]]]), T.batches);
  check('הלב מלא, המספר 6', c.isLikedByMe(T.biz('b1'), UID) && c.likeCountOf(T.biz('b1')) === 6);
  check('"מה אהבתי" נשמר מקומית עם ה-uid', J(JSON.parse(c.localStorage.getItem('hb_my_likes_' + UID))) === J(['b1']));
  // רינדור מחדש מאותה קריאה (bizCodes וכו') - המונה לא חוזר ל-5
  T.setBiz([mk({ likesCount: 5 })]); T.apply();
  check('רינדור מאותה קריאה: עדיין 6', c.likeCountOf(T.biz('b1')) === 6, T.biz('b1'));
  // קריאה חדשה שכבר כוללת את הלב
  c.window._hbPubSnapAt = Date.now() + 5;
  await tick(10);
  T.setBiz([mk({ likesCount: 6 })]); T.apply();
  check('קריאה חדשה: 6 מהשרת, בלי תוספת', c.likeCountOf(T.biz('b1')) === 6);
  await tick(650);
  c.toggleLike('b1');
  await flush();
  check('הסרה: delete מסמך הלב + increment(-1)', J(T.batches[1]) === J([
    ['delete', 'bizLikes/b1/likes/' + UID], ['update', 'bizPublic/b1', { likesCount: { inc: -1 } }]]), T.batches[1]);
  check('אחרי הסרה: 5, לא מסומן', c.likeCountOf(T.biz('b1')) === 5 && !c.isLikedByMe(T.biz('b1'), UID));
  check('בלי likedBy על האובייקט ב-v2', !('likedBy' in T.biz('b1')) || T.biz('b1').likedBy === undefined);
}
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.mode('v2', true); await flush();
  T.setBiz([mk({ likesCount: 5 })]);
  T.commitMode = 'fail';
  c.toggleLike('b1');
  await flush();
  check('v2 כשל: הלב חוזר והמספר 5', !c.isLikedByMe(T.biz('b1'), UID) && c.likeCountOf(T.biz('b1')) === 5);
  check('v2 כשל: הודעת "לא הצלחנו לשמור"', T.note().includes('לא הצלחנו לשמור'));
}

// ── 4. freeze ───────────────────────────────────────────────────────────────────────────────
console.log('freeze - ממתין ונשלח לבד');
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.mode('freeze', false);
  T.setBiz([mk({ likedBy: ['x'], likesCount: 1 })]);
  c.toggleLike('b1');
  await flush();
  check('לא נכתב כלום', T.batches.length === 0 && T.parked() === 1);
  check('הלב נשאר מלא, המספר 2, בלי הודעה', c.isLikedByMe(T.biz('b1'), UID) && c.likeCountOf(T.biz('b1')) === 2 && !T.note());
  T.myLikesServer = [];   // ההשלמה עוד לא ראתה את הלחיצה
  T.mode('v2', true);
  await flush();
  check('המעבר ל-v2 שלח את הלחיצה בכתיבת v2', J(T.batches) === J([[
    ['set', 'bizLikes/b1/likes/' + UID, { uid: UID, at: { ts: true } }], ['update', 'bizPublic/b1', { likesCount: { inc: 1 } }]]]), T.batches);
  check('אחרי המעבר: עדיין מסומן (המיזוג שמר את הלחיצה), המספר 2', c.isLikedByMe(T.biz('b1'), UID) && c.likeCountOf(T.biz('b1')) === 2 && c.window._myLikes.has('b1'), [...c.window._myLikes]);
  check('בלי הודעת כשל', !T.note());
}
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.mode('freeze', false);
  T.setBiz([mk({ likedBy: [], likesCount: 0 })]);
  c.toggleLike('b1'); await tick(650); c.toggleLike('b1');
  await flush();
  check('לחיצה + לחיצה חוזרת: רשומה אחת ממתינה', T.parked() === 1 && T.batches.length === 0);
  T.mode('v2', true);
  await flush();
  check('ב-v2: אין מה לכתוב, לא מסומן, בלי הודעה', T.batches.length === 0 && !c.isLikedByMe(T.biz('b1'), UID) && !T.note());
}
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.mode('freeze', false);
  T.setBiz([mk({ likedBy: [UID], likesCount: 1 })]);
  c.toggleLike('b1');
  await flush();
  check('freeze הסרה: לא מסומן בינתיים', !c.isLikedByMe(T.biz('b1'), UID) && c.likeCountOf(T.biz('b1')) === 0);
  T.mode('legacy');
  await flush();
  check('חזרה ל-legacy: נשלח ב-batch הישן', J(T.batches) === J([[
    ['update', 'businesses/b1', { likedBy: { remove: UID } }], ['update', 'bizPublic/b1', { likedBy: { remove: UID } }]]]), T.batches);
}
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.mode('freeze', false);
  T.setBiz([mk({ likedBy: [], likesCount: 0 })]);
  c.toggleLike('b1');
  await flush();
  T.mode('paused', false);
  await flush();
  check('freeze → paused: הלב חוזר + הודעה, בלי כתיבה', T.batches.length === 0 && !c.isLikedByMe(T.biz('b1'), UID) && c.likeCountOf(T.biz('b1')) === 0 && T.note().includes('לא הצלחנו'));
}

// ── 5. paused / חסר / לא ידוע ───────────────────────────────────────────────────────────────
console.log('paused / חסר / לא ידוע');
for (const m of ['paused', null]) {
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.mode(m, true);
  T.setBiz([mk({ likesCount: 3 })]);
  c.toggleLike('b1');
  await flush();
  check((m || 'מסמך חסר') + ': כשל מיד - הלב חוזר + הודעה, בלי כתיבה', T.batches.length === 0 && !c.isLikedByMe(T.biz('b1'), UID) && c.likeCountOf(T.biz('b1')) === 3 && T.note().includes('לא הצלחנו'));
}
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.setBiz([mk({ likedBy: [], likesCount: 0 })]);
  c.toggleLike('b1');
  await flush();
  check('מתג לא ידוע: ממתין, בלי כתיבה ובלי הודעה', T.batches.length === 0 && !T.note() && c.isLikedByMe(T.biz('b1'), UID));
  T.mode('legacy');
  await flush();
  check('המתג הגיע (legacy): נכתב ה-batch הישן', T.batches.length === 1 && T.batches[0][0][1] === 'businesses/b1');
}

// ── 6. מיזוג "מה אהבתי" ─────────────────────────────────────────────────────────────────────
console.log('מיזוג "מה אהבתי"');
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  T.mode('freeze', true);   // אחרי v2: אין likedBy, הרשימה היא האמת
  await flush();
  T.setBiz([mk({ likesCount: 4 }), mk({ id: 'b2', likesCount: 1 })]);
  c.toggleLike('b1');   // ממתין (freeze)
  await flush();
  c.window._myLikesMerge(UID, ['b2'], Date.now());
  check('לחיצה שממתינה גוברת על תשובת השרת; השאר מהשרת', c.window._myLikes.has('b1') && c.window._myLikes.has('b2'));
}

// ── 8. מטמון העסקים ─────────────────────────────────────────────────────────────────────────
console.log('מטמון העסקים המקומי');
{
  const c = load({ ls: { hb_memberId: UID } });
  const { T } = c;
  const list = [mk({ likedBy: ['a'], likesCount: 1, _lcBase: 1 })];
  T.mode('legacy');
  check('legacy: likedBy נשמר, _lcBase לא', J(JSON.parse(JSON.stringify(list, T.replacer))[0]) === J({ id: 'b1', name: 'עסק', clicks: 0, likedBy: ['a'], likesCount: 1 }));
  c.localStorage.setItem('hb_businesses_cache', JSON.stringify(list));
  T.mode('freeze', false);
  check('מחוץ ל-legacy: בלי likedBy', !('likedBy' in JSON.parse(JSON.stringify(list, T.replacer))[0]));
  check('המעבר מנקה likedBy מהמטמון השמור', !JSON.parse(c.localStorage.getItem('hb_businesses_cache'))[0].likedBy);
}

// ── §1076 הודעת התודה על לב ──
console.log('תודה על לב');
{
  const go = (biz, quiet) => { const c = load({ ls: { hb_memberId: UID } }); c.T.mode('legacy'); c.T.setBiz([mk(biz)]); c.toggleLike('b1', quiet); return c.T.thanks(); };
  check('עם המספר החדש', go({ likedBy: ['x'], name: 'גולפיט' }) === 'פירגנת לגולפיט 💙\nיחד איתך 2 אוהדים', go({ likedBy: ['x'], name: 'גולפיט' }));
  check('לב ראשון, שם באנגלית', go({ likedBy: [], name: 'Mugs' }) === 'פירגנת ל-Mugs 💙\nהלב הראשון!');
  check('שם שמתחיל בה: במירכאות', go({ likedBy: [], name: 'המאפייה' }) === 'פירגנת ל"המאפייה" 💙\nהלב הראשון!');
  check('הסרת לב: בלי תודה', go({ likedBy: [UID, 'x'] }) === '');
  check('מהקרוסלה: היא מודה בעצמה', go({ likedBy: ['x'] }, true) === '');
  const c = load({ ls: { hb_memberId: UID } }); c.T.mode('legacy'); c.T.setBiz([mk({ likedBy: [] })]); c.T.commitMode = 'fail'; c.toggleLike('b1'); await flush();
  check('כשל מחליף את התודה', c.T.thanks() === '' && /לא הצלחנו/.test(c.T.note()), c.T.note());
}

console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
