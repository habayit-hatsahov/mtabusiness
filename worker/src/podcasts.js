// ══ §860 — פודקאסטים ══════════════════════════════════════════════════════════════════════════
// מושך את הפרקים מה-RSS הפתוח של כל פודקאסט, מזהה פרק חדש ושולח התראה למי שלחץ "למעקב ועדכונים".
//
//   podcasts/_index   ציבורי: mode (off / team / on), הפודקאסטים המוצגים + הפרק האחרון של כל אחד, נוסח ההתראה
//   podcasts/{id}     ציבורי: שם, תיאור, תמונה, 150 הפרקים האחרונים. order / visible / push = הניהול
//   podcastNotes/{id} ציבורי: תיאורי הפרקים (נטענים רק כשפותחים את הנגן המלא)
//                     + §955 matches = [{id, o: יריבה, c: מסגרת, r: מחזור, k: פתיחה}] · top = מזהי הפרקים הכי מושמעים בשבוע · §956 likes = {id: כמה לבבות}
//   podcastState/{id} פרטי: etag, אילו פרקים כבר ראינו · _run = הבדיקה האחרונה
//   podcastPushes/{show}_{ep}  פרטי: התראה אחת לפרק (יצירה לפי מזהה - אין שליחה כפולה)
//   podcastFans/{uid} של החבר: follow, likeShows, likeEps, saved, clips · tester (רק מהניהול)
//   podcastPlays/{day}_{who}_{show}~{ep}, podcastActs/{auto}  מדידה (חבר כותב ישירות, אורח דרך /pod-log)
//
// הפודקאסטים עצמם לא נשמרים אצלנו: הנגן מנגן ישירות מהשרת של היוצר, וכך גם ההאזנה נספרת אצלו.
import { getGoogleAccessToken, verifyAdminIdToken } from './jwt.js';
import { firestoreGetDoc, firestorePatch, firestoreCreateDoc, firestoreCreateDocWithId, firestoreListDocs, firestoreDeleteDoc, firestoreStructured, firestoreCount, firestoreBatchGet, fsValue } from './firestore.js';
import { sendFcmToMember } from './fcm.js';
import { ourTeam } from '../../predictions/src/admin/fixtures365.mjs';
import { MTA, Q as Q365 } from '../../predictions/src/admin/scores365.mjs';

export const SEED = [
  ['analysts', 'האנליסטים', 'https://anchor.fm/s/e74618f0/podcast/rss', 'https://podcasts.apple.com/il/podcast/id1609659333'],
  ['kontra', 'הקונטרה', 'https://feeds.megaphone.fm/POLTD4724263630', 'https://podcasts.apple.com/il/podcast/id1823753776'],
  ['kol', 'הקול מהיציע', 'https://anchor.fm/s/7ebb3810/podcast/rss', 'https://podcasts.apple.com/il/podcast/id1606106175'],
  ['kometz', 'קומץ עמה', 'https://anchor.fm/s/e5b6700c/podcast/rss', 'https://podcasts.apple.com/il/podcast/id1697340833'],
];
export const DEFAULTS = { mode: 'off', pushTitle: 'פרק חדש של {podcast}', pushBody: '{episode}', quiet: true };
// §955 תמונות שלנו במקום התמונה מהפיד: "חוצים את הכביש" בצהוב-כחול במקום אדום (רמי)
const ART = { pf41c22b6fc: 'images/podcasts/crossing.jpg' };
const KEEP = 150, NOTE_MAX = 2000, PAGE = 300, FRESH_MS = 3 * 864e5;

const DF = {
  token: getGoogleAccessToken, admin: verifyAdminIdToken, fetch: (...a) => fetch(...a), now: () => Date.now(), fcm: sendFcmToMember,
  get: firestoreGetDoc, patch: firestorePatch, create: firestoreCreateDoc, createId: firestoreCreateDocWithId, list: firestoreListDocs, del: firestoreDeleteDoc,
  structured: firestoreStructured, count: firestoreCount, batchGet: firestoreBatchGet,
};

