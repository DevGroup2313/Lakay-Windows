/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 28: Lakay's own browser, with Clavis, the family's search engine, inside it.
   Her words (17 December 2026): "give Lakay its own web browser matching that of Clavis, Ingenium and Phaistos with full and
   exact parity but customised and personalised for the Lakay app and its logo, identity and functions and also wire Clavis's
   search engine into the app and its browser in the same way".
   - The family's browser, as Ingenium 8.55 and Phaistos 3.47 carry it (their modules/r428.js, after Clavis 200's src/tabs.js and
     src/browser.js), written again to Lakay's own rules: every node built with E.util.h, no markup parsed, no eval, no outside
     address in the code; its words in Lakay's languages; its look Lakay's own, by Day and by Night.
   - Each site opens in a web view of its own inside Lakay's window, under the strip and the address drawn here: the family's tab
     host (ing_tabs.py, beside desktop/emporium_app.py). Lakay's page keeps its strict policy (no eval, no frame, nothing fetched):
     it speaks to the host on the window's own message channel, and the host answers through E.web.answer and tells of its tabs
     through window.AppTabs.native, as it does in Ingenium. Lakay's page itself never loads a site.
   - Clavis opens in a tab of its own (its own web view, its own address), never inside Lakay's page, so Clavis never reaches the
     store's books, and the store's books never reach Clavis. Words typed in the address go to Clavis; a private tab's words go to
     DuckDuckGo in a private tab, which keeps nothing.
   - Who may use it: everyone, unless the owner (or whoever the owner lets set access) turned it off for a person (Team). Each
     person's history, favourites and reading list are their own, sealed in the books with the Store Key (04-books.js, B.webData),
     never in a backup, never sent to the store's other devices. When Lakay locks, every tab closes.
   - Her rule (8 December 2026), and of the notes over a site (2 December 2026, in Ingenium): the notes, the calculator and the side
     keys float over a live site and never stop it, never a column: the Mac's page is made clear over the site, Windows cuts Lakay's
     parts out of the site's window. A site is set aside under its still picture only under a sheet over all of it, and (Build 37)
     only on Windows: on the Mac it never is. */
