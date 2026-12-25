// ── §612 — "הבקשה שלך בבדיקה": כניסה בלי תלות במייל ───────────────────────────────────────
// בהרשמה (fan-register.html) הטלפון מייצר מפתח סודי אקראי (32 בתים), שומר אותו אצלו
// (localStorage `yz_reg`), ושומר ברשומת החבר רק את ה-SHA-256 שלו (`regTicketHash`).
// בכל פתיחה של welcome.html, כל עוד אין התחברות, הדף שואל כאן מה מצב הבקשה:
//   pending  → כרטיס "הבקשה שלך בבדיקה" במקום ההרשמה וההתחברות.
//   approved → custom token, בדיוק כמו /mint-member-token, ונכנסים לבד. בלי קוד ובלי מייל.
//   rejected → כרטיס עם פנייה לצוות.
// 🔑 **המפתח הוא הוכחת-זהות של המכשיר שנרשם**, כמו סשן. מי שאין לו את המפתח לא יכול
// לגזור אותו מה-hash, וה-hash לבדו (גם אם נחשף) לא מכניס.
// ⚠️ שתילת hash ברשומה של אחר בלתי אפשרית מהטופס: ה-create הציבורי יוצר רק רשומה חדשה
// (pending) - מי ששותל hash ברשומה שהוא עצמו יצר מקבל כניסה לרשומה של עצמו, אחרי שאישרנו אותה.
// ⚠️ מונה הקצב בזיכרון (memQuota) ולא ב-KV: הבדיקה רצה בכל פתיחת אפליקציה של כל ממתין,
// ותקרת הכתיבות החינמית של KV היא 1,000 ביום (§611).
import { getGoogleAccessToken, mintFirebaseCustomToken } from './jwt.js';
import { firestoreGetDoc, firestorePatch, firestoreCreateDoc } from './firestore.js';
import { loginMethodOf } from './regmethod.js';
import { alertAdmins } from './bizfix.js';   // §735
import { noteMemberToken } from './stucklogin.js';   // §769

const MEMBER_ID_RE = /^[A-Za-z0-9]{20}$/;
const TICKET_RE = /^[A-Za-z0-9_-]{40,64}$/;

export async function sha256Hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// השוואה בזמן קבוע (שני hash-ים באורך 64)
function sameHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

// §1035 - מפתח שני לאותה רשומה, רק ל"צריך לתקן": מי שהוכיח זהות עם Google / Apple בטלפון אחר מקבל מפתח משלו
// (mintFixTicket). regTicketHash לא נדרס - הטלפון שנרשם ממנו ממשיך לעבוד.
async function ticketOk(f, ticket) {
  const h = await sha256Hex(ticket);
  return (!!f.regTicketHash && sameHex(f.regTicketHash, h)) || (!!f.fixTicketHash && sameHex(f.fixTicketHash, h));
}
export const inFix = (f) => !!f && f.status === 'rejected' && f.retryAllowed === true;
// ⚠️ רק אחרי הוכחת זהות מול הספק (index.js → pendingReply). המפתח מכניס לבד אחרי האישור, בדיוק כמו המפתח מההרשמה.
export async function mintFixTicket(env, accessToken, row) {
  const b = crypto.getRandomValues(new Uint8Array(32));
  const ticket = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await firestorePatch(env, accessToken, `members/${row.id}`, { fixTicketHash: await sha256Hex(ticket), fixTicketAt: new Date() });
  return { memberId: row.id, ticket, firstName: typeof row.fields.firstName === 'string' ? row.fields.firstName.slice(0, 40) : '' };
}

