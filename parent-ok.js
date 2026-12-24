// §1030 - אישור הורה למי שנרשם לפני 14.12.2026, כשהטופס עוד לא שאל (רמי, 24.12).
// מוצג בדף הבית לחבר מאושר בן 13-17 בלי members.parentOk. "עוד לא" סוגר, והבקשה חוזרת בכניסה הבאה, פעם ביום לכל היותר.
// שום דבר לא נחסם: מי שלא סימן ממשיך להשתמש, והמנהל רואה "חסר אישור הורה" בכרטיס שלו.
const LATER_KEY = 'yz_parentOk_later', DAY = 864e5;

export function ageOf(birthDate, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate || '');
  if (!m) return null;
  return now.getFullYear() - +m[1] - ((now.getMonth() + 1) * 100 + now.getDate() < +m[2] * 100 + +m[3] ? 1 : 0);
}
export function needsParentOk(member, later = 0, now = new Date()) {
  const a = ageOf(member.birthDate, now);
  return member.status === 'approved' && member.parentOk !== true && a !== null && a >= 13 && a < 18 && now - later >= DAY;
}

const CSS = `.pok-ov{position:fixed;inset:0;z-index:420;background:rgba(10,20,40,.5);display:flex;align-items:flex-end;justify-content:center;font-family:'Rubik',sans-serif}
.pok{width:100%;max-width:600px;background:#fff;color:#0A2A66;border-radius:22px 22px 0 0;padding:24px 20px calc(20px + env(safe-area-inset-bottom));direction:rtl;text-align:right;max-height:90dvh;overflow-y:auto}
.pok h2{font-size:22px;font-weight:900;line-height:1.25;margin:0 0 8px}.pok p{font-size:15.5px;line-height:1.55;margin:0 0 16px}
.pok label{display:flex;gap:12px;align-items:center;border:2px solid #0A2A66;border-radius:14px;padding:14px;font-size:16px;font-weight:700;line-height:1.4;cursor:pointer}
.pok label:has(:checked){background:#FFF6CC}.pok input{width:24px;height:24px;flex:none;margin:0;accent-color:#0A2A66}
.pok button{display:block;width:100%;min-height:50px;border:0;border-radius:14px;font:inherit;font-size:16.5px;font-weight:800;color:#0A2A66;cursor:pointer}
.pok .yes{background:#FFD400;margin-top:16px}.pok .yes:disabled{background:#EEF0F5;color:#5B6785;cursor:default}
.pok .no{background:none;font-weight:600;font-size:15px;margin-top:4px}.pok .err{font-size:14.5px;font-weight:700;margin:12px 0 0}
.pok :focus-visible{outline:3px solid #0A2A66;outline-offset:2px}`;

// save() שומר ומחזיר הבטחה. host ו-onDone - לדמו ולבדיקות.
export function openParentOk({ save, host = document.body, onDone = () => {} }) {
  if (document.querySelector('.pok-ov')) return;
  if (!document.getElementById('pokCss')) document.head.append(Object.assign(document.createElement('style'), { id: 'pokCss', textContent: CSS }));
  const ov = document.createElement('div'); ov.className = 'pok-ov';
  ov.innerHTML = `<div class="pok" role="dialog" aria-modal="true" aria-labelledby="pokT">
    <h2 id="pokT">חסר לנו אישור מההורים</h2>
    <p>מגיל 13 עד 17 צריך אישור של הורה כדי להשתמש <span style="white-space:nowrap">ב-Yellow Zone</span>. כשנרשמת עוד לא שאלנו על זה.</p>
    <label><input type="checkbox" id="pokBox"><span>יש לי אישור מהורה להירשם ולהשתמש באפליקציה</span></label>
    <div class="err" role="alert" hidden></div>
    <button type="button" class="yes" disabled>שמירה</button>
    <button type="button" class="no">עוד לא, אשאל את ההורים</button></div>`;
  const $ = (s) => ov.querySelector(s), box = $('#pokBox'), yes = $('.yes'), err = $('.err');
  const close = (r) => { ov.remove(); onDone(r); };
  box.onchange = () => { yes.disabled = !box.checked; };
  $('.no').onclick = () => { try { localStorage.setItem(LATER_KEY, String(Date.now())); } catch (e) {} close('later'); };
  yes.onclick = async () => {
    yes.disabled = box.disabled = true; yes.textContent = 'שומר…'; err.hidden = true;
    try {
      await Promise.race([save(), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 12000))]);
      $('.pok').innerHTML = '<h2 tabindex="-1">תודה, האישור נשמר</h2><p>לא נשאל על זה שוב.</p><button type="button" class="yes" style="margin-top:0">סגירה</button>';
      $('.yes').onclick = () => close('saved'); $('h2').focus();
    } catch (e) {
      console.error('parent ok:', e && (e.code || e.message));
      box.disabled = yes.disabled = false; yes.textContent = 'שמירה';
      err.textContent = 'האישור לא נשמר. אפשר לנסות שוב.'; err.hidden = false;
    }
  };
  host.append(ov); box.focus({ preventScroll: true });
}

export function askParentOk({ member, save }) {
  let later = 0; try { later = +localStorage.getItem(LATER_KEY) || 0; } catch (e) {}
  if (needsParentOk(member, later)) openParentOk({ save });
}
