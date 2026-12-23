# LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
"""Build 28: the desktop program's half of Lakay's browser (desktop/lakay_web.py, desktop/lakay_tabs.py). The platforms' own web views
are stood in for here. GitHub's Windows and Mac computers only open the real program once (release/workflows/mac.yml,
.github/workflows/windows.yml); a real site in a real tab is still to be tried there. Build 30: Clavis's bridge, lent to Clavis's
tab alone (section 7; tests/t_build30.js tries its script on Clavis's own page).
    python3 -I tests/t_web_host.py"""
import hashlib, http.client, json, os, re, shutil, subprocess, sys, tempfile, threading, time, types, urllib.parse
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
DESK = os.path.join(HERE, "..", "desktop")
passed = failed = 0


def ok(c, msg):
    global passed, failed
    print(("PASS " if c else "FAIL ") + msg)
    passed += bool(c)
    failed += (not c)


# pywebview stood in for: its util module, whose js_bridge_call the platforms bind when they are imported
calls_to_pywebview = []
wv = types.ModuleType("webview")
wvu = types.ModuleType("webview.util")
def real_bridge(window, func_name, param, value_id):
    calls_to_pywebview.append((func_name, param, value_id))
wvu.js_bridge_call = real_bridge
wv.util = wvu
plat = types.ModuleType("webview.platforms.edgechromium")
plat.js_bridge_call = real_bridge
sys.modules.update({"webview": wv, "webview.util": wvu, "webview.platforms.edgechromium": plat})
sys.path.insert(0, DESK)
import lakay_web as LW
import lakay_tabs as LT

logged = []
tmp = tempfile.mkdtemp(prefix="lakayweb")
ok(LW.install(log=lambda tag, exc=None: logged.append(tag), data_dir=os.path.join(tmp, "web"), open_url=lambda u: True, page_dir=tmp),
   "the route is laid before any window opens")
ok(wvu.js_bridge_call is not real_bridge and plat.js_bridge_call is wvu.js_bridge_call, "pywebview's util and an already imported platform both take the route")
ok(LW.install() is True and getattr(wvu.js_bridge_call, "_lakay", False), "laying it twice changes nothing")


class Win:
    def __init__(self):
        self.js = []
        self.events = types.SimpleNamespace(loaded=Ev(), closing=Ev())
    def run_js(self, code):
        self.js.append(code)
    def set_title(self, t):
        pass
class Ev:
    def __init__(self): self.h = []
    def __iadd__(self, f): self.h.append(f); return self


def answers(w, n, wait=3.0):
    t0 = time.time()
    while time.time() - t0 < wait:
        got = [c for c in w.js if c.startswith("window.Emporium&&Emporium.web&&Emporium.web.answer(")]
        if len(got) >= n:
            break
        time.sleep(0.02)
    out = []
    for c in w.js:
        m = re.match(r"window\.Emporium&&Emporium\.web&&Emporium\.web\.answer\((\d+),(true|false),(.*)\);void 0$", c, re.S)
        if m:
            out.append((int(m.group(1)), m.group(2) == "true", json.loads(m.group(3))))
    return out


print("1. the page's calls reach the program, and only Lakay's own window's")
w = Win(); other = Win()
LW.attach(w)


class Host:
    def __init__(self): self.calls = []; self.info = {}
    def hello(self): self.calls.append(("hello",)); return {"ok": True, "platform": "test", "tabs": [], "active": 0, "features": {"private": True}}
    def open(self, url, active, private): self.calls.append(("open", url, active, private)); self.info[7] = {}; return 7
    def close(self, tid, nxt): self.calls.append(("close", tid, nxt)); self.info.pop(tid, None); return True
    def show(self, tid): self.calls.append(("show", tid)); return True
    def go(self, tid, what): self.calls.append(("go", tid, what)); return True
    def load(self, tid, url): self.calls.append(("load", tid, url)); return True
    def layout(self, r): self.calls.append(("layout", r)); return True
    def lower(self, on): self.calls.append(("lower", on)); return True
    def set_theme(self, o): self.calls.append(("theme", o)); return True
    def clear(self, o): self.calls.append(("clear", o)); return {"ok": True}
    def find(self, tid, text, back): self.calls.append(("find", tid, text, back)); return {"n": 2}
    def print_page(self, tid): self.calls.append(("print", tid)); return True
    def zoom_page(self, tid, how): self.calls.append(("zoom", tid, how)); return 1.1
    def set_solid(self, o): self.calls.append(("solid", o)); return True
