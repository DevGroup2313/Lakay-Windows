# LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
"""Build 39: the window opens at the size it was left at (desktop/emporium_app.py: _window_file, _window_start, _window_keep,
Ingenium's recipe), and on a Mac the coin is the Dock's picture and each copy's own icon (show_seal_in_dock, give_bundle_its_seal,
_seal_shortcuts, Ingenium's recipe). pywebview's window and screens are stood in for; the seal's AppKit calls run only on a Mac
with macOS 26, so here it is checked that they do nothing elsewhere, and that the program and its Mac build carry what they need.
GitHub's Windows computer runs this test before it builds the program (.github/workflows/windows.yml).
    python3 -I tests/t_window_seal.py"""
import json, os, re, shutil, sys, tempfile, threading, time, types
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
DESK = os.path.join(ROOT, "desktop")
passed = failed = 0


def ok(c, msg):
    global passed, failed
    print(("PASS " if c else "FAIL ") + msg)
    passed += bool(c)
    failed += (not c)


sys.path.insert(0, DESK)
import emporium_app as EA

tmp = tempfile.mkdtemp(prefix="lakaywin")
EA.data_root = lambda: tmp               # the program's own folder, stood in for
WF = os.path.join(tmp, "window.json")


class Screen:
    def __init__(self, w, h):
        self.width, self.height = w, h


def webview_with(*screens):
    m = types.SimpleNamespace()
    m.screens = list(screens)
    return m


class NoScreens:
    @property
    def screens(self):
        raise RuntimeError("no display")


def kept():
    try:
        with open(WF, encoding="utf-8") as fh:
            return json.load(fh)
    except Exception:
        return None


def put(o):
    with open(WF, "w", encoding="utf-8") as fh:
        fh.write(o if isinstance(o, str) else json.dumps(o))


# 1. The first size, with no size kept yet: most of the screen (86 per cent), never under Lakay's own first size, never over the screen
for f in (WF,):
    if os.path.exists(f):
        os.remove(f)
ok(EA._window_start(webview_with(Screen(1728, 1117))) == (1486, 960),
   "no size kept: on a 16-inch MacBook Pro's screen (1728 by 1117 points) it opens at 1486 by 960, 86 per cent of it")
ok(EA._window_start(webview_with(Screen(1920, 1080))) == (1651, 928),
   "no size kept: on a 1920 by 1080 screen it opens at 1651 by 928")
ok(EA._window_start(webview_with(Screen(1280, 800))) == (1280, 800),
   "no size kept: on a small screen (1280 by 800) it fills the screen and no more")
ok(EA._window_start(NoScreens()) == (EA.DEFAULT_WIDTH, EA.DEFAULT_HEIGHT),
   "no size kept and no screen known: Lakay's own first size, %d by %d" % (EA.DEFAULT_WIDTH, EA.DEFAULT_HEIGHT))
ok((EA.DEFAULT_WIDTH, EA.DEFAULT_HEIGHT, EA.MIN_WIDTH, EA.MIN_HEIGHT) == (1280, 820, 380, 560),
   "Lakay's first size and least size are unchanged (1280 by 820; 380 by 560)")

# 2. A size kept: it is the size the window opens at; a size left on a larger display still fits this one
put({"w": 1500, "h": 950})
ok(EA._window_start(webview_with(Screen(1728, 1117))) == (1500, 950), "a kept size of 1500 by 950 is the size it opens at")
ok(EA._window_start(webview_with(Screen(1440, 900))) == (1440, 900),
   "a kept size larger than this screen (1500 by 950 on 1440 by 900) is cut to the screen")
put({"w": 200, "h": 950})
ok(EA._window_start(webview_with(Screen(1728, 1117))) == (1486, 960), "a kept size under the least size is not used")
put("{not json")
ok(EA._window_start(webview_with(Screen(1728, 1117))) == (1486, 960), "a kept size that cannot be read is not used")
os.remove(WF)


# 3. Keeping the size: a moment after the window last changed, whole, never a minimised window, and once more as it closes
class Ev:
    def __init__(self):
        self.handlers, self._set = [], threading.Event()

    def __iadd__(self, fn):
        self.handlers.append(fn)
        return self

    def fire(self, *a):
        for fn in list(self.handlers):
            fn(*a)

    def set(self):
        self._set.set()

    def wait(self, t=None):
        return self._set.wait(t)

    def is_set(self):
        return self._set.is_set()


class Win:
    def __init__(self, w, h):
        self.width, self.height = w, h
        self.events = types.SimpleNamespace(resized=Ev(), closing=Ev(), shown=Ev(), loaded=Ev())


def settle(s=1.3):
    time.sleep(s)


start = (1486, 960)
win = Win(1486, 960 + 28)      # as on a Mac whose web view reported the title bar too (28 points)
EA._window_keep(win, start)
ok(len(win.events.resized.handlers) == 1 and len(win.events.closing.handlers) == 1,
   "the window's resizing and closing are each heard once")
