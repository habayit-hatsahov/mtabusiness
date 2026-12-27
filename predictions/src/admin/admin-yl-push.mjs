// §1049 לשונית "שליחות": מה הולך להישלח (ולמי), מה נשלח, והנוסח הקבוע של כל קבוצה.
// הנתונים: pushes. שינויים: pushPlan (מחזור אחד) / pushConfig (קבוע). השרת בודק הכול שוב, ומחליט לפי מצב האוהד ברגע השליחה.
import { render, DEFAULT_TEXT } from '../engine/push-text.mjs';
export const GN = { mid: ['התחילו ולא סיימו', 'ניחוש חלקי, או חידון שנעצר באמצע'], needQuiz: ['סיימו ניחוש, חסר חידון', ''], needGuess: ['סיימו חידון, חסר ניחוש', ''], never: ['אף פעם לא שיחקו', 'רשומים לליגה בלי אף מחזור'],
  recent: ['שיחקו לאחרונה ועוד לא התחילו', 'שיחקו באחד משני המחזורים האחרונים'], away: ['לא חזרו', 'פספסו לפחות שני מחזורים. אחרי שתי תזכורות בלי חזרה מפסיקים'] };
const STATE = { planned: ['מתוזמן', 'y'], due: ['יוצא בדקות הקרובות', 'y'], sending: ['בשליחה עכשיו', 'b'], wait: ['סבב שני בהמתנה', 'b'], sent: ['נשלח', ''], cancelled: ['בוטל', ''], off: ['כבוי', ''], late: ['לא יצא', 't'], missed: ['עבר הזמן', ''], noTime: ['אין שעה מתאימה', 't'] };
const SKIP = { complete: 'כבר השלימו', no_token: 'אין להם אפליקציה עם התראות', recent_push: 'קיבלו התראה אחרת ביממה האחרונה', group_off: 'הקבוצה כבויה', rested: 'קיבלו שתי תזכורות ולא חזרו', not_player: 'לא פעילים בליגה' };
export const PUSH_CSS = `
.pzp-g{padding:11px 0;border-top:1px solid var(--line)}.pzp-g>div:first-child{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.pzp-g b.n{font-variant-numeric:tabular-nums;white-space:nowrap}.pzp-g.off{opacity:.6}
.pzp-m{background:var(--soft);border-radius:12px;padding:9px 12px;margin-top:7px;font-size:14px;overflow-wrap:anywhere}.pzp-m b{display:block}
.pz .pzp-lk{font-size:13.5px;text-decoration:underline;color:var(--ink2);min-height:40px;padding:4px 0;margin-inline-end:16px}
.pzp-when{font-size:20px;font-weight:800;margin:2px 0}.pzp-ed{background:var(--tint);border-radius:12px;padding:12px;margin-top:8px}.pzp-ed .pz-chip{background:#fff!important}
.pzp-t{width:100%;border-collapse:collapse;font-size:14px}.pzp-t th{text-align:right;font-size:12.5px;color:var(--ink3);font-weight:600;padding:4px 0}.pzp-t td{padding:7px 0;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}.pzp-t td:not(:first-child),.pzp-t th:not(:first-child){text-align:center;width:17%}`;

