// ליגות חברים - פתיחה, קוד, הצטרפות, הסרה ועזיבה. רק מכאן: החוקים סוגרים כתיבה מהמכשיר.
// כל פעולה היא טרנזקציה אחת, כדי ששני אוהדים שמצטרפים באותו רגע לא יעברו את התקרה או ידרסו זה את זה.
import { nicknameProblem, normalizeNickname, answeredCount, questionCount } from '../client/pred-client.mjs';
import { loadSettings, publishedMatches } from './season.mjs';
import { loadBlocked, safeName, nameKey, reportName, forgetPlayer } from './names.mjs';
import { setPhoto, purgePhotos, photoIn } from './photos.mjs';
import { insideList } from './inside.mjs';
import { forgetInPacks } from './rounds.mjs'; // §1047
import { guessOf } from '../engine/pipeline.mjs';
import { GUESS_FRIENDS_FROM } from '../engine/scoring.mjs';

export const MAX_MEMBERS = 50, MAX_LEAGUES = 10;            // החלטה 28
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // בלי 0/O, 1/I/L
export const CODE_LEN = 6;

export class PredError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (code, msg) => { throw new PredError(code, msg); };

export function newCode(rand = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  let s = '';
  // דחיית ערכים מעל הכפולה האחרונה - כל תו באותה הסתברות
  while (s.length < CODE_LEN) for (const b of rand(16)) if (b < 248 && s.length < CODE_LEN) s += CODE_ALPHABET[b % 31];
  return s;
}
export function cleanCode(raw) {
  const c = String(raw || '').toUpperCase().replace(/[\s-]/g, '');
  if (c.length !== CODE_LEN || [...c].some((x) => !CODE_ALPHABET.includes(x))) bad('bad_code', 'הקוד צריך להיות 6 תווים');
  return c;
}
export function cleanLeagueName(raw) {
  const n = String(raw || '').replace(/\s+/g, ' ').trim();
  if (n.length < 2 || n.length > 30) bad('bad_name', 'שם הליגה: בין 2 ל-30 תווים');
  if (/[<>\u0000-\u001f​-‏‪-‮⁦-⁩]/.test(n)) bad('bad_name', 'יש בשם תווים שאי אפשר להשתמש בהם');
  // אותו מסנן מילים של השם בטבלאות (הוא מוגבל ל-20 תווים, לכן בחלונות)
  const flat = normalizeNickname(n).replace(/_/g, '');
  for (let i = 0; i === 0 || i < flat.length; i += 8) { const part = flat.slice(i, i + 18); if (part.length >= 2 && nicknameProblem(part) === 'השם הזה לא אפשרי') bad('bad_name', 'השם הזה לא אפשרי'); }
  return n;
}

// שם שהמנהל איפס לא חוזר, גם לא כשם של ליגה
async function freeLeagueName(store, raw) {
  const n = cleanLeagueName(raw), blocked = await loadBlocked(store);
  if (blocked.has(nameKey(n))) bad('bad_name', 'השם הזה לא אפשרי');
  return { n, blocked };
}

/* ───────── מי רשאי ───────── */
export async function requirePlayer(store, uid, { joined = true } = {}) {
  const docs = await store.getMany([`members/${uid}`, `gameProfiles/${uid}`, 'settings/predictions', `predTesters/${uid}`]);
  const s = docs.get('settings/predictions')?.data;
  if (!s || s.enabled !== true) bad('closed', 'הניחוש הצהוב סגור כרגע');
  if (s.testersOnly && !docs.get(`predTesters/${uid}`)) bad('closed', 'הניחוש הצהוב ייפתח בקרוב');
  const m = docs.get(`members/${uid}`)?.data;
  if (!m || m.status !== 'approved') bad('not_approved', 'רק חברים מאושרים יכולים לשחק');
  const profile = docs.get(`gameProfiles/${uid}`)?.data || null;
  if (joined && !profile) bad('not_joined', 'קודם מצטרפים לניחוש הצהוב');
  if (profile?.disqualified) bad('disqualified', 'החשבון לא משתתף בניחוש הצהוב');
  return { settings: s, profile };
}

