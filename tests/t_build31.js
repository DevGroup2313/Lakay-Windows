/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 31 test: Clavis inside the apps for the iPhone, the iPad and the Fire tablet (src/js/32-browser.js, phone, views,
   phoneClavis, phoneLook, WB.fromClavis). The apps themselves (packages/ios/Shell/DeskView.swift, ClavisSchemeHandler.swift;
   packages/fire/.../ShellActivity.java) cannot run here: the Lakay-Apps workflows build them on GitHub. Here Lakay's page runs in
   Chromium beside stand ins for each app, answering as the app does; then the apps' own sources are read for what they promise.
   1. the iPhone and the iPad, where Clavis is offered (iOS 17 and later): words in the address, the Clavis way on Home and an
      exchange rate go to Clavis's own view, with the look, the language and the person's fingerprint, never a name; a site Clavis
      opens comes to Lakay's page first: kept in History unless private, cleaned of its tracking marks, refused when nobody may
      use the browser; the views close when Lakay locks and when another person comes, and turn with Lakay's Day and Night
   2. the Fire tablet, where Clavis is offered (a web view that keeps profiles apart): the same, through the app's own bridge
   3. where the app cannot keep each person apart (an iPhone before iOS 17, a Fire tablet without profiles): no Clavis is
      offered, words go to DuckDuckGo as before, and the views over Lakay still close when it locks and turn with its look
   4. the web app: no Clavis, and nothing asked of an app
   5. the apps' sources: one address for Clavis, the same for everyone, and a store of its own for each person; their
      workflows check Clavis's page by its size and SHA-256 and AndroidX WebKit by its SHA-256
   6. the words, the terms (version 3), the privacy notice and the notices; the page's policy unchanged; no page error, and
      nothing fetched from outside
   Run: node tests/t_build31.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const { chromium } = require("./_agreed");
