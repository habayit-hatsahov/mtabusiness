// ליגת החברים ב-Yellow League (§922, רמי 18.12): כותרת נקייה, מה חסר לי, מי עוד לא השלים, טבלה אחת (ניחוש + חידון), והזמנה שמושכת
// גם מי שעוד לא באפליקציה. fan-predictions.mjs מפעיל. בלי yl (הכרטיס הישן) נשאר המסך הקודם שם.
// תזכורת והזמנה: קישור לוואטסאפ עם הודעה מוכנה. אנחנו לא שולחים כלום ולא מכירים מספרים - האוהד בוחר למי.
const CH = { p: 'הניחוש הצהוב', q: 'חידון המכביסטים' };
const FRESH = 30000; // מצב החברים מתרענן לכל היותר פעם ב-30 שניות

export function createFriends(c) {
  const { S, uid, quiz, esc, P, people, nm, group, getGroup, lost, lgLink, set, shareBase } = c;
  const at = {};
  const duo = () => (c.yl && quiz?.duo?.()) || null;
  const bdi = (t) => `<bdi>${esc(t)}</bdi>`;
  const wa = (t, txt) => `<a class="btn" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">${t}</a>`;
  const rw = (t, act, sub = '') => `<button class="rw" data-a="${act}"><span>${t}</span>${sub ? `<em>${sub}</em>` : ''}<u aria-hidden="true">‹</u></button>`;

  /* ───── נתונים ───── */
  // הניקוד המלא של הניחוש בעונה מגיע מהשרת (pred, בעשיריות). בלי תשובה ממנו - מהטבלה ששמורה בליגה
  const pred = (l, u) => S.lq?.[l.id]?.[u]?.pred ?? l.snap?.members?.find((x) => x.uid === u)?.total ?? 0;
  const qz = (l, u) => S.lq?.[l.id]?.[u]?.total || 0;
  async function rows(id, mid) {
    const r = await c.call({ action: 'quizTable', leagueId: id, ...(mid ? { matchId: mid } : {}) });
    S.lq = { ...S.lq, [id]: r.rows }; if (mid) at[id] = Date.now();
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
    ? `פתחנו ליגה על המשחקים של מכבי: "${l.name}".\nמנחשים את המשחק, עונים על חידון קצר ורואים מי באמת מבין.${duo()?.prizes ? ' יש גם פרסים למובילים ב-Yellow League.' : ''}\nנכנסים מכאן:`
    : `בוא לליגה שלנו בניחוש הצהוב, "${l.name}". נכנסים מהקישור:`);
  const short = (u) => u.replace(/^https?:\/\//, '');
  const invite = (l) => `<div class="h2" style="font-size:20px;margin-bottom:2px">להזמין חברים לליגה</div><p class="empty">קישור אחד לכולם. ככה זה ייראה אצלם:</p>
    <div class="wmsg">${esc(inviteText(l))} ${esc(short(shareBase) + l.code)}</div>
    <p class="hwto"><b>כבר באפליקציה?</b> הקישור פותח ישר את ההזמנה.<br><b>עוד לא?</b> מורידים, נרשמים, ואחרי האישור לוחצים שוב על הקישור.</p>
    ${wa('שליחה בוואטסאפ', `${inviteText(l)} ${shareBase + l.code}`)}<button class="btn ghost" data-a="copylink:${l.code}">העתקת הקישור</button>
    <p class="note" style="margin-top:8px"><button class="lk" data-a="share:${l.id}">שיתוף באפליקציה אחרת</button> · קוד הליגה: <button class="lk" data-a="copy:${l.code}" style="font-weight:700;letter-spacing:2px;direction:ltr">${esc(l.code)}</button><br>${l.memberUids.length} מתוך 50 חברים</p>`;
  function remind(l, u) {
    const d = duo(); if (!d || !(d.pOpen || d.qOpen)) return '<p class="empty">אין כרגע אתגר פתוח.</p><button class="btn" data-a="close">סגירה</button>';
    const all = u === 'all', name = all ? '' : l.members[u]?.name || '', all1 = (k) => l.memberUids.some((x) => x !== uid && lacks(l, x, d)?.includes(k)), miss = all ? ['p', 'q'].filter(all1) : lacks(l, u, d) || [], mq = miss.includes('q');
    const head = all ? `חבר׳ה, עוד לא כולם השלימו${miss.length === 1 ? ` את ${CH[miss[0]]}` : ''}` : `${name && name !== 'אוהד' ? name : 'היי'}, חסר לך עוד ${miss.map((k) => CH[k]).join(' וגם ')}`;
    const txt = `${head} לפני המשחק${d.opp ? ` מול ${d.opp}` : ''}.\n${mq ? d.qWhen : d.pWhen}. לא לתת לנו נקודות במתנה 💛\n${shareBase.replace(/league=$/, 'pred=yl')}`;
    return `<div class="h2" style="font-size:20px;margin-bottom:2px"><span>${all ? 'תזכורת לקבוצה' : `תזכורת ל${bdi(name)}`}</span></div><p class="empty">וואטסאפ ייפתח עם ההודעה מוכנה, ואתה בוחר למי לשלוח.</p><div class="wmsg">${esc(txt)}</div>${wa('לפתוח בוואטסאפ', txt)}<button class="btn ghost" data-a="close">לא עכשיו</button>`;
  }

  /* ───── מסך הליגה ───── */
  // שורה לכל אתגר: אותם מצבים, מועדים ופעולות כמו בריבועים של מסך הליגה (dataP / dataQ ב-yellow-league.mjs)
  function challenge({ k, ico, n, x, fin }) {
    const on = x[2] && x[3], T = on ? 'button' : 'div';
    return `<${T} class="chl ${k === 'q' ? 'q' : ''} ${fin ? 'fin' : ''}" ${on ? `data-a="duo:${x[3]}"` : ''}><span class="ic">${ico}</span><span class="n"><b>${n}</b><small>${[x[0], x[1]].filter(Boolean).join(' · ')}</small></span>${on ? `<em class="${x[4] ? 'gh' : ''}">${x[2]}</em>` : fin ? '<em>✓ נשמר</em>' : ''}</${T}>`;
  }
  function myCard(d, miss, others) {
    const open = d.pOpen || d.qOpen, full = d.pDone && d.qDone;
    const title = !d.qJoined && d.qOpen ? 'ההרשמה שלך עוד לא שלמה: חסר לך חידון המכביסטים'
      : !open ? (d.opp ? `האתגרים מול ${esc(d.opp)}` : 'שני האתגרים')
      : miss.length === 2 ? 'חסרים לך עוד שני האתגרים'
      : miss.length ? `חסר לך ${(miss[0] === 'p' ? d.qDone : d.pDone) ? 'רק ' : ''}${CH[miss[0]]}`
      : full ? 'השלמת את שני האתגרים' : 'השלמת את מה שפתוח עכשיו';
    const sub = !open ? '' : miss.length ? 'הנקודות נספרות גם כאן, בליגה' : others ? 'אפשר להזכיר לחברים שעוד לא השלימו' : 'עכשיו מחכים למשחק';
    return `<div class="me2"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}${d.rows.map(challenge).join('')}</div>`;
  }
  function whoCard(l, n, no, ok, all) {
    const few = all ? no : no.slice(0, 5), names = ok.map((u) => (u === uid ? 'אתה' : bdi(l.members[u]?.name)));
    return `<div class="box"><div class="sech"><b>מי כבר השלים?</b><span>${ok.length} מתוך ${n}</span></div>${few.map(([u, m]) => `<div class="whr"><div><b>${bdi(l.members[u]?.name)}</b><small>${m.length === 2 ? 'חסרים שני האתגרים' : `חסר ${CH[m[0]]}`}</small></div><button data-a="sheet:rem:${l.id}:${u}">תזכורת בוואטסאפ</button></div>`).join('')}${no.length > few.length ? `<button class="rw more" data-a="whall"><span>עוד ${no.length - few.length} שלא השלימו</span></button>` : ''}${names.length ? `<div class="okl"><b>השלימו:</b> ${names.slice(0, 12).join(', ')}${names.length > 12 ? ` ועוד ${names.length - 12}` : ''}</div>` : ''}${no.length > 1 ? `<button class="rw more" data-a="sheet:rem:${l.id}:all"><span>תזכורת אחת לקבוצה</span></button>` : ''}</div>`;
  }
  function table(l, v, bad) {
    const R = S.lq?.[l.id], inQ = (u) => R?.[u]?.joined !== false, out = (u) => v === 'q' && !inQ(u);
    const val = { all: (u) => pred(l, u) + qz(l, u) * 10, p: (u) => pred(l, u), q: (u) => qz(l, u) * 10 }[v]; // הניחוש בעשיריות (P מחלק ב-10), החידון בנקודות שלמות
    const list = [...l.memberUids].sort((a, b) => out(a) - out(b) || val(b) - val(a)), inn = list.filter((u) => !out(u)), any = !!R && inn.some((u) => val(u) > 0); // בלי תשובה מהשרת: רק שמות, לא "0" שנראה כמו ניקוד
    const line = (u) => {
      const sub = !R ? '' : v === 'all' ? `ניחוש ${P(pred(l, u))} · ${inQ(u) ? `חידון ${qz(l, u)}` : 'לא בחידון'}` : out(u) ? 'עוד לא בחידון המכביסטים' : '';
      return `<div class="gtr ${u === uid ? 'mine' : ''}">${any ? `<i${out(u) ? ' class="no"' : ''}>${out(u) ? '' : inn.findIndex((w) => val(w) === val(u)) + 1}</i>` : ''}<div><b>${u === uid ? `${bdi(l.members[u]?.name)} (אני)` : nm(l.members[u]?.name, { leagueId: l.id, memberUid: u })}</b>${sub ? `<small>${sub}</small>` : ''}</div>${out(u) || !R ? '' : `<strong>${P(val(u))}</strong>`}</div>`;
    };
    const note = { all: 'הציון = נקודות הניחוש + נקודות החידון.', p: 'רק הנקודות של הניחוש הצהוב.', q: 'רק הנקודות של חידון המכביסטים.' }[v];
    return `<div class="box"><div class="sech"><b>טבלת העונה</b></div><div class="sg3">${[['all', 'ביחד'], ['p', 'ניחוש'], ['q', 'חידון']].map(([k, x]) => `<button class="${v === k ? 'on' : ''}" aria-pressed="${v === k}" data-a="gsub:${k}">${x}</button>`).join('')}</div>${!R && !bad ? '<p class="nolg">טוען...</p>' : list.map(line).join('')}<div class="gtn">${bad ? 'הניקוד לא התעדכן כרגע. ננסה שוב בכניסה הבאה.' : `${note} מי שמצטרף נכנס עם הנקודות שכבר צבר העונה.`}</div></div>`;
  }
  async function screen({ id }, alive) {
    if (!group(id)) set('<p class="load">טוען...</p>');
    const l = await getGroup(id); if (!alive()) return; if (!l) { lost(); return; }
    let bad = false;
    const draw = () => {
      c.resetReports();
      const st = c.cur().p || {}, d = duo(), n = l.memberUids.length, solo = n === 1, boss = l.managerUid === uid, open = d && (d.pOpen || d.qOpen);
      const who = open && !solo ? l.memberUids.map((u) => [u, lacks(l, u, d)]).filter((x) => x[1]) : [], known = who.length > 1;
      const no = who.filter(([u, m]) => u !== uid && m.length), ok = who.filter(([, m]) => !m.length).map(([u]) => u);
      const me = d ? myCard(d, lacks(l, uid, d), no.length) : '';
      const inv = `<div class="box"><div class="call"><b>${solo ? 'הליגה מוכנה. עכשיו החברים' : 'חסר פה מישהו?'}</b><span>${solo ? 'שולחים קישור אחד לקבוצה. גם מי שעוד לא באפליקציה יכול להצטרף.' : 'מזמינים גם מי שעוד לא באפליקציה.'}</span><button class="btn" data-a="sheet:invite:${id}">להזמין חברים</button></div></div>`;
      const last = S.last && ['locked', 'pending', 'published'].includes(S.last.status) ? rw('המשחק האחרון', `go:glast:${id}`, `מול ${esc(S.last.opponent)}`) : '';
      set(`<div class="lgh"><h2>${bdi(l.name)}</h2><span>${solo ? 'רק אתה בינתיים' : people(n)}</span></div>${solo ? inv + me : me + (known ? whoCard(l, n, no, ok, st.all) : '')}${table(l, st.v || 'all', bad)}${solo ? '' : inv}
        <div class="box">${last}${rw('השם שלי בליגה', 'go:names', bdi(l.members[uid]?.name))}${rw(boss ? (solo ? 'עריכת השם או מחיקת הליגה' : 'עריכת הליגה, חברים ויציאה') : 'חברים ויציאה מהליגה', `go:manage:${id}`)}</div>${solo ? '' : `<p class="note">${c.REPORT_TIP}</p>`}${boss ? '' : lgLink(l.name, { leagueId: id, what: 'league' })}`);
    };
    draw();
    if (S.lq?.[id] && Date.now() - (at[id] || 0) < FRESH) return;
    try { await rows(id, duo()?.mid); } catch { bad = true; }
    if (!alive()) return;
    const app = c.$('#app'), y = app.scrollTop; draw(); app.scrollTop = y; c.onChange?.();
  }
  return { duo, pred, rows, invite, inviteText, remind, screen };
}
