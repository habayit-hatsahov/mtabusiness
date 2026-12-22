import Foundation
import AVFoundation
import MediaPlayer
import UIKit
import Capacitor

// נגן הפודקאסטים. חי באפליקציה ולא בדף, ולכן ממשיך לנגן כשעוברים לוויז, כשהמסך נעול וכשהאתר עובר
// מדף לדף (UIBackgroundModes = audio ב-Info.plist). אותם שמות ואותן יחידות (שניות) כמו ב-YZAudioPlugin.java.
// סוף קטע, טיימר שינה ורישום ההאזנה רצים כאן, כי iOS מקפיא את ה-JavaScript של הדף ברקע.
final class YZAudio: NSObject {
    static let shared = YZAudio()
    private static let logKey = "yzAudioLog"

    private let player = AVPlayer()
    private var observers: [NSKeyValueObservation] = []
    private var itemObserver: NSKeyValueObservation?
    private var commandsReady = false
    private var resumeAfterInterruption = false
    // §997 "צל": סרטון יוטיוב מתנגן בדף, והנגן הזה רץ לצידו מושתק באותה נקודה. ביציאה לרקע רק מחזירים קול,
    // כי התחלה מאפס ברקע לקחה באייפון 1.4 שנ' של שקט
    private var shadow = false

    private(set) var id = ""
    private var title = "", artist = ""
    private var artwork: MPMediaItemArtwork?
    private var artworkURL = ""
    private var rate: Float = 1
    private var wantsPlay = false, ended = false, failed = false
    private var pendingSeek: Double?
    private var rangeFrom = 0.0, rangeTo = 0.0
    private var sleepAt: Date?
    private var lastTick: Date?
    private var heard = 0.0, sinceSave = 0.0

    var onChange: (() -> Void)?

