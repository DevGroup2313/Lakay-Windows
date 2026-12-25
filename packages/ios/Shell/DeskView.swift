/* EMPORIUM  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
   NO LICENCE IS GRANTED. See LICENCE.txt.
   Emporium's iPhone and iPad shell: taken unchanged in its working from Ingenium 6.0's
   shell (source/shells/ios), filled by GitHub's build (.github/workflows/ios.yml) with
   Emporium's page, instead of by Fabrica on a device. */

import UIKit
import UIKit.UIGestureRecognizerSubclass   // Build 34: LakayUseNotice, below, follows touches without taking them
import WebKit

/* INGENIUM 6.0 · the app's page, served from the app's own bundle (www/) at a
   fixed app scheme (ShellSchemeHandler.swift): a stable origin whose storage
   persists on the device, no network, no browser, ever. Which page, and which of
   the family's bridge names it is given, come from www/shell.json, which Fabrica
   writes for each app (The Forge's own shell, the-forge-ios DeskView.swift, named
   its page and gave every bridge; Ingenium's page would take a desktop's bridge
   for a desktop, so each app gets only the names it looks for).

   What the page needs from its window, as Inkwell's and Ingenium's iPhone and
   iPad apps give it:
   - alert, confirm and prompt (a web view on iOS shows none of them unless the
     app does, and confirm() would always answer "Cancel");
   - links to other sites open in Lakay's own browser view, over the app (Build 28; Safari
     only when that view cannot be made), never inside the app's own page;
   - saving a file opens the share sheet (Save to Files, AirDrop, Print);
   - the microphone for the app's own page only;
   - if iOS ends the page's process to free memory, the page comes back;
   - the strip behind the status bar takes the page's own colour;
   - 9s58: its own menu's Paste and Copy reach the clipboard (ShellClipboard);
   - Build 31: Clavis, the family's search engine, opens over Lakay in a view of its own, with a store of its
     own for each person at the till (ClavisSchemeHandler.swift), and closes when Lakay locks. */

