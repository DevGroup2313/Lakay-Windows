/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Schedae: Carpe Diem's sticky notes, behind the 🗒️ key on the rail. Each person keeps their own
   notes, sealed in the books with everything else (B.notes and B.saveNotes in 04-books.js), and carried in backups.
   A note floats over every page until it is unpinned. It takes bold, italic, underline, strikethrough, a bulleted list
   and pictures; it moves by its top, grows from any edge or its corner, folds to its top, and changes its paper: Lakay's
   own six pastels (Build 11), each with its own night paper. The notes list finds, pins, unpins, copies and deletes them.
   Carpe Diem's "Send to Tabula" becomes "Copy the note", since Lakay has no Tabula.
   The words and marks of a note are kept as a small model of allowed marks, never as markup, so a note can never carry
   a script, a link or a picture from outside the page.
   Build 36, the parity pass (her words, 17 December 2026: "I want Lakay to have every fix and recent upgrades and updates made to
   the Schedae panel and the sticky notes and side menus as well as any other shared features and functions with Ingenium and Clavis
   that the Lakay app may be missing. I want full and absolute parity"; the items of the parity list she chose on 24 December):
   the line being written stays in view (Ingenium 7.76, Clavis 148); a note never grows past the foot of the window (Clavis 146);
   a note's typeface and size (Ingenium 8.20 and 8.21, Clavis 167); the family's four plain papers (Ingenium 8.56, Clavis 200 and
   201); the list's filters, its count, its rows that bring a note to you, and the day of each note (Ingenium 8.20 and 8.21, Clavis
   167); the menu's rows that rise only under the pointer, with a line before Delete (Ingenium 7.69, Clavis 135); a paper changed in
   place; a note that lifts while it is carried; the keys of Undo and Redo by device; the notes drawn again in a new language; the
   keyboard given back to the 🗒️ key; each row's paper stone raised (Clavis 169). All in Lakay's own look, by Day and by Night. */
