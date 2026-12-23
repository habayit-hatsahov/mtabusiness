// §1000 Yellow FM: מי רואה, ומי נותן החסות. נטען ב-home.html וב-podcasts.html.
// false = רק מנהלים רואים את Yellow FM, והאוהדים רואים את הפודקאסטים כמו קודם. true = כולם.
window.YZ_FM_OPEN = false;
// נותן החסות. ריק = לא מוצג כלום. כותבים כאן את שם העסק, והוא מופיע בשני מקומות בלבד:
// הבאנר בדף הבית (data-fm-sponsor) ומסך הפודקאסטים (yellow-fm.js). לא במסכי השירים וההיסטוריה: התוכן שם מיוטיוב,
// ויוטיוב אוסר למכור חסות על הנגן או במסך שכל התוכן שלו מגיע ממנו.
window.YZ_FM_SPONSOR = '';
// תצוגה מקדימה, רק במחשב הזה: פתוח תמיד (?fan = כמו אוהד), ?sponsor=שם העסק
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  window.YZ_FM_OPEN = !/[?&]fan\b/.test(location.search);
  window.YZ_FM_SPONSOR = new URLSearchParams(location.search).get('sponsor') || window.YZ_FM_SPONSOR;
}
document.querySelectorAll('[data-fm-sponsor]').forEach(function (x) { x.textContent = window.YZ_FM_SPONSOR ? 'בחסות ' + window.YZ_FM_SPONSOR : ''; x.hidden = !window.YZ_FM_SPONSOR; });
