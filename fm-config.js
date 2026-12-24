// §1000 Yellow FM: מי רואה, ומי נותן החסות. נטען ב-home.html וב-podcasts.html.
// false = רק מנהלים רואים את Yellow FM, והאוהדים רואים את הפודקאסטים כמו קודם. true = כולם.
window.YZ_FM_OPEN = false;
// נותן החסות. ריק = לא מוצג כלום. כותבים כאן את שם העסק, והוא מופיע כ"בחסות X" בבאנר בדף הבית (data-fm-sponsor)
// ובבאנר של Yellow FM, רק במסכים שברשימה. לא להוסיף מסך שהתוכן שלו מיוטיוב: יוטיוב אוסר למכור שם חסות.
// 'songs' (היציע שר באולפן) נכנס רק כשכל השירים שם מתנגנים מקבצים, ויש אישור ממי שהקליט.
window.YZ_FM_SPONSOR_TABS = ['pods'];
window.YZ_FM_SPONSOR = '';
// תצוגה מקדימה, רק במחשב הזה: פתוח תמיד (?fan = כמו אוהד), ?sponsor=שם העסק, &files = כאילו הדיסקים כבר מקבצים
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  window.YZ_FM_OPEN = !/[?&]fan\b/.test(location.search);
  window.YZ_FM_SPONSOR = new URLSearchParams(location.search).get('sponsor') || window.YZ_FM_SPONSOR;
  if (/[?&]files\b/.test(location.search)) window.YZ_FM_SPONSOR_TABS.push('songs');
}
document.querySelectorAll('[data-fm-sponsor]').forEach(function (x) { x.textContent = window.YZ_FM_SPONSOR ? 'בחסות ' + window.YZ_FM_SPONSOR : ''; x.hidden = !window.YZ_FM_SPONSOR; });
