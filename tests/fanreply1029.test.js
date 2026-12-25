// §1029 - תגובה של אוהד על "האימות לא עבר" מופיעה ב"תקלות ופניות". הקוד נחתך מ-admin-dashboard.html לפי תוכן ומורץ.
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'admin-dashboard.html'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = SRC.indexOf(a), j = SRC.indexOf(b, i); if (i < 0 || j < 0) throw new Error('לא נמצא: ' + a); return SRC.slice(i, j); };
const LIST = cut('function fanReplyOpenList()', 'function selfDeleteOpenList()');
const PUSH = cut('  fanReplyOpenList().forEach(', '  // §750 — "כתבו לנו" מעסק (שדה note');
const ROWS = cut('const ISSUE_KIND_LABELS =', 'function unifiedIssuesTableHtml(');
const HELP = cut('function esc(v)', '// לשימוש כשמזריקים') + '\n' + cut('function escJsAttr', '\n}\n') + '\n}\n';
const ts = (d) => ({ toDate: () => new Date(d) });
const run = (fans, handled = {}) => new Function('MOCK_FANS', 'handledRegIssues', 'agoTimeLabel',
  `const toJsDate = (t) => t && t.toDate ? t.toDate() : (t || null); const fanNewerDup = (f) => f.newer || null; const q1 = (s) => "'" + s + "'";\n${HELP}\n${LIST}\n${ROWS}\nconst out = [];\n${PUSH}\nreturn { list: fanReplyOpenList(), out, html: unifiedIssueRowsHtml(out) };`)(fans, handled, () => 'לפני שעה');
let pass = 0, fail = 0;
const is = (n, a, b) => { if (a === b) pass++; else { fail++; console.log('✗', n, '| קיבלנו', a, '| ציפינו', b); } };
const fan = (o) => ({ id: 'm1', name: 'דני כהן', phone: '0500000000', email: 'd@e.f', status: 'rejected', retryAllowed: true, rejectedAt: ts('2026-10-26T19:00:00Z'), fixReplies: [{ text: 'אין לי אינסטגרם', at: ts('2026-12-24T17:37:00Z') }], ...o });

const one = run([fan()]);
is('תגובה פתוחה מופיעה', one.out.length, 1); is('עם מה שכתב', one.out[0].meta, 'אין לי אינסטגרם\nעוד לא שלח תיקון\n0500000000 · d@e.f');
is('נספרת כפתוחה', /urgent: l => l\.length/.test(cut("{ key: 'fanReply'", '},')), true);
is('כפתור לכרטיס האוהד', one.html.includes("selectTask2('fan','m1')"), true); is('התווית', one.html.includes('הגיב על אימות'), true);
is('§1035 נרשם מחדש: כתוב', run([fan({ newer: { id: 'n' } })]).out[0].meta.includes('נרשם מחדש'), true);
const key = one.list[0].key;
is('"טיפלתי" נושא את המפתח', one.html.includes("markRegIssueHandled('" + key + "'"), true);
is('סומן כטופל: ירד', run([fan()], { [key]: { at: 'x' } }).out.length, 0);
const again = fan(); again.fixReplies = [...again.fixReplies, { text: 'עוד משהו', at: ts('2026-12-25T08:00:00Z') }];
const a2 = run([again], { [key]: { at: 'x' } });
is('הגיב שוב אחרי "טיפלתי": חזר', a2.out.length, 1); is('האחרונה מוצגת', a2.list[0].text, 'עוד משהו'); is('ומספר התגובות', a2.out[0].title.includes('2 תגובות'), true);
is('אושר: לא מופיע', run([fan({ status: 'approved' })]).out.length, 0);
is('ממתין בלי תיקון: לא מופיע', run([fan({ status: 'pending' })]).out.length, 0);
const fixed = run([fan({ status: 'pending', retryAllowed: false, fixedAt: ts('2026-12-24T18:00:00Z') })]);
is('§1035 שלח גם תיקון: נשאר עד "טיפלתי"', fixed.out.length, 1); is('ונכתב שיש תיקון', fixed.out[0].meta.includes('שלח גם תיקון'), true);
is('ויורד ב"טיפלתי"', run([fan({ status: 'pending', fixedAt: ts('2026-12-24T18:00:00Z') })], { [fixed.list[0].key]: { at: 'x' } }).out.length, 0);
is('תגובה מלפני הדחייה האחרונה: לא מופיעה', run([fan({ rejectedAt: ts('2026-12-25T00:00:00Z') })]).out.length, 0);
is('בלי תגובות / שדה חסר', run([fan({ fixReplies: undefined }), fan({ fixReplies: [] }), fan({ fixReplies: [null, {}] })]).out.length, 0);
is('טקסט של אוהד לא נכנס כקוד', run([fan({ fixReplies: [{ text: '<img src=x onerror=1>', at: ts('2026-12-24T17:37:00Z') }] })]).html.includes('<img'), false);
is('החדש קודם', run([fan({ id: 'old' }), fan({ id: 'new', fixReplies: [{ text: 'x', at: ts('2026-12-24T20:00:00Z') }] })]).list[0].f.id, 'new');
if (process.argv[2]) fs.writeFileSync(process.argv[2], '<!DOCTYPE html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width">' + (SRC.match(/<style[\s\S]*?<\/style>/g) || []).join('') + '<body style="padding:16px;display:block">' + run([fan(), again]).html);
console.log(`${fail ? '✗' : '✓'} ${pass} עברו, ${fail} נכשלו`);
process.exit(fail ? 1 : 0);
