/* LAKAY | Build 42 test: the owner's report of 25 December 2026, "The practice store line is not translated in the different
   languages, please fix it." The practice store's name (the line under the logo), its sample owner's name, its tax, two sample
   bookings' sites and one's reason, and its two sample onboarding tasks were written into its books in the language Lakay spoke
   on the day it was made, and stayed in it when the language changed.
   1. A practice store made in English, then Spanish chosen from the flag in the top bar: the line under the logo, the status
      panel, About, the schedule, Team, Settings, Travel and Training read Spanish at once, with no English left of these words;
      nothing is written into the books for it (the books' last line is the same).
   2. Each of the eight languages in turn, from the flag: each of these words in that language, the line under the logo whole.
   3. The page opened again in German, from its books as they are (still in English): German at once.
   4. A practice store made in French, then Italian chosen: Italian (the first words are known in any language).
   5. A name the owner changed is the owner's: the store renamed "Boutique Lakou" and its owner "Nadège Augustin" stay as written in
      every language, and the words the owner did not change still follow.
   6. The store's own books are never touched: a real store named "Practice store", whose owner is "Owner", keeps both in Spanish,
      and its name keeps its single line under the logo.
   7. What's new: Build 42's card first, in the eight languages (the five from their files, whose English source is today's), with
      no dashes, and build.json says Build 42.
   and: no page error.
   Run: node tests/t_build42.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const path = require("path");
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const ROOT = path.resolve(__dirname, "..");
const PAGE = process.argv[2] || "file://" + path.resolve(ROOT, "app", "Lakay.html");
let passed = 0, failed = 0;
function ok(c, m) { if (c) { passed++; console.log("  ok  " + m); } else { failed++; console.log("  NOT " + m); } }
const wait = (p, ms) => p.waitForTimeout(ms);
const ALL = ["en", "fr", "ht", "es", "pt", "it", "nl", "de"];
const KEYS = ["practice.store", "practice.owner", "practice.tax", "practice.siteAir", "practice.siteWeb", "practice.cancelWhy",
  "practice.task1.t", "practice.task1.b", "practice.task2.t", "practice.task2.b"];

async function practice(browser, lang) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "en-US" });
  const p = await ctx.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  await p.evaluate(l => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.util.prefSet("calm", "1"); E.setLang(l); }, lang);
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => E.ui.go("home")); await wait(p, 300);
  return { ctx, p, errors };
}
/* the words as the open books show them, beside the table's words for the language in use */
const words = p => p.evaluate(KEYS => {
  const st = E.books.state(), s = st.settings, bk = st.bookings || [], c = E.books.course ? E.books.course() : st.course;
  const task = id => ((c && c.tasks) || []).find(x => x.id === id) || {};
  return {
    lang: E.lang, seq: st.head.seq, want: Object.fromEntries(KEYS.map(k => [k, E.t(k)])),
    store: s.storeName, ownerName: s.ownerName, owner: st.users.owner.name, tax: ((s.taxes || []).find(x => x.id === "tx1") || {}).name,
    sites: bk.map(b => b.site).filter(Boolean).sort(), why: bk.filter(b => b.status === "cancelled").map(b => b.cancelReason),
    t1: [task("krulesone").title, task("krulesone").body], t2: [task("kshadowing").title, task("kshadowing").body],
    line: (document.querySelector(".brand .storename") || {}).textContent || "",
    lineWhole: (() => { const e = document.querySelector(".brand .storename"); return !!e && e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1; })(),
    lines: (() => { const e = document.querySelector(".brand .storename"); return e ? Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) : 0; })()
  };
}, KEYS);
/* the practice store's first words all read in the language in use */
function allIn(w) {
  const W = w.want, bad = [];
  if (w.store !== W["practice.store"]) bad.push("name " + w.store);
  if (w.line !== W["practice.store"]) bad.push("line " + w.line);
  if (w.ownerName !== W["practice.owner"] || w.owner !== W["practice.owner"]) bad.push("owner " + w.owner);
  if (w.tax !== W["practice.tax"]) bad.push("tax " + w.tax);
  if (w.sites.join("|") !== [W["practice.siteAir"], W["practice.siteAir"], W["practice.siteWeb"], W["practice.siteWeb"]].sort().join("|")) bad.push("sites " + w.sites.join("|"));
  if (w.why.join("|") !== W["practice.cancelWhy"]) bad.push("reason " + w.why.join("|"));
  if (w.t1.join("|") !== W["practice.task1.t"] + "|" + W["practice.task1.b"] || w.t2.join("|") !== W["practice.task2.t"] + "|" + W["practice.task2.b"]) bad.push("tasks " + w.t1[0]);
  return bad;
}
async function flag(p, l) {
  await p.click("#langBtn"); await wait(p, 450);
  await p.click('#lkLangPop .lk-lp-row[data-lang="' + l + '"]'); await wait(p, 900);
  await p.evaluate(() => { const pop = document.getElementById("lkLangPop"); if (pop && !pop.hidden && E.ui.langList) E.ui.langList.close(true); });
  await wait(p, 200);
}
async function roomText(p, room) {
  await p.evaluate(r => E.ui.go(r), room); await wait(p, 500);
  return p.evaluate(() => document.getElementById("room").innerText);
}
const hasWord = (text, w) => new RegExp("(^|[^\\p{L}])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^\\p{L}])", "u").test(text);