export function createPushes({ root, esc, fmt, vs, btn, draw, run, openSheet, toLocal, fromLocal, now }) {
  let E = null, D = null, last = 'body'; // E = עורך פתוח: { id: משחק או null, k, title, body, off }
  const fans = (n) => (n === 1 ? 'אוהד אחד' : `${n} אוהדים`), sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const lk = (a, t, x = '') => `<button class="pzp-lk" data-a="${a}" ${x}>${t}</button>`;
  const msg = (m) => `<div class="pzp-m"><b>${esc(m.title)}</b>${esc(m.body)}</div>`;
  const pill = (s) => `<span class="pz-pill ${STATE[s][1]}">${STATE[s][0]}</span>`;

  /* ── עורך ── */
  function view1(t, id = E?.id, k = E?.k) {
    const u = D.upcoming.find((x) => x.matchId === (id || D.upcoming[0]?.matchId)); if (!u) return { title: t.title, body: t.body };
    return render({ title: t.title || DEFAULT_TEXT[k].title, body: t.body || DEFAULT_TEXT[k].body }, { match: u, quiz: u.quizLockAt ? { lockAt: u.quizLockAt } : null, left: 2, target: k === 'needQuiz' ? 'quiz' : null, now: u.at || D.now });
  }
  const count = (k) => `${E[k].length}/${D.limit[k]}`;
  const editor = () => `<div class="pzp-ed"><div class="pz-f"><label for="pzpT">כותרת <span data-pc="title">${count('title')}</span></label><input id="pzpT" type="text" data-pe="title" maxlength="${D.limit.title}" value="${esc(E.title)}"></div>
    <div class="pz-f"><label for="pzpB">טקסט <span data-pc="body">${count('body')}</span></label><textarea id="pzpB" data-pe="body" maxlength="${D.limit.body}">${esc(E.body)}</textarea></div>
    <div class="pz-l">להוסיף פרט שמתעדכן לבד</div><div class="pz-chips">${[['{מול}', 'היריבה'], ['{מועד}', 'מתי נסגר'], ['{סגירה}', 'שתי שעות הסגירה'], ...(E.k === 'mid' ? [['{חסר}', 'כמה חסר']] : [])].map(([v, t]) => `<button class="pz-chip" data-a="ppTok" data-v="${v}">${t}</button>`).join('')}</div>
    <div class="pz-l" style="margin-top:12px">כך זה ייראה</div><div data-pv>${msg(view1(E))}</div>
    <div class="pz-two">${btn('ppSave', E.id ? 'שמירה למחזור הזה' : 'שמירה', 'main')}${btn('ppClose', 'סגירה')}</div>${lk('ppReset', E.id ? 'חזרה לנוסח הקבוע' : 'חזרה לנוסח המקורי')}</div>`;

  /* ── מה הולך להישלח ── */
  function upcoming(u) {
    const st = u.state, live = ['planned', 'due', 'off', 'late', 'cancelled', 'noTime'].includes(st), id = `data-id="${esc(u.matchId)}"`, total = u.est ? sum(Object.fromEntries(u.groups.filter((g) => g.on).map((g) => [g.k, u.est.n[g.k]]))) : null;
    const when = u.at && !['noTime'].includes(st) ? `<div class="pzp-when">${u.open || u.set ? '' : 'בערך '}${fmt(u.at)}</div>` : '';
    const why = { off: 'התזכורות האוטומטיות כבויות, ולכן שום דבר לא יוצא. זה המועד אם מדליקים.', late: 'התזכורות הודלקו אחרי המועד הזה, ולכן היא לא יוצאת לבד. אפשר לשלוח עכשיו או לבחור שעה.', cancelled: 'התזכורת למחזור הזה לא תצא.', noTime: 'אין שעה מותרת בין פתיחת המשחק לסגירה (לילה או שבת). אפשר לבחור מועד ידנית.', missed: 'נשארו פחות מ-10 דקות לסגירה.', wait: `מי שקיבל התראה אחרת ביממה האחרונה יקבל ב-${u.retryAt ? fmt(u.retryAt) : ''}, אם עוד לא השלים.` }[st] || '';
    const groups = u.groups.map((g) => `<div class="pzp-g ${g.on ? '' : 'off'}"><div><span><b>${GN[g.k][0]}</b>${GN[g.k][1] ? `<br><span class="pz-note">${GN[g.k][1]}</span>` : ''}</span><b class="n">${!g.on ? 'לא יישלח' : u.est ? fans(u.est.n[g.k]) : ''}</b></div>
      ${E && E.id === u.matchId && E.k === g.k ? editor() : `${msg(g.view)}${live ? `${lk('ppEdit', 'שינוי הנוסח למחזור הזה', `${id} data-k="${g.k}"`)}${lk('ppSkip', g.on ? 'לא לשלוח לקבוצה הזאת' : 'להחזיר את הקבוצה', `${id} data-k="${g.k}" data-v="${g.on ? 1 : ''}"`)}${g.custom ? '<span class="pz-note">נוסח מיוחד למחזור הזה</span>' : ''}` : ''}`}</div>`).join('');
    return `<div class="pz-card" data-pu="${esc(u.matchId)}"><div class="pz-h"><span>תזכורת: ${esc(vs(u))}</span>${pill(st)}</div>${when}${why ? `<div class="pz-note">${why}</div>` : ''}
      <div class="pz-note">${u.set ? `מועד שנבחר ידנית. ` : ''}${u.quizLockAt ? `החידון נסגר ${fmt(u.quizLockAt)}, ` : ''}הניחוש ${fmt(u.lockAt)}.${!u.open ? ' המשחק עוד לא פתוח, והמועד יכול לזוז קצת.' : ''}${!u.quizReady ? ' <b>החידון עוד לא אושר, והמועד מחושב מחדש אחרי האישור.</b>' : ''}</div>
      ${live ? `<div class="pz-two">${st === 'cancelled' ? btn('ppBack', 'להחזיר את התזכורת', 'main', id) : btn('ppTime', 'שינוי מועד', '', id)}${st === 'cancelled' ? '' : btn('ppOff', 'ביטול', '', id)}</div>${u.set && st !== 'cancelled' ? lk('ppAuto', 'חזרה למועד הרגיל', id) : ''}${u.open && ['planned', 'late', 'noTime'].includes(st) ? lk('ppNow', 'לשלוח עכשיו', `${id} data-n="${total ?? ''}"`) : ''}` : st === 'wait' ? btn('ppOff', 'לבטל את הסבב השני', '', id) : ''}
      <div class="pz-h" style="margin:14px 0 2px"><span>מי יקבל ומה</span><small>${total == null ? (u.open ? '' : 'המספרים יופיעו כשהמשחק ייפתח') : `${fans(total)}, לפי המצב עכשיו`}</small></div>${groups}
      ${u.est ? `<div class="pz-note" style="margin-top:6px">כל אוהד נבדק שוב ברגע השליחה: מי שהשלים עד אז לא יקבל.${u.est.skip.no_token ? ` עוד ${fans(u.est.skip.no_token)} ביקשו תזכורת אבל אין להם אפליקציה עם התראות.` : ''}</div>` : ''}</div>`;
  }

  /* ── מה נשלח ── */
  function sentAuto(s) {
    const ks = D.seg.filter((k) => s.counts[k]), n = ks.reduce((a, k) => a + s.counts[k].sent, 0), R = s.result, sk = Object.entries(s.skips).filter(([k, v]) => v && SKIP[k]);
    return `<div class="pz-card"><div class="pz-h"><span>תזכורת: ${esc(vs(s))}</span><span class="pz-pill">אוטומטי</span></div><div class="pz-note">${fmt(s.at)} · יצאה ל-${fans(n)}</div>
      ${ks.length ? `<table class="pzp-t"><thead><tr><th>קבוצה</th><th>קיבלו</th>${R ? '<th>פתחו</th><th>שיחקו אחרי</th><th>השלימו אחרי</th>' : ''}</tr></thead><tbody>${ks.map((k) => `<tr><td>${GN[k][0]}</td><td>${s.counts[k].sent}</td>${R ? ['opened', 'played', 'goal'].map((x) => `<td>${R[k]?.[x] ?? 0}</td>`).join('') : ''}</tr>`).join('')}</tbody></table>` : ''}
      ${sk.length ? `<div class="pz-note" style="margin-top:6px">לא נשלח: ${sk.map(([k, v]) => `${SKIP[k]} ${v}`).join(', ')}.</div>` : ''}${R ? '' : '<div class="pz-note">מי שיחק אחרי התזכורת יופיע כאן אחרי שהניחוש ננעל.</div>'}</div>`;
  }
  const sentInbox = (s) => `<div class="pz-card"><div class="pz-h"><span>${s.what === 'results' ? 'סיכום המחזור' : 'הניחושים נפתחו'}: ${esc(vs(s))}</span><span class="pz-pill">אוטומטי, בהודעות באפליקציה</span></div><div class="pz-note">${s.at ? fmt(s.at) + ' · ' : ''}${s.what === 'results' ? 'מי שניחש' : 'כל הרשומים'} · ${fans(s.app)}${s.push ? ` · התראה לטלפון ל-${s.push}` : ' · בלי התראה לטלפון'}</div></div>`;
  const sentManual = (s) => `<div class="pz-card"><div class="pz-h"><span>${esc(s.title) || 'הודעה'}</span><span class="pz-pill">ידני</span></div><div class="pz-note">${s.at ? fmt(s.at) : ''}${s.by ? ` · ${esc(s.by)}` : ''}<br>למי: ${esc(s.who) || 'לא נרשם'} · ${fans(s.total)}${s.push != null ? ` · התראה לטלפון ל-${s.push}` : ' · בלי התראה לטלפון'}</div>${s.body ? `<div class="pzp-m">${esc(s.body)}</div>` : ''}</div>`;

  function view(d) {
    D = d; const soon = d.manual.filter((x) => x.status === 'scheduled'), t = (x) => Date.parse(x.at || 0) || 0;
    const past = [...d.sent, ...d.inbox, ...d.manual.filter((x) => !['scheduled', 'canceled'].includes(x.status))].sort((a, b) => t(b) - t(a)).slice(0, 30);
    return `<div class="pz-card"><div class="pz-r" style="border:0;padding:0"><span><b>תזכורות אוטומטיות</b><br><span class="pz-note">${d.master ? 'דלוק: תזכורת אחת לכל היותר לאוהד בכל מחזור, רק למי שביקש תזכורת בליגה.' : 'כבוי: הליגה לא שולחת שום תזכורת לבד.'}</span></span><button class="pz-sw" role="switch" aria-checked="${d.master}" aria-label="תזכורות אוטומטיות" data-a="ppMaster"></button></div></div>
      <div class="pz-l" style="margin:16px 2px 8px">הולך להישלח</div>
      ${soon.map((s) => `<div class="pz-card"><div class="pz-h"><span>${esc(s.title)}</span><span class="pz-pill y">ידני, מתוזמן</span></div><div class="pzp-when">${s.at ? fmt(s.at) : ''}</div><div class="pz-note">למי: ${esc(s.who)}. לשינוי או ביטול: "הודעות" במרכז הניהול.</div></div>`).join('')}
      ${d.upcoming.map(upcoming).join('') || '<div class="pz-card pz-note">אין משחק קרוב במערכת.</div>'}
      <div class="pz-l" style="margin:16px 2px 8px">נשלח עד עכשיו</div>
      ${past.map((s) => (s.kind === 'auto' ? sentAuto(s) : s.kind === 'inbox' ? sentInbox(s) : sentManual(s))).join('') || '<div class="pz-card pz-note">עוד לא נשלח כלום.</div>'}
      <div class="pz-l" style="margin:16px 2px 8px">הנוסח הקבוע, לכל המחזורים הבאים</div>
      <div class="pz-card">${d.upcoming[0] ? `<div class="pz-note" style="margin-bottom:10px">כאן לדוגמה עם הפרטים של ${esc(vs(d.upcoming[0]))}. היריבה והשעות מתחלפות לבד בכל מחזור.</div>` : ''}${d.config.map((g, i) => `<div class="pzp-g ${g.on ? '' : 'off'}" ${i ? '' : 'style="border:0;padding-top:0"'}><div><span><b>${GN[g.k][0]}</b></span><button class="pz-sw" role="switch" aria-checked="${g.on}" aria-label="${GN[g.k][0]}" data-a="ppGroup" data-k="${g.k}"></button></div>${E && !E.id && E.k === g.k ? editor() : `${msg(view1(g, null, g.k))}${lk('ppEdit', 'עריכה', `data-k="${g.k}"`)}`}</div>`).join('')}</div>`;
  }

  const plan = (id, b, ok) => run({ action: 'pushPlan', matchId: id, ...b }, ok), U = (id) => D.upcoming.find((x) => x.matchId === id);
  const click = {
    ppMaster: () => (D.master ? openSheet({ title: 'לכבות את התזכורות?', text: 'שום תזכורת לא תצא לבד עד שמדליקים שוב.', ok: 'כיבוי', done: () => run({ action: 'settings', patch: { autoPush: false } }, 'התזכורות כבויות') })
      : openSheet({ title: 'להדליק תזכורות אוטומטיות?', text: `מעכשיו התזכורות שמופיעות ב"הולך להישלח" יוצאות לבד במועד שלהן.${D.upcoming[0]?.at && Date.parse(D.upcoming[0].at) > now() ? ` הראשונה: ${esc(vs(D.upcoming[0]))}, ${fmt(D.upcoming[0].at)}.` : ''}`, ok: 'הדלקה', done: () => run({ action: 'settings', patch: { autoPush: true } }, 'התזכורות דלוקות') })),
    ppGroup: (d, el) => { const on = el.getAttribute('aria-checked') !== 'true'; run({ action: 'pushConfig', group: d.k, off: !on }, on ? 'הקבוצה תקבל תזכורות' : 'הקבוצה לא תקבל תזכורות'); },
    ppSkip: (d) => plan(d.id, { group: d.k, off: d.v === '1' }, d.v === '1' ? 'הקבוצה לא תקבל במחזור הזה' : 'הקבוצה הוחזרה'),
    ppOff: (d) => { const rest = U(d.id)?.state === 'wait'; openSheet({ title: rest ? 'לבטל את הסבב השני?' : 'לבטל את התזכורת?', text: rest ? 'מי שעוד לא קיבל לא יקבל. מי שכבר קיבל, קיבל.' : 'אף אחד לא יקבל תזכורת אוטומטית במחזור הזה. אפשר להחזיר עד המועד.', ok: 'ביטול התזכורת', done: () => plan(d.id, { off: true }, 'התזכורת בוטלה') }); },
    ppBack: (d) => plan(d.id, { off: false }, 'התזכורת הוחזרה'), ppAuto: (d) => plan(d.id, { sendAt: null }, 'חזר למועד הרגיל'),
    ppTime: (d) => openSheet({ title: 'מתי לשלוח?', text: `בין 09:00 ל-21:30, לא בשבת, ולפחות חצי שעה לפני הסגירה הראשונה (${fmt(U(d.id).first)}).`, date: toLocal(Math.max(Date.parse(U(d.id).at || 0) || 0, now() + 6e5)), ok: 'שמירת המועד', done: (s) => plan(d.id, { sendAt: fromLocal(s.date) || 'x' }, 'המועד נשמר') }),
    ppNow: (d) => openSheet({ title: 'לשלוח עכשיו?', text: `התזכורת תצא בתוך כמה דקות${d.n ? ` ל-${fans(+d.n)}` : ''}, ואי אפשר לבטל אחרי שהתחילה.${D.master ? '' : ' <b>התזכורות האוטומטיות כבויות, ולכן היא תצא רק אחרי שמדליקים אותן.</b>'}`, ok: 'שליחה', done: () => plan(d.id, { sendNow: true }, 'התזכורת תצא בדקות הקרובות') }),
    ppEdit: (d) => { const g = d.id ? U(d.id).groups.find((x) => x.k === d.k) : D.config.find((x) => x.k === d.k); E = { id: d.id || null, k: d.k, title: g.title, body: g.body }; last = 'body'; draw(); root.querySelector('#pzpT')?.focus(); },
    ppClose: () => { E = null; draw(); },
    ppTok: (d) => {
      const el = root.querySelector(`[data-pe="${last}"]`), a = el.selectionStart ?? E[last].length, b = el.selectionEnd ?? a, v = `${E[last].slice(0, a)}${d.v}${E[last].slice(b)}`;
      if (v.length > D.limit[last]) return; E[last] = el.value = v; el.focus(); el.setSelectionRange(a + d.v.length, a + d.v.length); paint();
    },
    ppSave: () => { const b = { group: E.k, title: E.title, body: E.body }, id = E.id, done = (r) => { E = null; return r; }; run(id ? async () => done(await post({ action: 'pushPlan', matchId: id, ...b })) : async () => done(await post({ action: 'pushConfig', ...b })), 'הנוסח נשמר'); },
    ppReset: () => { const b = { group: E.k, title: '', body: '' }, id = E.id; run(async () => { const r = await post(id ? { action: 'pushPlan', matchId: id, ...b } : { action: 'pushConfig', ...b }); E = null; return r; }, 'הנוסח הוחזר'); },
  };
  let post = null;
  const paint = () => { const v = root.querySelector('[data-pv]'); if (v) v.innerHTML = msg(view1(E)); for (const k of ['title', 'body']) { const c = root.querySelector(`[data-pc="${k}"]`); if (c) c.textContent = count(k); } };
  return { view, click, setApi: (f) => { post = f; }, reset: () => { E = null; }, input: (e) => { const k = e.target.dataset.pe; if (!k || !E) return; E[k] = e.target.value; last = k; paint(); },
    after: (x) => [x.group && GN[x.group]?.[0], x.sendAt && `מועד: ${fmt(x.sendAt)}`, x.sendAt === null && 'חזרה למועד הרגיל', x.off === true && 'לא לשלוח', x.off === false && x.group && 'לשלוח', x.title, x.body].filter(Boolean).join(' · ') };
}