/* ───────── קישור בדיקה ─────────
   מי שנכנס ממנו ויש לו חשבון מאושר נוסף לבד לרשימת הבודקים. הקוד מתחיל ב-0, תו שלא קיים בקודי ליגות, ולכן עובר
   באותו קישור (/go?league=) בלי להתבלבל איתם. המסמך predSecrets/testerLink סגור לכולם בחוקים (אין כלל) - רק הוורקר. */
export const TESTER_LINK = 'predSecrets/testerLink', TESTER_LINK_MAX = 20;
export const newTesterCode = () => '0' + newCode().slice(1);
export async function testerJoin(store, uid, { code }, now) {
  const c = String(code || '').toUpperCase(), gone = () => bad('link_off', 'קישור הבדיקה כבר לא פעיל');
  if (!/^0[A-Z2-9]{5}$/.test(c)) gone();
  return store.tx(async (t) => {
    const s = (await t.get('settings/predictions'))?.data, m = (await t.get(`members/${uid}`))?.data;
    const mine = await t.get(`predTesters/${uid}`), l = (await t.get(TESTER_LINK))?.data;
    if (!s?.testersOnly || mine) return { tester: true }; // פתוח לכולם, או שכבר ברשימה
    if (!l || l.code !== c) gone();
    if (!m || m.status !== 'approved') bad('not_approved', 'צריך חשבון מאושר כדי להיכנס לבדיקה');
    if ((l.blocked || []).includes(uid)) gone();
    if (l.used >= l.max) bad('link_full', 'כל המקומות בבדיקה כבר תפוסים');
    t.set(TESTER_LINK, { used: l.used + 1 }, { merge: true });
    t.set(`predTesters/${uid}`, { at: new Date(now).toISOString(), by: 'link' });
    return { tester: true, fresh: true };
  });
}

/* ───────── פעולות האוהד ───────── */
// reqId: הטלפון שולח אותו פעם אחת לכל לחיצה. אותה בקשה שנשלחה פעמיים (רשת איטית, כתובת גיבוי) לא פותחת שתי ליגות
export async function createLeague(store, uid, { name, reqId }, now, code = newCode) {
  const { n, blocked } = await freeLeagueName(store, name);
  const { settings } = await requirePlayer(store, uid);
  for (let i = 0; i < 5; i++) {
    const c = code(), id = /^[a-z0-9]{20}$/.test(reqId || '') ? reqId : crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    const r = await store.tx(async (t) => {
      const [p, inv, dup] = [await t.get(`gameProfiles/${uid}`), await t.get(`leagueInvites/${c}`), await t.get(`leagues/${id}`)];
      if (dup) return dup.data.managerUid === uid ? { leagueId: id, code: dup.data.code, name: dup.data.name } : bad('bad_request', 'בקשה לא תקינה');
      if (inv) return null; // קוד תפוס - מגרילים שוב
      const ids = p.data.leagueIds || [];
      if (ids.length >= MAX_LEAGUES) bad('too_many_leagues', `אפשר להיות בעד ${MAX_LEAGUES} ליגות`);
      const at = new Date(now).toISOString();
      t.set(`leagues/${id}`, { name: n, seasonId: settings.seasonId, clubId: 'mta', managerUid: uid, code: c, createdAt: at, memberUids: [uid], members: { [uid]: { name: safeName(p.data.nickname, blocked), joinedAt: at } } });
      t.set(`leagueInvites/${c}`, { leagueId: id, blocked: [], createdAt: at });
      t.set(`gameProfiles/${uid}`, { leagueIds: [...ids, id] }, { merge: true });
      return { leagueId: id, code: c, name: n };
    });
    if (r) return r;
  }
  throw new Error('לא נמצא קוד פנוי');
}

