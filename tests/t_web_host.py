# LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
"""Build 28: the desktop program's half of Lakay's browser (desktop/lakay_web.py, desktop/lakay_tabs.py). The platforms' own web views
are stood in for here. GitHub's Windows and Mac computers only open the real program once (release/workflows/mac.yml,
.github/workflows/windows.yml); a real site in a real tab is still to be tried there. Build 30: Clavis's bridge, lent to Clavis's
tab alone (section 7; tests/t_build30.js tries its script on Clavis's own page). Build 35: a hand on a shown tab is use of Lakay
(section 8): the look with stand-ins on every computer; on Windows (GitHub's Windows computer runs this test before it builds the
program) the computer's own count of its last use, and whether a window of this program is in front, are read for real. Build 40:
the reminders' desktop alerts (section 9), with stand-ins for the Mac's Dock and Windows's forms on every computer, and on Windows,
Windows's own notice and taskbar for real (release/workflows/mac.yml tries the Mac's own Dock before it builds the app).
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
LW._USE["read"] = False   # Build 35's look is tried in part 8, with stand-ins; until then the page's hello does not begin it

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

print("8. Build 35: a hand on a shown tab is use of Lakay (the owner's answer, 24 December 2026: \"Count tabs too\")")
swift = open(os.path.join(HERE, "..", "packages", "ios", "Shell", "DeskView.swift"), encoding="utf-8").read()
java = open(os.path.join(HERE, "..", "packages", "fire", "src", "app", "emporium", "shell", "ShellActivity.java"), encoding="utf-8").read()
ok(('webView.evaluateJavaScript("%s",' % LW.USED_JS) in swift and ('static final String USED_JS = "%s";' % LW.USED_JS) in java and "w.touched()" in LW.USED_JS,
   "the program's call to Lakay's page is the very one the iPhone, iPad and Fire apps make (Build 34)")
ok(LW.USE_EVERY == 5.0, "the program looks every five seconds, as the apps tell the page at most once every five seconds")


class Shown:
    """the tab host as the look sees it: the tab in front of the page (0: Lakay's own page), the tabs open, and whether a sheet of
    Lakay's has set the tab aside"""
    def __init__(self): self.active, self.info, self.lowered = 0, {}, False
w8 = Win(); LW.attach(w8); h8 = Shown(); LW._S["host"] = h8
closing = [False]
w8.events.closing.is_set = lambda: closing[0]
asked, now8 = [], {"idle": 1.0, "front": True}
def idle8():
    asked.append("idle"); return now8["idle"]
def front8():
    asked.append("front"); return now8["front"]
def told():
    return sum(1 for c in w8.js if c == LW.USED_JS)
LW._USE["read"] = (idle8, front8)
ok(LW.use_look(5.0) is False and asked == [] and told() == 0, "no tab shown (Lakay's own page in front of its tabs): nothing is read, and the page is not told")
h8.info, h8.active = {7: {}}, 7
ok(LW.use_look(5.0) is True and told() == 1 and asked == ["front", "idle"] and w8.js[-1] == LW.USED_JS,
   "a site's tab shown, Lakay in front, the keys or pointer used a second ago: the page is told, once, with run_js")
ok(LW.use_look(0.5) is False and told() == 1, "used a second ago, the last look half a second ago: not told twice for the same use")
now8["idle"] = 7.0
ok(LW.use_look(5.0) is False and told() == 1, "the keys and pointer not used since the last look: not told")
now8.update(idle=1.0, front=False); asked.clear()
ok(LW.use_look(5.0) is False and told() == 1 and asked == ["front"], "another program in front: not told, and the time is not even read")
now8["front"] = True; h8.lowered = True
ok(LW.use_look(5.0) is False and told() == 1, "the tab set aside under a sheet of Lakay's (the page then feels the hand itself): not told")
h8.lowered = False; h8.active = 8
ok(LW.use_look(5.0) is False and told() == 1, "a tab no longer open: not told")
h8.active = 7
for v in (None, -1.0):
    now8["idle"] = v
    ok(LW.use_look(5.0) is False and told() == 1, "the computer gave %s: not told" % ("no answer" if v is None else "a time that cannot be"))
now8["idle"] = 1.0; closing[0] = True
ok(LW.use_look(5.0) is False and told() == 1, "Lakay's window closing: not told")
closing[0] = False
LW._S["window"] = None
ok(LW.use_look(5.0) is False and told() == 1, "no window of Lakay's: never told")
LW.attach(w8)
LW._USE["read"] = False
ok(LW.use_look(5.0) is False and told() == 1, "a computer whose last use cannot be read: never told")

hh = Host(); hh.active, hh.lowered = 0, False
LW._S["host"] = hh
LW._USE.update(read=(idle8, front8), thread=None, every=0.05)
route(w8, "lakay.web", {"fn": "hello", "args": [{"who": "", "night": False}], "id": 81}, "81")
answers(w8, 1)
t0 = time.time()
while time.time() - t0 < 3 and LW._USE["thread"] is None:
    time.sleep(0.02)
th8 = LW._USE["thread"]
ok(th8 is not None and th8.name == "lakay-use" and th8.daemon and th8.is_alive(),
   "the look begins when the page first opens its tabs (hello), on a thread of its own, which ends with the program")
n0 = told(); time.sleep(0.4)
ok(told() == n0, "while no tab is shown, the look tells nothing")
hh.info, hh.active = {7: {}}, 7
now8.update(idle=0.0, front=True)
time.sleep(0.6)
ok(told() - n0 >= 3, "a tab shown and the computer in use: the page is told at each look (%d times in six tenths of a second, with a look every twentieth here)" % (told() - n0))
route(w8, "lakay.web", {"fn": "hello", "args": [{"who": "", "night": False}], "id": 82}, "82")
answers(w8, 2)
time.sleep(0.1)
ok(LW._USE["thread"] is th8 and sum(1 for t in threading.enumerate() if t.name == "lakay-use") == 1, "the page saying hello again begins no second look")
def broken8():
    raise RuntimeError("no answer")
logged.clear()
LW._USE["read"] = (idle8, broken8)
time.sleep(0.4)
ok(sum("did not go through" in t for t in logged) == 1 and th8.is_alive(), "a look that fails is noted once in the program's log, and the looks go on")
LW._USE["read"] = (idle8, front8)
n1 = told(); time.sleep(0.3)
ok(told() > n1, "and the next looks tell the page again")
hh.active = 0
time.sleep(0.15)
n2 = told(); time.sleep(0.3)
ok(told() == n2, "the tab put away (Lakay's page in front again, or Lakay locked and every tab closed): the look tells nothing")
LW._USE["every"] = 3600.0

real = LW.use_readers()
if sys.platform in ("win32", "darwin"):
    ok(real is not None, "this computer's own count can be read (%s)" % sys.platform)
    idle_r, front_r = real if real else (lambda: None, lambda: None)
    a = idle_r()
    ok(isinstance(a, float) and a >= 0, "seconds since this computer's keys or pointer were last used, as it counts them: %s" % a)
    f = front_r()
    ok(isinstance(f, bool), "whether a window of this program is in front: %s (this test opens no window of its own here)" % f)
    if sys.platform == "win32":
        import ctypes
        from ctypes import wintypes as wt

        class MOUSEINPUT(ctypes.Structure):
            _fields_ = [("dx", wt.LONG), ("dy", wt.LONG), ("mouseData", wt.DWORD), ("dwFlags", wt.DWORD), ("time", wt.DWORD), ("dwExtraInfo", ctypes.c_size_t)]

        class INPUT(ctypes.Structure):
            _fields_ = [("type", wt.DWORD), ("mi", MOUSEINPUT)]   # the mouse's part is the largest of the three Windows names
        u8 = ctypes.WinDLL("user32")
        u8.SendInput.restype, u8.SendInput.argtypes = wt.UINT, [wt.UINT, ctypes.POINTER(INPUT), ctypes.c_int]
        u8.GetForegroundWindow.restype, u8.GetForegroundWindow.argtypes = wt.HWND, []
        u8.GetAncestor.restype, u8.GetAncestor.argtypes = wt.HWND, [wt.HWND, wt.UINT]
        time.sleep(1.2)
        before = idle_r()
        moves = (INPUT * 2)(INPUT(0, MOUSEINPUT(1, 0, 0, 1, 0, 0)), INPUT(0, MOUSEINPUT(-1, 0, 0, 1, 0, 0)))   # the pointer one step and back
        sent = u8.SendInput(2, moves, ctypes.sizeof(INPUT))
        time.sleep(0.2)
        after = idle_r()
        if sent == 2:
            secs = lambda v: "no answer" if v is None else "%.2f s" % v
            ok(after is not None and after < 1.0, "Windows: the pointer moved one step and back is in the count at once (%s before, %s after)" % (secs(before), secs(after)))
        else:
            print("NOTE Windows would not take a move of the pointer from this test (%d of 2); that reading was not tried" % sent)
        try:
            import tkinter
            tk = tkinter.Tk()
            tk.title("Lakay test window"); tk.geometry("240x120+40+40")
            tk.update(); tk.deiconify(); tk.lift(); tk.attributes("-topmost", True); tk.focus_force(); tk.update()
            mine = u8.GetAncestor(tk.winfo_id(), 2)
            t0 = time.time()
            while time.time() - t0 < 3 and u8.GetAncestor(u8.GetForegroundWindow() or 0, 2) != mine:
                tk.update(); time.sleep(0.05)
            if mine and u8.GetAncestor(u8.GetForegroundWindow() or 0, 2) == mine:
                ok(front_r() is True, "Windows: with a window of this program in front, this program is the one in front")
            else:
                print("NOTE Windows would not bring this test's window in front here; that reading was not tried")
            tk.destroy()
        except Exception as e:
            print("NOTE no window could be made here (%s); that reading was not tried" % e)
else:
    ok(real is None, "a computer that is neither Windows nor a Mac (%s): nothing is read, and no look begins" % sys.platform)


print("9. Build 40: the reminders' desktop alerts (the owner's answer, 25 December 2026: \"All of D2 to D7\")")
# The page asks (36-desk-alerts.js); here the program's half is tried with stand-ins for the Mac's AppKit and Windows's forms on every
# computer, and on GitHub's Windows computer, where this test runs before the program is built, with Windows's own notice and taskbar.
ok(LW.OPS.get("alert") is LW.op_alert, "the page's call \"alert\" is one the route takes")
SECRET9 = "Pay the rice supplier"
real_platform = LW._platform


class Tile:
    def __init__(self): self.badges = []
    def setBadgeLabel_(self, s): self.badges.append(s)
class MacApp:
    def __init__(self): self.tile, self.active, self.hops = Tile(), True, []
    def dockTile(self): return self.tile
    def isActive(self): return self.active
    def requestUserAttention_(self, k): self.hops.append(k)
mac_app = MacApp()
later = []
appkit = types.ModuleType("AppKit"); appkit.NSApplication = types.SimpleNamespace(sharedApplication=lambda: mac_app)
pyobjc = types.ModuleType("PyObjCTools"); helper = types.ModuleType("PyObjCTools.AppHelper"); helper.callAfter = lambda f: later.append(f); pyobjc.AppHelper = helper
saved9 = {k: sys.modules.get(k) for k in ("AppKit", "PyObjCTools", "PyObjCTools.AppHelper")}
sys.modules.update({"AppKit": appkit, "PyObjCTools": pyobjc, "PyObjCTools.AppHelper": helper})
LW._platform = lambda: "darwin"
def mac(o):
    later.clear(); r = LW.op_alert(o)
    for f in later: f()   # the Mac's main thread, where AppKit is used
    return r
ok(mac({"n": 3, "due": False, "say": False, "title": "Lakay", "body": ""}) is True and mac_app.tile.badges[-1] == "3" and not mac_app.hops and len(later) == 1,
   "the Mac: 3 reminders wait: the number 3 on Lakay's icon in the Dock, set on the Mac's main thread, and no hop")
mac_app.active = False
ok(mac({"n": 3, "due": True}) is True and mac_app.hops == [LW.NSInformationalRequest] and LW.NSInformationalRequest == 10,
   "a reminder comes due with another program in front: the icon hops once (an informational request, not the critical one that hops until answered)")
mac_app.active = True; mac_app.hops.clear()
ok(mac({"n": 3, "due": True}) is True and not mac_app.hops, "with Lakay in front: no hop (Lakay's own ring and toast say it)")
ok(mac({"n": 0}) is True and mac_app.tile.badges[-1] == "", "none waiting, or the books locked: the number is taken away")
ok(mac({"n": 5000}) is True and mac_app.tile.badges[-1] == "999" and mac({"n": "x"}) is True and mac_app.tile.badges[-1] == "" and mac(None) is True and mac_app.tile.badges[-1] == "",
   "a count that cannot be is kept within 0 and 999, and anything else is none")
ok(mac({"n": 2, "say": True, "body": SECRET9}) is True and all(SECRET9 not in str(b) for b in mac_app.tile.badges), "the Mac shows no words at all, whatever is sent")
logged.clear()
appkit.NSApplication = types.SimpleNamespace(sharedApplication=lambda: (_ for _ in ()).throw(RuntimeError("no Dock")))
ok(mac({"n": 1}) is True and sum("Dock" in t for t in logged) == 1, "a Mac that will not answer: noted in the program's log, and nothing breaks")
appkit.NSApplication = types.SimpleNamespace(sharedApplication=lambda: mac_app)


class Handle:
    def ToInt64(self): return 4242
class Form:
    def __init__(self): self.calls, self.Handle, self.Icon = [], Handle(), "form icon"
    def BeginInvoke(self, a): self.calls.append(a); a()
seen9 = {"notice": [], "flash": []}
real_notice, real_flash = LW.win_notice, LW.win_flash
LW.win_notice = lambda form, title, body: seen9["notice"].append((title, body))
LW.win_flash = lambda form: seen9["flash"].append(form)
system = types.ModuleType("System"); system.Action = lambda f: f
saved9["System"] = sys.modules.get("System"); sys.modules["System"] = system
LW._platform = lambda: "win32"
form9 = Form(); w9 = Win(); w9.native = form9; LW.attach(w9)
front9 = [False]
LW._ALERT["front"] = lambda: front9[0]
ok(LW.op_alert({"n": 0, "due": False, "say": True, "title": "Lakay", "body": "2 reminders wait."}) is True and seen9["notice"] == [("Lakay", "2 reminders wait.")] and not seen9["flash"]
   and len(form9.calls) == 1, "Windows: the summary is a notice from Lakay at the corner of the screen, made on the window's own thread, and the taskbar is not lit")
ok(LW.op_alert({"due": True, "say": True, "body": "A reminder is due."}) is True and seen9["notice"][-1] == ("Lakay", "A reminder is due.") and seen9["flash"] == [form9],
   "a reminder comes due with another program in front: the notice, and Lakay's key on the taskbar lit")
seen9["notice"].clear(); seen9["flash"].clear(); front9[0] = True
ok(LW.op_alert({"due": True, "say": False, "body": ""}) is True and not seen9["notice"] and not seen9["flash"], "with Lakay in front: neither")
ok(LW.op_alert({"say": False, "body": SECRET9}) is True and not seen9["notice"], "words sent with no notice asked for are never shown")
ok(LW.op_alert({"say": True, "title": "  Lakay\n\n<b>", "body": "x" * 500}) is True and seen9["notice"][-1] == ("Lakay <b>", "x" * 160),
   "a notice's words are one line each, cut to 60 and 160 characters (Windows shows them as plain words)")
LW._S["window"] = None
ok(LW.op_alert({"say": True, "body": "One reminder waits."}) is False, "no window of Lakay's: nothing is shown")
LW.attach(w9)
LW._platform = lambda: "linux"
ok(LW.op_alert({"n": 1, "say": True, "body": "One reminder waits."}) is False, "a computer that is neither (the page offers nothing there): nothing is done")
LW.win_notice, LW.win_flash, LW._platform = real_notice, real_flash, real_platform
for k, v in saved9.items():
    if v is None:
        sys.modules.pop(k, None)
    else:
        sys.modules[k] = v
LW._ALERT["front"] = None
src9 = open(os.path.join(DESK, "lakay_web.py"), encoding="utf-8").read()
ok("ShowBalloonTip(10000, title, body," in src9 and "FLASHW_TRAY | FLASHW_TIMERNOFG" in src9 and "setBadgeLabel_" in src9,
   "the program's own calls are the ones named: Windows's notice and taskbar, the Mac's Dock")

if sys.platform == "win32":
    # Windows's own notice and taskbar, for real, on a hidden window of this test's own (GitHub's Windows computer)
    try:
        import clr
        clr.AddReference("System.Windows.Forms"); clr.AddReference("System.Drawing")
        from System.Windows.Forms import Form as WinForm, Application
        f9 = WinForm(); f9.ShowInTaskbar = True; f9.Opacity = 0.0; f9.Show(); Application.DoEvents()
        ni9 = LW.win_notice(f9, "Lakay", "This is Lakay's test notice.")
        Application.DoEvents()
        ok(ni9 is not None and bool(ni9.Visible) and ni9.Text == "Lakay" and ni9.Icon is not None,
           "Windows: Lakay's notice is shown, with Lakay's name and its icon, at the corner of the screen")
        ok(LW.win_notice(f9, "Lakay", "And a second one.") is ni9, "a second notice uses the same small icon (no icons are left behind)")
        ok(LW.win_flash(f9) is True, "Windows: the taskbar's key is told to light up until the window comes in front (FlashWindowEx)")
        ni9.Visible = False; ni9.Dispose(); LW._ALERT["icon"] = None
        f9.Close(); Application.DoEvents()
    except Exception as e:
        ok(False, "Windows's own notice and taskbar could not be tried: %s" % e)

print("\n%d passed, %d failed" % (passed, failed))
sys.exit(1 if failed else 0)
