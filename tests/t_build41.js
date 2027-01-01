/* LAKAY | Build 41 test: the owner's answer of 25 December 2026, "All of D2 to D7", to the parity list's whole features: D2, the
   last of them to be made, eight languages. Spanish, Portuguese (Brazil), Italian, Dutch and German beside English, French and
   Kreyòl, as Ingenium speaks them.
   1. The words, in their files: each of the five has every line of Lakay's table (src/lang/<code>.json), with the same blanks as
      the English, and What's new's cards from Build 26 to Build 41 (news.<build>); src/lang/source.json holds, for each line and
      each card, the English it was translated from, and that English is still today's: a line whose English has changed since is
      found here, so that its translations are read again. No dashes in any of them. build.json offers the eight.
   2. The page: the eight, in order; the first time, the device's own language when Lakay has it (German, Brazilian Portuguese,
      Mexican Spanish), and English when not (Japanese); a language chosen is kept, and the page says which (lang="pt-BR" for
      Portuguese). Every room, the top bar, the side menu and the side keys speak it, with no English left where the language
      has its own words (the licence's full text stays English, as ever, beside its plain words in each language), and no word
      asked for that the table lacks.
   3. The list from the flag: eight rows, each language named in its own words and, but for the language in use, in the
      language of the moment; the arrows, Home, End and letters; from the top bar, the welcome door, Settings and Before you begin;
      wholly in the window and with no scroll bar on a desktop and on a phone, its words readable by Day and by Night, and no green
      in it but in the flags of Brazil and Italy, which are drawn as they are.
   4. Dates and months as each language writes them, the hours as a 24 hour clock, and Read aloud asks the device for a voice in
      the language chosen.
   5. The terms, the privacy notice and the licence's plain words in every language, each with the line that the English applies;
      the agreement still made on the English version (Version 4, unchanged), so no device must agree again; TERMS.txt and
      PRIVACY.txt name the seven other languages.
   6. What's new in each of the five: sixteen cards, Build 41's first, each card's headline the first sentence of its own text.
   7. Fit: no key, tab, heading or shift card is cut in any of the five where English is whole, on a desktop window, a tablet and
      a phone; the shift cards' times and lateness wrap, so none is cut in any of the eight.
   8. The iPhone, iPad and Fire apps: every word of their own keys in eight languages, and the page's language taken for all eight.
   9. The page's policy is Build 40's, word for word (no address added, nothing that runs words as code).
   and: no page error.
   Run: node tests/t_build41.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const fs = require("fs"), path = require("path");
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const ROOT = path.resolve(__dirname, "..");
const PAGE = process.argv[2] || "file://" + path.resolve(ROOT, "app", "Lakay.html");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let passed = 0, failed = 0;
function ok(c, m) { if (c) { passed++; console.log("  ok  " + m); } else { failed++; console.log("  NOT " + m); } }
const wait = (p, ms) => p.waitForTimeout(ms);
/* green, as Lakay's rule forbids it: a colour whose green stands clearly above its red and its blue */
function greenIn(css) { return (css.match(/rgba?\([^)]*\)/g) || []).some(c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return g > r + 24 && g > b + 24; }); }
const looks = (p, sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => { const s = getComputedStyle(e); return s.color + s.backgroundColor + s.backgroundImage + s.boxShadow + s.borderColor + (e instanceof SVGElement ? (s.fill || "") + (s.stroke || "") : ""); }).join(" "), sel);
const theme = (p, m) => p.evaluate(m => { E.util.prefSet("theme", m); E.ui.applyLook(); }, m);
function contrast(a, b) {
  const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05);
}
const NEW = ["es", "pt", "it", "nl", "de"], ALL = ["en", "fr", "ht"].concat(NEW);
const blanks = s => (String(s).match(/\{(\w+)\}/g) || []).sort().join();
const DASH = /[\u2012\u2013\u2014\u2015]| - /;
const kept = [];
function keep(x) { kept.push(x); return x; }

/* the stand-in for the device's voices: what Read aloud asks for */
const VOICES = `
window.__spoken = [];
try {
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speak: function (u) { window.__spoken.push(u.lang); }, cancel: function () { } } });
  window.SpeechSynthesisUtterance = function (text) { this.text = text; this.lang = ""; };
} catch (e) { }`;

