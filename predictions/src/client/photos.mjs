// Yellow League (§923, רמי 19.12): עיגול עם תמונה ליד כל שם וליד כל ליגת חברים. בלי תמונה - האותיות של השם.
// האותיות תמיד מתחת לתמונה, כך שתמונה שהוסרה או לא נטענה פשוט מגלה אותן.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// "רמי בנטולילה" = רב, "רמי" = ר. סימנים ואימוג'י בתחילת מילה לא נספרים
// two = ליגת חברים: תמיד שתי אותיות, גם כששם הליגה הוא מילה אחת
export const initials = (name, two) => { const w = String(name || '').split(/[\s_\-–]+/).map((x) => x.match(/[\p{L}\p{N}]/gu) || []).filter((x) => x.length); return (two && w.length === 1 ? w[0].slice(0, 2) : w.slice(0, 2).map((x) => x[0])).join('') || '?'; };

// התמונה ליד אוהד בליגה: מה שבחר לליגה הזאת ('' = אותיות), ואם לא בחר - הכללית
export const photoIn = (member, general) => (typeof member?.photo === 'string' ? member.photo : general) || null;

// §923 (רמי): כמה משתתפים באותו מקום - ההסבר בלחיצה על המספר. cut = הרשימה נגמרת (100) לפני שכולם נספרו
export const tieText = (pos, n, cut) => `מקום ${pos} משותף ל${cut ? 'כמה משתתפים' : `-${n} משתתפים`} עם אותו ניקוד`;
export function tieOf(rows, pos) { const n = (rows || []).filter((r) => r.pos === pos).length; return { n, cut: !n || (rows.length >= 100 && rows.at(-1).pos === pos) }; }
// §967 (רמי: "המון באותו מקום, לא נראה טוב"): במקום משותף המספר מופיע רק בשורה הראשונה של הקבוצה; בשאר - תא ריק (עדיין לחיץ להסבר).
// שורה שלא נמצאת ברשימה (השורה שלי מחוץ לטבלה) - תמיד עם מספר
const tieHead = (rows, r) => { const i = rows ? rows.indexOf(r) : -1; return i < 0 || rows.findIndex((x) => x.pos === r.pos) === i; };
// §969 (רמי: "כל אחד והמקום שלו"): שורה עם place (מקום אישי מהשרת) מוצגת במקום הזה, בלי שוויון. בלי place (החידון) - כמו קודם
export const own = (r) => (r && r.place != null ? { ...r, pos: r.place, shared: false } : r);
export const rkHtml = (r, rows, txt, g) => { if (r?.place != null || !r?.shared || r.pos == null) return `<i class="rk ${g ? 'g' : ''}" style="font-style:normal">${txt}</i>`; const t = tieOf(rows, r.pos); const h = tieHead(rows, r); return `<button class="rk ${g ? 'g' : ''}${h ? '' : ' tm'}" data-a="tie:${r.pos}:${t.n}:${t.cut ? 1 : ''}" aria-label="מקום ${r.pos}, משותף. להסבר">${h ? txt : ''}</button>`; };

// §925 (רמי): "ניחש 2:1" מתחת לשם. g = '2:1', או W/D/L כשנבחר רק כיוון
export const guessText = (g) => (/^\d+:\d+$/.test(g || '') ? `ניחש ${g}` : { W: 'ניחש ניצחון', D: 'ניחש תיקו', L: 'ניחש הפסד' }[g] || '');

// §926 (רמי): כל מי שהצטרף מופיע בטבלה של העונה עם 0, עד הניקוד הראשון שלו. g = 'p' / 'q'.
// scored = אורך הטבלה. 100 = הטבלה נחתכה, ואז לא מוסיפים אחריה אפסים. עד 300 שורות, והשאר בחלון השמות
export const ZERO_MAX = 300;
export function zeroRows(ins, g, scored, scoredMe) { if (!ins?.list || scored >= 100) return { rows: [], more: false }; const all = ins.list.filter((x) => !x[g] && !(x.me && scoredMe)), rows = all.slice(0, ZERO_MAX), me = all.find((x) => x.me); if (me && !rows.includes(me)) rows.push(me); return { rows, more: ins.n > ins.list.length || all.length > rows.length }; }

// §928 (רמי): כמה מקומות עלה / ירד מהמחזור הקודם. תמיד כחול, ורק כשיש שינוי
export const delta = (c) => (c ? `<em class="mv${c > 0 ? '' : ' d'}" aria-label="${c > 0 ? 'עלה' : 'ירד'} ${Math.abs(c) === 1 ? 'מקום אחד' : `${Math.abs(c)} מקומות`}">${c > 0 ? '▲' : '▼'}${Math.abs(c)}</em>` : '');
// השינוי בתוך ליגת חברים: המקום עכשיו מול המקום בלי המחזור האחרון. was(u) = הניקוד בלעדיו. אין מחזור קודם = אין שינוי
export function moves(list, val, was) {
  if (!list.some((u) => was(u) > 0)) return {};
  const pos = (f, u) => list.filter((w) => f(w) > f(u)).length;
  return Object.fromEntries(list.map((u) => [u, pos(was, u) - pos(val, u)]));
}

// §927 (רמי): המקום שלי מעל הטבלה של המחזור / החודש, מתוך כל מי שהצטרף (גם מי שעם 0)
// change (§928, רק בעונה): השינוי שלי מהמחזור הקודם, במילים. בשורות של הטבלה הכללית אין חצים (רמי: "יותר מדי")
const moved = (c) => (c ? `<small>${c > 0 ? '▲ עלית' : '▼ ירדת'} ${Math.abs(c) === 1 ? 'מקום אחד' : `${Math.abs(c)} מקומות`} מהמחזור הקודם</small>` : '');
// §929 (רמי: "אל תציג את המספר"): בלי כמה משתתפים יש, רק המקום שלי והשינוי
export const placeLine = (me, of, total, where, change) => (me?.pos ? `<div class="card plm"><b>מקום ${own(me).pos}</b> · <span>${total} נק׳</span>${moved(change)}</div>` : of > 1 ? `<div class="card plm off">עוד אין לך ניקוד ${where}</div>` : '');

