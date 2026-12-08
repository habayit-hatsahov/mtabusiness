// ══ §517ב — העתק ציבורי של העסקים (bizPublic) + קודי הקופון לחברים בלבד (bizCodes) ══════════
// 🔴 למה: מסמך עסק מאושר היה קריא לכל אחד בלי התחברות **במלואו** - טלפון ומייל של הבעלים (65/65),
//    מספר מנוי (47/65), פרטי מושב ואימות, שדות מעקב מייל, וקודי הקופון שאמורים להיות לחברים בלבד.
//    חוקי Firestore לא יכולים להסתיר שדות בתוך מסמך - רק מסמכים שלמים.
// 🔑 הפתרון: `businesses/{id}` נשאר המסמך המלא (מנהל, בעלים, וורקר - בלי שינוי בקוד שלהם), ו**העתק**
//    עם השדות הציבוריים בלבד נכתב כאן ל-`bizPublic/{id}`. הדפים הציבוריים (home/landing/welcome/open)
//    קוראים רק אותו. הקודים - ל-`bizCodes/{id}`, שחוקי Firestore פותחים רק לחבר רשום.
// ⚠️ **רשימת-היתר, לא רשימת-חסימה:** שדה חדש שיתווסף למסמך העסק **לא** ייחשף עד שיתווסף כאן במפורש.
// ⚠️ הערכים מועתקים **בטיפוס המקורי של Firestore** (timestamp נשאר timestamp) - בלי המרה.
// ⚠️ likedBy/clicks: home.html כותב אותם לשני המסמכים באותו batch (תגובה מיידית בלב); כאן הם מועתקים
//    מהמסמך המלא - שניהם זהים. likesOverride מגיע לציבורי תוך דקה; תיקון clicks - רק בשינוי הבא (§649).