/* §940 מי הזמין. לכל חבר קוד משלו, באותו מבנה כמו קוד הליגה, ולכן כל הקישורים (go.html, האפליקציה, הקלדה ידנית) עובדים בלי שינוי.
   leagueInvites/<קוד אישי> = { leagueId, by }. leagueInvites/<קוד הליגה> = { blocked, codes: {חבר: הקוד שלו}, joinedBy: {חבר: מי הזמין} }.
   נשמר שם ולא במסמך הליגה, כי את הליגה כל החברים קוראים - ומי הזמין מוצג רק למנהל הליגה ובמרכז הניהול. */
async function findInvite(get, c) {
  const inv = await get(`leagueInvites/${c}`), lg = inv && await get(`leagues/${inv.data.leagueId}`);
  if (!lg) return null;
  const main = inv.data.by ? await get(`leagueInvites/${lg.data.code}`) : inv, by = inv.data.by || null;
  if (by && (main?.data.blocked || []).includes(by)) return null; // מי שהמנהל הסיר - גם הקישור שלו כבר לא מכניס
  return { lg, main: main?.data || {}, by };
}
export async function myInvite(store, uid, { leagueId }, now) {
  await requirePlayer(store, uid);
  for (let i = 0; i < 5; i++) {
    const c = newCode(), r = await store.tx(async (t) => {
      const lg = await t.get(`leagues/${okId(leagueId)}`);
      if (!lg || !lg.data.memberUids.includes(uid)) bad('not_member', 'הליגה הזאת כבר לא ברשימה שלך');
      const main = (await t.get(`leagueInvites/${lg.data.code}`))?.data || {}, mine = main.codes?.[uid];
      if (mine) return mine;
      if (await t.get(`leagueInvites/${c}`)) return null; // תפוס - מגרילים שוב
      t.set(`leagueInvites/${c}`, { leagueId, by: uid, createdAt: new Date(now).toISOString() });
      t.set(`leagueInvites/${lg.data.code}`, { leagueId, codes: { ...main.codes, [uid]: c } }, { merge: true });
      return c;
    });
    if (r) return { code: r };
  }
  throw new Error('לא נמצא קוד פנוי');
}
// רק למנהל הליגה: מי הזמין כל חבר
export async function inviters(store, uid, { leagueId }) {
  const l = (await store.get(`leagues/${okId(leagueId)}`))?.data;
  if (!l || l.managerUid !== uid) bad('not_manager', 'רק מנהל הליגה רואה מי הזמין');
  const by = (await store.get(`leagueInvites/${l.code}`))?.data.joinedBy || {}, out = {};
  for (const u of l.memberUids) if (by[u]) out[u] = { uid: by[u], name: l.members[by[u]]?.name || '' };
  return { by: out };
}
// מחיקת חשבון: הקודים האישיים נמחקים, והשם לא נשאר רשום כמי שהזמין
async function purgeInvites(store, uid) {
  for (const d of await store.queryAll('leagueInvites', [['by', 'EQUAL', uid]])) await store.tx(async (t) => {
    const lg = await t.get(`leagues/${d.data.leagueId}`), main = lg && await t.get(`leagueInvites/${lg.data.code}`);
    if (main) t.set(`leagueInvites/${lg.data.code}`, { codes: without(main.data.codes, (k) => k === uid), joinedBy: without(main.data.joinedBy, (k, v) => k === uid || v === uid) }, { merge: true });
    t.del(`leagueInvites/${d.id}`);
  });
}
const without = (o, cut) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => !cut(k, v)));
const delInvites = (t, l, main) => { for (const c of Object.values(main?.data.codes || {})) t.del(`leagueInvites/${c}`); t.del(`leagueInvites/${l.code}`); };

