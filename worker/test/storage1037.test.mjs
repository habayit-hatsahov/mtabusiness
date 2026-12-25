// §1037 — /upload-biz-media בנתיב הבייטים, בלי רשת: storage מדומה שדוחה firebasestorage ב-403 (כמו החוקים
// מאז §519) ומקבל רק storage.googleapis.com. הרצה: node --conditions=workerd test/storage1037.test.mjs
import { handleUploadBizMedia } from '../src/bizmedia.js';

let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
const BUCKET = 'b.firebasestorage.app', BIZ = 'AAAAAAAAAAAAAAAAAAAA';
const env = { FIREBASE_STORAGE_BUCKET: BUCKET, FIREBASE_PROJECT_ID: 'p',
  RATE_LIMIT_KV: { get: async () => ({ token: 't', exp: Date.now() / 1000 + 3000 }), put: async () => {} } };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
let stored, patches, gcsDown;
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.startsWith('https://firebasestorage.googleapis.com')) return J({ error: { code: 403 } }, 403);
  if (url.startsWith('https://storage.googleapis.com/upload/')) {
    if (gcsDown) return J({ error: { code: 503 } }, 503);
    const raw = Buffer.from(init.body).toString('latin1');
    const meta = JSON.parse(Buffer.from(raw.split('\r\n\r\n')[1].split('\r\n--')[0], 'latin1').toString());
    stored.push({ ...meta, body: raw.split('\r\n\r\n')[2].split('\r\n--')[0] });
    return J({ name: meta.name });
  }
  if (url.includes(':runQuery')) return J([{ document: { name: `projects/p/databases/(default)/documents/bizTokens/${BIZ}`, fields: { accessToken: { stringValue: 'tok' } } } }]);
  if (init.method === 'PATCH') { patches.push(JSON.parse(init.body).fields); return J({}); }
  return J({ name: `projects/p/databases/(default)/documents/businesses/${BIZ}`, fields: { status: { stringValue: 'pending' } } });
};
const run = async (down) => {
  stored = []; patches = []; gcsDown = down;
  const f = new FormData(); f.set('accessToken', 'tok');
  const img = (b, t = 'image/webp') => new Blob([b], { type: t });
  f.set('logo', img('LOGO', 'image/png'), 'l.png'); f.set('cover', img('COVER'), 'c.webp'); f.set('coverThumb', img('THUMB'), 't.webp');
  f.append('gallery', img('G1'), 'g1.webp'); f.append('galleryIndex', '1');
  f.append('gallery', img('G0'), 'g0.webp'); f.append('galleryIndex', '0');
  return handleUploadBizMedia(new Request('https://x/upload-biz-media', { method: 'POST', body: f }), env);
};

const log = console.error;
const r = await run(false);
const all = Object.assign({}, ...patches);
ok(r.ok === true && r.failed.length === 0, 'כל חמש התמונות עלו: ' + JSON.stringify(r));
ok(stored.map((s) => s.body).sort().join() === 'COVER,G0,G1,LOGO,THUMB', 'התוכן נשמר כמו שנשלח');
ok(stored.find((s) => s.body === 'LOGO')?.contentType === 'image/png', 'סוג הקובץ נשמר');
const g = (all.photos?.arrayValue?.values || []).map((v) => v.mapValue.fields);
ok(g.map((p) => p.name.stringValue).join() === 'g0.webp,g1.webp', 'סדר הגלריה לפי המיקום');
const urls = [all.logo, all.coverPhoto, all.coverPhotoThumb, ...g.map((p) => p.url)].map((v) => v?.stringValue || '');
ok(urls.length === 5 && urls.every((u) => { const m = u.match(/^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/b\.firebasestorage\.app\/o\/([^?/]+)\?alt=media&token=([0-9a-f-]{36})$/);
  return m && stored.some((s) => s.name === decodeURIComponent(m[1]) && s.metadata.firebaseStorageDownloadTokens === m[2]); }), 'כל כתובת מצביעה לקובץ שנשמר, עם הטוקן שלו');

console.error = () => {}; const bad = await run(true); console.error = log;
ok(bad.ok === false && bad.failed.length === 5 && patches.some((p) => p.mediaUploadFailed), 'אחסון שנפל: הכשל חוזר ונרשם על העסק');
console.log(fails ? `\n${fails} נכשלו` : '\nהכול עבר'); process.exit(fails ? 1 : 0);
