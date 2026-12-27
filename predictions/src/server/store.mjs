// הניחוש הצהוב - גישה ל-Firestore ב-REST, לשימוש הוורקר.
// נפרד מ-worker/src/firestore.js כי הליגה צריכה דברים שאין שם: כתיבה אטומית עם תנאי, טרנזקציה, דפדוף לפי מזהה.
// base ניתן להחלפה, ולכן אותו קוד בדיוק רץ מול האמולטור בבדיקות ומול הייצור אחרי פריסה.
import { TIMESTAMP_FIELDS } from '../engine/pipeline.mjs';

// שדות זמן: בפנים עובדים עם מחרוזת ISO, ב-Firestore נשמר Timestamp (החוקים משווים request.time < lockAt)
const TS = new Set([...TIMESTAMP_FIELDS, 'joinedAt', 'openedAt', 'sentAt', 'until', 'doneAt']);
const isIso = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && !isNaN(Date.parse(v));

export function enc(v, key) {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'string') return TS.has(key) && isIso(v) ? { timestampValue: new Date(v).toISOString() } : { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map((x) => enc(x)) } };
  if (typeof v === 'object') return { mapValue: { fields: encFields(v) } };
  throw new Error('טיפוס לא נתמך לכתיבה: ' + typeof v);
}
const encFields = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v, k)]));

export function dec(v) {
  if ('nullValue' in v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return parseInt(v.integerValue, 10);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return new Date(v.timestampValue).toISOString();
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
  if ('mapValue' in v) return decFields(v.mapValue.fields);
  return Object.values(v)[0]; // טיפוס שהליגה לא כותבת (מיקום, הפניה) ברשומת חבר: קוראים ולא נופלים
}
const decFields = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));

export class ConflictError extends Error { constructor(m) { super(m); this.conflict = true; } }

