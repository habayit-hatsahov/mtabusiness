// ליגת הניחושים: בקשה לוורקר, משותף למסך הבית ולמרכז הניהול.
// לא hbApiFetch: שם כתובת שלא ענתה תוך 3.5 שניות נזנחת והבקשה נשלחת שוב לכתובת הבאה. כאן זו פעולה (לפתוח ליגה, לפרסם
// תוצאה), ובקשה איטית שנשלחת פעמיים היא פעולה כפולה. לכן: לכתובת הבאה עוברים רק כשאין תשובה בכלל, אחרי המתנה ארוכה.
export const NET_MSG = 'אין חיבור כרגע. אפשר לנסות שוב בעוד רגע';

export function makeApi({ hosts, path, getIdToken, timeoutMs = 12000 }) {
  let good = 0; // הכתובת שענתה אחרונה - ממנה מתחילים
  // §919 ms = תקרה קצרה לבקשה שרק קוראת (מותר לשלוח שוב לכתובת הבאה). הטוקן עם תקרה - חידוש שנתקע לא משאיר מסך תלוי
  return async function api(body, { ms = timeoutMs } = {}) {
    const idToken = await Promise.race([getIdToken(), new Promise((_, no) => setTimeout(() => no(new TypeError(NET_MSG)), 8000))]);
    for (let k = 0; k < hosts.length; k++) {
      const i = (good + k) % hosts.length, ac = new AbortController(), timer = setTimeout(() => ac.abort(), ms);
      let res, data = null;
      try {
        res = await fetch(hosts[i] + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, idToken }), signal: ac.signal });
        data = await res.json().catch(() => null);
      } catch (e) { clearTimeout(timer); console.warn('pred api', hosts[i], e && e.name); continue; }
      clearTimeout(timer);
      good = i;
      if (res.ok && data) return data;
      const err = new Error((data && data.msg) || 'משהו השתבש. אפשר לנסות שוב'); err.code = data && data.error; err.status = res.status;
      throw err;
    }
    throw new TypeError(NET_MSG); // TypeError = "אין רשת" במסכי הליגה
  };
}
