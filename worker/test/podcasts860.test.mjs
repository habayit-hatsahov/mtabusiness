// §860 – פודקאסטים: הוורקר האמיתי (podcasts.js) מול Firestore בזיכרון ופידים מפוברקים.
// הרצה: node worker/test/podcasts860.test.mjs
import assert from 'node:assert/strict';
import { parseFeed, sendAtFor, refreshPodcasts, sendPodcastPushes, handleAdminPodcasts, handlePodLog, refreshExtras, refreshLikes, refreshVideos, matchVideos, TUBE, runPodcasts, SEED } from '../src/podcasts.js';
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
      const c = q.from[0].collectionId; if (q.orderBy && q.orderBy[0].field.fieldPath !== '__name__') { const k = q.orderBy[0].field.fieldPath, w = q.where?.fieldFilter; return [...docs].filter(([p, f]) => p.startsWith(c + '/') && (!w || f[k] >= val(w.value))).map(([p, f]) => ({ id: p.split('/').pop(), fields: { ...f } })).sort((a, b) => (a.fields[k] < b.fields[k] ? 1 : -1)).slice(0, q.limit); }
      const { field, op, value } = q.where.fieldFilter, after = q.startAt && q.startAt.values[0].referenceValue.split('/').pop();
      return [...docs].filter(([p, f]) => p.startsWith(c + '/') && (op === 'ARRAY_CONTAINS' ? (f[field.fieldPath] || []).includes(val(value)) : f[field.fieldPath] === val(value)))
        .map(([p, f]) => ({ id: p.split('/').pop(), fields: { ...f } })).sort((a, b) => (a.id < b.id ? -1 : 1)).filter((r) => !after || r.id > after).slice(0, q.limit);
    },
    count: async (e, t, q) => { const f = q.where.fieldFilter; return [...docs].filter(([p, x]) => p.startsWith(q.from[0].collectionId + '/') && (x[f.field.fieldPath] || []).includes(f.value.stringValue)).length; },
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
  const G = 'podcastPlays/2026-12-15_g_abcd1234_kol~big-00001'; assert.equal('vsec' in docs.get(G), false);
  await handlePodLog({ ...L, sec: 90, vsec: 50, max: 12 }, env, d); assert.equal(docs.get(G).vsec, 50); assert.equal(docs.get(G).sec, 90);   // §1024 צפייה בסרטון
  await handlePodLog({ ...L, ep: 'big-00002', sec: 40, vsec: 900, max: 1 }, env, d); assert.equal('vsec' in docs.get('podcastPlays/2026-12-15_g_abcd1234_kol~big-00002'), false);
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
{
  const now = IL('2026-12-21T12:00:00'), { s, d, docs } = mk(now), U = (p) => `https://webws.365scores.com/web/games/${p}/?appTypeId=5&langId=2&timezoneName=Asia/Jerusalem&userCountryId=6&competitors=566`;
  const g = (id, at, opp, o = {}) => ({ id, startTime: at + '+02:00', competitionId: 42, competitionDisplayName: 'ליגת העל', roundNum: 14, statusGroup: 4, homeCompetitor: { id: 566, name: 'מכבי תל אביב', score: 1 }, awayCompetitor: { id: 1, name: opp, score: 0 }, ...o });
  const idx = () => docs.get('podcasts/_index'), H = 36e5;
  assert.deepEqual(await refreshExtras(env, 't', d), { skipped: true });
  docs.set('podcasts/_index', { mode: 'on', shows: [{ id: 'kol' }] });
  const res = [g(10, '2026-12-12T19:00:00', 'הפועל ירושלים'), g(9, '2026-10-02T10:00:00', 'הפועל ירושלים', { competitionDisplayName: 'ידידות מועדונים', competitionId: 7 }), g(8, '2026-12-05T15:00:00', 'עירוני טבריה', { homeCompetitor: { id: 566, score: -1 } })];
  const cup = g(12, '2026-12-27T20:00:00', 'הפועל תל אביב', { statusGroup: 2, competitionId: 9, competitionDisplayName: 'גביע המדינה - 32 האחרונות', roundNum: undefined });
  const haifa = g(11, '2026-12-21T20:30:00', '', { statusGroup: 2, roundNum: 15, homeCompetitor: { id: 562, name: 'מכבי חיפה', score: -1 }, awayCompetitor: { id: 566, score: -1 } });
  s.feeds[U('results')] = JSON.stringify({ games: res }); s.feeds[U('fixtures')] = JSON.stringify({ games: [cup, haifa] });
  assert.equal((await refreshExtras(env, 't', d)).changed, true);
  assert.deepEqual(idx().matches, [{ id: '10', o: 'הפועל ירושלים', c: 'ליגת העל', r: 14, k: '2026-12-12T17:00:00.000Z' }, { id: '11', o: 'חיפלה', c: 'ליגת העל', r: 15, k: '2026-12-21T18:30:00.000Z' }, { id: '12', o: 'הפועל תל אביב', c: 'גביע המדינה', r: 0, k: '2026-12-27T18:00:00.000Z' }]);
  assert.equal(idx().mode, 'on'); assert.deepEqual(await refreshExtras(env, 't', d), { skipped: true });
  s.now += 6 * H; assert.equal((await refreshExtras(env, 't', d)).changed, false);
  ok('משחקים: מחזור, גביע, בלי ידידות ובלי משחק שנדחה, כל 6 שעות, וכתיבה רק כשהשתנה');

  s.now = IL('2026-12-21T21:30:00'); s.feeds[U('fixtures')] = JSON.stringify({ games: [cup] });
  await refreshExtras(env, 't', d, { force: true }); assert.deepEqual(idx().matches.map((m) => m.id), ['10', '11', '12']);
  ok('משחק שמשוחק עכשיו ונעלם משתי הרשימות נשאר');

  delete s.feeds[U('results')]; docs.set('predMatches/a', { opponent: 'הפועל באר שבע', competition: 'ליגת העל', kickoff: '2026-12-30T18:30:00.000Z', status: 'open' }); docs.set('predMatches/b', { opponent: 'הפועל תל אביב', competition: 'גביע המדינה', kickoff: '2026-12-27T18:00:00.000Z', status: 'open' }); docs.set('predMatches/c', { opponent: 'טיוטה', kickoff: '2026-12-29T18:00:00.000Z', status: 'draft' });
  assert.equal((await refreshExtras(env, 't', d, { force: true })).err, '365_500'); assert.deepEqual(idx().matches.map((m) => m.id), ['10', '11', '12', 'a']);
  s.now += H; assert.equal((await refreshExtras(env, 't', d)).err, '365_500');
  ok('המקור נפל: נשאר מה ששמור + המשחקים של Yellow League בלי כפילות, וניסיון חוזר אחרי שעה');

  const play = (day, who, ep, sec = 60, show = 'kol') => docs.set(`podcastPlays/${day}_${who}_${show}~${ep}`, { day, who, show, ep, sec });
  for (const w of ['a', 'b', 'c', 'd']) play('2026-12-20', w, 'four'); for (const w of ['a', 'b', 'c']) { play('2026-12-15', w, 'three'); play('2026-12-14', w, 'old'); play('2026-12-20', w, 'short', 29); play('2026-12-20', w, 'hidden', 60, 'zz'); }
  for (const day of ['2026-12-18', '2026-12-19', '2026-12-20']) play(day, 'a', 'one-fan');
  await refreshExtras(env, 't', d, { force: true }); assert.deepEqual(idx().top, ['four', 'three']);
  ok('הכי מושמעים: לפי אנשים שונים, 7 ימים, 30 שניות ומעלה, לפחות 3 מאזינים, רק פודקאסטים מוצגים');

  const bad = { ...d, structured: async (e, t, q) => { if (q.from[0].collectionId === 'podcastPlays') throw new Error('boom'); return d.structured(e, t, q); } }; s.now += 7 * H;
  const r = await runPodcasts(env, 't', bad); assert.ok(r.push && r.errors.some((x) => x.startsWith('extras: boom')));
  ok('תקלה במשחקים או בדירוג לא עוצרת פרקים והתראות');
}
{
  const { s, d, docs } = mk(NOON); docs.set('podcasts/_index', { mode: 'team', shows: [] }); docs.set('podcasts/pf41c22b6fc', { name: 'חוצים', feed: 'https://f.co/x', art: 'https://a.co/red.jpg', visible: true, eps: [{ id: 'e1', t: 'א', d: '2026-12-01T00:00:00.000Z' }] }); s.feeds['https://f.co/x'] = 304;
  assert.equal((await refreshPodcasts(env, 't', d)).changed, 1); assert.equal(docs.get('podcasts/_index').shows[0].art, 'images/podcasts/crossing.jpg'); assert.equal(docs.get('podcasts/pf41c22b6fc').eps.length, 1);
  assert.equal((await refreshPodcasts(env, 't', d)).changed, 0);
  ok('התמונה שלנו ל"חוצים את הכביש" נכנסת פעם אחת, גם כשהפיד לא השתנה');
}
{
  const { d, docs } = mk(NOON); docs.set('podcasts/_index', { mode: 'team', shows: [{ id: 'kol' }, { id: 'kontra' }] }); docs.set('podcastFans/a', { likeShows: ['kol'] }); docs.set('podcastFans/b', { likeShows: ['kol', 'zz'] });
  assert.equal(await refreshLikes(env, 't', d), true); assert.deepEqual(docs.get('podcasts/_index').likes, { kol: 2, kontra: 0 }); assert.equal(docs.get('podcasts/_index').mode, 'team');
  assert.equal(await refreshLikes(env, 't', d), false); docs.set('podcastFans/b', { likeShows: [] }); assert.equal(await refreshLikes(env, 't', d), true); assert.equal(docs.get('podcasts/_index').likes.kol, 1);
  ok('לבבות: ספירה לכל פודקאסט מוצג, וכתיבה רק כשהמספר השתנה');
}
// §987 סרטון לכל פרק
{
  const E = (id, ti, at, short) => `<entry><yt:videoId>${id}</yt:videoId><title>${ti}</title><link rel="alternate" href="https://www.youtube.com/${short ? 'shorts/' : 'watch?v='}${id}"/><published>${at}</published></entry>`;
  const eps = [{ id: 'e1', t: 'פרק 87 - חצי הכוס המלאה | מכבי גבוה בפסגה!', d: '2026-12-22T12:33:00.000Z' }, { id: 'e2', t: 'פרק 80 - משהו אחר לגמרי', d: '2026-12-21T12:33:00.000Z' }];
  const xml = E('mkh7r39T4Cc', 'חצי הכוס המלאה - מכבי גבוה בפסגה!', '2026-12-22T12:30:00+00:00') + E('aaaaaaaaaaa', 'פרק 80 - משהו אחר לגמרי', '2026-12-21T12:30:00+00:00', true) + E('bbbbbbbbbbb', 'חצי הכוס המלאה - מכבי גבוה בפסגה!', '2026-11-01T12:30:00+00:00');
  assert.deepEqual(matchVideos(eps, xml), { e1: 'mkh7r39T4Cc' }); ok('סרטון מתחבר לפי שם ותאריך; שורטס, תאריך רחוק ושם אחר לא');
  const { s, d } = mk(Date.parse('2026-12-22T13:00:00Z')); s.docs.set('podcasts/_index', { shows: [{ id: 'pf41c22b6fc', last: eps[0] }] }); s.docs.set('podcasts/pf41c22b6fc', { eps });
  const u = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + TUBE.pf41c22b6fc; s.feeds[u] = xml;
  await refreshVideos(env, 't', d); const x = s.docs.get('podcasts/_index'); assert.deepEqual(x.vids, { e1: 'mkh7r39T4Cc' }); assert.equal(x.tv, 'team');
  const n0 = s.fetches.length; await refreshVideos(env, 't', d); assert.equal(s.fetches.length, n0); ok('סרטונים: נשמר לצוות בלבד, ובלי פנייה ליוטיוב כשאין פרק חדש');
}
console.log(`\n${n} בדיקות עברו`);
