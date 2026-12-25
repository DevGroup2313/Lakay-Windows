/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 40: the reminders' desktop alerts. The owner's answer (25 December 2026), "All of D2 to D7", brings item D6 of the parity
   list: Clavis's bell (Clavis's src/side.js), whose reminders each have their snooze (20-rail.js, the Alerts panel) and whose "Desktop
   alerts give one summary while the app is open". Off until the person turns them on, in the Alerts panel, on this device. Then:
     - once each time the books are opened, if reminders wait by tonight: "One reminder waits." or "3 reminders wait.";
     - when a reminder comes due while Lakay is not the window in front: "A reminder is due." (in front, Lakay's own ring and its
       toast already say so).
   Never what a reminder says: the computer's notice shows only a count and these fixed words, so it tells nothing of a person's
   own reminders to whoever stands at the counter. The ways, by device:
     - Lakay's program on the Mac: the number on Lakay's icon in the Dock, kept in step with the reminders while the books are open
       and taken away when they lock, and one hop of the icon when a reminder comes due (desktop/lakay_web.py, op_alert). Apple's web
       view has no notices of its own, which is why Clavis's way cannot be used there;
     - Lakay's program on Windows: a notice from Lakay at the corner of the screen, and Lakay's key on the taskbar lit until Lakay is
       in front (the same op_alert);
     - the web app in a browser: the browser's own notice, which the browser asks the person to allow once;
     - the iPhone, iPad and Fire apps: not offered (a phone's app runs only while it is in front, where Lakay's own ring is heard). */
"use strict";
(function () {
  var U = E.util, h = U.h, t = E.t, B = E.books, ui = E.ui, W = window;
  var DA = E.deskAlerts = {}, shownN = -1, refused = false;
  function on() { return U.prefGet("deskAlerts", "0") === "1"; }
  /* the way this device gives the alert: "mac" or "win" (Lakay's program), "web" (a browser's own notices), or "" (not offered) */
  DA.way = function () {
    var web = E.web || {};
    try { if (web.hostable && web.hostable()) return web.channel() === "mac" ? "mac" : "win"; } catch (e) { }
    try { if (web.inShell && web.inShell()) return ""; } catch (e) { }
    try { if (typeof W.Notification === "function" && W.isSecureContext !== false) return "web"; } catch (e) { }
    return "";
  };
  function count() { return E.rail && E.rail.dueCount && B.isOpen ? E.rail.dueCount() : 0; }
  function front() { try { return !document.hidden && document.hasFocus(); } catch (e) { return true; } }
  function words(due, n) { return due ? t("desk.due") : n === 1 ? t("desk.wait1") : t("desk.waitN", { n: n }); }
  /* one alert: due (a reminder has just come due) or the summary of what waits */
  function tell(due) {
    var w = DA.way(), n = count(); if (!w || !on() || !B.isOpen) return false;
    if (!due && !n) return false;
    var say = due ? !front() : true;
    if (w === "web") {
      if (!say) return false;
      try { if (W.Notification.permission !== "granted") return false; new W.Notification("Lakay", { body: words(due, n), tag: "lakay-reminders" }); return true; } catch (e) { return false; }
    }
    shownN = n;
    E.web.call("alert", { n: w === "mac" ? n : 0, due: !!due, say: say && w === "win", title: "Lakay", body: say && w === "win" ? words(due, n) : "" });
    return true;
  }
  DA.due = function () { return tell(true); };
  DA.summary = function () { return tell(false); };
  /* the Mac's number on the Dock icon, kept in step with the reminders; none once the books lock or the alerts are turned off */
  DA.count = function (n) {
    if (DA.way() !== "mac") return;
    var v = on() && B.isOpen ? Math.max(0, n | 0) : 0;
    if (v === shownN) return; shownN = v;
    E.web.call("alert", { n: v, due: false, say: false, title: "Lakay", body: "" });
  };
  B.on("lock", function () { DA.count(0); });
  /* once each time the books are opened: the summary, after a few seconds, as Clavis gives its own */
  B.on("open", function () { shownN = -1; setTimeout(function () { if (B.isOpen) { DA.summary(); DA.count(count()); } }, 6000); });

  function turn(v, again) {
    var w = DA.way(); refused = false;
    if (!v) { U.prefSet("deskAlerts", "0"); DA.count(0); again(); return; }
    if (w !== "web") { U.prefSet("deskAlerts", "1"); DA.count(count()); again(); return; }
    var ask = null;
    try { ask = W.Notification.permission === "granted" ? Promise.resolve("granted") : Promise.resolve(W.Notification.requestPermission()); } catch (e) { ask = Promise.resolve("denied"); }
    ask.then(function (p) {
      if (p === "granted") U.prefSet("deskAlerts", "1"); else { U.prefSet("deskAlerts", "0"); refused = true; }
      again();
    }, function () { U.prefSet("deskAlerts", "0"); refused = true; again(); });
  }
  /* the row at the foot of the reminders, in the Alerts panel; none where the device has no way to give them */
  DA.row = function (again) {
    var w = DA.way(); if (!w) return null;
    var lit = on() && !(w === "web" && !(W.Notification && W.Notification.permission === "granted"));
    return h("div.desk-row#deskAlerts", null, [
      h("div.desk-text", null, [h("b", null, t("desk.h")), h("p", null, t("desk.b")), h("p.desk-how", null, t({ mac: "desk.mac", win: "desk.win", web: "desk.web" }[w])),
        refused ? h("p.desk-no", { role: "status" }, t("desk.refused")) : null]),
      ui.seg([["1", t("on")], ["0", t("off")]], lit ? "1" : "0", function (v) { turn(v === "1", again); }, t("desk.h"))]);
  };
})();