host = Host()
LW._S["host"] = host
route = wvu.js_bridge_call
route(w, "lakay.web", {"fn": "open", "args": ["https://example.com/", True, False], "id": 1}, "1")
route(w, "lakay.web", {"fn": "show", "args": [7], "id": 2}, "2")
route(w, "lakay.web", {"fn": "layout", "args": [{"x": 0, "y": 96, "w": 800, "h": 500, "dpr": 2}], "id": 3}, "3")
route(w, "lakay.web", {"fn": "find", "args": [7, "till", False], "id": 4}, "4")
route(w, "lakay.web", {"fn": "zoom", "args": [7, "zoomin"], "id": 5}, "5")
route(w, "lakay.web", {"fn": "rest", "args": [True], "id": 6}, "6")
a = answers(w, 6)
ok([x[0] for x in a] == [1, 2, 3, 4, 5, 6], "answered in the order the page asked, each by its own number")
ok(a[0][1:] == (True, 7) and a[3][2] == {"n": 2} and a[4][2] == 1.1, "each answer carries what the host gave")
ok(host.calls[:6] == [("open", "https://example.com/", True, None), ("show", 7), ("layout", {"x": 0, "y": 96, "w": 800, "h": 500, "dpr": 2}),
                      ("find", 7, "till", False), ("zoom", 7, "zoomin"), ("lower", True)],
   "each call reaches the tab host as the family's browser asks it (a tab not private is the window's own kind; rest lays the view aside)")
ok(calls_to_pywebview == [], "no call of the browser's went to pywebview's own bridge (which would answer with eval)")
route(w, "pywebviewStateUpdate", {"key": "a", "value": 1}, "9")
ok(calls_to_pywebview == [("pywebviewStateUpdate", {"key": "a", "value": 1}, "9")], "every other message reaches pywebview as before")
n0 = len(host.calls)
route(other, "lakay.web", {"fn": "open", "args": ["https://example.com/"], "id": 10}, "10")
route(w, "lakay.web", {"fn": "eval", "args": ["1"], "id": 11}, "11")
route(w, "lakay.web", ["open", "https://example.com/"], "12")
route(w, "lakay.web", {"fn": "open", "args": "https://example.com/", "id": 13}, "13")
route(w, "lakay.web", {"fn": "open", "args": [], "id": "14"}, "14")
route(w, "lakay.web", {"fn": "open", "args": [], "id": True}, "15")
time.sleep(0.3)
ok(len(host.calls) == n0 and len(answers(w, 0, 0)) == 6, "another window's call, an unknown name, or a call of the wrong shape: dropped, unanswered")
route(w, "lakay.web", {"fn": "show", "args": [1, 2, 3], "id": 16}, "16")
a = answers(w, 7)
ok(a[-1] == (16, False, None) and any("form not known" in t for t in logged), "a call with the wrong number of things: answered false, and noted")

print("2. what a page says cannot break out of the answer")
host.find = lambda tid, text, back: {"q": text}
route(w, "lakay.web", {"fn": "find", "args": [7, "</script><script>alert(1)</script>\u2028\"'", False], "id": 17}, "17")
a = answers(w, 8)
code = [c for c in w.js if "answer(17," in c][0]
ok(a[-1][2] == {"q": "</script><script>alert(1)</script>\u2028\"'"} and "\u2028" not in code and "<" in code,
   "the answer is JSON (ASCII only): no line separator, and the words come back exactly")

print("3. each person's sites in a profile of their own")
LW._S["tabs"] = LT
host.info = {7: {}, 8: {}}
closed = []
host.close = lambda tid, nxt: (closed.append(tid), host.info.pop(tid, None), True)[-1]
ok(LW.set_who("ab12cd34ef56ab12cd34ef56XYZ") and LT.PROFILE["who"] == "ab12cd34ef56ab12cd34ef56", "the fingerprint is kept (24 letters and digits)")
ok(sorted(closed) == [7, 8], "every tab of the one before is closed first")
ok(LT.profile_tag() == "_ab12cd34ef56ab12cd34ef56", "the profile's name is Lakay's followed by the fingerprint")
closed.clear(); LW.set_who("ab12cd34ef56ab12cd34ef56")
ok(closed == [], "the same person again: nothing closed")
LW.set_who("../../etc; rm -rf"); ok(LT.PROFILE["who"] == "etcrmrf" and "/" not in LT.profile_tag(), "nothing but letters and digits ever names a profile")
LW.set_who(""); ok(LT.profile_tag() == "", "no one at the till (Lakay locked): no person's profile")
src = open(os.path.join(DESK, "lakay_tabs.py"), encoding="utf-8").read()
ok('opts.ProfileName = APP_NAME + "Web" + profile_tag()' in src and 'opts.ProfileName = APP_NAME + "Private"' in src and "IsInPrivateModeEnabled = True" in src,
   "Windows: the person's own profile; a private tab stays InPrivate, in its own")
