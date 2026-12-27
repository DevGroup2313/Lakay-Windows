/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   The page (Build 44, shown to the owner first as a preview): the Author Studio's tab for working on any room of Lakay
   where it stands, as the owner's other apps have it in their own studios. This is Lakay's own copy, written for Lakay.
   Point at a part and it lifts; press it, and a bar beside it rewrites it, copies, cuts or pastes it, deletes it, moves
   it, adds the owner's own words after it, or changes its look in Lakay's own colours, by day and by night.
   Every change is data, never code: a short list kept with the Studio's other choices (E.custom.page), checked field by
   field (E.cleanPage), written in the ledger, carried in backups, and laid on each room as Lakay draws it. The page never
   changes money, records, receipts or the fields people type in, and it rewrites only Lakay's own words. A part is known
   by the phrase it shows (k:key), so a change made in one language holds in every language Lakay speaks; rewritten words
   are written in one language and show in that language. */
"use strict";
(function () {
  var U = E.util, h = U.h, t = E.t, ui = E.ui, S = E.studio;
  var PART = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,figure,section,article,aside,header,footer,button,[class*="card"],[class*="tile"],.lk-pg-add,.lk-pg-copy';
  /* records, money and fields: The page goes around them, to the part that holds them */
  var REC = 'input,textarea,select,option,table,canvas,video,iframe,[contenteditable="true"],.receipt,.paper,.slip,.ticket-lines,.totals,.qty,.trow,.tline,.pay-row,.item-top,[data-rec]';
  var SKIP = { studio: 1, web: 1 };
  var MAX = 400;
  var KINDS = ["heading", "paragraph", "line", "key", "card", "tile", "section", "picture", "addition", "copy", "part"];
  var LOOK = { size: ["0.85", "1.15", "1.3", "1.5"], weight: ["400", "700"], align: ["left", "center", "right"], color: ["house", "gold", "ink", "soft"] };
  var SNAP = ["div", "span", "p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "strong", "em", "b", "i", "small", "section", "article", "header", "footer", "figure", "figcaption", "blockquote"];
  var RX = { room: /^[a-z]{2,20}$/, step: /^[a-z][a-z0-9-]{0,20}(#[A-Za-z][A-Za-z0-9_-]{0,59})?:\d{1,4}$/, id: /^[a-z0-9]{6,16}$/, cls: /^[a-z][a-z0-9-]{0,40}$/ };
  var MARKS = { fr: ["«\u00a0", "\u00a0»"], es: ["«", "»"], pt: ["«", "»"], it: ["«", "»"], de: ["„", "“"] };
  var own = Object.prototype.hasOwnProperty;
  var P = E.page = { on: false, room: "", up: null, ch: null, bar: null, look: null, dock: null, clip: null, edit: null, mo: null, moRoot: null, undo: [] };

  function clip(s, n) { return (typeof s === "string" ? s : "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, n); }
  function okPath(p) { return typeof p === "string" && p.length > 0 && p.length <= 900 && p.split("/").length <= 40 && p.split("/").every(function (s) { return RX.step.test(s); }); }
  function q(s) { var m = MARKS[E.lang] || ["“", "”"]; return m[0] + s + m[1]; }
  function short(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function uid() { return (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).replace(/[^a-z0-9]/g, "").slice(0, 14); }
  function list() { return copy((E.custom && E.custom.page) || []); }
  /* one message at a time: a new one takes the place of the last */
  function say(text, kind) { if (P.toast && P.toast.parentNode) P.toast.remove(); P.toast = ui.toast(text, kind); return P.toast; }

  /* ---------- the list, checked field by field: only what The page knows, only text, within limits ---------- */
  function cleanSnap(n, depth, count) {
    if (!n || typeof n !== "object" || depth > 8 || ++count.n > 300) return null;
    if (typeof n.i === "string") return typeof ICONS === "object" && own.call(ICONS, n.i) ? { i: n.i } : null;
    if (n.g === undefined && (typeof n.x === "string" || typeof n.p === "string")) {
      var tx = { x: clip(n.x, 600) }; if (typeof n.p === "string" && own.call(E.dict.en, n.p)) tx.p = n.p;
      return tx.x || tx.p ? tx : null;
    }
    if (n.g !== "key" && SNAP.indexOf(n.g) < 0) return null;
    var o = { g: n.g };
    if (typeof n.c === "string") { var cs = n.c.split(/\s+/).filter(function (x) { return RX.cls.test(x) && x.indexOf("lk-pg-") !== 0; }).slice(0, 8); if (cs.length) o.c = cs.join(" "); }
    if (Array.isArray(n.k)) { var k = []; for (var i = 0; i < n.k.length && i < 80; i++) { var s = cleanSnap(n.k[i], depth + 1, count); if (s) k.push(s); } if (k.length) o.k = k; }
    return o;
  }
  E.cleanPage = function (arr) {
    var out = []; if (!Array.isArray(arr)) return out;
    arr.slice(0, MAX).forEach(function (o) {
      if (!o || typeof o !== "object" || ["text", "hide", "move", "add", "paste", "look"].indexOf(o.t) < 0) return;
      if (typeof o.room !== "string" || !RX.room.test(o.room) || !okPath(o.path)) return;
      var c = { t: o.t, room: o.room, path: o.path, sig: clip(o.sig, 120), kd: KINDS.indexOf(o.kd) >= 0 ? o.kd : "part", w: clip(o.w, 60),
        at: typeof o.at === "number" && isFinite(o.at) && o.at > 0 ? Math.round(o.at) : 0 };
      if (o.t === "text") { if (E.LANGS.indexOf(o.lang) < 0) return; c.lang = o.lang; c.to = clip(o.to, 400).replace(/\s+/g, " ").trim(); if (!c.to) return; }
      else if (o.t === "move") { if (o.dir !== 1 && o.dir !== -1) return; c.dir = o.dir; }
      else if (o.t === "add") { if (!RX.id.test(o.id || "")) return; c.id = o.id; c.text = clip(o.text, 2000).trim(); if (!c.text) return; }
      else if (o.t === "paste") { if (!RX.id.test(o.id || "")) return; c.id = o.id; c.snap = cleanSnap(o.snap, 0, { n: 0 }); if (!c.snap || !c.snap.g) return; }
      else if (o.t === "look") {
        var st = {}, s = o.style && typeof o.style === "object" ? o.style : {};
        Object.keys(LOOK).forEach(function (k) { if (LOOK[k].indexOf(s[k]) >= 0) st[k] = s[k]; });
        if (!Object.keys(st).length) return; c.style = st;
      }
      out.push(c);
    });
    return out;
  };

  /* ---------- reading the room: its parts, their words, and the phrase each one shows ---------- */
  function root() { return document.getElementById("room"); }
  function rec(el) { return !!(el && el.closest && el.closest(REC)); }
  function words(el) {
    var out = [];
    (function walk(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) out.push(c.nodeValue);
        else if (c.nodeType === 1 && c.getAttribute("aria-hidden") !== "true" && !c.hasAttribute("data-lkpg-hidden")) walk(c);
      }
    })(el);
    return out.join(" ").replace(/\s+/g, " ").trim();
  }
  /* each phrase as it reads now (with the owner's own words from the Words tab), to the name it is kept under */
  var IDX = null, IDXKEY = "";
  function index() {
    var mine = E.custom && E.custom.words && E.custom.words[E.lang], key = E.lang + "|" + (mine ? JSON.stringify(mine) : "");
    if (IDX && IDXKEY === key) return IDX;
    IDX = Object.create(null); IDXKEY = key;
    Object.keys(E.dict.en).sort().forEach(function (k) {
      var s = t(k); if (typeof s !== "string" || s.indexOf("{") >= 0) return;
      s = s.replace(/\s+/g, " ").trim(); if (s.length < 2 || s.length > 300) return;
      if (!(s in IDX)) IDX[s] = k;
    });
    return IDX;
  }
  /* the phrases with blanks ({n}, {name}) as patterns, the most particular first, so that a part showing a filled phrase
     ("3 on the clock") is known by that phrase in every language */
  var TPL = null, TPLKEY = "", FILLED = Object.create(null);
  function templates() {
    index();
    if (TPL && TPLKEY === IDXKEY) return TPL;
    TPL = []; TPLKEY = IDXKEY; FILLED = Object.create(null);
    Object.keys(E.dict.en).sort().forEach(function (k) {
      var s = t(k); if (typeof s !== "string" || s.indexOf("{") < 0 || s.length > 300) return;
      s = s.replace(/\s+/g, " ").trim();
      var lit = s.replace(/\{\w+\}/g, "").replace(/\s+/g, ""); if (lit.length < 3) return;
      var rx = "^" + s.split(/\{\w+\}/).map(function (x) { return x.replace(/[.*+?^$|()[\]{}\\]/g, "\\$&"); }).join("(.+?)") + "$";
      try { TPL.push([new RegExp(rx), k, lit.length]); } catch (e) { }
    });
    TPL.sort(function (a, b) { return b[2] - a[2] || (a[1] < b[1] ? -1 : 1); });
    return TPL;
  }
  function filled(w) {
    var all = templates();
    if (w in FILLED) return FILLED[w];
    var k = ""; for (var i = 0; i < all.length; i++) if (all[i][0].test(w)) { k = all[i][1]; break; }
    FILLED[w] = k; return k;
  }
  function sig(el) {
    if (!el) return "";
    var a = el.getAttribute("data-lkpg-sig"); if (a) return a;
    if (el.id && /^[A-Za-z][A-Za-z0-9_-]{0,59}$/.test(el.id)) return "#" + el.id;
    var w = words(el); if (!w) return "";
    var k = index()[w]; if (k) return "k:" + k;
    var f = filled(w); if (f) return "f:" + f;
    /* a part that shows data (a count, a name) is known by the fixed name of a part inside it, the same in every language */
    var inner = el.querySelector("[id]");
    if (inner && /^[A-Za-z][A-Za-z0-9_-]{0,59}$/.test(inner.id) && !inner.closest("[data-lkpg-add]")) return "has:#" + inner.id;
    var hd = el.querySelector("h1,h2,h3,h4,h5,h6,strong");
    if (hd && !rec(hd)) { var hk = index()[words(hd)]; if (hk) return "in:" + hk; }
    return w.slice(0, 80);
  }
  function kind(el) {
    var g = el.tagName.toLowerCase(), c = String(el.getAttribute("class") || "");
    if (el.classList.contains("lk-pg-add")) return "addition";
    if (el.classList.contains("lk-pg-copy")) return "copy";
    if (/^h[1-6]$/.test(g)) return "heading";
    if (g === "p") return "paragraph"; if (g === "li") return "line"; if (g === "button") return "key";
    if (/card/.test(c)) return "card"; if (/tile/.test(c)) return "tile"; if (g === "figure") return "picture";
    return "section";
  }
  function partName(el) { var w = words(el); return t("page.kind." + kind(el)) + (w ? " " + q(short(w, 40)) : ""); }
  function pathOf(el) {
    var v = root(), a = [];
    while (el && el !== v) {
      var p = el.parentElement; if (!p) return "";
      var i = 0, s = el.previousElementSibling; while (s) { i++; s = s.previousElementSibling; }
      a.unshift(el.tagName.toLowerCase() + (el.id && /^[A-Za-z][A-Za-z0-9_-]{0,59}$/.test(el.id) ? "#" + el.id : "") + ":" + i);
      el = p;
    }
    var path = el === v ? a.join("/") : "";
    return okPath(path) ? path : "";
  }
  function find(path) {
    var el = root(); if (!el || !okPath(path)) return null;
    var parts = path.split("/");
    for (var i = 0; i < parts.length; i++) {
      var m = /^([a-z][a-z0-9-]*)(#[^:]*)?:(\d+)$/.exec(parts[i]); if (!m) return null;
      var c = el.children[+m[3]]; if (!c || c.tagName.toLowerCase() !== m[1] || (m[2] && "#" + c.id !== m[2])) return null;
      el = c;
    }
    return el;
  }
  function partOf(target) {
    var v = root(); if (!P.on || !v || SKIP[P.room] || !target || !target.closest || !v.contains(target)) return null;
    var e = target.closest(PART);
    while (e && e !== v && v.contains(e) && (rec(e) || e.hasAttribute("data-lkpg-hidden"))) e = e.parentElement ? e.parentElement.closest(PART) : null;
    return e && e !== v && v.contains(e) ? e : null;
  }
  /* the one piece of text that carries a part's words, when there is exactly one */
  function textNode(el) {
    var found = [];
    (function walk(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3 && c.nodeValue.trim()) found.push(c);
        else if (c.nodeType === 1 && c.getAttribute("aria-hidden") !== "true") walk(c);
      }
    })(el);
    return found.length === 1 ? found[0] : null;
  }

  /* ---------- copies: a part's shape and words as data, drawn again with Lakay's own pieces ---------- */
  var DNAME = null;
  function iconName(svg) {
    if (typeof ICONS !== "object") return "";
    if (!DNAME) { DNAME = {}; Object.keys(ICONS).forEach(function (k) { DNAME[ICONS[k]] = k; }); }
    var p = svg.querySelector("path"); return p && own.call(DNAME, p.getAttribute("d")) ? DNAME[p.getAttribute("d")] : "";
  }
  function snapOf(el, depth, count) {
    depth = depth || 0; count = count || { n: 0 };
    if (depth > 8 || count.n > 300) return null;
    if (el.nodeType === 3) {
      var x = el.nodeValue.replace(/\s+/g, " "); if (!x.trim()) return x ? { x: " " } : null;
      var k = index()[x.trim()]; return k ? { x: x, p: k } : { x: x };
    }
    if (el.nodeType !== 1 || el.hasAttribute("data-lkpg-hidden") || rec(el)) return null;
    var g = el.tagName.toLowerCase();
    if (g === "svg") { var nm = iconName(el); return nm ? { i: nm } : null; }
    if (g === "button") g = "key";
    if (g !== "key" && SNAP.indexOf(g) < 0) return null;
    count.n++;
    var o = { g: g }, cls = String(el.getAttribute("class") || "").split(/\s+/).filter(function (c) { return RX.cls.test(c) && c.indexOf("lk-pg-") !== 0; });
    if (cls.length) o.c = cls.slice(0, 8).join(" ");
    var kids = [];
    for (var c = el.firstChild; c; c = c.nextSibling) { var s = snapOf(c, depth + 1, count); if (s) kids.push(s); }
    if (kids.length) o.k = kids;
    return o;
  }
  function build(n) {
    if (n.i) return U.icon(n.i);
    if (n.g === undefined) return document.createTextNode(n.p ? " " + t(n.p) + " " : n.x);
    var el = n.g === "key" ? h("span.key.lk-pg-inert") : document.createElement(n.g);
    if (n.c) n.c.split(" ").forEach(function (c) { if (c !== "key") el.classList.add(c); });
    (n.k || []).forEach(function (m) { el.appendChild(build(m)); });
    return el;
  }

  /* ---------- laying the changes on a room, as Lakay draws it and as its parts arrive ---------- */
  function setWords(el, to) {
    var tn = textNode(el);
    if (tn) { var was = tn.nodeValue, now = was.replace(was.trim(), to); if (was !== now) tn.nodeValue = now; }
  }
  function lookOn(el, st) {
    ["font-size", "font-weight", "text-align", "color"].forEach(function (p) { el.style.removeProperty(p); });
    el.removeAttribute("data-lkpg-look");
    if (!st) return;
    if (st.size) { var base = parseFloat(getComputedStyle(el).fontSize) || 16; el.style.setProperty("font-size", (base * parseFloat(st.size)).toFixed(1) + "px", "important"); }
    if (st.weight) el.style.setProperty("font-weight", st.weight, "important");
    if (st.align) el.style.setProperty("text-align", st.align, "important");
    if (st.color) el.style.setProperty("color", "var(--lkpg-" + st.color + ")", "important");
    el.setAttribute("data-lkpg-look", "1");
  }
  function opKey(o) { return o.t + "|" + o.at + "|" + o.path; }
  function one(o) {
    if (o.t === "text" && o.lang !== E.lang) return true;
    var el = find(o.path); if (!el || (o.sig && sig(el) !== o.sig)) return false;
    if (o.t === "text") { if (!el.getAttribute("data-lkpg-sig")) el.setAttribute("data-lkpg-sig", o.sig); setWords(el, o.to); }
    else if (o.t === "hide") el.setAttribute("data-lkpg-hidden", "1");
    else if (o.t === "move") {
      var p = el.parentElement, key = opKey(o), done = false;
      Array.prototype.forEach.call(p.children, function (c) { if (c.__lkpgMv && c.__lkpgMv[key]) done = true; });
      if (done) return true;
      var s = el; do { s = o.dir < 0 ? s.previousElementSibling : s.nextElementSibling; } while (s && s.hasAttribute("data-lkpg-hidden"));
      if (!s) return false;
      p.insertBefore(el, o.dir < 0 ? s : s.nextSibling);
      el.__lkpgMv = el.__lkpgMv || {}; el.__lkpgMv[key] = 1;
    }
    else if (o.t === "add" || o.t === "paste") {
      if (root().querySelector('[data-lkpg-add="' + o.id + '"]')) return true;
      var n = o.t === "add" ? h("p.lk-pg-add", null, o.text) : build(o.snap);
      if (o.t === "paste") n.classList.add("lk-pg-copy");
      n.setAttribute("data-lkpg-add", o.id); n.setAttribute("data-lkpg-sig", "add:" + o.id);
      el.parentElement.insertBefore(n, el.nextSibling);
    }
    else if (o.t === "look") lookOn(el, o.style);
    return true;
  }
  function lay() {
    var v = root(); if (!v || SKIP[P.room] || P.edit) return;
    ((E.custom && E.custom.page) || []).forEach(function (o) {
      if (o.room !== P.room) return;
      if (o.t === "add") { var a = v.querySelector('[data-lkpg-add="' + o.id + '"]'); if (a && a.textContent !== o.text) a.textContent = o.text; }
      try { one(o); } catch (e) { }
    });
    if (P.mo) P.mo.takeRecords();
  }
  function watch() {
    var v = root(); if (!v || !window.MutationObserver) return;
    if (P.mo && P.moRoot === v) return;
    if (P.mo) P.mo.disconnect();
    var timer = 0;
    P.mo = new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(lay, 80); });
    P.mo.observe(v, { childList: true, subtree: true }); P.moRoot = v;
  }
  /* ui.go calls this as each room is drawn (10-ui.js) */
  P.drawn = function (room) {
    P.room = room; endEdit(false); unchoose(); lift(null);
    if (P.bar && P.bar.getAttribute("data-lang") !== E.lang) { P.bar.remove(); P.bar = null; }
    lay(); watch();
    if (P.on) paintDock();
  };

  /* ---------- keeping a change: the Studio's own save, so the ledger has its line ---------- */
  function keep(next, msg, noUndo) {
    if (next.length > MAX) { say(t("page.t.full", { n: MAX })); return Promise.resolve(false); }
    var before = list(), c = copy(E.custom || {}); c.page = next;
    return S.save(c, true).then(function (ok) {
      if (ok) { if (!noUndo) { P.undo.push(before); if (P.undo.length > 60) P.undo.shift(); } if (msg) say(msg, "good"); }
      if (P.on) paintDock();
      return ok;
    });
  }
  function base(el, ty) { return { t: ty, room: P.room, path: pathOf(el), sig: sig(el), kd: kind(el), w: short(words(el), 60), at: Date.now() }; }
  function samePart(a, b) { return a.room === b.room && a.path === b.path && a.sig === b.sig; }
  function record(o) {
    if (!o.path) { say(t("page.t.cannot")); return Promise.resolve(false); }
    var next = list();
    if (o.t === "look") next = next.filter(function (x) { return !(x.t === "look" && samePart(x, o)); });
    if (!(o.t === "look" && !Object.keys(o.style || {}).length)) next.push(o);
    return keep(next, t("page.t.kept")).then(function (ok) { if (ok) lay(); return ok; });
  }
  function redraw() { endEdit(false); unchoose(); if (ui.current) ui.refresh(); }
  function undo(fromStudio) {
    var c = copy(E.custom || {});
    if (P.undo.length) c.page = P.undo.pop();
    else {
      var all = list(); if (!all.length) { say(t("page.t.nothingUndo")); return; }
      var last = 0; all.forEach(function (o, i) { if (o.at >= all[last].at) last = i; }); all.splice(last, 1); c.page = all;
    }
    S.save(c, true).then(function (ok) { if (ok) { say(t("page.t.undone"), "good"); redraw(); if (P.on) paintDock(); } });
  }
  function takeBack(i) {
    var next = list(); if (i < 0 || i >= next.length) return;
    next.splice(i, 1);
    keep(next, t("page.t.taken")).then(function (ok) { if (ok) redraw(); });
  }
  function takeAll() {
    ui.confirm(t("page.takeAllT"), t("page.takeAllP"), t("page.takeAllYes"), "danger").then(function (ok) {
      if (ok) keep([], t("page.t.taken")).then(function (did) { if (did) redraw(); });
    });
  }

  /* ---------- lifting and choosing ---------- */
  function lift(e) { if (P.up === e) return; if (P.up) P.up.classList.remove("lk-pg-up"); P.up = e || null; if (e) e.classList.add("lk-pg-up"); }
  function choose(e) {
    if (P.ch) P.ch.classList.remove("lk-pg-ch");
    P.ch = e || null; closeLook();
    if (e) { e.classList.add("lk-pg-ch"); bar(); place(); } else if (P.bar) P.bar.hidden = true;
  }
  function unchoose() { choose(null); }
  var KEYS = [["around", "page.k.around", "page.k.aroundT"], ["rewrite", "page.k.rewrite"], ["copy", "page.k.copy"], ["cut", "page.k.cut"], ["paste", "page.k.paste"],
    ["delete", "page.k.delete"], ["up", "↑", "page.k.up"], ["down", "↓", "page.k.down"], ["add", "page.k.add"], ["look", "page.k.look"], ["done", "page.k.done"]];
  function bar() {
    if (!P.bar) {
      P.bar = h("div#lkPgBar.lk-pg-bar", { role: "toolbar", "aria-label": t("page.bar"), "data-lang": E.lang }, [h("span.lk-pg-what")].concat(KEYS.map(function (k) {
        var label = k[1].indexOf("page.") === 0 ? t(k[1]) : k[1], tip = k[2] ? t(k[2]) : label;
        return h("button.lk-pg-k", { type: "button", "data-a": k[0], title: tip, "aria-label": tip, onclick: function (ev) { ev.preventDefault(); ev.stopPropagation(); act(k[0]); } }, label);
      })));
      document.body.appendChild(P.bar);
    }
    P.bar.hidden = false;
    P.bar.querySelector(".lk-pg-what").textContent = P.ch ? partName(P.ch) : "";
    return P.bar;
  }
  function right() { return P.dock ? P.dock.getBoundingClientRect().left : window.innerWidth; }
  function place() {
    if (!P.bar || P.bar.hidden || !P.ch || !P.ch.isConnected) return;
    var lim = right(); P.bar.style.maxWidth = Math.max(240, lim - 24) + "px";
    var r = P.ch.getBoundingClientRect(), bh = P.bar.offsetHeight || 48, bw = P.bar.offsetWidth || 520;
    var y = r.top - bh - 12; if (y < 56) y = Math.min(window.innerHeight - bh - 8, r.bottom + 12);
    /* within the room where it fits, so the bar does not reach over the menu */
    var v = root(), left = v ? Math.max(8, v.getBoundingClientRect().left) : 8;
    var x = Math.max(left, Math.min(lim - bw - 12, r.left)); if (x + bw > lim - 4) x = Math.max(8, lim - bw - 12);
    P.bar.style.top = Math.round(y) + "px"; P.bar.style.left = Math.round(x) + "px";
    if (P.look) placeLook();
  }
  function act(a) {
    var el = P.ch; if (!el || !el.isConnected) { unchoose(); return; }
    var v = root();
    if (a === "done") { unchoose(); return; }
    if (a === "around") {
      var up = el.parentElement ? el.parentElement.closest(PART) : null;
      while (up && up !== v && v.contains(up) && rec(up)) up = up.parentElement ? up.parentElement.closest(PART) : null;
      if (!up || up === v || !v.contains(up)) { say(t("page.t.largest")); return; }
      choose(up); return;
    }
    if (a === "rewrite") { rewrite(el); return; }
    if (a === "copy" || a === "cut") {
      var snap = snapOf(el); if (!snap || !snap.g) { say(t("page.t.cannot")); return; }
      P.clip = { snap: snap };
      if (a === "cut") record(base(el, "hide")).then(function (ok) { if (ok) { say(t("page.t.cut")); unchoose(); } });
      else say(t("page.t.copied"));
      return;
    }
    if (a === "paste") { if (!P.clip) { say(t("page.t.nothing")); return; } var o = base(el, "paste"); o.id = uid(); o.snap = copy(P.clip.snap); record(o); return; }
    if (a === "delete") { record(base(el, "hide")).then(function (ok) { if (ok) unchoose(); }); return; }
    if (a === "up" || a === "down") {
      var s = el; do { s = a === "up" ? s.previousElementSibling : s.nextElementSibling; } while (s && s.hasAttribute("data-lkpg-hidden"));
      if (!s) { say(t(a === "up" ? "page.t.first" : "page.t.last")); return; }
      var m = base(el, "move"); m.dir = a === "up" ? -1 : 1;
      record(m).then(function () { place(); });
      return;
    }
    if (a === "add") { addAfter(el); return; }
    if (a === "look") { if (P.look) closeLook(); else openLook(el); }
  }

  /* ---------- rewriting on the page, and the owner's own words after a part: Enter keeps them, Escape gives them back ---------- */
  function editKeys(box) {
    box.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); endEdit(true); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); endEdit(false); }
    });
    setTimeout(function () { try { box.focus(); var r = document.createRange(); r.selectNodeContents(box); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { } }, 20);
  }
  function rewrite(el) {
    var s = sig(el), mine = el.classList.contains("lk-pg-add");
    if (!mine && !/^k:/.test(s)) { say(t(el.querySelector(PART) ? "page.t.words" : "page.t.notOwn")); return; }
    var tn = textNode(el); if (!tn) { say(t("page.t.words")); return; }
    var path = pathOf(el); if (!path) { say(t("page.t.cannot")); return; }
    var box = h("span.lk-pg-editing", { contenteditable: "plaintext-only", spellcheck: "true" }, tn.nodeValue.trim());
    tn.parentNode.replaceChild(box, tn);
    P.edit = { el: el, box: box, was: tn.nodeValue, sig: s, path: path, kd: kind(el), mine: mine };
    if (P.bar) P.bar.hidden = true;
    editKeys(box);
  }
  function addAfter(el) {
    var anchor = base(el, "add"); if (!anchor.path) { say(t("page.t.cannot")); return; }
    var box = h("p.lk-pg-add.lk-pg-new", { contenteditable: "plaintext-only", spellcheck: "true", "data-ph": t("page.addPh") });
    el.parentElement.insertBefore(box, el.nextSibling);
    P.edit = { el: el, box: box, add: anchor };
    if (P.bar) P.bar.hidden = true;
    editKeys(box);
  }
  function endEdit(keepIt) {
    var ed = P.edit; if (!ed) return; P.edit = null;
    var to = ed.box.textContent.replace(/\s+/g, " ").trim();
    if (ed.add) {
      if (ed.box.parentNode) ed.box.parentNode.removeChild(ed.box);
      if (keepIt && to) { var o = ed.add; o.id = uid(); o.text = to; o.at = Date.now(); record(o); }
      if (P.mo) P.mo.takeRecords();
      return;
    }
    var back = document.createTextNode(keepIt && to ? ed.was.replace(ed.was.trim(), to) : ed.was);
    if (ed.box.parentNode) ed.box.parentNode.replaceChild(back, ed.box);
    if (P.mo) P.mo.takeRecords();
    if (P.ch === ed.el && P.bar) { P.bar.hidden = false; place(); }
    if (!keepIt || !to || to === ed.was.trim()) return;
    var next = list();
    if (ed.mine) {
      var id = ed.el.getAttribute("data-lkpg-add");
      next.forEach(function (x) { if (x.t === "add" && x.id === id) x.text = to; });
      keep(next, t("page.t.kept"));
      return;
    }
    if (!ed.el.getAttribute("data-lkpg-sig")) ed.el.setAttribute("data-lkpg-sig", ed.sig);
    var op = { t: "text", room: P.room, path: ed.path, sig: ed.sig, kd: ed.kd, w: short(ed.was.trim(), 60), lang: E.lang, to: to, at: Date.now() };
    /* one rewriting for each part in each language: a newer one takes the older one's place */
    next = next.filter(function (x) { return !(x.t === "text" && samePart(x, op) && x.lang === op.lang); });
    next.push(op);
    keep(next, t("page.t.kept"));
  }

  /* ---------- the look: size, weight, alignment and colour, in Lakay's own colours by day and by night ---------- */
  function lookOf(el) {
    var me = { room: P.room, path: pathOf(el), sig: sig(el) }, st = {};
    list().forEach(function (x) { if (x.t === "look" && samePart(x, me)) st = x.style || {}; });
    return st;
  }
  function closeLook() { if (P.look) { P.look.remove(); P.look = null; } }
  function openLook(el) {
    closeLook();
    var cur = lookOf(el);
    function row(label, k, opts) {
      return h("div.lk-pg-row", null, [h("span.lk-pg-lab", null, t(label))].concat(opts.map(function (x) {
        var on = (cur[k] || "") === x[0];
        return h("button.lk-pg-k" + (on ? ".on" : ""), { type: "button", "aria-pressed": String(on), "data-k": k, "data-v": x[0], onclick: function (ev) { ev.preventDefault(); ev.stopPropagation(); setLook(el, k, x[0]); } },
          k === "color" && x[0] ? [h("span.lk-pg-sw.lk-pg-sw-" + x[0], { "aria-hidden": "true" }), t(x[1])] : t(x[1]));
      })));
    }
    P.look = h("div#lkPgLook.lk-pg-look", { role: "group", "aria-label": t("page.k.look") }, [
      row("page.look.size", "size", [["0.85", "page.look.smaller"], ["", "page.look.built"], ["1.15", "page.look.larger"], ["1.3", "page.look.larger2"], ["1.5", "page.look.largest"]]),
      row("page.look.weight", "weight", [["", "page.look.built"], ["400", "page.look.regular"], ["700", "page.look.bold"]]),
      row("page.look.align", "align", [["", "page.look.built"], ["left", "page.look.left"], ["center", "page.look.centre"], ["right", "page.look.right"]]),
      row("page.look.colour", "color", [["", "page.look.built"], ["house", "page.look.house"], ["gold", "page.look.gold"], ["ink", "page.look.ink"], ["soft", "page.look.soft"]])]);
    document.body.appendChild(P.look);
    placeLook();
  }
  function setLook(el, k, v) {
    var st = copy(lookOf(el)); if (v) st[k] = v; else delete st[k];
    var o = base(el, "look"); o.style = st;
    record(o).then(function (ok) { if (ok) { lookOn(el, Object.keys(st).length ? st : null); openLook(el); place(); } });
  }
  /* the panel opens on the side of the bar away from the part; where there is no room there, on the far side of the part;
     never over the bar's keys */
  function placeLook() {
    if (!P.look || !P.bar || P.bar.hidden) return;
    var r = P.bar.getBoundingClientRect(), pr = P.ch ? P.ch.getBoundingClientRect() : r, hgt = P.look.offsetHeight, w = P.look.offsetWidth, lim = right();
    var top = 56, bot = window.innerHeight - 8, y = null;
    var tries = r.bottom <= pr.top + 1 ? [r.top - hgt - 8, pr.bottom + 8, r.bottom + 8] : [r.bottom + 8, pr.top - hgt - 8, r.top - hgt - 8];
    for (var i = 0; i < tries.length && y === null; i++) if (tries[i] >= top && tries[i] + hgt <= bot) y = tries[i];
    if (y === null) y = Math.max(8, bot - hgt);
    P.look.style.top = Math.round(y) + "px"; P.look.style.left = Math.round(Math.max(8, Math.min(lim - w - 12, r.left))) + "px";
  }

  /* ---------- the dock: the room's parts and its changes, beside the room ---------- */
  /* the outermost parts inside a box */
  function outer(box) {
    var out = [];
    (function scan(n, depth) {
      for (var c = n.firstElementChild; c && out.length < 40; c = c.nextElementSibling) {
        if (rec(c)) continue;
        if (c.matches(PART)) { if (words(c) || c.hasAttribute("data-lkpg-hidden")) out.push(c); }
        else if (depth < 6) scan(c, depth + 1);
      }
    })(box, 0);
    return out;
  }
  /* the room's parts as a person sees them: a room that is one great section is opened, to show what it holds */
  function topParts() {
    var v = root(); if (!v) return [];
    var parts = outer(v);
    for (var guard = 0; guard < 4 && parts.length < 4; guard++) {
      var big = null;
      parts.forEach(function (p) { if (!p.hasAttribute("data-lkpg-hidden") && (!big || p.getBoundingClientRect().height > big.getBoundingClientRect().height)) big = p; });
      var inner = big ? outer(big) : [];
      if (inner.length < 2) break;
      var i = parts.indexOf(big); parts = parts.slice(0, i).concat(inner, parts.slice(i + 1));
    }
    return parts.slice(0, 40);
  }
  /* a change's part, named in the language on the screen: by its phrase, by the part itself where the room shows it, or as it read */
  function liveWords(id) { var v = root(), e = id ? document.getElementById(id) : null; return e && v && v.contains(e) ? words(e) : ""; }
  function opPart(o) {
    var sg = o.sig || "", w = "";
    if (/^k:/.test(sg)) w = t(sg.slice(2));
    else if (/^in:/.test(sg)) w = t(sg.slice(3));
    else if (/^f:/.test(sg)) w = t(sg.slice(2)).replace(/\{\w+\}/g, "…");
    else if (/^#/.test(sg)) w = (o.room === P.room && liveWords(sg.slice(1))) || o.w || "";
    else if (/^has:#/.test(sg)) w = (o.room === P.room && liveWords(sg.slice(5))) || o.w || "";
    else w = o.w || "";
    return t("page.kind." + (o.kd || "part")) + (w ? " " + q(short(String(w), 40)) : "");
  }
  function opWhat(o) {
    var part = opPart(o);
    if (o.t === "text") return t("page.w.text", { part: part, lang: t("studio.lang." + o.lang) });
    if (o.t === "move") return t(o.dir < 0 ? "page.w.up" : "page.w.down", { part: part });
    return t("page.w." + o.t, { part: part });
  }
  function bringBack(p) {
    var me = { room: P.room, path: pathOf(p), sig: sig(p) }, all = list(), i = -1;
    all.forEach(function (x, j) { if (x.t === "hide" && samePart(x, me)) i = j; });
    if (i >= 0) takeBack(i);
  }
  function paintDock() {
    var d = P.dock; if (!d) return;
    U.clear(d);
    var skip = !!SKIP[P.room] || !ui.rooms[P.room];
    d.appendChild(h("div.lk-pg-dh", null, [h("span.dept-jewel.sm", { "aria-hidden": "true" }, U.icon("snPaper")),
      h("div.lk-pg-dt", null, [h("h2", null, t("studio.r.page")), skip ? null : h("p.lk-pg-room", null, t("room." + P.room))])]));
    d.appendChild(h("p.lk-pg-hint", null, t(skip ? "page.dock.skip" : "page.dock.hint")));
    d.appendChild(h("div.lk-pg-dk", null, [
      h("button.lk-pg-k#lkPgUndo", { type: "button", disabled: P.undo.length || list().length ? null : "", onclick: function () { undo(false); } }, [U.icon("back"), t("page.undo")]),
      h("button.lk-pg-k#lkPgStudio", { type: "button", onclick: function () { off(); S.room = "page"; ui.go("studio"); } }, t("page.toStudio")),
      h("button.lk-pg-k.primary#lkPgDone", { type: "button", onclick: function () { off(); } }, t("page.done"))]));
    if (skip) return;
    var ol = h("ol.lk-pg-parts#lkPgParts");
    topParts().forEach(function (p) {
      var hidden = p.hasAttribute("data-lkpg-hidden");
      ol.appendChild(h("li" + (hidden ? ".off" : ""), null, [
        h("button.lk-pg-name", { type: "button", disabled: hidden ? "" : null, onclick: function () { try { p.scrollIntoView({ block: "center" }); } catch (e) { } choose(p); } }, partName(p)),
        hidden ? h("span.lk-pg-pk", null, h("button.lk-pg-k.sm", { type: "button", onclick: function () { bringBack(p); } }, t("page.bring")))
          : h("span.lk-pg-pk", null, [
            h("button.lk-pg-k.sm", { type: "button", title: t("page.k.up"), "aria-label": t("page.k.up"), onclick: function () { choose(p); act("up"); } }, "↑"),
            h("button.lk-pg-k.sm", { type: "button", title: t("page.k.down"), "aria-label": t("page.k.down"), onclick: function () { choose(p); act("down"); } }, "↓"),
            h("button.lk-pg-k.sm", { type: "button", onclick: function () { choose(p); act("delete"); } }, t("page.k.delete"))])]));
    });
    d.appendChild(h("section.lk-pg-blk", null, [h("h3", null, t("page.parts")), ol]));
    var cl = h("ol.lk-pg-log#lkPgLog"), n = 0;
    list().forEach(function (o, i) {
      if (o.room !== P.room) return; n++;
      cl.insertBefore(h("li", null, [h("span.lk-pg-lw", null, opWhat(o)), h("button.lk-pg-k.sm", { type: "button", onclick: function () { takeBack(i); } }, t("page.takeBack"))]), cl.firstChild);
    });
    if (!n) cl.appendChild(h("li.lk-pg-none", null, t("page.hereNone")));
    d.appendChild(h("section.lk-pg-blk", null, [h("h3", null, t("page.here")), cl]));
  }

  /* ---------- on and off ---------- */
  function over(e) { if (!P.edit) lift(partOf(e.target)); }
  function out(e) { var v = root(); if (!e.relatedTarget || !v || !v.contains(e.relatedTarget)) lift(null); }
  function hold(e) { var v = root(); if (!v || !v.contains(e.target) || (P.edit && P.edit.box.contains(e.target))) return; e.preventDefault(); e.stopPropagation(); }
  function press(e) {
    var v = root(); if (!v || !v.contains(e.target)) return;
    if (P.edit && P.edit.box.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    if (e.type !== "click") return;
    if (P.edit) { endEdit(true); return; }
    var p = partOf(e.target); if (p) choose(p); else unchoose();
  }
  function key(e) {
    if (e.key !== "Escape" || P.edit) return;
    if (P.look) closeLook(); else if (P.ch) unchoose(); else return;
    e.preventDefault(); e.stopPropagation();
  }
  var EV = [["mouseover", over], ["mouseout", out], ["mousedown", hold], ["click", press], ["dblclick", press], ["submit", hold], ["keydown", key]];
  function on(room) {
    if (!ui.allowed("studio")) return;
    if (!P.on) {
      P.on = true; document.documentElement.classList.add("lk-pg-on");
      EV.forEach(function (x) { document.addEventListener(x[0], x[1], true); });
      window.addEventListener("scroll", place, { passive: true }); window.addEventListener("resize", place);
      P.dock = h("aside#lkPgDock.lk-pg-dock", { "aria-label": t("studio.r.page") }); document.body.appendChild(P.dock);
    }
    ui.go(ui.rooms[room] && !SKIP[room] && ui.allowed(room) ? room : "home");
  }
  function off() {
    if (!P.on) return;
    endEdit(false); unchoose(); lift(null);
    P.on = false; document.documentElement.classList.remove("lk-pg-on");
    EV.forEach(function (x) { document.removeEventListener(x[0], x[1], true); });
    window.removeEventListener("scroll", place); window.removeEventListener("resize", place);
    if (P.dock) { P.dock.remove(); P.dock = null; }
    if (P.bar) { P.bar.remove(); P.bar = null; }
  }
  P.start = on; P.stop = off; P.list = list; P.undoLast = undo; P.takeBack = takeBack;

  /* ---------- the Studio's tab: the rooms to work on, and every change on the page ---------- */
  function slab(titleKey, icon, kids, right2) {
    var hid = U.uid("sb");
    return h("section.std-block", { "aria-labelledby": hid }, [h("div.std-block-h", null, [h("span.dept-jewel.xs", { "aria-hidden": "true" }, U.icon(icon)), h("h3", { id: hid }, t(titleKey)), right2 || null])].concat(kids));
  }
  S.panes.page = function (pane) {
    var rooms = Array.prototype.map.call(document.querySelectorAll(".nav-btn[data-room]"), function (b) { return b; })
      .filter(function (b) { var r = b.getAttribute("data-room"); return ui.rooms[r] && !SKIP[r] && ui.allowed(r); });
    var chips = h("div.lk-pg-rooms", { role: "group", "aria-label": t("page.pick") }, rooms.map(function (b) {
      var r = b.getAttribute("data-room"), ic = b.querySelector("svg");
      return h("button.lk-pg-room-k", { type: "button", "data-room": r, onclick: function () { on(r); } }, [ic ? ic.cloneNode(true) : null, h("span", null, t("room." + r))]);
    }));
    pane.appendChild(h("p.std-block-p.lk-pg-intro", null, t("page.intro")));
    pane.appendChild(slab("page.pick", "snPaper", [chips, h("p.hint.lk-pg-guard", null, t("page.guard"))]));
    var all = list(), box = h("div.lk-pg-all#lkPgAll");
    if (!all.length) box.appendChild(h("p.muted.lk-pg-none", null, t("page.none")));
    else {
      var seen = []; all.forEach(function (o) { if (seen.indexOf(o.room) < 0) seen.push(o.room); });
      seen.forEach(function (r) {
        var ol = h("ol.lk-pg-log");
        all.forEach(function (o, i) {
          if (o.room !== r) return;
          ol.insertBefore(h("li", null, [h("span.lk-pg-lw", null, opWhat(o)), h("span.lk-pg-lt", null, o.at ? ui.time(o.at) : ""),
            h("button.lk-pg-k.sm", { type: "button", onclick: function () { takeBack(i); } }, t("page.takeBack"))]), ol.firstChild);
        });
        box.appendChild(h("div.lk-pg-group", null, [h("h4", null, h("button.lk-pg-name", { type: "button", onclick: function () { on(r); } }, t("room." + r))), ol]));
      });
    }
    var count = h("span.badge", null, t(all.length === 1 ? "page.count1" : "page.count", { n: all.length }));
    pane.appendChild(slab("page.all", "list", [box, h("div.std-actions", null, [
      h("button.key#lkPgUndoLast", { type: "button", disabled: all.length ? null : "", onclick: function () { undo(true); } }, [U.icon("back"), t("page.undoLast")]),
      h("button.key.danger#lkPgTakeAll", { type: "button", disabled: all.length ? null : "", onclick: takeAll }, t("page.takeAll"))])], count));
  };
})();
