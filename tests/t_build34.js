/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 34 test: touches in a site's or Clavis's view hold off Lakay's idle lock on the iPhone, the iPad and the Fire tablet. The
   owner's answer (24 December 2026), "Count touches in views", to "Should reading in a site's or Clavis's view on the phones hold off
   Lakay's idle lock?". The views lie over Lakay's page, so a hand in them never reached the page, and Lakay locked itself after the
   minutes set in Settings while a person was still reading there. Since this build the apps tell the page of a hand on a view over
   it, at most once every five seconds (packages/ios/Shell/DeskView.swift: LakayUseNotice and viewUsed; packages/fire/.../
   ShellActivity.java: dispatchTouchEvent, dispatchGenericMotionEvent and viewUsed), and the page counts it as use, as a touch on
   itself (E.web.touched, src/js/32-browser.js).
   1. for each app, stood in for as in t_build31, Lakay's page in the practice store, set in Settings to lock after five minutes,
      under Playwright's clock: with a site's view and Clavis's view open and no word from the app, as before this build, Lakay
      locks itself at five minutes, its welcome door comes back, and the views are told to close; then, with the app's own call (read from
      its source) each time a hand touches a view, Lakay is still open after eight and after thirteen minutes, and locks itself
      five minutes after the last touch
   2. the hook opens nothing: while the books are shut (at the welcome door, and after the lock) it counts nothing and the store
      stays locked; it asks nothing of the app, and leaves the page where it was
   3. the apps' sources: on the iPhone and the iPad, the notice follows a hand, the pointer and scrolling without taking them (it
      never recognizes a gesture of its own, never delays or cancels a touch, and lets every other gesture go on); it is on every
      view over Lakay, a site's and Clavis's, and is quiet once a view is forgotten; the Fire tablet counts only while a view lies
      over Lakay, and hands each touch on; both tell the page at most once every five seconds, by the device's running clock, with
      the same call; no site and no Clavis is given a way to the hook; the programs for Windows and the Mac do not call it (since
      Build 35 they do, from their look at a shown tab, with the same call: tests/t_build35.js)
   4. the terms (version 4 or later) and the privacy notice; the page's policy is Build 27's; no page error, and nothing fetched
      from outside
   What is not run here: iOS and Android. The Swift is compiled only on GitHub's Mac, when the apps are built; the Java was compiled
   here against Android's library (API 34) and AndroidX WebKit 1.9.0, and is built again on GitHub. No touch on a real device has
   been tried.
   Run: node tests/t_build34.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const { chromium } = require("./_agreed");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const PAGE = process.argv[2] || "file://" + path.join(ROOT, "app", "Lakay.html");
let failed = 0, passed = 0;
function ok(cond, what) { if (cond) { passed++; console.log("  ok   " + what); } else { failed++; console.log("  FAIL " + what); } }
const read = rel => fs.readFileSync(path.join(ROOT, rel), "utf8");
const POLICY27 = "default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; " +
  "media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'";
const MIN = 60000, SEC = 1000;

/* the apps' own call to Lakay's page, as their sources write it */
const swift = read("packages/ios/Shell/DeskView.swift"), java = read("packages/fire/src/app/emporium/shell/ShellActivity.java");
const IOS_JS = (/webView\.evaluateJavaScript\("(\(function\(\)\{[^"]*\}\)\(\))",\s*completionHandler: nil\)/.exec(swift.slice(swift.indexOf("func viewUsed()"))) || [])[1] || "";
const FIRE_JS = (/static final String USED_JS = "([^"]*)";/.exec(java) || [])[1] || "";

/* the apps, stood in for as in t_build31: their message handlers (the iPhone and the iPad) and their LakayShell bridge (the Fire
   tablet), each offering Clavis */
function iosApp() {
  window.__got = { clavis: [], views: [], browse: [] };
  window.webkit = { messageHandlers: {
    lakayBrowse: { postMessage(m) { window.__got.browse.push(JSON.parse(m)); } },
    lakayViews: { postMessage(m) { window.__got.views.push(JSON.parse(m)); } },
    lakayClavis: { postMessage(m) { window.__got.clavis.push(JSON.parse(m)); } }
  } };
}
function fireApp() {
  window.__got = { clavis: [], views: [], browse: [] };
  window.LakayShell = {
    browse(u, look, lang, priv) { window.__got.browse.push({ url: u, night: look === "night", lang, private: priv }); return true; },
    hasClavis() { return true; },
    clavis(q, look, lang, who) { window.__got.clavis.push({ q, night: look === "night", lang, who }); return true; },
    closeViews() { window.__got.views.push({ close: true }); },
    look(l) { window.__got.views.push({ look: l }); }
  };
}

