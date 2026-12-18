// Yellow League (§923, רמי 19.12): תמונה לאוהד (ליד השם בטבלאות) ולליגת חברים (העיגול שלה).
//   ylPhotos/{id}        הבייטים (base64) + מי העלה. אין כלל בחוקים = סגור לכולם, רק הוורקר.
//   leagues.members[uid].photo  התמונה שלי בליגה אחת: מזהה, או '' = אותיות. אין שדה = התמונה הכללית.
//   gameProfiles.photo   המזהה של התמונה של האוהד (עותק ב-quizProfiles, לטבלאות החידון). leagues.photo - של הליגה.
// id אקראי שאי אפשר לנחש, והוא מתחלף בכל העלאה. התמונה מוגשת רק לפיו (GET /pred/img?i=).
// תמונה שהוסרה: המסמך נמחק, ולכן גם שורה ישנה בטבלה שפורסמה חוזרת לאותיות של השם.
import { PredError, requirePlayer } from './leagues.mjs';
import { sniff } from '../quiz/images.mjs';

export const PHOTO_MAX = 60 * 1024, BANNER_MAX = 100 * 1024, STRIKES = 2; // אחרי 2 תמונות שהמנהל הסיר אי אפשר להעלות שוב
const bad = (code, msg) => { throw new PredError(code, msg); };
export const isPhotoId = (v) => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v);
const okLeague = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v) ? v : bad('bad_request', 'בקשה לא תקינה'));
const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

function decode(data, max = PHOTO_MAX) { // תמונת הליגה היא רקע הבאנר, ולכן גדולה יותר
  if (typeof data !== 'string' || data.length > max * 1.4) bad('bad_photo', 'התמונה גדולה מדי');
  let u8; try { u8 = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)); } catch { bad('bad_photo', 'הקובץ הזה לא נקרא כתמונה'); }
  const type = sniff(u8);
  if (!type || u8.length > max) bad('bad_photo', 'הקובץ הזה לא נקרא כתמונה');
  return type;
}

// התמונה שמופיעה ליד האוהד בליגה: שלו בליגה הזאת, ואם לא בחר - הכללית
export const photoIn = (member, general) => (typeof member?.photo === 'string' ? member.photo : general) || null;

// §923 סבב 2 (רמי): תמונה אחרת בכל ליגה. data = תמונה, null = בלי תמונה בליגה הזאת (אותיות), general = חזרה לתמונה הכללית
async function setMine(store, uid, lid, { data, general }, now) {
  const type = data == null ? null : decode(data), id = type ? newId() : null;
  return store.tx(async (t) => {
    const l = await t.get(`leagues/${lid}`); if (!l?.data.memberUids.includes(uid)) bad('not_member', 'הליגה הזאת כבר לא ברשימה שלך');
    const { photo: was, ...m } = l.data.members[uid];
    if (id) t.set(`ylPhotos/${id}`, { uid, leagueId: lid, member: true, type, b64: data, at: new Date(now).toISOString() });
    t.set(l.path, { members: { ...l.data.members, [uid]: general && !id ? m : { ...m, photo: id || '' } } }, { merge: true });
    if (was) t.del(`ylPhotos/${was}`);
    return { photo: id };
  });
}

// data = base64, או null להסרה. leagueId = הרקע של הליגה (כל חבר בה, רמי 19.12), עם mine = התמונה שלי בליגה הזאת, בלי = התמונה הכללית שלי
export async function setPhoto(store, uid, { data, leagueId, mine, general }, now) {
  const { settings, profile } = await requirePlayer(store, uid);
  if (data != null && (profile.photoStrikes || 0) >= STRIKES) bad('photo_off', 'אי אפשר להעלות תמונה מהחשבון הזה. לשאלות: "כתבו לנו"');
  if (mine) return setMine(store, uid, okLeague(leagueId), { data, general: general === true }, now);
  const type = data == null ? null : decode(data, leagueId ? BANNER_MAX : PHOTO_MAX), id = type ? newId() : null, lid = leagueId ? okLeague(leagueId) : null;
  const old = await store.tx(async (t) => {
    const home = await t.get(lid ? `leagues/${lid}` : `gameProfiles/${uid}`), q = lid ? null : await t.get(`quizProfiles/${uid}`);
    if (lid && !home?.data.memberUids.includes(uid)) bad('not_member', 'הליגה הזאת כבר לא ברשימה שלך');
    const was = home.data.photo || null;
    if (id) t.set(`ylPhotos/${id}`, { uid, leagueId: lid, type, b64: data, at: new Date(now).toISOString() });
    t.set(home.path, { photo: id }, { merge: true });
    if (q) t.set(q.path, { photo: id }, { merge: true });
    if (was) t.del(`ylPhotos/${was}`);
    return was;
  });
  if (!lid) await paintRows(store, uid, profile, settings, id, old).catch((e) => console.error('photo rows', e)); // התמונה כבר נשמרה; הטבלאות מתעדכנות גם בפרסום הבא
  return { photo: id };
}