ok('"tabs_store_id%s.txt" % profile_tag()' in src and '_MAC.get("store_who") == profile_tag()' in src and "nonPersistentDataStore() if profile_tag()" in src,
   "the Mac: a store for each person (macOS 14 and later), in memory only before")
r = subprocess.run([sys.executable, "-I", os.path.join(DESK, "make_lakay_tabs.py"), "--check"], capture_output=True, text=True)
ok(r.returncode == 0, "lakay_tabs.py is exactly what make_lakay_tabs.py makes of the family's ing_tabs.py")
ok(not LT.tab_url_ok("javascript:alert(1)") and not LT.tab_url_ok("file:///etc/passwd") and LT.tab_url_ok("http://127.0.0.1:42083/clavis.html"),
   "a tab opens pages on the web, and Clavis on this computer; never a script or a file it was not handed")

print("4. Clavis, on this computer only")
page = b"<!doctype html><title>Clavis</title>" + b"x" * 5000
with open(os.path.join(tmp, "clavis.html"), "wb") as f:
    f.write(page)
with open(os.path.join(tmp, "clavis.json"), "w") as f:
    json.dump({"size": len(page), "sha256": hashlib.sha256(page).hexdigest(), "build": "test"}, f)
url = LW.clavis_url()
ok(re.match(r"^http://127\.0\.0\.1:4208[3-7]/clavis\.html$", url or "") is not None, "served at Lakay's own address for Clavis: " + str(url))
port = int(url.split(":")[2].split("/")[0])
def get(path, method="GET", host=None):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    c.putrequest(method, path, skip_host=True); c.putheader("Host", host or "127.0.0.1:%d" % port); c.endheaders()
    r = c.getresponse(); b = r.read(); c.close(); return r.status, b, r.getheader("Content-Type"), r.getheader("X-Content-Type-Options")
st, body, ct, nos = get("/clavis.html")
ok(st == 200 and body == page and ct == "text/html; charset=utf-8" and nos == "nosniff", "its one page, whole, as HTML")
ok(get("/clavis.html", "HEAD")[0] == 200 and get("/clavis.html?q=a")[0] == 200, "HEAD, and the page with its own words after it")
ok(get("/sw.js")[0] == 404 and get("/../Lakay.html")[0] == 404 and get("/")[0] == 404, "nothing else: no other file, nothing above it")
ok(get("/clavis.html", host="evil.example:%d" % port)[0] == 404, "only when asked for at this computer's own address (no other name pointed here)")
ok(get("/clavis.html", "POST")[0] == 405, "nothing can be sent to it")
ok(LW.clavis_url() == url, "the same address for the whole sitting")
ok(LW._S["server"].server_address[0] == "127.0.0.1", "never reachable from another computer")
bad = tempfile.mkdtemp(prefix="lakaybad")
shutil.copy(os.path.join(tmp, "clavis.json"), bad)
with open(os.path.join(bad, "clavis.html"), "wb") as f:
    f.write(page[:-1] + b"y")
ok(LW.clavis_checked(bad) is None and LW.clavis_checked(tmp) == page, "a page changed by a single letter is not opened")

print("5. hello: the browser's start, with Clavis")
w2 = Win(); LW.attach(w2); LW._S["host"] = Host()
route(w2, "lakay.web", {"fn": "hello", "args": [{"who": "f00d", "night": True, "lang": "fr"}], "id": 1}, "1")
a = answers(w2, 1)
ok(a and a[0][1] and a[0][2].get("ok") is True and a[0][2].get("clavis") == url, "hello answers, and names Clavis's address")
ok(("theme", {"night": True, "pages": "auto"}) in LW._S["host"].calls and LT.PROFILE["who"] == "f00d", "the night and the person, as the page told")

print("6. the program around it")
app = open(os.path.join(DESK, "emporium_app.py"), encoding="utf-8").read()
ok(app.index("lakay_web.install(") < app.index("webview.create_window(") < app.index("web.attach(window)") < app.index("webview.start(**kw)"),
   "the route is laid before the window is made, and the window given before it starts")
ok("evaluate_js(" not in re.sub(r"#.*", "", open(os.path.join(DESK, "lakay_web.py"), encoding="utf-8").read()), "lakay_web.py never answers with evaluate_js")
for spec in ("windows/emporium.spec", "mac/emporium-mac.spec"):
    s = open(os.path.join(DESK, spec), encoding="utf-8").read()
    ok("'clavis.html'" in s and "'clavis.json'" in s and "'lakay_web'" in s and "'lakay_tabs'" in s, spec + ": Clavis's page, its check, and the browser's two parts are in the program")

