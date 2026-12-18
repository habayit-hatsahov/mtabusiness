// הניחוש הצהוב - שמות: דיווח של אוהד על שם פוגעני, איפוס וחסימה בידי המנהל, והסרת שם מטבלאות שכבר פורסמו.
// דיווח לא משנה כלום לבד: הוא רק מגיע למרכז הניהול, והמנהל מחליט.
// אוסף predReports ומסמך predSecrets/blockedNames סגורים לכולם בחוקים (אין להם כלל) - רק הוורקר.
import { nicknameProblem, normalizeNickname } from '../client/pred-client.mjs';
import { PredError, requirePlayer, cleanCode } from './leagues.mjs';
import { withLease } from './season.mjs';
import { isPhotoId } from './photos.mjs';

export const ANON = 'אוהד', ANON_LEAGUE = 'ליגת חברים', BLOCKED = 'predSecrets/blockedNames';
const bad = (code, msg) => { throw new PredError(code, msg); };
const okId = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v) ? v : bad('bad_request', 'בקשה לא תקינה'));

// אותו שם בכתיב אחר (רווח, נקודה, אות גדולה) = אותו מפתח
export const nameKey = (raw) => normalizeNickname(raw).replace(/_/g, '') || String(raw || '').trim().toLowerCase();
export async function loadBlocked(store) { return new Set(((await store.get(BLOCKED))?.data.names || []).map((x) => x.key)); }
export const safeName = (n, blocked) => (n && !nicknameProblem(n) && !blocked.has(nameKey(n)) ? n : ANON);
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
const auditRow = (t, action, by, now, after) => t.set(`predAudit/settings_${action}_${Date.parse(now)}_${crypto.randomUUID().slice(0, 4)}`, { action, by, at: now, matchId: 'settings', before: null, after, reason: null });

/* ───────── דיווח ─────────
   שלוש דרכים: { name } מהטבלה הכללית (אין בה מזהים), { leagueId, memberUid } או { leagueId, what:'league' } בליגת חברים,
   ו-{ code, what } ממסך ההזמנה. השם נלקח מהשרת ולא ממה שנשלח, חוץ מהטבלה הכללית - ושם בודקים שהוא באמת מופיע. */
export async function reportName(store, uid, { leagueId, memberUid, code, what, name, photo }, now) {
  const { settings } = await requirePlayer(store, uid, { joined: !code });
  if (what === 'photo') return reportPhoto(store, uid, photo, now);
  const isLeague = what === 'league';
  let shown, uids, lg = null;
  if (leagueId || code) {
    const id = code ? (await store.get(`leagueInvites/${cleanCode(code)}`))?.data.leagueId : okId(leagueId);
    lg = id ? await store.get(`leagues/${id}`) : null;
    if (!lg || (!code && !lg.data.memberUids.includes(uid))) bad('not_member', 'הליגה לא נמצאה');
    const who = isLeague || code ? lg.data.managerUid : okId(memberUid);
    if (!lg.data.members[who]) bad('not_member', 'האוהד כבר לא בליגה');
    shown = isLeague ? lg.data.name : lg.data.members[who].name; uids = [who];
  } else {
    shown = String(name || '').trim();
    if (shown.length < 2 || shown.length > 20) bad('bad_request', 'בקשה לא תקינה');
    uids = (await store.query('gameProfiles', [['nickname', 'EQUAL', shown]], { limit: 50 })).map((d) => d.id);
    // האוהד כבר שינה את השם, והטבלה עוד מציגה את הישן
    if (!uids.length && !(await store.queryAll('predStandings', [['seasonId', 'EQUAL', settings.seasonId]])).some((d) => (d.data.top || []).some((r) => r.nickname === shown))) bad('no_name', 'השם הזה כבר לא בטבלה');
  }
  if (shown === (isLeague ? ANON_LEAGUE : ANON)) bad('no_name', 'השם הזה כבר אופס');
  if (uids.length === 1 && uids[0] === uid) bad('self', isLeague ? 'זו הליגה שלך. אפשר לשנות את השם בניהול הליגה' : 'זה השם שלך. אפשר לשנות אותו ב"השם שלי"');
  const key = nameKey(shown), path = `predReports/${isLeague ? 'l_' + lg.id : 'n'}_${await hash(key)}`;
  // אותו שם = דיווח אחד, עם מונה מדווחים. שם שהמנהל בדק והשאיר לא נפתח שוב
  const fresh = await store.tx(async (t) => {
    const cur = (await t.get(path))?.data;
    const add = (a = [], b) => [...new Set([...a, ...b])].slice(-200);
    if (!cur) { t.set(path, { kind: isLeague ? 'league' : 'name', name: shown, key, leagueId: lg?.id || null, uids, reporters: [uid], state: 'open', at: now }); return true; }
    const again = cur.state === 'reset'; // אופס, ואחרי ביטול החסימה חזר
    t.set(path, { uids: add(cur.uids, uids), reporters: add(cur.reporters, [uid]), ...(again ? { state: 'open', at: now } : {}) }, { merge: true });
    return again;
  });
  return { reported: true, ...(fresh ? { alert: { title: 'הניחוש הצהוב: דיווח על שם', line: `"${shown}" · ${isLeague ? 'שם של ליגת חברים' : 'שם של משתתף'}`, rows: [['השם', shown], ['סוג', isLeague ? 'ליגת חברים' : 'משתתף'], ['איפה מטפלים', 'מרכז הניהול, הניחוש הצהוב, הגדרות']] } } : {}) };
}

