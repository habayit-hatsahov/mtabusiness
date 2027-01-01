import UIKit
import BackgroundTasks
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
        YZSplash.registerDailyRefresh()   // §1038 - חייב להירשם לפני שהפונקציה הזאת חוזרת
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
// • יורדת לבד אחרי 8 שניות, אבל רק אם הדף כבר נטען: בקליטה חלשה היא נשארת, עם "החיבור חלש" (עד דקה), ולא חושפת דף לבן.
// • §1038 (רמי: "מי שפותח, לא משנה אחרי כמה זמן, יראה את המסך המעודכן בלי 3 שניות כחול ובלי כלום") – תמיד תמונה, כבר
//   בפריים הראשון: זו ששמורה בטלפון, ואם אין (התקנה חדשה / רשימה ישנה מגרסה קודמת) – זו שבחבילה (latest). בלי להמתין לשרת.
//   כדי שהשמורה תהיה המעודכנת: היא מתרעננת בכל פתיחה, וגם ברקע בערך פעם ביום (BGAppRefreshTask; אייפון מחליט מתי).
//   התמונה בכל זאת הוחלפה היום והטלפון עוד לא יודע? האתר (today ב-splash-photo.js) עובר לזו של היום באותה פתיחה.
final class YZSplash {
    static let shared = YZSplash()
    private static let defaults = (1...6).map { "https://yellowzone.co.il/images/splash/splash-\($0)-s.jpg" }
    // התמונה של היום ביום הבנייה (Assets: splash-latest). החלפה: גם כאן, גם בקובץ וגם באנדרואיד
    private static let latest = "https://yellowzone.co.il/images/splash/yl-launch-3.jpg"
    private static let kUrls = "yzSplashUrls", kEnabled = "yzSplashEnabled", kIdx = "yzSplashIdx", kAt = "yzSplashAt", kVer = "yzSplashVer", kLast = "yzSplashLast"
    private static let oldAfter: TimeInterval = 3 * 24 * 3600, refreshAfter: TimeInterval = 6 * 3600
    private static let taskId = "il.co.yellowzone.app.splash"   // גם ב-Info.plist (BGTaskSchedulerPermittedIdentifiers)
    private static let plain = UIColor(red: 10 / 255, green: 42 / 255, blue: 101 / 255, alpha: 1)   // #0A2A65 – הרקע של תמונת הפתיחה
    private static let config = "https://firestore.googleapis.com/v1/projects/habayit-hatsahov/databases/(default)/documents/settings/splashScreen"
    private let ud = UserDefaults.standard
    private var overlay: UIImageView?
    private(set) var currentURL = ""
    private(set) var shownAt: Double = 0

    var isShowing: Bool { overlay != nil }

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

    // הכול ב-main thread
    func attach(to host: WKWebView) {
        guard overlay == nil else { return }
        let age = Date().timeIntervalSince1970 - ud.double(forKey: Self.kAt)
        let on = ud.object(forKey: Self.kEnabled) as? Bool ?? true
        cover(host)   // תמיד: גם כשהתמונות כבויות במרכז הניהול נשאר כחול חלק, ולא לבן
        if on && !(ud.object(forKey: Self.kAt) != nil && list().isEmpty) {
            // הרשימה השמורה; אם אף תמונה ממנה עוד לא ירדה – האחרונה שהוצגה; ואם גם היא לא – זו שבחבילה
            let last = ud.string(forKey: Self.kLast) ?? Self.latest
            _ = pick(stored(age)) || pick([last]) || pick([Self.latest])
        }
        Self.scheduleDailyRefresh()
        if age < 0 || age >= Self.refreshAfter { refresh { _ in } }
    }

