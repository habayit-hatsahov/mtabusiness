package il.co.yellowzone.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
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
 * התמונות יורדות לכאן ברקע. 6 השוורים שבחבילה (res/drawable-nodpi/yz_splash_N.jpg) משמשים רק כשהם ברשימה.
 *
 * §1038 (רמי: "מי שפותח, לא משנה אחרי כמה זמן, יראה את המסך המעודכן בלי 3 שניות כחול ובלי כלום") – תמיד תמונה, כבר
 * בפריים הראשון: זו ששמורה בטלפון, ואם אין (התקנה חדשה / רשימה ישנה מגרסה קודמת) – זו שבחבילה (LATEST). בלי להמתין לשרת.
 * כדי שהשמורה תהיה המעודכנת: הרשימה והתמונה מתעדכנות ברקע פעם ביום גם כשהאפליקציה סגורה (YZSplashJob), וגם בפתיחה.
 * התמונה בכל זאת הוחלפה היום והטלפון עוד לא יודע? האתר (today ב-splash-photo.js) עובר לזו של היום באותה פתיחה.
 *
 * המיקום = בדיוק הגבולות של ה-WebView, CENTER_CROP = object-fit:cover. יורדת לבד אחרי 8 שניות, אבל רק אם הדף כבר נטען:
 * בקליטה חלשה היא נשארת, עם "החיבור חלש" (עד דקה), ולא חושפת דף לבן.
 */
final class YZSplash {
    private static final String PREFS = "yz_splash", K_URLS = "urls", K_ENABLED = "enabled", K_IDX = "idx", K_AT = "at", K_VER = "ver", K_LAST = "last";
    private static final long OLD_MS = 3L * 24 * 3600 * 1000, REFRESH_MS = 6L * 3600 * 1000;
    private static final int PLAIN = Color.rgb(10, 42, 101);   // #0A2A65 – הרקע של תמונת הפתיחה
    private static final String CONFIG = "https://firestore.googleapis.com/v1/projects/habayit-hatsahov/databases/(default)/documents/settings/splashScreen";
    private static final Pattern BUNDLED = Pattern.compile("/images/splash/splash-([0-9]+)-s\\.jpg$");

    // התמונה של היום ביום הבנייה (res/drawable-nodpi/yz_splash_latest.jpg). החלפה: גם כאן, גם בקובץ וגם באייפון
    private static final String LATEST = "https://yellowzone.co.il/images/splash/yl-launch-3.jpg";

    private static FrameLayout overlay;
    private static ImageView picture;
    static String currentUrl = "";
    static double shownAt = 0;
    // מתי הדף שמתחת סיים להיטען (MainActivity), 0 = עוד לא. getProgress לא מספיק: הוא 100 גם לפני שהטעינה התחילה.
    // בכישלון אנדרואיד "מסיים" קודם את דף השגיאה שלו, ורק אז נטען error.html - לכן צריך שהדף יישאר טעון רגע
    static long loadedAt = 0;

    static boolean isShowing() { return overlay != null; }

    private static List<String> defaults() {
        List<String> l = new ArrayList<>();
        for (int i = 1; i <= 6; i++) l.add("https://yellowzone.co.il/images/splash/splash-" + i + "-s.jpg");
        return l;
    }

    private static File dir(Context a) { return new File(a.getFilesDir(), "yz_splash"); }

    private static File fileFor(Context a, String url) {
        String safe = url.replaceAll("[^A-Za-z0-9.\\-]", "_");
        if (safe.length() > 150) safe = safe.substring(safe.length() - 150);
        return new File(dir(a), safe);
    }

