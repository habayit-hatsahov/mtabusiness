package il.co.yellowzone.app;

import android.app.Activity;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.ImageView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Random;
import java.util.Set;
import java.util.TimeZone;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * §559 — תמונת הפתיחה מהפריים הראשון (אותו מנגנון כמו YZSplash ב-AppDelegate.swift באייפון).
 * האפליקציה מציגה מיד את התמונה הבאה בתור, האתר (splash-photo.js) מצייר מתחתיה את אותה תמונה
 * (שואל current) ורק אחרי שצייר קורא hide. הרשימה מגיעה מהאתר (setList, מתוך settings/splashScreen),
 * התמונות יורדות לכאן ברקע; עד שיש רשימה – 6 התמונות שבחבילה (res/drawable-nodpi/yz_splash_N.jpg).
 *
 * §1032 (רמי: "אני רואה את המסך הישן בכניסה... יש הרבה משתמשים שנכנסים אחרי הרבה זמן") – הרשימה לא התעדכנה 3 ימים
 * (או אף פעם): לא מציגים את התמונה השמורה. כחול חלק, שואלים את השרת, ומציגים את התמונה של היום. עד 3 שניות –
 * אחרת התמונה השמורה (ואם עוד לא התעדכנה בגרסה הזאת – זו שבחבילה, LATEST), והחדשה יורדת לפתיחה הבאה. `current` מחכה עד שהוחלט.
 *
 * המיקום = בדיוק הגבולות של ה-WebView, CENTER_CROP = object-fit:cover. רשת ביטחון: 8 שניות.
 */
final class YZSplash {
    private static final String PREFS = "yz_splash", K_URLS = "urls", K_ENABLED = "enabled", K_IDX = "idx", K_AT = "at";
    private static final long OLD_MS = 3L * 24 * 3600 * 1000, WAIT_MS = 3000;
    private static final int PLAIN = Color.rgb(10, 42, 101);   // #0A2A65 – הרקע של תמונת הפתיחה (PLAIN ב-splash-photo.js)
    private static final String CONFIG = "https://firestore.googleapis.com/v1/projects/habayit-hatsahov/databases/(default)/documents/settings/splashScreen";
    private static final Pattern BUNDLED = Pattern.compile("/images/splash/splash-([0-9]+)-s\\.jpg$");

    // התמונה של היום ביום הבנייה (res/drawable-nodpi/yz_splash_latest.jpg). החלפה: גם כאן, גם בקובץ וגם באייפון
    private static final String LATEST = "https://yellowzone.co.il/images/splash/yl-launch-3.jpg";

    private static ImageView overlay;
    static String currentUrl = "";
    static double shownAt = 0;

    // הכול ב-main thread
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final List<Runnable> waiting = new ArrayList<>();
    private static boolean pending = false;

    static void whenReady(Runnable r) { if (pending) waiting.add(r); else r.run(); }

    private static void ready() {
        pending = false;
        List<Runnable> l = new ArrayList<>(waiting);
        waiting.clear();
        for (Runnable r : l) r.run();
    }

    static boolean isShowing() { return overlay != null; }

    private static List<String> defaults() {
        List<String> l = new ArrayList<>();
        for (int i = 1; i <= 6; i++) l.add("https://yellowzone.co.il/images/splash/splash-" + i + "-s.jpg");
        return l;
    }

    private static File dir(Activity a) { return new File(a.getFilesDir(), "yz_splash"); }

    private static File fileFor(Activity a, String url) {
        String safe = url.replaceAll("[^A-Za-z0-9.\\-]", "_");
        if (safe.length() > 150) safe = safe.substring(safe.length() - 150);
        return new File(dir(a), safe);
    }

    // קובץ שירד מהאתר (העדכני), אחרת התמונה שבחבילה
    private static Bitmap bitmapFor(Activity a, String url) {
        File f = fileFor(a, url);
        if (f.exists()) {
            Bitmap b = BitmapFactory.decodeFile(f.getPath());
            if (b != null) return b;
        }
        if (url.equals(LATEST)) return BitmapFactory.decodeResource(a.getResources(), R.drawable.yz_splash_latest);
        Matcher m = BUNDLED.matcher(url);
        if (!m.find()) return null;
        int id = a.getResources().getIdentifier("yz_splash_" + m.group(1), "drawable", a.getPackageName());
        return id == 0 ? null : BitmapFactory.decodeResource(a.getResources(), id);
    }

    private static List<String> list(SharedPreferences p) {
        String raw = p.getString(K_URLS, null);
        if (raw == null) return defaults();
        List<String> out = new ArrayList<>();
        try {
            JSONArray arr = new JSONArray(raw);
            for (int i = 0; i < arr.length(); i++) out.add(arr.getString(i));
        } catch (Exception e) { return defaults(); }
        return out;
    }

