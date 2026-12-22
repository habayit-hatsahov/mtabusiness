// §998 - כל הבדיקות בפקודה אחת, ובסוף רק מה שנכשל:
//   node tests/all.mjs            הכול (כ-6 דקות, בגלל likes854)
//   node tests/all.mjs --quick    בלי likes854 (כ-2 דקות)
//   node tests/all.mjs quiz9      רק קבצים שהשם שלהם מכיל "quiz9"
// בדיקה חדשה נכנסת לבד: tests/*.test.(js|mjs) · tests/*.emu.mjs · worker/test/*.test.mjs · tests/quiz/*.mjs.
// הרשת חסומה (all-preload.cjs), והאמולטורים רצים בפורטים פנויים - אפשר להריץ במקביל לסשן אחר ומתוך worktree.
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url), HERE = path.dirname(SELF), ROOT = path.join(HERE, '..');
const PRELOAD = path.join(HERE, 'all-preload.cjs'), PROJECT = 'demo-yellowzone';
// הבדיקה היחידה שקוראת מהאתר החי: bizPublic הציבורי, קריאה בלבד ובלי הרשאות
const LIVE_READ = { 'worker/test/bizgeo.test.mjs': 'firestore.googleapis.com' };
const SLOW = 'tests/likes854.emu.mjs';
const MARK = '@@yz@@';

// ── הרצת קובץ אחד ──
function runOne(file, job) {
  return new Promise((resolve) => {
    const t = Date.now();
    let out = '', timedOut = false;
    const args = ['--require', PRELOAD, ...(job.workerd.includes(path.basename(file)) ? ['--conditions=workerd'] : []), path.join(ROOT, file)];
    const p = spawn(process.execPath, args, {
      cwd: path.dirname(path.join(ROOT, file)),
      env: { ...process.env, NODE_PATH: path.join(job.main, 'tests', 'node_modules'), QUIZ_TESTS_PKG: path.join(job.main, 'tests', 'package.json'),
        YZ_MAIN: job.main, YZ_PORTS: JSON.stringify(job.ports || {}), YZ_ALLOW_HOST: LIVE_READ[file] || '' },
    });
    const limit = file === SLOW ? 15 : 3;
    const timer = setTimeout(() => { timedOut = true; p.kill(); }, limit * 60000);
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    p.on('error', (e) => { out += '\n' + e.message; });
    p.on('close', (code) => {
      clearTimeout(timer);
      const bad = out.split(/\r?\n/).filter((l) => /^\s*(✗|❌|not ok)/.test(l)).map((l) => l.trim());
      const ok = code === 0 && !bad.length && !timedOut;
      const log = path.join(job.dir, file.replace(/[\\/]/g, '_') + '.txt');
      fs.writeFileSync(log, out);
      let why = [];
      if (!ok) {
        const lines = out.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        why = bad.length ? bad : lines.filter((l) => /Error|שגיאה|חסומה/.test(l) && !/^at /.test(l)).slice(0, 3);
        if (timedOut) why = [`לא הסתיימה תוך ${limit} דקות`, ...why];
        else if (!why.length) why = [`יצאה עם קוד ${code}`, ...lines.slice(-2)];
      }
      resolve({ file, ok, sec: (Date.now() - t) / 1000, why: why.map((l) => l.slice(0, 220)), log });
    });
  });
}

// ── בתוך emulators:exec: הקבצים של האמולטור הזה, אחד אחרי השני, על מסד ריק ──
if (process.env.YZ_JOB && process.argv[2] === '--inside') {
  const job = JSON.parse(fs.readFileSync(process.env.YZ_JOB, 'utf8'));
  // בקשה ראשונה אחרי בדיקה שיצאה עם חיבורים פתוחים (rules516) מתבטלת ב-499 - מנסים שוב
  const clear = async () => {
    let last = '';
    for (let i = 0; i < 10; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${job.firestore}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
        if (r.ok) return '';
        last = String(r.status);
      } catch (e) { last = e.message; }
      await new Promise((r) => setTimeout(r, 300));
    }
    return last;
  };
  for (const f of job.files) {
    const err = await clear();
    const r = err ? { file: f, ok: false, sec: 0, why: ['לא רצה - ניקוי האמולטור נכשל: ' + err], log: '' } : await runOne(f, job);
    console.log(MARK + JSON.stringify(r));
  }
  process.exit(0);
}

