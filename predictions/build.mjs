// ליגת הניחושים: אורז את המקור (predictions/src) לשני קבצים שהדפים טוענים - fan.js ו-admin.js.
// §874: yl.js = Yellow League (הכרטיס המשותף + ליגת הידע), נטען רק כש-settings/quiz פתוח לאוהד.
// קובץ אחד ולא כמה, כדי שאחרי פריסה טלפון לא יערבב חלק חדש עם חלק ישן מהמטמון.
// הרצה אחרי כל שינוי במקור: node predictions/build.mjs (esbuild מגיע עם worker/node_modules), ואז להעלות ?v= ואת CACHE_NAME.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const esbuild = createRequire(join(process.env.YZ_WORKER_DIR || join(here, '..', 'worker'), 'package.json'))('esbuild');
for (const [from, to] of [['client/fan-predictions.mjs', 'fan.js'], ['admin/admin-predictions.mjs', 'admin.js'], ['client/yellow-league.mjs', 'yl.js']]) {
  await esbuild.build({ entryPoints: [join(here, 'src', from)], outfile: join(here, to), bundle: true, format: 'esm', minify: true, charset: 'utf8', target: 'es2020',
    banner: { js: `// נבנה מ-predictions/src/${from} (node predictions/build.mjs) - לא לערוך כאן` } });
  console.log('נבנה', to);
}
