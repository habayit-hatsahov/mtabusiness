// §661 — בעל עסק = כרטיס אחד. הפונקציות נחתכות מ-admin-dashboard.html לפי תוכן (הלקח של §361)
// ומורצות מול נתונים מלאכותיים: מי יורד מרשימות האוהדים, חסימת האישור, והדחייה/השחזור יחד עם העסק.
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
const LISTS = cut('// ══ §661 — בעל עסק = כרטיס אחד', 'function fanClassCounts() {');
const BLOCK = cut('// §661 — 🔴 חסימה בכתיבה', 'window.approveFan');
const CASCADE = cut('// ══ §661 — דחייה/שחזור של עסק', '// §661 — הוצא מ-fanFullDetailHtml');
const PREP = cut('// §1006 - asFan:', '// ══ §661 — דחייה/שחזור של עסק');
const KEEP = cut('// §1006 - גם בעלים שעוד ממתין', 'window.keepOwnerAsFan') + cut('async function doKeepOwnerAsFan', '// §819ב');
const MISMATCH = cut('function ownerMismatch(b, f) {', 'function ownerMemberCardHtml(b) {');

function build(bizList, fanList) {
  const writes = [], logs = [];
  const env = {
    MOCK_BUSINESSES: bizList, MOCK_FANS: fanList,
    db: {}, CURRENT_ADMIN: { name: 'בדיקה' },
    doc: (_db, coll, id) => `${coll}/${id}`,
    serverTimestamp: () => 'TS', arrayUnion: (x) => ({ union: x }),
    fmtDateTime: () => 'DT',
    writeBatch: () => { const ops = []; return { update: (ref, u) => ops.push([ref, u]), set: (ref, u) => ops.push([ref, u]), commit: async () => { writes.push(...ops); } }; },
    logActivity: (coll, id, e) => { logs.push([coll + '/' + id, e.title]); },
    // §1006
    esc: (x) => String(x), alert: () => {}, findBiz: (id) => bizList.find(b => b.id === id), MEMBER_CODES: {}, noteMemberCode: () => {},
    allocateMemberNumber: async () => 777, generateLoginCode: async () => '123456', updateDoc: async (ref, u) => { writes.push([ref, u]); },
    getDoc: async (ref) => { const id = String(ref).split('/')[1], f = String(ref).startsWith('members/') && fanList.find(x => x.id === id); return { exists: () => !!f, data: () => f || undefined }; },
    getDocs: async () => ({ empty: true, docs: [] }), query: () => null, collection: () => null, where: () => null,
  };
  const body = `${LISTS}\n${BLOCK}\n${PREP}\n${CASCADE}\n${KEEP}\n${MISMATCH}
    return { ownerAskable, ownerAskText, ownerKeepFanBtnsHtml, doApproveOwnerAsFan, doRejectOwnerWithBiz, ownerBizOf, isBizOwnerFan, fanCardList, fanPendingList, ownerApproveBlock, ownerFanOfBiz, ownerCascadeUpdate, setBizStatusWithOwner, ownerMismatch };`;
  const fn = new Function(...Object.keys(env), body);
  return { api: fn(...Object.values(env)), writes, logs };
}

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } }

const bizs = [
  { id: 'bP', name: 'ממתין', status: 'pending', ownerMemberId: 'oP' },
  { id: 'bA', name: 'מאושר', status: 'approved', ownerMemberId: 'oA' },
  { id: 'bR', name: 'נדחה', status: 'rejected', ownerMemberId: 'oR' },
  { id: 'bL', name: 'רק linkedBusinessId', status: 'pending' },
  { id: 'bPre', name: 'בעלים אושר לפני', status: 'pending', ownerMemberId: 'oPre' },
];
const fans = [
  { id: 'fan', name: 'אוהד רגיל', status: 'pending' },
  { id: 'oP', name: 'בעלים ממתין', status: 'pending', isBusinessOwner: true },
  { id: 'oA', name: 'בעלים מאושר', status: 'approved', isBusinessOwner: true },
  { id: 'oR', name: 'בעלים של נדחה', status: 'pending', isBusinessOwner: true },
  { id: 'oL', name: 'מקושר הפוך', status: 'pending', isBusinessOwner: true, linkedBusinessId: 'bL' },
  { id: 'orphan', name: 'העסק נמחק', status: 'approved', isBusinessOwner: true, linkedBusinessId: 'gone' },
  { id: 'oPre', name: 'אושר באישור הגורף', status: 'approved', isBusinessOwner: true },
];

