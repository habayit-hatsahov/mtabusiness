package il.co.yellowzone.app;

import android.content.ComponentName;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;

import androidx.annotation.NonNull;
import androidx.annotation.OptIn;
import androidx.core.content.ContextCompat;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.session.MediaController;
import androidx.media3.session.SessionToken;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.common.util.concurrent.ListenableFuture;

import org.json.JSONException;

/** הגשר בין האתר (native-audio.js) לנגן הפודקאסטים. אותם שמות ואותן יחידות (שניות) כמו ב-YZAudio.swift. */
@OptIn(markerClass = UnstableApi.class)
@CapacitorPlugin(name = "YZAudio")
public class YZAudioPlugin extends Plugin {
    private interface Act { void run(MediaController c) throws Exception; }

    private ListenableFuture<MediaController> future;
    private boolean failed = false;

    private final Player.Listener listener = new Player.Listener() {
        @Override public void onEvents(@NonNull Player p, @NonNull Player.Events e) {
            if (e.containsAny(Player.EVENT_IS_PLAYING_CHANGED, Player.EVENT_PLAYBACK_STATE_CHANGED, Player.EVENT_PLAYER_ERROR, Player.EVENT_POSITION_DISCONTINUITY))
                notifyListeners("state", state(p));
        }
        @Override public void onPlayerError(@NonNull PlaybackException e) { failed = true; }
    };

    private void with(PluginCall call, Act act) {
        getActivity().runOnUiThread(() -> {
            if (future == null) {
                future = new MediaController.Builder(getContext(), new SessionToken(getContext(), new ComponentName(getContext(), YZAudioService.class))).buildAsync();
                final ListenableFuture<MediaController> f = future;
                f.addListener(() -> { try { f.get().addListener(listener); } catch (Exception ignored) { future = null; } }, ContextCompat.getMainExecutor(getContext()));
            }
            final ListenableFuture<MediaController> f = future;
            f.addListener(() -> {
                try {
                    MediaController c = f.get();
                    if (!c.isConnected()) { future = null; call.reject("disconnected"); return; }
                    act.run(c);
                    call.resolve(state(c));
                } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
            }, ContextCompat.getMainExecutor(getContext()));
        });
    }

    private static long ms(Double s) { return s == null ? 0 : Math.max(0, Math.round(s * 1000)); }

    private JSObject state(Player p) {
        JSObject r = new JSObject();
        MediaItem m = p.getCurrentMediaItem();
        Bundle x = m == null ? null : m.mediaMetadata.extras;
        long d = p.getDuration();
        r.put("id", x == null ? "" : x.getString("id", ""));
        r.put("title", m == null || m.mediaMetadata.title == null ? "" : m.mediaMetadata.title.toString());
        r.put("t", p.getCurrentPosition() / 1000.0);
        r.put("duration", d == C.TIME_UNSET ? 0 : d / 1000.0);
        // "רוצה לנגן", כדי שהכפתור לא יקפוץ בזמן טעינה; הפסקה זמנית (וויז מדבר) נשארת "מנגן"
        r.put("playing", p.getPlayWhenReady() && p.getPlaybackState() != Player.STATE_ENDED && p.getPlaybackState() != Player.STATE_IDLE);
        r.put("buffering", p.getPlaybackState() == Player.STATE_BUFFERING);
        r.put("ended", p.getPlaybackState() == Player.STATE_ENDED);
        r.put("failed", failed);
        r.put("rate", p.getPlaybackParameters().speed);
        r.put("from", YZAudioService.rangeFrom / 1000.0);
        r.put("to", YZAudioService.rangeTo / 1000.0);
        return r;
    }

    @PluginMethod
    public void open(PluginCall call) {
        final String url = call.getString("url", "");
        if (url == null || !url.startsWith("https://")) { call.reject("bad_url"); return; }
        with(call, c -> {
            Bundle x = new Bundle();
            x.putString("id", call.getString("id", ""));
            MediaMetadata.Builder md = new MediaMetadata.Builder().setTitle(call.getString("title", "")).setArtist(call.getString("artist", ""))
                .setAlbumTitle("Yellow Zone").setMediaType(MediaMetadata.MEDIA_TYPE_PODCAST_EPISODE).setExtras(x);
            String art = call.getString("artwork", "");
            if (art != null && art.startsWith("https://")) md.setArtworkUri(Uri.parse(art));
            failed = false;
            YZAudioService.rangeFrom = ms(call.getDouble("from"));
            YZAudioService.rangeTo = ms(call.getDouble("to"));
            c.setMediaItem(new MediaItem.Builder().setUri(url).setMediaId(call.getString("id", "")).setMediaMetadata(md.build()).build(), ms(call.getDouble("at")));
            c.setPlaybackSpeed(call.getFloat("rate", 1f));
            c.prepare();
            c.play();
        });
    }

    @PluginMethod
    public void play(PluginCall call) {
        with(call, c -> {
            if (c.getPlaybackState() == Player.STATE_IDLE) { failed = false; c.prepare(); }   // אחרי נפילת רשת
            if (c.getPlaybackState() == Player.STATE_ENDED) c.seekTo(0);
            c.play();
        });
    }

    @PluginMethod public void pause(PluginCall call) { with(call, Player::pause); }
    @PluginMethod public void seek(PluginCall call) { with(call, c -> c.seekTo(ms(call.getDouble("t")))); }
    @PluginMethod public void rate(PluginCall call) { with(call, c -> c.setPlaybackSpeed(Math.max(.5f, Math.min(3f, call.getFloat("rate", 1f))))); }

    @PluginMethod
    public void stop(PluginCall call) {
        with(call, c -> { YZAudioService.rangeFrom = YZAudioService.rangeTo = YZAudioService.sleepAt = 0; c.pause(); c.stop(); c.clearMediaItems(); });
    }

    /** קטע: הנגן עוצר ב-to וחוזר ל-from. בלי ערכים = הפרק המלא. */
    @PluginMethod
    public void range(PluginCall call) {
        with(call, c -> { YZAudioService.rangeFrom = ms(call.getDouble("from")); YZAudioService.rangeTo = ms(call.getDouble("to")); });
    }

    /** טיימר שינה בשניות; 0 מבטל. */
    @PluginMethod
    public void sleep(PluginCall call) {
        with(call, c -> { long s = ms(call.getDouble("seconds")); YZAudioService.sleepAt = s > 0 ? SystemClock.elapsedRealtime() + s : 0; });
    }

    @PluginMethod public void state(PluginCall call) { with(call, c -> {}); }

    @PluginMethod
    public void takeLog(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            JSObject r = new JSObject();
            try { r.put("items", new JSObject(YZAudioService.takeLog(getContext(), Boolean.TRUE.equals(call.getBoolean("clear", false))))); } catch (JSONException e) { r.put("items", new JSObject()); }
            call.resolve(r);
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (future != null) MediaController.releaseFuture(future);
        future = null;
    }
}