export function createStore({ projectId, token, base = 'https://firestore.googleapis.com/v1', fetchFn = (...a) => fetch(...a) }) {
  const root = `projects/${projectId}/databases/(default)/documents`;
  const url = `${base}/${root}`;
  const stats = { reads: 0, writes: 0, calls: 0 };

  async function call(suffix, body) {
    stats.calls++;
    const r = await fetchFn(url + suffix, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const text = await r.text();
    if (r.ok) return text ? JSON.parse(text) : {};
    // 409 = נוצר כבר / מתחרה; 400 FAILED_PRECONDITION = התנאי לא התקיים (מישהו שינה בינתיים)
    if (r.status === 409 || /FAILED_PRECONDITION|ABORTED|ALREADY_EXISTS/.test(text)) throw new ConflictError('conflict: ' + text.slice(0, 200));
    if (r.status === 404 && /NOT_FOUND/.test(text)) throw new ConflictError('missing: ' + text.slice(0, 200));
    throw new Error(`firestore ${suffix} ${r.status}: ${text.slice(0, 300)}`);
  }
  const toDoc = (d) => ({ id: d.name.split('/').pop(), path: d.name.slice(d.name.indexOf('/documents/') + 11), data: decFields(d.fields), updateTime: d.updateTime });

  async function getMany(paths, transaction) {
    const out = new Map();
    for (let i = 0; i < paths.length; i += 300) {
      const chunk = paths.slice(i, i + 300);
      const rows = await call(':batchGet', { documents: chunk.map((p) => `${root}/${p}`), ...(transaction ? { transaction } : {}) });
      for (const r of rows) if (r.found) { const d = toDoc(r.found); out.set(d.path, d); }
      stats.reads += chunk.length;
    }
    return out;
  }
  const get = async (path, transaction) => (await getMany([path], transaction)).get(path) || null;

  // where: [[field, op, value]]. ממוין לפי מזהה המסמך; after = מזהה אחרון שכבר טופל
  async function query(collection, where = [], { limit = 1000, after = null } = {}) {
    const filters = where.map(([f, op, v]) => ({ fieldFilter: { field: { fieldPath: f }, op, value: enc(v) } }));
    const rows = await call(':runQuery', { structuredQuery: {
      from: [{ collectionId: collection }],
      ...(filters.length ? { where: filters.length === 1 ? filters[0] : { compositeFilter: { op: 'AND', filters } } } : {}),
      orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
      ...(after ? { startAt: { values: [{ referenceValue: `${root}/${collection}/${after}` }], before: false } } : {}),
      limit,
    } });
    const docs = rows.filter((r) => r.document).map((r) => toDoc(r.document));
    stats.reads += docs.length || 1;
    return docs;
  }
  async function count(collection, where = []) {
    const filters = where.map(([f, op, v]) => ({ fieldFilter: { field: { fieldPath: f }, op, value: enc(v) } }));
    const rows = await call(':runAggregationQuery', { structuredAggregationQuery: { aggregations: [{ alias: 'n', count: {} }],
      structuredQuery: { from: [{ collectionId: collection }], ...(filters.length ? { where: filters.length === 1 ? filters[0] : { compositeFilter: { op: 'AND', filters } } } : {}) } } });
    stats.reads++;
    return Number(rows[0].result.aggregateFields.n.integerValue);
  }
  async function recent(collection, field, limit) {
    const rows = await call(':runQuery', { structuredQuery: { from: [{ collectionId: collection }], orderBy: [{ field: { fieldPath: field }, direction: 'DESCENDING' }], limit } });
    const docs = rows.filter((r) => r.document).map((r) => toDoc(r.document));
    stats.reads += docs.length || 1;
    return docs;
  }
  // §1049 - תת-אוסף של מסמך אחד: מה שהשדה שלו (זמן) מאז from
  async function under(parent, collection, field, from, limit = 20) {
    const rows = await call(`/${parent}:runQuery`, { structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op: 'GREATER_THAN_OR_EQUAL', value: enc(from, field) } }, orderBy: [{ field: { fieldPath: field }, direction: 'DESCENDING' }], limit } });
    const docs = rows.filter((r) => r.document).map((r) => toDoc(r.document));
    stats.reads += docs.length || 1;
    return docs;
  }
  // §912 - מסמכים שהשדה שלהם (זמן) מאז from, לפי הסדר. קורא רק את מה שבטווח
  async function since(collection, field, from, limit = 300) {
    const rows = await call(':runQuery', { structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op: 'GREATER_THAN_OR_EQUAL', value: enc(from) } }, orderBy: [{ field: { fieldPath: field }, direction: 'ASCENDING' }], limit } });
    const docs = rows.filter((r) => r.document).map((r) => toDoc(r.document));
    stats.reads += docs.length || 1;
    return docs;
  }
  async function queryAll(collection, where = []) {
    const out = []; let after = null;
    for (;;) {
      const page = await query(collection, where, { limit: 1000, after });
      out.push(...page);
      if (page.length < 1000) return out;
      after = page[page.length - 1].id;
    }
  }

  // w: { path, data, merge?, delete?, ifUpdateTime?, ifExists? }
  function toWrite(w) {
    const pre = w.ifUpdateTime ? { currentDocument: { updateTime: w.ifUpdateTime } } : w.ifExists != null ? { currentDocument: { exists: w.ifExists } } : {};
    const name = `${root}/${w.path}`;
    if (w.delete) return { delete: name, ...pre };
    const keys = Object.keys(w.data).filter((k) => w.data[k] !== undefined);
    return { update: { name, fields: encFields(w.data) }, ...(w.merge ? { updateMask: { fieldPaths: keys } } : {}), ...pre };
  }
  // אטומי: הכול או כלום. עד 450 כתיבות.
  async function commit(writes, transaction) {
    if (!writes.length) { if (transaction) await call(':rollback', { transaction }); return; }
    if (writes.length > 450) throw new Error('יותר מדי כתיבות לכתיבה אטומית אחת: ' + writes.length);
    await call(':commit', { writes: writes.map(toWrite), ...(transaction ? { transaction } : {}) });
    stats.writes += writes.length;
  }
  // הרבה כתיבות, בקבוצות. לא אטומי ביניהן - לכן הקורא כותב את "סימן הסיום" אחרון, ב-commit נפרד.
  async function commitAll(writes) { for (let i = 0; i < writes.length; i += 400) await commit(writes.slice(i, i + 400)); }

  // יצירה רק אם לא קיים. true = נוצר עכשיו
  async function createOnce(path, data) {
    try { await commit([{ path, data, ifExists: false }]); return true; } catch (e) { if (e.conflict) return false; throw e; }
  }

  // fn(t) מקבל t.get/t.set/t.del ומחזיר תוצאה. קריאות ואז כתיבות; התנגשות = ניסיון חוזר.
  async function tx(fn, tries = 6) {
    for (let i = 0; ; i++) {
      const { transaction } = await call(':beginTransaction', {});
      const writes = [];
      const t = {
        get: (p) => get(p, transaction),
        set: (path, data, opt = {}) => writes.push({ path, data, ...opt }),
        del: (path) => writes.push({ path, delete: true }),
      };
      let res;
      try { res = await fn(t); } catch (e) { await call(':rollback', { transaction }).catch(() => {}); throw e; }
      try { await commit(writes, transaction); return res; } catch (e) {
        if (!e.conflict || i >= tries - 1) throw e;
        await new Promise((r) => setTimeout(r, 40 * (i + 1) + Math.random() * 60));
      }
    }
  }
  return { get, getMany, query, queryAll, count, recent, since, under, commit, commitAll, createOnce, tx, stats };
}