console.log('\n— מי נשאר ברשימת האוהדים —');
{
  const { api } = build(bizs, fans);
  const ids = api.fanCardList().map(f => f.id).sort();
  ok(JSON.stringify(ids) === JSON.stringify(['fan', 'orphan']), `רק אוהד רגיל ובעלים שהעסק שלו נמחק (${ids})`);
  ok(api.fanPendingList().map(f => f.id).join() === 'fan', 'ממתינים: בלי אף בעל עסק, בכל סטטוס של העסק');
  ok(api.ownerBizOf(fans.find(f => f.id === 'oL')).id === 'bL', 'קישור דרך linkedBusinessId בלבד נמצא');
}

console.log('\n— חסימת אישור כאוהד —');
{
  const { api } = build(bizs, fans);
  const F = id => fans.find(f => f.id === id);
  ok(api.ownerApproveBlock(F('oP')).id === 'bP', 'בעלים של עסק ממתין – חסום');
  ok(api.ownerApproveBlock(F('oR')).id === 'bR', 'בעלים של עסק שנדחה – חסום');
  ok(api.ownerApproveBlock(F('oA')) === null, 'בעלים של עסק מאושר – לא חסום');
  ok(api.ownerApproveBlock(F('fan')) === null, 'אוהד רגיל – לא חסום');
  ok(api.ownerApproveBlock(F('orphan')) === null, 'בעלים שהעסק שלו נמחק – אוהד רגיל, לא חסום');
}