// ── קריאת ה-RSS ─────────────────────────────────────────────────────────────────────────────
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const cp = (n) => { try { return String.fromCodePoint(n); } catch (e) { return ''; } };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? cp(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] ?? m));
function tag(xml, name) {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(xml);
  if (!m) return '';
  const c = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(m[1]);
  return (c ? c[1] : decode(m[1])).trim();
}
const attr = (xml, name, a) => { const m = new RegExp(`<${name}\\s[^>]*?\\b${a}="([^"]*)"`, 'i').exec(xml); return m ? decode(m[1]).trim() : ''; };
// תיאור: HTML → טקסט. אחרי הסרת התגיות מפענחים שוב (יש פידים עם קידוד כפול)
const plain = (s) => decode(s.replace(/<\s*br\s*\/?>/gi, '\n').replace(/<\/(p|div|li)>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const secs = (v) => (/^\d+$/.test(v) ? +v : /^\d+(:\d{1,2}){1,2}$/.test(v) ? v.split(':').reduce((s, x) => s * 60 + +x, 0) : 0);
async function hash(s) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...b].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
}
export async function parseFeed(xml) {
  const at = xml.search(/<item[\s>]/i);
  const head = at < 0 ? xml : xml.slice(0, at);
  if (!/<channel[\s>]/i.test(head)) throw new Error('not_a_podcast');
  const eps = [];
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const it = m[0], u = attr(it, 'enclosure', 'url'), d = new Date(tag(it, 'pubDate'));
    if (!/^https?:\/\//i.test(u) || isNaN(d)) continue;
    const g = tag(it, 'guid') || u;
    eps.push({ id: /^[\w-]{6,80}$/.test(g) ? g : 'h' + (await hash(g)), t: plain(tag(it, 'title')).slice(0, 300), d: d.toISOString(), s: secs(tag(it, 'itunes:duration')), u: u.replace(/^http:/i, 'https:'), x: plain(tag(it, 'description') || tag(it, 'itunes:summary')).slice(0, NOTE_MAX) });
  }
  if (!eps.length) throw new Error('no_episodes');
  eps.sort((a, b) => b.d.localeCompare(a.d));
  const art = attr(head, 'itunes:image', 'href');
  return { name: plain(tag(head, 'title')).slice(0, 80), desc: plain(tag(head, 'description')).slice(0, 1200), art: /^https:/i.test(art) ? art : '', total: eps.length, eps };
}
const feedOk = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && /\.[a-z]{2,}$/i.test(x.hostname) && u.length < 400; } catch (e) { return false; } };
async function fetchFeed(d, url, st) {
  const h = { 'User-Agent': 'YellowZone/1.0 (podcasts)', Accept: 'application/rss+xml, application/xml, text/xml' };
  if (st && st.etag) h['If-None-Match'] = st.etag;
  if (st && st.lastMod) h['If-Modified-Since'] = st.lastMod;
  const r = await d.fetch(url, { headers: h, signal: AbortSignal.timeout(20000) });
  if (r.status === 304) return null;
  if (!r.ok) throw new Error('http_' + r.status);
  const xml = await r.text();
  if (xml.length > 8e6) throw new Error('feed_too_big');
  return { ...(await parseFeed(xml)), etag: r.headers.get('etag') || '', lastMod: r.headers.get('last-modified') || '' };
}

// ── שעון ישראל ───────────────────────────────────────────────────────────────────────────────
const ilHour = (t) => +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', hourCycle: 'h23' }).format(new Date(t));
export const ilDay = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
// §883 השעות השקטות: 23:00-08:00 שעון ישראל. quiet בניהול = עיכוב לכולם; podcastFans.quiet = רק לאוהד שבחר
export const isQuietHour = (t) => { const h = ilHour(t); return h >= 23 || h < 8; };
export function sendAtFor(now, quiet) {
  const night = isQuietHour;
  if (!quiet || !night(now)) return now;
  let t = Math.ceil(now / 6e4) * 6e4;
  while (night(t)) t += 6e4;
  return t;
}