final class DeskViewController: UIViewController, WKNavigationDelegate, WKUIDelegate,
                                WKScriptMessageHandler, WKDownloadDelegate {

    static let appScheme = "carpe-app"

    /// www/shell.json: {"page": "the_app.html", "bridges": ["CarpeNative", "pywebview", ...]}
    static let config: [String: Any] = {
        guard let root = ShellSchemeHandler.www,
              let data = try? Data(contentsOf: root.appendingPathComponent("shell.json")),
              let o = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return [:] }
        return o
    }()
    static let page: String = {
        let p = (config["page"] as? String) ?? "index.html"
        return p.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? "index.html"
    }()
    static let entryURL = URL(string: "carpe-app://desk/" + page)!
    static let bridgeNames: [String] = {
        let all = (config["bridges"] as? [String]) ?? ["CarpeNative"]
        return all.filter { $0.range(of: "^[A-Za-z_][A-Za-z0-9_]*$", options: .regularExpression) != nil }
    }()

    /// started by the cloud build with -shell_pagetest: the page reports back once
    static let pageTest = ProcessInfo.processInfo.arguments.contains("-shell_pagetest")

    private var webView: WKWebView!
    private let topFill = UIView()
    private var lightTop = true
    private var pageTestSent = false
    private var downloadTargets: [ObjectIdentifier: URL] = [:]
    /* Ingenium 6.0: saves wait their turn. iOS shows one share sheet at a time and drops a second asked for
       while the first is open, so five files saved at once lost four; now each opens when the one before closes. */
    private var saveQueue: [(Data?, URL?, String)] = []
    private var saveShowing = false
    /* Build 28: what the page last told the browser view: its look and its language */
    private var pageNight: Bool? = nil
    private var pageLang = "en"
    /* Build 31: Clavis's view, kept while the same person is at the till, so Clavis is as they left it; who they are
       (the fingerprint Lakay's page names them by); and where Clavis's links open (its own Display: Lakay's view or Safari) */
    private var clavisView: LakayBrowserViewController? = nil
    private var clavisWho = ""
    private var clavisPagesInside = true
    /* Build 34: when Lakay's page was last told of a hand on a view over it (viewUsed), by the device's own running clock */
    private var useTold: TimeInterval? = nil

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(ShellSchemeHandler(), forURLScheme: DeskViewController.appScheme)
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        let scripts = config.userContentController
        scripts.add(self, name: "pySaveFile")
        scripts.add(self, name: "shellEdge")
        scripts.add(self, name: "shellLog")
        scripts.add(self, name: "lakayBrowse")   // Build 28: a site opens in Lakay's own browser view
        scripts.add(self, name: "lakayViews")    // Build 31: the views over Lakay close when it locks, and turn with its look
        if ClavisSchemeHandler.carried {
            scripts.add(self, name: "lakayClavis")   // Build 31: Clavis opens in a view of its own over Lakay
        }
        // 9s58: the clipboard for the page's own menu, with a reply (ShellClipboard, below)
        scripts.addScriptMessageHandler(ShellClipboard(), contentWorld: .page, name: "shellClipboard")
        scripts.addUserScript(WKUserScript(source: DeskViewController.bridge,
                                           injectionTime: .atDocumentStart, forMainFrameOnly: false))
        scripts.addUserScript(WKUserScript(source: DeskViewController.edgeScript,
                                           injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        if DeskViewController.pageTest {
            scripts.addUserScript(WKUserScript(source: DeskViewController.errorCatcher,
                                               injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }

        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.isOpaque = false
        webView.allowsBackForwardNavigationGestures = false
        webView.allowsLinkPreview = true
        webView.scrollView.contentInsetAdjustmentBehavior = .always
        webView.translatesAutoresizingMaskIntoConstraints = false
        if #available(iOS 16.4, *) {
            webView.isInspectable = true   // Safari's Develop menu on a Mac can inspect the page
        }

        let root = UIView()
        root.backgroundColor = .systemBackground
        webView.backgroundColor = .systemBackground
        topFill.backgroundColor = .systemBackground
        topFill.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(topFill)
        root.addSubview(webView)
        let guide = root.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            topFill.topAnchor.constraint(equalTo: root.topAnchor),
            topFill.bottomAnchor.constraint(equalTo: guide.topAnchor),
            topFill.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            topFill.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            // as before: under the status bar, and down to the very bottom edge
            // (the page keeps its own keys clear of the home indicator)
            webView.topAnchor.constraint(equalTo: guide.topAnchor),
            webView.bottomAnchor.constraint(equalTo: root.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: guide.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: guide.trailingAnchor),
        ])
        view = root
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        webView.load(URLRequest(url: DeskViewController.entryURL))
    }

    override var preferredStatusBarStyle: UIStatusBarStyle {
        return lightTop ? .darkContent : .lightContent
    }

    /* --------------------------------------------- what the page is given */

    /* the shell surfaces the app already knows to look for, as shell.json names them:
       window.ShellNative.saveFile(name, mime, b64)     - always (the shell's own name)
       window.CarpeNative.saveFile(name, mime, b64)     - the family bridge name
       window.IngeniumNative.saveFile(name, mime, b64)  - Ingenium's (saving only: no engine here)
       window.InkwellNative.saveFile(name, mime, b64)   - Inkwell's
       window.pywebview.api.save_file(name, mime, b64)  - the Mac/Windows bridge's signature (The Forge, Carpe Diem)
       Each hands the bytes to the share sheet, so Save-a-copy lands in Files. */
    static var bridge: String {
        var lines = ["window.ShellNative = { saveFile: send };"]
        for n in bridgeNames where n != "ShellNative" {
            if n == "pywebview" {
                lines.append("window.pywebview = window.pywebview || {}; window.pywebview.api = window.pywebview.api || {}; window.pywebview.api.save_file = send;")
            } else {
                lines.append("window.\(n) = window.\(n) || {}; window.\(n).saveFile = send;")
            }
        }
        return """
        (function () {
          var send = function (name, mime, b64) {
            try {
              window.webkit.messageHandlers.pySaveFile.postMessage({ name: name, mime: mime, b64: b64 });
              return true;
            } catch (e) { return false; }
          };
          \(lines.joined(separator: "\n      "))
        })();
        """
    }

    /// the page's background colour, now and whenever its theme changes
    static let edgeScript = """
    (function () {
      if (window.__shellEdge) return; window.__shellEdge = 1;
      var last = '', t = 0;
      function colour() {
        var els = [document.body, document.documentElement];
        for (var i = 0; i < els.length; i++) {
          var e = els[i]; if (!e) continue;
          var m = /rgba?\\(([^)]+)\\)/.exec(getComputedStyle(e).backgroundColor || '');
          if (!m) continue;
          var p = m[1].split(',').map(parseFloat);
          if (p.length > 3 && p[3] < 0.5) continue;
          return 'rgb(' + Math.round(p[0]) + ',' + Math.round(p[1]) + ',' + Math.round(p[2]) + ')';
        }
        return '';
      }
      function send() {
        var c = colour(); if (!c || c === last) return; last = c;
        try { window.webkit.messageHandlers.shellEdge.postMessage(c); } catch (e) {}
      }
      // at most one look per change, then again as any colour transition ends
      // (a page that rewrites its style attribute often must not keep postponing it)
      function soon() {
        if (t) return;
        t = setTimeout(function () { t = 0; send(); setTimeout(send, 600); setTimeout(send, 1500); }, 120);
      }
      try {
        var mo = new MutationObserver(soon);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
      } catch (e) {}
      send(); setTimeout(send, 1500);
    })();
    """

    /// only in the cloud build's check: the page's own errors are counted
    static let errorCatcher = """
    window.__shellErrors = [];
    window.addEventListener('error', function (e) {
      try { if (e && e.message) window.__shellErrors.push(String(e.message) + ' (line ' + (e.lineno || 0) + ')'); } catch (_) {}
    });
    window.addEventListener('unhandledrejection', function (e) {
      try { window.__shellErrors.push('promise: ' + String(e && e.reason && (e.reason.message || e.reason))); } catch (_) {}
    });
    """

    /// only in the cloud build's check: what the page looks like six seconds in.
    /// 9s58: then, after that report, the clipboard bridge once: a line written
    /// and read back (SHELL_PAGETEST CLIP ...), shown with what the app said.
    static let pageTestJS = """
    (function () { setTimeout(function () {
      var b = document.body, errs = window.__shellErrors || [];
      var hs = window.webkit && window.webkit.messageHandlers;
      var r = { title: document.title, text: ((b && b.innerText) || '').length, errors: errs.length, first: errs.slice(0, 3),
        bridge: !!(window.ShellNative && window.ShellNative.saveFile),
        clipHandler: !!(hs && hs.shellClipboard),
        storage: (function () { try { localStorage.setItem('__shell_check', '1'); var ok = localStorage.getItem('__shell_check') === '1';
          localStorage.removeItem('__shell_check'); return ok; } catch (e) { return false; } })() };
      var log = function (line) { try { window.webkit.messageHandlers.shellLog.postMessage(line); } catch (e) {} };
      log('SHELL_PAGETEST PAGE ' + JSON.stringify(r));
      try {
        var word = 'clip check 9s58';
        hs.shellClipboard.postMessage({ op: 'write', text: word, html: '<b>' + word + '</b>' }).then(function (ok) {
          return hs.shellClipboard.postMessage({ op: 'read' }).then(function (v) {
            var good = ok === true && v && v.text === word && String(v.html || '').indexOf(word) >= 0;
            log('SHELL_PAGETEST CLIP ' + (good ? 'ok: written and read back, text and html' :
              'unexpected ' + JSON.stringify({ wrote: ok, read: v }).slice(0, 200)));
          });
        }).catch(function (e) { log('SHELL_PAGETEST CLIP refused: ' + String((e && e.message) || e)); });
      } catch (e) { log('SHELL_PAGETEST CLIP missing: ' + String((e && e.message) || e)); }
    }, 6000); })();
    """

    /* --------------------------------------------- what the page may call */

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.name {
        case "pySaveFile":
            guard let body = message.body as? [String: Any],
                  let b64 = body["b64"] as? String,
                  let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters) else { return }
            let name = (body["name"] as? String) ?? "download"
            saveQueue.append((data, nil, name))
            nextSave()
        case "shellEdge":
            if let css = message.body as? String { applyEdge(css) }
        case "shellLog":
            if let text = message.body as? String { print(text) }
        case "lakayBrowse":
            // 32-browser.js sends JSON text: {url, night, lang, private}; only the app's own page is heard
            guard message.frameInfo.securityOrigin.protocol == DeskViewController.appScheme else { return }
            var body = message.body as? [String: Any]
            if body == nil, let text = message.body as? String, let data = text.data(using: .utf8) {
                body = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
            }
            guard let o = body else { return }
            if let night = o["night"] as? Bool { pageNight = night }
            if let lang = o["lang"] as? String, ["en", "fr", "ht", "es", "pt", "it", "nl", "de"].contains(lang) { pageLang = lang }
            if let text = o["url"] as? String, let url = URL(string: text),
               let scheme = url.scheme?.lowercased(), ["http", "https"].contains(scheme) {
                openPage(url, priv: (o["private"] as? Bool) ?? false)
            }
        case "lakayClavis", "lakayViews":
            // Build 31: 32-browser.js sends JSON text: {close} when Lakay locks or another person comes and {look} as
            // Lakay turns Day or Night (lakayViews, whether or not Clavis is offered here), and {q, night, lang, who} to
            // open Clavis (lakayClavis, offered only where ClavisSchemeHandler.carried); only the app's own page is heard
            guard message.frameInfo.securityOrigin.protocol == DeskViewController.appScheme,
                  message.frameInfo.isMainFrame else { return }
            var body = message.body as? [String: Any]
            if body == nil, let text = message.body as? String, let data = text.data(using: .utf8) {
                body = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
            }
            guard let o = body else { return }
            if (o["close"] as? Bool) == true {
                closeViews()
                return
            }
            if let look = o["look"] as? String, look == "day" || look == "night" {
                lookChanged(night: look == "night")
                return
            }
            guard message.name == "lakayClavis", ClavisSchemeHandler.carried else { return }
            if let night = o["night"] as? Bool { pageNight = night }
            if let lang = o["lang"] as? String, ["en", "fr", "ht", "es", "pt", "it", "nl", "de"].contains(lang) { pageLang = lang }
            if let who = o["who"] as? String {
                openClavis((o["q"] as? String) ?? "", who: who)
            }
        default:
            break
        }
    }

    /* ------------------------------------------------- Clavis (Build 31) */

    /// Clavis opens over Lakay in its own view, in the store of the person at the till, with the words searched, if any.
    /// The view is kept while the same person is there (another person, or another language, gets a new one).
    private func openClavis(_ q: String, who: String) {
        guard ClavisSchemeHandler.fingerprint(who), let target = ClavisSchemeHandler.address(search: q) else { return }
        let night = pageNight ?? !lightTop
        if who != clavisWho || clavisView?.lang != pageLang { forgetClavis() }
        if let view = clavisView {
            // with no words, Clavis shows as it was left, as the program's tab does
            if q.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { view.turn(night: night) } else { view.load(target, night: night) }
            if view.presentingViewController == nil { topController().present(view, animated: true) }
            return
        }
        let view = LakayBrowserViewController(clavis: target, who: who, lang: pageLang, night: night, desk: self)
        view.modalPresentationStyle = .fullScreen
        clavisView = view
        clavisWho = who
        topController().present(view, animated: true)
    }

    /// what Clavis's page asked through its bridge (LakayBrowserViewController.clavisBridge)
    func clavisAsked(_ o: [String: Any]) {
        if let mode = o["pages"] as? String {
            clavisPagesInside = mode != "outside"
            return
        }
        if (o["save"] as? Bool) == true {
            guard let b64 = o["b64"] as? String,
                  let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters) else { return }
            let name = (o["name"] as? String) ?? "clavis"
            saveQueue.append((data, nil, name.isEmpty ? "clavis" : name))
            nextSave()
            return
        }
        if let text = o["outside"] as? String, let url = URL(string: text),
           let scheme = url.scheme?.lowercased(), ["http", "https"].contains(scheme) {
            UIApplication.shared.open(url)
            return
        }
        guard let text = o["browse"] as? String, let url = URL(string: text),
              let scheme = url.scheme?.lowercased(), ["http", "https"].contains(scheme) else { return }
        let priv = (o["private"] as? Bool) ?? false
        if !clavisPagesInside {
            UIApplication.shared.open(url)
            return
        }
        // the site goes to Lakay's page first, as one opened from Lakay's own browser (E.web.fromClavis): kept in the
        // person's history unless it is private, then opened over Clavis. If the page cannot take it, it opens here.
        let call = "(function(){try{var w=window.Emporium&&Emporium.web;return w&&w.fromClavis?String(w.fromClavis("
            + DeskViewController.js(url.absoluteString) + "," + (priv ? "true" : "false") + ")):'';}catch(e){return '';}})()"
        webView.evaluateJavaScript(call) { [weak self] result, error in
            let said = (error == nil ? result as? String : nil) ?? ""
            if said == "opened" || said == "refused" { return }
            self?.openPage(url, priv: priv)
        }
    }

    /// Lakay locked, or another person came to the till, or Lakay's page started again: every view over Lakay
    /// closes (the sites' and Clavis's), and Clavis's view is forgotten
    private func closeViews() {
        var shown: UIViewController? = presentedViewController
        while let v = shown, !(v is LakayBrowserViewController) { shown = v.presentedViewController }
        if let v = shown, let below = v.presentingViewController { below.dismiss(animated: false) }
        forgetClavis()
    }

    private func forgetClavis() {
        if let view = clavisView {
            if let below = view.presentingViewController, !view.isBeingDismissed { below.dismiss(animated: false) }
            view.forget()
        }
        clavisView = nil
        clavisWho = ""
    }

    /// Lakay's page turned Day or Night (Auto at dusk and dawn included): the views over it turn with it at once
    private func lookChanged(night: Bool) {
        pageNight = night
        var shown: UIViewController? = presentedViewController
        while let v = shown {
            (v as? LakayBrowserViewController)?.turn(night: night)
            shown = v.presentedViewController
        }
        clavisView?.turn(night: night)
    }

    /// Build 34, her answer (24 December 2026), "Count touches in views": a hand on a view over Lakay (a site's or Clavis's,
    /// LakayUseNotice) is use, as a touch on Lakay's own page is, so Lakay does not lock itself while a person reads there.
    /// Lakay's page is told at most once every five seconds; its hook (Emporium.web.touched, 32-browser.js) only puts the
    /// idle lock off, and never opens a locked store.
    func viewUsed() {
        let now = ProcessInfo.processInfo.systemUptime
        if let told = useTold, now - told < 5 { return }
        useTold = now
        webView.evaluateJavaScript("(function(){try{var w=window.Emporium&&Emporium.web;if(w&&w.touched)w.touched();}catch(e){}})()",
                                   completionHandler: nil)
    }

    /// a string as JavaScript writes it, quotes included
    static func js(_ s: String) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: [s], options: []),
              let text = String(data: data, encoding: .utf8), text.count >= 2 else { return "''" }
        return String(text.dropFirst().dropLast())
    }

    private func nextSave() {
        if saveShowing || saveQueue.isEmpty { return }
        saveShowing = true
        let item = saveQueue.removeFirst()
        let done: () -> Void = { [weak self] in
            DispatchQueue.main.async { self?.saveShowing = false; self?.nextSave() }
        }
        if let data = item.0 {
            SaveSheet.present(data: data, name: item.2, from: topController(), done: done)
        } else if let file = item.1 {
            SaveSheet.present(file: file, from: topController(), done: done)
        } else {
            done()
        }
    }

    /// "rgb(r,g,b)" from the page -> a colour; nil if it is not one
    static func colour(_ css: String) -> UIColor? {
        let nums = css.split(whereSeparator: { !"0123456789.".contains($0) }).compactMap { Double($0) }
        guard css.hasPrefix("rgb"), nums.count >= 3 else { return nil }
        return UIColor(red: CGFloat(nums[0]) / 255, green: CGFloat(nums[1]) / 255,
                       blue: CGFloat(nums[2]) / 255, alpha: 1)
    }

    private func applyEdge(_ css: String) {
        guard let c = DeskViewController.colour(css) else { return }
        topFill.backgroundColor = c
        view.backgroundColor = c
        webView.backgroundColor = c
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        c.getRed(&r, green: &g, blue: &b, alpha: &a)
        let light = 0.299 * r + 0.587 * g + 0.114 * b > 0.6
        if light != lightTop {
            lightTop = light
            setNeedsStatusBarAppearanceUpdate()
        }
    }

    private func topController() -> UIViewController {
        var top: UIViewController = self
        while let next = top.presentedViewController { top = next }
        return top
    }

    private func showMessage(_ text: String) {
        let alert = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        topController().present(alert, animated: true)
    }

    /* ------------------------------------------------ links and downloads */

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if navigationAction.shouldPerformDownload {
            decisionHandler(.download)
            return
        }
        guard let url = navigationAction.request.url, let scheme = url.scheme?.lowercased() else {
            decisionHandler(.allow)
            return
        }
        let mainFrame = navigationAction.targetFrame?.isMainFrame ?? true
        if mainFrame && ["http", "https"].contains(scheme) {
            openPage(url, priv: false)   // Build 28: other sites open in Lakay's own browser view, never in the app's page
            decisionHandler(.cancel)
            return
        }
        if mainFrame && ["mailto", "tel"].contains(scheme) {
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(navigationResponse.canShowMIMEType ? .allow : .download)
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let file = SaveSheet.temporaryFile(named: suggestedFilename)
        downloadTargets[ObjectIdentifier(download)] = file
        completionHandler(file)
    }

    func downloadDidFinish(_ download: WKDownload) {
        if let file = downloadTargets.removeValue(forKey: ObjectIdentifier(download)) {
            saveQueue.append((nil, file, file.lastPathComponent))
            nextSave()
        }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloadTargets.removeValue(forKey: ObjectIdentifier(download))
        showMessage("The file could not be saved: \(error.localizedDescription)")
    }

    /// A link that asks for a new window opens in Lakay's own browser view (Build 28).
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url, let scheme = url.scheme?.lowercased(), ["http", "https"].contains(scheme) {
            openPage(url, priv: false)
        }
        return nil
    }

    /// Build 28: a site opens over Lakay in its own browser view, one at a time; the view takes the page's look
    /// (as the page last said, else the colour of its edge) and its language. A private page is kept in a store
    /// of its own that is forgotten when the view closes. An open view takes the next page of the same kind.
    private func openPage(_ url: URL, priv: Bool) {
        let night = pageNight ?? !lightTop
        // Build 31: Clavis's own view is never given a site: the site opens in a view over it
        if let open = topController() as? LakayBrowserViewController, !open.isClavis, open.isPrivate == priv {
            open.load(url, night: night)
            return
        }
        let browser = LakayBrowserViewController(url: url, lang: pageLang, night: night, priv: priv)
        browser.desk = self   // Build 34: a hand on the site's view reaches Lakay's idle lock (viewUsed)
        browser.modalPresentationStyle = .fullScreen
        if let open = topController() as? LakayBrowserViewController, !open.isClavis {
            // a private page never opens in an ordinary view, nor an ordinary page in a private one
            open.dismiss(animated: false) { [weak self] in self?.topController().present(browser, animated: true) }
            return
        }
        topController().present(browser, animated: true)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if DeskViewController.pageTest && !pageTestSent {
            pageTestSent = true
            webView.evaluateJavaScript(DeskViewController.pageTestJS, completionHandler: nil)
        }
    }

    /// If iOS ends the page's process to free memory, load the page again
    /// rather than leave a blank window. Your work is safe in storage.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        closeViews()   // Build 31: Lakay starts again locked, so nothing of the last person stays open over it
        webView.load(URLRequest(url: DeskViewController.entryURL))
    }

    /* ---------------------------------------------------------- microphone */

    /// Dictation and recordings: granted to the app's own page only. iOS itself
    /// then asks once, with the text in NSMicrophoneUsageDescription.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        let own = origin.protocol == DeskViewController.appScheme
        decisionHandler(own && type == .microphone ? .grant : .deny)
    }

    /* ------------------------------------- alert, confirm and prompt dialogs */

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        topController().present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        topController().present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
                 defaultText: String?, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping (String?) -> Void) {
        let alert = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        alert.addTextField { field in field.text = defaultText }
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in
            completionHandler(alert.textFields?.first?.text)
        })
        topController().present(alert, animated: true)
    }
}

