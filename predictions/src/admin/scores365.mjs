/* §941 מילוי טופס התוצאה מ-365Scores. רץ בדפדפן של המנהל בלבד, רק בלחיצה, ורק ממלא את הטופס: שום דבר לא נשמר ולא מתפרסם בלי אישור.
   ⚠️ לא ממשק רשמי. אם הוא משתנה או נחסם - הודעה, וממלאים ידנית כמו קודם. */
export const MTA = 566;
const GOAL = 1, OWN = 2, SUB = 1000, HALF = 7, FULL = 9; // FULL = סוף 90 דקות. הארכה ופנדלים לא נספרים (כמו בתקנון)
const API = 'https://webws.365scores.com/web';
export const Q = 'appTypeId=5&langId=2&timezoneName=Asia/Jerusalem&userCountryId=6';
export const clean = (x) => String(x || '').replace(/["'״׳`.-]/g, '').replace(/\s+/g, ' ').trim();
// אותו שם בכתיב אחר (קמארה/קאמארה, טברנייר/טאברנייר): משווים בלי אותיות א ו י
export const bones = (x) => clean(x).split(' ').map((w) => w.replace(/[אוי]/g, '')).filter(Boolean);

// שם אצלנו לפי שם ומספר אצלם. לא בטוח = null, והמנהל בוחר. לא מנחשים
export function findPlayer(p, names, info = () => null) {
  if (!p) return null;
  const one = (l) => (l.length === 1 ? l[0] : null), k = bones(p.name).join(' ');
  return one(names.filter((n) => clean(n) === clean(p.name))) || one(names.filter((n) => bones(n).join(' ') === k))
    || one(names.filter((n) => info(n)?.n != null && info(n).n === p.jerseyNumber && bones(n).some((w) => w.length > 1 && bones(p.name).includes(w))));
}

// game = התשובה של 365Scores → השדות של הטופס + מה לא זוהה
export function parseGame(game, names, info) {
  const home = game.homeCompetitor.id === MTA, side = (s) => (home ? [s.homeCompetitorScore, s.awayCompetitorScore] : [s.awayCompetitorScore, s.homeCompetitorScore]);
  const stage = (id) => { const s = (game.stages || []).find((x) => x.id === id), v = s && side(s); return v && v.every((n) => Number.isInteger(n) && n >= 0) ? v : null; };
  const end = stage(FULL), half = stage(HALF);
  if (!end) throw new Error('ב-365Scores עוד אין תוצאת סיום למשחק הזה');
  const P = new Map((game.members || []).map((m) => [m.id, m])), miss = [], notes = []; // miss חוסם פרסום עד שמסמנים שטופל
  const name = (id, role) => { const p = P.get(id), n = findPlayer(p, names, info); if (!n && !miss.some((x) => x.id === id && x.role === role)) miss.push({ id, role, name: p?.name || 'שחקן בלי שם' }); return n; };
  const ours = (game.events || []).filter((e) => e.competitorId === MTA && [HALF, FULL].includes(e.stageId)).sort((a, b) => a.gameTime - b.gameTime || a.addedTime - b.addedTime);
  const goals = ours.filter((e) => e.eventType.id === GOAL), subs = ours.filter((e) => e.eventType.id === SUB), own = (e) => e.eventType.subTypeId === OWN;
  const first = subs.filter((e) => e.gameTime === subs[0].gameTime && e.addedTime === subs[0].addedTime), inIds = new Set(subs.map((e) => e.playerId));
  // §944 כרטיסים לשחקנים ב-90 דקות: [מכבי, היריבה]. צהוב שני מופיע שם כאדום בלבד
  const cards = (id) => { const l = (game.events || []).filter((e, i, L) => e.eventType.id === id && [HALF, FULL].includes(e.stageId) && L.findIndex((x) => x.eventType.id === id && x.competitorId === e.competitorId && x.playerId === e.playerId) === i), /* §954 צהוב שני של אותו שחקן לא נספר שוב */ n = l.filter((e) => e.competitorId === MTA).length; return [n, l.length - n]; }, [ym, yo] = cards(2);
  const booked = [...new Set(ours.filter((e) => e.eventType.id === 2).map((e) => name(e.playerId, 'כרטיס צהוב')).filter(Boolean))]; // §954
  const makers = [...new Set(goals.filter((e) => !own(e)).map((e) => e.extraPlayers?.[0]).filter(Boolean))];
  if (goals.length !== end[0]) notes.push(`ב-365Scores רשומים ${goals.length} כובשים ו-${end[0]} שערים`);
  if (!half) miss.push({ id: 0, role: 'מחצית', name: 'תוצאת המחצית לא מופיעה שם' });
  if (!subs.length) notes.push('לא מופיעים שם חילופים, צריך למלא ידנית');
  if (first.length > 1) notes.push(`${first.length} מחליפים נכנסו באותה דקה ונספרו כחילוף אחד`);
  return {
    m: end[0], o: end[1], hm: half?.[0] ?? 0, ho: half?.[1] ?? 0, ym, yo, booked, cardsOk: true,
    scorers: goals.map((e) => (own(e) ? 'OG' : name(e.playerId, 'כובש'))).filter(Boolean).slice(0, end[0]),
    ast: makers.map((id) => name(id, 'מבשל')).filter(Boolean), noAst: end[0] > 0 && goals.length === end[0] && !makers.length,
    subs: first.map((e) => name(e.playerId, 'ראשון מהספסל')).filter(Boolean), noSubs: false,
    subScored: subs.length && goals.length === end[0] ? goals.some((e) => !own(e) && inIds.has(e.playerId)) : null,
    miss, notes, title: `מכבי ${end[0]}, ${(home ? game.awayCompetitor : game.homeCompetitor).name} ${end[1]}`,
  };
}

export const get = async (path) => {
  let r; try { r = await fetch(`${API}/${path}&_=${Date.now()}`, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(12000) }); } catch { r = null; }
  if (!r?.ok) throw new Error('365Scores לא ענו. אפשר לנסות שוב, או למלא ידנית');
  return r.json();
};
export async function load365(match, names, info) {
  const day = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(d)), d = day(match.kickoff);
  const g = ((await get(`games/?${Q}&competitors=${MTA}&startDate=${d}&endDate=${d}`)).games || []).find((x) => day(x.startTime) === d && [x.homeCompetitor.id, x.awayCompetitor.id].includes(MTA));
  if (!g) throw new Error(`לא נמצא ב-365Scores משחק של מכבי ב-${d.slice(0, 5).replace('/', '.')}`);
  if (g.statusGroup !== 4) throw new Error('ב-365Scores המשחק עוד לא הסתיים');
  return parseGame((await get(`game/?${Q}&gameId=${g.id}`)).game, names, info);
}