// לפני ההצטרפות: שם הליגה, מי הזמין וכמה חברים. מותר גם למי שעוד לא בניחוש הצהוב (המסך מציג הזמנה לפני ההרשמה)
export async function peekLeague(store, uid, { code }) {
  const c = cleanCode(code);
  await requirePlayer(store, uid, { joined: false });
  const f = await findInvite(store.get, c);
  if (!f) bad('no_league', 'לא מצאנו קבוצה עם הקוד הזה');
  const l = f.lg.data;
  return { name: l.name, manager: l.members[l.managerUid]?.name || '', count: l.memberUids.length, max: MAX_MEMBERS, member: l.memberUids.includes(uid), full: l.memberUids.length >= MAX_MEMBERS };
}

export async function joinLeague(store, uid, { code }, now) {
  const c = cleanCode(code);
  await requirePlayer(store, uid);
  const blocked = await loadBlocked(store);
  return store.tx(async (t) => {
    const f = await findInvite(t.get, c);
    if (!f) bad('no_league', 'לא מצאנו קבוצה עם הקוד הזה');
    const { lg, main, by } = f, l = lg.data, p = (await t.get(`gameProfiles/${uid}`)).data;
    if (l.memberUids.includes(uid)) return { leagueId: lg.id, name: l.name, already: true };
    if ((main.blocked || []).includes(uid)) bad('blocked', 'מנהל הקבוצה הסיר אותך, אי אפשר להצטרף שוב');
    if (l.memberUids.length >= MAX_MEMBERS) bad('full', `הקבוצה מלאה (${MAX_MEMBERS} חברים)`);
    const ids = p.leagueIds || [];
    if (ids.length >= MAX_LEAGUES) bad('too_many_leagues', `אפשר להיות בעד ${MAX_LEAGUES} ליגות`);
    t.set(`leagues/${lg.id}`, { memberUids: [...l.memberUids, uid], members: { ...l.members, [uid]: { name: safeName(p.nickname, blocked), joinedAt: new Date(now).toISOString() } } }, { merge: true });
    t.set(`gameProfiles/${uid}`, { leagueIds: [...ids, lg.id] }, { merge: true });
    if (by && by !== uid) t.set(`leagueInvites/${l.code}`, { joinedBy: { ...main.joinedBy, [uid]: by } }, { merge: true }); // §940
    return { leagueId: lg.id, name: l.name, already: false };
  });
}

// עזיבה או הסרה. מנהל שעזב: הניהול לוותיק ביותר. קבוצה ריקה נמחקת יחד עם הקוד.
async function dropMember(t, leagueId, uid, { block = false } = {}) {
  const lg = await t.get(`leagues/${leagueId}`);
  const prof = await t.get(`gameProfiles/${uid}`);
  if (!lg || !lg.data.memberUids.includes(uid)) bad('not_member', 'לא נמצא בקבוצה');
  const l = lg.data, inv = await t.get(`leagueInvites/${l.code}`);
  const left = l.memberUids.filter((u) => u !== uid);
  if (prof) t.set(`gameProfiles/${uid}`, { leagueIds: (prof.data.leagueIds || []).filter((x) => x !== leagueId) }, { merge: true });
  if (l.members[uid]?.photo) t.del(`ylPhotos/${l.members[uid].photo}`); // §923
  if (!left.length) { t.del(`leagues/${leagueId}`); delInvites(t, l, inv); if (l.photo) t.del(`ylPhotos/${l.photo}`); return { deleted: true }; }
  const members = { ...l.members }; delete members[uid];
  const managerUid = l.managerUid !== uid ? l.managerUid
    : [...left].sort((a, b) => Date.parse(members[a]?.joinedAt) - Date.parse(members[b]?.joinedAt) || (a < b ? -1 : 1))[0];
  t.set(`leagues/${leagueId}`, { memberUids: left, members, managerUid }, { merge: true });
  if (inv && (block || inv.data.joinedBy?.[uid])) t.set(`leagueInvites/${l.code}`, { ...(block ? { blocked: [...new Set([...(inv.data.blocked || []), uid])].slice(-200) } : {}), joinedBy: without(inv.data.joinedBy, (k) => k === uid) }, { merge: true });
  return { deleted: false, managerUid };
}
export const leaveLeague = (store, uid, { leagueId }) => store.tx((t) => dropMember(t, okId(leagueId), uid));

