// הניחוש הצהוב - מה שמסך הניהול קורא, וההגדרות שהוא משנה. הכול דרך /pred/admin, אין קריאה ישירה מהדפדפן.
// כאן (ורק כאן) מופיעים שמות אמיתיים ומזהים: כל פעולה כבר עברה בדיקת מנהל ב-index.mjs.
import { STATUS, overdueResults, periodStandings } from '../engine/pipeline.mjs';
import { rank, seasonTotals } from '../engine/scoring.mjs';
import { loadSettings, publishedMatches, loadTotals, loadProfiles, activeOnly } from './season.mjs';
import { PredError, TESTER_LINK, TESTER_LINK_MAX, newTesterCode } from './leagues.mjs';
import { nameLists } from './names.mjs';
import { SQUAD } from './season-data.mjs';

const bad = (code, msg) => { throw new PredError(code, msg); };
const iso = (d) => new Date(d).toISOString();
const DAY = 86400000;
const auditDoc = (action, by, now, after, reason = null) => ({ path: `predAudit/settings_${action}_${Date.parse(now)}_${crypto.randomUUID().slice(0, 4)}`, data: { action, by, at: now, matchId: 'settings', before: null, after, reason } });

export const under18 = (birthDate, now) => (/^\d{4}-\d{2}-\d{2}$/.test(birthDate || '') ? +birthDate.replace(/-/g, '') + 180000 > +new Date(Date.parse(now) + 3 * 36e5).toISOString().slice(0, 10).replace(/-/g, '') : null);
export async function memberNames(store, uids) {
  const docs = await store.getMany([...new Set(uids)].map((u) => `members/${u}`));
  return Object.fromEntries([...docs.values()].map((d) => [d.id, `${d.data.firstName || ''} ${d.data.lastName || ''}`.trim() || 'ללא שם']));
}

/* ───────── קריאות ───────── */
export async function overview(store, by, _b, now, settings) {
  if (!settings?.seasonId) return { setup: true, now };
  const [season, rows, players, leagues, fails, waiting, reports, qs] = await Promise.all([
    store.get(`predSeasons/${settings.seasonId}`), store.query('predMatches', [['seasonId', 'EQUAL', settings.seasonId]], { limit: 300 }),
    store.count('gameProfiles'), store.count('leagues', [['seasonId', 'EQUAL', settings.seasonId]]),
    store.query('predJobs', [['type', 'EQUAL', 'fail']], { limit: 50 }), store.query('predJobs', [['state', 'EQUAL', 'todo'], ['type', 'IN', ['rescore', 'rebuild', 'names']]], { limit: 20 }),
    store.count('predReports', [['state', 'EQUAL', 'open']]), store.get('settings/quiz'),
  ]);
  const matches = rows.map((d) => d.data).sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff));
  const live = matches.filter((m) => [STATUS.OPEN, STATUS.LOCKED, STATUS.PENDING].includes(m.status));
  const counts = Object.fromEntries(await Promise.all(live.map(async (m) => [m.id, await store.count('predictions', [['matchId', 'EQUAL', m.id]])])));
  return {
    now, settings, quizMode: !qs?.data.seasonId ? null : !qs.data.enabled ? 'off' : qs.data.testersOnly ? 'test' : 'on', players, leagues, reports, squad: season?.data.squad || [], overdue: overdueResults(matches, now),
    matches: matches.map(({ squad, ...m }) => ({ ...m, squadSize: squad.length, predictions: counts[m.id] ?? null })),
    fails: fails.map((f) => f.data).filter((f) => Date.parse(now) - Date.parse(f.at) < DAY).map(({ step, id, count, error, at }) => ({ step, id, count, error, at })),
    waiting: waiting.map((j) => j.data.matchId || j.id),
  };
}

