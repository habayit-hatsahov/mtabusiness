const BASE = (projectId) => `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;

// ── המרות בין ערכי JS פשוטים לבין ה-typed-value wrapper של Firestore REST ──
function toFirestoreValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFirestoreValue) } };
  if (typeof v === 'object') {
    return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, vv]) => [k, toFirestoreValue(vv)])) } };
  }
  throw new Error('unsupported value type for firestore write: ' + typeof v);
}

function fromFirestoreValue(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return parseInt(v.integerValue, 10);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFirestoreValue);
  if ('mapValue' in v) return fieldsToObject(v.mapValue.fields);
  return null;
}

function docIdFromName(name) {
  return name.split('/').pop();
}

function fieldsToObject(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields || {})) out[k] = fromFirestoreValue(v);
  return out;
}

// שאילתת equality בודדת על collection ברמת השורש — { id, fields: {...} }[]
// limit ברירת מחדל (10) נשאר זהה לכל הקריאות הקיימות — פרמטר אופציונלי חדש, לא משנה התנהגות קיימת.
export async function firestoreRunQuery(env, accessToken, collectionId, fieldPath, value, limit = 10) {
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath },
            op: 'EQUAL',
            value: toFirestoreValue(value),
          },
        },
        limit,
      },
    }),
  });
  if (!resp.ok) throw new Error('firestore_query_failed: ' + (await resp.text()));
  const rows = await resp.json();
  return rows
    .filter((r) => r.document)
    .map((r) => ({ id: docIdFromName(r.document.name), fields: fieldsToObject(r.document.fields) }));
}

// ══ §449 — שאילתת טווח על שדה יחיד ═══════════════════════════════════════════════════════
//
// 🔑 **נוספה ולא הורחבה `firestoreRunQuery`:** זו פונקציה שקוראים לה היום מעשרות מקומות,
// וכל שינוי בחתימה שלה הוא סיכון בכל אחד מהם. כאן צריך `LESS_THAN` על תאריך, וזה
// מקרה-שימוש אחד בלבד (ניקוי יומן המחיקות).
//
// ⚠️ **`orderBy` על שדה האי-שוויון אינו קישוט** — Firestore דורש שה-orderBy הראשון יהיה
// שדה האי-שוויון, אחרת השאילתה נדחית. ולכן אין כאן פרמטר מיון חופשי.
// ⚠️ **ומסמך שאין בו את השדה כלל פשוט לא יוחזר** — זו התנהגות Firestore. במקרה שלנו
// (`deletedAt`) זה דווקא הכיוון הבטוח: רשומה בלי תאריך לעולם לא תיבחר למחיקה.
export async function firestoreRunRangeQuery(env, accessToken, collectionId, fieldPath, op, value, limit = 300) {
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: { field: { fieldPath }, op, value: toFirestoreValue(value) },
        },
        orderBy: [{ field: { fieldPath }, direction: 'ASCENDING' }],
        limit,
      },
    }),
  });
  if (!resp.ok) throw new Error('firestore_range_query_failed: ' + (await resp.text()));
  const rows = await resp.json();
  return rows
    .filter((r) => r.document)
    .map((r) => ({ id: docIdFromName(r.document.name), fields: fieldsToObject(r.document.fields) }));
}

// שליפת מסמך בודד לפי path (למשל 'businesses/abc123') — מחזיר null אם לא קיים
export async function firestoreGetDoc(env, accessToken, path) {
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}/${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (resp.status === 404) return null;
  if (!resp.ok) throw new Error('firestore_get_failed: ' + (await resp.text()));
  const doc = await resp.json();
  return { id: docIdFromName(doc.name), fields: fieldsToObject(doc.fields) };
}

// ── טוקן הכניסה לדשבורד העסק — bizTokens/{businessId} (2026-08-23, §244) ────────────────────
// עד היום accessToken ישב על מסמך העסק עצמו. מסמך של עסק approved קריא **ציבורית לגמרי**
// (firestore.rules), ולכן כל אדם יכול היה לשלוף את הטוקן ב-curl אנונימי ולהיכנס לדשבורד של כל
// עסק. הטוקן עבר לאוסף נפרד שקריא רק למנהל/לעסק עצמו/לחבר המקושר.
//
// שני הכיוונים מרוכזים כאן בכוונה: כל צרכן ב-Worker חייב לעבור דרכם, כדי שלא ייווצר שוב מצב
// שבו מקום אחד קורא את הטוקן ממקור אחר וממשיך לעבוד גם כשהמקור הנכון השתנה.
//
// ⚠️ **אין כאן נפילה-לאחור ל-businesses.accessToken, ולא להוסיף אחת.** בזמן המיגרציה כן הייתה
// כזו (כדי שלא ייווצר חלון שבו הכניסה שבורה בין ה-deploy לבין mode=copy), והיא נמחקה ב-2026-08-24
// אחרי ש-mode=cleanup רץ ואומת: 53/53 עסקים `already_clean`, וקריאה ציבורית אנונימית מחזירה
// אפס מופעים של accessToken. כל נפילה-לאחור כזאת מחזירה בדיוק את הפרצה — טוקן שנשאר בטעות על
// מסמך עסק ציבורי היה שוב מספיק לכניסה. עסק בלי מסמך ב-bizTokens פשוט אין לו טוקן (ר' RON
// MOTORS ב-§244) — הפתרון הוא להנפיק לו אחד, לא לקרוא מהמקום הישן.
export async function bizIdFromToken(env, accessToken, bizToken) {
  if (!bizToken) return null;
  const rows = await firestoreRunQuery(env, accessToken, 'bizTokens', 'accessToken', bizToken, 1);
  return rows.length ? rows[0].id : null;   // מזהה-המסמך *הוא* ה-businessId
}
// ── §419 — הנפקת הטוקן יכולה לקרות **בצד השרת**, בתוך אותה בקשה שנושאת את התמונות ────────
// נולד מ-AI Out Of The Box (2026-09-04): מסמך העסק נוצר, `setDoc(bizTokens)` שאחריו לא רץ,
// ולכן `/upload-biz-media` קיבל טוקן שאינו מצביע על שום עסק והחזיר `invalid_token`. התוצאה:
// עסק בלי תמונות, בלי ראיית-אימות, ובלי דרך כניסה לדשבורד כדי לתקן.
//
// 🔑 **הבעיה היא הטור, לא הכתיבה.** בין "לחצתי שלח" ל"הקבצים בשרת" היו ארבע נסיעות-רשת
// בטור, וכל אחת מהן דורשת שהדף יישאר חי. טלפון הורג דפים בקלות (מעבר לאפליקציה אחרת, נעילת
// מסך, שחרור זיכרון), ואין "המשך הרשמה" בצד השרת. עכשיו ההעלאה כבר לא תלויה בכך שהנסיעה
// השלישית הספיקה לחזור.
//
// ⚠️ **זה אינו מרחיב את שטח-התקיפה ולו במעט**, וזו הנקודה שהכריעה את העיצוב: שלושת התנאים
// כאן הם **בדיוק** אלה שב-`firestore.rules` מתירים כבר היום ליצור `bizTokens` באופן אנונימי
// (מסמך שאינו קיים · עסק קיים · `status == 'pending'` · שדה יחיד). כל מי שיכול לקרוא לוורקר
// יכול היה לעשות בדיוק את אותה כתיבה ישירות מהדפדפן.
//
// ⚠️ **לעולם לא דורסים מסמך קיים.** דריסה כאן הייתה חטיפה: מי שמנחש מזהה של עסק (והוא מזהה
// של מסמך **ציבורי**) היה מחליף את הטוקן ונכנס לדשבורד. מסמך קיים עם טוקן אחר = דחייה.
export async function claimBizToken(env, accessToken, businessId, bizToken) {
  if (!businessId || !bizToken) return null;
  const existing = await firestoreGetDoc(env, accessToken, `bizTokens/${businessId}`);
  if (existing) return existing.fields.accessToken === bizToken ? businessId : null;
  const biz = await firestoreGetDoc(env, accessToken, `businesses/${businessId}`);
  if (!biz || biz.fields.status !== 'pending') return null;
  await firestorePatch(env, accessToken, `bizTokens/${businessId}`, { accessToken: bizToken });
  return businessId;
}

export async function bizTokenFor(env, accessToken, businessId) {
  if (!businessId) return '';
  const d = await firestoreGetDoc(env, accessToken, `bizTokens/${businessId}`);
  return (d && d.fields.accessToken) || '';
}

// ── קוד הכניסה של חבר — memberCodes/{memberId} (2026-08-24, §248) ───────────────────────────
// אותו דפוס ואותו נימוק כמו bizTokens מעל: מסמך members נקרא **בשלמותו**, והוא קריא גם
// לזהות-העסק המקושרת (isLinkedBusinessOwnerOf) — כלומר טוקן דשבורד היה שווה-ערך לקוד הכניסה
// האישי של בעל העסק. הקוד עבר לאוסף שקריא רק למנהל ולחבר עצמו.
//
// ⚠️ **אין כאן נפילה-לאחור ל-members.loginCode, ולא להוסיף אחת.** בזמן המיגרציה כן הייתה כזו,
// והיא נמחקה ב-2026-08-24 אחרי ש-cleanup-member-codes רץ ואומת: קריאה של זהות-עסק למסמך החבר
// מחזירה 24 שדות בלי loginCode, וקריאה ל-memberCodes מחזירה PERMISSION_DENIED. כל נפילה-לאחור
// כזאת מחזירה בדיוק את הפרצה — קוד שנשאר בטעות על מסמך חבר היה שוב נגיש לזהות-העסק.
export async function memberIdFromLoginCode(env, accessToken, code) {
  if (!code) return null;
  const rows = await firestoreRunQuery(env, accessToken, 'memberCodes', 'loginCode', String(code), 1);
  return rows.length ? rows[0].id : null;   // מזהה-המסמך *הוא* ה-memberId
}
export async function loginCodeFor(env, accessToken, memberId) {
  if (!memberId) return '';
  const d = await firestoreGetDoc(env, accessToken, `memberCodes/${memberId}`);
  return (d && d.fields.loginCode) || '';
}

// עדכון חלקי (updateMask) — לא נוגע בשדות שלא נמנים ב-fieldsObj
export async function firestorePatch(env, accessToken, path, fieldsObj) {
  const maskParams = Object.keys(fieldsObj)
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join('&');
  const body = {
    fields: Object.fromEntries(Object.entries(fieldsObj).map(([k, v]) => [k, toFirestoreValue(v)])),
  };
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}/${path}?${maskParams}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error('firestore_patch_failed: ' + (await resp.text()));
  return resp.json();
}

// §1045 — עדכון שדה אחד בתוך מפה (למשל items.g1.stock) בלי לגעת בשאר המפה
export async function firestoreSetIn(env, accessToken, path, keys, value) {
  const mask = keys.map((k) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k : '`' + k + '`')).join('.');
  const nest = keys.reduceRight((v, k) => ({ [k]: v }), value);
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}/${path}?updateMask.fieldPaths=${encodeURIComponent(mask)}&currentDocument.exists=true`, {
    method: 'PATCH', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(nest).map(([k, v]) => [k, toFirestoreValue(v)])) }),
  });
  if (!resp.ok) throw new Error('firestore_patch_failed: ' + (await resp.text()));
}

