import UIKit
import WebKit
import Capacitor
import FirebaseCore
import FirebaseMessaging

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate, MessagingDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // §457 — Firebase רק כשקובץ ההגדרות באמת בחבילה: configure() בלעדיו מפיל את האפליקציה בפתיחה.
        if Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil {
            FirebaseApp.configure()
            Messaging.messaging().delegate = self   // §1033 - משם מגיע מזהה ההתקנה (FID)
        }
        return true
    }

    // ── §457 — פוש באייפון ────────────────────────────────────────────────────────────────
    // אפל נותנת טוקן APNs (בייטים), אבל הוורקר שולח דרך FCM (fcm.js) – כמו באנדרואיד. לכן
    // ממירים כאן למזהה של FCM ומעבירים אותו לתוסף כמחרוזת: התוסף מקבל גם String ויורה איתו את
    // האירוע `registration` שהאתר (native-push.js) כבר מחכה לו. בלי שתי הפונקציות האלה
    // האירוע לא נורה כלל וההרשמה נגמרת ב-timeout.
    // §1033 - הרישום החדש של Firebase: במקום טוקן FCM נרשמים עם מזהה ההתקנה (FID). דורש ב-Info.plist
    // FirebaseMessagingInstallationIdEnabled=YES. ברגע הרישום הטוקן הישן של המכשיר מת, ולכן
    // FirebaseMessagingAutoInitEnabled=NO: נרשמים רק כשהאתר ביקש, והוא שומר את המזהה מיד (home.html, YZFid/1).
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        guard FirebaseApp.app() != nil else {
            NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications,
                                            object: NSError(domain: "YZPush", code: 1, userInfo: [NSLocalizedDescriptionKey: "firebase_not_configured"]))
            return
        }
        Messaging.messaging().apnsToken = deviceToken
        Messaging.messaging().register { error in
            // הצלחה מגיעה ב-didReceiveRegistration, עם המזהה עצמו
            if let error = error {
                NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
            }
        }
    }

    // §1033 - בפתיחה הראשונה אחרי העדכון Firebase עלול לקרוא לכאן עם הטוקן הישן מהמטמון. בטוקן ישן יש ":",
    // ב-FID אף פעם לא. בלי הבדיקה האתר היה שומר טוקן שעומד למות.
    func messaging(_ messaging: Messaging, didReceiveRegistration installationId: String?) {
        guard let fid = installationId, !fid.isEmpty, !fid.contains(":") else { return }
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: fid)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

// §480 — רקע אטום מאחורי שורת השעה.
// `ios.contentInset: always` (§458ב) מזיז את התוכן מתחת לשורת השעה, אבל בגלילה הוא עובר
// מאחוריה, והשעה שקופה. מצד האתר אי אפשר לצייר שם (§477: fixed עם top שלילי לא מצויר).
// ב-Capacitor ה-`view` של הבקר **הוא** ה-WKWebView (`loadView`: `view = webView`), ולכן
// view שנוסף אליו יושב מעל ה-scrollView ולא נגלל איתו. הגובה = ה-safe area העליון, כך
// שבכל דגם (אי דינמי, נוץ', SE) ובלרוחב (0) הוא מכסה בדיוק את אזור השעה.
// לבן = `ios.backgroundColor` ב-capacitor.config.json, הצבע שכבר מוצג שם במצב מנוחה.
// הבקר מחובר ב-Main.storyboard (`customClass="MainViewController"`, `customModule="App"`).
class MainViewController: CAPBridgeViewController {
    private let statusBarBackdrop = UIView()
    private var navigationGuard: YZNavigationGuard?   // navigationDelegate הוא weak, לכן מוחזק כאן

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        guard let host = webView else { return }
        // §1009 — רץ לפני הטעינה הראשונה (loadWebView ב-viewDidLoad). אם Capacitor ישנה את ה-delegate שלו,
        // התנאי לא יתקיים והכול יישאר כמו בלי התיקון.
        if let handler = host.navigationDelegate as? WebViewDelegationHandler {
            let proxy = YZNavigationGuard(handler: handler, errorPage: bridge?.config.errorPathURL)
            navigationGuard = proxy
            host.navigationDelegate = proxy
        }
        statusBarBackdrop.backgroundColor = .white
        statusBarBackdrop.isUserInteractionEnabled = false
        statusBarBackdrop.translatesAutoresizingMaskIntoConstraints = false
        host.addSubview(statusBarBackdrop)
        NSLayoutConstraint.activate([
            statusBarBackdrop.topAnchor.constraint(equalTo: host.topAnchor),
            statusBarBackdrop.leadingAnchor.constraint(equalTo: host.leadingAnchor),
            statusBarBackdrop.trailingAnchor.constraint(equalTo: host.trailingAnchor),
            statusBarBackdrop.bottomAnchor.constraint(equalTo: host.safeAreaLayoutGuide.topAnchor),
        ])
        // §559 — תמונת הפתיחה כבר בפריים הראשון (לפני שהאתר נטען), והתוסף שהאתר מוריד איתו אותה
        YZSplash.shared.attach(to: host)
        bridge?.registerPluginInstance(YZSplashPlugin())
        bridge?.registerPluginInstance(YZExtrasPlugin())  // רטט, מספר על האייקון, דירוג (YZExtras.swift)
        bridge?.registerPluginInstance(YZAudioPlugin())   // נגן הפודקאסטים (YZAudio.swift)
    }

    // WKWebView עלול להוסיף תת-views משלו אחרי הטעינה — לשמור את הרקע ואת תמונת הפתיחה עליונים.
    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        webView?.bringSubviewToFront(statusBarBackdrop)
        YZSplash.shared.bringToFront()
    }
}

