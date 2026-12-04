import SwiftUI
import WebKit

@main
struct BlockGameApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)
                .background(Color(red: 0.043, green: 0.133, blue: 0.204))
        }
    }
}

/// Spielstand dauerhaft in der App sichern (UserDefaults).
/// Der localStorage einer per file:// geladenen Seite ist in WKWebView nicht zuverlässig
/// dauerhaft, deshalb schickt das Spiel jede Änderung hierher und bekommt sie beim Start zurück.
final class SaveStore: NSObject, WKScriptMessageHandler {
    static let prefix = "sbg."
    private let defaults = UserDefaults.standard

    /// Alle gesicherten Werte als JavaScript, das vor dem Spiel läuft (window.SBG_SAVED).
    func bootScript() -> WKUserScript {
        var saved: [String: String] = [:]
        for (key, value) in defaults.dictionaryRepresentation() where key.hasPrefix(Self.prefix) {
            if let text = value as? String { saved[String(key.dropFirst(Self.prefix.count))] = text }
        }
        let json = (try? JSONSerialization.data(withJSONObject: saved)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        let source = "window.SBG_SAVED = \(json);"
        return WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let key = body["key"] as? String, key.hasPrefix("sbg_"),
              let value = body["value"] as? String else { return }
        defaults.set(value, forKey: Self.prefix + key)
    }
}

struct GameView: UIViewRepresentable {
    func makeCoordinator() -> SaveStore { SaveStore() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()
        config.userContentController.addUserScript(context.coordinator.bootScript())
        config.userContentController.add(context.coordinator, name: "sbgSave")

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.043, green: 0.133, blue: 0.204, alpha: 1)
        web.scrollView.backgroundColor = web.backgroundColor
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false

        if let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") {
            web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        }
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
