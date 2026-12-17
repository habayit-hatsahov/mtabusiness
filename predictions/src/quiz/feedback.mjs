// §915 משוב מהאוהדים (רמי 18.12): "איך היה החידון?" / "איך היה הניחוש?" - 1–5 כוכבים + טקסט חופשי.
//   ylFeedback/{g}_{matchId}_{uid}   g = 'q' חידון / 'p' ניחוש. אין כלל בחוקים = סגור לכולם, רק הוורקר כותב וקורא.
// אחד לאוהד בכל משחק ומחזור - שליחה חוזרת מעדכנת. רק לפני פרסום התוצאות, כדי שהניקוד לא ישפיע.
// בניחוש: מוצע במחזור הראשון שהאוהד משחק, ואחר כך פעם ב-3 מחזורים שבהם השתתף (pOffer).
// לא נוגע בניקוד, בטבלאות או במשחק.
export const FB_TEXT_MAX = 500;
const Q_OPEN = ['open', 'locked'], P_OPEN = ['open', 'locked', 'pending'];

export function createFeedback({ bad, okId, requirePlayer, isDone, attemptPath }) {
  const path = (g, mid, uid) => `ylFeedback/${g}_${mid}_${uid}`;
  const pick = (d) => (d ? { stars: d.stars, text: d.text || '' } : null);
  // כמה מחזורים לפני זה האוהד ניחש. מזהי המשחקים מתחילים בתאריך (m20261221_...) ולכן נמיינים לפי הזמן
  async function before(store, uid, mid) {
    const mine = await store.query('predictions', [['uid', 'EQUAL', uid]], { limit: 500 });
    return mine.filter((d) => d.data.matchId < mid).length;
  }
  async function fbState(store, uid, { matchId }, now) {
    const mid = okId(matchId);
    await requirePlayer(store, uid, { joined: false, now });
    const docs = await store.getMany([path('q', mid, uid), path('p', mid, uid)]);
    return { q: pick(docs.get(path('q', mid, uid))?.data), p: pick(docs.get(path('p', mid, uid))?.data), pOffer: (await before(store, uid, mid)) % 3 === 0, serverNow: now };
  }
  async function feedback(store, uid, { game, matchId, stars, text }, now) {
    const mid = okId(matchId);
    if (game !== 'q' && game !== 'p') bad('bad_request', 'בקשה לא תקינה');
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) bad('bad_value', 'בוחרים בין כוכב אחד לחמישה');
    const t = typeof text === 'string' ? text.trim().replace(/\r\n/g, '\n') : '';
    if (t.length > FB_TEXT_MAX) bad('bad_value', `עד ${FB_TEXT_MAX} תווים`);
    if (game === 'q') {
      await requirePlayer(store, uid, { now });
      const docs = await store.getMany([`quizzes/${mid}`, attemptPath(mid, uid)]);
      const qz = docs.get(`quizzes/${mid}`)?.data, a = docs.get(attemptPath(mid, uid))?.data;
      if (!qz || !Q_OPEN.includes(qz.status)) bad('closed', 'המשוב על החידון הזה נסגר');
      if (!a || !isDone(a, qz, Date.parse(now))) bad('not_done', 'המשוב נפתח בסוף החידון');
    } else {
      await requirePlayer(store, uid, { joined: false, now });
      const docs = await store.getMany([`predMatches/${mid}`, `predictions/${mid}_${uid}`]);
      if (!P_OPEN.includes(docs.get(`predMatches/${mid}`)?.data?.status)) bad('closed', 'המשוב על הניחוש הזה נסגר');
      if (!docs.get(`predictions/${mid}_${uid}`)) bad('not_done', 'המשוב נפתח אחרי הניחוש');
    }
    const p = path(game, mid, uid), cur = (await store.get(p))?.data;
    await store.commit([{ path: p, data: { game, matchId: mid, uid, stars, text: t, at: now, firstAt: cur?.firstAt || now } }]);
    return { ok: true, stars, text: t, serverNow: now };
  }
  return { feedback, fbState };
}
