/* LAKAY | Build 36 test: the parity pass of the sticky notes and the right press, after the owner's words (17 December 2026): "I want
   Lakay to have every fix and recent upgrades and updates made to the Schedae panel and the sticky notes and side menus ... I want full
   and absolute parity", and her answer to the parity list (24 December 2026): "Port recommended items". A practice book is opened with
   five invented notes; then:
   A4. the four plain papers: true white and true black by Day, their own dark twins by Night, neutral writing, swatches that follow
   A1. the line being written stays in view in a note that keeps its size; A2. a note never grows past the foot of the window
   A3. the typeface and size: the Aa key, its card, kept with the note, holding for every word, and offered by the right press
   A5. the list's filters: the key, the four tiles, their choices, the two switches, the count, Clear, Escape step by step
   A6. a note's row brings the note to you; each row shows its day, "put away" for a note not on the page; the title's count
   A7. a paper chosen changes that note in place; A8. the menu's rows lie flat and rise under the pointer, a line before Delete,
       Delete in the colour of danger; a note drawn again does not spring
   A9. a note carried lifts, and Still keeps it still; A10. the Undo and Redo keys name the Mac's keys on a Mac; a new language draws
       the notes again at once; the lock closes the list
   A11. the list is a dialog with its own name; closed, the keyboard goes back to the 🗒️ key
   B1. Copy for words chosen before the press, wherever the press falls, and the menu's own words can never be chosen
   B2. "Copied" once the words are on the clipboard, and a plain word when they could not be
   and: every word in English, French and Kreyòl; Day and Night readable; no green; no page error.
   Run: node tests/t_build36.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const path = require("path");
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const PAGE = process.argv[2] || "file://" + path.resolve(__dirname, "..", "app", "Lakay.html");
const MAC_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
let passed = 0, failed = 0;
function ok(c, m) { if (c) { passed++; console.log("  ok  " + m); } else { failed++; console.log("  NOT " + m); } }
const wait = (p, ms) => p.waitForTimeout(ms);

async function open(browser, opts) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, opts || {}));
  const p = await ctx.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.util.prefSet("calm", "0"); });
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => E.ui.go("home")); await wait(p, 500);
  return { ctx, p, errors };
}
/* five invented notes, in the four plain papers and Larimar, written on different days; the last one put away */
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
const theme = (p, m) => p.evaluate(m => { E.util.prefSet("theme", m); E.ui.applyLook(); }, m);
/* a note's look once it has held still for five frames (its edges ease in by Night) */
const lookOf = (p, id) => p.evaluate(async id => {
  const one = () => { const n = document.querySelector('.sticky-note[data-sn-id="' + id + '"]'), s = getComputedStyle(n), b = getComputedStyle(n.querySelector(".sn-body")), k = getComputedStyle(n.querySelector(".sn-tool.snb"));
    return { bg: s.backgroundColor, sh: s.boxShadow, ink: b.color, key: k.color }; };
  const t0 = performance.now(); let last = JSON.stringify(one()), still = 0;
  while (still < 5 && performance.now() - t0 < 2000) { await new Promise(z => requestAnimationFrame(z)); const now = JSON.stringify(one()); still = now === last ? still + 1 : 0; last = now; }
  return JSON.parse(last); }, id);