win.events.shown.set()
settle(0.9)                   # the title bar is measured 0.6 s after the window shows
win.width, win.height = 1600, 1028
win.events.resized.fire(1600, 1028)
ok(kept() is None, "nothing is written while the window is still changing")
settle()
ok(kept() == {"w": 1600, "h": 1000}, "0.8 s after the last change the size is kept, the title bar taken off: %r" % (kept(),))
ok(EA._window_start(webview_with(Screen(1728, 1117))) == (1600, 1000), "and the next start opens at it: no growth from start to start")
win.width, win.height = 160, 28
win.events.resized.fire(160, 28)
settle()
ok(kept() == {"w": 1600, "h": 1000}, "a minimised window (160 by 28) is never kept")
for w in (1610, 1620, 1630, 1640):
    win.width, win.height = w, 1048
    win.events.resized.fire(w, 1048)
    time.sleep(0.1)
settle()
ok(kept() == {"w": 1640, "h": 1020}, "a drag of many changes keeps only its last size: %r" % (kept(),))
win.width, win.height = 1700, 1078
win.events.resized.fire(1700, 1078)
win.events.closing.fire()      # closed at once, before the 0.8 s are over
ok(kept() == {"w": 1700, "h": 1050}, "a size changed just before the window closes is kept as it closes: %r" % (kept(),))
settle()
ok(kept() == {"w": 1700, "h": 1050}, "and nothing changes it after the window has closed")
ok(not os.path.exists(WF + ".tmp"), "the size is written whole: no half-written file is left beside it")

win2 = Win(1300, 900)           # Windows, and pywebview 6 on a Mac, report the size they were asked for
os.remove(WF)
EA._window_keep(win2, (1300, 900))
win2.events.shown.set()
settle(0.9)
win2.width, win2.height = 1350, 910
win2.events.resized.fire(1350, 910)
settle()
ok(kept() == {"w": 1350, "h": 910}, "where the window reports the size it was opened at, the size is kept as it is: %r" % (kept(),))

win3 = Win(1300, 900)           # a title bar measured as more than 80 points is no title bar: nothing is taken off
os.remove(WF)
EA._window_keep(win3, (1300, 900))
win3.width, win3.height = 1300, 1000
win3.events.shown.set()
settle(0.9)
win3.events.resized.fire(1300, 1000)
settle()
ok(kept() == {"w": 1300, "h": 1000}, "a difference over 80 points at the first showing is not taken for a title bar: %r" % (kept(),))

# 4. The seal: nothing happens away from a Mac with macOS 26; on any computer a failure is written down, never raised
ok(EA.show_seal_in_dock() is None and EA.give_bundle_its_seal() is None, "away from a Mac the seal's two steps do nothing")
real_platform = sys.platform
try:
    sys.platform = "darwin"
    EA.show_seal_in_dock("no-such-picture.icns")
    EA.give_bundle_its_seal()       # here os.uname() is not Darwin 25 or later, so it stops at once
    ok(True, "on a Mac without AppKit, a picture or macOS 26, neither step raises")
finally:
    sys.platform = real_platform
ok(EA.SEAL == "emporium.icns" and os.path.isfile(os.path.join(DESK, "mac", EA.SEAL)),
   "the seal is the Mac icon itself, desktop/mac/emporium.icns, unchanged")

# 5. What the program and its Mac build carry
src = open(os.path.join(DESK, "emporium_app.py"), encoding="utf-8").read()
main = src[src.index("def main():"):]
ok(re.search(r"start_w, start_h = _window_start\(webview\)", main) and "width=start_w, height=start_h" in main,
   "the window is made at the size _window_start gives")
ok("_window_keep(window, (start_w, start_h))" in main, "and its size is kept from its first showing")
i_seal, i_start = main.find("give_bundle_its_seal()"), main.find("webview.start(**kw)")
ok(0 < main.find("show_seal_in_dock()") < i_seal < i_start, "on a Mac the Dock and the bundle are given the seal before the window starts")
spec = open(os.path.join(DESK, "mac", "emporium-mac.spec"), encoding="utf-8").read()
ok("(os.path.join(SPECPATH, 'emporium.icns'), '.')" in spec, "the Mac build puts emporium.icns beside the program, where resource_path finds it")
ok(spec.count("icon=os.path.join(SPECPATH, 'emporium.icns')") == 2, "and the app's own icon is still emporium.icns")
wf = open(os.path.join(ROOT, "release", "workflows", "mac.yml"), encoding="utf-8").read()
z = wf[wf.index("- name: Zip the app"):]
ok(z.index("codesign --verify --deep --strict dist/Lakay.app") < z.index("ditto -c -k --sequesterRsrc --keepParent dist/Lakay.app"),
   "the Mac build checks the app's seal (codesign) just before it zips it, after any custom icon from the test opening is taken out")
ok("Icon\"$'\\r'" in z and "xattr -d com.apple.FinderInfo dist/Lakay.app" in z, "a custom icon the test opening gave the copy is taken out")
ok("rm -rf" not in z, "the zip step deletes nothing else")

shutil.rmtree(tmp, ignore_errors=True)
print("%d passed, %d failed" % (passed, failed))
sys.exit(1 if failed else 0)