const BASE = (projectId) => `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
// §854 - FIRESTORE_BASE_URL: רק לבדיקות מול האמולטור (tests/likes854.emu.mjs). בייצור לא מוגדר.
const base = (env) => env.FIRESTORE_BASE_URL || BASE(env.FIREBASE_PROJECT_ID);

export const PUBLIC_FIELDS = [
  'status', 'name', 'categoryPrimary', 'alsoUnderCategory', 'tags', 'bizTypes', 'profession', 'regions',
  'desc', 'description', 'branches', 'bizPhone', 'phone', 'whatsapp', 'serviceEmail', 'website', 'instagram', 'facebook',
  'hours', 'hoursMode', 'hoursDays', 'hoursOther',
  'logo', 'logoThumb', 'logoFit', 'coverPhoto', 'coverPhotoThumb', 'coverPhotoPosition', 'coverPhotoZoom', 'coverPhotoBg', 'photos',
  'hasDiscount', 'discountText', 'discountTextFull', 'discountTypes', 'discountRedeemMode',
  'approvedAt', 'isNew', 'newUntil', 'isFeatured', 'featuredUntil', 'sectionDeals', 'sectionTurn', 'sectionQueuePos',
  'exposurePriority', 'isSubscriber', 'ownerFirst',
  // §854 - likedBy יצא מכאן: הסנכרון לא כותב אותו יותר (רק ביצירת העתק במצב legacy, ר' createPublic).
  // clicks נשאר לצורך יצירת העתק בלבד; בעדכון רגיל המונים מחוץ ל-updateMask (COUNTER_FIELDS).
  'clicks', 'likesOverride', 'likesOverrideUntil',
  'kosher',   // §643 - כשר/לא כשר (מנהל או הרשמה)
  // §710 - "איך מקבלים את השירות": התשובה (toClient/atMine/remote - רק נותן שירות שנענה) ומיקום השורה בכרטיס
  // שהמנהל קבע ידנית ('tags' / 'deal'; ריק = אוטומטי). serviceSetBy/serviceOwnerAckAt/serviceMsgAt - פנימיים, לא כאן.
  'serviceModes', 'servicePlace', 'serviceHide',
  'branchGeo',   // §762ב - נקודה לכל סניף ({c,a,lat,lng,ap?}) למפה ול"לידי" - כותב: bizgeo.js (פעם בשעה)
];

// additionalDiscounts - בלי `code`; במקומו hasCode (home.html מחשב לפיו את אופני המימוש).
function publicExtras(v) {
  const vals = (v && v.arrayValue && v.arrayValue.values) || [];
  return { arrayValue: { values: vals.map((x) => {
    const f = { ...((x.mapValue && x.mapValue.fields) || {}) };
    const hasCode = !!(f.code && f.code.stringValue && f.code.stringValue.trim());
    delete f.code;
    f.hasCode = { booleanValue: hasCode };
    return { mapValue: { fields: f } };
  }) } };
}

export function publicProjection(fields) {
  const out = {};
  for (const k of PUBLIC_FIELDS) if (k in fields) out[k] = fields[k];
  if ('additionalDiscounts' in fields) out.additionalDiscounts = publicExtras(fields.additionalDiscounts);
  const code = fields.discountCode && fields.discountCode.stringValue;
  out.hasCode = { booleanValue: !!(code && code.trim()) };
  return out;
}

export function codesProjection(fields) {
  const code = (fields.discountCode && fields.discountCode.stringValue) || '';
  const extras = ((fields.additionalDiscounts && fields.additionalDiscounts.arrayValue && fields.additionalDiscounts.arrayValue.values) || [])
    .map((x) => ((x.mapValue && x.mapValue.fields && x.mapValue.fields.code && x.mapValue.fields.code.stringValue) || ''));
  if (!code.trim() && !extras.some((c) => c.trim())) return null;
  return { discountCode: { stringValue: code }, extraCodes: { arrayValue: { values: extras.map((c) => ({ stringValue: c })) } } };
}

// ⚠️ סדר המפתחות בתשובת Firestore REST **אינו קבוע** (נמדד 13.10: אותו עסק, חתימה אחרת בכל ריצה
//    → אותם 16 עסקים נכתבו שוב ושוב והשאר לא הגיעו אף פעם). לכן חתימה על מבנה ממוין.
function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') return Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {});
  return v;
}
async function sha(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

async function listRaw(env, accessToken, coll) {
  const out = [];
  let pageToken = '';
  do {
    const r = await fetch(`${base(env)}/${coll}?pageSize=300${pageToken ? '&pageToken=' + pageToken : ''}`,
      { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!r.ok) throw new Error(`list ${coll} failed: ${r.status} ${await r.text()}`);
    const j = await r.json();
    out.push(...(j.documents || []));
    pageToken = j.nextPageToken || '';
  } while (pageToken);
  return out;
}

// §649 — המסלול המהיר: רק המאושרים, באותו פורמט מסמך כמו listRaw ({name, fields})
async function listApproved(env, accessToken) {
  const r = await fetch(`${base(env)}:runQuery`, {
    method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: 'businesses' }],
      where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'approved' } } },
    } }),
  });
  if (!r.ok) throw new Error(`query approved businesses failed: ${r.status} ${await r.text()}`);
  return (await r.json()).filter((x) => x.document).map((x) => x.document);
}

async function putDoc(env, accessToken, path, fields) {
  // PATCH בלי updateMask = החלפת המסמך כולו (שדה שהוסר מהמקור יוסר גם כאן) - ל-bizCodes בלבד מ-§854
  const r = await fetch(`${base(env)}/${path}`, {
    method: 'PATCH', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  if (!r.ok) throw new Error(`put ${path} failed: ${r.status} ${await r.text()}`);
}

// ══ §854 — העתק ציבורי בלי לדרוס מונים ══════════════════════════════════════════════════════════
// עד §854 הסנכרון החליף את bizPublic כולו מתמונת מצב של businesses - לב/כניסה שנכתבו בין הקריאה
// לכתיבה נדרסו (מרוץ שהיה קיים גם על likedBy/clicks). עכשיו:
//   • עדכון: updateMask = כל השדות הציבוריים **חוץ מהמונים**. שדה ציבורי שנמחק מהמקור נמחק גם כאן
//     (הוא ב-mask ואין לו ערך). המונים - רק הלקוח (בחוקים) והתאמה/מיגרציה ייעודיות.
//   • יצירה (עסק חדש / חזר לאישור): בטרנזקציה, עם likesCount = ספירת bizLikes/{id}/likes באותה טרנזקציה,
//     precondition exists=false. במצב legacy מועתק גם likedBy מהמסמך המלא (הלקוח הישן עוד סופר ממנו).
export const COUNTER_FIELDS = ['clicks', 'likedBy', 'likesCount'];
export const PUBLIC_MASK = [...PUBLIC_FIELDS.filter((k) => !COUNTER_FIELDS.includes(k)), 'additionalDiscounts', 'hasCode'];
async function fsCall(env, accessToken, suffix, body) {
  const r = await fetch(`${base(env)}${suffix}`, {
    method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const text = await r.text();
  let j = null; try { j = text ? JSON.parse(text) : null; } catch (e) {}
  return { ok: r.ok, status: r.status, j, text };
}
// מחזיר 'missing' אם אין מסמך (ואז קוראים ל-createPublic)
async function updatePublic(env, accessToken, id, p) {
  const fields = {};
  for (const k of PUBLIC_MASK) if (k in p) fields[k] = p[k];
  const qs = PUBLIC_MASK.map((k) => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
  const r = await fetch(`${base(env)}/bizPublic/${id}?${qs}&currentDocument.exists=true`, {
    method: 'PATCH', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  if (r.ok) return 'updated';
  const text = await r.text();
  if (r.status === 404 || /NOT_FOUND|no entity to update/i.test(text)) return 'missing';
  throw new Error(`update bizPublic/${id} failed: ${r.status} ${text.slice(0, 300)}`);
}
async function createPublic(env, accessToken, id, p, sourceFields, legacy) {
  const name = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/bizPublic/${id}`;
  for (let i = 0; i < 5; i++) {
    const b = await fsCall(env, accessToken, ':beginTransaction', { options: { readWrite: {} } });
    if (!b.ok) throw new Error(`beginTransaction failed: ${b.status} ${b.text.slice(0, 200)}`);
    const tx = b.j.transaction;
    const c = await fsCall(env, accessToken, `/bizLikes/${id}:runAggregationQuery`, { transaction: tx, structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: 'likes' }] }, aggregations: [{ alias: 'n', count: {} }] } });
    if (!c.ok) { await fsCall(env, accessToken, ':rollback', { transaction: tx }); throw new Error(`count likes failed: ${c.status} ${c.text.slice(0, 200)}`); }
    const row = (c.j || []).find((x) => x.result);
    // + לבבות שנשמרו בלי זהות (חשבונות שנמחקו - רמי, 7.12: "גם אם מחקו חשבון זה עדיין נחשב לב")
    const rg = await fsCall(env, accessToken, ':batchGet', { transaction: tx, documents: [`projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/bizLikes/${id}`] });
    if (!rg.ok) { await fsCall(env, accessToken, ':rollback', { transaction: tx }); throw new Error(`read retained failed: ${rg.status} ${rg.text.slice(0, 200)}`); }
    const rf = ((rg.j || []).find((x) => x.found) || {}).found;
    const retained = rf && rf.fields && rf.fields.retainedLikes ? Number(rf.fields.retainedLikes.integerValue || 0) : 0;
    const n = (row ? Number(row.result.aggregateFields.n.integerValue || 0) : 0) + retained;
    const fields = { ...p, likesCount: { integerValue: String(n) } };
    if (legacy && sourceFields.likedBy) fields.likedBy = sourceFields.likedBy; else delete fields.likedBy;
    const w = await fsCall(env, accessToken, ':commit', { transaction: tx, writes: [{ update: { name, fields }, currentDocument: { exists: false } }] });
    if (w.ok) return 'created';
    if (/ALREADY_EXISTS|FAILED_PRECONDITION/i.test(w.text)) return updatePublic(env, accessToken, id, p);   // נוצר בינתיים
    if (w.status !== 409 && !/ABORTED/i.test(w.text)) throw new Error(`create bizPublic/${id} failed: ${w.status} ${w.text.slice(0, 200)}`);
  }
  throw new Error(`create bizPublic/${id}: too much contention`);
}
async function upsertPublic(env, accessToken, id, p, sourceFields, legacy) {
  const r = await updatePublic(env, accessToken, id, p);
  return r === 'missing' ? createPublic(env, accessToken, id, p, sourceFields, legacy) : r;
}
async function readLegacyMode(env, accessToken) {
  // מתג חסר / לא קריא = לא legacy: ביצירת העתק לא מעתיקים likedBy (כשל לכיוון הפרטיות)
  try {
    const r = await fetch(`${base(env)}/settings/likesMode`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!r.ok) return false;
    const j = await r.json();
    return !!(j.fields && j.fields.mode && j.fields.mode.stringValue === 'legacy');
  } catch (e) { return false; }
}
async function delDoc(env, accessToken, path) {
  const r = await fetch(`${base(env)}/${path}`, { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } });
  if (!r.ok && r.status !== 404) throw new Error(`delete ${path} failed: ${r.status}`);
}

