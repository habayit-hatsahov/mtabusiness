/* §943 הכנת חידון המכביסטים מתוך המשחק: ממלאים שאלה שאלה, או מדביקים את כל החידון בבת אחת. נשמר כטיוטה, ונפתח רק אחרי אישור. */
import { isDerby } from '../engine/derby.mjs';
import { approveBy, quizLockAt, TIMES, timesOf, sourceProblems } from '../quiz/engine.mjs';
import { N, LV, AB, KIND, fresh, toEngine, fromEngine, check, parseText, brief, shareText } from './quiz-text.mjs';

// תמונה: עד 1200 פיקסלים ו-600KB (תקרת השרת)
async function shrink(file) {
  let bmp; try { bmp = await createImageBitmap(file); } catch { throw new Error('הקובץ הזה לא תמונה שאפשר לפתוח'); }
  const c = document.createElement('canvas');
  for (const [max, ql] of [[1200, 0.85], [1200, 0.7], [900, 0.7]]) {
    const r = Math.min(1, max / Math.max(bmp.width, bmp.height)); c.width = Math.round(bmp.width * r); c.height = Math.round(bmp.height * r);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const d = c.toDataURL('image/webp', ql).split(',')[1]; if (d.length * 0.75 < 590 * 1024) return d;
  }
  throw new Error('התמונה גדולה מדי');
}

export const QUIZ_EDIT_CSS = `
.pzq-p{font-size:15.5px;font-weight:700;margin:0 0 8px;white-space:pre-line;overflow-wrap:anywhere}.pzq-o{display:flex;gap:8px;align-items:center;margin-bottom:7px}.pz .pzq-o input[type=radio]{width:26px;height:26px;flex:none;accent-color:#0A2A66;margin:0}.pzq-o input[type=text]{flex:1;min-width:0}
.pzq-l{list-style:none;margin:0 0 8px;padding:0;font-size:14.5px}.pzq-l li{padding:6px 10px;border-radius:9px;background:var(--soft);margin-bottom:4px;overflow-wrap:anywhere}.pzq-l .r{background:var(--y);font-weight:800}
.pz .pzq-paste{min-height:150px}.pzq-s{position:sticky;bottom:0;background:#fff;border-top:1px solid var(--line);padding:8px 4px 10px;z-index:5}`;