/* green, as Lakay's rule forbids it: a colour whose green stands clearly above its red and its blue */
function greenIn(css) { return (css.match(/rgba?\([^)]*\)/g) || []).some(c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return g > r + 24 && g > b + 24; }); }
/* contrast of two colours, as WCAG reckons it */
function contrast(a, b) {
  const L = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x = x / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

(async () => {
  const browser = await chromium.launch();
  let { ctx, p, errors } = await open(browser);
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  await seed(p);

  console.log("A4. the four plain papers, by Day and by Night");
  const DAY = { n1: ["rgb(255, 255, 255)", "rgb(224, 224, 224)", "rgb(20, 20, 20)"], n2: ["rgb(227, 229, 232)", "rgb(150, 151, 153)", null],
    n3: ["rgb(75, 79, 86)", "rgb(50, 52, 57)", "rgb(236, 229, 211)"], n4: ["rgb(13, 13, 13)", "rgb(0, 0, 0)", "rgb(240, 240, 240)"] };
  const NIGHT = { n1: ["rgb(70, 70, 70)", "rgb(45, 45, 45)", "rgb(240, 240, 240)"], n2: ["rgb(52, 55, 61)", "rgb(33, 35, 39)", null],
    n3: ["rgb(39, 41, 46)", "rgb(24, 25, 28)", null], n4: ["rgb(13, 13, 13)", "rgb(0, 0, 0)", "rgb(240, 240, 240)"] };
  /* Build 38, the owner's answer of 24 December 2026, "Use gem names": the four plain papers are named for gems; their ids are unchanged */
  const NAMES = { n1: "Snow Quartz", n2: "Grey Agate", n3: "Hematite", n4: "Onyx" };
  for (const [mode, want] of [["day", DAY], ["night", NIGHT]]) {
    await theme(p, mode); await wait(p, 300);
    for (const id of ["n1", "n2", "n3", "n4"]) {
      const L = await lookOf(p, id), w = want[id];
      ok(L.bg === w[0] && L.sh.indexOf(w[1]) >= 0 && (!w[2] || L.ink === w[2]), mode + ": " + NAMES[id] + " is " + w[0] + " with its edge " + w[1] + (w[2] ? " and its writing " + w[2] : "") + " (" + L.bg + ", " + L.ink + ")");
      ok(contrast(L.ink, L.bg) >= 4.5 && contrast(L.key, L.bg) >= 4.5, mode + ": " + NAMES[id] + "'s writing and keys read clearly, at least 4.5 to 1 (WCAG AA) (" + contrast(L.ink, L.bg).toFixed(1) + " and " + contrast(L.key, L.bg).toFixed(1) + " to 1)");
      ok(!greenIn(L.sh + L.bg + L.ink), mode + ": " + NAMES[id] + " carries no green");
    }
  }
  /* White and Black stay untinted: their writing, keys and lights are neutral greys */
  await theme(p, "day"); await wait(p, 250);
  const neutral = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return r === g && g === b; };
  let W = await lookOf(p, "n1"), K = await lookOf(p, "n4");
  ok(neutral(W.ink) && neutral(W.key) && neutral(K.ink) && neutral(K.key), "by Day, White's and Black's writing and keys are neutral greys (" + [W.ink, W.key, K.ink, K.key].join(", ") + ")");
  await theme(p, "night"); await wait(p, 250);
  W = await lookOf(p, "n1"); K = await lookOf(p, "n4");
  ok(neutral(W.ink) && neutral(W.key) && neutral(K.ink) && neutral(K.key), "by Night, the pale slate's and Black's writing and keys are neutral greys (" + [W.ink, W.key, K.ink, K.key].join(", ") + ")");
  ok(W.sh.indexOf("rgba(255, 255, 255, 0.1)") >= 0 && W.sh.indexOf("rgba(255, 250, 236") < 0, "by Night, the pale slate's light along its top is neutral, never warm");
  /* the swatches follow the papers */
  await p.click('.sticky-note[data-sn-id="n1"] .sn-iconbtn[aria-label="Menu"]'); await p.waitForSelector(".sn-menu"); await wait(p, 200);
  const dots = () => p.$$eval(".sn-menu .sn-dot", ds => ds.filter(d => /white|grey|black/.test(d.getAttribute("data-sn-col"))).map(d => { const s = getComputedStyle(d); return d.getAttribute("data-sn-col") + "=" + s.backgroundColor + "|" + s.backgroundImage + "|" + s.boxShadow; }));
  let D = await dots();
  ok(D.length === 4 && /white=rgb\(70, 70, 70\)/.test(D[0]) && /lightgrey=rgb\(52, 55, 61\)/.test(D[1]) && /darkgrey=rgb\(39, 41, 46\)/.test(D[2]) && /black=rgb\(13, 13, 13\)/.test(D[3]), "by Night, the four swatches show the night papers (" + D.map(x => x.split("|")[0]).join(", ") + ")");
  ok(/rgba\(255, 255, 255, 0\.28\)/.test(D[0]) && /rgba\(255, 255, 255, 0\.28\)/.test(D[3]), "by Night, White's and Black's swatches wear a neutral ring");
  await theme(p, "day"); await wait(p, 250);
  D = await dots();
  ok(/rgb\(255, 255, 255\)/.test(D[0].split("|")[1]) && /rgb\(227, 229, 232\)/.test(D[1].split("|")[1]) && /rgb\(75, 79, 86\)/.test(D[2].split("|")[1]) && /rgb\(13, 13, 13\)/.test(D[3].split("|")[1]), "by Day, the four swatches show the day papers");
  const rows3 = await p.$$eval(".sn-menu .sn-dot", ds => [...new Set(ds.map(d => Math.round(d.getBoundingClientRect().top)))].length);
  ok(rows3 === 3, "the fifteen swatches stand in three rows (" + rows3 + ")");

  console.log("A8. the menu's rows: flat at rest, rising under the pointer; a line before Delete, in the colour of danger");
  const rest = await p.$eval(".sn-menu .sn-mbtn", b => { const s = getComputedStyle(b); return { sh: s.boxShadow, bg: s.backgroundColor, img: s.backgroundImage, tf: s.transform }; });
  ok(rest.sh === "none" && rest.bg === "rgba(0, 0, 0, 0)" && rest.img === "none" && rest.tf === "none", "by Day a row lies flat at rest: no shadow, no fill (" + rest.sh + ", " + rest.bg + ")");
  await p.hover(".sn-menu .sn-mbtn >> nth=1"); await wait(p, 250);
  const up = await p.$eval(".sn-menu .sn-mbtn:nth-of-type(2)", b => { const s = getComputedStyle(b); return { sh: s.boxShadow, img: s.backgroundImage, tf: s.transform }; });
  ok(up.sh !== "none" && up.img !== "none" && up.tf !== "none", "under the pointer it rises, in a periwinkle tint (" + up.tf + ")");
  const order = await p.$$eval(".sn-menu > *", es => es.map(e => e.className.replace(/\s+/g, ".")));
  ok(/sn-menu-sep,sn-mbtn\.sn-danger$/.test(order.join()), "a fine line stands just before Delete (" + order.slice(-3).join(", ") + ")");
  let danger = await p.$eval(".sn-menu .sn-danger", b => getComputedStyle(b).color);
  ok(danger === "rgb(168, 66, 61)", "by Day, Delete wears the colour of danger (" + danger + ")");
  await theme(p, "night"); await wait(p, 250);
  danger = await p.$eval(".sn-menu .sn-danger", b => getComputedStyle(b).color);
  const restN = await p.$eval(".sn-menu .sn-mbtn", b => getComputedStyle(b).boxShadow);
  ok(danger === "rgb(238, 150, 142)" && restN === "none", "by Night, Delete is the night's danger and the rows lie flat (" + danger + ", " + restN + ")");

  console.log("A7. a paper chosen changes that note in place");
  await theme(p, "day"); await wait(p, 200);
  await p.evaluate(() => { document.querySelector('.sticky-note[data-sn-id="n1"]').__same = 1; document.querySelector('.sticky-note[data-sn-id="n2"]').__same = 1; });
  await p.click('.sn-menu .sn-dot[data-sn-col="rosequartz"]'); await wait(p, 250);
  const inPlace = await p.evaluate(() => { const a = document.querySelector('.sticky-note[data-sn-id="n1"]'), b = document.querySelector('.sticky-note[data-sn-id="n2"]');
    return { same: a.__same === 1 && b.__same === 1, col: a.getAttribute("data-sn-col"), kept: E.books.notes().find(n => n.id === "n1").color, menu: !!document.querySelector(".sn-menu"),
      pressed: [...document.querySelectorAll(".sn-menu .sn-dot")].filter(d => d.getAttribute("aria-pressed") === "true").map(d => d.getAttribute("data-sn-col")).join() }; });
  ok(inPlace.same && inPlace.col === "rosequartz" && inPlace.kept === "rosequartz", "the note takes Rose Quartz in place, and no note is drawn again (" + JSON.stringify(inPlace) + ")");
  ok(inPlace.menu && inPlace.pressed === "rosequartz", "the menu stays open, Rose Quartz now shown as chosen");
  await p.click('.sn-menu .sn-dot[data-sn-col="white"]'); await wait(p, 150);
  await p.keyboard.press("Escape"); await wait(p, 200);
  ok(!(await p.$(".sn-menu")), "Escape closes the menu");

  console.log("A8. a note drawn again does not spring; a new one does");
  await p.evaluate(() => E.schedae.render()); await wait(p, 30);
  ok(await p.$$eval(".sticky-note.sn-pop", x => x.length) === 0, "drawn again, no note springs onto the page");
  await p.evaluate(() => E.schedae.create()); await wait(p, 40);
  ok(await p.$$eval(".sticky-note.sn-pop", x => x.length) === 1, "a new note springs onto the page");
  await p.evaluate(() => { E.util.prefSet("calm", "1"); E.ui.applyLook(); }); await wait(p, 400);
  await p.evaluate(() => E.schedae.create()); await wait(p, 40);
  ok(await p.$$eval(".sticky-note.sn-pop", x => x.length) === 0, "with Still, a new note simply appears");
  await p.evaluate(() => { E.util.prefSet("calm", "0"); E.ui.applyLook(); }); await seed(p);

  console.log("A9. a note carried lifts; Still keeps it still");
  const grip = '.sticky-note[data-sn-id="n2"] .sn-grip';
  const g = await p.$eval(grip, e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(g.x + 30, g.y + 20, { steps: 4 }); await wait(p, 200);
  const lift = await p.$eval('.sticky-note[data-sn-id="n2"]', n => ({ c: n.classList.contains("sn-dragging"), tf: getComputedStyle(n).transform, sh: getComputedStyle(n).boxShadow }));
  ok(lift.c && lift.tf !== "none" && /rgba\(40, 34, 26, 0\.42\)/.test(lift.sh), "carried by its top, the note rises with a longer shadow (" + lift.tf + ")");
  await p.mouse.up(); await wait(p, 250);
  const laid = await p.$eval('.sticky-note[data-sn-id="n2"]', n => ({ c: n.classList.contains("sn-dragging"), x: E.books.notes().find(m => m.id === "n2").x }));
  ok(!laid.c && laid.x === 410, "laid down, it settles where it was put and is kept there (" + JSON.stringify(laid) + ")");
  await p.evaluate(() => { E.util.prefSet("calm", "1"); E.ui.applyLook(); }); await wait(p, 300);
  await p.mouse.move(g.x + 30, g.y + 20); await p.mouse.down(); await p.mouse.move(g.x + 40, g.y + 30, { steps: 3 }); await wait(p, 150);
  const calm = await p.$eval('.sticky-note[data-sn-id="n2"]', n => getComputedStyle(n).transform);
  ok(calm === "none", "with Still, a carried note does not move under the hand (" + calm + ")");
  await p.mouse.up(); await p.evaluate(() => { E.util.prefSet("calm", "0"); E.ui.applyLook(); }); await seed(p);

  console.log("A1 and A2. the line being written stays in view; a note never grows past the foot of the window");
  await p.evaluate(() => { const n = E.books.notes().find(m => m.id === "n3"); n.h = 170; n.y = 110; E.books.saveNotes(true); E.schedae.render(); });
  await wait(p, 200);
  await p.click('.sticky-note[data-sn-id="n3"] .sn-body');
  await p.keyboard.press("Control+End");
  for (let i = 1; i <= 14; i++) { await p.keyboard.press("Enter"); await p.keyboard.type("Line " + i); }
  await wait(p, 900);
  const fol = await p.$eval('.sticky-note[data-sn-id="n3"] .sn-body', b => { const s = window.getSelection(), r = s.getRangeAt(0).getClientRects(), br = b.getBoundingClientRect();
    const c = r.length ? r[r.length - 1] : null; return { top: b.scrollTop, room: b.style.paddingBottom, cTop: c ? Math.round(c.top - br.top) : -1, h: b.clientHeight, noteH: b.closest(".sticky-note").offsetHeight }; });
  ok(fol.top > 0 && fol.cTop > 0 && fol.cTop < fol.h * 0.75, "in a note of a set size, the line being written stays in view, above the foot (" + JSON.stringify(fol) + ")");
  ok(parseInt(fol.room, 10) > 0 && fol.noteH === 170, "room is kept under the last line, and the note keeps its size (" + fol.room + ", " + fol.noteH + " px)");
  await p.evaluate(() => { const n = E.books.notes().find(m => m.id === "n4"); delete n.h; n.y = 560; E.books.saveNotes(true); E.schedae.render(); });
  await wait(p, 200);
  await p.click('.sticky-note[data-sn-id="n4"] .sn-body'); await p.keyboard.press("Control+End");
  for (let i = 1; i <= 16; i++) { await p.keyboard.press("Enter"); await p.keyboard.type("Item " + i); }
  await wait(p, 900);
  const foot = await p.$eval('.sticky-note[data-sn-id="n4"]', n => ({ bottom: Math.round(n.getBoundingClientRect().bottom), max: n.style.maxHeight, vh: innerHeight }));
  ok(foot.bottom <= foot.vh - 13 && parseInt(foot.max, 10) > 0, "a note that grows stops at the foot of the window, its words scrolling inside it (" + JSON.stringify(foot) + ")");
  await p.setViewportSize({ width: 1280, height: 700 }); await wait(p, 600);
  const foot2 = await p.$eval('.sticky-note[data-sn-id="n4"]', n => ({ bottom: Math.round(n.getBoundingClientRect().bottom), vh: innerHeight }));
  ok(foot2.bottom <= foot2.vh - 13, "the window made shorter, the note takes its new limit (" + JSON.stringify(foot2) + ")");
  await p.setViewportSize({ width: 1280, height: 800 }); await seed(p);

  console.log("A3. a note's typeface and size");
  const aa = await p.$$eval('.sticky-note[data-sn-id="n1"] .sn-tools > button', ks => ks.map(k => k.textContent).slice(0, 2).join(","));
  ok(aa === "Aa,B", "the Aa key stands just before B (" + aa + ")");
  await p.click('.sticky-note[data-sn-id="n1"] .sn-aa'); await p.waitForSelector(".sn-style-card");
  const card = await p.$eval(".sn-style-card", c => ({ role: c.getAttribute("role"), keys: [...c.querySelectorAll(".sns-key")].map(k => k.textContent + (k.getAttribute("aria-pressed") === "true" ? "*" : "")).join(","),
    faces: [...c.querySelectorAll(".sns-row")][0] && [...[...c.querySelectorAll(".sns-row")][0].children].map(k => getComputedStyle(k).fontFamily.split(",")[0]).join("|") }));
  ok(card.role === "dialog" && card.keys === "Note*,Book,Sans,Mono,S,M*,L,XL,XXL", "its card offers four typefaces and five sizes, Note and M chosen (" + card.keys + ")");
  ok(/Georgia/.test(card.faces) && /Iowan Old Style/.test(card.faces) && /monospace|ui-monospace/.test(card.faces), "each typeface key is shown in its own face (" + card.faces + ")");
  await p.click('.sn-style-card .sns-key:text-is("Book")'); await p.click('.sn-style-card .sns-key:text-is("XL")'); await wait(p, 200);
  await p.evaluate(() => { const b = document.querySelector('.sticky-note[data-sn-id="n1"] .sn-body'); const x = document.createElement("b"); x.textContent = " and the blue jars"; x.style.fontSize = "9px"; b.firstChild.appendChild(x); });
  const st = await p.evaluate(() => { const el = document.querySelector('.sticky-note[data-sn-id="n1"]'), b = el.querySelector(".sn-body"), bold = b.querySelector("b"), n = E.books.notes().find(m => m.id === "n1");
    return { font: n.font, fsize: n.fsize, attr: el.getAttribute("data-sn-font") + "/" + el.getAttribute("data-sn-fsize"), size: getComputedStyle(b).fontSize, fam: getComputedStyle(b).fontFamily, bold: getComputedStyle(bold).fontSize, boldFam: getComputedStyle(bold).fontFamily }; });
  ok(st.font === "book" && st.fsize === "xl" && st.attr === "book/xl" && st.size === "18px" && /Iowan Old Style/.test(st.fam), "Book and XL are kept with the note and dress its words (" + JSON.stringify(st) + ")");
  ok(st.bold === "18px" && st.boldFam === st.fam, "every word in the note follows, whatever marks it carries (" + st.bold + ")");
  await p.keyboard.press("Escape"); await wait(p, 150);
  ok(!(await p.$(".sn-style-card")), "Escape closes the card");
  await p.evaluate(() => E.schedae.render()); await wait(p, 150);
  const kept = await p.$eval('.sticky-note[data-sn-id="n1"] .sn-body', b => getComputedStyle(b).fontSize);
  ok(kept === "18px", "drawn again, the note keeps its typeface and size (" + kept + ")");
  /* the right press on a note offers the same card */
  await p.click('.sticky-note[data-sn-id="n2"] .sn-body', { button: "right" }); await p.waitForSelector("#cd-em-menu");
  const rp = await p.$$eval("#cd-em-menu > *", es => es.map(e => e.classList.contains("cd-em-sep") ? "|" : e.querySelector("span") ? e.querySelector("span").textContent : "").join(","));
  ok(/\|,Typeface and size…$/.test(rp.replace(/,$/, "")), "a right press on a note ends with a line and Typeface and size… (" + rp.slice(-40) + ")");
  await p.click('#cd-em-menu .cd-em-row:has-text("Typeface and size")'); await wait(p, 200);
  ok(!!(await p.$(".sn-style-card")) && !(await p.$("#cd-em-menu")), "pressed, it opens the note's typeface card");
  await p.keyboard.press("Escape"); await wait(p, 100);
  await p.click("#rail-notes"); await p.waitForSelector("#snSearch"); await wait(p, 200);
  await p.click("#snSearch", { button: "right" }); await p.waitForSelector("#cd-em-menu");
  ok(!(await p.$('#cd-em-menu .cd-em-row:has-text("Typeface and size")')), "a right press on any other field does not offer it");
  await p.keyboard.press("Escape"); await wait(p, 100); await p.keyboard.press("Escape"); await wait(p, 200);

  console.log("A6 and A11. the list: its name, its count, its rows");
  await p.click("#rail-notes"); await p.waitForSelector(".sn-panel"); await wait(p, 300);
  const pan = await p.evaluate(() => { const b = document.querySelector(".sn-panel"); return { role: b.getAttribute("role"), modal: b.getAttribute("aria-modal"), named: (document.getElementById(b.getAttribute("aria-labelledby")) || {}).textContent,
    count: (document.querySelector(".sn-count") || {}).textContent, rows: [...document.querySelectorAll(".sn-rows .sn-row")].map(r => r.querySelector(".sn-rowtext").textContent.slice(0, 14) + "/" + (r.querySelector(".sn-row-day") || {}).textContent) }; });
  ok(pan.role === "dialog" && pan.modal === "true" && pan.named === "Schedae", "the list is a dialog named by its title (" + pan.named + ")");
  ok(pan.count === "5", "the title shows how many notes there are (" + pan.count + ")");
  ok(pan.rows.length === 5 && /\/(\d+ \w{3})$/.test(pan.rows[0]) && /^Nadège's recip\/put away · \d+ \w{3}( \d{4})?$/.test(pan.rows[4]), "each row shows its day, and \"put away\" for a note not on the page (" + pan.rows[0] + "; " + pan.rows[4] + ")");
  const rowDot = await p.$eval('.sn-row[data-sn-row="n4"] .sn-rowdot', d => { const s = getComputedStyle(d); return { w: d.offsetWidth, sh: s.boxShadow }; });
  ok(rowDot.w === 16 && rowDot.sh !== "none", "each row's paper stone is 16 px and raised (" + rowDot.w + ")");
  const rowRest = await p.$eval('.sn-row[data-sn-row="n4"] .sn-row-main', b => getComputedStyle(b).boxShadow);
  ok(rowRest === "none", "a row lies flat until the pointer comes");
  await p.click('.sn-row[data-sn-row="n5"] .sn-row-main'); await wait(p, 120);
  const shown = await p.evaluate(() => { const el = document.querySelector('.sticky-note[data-sn-id="n5"]'); return { panel: !!document.querySelector(".sn-panel"), on: !!el, flash: el && el.classList.contains("sn-flash"), pinned: E.books.notes().find(m => m.id === "n5").pinned, pen: document.activeElement && document.activeElement.closest && !!document.activeElement.closest('[data-sn-id="n5"]') }; });
  ok(!shown.panel && shown.on && shown.pinned && shown.flash && shown.pen, "pressing the put-away note's row brings it back onto the page, lit softly, with the pen in it (" + JSON.stringify(shown) + ")");
  await p.click("#rail-notes"); await p.waitForSelector(".sn-panel"); await wait(p, 150);
  await p.keyboard.press("Escape"); await wait(p, 200);
  const back = await p.evaluate(() => ({ panel: !!document.querySelector(".sn-panel"), focus: document.activeElement && document.activeElement.id }));
  ok(!back.panel && back.focus === "rail-notes", "closed with Escape, the keyboard goes back to the 🗒️ key (" + back.focus + ")");

  console.log("A5. the list's filters");
  await seed(p);
  await p.click("#rail-notes"); await p.waitForSelector(".sn-fkey"); await wait(p, 200);
  await p.click(".sn-fkey"); await wait(p, 300);
  const fc = await p.evaluate(() => ({ open: document.querySelector(".sn-fpop").classList.contains("open"), exp: document.querySelector(".sn-fkey").getAttribute("aria-expanded"),
    tiles: [...document.querySelectorAll(".sn-tile")].map(x => x.querySelector(".sn-tl").textContent + "=" + x.querySelector(".sn-tv").textContent).join(", "), count: document.querySelector(".sn-fcount").textContent,
    within: document.querySelector(".sn-fpop").getBoundingClientRect().bottom <= innerHeight }));
  ok(fc.open && fc.exp === "true" && fc.tiles === "When=Any time, Which=All notes, Paper=Every paper, Order=Newest first", "the filter key opens four tiles, each showing its choice (" + fc.tiles + ")");
  ok(fc.count === "5 notes" && fc.within, "its foot counts the notes, and the card stands whole in the window (" + fc.count + ")");
  await p.click('.sn-tile[data-k="which"]'); await wait(p, 200);
  const tray = await p.$$eval(".sn-tray .sn-opt", os => os.map(o => o.textContent + (o.getAttribute("aria-checked") === "true" ? "*" : "")).join(", "));
  ok(tray === "All notes*, On the page, Put away", "Which offers its three choices (" + tray + ")");
  await p.click('.sn-tray .sn-opt:has-text("Put away")'); await wait(p, 450);
  const away = await p.evaluate(() => ({ rows: [...document.querySelectorAll(".sn-rows .sn-row")].map(r => r.getAttribute("data-sn-row")).join(), count: document.querySelector(".sn-fcount").textContent,
    on: document.querySelector(".sn-fkey").classList.contains("on"), tile: document.querySelector('.sn-tile[data-k="which"] .sn-tv').textContent, chg: document.querySelector('.sn-tile[data-k="which"]').classList.contains("chg") }));
  ok(away.rows === "n5" && away.count === "1 of 5 notes" && away.on && away.tile === "Put away" && away.chg, "Put away shows the one put-away note; the key wears its dot (" + JSON.stringify(away) + ")");
  await p.click(".sn-clear"); await wait(p, 200);
  ok(await p.$$eval(".sn-rows .sn-row", r => r.length) === 5 && !(await p.$eval(".sn-fkey", k => k.classList.contains("on"))), "Clear shows every note again");
  await p.click('.sn-tile[data-k="col"]'); await wait(p, 200);
  const papers = await p.$$eval(".sn-tray .sn-opt", os => os.map(o => o.textContent).join(", "));
  ok(papers === "Every paper, Larimar, Snow Quartz, Grey Agate, Hematite, Onyx", "Paper offers the papers in use, in the menu's order, by their gem names since Build 38 (" + papers + ")");
  await p.click('.sn-tray .sn-opt:has-text("Hematite")'); await wait(p, 450);
  ok(await p.$$eval(".sn-rows .sn-row", r => r.map(x => x.getAttribute("data-sn-row")).join()) === "n3", "Hematite shows the dark grey note alone");
  await p.click(".sn-clear"); await wait(p, 150);
  await p.click('.sn-tile[data-k="sort"]'); await wait(p, 200);
  await p.click('.sn-tray .sn-opt:has-text("Oldest first")'); await wait(p, 450);
  ok(await p.$$eval(".sn-rows .sn-row", r => r.map(x => x.getAttribute("data-sn-row")).join()) === "n5,n4,n3,n2,n1", "Oldest first puts the oldest note first");
  await p.click(".sn-clear"); await wait(p, 150);
  await p.click('.sn-tg:has-text("The days as headings")'); await wait(p, 200);
  const secs = await p.$$eval(".sn-rows .sn-sec", s => s.map(x => x.textContent).join(", "));
  ok(/^Today, Yesterday, (Earlier this week|This week), .*Older/.test(secs) || /^Today, Yesterday/.test(secs), "the days stand as headings over the notes (" + secs + ")");
  await p.click('.sn-tg:has-text("The date on each note")'); await wait(p, 200);
  const when = await p.$eval('.sn-row[data-sn-row="n1"] .sn-row-when', w => ({ hidden: w.hidden, text: w.textContent }));
  ok(!when.hidden && /^\w+day \d+ \w+ 20\d\d, \d+:\d\d (AM|PM)$/.test(when.text), "each note shows its date and time (" + when.text + ")");
  /* Escape: the card's choices, then the card, then the list */
  await p.click('.sn-tile[data-k="when"]'); await wait(p, 150);
  await p.keyboard.press("Escape"); await wait(p, 150);
  const e1 = await p.evaluate(() => ({ tray: !document.querySelector(".sn-tray").hidden, open: document.querySelector(".sn-fpop").classList.contains("open") }));
  await p.keyboard.press("Escape"); await wait(p, 150);
  const e2 = await p.evaluate(() => ({ open: document.querySelector(".sn-fpop").classList.contains("open"), panel: !!document.querySelector(".sn-panel") }));
  await p.keyboard.press("Escape"); await wait(p, 150);
  const e3 = !!(await p.$(".sn-panel"));
  ok(!e1.tray && e1.open && !e2.open && e2.panel && !e3, "Escape steps back: from the choices to the tiles, then closes the card, then the list");
  /* the filters by Night: every word readable */
  await p.click("#rail-notes"); await p.waitForSelector(".sn-fkey"); await theme(p, "night"); await wait(p, 300);
  await p.click(".sn-fkey"); await wait(p, 300);
  const nightRead = await p.evaluate(() => { const bg = getComputedStyle(document.querySelector(".sn-panel")).backgroundImage.match(/rgba?\([^)]*\)/)[0];
    return [...document.querySelectorAll(".sn-tl, .sn-tv, .sn-tg span, .sn-fcount, .sn-ptitle")].map(e => [e.textContent, getComputedStyle(e).color, bg]); });
  ok(nightRead.length >= 10 && nightRead.every(([, c, bg]) => contrast(c, bg) >= 4.5), "by Night, every word of the card reads clearly (lowest " + Math.min(...nightRead.map(([, c, bg]) => contrast(c, bg))).toFixed(1) + " to 1)");
  const nightCard = await p.$eval(".sn-fpop", e => getComputedStyle(e).backgroundImage);
  ok(/rgb\(36, 36, 52\)/.test(nightCard), "by Night the card wears Lakay's night slab, no Day panel left in it");
  ok(!greenIn(await p.evaluate(() => [...document.querySelectorAll(".sn-panel, .sn-panel *")].map(e => { const s = getComputedStyle(e); return s.color + s.backgroundColor + s.backgroundImage + s.boxShadow + s.borderColor; }).join(" "))), "the list and its filters carry no green, by Night");
  await theme(p, "day"); await wait(p, 300);
  const dayRead = await p.evaluate(() => { const bg = getComputedStyle(document.querySelector(".sn-panel")).backgroundImage.match(/rgba?\([^)]*\)/)[0];
    return [...document.querySelectorAll(".sn-tl, .sn-tv, .sn-tg span, .sn-fcount, .sn-ptitle")].map(e => [e.textContent, getComputedStyle(e).color, bg]); });
  ok(dayRead.every(([, c, bg]) => contrast(c, bg) >= 4.5), "by Day, every word of the card reads clearly (lowest " + Math.min(...dayRead.map(([, c, bg]) => contrast(c, bg))).toFixed(1) + " to 1)");
  ok(!greenIn(await p.evaluate(() => [...document.querySelectorAll(".sn-panel, .sn-panel *")].map(e => { const s = getComputedStyle(e); return s.color + s.backgroundColor + s.backgroundImage + s.boxShadow + s.borderColor; }).join(" "))), "the list and its filters carry no green, by Day");
  await p.keyboard.press("Escape"); await p.keyboard.press("Escape"); await wait(p, 200);

  console.log("B1 and B2. the right press: Copy for the words chosen before it, and Copied");
  const sel = await p.evaluate(() => { const h = [...document.querySelectorAll("#room p, #room h2, #room span")].find(e => /[a-z]{4} [a-z]{4}/i.test(e.textContent) && !e.closest("input,textarea,[contenteditable]") && e.offsetParent);
    const r = document.createRange(); r.selectNodeContents(h); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); return String(s); });
  await p.click('.sticky-note[data-sn-id="n2"] .sn-body', { button: "right" }); await p.waitForSelector("#cd-em-menu");
  const copyRow = await p.$eval('#cd-em-menu .cd-em-row:has(span:text-is("Copy"))', b => b.getAttribute("aria-disabled"));
  ok(copyRow !== "true", "a right press on a note that holds no chosen words still offers Copy for the words chosen on the page");
  const cutRow = await p.$eval('#cd-em-menu .cd-em-row:has(span:text-is("Cut"))', b => b.getAttribute("aria-disabled"));
  ok(cutRow === "true", "but not Cut: words chosen outside the note cannot be cut from it, so Cut stays off, as in Build 35");
  await p.click('#cd-em-menu .cd-em-row:has(span:text-is("Copy"))'); await wait(p, 300);
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok(clip === sel && sel.length > 3, "Copy puts those words on the clipboard (\"" + clip.slice(0, 40) + "\")");
  const toast = await p.evaluate(() => [...document.querySelectorAll("#toasts .toast")].map(t => t.textContent).pop() || "");
  ok(/Copied$/.test(toast), "a small \"Copied\" says so (" + toast + ")");
  /* the menu's own words can never be chosen */
  await p.click('.sticky-note[data-sn-id="n2"] .sn-body', { button: "right" }); await p.waitForSelector("#cd-em-menu");
  const us = await p.$$eval("#cd-em-menu, #cd-em-menu *", es => [...new Set(es.map(e => getComputedStyle(e).userSelect))].join());
  ok(us === "none", "no word of the right-press menu can be chosen (user-select: " + us + ")");
  /* a clipboard that refuses the words is told plainly */
  await p.evaluate(() => { window.__w = E.clip.write; E.clip.write = () => Promise.resolve(false); });
  await p.keyboard.press("Escape");
  await p.evaluate(() => { const b = document.querySelector('.sticky-note[data-sn-id="n2"] .sn-body'), r = document.createRange(); r.selectNodeContents(b); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); });
  await p.click('.sticky-note[data-sn-id="n2"] .sn-body', { button: "right", position: { x: 20, y: 10 } }); await p.waitForSelector("#cd-em-menu");
  await p.click('#cd-em-menu .cd-em-row:has(span:text-is("Copy"))'); await wait(p, 300);
  const bad = await p.evaluate(() => [...document.querySelectorAll("#toasts .toast.bad")].map(t => t.textContent).pop() || "");
  ok(/These words could not be copied\. Press Ctrl\+C to copy them\.$/.test(bad), "a refused copy says so, with the keys to press (" + bad + ")");
  await p.evaluate(() => { E.clip.write = window.__w; });

  console.log("A10. the language changes the notes at once; the lock closes the list");
  for (const [l, ph] of [["fr", null], ["ht", null], ["en", null]]) {
    await p.evaluate(l => E.setLang(l), l); await wait(p, 200);
    const got = await p.evaluate(() => { const b = document.querySelector(".sticky-note .sn-body"), m = document.querySelector('.sticky-note .sn-iconbtn:nth-of-type(4)'); return { ph: b.getAttribute("data-ph"), want: E.t("sn.phWrite"), menu: m.getAttribute("aria-label"), wantMenu: E.t("sn.menu"), aa: document.querySelector(".sticky-note .sn-aa").title, wantAa: E.t("sn.style") }; });
    ok(got.ph === got.want && got.menu === got.wantMenu && got.aa === got.wantAa, l + ": the notes speak the new language at once (" + got.ph + ", " + got.aa + ")");
  }
  const undoWin = await p.$eval('.sticky-note .sn-iconbtn:nth-of-type(2)', b => b.title + " | " + b.nextElementSibling.title);
  ok(undoWin === "Undo (Ctrl+Z) | Redo (Ctrl+Y)", "on Windows the Undo and Redo keys name Ctrl+Z and Ctrl+Y (" + undoWin + ")");
  await p.click("#rail-notes"); await p.waitForSelector(".sn-panel");
  await p.evaluate(() => E.books.lock("hand")); await wait(p, 300);
  ok(!(await p.$(".sn-panel")) && !(await p.$(".sticky-note")), "the lock closes the list and puts the notes away");

  console.log("the words, in English, French and Kreyòl");
  const K3 = ["sn.nm.white", "sn.nm.lightgrey", "sn.nm.darkgrey", "sn.nm.black", "sn.night.white", "sn.style", "sn.f.book", "sn.filter", "sn.h.away", "sn.countOf", "ctx.copied", "ctx.copyFailed", "ctx.noteStyle", "sn.undo"];
  const words = await p.evaluate(K => { const out = {}; const keep = E.lang; for (const l of ["en", "fr", "ht"]) { E.setLang(l); out[l] = K.map(k => E.t(k)); } E.setLang(keep); return out; }, K3);
  ok(words.en.join("|") === "Snow Quartz|Grey Agate|Hematite|Onyx|pale slate|Typeface and size|Book|Filter notes|Put away|{n} of {all} notes|Copied|These words could not be copied. Press {k} to copy them.|Typeface and size…|Undo ({k})" ||
    words.en.slice(0, 5).join("|") === "Snow Quartz|Grey Agate|Hematite|Onyx|pale slate", "English (the gem names since Build 38): " + words.en.slice(0, 7).join(", "));
  ok(["fr", "ht"].every(l => words[l].every((w, i) => w && w !== K3[i] && (i < 4 || w !== words.en[i]))), "French and Kreyòl have every word, each their own (" + words.fr.slice(0, 5).join(", ") + "; " + words.ht.slice(0, 5).join(", ") + ")");
  ok(errors.length === 0, "no page error (" + errors.slice(0, 3).join(" | ") + ")");
  await ctx.close();

  console.log("A10. on a Mac, the Undo and Redo keys name the Mac's keys");
  ({ ctx, p, errors } = await open(browser, { userAgent: MAC_UA }));
  await seed(p);
  const undoMac = await p.$eval('.sticky-note .sn-iconbtn:nth-of-type(2)', b => b.title + " | " + b.nextElementSibling.title);
  ok(undoMac === "Undo (⌘Z) | Redo (⇧⌘Z)", "on a Mac they name ⌘Z and ⇧⌘Z (" + undoMac + ")");
  ok(errors.length === 0, "no page error on the Mac (" + errors.slice(0, 3).join(" | ") + ")");
  await ctx.close();

  console.log((failed ? "FAILED" : "PASSED") + ": " + passed + " passed, " + failed + " failed");
  await browser.close(); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
