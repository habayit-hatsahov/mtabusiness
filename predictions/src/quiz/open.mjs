// §1061 (רמי: "למה החידון לא נפתח ישירות עם הניחוש? תמיד זה הכלל"): פתיחת החידון באותה כתיבה של פתיחת הניחוש.
// עד עכשיו הניחוש נפתח קודם, והחידון חיכה: בפתיחה אוטומטית - לסוף כל ההודעות והסיכומים של אותה ריצה,
// ובפתיחה ידנית של המנהל - לריצה הבאה (עד 5 דקות). runQuiz (server.mjs) נשאר כגיבוי.
import { TIMES, QSTATUS, QuizError, questionsHash, validateQuestions } from './engine.mjs';
import { imageRefsOf } from './images.mjs';

/** §874: כל תמונה שהשאלות מפנות אליה כבר ב-quizImages (נבדק גם בפתיחה) */
export async function requireImages(store, qs, get = (p) => store.get(p)) {
  for (const id of imageRefsOf(qs)) if (!(await get(`quizImages/${id}`))) throw new QuizError('bad_quiz', `חסרה תמונה qimg:${id} - להעלות קודם`);
}

/** השדות של חידון שנפתח, אחרי בדיקת השאלות והתמונות. זורק אם משהו חסר */
export async function openFields(store, tx, matchId, now) {
  const qs = JSON.parse((await tx.get(`quizSecrets/${matchId}`)).data.questions);
  validateQuestions(qs);
  await requireImages(store, qs, (p) => tx.get(p));
  return { status: QSTATUS.OPEN, openedAt: now, frozenHash: questionsHash(qs), times: { ...TIMES } }; // §976 הזמנים נחתמים בפתיחה
}

/** לפני הטרנזקציה: החידון פעיל, ואין חידון אחר שעוד אפשר לשחק בו (אותו תנאי כמו ב-runQuiz) */
export async function quizMayOpen(store, matchId, now) {
  try {
    const s = (await store.get('settings/quiz'))?.data;
    if (!s || s.enabled !== true || !s.seasonId) return false;
    const open = await store.query('quizzes', [['seasonId', 'EQUAL', s.seasonId], ['status', 'EQUAL', QSTATUS.OPEN]], { limit: 20 });
    return !open.some((d) => d.data.matchId !== matchId && Date.parse(d.data.lockAt) > Date.parse(now));
  } catch (e) { console.error('quiz gate', matchId, String(e?.message || e)); return false; }
}

/** בתוך הטרנזקציה שפותחת את הניחוש: הכתיבה שפותחת גם את החידון, או null. אף פעם לא זורק - תקלה בחידון לא עוצרת את הניחוש, ו-runQuiz ינסה שוב וידווח */
export async function quizOpenWrite(store, tx, matchId, now) {
  try {
    const cur = (await tx.get(`quizzes/${matchId}`))?.data, t = Date.parse(now);
    if (cur?.status !== QSTATUS.APPROVED || !(t >= Date.parse(cur.opensAt || cur.approvedAt)) || !(t < Date.parse(cur.lockAt))) return null;
    return { path: `quizzes/${matchId}`, data: await openFields(store, tx, matchId, now), merge: true };
  } catch (e) { console.error('quiz open with guess', matchId, String(e?.message || e)); return null; }
}