(async () => {
  const browser = await chromium.launch();
  const errors = [], outside = [];
  ok(IOS_JS.length > 40 && IOS_JS === FIRE_JS && /w\.touched\(\)/.test(IOS_JS), "the iPhone's and iPad's app and the Fire tablet's make the same call to Lakay's page (" + IOS_JS + ")");

  const open = p => p.evaluate(() => E.books.isOpen === true && !!document.querySelector(".shell"));
  const got = p => p.evaluate(() => JSON.stringify(window.__got));
  /* the clock stops a second from now: from here on, time passes only as the test says */
  async function stop(p) { const now = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now + SEC); }
  async function into(p, label) {
    await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
    await p.waitForSelector(".shell", { timeout: 90000 });
    await p.evaluate(() => E.books.updateSettings({ lockMinutes: 5 }));
    await p.evaluate(() => E.ui.go("web")); await p.waitForTimeout(900);
    await p.evaluate(() => { for (const k in window.__got) window.__got[k].length = 0; window.__locks.length = 0; });
    /* a site's view and Clavis's view over Lakay, as a person opens them */
    await p.evaluate(() => E.web.api.open("https://example.org/a-long-read"));
    await p.fill("input.wb-in", "Haitian proverbs about the sea"); await p.press("input.wb-in", "Enter");
    await p.waitForTimeout(600);
    const g = JSON.parse(await got(p));
    ok(g.browse.length === 1 && g.browse[0].url === "https://example.org/a-long-read" && g.clavis.length === 1, label + ": a site's view and Clavis's view are open over Lakay");
  }

  async function run(stand, name, call) {
    console.log("1. " + name + ": reading in a view, under Playwright's clock");
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
    await ctx.addInitScript(stand);
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push(name + ": " + e.message));
    p.on("request", r => { if (!/^(file|data|blob|about):/.test(r.url())) outside.push(name + ": " + r.url()); });
    await p.clock.install();
    await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
    await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.setLang("en"); window.__locks = []; E.books.on("lock", w => window.__locks.push(w)); });
    ok(await p.evaluate(() => E.web.touched() === false && E.books.isOpen === false), name + ": at the welcome door, with the books shut, the hook counts nothing and opens nothing");

    await into(p, name);
    ok(await p.evaluate(() => E.settings.lockMinutes === 5), name + ": the store is set to lock after five minutes without use, as Settings sets it");
    await stop(p);
    await p.clock.fastForward(4 * MIN);
    ok(await open(p), name + ": four minutes of reading in the views: Lakay is open");
    await p.clock.fastForward(70 * SEC);
    ok(await p.evaluate(() => !E.books.isOpen && window.__locks.join() === "idle"), name + ": with no word from the app, as before this build, Lakay locks itself after five minutes while the person still reads in the view");
    ok(JSON.parse(await got(p)).views.some(v => v.close === true), name + ": and the views over it are told to close");
    await p.clock.resume();
    /* the line that says the store locked itself after a quiet spell (door.lockedIdle) is drawn on a device with a store of its
       own; this device has only the practice store, so its welcome door comes back */
    await p.waitForSelector("#introEnter", { timeout: 20000 });
    ok(await p.evaluate(() => !!document.querySelector("#introEnter") && !document.querySelector(".shell")), name + ": the welcome door is back, and the store's rooms are gone");
    await p.evaluate(call);
    ok(await p.evaluate(() => E.web.touched() === false && E.books.isOpen === false && !document.querySelector(".shell")), name + ": after the lock, a touch the app tells of counts nothing, and the store stays locked");

    await into(p, name + ", once more");
    await stop(p);
    await p.clock.fastForward(4 * MIN);
    const before = await got(p);
    await p.evaluate(call);   // a hand on the view, at four minutes: the app's own call
    ok(await got(p) === before && await p.evaluate(() => E.ui.current === "web"), name + ": the app's call asks nothing of the app, and leaves the page where it was");
    await p.clock.fastForward(4 * MIN);
    ok(await open(p), name + ": eight minutes of reading, a hand on the view at four: Lakay is open (four minutes since the touch)");
    await p.evaluate(call);   // and at eight minutes
    await p.clock.fastForward(4 * MIN + 50 * SEC);
    ok(await open(p), name + ": nearly thirteen minutes, a hand on the view at eight: Lakay is open (four minutes and fifty seconds since the touch)");
    await p.clock.fastForward(20 * SEC);
    ok(await p.evaluate(() => !E.books.isOpen && window.__locks.join() === "idle"), name + ": five minutes after the last touch, with no other, Lakay locks itself, as after the last touch on its own page");
    ok(JSON.parse(await got(p)).views.some(v => v.close === true), name + ": and the views over it are told to close, as before");
    await p.clock.resume();
    await ctx.close();
  }
  await run(iosApp, "iPhone and iPad", IOS_JS || "void 0");
  await run(fireApp, "Fire tablet", FIRE_JS || "void 0");

  console.log("2. the page's hook");
  const page = read("src/js/32-browser.js"), ui = read("src/js/10-ui.js");
  ok(/WB\.touched = function \(\) \{ if \(!B\.isOpen \|\| !E\.settings\) return false; ui\.touch\(\); return true; \};/.test(page) && /ui\.touch = function \(\) \{ last = Date\.now\(\); \};/.test(ui),
    "the hook only sets the idle lock's clock, as a touch on the page itself does, and only while the books are open");
  ok(/\["pointerdown", "keydown", "touchstart", "wheel", "mousemove"\]\.forEach/.test(ui) && /if \(Date\.now\(\) - last > mins \* 60000\) B\.lock\("idle"\);/.test(ui), "the idle lock itself is as it was: the page's own touches, keys, wheel and pointer, and the minutes set in Settings");

  console.log("3. the apps' sources");
  const notice = (/final class LakayUseNotice: UIGestureRecognizer, UIGestureRecognizerDelegate \{([\s\S]*?)\n\}\n/.exec(swift) || [])[1] || "";
  ok(/^import UIKit\.UIGestureRecognizerSubclass\b/m.test(swift) && notice.length > 500, "iPhone and iPad: a notice of use of its own (LakayUseNotice, a gesture recognizer)");
  ok(/for g in \[touch, hover, scroll\] as \[UIGestureRecognizer\] \{\s*g\.cancelsTouchesInView = false\s*g\.delaysTouchesBegan = false\s*g\.delaysTouchesEnded = false\s*g\.delegate = touch\s*view\.addGestureRecognizer\(g\)\s*\}/.test(notice),
    "iPhone and iPad: it never cancels or delays a touch, for a hand, the pointer and scrolling alike");
  ok((notice.match(/state = \.\w+/g) || []).join() === "state = .failed" && /if all\.allSatisfy\(\{ \$0\.phase == \.ended \|\| \$0\.phase == \.cancelled \}\) \{ state = \.failed \}/.test(notice),
    "iPhone and iPad: it never recognizes a gesture of its own; it only steps aside once every touch it follows has ended");
  ok(/override func canPrevent\(_ preventedGestureRecognizer: UIGestureRecognizer\) -> Bool \{ false \}/.test(notice) && /override func canBePrevented\(by preventingGestureRecognizer: UIGestureRecognizer\) -> Bool \{ false \}/.test(notice) &&
    /shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer\) -> Bool \{\s*return true\s*\}/.test(notice), "iPhone and iPad: it prevents no other gesture, and every gesture of the view and of its site goes on beside it");
  ok(/override func touchesBegan\(_ touches: Set<UITouch>, with event: UIEvent\) \{\s*super\.touchesBegan\(touches, with: event\)\s*noticed\?\(\)\s*\}/.test(notice) &&
    /override func touchesMoved\(_ touches: Set<UITouch>, with event: UIEvent\) \{\s*super\.touchesMoved\(touches, with: event\)\s*noticed\?\(\)\s*\}/.test(notice), "iPhone and iPad: a touch beginning or moving on the view is noticed");
  ok(/let hover = UIHoverGestureRecognizer\(target: touch, action: #selector\(LakayUseNotice\.seen\)\)/.test(notice) && /scroll\.allowedScrollTypesMask = \.all\s*scroll\.allowedTouchTypes = \[\]/.test(notice),
    "iPad: the pointer moving, and a trackpad's or a mouse wheel's scrolling (which takes no finger), are noticed too");
  const vc = (/final class LakayBrowserViewController[\s\S]*?\n\}\n/.exec(swift) || [""])[0];
  ok(/override func viewDidLoad\(\)[\s\S]*LakayUseNotice\.watch\(view\) \{ \[weak self\] in\s*guard let self = self, !self\.forgotten else \{ return \}\s*self\.desk\?\.viewUsed\(\)\s*\}/.test(vc),
    "iPhone and iPad: it is on every view over Lakay, and is quiet once a view is forgotten (Lakay locked, or another person came)");
  ok(/let browser = LakayBrowserViewController\(url: url, lang: pageLang, night: night, priv: priv\)\s*browser\.desk = self/.test(swift) && /LakayBrowserViewController\(clavis: target, who: who, lang: pageLang, night: night, desk: self\)/.test(swift),
    "iPhone and iPad: a site's view and Clavis's view both reach Lakay's page through the app");
  ok(/func viewUsed\(\) \{\s*let now = ProcessInfo\.processInfo\.systemUptime\s*if let told = useTold, now - told < 5 \{ return \}\s*useTold = now\s*webView\.evaluateJavaScript\(/.test(swift),
    "iPhone and iPad: the page is told at most once every five seconds, by the device's running clock");
  ok(/@Override\s+public boolean dispatchTouchEvent\(MotionEvent e\) \{\s*viewUsed\(\);\s*return super\.dispatchTouchEvent\(e\);\s*\}/.test(java),
    "Fire: every touch is noticed, then handed on, as before, to the view it is for");
  ok(/@Override\s+public boolean dispatchGenericMotionEvent\(MotionEvent e\) \{\s*viewUsed\(\);\s*return super\.dispatchGenericMotionEvent\(e\);\s*\}/.test(java),
    "Fire: and a mouse's or a trackpad's pointer and scrolling, handed on too");
  ok(/LakayBrowser c = clavisView;\s*boolean over = browser != null \|\| \(c != null && c\.getVisibility\(\) == View\.VISIBLE\);\s*if \(!over \|\| web == null\) return;/.test(java),
    "Fire: counted only while a view lies over Lakay (a site's, or Clavis's while it is shown); a touch on Lakay's own page is the page's");
  ok(/static final long USE_EVERY_MS = 5000;/.test(java) && /long now = SystemClock\.uptimeMillis\(\);\s*if \(useTold != Long\.MIN_VALUE && now - useTold < USE_EVERY_MS\) return;\s*useTold = now;\s*try \{ web\.evaluateJavascript\(USED_JS, null\); \}/.test(java),
    "Fire: the page is told at most once every five seconds, by the tablet's running clock");
  const bridge = (/static let clavisBridge = """([\s\S]*?)"""/.exec(swift) || [])[1] || "";
  ok(swift.split(IOS_JS).length === 2 && java.split(FIRE_JS).length === 2 && bridge.length > 200 && !/touch/i.test(bridge) && !/@JavascriptInterface\s+public\s+\w+\s+\w*[Tt]ouch/.test(java),
    "no site and no Clavis is given a way to the hook: only the apps call it, from the views' touches");
  const desk = fs.readdirSync(path.join(ROOT, "desktop")).filter(f => /\.(py|js)$/.test(f));
  /* Build 35: the programs call it too, from their look at a shown tab (desktop/lakay_web.py, use_look), with the apps' own call */
  const callers = desk.filter(f => /\.touched\(|web\.touched/.test(read("desktop/" + f)));
  ok(desk.length > 3 && callers.join() === "lakay_web.py" && read("desktop/lakay_web.py").split(IOS_JS).length === 2,
    "the programs for Windows and the Mac call it in one place only, with the apps' own call (Build 35: tests/t_build35.js)");

  console.log("4. the terms, the policy, errors and the outside world");
  const terms = require(path.join(ROOT, "src", "terms", "terms.json"));
  const vn = (s, w) => +((new RegExp("^" + w + " (\\d+), ").exec(s) || [])[1] || 0);
  ok(vn(terms.version.en, "Version") >= 4 && vn(terms.version.fr, "Version") >= 4 && vn(terms.version.ht, "Vèsyon") >= 4, "the terms are version 4 or later (" + terms.version.en + "): nothing new leaves the device, and nothing new is kept");
  const priv = read("PRIVACY.txt").replace(/\s+/g, " ");
  ok(/A private tab or view keeps nothing, and every tab and view closes when Lakay locks/.test(priv), "the privacy notice still says every tab and view closes when Lakay locks");
  const html = read("app/Lakay.html");
  const pol = (/http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html) || [])[1] || "";
  ok(pol.replace(/'sha256-[^']*'/g, "'sha256-…'") === POLICY27, "the page's policy is Build 27's, word for word");
  ok(outside.length === 0, "nothing was fetched from outside" + (outside.length ? " (" + outside.slice(0, 3).join(" ") + ")" : ""));
  ok(errors.length === 0, "no page error" + (errors.length ? " (" + errors.slice(0, 3).join(" | ") + ")" : ""));

  await browser.close();
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
