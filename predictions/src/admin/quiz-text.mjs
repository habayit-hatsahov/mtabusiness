/* §943 חידון המכביסטים: מהטופס ומהטקסט שמודבק ← למבנה של המנוע, ובדיקה לפי הכללים שקבענו. בלי מסך ובלי רשת.
   כללי התוכן: _private/predictions/quiz-bank/QUESTION_FORMAT.md. הבדיקה הסופית בשרת (validateQuestions). */
import { isDerby } from '../engine/derby.mjs';
import { validateQuestions, sourceProblems } from '../quiz/engine.mjs';

export const N = 5, LV = [['קלה', 1], ['קלה', 1], ['בינונית', 2], ['בינונית', 2], ['קשה', 3]], AB = 'אבגד', LONG = 90;
export const KIND = { mc: 'בחירה', year: 'שנה', score: 'תוצאה', typed: 'הקלדה', hints: 'רמזים', order: 'סידור', image: 'תמונה' };
const list = (s) => String(s || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
export const blank = (type = 'mc') => ({ type, text: '', explain: '', source: '', source2: '', opts: ['', '', '', ''], ans: -1, year: '', m: '', o: '', accept: '', near: '', clues: ['', '', ''], items: ['', '', '', ''], image: '', reveal: '' });
export const fresh = () => ['mc', 'score', 'hints', 'mc', 'typed'].map(blank);
// בסידור המזהים נשלחים לאוהד, ולכן אסור שיגלו את הסדר
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join('');

export function toEngine(f, i) {
  const q = { id: `q0${i + 1}`, type: f.type, text: f.text.trim(), explain: f.explain.trim(), source: f.source.trim() };
  if ((f.source2 || '').trim()) q.source2 = f.source2.trim(); // §976
  if (f.type === 'mc' || f.type === 'image') Object.assign(q, { options: f.opts.map((x) => x.trim()), answer: f.ans });
  if (f.type === 'image') { q.image = f.image; if (f.reveal) q.revealImage = f.reveal; }
  if (f.type === 'year') Object.assign(q, { range: [1906, new Date().getFullYear()], answer: parseInt(f.year, 10) });
  if (f.type === 'score') q.answer = [parseInt(f.m, 10), parseInt(f.o, 10)];
  if (f.type === 'typed' || f.type === 'hints') { const near = list(f.near); Object.assign(q, { accept: list(f.accept), near, tests: { pos: [], neg: near } }); }
  if (f.type === 'hints') q.clues = f.clues.map((x) => x.trim()).filter(Boolean);
  if (f.type === 'order') q.items = f.items.map((x) => x.trim()).filter(Boolean).map((t) => ({ id: rid(), t }));
  return q;
}
export function fromEngine(q) {
  if (!q || !Object.hasOwn(KIND, q.type)) throw new Error('יש שאלה מסוג לא מוכר');
  const f = blank(q.type), pad = (a, n) => [...a, ...Array(Math.max(0, n - a.length)).fill('')];
  Object.assign(f, { text: q.text || '', explain: q.explain || '', source: q.source || '', source2: q.source2 || '' });
  if (q.options) { f.opts = pad(q.options, 4); f.ans = q.answer; }
  if (q.type === 'image') { f.image = /^qimg:/.test(q.image || '') ? q.image : ''; f.reveal = /^qimg:/.test(q.revealImage || '') ? q.revealImage : ''; }
  if (q.type === 'year') f.year = String(q.answer);
  if (q.type === 'score') [f.m, f.o] = q.answer.map(String);
  if (q.accept) { f.accept = q.accept.join(', '); f.near = (q.near || []).join(', '); }
  if (q.clues) f.clues = pad(q.clues, 3);
  if (q.items) f.items = pad(q.items.map((x) => x.t), 4);
  return f;
}

/* ───── בדיקה לפי הכללים: err חוסם שמירה, warn רק מזכיר ───── */
export function check(qs) {
  const err = qs.map(() => []), warn = qs.map(() => []), all = [];
  qs.forEach((f, i) => {
    const e = err[i], o = f.opts.map((x) => x.trim());
    if (!f.text.trim()) e.push('חסרה שאלה');
    if (['mc', 'image'].includes(f.type)) { if (o.some((x) => !x)) e.push('צריך 4 תשובות'); if (!(f.ans >= 0 && f.ans < o.length)) e.push('לא סומנה התשובה הנכונה'); }
    if (f.type === 'image' && !f.image) e.push('חסרה תמונה');
    if (f.type === 'year' && !/^\d{4}$/.test(f.year.trim())) e.push('חסרה שנה');
    if (f.type === 'score' && !(/^\d+$/.test(f.m.trim()) && /^\d+$/.test(f.o.trim()))) e.push('חסרה תוצאה');
    if (['typed', 'hints'].includes(f.type)) { if (!list(f.accept).length) e.push('חסרות תשובות שמתקבלות'); if (!list(f.near).length) e.push('חסרים שמות קרובים שלא מתקבלים'); }
    if (f.type === 'hints' && f.clues.filter((x) => x.trim()).length !== 3) e.push('צריך 3 רמזים');
    if (f.type === 'order' && f.items.filter((x) => x.trim()).length < 3) e.push('צריך 3 או 4 אירועים');
    if (!f.explain.trim()) e.push('חסר הסבר');
    e.push(...sourceProblems({ text: f.text.trim(), source: f.source.trim(), source2: (f.source2 || '').trim() })); // §976
    if (f.text.trim().length > LONG) warn[i].push(`השאלה ארוכה (${f.text.trim().length} תווים). מומלץ עד ${LONG}`);
    if (f.explain.trim() && !/^\s*★/m.test(f.explain)) warn[i].push('אין בהסבר שורת רגע (★)');
  });
  // §951 (רמי בוחר את השאלות): 3 סוגים שונים = המלצה, לא חסימה
  if (new Set(qs.map((f) => f.type)).size < 3) warn[0]?.push('פחות מ-3 סוגים שונים של שאלות בחידון');
  if (!err.flat().length && !all.length) { try { validateQuestions(qs.map(toEngine)); } catch (x) { const m = /^שאלה (\d): ([\s\S]*)$/.exec(x.message); if (m) err[m[1] - 1].push(m[2]); else all.push(x.message); } }
  return { err, warn, all, ok: !err.flat().length && !all.length };
}

/* ───── הדבקה: המבנה שנשלח ל-ChatGPT, או engine-import.json ───── */
const KEYS = [['num', /^מספר/], ['level', /^רמה/], ['type', /^סוג/], ['accept', /^(?:חלופות|תשובות שמתקבלות)/], ['opts', /^תשובות/], ['ans', /^ה?תשובה(?: ה?נכונה)?/], ['near', /^שמות קרובים/], ['clues', /^רמזים/], ['items', /^אירועים/], ['explain', /^הסבר/], ['source2', /^מקור שני/], ['source', /^מקור(?:ות)?/], ['text', /^(?:ה?שאלה|נוסח)(?!\s*\d)/]];
const parts = (s, re) => String(s || '').split(re).map((x) => x.trim().replace(/[,;]$/, '').trim()).filter(Boolean);
const numbered = (s) => parts(s, /(?:^|\s)\d{1,2}[.)]\s+/);
const bare = (x) => x.replace(/^["״”“]|["״”“]$/g, '').trim();
const url = (s) => /https?:\/\/[^\s)\]>]+/.exec(s || '')?.[0] || '';
const urls = (s) => String(s || '').match(/https?:\/\/[^\s)\]>]+/g) || [];
export function parseText(raw) {
  const t = String(raw || '').trim(); if (!t) throw new Error('לא הודבק טקסט');
  const js = t.replace(/^```\w*\s*|```$/g, '').trim();
  if (/^[[{]/.test(js)) {
    let j; try { j = JSON.parse(js); } catch { throw new Error('מה שהודבק לא תקין'); }
    const qs = Array.isArray(j) ? j : j.questions; if (!Array.isArray(qs)) throw new Error('לא נמצאו שאלות'); return qs.map(fromEngine);
  }
  const blocks = []; let cur = null, k = null;
  for (const l0 of t.split(/\r?\n/)) {
    const l = l0.replace(/\*\*|__|`/g, '').replace(/^[#>\s]+/, '').trim(); if (!l || /^-{3,}$/.test(l)) continue;
    if (/^שאלה\s*(?:מספר\s*)?\d+\s*[:.–-]?\s*$/.test(l)) { cur = null; k = null; continue; }
    const s = l.replace(/^[-•]\s+/, ''), c = s.indexOf(':'), hit = c > 0 && c < 60 && KEYS.find(([, re]) => re.test(s.slice(0, c)));
    if (hit) { k = hit[0]; if (!cur || k in cur) blocks.push(cur = {}); cur[k] = s.slice(c + 1).trim(); } else if (cur && k) cur[k] += `\n${l}`;
  }
  const qs = blocks.filter((b) => b.type || b.text); if (!qs.length) throw new Error('לא זיהיתי שאלות. צריך את המבנה שמופיע בהנחיות');
  return qs.map((b) => {
    const at = (x) => (b.type || '').indexOf(KIND[x]), type = Object.keys(KIND).filter((x) => at(x) >= 0).sort((x, y) => at(x) - at(y))[0] || (b.clues ? 'hints' : b.opts ? 'mc' : 'typed'), f = blank(type), a = bare((b.ans || '').trim());
    Object.assign(f, { text: (b.text || '').replace(/\n/g, ' '), explain: b.explain || '', source: url(b.source), source2: url(b.source2) || urls(b.source)[1] || '' });
    if (type === 'mc' || type === 'image') {
      const o = parts(b.opts, /(?:^|\s)[אבגדABCD][.)]\s+/).slice(0, 4), m = /^([אבגד])(?:[.)׳']|\s|$)/.exec(a), txt = bare(a.replace(/^[אבגדABCD][.)]\s*/, ''));
      const right = o.find((x) => x === txt) || (m && o[AB.indexOf(m[1])]);
      for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } // שהנכונה לא תהיה תמיד באותו מקום
      f.opts = [...o, '', '', '', ''].slice(0, 4); f.ans = right ? f.opts.indexOf(right) : -1;
    }
    if (type === 'year') f.year = /\d{4}/.exec(a)?.[0] || '';
    if (type === 'score') { const m = /(\d{1,2})\s*[:\-–]\s*(\d{1,2})/.exec(a); if (m) { f.m = m[1]; f.o = m[2]; } }
    if (type === 'typed' || type === 'hints') { f.accept = [...new Set([a, ...list(b.accept).map(bare)].filter(Boolean))].join(', '); f.near = list(b.near).map(bare).join(', '); }
    if (type === 'hints') f.clues = [...numbered(b.clues), '', '', ''].slice(0, 3);
    if (type === 'order') f.items = [...numbered(b.items || b.ans), '', '', '', ''].slice(0, 4);
    return f;
  });
}

export const brief = (m, where) => `אני מכין חידון לאוהדי מכבי תל אביב לפני המשחק: מכבי תל אביב מול ${m.opponent}, ${m.competition}, ${where}.
תכתוב בדיוק 5 שאלות לפי הכללים האלה:

1. כל שאלה קשורה גם למכבי תל אביב וגם ל${m.opponent}: מפגשים ביניהן, משחקים בלתי נשכחים, שחקנים ומאמנים שהיו בשתיהן. לא שאלה כללית על אחת מהן.
2. שאלות 1 ו-2 קלות (רמה 1), שאלות 3 ו-4 בינוניות (רמה 2), שאלה 5 קשה (רמה 3).
3. לפחות 3 סוגים שונים של שאלות.
4. שאלה קצרה, עד ${LONG} תווים. הקהל הוא אוהדי מכבי מגיל 13. בלי עלבונות, אלימות, פציעות או טרגדיות.
5. תשובה אחת ברורה, שלא תשתנה עד המשחק.
6. לכל שאלה קישור למקור שבו כתובה העובדה: אתר המועדון, ויקיפדיה, ההתאחדות או ONE. תפתח את הדף ותוודא. אם אין מקור, או ששני מקורות סותרים, תוותר על השאלה. לא להמציא.
7. שאלה על "ראשון", "יחיד", "שיא" או "מעולם" צריכה שני מקורות שונים שאומרים את אותו דבר. אם יש רק אחד, תוותר עליה.

סוגי השאלות:
בחירה - 4 תשובות סבירות מאותו תחום, אחת נכונה.
שנה - האוהד מקליד שנה מדויקת.
תוצאה - תמיד מכבי:היריבה, בסיום 90 דקות.
הקלדה - האוהד מקליד שם. לצרף כתיבים שמתקבלים ושמות קרובים שלא מתקבלים.
רמזים - 3 רמזים מהכללי לספציפי, והאוהד מקליד שם. גם כאן כתיבים ושמות קרובים.
סידור - 3 או 4 אירועים מהמוקדם למאוחר, לפחות שנה בין אחד לשני.

תחזיר רק את השאלות, כל אחת במבנה הזה בדיוק, בלי השורות שלא שייכות לסוג:
מספר: 1
רמה: 1
סוג: בחירה
שאלה: ...
תשובות לבחירה: א. ... ב. ... ג. ... ד. ...
התשובה הנכונה: ...
חלופות שמתקבלות: ..., ...
שמות קרובים שלא מתקבלים: ..., ...
רמזים: 1. ... 2. ... 3. ...
אירועים לסידור: 1. ... 2. ... 3. ...
הסבר: ★ משפט קצר שמחזיר את האוהד לרגע
- עובדה קצרה
- עוד עובדה קצרה
מקור: https://...
מקור שני: https://... (רק בשאלה על ראשון, יחיד, שיא או מעולם)`;

/* ───── §944 שיתוף להתייעצות עם חברים: טקסט מוכן לוואטסאפ. ans = עם התשובות והמקורות. only = שאלה אחת (אינדקס) ───── */
const HOW = { mc: 'אמריקאית, 4 תשובות', year: 'מקלידים שנה', score: 'בוחרים תוצאה', typed: 'מקלידים שם', hints: '3 רמזים, ומקלידים שם', order: 'מסדרים מהמוקדם למאוחר', image: 'תמונה ו-4 תשובות' };
export function shareText(qs, m, { ans = false, only = null } = {}) {
  const one = (f, i) => {
    const q = [`*שאלה ${i + 1}* (${LV[i]?.[0] || ''}, ${HOW[f.type]})`, f.text.trim() || 'עוד אין נוסח'], o = f.opts.map((x) => x.trim()), its = f.items.map((x) => x.trim()).filter(Boolean);
    if (['mc', 'image'].includes(f.type)) o.forEach((x, j) => x && q.push(`${AB[j]}. ${x}`));
    if (f.type === 'hints') f.clues.filter((x) => x.trim()).forEach((x, j) => q.push(`רמז ${j + 1}: ${x.trim()}`));
    if (f.type === 'order') [...its].sort((a, b) => a.localeCompare(b, 'he')).forEach((x) => q.push(`- ${x}`)); // לפי א-ב, שלא יגלה את הסדר
    if (ans) {
      const a = { mc: () => o[f.ans], image: () => o[f.ans], year: () => f.year, score: () => f.m !== '' && f.o !== '' && `מכבי ${f.m}, היריבה ${f.o}`, order: () => its.join(' ← ') }[f.type] || (() => list(f.accept)[0]);
      q.push(`תשובה: ${a() || 'עוד אין'}`); if (f.source.trim()) q.push(`מקור: ${f.source.trim()}`); if ((f.source2 || '').trim()) q.push(`מקור שני: ${f.source2.trim()}`);
    }
    return q.join('\n');
  };
  const l = qs.map(one);
  return `*חידון המכביסטים: ${isDerby(m.opponent) ? 'הדרבי' : `מכבי מול ${m.opponent}`}*${ans ? '\nעם התשובות, לא להעביר הלאה' : ''}\n\n${only == null ? l.join('\n\n') : l[only]}`;
}
