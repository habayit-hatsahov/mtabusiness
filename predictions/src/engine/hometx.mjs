// §1082 (רמי, 1.1): "אופציה לשנות הכול במסך הבית בהתאם למשחק". מה כתוב בכרטיס הליגה בדף הבית, לכל מצב.
// §1085 (רמי, 1.1): "להחליף את הכיתוב קבוע, או להגדיר מול כל קבוצה". שלוש רמות, והקרובה ביותר למשחק מנצחת:
//   predMatches/{id}.homeTx + .tease          למשחק אחד
//   settings/predictions.homeTx.teams[יריבה]   בכל משחק מול אותה יריבה
//   settings/predictions.homeTx.all            קבוע, בכל המשחקים
// ריק בכולן = הטקסט המובנה. כל שדה לבד. מבנה: { מצב: { t כותרת, s שורה, b כפתור } } + tease { p, q }. משותף ללקוח ולמסך הניהול.
// מה שאינו כאן לא ניתן לשינוי בכוונה: מועד, נדחה, בוטל ושעת סגירה הם עובדות, ומתעדכנים לבד
import { isDerby } from './derby.mjs';
import { TEASE_DEFAULT, TEASE_MAX, cleanTease } from './tease.mjs';
export const TX_MAX = { t: 24, s: 34, b: 10 };
export const TX_STATES = {
  join: { n: 'לא רשום, כרטיס גדול', f: 'tsb', max: { b: 24 } },
  joinS: { n: 'לא רשום, שורה', f: 'tsb' },
  idle: { n: 'רשום ולא שיחק, כרטיס גדול', f: 't' }, // המסרים בריבועים: tease.mjs
  idleS: { n: 'רשום ולא שיחק, שורה', f: 'tsb' },
  leftQ: { n: 'נשאר רק החידון', f: 'tb' },
  leftP: { n: 'נשאר רק הניחוש', f: 'tb' },
  done: { n: 'השלים הכול', f: 'tsb' },
  lock: { n: 'אחרי הנעילה', f: 'tsb' },
};
export const maxOf = (k, f) => TX_STATES[k].max?.[f] || TX_MAX[f];
const clean = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
const pick = (raw, fn) => { const o = {}; for (const [k, st] of Object.entries(TX_STATES)) for (const f of st.f) { const v = clean(raw?.[k]?.[f]); if (v) { fn?.(k, f, v); (o[k] ||= {})[f] = v; } } return o; };

/* ───── שם היריבה בתוך הטקסט ───── */
export const TOK = '{יריבה}';
// "ל{יריבה}" בדרבי = "לדרבי", "מול {יריבה}" = "בדרבי". שם ארוך שלא נכנס בגבול = "המשחק", באותם כללים
const short = (v, n) => v.replaceAll(`מול ${TOK}`, `ב${n.slice(1)}`).replaceAll(`נגד ${TOK}`, `ב${n.slice(1)}`).replace(/(^|\s)([ולבכ]?[לבכ])\{יריבה\}/g, (_, a, p) => a + p + n.slice(1)).replaceAll(TOK, n);
export function fill(v, opp, max) {
  if (!v.includes(TOK)) return v;
  if (isDerby(opp)) return short(v, 'הדרבי');
  const x = opp ? v.replaceAll(TOK, opp) : '';
  return x && [...x].length <= max ? x : short(v, 'המשחק');
}
/** אורך לבדיקה: "המשחק" הוא הארוך מבין השמות שתמיד נכנסים */
export const lenOf = (v) => [...short(clean(v), 'המשחק')].length;

/* ───── הרמות ───── */
/** אותה קבוצה גם כשהשם כתוב עם מקף, גרש או גרשיים אחרים */
export const teamKey = (opp) => (isDerby(opp) ? 'הפועל תל אביב' : clean(opp).replace(/["״“”'׳`]/g, '').replace(/[-–־]/g, ' ').replace(/\s+/g, ' '));
const levels = (match, G) => [['match', { ...(match?.homeTx || {}), tease: match?.tease }], ['team', match?.opponent ? G?.teams?.[teamKey(match.opponent)] : null], ['all', G?.all]];
const find = (match, G, get) => { for (const [from, x] of levels(match, G)) { const v = clean(get(x)); if (v) return { v, from }; } return { v: '', from: null }; };
/** מה שכתוב בפועל, ומאיזו רמה: { v, from: 'match'|'team'|'all'|null } */
export const txAt = (match, k, f, G = null) => find(match, G, (x) => x?.[k]?.[f]);
export const teaseAt = (match, f, G = null) => find(match, G, (x) => x?.tease?.[f]);
/** מה שהאוהד רואה. '' = הטקסט המובנה */
export const txFor = (match, k, f, G = null) => fill(txAt(match, k, f, G).v, match?.opponent, maxOf(k, f));
export const teaseFor = (match, f, G = null) => fill(teaseAt(match, f, G).v || TEASE_DEFAULT[f], match?.opponent, TEASE_MAX);

/** מה שנשמר. הכול ריק = null. ארוך מדי = שגיאה בעברית */
export function cleanTx(raw) {
  const o = pick(raw, (k, f, v) => { if (lenOf(v) > maxOf(k, f)) throw new Error(`"${TX_STATES[k].n}": הטקסט ארוך מדי. עד ${maxOf(k, f)} תווים`); });
  return Object.keys(o).length ? o : null;
}
/** רמה אחת ב-settings (קבוע או יריבה): המצבים + tease באותו אובייקט */
export function cleanLevel(tx, tease) { const a = cleanTx(tx), b = cleanTease(tease); return a || b ? { ...(a || {}), ...(b ? { tease: b } : {}) } : null; }
/** settings/predictions.homeTx אחרי שינוי רמה אחת. team = null: הקבוע. בלי יריבות ריקות */
export function putLevel(G, team, level) {
  const teams = { ...(G?.teams || {}) }; let all = G?.all || null;
  if (team == null) all = level; else if (level) teams[teamKey(team)] = level; else delete teams[teamKey(team)];
  return { ...(all ? { all } : {}), ...(Object.keys(teams).length ? { teams } : {}) };
}
