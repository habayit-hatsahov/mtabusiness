// §991 - מי ראה את Yellow League במחזור אחד, ומי מהם שיחק. המקור: אירועי 'league' (predictions/views.js). קריאה בלבד.
// "צפייה" = מסך אחד, פעם אחת לאוהד ליום בכל ביקור. מנהלים לא נספרים. רק מספרים יוצאים מכאן, בלי שמות.
import { PredError } from './leagues.mjs';

export const VIEW_SCREENS = ['card', 'hub', 'predict', 'quiz', 'table', 'results', 'friends', 'join'];

// הספירה עצמה, גם לסיכום המחזור (rounds.mjs). blockId שלא ברשימה (pred_start / pred_done) הוא לא מסך
export function tallyViews(evs, adm) {
  const by1 = Object.fromEntries(VIEW_SCREENS.map((s) => [s, { views: 0, who: new Set() }])), all = new Set(), inside = new Set(); let views = 0;
  for (const { data: e } of evs) {
    const x = Object.hasOwn(by1, e.blockId) ? by1[e.blockId] : null, u = e.memberId || (e.sessionId && `s:${e.sessionId}`);
    if (!x || !u || adm.has(e.memberId)) continue;
    x.views++; views++; x.who.add(u); all.add(u); if (e.blockId !== 'card') inside.add(u);
  }
  return { all, inside, views, fans: all.size, screens: Object.fromEntries(Object.entries(by1).map(([k, v]) => [k, { fans: v.who.size, views: v.views }])) };
}

export async function views(store, by, { matchId }) {
  if (typeof matchId !== 'string' || !/^[A-Za-z0-9_-]{1,50}$/.test(matchId)) throw new PredError('bad_request', 'בקשה לא תקינה');
  const [evs, admins, preds, atts] = await Promise.all([
    store.queryAll('events', [['type', 'EQUAL', 'league'], ['channel', 'EQUAL', matchId]]), store.query('members', [['isAdmin', 'EQUAL', true]], { limit: 100 }),
    store.queryAll('predictions', [['matchId', 'EQUAL', matchId]]), store.queryAll('quizAttempts', [['matchId', 'EQUAL', matchId]]),
  ]);
  const adm = new Set(admins.map((d) => d.id)), { screens, all, inside, views: total } = tallyViews(evs, adm);
  const played = new Set([...preds, ...atts].map((d) => d.data.uid).filter((u) => u && !adm.has(u)));
  return { matchId, fans: all.size, views: total, inside: inside.size, played: played.size, seenPlayed: [...played].filter((u) => all.has(u)).length,
    screens };
}
