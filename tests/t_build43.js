/* LAKAY | Build 43 test: dates and joined words read as each language writes them. Found in Build 42's previews (Portuguese
   Travel, by Night): "Reservado em o site da companhia aérea" (Portuguese joins "em o" as "no"), and "de Qua 30 de dez. de a Qua 13
   de jan. de 2027" (the year cut off the end of Portuguese's short form, "30 de dez. de 2026", left its "de"). Looking further: the
   same cut in Earnings and under Schedae's notes; Italian "Prenotato su il sito" ("sul sito"); and the travel cards' day of the week,
   three letters cut from its whole name, gave German "Mit" and "Don" and Dutch "Woe".
   1. A day without its year (E.fmtDate "day", E.fmtDay) in the eight languages: this year's days without the year, in each
      language's own form; other years' days as before; English, French, Kreyòl, Spanish, Italian, Dutch and German read exactly as
      before; no day ends in "de".
   2. The joined preposition and article (Portuguese and Italian), through E.t: the travel line and lines of the owner's own words;
      an indefinite article ("em um"), a name with a capital and braces typed in a word are left as written; the English a missing
      line falls back to is not joined; the six other languages are not touched.
   3. The practice store's Travel in Portuguese and in Italian: the joined lines, and no date with a stray "de".
   4. The day of the week on the travel cards: as the schedule writes it short; the same as before in six languages, "Mi", "Do",
      "Wo" and their like in German and Dutch.
   5. Earnings and Schedae's notes in Portuguese: no stray "de" in their days.
   6. What's new: Build 43's card first, in the eight languages (the five from their files, whose English source is today's), no
      dashes; build.json says Build 43.
   and: no page error.
   Run: node tests/t_build43.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const path = require("path");
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const ROOT = path.resolve(__dirname, "..");
const PAGE = process.argv[2] || "file://" + path.resolve(ROOT, "app", "Lakay.html");
let passed = 0, failed = 0;
function ok(c, m) { if (c) { passed++; console.log("  ok  " + m); } else { failed++; console.log("  NOT " + m); } }
const wait = (p, ms) => p.waitForTimeout(ms);
const ALL = ["en", "fr", "ht", "es", "pt", "it", "nl", "de"];
/* a stray "de": the word "de" before " a ", a comma, a bracket or the end of a line */
const STRAY = /(^|[\s(])de(?=\s+a\s|\s*[,)]|\s*$)/m;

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
/* the travel room with every booking shown: each card's date line and its "booked on" line */
async function travel(p, lang) {
  await p.evaluate(l => { E.setLang(l); E.ui.shell(); E.ui.go("travel", true); }, lang); await wait(p, 500);
  await p.click('#room button.chip[data-f="all"]'); await wait(p, 500);
  return p.evaluate(() => [...document.querySelectorAll("#room .tv-when > span:first-of-type")].map(e => e.textContent)
    .concat(["|"], [...document.querySelectorAll("#room")].map(e => e.innerText)));
}