// ── רענון ────────────────────────────────────────────────────────────────────────────────────
const pubShow = ({ id, fields: f }) => ({ id, name: f.name || '', art: f.art || '', total: f.total || 0, last: f.eps && f.eps[0] ? f.eps[0] : null });
const byOrder = (a, b) => (a.fields.order ?? 99) - (b.fields.order ?? 99);
async function readShows(env, t, d) { return (await d.list(env, t, 'podcasts', 60)).filter((x) => x.id !== '_index').sort(byOrder); }
async function writeIndex(env, t, d, extra) {
  const shows = (await readShows(env, t, d)).filter((s) => s.fields.visible === true && s.fields.eps && s.fields.eps.length).map(pubShow);
  await d.patch(env, t, 'podcasts/_index', { ...(extra || {}), shows, updatedAt: new Date(d.now()) });
}
async function saveFeed(env, t, d, id, f) {
  const eps = f.eps.slice(0, KEEP);
  await d.patch(env, t, 'podcasts/' + id, { desc: f.desc, total: f.total, eps: eps.map(({ x, ...e }) => e), updatedAt: new Date(d.now()) });
  await d.patch(env, t, 'podcastNotes/' + id, { json: JSON.stringify(Object.fromEntries(eps.map((e) => [e.id, e.x]))) });
}
export async function refreshPodcasts(env, t, d = DF, { force } = {}) {
  const idx = await d.get(env, t, 'podcasts/_index');
  if (!idx) {
    for (const [i, [id, name, feed, apple]] of SEED.entries()) await d.createId(env, t, 'podcasts', id, { name, feed, apple, art: `images/podcasts/${id}.jpg`, order: i, visible: true, push: true, total: 0, eps: [] });
    await d.patch(env, t, 'podcasts/_index', { ...DEFAULTS, shows: [] });
  }
  const set = { ...DEFAULTS, ...(idx ? idx.fields : {}) }, now = d.now();
  const out = { changed: 0, queued: 0, errors: [] };
  for (const s of await readShows(env, t, d)) {
    try {
      if (ART[s.id] && s.fields.art !== ART[s.id]) { await d.patch(env, t, 'podcasts/' + s.id, { art: ART[s.id] }); out.changed++; }
      const st = (await d.get(env, t, 'podcastState/' + s.id))?.fields || {};
      const empty = !(s.fields.eps && s.fields.eps.length);
      const f = await fetchFeed(d, s.fields.feed, force || empty ? null : st);
      if (!f) continue;
      const known = new Set(st.known || []), titles = new Set((s.fields.eps || []).slice(0, 8).map((e) => e.t));
      const fresh = known.size ? f.eps.filter((e) => !known.has(e.id) && !titles.has(e.t) && now - new Date(e.d) < FRESH_MS && new Date(e.d) <= now + 36e5) : [];
      await saveFeed(env, t, d, s.id, f);
      // קודם ההתראה ורק אז "ראינו": נפילה באמצע חוזרת על עצמה בריצה הבאה, והמזהה מונע כפילות
      if (fresh.length && s.fields.visible === true && s.fields.push !== false && set.mode !== 'off') {
        const e = fresh[0];   // הועלו כמה יחד - התראה אחת, על החדש ביותר
        const base = { show: s.id, showName: s.fields.name, ep: e.id, title: e.t, status: 'queued', mode: set.mode, createdAt: new Date(now), sent: 0, failed: 0, noDevice: 0, cursor: '' };
        // §883 הניהול לא מעכב ועכשיו 23:00-08:00: עכשיו לכל מי שלא ביקש שקט, ו-08:00 רק למי שביקש
        const split = set.quiet === false && isQuietHour(now);
        if (await d.createId(env, t, 'podcastPushes', `${s.id}_${e.id}`, { ...base, sendAt: new Date(sendAtFor(now, set.quiet !== false)), ...(split ? { skipQuiet: true } : {}) })) out.queued++;
        if (split && await d.createId(env, t, 'podcastPushes', `${s.id}_${e.id}_am`, { ...base, sendAt: new Date(sendAtFor(now, true)), onlyQuiet: true })) out.queued++;
      }
      await d.patch(env, t, 'podcastState/' + s.id, { etag: f.etag, lastMod: f.lastMod, known: [...new Set([...f.eps.map((e) => e.id), ...known])].slice(0, 1500), changedAt: new Date(now) });
      out.changed++;
    } catch (e) { out.errors.push(`${s.id}: ${String(e.message || e).slice(0, 120)}`); }
  }
  if (out.changed || !idx) await writeIndex(env, t, d);
  await d.patch(env, t, 'podcastState/_run', { at: new Date(now), errors: out.errors });
  return out;
}

