// ══ §860 — רצועת הפודקאסטים בדף הבית ═══════════════════════════════════════════════════════
// קריאה אחת (podcasts/_index). mode: off = לא מוצג · team = מנהלים ומי שסומן בניהול · on = כולם.
// הניגון עצמו ב-podcasts.html; כאן רק הפרק האחרון של כל פודקאסט, לב ומעבר. כשל ברשת = הרצועה לא מופיעה.
import { db, auth } from './firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js';
import { doc, getDoc, setDoc, arrayUnion, arrayRemove, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HEART = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M12 20.2C5.2 15.4 3 12.1 3 8.7A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 9 2.1c0 3.4-2.2 6.7-9 11.5Z"/></svg>';
const PLAY = '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z"/></svg>';
const day = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const when = d => { const n = Math.round((day(Date.now()) - day(d)) / 864e5); return n <= 0 ? 'היום' : n === 1 ? 'אתמול' : n === 2 ? 'לפני יומיים' : n < 7 ? `לפני ${n} ימים` : new Date(d).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: '2-digit' }); };
const CSS = `
.pod-row{display:flex;gap:12px;overflow-x:auto;padding:0 16px 4px;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding:16px}.pod-row::-webkit-scrollbar{display:none}
.pod-c{width:152px;flex:none;scroll-snap-align:start;color:#0A2A66}.pod-c a{color:inherit;text-decoration:none;display:block}.pod-cv{position:relative}.pod-cv img{width:100%;aspect-ratio:1;border-radius:14px;display:block;object-fit:cover}
.pod-c .pod-go{position:absolute;bottom:8px;left:8px;width:44px;height:44px;border-radius:50%;background:#FFD400;display:grid;place-items:center;box-shadow:0 2px 8px rgba(10,42,102,.35)}
.pod-ht{position:absolute;top:8px;left:8px;width:44px;height:44px;border-radius:50%;border:0;padding:0;background:#fff;color:#0A2A66;display:grid;place-items:center;box-shadow:0 2px 8px rgba(10,42,102,.3);cursor:pointer}.pod-ht:has(span:not(:empty)){width:auto;min-width:44px;padding:0 11px;border-radius:99px;display:flex;align-items:center;justify-content:center;gap:5px;font:700 14px Rubik,sans-serif}.pod-ht span:empty{display:none}.pod-ht.on path{fill:#FFD400}
.pod-c b{display:block;font-size:14px;margin-top:8px}.pod-t{font-size:13px;line-height:1.4;color:#3A4C7A;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.pod-m{font-size:12.5px;color:#5F6E90;margin-top:3px}.pod-n{background:#FFD400;color:#0A2A66;font-weight:700;font-size:11.5px;border-radius:6px;padding:1px 6px;margin-inline-end:6px}`;
let fan = null, uid = '';
/* §956 הבאנר הצהוב בדף הבית: "בקרוב" בלי לחיצה, ולמי שהסקשן פתוח לו - קישור לפודקאסטים */
function openBanner() {
  const b = document.querySelector('.pb'); if (!b || b.dataset.on) return; b.dataset.on = 1;
  b.removeAttribute('role'); b.removeAttribute('aria-label'); const pill = b.querySelector('.pb-pill'); if (pill?.lastChild) pill.lastChild.textContent = 'להאזנה';
  b.insertAdjacentHTML('beforeend', '<a href="podcasts.html" aria-label="הפודקאסטים של מכבי" style="position:absolute;inset:0;border-radius:20px"></a>');
}

function draw(shows, likes = {}) {
  openBanner();
  const el = document.getElementById('podSection'); if (!el) return;
  if (!document.getElementById('podCss')) document.head.insertAdjacentHTML('beforeend', `<style id="podCss">${CSS}</style>`);
  // §872 הסדר של הניהול (כמו במסך הפודקאסטים), לא לפי הפרק האחרון
  const L = shows.filter(s => s.last), love = (fan && fan.likeShows) || [];
  el.innerHTML = `<div class="section-header"><div class="section-title">פודקאסטים של אוהדי מכבי</div><div class="section-actions"><a class="see-all" href="podcasts.html">הכל<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m14 6-6 6 6 6"/></svg></a></div></div>
  <div class="pod-row">${L.map(s => { const on = love.includes(s.id); return `<div class="pod-c"><div class="pod-cv"><a href="podcasts.html?show=${encodeURIComponent(s.id)}" aria-label="${esc(s.name)}"><img src="${esc(s.art)}" alt="" loading="lazy"></a><a class="pod-go" href="podcasts.html?open=${encodeURIComponent(s.last.id)}&src=home" aria-label="האזנה: ${esc(s.last.t)}">${PLAY}</a><button data-n="${likes[s.id] || 0}" class="pod-ht ${on ? 'on' : ''}" data-pod="${esc(s.id)}" aria-pressed="${on}" aria-label="לב: ${esc(s.name)}">${HEART}<span>${Math.max(likes[s.id] || 0, on ? 1 : 0) || ''}</span></button></div>
    <b>${esc(s.name)}</b><div class="pod-t" dir="auto">${esc(s.last.t)}</div><div class="pod-m">${Date.now() - new Date(s.last.d) < 48 * 36e5 ? '<span class="pod-n">חדש</span>' : ''}${when(s.last.d)}</div></div>`; }).join('')}</div>`;
  el.style.display = ''; const mi = document.getElementById('menuPodItem'); if (mi) mi.style.display = '';
}
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-pod]'); if (!b || !uid || /^demo_/.test(uid)) return;
  const on = b.getAttribute('aria-pressed') !== 'true', sp = b.querySelector('span'), was = +sp.textContent || 0, paint = v => { b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); sp.textContent = (v === on ? Math.max(0, was + (on ? 1 : -1)) : was) || ''; };
  paint(on);
  try { await setDoc(doc(db, 'podcastFans', uid), { likeShows: on ? arrayUnion(b.dataset.pod) : arrayRemove(b.dataset.pod), updatedAt: serverTimestamp() }, { merge: true }); }
  catch (e) { console.warn('podcast like', e.code); paint(!on); }
});

(async () => {
  try {
    const i = await getDoc(doc(db, 'podcasts', '_index')), x = i.exists() ? i.data() : {};
    if ((x.mode !== 'on' && x.mode !== 'team') || !(x.shows || []).length) return;
    if (x.mode === 'on') draw(x.shows, x.likes);   // מיד, בלי לחכות להתחברות
    const u = await new Promise(r => { const off = onAuthStateChanged(auth, v => { off(); r(v); }); });
    if (!u) return; uid = u.uid;
    fan = await getDoc(doc(db, 'podcastFans', uid)).then(d => (d.exists() ? d.data() : null)).catch(() => null);
    if (x.mode === 'team' && !(fan && fan.tester === true)) {
      const m = await getDoc(doc(db, 'members', uid)); if (!m.exists() || m.data().isAdmin !== true) return;
    }
    draw(x.shows, x.likes);
  } catch (e) { console.warn('podcasts strip', e.code || e.message); }
})();