// §939 מחיקה ממרכז הניהול: הליגה, הקוד, התמונות, והליגה יורדת מהרשימה של כל חבר. הניחושים והניקוד של החברים לא משתנים.
// count = כמה חברים המנהל ראה במסך. אם הצטרף מישהו בינתיים - עוצרים ומבקשים לרענן
export async function deleteLeague(t, leagueId, count) {
  const lg = await t.get(`leagues/${okId(leagueId)}`);
  if (!lg) bad('no_league', 'הליגה כבר לא קיימת');
  const l = lg.data;
  if (l.memberUids.length !== count) bad('changed', `מספר החברים השתנה, ועכשיו יש ${l.memberUids.length}. כדאי לרענן ולבדוק שוב`);
  const inv = await t.get(`leagueInvites/${l.code}`), profs = []; for (const u of l.memberUids) profs.push(await t.get(`gameProfiles/${u}`));
  l.memberUids.forEach((u, i) => { if (profs[i]) t.set(`gameProfiles/${u}`, { leagueIds: (profs[i].data.leagueIds || []).filter((x) => x !== leagueId) }, { merge: true }); });
  for (const p of [l.photo, ...Object.values(l.members || {}).map((m) => m.photo)]) if (p) t.del(`ylPhotos/${p}`);
  t.del(`leagues/${leagueId}`); delInvites(t, l, inv);
  return { name: l.name, members: l.memberUids.length };
}

async function requireManager(t, leagueId, uid) {
  const lg = await t.get(`leagues/${okId(leagueId)}`);
  if (!lg || !lg.data.memberUids.includes(uid)) bad('not_member', 'לא נמצא בקבוצה');
  if (lg.data.managerUid !== uid) bad('not_manager', 'רק מנהל הקבוצה יכול');
  return lg.data;
}
export const removeMember = (store, uid, { leagueId, memberUid }) => store.tx(async (t) => {
  const l = await requireManager(t, leagueId, uid);
  if (memberUid === uid) bad('use_leave', 'כדי לצאת משתמשים ב"לעזוב"');
  if (!l.memberUids.includes(okId(memberUid))) return { already: true }; // כבר הוסר (בקשה כפולה) או עזב
  return dropMember(t, leagueId, memberUid, { block: true });
});
export const renameLeague = async (store, uid, { leagueId, name }) => {
  const { n } = await freeLeagueName(store, name);
  return store.tx(async (t) => { await requireManager(t, leagueId, uid); t.set(`leagues/${leagueId}`, { name: n }, { merge: true }); return { name: n }; });
};
// האוהד שינה את השם בטבלאות → מתעדכן גם ברשימות החברים
export async function syncName(store, uid) {
  const p = (await store.get(`gameProfiles/${uid}`))?.data;
  if (!p) return { leagues: 0 };
  const name = safeName(p.nickname, await loadBlocked(store));
  let n = 0;
  for (const id of p.leagueIds || []) await store.tx(async (t) => {
    const l = await t.get(`leagues/${id}`);
    if (l?.data.members?.[uid] && !l.data.members[uid].own && l.data.members[uid].name !== name) { /* §905: שם משלו בליגה - לא נדרס */ t.set(`leagues/${id}`, { members: { ...l.data.members, [uid]: { ...l.data.members[uid], name } } }, { merge: true }); n++; }
  });
  // §918 (רמי): שם ראשי אחד לשני האתגרים - גם בטבלאות של חידון המכביסטים (שם נשמר עותק משלו מההרשמה)
  const quiz = await store.tx(async (t) => { const q = await t.get(`quizProfiles/${uid}`); if (!q || q.data.nickname === name) return false; t.set(q.path, { nickname: name }, { merge: true }); return true; });
  return { leagues: n, quiz, ...(name !== p.nickname ? { blocked: true } : {}) };
}
const okId = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v) ? v : bad('bad_request', 'בקשה לא תקינה'));

