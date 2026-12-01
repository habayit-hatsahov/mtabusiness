// §824 – תגיות 'יין ואלכוהול' + 'מכולות וקיוסקים' באוכל. הרצה יבשה כברירת מחדל; --apply לכתיבה. idempotent.
const fs = require('fs');
const crypto = require('crypto');

const KEY = JSON.parse(fs.readFileSync('C:/Users/User/Downloads/habayit-hatsahov-firebase-adminsdk-fbsvc-435903db31.json', 'utf8'));
const DOCS = `projects/${KEY.project_id}/databases/(default)/documents`;
const API = `https://firestore.googleapis.com/v1/${DOCS}`;
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');

async function getToken() {
  const now = Math.floor(Date.now() / 1000);
  const claim = { iss: KEY.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', exp: now + 3600, iat: now };
  const u = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64(claim);
  const sig = crypto.createSign('RSA-SHA256').update(u).sign(KEY.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: u + '.' + sig }) });
  const j = await r.json();
  if (!j.access_token) throw new Error(JSON.stringify(j));
  return j.access_token;
}

async function listAll(token, coll) {
  const out = [];
  let pageToken = '';
  do {
    const url = `${API}/${coll}?pageSize=300${pageToken ? '&pageToken=' + pageToken : ''}`;
    const j = await (await fetch(url, { headers: { Authorization: `Bearer ${token}` } })).json();
    if (j.error) throw new Error(j.error.message);
    for (const d of j.documents || []) out.push({ id: d.name.split('/').pop(), f: d.fields || {} });
    pageToken = j.nextPageToken || '';
  } while (pageToken);
  return out;
}

const APPLY = process.argv.includes('--apply');
const WINE = 'יין ואלכוהול', KIOSK = 'מכולות וקיוסקים';
const NEW_FOOD = ['מסעדות וברים', 'בתי קפה ומאפיות', 'קצביות ודגים', 'קייטרינג ושף פרטי', 'מתוקים, פיצוחים ופירות יבשים', WINE, KIOSK];
const CLEAR = { tagSuggestion: '', tagSecondSuggestion: '', alsoCategorySuggestion: '', noTagFits: false };
const JOBS = [
  { id: 'va96rHSHHFHTXTBHTVca', label: 'הרטמן יזמות', set: { tags: [WINE], ...CLEAR }, pub: null, why: 'תגית חדשה "יין ואלכוהול" (בקשת העסק: "אלכוהול")' },
  { id: 'VZGqP2aAwRXORzD2q3EE', label: 'היבואן', set: { categoryPrimary: 'food', alsoUnderCategory: 'events', tags: [WINE] }, pub: ['categoryPrimary', 'alsoUnderCategory', 'tags'], why: 'אירועים ← אוכל, תגית "יין ואלכוהול", מופיע גם תחת אירועים' },
  { id: 'vS7y8DRkODDDGWplXniN', label: 'סטאר מרקט', set: { tags: [KIOSK] }, pub: null, why: '"מסעדות וברים" ← "מכולות וקיוסקים"' },
  { id: 'T4wBTDsdrBxeoC3IBY47', label: 'קנטו חנות ממתקים', set: { tags: [KIOSK] }, pub: ['tags'], why: '"מתוקים, פיצוחים ופירות יבשים" ← "מכולות וקיוסקים"' },
];
const toFs = (v) => v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(toFs) } } : { stringValue: String(v) };
const fromFs = (x) => !x ? undefined : 'stringValue' in x ? x.stringValue : 'booleanValue' in x ? x.booleanValue : 'nullValue' in x ? null : x.arrayValue ? (x.arrayValue.values || []).map(fromFs) : JSON.stringify(x);
const get = async (t, p) => { const j = await (await fetch(`${API}/${p}`, { headers: { Authorization: `Bearer ${t}` } })).json(); if (j.error) throw new Error(p + ': ' + j.error.message); return j; };
const upd = (path, doc, set) => ({ update: { name: `${DOCS}/${path}`, fields: Object.fromEntries(Object.entries(set).map(([k, v]) => [k, toFs(v)])) }, updateMask: { fieldPaths: Object.keys(set) }, currentDocument: { updateTime: doc.updateTime } });
(async () => {
  const t = await getToken();
  const writes = [];
  const tax = await get(t, 'settings/tagTaxonomy');
  const curFood = fromFs(tax.fields.food);
  console.log('קטלוג food עכשיו:', curFood.join(' | '));
  if (JSON.stringify(curFood) !== JSON.stringify(NEW_FOOD)) {
    if (!curFood.every(x => NEW_FOOD.includes(x))) throw new Error('בקטלוג food יש תגית שלא צפויה – עוצר');
    writes.push(upd('settings/tagTaxonomy', tax, { food: NEW_FOOD })); console.log('  → food:', NEW_FOOD.join(' | '));
  } else console.log('  ✓ כבר מעודכן');
  for (const j of JOBS) {
    const d = await get(t, `businesses/${j.id}`);
    if (fromFs(d.fields.name) !== undefined && !String(fromFs(d.fields.name)).includes(j.label.split(' ')[0])) throw new Error('שם לא תואם: ' + j.id);
    if (d.fields.pendingChanges && !('nullValue' in d.fields.pendingChanges)) throw new Error('יש pendingChanges ל-' + j.label + ' – עוצר');
    const diff = Object.entries(j.set).filter(([k, v]) => JSON.stringify(fromFs(d.fields[k]) ?? (typeof v === 'boolean' ? false : v === '' ? '' : undefined)) !== JSON.stringify(v));
    console.log(`\n${j.label} (${j.id}) – ${fromFs(d.fields.status)}`);
    if (!diff.length) { console.log('  ✓ כבר מעודכן'); continue; }
    for (const [k, v] of diff) console.log(`  ${k}: ${JSON.stringify(fromFs(d.fields[k]) ?? null)} → ${JSON.stringify(v)}`);
    writes.push(upd(`businesses/${j.id}`, d, j.set));
    if (j.pub) {
      const p = await get(t, `bizPublic/${j.id}`);
      writes.push(upd(`bizPublic/${j.id}`, p, Object.fromEntries(j.pub.map(k => [k, j.set[k]]))));
      console.log('  + bizPublic:', j.pub.join(', '));
    }
    const logId = 'tag824_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    writes.push({ update: { name: `${DOCS}/businesses/${j.id}/activity/${logId}`, fields: {
      type: toFs('adminEdit'), title: toFs('קטגוריה ותגיות: ' + diff.map(([k]) => k).join(', ')),
      detail: toFs('§824 – ' + j.why), field: toFs(diff[0][0]),
      before: toFs(fromFs(d.fields[diff[0][0]]) ?? null), after: toFs(diff[0][1]),
      actorUid: toFs('Uw1Caau9QFS8Voy2V6ij'), actorName: toFs('רמי בנטולילה'), source: toFs('admin'),
      createdAt: { timestampValue: new Date().toISOString() } } }, currentDocument: { exists: false } });
  }
  console.log(`\n${writes.length} כתיבות`);
  if (!APPLY) { console.log('הרצה יבשה – לא נכתב כלום.'); return; }
  if (!writes.length) return;
  const r = await fetch(`${API.replace('/documents', '')}/documents:commit`, { method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });
  const out = await r.json();
  console.log(r.ok ? `✅ נכתב (${out.writeResults.length} כתיבות, ${out.commitTime})` : '❌ ' + JSON.stringify(out).slice(0, 500));
})().catch(e => { console.error('❌', e.message); process.exit(1); });
