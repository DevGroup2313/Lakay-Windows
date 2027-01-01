/* EMPORIUM | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Starting up (Lakay): the door first; the rooms once the books are open; the door again whenever they lock. */
"use strict";
(function () {
  var U = E.util, h = U.h, t = E.t, B = E.books, ui = E.ui;
  E.app = {
    opened: function (fresh) {
      ui.openedAt = new Date();
      if (E.sound) E.sound.play("welcome");
      ui.applyLook(); ui.shell();
      var st = B.state();
      if (fresh && B.mode !== "practice") ui.toast(t("app.welcome"), "good");
      if (st && (st.headProblem || (st.unreadable && st.unreadable.length))) ui.toast(t("app.checkBooks"), "bad");
    }
  };
  B.on("lock", function (why) {
    Array.prototype.forEach.call(document.querySelectorAll(".layer"), function (n) { n.remove(); });
    U.clear(document.getElementById("print"));
    U.clear(document.getElementById("toasts"));                 // nothing said while open stays on the screen once locked
    if (why === "restore" || why === "join") return;
    E.door.show(why);
  });
  window.addEventListener("hashchange", function () { if (B.isOpen) { var r = location.hash.replace("#", ""); if (r && r !== ui.current && ui.rooms[r]) ui.go(r); } });
  function fatal(e, key) {
    var app = document.getElementById("app"); U.clear(app);
    app.appendChild(h("div.intro-door", null, h("div.intro-card", null, [h("div.intro-seal", null, ui.seal(96)), h("div.intro-word", null, "Lakay"), h("p.intro-lede#fatalWhy", null, t(key || "app.noDb")), h("p.intro-credit", null, String(e && e.message || e))])));
  }
  function start() {
    E.setLang(E.code()); ui.applyLook();
    /* a website without https: browsers keep their sealing (Web Crypto) for secure addresses only (Build 15) */
    if (window.isSecureContext === false) { fatal(new Error(location.protocol + "//" + location.host), "app.needHttps"); return; }
    if (!window.indexedDB || !window.crypto || !crypto.subtle) { fatal(new Error(!window.indexedDB ? "IndexedDB" : "Web Crypto")); return; }
    E.door.show().catch(fatal);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  /* The web app (Build 14): on a website, a service worker keeps the page, so that Lakay opens with no connection
     (web/sw.js). Only the web app's page names it (meta lakay-web), and only a secure site may register it. */
  if (document.querySelector('meta[name="lakay-web"]') && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function (e) { console.warn("Lakay: the page could not be kept for use with no connection", e); }); });
  }
})();
