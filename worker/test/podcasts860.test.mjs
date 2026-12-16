// §860 – פודקאסטים: הוורקר האמיתי (podcasts.js) מול Firestore בזיכרון ופידים מפוברקים.
// הרצה: node worker/test/podcasts860.test.mjs
import assert from 'node:assert/strict';
import { parseFeed, sendAtFor, refreshPodcasts, sendPodcastPushes, handleAdminPodcasts, handlePodLog, SEED } from '../src/podcasts.js';
let n = 0; const ok = (m) => { n++; console.log('✓', m); };
const env = { FIREBASE_PROJECT_ID: 'x' };
const item = (g, t, d, x = '') => `<item><title><![CDATA[${t}]]></title><description><![CDATA[<p>שורה &amp; ראשונה</p><p>שנייה</p>]]></description><guid isPermaLink="false">\n${g}\n</guid><pubDate>${new Date(d).toUTCString()}</pubDate><enclosure url="http://a.co/${g}.mp3?x=1&amp;y=2" length="1" type="audio/mpeg"/><itunes:duration>01:02:03</itunes:duration>${x}</item>`;
const feed = (items) => `<rss><channel><title>שם</title><description>תיאור</description><itunes:image href="https://a.co/i.jpg"/>${items.join('')}</channel></rss>`;
const IL = (s) => Date.parse(s + '+02:00');

function mk(now) {
  const docs = new Map(), sent = [], iso = (v) => (v instanceof Date ? v.toISOString() : v), norm = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, iso(v)]));
  const s = { now, feeds: {}, docs, sent, dead: new Set(), fetches: [] };
  const val = (v) => v.stringValue;
  const d = {
    token: async () => 't', admin: async (e, t) => { if (t !== 'adm') throw new Error('x'); return 'adm'; }, now: () => s.now,
    fetch: async (u) => { s.fetches.push(u); const b = s.feeds[u]; if (b === undefined) return new Response('', { status: 500 }); if (b === 304) return new Response(null, { status: 304 }); return new Response(b, { headers: { etag: 'e' } }); },
    get: async (e, t, p) => (docs.has(p) ? { id: p.split('/').pop(), fields: { ...docs.get(p) } } : null),
    patch: async (e, t, p, f) => { docs.set(p, { ...(docs.get(p) || {}), ...norm(f) }); },
    create: async (e, t, c, f) => { const id = 'r' + docs.size; docs.set(`${c}/${id}`, norm(f)); return id; },
    createId: async (e, t, c, id, f) => { const p = `${c}/${id}`; if (docs.has(p)) return false; docs.set(p, norm(f)); return true; },
    list: async (e, t, c) => [...docs].filter(([p]) => p.startsWith(c + '/')).map(([p, f]) => ({ id: p.split('/').pop(), fields: { ...f } })),
    del: async (e, t, p) => docs.delete(p),
    structured: async (e, t, q) => {
      const c = q.from[0].collectionId, { field, op, value } = q.where.fieldFilter, after = q.startAt && q.startAt.values[0].referenceValue.split('/').pop();
      return [...docs].filter(([p, f]) => p.startsWith(c + '/') && (op === 'ARRAY_CONTAINS' ? (f[field.fieldPath] || []).includes(val(value)) : f[field.fieldPath] === val(value)))
        .map(([p, f]) => ({ id: p.split('/').pop(), fields: { ...f } })).sort((a, b) => (a.id < b.id ? -1 : 1)).filter((r) => !after || r.id > after).slice(0, q.limit);
    },
    batchGet: async (e, t, ps) => new Map(ps.filter((p) => docs.has(p)).map((p) => [p, docs.get(p)])),
    fcm: async (e, t, tokens, p) => { const L = Object.entries(tokens), dk = L.filter(([, v]) => s.dead.has(v.token)).map(([k]) => k); L.forEach(([k, v]) => { if (!dk.includes(k)) sent.push({ to: v.token, ...p }); }); return { sent: L.length - dk.length, failed: dk.length, deadKeys: dk }; },
  };
  return { s, d, docs };
}
const NOON = IL('2026-12-14T12:00:00');

