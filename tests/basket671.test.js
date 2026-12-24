// §671 — הסל + "סיכום ושליחה". הקוד נחתך מ-admin-dashboard.html לפי תוכן (§361) ומורץ מול Firestore מדומה:
// §705: ✅/❌ על בקשה נכתבים לעסק מיד, והסל הוא רק להודעה. סימונים ישנים ב-settings/bizStaged עוד נכתבים בשליחה.
// 4 התוצאות לעסק מאושר ו-3 לממתין (§675: מוסתר = "נשאר מוסתר"). עודכן ב-22.12 - הבדיקה נשארה על הכללים של §671.
const fs = require('fs');
const path = require('path');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'admin-dashboard.html'), 'utf8');
function cut(startMarker, endMarker) {
  const a = SRC.indexOf(startMarker);
  if (a < 0) throw new Error(`עוגן ההתחלה לא נמצא: ${startMarker}`);
  const b = SRC.indexOf(endMarker, a);
  if (b < 0) throw new Error(`עוגן הסיום לא נמצא: ${endMarker}`);
  return SRC.slice(a, b);
}
const QJ = cut('const QJ_LINE_PREFIX', '// §659ג — רמי');
const WAIT = cut('var WAIT_REASONS = [', '// הפס בראש הכרטיס');
const STAGE = cut('// ══ §671 — "הסל"', '// קפיצה מתקציר-השינויים');
const SUM = cut('// ══ §671 — "סיכום ושליחה"', '// הפס למעלה בכרטיס');
// פונקציות עזר אמיתיות מהדף (לא חיקוי), עד הסוגר שבתחילת שורה
const fnSrc = (head) => cut(head, '\n}') + '\n}';
const HELP = ['function kosherMissing(b) {', 'function bizOwnerVerifStatus(b) {', 'function bizOwnerVerifOpen(b) {'].map(fnSrc).join('\n').replace(/\r/g, '');
const ROUTES = cut('window.approveBiz = async function(id) {', 'async function doApproveBiz') + cut('window.rejectApprovedBiz', 'window.restoreBizToPending');

