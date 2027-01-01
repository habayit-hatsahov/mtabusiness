// §854 — התנגשות (409 ABORTED) בקריאה שבתוך טרנזקציה של הלבבות: מנסים שוב, לא נכשלים.
// הרצה: node worker/test/likesretry854.test.mjs   (שרת Firestore מדומה, בלי רשת)
import assert from 'node:assert/strict';
import { reconcileLikes, deleteMemberLikes } from '../src/likesv2.js';

const env = { FIREBASE_PROJECT_ID: 'demo', FIRESTORE_BASE_URL: 'http://fake' };
const P = 'projects/demo/databases/(default)/documents/';
const ABORTED = [409, { error: { code: 409, message: 'Transaction lock timeout.', status: 'ABORTED' } }];
const int = (n) => ({ integerValue: String(n) });
let calls, fail;

// fail: { action: כמה פעמים להיכשל, או תשובה קבועה }
function server({ mode = 'v2', counter = 5, likes = 2, retained = 1, likedBy = null } = {}) {
  calls = { begin: 0, rollback: 0, commit: [] };
  const docs = {
    'settings/likesMode': { mode: { stringValue: mode } },
    'bizPublic/B1': { likesCount: int(counter), ...(likedBy ? { likedBy: { arrayValue: { values: likedBy.map((u) => ({ stringValue: u })) } } } : {}) },
    'bizLikes/B1': { retainedLikes: int(retained) },
  };
  const as = (p) => ({ name: P + p, fields: docs[p], updateTime: '2027-01-01T00:00:00Z' });
  globalThis.fetch = async (url, o = {}) => {
    const u = String(url), act = (u.match(/:(\w+)$/) || [])[1] || 'get', b = o.body ? JSON.parse(o.body) : {};
    const send = (s, j) => new Response(JSON.stringify(j), { status: s });
    if (b.transaction && fail[act]) { if (Array.isArray(fail[act])) return send(...fail[act]); fail[act]--; return send(...ABORTED); }
    if (act === 'beginTransaction') return send(200, { transaction: 'tx' + (++calls.begin) });
    if (act === 'rollback') { calls.rollback++; return send(200, {}); }
    if (act === 'commit') { calls.commit.push(b.writes); return send(200, {}); }
    if (act === 'batchGet') { const p = b.documents[0].slice(P.length); return send(200, [docs[p] ? { found: as(p) } : { missing: P + p }]); }
    if (act === 'runAggregationQuery') return send(200, [{ result: { aggregateFields: { n: int(likes) } } }]);
    if (act === 'runQuery') return send(200, likedBy && b.structuredQuery.from[0].collectionId === 'bizPublic' ? [{ document: as('bizPublic/B1') }] : [{}]);
    const p = u.replace('http://fake/', '').split('?')[0];
    if (p === 'bizPublic') return send(200, { documents: [as('bizPublic/B1')] });
    return docs[p] ? send(200, as(p)) : send(404, {});
  };
}
const t = async (name, fn) => { try { await fn(); console.log('✓', name); } catch (e) { console.log('✗', name, '→', e.message); process.exitCode = 1; } };

await t('ספירת הלבבות נתקעה פעמיים: מנסים שוב, והמונה מתוקן פעם אחת', async () => {
  fail = { runAggregationQuery: 2 }; server();
  const r = await reconcileLikes(env, 't', { fix: true });
  assert.deepEqual([r.checked, r.fixed, calls.begin, calls.rollback, calls.commit.length], [1, 1, 3, 2, 1]);
  assert.equal(calls.commit[0][0].update.fields.likesCount.integerValue, '3');
});
await t('קריאת מסמך נתקעה: מחיקת חשבון מסתיימת, והספירה לא יורדת', async () => {
  fail = { batchGet: 1 }; server({ mode: 'legacy', likedBy: ['member-001', 'member-002'] });
  const r = await deleteMemberLikes(env, 't', 'member-001');
  const vals = calls.commit[0][0].update.fields.likedBy.arrayValue.values.map((x) => x.stringValue);
  assert.deepEqual([r.legacyArrays, calls.commit.length, vals.length, vals.includes('member-001'), vals[1]], [1, 1, 2, false, 'member-002']);
});
await t('התנגשות שלא נגמרת: עוצרים אחרי 5 ניסיונות, בלי כתיבה', async () => {
  fail = { runAggregationQuery: 99 }; server();
  await assert.rejects(reconcileLikes(env, 't', { fix: true }), /too much contention/);
  assert.deepEqual([calls.begin, calls.rollback, calls.commit.length], [5, 5, 0]);
});
await t('שגיאה אחרת (הרשאה) לא מנוסה שוב', async () => {
  fail = { runAggregationQuery: [403, { error: { status: 'PERMISSION_DENIED' } }] }; server();
  await assert.rejects(reconcileLikes(env, 't', { fix: true }), /count likes B1: 403/);
  assert.deepEqual([calls.begin, calls.rollback, calls.commit.length], [1, 1, 0]);
});