/* ------------------------------------------------- Lakay's own browser view */

/* Build 28, her words (17 December 2026): "give Lakay its own web browser matching that of Clavis, Ingenium
   and Phaistos with full and exact parity but customised and personalised for the Lakay app and its logo,
   identity and functions". On iPhone and iPad a site opens here, over Lakay, as Clavis's pages do in Clavis's
   own browser (Clavis build 139, iphone-ipad/Clavis/DeskView.swift, BrowserViewController): Lakay's toolbar
   (Done, back, forward, reload, the site's title, Share, Safari), a fine periwinkle line that fills as the site
   loads, and the web view with the swipe back and forward. Lakay's dress: by Day a white slab on pearl, by Night
   the indigo of the house; sharp keys that rise under the hand and press in; the periwinkle woven along the
   strip's foot; never green. The look is the one Lakay's page is in, not the device's.
   The site is given nothing of Lakay: its own web view, no bridge, no files, no clipboard, no books.
   A private page keeps its cookies and storage in a store of its own, forgotten when the view closes.
   Links stay here; mail and telephone go to their own apps.
   Build 31: Clavis's own view is this view too, in its Clavis mode (init(clavis:)): Clavis's page, its bridge and
   its clipboard, at its own address; the sites it opens come in a view of their own over it. */