// §524 — עדכון רק אם המסמך כבר קיים (currentDocument.exists=true). מחזיר false כשאינו קיים -
// בלי ליצור מסמך-רפאים. משמש את ה-webhook: שורת נמען של הודעה מתעדכנת רק אם היא באמת קיימת.
export async function firestorePatchIfExists(env, accessToken, path, fieldsObj) {
  const maskParams = Object.keys(fieldsObj).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}/${path}?${maskParams}&currentDocument.exists=true`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fieldsObj).map(([k, v]) => [k, toFirestoreValue(v)])) }),
  });
  if (resp.status === 404 || resp.status === 400 || resp.status === 412) return false;
  if (!resp.ok) throw new Error('firestore_patch_failed: ' + (await resp.text()));
  return true;
}

// ══════════════════════════════════════════════════════════════════════════════════════════
//  §420 — מה שנדרש למחיקת-חשבון עצמית: צילום נאמן, יצירת מסמך, ומחיקה
// ══════════════════════════════════════════════════════════════════════════════════════════

// ── צילום נאמן לצורך יומן המחיקות ─────────────────────────────────────────────────────────
// 🔑 **למה לא fromFirestoreValue הקיים:** הוא מחזיר `timestampValue` כמחרוזת ISO. מסמך
// שנרשם ביומן דרכו וישוחזר אחר כך היה חוזר עם `createdAt` כ**מחרוזת** במקום Timestamp —
// שינוי-טיפוס שקט שכל שאילתה לפי תאריך נשברת עליו. הפונקציה כאן מחזירה `Date`, ו-
// `toFirestoreValue` כותב אותו בחזרה כ-timestampValue. כך הצילום זהה למה ש-deletion-log.js
// מייצר בצד הלקוח (שם `snap.data()` נותן Timestamp ממילא), ושתי הדלתות מזינות יומן אחד.
//
// ⚠️ **טיפוס לא מוכר זורק, ולא הופך ל-null.** הצילום הזה הוא מה שיאפשר לשחזר אדם שמחק את
// עצמו בטעות; המרה חסרה בשקט הופכת אותו לצילום שנראה שלם ומשחזר רשומה פגומה. עדיף שהמחיקה
// תיכשל בקול. ר' [[feedback_empty_catch_on_a_guard]].
function fromFirestoreValueFaithful(v) {
  if (!v) return null;
  if ('nullValue' in v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return parseInt(v.integerValue, 10);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return new Date(v.timestampValue);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFirestoreValueFaithful);
  if ('mapValue' in v) {
    return Object.fromEntries(
      Object.entries(v.mapValue.fields || {}).map(([k, vv]) => [k, fromFirestoreValueFaithful(vv)])
    );
  }
  throw new Error('firestore_snapshot_unsupported_type: ' + Object.keys(v).join(','));
}

// שליפה שמיועדת לצילום בלבד — מחזירה null אם המסמך לא קיים.
export async function firestoreGetDocForSnapshot(env, accessToken, path) {
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}/${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (resp.status === 404) return null;
  if (!resp.ok) throw new Error('firestore_get_failed: ' + (await resp.text()));
  const doc = await resp.json();
  const out = {};
  for (const [k, v] of Object.entries(doc.fields || {})) out[k] = fromFirestoreValueFaithful(v);
  return { id: docIdFromName(doc.name), data: out };
}

// יצירת מסמך עם מזהה אוטומטי באוסף — מחזירה את המזהה שנוצר.
export async function firestoreCreateDoc(env, accessToken, collectionId, fieldsObj) {
  const body = {
    fields: Object.fromEntries(Object.entries(fieldsObj).map(([k, v]) => [k, toFirestoreValue(v)])),
  };
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}/${collectionId}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error('firestore_create_failed: ' + (await resp.text()));
  const doc = await resp.json();
  return docIdFromName(doc.name);
}

// §462 — יצירה **במזהה נתון**, ורק אם המסמך עוד לא קיים. createDocument עם `documentId`
// מחזיר 409 ALREADY_EXISTS על מסמך קיים — ולכן אין כאן דריסה בשום מצב, וקריאה כפולה בטוחה.
// מחזירה true אם נוצר, false אם כבר היה קיים.
export async function firestoreCreateDocWithId(env, accessToken, collectionId, docId, fieldsObj) {
  const body = {
    fields: Object.fromEntries(Object.entries(fieldsObj).map(([k, v]) => [k, toFirestoreValue(v)])),
  };
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}/${collectionId}?documentId=${encodeURIComponent(docId)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (resp.status === 409) return false;
  if (!resp.ok) throw new Error('firestore_create_failed: ' + (await resp.text()));
  return true;
}

// מחיקת מסמך. 404 אינו שגיאה — "כבר לא שם" הוא בדיוק התוצאה שרצינו.
// ⚠️ **אינה מוחקת תת-אוספים** (זו התנהגות Firestore, לא בחירה כאן) — ר' ההערה בראש
// deletion-log.js: members/{id}/activity שורד כיתום וחוזר מעצמו בשחזור.
export async function firestoreDeleteDoc(env, accessToken, path) {
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}/${path}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (resp.status === 404) return false;
  if (!resp.ok) throw new Error('firestore_delete_failed: ' + (await resp.text()));
  return true;
}

// ── §503 — יצירת מסמכים רבים בבקשה אחת (documents:commit) ─────────────────────────────────
// docs: [{ path: 'members/abc/inbox/xyz', fields: {...} }]. עד 500 כתיבות לבקשה (תקרת Firestore),
// ולכן נחתך לקבוצות. ⚠️ כל קבוצה אטומית בפני עצמה, אבל **לא** ביחס לקבוצות האחרות: כשל בקבוצה
// השנייה משאיר את הראשונה כתובה — ולכן מוחזר כמה נכתבו בפועל, ולא רק "נכשל".
// `currentDocument.exists:false` — יצירה בלבד; מסמך קיים באותו נתיב מכשיל את הקבוצה ולא נדרס.
export async function firestoreBatchCreate(env, accessToken, docs) {
  const root = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  let written = 0;
  for (let i = 0; i < docs.length; i += 500) {
    const chunk = docs.slice(i, i + 500);
    const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}:commit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: chunk.map((d) => ({
          update: {
            name: `${root}/${d.path}`,
            fields: Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, toFirestoreValue(v)])),
          },
          currentDocument: { exists: false },
        })),
      }),
    });
    if (!resp.ok) {
      const err = new Error('firestore_batch_failed: ' + (await resp.text()).slice(0, 300));
      err.written = written;
      throw err;
    }
    written += chunk.length;
  }
  return written;
}

// ── §508 — כל המסמכים בתת-אוסף (למשל businesses/{id}/statsDaily), עם דפדוף ──────────────────
// מחזיר [{ id, fields }]. maxDocs — תקרה, כדי שאוסף שגדל לא יהפוך לבקשה בלי סוף.
export async function firestoreListDocs(env, accessToken, path, maxDocs = 2000) {
  const out = [];
  let pageToken = '';
  do {
    const url = `${BASE(env.FIREBASE_PROJECT_ID)}/${path}?pageSize=300${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`;
    const resp = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!resp.ok) throw new Error('firestore_list_failed: ' + (await resp.text()));
    const j = await resp.json();
    for (const d of j.documents || []) out.push({ id: docIdFromName(d.name), fields: fieldsToObject(d.fields) });
    pageToken = j.nextPageToken || '';
  } while (pageToken && out.length < maxDocs);
  return out;
}

// ── §860 — שאילתה חופשית (structuredQuery כפי שהוא) ושליפת מסמכים רבים בבקשה אחת ──────────────
export const fsValue = toFirestoreValue;
// ספירה בצד השרת (קריאה אחת לכל 1000), בלי למשוך את המסמכים
export async function firestoreCount(env, accessToken, structuredQuery, parent = '') {   // parent = תת-אוסף של מסמך (§999)
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}${parent ? '/' + parent : ''}:runAggregationQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredAggregationQuery: { structuredQuery, aggregations: [{ alias: 'n', count: {} }] } }),
  });
  if (!resp.ok) throw new Error('firestore_count_failed: ' + (await resp.text()).slice(0, 300));
  const v = (await resp.json()).find((r) => r.result)?.result.aggregateFields?.n?.integerValue;
  if (v === undefined) throw new Error('firestore_count_empty');
  return +v;
}
export async function firestoreStructured(env, accessToken, structuredQuery) {
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery }),
  });
  if (!resp.ok) throw new Error('firestore_structured_failed: ' + (await resp.text()).slice(0, 300));
  return (await resp.json()).filter((r) => r.document)
    .map((r) => ({ id: docIdFromName(r.document.name), fields: fieldsToObject(r.document.fields) }));
}
// מחזיר רק את מי שקיים: Map(path → fields). mask - רק השדות האלה.
export async function firestoreBatchGet(env, accessToken, paths, mask) {
  const root = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const out = new Map();
  for (let i = 0; i < paths.length; i += 300) {
    const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}:batchGet`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ documents: paths.slice(i, i + 300).map((p) => `${root}/${p}`), ...(mask ? { mask: { fieldPaths: mask } } : {}) }),
    });
    if (!resp.ok) throw new Error('firestore_batchget_failed: ' + (await resp.text()).slice(0, 300));
    for (const r of await resp.json()) if (r.found) out.set(r.found.name.slice(root.length + 1), fieldsToObject(r.found.fields));
  }
  return out;
}