/* הטבלאות שכבר פורסמו: התמונה מופיעה ליד השם מיד, ולא רק אחרי המשחק הבא.
   בטבלאות הניחוש אין מזהה, ולכן השורה נמצאת לפי התמונה הקודמת, או לפי המקום, הניקוד והשם יחד (כמו forgetPlayer) */
async function paintRows(store, uid, profile, settings, id, old) {
  const sid = settings.seasonId, qsid = (await store.get('settings/quiz'))?.data?.seasonId;
  const [me, scores, tables, ...quiz] = await Promise.all([store.get(`predMe/${sid}_${uid}`), store.queryAll('predScores', [['uid', 'EQUAL', uid]]), store.queryAll('predStandings', [['seasonId', 'EQUAL', sid]]),
    ...(qsid ? ['quizStandings', 'quizRoundTables', 'quizContestTables'].map((c) => store.queryAll(c, [['seasonId', 'EQUAL', qsid]])) : [])]);
  const byMatch = Object.fromEntries(scores.map((s) => [s.data.matchId, s.data])), m = me?.data;
  const mine = (d) => {
    const at = (d.top || []).map((r, i) => i), p = old ? at.filter((i) => d.top[i].photo === old) : [];
    if (p.length === 1) return p[0];
    const s = d.matchId ? byMatch[d.matchId] : d.periodId ? m?.periods?.[d.periodId] : m;
    const hit = s?.pos ? at.filter((i) => d.top[i].pos === s.pos && d.top[i].total === s.total && d.top[i].nickname === profile.nickname && !d.top[i].photo) : [];
    return hit.length === 1 ? hit[0] : -1; // שני אוהדים עם אותו שם, מקום וניקוד: לא מנחשים
  };
  const isQ = (p) => p.startsWith('quiz'), find = (p, d) => (isQ(p) ? (d.top || []).findIndex((r) => r.uid === uid) : mine(d));
  for (const { path, data } of [...tables, ...quiz.flat()]) if (find(path, data) >= 0) await store.tx(async (t) => {
    const c = await t.get(path), i = c ? find(path, c.data) : -1; if (i < 0) return;
    t.set(path, { top: c.data.top.map((r, x) => { if (x !== i) return r; const { photo: _p, ...rest } = r; return id ? { ...rest, photo: id } : rest; }) }, { merge: true });
  });
}

/* ───── הגשה: GET /pred/img?i=<id> ───── */
export async function servePhoto(store, id, { load } = {}) {
  const no = (status) => ({ status, cache: 'no-store' });
  if (!isPhotoId(id)) return no(400);
  const d = load ? await load(id) : (await store.get(`ylPhotos/${id}`))?.data;
  if (!d?.b64) return no(404);
  const bytes = Uint8Array.from(atob(d.b64), (c) => c.charCodeAt(0));
  return { status: 200, bytes, type: sniff(bytes) || 'image/jpeg', cache: 'public, max-age=21600' };
}

/* ───── מנהל: הסרה אחרי דיווח ───── */
export async function dropPhoto(store, by, { reportId }, now) {
  if (typeof reportId !== 'string' || !/^p_[0-9a-f]{32}$/.test(reportId)) bad('no_report', 'הדיווח לא נמצא');
  return store.tx(async (t) => {
    const r = await t.get(`predReports/${reportId}`); if (!r) bad('no_report', 'הדיווח לא נמצא');
    const id = r.data.photo, p = await t.get(`ylPhotos/${id}`), own = p?.data.uid || r.data.uids[0];
    const g = own ? await t.get(`gameProfiles/${own}`) : null, q = own ? await t.get(`quizProfiles/${own}`) : null, l = r.data.leagueId ? await t.get(`leagues/${r.data.leagueId}`) : null;
    if (g) t.set(g.path, { ...(g.data.photo === id ? { photo: null } : {}), ...(r.data.state === 'reset' ? {} : { photoStrikes: (g.data.photoStrikes || 0) + 1 }) }, { merge: true });
    if (q?.data.photo === id) t.set(q.path, { photo: null }, { merge: true });
    if (l?.data.photo === id) t.set(l.path, { photo: null }, { merge: true });
    if (l && own && l.data.members?.[own]?.photo === id) { const { photo: _x, ...m } = l.data.members[own]; t.set(l.path, { members: { ...l.data.members, [own]: m } }, { merge: true }); }
    if (p) t.del(p.path);
    t.set(r.path, { state: 'reset', doneAt: now, by }, { merge: true });
    t.set(`predAudit/settings_photo_drop_${Date.parse(now)}_${crypto.randomUUID().slice(0, 4)}`, { action: 'photo_drop', by, at: now, matchId: 'settings', before: null, after: { name: r.data.name }, reason: null });
    return { ok: true };
  });
}

// מחיקת חשבון: כל מה שהאוהד העלה, גם תמונה של ליגה
export async function purgePhotos(store, uid) {
  const rows = await store.queryAll('ylPhotos', [['uid', 'EQUAL', uid]]);
  await store.commitAll(rows.map((r) => ({ path: r.path, delete: true })));
  return rows.length;
}