async function open(browser, o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.view || { width: 1280, height: 800 }, locale: o.locale || "en-US", hasTouch: !!o.touch, isMobile: !!o.touch });
  await ctx.addInitScript({ content: VOICES });
  const p = await ctx.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  if (o.door) return { ctx, p, errors };
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.util.prefSet("calm", "0"); E.setLang("en"); });
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => E.ui.go("home")); await wait(p, 300);
  return { ctx, p, errors };
}
/* the language list as it stands */
const list = p => p.evaluate(() => {
  const pop = document.getElementById("lkLangPop"); if (!pop) return null;
  const grid = pop.querySelector(".lk-lp-grid"), r = pop.getBoundingClientRect();
  return { hidden: pop.hidden || getComputedStyle(pop).display === "none" || getComputedStyle(pop).visibility === "hidden",
    rows: [...pop.querySelectorAll(".lk-lp-row")].map(b => ({ lang: b.getAttribute("data-lang"), xl: b.getAttribute("lang"), role: b.getAttribute("role"),
      n: b.querySelector(".lk-lp-n").textContent, e: b.querySelector(".lk-lp-e").textContent, sel: b.getAttribute("aria-selected"), flag: !!b.querySelector(".flag svg") })),
    focus: document.activeElement && document.activeElement.getAttribute("data-lang"),
    say: (pop.querySelector(".lk-lp-say, p") || {}).textContent || "",
    box: { x: r.x, y: r.y, w: r.width, h: r.height },
    /* every row seen whole: inside the list's own edges and on the screen (the list never shows a scroll bar) */
    seen: [...pop.querySelectorAll(".lk-lp-row")].every(b => { const q = b.getBoundingClientRect(); return q.top >= r.top - 1 && q.bottom <= r.bottom + 1 && q.top >= 0 && q.bottom <= innerHeight; }),
    scrolls: [pop, grid].concat([...pop.querySelectorAll("*")]).some(e => e && (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY) || e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX))) };
});
const shut = async p => { for (let i = 0; i < 20; i++) { const L = await list(p); if (!L || L.hidden) return true; await wait(p, 60); } return false; };

/* the English still on screen in a language that has its own words for it: whole texts only, seen ones only; the licence's own
   full text is English by design, and the practice store's names (its owner and its sales tax) are data, written in English when
   the practice store was made */
const englishLeft = (p, l) => p.evaluate(l => {
  const D = E.dict, en = D.en, mine = D[l], byEn = {}, data = new Set();
  Object.keys(en).forEach(k => { if (/^practice\./.test(k)) data.add(en[k]); else (byEn[en[k]] = byEn[en[k]] || []).push(k); });
  const own = new Set(Object.values(mine)), out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = walk.nextNode())) {
    const s = n.nodeValue.trim(); if (s.length < 3 || own.has(s) || data.has(s)) continue;
    const el = n.parentElement; if (!el || el.closest("[hidden], .lic-doc, .lk-lp-n, [translate=no], script, style")) continue;
    if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true })) continue;
    const ks = byEn[s]; if (ks && ks.some(k => mine[k] !== undefined && mine[k] !== s)) out.push(s + " <" + ks[0] + ">");
  }
  return out;
}, l);
/* the keys, tabs, headings and cards whose words do not fit their box */
const cut = p => p.evaluate(() => {
  const out = [];
  document.querySelectorAll("button, [role=tab], label, h1, h2, h3, h4, .long, .grp-name, a, .chip, th, .sch-chip > *").forEach(el => {
    if (!el.offsetParent || el.closest("[hidden]")) return;
    const s = getComputedStyle(el); if (s.visibility === "hidden") return;
    const txt = (el.innerText || "").trim(); if (txt.length < 2) return;
    const box = el.parentElement && el.parentElement.classList.contains("sch-chip") ? el.parentElement.getBoundingClientRect() : null;
    const clipX = el.scrollWidth > el.clientWidth + 1 && (s.overflowX !== "visible" || s.textOverflow === "ellipsis");
    const clipY = el.scrollHeight > el.clientHeight + 2 && s.overflowY === "hidden" && s.whiteSpace !== "nowrap" && el.clientHeight > 0;
    const out1 = box && el.getBoundingClientRect().right > box.right - 2;
    if (clipX || clipY || out1) out.push((el.id ? "#" + el.id : el.tagName.toLowerCase() + "." + String(el.className.baseVal === undefined ? el.className : el.className.baseVal).split(" ")[0]));
  });
  return out;
});

