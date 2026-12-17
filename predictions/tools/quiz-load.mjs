// §874 - טעינת חידון מתיקייה (engine-import.json + assets/) לחידון המכביסטים: התמונות ל-quizImages, השאלות כטיוטה (upsert).
// אותו קוד שרת של הוורקר (putQuizImage + upsert), ולכן אותן בדיקות. לא מאשר ולא פותח - האישור נשאר אצל המנהל.
//
// תמונות: לשאלת תמונה עם id=qNN נלקחים assets/qNN.webp (השאלה) ו-assets/qNN-reveal.webp (החשיפה, אם יש). גם jpg/png.
//
// הרצה (ברירת מחדל = בדיקה בלבד, בלי כתיבה):
//   node predictions/tools/quiz-load.mjs <תיקייה> <matchId> --sa <מפתח-שירות.json>            בדיקה מול הייצור (קריאה בלבד)
//   node predictions/tools/quiz-load.mjs <תיקייה> <matchId> --sa <מפתח-שירות.json> --write    כתיבה לייצור
//   node predictions/tools/quiz-load.mjs <תיקייה> <matchId> --emu 127.0.0.1:8095 --write      אמולטור
//   --lock 2026-12-21T16:00   (רשות, §879) נעילה ידנית בשעון ישראל במקום 00:00 ביום המשחק. אחרי עכשיו ולפני השריקה
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createSign } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { createStore } from '../src/server/index.mjs';
import { quizAdminAction } from '../src/quiz/server.mjs';
import { validateQuestions, parseLockAt, quizLockAt } from '../src/quiz/engine.mjs';
import { putQuizImage, sniff, sha256 } from '../src/quiz/images.mjs';

const EXT = ['webp', 'jpg', 'jpeg', 'png'];
const fileFor = (dir, base) => EXT.map((e) => join(dir, 'assets', `${base}.${e}`)).find(existsSync) || null;

/** קורא את התיקייה ומחזיר את השאלות + התמונות שצריך להעלות. לא נוגע ב-Firestore */
export async function readQuizFolder(dir) {
  const j = JSON.parse(readFileSync(join(dir, 'engine-import.json'), 'utf8'));
  const imgs = [];
  for (const q of j.questions) {
    if (q.type !== 'image') { if (q.revealImage != null) throw new Error(`${q.id}: תמונת חשיפה רק בשאלת תמונה`); continue; }
    for (const [field, base] of [['image', q.id], ['revealImage', `${q.id}-reveal`]]) {
      const f = fileFor(dir, base);
      if (!f) { if (field === 'image') throw new Error(`${q.id}: חסר assets/${base}.webp`); continue; }
      const bytes = readFileSync(f);
      if (!sniff(bytes)) throw new Error(`${f}: לא webp/jpeg/png`);
      const id = (await sha256(bytes)).slice(0, 16);
      imgs.push({ q: q.id, field, file: f, size: bytes.length, ref: 'qimg:' + id, b64: bytes.toString('base64') });
    }
  }
  const questions = j.questions.map((q) => {
    const mine = imgs.filter((x) => x.q === q.id);
    return mine.length ? { ...q, ...Object.fromEntries(mine.map((x) => [x.field, x.ref])) } : q;
  });
  validateQuestions(questions); // נכשל כאן ולא באמצע הכתיבה
  return { opponent: j.opponent || null, questions, imgs };
}

/** מעלה את התמונות ושומר את החידון כטיוטה */
export async function loadQuizFolder(store, dir, matchId, { by = 'quiz-load', now = new Date().toISOString(), lockAt } = {}) {
  const { questions, imgs } = await readQuizFolder(dir);
  const up = [];
  for (const x of imgs) {
    const r = await putQuizImage(store, by, x.b64, now);
    if (r.ref !== x.ref) throw new Error('מזהה התמונה לא תואם');
    up.push({ q: x.q, field: x.field, ref: r.ref, size: r.size, existed: r.existed });
  }
  const res = await quizAdminAction(store, by, { action: 'upsert', matchId, questions, ...(lockAt ? { lockAt } : {}) }, now);
  return { images: up, quiz: res };
}

/* ───── מפתח שירות → טוקן (רק כשהסקריפט רץ ישירות) ───── */
async function saToken(sa) {
  const now = Math.floor(Date.now() / 1000), b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const u = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const jwt = `${u}.${createSign('RSA-SHA256').update(u).sign(sa.private_key).toString('base64url')}`;
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  const d = await r.json();
  if (!d.access_token) throw new Error('token: ' + JSON.stringify(d).slice(0, 200));
  return d.access_token;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [dir, matchId, ...rest] = process.argv.slice(2), opt = (k) => { const i = rest.indexOf(k); return i < 0 ? null : rest[i + 1]; };
  const write = rest.includes('--write'), sa = opt('--sa'), emu = opt('--emu'), lock = opt('--lock');
  if (lock && !parseLockAt(lock)) { console.error(`--lock לא תקין: ${lock} (YYYY-MM-DDTHH:MM בשעון ישראל)`); process.exit(2); }
  if (!dir || !matchId || (!sa && !emu)) { console.error('node predictions/tools/quiz-load.mjs <dir> <matchId> (--sa key.json | --emu host:port) [--write]'); process.exit(2); }
  const { questions, imgs } = await readQuizFolder(dir);
  console.log(`${questions.length} שאלות תקינות (${questions.map((q) => q.type).join(', ')})`);
  for (const x of imgs) console.log(`  ${x.q}.${x.field} ← ${x.file} (${Math.round(x.size / 1024)}KB) = ${x.ref}`);
  let store;
  if (emu) store = createStore({ projectId: opt('--project') || 'demo-yellowzone', token: 'owner', base: `http://${emu}/v1` });
  else { const key = JSON.parse(readFileSync(sa, 'utf8')); store = createStore({ projectId: key.project_id, token: await saToken(key) }); }
  const pm = (await store.get(`predMatches/${matchId}`))?.data;
  console.log(pm ? `משחק: ${matchId} מול ${pm.opponent} · ${pm.kickoff}` : `⚠ אין predMatches/${matchId}`);
  console.log(`נעילה: ${lock ? `${parseLockAt(lock)} (ידנית, ${lock} שעון ישראל)` : pm ? `${quizLockAt(pm.kickoff)} (00:00 ביום המשחק)` : '-'}`);
  const cur = (await store.get(`quizzes/${matchId}`))?.data;
  if (cur) console.log(`חידון קיים: ${cur.status}`);
  if (!write) { console.log('בדיקה בלבד. להוסיף --write כדי לכתוב.'); process.exit(0); }
  console.log(JSON.stringify(await loadQuizFolder(store, dir, matchId, { lockAt: lock || undefined }), null, 1));
}