    // קובץ שירד מהאתר (העדכני), אחרת התמונה שבחבילה
    private static Bitmap bitmapFor(Context a, String url) {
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
        SharedPreferences p = a.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long at = p.getLong(K_AT, 0), age = System.currentTimeMillis() - at;
        boolean off = !p.getBoolean(K_ENABLED, true) || (at > 0 && list(p).isEmpty());
        cover(a, web);   // תמיד: גם כשהתמונות כבויות במרכז הניהול נשאר כחול חלק, ולא לבן או דף השגיאה של אנדרואיד
        // הרשימה השמורה; אם אף תמונה ממנה עוד לא ירדה – האחרונה שהוצגה; ואם גם היא לא – זו שבחבילה
        if (!off && !pick(a, stored(a, p)) && !pick(a, Collections.singletonList(p.getString(K_LAST, LATEST)))) pick(a, Collections.singletonList(LATEST));
        final Context c = a.getApplicationContext();
        YZSplashJob.schedule(c);
        if (age < 0 || age >= REFRESH_MS) new Thread(() -> refresh(c)).start();
    }

    // הרשימה השמורה. לא מתי שהיא ישנה וגם נשמרה בגרסה קודמת של האפליקציה: אז התמונה שבחבילה חדשה ממנה
    private static List<String> stored(Context a, SharedPreferences p) {
        long age = System.currentTimeMillis() - p.getLong(K_AT, 0);
        if (p.contains(K_AT) && ((age >= 0 && age < OLD_MS) || p.getInt(K_VER, 0) == version(a))) return list(p);
        return Collections.singletonList(LATEST);
    }

    private static int version(Context a) {
        try { return a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
    }

    // §1038 – הרשימה של היום והתמונות שלה, לפתיחה הבאה. נקרא מ-thread ברקע. true = הטלפון מעודכן
    static boolean refresh(Context a) {
        Fresh f = fetchFresh();
        if (f == null) return false;
        save(a, f.enabled, f.urls);
        return sync(a, f.urls);
    }

    // השכבה עצמה, עדיין בלי תמונה
    private static void cover(Activity a, WebView web) {
        final FrameLayout v = new FrameLayout(a);
        final ImageView img = new ImageView(a);
        img.setScaleType(ImageView.ScaleType.CENTER_CROP);
        v.addView(img, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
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
        picture = img;
        currentUrl = "";
        shownAt = System.currentTimeMillis();
        final long t0 = System.currentTimeMillis();
        v.postDelayed(new Runnable() {
            private boolean noted = false;
            @Override public void run() {
                if (overlay != v) return;
                long now = System.currentTimeMillis();
                if ((loadedAt > 0 && now - loadedAt > 700) || (now - t0 > 60000 && w.getContentHeight() > 0)) { hide(); return; }   // §1088: בלי דף מתחתיה היא לא יורדת אף פעם - שם לבן
                if (!noted) { noted = true; note(a, v); }
                v.postDelayed(this, 500);
            }
        }, 8000);
    }

    // אותה הודעה כמו note('slow') ב-splash-photo.js: הדף עוד לא נטען, אז האתר לא יכול להציג אותה בעצמו
    private static void note(Activity a, FrameLayout v) {
        float d = a.getResources().getDisplayMetrics().density;
        LinearLayout box = new LinearLayout(a);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        box.setPadding((int) (14 * d), (int) (10 * d), (int) (14 * d), (int) (10 * d));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.WHITE);
        bg.setCornerRadius(18 * d);
        box.setBackground(bg);
        TextView h = new TextView(a), t = new TextView(a);
        h.setText("החיבור חלש"); h.setTextSize(17); h.setTypeface(Typeface.DEFAULT_BOLD); h.setTextColor(Color.rgb(10, 42, 102));
        t.setText("עוד רגע נכנסים."); t.setTextSize(14); t.setTextColor(Color.rgb(58, 76, 122));
        box.addView(h);
        box.addView(t);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM);
        lp.setMargins((int) (16 * d), 0, (int) (16 * d), (int) (12 * d));
        v.addView(box, lp);
    }