// מי שכבר לא בליגה - המטרה הושגה. קורה כשאותה בקשה נשלחה פעמיים
const leaveOnce = (store, uid, b) => leaveLeague(store, uid, b).catch((e) => { if (e.code === 'not_member') return { already: true }; throw e; });
// §901 (רמי): ליגת חברים לשני המשחקים - הניקוד של חידון המכביסטים בעונה לכל חבר בליגה (רק לחברי הליגה)
// §922 (רמי): pred = הניקוד המלא של הניחוש בעונה (בעשיריות) - מי שמצטרף נכנס עם מה שכבר צבר, מיד ובלי לחכות לחישוב הבא.
// עם matchId: מי השלים את המחזור. רק מצב (none / started / done), בלי תשובות ובלי ניקוד
export async function leagueQuiz(store, uid, { leagueId, matchId }) {
  const l = (await store.get(`leagues/${okId(leagueId)}`))?.data;
  if (!l || !l.memberUids.includes(uid)) bad('not_member', 'הליגה הזאת כבר לא ברשימה שלך');
  const mid = matchId ? okId(matchId) : null, set = await store.getMany(['settings/quiz', 'settings/predictions']);
  const sid = set.get('settings/quiz')?.data?.seasonId, ps = set.get('settings/predictions')?.data?.seasonId;
  // §928 (רמי): הנקודות במחזור האחרון שפורסם בכל אתגר (lp / lq), כדי להראות כמה מקומות כל חבר עלה או ירד. last.all = המאוחר מביניהם
  const [pm, qm] = await Promise.all([ps ? publishedMatches(store, ps) : [], sid ? store.query('quizzes', [['seasonId', 'EQUAL', sid], ['status', 'EQUAL', 'published']], { limit: 300 }) : []]);
  const newest = (a) => a.reduce((x, m) => (!x || Date.parse(m.kickoff) > Date.parse(x.kickoff) ? m : x), null), lp = newest(pm.map((m) => ({ id: m.id, kickoff: m.kickoff }))), lq = newest(qm.map(({ data: q }) => ({ id: q.matchId, kickoff: q.kickoff }))), all = newest([lp, lq].filter(Boolean));
  const last = { p: lp?.id || null, q: lq?.id || null, all: all?.id || null };
  const docs = await store.getMany(l.memberUids.flatMap((u) => [...(lp ? [`predScores/${lp.id}_${u}`] : []), ...(lq ? [`quizResults/${lq.id}_${u}`] : []), `quizProfiles/${u}`, ...(sid ? [`quizMe/${sid}_${u}`] : []), ...(ps ? [`predMe/${ps}_${u}`, `gameProfiles/${u}`] : []), ...(mid ? [`predictions/${mid}_${u}`, `quizAttempts/${mid}_${u}`] : [])]).concat(mid ? [`predMatches/${mid}`] : []));
  // §927 (רמי: "לא אכפת לי שיעתיקו"): מה כל חבר ניחש, גם לפני הנעילה. התוצאה (או הכיוון) והכובשים בלבד. בחידון אין תשובות לפני הפרסום
  const open = Date.parse(docs.get(`predMatches/${mid}`)?.data.openedAt) >= GUESS_FRIENDS_FROM;
  const said = (u) => { const d = docs.get(`predictions/${mid}_${u}`)?.data; return open && d && guessOf(d) && !docs.get(`gameProfiles/${u}`)?.data?.disqualified ? { guess: { g: guessOf(d), s: Array.isArray(d.scorers) ? d.scorers : [] } } : {}; };
  const now = (u) => { const n = answeredCount(docs.get(`predictions/${mid}_${u}`)?.data || {}, docs.get(`predMatches/${mid}`)?.data), a = docs.get(`quizAttempts/${mid}_${u}`)?.data; return { p: n >= questionCount(docs.get(`predMatches/${mid}`)?.data) ? 'done' : n ? 'started' : 'none', q: !a ? 'none' : a.done || a.idx >= (a.order?.length || 5) ? 'done' : 'started' }; };
  const rows = {};
  for (const u of l.memberUids) { const p = docs.get(`quizProfiles/${u}`)?.data, me = docs.get(`quizMe/${sid}_${u}`)?.data, pic = photoIn(l.members[u], docs.get(`gameProfiles/${u}`)?.data?.photo); rows[u] = { ...(pic ? { photo: pic } : {}), joined: !!p && p.disqualified !== true, total: me?.total || 0, played: me?.played || 0, pred: docs.get(`gameProfiles/${u}`)?.data?.disqualified ? 0 : docs.get(`predMe/${ps}_${u}`)?.data?.total || 0,
    lp: docs.get(`gameProfiles/${u}`)?.data?.disqualified ? 0 : docs.get(`predScores/${last.p}_${u}`)?.data.total || 0, lq: docs.get(`quizResults/${last.q}_${u}`)?.data.points || 0, ...(mid ? { now: now(u), ...said(u) } : {}) }; }
  return { rows, last };
}
// §923 (רמי): הטבלה של הליגה לפי מחזור. רק מה שכבר פורסם: הניקוד של הניחוש (בעשיריות) ושל החידון במשחק אחד, לכל חבר.
// בלי matchId - המחזור האחרון. null = לא השתתף. p / q ברשימה = האתגר הזה פורסם במחזור הזה
export async function leagueRound(store, uid, { leagueId, matchId }) {
  const l = (await store.get(`leagues/${okId(leagueId)}`))?.data;
  if (!l || !l.memberUids.includes(uid)) bad('not_member', 'הליגה הזאת כבר לא ברשימה שלך');
  const set = await store.getMany(['settings/quiz', 'settings/predictions']), sid = set.get('settings/quiz')?.data?.seasonId, ps = set.get('settings/predictions')?.data?.seasonId;
  const [pm, qz] = await Promise.all([ps ? publishedMatches(store, ps) : [], sid ? store.query('quizzes', [['seasonId', 'EQUAL', sid], ['status', 'EQUAL', 'published']], { limit: 300 }) : []]);
  const by = {};
  for (const m of pm) by[m.id] = { id: m.id, opponent: m.opponent, kickoff: m.kickoff, p: true, q: false };
  for (const { data: q } of qz) by[q.matchId] = { ...(by[q.matchId] || { id: q.matchId, opponent: q.opponent, kickoff: q.kickoff, p: false }), q: true };
  const rounds = Object.values(by).sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff)), cur = matchId ? rounds.find((r) => r.id === okId(matchId)) : rounds[0];
  if (!cur) return { rounds, id: null, rows: {} };
  const docs = await store.getMany(l.memberUids.flatMap((u) => [`gameProfiles/${u}`, `quizProfiles/${u}`, ...(cur.p ? [`predScores/${cur.id}_${u}`, `predictions/${cur.id}_${u}`] : []), ...(cur.q ? [`quizResults/${cur.id}_${u}`] : [])])), off = (p) => docs.get(p)?.data.disqualified === true;
  return { rounds, id: cur.id, rows: Object.fromEntries(l.memberUids.map((u) => [u, { p: off(`gameProfiles/${u}`) ? null : docs.get(`predScores/${cur.id}_${u}`)?.data.total ?? null, q: off(`quizProfiles/${u}`) ? null : docs.get(`quizResults/${cur.id}_${u}`)?.data.points ?? null,
    ...(cur.p && !off(`gameProfiles/${u}`) && guessOf(docs.get(`predictions/${cur.id}_${u}`)?.data) ? { g: guessOf(docs.get(`predictions/${cur.id}_${u}`).data) } : {}) }])) };
}
// §905 (רמי): שם אחר בכל ליגה. name ריק = חזרה לשם הרגיל. own=true - syncName לא דורס
export async function leagueNick(store, uid, { leagueId, name }) {
  const id = okId(leagueId), blocked = await loadBlocked(store), raw = String(name ?? '').trim();
  let n, own = !!raw;
  if (own) { const p = nicknameProblem(raw); if (p) bad('bad_name', p); n = raw; if (safeName(n, blocked) !== n) bad('bad_name', 'השם הזה לא אפשרי'); }
  else n = safeName((await store.get(`gameProfiles/${uid}`))?.data?.nickname, blocked);
  return store.tx(async (t) => {
    const l = await t.get(`leagues/${id}`);
    if (!l || !l.data.members?.[uid]) bad('not_member', 'הליגה הזאת כבר לא ברשימה שלך');
    if (own && Object.entries(l.data.members).some(([u, m]) => u !== uid && nameKey(m.name) === nameKey(n))) bad('taken', 'יש כבר בליגה חבר עם השם הזה');
    const { own: _o, ...m } = l.data.members[uid];
    t.set(l.path, { members: { ...l.data.members, [uid]: { ...m, name: n, ...(own ? { own: true } : {}) } } }, { merge: true });
    return { name: n, own };
  });
}
const USER_ACTIONS = { inside: insideList, roundTable: leagueRound, photo: setPhoto, myName: leagueNick, quizTable: leagueQuiz, create: createLeague, peek: peekLeague, join: joinLeague, leave: leaveOnce, remove: removeMember, myInvite, inviters, rename: renameLeague, syncName, testerJoin, report: reportName };
export async function leagueAction(store, uid, body, now) {
  const fn = Object.hasOwn(USER_ACTIONS, body.action) ? USER_ACTIONS[body.action] : bad('bad_request', 'פעולה לא מוכרת');
  if (body.action !== 'leave' && !(await loadSettings(store))?.enabled) bad('closed', 'הניחוש הצהוב סגור כרגע'); // מתג הכיבוי; לעזוב אפשר תמיד
  return fn(store, uid, body, now);
}

