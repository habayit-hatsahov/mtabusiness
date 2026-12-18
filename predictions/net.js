// §919 - הליגה לא נתקעת: כל קריאה ושמירה של Yellow League יוצאת דרך Firestore הרגיל, ואם הוא לא עונה מהר - גם בפנייה ישירה (REST).
// הרקע: באייפון ה-SDK נתקע לפעמים לגמרי (§466) או מחכה ל-App Check (§767), ובאותו רגע פנייה ישירה עונה תוך 0.6 שניות.
// netF מחזיר אובייקט עם אותן פונקציות של מודול Firestore, רק אלה שהליגה משתמשת בהן. אותם חוקי אבטחה, אותו חשבון.
const READ_WAIT = 900, READ_TRY = 3500, READ_MAX = 10000, WRITE_WAIT = 4000;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const err = (code, msg) => Object.assign(new Error(msg || code), { code });
const final = (e) => /permission|not-found|invalid/i.test(String(e && (e.code || e.message))); // תשובה של השרת, לא תקלת רשת

export function netF(F, { db, getIdToken, base }) {
  const root = base || `https://firestore.googleapis.com/v1/projects/${db.app.options.projectId}/databases/(default)/documents`;
  const name = root.slice(root.indexOf('/projects/') + 1);
  const Q = new WeakMap(), W = new WeakMap(), TS = new WeakSet();
  let slow = false; // ה-SDK כבר איחר פעם אחת בפתיחה הזאת: מכאן שתי הדרכים יוצאות יחד

  const dec = (v) => {
    if ('nullValue' in v) return null;
    if ('integerValue' in v) return +v.integerValue;
    if ('timestampValue' in v) return F.Timestamp.fromDate(new Date(v.timestampValue));
    if ('mapValue' in v) return fields(v.mapValue.fields);
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
    return Object.values(v)[0]; // string / boolean / double / reference
  };
  const fields = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
  const enc = (v) => {
    if (v === null) return { nullValue: null };
    if (typeof v === 'string') return { stringValue: v };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (v instanceof Date) return { timestampValue: v.toISOString() };
    if (typeof v.toDate === 'function') return { timestampValue: v.toDate().toISOString() };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
    return { mapValue: { fields: encAll(v) } };
  };
  const encAll = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
  const url = (path) => path.split('/').map(encodeURIComponent).join('/');
  async function rest(tail, body, signal) {
    const token = await getIdToken(); if (!token) throw err('unauthenticated');
    const r = await fetch(root + tail, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal });
    if (r.status === 404) return null;
    if (!r.ok) throw err(r.status === 403 ? 'permission-denied' : 'unavailable', `rest ${r.status}`);
    return r.json();
  }
  const snapOf = (d, id) => ({ id: d ? d.name.split('/').pop() : id, exists: () => !!d, data: () => (d ? fields(d.fields) : undefined) });

  // הראשון שעונה קובע. "אין הרשאה" היא תשובה. תקלת רשת באחד = מחכים לשני
  function either(sdk, direct, { after, max }) {
    return new Promise((ok, no) => {
      const ac = new AbortController(); let over = false, left = 2, started = false;
      const end = (f, v) => { if (over) return; over = true; clearTimeout(t1); clearTimeout(t2); ac.abort(); f(v); };
      const bad = (e) => { if (final(e) || --left === 0) end(no, e); };
      const go = () => { if (over || started) return; started = true; direct(ac.signal).then((v) => end(ok, v), bad); };
      const t1 = setTimeout(() => { slow = true; go(); }, slow ? 0 : after), t2 = max ? setTimeout(() => end(no, err('unavailable', 'timeout')), max) : 0;
      let p; try { p = Promise.resolve(sdk()); } catch (e) { p = Promise.reject(e); }
      p.then((v) => end(ok, v), (e) => { bad(e); go(); });
    });
  }
  // ניסיון ישיר שלא ענה תוך 3.5 שניות או נפל - יוצא שוב, עד התקרה של הקריאה (חיבור שחזר באמצע נתפס מיד)
  const again = (direct) => async (sig) => {
    for (;;) {
      const ac = new AbortController(), stop = () => ac.abort(), t = setTimeout(stop, READ_TRY); sig.addEventListener('abort', stop);
      try { return await Promise.race([direct(ac.signal), new Promise((_, no) => ac.signal.addEventListener('abort', () => no(err('unavailable', 'slow'))))]); }
      catch (e) { if (final(e) || sig.aborted) throw e; } finally { clearTimeout(t); sig.removeEventListener('abort', stop); }
      await wait(700); if (sig.aborted) throw err('aborted');
    }
  };
  const read = (sdk, direct) => either(sdk, again(direct), { after: READ_WAIT, max: READ_MAX });
  // שמירה: בלי תקרה (בלי קליטה ה-SDK ממשיך לחכות, כמו קודם). הדרך הישירה מנסה שוב לבד
  const write = (sdk, body) => either(sdk, async (signal) => {
    for (const w of [0, 5000, 12000, 25000]) {
      if (w) await wait(w); if (signal.aborted) throw err('aborted');
      try { if (await rest(':commit', body, signal)) return; } catch (e) { if (final(e) || signal.aborted) throw e; }
    }
    throw err('unavailable');
  }, { after: WRITE_WAIT });
  const commit = (ref, data, update) => {
    const stamps = Object.keys(data).filter((k) => data[k] && typeof data[k] === 'object' && TS.has(data[k])), rest0 = Object.fromEntries(Object.entries(data).filter(([k]) => !stamps.includes(k)));
    return { writes: [{ update: { name: `${name}/${ref.path}`, fields: encAll(rest0) }, ...(update ? { updateMask: { fieldPaths: Object.keys(rest0) }, currentDocument: { exists: true } } : {}), updateTransforms: stamps.map((k) => ({ fieldPath: k, setToServerValue: 'REQUEST_TIME' })) }] };
  };
  const OP = { '==': 'EQUAL', '>=': 'GREATER_THAN_OR_EQUAL', '<=': 'LESS_THAN_OR_EQUAL', '>': 'GREATER_THAN', '<': 'LESS_THAN', 'array-contains': 'ARRAY_CONTAINS' };

  // FromServer ולא getDocs: בלי חיבור getDocs מחזיר רשימה ריקה מהמטמון, והליגה הציגה "אין משחק בימים הקרובים" במקום לנסות שוב
  return {
    doc: F.doc, collection: F.collection, Timestamp: F.Timestamp,
    serverTimestamp: () => { const s = F.serverTimestamp(); TS.add(s); return s; },
    where: (f, op, v) => { const c = F.where(f, op, v); W.set(c, { fieldFilter: { field: { fieldPath: f }, op: OP[op], value: enc(v) } }); return c; },
    query: (coll, ...cs) => { const q = F.query(coll, ...cs); Q.set(q, { path: coll.path, filters: cs.map((c) => W.get(c)) }); return q; },
    getDoc: (ref) => read(() => F.getDocFromServer(ref), async (sig) => snapOf(await rest('/' + url(ref.path), null, sig), ref.id)),
    getDocs: (q) => read(() => F.getDocsFromServer(q), async (sig) => {
      const { path, filters } = Q.get(q), parts = path.split('/'), id = parts.pop();
      const where = !filters.length ? undefined : filters.length === 1 ? filters[0] : { compositeFilter: { op: 'AND', filters } };
      const out = await rest(`${parts.length ? '/' + url(parts.join('/')) : ''}:runQuery`, { structuredQuery: { from: [{ collectionId: id }], ...(where ? { where } : {}) } }, sig);
      if (!out) throw err('unavailable');
      return { docs: out.filter((x) => x.document).map((x) => snapOf(x.document)) };
    }),
    setDoc: (ref, data) => write(() => F.setDoc(ref, data), commit(ref, data, false)),
    updateDoc: (ref, data) => write(() => F.updateDoc(ref, data), commit(ref, data, true)),
  };
}