export async function handleRegStatus({ memberId, ticket, v } = {}, env) {
  if (typeof memberId !== 'string' || !MEMBER_ID_RE.test(memberId)) return { error: 'invalid' };
  if (typeof ticket !== 'string' || !TICKET_RE.test(ticket)) return { error: 'invalid' };

  const accessToken = await getGoogleAccessToken(env);
  const m = await firestoreGetDoc(env, accessToken, `members/${memberId}`);
  // הרשומה לא קיימת: נמחקה, או שהכתיבה עוד לא הגיעה. הלקוח מנקה רק על 'gone'.
  if (!m) return { status: 'gone' };
  const f = m.fields || {};
  if (!(await ticketOk(f, ticket))) return { error: 'invalid' };

  const firstName = typeof f.firstName === 'string' ? f.firstName.slice(0, 40) : '';
  if (f.status === 'approved') {
    const customToken = await mintFirebaseCustomToken(env, {
      uid: memberId,
      claims: { role: 'member', isBusinessOwner: f.isBusinessOwner === true },
    });
    await noteMemberToken(env, memberId, 'regTicket', accessToken);   // §769
    // §668 — method: איך הוא נכנס בפעם הבאה (welcome זוכר ומסמן בחלון הכניסה)
    return { status: 'approved', customToken, firstName, method: loginMethodOf(f) };
  }
  // §628 - דחייה עם הזדמנות שנייה: הכרטיס מציג טופס תיקון (handleRegRetry למטה)
  // ⚠️ רק לדף שמכיר את המצב (v>=2). דף ישן מהמטמון מקבל 'rejected' - לא מצב שהוא לא יודע לצייר.
  // §635 - הודעה של רמי למה לא עבר (רשות), מוצגת מעל טופס התיקון
  // §735 - askedAt: מתי ביקשנו (rejectedAt); replies: מה הוא כבר כתב לנו (3 האחרונות) - כדי שיראה שזה הגיע
  // §1035 - isSub/sport: איזה טופס תיקון להציג (מנוי בוחר דרך אימות, לא-מנוי - תמונה ופרופיל)
  if (inFix(f) && Number(v) >= 2) return { status: 'retry', isSub: f.isSubscriber === true, sport: fixSport(f), firstName, note: typeof f.retryNote === 'string' ? f.retryNote.slice(0, 400) : '',
    askedAt: f.rejectedAt || null, replies: (Array.isArray(f.fixReplies) ? f.fixReplies : []).filter((r) => r && typeof r.text === 'string').slice(-3).map((r) => ({ text: r.text.slice(0, 1000), at: r.at || null })) };
  if (f.status === 'rejected') return { status: 'rejected', firstName };
  return { status: 'pending', firstName };
}

// ══ §628 — "האימות לא עבר": הזדמנות שנייה, רק למי שרמי בחר ══════════════════════════════════
// מרכז הניהול דוחה עם retryAllowed:true (או false = דחייה סופית). /reg-status מחזיר אז 'retry'
// והכרטיס ב-welcome.html מציג טופס: תמונה ביציע שרואים בה אותך + קישור לפרופיל - **שניהם חובה**.
// התמונה עולה קודם דרך /upload-member-proof (כמו בהרשמה) - כאן מגיעה רק הכתובת שלה.
// 🔑 אותה הוכחת-מכשיר של §612 (ticketOk). פעם אחת בלבד: retryAllowed נסגר.
// §1035 - זה המסלול של לא-מנוי (ושל דף ישן מהמטמון). מנוי שולח route → handleRouteRetry.
const PROOF_URL_PREFIX = 'https://firebasestorage.googleapis.com/v0/b/';
const PROFILE_HOSTS = { instagram: /^(www\.)?instagram\.com$/, facebook: /^(www\.|m\.)?facebook\.com$/ };