export async function matchDetail(store, by, { matchId }, now, settings) {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(String(matchId))) bad('bad_request', 'מזהה לא תקין');
  const docs = await store.getMany([`predMatches/${matchId}`, `predResults/${matchId}`, `predCrowd/${matchId}`, `predStandings/${settings.seasonId}_m_${matchId}`, `predJobs/results_${matchId}`]);
  const g = (p) => docs.get(p)?.data || null;
  const match = g(`predMatches/${matchId}`);
  if (!match) bad('no_match', 'המשחק לא קיים');
  const out = { now, match, result: g(`predResults/${matchId}`), crowd: g(`predCrowd/${matchId}`), predictions: await store.count('predictions', [['matchId', 'EQUAL', matchId]]), results: g(`predJobs/results_${matchId}`)?.counts || null };
  if (match.status === STATUS.PUBLISHED) {
    const s = Object.values((await loadTotals(store, [matchId]))[matchId]).map((x) => x.total);
    out.stats = { players: s.length, avg: s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length) : 0, max: s.length ? Math.max(...s) : 0 };
    out.top = (g(`predStandings/${settings.seasonId}_m_${matchId}`)?.top || []).slice(0, 10);
    if (match.correctedAt) {
      const changed = (await store.queryAll('predScores', [['matchId', 'EQUAL', matchId]])).map((d) => d.data).filter((d) => d.updated && d.scoringRun === match.scoringRun);
      const names = await memberNames(store, changed.slice(0, 30).map((d) => d.uid));
      out.changed = { count: changed.length, rows: changed.slice(0, 30).map((d) => ({ name: names[d.uid] || 'נמחק', from: d.updated.from, to: d.total })) };
    }
  }
  return out;
}

// הטבלה עם השמות האמיתיים - כדי לדעת למי למסור פרס. אותו סדר הכרעה של המנוע: נקודות, מדויקות, בסיס, ואז מי הצטרף ראשון
export async function table(store, by, { period }, now, settings) {
  const published = await publishedMatches(store, settings.seasonId);
  const totals = await loadTotals(store, published.map((m) => m.id));
  const profiles = await loadProfiles(store, Object.values(totals).flatMap((t) => Object.keys(t)));
  const by2 = Object.fromEntries(Object.entries(totals).map(([id, t]) => [id, activeOnly(t, profiles)]));
  let ranked, matches = published.length, p = null;
  if (period) {
    p = (settings.periods || []).find((x) => x.id === period) || bad('no_period', 'התקופה לא קיימת');
    const r = periodStandings([p], by2, Object.fromEntries(published.map((m) => [m.id, m.kickoff])))[0];
    ranked = r.rank; matches = r.matches.length;
  } else ranked = rank(seasonTotals(Object.keys(by2).sort().map((k) => by2[k])));
  const j = (u) => Date.parse(profiles[u].joinedAt) || Infinity;
  ranked = [...ranked].sort((a, b) => a.pos - b.pos || j(a.id) - j(b.id) || (a.id < b.id ? -1 : 1));
  const top = ranked.slice(0, 30), names = await memberNames(store, top.map((r) => r.id));
  const mem = await store.getMany(top.map((r) => `members/${r.id}`));
  // תקופה נסגרת רק כשהיא עברה וכל המשחקים שהתחילו בה פורסמו
  let closed = false, open = 0;
  if (p) {
    open = (await store.query('predMatches', [['seasonId', 'EQUAL', settings.seasonId], ['status', 'IN', [STATUS.OPEN, STATUS.LOCKED, STATUS.PENDING]]], { limit: 100 })).filter((m) => Date.parse(m.data.kickoff) >= Date.parse(p.from) && Date.parse(m.data.kickoff) < Date.parse(p.to)).length;
    closed = Date.parse(now) >= Date.parse(p.to) && !open;
  }
  return { count: ranked.length, matches, closed, open, tie: ranked.filter((r) => r.pos === 1).length > 1,
    rows: top.map((r) => ({ uid: r.id, name: names[r.id] || 'נמחק', nickname: profiles[r.id].nickname, pos: r.pos, shared: r.shared, total: r.total, exact: r.exact || 0, played: r.played, minor: under18(mem.get(`members/${r.id}`)?.data.birthDate, closed ? new Date(Date.parse(p.to) - 1).toISOString() : now) })) };
}

