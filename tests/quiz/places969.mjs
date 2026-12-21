// §969 בלי מקומות משותפים: place ייחודי (שובר שוויון = מי ששמר את הניחוש הסופי מוקדם יותר), pos/shared הרשמיים בלי שינוי,
// וההשלמה החד-פעמית backfillPlaces מול store מדומה. הרצה: node tests/quiz/places969.mjs
import assert from 'node:assert/strict';
import { rank, seasonTotals, leadOf } from '../../predictions/src/engine/scoring.mjs';
import { backfillPlaces, PLACES_MARK } from '../../predictions/src/server/season.mjs';
import { own, rkHtml } from '../../predictions/src/client/photos.mjs';
import { buildScoringRun } from '../../predictions/src/engine/pipeline.mjs';

let n = 0; const ok = (name, fn) => Promise.resolve(fn()).then(() => { n++; console.log('✓', name); });

await ok('פרסום חדש: place לפי leads, וה-hash לא תלוי בזמנים', () => {
  const args = (leads) => ({ match: { id: 'Z', seasonId: 'S', status: 'pending', opponent: 'חיפה', kickoff: '2026-12-27T18:00:00.000Z', lockAt: '2026-12-27T18:00:00.000Z', squad: [] }, result: { m: 0, o: 1, ht: { m: 0, o: 0 }, scorers: [], assists: [], firstSubs: [], subScored: false },
    predictions: { A: { dir: 'W' }, B: { dir: 'W' }, C: { dir: 'W' } }, profiles: { A: { nickname: 'א' }, B: { nickname: 'ב' }, C: { nickname: 'ג' } }, leagues: [{ id: 'L', memberUids: ['A', 'C'] }], leads, by: 'x', now: '2026-12-27T21:00:00.000Z' });
  const out = buildScoringRun(args({ A: 10, B: 500, C: 60 })), w = (p) => out.writes.find((x) => x.path === p).data;
  assert.deepEqual(['A', 'B', 'C'].map((u) => [w(`predScores/Z_${u}`).pos, w(`predScores/Z_${u}`).place]), [[1, 3], [1, 1], [1, 2]]);
  assert.deepEqual(w('predStandings/S_m_Z').top.map((r) => [r.nickname, r.place, r.shared]), [['ב', 1, true], ['ג', 2, true], ['א', 3, true]]);
  assert.deepEqual(w('predStandings/S').top.map((r) => r.nickname), ['ב', 'ג', 'א']);
  assert.deepEqual(w('leagues/L/snaps/Z').members.map((m) => [m.matchPlace, m.seasonPlace]), [[2, 2], [1, 1]]);
  assert.equal(out.scores.B.lead, 500);
  assert.equal(buildScoringRun(args({})).hash, out.hash);
});

await ok('rank: place ייחודי, pos/shared בלי שינוי, שוויון לפי lead', () => {
  const r = rank([{ id: 'a', total: 50, base: 50, lead: 10 }, { id: 'b', total: 50, base: 50, lead: 900 }, { id: 'c', total: 70, base: 70 }, { id: 'd', total: 50, base: 50, lead: 10 }]);
  assert.deepEqual(r.map((x) => [x.id, x.pos, x.shared, x.place]), [['c', 1, false, 1], ['b', 2, true, 2], ['a', 2, true, 3], ['d', 2, true, 4]]);
});
await ok('rank: exact/base עדיין לפני הזמן', () => {
  const r = rank([{ id: 'a', total: 50, base: 40, exact: 1, lead: 0 }, { id: 'b', total: 50, base: 50, exact: 0, lead: 9e5 }]);
  assert.deepEqual(r.map((x) => [x.id, x.pos, x.place]), [['a', 1, 1], ['b', 2, 2]]);
});
await ok('seasonTotals: סכום ההקדמה מכל המשחקים', () => {
  const t = seasonTotals([{ a: { total: 1, base: 1, lead: 5 } }, { a: { total: 2, base: 2, lead: 7 }, b: { total: 3, base: 3 } }]);
  assert.equal(t.find((x) => x.id === 'a').lead, 12); assert.equal(t.find((x) => x.id === 'b').lead, 0);
});
await ok('leadOf: שניות לפני הנעילה; אחרי/בלי זמן = 0', () => {
  assert.equal(leadOf('2026-12-21T10:00:00Z', '2026-12-21T11:00:00Z'), 3600);
  assert.equal(leadOf('2026-12-21T12:00:00Z', '2026-12-21T11:00:00Z'), 0);
  assert.equal(leadOf(undefined, '2026-12-21T11:00:00Z'), 0);
});
await ok('לקוח: own + rkHtml - עם place בלי כפתור שוויון; בלי place (חידון) כמו קודם', () => {
  assert.deepEqual(own({ pos: 2, shared: true, place: 5 }), { pos: 5, shared: false, place: 5 });
  assert.ok(!rkHtml({ pos: 2, shared: true, place: 5 }, [], '5').includes('tie:'));
  assert.ok(rkHtml({ pos: 2, shared: true }, [{ pos: 2, shared: true }, { pos: 2, shared: true }], '2').includes('tie:2:2'));
});

