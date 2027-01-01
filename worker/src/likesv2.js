// ══ §854 — לבבות v2: מעבר מ-likedBy (מערך uid ציבורי) ל-bizLikes/{bizId}/likes/{uid} פרטי ══════════
// מקור האמת אחרי המעבר: מסמכי הלב. bizPublic.likesCount הוא מונה שהלקוח מזיז יחד איתם (firestore.rules).
// כאן: כל מה שהשרת עושה סביב זה - קריאת המתג, השלמה מ-likedBy, אימות, הסרת החשיפה, התאמה לילית,
// וניקוי לבבות במחיקת חשבון. כל הכתיבות כאן עוקפות את החוקים (service account) - לכן כל פונקציה
// בודקת בעצמה את מצב המתג לפני שהיא נוגעת במשהו.
//
// ⚠️ אף פונקציה כאן לא מחזירה / רושמת uid. דוחות = ספירות + מזהי עסקים בלבד.
// ⚠️ כל פעולה אידמפוטנטית: ריצה שנקטעה באמצע מורצת שוב ומשלימה, בלי כפילות ובלי הורדה כפולה.

export const LIKES_MODES = ['legacy', 'freeze', 'v2', 'paused'];

const root = (env) => env.FIRESTORE_BASE_URL ||
  `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
const docName = (env, path) => `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
const H = (t) => ({ Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' });
const idOf = (name) => name.split('/').pop();
const arr = (v) => ((v && v.arrayValue && v.arrayValue.values) || []).map((x) => x.stringValue).filter(Boolean);
const int = (v) => (v ? Number(v.integerValue ?? v.doubleValue ?? 0) : 0);

async function req(url, t, opt = {}) {
  const r = await fetch(url, { ...opt, headers: H(t) });
  const text = await r.text();
  let j = null; try { j = text ? JSON.parse(text) : null; } catch (e) {}
  return { ok: r.ok, status: r.status, j, text };
}
// התנגשות עם כתיבה במקביל (409 ABORTED) - יכולה להגיע בשמירה וגם בכל קריאה שבתוך הטרנזקציה (נעילה שפג זמנה)
const isAborted = (r) => r.status === 409 || /ABORTED|contention/i.test(r.text);
function readError(label, r) {
  const e = new Error(`${label}: ${r.status} ${r.text.slice(0, 200)}`);
  e.aborted = isAborted(r);
  return e;
}
async function getDoc(env, t, path, tx) {
  // בתוך טרנזקציה: batchGet (GET עם ?transaction= מפיל את החיבור באמולטור; batchGet הוא הדרך התקנית)
  if (tx) {
    const b = await req(`${root(env)}:batchGet`, t, { method: 'POST', body: JSON.stringify({ documents: [docName(env, path)], transaction: tx }) });
    if (!b.ok) throw readError(`batchGet ${path}`, b);
    const row = (b.j || []).find((x) => x.found || x.missing);
    return row && row.found ? row.found : null;
  }
  const r = await req(`${root(env)}/${path}`, t);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`get ${path}: ${r.status} ${r.text.slice(0, 200)}`);
  return r.j;
}
async function listAll(env, t, coll) {
  const out = []; let pt = '';
  do {
    const r = await req(`${root(env)}/${coll}?pageSize=300${pt ? '&pageToken=' + pt : ''}`, t);
    if (!r.ok) throw new Error(`list ${coll}: ${r.status} ${r.text.slice(0, 200)}`);
    out.push(...((r.j && r.j.documents) || [])); pt = (r.j && r.j.nextPageToken) || '';
  } while (pt);
  return out;
}
async function beginTx(env, t) {
  const r = await req(`${root(env)}:beginTransaction`, t, { method: 'POST', body: JSON.stringify({ options: { readWrite: {} } }) });
  if (!r.ok) throw new Error(`beginTransaction: ${r.status} ${r.text.slice(0, 200)}`);
  return r.j.transaction;
}
async function commit(env, t, writes, tx) {
  const body = { writes }; if (tx) body.transaction = tx;
  return req(`${root(env)}:commit`, t, { method: 'POST', body: JSON.stringify(body) });
}
async function rollback(env, t, tx) {
  try { await req(`${root(env)}:rollback`, t, { method: 'POST', body: JSON.stringify({ transaction: tx }) }); } catch (e) {}
}
// ספירת מסמכי הלב של עסק - aggregation (קריאה אחת לכל 1000 מסמכים), אופציונלית בתוך טרנזקציה
export async function countLikes(env, t, bizId, tx) {
  const body = { structuredAggregationQuery: {
    structuredQuery: { from: [{ collectionId: 'likes' }] },
    aggregations: [{ alias: 'n', count: {} }],
  } };
  if (tx) body.transaction = tx;
  const r = await req(`${root(env)}/bizLikes/${bizId}:runAggregationQuery`, t, { method: 'POST', body: JSON.stringify(body) });
  if (!r.ok) throw readError(`count likes ${bizId}`, r);
  const row = (r.j || []).find((x) => x.result);
  return row ? int(row.result.aggregateFields.n) : 0;
}
async function likeIds(env, t, bizId, tx) {
  const body = { structuredQuery: { from: [{ collectionId: 'likes' }], select: { fields: [{ fieldPath: '__name__' }] } } };
  if (tx) body.transaction = tx;
  const r = await req(`${root(env)}/bizLikes/${bizId}:runQuery`, t, { method: 'POST', body: JSON.stringify(body) });
  if (!r.ok) throw readError(`list likes ${bizId}`, r);
  return (r.j || []).filter((x) => x.document).map((x) => idOf(x.document.name));
}
// ── לבבות שנשמרו בלי זהות (רמי, 7.12: "שהלבבות לא ירדו, אבל גם אם מחקו חשבון זה עדיין נחשב לב") ──
// bizLikes/{bizId}.retainedLikes - מונה פרטי (החוקים: read/write false). הנוסחה היחידה בכל מקום:
//   bizPublic.likesCount = מספר מסמכי הלב + retainedLikes
// עולה רק במחיקת חשבון (באותה טרנזקציה שמוחקת את מסמך הלב), ומחושב מחדש רק בהשלמה מ-likedBy לפני
// נקודת האל-חזור. אחרי האל-חזור הוא נתון עסקי שאי אפשר לשחזר - לעולם לא מאופס אוטומטית.
// ב-likedBy (עד M3) uid של חשבון שנמחק מוחלף באסימון אקראי (ANON_PREFIX) - הספירה נשמרת, הזהות לא.
export const ANON_PREFIX = 'anon_';
const isAnon = (u) => String(u).startsWith(ANON_PREFIX);
function anonToken() {
  const b = new Uint8Array(12); crypto.getRandomValues(b);
  return ANON_PREFIX + [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function readRetained(env, t, bizId, tx) {
  const d = await getDoc(env, t, `bizLikes/${bizId}`, tx);
  return { exists: !!d, n: int(d && d.fields && d.fields.retainedLikes) };
}
const retainedWrite = (env, bizId, n) => ({ update: { name: docName(env, `bizLikes/${bizId}`), fields: { retainedLikes: { integerValue: String(n) } } },
  updateMask: { fieldPaths: ['retainedLikes'] } });
// כל רשומות החבר - רשימה מלאה או כישלון (קריאה חלקית הייתה מסווגת חבר פעיל כ"נמחק")
async function memberIds(env, t) { return new Set((await listAll(env, t, 'members')).map((d) => idOf(d.name))); }
// likedBy -> { live: uid-ים של חברים קיימים, orphans: אסימונים אנונימיים + uid בלי רשומת חבר }
function splitLegacy(list, members) {
  const live = new Set(); let orphans = 0;
  for (const u of new Set(list)) { if (!isAnon(u) && members.has(u)) live.add(u); else orphans++; }
  return { live, orphans };
}

// הרצה בטרנזקציה עם ניסיון חוזר (התנגשות עם כתיבה במקביל = ABORTED → שוב, גם כשהיא בקריאה ולא רק בשמירה).
// fn רצה מההתחלה בכל ניסיון, ולכן היא חייבת לאפס בעצמה את המונים שלה. בין ניסיונות - המתנה קצרה ואקראית.
async function inTx(env, t, fn, tries = 5) {
  for (let i = 0; i < tries; i++) {
    if (i) await new Promise((res) => setTimeout(res, (50 + Math.random() * 100) * 2 ** (i - 1)));
    const tx = await beginTx(env, t);
    let writes;
    try { writes = await fn(tx); } catch (e) { await rollback(env, t, tx); if (e.aborted) continue; throw e; }
    if (!writes || !writes.length) { await rollback(env, t, tx); return { committed: false }; }
    const r = await commit(env, t, writes, tx);
    if (r.ok) return { committed: true };
    if (!isAborted(r)) throw new Error(`commit: ${r.status} ${r.text.slice(0, 200)}`);
  }
  throw new Error('transaction: too much contention');
}

// ── המתג ─────────────────────────────────────────────────────────────────────────────────────
export async function getLikesMode(env, t) {
  const d = await getDoc(env, t, 'settings/likesMode');
  const f = (d && d.fields) || {};
  const mode = f.mode && f.mode.stringValue;
  return { mode: LIKES_MODES.includes(mode) ? mode : null, reachedV2: !!(f.reachedV2 && f.reachedV2.booleanValue) };
}
// שינוי מתג מצד השרת - אותן הגבלות כמו בחוקים (שם מנהל מהדפדפן), כי כאן החוקים לא חלים
// lockNoReturn: מדליק את reachedV2 כבר ב-freeze (רק removePublicLikedBy, לפני שהוא מוחק). מעבר ל-v2 עובר
// קודם אימות מלא באותה קריאה - כדי שלא ייווצר פער בין "האימות עבר" לבין "המתג עבר" (ChatGPT, 7.12).
export async function setLikesMode(env, t, mode, reason, { lockNoReturn = false } = {}) {
  if (!LIKES_MODES.includes(mode)) throw new Error('bad mode');
  if (!reason || String(reason).length > 200) throw new Error('reason required');
  if (lockNoReturn && mode !== 'freeze') throw new Error('lockNoReturn only in freeze');
  const cur = await getLikesMode(env, t);
  const reachedV2 = mode === 'v2' || cur.reachedV2 || lockNoReturn;
  if (reachedV2 && mode === 'legacy') throw new Error('no way back to legacy after the point of no return');
  if (mode === 'v2' && cur.mode !== 'v2') {
    // v2 רק אחרי removePublicLikedBy (שאימת זהות מלאה ונעל את האל-חזור). כאן: אין likedBy ציבורי, והמונים
    // תואמים למסמכי הלב ברגע המעבר. זהות מול המערך הפרטי לא נבדקת כאן - אחרי v2 קודם הוא כבר מתיישן.
    if (!cur.reachedV2) throw new Error('refused v2: public likedBy not removed yet (run removePublicLikedBy in freeze)');
    const v = await verifyLikes(env, t, { expectLegacy: false });
    if (!v.pass || v.publicLikedBy.length) throw new Error(`refused v2: verification failed (${v.countMismatch.length} count, ${v.publicLikedBy.length} public)`);
  }
  const r = await commit(env, t, [{ update: { name: docName(env, 'settings/likesMode'), fields: {
    mode: { stringValue: mode }, reachedV2: { booleanValue: reachedV2 },
    by: { stringValue: 'worker' }, reason: { stringValue: String(reason) },
  } }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }]);
  if (!r.ok) throw new Error(`set mode: ${r.status} ${r.text.slice(0, 200)}`);
  return { mode, reachedV2 };
}

// ── השלמה מ-likedBy (M2 העתקה מוקדמת, M3 השלמה סופית) ───────────────────────────────────────
// לכל עסק: מסמכי הלב = בדיוק הקבוצה שב-businesses.likedBy (יוצר חסרים, מוחק עודפים), ו-bizPublic.likesCount
// = מספרם. הכול בטרנזקציה אחת לעסק. מסורב אחרי v2 - אז מסמכי הלב הם האמת ו-likedBy כבר לא.
// ⚠️ עסק עם יותר מ-~450 לבבות לא נכנס בטרנזקציה אחת (500 כתיבות) - נכשל במפורש, לא בשקט.
export async function syncLikesFromLegacy(env, t, { dryRun = true, onlyBiz = null } = {}) {
  const { mode, reachedV2 } = await getLikesMode(env, t);
  if (reachedV2 || mode === 'v2') throw new Error('refused: likes docs are the source of truth (v2)');
  if (!dryRun && mode !== 'legacy' && mode !== 'freeze') throw new Error('refused: mode must be legacy or freeze');
  const biz = (await listAll(env, t, 'businesses')).filter((d) => !onlyBiz || onlyBiz.includes(idOf(d.name)));
  const members = await memberIds(env, t);
  const rep = { businesses: biz.length, legacyLikes: 0, created: 0, removed: 0, countFixed: 0, retained: 0, anonymized: 0, tooBig: [], dryRun };
  for (const d of biz) {
    const bizId = idOf(d.name);
    const all = arr(d.fields && d.fields.likedBy);
    const { live, orphans } = splitLegacy(all, members);
    rep.legacyLikes += new Set(all).size;
    if (live.size > 450) { rep.tooBig.push(bizId); continue; }
    if (dryRun) {
      const have = new Set(await likeIds(env, t, bizId));
      for (const u of live) if (!have.has(u)) rep.created++;
      for (const u of have) if (!live.has(u)) rep.removed++;
      rep.retained += orphans;
      rep.anonymized += new Set(all.filter((u) => !isAnon(u) && !members.has(u))).size;
      continue;
    }
    let made = 0, gone = 0, fixed = 0, kept = 0, anon = 0;
    await inTx(env, t, async (tx) => {
      made = 0; gone = 0; fixed = 0; kept = 0; anon = 0;
      const cur = await getDoc(env, t, `businesses/${bizId}`, tx);   // הגרסה בתוך הטרנזקציה
      const list = arr(cur && cur.fields && cur.fields.likedBy);
      const { live: target, orphans: orph } = splitLegacy(list, members);
      kept = orph;
      const have = new Set(await likeIds(env, t, bizId, tx));
      const pub = await getDoc(env, t, `bizPublic/${bizId}`, tx);
      const ret = await readRetained(env, t, bizId, tx);
      const writes = [];
      for (const u of target) if (!have.has(u)) {
        made++;
        writes.push({ update: { name: docName(env, `bizLikes/${bizId}/likes/${u}`), fields: { uid: { stringValue: u } } },
          updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } });
      }
      for (const u of have) if (!target.has(u)) { gone++; writes.push({ delete: docName(env, `bizLikes/${bizId}/likes/${u}`) }); }
      // לפני האל-חזור likedBy הוא האמת: retainedLikes = מספר היתומים בו (נכתב תמיד, גם 0 - מסמך האב קיים מכאן והלאה)
      if (!ret.exists || ret.n !== orph) writes.push(retainedWrite(env, bizId, orph));
      // uid בלי רשומת חבר -> אסימון אקראי, באותו אסימון בשני המסמכים. הספירה לא זזה, הזהות נעלמת (גם מהעותק הציבורי)
      const map = new Map();
      for (const u of new Set(list)) if (!isAnon(u) && !members.has(u)) map.set(u, anonToken());
      const swap = (vals) => ({ arrayValue: { values: vals.map((u) => ({ stringValue: map.get(u) || u })) } });
      if (map.size) {
        anon = map.size;
        writes.push({ update: { name: cur.name, fields: { likedBy: swap(list) } }, updateMask: { fieldPaths: ['likedBy'] }, currentDocument: { updateTime: cur.updateTime } });
      }
      if (pub) {   // כתיבה אחת להעתק הציבורי: מונה ו/או החלפת אסימונים
        const pf = {}, pm = [];
        const want = target.size + orph;
        if (int(pub.fields && pub.fields.likesCount) !== want) { fixed++; pf.likesCount = { integerValue: String(want) }; pm.push('likesCount'); }
        const pl = pub.fields && pub.fields.likedBy ? arr(pub.fields.likedBy) : null;
        if (pl && pl.some((u) => map.has(u))) { pf.likedBy = swap(pl); pm.push('likedBy'); }
        if (pm.length) writes.push({ update: { name: pub.name, fields: pf }, updateMask: { fieldPaths: pm }, currentDocument: { updateTime: pub.updateTime } });
      }
      return writes;
    });
    rep.created += made; rep.removed += gone; rep.countFixed += fixed; rep.retained += kept; rep.anonymized += anon;
  }
  return rep;
}

// ── אימות: זהות הלבבות (לא רק ספירה) + המונה, לכל עסק ─────────────────────────────────────────
// expectLegacy=true (לפני v2): likedBy == מסמכי הלב == likesCount. false (אחרי): מסמכי הלב == likesCount.
// expectLegacy=true: גם מסמכי הלב == החברים הקיימים שב-likedBy, ו-retainedLikes == מספר היתומים בו.
// תמיד: likesCount == מסמכי הלב + retainedLikes. totalLikes/retainedLikes בדוח = ספירות בלבד.
export async function verifyLikes(env, t, { expectLegacy = true } = {}) {
  const biz = await listAll(env, t, 'businesses');
  const pubs = new Map((await listAll(env, t, 'bizPublic')).map((d) => [idOf(d.name), d.fields || {}]));
  const members = expectLegacy ? await memberIds(env, t) : null;
  const rep = { businesses: biz.length, ok: 0, identityMismatch: [], retainedMismatch: [], countMismatch: [], publicLikedBy: [], totalLikes: 0, retainedLikes: 0 };
  for (const [id, f] of pubs) if ('likedBy' in f) rep.publicLikedBy.push(id);
  for (const d of biz) {
    const bizId = idOf(d.name);
    const have = new Set(await likeIds(env, t, bizId));
    const ret = await readRetained(env, t, bizId);
    rep.totalLikes += have.size + ret.n; rep.retainedLikes += ret.n;
    let good = true;
    if (expectLegacy) {
      const { live, orphans } = splitLegacy(arr(d.fields && d.fields.likedBy), members);
      if (live.size !== have.size || [...live].some((u) => !have.has(u))) { rep.identityMismatch.push(bizId); good = false; }
      if (ret.n !== orphans) { rep.retainedMismatch.push(bizId); good = false; }
    }
    const pub = pubs.get(bizId);
    if (pub && int(pub.likesCount) !== have.size + ret.n) { rep.countMismatch.push(bizId); good = false; }
    if (good) rep.ok++;
  }
  rep.pass = !rep.identityMismatch.length && !rep.retainedMismatch.length && !rep.countMismatch.length;
  return rep;
}

// ── הסרת החשיפה: מחיקת likedBy מכל מסמכי bizPublic (נקודת האל-חזור) ─────────────────────────
// רק ב-freeze, ורק אחרי אימות מלא שעבר. updateMask=['likedBy'] בלי ערך = מחיקת השדה בלבד.
export async function removePublicLikedBy(env, t) {
  const { mode } = await getLikesMode(env, t);
  if (mode !== 'freeze') throw new Error('refused: removal runs only in freeze');
  const v = await verifyLikes(env, t, { expectLegacy: true });
  if (!v.pass) throw new Error(`refused: verification failed (${v.identityMismatch.length} identity, ${v.retainedMismatch.length} retained, ${v.countMismatch.length} count)`);
  // נקודת האל-חזור נאכפת מכאן, לפני המחיקה הראשונה: גם אם ההסרה תיקטע באמצע, אי אפשר לחזור ל-legacy
  // (לקוח ישן היה מתחיל לכתוב likedBy ציבורי מחדש) ואי אפשר להשלים שוב מהמערך הפרטי, שכבר לא יתעדכן.
  await setLikesMode(env, t, 'freeze', 'point of no return: removing public likedBy', { lockNoReturn: true });
  let removed = 0;
  for (const d of await listAll(env, t, 'bizPublic')) {
    if (!('likedBy' in (d.fields || {}))) continue;
    const r = await commit(env, t, [{ update: { name: d.name, fields: {} }, updateMask: { fieldPaths: ['likedBy'] }, currentDocument: { exists: true } }]);
    if (!r.ok && r.status !== 404) throw new Error(`remove likedBy ${idOf(d.name)}: ${r.status} ${r.text.slice(0, 200)}`);
    removed++;
  }
  const after = await listAll(env, t, 'bizPublic');
  return { removed, remaining: after.filter((d) => 'likedBy' in (d.fields || {})).map((d) => idOf(d.name)) };
}

// ── התאמה תקופתית: likesCount מול מספר מסמכי הלב, לכל עסק בטרנזקציה ─────────────────────────
// fix=false (ברירת מחדל, שבוע ראשון): דיווח בלבד. fix=true: מתקן לפי מסמכי הלב (בתוך הטרנזקציה - לב
// שנוסף בין הספירה לכתיבה מפיל את הטרנזקציה, והיא רצה שוב).
export async function reconcileLikes(env, t, { fix = false, onlyBiz = null } = {}) {
  const { mode } = await getLikesMode(env, t);
  if (mode !== 'v2' && mode !== 'paused') return { skipped: 'mode ' + mode };
  const rep = { checked: 0, mismatched: [], fixed: 0 };
  for (const p of (await listAll(env, t, 'bizPublic')).filter((d) => !onlyBiz || onlyBiz.includes(idOf(d.name)))) {
    const bizId = idOf(p.name);
    rep.checked++;
    let gap = null;
    await inTx(env, t, async (tx) => {
      const cur = await getDoc(env, t, `bizPublic/${bizId}`, tx);
      if (!cur) { gap = null; return []; }
      const ret = await readRetained(env, t, bizId, tx);
      const n = await countLikes(env, t, bizId, tx) + ret.n;
      const c = int(cur.fields && cur.fields.likesCount);
      gap = c === n ? null : { bizId, counter: c, likes: n, retainedMissing: !ret.exists };
      // מונה שמור חסר אחרי המיגרציה = תקלה לבדיקה, לא "אפס". לעולם לא מורידים את המונה הציבורי על סמך זה.
      if (!gap || !fix || !ret.exists) return [];
      return [{ update: { name: cur.name, fields: { likesCount: { integerValue: String(n) } } },
        updateMask: { fieldPaths: ['likesCount'] }, currentDocument: { updateTime: cur.updateTime } }];
    });
    if (gap) { rep.mismatched.push(gap); if (fix && !gap.retainedMissing) rep.fixed++; }
  }
  return rep;
}

// ── הריצה הלילית: התאמה + ניקוי מחיקות שלא הושלמו ─────────────────────────────────────────────
// התאמה: דיווח בלבד, אלא אם LIKES_RECONCILE_FIX=1 (מופעל רק אחרי שבוע יציב + בדיקת תיקון יזומה).
// התראה מרוכזת: עסק עם פער נספר ב-KV (streak) - לוג אחד לריצה, לא הודעה לכל פער.
// ניקוי: רשומות deletionLog עם likesCleanup='pending' (נוצרו לפני מחיקת רשומת החבר) - ניסיון חוזר.
export async function runLikesNightly(env, t) {
  const fix = env.LIKES_RECONCILE_FIX === '1';
  const rec = await reconcileLikes(env, t, { fix });
  let streak = {};
  try { streak = (await env.RATE_LIMIT_KV.get('likes:gapStreak', 'json')) || {}; } catch (e) {}
  const next = {};
  for (const g of rec.mismatched || []) next[g.bizId] = (streak[g.bizId] || 0) + 1;
  try {
    await env.RATE_LIMIT_KV.put('likes:gapStreak', JSON.stringify(next));
    await env.RATE_LIMIT_KV.put('likes:lastNightly', JSON.stringify({ at: new Date().toISOString(), fix, checked: rec.checked || 0,
      mismatched: (rec.mismatched || []).map((g) => g.bizId), repeated: Object.keys(next).filter((k) => next[k] > 1), skipped: rec.skipped || null }));
  } catch (e) {}
  const q = await req(`${root(env)}:runQuery`, t, { method: 'POST', body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'deletionLog' }],
    where: { fieldFilter: { field: { fieldPath: 'likesCleanup' }, op: 'EQUAL', value: { stringValue: 'pending' } } }, limit: 50,
  } }) });
  let cleaned = 0, cleanupFailed = 0;
  for (const x of ((q.ok && q.j) || []).filter((y) => y.document)) {
    const f = x.document.fields || {};
    const uid = f.docId && f.docId.stringValue;
    if (!uid || !(f.collectionName && f.collectionName.stringValue === 'members')) continue;
    try {
      await deleteMemberLikes(env, t, uid);
      await commit(env, t, [{ update: { name: x.document.name, fields: { likesCleanup: { stringValue: 'done' } } }, updateMask: { fieldPaths: ['likesCleanup'] } }]);
      cleaned++;
    } catch (e) { cleanupFailed++; }
  }
  return { reconcile: { checked: rec.checked || 0, mismatched: (rec.mismatched || []).length, fixed: rec.fixed || 0, repeated: Object.keys(next).filter((k) => next[k] > 1).length, skipped: rec.skipped || null }, cleaned, cleanupFailed };
}

