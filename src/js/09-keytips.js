/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 40: a tip on every key, after Clavis's (Clavis Build 112, src/tips.js). The owner's answer of 25 December 2026, "All of D2
   to D7", brings item D7 of the parity list; her words for Clavis (26 November 2026): "the pointer tips that say the names of the
   buttons and the functions for the entire app". Since Build 24 a key that shows no words has had its name at once (09-nametip.js);
   now a key with words has a tip too, after a short pause under the pointer, as Clavis's (450 ms), or when it is reached with the
   keyboard: its name, and on a second line what it does. The tip is the name tip's own small card, dressed in the colours of the
   surface beneath, so it turns with the night as every surface does. Nothing on a touch screen, where a tip only covers the finger.
   What a key does is found, in this order: its own data-tip; a line for that very key or for its kind (a room, a department, a
   period, an item, a chapter, a choice in a row of choices, a list); its words, in the language shown, among the keys every dialog
   has (Save, Cancel, Close...); and last its own title, when that says more than its words. The words are in 01-i18n.js (kt.*), in
   English, French and Kreyòl. */
"use strict";
(function () {
  var t = E.t, doc = document;
  var ROOMS = ["home", "register", "inventory", "travel", "reports", "team", "schedule", "earnings", "web", "clavis", "learn", "guide", "settings", "studio"];
  function txt(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  /* the words without the emoji and marks before them */
  function plain(s) { return txt(s).replace(/^[\u2190-\u2bff\u2600-\u27bf\ufe0f\u200d\s]+/, "").replace(/^(?:[\ud83c-\ud83e][\udc00-\udfff][\ufe0f\u200d\s]*)+/, "").replace(/[▾▴▸◂]\s*$/, "").trim(); }
  function low(s) { return plain(s).toLowerCase(); }
  /* the key's lines as the eye reads them (innerText), each in its own letters: a line drawn in capitals on the screen is
     given back as it is written, from the key's own text */
  function lines(el) {
    var s = "", raw = txt(el.textContent || ""); try { s = el.innerText; } catch (e) { }
    if (!s || !/\S/.test(s)) s = raw;
    var lowRaw = raw.toLowerCase();
    return String(s).split(/\n+/).map(function (l) {
      var x = txt(l), i = x ? lowRaw.indexOf(x.toLowerCase()) : -1;
      return plain(i >= 0 ? raw.substr(i, x.length) : x);
    }).filter(Boolean);
  }
  function has(k) { return E.has(k); }
  function first(s) { var m = /^(.+?[.!?])(?:\s|$)/.exec(String(s || "")); return m ? m[1] : String(s || ""); }
  function words(el) { return /[A-Za-zÀ-ɏ]{2,}/.test((el.textContent || "").replace(/\s+/g, " ")); }

  /* ---------- the rooms, by their names in the language shown ---------- */
  function roomNamed(name) { var n = low(name); for (var i = 0; i < ROOMS.length; i++) if (low(t("room." + ROOMS[i])) === n) return ROOMS[i]; return null; }
  function roomLine(r) { return has("kt.room." + r) ? t("kt.room." + r) : has("lede." + r) ? first(t("lede." + r)) : ""; }
  function goes(r) { return t("kt.goes", { room: t("room." + r) }); }

  /* ---------- the label of a row of choices, or of a list ---------- */
  function fieldLabel(el) {
    var f = el.closest(".field, .display-row, .form-row, label");
    if (f) {
      var l = f.querySelector("label, .field-label, :scope > span, :scope > b");
      if (l && !l.contains(el)) { var s = plain(l.textContent); if (s) return s; }
    }
    return "";
  }
  function groupLabel(el) {
    var g = el.closest('[role="radiogroup"], .seg'); var s = g ? plain(g.getAttribute("aria-label")) : "";
    return s || fieldLabel(g || el);
  }

  /* ---------- a line for a key, or for its kind: [where it is, what it does] ---------- */
  var KINDS = [
    /* the side menu, Home's room tiles and Learning's room tips */
    [".nav-btn[data-room]", function (el) { return roomLine(el.getAttribute("data-room")); }],
    [".hm-tiles .hm-tile, .hm-rooms .hm-tile", function (el, nm) { var r = roomNamed(nm); return r ? roomLine(r) : ""; }],
    [".learn-tip-room", "kt.tipRoom"],
    /* the capsule of top keys */
    ["#displayBtn", "kt.display"], ["#guideBtn", function () { return first(t("lede.guide")); }], ["#aboutBtn", "kt.about"],
    /* Home */
    ["#homeSale", "kt.homeSale"], ["#homeReceive", "kt.homeReceive"], ["#homeFind", "kt.homeFind"], ["#heroNext", "kt.real"],
    [".hm-need-k", function (el, nm) { return low(nm) === low(t("low.receive")) ? t("low.receiveTip") : t("kt.needOpen"); }],
    [".hm-chip", function (el) { var ti = plain(el.getAttribute("title") || el.__tipTitle || ""), r = roomNamed(ti);
      return r ? goes(r) : ti === plain(t("home.newSale")) ? t("kt.homeSale") : ti === plain(t("home.recentTitle")) ? t("kt.receipt") : ti; }],
    ["#hxTaken", "kt.gTaken"], ["#hxSales", "kt.gSales"], ["#hxProfit", "kt.gProfit"], ["#hxLow", "kt.gLow"],
    [".hx-date", function () { return goes("schedule"); }], [".hm-col", "kt.hour"], [".hm-sale", "kt.receipt"], [".hm .hx-btn.quiet", function () { return goes("reports"); }],
    /* the register */
    [".reg-pick .chips .chip", function (el, nm) { return low(nm) === low(t("all")) ? t("kt.catAll") : t("kt.cat"); }],
    ["#regRecordSvc", "kt.svc"], [".reg-pick .product, #regResults .product", "kt.product"], ["#takeCash", "kt.takeCash"], [".quick-cash .key", "kt.quickCash"], ["#cashDone", "kt.cashDone"], ["#payPart", "kt.payPart"], ["#clearTicket", "kt.clearTicket"],
    [".pay-way", "kt.payWayPick"],
    /* Inventory */
    ["#invReceive", "kt.invReceive"], ["#addItem", "kt.addItem"], ["#invReceiving .key", "kt.recvDone"],
    ["#invTab-all", "kt.deptAll"], [".inv-tabs .inv-tab[id^='invTab-'], #invDepts .inv-dept", "kt.dept"],
    ["#invRows .row-key, #invRows .grid-row", function () { return doc.getElementById("invReceiving") ? t("low.receiveTip") : t("kt.item"); }],
    /* Reports */
    ["#repCsv", "kt.csvLines"], ["#repCsvReceipts", "kt.csvReceipts"], ["#repCsvStock", "kt.csvStock"], ["#repPrint", "kt.print"],
    [".period-row .chip, .ea-spanbar .chip", "kt.period"],
    /* Settings */
    [".set-nav .chip, .lcd-toc button", "kt.toc"], ["#taxList .link", "kt.taxEdit"], ["#taxAdd", "kt.taxAdd"], ["#setPayWays .pay-toggle", "kt.payWay"],
    ["#verifyKey", "set.verifyIntro"], ["#changePw", "kt.changePw"], ["#newMaster", "kt.newMaster"], ["#privacyLink", "kt.privacy"], ["#saveBackup", "kt.saveBackup"], ["#restoreBackup", "kt.restore"],
    [".lcd-toc summary", "kt.contents"], [".lic-text summary", "kt.licRead"], [".lic-save", "kt.licSave"], [".lic-notices", "kt.notices"], ["#eraseKey", "kt.erase"], [".tp-part", "kt.termsPart"], ["#catAddKey", "kt.catAdd"],
    ["#set-store [type='submit'], #setStoreSave, #setPaySave, #set-travel [type='submit'], #set-pay [type='submit']", "kt.saveHere"],
    /* the Guidebook */
    ["#guideNews, #aboutNews", "kt.news"], ["#aboutLicence", "kt.licence"], ["#aboutTerms", "kt.terms"], ["#dispRefresh", "top.refreshTip"], ["#dispReset", "kt.reset"],
    [".lk-nw-more", function (el) { return el.getAttribute("aria-expanded") === "true" ? t("kt.nwFold") : t("kt.nwMore"); }], [".guide-key", "kt.chapter"], ["#guideArticle .key.small", "kt.readAloud"],
    /* Team, Learning, the schedule, Earnings, Travel */
    /* the keys inside the dialogs: each says what it does, by what it says in the language shown */
    ["#itReceive", "kt.itReceive"], ["#itCorrect", "kt.itCorrect"], ["#itSaveAnother", "kt.saveAnother"], ["#rcSave", "kt.rcSave"],
    ["#itArchive", function (el, nm) { return low(nm) === low(t("inv.unarchive")) ? t("kt.unarchive") : t("kt.archive"); }],
    ["#pNewPw", function (el, nm) { return low(nm) === low(t("people.giveBack")) ? t("kt.giveBack") : t("kt.newPw"); }],
    ["#pRetire", "kt.retire"], ["#pSave", function (el, nm) { return low(nm) === low(t("people.add")) ? t("kt.pAdd") : ""; }],
    ["#bkSave", function (el, nm) { return low(nm) === low(t("tv.make")) ? t("kt.bkMake") : ""; }],
    ["#tpSave", function (el, nm) { return low(nm) === low(t("tv.take")) ? t("kt.tpTake") : ""; }],
    ["#snNew", "kt.snNew"], [".calc-copy", "kt.calcCopy"], [".lk-lp-row", "kt.lang"],
    /* the door */
    ["#introEnter", function () { return doc.getElementById("introPractice") ? t("kt.enterSignIn") : t("kt.enterPractice"); }],
    ["#introPractice", "kt.enterPractice"], ["#introRestore", "kt.introRestore"], ["#introJoin", "kt.introJoin"],
    ["#doorDisplay", "kt.display"], ["#doorAbout", "kt.about"],
    ["#addPerson", "kt.addPerson"], ["#peopleList .row-key", "kt.personEdit"], ["#teamHours .row-key", "kt.personCard"], ["#repTx .row-key", "kt.receipt"], ["#repPeople .row-key", "kt.repPerson"], ["#learnTour", "kt.tour"], ["#learnNext", "kt.startLesson"],
    ["#schAdd", "kt.schAdd"], [".sch-chip", "kt.shiftOpen"], ["#schFillUsual", "kt.fillUsual"], ["#schFillLast", "kt.fillLast"], ["#schKeep", "kt.keepUsual"],
    ["[id^='eaWriteCom']", "kt.writeCom"], [".chip[data-f]", function (el) { return el.getAttribute("data-f") === "all" ? t("kt.tvAll") : t("kt.tvFilter"); }], ["#tvNew", "kt.tvNew"], ["[id^='tvPay-']", "kt.tvPay"],
    [".inv-tabs .inv-tab", "kt.tab"],
    /* the browser's Home */
    ["#nh-new", "kt.nhNew"], ["#nh-search", function (el) { return /clavis/i.test(el.textContent || "") ? t("kt.nhClavis") : t("kt.nhSearch"); }], ["#nh-hist", "kt.nhHist"], ["#nh-clear", "kt.nhClear"], [".nh-fx-k", "kt.fx"],
    /* the status panel */
    [".as-keys .key", "kt.practiceAs"],
    /* the reminders (Build 40) */
    [".rp-snz", "kt.snooze"], ["#alertsReminders [type='submit']", "kt.remAdd"]];
  /* the keys every dialog has, found by their words in the language shown */
  var LABELS = [["cancel", "kt.cancel"], ["close", "kt.close"], ["save", "kt.save"], ["gotIt", "kt.gotIt"], ["next", "kt.next"], ["remove", "kt.remove"],
    ["delete", "kt.delete"], ["edit", "kt.edit"], ["back", "kt.back"], ["rep.print", "kt.print"], ["home.open", "kt.needOpen"], ["learn.tour", "kt.tour"],
    ["clock.in", "kt.clockIn"], ["clock.out", "kt.clockOut"], ["clock.breakStart", "kt.breakStart"], ["clock.breakEnd", "kt.breakEnd"], ["home.clockKeys", "kt.clockKeys"],
    ["practice.reset", "kt.practiceReset"], ["practice.real", "kt.real"], ["receipt.print", "kt.receiptPrint"], ["home.readGuide", "kt.readGuide"],
    ["sch.approve", "kt.approve"], ["lockNow", "kt.lockNow"], ["learn.showMe", "learn.showMeTip"], ["sch.refuse", "kt.refuse"], ["learn.read", "kt.lessonRead"], ["learn.quiz", "kt.lessonQuiz"]];
  var byLabel = { lang: null, map: null };
  function labelMap() {
    if (byLabel.lang === E.lang && byLabel.map) return byLabel.map;
    var m = {};
    LABELS.forEach(function (x) { if (has(x[0])) { var w = low(t(x[0])); if (w && !m[w]) m[w] = x[1]; } });
    byLabel.lang = E.lang; byLabel.map = m; return m;
  }
  function said(v, el, nm) { if (!v) return ""; if (typeof v === "function") return txt(v(el, nm)); return has(v) ? txt(t(v)) : ""; }

  /* ---------- the name and the line of a key ---------- */
  /* a shift on the schedule shows only its hours: its name is its title, who and which day */
  var NAMES = [[".sch-chip", function (el) { return plain(el.getAttribute("title") || el.__tipTitle || ""); }]];
  function nameOf(el) {
    for (var i = 0; i < NAMES.length; i++) { var hit = false; try { hit = el.matches(NAMES[i][0]); } catch (e) { } if (hit) { var nm = NAMES[i][1](el); if (nm) return nm; } }
    var ls = lines(el); if (ls.length) return ls[0].length > 64 ? ls[0].slice(0, 62).replace(/\s+\S*$/, "") + "…" : ls[0];
    return plain(el.getAttribute("aria-label") || el.getAttribute("title") || el.__tipTitle || "");
  }
  function doesOf(el, nm) {
    var own = el.getAttribute("data-tip"); if (own) return txt(own);
    for (var i = 0; i < KINDS.length; i++) { var k = KINDS[i]; var hit = false; try { hit = el.matches(k[0]); } catch (e) { } if (hit) { var s = said(k[1], el, nm); if (s) return s; } }
    var lab = labelMap()[low(nm)]; if (lab) return t(lab);
    if (el.getAttribute("role") === "radio" || (el.parentElement && el.parentElement.classList.contains("seg"))) { var g = groupLabel(el); if (g) return t("kt.seg", { what: g }); }
    if (el.classList.contains("sel")) { var f = fieldLabel(el) || plain(el.getAttribute("aria-label")); return f ? t("kt.sel", { what: f }) : t("kt.selPlain"); }
    var r = roomNamed(nm); if (r && el.closest(".dock, .hm, .learn-tip-rooms")) return roomLine(r);
    var ti = plain(el.getAttribute("title") || el.__tipTitle || el.getAttribute("aria-label") || "");
    /* its title, when that says more than its words: "Alerts: what needs seeing to" under "Alerts" gives what follows the name */
    if (ti && low(ti).indexOf(low(nm)) === 0) { var rest = ti.slice(nm.length).replace(/^[\s:;,.·]+/, ""); if (rest) return rest.charAt(0).toUpperCase() + rest.slice(1); }
    else if (ti && low(ti) !== low(nm) && low(nm).indexOf(low(ti)) < 0) return ti;
    return "";
  }
  /* a key with words: {title: its name, line: what it does}; null when none is known */
  function tipOf(el) {
    /* a key of figures alone gives no tip (the calculator's digits), except the quick amounts of cash, which say what they do */
    var sums = false; try { sums = el.matches(".quick-cash .key"); } catch (e) { }
    if (!el || !(words(el) || sums)) return null;
    var nm = nameOf(el); if (!nm) return null;
    var line = doesOf(el, nm);
    return line ? { title: nm, line: line } : null;
  }
  E.keyTips = { tipOf: tipOf, nameOf: nameOf, doesOf: doesOf, plain: plain };
})();
