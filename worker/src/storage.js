// העלאה ל-Firebase Storage מהוורקר (לא דרך ה-Client SDK), עם אותו service account שמשמש ל-Firestore
// (ר' jwt.js, getGoogleAccessToken). מחזיר כתובת firebasestorage רגילה **עם** טוקן-הורדה.
//
// 🔑 **תמיד דרך storage.googleapis.com, לעולם לא דרך firebasestorage.googleapis.com.**
// firebasestorage מריץ את storage.rules, ושם service account נחשב אנונימי (request.auth==null, ר' הערה
// ב-download.js). עד 13.10 זה עבד במקרה, כי החוקים התירו לאנונימי לכתוב לעסק pending. §519 הסיר את
// הענף הזה, ומאז כל לוגו/קאבר/גלריה שנפלו לנתיב הבייטים ב-/upload-biz-media נדחו ב-403 (5 עסקים, §1037).
// storage.googleapis.com נבדק ב-IAM בלבד, ו-devstorage.read_write מספיק לו.
//
// §549 — הטוקן נכתב **בהעלאה עצמה** (GCS multipart, `metadata.firebaseStorageDownloadTokens`).
// ⚠️ PATCH אחרי ההעלאה לא עובד: ב-firebasestorage נדחה, וב-GCS דורש devstorage.full_control.
// הטוקן נחוץ לתמונות אימות (§517, /view-image) וגם לתמונות של עסק pending, שהחוקים לא פותחים לקריאה.
export async function uploadToFirebaseStorage(env, accessToken, path, bytes, contentType) {
  if (!/^image\/[A-Za-z0-9.+-]+$/.test(String(contentType))) contentType = 'image/jpeg';   // נכנס לכותרת - מהלקוח
  const token = crypto.randomUUID();
  const boundary = 'yz' + crypto.randomUUID();
  // immutable בטוח — כל הנתיבים ייחודיים (חותמת זמן / UUID), אותה קונבנציה כמו uploadFile בצד-לקוח.
  const meta = JSON.stringify({
    name: path, contentType, cacheControl: 'public, max-age=31536000, immutable',
    metadata: { firebaseStorageDownloadTokens: token },
  });
  const enc = new TextEncoder();
  const head = enc.encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`);
  const tail = enc.encode(`\r\n--${boundary}--`);
  const data = new Uint8Array(bytes);
  const body = new Uint8Array(head.length + data.length + tail.length);
  body.set(head, 0); body.set(data, head.length); body.set(tail, head.length + data.length);
  const resp = await fetch(`https://storage.googleapis.com/upload/storage/v1/b/${env.FIREBASE_STORAGE_BUCKET}/o?uploadType=multipart`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  if (!resp.ok) throw new Error('storage_upload_failed: ' + (await resp.text()));
  return `https://firebasestorage.googleapis.com/v0/b/${env.FIREBASE_STORAGE_BUCKET}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}