// ── ההתראות ──────────────────────────────────────────────────────────────────────────────────
// ⚠️ הסמן נשמר **לפני** השליחה של כל קבוצה: נפילה באמצע = חלק לא קיבלו, אף פעם לא פעמיים.
export async function sendPodcastPushes(env, t, d = DF) {
  const open = [];
  for (const s of ['queued', 'sending']) open.push(...await d.structured(env, t, { from: [{ collectionId: 'podcastPushes' }], where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: fsValue(s) } }, limit: 10 }));
  const due = open.filter((p) => new Date(p.fields.sendAt).getTime() <= d.now());
  if (!due.length) return { sent: 0 };
  const set = { ...DEFAULTS, ...((await d.get(env, t, 'podcasts/_index'))?.fields || {}) };
  let budget = 2, total = 0;
  for (const p of due) {
    const f = p.fields, path = 'podcastPushes/' + p.id;
    let { sent = 0, failed = 0, noDevice = 0, cursor = '' } = f, done = false;
    if (set.mode === 'off') { await d.patch(env, t, path, { status: 'cancelled' }); continue; }
    const fill = (s) => String(s).replaceAll('{podcast}', f.showName || '').replaceAll('{episode}', f.title || '');
    const link = `/podcasts.html?open=${encodeURIComponent(f.ep)}&src=push`;
    const payload = { title: fill(set.pushTitle).slice(0, 100), body: fill(set.pushBody).slice(0, 200), data: { link } };
    while (budget > 0 && !done) {
      budget--;
      const q = { from: [{ collectionId: 'podcastFans' }], where: { fieldFilter: { field: { fieldPath: 'follow' }, op: 'ARRAY_CONTAINS', value: fsValue(f.show) } }, orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }], select: { fields: [{ fieldPath: 'tester' }, { fieldPath: 'quiet' }] }, limit: PAGE };
      if (cursor) q.startAt = { values: [{ referenceValue: `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/podcastFans/${cursor}` }], before: false };
      const fans = await d.structured(env, t, q);
      done = fans.length < PAGE;
      if (fans.length) cursor = fans[fans.length - 1].id;
      await d.patch(env, t, path, { status: 'sending', cursor, startedAt: new Date(d.now()) });
      const mem = fans.length ? await d.batchGet(env, t, fans.map((x) => 'members/' + x.id), ['status', 'isAdmin', 'nativePushTokens']) : new Map();
      for (let i = 0; i < fans.length; i += 10) {
        await Promise.all(fans.slice(i, i + 10).map(async (fan) => {
          const m = mem.get('members/' + fan.id);
          if (!m) { await d.del(env, t, 'podcastFans/' + fan.id).catch(() => {}); return; }   // החשבון נמחק
          if (m.status !== 'approved' || (set.mode === 'team' && !(fan.fields.tester === true || m.isAdmin === true))) return;
          if ((f.skipQuiet === true && fan.fields.quiet === true) || (f.onlyQuiet === true && fan.fields.quiet !== true)) return;   // §883
          const tokens = m.nativePushTokens || {};
          if (!Object.keys(tokens).length) { noDevice++; return; }
          try {
            const r = await d.fcm(env, t, tokens, payload);
            if (r.sent) sent++; else failed++;
            if (r.deadKeys && r.deadKeys.length) {
              const left = { ...tokens }; r.deadKeys.forEach((k) => delete left[k]);
              await d.patch(env, t, 'members/' + fan.id, { nativePushTokens: left }).catch(() => {});
            }
          } catch (e) { failed++; }
        }));
      }
      await d.patch(env, t, path, { sent, failed, noDevice, ...(done ? { status: 'sent', sentAt: new Date(d.now()) } : {}) });
    }
    total += sent;
  }
  return { sent: total };
}
export async function runPodcasts(env, t, d = DF) {
  const r = await refreshPodcasts(env, t, d), push = await sendPodcastPushes(env, t, d);
  try { r.extras = await refreshExtras(env, t, d); } catch (e) { r.errors.push('extras: ' + String(e.message || e).slice(0, 120)); }   // אחרון: תקלה כאן לא נוגעת בפרקים ובהתראות
  try { r.videos = await refreshVideos(env, t, d); } catch (e) { r.errors.push('videos: ' + String(e.message || e).slice(0, 120)); }
  try { r.likes = await refreshLikes(env, t, d); } catch (e) { r.errors.push('likes: ' + String(e.message || e).slice(0, 120)); }
  return { ...r, push };
}
// ── §987 הסרטון של כל פרק ביוטיוב → podcasts/_index.vids {מזהה פרק: מזהה סרטון} ─────────────
// הפיד הציבורי של הערוץ (15 העלאות אחרונות). רק פודקאסטים מצולמים. מי רואה: _index.tv ('team' / 'on'), נבדק בדף.
export const TUBE = { kontra: 'UCfq6lwKCnlIV91miLL6ORxw', pf41c22b6fc: 'UCWB9YpzsMaNpzyGlmAVPOLw', kol: 'UC-CQf3M5Ce76kFYLtN-JLnQ', pb8871a5328: 'UCSaKRMQl3yX0MgB27G3_e2g' };
const DAY = 864e5, VID_GAP = 20 * 6e4;
const bare = (s) => String(s).replace(/(הקונטרה|קונטרה|חוצים את הכביש)/g, ' ').replace(/פרק\s*#?\d+/g, ' ').toLowerCase().replace(/[^\u05d0-\u05eaa-z0-9]/g, '');
function same(a, b) {   // 0-1: כמה הכותרות דומות (זוגות אותיות)
  a = bare(a); b = bare(b); if (a.length < 4 || b.length < 4) return 0; if (a === b) return 1;
  const g = (s) => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); } return m; };
  const A = g(a), B = g(b); let n = 0; for (const [k, v] of A) n += Math.min(v, B.get(k) || 0); return 2 * n / (a.length + b.length - 2);
}
export function matchVideos(eps, xml) {
  const V = [...xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map((m) => ({ id: tag(m[0], 'yt:videoId'), t: tag(m[0], 'title'), at: Date.parse(tag(m[0], 'published')), short: /\/shorts\//.test(attr(m[0], 'link', 'href')) }))
    .filter((v) => /^[\w-]{11}$/.test(v.id) && !v.short && v.at);
  const out = {}, used = new Set(), P = [];
  for (const e of eps) for (const v of V) { if (Math.abs(v.at - new Date(e.d)) > 4 * DAY) continue; const n = same(e.t, v.t); if (n >= 0.8) P.push([n, e.id, v.id]); }
  P.sort((a, b) => b[0] - a[0]).forEach(([, e, v]) => { if (!out[e] && !used.has(v)) { out[e] = v; used.add(v); } });
  return out;
}
export async function refreshVideos(env, t, d = DF) {
  const idx = (await d.get(env, t, 'podcasts/_index'))?.fields, now = d.now(); if (!idx) return false;
  const old = idx.vids || {}, shows = (idx.shows || []).filter((s) => TUBE[s.id]);
  // יש מה לחפש רק כשהפרק האחרון חדש ועוד בלי סרטון (או בפעם הראשונה), ולא יותר מפעם ב-20 דקות
  if (idx.vids && !shows.some((s) => s.last && !old[s.last.id] && now - new Date(s.last.d) < 4 * DAY)) return false;
  const st = (await d.get(env, t, 'podcastState/_videos'))?.fields || {};
  if (st.at && now - new Date(st.at) < VID_GAP) return false;
  const vids = {}, errors = [];
  await Promise.all(shows.map(async (s) => {
    const eps = ((await d.get(env, t, 'podcasts/' + s.id))?.fields.eps || []).slice(0, 60);
    for (const e of eps) if (old[e.id]) vids[e.id] = old[e.id];
    if (idx.vids && eps[0] && old[eps[0].id]) return;
    try {
      const r = await d.fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + TUBE[s.id], { headers: { Accept: 'application/atom+xml, text/xml' }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error('http_' + r.status);
      Object.assign(vids, { ...matchVideos(eps.filter((e) => !old[e.id]), await r.text()) });
    } catch (e) { errors.push(s.id + ': ' + String(e.message || e).slice(0, 80)); }
  }));
  const changed = !idx.vids || Object.keys(vids).length !== Object.keys(old).length || Object.entries(vids).some(([k, v]) => old[k] !== v);
  if (changed && (Object.keys(vids).length || !errors.length)) await d.patch(env, t, 'podcasts/_index', { vids, tv: idx.tv || 'team' });
  await d.patch(env, t, 'podcastState/_videos', { at: new Date(now), errors, count: Object.keys(vids).length });
  return changed;
}
// §956 כמה לבבות לכל פודקאסט → podcasts/_index.likes {id: מספר}. נכתב רק כשהשתנה
export async function refreshLikes(env, t, d = DF) {
  const idx = (await d.get(env, t, 'podcasts/_index'))?.fields; if (!idx) return false;
  const old = idx.likes || {}, likes = {};
  await Promise.all((idx.shows || []).map(async (s) => { likes[s.id] = await d.count(env, t, { from: [{ collectionId: 'podcastFans' }], where: { fieldFilter: { field: { fieldPath: 'likeShows' }, op: 'ARRAY_CONTAINS', value: fsValue(s.id) } } }); }));
  if (Object.keys(old).length === Object.keys(likes).length && Object.entries(likes).every(([k, v]) => old[k] === v)) return false;
  await d.patch(env, t, 'podcasts/_index', { likes }); return true;
}

// ── §955 המשחקים והכי מושמעים (הדף מחבר כל פרק למשחק לפי התאריך והכותרת) ────────────────────
const H = 36e5, PAST = 12, NEXT = 3, OFF = ['draft', 'cancelled', 'void'];
const comp = (g) => { const n = String(g.competitionDisplayName || ''); return g.competitionId === 42 || n === 'ליגת העל' ? 'ליגת העל' : /טוטו/.test(n) ? 'גביע הטוטו' : /גביע המדינה/.test(n) ? 'גביע המדינה' : /אלוף האלופים/.test(n) ? 'אלוף האלופים' : 'אירופה'; };
export function parseMatches(games) {
  return (games || []).filter((g) => [g.homeCompetitor?.id, g.awayCompetitor?.id].includes(MTA) && !/ידידות/.test(g.competitionDisplayName || '') && !isNaN(Date.parse(g.startTime))
    && (g.statusGroup === 2 || g.statusGroup === 3 || (g.statusGroup === 4 && g.homeCompetitor.score >= 0)))   // 4 בלי תוצאה = נדחה או בוטל
    .map((g) => { const c = comp(g); return { id: String(g.id), o: ourTeam(g.homeCompetitor.id === MTA ? g.awayCompetitor : g.homeCompetitor), c, r: c === 'ליגת העל' && g.roundNum > 0 ? g.roundNum : 0, k: new Date(g.startTime).toISOString() }; })
    .filter((m) => m.o);
}
const windowed = (L, now) => { const a = L.sort((x, y) => x.k.localeCompare(y.k)), i = a.filter((m) => Date.parse(m.k) <= now).length; return a.slice(Math.max(0, i - PAST), i + NEXT); };
async function loadMatches(env, t, d, old) {
  const now = d.now();
  try {
    const get = async (p) => { const r = await d.fetch(`https://webws.365scores.com/web/games/${p}/?${Q365}&competitors=${MTA}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('365_' + r.status); return (await r.json()).games; };
    const [a, b] = await Promise.all([get('results'), get('fixtures')]), L = [...new Map(parseMatches([...(a || []), ...(b || [])]).map((m) => [m.id, m])).values()];
    if (!L.length) throw new Error('365_empty');
    // משחק שמתנגן עכשיו עלול לא להופיע באף רשימה: נשאר מהפעם הקודמת
    for (const m of old) if (Math.abs(now - Date.parse(m.k)) < 6 * H && !L.some((x) => x.id === m.id)) L.push(m);
    return { L: windowed(L, now) };
  } catch (e) {   // לא ממשק רשמי. נופל = מה ששמור + המשחקים של Yellow League
    const mine = (await d.structured(env, t, { from: [{ collectionId: 'predMatches' }], orderBy: [{ field: { fieldPath: 'kickoff' }, direction: 'DESCENDING' }], limit: 30 }))
      .filter((x) => !OFF.includes(x.fields.status) && x.fields.opponent && !isNaN(new Date(x.fields.kickoff))).map((x) => ({ id: x.id, o: x.fields.opponent, c: x.fields.competition || '', r: 0, k: new Date(x.fields.kickoff).toISOString() }));
    return { L: windowed([...old, ...mine.filter((m) => !old.some((x) => Math.abs(Date.parse(x.k) - Date.parse(m.k)) < 20 * H))], now), err: String(e.message || e).slice(0, 80) };
  }
}
// הכי מושמעים: כמה אנשים שונים שמעו 30 שניות ומעלה ב-7 הימים האחרונים. פרק עם פחות מ-3 מאזינים לא נכנס, ורק מזהים יוצאים החוצה
async function loadTop(env, t, d, visible) {
  const day = ilDay(d.now() - 6 * 864e5);
  const rows = await d.structured(env, t, { from: [{ collectionId: 'podcastPlays' }], where: { fieldFilter: { field: { fieldPath: 'day' }, op: 'GREATER_THAN_OR_EQUAL', value: fsValue(day) } }, orderBy: [{ field: { fieldPath: 'day' }, direction: 'DESCENDING' }], select: { fields: ['who', 'show', 'ep', 'sec'].map((fieldPath) => ({ fieldPath })) }, limit: 3000 });
  const by = new Map();
  for (const { fields: f } of rows) {
    if (!(f.sec >= 30) || !visible.has(f.show)) continue;
    const x = by.get(f.ep) || { ep: f.ep, who: new Set(), sec: 0 }; x.who.add(f.who); x.sec += f.sec; by.set(f.ep, x);
  }
  return [...by.values()].filter((x) => x.who.size >= 3).sort((a, b) => b.who.size - a.who.size || b.sec - a.sec).slice(0, 10).map((x) => x.ep);
}
export async function refreshExtras(env, t, d = DF, { force } = {}) {
  const now = d.now(), st = (await d.get(env, t, 'podcastState/_extras'))?.fields || {};
  if (!force && st.next && new Date(st.next).getTime() > now) return { skipped: true };
  const idx = (await d.get(env, t, 'podcasts/_index'))?.fields; if (!idx) return { skipped: true };
  const { L: matches, err } = await loadMatches(env, t, d, idx.matches || []), top = await loadTop(env, t, d, new Set((idx.shows || []).map((s) => s.id)));
  const changed = JSON.stringify([idx.matches || [], idx.top || []].map(canon)) !== JSON.stringify([matches, top].map(canon));
  if (changed) await d.patch(env, t, 'podcasts/_index', { matches, top });
  await d.patch(env, t, 'podcastState/_extras', { at: new Date(now), next: new Date(now + (err ? 1 : 6) * H - 6e4), err: err || '' });   // כל 6 שעות; תקלה - שוב בעוד שעה
  return { changed, matches: matches.length, top: top.length, ...(err ? { err } : {}) };
}
// Firestore לא שומר על סדר השדות
const canon = (a) => a.map((m) => (typeof m === 'string' ? m : [m.id, m.o, m.c, m.r, m.k].join('|')));

// ── הניהול (מרכז הנתונים → פודקאסטים). כל הכתיבות כאן, מאחורי אימות מנהל ─────────────────────
export async function handleAdminPodcasts(b, env, d = DF) {
  let by; try { by = await d.admin(env, b.idToken); } catch (e) { return { error: 'not_admin' }; }
  const t = await d.token(env), str = (v, n) => String(v ?? '').trim().slice(0, n);
  if (b.op === 'save') {
    if (!['off', 'team', 'on'].includes(b.mode) || !str(b.pushTitle, 60) || !str(b.pushBody, 120) || !Array.isArray(b.shows)) return { error: 'invalid_request' };
    const have = new Map((await readShows(env, t, d)).map((s) => [s.id, s.fields]));
    for (const [i, s] of b.shows.entries()) {
      const h = have.get(s.id); if (!h) continue;
      // §872 שם תצוגה: נשמר רק כשנשלח שם לא ריק. הפיד לא דורס אותו (saveFeed לא נוגע ב-name)
      const n = { order: i, visible: s.visible === true, push: s.push === true }, nm = str(s.name, 80).replace(/\s+/g, ' ');
      if (nm && nm !== h.name) n.name = nm;
      if (h.order !== n.order || h.visible !== n.visible || h.push !== n.push || n.name) await d.patch(env, t, 'podcasts/' + s.id, n);
    }
    await writeIndex(env, t, d, { mode: b.mode, pushTitle: str(b.pushTitle, 60), pushBody: str(b.pushBody, 120), quiet: b.quiet !== false });
    await d.patch(env, t, 'podcastState/_admin', { mode: b.mode, by, at: new Date(d.now()) });
    return { ok: true };
  }
  if (b.op === 'preview' || b.op === 'add') {
    const feed = str(b.feed, 400); if (!feedOk(feed)) return { error: 'bad_feed' };
    const shows = await readShows(env, t, d);
    if (shows.some((s) => s.fields.feed === feed)) return { error: 'exists' };
    let f; try { f = await fetchFeed(d, feed, null); } catch (e) { return { error: 'bad_feed' }; }
    if (b.op === 'preview') return { ok: true, name: f.name, art: f.art, total: f.total, last: { t: f.eps[0].t, d: f.eps[0].d } };
    const id = 'p' + (await hash(feed)).slice(0, 10);
    // מוסתר עד שמנהל מדליק. "ראינו" נשמר מיד - פרקים קיימים לא יוצרים התראה
    await d.createId(env, t, 'podcasts', id, { name: f.name, feed, apple: '', art: f.art, order: shows.length, visible: false, push: true });
    await saveFeed(env, t, d, id, f);
    await d.patch(env, t, 'podcastState/' + id, { etag: f.etag, lastMod: f.lastMod, known: f.eps.map((e) => e.id).slice(0, 1500), changedAt: new Date(d.now()) });
    return { ok: true, id };
  }
  if (b.op === 'refresh') return { ok: true, ...(await refreshPodcasts(env, t, d, { force: true })) };
  if (b.op === 'cancelPush') {
    const p = /^[\w-]{3,140}$/.test(b.id || '') && await d.get(env, t, 'podcastPushes/' + b.id);
    if (!p || p.fields.status !== 'queued') return { error: 'too_late' };
    await d.patch(env, t, 'podcastPushes/' + b.id, { status: 'cancelled' }); return { ok: true };
  }
  if (b.op === 'tester') {
    if (!/^[\w-]{6,128}$/.test(b.uid || '') || !(await d.get(env, t, 'members/' + b.uid))) return { error: 'invalid_request' };
    await d.patch(env, t, 'podcastFans/' + b.uid, { tester: b.on === true }); return { ok: true };
  }
  return { error: 'invalid_request' };
}

// ── מדידה של מי שפתח קישור ששותף בלי להיות מחובר. אותו מבנה כמו ב-firestore.rules ────────────
const ACTS = new Set(['land', 'dl', 'open', 'share', 'shareClip', 'cut', 'pushOpen', 'follow', 'unfollow']);
export async function handlePodLog(b, env, d = DF) {
  const ok = (v, re) => typeof v === 'string' && re.test(v);
  if (!b || !ok(b.dev, /^[a-z0-9]{8,24}$/) || !ok(b.show, /^[\w-]{1,40}$/) || !ok(b.ep, /^[\w-]{1,90}$/)) return { error: 'invalid_request' };
  const now = d.now(), day = ilDay(now), who = 'g_' + b.dev, base = { day, who, show: b.show, ep: b.ep, app: false, at: new Date(now) };
  if (b.act) {
    if (!ACTS.has(b.act)) return { error: 'invalid_request' };
    await d.create(env, await d.token(env), 'podcastActs', { ...base, act: b.act }); return { ok: true };
  }
  const sec = Math.round(+b.sec), max = Math.round(+b.max), v = Math.round(+b.vsec || 0), vsec = v > 0 && v <= sec ? { vsec: v } : {};   // §1024 vsec = צפייה בסרטון, מתוך sec
  if (!(sec > 0 && sec <= 86400) || !(max >= 0 && max <= 100)) return { error: 'invalid_request' };
  await d.patch(env, await d.token(env), `podcastPlays/${day}_${who}_${b.show}~${b.ep}`, { ...base, sec, ...vsec, max, hour: ilHour(now), src: 'link' });   // sec = הסכום של היום, לא תוספת
  return { ok: true };
}

// מחיקת חשבון: הבחירות נמחקות, וההאזנות והפעולות של החבר נמחקות (לא נשאר מי האזין למה)
export async function deleteMemberPodcasts(env, t, uid, d = DF) {
  await d.del(env, t, 'podcastFans/' + uid);
  for (const c of ['podcastPlays', 'podcastActs']) {
    for (let i = 0; i < 4; i++) {
      const rows = await d.structured(env, t, { from: [{ collectionId: c }], where: { fieldFilter: { field: { fieldPath: 'who' }, op: 'EQUAL', value: fsValue(uid) } }, select: { fields: [{ fieldPath: 'day' }] }, limit: 100 });
      for (let j = 0; j < rows.length; j += 20) await Promise.all(rows.slice(j, j + 20).map((r) => d.del(env, t, `${c}/${r.id}`)));
      if (rows.length < 100) break;
    }
  }
}
