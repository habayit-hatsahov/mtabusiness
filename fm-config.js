// §1000 Yellow FM: מי רואה, ומי נותן החסות. נטען ב-home.html וב-podcasts.html.
// false = רק מנהלים רואים את Yellow FM, והאוהדים רואים את הפודקאסטים כמו קודם. true = כולם.
window.YZ_FM_OPEN = false;
// §1086 ההשקה, במקום אחד. ריק = אין השקה. כותבים תאריך ושעה, למשל '2027-01-20T18:00:00+02:00', ומאותו רגע Yellow FM פתוח לכולם
// וחלון ההשקה (fm-launch.js) עולה פעם אחת לכל אוהד, ויורד לבד אחרי 14 יום. בלי לגעת בשורה שמעל.
// ⚠️ רק באישור של רמי. להעלות גם את ?v= של הקובץ ב-home.html וב-podcasts.html.
window.YZ_FM_LAUNCH = '';
(function () {
  var from = Date.parse(window.YZ_FM_LAUNCH), now = Date.now();   // ריק או לא תקין = NaN, וכל ההשוואות שקר
  if (now >= from) window.YZ_FM_OPEN = true;
  window.YZ_FM_POP = now >= from && now < from + 14 * 864e5;
})();
// נותן החסות. ריק = לא מוצג כלום. כותבים כאן את שם העסק, והוא מופיע כ"בחסות X" בבאנר בדף הבית (data-fm-sponsor)
// ובבאנר של Yellow FM, רק במסכים שברשימה. לא להוסיף מסך שהתוכן שלו מיוטיוב: יוטיוב אוסר למכור שם חסות.
// 'songs' (היציע שר באולפן) נכנס רק כשכל השירים שם מתנגנים מקבצים, ויש אישור ממי שהקליט.
window.YZ_FM_SPONSOR_TABS = ['pods'];
window.YZ_FM_SPONSOR = '';
// תצוגה מקדימה, רק במחשב הזה: פתוח תמיד (?fan = כמו אוהד), ?sponsor=שם העסק, &files = כאילו הדיסקים כבר מקבצים
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  window.YZ_FM_OPEN = !/[?&]fan\b/.test(location.search);
  window.YZ_FM_POP = /[?&]fmpop\b/.test(location.search);   // &fmpop = חלון ההשקה
  window.YZ_FM_SPONSOR = new URLSearchParams(location.search).get('sponsor') || window.YZ_FM_SPONSOR;
  if (/[?&]files\b/.test(location.search)) window.YZ_FM_SPONSOR_TABS.push('songs');
}
document.querySelectorAll('[data-fm-sponsor]').forEach(function (x) { x.textContent = window.YZ_FM_SPONSOR ? 'בחסות ' + window.YZ_FM_SPONSOR : ''; x.hidden = !window.YZ_FM_SPONSOR; });
// מי שכבר נכנס ל-Yellow FM לא צריך את החלון. בדף עצמו, ולא כשהוא נטען מראש מוסתר מעל דף הבית
if (window.YZ_FM_POP && window.top === window && /\/podcasts(\.html)?$/.test(location.pathname)) try { localStorage.setItem('yz_fm_pop_' + localStorage.getItem('hb_memberId'), '1'); } catch (e) {}