function build(biz, opts = {}) {
  const writes = [], logs = [], sent = [], calls = [];
  const els = {};
  const getEl = (id) => els[id] || null;
  const modal = { style: { display: 'none' }, set innerHTML(h) { this._h = h; parse(h); }, get innerHTML() { return this._h || ''; } };
  // מה שהחלון מצייר – כותרת, טקסט, וואטסאפ – כאלמנטים שהבדיקה יכולה לקרוא ולשנות
  function parse(h) {
    const t = /id="bnTitle"[^>]*value="([^"]*)"/.exec(h); els.bnTitle = t ? { value: t[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&') } : null;
    const x = /id="bnText"[^>]*>([\s\S]*?)<\/textarea>/.exec(h); els.bnText = x ? { value: x[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>') } : null;
    els.bnErr = { textContent: '' }; els.bnGo = { disabled: false, textContent: '' };
  }
  const env = {
    window: {}, db: {}, document: { getElementById: getEl },
    bizStaged: opts.staged || {}, QJ_DECIDED: opts.decided || {},
    findBiz: (id) => (id === biz.id ? biz : null),
    bizOpenRows: () => opts.rows || [],   // §712
    doc: (_db, coll, id) => `${coll}/${id}`,
    setDoc: async (ref, data) => { writes.push(['setDoc', ref, data]); },
    updateDoc: async (ref, u) => { writes.push(['updateDoc', ref, u]); },
    deleteField: () => '__del__', serverTimestamp: () => 'TS',
    logActivity: async (c, id, e) => { logs.push(e); },
    renderMain: () => {}, renderMainPreserveScroll: () => {},
    DIFF_FIELD_LABELS_MOCK: { coverPhoto: 'תמונה מייצגת', phone: 'טלפון', discountText: 'ההטבה' },
    DIFF_SECTION_NAMES: {}, fmtActivityVal: (v) => String(v),
    PENDING_COMPANION_FIELDS: { coverPhoto: ['coverPhotoThumb'] },
    bizMissingCardTitle: () => false, confirmMissingCardTitle: () => true,
    prunedPending: (_b, p) => (Object.keys(p).length ? p : null),
    withChangeDecision: (b, field, decision) => [...(b.changeDecisions || []), { field, decision }],
    syncOwnerFieldsToMember: async () => {}, hydrateBiz: (_id, b) => b, computeHealthScore: () => 0,
    qjEq: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    qjNoteOpen: () => calls.push('noteOpen'), qjLoadDecided: () => {},
    qjCloseDecided: async (id, why) => { calls.push(['closeDecided', why]); delete env.QJ_DECIDED[id]; },
    bnEl: () => modal, bnClose: () => { modal.style.display = 'none'; },
    bnChannels: () => ({ app: true, push: true, mail: true }), bnChanHtml: () => '', BN_TITLE_MAX: 60,
    bnSend: async (b, title, text, mode, closes) => { sent.push({ title, text, mode, closes }); return { ok: true, text: 'נשלח' }; },
    esc: (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    approveBizWithMemberBatch: async (b) => { writes.push(['approveBatch', b.id]); },
    setBizStatusWithOwner: async (b, u, to, o) => { writes.push(['setBizStatusWithOwner', u, to, o]); },
    bizReviewedCount: () => 5, BIZ_REVIEW_SECTIONS: [1, 2, 3, 4, 5],
    confirmSuspectEmail: () => true, confirm: () => true,
    waLink: (p, m) => 'https://wa.me/' + p + '?text=' + encodeURIComponent(m), applyBizTpl: (t, n) => t.replace('{name}', n || ''), bizDashUrl: (t) => 'https://x/bd?token=' + t,
    bumpWaNudge: () => {}, setTimeout: (f) => f(), pendingLiveValue: (o, k) => o[k],
    _bn: null, bsDrafts: {}, _bizSummaries: {}, CURRENT_ADMIN: { uid: 'u', name: 'מנהל' },   // §684 · §685
    collection: (_db, ...p) => p.join('/'), addDoc: async (ref, d) => { writes.push(['addDoc', ref, d]); },
    alert: (m) => { calls.push(['alert', m]); }, ownerFanOfBiz: () => null, ownerKeepFanBtnsHtml: () => '', ownerAskable: () => false, ownerAskText: () => '',   // §822
  };
  const body = `${HELP}\n${QJ}\n${WAIT}\nfunction bizStagedOf(id) { return bizStaged[id] || {}; }\n${STAGE}\n${SUM}\n${ROUTES}
    return { w: window, commitBizStaged, bizStagedEntry, bsBuildText, bsOutcomes, bizInFix, getBn: () => _bn, setBn: (v) => { _bn = v; } };`;
  const fn = new Function(...Object.keys(env), body);
  return { ...fn(...Object.values(env)), env, writes, logs, sent, calls, modal, els };
}

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } }
const bizW = (writes) => writes.filter(w => w[0] === 'updateDoc' && w[1].startsWith('businesses/'));