print("7. Build 30: Clavis's bridge, lent to Clavis's tab alone")
ok(LT.CLAVIS["url"] == url, "hello tells the tabs Clavis's address")
js_t, js_f = LT.clavis_js(True), LT.clavis_js(False)
ok(('L.port!=="%d"' % port) in js_t and 'L.pathname!=="/clavis.html"' in js_t and 'L.hostname!=="127.0.0.1"' in js_t and 'L.protocol!=="http:"' in js_t
   and "P=true" in js_t and "P=false" in js_f, "its script acts on Clavis's own address alone, and says whether this computer's tabs can be private")
ok(not any(x in js_t for x in ("eval(", "Function(", "postMessage", "messageHandlers", "XMLHttpRequest", "fetch(")),
   "it opens no channel of its own: no message to the program, nothing fetched, no eval")
keep = LT.CLAVIS["url"]; LT.CLAVIS["url"] = ""
ok(LT.clavis_js(True) == "" and not LT.is_clavis(url), "with no Clavis served, no script and no Clavis tab")
LT.CLAVIS["url"] = keep
others = ["http://127.0.0.1:%d/other.html" % port, "http://localhost:%d/clavis.html" % port, "https://127.0.0.1:%d/clavis.html" % port,
          "http://127.0.0.1:%d/clavis.html" % (port + 1), "http://x:y@127.0.0.1:%d/clavis.html" % port, "https://example.com/clavis.html", ""]
ok(LT.is_clavis(url) and LT.is_clavis(url + "#travel") and LT.is_clavis(url + "?q=a") and not any(LT.is_clavis(o) for o in others),
   "Clavis's tab is the one showing Clavis's page at its own address; any other address, name, port or page is not")
FARE = "https://www.google.com/travel/flights?q=Flights%20from%20LHR%20to%20PAP%20on%202027-02-06"
def mark(what, page):
    return "https://lakay.invalid/%s?u=%s" % (what, urllib.parse.quote(page, safe=""))
ok(LT.clavis_asks("https://example.com/") is None and LT.clavis_asks(url) is None and LT.clavis_asks(FARE) is None, "any other address is no ask")
ok(LT.clavis_asks(mark("private", FARE)) == ("private", FARE) and LT.clavis_asks(mark("open", FARE)) == ("open", FARE)
   and LT.clavis_asks(mark("outside", FARE)) == ("outside", FARE), "its three asks, each with the page exactly as Clavis gave it")
bad = [mark("eval", FARE), mark("private", "javascript:alert(1)"), mark("private", "file:///etc/passwd"), "https://lakay.invalid/private",
       mark("private", "https://x.example/" + "a" * (LT.TAB_MAX_URL + 10))]
ok(all(LT.clavis_asks(b) == ("", "") for b in bad), "an ask not known, a script, a file, no page, or a page too long: nothing to open")

class FakeCore:
    def __init__(self, src): self.Source = src
class FakeWV:
    def __init__(self, src): self.CoreWebView2 = FakeCore(src)
class FakeHost:
    def __init__(self): self.views, self.private_tabs, self.asked = {}, set(), []
    def open_for_clavis(self, page, private): self.asked.append((page, private)); return 9
class Args:
    def __init__(self, uri): self.Uri, self.Handled = uri, False
    def GetDeferral(self): raise AssertionError("a window was made for the ask")
outside = []
LT.open_url = lambda u: outside.append(u) or True
def settle(wait=10.0):
    """until every ask the program took has been carried out (each on a thread of its own, "app-clavis"), however slow the computer"""
    t0 = time.time()
    while time.time() - t0 < wait and any(t.name == "app-clavis" and t.is_alive() for t in threading.enumerate()):
        time.sleep(0.02)