// ══ §1009 — "מתחברים…" רק כשבאמת אין חיבור ═══════════════════════════════════════════════
// Capacitor טוען את error.html בכל ניווט שלא הסתיים, גם כשהוא רק בוטל: לחיצה שנייה בזמן שדף נטען
// מבטלת את הראשונה (-999), ורמי קיבל "מתחברים…" עם קליטה מלאה. אין לזה הגדרה ב-Capacitor, ו-loadView
// שלו final, לכן השומר הזה יושב לפני ה-delegate שלו: הוא עונה רק על שתי הודעות הכישלון, וכל השאר
// (איפוס הגשר, החלטות ניווט, אימות, טעינה מחדש אחרי קריסה) עובר ל-Capacitor כמו שהוא.
//
// • ה-delegate הנוסף (WKUIDelegate: חלונות, הרשאת מצלמה) לא משתנה.
// • ההתאמה לפרוטוקול נמצאת ב-extension בכוונה: כך המחלקה לא הופכת כולה ל-@MainActor, ו-responds /
//   forwardingTarget נשארות דריסה רגילה של NSObject.
final class YZNavigationGuard: NSObject {
    private let handler: WebViewDelegationHandler
    private let errorPage: URL?

    init(handler: WebViewDelegationHandler, errorPage: URL?) {
        self.handler = handler
        self.errorPage = errorPage
        super.init()
    }

    // WebKit שואל responds פעם אחת, כשמחברים את ה-delegate, ואז שולח רק את מה שנענה בחיוב
    override func responds(to aSelector: Selector!) -> Bool {
        return super.responds(to: aSelector) || handler.responds(to: aSelector)
    }

    override func forwardingTarget(for aSelector: Selector!) -> Any? {
        if handler.responds(to: aSelector) { return handler }
        return super.forwardingTarget(for: aSelector)
    }

    // -999 = ניווט חדש החליף את הקודם. 102 = הניווט הופסק (למשל קישור שהפנה לאתר חיצוני ונפתח בדפדפן).
    private func isCancellation(_ error: Error) -> Bool {
        let e = error as NSError
        return (e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled)
            || (e.domain == "WebKitErrorDomain" && e.code == 102)
    }
}