export function createQuizEdit({ root, quizApi, esc, fmt, btn, top, draw, go, run, toast, openSheet, closeSheet, toLocal, fromLocal, where, now, share }) {
  let m = null, X = null, E = null, mode = 'view'; // X = מה ששמור בשרת, E = מה שעורכים
  const LS = (id) => `yzQuizEdit_${id}`, read = (id) => { try { return JSON.parse(localStorage.getItem(LS(id)) || 'null'); } catch { return null; } };
  const keep = () => { try { localStorage.setItem(LS(m.id), JSON.stringify({ qs: E.qs, lock: E.lock })); } catch { /* אין מקום - ממשיכים בלי גיבוי מקומי */ } };
  const drop = (id) => { try { localStorage.removeItem(LS(id)); } catch { /* אין */ } };
  const canEdit = () => !X.quiz || ['draft', 'approved'].includes(X.quiz.status);
  function begin() {
    const s = canEdit() ? read(m.id) : null, ok = s?.qs?.length === N, q = X.questions;
    E = { qs: ok ? s.qs : q ? q.map(fromEngine) : fresh(), lock: ok ? s.lock || '' : X.quiz?.lockCustom ? toLocal(X.quiz.lockAt) : '', tried: false, paste: !q && !ok, raw: '', back: ok };
    mode = 'edit';
  }
  async function load(match) {
    const r = await quizApi({ action: 'get', matchId: match.id });
    m = match; X = r; E = null; mode = 'view'; if (!r.quiz) begin();
    return r;
  }
  const lockOf = () => (E?.lock ? fromLocal(E.lock) : null) || quizLockAt(m.kickoff);
  const lockLine = (at) => `החידון נסגר ${fmt(at)}. צריך לאשר אותו עד <b>${fmt(approveBy(at))}</b>, 24 שעות לפני הסגירה.`;

  // §944 התייעצות עם חברים: משתפים את מה שמוצג עכשיו, גם לפני שמירה
  const shown = () => (mode === 'edit' ? E.qs : (X.questions || []).map(fromEngine));
  const shareCard = () => `<div class="pz-card"><div class="pz-h">להתייעץ עם חברים</div><div class="pz-note">שולח את השאלות כטקסט, עם הסוג של כל שאלה. מי שמשחק בליגה עדיף שלא יקבל אותן.</div><div class="pz-two">${btn('qeShare', 'בלי תשובות')}${btn('qeShare', 'עם תשובות', '', 'data-ans="1"')}</div></div>`;
  const shareOne = (i) => `<button class="lnk" data-a="qeShare" data-i="${i}" data-ans="1" aria-label="לשתף את שאלה ${i + 1}">לשתף</button>`;

  /* ── צפייה ואישור ── */
  const answer = (q) => {
    if (q.options) return `<ul class="pzq-l">${q.options.map((o, i) => `<li class="${i === q.answer ? 'r' : ''}">${i === q.answer ? '✓ ' : ''}${esc(o)}</li>`).join('')}</ul>`;
    if (q.items) return `<ul class="pzq-l">${q.items.map((x, i) => `<li>${i + 1}. ${esc(x.t)}</li>`).join('')}</ul>`;
    if (q.type === 'score') return `<ul class="pzq-l"><li class="r">✓ מכבי ${q.answer[0]}, היריבה ${q.answer[1]}</li></ul>`;
    if (q.type === 'year') return `<ul class="pzq-l"><li class="r">✓ ${q.answer}</li></ul>`;
    return `${q.clues ? `<ul class="pzq-l">${q.clues.map((c, i) => `<li>רמז ${i + 1}: ${esc(c)}</li>`).join('')}</ul>` : ''}<ul class="pzq-l"><li class="r">✓ ${esc(q.accept[0])}</li></ul><div class="pz-note">מתקבל גם: ${q.accept.slice(1).map(esc).join(', ') || 'אין'}<br>לא מתקבל: ${(q.near || []).map(esc).join(', ') || 'אין'}</div>`;
  };
  function vView() {
    const z = X.quiz, late = z.status === 'draft' && now() > approveBy(z.lockAt);
    const tm = ['draft', 'approved'].includes(z.status) ? TIMES : timesOf(z); // §976 חידון שנפתח - הזמנים שנחתמו בו
    const link = (u, t) => /^https?:\/\//.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline">${t}</a>` : '';
    const src = (q) => { const p = ['draft', 'approved'].includes(z.status) ? sourceProblems(q) : []; const l = [link(q.source, 'למקור'), link(q.source2, 'למקור השני')].filter(Boolean).join(' · '); return `${l ? `<div class="pz-note">${l}</div>` : ''}${p.length ? `<div class="pz-iss">${p.map(esc).join(' · ')}</div>` : ''}`; };
    const bar = z.status === 'draft' ? `<div class="pz-card"><div class="pz-h">${late ? 'עבר הזמן לאשר' : 'החידון מחכה לאישור'}</div><div class="pz-note">${late ? 'מאשרים עד 24 שעות לפני הסגירה. אם יש עוד זמן למשחק, פותחים עריכה וקובעים סגירה מאוחרת יותר.' : lockLine(z.lockAt)}</div>${late ? '' : btn('qeApprove', 'אישור החידון', 'main')}${btn('qeEdit', 'עריכה')}</div>`
      : z.status === 'approved' ? `<div class="pz-card"><div class="pz-h">החידון אושר</div><div class="pz-note">ייפתח לבד, ונסגר ${fmt(z.lockAt)}. אם עורכים, צריך לאשר שוב.</div>${btn('qeEdit', 'עריכה')}</div>`
        : `<div class="pz-card pz-note">${z.status === 'open' ? 'החידון כבר פתוח לאוהדים' : 'החידון כבר לא פתוח'}, ולכן אי אפשר לשנות את השאלות.</div>`;
    return bar + shareCard() + (X.questions || []).map((q, i) => `<div class="pz-card"><div class="pz-h"><span>שאלה ${i + 1}</span><small>${LV[i]?.[0] || ''} · ${KIND[q.type]} · ${tm[q.type]} שניות · ${shareOne(i)}</small></div><div class="pzq-p">${esc(q.text)}</div>${q.type === 'image' ? '<div class="pz-note" style="margin-bottom:8px">עם תמונה</div>' : ''}${answer(q)}${q.explain ? `<div class="pz-note" style="white-space:pre-line">${esc(q.explain)}</div>` : ''}${src(q)}</div>`).join('');
  }

  /* ── עריכה ── */
  const inp = (i, k, v, l, x = '') => `<div class="pz-f"><label for="qe${i}${k}">${l}</label><input id="qe${i}${k}" type="text" data-qe="${i}.${k}" value="${esc(v)}" ${x}></div>`;
  const area = (i, k, v, l, ph = '') => `<div class="pz-f"><label for="qe${i}${k}">${l}</label><textarea id="qe${i}${k}" data-qe="${i}.${k}" placeholder="${esc(ph)}">${esc(v)}</textarea></div>`;
  const pic = (i, k, l, v) => `<div class="pz-f"><label for="qe${i}${k}">${l}</label>${v ? '<div class="pz-note">יש תמונה שמורה. בחירה חדשה מחליפה אותה.</div>' : ''}<input id="qe${i}${k}" type="file" accept="image/*" data-qef="${i}.${k}"></div>`;
  const rows = (i, k, a, l, max) => a.map((x, j) => `<div class="pzq-o"><b>${j + 1}.</b><input type="text" data-qe="${i}.${k}.${j}" value="${esc(x)}" maxlength="${max}" aria-label="${l} ${j + 1}"></div>`).join('');
  function fields(f, i) {
    if (f.type === 'mc' || f.type === 'image') return `${f.type === 'image' ? pic(i, 'image', 'התמונה. רק תמונה שמותר לנו להשתמש בה', f.image) + pic(i, 'reveal', 'תמונה שמוצגת בתוצאות (לא חובה)', f.reveal) : ''}<div class="pz-f"><div class="pz-l">4 תשובות. מסמנים את הנכונה</div>${f.opts.map((o, j) => `<div class="pzq-o"><input type="radio" name="qe${i}ans" data-qea="${i}.${j}" ${f.ans === j ? 'checked' : ''} aria-label="תשובה ${AB[j]} היא הנכונה"><input type="text" data-qe="${i}.opts.${j}" value="${esc(o)}" maxlength="80" aria-label="תשובה ${AB[j]}"></div>`).join('')}</div>`;
    if (f.type === 'year') return inp(i, 'year', f.year, 'השנה הנכונה', 'inputmode="numeric" maxlength="4"');
    if (f.type === 'score') return `<div class="pz-two">${inp(i, 'm', f.m, 'שערי מכבי', 'inputmode="numeric" maxlength="2"')}${inp(i, 'o', f.o, 'שערי היריבה', 'inputmode="numeric" maxlength="2"')}</div>`;
    if (f.type === 'order') return `<div class="pz-f"><div class="pz-l">3 או 4 אירועים, מהמוקדם למאוחר</div>${rows(i, 'items', f.items, 'אירוע', 80)}</div>`;
    return `${f.type === 'hints' ? `<div class="pz-f"><div class="pz-l">3 רמזים, מהכללי לספציפי</div>${rows(i, 'clues', f.clues, 'רמז', 120)}</div>` : ''}${area(i, 'accept', f.accept, 'תשובות שמתקבלות, מופרדות בפסיק. הראשונה מוצגת לאוהדים', 'אברם גרנט, גרנט, Avram Grant')}${area(i, 'near', f.near, 'שמות קרובים שלא מתקבלים, מופרדים בפסיק')}`;
  }
  const issues = (c, i) => `${E.tried && c.err[i].length ? `<div class="pz-iss"><b>נשאר:</b> ${c.err[i].map(esc).join(' · ')}</div>` : ''}${c.warn[i].length && E.qs[i].text.trim() ? `<div class="pz-note">${c.warn[i].map(esc).join(' · ')}</div>` : ''}`;
  function foot(c) {
    const left = c.err.filter((e) => e.length).length, t = [left === 1 ? 'שאלה אחת עוד לא שלמה' : left ? `${left} שאלות עוד לא שלמות` : '', ...c.all.map(esc)].filter(Boolean).join(' · ');
    return `<div class="pz-note">${c.ok ? 'החידון מלא ועומד בכללים.' : t}</div>${E.err ? `<div class="pz-iss" role="alert">${esc(E.err)}</div>` : ''}${btn('qeSave', 'שמירה ומעבר לאישור', 'main')}`;
  }
  function vEdit() {
    const c = check(E.qs);
    return `${E.back ? '<div class="pz-alert"><span>ממשיכים ממה שהתחלת. זה שמור רק בדפדפן הזה.</span><button data-a="qeReset">להתחיל מחדש</button></div>' : ''}
      <div class="pz-card"><div class="pz-h">5 שאלות ${isDerby(m.opponent) ? 'על הדרבי' : `על מכבי מול ${esc(m.opponent)}`}</div><div class="pz-note">כל שאלה קשורה לשתי הקבוצות. 2 קלות, 2 בינוניות ואחת קשה. מומלץ 3 סוגים. לכל שאלה הסבר וקישור למקור, ובשאלה על "ראשון", "יחיד" או "שיא" שני מקורות.<br>${lockLine(lockOf())}</div></div>
      <div class="pz-card"><div class="pz-h">להדביק את כל החידון</div><div class="pz-note">מעתיקים את ההנחיות ל-ChatGPT, ומדביקים כאן את התשובה שלו. השאלות יתמלאו לבד, ואז עוברים עליהן.</div>${btn('qeBrief', 'העתקת ההנחיות')}
      ${E.paste ? `<div class="pz-f" style="margin:12px 0 0"><label for="qeRaw">השאלות</label><textarea id="qeRaw" class="pzq-paste" data-qeraw>${esc(E.raw)}</textarea></div>${E.perr ? `<div class="pz-iss" role="alert">${esc(E.perr)}</div>` : ''}${btn('qeParse', 'מילוי השאלות', 'navy')}` : btn('qePaste', 'הדבקת שאלות')}</div>
      ${E.qs.map((f, i) => `<div class="pz-card" data-sec="qe${i}"><div class="pz-h"><span>שאלה ${i + 1}</span><small>${LV[i][0]}, רמה ${LV[i][1]} · ${shareOne(i)}</small></div>
        <div class="pz-f"><label for="qe${i}type">סוג</label><select id="qe${i}type" data-qet="${i}">${Object.entries(KIND).map(([k, t]) => `<option value="${k}" ${k === f.type ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        ${area(i, 'text', f.text, 'השאלה')}${fields(f, i)}${area(i, 'explain', f.explain, 'הסבר לתוצאות. שורה שמתחילה ב-★ היא הרגע, ומתחתיה עד 3 נקודות', '★ הרגע שכולם זוכרים\n- עובדה קצרה')}${inp(i, 'source', f.source, 'קישור למקור', 'dir="ltr" inputmode="url"')}${inp(i, 'source2', f.source2 || '', 'מקור שני. חובה בשאלה על "ראשון", "יחיד", "שיא" או "מעולם"', 'dir="ltr" inputmode="url"')}<div data-qei="${i}">${issues(c, i)}</div></div>`).join('')}
      ${shareCard()}
      <div class="pz-card"><div class="pz-f" style="margin:0"><label for="qeLock">מתי החידון נסגר, שעון ישראל. ריק = 00:00 ביום המשחק</label><input id="qeLock" type="datetime-local" data-qelock value="${esc(E.lock)}"></div></div>
      <div class="pzq-s" data-qefoot>${foot(c)}</div>`;
  }
  function refresh(i) { const c = check(E.qs), el = root.querySelector(`[data-qei="${i}"]`), f = root.querySelector('[data-qefoot]'); if (el) el.innerHTML = issues(c, i); if (f) f.innerHTML = foot(c); keep(); }
  const up = () => window.scrollTo(0, 0);

  return {
    load,
    view: () => top(`חידון: ${isDerby(m.opponent) ? 'הדרבי' : `מכבי מול ${esc(m.opponent)}`}`) + (mode === 'edit' ? vEdit() : vView()),
    back() { if (mode === 'edit' && X.quiz) { mode = 'view'; draw(); up(); } else go('match', m.id); },
    input(e) {
      const d = e.target.dataset; if (!E || mode !== 'edit') return;
      if ('qeraw' in d) E.raw = e.target.value;
      else if ('qelock' in d) { E.lock = e.target.value; keep(); } else if (d.qe) { const [i, k, j] = d.qe.split('.'); if (j != null) E.qs[i][k][j] = e.target.value; else E.qs[i][k] = e.target.value; E.err = null; refresh(i); }
    },
    async change(e) {
      const d = e.target.dataset; if (!E || mode !== 'edit') return;
      if (d.qet) { E.qs[d.qet].type = e.target.value; keep(); draw(); } else if (d.qea) { const [i, j] = d.qea.split('.'); E.qs[i].ans = Number(j); refresh(i); } else if ('qelock' in d) draw();
      else if (d.qef && e.target.files[0]) {
        const [i, k] = d.qef.split('.'), mine = E; toast('מעלה את התמונה…');
        try { const r = await quizApi({ action: 'image', data: await shrink(e.target.files[0]) }); mine.qs[i][k] = r.ref; toast('התמונה נשמרה'); if (E === mine) { keep(); draw(); } } catch (x) { toast(x.message); }
      }
    },
    click: {
      qeShare: (d) => share(shareText(shown(), m, { ans: !!d.ans, only: d.i == null ? null : Number(d.i) })),
      qeEdit: () => { begin(); draw(); up(); },
      qePaste: () => { E.paste = true; draw(); root.querySelector('#qeRaw')?.focus(); },
      qeReset: () => openSheet({ title: 'להתחיל מחדש?', text: 'מה שכתבת כאן ולא נשמר יימחק.', ok: 'להתחיל מחדש', done: () => { drop(m.id); begin(); closeSheet(); draw(); } }),
      qeBrief: async () => { try { await navigator.clipboard.writeText(brief(m, where(m))); toast('ההנחיות הועתקו'); } catch { toast('ההעתקה נחסמה בדפדפן'); } },
      qeParse: () => {
        try { const q = parseText(E.raw); if (q.length !== N) throw new Error(`נמצאו ${q.length} שאלות, וצריך בדיוק ${N}`); Object.assign(E, { qs: q, perr: null, paste: false, raw: '', tried: true }); keep(); draw(); toast(check(q).ok ? 'כל 5 השאלות מולאו' : 'השאלות מולאו. יש מה להשלים'); } catch (x) { E.perr = x.message; draw(); }
      },
      qeSave: () => {
        const c = check(E.qs), mine = E; E.tried = true; E.err = null;
        if (!c.ok) { draw(); root.querySelector(`[data-sec="qe${c.err.findIndex((e) => e.length)}"]`)?.scrollIntoView({ block: 'start' }); toast(c.err.flat().length ? 'עוד לא הכול מלא' : c.all[0]); return; }
        run(() => quizApi({ action: 'upsert', matchId: m.id, questions: mine.qs.map(toEngine), lockAt: mine.lock ? fromLocal(mine.lock) : 'default' }).catch((x) => { mine.err = x.message; throw x; }), 'נשמר. עכשיו עוברים ומאשרים', () => { drop(m.id); up(); return go('quizq', m.id); });
      },
      qeApprove: () => openSheet({ title: 'לאשר את החידון?', text: `החידון ייפתח לאוהדים לבד, ונסגר ${fmt(X.quiz.lockAt)}. אחרי שנפתח אי אפשר לשנות שאלות.`, ok: 'אישור החידון', done: () => run(() => quizApi({ action: 'approve', matchId: m.id }), 'החידון אושר', () => go('match', m.id)) }),
    },
  };
}