    static void attach(Activity a, WebView web) {
        if (overlay != null || web == null || !(web.getParent() instanceof ViewGroup)) return;
        SharedPreferences p = a.getSharedPreferences(PREFS, Activity.MODE_PRIVATE);
        if (!p.getBoolean(K_ENABLED, true)) return;
        long age = System.currentTimeMillis() - p.getLong(K_AT, 0);
        if (age >= 0 && age < OLD_MS) {
            if (list(p).isEmpty()) return;
            cover(a, web);
            if (!pick(a, list(p))) drop();
            return;
        }
        cover(a, web);
        pending = true;
        MAIN.postDelayed(() -> settle(a, null), WAIT_MS);
        new Thread(() -> {
            final Fresh f = fetchFresh();
            if (f != null && f.enabled && !f.urls.isEmpty()) {   // קודם התמונה שתוצג עכשיו; השאר יורדות ב-setList
                String u = f.urls.get(p.getInt(K_IDX, 0) % f.urls.size());
                if (!BUNDLED.matcher(u).find()) download(a, u);
            }
            MAIN.post(() -> settle(a, f));
        }).start();
    }

    // f = הרשימה של היום; null = נגמר הזמן או אין רשת. נקרא פעמיים (הטיימר והשרת): הראשון קובע מה מוצג, והרשימה נשמרת תמיד
    private static void settle(Activity a, Fresh f) {
        if (pending) {
            if (overlay != null) {
                boolean off = f != null && (!f.enabled || f.urls.isEmpty());
                if (off || !((f != null && pick(a, f.urls)) || pick(a, stored(a.getSharedPreferences(PREFS, Activity.MODE_PRIVATE))))) hide();
            }
            ready();
        }
        if (f != null) setList(a, f.enabled, f.urls);
    }

    // בלי תשובה מהשרת: הרשימה השמורה, אבל לא כזאת שנשמרה בגרסה קודמת של האפליקציה
    private static List<String> stored(SharedPreferences p) {
        if (p.contains(K_AT)) return list(p);
        List<String> l = new ArrayList<>();
        l.add(LATEST);
        return l;
    }

    private static void drop() {
        ImageView v = overlay;
        overlay = null;
        if (v != null && v.getParent() instanceof ViewGroup) ((ViewGroup) v.getParent()).removeView(v);
    }

