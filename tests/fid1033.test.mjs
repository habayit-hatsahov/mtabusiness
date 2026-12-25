// §1033 - אייפון 1.0.4 נרשם לפושים עם Firebase Installation ID (FID) במקום טוקן FCM.
// בודק את הקוד האמיתי: בחירת השדה בוורקר, ניקוי מזהה מת, והרישום השקט ב-home.html.
import { readFileSync } from 'fs';
import vm from 'vm';
import { fcmTarget, sendFcmToMember } from '../worker/src/fcm.js';

let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const FID = 'dQw4w9WgXcQ_aB-12345xy', OLD = FID + ':APA91b' + 'x'.repeat(134);
console.log('── השרת ──');
check('FID → fid בלבד', JSON.stringify(fcmTarget(FID)) === JSON.stringify({ fid: FID }), fcmTarget(FID));
check('טוקן ישן (מתחיל באותו מזהה) → token בלבד', JSON.stringify(fcmTarget(OLD)) === JSON.stringify({ token: OLD }));
const sent = [];
globalThis.fetch = async (u, o) => {
  const m = JSON.parse(o.body).message; sent.push(m);
  if (m.fid === 'c'.repeat(22)) return new Response('{"error":{"status":"NOT_FOUND","details":[{"errorCode":"UNREGISTERED"}]}}', { status: 404 });
  if (m.fid === 'e'.repeat(22)) return new Response('oops', { status: 500 });
  return new Response('{}');
};
const r = await sendFcmToMember({ FIREBASE_PROJECT_ID: 'p' }, 't', { a: { token: FID }, b: { token: OLD }, dead: { token: 'c'.repeat(22) }, tmp: { token: 'e'.repeat(22) } }, { title: 'א', body: 'ב', data: { link: '/x' } });
check('אותו חבר, שני סוגים: שניהם נשלחים', r.sent === 2 && sent[0].fid === FID && !('token' in sent[0]) && sent[1].token === OLD && !('fid' in sent[1]), sent);
check('מזהה מת נמחק, תקלה זמנית לא', r.deadKeys.join() === 'dead', r.deadKeys);
const re = read('worker/src/regstatus.js').match(/const FCM_TOKEN_RE = (\/.+\/);/)[1];
check('/reg-push מקבל FID', vm.runInNewContext(re).test(FID));

console.log('── האתר: רישום מיד בפתיחה הראשונה אחרי העדכון ──');
const home = read('home.html');
const card = home.slice(home.indexOf('(async function maybeShowPushCard'), home.indexOf("    try { if (localStorage.getItem(PUSH_CARD_KEY)) return; } catch (e) {}")) + '  } catch (e) { errs.push(String(e)); }\n})()';
async function open(ua, store, ok = true) {
  let n = 0; const errs = [];
  const ctx = { document: { getElementById: () => ({}) }, auth: { currentUser: { uid: 'u1' } }, navigator: { userAgent: ua }, console: { warn() {} }, Date, errs,
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    window: { YZNativePush: { available: () => true, permissionState: async () => 'granted' }, enableNativePush: async () => { n++; return { ok }; } } };
  await vm.runInNewContext(card, ctx);
  if (errs.length) throw new Error(errs[0]);
  return n;
}
const now = String(Date.now());
const s = { yz_push_synced_u1: now };
check('גרסה ישנה, נרשם השבוע → לא נרשם שוב', await open('YZPush/1 YZExtras/1', s) === 0);
check('1.0.4 בפעם הראשונה → נרשם מיד', await open('YZPush/1 YZExtras/1 YZFid/1', s) === 1);
check('1.0.4 בפעם השנייה → לא', await open('YZPush/1 YZExtras/1 YZFid/1', s) === 0);
const f = { yz_push_synced_u1: now };
await open('YZFid/1', f, false);
check('השמירה נכשלה → מנסה שוב בפתיחה הבאה', await open('YZFid/1', f) === 1);
const en = home.slice(home.indexOf('window.enableNativePush = async'), home.indexOf('// המפנה.'));
async function save(feel) {
  let w; const ctx = { auth: { currentUser: { uid: 'u1' } }, db: {}, doc: () => 0, updateDoc: async (_, v) => { w = v; }, console, Date,
    window: { YZFeel: feel, YZNativePush: { available: () => true, register: async () => ({ ok: true, token: FID, platform: 'ios', installId: 'i1' }) } } };
  vm.runInNewContext(en, ctx); await ctx.window.enableNativePush(); return w['nativePushTokens.i1'];
}
check('הרישום לא מוחק את סימון המספר על האייקון', (await save({ on: true })).badge === true);
check('בגרסה בלי מספר - בלי סימון', !('badge' in await save(undefined)));

console.log('── האפליקציה: כל החלקים יחד ──');
const swift = read('app/ios/App/App/AppDelegate.swift'), plist = read('app/ios/App/App/Info.plist');
const flag = (k) => (plist.match(new RegExp('<key>' + k + '</key>\\s*<(true|false)/>')) || [])[1];
check('FID דולק, רישום אוטומטי כבוי', flag('FirebaseMessagingInstallationIdEnabled') === 'true' && flag('FirebaseMessagingAutoInitEnabled') === 'false');
check('register + delegate, בלי token()', /messaging\(\)\.register \{/.test(swift) && /didReceiveRegistration installationId: String\?/.test(swift) && /delegate = self/.test(swift) && !/messaging\(\)\.token/.test(swift));
check('YZFid/1 רק באייפון', (() => { const c = JSON.parse(read('app/capacitor.config.json')); return /YZFid\/1/.test(c.ios.appendUserAgent) && !/YZFid/.test(c.android.appendUserAgent); })());
check('Firebase 12.19 ומעלה', /minimumVersion = 12\.(19|[2-9]\d)\./.test(read('app/ios/App/App.xcodeproj/project.pbxproj')));
console.log(`\n${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