(async () => {
  console.log('\n— דחיית עסק —');
  {
    const { api, writes } = build(bizs, fans.map(f => ({ ...f })));
    await api.setBizStatusWithOwner(bizs[0], { status: 'rejected' }, 'rejected');
    ok(writes.length === 2, 'כתיבה אחת לעסק ואחת לבעלים, באותו batch');
    const m = writes.find(w => w[0] === 'members/oP');
    ok(m && m[1].status === 'rejected' && m[1].rejectKind === 'final' && m[1].retryAllowed === false, 'הבעלים נדחה – סופית');
    ok(m && m[1].rejectEmailStatus === 'pending', 'מייל דחייה יוצא');
  }
  {
    const { api, writes } = build(bizs, fans);
    await api.setBizStatusWithOwner(bizs[0], { status: 'rejected' }, 'rejected', { mail: false });
    ok(writes.find(w => w[0] === 'members/oP')[1].rejectEmailStatus === 'skipped', 'כשרמי כתב הודעה מהתיבה – בלי מייל דחייה נוסף');
  }
  {
    const { api, writes } = build(bizs, fans);
    await api.setBizStatusWithOwner(bizs[4], { status: 'rejected' }, 'rejected');
    ok(writes.length === 1 && writes[0][0] === 'businesses/bPre', 'בעלים שכבר מאושר כחבר – לא נדחה אוטומטית');
  }

  console.log('\n— שחזור עסק לממתין —');
  {
    const fs2 = fans.map(f => f.id === 'oR' ? { ...f, status: 'rejected' } : f);
    const { api, writes } = build(bizs, fs2);
    await api.setBizStatusWithOwner(bizs[2], { status: 'pending' }, 'pending');
    const m = writes.find(w => w[0] === 'members/oR');
    ok(m && m[1].status === 'pending' && m[1].rejectedAt === null, 'בעלים שנדחה חוזר לממתין יחד עם העסק');
  }
  {
    const { api, writes } = build(bizs, fans);
    await api.setBizStatusWithOwner(bizs[2], { status: 'pending' }, 'pending');
    ok(writes.length === 1, 'בעלים ממתין – אין מה לשנות');
  }

  console.log('\n— חריגות בכרטיס בעל העסק —');
  {
    const { api } = build(bizs, fans);
    const mm = (b, f) => api.ownerMismatch(b, f);
    ok(mm({ status: 'approved' }, { status: 'pending' }).to === 'approved', 'עסק מאושר + בעלים לא מאושר → כפתור אישור');
    const askP = mm({ status: 'rejected' }, { status: 'pending', name: 'דנה' });
    ok(askP.keepFan && askP.warn && !askP.to && /לאשר רק אותו/.test(askP.text), '§1006 עסק נדחה + בעלים ממתין → שאלה: לאשר רק אותו כאוהד?');
    ok(mm({ status: 'pending' }, { status: 'rejected' }).to === 'pending', 'עסק ממתין + בעלים נדחה → כפתור החזרה');
    const pre = mm({ status: 'pending' }, { status: 'approved' });
    ok(pre && !pre.warn && !pre.to, 'בעלים שאושר לפני העסק → לידיעה בלבד, בלי כפתור');
    ok(mm({ status: 'approved' }, { status: 'approved' }) === null, 'שניהם מאושרים → אין שורה');
    ok(mm({ status: 'pending' }, { status: 'pending' }) === null, 'שניהם ממתינים → אין שורה');
  }

  console.log('\n— §1006: לאשר רק את החבר כשהעסק נדחה —');
  {
    const bs = bizs.map(b => ({ ...b })), fs2 = fans.map(f => ({ ...f }));
    const { api, writes, logs } = build(bs, fs2);
    await api.setBizStatusWithOwner(bs[0], { status: 'rejected' }, 'rejected', { keepOwner: true });
    ok(writes.length === 1 && writes[0][0] === 'businesses/bP', 'הדחייה עצמה לא נוגעת בבעלים הממתין');
    writes.length = 0;
    const f = fs2.find(x => x.id === 'oP');
    await api.doApproveOwnerAsFan(bs[0], f);
    const m = writes.find(w => w[0] === 'members/oP'), b = writes.find(w => w[0] === 'businesses/bP'), c = writes.find(w => w[0] === 'memberCodes/oP');
    ok(m && m[1].status === 'approved' && m[1].memberNumber === 777 && m[1].loginCodeEmailStatus === 'pending', 'אושר, קיבל מספר חבר, ומייל הקוד בתור');
    ok(m && m[1].isBusinessOwner === false && m[1].linkedBusinessId === null && m[1].formerBusinessId === 'bP', 'מנותק מהעסק - המייל הוא "אושרתם" הרגיל, לא מכתב העסק');
    ok(c && c[1].loginCode === '123456', 'קוד כניסה נוצר באותה כתיבה');
    ok(b && b[1].ownerMemberId === null && b[1].formerOwnerMemberId === 'oP' && !('status' in b[1]), 'העסק נשאר דחוי ומנותק מהאדם');
    ok(!('rejectEmailStatus' in m[1]), 'בלי מייל דחייה');
    ok(logs.some(l => l[0] === 'members/oP') && logs.some(l => l[0] === 'businesses/bP'), 'נרשם ביומן של שניהם');
    ok(f.status === 'approved' && api.ownerFanOfBiz(bs[0]) === null, 'המסך מתעדכן מיד - אין עוד קישור');
  }
  {
    const fs2 = fans.map(f => ({ ...f })), { api, writes } = build(bizs, fs2);
    await api.doRejectOwnerWithBiz(bizs[0], fs2.find(x => x.id === 'oP'));
    ok(writes[0][1].status === 'rejected' && writes[0][1].rejectEmailStatus === 'skipped', '"לדחות גם אותו" - נדחה, ובאמת לא נשלח מייל');
  }
  {
    const { api } = build(bizs, fans);
    ok(/לאשר רק אותו כאוהד/.test(api.ownerKeepFanBtnsHtml('bP')) && /להשאיר אותו כאוהד/.test(api.ownerKeepFanBtnsHtml('bPre')), 'נוסח הכפתור לפי מצב הבעלים');
    ok(!api.ownerAskable({ status: 'rejected' }) && !api.ownerAskable(null), 'בעלים שכבר נדחה / אין בעלים - אין שאלה');
    ok(!/mail: !text/.test(SRC), 'חלון הדחייה לא מפעיל מייל דחייה כשאין הודעה');
  }

  console.log(`\n${pass} עברו · ${fail} נכשלו`);
  process.exit(fail ? 1 : 0);
})();