// §923: דיווח על תמונה. המזהה מספיק - של מי היא נלקח מהשרת. דיווח אחד לכל תמונה, עם מונה מדווחים
async function reportPhoto(store, uid, photo, now) {
  const p = isPhotoId(photo) ? (await store.get(`ylPhotos/${photo}`))?.data : null;
  if (!p) bad('no_photo', 'התמונה הזאת כבר הוסרה');
  if (p.uid === uid) bad('self', 'זו תמונה שהעלית. אפשר להחליף או להסיר אותה בעצמך');
  const lg = p.leagueId ? (await store.get(`leagues/${p.leagueId}`))?.data : null;
  const mine = !!(lg && p.member), name = (mine ? lg.members[p.uid]?.name : lg ? lg.name : (await store.get(`gameProfiles/${p.uid}`))?.data.nickname) || ANON, path = `predReports/p_${photo}`;
  const fresh = await store.tx(async (t) => {
    const cur = (await t.get(path))?.data;
    if (!cur) { t.set(path, { kind: 'photo', photo, name, key: photo, leagueId: p.leagueId || null, ...(mine ? { member: true } : {}), uids: [p.uid], reporters: [uid], state: 'open', at: now }); return true; }
    t.set(path, { reporters: [...new Set([...cur.reporters, uid])].slice(-200) }, { merge: true }); return false;
  });
  return { reported: true, ...(fresh ? { alert: { title: 'Yellow League: דיווח על תמונה', line: `"${name}" · ${lg && !mine ? 'תמונה של ליגת חברים' : 'תמונה של משתתף'}`, rows: [['של מי', name], ['סוג', lg && !mine ? 'ליגת חברים' : 'משתתף'], ['איפה מטפלים', 'מרכז הניהול, הניחוש הצהוב, הגדרות']] } } : {}) };
}

/* ───────── מרכז הניהול ───────── */
export async function nameLists(store) {
  const [open, b] = await Promise.all([store.query('predReports', [['state', 'EQUAL', 'open']], { limit: 100 }), store.get(BLOCKED)]);
  const docs = await store.getMany([...new Set([...open.flatMap((d) => d.data.uids.slice(0, 5).map((u) => `members/${u}`)), ...open.filter((d) => d.data.leagueId).map((d) => `leagues/${d.data.leagueId}`)])]);
  const full = (u) => { const m = docs.get(`members/${u}`)?.data; return m ? `${m.firstName || ''} ${m.lastName || ''}`.trim() || 'ללא שם' : 'נמחק'; };
  return {
    reports: open.map(({ id, data: d }) => ({ id, kind: d.kind, ...(d.photo ? { photo: d.photo, ...(d.member ? { member: true } : {}) } : {}), name: d.name, count: d.reporters.length, at: d.at, who: d.uids.slice(0, 5).map(full), more: Math.max(0, d.uids.length - 5), league: d.leagueId ? docs.get(`leagues/${d.leagueId}`)?.data.name || null : null })).sort((a, z) => (a.at < z.at ? 1 : -1)),
    blocked: (b?.data.names || []).map((x) => ({ key: x.key, name: x.name })).reverse(),
  };
}
const openReport = async (store, id) => { const r = await store.get(`predReports/${okId(id)}`); return r || bad('no_report', 'הדיווח לא נמצא'); };