// ── §1006 — שינוי מותנה: קורא מסמך, ומעדכן רק אם ok(fields) ורק אם איש לא שינה אותו בינתיים. null = לא נתפס ──
export async function firestoreClaim(env, accessToken, path, ok, fieldsOf) {
  const H = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, url = `${BASE(env.FIREBASE_PROJECT_ID)}/${path}`;
  const r = await fetch(url, { headers: H });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('firestore_get_failed: ' + (await r.text()));
  const d = await r.json(), fields = fieldsToObject(d.fields);
  if (!ok(fields)) return null;
  const upd = fieldsOf(fields), mask = Object.keys(upd).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const p = await fetch(`${url}?${mask}&currentDocument.updateTime=${encodeURIComponent(d.updateTime)}`, { method: 'PATCH', headers: H,
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(upd).map(([k, v]) => [k, toFirestoreValue(v)])) }) });
  if (p.status === 400 || p.status === 409 || p.status === 412) return null;   // מישהו שינה באמצע
  if (!p.ok) throw new Error('firestore_patch_failed: ' + (await p.text()));
  return { ...fields, ...upd };
}

// ── §1006 — כמה כתיבות יחד (merge): [{ path, fields, del?: [שדות למחיקה], mask?: [נתיבים, למשל 'a.b' - רק שדה אחד בתוך מפה], mustExist? }] ──
export async function firestoreWriteMany(env, accessToken, writes) {
  if (!writes.length) return;
  const root = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const resp = await fetch(`${BASE(env.FIREBASE_PROJECT_ID)}:commit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes: writes.map((w) => ({
      update: { name: `${root}/${w.path}`, fields: Object.fromEntries(Object.entries(w.fields || {}).map(([k, v]) => [k, toFirestoreValue(v)])) },
      updateMask: { fieldPaths: w.mask || [...Object.keys(w.fields || {}), ...(w.del || [])] },
      ...(w.mustExist ? { currentDocument: { exists: true } } : {}),
    })) }),
  });
  if (!resp.ok) throw new Error('firestore_batch_failed: ' + (await resp.text()).slice(0, 300));
}
export { fieldsToObject };
