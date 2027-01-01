/* LAKAY | Build 45 test: English in two, at the owner's word of 28 December 2026 ("British English and American English in every
   app's language chooser"), and the rest of Build 45 (1 January 2027). The list holds nine rows, English (UK) and English (US) first,
   each under its own flag; English (US) is kept as chosen, over a reload; Lakay's own lines take American spelling in it, and a date
   puts its month first, while English (UK) keeps its own; a value put into a line (a name, a figure) is written as it was given;
   Clavis 224 is carried, checked by its SHA-256; the releases are named by the owner's rule of 29 December 2026; EDITIONS.md and the
   rule of 30 December are in the repository; in Reports, a receipt's row and a person's row each have a tip, in the eight languages;
   the Spanish mark of a missed shift is short enough for its card; What's new's first card is Build 45's, in the eight languages;
   no page error and no refusal by the policy.
   Run: node tests/t_build45.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const path = require("path"), fs = require("fs"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, ".."), PAGE = process.argv[2] || "file://" + path.join(ROOT, "app", "Lakay.html");
const rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let passed = 0, failed = 0;
function ok(cond, what) { if (cond) { passed++; console.log("  ok   " + what); } else { failed++; console.log("  FAIL " + what); } }
const NINE = ["en", "en-US", "fr", "ht", "es", "pt", "it", "nl", "de"];

(async () => {
  const b = await chromium.launch();
  const open = async (view) => {
    const ctx = await b.newContext({ viewport: view || { width: 1280, height: 800 } });
    const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", e => errs.push(e.message.slice(0, 160)));
    p.on("console", m => { if (/Content Security Policy|Refused/i.test(m.text())) errs.push("CSP " + m.text().slice(0, 140)); });
    await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
    await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.util.prefSet("calm", "0"); E.setLang("en"); });
    await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
    await p.waitForSelector(".shell", { timeout: 90000 });
    await p.evaluate(() => E.ui.go("home")); await p.waitForTimeout(300);
    return { ctx, p, errs };
  };
  const { ctx, p, errs } = await open();
  const W = ms => p.waitForTimeout(ms);

  console.log("1. The build");
  const info = JSON.parse(rd("build.json"));
  ok(String(info.build) === "45" && String(await p.evaluate(() => E.BUILD.number)) === "45", "build.json and the page say Build 45");

  console.log("2. The list of nine");
  await p.click("#langBtn"); await W(600);
  const L = await p.evaluate(() => [...document.querySelectorAll("#lkLangPop .lk-lp-row")].map(r => ({
    lang: r.getAttribute("data-lang"), n: (r.querySelector(".lk-lp-n") || {}).textContent, svg: (r.querySelector(".flag svg") || {}).outerHTML || "" })));
  ok(L.map(r => r.lang).join() === NINE.join(), "nine rows: English (UK), English (US), then the seven other languages (" + L.map(r => r.lang).join(",") + ")");
  ok(L[0].n === "English (UK)" && L[1].n === "English (US)", "named English (UK) and English (US)");
  ok(!!L[0].svg && !!L[1].svg && L[0].svg !== L[1].svg && L.every(r => r.svg), "each under its own flag: the Union flag and the Stars and Stripes are not one drawing");
  await p.keyboard.press("Escape"); await W(300);

  console.log("3. English (US), chosen and kept");
  await p.click("#langBtn"); await W(500);
  await p.click('#lkLangPop .lk-lp-row[data-lang="en-US"]'); await W(1000);
  const us = await p.evaluate(() => [E.code(), E.lang, document.documentElement.lang, E.util.prefGet("lang", ""), document.getElementById("langBtn").title]);
  ok(us[0] === "en-US" && us[1] === "en" && us[2] === "en-US" && us[3] === "en-US", "English (US) chosen: the page reads en-US and keeps the choice (" + us.join(", ") + ")");
  ok(us[4] === "Language: English (US)", "the flag says so (" + us[4] + ")");

  console.log("4. American spelling and the month first");
  const sp = await p.evaluate(() => {
    const d = new Date(2027, 0, 1, 17, 59);
    const pick = ["sn.paper", "set.calmHint", "tv.cancelled"];
    const inUs = pick.map(k => E.t(k, { no: "B-7" }));
    const dates = [E.fmtDate(d, "long"), E.fmtDate(d, "short"), E.fmtDate(d, "day"), E.fmtTime(d)];
    return { inUs, dates, named: E.t("tv.cancelled", { no: "Colour favourite 7" }) };
  });
  ok(sp.inUs[0] === "Paper color" && /quieter colors/.test(sp.inUs[1]) && sp.inUs[2] === "Booking B-7 canceled.", "Lakay's own lines in American spelling (" + sp.inUs.join(" | ") + ")");
  ok(sp.dates[0] === "Friday, January 1, 2027" && sp.dates[1] === "Jan 1, 2027" && sp.dates[2] === "Jan 1" && sp.dates[3] === "5:59 PM", "a date puts its month first (" + sp.dates.join(" | ") + ")");
  ok(sp.named === "Booking Colour favourite 7 canceled.", "a value put into a line is written as it was given (" + sp.named + ")");
  await p.click("#langBtn"); await W(500);
  await p.click('#lkLangPop .lk-lp-row[data-lang="en"]'); await W(1000);
  const uk = await p.evaluate(() => { const d = new Date(2027, 0, 1, 17, 59); return [E.code(), E.t("sn.paper"), E.t("tv.cancelled", { no: "B-7" }), E.fmtDate(d, "long"), E.fmtDate(d, "short")]; });
  ok(uk[0] === "en" && uk[1] === "Paper colour" && uk[2] === "Booking B-7 cancelled." && uk[3] === "Friday 1 January 2027" && uk[4] === "1 Jan 2027",
    "English (UK) keeps its own spelling and its day first (" + uk.join(" | ") + ")");
  /* kept over a reload */
  await p.evaluate(() => E.setLang("en-US")); await W(300);
  await p.reload(); await p.waitForSelector("#introEnter", { timeout: 20000 });
  const again = await p.evaluate(() => [E.code(), document.documentElement.lang, E.t("sn.paper")]);
  ok(again[0] === "en-US" && again[1] === "en-US" && again[2] === "Paper color", "English (US) is still chosen after a reload (" + again.join(", ") + ")");
  await p.evaluate(() => E.setLang("en")); await W(200);
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true))); await p.waitForSelector(".shell", { timeout: 90000 });

  console.log("5. Clavis 224, carried");
  const cj = JSON.parse(rd("app/clavis.json")), csha = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "app", "clavis.html"))).digest("hex");
  ok(String(cj.build) === "Clavis 224" && cj.sha256 === csha && cj.size === fs.statSync(path.join(ROOT, "app", "clavis.html")).size, cj.build + ", its page's size and SHA-256 as app/clavis.json names them");
  const wsha = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "web", "clavis", "index.html"))).digest("hex");
  ok(wsha === csha, "the web app's copy of Clavis is the same page (web/clavis/index.html)");

  console.log("6. Releases, editions and the rules");
  const pub = rd("release/publish.py");
  ok(/title = "Lakay %s for %s \(%s\)" % \(build, name, day\)/.test(pub) && /"iPhone, iPad and Fire"/.test(pub) && /"Windows"/.test(pub) && /"Mac"/.test(pub),
    "each release is named Lakay <build> for <device> (<date>), by the owner's rule of 29 December 2026");
  const ed = rd("EDITIONS.md"), rules = rd("CLAUDE.md");
  ok(/Lakay for Windows[^\n]*45 \(1 January 2027\)/.test(ed) && /Lakay for the Mac[^\n]*45 \(1 January 2027\)/.test(ed) && /iPhone, iPad and Fire[^\n]*45 \(1 January 2027\)/.test(ed) && /web app[^\n]*45 \(1 January 2027\)/i.test(ed),
    "EDITIONS.md names each of Lakay's editions at Build 45");
  ok(/Every edition follows every build/.test(rules) && /Every app downloads the same way/.test(rules), "CLAUDE.md holds the rules of 29 and 30 December 2026");

  console.log("7. Reports: a tip on each row's key, in the eight languages");
  const tips = {};
  for (const l of ["en", "fr", "ht", "es", "pt", "it", "nl", "de"]) {
    await p.evaluate(l => { E.setLang(l); E.ui.shell(); E.ui.go("reports"); }, l); await W(500);
    tips[l] = await p.evaluate(() => {
      const tx = document.querySelector("#repTx .row-key"), pe = document.querySelector("#repPeople .row-key");
      const a = tx && E.nameTip.tipOf(tx), b = pe && E.nameTip.tipOf(pe);
      return { tx: !!(a && a.title && a.line), pe: !!(b && b.title && b.line), line: a ? a.title + ": " + a.line : "", pline: b ? b.line : "" };
    });
  }
  ok(Object.values(tips).every(x => x.tx), "a receipt's row names its receipt and says it shows it (" + tips.en.line + "; " + tips.es.line + ")");
  ok(Object.values(tips).every(x => x.pe), "a person's row says it shows the report for that person (" + tips.en.pline + "; " + tips.de.pline + ")");

  console.log("8. Spanish: the mark of a missed shift");
  const mark = await p.evaluate(() => [E.dict.es["sch.absent"], E.dict.es["sch.absentN"]]);
  ok(mark[0] === "Falta" && mark[1] === "Faltas", "the mark reads Falta, the word a Spanish workplace uses, and fits its card (" + mark.join(", ") + ")");

  console.log("9. What's new");
  await p.evaluate(() => { E.setLang("en"); E.ui.shell(); }); await W(200);
  const nw = await p.evaluate(() => ({ first: E.news[0][0], three: E.news[0][1], five: ["es", "pt", "it", "nl", "de"].map(l => E.dict[l] && E.dict[l]["news.45"]) }));
  ok(nw.first === "45" && /English \(UK\) and English \(US\)/.test(nw.three[0]) && nw.three.every(x => x && x.length > 200) && nw.five.every(x => typeof x === "string" && x.length > 200),
    "What's new: Build 45's card first, in English, French, Kreyòl and the five further languages");

  console.log("10. In a short window and on a phone, the nine rows are all seen");
  for (const view of [{ width: 1280, height: 600 }, { width: 390, height: 844 }]) {
    const S = await open(view);
    /* on a phone the top bar's flag lies past the edge of the screen (as Build 41's test says); Settings' flag is pressed where a person sees it */
    if (view.width < 500) { await S.p.evaluate(() => E.ui.go("settings")); await S.p.waitForTimeout(400); await S.p.evaluate(() => document.getElementById("setLang").scrollIntoView({ block: "center" })); await S.p.waitForTimeout(300); await S.p.evaluate(() => document.getElementById("setLang").click()); }
    else await S.p.click("#langBtn");
    await S.p.waitForTimeout(800);
    const r = await S.p.evaluate(() => { const pop = document.getElementById("lkLangPop"), q = pop.getBoundingClientRect();
      return { rows: pop.querySelectorAll(".lk-lp-row").length, scrolls: pop.scrollHeight > pop.clientHeight + 1,
        seen: [...pop.querySelectorAll(".lk-lp-row")].every(b => { const x = b.getBoundingClientRect(); return x.top >= q.top - 1 && x.bottom <= q.bottom + 1 && x.top >= 0 && x.bottom <= innerHeight; }) }; });
    ok(r.rows === 9 && !r.scrolls && r.seen, view.width + " by " + view.height + ": nine rows, every one seen whole, nothing to scroll");
    ok(!S.errs.length, view.width + " by " + view.height + ": no page error" + (S.errs.length ? ": " + S.errs[0] : ""));
    await S.ctx.close();
  }

  ok(!errs.length, "no page error and no refusal by the policy" + (errs.length ? ": " + errs[0] : ""));
  await ctx.close(); await b.close();
  console.log((failed ? "FAILED: " : "PASSED: ") + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
