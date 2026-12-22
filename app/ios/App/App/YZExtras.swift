import Foundation
import UIKit
import StoreKit
import UserNotifications
import Capacitor

// §999 - שלוש תוספות שהאתר לא יכול לעשות לבד: רטט קצר, מספר על האייקון ובקשת דירוג.
// האתר קורא להן דרך app-extras.js, ורק כשב-User-Agent יש YZExtras/1 (capacitor.config.json).
@objc(YZExtrasPlugin)
public class YZExtrasPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "YZExtrasPlugin"
    public let jsName = "YZExtras"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "haptic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "badge", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "review", returnType: CAPPluginReturnPromise)
    ]

    // kind: "ok" = הצליח, כל ערך אחר = נגיעה קלה. מי שכיבה רטט בהגדרות האייפון לא ירגיש דבר.
    @objc func haptic(_ call: CAPPluginCall) {
        let kind = call.getString("kind") ?? "tap"
        DispatchQueue.main.async {
            if kind == "ok" {
                UINotificationFeedbackGenerator().notificationOccurred(.success)
            } else {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
            call.resolve()
        }
    }

    // 0 מוחק את המספר. בלי הרשאת התראות המערכת מתעלמת, ולא מבקשים כאן הרשאה.
    @objc func badge(_ call: CAPPluginCall) {
        let n = max(0, call.getInt("n") ?? 0)
        DispatchQueue.main.async {
            if #available(iOS 16.0, *) {
                UNUserNotificationCenter.current().setBadgeCount(n) { _ in }
            } else {
                UIApplication.shared.applicationIconBadgeNumber = n
            }
            call.resolve()
        }
    }

    // החלון הרשמי של אפל. אפל מחליטה אם להציג אותו בפועל, ואין דרך לדעת אם הופיע.
    // ב-TestFlight הוא לא מופיע אף פעם; בהרצה מ-Xcode הוא מופיע תמיד.
    @objc func review(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            if let scene = scenes.first(where: { $0.activationState == .foregroundActive }) {
                SKStoreReviewController.requestReview(in: scene)
            }
            call.resolve()
        }
    }
}