    // הבאה בתור שיש לה קובץ
    private static boolean pick(Activity a, List<String> urls) {
        if (picture == null || urls.isEmpty()) return false;
        SharedPreferences p = a.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int start = p.contains(K_IDX) ? p.getInt(K_IDX, 0) : new Random().nextInt(urls.size());
        for (int k = 0; k < urls.size(); k++) {
            int i = (start + k) % urls.size();
            Bitmap b = bitmapFor(a, urls.get(i));
            if (b == null) continue;
            picture.setImageBitmap(b);
            currentUrl = urls.get(i);
            shownAt = System.currentTimeMillis();
            p.edit().putInt(K_IDX, (i + 1) % urls.size()).putString(K_LAST, currentUrl).apply();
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
    private static void download(Context a, String u) {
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
        final View v = overlay;
        if (v == null) return;
        overlay = null;
        picture = null;
        v.animate().alpha(0f).setDuration(150).withEndAction(() -> {
            if (v.getParent() instanceof ViewGroup) ((ViewGroup) v.getParent()).removeView(v);
        }).start();
    }

    // האתר מעביר את הרשימה בכל פתיחה
    static void setList(Context a, boolean enabled, List<String> urls) {
        final Context c = a.getApplicationContext();
        save(c, enabled, urls);
        new Thread(() -> sync(c, urls)).start();
    }

    private static void save(Context a, boolean enabled, List<String> urls) {
        a.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putBoolean(K_ENABLED, enabled).putString(K_URLS, new JSONArray(urls).toString())
            .putLong(K_AT, System.currentTimeMillis()).putInt(K_VER, version(a)).apply();
    }

    // מוריד מה שחסר, ורק אחרי שהכול כאן מוחק מה שירד מהרשימה: ירידה שנכשלה באמצע לא משאירה את הטלפון בלי תמונה
    private static synchronized boolean sync(Context a, List<String> urls) {
        final Set<String> keep = new HashSet<>();
        boolean all = true;
        for (String u : new HashSet<>(urls)) {
            download(a, u);
            keep.add(fileFor(a, u).getName());
            if (!fileFor(a, u).exists() && !u.equals(LATEST) && !BUNDLED.matcher(u).find()) all = false;
        }
        File[] files = all ? dir(a).listFiles() : null;
        if (files != null) for (File f : files) if (!keep.contains(f.getName())) //noinspection ResultOfMethodCallIgnored
            f.delete();
        return all;
    }

    // §1038 – error.html (האתר לא נטען) מקבל מכאן את התמונה, כי אין בו גשר של Capacitor. שלנו יורדת אחרי שהוא צייר אותה
    static void errorPage(WebView w) {
        final Context c = w.getContext().getApplicationContext();
        new Thread(() -> {
            final String data = imageData(c);
            w.post(() -> {
                w.evaluateJavascript("window.yzImage&&yzImage('" + data + "')", null);
                painted(w, 0);
            });
        }).start();
    }

    private static void painted(WebView w, int n) {
        if (overlay == null) return;
        w.evaluateJavascript("window.yzPainted===true", v -> {
            if ("true".equals(v)) hide();
            else if (n < 40) w.postDelayed(() -> painted(w, n + 1), 100);   // לא צייר תוך 4 שניות? יורדת לבד ב-8
        });
    }

    // התמונה שמוצגת (או שהוצגה אחרונה). נקרא מ-thread ברקע
    static String imageData(Context a) {
        String u = a.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(K_LAST, LATEST);
        byte[] b = bytesFor(a, u);
        if (b == null) b = bytesFor(a, LATEST);
        return b == null ? "" : "data:image/jpeg;base64," + Base64.encodeToString(b, Base64.NO_WRAP);
    }

    private static byte[] bytesFor(Context a, String url) {
        File f = fileFor(a, url);
        Matcher m = BUNDLED.matcher(url);
        int id = url.equals(LATEST) ? R.drawable.yz_splash_latest
            : m.find() ? a.getResources().getIdentifier("yz_splash_" + m.group(1), "drawable", a.getPackageName()) : 0;
        if (!f.exists() && id == 0) return null;
        try (InputStream in = f.exists() ? new FileInputStream(f) : a.getResources().openRawResource(id)) {
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] chunk = new byte[16384]; int n;
            while ((n = in.read(chunk)) > 0) buf.write(chunk, 0, n);
            return buf.toByteArray();
        } catch (Exception e) { return null; }
    }
}