extension YZNavigationGuard: WKNavigationDelegate {
    // מתעלמים מביטול רק כשיש מתחת דף של האתר. בטעינה הראשונה (עוד אין דף) היה נשאר מסך לבן, ובמסך
    // "מתחברים…" עצמו הכפתור היה נשאר תקוע. בשני המקרים האלה Capacitor מטפל כרגיל.
    private func shouldIgnore(_ error: Error, in webView: WKWebView) -> Bool {
        guard isCancellation(error), let page = webView.backForwardList.currentItem?.url else { return false }
        return page != errorPage
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if shouldIgnore(error, in: webView) {
            CAPLog.print("⚡️  YZ: cancelled navigation ignored (provisional)")
            return
        }
        handler.webView(webView, didFailProvisionalNavigation: navigation, withError: error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if shouldIgnore(error, in: webView) {
            CAPLog.print("⚡️  YZ: cancelled navigation ignored")
            // didFail של Capacitor גם מסיים את מצב "הטעינה הראשונה" (שקיפות ה-webView, אירועי pause/resume).
            // didFinish שלו (8.5.2) עושה בדיוק את זה ולא יותר, לכן קוראים לו במקום לטעון את error.html.
            handler.webView(webView, didFinish: navigation)
            return
        }
        handler.webView(webView, didFail: navigation, withError: error)
    }
}

// ══ §559 — מסך פתיחה עם תמונה, מהפריים הראשון ═════════════════════════════════════════════
// רמי: "אין אופציה לבטל את המסך הלבן ושיהיה ישר את התמונות?". האתר נטען מהרשת, ועד שהוא מצייר
// עוברות 2–3 שניות של לבן. לכן האפליקציה עצמה מציגה את התמונה הבאה בתור מיד בפתיחה, והאתר
// (splash-photo.js) מצייר מתחתיה **את אותה תמונה בדיוק** (שואל `current`), ורק אחרי שצייר –
// קורא `hide`. כל הזמן יש על המסך אותה תמונה, אז אין רגע ריק ואין קפיצה.
//
// • הרשימה = מרכז הניהול ← "מסך פתיחה": האתר מעביר אותה (`setList`) בכל פתיחה, והתמונות יורדות
//   לכאן ברקע. תמונה חדשה מופיעה מהפתיחה שאחרי שירדה. עד שיש רשימה – 6 התמונות שבחבילה.
// • הסדר נקבע כאן בלבד (האתר לא בוחר כשיש תמונה נייטיב): נקודת התחלה אקראית, ואז לפי הסדר.
// • המיקום זהה לשכבה של האתר: מתחת לשורת השעה ועד תחתית המסך, aspectFill = object-fit:cover.
// • רשת ביטחון: יורדת לבד אחרי 8 שניות (דף שלא קורא hide, למשל קישור ישיר לדף אחר).
// • §1032 (רמי: "אני רואה את המסך הישן בכניסה... יש הרבה משתמשים שנכנסים אחרי הרבה זמן") – הרשימה לא התעדכנה
//   3 ימים (או אף פעם): לא מציגים את התמונה השמורה. כחול חלק, שואלים את השרת, ומציגים את התמונה של היום.
//   עד 3 שניות – אחרת התמונה השמורה (ואם עוד לא התעדכנה בגרסה הזאת – זו שבחבילה, latest), והחדשה יורדת לפתיחה הבאה. `current` מחכה עד שהוחלט.
final class YZSplash {
    static let shared = YZSplash()
    private static let defaults = (1...6).map { "https://yellowzone.co.il/images/splash/splash-\($0)-s.jpg" }
    // התמונה של היום ביום הבנייה (Assets: splash-latest). החלפה: גם כאן, גם בקובץ וגם באנדרואיד
    private static let latest = "https://yellowzone.co.il/images/splash/yl-launch-3.jpg"
    private static let kUrls = "yzSplashUrls", kEnabled = "yzSplashEnabled", kIdx = "yzSplashIdx", kAt = "yzSplashAt"
    private static let oldAfter: TimeInterval = 3 * 24 * 3600, waitMax: TimeInterval = 3
    private static let plain = UIColor(red: 10 / 255, green: 42 / 255, blue: 101 / 255, alpha: 1)   // #0A2A65 – הרקע של תמונת הפתיחה (PLAIN ב-splash-photo.js)
    private static let config = "https://firestore.googleapis.com/v1/projects/habayit-hatsahov/databases/(default)/documents/settings/splashScreen"
    private let ud = UserDefaults.standard
    private var overlay: UIImageView?
    private(set) var currentURL = ""
    private(set) var shownAt: Double = 0

    var isShowing: Bool { overlay != nil }

    // הכול ב-main thread
    private var pending = false
    private var waiting: [() -> Void] = []
    func whenReady(_ run: @escaping () -> Void) {
        if pending { waiting.append(run) } else { run() }
    }
    private func ready() {
        pending = false
        let list = waiting
        waiting = []
        list.forEach { $0() }
    }

    private var dir: URL {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("yz_splash", isDirectory: true)
    }
    private func fileURL(_ url: String) -> URL {
        let safe = String(url.unicodeScalars.map { CharacterSet.alphanumerics.contains($0) || $0 == "." || $0 == "-" ? Character($0) : "_" })
        return dir.appendingPathComponent(String(safe.suffix(150)))
    }
    // קובץ שירד מהאתר קודם (אם התמונה בכתובת הזו הוחלפה – זה העדכני); אחרת התמונה שבחבילה
    private func image(for url: String) -> UIImage? {
        if let img = UIImage(contentsOfFile: fileURL(url).path) { return img }
        if url == Self.latest { return UIImage(named: "splash-latest") }
        guard let r = url.range(of: "/images/splash/splash-[0-9]+-s\\.jpg$", options: .regularExpression) else { return nil }
        let name = String(url[r].dropFirst("/images/splash/".count).dropLast(".jpg".count))
        return UIImage(named: name)
    }
    private func list() -> [String] {
        if ud.object(forKey: Self.kUrls) == nil { return Self.defaults }
        return ud.stringArray(forKey: Self.kUrls) ?? []
    }

