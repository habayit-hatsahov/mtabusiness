// §998 - נטען לפני כל בדיקה שרצה דרך all.mjs. שלושה דברים:
// 1. שום חיבור לא יוצא מהמחשב (YZ_ALLOW_HOST = חריג לבדיקה אחת, ר' LIVE_READ ב-all.mjs).
// 2. הפורטים הקבועים של האמולטור (8080 / 8094 / 9199) מופנים לפורט הפנוי שנבחר - גם כשסשן אחר מחזיק אותם.
// 3. ב-worktree בלי node_modules - החבילות נלקחות מהריפו הראשי.
const net = require('net'), dns = require('dns'), path = require('path');
const { registerHooks } = require('module');
const { pathToFileURL, fileURLToPath } = require('url');

const PORTS = JSON.parse(process.env.YZ_PORTS || '{}'), ALLOW = process.env.YZ_ALLOW_HOST || '';
const local = (h) => !h || ['localhost', '127.0.0.1', '::1', '[::1]'].includes(String(h));
const allowedIps = new Set();
const blocked = (h) => new Error('הרשת חסומה בבדיקות: ' + h);

const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const norm = Array.isArray(args[0]);                  // net.connect מעביר מערך שכבר עבר נרמול
  let o = norm ? args[0][0] : args[0];
  if (o && typeof o === 'object') {
    if (!o.path) {
      if (!local(o.host) && o.host !== ALLOW && !allowedIps.has(o.host)) throw blocked(o.host);
      if (local(o.host) && PORTS[o.port]) {
        o = { ...o, port: PORTS[o.port] };
        if (norm) args[0][0] = o; else args[0] = o;
      }
    }
  } else if (/^\d+$/.test(String(o))) {
    const h = typeof args[1] === 'string' ? args[1] : null;
    if (!local(h) && h !== ALLOW) throw blocked(h);
    if (local(h) && PORTS[o]) args[0] = PORTS[o];
  }
  return connect.apply(this, args);
};
const lookup = dns.lookup;
dns.lookup = function (h, ...rest) {
  const cb = rest[rest.length - 1];
  if (!local(h) && h !== ALLOW) return process.nextTick(cb, blocked(h));
  return lookup.call(this, h, ...rest);
};

const ROOT = path.join(__dirname, '..'), MAIN = process.env.YZ_MAIN || ROOT;
if (path.resolve(MAIN) !== path.resolve(ROOT)) {
  const inRoot = (p) => { const r = path.relative(ROOT, p); return r && !r.startsWith('..') && !path.isAbsolute(r) ? r : null; };
  registerHooks({
    resolve(spec, ctx, next) {
      try { return next(spec, ctx); } catch (e) {
        if (!ctx.parentURL || !ctx.parentURL.startsWith('file:')) throw e;
        const from = inRoot(fileURLToPath(ctx.parentURL));
        const bare = !/^(\.|\/|[a-z]+:)/i.test(spec);
        if (!from || !(bare || spec.includes('node_modules/'))) throw e;    // קובץ חסר בפרויקט נשאר שגיאה
        return next(spec, { ...ctx, parentURL: pathToFileURL(path.join(MAIN, from)).href });
      }
    },
  });
}