(async () => {
  const browser = await chromium.launch();
  const allErrors = [];

  console.log("1. A day without its year, in the eight languages");
  let { ctx, p, errors } = await practice(browser, "en");
  const D = await p.evaluate(LANGS => {
    const y = new Date().getFullYear(), out = {};
    for (const l of LANGS) {
      E.setLang(l);
      const now = [], old = [], other = [];
      for (let m = 0; m < 12; m++) {
        const d = new Date(y, m, m + 1), s = E.fmtDate(d, "short"), cut = " " + y;
        now.push(E.fmtDay(d)); old.push(s.slice(-cut.length) === cut ? s.slice(0, -cut.length) : s);
        const o = new Date(y + 1, m, 28); other.push([E.fmtDay(o), E.fmtDate(o, "short")]);
      }
      out[l] = { now, old, other, a: E.fmtDay(new Date(y, 11, 30)), b: E.fmtDay(new Date(y + 1, 0, 13)), y };
    }
    E.setLang("en"); return out;
  }, ALL);
  const WANT = { en: ["30 Dec", "13 Jan"], fr: ["30 déc.", "13 jan."], ht: ["30 des.", "13 jan."], es: ["30 dic.", "13 ene."], pt: ["30 de dez.", "13 de jan. de"],
    it: ["30 dic", "13 gen"], nl: ["30 dec.", "13 jan."], de: ["30. Dez.", "13. Jan."] };
  for (const l of ALL) {
    const x = D[l];
    ok(x.a === WANT[l][0] && x.b === WANT[l][1] + " " + (x.y + 1), l + ": this year's 30 December and next year's 13 January read " + x.a + " and " + x.b);
    ok(x.other.every(([a, b]) => a === b), l + ": another year's day keeps its year, as the short form writes it");
    ok(x.now.every(s => !STRAY.test(s) && !/\d{4}/.test(s)), l + ": no day of this year ends in a stray de or shows its year");
    if (l !== "pt") ok(x.now.join("|") === x.old.join("|"), l + ": every month reads exactly as before (" + x.now.slice(0, 3).join(", ") + ")");
    else ok(x.now.every((s, i) => s === x.old[i].replace(/ de$/, "")) && x.old.some(s => / de$/.test(s)), "pt: every month reads as before less the stray de it had (" + x.old[11] + " is now " + x.now[11] + ")");
  }

  console.log("2. The joined preposition and article (Portuguese and Italian)");
  const J = await p.evaluate(() => {
    const t = (l, k, s) => { E.setLang(l); return E.t(k, { s: s }); };
    const own = (l, line, s) => { const keep = E.custom; E.custom = { words: { [l]: { "tv.via": line } } }; E.setLang(l); const r = E.t("tv.via", { s: s }); E.custom = keep; return r; };
    const r = {
      pt: [t("pt", "tv.via", "o site da TAP"), t("pt", "tv.via", "a agência"), t("pt", "tv.via", "os sites"), t("pt", "tv.via", "as lojas"),
        t("pt", "tv.via", "um site"), t("pt", "tv.via", "O Boticário"), t("pt", "tv.via", "Expedia"), t("pt", "tv.via", "{s}")],
      ptOwn: [own("pt", "Feito por {s}", "a gerente"), own("pt", "De {s}", "o cliente"), own("pt", "Vai a {s}", "a loja"), own("pt", "Vai a {s}", "os clientes"),
        own("pt", "Visto em {s}, ontem", "o caixa")],
      it: [t("it", "tv.via", "il sito"), t("it", "tv.via", "lo studio"), t("it", "tv.via", "la pagina"), t("it", "tv.via", "l'agenzia"), t("it", "tv.via", "i siti"),
        t("it", "tv.via", "gli amici"), t("it", "tv.via", "le pagine"), t("it", "tv.via", "un sito"), t("it", "tv.via", "Il Sole")],
      itOwn: [own("it", "Nota di {s}", "il titolare"), own("it", "Va a {s}", "l'ufficio"), own("it", "Da {s}", "la cassa"), own("it", "In {s}", "il negozio")],
      others: [t("es", "tv.via", "el sitio"), t("fr", "tv.via", "le site"), t("de", "tv.via", "die Website"), t("nl", "tv.via", "de website"), t("en", "tv.via", "the site"),
        t("ht", "tv.via", "sit la")]
    };
    E.setLang("pt"); const keep = E.dict.pt["tv.via"]; delete E.dict.pt["tv.via"]; r.fallback = E.t("tv.via", { s: "o site" }); E.dict.pt["tv.via"] = keep;
    r.back = E.t("tv.via", { s: "o site" });
    E.setLang("en"); return r;
  });
  ok(J.pt.join("|") === ["Reservado no site da TAP", "Reservado na agência", "Reservado nos sites", "Reservado nas lojas", "Reservado em um site",
    "Reservado em O Boticário", "Reservado em Expedia", "Reservado em {s}"].join("|"), "pt: no, na, nos, nas; em um, a capital, a name and braces left as written (" + J.pt.slice(0, 2).join("; ") + ")");
  ok(J.ptOwn.join("|") === ["Feito pela gerente", "Do cliente", "Vai à loja", "Vai aos clientes", "Visto no caixa, ontem"].join("|"), "pt, the owner's own words: pela, Do (its capital kept), à, aos, no (" + J.ptOwn.join("; ") + ")");
  ok(J.it.join("|") === ["Prenotato sul sito", "Prenotato sullo studio", "Prenotato sulla pagina", "Prenotato sull'agenzia", "Prenotato sui siti",
    "Prenotato sugli amici", "Prenotato sulle pagine", "Prenotato su un sito", "Prenotato su Il Sole"].join("|"), "it: sul, sullo, sulla, sull', sui, sugli, sulle; su un and a capital left as written");
  ok(J.itOwn.join("|") === ["Nota del titolare", "Va all'ufficio", "Dalla cassa", "Nel negozio"].join("|"), "it, the owner's own words: del, all', Dalla, Nel (" + J.itOwn.join("; ") + ")");
  ok(J.others.join("|") === ["Reservado en el sitio", "Réservé sur le site", "Gebucht über die Website", "Geboekt via de website", "Booked on the site", "Rezève sou sit la"].join("|"),
    "the six other languages are not touched (" + J.others.slice(0, 3).join("; ") + ")");
  ok(J.fallback === "Booked on o site" && J.back === "Reservado no site", "the English a missing line falls back to is never joined; the line once back is (" + J.fallback + ")");

  console.log("3. The practice store's Travel in Portuguese and in Italian");
  const tvPt = await travel(p, "pt"), whenPt = tvPt.slice(0, tvPt.indexOf("|")), roomPt = tvPt[tvPt.length - 1];
  ok(/Reservado no site da companhia aérea/.test(roomPt) && /Reservado em um site de viagens/.test(roomPt) && !/\bem o /.test(roomPt),
    "pt: Reservado no site da companhia aérea and Reservado em um site de viagens, and no \"em o\"");
  ok(whenPt.length >= 4 && whenPt.every(s => !STRAY.test(s)), "pt: no date on the cards has a stray de (" + whenPt.slice(0, 2).join("; ") + ")");
  const tvIt = await travel(p, "it"), roomIt = tvIt[tvIt.length - 1];
  ok(/Prenotato sul sito della compagnia aerea/.test(roomIt) && /Prenotato su un sito di viaggi/.test(roomIt) && !/\bsu il /.test(roomIt),
    "it: Prenotato sul sito della compagnia aerea and Prenotato su un sito di viaggi, and no \"su il\"");
  await p.click('#room button[id^="tvOpen-"]');
  await wait(p, 500);
  const dlg = await p.evaluate(() => { const d = document.querySelector(".dialog, [role=dialog]"); return d ? d.innerText : ""; });
  ok(dlg.length > 50 && !STRAY.test(dlg) && /\d+ (?:gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)\b/.test(dlg), "it: a booking's own sheet opens, its dates in Italian (" + (dlg.match(/\d+ (?:gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)[^\n]{0,24}/) || [""])[0] + ")");
  await p.keyboard.press("Escape"); await wait(p, 300);

  console.log("4. The day of the week on the travel cards");
  const WD = {};
  for (const l of ALL) {
    await travel(p, l);
    /* each card: the weekdays its date line shows (each word just before a day's number, never a year's), the schedule's short names for its days,
       and the three letters Build 42 cut from each day's whole name */
    WD[l] = await p.evaluate(() => {
      const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
      return [...document.querySelectorAll("#room .tv-card")].map(c => {
        const b = E.books.booking(c.dataset.id), days = [b.depart].concat(b.ret ? [b.ret] : []);
        const s = c.querySelector(".tv-when > span:first-of-type").textContent;
        return { s, found: [...s.matchAll(/(\p{L}+)\.? \d{1,2}(?!\d)/gu)].map(m => m[1]),
          sch: days.map(k => cap(E.t("sch.dow." + E.util.fromDayKey(k).getDay()).replace(/\.$/, ""))),
          cut: days.map(k => { const w = E.fmtDate(E.util.fromDayKey(k), "long").split(" ")[0]; return w.charAt(0).toUpperCase() + w.slice(1, 3); }) };
      });
    });
  }
  for (const l of ALL) {
    const x = WD[l], found = x.map(c => c.found.join(",")).join(" / "), sch = x.map(c => c.sch.join(",")).join(" / "), cut = x.map(c => c.cut.join(",")).join(" / ");
    ok(x.length >= 4 && found === sch, l + ": each card's days of the week are the schedule's short names (" + found + ")");
    if (l === "de" || l === "nl") ok(x.every(c => c.found.every(w => /^[A-Z][a-z]$/.test(w))) && found !== cut, l + ": two letters, as the language writes them, where three cut letters stood (" + cut + ")");
    else ok(found === cut, l + ": the same as before (" + x[0].s + ")");
  }

  console.log("5. Earnings and Schedae's notes in Portuguese");
  await p.evaluate(() => { E.setLang("pt"); E.ui.shell(); E.ui.go("earnings", true); }); await wait(p, 700);
  const ea = [];
  for (const tab of ["#eaTab-providers", "#eaTab-pay"]) { await p.click(tab); await wait(p, 600); ea.push(await p.evaluate(() => document.getElementById("room").innerText)); }
  const eaDays = ea.join("\n").split("\n").filter(s => /\d+ de [a-z]{3}\./.test(s));
  ok(eaDays.length >= 5 && eaDays.every(s => !STRAY.test(s)) && eaDays.some(s => /De \d+ de [a-z]{3}\.( de \d{4})? a \d+ de [a-z]{3}\.( de \d{4})?$/.test(s)),
    "pt: Earnings' providers and wages show their days without a stray de, and the year for a day of another year (" + eaDays.filter(s => /^(Último|Salários)/.test(s)).slice(0, 2).join("; ") + ")");
  const notes = await p.evaluate(() => {
    const y = new Date().getFullYear(), list = E.books.notes();
    E.schedae.create(); E.schedae.create();
    const mine = E.books.notes().slice(-2);
    mine[0].ts = new Date(y, 11, 30, 10).getTime(); mine[1].ts = new Date(y - 1, 5, 2, 10).getTime();
    E.schedae.render(); E.schedae.panel();
    return [...document.querySelectorAll(".sn-row-day")].map(e => e.textContent);
  });
  ok(notes.some(s => /30 de dez\.$/.test(s)) && notes.some(s => /2 de jun\. de \d{4}$/.test(s)) && notes.every(s => !STRAY.test(s)),
    "pt: under the notes, this year's day without its year and last year's with it, no stray de (" + notes.join("; ") + ")");
  allErrors.push(...errors); await ctx.close();

  console.log("6. What's new");
  ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "en-US" });
  p = await ctx.newPage(); errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  const fs = require("fs"), rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
  const NW = await p.evaluate(() => { const c = E.news.find(x => x[0] === "43"); return { first: E.news[0][0], has: !!c, three: c ? c[1] : [], build: E.BUILD.number }; });
  const SRC = JSON.parse(rd("src/lang/source.json")), info = JSON.parse(rd("build.json"));
  const five = ["es", "pt", "it", "nl", "de"].map(l => [l, JSON.parse(rd("src/lang/" + l + ".json"))["news.43"]]);
  const DASH = /[\u2012\u2013\u2014\u2015]| - /;
  /* Build 44: Build 43's card is found by its number; the first card is the newest build's */
  ok(NW.has && Number(info.build) >= 43 && Number(NW.build) === Number(info.build) && NW.first === String(info.build), "Build " + info.build + ", What's new's first card is its own, and Build 43's card is there");
  ok(SRC["news.43"] === NW.three[0] && NW.three.every(x => x && x.length > 200) && five.every(([l, x]) => x && x.length > 200 && x !== NW.three[0]) && ![...NW.three, ...five.map(x => x[1])].some(x => DASH.test(x)),
    "its card in English, French and Kreyòl, and in the five from their files, whose English source is today's; no dashes");
  const heads = [];
  for (const l of ALL) {
    await p.evaluate(l => { E.setLang(l); }, l);
    heads.push(await p.evaluate(() => { const x = E.news.find(c => c[0] === "43")[1], i = ["en", "fr", "ht"].indexOf(E.lang); const s = i >= 0 ? x[i] : E.dict[E.lang]["news.43"]; return s.split(/(?<=[.!?])\s/)[0]; }));
  }
  ok(heads.length === 8 && new Set(heads).size === 8, "a headline of its own in each language: " + heads.join(" | "));
  allErrors.push(...errors); await ctx.close();

  ok(allErrors.length === 0, "no page error" + (allErrors.length ? ": " + allErrors.slice(0, 3).join(" | ") : ""));
  await browser.close();
  console.log((failed ? "FAILED: " : "PASSED: ") + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