(async () => {
  const pc = () => ({ phone: '052', coverPhoto: 'new.jpg', coverPhotoThumb: 'new_t.jpg', discountText: 'הנחה' });
  console.log('\n— §705: ✅/❌ על בקשה נכתב לעסק מיד —');
  {
    const b = { id: 'b1', name: 'גז', status: 'approved', phone: '050', coverPhoto: 'old.jpg', discountText: 'ישן', pendingChanges: pc() };
    const t = build(b);
    await t.w.approveChangeField('b1', 'phone');
    ok(bizW(t.writes).length === 1 && bizW(t.writes)[0][2].phone === '052' && b.phone === '052', 'אישור נכתב לעסק מיד');
    ok(b.pendingChanges && !('phone' in b.pendingChanges) && b.pendingChanges.coverPhoto === 'new.jpg' && b.coverPhoto === 'old.jpg', 'שאר הבקשות נשארו פתוחות');
    await t.w.approveChangeField('b1', 'coverPhoto');
    await t.w.rejectChangeField('b1', 'discountText');
    ok(b.coverPhoto === 'new.jpg' && b.coverPhotoThumb === 'new_t.jpg', 'התמונה אושרה עם הממוזערת');
    ok(b.discountText === 'ישן' && !bizW(t.writes).some(w => 'discountText' in w[2]), 'הבקשה שנדחתה לא נכתבה');
    ok(b.pendingChanges === null && b.changeDecisions.length === 3, 'הבקשות התרוקנו, 3 החלטות לבעל העסק');
    ok(!t.writes.some(w => w[1] === 'settings/bizStaged'), 'שום דבר לא נכנס ל-settings/bizStaged');
    ok((t.env.QJ_DECIDED.b1 || []).length === 3, '3 פריטים בסל להודעה');
    ok(t.logs.filter(l => /^אושר שינוי/.test(l.title)).length === 2 && t.logs.filter(l => /^נדחה שינוי/.test(l.title)).length === 1 && t.logs.filter(l => l.noteItem).length === 3, 'ביומן: "אושר שינוי" ×2, "נדחה שינוי" ×1, 3 פריטי סל');
    ok(t.calls.filter(c => c === 'noteOpen').length === 3, 'חלון ההערה קופץ אחרי כל החלטה');
    const n = bizW(t.writes).length;
    t.w.bsOpen('b1'); await t.w.bsGo();
    ok(bizW(t.writes).length === n && t.sent.length === 1 && t.sent[0].mode === 'changes', '"סיכום ושליחה": הודעה אחת, בלי כתיבה נוספת לעסק');
  }

  console.log('\n— סימונים ישנים שנשארו ב-settings/bizStaged (§671) —');
  {
    const st = () => ({ b1: { phone: { d: 'approved', req: '052', label: 'טלפון' }, coverPhoto: { d: 'approved', req: 'new.jpg', label: 'תמונה מייצגת' }, discountText: { d: 'rejected', req: 'הנחה', label: 'ההטבה' } } });
    const b = { id: 'b1', name: 'גז', status: 'approved', phone: '050', pendingChanges: pc() };
    const t = build(b, { staged: st() });
    const okc = await t.commitBizStaged(b);
    const w = bizW(t.writes);
    ok(okc && w.length === 1, 'עדכון אחד לעסק');
    const u = w[0][2];
    ok(u.phone === '052' && u.coverPhoto === 'new.jpg' && u.coverPhotoThumb === 'new_t.jpg', 'אושרו: טלפון + תמונה עם הממוזערת');
    ok(!('discountText' in u) && u.pendingChanges === null && u.changeDecisions.length === 3, 'ההטבה נדחתה, pendingChanges התרוקן, 3 החלטות');
    ok(t.writes.some(x => x[0] === 'setDoc' && x[2].b1 === '__del__') && !t.env.bizStaged.b1, 'הסל הישן נמחק אחרי הכתיבה');

    const b2 = { ...b, pendingChanges: pc() }, t2 = build(b2, { staged: st() });
    await t2.w.unstageChangeField('b1', 'discountText');
    ok(!t2.env.bizStaged.b1.discountText && t2.env.bizStaged.b1.phone && bizW(t2.writes).length === 0, 'ביטול סימון מוריד רק אותו');
    ok(t2.logs.at(-1).noteItem.decision === 'unstaged', 'נרשם "unstaged" ביומן (כדי שרענון לא יחזיר אותו)');
  }
  {
    // בעל העסק שלח ערך אחר לאותו שדה אחרי הסימון – הסימון לא חל
    const b = { id: 'b2', name: 'x', status: 'approved', pendingChanges: { phone: '053' } };
    const t = build(b, { staged: { b2: { phone: { d: 'approved', req: '052', label: 'טלפון' } } } });
    ok(!t.bizStagedEntry(b, 'phone'), 'סימון על ערך ישן לא תקף');
    await t.commitBizStaged(b);
    ok(bizW(t.writes).length === 0, 'ולא נכתב');
  }

  console.log('\n— "סיכום ושליחה": עסק מאושר —');
  {
    const b = { id: 'nrg', name: 'N.r.g gas', status: 'approved', ownerFirst: 'נריה', ownerPhone: '0501234567', accessToken: 'tok' };
    const t = build(b, { decided: { nrg: [{ label: 'תמונות', decision: 'remark', note: 'התמונה חתוכה' }] } });
    ok(JSON.stringify(t.bsOutcomes(b)) === '["save","fixStay","fixHide","reject"]', '4 אפשרויות: לשמור / צריך לתקן נשאר / יורד / דחייה');
    t.w.bsOpen('nrg', 'fix');
    ok(t.getBn().outcome === null, '"צריך לתקן" על עסק מאושר – לא נבחר מראש נשאר/יורד');
    // §675ד - ההערה על שלב התמונות בולעת את הסיבות האוטומטיות של אותו שלב: שורה אחת
    const LINE = 'תמונה ראשית, לוגו - התמונה חתוכה';
    ok(t.getBn().other === LINE && !t.getBn().reasons.includes('cover') && !t.getBn().reasons.includes('logo'), 'הערה על שלב + הסיבות שלו = שורה אחת');
    t.w.bsSet('outcome', 'fixHide');
    // החלון מצויר מחדש – הטקסט נבנה מהסל
    ok(t.els.bnText.value.split('התמונה חתוכה').length === 2 && t.els.bnText.value.includes('• ' + LINE), 'ההודעה: השורה המשולבת, פעם אחת');
    ok(/מוסתר מהאתר/.test(t.els.bnText.value), 'ההודעה אומרת שהעסק מוסתר');
    await t.w.bsGo();
    const u = bizW(t.writes)[0][2];
    ok(u.status === 'pending' && u.approvedAt === null && u.fixHidden === true, 'יורד מהאתר: pending + fixHidden');
    ok(u.inReview === true && u.inReviewReasons.includes('deal') && u.inReviewReasons.includes('other') && u.inReviewOther === LINE, 'inReview + הסיבות + other – מה שמסך "העסק שלך אצלנו" קורא');
    ok(t.sent.length === 1 && t.sent[0].mode === 'fix' && t.sent[0].closes === true, 'הודעה אחת יצאה (fix), והסל נסגר');
    ok(t.logs.some(l => l.type === 'fixRound' && l.fixRound.hidden === true), 'הסבב נשמר ביומן (fixRound)');
    const href = (/href="([^"]*wa\.me[^"]*)"/.exec(t.modal.innerHTML) || [])[1] || '';
    const waMsg = decodeURIComponent((href.replace(/&amp;/g, '&').split('?text=')[1]) || '');
    ok(/wa\.me\/0501234567/.test(href) && /היי נריה/.test(waMsg) && /תמונה ראשית/.test(waMsg) && /token=tok/.test(waMsg), 'מסך הסיום: כפתור וואטסאפ – "היי נריה", מה חסר, קישור לדשבורד');
  }
  {
    const b = { id: 'a', name: 'א', status: 'approved' };
    const t = build(b);
    t.w.bsOpen('a', 'fix'); t.w.bsSet('outcome', 'fixStay'); t.w.bsReason({ checked: true, value: 'deal' });
    await t.w.bsGo();
    const u = bizW(t.writes)[0][2];
    ok(!('status' in u) && u.fixHidden === false && u.inReview === true, 'נשאר באתר: status לא נוגעים, fixHidden=false');
    ok(t.bizInFix({ ...b, ...u, status: 'approved' }), 'bizInFix מזהה עסק מאושר שצריך לתקן');
  }
  {
    const b = { id: 'a', name: 'א', status: 'approved' };
    const t = build(b);
    t.w.bsOpen('a', 'fix'); t.w.bsSet('outcome', 'fixStay');
    t.getBn().reasons = []; t.getBn().other = '';
    await t.w.bsGo();
    ok(bizW(t.writes).length === 0 && /אין כלום ברשימת/.test(t.els.bnErr.textContent), '"צריך לתקן" בלי לסמן מה חסר – לא נשמר');
  }
  {
    const b = { id: 'a', name: 'א', status: 'approved', pendingChanges: { phone: '1' } };
    const t = build(b, { staged: { a: { phone: { d: 'approved', req: '1', label: 'טלפון' } } }, decided: { a: [{ label: 'טלפון', decision: 'approved' }] } });
    t.w.bsOpen('a');
    ok(t.getBn().outcome === 'save', 'מהפס: עסק מאושר – "רק לשמור ולעדכן" מסומן');
    ok(/✅ אושר: טלפון/.test(t.els.bnText.value), 'ההודעה: ✅ אושר: טלפון');
    await t.w.bsGo();
    ok(bizW(t.writes)[0][2].phone === '1' && t.sent.length === 1 && t.sent[0].mode === 'changes', 'נשמר + הודעת "עדכון על השינויים"');
  }
  {
    const b = { id: 'a', name: 'א', status: 'approved' };
    const t = build(b);
    t.w.rejectApprovedBiz('a');
    ok(t.getBn().outcome === 'reject' && t.els.bnText.value === '', '"✗ דחייה" – נפתח עם דחייה, בלי טקסט');
    await t.w.bsGo();
    const r = t.writes.find(w => w[0] === 'setBizStatusWithOwner');
    ok(r && r[2] === 'rejected' && r[3].keepOwner === true && !r[3].mail && r[1].inReview === false, 'נדחה; הבעלים לא נדחה מעצמו (§1006 - לפי התשובה בחלון), סימון התיקון נמחק');
    ok(t.sent.length === 0, 'לעסק לא נשלח כלום (החלטת רמי)');
  }

  console.log('\n— "סיכום ושליחה": עסק ממתין —');
  {
    const b = { id: 'p', name: 'פ', status: 'pending', inReview: true, inReviewReasons: ['cover'], fixHidden: true };
    const t = build(b);
    ok(JSON.stringify(t.bsOutcomes({ id: 'p', status: 'pending' })) === '["approve","fix","reject"]', '3 אפשרויות: אישור / צריך לתקן / דחייה');
    ok(JSON.stringify(t.bsOutcomes(b)) === '["approve","fixHide","reject"]', '§675: עסק מוסתר – "צריך לתקן" משאיר אותו מוסתר');
    t.w.approveBiz('p');
    ok(t.getBn().outcome === 'approve', '"✅ אשר" פותח את החלון עם אישור');
    await t.w.bsGo();
    ok(t.writes.some(w => w[0] === 'approveBatch'), 'אושר (approveBizWithMemberBatch)');
    ok(b.inReview === false && b.fixHidden === false, 'האישור מנקה את "צריך לתקן" ואת ההסתרה (בכתיבה – approveBizWithMemberBatch)');
    ok(t.sent.length === 0, 'בלי טקסט – בלי הודעה נוספת (מייל האישור הרגיל יוצא כרגיל)');
  }
  {
    const b = { id: 'p', name: 'פ', status: 'pending' };
    const t = build(b);
    t.w.bsOpen('p', 'fix');
    t.getBn().reasons = ['logo'];
    t.w.bsSet('reasons', ['logo']);
    await t.w.bsGo();
    const u = bizW(t.writes)[0][2];
    ok(u.inReview === true && u.fixHidden === false && !('status' in u) && u.inReviewAt === 'TS', 'ממתין → צריך לתקן: נשאר pending, inReviewAt חדש');
  }

  console.log('\n— §712: ✅ מהריבוע סוגר את הבקשה שלנו רק כשזה השדה האחרון בשורה —');
  {
    const ask = { key: 'cover', text: 'תמונה ראשית' };
    const b = { id: 'b1', status: 'pending', inReview: true, inReviewReasons: ['cover'], inReviewOther: '', pendingChanges: { coverPhoto: 'n', phone: '05' } };
    let t = build(b, { rows: [{ k: 'cover', items: [{ field: 'coverPhoto' }], asks: [ask] }] });
    await t.w.approveChangeField('b1', 'coverPhoto');
    ok(bizW(t.writes)[0][2].inReview === false, 'שדה אחרון בשורה – הבקשה נסגרת');
    const b2 = { ...b, pendingChanges: { discountTextFull: 'a', discountCode: 'b' } };
    t = build(b2, { rows: [{ k: 'deal', items: [{ field: 'discountTextFull' }, { field: 'discountCode' }], asks: [ask] }] });
    await t.w.approveChangeField('b1', 'discountTextFull');
    const u = bizW(t.writes)[0][2];
    ok(!('inReview' in u) && !('inReviewReasons' in u), 'נשאר עוד שדה בשורה – הבקשה נשארת');
  }

  console.log(`\n${pass} עברו, ${fail} נכשלו`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