// §735 - רמי: "תן לו אופציה לכתוב לי… להגיב גם בכתב". אוהד ב"צריך לתקן" (rejected + retryAllowed) כותב תגובה בלי
// לשלוח תמונה (למשל "אין לי אינסטגרם"). אותה הוכחת-מכשיר (ticket). לא משנה סטטוס ולא סוגר את retryAllowed. התראה לרמי.
export async function handleRegReply({ memberId, ticket, text } = {}, env) {
  if (typeof memberId !== 'string' || !MEMBER_ID_RE.test(memberId)) return { error: 'invalid' };
  if (typeof ticket !== 'string' || !TICKET_RE.test(ticket)) return { error: 'invalid' };
  const t = cleanText(text);
  if (!t) return { error: 'empty' };
  const accessToken = await getGoogleAccessToken(env);
  const m = await firestoreGetDoc(env, accessToken, `members/${memberId}`);
  if (!m) return { error: 'gone' };
  const f = m.fields || {};
  if (!(await ticketOk(f, ticket))) return { error: 'invalid' };
  const name = [f.firstName, f.lastName].filter((x) => typeof x === 'string' && x).join(' ') || 'אוהד';
  const phone = typeof f.phone === 'string' ? f.phone : '';
  // §766 - מאושר שהכניסה שלו נתקעה ("הכניסה מתעכבת" - בד"כ VPN / חוסם שחוסם את Google). הכרטיס כותב דרכנו,
  // כי מהמכשיר הזה כתיבה ישירה ל-helpRequests לא תגיע. נוחת בפניות העזרה (source loginFail, errCode authTimeout).
  if (f.status === 'approved') {
    const now = new Date();
    await firestoreCreateDoc(env, accessToken, 'helpRequests', {
      name: name.slice(0, 80), contact: (phone || (typeof f.email === 'string' ? f.email : '')).slice(0, 120) || 'לא ידוע',
      message: t, source: 'loginFail', device: 'mobile', errCode: 'authTimeout', lastField: null,
      path: '/welcome.html', sessionId: null, memberId, status: 'new', createdAt: now,
    });
    await alertAdmins(env, accessToken, {
      title: `🆘 ${name} מאושר ולא מצליח להיכנס`,
      line: t.slice(0, 120),
      rows: [['מה קרה', 'כרטיס "אושרתם" - הכניסה נתקעה (בד"כ VPN / חוסם פרסומות)'], ['מה כתב', t], ['שם', name], ['טלפון', phone], ['מזהה חבר', memberId]],
    });
    return { ok: true, at: now.toISOString() };
  }
  if (f.status !== 'rejected' || f.retryAllowed !== true) return { error: 'not_allowed' };
  const now = new Date();
  await firestorePatch(env, accessToken, `members/${memberId}`, replyFields(f, t, now));
  await alertReply(env, accessToken, { id: memberId, fields: f }, t, false);
  return { ok: true, at: now.toISOString() };
}

// §1035 - התמונה: רק קובץ שהועלה ל-members/proofs/<אותו מזהה>_… (זה מה ש-/upload-member-proof מחזיר)
function proofUrlOk(photoUrl, memberId) {
  try {
    const path = decodeURIComponent((new URL(String(photoUrl || '')).pathname.split('/o/')[1] || ''));
    return String(photoUrl).startsWith(PROOF_URL_PREFIX) && String(photoUrl).length <= 2000 && path.startsWith(`members/proofs/${memberId}_`);
  } catch (e) { return false; }
}
const fixSport = (f) => f.verifiedSport === 'basketball' || (!f.verifiedSport && f.fanSport === 'basketball') ? 'basketball' : 'football';
// אותו כלל כמו subNumberOk ב-fan-register.html: ספרות בלבד, לא ספרה חוזרת ולא רצף
function subNumberOk(n) {
  if (!/^\d{3,20}$/.test(n) || /^(\d)\1*$/.test(n)) return false;
  const d = [...n].slice(1).map((c, i) => +c - +n[i]);
  return !(d.every((x) => x === 1) || d.every((x) => x === -1));
}
// ══ §1035 - מנוי ב"צריך לתקן" בוחר אחת מארבע הדרכים שבהרשמה (עד כאן גם הוא נדרש לתמונה ופרופיל) ═══
// אותם שדות ואותו verifyTrust כמו fan-register.html (ROUTES). שדה של דרך אחרת מתאפס, כמו בהרשמה; מה שהיה קודם
// נשמר ב-fixPrev ומוצג לרמי ליד החדש. השער נשמר בכל דרך (רמי, 24.12) ומתעדכן רק בפרטי המושב.
export const FIX_ROUTES = { seatDetails: 'medium', passScreenshot: 'high', subNumber: 'medium', purchaseEmail: 'high' };
const FIX_GATES = { football: ['1', '2', '7', '8', '11', '13'], basketball: Array.from({ length: 12 }, (_, i) => String(i + 1)) };
function routeFields(route, b, f, memberId) {
  const out = { verifyMethod: route, verifyTrust: FIX_ROUTES[route], photoProofUrl: '', subscriberNumber: null, seatArea: null, seatBlock: null, seatRow: null, seatNumber: null };
  const s = (k) => (typeof b[k] === 'string' ? b[k].trim() : '');
  if (route === 'passScreenshot' || route === 'purchaseEmail') {
    if (!proofUrlOk(b.photoUrl, memberId)) return { error: 'bad_photo' };
    out.photoProofUrl = String(b.photoUrl);
  } else if (route === 'subNumber') {
    if (!subNumberOk(s('number'))) return { error: 'bad_number' };
    out.subscriberNumber = s('number');
  } else {
    const sport = fixSport(f), foot = sport === 'football';
    const need = foot ? ['area', 'block', 'row', 'seat'] : ['row', 'seat'];
    if (need.some((k) => !s(k) || s(k).length > 20) || !FIX_GATES[sport].includes(s('section'))) return { error: 'bad_seat' };
    if (!foot && !['upper', 'lower'].includes(s('tier'))) return { error: 'bad_seat' };
    Object.assign(out, { verifiedSport: sport, subscriberSection: s('section'), subscriberTier: foot ? null : s('tier'),
      seatArea: foot ? s('area') : null, seatBlock: foot ? s('block') : null, seatRow: s('row'), seatNumber: s('seat') });
  }
  return { out };
}
const PREV_KEYS = ['verifyMethod', 'subscriberNumber', 'subscriberSection', 'subscriberTier', 'seatArea', 'seatBlock', 'seatRow', 'seatNumber'];