final class LakayBrowserViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {

    private let start: URL
    let lang: String
    private var night: Bool
    let isPrivate: Bool
    /* Build 31: Clavis's own view (DeskViewController.openClavis): Clavis's page from the app's bundle, in the person's own
       store, with a bridge of its own (clavisBridge) and the clipboard for Clavis's own menus; its strip has Done, back,
       forward, reload and the title (no Share or Safari: Clavis is the app's own page, not a site). */
    let isClavis: Bool
    private let who: String
    private var forgotten = false
    weak var desk: DeskViewController?
    private var webView: WKWebView!
    private let titleLabel = UILabel()
    private let lock = UIImageView()
    private let progress = UIProgressView(progressViewStyle: .bar)
    private var backButton: LakayKey!
    private var forwardButton: LakayKey!
    private var shareButton: LakayKey!
    private var watching: [NSKeyValueObservation] = []

    /* Lakay's own colours (src/css/lakay.css and room-web.css): pearl and periwinkle by Day, indigo by Night */
    private static func rgb(_ r: Int, _ g: Int, _ b: Int, _ a: CGFloat = 1) -> UIColor {
        return UIColor(red: CGFloat(r) / 255, green: CGFloat(g) / 255, blue: CGFloat(b) / 255, alpha: a)
    }
    private static func pair(_ day: UIColor, _ night: UIColor) -> UIColor {
        return UIColor { $0.userInterfaceStyle == .dark ? night : day }
    }
    static let pearl = pair(rgb(0xf5, 0xf4, 0xf8), rgb(0x12, 0x12, 0x1c))     // the page under the site
    static let slab = pair(rgb(0xff, 0xff, 0xff), rgb(0x1f, 0x1f, 0x2d))      // the strip
    static let keyFace = pair(rgb(0xff, 0xff, 0xff), rgb(0x2c, 0x2b, 0x45))   // a key
    static let ink = pair(rgb(0x21, 0x1f, 0x33), rgb(0xef, 0xee, 0xf7))       // the title
    static let periwinkle = pair(rgb(0x4d, 0x54, 0xb8), rgb(0xb0, 0xb5, 0xf5)) // the keys' marks
    static let fill = pair(rgb(0x5f, 0x67, 0xcc), rgb(0x6a, 0x72, 0xd4))      // the line that fills
    static let rule = pair(rgb(0x21, 0x1f, 0x33, 0.10), rgb(0xd6, 0xd5, 0xf0, 0.11))
    static let woven = pair(rgb(0x4d, 0x54, 0xb8, 0.26), rgb(0xb0, 0xb5, 0xf5, 0.22))
    static let privInk = pair(rgb(0x34, 0x3a, 0x8c), rgb(0xb9, 0xbd, 0xf6))   // a private page's mark

