// 画面の出し方と確認の窓は bsTimer (https://github.com/gnuyen/bstimer-ios, MIT License, Copyright (c) 2026 gnuyen) をもとにした。
// 許諾文は LICENSE-bsTimer。
import UIKit
import WebKit

/// kyuburu.amanolab.jp を開き、ページに Bluetooth の入口 (bluetooth-shim.js) を足す。
final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private static let host = "kyuburu.amanolab.jp"
    private let startURL = URL(string: "https://kyuburu.amanolab.jp/")!
    private let ground = UIColor(red: 0x1f / 255, green: 0x1f / 255, blue: 0x28 / 255, alpha: 1)

    private var webView: WKWebView!
    private var themeWatch: NSKeyValueObservation?
    private lazy var bridge = BluetoothBridge(allowedHosts: [WebViewController.host])
    private lazy var downloads = DownloadHandler(presenter: { [weak self] in self?.topPresentedController() })

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = ground

        let config = WKWebViewConfiguration()
        // オフラインで開く仕組み (Service Worker) は、Info.plist の WKAppBoundDomains とこの指定がそろったときだけ動く
        config.limitsNavigationsToAppBoundDomains = true
        let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "0"
        config.applicationNameForUserAgent = "Mobile/15E148 KyuburuiOS/\(build)"
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        if let url = Bundle.main.url(forResource: "bluetooth-shim", withExtension: "js"),
           let shim = try? String(contentsOf: url, encoding: .utf8) {
            config.userContentController.addUserScript(
                WKUserScript(source: shim, injectionTime: .atDocumentStart, forMainFrameOnly: true, in: .page))
        } else {
            assertionFailure("bluetooth-shim.js がアプリに入っていない")
        }
        config.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: BluetoothBridge.handlerName)

        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        // 読み込むまでの間に白く光らないようにする
        webView.isOpaque = false
        webView.backgroundColor = ground
        webView.scrollView.backgroundColor = ground
        webView.scrollView.bounces = false
        // 切り欠きと下の線のよけ方は、ページの側 (env(safe-area-inset-*)) で決めている
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        if #available(iOS 16.4, *) { webView.isInspectable = true }

        view.addSubview(webView)
        webView.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])

        // 時計や電池の色を、ページの配色 (theme-color) に合わせる
        themeWatch = webView.observe(\.themeColor, options: [.new]) { [weak self] _, _ in
            DispatchQueue.main.async { self?.setNeedsStatusBarAppearanceUpdate() }
        }

        bridge.webView = webView
        bridge.presenter = { [weak self] in self?.topPresentedController() }
        webView.load(URLRequest(url: startURL))
    }

    override var preferredStatusBarStyle: UIStatusBarStyle {
        var white: CGFloat = 0
        guard let color = webView?.themeColor, color.getWhite(&white, alpha: nil) else { return .lightContent }
        return white > 0.5 ? .darkContent : .lightContent
    }

    private func topPresentedController() -> UIViewController? {
        var current: UIViewController = self
        while let presented = current.presentedViewController, !presented.isBeingDismissed {
            current = presented
        }
        return current
    }

    // MARK: - WKNavigationDelegate

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.allow)
            return
        }
        // 記録の書き出しや画像の保存は、download 付きの blob: リンク
        if navigationAction.shouldPerformDownload {
            decisionHandler(.download)
            return
        }
        let scheme = url.scheme?.lowercased() ?? ""
        if ["about", "blob", "data"].contains(scheme) || url.host == Self.host || navigationAction.targetFrame?.isMainFrame == false {
            decisionHandler(.allow)
            return
        }
        openOutside(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(navigationResponse.canShowMIMEType ? .allow : .download)
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        downloads.attach(download)
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        downloads.attach(download)
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        bridge.reset()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        bridge.reset()
        webView.reload()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        showLoadError(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        showLoadError(error)
    }

    private func showLoadError(_ error: Error) {
        let e = error as NSError
        // 読み込みの取り消しと、保存に切り替わったときの知らせは、失敗ではない
        if e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled { return }
        if e.domain == "WebKitErrorDomain" && e.code == 102 { return }
        guard topPresentedController() == self else { return }
        let alert = UIAlertController(title: "開けませんでした", message: "通信を確かめて、もう一度開いてください。\n\(error.localizedDescription)", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "もう一度開く", style: .default) { [weak self] _ in
            guard let self = self else { return }
            self.webView.load(URLRequest(url: self.startURL))
        })
        present(alert, animated: true)
    }

    /// ほかのサイトとメールは iOS に任せる。それ以外（別のアプリを開く URL など）は開かない。
    private func openOutside(_ url: URL) {
        guard ["https", "http", "mailto"].contains(url.scheme?.lowercased() ?? "") else { return }
        UIApplication.shared.open(url)
    }

    // MARK: - WKUIDelegate

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let reply = DialogReply<Void>(fallback: ()) { _ in completionHandler() }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in reply.send(()) })
        topPresentedController()?.present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let reply = DialogReply(fallback: false, completionHandler)
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "キャンセル", style: .cancel) { _ in reply.send(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in reply.send(true) })
        topPresentedController()?.present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let reply = DialogReply<String?>(fallback: nil, completionHandler)
        let alert = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        alert.addTextField { $0.text = defaultText }
        alert.addAction(UIAlertAction(title: "キャンセル", style: .cancel) { _ in reply.send(nil) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { [weak alert] _ in reply.send(alert?.textFields?.first?.text ?? "") })
        topPresentedController()?.present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        // 新しい窓で開くリンク。自分のサイトなら同じ画面で、ほかは Safari で開く
        if let url = navigationAction.request.url {
            if url.host == Self.host { webView.load(navigationAction.request) } else { openOutside(url) }
        }
        return nil
    }
}