wt = LT._WinTabs.__new__(LT._WinTabs)
wt.host = FakeHost()
wt.host.views = {5: (FakeWV(url + "#travel"), None), 6: (FakeWV("https://evil.example/"), None), 7: (FakeWV(url), None)}
wt.host.private_tabs = {7}
a1 = Args(mark("private", FARE)); wt._new(a1, 5); settle()
ok(a1.Handled is True and wt.host.asked == [(FARE, True)], "Windows: Clavis's tab asks for a private tab: no window at the ask's address, the page in a private tab")
a2 = Args(mark("open", FARE)); wt._new(a2, 5); settle()
ok(a2.Handled is True and wt.host.asked[-1] == (FARE, False), "with Travel's switch off, an ordinary tab")
a3 = Args(mark("open", FARE)); wt._new(a3, 7); settle()
ok(wt.host.asked[-1] == (FARE, True), "a page asked from Clavis in a private tab is private too")
a4 = Args(mark("outside", FARE)); wt._new(a4, 5); settle()
ok(a4.Handled is True and outside == [FARE] and len(wt.host.asked) == 3, "In your browser (Clavis's Display): the computer's own browser, and no tab")
n = len(wt.host.asked)
a5 = Args(mark("private", FARE)); wt._new(a5, 6)
a6 = Args(mark("private", FARE)); wt._new(a6, 99)
a7 = Args(mark("eval", FARE)); wt._new(a7, 5)
settle()
ok(a5.Handled and a6.Handled and a7.Handled and len(wt.host.asked) == n and outside == [FARE],
   "the same ask from another site's tab, from no tab, or an ask not known: nothing opens, anywhere")

class O:
    def __init__(self, **k): self.__dict__.update(k)
def mac_wv(src, persistent=True):
    return O(URL=lambda: O(absoluteString=lambda: src), configuration=lambda: O(websiteDataStore=lambda: O(isPersistent=lambda: persistent)))
def action(proto="http", host="127.0.0.1", p=port):
    return O(sourceFrame=lambda: O(securityOrigin=lambda: O(protocol=lambda: proto, host=lambda: host, port=lambda: p)))
def broken():
    raise RuntimeError("no frame")
mt = LT._MacTabs.__new__(LT._MacTabs)
mt.host = FakeHost()
mt.clavis(mac_wv(url), action(), mark("private", FARE)); settle()
ok(mt.host.asked == [(FARE, True)], "the Mac: Clavis's own page asks: the page in a private tab")
mt.clavis(mac_wv(url, persistent=False), action(), mark("open", FARE)); settle()
ok(mt.host.asked[-1] == (FARE, True), "from Clavis in a private tab, private still")
n = len(mt.host.asked)
mt.clavis(mac_wv("https://evil.example/"), action(), mark("private", FARE))
mt.clavis(mac_wv(url), action("https", "evil.example", 443), mark("private", FARE))
mt.clavis(mac_wv(url), O(sourceFrame=broken), mark("private", FARE))
settle()
ok(len(mt.host.asked) == n, "another site's tab, another site's frame inside Clavis's tab, or a frame that cannot be told: nothing opens")
src = open(os.path.join(DESK, "lakay_tabs.py"), encoding="utf-8").read()
ok(src.index("self.tabs.clavis(wv, action, s)") < src.index("return self.tabs.adopt(config, s)") and "if clavis_asks(s) is not None:" in src,
   "the Mac: the ask is taken before WebKit's own window would be made, and no window is handed back for it")
ok("initWithSource_injectionTime_forMainFrameOnly_(cj, start, True)" in src and "AddScriptToExecuteOnDocumentCreatedAsync(clavis_js(self.private_ok))" in src,
   "the bridge's script is given at the start of each page in a tab (on the Mac, to the tab's own page, not its frames)")

class N:
    def __init__(self, priv): self.priv, self.made, self.shown = priv, [], []
    def features(self): return {"private": self.priv}
    def create(self, tid, u): self.made.append((tid, u))
    def show(self, tid, hidden=False): self.shown.append(tid)
w3 = Win()
th = LT.TabHost(w3, 1); th.native = N(True)
tid = th.open_for_clavis(FARE, True)
def told(w):
    return [json.loads(c[len("window.AppTabs&&AppTabs.native("):-len(");void 0")]) for c in w.js if c.startswith("window.AppTabs&&AppTabs.native(")]
t0 = time.time()
while time.time() - t0 < 10 and not any(e.get("t") == "new" for e in told(w3)):
    time.sleep(0.02)
pushed = told(w3)
ok(tid and th.native.made == [(tid, FARE)] and tid in th.private_tabs and th.info[tid]["private"] is True and th.active == tid and th.native.shown[-1] == tid,
   "the program opens the page itself, in a private tab, and shows it")
ok({"t": "new", "id": tid, "url": FARE, "active": True, "loading": True, "private": True} in pushed,
   "and tells Lakay's page of the new private tab, as it tells of a page's own new window")
th2 = LT.TabHost(Win(), 1); th2.native = N(False)
ok(th2.open_for_clavis(FARE, True) == 0 and th2.native.made == [], "where this computer's tabs cannot keep nothing, no tab is opened and called private")

print("\n%d passed, %d failed" % (passed, failed))
sys.exit(1 if failed else 0)
