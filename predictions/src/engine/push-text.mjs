// §1047 הקבוצות והנוסחים של התזכורת. משותף לשרת (push.mjs) ולתצוגה המקדימה במסך "שליחות".
import { isDerby } from './derby.mjs';
const ms = (d) => Date.parse(d);
const ilTime = (d) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d));
const ilDay = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(d));
const ilWeek = (d) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', weekday: 'long' }).format(new Date(d));

export const GROUPS = ['mid', 'needQuiz', 'needGuess', 'never', 'recent', 'away'];
export const DEFAULT_TEXT = {
  mid: { title: '{חסר} {מול}', body: 'מה שמילאת נשמר. אפשר להמשיך עד {מועד}.' },
  needQuiz: { title: 'נשאר לך חידון המכביסטים', body: 'הניחוש שלך {מול} נשמר. 5 שאלות, והחידון נסגר {מועד}.' },
  needGuess: { title: 'נשאר לך הניחוש הצהוב', body: '5 ניחושים {מול}. אפשר לנחש עד {מועד}.' },
  never: { title: 'האתגר הראשון שלך מחכה', body: '5 ניחושים {מול}. {סגירה}' },
  recent: { title: 'המחזור {מול} פתוח', body: 'אפשר לצבור עוד נקודות. {סגירה}' },
  away: { title: 'יש מחזור חדש {מול}', body: 'אפשר לחזור לשחק כבר עכשיו. {סגירה}' },
};
export const TOKENS = ['{מול}', '{חסר}', '{מועד}', '{סגירה}'];
export const LIMIT = { title: 60, body: 160 };

export function whenOf(lock, now) {
  const days = Math.round((ms(ilDay(lock)) - ms(ilDay(now))) / 86400000);
  return `${days <= 0 ? 'היום' : days === 1 ? 'מחר' : `ב${ilWeek(lock)}`} ב-${ilTime(lock)}`;
}
export function render(tpl, { match, quiz, left = 0, target = null, now }) {
  const g = whenOf(match.lockAt, now), z = quiz ? whenOf(quiz.lockAt, now) : null;
  const V = {
    '{מול}': isDerby(match.opponent) ? 'לדרבי' : `מול ${match.opponent}`, '{חסר}': left === 1 ? 'חסרה לך שאלה אחת' : `חסרות לך ${left} שאלות`, '{מועד}': target === 'quiz' && z ? z : g,
    '{סגירה}': !z ? `הניחושים ננעלים ${g}.` : z === g ? `הניחוש והחידון נסגרים ${g}.` : `החידון נסגר ${z}, והניחוש ${g}.`,
  };
  const put = (s, max) => String(s).replace(/\{[^{}]*\}/g, (t) => V[t] ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  return { title: put(tpl.title, 100), body: put(tpl.body, 240) };
}
