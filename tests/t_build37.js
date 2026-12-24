/* LAKAY | Build 37 test: the rest of the parity list's recommended items, after the owner's words (17 December 2026): "I want Lakay
   to have every fix and recent upgrades and updates made to the Schedae panel and the sticky notes and side menus as well as any
   other shared features and functions with Ingenium and Clavis that the Lakay app may be missing. I want full and absolute parity",
   and her answer to the parity list (24 December 2026): "Port recommended items". A practice book is opened; then:
   C1. the side menu's groups fold: each group's name is a key; pressed (or with Enter and Space) its rooms go and periwinkle dots
       stand for them; the choice is kept on the device; going to a room of a folded group opens it; the narrow menu shows every room
   C2. the flag shows the language in use and opens the list of Lakay's languages: in the top bar and on the welcome door; the row
       in use chosen and ticked, each name in its own language and in the language of the moment; arrows, Home, End and letters;
       Escape and a press outside close it; a choice changes every word, and the keyboard goes back to the flag; under Calm it is quick
   F1. the same flag and list on Before you begin, the terms' sheet, which stays until it is agreed
   E1. on the Mac, where Lakay's page lies clear over the site, a site is never set aside under its still picture, even under a sheet
       over all of it; on Windows it is, as before
   C3. on Windows 10 and older, and only there, the side keys show Microsoft's Fluent Emoji drawings, byte for byte the files in
       src/emoji, named in the notices; Windows 11, the Mac and others keep their own emoji
   D1. What's new, in About and in the Guidebook: Builds 37 back to 26, newest first, the newest open, the older ones opening with
       Read more and folding with Fold; the same cards in English, French and Kreyòl; nothing moves under Calm
   and her rule of 24 December 2026: "I want the side buttons for Clavis to be hidden from view when it is opened inside of my apps
   that have their own side buttons. The rule should be that only the hosting app's side buttons should be there": Clavis's own page,
   loaded as each of Lakay's programs and apps loads it, with the bridge each lends it (Windows and the Mac, the iPhone and the iPad,
   the Fire tablet), shows none of its own side keys, while the same page loaded bare shows them;
   and: the page's policy unchanged; every new word in three languages; Day and Night readable; no green; no page error; nothing
   asked of any outside address.
   Run: node tests/t_build37.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), http = require("http");
const { execFileSync } = require("child_process");
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const plain = require("playwright").chromium;  /* Playwright as it is, for the terms' sheet, which only a device yet to agree is shown */
const ROOT = path.resolve(__dirname, "..");
const PAGE = process.argv[2] || "file://" + path.resolve(ROOT, "app", "Lakay.html");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const POLICY27 = "default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; " +
  "media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'";
const CLAVIS_AT = "http://127.0.0.1:42083/clavis.html";
let passed = 0, failed = 0;
function ok(c, m) { if (c) { passed++; console.log("  ok  " + m); } else { failed++; console.log("  NOT " + m); } }
const wait = (p, ms) => p.waitForTimeout(ms);
/* green, as Lakay's rule forbids it: a colour whose green stands clearly above its red and its blue */
function greenIn(css) { return (css.match(/rgba?\([^)]*\)/g) || []).some(c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return g > r + 24 && g > b + 24; }); }
const looks = (p, sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => { const s = getComputedStyle(e); return s.color + s.backgroundColor + s.backgroundImage + s.boxShadow + s.borderColor; }).join(" "), sel);
const theme = (p, m) => p.evaluate(m => { E.util.prefSet("theme", m); E.ui.applyLook(); }, m);
/* the contrast of two colours, as WCAG reckons it */
function contrast(a, b) {
  const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05);
}

async function open(browser, opts, url) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, opts || {}));
  const p = await ctx.newPage(); const errors = [], outside = [];
  p.on("pageerror", e => errors.push(e.message));
  p.on("request", r => { if (!/^(file|data|blob|about):/.test(r.url())) outside.push(r.url()); });
  await p.goto(url || PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.util.prefSet("calm", "0"); E.setLang("en"); });
  return { ctx, p, errors, outside };
}
async function into(p) {
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => E.ui.go("home")); await wait(p, 500);
}
/* the list of languages, as it stands */
const list = p => p.evaluate(() => {
  const q = document.getElementById("lkLangPop"); if (!q) return null; const r = q.getBoundingClientRect();
  return { hidden: q.hidden, role: q.getAttribute("role"), label: q.getAttribute("aria-labelledby") ? (document.getElementById(q.getAttribute("aria-labelledby")) || {}).textContent : q.getAttribute("aria-label"),
    box: { x: r.left, y: r.top, w: r.width, h: r.height }, anim: getComputedStyle(q).animationName,
    rows: [...q.querySelectorAll(".lk-lp-row")].map(x => ({ lang: x.dataset.lang, sel: x.getAttribute("aria-selected"), role: x.getAttribute("role"), xl: x.getAttribute("lang"),
      n: x.querySelector(".lk-lp-n").textContent, e: x.querySelector(".lk-lp-e").textContent, tick: getComputedStyle(x.querySelector(".lk-lp-tick")).opacity })),
    say: (q.querySelector(".lk-lp-say") || {}).textContent, foot: (q.querySelector(".lk-lp-foot") || {}).textContent,
    focus: document.activeElement && (document.activeElement.dataset.lang || document.activeElement.id) };
});
const key = (p, id) => p.evaluate(id => { const k = document.getElementById(id); return k && { title: k.title, aria: k.getAttribute("aria-label"), pop: k.getAttribute("aria-haspopup"),
  exp: k.getAttribute("aria-expanded"), controls: k.getAttribute("aria-controls"), notip: k.hasAttribute("data-no-tip"), flag: !!k.querySelector("svg"), translate: k.getAttribute("translate") }; }, id);
