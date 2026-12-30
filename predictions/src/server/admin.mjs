// הניחוש הצהוב - פעולות המנהל. המסך במרכז הניהול שולח פעולה אחת, וכאן נבדק אם היא מותרת במצב הנוכחי.
// כל פעולה: קוראים את המשחק בתוך טרנזקציה, המנוע מאשר או זורק הודעה בעברית, ורושמים ליומן באותה כתיבה.
import { STATUS, createMatch, transition, enterResult, voidQuestion } from '../engine/pipeline.mjs';
import { loadSettings, lockMatch, scoreMatch } from './season.mjs';
import { runJob } from './cron.mjs';
import { PredError, deleteLeague } from './leagues.mjs';
import * as R from './admin-read.mjs';
import { names } from './insights.mjs';
import { leagueInsights, guessData, quizData, leagueTables } from './league-insights.mjs'; // §1048
import { views } from './views.mjs'; // §991
import { ylPeople, ylMatches } from './quiz-insights.mjs'; // §899 §900 §901
import { keepName, resetName, unblockName } from './names.mjs';
import { dropPhoto } from './photos.mjs';
import { pushes, pushPlan, pushConfig, rounds } from './admin-push.mjs'; // §1049
import { dropRound } from './rounds.mjs';
import { cleanTease } from '../engine/tease.mjs'; // §1062
import { quizMayOpen, quizOpenWrite } from '../quiz/open.mjs'; // §1061

const bad = (code, msg) => { throw new PredError(code, msg); };
const okId = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v) ? v : bad('bad_request', 'מזהה לא תקין'));
const put = (t, writes) => { for (const w of writes) t.set(w.path, w.data, w.merge ? { merge: true } : {}); };
const auditRow = (t, action, by, now, matchId, after, reason = null) => t.set(`predAudit/${matchId}_${action}_${Date.parse(now)}`, { action, by, at: now, matchId, before: null, after, reason });

async function withMatch(store, matchId, fn) {
  return store.tx(async (t) => {
    const d = await t.get(`predMatches/${okId(matchId)}`);
    if (!d) bad('no_match', 'המשחק לא קיים');
    return fn(t, d.data);
  });
}
// שומרים את העבודה ואז מריצים מיד. אם הבקשה נקטעת באמצע - ה-cron מסיים
async function startJob(store, id, data, settings, now) {
  const path = `predJobs/${id}`;
  await store.commit([{ path, data: { state: 'todo', at: now, ...data } }]);
  return runJob(store, { id, path, data }, settings, now);
}

