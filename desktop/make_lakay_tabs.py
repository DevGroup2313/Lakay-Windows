# LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
"""Build 28 · Lakay's tabs (desktop/lakay_tabs.py), written from the family's tab host (desktop/ing_tabs.py, as Ingenium 8.59 carries it,
itself written by Ingenium's make_ing_tabs.py from Clavis's own host and tested there on GitHub's Macs and Windows computers).

Two things are Lakay's own. First (Build 28), each person at the till keeps their own sites (their sign ins, their cookies), as the
owner chose on 17 December 2026. The family's host keeps one profile for all its tabs; Lakay's keeps one for each person, named by a fingerprint of
the store and the person (never their name), which the program sets (lakay_web.set_who) before any of that person's tabs opens:
  - Windows: the tabs' WebView2 profile, "LakayWeb" followed by the fingerprint (a private tab stays InPrivate, as in the family's);
  - the Mac (macOS 14 and later): a data store of its own for each person; before macOS 14, where WebKit has no store of its own to
    give, a person's sites are kept in memory only, for the sitting, and never in the computer's shared store.
Second (Build 30), Clavis's tab alone is lent a bridge, as Clavis's own apps and the family's browsers lend it one, so that Clavis's
Travel opens its fare sites, airlines and trains in private tabs (Clavis 208): CLAVIS, clavis_js, clavis_asks, clavis_do and
TabHost.open_for_clavis; on Windows _WinTabs._clavis and its two calls; on the Mac _MacTabs.clavis, its call and the bridge's script.
Nothing else of the family's host is changed. Each change below must be found exactly once, or nothing is written.

    python3 desktop/make_lakay_tabs.py            (writes desktop/lakay_tabs.py; --check: fails if it is not up to date)"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "ing_tabs.py")
OUT = os.path.join(HERE, "lakay_tabs.py")

CHANGES = [
    ('"""ING_TABS · the browser\'s tabs, for any app of the family (written by make_ing_tabs.py from the family\'s own tab host; do not edit by hand).',
     '"""LAKAY_TABS · Lakay\'s tabs, written by desktop/make_lakay_tabs.py from the family\'s tab host (ing_tabs.py); do not edit by hand.\n'
     'Lakay\'s own: a profile for each person at the till (PROFILE, profile_tag).'),
    ("CLEAR_PAGE = True\n",
     "CLEAR_PAGE = True\n\n"
     "# Lakay (Build 28): each person keeps their own sites; their profile is named by a fingerprint (lakay_web.set_who), never their name\n"
     "PROFILE = {\"who\": \"\"}\n\n\n"
     "def profile_tag():\n"
     "    w = re.sub(r\"[^A-Za-z0-9]\", \"\", str(PROFILE.get(\"who\") or \"\"))[:24]\n"
     "    return (\"_\" + w) if w else \"\"\n"),
    ('                    opts.ProfileName = APP_NAME + "Web"\n',
     '                    opts.ProfileName = APP_NAME + "Web" + profile_tag()\n'),
    ('    if "store" in _MAC:\n        return _MAC["store"]\n',
     '    if "store" in _MAC and _MAC.get("store_who") == profile_tag():\n        return _MAC["store"]\n'),
    ('            path = os.path.join(storage_dir(), "tabs_store_id.txt")\n',
     '            path = os.path.join(storage_dir(), "tabs_store_id%s.txt" % profile_tag())\n'),
    ('    if store is None:\n        store = WebKit.WKWebsiteDataStore.defaultDataStore()\n    _MAC["store"], _MAC["store_own"] = store, own\n',
     '    if store is None:\n'
     '        # Lakay: before macOS 14 a person\'s sites are kept in memory only, never in the computer\'s shared store\n'
     '        store = WebKit.WKWebsiteDataStore.nonPersistentDataStore() if profile_tag() else WebKit.WKWebsiteDataStore.defaultDataStore()\n'
     '    _MAC["store"], _MAC["store_own"], _MAC["store_who"] = store, own, profile_tag()\n'),
    # Lakay (Build 30): Clavis's bridge (CLAVIS, clavis_js, clavis_asks, clavis_do), after the person's profile
    ('    return ("_" + w) if w else ""\n',
     '    return ("_" + w) if w else ""\n'
     + r'''


# Lakay (Build 30): Clavis's tab alone is lent a bridge, as Clavis's own apps and the family's browsers lend it one, so that its Travel
# opens the fare sites, airlines and trains in private tabs (Clavis 208). Clavis's page is given it on its own address and nowhere else
# (CLAVIS, set by lakay_web.py once Clavis is served): CarpeNative.browse opens a page in a tab of Lakay's, browsePrivate in a private
# tab where this computer's tabs can keep nothing (canPrivate says whether), and openUrl in the computer's own browser (Clavis's
# Display, "Pages you open: In your browser"). Each is asked by a window the page tries to open at an address that can never be a
# site's (https://lakay.invalid/: the internet keeps the name .invalid for this, RFC 2606); the program takes the ask from Clavis's own
# tab alone, opens nothing at that address, and opens the page asked for itself. No new channel is opened to any page, so no site can
# tell that Lakay is there.
# Lakay (Build 37): inside Lakay only Lakay's side keys stand at the side, as the owner asked on 24 December 2026 ("I want the side
# buttons for Clavis to be hidden from view when it is opened inside of my apps that have their own side buttons. The rule should be
# that only the hosting app's side buttons should be there"): the same script puts Clavis's own column of side keys (#fabs) and its
# float key (#fab-float) out of view, as Ingenium and Phaistos have put them aside in their browsers since Ingenium 8.24 (modules/r430.js).
# It is a rule of style alone, set as the page's first element is made, before any of Clavis's own scripts can draw a key.
# Build 38, at her word of the same day ("I want them fully present inside of the Clavis app and all of its pages and browsers as long
# as there is no conflict. The hosting app's main side emoji buttons should always take precedence"): the rule stays here alone, since
# Lakay's own side keys always stand over Clavis's tab on Windows and the Mac. On the iPhone, the iPad and the Fire tablet, where
# Clavis's view covers the whole of Lakay, Clavis keeps its own keys; Clavis's own apps and Lakay's web app never had the rule.
CLAVIS = {"url": ""}
CLAVIS_MARK = "https://lakay.invalid/"
CLAVIS_JS = r"""(function(){try{var L=location;if(window.CarpeNative||L.protocol!=="http:"||L.hostname!=="127.0.0.1"||L.port!=="__PORT__"||L.pathname!=="/clavis.html")return;
var M="https://lakay.invalid/",P=__PRIVATE__;
function ask(k,u){u=String(u||"");if(!/^https?:\/\//i.test(u))return false;try{window.open(M+k+"?u="+encodeURIComponent(u),"_blank");}catch(e){return false;}return true;}
Object.defineProperty(window,"CarpeNative",{value:Object.freeze({browse:function(u){return ask("open",u);},browsePrivate:function(u){return P?ask("private",u):false;},
canPrivate:function(){return P;},openUrl:function(u){ask("outside",u);}}),configurable:false,enumerable:false,writable:false});
var D=document;function side(){try{if(D.getElementById("lakay-side"))return;var s=D.createElement("style");s.id="lakay-side";s.textContent="#fabs,#fab-float{display:none!important}";(D.head||D.documentElement).appendChild(s);}catch(e){}}
if(D.documentElement)side();else{try{var mo=new MutationObserver(function(){if(D.documentElement){mo.disconnect();side();}});mo.observe(D,{childList:true});}catch(e){}}
D.addEventListener("DOMContentLoaded",side);}catch(e){}})();"""


def clavis_js(private):
    """the bridge for Clavis's page (CLAVIS_JS), with Clavis's port and whether this computer's tabs can be private; "" with no Clavis"""
    try:
        from urllib.parse import urlsplit
        p = urlsplit(CLAVIS.get("url") or "")
        port = int(p.port or 0)
        if p.scheme != "http" or p.hostname != "127.0.0.1" or p.path != "/clavis.html" or not port:
            return ""
    except Exception:
        return ""
    return CLAVIS_JS.replace("__PORT__", str(port)).replace("__PRIVATE__", "true" if private else "false")


def is_clavis(url):
    """whether a tab's own page is Clavis's, at the address this program serves it from"""
    try:
        from urllib.parse import urlsplit
        a, b = urlsplit(str(url or "")), urlsplit(CLAVIS.get("url") or "")
        return (bool(b.path) and not a.username and not a.password
                and (a.scheme, a.hostname, a.port, a.path) == (b.scheme, b.hostname, b.port, b.path))
    except Exception:
        return False


def clavis_asks(url):
    """None for any address but the bridge's; else (what, page): "open", "private" or "outside", and the page on the web. An ask that is
    not well formed gives ("", ""), so that nothing opens at all."""
    url = str(url or "")
    if not url.startswith(CLAVIS_MARK):
        return None
    try:
        from urllib.parse import urlsplit, parse_qs
        p = urlsplit(url)
        what, page = p.path.strip("/"), (parse_qs(p.query).get("u") or [""])[0]
    except Exception:
        return ("", "")
    if what not in ("open", "private", "outside") or not (page.startswith("https://") or page.startswith("http://")) or not tab_url_ok(page):
        return ("", "")
    return (what, page)


def clavis_do(host, ask, private_page=False):
    """what Clavis asked, done away from the window's own thread, as the page's own calls are: a tab of this window (private when Clavis
    asks it so, or when Clavis's own tab is private), or the computer's own browser"""
    what, page = ask

    def run():
        try:
            if what == "outside":
                open_url(page)
            elif what in ("open", "private"):
                host.open_for_clavis(page, what == "private" or bool(private_page))
        except Exception:
            log_problem("tabs: what Clavis asked for did not go through", sys.exc_info())
    _threading.Thread(target=run, name="app-clavis", daemon=True).start()
'''),
    # Lakay (Build 30): a page Clavis asked for, in a tab the program opens itself
    ("    def adopted(self, tid, url, active=True, private=False):\n",
     '''    def open_for_clavis(self, url, private=False):
        """Lakay (Build 30): a page Clavis asked for (clavis_do), in a tab of this window that the program opens itself and tells the
        page of, as a page's own new window is told; private only where this computer's tabs can keep nothing (open)"""
        tid = self.open(url, False, bool(private))
        if tid:
            tab_push(self.window, {"t": "new", "id": tid, "url": url, "active": True, "loading": True, "private": tid in self.private_tabs})
            self.show(tid)
        return tid

    def adopted(self, tid, url, active=True, private=False):
'''),
    # Lakay (Build 30), Windows: the bridge's script in every tab (it acts on Clavis's address alone), and its asks taken from Clavis's tab
    ("            core.AddScriptToExecuteOnDocumentCreatedAsync(TAB_KEYS_JS)\n",
     "            core.AddScriptToExecuteOnDocumentCreatedAsync(TAB_KEYS_JS)\n"
     "            if clavis_js(self.private_ok):\n"
     "                core.AddScriptToExecuteOnDocumentCreatedAsync(clavis_js(self.private_ok))   # Lakay (Build 30): on Clavis's address alone\n"),
    ('''        try:
            u = str(a.Uri or "")
            if u and not u.startswith("about:") and not tab_url_ok(u):
''',
     '''        try:
            u = str(a.Uri or "")
            if clavis_asks(u) is not None:
                a.Handled = True                # Lakay (Build 30): an ask of Clavis's bridge; no window opens at its address
                self._clavis(u, opener)
                return
            if u and not u.startswith("about:") and not tab_url_ok(u):
'''),
    ("    def _message(self, a):\n",
     '''    def _clavis(self, u, opener):
        """Lakay (Build 30): an ask of Clavis's bridge, taken only from a tab whose own page is Clavis's"""
        ask, src = clavis_asks(u), ""
        try:
            v = self.host.views.get(opener)
            src = str(v[0].CoreWebView2.Source or "") if v else ""
        except Exception:
            src = ""
        if not ask or not ask[0] or not is_clavis(src):
            _tab_note("a page asked for what only Clavis may ask; nothing was opened")
            return
        clavis_do(self.host, ask, opener in self.host.private_tabs)

    def _message(self, a):
'''),
    # Lakay (Build 30), the Mac: the same, from the page's ask for a window, and the bridge's script in the main frame alone
    ('''                u = action.request().URL()
                s = str(u.absoluteString()) if u is not None else ""
                if s and not s.startswith("about:") and not tab_url_ok(s):
''',
     '''                u = action.request().URL()
                s = str(u.absoluteString()) if u is not None else ""
                if clavis_asks(s) is not None:
                    self.tabs.clavis(wv, action, s)   # Lakay (Build 30): an ask of Clavis's bridge; no window opens at its address
                    return None
                if s and not s.startswith("about:") and not tab_url_ok(s):
'''),
    ("    def from_page(self, url, active=False):\n",
     '''    def clavis(self, wv, action, s):
        """Lakay (Build 30): an ask of Clavis's bridge, taken only from a tab whose own page is Clavis's, and from that page itself"""
        ask, src, priv = clavis_asks(s), "", False
        try:
            u = wv.URL()
            src = str(u.absoluteString()) if u is not None else ""
            priv = not bool(wv.configuration().websiteDataStore().isPersistent())
        except Exception:
            src = ""
        good = is_clavis(src)
        try:
            f = action.sourceFrame()
            o = f.securityOrigin() if f is not None else None
            if o is not None:
                from urllib.parse import urlsplit
                c = urlsplit(CLAVIS.get("url") or "")
                good = good and str(o.protocol()) == "http" and str(o.host()) == "127.0.0.1" and int(o.port()) == int(c.port or 0)
        except Exception:
            good = False
        if not ask or not ask[0] or not good:
            _tab_note("a page asked for what only Clavis may ask; nothing was opened")
            return
        clavis_do(self.host, ask, priv)

    def from_page(self, url, active=False):
'''),
    ('''            for src, when in ((NOBAR_JS, start), (dark_js(mode), end)):
                ucc.addUserScript_(WebKit.WKUserScript.alloc().initWithSource_injectionTime_forMainFrameOnly_(src, when, False))
''',
     '''            for src, when in ((NOBAR_JS, start), (dark_js(mode), end)):
                ucc.addUserScript_(WebKit.WKUserScript.alloc().initWithSource_injectionTime_forMainFrameOnly_(src, when, False))
            cj = clavis_js((self.features() or {}).get("private"))   # Lakay (Build 30): Clavis's bridge, on Clavis's address alone
            if cj:
                ucc.addUserScript_(WebKit.WKUserScript.alloc().initWithSource_injectionTime_forMainFrameOnly_(cj, start, True))
'''),
]


def make():
    s = open(SRC, encoding="utf-8").read()
    for old, new in CHANGES:
        n = s.count(old)
        if n != 1:
            sys.exit("make_lakay_tabs: expected one of %r in ing_tabs.py, found %d; nothing written" % (old[:80], n))
        s = s.replace(old, new)
    return s


if __name__ == "__main__":
    out = make()
    if "--check" in sys.argv:
        have = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
        if have != out:
            sys.exit("make_lakay_tabs: desktop/lakay_tabs.py is not the one ing_tabs.py makes; run python3 desktop/make_lakay_tabs.py")
        print("make_lakay_tabs: desktop/lakay_tabs.py is up to date")
    else:
        with open(OUT, "w", encoding="utf-8", newline="\n") as f:
            f.write(out)
        print("make_lakay_tabs: wrote desktop/lakay_tabs.py (%d lines)" % out.count("\n"))