const { execFileSync } = require("child_process");
const crypto = require("crypto"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const PAGE = process.argv[2] || "file://" + path.join(ROOT, "app", "Lakay.html");
let failed = 0, passed = 0;
function ok(cond, what) { if (cond) { passed++; console.log("  ok   " + what); } else { failed++; console.log("  FAIL " + what); } }
const wait = (p, ms) => p.waitForTimeout(ms);
const read = rel => fs.readFileSync(path.join(ROOT, rel), "utf8");
const POLICY27 = "default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; " +
  "media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'";
const DDG = q => "https://duckduckgo.com/?q=" + encodeURIComponent(q);

/* the app for the iPhone and the iPad, stood in for: its message handlers, as DeskView.swift registers them (lakayClavis only
   where Clavis is offered) */
function iosApp(clavis) {
  window.__got = { clavis: [], views: [], browse: [] };
  const hs = {
    lakayBrowse: { postMessage(m) { window.__got.browse.push(JSON.parse(m)); } },
    lakayViews: { postMessage(m) { window.__got.views.push(JSON.parse(m)); } }
  };
  if (clavis) hs.lakayClavis = { postMessage(m) { window.__got.clavis.push(JSON.parse(m)); } };
  window.webkit = { messageHandlers: hs };
}
/* the app for the Fire tablet, stood in for: its LakayShell bridge, as ShellActivity.java lends it (hasClavis is true only where
   the tablet's web view keeps profiles apart) */
function fireApp(clavis) {
  window.__got = { clavis: [], views: [], browse: [] };
  window.LakayShell = {
    browse(u, look, lang, priv) { window.__got.browse.push({ url: u, night: look === "night", lang, private: priv }); return true; },
    hasClavis() { return clavis; },
    clavis(q, look, lang, who) { if (!clavis) return false; window.__got.clavis.push({ q, night: look === "night", lang, who }); return true; },
    closeViews() { window.__got.views.push({ close: true }); },
    look(l) { window.__got.views.push({ look: l }); }
  };
}

(async () => {
  const browser = await chromium.launch();
  const errors = [], outside = [];
  async function app(stand, clavis, name) {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
    if (stand) await ctx.addInitScript(stand, clavis);
    else await ctx.addInitScript(() => { window.__opened = []; window.open = function (u, n, f) { window.__opened.push([String(u), n, f]); return null; }; });
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push(name + ": " + e.message));
    p.on("request", r => { if (!/^(file|data|blob|about):/.test(r.url())) outside.push(name + ": " + r.url()); });
    await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
    await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.setLang("en"); });
    await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
    await p.waitForSelector(".shell", { timeout: 90000 });
    await p.evaluate(() => E.ui.go("web")); await wait(p, 900);
    return { ctx, p };
  }
  const got = (p, what) => p.evaluate(w => window.__got[w].slice(), what);
  const forget = p => p.evaluate(() => { for (const k in window.__got) window.__got[k].length = 0; });
  const type = async (p, words) => { await p.fill("input.wb-in", words); await p.press("input.wb-in", "Enter"); await wait(p, 600); };
  const hist = p => p.evaluate(() => E.web.api.data().hist.map(x => x.url));

  /* the same checks for both apps where Clavis is offered */
  async function offered(p, label) {
    ok(await p.evaluate(() => E.web.api.engineOk() === true && E.web.api.native() === false), label + ": Clavis is offered, with no tab host");
    ok(await p.evaluate(() => document.querySelector("input.wb-in").placeholder === E.t("web.engPh")), label + ": the address says it searches with Clavis");
    await forget(p);
    await type(p, "Haitian proverbs about the sea");
    let c = await got(p, "clavis");
    ok(c.length === 1 && c[0].q === "Haitian proverbs about the sea" && c[0].night === false && c[0].lang === "en", label + ": words typed in the address go to Clavis's own view, with Day and English (" + JSON.stringify(c[0] || {}) + ")");
    ok(c.length === 1 && c[0].who === "practice", label + ": the practice store's fingerprint, never a person's name (" + (c[0] && c[0].who) + ")");
    ok((await got(p, "browse")).length === 0, label + ": nothing is searched on the web instead");
    ok(!(await hist(p)).some(u => /proverbs/.test(u)), label + ": the words are not kept in Lakay's History (Clavis keeps its own)");
    await forget(p);
    await p.evaluate(() => E.web.api.home()); await wait(p, 500);
    const way = await p.$("button.nh-way.clavis");
    ok(!!way, label + ": Home offers its round way to Clavis");
    if (way) { await way.click(); await wait(p, 500); }
    c = await got(p, "clavis");
    ok(c.length === 1 && c[0].q === "", label + ": the way opens Clavis as it was left, with no words");
    await forget(p);
    const pair = await p.$(".nh-fx button.nt-chip");
    ok(!!pair && await p.evaluate(() => document.querySelector(".nh-fx p").textContent === E.t("web.fxLead")), label + ": the exchange rates are asked of Clavis");
    if (pair) { await pair.click(); await wait(p, 500); }
    c = await got(p, "clavis");
    ok(c.length === 1 && /^exchange rate [A-Z]{3} [A-Z]{3}$/.test(c[0].q), label + ": a pair's words go to Clavis (" + (c[0] && c[0].q) + ")");
    await forget(p);
    await p.evaluate(() => E.setLang("fr")); await type(p, "proverbes de la mer");
    c = await got(p, "clavis");
    ok(c.length === 1 && c[0].lang === "fr", label + ": Clavis is told Lakay's language (" + (c[0] && c[0].lang) + ")");
    await p.evaluate(() => E.setLang("en")); await wait(p, 300);

    await forget(p);
    const a = await p.evaluate(() => E.web.fromClavis("https://example.org/fares?utm_source=clavis&id=7&fbclid=x", false));
    let b = await got(p, "browse");
    ok(a === "opened" && b.length === 1 && b[0].url === "https://example.org/fares?id=7" && b[0].private === false, label + ": a site Clavis opens comes to Lakay first, its tracking marks taken off (" + a + " " + (b[0] && b[0].url) + ")");
    ok((await hist(p))[0] === "https://example.org/fares?id=7", label + ": and is kept in this person's History");
    await forget(p);
    const a2 = await p.evaluate(() => E.web.fromClavis("https://fares.example.net/trip?ref=quiet", true));
    b = await got(p, "browse");
    ok(a2 === "opened" && b.length === 1 && b[0].private === true, label + ": a private one opens privately (" + a2 + ")");
    ok(!(await hist(p)).some(u => /fares\.example\.net/.test(u)), label + ": and leaves no history");
    ok(await p.evaluate(() => ["javascript:alert(1)", "file:///etc/passwd", "data:text/html,hi", ""].every(u => E.web.fromClavis(u, false) === "refused")), label + ": never opens javascript:, file: or data: addresses");
    ok((await got(p, "browse")).length === 1, label + ": nothing more was opened for them (only the private page before them)");

    await p.evaluate(() => E.books.editPerson("u_practice_marie", { web: false })); await wait(p, 200);
    await forget(p);
    await p.evaluate(() => E.books.practiceAs("u_practice_marie")); await wait(p, 500);
    ok((await got(p, "views")).some(v => v.close === true), label + ": another person at the till: the views over Lakay close");
    ok(await p.evaluate(() => E.web.fromClavis("https://example.org/", false) === "refused"), label + ": a person who may not use the browser is refused what Clavis opens");
    await p.evaluate(() => E.books.practiceAs("owner")); await p.evaluate(() => E.books.editPerson("u_practice_marie", { web: true })); await wait(p, 300);

    await forget(p);
    await p.evaluate(() => { E.util.prefSet("theme", "night"); E.ui.applyLook(); }); await wait(p, 600);
    ok((await got(p, "views")).some(v => v.look === "night"), label + ": Lakay turns to Night: the views over it are told at once");
    await type(p, "night market");
    c = await got(p, "clavis");
    ok(c.length === 1 && c[0].night === true, label + ": and Clavis opens by Night");
    await forget(p);
    await p.evaluate(() => { E.util.prefSet("theme", "day"); E.ui.applyLook(); }); await wait(p, 600);
    ok((await got(p, "views")).some(v => v.look === "day"), label + ": back to Day, told at once");
    await forget(p);
    await p.evaluate(() => { E.util.prefSet("theme", "day"); E.ui.applyLook(); }); await wait(p, 400);
    ok(!(await got(p, "views")).some(v => v.look), label + ": the same look is not told twice");

    await forget(p);
    await p.evaluate(() => E.books.lock("test")); await wait(p, 600);
    ok((await got(p, "views")).some(v => v.close === true), label + ": Lakay locks: every view over it closes, the site's and Clavis's");
    ok(await p.evaluate(() => E.web.fromClavis("https://example.org/", false) === "refused"), label + ": once locked, nothing Clavis asks for opens");
  }

  console.log("1. the iPhone and the iPad, where Clavis is offered");
  let r = await app(iosApp, true, "iPhone");
  await offered(r.p, "iPhone");
  await r.ctx.close();

  console.log("2. the Fire tablet, where Clavis is offered");
  r = await app(fireApp, true, "Fire");
  await offered(r.p, "Fire");
  await r.ctx.close();

  console.log("3. where the app cannot keep each person apart");
  for (const [stand, label] of [[iosApp, "iPhone before iOS 17"], [fireApp, "Fire without profiles"]]) {
    r = await app(stand, false, label); const p = r.p;
    ok(await p.evaluate(() => E.web.api.engineOk() === false), label + ": no Clavis is offered");
    await forget(p);
    await type(p, "pain patate recipe");
    const b = await got(p, "browse");
    ok(b.length === 1 && b[0].url === DDG("pain patate recipe") && (await got(p, "clavis")).length === 0, label + ": words go to DuckDuckGo, in the app's own view, as before (" + (b[0] && b[0].url) + ")");
    await p.evaluate(() => E.web.api.home()); await wait(p, 500);
    ok(await p.evaluate(() => !document.querySelector("button.nh-way.clavis") && document.querySelector(".nh-fx p").textContent === E.t("web.fxNoClavis")), label + ": Home offers no way to Clavis, and says the rates are searched on the web");
    ok(await p.evaluate(() => E.web.fromClavis("https://example.org/", false) === ""), label + ": nothing is taken as Clavis's");
    await forget(p);
    await p.evaluate(() => { E.util.prefSet("theme", "night"); E.ui.applyLook(); }); await wait(p, 600);
    ok((await got(p, "views")).some(v => v.look === "night"), label + ": the views over Lakay still turn with its Night");
    await forget(p);
    await p.evaluate(() => E.books.lock("test")); await wait(p, 600);
    ok((await got(p, "views")).some(v => v.close === true), label + ": and still close when Lakay locks");
    await r.ctx.close();
  }

  console.log("4. the web app");
  r = await app(null, false, "web app");
  ok(await r.p.evaluate(() => E.web.api.engineOk() === false && E.web.fromClavis("https://example.org/", false) === ""), "no Clavis, and nothing is taken as Clavis's");
  await r.p.evaluate(() => E.books.lock("test")); await wait(r.p, 500);
  ok(await r.p.evaluate(() => E.books.isOpen === false), "it locks as before, with no app to tell");
  await r.ctx.close();

  console.log("5. the apps' sources");
  const meta = JSON.parse(read("app/clavis.json")), page = fs.readFileSync(path.join(ROOT, "app", "clavis.html"));
  ok(page.length === meta.size && crypto.createHash("sha256").update(page).digest("hex") === meta.sha256, "Clavis's page is the one its measures name (" + meta.build + ", " + page.length + " bytes)");
  const sch = read("packages/ios/Shell/ClavisSchemeHandler.swift"), desk = read("packages/ios/Shell/DeskView.swift");
  ok(/static let scheme = "carpe-app"/.test(sch) && /static let host = "clavis"/.test(sch) && /URL\(string: scheme \+ ":\/\/" \+ host \+ "\/clavis\.html" \+ route\)/.test(sch) && !/who[^\n]*URL\(string:/.test(sch),
    "iPhone and iPad: one address for Clavis, the same for everyone (carpe-app://clavis/clavis.html)");
  ok(/SHA256\.hash\(data: Data\(\("lakay-clavis\|" \+ who\)\.utf8\)\)/.test(sch) && /WKWebsiteDataStore\(forIdentifier: ClavisSchemeHandler\.storeID\(for: who\)\)/.test(desk), "iPhone and iPad: a store of its own for each person, named from the fingerprint alone");
  ok(/guard #available\(iOS 17\.0, \*\) else \{ return false \}/.test(sch) && /if ClavisSchemeHandler\.carried \{\s*scripts\.add\(self, name: "lakayClavis"\)/.test(desk), "iPhone and iPad: Clavis is offered only from iOS 17, where stores can be kept apart");
  ok(/scripts\.add\(self, name: "lakayViews"\)/.test(desk) && /case "lakayClavis", "lakayViews":/.test(desk), "iPhone and iPad: the views close and turn wherever the app runs");
  const java = read("packages/fire/src/app/emporium/shell/ShellActivity.java");
  ok(/CLAVIS_HOST = "clavis\.invalid"/.test(java) && /"https:\/\/" \+ CLAVIS_HOST \+ "\/clavis\.html"/.test(java), "Fire: one address for Clavis, the same for everyone (https://clavis.invalid/clavis.html, served from the app)");
  ok(/WebViewFeature\.isFeatureSupported\(WebViewFeature\.MULTI_PROFILE\)/.test(java) && /clavisOffered = profilesOk && clavisCarried\(\)/.test(java) && /public boolean hasClavis\(\) \{\s*return clavisOffered;\s*\}/.test(java), "Fire: Clavis is offered only where the web view keeps profiles apart");
  ok(/CLAVIS_PROFILE \+ who/.test(java) && /WebViewCompat\.setProfile\(/.test(java), "Fire: a profile of its own for each person, named from the fingerprint alone");
  const fire = read("release/workflows/fire.yml"), ios = read("release/workflows/ios.yml"), proj = read("packages/ios/project.yml");
  ok(/27bc203135f05b984fc218d5a9c709f0949a19a488615f2349ebdcd9e6f722a2/.test(fire) && /sha256sum -c/.test(fire), "the Fire workflow takes AndroidX WebKit 1.9.0 and checks it by its SHA-256");
  ok(/clavis\.json/.test(fire) && /clavis\.json/.test(ios) && /assets\/clavis\/clavis\.html/.test(fire) && /clavis\/clavis\.html/.test(ios), "both workflows check Clavis's page against its measures, and again inside the app they make");
  ok(/path: Shell\/clavis/.test(proj) && /CryptoKit\.framework/.test(proj), "the iPhone and iPad project carries Clavis's page as a resource");
  const kits = read("release/device_repos.py");
  ok(/"apps": \{[\s\S]*?"paths": \["packages\/ios", "packages\/fire", "app\/clavis\.html", "app\/clavis\.json"\]/.test(kits), "the apps' repository is given Clavis's page and its measures");

  console.log("6. the words, the terms and the notices");
  const words = await browser.newPage(); words.on("pageerror", e => errors.push("words: " + e.message));
  await words.goto(PAGE); await words.waitForSelector("#introEnter", { timeout: 20000 });
  const lines = await words.evaluate(() => ["en", "fr", "ht"].map(l => { E.setLang(l); return [E.t("web.engNot"), E.t("web.fxNoClavis")]; }));
  ok(lines.every(([a, b]) => /iOS 17/.test(a) && /iOS 17/.test(b) && /Fire/.test(a) && /Fire/.test(b)), "Lakay says where Clavis is, in English, French and Kreyòl: the programs, iOS 17, and Fire tablets that keep each person apart");
  ok(lines.every(([a, b]) => a !== b && !/Version|undefined|\{/.test(a + b)), "each line is its own, with nothing left unfilled");
  await words.close();
  const terms = require(path.join(ROOT, "src", "terms", "terms.json"));
  /* Build 32 made version 4 (Clavis in the web app), of the same day */
  const vn = (s, w) => +((new RegExp("^" + w + " (\\d+), ").exec(s) || [])[1] || 0);
  ok(vn(terms.version.en, "Version") >= 3 && vn(terms.version.fr, "Version") >= 3 && vn(terms.version.ht, "Vèsyon") >= 3 && /24 December 2026$/.test(terms.version.en) && /24 décembre 2026$/.test(terms.version.fr) && /24 desanm 2026$/.test(terms.version.ht),
    "the terms are version 3 or later, of 24 December 2026, in each language (" + terms.version.en + ")");
  const priv = read("PRIVACY.txt").replace(/\s+/g, " ");
  ok(/iPhone and the iPad from iOS 17/.test(priv) && /Fire tablet whose web view can keep each person apart/.test(priv), "the privacy notice names the apps that carry Clavis");
  ok(/at the same address for everyone, with a store of its own for each person at the till/.test(priv) && /they see one address for everyone, and never a person's name/.test(priv), "it says the sources see one address for everyone, and never a person's name");
  ok(/A private tab or view keeps nothing, and every tab and view closes when Lakay locks/.test(priv), "it says every tab and view closes when Lakay locks");
  const fr = terms.privacy[5].b.fr, ht = terms.privacy[5].b.ht;
  ok(/à partir d'iOS 17/.test(fr) && /à la caisse/.test(fr) && /depi iOS 17/.test(ht) && /nan kès la/.test(ht), "the French and Kreyòl say the same");
  const notices = read("THIRD_PARTY_NOTICES.txt");
  ok(/The app for the Fire tablet:\n- AndroidX WebKit 1\.9\.0/.test(notices) && /Apache License\s+Version 2\.0, January 2004/.test(notices) && /Copyright 2015 The Chromium Authors/.test(notices), "the notices name AndroidX WebKit and Chromium's boundary interfaces in the Fire app, with their licences' texts");
  ok(/4\. CLAVIS, CARRIED IN LAKAY'S PROGRAMS(, | AND )APPS/.test(notices), "the notices say Clavis is carried in the apps too");
  let fresh = false; try { execFileSync("python3", ["-I", path.join(ROOT, "release", "licence", "make_notices.py"), "check"], { stdio: "pipe" }); fresh = true; } catch (e) { }
  ok(fresh, "the notices are as their maker writes them");
  const html = read("app/Lakay.html");
  const pol = (/http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html) || [])[1] || "";
  ok(pol.replace(/'sha256-[^']*'/g, "'sha256-…'") === POLICY27, "the page's policy is Build 27's, word for word");
  ok(outside.length === 0, "nothing was fetched from outside" + (outside.length ? " (" + outside.slice(0, 3).join(" ") + ")" : ""));
  ok(errors.length === 0, "no page error" + (errors.length ? " (" + errors.slice(0, 3).join(" | ") + ")" : ""));

  await browser.close();
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
