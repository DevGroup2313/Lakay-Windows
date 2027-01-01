/* EMPORIUM | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   The shell: the menu, the rooms, dialogs, tips, messages, the look (Day, Night, Auto, text size, Calm), the idle lock,
   saving files and printing. */
"use strict";
(function () {
  var U = E.util, h = U.h, t = E.t, B = E.books;
  var ui = E.ui = {};

  /* ---------- the crest (09-crest.js): a still drawing for print and small places, a live one everywhere else ---------- */
  ui.seal = function (size, label) { return E.crest.flat(size, label); };
  ui.sealWrap = function (size, label) { return h("span.seal-wrap", null, ui.seal(size, label)); };
  ui.crest = function (size, o) { return E.crest.make(size, o); };
  /* a crest that is a key: it plays a flourish when pressed, then does its own job (if any) */
  ui.crestKey = function (size, o) {
    o = o || {};
    var c = ui.crest(size, { rise: o.rise });
    var b = h("button.crest-key" + (o.cls ? "." + o.cls : ""), { type: "button", title: o.title || E.appName(), "aria-label": o.label || o.title || E.appName(), onclick: function (e) {
      E.crest.play(c, o.flourish); if (o.onPress) o.onPress(e);
    } }, c);
    if (o.id) b.id = o.id;
    return b;
  };

  /* ---------- the look ---------- */
  ui.applyLook = function () {
    var root = document.documentElement, theme = U.prefGet("theme", "auto");
    var dark = theme === "night" || (theme === "auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
    root.setAttribute("data-theme", dark ? "night" : "day");
    root.setAttribute("data-size", U.prefGet("size", "m"));
    root.setAttribute("data-calm", U.prefGet("calm", "0"));
    root.setAttribute("data-fold", U.prefGet("fold", "0"));
    var look = E.custom && E.custom.look;
    root.setAttribute("data-palette", look && look.palette ? look.palette : "dawn");
    root.setAttribute("data-density", look && look.density === "comfortable" ? "comfortable" : "compact");
    try { document.title = E.appName ? E.appName() : "Lakay"; } catch (e) { }
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", dark ? "#12121c" : "#f5f4f8");
  };
  try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", ui.applyLook); } catch (e) { }

  /* ---------- emojis (drawn by the device's own emoji font; hidden from screen readers, the words carry the meaning) ---------- */
  ui.emo = function (ch, cls) { return h("span.emo" + (cls ? "." + cls : ""), { "aria-hidden": "true" }, ch); };
  ui.ROOM_EMO = { home: "🏠", register: "🛒", inventory: "📦", travel: "✈️", reports: "📊", team: "👥", schedule: "🗓️", earnings: "💰", web: "🌐", learn: "🎓", guide: "📖", settings: "⚙️", studio: "⚒️" };
  /* the departments' signs: no fruit or food as decoration (the owner, 13 November 2026), only what each one holds */
  ui.CAT_EMO = { music: "🎵", movies: "🎬", perfume: "🌸", grocery: "🧺", drinks: "🥤", food: "🍽️", services: "💱", other: "🛍️" };
  ui.catEmo = function (c) { return ui.CAT_EMO[c] || "🏷️"; };
  /* and their line drawings, set in the logo's periwinkle jewel (Build 15) */
  ui.CAT_ICON = { music: "disc", movies: "film", perfume: "bottle", grocery: "basket", drinks: "cup", food: "cloche", services: "swap", other: "tag" };
  ui.deptIcon = function (cat, cls) { return h("span.dept-jewel" + (cls ? "." + cls : ""), { "aria-hidden": "true" }, U.icon(ui.CAT_ICON[cat] || "tag")); };

  /* ---------- messages ---------- */
  /* act: an optional key inside the message, { label, fn } (Build 15: "No item has this code" offers to add it) */
  ui.toast = function (text, kind, act) {
    var box = document.getElementById("toasts");
    var n = h("div.toast" + (kind ? "." + kind : "") + (act ? ".has-act" : ""), { role: kind === "bad" ? "alert" : "status" }, [ui.emo({ bad: "⚠️", warn: "⚠️", good: "✅" }[kind] || "💬"), h("span", null, text),
      act ? h("button.key.sm.primary.toast-act", { type: "button", onclick: function () { n.remove(); act.fn(); } }, act.label) : null]);
    box.appendChild(n);
    setTimeout(function () { n.classList.add("going"); setTimeout(function () { n.remove(); }, 400); }, act ? 9000 : kind === "bad" ? 7000 : 4200);
    return n;
  };

  /* ---------- dialogs: focus stays inside, Esc closes, focus returns where it was ---------- */
  ui.dialog = function (o) {
    var back = document.activeElement, layer = h("div.layer"), closed = false;
    var titleId = U.uid("dt");
    var box = h("div.dialog" + (o.wide ? ".wide" : ""), { role: o.alert ? "alertdialog" : "dialog", "aria-modal": "true", "aria-labelledby": titleId });
    var head = h("div.dialog-head", null, [h("h2", { id: titleId }, [o.emoji ? ui.emo(o.emoji) : null, o.title]), o.noClose ? null : h("button.icon-key", { type: "button", "aria-label": t("close"), onclick: function () { close(); } }, U.icon("x"))]);
    var body = h("div.dialog-body", null, o.body);
    var foot = h("div.dialog-foot");
    function close(v) { if (closed) return; closed = true; document.removeEventListener("keydown", onKey, true); layer.remove(); if (back && back.focus) try { back.focus(); } catch (e) { } if (o.onClose) o.onClose(v); }
    (o.actions || []).forEach(function (a) {
      var b = h("button.key" + (a.kind ? "." + a.kind.split(" ").join(".") : ""), { type: "button", onclick: function () { if (a.onClick) { var r = a.onClick(close, b); if (r === false) return; } else close(); } }, [a.emoji ? ui.emo(a.emoji) : a.icon ? U.icon(a.icon) : null, a.label]);
      if (a.id) b.id = a.id; if (a.disabled) b.disabled = true;
      foot.appendChild(b);
    });
    function onKey(e) {
      if (e.key === "Escape" && !o.noClose) { e.preventDefault(); close(); return; }
      if (e.key === "Tab") {
        var f = $allFocusable(box); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener("keydown", onKey, true);
    box.appendChild(head); box.appendChild(body); if (o.actions && o.actions.length) box.appendChild(foot);
    layer.appendChild(box); document.body.appendChild(layer);
    setTimeout(function () { var f = o.focus ? box.querySelector(o.focus) : $allFocusable(body)[0] || $allFocusable(foot)[0]; if (f) U.focusSoon(f, box); }, 30);
    return { close: close, box: box, body: body, foot: foot };
  };
  function $allFocusable(root) {
    return Array.prototype.filter.call(root.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'), function (n) { return !n.disabled && n.offsetParent !== null; });
  }
  /* A question with two answers, in plain words. Resolves true or false. */
  ui.confirm = function (title, text, yes, kind) {
    return new Promise(function (res) {
      var answered = false;
      ui.dialog({ title: title, alert: true, body: h("p", null, text),
        actions: [{ label: t("cancel"), onClick: function (c) { answered = true; c(); res(false); } },
                  { label: yes, kind: kind || "primary", onClick: function (c) { answered = true; c(); res(true); } }],
        onClose: function () { if (!answered) res(false); } });
    });
  };

  /* ---------- tips: a small key beside a control, which opens a short explanation ---------- */
  ui.tip = function (key) {
    var b = h("button.tip-key", { type: "button", "aria-label": t("tip") + ": " + t(key + ".t"), title: t("tip") }, ui.emo("💡"));
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      ui.dialog({ title: t(key + ".t"), emoji: "💡", body: [h("p.tip-text", null, t(key + ".b")), ui.readAloud(t(key + ".t") + ". " + t(key + ".b"))],
        actions: [{ label: t("gotIt"), kind: "primary" }] });
    });
    return b;
  };
  ui.readAloud = function (text) {
    if (!("speechSynthesis" in window)) return null;
    return h("button.key.small", { type: "button", onclick: function () {
      try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.lang = E.voiceLang ? E.voiceLang() : "en-US"; speechSynthesis.speak(u); } catch (e) { }
    } }, [ui.emo("🔊"), t("readAloud")]);
  };

  /* ---------- form fields ---------- */
  ui.field = function (labelKey, input, opt) {
    opt = opt || {};
    var id = input.id || (input.id = U.uid("f"));
    var label = h("label", { for: id }, [E.has(labelKey) ? t(labelKey) : labelKey, opt.required ? h("span.req", { "aria-hidden": "true" }, " *") : null]);
    var hint = opt.hint ? h("p.hint", { id: id + "-h" }, opt.hint) : null;
    if (hint) input.setAttribute("aria-describedby", id + "-h");
    var errN = h("p.err", { id: id + "-e", role: "alert" });
    /* opt.after: a key that stands beside the field, such as the camera beside a barcode (Build 15) */
    var box = opt.after ? h("div.field-row", null, [input, opt.after]) : input;
    return h("div.field" + (opt.cls ? "." + opt.cls : ""), null, [h("div.label-row", null, [label, opt.tip ? ui.tip(opt.tip) : null]), box, hint, errN]);
  };
  ui.fieldError = function (input, text) {
    var e = document.getElementById(input.id + "-e"); if (!e) return;
    e.textContent = text || "";
    if (text) { input.setAttribute("aria-invalid", "true"); input.focus(); } else input.removeAttribute("aria-invalid");
  };
  ui.input = function (attrs) { return h("input", Object.assign({ type: "text", autocomplete: "off", spellcheck: "false" }, attrs || {})); };
  /* A chooser drawn by the app itself: a key that shows the choice, and a list that opens under it. It behaves like a
     select for the code that reads it (.value, and a "change" event), and is worked by keyboard as a list box. */
  ui.select = function (options, value, attrs) {
    attrs = attrs || {};
    var cur = String(value === undefined || value === null ? (options[0] ? options[0][0] : "") : value);
    if (!options.some(function (o) { return String(o[0]) === cur; }) && options[0]) cur = String(options[0][0]);
    var text = h("span.sel-text");
    var btn = h("button.sel", Object.assign({ type: "button", "aria-haspopup": "listbox", "aria-expanded": "false" }, attrs), [text, h("span.sel-chev", { "aria-hidden": "true" }, U.icon("chevron"))]);
    function label() { var o = options.filter(function (x) { return String(x[0]) === cur; })[0]; text.textContent = o ? o[1] : ""; }
    Object.defineProperty(btn, "value", { get: function () { return cur; }, set: function (v) { cur = String(v); label(); } });
    btn.options = options;
    var pop = null, active = -1;
    function close(focus) { if (!pop) return; pop.remove(); pop = null; btn.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", outside, true); window.removeEventListener("resize", place); if (focus) btn.focus(); }
    function outside(e) { if (pop && !pop.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(false); }
    function place() { if (!pop) return; var r = btn.getBoundingClientRect(), H = pop.offsetHeight, below = window.innerHeight - r.bottom;
      pop.style.minWidth = r.width + "px"; pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pop.offsetWidth - 8)) + "px";
      pop.style.top = (below < H + 12 && r.top > below ? Math.max(8, r.top - H - 6) : r.bottom + 6) + "px"; }
    function choose(i) { var o = options[i]; if (!o) return; var changed = String(o[0]) !== cur; cur = String(o[0]); label(); close(true);
      if (changed) { btn.dispatchEvent(new Event("input", { bubbles: true })); btn.dispatchEvent(new Event("change", { bubbles: true })); } }
    function mark(i) { active = Math.max(0, Math.min(options.length - 1, i)); Array.prototype.forEach.call(pop.children, function (n, k) { n.classList.toggle("active", k === active); });
      var n = pop.children[active]; if (n) { btn.setAttribute("aria-activedescendant", n.id); n.scrollIntoView({ block: "nearest" }); } }
    function open() {
      if (pop) return close(true);
      var id = btn.id || (btn.id = U.uid("sel"));
      pop = h("div.sel-pop", { role: "listbox", id: id + "-list", "aria-labelledby": id });
      options.forEach(function (o, i) {
        pop.appendChild(h("div.sel-opt", { role: "option", id: id + "-o" + i, "aria-selected": String(String(o[0]) === cur), onclick: function () { choose(i); },
          onpointermove: function () { if (active !== i) mark(i); } }, [h("span.sel-tick", { "aria-hidden": "true" }, "✓"), h("span", null, o[1])]));
      });
      document.body.appendChild(pop); btn.setAttribute("aria-expanded", "true"); btn.setAttribute("aria-controls", pop.id);
      place(); mark(Math.max(0, options.findIndex(function (o) { return String(o[0]) === cur; })));
      setTimeout(function () { document.addEventListener("pointerdown", outside, true); }, 0); window.addEventListener("resize", place);
    }
    btn.addEventListener("click", open);
    btn.addEventListener("keydown", function (e) {
      var k = e.key;
      if (!pop && (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || k === " ")) { e.preventDefault(); open(); return; }
      if (!pop) return;
      if (k === "ArrowDown") { e.preventDefault(); mark(active + 1); } else if (k === "ArrowUp") { e.preventDefault(); mark(active - 1); }
      else if (k === "Home") { e.preventDefault(); mark(0); } else if (k === "End") { e.preventDefault(); mark(options.length - 1); }
      else if (k === "Enter" || k === " ") { e.preventDefault(); choose(active); } else if (k === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (k === "Tab") close(false);
      else if (k.length === 1) { var q = U.norm(k), j = options.findIndex(function (o, i) { return i > active && U.norm(o[1]).indexOf(q) === 0; });
        if (j < 0) j = options.findIndex(function (o) { return U.norm(o[1]).indexOf(q) === 0; }); if (j >= 0) mark(j); }
    });
    label();
    return btn;
  };
  /* A file is chosen with one of the app's own keys; the browser's grey box stays hidden. */
  ui.filePick = function (o) {
    var input = h("input", { type: "file", id: o.id, accept: o.accept || "", tabindex: "-1", "aria-hidden": "true" });
    var name = h("span.file-name", null, o.none);
    var key = h("button.key", { type: "button", id: o.keyId || null, onclick: function () { input.click(); } }, [ui.emo(o.emoji || "📂"), o.label]);
    input.addEventListener("change", function () { var f = input.files && input.files[0]; if (!f) return; name.textContent = f.name; name.classList.add("chosen"); if (o.onFile) o.onFile(f, input); });
    return h("div.filepick", null, [input, key, name]);
  };
  ui.seg = function (options, value, onChange, label) {
    var g = h("div.seg", { role: "radiogroup", "aria-label": label || "" });
    options.forEach(function (o) {
      var b = h("button", { type: "button", role: "radio", "aria-checked": String(o[0] === value), "data-v": o[0] }, [o[2] ? U.icon(o[2]) : null, o[1]]);
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(g.children, function (x) { x.setAttribute("aria-checked", String(x === b)); });
        onChange(o[0]);
      });
      g.appendChild(b);
    });
    return g;
  };

  /* ---------- saving files and printing ---------- */
  ui.saveFile = function (name, mime, text) {
    var bytes = typeof text === "string" ? U.TE.encode(text) : text;
    try {
      if (window.pywebview && window.pywebview.api && window.pywebview.api.save_file) {
        return window.pywebview.api.save_file(name, mime, U.b64e(bytes)).then(function (r) { return r !== false; });
      }
      if (window.EmporiumHost && window.EmporiumHost.saveFile) { window.EmporiumHost.saveFile(name, mime, U.b64e(bytes)); return Promise.resolve(true); }
    } catch (e) { }
    var url = URL.createObjectURL(new Blob([bytes], { type: mime })), a = h("a", { href: url, download: name });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
    return Promise.resolve(true);
  };
  ui.print = function (node) {
    var p = document.getElementById("print"); U.clear(p); p.appendChild(node);
    document.documentElement.classList.add("printing");
    setTimeout(function () {
      try { window.print(); } catch (e) { }
      setTimeout(function () { document.documentElement.classList.remove("printing"); U.clear(p); }, 500);
    }, 60);
  };

  /* ---------- the shell, after Ingenium's (the side menu of plain words) with Carpe Diem's capsule of top keys ---------- */
  var GROUPS = [["nav.g.store", [["home", "home"], ["register", "register"], ["inventory", "box"], ["travel", "plane"], ["reports", "chart"], ["team", "people"], ["schedule", "calendar"], ["earnings", "coins"]]],
                /* Build 28: Lakay's own browser, with Clavis inside it (32-browser.js); Clavis has its own entry beside it (her answer, 17
                   December): the browser, with Clavis's tab in front */
                ["nav.g.web", [["web", "globe"], ["clavis", "key"]]],
                ["nav.g.learn", [["learn", "cap"], ["guide", "book"], ["settings", "gear"]]],
                ["nav.g.owner", [["studio", "edit"]]]];
  ui.rooms = {};
  ui.current = null;
  /* Build 37: each group of the side menu folds away, as Ingenium's do (Ingenium 8.25, 8.27 and 8.39, modules/r431.js): the
     group's name is a key with a chevron that turns; pressed, it puts the group's rooms away or shows them again, and a small
     periwinkle dot stands for each room put away (Ingenium's are amethyst). Each group stays as it is left, on this device; going
     to a room in a folded group opens it. Only the wide menu folds its groups: the narrow menu and a small screen show no names,
     so there every room stays in view. */
  function groupFolded(id) { return U.prefGet("grp." + id, "0") === "1"; }
  function groupKey(id, n) {
    var dots = h("span.grp-dots", { "aria-hidden": "true" });
    for (var i = 0; i < n; i++) dots.appendChild(h("i"));
    return h("button.grp-label.grp-fold", { type: "button", "data-grp": id, "aria-expanded": String(!groupFolded(id)), title: t("menu.grpFold", { g: t(id) }),
      onclick: function () { U.prefSet("grp." + id, groupFolded(id) ? "0" : "1"); paintGroup(document.querySelector("nav.dock"), id, true); } },
      [h("span.grp-name", null, t(id)), h("span.grp-chev", { "aria-hidden": "true" }, "▾"), dots]);
  }
  function paintGroup(dock, id, glide) {
    if (!dock) return;
    var key = dock.querySelector('.grp-fold[data-grp="' + id + '"]'); if (!key) return;
    var folded = groupFolded(id);
    key.setAttribute("aria-expanded", String(!folded));
    Array.prototype.forEach.call(dock.querySelectorAll('.nav-btn[data-grp="' + id + '"]'), function (b, i) {
      b.classList.toggle("grp-folded", folded); b.classList.remove("grp-unfold"); b.style.animationDelay = "";
      if (!folded && glide) { void b.offsetWidth; b.classList.add("grp-unfold"); b.style.animationDelay = (i * 0.035) + "s"; }
    });
  }
  ui.groupOf = function (room) { for (var i = 0; i < GROUPS.length; i++) for (var j = 0; j < GROUPS[i][1].length; j++) if (GROUPS[i][1][j][0] === room) return GROUPS[i][0]; return null; };
  ui.shell = function () {
    var app = document.getElementById("app"); U.clear(app);
    var st = B.state();
    var folded = U.prefGet("fold", "0") === "1";
    var fold = h("button.cl-chev#navFold", { type: "button", "aria-label": t("menu.fold"), title: t("menu.fold"), "aria-expanded": String(!folded), onclick: function () {
      var f = U.prefGet("fold", "0") === "1" ? "0" : "1"; U.prefSet("fold", f); ui.applyLook(); fold.textContent = f === "1" ? "›" : "‹"; fold.setAttribute("aria-expanded", String(f !== "1"));
    } }, folded ? "›" : "‹");
    var sealNode = ui.crest(36);
    var brand = h("button.brand#brandSeal", { type: "button", title: E.appName() + " · " + t("room.home"), "aria-label": t("room.home"), onclick: function () {
      E.crest.play(sealNode, "burst"); ui.go("home");
    } }, [sealNode, h("span.bname", null, [h("span.wordmark", null, E.appName()), h("span.storename" + (B.mode === "practice" ? ".practice" : ""), null, st.settings.storeName)])]);
    var dock = h("nav.dock", { "aria-label": t("menu") }, [h("div.dock-brand", null, [brand, fold])]);
    GROUPS.forEach(function (g) {
      var mine = g[1].filter(function (r) { return ui.allowed(r[0]); });
      if (!mine.length) return;
      dock.appendChild(groupKey(g[0], mine.length));
      mine.forEach(function (r) {
        dock.appendChild(h("button.nav-btn", { type: "button", "data-room": r[0], "data-grp": g[0], title: t("room." + r[0]), onclick: function () { ui.go(r[0]); } },
          [U.icon(r[1]), h("span.long", null, t("room." + r[0]))]));
      });
    });
    GROUPS.forEach(function (g) { paintGroup(dock, g[0], false); });
    var main = h("main#room.main", { tabindex: "-1" });
    app.appendChild(h("div.shell", null, [dock, main]));
    app.appendChild(ui.cluster());
    app.appendChild(ui.fabs());
    ui.go(location.hash.replace("#", "") || "home", true);
  };
  /* the rooms each person may open: the owner, every one; the people, those their access opens */
  ui.allowed = function (room) {
    if (room === "register" || room === "travel") return B.can("sell");
    if (room === "reports") return B.can("reports");
    if (room === "web" || room === "clavis") return B.can("web");
    if (room === "settings") return B.can("owner");
    /* Build 24: the Author Studio is the owner's alone, in the store's own books. The practice store opens with no
       sign-in (on the website too, for anyone who visits), so the Studio is neither shown nor opened there. */
    if (room === "studio") return B.can("owner") && B.mode !== "practice";
    return true;
  };
  ui.go = function (room, quiet) {
    /* Build 28: Clavis's entry is the browser with Clavis's own tab in front (32-browser.js) */
    var clavis = room === "clavis" && ui.allowed("clavis"); if (clavis) room = "web";
    if (!ui.rooms[room] || !ui.allowed(room)) room = "home";
    ui.current = room;
    if (location.hash !== "#" + room) history.replaceState(null, "", "#" + room);
    Array.prototype.forEach.call(document.querySelectorAll(".nav-btn[data-room]"), function (b) {
      if (b.getAttribute("data-room") === room) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    /* Build 37: going to a room opens its group, if it was folded away (a room drawn again, quiet, leaves the groups as they are) */
    var grp = ui.groupOf(room);
    if (!quiet && grp && groupFolded(grp)) { U.prefSet("grp." + grp, "0"); paintGroup(document.querySelector("nav.dock"), grp, true); }
    var main = document.getElementById("room"); if (!main) return;
    U.clear(main);
    /* a room may say what a scanned code does there (the Register adds it, Inventory opens it): 23-scan.js */
    ui.onScan = null;
    ui.rooms[room](main);
    /* Build 28: the browser fills the window; its sites need the whole room, so it has no tip strip and no footer */
    if (room !== "web") ui.roomFoot(main, !quiet);
    /* Build 44: The page lays its changes on the room just drawn (16b-page.js) */
    if (E.page && E.page.drawn) E.page.drawn(room);
    if (E.web && E.web.seen) E.web.seen();
    if (clavis && E.web && E.web.engineShow) E.web.engineShow("");
    if (!quiet && E.sound) E.sound.play("page");
    if (!quiet) { try { main.focus({ preventScroll: true }); } catch (e) { } window.scrollTo(0, 0); }
  };
  ui.refresh = function () { if (ui.current && document.getElementById("room")) { var y = window.scrollY; ui.go(ui.current, true); window.scrollTo(0, y); } };
  /* changes from the other devices came in by the relays (Build 26): the top bar always, and the room as well when that
     takes nothing away from anyone: not while a field is being typed in, not under an open window, never at the Register */
  ui.afterRelay = function () {
    ui.refreshTop();
    var a = document.activeElement, room = document.getElementById("room");
    var typing = a && room && room.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    /* Build 28: nor in the browser, where a site is open (the browser draws the store's sites again itself) */
    if (!typing && !document.querySelector(".layer .dialog") && ui.current !== "register" && ui.current !== "web") ui.refresh();
  };
  /* The end of every room: its tip (Build 17, 24-learn.js; fresh: a new visit shows the next one), then the footer. */
  ui.roomFoot = function (main, fresh) {
    var tip = E.learn && E.learn.tipStrip ? E.learn.tipStrip(ui.current, fresh) : null;
    if (tip) main.appendChild(tip);
    main.appendChild(ui.footer());
  };
  /* A room's head: Ingenium's page title, its tip, the room's own keys on the right, and a plain lede below. A room
     with a tour also has its Show me key (Build 17). */
  ui.roomHead = function (titleKey, tipKey, right) {
    var room = titleKey.replace("room.", "");
    var show = E.learn && E.learn.showKey ? E.learn.showKey(room) : null;
    if (show) right = (right ? [].concat(right) : []).concat([show]);
    return h("div.room-intro", null, [
      h("div.room-head", null, [h("div.room-title", null, [h("h1.page-title", null, t(titleKey)), tipKey ? ui.tip(tipKey) : null]), right ? h("div.room-tools", null, right) : null]),
      E.has("lede." + room) ? h("p.lede", null, t("lede." + room)) : null]);
  };
  /* The foot of every page, as in Ingenium and the rest of the Offline Project: the emblem, the name, the maker. */
  ui.footer = function () {
    return h("footer.app-foot", null, [ui.crestKey(18, { cls: "foot-crest", title: t("top.about"), flourish: "turn", onPress: function () { setTimeout(ui.about, 380); } }), h("span", null, E.appName()), h("span.sep", { "aria-hidden": "true" }, "·"), h("span", null, E.tagline()),
      h("span.sep", { "aria-hidden": "true" }, "·"), h("span", null, t("foot.made")), h("span.sep", { "aria-hidden": "true" }, "·"), h("span", null, "© 2026 Yannie D. Forest. " + t("foot.rights"))]);
  };

  /* ---------- the flags of the languages, drawn so that they look the same on every device (since Build 41, the five newer ones as
     Ingenium draws them, modules/r441.js) ---------- */
  var FLAGS = {
    /* Build 45: English is two, English (UK) under the Union flag (drawn as the family's lists draw it, Clavis 224 and Ingenium 8.99)
       and English (US) under the flag Lakay showed for English until now */
    en: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40"><clipPath id="lkFlagUk"><path d="M30,20h30v20zv20h-30zh-30v-20zv-20h30z"/></clipPath><rect width="60" height="40" fill="#012169"/><path d="M0,0L60,40M60,0L0,40" stroke="#fff" stroke-width="8"/><path d="M0,0L60,40M60,0L0,40" clip-path="url(#lkFlagUk)" stroke="#C8102E" stroke-width="5.4"/><path d="M30,0v40M0,20h60" stroke="#fff" stroke-width="13.3"/><path d="M30,0v40M0,20h60" stroke="#C8102E" stroke-width="8"/></svg>',
    "en-US": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="20" fill="#b22234"/><path d="M0 2.31h30M0 5.38h30M0 8.46h30M0 11.54h30M0 14.62h30M0 17.69h30" stroke="#fff" stroke-width="1.54"/><rect width="13" height="10.77" fill="#3c3b6e"/><g fill="#fff"><circle cx="2.2" cy="1.8" r=".55"/><circle cx="4.9" cy="1.8" r=".55"/><circle cx="7.6" cy="1.8" r=".55"/><circle cx="10.3" cy="1.8" r=".55"/><circle cx="3.5" cy="3.9" r=".55"/><circle cx="6.2" cy="3.9" r=".55"/><circle cx="8.9" cy="3.9" r=".55"/><circle cx="2.2" cy="6" r=".55"/><circle cx="4.9" cy="6" r=".55"/><circle cx="7.6" cy="6" r=".55"/><circle cx="10.3" cy="6" r=".55"/><circle cx="3.5" cy="8.1" r=".55"/><circle cx="6.2" cy="8.1" r=".55"/><circle cx="8.9" cy="8.1" r=".55"/></g></svg>',
    fr: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#ffffff"/><rect x="20" width="10" height="20" fill="#ef4135"/></svg>',
    ht: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="10" fill="#00209f"/><rect y="10" width="30" height="10" fill="#d21034"/><rect x="10.5" y="6.2" width="9" height="7.6" rx=".8" fill="#ffffff"/><path d="M15 12.6V8.9M13.4 9.7l1.6-1.1 1.6 1.1M12.4 12.8h5.2" fill="none" stroke="#1d7a3c" stroke-width=".8" stroke-linecap="round"/></svg>',
    es: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/><rect x="7.3" y="6.6" width="5" height="1" rx=".4" fill="#AD1519"/><path d="M7.6 7.9h4.4v2.6c0 1.3-1 2.1-2.2 2.1s-2.2-.8-2.2-2.1z" fill="#AD1519"/><path d="M9.8 7.9h2.2v2.6c0 1.3-1 2.1-2.2 2.1z" fill="#C8B100"/></svg>',
    pt: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="20" fill="#009C3B"/><path d="M15 2.4 27.4 10 15 17.6 2.6 10z" fill="#FFDF00"/><circle cx="15" cy="10" r="4.5" fill="#002776"/><path d="M10.7 9.1c3-.6 6.2-.1 8.8 1.6l-.3.8c-2.5-1.6-5.6-2.1-8.4-1.5z" fill="#fff"/></svg>',
    it: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="10" height="20" fill="#009246"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#CE2B37"/></svg>',
    nl: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="6.67" fill="#AE1C28"/><rect y="6.67" width="30" height="6.66" fill="#fff"/><rect y="13.33" width="30" height="6.67" fill="#21468B"/></svg>',
    de: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="6.67" fill="#000"/><rect y="6.67" width="30" height="6.66" fill="#DD0000"/><rect y="13.33" width="30" height="6.67" fill="#FFCE00"/></svg>'
  };
  ui.flag = function (code) {
    var doc = new DOMParser().parseFromString(FLAGS[code] || FLAGS.en, "image/svg+xml"), svg = document.importNode(doc.documentElement, true);
    svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
    return h("span.flag", null, svg);
  };

  /* ---------- the top keys: Carpe Diem's floating capsule ---------- */
  ui.doorBar = function (onLang) {
    return h("div#doorBar.cl-cluster.door-bar", { role: "toolbar", "aria-label": t("top.tools") }, [
      h("button.cl-key#doorDisplay", { type: "button", title: t("top.display"), onclick: ui.displayPanel }, t("top.display")),
      h("button.cl-key#doorAbout", { type: "button", title: t("top.about"), onclick: ui.about }, t("top.about")),
      h("button.cl-key#doorRefresh", { type: "button", title: t("top.refreshTip"), onclick: ui.refreshApp }, t("top.refresh")),
      h("button.cl-key#doorReset", { type: "button", title: t("reset.tip"), onclick: function () { E.door.reset(); } }, t("reset.h")),
      /* Build 37: the flag of the language in use; pressed, the list of every language opens beside it (33-lang.js) */
      ui.langKey("doorLang", function () { if (onLang) onLang(); })]);
  };
  ui.cluster = function () {
    var practice = B.mode === "practice", folded = U.prefGet("barFold", "0") === "1";
    var c = h("div#topCluster.cl-cluster" + (folded ? ".folded" : ""), { role: "toolbar", "aria-label": t("top.tools") });
    var fold = h("button.cl-fold#barFold", { type: "button", "aria-label": t("top.fold"), title: t("top.fold"), "aria-expanded": String(!folded), onclick: function () {
      var f = !c.classList.contains("folded"); c.classList.toggle("folded", f); U.prefSet("barFold", f ? "1" : "0"); fold.textContent = f ? "‹" : "›"; fold.setAttribute("aria-expanded", String(!f));
    } }, folded ? "‹" : "›");
    var alertsN = ui.alerts().length + (E.rail && E.rail.dueCount ? E.rail.dueCount() : 0);
    c.appendChild(fold);
    var me = B.user, sh = me ? B.openShift(me.id) : null, clockCls = sh ? (B.onBreak(sh) ? ".onbreak" : ".onclock") : "";
    var who = me ? me.name.split(" ")[0] : "";
    c.appendChild(h("button.cl-key#statusPill" + (practice ? ".practice" : "") + clockCls, { type: "button", title: (practice ? t("practice.pillTip") + " · " : "") + t("status.tip"), onclick: ui.statusPanel },
      [h("span.pdot", { "aria-hidden": "true" }), h("span.nm", null, practice ? (B.isOwner() ? t("practice.pill") : t("practice.pill") + " · " + who) : who || t("status.h"))]));
    /* devices in step (Build 26): the relays' sign, when this device is connected to them */
    var relaySign = !practice && E.relay && E.relay.sign ? E.relay.sign() : null;
    if (relaySign) c.appendChild(relaySign);
    c.appendChild(h("button.cl-key#alertsBtn", { type: "button", title: t("top.alertsTip"), "aria-label": t("top.alerts") + (alertsN ? " (" + alertsN + ")" : ""), onclick: ui.alertsPanel },
      [t("top.alerts"), alertsN ? h("span.cnt", { "aria-hidden": "true" }) : null]));
    /* Build 28: the browser (her answer, 17 December 2026: from both the side menu and the capsule). She asked to see both looks and
       both places live before choosing: the word, as every capsule key is, or Lakay's small living Spiral with a name tip; after Alerts,
       or last, just before the flag. Until she chooses, the live preview sets them (U.prefGet "wbKey" and "wbSpot"); the word after
       Alerts is the default */
    var webKey = null, webLast = U.prefGet("wbSpot", "alerts") === "last";
    if (ui.allowed("web")) webKey = U.prefGet("wbKey", "word") === "spiral"
      ? ui.crestKey(22, { cls: "cl-spiral", id: "webBtn", title: t("top.webTip"), label: t("top.web"), flourish: "burst", onPress: function () { setTimeout(function () { ui.go("web"); }, 220); } })
      : h("button.cl-key#webBtn", { type: "button", title: t("top.webTip"), onclick: function () { ui.go("web"); } }, t("top.web"));
    if (webKey && !webLast) c.appendChild(webKey);
    /* the calculator moved to the side rail in Build 24, under the cart (20-rail.js) */
    c.appendChild(h("button.cl-key#displayBtn", { type: "button", title: t("top.display"), onclick: ui.displayPanel }, t("top.display")));
    c.appendChild(h("button.cl-key#guideBtn", { type: "button", title: t("room.guide"), onclick: function () { ui.go("guide"); } }, t("top.guide")));
    c.appendChild(h("button.cl-key#aboutBtn", { type: "button", title: t("top.about") + " " + E.appName(), onclick: ui.about }, t("top.about")));
    if (webKey && webLast) c.appendChild(webKey);
    /* one key for the language, last on the bar. Build 37 (Ingenium 8.72): it shows the flag of the language in use, and opens the list
       of every language (33-lang.js), where until Build 36 it stepped to the next one, a press at a time */
    c.appendChild(ui.langKey("langBtn", function () { ui.shell(); }));
    return c;
  };
  ui.refreshTop = function () { var old = document.getElementById("topCluster"); if (old) old.replaceWith(ui.cluster()); var f = document.getElementById("rail"); if (f) f.replaceWith(ui.fabs()); };
  /* the round keys on the right, as in Ingenium and Carpe Diem: day or night, and the lock */
  ui.fabs = function () {
    var night = document.documentElement.getAttribute("data-theme") === "night";
    return h("div#fabs.fabs", null, [
      h("button.fab#fabTheme", { type: "button", "data-tip": t("top.dayNight"), "aria-label": t("top.dayNight"), onclick: function () {
        U.prefSet("theme", night ? "day" : "night"); ui.applyLook(); ui.refreshTop(); if (E.sound) E.sound.play("lamp");
      } }, ui.emo(night ? "☀️" : "🌙")),
      h("button.fab#fabLock", { type: "button", "data-tip": t("top.lock"), "aria-label": t("top.lock"), onclick: function () { B.lock("hand"); } }, ui.emo("🔒"))]);
  };
  /* what needs the owner: items low on stock, a backup not saved for a week */
  ui.alerts = function () {
    var out = [], stock = B.stockSummary(), last = U.prefGet("lastBackup", "");
    stock.low.slice(0, 12).forEach(function (it) { out.push({ emo: ui.catEmo(it.cat), text: it.name + " · " + t("inv.inStock", { n: it.stock }), go: "inventory", item: it.id, tone: it.stock <= 0 ? "bad" : "warn" }); });
    if (B.mode !== "practice" && B.can("owner") && (!last || Date.now() - Date.parse(last) > 7 * 86400000)) out.push({ emo: "💾", text: t(last ? "alerts.backup" : "alerts.backupNever"), go: "settings", tone: "warn" });
    if (B.mode !== "practice" && B.user && B.user.role !== "owner" && !B.openShift(B.user.id)) out.unshift({ emo: "🕘", text: t("clock.notIn"), go: "team", tone: "warn" });
    return out;
  };
  /* Alerts (Build 14): what needs seeing to, each low item with its Receive key, and the reminders, which used to have
     keys of their own on the side rail. One panel, one key, so that the rail stays uncrowded. */
  var alertsOpen = null;
  ui.alertsPanel = function () {
    if (alertsOpen) { try { alertsOpen.close(); } catch (e) { } alertsOpen = null; }
    var body = h("div.alerts-body"), d;
    function draw() {
      U.clear(body);
      var list = ui.alerts();
      body.appendChild(h("section.alerts-sec#alertsNeeds", null, [h("h4.alerts-h", null, [ui.emo("📌"), t("alerts.needH")]),
        list.length ? h("ul.alert-list", null, list.map(function (a) {
          var receive = a.item && B.can("receive") ? h("button.key.sm.primary", { type: "button", title: t("low.receiveTip"), onclick: function () { d.close(); if (E.inventory && E.inventory.receive) E.inventory.receive(a.item); } }, t("low.receive")) : null;
          return h("li" + (a.tone ? "." + a.tone : ""), null, [ui.emo(a.emo), h("span", null, a.text), receive,
            h("button.key.sm", { type: "button", onclick: function () { d.close(); ui.go(a.go); } }, t("alerts.open"))]);
        })) : h("p.hint", null, t("alerts.none"))]));
      var rem = h("section.alerts-sec.rail-pop-in#alertsReminders");
      if (E.rail && E.rail.reminders) E.rail.reminders(rem, function () { draw(); if (E.rail.badges) E.rail.badges(); });
      body.appendChild(rem);
    }
    draw();
    d = alertsOpen = ui.dialog({ title: t("top.alerts"), emoji: "🔔", body: body, actions: [{ label: t("close") }], onClose: function () { alertsOpen = null; } });
    return d;
  };
  /* ---------- the status key: who is at the counter, on the clock or on a break, and signing out ---------- */
  ui.dur = function (ms) {
    var m = Math.max(0, Math.round(ms / 60000)), hh = Math.floor(m / 60), mm = m % 60;
    return hh ? t("dur.hm", { h: hh, m: mm }) : t("dur.m", { m: mm });
  };
  ui.personTag = function (u) { return u ? u.name + " · " + t("people.id", { n: B.numberOf(u) }) : ""; };
  ui.levelName = function (u) { return !u ? "" : u.role === "owner" ? t("level.owner") : t("level." + (B.PRESETS[u.preset] ? u.preset : "custom")); };
  ui.failed = function (e) {
    console.error(e);
    ui.toast(e && e.code === "denied" ? t("people.denied") : e && e.code === "wrong" ? t("ld.wrongPw") : e && e.code === "password" ? t(e.extra) : t("door.problem"), "bad");
  };
  function clockAct(fn, done) {
    return function (close) {
      close();
      fn().then(function (sh) { ui.refreshTop(); ui.refresh(); if (done && sh) ui.toast(done(sh), "good"); if (E.sound) E.sound.play("soft"); }, ui.failed);
    };
  }
  ui.signOut = function (andClock) {
    var me = B.user, p = andClock ? B.clockOut() : Promise.resolve(null);
    return p.then(function (sh) {
      E.door.outNote = sh ? t("signout.clocked", { name: me.name, t: E.fmtTime(new Date(sh.out)), h: ui.dur(B.shiftMs(sh)) })
        : B.openShift(me.id) ? t("signout.only", { name: me.name }) : t("signout.plain", { name: me.name });
      B.lock("signout");
    }, ui.failed);
  };
  ui.statusPanel = function () {
    var st = B.state(), practice = B.mode === "practice", me = B.user, sh = B.openShift(me.id), brk = B.onBreak(sh), d;
    var rows = [h("div.who-card", null, [h("span.who-dot" + (sh ? (brk ? ".onbreak" : ".onclock") : ""), { "aria-hidden": "true" }),
        h("div", null, [h("b#whoName", null, me.name), h("span.who-meta", null, [t("people.id", { n: B.numberOf(me) }), " · ", ui.levelName(me)])])]),
      h("p#clockState", null, sh ? (brk ? t("clock.onBreak", { t: E.fmtTime(new Date(sh.breaks[sh.breaks.length - 1].from)) }) : t("clock.onSince", { t: E.fmtTime(new Date(sh.in)), d: ui.dur(B.shiftMs(sh)) })) : t("clock.off")),
      h("p.muted", null, st.settings.storeName + (ui.openedAt ? " · " + t("status.since", { t: E.fmtTime(ui.openedAt) }) : ""))];
    if (practice) rows.push(h("p.hint", null, t("practice.pillTip")));
    if (B.can("team")) {
      var on = B.onClock();
      rows.push(h("h3.status-h", null, t("clock.nowH")));
      rows.push(on.length ? h("ul.clock-list#onClockList", null, on.map(function (x) {
        var u = st.users[x.user];
        return h("li", null, [h("span.who-dot" + (B.onBreak(x) ? ".onbreak" : ".onclock"), { "aria-hidden": "true" }), h("span", null, u ? ui.personTag(u) : x.user),
          h("span.muted", null, B.onBreak(x) ? t("clock.break") : t("clock.since", { t: E.fmtTime(new Date(x.in)) }))]);
      })) : h("p.muted#onClockList", null, t("clock.nobody")));
    }
    /* the practice store's people, to see the store as each sees it (not while an exercise runs: Build 19) */
    if (practice && !(B.drilling && B.drilling())) {
      var people = B.people();
      rows.push(h("h3.status-h", null, t("practice.asH")));
      rows.push(h("div.as-keys", null, people.map(function (u) {
        return h("button.key.sm" + (u.id === me.id ? ".primary" : ""), { type: "button", "data-person": u.id, onclick: function () {
          d.close(); B.practiceAs(u.id).then(function () {
            var p2 = (!B.isOwner() && !B.openShift(u.id)) ? B.clockIn() : Promise.resolve(null);
            return p2.then(function (x) { ui.shell(); ui.refreshTop(); ui.toast(t("practice.asNow", { name: u.name }) + (x ? " " + t("clock.inAt", { name: u.name, t: E.fmtTime(new Date(x.in)) }) : ""), "good"); });
          }, ui.failed);
        } }, [u.name, h("small", null, " " + ui.levelName(u))]);
      })));
    }
    var actions = [];
    if (!sh) actions.push({ label: t("clock.in"), emoji: "🕘", id: "clockInKey", onClick: clockAct(B.clockIn, function (x) { return t("clock.inAt", { name: me.name, t: E.fmtTime(new Date(x.in)) }); }) });
    else {
      actions.push(brk ? { label: t("clock.breakEnd"), emoji: "▶️", id: "breakKey", onClick: clockAct(B.breakEnd, function () { return t("clock.backAt", { t: E.fmtTime(new Date()) }); }) }
                       : { label: t("clock.breakStart"), emoji: "☕", id: "breakKey", onClick: clockAct(B.breakStart, function () { return t("clock.breakAt", { t: E.fmtTime(new Date()) }); }) });
      actions.push({ label: t("clock.out"), emoji: "🕔", id: "clockOutKey", onClick: clockAct(function () { return B.clockOut(); }, function (x) { return t("clock.outAt", { t: E.fmtTime(new Date(x.out)), h: ui.dur(B.shiftMs(x)) }); }) });
    }
    if (practice && B.isOwner() && !(B.drilling && B.drilling())) {
      actions.push({ label: t("practice.reset"), onClick: function (close) { close(); ui.confirm(t("practice.resetQ"), t("practice.resetP"), t("practice.reset")).then(function (yes) {
        if (!yes) return; B.resetPractice().then(function () { return B.openPractice(); }).then(function () { E.app.opened(); ui.toast(t("practice.done"), "good"); });
      }); } });
      actions.push({ label: t("practice.real"), kind: "primary", onClick: function (close) { close(); E.door.startReal("app"); } });
    } else if (!practice) {
      if (!B.isOwner()) actions.push({ label: t("own.change"), emoji: "🔑", id: "myPwKey", onClick: function (close) { close(); ui.myPassword(); } });
      actions.push({ label: sh ? t("signout.andClock") : t("signout"), kind: "primary", emoji: "🚪", id: "signOutKey", onClick: function (close) { close(); ui.signOut(!!sh); } });
      if (sh) actions.push({ label: t("signout.stay"), id: "signOutStay", onClick: function (close) { close(); ui.signOut(false); } });
    }
    d = ui.dialog({ title: t("status.h"), emoji: practice ? "🧪" : sh ? (brk ? "☕" : "🔵") : "⚪", body: rows, actions: actions });
  };
  /* a person's own password: the old one, then the new one twice */
  ui.myPassword = function () {
    var a = ui.input({ type: "password", id: "myPwOld", autocomplete: "current-password" }), b = ui.input({ type: "password", id: "myPwNew", autocomplete: "new-password" }),
      c = ui.input({ type: "password", id: "myPwNew2", autocomplete: "new-password" }), meter = h("p.hint", { "aria-live": "polite" });
    b.addEventListener("input", function () { meter.textContent = b.value ? t(E.crypto.passwordAdvice(b.value).key) : ""; });
    ui.dialog({ title: t("own.change"), emoji: "🔑", body: [ui.field("own.current", a), ui.field("own.new", b), meter, ui.field("own.again", c)],
      actions: [{ label: t("cancel") }, { label: t("save"), kind: "primary", id: "myPwSave", onClick: function (close, btn) {
        var r = E.crypto.passwordAdvice(b.value);
        if (!r.ok) { ui.fieldError(b, t(r.key)); return false; }
        if (b.value !== c.value) { ui.fieldError(c, t("setup.noMatch")); return false; }
        btn.disabled = true;
        B.changeMyPassword(a.value, b.value).then(function () { close(); ui.toast(t("own.saved"), "good"); }, function (e) {
          btn.disabled = false; if (e && e.code === "wrong") ui.fieldError(a, t("ld.wrongPw")); else ui.failed(e);
        });
        return false;
      } }] });
  };
  /* Refresh: the page starts again from the beginning, as a browser's refresh does. Nothing in the books is touched. */
  ui.refreshApp = function () { try { location.reload(); } catch (e) { } };
  ui.displayPanel = function () {
    function row(label, seg) { return h("div.display-row", null, [h("span", null, label), seg]); }
    ui.dialog({ title: t("top.display"), emoji: "🎨", body: h("div.display-rows", null, [
      row(t("theme"), ui.seg([["day", t("theme.day"), "sun"], ["auto", t("theme.auto"), "auto"], ["night", t("theme.night"), "moon"]], U.prefGet("theme", "auto"), function (v) { U.prefSet("theme", v); ui.applyLook(); ui.refreshTop(); }, t("theme"))),
      row(t("set.size"), ui.seg([["m", t("set.sizeM")], ["l", t("set.sizeL")], ["xl", t("set.sizeXL")]], U.prefGet("size", "m"), function (v) { U.prefSet("size", v); ui.applyLook(); }, t("set.size"))),
      row(t("set.calm"), ui.seg([["0", t("off")], ["1", t("on")]], U.prefGet("calm", "0"), function (v) { U.prefSet("calm", v); ui.applyLook(); }, t("set.calm"))),
      row(t("disp.menu"), ui.seg([["0", t("disp.menu.full")], ["1", t("disp.menu.icons")]], U.prefGet("fold", "0"), function (v) { U.prefSet("fold", v); ui.applyLook(); }, t("disp.menu"))),
      row(t("disp.sound"), ui.seg([["1", t("on")], ["0", t("off")]], U.prefGet("sound", "1"), function (v) { U.prefSet("sound", v); if (v === "1" && E.sound) E.sound.play("welcome"); }, t("disp.sound"))),
      row(t("disp.vol"), ui.seg([["0.35", t("disp.vol.soft")], ["0.7", t("disp.vol.mid")], ["1", t("disp.vol.full")]], U.prefGet("soundVol", "0.7"), function (v) { U.prefSet("soundVol", v); if (E.sound) E.sound.play("sale"); }, t("disp.vol"))),
      /* the tip at the foot of each room (Build 17) */
      row(t("disp.tips"), ui.seg([["1", t("on")], ["0", t("off")]], U.prefGet("tips", "1"), function (v) { U.prefSet("tips", v); if (B.isOpen) ui.refresh(); }, t("disp.tips"))),
      h("p.hint", null, t("set.calmHint")),
      h("div.display-keys", null, [h("button.key#dispRefresh", { type: "button", onclick: ui.refreshApp }, [ui.emo("↻"), t("top.refresh")]),
        h("button.key#dispReset", { type: "button", onclick: function (e) { var l = e.currentTarget.closest(".layer"); if (l) l.remove(); ui.resetPanel(); } }, [ui.emo("⟲"), t("reset.h")])]),
      h("p.hint", null, t("top.refreshTip"))]), actions: [{ label: t("close"), kind: "primary" }] });
  };
  /* Reset, while the store is open: the sign-in's memory, the practice store, or (the owner) the store on this device. */
  ui.resetPanel = function () {
    if (!B.isOpen) return E.door.reset();
    var d, practice = B.mode === "practice";
    d = ui.dialog({ title: t("reset.h"), emoji: "⟲", body: h("div.reset-keys", null, [h("p", null, t("reset.p")),
      h("button.key#rsClear", { type: "button", onclick: function () { B.forgetSignIn().then(function () { d.close(); ui.toast(t("reset.cleared"), "good"); }); } },
        [ui.emo("🔓"), h("span", null, [h("b", null, t("reset.clear")), h("small", null, t("reset.clearP"))])]),
      h("button.key#rsPractice", { type: "button", onclick: function () {
        d.close();
        ui.confirm(t("practice.resetQ"), t("practice.resetP"), t("practice.reset")).then(function (yes) {
          if (!yes) return;
          if (practice) B.resetPractice().then(function () { return B.openPractice(); }).then(function () { E.app.opened(); ui.toast(t("practice.done"), "good"); }, ui.failed);
          else B.lock("hand");
        });
      } }, [ui.emo("🧪"), h("span", null, [h("b", null, t("practice.reset")), h("small", null, t("reset.practiceP"))])]),
      !practice && B.isOwner() ? h("button.key.danger#rsErase", { type: "button", onclick: function () { d.close(); ui.go("settings"); setTimeout(function () { var k = document.getElementById("eraseKey"); if (k) { k.scrollIntoView({ block: "center" }); k.focus(); } }, 80); } },
        [ui.emo("🧹"), h("span", null, [h("b", null, t("set.erase")), h("small", null, t("reset.eraseSettings"))])]) : null]),
      actions: [{ label: t("close"), kind: "primary" }] });
  };
  ui.about = function () {
    var st = B.state() || { settings: { storeName: (E.doorInfo && E.doorInfo.storeName) || "" }, head: null }, d = null;
    /* the licence and the terms, for everyone who opens About (Build 26, 31-terms.js): the staff and the website's visitors never open Settings */
    function then(fn) { return function () { if (d) d.close(); setTimeout(fn, 0); }; }
    d = ui.dialog({ title: t("top.about"), body: h("div.about-card", null, [ui.crestKey(84, { rise: true, title: t("crest.press") }), h("h3", null, E.appName()), h("span.eyebrow", null, E.tagline()),
      h("dl.about-facts", null, [h("dt", null, t("about.store")), h("dd", null, st.settings.storeName), h("dt", null, t("about.books")), h("dd", null, String(st.head ? st.head.seq : 0)),
        h("dt", null, t("about.lang")), h("dd", null, "English · Français · Kreyòl")]),
      h("p.hint", null, t("about.sealed")),
      /* Build 37: What's new, first among About's keys (35-news.js) */
      E.terms ? h("div.row-keys.about-legal", null, [ui.whatsNew ? h("button.key#aboutNews", { type: "button", onclick: then(function () { ui.whatsNew(); }) }, [ui.emo("✨"), t("news.title")]) : null, h("button.key#aboutLicence", { type: "button", onclick: then(function () { E.terms.readLicence(); }) }, [ui.emo("📜"), t("about.licence")]),
        h("button.key#aboutTerms", { type: "button", onclick: then(function () { E.terms.read("short"); }) }, [ui.emo("🛡️"), t("terms.h")])]) : null,
      h("p.about-foot", null, [E.appName() + " · " + t("build") + " " + E.BUILD.number + " · " + E.BUILD.date, h("br"), t("foot.made") + " · © 2026 Yannie D. Forest. " + t("foot.rights")])]),
      actions: [{ label: t("close"), kind: "primary" }] });
  };

  /* ---------- small joys: they never run in Calm mode or when the device asks for less motion ---------- */
  function still() { return document.documentElement.getAttribute("data-calm") === "1" || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  ui.still = still;
  ui.celebrate = function () {
    if (still()) return;
    var box = h("div.confetti", { "aria-hidden": "true" }), set = ["🎉", "✨", "💵", "🌸", "🥳", "⭐", "🎊"];
    for (var i = 0; i < 26; i++) {
      var sp = h("span", null, set[i % set.length]);
      sp.style.left = (Math.random() * 96) + "%";
      sp.style.setProperty("--d", (Math.random() * .35).toFixed(2) + "s"); sp.style.setProperty("--t", (1.4 + Math.random() * .9).toFixed(2) + "s");
      sp.style.setProperty("--dx", Math.round(Math.random() * 160 - 80) + "px"); sp.style.setProperty("--rot", Math.round(Math.random() * 540 - 270) + "deg");
      box.appendChild(sp);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2600);
  };
  ui.plusOne = function (el, text) {
    if (still() || !el || !el.getBoundingClientRect) return;
    var r = el.getBoundingClientRect(), n = h("span.plus-one", { "aria-hidden": "true" }, text || "+1");
    n.style.left = (r.left + r.width / 2) + "px"; n.style.top = (r.top + 8) + "px";
    document.body.appendChild(n); setTimeout(function () { n.remove(); }, 800);
    el.classList.remove("popped"); void el.offsetWidth; el.classList.add("popped");
  };
  /* A number that counts up to its value; the final text is always exactly the value. */
  ui.countUp = function (el, value, fmt) {
    el.textContent = fmt(value);
    if (still() || !value) return;
    var t0 = performance.now(), dur = 700;
    function step(now) { var f = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - f, 3); el.textContent = fmt(f < 1 ? Math.round(value * e) : value); if (f < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  };

  /* ---------- the idle lock ---------- */
  var last = Date.now();
  ["pointerdown", "keydown", "touchstart", "wheel", "mousemove"].forEach(function (ev) { window.addEventListener(ev, function () { last = Date.now(); }, { passive: true, capture: true }); });
  setInterval(function () {
    if (!B.isOpen || !E.settings) return;
    var mins = E.settings.lockMinutes || 15;
    if (Date.now() - last > mins * 60000) B.lock("idle");
  }, 5000);
  ui.touch = function () { last = Date.now(); };

  /* ---------- names a person reads ---------- */
  ui.catName = function (c) { if (!c) return ""; return c.key ? t(c.key) : c.name; };
  ui.cats = function () { var st = B.state(); return Object.keys(st.cats).map(function (k) { return st.cats[k]; }).sort(function (a, b) { return a.order - b.order; }); };
  ui.userName = function (id) { var st = B.state(); var u = st && st.users[id]; return u ? u.name : id; };
  ui.userTag = function (id) { var st = B.state(); var u = st && st.users[id]; return u ? ui.personTag(u) : id; };
  ui.dateLong = function (d) { return E.fmtDate(d, "long"); };
  ui.time = function (iso) { var d = new Date(iso); return U.dayKey(d) === U.dayKey() ? E.fmtTime(d) : E.fmtDate(d, "short") + " " + E.fmtTime(d); };
})();