export async function keepName(store, by, { reportId }, now) {
  const r = await openReport(store, reportId);
  await store.tx(async (t) => { t.set(r.path, { state: 'kept', doneAt: now, by }, { merge: true }); auditRow(t, 'name_keep', by, now, { name: r.data.name }); });
  return { ok: true };
}
// מחזיר את העבודה שצריך להריץ: השם יורד מהטבלאות שכבר פורסמו בלי לגעת בניקוד
export async function resetName(store, by, { reportId, uid }, now) {
  const r = reportId ? await openReport(store, reportId) : null;
  if (r?.data.kind === 'photo') bad('bad_request', 'זה דיווח על תמונה');
  const name = r ? r.data.name : (await store.get(`gameProfiles/${okId(uid)}`))?.data.nickname || bad('no_player', 'האוהד לא בליגה');
  const key = nameKey(name), isLeague = r?.data.kind === 'league';
  if (!isLeague && name === ANON) bad('no_name', 'השם הזה כבר אופס');
  const same = isLeague ? [] : (await store.queryAll('gameProfiles', [['nickname', 'EQUAL', name]])).map((d) => d.id);
  const uids = [...new Set([...same, ...(isLeague ? [] : r?.data.uids || [uid])])].slice(0, 200);
  const job = { key, at: now, by };
  await store.tx(async (t) => {
    const b = (await t.get(BLOCKED))?.data.names || [], lg = isLeague ? await t.get(`leagues/${r.data.leagueId}`) : null, ps = [];
    for (const u of uids) ps.push(await t.get(`gameProfiles/${u}`));
    if (!b.some((x) => x.key === key)) t.set(BLOCKED, { names: [...b, { key, name, at: now }].slice(-500) }, { merge: true });
    if (lg && nameKey(lg.data.name) === key) t.set(lg.path, { name: ANON_LEAGUE }, { merge: true });
    for (const p of ps) if (p && nameKey(p.data.nickname) === key) t.set(p.path, { nickname: ANON }, { merge: true });
    if (r) t.set(r.path, { state: 'reset', doneAt: now, by }, { merge: true });
    if (!isLeague) t.set(`predJobs/names_${await hash(key)}`, { type: 'names', state: 'todo', ...job });
    auditRow(t, 'name_reset', by, now, { name });
  });
  return isLeague ? null : { id: `names_${await hash(key)}`, path: `predJobs/names_${await hash(key)}`, data: { type: 'names', ...job } };
}
export async function unblockName(store, by, { key }, now) {
  await store.tx(async (t) => {
    const b = (await t.get(BLOCKED))?.data.names || [], x = b.find((n) => n.key === key);
    if (!x) return;
    t.set(BLOCKED, { names: b.filter((n) => n.key !== key) }, { merge: true }); auditRow(t, 'name_unblock', by, now, { name: x.name });
  });
  return { ok: true };
}

