package il.co.yellowzone.app;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

import androidx.annotation.NonNull;
import androidx.annotation.OptIn;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.Player;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.extractor.DefaultExtractorsFactory;
import androidx.media3.session.CommandButton;
import androidx.media3.session.DefaultMediaNotificationProvider;
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaSessionService;

import com.google.common.collect.ImmutableList;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * נגן הפודקאסטים. חי בשירות ולא בדף, ולכן ממשיך לנגן כשעוברים לוויז, כשהמסך כבוי וכשהאתר
 * עובר מדף לדף. Media3 מטפל לבד בהתראת הנגן, במסך הנעילה, בבלוטות' ובשיחת טלפון.
 * סוף קטע, טיימר שינה ורישום ההאזנה רצים כאן, כי ה-JavaScript של הדף מואט ברקע.
 */
@OptIn(markerClass = UnstableApi.class)
public class YZAudioService extends MediaSessionService {
    static final int BACK_MS = 15000, FWD_MS = 30000;
    private static final int TICK_MS = 250;
    private static final String PREFS = "yz_audio", K_LOG = "log";

    /** נכתב מהתוסף, נקרא כאן. הכול על ה-main thread. */
    static long rangeFrom = 0, rangeTo = 0, sleepAt = 0;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private ExoPlayer player;
    private MediaSession session;
    private long lastTick = 0, sinceSave = 0, heardMs = 0, lastPos = 0;

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            onTick();
            handler.postDelayed(this, TICK_MS);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        player = new ExoPlayer.Builder(this)
            // קבצי mp3 בקצב קבוע בלי טבלת קפיצה - בלי זה אי אפשר לקפוץ באמצע פרק
            .setMediaSourceFactory(new DefaultMediaSourceFactory(this, new DefaultExtractorsFactory().setConstantBitrateSeekingEnabled(true)))
            // דיבור: כשוויז מדבר הנגן עוצר לרגע וחוזר לבד, במקום להנמיך את הקול
            .setAudioAttributes(new AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_SPEECH).build(), true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .setSeekBackIncrementMs(BACK_MS)
            .setSeekForwardIncrementMs(FWD_MS)
            .build();
        player.addListener(new Player.Listener() {
            @Override public void onIsPlayingChanged(boolean playing) {
                handler.removeCallbacks(tick);
                lastTick = SystemClock.elapsedRealtime();
                if (playing) handler.post(tick); else save();
            }
            @Override public void onMediaItemTransition(MediaItem item, int reason) { heardMs = 0; }
        });

        PendingIntent open = PendingIntent.getActivity(this, 0,
            new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        session = new MediaSession.Builder(this, player)
            .setSessionActivity(open)
            .setMediaButtonPreferences(ImmutableList.of(
                new CommandButton.Builder(CommandButton.ICON_SKIP_BACK_15).setDisplayName("15 שניות אחורה")
                    .setPlayerCommand(Player.COMMAND_SEEK_BACK).setSlots(CommandButton.SLOT_BACK).build(),
                new CommandButton.Builder(CommandButton.ICON_SKIP_FORWARD_30).setDisplayName("30 שניות קדימה")
                    .setPlayerCommand(Player.COMMAND_SEEK_FORWARD).setSlots(CommandButton.SLOT_FORWARD).build()))
            .build();

        DefaultMediaNotificationProvider notif = new DefaultMediaNotificationProvider(this);
        notif.setSmallIcon(R.drawable.ic_stat_yz);
        setMediaNotificationProvider(notif);
    }

    @Override
    public MediaSession onGetSession(@NonNull MediaSession.ControllerInfo info) { return session; }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(tick);
        save();
        rangeFrom = rangeTo = sleepAt = 0;
        session.release();
        player.release();
        super.onDestroy();
    }

    private void onTick() {
        long now = SystemClock.elapsedRealtime(), d = now - lastTick;
        lastTick = now;
        heardMs += d;
        sinceSave += d;
        // עוצרים רק כשחוצים את הסוף תוך כדי ניגון: הקטע החדש נרשם רגע לפני שהקפיצה אליו מגיעה לנגן
        long pos = player.getCurrentPosition();
        if (rangeTo > rangeFrom && lastPos < rangeTo && pos >= rangeTo) { player.pause(); player.seekTo(rangeFrom); pos = rangeFrom; }
        lastPos = pos;
        if (sleepAt > 0 && now >= sleepAt) { sleepAt = 0; player.pause(); }
        if (sinceSave >= 5000) save();
    }

    /** לכל פרק: איפה עצרו וכמה שניות שמעו - גם אם הדף לא היה ער. האתר אוסף ומנקה (takeLog). */
    private void save() {
        sinceSave = 0;
        MediaItem item = player.getCurrentMediaItem();
        if (item == null || heardMs < 1000) return;
        Bundle x = item.mediaMetadata.extras;
        String id = x == null ? "" : x.getString("id", "");
        if (id.isEmpty()) return;
        SharedPreferences p = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONObject log = new JSONObject(p.getString(K_LOG, "{}")), e = log.optJSONObject(id);
            if (e == null) e = new JSONObject();
            e.put("heard", e.optDouble("heard", 0) + heardMs / 1000.0);
            if (rangeTo <= rangeFrom) e.put("t", player.getCurrentPosition() / 1000.0);
            e.put("at", System.currentTimeMillis());
            log.put(id, e);
            p.edit().putString(K_LOG, log.toString()).apply();
            heardMs = 0;
        } catch (JSONException ignored) { p.edit().remove(K_LOG).apply(); }
    }

    static String takeLog(Context c, boolean clear) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String s = p.getString(K_LOG, "{}");
        if (clear) p.edit().remove(K_LOG).apply();
        return s;
    }
}