async function handleRouteRetry(body, env) {
  const { memberId, ticket, route } = body;
  const accessToken = await getGoogleAccessToken(env);
  const m = await firestoreGetDoc(env, accessToken, `members/${memberId}`);
  if (!m) return { error: 'gone' };
  const f = m.fields || {};
  if (!(await ticketOk(f, ticket))) return { error: 'invalid' };
  if (!inFix(f)) return { error: 'not_allowed' };
  if (f.isSubscriber !== true) return { error: 'bad_route' };
  const r = routeFields(route, body, f, memberId);
  if (r.error) return r;
  await firestorePatch(env, accessToken, `members/${memberId}`, {
    status: 'pending', retryAllowed: false, fixedAt: new Date(),
    fixPrevPhotoUrl: f.photoProofUrl || '', fixPrevProfile: '',
    fixPrev: Object.fromEntries(PREV_KEYS.map((k) => [k, f[k] == null ? null : f[k]])),
    ...r.out, ...replyFields(f, body.text),
  });
  await alertReply(env, accessToken, m, body.text, true);
  return { ok: true, status: 'pending' };
}

// מה שהאוהד כתב: מצטרף ל-fixReplies (עד 20). טקסט ריק = בלי שינוי.
const cleanText = (t) => (typeof t === 'string' ? t.trim().slice(0, 1000) : '');
function replyFields(f, text, now = new Date()) {
  const t = cleanText(text);
  if (!t) return {};
  const prev = Array.isArray(f.fixReplies) ? f.fixReplies.filter((r) => r && typeof r.text === 'string').map((r) => ({ text: r.text, at: new Date(r.at) })) : [];
  return { fixReplies: prev.concat([{ text: t, at: now }]).slice(-20), fixReplyAt: now };
}
async function alertReply(env, accessToken, m, text, withFix) {
  const t = cleanText(text), f = m.fields || {};
  if (!t) return;
  const name = [f.firstName, f.lastName].filter((x) => typeof x === 'string' && x).join(' ') || 'אוהד';
  await alertAdmins(env, accessToken, {
    title: `💬 ${name} הגיב על "האימות לא עבר"`,
    line: t.slice(0, 120),
    rows: [['מה קרה', withFix ? 'אוהד ב"צריך לתקן" שלח תיקון וגם כתב' : 'אוהד ב"צריך לתקן" כתב תגובה'], ['מה כתב', t], ['שם', name], ['טלפון', typeof f.phone === 'string' ? f.phone : ''], ['מזהה חבר', m.id || '']],
  });
}

