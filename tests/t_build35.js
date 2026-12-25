/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 35 test: a hand on a site's or Clavis's tab holds off Lakay's idle lock in the programs for Windows and the Mac. The
   owner's answer (24 December 2026), "Count tabs too", to "Should the Windows and Mac programs count reading in a site's tab as
   use too?". A tab lies over Lakay's page in a web view of its own, so a hand on it never reached the page, and Lakay locked
   itself after the minutes set in Settings while a person was still reading there. Since this build the program looks every
   five seconds: while a tab is shown in front of the page and Lakay is the program in front, it asks the computer how many
   seconds ago its keys or pointer were last used, and if they were used since its last look, it tells the page with the call
   the iPhone, iPad and Fire apps make (Build 34), which the page counts as a touch on itself (E.web.touched).
   1. Windows and then the Mac, each program stood in for as in t_build33 (WebView2's channel, then WebKit's), Lakay's page in
      the practice store, set in Settings to lock after five minutes, under Playwright's clock: with a site's tab and Clavis's
      tab open and no word from the program, as before this build, Lakay locks itself at five minutes, its welcome door comes
      back, and the program is told to close both tabs; then, with the program's own call (read from desktop/lakay_web.py) each
      time its look finds the computer in use, Lakay is still open after eight and after thirteen minutes, and locks itself
      five minutes after the last use
   2. the call opens nothing: while the books are shut (at the welcome door, and after the lock) it counts nothing and the store
      stays locked; it asks nothing of the program, and leaves the page where it was
   3. the program's source: the call is the apps'; the look begins only once the page has opened its tabs; it reads nothing
      while no tab is shown, nothing while another program is in front, and then only a length of time (never which key, what
      was typed, or where the pointer was); no page is given a way to the call; tests/t_web_host.py tries the look itself, and
      GitHub's Windows and Mac computers read their own counts before they build the programs
   4. the terms (version 4 or later) and the privacy notice; the page's policy is Build 27's; no page error, and nothing
      fetched from outside
   What is not run here: Windows and macOS. The look's Python is run in tests/t_web_host.py with stand-ins for the computer, and
   on GitHub's Windows computer with Windows's own count; GitHub's Mac reads its own count before it builds the app. No hand on a
   real site's tab has been tried on either.
   Run: node tests/t_build35.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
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
const CLAVIS_AT = "http://127.0.0.1:42083/clavis.html";

/* the program's own call to Lakay's page, as desktop/lakay_web.py writes it, and the apps' (Build 34) */
const web = read("desktop/lakay_web.py");
const DESK_JS = (/^USED_JS = "([^"]*)"$/m.exec(web) || [])[1] || "";
const swift = read("packages/ios/Shell/DeskView.swift"), java = read("packages/fire/src/app/emporium/shell/ShellActivity.java");
const IOS_JS = (/webView\.evaluateJavaScript\("(\(function\(\)\{[^"]*\}\)\(\))",\s*completionHandler: nil\)/.exec(swift.slice(swift.indexOf("func viewUsed()"))) || [])[1] || "";
const FIRE_JS = (/static final String USED_JS = "([^"]*)";/.exec(java) || [])[1] || "";

/* each program stood in for, as in t_build33: the page posts on the window's own channel (WebView2's chrome.webview on Windows,
   WebKit's jsBridge on the Mac); the answers come through Emporium.web.answer, and the tab host tells of its tabs through
   window.AppTabs.native, as desktop/lakay_web.py and desktop/lakay_tabs.py do */
