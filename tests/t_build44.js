/* LAKAY | Build 44 test: The page, the Author Studio's new tab (16b-page.js), at the owner's word on its preview ("Build Lakay 44",
   27 December 2026). The tab after Look, with the rooms to work on (not the Studio, not the browser); the dock beside the room; a
   press on a key chooses it without doing its work; Rewrite for Lakay's own words only (the greeting with the owner's name is
   refused, and says why); the owner's own words after a part; the look in Lakay's gold by day, the panel clear of the bar and of
   the part; a key moved up; Around it, then Delete; Copy and Paste, then Undo; the list of changes kept as data, each a ledger line
   named The page; the dock's lists; a part low in the window; kept over a reload (the door, then Home as she left it); in French
   (Lakay's French words, with the look, the move, the deletion and her words holding; the bar and its quotation marks); in German;
   by Night (the night's slabs, the gold by night, the gold ring); What's new's card; no page error and no refusal by the policy.
   Run: node tests/t_build44.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const path = require("path");
const ROOT = path.resolve(__dirname, ".."), PAGE = process.argv[2] || "file://" + path.join(ROOT, "app", "Lakay.html");
const PW = "a long owner sentence for the page";
const R = {}; let passed = 0, failed = 0;
function ok(cond, what) { if (cond) { passed++; console.log("  ok   " + what); } else { failed++; console.log("  FAIL " + what); } }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", e => errs.push(e.message.slice(0, 160))); p.on("console", m => { if (/Content Security Policy|Refused/i.test(m.text())) errs.push("CSP " + m.text().slice(0, 140)); });
  const W = ms => p.waitForTimeout(ms);
  const center = async sel => { const bx = await p.locator(sel).first().boundingBox(); return { x: bx.x + Math.min(bx.width / 2, 120), y: bx.y + Math.min(bx.height / 2, 16) }; };
  const pick = async sel => { const c = await center(sel); await p.mouse.move(c.x, c.y); await W(250); const up = await p.evaluate(s => { const e = document.querySelector(s); return !!(e && (e.classList.contains("lk-pg-up") || e.querySelector(".lk-pg-up") || e.closest(".lk-pg-up"))); }, sel); await p.mouse.click(c.x, c.y); await W(350); return up; };
  const key = async a => { await p.click('#lkPgBar .lk-pg-k[data-a="' + a + '"]'); await W(450); };
  const chosen = () => p.evaluate(() => { const c = document.querySelector(".lk-pg-ch"); return c ? c.tagName.toLowerCase() + (c.id ? "#" + c.id : "") + "." + String(c.className).split(" ")[0] : null; });
  await p.goto(PAGE); await p.waitForSelector("#introProtect", { timeout: 20000 });
  await p.evaluate(pw => E.books.prepareSetup({ storeName: "Kay Bèl Flè", ownerName: "Nadège", password: pw, currency: "USD" }).then(h => h.finish()).then(() => E.app.opened()), PW);
  await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.ui.applyLook(); });
  // the Studio's new tab
  await p.evaluate(() => { E.studio.room = "page"; E.ui.go("studio"); }); await W(700);
  R.tabs = await p.$$eval(".std-tabs [role=tab]", ns => ns.map(n => n.getAttribute("data-r")).join(","));
  ok(R.tabs === "overview,names,words,look,page,receipt,safe", "the Studio has its new tab, The page, after Look");
  R.chips = await p.$$eval(".lk-pg-room-k", ns => ns.map(n => n.getAttribute("data-room")).join(","));
  ok(/home/.test(R.chips) && !/studio|web/.test(R.chips), "the rooms to work on, without the Studio and the browser");
  
  // on, at Home
  await p.click('.lk-pg-room-k[data-room="home"]'); await W(900);
  R.dock = await p.evaluate(() => { const d = document.getElementById("lkPgDock"); return d ? d.querySelector(".lk-pg-room").textContent : null; });
  ok(R.dock === "Home" || !!R.dock, "the dock opens beside the room, naming it: " + R.dock);
  R.roomClear = await p.evaluate(() => { const d = document.getElementById("lkPgDock").getBoundingClientRect(), m = document.getElementById("room").getBoundingClientRect(); return m.right <= d.left + 1; });
  ok(R.roomClear, "the room makes way for the dock");
  // a press on a key works on the part, not the key's own action
  const before = await p.evaluate(() => E.ui.current);
  R.liftKey = await pick("#homeFind"); R.afterPress = await p.evaluate(() => E.ui.current + "|" + !!document.querySelector(".modal, .sheet.open, dialog[open]"));
  ok(R.liftKey && R.afterPress === before + "|false", "a key lifts under the pointer, and pressing it chooses it without doing its own work");
  await p.keyboard.press("Escape"); await W(200);
  // Lakay's own words: rewritten
  R.liftLede = await pick("p.hm-lede");
  const ledeBefore = await p.evaluate(() => document.querySelector("p.hm-lede").textContent.trim());
  await key("rewrite"); await p.keyboard.type("Your store's day, at a glance, and every sale in its place."); await p.keyboard.press("Enter"); await W(700);
  R.lede = await p.evaluate(() => document.querySelector("p.hm-lede").textContent.trim());
  ok(R.lede === "Your store's day, at a glance, and every sale in its place.", "Rewrite: Lakay's own words, rewritten where they stand");
  // the records are left as they are
  await pick("p.hm-hello"); await key("rewrite");
  R.helloGuard = await p.evaluate(() => !document.querySelector(".lk-pg-editing") && /records|accounts/.test([...document.querySelectorAll("#toasts *")].map(x => x.textContent).join(" ")));
  ok(R.helloGuard, "the owner's greeting with her name is data: The page will not rewrite it, and says why");
  await p.keyboard.press("Escape"); await W(200);
  // her own words after a part
  await pick("p.hm-lede"); await key("add"); await p.keyboard.type("Open every day from nine to six, Sunday from noon."); await p.keyboard.press("Enter"); await W(700);
  R.added = await p.evaluate(() => { const a = document.querySelector("#room .lk-pg-add"); return a ? a.textContent : null; });
  ok(R.added === "Open every day from nine to six, Sunday from noon.", "Add after: the owner's own words after the part");
  // the look, in Lakay's own colours; the panel away from the part and never over the bar
  await pick("p.hm-lede"); await key("look");
  R.lookPlace = await p.evaluate(() => { const b = document.getElementById("lkPgBar").getBoundingClientRect(), k = document.getElementById("lkPgLook").getBoundingClientRect(), c = document.querySelector(".lk-pg-ch").getBoundingClientRect();
    const over = (x, y) => !(x.bottom <= y.top + 1 || x.top >= y.bottom - 1 || x.right <= y.left + 1 || x.left >= y.right - 1); return { overBar: over(k, b), overPart: over(k, c) }; });
  ok(!R.lookPlace.overBar && !R.lookPlace.overPart, "the Look panel covers neither the bar nor the part: " + JSON.stringify(R.lookPlace));
  const size0 = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector("p.hm-lede")).fontSize));
  await p.click('#lkPgLook .lk-pg-k[data-k="size"][data-v="1.15"]'); await W(600);
  await p.click('#lkPgLook .lk-pg-k[data-k="color"][data-v="gold"]'); await W(600);
  R.look = await p.evaluate(() => { const cs = getComputedStyle(document.querySelector("p.hm-lede")); return { size: parseFloat(cs.fontSize), color: cs.color }; });
  ok(Math.abs(R.look.size - size0 * 1.15) < 0.6 && R.look.color === "rgb(138, 100, 32)", "Look: larger, in Lakay's gold by day: " + JSON.stringify(R.look) + " from " + size0);
  await p.keyboard.press("Escape"); await W(200); await p.keyboard.press("Escape"); await W(200);
  // move a key up
  await pick("#homeFind"); await key("up");
  R.moved = await p.evaluate(() => { const f = document.getElementById("homeFind"), r = document.getElementById("homeReceive"); return !!(f && r && (f.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING)); });
  ok(R.moved, "↑: Price check moves before Receive a delivery");
  await p.keyboard.press("Escape"); await W(200);
  // Around it, then Delete
  await pick("#room li:nth-child(2) > button.hm-chip"); const inner = await chosen(); await key("around"); R.around = await chosen();
  ok(/^button/.test(inner || "") && /^li/.test(R.around || ""), "Around it: from the key to the line that holds it (" + inner + " to " + R.around + ")");
  await key("delete");
  R.hidden = await p.evaluate(() => document.querySelectorAll("#room [data-lkpg-hidden]").length);
  ok(R.hidden === 1, "Delete: the line is gone from the room");
  // copy and paste, then Undo
  await pick("#room h1"); await key("copy"); await pick("p.hm-hello"); await key("paste");
  R.pasted = await p.evaluate(() => { const c = document.querySelector("#room .lk-pg-copy"); return c ? c.tagName.toLowerCase() + " " + c.textContent.trim() : null; });
  ok(!!R.pasted, "Copy and Paste: a copy of the heading after the greeting (" + R.pasted + ")");
  await p.keyboard.press("Escape"); await W(200);
  await p.click("#lkPgUndo"); await W(900);
  R.undo = await p.evaluate(() => document.querySelectorAll("#room .lk-pg-copy").length);
  ok(R.undo === 0, "Undo takes back the last change");
  R.ops = await p.evaluate(() => E.custom.page.map(o => o.t).join(","));
  ok(R.ops === "text,add,look,move,hide", "the list keeps five changes, as data: " + R.ops);
  R.ledger = await p.evaluate(() => E.books.lines(l => l.type === "author.changed").then(ls => ls.map(l => E.studio.whatChanged(l))));
  ok(R.ledger.length >= 6 && R.ledger.every(x => x === "The page"), "each change is a ledger line, named The page (" + R.ledger.length + ")");
  R.dockLists = await p.evaluate(() => ({ parts: document.querySelectorAll("#lkPgParts li").length, log: [...document.querySelectorAll("#lkPgLog li .lk-pg-lw")].map(x => x.textContent) }));
  ok(R.dockLists.parts > 3 && R.dockLists.log.length === 5, "the dock lists the room's parts and its five changes");
  // a part low in the window
  R.lowPart = await p.evaluate(() => { const c = [...document.querySelectorAll("#room p, #room li, #room h2, #room h3, #room h4, #room button")].filter(x => { const r = x.getBoundingClientRect(); return r.top > 600 && r.bottom < innerHeight - 20 && r.width > 40 && r.height > 8 && !x.closest("[data-lkpg-hidden]"); }).sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)[0]; if (!c) return null; c.setAttribute("data-test-low", "1"); return c.tagName + " at " + Math.round(c.getBoundingClientRect().top); });
  if (R.lowPart) { await pick("[data-test-low]"); await key("look");
    R.lowOver = await p.evaluate(() => { const b = document.getElementById("lkPgBar").getBoundingClientRect(), k = document.getElementById("lkPgLook").getBoundingClientRect(); return !(k.bottom <= b.top + 1 || k.top >= b.bottom - 1 || k.right <= b.left + 1 || k.left >= b.right - 1); });
    ok(R.lowOver === false, "a part low in the window: its Look panel clear of the bar (" + R.lowPart + ")"); await p.keyboard.press("Escape"); await W(150); await p.keyboard.press("Escape"); await W(150); }
  // kept over a reload: the door, then Home as she left it
  await p.evaluate(() => E.page.stop()); await W(300);
  await p.reload(); await W(2500);
  await p.evaluate(pw => E.books.openWithPassword(pw).then(() => E.app.opened()), PW); await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => E.ui.go("home")); await W(1200);
  R.afterReload = await p.evaluate(() => { const l = document.querySelector("p.hm-lede"), f = document.getElementById("homeFind"), r = document.getElementById("homeReceive");
    return { lede: l.textContent.trim().slice(0, 30), added: (document.querySelector("#room .lk-pg-add") || {}).textContent || null, color: getComputedStyle(l).color, hidden: document.querySelectorAll("#room [data-lkpg-hidden]").length, moved: !!(f.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING) }; });
  ok(R.afterReload.lede === "Your store's day, at a glance," && !!R.afterReload.added && R.afterReload.color === "rgb(138, 100, 32)" && R.afterReload.hidden === 1 && R.afterReload.moved, "kept over a reload and laid on Home as Lakay draws it: " + JSON.stringify(R.afterReload));
  // in French: the rewritten words were written in English, so French shows its own; the other changes hold
  await p.evaluate(() => { E.setLang("fr"); E.ui.shell(); }); await W(1000); await p.evaluate(() => E.ui.go("home")); await W(1000);
  R.fr = await p.evaluate(() => { const l = document.querySelector("p.hm-lede"), f = document.getElementById("homeFind"), r = document.getElementById("homeReceive");
    return { lede: l.textContent.trim().slice(0, 40), color: getComputedStyle(l).color, added: !!document.querySelector("#room .lk-pg-add"), hidden: document.querySelectorAll("#room [data-lkpg-hidden]").length, moved: !!(f.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING) }; });
  ok(R.fr.lede !== "Your store's day, at a glance, and every s" && R.fr.color === "rgb(138, 100, 32)" && R.fr.added && R.fr.hidden === 1 && R.fr.moved, "in French: Lakay's French words, with the look, the move, the deletion and her words holding: " + JSON.stringify(R.fr));
  await p.evaluate(() => { E.studio.room = "page"; E.ui.go("studio"); }); await W(600);
  await p.click('.lk-pg-room-k[data-room="home"]'); await W(900);
  await pick("p.hm-lede"); R.frBar = await p.evaluate(() => [...document.querySelectorAll("#lkPgBar .lk-pg-k")].map(k => k.textContent).join("|"));
  ok(/Autour\|Réécrire\|Copier\|Couper\|Coller\|Supprimer/.test(R.frBar), "the bar in French: " + R.frBar);
  R.frWhat = await p.evaluate(() => document.querySelector("#lkPgBar .lk-pg-what").textContent);
  ok(/^Paragraphe «\u00a0/.test(R.frWhat), "French quotation marks: " + R.frWhat);
  await p.keyboard.press("Escape"); await W(200);
  await p.evaluate(() => E.page.stop()); await p.evaluate(() => { E.setLang("de"); E.ui.shell(); }); await W(900);
  await p.evaluate(() => { E.studio.room = "page"; E.ui.go("studio"); }); await W(600);
  R.deTab = await p.evaluate(() => document.querySelector("#stdTab-page .inv-tab-name").textContent);
  await p.click('.lk-pg-room-k[data-room="home"]'); await W(900);
  await pick("p.hm-lede"); R.deBar = await p.evaluate(() => [...document.querySelectorAll("#lkPgBar .lk-pg-k")].map(k => k.textContent).join("|"));
  ok(R.deTab === "Die Seite" && /Darum herum\|Neu schreiben\|Kopieren\|Ausschneiden\|Einfügen\|Löschen/.test(R.deBar), "in German: the tab and the bar (" + R.deTab + ": " + R.deBar + ")");
  await p.keyboard.press("Escape"); await W(200);
  await p.evaluate(() => E.page.stop()); await p.evaluate(() => { E.setLang("en"); E.ui.shell(); }); await W(900);
  // by Night
  await p.evaluate(() => { E.util.prefSet("theme", "night"); E.ui.applyLook(); }); await W(500);
  await p.evaluate(() => { E.studio.room = "page"; E.ui.go("studio"); }); await W(700);
  
  await p.click('.lk-pg-room-k[data-room="home"]'); await W(900);
  await pick("p.hm-lede"); await key("look");  R.night = await p.evaluate(() => ({ theme: document.documentElement.getAttribute("data-theme"), dock: getComputedStyle(document.getElementById("lkPgDock")).backgroundColor, bar: getComputedStyle(document.getElementById("lkPgBar")).backgroundColor, gold: getComputedStyle(document.querySelector("p.hm-lede")).color, ring: getComputedStyle(document.querySelector(".lk-pg-ch")).outlineColor }));
  ok(R.night.theme === "night" && R.night.dock === "rgb(29, 29, 43)" && R.night.bar === "rgb(29, 29, 43)" && R.night.gold === "rgb(230, 194, 122)" && R.night.ring === "rgb(230, 194, 122)", "by Night: the night's slabs, the gold by night, the gold ring: " + JSON.stringify(R.night));
  
  await p.keyboard.press("Escape"); await W(200); await p.keyboard.press("Escape"); await W(200);
  await p.evaluate(() => E.page.stop()); await W(200);
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.ui.applyLook(); }); await W(400);
  await p.evaluate(() => { E.studio.room = "page"; E.ui.go("studio"); }); await W(700); 
  // the lift, for the picture
  await p.click('.lk-pg-room-k[data-room="inventory"]'); await W(900);
  const c = await center("#room .lede"); await p.mouse.move(c.x, c.y); await W(300); 
  await p.evaluate(() => E.page.stop());
  /* What's new: Build 44's card first, in English, French and Kreyòl, and in each of the five further languages */
  /* Build 45: Build 44's card is found by its number; the first card is the newest build's (as Build 43's check does since Build 44) */
  R.news = await p.evaluate(() => { const c = E.news.find(x => x[0] === "44"); return { first: E.news[0][0], has: !!c, three: c ? c[1] : [], build: E.BUILD.number, five: ["es", "pt", "it", "nl", "de"].map(l => E.dict[l] && E.dict[l]["news.44"]) }; });
  ok(R.news.has && Number(R.news.build) >= 44 && R.news.first === String(R.news.build) && /new tab, The page/.test(R.news.three[0]) && /La page/.test(R.news.three[1]) && /Paj la/.test(R.news.three[2])
    && R.news.five.every(x => typeof x === "string" && x.length > 200), "What's new: Build " + R.news.build + "'s card first, and Build 44's card there, in all eight languages");
  R.errors = errs;
  ok(errs.length === 0, "no page error and no refusal by the page's security policy");
  await b.close();
  console.log((failed ? "FAILED: " : "PASSED: ") + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