    private override init() {
        super.init()
        observers.append(player.observe(\.timeControlStatus) { [weak self] _, _ in
            DispatchQueue.main.async { self?.statusChanged() }
        })
        player.addPeriodicTimeObserver(forInterval: CMTime(value: 1, timescale: 4), queue: .main) { [weak self] _ in self?.tick() }
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(interrupted(_:)), name: AVAudioSession.interruptionNotification, object: nil)
        nc.addObserver(self, selector: #selector(wentToBackground), name: UIApplication.didEnterBackgroundNotification, object: nil)
        nc.addObserver(self, selector: #selector(routeChanged(_:)), name: AVAudioSession.routeChangeNotification, object: nil)
        nc.addObserver(self, selector: #selector(reachedEnd(_:)), name: .AVPlayerItemDidPlayToEndTime, object: nil)
        nc.addObserver(self, selector: #selector(stalledForGood(_:)), name: .AVPlayerItemFailedToPlayToEndTime, object: nil)
    }

    // MARK: - מצב

    private var position: Double {
        if let p = pendingSeek { return p }
        let t = player.currentTime().seconds
        return t.isFinite ? t : 0
    }
    private var duration: Double {
        let d = player.currentItem?.duration.seconds ?? 0
        return d.isFinite ? d : 0
    }
    var state: [String: Any] {
        return [
            "id": id, "title": title, "t": position, "duration": duration,
            "playing": wantsPlay, "buffering": wantsPlay && player.timeControlStatus != .playing,
            "ended": ended, "failed": failed, "rate": Double(rate), "from": rangeFrom, "to": rangeTo,
            "shadow": shadow,   // עצם קיום השדה אומר לאתר שהגרסה תומכת בצל
        ]
    }

    // MARK: - פקודות

    func open(id: String, url: URL, title: String, artist: String, artwork art: String, at: Double, rate: Float, from: Double, to: Double) {
        save()
        clearShadow()
        self.id = id
        self.title = title
        self.artist = artist
        self.rate = rate
        rangeFrom = from
        rangeTo = to
        ended = false
        failed = false
        heard = 0
        setupCommands()
        let item = AVPlayerItem(url: url)
        item.audioTimePitchAlgorithm = .timeDomain   // דיבור ברור גם ב-1.5x ו-2x
        pendingSeek = at > 0 ? at : nil
        itemObserver = item.observe(\.status) { [weak self] it, _ in
            DispatchQueue.main.async { self?.itemStatusChanged(it) }
        }
        player.replaceCurrentItem(with: item)
        loadArtwork(art)
        play()
    }

    func play() {
        guard player.currentItem != nil else { return }
        if player.currentItem?.status == .failed { reload(); return }
        clearShadow()
        do {
            try AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
            try AVAudioSession.sharedInstance().setActive(true)
        } catch {
            CAPLog.print("YZAudio session: \(error.localizedDescription)")
        }
        wantsPlay = true
        if ended { ended = false; seek(rangeTo > rangeFrom ? rangeFrom : 0) }
        // מתחילים רק אחרי הקפיצה לנקודה, אחרת שומעים רגע מתחילת הפרק
        if pendingSeek == nil { player.rate = rate }
        changed()
    }

    func pause() {
        wantsPlay = false
        resumeAfterInterruption = false
        player.pause()
        clearShadow()
        save()
        changed()
    }

    func seek(_ t: Double) {
        let target = max(0, duration > 0 ? min(t, duration - 0.2) : t)
        ended = false
        guard player.currentItem?.status == .readyToPlay else { pendingSeek = target; return }
        pendingSeek = target
        player.seek(to: CMTime(seconds: target, preferredTimescale: 600), toleranceBefore: .zero, toleranceAfter: .zero) { [weak self] done in
            DispatchQueue.main.async {
                guard let self = self, done else { return }   // קפיצה חדשה יותר החליפה אותה
                self.pendingSeek = nil
                if (self.wantsPlay || self.shadow) && self.player.rate == 0 { self.player.rate = self.rate }
                self.changed()
            }
        }
        changed()
    }

    func setRate(_ r: Float) {
        rate = max(0.5, min(3, r))
        if (wantsPlay || shadow) && pendingSeek == nil { player.rate = rate }
        changed()
    }

    // MARK: - צל (סרטון בדף)

    private func clearShadow() {
        shadow = false
        player.isMuted = false
    }

    // הדף קורא כל כמה שניות עם הנקודה של הסרטון. קופצים רק כשנוצר פער
    func startShadow(at t: Double) {
        guard let item = player.currentItem, item.status == .readyToPlay, !wantsPlay else { return }
        if !shadow {
            shadow = true
            player.isMuted = true
            // בלי mixWithOthers הנגן הזה היה עוצר את הסרטון
            do {
                try AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio, options: [.mixWithOthers])
                try AVAudioSession.sharedInstance().setActive(true)
            } catch {
                CAPLog.print("YZAudio shadow: \(error.localizedDescription)")
                clearShadow()
                return
            }
        }
        if abs(position - t) > 0.7 { seek(t) } else if pendingSeek == nil && player.rate == 0 { player.rate = rate }
    }

    func stopShadow() {
        guard shadow else { return }
        player.pause()
        clearShadow()
    }

    // הנגן כבר רץ, אז קודם מחזירים קול ורק אחר כך לוקחים את מסך הנעילה (דורש שמע שלא מתערבב)
    func reveal() {
        guard shadow else { return }
        clearShadow()
        wantsPlay = true
        lastTick = nil
        if pendingSeek == nil && player.rate == 0 { player.rate = rate }
        do {
            try AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
            try AVAudioSession.sharedInstance().setActive(true)
        } catch {
            CAPLog.print("YZAudio reveal: \(error.localizedDescription)")   // ממשיכים לנגן במצב מעורבב
        }
        changed()
    }

    // לא מחכים לדף: iOS עלול להקפיא אותו בדיוק ברגע הזה
    @objc private func wentToBackground() { reveal() }

    func setRange(from: Double, to: Double) { rangeFrom = from; rangeTo = to }
    func setSleep(seconds: Double) { sleepAt = seconds > 0 ? Date().addingTimeInterval(seconds) : nil }

    func stop() {
        save()
        wantsPlay = false
        player.pause()
        clearShadow()
        itemObserver = nil
        player.replaceCurrentItem(with: nil)
        id = ""
        title = ""
        artist = ""
        artwork = nil
        artworkURL = ""
        pendingSeek = nil
        sleepAt = nil
        rangeFrom = 0
        rangeTo = 0
        heard = 0
        MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        onChange?()
    }

    // אחרי נפילת רשת: AVPlayerItem שנכשל לא חוזר לחיים, צריך חדש מאותה נקודה
    private func reload() {
        guard let asset = player.currentItem?.asset as? AVURLAsset else { return }
        let t = position
        open(id: id, url: asset.url, title: title, artist: artist, artwork: artworkURL, at: t, rate: rate, from: rangeFrom, to: rangeTo)
    }

    // MARK: - אירועים

    private func itemStatusChanged(_ item: AVPlayerItem) {
        guard item === player.currentItem else { return }
        switch item.status {
        case .readyToPlay:
            if let p = pendingSeek { seek(p) }
        case .failed:
            if shadow { stopShadow(); return }   // הסרטון ממשיך; play() יטען מחדש אם יצטרכו קול
            failed = true
            wantsPlay = false
        default: break
        }
        changed()
    }

    private func statusChanged() {
        if player.timeControlStatus == .playing { lastTick = Date() } else { lastTick = nil; save() }
        changed()
    }

    private func tick() {
        guard player.timeControlStatus == .playing, pendingSeek == nil, !shadow else { lastTick = nil; return }
        let now = Date()
        if let l = lastTick {
            let d = min(2, max(0, now.timeIntervalSince(l)))
            heard += d
            sinceSave += d
        }
        lastTick = now
        if rangeTo > rangeFrom, position >= rangeTo { pause(); seek(rangeFrom) }
        if let s = sleepAt, now >= s { sleepAt = nil; pause() }
        if sinceSave >= 5 { save() }
    }

    @objc private func reachedEnd(_ n: Notification) {
        guard let item = n.object as? AVPlayerItem, item === player.currentItem else { return }
        DispatchQueue.main.async {
            if self.shadow { self.stopShadow(); return }
            self.ended = true
            self.wantsPlay = false
            self.save()
            self.changed()
        }
    }

    @objc private func stalledForGood(_ n: Notification) {
        guard let item = n.object as? AVPlayerItem, item === player.currentItem else { return }
        DispatchQueue.main.async {
            if self.shadow { self.stopShadow(); return }
            self.failed = true
            self.wantsPlay = false
            self.changed()
        }
    }

    // שיחה, סירי או הוראה קולית של וויז: עוצרים, וחוזרים לבד כש-iOS אומר שאפשר
    @objc private func interrupted(_ n: Notification) {
        guard let raw = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt, let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
        let opts = AVAudioSession.InterruptionOptions(rawValue: n.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0)
        DispatchQueue.main.async {
            switch type {
            case .began:
                let was = self.wantsPlay
                self.pause()
                self.resumeAfterInterruption = was
            case .ended:
                let resume = self.resumeAfterInterruption && opts.contains(.shouldResume)
                self.resumeAfterInterruption = false
                if resume { self.play() }
            @unknown default: break
            }
        }
    }

    // אוזניות נותקו או הרכב כבה: לא ממשיכים ברמקול
    @objc private func routeChanged(_ n: Notification) {
        guard let raw = n.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
              AVAudioSession.RouteChangeReason(rawValue: raw) == .oldDeviceUnavailable else { return }
        DispatchQueue.main.async { if self.wantsPlay { self.pause() } }
    }

    private func changed() {
        updateNowPlaying()
        onChange?()
    }

    // MARK: - מסך הנעילה

    private func setupCommands() {
        guard !commandsReady else { return }
        commandsReady = true
        let c = MPRemoteCommandCenter.shared()
        c.playCommand.addTarget { [weak self] _ in
            guard let self = self, !self.shadow else { return .commandFailed }
            self.play()
            return .success
        }
        c.pauseCommand.addTarget { [weak self] _ in self?.pause(); return .success }
        c.togglePlayPauseCommand.addTarget { [weak self] _ in
            guard let self = self, !self.shadow else { return .commandFailed }
            if self.wantsPlay { self.pause() } else { self.play() }
            return .success
        }
        c.skipBackwardCommand.preferredIntervals = [15]
        c.skipBackwardCommand.addTarget { [weak self] _ in
            guard let self = self else { return .commandFailed }
            self.seek(self.position - 15)
            return .success
        }
        c.skipForwardCommand.preferredIntervals = [30]
        c.skipForwardCommand.addTarget { [weak self] _ in
            guard let self = self else { return .commandFailed }
            self.seek(self.position + 30)
            return .success
        }
        c.changePlaybackPositionCommand.addTarget { [weak self] e in
            guard let self = self, let e = e as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
            self.seek(e.positionTime)
            return .success
        }
    }

    private func updateNowPlaying() {
        guard !id.isEmpty, !shadow else { return }
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: title,
            MPMediaItemPropertyArtist: artist,
            MPMediaItemPropertyAlbumTitle: "Yellow Zone",
            MPNowPlayingInfoPropertyElapsedPlaybackTime: position,
            MPNowPlayingInfoPropertyPlaybackRate: player.timeControlStatus == .playing ? Double(rate) : 0.0,
            MPNowPlayingInfoPropertyDefaultPlaybackRate: Double(rate),
        ]
        if duration > 0 { info[MPMediaItemPropertyPlaybackDuration] = duration }
        if let a = artwork { info[MPMediaItemPropertyArtwork] = a }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    private func loadArtwork(_ url: String) {
        if url == artworkURL, artwork != nil { return }
        artworkURL = url
        artwork = nil
        guard let u = URL(string: url), u.scheme == "https" else { return }
        URLSession.shared.dataTask(with: u) { [weak self] data, _, _ in
            guard let data = data, let img = UIImage(data: data) else { return }
            DispatchQueue.main.async {
                guard let self = self, self.artworkURL == url else { return }
                self.artwork = MPMediaItemArtwork(boundsSize: img.size) { _ in img }
                self.updateNowPlaying()
            }
        }.resume()
    }

    // MARK: - רישום האזנה

    // לכל פרק: איפה עצרו וכמה שניות שמעו, גם אם הדף לא היה ער. האתר אוסף ומנקה (takeLog).
    private func save() {
        sinceSave = 0
        guard !id.isEmpty, heard >= 1 else { return }
        var log = UserDefaults.standard.dictionary(forKey: Self.logKey) ?? [:]
        var e = log[id] as? [String: Any] ?? [:]
        e["heard"] = (e["heard"] as? Double ?? 0) + heard
        if rangeTo <= rangeFrom { e["t"] = position }
        e["at"] = (Date().timeIntervalSince1970 * 1000).rounded()
        log[id] = e
        UserDefaults.standard.set(log, forKey: Self.logKey)
        heard = 0
    }

    func takeLog(clear: Bool) -> [String: Any] {
        let log = UserDefaults.standard.dictionary(forKey: Self.logKey) ?? [:]
        if clear { UserDefaults.standard.removeObject(forKey: Self.logKey) }
        return log
    }
}

@objc(YZAudioPlugin)
public class YZAudioPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "YZAudioPlugin"
    public let jsName = "YZAudio"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pause", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "seek", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "rate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "range", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sleep", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "state", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeLog", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shadow", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unshadow", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "reveal", returnType: CAPPluginReturnPromise),
    ]

    public override func load() {
        YZAudio.shared.onChange = { [weak self] in self?.notifyListeners("state", data: YZAudio.shared.state) }
    }

    private func run(_ call: CAPPluginCall, _ act: @escaping (YZAudio) -> Void) {
        DispatchQueue.main.async {
            act(YZAudio.shared)
            call.resolve(YZAudio.shared.state)
        }
    }

    @objc func open(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let url = URL(string: s), url.scheme == "https" else { call.reject("bad_url"); return }
        run(call) {
            $0.open(id: call.getString("id") ?? "", url: url, title: call.getString("title") ?? "", artist: call.getString("artist") ?? "",
                    artwork: call.getString("artwork") ?? "", at: call.getDouble("at") ?? 0, rate: Float(call.getDouble("rate") ?? 1),
                    from: call.getDouble("from") ?? 0, to: call.getDouble("to") ?? 0)
        }
    }

    @objc func play(_ call: CAPPluginCall) { run(call) { $0.play() } }
    @objc func pause(_ call: CAPPluginCall) { run(call) { $0.pause() } }
    @objc func seek(_ call: CAPPluginCall) { let t = call.getDouble("t") ?? 0; run(call) { $0.seek(t) } }
    @objc func rate(_ call: CAPPluginCall) { let r = Float(call.getDouble("rate") ?? 1); run(call) { $0.setRate(r) } }
    @objc func stop(_ call: CAPPluginCall) { run(call) { $0.stop() } }
    @objc func range(_ call: CAPPluginCall) {
        let a = call.getDouble("from") ?? 0, b = call.getDouble("to") ?? 0
        run(call) { $0.setRange(from: a, to: b) }
    }
    @objc func sleep(_ call: CAPPluginCall) { let s = call.getDouble("seconds") ?? 0; run(call) { $0.setSleep(seconds: s) } }
    @objc func state(_ call: CAPPluginCall) { run(call) { _ in } }
    @objc func shadow(_ call: CAPPluginCall) { let t = call.getDouble("t") ?? 0; run(call) { $0.startShadow(at: t) } }
    @objc func unshadow(_ call: CAPPluginCall) { run(call) { $0.stopShadow() } }
    @objc func reveal(_ call: CAPPluginCall) { run(call) { $0.reveal() } }
    @objc func takeLog(_ call: CAPPluginCall) {
        let clear = call.getBool("clear") ?? false
        DispatchQueue.main.async { call.resolve(["items": YZAudio.shared.takeLog(clear: clear)]) }
    }
}
