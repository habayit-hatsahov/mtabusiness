package il.co.yellowzone.app;

import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // §559 — התוסף נרשם לפני super.onCreate (שם נוצר הגשר); התמונה מעל ה-WebView מיד אחריו
        registerPlugin(YZSplashPlugin.class);
        registerPlugin(YZAudioPlugin.class);   // נגן הפודקאסטים (ממשיך ברקע)
        super.onCreate(savedInstanceState);
        if (getBridge() == null) return;
        // §1038 – תמונת הפתיחה לא יורדת לבד לפני שיש מתחתיה דף
        getBridge().addWebViewListener(new WebViewListener() {
            @Override public void onPageStarted(WebView w) { YZSplash.loadedAt = 0; }
            @Override public void onPageLoaded(WebView w) {
                String u = w.getUrl();
                boolean error = u != null && u.endsWith("/error.html");
                YZSplash.loadedAt = System.currentTimeMillis() + (error ? 4000 : 0);   // שם מחכים שהתמונה תצויר
                if (error) YZSplash.errorPage(w);
            }
        });
        YZSplash.attach(this, getBridge().getWebView());
    }
}
