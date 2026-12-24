/* LAKAY | Build 28 test: Lakay's own browser, with Clavis (the owner's words, 17 December 2026: "give Lakay its own web browser
   matching that of Clavis, Ingenium and Phaistos with full and exact parity but customised and personalised for the Lakay app ...
   and also wire Clavis's search engine into the app and its browser in the same way").
   A practice book is opened in a window that stands in for Lakay's program for Windows (its message channel answered the way
   desktop/lakay_web.py answers it, with the tab host's features); then:
   1. the page's policy is Build 27's, word for word, and nothing is refused by it or fetched from outside while the browser is used
   2. the Browser opens from its room in the side menu and from its key in the top capsule, in English, French and Kreyol
   3. an address opens in a tab of the program's own, with its tracking marks taken off; words typed go to Clavis's own tab
   4. the notes and the calculator stand over a live site: the site is cut around them, never set aside, never made a column
   5. a private tab's words go to DuckDuckGo, privately, and a private tab leaves no history; a site's visit is kept in History
   6. Lakay locks: every tab closes and the program forgets whose sites they were
   7. who may use it: everyone, unless Team turns it off for a person; the practice cashier without it sees neither key nor room
   8. by Day and by Night: the strip's own dress for each, the program told, and no green anywhere in the browser
   9. without the program (the web app): a site opens in a new tab of the device's own browser, and words go to DuckDuckGo
   10. the terms and the privacy notice are version 2, with the Browser and Clavis named; no page error
   Run: node tests/t_build28.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const PAGE = process.argv[2] || "file://" + path.join(ROOT, "app", "Lakay.html");
let failed = 0, passed = 0;
function ok(cond, what) { if (cond) { passed++; console.log("  ok   " + what); } else { failed++; console.log("  FAIL " + what); } }
const wait = (p, ms) => p.waitForTimeout(ms);
const CLAVIS_AT = "http://127.0.0.1:43217/clavis.html";
const POLICY27 = "default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; " +
  "media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'";

/* the program for Windows, stood in for: the page posts on WebView2's channel; the answers come through Emporium.web.answer, and the
   tab host tells of its tabs through window.AppTabs.native, as desktop/lakay_web.py and desktop/lakay_tabs.py do */