    func attach(to host: UIView) {
        guard overlay == nil, ud.object(forKey: Self.kEnabled) as? Bool ?? true else { return }
        let age = Date().timeIntervalSince1970 - ud.double(forKey: Self.kAt)
        if age >= 0 && age < Self.oldAfter {
            guard !list().isEmpty else { return }
            cover(host)
            if !pick(list()) {
                overlay?.removeFromSuperview()
                overlay = nil
            }
            return
        }
        cover(host)
        pending = true
        DispatchQueue.main.asyncAfter(deadline: .now() + Self.waitMax) { [weak self] in self?.settle(nil) }
        fetchFresh { [weak self] fresh in
            guard let self = self, let f = fresh, f.enabled, !f.urls.isEmpty else {
                self?.settle(fresh)
                return
            }
            // קודם התמונה שתוצג עכשיו; השאר יורדות ב-setList
            let u = f.urls[self.ud.integer(forKey: Self.kIdx) % f.urls.count]
            if self.image(for: u) != nil {
                self.settle(f)
            } else {
                self.download(u) { self.settle(f) }
            }
        }
    }

    // fresh = הרשימה של היום; nil = נגמר הזמן או אין רשת. נקרא פעמיים (הטיימר והשרת): הראשון קובע מה מוצג, והרשימה נשמרת תמיד
    private func settle(_ fresh: Fresh?) {
        if pending {
            if overlay != nil {
                var shown = false
                if let f = fresh {
                    if f.enabled && !f.urls.isEmpty { shown = pick(f.urls) || pick(stored()) }
                } else {
                    shown = pick(stored())
                }
                if !shown { hide() }
            }
            ready()
        }
        if let f = fresh { setList(enabled: f.enabled, urls: f.urls) }
    }

    // בלי תשובה מהשרת: הרשימה השמורה, אבל לא כזאת שנשמרה בגרסה קודמת של האפליקציה
    private func stored() -> [String] {
        ud.object(forKey: Self.kAt) == nil ? [Self.latest] : list()
    }

    // השכבה עצמה, עדיין בלי תמונה
    private func cover(_ host: UIView) {
        let v = UIImageView()
        v.contentMode = .scaleAspectFill
        v.clipsToBounds = true
        v.backgroundColor = Self.plain
        v.isUserInteractionEnabled = true   // לא מעבירים נגיעות לאתר שמתחת
        v.translatesAutoresizingMaskIntoConstraints = false
        host.addSubview(v)
        NSLayoutConstraint.activate([
            v.topAnchor.constraint(equalTo: host.safeAreaLayoutGuide.topAnchor),
            v.bottomAnchor.constraint(equalTo: host.bottomAnchor),
            v.leadingAnchor.constraint(equalTo: host.leadingAnchor),
            v.trailingAnchor.constraint(equalTo: host.trailingAnchor),
        ])
        overlay = v
        currentURL = ""
        shownAt = Date().timeIntervalSince1970 * 1000
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in self?.hide() }
    }

    // הבאה בתור שיש לה קובץ
    private func pick(_ urls: [String]) -> Bool {
        guard let v = overlay, !urls.isEmpty else { return false }
        let start = ud.object(forKey: Self.kIdx) as? Int ?? Int.random(in: 0..<urls.count)
        for k in 0..<urls.count {
            let i = (start + k) % urls.count
            guard let img = image(for: urls[i]) else { continue }
            v.image = img
            currentURL = urls[i]
            shownAt = Date().timeIntervalSince1970 * 1000
            ud.set((i + 1) % urls.count, forKey: Self.kIdx)
            return true
        }
        return false
    }

    // ── §1032 הרשימה של היום מהשרת (אותם כללים כמו yzSplashPhotoStore ב-splash-photo.js) ──
    private struct Fresh {
        var enabled = false
        var urls: [String] = []
    }