const notPast = (k, now) => { if (Date.parse(k) <= Date.parse(now)) bad('past', 'המועד כבר עבר'); };
const A = {
  overview: R.overview, match: R.matchDetail, table: leagueTables, audit: R.auditLog, people: R.people, setup: R.setup, settings: R.saveSettings, squad: R.squadEdit, tester: R.tester, testerLink: R.testerLink, league: leagueInsights, insights: guessData, names, quizData, ylPeople, ylMatches, views, pushes, pushPlan, pushConfig, rounds,
  // שחקן שחסר בסגל בזמן הזנת תוצאה: נכנס לסגל העונה ולסגל של המשחק הזה, גם אחרי הנעילה
  async addPlayer(store, by, { matchId, player }, now, settings) {
    const p = R.cleanPlayer(player);
    return withMatch(store, matchId, async (t, m) => {
      const sp = `predSeasons/${settings.seasonId}`, s = (await t.get(sp))?.data;
      if (s && !s.squad.some((x) => x.name === p.name)) t.set(sp, { squad: [...s.squad, p] }, { merge: true });
      if (!m.squad.includes(p.name)) t.set(`predMatches/${m.id}`, { ...m, squad: [...m.squad, p.name] });
      auditRow(t, 'add_player', by, now, m.id, { add: p.name });
      return { name: p.name };
    });
  },
  async create(store, by, { match }, now, settings) {
    const m = match || {};
    if (m.kickoff) notPast(m.kickoff, now);
    const { writes } = createMatch({ ...m, id: okId(m.id), seasonId: settings.seasonId, by, now });
    const made = await store.createOnce(`predMatches/${m.id}`, { ...writes[0].data, ready: m.ready === true });
    if (!made) bad('exists', 'כבר יש משחק עם המזהה הזה');
    await store.commit(writes.slice(1));
    return { id: m.id };
  },
  // סגל, שאלת בונוס, איצטדיון, "מוכן לפתיחה אוטומטית". אחרי הפתיחה אפשר להוסיף שאלת בונוס, אבל לא לשנות שאלה קיימת - כבר ענו עליה
  update: (store, by, { matchId, patch = {} }, now) => withMatch(store, matchId, async (t, m) => {
    if (![STATUS.DRAFT, STATUS.OPEN].includes(m.status) || (m.status === STATUS.OPEN && Date.parse(m.lockAt) <= Date.parse(now))) bad('locked', 'אחרי הנעילה אי אפשר לערוך את המשחק');
    const p = {};
    for (const k of ['squad', 'bonusQ', 'stadium', 'opponent', 'competition', 'home', 'ready']) if (k in patch) p[k] = patch[k];
    if ('tease' in patch) p.tease = cleanTease(patch.tease); // §1062 המסרים בכרטיס של דף הבית. אפשר לשנות גם כשהמחזור פתוח
    if ('kickoff' in patch) { if (m.status !== STATUS.DRAFT) bad('locked', 'אחרי הפתיחה משנים מועד דרך "שינוי מועד"'); notPast(patch.kickoff, now); if (Date.parse(patch.kickoff) !== Date.parse(m.kickoff)) p.kickoff = p.lockAt = new Date(patch.kickoff).toISOString(); } // §1047: הטופס שולח תמיד את המועד. לא השתנה - שעת נעילה שנקבעה ידנית נשארת
    if (m.status === STATUS.OPEN && 'bonusQ' in p && m.bonusQ) bad('locked', 'אוהדים כבר רואים את שאלת הבונוס, אי אפשר לשנות אותה');
    const next = { ...m, ...p };
    createMatch({ ...next, by, now }); // אותן בדיקות כמו ביצירה
    t.set(`predMatches/${m.id}`, next);
    auditRow(t, 'update', by, now, m.id, { fields: Object.keys(p) });
    return { ok: true };
  }),
  transition: async (store, by, { matchId, to, kickoff, reason }, now, settings) => {
    const withQuiz = to === 'open' && await quizMayOpen(store, okId(matchId), now); // §1061: גם בפתיחה ידנית החידון המאושר עולה באותו רגע
    const r = await withMatch(store, matchId, async (t, m) => {
      if (to === 'open') notPast(m.lockAt, now);
      const out = transition(m, to, { by, now, kickoff, reason });
      const data = { ...out.match };
      if (to === 'open' || to === 'reopen') data.openedAt = now;
      put(t, out.writes.map((w) => (w.path.startsWith('predMatches/') ? { ...w, data } : w)));
      const qz = withQuiz && await quizOpenWrite(store, t, m.id, now);
      if (qz) put(t, [qz]);
      // נשמרת באותה כתיבה: ביטול משחק שכבר פורסם בלי חישוב עונה משאיר טבלה שגויה
      if (out.needsSeasonRecompute) t.set(`predJobs/rebuild_${m.id}`, { type: 'rebuild', state: 'todo', matchId: m.id, seasonId: m.seasonId, by, reason, at: now });
      return { m, rebuild: out.needsSeasonRecompute };
    });
    // נפתח לעריכה מחדש: מה שכבר נחשף בנעילה (ניחושים של חברים, אחוזים) יורד
    if (to === 'reopen') {
      const leagues = await store.queryAll('leagues', [['seasonId', 'EQUAL', r.m.seasonId]]);
      await store.commitAll([{ path: `predCrowd/${r.m.id}`, delete: true }, { path: `predJobs/overdue_${r.m.id}`, delete: true }, ...leagues.map((l) => ({ path: `leagues/${l.id}/snaps/${r.m.id}`, delete: true }))]);
      await dropRound(store, r.m.id); // §1049
    }
    if (r.rebuild) await runJob(store, await store.get(`predJobs/rebuild_${r.m.id}`), settings, now);
    return { ok: true };
  },
  // תוצאה ראשונה / תיקון בתוך חלון ההמתנה. publishNow מדלג על 30 הדקות
  async result(store, by, { matchId, result, publishNow }, now, settings) {
    // ה-cron עוד לא הספיק לנעול (עד 5 דקות)? נועלים עכשיו - אחרת תמונות הליגות והאחוזים לא ייכתבו אף פעם
    await lockMatch(store, okId(matchId), { now });
    const publishAt = await withMatch(store, matchId, async (t, m) => { const out = enterResult(m, result || {}, { by, now, publishNow: publishNow === true }); put(t, out.writes); return out.match.publishAt; });
    if (publishNow !== true) return { pending: true, publishAt };
    return scoreMatch(store, matchId, { now, by, settings });
  },
  async publish(store, by, { matchId }, now, settings) {
    await withMatch(store, matchId, async (t, m) => {
      if (m.status !== STATUS.PENDING) bad('not_pending', 'אין תוצאה שמחכה לפרסום');
      t.set(`predMatches/${m.id}`, { ...m, publishAt: now }); auditRow(t, 'publish_now', by, now, m.id, null);
    });
    return scoreMatch(store, matchId, { now, by, settings });
  },
  async correct(store, by, { matchId, result, reason }, now, settings) {
    if (!reason || !String(reason).trim()) bad('no_reason', 'חובה לכתוב סיבה');
    const m = (await store.get(`predMatches/${okId(matchId)}`))?.data;
    if (!m || m.status !== STATUS.PUBLISHED) bad('not_published', 'תיקון רשמי אפשרי רק אחרי פרסום');
    enterResult({ ...m, status: STATUS.PENDING }, result || {}, { by, now }); // נכשל כאן, לפני שנשמרת עבודה שתיכשל שוב ושוב
    return startJob(store, `rescore_${matchId}`, { type: 'rescore', matchId, by, reason: String(reason).trim(), result: JSON.stringify(result) }, settings, now);
  },
  async voidQuestion(store, by, { matchId, q, reason }, now, settings) {
    const st = await withMatch(store, matchId, async (t, m) => {
      if ([STATUS.CANCELLED, STATUS.VOID].includes(m.status)) bad('closed', 'המשחק הזה לא נספר');
      const out = voidQuestion(m, q, { by, now, reason }); put(t, out.writes);
      if (m.status === STATUS.PUBLISHED) t.set(`predJobs/rescore_${m.id}`, { type: 'rescore', state: 'todo', matchId: m.id, by, reason, result: null, at: now });
      return m.status;
    });
    return st === STATUS.PUBLISHED ? runJob(store, await store.get(`predJobs/rescore_${matchId}`), settings, now) : { ok: true };
  },
  // פסילה (החלטה 30) והחזרה. הטבלאות מחושבות מחדש בלעדיו
  async disqualify(store, by, { uid, off, reason }, now, settings) {
    if (!reason) bad('no_reason', 'חובה לכתוב סיבה');
    await store.tx(async (t) => {
      if (!await t.get(`gameProfiles/${okId(uid)}`)) bad('no_player', 'האוהד לא בליגה');
      t.set(`gameProfiles/${uid}`, { disqualified: off !== true }, { merge: true });
      auditRow(t, off ? 'requalify' : 'disqualify', by, now, uid, { uid }, reason);
    });
    return startJob(store, 'rebuild_players', { type: 'rebuild', seasonId: settings.seasonId, by, reason }, settings, now);
  },
  // §939
  deleteLeague: (store, by, { leagueId, count }, now) => store.tx(async (t) => {
    const r = await deleteLeague(t, leagueId, count);
    auditRow(t, 'delete_league', by, now, leagueId, r);
    return { ok: true, ...r };
  }),
  // שם פוגעני: יורד מכל מקום שפורסם ונחסם. הניקוד והניחושים לא משתנים
  keepName, unblockName, dropPhoto,
  async resetName(store, by, b, now, settings) {
    const job = await resetName(store, by, b, now);
    return job ? runJob(store, job, settings, now) : { ok: true };
  },
  // חשבונות שנראים של אותו אדם: אותו טלפון, מייל או מכשיר. רק מסמן - המנהל מחליט (החלטה 30)
  async duplicates(store) {
    const players = await store.queryAll('gameProfiles');
    const docs = await store.getMany(players.map((p) => `members/${p.id}`));
    const by = new Map(), add = (k, uid) => { if (!by.has(k)) by.set(k, new Set()); by.get(k).add(uid); };
    for (const p of players) {
      const m = docs.get(`members/${p.id}`)?.data; if (!m) continue;
      const phone = String(m.phone || '').replace(/\D/g, '').replace(/^972/, '0');
      if (phone.length >= 9) add('טלפון:' + phone, p.id);
      const [user, dom] = String(m.email || '').trim().toLowerCase().split('@');
      if (user && dom) add('מייל:' + (dom === 'gmail.com' ? user.split('+')[0].replace(/\./g, '') : user) + '@' + dom, p.id);
      for (const t of Object.values(m.nativePushTokens || {})) { const tok = t && (t.token || t.value); if (tok) add('מכשיר:' + tok, p.id); }
    }
    const name = (u) => { const m = docs.get(`members/${u}`)?.data || {}; return `${m.firstName || ''} ${m.lastName || ''}`.trim(); };
    const groups = new Map();
    for (const [k, s] of by) if (s.size > 1) {
      const uids = [...s].sort(), key = uids.join('|');
      if (!groups.has(key)) groups.set(key, { players: uids.map((u) => ({ uid: u, name: name(u), disqualified: players.find((p) => p.id === u).data.disqualified === true })), why: [] });
      const why = k.split(':')[0]; if (!groups.get(key).why.includes(why)) groups.get(key).why.push(why);
    }
    return { groups: [...groups.values()] };
  },
};

export async function adminAction(store, by, body, now) {
  const settings = await loadSettings(store);
  if (!settings?.seasonId && !['overview', 'setup'].includes(body.action)) bad('no_season', 'לא הוגדרה עונה');
  const fn = Object.hasOwn(A, body.action) ? A[body.action] : bad('bad_request', 'פעולה לא מוכרת');
  return fn(store, by, body, now, settings);
}