    init(url: URL, lang: String, night: Bool, priv: Bool) {
        self.start = url
        self.lang = lang
        self.night = night
        self.isPrivate = priv
        self.isClavis = false
        self.who = ""
        super.init(nibName: nil, bundle: nil)
        overrideUserInterfaceStyle = night ? .dark : .light
    }

    /// Build 31: Clavis's own view (ClavisSchemeHandler.address), in the store of the person at the till
    init(clavis url: URL, who: String, lang: String, night: Bool, desk: DeskViewController) {
        self.start = url
        self.lang = lang
        self.night = night
        self.isPrivate = false
        self.isClavis = true
        self.who = who
        self.desk = desk
        super.init(nibName: nil, bundle: nil)
        overrideUserInterfaceStyle = night ? .dark : .light
    }

    required init?(coder: NSCoder) { fatalError("not used") }

    /* Build 31: what Clavis's page is given in its own view, frozen so nothing can change it, and only on Clavis's own address
       (as Lakay's program for Windows and the Mac lends Clavis's tab): its links open over it in Lakay's browser view, private
       ones in a private view; with its Display set to open pages in the device's browser, in Safari; a file it saves goes to
       the share sheet. Clavis takes Lakay's Day or Night from the view's own look.
       Build 38, at the owner's word of 24 December 2026 ("I want them fully present inside of the Clavis app and all of its pages
       and browsers as long as there is no conflict"): Clavis keeps its own side keys here. Its view covers the whole of Lakay, so
       no side key of Lakay's stands beside it, and nothing here puts Clavis's out of view (Build 37 had, and left the screen with
       none). Only Lakay's program for Windows and the Mac, where Lakay's own side keys stand over Clavis's tab, sets them aside. */
    static let clavisBridge = """
    (function () {
      try {
        if (window.CarpeNative || location.protocol !== "carpe-app:" || location.host !== "clavis" || location.pathname !== "/clavis.html") return;
        var ask = function (o) { try { window.webkit.messageHandlers.clavisAsk.postMessage(o); return true; } catch (e) { return false; } };
        var web = function (u) { u = String(u || ""); return /^https?:\\/\\//i.test(u) ? u : ""; };
        var lend = Object.freeze({
          saveFile: function (name, mime, b64) { return ask({ save: true, name: String(name || "clavis"), mime: String(mime || ""), b64: String(b64 || "") }); },
          browse: function (u, lang, priv) { u = web(u); return !!u && ask({ browse: u, "private": priv === true }); },
          browsePrivate: function (u) { u = web(u); return !!u && ask({ browse: u, "private": true }); },
          canPrivate: function () { return true; },
          openUrl: function (u) { u = web(u); if (u) ask({ outside: u }); },
          pages: function (mode) { ask({ pages: mode === "outside" ? "outside" : "clavis" }); }
        });
        Object.defineProperty(window, "CarpeNative", { value: lend, configurable: false, enumerable: false, writable: false });
      } catch (e) {}
    })();
    """

    override var preferredStatusBarStyle: UIStatusBarStyle {
        return night ? .lightContent : .darkContent
    }

    /// Build 41: the words of this view's own keys in Lakay's eight languages (the five newer ones as Ingenium has them, where it has them)
    private func words(_ en: String, _ fr: String, _ ht: String, _ es: String, _ pt: String, _ it: String, _ nl: String, _ de: String) -> String {
        switch lang {
        case "fr": return fr
        case "ht": return ht
        case "es": return es
        case "pt": return pt
        case "it": return it
        case "nl": return nl
        case "de": return de
        default: return en
        }
    }

    /// the next page, in the look Lakay's page is in now
    func load(_ url: URL, night: Bool) {
        if webView == nil { loadViewIfNeeded() }
        turn(night: night)
        webView.load(URLRequest(url: url))
    }

    /// Build 31: Lakay's page turned Day or Night: this view turns with it at once (Clavis's page with it)
    func turn(night: Bool) {
        if night == self.night { return }
        self.night = night
        overrideUserInterfaceStyle = night ? .dark : .light
        setNeedsStatusBarAppearanceUpdate()
    }

    /// Build 31: Clavis's view is forgotten (Lakay locked, or another person came): its page stops and lets go of its bridge
    func forget() {
        forgotten = true
        guard let web = webView else { return }
        web.stopLoading()
        web.configuration.userContentController.removeAllScriptMessageHandlers()
        web.configuration.userContentController.removeAllUserScripts()
        web.loadHTMLString("", baseURL: nil)
    }

