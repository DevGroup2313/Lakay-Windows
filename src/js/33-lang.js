/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 37: the language list, opened from the flag (Ingenium 8.72 and 8.45, modules/r441.js and r444.js; the parity list's items C2
   and F1, at the owner's word of 24 December 2026, "Port recommended items").
   Every flag key opens one list of Lakay's languages, so nobody has to press through them one by one: the top bar's, the welcome door's,
   and the one at the head of Before you begin (the terms), which had none. The flag shows the language in use (until Build 36 it showed
   the next one, a press at a time). The list opens beside its key: each language in its own words, with its name in the language in
   use beneath; the rows lie flat on the list's slab and rise under the pointer, and sink when pressed; the chosen language sits on a
   soft periwinkle seat, which glides to a new choice while its tick draws itself; the list says its words in the new language for a
   moment, and closes. A letter finds a language (E, F, K, or its name in the language in use); the arrows, Home and End move through
   it; Escape or Tab closes it, a press outside it too. Once a language is chosen, the flag turns like a coin. By Day and by Night in
   Lakay's own slab and periwinkle; under Calm, nothing moves (lakay.css).
   Build 41: eight languages (01-i18n.js, E.LANGS). As Ingenium's list, one column holds up to eight, two columns more than eight;
   the same letter again goes on to the next language it begins (E: English, then Español).
   Build 45 (1 January 2027), at the owner's word of 28 December 2026 ("British English and American English in every app's language
   chooser"): nine, with English (UK) and English (US), each under its own flag (E.CHOICES and E.code(), 01-i18n.js). Nine rows stay in
   one column, as the list the owner approved, and as Ingenium 8.99 keeps its nine. */
"use strict";
(function () {
  var U = E.util, h = U.h, t = E.t, ui = E.ui;
  var LANGS = (E.CHOICES || E.LANGS).slice();
  var NS = "http://www.w3.org/2000/svg";
  var pop = null, grid = null, seat = null, title = null, say = null, foot = null, from = null, fromId = "", shutT = 0, chooseT = [];
  var LAST = {};  /* the language each flag key last showed, by its id: a key drawn again just after a choice turns like a coin */
  var chosenAt = 0;

  function calm() {
    try { return document.documentElement.getAttribute("data-calm") === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
  }
  function said() { return t("lang.key", { name: t("lang." + E.code()) }); }
  function tick() {
    var svg = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 16 16"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
    p.setAttribute("d", "M3.5 8.4l3 3 6-6.6"); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "2.2"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    svg.appendChild(p); return svg;
  }

  /* ---------- a flag key: the flag of the language in use; pressed, the list opens beside it ---------- */
  ui.langKey = function (id, onLang, cls, named) {
    var now = E.code(), was = LAST[id], turn = !!was && was !== now && Date.now() - chosenAt < 2000;
    /* the flag; and, where the caller asks (Settings, since Build 41), the language's own name beside it */
    function face(l) { return named ? [ui.flag(l), h("span.lk-lang-n", { lang: E.htmlLang(l) }, t("lang." + l))] : [ui.flag(l)]; }
    /* dressed as a top bar key, or as the caller asks (the terms' flag is dressed as their tabs) */
    var k = h("button.lk-lang.lang." + (cls || "cl-key") + "#" + id, { type: "button", title: said(), "aria-label": said(),
      "aria-haspopup": "dialog", "aria-expanded": String(isOpen() && fromId === id), "aria-controls": "lkLangPop", translate: "no" }, face(turn && !calm() ? was : now));
    k.__onLang = onLang || null;
    if (isOpen() && fromId === id) k.setAttribute("data-no-tip", "");
    k.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (isOpen() && fromId === id) close(true); else open(k); });
    k.addEventListener("keydown", function (e) { if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !(isOpen() && fromId === id)) { e.preventDefault(); open(k); } });
    LAST[id] = now;
    /* drawn again just after a language was chosen in the list: the old flag turns edge on and comes round as the new one */
    if (turn && !calm()) {
      k.classList.add("lk-turn");
      setTimeout(function () { U.clear(k); face(now).forEach(function (n) { k.appendChild(n); }); }, 190);
      setTimeout(function () { k.classList.remove("lk-turn"); }, 460);
    }
    return k;
  };

  /* ---------- the list ---------- */
  function isOpen() { return !!(pop && !pop.hidden && !pop.classList.contains("lk-shut")); }
  function words() {
    title.textContent = t("language");
    say.textContent = t("lang.say", { app: E.appName() });
    foot.textContent = t("lang.foot", { app: E.appName() });
  }
  function build() {
    if (pop && pop.isConnected) return pop;
    title = h("div.lk-lp-title#lkLangPopT");
    say = h("p.lk-lp-say"); foot = h("p.lk-lp-foot");
    grid = h("div.lk-lp-grid", { role: "listbox", "aria-labelledby": "lkLangPopT" });
    pop = h("div#lkLangPop", { role: "dialog", "aria-labelledby": "lkLangPopT", translate: "no" },
      [h("div.lk-lp-head", null, [h("span.lk-lp-globe", { "aria-hidden": "true" }, U.icon("globe")), title]), say, grid, foot]);
    pop.hidden = true;
    grid.addEventListener("keydown", nav);
    grid.addEventListener("pointerdown", function (e) { var r = e.target.closest && e.target.closest(".lk-lp-row"); if (!r || (e.button != null && e.button !== 0)) return; r.classList.add("lk-down"); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) {
      grid.addEventListener(n, function () { Array.prototype.forEach.call(grid.querySelectorAll(".lk-down"), function (r) { r.classList.remove("lk-down"); }); });
    });
    document.body.appendChild(pop);
    return pop;
  }
  function plain(s) { try { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); } catch (e) { return String(s || "").toLowerCase(); } }
  /* the name under each: the language's name in the language in use (none under the language in use itself) */
  function second(c) { return c === E.code() ? "" : t("lang.in." + c); }
  function rows() {
    U.clear(grid);
    var cols = LANGS.length > 9 ? 2 : 1;
    grid.style.setProperty("--cols", String(cols)); pop.style.setProperty("--lp-w", (cols > 1 ? cols * 236 + 18 : 264) + "px");
    seat = h("span.lk-lp-seat", { "aria-hidden": "true" });
    grid.appendChild(seat);
    LANGS.forEach(function (c, i) {
      var on = c === E.code();
      var b = h("button.lk-lp-row", { type: "button", role: "option", "data-lang": c, lang: c, "aria-selected": String(on), tabindex: on ? "0" : "-1", style: "--i:" + i },
        [ui.flag(c), h("span.lk-lp-txt", null, [h("span.lk-lp-n", null, t("lang." + c)), h("span.lk-lp-e", null, second(c))]), h("span.lk-lp-tick", null, tick())]);
      b.__find = [t("lang." + c), t("lang.in." + c), E.dict && E.dict.en ? E.dict.en["lang.in." + c] : ""].map(plain);
      b.addEventListener("click", function () { choose(c); });
      grid.appendChild(b);
    });
  }
  function subs() {
    if (!grid) return;
    Array.prototype.forEach.call(grid.querySelectorAll(".lk-lp-row"), function (b) {
      var c = b.getAttribute("data-lang"), e = b.querySelector(".lk-lp-e"), s = second(c);
      if (e && e.textContent !== s) e.textContent = s;
      if (e) e.setAttribute("lang", E.code());
    });
  }
  /* the seat lies under the chosen row, and glides when the choice changes */
  function placeSeat(glide) {
    if (!seat) return;
    var on = grid.querySelector('.lk-lp-row[aria-selected="true"]'); if (!on) { seat.style.opacity = "0"; return; }
    if (!glide || calm()) seat.style.transition = "none";
    seat.style.width = on.offsetWidth + "px"; seat.style.height = on.offsetHeight + "px";
    seat.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)"; seat.style.opacity = "1";
    if (!glide || calm()) { void seat.offsetWidth; seat.style.transition = ""; }
  }
  /* beside its key: below it when there is room, else above it; never off the window */
  function place(k) {
    var r = k.getBoundingClientRect(), vw = window.innerWidth || document.documentElement.clientWidth, vh = window.innerHeight || document.documentElement.clientHeight;
    pop.style.maxHeight = ""; pop.style.visibility = "hidden"; pop.hidden = false; pop.classList.remove("lk-open", "lk-shut");
    var hgt = pop.offsetHeight, w = pop.offsetWidth, below = vh - r.bottom - 16, above = r.top - 16, up = hgt > below && above > below;
    /* Build 41: eight rows are taller than three. Where the room beside the key is too short, the list moves along the screen, over
       the key if need be, so that every row is seen whole (its scroll bar is never shown, so a row cut at its edge would hide the
       rest); only a window too short for the whole list gives it a height of its own, to be scrolled */
    if (hgt > vh - 16) { pop.style.maxHeight = Math.max(160, Math.floor(vh - 16)) + "px"; hgt = pop.offsetHeight; }
    var top = up ? Math.max(8, r.top - 8 - hgt) : Math.min(vh - 8 - hgt, r.bottom + 8), left = (r.left + r.width / 2 > vw / 2) ? r.right - w : r.left;
    left = Math.max(8, Math.min(vw - 8 - w, left));
    pop.style.top = Math.round(top) + "px"; pop.style.left = Math.round(left) + "px";
    pop.classList.toggle("lk-up", up);
    pop.style.transformOrigin = Math.round(Math.max(12, Math.min(w - 12, r.left + r.width / 2 - left))) + "px " + (up ? "100%" : "0");
    pop.style.visibility = "";
  }
  function keys() { return Array.prototype.slice.call(document.querySelectorAll(".lk-lang")); }
  /* the key the list belongs to: the one pressed, or the key drawn in its place once the page was drawn again in a new language */
  function live() { return from && from.isConnected ? from : document.getElementById(fromId); }
  function open(k) {
    build(); clearTimeout(shutT); chooseT.forEach(clearTimeout); chooseT = [];
    from = k; fromId = k.id;
    words(); rows(); place(k); placeSeat(false);
    if (!calm()) { void pop.offsetWidth; pop.classList.add("lk-open"); }
    keys().forEach(function (x) { x.setAttribute("aria-expanded", x === k ? "true" : "false"); });
    /* the key's name tip stands aside while its list is open, so it never lies over the list's head */
    if (E.nameTip) E.nameTip.hide();
    k.setAttribute("data-no-tip", "");
    setTimeout(function () {
      var on = grid.querySelector('[aria-selected="true"]') || grid.querySelector(".lk-lp-row");
      if (on && isOpen()) try { on.focus({ preventScroll: true }); } catch (e) { on.focus(); }
    }, 40);
  }
  /* closed, the keyboard goes back to the key that opened the list (or to the key drawn in its place) */
  function close(back) {
    if (!pop || pop.hidden) return;
    chooseT.forEach(clearTimeout); chooseT = [];
    keys().forEach(function (x) { x.setAttribute("aria-expanded", "false"); x.removeAttribute("data-no-tip"); });
    var k = live();
    if (back && k) try { k.focus({ preventScroll: true }); } catch (e) { }
    if (calm() || pop.classList.contains("lk-shut")) { pop.hidden = true; pop.classList.remove("lk-open", "lk-shut"); return; }
    pop.classList.remove("lk-open"); void pop.offsetWidth; pop.classList.add("lk-shut"); clearTimeout(shutT);
    shutT = setTimeout(function () { pop.hidden = true; pop.classList.remove("lk-shut"); }, 160);
  }
  /* a choice: the seat glides to it and its tick draws itself; Lakay takes the language and is drawn again in it; the list says its
     words in the new language for a moment, and closes */
  function choose(c) {
    if (!grid || !isOpen()) return;
    if (c === E.code()) { close(true); return; }
    Array.prototype.forEach.call(grid.querySelectorAll(".lk-lp-row"), function (r) {
      var on = r.getAttribute("data-lang") === c; r.setAttribute("aria-selected", String(on)); r.tabIndex = on ? 0 : -1;
    });
    placeSeat(true);
    var q = calm(), k = from;
    chooseT.push(setTimeout(function () {
      chosenAt = Date.now(); E.setLang(c);
      if (k && k.__onLang) { try { k.__onLang(); } catch (e) { console.error(e); } }
      if (isOpen()) { words(); subs(); placeSeat(false); }
    }, q ? 0 : 200));
    chooseT.push(setTimeout(function () { close(true); }, q ? 150 : 640));
  }
  ui.langList = { open: open, close: close, choose: choose, isOpen: isOpen };

  var typed = "", typedAt = 0;
  function nav(e) {
    var rs = Array.prototype.slice.call(grid.querySelectorAll(".lk-lp-row")); if (!rs.length) return;
    var i = rs.indexOf(document.activeElement), j = -1, cols = parseInt(grid.style.getPropertyValue("--cols"), 10) || 1;
    if (e.key === "ArrowDown") j = i < 0 ? 0 : Math.min(rs.length - 1, i + cols);
    else if (e.key === "ArrowUp") j = i < 0 ? 0 : Math.max(0, i - cols);
    else if (e.key === "ArrowRight") j = i < 0 ? 0 : Math.min(rs.length - 1, i + 1);
    else if (e.key === "ArrowLeft") j = i < 0 ? 0 : Math.max(0, i - 1);
    else if (e.key === "Home") j = 0; else if (e.key === "End") j = rs.length - 1;
    else if (e.key === "Tab") { e.preventDefault(); close(true); return; }
    else if (e.key && e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      /* a letter finds a language by its own name, its name in the language in use, or its English one; the same letter again goes on */
      var now = Date.now(); typed = (now - typedAt > 800 ? "" : typed) + plain(e.key); typedAt = now;
      var start = typed.length === 1 ? i + 1 : Math.max(0, i);
      for (var n = 0; n < rs.length; n++) {
        var r = rs[(start + n + rs.length) % rs.length];
        if (r.__find.some(function (f) { return f && f.indexOf(typed) === 0; })) { j = rs.indexOf(r); break; }
      }
    }
    if (j >= 0) { e.preventDefault(); rs.forEach(function (r, n) { r.tabIndex = n === j ? 0 : -1; }); rs[j].focus(); }
  }
  /* on the window, and first: so Escape reaches the list even over Before you begin, whose own keys listen there too */
  window.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) { e.stopPropagation(); e.preventDefault(); close(true); } }, true);
  document.addEventListener("pointerdown", function (e) {
    if (!isOpen()) return;
    var x = e.target; if (x && x.closest && (x.closest("#lkLangPop") || x.closest(".lk-lang"))) return;
    close(false);
  }, true);
  window.addEventListener("resize", function () { if (!isOpen()) return; var k = live(); if (k) { place(k); placeSeat(false); } else close(false); });
})();