"use strict";
(function () {
  var U = E.util, h = U.h, t = E.t, B = E.books, ui = E.ui;
  var S = E.schedae = {};
  /* Lakay's own papers, light pastels named for gems (Build 11): Citrine, Aquamarine, Rose Quartz, Jade, Moonstone and
     Pearl; and since Build 24 Larimar, Carpe Diem's light blue paper in its exact shade (by day #dcefff to #b6e0ff, by
     night #1f2a3d), named for the blue stone of Hispaniola. Build 11 had given Carpe Diem's blue notes the sea glass of
     Aquamarine; they are light blue again. A note made in an earlier build keeps its colour under the paper's new name. */
  var COLORS = [
    { id: "citrine", name: "Citrine" }, { id: "larimar", name: "Larimar" }, { id: "aquamarine", name: "Aquamarine" }, { id: "rosequartz", name: "Rose Quartz" },
    { id: "jade", name: "Jade" }, { id: "moonstone", name: "Moonstone" }, { id: "pearl", name: "Pearl" },
    /* Build 27, the owner's words (28 November 2026): Clavis's four wisteria papers, the shades the family's notes now share, after
       Lakay's seven, with Clavis's names (schedae.css has their shades by day and their nights; 01-i18n.js their words) */
    { id: "hydrangea", name: "Hydrangea" }, { id: "orchid", name: "Orchid" }, { id: "lilac", name: "Lilac grey" }, { id: "wisteria", name: "Wisteria" },
    /* Build 36, her words for all her apps (14 December 2026): "I want you to add a white, light grey, dark grey, and black colour
       shades to the sticky notes colour shades on all of my apps's Schedae panel"; and (17 December 2026): "please only show the dark
       colour shades of the sticky notes on Night mode and keep the light ones on Day mode". The family's four plain papers, with the
       family's names (Ingenium 8.56, Clavis 200 and 201): by Day each its own shade, by Night each its own dark twin. Lakay already
       has a Moonstone paper, so White's night shade is called pale slate here (Clavis calls it a moonstone grey). Build 38, her answer
       of 24 December 2026, "Use gem names": named for gems, as Lakay's other papers are, Snow Quartz, Grey Agate, Hematite and Onyx.
       The ids stay as they were, so a note made with one of them keeps its paper. */
    { id: "white", name: "Snow Quartz" }, { id: "lightgrey", name: "Grey Agate" }, { id: "darkgrey", name: "Hematite" }, { id: "black", name: "Onyx" }];
  var BEFORE = { gold: "citrine", sky: "larimar", rose: "rosequartz", sage: "jade", violet: "moonstone", ivory: "pearl",
    mango: "citrine", lanme: "aquamarine", flanbwayan: "rosequartz", zaboka: "jade", douvanjou: "moonstone", kokoye: "pearl" };
  /* a paper's swatch carries its name, and its colour by day and by night, for the name tip (09-nametip.js), as in
     Carpe Diem: the name appears over the swatch when the pointer rests on it */
  function paperName(el, id) {
    el.setAttribute("data-tip-name", t("sn.nm." + id)); el.setAttribute("data-tip-day", t("sn.day." + id)); el.setAttribute("data-tip-night", t("sn.night." + id));
    return el;
  }
  function col(id) { id = BEFORE[id] || id; for (var i = 0; i < COLORS.length; i++) if (COLORS[i].id === id) return COLORS[i]; return COLORS[0]; }
  function still() { return document.documentElement.getAttribute("data-calm") === "1" || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function snd(n) { if (E.sound) E.sound.play(n); }
  function notes() { return B.isOpen ? B.notes() : []; }
  function save(now) { return B.isOpen ? B.saveNotes(now) : Promise.resolve(false); }
  function byId(id) { var l = notes(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function uid() { return "sn-" + Date.now() + "-" + Math.floor(Math.random() * 1e6); }
  /* Build 36: the keys of Undo and Redo, as the device names them (Clavis's way) */
  var APPLE = /Mac|iPhone|iPad|iPod/.test(navigator.platform || "") || /Mac OS X|iPhone|iPad/.test(navigator.userAgent || "");
  try { document.execCommand("styleWithCSS", false, false); } catch (e) { }

  /* ---------- the words of a note: a small model of allowed marks ----------
     A string is text; ["br"] a line break; ["img", "data:image/..."] a picture kept in the note itself; [mark, [...]]
     a mark around its contents, where the mark is one of b, i, u, s, ul, ol, li, div. Anything else that arrives in a
     note (a paste from elsewhere, say) keeps its words and loses its markup. */
  var KEEP = { B: "b", STRONG: "b", I: "i", EM: "i", U: "u", INS: "u", S: "s", STRIKE: "s", DEL: "s", UL: "ul", OL: "ol", LI: "li",
    DIV: "div", P: "div", H1: "div", H2: "div", H3: "div", H4: "div", H5: "div", H6: "div", BLOCKQUOTE: "div", PRE: "div", SECTION: "div", ARTICLE: "div" };
  var SKIP = { SCRIPT: 1, STYLE: 1, TEMPLATE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, NOSCRIPT: 1, SVG: 1, MATH: 1, LINK: 1, META: 1, HEAD: 1, TITLE: 1,
    INPUT: 1, BUTTON: 1, SELECT: 1, TEXTAREA: 1, VIDEO: 1, AUDIO: 1, CANVAS: 1, PICTURE: 1, SOURCE: 1 };
  var MAKE = { b: 1, i: 1, u: 1, s: 1, ul: 1, ol: 1, li: 1, div: 1 };
  var PIC = /^data:image\/(png|jpeg|gif|webp|bmp|avif);base64,[A-Za-z0-9+\/=]+$/;
  function put(out, x) { if (typeof x === "string") { if (!x) return; if (typeof out[out.length - 1] === "string") out[out.length - 1] += x; else out.push(x); } else out.push(x); }
  function toModel(node, depth) {
    var out = [];
    if (depth > 24) { put(out, node.textContent || ""); return out; }
    for (var c = node.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { put(out, c.nodeValue || ""); continue; }
      if (c.nodeType !== 1) continue;
      var tag = String(c.tagName).toUpperCase();
      if (SKIP[tag]) continue;
      if (tag === "BR") { out.push(["br"]); continue; }
      if (tag === "IMG") { var src = c.getAttribute("src") || ""; if (PIC.test(src)) out.push(["img", src]); continue; }
      var kids = toModel(c, depth + 1), k = KEEP[tag];
      if (k) { out.push([k, kids]); continue; }
      /* a span or a font: its look, carried in the marks we keep */
      var st = c.style || {}, fw = String(st.fontWeight || ""), deco = String(st.textDecorationLine || st.textDecoration || ""), wrap = kids;
      if (deco.indexOf("line-through") >= 0) wrap = [["s", wrap]];
      if (deco.indexOf("underline") >= 0) wrap = [["u", wrap]];
      if (st.fontStyle === "italic") wrap = [["i", wrap]];
      if (fw === "bold" || fw === "bolder" || parseInt(fw, 10) >= 600) wrap = [["b", wrap]];
      wrap.forEach(function (x) { put(out, x); });
    }
    return out;
  }
  function fromModel(model, into, depth) {
    if (!Array.isArray(model) || depth > 24) return into;
    model.forEach(function (x) {
      if (typeof x === "string") into.appendChild(document.createTextNode(x));
      else if (Array.isArray(x)) {
        if (x[0] === "br") into.appendChild(document.createElement("br"));
        else if (x[0] === "img") { if (typeof x[1] === "string" && PIC.test(x[1])) { var im = document.createElement("img"); im.alt = ""; im.src = x[1]; into.appendChild(im); } }
        else if (MAKE[x[0]]) into.appendChild(fromModel(x[1], document.createElement(x[0]), depth + 1));
      }
    });
    return into;
  }
  /* the plain words of a note, line by line */
  function plain(model) {
    var s = "";
    (function walk(m, depth) {
      if (!Array.isArray(m) || depth > 24) return;
      m.forEach(function (x) {
        if (typeof x === "string") s += x;
        else if (Array.isArray(x)) {
          if (x[0] === "br") s += "\n";
          else if (x[0] !== "img") {
            var block = x[0] === "div" || x[0] === "li";
            if (block && s && s.slice(-1) !== "\n") s += "\n";
            if (x[0] === "li") s += "• ";
            walk(x[1], depth + 1);
          }
        }
      });
    })(model, 0);
    return s.replace(/\n{3,}/g, "\n\n").trim();
  }
  S.plain = plain;
  function preview(n) { var p = plain(n && n.doc).replace(/\s+/g, " ").trim(); return p ? p.slice(0, 64) : t("sn.emptyOne"); }

  /* ---------- the notes ---------- */
  var Z = 9250;
  S.create = function () {
    if (!B.isOpen) return null;
    var list = notes(), e = list.length % 5;
    var n = { id: uid(), doc: [], ts: Date.now(), pinned: true, color: COLORS[0].id, x: 90 + e * 20, y: 100 + e * 20 };
    list.unshift(n); save(); render(n.id); snd("page");
    var el = cardOf(n.id), body = el && el.querySelector(".sn-body");
    if (body) setTimeout(function () { try { body.focus({ preventScroll: true }); } catch (x) { } }, 40);
    return n;
  };
  function remove(id) {
    var list = notes();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { list.splice(i, 1); break; }
    save(); render(); if (panelOpen()) openPanel();
  }
  S.remove = function (id) {
    var el = cardOf(id);
    if (el && !still()) { el.classList.add("cd-ripping"); snd("soft"); setTimeout(function () { remove(id); }, 430); }
    else remove(id);
  };
  S.togglePin = function (id) {
    var n = byId(id); if (!n) return;
    n.pinned = !n.pinned; save(); render(); if (panelOpen()) openPanel();
  };
  S.copy = function (id) {
    var n = byId(id); if (!n) return Promise.resolve(false);
    /* Build 36: a clipboard that refused the words is told as a failure, never as copied (Clavis's way) */
    return E.clip.write(plain(n.doc)).then(function (ok) { return ok !== false; }, function () { return false; })
      .then(function (ok) { ui.toast(ok ? t("sn.copied") : t("sn.copyFailed"), ok ? "good" : "bad"); return ok; });
  };
  function cardOf(id) {
    if (!pins) return null;
    for (var c = pins.firstChild; c; c = c.nextSibling) if (c.getAttribute && c.getAttribute("data-sn-id") === id) return c;
    return null;
  }

  /* a picture, made small enough to keep in a note (as Carpe Diem does: at most 600 points a side, as a JPEG) */
  function picture(file, done) {
    if (!file || !/^image\//.test(file.type || "")) return;
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 600, w = img.width, hh = img.height;
        if (w > max || hh > max) { var k = Math.min(max / w, max / hh); w = Math.round(w * k); hh = Math.round(hh * k); }
        var cv = document.createElement("canvas"); cv.width = w; cv.height = hh;
        var src;
        try { cv.getContext("2d").drawImage(img, 0, 0, w, hh); src = cv.toDataURL("image/jpeg", 0.82); } catch (e) { src = rd.result; }
        if (PIC.test(src)) done(src);
      };
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  }

  /* ---------- Build 36: the line being written stays in view (Ingenium 7.76, module r370; Clavis build 148) ----------
     Her words (for Ingenium, 24 November 2026): "I want it to auto-scroll slightly and leave the page at half a page ... that way I can
     keep my sticky notes at my desired size on the page and continue writing". When the line being written comes within about three
     lines of the foot of a note that keeps a size (one whose height was set, or one whose words are already longer than it), the note
     scrolls gently so that the line stands a little above the middle, with blank room below it; room is kept under the last line so the
     end of a note can rise that far. The note keeps its size; nothing moves while one reads or scrolls oneself; a new note that still
     grows line by line grows as before; with Still motion (or less motion asked by the device) it moves at once, without the glide. */
  var ROOM_AT = 0.42;
  /* where the caret stands, on the screen: a collapsed range has no box at a line's end, so a marker is put in for a moment */
  function caretRect(body) {
    var s = window.getSelection && window.getSelection(); if (!s || !s.rangeCount) return null;
    var r = s.getRangeAt(0); if (!body.contains(r.endContainer)) return null;
    var q = r.cloneRange(); q.collapse(false);
    var rs = q.getClientRects(); if (rs.length && rs[rs.length - 1].height > 0) return rs[rs.length - 1];
    var m = document.createElement("span"); m.textContent = "\u200b";
    try {
      q.insertNode(m); var b = m.getBoundingClientRect(), p = m.parentNode; p.removeChild(m); try { p.normalize(); } catch (e) { }
      try { s.removeAllRanges(); s.addRange(r); } catch (e) { }
      return b.height > 0 ? b : null;
    } catch (e) { try { if (m.parentNode) m.parentNode.removeChild(m); } catch (x) { } return null; }
  }
  /* a note that keeps a size: its height set, or its writing already longer than the note */
  function sized(body) { var c = body.closest(".sticky-note"); return !!(c && (c.style.height || body.scrollHeight > body.clientHeight + 2)); }
  function lineH(body) { var cs = getComputedStyle(body), lh = parseFloat(cs.lineHeight); if (!(lh > 0)) lh = (parseFloat(cs.fontSize) || 13) * 1.45; return lh; }
  /* room under the last line, so its end can rise to the middle: the note's own height is kept */
  function room(body) {
    var want = Math.round(body.clientHeight * (1 - ROOM_AT)) - Math.round(lineH(body)); if (want < 0) want = 0;
    if (body.__room !== want) { body.__room = want; body.style.setProperty("padding-bottom", want + "px", "important"); }
  }
  function follow(body) {
    if (!body || !body.isConnected || document.activeElement !== body || !sized(body)) return;
    var c = caretRect(body); if (!c) return;
    var br = body.getBoundingClientRect(), lh = lineH(body), foot = br.top + body.clientHeight;
    if (c.bottom <= foot - lh * 3) return;   /* still more than three lines of room: nothing moves */
    room(body);
    var to = body.scrollTop + (c.top - br.top) - Math.round(body.clientHeight * ROOM_AT); if (to <= body.scrollTop + 1) return;
    var from = body.scrollTop;
    try { body.scrollTo({ top: to, behavior: still() ? "auto" : "smooth" }); } catch (e) { body.scrollTop = to; }
    /* a glide that never set off (seen in the test browser once a note had been carried) is finished at once, so the line being
       written is never left at the foot; a glide on its way, or a note scrolled by hand meanwhile, is left as it is */
    clearTimeout(settleT);
    settleT = setTimeout(function () {
      if (!body.isConnected || document.activeElement !== body || body.scrollTop !== from) return;
      body.scrollTop = Math.min(to, body.scrollHeight - body.clientHeight);
    }, 450);
  }
  var settleT = 0;
  var followT = 0;
  function followSoon(body) { if (followT) cancelAnimationFrame(followT); followT = requestAnimationFrame(function () { followT = 0; try { follow(body); } catch (e) { } }); }
  /* a note whose size changes keeps the right room */
  var roomRO = typeof ResizeObserver !== "undefined" ? new ResizeObserver(function (es) { es.forEach(function (x) { var b = x.target; if (b.__room != null) room(b); }); }) : null;
  function fitAll() { if (!pins) return; Array.prototype.forEach.call(pins.children, function (c) { if (c.__fit) c.__fit(); }); }
  var fitWait = 0;
  window.addEventListener("resize", function () { clearTimeout(fitWait); fitWait = setTimeout(fitAll, 150); });
  /* a note carried or grown takes its new place's limit */
  document.addEventListener("pointerup", function () { setTimeout(fitAll, 30); }, true);

  /* ---------- Build 36: a note's typeface and size (Ingenium 8.20 and 8.21, module r426; Clavis build 167) ----------
     Her words (for Ingenium, 30 November 2026): "I want to be able to pick font and text sizes inside of the sticky notes or inside of
     its right click copy/paste menu", and (1 December 2026) "Please deepen and expand the feature so that it works properly". An Aa key
     just before B opens a small card with the note's typeface and size, kept with the note and holding for every word in it. Lakay
     carries no typefaces of its own, so each face is one the devices already have: Book is Iowan Old Style on Apple devices and
     Palatino Linotype on Windows (Ingenium's and Clavis's Book, Cormorant Garamond, is a face they carry), and a device that has
     neither shows its own serif. */
  var FONTS = [["note", "sn.f.note", 'Georgia, "Iowan Old Style", "Times New Roman", serif'],
    ["book", "sn.f.book", '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif'],
    ["sans", "sn.f.sans", '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'],
    ["mono", "sn.f.mono", 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace']];
  var SIZES = [["s", "S", 12], ["m", "M", 13], ["l", "L", 15], ["xl", "XL", 18], ["xxl", "XXL", 22]];
  function pick(list, id) { for (var i = 0; i < list.length; i++) if (list[i][0] === id) return list[i]; return null; }
  function applyStyle(n, el) {
    var b = el && el.querySelector(".sn-body"); if (!n || !b) return;
    var f = pick(FONTS, n.font), z = pick(SIZES, n.fsize);
    b.style.fontFamily = f ? f[2] : ""; b.style.fontSize = z ? z[2] + "px" : ""; b.style.lineHeight = z ? (z[2] >= 18 ? "1.35" : "1.45") : "";
    if (f) el.setAttribute("data-sn-font", f[0]); else el.removeAttribute("data-sn-font");
    if (z) el.setAttribute("data-sn-fsize", z[0]); else el.removeAttribute("data-sn-fsize");
    if (b.__room != null) room(b);
  }
  var styleOpen = null;
  function closeStyle() {
    if (!styleOpen) return;
    try { styleOpen.remove(); } catch (e) { }
    styleOpen = null; document.removeEventListener("pointerdown", styleAway, true);
  }
  function styleAway(e) { if (styleOpen && !styleOpen.contains(e.target) && !(e.target.closest && e.target.closest(".sn-aa"))) closeStyle(); }
  function styleCard(n, el, at) {
    closeStyle(); closeMenu();
    var c = h("div.sn-style-card", { role: "dialog", "aria-label": t("sn.styleCard") });
    function row(label, list, k, show, def) {
      c.appendChild(h("div.sns-lab", null, label));
      var r = h("div.sns-row", { role: "group", "aria-label": label });
      list.forEach(function (o) {
        var b = h("button.sns-key", { type: "button", "aria-pressed": String((n[k] || def) === o[0]) }, o[1].indexOf("sn.") === 0 ? t(o[1]) : o[1]);
        show(b, o);
        b.addEventListener("mousedown", function (ev) { ev.preventDefault(); });
        b.addEventListener("click", function () {
          n[k] = o[0]; save(true); applyStyle(n, el);
          Array.prototype.forEach.call(r.children, function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        });
        r.appendChild(b);
      });
      c.appendChild(r);
    }
    row(t("sn.face"), FONTS, "font", function (b, o) { b.style.fontFamily = o[2]; }, "note");
    row(t("sn.size"), SIZES, "fsize", function (b, o) { b.title = t("sn.pt", { n: o[2] }); b.setAttribute("aria-label", o[1] + ", " + t("sn.pt", { n: o[2] })); }, "m");
    document.body.appendChild(c); styleOpen = c;
    var w = c.offsetWidth, hh = c.offsetHeight, x = Math.max(8, Math.min(at.left, innerWidth - w - 8)), y = at.top - hh - 8;
    if (y < 8) y = Math.min(innerHeight - hh - 8, at.bottom + 8);
    c.style.left = Math.round(x) + "px"; c.style.top = Math.round(Math.max(8, y)) + "px";
    setTimeout(function () { document.addEventListener("pointerdown", styleAway, true); }, 0);
  }
  /* the right press on a note offers the same card (17-panel.js), as Ingenium's does */
  S.styleFor = function (noteEl) {
    var id = noteEl && noteEl.getAttribute && noteEl.getAttribute("data-sn-id"), n = id && byId(id); if (!n) return false;
    var r = (noteEl.querySelector(".sn-tools") || noteEl).getBoundingClientRect();
    styleCard(n, noteEl, r); return true;
  };

  /* one note on the page; born, it springs onto the page (only then: a note drawn again stays still) */
  function card(n, born) {
    if (n.color !== col(n.color).id) n.color = col(n.color).id;
    var el = h("div.sticky-note", { "data-sn-id": n.id, "data-sn-col": n.color });
    if (n.min) el.setAttribute("data-sn-min", "1");
    var body = h("div.sn-body", { contenteditable: "true", role: "textbox", "aria-multiline": "true", "aria-label": t("sn.note"), "data-ph": t("sn.phWrite"), spellcheck: "true" });
    fromModel(n.doc, body, 0);
    /* Build 36: a note's time moves on when its words change, so the list's When and Order read when it was last written (Clavis's way) */
    function keep() { n.doc = toModel(body, 0); n.ts = Date.now(); save(); }
    body.addEventListener("input", keep);
    body.addEventListener("input", function () { followSoon(body); });
    body.addEventListener("keyup", function (e) { if (e.key === "Enter" || e.key === "ArrowDown" || e.key === "PageDown" || e.key === "End") followSoon(body); });
    body.addEventListener("focus", function () { if (sized(body)) room(body); });
    if (roomRO) try { roomRO.observe(body); } catch (e) { }
    /* what arrives from elsewhere comes in as words (or as a picture), never as foreign markup */
    body.addEventListener("paste", function (e) {
      var cd = e.clipboardData; if (!cd) return;
      e.preventDefault();
      var file = null; try { for (var i = 0; i < cd.items.length; i++) if (cd.items[i].kind === "file" && /^image\//.test(cd.items[i].type)) { file = cd.items[i].getAsFile(); break; } } catch (x) { }
      if (file) { picture(file, function (src) { body.focus(); try { document.execCommand("insertImage", false, src); } catch (x) { } keep(); }); return; }
      var text = cd.getData("text/plain"); if (!text) return;
      try { document.execCommand("insertText", false, text); } catch (x) { }
      keep();
    });
    body.addEventListener("drop", function (e) {
      var dt = e.dataTransfer; if (!dt) return;
      e.preventDefault();
      var file = dt.files && dt.files[0];
      if (file) { picture(file, function (src) { body.focus(); try { document.execCommand("insertImage", false, src); } catch (x) { } keep(); }); return; }
      var text = dt.getData("text/plain"); if (!text) return;
      body.focus(); try { document.execCommand("insertText", false, text); } catch (x) { } keep();
    });
    function iconKey(sym, title, fn) {
      var b = h("button.sn-iconbtn", { type: "button", title: title, "aria-label": title }, sym);
      b.addEventListener("click", function (e) { e.stopPropagation(); fn(b); });
      return b;
    }
    var grip = h("div.sn-grip", { title: t("sn.drag") });
    var head = h("div.sn-head", null, [
      iconKey("+", t("sn.new"), function () { S.create(); }),
      grip,
      iconKey("↶", t("sn.undo", { k: APPLE ? "⌘Z" : "Ctrl+Z" }), function () { try { body.focus(); document.execCommand("undo"); } catch (x) { } }),
      iconKey("↷", t("sn.redo", { k: APPLE ? "⇧⌘Z" : "Ctrl+Y" }), function () { try { body.focus(); document.execCommand("redo"); } catch (x) { } }),
      iconKey("⋯", t("sn.menu"), function (b) { openMenu(n, b); }),
      iconKey("✕", t("sn.close"), function () { S.togglePin(n.id); })]);
    el.appendChild(head); el.appendChild(body);

    /* the tools: the typeface and size (Aa, Build 36), bold, italic, underline, strikethrough, a list, a picture, and Save
       (which Carpe Diem puts first) */
    var tools = h("div.sn-tools");
    function tool(label, cmd, title, cls) {
      var b = h("button.sn-tool" + (cls ? "." + cls : ""), { type: "button", title: title, "aria-label": title }, label);
      b.addEventListener("mousedown", function (e) { e.preventDefault(); });
      b.addEventListener("click", function (e) { e.preventDefault(); body.focus(); try { document.execCommand(cmd, false, null); } catch (x) { } keep(); });
      return b;
    }
    var aa = h("button.sn-tool.sn-aa", { type: "button", title: t("sn.style"), "aria-label": t("sn.style"), "aria-haspopup": "dialog" }, "Aa");
    aa.addEventListener("mousedown", function (e) { e.preventDefault(); });
    aa.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (styleOpen) { closeStyle(); return; } styleCard(n, el, aa.getBoundingClientRect()); });
    tools.appendChild(aa);
    tools.appendChild(tool("B", "bold", t("sn.bold"), "snb"));
    tools.appendChild(tool("I", "italic", t("sn.italic"), "sni"));
    tools.appendChild(tool("U", "underline", t("sn.underline"), "snu"));
    tools.appendChild(tool("ab", "strikeThrough", t("sn.strike"), "sns"));
    tools.appendChild(tool("•", "insertUnorderedList", t("sn.list")));
    var file = h("input.sn-file", { type: "file", accept: "image/*", hidden: true, tabindex: "-1", "aria-hidden": "true" });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0]; file.value = "";
      picture(f, function (src) { body.focus(); try { document.execCommand("insertImage", false, src); } catch (x) { } keep(); });
    });
    var pic = h("button.sn-tool.sn-pic", { type: "button", title: t("sn.image"), "aria-label": t("sn.image") }, U.icon("image", "sn-ico"));
    pic.addEventListener("mousedown", function (e) { e.preventDefault(); });
    pic.addEventListener("click", function (e) { e.preventDefault(); file.click(); });
    tools.appendChild(pic);
    var saveKey = h("button.sn-tool.sn-save", { type: "button", title: t("sn.saveTip"), "aria-label": t("sn.saveTip") }, t("sn.save"));
    saveKey.addEventListener("mousedown", function (e) { e.preventDefault(); });
    saveKey.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      n.doc = toModel(body, 0); save(true);
      saveKey.textContent = t("sn.saved"); setTimeout(function () { saveKey.textContent = t("sn.save"); }, 1200);
    });
    tools.appendChild(saveKey);
    el.appendChild(tools); el.appendChild(file);
    applyStyle(n, el);

    if (n.w) el.style.width = n.w + "px";
    if (n.h) el.style.height = n.h + "px";
    /* Build 36: a note never grows past the foot of the window (Clavis build 146); from there its words scroll inside it, following
       the pen (above) */
    el.__fit = function () {
      if (!el.isConnected) return;
      var top = el.getBoundingClientRect().top;
      el.style.maxHeight = Math.max(120, Math.round((innerHeight || 800) - Math.max(0, top) - 14)) + "px";
      if (body.__room != null) room(body);
    };
    setTimeout(el.__fit, 0);

    /* the corner: grows the note */
    var corner = h("div.sn-resize", { title: t("sn.resize") }), rz = null;
    corner.addEventListener("pointerdown", function (e) {
      e.preventDefault(); rz = { sx: e.clientX, sy: e.clientY, ow: el.offsetWidth, oh: el.offsetHeight };
      try { corner.setPointerCapture(e.pointerId); } catch (x) { }
    });
    corner.addEventListener("pointermove", function (e) {
      if (!rz) return;
      n.w = Math.max(150, rz.ow + (e.clientX - rz.sx)); n.h = Math.max(120, rz.oh + (e.clientY - rz.sy));
      el.style.width = n.w + "px"; el.style.height = n.h + "px";
    });
    corner.addEventListener("pointerup", function () { if (rz) { rz = null; save(); } });
    corner.addEventListener("pointercancel", function () { rz = null; });
    el.appendChild(corner);

    /* every edge grows it too (Carpe Diem's edges: four sides and three corners) */
    [["n", "ns-resize"], ["s", "ns-resize"], ["e", "ew-resize"], ["w", "ew-resize"], ["ne", "nesw-resize"], ["sw", "nesw-resize"], ["nw", "nwse-resize"]].forEach(function (g) {
      var k = g[0], edge = h("div.cd-sn-edge.cd-sn-edge-" + k, { "aria-hidden": "true" }), on = null;
      edge.style.cursor = g[1];
      edge.addEventListener("pointerdown", function (e) {
        e.preventDefault(); e.stopPropagation();
        var r = el.getBoundingClientRect();
        on = { sx: e.clientX, sy: e.clientY, x: n.x, y: n.y, w: r.width, h: r.height };
        try { edge.setPointerCapture(e.pointerId); } catch (x) { }
      });
      edge.addEventListener("pointermove", function (e) {
        if (!on) return;
        var dx = e.clientX - on.sx, dy = e.clientY - on.sy, x = on.x, y = on.y, w = on.w, hh = on.h;
        if (k.indexOf("e") >= 0) w = on.w + dx;
        if (k.indexOf("w") >= 0) { w = on.w - dx; x = on.x + dx; }
        if (k.indexOf("s") >= 0) hh = on.h + dy;
        if (k.indexOf("n") >= 0) { hh = on.h - dy; y = on.y + dy; }
        if (w < 150) { if (k.indexOf("w") >= 0) x -= 150 - w; w = 150; }
        if (hh < 120) { if (k.indexOf("n") >= 0) y -= 120 - hh; hh = 120; }
        n.w = Math.round(w); n.h = Math.round(hh); n.x = Math.max(0, Math.round(x)); n.y = Math.max(0, Math.round(y));
        el.style.width = n.w + "px"; el.style.height = n.h + "px"; el.style.left = n.x + "px"; el.style.top = n.y + "px";
      });
      function up() { if (on) { on = null; save(); } }
      edge.addEventListener("pointerup", up); edge.addEventListener("pointercancel", up);
      el.appendChild(edge);
    });

    /* the top: carries the note anywhere on the page; while carried, it lifts (Build 36, as Clavis's does) */
    var drag = null, frame = 0;
    function drop(kept) { if (!drag) return; drag = null; grip.style.cursor = ""; el.classList.remove("sn-dragging"); if (kept) save(); }
    grip.addEventListener("pointerdown", function (e) {
      drag = { sx: e.clientX, sy: e.clientY, ox: n.x || 90, oy: n.y || 100 };
      try { grip.setPointerCapture(e.pointerId); } catch (x) { }
      grip.style.cursor = "grabbing"; el.classList.add("sn-dragging");
    });
    grip.addEventListener("pointermove", function (e) {
      if (!drag) return;
      if (!(e.buttons & 1) && e.pointerType === "mouse") { drop(false); return; }
      n.x = Math.max(0, Math.min(drag.ox + (e.clientX - drag.sx), innerWidth - 214));
      n.y = Math.max(0, Math.min(drag.oy + (e.clientY - drag.sy), innerHeight - 164));
      if (frame) return;
      frame = requestAnimationFrame(function () { frame = 0; el.style.left = n.x + "px"; el.style.top = n.y + "px"; });
    });
    grip.addEventListener("pointerup", function () { drop(true); });
    grip.addEventListener("pointercancel", function () { drop(false); });

    /* where it stands: on the page, never off it */
    var x = Math.max(0, Math.min(n.x || 90, innerWidth - 214)), y = Math.max(0, Math.min(n.y || 100, innerHeight - 164));
    if ((n.x || 0) > innerWidth - 60 || (n.y || 0) > innerHeight - 60) { var i = notes().indexOf(n); if (i < 0) i = 0; x = 90 + (i % 5) * 20; y = 100 + (i % 5) * 20; }
    n.x = x; n.y = y;
    el.style.left = x + "px"; el.style.top = y + "px";
    el.style.zIndex = String(++Z);
    el.addEventListener("pointerdown", function () { el.style.zIndex = String(++Z); }, true);
    if (born && !still()) { el.classList.add("sn-pop"); setTimeout(function () { el.classList.remove("sn-pop"); }, 320); }
    return el;
  }

  /* ---------- the notes on the page ---------- */
  var pins = null;
  function render(bornId) {
    closeMenu(); closeStyle();
    if (!B.isOpen) { if (pins) { pins.remove(); pins = null; } return; }
    if (!pins || !pins.isConnected) { pins = h("div#sticky-pins", { role: "region", "aria-label": t("sn.title") }); document.body.appendChild(pins); }
    U.clear(pins);
    notes().filter(function (n) { return n.pinned; }).forEach(function (n) { pins.appendChild(card(n, n.id === bornId)); });
  }
  S.render = function () { render(); };
  var resizeWait = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeWait);
    resizeWait = setTimeout(function () {
      if (!B.isOpen || !pins) return;
      var moved = false;
      notes().forEach(function (n) {
        var x = Math.max(0, Math.min(n.x || 90, innerWidth - 214)), y = Math.max(0, Math.min(n.y || 100, innerHeight - 164));
        if (x !== n.x || y !== n.y) { n.x = x; n.y = y; moved = true; var el = cardOf(n.id); if (el) { el.style.left = x + "px"; el.style.top = y + "px"; } }
      });
      if (moved) { save(); fitAll(); }
    }, 180);
  });

  /* ---------- a note's ⋯ menu: its paper, fold, unpin, the list, copy, delete ----------
     Build 36: as the family's side menus (Ingenium 7.69, module r359: "its rows lie quietly in one raised card and rise under the
     pointer, and a sticky note's menu wears the same look, now the standard for every side menu"; her words for Clavis, 28 November
     2026: "the side menu for the sticky notes have the popped out look at rest that I hate"): its rows lie flat and rise only under
     the pointer, a fine line stands before Delete, and Delete wears the colour of danger (schedae.css). A paper chosen changes that
     note alone, in place, so the note being written keeps its pen and no other note moves. */
  function closeMenu() { var m = document.querySelector(".sticky-card-menu-back"); if (m) m.remove(); }
  function openMenu(n, btn) {
    closeMenu(); closeStyle();
    var back = h("div.sticky-card-menu-back");
    back.addEventListener("click", function (e) { if (e.target === back) back.remove(); });
    var r = btn.getBoundingClientRect(), left = Math.min(Math.round(r.left), (innerWidth || 360) - 214);
    var box = h("div.sn-menu", { role: "menu", "aria-label": t("sn.menu") });
    box.style.left = Math.max(8, left) + "px"; box.style.top = Math.max(8, Math.min(Math.round(r.bottom + 4), (innerHeight || 640) - 380)) + "px";
    var dots = h("div.sn-dots", { role: "group", "aria-label": t("sn.paper") });
    COLORS.forEach(function (c) {
      var d = h("button.sn-dot", { type: "button", "data-sn-col": c.id, "aria-label": t("sn.col." + c.id), "aria-pressed": String(col(n.color).id === c.id) });
      paperName(d, c.id);
      d.addEventListener("click", function () {
        n.color = c.id; save();
        var el = cardOf(n.id); if (el) el.setAttribute("data-sn-col", c.id);
        var rd = document.querySelector('[data-sn-row="' + n.id + '"] .sn-rowdot'); if (rd) { rd.setAttribute("data-sn-col", c.id); paperName(rd, c.id); }
        Array.prototype.forEach.call(dots.querySelectorAll(".sn-dot"), function (x) { x.setAttribute("aria-pressed", String(x.getAttribute("data-sn-col") === c.id)); });
      });
      dots.appendChild(d);
    });
    box.appendChild(dots);
    function item(label, fn, cls) { var b = h("button.sn-mbtn" + (cls ? "." + cls : ""), { type: "button", role: "menuitem" }, label); b.addEventListener("click", fn); box.appendChild(b); return b; }
    item(n.min ? t("sn.unfold") : t("sn.minimise"), function () { n.min = !n.min; save(); render(); });
    item(t("sn.unpin"), function () { back.remove(); S.togglePin(n.id); });
    item(t("sn.notesList"), function () { back.remove(); openPanel(); });
    item(t("sn.copyNote"), function () { back.remove(); S.copy(n.id); });
    box.appendChild(h("div.sn-menu-sep", { role: "separator" }));
    item(t("sn.delNote"), function () { back.remove(); S.remove(n.id); }, "sn-danger");
    back.appendChild(box); document.body.appendChild(back);
    var first = box.querySelector(".sn-mbtn"); if (first) try { first.focus({ preventScroll: true }); } catch (x) { }
  }

  /* ---------- the notes list (the 🗒️ key) ----------
     Build 36 (Ingenium 8.20 and 8.21; Clavis build 167; her words for Ingenium, 30 November and 1 December 2026: "I want to be able to
     filter and search through my notes by dates and other identifiers", "group them under a small toggle or button", and "I don't like
     how flat the new buttons and sections look ... It triggers my AuDHD sensory issues"): a small filter key in the search opens a calm
     card of four raised tiles (When, Which, Paper, Order), each showing its choice; a tile pressed, its few choices stand in its place
     with a back key; two switches show the days as headings or the date on each note; the count and Clear stand at its foot. The
     filters hold while the page is open; nothing about a note changes. Pressing a note's row brings that note to you (S.show); each row
     shows its day, and "put away" for a note that is not on the page; the title shows how many notes there are. */
  var F = { when: "all", which: "all", col: "", sort: "new", group: false, dates: false }, DEF = { when: "all", which: "all", col: "", sort: "new" }, FK = {};
  var SECS = ["today", "yesterday", "week", "month", "older"];
  function day0(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function whenOf(ts) {
    var now = Date.now(), t0 = day0(now); ts = +ts || 0;
    if (ts >= t0) return "today"; if (ts >= t0 - 864e5) return "yesterday"; if (ts >= t0 - 6 * 864e5) return "week";
    var a = new Date(ts), b = new Date(now); return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? "month" : "older";
  }
  function whenText(ts) { ts = +ts || 0; if (!ts) return ""; var d = new Date(ts); return E.fmtDate(d, "long") + ", " + E.fmtTime(d); }
  /* Build 43: E.fmtDay, each language's own form without this year (cutting the year off the end left Portuguese with "de") */
  function dayOf(ts) { return E.fmtDay(new Date(+ts)); }
  function filtered() { return F.when !== DEF.when || F.which !== DEF.which || F.col !== DEF.col || F.sort !== DEF.sort; }
  function countWords(n, all) { return n === all ? (all === 1 ? t("sn.count1") : t("sn.countN", { n: all })) : t("sn.countOf", { n: n, all: all }); }
  function filters(changed) {
    var wrap = h("span.sn-fwrap");
    var key = h("button.sn-fkey", { type: "button", "aria-label": t("sn.filter"), title: t("sn.filterTip"), "aria-expanded": "false" }, [U.icon("snFunnel", "sn-ico"), h("i.sn-fdot", { "aria-hidden": "true" })]);
    var pop = h("div.sn-fpop", { role: "group", "aria-label": t("sn.filter") });
    var backKey = h("button.sn-px.sn-back", { type: "button", "aria-label": t("sn.fBack"), title: t("sn.fBack") }, "\u2039");
    var ttl = h("span.sn-ptitle", null, t("sn.fTitle"));
    var px = h("button.sn-px", { type: "button", "aria-label": t("sn.fClose"), title: t("sn.fClose") }, "\u00d7");
    backKey.hidden = true;
    pop.appendChild(h("div.sn-phead", null, [backKey, ttl, px]));
    var used = []; notes().forEach(function (n) { var c = col(n.color).id; if (used.indexOf(c) < 0) used.push(c); });
    used.sort(function (a, b) { return COLORS.indexOf(col(a)) - COLORS.indexOf(col(b)); });
    var K = [
      { k: "when", lab: "sn.k.when", icon: "clock", opts: [["all", "sn.w.all"], ["today", "sn.w.today"], ["week", "sn.w.week"], ["month", "sn.w.month"], ["older", "sn.w.older"]] },
      { k: "which", lab: "sn.k.which", icon: "snPin", opts: [["all", "sn.h.all"], ["pinned", "sn.h.pinned"], ["away", "sn.h.away"]] },
      { k: "col", lab: "sn.k.col", icon: "snPaper", opts: [["", "sn.c.all"]].concat(used.map(function (c) { return [c, "sn.nm." + c]; })) },
      { k: "sort", lab: "sn.k.sort", icon: "snOrder", opts: [["new", "sn.o.new"], ["old", "sn.o.old"], ["az", "sn.o.az"]] }];
    var tiles = h("div.sn-tiles"), tray = h("div.sn-tray", { role: "radiogroup" }), tgs = h("div.sn-tgs"), foot = h("div.sn-pfoot"), openK = "";
    tray.hidden = true;
    function lab(x) { for (var i = 0; i < x.opts.length; i++) if (x.opts[i][0] === F[x.k]) return t(x.opts[i][1]); return t(x.opts[0][1]); }
    K.forEach(function (x) {
      var tile = h("button.sn-tile", { type: "button", "aria-expanded": "false", "data-k": x.k }, [h("i.sn-ti", null, U.icon(x.icon, "sn-ico")), h("span.sn-tl", null, t(x.lab))]);
      x.v = h("b.sn-tv"); tile.appendChild(x.v); x.tile = tile;
      tile.addEventListener("click", function (e) { view(openK === x.k ? "" : x.k, e.detail === 0); });
      tiles.appendChild(tile);
    });
    var count = h("span.sn-fcount", { "aria-live": "polite" }), clear = h("button.sn-clear", { type: "button" }, t("sn.clear"));
    function now() {
      K.forEach(function (x) { x.v.textContent = lab(x); x.tile.classList.toggle("chg", F[x.k] !== DEF[x.k]); x.tile.setAttribute("aria-label", t(x.lab) + ": " + lab(x)); });
      key.classList.toggle("on", filtered()); clear.disabled = !filtered();
    }
    function view(k, keyed) {
      var was = openK; openK = k;
      K.forEach(function (x) { x.tile.setAttribute("aria-expanded", x.k === k ? "true" : "false"); });
      U.clear(tray);
      tray.hidden = !k; tiles.hidden = !!k; tgs.hidden = !!k; foot.hidden = !!k; backKey.hidden = !k; setTimeout(fit, 0);
      if (!k) {
        ttl.textContent = t("sn.fTitle");
        if (was && keyed) { var t0 = tiles.querySelector('[data-k="' + was + '"]'); try { if (t0) t0.focus(); } catch (e) { } }
        return;
      }
      var x = K.filter(function (y) { return y.k === k; })[0];
      ttl.textContent = t(x.lab); tray.setAttribute("aria-label", t(x.lab));
      x.opts.forEach(function (o) {
        var b = h("button.sn-opt", { type: "button", role: "radio", "aria-checked": F[k] === o[0] ? "true" : "false" });
        b.appendChild(k === "col" && o[0] ? h("i.sn-rowdot.sn-sws", { "data-sn-col": o[0], "aria-hidden": "true" }) : h("i.sn-ck", { "aria-hidden": "true" }));
        b.appendChild(h("span", null, t(o[1])));
        b.addEventListener("click", function (e) {
          F[k] = o[0];
          Array.prototype.forEach.call(tray.querySelectorAll(".sn-opt"), function (y) { y.setAttribute("aria-checked", y === b ? "true" : "false"); });
          now(); changed();
          var kd = e.detail === 0; setTimeout(function () { if (openK === k) view("", kd); }, 170);
        });
        tray.appendChild(b);
      });
      if (keyed) { var f = tray.querySelector('[aria-checked="true"]') || tray.querySelector(".sn-opt"); try { if (f) f.focus(); } catch (e) { } }
    }
    [["group", "sn.t.group"], ["dates", "sn.t.dates"]].forEach(function (o) {
      var b = h("button.sn-tog", { type: "button", role: "switch", "aria-checked": F[o[0]] ? "true" : "false", "aria-label": t(o[1]) }, [h("i", { "aria-hidden": "true" })]);
      var row = h("div.sn-tg", null, [h("span", null, t(o[1])), b]);
      b.addEventListener("click", function (e) { e.stopPropagation(); F[o[0]] = !F[o[0]]; b.setAttribute("aria-checked", F[o[0]] ? "true" : "false"); changed(); });
      row.addEventListener("click", function (e) { if (e.target !== b && !b.contains(e.target)) b.click(); });
      tgs.appendChild(row);
    });
    clear.addEventListener("click", function () { F.when = DEF.when; F.which = DEF.which; F.col = DEF.col; F.sort = DEF.sort; now(); changed(); });
    foot.appendChild(count); foot.appendChild(clear);
    FK.count = function (n, all) { count.textContent = countWords(n, all); };
    [tiles, tray, tgs, foot].forEach(function (e) { pop.appendChild(e); });
    /* the list stands on the foot of the window: it grows upward to hold the card whole, never letting it fall below the window */
    function fit() {
      var panel = wrap.closest(".sn-panel"); if (!panel) return;
      panel.style.minHeight = ""; if (!pop.classList.contains("open")) return;
      var need = Math.ceil(pop.getBoundingClientRect().bottom - panel.getBoundingClientRect().top) + 14;
      if (need > panel.offsetHeight) panel.style.minHeight = Math.min(need, innerHeight - 36) + "px";
    }
    function open(on, keyed) {
      pop.classList.toggle("open", on); key.setAttribute("aria-expanded", on ? "true" : "false");
      if (!on) view(""); fit();
      if (on && keyed) { try { tiles.firstChild.focus(); } catch (e) { } }
    }
    FK.open = function () { return pop.classList.contains("open"); };
    FK.shut = function () { open(false); try { key.focus(); } catch (e) { } };
    FK.back = function () { if (openK) { view("", true); return true; } return false; };
    key.addEventListener("click", function (e) { e.stopPropagation(); open(!pop.classList.contains("open"), e.detail === 0); });
    px.addEventListener("click", function () { FK.shut(); });
    backKey.addEventListener("click", function (e) { view("", e.detail === 0); });
    pop.addEventListener("click", function (e) { e.stopPropagation(); });
    wrap.addEventListener("filters-away", function () { if (pop.classList.contains("open")) open(false); });
    now(); wrap.appendChild(key); wrap.appendChild(pop);
    return wrap;
  }
  function panelOpen() { return !!document.querySelector(".sticky-panel-back"); }
  /* closed, the list gives the keyboard back to the 🗒️ key (Build 36, as Clavis's) */
  function closePanel(quiet) {
    var p = document.querySelector(".sticky-panel-back"); if (!p) return;
    p.remove(); FK = {};
    if (!quiet) { var k = document.getElementById("rail-notes"); if (k) try { k.focus({ preventScroll: true }); } catch (x) { } }
  }
  function rowOf(n) {
    var c = col(n.color), r = h("div.sn-row", { "data-sn-row": n.id });
    r.__pv = plain(n.doc).toLowerCase(); r.__n = n;
    var tip = n.pinned ? t("sn.showTip") : t("sn.backTip");
    var small = (n.pinned ? "" : t("sn.away") + (n.ts ? " · " : "")) + (n.ts ? dayOf(n.ts) : "");
    var main = h("button.sn-row-main", { type: "button", title: tip, "aria-label": tip + ": " + preview(n) }, [
      paperName(h("span.sn-rowdot", { "data-sn-col": c.id, "aria-hidden": "true" }), c.id),
      h("span.sn-row-t", null, [h("b.sn-rowtext", null, preview(n)), small ? h("small.sn-row-day", null, small) : null])]);
    main.addEventListener("click", function () { closePanel(true); S.show(n.id); });
    r.appendChild(main);
    var wh = h("div.sn-row-when", null, whenText(n.ts)); wh.hidden = !F.dates; r.appendChild(wh);
    var pin = h("button.sn-b.sn-b-soft", { type: "button" }, n.pinned ? t("sn.unpinShort") : t("sn.pin"));
    pin.addEventListener("click", function () { S.togglePin(n.id); });
    var copy = h("button.sn-b.sn-b-soft", { type: "button" }, t("sn.copy"));
    copy.addEventListener("click", function () { S.copy(n.id).then(function (ok) { if (!ok) return; copy.textContent = t("sn.copiedShort"); setTimeout(function () { copy.textContent = t("sn.copy"); }, 1200); }); });
    var del = h("button.sn-b.sn-b-ghost.sn-del", { type: "button" }, t("delete"));
    del.addEventListener("click", function () { S.remove(n.id); });
    r.appendChild(h("div.sn-row-keys", null, [pin, copy, del]));
    return r;
  }
  function openPanel() {
    closePanel(true); closeMenu(); closeStyle();
    if (!B.isOpen) return;
    var back = h("div.sticky-panel-back");
    back.addEventListener("click", function (e) { if (e.target === back) closePanel(); });
    var box = h("div.sn-panel", { role: "dialog", "aria-modal": "true", "aria-labelledby": "snPanelTitle" });
    var newKey = h("button.sn-b.sn-b-primary#snNew", { type: "button" }, t("sn.new"));
    /* the list steps aside so the new note can be written in at once (Carpe Diem keeps its list open here) */
    newKey.addEventListener("click", function () { closePanel(true); S.create(); });
    var list = notes();
    box.appendChild(h("div.sn-panel-head", null, [
      h("h3.sn-panel-title#snPanelTitle", null, t("sn.title")),
      list.length ? h("span.sn-count", { title: countWords(list.length, list.length), "aria-label": countWords(list.length, list.length) }, String(list.length)) : null,
      newKey]));
    var rows = h("div.sn-rows"), q = null, allRows = [];
    if (list.length) {
      q = h("input.sn-search#snSearch", { type: "search", placeholder: t("sn.search"), "aria-label": t("sn.search"), autocomplete: "off", spellcheck: "false" });
      q.addEventListener("input", function () { show(); });
      var sw = h("div.sn-sw"); sw.appendChild(q); sw.appendChild(filters(function () { show(); })); box.appendChild(sw);
    } else box.appendChild(h("p.sn-empty", null, t("sn.empty")));
    list.forEach(function (n) { allRows.push(rowOf(n)); });
    function show() {
      var v = q ? q.value.toLowerCase().trim() : "";
      U.clear(rows);
      var shown = allRows.filter(function (r) {
        var n = r.__n, k = whenOf(n.ts);
        if (v && (r.__pv || "").indexOf(v) < 0) return false;
        if (F.when === "today" && k !== "today") return false;
        if (F.when === "week" && !(k === "today" || k === "yesterday" || k === "week")) return false;
        if (F.when === "month" && k === "older") return false;
        if (F.when === "older" && k !== "older") return false;
        if (F.which === "pinned" && !n.pinned) return false;
        if (F.which === "away" && n.pinned) return false;
        if (F.col && col(n.color).id !== F.col) return false;
        return true;
      });
      shown.sort(function (a, b) {
        var x = a.__n, y = b.__n;
        if (F.sort === "az") return (a.__pv || "").localeCompare(b.__pv || "");
        if (F.sort === "old") return (x.ts || 0) - (y.ts || 0);
        return F.sort === "new" && !filtered() ? ((y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) || (y.ts || 0) - (x.ts || 0)) : (y.ts || 0) - (x.ts || 0);
      });
      allRows.forEach(function (r) { var w = r.querySelector(".sn-row-when"); if (w) w.hidden = !F.dates; });
      if (!shown.length && list.length) rows.appendChild(h("p.sn-empty", null, t("sn.noMatch")));
      else if (!F.group || F.sort === "az") shown.forEach(function (r) { rows.appendChild(r); });
      else {
        var g = {}; shown.forEach(function (r) { var k = whenOf(r.__n.ts); (g[k] = g[k] || []).push(r); });
        (F.sort === "old" ? SECS.slice().reverse() : SECS).forEach(function (sc) {
          if (!g[sc]) return;
          rows.appendChild(h("div.sn-sec", null, t("sn.s." + sc)));
          g[sc].forEach(function (r) { rows.appendChild(r); });
        });
      }
      if (FK.count) FK.count(shown.length, allRows.length);
    }
    show();
    box.appendChild(rows);
    back.appendChild(box); document.body.appendChild(back);
    box.addEventListener("click", function (e) { if (!e.target.closest(".sn-fwrap")) { var w = box.querySelector(".sn-fwrap"); if (w) w.dispatchEvent(new Event("filters-away")); } });
    setTimeout(function () { try { (q || newKey).focus({ preventScroll: true }); } catch (x) { } }, 30);
  }
  /* a note brought from the list: onto the page if it was put away, to the front, with a soft light round it for a moment and the
     pen in it (Build 36, as Clavis's and Ingenium's lists) */
  S.show = function (id) {
    var n = byId(id); if (!n) return;
    if (!n.pinned) { n.pinned = true; save(); render(); }
    var el = cardOf(id); if (!el) return;
    el.style.zIndex = String(++Z); el.classList.remove("sn-flash"); void el.offsetWidth;
    if (!still()) { el.classList.add("sn-flash"); setTimeout(function () { el.classList.remove("sn-flash"); }, 1300); }
    var b = el.querySelector(".sn-body"); if (b) try { b.focus({ preventScroll: true }); } catch (e) { }
  };
  S.panel = openPanel;
  S.toggle = function () { if (panelOpen()) closePanel(); else { openPanel(); snd("page"); } };

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (document.getElementById("cd-em-menu")) return;
    if (styleOpen) { e.preventDefault(); e.stopPropagation(); closeStyle(); return; }
    if (document.querySelector(".sticky-card-menu-back")) { e.preventDefault(); closeMenu(); return; }
    if (FK.open && FK.open()) { e.preventDefault(); if (!FK.back()) FK.shut(); return; }
    if (panelOpen()) { e.preventDefault(); closePanel(); }
  }, true);

  /* the notes follow the person: shown when the books open, put away when they lock */
  B.on("open", function () { setTimeout(render, 0); });
  B.on("user", function () { closePanel(true); setTimeout(render, 0); });
  B.on("lock", function () { closePanel(true); closeMenu(); closeStyle(); if (pins) { pins.remove(); pins = null; } });
  /* Build 36: a change of language draws the notes again at once, their tips and their "Write a note" line with them (as Clavis's) */
  var langNow = document.documentElement.lang;
  try {
    new MutationObserver(function () {
      var l = document.documentElement.lang; if (l === langNow) return; langNow = l;
      if (!B.isOpen || !pins) return;
      var a = document.activeElement, keepId = a && a.closest && a.closest(".sticky-note") ? a.closest(".sticky-note").getAttribute("data-sn-id") : null;
      render();
      if (keepId) { var el = cardOf(keepId), b = el && el.querySelector(".sn-body"); if (b) try { b.focus({ preventScroll: true }); } catch (x) { } }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  } catch (e) { }
})();
