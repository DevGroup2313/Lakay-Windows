/* LAKAY  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
   NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 31: Clavis, the family's search engine, inside Lakay's app for iPhone and iPad. */

import CryptoKit
import Foundation
import WebKit

/* Clavis's page (app/clavis.html, put in the app's own clavis folder by .github/workflows/ios.yml, which checks
   its size and SHA-256 against app/clavis.json) is served here, in Clavis's own view only, at
   carpe-app://clavis/clavis.html: the family's scheme, as Clavis's own app serves it, but another address than
   Lakay's page (carpe-app://desk), so neither page can reach the other's storage, and never from Lakay's www
   folder. Any other address gets "not found".
   Each person at the till has a store of their own for Clavis (iOS 17 and later: WKWebsiteDataStore with an
   identifier made from the fingerprint Lakay's page names them by, never their name), as the program for Windows
   and the Mac keeps each person's tabs in a profile of their own. So each person's Clavis keeps its own library and
   searches, none of it reaches the store's books, and the sources Clavis searches see one address for everyone:
   nothing in Clavis's requests tells them which person at the till is searching. Before iOS 17 there are no such
   stores, so Lakay does not offer Clavis there (its page searches the web instead, as before Build 31). */
final class ClavisSchemeHandler: NSObject, WKURLSchemeHandler {

    static let scheme = "carpe-app"
    static let host = "clavis"

    static let page: URL? = Bundle.main.resourceURL?
        .appendingPathComponent("clavis", isDirectory: true)
        .appendingPathComponent("clavis.html")

    /// whether Lakay offers Clavis here: the app carries Clavis's page, and the device keeps a store for each person
    static var carried: Bool {
        guard #available(iOS 17.0, *) else { return false }
        guard let file = page else { return false }
        return FileManager.default.fileExists(atPath: file.path)
    }

    /// whether a fingerprint is one Lakay's page sends: 24 letters of a SHA-256, or "practice"
    static func fingerprint(_ who: String) -> Bool {
        return who.range(of: "^[a-z0-9]{1,32}$", options: .regularExpression) != nil
    }

    /// the identifier of a person's own store: the first 16 bytes of a SHA-256 of their fingerprint
    static func storeID(for who: String) -> UUID {
        let d = Array(SHA256.hash(data: Data(("lakay-clavis|" + who).utf8)))
        return UUID(uuid: (d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7],
                           d[8], d[9], d[10], d[11], d[12], d[13], d[14], d[15]))
    }

    /// Clavis's address, with the words to search, if any (as Lakay's program opens Clavis's tab)
    static func address(search: String) -> URL? {
        let words = search.trimmingCharacters(in: .whitespacesAndNewlines)
        var route = "#/home"
        if !words.isEmpty {
            // as the page's own encodeURIComponent: only these are left as they are, every other letter is written in %
            let allowed = CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.!~*'()")
            guard let q = words.addingPercentEncoding(withAllowedCharacters: allowed) else { return nil }
            // Build 33 (her answer, 24 December 2026, "Fix the door too"): words take Clavis straight past its welcome door to
            // their search, with Clavis's own mark (cvwin, which Clavis reads only to leave its door shut in this view), as Lakay's
            // programs and its web app send them; with no words, Clavis opens as it opens on its own
            route = "?cvwin=1#/search?q=" + q + "&m=everyday"
        }
        return URL(string: scheme + "://" + host + "/clavis.html" + route)
    }

    /// whether an address is Clavis's own page, as this handler serves it
    static func owns(_ url: URL?) -> Bool {
        guard let url = url, url.scheme?.lowercased() == scheme else { return false }
        return url.host == host && url.path == "/clavis.html"
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(URLError(.badURL))
            return
        }
        guard ClavisSchemeHandler.owns(url), let file = ClavisSchemeHandler.page,
              let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            let missing = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1",
                                          headerFields: ["Content-Type": "text/plain"])!
            urlSchemeTask.didReceive(missing)
            urlSchemeTask.didReceive(Data())
            urlSchemeTask.didFinish()
            return
        }
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                       headerFields: ["Content-Type": "text/html; charset=utf-8",
                                                      "Content-Length": String(data.count),
                                                      "Cache-Control": "no-cache"])!
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}
}

/* the Clavis view's messages reach it through this, so the web view's list of handlers (which keeps what it is
   given) does not keep the view itself alive after it is closed and forgotten */
final class LakayWeakAsk: NSObject, WKScriptMessageHandler {

    private weak var to: WKScriptMessageHandler?

    init(_ to: WKScriptMessageHandler) {
        self.to = to
        super.init()
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        to?.userContentController(userContentController, didReceive: message)
    }
}