// ── store מדומה ──
function fakeStore(docs) {
  const db = new Map(Object.entries(docs).map(([p, d]) => [p, structuredClone(d)]));
  const doc = (p) => (db.has(p) ? { id: p.split('/').pop(), data: structuredClone(db.get(p)) } : null);
  const match = (d, [f, op, v]) => (op === 'EQUAL' ? d[f] === v : op === 'IN' ? v.includes(d[f]) : true);
  const write = (w) => { if (w.merge) db.set(w.path, { ...(db.get(w.path) || {}), ...structuredClone(w.data) }); else if (w.delete) db.delete(w.path); else db.set(w.path, structuredClone(w.data)); };
  const store = {
    db, writes: 0,
    get: async (p) => doc(p),
    getMany: async (ps) => new Map(ps.filter((p) => db.has(p)).map((p) => [p, doc(p)])),
    queryAll: async (coll, filters) => [...db.keys()].filter((p) => p.split('/').length === 2 && p.startsWith(coll + '/')).map(doc).filter((d) => filters.every((f) => match(d.data, f))),
    query: async (coll, filters) => store.queryAll(coll, filters),
    commit: async (ws) => { store.writes += ws.length; ws.forEach(write); },
    commitAll: async (ws) => { store.writes += ws.length; ws.forEach(write); },
    tx: async (fn) => { const t = { get: async (p) => doc(p), set: (p, d) => db.set(p, d), del: (p) => db.delete(p) }; return fn(t); },
  };
  return store;
}
// עונה עם משחק אחד שפורסם (כמו חיפה): 4 אוהדים, שלושה בשוויון 50 - הנעילה 20:00
const S = 's27', M = 'm20261221_uusl', lock = '2026-12-21T18:00:00.000Z';
const pred = (u, at, m = 1) => ({ uid: u, matchId: M, dir: 'W', m, o: 0, updatedAt: at });
const base = {
  [`predMatches/${M}`]: { id: M, seasonId: S, status: 'published', lockAt: lock, kickoff: '2026-12-21T18:30:00.000Z', opponent: 'חיפה' },
  [`predictions/${M}_a`]: pred('a', '2026-12-21T17:00:00.000Z'), [`predictions/${M}_b`]: pred('b', '2026-12-20T09:00:00.000Z'), [`predictions/${M}_c`]: pred('c', '2026-12-21T17:59:00.000Z'), [`predictions/${M}_d`]: pred('d', '2026-12-19T09:00:00.000Z', 2),
  ...Object.fromEntries(['a', 'b', 'c', 'd'].map((u) => [`gameProfiles/${u}`, { nickname: 'אוהד ' + u }])),
  [`predTotals/${M}_0`]: { matchId: M, seasonId: S, s: JSON.stringify({ a: [50, 50, 0], b: [50, 50, 0], c: [50, 50, 0], d: [80, 70, 1] }) },
  ...Object.fromEntries([['a', 2], ['b', 2], ['c', 2], ['d', 1]].map(([u, p]) => [`predScores/${M}_${u}`, { uid: u, matchId: M, seasonId: S, total: u === 'd' ? 80 : 50, base: u === 'd' ? 70 : 50, exact: u === 'd' ? 1 : 0, pos: p, shared: p === 2 }])),
  ...Object.fromEntries([['a', 2], ['b', 2], ['c', 2], ['d', 1]].map(([u, p]) => [`predMe/${S}_${u}`, { uid: u, seasonId: S, pos: p, shared: p === 2, total: u === 'd' ? 80 : 50, change: u === 'a' ? 3 : null, prev: { matchId: M, pos: 5 }, periods: { m1: { pos: p, shared: p === 2, total: u === 'd' ? 80 : 50, of: 4 } } }])),
  [`predStandings/${S}_m_${M}`]: { count: 4, top: [{ nickname: 'אוהד d', total: 80, pos: 1, shared: false, g: '2:0' }, { nickname: 'אוהד a', total: 50, pos: 2, shared: true, g: '1:0' }, { nickname: 'אוהד b', total: 50, pos: 2, shared: true, g: '1:0' }, { nickname: 'אוהד c', total: 50, pos: 2, shared: true, g: '1:0' }] },
  [`predStandings/${S}`]: { count: 4, top: [{ total: 80, pos: 1 }, { total: 50, pos: 2 }, { total: 50, pos: 2 }, { total: 50, pos: 2 }] },
  [`predStandings/${S}_p_m1`]: { count: 4, top: [{ total: 80, pos: 1 }, { total: 50, pos: 2 }, { total: 50, pos: 2 }, { total: 50, pos: 2 }] },
  [`leagues/L1`]: { seasonId: S, memberUids: ['a', 'c'] },
  [`leagues/L1/snaps/season`]: { members: [{ uid: 'a', pos: 1, shared: true, total: 50, change: 1, prev: { matchId: M, pos: 2 } }, { uid: 'c', pos: 1, shared: true, total: 50, change: null, prev: null }] },
};
const settings = { seasonId: S, periods: [{ id: 'm1', from: '2026-12-13T22:00:00.000Z', to: '2027-01-13T22:00:00.000Z' }] };
const now = '2026-12-22T00:30:00.000Z';