// סנכרון: כותב רק מה שהשתנה, ומוחק העתקים של עסקים שכבר לא מאושרים/נמחקו.
// ⚠️ **תקציב קריאות:** הפעלת וורקר מוגבלת ל-50 קריאות-משנה (כולל KV), והסריקה של המיילים רצה באותה
//    הפעלה. נמדד 13.10: חתימה ב-KV לכל עסק (65 קריאות) תקעה את הסנכרון על 26 עסקים. לכן: **מפת
//    חתימות אחת** (get+put יחיד), ו**עד MAX_WRITES כתיבות להפעלה** - השאר בדקה הבאה.
const MAX_WRITES = 16;
const HASH_KEY = 'bizpub:v2:hashes';

// §649 — 💸 **עלות קריאות:** הריצה המלאה קראה כל דקה את כל businesses+bizPublic+bizCodes (148+93+9 נמדד
//    28.10) = כ-360 אלף קריאות ביום, גם בלילה בלי אף משתמש - רוב הבסיס החודשי של Firestore.
//    לכן שני מסלולים:
//    • **מהיר (כל 5 דקות מ-§738, היה כל דקה):** רק העסקים המאושרים (שאילתה אחת). מה שקיים בהעתק נלקח ממפת החתימות ב-KV
//      במקום מרשימת bizPublic/bizCodes - `hashes[id]` = נכתב ל-bizPublic, `hashes['c:'+id]` = נכתב ל-bizCodes.
//    • **מלא (כל 30 דק', `full`):** ההתנהגות הקודמת - משווה מול הרשימות עצמן ותופס העתק שנמחק ידנית,
//      bizCodes יתום, ומפה ישנה בלי מפתחות c:. ⚠️ עד הריצה המלאה הבאה מסלול מהיר לא ימחק bizCodes
//      שאינו מסומן במפה (קוד שהוסר יישאר גלוי לחברים עד 30 דק').
export async function syncBizPublic(env, accessToken, { force = false, full = true } = {}) {
  const kv = env.RATE_LIMIT_KV;
  const idOf = (d) => d.name.split('/').pop();
  const [biz, pub, codes, stored] = await Promise.all([
    full ? listRaw(env, accessToken, 'businesses') : listApproved(env, accessToken),
    full ? listRaw(env, accessToken, 'bizPublic') : null,
    full ? listRaw(env, accessToken, 'bizCodes') : null,
    kv.get(HASH_KEY, 'json'),
  ]);
  const hashes = (stored && typeof stored === 'object') ? stored : {};
  const approved = new Map();
  for (const d of biz) {
    const f = d.fields || {};
    if (f.status && f.status.stringValue === 'approved') approved.set(idOf(d), f);
  }
  const mapIds = Object.keys(hashes).filter((k) => !k.startsWith('c:'));
  const pubIds = new Set(full ? pub.map(idOf) : mapIds);
  const codeIds = new Set(full ? codes.map(idOf) : mapIds.filter((id) => hashes['c:' + id]));
  let mapChanged = false;
  let writes = 0, wrote = 0, removed = 0, pending = 0;
  let legacy;   // §854 - מצב המתג, נקרא בעצלות
  const budget = () => writes < MAX_WRITES;
  for (const [id, f] of approved) {
    const p = publicProjection(f), c = codesProjection(f);
    // §649 — המונים (clicks/likedBy) מחוץ לחתימה: home.html כותב אותם לשני המסמכים באותו batch, ולכן
    //    שינוי בהם לא מצריך העתקה. לפני כן כל פתיחת כרטיס כתבה מחדש את ההעתק (ובערב ההשקה מילאה את
    //    תקציב 16 הכתיבות לדקה ועיכבה שינויים אמיתיים). הם עדיין מועתקים כשהמסמך נכתב מסיבה אחרת.
    //    ⚠️ תיקון ידני של clicks ע"י מנהל יגיע להעתק רק בשינוי הבא בעסק (likesOverride כן בחתימה).
    const { clicks: _c, likedBy: _l, ...stable } = p;
    const h = await sha(JSON.stringify(canon(stable)) + '|' + JSON.stringify(canon(c)));
    // ההעתק חסר (נמחק ידנית / ריצה ראשונה) - תמיד נכתב, גם כשהחתימה תואמת
    const missing = !pubIds.has(id) || (!!c !== codeIds.has(id));
    if (!force && !missing && hashes[id] === h) continue;
    if (!budget()) { pending++; continue; }
    if (legacy === undefined) legacy = await readLegacyMode(env, accessToken);   // פעם אחת לריצה, רק כשיש מה לכתוב
    await upsertPublic(env, accessToken, id, p, f, legacy); writes++;
    if (c) { await putDoc(env, accessToken, `bizCodes/${id}`, c); writes++; }
    else if (codeIds.has(id)) { await delDoc(env, accessToken, `bizCodes/${id}`); writes++; }
    hashes[id] = h;
    if (c) hashes['c:' + id] = 1; else delete hashes['c:' + id];
    wrote++;
  }
  // ריצה מלאה מיישרת את סימוני c: למצב האמיתי (גם כשלא נכתב כלום) - מפה ישנה בלי c: מתמלאת כאן
  if (full) {
    for (const id of approved.keys()) {
      if (!hashes[id]) continue;
      const has = !!hashes['c:' + id];
      if (codeIds.has(id) !== has) { if (has) delete hashes['c:' + id]; else hashes['c:' + id] = 1; mapChanged = true; }
    }
  }
  for (const id of pubIds) {
    if (approved.has(id)) continue;
    if (!budget()) { pending++; continue; }
    await delDoc(env, accessToken, `bizPublic/${id}`); writes++;
    if (codeIds.has(id)) { await delDoc(env, accessToken, `bizCodes/${id}`); writes++; }
    delete hashes[id]; delete hashes['c:' + id];
    removed++;
  }
  if (full) {
    for (const id of codeIds) {
      if (approved.has(id) || pubIds.has(id)) continue;
      if (!budget()) { pending++; continue; }
      await delDoc(env, accessToken, `bizCodes/${id}`); writes++; removed++;
      delete hashes['c:' + id];
    }
  }
  if (wrote || removed || mapChanged) await kv.put(HASH_KEY, JSON.stringify(hashes));
  return { approved: approved.size, wrote, removed, pending };
}

