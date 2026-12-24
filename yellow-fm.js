// ══ §1000 Yellow FM: שירי אליפות, שירים ודיסקים, כתבות והיסטוריה (הפודקאסטים עצמם ב-podcasts.html) ══
// חמישה כפתורים. הכול מנגן דרך הנגן המוטמע של יוטיוב. לפי התנאים שלו: הסרטון תמיד גלוי (לפחות 200 על 200), שום דבר לא מעליו,
// בלי הורדה, בלי קול לבד ובלי ניגון ברקע. שם נותן החסות מוצג רק בכפתור הפודקאסטים, לא במסכי היוטיוב (fm-config.js).
// podcasts.html קורא ל-YZFM.top(tab) ול-YZFM.html(tab), וממלא את YZFM.on: draw, tab(שם), play (לעצור את הפודקאסט).
(function () {
'use strict';
const ic = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  play: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>`,
  mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  cup: ic('<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5v1A3.5 3.5 0 0 0 8 10.5M16 6h3.5v1a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8.5 20.5h7"/>'),
  disc: ic('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>'),
  note: ic('<path d="M9 17.5V5.5l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>'),
  film: ic('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5v5l4.5-2.5z"/>'),
  x: ic('<path d="M6 6l12 12M18 6L6 18"/>'), down: ic('<path d="M6 9l6 6 6-6"/>', 18).replace('<svg ', '<svg class="f-chev" '),
  pause: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.4" height="15" rx="1.4"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.4"/></svg>',
  prev: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 5.4v13.2a1 1 0 0 1-1.55.83L8 13v5.5a1.2 1.2 0 0 1-2.4 0v-13a1.2 1.2 0 0 1 2.4 0V11l9.45-6.43A1 1 0 0 1 19 5.4z"/></svg>',
  skip: f => `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g${f ? ' transform="matrix(-1 0 0 1 24 0)"' : ''}><path d="M12 4a8.5 8.5 0 1 1-8.2 6.3M12 4l3-2.5M12 4l3 2.5"/></g><text x="12" y="15.4" text-anchor="middle">10</text></svg>`,
  list: ic('<path d="M4 6h16M4 12h16M4 18h10"/>', 18), big: ic('<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>', 19), side: ic('<path d="M4 4v16M14 6l-6 6 6 6M8 12h13"/>', 19),
  foot: ic('<circle cx="12" cy="12" r="9"/><path d="M12 8l3.8 2.8-1.5 4.4H9.7l-1.5-4.4zM12 3v5M20.6 9.5l-4.8 1.3M17.3 19.3l-3-4.1M6.7 19.3l3-4.1M3.4 9.5l4.8 1.3"/>'),
  bask: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.7 5.6c3.6 3.6 3.6 9.2 0 12.8M18.3 5.6c-3.6 3.6-3.6 9.2 0 12.8"/>'),
};
const thumb = (id, q = 'mqdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;

// כל רשימה: [מזהה יוטיוב, שם, שורה מתחת, שנה]. f = כדורגל, b = כדורסל
const DATA = {
  champ: {
    f: [
      ['tTZoWFO5DxU', 'רכבת לילה צהובה', 'איזי', '2024'], ['6ZECKuLIRmw', 'תנו כבוד לאלופה', 'ניר בנילוש ואלירן אביטל', '2024'], 
      ['FUUS9ov8DXA', 'צהוב עולה זה מכבי', 'חנן בן ארי', '2019'], ['WLxthO2l19k', 'השדים הצהובים', 'יהודה אביאל', '2019'], 
      ['hT6lSWXySJo', 'כולם מכבי תל אביב', 'תמיר גל', '2015'], 
      ['818VFg21v6w', 'מנגינת הניצחון', 'אלירן אביטל והפאנטיקס', '2014'], ['3lAgZbxP5HA', 'בשבילכם בכל מקום', 'אלירן אביטל והפאנטיקס', '2014'], 
      ['5hLO0cGvSs0', 'צהוב עולה', 'אתניקס', '2013'], ['qHxVOGopq5w', 'צהוב עולה (סה לה וי)', 'קובי פרץ', '2013'], ['hJ75a5ddtnw', 'לאלופה נריע', 'אלירן אביטל', '2013'], ['wiI1iafjdXM', 'שיר האליפות ה-20', 'תמיר גל', '2013'], ['08V0z69lXB4', 'אלופת המדינה', 'תמיר גל', '2013'], ['YbzGnQtAYII', 'השדים הצהובים', 'יהודה אביאל וראובן המלאך', '2013'], 
      ['pWyX4RsGJeY', 'שיר האליפות', 'מושיק עפיה ואילנה אביטל', '2003'], ['59-xbVn9XQU', 'מכבי תל אביב', 'יהודה אביאל', '2003'],
      ['ZsUta1S5TBU', 'הנשמה הצהובה שלי', 'שחקני מכבי, שיר הגביע', '2001'],
      ['QrYPXk6_v80', 'צהוב עולה זה מכבי', 'אתניקס', '1996'], ['YOEDeE2_zwU', 'אוך יא רבי זאת מכבי', 'סטלוס', '1996'], ['AkB87vKvS3Q', 'שיר האליפות', 'שלומי שבת, מרגלית צנעני, אורנה ומשה דץ', '1995'], ['X6Lzj8vyzG4', 'יאללה יא מכבי', 'סטלוס', '1992'], ['anIN-DerJcw', 'מכבי שלנו', "ג'קי אלקיים", '1977'], ['h6Aiqh8I3C8', 'יש אליפות', 'מולי אורן ושחקני מכבי', '1973'],
    ],
    b: [
      ['nLdlNmcJGhE', 'הקבוצה של חיי', 'אנתוני פארקר ושחקני מכבי', '2005'], ['tBgo9dZhf60', 'הלב שלי מכבי', 'שיר אליפות אירופה', '2005'], ['1_C3yXMVzKk', 'מדינה צהוב לובשת', 'חגי חן ומומי משה נמימי', '2004'], ['YVc-pxIFMCs', 'שיר אליפות אירופה', 'הזכייה בפריז', '2001'], ['_IurKjHwXQQ', 'מכבי שלנו', "ג'קי אלקיים", '1977'],
    ],
  },
  sing: {
    f: [['QK1O0lIUK_Q', 'מי כמוך באלים', 'פיטר רוט'], ['c5VfAtufgnc', 'הכל בשביל מכבי', 'עדן אריאל, מחרוזת'], ['p0E2vJjQ7Jo', 'אבי יקר', "תמיר גל, לזכר אבי כהן ז\"ל"]],
    b: [['FcX2O5Es0sE', 'גופיה מספר 9', "חיים משה, למיקי ברקוביץ'"], ['GJh7ucQ9RU4', 'הנשמה הצהובה שלי', 'המנון האוהדים, לפי שיר של שלומי שבת'], ['EgkU7tjaRRk', 'שיר העלייה למגרש', 'מכבי תל אביב כדורסל']],
  },
  // האיבר האחרון = התמונה בשורה: פריים מהסרטון עצמו, ובשניים שאין בהם תמונה של נמני - פריים מסרטון אחר עליו
  nimni: { f: [['uLxonYktffg', 'תודה על כל הזכרונות', 'כלא 6 ואביעד בוטא', '', 'uLxonYktffg/hq3'], ['wA1vfQnjv3A', 'הסמל שלי', 'ראובן המלאך', '', 'QNghzWPIC9s/hq1'], ['kkjP6nqd8eY', 'כמה יפים היו אותם ימים', 'יהודה אביאל', '', '_Hq0j20-bt8/hq2'], ['QmgLDHl--a4', 'אבי נמני', 'דורון רוקח', '', 'QmgLDHl--a4/hq1']] },
  neu: { f: [['Oc6Uzdv6-k8', 'המדים הצהובים', 'השיר החדש לכבוד 120 שנה']] },
  d1: { f: [['KI5cXzlus9U', 'שנים רבות'], ['pTNzcyHDeiw', 'צהוב כחול'], ['2v5z_1iYLvQ', 'אני אוהב אותך כל כך מכבי'], ['3ALRp6txOM4', 'לכל החיים אני שלך'], ['hKzVTaRfOmI', 'לא כידונים'], ['HPZUrUAfBZ0', 'אומרים שנדפקתי'], ['w-WAg0x9xAo', 'סוף סוף את כאן'], ['2k09YWLarcE', 'רק מכבי'], ['-S4_ImEBhk8', 'אין שום דבר שאני אוהב יותר'], ['HW2m6cok8sQ', 'הסיפור שלנו מתחיל']] },
  d2: { f: [['6S5I-03Qu40', 'אני צועק בכל הכוח'], ['5SSA04J87aU', 'כל חיי'], ['g0tEG_xkqFE', 'כל פעם מחדש אני בא אלייך'], ['qMY8IVZbN0k', 'אין דבר יותר חשוב ממך'], ['vomQkjgx1yg', 'כל השבוע מחכה'], ['EnuPz-ZSFQg', 'בכל הארץ'], ['Ti5nvhmsRQc', 'רק את אהובתי מכבי'], ['5wHqoPWvG88', 'סתכלו לי בעיניים'], ['36qfoY2jVew', 'מהיום שבו נולדתי'], ['vb5RUJuFGek', 'ניסיתי כבר תרופות']] },
  d3: { f: [['bnooPB8D2FI', 'שער 11 שר בקול'], ['snOShOQkgBA', 'אני מודה'], ['BaTb-aWt1k4', 'לכל מקום שאת צועדת'], ['fdAIHoO5w74', 'העיר תל אביב'], ['Gbh5pNq-C5g', 'את הגרון קורע'], ['vU0JTu9riPU', 'מכבי לך נשבע'], ['WgwwlzowkX0', 'ניסיתי כבר תרופות'], ['fczD0KJeT08', 'אצעד איתך'], ['xJkd6DQVQjQ', 'ללב נכנסת'], ['HfovdO-Uy_E', 'כל שבת חוגגים']] },
  hist: {
    f: [['dat6wKIvh9Q', '120 שנים של מכבי', 'מכבי תל אביב · 4 דקות'], ['W6LFLE2_mWg', 'ניצחת איתי הכל', 'המסע לאליפות 2025 · 5 דקות'], ['TLr2oa2-UJk', 'הדרבי הגדול מכולם', 'מכבי דוקו · 2013/14 · 15 דקות'], ['cKWDFZntMWc', 'בחזרה לעונת 2000/01', 'מכבי דוקו · 17 דקות'], ['pkV3umc3W5c', 'גמר הגביע הגדול מכולם', 'מכבי דוקו · 17 דקות'], ['R3y98GwD-eg', 'סרט האליפות 2012/13', 'מכבי תל אביב · 50 דקות'], ['wFgyQWZgyW0', 'אבי נמני - הסרט', '2008 · 48 דקות'], ['ocmT_o_H4xo', 'סיפור צהוב', 'מאחורי הקלעים, 1993/94 · 44 דקות']],
    b: [['hWyYpVF-d8A', 'על המפה', 'הניצחון הצהוב של 1977 · 13 דקות'], ['zkDsDaFzHHk', 'טל ברודי: "אנחנו במפה"', 'הריאיון המקורי, 1977 · 2 דקות'], ['A-E43Au8HUc', 'הגמר הראשון', 'מול וארזה, 1977 · 9 דקות'], ['JDR9-HKisWg', 'באוטובוס עם גיבורי 1977', 'חמישים שנה אחרי · 4 דקות'], ['u5aQYvThIWM', 'הסדרה מול פאף בולוניה', 'מאחורי הקלעים, 2000 · 11 דקות'], ['D-AETVWsx3k', 'הגמר בפריז', 'מול פנאתינייקוס, 2001 · 12 דקות'], ['T44ijSraSlY', "נס ז'לגיריס", 'השלשה של דרק שארפ, 2004 · 10 דקות'], ['xyDDPeazuIY', 'סימפוניה בצהוב', 'הסרט של היורוליג, באנגלית · 41 דקות'], ['CNLLD3D9RY8', 'הגמר במילאנו', 'מול ריאל מדריד, 2014 · 8 דקות']],
  },
  story: { f: [['2kNlGMaNsY4', 'ערב עירוני', 'יוסי בנאי'], ['QK1O0lIUK_Q', 'מי כמוך באלים', 'פיטר רוט']], b: [['FcX2O5Es0sE', 'גופיה מספר 9', 'חיים משה'], ['sDqu0Ck7tAM', 'גופיה מספר 9', 'ממשחק הפרידה, 1995']] },
  rino: { f: [['Yw9ubcykh98', 'השחקן ה-12', 'דין וחשבון, 2004 · 14 דקות'], ['MhtEiUZ3QeU', 'צהובים - פרק 1', '2005 · שעה ו-3 דקות'], ['VewG6l3uWk0', 'צהובים - פרק 2', '2005 · שעה ו-6 דקות'], ['9IDxP3h6kPA', 'צהובים - פרק 3', '2005 · שעה ו-5 דקות'], ['UW6a8RhfIiQ', 'צהובים - פרק 4', '2005 · שעה ו-5 דקות']] },
};
const FROM = { d1: 'שער 11 שר בקול', d2: 'זה אני ואת מכבי', d3: 'עשו באלגן' }, FILMS = ['hist', 'rino', 'story']; // בסרטים לא עוברים לבד לבא
const $ = id => document.getElementById(id), on = { draw() {}, tab() {}, play() {} };
let sport = 'f', asc = true, cur = null;
const open = new Set();
const S = q => FROM[q] || q === 'neu' ? 'f' : sport;   // היציע באולפן: בלי בחירת ענף
const L = (q, s = S(q)) => { const l = DATA[q][s] || []; return q === 'champ' && asc ? [...l].sort((a, b) => a[3] - b[3]) : l; };

const go = `<i class="f-go">${I.play()}</i>`, at = (q, i) => `data-fm="play" data-q="${q}" data-i="${i}"`;
const one = (q, x, i, lead = '') => `<button class="f-row" ${at(q, i)}>${lead}<div class="f-tx"><b dir="auto">${x[1]}</b>${x[2] ? `<span>${x[2]}</span>` : ''}</div>${go}</button>`;
const pic = x => `<img class="f-th" src="${x[4] ? `https://i.ytimg.com/vi/${x[4]}.jpg` : thumb(x[0])}" alt="" loading="lazy">`;
const list = q => `<div class="f-list">${L(q).map((x, i) => one(q, x, i, pic(x))).join('')}</div>`;
const head = (t, p) => `<div class="f-sec-h"><h2>${t}</h2>${p ? `<p>${p}</p>` : ''}</div>`;
const disc = (q, m, c) => { const on = open.has(q); return `<section class="f-disc"><div class="f-hd"><div class="f-cov"><img src="${thumb(c, 'hqdefault')}" alt=""></div><div><h3>${FROM[q]}</h3><div class="f-m">${m}</div><button class="f-all" ${at(q, 0)}>${I.play(15)}לנגן הכל</button></div></div>
  <button class="f-more" data-fm="open" data-k="${q}" aria-expanded="${on}">${on ? 'לסגור את רשימת השירים' : 'לראות את השירים'}${I.down}</button>${on ? L(q).map((x, i) => one(q, x, i, `<div class="f-no">${i + 1}</div>`)).join('') : ''}</section>`; };

// שירי אליפות: ציר זמן לפי שנים
function champs() {
  const all = L('champ').map((x, i) => [x, i]), ys = [...new Set(all.map(a => a[0][3]))], of = y => all.filter(a => a[0][3] === y);
  const h = head(sport === 'f' ? 'שירי אליפות' : 'שירי אליפות בכדורסל', `${all.length} שירים, מ-${asc ? ys[0] : ys.at(-1)} עד ${asc ? ys.at(-1) : ys[0]}`).replace(/<\/div>$/, `<button class="f-sort" data-fm="sort">${asc ? 'מתחיל מהקלאסיקות. להתחיל מהחדשים?' : 'מתחיל מהחדשים. להתחיל מהקלאסיקות?'}</button></div>`);
  return h + `<div class="f-tl">${ys.map(y => { const a = of(y), k = 'y' + sport + y, on = open.has(k), few = a.length > 4 && !on ? a.slice(0, 3) : a; return `<section><div class="f-y">${y}</div><div class="f-box">${few.map(([x, i]) => one('champ', x, i)).join('')}${a.length > 4 ? `<button class="f-more" data-fm="open" data-k="${k}" aria-expanded="${on}">${on ? 'להציג פחות' : `עוד ${a.length - 3} שירים מ-${y}`}${I.down}</button>` : ''}</div></section>`; }).join('')}</div>`;
}
const sing = () => head('זמרים שרים מכבי') + list('sing') + (sport === 'f' ? head('שרים לאבי נמני') + list('nimni') : '');
const songs = () => head('היציע שר באולפן', "שירים ודיסקים שהחבר'ה שלנו הקליטו") + `<section class="f-disc f-newc"><div class="f-hd"><div class="f-cov"><img src="${thumb(L('neu')[0][0], 'hqdefault')}" alt=""></div><div><span class="f-tag">חדש</span><h3>${L('neu')[0][1]}</h3><div class="f-m">${L('neu')[0][2]}</div><button class="f-all" ${at('neu', 0)}>${I.play(15)}לנגן</button></div></div></section>`
    + disc('d3', 'טראנס · 2023 · 10 שירים', 'bnooPB8D2FI') + disc('d2', 'שער 11 · 2024 · 10 שירים', '6S5I-03Qu40') + disc('d1', 'הדיסק של הפאנטיקס · 10 שירים', 'YWX4sSNHgiU');
const STORY = {
  f: ['מי כמוך באלים', 'איך שיר של יוסי בנאי הגיע ליציע', [['1934', 'נתן אלתרמן כותב', 'השיר "ערב עירוני" מתפרסם לראשונה.'], ['1987', 'יוסי בנאי שר', 'יוני רכטר הלחין, ובנאי הקליט את "ערב עירוני" באלבום שלו.'], ['ביציע', 'האוהדים כותבים מילים חדשות', 'על אותה מנגינה נולד "מי כמוך באלים", השיר שנפתח ב"בלב יש רק קבוצה אחת".'], ['2023', 'פיטר רוט מקליט', 'הקהל חזר למגרשים בזמן המלחמה, ומכבי הוציאה גרסה חדשה. יוני רכטר ונתן סלור, הנכד של אלתרמן, אישרו.']], ['המקור', 'גרסת מכבי']],
  b: ['גופיה מספר 9', "השיר שנכתב למיקי ברקוביץ'", [['1995', 'אהוד מנור כותב', "קובי אשרת הלחין. השיר נכתב לכבוד הפרישה של מיקי ברקוביץ'."], ['28.12', 'חיים משה שר לו', 'במשחק הפרידה ביד אליהו, מכבי מול נבחרת אירופה.']], ['השיר', 'מההיכל']],
};
const story = () => { const [t, p, st, lb] = STORY[sport]; return `<section class="f-story"><div class="f-st"><h3>${t}</h3><p>${p}</p></div><div class="f-steps">${st.map(x => `<div><em>${x[0]}</em><b>${x[1]}</b>${x[2]}</div>`).join('')}</div><div class="f-pair">${L('story').map((x, i) => `<button ${at('story', i)}><img src="${thumb(x[0])}" alt=""><b>${I.play(14)}${lb[i]}</b><span>${x[1]}, ${x[2]}</span></button>`).join('')}</div></section>`; };
function hist() {
  const h = L('hist'), on = open.has('h' + sport), rest = on ? h.slice(1) : h.slice(1, 5), b = h[0];
  return head('רגעים וסיפורים') + `<button class="f-big" ${at('hist', 0)}><div class="f-im"><img src="${thumb(b[0], 'hqdefault')}" alt=""><i class="f-go">${I.play(24)}</i></div><b>${b[1]}</b><span>${b[2]}</span></button><div class="f-list">${rest.map((x, i) => one('hist', x, i + 1, pic(x))).join('')}<button class="f-more" data-fm="open" data-k="h${sport}" aria-expanded="${on}">${on ? 'להציג פחות' : `עוד ${h.length - 5} סרטים`}${I.down}</button></div>`
    + head('הסיפור מאחורי השיר') + story() + (sport === 'f' ? head('הסרטים של רינו צרור') + list('rino') : '');
}
const TABS = { pods: ['פודקאסטים', I.mic], songs: ['היציע שר באולפן', I.disc, songs], champ: ['שירי אליפות', I.cup, champs], sing: ['זמרים שרים מכבי', I.note, sing], hist: ['כתבות והיסטוריה', I.film, hist] };
// שורת החסות בבאנר: רק במסכים שב-YZ_FM_SPONSOR_TABS (fm-config.js). במסך שכולו יוטיוב אסור, ושם נשאר רווח ריק כדי שהכותרת לא תזוז במעבר
const sponsor = tab => !window.YZ_FM_SPONSOR ? '' : !(window.YZ_FM_SPONSOR_TABS || []).includes(tab) ? '<div class="f-by">&nbsp;</div>' : `<div class="f-by">בחסות ${String(window.YZ_FM_SPONSOR).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';')}</div>`;
const top = tab => `<div class="fm"><div class="f-hero"><h1><img src="images/categories/cassette-navy.svg" width="37" height="26" alt="">Yellow FM</h1><p>הקול של מכבי</p>${sponsor(tab)}</div><nav class="f-nav" aria-label="מה שומעים">${Object.entries(TABS).map(([k, v]) => `<button data-fm="tab" data-v="${k}" aria-pressed="${k === tab}"><i>${v[1]}</i>${v[0]}</button>`).join('')}</nav></div>`;
const html = tab => { api(); setTimeout(mark); return top(tab) + `<div class="fm">${tab === 'songs' ? '' : `<div class="f-sport" role="group" aria-label="ענף">${[['f', 'כדורגל', I.foot], ['b', 'כדורסל', I.bask]].map(([k, t, i]) => `<button data-fm="sport" data-v="${k}" aria-pressed="${k === sport}">${i}${t}</button>`).join('')}</div>`}${TABS[tab][2]()}</div>`; };
function mark() { document.querySelectorAll('.fm [data-q]:not(.f-all)').forEach(r => r.setAttribute('aria-current', !!cur && cur.s === S(r.dataset.q) && r.dataset.q === cur.q && L(cur.q)[r.dataset.i][0] === cur.l[cur.i][0])); }

document.body.insertAdjacentHTML('beforeend', `<section id="fmp" hidden aria-label="נגן Yellow FM">
  <div class="f-h"><div><b id="fmPt" dir="auto"></b><span class="f-s" id="fmPs"></span></div><button class="f-x" data-fm="min" aria-label="הקטנת הנגן"></button><button class="f-x" data-fm="close" aria-label="סגירת הנגן">${I.x}</button></div>
  <div class="f-gr" aria-hidden="true"></div>
  <div id="fmVid"></div>
  <div class="f-ct" id="fmCt"><button data-fm="prev">${I.prev}<span></span></button><button data-fm="back" aria-label="10 שניות אחורה">${I.skip(0)}<span>אחורה</span></button><button class="f-mo" data-fm="close" aria-label="סגירת הנגן">${I.x}</button><button class="f-mo" data-fm="min" aria-label="הגדלת הנגן">${I.big}</button><button class="f-pp" data-fm="toggle"></button><button data-fm="fwd" aria-label="10 שניות קדימה">${I.skip(1)}<span>קדימה</span></button><button data-fm="next">${I.prev.replace('<svg ', '<svg style="transform:scaleX(-1)" ')}<span></span></button><button class="f-mo" data-fm="tuck" aria-label="להסתיר בצד (השיר נעצר)">${I.side}</button></div>
  <div id="fmNx" aria-live="polite"></div>
  <button id="fmQb" data-fm="queue" aria-controls="fmQ"></button><div id="fmQ" hidden></div>
</section><button id="fmTab" data-fm="untuck" aria-label="להחזיר את הנגן" hidden>${ic('<path d="M9 5l7 7-7 7"/>', 26)}</button>`);

/* ── נגן ── ה-iframe נוצר בתוך הלחיצה עצמה, בלי לחכות ל-iframe_api (כשחיכינו וההורדה נכשלה, הלחיצה הראשונה הלכה לאיבוד).
   כשהקובץ מגיע הוא מתחבר, ונותן 10 שניות, השהיה ומעבר לשיר הבא. לא נוגעים ב-onYouTubeIframeAPIReady: הנגן של הפודקאסטים משתמש בו. */
let fr = null, yt = null, ready = false, st = -1, t1 = 0, t2 = 0, asked = 0, qOpen = false, back = false;
const size = () => { document.body.style.setProperty('--fmh', (tucked() ? 0 : $('fmp').offsetHeight) + 'px'); place(); };
function api() {
  if (window.YT?.Player) return hook(); if (Date.now() - asked < 8000) return; asked = Date.now();
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { s.remove(); asked = 0; if (fr) setTimeout(api, 2000); }; document.head.append(s);
  const w = setInterval(() => { if (window.YT?.Player) { clearInterval(w); hook(); } else if (Date.now() - asked > 15000) clearInterval(w); }, 150);
}
const Q = () => cur.l; // התור כמו שהיה על המסך ברגע הלחיצה
function hook() {
  if (!fr || yt || !window.YT?.Player) return; const f = fr;
  yt = new YT.Player(f, { events: {
    onReady: () => { if (f !== fr) return; ready = true; st = yt.getPlayerState(); ui(); },
    onError: () => { if (f === fr) say(`הסרטון לא נטען כאן. <a href="https://www.youtube.com/watch?v=${Q()[cur.i][0]}" target="_blank" rel="noopener">פתיחה ביוטיוב</a>`); },
    onStateChange: e => { if (f !== fr) return; st = e.data; if (st === 1 && tucked()) yt.pauseVideo();   // מוסתר ובאמצע טעינה: לא מתחיל לנגן מאחור
      if (st === 1) { clearTimeout(t1); clearTimeout(t2); say(); } ui(); if (st === 0 && !FILMS.includes(cur.q) && cur.i < Q().length - 1) play(cur.q, cur.i + 1, cur.s, cur.l); } } });
}
const say = h => { const n = cur && Q()[cur.i + 1]; $('fmNx').innerHTML = h || (n ? `הבא: ${n[1]}${n[2] && !FILMS.includes(cur.q) ? ' - ' + n[2] : ''}` : ''); size(); };
// רשימת התור בתוך הנגן: לבחור כל שיר בדיסק בלי לחזור לעמוד
function queue() {
  const n = Q().length, on = qOpen && n > 1, b = $('fmQb'), film = FILMS.includes(cur.q); b.hidden = n < 2; b.setAttribute('aria-expanded', on); $('fmp').classList.toggle('f-q', on);
  b.innerHTML = `${I.list}${on ? 'לסגור את הרשימה' : film ? 'כל הסרטים' : FROM[cur.q] ? 'כל השירים בדיסק' : 'כל השירים'}${I.down}`;
  $('fmQ').hidden = !on; $('fmQ').innerHTML = !on ? '' : Q().map((x, i) => `<button data-fm="pick" data-i="${i}" aria-current="${i === cur.i}"><em>${i + 1}</em><span dir="auto">${x[1]}${x[2] ? `<small>${x[2]}</small>` : ''}</span></button>`).join('');
  if (on) { const k = $('fmQ').children[cur.i]; $('fmQ').scrollTop = k.offsetTop - ($('fmQ').clientHeight - k.offsetHeight) / 2; } size();
}
function ui() {
  const n = Q().length, p = st === 1 || st === 3, b = a => $('fmCt').querySelector(`[data-fm=${a}]`);
  $('fmCt').classList.toggle('f-one', n < 2); b('prev').disabled = !cur.i; b('next').disabled = cur.i === n - 1;
  ['back', 'fwd', 'toggle'].forEach(a => { b(a).disabled = !ready; });
  b('toggle').innerHTML = p ? I.pause : I.play(26); b('toggle').setAttribute('aria-label', p ? 'השהיה' : 'ניגון');
}
function play(q, i, s = S(q), l = L(q, s)) {
  on.play(); cur = { q, i, s, l }; const x = Q()[i], film = FILMS.includes(q);
  $('fmPt').textContent = x[1]; $('fmPs').textContent = [x[2] || FROM[q], x[3]].filter(Boolean).join(' · ');
  $('fmCt').querySelector('[data-fm=prev]').lastChild.textContent = film ? 'הסרט הקודם' : 'השיר הקודם'; $('fmCt').querySelector('[data-fm=next]').lastChild.textContent = film ? 'הסרט הבא' : 'השיר הבא';
  $('fmp').hidden = false; tuck(false); document.body.classList.add('fm-on'); st = 3; queue();
  if (yt && ready) yt.loadVideoById(x[0]);
  else {
    yt = null; ready = false; fr = document.createElement('iframe'); fr.title = 'סרטון יוטיוב'; fr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; fr.allowFullscreen = true; fr.referrerPolicy = 'strict-origin-when-cross-origin';
    fr.src = `https://www.youtube.com/embed/${x[0]}?autoplay=1&playsinline=1&rel=0&hl=he&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    $('fmVid').replaceChildren(fr); hook();
  }
  say('טוען...'); ui(); mark(); clearTimeout(t1); clearTimeout(t2);
  t1 = setTimeout(() => { if (ready && [-1, 5].includes(yt.getPlayerState())) yt.playVideo(); }, 2500); // נתקע לפני ההתחלה - עוד ניסיון אחד
  t2 = setTimeout(() => { if (ready && yt.getPlayerState() === 1) say(); else say('לא התחיל? לוחצים על הסרטון עצמו'); }, 6000);
}
function close() { clearTimeout(t1); clearTimeout(t2); fr = yt = null; ready = false; cur = null; $('fmVid').replaceChildren(); $('fmp').hidden = true; tuck(false); qOpen = false; document.body.classList.remove('fm-on'); mark(); }
const jump = n => { const d = yt.getDuration() || 0; yt.seekTo(Math.max(0, Math.min(d - 1, yt.getCurrentTime() + n)), true); };
/* ── נגן קטן ── חלון שגוררים לכל מקום. החץ (או גרירה אל מחוץ למסך) מצמיד אותו לצד: הסרטון לא נראה, ולכן השיר נעצר (תנאי יוטיוב: אין ניגון
   כשהנגן מוסתר), והלשונית מחזירה אותו לאותה שנייה. מזיזים רק עם left/top - העברת ה-iframe בעץ הייתה טוענת אותו מחדש. */