await ok('backfill: predTotals עם lead, place בכל מקום, הניקוד/pos/g/חץ בלי שינוי', async () => {
  const st = fakeStore(base);
  const r = await backfillPlaces(st, S, { now, settings });
  assert.equal(r.backfilled, S);
  const g = (p) => st.db.get(p);
  assert.deepEqual(JSON.parse(g(`predTotals/${M}_0`).s), { a: [50, 50, 0, 3600], b: [50, 50, 0, 118800], c: [50, 50, 0, 60], d: [80, 70, 1, 205200] });
  // b שמר הכי מוקדם מבין השווים → 2, אחריו a → 3, c → 4
  assert.deepEqual(['a', 'b', 'c', 'd'].map((u) => g(`predScores/${M}_${u}`).place), [3, 2, 4, 1]);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((u) => [g(`predScores/${M}_${u}`).pos, g(`predScores/${M}_${u}`).total]), [[2, 50], [2, 50], [2, 50], [1, 80]]);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((u) => g(`predMe/${S}_${u}`).place), [3, 2, 4, 1]);
  assert.deepEqual(g(`predMe/${S}_a`).periods.m1, { pos: 2, shared: true, total: 50, of: 4, place: 3 });
  assert.equal(g(`predMe/${S}_a`).change, 3); assert.deepEqual(g(`predMe/${S}_a`).prev, { matchId: M, pos: 5 });
  const rt = g(`predStandings/${S}_m_${M}`).top;
  assert.deepEqual(rt.map((x) => [x.nickname, x.place, x.pos, x.g]), [['אוהד d', 1, 1, '2:0'], ['אוהד b', 2, 2, '1:0'], ['אוהד a', 3, 2, '1:0'], ['אוהד c', 4, 2, '1:0']]);
  assert.deepEqual(g(`predStandings/${S}`).top.map((x) => [x.nickname, x.place, x.change]), [['אוהד d', 1, null], ['אוהד b', 2, null], ['אוהד a', 3, 3], ['אוהד c', 4, null]]);
  assert.deepEqual(g(`predStandings/${S}_p_m1`).top.map((x) => x.place), [1, 2, 3, 4]);
  assert.deepEqual(g('leagues/L1/snaps/season').members.map((x) => [x.uid, x.pos, x.place, x.change]), [['a', 1, 1, 1], ['c', 1, 2, null]]);
  assert.ok(g(PLACES_MARK(S)));
  const again = await backfillPlaces(st, S, { now, settings });
  assert.equal(again.skipped, true);
});
await ok('backfill: טבלה שלא תואמת את הניקוד - שגיאה ולא נכתב כלום', async () => {
  const bad = structuredClone(base); bad[`predMe/${S}_c`].pos = 3;
  const st = fakeStore(bad);
  await assert.rejects(() => backfillPlaces(st, S, { now, settings }), /§969/);
  assert.equal(st.db.get(`predScores/${M}_a`).place, undefined);
  assert.equal(st.db.get(PLACES_MARK(S)), undefined);
});
console.log(`\n${n} בדיקות עברו`);