/* ───────── ניקוי השם ממה שכבר פורסם ───────── */
// תחת אותה חכירה של חישוב הניקוד, כדי שחישוב שרץ במקביל לא יכתוב את השם הישן בחזרה
export async function scrubName(store, seasonId, key, { now }) {
  return withLease(store, 'season', now, async () => {
    const hit = (n) => typeof n === 'string' && n !== ANON && nameKey(n) === key;
    const [tables, leagues, ids] = await Promise.all([store.queryAll('predStandings', [['seasonId', 'EQUAL', seasonId]]), store.queryAll('leagues', [['seasonId', 'EQUAL', seasonId]]), seasonMatchIds(store, seasonId)]);
    const w = [];
    for (const { path, data: d } of tables) {
      const p = {};
      if ((d.top || []).some((r) => hit(r.nickname))) p.top = d.top.map((r) => (hit(r.nickname) ? { ...r, nickname: ANON } : r));
      if (hit(d.prizeLeader?.nickname)) p.prizeLeader = { ...d.prizeLeader, nickname: ANON };
      if (Object.keys(p).length) w.push({ path, data: p, merge: true });
    }
    for (const l of leagues) {
      const us = Object.keys(l.data.members).filter((u) => hit(l.data.members[u].name));
      if (us.length) await store.tx(async (t) => { // הצטרפות באותו רגע לא תידרס
        const c = await t.get(l.path); if (!c) return;
        t.set(l.path, { members: Object.fromEntries(Object.entries(c.data.members).map(([u, m]) => [u, hit(m.name) ? { ...m, name: ANON } : m])) }, { merge: true });
      });
      for (const s of (await store.getMany(['season', ...ids].map((id) => `${l.path}/snaps/${id}`))).values()) if ((s.data.members || []).some((m) => hit(m.nickname))) w.push({ path: s.path, data: { members: s.data.members.map((m) => (hit(m.nickname) ? { ...m, nickname: ANON } : m)) }, merge: true });
    }
    await store.commitAll(w);
    return { scrubbed: w.length };
  });
}
const seasonMatchIds = async (store, seasonId) => (await store.query('predMatches', [['seasonId', 'EQUAL', seasonId]], { limit: 300 })).map((d) => d.id);

/* ───────── מחיקת חשבון ─────────
   נקרא לפני שהניקוד נמחק. בטבלאות שפורסמו אין מזהים, ולכן השורה נמצאת לפי המקום והניקוד של האוהד עצמו -
   ולא לפי השם, כדי לא למחוק "יוסי לוי" אחר. */
export async function forgetPlayer(store, uid, profile) {
  const [me, scores, mine] = await Promise.all([store.queryAll('predMe', [['uid', 'EQUAL', uid]]), store.queryAll('predScores', [['uid', 'EQUAL', uid]]), store.getMany((profile?.leagueIds || []).map((id) => `leagues/${id}`))]);
  const byMatch = Object.fromEntries(scores.map((s) => [s.data.matchId, s.data])), nick = profile?.nickname, w = [];
  for (const { data: m } of me) for (const { path, data: d } of await store.queryAll('predStandings', [['seasonId', 'EQUAL', m.seasonId]])) {
    const s = d.matchId ? byMatch[d.matchId] : d.periodId ? m.periods?.[d.periodId] : m;
    if (!s?.pos) continue;
    const at = (d.top || []).map((r, i) => i).filter((i) => d.top[i].pos === s.pos && d.top[i].total === s.total);
    const i = at.find((x) => d.top[x].nickname === nick) ?? (at.length === 1 ? at[0] : -1);
    if (i < 0) continue;
    const old = d.top[i].nickname;
    w.push({ path, data: { top: d.top.map((r, x) => (x === i ? { ...r, nickname: ANON } : r)), ...(s.pos === 1 && d.prizeLeader?.nickname === old ? { prizeLeader: { ...d.prizeLeader, nickname: ANON } } : {}) }, merge: true });
  }
  for (const l of mine.values()) {
    const ids = await seasonMatchIds(store, l.data.seasonId);
    for (const s of (await store.getMany(['season', ...ids].map((id) => `${l.path}/snaps/${id}`))).values()) if ((s.data.members || []).some((m) => m.uid === uid)) w.push({ path: s.path, data: { members: s.data.members.filter((m) => m.uid !== uid) }, merge: true });
  }
  for (const f of ['uids', 'reporters']) for (const r of await store.queryAll('predReports', [[f, 'ARRAY_CONTAINS', uid]])) {
    const left = r.data[f].filter((u) => u !== uid);
    w.push(f === 'uids' && !left.length ? { path: r.path, delete: true } : { path: r.path, data: { [f]: left }, merge: true, ifExists: true });
  }
  // דיווח שגם דיווחו עליו וגם דיווח בו: המחיקה אחרונה
  await store.commitAll([...w.filter((x) => !x.delete), ...w.filter((x) => x.delete)]);
}