export async function auditLog(store) {
  const rows = (await store.recent('predAudit', 'at', 80)).map((d) => d.data);
  const who = await memberNames(store, [...rows.map((r) => r.by), ...rows.filter((r) => r.after?.uid).map((r) => r.after.uid)].filter((u) => u && u !== 'cron'));
  const ids = [...new Set(rows.map((r) => r.matchId).filter((id) => id && id !== 'settings'))];
  const ms = await store.getMany(ids.map((id) => `predMatches/${id}`));
  return { rows: rows.map((r) => ({ ...r, byName: r.by === 'cron' ? 'אוטומטי' : who[r.by] || 'מנהל', subject: r.after?.uid ? who[r.after.uid] || 'נמחק' : ms.get(`predMatches/${r.matchId}`)?.data.opponent || '' })) };
}

export async function people(store) {
  const [t, d, l, n] = await Promise.all([store.queryAll('predTesters'), store.queryAll('gameProfiles', [['disqualified', 'EQUAL', true]]), store.get(TESTER_LINK), nameLists(store)]);
  const names = await memberNames(store, [...t, ...d].map((x) => x.id));
  const row = (x) => ({ uid: x.id, name: names[x.id] || 'נמחק' });
  return { ...n, testers: t.map((x) => ({ ...row(x), link: x.data.by === 'link' })), disqualified: d.map(row), link: l ? { code: l.data.code, used: l.data.used, max: l.data.max } : null };
}

/* ───────── הקמה והגדרות ───────── */
// נוצר כבוי ובמצב בודקים. הפעלה היא פעולה נפרדת ומכוונת
// עונת בדיקה (מזהה שמתחיל ב-test): הניקוד של הבודקים נשאר בה, והעונה האמיתית מוקמת אחריה ומתחילה מאפס
export const isTestSeason = (id) => /^test/.test(id || '');
export async function setup(store, by, { seasonId = 's27', name = 'עונת 2026/27' }, now, settings) {
  if (settings?.seasonId && !(isTestSeason(settings.seasonId) && !isTestSeason(seasonId))) bad('exists', 'העונה כבר הוקמה');
  if (!/^[a-z0-9]{2,12}$/.test(seasonId)) bad('bad_request', 'מזהה עונה לא תקין');
  await store.commit([
    { path: `predSeasons/${seasonId}`, data: { id: seasonId, name, squad: SQUAD, createdAt: now } },
    { path: 'settings/predictions', data: { enabled: false, testersOnly: true, seasonId, autoOpen: true, resultsPush: false, periods: [{ id: 'm1', label: 'החודש הראשון', from: '2026-12-13T22:00:00.000Z', to: '2027-01-13T22:00:00.000Z' }] } },
    auditDoc('setup', by, now, { seasonId }),
  ]);
  return { seasonId };
}
const FLAGS = ['enabled', 'testersOnly', 'autoOpen', 'autoPush', 'resultsPush'];
export async function saveSettings(store, by, { patch = {} }, now) {
  return store.tx(async (t) => {
    const cur = (await t.get('settings/predictions')).data, p = {};
    for (const k of FLAGS) if (k in patch) { if (typeof patch[k] !== 'boolean') bad('bad_request', 'ערך לא תקין'); p[k] = patch[k]; }
    if (p.autoPush === true && cur.autoPush !== true) p.autoPushAt = now; // §1049 מועד שעבר לפני ההדלקה לא יוצא לבד
    if (p.testersOnly === false && isTestSeason(cur.seasonId)) bad('test_season', 'זו עונת בדיקה. לפני שפותחים לכולם צריך להקים את העונה האמיתית');
    if (patch.period) {
      const { id, from, to } = patch.period, i = (cur.periods || []).findIndex((x) => x.id === id);
      if (i < 0) bad('no_period', 'התקופה לא קיימת');
      if (isNaN(Date.parse(from)) || !(Date.parse(from) < Date.parse(to))) bad('bad_dates', 'תאריך הסיום חייב להיות אחרי ההתחלה');
      p.periods = cur.periods.map((x, n) => (n === i ? { ...x, from: iso(from), to: iso(to) } : x));
    }
    const keys = Object.keys(p).filter((k) => JSON.stringify(p[k]) !== JSON.stringify(cur[k]));
    if (!keys.length) return { settings: cur };
    t.set('settings/predictions', { ...cur, ...p });
    const a = auditDoc('settings', by, now, Object.fromEntries(keys.filter((k) => k !== 'autoPushAt').map((k) => [k, k === 'periods' ? p.periods.map((x) => `${x.from} - ${x.to}`).join(', ') : p[k]])));
    t.set(a.path, a.data);
    return { settings: { ...cur, ...p } };
  });
}