const P = $('fmp'), isMin = () => P.classList.contains('f-min'), tucked = () => P.classList.contains('f-tuck');
let px = 10, py = 1e4, side = 'l';
function place() {
  if (!isMin()) { P.style.left = P.style.top = ''; return; }
  const w = P.offsetWidth, h = P.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, px)), y = Math.max(66, Math.min(innerHeight - h - 10, py));
  P.style.left = x + 'px'; P.style.top = y + 'px'; P.classList.toggle('f-rs', side === 'r');
}
function minUi() { const m = isMin(); P.querySelector('.f-h [data-fm=min]').innerHTML = I.down.replace('class="f-chev"', ''); $('fmTab').hidden = !tucked(); if (m) qOpen = false; if (cur) { queue(); ui(); } else size(); }
function tuck(v, s) {
  if (v === tucked()) return; const t = $('fmTab');
  if (v) { side = s || side; back = st === 1 || st === 3; clearTimeout(t1); clearTimeout(t2); if (ready) yt.pauseVideo(); else return; const y = P.getBoundingClientRect(); t.style.top = Math.round(y.top + y.height / 2 - 36) + 'px'; t.className = 'f-' + side; }
  P.classList.toggle('f-tuck', v); t.hidden = !v; size(); if (v) t.focus({ preventScroll: true });
}
let dg = null, dragged = 0;
P.addEventListener('pointerdown', e => { if (!isMin() || e.button) return; const b = P.getBoundingClientRect(); dg = { id: e.pointerId, x: e.clientX, y: e.clientY, l: b.left, t: b.top, on: false }; });
addEventListener('pointermove', e => {
  if (!dg || e.pointerId !== dg.id) return; const dx = e.clientX - dg.x, dy = e.clientY - dg.y;
  if (!dg.on) { if (Math.hypot(dx, dy) < 7) return; dg.on = true; P.classList.add('f-drag'); try { P.setPointerCapture(dg.id); } catch {} }
  P.style.left = (dg.l + dx) + 'px'; P.style.top = Math.max(66, Math.min(innerHeight - P.offsetHeight - 10, dg.t + dy)) + 'px';
});
const drop = e => {
  if (!dg || e.pointerId !== dg.id) return; const d = dg; dg = null; if (!d.on) return; P.classList.remove('f-drag'); dragged = Date.now();
  const b = P.getBoundingClientRect(), out = b.left < 0 ? -b.left : b.right > innerWidth ? innerWidth - b.right : 0;
  py = b.top; px = b.left + b.width / 2 < innerWidth / 2 ? 10 : innerWidth - b.width - 10; side = px === 10 ? 'l' : 'r'; if (Math.abs(out) > b.width / 3) tuck(true, side); place();
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
/* יציאה מהאפליקציה: הטלפון עוצר את הסרטון, ולפעמים בלי להודיע לנו, ואז הכפתור נשאר על "השהיה" והלחיצה הראשונה לא עושה כלום.
   בחזרה בודקים אם הזמן באמת מתקדם, ואם לא - כפתור הפעלה ושורה שמסבירה. לא מפעילים לבד. */
let was = false, wn = 0;
document.addEventListener('visibilitychange', async () => {
  const my = ++wn; if (!cur || !ready) return; if (document.hidden) { was = was || st === 1 || st === 3; return; }
  const f = fr, t = yt.getCurrentTime(); await new Promise(r => setTimeout(r, 900)); if (my !== wn || f !== fr || !ready) return; const w = was; was = false;
  if (Math.abs(yt.getCurrentTime() - t) > .2) return; if (st === 1 || st === 3) st = 2; ui(); if (w && !tucked()) say('נעצר כשיצאת. לוחצים על ההפעלה, וממשיכים מאותה נקודה');
});
document.addEventListener('click', e => {
  if (Date.now() - dragged < 250 && P.contains(e.target)) return;   // סוף גרירה הוא לא לחיצה
  const b = e.target.closest('[data-fm]'); if (!b) return; const d = b.dataset, a = d.fm, redo = sel => { on.draw(); document.querySelector(sel)?.focus({ preventScroll: true }); };
  if (a === 'tab') { on.tab(d.v); document.querySelector(`.f-nav [data-v=${d.v}]`)?.focus({ preventScroll: true }); }
  else if (a === 'sport') { sport = d.v; redo(`.f-sport [data-v=${sport}]`); }
  else if (a === 'open') { open.has(d.k) ? open.delete(d.k) : open.add(d.k); redo(`[data-k=${d.k}]`); }
  else if (a === 'sort') { asc = !asc; redo('.f-sort'); }
  else if (a === 'play') play(d.q, +d.i);
  else if (a === 'close') close();
  else if (a === 'min') { P.classList.toggle('f-min'); minUi(); }
  else if (a === 'untuck') { tuck(false); if (back && ready) yt.playVideo(); }
  else if (!cur) return;
  else if (a === 'tuck') tuck(true);
  else if (a === 'queue') { qOpen = !qOpen; queue(); }
  else if (a === 'pick') { if (+d.i !== cur.i) play(cur.q, +d.i, cur.s, cur.l); else if (ready) yt.playVideo(); $('fmQ').querySelector(`[data-i="${d.i}"]`)?.focus({ preventScroll: true }); }
  else if (a === 'prev') play(cur.q, cur.i - 1, cur.s, cur.l); else if (a === 'next') play(cur.q, cur.i + 1, cur.s, cur.l);
  else if (!ready) return;
  else if (a === 'back') jump(-10); else if (a === 'fwd') jump(10);
  else if (a === 'toggle') st === 1 || st === 3 ? yt.pauseVideo() : yt.playVideo();
});
addEventListener('resize', () => { if (cur) size(); });
minUi();
window.YZFM = { on, top, html, has: t => !!TABS[t]?.[2], stop() { if (cur) close(); } };
})();