export function createAvatars(hosts) {
  const names = {}; // §924 מזהה תמונה -> השם שלידה, לחלון התמונה הגדולה
  const path = (id) => `/pred/img?i=${id}`, ok = (id) => /^[0-9a-f]{32}$/.test(id || '') && hosts.length;
  const img = (id, cls = '') => (ok(id) ? `<img class="${cls}" src="${esc(hosts[0] + path(id))}" data-pi="${id}" data-ph="0" alt="" loading="lazy" decoding="async">` : '');
  // act = העיגול לחיץ (החלפת התמונה שלי). view = לחיצה פותחת את התמונה בגדול, רק כשיש תמונה
  const av = (name, id, { cls = '', act = '', label = '', view = false } = {}) => { if (view && ok(id)) { names[id] = name; act = `pic:${id}`; label = `${name}, לראות את התמונה בגדול`; } return `<${act ? `button data-a="${act}" aria-label="${esc(label)}"` : 'span aria-hidden="true"'} class="avt ${cls}"><b>${esc(initials(name, /\blg\b/.test(cls)))}</b>${img(id)}</${act ? 'button' : 'span'}>`; };
  // כתובת שלא ענתה - הכתובת הבאה (כמו תמונות החידון). נגמרו הכתובות - נשארות האותיות
  const onErr = (e) => { const im = e.target; if (im?.tagName !== 'IMG' || !im.dataset.pi) return; const k = +im.dataset.ph + 1; if (k < hosts.length) { im.dataset.ph = k; im.src = hosts[k] + path(im.dataset.pi); } else im.remove(); };
  return { av, names, onErr, bg: (id) => img(id, 'bg') };
}

// מהטלפון לתמונה קטנה, JPEG. 400×400 לאוהד (נפתחת בגדול בלחיצה, §924), 960×500 לרקע של ליגה. הציור מחדש מוריד גם את פרטי המיקום שהמצלמה שומרת בקובץ
const BAD = 'התמונה הזאת לא נפתחה. אפשר לנסות תמונה אחרת';
const draw = (src, w, h, W, H, x, y, sw, sh) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(src, x, y, sw, sh, 0, 0, W, H); return c; };
// התמונה כולה, עד 1600 פיקסלים בצד הארוך
export async function openPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url;
    await Promise.race([new Promise((y, n) => { im.onload = y; im.onerror = n; }), new Promise((_, n) => setTimeout(n, 15000))]);
    const w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, 1600 / Math.max(w, h)); if (!w || !h) throw new Error('empty');
    return draw(im, w, h, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), 0, 0, w, h);
  } catch { throw new Error(BAD); } finally { URL.revokeObjectURL(url); }
}
// x,y = איזה חלק רואים (0 עד 1), z = הגדלה. ברירת המחדל קצת מעל האמצע: בתמונה לאורך הפנים שם
export function cropPhoto(cv, W, H, max, { x = 0.5, y = 0.4, z = 1 } = {}) {
  const w = cv.width, h = cv.height, s = Math.min(w / W, h / H) / z, c = draw(cv, w, h, W, H, (w - W * s) * x, (h - H * s) * y, W * s, H * s);
  for (const q of [0.82, 0.7, 0.55, 0.4, 0.28]) { const d = c.toDataURL('image/jpeg', q); if (d.length < max) return d; }
  throw new Error(BAD);
}
export const shrink = async (file) => cropPhoto(await openPhoto(file), 400, 400, 78000);

// §924 (רמי): מזיזים את הרקע באצבע בתוך הבאנר עצמו, ומגדילים בפס. pos מתעדכן במקום, והחיתוך נעשה רק בשמירה
export function placer(box, cv, pos, range, W = 960, H = 500) {
  cv.className = 'bg mv'; box.prepend(cv); box.style.touchAction = 'none'; // שהגיליון לא ייגלל בזמן הגרירה
  let sx = 0, sy = 0;
  const paint = () => { // אותה מסגרת של השמירה (960×500) ממלאת את הבאנר, גם כשהבאנר רחב יותר
    const bw = box.clientWidth, bh = box.clientHeight, fw = Math.max(bw, (bh * W) / H), fh = (fw * H) / W, s = Math.max(fw / cv.width, fh / cv.height) * pos.z, w = cv.width * s, h = cv.height * s;
    sx = w - fw; sy = h - fh;
    cv.style.cssText = `width:${w}px;height:${h}px;left:${(bw - fw) / 2 - sx * pos.x}px;top:${(bh - fh) / 2 - sy * pos.y}px`;
  };
  const lim = (v) => Math.min(1, Math.max(0, v)); let at = null;
  box.addEventListener('pointerdown', (e) => { if (at) return; at = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { box.setPointerCapture(e.pointerId); } catch { /* מצביע שכבר שוחרר */ } });
  box.addEventListener('pointermove', (e) => { if (at?.id !== e.pointerId) return; if (sx > 0.5) pos.x = lim(pos.x - (e.clientX - at.x) / sx); if (sy > 0.5) pos.y = lim(pos.y - (e.clientY - at.y) / sy); at.x = e.clientX; at.y = e.clientY; paint(); });
  for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => { at = null; });
  range.addEventListener('input', () => { pos.z = +range.value; paint(); });
  paint();
}