(async () => {
  const browser = await chromium.launch();

  /* 1 and 2: the files, read beside the page's own table */
  console.log("1. The words of the five new languages, in their files");
  const A = keep(await open(browser)); const p = A.p;
  const PAGEDICT = await p.evaluate(() => ({ en: E.dict.en, langs: E.LANGS, news: E.news.map(x => [x[0], x[1][0]]) }));
  const EN = PAGEDICT.en, NEWS = PAGEDICT.news, SRC = JSON.parse(read("src/lang/source.json"));
  const info = JSON.parse(read("build.json"));
  ok(Number(info.build) >= 41 && JSON.stringify(info.langs) === JSON.stringify(ALL), "build.json: Build " + info.build + ", offering the eight languages in order (" + (info.langs || []).join(", ") + ")");
  const lines = Object.keys(EN), cards = NEWS.map(x => "news." + x[0]);
  /* since Build 42, the count runs from the newest build back to Build 26, as Build 37's test counts them */
  const NEWEST = Number(info.build), CARDS = NEWEST - 25;
  ok(NEWS.length === CARDS && NEWS[0][0] === String(NEWEST) && NEWS[CARDS - 1][0] === "26" && NEWS.some(x => x[0] === "41"), "What's new holds " + CARDS + " cards, from Build " + NEWEST + " back to Build 26, Build 41's among them");
  for (const l of NEW) {
    const F = JSON.parse(read("src/lang/" + l + ".json"));
    const missing = lines.filter(k => typeof F[k] !== "string" || !F[k].trim()), extra = Object.keys(F).filter(k => EN[k] === undefined && cards.indexOf(k) < 0);
    const noCard = cards.filter(k => typeof F[k] !== "string" || !F[k].trim());
    const badBlank = lines.filter(k => typeof F[k] === "string" && blanks(F[k]) !== blanks(EN[k]));
    const dashes = Object.keys(F).filter(k => DASH.test(F[k]));
    ok(!missing.length && !extra.length && !noCard.length, l + ": every one of the " + lines.length + " lines and all " + CARDS + " cards, nothing else (" + Object.keys(F).length + " in the file" + (missing.length ? "; missing " + missing.slice(0, 4).join(", ") : "") + (extra.length ? "; unknown " + extra.slice(0, 4).join(", ") : "") + (noCard.length ? "; no card " + noCard.join(", ") : "") + ")");
    ok(!badBlank.length, l + ": each line keeps the English's blanks, such as {name} and {n}" + (badBlank.length ? " (not in " + badBlank.slice(0, 4).join(", ") + ")" : ""));
    ok(!dashes.length, l + ": no dashes" + (dashes.length ? " (in " + dashes.slice(0, 4).join(", ") + ")" : ""));
  }
  const stale = lines.filter(k => SRC[k] !== EN[k]), staleCards = NEWS.filter(x => SRC["news." + x[0]] !== x[1]).map(x => x[0]);
  ok(!stale.length && !staleCards.length && Object.keys(SRC).length === lines.length + cards.length,
    "source.json holds the English each line and card was translated from, and every one is today's English" + (stale.length ? " (changed since: " + stale.slice(0, 5).join(", ") + ")" : "") + (staleCards.length ? " (cards: " + staleCards.join(", ") + ")" : ""));

  /* 2. the page */
  console.log("2. The page speaks the eight");
  ok(JSON.stringify(PAGEDICT.langs) === JSON.stringify(ALL), "Lakay offers the eight, in order (" + PAGEDICT.langs.join(", ") + ")");
  const whole = await p.evaluate(NEW => NEW.map(l => Object.keys(E.dict.en).filter(k => E.dict[l][k] === undefined).length), NEW);
  ok(whole.every(n => n === 0), "in the page, each of the five has every line of the table (" + whole.join(", ") + " missing)");
  for (const [loc, want] of [["de-DE", "de"], ["pt-BR", "pt"], ["es-MX", "es"], ["nl-NL", "nl"], ["it-IT", "it"], ["ja-JP", "en"], ["fr-CA", "fr"]]) {
    const F = await open(browser, { locale: loc, door: true });
    const got = await F.p.evaluate(() => [E.lang, document.documentElement.lang, document.getElementById("introEnter").textContent.trim(), E.dict[E.lang]["intro.enter"]]);
    ok(got[0] === want && got[1] === (want === "pt" ? "pt-BR" : want) && got[2] === got[3], "the first time, a device set to " + loc + " opens Lakay in " + want + ", the door too (" + got.slice(0, 3).join(", ") + ")");
    ok(!F.errors.length, "  and no page error there"); await F.ctx.close();
  }
  for (const l of NEW) {
    const got = await p.evaluate(l => { E.setLang(l); E.ui.shell(); E.ui.go("home");
      const g = document.querySelector('nav.dock .grp-fold[data-grp="nav.g.store"] .grp-name');
      return [E.lang, document.documentElement.lang, E.util.prefGet("lang", ""), g && g.textContent, E.dict[l]["nav.g.store"], E.dict.en["nav.g.store"]]; }, l);
    ok(got[0] === l && got[1] === (l === "pt" ? "pt-BR" : l) && got[2] === l && got[3] === got[4] && got[4] !== got[5], l + ": chosen, kept, and said by the page (lang=\"" + got[1] + "\"); the side menu reads " + got[3]);
  }
  const rooms = await p.evaluate(() => Object.keys(E.ui.rooms || {}));
  await p.evaluate(() => { E.missing = {}; });
  for (const l of NEW) {
    const left = {};
    for (const r of rooms) {
      await p.evaluate(([l, r]) => { E.setLang(l); E.ui.shell(); E.ui.go(r); }, [l, r]); await wait(p, 120);
      (await englishLeft(p, l)).forEach(s => { (left[s] = left[s] || []).push(r); });
    }
    const ks = Object.keys(left);
    ok(!ks.length, l + ": in all " + rooms.length + " rooms, with the top bar, the side menu and the side keys, no English left where " + l + " has its own words" + (ks.length ? " (" + ks.slice(0, 6).map(s => s + " in " + left[s][0]).join("; ") + ")" : ""));
  }
  const miss = await p.evaluate(() => Object.keys(E.missing || {}));
  ok(!miss.length, "no word was asked for that the table lacks, in any of the five" + (miss.length ? " (" + miss.slice(0, 6).join(", ") + ")" : ""));

  /* 3. the list from the flag */
  console.log("3. The list of the eight, from the flag");
  await p.evaluate(() => { E.setLang("en"); E.ui.shell(); E.ui.go("home"); }); await wait(p, 300);
  await p.click("#langBtn"); await wait(p, 500);
  let L = await list(p);
  /* Build 45: English is two rows, English (UK) and English (US), as the owner asks of every chooser; so nine rows for the eight languages */
  const ROWS = ["en", "en-US"].concat(ALL.slice(1));
  ok(!!L && !L.hidden && L.rows.map(r => r.lang).join() === ROWS.join() && L.rows.every(r => r.role === "option" && r.xl === r.lang && r.flag), "nine rows, in order, each with its flag and marked in its own language");
  ok(L.rows.map(r => r.n).join("|") === "English (UK)|English (US)|Français|Kreyòl|Español|Português|Italiano|Nederlands|Deutsch", "each language named in its own words (" + L.rows.map(r => r.n).join(", ") + ")");
  ok(L.rows.map(r => r.e).join("|") === "|American English|French|Haitian Creole|Spanish|Portuguese|Italian|Dutch|German", "and, but for the language in use, in the language of the moment (" + L.rows.map(r => r.e).join(", ") + ")");
  ok(L.rows.filter(r => r.sel === "true").map(r => r.lang).join() === "en" && L.focus === "en", "English, in use, is the one chosen, and the keyboard is on it");
  ok(L.box.x >= 0 && L.box.y >= 0 && L.box.x + L.box.w <= 1280 && L.box.y + L.box.h <= 800 && !L.scrolls && L.seen, "the list lies wholly in a desktop window, every row seen whole, with no scroll bar (" + Math.round(L.box.w) + " by " + Math.round(L.box.h) + ")");
  const f = [];
  for (const [k, pause] of [["End", 0], ["Home", 0], ["ArrowDown", 0], ["ArrowUp", 0], ["d", 0], ["d", 900], ["k", 900], ["i", 900]]) { if (pause) await wait(p, pause); await p.keyboard.press(k); await wait(p, 60); f.push((await list(p)).focus); }
  ok(f.join() === "de,en,en-US,en,nl,de,ht,it", "End, Home, the arrows, and the letters of a language's names move along the nine rows, as in any list (" + f.join(",") + ")");
  await p.keyboard.press("Escape"); await shut(p);
  await p.click("#langBtn"); await wait(p, 450);
  await p.click('#lkLangPop .lk-lp-row[data-lang="pt"]'); await wait(p, 1000);
  const pt = await p.evaluate(() => [E.lang, document.documentElement.lang, E.util.prefGet("lang", ""), document.getElementById("langBtn").title, E.t("lang.key", { name: E.t("lang.pt") }),
    document.querySelector('nav.dock .grp-fold[data-grp="nav.g.store"] .grp-name').textContent, E.dict.pt["nav.g.store"]]);
  ok(pt[0] === "pt" && pt[1] === "pt-BR" && pt[2] === "pt" && pt[3] === pt[4] && pt[5] === pt[6] && await shut(p), "Português chosen from the top bar: Lakay speaks it at once, and keeps it (" + pt[3] + "; the menu reads " + pt[5] + ")");
  await p.click("#langBtn"); await wait(p, 450); L = await list(p);
  const sayPt = await p.evaluate(() => E.t("lang.say", { app: "Lakay" }));
  ok(L.rows.map(r => r.e).join("|") === "Inglês britânico|Inglês americano|Francês|Crioulo haitiano|Espanhol||Italiano|Holandês|Alemão" && L.say === sayPt, "the list speaks Portuguese now (" + L.rows.map(r => r.e).filter(Boolean).join(", ") + ")");
  for (const m of ["day", "night"]) {
    await p.keyboard.press("Escape"); await shut(p); await theme(p, m); await p.click("#langBtn"); await wait(p, 500);
    const c = await p.evaluate(() => [...document.querySelectorAll("#lkLangPop .lk-lp-n, #lkLangPop .lk-lp-e")].filter(e => e.textContent).map(r => {
      const s = getComputedStyle(r); let e = r, bg = "rgba(0, 0, 0, 0)"; while (e && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { bg = getComputedStyle(e).backgroundColor; e = e.parentElement; } return [s.color, bg]; }));
    const worst = Math.min(...c.map(x => contrast(x[0], x[1])));
    ok(!greenIn(await looks(p, "#lkLangPop, #lkLangPop *:not(.flag):not(.flag *)")) && worst >= 4.5, m + ": the list's words read clearly (at worst " + worst.toFixed(1) + ":1), and it carries no green but in the flags");
  }
  await p.keyboard.press("Escape"); await shut(p); await theme(p, "day");
  /* in a short desktop window */
  const W = await open(browser, { view: { width: 1280, height: 600 } });
  await W.p.click("#langBtn"); await wait(W.p, 800); const LW = await list(W.p);
  ok(!!LW && !LW.hidden && LW.rows.length === 9 && LW.box.y >= 0 && LW.box.y + LW.box.h <= 600 && !LW.scrolls && LW.seen, "in a short window (600 high), the nine rows still lie wholly in it, every one seen whole (" + Math.round(LW.box.h) + " high, from " + Math.round(LW.box.y) + ")");
  await W.ctx.close();
  /* on a phone */
  const P = keep(await open(browser, { view: { width: 390, height: 844 }, touch: true }));
  /* (the top bar's own flag lies past the edge of a phone's screen, as it has since before this build; Settings' flag is in reach,
     tried where the page has brought it: low on the screen, in its middle and near its top) */
  for (const [where, at] of [["low on the screen", .86], ["in its middle", .5], ["near its top", .14]]) {
    await P.p.evaluate(() => { E.setLang("de"); E.ui.shell(); E.ui.go("settings"); }); await wait(P.p, 400);
    await P.p.evaluate(at => { const k = document.getElementById("setLang"), r = k.getBoundingClientRect(); let e = k.parentElement;
      while (e && !(e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement;
      (e || document.scrollingElement).scrollBy(0, r.top + r.height / 2 - innerHeight * at); }, at); await wait(P.p, 300);
    const keyY = await P.p.evaluate(() => Math.round(document.getElementById("setLang").getBoundingClientRect().top));
    await P.p.evaluate(() => document.getElementById("setLang").click()); await wait(P.p, 800); const LP = await list(P.p);
    ok(!!LP && !LP.hidden && LP.rows.length === 9 && LP.box.x >= 0 && LP.box.y >= 0 && LP.box.x + LP.box.w <= 390 && LP.box.y + LP.box.h <= 844 && !LP.scrolls && LP.seen,
      "on a phone, Settings' flag " + where + " (at " + keyY + " of 844): the nine rows lie wholly on the screen, every one seen whole, with no scroll bar (" + Math.round(LP.box.w) + " by " + Math.round(LP.box.h) + ")");
    await P.p.keyboard.press("Escape"); await shut(P.p);
  }
  ok(!P.errors.length, "no page error on the phone" + (P.errors.length ? ": " + P.errors[0] : ""));
  await P.ctx.close();
  /* on the welcome door */
  const D = keep(await open(browser, { door: true })); const d = D.p;
  await d.evaluate(() => { E.setLang("en"); E.door.view(); }); await wait(d, 300);
  await d.click("#doorLang"); await wait(d, 450); L = await list(d);
  ok(!L.hidden && L.rows.length === 9 && L.focus === "en", "the welcome door's flag opens the same list of nine rows");
  await d.keyboard.press("e"); await d.keyboard.press("s"); await d.keyboard.press("Enter"); await wait(d, 1000);
  const door = await d.evaluate(() => [E.lang, document.getElementById("introEnter").textContent.trim(), E.dict.es["intro.enter"], document.activeElement && document.activeElement.id]);
  ok(door[0] === "es" && door[1] === door[2] && door[3] === "doorLang" && await shut(d), "Español chosen at the door: the door speaks Spanish (" + door[1] + "), and the keyboard is back on the flag");
  ok(!D.errors.length, "no page error at the door" + (D.errors.length ? ": " + D.errors[0] : "")); await D.ctx.close();
  /* in Settings */
  await p.evaluate(() => { E.setLang("en"); E.ui.shell(); E.ui.go("settings"); }); await wait(p, 400);
  await p.click("#setLang"); await wait(p, 450);
  await p.click('#lkLangPop .lk-lp-row[data-lang="it"]'); await wait(p, 1100);
  const st = await p.evaluate(() => [E.lang, E.ui.current, (document.querySelector("#setLang .lk-lang-n") || {}).textContent, document.querySelector(".page h1, .page h2, main h1, main h2") && document.querySelector(".page h1, .page h2, main h1, main h2").textContent]);
  ok(st[0] === "it" && st[1] === "settings" && st[2] === "Italiano" && await shut(p), "Italiano chosen in Settings: Settings is drawn again in Italian, its key named Italiano (" + st[3] + ")");
  /* in Before you begin */
  await p.evaluate(() => { E.setLang("en"); E.ui.shell(); E.terms.gate.open(); }); await wait(p, 400);
  await p.click("#tgLang"); await wait(p, 450); L = await list(p);
  ok(!L.hidden && L.rows.length === 9, "Before you begin's flag opens the same list of nine rows");
  await p.click('#lkLangPop .lk-lp-row[data-lang="nl"]'); await wait(p, 1100);
  const gate = await p.evaluate(() => { const g = document.getElementById("termsGate"); return [E.lang, g && g.querySelector(".tg-chip").textContent, E.dict.nl["gate.chip"], g && g.querySelector("h2").textContent, E.dict.nl["gate.h"], g && g.querySelector("#tgAgree").textContent.trim(), E.dict.nl["gate.agree"]]; });
  ok(gate[0] === "nl" && gate[1] === gate[2] && gate[3] === gate[4] && gate[5] === gate[6], "Nederlands chosen there: Before you begin speaks Dutch (" + gate[1] + ", " + gate[5] + ")");
  await p.evaluate(() => { E.terms.gate.close(); E.setLang("en"); E.ui.shell(); }); await wait(p, 300);

  /* 4. dates, hours and the voice */
  console.log("4. Dates and months, the hours, and Read aloud's voice");
  const DATES = {
    en: ["Friday 25 December 2026", "25 Dec 2026", "Monday 4 May 2026", "4 May 2026", "2:05 PM"],
    fr: ["vendredi 25 décembre 2026", "25 déc. 2026", "lundi 4 mai 2026", "4 mai 2026", "14:05"],
    ht: ["vandredi 25 desanm 2026", "25 des. 2026", "lendi 4 me 2026", "4 me 2026", "14:05"],
    es: ["viernes, 25 de diciembre de 2026", "25 dic. 2026", "lunes, 4 de mayo de 2026", "4 may. 2026", "14:05"],
    pt: ["sexta-feira, 25 de dezembro de 2026", "25 de dez. de 2026", "segunda-feira, 4 de maio de 2026", "4 de mai. de 2026", "14:05"],
    it: ["venerdì 25 dicembre 2026", "25 dic 2026", "lunedì 4 maggio 2026", "4 mag 2026", "14:05"],
    nl: ["vrijdag 25 december 2026", "25 dec. 2026", "maandag 4 mei 2026", "4 mei 2026", "14:05"],
    de: ["Freitag, 25. Dezember 2026", "25. Dez. 2026", "Montag, 4. Mai 2026", "4. Mai 2026", "14:05"] };
  const VOICE = { en: "en-US", fr: "fr-FR", ht: "fr-HT", es: "es-ES", pt: "pt-BR", it: "it-IT", nl: "nl-NL", de: "de-DE" };
  for (const l of ALL) {
    const got = await p.evaluate(l => { E.setLang(l);
      const a = new Date(2026, 11, 25, 14, 5), b = new Date(2026, 4, 4, 9, 30);
      const k = E.ui.readAloud("…"); document.body.appendChild(k); k.click(); k.remove();
      return [E.fmtDate(a, "long"), E.fmtDate(a), E.fmtDate(b, "long"), E.fmtDate(b), E.fmtTime(a), E.voiceLang(), window.__spoken[window.__spoken.length - 1]]; }, l);
    ok(JSON.stringify(got.slice(0, 5)) === JSON.stringify(DATES[l]) && got[5] === VOICE[l] && got[6] === VOICE[l], l + ": " + got.slice(0, 2).join(", ") + ", " + got[4] + "; Read aloud asks for a voice in " + got[6]);
  }
  await p.evaluate(() => E.setLang("en"));

  /* 5. the terms */
  console.log("5. The terms, the privacy notice and the licence's plain words");
  const TJ = JSON.parse(read("src/terms/terms.json"));
  const texts = [["version", TJ.version]].concat(TJ.short.flatMap((x, i) => [["short " + i + " t", x.t], ["short " + i + " b", x.b]]),
    TJ.terms.flatMap((x, i) => [["terms " + i + " h", x.h], ["terms " + i + " b", x.b]]), TJ.privacy.flatMap((x, i) => [["privacy " + i + " h", x.h], ["privacy " + i + " b", x.b]]),
    TJ.licence.map((x, i) => ["licence " + i, x]));
  const tBad = texts.filter(([, o]) => ALL.some(l => typeof o[l] !== "string" || !o[l].trim() || blanks(o[l]) !== blanks(o.en) || DASH.test(o[l]))).map(x => x[0]);
  ok(texts.length === 69 && !tBad.length, "all 69 texts in each of the eight, with the English's blanks and no dashes" + (tBad.length ? " (not: " + tBad.slice(0, 5).join(", ") + ")" : ""));
  ok(TJ.version.en === "Version 4, 24 December 2026" && await p.evaluate(() => E.terms.versionEn === "Version 4, 24 December 2026" && E.terms.agreed()), "the agreement is still made on Version 4, in English, so a device that agreed need not agree again");
  for (const l of NEW) {
    await p.evaluate(l => { E.setLang(l); E.ui.shell(); E.terms.read("terms"); }, l); await wait(p, 400);
    const tr = await p.evaluate(() => { const c = document.getElementById("termsRead"); return c ? [c.querySelector(".tp-sub").textContent, [...c.querySelectorAll(".tp-doc h3")].map(x => x.textContent), (c.querySelector(".tp-governs") || {}).textContent] : null; });
    await p.keyboard.press("Escape"); await wait(p, 300);
    await p.evaluate(() => E.terms.read("privacy")); await wait(p, 400);
    const pr = await p.evaluate(() => { const c = document.getElementById("termsRead"); return c ? [[...c.querySelectorAll(".tp-doc h3")].map(x => x.textContent), (c.querySelector(".tp-governs") || {}).textContent] : null; });
    await p.keyboard.press("Escape"); await wait(p, 300);
    const gov = await p.evaluate(l => E.dict[l]["terms.governs"], l);
    ok(!!tr && tr[0].indexOf(TJ.version[l]) >= 0 && JSON.stringify(tr[1]) === JSON.stringify(TJ.terms.map(x => x.h[l])) && tr[2] === gov &&
      !!pr && JSON.stringify(pr[0]) === JSON.stringify(TJ.privacy.map(x => x.h[l])) && pr[1] === gov,
      l + ": the terms and the privacy notice in " + l + ", " + (tr ? tr[0] : "") + ", each with the line that the English applies");
    await p.evaluate(() => { E.ui.go("settings"); }); await wait(p, 400);
    const lic = await p.evaluate(() => { const c = document.getElementById("licenceCard"); return c ? [(c.querySelector(".lic-plainbox h4") || {}).textContent, [...c.querySelectorAll(".lic-plain li")].map(x => x.textContent)] : null; });
    ok(!!lic && lic[0] === await p.evaluate(l => E.dict[l]["lic.plain"], l) && JSON.stringify(lic[1]) === JSON.stringify(TJ.licence.map(x => x[l])), l + ": the licence's ten plain words in " + l + ", under " + (lic ? lic[0] : "?"));
  }
  await p.evaluate(() => { E.setLang("en"); E.ui.shell(); E.ui.go("home"); });
  const flat = f => read(f).replace(/\s+/g, " ");
  const named = "In Lakay, these texts are also given in French, Kreyòl, Spanish, Portuguese (Brazil), Italian, Dutch and German. If a translation ever differs from this English text, the English applies.";
  ok(flat("TERMS.txt").indexOf(named) >= 0 && flat("PRIVACY.txt").indexOf(named) >= 0, "TERMS.txt and PRIVACY.txt name the seven other languages, and say the English applies");

  /* 6. What's new */
  console.log("6. What's new in each of the five");
  for (const l of NEW) {
    await p.evaluate(l => { E.setLang(l); E.ui.shell(); E.ui.whatsNew(); }, l); await wait(p, 500);
    const nw = await p.evaluate(l => {
      const cs = [...document.querySelectorAll(".lk-nw .lk-nw-b")];
      const head = c => { const h3 = c.querySelector(".lk-nw-h"), v = h3.querySelector(".lk-nw-vh"); return h3.textContent.slice(v ? v.textContent.length : 0); };
      return { n: cs.length, first: cs[0] && cs[0].getAttribute("data-n"), heads: cs.map(head), texts: cs.map(c => E.dict[l]["news." + c.getAttribute("data-n")]),
        tag: (document.querySelector(".lk-nw-tag") || {}).textContent, wantTag: E.dict[l]["news.newest"] };
    }, l);
    const enHeads = NEWS.map(x => x[1].split(/(?<=[.!?])\s/)[0]);
    ok(nw.n === CARDS && nw.first === String(NEWEST) && nw.heads.every((h, i) => !!h && nw.texts[i].indexOf(h) === 0 && /[.!?…]$/.test(h) && h !== enHeads[i]) && nw.tag === nw.wantTag,
      l + ": " + CARDS + " cards, Build " + NEWEST + "'s first, each headed by the first sentence of its own text (\"" + nw.heads[0] + "\")");
    await p.keyboard.press("Escape"); await wait(p, 300);
  }
  await p.evaluate(() => { E.setLang("en"); E.ui.shell(); E.ui.go("home"); });

  /* 7. fit */
  console.log("7. The longer words fit, on a desktop window, a tablet and a phone");
  for (const [w, hh, touch] of [[1280, 800, false], [820, 1180, true], [390, 844, true]]) {
    const S = await open(browser, { view: { width: w, height: hh }, touch });
    const cuts = {};
    for (const l of ["en"].concat(NEW)) {
      cuts[l] = new Set();
      for (const r of rooms) { await S.p.evaluate(([l, r]) => { E.setLang(l); E.ui.shell(); E.ui.go(r); }, [l, r]); await wait(S.p, 90); (await cut(S.p)).forEach(c => cuts[l].add(r + " " + c)); }
    }
    for (const l of NEW) {
      const only = [...cuts[l]].filter(c => !cuts.en.has(c));
      ok(!only.length, w + " by " + hh + ", " + l + ": no key, tab, heading or shift card cut where English is whole" + (only.length ? " (" + only.slice(0, 5).join("; ") + ")" : ""));
    }
    const chips = {};
    for (const l of ALL) {
      await S.p.evaluate(l => { E.setLang(l); E.ui.shell(); E.ui.go("schedule"); }, l); await wait(S.p, 120);
      chips[l] = await S.p.evaluate(() => [...document.querySelectorAll(".sch-chip")].filter(c => c.offsetParent).filter(c => { const b = c.getBoundingClientRect(); return [...c.children].some(k => k.scrollWidth > k.clientWidth + 1 || k.getBoundingClientRect().right > b.right - 2); }).length);
    }
    ok(Object.values(chips).every(n => n === 0), w + " by " + hh + ": the shift cards' times and lateness wrap, so none is cut in any of the eight (" + ALL.map(l => l + " " + chips[l]).join(", ") + ")");
    ok(!S.errors.length, w + " by " + hh + ": no page error" + (S.errors.length ? ": " + S.errors[0] : "")); await S.ctx.close();
  }
  /* by Day and by Night, in German, the rooms carry no green but the flags */
  for (const m of ["day", "night"]) {
    await theme(p, m); let g = [];
    for (const r of rooms) { await p.evaluate(r => { E.setLang("de"); E.ui.shell(); E.ui.go(r); }, r); await wait(p, 90); if (greenIn(await looks(p, ".shell, .shell *:not(.flag):not(.flag *)"))) g.push(r); }
    ok(!g.length, m + ", in German: no green in any room, but in a flag" + (g.length ? " (in " + g.join(", ") + ")" : ""));
  }
  await theme(p, "day"); await p.evaluate(() => { E.setLang("en"); E.ui.shell(); });

  /* 8. the phone apps' own keys */
  console.log("8. The iPhone, iPad and Fire apps");
  const SW = read("packages/ios/Shell/DeskView.swift"), JV = read("packages/fire/src/app/emporium/shell/ShellActivity.java");
  const S8 = '"(?:[^"\\\\]|\\\\.)*"';
  const eight = new RegExp("\\bwords\\(\\s*" + Array(8).fill(S8).join("\\s*,\\s*") + "\\s*\\)", "g");
  const callsSw = (SW.match(/\bwords\(\s*"/g) || []).length, eightSw = (SW.match(eight) || []).length;
  const callsJv = (JV.match(/\bwords\(\s*"/g) || []).length, eightJv = (JV.match(eight) || []).length;
  ok(/func words\(_ en: String, _ fr: String, _ ht: String, _ es: String, _ pt: String, _ it: String, _ nl: String, _ de: String\)/.test(SW) && callsSw >= 9 && callsSw === eightSw,
    "iPhone and iPad: every word of the app's own keys in the eight (" + eightSw + " of " + callsSw + ")");
  ok(/words\(String en, String fr, String ht, String es, String pt, String it, String nl, String de\)/.test(JV) && callsJv >= 8 && callsJv === eightJv, "Fire: every word of the app's own keys in the eight (" + eightJv + " of " + callsJv + ")");
  const eightCodes = /"en",\s*"fr",\s*"ht",\s*"es",\s*"pt",\s*"it",\s*"nl",\s*"de"/;
  ok(eightCodes.test(SW) && eightCodes.test(JV) && /PAGE_LANGS/.test(JV), "both apps take the page's language for all eight");

  /* 9. the policy */
  console.log("9. The page's policy");
  const html = read("app/Lakay.html"), csp = (/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html) || [])[1] || "";
  ok(csp.replace(/sha256-[A-Za-z0-9+/=]+/g, "sha256-X") === "default-src 'none'; script-src 'sha256-X'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'",
    "the page's policy is Build 40's, word for word: nothing reached, nothing framed, no words run as code");

  ok(!A.errors.length, "no page error" + (A.errors.length ? ": " + A.errors.slice(0, 2).join(" | ") : ""));
  for (const k of kept) { try { await k.ctx.close(); } catch (e) { } }
  await browser.close();
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