function host(o) {
  window.__lakayDesk = true; window.__calls = []; let next = 100;
  const answer = (id, okv, v) => setTimeout(() => { try { window.Emporium.web.answer(id, okv, v); } catch (e) { } }, 4);
  const take = msg => {
    window.__calls.push({ fn: msg.fn, args: msg.args });
    if (msg.fn === "hello") return answer(msg.id, true, { ok: true, platform: o.platform, win: 1, active: 0, tabs: [], clavis: o.at, features: o.features });
    if (msg.fn === "open") {
      const id = ++next, url = msg.args[0]; answer(msg.id, true, id);
      setTimeout(() => window.AppTabs.native({ t: "tab", id, url, title: url.indexOf(o.at) === 0 ? "Clavis" : "A long read", loading: false, back: false, fwd: false, progress: 1, err: "", private: !!msg.args[2] }), 120);
      return;
    }
    answer(msg.id, true, true);
  };
  if (o.kind === "win") {
    window.chrome = window.chrome || {};
    window.chrome.webview = { postMessage(m) { if (Array.isArray(m) && m[0] === "lakay.web") take(JSON.parse(m[1])); } };
  } else {
    window.webkit = { messageHandlers: { jsBridge: { postMessage(s) { const m = JSON.parse(s); if (m.funcName === "lakay.web") take(m.params); } } } };
  }
}
const PROGRAMS = [
  { kind: "win", name: "Windows", platform: "win32", features: { icons: true, dark: true, find: true, print: true, zoom: true, clear: true, float: false, cut: true, downloads: true, private: true, trackers: "strict" } },
  { kind: "mac", name: "the Mac", platform: "darwin", features: { icons: true, dark: true, find: true, print: true, zoom: true, clear: true, float: true, cut: false, downloads: true, private: true, trackers: "strict" } }
];