"use strict";
(function () {
  var U = E.util, h = U.h, t = E.t, B = E.books, ui = E.ui, W = window, D = document;
  var WB = E.web = {};
  function T(k, v) { return t("web." + k, v); }

  /* ---------- small helpers ---------- */
  function key(ic, label, fn, cls) {
    var b = h("button.wb-k" + (cls ? "." + cls.split(" ").join(".") : ""), { type: "button", "aria-label": label, title: label, onclick: function (e) { e.preventDefault(); e.stopPropagation(); fn(b, e); } },
      U.icon(ic, ic === "more" ? "dots" : null));
    return b;
  }
  function setIcon(b, ic) { var old = b.querySelector("svg.ico"); var n = U.icon(ic, ic === "more" ? "dots" : null); if (old) b.replaceChild(n, old); else b.appendChild(n); }
  function say(text, kind) { try { ui.toast(text, kind); } catch (e) { } }
  function trunc(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function sound(name) { try { if (E.sound) E.sound.play(name); } catch (e) { } }
  function night() { return D.documentElement.getAttribute("data-theme") === "night"; }
  function mac() { return PLATFORM === "darwin" || /Mac|iPhone|iPad/.test(navigator.platform || ""); }

  /* ---------- addresses ---------- */
  /* the search on the web, for words Clavis is not there to take: build.json's, put in by build.py after its checks (the code
     itself names no address outside Lakay); the desktop program may name its own */
  var ENGINE = "@@SEARCH@@";
  function safe(u) { try { var x = new URL(u); if (x.protocol !== "https:" && x.protocol !== "http:") return ""; if (x.username || x.password) return ""; return x.href; } catch (e) { return ""; } }
  function asAddress(v) {
    v = String(v || "").trim(); if (!v || /\s/.test(v)) return "";
    if (/^https?:\/\//i.test(v)) return safe(v);
    if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?([\/?#]|$)/i.test(v)) return safe("http://" + v);
    if (/^[a-z][a-z0-9+.\-]*:/i.test(v) && !/^[^\/?#:]+\.[a-z]{2,}:\d+/i.test(v)) return "";   /* another scheme (javascript:, file:, data:) never opens */
    if (/^[^\/?#:@]+\.[a-z][a-z0-9\-]{1,62}(:\d+)?([\/?#]|$)/i.test(v)) return safe("https://" + v);
    return "";
  }
  function searchUrl(q) { return ENGINE + encodeURIComponent(String(q || "").trim()); }
  /* the tracking marks taken off an address before it is opened (Clavis's own list, src/core.js cleanUrl), counted day by day for
     the New tab's privacy summary; an address with none is left exactly as it was */
  var MARKS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "fbclid", "gclid", "dclid", "msclkid", "mc_cid", "mc_eid", "igshid", "ref_src", "_hsenc", "_hsmi", "yclid", "spm",
    "gbraid", "wbraid", "twclid", "ttclid", "li_fat_id", "irclickid", "clickid", "click_id", "cjevent", "sscid", "awc", "ranMID", "ranEAID", "ranSiteID", "_branch_match_id", "mkt_tok", "oly_enc_id", "oly_anon_id",
    "vero_id", "__hstc", "__hssc", "__hsfp", "s_cid", "epik", "rb_clickid", "affid", "aff_id", "affiliate_id"];
  var AMAZON = ["tag", "linkCode", "linkId", "ascsubtag", "creative", "creativeASIN", "camp", "ref_"];
  function clean(u, priv) {
    if (!u) return ""; var x; try { x = new URL(u); } catch (e) { return u; } var n = 0;
    MARKS.forEach(function (k) { if (x.searchParams.has(k)) { x.searchParams.delete(k); n++; } });
    if (/(^|\.)amazon\.[a-z.]+$/.test(x.hostname)) AMAZON.forEach(function (k) { if (x.searchParams.has(k)) { x.searchParams.delete(k); n++; } });
    if (!n) return u; if (!priv) countMark(n); return x.href;
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\d*\./i, "").toLowerCase(); } catch (e) { return ""; } }
  function siteName(host) { var p = String(host || "").split("."); if (p.length < 2) return p[0] || ""; p.pop(); if (p.length >= 2 && /^(co|ac|gov|org|com|edu|net|or|ne|go)$/.test(p[p.length - 1])) p.pop(); return p[p.length - 1] || ""; }
  function nameOf(host) { var n = siteName(host) || host; return n.split("-").filter(Boolean).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(" ") || n; }
  /* a site with no logo of its own wears its first letter on one of Lakay's own inks (the seashell's: periwinkle, indigo, plum,
     slate, blush; never green) */
  var INKS = ["#5f67cc", "#434aa6", "#7a5c96", "#56628f", "#8a5a7d", "#6b73d6", "#4f5d95", "#93647a"];
  function isPic(v) { return typeof v === "string" && v.length < 600000 && /^data:image\/(png|jpeg|gif|webp|x-icon|vnd\.microsoft\.icon|svg\+xml);base64,[A-Za-z0-9+\/=]+$/.test(v); }
  function face(url, icon) {
    var host = hostOf(url || ""), src = icon || ICONS[host] || "";
    if (src && isPic(src)) {
      var im = h("img.wb-fav", { alt: "", "aria-hidden": "true", draggable: "false" }); im.src = src;
      im.addEventListener("error", function () { if (im.parentNode) im.parentNode.replaceChild(letter(host), im); });
      return im;
    }
    return letter(host);
  }
  function letter(host) {
    var n = siteName(host) || host, c = (n.charAt(0) || "·").toUpperCase(), s = 0;
    for (var i = 0; i < n.length; i++) s = (s * 31 + n.charCodeAt(i)) >>> 0;
    var e = h("span.wb-ic", { "aria-hidden": "true" }, c); e.style.background = INKS[s % INKS.length]; return e;
  }

  /* ---------- the route to Lakay's desktop program (desktop/lakay_web.py, with the family's tab host, ing_tabs.py) ----------
     pywebview's own bridge builds its calls with new Function and answers with eval, both refused by Lakay's policy; so the page
     posts each call on the window's own message channel (WebView2's chrome.webview on Windows, WebKit's jsBridge on the Mac),
     under the one name lakay.web, and the program answers through E.web.answer with run_js, as the clipboard already does. */
  var CALLS = {}, callN = 0;
  function channel() {
    try { if (W.chrome && W.chrome.webview && typeof W.chrome.webview.postMessage === "function") return "win"; } catch (e) { }
    try { if (W.webkit && W.webkit.messageHandlers && W.webkit.messageHandlers.jsBridge) return "mac"; } catch (e) { }
    return "";
  }
  function post(fn, args) {
    var ch = channel(); if (!ch) return Promise.resolve(null);
    var id = ++callN, msg = { fn: String(fn), args: args || [], id: id };
    return new Promise(function (res) {
      var tm = setTimeout(function () { if (CALLS[id]) { delete CALLS[id]; res(null); } }, fn === "hello" ? 9000 : 20000);
      CALLS[id] = function (ok, v) { clearTimeout(tm); delete CALLS[id]; res(ok ? v : null); };
      try {
        if (ch === "win") W.chrome.webview.postMessage(["lakay.web", JSON.stringify(msg), String(id)]);
        else W.webkit.messageHandlers.jsBridge.postMessage(JSON.stringify({ funcName: "lakay.web", params: msg, id: String(id) }));
      } catch (e) { clearTimeout(tm); delete CALLS[id]; res(null); }
    });
  }
  WB.answer = function (id, ok, v) { var f = CALLS[id]; if (f) f(!!ok, v); };
  function call(name) { var args = [].slice.call(arguments, 1); return post(name, args).then(null, function () { return null; }); }
  /* Lakay's desktop program answers the clipboard's mailbox a few times a second (window.__lakayDesk): only there are tabs asked for */
  function hostable() { return !!channel() && !!W.__lakayDesk; }
  /* Build 40: the reminders' desktop alerts (36-desk-alerts.js) reach the program on this same route; on the iPhone, the iPad and the
     Fire tablet (the app's own views over Lakay) they are not offered */
  WB.call = call; WB.channel = channel; WB.hostable = hostable;
  WB.inShell = function () { return !!(phone() || views()); };
  /* on iPhone, iPad and the Fire tablet: the shell's own browser view over Lakay, one page at a time (as Clavis's on phones) */
  function viewer() {
    try { if (W.webkit && W.webkit.messageHandlers && W.webkit.messageHandlers.lakayBrowse) return function (u, priv) { W.webkit.messageHandlers.lakayBrowse.postMessage(JSON.stringify({ url: u, night: night(), lang: E.lang, private: !!priv })); return true; }; } catch (e) { }
    try { if (W.LakayShell && typeof W.LakayShell.browse === "function") return function (u, priv) { return W.LakayShell.browse(u, night() ? "night" : "day", E.lang, !!priv) !== false; }; } catch (e) { }
    return null;
  }
  /* Build 31: on iPhone, iPad and the Fire tablet the app carries Clavis's page too (checked by its size and SHA-256 when the app is
     built) and opens it in a view of its own over Lakay, at an address of Clavis's own, never Lakay's, the same for everyone, with a
     store of its own for each person at the till (iPhone and iPad from iOS 17; a Fire tablet whose web view keeps profiles apart), as
     the desktop keeps each person's tabs in a profile of their own: so Clavis keeps each person's library apart, never reaches the
     store's books, and the sources it searches cannot tell which person at the till is searching. Where the app cannot keep stores
     apart, it offers no Clavis, and Lakay searches the web, as before. The page sends only the words, its look, its language and the
     person's fingerprint (as the desktop's tabs are named, never the person's name); the app makes the address. */
  var PHONE, VIEWS;
  /* whether the app offers Clavis */
  function phone() {
    if (PHONE !== undefined) return PHONE; PHONE = null;
    try { var hs = W.webkit && W.webkit.messageHandlers; if (hs && hs.lakayClavis) PHONE = { ios: hs.lakayClavis }; } catch (e) { }
    try { if (!PHONE && W.LakayShell && typeof W.LakayShell.clavis === "function" && W.LakayShell.hasClavis() === true) PHONE = { fire: W.LakayShell }; } catch (e) { }
    return PHONE;
  }
  /* the app's views over Lakay (a site's, Clavis's), told when Lakay locks or turns, whether or not the app offers Clavis */
  function views() {
    if (VIEWS !== undefined) return VIEWS; VIEWS = null;
    try { var hs = W.webkit && W.webkit.messageHandlers; if (hs && hs.lakayViews) VIEWS = { ios: hs.lakayViews }; } catch (e) { }
    try { if (!VIEWS && W.LakayShell && typeof W.LakayShell.closeViews === "function" && typeof W.LakayShell.look === "function") VIEWS = { fire: W.LakayShell }; } catch (e) { }
    return VIEWS;
  }
  function phoneSend(o) {
    var v = views(); if (!v) return false;
    try {
      if (v.ios) { v.ios.postMessage(JSON.stringify(o)); return true; }
      if (o.close) { v.fire.closeViews(); return true; }
      if (o.look) { v.fire.look(o.look); return true; }
    } catch (e) { }
    return false;
  }
  function phoneClavis(q) {
    return whoKey().then(function (who) {
      var p = phone(); if (!p || !who) return false;
      var o = { q: String(q || ""), night: night(), lang: E.lang, who: who };
      try {
        if (p.ios) { p.ios.postMessage(JSON.stringify(o)); return true; }
        return p.fire.clavis(o.q, o.night ? "night" : "day", String(o.lang || "en"), who) === true;
      } catch (e) { return false; }
    });
  }
  /* the look Lakay is in, told to the app as it turns (Auto at dusk and dawn included), so the views over Lakay turn with it */
  var LOOK = "";
  function phoneLook() { var l = night() ? "night" : "day"; if (l === LOOK || !views()) return; LOOK = l; phoneSend({ look: l }); }
  var NATIVE = false, FEAT = {}, PLATFORM = "", HELLO = null, CLAVIS = "";
  /* a record of how the browser fares (Ingenium 8.27's), shown in About under what is running: only the site's name, in memory */
  var REC = [], HELLO_MS = -1, HELLO_FAIL = 0;
  function recOpen(u) { var r = { host: hostOf(u) || "a site", t0: Date.now(), id: 0, t1: 0, t2: 0, t3: 0, err: "", low: false }; REC.unshift(r); if (REC.length > 12) REC.pop(); return r; }
  function recBy(id) { for (var i = 0; i < REC.length; i++) if (REC[i].id === id) return REC[i]; return null; }
  function secs(ms) { return ms < 1000 ? ms + " ms" : (ms / 1000).toFixed(1) + " s"; }
  function browserLines() {
    var now = Date.now(), out = ["The browser's tab host: " + (NATIVE ? "answering" + (HELLO_MS >= 0 ? " (in " + secs(HELLO_MS) + ")" : "") : hostable() ? (HELLO_FAIL ? "did not answer (" + HELLO_FAIL + " times)" : "not asked yet") : "none here (sites open " + (viewer() ? "in the device's browser view" : "in the device's own browser") + ")")];
    REC.slice(0, 6).forEach(function (r) { out.push("The browser, " + r.host + ": " + (r.apart ? "opened outside Lakay's tabs" : r.err ? "did not open (" + r.err + ")" : r.t3 ? "opened in " + secs(r.t3 - r.t0) : r.t1 ? "still opening after " + secs(now - r.t0) : "the tab host has not answered") + (r.low ? ", resting under its still picture" : "")); });
    return out;
  }
  /* the desktop program marks itself a moment after the page opens: the browser waits for it, eight seconds at most */
  var BRIDGE = null;
  function bridge(ms) {
    if (hostable()) return Promise.resolve(true); if (!channel()) return Promise.resolve(false); if (BRIDGE) return BRIDGE;
    BRIDGE = new Promise(function (res) {
      var t0 = Date.now();
      (function poll() { if (hostable()) { BRIDGE = null; return res(true); } if (Date.now() - t0 > ms) { BRIDGE = null; return res(false); } setTimeout(poll, 150); })();
    });
    return BRIDGE;
  }
  function hello() {
    if (NATIVE) return Promise.resolve(true); if (HELLO) return HELLO;
    if (!hostable()) { if (!channel()) return Promise.resolve(false); return bridge(8000).then(function (ok) { return ok ? hello() : false; }); }
    var h0 = Date.now();
    HELLO = whoKey().then(function (who) { return call("hello", { who: who, night: night(), lang: E.lang }); }).then(function (s) {
      HELLO = null; if (!s || !s.ok) { HELLO_FAIL++; return false; }
      HELLO_MS = Date.now() - h0; NATIVE = true; FEAT = s.features || {}; PLATFORM = s.platform || "";
      if (typeof s.engine === "string" && /^https:\/\/[A-Za-z0-9.-]+\/[A-Za-z0-9._~\/?&=%-]*$/.test(s.engine)) ENGINE = s.engine;
      CLAVIS = typeof s.clavis === "string" && /^http:\/\/127\.0\.0\.1:\d{2,5}\/[A-Za-z0-9._\/-]*$/.test(s.clavis) ? s.clavis : "";
      sync(s); theme(); paint(); return true;
    });
    return HELLO;
  }
  /* each person's sites are kept apart (their own sign ins and cookies): the host names the store's profile for the person by a
     fingerprint of the store and the person, never by their name */
  function whoKey() {
    if (!B.user) return Promise.resolve("");
    if (B.mode === "practice") return Promise.resolve("practice");
    var sid = B.storeId ? B.storeId() || "" : "";
    try { return U.sha256hex("lakay-web|" + sid + "|" + B.user.id).then(function (x) { return String(x).slice(0, 24); }, function () { return ""; }); } catch (e) { return Promise.resolve(""); }
  }

  /* ---------- what is open ----------
     Besides the sites' own tabs (the host's ids, above 0), the browser's own pages are tabs too, as Clavis's are: its Home (one, -1)
     and each New tab (-10 and below). Clavis has a tab of its own when used: a site's tab (the host's) at Lakay's own address for
     Clavis, marked as Clavis's. VIEW is what the view shows: "site", "home", "newtab" or "history". */
  var list = [], active = 0, VIEW = "home", privNext = false, shut = [], ICONS = {}, editing = false;
  /* the files pages offered in this sitting, as Clavis lists them (its downloads key): saved in Downloads by the program */
  var DLS = [];
  var HOME = -1, nextNew = -10, ENGTAB = 0;
  function byId(id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function cur() { return active ? byId(active) : null; }
  function natives() { return list.filter(function (t) { return !t.internal; }); }
  function isEng(t) { return !!t && !t.internal && ENGTAB > 0 && t.id === ENGTAB; }
  function upsert(t) {
    var o = byId(t.id);
    if (!o) { o = { id: t.id, url: "", title: "", loading: false, back: false, fwd: false, err: "", progress: 0, private: false, icon: "", zoom: 1 }; list.push(o); }
    if (t.url !== undefined && o.url && hostOf(t.url || "") !== hostOf(o.url)) o.icon = "";
    ["url", "title", "loading", "back", "fwd", "err", "progress", "private", "zoom"].forEach(function (k) { if (t[k] !== undefined) o[k] = t[k]; });
    /* Clavis's tab that went to another site is a site's tab like any other from then on */
    if (o.id === ENGTAB && o.url && !clavisUrl(o.url)) ENGTAB = 0;
    return o;
  }
  function addInt(kind, priv) {
    var id = kind === "home" ? HOME : nextNew--, o = byId(id); if (o) return o;
    o = { id: id, internal: kind, url: "", title: "", private: !!priv, loading: false, back: false, fwd: false, err: "", progress: 0, icon: "", zoom: 1 };
    if (kind === "home") list.unshift(o); else list.push(o);
    return o;
  }
  function label(t) {
    if (t.internal === "home") return T("homeT"); if (isEng(t)) return "Clavis";
    if (t.internal === "newtab") return t.private ? T("newPrivT") : T("newT");
    return String(t.title || "").trim() || hostOf(t.url || "") || T("newT");
  }
  function sync(s) {
    var nat = {}; (s.tabs || []).forEach(function (t) { nat[t.id] = 1; });
    list = list.filter(function (t) { return t.internal || nat[t.id]; }); (s.tabs || []).forEach(function (t) { upsert(t); });
    if (ENGTAB && !byId(ENGTAB)) ENGTAB = 0;
    var a = byId(s.active); if (a && !a.internal) { active = a.id; VIEW = "site"; } else if (VIEW === "site" || !byId(active)) fallback();
  }
  function fallback() { var hm = addInt("home"); active = hm.id; VIEW = "home"; privNext = false; }
  function frame() { var t = cur(); return NATIVE && VIS && VIEW === "site" && !!t && !t.internal; }

  /* ---------- the room ---------- */
  var sec = null, strip = null, tabsEl = null, row = null, addr = null, hole = null, snap = null, startEl = null, histEl = null, findEl = null, R = {}, VIS = false, builtLang = "";
  function build() {
    builtLang = E.lang;
    sec = h("section#page-web.wb", { "aria-label": T("name") }, h("h1.wb-title", null, T("name")));
    var top = h("div.wb-top");
    strip = h("div.wb-strip"); strip.appendChild(brand());
    tabsEl = h("div.wb-tabs", { role: "tablist", "aria-label": T("tabs") }); tabsEl.addEventListener("keydown", stripKeys); strip.appendChild(tabsEl);
    R.newk = key("plus", T("newtab"), function () { newTab(false); }, "wb-new");
    R.priv = key("mask", T("newPriv"), function () { var c = cur(); if (c && c.internal === "newtab" && c.private) { focusAddr(); return; } newTab(true); }, "wb-privk");
    strip.appendChild(R.newk); strip.appendChild(R.priv); top.appendChild(strip);
    row = h("div.wb-row");
    R.back = key("wbBack", T("back"), function () { nav("back"); }, "wb-back"); R.fwd = key("wbFwd", T("fwd"), function () { nav("forward"); }, "wb-fwd");
    R.reload = key("reload", T("reload"), function () { nav(R.reload.getAttribute("data-stop") ? "stop" : "reload"); }, "wb-reload");
    R.home = key("home", T("home"), function () { home(); }, "wb-home");
    R.addr = h("div.wb-addr");
    R.lock = h("span.wb-lock", null, U.icon("globe"));
    R.ins = h("span.wb-insecure", { title: T("insecureTip") }, T("insecure")); R.ins.hidden = true;
    addr = h("input.wb-in", { type: "text", spellcheck: "false", autocomplete: "off", autocapitalize: "off", "aria-label": T("addr"), placeholder: T("ph") });
    addr.addEventListener("focus", function () { try { addr.select(); } catch (e) { } });
    addr.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); var v = addr.value; if (String(v).trim()) goTo(v); }
      else if (e.key === "Escape") { e.preventDefault(); var c = cur(); addr.value = c && VIEW === "site" && !isEng(c) ? c.url || "" : ""; addr.blur(); }
    });
    addr.addEventListener("blur", function () { var c = cur(); if (c && VIEW === "site") addr.value = isEng(c) ? "" : c.url || ""; });
    R.zoom = h("button.wb-zoom", { type: "button", title: T("zoom"), "aria-label": T("zoom"), onclick: function () { zoom("zoom0"); } }); R.zoom.hidden = true;
    R.star = h("button.wb-star", { type: "button", "aria-pressed": "false", title: T("star"), "aria-label": T("star"), onclick: function () { var c = cur(); if (c && c.url) favToggle(c.url, c.title); } }, U.icon("star"));
    R.prog = h("span.wb-prog", { "aria-hidden": "true" });
    [R.lock, R.ins, addr, R.zoom, R.star, R.prog].forEach(function (e) { R.addr.appendChild(e); });
    R.find = key("search", T("find"), function () { find(); }, "wb-findk"); R.print = key("print", T("print"), function () { printPage(); }, "wb-printk");
    R.more = key("more", T("more"), function (b) { moreMenu(b); }, "wb-more");
    R.dl = key("download", T("dls"), function (b) { dlMenu(b); }, "wb-dlk"); R.dlN = h("b.wb-dl-n", { "aria-hidden": "true" }); R.dl.appendChild(R.dlN); R.dl.hidden = true;
    [R.back, R.fwd, R.reload, R.home, R.addr, R.dl, R.find, R.print, R.more].forEach(function (e) { row.appendChild(e); }); top.appendChild(row);
    R.favbar = h("div.wb-favbar", { role: "toolbar", "aria-label": T("favs") }); R.favbar.hidden = true; top.appendChild(R.favbar); fbSig = "";
    findEl = h("div.wb-find", { role: "search" }); findEl.hidden = true; top.appendChild(findEl);
    hole = h("div.wb-hole"); snap = h("img.wb-snap", { alt: "" }); hole.appendChild(snap);
    startEl = h("div.wb-start.wb-pages"); histEl = h("div.wb-histv"); histEl.hidden = true; hole.appendChild(startEl); hole.appendChild(histEl);
    if (!byId(active)) fallback();
    sec.appendChild(top); sec.appendChild(hole);
    try { new ResizeObserver(function () { layout(); }).observe(hole); } catch (e) { }
    lastSig = ""; lastKind = "";
  }
  /* the strip's head: Lakay's living Spiral and its name, the way back to the room she came from (Ingenium 8.27: "The logo engine
     button already takes me back to the main app"); pressed, the Spiral plays first */
  var CAME = "", seal = null;
  function backTip() { var r = CAME && CAME !== "web" ? CAME : "home"; return T("backTo", { room: t("room." + r) }); }
  function toApp() { var r = CAME && CAME !== "web" && ui.allowed(r) ? CAME : "home"; ui.go(r); }
  function brand() {
    seal = ui.crest(34);
    var sl = h("button.wb-bseal", { type: "button", title: backTip(), "aria-label": backTip(), onclick: function () { try { E.crest.play(seal, "burst"); } catch (e) { } setTimeout(toApp, 300); } }, seal);
    /* she asked to see both heads before choosing (17 December): Lakay's name alone, or the store's name under it. Until she chooses,
       the live preview sets which (U.prefGet "wbHead"); Lakay's name alone is the default */
    var app = E.appName ? E.appName() : "Lakay", shop = U.prefGet("wbHead", "name") === "store" && E.settings ? String(E.settings.storeName || "") : "";
    var nm = h("button.wb-bname" + (shop ? ".two" : ""), { type: "button", title: backTip(), "aria-label": backTip(), onclick: function (e) { e.preventDefault(); toApp(); } },
      shop ? [h("span.wb-bword", null, app), h("small.wb-bstore", null, shop)] : app);
    var b = h("div.wb-brand", null, [sl, nm]);
    b.addEventListener("pointerenter", backTitle);
    return b;
  }
  function backTitle() { if (!sec) return; var tip = backTip(); Array.prototype.forEach.call(sec.querySelectorAll(".wb-bname,.wb-bseal"), function (n) { if (n.title !== tip) { n.title = tip; n.setAttribute("aria-label", tip); } }); }
  ui.rooms.web = function (main) {
    if (!B.can("web")) { main.appendChild(h("p.hint", null, T("off"))); return; }
    var fresh = !sec || builtLang !== E.lang; if (fresh) build();
    main.appendChild(sec); if (fresh) paint();
  };

  /* ---------- drawn again when anything changes ---------- */
  function paint() { if (!sec) return; renderTabs(); renderRow(); renderFavBar(); renderView(); layout(); }
  function renderTabs() {
    U.clear(tabsEl); list.forEach(function (tb) { tabsEl.appendChild(tabEl(tb)); });
    R.priv.setAttribute("aria-pressed", privNext ? "true" : "false"); R.newk.setAttribute("aria-pressed", VIEW === "newtab" && !privNext ? "true" : "false");
    var can = NATIVE ? !!FEAT.private : false; R.priv.disabled = (NATIVE && !can) || (!NATIVE && !hostable());
    R.priv.title = NATIVE ? (can ? T("newPriv") : T("privOff")) : hostable() ? T("newPriv") : T("privApart"); R.priv.setAttribute("aria-label", R.priv.title);
    var on = tabsEl.querySelector(".wb-tab.on"); if (on && on.scrollIntoView) try { on.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) { }
  }
  function tabEl(tb) {
    var on = tb.id === active && VIEW !== "history";
    var w = h("div.wb-tab" + (on ? ".on" : "") + (tb.private ? ".priv" : "") + (tb.loading ? ".loading" : "") + (tb.err ? ".err" : "") + (tb.internal ? ".own." + tb.internal : "") + (isEng(tb) ? ".eng" : ""), { "data-id": String(tb.id) });
    var m = h("button.wb-tm", { type: "button", role: "tab", "aria-selected": on ? "true" : "false", tabindex: on ? "0" : "-1",
      title: isEng(tb) ? T("engTip") : tb.internal === "home" ? T("home") : label(tb) + (tb.url ? " · " + tb.url : "") + (tb.private ? " · " + T("mPriv") : ""),
      onclick: function () { showTab(tb.id); } }, [faceOf(tb), h("span.wb-tt", null, label(tb))]);
    w.appendChild(m);
    var x = h("button.wb-x", { type: "button", tabindex: "-1", title: T("close"), "aria-label": T("close") + ": " + label(tb), onclick: function (e) { e.stopPropagation(); closeTab(tb.id); } }, U.icon("x"));
    w.appendChild(x);
    w.addEventListener("auxclick", function (e) { if (e.button === 1) { e.preventDefault(); closeTab(tb.id); } });
    w.addEventListener("contextmenu", function (e) { e.preventDefault(); if (!tb.internal) tabMenu(tb.id, e.clientX, e.clientY); });
    return w;
  }
  function ti(ic) { return h("span.wb-ti", { "aria-hidden": "true" }, U.icon(ic)); }
  /* a tab's face: the site's own logo; Home's house, a New tab's plus (a private one's mask), and Clavis's own key */
  function faceOf(tb) {
    if (isEng(tb)) return clavisFace();
    if (tb.internal === "home") return ti("home"); if (tb.internal === "newtab") return ti(tb.private ? "mask" : "plus");
    return face(tb.url, tb.icon);
  }
  function clavisFace() { return h("span.wb-ti.wb-clavis", { "aria-hidden": "true" }, U.icon("key")); }
  function stripKeys(e) {
    var ks = [].slice.call(tabsEl.querySelectorAll(".wb-tm")), i = ks.indexOf(D.activeElement); if (i < 0) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); ks[(i + (e.key === "ArrowRight" ? 1 : -1) + ks.length) % ks.length].focus(); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); closeTab(+ks[i].parentNode.getAttribute("data-id")); }
  }
  function renderRow() {
    var c = cur(), site = VIEW === "site" && !!c, eng = site && isEng(c);
    R.back.disabled = !site || !c.back; R.fwd.disabled = !site || !c.fwd; R.reload.disabled = !site; R.find.disabled = !site || !NATIVE; R.print.disabled = !site || !NATIVE;
    R.home.setAttribute("aria-pressed", VIEW === "home" ? "true" : "false");
    if (site && c.loading) { setIcon(R.reload, "x"); R.reload.setAttribute("data-stop", "1"); R.reload.title = T("stop"); R.reload.setAttribute("aria-label", T("stop")); }
    else { setIcon(R.reload, "reload"); R.reload.removeAttribute("data-stop"); R.reload.title = T("reload"); R.reload.setAttribute("aria-label", T("reload")); }
    var http = site && !eng && /^http:\/\//i.test(c.url || ""), https = site && /^https:\/\//i.test(c.url || ""), tp = site ? !!c.private : privNext;
    R.ins.hidden = !http; R.lock.hidden = http; R.lock.className = "wb-lock" + (tp ? " mask" : "") + (eng ? " eng" : "");
    U.clear(R.lock).appendChild(eng ? U.icon("key") : U.icon(tp ? "mask" : https ? "lock" : "globe")); R.lock.title = https ? T("secure") : "";
    addr.placeholder = tp ? T("phPriv") : engOk() ? T("engPh") : T("ph");
    if (D.activeElement !== addr) addr.value = site && !eng ? c.url || "" : "";
    R.star.hidden = !site || eng;
    if (site && !eng) { var f = isFav(c.url); R.star.setAttribute("aria-pressed", f ? "true" : "false"); R.star.title = f ? T("unstar") : T("star"); R.star.setAttribute("aria-label", R.star.title); }
    var z = site ? Math.round((c.zoom || 1) * 100) : 100; R.zoom.hidden = z === 100; R.zoom.textContent = z + " %";
    var p = site && c.loading && c.progress > 0 && c.progress < 1 ? Math.round(c.progress * 100) : 0; R.prog.style.width = p + "%"; R.prog.hidden = !p;
    var busy = DLS.filter(function (d) { return d.state === "start"; }).length; R.dl.hidden = !DLS.length; R.dl.classList.toggle("busy", !!busy); R.dlN.textContent = busy ? String(busy) : "";
  }
  function renderView() {
    var pg = VIEW === "home" || VIEW === "newtab"; startEl.hidden = !pg; histEl.hidden = VIEW !== "history";
    if (pg) drawPage(); else { lastSig = ""; if (VIEW === "history") drawHist(); }
  }

  /* ---------- the browser's Home and its New tab, as Ingenium and Clavis draw theirs, in Lakay's own dress ---------- */
  var lastSig = "", lastKind = "";
  function pageSig() {
    var d = data(), h0 = d.hist[0], f0 = d.favs[0], r0 = d.read[0], ss = storeSites();
    return [VIEW, active, privNext, NATIVE, hostable(), !!viewer(), editing, E.lang, new Date().getHours(), new Date().getDate(), d.hist.length, h0 ? h0.url + "|" + h0.title : "", d.favs.length, f0 ? f0.url + "|" + f0.title : "",
      d.read.length, r0 ? r0.url : "", d.hide.length, JSON.stringify(d.ui || {}), shut.length, lastLeft().length, Object.keys(ICONS).length, cut30(), PLATFORM, JSON.stringify(ss), engOk(), B.user ? B.user.id : ""].join("\u0001");
  }
  function drawPage() {
    var sig = pageSig(); if (sig === lastSig && startEl.firstChild) return; lastSig = sig;
    var y = lastKind === VIEW + active ? startEl.scrollTop : 0; lastKind = VIEW + active; U.clear(startEl);
    var wrap = h("div.wb-pg"); startEl.appendChild(wrap); startEl.setAttribute("aria-label", VIEW === "home" ? T("home") : T("startPage"));
    if (VIEW === "home") drawHome(wrap); else drawNew(wrap);
    startEl.scrollTop = y;
  }
  function shows(k) { var s = (data().ui && data().ui.show) || {}; return s[k] !== false; }
  /* the day in Latin, as all her apps write it (Inkwell's form: II · DECEMBRIS · MMXXVI) */
  var LAT_MON = ["IANVARII", "FEBRVARII", "MARTII", "APRILIS", "MAII", "IVNII", "IVLII", "AVGVSTI", "SEPTEMBRIS", "OCTOBRIS", "NOVEMBRIS", "DECEMBRIS"];
  function roman(n) { var v = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1], s = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"], o = ""; for (var i = 0; i < v.length; i++) while (n >= v[i]) { o += s[i]; n -= v[i]; } return o; }
  function dayLine() { var d = new Date(); return roman(d.getDate()) + " · " + LAT_MON[d.getMonth()] + " · " + roman(d.getFullYear()); }
  /* Lakay greets each person by name, as its own Home does */
  function greet() { var hr = new Date().getHours(), nm = B.user ? String(B.user.name || "").split(" ")[0] : ""; return t(hr >= 5 && hr < 12 ? "home.morning" : hr >= 12 && hr < 18 ? "home.afternoon" : "home.evening", { name: nm }).replace(/,\s*$/, ""); }
  function ago(at) {
    var s = (Date.now() - (at || 0)) / 1000; if (s < 60) return T("justNow"); if (s < 3600) return T("minAgo", { n: Math.round(s / 60) }); if (s < 86400) return T("hAgo", { n: Math.round(s / 3600) });
    try { return E.fmtDate(new Date(at), "short"); } catch (e) { return ""; }
  }
  function sec2(k, title, extra) { return h("section.nt-sec.nt-s-" + k, null, h("div.nt-sh", null, [h("h2.nt-h2", null, title), extra || null])); }
  /* a site's own name. First the part of its titles that its address spells ("Banque du Morne" for banque-du-morne.example);
     then the part its different pages' titles share; with one page alone, the part after its separator; else its address's */
  var SEP = /\s+[|\-–—·:]\s+/;
  function flat(s) { s = String(s || "").toLowerCase(); try { s = s.normalize("NFD"); } catch (e) { } return s.replace(/[^a-z0-9]/g, ""); }
  function siteLabel(titles, host) {
    var once = {}, list = [];
    (titles || []).forEach(function (x) { x = String(x || "").trim(); if (!x || /^[^\s]+\.[a-z]{2,}$/i.test(x) || once[x]) return; once[x] = 1; list.push(x); });
    var hn = flat(siteName(host)), pick = "", score = 0;
    if (hn.length >= 3) list.forEach(function (x) {
      var parts = x.split(SEP); if (parts.length > 1) parts.push(x);
      parts.forEach(function (p) {
        p = p.trim(); var pn = flat(p), s = 0; if (p.length < 2 || p.length > 30 || pn.length < 3) return;
        if (pn === hn) s = 3; else if (pn.indexOf(hn) === 0 || (hn.length >= 5 && pn.indexOf(hn) > 0)) s = 2; else if (pn.length >= 5 && hn.indexOf(pn) >= 0) s = 1;
        if (s > score || (s && s === score && p.length < pick.length)) { score = s; pick = p; }
      });
    });
    if (pick) return pick;
    var count = {}; list.forEach(function (x) { var seen = {}; x.split(SEP).forEach(function (p) { p = p.trim(); if (p.length < 2 || p.length > 30 || seen[p]) return; seen[p] = 1; count[p] = (count[p] || 0) + 1; }); });
    var best = "", n = 0; Object.keys(count).forEach(function (k) { if (count[k] > n) { n = count[k]; best = k; } });
    if (list.length > 1 && n >= 2) return best;
    if (list.length === 1) { var ps = list[0].split(SEP); if (ps.length > 1) { var last = ps[ps.length - 1].trim(); if (last.length >= 2 && last.length <= 24) return last; } }
    return nameOf(host);
  }
  /* a site as a round key (its logo on a raised plate, its name under it) */
  function tile(url, title, big, onRemove, xLabel) {
    var host = hostOf(url), w = h("div.nt-tilewrap");
    var name = big ? trunc(title || nameOf(host), 30) : Array.isArray(title) ? siteLabel(title, host) : siteLabel([title], host);
    var b = h("button.nt-tile" + (big ? ".big" : ""), { type: "button", title: name + " · " + url, onclick: function (e) { e.preventDefault(); if (editing && big) return; openHere(url); } },
      [h("span.nt-plate", null, face(url)), h("span.nt-name", null, name)]);
    b.addEventListener("auxclick", function (e) { if (e.button === 1) { e.preventDefault(); openUrl(url, { active: false }); } });
    w.appendChild(b);
    if (onRemove) w.appendChild(h("button.nt-x", { type: "button", title: xLabel || (big ? T("unstar") : T("hideSite")), "aria-label": (xLabel || (big ? T("unstar") : T("hideSite"))) + ": " + name, onclick: function (e) { e.preventDefault(); e.stopPropagation(); onRemove(); } }, "×"));
    return w;
  }
  /* a short tile: the site's mark, its title on two lines at most, and its site or when she was there (no long, wide row) */
  function stile(e, onRemove, xLabel, when) {
    var host = hostOf(e.url || ""), w = h("div.nt-stilewrap");
    var b = h("button.nt-stile", { type: "button", title: (e.title || host) + " · " + (e.url || ""), onclick: function (ev) { ev.preventDefault(); openHere(e.url); } },
      [face(e.url), h("b", null, trunc(e.title || nameOf(host) || e.url, 70)), h("small", null, when && e.at ? ago(e.at) : host)]);
    b.addEventListener("auxclick", function (ev) { if (ev.button === 1) { ev.preventDefault(); openUrl(e.url, { active: false }); } });
    w.appendChild(b);
    if (onRemove) w.appendChild(h("button.nt-x", { type: "button", title: xLabel || T("hideSite"), "aria-label": xLabel || T("hideSite"), onclick: function (ev) { ev.preventDefault(); ev.stopPropagation(); onRemove(); } }, "×"));
    return w;
  }
  function chip(text, fn, icon) {
    return h("button.nt-chip", { type: "button", onclick: function (e) { e.preventDefault(); e.stopPropagation(); fn(this, e); } }, [icon ? U.icon(icon) : null, text]);
  }
  /* a round way to begin: a medal with its mark, and its name beneath */
  function way(ic, title, go2, id, cls) {
    var c = h("button.nh-way" + (cls ? "." + cls : ""), { type: "button", title: title, onclick: function (e) { e.preventDefault(); go2(); } }, [h("span.nh-way-medal", { "aria-hidden": "true" }, ic === "clavis" ? U.icon("key") : U.icon(ic)), h("span.nh-way-t", null, title)]);
    if (id) c.id = id;
    return c;
  }
  /* the sites she visits most, over the last ninety days, her favourites' and those she put away left out */
  function freq() {
    var d = data(), hid = {}, by = {}, since = Date.now() - 90 * 864e5, favd = {};
    (d.hide || []).forEach(function (x) { hid[x] = 1; }); d.favs.forEach(function (f) { favd[hostOf(f.url)] = 1; });
    d.hist.forEach(function (e) {
      if (!e || !e.url || e.at < since) return; var host = hostOf(e.url); if (!host || hid[host] || favd[host]) return;
      var o = by[host] || (by[host] = { host: host, n: 0, url: e.url, title: e.title, at: 0, titles: [] }); o.n++;
      if (o.titles.length < 20 && e.title) o.titles.push(e.title); if (e.at > o.at) { o.at = e.at; o.url = e.url; o.title = e.title; }
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n || b.at - a.at; }).slice(0, 12);
  }
  function hideHost(host) { var d = data(), hd = (d.hide || []).slice(); if (hd.indexOf(host) < 0) hd.push(host); d.hide = hd.slice(-200); store(); paint(); }
  /* the tabs open last time and not open now */
  function lastLeft() { var open = {}; natives().forEach(function (tb) { open[tb.url] = 1; }); return (LAST || []).filter(function (tb) { return tb && tb.url && !open[tb.url]; }); }
  function lastBar(left) {
    return h("div.nt-last", null, [h("span", null, left.length === 1 ? T("lastOne") : T("lastMany", { n: left.length })),
      h("button.key.sm.wb-wide", { type: "button", onclick: reopenLast }, T("reopenAll"))]);
  }
  function reopenLast() {
    var left = lastLeft(); LAST = []; if (!left.length) { paint(); return; } var first = 0;
    left.reduce(function (p, tb) { return p.then(function () { return openUrl(tb.url, { active: false }).then(function (id) { if (!first && id) first = id; }); }); }, Promise.resolve())
      .then(function () { if (first) showTab(first); else paint(); });
  }
  /* the store's own sites (her answer: a shelf the owner fills for everyone): links only, kept in the store's settings */
  function storeSites() { var s = E.settings && Array.isArray(E.settings.webSites) ? E.settings.webSites : []; return s.filter(function (x) { return x && safe(x.url); }).slice(0, 24); }
  function isStoreSite(u) { return storeSites().some(function (x) { return x.url === u; }); }
  function storeToggle(u, title) {
    if (!B.isOwner()) return;
    var s = storeSites().slice(), i = -1; s.forEach(function (x, j) { if (x.url === u) i = j; });
    if (i >= 0) s.splice(i, 1); else s.push({ url: u, title: trunc(title || nameOf(hostOf(u)), 80) });
    B.updateSettings({ webSites: s }).then(function () { say(i >= 0 ? T("storeGone") : T("storeAdded"), "good"); lastSig = ""; paint(); }, ui.failed);
  }
  /* the Home: a calm hall, as Clavis's and Ingenium's (Clavis build 169, which she chose). The welcome first and alone in the middle
     (Lakay's Spiral, the day, the greeting, one line); four round ways to begin; where she left off; then the store's own sites */
  function drawHome(wrap) {
    var hall = h("div.nh-hall"); wrap.appendChild(hall);
    var hero = h("div.nh-hero", null, [ui.crestKey(72, { cls: "nh-seal", title: T("home"), flourish: "burst" }), h("div.nt-day", null, dayLine()), h("h2.nh-title", null, greet()), h("p.nh-sub", null, T("hSub"))]);
    hall.appendChild(hero);
    var ways = h("div.nh-ways");
    ways.appendChild(way("tabNew", T("dNew"), function () { newTab(false); }, "nh-new"));
    ways.appendChild(engOk() ? way("clavis", "Clavis", function () { engShow(""); }, "nh-search", "clavis") : way("search", T("dWeb"), function () { focusAddr(); }, "nh-search"));
    ways.appendChild(way("clock", T("dHist"), function () { showHistory(); }, "nh-hist"));
    ways.appendChild(way("wbShield", T("dClear"), function () { clearSheet(); }, "nh-clear"));
    hall.appendChild(ways);
    if (!NATIVE) hall.appendChild(h("p.nt-none.wb-apart", null, hostable() ? T("starting") : viewer() ? T("viewer") : T("apart")));
    var ps = h("section.nh-pick", null, h("h3.nh-pick-h", null, T("pick"))); hall.appendChild(ps);
    var left = lastLeft(); if (left.length) ps.appendChild(lastBar(left));
    var rowEl = h("div.nt-tiles"), seen = {}, n = 0;
    data().hist.forEach(function (e) { if (n >= 4 || !e || !e.url || seen[e.url]) return; seen[e.url] = 1; n++; rowEl.appendChild(stile(e, null, null, true)); });
    if (n) ps.appendChild(rowEl); else if (!left.length) ps.appendChild(h("p.nt-none", null, T("pickNone")));
    /* her answers (17 December): the store's sites, a shelf the owner fills for everyone, and each person's own favourites, side by
       side; then the exchange rates, through Clavis */
    var duo = h("div.nh-duo"), ss = storeSites(), owner = B.isOwner();
    if (ss.length || owner) {
      var sh = h("section.nh-store", null, h("h3.nh-pick-h", null, [h("span.nh-store-mark", { "aria-hidden": "true" }, U.icon("tag")), T("store")]));
      if (ss.length) { var shelf = h("div.nt-shelf"); ss.forEach(function (x) { shelf.appendChild(tile(x.url, x.title, true, owner ? function () { storeToggle(x.url); } : null, T("storeX"))); }); sh.appendChild(shelf); }
      else sh.appendChild(h("p.nt-none", null, T("storeNone")));
      duo.appendChild(sh);
    }
    var fv = h("section.nh-store.nh-favs", null, h("h3.nh-pick-h", null, [h("span.nh-store-mark.fav", { "aria-hidden": "true" }, U.icon("star")), T("favs")])), fl = data().favs.slice(0, 8);
    if (fl.length) { var fs = h("div.nt-shelf"); fl.forEach(function (f) { var tl = tile(f.url, f.title, true, function () { favToggle(f.url); }); tl.classList.add("nt-fav"); fs.appendChild(tl); }); fv.appendChild(fs); }
    else fv.appendChild(h("p.nt-none", null, T("favsNone")));
    duo.appendChild(fv); hall.appendChild(duo);
    hall.appendChild(fxShelf());
  }
  /* exchange rates, through Clavis (her answer): a pair for each of Lakay's other moneys, from the store's own. Nothing leaves this device
     until a pair is pressed; then Clavis answers in its own tab, with the rate's date and source (the European Central Bank's
     reference rates through Frankfurter, and, for the gourde, which the Bank does not publish, ExchangeRate-API's open rates) */
  var CURS = ["USD", "HTG", "EUR", "CAD"];
  function cap(x) { x = String(x || ""); return x.charAt(0).toUpperCase() + x.slice(1); }
  function fxShelf() {
    var base = (E.settings && E.settings.currency) || "USD"; if (CURS.indexOf(base) < 0) base = "USD";
    var fx = h("section.nh-fx", null, [h("h3.nh-pick-h", null, [h("span.nh-store-mark.fx", { "aria-hidden": "true" }, ui.emo("💱")), T("fx")]), h("p.nh-fx-lead", null, engOk() ? T("fxLead") : T("fxNoClavis"))]);
    var rw = h("div.nt-chips.nh-fx-row");
    CURS.filter(function (c) { return c !== base; }).forEach(function (c) {
      var k = chip(cap(T("fxPair", { from: T("cur." + base), to: T("cur." + c) })), function () { engShow(T("fxAsk", { from: base, to: c })); });
      k.classList.add("nh-fx-k"); k.setAttribute("data-pair", base + c); rw.appendChild(k);
    });
    fx.appendChild(rw); return fx;
  }
  /* the New tab (Clavis's start page, as she chose it for Ingenium: "option A - the one shelf look"): the day and Customise; one
     shelf of round keys, her favourites first and then the sites she visits most; the reading list and the tabs she closed side by
     side, as short tiles; the privacy summary, History and Clear browsing data as small chips beneath */
  function drawNew(wrap) {
    var cust = chip(T("custom"), function (b) { customise(b); }); cust.classList.add("nt-custom");
    wrap.appendChild(h("div.nt-head", null, [h("div.nt-day", null, dayLine()), h("span.nt-fill"), cust]));
    if (privNext) wrap.appendChild(h("p.nt-none.wb-privnote", null, T("leadPriv")));
    if (!NATIVE) wrap.appendChild(h("p.nt-none.wb-apart", null, hostable() ? T("starting") : viewer() ? T("viewer") : T("apart")));
    var d = data(), shelf = h("div.nt-shelf"), n = 0;
    if (shows("fav")) d.favs.slice(0, 8).forEach(function (f) { var tl = tile(f.url, f.title, true, function () { favToggle(f.url); }); tl.classList.add("nt-fav"); shelf.appendChild(tl); n++; });
    if (shows("freq")) freq().slice(0, Math.max(0, 10 - n)).forEach(function (q) { shelf.appendChild(tile(q.url, q.titles, false, function () { hideHost(q.host); })); n++; });
    if (n) wrap.appendChild(shelf); else if (shows("fav")) wrap.appendChild(h("p.nt-none", null, T("favsNone")));
    var cols = h("div.nt-cols.nt-cols2");
    if (shows("read")) {
      var rs = sec2("read", T("read")), rg = h("div.nt-tiles"); rs.appendChild(rg); cols.appendChild(rs); var rl = d.read.slice(0, 4);
      if (rl.length) rl.forEach(function (l) { rg.appendChild(stile(l, function () { readToggle(l.url); }, T("readX"))); }); else rs.appendChild(h("p.nt-none", null, T("noRead")));
    }
    if (shows("closed")) {
      var cs = sec2("closed", T("closed")), cg = h("div.nt-tiles"); cs.appendChild(cg); cols.appendChild(cs); var sh = shut.slice(-4).reverse();
      if (sh.length) sh.forEach(function (x) { cg.appendChild(stile(x)); }); else cs.appendChild(h("p.nt-none", null, T("closedNone")));
      var left = lastLeft(); if (left.length) cs.appendChild(lastBar(left));
    }
    if (cols.children.length) wrap.appendChild(cols);
    var ft = h("div.nt-chips");
    if (shows("priv")) {
      var since = Date.now() - 30 * 864e5, sites = {}; d.hist.forEach(function (e) { if (e && e.url && e.at >= since) sites[hostOf(e.url)] = 1; });
      var pc = chip(T("privSum", { marks: cut30(), sites: Object.keys(sites).length }), function () { clearSheet(); }, "wbShield"); pc.title = T("cTitle"); ft.appendChild(pc);
    }
    ft.appendChild(chip(T("allHist"), function () { showHistory(); })); ft.appendChild(chip(T("cTitle"), function () { clearSheet(); })); wrap.appendChild(ft);
  }
  /* Customise: what the New tab shows, and the favourites bar under the address */
  function customise(anchor) {
    closeMenu(); menuEl = h("div.wb-menu.nt-cust", { role: "dialog", "aria-label": T("custom") });
    var d = data(), u0 = d.ui || (d.ui = {}), items = [["fav", T("favs")], ["freq", T("freq")], ["read", T("read")], ["priv", T("priv")], ["closed", T("closed")]];
    items.forEach(function (it) {
      var c = h("input", { type: "checkbox" }); c.checked = shows(it[0]);
      c.addEventListener("change", function () { var s = Object.assign({}, u0.show || {}); s[it[0]] = c.checked; u0.show = s; store(); paint(); });
      menuEl.appendChild(h("label.nt-ck", null, [c, h("span", null, it[1])]));
    });
    menuEl.appendChild(h("hr.wb-sep"));
    var fb = h("input", { type: "checkbox" }); fb.checked = u0.favBar !== false;
    fb.addEventListener("change", function () { u0.favBar = fb.checked; store(); paint(); });
    menuEl.appendChild(h("label.nt-ck", null, [fb, h("span", null, T("favBar"))]));
    var r = anchor.getBoundingClientRect(); place(r.right, r.bottom + 6, true);
  }
  /* the favourites bar under the address: with no favourite yet it does not stand (nothing empty is shown) */
  var fbSig = "";
  function renderFavBar() {
    if (!R.favbar) return; var d = data(), on = (d.ui || {}).favBar !== false && d.favs.length > 0;
    var k = on ? JSON.stringify(d.favs.map(function (f) { return [f.url, f.title]; })) + Object.keys(ICONS).length : "";
    if (k === fbSig && R.favbar.hidden === !on) return; fbSig = k; R.favbar.hidden = !on; U.clear(R.favbar); if (!on) { layout(); return; }
    d.favs.slice(0, 40).forEach(function (f) {
      var b = h("button.wb-fb", { type: "button", title: (f.title || hostOf(f.url)) + " · " + f.url, onclick: function () { openHere(f.url); } }, [face(f.url), h("span", null, trunc(f.title || nameOf(hostOf(f.url)), 28))]);
      b.addEventListener("auxclick", function (e) { if (e.button === 1) { e.preventDefault(); openUrl(f.url, { active: false }); } });
      R.favbar.appendChild(b);
    });
    layout();
  }
  function site(url, title) {
    var host = hostOf(url);
    var b = h("button.wb-site", { type: "button", title: (title || host) + " · " + url, onclick: function () { openUrl(url, {}); } }, [face(url), h("span.wb-sn", null, [trunc(title || host, 40), h("small", null, host)])]);
    b.addEventListener("auxclick", function (e) { if (e.button === 1) { e.preventDefault(); openUrl(url, { active: false }); } });
    return b;
  }

  /* ---------- the history ----------
     Each person's own, sealed. Her answer (17 December): "I want the option to see the histories built in as well". The owner chooses
     in Settings, The browser, what may be seen of each person's browsing: nothing (the default), the sites, or every page; each person
     is told on their own History page. The owner then picks whose history to read; it is the one kept on this device. */
  var HQ = "", WHO = "", HSEQ = 0;
  function see() { var v = E.settings && E.settings.webSee; return v === "sites" || v === "pages" ? v : "none"; }
  function people() {
    var st = null; try { st = B.state(); } catch (e) { st = null; } var us = st && st.users ? st.users : {}, me = B.user ? B.user.id : "";
    return Object.keys(us).map(function (k) { return us[k]; }).filter(function (u) { return u && u.id !== me && u.role !== "owner" && u.active !== false; })
      .sort(function (a, b) { return String(a.name || "").localeCompare(String(b.name || "")); });
  }
  function whoName() { var u = people().filter(function (x) { return x.id === WHO; })[0]; return u ? String(u.name || "") : ""; }
  function drawHist() {
    U.clear(histEl); var owner = B.isOwner(), mode = see(); if (!owner || mode === "none") WHO = "";
    var q = h("input.wb-hq", { type: "search", placeholder: T("histPh"), "aria-label": T("histPh") }); q.value = HQ;
    q.addEventListener("input", function () { HQ = q.value; listHist(); }); q.addEventListener("keydown", function (e) { e.stopPropagation(); });
    var head = [h("h2", null, T("mHist"))], ps = owner && mode !== "none" ? people() : [];
    if (ps.length) {
      var pick = ui.select([["", T("yours")]].concat(ps.map(function (u) { return [u.id, String(u.name || "")]; })), WHO, { "aria-label": T("whose"), id: "wbWhose" });
      pick.addEventListener("change", function () { WHO = pick.value || ""; drawHist(); });
      head.push(h("label.wb-whose", null, [h("span", null, T("whose")), pick]));
    }
    head.push(q);
    if (!WHO) head.push(h("button.key.sm.wb-wide", { type: "button", onclick: function () { clearSheet(); } }, T("mClear")));
    histEl.appendChild(h("div.wb-hh", null, head));
    /* each person is told what the owner may see of it (never the owner, who chose it) */
    if (!owner && mode !== "none") histEl.appendChild(h("p.wb-seen", null, [U.icon("shield"), h("span", null, mode === "sites" ? T("seenSites") : T("seenPages"))]));
    histEl.appendChild(h("div.wb-hlist")); listHist();
  }
  function listHist() {
    var box = histEl.querySelector(".wb-hlist"); if (!box) return; var n = ++HSEQ;
    if (!WHO) { histRows(box, data().hist, true); return; }
    U.clear(box); box.appendChild(h("p.wb-empty", null, "…"));
    var nm = whoName(), mode = see();
    (B.webOf ? B.webOf(WHO) : Promise.resolve(null)).then(function (rec) {
      if (n !== HSEQ) return; var hs = rec && Array.isArray(rec.hist) ? rec.hist : [];
      if (mode === "sites") histSites(box, hs, nm); else histRows(box, hs, false, nm);
    }, function () { if (n === HSEQ) { U.clear(box); box.appendChild(h("p.wb-empty", null, T("othersNone", { name: nm }))); } });
  }
  function histRows(box, all, mine, nm) {
    U.clear(box);
    var q = HQ.trim().toLowerCase(), rows = all.filter(function (e) { return e && e.url && (!q || (String(e.title || "") + " " + e.url).toLowerCase().indexOf(q) >= 0); }).slice(0, 400);
    if (!rows.length) { box.appendChild(h("p.wb-empty", null, mine ? T("histNone") : T("othersNone", { name: nm || "" }))); return; }
    var day = "";
    rows.forEach(function (e) {
      var d = new Date(e.at), k = d.toDateString();
      if (k !== day) { day = k; box.appendChild(h("div.wb-day", null, E.fmtDate(d, "long"))); }
      var cells = [site(e.url, e.title), h("time", null, E.fmtTime(d))];
      if (mine) cells.push(h("button.wb-x", { type: "button", title: T("histGone"), "aria-label": T("histGone"), onclick: function () { var hs = data().hist, i = hs.indexOf(e); if (i >= 0) { hs.splice(i, 1); store(); listHist(); } } }, U.icon("x")));
      box.appendChild(h("div.wb-hr", null, cells));
    });
  }
  /* the owner's view when only the sites may be seen: each site once, how often and when last, never a page */
  function histSites(box, all, nm) {
    U.clear(box);
    var by = {}, q = HQ.trim().toLowerCase();
    all.forEach(function (e) { if (!e || !e.url) return; var host = hostOf(e.url); if (!host) return; var o = by[host] || (by[host] = { host: host, n: 0, at: 0 }); o.n++; if (e.at > o.at) o.at = e.at; });
    var rows = Object.keys(by).map(function (k) { return by[k]; }).filter(function (o) { return !q || o.host.indexOf(q) >= 0; }).sort(function (a, b) { return b.at - a.at; }).slice(0, 400);
    if (!rows.length) { box.appendChild(h("p.wb-empty", null, T("othersNone", { name: nm || "" }))); return; }
    rows.forEach(function (o) {
      var u = "https://" + o.host + "/";
      box.appendChild(h("div.wb-hr.wb-hsite", null, [h("button.wb-site", { type: "button", title: o.host, onclick: function () { openUrl(u, {}); } }, [face(u), h("span.wb-sn", null, [o.host, h("small", null, (o.n === 1 ? T("visits1") : T("visitsN", { n: o.n })) + " · " + T("lastSeen", { d: E.fmtDate(new Date(o.at), "long") }))])])]));
    });
  }
  function showHistory() { if (!sec) return; VIEW = "history"; hideTab(); paint(); if (!VIS) ui.go("web"); }

  /* ---------- going somewhere ----------
     An address opens in the tab it was typed in (a site's, or a New tab, which it becomes); words are searched in Clavis's own tab
     where Clavis is carried, else on DuckDuckGo; a private tab's words go to DuckDuckGo in a private tab, which keeps nothing */
  function goTo(v) {
    var a = asAddress(v), c = cur(), priv = !!(c && c.private && c.internal !== "home");
    if (!a) {
      var q = String(v || "").trim(); if (!q) return;
      if (engOk() && !priv) { var nt = c && c.internal === "newtab" ? c.id : 0; engShow(q); if (nt) dropInt(nt); addr.blur(); return; }
      a = searchUrl(q);
    }
    if (NATIVE && c && !c.internal && VIEW === "site" && !isEng(c)) { a = clean(a, c.private); upsert({ id: c.id, url: a, loading: true, err: "" }); call("load", c.id, a); saveSession(); paint(); addr.blur(); return; }
    openUrl(a, { private: priv, replace: c && c.internal === "newtab" ? c.id : 0 }); addr.blur();
  }
  function openHere(u) {
    var c = cur(); if (!safe(u)) return;
    if (NATIVE && c && !c.internal && VIEW === "site" && !isEng(c)) { var cu = clean(safe(u), c.private); upsert({ id: c.id, url: cu, loading: true, err: "" }); call("load", c.id, cu); saveSession(); paint(); return; }
    openUrl(u, { private: !!(c && c.private && c.internal === "newtab"), replace: c && c.internal === "newtab" ? c.id : 0 });
  }
  function openUrl(u, o) {
    o = o || {}; u = o.raw ? u : safe(u); if (!u) { say(T("refused"), "warn"); return Promise.resolve(0); } var rec = o.__rec || recOpen(u);
    if (!NATIVE) { o.__rec = rec; return hello().then(function (ok) { if (ok) return openUrl(u, o); rec.apart = true; apart(o.raw ? u : clean(u, o.private || privNext), o.private || privNext); return 0; }); }
    var priv = !!o.private && !!FEAT.private; if (!o.raw) u = clean(u, priv);
    return call("open", u, o.active !== false, priv).then(function (id) {
      rec.t1 = Date.now(); rec.id = id || 0; if (!id) { rec.err = "the tab host refused it"; say(T("refused"), "warn"); return 0; }
      var at = -1, r = o.replace ? byId(o.replace) : null; if (r && r.internal === "newtab") { at = list.indexOf(r); list.splice(at, 1); }
      var tb = upsert({ id: id, url: u, loading: true, private: priv }); if (at >= 0) { list.splice(list.indexOf(tb), 1); list.splice(Math.min(at, list.length), 0, tb); }
      if (o.active !== false) { active = id; VIEW = "site"; privNext = false; call("show", id); }
      saveSession(); paint(); return id;
    });
  }
  /* where there is no tab host: the phone's own browser view over Lakay, else a new tab of the device's own browser */
  function apart(u, priv) {
    if (!priv && !privNext) remember({ url: u, title: hostOf(u) });
    var v = viewer(); if (v) { try { if (v(u, !!priv || privNext)) return; } catch (e) { } }
    try { W.open(u, "_blank", "noopener"); } catch (e) { }
  }
  function apartOnly(u) { if (NATIVE) { call("outside", u); return; } try { W.open(u, "_blank", "noopener"); } catch (e) { } }
  function showTab(id) {
    var tb = byId(id); if (!tb) return; active = id; closeFind();
    if (tb.internal) { VIEW = tb.internal; privNext = tb.internal === "newtab" && !!tb.private; hideTab(); paint(); setTimeout(focusAddr, 30); return; }
    VIEW = "site"; privNext = false; call("show", id); paint();
  }
  function hideTab() { if (NATIVE) call("show", 0); setLowered(false); }
  function home() { showTab(addInt("home").id); }
  function newTab(priv) { var p = !!priv && (NATIVE ? !!FEAT.private : false); if (priv && !p && NATIVE) say(T("privOff"), "warn"); showTab(addInt("newtab", p).id); }
  function dropInt(id) { var tb = byId(id); if (!tb || !tb.internal || tb.internal === "home") return; list.splice(list.indexOf(tb), 1); if (active === id) fallback(); paint(); }
  function closeTab(id) {
    var tb = byId(id); if (!tb) return; var i = list.indexOf(tb); list.splice(i, 1);
    if (!tb.internal && tb.url && !tb.private && !isEng(tb)) { shut.push({ url: tb.url, title: tb.title }); if (shut.length > 25) shut.shift(); }
    if (isEng(tb)) ENGTAB = 0;
    var was = active === id;
    if (was) { var n = list[i] || list[i - 1] || null; if (!n) fallback(); else { active = n.id; VIEW = n.internal || "site"; privNext = n.internal === "newtab" && !!n.private; } }
    var c = cur(), show = VIEW === "site" && c && !c.internal ? c.id : 0;
    if (!tb.internal) call("close", id, show); else if (was && show) call("show", show);
    if (!tb.internal) saveSession(); paint();
  }
  function reopen() { var s = shut.pop(); if (s) openUrl(s.url, {}); else paint(); }
  function nav(what) { var c = cur(); if (!c || VIEW !== "site") return; call("go", c.id, what); }
  function cycle(d) { if (!list.length) return; var i = list.indexOf(cur()); var n = list[(i + d + list.length) % list.length]; if (n) showTab(n.id); }
  function focusAddr() { if (addr && addr.offsetParent) { addr.focus(); try { addr.select(); } catch (e) { } } }
  function zoom(how) { var c = cur(); if (!c || VIEW !== "site") return; call("zoom", c.id, how).then(function (z) { if (typeof z === "number" && z > 0) { c.zoom = z; renderRow(); } }); }
  function printPage() { var c = cur(); if (c && VIEW === "site") call("print", c.id); }
  function copyLink(u) {
    if (!u) return;
    if (E.clip && typeof E.clip.write === "function") { Promise.resolve(E.clip.write(u)).then(function (ok) { say(ok === false ? T("notCopied") : T("copied"), ok === false ? "warn" : "good"); }, function () { say(T("notCopied"), "warn"); }); return; }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(u).then(function () { say(T("copied"), "good"); }, function () { say(T("notCopied"), "warn"); }); return; } } catch (e) { }
    say(T("notCopied"), "warn");
  }

  /* ---------- find on the page ---------- */
  var findIn = null, findN = null, findQ = "";
  function find() {
    var c = cur(); if (!c || VIEW !== "site" || !NATIVE) return;
    if (!findEl.hidden && findIn) { findIn.focus(); findIn.select(); return; } U.clear(findEl);
    findIn = h("input.wb-in", { type: "search", spellcheck: "false", placeholder: T("mFind"), "aria-label": T("mFind") });
    findN = h("span.wb-fn", { "aria-live": "polite" });
    var run = function (back) {
      var tt = cur(), q = findIn.value; if (!tt) return; findQ = q;
      if (!q) { findN.textContent = ""; findEl.classList.remove("none"); call("find", tt.id, "", false); return; }
      call("find", tt.id, q, !!back).then(function (r) {
        if (findQ !== q) return; var n = r && typeof r.count === "number" ? r.count : -1; findEl.classList.toggle("none", n === 0);
        findN.textContent = n < 0 ? "" : n === 0 ? T("fNone") : n === 1 ? T("fOne") : T("fMany", { n: n });
      });
    };
    var tm = 0;
    findIn.addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(function () { run(false); }, 180); });
    findIn.addEventListener("keydown", function (e) { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); run(e.shiftKey); } else if (e.key === "Escape") { e.preventDefault(); closeFind(); } });
    findEl.appendChild(h("div.wb-addr", null, findIn)); findEl.appendChild(findN);
    findEl.appendChild(key("wbUp", T("fPrev"), function () { run(true); })); findEl.appendChild(key("chevron", T("fNext"), function () { run(false); }));
    findEl.appendChild(key("x", T("fClose"), closeFind)); findEl.hidden = false; layout(); setTimeout(function () { findIn.focus(); }, 20);
  }
  function closeFind() { if (!findEl || findEl.hidden) return; findEl.hidden = true; U.clear(findEl); var c = cur(); if (c && !c.internal && NATIVE) call("find", c.id, "", false); layout(); }

  /* ---------- menus and the sheet: drawn on the body, over the site (cut out of it on Windows, floating on the Mac) ---------- */
  var menuEl = null, veil = null;
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } if (veil) { veil.remove(); veil = null; } D.removeEventListener("pointerdown", outside, true); D.removeEventListener("keydown", menuKeys, true); check(); }
  function outside(e) { if (menuEl && !menuEl.contains(e.target) && !(veil && e.target === veil)) closeMenu(); }
  function menuKeys(e) {
    if (!menuEl || (e.key === "Escape" && D.querySelector(".sel-pop"))) return; var it = [].slice.call(menuEl.querySelectorAll("button:not([disabled]),input")), i = it.indexOf(D.activeElement);
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMenu(); }
    else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && menuEl.getAttribute("role") === "menu") { e.preventDefault(); var j = (i + (e.key === "ArrowDown" ? 1 : -1) + it.length) % it.length; if (it[j]) it[j].focus(); }
  }
  function item(text, fn, off, kbd) {
    var b = h("button.wb-mi", { type: "button", role: "menuitem", onclick: function () { closeMenu(); fn(); } }, [h("span", null, text), kbd ? h("kbd", null, kbd) : null]);
    if (off) b.disabled = true; return b;
  }
  function place(x, y, right) {
    D.body.appendChild(menuEl); var r = menuEl.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, left = right ? x - r.width : x;
    menuEl.style.left = Math.max(6, Math.min(left, vw - r.width - 6)) + "px"; menuEl.style.top = Math.max(6, Math.min(y, vh - r.height - 6)) + "px";
    setTimeout(function () { D.addEventListener("pointerdown", outside, true); D.addEventListener("keydown", menuKeys, true); var f = menuEl && menuEl.querySelector("button:not([disabled])"); if (f) f.focus(); }, 0);
    check();
  }
  function moreMenu(b) {
    closeMenu(); var c = cur(), st = VIEW === "site" && !!c && !isEng(c), sitev = VIEW === "site" && !!c, m = mac() ? "⌘" : "Ctrl ";
    menuEl = h("div.wb-menu", { role: "menu", "aria-label": T("more") });
    if (engOk()) { menuEl.appendChild(item(T("engTip"), function () { engShow(""); })); menuEl.appendChild(h("hr.wb-sep")); }
    [item(T("mFind"), find, !sitev || !NATIVE, m + "F"), item(T("mPrint"), printPage, !sitev || !NATIVE || FEAT.print === false, m + "P"), h("hr.wb-sep"),
      item(T("zIn"), function () { zoom("zoomin"); }, !sitev || !NATIVE, m + "+"), item(T("zOut"), function () { zoom("zoomout"); }, !sitev || !NATIVE, m + "−"), item(T("z0"), function () { zoom("zoom0"); }, !sitev || !NATIVE, m + "0"),
      h("hr.wb-sep"), item(T("mPriv"), function () { newTab(true); }, !NATIVE || !FEAT.private, mac() ? "⇧⌘N" : "Ctrl Shift N"), h("hr.wb-sep"),
      item(T("mHist"), showHistory, false, mac() ? "⌘Y" : "Ctrl H"), item(T("mClear"), clearSheet, false, mac() ? "⇧⌘⌫" : "Ctrl Shift Del"), h("hr.wb-sep"),
      item(st && isRead(c.url) ? T("readOut") : T("readAdd"), function () { if (c && c.url) { var was = isRead(c.url); readToggle(c.url, c.title); say(was ? T("readGone") : T("readAdded"), "good"); } }, !st || !!(c && c.private)),
      item(T("mCopy"), function () { copyLink(c && c.url); }, !st), item(T("mOut"), function () { if (c && c.url) apartOnly(c.url); }, !st)].forEach(function (e) { menuEl.appendChild(e); });
    /* Lakay's own: the owner keeps a page among the store's sites, for everyone */
    if (B.isOwner()) menuEl.appendChild(item(st && isStoreSite(c.url) ? T("storeOut") : T("storeAdd"), function () { if (c && c.url) storeToggle(c.url, c.title); }, !st || !!(c && c.private)));
    /* with Lakay's capsule out of view, what she reaches for while reading: the notes, Day or Night, and the way back */
    menuEl.appendChild(h("hr.wb-sep"));
    var rn = D.getElementById("rail-notes"); if (rn) menuEl.appendChild(item(t("rail.notes"), function () { rn.click(); }));
    menuEl.appendChild(item(night() ? T("mDay") : T("mNight"), function () { U.prefSet("theme", night() ? "day" : "night"); ui.applyLook(); ui.refreshTop(); sound("lamp"); }));
    menuEl.appendChild(item(backTip(), toApp));
    var r = b.getBoundingClientRect(); place(r.right, r.bottom + 6, true);
  }
  /* the downloads (Clavis's list, its own words): the last twelve files, each with how it went, then the Downloads folder */
  function dlMenu(b) {
    closeMenu(); menuEl = h("div.wb-menu.wb-dlmenu", { role: "menu", "aria-label": T("dls") });
    var rows = DLS.slice().reverse().slice(0, 12);
    if (!rows.length) menuEl.appendChild(h("p.wb-dl-none", null, T("dlNone")));
    rows.forEach(function (d) { menuEl.appendChild(h("div.wb-dl-row" + (d.state === "failed" ? ".bad" : ""), null, [h("b", null, d.name), h("small", null, d.state === "done" ? T("dlSaved") : d.state === "failed" ? T("dlFailed") : T("dlGoing"))])); });
    menuEl.appendChild(h("hr.wb-sep")); menuEl.appendChild(item(T("dlFolder"), function () { call("folder"); }, !NATIVE));
    var r = b.getBoundingClientRect(); place(r.right, r.bottom + 6, true);
  }
  function tabMenu(id, x, y) {
    var tb = byId(id); if (!tb) return; closeMenu(); var i = list.indexOf(tb), right = list.slice(i + 1), eng = isEng(tb);
    menuEl = h("div.wb-menu", { role: "menu", "aria-label": label(tb) });
    [item(T("reload"), function () { call("go", tb.id, "reload"); }), item(T("tDup"), function () { openUrl(tb.url, { private: tb.private }); }, !tb.url || eng), item(T("mCopy"), function () { copyLink(tb.url); }, !tb.url || eng), h("hr.wb-sep"),
      item(t("close"), function () { closeTab(tb.id); }), item(T("tOthers"), function () { list.filter(function (o) { return o.id !== tb.id; }).forEach(function (o) { closeTab(o.id); }); }, list.length < 2),
      item(T("tRight"), function () { right.forEach(function (o) { closeTab(o.id); }); }, !right.length), item(T("tReopen"), reopen, !shut.length)].forEach(function (e) { menuEl.appendChild(e); });
    place(x, y, false);
  }
  function clearSheet() {
    closeMenu(); veil = h("div.wb-veil", { onclick: closeMenu }); D.body.appendChild(veil);
    menuEl = h("div.wb-menu.wb-sheet", { role: "dialog", "aria-modal": "true", "aria-label": T("cTitle") }, [h("h3", null, T("cTitle")), h("p", null, T("cLead"))]);
    var c1 = h("input", { type: "checkbox" }); c1.checked = true;
    var rg = ui.select([["hour", T("cHour")], ["day", T("cDay")], ["week", T("cWeek")], ["all", T("cAll")]], "hour", { "aria-label": T("cHist") });
    menuEl.appendChild(h("label", null, [c1, h("span", null, T("cHist")), rg]));
    var c2 = h("input", { type: "checkbox" }); c2.checked = NATIVE; c2.disabled = !NATIVE; menuEl.appendChild(h("label", null, [c2, h("span", null, T("cCookies"))]));
    var c3 = h("input", { type: "checkbox" }); c3.checked = NATIVE; c3.disabled = !NATIVE; menuEl.appendChild(h("label", null, [c3, h("span", null, T("cCache"))]));
    var go2 = h("button.key.sm.primary.wb-wide", { type: "button", onclick: function () {
      var span = { hour: 36e5, day: 864e5, week: 7 * 864e5 }[rg.value], since = span ? Date.now() - span : 0, jobs = [];
      if (c1.checked) { var d = data(); d.hist = d.hist.filter(function (e) { return since && e.at < since; }); store(); }
      if (NATIVE && (c2.checked || c3.checked)) jobs.push(call("clear", { cookies: c2.checked, cache: c3.checked }));
      Promise.all(jobs).then(function () { closeMenu(); say(T("cDone"), "good"); lastSig = ""; paint(); });
    } }, T("cGo"));
    menuEl.appendChild(h("div.wb-sk", null, [h("button.key.sm.wb-wide", { type: "button", onclick: closeMenu }, t("cancel")), go2]));
    D.body.appendChild(menuEl);
    setTimeout(function () { D.addEventListener("keydown", menuKeys, true); go2.focus(); }, 0); check();
  }

  /* ---------- each person's own: sealed in the books (04-books.js, B.webData), on this device only ---------- */
  var EMPTY = null, LAST = null;
  function data() {
    var d = null; try { d = B.isOpen ? B.webData() : null; } catch (e) { d = null; }
    if (!d) { if (!EMPTY) EMPTY = { hist: [], favs: [], read: [], hide: [], ui: {}, priv: {}, last: [] }; return EMPTY; }
    if (!Array.isArray(d.hist)) d.hist = []; if (!Array.isArray(d.favs)) d.favs = []; if (!Array.isArray(d.read)) d.read = []; if (!Array.isArray(d.hide)) d.hide = [];
    if (!d.ui || typeof d.ui !== "object") d.ui = {}; if (!d.priv || typeof d.priv !== "object") d.priv = {}; if (!Array.isArray(d.last)) d.last = [];
    if (LAST === null) LAST = d.last.slice(0, 40);
    return d;
  }
  function store() {
    var d = data(); if (d === EMPTY) return;
    if (d.hist.length > 1500) d.hist.length = 1500; if (d.favs.length > 300) d.favs.length = 300; if (d.read.length > 300) d.read.length = 300; if (d.hide.length > 200) d.hide = d.hide.slice(-200); if (d.last.length > 40) d.last.length = 40;
    try { B.saveWeb(); } catch (e) { }
  }
  function remember(e) {
    if (!e || !/^https?:\/\//i.test(e.url || "") || clavisUrl(e.url)) return; var d = data(), hs = d.hist, now = Date.now();
    if (hs[0] && hs[0].url === e.url && now - hs[0].at < 30 * 60e3) { if (e.title && hs[0].title !== e.title) { hs[0].title = e.title; store(); } return; }
    hs.unshift({ url: e.url, title: trunc(e.title || hostOf(e.url), 160), at: now }); store();
  }
  function isFav(u) { return data().favs.some(function (f) { return f.url === u; }); }
  function favToggle(u, title) {
    var d = data(), i = -1; d.favs.forEach(function (f, j) { if (f.url === u) i = j; });
    if (i >= 0) d.favs.splice(i, 1); else d.favs.unshift({ url: u, title: trunc(title || hostOf(u), 120), at: Date.now() });
    store(); renderRow(); renderFavBar(); if (VIEW !== "site") renderView();
  }
  function isRead(u) { return data().read.some(function (f) { return f.url === u; }); }
  function readToggle(u, title) {
    var d = data(), i = -1; d.read.forEach(function (f, j) { if (f.url === u) i = j; });
    if (i >= 0) d.read.splice(i, 1); else d.read.unshift({ url: u, title: trunc(title || hostOf(u), 160), at: Date.now() });
    store(); if (VIEW !== "site") renderView();
  }
  function dayKey(at) { var d = new Date(at || Date.now()); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function countMark(n) { var d = data(); if (d === EMPTY) return; var k = dayKey(), p = d.priv; p[k] = (p[k] || 0) + (n || 1); var ks = Object.keys(p); if (ks.length > 40) ks.slice(0, ks.length - 40).forEach(function (x) { delete p[x]; }); store(); }
  function cut30() { var n = 0, since = Date.now() - 31 * 864e5, p = data().priv || {}; Object.keys(p).forEach(function (k) { var a = k.split("-"); if (new Date(+a[0], +a[1] - 1, +a[2]).getTime() >= since) n += +p[k] || 0; }); return n; }
  /* the tabs open, kept (never a private one, never Clavis's) so Home and the New tab can offer them again the next time */
  var ssT = 0;
  function saveSession() {
    clearTimeout(ssT); ssT = setTimeout(function () {
      var d = data(); if (d === EMPTY) return;
      var n = natives().filter(function (tb) { return !tb.private && !isEng(tb) && /^https?:\/\//i.test(tb.url || ""); }).map(function (tb) { return { url: tb.url, title: trunc(tb.title || "", 140) }; }).slice(0, 40);
      if (JSON.stringify(n) === JSON.stringify(d.last || [])) return; d.last = n; store();
    }, 800);
  }

  /* ---------- where the site lies: the view's own place, told to the program (the screen's true pixels counted) ---------- */
  var layT = 0, lastSent = "", LASTRECT = null;
  function ratio() { try { return W.devicePixelRatio || 1; } catch (e) { return 1; } }
  function whole() { if (!hole) return false; var r = hole.getBoundingClientRect(); return r.top >= -2 && r.bottom <= innerHeight + 2 && r.height > 40 && r.width > 40; }
  function overLive() { return !!(FEAT.float || FEAT.cut); }
  function layout() {
    if (layT) return;
    layT = requestAnimationFrame(function () {
      layT = 0; if (!frame()) { lastSent = ""; ground(false); if (VIS) unwatch(); return; }
      var r = hole.getBoundingClientRect(), rect = { x: Math.round(r.left), y: Math.round(r.top), w: Math.max(0, Math.round(r.width)), h: Math.max(0, Math.round(r.height)), dpr: ratio() };
      LASTRECT = rect; var k = JSON.stringify(rect);
      if (whole() && k !== lastSent) { lastSent = k; call("layout", rect); }
      ground(!!FEAT.float && whole()); watch(); check();
    });
  }
  /* the Mac: the page clear where the site shows; its ground painted everywhere else */
  var groundEl = null;
  function ground(on) {
    var hr = D.documentElement; if (!on) { if (hr.classList.contains("wb-clear")) hr.classList.remove("wb-clear"); return; }
    if (!groundEl || !groundEl.isConnected) { groundEl = h("div#wbGround", { "aria-hidden": "true" }); D.body.insertBefore(groundEl, D.body.firstChild); }
    if (!hr.classList.contains("wb-clear")) {
      var cs = getComputedStyle(D.body); groundEl.style.backgroundColor = cs.backgroundColor; groundEl.style.backgroundImage = cs.backgroundImage;
      groundEl.style.backgroundSize = cs.backgroundSize; groundEl.style.backgroundPosition = cs.backgroundPosition; hr.classList.add("wb-clear");
    }
    var r = hole.getBoundingClientRect(), L = Math.round(r.left) + "px", Tp = Math.round(r.top) + "px", Rr = Math.round(r.right) + "px", Bm = Math.round(r.bottom) + "px";
    groundEl.style.clipPath = "polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0," + L + " " + Tp + "," + Rr + " " + Tp + "," + Rr + " " + Bm + "," + L + " " + Bm + "," + L + " " + Tp + ")";
  }
  /* the body's ground is read with its fade held, so the page clear over the site never shows mid fade (Ingenium 8.30) */
  function reground() {
    var hr = D.documentElement, b = D.body; if (!hr.classList.contains("wb-clear") || !b) return;
    var tv = b.style.getPropertyValue("transition"), tp = b.style.getPropertyPriority("transition"); b.style.setProperty("transition", "none", "important");
    hr.classList.remove("wb-clear"); ground(true); void getComputedStyle(b).backgroundColor;
    if (tv) b.style.setProperty("transition", tv, tp); else b.style.removeProperty("transition");
  }

  /* ---------- what stands over the site ----------
     Lakay's floating parts (the side rail and its panels, the notes, the calculator, the round keys, dialogs, menus, messages):
     the Mac passes the pointer to the site everywhere else under its clear page; Windows cuts each part out of the site's window.
     The site is set aside under its still picture only under a sheet over all of it (a dialog), or while its place is not whole. */
  var SKIP = { wbGround: 1, "name-tip": 1 };
  function shown(e) {
    try {
      if (!e.getClientRects().length) return false; var s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden") return false;
      if (parseFloat(s.opacity) < 0.05 && !(e.getAnimations && e.getAnimations().length)) return false; return true;
    } catch (x) { return false; }
  }
  function hits(e, hr) { if (!shown(e)) return false; var r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.right > hr.left + 2 && r.left < hr.right - 2 && r.bottom > hr.top + 2 && r.top < hr.bottom - 2; }
  /* a part counts by what of it takes the pointer: a layer that lets the pointer through (the notes' own) counts by the notes in
     it; a holder with no size of its own (the rail's) by the keys it holds */
  function take(e, hr, out, depth) {
    var st; try { st = getComputedStyle(e); } catch (x) { return; } if (st.display === "none" || st.visibility === "hidden") return;
    if (SKIP[e.id]) return;
    if (st.pointerEvents !== "none") { var r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1) { if (hits(e, hr)) out.push(e); return; } }
    if (depth > 8) return; for (var j = 0; j < e.children.length; j++) take(e.children[j], hr, out, depth + 1);
  }
  function siteBox() { var r = hole.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; }
  function covers() {
    var out = []; if (!hole) return out; var hr = siteBox();
    function walk(kids) {
      for (var i = 0; i < kids.length; i++) {
        var e = kids[i], tg = e.tagName;
        if (tg === "SCRIPT" || tg === "STYLE" || tg === "LINK" || tg === "TEMPLATE" || tg === "NOSCRIPT" || SKIP[e.id]) continue;
        if (e.id === "app") { walk([].filter.call(e.children, function (c) { return !c.classList.contains("shell") && c.id !== "topCluster"; })); continue; }
        take(e, hr, out, 0);
      }
    }
    walk(D.body.children);
    return out;
  }
  var lowered = false;
  function setLowered(on) {
    if (on === lowered) return; lowered = on; if (!hole) return;
    if (on) { hole.classList.add("lowered"); call("rest", true); }
    else call("rest", false).then(function () { setTimeout(function () { if (!lowered) { hole.classList.remove("lowered"); snap.removeAttribute("src"); } }, 80); });
  }
  var solidT = 0, lastSolid = "";
  /* the radius of a part's corners, so Windows cuts a round key round; a small key with no plate of its own (an emoji alone) is cut
     round about it */
  function corner(e, r) {
    try {
      var st = getComputedStyle(e), c = st.borderTopLeftRadius || "0", v = parseFloat(c) || 0; if (/%/.test(c)) v = Math.min(r.width, r.height) * v / 100;
      if (v < 1 && r.width <= 72 && r.height <= 72 && /rgba\(0, 0, 0, 0\)|transparent/.test(st.backgroundColor)) v = Math.min(r.width, r.height) / 2;
      return Math.max(0, Math.min(v, r.width / 2, r.height / 2));
    } catch (x) { return 0; }
  }
  function solids() {
    var vw = innerWidth, vh = innerHeight, modal = false, hr = siteBox();
    var rects = covers().map(function (e) {
      var r = e.getBoundingClientRect();
      if (r.left <= hr.left + 2 && r.top <= hr.top + 2 && r.right >= hr.right - 2 && r.bottom >= hr.bottom - 2) modal = true;
      return [Math.floor(r.left), Math.floor(r.top), Math.ceil(r.width), Math.ceil(r.height), Math.round(corner(e, r))];
    });
    if (modal) rects = [[0, 0, Math.ceil(vw), Math.ceil(vh), 0]];
    return { rects: rects.slice(0, 64), modal: modal };
  }
  var mo = null, pend = 0, later = 0, tick = 0;
  /* Build 37 (the parity list's E1; Ingenium's modules/r428.js, sendSolid): on the Mac, where Lakay's page lies clear over the site, the
     site is never set aside under its still picture, so it goes on running under a sheet too. Only on Windows is it set aside, under a
     sheet over all of it or while its place is partly scrolled out of view. */
  function sendSolid() { if (!frame()) return; var s = solids(), k = JSON.stringify(s); if (k !== lastSolid) { lastSolid = k; call("solid", s); } if (!FEAT.float) setLowered(!!s.modal || !whole()); }
  function check() {
    if (!frame()) return;
    if (overLive()) { if (!solidT) solidT = requestAnimationFrame(function () { solidT = 0; sendSolid(); }); clearTimeout(later); later = setTimeout(sendSolid, 300); return; }
    /* a host that can neither float the page nor cut it (none of the family's today): the site rests under anything over it */
    if (!pend) pend = requestAnimationFrame(function () { pend = 0; if (frame()) setLowered(!whole() || covers().length > 0); });
    clearTimeout(later); later = setTimeout(function () { if (frame()) setLowered(!whole() || covers().length > 0); }, 300);
  }
  function watch() {
    if (mo) return;
    try {
      mo = new MutationObserver(check); mo.observe(D.body, { childList: true, subtree: false });
      mo.observe(D.body, { attributes: true, subtree: true, attributeFilter: ["class", "hidden", "open", "aria-hidden", "style"] });
    } catch (e) { }
    tick = setInterval(function () { if (frame()) check(); }, 900); lastSolid = ""; check();
  }
  function unwatch() { if (mo) { mo.disconnect(); mo = null; } clearInterval(tick); tick = 0; clearTimeout(later); if (overLive() && lastSolid !== "" && NATIVE) call("solid", { rects: [], modal: false }); lastSolid = ""; if (lowered) setLowered(false); }

  /* ---------- Night is the sites' too ---------- */
  var lastTheme = "";
  function theme() { if (!NATIVE) return; var o = { night: night(), pages: "auto", lang: E.lang }, k = JSON.stringify(o); if (k === lastTheme) return; lastTheme = k; call("theme", o); }

  /* ---------- what the program tells (ing_tabs.py's tab_push) ---------- */
  var rsT = 0;
  function soon() { if (rsT) return; rsT = setTimeout(function () { rsT = 0; paint(); }, 60); }
  function native(ev) {
    if (!ev || typeof ev !== "object") return;
    switch (ev.t) {
      case "tab":
        var rr = recBy(ev.id);
        if (rr) { if (!rr.t2 && (ev.progress > 0 || ev.loading === false)) rr.t2 = Date.now(); if (ev.loading === false && !rr.t3 && !ev.err) rr.t3 = Date.now(); if (ev.err) rr.err = String(ev.err).slice(0, 90); rr.low = lowered; }
        var o = byId(ev.id), was = !!(o && o.loading), tb = upsert(ev);
        if (was && !tb.loading && !tb.err && !tb.private) remember({ url: tb.url, title: tb.title });
        else if (!tb.loading && !tb.private && tb.title && data().hist[0] && data().hist[0].url === tb.url && !data().hist[0].title) remember({ url: tb.url, title: tb.title });
        if (ev.url !== undefined) saveSession(); soon(); break;
      case "new": upsert(ev); if (ev.active) { active = ev.id; VIEW = "site"; privNext = false; } saveSession(); soon(); break;
      case "close":
        var c = byId(ev.id);
        if (c && !c.internal) {
          list.splice(list.indexOf(c), 1); if (c.url && !c.private && !isEng(c)) shut.push({ url: c.url, title: c.title }); if (isEng(c)) ENGTAB = 0;
          if (active === ev.id) { var nx = byId(ev.active); if (nx && !nx.internal) { active = nx.id; VIEW = "site"; } else fallback(); }
          saveSession();
        }
        soon(); break;
      case "show": if (ev.id === 0) { if (VIEW === "site") fallback(); } else { var sh = byId(ev.id); if (sh && !sh.internal) { active = ev.id; VIEW = "site"; privNext = false; } } soon(); break;
      case "snap": if (lowered && snap && ev.id === active && typeof ev.src === "string" && /^data:image\/(jpeg|png);base64,/.test(ev.src)) snap.src = ev.src; break;
      case "icon": var ic = byId(ev.id), pic = isPic(ev.now) ? ev.now : isPic(ev.src) ? ev.src : ""; if (ic && pic) { ic.icon = pic; var hh = hostOf(ic.url || ev.url || ""); if (hh) ICONS[hh] = pic; soon(); } break;
      case "zoom": var zt = byId(ev.id); if (zt && typeof ev.z === "number") { zt.zoom = ev.z; if (ev.id === active) renderRow(); } break;
      case "download":
        if (ev.name) { var dd = DLS.filter(function (d) { return d.name === ev.name; })[0]; if (!dd) { dd = { name: String(ev.name).slice(0, 200), at: Date.now() }; DLS.push(dd); } dd.state = ev.state === "done" || ev.state === "failed" ? ev.state : "start"; if (DLS.length > 40) DLS.shift(); if (sec) renderRow(); }
        if (ev.name) say(ev.state === "done" ? T("dlDone", { name: ev.name }) + (ev.where ? " (" + ev.where + ")" : "") : ev.state === "failed" ? T("dlFail", { name: ev.name }) : T("dlStart", { name: ev.name }), ev.state === "failed" ? "warn" : ev.state === "done" ? "good" : null); break;
      case "key": if (VIS) keyCmd(ev.cmd); break;
      case "state": sync(ev); soon(); break;
    }
  }

  /* ---------- the keys, as a browser's (only while the browser is in view) ---------- */
  function keyCmd(c) {
    switch (c) {
      case "newtab": case "newwin": newTab(false); break; case "newpriv": newTab(true); break; case "close": if (cur() && VIEW !== "history") closeTab(active); break;
      case "next": cycle(1); break; case "prev": cycle(-1); break; case "reopen": reopen(); break; case "reload": nav("reload"); break;
      case "back": nav("back"); break; case "forward": nav("forward"); break; case "addr": focusAddr(); break; case "find": find(); break; case "print": printPage(); break;
      case "zoomin": case "zoomout": case "zoom0": zoom(c); break; case "history": showHistory(); break; case "clear": clearSheet(); break;
      default: var m = /^nth([1-9])$/.exec(c || ""); if (m && list.length) { var n = +m[1]; var tb = n >= 9 ? list[list.length - 1] : list[Math.min(n, list.length) - 1]; if (tb) showTab(tb.id); }
    }
  }
  D.addEventListener("keydown", function (e) {
    if (!VIS || D.querySelector(".layer .dialog")) return; var mod = e.metaKey || e.ctrlKey, k = (e.key || "").toLowerCase(), c = "";
    if (e.ctrlKey && k === "tab") c = e.shiftKey ? "prev" : "next";
    else if (mod && e.shiftKey && (k === "backspace" || k === "delete")) c = "clear";
    else if (mod && !e.altKey) {
      if (k === "t") c = e.shiftKey ? "reopen" : "newtab"; else if (k === "w" && cur() && VIEW !== "history") c = "close"; else if (k === "n" && e.shiftKey) c = "newpriv"; else if (k === "l") c = "addr";
      else if (k === "r" && VIEW === "site") c = "reload"; else if (k === "[" && VIEW === "site") c = "back"; else if (k === "]" && VIEW === "site") c = "forward"; else if (/^[1-9]$/.test(k) && list.length) c = "nth" + k;
      else if (k === "f" && VIEW === "site") c = "find"; else if (k === "p" && VIEW === "site") c = "print"; else if ((k === "y" && e.metaKey) || (k === "h" && e.ctrlKey && !e.metaKey)) c = "history";
      else if ((k === "=" || k === "+") && VIEW === "site") c = "zoomin"; else if (k === "-" && VIEW === "site") c = "zoomout"; else if (k === "0" && VIEW === "site") c = "zoom0";
    }
    else if (e.altKey && VIEW === "site" && (k === "arrowleft" || k === "arrowright")) c = k === "arrowleft" ? "back" : "forward";
    else if (k === "f5" && VIEW === "site") c = "reload";
    if (!c) return; e.preventDefault(); e.stopPropagation(); keyCmd(c);
  }, true);

  /* ---------- Clavis, the family's search engine, in a tab of its own ----------
     The desktop program carries Clavis's page beside Lakay's (checked by its size and SHA-256) and serves it at Lakay's own address
     for Clavis on this computer (127.0.0.1), so Clavis keeps its library and searches in its own store, never in Lakay's books. It
     opens only when used: words typed in the address, its round way on Home, or More. The program tells Clavis whether Lakay is in
     its Day or its Night, and in which language, and brings every link Clavis opens to a tab of Lakay's browser.
     Build 32 (her choice, 24 December 2026: "Clavis in the web zip"): the web app carries Clavis's own website copy in a folder beside
     Lakay's page (clavis/, in Lakay-Web.zip). There Clavis opens in a new tab of the browser, with no hold on Lakay's page (noopener),
     and keeps its own store in that browser, apart from the books. */
  function webClavis() { return !NATIVE && !hostable() && !phone() && !!D.querySelector('meta[name="lakay-web"]'); }
  function engOk() { return (NATIVE && !!CLAVIS && !viewerOnly()) || (!hostable() && !!phone()) || webClavis(); }
  function viewerOnly() { return false; }
  function clavisUrl(u) { if (!CLAVIS || !u) return false; try { var a = new URL(u), b = new URL(CLAVIS); return a.origin === b.origin && a.pathname === b.pathname; } catch (e) { return false; } }
  function engRoute(q) { return q ? "#/search?q=" + encodeURIComponent(String(q)) + "&m=everyday" : "#/home"; }
  /* Build 33 (her answer, 24 December 2026, "Fix the door too"): on Windows and the Mac too, words take Clavis straight past its
     welcome door to their search, with Clavis's own mark (cvwin), as in the web app since Build 32. Clavis's tab is a web view of its
     own, whose first page shows the door, and the door's key Open the search engine goes to Clavis's Home, leaving the words behind.
     With no words, Clavis opens as it opens on its own. A tab opened with no words is opened once more, with the mark, when words
     come to it; after that, words change only Clavis's route in it. */
  function engAddr(q) { return CLAVIS + (q ? "?cvwin=1" : "") + engRoute(q); }
  /* Build 32: in a new tab of the browser Clavis shows its welcome door, whose first key goes to Clavis's Home, so words handed to it
     would be lost behind it. Words therefore take Clavis straight past its door to their search, as whatever is handed to Clavis does
     (Clavis build 173, her words of 3 December 2026: "it should be wired in to go straight through"): the mark cvwin, which Clavis reads
     only to leave its door shut in that tab. Opened with no words, Clavis opens as on its own website, at its door until the person
     turns on its "Open straight to the search from now on". */
  function webEngAddr(q) { try { return new URL("clavis/index.html" + (q ? "?cvwin=1" : ""), W.location.href).href + engRoute(q); } catch (e) { return ""; } }
  function engShow(q) {
    /* Build 32: in the web app, Clavis's copy beside Lakay's page, in a new tab of the browser */
    if (webClavis()) { var wu = webEngAddr(q); if (wu) { try { W.open(wu, "_blank", "noopener"); } catch (e) { } } return; }
    /* Build 31: on iPhone, iPad and the Fire tablet, Clavis's own view over Lakay; where it cannot open (no one at the till), the web */
    if (!hostable() && phone()) { phoneClavis(q).then(function (ok) { if (ok) return; if (q) openUrl(searchUrl(q), {}); else say(T("engNot"), "warn"); }); return; }
    if (!engOk()) { if (q) openUrl(searchUrl(q), {}); else if (hostable()) hello().then(function () { if (engOk()) engShow(""); else say(T("engNot"), "warn"); }); else say(T("engNot"), "warn"); return; }
    var e = ENGTAB ? byId(ENGTAB) : null;
    if (e) { if (q) { upsert({ id: e.id, url: engAddr(q) }); call("load", e.id, engAddr(q)); } showTab(e.id); return; }
    openUrl(engAddr(q), { raw: true }).then(function (id) { if (id) { ENGTAB = id; paint(); } });
  }
  WB.engineShow = engShow;
  /* Price check's empty answer offers its words to Clavis (her answer: nothing leaves until it is pressed): the browser opens on Clavis's
     tab with them, or, where Clavis is not carried, on the search of the web */
  WB.search = function (q) {
    q = String(q || "").trim(); if (!q || !B.can("web")) return;
    ui.go("web");
    hello().then(function () { if (engOk()) engShow(q); else openUrl(searchUrl(q), {}); });
  };
  /* Build 31: on iPhone, iPad and the Fire tablet, a site Clavis opens comes here first, as a site opened from Lakay's own browser does
     (on Windows and the Mac it opens in one of Lakay's tabs): it is kept in the person's history, never a private one, under what the
     store's owner has chosen may be seen, then the app opens it over Clavis. "refused" when nobody is at the till or the person may not
     use the browser; "" when the page cannot take it, and the app then opens it itself. */
  WB.fromClavis = function (u, priv) {
    if (NATIVE || !phone()) return "";
    if (!B.user || !B.isOpen || !B.can("web")) return "refused";
    var p = !!priv; u = clean(safe(u), p); if (!u) return "refused";
    var v = viewer(); if (!v) return "";
    if (!p) remember({ url: u, title: hostOf(u) });
    try { return v(u, p) ? "opened" : ""; } catch (e) { return ""; }
  };
  /* Build 34, her answer (24 December 2026), "Count touches in views", to the question "Should reading in a site's or Clavis's
     view on the phones hold off Lakay's idle lock?". On the iPhone, the iPad and the Fire tablet the views over Lakay (a site's and
     Clavis's) cover its page, so a hand in them never reached the page, and Lakay locked itself after the minutes set in Settings
     while a person was still reading there. The apps now tell the page when a hand touches a view over it, at most once every five
     seconds, and the page counts it as use, as it counts a touch on itself (ui.touch, 10-ui.js). It only puts the lock off: it opens
     nothing, and counts nothing while the books are shut. No site can call it, for no site's view is given a way to Lakay's page;
     on Windows, on the Mac and in the web app nothing calls it. */
  WB.touched = function () { if (!B.isOpen || !E.settings) return false; ui.touch(); return true; };

  /* ---------- in view, and out of it ---------- */
  function seen() {
    var on = !!(sec && sec.isConnected && ui.current === "web" && B.isOpen);
    if (ui.current && ui.current !== "web") CAME = ui.current;
    if (on === VIS) { if (on) backTitle(); return; } VIS = on;
    /* the browser covers the window while it is open, and gives the window back to Lakay when it is left */
    D.documentElement.classList.toggle("wb-full", on);
    if (on) { try { W.scrollTo(0, 0); } catch (e) { } backTitle(); data(); layout(); hello().then(function () { paint(); viewBack(); }); paint(); }
    else { closeMenu(); closeFind(); if (NATIVE) call("show", 0); unwatch(); ground(false); }
  }
  WB.seen = seen;
  function viewBack() { if (!NATIVE) return; if (frame()) { call("show", active); return; } call("show", 0); setTimeout(function () { if (NATIVE && VIS && !frame()) call("show", 0); }, 450); }
  W.addEventListener("resize", function () { if (VIS) layout(); });
  try {
    new MutationObserver(function () {
      theme(); phoneLook(); if (D.documentElement.classList.contains("wb-clear")) reground();
      if (VIS) { if (frame()) renderTabs(); else { lastSig = ""; paint(); } }
    }).observe(D.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  } catch (e) { }
  W.addEventListener("pagehide", function () { if (NATIVE && active) call("show", 0); });
  /* Lakay locks: every tab closes (the next person at the till finds none of them), the view gives the window back, and the
     person's history waits, sealed, for their own sign in */
  function closeAll() {
    closeMenu(); closeFind();
    natives().forEach(function (tb) { if (NATIVE) call("close", tb.id, 0); });
    list = []; ENGTAB = 0; shut = []; ICONS = {}; LAST = null; EMPTY = null; HQ = ""; WHO = ""; DLS = []; fallback();
    if (NATIVE) { call("show", 0); call("who", ""); }
    /* Build 31: on iPhone, iPad and the Fire tablet the views over Lakay close too: the site's and Clavis's */
    phoneSend({ close: true });
    if (VIS) { VIS = false; D.documentElement.classList.remove("wb-full"); unwatch(); ground(false); }
    lastSig = ""; fbSig = "";
  }
  B.on("lock", closeAll);
  /* a new person at the till (the practice store changes from one to another): their own history, their own sites */
  B.on("user", function () { if (NATIVE) { closeAll(); whoKey().then(function (w) { call("who", w); }); } else { LAST = null; lastSig = ""; phoneSend({ close: true }); } });
  B.on("open", function () { LAST = null; lastSig = ""; if (NATIVE) whoKey().then(function (w) { call("who", w); }); });
  /* the store's own sites came from another device: the Home shows them at once (the room itself is not drawn again) */
  B.on("synced", function () { if (VIS) { lastSig = ""; paint(); } });
  B.on("change", function (line) { if (VIS && line && line.type === "settings.updated") { lastSig = ""; paint(); } });
  W.AppTabs = { native: native };

  /* ---------- for About and for the tests ---------- */
  WB.lines = browserLines;
  WB.api = {
    open: function (u) { ui.go("web"); return openUrl(u, {}); }, list: function () { return list.slice(); }, active: function () { return active; }, view: function () { return VIEW; },
    native: function () { return NATIVE; }, features: function () { return FEAT; }, data: function () { return data(); }, asAddress: asAddress, searchUrl: searchUrl, go: goTo, home: home, newTab: newTab,
    history: showHistory, clearSheet: clearSheet, full: function () { return D.documentElement.classList.contains("wb-full"); }, toApp: toApp, cameFrom: function () { return CAME; },
    siteRect: function () { return LASTRECT; }, lowered: function () { return lowered; }, solids: function () { return frame() ? solids() : null; }, covers: function () { return covers().length; },
    layoutSent: function () { return lastSent; }, show: showTab, close: closeTab, clean: function (u) { return clean(u, true); }, reopenLast: reopenLast, last: function () { return lastLeft(); },
    read: { list: function () { return data().read.slice(); }, toggle: readToggle, has: isRead }, fav: { toggle: favToggle, has: isFav }, store: { list: storeSites, toggle: storeToggle },
    engineShow: engShow, engineOk: engOk, engineTab: function () { return ENGTAB; }, clavis: function () { return CLAVIS; }, hostable: hostable, channel: channel, native_: native,
    downloads: function () { return DLS.slice(); }, see: see, whose: function (id) { if (id !== undefined) { WHO = id || ""; if (VIEW === "history") drawHist(); } return WHO; },
    rebuild: function () { closeMenu(); sec = null; lastSig = ""; fbSig = ""; if (ui.current === "web") ui.go("web", true); } };
})();
