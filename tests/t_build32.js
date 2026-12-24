/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 32 test: Clavis inside the web app (her choice, 24 December 2026: "Clavis in the web zip").
   builds/Lakay-Web.zip is unpacked and served as a website serves an uploaded folder (the lakay folder at /lakay/, its folder
   clavis at /lakay/clavis/, a folder's index.html for the folder itself). Lakay's page opens Clavis's own copy in a new tab of
   the browser: with words typed in its browser's address, from Home's round way and from the exchange rates. The new tab has no
   hold on Lakay's page. Clavis's keeper keeps Clavis for use with no connection, in its own keep, and Lakay's keeper keeps none
   of it; Clavis and Lakay keep their things apart in the browser; Lakay's page reaches nothing outside the site, and every
   request for anything outside it goes nowhere in this test (a proxy that answers no one). Then the files: the zip's clavis
   folder is Clavis's website copy as carried (app/clavis.json), and the words, the terms, the notices, the licence and the
   zip's note say so, in English, French and Kreyòl where Lakay speaks them.
   Run: node tests/t_build32.js */
"use strict";
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const { execFileSync } = require("child_process");
const path = require("path"), fs = require("fs"), http = require("http"), crypto = require("crypto"), os = require("os");
const ROOT = path.resolve(__dirname, ".."), APP = path.join(ROOT, "app"), WEB = path.join(ROOT, "web");
const BUILD = JSON.parse(fs.readFileSync(path.join(ROOT, "build.json"), "utf8")).build;
let failed = 0, passed = 0;
function ok(cond, what) { if (cond) { passed++; console.log("  ok   " + what); } else { failed++; console.log("  FAIL " + what); } }
const wait = (p, ms) => p.waitForTimeout(ms);
const read = rel => fs.readFileSync(path.join(ROOT, rel), "utf8");
const sha = buf => crypto.createHash("sha256").update(buf).digest("hex");
const META = JSON.parse(read("app/clavis.json"));
const KEEP = (/CACHE = NAME \+ "-([0-9a-f]{10})"/.exec(read("app/clavis-web/sw.js")) || [])[1];
const OURS = /^(clavis_|fontes_|tabula_|abacus_|scriba_|carpe_|cd_|lv_door$|cv_refresh_at$|qsc-ctl-)/;

/* what the owner uploads: the lakay folder from builds/Lakay-Web.zip, unpacked here as a host's file manager would */
const SITE = fs.mkdtempSync(path.join(os.tmpdir(), "lakay-site-"));
execFileSync("python3", ["-I", "-m", "zipfile", "-e", path.join(ROOT, "builds", "Lakay-Web.zip"), SITE]);
const UPLOADED = path.join(SITE, "lakay");
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".png": "image/png", ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json", ".txt": "text/plain; charset=utf-8" };
function serve() {
  const asked = [];
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split("?")[0]); asked.push(u);
    if (u === "/") { res.writeHead(200, { "Content-Type": TYPES[".html"] }); return res.end("<!doctype html><title>The store's own site</title><p>Our store</p>"); }
    if (u === "/lakay" || u === "/lakay/clavis") { res.writeHead(301, { Location: u + "/" }); return res.end(); }
    if (u.indexOf("/lakay/") !== 0 || u.indexOf("..") >= 0) { res.writeHead(404); return res.end("not here"); }
    let rel = u.slice("/lakay/".length); if (rel === "" || rel.slice(-1) === "/") rel += "index.html";
    const file = path.join(UPLOADED, ...rel.split("/"));
    if (file.indexOf(UPLOADED + path.sep) !== 0 || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end("not here"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "max-age=600" });
    res.end(fs.readFileSync(file));
  });
  const sockets = new Set();
  server.on("connection", s => { sockets.add(s); s.on("close", () => sockets.delete(s)); });
  return new Promise(done => server.listen(0, "127.0.0.1", () => done({ port: server.address().port, asked,
    stop: () => new Promise(r => { server.close(() => r()); sockets.forEach(s => s.destroy()); }) })));
}
async function until(fn, ms) { const t0 = Date.now(); for (;;) { const v = await fn().catch(() => null); if (v) return v; if (Date.now() - t0 > ms) return null; await new Promise(r => setTimeout(r, 400)); } }