const POS = ['GK', 'DF', 'MF', 'FW'];
export function cleanPlayer(x) {
  const name = String(x?.name || '').replace(/\s+/g, ' ').trim();
  if (name.length < 2 || name.length > 60 || ['OG', 'NONE'].includes(name)) bad('bad_name', 'שם שחקן: בין 2 ל-60 תווים');
  if (!POS.includes(x.pos)) bad('bad_pos', 'עמדה לא תקינה');
  return { n: Number.isInteger(x.n) && x.n > 0 && x.n < 100 ? x.n : null, name, pos: x.pos };
}
export async function squadEdit(store, by, { add, remove }, now, settings) {
  return store.tx(async (t) => {
    const path = `predSeasons/${settings.seasonId}`, s = (await t.get(path))?.data || bad('no_season', 'לא הוגדרה עונה');
    let squad = s.squad || [];
    if (add) { const p = cleanPlayer(add); if (squad.some((x) => x.name === p.name)) bad('exists', 'השחקן כבר בסגל'); squad = [...squad, p]; }
    if (remove) { if (!squad.some((x) => x.name === remove)) bad('no_player', 'השחקן לא בסגל'); squad = squad.filter((x) => x.name !== remove); if (squad.length < 11) bad('short', 'הסגל לא יכול לרדת מ-11 שחקנים'); }
    t.set(path, { squad }, { merge: true });
    const a = auditDoc('squad', by, now, add ? { add: add.name } : { remove }); t.set(a.path, a.data);
    return { squad };
  });
}

export async function tester(store, by, { uid, off }, now) {
  if (typeof uid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) bad('bad_request', 'מזהה לא תקין');
  if (!off) { const m = (await store.get(`members/${uid}`))?.data; if (!m || m.status !== 'approved') bad('not_approved', 'אפשר להוסיף רק חבר מאושר'); }
  // מי שהוסר לא חוזר לבד באותו קישור; הוספה ידנית מחזירה אותו
  await store.tx(async (t) => {
    const l = (await t.get(TESTER_LINK))?.data, a = auditDoc(off ? 'tester_off' : 'tester_on', by, now, { uid });
    if (off) t.del(`predTesters/${uid}`); else t.set(`predTesters/${uid}`, { at: now, by });
    if (l) t.set(TESTER_LINK, { blocked: [...(l.blocked || []).filter((x) => x !== uid), ...(off ? [uid] : [])] }, { merge: true });
    t.set(a.path, a.data);
  });
  return people(store);
}
// יש כבר קישור - מחזירים אותו. 14.12: יצירה שנייה (לחיצה כפולה / מסך ישן) החליפה קוד שכבר נשלח. קוד חדש רק אחרי ביטול. ביטול לא מוציא את מי שכבר נכנס
export async function testerLink(store, by, { off }, now) {
  await store.tx(async (t) => {
    if (!off === !!(await t.get(TESTER_LINK))) return;
    if (off) t.del(TESTER_LINK); else t.set(TESTER_LINK, { code: newTesterCode(), used: 0, max: TESTER_LINK_MAX, blocked: [], createdAt: now, by });
    const a = auditDoc(off ? 'link_off' : 'link_on', by, now, {}); t.set(a.path, a.data);
  });
  return people(store);
}
export { loadSettings };
