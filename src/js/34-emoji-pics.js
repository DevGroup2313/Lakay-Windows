/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 37: the rail's keys on Windows 10 (the parity list's item C3, at the owner's word of 24 December 2026, "Port recommended
   items"), as Ingenium's side keys are (modules/r182.js, Ingenium 6.7.1) and Clavis's (build 112, src/emoji_pics.js).
   Her words, for Clavis (26 November 2026): "The side button emojis have a very dark and harsh black outline around them on one of my
   HP laptops that still runs on Windows 10"; and for Ingenium (25 October 2026): "I want the emoji buttons to look the same way they
   look on Windows 11."
   Windows 10 draws its emoji with heavy black outlines; Windows 11 draws Microsoft's Fluent emoji, without them. On Windows 10 (and
   older), and only there, the rail's keys show Microsoft's own flat Fluent drawings of the same emoji: the notes, a new sale, Price
   check, and the lamp's Sun and Moon (src/emoji, MIT License, put in the page by build.py), so they look as they do on Windows 11. A
   Mac, an iPhone, an iPad and a tablet keep their own. Which Windows it is comes from the browser's own report, as in Clavis
   (navigator.userAgentData, platformVersion: Windows 11 reports 13 and above). Each key keeps its name for screen readers; the
   picture says nothing. ?emoji=pics in the address shows the pictures anywhere, to check them. */
"use strict";
(function () {
  var U = E.util, PIC = "/*@@EMOJI@@*/";
  var P = E.emojiPics = { on: false };
  function norm(s) { return String(s || "").replace(/\uFE0F/g, "").trim(); }
  P.has = function (glyph) { return !!(PIC && PIC[norm(glyph)]); };
  /* a key's glyph becomes its picture: a span holding the emoji alone is given Microsoft's drawing of it in its place */
  P.dress = function (span) {
    if (!P.on || !span || span.children.length) return span;
    var g = norm(span.textContent), src = PIC && PIC[g]; if (!src) return span;
    var im = new Image(); im.alt = ""; im.className = "lk-emo"; im.draggable = false; im.decoding = "sync"; im.src = src;
    span.setAttribute("data-emoji", g); U.clear(span); span.appendChild(im);
    return span;
  };
  function windowsBefore11() {
    try { if (/[?&]emoji=pics\b/.test(location.search)) return Promise.resolve(true); } catch (e) { }
    var ua = navigator.userAgent || "";
    if (!/Windows NT/.test(ua)) return Promise.resolve(false);
    if (!/Windows NT 10\.0/.test(ua)) return Promise.resolve(true);
    var d = navigator.userAgentData;
    if (!d || d.platform !== "Windows" || typeof d.getHighEntropyValues !== "function") return Promise.resolve(false);
    return d.getHighEntropyValues(["platformVersion"]).then(function (hv) {
      var major = parseInt(String(hv && hv.platformVersion || "").split(".")[0], 10);
      return isFinite(major) && major < 13;
    }, function () { return false; });
  }
  P._ = { windowsBefore11: windowsBefore11 };
  /* once the answer is known, the rail is drawn again with the pictures */
  P.ready = windowsBefore11().then(function (yes) {
    if (!yes) return false;
    P.on = true;
    document.documentElement.classList.add("lk-emoji-pics");
    if (E.rail && E.rail.refresh) E.rail.refresh();
    return true;
  }).catch(function () { return false; });
})();