(async () => {
  console.log("1. the zip: Clavis's folder inside Lakay's");
  const top = fs.readdirSync(UPLOADED).sort().join();
  ok(top === "apple-touch-icon.png,clavis,favicon.ico,icon-192.png,icon-512.png,icon-maskable-192.png,icon-maskable-512.png,index.html,manifest.json,sw.js",
    "the lakay folder holds Lakay's page, its manifest, its keeper, its icons, and the folder clavis (" + top + ")");
  const carried = [["index.html", path.join(APP, "clavis.html")]].concat(Object.keys(META.web || {}).sort().map(n => [n, path.join(APP, "clavis-web", ...n.split("/"))]));
  const inClavis = [], walk = (d, pre) => fs.readdirSync(d).forEach(n => { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p, pre + n + "/"); else inClavis.push(pre + n); });
  walk(path.join(UPLOADED, "clavis"), "");
  ok(inClavis.sort().join() === carried.map(c => c[0]).sort().join(), "the folder clavis holds Clavis's website copy, no more and no less (" + inClavis.length + " files)");
  ok(carried.every(([n, src]) => fs.readFileSync(path.join(UPLOADED, "clavis", ...n.split("/"))).equals(fs.readFileSync(src)) && fs.readFileSync(path.join(WEB, "clavis", ...n.split("/"))).equals(fs.readFileSync(src))),
    "each file in it is the one Lakay carries, byte for byte, in the zip and in web/clavis/");
  const page = fs.readFileSync(path.join(UPLOADED, "clavis", "index.html"));
  ok(page.length === META.size && sha(page) === META.sha256 && Object.keys(META.web).every(n => sha(fs.readFileSync(path.join(UPLOADED, "clavis", ...n.split("/")))) === META.web[n]),
    "Clavis's page and every part of its copy are the ones app/clavis.json names (" + META.build + ")");
  let carryOk = false; try { execFileSync("python3", ["-I", path.join(ROOT, "desktop", "carry_clavis.py"), "--check"], { stdio: "pipe" }); carryOk = true; } catch (e) { }
  ok(carryOk && !!KEEP && page.indexOf(KEEP) >= 0, "the carried keeper is the one made with that page (its keep, clavis-" + KEEP + ", carries the page's fingerprint)");
  const lsw = fs.readFileSync(path.join(UPLOADED, "sw.js"), "utf8");
  ok(/var CLAVIS = new URL\("clavis\/", self\.registration\.scope\)\.pathname;/.test(lsw) && /url\.pathname\.indexOf\(CLAVIS\) === 0\) return;/.test(lsw) && lsw.indexOf('"lakay-web-' + BUILD + '"') > 0,
    "Lakay's keeper leaves the folder clavis alone");
  const note = fs.readFileSync(path.join(SITE, "READ ME FIRST (web).txt"), "utf8");
  ok(/the folder "clavis" is Clavis, the family's search\r?\nengine\. Upload it with the rest/.test(note) && note.indexOf(META.sha256) > 0 && note.indexOf("(" + META.build + ")") > 0 && note.indexOf("@@") < 0,
    "the note says the folder clavis goes up with the rest, and gives Clavis's page by its build and its SHA-256");

  /* every address outside the site goes to a proxy that answers no one: nothing leaves this computer. The whole Chromium, not the
     headless shell Playwright uses by default, which has no pop-up blocker; and its blocker is left on (Playwright turns it off with
     --disable-popup-blocking), as in a person's browser, so a new tab opens here only from a press, as it would there */
  const browser = await chromium.launch({ channel: "chromium", proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1" }, ignoreDefaultArgs: ["--disable-popup-blocking"] });
  const site = await serve(), base = "http://127.0.0.1:" + site.port;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const errors = [], csp = [], outside = { lakay: [], clavis: [] }, cerrors = [];
  const watch = (pg, who) => {
    pg.on("pageerror", e => (who === "lakay" ? errors : cerrors).push(e.message));
    pg.on("console", m => { if (who === "lakay" && /Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text()); });
    pg.on("request", r => { const u = r.url(); if (!/^(data|blob|about):/.test(u) && u.indexOf(base + "/") !== 0) outside[who].push(u); });
  };
  const w = await ctx.newPage(); watch(w, "lakay");
  console.log("2. Lakay on the website, and its keeper");
  await w.goto(base + "/lakay/"); await w.waitForSelector("#introEnter", { timeout: 30000 });
  const lsw2 = await until(() => w.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.active ? { scope: r.scope, script: r.active.scriptURL } : null)), 20000);
  ok(lsw2 && lsw2.scope === base + "/lakay/" && lsw2.script === base + "/lakay/sw.js", "Lakay's keeper is at work for /lakay/");
  await w.reload(); await w.waitForSelector("#introEnter", { timeout: 30000 });
  await w.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.setLang("en"); });
  await w.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await w.waitForSelector(".shell", { timeout: 90000 });
  await w.evaluate(() => E.ui.go("web")); await wait(w, 900);
  ok(await w.evaluate(() => !!document.querySelector('meta[name="lakay-web"]') && !!navigator.serviceWorker.controller), "the web app's page, in its keeper's care");
  ok(await w.evaluate(() => E.web.api.engineOk() === true && E.web.api.native() === false && E.web.api.hostable() === false), "Clavis is offered in the web app, with no tab host");
  ok(await w.evaluate(() => document.querySelector("input.wb-in").placeholder === E.t("web.engPh")), "the address says it searches with Clavis");
  const lakayKeys = () => w.evaluate(() => Object.keys(localStorage).filter(k => k.indexOf("emporium.") === 0).sort().map(k => [k, localStorage.getItem(k)]));
  const before = await lakayKeys();

  console.log("3. words typed in the address open Clavis in a new tab");
  ok(await w.evaluate(() => new Promise(r => setTimeout(() => { const x = window.open("about:blank", "_blank"); r(x === null); if (x) x.close(); }, 5600))),
    "this browser's pop-up blocker is on: a tab asked for with no press of a key is refused");
  const words = "Haitian proverbs about the sea";
  const opened = (fn) => Promise.all([ctx.waitForEvent("page", { timeout: 20000 }), fn()]).then(r => r[0]);
  const tab = await opened(async () => { await w.fill("input.wb-in", words); await w.press("input.wb-in", "Enter"); });
  watch(tab, "clavis");
  ok(tab.url() === base + "/lakay/clavis/index.html?cvwin=1#/search?q=" + encodeURIComponent(words) + "&m=everyday", "the new tab is Clavis beside Lakay, with the words (" + tab.url().slice(base.length) + ")");
  await tab.waitForFunction(() => window.__cvReady === true, null, { timeout: 90000 }); await wait(tab, 800);
  ok(await tab.evaluate(q => window.LV && LV.route && LV.route().path === "search" && LV.route().p.q === q, words), "Clavis is open on the search for those words");
  ok(await tab.evaluate(() => !document.getElementById("door") && sessionStorage.getItem("lv_door") === "1"), "straight past Clavis's welcome door, as whatever is handed to Clavis goes (its mark cvwin)");
  ok(await tab.evaluate(() => window.opener === null), "the new tab has no hold on Lakay's page (noopener)");
  ok(await w.evaluate(() => E.ui.current === "web" && E.books.isOpen === true), "Lakay stays where it was, its books open");
  ok(site.asked.indexOf("/lakay/clavis/index.html") >= 0, "Clavis's page came from the website itself, the first time");
  const csw = await until(() => tab.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.active && r.active.state === "activated" ? { scope: r.scope, script: r.active.scriptURL } : null)), 60000);
  ok(csw && csw.scope === base + "/lakay/clavis/" && csw.script === base + "/lakay/clavis/sw.js", "Clavis's own keeper is at work for /lakay/clavis/ and nothing beyond it");
  const regs = await w.evaluate(() => navigator.serviceWorker.getRegistrations().then(rs => rs.map(r => r.scope).sort()));
  ok(regs.join() === [base + "/lakay/", base + "/lakay/clavis/"].join(), "the two keepers stand side by side, each for its own folder");
  const keeps = await until(() => tab.evaluate(async (k) => { const ks = await caches.keys(); if (ks.indexOf(k) < 0) return null; const out = {};
    for (const n of ks) { const c = await caches.open(n); out[n] = (await c.keys()).map(r => { const u = new URL(r.url); return u.pathname + u.search; }); } return out; }, "clavis-" + KEEP), 30000) || {};
  const ck = keeps["clavis-" + KEEP] || [], lk = keeps["lakay-web-" + BUILD] || [];
  ok(["/lakay/clavis/", "/lakay/clavis/index.html", "/lakay/clavis/manifest.webmanifest", "/lakay/clavis/icons/seal-192.png", "/lakay/clavis/icons/seal-night-32.png"].every(f => ck.indexOf(f) >= 0),
    "Clavis's keeper keeps its page, its manifest and its icons, in its own keep (clavis-" + KEEP + ", " + ck.length + " files)");
  ok(lk.length > 0 && !lk.some(f => f.indexOf("/lakay/clavis/") === 0), "Lakay's keep holds none of Clavis (" + lk.length + " files of Lakay's own)");
  const pageCopies = ck.filter(f => /^\/lakay\/clavis\/(index\.html)?(\?|$)/.test(f)).sort();
  const used = await tab.evaluate(() => navigator.storage && navigator.storage.estimate ? navigator.storage.estimate().then(e => e.usage) : 0);
  console.log("       (Clavis's keep holds its page at " + pageCopies.length + " addresses: " + pageCopies.join(", ") + "; the site's storage in this browser: " + (used / 1e6).toFixed(1) + " MB)");
  ok(Object.keys(keeps).every(n => n === "lakay-web-" + BUILD || n === "clavis-" + KEEP || n === "clavis-pictures"), "no keep but Lakay's and Clavis's (" + Object.keys(keeps).join(", ") + ")");
  const cl = await tab.evaluate(() => Object.keys(localStorage));
  const strange = cl.filter(k => k.indexOf("emporium.") !== 0 && !OURS.test(k));
  ok(strange.length === 0, "Clavis keeps its own things under its own names only (" + cl.filter(k => k.indexOf("emporium.") !== 0).length + " of its keys" + (strange.length ? "; strange: " + strange.join(", ") : "") + ")");
  ok(JSON.stringify(await lakayKeys()) === JSON.stringify(before), "Lakay's own settings are untouched by Clavis");
  const dbs = await w.evaluate(() => indexedDB.databases ? indexedDB.databases().then(l => l.map(d => d.name).sort()) : []);
  ok(dbs.indexOf("emporium-practice") >= 0 && dbs.every(n => /^(emporium|emporium-practice|clavis)$/.test(n)), "the browser's databases are Lakay's books and Clavis's own store, apart (" + dbs.join(", ") + ")");

  console.log("4. Home's round way, the exchange rates, the Browser's menu and Price check open Clavis too");
  await w.evaluate(() => E.web.api.home()); await wait(w, 600);
  const way = await w.$("button.nh-way.clavis");
  ok(!!way, "Home offers its round way to Clavis");
  const t2 = way ? await opened(() => way.click()) : null;
  ok(!!t2 && t2.url() === base + "/lakay/clavis/index.html#/home", "the way opens Clavis with no words (" + (t2 ? t2.url().slice(base.length) : "none") + ")");
  if (t2) {
    watch(t2, "clavis"); await t2.waitForFunction(() => window.__cvReady === true, null, { timeout: 90000 }); await wait(t2, 800);
    ok(await t2.evaluate(() => !!document.getElementById("door")), "opened with no words, Clavis opens as on its own website, at its welcome door");
    await t2.click("#door-open"); await wait(t2, 900);
    ok(await t2.evaluate(() => !document.getElementById("door") && LV.route().path === "home"), "and its Open the search engine leads to Clavis's Home");
    await t2.close();
  }
  await w.evaluate(() => E.web.api.home()); await wait(w, 600);
  ok(await w.evaluate(() => document.querySelector(".nh-fx p").textContent === E.t("web.fxLead")), "the exchange rates are asked of Clavis");
  const pair = await w.$(".nh-fx button.nt-chip");
  const t3 = pair ? await opened(() => pair.click()) : null;
  ok(!!t3 && /\/lakay\/clavis\/index\.html\?cvwin=1#\/search\?q=exchange%20rate%20[A-Z]{3}%20[A-Z]{3}&m=everyday$/.test(t3.url()), "a pair's words go to Clavis, past its door (" + (t3 ? decodeURIComponent(t3.url().slice(base.length)) : "none") + ")");
  if (t3) { watch(t3, "clavis"); await t3.close(); }
  await w.click("button.wb-k.wb-more"); await wait(w, 400);
  const mi = await w.$("div.wb-menu button.wb-mi");
  ok(!!mi && (await mi.evaluate(b => b.textContent)) === (await w.evaluate(() => E.t("web.engTip"))), "the Browser's menu offers Clavis first");
  const tm = mi ? await opened(() => mi.click()) : null;
  ok(!!tm && tm.url() === base + "/lakay/clavis/index.html#/home", "and opens it in a new tab, with no words (" + (tm ? tm.url().slice(base.length) : "none") + ")");
  if (tm) { watch(tm, "clavis"); await tm.close(); }
  const pc = "proverbs about the rain";
  await w.click("#rail-find"); await wait(w, 500); await w.fill("#findQ", pc); await wait(w, 500);
  const fw = await w.$("#findWeb");
  ok(!!fw, "Price check, finding nothing in the store, offers its words to Clavis");
  const tp = fw ? await opened(() => fw.click()) : null;
  ok(!!tp && tp.url() === base + "/lakay/clavis/index.html?cvwin=1#/search?q=" + encodeURIComponent(pc) + "&m=everyday", "and its key opens Clavis in a new tab with them, past its door (" + (tp ? decodeURIComponent(tp.url().slice(base.length)) : "none") + ")");
  if (tp) { watch(tp, "clavis"); await tp.close(); }
  await w.evaluate(() => E.setLang("fr")); await wait(w, 300);
  const t4 = await opened(async () => { await w.fill("input.wb-in", "proverbes de la mer"); await w.press("input.wb-in", "Enter"); });
  ok(/\/lakay\/clavis\/index\.html\?cvwin=1#\/search\?q=proverbes%20de%20la%20mer&m=everyday$/.test(t4.url()), "in French too, the words go to Clavis as typed");
  watch(t4, "clavis"); await t4.close();
  await w.evaluate(() => E.setLang("en")); await wait(w, 300);
  const after = await w.evaluate(async (k) => { const c = await caches.open(k); const pages = (await c.keys()).map(r => { const u = new URL(r.url); return u.pathname + u.search; })
    .filter(f => /^\/lakay\/clavis\/(index\.html)?(\?|$)/.test(f)).sort(); const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : {}; return { pages, used: e.usage || 0 }; }, "clavis-" + KEEP);
  console.log("       (after Clavis has been opened with words and without: its keep holds its page at " + after.pages.length + " addresses: " + after.pages.join(", ") + "; the site's storage in this browser: " + (after.used / 1e6).toFixed(1) + " MB)");
  ok(await w.evaluate(() => !E.web.api.data().hist.some(x => /proverbs|proverbes|exchange/.test(x.url))), "the words are not kept in Lakay's History (Clavis keeps its own)");
  ok(await w.evaluate(() => E.web.fromClavis("https://example.org/", false) === ""), "nothing is taken as Clavis's: Clavis opens its own links, in its own tab");

  console.log("5. when Lakay locks, and with no connection");
  await w.evaluate(() => E.books.lock("test")); await wait(w, 700);
  ok(await w.evaluate(() => E.books.isOpen === false) && !tab.isClosed(), "Lakay locks; Clavis's tab is the browser's own and stays open, as the privacy notice says");
  await site.stop();
  await tab.reload(); await tab.waitForFunction(() => window.__cvReady === true, null, { timeout: 90000 });
  ok(true, "with the website gone, Clavis opens again from its own keeper");
  const t5 = await ctx.newPage(); watch(t5, "clavis");
  await t5.goto(base + "/lakay/clavis/index.html#/home"); await t5.waitForFunction(() => window.__cvReady === true, null, { timeout: 90000 });
  ok(true, "and a new tab finds it there too");
  await t5.close();
  await w.reload(); await w.waitForSelector("#introEnter", { timeout: 30000 });
  ok(true, "Lakay opens again from its own keeper");
  ok(outside.lakay.length === 0, "Lakay's page reached for nothing outside the site" + (outside.lakay.length ? " (" + outside.lakay.slice(0, 3).join(" ") + ")" : ""));
  console.log("       (Clavis, asked to search, reached for " + outside.clavis.length + " outside addresses; in this test none answered)");
  ok(errors.length === 0, "no page error in Lakay" + (errors.length ? " (" + errors.slice(0, 3).join(" | ") + ")" : ""));
  ok(csp.length === 0, "Lakay's policy refused nothing" + (csp.length ? " (" + csp.slice(0, 2).join(" | ") + ")" : ""));
  ok(cerrors.length === 0, "no page error in Clavis" + (cerrors.length ? " (" + cerrors.slice(0, 3).join(" | ") + ")" : ""));
  await ctx.close();

  console.log("6. the apps' own page offers no web copy of Clavis");
  const desk = await browser.newPage(); desk.on("pageerror", e => errors.push("desk: " + e.message));
  await desk.addInitScript(() => { window.__opened = []; window.open = function (u, n, f) { window.__opened.push([String(u), n, f]); return null; }; });
  await desk.goto("file://" + path.join(APP, "Lakay.html")); await desk.waitForSelector("#introEnter", { timeout: 30000 });
  await desk.evaluate(() => { E.util.prefSet("tips", "0"); E.setLang("en"); });
  await desk.evaluate(() => E.books.openPractice().then(() => E.app.opened(true))); await desk.waitForSelector(".shell", { timeout: 90000 });
  await desk.evaluate(() => E.ui.go("web")); await wait(desk, 900);
  ok(await desk.evaluate(() => E.web.api.engineOk() === false && !document.querySelector('meta[name="lakay-web"]')), "opened from disk, with no app around it, Lakay's page offers no Clavis, as before");
  await desk.fill("input.wb-in", "pain patate"); await desk.press("input.wb-in", "Enter"); await wait(desk, 700);
  const op = await desk.evaluate(() => window.__opened.map(o => o[0]));
  ok(op.length === 1 && op[0] === "https://duckduckgo.com/?q=pain%20patate" && !op.some(u => /clavis/.test(u)), "there, words go to the web's search, as before (" + op.join(" ") + ")");
  await desk.close();

  console.log("7. the words, the terms, the notices and the licence");
  const lp = await browser.newPage(); lp.on("pageerror", e => errors.push("words: " + e.message));
  await lp.goto("file://" + path.join(APP, "Lakay.html")); await lp.waitForSelector("#introEnter", { timeout: 30000 });
  const lines = await lp.evaluate(() => ["en", "fr", "ht"].map(l => { E.setLang(l); return [l, E.t("web.engNot"), E.t("web.fxNoClavis")]; }));
  const webName = { en: /web app/, fr: /app web/, ht: /aplikasyon wèb/ };
  ok(lines.every(([l, a, b]) => webName[l].test(a) && webName[l].test(b) && /iOS 17/.test(a + b) && /Fire/.test(a + b) && !/undefined|\{/.test(a + b)), "Lakay says Clavis also comes with its web app, in English, French and Kreyòl");
  await lp.close();
  const terms = require(path.join(ROOT, "src", "terms", "terms.json"));
  ok(terms.version.en === "Version 4, 24 December 2026" && terms.version.fr === "Version 4, 24 décembre 2026" && terms.version.ht === "Vèsyon 4, 24 desanm 2026", "the terms are version 4, of 24 December 2026, in each language");
  const priv = read("PRIVACY.txt").replace(/\s+/g, " ");
  ok(/In the web app, sites and Clavis open in new tabs of the browser: Clavis comes from the same website as Lakay and keeps its own store in that browser, one for everyone who uses it, apart from the books, which stay sealed with the Store Key/.test(priv),
    "the privacy notice says how Clavis keeps its store in the web app: one for everyone who uses that browser, apart from the sealed books");
  ok(/the sources it searches see the website's address, and never a person's name/.test(priv) && /and for Clavis's page when Clavis is opened there/.test(priv), "it says what the sources and the website's host see");
  ok(/in the web app, sites and Clavis stay open in the browser's own tabs until they are closed/.test(priv), "it says the browser's own tabs stay open when Lakay locks");
  ok(/at the same address for everyone, with a store of its own for each person at the till/.test(priv) && /iPhone and the iPad from iOS 17/.test(priv), "and what it said of the programs and the apps stands");
  const p6 = terms.privacy[5].b;
  ok(/Dans l'app web, les sites et Clavis s'ouvrent dans de nouveaux onglets du navigateur/.test(p6.fr) && /un seul pour tous ceux qui s'en servent/.test(p6.fr) &&
     /Nan aplikasyon wèb la, sit yo ak Clavis louvri nan nouvo onglè navigatè a/.test(p6.ht) && /yon sèl pou tout moun ki sèvi avè l/.test(p6.ht), "the French and Kreyòl say the same");
  const notices = read("THIRD_PARTY_NOTICES.txt"), flat = notices.replace(/\s+/g, " ");
  ok(/4\. CLAVIS, CARRIED IN LAKAY'S PROGRAMS, APPS AND WEB APP/.test(notices) && /and in a new tab of the browser from the web app, whose zip holds Clavis's website copy in the folder clavis beside Lakay's page/.test(flat), "the notices say the web app carries Clavis too");
  const lic = read("LICENCE.txt").replace(/\s+/g, " ");
  ok(/13\.1 Lakay's programs for computers, its apps for the iPhone, the iPad and the Fire tablet, and its web app carry the work of others/.test(lic) &&
     /that Lakay's programs for computers, its apps for the iPhone, the iPad and the Fire tablet, and its web app carry, listed in THIRD_PARTY_NOTICES\.txt/.test(lic), "the licence names the web app among what carries the work of others (1(h), 13.1)");
  let fresh = 0;
  for (const [script, arg] of [["release/licence/make_notices.py", "check"], ["release/licence/make_licence.py", "check"]]) { try { execFileSync("python3", ["-I", path.join(ROOT, script), arg], { stdio: "pipe" }); fresh++; } catch (e) { } }
  ok(fresh === 2, "the notices and the licence are as their makers write them");
  const POLICY27 = "default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; " +
    "media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'";
  const pol = f => ((/http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(read(f)) || [])[1] || "").replace(/'sha256-[^']*'/g, "'sha256-…'");
  const appPol = pol("app/Lakay.html"), webPol = pol("web/index.html");
  ok(appPol === POLICY27 && webPol === appPol.replace("img-src data: blob:;", "img-src data: blob: 'self';").replace("manifest-src 'none';", "manifest-src 'self';").replace("worker-src 'none';", "worker-src 'self';"),
    "Lakay's policies are unchanged: the apps' page as Build 27's, the web app's with its three own-site names only");
  ok(errors.length === 0, "no page error" + (errors.length ? " (" + errors.slice(0, 3).join(" | ") + ")" : ""));

  await browser.close();
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
