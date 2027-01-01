// §1081 "דף הבית": כרטיס הליגה בדף הבית והעסקים בתוך הליגה. כל המתגים והמספרים במסך אחד (רמי, 1.1).
// נשמר ב-settings/predictions.home, ישירות מהדפדפן של המנהל (חוקי Firestore: מנהל בלבד), עם שורה ביומן. בלי שרת.
import { cfgOf, HOME_LIM } from '../engine/homecard.mjs';
export const HOME_LBL = { home_sizes: 'כרטיס הליגה משנה גודל', home_none: 'ביקורים בכרטיס גדול, לא רשום', home_idle: 'ביקורים בכרטיס גדול, רשום שלא שיחק', home_hours: 'שעות לפני הסגירה', home_promo: 'עסקים בתוך הליגה', home_promoBig: 'ביקורים בכרטיס גדול, הטבה בליגה', home_seed: 'ספירה התחלתית של ביקורים' };
export const HOME_CSS = `.pzh-t{width:100%;border-collapse:collapse;font-size:14px}.pzh-t td{padding:9px 0;border-top:1px solid var(--line);vertical-align:top}.pzh-t tr:first-child td{border-top:0}.pzh-t td:first-child{width:38%;font-weight:700;padding-inline-end:12px}.pz .pzh-n button:disabled{opacity:.35;cursor:default}.pzh-n b{font-size:20px}.pzh-n i{font-style:normal;font-size:13px;color:var(--ink3);min-width:44px}.pz a.pzh-a{display:flex;align-items:center;justify-content:center;text-decoration:none;color:var(--ink)}.pzh-off{opacity:.55}`;
export function createHomeCfg({ btn, draw, run, openSheet, save }) {
  let F = null; // מספרים שעוד לא נשמרו
  const cur = (O) => cfgOf(O.settings.home), val = (O) => ({ ...cur(O), ...F }), dirty = (O, ...ks) => { const c = cur(O); return !!F && ks.some((k) => k in F && F[k] !== c[k]); };
  const vis = (n) => (n === 1 ? 'ביקור אחד' : n === 2 ? '2 ביקורים' : `${n} ביקורים`);
  const sw = (k, on, t, s) => `<div class="pz-r"><span><b>${t}</b><br><span class="pz-note">${s}</span></span><button class="pz-sw" role="switch" aria-checked="${on}" aria-label="${t}" data-a="hcSw" data-k="${k}"></button></div>`;
  const num = (k, v, t, s, u) => `<div class="pz-r"><span><b>${t}</b><br><span class="pz-note">${s}</span></span><span class="pz-step pzh-n"><button data-a="hcNum" data-k="${k}" data-d="1" aria-label="להגדיל: ${t}"${v >= HOME_LIM[k][1] ? ' disabled' : ''}>+</button><b aria-live="polite">${v}</b><button data-a="hcNum" data-k="${k}" data-d="-1" aria-label="להקטין: ${t}"${v <= HOME_LIM[k][0] ? ' disabled' : ''}>-</button><i>${u}</i></span></div>`;
  const tbl = (rows) => `<table class="pzh-t">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`;
  function view(O) {
    const c = cur(O), v = val(O), bar = (...ks) => (dirty(O, ...ks) ? `<div class="pz-two">${btn('hcSave', 'שמירת המספרים', 'main')}${btn('hcUndo', 'ביטול')}</div>` : '');
    return `<div class="pz-card"><div class="pz-h">הגודל של כרטיס הליגה</div>
      ${sw('sizes', c.sizes, 'הכרטיס משנה גודל לפי האוהד', c.sizes ? 'דלוק: גדול כשיש סיבה, שורה אחת כשאין' : 'כבוי: כולם רואים את הכרטיס הרגיל. רק מי שהשלים ניחוש וחידון רואה שורה אחת')}
      <div class="${c.sizes ? '' : 'pzh-off'}">${num('none', v.none, 'לא רשום לליגה', 'כמה ביקורים הכרטיס גדול. אחר כך שורה, וביקור גדול אחד בכל מחזור חדש', 'ביקורים')}
      ${num('idle', v.idle, 'רשום, עוד לא שיחק', 'כמה ביקורים הכרטיס גדול בכל מחזור', 'ביקורים')}
      ${num('hours', v.hours, 'חוזר לגדול לפני הסגירה', 'כמה שעות לפני האתגר שנסגר ראשון, למי שעוד לא שיחק', 'שעות')}</div>${bar('none', 'idle', 'hours')}</div>
      <div class="pz-card"><div class="pz-h">מה האוהד רואה בדף הבית</div>${c.sizes ? tbl([
        ['לא רשום', `${vis(v.none)}: הכרטיס המלא. אחר כך שורה עם "להצטרף"`], ['רשום, עוד לא שיחק', `${vis(v.idle)} בכל מחזור: הכרטיס הרגיל. אחר כך שורה עם "כנסו לשחק". ${v.hours} שעות לפני הסגירה שוב גדול`],
        ['השלים אתגר אחד', 'האתגר שנשאר ברוחב מלא, ומתחתיו שורה עם מה שנשמר. לא קטן'], ['באמצע שני אתגרים', 'הכרטיס הרגיל'], ['השלים הכול', 'שורה: "השלמת הכול" ודירוגים'], ['ננעל, בוטל או אין משחק', 'שורה שמסבירה מה קורה'],
      ]) : tbl([['השלים הכול', 'שורה אחת'], ['כל השאר', 'הכרטיס הרגיל']])}<div class="pz-note" style="margin-top:8px">ביקור = הכרטיס נראה על המסך לפחות שנייה. חזרה בתוך חצי שעה היא אותו ביקור. הגודל נקבע בתחילת ביקור ולא מתחלף מול העיניים.</div></div>
      <div class="pz-card"><div class="pz-h">העסקים בתוך הליגה</div>${sw('promo', c.promo, 'להציג עסקים בליגה', c.promo ? 'דלוק: ההטבה הבלעדית והכר את העסק, בארבעה מקומות' : 'כבוי: אין עסקים בליגה. הקרוסלה בדף הבית ממשיכה כרגיל')}
      <div class="${c.promo ? '' : 'pzh-off'}">${num('promoBig', v.promoBig, 'ההטבה במסך הליגה', 'כמה ביקורים היא כרטיס, ואחר כך שורה. מי שפתח אותה רואה שורה', 'ביקורים')}</div>${bar('promoBig')}
      ${c.promo ? `<div style="margin-top:10px">${tbl([['מסך הליגה', 'ההטבה הבלעדית'], ['סוף החידון', 'ההטבה הבלעדית'], ['סוף הניחוש', 'הכר את העסק'], ['סיכום המחזור', 'הכר את העסק']])}</div>` : ''}
      <div class="pz-note" style="margin-top:8px">התוכן מגיע מהקרוסלה: שם, תמונה, תאריכים ולבבות. מחליפים שם, וזה מתחלף גם כאן.</div><a class="pz-btn pzh-a" href="admin-carousel.html">לעריכת הקרוסלה</a></div>
      <div class="pz-note" style="margin:0 2px 12px">שינוי כאן מגיע לכל אוהד בפתיחה הבאה של דף הבית, ונרשם ביומן.</div>`;
  }
  const put = (O, patch, msg) => { const c = cur(O), next = cfgOf({ ...c, ...patch }), ch = Object.fromEntries(Object.keys(next).filter((k) => next[k] !== c[k]).map((k) => [`home_${k}`, next[k]])); return Object.keys(ch).length ? run(() => save(next, ch), msg) : null; };
  const SURE = { sizes: [['לכבות את שינוי הגודל?', 'כולם יחזרו לראות את הכרטיס הרגיל.', 'כיבוי'], ['להדליק את שינוי הגודל?', 'מהפתיחה הבאה של דף הבית, הכרטיס של הליגה יהיה גדול או שורה אחת, לפי מה שכל אוהד כבר עשה. הספירה של כולם מתחילה מהביקור הראשון.', 'הדלקה']],
    promo: [['להסיר את העסקים מהליגה?', 'ההטבה הבלעדית והכר את העסק ירדו מכל מסכי הליגה. בקרוסלה בדף הבית הם נשארים.', 'הסרה'], ['להחזיר את העסקים לליגה?', 'ההטבה הבלעדית והכר את העסק יופיעו שוב בארבעת המקומות.', 'החזרה']] };
  return { view, reset: () => { F = null; },
    clicks: (O) => ({
      hcSw: (d) => { const on = !cur(O())[d.k], [title, text, ok] = SURE[d.k][on ? 1 : 0]; openSheet({ title, text, ok, done: () => put(O(), { [d.k]: on }, 'נשמר') }); },
      hcNum: (d) => { const v = val(O())[d.k] + Number(d.d), [a, b] = HOME_LIM[d.k]; if (v < a || v > b) return; F = { ...F, [d.k]: v }; draw(); },
      hcUndo: () => { F = null; draw(); }, hcSave: () => put(O(), F, () => { F = null; return 'המספרים נשמרו'; }),
    }) };
}