    /// the name an alert from the page is shown under
    private var askedBy: String? {
        return isClavis ? "Clavis" : webView.url?.host
    }

    private func key(_ symbol: String, _ label: String, _ action: Selector) -> LakayKey {
        let b = LakayKey(type: .custom)
        let config = UIImage.SymbolConfiguration(pointSize: 16, weight: .semibold)
        b.setImage(UIImage(systemName: symbol, withConfiguration: config), for: .normal)
        b.accessibilityLabel = label
        b.addTarget(self, action: action, for: .touchUpInside)
        b.translatesAutoresizingMaskIntoConstraints = false
        b.widthAnchor.constraint(equalToConstant: 40).isActive = true
        b.heightAnchor.constraint(equalToConstant: 36).isActive = true
        return b
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = LakayBrowserViewController.slab

        let config = WKWebViewConfiguration()
        config.websiteDataStore = isPrivate ? .nonPersistent() : .default()
        config.allowsInlineMediaPlayback = true
        if isClavis {
            // Build 31: Clavis's page in the person's own store, its bridge (on its own address only), its asks, and the
            // clipboard for Clavis's own menus (answered on Clavis's own address only); a site's view is given none of these
            if #available(iOS 17.0, *) {
                config.websiteDataStore = WKWebsiteDataStore(forIdentifier: ClavisSchemeHandler.storeID(for: who))
            } else {
                config.websiteDataStore = .nonPersistent()   // not reached: Clavis is offered from iOS 17 (ClavisSchemeHandler.carried)
            }
            config.setURLSchemeHandler(ClavisSchemeHandler(), forURLScheme: ClavisSchemeHandler.scheme)
            let scripts = config.userContentController
            scripts.add(LakayWeakAsk(self), name: "clavisAsk")
            let clipboard = ShellClipboard()
            clipboard.scheme = ClavisSchemeHandler.scheme
            clipboard.host = ClavisSchemeHandler.host
            scripts.addScriptMessageHandler(clipboard, contentWorld: .page, name: "shellClipboard")
            scripts.addUserScript(WKUserScript(source: LakayBrowserViewController.clavisBridge,
                                               injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.isOpaque = false
        webView.backgroundColor = LakayBrowserViewController.pearl
        // the owner's rule for every app in the family: no scroll bar is ever drawn; everything still scrolls
        webView.scrollView.showsVerticalScrollIndicator = false
        webView.scrollView.showsHorizontalScrollIndicator = false
        webView.translatesAutoresizingMaskIntoConstraints = false

        let done = key("xmark", words("Done", "Terminé", "Fini", "Hecho", "Concluído", "Fatto", "Klaar", "Fertig"), #selector(closeTapped))
        backButton = key("chevron.left", words("Back", "Retour", "Retou", "Atrás", "Voltar", "Indietro", "Terug", "Zurück"), #selector(backTapped))
        forwardButton = key("chevron.right", words("Forward", "Avancer", "Avanse", "Adelante", "Avançar", "Avanti", "Vooruit", "Vorwärts"), #selector(forwardTapped))
        let reload = key("arrow.clockwise", words("Reload", "Actualiser", "Rechaje", "Volver a cargar", "Recarregar", "Ricarica", "Opnieuw laden", "Neu laden"), #selector(reloadTapped))
        shareButton = key("square.and.arrow.up", words("Share", "Partager", "Pataje", "Compartir", "Compartilhar", "Condividi", "Delen", "Teilen"), #selector(shareTapped))
        let safari = key("safari", words("Open in Safari", "Ouvrir dans Safari", "Louvri l nan Safari", "Abrir en Safari", "Abrir no Safari", "Apri in Safari", "Openen in Safari", "In Safari öffnen"), #selector(safariTapped))

        titleLabel.font = UIFont(name: "IowanOldStyle-Roman", size: 16) ?? UIFont(name: "Georgia", size: 16) ?? UIFont.systemFont(ofSize: 16)
        titleLabel.textColor = LakayBrowserViewController.ink
        titleLabel.textAlignment = .center
        titleLabel.lineBreakMode = .byTruncatingTail
        titleLabel.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)

        lock.image = UIImage(systemName: "lock.fill", withConfiguration: UIImage.SymbolConfiguration(pointSize: 12, weight: .semibold))
        lock.tintColor = LakayBrowserViewController.privInk
        lock.contentMode = .scaleAspectFit
        lock.isHidden = !isPrivate
        lock.isAccessibilityElement = isPrivate
        lock.accessibilityLabel = words("Private page", "Page privée", "Paj prive", "Página privada", "Página privada", "Pagina privata", "Privépagina", "Private Seite")
        lock.setContentHuggingPriority(.required, for: .horizontal)
        let heading = UIStackView(arrangedSubviews: [lock, titleLabel])
        heading.axis = .horizontal
        heading.alignment = .center
        heading.spacing = 5

        let bar = UIStackView(arrangedSubviews: isClavis ? [done, backButton, forwardButton, reload, heading]
                                                         : [done, backButton, forwardButton, reload, heading, shareButton, safari])
        bar.axis = .horizontal
        bar.alignment = .center
        bar.spacing = 5
        bar.setCustomSpacing(10, after: reload)
        bar.setCustomSpacing(10, after: heading)
        bar.translatesAutoresizingMaskIntoConstraints = false

        // the strip's foot: a hairline, and the periwinkle woven along it (a private page's in its own deeper ink)
        let line = UIView()
        line.backgroundColor = LakayBrowserViewController.rule
        line.translatesAutoresizingMaskIntoConstraints = false
        let weave = UIView()
        weave.backgroundColor = isPrivate ? LakayBrowserViewController.privInk : LakayBrowserViewController.woven
        weave.translatesAutoresizingMaskIntoConstraints = false
        progress.progressTintColor = LakayBrowserViewController.fill
        progress.trackTintColor = .clear
        progress.translatesAutoresizingMaskIntoConstraints = false

        view.addSubview(webView)
        view.addSubview(bar)
        view.addSubview(line)
        view.addSubview(weave)
        view.addSubview(progress)
        let guide = view.safeAreaLayoutGuide
        let hair = 1 / UIScreen.main.scale
        NSLayoutConstraint.activate([
            bar.topAnchor.constraint(equalTo: guide.topAnchor, constant: 2),
            bar.leadingAnchor.constraint(equalTo: guide.leadingAnchor, constant: 8),
            bar.trailingAnchor.constraint(equalTo: guide.trailingAnchor, constant: -8),
            bar.heightAnchor.constraint(equalToConstant: 50),
            weave.topAnchor.constraint(equalTo: bar.bottomAnchor),
            weave.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            weave.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            weave.heightAnchor.constraint(equalToConstant: isPrivate ? 1.5 : 1),
            line.topAnchor.constraint(equalTo: weave.bottomAnchor),
            line.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            line.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            line.heightAnchor.constraint(equalToConstant: hair),
            progress.topAnchor.constraint(equalTo: line.bottomAnchor),
            progress.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            progress.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.topAnchor.constraint(equalTo: line.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        // Build 34: a hand anywhere on this view is use, so Lakay does not lock itself while a person reads here
        LakayUseNotice.watch(view) { [weak self] in
            guard let self = self, !self.forgotten else { return }
            self.desk?.viewUsed()
        }

        watching = [
            webView.observe(\.canGoBack, options: [.initial, .new]) { [weak self] _, _ in self?.paintBar() },
            webView.observe(\.canGoForward, options: [.initial, .new]) { [weak self] _, _ in self?.paintBar() },
            webView.observe(\.title, options: [.initial, .new]) { [weak self] _, _ in self?.paintBar() },
            webView.observe(\.url, options: [.new]) { [weak self] _, _ in self?.paintBar() },
            webView.observe(\.estimatedProgress, options: [.new]) { [weak self] web, _ in
                guard let self = self else { return }
                let p = Float(web.estimatedProgress)
                self.progress.setProgress(p, animated: !UIAccessibility.isReduceMotionEnabled)
                self.progress.isHidden = p >= 1
            }
        ]
        webView.load(URLRequest(url: start))
    }

    private func paintBar() {
        guard let web = webView else { return }
        backButton.isEnabled = web.canGoBack
        forwardButton.isEnabled = web.canGoForward
        let t = (web.title ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        titleLabel.text = t.isEmpty ? (isClavis ? "Clavis" : (web.url?.host ?? "")) : t
    }

    @objc private func closeTapped() { dismiss(animated: true) }
    @objc private func backTapped() { webView.goBack() }
    @objc private func forwardTapped() { webView.goForward() }
    @objc private func reloadTapped() { webView.reload() }

    @objc private func shareTapped() {
        guard let url = webView.url else { return }
        let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        if let pop = sheet.popoverPresentationController {
            pop.sourceView = shareButton
            pop.sourceRect = shareButton.bounds
        }
        present(sheet, animated: true)
    }

    @objc private func safariTapped() {
        if let url = webView.url { UIApplication.shared.open(url) }
    }

    /* links stay here; mail, telephone and app links go to their own apps */
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, let scheme = url.scheme?.lowercased() else {
            decisionHandler(.allow)
            return
        }
        if isClavis {
            // Build 31: only Clavis's own page fills Clavis's view; a site it opens goes to a site's view over it (through
            // Lakay's page, DeskViewController.clavisAsked), and what Clavis frames inside itself stays in its frames
            if forgotten {   // once forgotten, only the blank page that lets Clavis's page go
                decisionHandler(scheme == "about" ? .allow : .cancel)
                return
            }
            let mainFrame = navigationAction.targetFrame?.isMainFrame ?? true
            let inner = ["http", "https", "about", "data", "blob", ClavisSchemeHandler.scheme].contains(scheme)
            let stays = mainFrame ? ClavisSchemeHandler.owns(url) : inner
            if stays {
                decisionHandler(.allow)
                return
            }
            decisionHandler(.cancel)
            if ["http", "https"].contains(scheme) {
                desk?.clavisAsked(["browse": url.absoluteString, "private": false])
            } else if !["about", "data", "blob", ClavisSchemeHandler.scheme].contains(scheme) {
                UIApplication.shared.open(url)
            }
            return
        }
        if ["http", "https", "about", "data", "blob"].contains(scheme) {
            decisionHandler(.allow)
            return
        }
        UIApplication.shared.open(url)
        decisionHandler(.cancel)
    }

    /* a link that asks for a new window opens here (from Clavis: in a site's view over it) */
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if isClavis {
            if let url = navigationAction.request.url, let scheme = url.scheme?.lowercased(), ["http", "https"].contains(scheme) {
                desk?.clavisAsked(["browse": url.absoluteString, "private": false])
            }
            return nil
        }
        if navigationAction.targetFrame == nil { webView.load(navigationAction.request) }
        return nil
    }

    /* Build 31: what Clavis's page asks through its bridge; only Clavis's own page, in its own address, is heard */
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard isClavis, message.name == "clavisAsk", message.frameInfo.isMainFrame,
              message.frameInfo.securityOrigin.protocol == ClavisSchemeHandler.scheme,
              message.frameInfo.securityOrigin.host == ClavisSchemeHandler.host,
              let o = message.body as? [String: Any] else { return }
        desk?.clavisAsked(o)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: askedBy, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: askedBy, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: words("Cancel", "Annuler", "Anile", "Cancelar", "Cancelar", "Annulla", "Annuleren", "Abbrechen"), style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
                 defaultText: String?, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping (String?) -> Void) {
        let alert = UIAlertController(title: askedBy, message: prompt, preferredStyle: .alert)
        alert.addTextField { field in field.text = defaultText }
        alert.addAction(UIAlertAction(title: words("Cancel", "Annuler", "Anile", "Cancelar", "Cancelar", "Annulla", "Annuleren", "Abbrechen"), style: .cancel) { _ in completionHandler(nil) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(alert.textFields?.first?.text) })
        present(alert, animated: true)
    }

    /// If iOS ends the site's process to free memory, load it again.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
}

/* Lakay's sharp acrylic key: a white face (indigo by Night) with a fine periwinkle edge, raised on a soft
   shadow; it presses in under the finger and rises again. Never glossy. With "reduce motion" it does not move. */
final class LakayKey: UIButton {

    override init(frame: CGRect) {
        super.init(frame: frame)
        layer.cornerRadius = 9
        layer.cornerCurve = .continuous
        layer.borderWidth = 1
        layer.shadowOffset = CGSize(width: 0, height: 2)
        layer.shadowRadius = 4
        tintColor = LakayBrowserViewController.periwinkle
        adjustsImageWhenHighlighted = false
        paint()
    }

    required init?(coder: NSCoder) { fatalError("not used") }

    override var isHighlighted: Bool { didSet { press() } }
    override var isEnabled: Bool { didSet { alpha = isEnabled ? 1 : 0.38 } }

    override func traitCollectionDidChange(_ previous: UITraitCollection?) {
        super.traitCollectionDidChange(previous)
        paint()
    }

    private func paint() {
        let dark = traitCollection.userInterfaceStyle == .dark
        backgroundColor = LakayBrowserViewController.keyFace
        layer.borderColor = (dark ? UIColor(red: 176 / 255, green: 181 / 255, blue: 245 / 255, alpha: 0.20)
                                  : UIColor(red: 77 / 255, green: 84 / 255, blue: 184 / 255, alpha: 0.20)).cgColor
        layer.shadowColor = (dark ? UIColor.black : UIColor(red: 34 / 255, green: 28 / 255, blue: 60 / 255, alpha: 1)).cgColor
        press()
    }

    private func press() {
        let dark = traitCollection.userInterfaceStyle == .dark
        let down = isHighlighted
        let change = {
            self.transform = down ? CGAffineTransform(translationX: 0, y: 1).scaledBy(x: 0.97, y: 0.97) : .identity
            self.layer.shadowOpacity = down ? (dark ? 0.25 : 0.06) : (dark ? 0.45 : 0.13)
            self.layer.shadowOffset = CGSize(width: 0, height: down ? 0.5 : 2)
        }
        if UIAccessibility.isReduceMotionEnabled { change(); self.transform = .identity; return }
        UIView.animate(withDuration: down ? 0.08 : 0.18, delay: 0, options: [.allowUserInteraction, .beginFromCurrentState], animations: change)
    }
}

/* ------------------------------------------------ use in a view (Build 34) */

/* Build 34, her answer (24 December 2026), "Count touches in views": a hand on a view over Lakay (a site's or Clavis's) is
   use, as a touch on Lakay's own page is, so Lakay does not lock itself while a person reads there
   (DeskViewController.viewUsed). This notices a finger, the Apple Pencil or a click anywhere on the view, and on an iPad
   with a mouse or a trackpad its pointer moving and its scrolling, which Lakay's page counts on itself too, and does
   nothing else: it never recognizes a gesture of its own, never delays or cancels a touch, and every gesture of the view
   and of its site goes on as before. The keys of the on-screen keyboard are not on the view, and are not counted. */
final class LakayUseNotice: UIGestureRecognizer, UIGestureRecognizerDelegate {

    private var noticed: (() -> Void)?

    static func watch(_ view: UIView, _ noticed: @escaping () -> Void) {
        let touch = LakayUseNotice(target: nil, action: nil)
        touch.noticed = noticed
        // the pointer moving over the view, and a trackpad's or a mouse wheel's scrolling (scroll events only, never a finger)
        let hover = UIHoverGestureRecognizer(target: touch, action: #selector(LakayUseNotice.seen))
        let scroll = UIPanGestureRecognizer(target: touch, action: #selector(LakayUseNotice.seen))
        scroll.allowedScrollTypesMask = .all
        scroll.allowedTouchTypes = []
        for g in [touch, hover, scroll] as [UIGestureRecognizer] {
            g.cancelsTouchesInView = false
            g.delaysTouchesBegan = false
            g.delaysTouchesEnded = false
            g.delegate = touch
            view.addGestureRecognizer(g)
        }
    }

    @objc private func seen() { noticed?() }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        super.touchesBegan(touches, with: event)
        noticed?()
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
        super.touchesMoved(touches, with: event)
        noticed?()
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
        super.touchesEnded(touches, with: event)
        stepAside(event)
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
        super.touchesCancelled(touches, with: event)
        stepAside(event)
    }

    /// once every touch it follows has ended, it steps aside, as a gesture that did not happen, until the next touch
    private func stepAside(_ event: UIEvent) {
        let all = event.touches(for: self) ?? []
        if all.allSatisfy({ $0.phase == .ended || $0.phase == .cancelled }) { state = .failed }
    }

    override func canPrevent(_ preventedGestureRecognizer: UIGestureRecognizer) -> Bool { false }
    override func canBePrevented(by preventingGestureRecognizer: UIGestureRecognizer) -> Bool { false }

    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer,
                           shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer) -> Bool {
        return true
    }
}

/* ------------------------------------------------------------- clipboard */

/* 9s58: THE CLIPBOARD, for the page's own menu (Paste, Paste as plain text,
   Copy, Cut), so a link copied in any other app pastes from it:
     window.webkit.messageHandlers.shellClipboard.postMessage({op: "read"})
       -> a Promise of {text, html}
     window.webkit.messageHandlers.shellClipboard.postMessage({op: "write", text, html})
       -> a Promise of true or false
   Added in the page's own world (addScriptMessageHandler(_:contentWorld:name:),
   iOS 14 and later); WebKit calls it on the main thread, where UIPasteboard is
   used. Only the app's own page (the carpe-app origin, in any of its frames)
   is answered.
   The first time the page reads what another app copied, iOS 16 and later
   asks "Allow Paste?" itself: that question is the system's. The answer can
   be changed later in Settings, under this app, Paste from Other Apps. Asking
   which KINDS are on the clipboard (hasStrings, hasURLs, contains) is not
   reading it, so an empty clipboard asks nothing. When something was there
   and nothing came back, which is what "Don't Allow Paste" gives, the Promise
   is rejected: the page then tries its next way rather than say the
   clipboard is empty. */
final class ShellClipboard: NSObject, WKScriptMessageHandlerWithReply {

    static let textType = "public.utf8-plain-text"
    static let htmlType = "public.html"
    /// the one page answered: the app's own (carpe-app, DeskViewController.appScheme); Build 31: Clavis's view is given
    /// one of its own, for Clavis's own address only (carpe-app://clavis)
    var scheme = "carpe-app"
    var host: String? = nil

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.securityOrigin.protocol == scheme,
              host == nil || message.frameInfo.securityOrigin.host == host,
              let body = message.body as? [String: Any],
              let op = body["op"] as? String else {
            replyHandler(nil, "not available here")
            return
        }
        let board = UIPasteboard.general
        switch op {
        case "read":
            let hasHTML = board.contains(pasteboardTypes: [ShellClipboard.htmlType])
            guard board.hasStrings || board.hasURLs || hasHTML else {
                replyHandler(["text": "", "html": ""], nil)
                return
            }
            var text = board.string ?? ""
            if text.isEmpty, let url = board.url {
                text = url.absoluteString        // a link copied on its own
            }
            var html = ""
            if hasHTML, let data = board.data(forPasteboardType: ShellClipboard.htmlType) {
                html = String(decoding: data, as: UTF8.self)
            }
            if text.isEmpty && html.isEmpty {
                replyHandler(nil, "the clipboard was not shared")
                return
            }
            replyHandler(["text": text, "html": html], nil)
        case "write":
            let text = body["text"] as? String ?? ""
            let html = body["html"] as? String ?? ""
            var item: [String: Any] = [ShellClipboard.textType: text]
            if !html.isEmpty {
                item[ShellClipboard.htmlType] = Data(html.utf8)
            }
            board.setItems([item], options: [:])
            replyHandler(true, nil)
        default:
            replyHandler(nil, "unknown request")
        }
    }
}