const shut = async p => { for (let i = 0; i < 20; i++) { const l = await list(p); if (!l || l.hidden) return true; await wait(p, 60); } return false; };

/* the program for Windows or the Mac, stood in for (as in t_build35): the page posts on the window's own channel; the answers come through
   Emporium.web.answer, and the tab host tells of its tabs through window.AppTabs.native */
function host(o) {
  window.__lakayDesk = true; window.__calls = []; let next = 100;
  const answer = (id, okv, v) => setTimeout(() => { try { window.Emporium.web.answer(id, okv, v); } catch (e) { } }, 4);
  const take = msg => {
    window.__calls.push({ fn: msg.fn, args: msg.args });
    if (msg.fn === "hello") return answer(msg.id, true, { ok: true, platform: o.platform, win: 1, active: 0, tabs: [], clavis: o.at, features: o.features });
    if (msg.fn === "open") {
      const id = ++next, url = msg.args[0]; answer(msg.id, true, id);
      setTimeout(() => window.AppTabs.native({ t: "tab", id, url, title: "A long read", loading: false, back: false, fwd: false, progress: 1, err: "", private: !!msg.args[2] }), 120);
      return;
    }
    answer(msg.id, true, true);
  };
  if (o.kind === "win") { window.chrome = window.chrome || {}; window.chrome.webview = { postMessage(m) { if (Array.isArray(m) && m[0] === "lakay.web") take(JSON.parse(m[1])); } }; }
  else window.webkit = { messageHandlers: { jsBridge: { postMessage(s) { const m = JSON.parse(s); if (m.funcName === "lakay.web") take(m.params); } } } };
}
const PROGRAMS = [
  { kind: "win", name: "Windows", platform: "win32", features: { icons: true, dark: true, find: true, print: true, zoom: true, clear: true, float: false, cut: true, downloads: true, private: true, trackers: "strict" } },
  { kind: "mac", name: "the Mac", platform: "darwin", features: { icons: true, dark: true, find: true, print: true, zoom: true, clear: true, float: true, cut: false, downloads: true, private: true, trackers: "strict" } }
];