    // התשובה תמיד ב-main thread
    private func fetchFresh(_ done: @escaping (Fresh?) -> Void) {
        guard let url = URL(string: Self.config) else { done(nil); return }
        let req = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 5)
        URLSession.shared.dataTask(with: req) { data, resp, _ in
            let body = (resp as? HTTPURLResponse)?.statusCode == 200 ? data : nil
            let out: Fresh? = body.flatMap { Self.parse($0, now: Date()) }
            DispatchQueue.main.async { done(out) }
        }.resume()
    }

    private static func parse(_ data: Data, now: Date) -> Fresh? {
        guard let root = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let f = root["fields"] as? [String: Any] else { return nil }
        func fields(_ v: Any?) -> [String: Any] {
            ((v as? [String: Any])?["mapValue"] as? [String: Any])?["fields"] as? [String: Any] ?? [:]
        }
        func str(_ m: [String: Any], _ k: String) -> String { (m[k] as? [String: Any])?["stringValue"] as? String ?? "" }
        func bool(_ m: [String: Any], _ k: String) -> Bool? { (m[k] as? [String: Any])?["booleanValue"] as? Bool }
        let df = DateFormatter()
        df.locale = Locale(identifier: "en_US_POSIX")
        df.timeZone = TimeZone(secondsFromGMT: 0)
        df.dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
        func time(_ s: String) -> Date { df.date(from: String(s.prefix(19))) ?? Date(timeIntervalSince1970: 0) }

        let tk = fields(f["takeover"]), u = str(tk, "url")
        if u.hasPrefix("https://"), now >= time(str(tk, "from")), now < time(str(tk, "until")) {
            let name = u.hasSuffix("yl-launch-2.png") ? String(u.dropLast("yl-launch-2.png".count)) + "yl-launch-3.jpg" : u   // §935 – כמו באתר
            return Fresh(enabled: true, urls: [name])
        }
        let values = ((f["items"] as? [String: Any])?["arrayValue"] as? [String: Any])?["values"] as? [Any] ?? []
        let urls: [String] = values.compactMap { v -> String? in
            let it = fields(v), x = str(it, "url")
            return x.hasPrefix("https://") && bool(it, "on") != false ? x : nil
        }
        return Fresh(enabled: bool(f, "enabled") ?? false, urls: urls)
    }

    // מוריד תמונה אם עוד אין. done תמיד ב-main thread
    private func download(_ u: String, done: @escaping () -> Void = {}) {
        let dest = fileURL(u)
        guard u != Self.latest, !FileManager.default.fileExists(atPath: dest.path), let src = URL(string: u), src.scheme == "https" else { done(); return }
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        URLSession.shared.dataTask(with: src) { data, resp, _ in
            if let data = data, (resp as? HTTPURLResponse)?.statusCode == 200, UIImage(data: data) != nil {
                try? data.write(to: dest, options: .atomic)
            }
            DispatchQueue.main.async(execute: done)
        }.resume()
    }

    func bringToFront() {
        if let v = overlay { v.superview?.bringSubviewToFront(v) }
    }

    func hide() {
        guard let v = overlay else { return }
        overlay = nil
        if pending { ready() }
        UIView.animate(withDuration: 0.15, animations: { v.alpha = 0 }, completion: { _ in v.removeFromSuperview() })
    }

    // האתר מעביר את הרשימה מ-settings/splashScreen; מורידים מה שחסר ומוחקים מה שירד מהרשימה
    func setList(enabled: Bool, urls: [String]) {
        ud.set(enabled, forKey: Self.kEnabled)
        ud.set(urls, forKey: Self.kUrls)
        ud.set(Date().timeIntervalSince1970, forKey: Self.kAt)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let keep = Set(urls.map { fileURL($0).lastPathComponent })
        if let files = try? FileManager.default.contentsOfDirectory(atPath: dir.path) {
            for f in files where !keep.contains(f) { try? FileManager.default.removeItem(at: dir.appendingPathComponent(f)) }
        }
        urls.forEach { download($0) }
    }
}

@objc(YZSplashPlugin)
public class YZSplashPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "YZSplashPlugin"
    public let jsName = "YZSplash"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "current", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hide", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setList", returnType: CAPPluginReturnPromise),
    ]

    @objc func current(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let s = YZSplash.shared
            s.whenReady {   // §1032 מחכה עד שנקבע איזו תמונה
                call.resolve(["shown": s.isShowing, "url": s.currentURL, "shownAt": s.shownAt])
            }
        }
    }

    @objc func hide(_ call: CAPPluginCall) {
        DispatchQueue.main.async { YZSplash.shared.hide(); call.resolve() }
    }

    @objc func setList(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? true
        let urls = (call.getArray("urls", String.self) ?? []).filter { $0.hasPrefix("https://") }
        DispatchQueue.main.async { YZSplash.shared.setList(enabled: enabled, urls: urls); call.resolve() }
    }
}
