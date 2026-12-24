/* LAKAY | Build 38 test: two of the owner's words of 24 December 2026.
   1. Her answer "Use gem names": the four plain papers are named for gems, as Lakay's other papers are: White is Snow Quartz, Light
      grey Grey Agate, Dark grey Hematite and Black Onyx, in English, French and Kreyòl; their ids, and so every note's paper, are
      unchanged; the names hold by Day and by Night, and only the colour beside each name turns with the night; the ⋯ menu's swatches,
      their name tips, the list's Paper filter and the Guidebook say the new names; What's new has Build 38's card.
   2. Her correction: "I don't want Clavis to not have its own side emoji buttons. I just want them temporarily hidden when Clavis is
      opened inside of one of my other apps ... I want them fully present inside of the Clavis app and all of its pages and browsers as
      long as there is no conflict. The hosting app's main side emoji buttons should always take precedence." On the iPhone, the iPad
      and the Fire tablet Clavis's view covers the whole of Lakay, so no side key of Lakay's stands beside it: Clavis's page, loaded with
      the bridge each of them lends it, shows its own side keys again. On Windows and the Mac, where Lakay's side keys stand over
      Clavis's tab, the program's bridge still sets Clavis's aside. The web app's copy of Clavis is Clavis's own page.
   and: no green; no dashes in the new words; no page error.
   Run: node tests/t_build38.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { execFileSync } = require("child_process");
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const plain = require("playwright").chromium;  /* Playwright as it is, for Clavis's own page */
const ROOT = path.resolve(__dirname, "..");
const PAGE = process.argv[2] || "file://" + path.resolve(ROOT, "app", "Lakay.html");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let passed = 0, failed = 0;
function ok(c, m) { if (c) { passed++; console.log("  ok  " + m); } else { failed++; console.log("  NOT " + m); } }
const wait = (p, ms) => p.waitForTimeout(ms);
/* green, as Lakay's rule forbids it: a colour whose green stands clearly above its red and its blue */
function greenIn(css) { return (css.match(/rgba?\([^)]*\)/g) || []).some(c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return g > r + 24 && g > b + 24; }); }
const looks = (p, sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => { const s = getComputedStyle(e); return s.color + s.backgroundColor + s.backgroundImage + s.boxShadow + s.borderColor; }).join(" "), sel);
const theme = (p, m) => p.evaluate(m => { E.util.prefSet("theme", m); E.ui.applyLook(); }, m);
const IDS = ["white", "lightgrey", "darkgrey", "black"];
const WANT = {
  nm: { en: ["Snow Quartz", "Grey Agate", "Hematite", "Onyx"], fr: ["Quartz neige", "Agate grise", "Hématite", "Onyx"], ht: ["Kwats nèj", "Agat gri", "Ematit", "Oniks"] },
  day: { en: ["paper white", "silver grey", "charcoal grey", "ink black"], fr: ["blanc papier", "gris argent", "gris anthracite", "noir d'encre"], ht: ["blan papye", "gri ajan", "gri chabon", "nwa lank"] },
  night: { en: ["pale slate", "pewter grey", "graphite", "ink black"], fr: ["ardoise pâle", "gris étain", "graphite", "noir d'encre"], ht: ["adwaz pal", "gri plon", "grafit", "nwa lank"] }
};
const OLD = { en: ["White", "Light grey", "Dark grey", "Black"], fr: ["Blanc", "Gris clair", "Gris foncé", "Noir"], ht: ["Blan", "Gri klè", "Gri fonse", "Nwa"] };

async function open(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.util.prefSet("calm", "0"); E.setLang("en"); });
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => E.ui.go("home")); await wait(p, 500);
  return { ctx, p, errors };
}
/* five invented notes, written as Builds 36 and 37 wrote them: each keeps its paper by its id */
async function seed(p) {
  await p.evaluate(() => {
    const L = E.books.notes(), now = Date.now(), d = 864e5;
    L.splice(0, L.length);
    const mk = (id, words, color, ts, pinned, x, y) => ({ id, doc: words.map(w => ["div", [w]]), ts, pinned, color, x, y });
    L.push(mk("n1", ["Order more akasan cups for Saturday"], "white", now - 3600e3, true, 120, 110));
    L.push(mk("n2", ["Price check: Florida water, three sizes"], "lightgrey", now - d, true, 380, 110));
    L.push(mk("n3", ["Pay the rice supplier on Monday"], "darkgrey", now - 3 * d, true, 600, 110));
    L.push(mk("n4", ["Close the till at seven"], "black", now - 12 * d, true, 820, 110));
    L.push(mk("n5", ["Nadège's recipe for pikliz"], "larimar", now - 40 * d, false, 100, 400));
    E.books.saveNotes(true); E.schedae.render();
  });
  await wait(p, 300);
}
const tip = p => p.evaluate(() => { const t = document.getElementById("name-tip"); return t && getComputedStyle(t).display !== "none" ? t.innerText.replace(/\s+/g, " ").trim() : null; });

