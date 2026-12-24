/* LAKAY | Build 27 test: the sticky notes' papers as the owner asked of all the apps (28 November 2026): "just replace the
   mustard yellow night mode look for Clavis' night mode dressing and just add the new wisteria shades without changing the
   other apps established sticky notes colours". A practice book is opened and a note made; then:
   1. the ⋯ menu offers eleven papers in two rows: Lakay's seven, then Clavis's four (Hydrangea, Orchid, Lilac grey, Wisteria);
      since Build 36, fifteen in three rows, the family's four plain papers (White, Light grey, Dark grey, Black) in a row of their own
   2. each new paper dresses the note in Clavis's own shade by day, with its edge at two thirds of its light, as Lakay's papers
   3. by night each new paper is Clavis's own night, and Citrine is Clavis's champagne taupe (#423833), no longer olive bronze
   4. Lakay's seven keep their day shades, and their nights but Citrine's
   5. the name tip over a new swatch, and the words in English, French and Kreyòl; the guide's notes card names the papers
      (eleven until Build 35, fifteen since Build 36)
   6. no page error
   Run: node tests/t_build27.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const path = require("path");
const PAGE = process.argv[2] || "file://" + path.resolve(__dirname, "..", "app", "Lakay.html");
let failed = 0, passed = 0;
function ok(cond, what) { if (cond) { passed++; console.log("  ok   " + what); } else { failed++; console.log("  FAIL " + what); } }
const wait = (p, ms) => p.waitForTimeout(ms);
const NEW = [["hydrangea", "rgb(223, 224, 246)", "rgb(147, 148, 162)", "rgb(36, 38, 63)", "rgb(21, 22, 34)"],
  ["orchid", "rgb(241, 220, 239)", "rgb(159, 145, 158)", "rgb(56, 33, 58)", "rgb(31, 20, 32)"],
  ["lilac", "rgb(232, 227, 238)", "rgb(153, 150, 157)", "rgb(44, 40, 51)", "rgb(25, 23, 28)"],
  ["wisteria", "rgb(228, 214, 243)", "rgb(150, 141, 160)", "rgb(49, 35, 74)", "rgb(28, 21, 40)"]];
const SEVEN = [["citrine", "rgb(253, 244, 217)", "rgb(66, 56, 51)"], ["aquamarine", "rgb(226, 244, 241)", "rgb(21, 51, 47)"],
  ["rosequartz", "rgb(253, 233, 227)", "rgb(63, 32, 26)"], ["jade", "rgb(235, 243, 220)", "rgb(40, 49, 23)"],
  ["moonstone", "rgb(234, 235, 251)", "rgb(38, 39, 74)"], ["pearl", "rgb(250, 245, 236)", "rgb(51, 46, 38)"], ["larimar", null, "rgb(31, 42, 61)"]];

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); });
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => E.ui.go("home")); await wait(p, 700);
  await p.click("#rail-notes"); await p.waitForSelector(".sn-panel");
  await p.click("#snNew"); await p.waitForSelector(".sticky-note"); await wait(p, 300);
  await p.keyboard.press("Escape"); await wait(p, 200);
  const day = () => p.evaluate(() => { E.util.prefSet("theme", "day"); E.ui.applyLook(); });
  const night = () => p.evaluate(() => { E.util.prefSet("theme", "night"); E.ui.applyLook(); });
  const look = () => p.evaluate(() => { const s = getComputedStyle(document.querySelector(".sticky-note")); return { bg: s.backgroundColor, img: s.backgroundImage, sh: s.boxShadow }; });
  /* Build 30: by night the note's edge eases in for about 170 to 270 ms (measured on Builds 29 and 30), so a reading at a fixed
     200 ms caught it half way at random; the note is read once its look has held still for five frames (two seconds at most) */
  const settled = () => p.evaluate(async () => {
    const one = () => { const s = getComputedStyle(document.querySelector(".sticky-note")); return { bg: s.backgroundColor, img: s.backgroundImage, sh: s.boxShadow }; };
    const t0 = performance.now(); let last = JSON.stringify(one()), still = 0;
    while (still < 5 && performance.now() - t0 < 2000) { await new Promise(z => requestAnimationFrame(z)); const now = JSON.stringify(one()); still = now === last ? still + 1 : 0; last = now; }
    return JSON.parse(last); });

  console.log("1. the papers, in rows: the seven, the four wisteria shades, and since Build 36 the four plain papers");
  await p.click('.sticky-note .sn-iconbtn[aria-label="Menu"]'); await p.waitForSelector(".sn-menu");
  const M = await p.$$eval(".sn-menu .sn-dot", ds => ds.map(d => ({ id: d.getAttribute("data-sn-col"), top: Math.round(d.getBoundingClientRect().top), label: d.getAttribute("aria-label") })));
  ok(M.map(d => d.id).join() === "citrine,larimar,aquamarine,rosequartz,jade,moonstone,pearl,hydrangea,orchid,lilac,wisteria,white,lightgrey,darkgrey,black", "Lakay's seven, then Clavis's four, then the four plain papers (" + M.map(d => d.id).join(", ") + ")");
  const tops = [...new Set(M.map(d => d.top))];
  ok(tops.length === 3 && M.slice(0, 7).every(d => d.top === tops[0]) && M.slice(7, 11).every(d => d.top === tops[1]) && M.slice(11).every(d => d.top === tops[2]), "in three rows: the seven, the four wisteria shades, the four plain papers (" + M.map(d => d.top).join(",") + ")");
  ok(M.slice(7, 11).map(d => d.label).join("|") === "Hydrangea (periwinkle)|Orchid (orchid pink)|Lilac grey|Wisteria", "each new swatch is named for a screen reader (" + M.slice(7, 11).map(d => d.label).join(", ") + ")");

  console.log("5. the name tip over a new swatch");
  await p.hover('.sn-menu .sn-dot[data-sn-col="hydrangea"]'); await wait(p, 350);
  const tip = await p.evaluate(() => { const t = document.getElementById("name-tip"); return t && getComputedStyle(t).display !== "none" ? t.innerText.replace(/\s+/g, " ").trim() : ""; });
  ok(tip === "Hydrangea periwinkle", "resting on Hydrangea shows its name and its colour by day (" + tip + ")");
  await p.click('.sn-menu .sn-dot[data-sn-col="orchid"]'); await wait(p, 300);
  ok(await p.evaluate(() => E.books.notes()[0].color) === "orchid", "a press on a new swatch gives the note that paper");
  await p.keyboard.press("Escape"); await p.mouse.click(700, 300); await wait(p, 200);

  console.log("2 and 3. each new paper, by day and by night");
  for (const [id, dbg, edge, nbg, nedge] of NEW) {
    await day(); await p.evaluate((id) => { const n = E.books.notes()[0]; n.color = id; E.schedae.render(); }, id); await wait(p, 250);
    let L = await look();
    ok(L.bg === dbg && L.sh.indexOf(edge) >= 0, id + " by day: Clavis's shade " + dbg + ", its edge " + edge + " (" + L.bg + ")");
    await night(); L = await settled();
    ok(L.bg === nbg && L.sh.indexOf(nedge) >= 0, id + " by night: Clavis's night " + nbg + ", its edge " + nedge + " (" + L.bg + ")");
  }

  console.log("3 and 4. Lakay's seven: their days, and their nights, Citrine's now champagne taupe");
  for (const [id, dbg, nbg] of SEVEN) {
    await day(); await p.evaluate((id) => { const n = E.books.notes()[0]; n.color = id; E.schedae.render(); }, id); await wait(p, 250);
    let L = await look();
    if (dbg) ok(L.bg === dbg, id + " by day as before (" + L.bg + ")");
    else ok(/rgb\(220, 239, 255\)/.test(L.img), "larimar by day as before, Carpe Diem's light blue");
    await night(); L = await settled();
    ok(L.bg === nbg && (id !== "citrine" || L.sh.indexOf("rgb(36, 32, 29)") >= 0), id + " by night: " + nbg + (id === "citrine" ? ", Clavis's champagne taupe with its edge #24201d" : " as before") + " (" + L.bg + ")");
  }
  await day();

  console.log("5. the words, in English, French and Kreyòl");
  const W = await p.evaluate(() => { const out = {}; const keep = E.lang;
    for (const l of ["en", "fr", "ht"]) { E.setLang(l); out[l] = ["sn.nm.hydrangea", "sn.nm.orchid", "sn.nm.lilac", "sn.nm.wisteria", "sn.night.citrine", "sn.night.wisteria", "guide.notes.b"].map(k => E.t(k)); }
    E.setLang(keep); return out; });
  ok(W.en.slice(0, 6).join("|") === "Hydrangea|Orchid|Lilac grey|Wisteria|champagne taupe|deep wisteria", "English: " + W.en.slice(0, 6).join(", "));
  ok(W.fr.slice(0, 6).join("|") === "Hortensia|Orchidée|Gris lilas|Glycine|champagne taupe|glycine profonde", "French: " + W.fr.slice(0, 6).join(", "));
  ok(W.ht.slice(0, 6).join("|") === "Ortansya|Òkide|Gri lila|Glisin|chanpay tòp|glisin fon", "Kreyòl: " + W.ht.slice(0, 6).join(", "));
  ok(/fifteen papers: seven light pastels, Citrine.*Hydrangea, Orchid, Lilac grey and Wisteria.*Snow Quartz, Grey Agate, Hematite and Onyx/.test(W.en[6]) && /quinze papiers/.test(W.fr[6]) && /kenz papye/.test(W.ht[6]),
    "the guide's notes card names the fifteen papers in each language (Build 36)");
  const html = await p.content();
  ok(html.indexOf("#3b3216") < 0 && html.indexOf("#231d0c") < 0, "the olive bronze's colours (#3b3216, edge #231d0c) are gone from the page; its words are above");

  ok(errors.length === 0, "6. no page error (" + errors.slice(0, 3).join(" | ") + ")");
  console.log((failed ? "FAILED" : "PASSED") + ": " + passed + " passed, " + failed + " failed");
  await browser.close(); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