{
  const f = await parseFeed(feed([item('aaaaaa-1', 'פרק &amp; 1', NOON), item('http://x.y/z?q', 'פרק 2', NOON + 1000)]));
  assert.equal(f.total, 2); assert.equal(f.name, 'שם'); assert.equal(f.eps[1].id, 'aaaaaa-1'); assert.match(f.eps[0].id, /^h[0-9a-f]{24}$/);
  assert.equal(f.eps[1].u, 'https://a.co/aaaaaa-1.mp3?x=1&y=2'); assert.equal(f.eps[1].s, 3723); assert.equal(f.eps[1].x, 'שורה & ראשונה\nשנייה');
  await assert.rejects(parseFeed('<html>'), /not_a_podcast/); await assert.rejects(parseFeed('<rss><channel></channel></rss>'), /no_episodes/);
  ok('קריאת פיד: CDATA, guid עם שורות ריקות / כתובת, http→https, משך, תיאור');
}
{
  assert.equal(sendAtFor(NOON, true), NOON);
  assert.equal(sendAtFor(IL('2026-12-14T23:30:00'), true), IL('2026-12-15T08:00:00'));
  assert.equal(sendAtFor(IL('2026-12-14T07:59:30'), true), IL('2026-12-14T08:00:00'));
  assert.equal(sendAtFor(IL('2026-12-14T22:00:00'), true), IL('2026-12-14T22:00:00'));
  assert.equal(sendAtFor(IL('2026-12-14T22:59:00'), true), IL('2026-12-14T22:59:00'));
  assert.equal(sendAtFor(IL('2026-12-14T23:00:00'), true), IL('2026-12-15T08:00:00'));
  assert.equal(sendAtFor(IL('2026-12-14T23:30:00'), false), IL('2026-12-14T23:30:00'));
  ok('פרק שעולה 23:00-08:00 נדחה ל-08:00 (22:59 לא), ורק כשהאפשרות דלוקה');
}
{
  const { s, d, docs } = mk(NOON); const [A, K] = [SEED[0][2], SEED[1][2]];
  SEED.forEach(([id, , u]) => { s.feeds[u] = feed([item(id + '-old-1', 'ישן ' + id, NOON - 36e5)]); });
  await refreshPodcasts(env, 't', d);
  assert.equal(docs.get('podcasts/_index').mode, 'off'); assert.equal(docs.get('podcasts/_index').shows.length, 4);
  assert.equal([...docs.keys()].filter((k) => k.startsWith('podcastPushes/')).length, 0);
  ok('הפעלה ראשונה: ארבעה פודקאסטים, סגור לאוהדים, בלי אף התראה');

  for (const [id, f] of Object.entries({ u1: { follow: ['analysts'] }, u2: { follow: ['analysts', 'kontra'], tester: true }, u3: { follow: ['kontra'] }, u4: { follow: ['analysts'] }, u5: { follow: ['analysts'] }, gone: { follow: ['analysts'] } })) docs.set('podcastFans/' + id, f);
  for (const u of ['u1', 'u2', 'u3']) docs.set('members/' + u, { status: 'approved', nativePushTokens: { a: { token: u } } });
  docs.set('members/u4', { status: 'approved' }); docs.set('members/u5', { status: 'pending', nativePushTokens: { a: { token: 'u5' } } });
  s.feeds[A] = feed([item('new-off-1', 'חדש בזמן סגור', NOON), item('analysts-old-1', 'ישן analysts', NOON - 36e5)]);
  await refreshPodcasts(env, 't', d); assert.equal((await sendPodcastPushes(env, 't', d)).sent, 0); assert.equal([...docs.keys()].filter((k) => k.startsWith('podcastPushes/')).length, 0);
  ok('כשהסקשן סגור פרק חדש נכנס לרשימה ולא נשלחת התראה');

  const save = (m) => handleAdminPodcasts({ idToken: 'adm', op: 'save', mode: m, pushTitle: 'פרק חדש של {podcast}', pushBody: '{episode}', quiet: true, shows: SEED.map(([id]) => ({ id, visible: true, push: true })) }, env, d);
  assert.equal((await handleAdminPodcasts({ idToken: 'no', op: 'save' }, env, d)).error, 'not_admin');
  assert.equal((await save('team')).ok, true);
  s.feeds[A] = feed([item('new-team-1', 'לצוות', NOON)]); await refreshPodcasts(env, 't', d); await sendPodcastPushes(env, 't', d);
  assert.deepEqual(s.sent.map((x) => x.to), ['u2']); assert.equal(s.sent[0].data.link, '/podcasts.html?open=new-team-1&src=push'); s.sent.length = 0;
  ok('מצב צוות: רק מי שסומן לבדיקה מקבל');

  await save('on'); docs.get('members/u1').nativePushTokens.b = { token: 'deadt' }; s.dead.add('deadt');
  s.feeds[A] = feed([item('new-on-01', 'פרק 7', NOON), item('new-on-00', 'פרק 6', NOON - 6e4)]); await refreshPodcasts(env, 't', d);
  await sendPodcastPushes(env, 't', d);
  assert.deepEqual(s.sent.map((x) => x.to).sort(), ['u1', 'u2']); assert.equal(s.sent[0].title, 'פרק חדש של האנליסטים'); assert.equal(s.sent[0].body, 'פרק 7');
  const p = docs.get('podcastPushes/analysts_new-on-01'); assert.equal(p.status, 'sent'); assert.equal(p.sent, 2); assert.equal(p.noDevice, 1);
  assert.deepEqual(docs.get('members/u1').nativePushTokens, { a: { token: 'u1' } }); assert.equal(docs.has('podcastFans/gone'), false);
  ok('פתוח: רק העוקבים, התראה אחת לשני פרקים יחד, לא-מאושר לא מקבל, טוקן מת וחשבון שנמחק מתנקים');
  s.sent.length = 0; await refreshPodcasts(env, 't', d); await sendPodcastPushes(env, 't', d); assert.equal(s.sent.length, 0);
  ok('ריצה נוספת לא שולחת שוב');

  s.now = IL('2026-12-14T23:10:00'); s.feeds[K] = feed([item('night-001', 'פרק לילה', s.now - 6e4)]); await refreshPodcasts(env, 't', d); await sendPodcastPushes(env, 't', d); assert.equal(s.sent.length, 0);
  s.now = IL('2026-12-15T08:02:00'); await sendPodcastPushes(env, 't', d); assert.deepEqual(s.sent.map((x) => x.to).sort(), ['u2', 'u3']);
  ok('פרק לילה נשלח בבוקר');

  s.sent.length = 0; s.feeds[A] = feed([item('vold-ep-1', 'פרק מלפני חודש', s.now - 30 * 864e5)]); await refreshPodcasts(env, 't', d); await sendPodcastPushes(env, 't', d); assert.equal(s.sent.length, 0);
  s.feeds[A] = feed([item('newguid-9', 'פרק מלפני חודש', s.now)]); await refreshPodcasts(env, 't', d); await sendPodcastPushes(env, 't', d); assert.equal(s.sent.length, 0);
  ok('פרק ישן, או אותו פרק עם מזהה חדש, לא שולח התראה');

  for (let i = 0; i < 650; i++) { const id = 'z' + String(i).padStart(4, '0'); docs.set('podcastFans/' + id, { follow: ['kol'] }); docs.set('members/' + id, { status: 'approved', nativePushTokens: { a: { token: id } } }); }
  s.feeds[SEED[2][2]] = feed([item('big-00001', 'גדול', s.now)]); await refreshPodcasts(env, 't', d);
  await sendPodcastPushes(env, 't', d); assert.equal(s.sent.length, 600); await sendPodcastPushes(env, 't', d); assert.equal(s.sent.length, 650); assert.equal(new Set(s.sent.map((x) => x.to)).size, 650);
  ok('650 עוקבים: נשלח בשתי ריצות, כל אחד פעם אחת');

  s.feeds[A] = undefined; delete s.feeds[A]; const r = await refreshPodcasts(env, 't', d); assert.match(r.errors[0], /analysts: http_500/); assert.ok(docs.get('podcasts/analysts').eps.length);
  ok('פיד שנפל: השגיאה נרשמת, הפרקים הקיימים נשארים');

  s.feeds['https://new.co/rss'] = feed([item('added-001', 'נוסף', s.now)]);
  assert.equal((await handleAdminPodcasts({ idToken: 'adm', op: 'preview', feed: 'https://open.spotify.com/x' }, env, d)).error, 'bad_feed');
  assert.equal((await handleAdminPodcasts({ idToken: 'adm', op: 'preview', feed: 'http://127.0.0.1/rss' }, env, d)).error, 'bad_feed');
  const a = await handleAdminPodcasts({ idToken: 'adm', op: 'add', feed: 'https://new.co/rss' }, env, d); assert.equal(a.ok, true); assert.equal(docs.get('podcasts/' + a.id).visible, false);
  assert.equal((await handleAdminPodcasts({ idToken: 'adm', op: 'add', feed: 'https://new.co/rss' }, env, d)).error, 'exists');
  ok('הוספת פודקאסט: נכנס מוסתר, בלי כפילות, כתובת לא תקינה נדחית');

  const shows = () => [...SEED.map(([id]) => ({ id, visible: true, push: true })), { id: a.id, visible: true, push: true }];
  const save2 = (sh) => handleAdminPodcasts({ idToken: 'adm', op: 'save', mode: 'on', pushTitle: 'פרק חדש של {podcast}', pushBody: '{episode}', quiet: true, shows: sh }, env, d);
  assert.equal((await save2(shows().map((x) => (x.id === a.id ? { ...x, name: '  רז אמיר   על מכבי ' } : x)))).ok, true);
  assert.equal(docs.get('podcasts/' + a.id).name, 'רז אמיר על מכבי');
  assert.equal(docs.get('podcasts/_index').shows.find((x) => x.id === a.id).name, 'רז אמיר על מכבי');
  await refreshPodcasts(env, 't', d, { force: true }); assert.equal(docs.get('podcasts/' + a.id).name, 'רז אמיר על מכבי');
  await save2(shows().map((x) => (x.id === a.id ? { ...x, name: '   ' } : x))); await save2(shows());
  assert.equal(docs.get('podcasts/' + a.id).name, 'רז אמיר על מכבי'); assert.equal(docs.get('podcasts/analysts').name, 'האנליסטים');
  await save2(shows().map((x) => (x.id === 'kol' ? { ...x, name: 'x'.repeat(200) } : x))); assert.equal(docs.get('podcasts/kol').name.length, 80);
  ok('שינוי שם: נשמר בניהול וברשימה, משיכת הפיד לא דורסת, שם ריק או חסר לא משנה');

  const L = { dev: 'abcd1234', show: 'kol', ep: 'big-00001' };
  assert.equal((await handlePodLog({ ...L, sec: 40, max: 12 }, env, d)).ok, true); assert.equal(docs.get('podcastPlays/2026-12-15_g_abcd1234_kol~big-00001').sec, 40);
  assert.equal((await handlePodLog({ ...L, act: 'land' }, env, d)).ok, true);
  for (const bad of [{ ...L, sec: 1e9, max: 1 }, { ...L, ep: 'a/b', act: 'land' }, { ...L, act: 'zzz' }, null]) assert.equal((await handlePodLog(bad, env, d)).error, 'invalid_request');
  ok('מדידה של אורח: נשמר תקין, דחייה של ערכים חריגים');
}
{ // §883 האוהד בוחר "לא בין 23:00 ל-08:00", והניהול לא מעכב
  const { s, d, docs } = mk(NOON); const A = SEED[0][2];
  SEED.forEach(([id, , u]) => { s.feeds[u] = feed([item(id + '-old-1', 'ישן ' + id, NOON - 36e5)]); });
  await refreshPodcasts(env, 't', d);
  const save = (quiet) => handleAdminPodcasts({ idToken: 'adm', op: 'save', mode: 'on', pushTitle: 'פרק חדש של {podcast}', pushBody: '{episode}', quiet, shows: SEED.map(([id]) => ({ id, visible: true, push: true })) }, env, d);
  await save(false);
  docs.set('podcastFans/any', { follow: ['analysts'] }); docs.set('podcastFans/qt', { follow: ['analysts'], quiet: true });
  for (const u of ['any', 'qt']) docs.set('members/' + u, { status: 'approved', nativePushTokens: { a: { token: u } } });
  const run = async (at, g) => { s.now = at; s.feeds[A] = feed([item(g, 'פרק ' + g, at - 6e4)]); await refreshPodcasts(env, 't', d); await sendPodcastPushes(env, 't', d); };

  await run(IL('2026-12-14T23:40:00'), 'late-0001');
  assert.deepEqual(s.sent.map((x) => x.to), ['any']);
  assert.equal(docs.get('podcastPushes/analysts_late-0001_am').status, 'queued');
  s.now = IL('2026-12-15T07:59:00'); await sendPodcastPushes(env, 't', d); assert.deepEqual(s.sent.map((x) => x.to), ['any']);
  s.now = IL('2026-12-15T08:01:00'); await sendPodcastPushes(env, 't', d); assert.deepEqual(s.sent.map((x) => x.to), ['any', 'qt']);
  await sendPodcastPushes(env, 't', d); assert.equal(s.sent.length, 2);
  ok('פרק ב-23:40: מי שלא ביקש שקט מקבל מיד, מי שביקש - ב-08:00, כל אחד פעם אחת');

  s.sent.length = 0; await run(IL('2026-12-15T22:30:00'), 'eve-00001');
  assert.deepEqual(s.sent.map((x) => x.to).sort(), ['any', 'qt']); assert.equal(docs.has('podcastPushes/analysts_eve-00001_am'), false);
  ok('פרק ב-22:30: שניהם מקבלים מיד, אין שליחה שנייה');

  s.sent.length = 0; await save(true); await run(IL('2026-12-16T01:15:00'), 'adm-00001');
  assert.equal(s.sent.length, 0); assert.equal(docs.has('podcastPushes/analysts_adm-00001_am'), false);
  s.now = IL('2026-12-16T08:00:30'); await sendPodcastPushes(env, 't', d); assert.deepEqual(s.sent.map((x) => x.to).sort(), ['any', 'qt']);
  ok('הניהול מעכב: פרק ב-01:15 נשלח לכולם ב-08:00, פעם אחת');
}
console.log(`\n${n} בדיקות עברו`);
