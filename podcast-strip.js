// ══ §860/§957 - הפודקאסטים בדף הבית: רק הבאנר והפריט בתפריט (הרצועה הוסרה לבקשת רמי, 21.12) ══
// קריאה אחת (podcasts/_index). mode: off = סגור · team = מנהלים ומי שסומן בניהול · on = כולם.
// הציור עצמו ב-yzPod (home.html), שזוכר את המצב כדי שהבאנר לא יקפוץ מ"בקרוב" ל"להאזנה". כשל ברשת = נשאר מה שהיה.
import { db, auth } from './firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js';

async function isOpen() {
  const i = await getDoc(doc(db, 'podcasts', '_index')), x = i.exists() ? i.data() : {};
  if (!(x.shows || []).length) return false;
  if (x.mode !== 'team') return x.mode === 'on';
  const u = await new Promise(r => { const off = onAuthStateChanged(auth, v => { off(); r(v); }); });
  if (!u) return false;
  const fan = await getDoc(doc(db, 'podcastFans', u.uid)).then(d => (d.exists() ? d.data() : null)).catch(() => null);
  if (fan && fan.tester === true) return true;
  const m = await getDoc(doc(db, 'members', u.uid)); return m.exists() && m.data().isAdmin === true;
}
isOpen().then(v => window.yzPod(v)).catch(e => console.warn('podcasts banner', e.code || e.message));