    // הרשימה השמורה. לא מתי שהיא ישנה וגם נשמרה בגרסה קודמת של האפליקציה: אז התמונה שבחבילה חדשה ממנה
    private func stored(_ age: TimeInterval) -> [String] {
        guard ud.object(forKey: Self.kAt) != nil else { return [Self.latest] }
        if age >= 0 && age < Self.oldAfter { return list() }
        return ud.string(forKey: Self.kVer) == Self.version ? list() : [Self.latest]
    }
    private static var version: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "" }

    // הרשימה של היום והתמונות שלה, לפתיחה הבאה. true = הטלפון מעודכן
    private func refresh(_ done: @escaping (Bool) -> Void) {
        fetchFresh { fresh in
            guard let f = fresh else { done(false); return }
            self.setList(enabled: f.enabled, urls: f.urls, done: done)
        }
    }

    // ── §1038 פעם ביום, גם כשהאפליקציה סגורה: תמונת הפתיחה של היום יורדת לטלפון ──
    static func registerDailyRefresh() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: taskId, using: .main) { task in
            scheduleDailyRefresh()
            var finished = false
            let finish: (Bool) -> Void = { ok in
                DispatchQueue.main.async {
                    if finished { return }
                    finished = true
                    task.setTaskCompleted(success: ok)
                }
            }
            task.expirationHandler = { finish(false) }
            shared.refresh(finish)
        }
    }
    private static func scheduleDailyRefresh() {
        let req = BGAppRefreshTaskRequest(identifier: taskId)
        req.earliestBeginDate = Date(timeIntervalSinceNow: 20 * 3600)
        try? BGTaskScheduler.shared.submit(req)   // נכשל בסימולטור או כשהרענון ברקע כבוי: הרשימה מתעדכנת בפתיחה
    }

    // השכבה עצמה, עדיין בלי תמונה
    private func cover(_ host: WKWebView) {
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
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self, weak host, weak v] in
            self?.release(v, over: host, noted: false)
        }
    }

    // אחרי 8 שניות: יורדת אם יש מתחתיה דף טעון, אחרת נשארת עם הודעה ובודקת שוב כל חצי שנייה
    private func release(_ v: UIImageView?, over host: WKWebView?, noted: Bool) {
        guard let v = v, v === overlay else { return }
        let loaded = host.map { !$0.isLoading && $0.url != nil } ?? true
        // §1088: בלי דף מתחתיה היא לא יורדת אף פעם, שם לבן. ההתקדמות עומדת על 0.1 עד שמשהו מהדף מגיע
        let started = (host?.estimatedProgress ?? 1) > 0.15
        if loaded || (started && Date().timeIntervalSince1970 * 1000 - shownAt > 60000) { hide(); return }
        if !noted { note(on: v) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self, weak host, weak v] in
            self?.release(v, over: host, noted: true)
        }
    }

    // אותה הודעה כמו note('slow') ב-splash-photo.js: הדף עוד לא נטען, אז האתר לא יכול להציג אותה בעצמו
    private func note(on v: UIView) {
        let title = UILabel(), text = UILabel()
        title.text = "החיבור חלש"
        title.font = .systemFont(ofSize: 17, weight: .heavy)
        title.textColor = UIColor(red: 10 / 255, green: 42 / 255, blue: 102 / 255, alpha: 1)
        text.text = "עוד רגע נכנסים."
        text.font = .systemFont(ofSize: 14, weight: .medium)
        text.textColor = UIColor(red: 58 / 255, green: 76 / 255, blue: 122 / 255, alpha: 1)
        [title, text].forEach { $0.textAlignment = .right }
        let stack = UIStackView(arrangedSubviews: [title, text])
        stack.axis = .vertical
        stack.spacing = 2
        stack.translatesAutoresizingMaskIntoConstraints = false
        let box = UIView()
        box.backgroundColor = .white
        box.layer.cornerRadius = 18
        box.translatesAutoresizingMaskIntoConstraints = false
        box.addSubview(stack)
        v.addSubview(box)
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: box.topAnchor, constant: 10),
            stack.bottomAnchor.constraint(equalTo: box.bottomAnchor, constant: -10),
            stack.leadingAnchor.constraint(equalTo: box.leadingAnchor, constant: 14),
            stack.trailingAnchor.constraint(equalTo: box.trailingAnchor, constant: -14),
            box.leadingAnchor.constraint(equalTo: v.leadingAnchor, constant: 16),
            box.trailingAnchor.constraint(equalTo: v.trailingAnchor, constant: -16),
            box.bottomAnchor.constraint(equalTo: v.safeAreaLayoutGuide.bottomAnchor, constant: -12),
        ])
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
            ud.set(currentURL, forKey: Self.kLast)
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
        UIView.animate(withDuration: 0.15, animations: { v.alpha = 0 }, completion: { _ in v.removeFromSuperview() })
    }

    // האתר מעביר את הרשימה מ-settings/splashScreen בכל פתיחה. מורידים מה שחסר, ורק אחרי שהכול כאן מוחקים
    // מה שירד מהרשימה: ירידה שנכשלה באמצע לא משאירה את הטלפון בלי תמונה
    func setList(enabled: Bool, urls: [String], done: @escaping (Bool) -> Void = { _ in }) {
        ud.set(enabled, forKey: Self.kEnabled)
        ud.set(urls, forKey: Self.kUrls)
        ud.set(Date().timeIntervalSince1970, forKey: Self.kAt)
        ud.set(Self.version, forKey: Self.kVer)
        let all = DispatchGroup()
        urls.forEach { all.enter(); download($0) { all.leave() } }
        all.notify(queue: .main) {
            guard urls.allSatisfy({ self.image(for: $0) != nil }) else { done(false); return }
            // רשימה חדשה יותר הגיעה בינתיים? הניקוי שלה, לא של זאת
            if self.list() == urls {
                let keep = Set(urls.map { self.fileURL($0).lastPathComponent })
                for f in (try? FileManager.default.contentsOfDirectory(atPath: self.dir.path)) ?? [] where !keep.contains(f) {
                    try? FileManager.default.removeItem(at: self.dir.appendingPathComponent(f))
                }
            }
            done(true)
        }
    }

    // §1038 – התמונה שמוצגת (או שהוצגה אחרונה) בשביל error.html: אותו מסך גם כשהאתר לא נטען
    func imageData() -> String {
        let last = ud.string(forKey: Self.kLast) ?? Self.latest
        let data = (try? Data(contentsOf: fileURL(last)))
            ?? (image(for: last) ?? image(for: Self.latest))?.jpegData(compressionQuality: 0.9)
        guard let d = data else { return "" }
        return "data:image/jpeg;base64," + d.base64EncodedString()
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
        CAPPluginMethod(name: "image", returnType: CAPPluginReturnPromise),
    ]

    // §1038 – התמונה עצמה, בשביל error.html (בלי קליטה אין מאיפה להוריד אותה)
    @objc func image(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["data": YZSplash.shared.imageData()]) }
    }

    @objc func current(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let s = YZSplash.shared
            call.resolve(["shown": s.isShowing, "url": s.currentURL, "shownAt": s.shownAt])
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