// ── מה מריצים ──
const flags = process.argv.slice(2), quick = flags.includes('--quick'), only = flags.filter((a) => !a.startsWith('--'));
const unknown = flags.filter((a) => a.startsWith('--') && a !== '--quick');
if (unknown.length) { console.error('לא מכיר: ' + unknown.join(' ') + ' (יש רק --quick)'); process.exit(2); }

const list = (dir, re) => fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)).filter((f) => re.test(f)).sort().map((f) => dir + '/' + f) : [];
let files = [...list('tests', /\.(test\.m?js|emu\.mjs)$/), ...list('worker/test', /\.test\.mjs$/), ...list('tests/quiz', /\.mjs$/)];
if (only.length) files = files.filter((f) => only.some((o) => f.includes(o)));
const skipped = quick ? files.filter((f) => f === SLOW) : [];
files = files.filter((f) => !skipped.includes(f));
if (!files.length) { console.error('לא נמצאו בדיקות'); process.exit(2); }

let main = ROOT;
if (!fs.existsSync(path.join(ROOT, 'tests', 'node_modules')) || !fs.existsSync(path.join(ROOT, 'worker', 'node_modules'))) {
  main = path.dirname(path.resolve(ROOT, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim()));
}
for (const d of ['tests', 'worker']) if (!fs.existsSync(path.join(main, d, 'node_modules'))) { console.error(`חסרות חבילות: cd ${d} && npm install`); process.exit(2); }

const pkg = fs.readFileSync(path.join(HERE, 'package.json'), 'utf8');
const workerd = [...pkg.matchAll(/--conditions=workerd ([\w.-]+)/g)].map((m) => m[1]);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yz-tests-'));
const base = { main, workerd, dir };

const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const needsEmu = (f) => /rules-unit-testing|QUIZ_TESTS_PKG|FIRESTORE_EMULATOR_HOST/.test(src(f));
const emu = files.filter(needsEmu), plain = files.filter((f) => !needsEmu(f));
const storage = emu.filter((f) => /firebase\/storage/.test(src(f)));
const rest = emu.filter((f) => !storage.includes(f));
const groups = [
  { files: rest.filter((f) => f === SLOW) },
  { files: rest.filter((f) => f !== SLOW && !f.startsWith('tests/quiz/')) },
  { files: rest.filter((f) => f.startsWith('tests/quiz/')) },
  { files: storage, storage: true },
].filter((g) => g.files.length);

const results = [], done = (r) => {
  results.push(r);
  console.log(`${String(results.length).padStart(3)}/${files.length} ${r.ok ? '✓' : '✗'} ${r.file} (${r.sec.toFixed(1)} שנ')`);
};

async function runPlain() {
  let i = 0;
  const lane = async () => { while (i < plain.length) done(await runOne(plain[i++], base)); };
  await Promise.all([lane(), lane(), lane()]);
}

// פורט פנוי שאינו אחד הקבועים (אחרת ההפניה הייתה חלה על עצמה)
const taken = new Set([8080, 8094, 9199]);
const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer().on('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => { if (taken.has(port)) return resolve(freePort()); taken.add(port); resolve(port); }); });
});

function envWithJava() {
  const env = { ...process.env }, key = Object.keys(env).find((k) => k.toLowerCase() === 'path') || 'PATH';
  const works = () => { try { execFileSync('java', ['-version'], { env, stdio: 'ignore' }); return true; } catch { return false; } };
  if (works()) return env;
  for (const h of [env.JAVA_HOME, 'C:/Program Files/Android/Android Studio/jbr', '/Applications/Android Studio.app/Contents/jbr/Contents/Home'].filter(Boolean)) {
    if (!fs.existsSync(path.join(h, 'bin'))) continue;
    env[key] = path.join(h, 'bin') + path.delimiter + process.env[key];
    if (works()) return env;
  }
  return null;
}

