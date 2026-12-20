/* §943 לוח המשחקים של מכבי מ-365Scores: מה חסר אצלנו, ומה זז. רץ בדפדפן של המנהל. משחק נוצר ומועד משתנה רק בלחיצה. */
import { TEAMS } from '../server/season-data.mjs';
import { MTA, Q, get, clean, bones } from './scores365.mjs';

const DAY = 86400000, key = (x) => bones(x).join(' ');
// "חיפלה" - הכתיב שלנו למכבי חיפה, בכוונה
export const ourTeam = (c) => (c.id === 562 ? 'חיפלה' : TEAMS.find((t) => key(t.name) === key(c.name))?.name || String(c.name || '').trim());
const compOf = (g) => { const n = String(g.competitionDisplayName || ''); return g.competitionId === 42 ? 'ליגת העל' : /טוטו/.test(n) ? 'גביע הטוטו' : /גביע המדינה/.test(n) ? 'גביע המדינה' : 'אירופה'; };

export function parseFixtures(games, now) {
  return (games || []).filter((g) => [g.homeCompetitor?.id, g.awayCompetitor?.id].includes(MTA) && Date.parse(g.startTime) > now)
    .map((g) => { const home = g.homeCompetitor.id === MTA; return { gid: g.id, opponent: ourTeam(home ? g.awayCompetitor : g.homeCompetitor), competition: compOf(g), home, kickoff: new Date(g.startTime).toISOString() }; })
    .filter((f) => f.opponent).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
}
// missing = אין אצלנו, moved = יש אצלנו במועד אחר. אותו משחק = אותה יריבה, מסגרת, בית/חוץ, ועד 45 ימים הפרש
export function compare(fx, matches) {
  const left = matches.filter((m) => !['cancelled', 'void'].includes(m.status)), out = { missing: [], moved: [] }, gap = (m, f) => Math.abs(Date.parse(m.kickoff) - Date.parse(f.kickoff));
  for (const f of fx) {
    const m = left.filter((x) => key(x.opponent) === key(f.opponent) && x.competition === f.competition && !!x.home === f.home && gap(x, f) < 45 * DAY).sort((a, b) => gap(a, f) - gap(b, f))[0];
    if (!m) { out.missing.push(f); continue; }
    left.splice(left.indexOf(m), 1);
    if (gap(m, f) >= 60000 && ['draft', 'open'].includes(m.status)) out.moved.push({ ...f, id: m.id, was: m.kickoff });
  }
  return out;
}
export const loadFixtures = async (now) => parseFixtures((await get(`games/fixtures/?${Q}&competitors=${MTA}`)).games, now);
// האיצטדיון מופיע רק בדף המשחק. לא נמצא = האיצטדיון הקבוע של היריבה
export async function stadiumOf(f) {
  let v = ''; try { v = (await get(`game/?${Q}&gameId=${f.gid}`)).game?.venue?.name; } catch { /* נשארים עם הקבוע */ }
  return clean(v).replace(/^אי?צטדיון\s+/, '') || TEAMS.find((t) => t.name === f.opponent)?.stadium || '';
}