(async () => {
  const browser = await chromium.launch();
  const allErrors = [];

  console.log("1. A practice store made in English, then Spanish from the flag");
  let { ctx, p, errors } = await practice(browser, "en");
  let w = await words(p);
  ok(w.lang === "en" && w.line === "Practice store" && w.owner === "Owner" && allIn(w).length === 0, "made in English, it reads English (" + w.line + "; " + w.owner + "; " + w.tax + ")");
  const seq0 = w.seq;
  await flag(p, "es"); w = await words(p);
  ok(w.lang === "es" && w.line === "Tienda de práctica", "Spanish chosen from the flag: the line under the logo reads " + w.line);
  ok(allIn(w).length === 0, "its owner, its tax, the two bookings' sites, the cancelled one's reason and the two onboarding tasks read Spanish (" + (allIn(w).join("; ") || [w.owner, w.tax, w.sites[0], w.why[0], w.t1[0]].join("; ")) + ")");
  ok(w.seq === seq0, "nothing was written into the books for it (their last line is still line " + seq0 + ")");
  await p.click("#statusPill"); await wait(p, 500);
  const panel = await p.evaluate(() => [...document.querySelectorAll("p.muted")].map(x => x.textContent).join(" | "));
  ok(panel.indexOf("Tienda de práctica") >= 0 && !hasWord(panel, "Practice store"), "the status panel names the Tienda de práctica (" + panel + ")");
  await p.keyboard.press("Escape"); await wait(p, 300);
  const sched = await roomText(p, "schedule");
  ok(hasWord(sched, "Propietario") && !hasWord(sched, "Owner"), "the schedule's first row is the Propietario's, as in the owner's picture, where it read Owner");
  const team = await roomText(p, "team");
  ok(hasWord(team, "Propietario") && !hasWord(team, "Owner"), "Team names the Propietario");
  await p.evaluate(() => E.ui.go("settings")); await wait(p, 600);
  const set = await p.evaluate(() => [[...document.querySelectorAll("#room input")].map(i => i.value), document.getElementById("room").innerText]);
  ok(set[0].indexOf("Tienda de práctica") >= 0 && (set[0].indexOf("Impuesto sobre las ventas") >= 0 || set[1].indexOf("Impuesto sobre las ventas") >= 0) && set[0].indexOf("Practice store") < 0 && set[0].indexOf("Sales tax") < 0,
    "Settings offers the store's name and its tax in Spanish");
  await roomText(p, "travel");
  await p.click('#room button.chip[data-f="all"]'); await wait(p, 500);
  const travel = await p.evaluate(() => document.getElementById("room").innerText);
  ok(travel.indexOf("la web de la aerolínea") >= 0 && travel.indexOf("una web de viajes") >= 0 && travel.indexOf("the airline's website") < 0 && travel.indexOf("a travel website") < 0,
    "Travel's sample bookings were booked on la web de la aerolínea and una web de viajes");
  const why = await p.evaluate(() => { const b = E.books.bookings(x => x.status === "cancelled")[0]; return b ? b.cancelReason : ""; });
  ok(why === "Los planes del cliente cambiaron", "the cancelled booking's reason reads Los planes del cliente cambiaron");
  const tasks = await p.evaluate(() => { const c = E.books.course(); return (c.tasks || []).map(x => x.title).join("|"); });
  ok(tasks === "Leer las normas del cajón|Trabajar un primer turno junto a un responsable" || tasks.indexOf("Leer las normas del cajón") === 0, "Training's two sample tasks read Spanish (" + tasks + ")");
  await p.evaluate(() => E.ui.go("about")); await wait(p, 300);
  const about = await p.evaluate(() => { if (E.ui.about) E.ui.about(); return new Promise(r => setTimeout(() => r(document.body.innerText), 500)); });
  ok(about.indexOf("Tienda de práctica") >= 0, "About names the Tienda de práctica");
  await p.keyboard.press("Escape"); await wait(p, 200);

  console.log("2. Each of the eight languages in turn, from the flag");
  const each = [];
  for (const l of ["fr", "ht", "pt", "it", "nl", "de", "en", "es"]) {
    await flag(p, l); w = await words(p);
    each.push(l + ": " + w.line);
    ok(w.lang === l && allIn(w).length === 0 && w.lineWhole && w.lines >= 1 && w.lines <= 2, l + ": " + w.line + ", " + w.owner + ", " + w.tax + ", the line under the logo whole, on " + w.lines + (w.lines === 1 ? " line" : " lines") + (allIn(w).length ? " (" + allIn(w).join("; ") + ")" : ""));
  }
  w = await words(p);
  ok(w.seq === seq0, "after eight changes of language the books are as they were (line " + w.seq + ")");

  console.log("3. The page opened again in German, from its books as they are");
  await p.evaluate(() => E.setLang("de"));
  await p.reload(); await p.waitForSelector("#introEnter", { timeout: 20000 });
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await p.waitForSelector(".shell", { timeout: 90000 }); await wait(p, 400);
  w = await words(p);
  ok(w.lang === "de" && w.line === "Übungsgeschäft" && allIn(w).length === 0 && w.seq === seq0, "German at once: " + w.line + ", " + w.owner + ", " + w.tax + "; the books unchanged");
  allErrors.push(...errors); await ctx.close();

  console.log("4. A practice store made in French, then Italian");
  ({ ctx, p, errors } = await practice(browser, "fr"));
  w = await words(p);
  ok(w.line === "Magasin d'essai" && w.owner === "Propriétaire", "made in French: " + w.line + ", " + w.owner);
  await flag(p, "it"); w = await words(p);
  ok(w.line === "Negozio di prova" && allIn(w).length === 0, "Italian chosen: " + w.line + ", " + w.owner + ", " + w.tax);

  console.log("5. A name the owner changed is the owner's");
  const renamed = await p.evaluate(() => E.books.updateSettings({ storeName: "Boutique Lakou" }).then(() => E.books.updateSettings({ ownerName: "Nadège Augustin" }))
    .then(() => [E.books.state().settings.storeName, E.books.state().users.owner.name], e => ["refused: " + e.message, ""]));
  ok(renamed[0] === "Boutique Lakou" && renamed[1] === "Nadège Augustin", "the owner renames the practice store Boutique Lakou, and its owner Nadège Augustin (" + renamed.join("; ") + ")");
  for (const l of ["es", "de", "ht"]) {
    await flag(p, l); w = await words(p);
    ok(w.line === "Boutique Lakou" && w.store === "Boutique Lakou" && w.owner === "Nadège Augustin" && w.ownerName === "Nadège Augustin" && w.tax === w.want["practice.tax"] && w.why[0] === w.want["practice.cancelWhy"],
      l + ": Boutique Lakou and Nadège Augustin stay as the owner wrote them, while the tax, which the owner did not change, reads " + w.tax);
  }
  allErrors.push(...errors); await ctx.close();

  console.log("6. The store's own books are never touched");
  ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "en-US" });
  p = await ctx.newPage(); errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(PAGE); await p.waitForSelector("#introProtect", { timeout: 20000 });
  await p.evaluate(() => { E.util.prefSet("tips", "0"); E.util.prefSet("calm", "1"); E.setLang("en"); });
  await p.click("#introProtect");
  await p.fill("#ldStore", "Practice store"); await p.fill("#ldUser", "Owner");
  await p.fill("#ldP1", "kreyol and coffee 2026"); await p.fill("#ldP2", "kreyol and coffee 2026");
  await p.click("#ldNext");
  await p.waitForSelector(".ild-words li", { timeout: 60000 });
  const groups = await p.$$eval(".ild-words li", lis => lis.map(li => li.textContent.slice(li.querySelector("b").textContent.length).trim()));
  await p.click("#ldWrote"); await p.waitForSelector("#ldG1");
  const nums = (await p.locator("form#ldCf label").allTextContents()).map(s => parseInt((s.match(/\d+/) || ["0"])[0], 10));
  await p.fill("#ldG1", groups[nums[0] - 1]); await p.fill("#ldG2", groups[nums[1] - 1]);
  await p.click("#ldSeal"); await p.waitForSelector(".shell", { timeout: 60000 }); await wait(p, 400);
  const real0 = await p.evaluate(() => [E.books.mode, E.books.state().settings.storeName, E.books.state().users.owner.name]);
  await flag(p, "es");
  const real1 = await p.evaluate(() => [E.books.mode, E.books.state().settings.storeName, E.books.state().users.owner.name, document.querySelector(".brand .storename").textContent]);
  ok(real0[0] === "real" && real1[1] === "Practice store" && real1[2] === "Owner" && real1[3] === "Practice store",
    "a real store named Practice store, its owner Owner: in Spanish, both stay as the owner wrote them (" + real1.slice(1).join("; ") + ")");
  const realLine = await p.evaluate(() => { const e = document.querySelector(".brand .storename"); return [e.classList.contains("practice"), getComputedStyle(e).whiteSpace]; });
  ok(!realLine[0] && realLine[1] === "nowrap", "a real store's own name keeps its single line under the logo, as before");
  allErrors.push(...errors); await ctx.close();

  console.log("7. What's new");
  ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "en-US" });
  p = await ctx.newPage(); errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  const fs = require("fs"), rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
  const NW = await p.evaluate(() => { const c = E.news.find(x => x[0] === "42"); return { first: E.news[0][0], has: !!c, three: c ? c[1] : [], build: E.BUILD.number }; });
  const SRC = JSON.parse(rd("src/lang/source.json")), info = JSON.parse(rd("build.json"));
  const five = ["es", "pt", "it", "nl", "de"].map(l => [l, JSON.parse(rd("src/lang/" + l + ".json"))["news.42"]]);
  const DASH = /[\u2012\u2013\u2014\u2015]| - /;
  /* Build 43: Build 42's card is found by its number; the first card is the newest build's */
  ok(NW.has && Number(info.build) >= 42 && Number(NW.build) === Number(info.build) && NW.first === String(info.build), "Build " + info.build + ", What's new's first card is its own, and Build 42's card is there");
  ok(SRC["news.42"] === NW.three[0] && NW.three.every(x => x && x.length > 200) && five.every(([l, x]) => x && x.length > 200 && x !== NW.three[0]) && ![...NW.three, ...five.map(x => x[1])].some(x => DASH.test(x)),
    "its card in English, French and Kreyòl, and in the five from their files, whose English source is today's; no dashes");
  const heads = [];
  for (const l of ALL) {
    await p.evaluate(l => { E.setLang(l); }, l);
    heads.push(await p.evaluate(() => { const x = E.news.find(c => c[0] === "42")[1], i = ["en", "fr", "ht"].indexOf(E.lang); const s = i >= 0 ? x[i] : E.dict[E.lang]["news.42"]; return s.split(/(?<=[.!?])\s/)[0]; }));
  }
  ok(heads.length === 8 && new Set(heads).size === 8, "a headline of its own in each language: " + heads.join(" | "));
  allErrors.push(...errors); await ctx.close();

  ok(allErrors.length === 0, "no page error" + (allErrors.length ? ": " + allErrors.slice(0, 3).join(" | ") : ""));
  await browser.close();
  console.log(passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