/* ───────── מחיקת חשבון ───────── מחובר ל-/delete-account באינטגרציה */
export async function purgePlayer(store, uid) {
  const p = (await store.get(`gameProfiles/${uid}`))?.data;
  await forgetPlayer(store, uid, p); // קודם השם יורד מהטבלאות שפורסמו: אחרי שהניקוד נמחק אי אפשר לזהות את השורה
  for (const id of p?.leagueIds || []) await leaveLeague(store, uid, { leagueId: id }).catch((e) => { if (e.code !== 'not_member') throw e; });
  await purgeInvites(store, uid); // §940
  await forgetInPacks(store, uid); // §1047 המסמכים המרוכזים של המחזורים והתזכורות
  let n = await purgePhotos(store, uid); // §923
  for (const c of ['predictions', 'predScores', 'predMe']) {
    const rows = await store.queryAll(c, [['uid', 'EQUAL', uid]]);
    await store.commitAll(rows.map((r) => ({ path: r.path, delete: true }))); n += rows.length;
  }
  await store.commit([{ path: `gameProfiles/${uid}`, delete: true }, { path: `predTesters/${uid}`, delete: true }, { path: 'ylInside/list', delete: true }]);
  return { deleted: n + 1 };
}

// ניקוי לילי לפי מצב ולא לפי אירוע: פרופיל משחק בלי רשומת חבר = החשבון נמחק (גם במחיקה ממרכז הניהול, וגם אם הניקוי המיידי נכשל).
// בלם: הרבה חסרים בבת אחת זה סימן לתקלה ולא למחיקות, ואז לא נוגעים בכלום ומדווחים.
export async function sweepDeleted(store, { max = 25 } = {}) {
  const ids = (await store.queryAll('gameProfiles')).map((d) => d.id);
  const have = await store.getMany(ids.map((u) => `members/${u}`));
  const gone = ids.filter((u) => !have.has(`members/${u}`));
  if (gone.length > max) return { checked: ids.length, gone: gone.length, purged: 0, stopped: true };
  for (const u of gone) await purgePlayer(store, u);
  return { checked: ids.length, gone: gone.length, purged: gone.length };
}
