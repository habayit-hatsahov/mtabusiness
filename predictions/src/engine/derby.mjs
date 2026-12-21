// §951 (רמי): משחק מול הפועל תל אביב נקרא "הדרבי", לא "מכבי נגד הפועל". השם השמור (opponent) לא משתנה: עליו נשענים 365 והתשובות
export const isDerby = (opp) => /^הפועל ת(?:ל[- ]אביב|["״]א)$/.test(String(opp || '').trim());
export const label = (opp) => (isDerby(opp) ? 'הדרבי' : `מול ${opp}`);
export const against = (opp) => (isDerby(opp) ? 'בדרבי' : `מול ${opp}`);
export const toward = (opp) => (isDerby(opp) ? 'לקראת הדרבי' : `לקראת המשחק נגד ${opp}`);
export const gameOf = (opp) => (isDerby(opp) ? 'הדרבי' : `המשחק מול ${opp}`);
export const quizTitle = (opp) => (isDerby(opp) ? 'חידון הדרבי' : `החידון מול ${opp}`);
