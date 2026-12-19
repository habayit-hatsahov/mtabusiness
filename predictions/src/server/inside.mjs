// §925 (רמי 19.12): "כבר בפנים" - כל מי שהצטרף ל-Yellow League, שם ותמונה בלבד. בלי ניקוד ובלי מזהים.
// הרשימה נשמרת ב-ylInside/list (אין כלל בחוקים = רק הוורקר), כדי שלא נקרא את כל הפרופילים בכל כניסה לטבלה:
// בודקים פעם ב-10 דקות אם המספר השתנה, ובונים מחדש רק אם כן, או אחרי 3 שעות (שמות ותמונות שהוחלפו).
import { requirePlayer, PredError } from './leagues.mjs';
import { loadBlocked, safeName } from './names.mjs';

const DOC = 'ylInside/list', CHECK = 10 * 60e3, REBUILD = 3 * 3600e3, MAX = 1000;
export async function insideList(store, uid, _body, now) {
  const { profile } = await requirePlayer(store, uid, { joined: false });
  if (!profile && !(await store.get(`quizProfiles/${uid}`))) throw new PredError('not_joined', 'קודם מצטרפים ל-Yellow League');
  const t = Date.parse(now), [c, blocked] = await Promise.all([store.get(DOC), loadBlocked(store)]);
  let d = c?.data;
  if (!d || t - d.chk >= CHECK) {
    const sum = (await Promise.all([store.count('gameProfiles'), store.count('quizProfiles')])).join();
    if (d && d.sum === sum && t - d.built < REBUILD) await store.commit([{ path: DOC, data: { chk: t }, merge: true }]);
    else { d = { sum, built: t, chk: t, ...(await build(store)) }; await store.commit([{ path: DOC, data: d }]); }
  }
  return { n: d.n, list: JSON.parse(d.s).map(([name, photo]) => ({ name: safeName(name, blocked), ...(photo ? { photo } : {}) })) };
}
async function build(store) {
  const [g, q] = await Promise.all([store.queryAll('gameProfiles'), store.queryAll('quizProfiles')]), by = new Map();
  for (const { id, data: p } of [...q, ...g]) { const o = by.get(id); by.set(id, { name: p.nickname, photo: p.photo || o?.photo || null, at: Math.min(Date.parse(p.joinedAt) || Infinity, o?.at ?? Infinity), off: o?.off || p.disqualified === true }); }
  // קודם מי שיש לו תמונה, ואחריו לפי סדר ההצטרפות
  const all = [...by.values()].filter((p) => !p.off && p.name).sort((a, b) => !!b.photo - !!a.photo || (a.at === b.at ? 0 : a.at - b.at));
  return { n: all.length, s: JSON.stringify(all.slice(0, MAX).map((p) => [p.name, p.photo])) };
}
