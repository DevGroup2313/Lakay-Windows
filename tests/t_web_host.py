# LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
"""Build 28: the desktop program's half of Lakay's browser (desktop/lakay_web.py, desktop/lakay_tabs.py). The platforms' own web views
are stood in for here. GitHub's Windows and Mac computers only open the real program once (release/workflows/mac.yml,
.github/workflows/windows.yml); a real site in a real tab is still to be tried there.
    python3 -I tests/t_web_host.py"""
import hashlib, http.client, json, os, re, shutil, subprocess, sys, tempfile, threading, time, types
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

print("\n%d passed, %d failed" % (passed, failed))
sys.exit(1 if failed else 0)