    // השכבה עצמה, עדיין בלי תמונה
    private static void cover(Activity a, WebView web) {
        final ImageView v = new ImageView(a);
        v.setScaleType(ImageView.ScaleType.CENTER_CROP);
        v.setBackgroundColor(PLAIN);
        v.setClickable(true);   // לא מעבירים נגיעות לאתר שמתחת
        ViewGroup parent = (ViewGroup) web.getParent();
        parent.addView(v, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        // בדיוק על הגבולות של ה-WebView (גם אם הוזז בגלל שורות המערכת)
        final WebView w = web;
        View.OnLayoutChangeListener sync = (vv, l, t, r, bt, ol, ot, or, ob) -> {
            if (overlay == null) return;
            v.setX(w.getX()); v.setY(w.getY());
            ViewGroup.LayoutParams lp = v.getLayoutParams();
            if (lp.width != w.getWidth() || lp.height != w.getHeight()) {
                lp.width = w.getWidth(); lp.height = w.getHeight(); v.setLayoutParams(lp);
            }
        };
        web.addOnLayoutChangeListener(sync);
        web.post(() -> sync.onLayoutChange(w, 0, 0, 0, 0, 0, 0, 0, 0));
        overlay = v;
        currentUrl = "";
        shownAt = System.currentTimeMillis();
        v.postDelayed(YZSplash::hide, 8000);
    }

    // הבאה בתור שיש לה קובץ
    private static boolean pick(Activity a, List<String> urls) {
        if (overlay == null || urls.isEmpty()) return false;
        SharedPreferences p = a.getSharedPreferences(PREFS, Activity.MODE_PRIVATE);
        int start = p.contains(K_IDX) ? p.getInt(K_IDX, 0) : new Random().nextInt(urls.size());
        for (int k = 0; k < urls.size(); k++) {
            int i = (start + k) % urls.size();
            Bitmap b = bitmapFor(a, urls.get(i));
            if (b == null) continue;
            overlay.setImageBitmap(b);
            currentUrl = urls.get(i);
            shownAt = System.currentTimeMillis();
            p.edit().putInt(K_IDX, (i + 1) % urls.size()).apply();
            return true;
        }
        return false;
    }

    // ── §1032 הרשימה של היום מהשרת (אותם כללים כמו yzSplashPhotoStore ב-splash-photo.js) ──
    private static final class Fresh {
        boolean enabled;
        final List<String> urls = new ArrayList<>();
    }

    private static Fresh fetchFresh() {
        try {
            byte[] b = get(CONFIG, 1500);
            return b == null ? null : parse(new String(b, "UTF-8"), System.currentTimeMillis());
        } catch (Exception e) { return null; }
    }

    private static Fresh parse(String json, long now) throws Exception {
        JSONObject f = new JSONObject(json).getJSONObject("fields");
        Fresh out = new Fresh();
        JSONObject tk = fields(f.optJSONObject("takeover"));
        String u = str(tk, "url");
        if (u.startsWith("https://") && now >= time(str(tk, "from"), 0) && now < time(str(tk, "until"), 0)) {
            out.enabled = true;
            out.urls.add(u.replaceAll("yl-launch-2\\.png$", "yl-launch-3.jpg"));   // §935 – כמו באתר
            return out;
        }
        JSONObject en = f.optJSONObject("enabled"), items = f.optJSONObject("items");
        out.enabled = en != null && en.optBoolean("booleanValue", false);
        JSONObject av = items == null ? null : items.optJSONObject("arrayValue");
        JSONArray vals = av == null ? null : av.optJSONArray("values");
        for (int i = 0; vals != null && i < vals.length(); i++) {
            JSONObject it = fields(vals.optJSONObject(i));
            JSONObject on = it == null ? null : it.optJSONObject("on");
            String x = str(it, "url");
            if (x.startsWith("https://") && (on == null || on.optBoolean("booleanValue", true))) out.urls.add(x);
        }
        return out;
    }

    private static JSONObject fields(JSONObject v) {
        JSONObject m = v == null ? null : v.optJSONObject("mapValue");
        return m == null ? null : m.optJSONObject("fields");
    }

    private static String str(JSONObject f, String k) {
        JSONObject v = f == null ? null : f.optJSONObject(k);
        return v == null ? "" : v.optString("stringValue", "");
    }

    private static long time(String iso, long def) {
        try {
            SimpleDateFormat d = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            d.setTimeZone(TimeZone.getTimeZone("UTC"));
            return d.parse(iso.substring(0, 19)).getTime();
        } catch (Exception e) { return def; }
    }

    private static byte[] get(String url, int timeout) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(timeout); c.setReadTimeout(timeout * 2);
            if (c.getResponseCode() != 200) return null;
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            try (InputStream in = c.getInputStream()) {
                byte[] chunk = new byte[16384]; int n;
                while ((n = in.read(chunk)) > 0) buf.write(chunk, 0, n);
            }
            return buf.toByteArray();
        } catch (Exception e) { return null;
        } finally { if (c != null) c.disconnect(); }
    }

    // מוריד תמונה אם עוד אין. כמה הורדות במקביל לא דורסות זו את זו (קובץ זמני נפרד לכל אחת)
    private static void download(Activity a, String u) {
        File dest = fileFor(a, u), tmp = null;
        if (dest.exists() || u.equals(LATEST) || !u.startsWith("https://")) return;
        try {
            byte[] bytes = get(u, 15000);
            if (bytes == null || BitmapFactory.decodeByteArray(bytes, 0, bytes.length) == null) return;   // לא תמונה
            //noinspection ResultOfMethodCallIgnored
            dir(a).mkdirs();
            tmp = File.createTempFile("dl", ".tmp", a.getCacheDir());
            try (FileOutputStream out = new FileOutputStream(tmp)) { out.write(bytes); }
            //noinspection ResultOfMethodCallIgnored
            tmp.renameTo(dest);
        } catch (Exception ignored) {
        } finally { if (tmp != null && tmp.exists()) //noinspection ResultOfMethodCallIgnored
            tmp.delete(); }
    }

    static void hide() {
        final ImageView v = overlay;
        if (v == null) return;
        overlay = null;
        if (pending) ready();
        v.animate().alpha(0f).setDuration(150).withEndAction(() -> {
            if (v.getParent() instanceof ViewGroup) ((ViewGroup) v.getParent()).removeView(v);
        }).start();
    }

    // האתר מעביר את הרשימה; מורידים מה שחסר ומוחקים מה שירד מהרשימה
    static void setList(Activity a, boolean enabled, List<String> urls) {
        a.getSharedPreferences(PREFS, Activity.MODE_PRIVATE).edit()
            .putBoolean(K_ENABLED, enabled).putString(K_URLS, new JSONArray(urls).toString())
            .putLong(K_AT, System.currentTimeMillis()).apply();
        final File d = dir(a);
        final List<String> todo = new ArrayList<>();
        final Set<String> keep = new HashSet<>();
        for (String u : urls) { keep.add(fileFor(a, u).getName()); todo.add(u); }
        final Activity act = a;
        new Thread(() -> {
            //noinspection ResultOfMethodCallIgnored
            d.mkdirs();
            File[] files = d.listFiles();
            if (files != null) for (File f : files) if (!keep.contains(f.getName())) //noinspection ResultOfMethodCallIgnored
                f.delete();
            for (String u : todo) download(act, u);
        }).start();
    }
}
