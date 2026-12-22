// ליגת החברים ב-Yellow League (§922, רמי 18.12): כותרת נקייה, מה חסר לי, מי עוד לא השלים, טבלה אחת (ניחוש + חידון), והזמנה שמושכת
// גם מי שעוד לא באפליקציה. fan-predictions.mjs מפעיל. בלי yl (הכרטיס הישן) נשאר המסך הקודם שם.
// תזכורת והזמנה: קישור לוואטסאפ עם הודעה מוכנה. אנחנו לא שולחים כלום ולא מכירים מספרים - האוהד בוחר למי.
import { label, against, gameOf } from '../engine/derby.mjs';
import { photoIn, guessText, moves } from './photos.mjs';
import { CUP, inviteBlock, inviteCard } from './ui.mjs';
const CH = { p: 'הניחוש הצהוב', q: 'חידון המכביסטים' };
const FRESH = 30000; // מצב החברים מתרענן לכל היותר פעם ב-30 שניות

export function createFriends(c) {
  const { S, uid, quiz, esc, P, people, nm, av, group, getGroup, lost, lgLink, set, shareBase, codeOf } = c;
  const at = {};
  const duo = () => (c.yl && quiz?.duo?.()) || null;
  const bdi = (t) => `<bdi>${esc(t)}</bdi>`;
  const wa = (t, txt) => `<a class="btn" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">${t}</a>`;
  const rw = (t, act, sub = '') => `<button class="rw" data-a="${act}"><span>${t}</span>${sub ? `<em>${sub}</em>` : ''}<u aria-hidden="true">‹</u></button>`;

  /* ───── נתונים ───── */
  // הניקוד המלא של הניחוש בעונה מגיע מהשרת (pred, בעשיריות). בלי תשובה ממנו - מהטבלה ששמורה בליגה
  const pred = (l, u) => S.lq?.[l.id]?.[u]?.pred ?? l.snap?.members?.find((x) => x.uid === u)?.total ?? 0;
  const pic = (l, u) => photoIn(l.members[u], u === uid ? S.profile?.photo : S.lq?.[l.id]?.[u]?.photo); // §923
  const qz = (l, u) => S.lq?.[l.id]?.[u]?.total || 0;
  // §969 (רמי: "כל אחד והמקום שלו"): בשוויון - המקום האישי בטבלת העונה של הליגה (place מהשרת: מי שניחש ראשון), ואז uid
  const tb = (l, u) => l.snap?.members?.find((x) => x.uid === u)?.place ?? 1e9;
  const order = (l, list, val) => [...list].sort((a, b) => val(b) - val(a) || tb(l, a) - tb(l, b) || (a < b ? -1 : a > b ? 1 : 0));
  async function rows(id, mid) {
    const r = await c.call({ action: 'quizTable', leagueId: id, ...(mid ? { matchId: mid } : {}) });
    S.lq = { ...S.lq, [id]: r.rows }; S.lql = { ...S.lql, [id]: r.last || {} }; if (mid) at[id] = Date.now();
  }
  // מה חסר לחבר מתוך מה שפתוח עכשיו. עליי - המצב החי מהמכשיר, על האחרים - מהשרת. null = לא ידוע
  function lacks(l, u, d) {
    const n = S.lq?.[l.id]?.[u]?.now;
    if (u !== uid && !n) return null;
    const p = u === uid ? d.pDone : n.p === 'done', q = u === uid ? d.qDone : n.q === 'done';
    return [d.pOpen && !p && 'p', d.qOpen && !q && 'q'].filter(Boolean);
  }

  /* ───── גיליונות ───── */
  const inviteText = (l) => (c.yl && quiz
    ? `בואו להתחרות איתי בליגת החברים "${l.name}" ב-Yellow League, המשחק של אוהדי מכבי.\nלפני כל משחק מנחשים מה יקרה, עונים על 5 שאלות ורואים מי הכי מכביסט.${duo()?.prizes ? ' יש גם פרסים שווים.' : ''}\n\nעוד אין לכם את אפליקציית Yellow Zone? מורידים ונרשמים מאותו קישור, ואחרי האישור לוחצים עליו שוב.\n\nנכנסים מכאן:`
    : `בוא לליגה שלנו בניחוש הצהוב, "${l.name}". נכנסים מהקישור:`);
  const short = (u) => u.replace(/^https?:\/\//, '');
  const invite = (l) => `<div data-inv="${esc(l.id)}" class="h2" style="font-size:20px;margin-bottom:2px">להזמין חברים לליגה</div><p class="empty" style="margin-bottom:10px">קישור אחד לכולם. ככה זה ייראה אצלם:</p>
    ${inviteCard(c.bull('welcome'), bdi(l.members[uid]?.name), bdi(l.name), `${l.memberUids.length >= 3 ? `${people(l.memberUids.length)} · ` : ''}נכנסים עם הנקודות שכבר צברת העונה`)}
    <p class="empty" style="margin:12px 0 -6px">ההודעה שתישלח:</p><div class="wmsg">${esc(inviteText(l))} ${esc(short(shareBase) + codeOf(l))}</div>
    <p class="hwto"><b>כבר באפליקציה?</b> הקישור פותח ישר את ההזמנה.<br><b>עוד לא?</b> מורידים, נרשמים, ואחרי האישור לוחצים שוב על הקישור.</p>
    ${wa('שליחה בוואטסאפ', `${inviteText(l)} ${shareBase + codeOf(l)}`)}<button class="btn ghost" data-a="copylink:${codeOf(l)}">העתקת הקישור</button>
    <p class="note lks" style="margin-top:8px"><button class="lk" data-a="share:${l.id}">שיתוף באפליקציה אחרת</button><br>קוד ההזמנה שלי: <button class="lk" data-a="copy:${codeOf(l)}" style="font-weight:700;letter-spacing:2px;direction:ltr">${esc(codeOf(l))}</button> · ${l.memberUids.length} מתוך 50 חברים</p>`;
  function remind(l, u) {
    const d = duo(); if (!d || !(d.pOpen || d.qOpen)) return '<p class="empty">אין כרגע אתגר פתוח.</p><button class="btn" data-a="close">סגירה</button>';
    const all = u === 'all', name = all ? '' : l.members[u]?.name || '', all1 = (k) => l.memberUids.some((x) => x !== uid && lacks(l, x, d)?.includes(k)), miss = all ? ['p', 'q'].filter(all1) : lacks(l, u, d) || [], mq = miss.includes('q');
    const head = all ? `חבר׳ה, עוד לא כולם השלימו${miss.length === 1 ? ` את ${CH[miss[0]]}` : ''}` : `${name && name !== 'אוהד' ? name : 'היי'}, חסר לך עוד ${miss.map((k) => CH[k]).join(' וגם ')}`;
    const txt = `${head} לפני ${d.opp ? gameOf(d.opp) : 'המשחק'}.\n${mq ? d.qWhen : d.pWhen}. לא לתת לנו נקודות במתנה 💛\n${shareBase.replace(/league=$/, 'pred=yl')}`;
    return `<div class="h2" style="font-size:20px;margin-bottom:2px"><span>${all ? 'תזכורת אחת לכמה חברים' : `תזכורת ל${bdi(name)}`}</span></div><p class="empty">${all ? 'וואטסאפ ייפתח עם ההודעה מוכנה. בוחרים שם את כל החברים או את הקבוצה, ושולחים פעם אחת.' : 'וואטסאפ ייפתח עם ההודעה מוכנה, ואתה בוחר למי לשלוח.'}</p><div class="wmsg">${esc(txt)}</div>${wa('לפתוח בוואטסאפ', txt)}<button class="btn ghost" data-a="close">לא עכשיו</button>`;
  }

  /* ───── מסך הליגה ───── */
  // §932 (רמי): אותם שני ריבועים כמו במסך הליגה, זה לצד זה (d.tiles מוכן מ-yellow-league.mjs). מה חסר לי רואים בתוכם
  const myCard = (d) => `${!d.qJoined && d.qOpen ? '<div class="ylsec" style="margin:12px 2px 0;font-size:15px;font-weight:700">ההרשמה שלך עוד לא שלמה: חסר לך חידון המכביסטים</div>' : ''}${d.tiles}`;

  /* ───── §932 אלוף המחזור (רמי) ───── */
  // הנקודות של שני האתגרים במחזור האחרון שפורסם (lp / lq, מגיעים עם הטבלה). שוויון = חולקים. null = אין מחזור, אף אחד לא צבר, או שאתגר אחד עוד לא פורסם
  function champ(l) {
    const R = S.lq?.[l.id], L = S.lql?.[l.id], id = L?.all;
    if (!R || !id || l.memberUids.length < 2) return null;
    if (L.q !== id && quiz?.half?.(id) || L.p !== id && S.last?.id === id && ['open', 'locked', 'pending'].includes(S.last.status)) return null;
    const v = (u) => (L.p === id ? R[u]?.lp || 0 : 0) + (L.q === id && R[u]?.joined !== false ? (R[u]?.lq || 0) * 10 : 0), max = Math.max(...l.memberUids.map(v));
    if (max <= 0) return null;
    const win = l.memberUids.filter((u) => v(u) === max).sort((a, b) => (b === uid) - (a === uid));
    return { id, win, me: win[0] === uid, pts: max, opp: (S.last?.id === id ? S.last.opponent : quiz?.opp?.(id)) || '' };
  }
  const others = (l, w) => (w.length === 1 ? bdi(l.members[w[0]]?.name) : `עוד ${w.length} חברים`);
  const trio = (l, w) => (w.length === 1 ? bdi(l.members[w[0]]?.name) : w.length === 2 ? w.map((u) => bdi(l.members[u]?.name)).join(' ו-') : `${bdi(l.members[w[0]]?.name)} ועוד ${w.length - 1} חברים`);
  // שורה קצרה מתחת לשם הליגה במסך הליגה
  const champLine = (l) => { const x = champ(l); return !x ? '' : x.me ? `המחזור הזה שלך${x.win.length > 1 ? `, במשותף עם ${others(l, x.win.slice(1))}` : ''}` : `${trio(l, x.win)} ${x.win.length > 1 ? 'אלופי המחזור' : 'אלוף המחזור'}`; };
  function champCard(l) {
    const x = champ(l); if (!x) return '';
    const vs = x.opp ? esc(against(x.opp)) : '', n = P(x.pts);
    if (x.me) return `<div class="ch1 mine"><img src="${c.bull('celebrate')}" alt=""><div class="g"><small>${x.win.length > 1 ? 'אלופי המחזור' : 'אלוף המחזור'}</small><b>המחזור הזה שלך!</b><p>${n} נקודות ${vs}${x.win.length > 1 ? `, במשותף עם ${others(l, x.win.slice(1))}` : ''}</p><button class="btn" data-a="champ:${l.id}">לשתף עם החברים</button></div></div>`;
    const u = x.win[0];
    return `<div class="ch1"><div class="cw">${av(l.members[u]?.name, pic(l, u), { view: true })}${CUP}</div><div class="g"><small>${x.win.length > 1 ? 'אלופי המחזור' : 'אלוף המחזור'}</small><b class="${x.win.length > 1 ? 'two' : ''}">${trio(l, x.win)}</b><p>${vs}</p></div><strong>${n}<small>נקודות</small></strong></div>`;
  }
  const champText = (l) => { const x = champ(l); return x?.me ? `המחזור${x.opp ? ` ${against(x.opp)}` : ''} שלי: ${P(x.pts)} נקודות, מקום ראשון${x.win.length > 1 ? ' (במשותף)' : ''} בליגה "${l.name}" ב-Yellow League.` : ''; };
  // §923 (רמי): רק מי שעוד לא השלים. הרשימה של מי שכן השלים ירדה
  function whoCard(l, n, no, okN, all) {
    const few = all ? no : no.slice(0, 5);
    if (!no.length) return `<div class="box"><div class="sech" style="padding-bottom:10px"><b>${okN === n ? 'כולם כבר השלימו' : 'כל החברים כבר השלימו'}</b></div></div>`;
    return `<div class="box"><div class="sech"><b>מי עוד לא השלים?</b><span>${no.length} מתוך ${n}</span></div>${few.map(([u, m]) => `<div class="whr">${av(l.members[u]?.name, pic(l, u), { view: true })}<div><b>${bdi(l.members[u]?.name)}</b><small>${m.length === 2 ? 'חסרים שני האתגרים' : `חסר ${CH[m[0]]}`}</small></div><button data-a="sheet:rem:${l.id}:${u}">תזכורת בוואטסאפ</button></div>`).join('')}${no.length > few.length ? `<button class="rw more" data-a="whall"><span>עוד ${no.length - few.length} שלא השלימו</span></button>` : ''}${no.length > 1 ? `<button class="rw more" data-a="sheet:rem:${l.id}:all"><span>לשלוח תזכורת אחת לכמה חברים בתפוצה</span></button>` : ''}</div>`;
  }
  // §927 (רמי): מה כל חבר ניחש למשחק הפתוח, גם לפני הנעילה. אני - ישר מהמכשיר
  function saidCard(l, all) {
    const G = (u) => (u === uid ? c.mine() : S.lq?.[l.id]?.[u]?.guess), list = l.memberUids.filter((u) => G(u)).sort((a, b) => (b === uid) - (a === uid)), few = all ? list : list.slice(0, 5);
    if (!list.some((u) => u !== uid)) return '';
    return `<div class="box"><div class="sech"><b>מה ניחשו ${esc(against(S.open.opponent))}?</b></div>${few.map((u) => { const g = G(u); return `<div class="whr">${avOf(l, u)}<div><b>${bdi(l.members[u]?.name)}${u === uid ? ' (אני)' : ''}</b><small>${guessText(g.g)}${g.s.length ? ` · כובשים: ${esc(c.names(g.s))}` : ''}</small></div></div>`; }).join('')}${list.length > few.length ? `<button class="rw more" data-a="saidall"><span>עוד ${list.length - few.length} ניחושים</span></button>` : ''}</div>`;
  }
  // §923 (רמי): אותה טבלה, שתי דרכים לראות - כל העונה, או מחזור אחד. בכל אחת: ביחד / כל אתגר לבד
  const seg2 = (w) => `<div class="sg3 two">${[['r', 'לפי מחזור'], ['s', 'כל העונה']].map(([k, x]) => `<button class="${w === k ? 'on' : ''}" aria-pressed="${w === k}" data-a="gview:${k}">${x}</button>`).join('')}</div>`;
  const seg3 = (v) => `<div class="sg3 ch">${[['all', 'ביחד'], ['p', CH.p], ['q', CH.q]].map(([k, x]) => `<button class="${v === k ? 'on' : ''}" aria-pressed="${v === k}" data-a="gsub:${k}">${x}</button>`).join('')}</div>`;
  const avOf = (l, u) => (u === uid ? av(l.members[u]?.name, pic(l, u), { cls: 'ed', act: `sheet:photo:m:${l.id}`, label: 'להחליף את התמונה שלי בליגה' }) : av(l.members[u]?.name, pic(l, u), { view: true }));
  const nameOf = (l, u) => (u === uid ? `${bdi(l.members[u]?.name)} (אני)` : nm(l.members[u]?.name, { leagueId: l.id, memberUid: u }, pic(l, u)));
  const RD = (S.lr ||= {}); // { leagueId: { rounds, rows: { matchId: rows }, at } }
  async function loadRound(l, mid) {
    const r = await c.call({ action: 'roundTable', leagueId: l.id, ...(mid ? { matchId: mid } : {}) }), old = RD[l.id];
    RD[l.id] = { at: Date.now(), rounds: r.rounds, rows: { ...(old?.rows || {}), ...(r.id ? { [r.id]: r.rows } : {}) } }; return r.id;
  }
  // המקום בעיגול הצהוב. משותף = לחיץ, עם הסבר
  const rk = (inn, u, no) => (no ? '<i class="no"></i>' : `<i>${inn.indexOf(u) + 1}</i>`); // §969 לכל אחד מקום משלו (inn כבר ממוין עם שובר השוויון)
  // §985 (רמי: "שיהיה אפשר לזוז למשחק הבא"): אחרי המחזור האחרון עם תוצאות - המשחק הפתוח. מי השלים, מה ניחש. ניקוד - אחרי המשחק
  const nextOpen = () => { const d = duo(); return d?.mid && (d.pOpen || d.qOpen) ? d : null; };
  function nextRound(l, D) {
    const d = nextOpen(), m = S.open?.id === d.mid ? S.open : null, G = (u) => (u === uid ? c.mine() : S.lq?.[l.id]?.[u]?.guess);
    const nav = `<div class="rnav"><button data-a="ground:${D?.rounds[0]?.id || ''}" ${D?.rounds[0] ? '' : 'disabled'} aria-label="למחזור הקודם">› <span>הקודם</span></button><div><b>${esc(label(d.opp))}</b><small>${m ? c.when(m) : 'המשחק הבא'}</small></div><button disabled aria-label="למחזור הבא"><span>הבא</span> ‹</button></div>`;
    const miss = (u) => lacks(l, u, d), done = (u) => miss(u) && !miss(u).length;
    const list = [...l.memberUids].sort((a, b) => (b === uid) - (a === uid) || done(b) - done(a) || !!G(b) - !!G(a));
    const st = (u) => { const x = miss(u); return !x ? '' : !x.length ? 'השלים' : x.length === 2 ? 'עוד לא' : `חסר ${x[0] === 'p' ? 'ניחוש' : 'חידון'}`; };
    return `<div class="box"><div class="sech"><b>הטבלה</b></div>${seg2('r')}${nav}${list.map((u) => { const g = G(u); return `<div class="gtr ${u === uid ? 'mine' : ''}">${avOf(l, u)}<div><b>${nameOf(l, u)}</b>${g && guessText(g.g) ? `<small class="gs">${guessText(g.g)}</small>` : ''}</div>${st(u) ? `<em class="pill ${done(u) ? 'y' : ''}" style="font-style:normal">${st(u)}</em>` : ''}</div>`; }).join('')}<div class="gtn">המשחק עוד לא שוחק: רואים מי השלים ומה ניחש. הניקוד יופיע אחרי המשחק.</div></div>`;
  }
  function roundTable(l, v, rid, bad) {
    if (rid === 'next' && nextOpen()) return nextRound(l, RD[l.id]);
    const D = RD[l.id], i = D ? Math.max(0, D.rounds.findIndex((x) => x.id === rid)) : 0, r = D?.rounds[i], nx = !!nextOpen() && nextOpen().mid !== r?.id, rows = r && D.rows[r.id], head = `<div class="box"><div class="sech"><b>הטבלה</b></div>${seg2('r')}${seg3(v)}`;
    if (D && !r) return `${head}<div class="gtn">הטבלה של המחזור תופיע אחרי שהתוצאות של המשחק הראשון יפורסמו.</div></div>`;
    const nav = r ? `<div class="rnav"><button data-a="ground:${D.rounds[i + 1]?.id || ''}" ${D.rounds[i + 1] ? '' : 'disabled'} aria-label="למחזור הקודם">› <span>הקודם</span></button><div><b>${esc(label(r.opponent))}</b><small>${c.when(r)}</small></div><button data-a="ground:${D.rounds[i - 1]?.id || (nx ? 'next' : '')}" ${D.rounds[i - 1] || nx ? '' : 'disabled'} aria-label="למחזור הבא"><span>הבא</span> ‹</button></div>` : '';
    if (!rows) return `${head}${nav}<p class="nolg" style="min-height:${l.memberUids.length * 53 + (r ? 45 : 110)}px">${bad ? 'הטבלה לא נטענה. ננסה שוב בכניסה הבאה.' : 'טוען...'}</p></div>`;
    if (v !== 'all' && !r[v]) return `${head}${nav}<div class="gtn">${CH[v]}: ${v === 'q' ? 'אין תוצאות של חידון במחזור הזה.' : 'התוצאות של המשחק הזה עוד לא פורסמו.'}</div></div>`;
    const x = (u) => rows[u] || { p: null, q: null }, val = (u) => ({ all: (x(u).p || 0) + (x(u).q || 0) * 10, p: x(u).p || 0, q: (x(u).q || 0) * 10 })[v], out = (u) => (v === 'all' ? x(u).p == null && x(u).q == null : x(u)[v] == null);
    const inn = order(l, l.memberUids.filter((u) => !out(u)), val), list = [...inn, ...l.memberUids.filter(out)];
    const part = (u, k) => (!r[k] ? '' : `${k === 'p' ? 'ניחוש' : 'חידון'} ${x(u)[k] == null ? '-' : k === 'p' ? P(x(u).p) : x(u).q}`);
    return `${head}${nav}${list.map((u) => `<div class="gtr ${u === uid ? 'mine' : ''}">${rk(inn, u, out(u))}${avOf(l, u)}<div><b>${nameOf(l, u)}</b><small>${out(u) ? 'לא השתתף במחזור הזה' : v === 'all' ? [part(u, 'p'), part(u, 'q')].filter(Boolean).join(' · ') : ''}</small>${v !== 'q' && guessText(x(u).g) ? `<small class="gs">${guessText(x(u).g)}</small>` : ''}</div>${out(u) ? '' : `<strong>${P(val(u))}</strong>`}</div>`).join('')}<div class="gtn">${v === 'all' ? `הנקודות מהמשחק הזה בלבד${r.p && r.q ? ', משני האתגרים' : r.p ? ', מהניחוש הצהוב' : ', מחידון המכביסטים'}.` : 'הנקודות מהמשחק הזה בלבד.'}</div></div>`;
  }
  function table(l, v, bad) {
    const R = S.lq?.[l.id], inQ = (u) => R?.[u]?.joined !== false, out = (u) => v === 'q' && !inQ(u);
    const val = { all: (u) => pred(l, u) + qz(l, u) * 10, p: (u) => pred(l, u), q: (u) => qz(l, u) * 10 }[v]; // הניחוש בעשיריות (P מחלק ב-10), החידון בנקודות שלמות
    const inn = order(l, l.memberUids.filter((u) => !out(u)), val), list = [...inn, ...l.memberUids.filter(out)], any = !!R && inn.some((u) => val(u) > 0); // בלי תשובה מהשרת: רק שמות, לא "0" שנראה כמו ניקוד
    // §928 המקום מול המחזור הקודם: בלי הנקודות של המחזור האחרון (בכל אתגר לבד - המחזור האחרון שלו)
    const L = S.lql?.[l.id] || {}, pts = { p: (u) => R?.[u]?.lp || 0, q: (u) => (R?.[u]?.lq || 0) * 10 }, off = (u) => (v === 'all' ? (L.p && L.p === L.all ? pts.p(u) : 0) + (L.q && L.q === L.all ? pts.q(u) : 0) : pts[v](u));
    const mv = any ? moves(inn, val, (u) => val(u) - off(u)) : {};
    // רמי: בלי חצים בשורות. שורה אחת סגורה מעל הטבלה, ובלחיצה נפתח מי עלה ומי ירד
    const place = (u) => inn.indexOf(u) + 1, ch = list.filter((u) => mv[u]).sort((a, b) => Math.abs(mv[b]) - Math.abs(mv[a])), op = !!c.cur().p?.mv;
    const chg = ch.length ? `<div class="gmv"><button data-a="gmv" aria-expanded="${op}"><b>מה השתנה מהמחזור הקודם</b><i aria-hidden="true">${op ? '⌃' : '⌄'}</i></button>${op ? ch.map((u) => `<div class="${u === uid ? 'me' : ''}"><i aria-hidden="true">${mv[u] > 0 ? '▲' : '▼'}</i><b>${bdi(l.members[u]?.name)}${u === uid ? ' (אני)' : ''}</b><span>ממקום ${place(u) + mv[u]} ל-${place(u)}</span></div>`).join('') : ''}</div>` : '';
    const line = (u) => {
      const sub = !R ? '' : v === 'all' ? `ניחוש ${P(pred(l, u))} · ${inQ(u) ? `חידון ${qz(l, u)}` : 'לא בחידון'}` : out(u) ? 'עוד לא בחידון המכביסטים' : '';
      return `<div class="gtr ${u === uid ? 'mine' : ''}">${any ? rk(inn, u, out(u)) : ''}${avOf(l, u)}<div><b>${nameOf(l, u)}</b>${sub ? `<small>${sub}</small>` : ''}</div>${out(u) || !R ? '' : `<strong>${P(val(u))}</strong>`}</div>`;
    };
    const note = { all: 'הציון = נקודות הניחוש + נקודות החידון.', p: 'רק הנקודות של הניחוש הצהוב.', q: 'רק הנקודות של חידון המכביסטים.' }[v];
    return `<div class="box"><div class="sech"><b>הטבלה</b></div>${seg2('s')}${seg3(v)}${!R && !bad ? '<p class="nolg">טוען...</p>' : chg + list.map(line).join('')}<div class="gtn">${bad ? 'הניקוד לא התעדכן כרגע. ננסה שוב בכניסה הבאה.' : `${note} מי שמצטרף נכנס עם הנקודות שכבר צבר העונה.`}</div></div>`;
  }
  // §923 (רמי): שם הליגה בבאנר צהוב - העריכה למעלה מימין (כל חבר בליגה), הלוגו למעלה משמאל, השם למטה מימין ואחריו מספר החברים בקטן
  const PEN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
  // התמונה היא הרקע של כל הבאנר. src = תצוגה מקדימה לפני שמירה (placer מוסיף את התמונה)
  const banner = (l, n, edit, src) => `<div class="lgb ${l.photo || src ? 'ph' : ''}">${src ? '' : c.bg(l.photo)}<div class="t">${edit ? `<button class="ed" data-a="sheet:photo:${l.id}">${PEN}${l.photo ? 'עריכת הרקע' : 'הוספת תמונת רקע'}</button>` : '<span></span>'}<img class="lo" src="${c.logo}" alt="Yellow Zone"></div><div class="b"><h2>${bdi(l.name)}</h2><span>${n}</span></div></div>`;
  // §930 (רמי): מי הצטרף אחרון, מתחת לטבלה
  function newest(l) {
    const t = (u) => c.ms(l.members[u]?.joinedAt) || 0, u = [...l.memberUids].sort((a, b) => t(b) - t(a))[0];
    if (l.memberUids.length < 2 || !t(u)) return '';
    const day = (x) => new Date(x).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }), d = day(t(u)), now = Date.now();
    const when = d === day(now) ? 'היום' : d === day(now - 864e5) ? 'אתמול' : `${+d.slice(8)}.${+d.slice(5, 7)}`;
    return `<p class="nwm">הצטרפות אחרונה: <b>${bdi(l.members[u]?.name)}${u === uid ? ' (אני)' : ''}</b> · ${when}</p>`;
  }
  // §984 (רמי): ברירת המחדל = המחזור האחרון שיש לו תוצאות; העונה בלחיצה. ליגה בלי אף מחזור עם תוצאות - העונה
  const wOf = (id, st) => st.w || (RD[id] && !RD[id].rounds.length ? 's' : 'r');
  async function screen({ id }, alive) {
    if (!group(id)) set('<p class="load">טוען...</p>');
    const l = await getGroup(id); if (!alive()) return; if (!l) { lost(); return; }
    let bad = false;
    const draw = () => {
      c.resetReports();
      const st = c.cur().p || {}, d = duo(), n = l.memberUids.length, solo = n === 1, boss = l.managerUid === uid, open = d && d.who && (d.pOpen || d.qOpen); // d.who: §932 לא ב-48 השעות שאחרי המשחק הקודם
      const who = open && !solo ? l.memberUids.map((u) => [u, lacks(l, u, d)]).filter((x) => x[1]) : [], known = who.length > 1;
      const no = who.filter(([u, m]) => u !== uid && m.length), okN = who.filter(([, m]) => !m.length).length;
      const me = d ? myCard(d) : '';
      const inv = inviteBlock(c.bull('welcome'), solo ? 'הליגה מוכנה. עכשיו החברים' : 'חסר פה מישהו?', solo ? 'שולחים קישור אחד לכולם. גם למי שעוד לא באפליקציה. צהובים בלבד.' : 'גם מי שעוד לא באפליקציה. צהובים בלבד.', ['להזמין חברים', `sheet:invite:${id}`], 'r');
      const last = S.last && ['locked', 'pending', 'published'].includes(S.last.status) ? `<div class="box gl">${rw('מה כל אחד ניחש במשחק האחרון', `go:glast:${id}`, esc(label(S.last.opponent)))}</div>` : ''; // §968 (רמי): למעלה, מתחת לאלוף המחזור - לא בתחתית
      set(`${banner(l, solo ? 'רק אתה בינתיים' : people(n), true)}${solo ? inv + me : me + champCard(l) + last + (known ? whoCard(l, n, no, okN, st.all) : '') + (d?.pOpen && S.open?.id === d.mid ? saidCard(l, st.said) : '')}${wOf(id, st) === 'r' ? roundTable(l, st.v || 'all', st.r, st.rbad) : table(l, st.v || 'all', bad)}${newest(l)}${solo ? '' : inv}
        <div class="box">${rw('השם והתמונה שלי', 'go:names', bdi(l.members[uid]?.name))}${rw('תמונת הרקע של הליגה', `sheet:photo:${id}`, l.photo ? 'להחליף' : 'להוסיף')}${rw(boss ? (solo ? 'עריכת השם או מחיקת הליגה' : 'עריכת הליגה, חברים ויציאה') : 'חברים ויציאה מהליגה', `go:manage:${id}`)}</div>${solo ? '' : `<p class="note">${c.REPORT_TIP}</p>`}${boss && !l.photo ? '' : lgLink(l.name, { leagueId: id, what: 'league' }, l.photo)}`);
    };
    draw();
    // §923 לפי מחזור: נטען רק כשמבקשים. רשימת המחזורים מתרעננת אחרי 5 דקות
    const st = c.cur().p || {}, D = RD[id];
    if (wOf(id, st) === 'r' && st.r !== 'next' && !(D && Date.now() - D.at < 3e5 && (!D.rounds.length || D.rows[st.r || D.rounds[0]?.id]))) (async () => { st.rbad = false; try { await loadRound(l, st.r); } catch { st.rbad = true; } if (alive()) { const app = c.$('#app'), y = app.scrollTop; draw(); app.scrollTop = y; } })();
    if (S.lq?.[id] && Date.now() - (at[id] || 0) < FRESH) return;
    try { await rows(id, duo()?.mid); } catch { bad = true; }
    if (!alive()) return;
    const app = c.$('#app'), y = app.scrollTop; draw(); app.scrollTop = y; c.onChange?.();
  }
  return { champ, champLine, champText, duo, pred, order, rows, invite, inviteText, remind, screen, banner };
}
