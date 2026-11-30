// §816 – קוד אישי לקנייה בחנות. הוורקר האמיתי (storecode.js) מול Firestore בזיכרון.
// הרצה: node worker/test/storecode816.test.mjs
import assert from 'node:assert/strict';
import { handleStoreCode, handleStoreStatus, handleStoreInfo, handleStoreVerify, handleStoreBranch, handleStoreAdmin, CODE_TTL_MS } from '../src/storecode.js';

const BIZ = 'Tk69An2mwkpNMSjZYVEa', TOK = 'tok_abcdefghijklmnop';
function mkDb(nowRef) {
  const docs = new Map(); let auto = 0;
  const iso = (v) => (v instanceof Date ? v.toISOString() : v);
  const norm = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, iso(v)]));
  docs.set('members/fan1', { status: 'approved', firstName: 'דני', lastName: 'כהן', nativePushTokens: { a: { token: 'x' } } });
  docs.set('members/fan2', { status: 'pending', firstName: 'רון', lastName: 'לוי' });
  docs.set('homeCarousel/current', { ben: { start: '2026-12-02', end: '2026-12-15', store: { name: 'לרט' }, biz: [{ id: BIZ, name: 'לרט - LS2' }] } });
  docs.set(`storeLinks/${TOK}`, { bizId: BIZ, bizName: 'לרט', branches: ['דרך שלמה 93', 'יצחק שדה 26'], active: true });
  const codes = [1234, 1234, 5678, 4321, 1111, 2222, 3333];
  const d = {
    getToken: async () => 't',
    uid: async (env, tok) => { if (!tok || tok === 'bad') throw new Error('x'); return tok; },
    get: async (env, t, p) => (docs.has(p) ? { id: p.split('/').pop(), fields: { ...docs.get(p) } } : null),
    patch: async (env, t, p, f) => { docs.set(p, { ...(docs.get(p) || {}), ...norm(f) }); },
    create: async (env, t, col, f) => { const id = 'r' + (++auto); docs.set(`${col}/${id}`, norm(f)); return id; },
    createWithId: async (env, t, col, id, f) => { const p = `${col}/${id}`; if (docs.has(p)) return false; docs.set(p, norm(f)); return true; },
    query: async (env, t, col, field, val) => [...docs.entries()].filter(([p, v]) => p.startsWith(col + '/') && v[field] === val).map(([p, v]) => ({ id: p.split('/').pop(), fields: { ...v } })),
    now: () => nowRef.t, rand: () => codes.shift() ?? 9999,
  };
  return { d, docs };
}
const env = {};
let n = 0; const ok = (m) => { n++; console.log('✓', m); };
const T0 = Date.parse('2026-12-02T10:00:00+02:00');