// ══ §519 — open.html דרך הוורקר (POST /public-biz-list) ═════════════════════════════════════════
// open.html (טיזר לעסק למי שלא מחובר) קרא את bizPublic ב-REST ישיר בלי SDK. כשנאכוף App Check על
// Firestore, REST בלי תעודה ייחסם - לכן אותה שאילתה בדיוק, דרך הוורקר, **באותו פורמט תשובה** (runQuery),
// כך שקוד הפענוח בדף לא משתנה. רק השדות שהטיזר צריך (כולם ממילא ציבוריים ב-bizPublic). מטמון 5 דק'.
const TEASER_FIELDS = ['name', 'tags', 'hasDiscount', 'discountText', 'coverPhoto', 'coverPhotoThumb',
  'coverPhotoPosition', 'coverPhotoZoom', 'coverPhotoBg'];
export async function handlePublicBizList(env, accessToken, ctx) {
  const cache = caches.default;
  const key = new Request('https://cache.yellowzone.internal/public-biz-list/v1');
  const hit = await cache.match(key);
  if (hit) return hit.text();
  const r = await fetch(`${base(env)}:runQuery`, {
    method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: 'bizPublic' }],
      select: { fields: TEASER_FIELDS.map((p) => ({ fieldPath: p })) },
      where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'approved' } } },
    } }),
  });
  if (!r.ok) throw new Error('public-biz-list query failed: ' + r.status);
  const text = await r.text();
  const put = cache.put(key, new Response(text, { headers: { 'Cache-Control': 'public, max-age=300' } }));
  if (ctx && ctx.waitUntil) ctx.waitUntil(put); else await put;
  return text;
}
