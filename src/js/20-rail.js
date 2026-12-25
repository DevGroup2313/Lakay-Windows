/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   The side rail, as Ingenium and Carpe Diem have it: bare emoji keys down the right edge, and a small key above them
   that lays them down. Since Build 14 it carries only the three keys the counter reaches for all day: Schedae (each
   person's sticky notes, 22-schedae.js), a new sale, and Price check (any item by name, code or barcode: its price and
   its stock, and a sale or a delivery from there). The rest moved to the top bar at the owner's request, so that the
   rail stays uncrowded: the reminders (orders, deliveries, bills; they ring when due; each person's own, sealed in the
   books) and what runs low now share the Alerts panel. Since Build 24, at the owner's request, the calculator (which
   floats and can be carried anywhere) is back on the rail, directly under the cart and over the notes, and the
   Sun and Moon key (day or night for the whole store) stands at the top of the rail; neither is in the top bar. */
"use strict";
(function () {
  var U = E.util, h = U.h, t = E.t, B = E.books, ui = E.ui;
  var R = E.rail = {};
  function snd(n) { if (E.sound) E.sound.play(n); }
  function pad() { return B.isOpen ? B.pad() : { thoughts: [], reminders: [] }; }
  function save(p, what) { return B.isOpen ? B.savePad(p, what).then(function () { R.refresh(); }) : Promise.resolve(); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function when(iso) { try { var d = new Date(iso); return d.toLocaleString(E.lang === "ht" ? "fr" : E.lang, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); } catch (e) { return iso; } }

  /* ---------- the rail ---------- */
  var KEYS = [["notes", "🗒️", "rail.notes"], ["calc", "", "rail.calc"], ["sale", "🛒", "rail.sale"], ["find", "🔎", "rail.find"], ["theme", "", "top.dayNight"]];
  function isNight() { return document.documentElement.getAttribute("data-theme") === "night"; }
  /* The calculator's own small picture (Build 24, at the owner's request: the abacus emoji was too colourful and could
     be read as something else, and Unicode has no calculator emoji). Drawn in Lakay's colours, at the size and with the
     soft shading of the emoji beside it: a pearl body on a periwinkle ledge, an indigo window with its figures, pale
     periwinkle keys and one periwinkle key for the sum. It looks the same on every device. */
  var calcN = 0;
  function calcGlyph(size) {
    var ns = "http://www.w3.org/2000/svg", id = "lkc" + (++calcN);
    function el(tag, a, kids) { var n = document.createElementNS(ns, tag); Object.keys(a).forEach(function (k) { n.setAttribute(k, a[k]); }); (kids || []).forEach(function (c) { n.appendChild(c); }); return n; }
    function grad(gid, x2, y2, stops) { return el("linearGradient", { id: gid, x1: "0", y1: "0", x2: x2, y2: y2 }, stops.map(function (st) { return el("stop", { offset: st[0], "stop-color": st[1] }); })); }
    var svg = el("svg", { viewBox: "0 0 36 36", width: String(size || 36), height: String(size || 36), "aria-hidden": "true", focusable: "false", class: "calc-glyph" }, [
      el("defs", {}, [
        grad(id + "b", "0", "1", [["0", "#ffffff"], ["1", "#e3e4f6"]]),
        grad(id + "s", "0", "1", [["0", "#2b2f7a"], ["1", "#1d2058"]]),
        grad(id + "k", "0", "1", [["0", "#eef0ff"], ["1", "#c9ccf2"]]),
        grad(id + "e", "0", "1", [["0", "#8d93e2"], ["1", "#5f67cc"]])])]);
    svg.appendChild(el("rect", { x: "5.6", y: "3.2", width: "24.8", height: "32", rx: "5.4", fill: "#7c82cf" }));
    svg.appendChild(el("rect", { x: "5.6", y: "1.6", width: "24.8", height: "32", rx: "5.4", fill: "url(#" + id + "b)", stroke: "#9da1d8", "stroke-width": ".8" }));
    svg.appendChild(el("rect", { x: "8.8", y: "5", width: "18.4", height: "8.2", rx: "2", fill: "url(#" + id + "s)" }));
    svg.appendChild(el("rect", { x: "15.2", y: "9.6", width: "9.8", height: "1.9", rx: ".95", fill: "#b9beff" }));
    var cols = [8.8, 15.7, 22.6], rows = [15.8, 20.1, 24.4, 28.7];
    rows.forEach(function (y, r) {
      cols.forEach(function (x, c) {
        var sum = r === 3 && c === 2;
        svg.appendChild(el("rect", { x: String(x), y: String(y + .55), width: "4.6", height: "3.2", rx: "1", fill: sum ? "#4a51b0" : "#a9ade0" }));
        svg.appendChild(el("rect", { x: String(x), y: String(y), width: "4.6", height: "3.2", rx: "1", fill: "url(#" + id + (sum ? "e" : "k") + ")" }));
      });
    });
    return svg;
  }
  R.calcGlyph = calcGlyph;
  /* On a phone the three keys would stand over the page, so a phone starts with them laid down: one press of the small
     key stands them up, and the device remembers the choice (the owner, 15 November 2026). A computer and a tablet start
     with them standing, as before. */
  function phone() { try { return !!(window.matchMedia && window.matchMedia("(max-width: 760px)").matches); } catch (e) { return false; } }
  R.isDown = function () { var pref = U.prefGet("railDown", ""); return pref ? pref === "1" : phone(); };
  R.build = function () {
    var down = R.isDown();
    var box = h("div#rail.rail" + (down ? ".down" : ""), { role: "toolbar", "aria-label": t("rail.label") });
    /* the new-sale key only for those who sell */
    var keys = KEYS.filter(function (k) { return k[0] !== "sale" || !B.isOpen || B.can("sell"); });
    keys.forEach(function (k, i) {
      /* the lamp shows the Sun by night (to bring the day) and the Moon by day */
      var emo = k[0] === "theme" ? (isNight() ? "☀️" : "🌙") : k[0] === "calc" ? calcGlyph(36) : k[1];
      var b = h("button.rail-btn#rail-" + k[0], { type: "button", title: t(k[2]), "aria-label": t(k[2]), onclick: function () { R.press(k[0], b); } },
        /* Build 37: on Windows 10, Microsoft's own drawing of the emoji (34-emoji-pics.js) */
        E.emojiPics ? E.emojiPics.dress(h("span", { "aria-hidden": "true" }, emo)) : h("span", { "aria-hidden": "true" }, emo));
      b.style.bottom = "calc(" + (52 + i * 56) + "px + env(safe-area-inset-bottom, 0px))";
      box.appendChild(b);
    });
    var chev = h("button#railChevron", { type: "button", title: t(down ? "rail.up" : "rail.down"), "aria-label": t(down ? "rail.up" : "rail.down"), "aria-expanded": String(!down), onclick: function () {
      U.prefSet("railDown", R.isDown() ? "0" : "1"); closePop(); R.refresh();
    } }, down ? "‹" : "›");
    chev.style.bottom = "calc(" + (52 + keys.length * 56) + "px + env(safe-area-inset-bottom, 0px))";
    box.appendChild(chev);
    setTimeout(R.badges, 0);
    return box;
  };
  R.refresh = function () { var old = document.getElementById("rail"); if (old) old.replaceWith(R.build()); };
  /* the reminders due by tonight; and the Alerts key's dot, which shows when anything waits and rings when a reminder is due */
  R.dueCount = function () {
    var p = pad(), end = new Date(); end.setHours(23, 59, 59, 999);
    return p.reminders.filter(function (r) { return !r.done && new Date(r.at).getTime() <= end.getTime(); }).length;
  };
  R.badges = function () {
    var a = document.getElementById("alertsBtn"); if (!a || !B.isOpen) return;
    var n = R.dueCount() + (ui.alerts ? ui.alerts().length : 0), dot = a.querySelector(".cnt"), now = Date.now();
    if (n && !dot) a.appendChild(h("span.cnt", { "aria-hidden": "true" })); else if (!n && dot) dot.remove();
    a.setAttribute("aria-label", t("top.alerts") + (n ? " (" + n + ")" : ""));
    a.classList.toggle("ringing", pad().reminders.some(function (r) { return !r.done && new Date(r.at).getTime() <= now; }));
    if (E.deskAlerts) E.deskAlerts.count(R.dueCount());   /* Build 40: the Mac's number on Lakay's icon in the Dock, kept in step */
  };
  R.press = function (k, b) {
    if (k === "calc") { closePop(); return calc.toggle(); }
    if (k === "theme") { closePop(); U.prefSet("theme", isNight() ? "day" : "night"); ui.applyLook(); ui.refreshTop(); snd("lamp"); var nb = document.getElementById("rail-theme"); if (nb) try { nb.focus({ preventScroll: true }); } catch (e) { } return; }
    if (k === "sale") { closePop(); return toSale(); }
    if (k === "notes") { closePop(); return E.schedae && E.schedae.toggle(); }
    if (pop && pop.__k === k) { closePop(); return; }
    openPop(k, b);
  };

  /* ---------- the panels that open beside a key ---------- */
  var pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; document.removeEventListener("pointerdown", outside, true); } }
  function outside(e) { if (pop && !pop.contains(e.target) && !(e.target.closest && e.target.closest(".rail-btn"))) closePop(); }
  function openPop(k, b) {
    closePop();
    pop = h("div.rail-pop", { role: "dialog", "aria-label": t("rail." + k) }); pop.__k = k;
    ({ find: findPanel })[k](pop);
    document.body.appendChild(pop);
    var r = b.getBoundingClientRect();
    pop.style.bottom = Math.max(12, window.innerHeight - r.bottom) + "px";
    setTimeout(function () { document.addEventListener("pointerdown", outside, true); }, 0);
    var f = pop.querySelector("input, textarea"); if (f) try { f.focus({ preventScroll: true }); } catch (e) { }
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && pop) { closePop(); } }, true);
  function head(icon, key) { return h("div.rp-head", null, [h("span.rp-emo", { "aria-hidden": "true" }, icon), h("h3", null, t(key))]); }

  /* 🔔 reminders: drawn in the Alerts panel (10-ui.js); again() draws them afresh after a change */
  function bellPanel(box, again) {
    again = again || function () { var b = document.getElementById("alertsBtn"); if (b) ui.alertsPanel(); };
    var p = pad();
    var text = h("input#remText", { type: "text", maxlength: "160", placeholder: t("rem.what"), autocomplete: "off" });
    var d = new Date(Date.now() + 3600000); d.setMinutes(0, 0, 0);
    var at = h("input#remWhen", { type: "datetime-local", value: d.getFullYear() + "-" + U.pad2(d.getMonth() + 1) + "-" + U.pad2(d.getDate()) + "T" + U.pad2(d.getHours()) + ":00" });
    var list = h("ul.rp-list"), tonight = new Date(); tonight.setHours(23, 59, 59, 999);
    /* Build 40 (parity item D6, Clavis's bell): a reminder that waits by tonight, as the Alerts key's dot counts them, can be put off
       for three days or a week, from its own time or from now, whichever is later; it rings again then */
    function snooze(r, days, key) {
      return h("button.key.sm.rp-snz", { type: "button", "data-days": String(days), onclick: function () {
        var q = pad(), to = null;
        q.reminders.forEach(function (x) { if (x.id === r.id) { to = new Date(Math.max(Date.parse(x.at) || 0, Date.now()) + days * 864e5); x.at = to.toISOString(); x.rung = false; } });
        if (!to) return;
        save(q, "reminder.snoozed").then(function () { snd("soft"); ui.toast(t("rem.snoozed", { t: when(to.toISOString()) })); again(); });
      } }, t(key));
    }
    p.reminders.slice().sort(function (a, b) { return a.at < b.at ? -1 : 1; }).forEach(function (r) {
      var late = !r.done && new Date(r.at).getTime() <= Date.now(), waits = !r.done && new Date(r.at).getTime() <= tonight.getTime();
      list.appendChild(h("li" + (r.done ? ".done" : "") + (late ? ".late" : ""), null, [
        h("button.rp-check", { type: "button", "aria-pressed": String(!!r.done), title: t("rem.done"), "aria-label": t("rem.done"), onclick: function () {
          var q = pad(); q.reminders.forEach(function (x) { if (x.id === r.id) x.done = !x.done; }); save(q, "reminder.done").then(again);
        } }, r.done ? "✓" : ""),
        h("div.rp-text", null, [h("span", null, r.text), h("small", null, when(r.at)),
          waits ? h("div.rp-snooze", null, [snooze(r, 3, "rem.snooze3"), snooze(r, 7, "rem.snooze7")]) : null]),
        h("button.rp-del", { type: "button", title: t("delete"), "aria-label": t("delete"), onclick: function () {
          var q = pad(); q.reminders = q.reminders.filter(function (x) { return x.id !== r.id; }); save(q, "reminder.deleted").then(again);
        } }, "×")]));
    });
    if (!p.reminders.length) list.appendChild(h("li.rp-none", null, t("rem.none")));
    var form = h("form.rp-form", { onsubmit: function (e) {
      e.preventDefault(); var v = text.value.trim(); if (!v || !at.value) return;
      var q = pad(); q.reminders.push({ id: uid(), text: v, at: new Date(at.value).toISOString(), done: false, rung: false });
      save(q, "reminder.added").then(function () { snd("sale"); again(); });
    } }, [text, h("div.rp-row", null, [at, h("button.key.primary.sm", { type: "submit" }, t("rem.add"))])]);
    box.appendChild(head("🔔", "rail.bell")); box.appendChild(list); box.appendChild(form);
    var desk = E.deskAlerts && E.deskAlerts.row(again); if (desk) box.appendChild(desk);   /* Build 40: the desktop alerts (36-desk-alerts.js) */
  }
  R.reminders = bellPanel;
  /* reminders ring when they come due */
  setInterval(function () {
    if (!B.isOpen) return;
    var p = pad(), now = Date.now(), rang = false;
    p.reminders.forEach(function (r) { if (!r.done && !r.rung && new Date(r.at).getTime() <= now) { r.rung = true; rang = true; ui.toast("🔔 " + r.text, "good"); } });
    if (rang) { snd("welcome"); save(p, "reminder.rang"); if (E.deskAlerts) E.deskAlerts.due(); } else R.badges();
  }, 20000);

  /* 🛒 a new sale: straight to the register, ready to scan */
  function toSale(id) {
    if (!B.isOpen) return;
    if (ui.current !== "register") ui.go("register");
    if (id && E.register && E.register.add) E.register.add(id);
    setTimeout(function () { var f = document.getElementById("regSearch"); if (f) try { f.focus(); } catch (e) { } }, 80);
    snd("page");
  }
  R.toSale = toSale;
  function stockWord(it) {
    if (it.stock <= 0) return h("span.rp-stock.out", null, t("find.out"));
    if (it.reorderAt !== null && it.reorderAt !== undefined && it.stock <= it.reorderAt) return h("span.rp-stock.low", null, t("find.low", { n: it.stock }));
    return h("span.rp-stock", null, t("find.in", { n: it.stock }));
  }
  function itemRow(it, keys) {
    return h("li.rp-item", null, [h("span.rp-emo", { "aria-hidden": "true" }, ui.catEmo(it.cat)),
      h("div.rp-text", null, [h("span", null, it.name), h("small", null, [h("b.rp-price", null, U.money(it.price)), " · ", stockWord(it)])]),
      h("div.rp-acts", null, keys)]);
  }
  /* 🔎 price check: any item by name, code or barcode */
  function findPanel(box, start) {
    var q = h("input#findQ", { type: "search", placeholder: t("find.what"), autocomplete: "off", spellcheck: "false", enterkeyhint: "search", value: start || "" });
    var list = h("ul.rp-list#findList");
    function draw() {
      var v = q.value.trim(), st = B.state(); U.clear(list);
      /* an exact code first (whatever form the scanner gives it in), then the names and codes that match (05-find.js) */
      var exact = v ? E.find.byCode(v).filter(function (id) { return !st.items[id].archived; }) : [];
      var ids = exact.concat(v ? E.find.search({ q: v, show: "active" }).filter(function (id) { return exact.indexOf(id) < 0; }) : []).slice(0, 8);
      var hits = ids.map(function (id) { return st.items[id]; });
      if (!v) { list.appendChild(h("li.rp-none", null, t("find.hint", { n: E.find.search({ show: "active" }).length }))); return; }
      if (!hits.length) {
        list.appendChild(h("li.rp-none", null, t("find.none")));
        /* Build 28: the words may go to Clavis, in Lakay's browser, but only when this key is pressed (32-browser.js) */
        if (E.web && E.web.search && B.can("web")) list.appendChild(h("li.rp-web", null, h("button.key.sm#findWeb", { type: "button", title: t("web.withClavisTip"),
          onclick: function () { var w = q.value.trim(); closePop(); E.web.search(w); } }, [U.icon("search"), t("web.withClavis")])));
        return;
      }
      hits.forEach(function (it) {
        list.appendChild(itemRow(it, [
          B.can("sell") ? h("button.key.sm.primary", { type: "button", title: t("find.sellTip"), onclick: function () { closePop(); toSale(it.id); } }, ["🛒 ", t("find.sell")]) : null,
          h("button.key.sm", { type: "button", title: t("find.openTip"), onclick: function () { closePop(); ui.go("inventory"); setTimeout(function () { if (E.inventory && E.inventory.open) E.inventory.open(it.id); }, 60); } }, t("find.open"))]));
      });
    }
    q.addEventListener("input", draw);
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); var first = list.querySelector(".rp-item .key.primary"); if (first) first.click(); } });
    var cam = E.scan.cameraKey(function (code) { q.value = code; draw(); });
    box.appendChild(head("🔎", "rail.find")); box.appendChild(h("div.rp-form.rp-find-row", null, [q, cam])); box.appendChild(list);
    draw();
  }
  /* a code scanned where no room takes it: Price check opens with it (23-scan.js) */
  R.showItem = function (code) {
    var b = document.getElementById("rail-find"); if (!b) return;
    if (!pop || pop.__k !== "find") openPop("find", b);
    var q = document.getElementById("findQ"); if (q) { q.value = code; q.dispatchEvent(new Event("input")); }
  };
  /* the badges follow the books: a sale or a delivery changes the stock */
  B.on("change", function () { setTimeout(R.badges, 0); });

  /* the calculator: it floats above the page and can be carried anywhere by its top */
  var calc = (function () {
    var win = null, cur = "0", toks = [], fresh = false, tape = [];
    function fmt(n) { if (!isFinite(n)) return t("calc.err"); var r = Math.round(n * 1e10) / 1e10; return String(r); }
    function evalToks(list) {
      var a = list.slice(), i;
      for (i = 1; i < a.length; i += 2) { if (a[i] === "×" || a[i] === "÷") { var v = a[i] === "×" ? a[i - 1] * a[i + 1] : a[i - 1] / a[i + 1]; a.splice(i - 1, 3, v); i -= 2; } }
      var out = a[0]; for (i = 1; i < a.length; i += 2) out = a[i] === "+" ? out + a[i + 1] : out - a[i + 1];
      return out;
    }
    function paint() {
      if (!win) return;
      win.querySelector(".calc-expr").textContent = toks.map(function (x) { return typeof x === "number" ? fmt(x) : " " + x + " "; }).join("");
      win.querySelector(".calc-val").textContent = cur;
      var tp = win.querySelector(".calc-tape"); U.clear(tp);
      tape.slice(-4).forEach(function (line) { tp.appendChild(h("button.calc-line", { type: "button", title: t("calc.reuse"), onclick: function () { cur = line.val; fresh = true; paint(); } }, line.text)); });
    }
    function press(k) {
      if (/^[0-9]$/.test(k)) { cur = (fresh || cur === "0") ? k : (cur.length < 16 ? cur + k : cur); fresh = false; }
      else if (k === ".") { if (fresh) { cur = "0."; fresh = false; } else if (cur.indexOf(".") < 0) cur += "."; }
      else if (k === "C") { cur = "0"; toks = []; fresh = false; }
      else if (k === "⌫") { cur = fresh ? "0" : (cur.length > 1 ? cur.slice(0, -1) : "0"); if (cur === "-") cur = "0"; }
      else if (k === "±") { cur = cur.charAt(0) === "-" ? cur.slice(1) : (cur === "0" ? "0" : "-" + cur); }
      else if (k === "%") { cur = fmt(parseFloat(cur) / 100); }
      else if ("+−×÷".indexOf(k) >= 0) {
        if (fresh && toks.length && typeof toks[toks.length - 1] !== "number") toks[toks.length - 1] = k === "−" ? "-" : k;
        else { toks.push(parseFloat(cur)); toks.push(k === "−" ? "-" : k); }
        fresh = true;
      } else if (k === "=") {
        if (!toks.length) return;
        toks.push(parseFloat(cur));
        var r = evalToks(toks), text = toks.map(function (x) { return typeof x === "number" ? fmt(x) : (x === "-" ? "−" : x); }).join(" ") + " = " + fmt(r);
        tape.push({ text: text, val: fmt(r) }); cur = fmt(r); toks = []; fresh = true; snd("soft");
      }
      paint();
    }
    var LAYOUT = [["C", "±", "%", "÷"], ["7", "8", "9", "×"], ["4", "5", "6", "−"], ["1", "2", "3", "+"], ["⌫", "0", ".", "="]];
    function build() {
      var grip = h("div.calc-grip", { title: t("calc.move") }, [h("span.calc-title", null, [calcGlyph(18), t("rail.calc")]), h("button.calc-x", { type: "button", "aria-label": t("close"), title: t("close"), onclick: close }, "×")]);
      var keys = h("div.calc-keys");
      LAYOUT.forEach(function (row) { row.forEach(function (k) {
        var cls = "button.calc-k" + ("+−×÷".indexOf(k) >= 0 ? ".op" : k === "=" ? ".eq" : k === "C" ? ".clr" : /[0-9.]/.test(k) ? "" : ".fn");
        keys.appendChild(h(cls, { type: "button", "aria-label": k, onclick: function () { press(k); } }, k));
      }); });
      var copy = h("button.key.sm.calc-copy", { type: "button", onclick: function () { E.clip.write(cur).then(function () { ui.toast(t("calc.copied"), "good"); }); } }, ["📋 ", t("calc.copy")]);
      win = h("div#calcWin.calc", { role: "dialog", "aria-label": t("rail.calc") }, [grip, h("div.calc-screen", null, [h("div.calc-expr"), h("div.calc-val", { "aria-live": "polite" }, "0")]), keys, h("div.calc-foot", null, [h("div.calc-tape"), copy])]);
      document.body.appendChild(win);
      var pos = null; try { pos = JSON.parse(U.prefGet("calcPos", "null")); } catch (e) { }
      var x = pos ? pos.x : window.innerWidth - 380, y = pos ? pos.y : Math.max(60, window.innerHeight - 560);
      move(x, y);
      drag(grip);
      paint();
    }
    function move(x, y) {
      var w = win.offsetWidth || 290, hh = win.offsetHeight || 460;
      x = Math.max(6, Math.min(x, window.innerWidth - w - 6)); y = Math.max(6, Math.min(y, window.innerHeight - hh - 6));
      win.style.left = x + "px"; win.style.top = y + "px"; return { x: x, y: y };
    }
    function drag(grip) {
      grip.addEventListener("pointerdown", function (e) {
        if (e.target.closest(".calc-x")) return;
        var r = win.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, last = null;
        win.classList.add("lifted"); try { grip.setPointerCapture(e.pointerId); } catch (x) { }
        function mv(ev) { last = move(ev.clientX - dx, ev.clientY - dy); }
        function up() { win.classList.remove("lifted"); grip.removeEventListener("pointermove", mv); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); if (last) U.prefSet("calcPos", JSON.stringify(last)); }
        grip.addEventListener("pointermove", mv); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
      });
    }
    function close() { if (win) { win.remove(); win = null; } }
    document.addEventListener("keydown", function (e) {
      if (!win) return;
      var tg = e.target, typing = tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.isContentEditable);
      if (typing && !win.contains(tg)) return;
      var map = { "*": "×", "x": "×", "/": "÷", "-": "−", "+": "+", "Enter": "=", "=": "=", "Backspace": "⌫", "Escape": "C", ",": ".", ".": ".", "%": "%" };
      var k = /^[0-9]$/.test(e.key) ? e.key : map[e.key];
      if (k) { e.preventDefault(); press(k); var b = win.querySelector('.calc-k[aria-label="' + k + '"]'); if (b) { b.classList.add("hit"); setTimeout(function () { b.classList.remove("hit"); }, 120); } }
    }, true);
    return { toggle: function () { if (win) close(); else { build(); snd("page"); } }, close: close, press: press, value: function () { return cur; } };
  })();
  R.calc = calc;

  /* the rail takes the place of the old round keys */
  ui.fabs = R.build;
  B.on("lock", function () { closePop(); calc.close(); });
})();