{ // לפני ההטבה / עסק אחר / לא מאושר / לא מחובר
  const now = { t: Date.parse('2026-12-01T12:00:00+02:00') }, { d } = mkDb(now);
  assert.equal((await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d)).error, 'not_live');
  now.t = T0;
  assert.equal((await handleStoreCode({ idToken: 'fan1', bizId: 'other' }, env, d)).error, 'not_live');
  assert.equal((await handleStoreCode({ idToken: 'fan2', bizId: BIZ }, env, d)).error, 'not_member');
  assert.equal((await handleStoreCode({ idToken: 'bad', bizId: BIZ }, env, d)).error, 'not_signed_in');
  assert.equal((await handleStoreCode({ idToken: 'demo_x', bizId: BIZ }, env, d)).error, 'not_member');
  ok('קוד רק לחבר מאושר, רק כשההטבה של העסק באוויר');
}
{ // מסלול מלא: קוד → אימות → סניף (בלי סכום – §816יז)
  const now = { t: T0 }, { d, docs } = mkDb(now);
  const c = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  assert.equal(c.code, '1234'); assert.equal(c.exp, T0 + CODE_TTL_MS);
  const c2 = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  assert.equal(c2.code, '5678');
  assert.equal((await handleStoreStatus({ idToken: 'fan1', bizId: BIZ, code: '1234' }, env, d)).state, 'waiting');
  assert.equal((await handleStoreStatus({ idToken: 'fan2', bizId: BIZ, code: '1234' }, env, d)).state, 'none');
  assert.equal((await handleStoreVerify({ t: 'tok_wrongwrongwrong', code: '1234' }, env, d)).error, 'bad_link');
  assert.equal((await handleStoreVerify({ t: TOK, code: '9999' }, env, d)).error, 'bad_code');
  const v = await handleStoreVerify({ t: TOK, code: '1234' }, env, d);
  assert.equal(v.ok, true); assert.equal(v.name, 'דני כהן'); assert.deepEqual(v.branches, ['דרך שלמה 93', 'יצחק שדה 26']);
  assert.equal((await handleStoreVerify({ t: TOK, code: '1234' }, env, d)).error, 'used');
  const r0 = docs.get('storeRedemptions/' + v.rid);
  assert.equal('amount' in r0, false); assert.equal('pendingAsk' in r0, false);
  let st = await handleStoreStatus({ idToken: 'fan1', bizId: BIZ, code: '1234' }, env, d);
  assert.deepEqual(Object.keys(st).sort(), ['at', 'branch', 'rid', 'state']); assert.equal(st.state, 'redeemed'); assert.equal(st.rid, v.rid);
  assert.equal((await handleStoreBranch({ t: TOK, rid: v.rid }, env, d)).error, 'bad_branch');
  assert.equal((await handleStoreBranch({ t: TOK, rid: v.rid, branch: 'רחוב אחר' }, env, d)).error, 'bad_branch');
  assert.equal((await handleStoreBranch({ t: 'tok_wrongwrongwrong', rid: v.rid, branch: 'דרך שלמה 93' }, env, d)).error, 'bad_link');
  assert.equal((await handleStoreBranch({ t: TOK, rid: v.rid, branch: 'דרך שלמה 93' }, env, d)).ok, true);
  assert.equal(docs.get('storeRedemptions/' + v.rid).branch, 'דרך שלמה 93');
  st = await handleStoreStatus({ idToken: 'fan1', rid: v.rid }, env, d);
  assert.equal(st.branch, 'דרך שלמה 93');
  assert.equal((await handleStoreStatus({ idToken: 'fan2', rid: v.rid }, env, d)).state, 'none');
  const info = await handleStoreInfo({ t: TOK }, env, d);
  assert.equal(info.live, true); assert.equal(info.rows.length, 1); assert.equal(info.rows[0].branch, 'דרך שלמה 93'); assert.equal('amount' in info.rows[0], false);
  ok('קוד → זכאי + שם → סניף; קוד משומש נדחה; אין סכום בשום שלב');
}
{ // קוד שפג: לא מתקבל; המספר ממוחזר לאוהד הבא
  const now = { t: T0 }, { d } = mkDb(now);
  const c = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  now.t = T0 + CODE_TTL_MS + 1000;
  assert.equal((await handleStoreVerify({ t: TOK, code: c.code }, env, d)).error, 'bad_code');
  assert.equal((await handleStoreStatus({ idToken: 'fan1', bizId: BIZ, code: c.code }, env, d)).state, 'expired');
  // הבא בתור בהגרלה = 1234 שוב (רשימת הקודים בבדיקה) – תפוס אבל פג → ממוחזר
  const c2 = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  assert.equal(c2.code, '1234');
  assert.equal((await handleStoreStatus({ idToken: 'fan1', bizId: BIZ, code: '1234' }, env, d)).state, 'waiting');
  ok('קוד שפג נדחה, והמספר ממוחזר');
}
{ // מרכז הניהול – מנהל בלבד; קישור + מימושים של העסק
  const now = { t: T0 }, { d, docs } = mkDb(now);
  d.admin = async (env, tok) => { if (tok !== 'admin') throw new Error('not_admin'); return tok; };
  d.list = async (env, t, col) => [...docs.entries()].filter(([p]) => p.startsWith(col + '/')).map(([p, v]) => ({ id: p.split('/').pop(), fields: { ...v } }));
  const c = await handleStoreCode({ idToken: 'fan1', bizId: BIZ }, env, d);
  const v = await handleStoreVerify({ t: TOK, code: c.code }, env, d);
  await handleStoreBranch({ t: TOK, rid: v.rid, branch: 'דרך שלמה 93' }, env, d);
  assert.equal((await handleStoreAdmin({ idToken: 'fan1', bizId: BIZ }, env, d)).error, 'not_admin');
  const a = await handleStoreAdmin({ idToken: 'admin', bizId: BIZ }, env, d);
  assert.equal(a.links[0].t, TOK); assert.equal(a.rows.length, 1); assert.equal(a.rows[0].branch, 'דרך שלמה 93'); assert.equal(a.rows[0].memberId, 'fan1'); assert.equal('amount' in a.rows[0], false);
  ok('מרכז הניהול: רק מנהל; הקישור והמימושים');
}
console.log(`\n${n}/4 עברו`);