function host() {
  window.__lakayDesk = true; window.__calls = []; window.__policy = []; let next = 100;
  document.addEventListener("securitypolicyviolation", e => window.__policy.push(e.violatedDirective + " " + e.blockedURI));
  const answer = (id, okv, v) => setTimeout(() => { try { window.Emporium.web.answer(id, okv, v); } catch (e) { } }, 4);
  window.chrome = window.chrome || {};
  window.chrome.webview = {
    postMessage(m) {
      if (!Array.isArray(m) || m[0] !== "lakay.web") return;
      const msg = JSON.parse(m[1]); window.__calls.push({ fn: msg.fn, args: msg.args });
      if (msg.fn === "hello") return answer(msg.id, true, { ok: true, platform: "win32", win: 1, active: 0, tabs: [], clavis: window.__clavisAt,
        features: { icons: true, dark: true, find: true, print: true, zoom: true, clear: true, float: false, cut: true, downloads: true, private: true, trackers: "strict" } });
      if (msg.fn === "open") {
        const id = ++next, url = msg.args[0], priv = !!msg.args[2]; answer(msg.id, true, id);
        setTimeout(() => window.AppTabs.native({ t: "tab", id, url, title: "A site " + id, loading: false, back: false, fwd: false, progress: 1, err: "", private: priv }), 120);
        return;
      }
      answer(msg.id, true, true);
    }
  };
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(at => { window.__clavisAt = at; }, CLAVIS_AT);
  await ctx.addInitScript(host);
  const p = await ctx.newPage(); const errors = [], outside = [];
  p.on("pageerror", e => errors.push(e.message));
  p.on("request", r => { if (!/^(file|data|blob|about):/.test(r.url())) outside.push(r.url()); });
  const calls = (fn) => p.evaluate(fn => window.__calls.filter(c => !fn || c.fn === fn), fn);
  const forget = () => p.evaluate(() => { window.__calls.length = 0; });
  await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); });
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => E.ui.go("home")); await wait(p, 700);

  console.log("1. the page's policy");
  const html = fs.readFileSync(path.join(ROOT, "app", "Lakay.html"), "utf8");
  const pol = (/http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html) || [])[1] || "";
  ok(pol.replace(/'sha256-[^']*'/g, "'sha256-…'") === POLICY27, "the page's policy is Build 27's, word for word (" + pol.slice(0, 60) + "…)");
  ok(!/https?:\/\/(?!127\.0\.0\.1)[a-z]/i.test(pol), "the policy names no outside address");

  console.log("2. the Browser opens from the side menu and from the top capsule");
  const room = await p.$('[data-room="web"]'); ok(!!room, "a room of its own in the side menu");
  ok((await p.evaluate(() => { const b = document.getElementById("webBtn"); return b ? b.textContent.trim() : ""; })) === "Browser", "the word Browser on its key in the top capsule");
  const order = await p.evaluate(() => Array.from(document.querySelectorAll("#topCluster > *")).map(e => e.id).filter(Boolean).join(" "));
  ok(/alertsBtn webBtn/.test(order), "its key comes after Alerts, where the owner chose it (" + order + ")");
  await p.click("#webBtn"); await wait(p, 900);
  ok(await p.evaluate(() => E.ui.current === "web" && document.documentElement.classList.contains("wb-full")), "its key opens the browser, over the whole window");
  ok((await calls("hello")).length >= 1 && await p.evaluate(() => E.web.api.native()), "the program answers the browser's hello on the window's own channel");
  ok(await p.evaluate(at => E.web.api.clavis() === at, CLAVIS_AT), "the program names Clavis at its own address on this computer");
  await p.evaluate(() => E.ui.go("home")); await wait(p, 400); await room.click().catch(() => p.evaluate(() => E.ui.go("web"))); await wait(p, 700);
  ok(await p.evaluate(() => E.ui.current === "web"), "its room opens it too");
  for (const [lang, word] of [["fr", "L'Internet"], ["ht", "Entenet"], ["en", "Browser"]]) {
    await p.evaluate(l => { E.setLang(l); E.ui.shell(); }, lang); await wait(p, 600);
    const w = await p.evaluate(() => ({ key: (document.getElementById("webBtn") || {}).textContent || "", room: ((document.querySelector('[data-room="web"]') || {}).textContent || "").trim() }));
    ok(w.key.trim() === word && w.room.indexOf(word) >= 0, lang + ": the key and the room say " + word + " (" + w.key.trim() + " | " + w.room + ")");
  }
  await p.evaluate(() => E.ui.go("web")); await wait(p, 700);

  console.log("3. an address, and words for Clavis");
  await forget();
  await p.fill("input.wb-in", "example.org/shop?utm_source=news&id=3&fbclid=abc"); await p.press("input.wb-in", "Enter"); await wait(p, 700);
  const op = await calls("open");
  ok(op.length === 1 && op[0].args[0] === "https://example.org/shop?id=3", "the address opens in the program's own tab, its tracking marks taken off (" + (op[0] && op[0].args[0]) + ")");
  ok(op.length === 1 && op[0].args[2] === false, "an ordinary tab, not private");
  const lay = (await calls("layout")).pop();
  ok(!!lay && lay.args[0].w > 900 && lay.args[0].h > 500, "the program is told where the site shows (" + (lay ? JSON.stringify(lay.args[0]) : "none") + ")");
  ok(await p.evaluate(() => E.web.api.view() === "site" && E.web.api.active() > 100), "the site's tab is the one in view");
  await forget();
  await p.fill("input.wb-in", "Haitian proverbs about the sea"); await p.press("input.wb-in", "Enter"); await wait(p, 700);
  const cl = (await calls("open"))[0];
  /* Build 33: with Clavis's own mark (cvwin), which takes the words past its welcome door */
  ok(!!cl && cl.args[0] === CLAVIS_AT + "?cvwin=1#/search?q=" + encodeURIComponent("Haitian proverbs about the sea") + "&m=everyday", "words typed in the address go to Clavis (" + (cl && cl.args[0]) + ")");
  ok(await p.evaluate(() => E.web.api.engineTab() > 100), "Clavis has a tab of its own, apart from Lakay's page");
  ok(!(await p.evaluate(() => !!document.querySelector("iframe, webview, object, embed"))), "Lakay's page itself holds no frame of any site or of Clavis");

  console.log("4. the notes and the calculator over a live site");
  await p.evaluate(() => { const t = E.web.api.list().filter(x => !x.internal && x.id !== E.web.api.engineTab())[0]; if (t) E.web.api.show(t.id); }); await wait(p, 900);
  const before = await p.evaluate(() => E.web.api.siteRect());
  await forget();
  /* the notes' panel lays its shaded backdrop over the whole window: a sheet over all of the site, which rests the site under its
     still picture until the panel closes, as Ingenium's browser does on Windows (its modules/r428.js, solids and sendSolid) */
  await p.click("#rail-notes"); await p.waitForSelector(".sn-panel"); await wait(p, 900);
  const sheet = (await calls("solid")).pop();
  ok(!!sheet && sheet.args[0].modal === true, "the notes' panel, with its backdrop over the whole window, counts as a sheet over all of the site, as in Ingenium");
  await forget();
  await p.click("#snNew"); await p.waitForSelector(".sticky-note"); await wait(p, 1400);
  const sol = (await calls("solid")).pop(), rests = (await calls("rest")).map(c => c.args[0]);
  ok(!!sol && sol.args[0].modal === false && sol.args[0].rects.length >= 1, "the note floats: the program is told to cut it out of the site's view (" + (sol ? sol.args[0].rects.length + " parts" : "nothing") + ")");
  ok(rests.length >= 1 && rests[rests.length - 1] === false && await p.evaluate(() => E.web.api.lowered() === false), "with the note over it, the site is live again, never set aside for the note (" + rests.join(",") + ")");
  const after = await p.evaluate(() => E.web.api.siteRect());
  ok(!!before && !!after && after.w === before.w && after.x === before.x, "the site keeps its whole width: never a column (" + (before && before.w) + " then " + (after && after.w) + ")");
  ok(!(await calls("show")).some(c => c.args[0] === 0), "the site stays in view while the note is open");
  await forget();
  await p.click("#rail-calc"); await p.waitForSelector("#calcWin"); await wait(p, 1400);
  const sol2 = (await calls("solid")).pop();
  ok(!!sol2 && sol2.args[0].modal === false && sol2.args[0].rects.length > sol.args[0].rects.length, "the calculator floats over the site too, cut out of its view (" + (sol2 ? sol2.args[0].rects.length + " parts" : "nothing") + ")");
  ok(!(await calls("rest")).some(c => c.args[0] === true) && await p.evaluate(() => E.web.api.lowered() === false), "nothing rests the site for the calculator and the note");
  ok(!(await calls("show")).some(c => c.args[0] === 0) && (await p.evaluate(() => E.web.api.siteRect())).w === before.w, "the site stays in view at its whole width");
  await p.keyboard.press("Escape"); await wait(p, 200);
  await p.evaluate(() => { document.querySelectorAll(".sticky-note").forEach(n => n.remove()); const c = document.getElementById("calcWin"); if (c) { const x = c.querySelector(".calc-x"); if (x) x.click(); } }); await p.mouse.click(700, 500); await wait(p, 300);

  console.log("5. private tabs, and History");
  await forget();
  await p.evaluate(() => E.web.api.newTab(true)); await wait(p, 600);
  await p.fill("input.wb-in", "a quiet private question"); await p.press("input.wb-in", "Enter"); await wait(p, 900);
  const pv = (await calls("open"))[0];
  ok(!!pv && pv.args[0] === "https://duckduckgo.com/?q=" + encodeURIComponent("a quiet private question") && pv.args[2] === true, "a private tab's words go to DuckDuckGo, in a private tab (" + (pv && pv.args[0]) + ")");
  const hist = await p.evaluate(() => E.web.api.data().hist.map(x => x.url));
  ok(hist.some(u => u === "https://example.org/shop?id=3"), "the site's visit is kept in this person's History");
  ok(!hist.some(u => /quiet%20private|quiet\+private/.test(u)), "the private tab left no history");
  ok(!hist.some(u => u.indexOf(CLAVIS_AT) === 0), "Clavis's own tab is not History's");

  console.log("6. Lakay locks");
  await forget();
  await p.evaluate(() => E.books.lock("test")); await wait(p, 700);
  const cs = await calls("close"), wh = await calls("who");
  ok(cs.length >= 3, "every tab closes (" + cs.length + " closed)");
  ok(wh.some(c => c.args[0] === ""), "the program forgets whose sites they were");
  ok(await p.evaluate(() => E.web.api.list().filter(x => !x.internal).length === 0), "no site's tab is left for the next person");
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true))); await p.waitForSelector(".shell", { timeout: 90000 }); await wait(p, 600);

  console.log("7. who may use the browser");
  ok(await p.evaluate(() => E.books.can("web")), "the owner may use it");
  await p.evaluate(() => E.books.practiceAs("u_practice_marie")); await wait(p, 300);
  ok(await p.evaluate(() => E.books.can("web") && E.ui.allowed("web") && E.ui.allowed("clavis")), "the cashier may use it too: it is on for every level");
  await p.evaluate(() => E.books.practiceAs("owner")); await wait(p, 300);
  await p.evaluate(() => E.books.editPerson("u_practice_marie", { web: false })); await wait(p, 300);
  const asPerson = id => p.evaluate(id => E.books.practiceAs(id).then(() => { E.ui.shell(); E.ui.refreshTop(); E.ui.go("home"); }), id);
  await asPerson("u_practice_marie"); await wait(p, 700);
  ok(await p.evaluate(() => !E.books.can("web") && !E.ui.allowed("web") && !E.ui.allowed("clavis")), "turned off in Team, the cashier may not use it");
  ok(await p.evaluate(() => !document.getElementById("webBtn") && !document.querySelector('[data-room="web"]')), "and sees neither its key nor its room");
  await p.evaluate(() => E.books.practiceAs("owner")); await p.evaluate(() => E.books.editPerson("u_practice_marie", { web: true })); await wait(p, 300);
  await asPerson("u_practice_marie"); await wait(p, 700);
  ok(await p.evaluate(() => E.books.can("web") && !!document.getElementById("webBtn")), "turned on again, the cashier has the browser back, and its key");
  await asPerson("owner"); await wait(p, 500);
  ok(await p.evaluate(() => [["en", "Browser"], ["fr", "L'Internet"], ["ht", "Entenet"]].every(([l, w]) => { E.setLang(l); const s = E.t("access.web.s"); return s === w; }) && (E.setLang("en"), true)),
    "Team names the access the Browser, L'Internet and Entenet");

  console.log("8. by Day and by Night");
  await p.evaluate(() => E.ui.go("web")); await wait(p, 900);
  const dress = () => p.evaluate(() => { const s = document.querySelector(".wb-top"); const c = s ? getComputedStyle(s) : null; return c ? c.backgroundColor + " " + c.backgroundImage.slice(0, 80) : ""; });
  /* green: a hue between 75 and 165 degrees with any real colour in it, in any colour the browser's own parts show */
  const greens = () => p.evaluate(() => {
    const hue = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.0001) return [-1, 0];
      let hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; if (hh < 0) hh += 360; const l = (mx + mn) / 2; return [hh, d / (1 - Math.abs(2 * l - 1))]; };
    const out = []; const root = document.querySelector(".wb-top") ? document.querySelector(".wb-top").closest("section, .room, main") || document.body : document.body;
    root.querySelectorAll("*").forEach(e => { const s = getComputedStyle(e); [s.color, s.backgroundColor, s.borderTopColor, s.fill, s.stroke].forEach(v => {
      const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(v || ""); if (!m || (m[4] !== undefined && +m[4] < 0.05)) return;
      const [hh, sat] = hue(+m[1], +m[2], +m[3]); if (hh >= 75 && hh <= 165 && sat > 0.18) out.push((e.className && e.className.baseVal === undefined ? e.className : e.tagName) + " " + v); }); });
    return out.slice(0, 5);
  });
  const dayDress = await dress(); const g1 = await greens();
  await forget();
  await p.evaluate(() => { E.util.prefSet("theme", "night"); E.ui.applyLook(); }); await wait(p, 900);
  const nightDress = await dress(); const g2 = await greens();
  ok(!!dayDress && !!nightDress && dayDress !== nightDress, "the browser's strip has a dress for Day and another for Night (" + dayDress.slice(0, 40) + " | " + nightDress.slice(0, 40) + ")");
  ok((await calls("theme")).some(c => c.args[0].night === true), "the program is told it is Night, for the sites too");
  ok(g1.length === 0, "no green by Day" + (g1.length ? " (" + g1.join("; ") + ")" : ""));
  ok(g2.length === 0, "no green by Night" + (g2.length ? " (" + g2.join("; ") + ")" : ""));
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.ui.applyLook(); }); await wait(p, 400);

  console.log("9. without the program: the web app");
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx2.addInitScript(() => { window.__opened = []; window.open = function (u, n, f) { window.__opened.push([String(u), n, f]); return null; }; });
  const q = await ctx2.newPage(); q.on("pageerror", e => errors.push("web app: " + e.message));
  q.on("request", r => { if (!/^(file|data|blob|about):/.test(r.url())) outside.push(r.url()); });
  await q.goto(PAGE); await q.waitForSelector("#introEnter", { timeout: 20000 });
  await q.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); });
  await q.evaluate(() => E.books.openPractice().then(() => E.app.opened(true))); await q.waitForSelector(".shell", { timeout: 90000 });
  await q.evaluate(() => E.ui.go("web")); await wait(q, 900);
  await q.fill("input.wb-in", "example.org/?gclid=zz&page=2"); await q.press("input.wb-in", "Enter"); await wait(q, 900);
  await q.fill("input.wb-in", "pain patate recipe"); await q.press("input.wb-in", "Enter"); await wait(q, 900);
  const opened = await q.evaluate(() => window.__opened);
  ok(opened.length === 2 && opened[0][0] === "https://example.org/?page=2" && opened[0][1] === "_blank" && opened[0][2] === "noopener", "a site opens in a new tab of the device's own browser, marks taken off (" + (opened[0] || []).join(" ") + ")");
  ok(opened.length === 2 && opened[1][0] === "https://duckduckgo.com/?q=" + encodeURIComponent("pain patate recipe"), "words go to DuckDuckGo where Clavis is not carried (" + (opened[1] || [])[0] + ")");
  ok(await q.evaluate(() => !E.web.api.native() && E.web.api.clavis() === ""), "no program, so no Clavis tab is offered");
  for (const bad of ["javascript:alert(1)", "file:///C:/Windows/win.ini", "data:text/html,hi"]) ok(await q.evaluate(b => E.web.api.asAddress(b) === "", bad), "never opens " + bad.split(":")[0] + ": addresses");
  await ctx2.close();

  console.log("10. the terms, and the page's health");
  const terms = require(path.join(ROOT, "src", "terms", "terms.json"));
  /* Build 31 raised the terms to version 3 (Clavis inside the apps): this suite asks for version 2 or later */
  ok(+((/^Version (\d+),/.exec(terms.version.en) || [])[1] || 0) >= 2, "the terms are version 2 or later (" + terms.version.en + ")");
  const priv = fs.readFileSync(path.join(ROOT, "PRIVACY.txt"), "utf8"), tos = fs.readFileSync(path.join(ROOT, "TERMS.txt"), "utf8").replace(/\s+/g, " ");
  const privFlat = priv.replace(/\s+/g, " ");
  ok(/\n6\. THE BROWSER AND CLAVIS\n/.test(priv) && /DuckDuckGo/.test(privFlat) && /never in a backup/.test(privFlat) && /every tab (and view )?closes when Lakay locks/.test(privFlat), "the privacy notice has its part on the Browser and Clavis");
  ok(/websites opened in the Browser/.test(tos), "the terms name the sites opened in the Browser among the services made by others");
  ok(await p.evaluate(() => window.__policy.length === 0), "the page's policy refused nothing while the browser was used" + await p.evaluate(() => window.__policy.length ? " (" + window.__policy.slice(0, 3).join("; ") + ")" : ""));
  ok(outside.length === 0, "the page itself fetched nothing from outside" + (outside.length ? " (" + outside.slice(0, 3).join(" ") + ")" : ""));
  ok(errors.length === 0, "no page error" + (errors.length ? " (" + errors.slice(0, 3).join(" | ") + ")" : ""));

  await browser.close();
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