(async () => {
  const browser = await chromium.launch();
  let { ctx, p, errors } = await open(browser);
  await seed(p);

  console.log("1. the names, in English, French and Kreyòl");
  const W = await p.evaluate(IDS => { const out = {}, keep = E.lang;
    for (const l of ["en", "fr", "ht"]) { E.setLang(l); out[l] = { nm: IDS.map(i => E.t("sn.nm." + i)), col: IDS.map(i => E.t("sn.col." + i)), day: IDS.map(i => E.t("sn.day." + i)), night: IDS.map(i => E.t("sn.night." + i)) }; }
    E.setLang(keep); return out; }, IDS);
  for (const l of ["en", "fr", "ht"]) {
    ok(W[l].nm.join("|") === WANT.nm[l].join("|"), l + ": the four plain papers are " + W[l].nm.join(", "));
    ok(W[l].col.every((c, i) => c === WANT.nm[l][i] + " (" + WANT.day[l][i] + ")"), l + ": each label names the gem and its colour by Day (" + W[l].col.join("; ") + ")");
    ok(W[l].day.join("|") === WANT.day[l].join("|") && W[l].night.join("|") === WANT.night[l].join("|"), l + ": the colours by Day and by Night are those of Build 36, unchanged");
    ok(!W[l].nm.some(n => OLD[l].indexOf(n) >= 0), l + ": none of the old names is left among them");
  }
  ok(["en", "fr", "ht"].every(l => W[l].nm.concat(W[l].col).every(s => !/[\u2013\u2014]|\s-\s/.test(s))), "no dashes in the names");

  console.log("2. a note's ⋯ menu: the swatches, by Day and by Night");
  await p.click('.sticky-note[data-sn-id="n1"] .sn-iconbtn[aria-label="Menu"]'); await p.waitForSelector(".sn-menu"); await wait(p, 200);
  const dots = await p.$$eval(".sn-menu .sn-dot", ds => ds.map(d => [d.getAttribute("data-sn-col"), d.getAttribute("aria-label"), d.getAttribute("data-tip-name")]));
  const four = dots.filter(d => /^(white|lightgrey|darkgrey|black)$/.test(d[0]));
  ok(dots.length === 15 && four.map(d => d[0]).join() === IDS.join(), "fifteen swatches, the four plain papers last under their old ids (" + dots.map(d => d[0]).join(", ") + ")");
  ok(four.every((d, i) => d[2] === WANT.nm.en[i] && d[1] === WANT.nm.en[i] + " (" + WANT.day.en[i] + ")"), "each swatch carries its gem name, for the tip and for screen readers (" + four.map(d => d[1]).join("; ") + ")");
  const tipsDay = [];
  for (const id of IDS) { await p.mouse.move(5, 5); await wait(p, 80); await p.hover('.sn-menu .sn-dot[data-sn-col="' + id + '"]'); await wait(p, 320); tipsDay.push(await tip(p)); }
  ok(tipsDay.every((t, i) => t === WANT.nm.en[i] + " " + WANT.day.en[i]), "by Day, resting the pointer on a swatch shows its gem name and its Day colour (" + tipsDay.join("; ") + ")");
  ok(!greenIn(await looks(p, ".sn-menu, .sn-menu *")), "by Day, the menu carries no green");
  await theme(p, "night"); await wait(p, 300);
  const tipsNight = [];
  for (const id of IDS) { await p.mouse.move(5, 5); await wait(p, 80); await p.hover('.sn-menu .sn-dot[data-sn-col="' + id + '"]'); await wait(p, 320); tipsNight.push(await tip(p)); }
  ok(tipsNight.every((t, i) => t === WANT.nm.en[i] + " " + WANT.night.en[i]), "by Night, the same gem names, each with its Night colour (" + tipsNight.join("; ") + ")");
  ok(!greenIn(await looks(p, ".sn-menu, .sn-menu *")), "by Night, the menu carries no green");
  await p.keyboard.press("Escape"); await p.mouse.click(700, 300); await wait(p, 200);
  await theme(p, "day"); await wait(p, 250);

  console.log("3. every note keeps its paper");
  const kept = await p.evaluate(() => ["n1", "n2", "n3", "n4"].map(id => { const n = document.querySelector('.sticky-note[data-sn-id="' + id + '"]'); return n ? n.getAttribute("data-sn-col") + "=" + getComputedStyle(n).backgroundColor : "none"; }));
  ok(kept.join() === "white=rgb(255, 255, 255),lightgrey=rgb(227, 229, 232),darkgrey=rgb(75, 79, 86),black=rgb(13, 13, 13)", "notes written with the old ids keep their papers and colours by Day (" + kept.join(", ") + ")");

  console.log("4. the list of notes: its rows and its Paper filter");
  await p.click("#rail-notes"); await p.waitForSelector(".sn-panel"); await wait(p, 250);
  const rowTips = await p.$$eval(".sn-rows .sn-row .sn-rowdot", ds => ds.map(d => d.getAttribute("data-tip-name")));
  ok(["Snow Quartz", "Grey Agate", "Hematite", "Onyx"].every(n => rowTips.indexOf(n) >= 0), "each row's paper stone carries its gem name (" + rowTips.join(", ") + ")");
  const closeList = async () => { for (let i = 0; i < 5 && await p.$(".sn-panel"); i++) { await p.keyboard.press("Escape"); await wait(p, 200); } return !(await p.$(".sn-panel")); };
  ok(await closeList(), "the list closes with Escape");
  const papers = {};
  for (const l of ["en", "fr", "ht"]) {
    await p.evaluate(l => { E.setLang(l); E.ui.shell(); E.ui.go("home"); }, l); await wait(p, 350);
    await p.click("#rail-notes"); await p.waitForSelector(".sn-fkey"); await wait(p, 200);
    await p.click(".sn-fkey"); await wait(p, 300);
    await p.click('.sn-tile[data-k="col"]'); await wait(p, 250);
    papers[l] = await p.$$eval(".sn-tray .sn-opt", os => os.map(o => o.textContent).slice(1).join(", "));
    await closeList();
  }
  ok(papers.en === "Larimar, Snow Quartz, Grey Agate, Hematite, Onyx", "English: Paper offers the papers in use by their gem names (" + papers.en + ")");
  ok(papers.fr === "Larimar, Quartz neige, Agate grise, Hématite, Onyx", "French: " + papers.fr);
  ok(papers.ht === "Larimar, Kwats nèj, Agat gri, Ematit, Oniks", "Kreyòl: " + papers.ht);
  await p.evaluate(() => { E.setLang("en"); E.ui.shell(); E.ui.go("home"); }); await wait(p, 300);

  console.log("5. the Guidebook");
  const G = await p.evaluate(() => { const out = {}, keep = E.lang; for (const l of ["en", "fr", "ht"]) { E.setLang(l); out[l] = E.t("guide.notes.b"); } E.setLang(keep); return out; });
  ok(/four plain papers, Snow Quartz, Grey Agate, Hematite and Onyx, each with its own night paper/.test(G.en), "English: the notes chapter names the four by their gem names");
  ok(/quatre papiers unis, Quartz neige, Agate grise, Hématite et Onyx, chacun avec son papier de nuit/.test(G.fr), "French: the same");
  ok(/kat papye senp, Kwats nèj, Agat gri, Ematit ak Oniks, chak ak papye lannwit pa l/.test(G.ht), "Kreyòl: the same");
  ok(!/White, Light grey/.test(G.en) && !/Blanc, Gris clair/.test(G.fr) && !/Blan, Gri klè/.test(G.ht), "and the old names are gone from it");

  console.log("6. What's new: Build 38");
  /* Build 39: Build 38's card is found by its number, and is the newest only while this is Build 38 */
  const N = await p.evaluate(() => { const x = E.news.find(c => c[0] === "38"); return { n: x && x[0], t: x ? x[1] : [], newest: E.news[0][0], build: E.BUILD.number }; });
  const NEWEST = Number(N.build);
  ok(N.n === "38" && NEWEST >= 38 && N.newest === String(NEWEST), "Build 38's card is there, and the newest card is this build's (" + N.build + ")");
  ok(N.t.length === 3 && N.t[0] !== N.t[1] && N.t[0] !== N.t[2] && N.t[1] !== N.t[2], "written in English, French and Kreyòl, each its own");
  ok(/^Clavis keeps its own side keys wherever Lakay's are not beside it\./.test(N.t[0]) && /Snow Quartz, Grey Agate, Hematite and Onyx/.test(N.t[0]), "its headline is the side keys, and it names the four gem names");
  ok(/^Clavis garde ses propres touches de côté/.test(N.t[1]) && /Quartz neige, Agate grise, Hématite et Onyx/.test(N.t[1]) && /^Clavis kenbe pwòp bouton sou kote li yo/.test(N.t[2]) && /Kwats nèj, Agat gri, Ematit ak Oniks/.test(N.t[2]),
    "in French and Kreyòl in their own words");
  ok(N.t.every(s => !/[\u2013\u2014]|\s-\s/.test(s)), "no dashes in its words");
  await p.evaluate(() => E.ui.about()); await wait(p, 500); await p.click("#aboutNews"); await wait(p, 900);
  const first = await p.evaluate(() => { const one = c => c && { n: c.dataset.n, open: c.dataset.open, isNew: c.classList.contains("lk-nw-new"), h: c.querySelector(".lk-nw-h").textContent, pts: c.querySelectorAll(".lk-nw-pts li").length };
    return { top: one(document.querySelector(".lk-nw-b")), b38: one(document.querySelector('.lk-nw-b[data-n="38"]')) }; });
  ok(first.top && first.top.n === String(NEWEST) && first.top.open === "1" && first.top.isNew && first.b38 && /^Build 38: Clavis keeps its own side keys/.test(first.b38.h) && first.b38.pts === 4 &&
    (NEWEST > 38 || first.b38 === null || first.top.n === "38"), "About's What's new opens on this build's card, open; Build 38's card has its headline and four points (" + JSON.stringify(first) + ")");
  for (const m of ["day", "night"]) { await theme(p, m); await wait(p, 250); ok(!greenIn(await looks(p, ".lk-nw, .lk-nw *")), m + ": What's new carries no green"); }
  await theme(p, "day"); await p.keyboard.press("Escape"); await wait(p, 300);
  ok(errors.length === 0, "no page error (" + errors.slice(0, 3).join(" | ") + ")");
  await ctx.close();

  console.log("7. Clavis's side keys: hidden only beside Lakay's own");
  const CLAVIS = fs.readFileSync(path.join(ROOT, "app", "clavis.html"));
  const port = 42100 + Math.floor(Math.random() * 800), AT = "http://127.0.0.1:" + port + "/clavis.html";
  const srv = await new Promise(z => { const v = http.createServer((req, res) => { const pth = (req.url || "").split("?")[0].split("#")[0];
    if (pth === "/clavis.html" && req.method === "GET") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }); return res.end(CLAVIS); }
    res.writeHead(404); res.end(); }); v.listen(port, "127.0.0.1", () => z(v)); });
  /* each bridge as its program or app lends it: the tab host's script for Windows and the Mac (desktop/lakay_tabs.py), the iPhone's and
     iPad's (DeskView.swift, its Swift string read as Swift reads it); the Fire tablet's view lends its bridge as a Java object */
  const deskJs = execFileSync("python3", ["-I", "-c", 'import sys; sys.path.insert(0, sys.argv[1]); import lakay_tabs as T; T.CLAVIS["url"] = sys.argv[2]; sys.stdout.write(T.clavis_js(True))',
    path.join(ROOT, "desktop"), AT], { encoding: "utf8" });
  const swift = read("packages/ios/Shell/DeskView.swift"), java = read("packages/fire/src/app/emporium/shell/ShellActivity.java");
  const iosJs = ((/static let clavisBridge = """([\s\S]*?)"""/.exec(swift) || [])[1] || "").replace(/\\\\/g, "\\");
  const IOS_GUARD = 'location.protocol !== "carpe-app:" || location.host !== "clavis" || ';
  const RULE = "#fabs,#fab-float{display:none!important}";
  ok(deskJs.indexOf(RULE) > 0 && /L\.pathname!=="\/clavis\.html"\)return;/.test(deskJs), "Windows and the Mac: the program's bridge sets Clavis's keys aside, on Clavis's own address alone");
  ok(iosJs.indexOf(IOS_GUARD) > 0 && iosJs.indexOf("CarpeNative") > 0 && iosJs.indexOf("#fabs") < 0 && iosJs.indexOf("lakay-side") < 0, "the iPhone and the iPad: Clavis's bridge is lent as before, and sets no key aside");
  ok(java.indexOf("#fabs") < 0 && java.indexOf("lakay-side") < 0 && java.indexOf("clavisSide") < 0 && java.indexOf("CLAVIS_SIDE_JS") < 0 &&
    /@Override public void onPageFinished\(WebView view, String url\) \{ paint\(\); \}/.test(java), "the Fire tablet: nothing is given to Clavis's page to set its keys aside");
  ok(/Build 38, at the owner's word of 24 December 2026/.test(swift) && /Build 38, at the owner's word of 24 December 2026/.test(java), "both say why, beside Clavis's bridge");
  const webClavis = path.join(ROOT, "web", "clavis", "index.html");
  ok(fs.existsSync(webClavis) && fs.readFileSync(webClavis, "utf8").indexOf(RULE) < 0, "the web app: its copy of Clavis is Clavis's own page, with nothing set aside");
  const cb = await plain.launch({ proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1" } });
  const sideOf = async (label, init, url) => {
    const c2 = await cb.newContext({ viewport: { width: 1280, height: 800 } });
    if (init) await c2.addInitScript({ content: init });
    await c2.route("https://clavis.invalid/**", r => new URL(r.request().url()).pathname === "/clavis.html" ? r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: CLAVIS }) : r.fulfill({ status: 404, body: "" }));
    const c = await c2.newPage(); const errs = []; c.on("pageerror", e => errs.push(e.message));
    await c.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
    await c.waitForFunction(() => document.querySelectorAll("#fabs .fab").length >= 5, null, { timeout: 120000 }).catch(() => { });
    await c.waitForLoadState("load").catch(() => { }); await c.waitForTimeout(600);
    const r = await c.evaluate(() => { const keys = [...document.querySelectorAll("#fabs .fab")];
      return { keys: keys.length, shown: keys.filter(k => k.getClientRects().length > 0 && k.getBoundingClientRect().width > 0 && getComputedStyle(k).visibility !== "hidden").length,
        rule: !!document.getElementById("lakay-side"), lent: typeof window.CarpeNative === "object" && Object.isFrozen(window.CarpeNative) }; });
    await c2.close(); return Object.assign(r, { label, errs });
  };
  const bare = await sideOf("bare", null, AT + "?cvwin=1#/home");
  ok(bare.keys >= 5 && bare.shown === bare.keys && !bare.rule, "loaded bare, as in Clavis's own apps and in the web app, Clavis shows all its side keys (" + bare.shown + " of " + bare.keys + ")");
  const ios = await sideOf("ios", iosJs.replace(IOS_GUARD, ""), AT + "?cvwin=1#/home");
  ok(ios.keys >= 5 && ios.shown === ios.keys && !ios.rule && ios.lent, "the iPhone and the iPad: in Lakay's view, Clavis shows all its side keys, and keeps its bridge (" + ios.shown + " of " + ios.keys + ")");
  const fire = await sideOf("fire", null, "https://clavis.invalid/clavis.html?cvwin=1#/home");
  ok(fire.keys >= 5 && fire.shown === fire.keys && !fire.rule, "the Fire tablet: in Lakay's view, the same (" + fire.shown + " of " + fire.keys + ")");
  const desk = await sideOf("desk", deskJs, AT + "?cvwin=1#/home");
  ok(desk.keys >= 5 && desk.shown === 0 && desk.rule && desk.lent, "Windows and the Mac: in Lakay's tab, where Lakay's own side keys stand over it, Clavis draws its keys and shows none of them");
  ok([ios, fire, desk].every(x => x.errs.every(e => bare.errs.indexOf(e) >= 0)), "no bridge brings an error of its own into Clavis's page");
  await cb.close(); srv.close();

  await browser.close();
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
