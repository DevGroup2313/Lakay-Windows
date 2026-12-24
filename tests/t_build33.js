/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 33 test: words past Clavis's welcome door on every device. The owner's answer (24 December 2026), "Fix the door too", to
   "Clavis's welcome door may also hide typed words in the programs and apps. Fix it there too?". Clavis's tab on Windows and the
   Mac, and its view on the iPhone, the iPad and the Fire tablet, is a web view of its own, whose first page showed Clavis's welcome
   door, and the door's key Open the search engine goes to Clavis's Home, leaving the words behind (part 2 shows it). Since this
   build, words go with Clavis's own mark (cvwin), as in the web app since Build 32:
   1. Windows and then the Mac, each program stood in for as in t_build28 (WebView2's channel, then WebKit's): Home's way and the
      Browser's menu, with no words, open Clavis's tab with no mark, at its Home; words typed in the address, an exchange rate's pair
      and Price check's words load in that tab, with the mark; no words only bring the tab forward; with no tab, words open one,
      with the mark
   2. Clavis's own page, served as desktop/lakay_web.py serves it and with the bridge the tab host lends it (lakay_tabs.clavis_js):
      first at the address Builds 28 to 32 gave for words, with no mark: the door over the words, and its key Open the search engine
      to Clavis's Home, the words left behind; then at the very addresses the page gave in part 1: with words, no door, and their
      search; at its Home with no mark, its door, as
      on its own; then, in that same tab, words as the program loads them: Clavis opens once more, past its door, on their search;
      later words change only Clavis's route there; the same by Day and by Night
   3. The Fire tablet's address (https://clavis.invalid/clavis.html, which the app serves from itself; served here by the test): the
      same; the iPhone's and iPad's address (carpe-app://clavis/clavis.html) cannot be opened in Chromium, and is read by the URL
      standard that WebKit follows, which gives Clavis the mark
   4. the sources: the iPhone and iPad (Swift) and the Fire tablet (Java) put the mark before the words, and only with words, and
      still know Clavis's page by its path alone; the desktop program still serves Clavis and lends its bridge at the marked address
   5. no page error; Lakay's page reaches nothing outside; whatever Clavis asks of the outside world goes nowhere in this test (a
      proxy that answers no one)
   What is not run here: WebView2 itself, the Mac's WebKit, iOS and Android. WebView2 and Android's web view are Chromium, as here;
   the Mac's and the iPhone's WebKit are not. The Swift is compiled only on GitHub's Mac, when the apps are built.
   Run: node tests/t_build33.js */