(async () => {
  const browser = await chromium.launch();
  const errors = [], outside = [];
  ok(DESK_JS.length > 40 && DESK_JS === IOS_JS && DESK_JS === FIRE_JS && /w\.touched\(\)/.test(DESK_JS),
    "the programs for Windows and the Mac make the call the iPhone's, iPad's and Fire tablet's apps make (" + DESK_JS + ")");

  const open = p => p.evaluate(() => E.books.isOpen === true && !!document.querySelector(".shell"));
  const calls = (p, fn) => p.evaluate(fn => window.__calls.filter(c => !fn || c.fn === fn), fn);
  /* the clock stops a second from now: from here on, time passes only as the test says */
  async function stop(p) { const now = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now + SEC); }
  async function into(p, label) {
    await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
    await p.waitForSelector(".shell", { timeout: 90000 });
    await p.evaluate(() => E.books.updateSettings({ lockMinutes: 5 }));
    await p.evaluate(() => E.ui.go("web")); await p.waitForTimeout(900);
    await p.evaluate(() => { window.__calls.length = 0; window.__locks.length = 0; });
    /* a site's tab and Clavis's tab, as a person opens them */
    await p.evaluate(() => E.web.api.open("https://example.org/a-long-read")); await p.waitForTimeout(500);
    await p.fill("input.wb-in", "Haitian proverbs about the sea"); await p.press("input.wb-in", "Enter");
    await p.waitForTimeout(700);
    const op = await calls(p, "open");
    ok(op.length === 2 && op[0].args[0] === "https://example.org/a-long-read" && op[1].args[0].indexOf(CLAVIS_AT + "?cvwin=1") === 0 &&
      await p.evaluate(() => E.web.api.view() === "site"), label + ": a site's tab and Clavis's tab are open over Lakay's page, and a tab is in view");
    return op;
  }

  async function run(prog) {
    const name = prog.name;
    console.log("1. " + name + ": reading in a tab, under Playwright's clock");
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(host, { kind: prog.kind, platform: prog.platform, features: prog.features, at: CLAVIS_AT });
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push(name + ": " + e.message));
    p.on("request", r => { if (!/^(file|data|blob|about):/.test(r.url())) outside.push(name + ": " + r.url()); });
    await p.clock.install();
    await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
    await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.setLang("en"); window.__locks = []; E.books.on("lock", w => window.__locks.push(w)); });
    await p.evaluate(DESK_JS || "void 0");
    ok(await p.evaluate(() => E.books.isOpen === false && !document.querySelector(".shell")), name + ": at the welcome door, with the books shut, the program's call counts nothing and opens nothing");

    let op = await into(p, name);
    ok(await p.evaluate(() => E.settings.lockMinutes === 5), name + ": the store is set to lock after five minutes without use, as Settings sets it");
    await stop(p);
    await p.clock.fastForward(4 * MIN);
    ok(await open(p), name + ": four minutes of reading in the tabs: Lakay is open");
    await p.clock.fastForward(70 * SEC);
    ok(await p.evaluate(() => !E.books.isOpen && window.__locks.join() === "idle"), name + ": with no word from the program, as before this build, Lakay locks itself after five minutes while the person still reads in the tab");
    let cl = await calls(p, "close"), who = await calls(p, "who");
    ok(cl.length === 2 && who.some(c => c.args[0] === ""), name + ": and the program is told to close both tabs, and that no one is at the till");
    await p.clock.resume();
    /* the line that says the store locked itself after a quiet spell (door.lockedIdle) is drawn on a device with a store of its
       own; this device has only the practice store, so its welcome door comes back */
    await p.waitForSelector("#introEnter", { timeout: 20000 });
    ok(await p.evaluate(() => !!document.querySelector("#introEnter") && !document.querySelector(".shell")), name + ": the welcome door is back, and the store's rooms are gone");
    let n = (await calls(p)).length;
    await p.evaluate(DESK_JS || "void 0");
    ok(await p.evaluate(() => E.books.isOpen === false && !document.querySelector(".shell")) && (await calls(p)).length === n,
      name + ": after the lock, the program's call counts nothing, asks nothing, and the store stays locked");

    op = await into(p, name + ", once more");
    await stop(p);
    await p.clock.fastForward(4 * MIN);
    n = (await calls(p)).length;
    await p.evaluate(DESK_JS);   // the look finds the computer in use, at four minutes: the program's own call
    ok((await calls(p)).length === n && await p.evaluate(() => E.ui.current === "web" && E.web.api.view() === "site"),
      name + ": the program's call asks nothing of the program, and leaves the page where it was, with the tab in view");
    await p.clock.fastForward(4 * MIN);
    ok(await open(p), name + ": eight minutes of reading, the computer in use at four: Lakay is open (four minutes since)");
    await p.evaluate(DESK_JS);   // and at eight minutes
    await p.clock.fastForward(4 * MIN + 50 * SEC);
    ok(await open(p), name + ": nearly thirteen minutes, the computer in use at eight: Lakay is open (four minutes and fifty seconds since)");
    await p.clock.fastForward(20 * SEC);
    ok(await p.evaluate(() => !E.books.isOpen && window.__locks.join() === "idle"), name + ": five minutes after the last use, with no other, Lakay locks itself, as after the last touch on its own page");
    cl = await calls(p, "close"); who = await calls(p, "who");
    ok(cl.length === 2 && who.some(c => c.args[0] === ""), name + ": and the program is told to close both tabs, as before");
    await p.clock.resume();
    await ctx.close();
  }
  for (const prog of PROGRAMS) await run(prog);

  console.log("3. the program's source (desktop/lakay_web.py)");
  const code = web.replace(/#[^\n]*/g, "");
  const fnOf = name => (new RegExp("\\ndef " + name + "\\([\\s\\S]*?(?=\\n(?:def |class |[A-Z_]+ = |# -{8}))").exec(web + "\n# --------") || [""])[0];
  const hello = fnOf("op_hello"), look = fnOf("use_look"), readers = fnOf("use_readers"), loop = fnOf("_use_loop");
  ok(/if out\.get\("ok"\):[\s\S]*\n {8}use_start\(\)/.test(hello) && (code.match(/(?<!def )use_start\(\)/g) || []).length === 1,
    "the look begins in one place only: once the page has opened its tabs, and the tabs said they could");
  ok(/^USE_EVERY = 5\.0$/m.test(web) && /time\.sleep\(_USE\["every"\]\)/.test(loop) && /use_look\(now - last\)/.test(loop),
    "it looks every five seconds, each look given the time since the one before");
  const order = ["win is None or host is None or not read", "win.events.closing.is_set()", "not tid or tid not in getattr(host, \"info\", {}) or getattr(host, \"lowered\", False)",
    "if not front():", "s = idle()", "not 0 <= s < span", "win.run_js(USED_JS)"];
  const at = order.map(s => look.indexOf(s));
  ok(at.every((v, i) => v > 0 && (i === 0 || v > at[i - 1])),
    "a look tells the page only with Lakay's window open and not closing, a tab shown and not set aside, Lakay the program in front, and the keys or pointer used since the last look; in that order, so nothing is read while no tab is shown, and the time is not read while another program is in front");
  ok(!/evaluate_js\(/.test(code) && look.split("run_js(").length === 2, "the page is told with run_js, which leaves the page's policy whole (no eval)");
  ok(/GetLastInputInfo/.test(readers) && /GetTickCount/.test(readers) && /GetForegroundWindow/.test(readers) && /GetAncestor\(fg, 2\)/.test(readers) &&
    /GetWindowThreadProcessId\(top, ctypes\.byref\(pid\)\)/.test(readers) && /return pid\.value == me/.test(readers) && /me = os\.getpid\(\)/.test(readers),
    "Windows: the seconds since the last use (GetLastInputInfo), and whether the window in front is one of this program's");
  ok(/since\(0, 0xFFFFFFFF\)/.test(readers) && /CGEventSourceSecondsSinceLastEventType/.test(readers) &&
    /me = NSRunningApplication\.currentApplication\(\)/.test(readers) && /return bool\(me is not None and me\.isActive\(\)\)/.test(readers),
    "the Mac: the seconds since the last use of any key, pointer or touchpad, and whether Lakay is the program in front");
  ok(!/GetKeyState|GetAsyncKeyState|GetKeyboardState|GetCursorPos|SetWindowsHookEx|RegisterRawInputDevices|CGEventTapCreate|addGlobalMonitorForEvents|addLocalMonitorForEvents|IOHIDManager|NSEvent\.mouseLocation/.test(code),
    "only that length of time is read: never which key, nor what was typed, nor where the pointer was");
  const ops = (/^OPS = \{([\s\S]*?)\}/m.exec(web) || [])[1] || "";
  const names = (ops.match(/"(\w+)":/g) || []).map(s => s.slice(1, -2));
  /* Build 40: the desktop alerts' call (parity item D6) joins the list after Build 35's, and only it; still none that reaches the look's call */
  const B35 = "hello,open,close,show,go,load,layout,rest,theme,clear,find,print,zoom,solid,who,folder,outside";
  ok((names.join() === B35 || names.join() === B35 + ",alert") && !/use|touch/i.test(ops),
    "no page is given a way to the call: Lakay's page can ask the program only what it could before, and a site or Clavis cannot ask at all");
  const tabs = read("desktop/lakay_tabs.py");
  ok(!/touched|USED_JS|use_look/.test(tabs), "the family's tab host is as Build 34 left it (Clavis's bridge has no part in this)");
  const winYml = read(".github/workflows/windows.yml"), macYml = read("release/workflows/mac.yml");
  ok(/python tests\\t_web_host\.py/.test(winYml) && winYml.indexOf("t_web_host.py") < winYml.indexOf("- name: Make the installer"),
    "GitHub's Windows computer runs tests/t_web_host.py, the look and Windows's own count with it, before it makes the installer");
  ok(macYml.indexOf("Read this Mac's last use as the app will (Build 35)") > 0 && macYml.indexOf("L.use_readers()") > 0 &&
    macYml.indexOf("Read this Mac's last use") < macYml.indexOf("- name: Build Lakay.app"), "GitHub's Mac reads its own count, as the app will, before it builds the app");
  const host35 = read("tests/t_web_host.py");
  ok(/print\("8\. Build 35: a hand on a shown tab is use of Lakay/.test(host35), "tests/t_web_host.py tries the look itself (part 8)");

  console.log("4. the terms, the policy, errors and the outside world");
  const terms = require(path.join(ROOT, "src", "terms", "terms.json"));
  const vn = (s, w) => +((new RegExp("^" + w + " (\\d+), ").exec(s) || [])[1] || 0);
  ok(vn(terms.version.en, "Version") >= 4 && vn(terms.version.fr, "Version") >= 4 && vn(terms.version.ht, "Vèsyon") >= 4, "the terms are version 4 or later (" + terms.version.en + "): nothing new leaves the computer, and nothing new is kept");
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
