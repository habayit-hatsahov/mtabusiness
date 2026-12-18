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
export const rkHtml = (r, rows, txt, g) => { if (!r?.shared || r.pos == null) return `<i class="rk ${g ? 'g' : ''}" style="font-style:normal">${txt}</i>`; const t = tieOf(rows, r.pos); return `<button class="rk ${g ? 'g' : ''}" data-a="tie:${r.pos}:${t.n}:${t.cut ? 1 : ''}" aria-label="מקום ${r.pos}, משותף. להסבר">${txt}</button>`; };

export function createAvatars(hosts) {
  const path = (id) => `/pred/img?i=${id}`, ok = (id) => /^[0-9a-f]{32}$/.test(id || '') && hosts.length;
  const img = (id, cls = '') => (ok(id) ? `<img class="${cls}" src="${esc(hosts[0] + path(id))}" data-pi="${id}" data-ph="0" alt="" loading="lazy" decoding="async">` : '');
  // act = העיגול לחיץ (החלפת התמונה שלי / דיווח)
  const av = (name, id, { cls = '', act = '', label = '' } = {}) => `<${act ? `button data-a="${act}" aria-label="${esc(label)}"` : 'span aria-hidden="true"'} class="avt ${cls}"><b>${esc(initials(name, /\blg\b/.test(cls)))}</b>${img(id)}</${act ? 'button' : 'span'}>`;
  // כתובת שלא ענתה - הכתובת הבאה (כמו תמונות החידון). נגמרו הכתובות - נשארות האותיות
  const onErr = (e) => { const im = e.target; if (im?.tagName !== 'IMG' || !im.dataset.pi) return; const k = +im.dataset.ph + 1; if (k < hosts.length) { im.dataset.ph = k; im.src = hosts[k] + path(im.dataset.pi); } else im.remove(); };
  return { av, onErr, bg: (id) => img(id, 'bg') };
}

// מהטלפון לתמונה קטנה: מרכז התמונה, JPEG. 192×192 לאוהד, 960×500 לרקע של ליגה. מוריד גם את פרטי המיקום שהמצלמה שומרת בקובץ
export async function shrink(file, W = 192, H = 192, max = 56000) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url;
    await Promise.race([new Promise((y, n) => { im.onload = y; im.onerror = n; }), new Promise((_, n) => setTimeout(n, 15000))]);
    const w = im.naturalWidth, h = im.naturalHeight, s = Math.min(w / W, h / H); if (!s) throw new Error('empty');
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
    g.drawImage(im, (w - W * s) / 2, Math.max(0, (h - H * s) * 0.4), W * s, H * s, 0, 0, W, H); // קצת מעל האמצע: בתמונה לאורך הפנים שם
    for (const q of [0.82, 0.65, 0.45, 0.3]) { const d = c.toDataURL('image/jpeg', q); if (d.length < max) return d; }
    throw new Error('big');
  } catch { throw new Error('התמונה הזאת לא נפתחה. אפשר לנסות תמונה אחרת'); } finally { URL.revokeObjectURL(url); }
}