(async () => {
  const browser = await chromium.launch();
  const allErrors = [], allOutside = [];
  const keep = o => { allErrors.push(o.errors); allOutside.push(o.outside); return o; };

  console.log("0. the page itself");
  const html = read("app/Lakay.html");
  const pol = (/http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html) || [])[1] || "";
  ok(pol.replace(/'sha256-[^']*'/g, "'sha256-…'") === POLICY27, "the page's policy is the one it has had since Build 27, word for word");
  ok(JSON.parse(read("build.json")).build === 37, "build.json says Build 37");

  /* C1 */
  console.log("1. C1: the side menu's groups fold");
  const A = keep(await open(browser)); const p = A.p;
  await into(p);
  const groups = await p.evaluate(() => [...document.querySelectorAll("nav.dock .grp-fold")].map(k => ({ id: k.dataset.grp, exp: k.getAttribute("aria-expanded"), title: k.title,
    name: k.querySelector(".grp-name").textContent, dots: k.querySelectorAll(".grp-dots i").length, rooms: document.querySelectorAll('nav.dock .nav-btn[data-grp="' + k.dataset.grp + '"]').length, tag: k.tagName })));
  ok(groups.length >= 3 && groups.every(g => g.tag === "BUTTON" && g.exp === "true"), "each group's name is a key, open to begin with (" + groups.map(g => g.name).join(", ") + ")");
  ok(groups.every(g => g.dots === g.rooms && g.rooms > 0), "each key holds one dot for each of its rooms (" + groups.map(g => g.dots + "/" + g.rooms).join(", ") + ")");
  ok(groups.every(g => g.title === "Fold away, or show again: " + g.name), "each key is named for what it does, in plain words (" + (groups[0] && groups[0].title) + ")");
  const vis = id => p.evaluate(id => [...document.querySelectorAll('nav.dock .nav-btn[data-grp="' + id + '"]')].map(b => b.getBoundingClientRect().height > 4 && getComputedStyle(b).display !== "none"), id);
  const dotsShown = id => p.evaluate(id => { const d = document.querySelector('nav.dock .grp-fold[data-grp="' + id + '"] .grp-dots'); return getComputedStyle(d).display !== "none" && d.getBoundingClientRect().width > 4; }, id);
  await p.click('nav.dock .grp-fold[data-grp="nav.g.store"]'); await wait(p, 400);
  ok(await p.evaluate(() => document.querySelector('nav.dock .grp-fold[data-grp="nav.g.store"]').getAttribute("aria-expanded")) === "false" &&
    (await vis("nav.g.store")).every(v => !v), "pressed, Store's rooms go away, and its key says it is folded");
  ok(await dotsShown("nav.g.store") && !(await dotsShown("nav.g.web")), "small dots stand for the rooms folded away, and only there");
  ok((await vis("nav.g.web")).every(Boolean) && (await vis("nav.g.learn")).every(Boolean), "the other groups stay as they were");
  ok(await p.evaluate(() => E.util.prefGet("grp.nav.g.store", "0")) === "1", "the choice is kept on this device");
  const dotLook = await p.evaluate(() => { const i = document.querySelector('nav.dock .grp-fold[data-grp="nav.g.store"] .grp-dots i'), s = getComputedStyle(i); return s.backgroundImage + " " + s.backgroundColor + " " + s.boxShadow; });
  ok(/gradient|rgb/.test(dotLook) && !greenIn(dotLook), "the dots are periwinkle, with no green");
  await p.evaluate(() => E.ui.shell()); await wait(p, 500);
  ok(await p.evaluate(() => document.querySelector('nav.dock .grp-fold[data-grp="nav.g.store"]').getAttribute("aria-expanded")) === "false" && (await vis("nav.g.store")).every(v => !v),
    "drawn again, the menu keeps Store folded");
  await p.evaluate(() => E.ui.go("inventory")); await wait(p, 600);
  ok(await p.evaluate(() => document.querySelector('nav.dock .grp-fold[data-grp="nav.g.store"]').getAttribute("aria-expanded")) === "true" && (await vis("nav.g.store")).every(Boolean) &&
    await p.evaluate(() => E.util.prefGet("grp.nav.g.store", "0")) === "0", "going to a room of a folded group opens the group");
  await p.focus('nav.dock .grp-fold[data-grp="nav.g.learn"]'); await p.keyboard.press("Enter"); await wait(p, 350);
  const afterEnter = (await vis("nav.g.learn")).every(v => !v);
  await p.keyboard.press("Space"); await wait(p, 450);
  ok(afterEnter && (await vis("nav.g.learn")).every(Boolean), "Enter folds a group and Space opens it again, from the keyboard");
  await p.click('nav.dock .grp-fold[data-grp="nav.g.web"]'); await wait(p, 300);
  await p.evaluate(() => { E.util.prefSet("fold", "1"); E.ui.applyLook(); }); await wait(p, 400);
  ok((await vis("nav.g.web")).every(Boolean), "the narrow menu, which shows no names, keeps every room in view");
  await p.evaluate(() => { E.util.prefSet("fold", "0"); E.ui.applyLook(); E.util.prefSet("grp.nav.g.web", "0"); E.ui.shell(); }); await wait(p, 400);
  await theme(p, "night"); await p.click('nav.dock .grp-fold[data-grp="nav.g.store"]'); await wait(p, 400);
  ok(!greenIn(await looks(p, "nav.dock .grp-fold, nav.dock .grp-fold *")), "by Night too, the keys and dots carry no green");
  await p.evaluate(() => { E.util.prefSet("grp.nav.g.store", "0"); E.ui.shell(); }); await theme(p, "day"); await wait(p, 300);

  /* C2, in the top bar */
  console.log("2. C2: the language list, from the flag in the top bar");
  const k0 = await key(p, "langBtn");
  ok(!!k0 && k0.title === "Language: English" && k0.aria === "Language: English" && k0.flag, "the flag shows the language in use, and says so (" + (k0 && k0.title) + ")");
  ok(k0.pop === "dialog" && k0.exp === "false" && k0.controls === "lkLangPop" && k0.translate === "no", "the key says it opens a list, closed for now");
  await p.click("#langBtn"); await wait(p, 450);
  let L = await list(p);
  ok(!!L && !L.hidden && L.role === "dialog" && (await key(p, "langBtn")).exp === "true", "pressed, the list opens, and the key says so");
  ok(L.rows.map(r => r.lang).join() === "en,fr,ht" && L.rows.every(r => r.role === "option" && r.xl === r.lang), "three rows, English, French and Kreyòl, each marked in its own language");
  ok(L.rows.map(r => r.n).join("|") === "English|Français|Kreyòl", "each language named in its own words (" + L.rows.map(r => r.n).join(", ") + ")");
  ok(L.rows.map(r => r.e).join("|") === "|French|Haitian Creole", "and, but for the language in use, in the language of the moment");
  ok(L.rows[0].sel === "true" && L.rows[1].sel === "false" && L.rows[2].sel === "false" && Number(L.rows[0].tick) > .5 && Number(L.rows[1].tick) < .5, "the language in use is the one chosen, and ticked");
  ok(L.focus === "en", "the keyboard is on the language in use");
  ok(L.say === "Lakay's words in the language you choose" && /device's own language/.test(L.foot), "a line above and a line below say what the list does, in plain words");
  ok(L.box.x >= 0 && L.box.y >= 0 && L.box.x + L.box.w <= 1280 && L.box.y + L.box.h <= 800, "the list lies wholly in the window");
  ok((await key(p, "langBtn")).notip && !(await p.evaluate(() => { const t = document.getElementById("name-tip"); return !!t && t.offsetParent !== null && getComputedStyle(t).opacity !== "0"; })), "no name tip stands over the open list");
  await p.keyboard.press("ArrowDown"); await wait(p, 60); const f1 = (await list(p)).focus;
  await p.keyboard.press("End"); await wait(p, 60); const f2 = (await list(p)).focus;
  await p.keyboard.press("Home"); await wait(p, 60); const f3 = (await list(p)).focus;
  await p.keyboard.press("k"); await wait(p, 60); const f4 = (await list(p)).focus;
  await p.keyboard.press("f"); await wait(p, 60); const f5 = (await list(p)).focus;  /* "kf", typed at once, names no language */
  await wait(p, 900); await p.keyboard.press("f"); await wait(p, 60); const f6 = (await list(p)).focus;  /* a pause starts a new search */
  ok(f1 === "fr" && f2 === "ht" && f3 === "en" && f4 === "ht" && f5 === "ht" && f6 === "fr", "arrows, End, Home and the letters of a language's name move along the rows, as in any list (" + [f1, f2, f3, f4, f5, f6].join(",") + ")");
  await p.keyboard.press("Escape");
  ok(await shut(p) && await p.evaluate(() => E.lang) === "en" && await p.evaluate(() => document.activeElement.id) === "langBtn" && (await key(p, "langBtn")).exp === "false" && !(await key(p, "langBtn")).notip,
    "Escape closes it, changing nothing, and the keyboard goes back to the flag");
  await p.keyboard.press("ArrowDown"); await wait(p, 400);
  ok(!(await list(p)).hidden, "ArrowDown on the flag opens the list too");
  const spot = await p.evaluate(() => { for (const [x, y] of [[120, 785], [700, 120], [1100, 785], [640, 560]]) { const e = document.elementFromPoint(x, y); if (e && !e.closest("button, a, input, select, textarea, [role=button], [tabindex], #lkLangPop")) return [x, y]; } return [4, 796]; });
  await p.mouse.click(spot[0], spot[1]);
  ok(await shut(p) && await p.evaluate(() => E.lang) === "en", "a press outside closes it");
  await p.click("#langBtn"); await wait(p, 400);
  await p.click('#lkLangPop .lk-lp-row[data-lang="fr"]'); await wait(p, 260);
  const turning = await p.evaluate(() => !!document.querySelector("#langBtn.lk-turn"));
  await wait(p, 700);
  ok(await p.evaluate(() => E.lang) === "fr" && await p.evaluate(() => document.documentElement.lang) === "fr" && await p.evaluate(() => E.util.prefGet("lang", "")) === "fr", "a row chosen changes Lakay's language, and it is kept");
  ok(await shut(p) && await p.evaluate(() => document.activeElement.id) === "langBtn", "the list closes, and the keyboard goes back to the flag, drawn again");
  ok(turning && (await key(p, "langBtn")).title === "Langue : Français", "the flag turns like a coin to the new one, and says so in French");
  ok(await p.evaluate(() => document.querySelector('nav.dock .grp-fold[data-grp="nav.g.store"] .grp-name').textContent) === "Magasin", "every word changes at once (the menu reads Magasin)");
  await p.click("#langBtn"); await wait(p, 400); L = await list(p);
  ok(L.rows.map(r => r.e).join("|") === "Anglais||Créole haïtien" && L.say === "Les mots de Lakay dans la langue que vous choisissez", "the list speaks French now");
  await p.keyboard.press("Escape"); await shut(p);
  await p.evaluate(() => { E.util.prefSet("calm", "1"); E.ui.applyLook(); });
  await p.click("#langBtn"); await wait(p, 100); const calmAnim = (await list(p)).anim;
  await p.keyboard.press("k"); await p.keyboard.press("Enter"); await wait(p, 450);
  ok(await p.evaluate(() => E.lang) === "ht" && (await list(p)).hidden && /none/.test(calmAnim), "under Calm, the list neither glides nor lingers (" + calmAnim + ")");
  await p.evaluate(() => { E.util.prefSet("calm", "0"); E.ui.applyLook(); });
  for (const m of ["day", "night"]) {
    await theme(p, m); await p.click("#langBtn"); await wait(p, 450);
    const c = await p.evaluate(() => { const r = document.querySelector('#lkLangPop .lk-lp-row[data-lang="en"] .lk-lp-n'), s = getComputedStyle(r);
      let e = r, bg = "rgba(0, 0, 0, 0)"; while (e && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { bg = getComputedStyle(e).backgroundColor; e = e.parentElement; } return [s.color, bg]; });
    ok(!greenIn(await looks(p, "#lkLangPop, #lkLangPop *")) && contrast(c[0], c[1]) >= 4.5, m + ": the list carries no green, and its words read clearly (" + contrast(c[0], c[1]).toFixed(1) + ":1)");
    await p.keyboard.press("Escape"); await shut(p);
  }
  await theme(p, "day"); await p.evaluate(() => { E.setLang("en"); E.ui.shell(); }); await wait(p, 300);

  /* C2, on the welcome door */
  console.log("3. C2: the same list, from the flag on the welcome door");
  const D = keep(await open(browser)); const d = D.p;
  await d.evaluate(() => E.door.view()); await wait(d, 300);
  const kd = await key(d, "doorLang");
  ok(!!kd && kd.title === "Language: English" && kd.pop === "dialog" && kd.flag, "the welcome door has the flag, saying the language in use");
  await d.click("#doorLang"); await wait(d, 450); L = await list(d);
  ok(!L.hidden && L.rows.map(r => r.lang).join() === "en,fr,ht" && L.focus === "en", "pressed, it opens the same list");
  await d.keyboard.press("f"); await d.keyboard.press("Enter"); await wait(d, 900);
  ok(await d.evaluate(() => E.lang) === "fr" && await shut(d) && await d.evaluate(() => document.activeElement.id) === "doorLang" &&
    await d.evaluate(() => document.getElementById("introEnter").textContent.trim()) === "Entrer", "French chosen, the door speaks French, and the keyboard is back on the flag");
  await D.ctx.close();

  /* F1 */
  console.log("4. F1: the flag on Before you begin, the terms' sheet");
  const pb = await plain.launch(); const tctx = await pb.newContext({ viewport: { width: 1280, height: 800 } }); const tp = await tctx.newPage();
  const terrs = []; tp.on("pageerror", e => terrs.push(e.message)); allErrors.push(terrs);
  await tp.goto(PAGE); await tp.waitForSelector("#introEnter", { timeout: 20000 });
  await tp.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("calm", "0"); E.setLang("en"); E.door.view(); }); await wait(tp, 300);
  await tp.click("#introEnter");
  for (let i = 0; i < 80 && !(await tp.$("#termsGate .tg")); i++) await wait(tp, 250);
  const kt = await key(tp, "tgLang");
  ok(!!kt && kt.title === "Language: English" && kt.flag && await tp.evaluate(() => !!document.querySelector("#termsGate .tg #tgLang")), "the terms' sheet has the flag, at its top corner");
  await tp.click("#tgLang"); await wait(tp, 450); L = await list(tp);
  ok(!L.hidden && L.rows.length === 3 && L.box.y >= 0 && L.box.y + L.box.h <= 800, "pressed, the same list opens over the sheet");
  await tp.keyboard.press("Escape"); await shut(tp);
  ok(await tp.evaluate(() => document.activeElement.id) === "tgLang" && !!(await tp.$("#termsGate .tg")), "Escape closes the list and leaves the sheet as it was");
  await tp.click("#tgLang"); await wait(tp, 400); await tp.keyboard.press("k"); await tp.keyboard.press("Enter"); await wait(tp, 1000);
  ok(await tp.evaluate(() => E.lang) === "ht" && await tp.evaluate(() => document.querySelector("#termsGate h2").textContent) === "Kondisyon Lakay yo" &&
    await tp.evaluate(() => document.activeElement.id) === "tgLang", "Kreyòl chosen, the terms read in Kreyòl, and the keyboard is back on the flag");
  ok(await tp.evaluate(() => E.terms.gate.agreed()) === false && !!(await tp.$("#termsGate .tg")), "choosing a language agrees to nothing: the sheet stays until it is agreed");
  ok(await tp.evaluate(() => document.querySelector("nav.dock .grp-fold .grp-name") ? document.querySelector("nav.dock .grp-fold .grp-name").textContent : "") === "Magazen", "the store under the sheet speaks Kreyòl too");
  await pb.close();

  /* E1 */
  console.log("5. E1: on the Mac a site is never set aside; on Windows it is, under a sheet over all of it");
  for (const prog of PROGRAMS) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(host, { kind: prog.kind, platform: prog.platform, features: prog.features, at: CLAVIS_AT });
    const w = await ctx.newPage(); const werrs = []; w.on("pageerror", e => werrs.push(prog.name + ": " + e.message)); allErrors.push(werrs);
    await w.goto(PAGE); await w.waitForSelector("#introEnter", { timeout: 20000 });
    await w.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.setLang("en"); });
    await into(w); await w.evaluate(() => E.ui.go("web")); await wait(w, 900);
    await w.evaluate(() => E.web.api.open("https://example.org/a-long-read")); await wait(w, 700);
    ok(await w.evaluate(() => E.web.api.view() === "site"), prog.name + ": a site's tab is in view");
    await w.evaluate(() => { window.__calls.length = 0; });
    await w.click("#rail-notes"); await w.waitForSelector(".sn-panel"); await wait(w, 900);
    const sheet = (await w.evaluate(() => window.__calls.filter(c => c.fn === "solid"))).pop();
    const rests = await w.evaluate(() => window.__calls.filter(c => c.fn === "rest").map(c => c.args[0]));
    const low = await w.evaluate(() => E.web.api.lowered());
    ok(!!sheet && sheet.args[0].modal === true, prog.name + ": the notes' panel counts as a sheet over all of the site");
    if (prog.kind === "mac") ok(!rests.some(Boolean) && low === false, "the Mac: the site is not set aside, and goes on running under the sheet (" + (rests.join(",") || "no call") + ")");
    else ok(rests[rests.length - 1] === true && low === true, "Windows: the site is set aside under its still picture, as before (" + rests.join(",") + ")");
    await w.keyboard.press("Escape"); await wait(w, 700);
    ok(await w.evaluate(() => E.web.api.lowered()) === false, prog.name + ": with the panel closed, the site is live");
    await ctx.close();
  }

  /* C3 */
  console.log("6. C3: Microsoft's Fluent Emoji drawings on the side keys, on Windows 10 only");
  const FILES = { "🗒": "spiral_notepad_flat.svg", "🛒": "shopping_cart_flat.svg", "🔎": "magnifying_glass_tilted_right_flat.svg", "☀": "sun_flat.svg", "🌙": "crescent_moon_flat.svg" };
  const readme = read("src/emoji/README.txt");
  ok(Object.values(FILES).every(f => { const b = fs.readFileSync(path.join(ROOT, "src", "emoji", f)); return readme.indexOf(f) >= 0 && readme.indexOf(crypto.createHash("sha256").update(b).digest("hex")) >= 0 && readme.indexOf(b.length + " bytes") >= 0; }),
    "the five drawings in src/emoji are the ones their README names, by size and SHA-256");
  const rail = q => q.evaluate(() => ({ on: document.documentElement.classList.contains("lk-emoji-pics"), keys: [...document.querySelectorAll(".rail-btn > span")].map(s => {
    const im = s.querySelector("img.lk-emo"); return { id: s.parentElement.id, g: s.getAttribute("data-emoji") || s.textContent, img: !!im, alt: im ? im.alt : null, w: im ? Math.round(im.getBoundingClientRect().width) : 0, nat: im ? im.naturalWidth : 0, src: im ? im.src : "" }; }) }));
  const W = keep(await open(browser)); await into(W.p); await W.p.evaluate(() => E.emojiPics.ready); await wait(W.p, 200);
  let r0 = await rail(W.p);
  ok(!r0.on && r0.keys.every(k => !k.img), "here (Linux), the keys keep their own emoji");
  await W.ctx.close();
  const pics = keep(await open(browser, null, PAGE + "?emoji=pics")); const q = pics.p; await into(q); await q.evaluate(() => E.emojiPics.ready); await wait(q, 300);
  r0 = await rail(q);
  const drawn = r0.keys.filter(k => k.img);
  ok(r0.on && drawn.map(k => k.id).sort().join() === "rail-find,rail-notes,rail-sale,rail-theme", "with ?emoji=pics, the notes, a new sale, Price check and the lamp show the drawings (" + drawn.map(k => k.id).join(",") + ")");
  ok(drawn.every(k => k.alt === "" && k.nat > 0 && k.w >= 30), "each drawing is whole, sized as the emoji was, and says nothing to a screen reader (the key keeps its name)");
  ok(drawn.every(k => { const f = FILES[k.g]; if (!f || k.src.indexOf("data:image/svg+xml;base64,") !== 0) return false;
    return Buffer.from(k.src.split(",")[1], "base64").equals(fs.readFileSync(path.join(ROOT, "src", "emoji", f))); }), "each picture is its file in src/emoji, byte for byte");
  ok(await q.evaluate(() => ["rail-notes", "rail-sale", "rail-find", "rail-theme"].every(id => { const k = document.getElementById(id); return (k.getAttribute("aria-label") || k.title || "").length > 3; })), "the keys keep their names");
  ok(r0.keys.find(k => k.id === "rail-theme").g === "🌙", "by Day the lamp shows the Moon");
  await theme(q, "night"); await q.evaluate(() => E.ui.refreshTop()); await wait(q, 300);
  ok((await rail(q)).keys.find(k => k.id === "rail-theme").g === "☀" && (await rail(q)).keys.find(k => k.id === "rail-theme").img, "by Night it shows the Sun, drawn too");
  await pics.ctx.close();
  const WIN7 = "Mozilla/5.0 (Windows NT 6.1; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36";
  const WIN10 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const asked = async (ua, pv) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: ua });
    if (pv) await ctx.addInitScript(v => { Object.defineProperty(Navigator.prototype, "userAgentData", { configurable: true, get() { return { platform: "Windows", getHighEntropyValues: () => Promise.resolve({ platformVersion: v }) }; } }); }, pv);
    const x = await ctx.newPage(); await x.goto(PAGE); await x.waitForSelector("#introEnter", { timeout: 20000 });
    const on = await x.evaluate(() => E.emojiPics.ready); await ctx.close(); return on;
  };
  ok(await asked(WIN7) === true, "Windows 7 and 8 show the drawings");
  ok(await asked(WIN10, "10.0.0") === true, "Windows 10 (which reports platform version 10) shows the drawings");
  ok(await asked(WIN10, "15.0.0") === false, "Windows 11 (which reports 13 and above) keeps its own Fluent emoji");
  ok(await asked("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15") === false, "the Mac keeps its own");
  const notices = read("THIRD_PARTY_NOTICES.txt");
  const flat = t => t.replace(/\s+/g, " ").trim();
  ok(/Fluent Emoji, by Microsoft/.test(notices) && flat(notices).indexOf(flat(read("src/emoji/LICENSE-fluentui-emoji.txt"))) >= 0,
    "the notices name the drawings and carry Microsoft's MIT License, word for word");

  /* D1 */
  console.log("7. D1: What's new, in About and in the Guidebook");
  await p.evaluate(() => { E.setLang("en"); E.ui.shell(); E.ui.go("home"); }); await wait(p, 400);
  await p.evaluate(() => E.ui.about()); await wait(p, 500);
  const legal = await p.$$eval(".about-legal button", bs => bs.map(b => b.id));
  ok(legal[0] === "aboutNews" && await p.evaluate(() => document.getElementById("aboutNews").textContent.trim()) === "✨What's new", "About has What's new, first among its keys (" + legal.join(", ") + ")");
  await p.click("#aboutNews"); await wait(p, 900);
  const sheet = () => p.evaluate(() => { const l = document.querySelector(".lk-nw"); if (!l) return null; const dl = l.closest(".dialog");
    return { title: dl.querySelector(".dialog-head h2").textContent, label: l.getAttribute("aria-label"), focus: document.activeElement === l,
      cards: [...l.querySelectorAll(".lk-nw-b")].map(c => { const f = c.querySelector(".lk-nw-fold"), m = c.querySelector(".lk-nw-more");
        return { n: c.dataset.n, open: c.dataset.open, isNew: c.classList.contains("lk-nw-new"), h: c.querySelector(".lk-nw-h").textContent, tag: (c.querySelector(".lk-nw-tag") || {}).textContent || "",
          pts: c.querySelectorAll(".lk-nw-pts li").length, inert: f ? f.hasAttribute("inert") : null, exp: m ? m.getAttribute("aria-expanded") : null, more: m ? m.firstChild.textContent : null,
          med: c.querySelector(".lk-nw-md b").textContent, ph: f ? Math.round(f.querySelector(".lk-nw-in").getBoundingClientRect().height) : 0 }; }) }; });
  let S = await sheet();
  ok(!!S && S.title === "✨What's new" && S.focus, "pressed, What's new opens, and the keyboard is on its list");
  ok(S.cards.map(c => c.n).join() === "37,36,35,34,33,32,31,30,29,28,27,26" && S.cards.every(c => c.med === c.n), "Builds 37 back to 26, the newest first, each number on its medallion");
  ok(S.cards[0].n === String(await p.evaluate(() => E.BUILD.number)), "the newest card is this build");
  ok(S.cards[0].isNew && S.cards[0].open === "1" && S.cards[0].tag === "The newest" && S.cards[0].inert === false && S.cards[0].exp === "true" && S.cards[0].more === "Fold" && S.cards[0].ph > 40,
    "the newest stands open, marked The newest, its points in view");
  ok(S.cards.slice(1).every(c => !c.isNew && c.open === "0" && (c.inert === null || (c.inert === true && c.exp === "false" && c.more === "Read more" && c.ph < 2))), "every older one shows its headline, its points folded away out of reach");
  ok(S.cards.every(c => c.h.length > 12 && /^Build \d+: /.test(c.h)), "each card's headline is its first sentence, with its build named for screen readers");
  const c36 = '.lk-nw-b[data-n="36"] .lk-nw-more';
  await p.click(c36); await wait(p, 450); S = await sheet();
  ok(S.cards[1].open === "1" && S.cards[1].inert === false && S.cards[1].exp === "true" && S.cards[1].more === "Fold" && S.cards[1].ph > 40 && S.cards[1].pts === 6, "Read more opens a card, with its points (" + S.cards[1].pts + ")");
  await p.click(c36); await wait(p, 450); S = await sheet();
  ok(S.cards[1].open === "0" && S.cards[1].inert === true && S.cards[1].more === "Read more" && S.cards[1].ph < 2, "Fold folds it again");
  for (const m of ["day", "night"]) {
    await theme(p, m); await wait(p, 300);
    const c = await p.evaluate(() => { const h = document.querySelector(".lk-nw-b:not(.lk-nw-new) .lk-nw-h"), s = getComputedStyle(h); return [s.color, getComputedStyle(h.closest(".lk-nw-b")).backgroundColor]; });
    const med = await p.evaluate(() => getComputedStyle(document.querySelector(".lk-nw-md")).backgroundImage);
    ok(!greenIn(await looks(p, ".lk-nw, .lk-nw *")) && /gradient/.test(med) && contrast(c[0], c[1]) >= 4.5, m + ": periwinkle medallions, no green, and the words read clearly (" + contrast(c[0], c[1]).toFixed(1) + ":1)");
  }
  await theme(p, "day");
  await p.evaluate(() => { E.util.prefSet("calm", "1"); E.ui.applyLook(); });
  ok(await p.evaluate(() => { const s = getComputedStyle(document.querySelector(".lk-nw-fold")), b = getComputedStyle(document.querySelector(".lk-nw-b")); return parseFloat(s.transitionDuration) === 0 && b.animationName === "none"; }),
    "under Calm, nothing glides or slides");
  await p.evaluate(() => { E.util.prefSet("calm", "0"); E.ui.applyLook(); });
  await p.keyboard.press("Escape"); await wait(p, 300);
  ok(!(await p.$(".lk-nw")), "Escape closes it");
  /* the same cards, in every language */
  const shape = {};
  for (const l of ["en", "fr", "ht"]) {
    await p.evaluate(l => { E.setLang(l); E.ui.shell(); E.ui.go("guide"); }, l); await wait(p, 500);
    const gk = await p.evaluate(() => { const k = document.getElementById("guideNews"); return k && k.textContent.trim(); });
    await p.click("#guideNews"); await wait(p, 700); S = await sheet();
    shape[l] = { key: gk, title: S.title, n: S.cards.map(c => c.n + ":" + c.pts).join(), h: S.cards[0].h, tag: S.cards[0].tag, more: S.cards[1].more };
    await p.keyboard.press("Escape"); await wait(p, 250);
    shape[l].back = !(await p.$(".lk-nw")) && await p.evaluate(() => document.activeElement && document.activeElement.id) === "guideNews";
  }
  ok(shape.en.key === "✨What's new" && shape.fr.key === "✨Quoi de neuf" && shape.ht.key === "✨Sa ki nouvo", "the Guidebook has What's new above its chapters, in each language");
  ok(shape.en.back && shape.fr.back && shape.ht.back, "closed with Escape, the keyboard goes back to the Guidebook's key");
  ok(shape.fr.title === "✨Quoi de neuf" && shape.ht.title === "✨Sa ki nouvo" && shape.fr.tag === "La plus récente" && shape.ht.tag === "Pi nouvo a" && shape.fr.more === "Lire la suite" && shape.ht.more === "Li plis",
    "What's new speaks French and Kreyòl");
  ok(shape.en.n === shape.fr.n && shape.en.n === shape.ht.n, "the cards are the same in all three languages, point for point (" + shape.en.n + ")");
  ok(shape.fr.h.indexOf("Les groupes du menu latéral se replient") >= 0 && shape.ht.h.indexOf("Gwoup meni sou kote a ka pliye") >= 0, "each card in the words of its language");
  const news = await p.evaluate(() => E.news.map(x => x[1]));
  ok(news.length === 12 && news.every(t => t.length === 3 && t.every(s => s.length > 40) && t[0] !== t[1] && t[0] !== t[2] && t[1] !== t[2]), "every build written in all three languages");
  ok(news.every(t => t.every(s => !/[\u2013\u2014]|\s-\s/.test(s))), "no dashes in the words");
  await p.evaluate(() => { E.setLang("en"); E.ui.shell(); E.ui.go("home"); }); await wait(p, 300);

  /* words */
  console.log("8. every new word, in three languages");
  const words = await p.evaluate(() => {
    const keys = ["menu.grpFold", "lang.key", "lang.in.en", "lang.in.fr", "lang.in.ht", "lang.say", "lang.foot", "news.title", "news.aria", "news.newest", "news.more", "news.fold", "lic.noticesP"];
    return keys.map(k => { const out = []; ["en", "fr", "ht"].forEach(l => { E.setLang(l); out.push(E.t(k, { g: "X", name: "Y", app: "Lakay" })); }); E.setLang("en"); return [k, out]; });
  });
  ok(words.every(([k, o]) => o.every(s => s && s !== k)), "each is written in English, French and Kreyòl (" + words.length + " words)");
  ok(words.filter(([k]) => !/^lang\.in\./.test(k)).every(([k, o]) => o[0] !== o[1] && o[0] !== o[2]), "and each language has its own");
  ok(words.find(w => w[0] === "lic.noticesP")[1].every(s => /Fluent Emoji/.test(s) && /MIT/.test(s)), "About's licence page names the drawings and their licence in each language");

  /* her rule of 24 December 2026 */
  console.log("9. Clavis inside Lakay: Lakay's side keys alone");
  const CLAVIS = fs.readFileSync(path.join(ROOT, "app", "clavis.html"));
  const port = 42100 + Math.floor(Math.random() * 800), AT = "http://127.0.0.1:" + port + "/clavis.html";
  const srv = await new Promise(z => { const v = http.createServer((req, res) => { const pth = (req.url || "").split("?")[0].split("#")[0];
    if (pth === "/clavis.html" && req.method === "GET") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }); return res.end(CLAVIS); }
    res.writeHead(404); res.end(); }); v.listen(port, "127.0.0.1", () => z(v)); });
  /* each bridge as its program or app lends it: the tab host's script for Windows and the Mac (desktop/lakay_tabs.py), the iPhone's and
     iPad's (DeskView.swift, its Swift string read as Swift reads it), the Fire tablet's (ShellActivity.java, its pieces joined as Java does) */
  const deskJs = execFileSync("python3", ["-I", "-c", 'import sys; sys.path.insert(0, sys.argv[1]); import lakay_tabs as T; T.CLAVIS["url"] = sys.argv[2]; sys.stdout.write(T.clavis_js(True))',
    path.join(ROOT, "desktop"), AT], { encoding: "utf8" });
  const swift = read("packages/ios/Shell/DeskView.swift"), java = read("packages/fire/src/app/emporium/shell/ShellActivity.java");
  const iosJs = ((/static let clavisBridge = """([\s\S]*?)"""/.exec(swift) || [])[1] || "").replace(/\\\\/g, "\\");
  const IOS_GUARD = 'location.protocol !== "carpe-app:" || location.host !== "clavis" || ';
  const fireHost = (/static final String CLAVIS_HOST = "([^"]+)";/.exec(java) || [])[1] || "";
  const fireJs = ((/static final String CLAVIS_SIDE_JS = ([\s\S]*?);\n/.exec(java) || [])[1] || "").split(/"\s*\+\s*CLAVIS_HOST\s*\+\s*"/).join(fireHost)
    .split(/"\s*\+\s*"/).join("").trim().replace(/^"|"$/g, "");
  ok(deskJs.indexOf("#fabs,#fab-float{display:none!important}") > 0 && iosJs.indexOf(IOS_GUARD) > 0 && iosJs.indexOf("#fabs,#fab-float{display:none!important}") > 0 &&
    fireHost === "clavis.invalid" && fireJs.indexOf("location.host!=='clavis.invalid'") > 0 && fireJs.indexOf("#fabs,#fab-float{display:none!important}") > 0,
    "each of Lakay's three bridges to Clavis carries the rule, on Clavis's own address alone");
  ok(/onPageCommitVisible\(WebView view, String url\) \{ clavisSide\(view\); \}/.test(java) && /onPageFinished\(WebView view, String url\) \{ clavisSide\(view\); paint\(\); \}/.test(java) &&
    /injectionTime: \.atDocumentStart, forMainFrameOnly: true/.test(swift.slice(swift.indexOf("LakayBrowserViewController.clavisBridge,"))),
    "the Fire tablet gives it as Clavis's page shows and again once it has loaded; the iPhone and the iPad as the page begins");
  const cb = await plain.launch({ proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1" } });
  const sideOf = async (label, init, url, after) => {
    const ctx = await cb.newContext({ viewport: { width: 1280, height: 800 } });
    if (init) await ctx.addInitScript({ content: init });
    await ctx.route("https://clavis.invalid/**", r => new URL(r.request().url()).pathname === "/clavis.html" ? r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: CLAVIS }) : r.fulfill({ status: 404, body: "" }));
    const c = await ctx.newPage(); const errs = []; c.on("pageerror", e => errs.push(e.message));
    await c.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
    await c.waitForFunction(() => document.querySelectorAll("#fabs .fab").length >= 5, null, { timeout: 120000 }).catch(() => { });
    if (after) { await c.waitForLoadState("load").catch(() => { }); await c.evaluate(after); }
    await c.waitForTimeout(600);
    const r = await c.evaluate(() => { const f = document.getElementById("fabs"), keys = [...document.querySelectorAll("#fabs .fab, #fab-float")];
      return { keys: document.querySelectorAll("#fabs .fab").length, shown: keys.filter(k => k.getClientRects().length > 0 && k.getBoundingClientRect().width > 0).length,
        display: f ? getComputedStyle(f).display : "none", rule: !!document.getElementById("lakay-side"), lent: typeof window.CarpeNative === "object" && Object.isFrozen(window.CarpeNative) }; });
    await ctx.close(); return Object.assign(r, { label, errs });
  };
  const bare = await sideOf("bare", null, AT + "?cvwin=1#/home");
  ok(bare.keys >= 5 && bare.shown >= 5 && bare.display !== "none" && !bare.rule, "loaded bare, as in a web browser, Clavis shows its own side keys (" + bare.shown + " of " + bare.keys + ")");
  const desk = await sideOf("desk", deskJs, AT + "?cvwin=1#/home");
  ok(desk.keys >= 5 && desk.shown === 0 && desk.display === "none" && desk.rule && desk.lent, "Windows and the Mac: in Lakay's tab, Clavis draws its keys but shows none of them, and keeps its bridge");
  const ios = await sideOf("ios", iosJs.replace(IOS_GUARD, ""), AT + "?cvwin=1#/home");
  ok(ios.keys >= 5 && ios.shown === 0 && ios.display === "none" && ios.rule && ios.lent, "the iPhone and the iPad: in Lakay's view, the same");
  const fire = await sideOf("fire", null, "https://clavis.invalid/clavis.html?cvwin=1#/home", fireJs);
  ok(fire.keys >= 5 && fire.shown === 0 && fire.display === "none" && fire.rule, "the Fire tablet: in Lakay's view, the same");
  const elsewhere = await sideOf("elsewhere", null, AT + "?cvwin=1#/home", fireJs);
  ok(elsewhere.shown >= 5 && !elsewhere.rule, "the Fire tablet's script does nothing at any other address");
  ok([desk, ios, fire].every(x => x.errs.every(e => bare.errs.indexOf(e) >= 0)), "the rule brings no error of its own into Clavis's page");
  await cb.close(); srv.close();

  console.log("10. no page error, and nothing asked of the outside");
  const errs = [].concat(...allErrors), outs = [].concat(...allOutside);
  ok(errs.length === 0, "no page error (" + errs.slice(0, 3).join(" | ") + ")");
  ok(outs.length === 0, "nothing asked of any outside address (" + outs.slice(0, 3).join(" | ") + ")");

  console.log((failed ? "FAILED" : "PASSED") + ": " + passed + " passed, " + failed + " failed");
  await browser.close(); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