export async function handleRegRetry(body = {}, env) {
  const { memberId, ticket, photoUrl, net, profileUrl, route, text } = body || {};
  if (typeof memberId !== 'string' || !MEMBER_ID_RE.test(memberId)) return { error: 'invalid' };
  if (typeof ticket !== 'string' || !TICKET_RE.test(ticket)) return { error: 'invalid' };
  if (route != null) return Object.hasOwn(FIX_ROUTES, route) ? handleRouteRetry(body, env) : { error: 'bad_route' };   // §1035
  if (!proofUrlOk(photoUrl, memberId)) return { error: 'bad_photo' };
  // הפרופיל: קישור מלא לאינסטגרם או לפייסבוק, לא קישור-שיתוף (§628 - 64/76 לא נפתחו)
  if (net !== 'instagram' && net !== 'facebook') return { error: 'bad_profile' };
  let pr;
  try { pr = new URL(String(profileUrl || '')); } catch (e) { return { error: 'bad_profile' }; }
  if (pr.protocol !== 'https:' || !PROFILE_HOSTS[net].test(pr.hostname) || pr.pathname.length < 3 || /^\/share\//.test(pr.pathname) || String(profileUrl).length > 300) return { error: 'bad_profile' };

  const accessToken = await getGoogleAccessToken(env);
  const m = await firestoreGetDoc(env, accessToken, `members/${memberId}`);
  if (!m) return { error: 'gone' };
  const f = m.fields || {};
  if (!(await ticketOk(f, ticket))) return { error: 'invalid' };
  if (f.status !== 'rejected' || f.retryAllowed !== true) return { error: 'not_allowed' };

  await firestorePatch(env, accessToken, `members/${memberId}`, {
    status: 'pending',
    retryAllowed: false,
    fixedAt: new Date(),
    fixPrevPhotoUrl: f.photoProofUrl || '',
    fixPrevProfile: f.instagramUrl || f.facebookUrl || f.profileRaw || '',
    photoProofUrl: String(photoUrl),
    instagramUrl: net === 'instagram' ? pr.toString() : '',
    facebookUrl: net === 'facebook' ? pr.toString() : '',
    profileRaw: String(profileUrl).slice(0, 300),
    profileSource: 'retry',
    ...replyFields(f, text),   // §1035
  });
  await alertReply(env, accessToken, m, text, true);
  return { ok: true, status: 'pending' };
}

// ══ §757 - טוקן פוש על רשומה ממתינה: הפוש "ההרשמה אושרה" צריך לדעת לאן לשלוח ═══════════════════
// עד כאן הטוקן מההרשמה נשמר רק במכשיר (registerAndStash) ונכתב לרשומה בכניסה הראשונה (flushPushStash
// ב-home.html) - כלומר **אחרי** האישור. ברגע האישור לא היה לאן לשלוח, והפוש של התבנית `login` יצא
// noToken. כאן הוא נכתב מיד, באותה הוכחת-מכשיר של §612 (ticket ↔ regTicketHash).
// 🔑 אותו מבנה בדיוק כמו flushPushStash: מפתח = מזהה-התקנה, { token, platform, updatedAt }. הכניסה
//   הראשונה תכתוב את אותו מפתח שוב - בלי כפילות.
// ⚠️ לא לרשומה שנדחתה (אין מה לבשר לה), ולא יותר מ-5 התקנות לרשומה (בלם ספאם על אותו מפתח).
const INSTALL_RE = /^[A-Za-z0-9]{4,40}$/;
const FCM_TOKEN_RE = /^[A-Za-z0-9:_-]{20,4096}$/;
const MAX_INSTALLS = 5;
export async function handleRegPush({ memberId, ticket, installId, token, platform } = {}, env) {
  if (typeof memberId !== 'string' || !MEMBER_ID_RE.test(memberId)) return { error: 'invalid' };
  if (typeof ticket !== 'string' || !TICKET_RE.test(ticket)) return { error: 'invalid' };
  if (typeof installId !== 'string' || !INSTALL_RE.test(installId)) return { error: 'invalid' };
  if (typeof token !== 'string' || !FCM_TOKEN_RE.test(token)) return { error: 'invalid' };
  const plat = platform === 'ios' || platform === 'android' ? platform : 'unknown';

  const accessToken = await getGoogleAccessToken(env);
  const m = await firestoreGetDoc(env, accessToken, `members/${memberId}`);
  if (!m) return { status: 'gone' };
  const f = m.fields || {};
  if (!(await ticketOk(f, ticket))) return { error: 'invalid' };
  if (f.status === 'rejected') return { ok: false, reason: 'rejected' };

  const tokens = (f.nativePushTokens && typeof f.nativePushTokens === 'object') ? { ...f.nativePushTokens } : {};
  if (!tokens[installId] && Object.keys(tokens).length >= MAX_INSTALLS) return { ok: false, reason: 'too_many' };
  tokens[installId] = { token, platform: plat, updatedAt: new Date().toISOString() };
  await firestorePatch(env, accessToken, `members/${memberId}`, { nativePushTokens: tokens });
  return { ok: true };
}
