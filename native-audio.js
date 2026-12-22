// נגן הפודקאסטים באפליקציה: אותו ממשק כמו תג <audio>, אבל הניגון עצמו בנגן של הטלפון
// (YZAudioService.java / YZAudio.swift), ולכן ממשיך כשיוצאים מהאפליקציה וכשהדף מתחלף.
// בדפדפן, או בגרסת אפליקציה ישנה (בלי "YZAudio/1" ב-User-Agent), create() מחזיר null והדף נשאר עם <audio>.
(function () {
  'use strict';
  const cap = () => window.Capacitor;
  const available = () => /YZAudio\/1/.test(navigator.userAgent || '') && typeof cap()?.nativePromise === 'function';

  function create() {
    if (!available()) return null;
    const T = new EventTarget(), emit = n => T.dispatchEvent(new Event(n));
    let s = { id: '', t: 0, duration: 0, playing: false, buffering: false, ended: false, failed: false, rate: 1, from: 0, to: 0 };
    let seq = 0, meta = null, at = Date.now(), rangeKey = '0-0', loaded = false;

    // כל תשובה מהנגן היא המצב המלא שלו; תשובה ישנה שהגיעה אחרי פקודה חדשה לא דורסת אותה
    function call(m, o) {
      const n = ++seq;
      return cap().nativePromise('YZAudio', m, o || {}).then(r => { if (n === seq) apply(r); return r; });
    }
    function apply(r) {
      const p = s; s = r; at = Date.now();
      if (!loaded && r.id && r.duration > 0) { loaded = true; emit('loadedmetadata'); }
      if (p.playing !== r.playing) emit(r.playing ? 'play' : 'pause');
      if (r.playing && p.buffering !== r.buffering) emit(r.buffering ? 'waiting' : 'playing');
      if (r.ended && !p.ended) emit('ended');
      if (r.failed && !p.failed) emit('error');
      if (r.id) emit('timeupdate');
    }
    const quiet = p => p.catch(() => {});
    const poll = () => { if (!document.hidden && s.id) quiet(call('state')); };
    setInterval(poll, 500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) quiet(call('state')); });

    Object.assign(T, {
      native: true,
      open(m) {
        meta = m; loaded = false; rangeKey = '0-0';
        s = { ...s, id: m.id, t: m.at || 0, duration: m.duration || 0, playing: true, buffering: true, ended: false, failed: false, from: 0, to: 0 }; at = Date.now(); seq++;
      },
      play() {
        if (meta) { const m = meta; meta = null; return call('open', m); }
        return call('play');
      },
      pause() { s = { ...s, playing: false }; quiet(call('pause')); emit('pause'); },
      // clip = {from,to} או null לפרק המלא
      range(c) {
        const k = c && c.to > c.from ? c.from + '-' + c.to : '0-0'; if (k === rangeKey) return; rangeKey = k;
        const o = k === '0-0' ? { from: 0, to: 0 } : { from: c.from, to: c.to };
        if (meta) Object.assign(meta, o); else quiet(call('range', o));
      },
      // §997 באפליקציה שתומכת (iOS 1.0.4): הנגן רץ מושתק לצד הסרטון, וביציאה לרקע האפליקציה מחזירה לו קול בעצמה
      shadow(t) { if (!('shadow' in s) || meta || s.playing) return false; quiet(call('shadow', { t })); return true; },
      unshadow() { if (s.shadow) { s = { ...s, shadow: false }; quiet(call('unshadow')); } },
      reveal() { quiet(call('reveal')); },
      sleep(sec) { quiet(call('sleep', { seconds: sec })); },
      // מה שכבר מתנגן כשהדף נטען, או null
      restore() { return call('state').then(r => { if (!r.id) return null; loaded = true; rangeKey = r.to > r.from ? r.from + '-' + r.to : '0-0'; return r; }).catch(() => null); },
      takeLog(clear) { return cap().nativePromise('YZAudio', 'takeLog', { clear: !!clear }).then(r => r.items); },
      load() {},
      getAttribute() { return s.id || null; },
      removeAttribute() { meta = null; s = { ...s, id: '', t: 0, playing: false }; quiet(call('stop')); }
    });
    Object.defineProperties(T, {
      paused: { get: () => !s.playing },
      shadowOn: { get: () => !!s.shadow },
      currentTime: {
        get: () => s.playing && !s.buffering ? s.t + Math.min(2, (Date.now() - at) / 1000) * s.rate : s.t,
        set: t => { s = { ...s, t, ended: false }; at = Date.now(); if (meta) meta.at = t; else quiet(call('seek', { t })); emit('timeupdate'); }
      },
      duration: { get: () => s.duration || NaN },
      readyState: { get: () => !s.id ? 0 : s.buffering ? 1 : 4 },
      playbackRate: { get: () => s.rate, set: r => { s = { ...s, rate: r }; if (meta) meta.rate = r; else if (s.id) quiet(call('rate', { rate: r })); } },
      defaultPlaybackRate: { get: () => s.rate, set: () => {} }
    });
    return T;
  }
  window.YZNativeAudio = { available, create };
})();