"use strict";
const pw = require("playwright");
const { RECORD } = require("./_agreed");
const { execFileSync } = require("child_process");
const fs = require("fs"), http = require("http"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const PAGE = "file://" + path.join(ROOT, "app", "Lakay.html");
const CLAVIS = fs.readFileSync(path.join(ROOT, "app", "clavis.html"));
const TERMS_V = +((CLAVIS.toString("utf8", 0, CLAVIS.length).match(/TERMS_V=(\d+)/) || [])[1] || 1);
const PORT = 43233, CLAVIS_AT = "http://127.0.0.1:" + PORT + "/clavis.html";
let failed = 0, passed = 0;
function ok(cond, what) { if (cond) { passed++; console.log("  ok   " + what); } else { failed++; console.log("  FAIL " + what); } }
const wait = (p, ms) => p.waitForTimeout(ms);
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const mark = (at, q) => at + "?cvwin=1#/search?q=" + encodeURIComponent(q) + "&m=everyday";

/* each program stood in for: the page posts on the window's own channel (WebView2's chrome.webview on Windows, WebKit's jsBridge
   on the Mac); the answers come through Emporium.web.answer, and the tab host tells of its tabs through window.AppTabs.native, as
   desktop/lakay_web.py and desktop/lakay_tabs.py do */
function host(o) {
  window.__lakayDesk = true; window.__calls = []; let next = 100;
  const answer = (id, okv, v) => setTimeout(() => { try { window.Emporium.web.answer(id, okv, v); } catch (e) { } }, 4);
  const take = msg => {
    window.__calls.push({ fn: msg.fn, args: msg.args });
    if (msg.fn === "hello") return answer(msg.id, true, { ok: true, platform: o.platform, win: 1, active: 0, tabs: [], clavis: o.at, features: o.features });
    if (msg.fn === "open") {
      const id = ++next, url = msg.args[0]; answer(msg.id, true, id);
      setTimeout(() => window.AppTabs.native({ t: "tab", id, url, title: "Clavis", loading: false, back: false, fwd: false, progress: 1, err: "", private: !!msg.args[2] }), 120);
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

/* Clavis's page, served as desktop/lakay_web.py serves it: its one page, whatever follows the ? */
function serve(port) {
  const srv = http.createServer((req, res) => {
    const p = (req.url || "").split("?")[0].split("#")[0];
    if (p === "/clavis.html" && req.method === "GET") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" }); return res.end(CLAVIS); }
    res.writeHead(404); res.end();
  });
  return new Promise(z => srv.listen(port, "127.0.0.1", () => z(srv)));
}
/* the bridge's script, as the tab host writes it for Clavis's address */
function bridge(at) {
  const code = 'import sys; sys.path.insert(0, sys.argv[1]); import lakay_tabs as T; T.CLAVIS["url"] = sys.argv[2]; sys.stdout.write(T.clavis_js(True))';
  return execFileSync("python3", ["-I", "-c", code, path.join(ROOT, "desktop"), at], { encoding: "utf8" });
}
function lum(c) { const m = String(c).match(/[\d.]+/g).map(Number), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); }

(async () => {
  /* every address outside this computer goes to a proxy that answers no one: nothing leaves it */
  const browser = await pw.chromium.launch({ proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1" } });
  const errors = [], cerrors = [], outside = { lakay: [], clavis: [] };
  const gave = {};   // the addresses Lakay's page gave for Clavis, on Windows, to open in part 2

  for (const prog of PROGRAMS) {
    console.log("1. " + prog.name + ": the addresses Lakay gives Clavis's tab");
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(r => { document.addEventListener("DOMContentLoaded", function () { try { if (!localStorage.getItem("emporium.terms")) localStorage.setItem("emporium.terms", r); } catch (e) { } }, { once: true, capture: true }); }, RECORD);
    await ctx.addInitScript(host, { kind: prog.kind, platform: prog.platform, features: prog.features, at: CLAVIS_AT });
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push(prog.name + ": " + e.message));
    p.on("request", r => { if (!/^(file|data|blob|about):/.test(r.url())) outside.lakay.push(r.url()); });
    const calls = fn => p.evaluate(fn => window.__calls.filter(c => !fn || c.fn === fn), fn);
    const forget = () => p.evaluate(() => { window.__calls.length = 0; });
    await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
    await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); });
    await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
    await p.waitForSelector(".shell", { timeout: 90000 });
    await p.evaluate(() => E.ui.go("web")); await wait(p, 900);
    ok(await p.evaluate(at => E.web.api.native() && E.web.api.channel() === (window.chrome && window.chrome.webview ? "win" : "mac") && E.web.api.clavis() === at, CLAVIS_AT),
      prog.name + ": the program answers on its own channel and names Clavis at its own address on this computer");
    const tag = prog.kind;

    await forget(); await p.evaluate(() => E.web.api.home()); await wait(p, 600);
    const way = await p.$("button.nh-way.clavis");
    if (way) await way.click(); await wait(p, 700);
    let op = await calls("open");
    ok(!!way && op.length === 1 && op[0].args[0] === CLAVIS_AT + "#/home", "Home's way, with no words: Clavis's tab opens at its Home, with no mark (" + (op[0] && op[0].args[0]) + ")");
    const eng = await p.evaluate(() => E.web.api.engineTab());
    ok(eng > 100, "and Clavis has its tab (" + eng + ")");
    if (tag === "win") gave.home = op[0] && op[0].args[0];

    const w1 = "Haitian proverbs about the sea";
    await forget(); await p.evaluate(() => E.web.api.home()); await wait(p, 400);
    await p.fill("input.wb-in", w1); await p.press("input.wb-in", "Enter"); await wait(p, 700);
    let ld = await calls("load"); op = await calls("open");
    ok(op.length === 0 && ld.length === 1 && ld[0].args[0] === eng && ld[0].args[1] === mark(CLAVIS_AT, w1), "words typed in the address load in Clavis's tab, with its mark (" + (ld[0] && ld[0].args[1]) + ")");
    ok((await calls("show")).some(c => c.args[0] === eng) && await p.evaluate(id => E.web.api.active() === id && E.web.api.view() === "site", eng), "and Clavis's tab is the one in view");
    if (tag === "win") gave.words = ld[0] && ld[0].args[1];

    await forget(); await p.evaluate(() => E.web.api.home()); await wait(p, 400);
    await p.click("button.wb-k.wb-more"); await wait(p, 400);
    const mi = await p.$("div.wb-menu button.wb-mi");
    const miText = mi ? await mi.evaluate(b => b.textContent) : "";
    if (mi) await mi.click(); await wait(p, 600);
    ok(miText === await p.evaluate(() => E.t("web.engTip")) && (await calls("load")).length === 0 && (await calls("open")).length === 0 && (await calls("show")).some(c => c.args[0] === eng),
      "the Browser's menu, with no words: Clavis's tab comes forward as it was left, not opened again");

    await forget(); await p.evaluate(() => E.web.api.home()); await wait(p, 600);
    const pair = await p.$(".nh-fx button.nt-chip");
    if (pair) await pair.click(); await wait(p, 700);
    ld = await calls("load");
    const fxRe = new RegExp("^" + CLAVIS_AT.replace(/[.\/]/g, "\\$&") + "\\?cvwin=1#\\/search\\?q=exchange%20rate%20[A-Z]{3}%20[A-Z]{3}&m=everyday$");
    ok(!!pair && ld.length === 1 && ld[0].args[0] === eng && fxRe.test(ld[0].args[1]), "an exchange rate's pair loads its words in Clavis's tab, with the mark (" + (ld[0] ? decodeURIComponent(ld[0].args[1]) : "none") + ")");

    const w2 = "pwovèb ayisyen sou lapli";
    await forget();
    await p.click("#rail-find"); await wait(p, 500); await p.fill("#findQ", w2); await wait(p, 500);
    const fw = await p.$("#findWeb");
    if (fw) await fw.click(); await wait(p, 900);
    ld = await calls("load");
    ok(!!fw && ld.length === 1 && ld[0].args[0] === eng && ld[0].args[1] === mark(CLAVIS_AT, w2), "Price check's words load in Clavis's tab, with the mark (" + (ld[0] ? decodeURIComponent(ld[0].args[1]) : "none") + ")");
    if (tag === "win") gave.words2 = ld[0] && ld[0].args[1];

    await p.evaluate(id => E.web.api.close(id), eng); await wait(p, 500);
    ok(await p.evaluate(() => E.web.api.engineTab() === 0), "Clavis's tab closed, Lakay forgets it");
    const w3 = "Haitian proverbs about the wind";
    await forget(); await p.evaluate(() => { E.ui.go("web"); E.web.api.home(); }); await wait(p, 500);
    await p.fill("input.wb-in", w3); await p.press("input.wb-in", "Enter"); await wait(p, 700);
    op = await calls("open");
    ok(op.length === 1 && op[0].args[0] === mark(CLAVIS_AT, w3) && (await calls("load")).length === 0, "with no tab, words open Clavis's tab at their search, with the mark (" + (op[0] && op[0].args[0]) + ")");
    ok(await p.evaluate(() => E.web.api.engineTab() > 100), "and it is Clavis's tab again");
    await p.evaluate(() => E.web.api.close(E.web.api.engineTab())); await wait(p, 400);
    await forget(); await p.evaluate(() => E.web.api.home()); await wait(p, 400);
    await p.click("button.wb-k.wb-more"); await wait(p, 400);
    const mi2 = await p.$("div.wb-menu button.wb-mi"); if (mi2) await mi2.click(); await wait(p, 700);
    op = await calls("open");
    ok(op.length === 1 && op[0].args[0] === CLAVIS_AT + "#/home", "with no tab, the menu opens Clavis at its Home, with no mark (" + (op[0] && op[0].args[0]) + ")");
    await ctx.close();
  }

  console.log("2. Clavis's own page at those addresses, served as the program serves it, with the bridge the tab host lends it");
  const srv = await serve(PORT), BRIDGE = bridge(CLAVIS_AT);
  ok(BRIDGE.length > 200 && BRIDGE.indexOf('L.port!=="' + PORT + '"') >= 0, "the tab host's bridge for Clavis's address, written by desktop/lakay_tabs.py");
  async function clavisRoom(dark) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: dark ? "dark" : "light" });
    await ctx.addInitScript(v => { try {
      if (localStorage.getItem("clavis_terms") == null) localStorage.setItem("clavis_terms", JSON.stringify({ v, at: "2026-12-24T09:00:00.000Z", build: "test", ed: "full" }));
      if (!localStorage.getItem("clavis_settings")) { localStorage.setItem("clavis_settings", JSON.stringify({ door: true, lang: "en" })); localStorage.setItem("clavis_bar126", "1"); }
    } catch (e) { } }, TERMS_V);
    await ctx.addInitScript(BRIDGE);
    return ctx;
  }
  const page = async (ctx, who) => { const q = await ctx.newPage(); q.on("pageerror", e => cerrors.push(who + ": " + e.message.slice(0, 200))); q.on("request", r => { const u = r.url(); if (!/^(data|blob|about):/.test(u) && u.indexOf("http://127.0.0.1:" + PORT + "/") !== 0 && u.indexOf("https://clavis.invalid/") !== 0) outside.clavis.push(u); }); return q; };
  const ready = q => q.waitForFunction(() => window.__cvReady === true, null, { timeout: 90000 }).then(() => wait(q, 900));
  const state = q => q.evaluate(() => ({ door: !!document.getElementById("door"), path: LV.route().path, q: LV.route().p.q || "", mark: sessionStorage.getItem("lv_door"), search: location.search }));

  const ctxD = await clavisRoom(false);
  ok(!!gave.words && !!gave.home && !!gave.words2, "the addresses Lakay's page gave on Windows: " + [gave.home, gave.words, gave.words2].map(u => decodeURIComponent(String(u).slice(CLAVIS_AT.length))).join(" | "));
  const c0 = await page(ctxD, "day, before");
  await c0.goto(CLAVIS_AT + "#/search?q=" + encodeURIComponent("Haitian proverbs about the sea") + "&m=everyday", { waitUntil: "load" }); await ready(c0);
  let s = await state(c0);
  ok(s.door && s.path === "search" && s.mark === "1" && s.search === "", "before this build, with no mark (the address Builds 28 to 32 gave): the welcome door over the words");
  await c0.click("#door-open"); await wait(c0, 1200);
  s = await state(c0);
  ok(!s.door && s.path === "home" && s.q === "", "and the door's key Open the search engine went to Clavis's Home, the words left behind");
  await c0.close();
  const c1 = await page(ctxD, "day");
  await c1.goto(gave.words, { waitUntil: "load" }); await ready(c1);
  s = await state(c1);
  ok(!s.door && s.mark === "1" && s.search === "?cvwin=1", "with words: no welcome door (Clavis read its mark)");
  ok(s.path === "search" && s.q === "Haitian proverbs about the sea", "and Clavis is on the search for the words (" + s.path + ": " + s.q + ")");
  const c2 = await page(ctxD, "day, home");
  await c2.goto(gave.home, { waitUntil: "load" }); await ready(c2);
  s = await state(c2);
  ok(s.door && s.search === "", "at its Home with no mark, in a tab of its own: its welcome door, as Clavis opens on its own");
  await c2.evaluate(() => { window.__b33 = "before"; });
  await c2.goto(gave.words2, { waitUntil: "load" }); await ready(c2);
  s = await state(c2);
  ok(await c2.evaluate(() => window.__b33 === undefined), "then words, as the program loads them in that same tab: Clavis opens once more, at the marked address");
  ok(!s.door && s.path === "search" && s.q === "pwovèb ayisyen sou lapli", "past its door, on the search for the words, letters with accents kept (" + s.q + ")");
  await c2.evaluate(() => { window.__b33 = "same"; });
  const w4 = "proverbs about the mountains";
  await c2.goto(mark(CLAVIS_AT, w4)); await wait(c2, 1500);
  s = await state(c2);
  ok(await c2.evaluate(() => window.__b33 === "same") && !s.door && s.path === "search" && s.q === w4, "later words change only Clavis's route there, with no new opening (" + s.q + ")");
  await ctxD.close();

  const ctxN = await clavisRoom(true);
  const c3 = await page(ctxN, "night");
  await c3.goto(gave.words, { waitUntil: "load" }); await ready(c3);
  s = await state(c3);
  const bgs = await c3.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.documentElement).backgroundColor]);
  const bg = bgs.find(c => !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) || bgs[0];
  ok(!s.door && s.path === "search" && lum(bg) < 0.2, "by Night: the same, past the door, Clavis in its Night (" + bg + ")");
  await ctxN.close();
  const ctxL = await clavisRoom(false), c4 = await page(ctxL, "day");
  await c4.goto(gave.words, { waitUntil: "load" }); await ready(c4);
  const bgsL = await c4.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.documentElement).backgroundColor]);
  const bgL = bgsL.find(c => !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) || bgsL[0];
  ok(lum(bgL) > 0.5, "by Day: Clavis in its Day (" + bgL + ")");
  await ctxL.close();

  console.log("3. the Fire tablet's address, and the iPhone's and iPad's");
  const java = read("packages/fire/src/app/emporium/shell/ShellActivity.java");
  const FIRE = "https://clavis.invalid/clavis.html";
  const ctxF = await clavisRoom(false);
  await ctxF.route(/^https:\/\/clavis\.invalid\//, route => {
    const u = new URL(route.request().url());
    if (u.pathname === "/clavis.html") return route.fulfill({ status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }, body: CLAVIS });
    return route.fulfill({ status: 404, body: "" });
  });
  const w5 = "Kenscoff weather";
  const c5 = await page(ctxF, "fire");
  await c5.goto(mark(FIRE, w5), { waitUntil: "load" }); await ready(c5);
  s = await state(c5);
  ok(!s.door && s.path === "search" && s.q === w5, "Fire: at the address its app builds for words, no door, their search (" + s.q + ")");
  const c6 = await page(ctxF, "fire, home");
  await c6.goto(FIRE + "#/home", { waitUntil: "load" }); await ready(c6);
  ok((await state(c6)).door, "Fire: with no words, Clavis's door, as on its own");
  await ctxF.close();
  const ios = new URL(mark("carpe-app://clavis/clavis.html", w5));
  ok(ios.protocol === "carpe-app:" && ios.host === "clavis" && ios.pathname === "/clavis.html" && ios.search === "?cvwin=1" && ios.hash === "#/search?q=Kenscoff%20weather&m=everyday",
    "iPhone and iPad: the URL standard reads the mark in carpe-app://clavis/clavis.html, apart from Clavis's route, and the path is still Clavis's page");

  console.log("4. the sources");
  const sch = read("packages/ios/Shell/ClavisSchemeHandler.swift"), desk = read("packages/ios/Shell/DeskView.swift");
  ok(/var route = "#\/home"/.test(sch) && /route = "\?cvwin=1#\/search\?q=" \+ q \+ "&m=everyday"/.test(sch) && /URL\(string: scheme \+ ":\/\/" \+ host \+ "\/clavis\.html" \+ route\)/.test(sch),
    "iPhone and iPad: the mark goes before the words, only with words; with none, Clavis's Home");
  ok(/url\.host == host && url\.path == "\/clavis\.html"/.test(sch) && /location\.pathname !== "\/clavis\.html"/.test(desk), "iPhone and iPad: the app and Clavis's bridge still know Clavis's page by its path alone");
  ok(/\(words\.length\(\) == 0 \? "#\/home" : "\?cvwin=1#\/search\?q=" \+ Uri\.encode\(words\) \+ "&m=everyday"\)/.test(java) && /"https:\/\/" \+ CLAVIS_HOST \+ "\/clavis\.html"/.test(java),
    "Fire: the mark goes before the words, only with words; with none, Clavis's Home");
  ok(/"\/clavis\.html"\.equals\(u\.getPath\(\)\)/.test(java), "Fire: the app still knows Clavis's page by its path alone");
  ok(/if \(fresh \|\| words\.length\(\) > 0\) c\.load\(clavisAddress\(words\)\)/.test(java) && /if q\.trimmingCharacters\(in: \.whitespacesAndNewlines\)\.isEmpty \{ view\.turn\(night: night\) \} else \{ view\.load\(target, night: night\) \}/.test(desk),
    "both apps: no words never open Clavis again in a view already there");
  const py = 'import sys, json; sys.path.insert(0, sys.argv[1]); import lakay_tabs as T; T.CLAVIS["url"] = sys.argv[2]; u = sys.argv[3]; sys.stdout.write(json.dumps([T.is_clavis(u), T.tab_url_ok(u), T.is_clavis(sys.argv[2] + "#/home")]))';
  const pyr = JSON.parse(execFileSync("python3", ["-I", "-c", py, path.join(ROOT, "desktop"), CLAVIS_AT, mark(CLAVIS_AT, w5)], { encoding: "utf8" }));
  ok(pyr[0] === true && pyr[1] === true && pyr[2] === true, "Windows and the Mac: the tab host takes the marked address and knows it as Clavis's, so its bridge is still lent there");
  ok(/path = self\.path\.split\("\?", 1\)\[0\]\.split\("#", 1\)\[0\]/.test(read("desktop/lakay_web.py")), "Windows and the Mac: the program serves Clavis's page whatever follows its ?");
  const cv = CLAVIS.toString("utf8");
  ok(cv.indexOf('try{if(/[?&]cvwin=/.test(location.search))sessionStorage.setItem("lv_door","1");}catch(e){}') > 0 && /UI\.door=function\(force\)\{if\(!force&&\(LV\.straightIn\|\|!LV\.S\.door\|\|sessionStorage\.getItem\("lv_door"\)\)\)return;/.test(cv),
    "Clavis's own page: its mark keeps the door shut for that view alone (sessionStorage)");
  ok(/function engAddr\(q\) \{ return CLAVIS \+ \(q \? "\?cvwin=1" : ""\) \+ engRoute\(q\); \}/.test(read("src/js/32-browser.js")), "Lakay's page: the same mark as the web app's, only with words");

  console.log("5. errors and the outside world");
  ok(errors.length === 0, "no page error in Lakay" + (errors.length ? " (" + errors.slice(0, 3).join(" | ") + ")" : ""));
  ok(cerrors.length === 0, "no page error in Clavis" + (cerrors.length ? " (" + cerrors.slice(0, 3).join(" | ") + ")" : ""));
  ok(outside.lakay.length === 0, "Lakay's page reached for nothing outside" + (outside.lakay.length ? " (" + outside.lakay.slice(0, 3).join(" ") + ")" : ""));
  console.log("       (Clavis, asked to search, reached for " + outside.clavis.length + " outside addresses; in this test none answered)");
  srv.close(); await browser.close();
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