// ── מחיקת חשבון: הזהות נמחקת, הלב נשאר בספירה (רמי, 7.12) ───────────────────────────────────────
// מסמכי לב (collectionGroup 'likes' where uid==): בטרנזקציה לכל עסק - מחיקת המסמך + retainedLikes+1,
//     ו-likesCount לא זז. הטרנזקציה בודקת שהמסמך עוד קיים, כך שריצה חוזרת / שנקטעה לא סופרת פעמיים.
//     עסק לא מאושר (בלי העתק ציבורי): אותו דבר - הספירה תחכה לו אם יחזור.
// likedBy (עד M3, ובמערך הפרטי עד M4): ה-uid מוחלף באסימון אקראי, באותו אסימון בשני המסמכים של העסק -
//     האורך (=הספירה בלקוח legacy) לא משתנה, ואין שום דרך לקשר את האסימון לחשבון.
// אין מזהה מוצפן, אין רשימה של העסקים שהחשבון אהב, ואין יומן שמחבר ביניהם.
// נקרא אחרי מחיקת רשומת החבר (שכבר חוסמת לב חדש בחוקים), ושוב מהריצה הלילית לרשומות pending ביומן.
export async function deleteMemberLikes(env, t, uid) {
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(String(uid || ''))) throw new Error('bad uid');
  if (isAnon(uid)) throw new Error('bad uid');
  const rep = { likeDocs: 0, legacyArrays: 0 };
  const q = await req(`${root(env)}:runQuery`, t, { method: 'POST', body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'likes', allDescendants: true }],
    where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } },
  } }) });
  if (!q.ok) throw new Error(`query likes: ${q.status} ${q.text.slice(0, 200)}`);
  const docs = (q.j || []).filter((x) => x.document).map((x) => x.document.name);
  for (const name of docs) {
    const parts = name.split('/documents/')[1].split('/');   // bizLikes/{bizId}/likes/{uid}
    if (parts[0] !== 'bizLikes' || parts[3] !== uid) continue;
    const bizId = parts[1];
    const r = await inTx(env, t, async (tx) => {
      const like = await getDoc(env, t, `bizLikes/${bizId}/likes/${uid}`, tx);
      if (!like) return [];
      const ret = await readRetained(env, t, bizId, tx);
      return [{ delete: name, currentDocument: { exists: true } }, retainedWrite(env, bizId, ret.n + 1)];
    });
    if (r.committed) rep.likeDocs++;
  }
  const bizIds = new Set();
  for (const coll of ['businesses', 'bizPublic']) {
    const lq = await req(`${root(env)}:runQuery`, t, { method: 'POST', body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: coll }],
      where: { fieldFilter: { field: { fieldPath: 'likedBy' }, op: 'ARRAY_CONTAINS', value: { stringValue: uid } } },
    } }) });
    if (!lq.ok) throw new Error(`query ${coll}.likedBy: ${lq.status} ${lq.text.slice(0, 200)}`);
    for (const x of (lq.j || []).filter((y) => y.document)) bizIds.add(idOf(x.document.name));
  }
  for (const bizId of bizIds) {
    let n = 0;
    await inTx(env, t, async (tx) => {
      n = 0;
      const token = anonToken();
      const w = [];
      for (const coll of ['businesses', 'bizPublic']) {
        const d = await getDoc(env, t, `${coll}/${bizId}`, tx);
        const list = d && d.fields && d.fields.likedBy ? arr(d.fields.likedBy) : null;
        if (!list || !list.includes(uid)) continue;
        n++;
        w.push({ update: { name: d.name, fields: { likedBy: { arrayValue: { values: list.map((u) => ({ stringValue: u === uid ? token : u })) } } } },
          updateMask: { fieldPaths: ['likedBy'] }, currentDocument: { updateTime: d.updateTime } });
      }
      return w;
    });
    rep.legacyArrays += n;
  }
  return rep;
}