async function runGroup(g, n, env) {
  const gdir = path.join(dir, 'emu' + n);
  fs.mkdirSync(gdir);
  const [fsPort, ws, hub, logging, stPort] = await Promise.all([1, 2, 3, 4, 5].map(freePort));
  const emulators = { firestore: { port: fsPort, websocketPort: ws }, hub: { port: hub }, logging: { port: logging }, ui: { enabled: false } };
  const config = { emulators };
  if (g.storage) {
    emulators.storage = { port: stPort };
    config.storage = { rules: 'storage.rules' };
    fs.copyFileSync(path.join(ROOT, 'storage.rules'), path.join(gdir, 'storage.rules'));
  }
  fs.writeFileSync(path.join(gdir, 'firebase.json'), JSON.stringify(config));
  const jobFile = path.join(gdir, 'job.json');
  fs.writeFileSync(jobFile, JSON.stringify({ ...base, files: g.files, firestore: fsPort, ports: { 8080: fsPort, 8094: fsPort, 9199: stPort } }));
  const cli = path.join(main, 'tests', 'node_modules', 'firebase-tools', 'lib', 'bin', 'firebase.js');
  const got = new Set();
  let log = '', buf = '';
  await new Promise((resolve) => {
    const p = spawn(process.execPath, [cli, 'emulators:exec', '--only', g.storage ? 'storage,firestore' : 'firestore', '--project', PROJECT, `node "${SELF}" --inside`],
      { cwd: gdir, env: { ...env, YZ_JOB: jobFile } });
    p.stdout.on('data', (d) => {
      log += d; buf += d;
      const lines = buf.split(/\r?\n/); buf = lines.pop();
      for (const l of lines) if (l.startsWith(MARK)) { const r = JSON.parse(l.slice(MARK.length)); got.add(r.file); done(r); }
    });
    p.stderr.on('data', (d) => { log += d; });
    p.on('error', (e) => { log += e.message; });
    p.on('close', resolve);
  });
  // קובץ שלא חזרה עליו תשובה הוא כשל, לא שתיקה
  const missing = g.files.filter((f) => !got.has(f));
  if (missing.length) {
    const file = path.join(dir, 'emulator' + n + '.txt');
    fs.writeFileSync(file, log);
    const why = log.split(/\r?\n/).filter((l) => /Error|taken|Could not/i.test(l)).slice(0, 2).map((l) => l.replace(/\x1b\[[0-9;]*m/g, '').trim().slice(0, 220));
    missing.forEach((f) => done({ file: f, ok: false, sec: 0, why: ['לא רצה - האמולטור לא עלה או נפל', ...why], log: file }));
  }
}

const t0 = Date.now();
console.log(`מריץ ${files.length} קבצי בדיקה…\n`);
const env = groups.length ? envWithJava() : null;
if (groups.length && !env) groups.forEach((g) => g.files.forEach((f) => done({ file: f, ok: false, sec: 0, why: ['לא רצה - צריך Java (מגיע עם Android Studio)'], log: '' })));
await Promise.all([runPlain(), ...(env ? groups.map((g, n) => runGroup(g, n, env)) : [])]);

const failed = results.filter((r) => !r.ok).sort((a, b) => a.file.localeCompare(b.file));
const time = Math.round((Date.now() - t0) / 1000);
console.log('\n' + '═'.repeat(50));
if (failed.length) {
  console.log(`✗ נכשלו ${failed.length} מתוך ${results.length} קבצים (${time} שנ'):`);
  for (const r of failed) {
    console.log('\n✗ ' + r.file);
    r.why.slice(0, 6).forEach((l) => console.log('    ' + l));
    if (r.why.length > 6) console.log(`    … ועוד ${r.why.length - 6}`);
    if (r.log) console.log('    הפלט המלא: ' + r.log);
  }
} else {
  console.log(`✓ הכול עבר: ${results.length} קבצים (${time} שנ')`);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
if (skipped.length) console.log(`\nלא רצו (--quick): ${skipped.join(', ')}`);
process.exitCode = failed.length ? 1 : 0;
