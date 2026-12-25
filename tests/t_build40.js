/* LAKAY | Build 40 test: the owner's answer of 25 December 2026, "All of D2 to D7", to the parity list's whole features.
   1. D6, the reminders' snooze and the desktop alerts, as Clavis's bell has them (Clavis's src/side.js): a reminder that waits by
      tonight has Snooze 3 days and Snooze 1 week, which move it from its own time or from now, whichever is later, so that it rings
      again; one done, or set for a later day, has none. Desktop alerts, off at first, are offered only where the device can give
      them, each in its own way: the browser's own notice in the web app (asked for once, and a refusal said plainly), Lakay's program
      on Windows (a notice at the corner of the screen and the taskbar's key lit) and on the Mac (the number on Lakay's icon in the
      Dock, kept in step, taken away when the books lock, and one hop when a reminder comes due), none on the phones' apps. Each
      notice says only how many reminders wait, never what one says. Once each time the books open, a summary if reminders wait;
      and when a reminder comes due while Lakay is not in front, "A reminder is due."
   and: the new words in English, French and Kreyòl, with no dashes; no green by Day or by Night; no page error.
   Run: node tests/t_build40.js [url]   (default: the built page, app/Lakay.html, opened from disk) */
"use strict";
const fs = require("fs"), path = require("path");
const { chromium } = require("./_agreed");  /* each browser has agreed to the terms (Build 26) */
const ROOT = path.resolve(__dirname, "..");
const PAGE = process.argv[2] || "file://" + path.resolve(ROOT, "app", "Lakay.html");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let passed = 0, failed = 0;
function ok(c, m) { if (c) { passed++; console.log("  ok  " + m); } else { failed++; console.log("  NOT " + m); } }
const wait = (p, ms) => p.waitForTimeout(ms);
/* green, as Lakay's rule forbids it: a colour whose green stands clearly above its red and its blue */
function greenIn(css) { return (css.match(/rgba?\([^)]*\)/g) || []).some(c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return g > r + 24 && g > b + 24; }); }
const looks = (p, sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => { const s = getComputedStyle(e); return s.color + s.backgroundColor + s.backgroundImage + s.boxShadow + s.borderColor; }).join(" "), sel);
const theme = (p, m) => p.evaluate(m => { E.util.prefSet("theme", m); E.ui.applyLook(); }, m);
const SECRET = ["Pay the rice supplier", "Call Nadège about the order", "Count the till", "Order more cups"];

/* the stand-ins: the browser's own notices (permission as asked), and the program's route on Windows or on the Mac */
const STANDINS = `
window.__notices = []; window.__posted = []; window.__asked = 0;
window.__standin = function (kind, answer) {
  if (kind === "web") {
    function N(title, o) { window.__notices.push({ title: title, body: (o && o.body) || "", tag: (o && o.tag) || "" }); }
    N.permission = "default";
    N.requestPermission = function () { window.__asked++; N.permission = answer || "granted"; return Promise.resolve(N.permission); };
    window.Notification = N;
  } else if (kind === "none") {
    try { delete window.Notification; } catch (e) { } window.Notification = undefined;
  } else {
    window.__lakayDesk = true;
    var send = function (fnName, msg) { var m = typeof msg === "string" ? JSON.parse(msg) : msg; window.__posted.push(m); };
    if (kind === "win") window.chrome = { webview: { postMessage: function (a) { send("lakay.web", a[1]); } } };
    else window.webkit = { messageHandlers: { jsBridge: { postMessage: function (s) { var o = JSON.parse(s); send(o.funcName, o.params); } } } };
  }
};`;

async function open(browser, kind, answer) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript({ content: STANDINS });
  const p = await ctx.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
  await p.evaluate(([k, a]) => window.__standin(k, a), [kind, answer || "granted"]);
  await p.evaluate(() => { E.util.prefSet("theme", "day"); E.util.prefSet("tips", "0"); E.util.prefSet("calm", "0"); E.util.prefSet("deskAlerts", "0"); E.setLang("en"); });
  await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true)));
  await p.waitForSelector(".shell", { timeout: 90000 });
  await p.evaluate(() => E.ui.go("home")); await wait(p, 400);
  return { ctx, p, errors };
}
/* four invented reminders: one late, one later today, one tomorrow, one done */
async function seed(p) {
  return p.evaluate(texts => {
    const now = Date.now(), end = new Date(); end.setHours(23, 59, 59, 999);
    const later = Math.min(now + 20 * 60e3, end.getTime() - 60e3) > now ? Math.min(now + 20 * 60e3, end.getTime() - 60e3) : now - 60e3;
    const p = E.books.pad();
    p.reminders = [
      { id: "r1", text: texts[0], at: new Date(now - 2 * 3600e3).toISOString(), done: false, rung: true },
      { id: "r2", text: texts[1], at: new Date(later).toISOString(), done: false, rung: false },
      { id: "r3", text: texts[2], at: new Date(now + 30 * 3600e3).toISOString(), done: false, rung: false },
      { id: "r4", text: texts[3], at: new Date(now - 3 * 3600e3).toISOString(), done: true, rung: true }];
    return E.books.savePad(p, "test").then(() => ({ r1: p.reminders[0].at, r2: p.reminders[1].at, now }));
  }, SECRET);
}
const rem = (p, id) => p.evaluate(id => E.books.pad().reminders.find(r => r.id === id), id);

(async () => {
  const browser = await chromium.launch();

  /* ---------- 0. the words ---------- */
  console.log("0. The new words");
  {
    const { ctx, p, errors } = await open(browser, "none");
    const KEYS = ["rem.snooze3", "rem.snooze7", "rem.snoozed", "desk.h", "desk.b", "desk.mac", "desk.win", "desk.web", "desk.refused", "desk.due", "desk.wait1", "desk.waitN"];
    const W = await p.evaluate(K => { const o = {}; for (const l of ["en", "fr", "ht"]) { E.setLang(l); o[l] = K.map(k => E.t(k, { t: "x", n: 3 })); } E.setLang("en"); return o; }, KEYS);
    for (const l of ["en", "fr", "ht"]) {
      ok(W[l].every((w, i) => w && w !== KEYS[i]), l + ": every new word is there (" + KEYS.length + ")");
      ok(W[l].every(w => !/[\u2013\u2014]/.test(w) && !/\s-\s/.test(w)), l + ": no dashes in the new words");
    }
    ok(new Set(KEYS.map((k, i) => W.fr[i])).size === KEYS.length && W.fr[0] !== W.en[0] && W.ht[0] !== W.en[0], "French and Kreyòl are their own words, not the English");
    ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
    await ctx.close();
  }

  /* ---------- 1. the snooze ---------- */
  console.log("1. Snooze 3 days and Snooze 1 week");
  {
    const { ctx, p, errors } = await open(browser, "none");
    const at = await seed(p);
    await p.evaluate(() => E.ui.alertsPanel()); await wait(p, 500);
    const rows = await p.evaluate(() => [...document.querySelectorAll("#alertsReminders .rp-list li")].map(li => ({ text: (li.querySelector(".rp-text span") || {}).textContent || "",
      keys: [...li.querySelectorAll(".rp-snz")].map(b => b.textContent) })));
    const of = t => rows.find(r => r.text === t) || { keys: [] };
    ok(of(SECRET[0]).keys.join("|") === "Snooze 3 days|Snooze 1 week", "a late reminder has Snooze 3 days and Snooze 1 week");
    ok(of(SECRET[1]).keys.length === 2, "a reminder later today, counted by the Alerts key's dot, has them too");
    ok(of(SECRET[2]).keys.length === 0, "a reminder for a later day has none");
    ok(of(SECRET[3]).keys.length === 0, "a done reminder has none");
    /* Snooze 3 days on the late one: from now, as it is already past */
    const t0 = Date.now();
    await p.evaluate(t => { const li = [...document.querySelectorAll("#alertsReminders .rp-list li")].find(l => (l.querySelector(".rp-text span") || {}).textContent === t); li.querySelector('.rp-snz[data-days="3"]').click(); }, SECRET[0]);
    await wait(p, 600);
    const r1 = await rem(p, "r1"), t1 = Date.now();
    const d1 = Date.parse(r1.at) - 3 * 864e5;
    ok(d1 >= t0 - 1000 && d1 <= t1 + 1000, "Snooze 3 days moves a late reminder to three days from now");
    ok(r1.rung === false && r1.done === false, "it will ring again then, and it is not marked done");
    const toast = await p.evaluate(() => [...document.querySelectorAll("#toasts *")].map(n => n.textContent).join(" "));
    ok(/Reminder moved:/.test(toast), "a toast says where it went (" + toast.replace(/\s+/g, " ").slice(0, 80) + ")");
    const keys1 = await p.evaluate(t => { const li = [...document.querySelectorAll("#alertsReminders .rp-list li")].find(l => (l.querySelector(".rp-text span") || {}).textContent === t); return li ? li.querySelectorAll(".rp-snz").length : -1; }, SECRET[0]);
    ok(keys1 === 0, "the panel is drawn again, and the snoozed reminder, now on a later day, has no snooze keys");
    /* Snooze 1 week on the one later today: from its own time */
    const before = Date.parse((await rem(p, "r2")).at);
    await p.evaluate(t => { const li = [...document.querySelectorAll("#alertsReminders .rp-list li")].find(l => (l.querySelector(".rp-text span") || {}).textContent === t); li.querySelector('.rp-snz[data-days="7"]').click(); }, SECRET[1]);
    await wait(p, 600);
    const r2 = await rem(p, "r2");
    ok(before > Date.now() ? Date.parse(r2.at) - before === 7 * 864e5 : Math.abs(Date.parse(r2.at) - Date.now() - 7 * 864e5) < 5000, "Snooze 1 week moves a reminder still to come a week from its own time");
    ok(await p.evaluate(() => E.rail.dueCount()) === 0, "with both put off, the Alerts key's count of reminders waits for none");
    ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
    await ctx.close();
  }

  /* ---------- 2. desktop alerts: where none can be given, none is offered ---------- */
  console.log("2. Desktop alerts: offered only where the device can give them");
  {
    const { ctx, p, errors } = await open(browser, "none");
    await seed(p); await p.evaluate(() => E.ui.alertsPanel()); await wait(p, 500);
    ok(await p.evaluate(() => !document.getElementById("deskAlerts") && E.deskAlerts.way() === ""), "a device with no notices (as the phones' apps): no Desktop alerts row");
    await p.keyboard.press("Escape"); await wait(p, 200);
    ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
    await ctx.close();
  }
  {
    /* the phones' apps, by their own views over Lakay, there from the start as the iPhone's and the Fire tablet's are */
    for (const [label, init] of [["the iPhone and iPad app", "window.webkit = { messageHandlers: { lakayViews: { postMessage: function () { } } } }; window.Notification = function () { };"],
                                 ["the Fire tablet's app", "window.LakayShell = { closeViews: function () { }, look: function () { }, hasClavis: function () { return false; } }; window.Notification = function () { };"]]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addInitScript({ content: init });
      const p = await ctx.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message));
      await p.goto(PAGE); await p.waitForSelector("#introEnter", { timeout: 20000 });
      await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(true))); await p.waitForSelector(".shell", { timeout: 90000 });
      await seed(p); await p.evaluate(() => E.ui.alertsPanel()); await wait(p, 400);
      ok(await p.evaluate(() => E.deskAlerts.way() === "" && !document.getElementById("deskAlerts")), "inside " + label + ", even with a Notification of its own: not offered");
      ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
      await ctx.close();
    }
  }

  /* ---------- 3. the web app: the browser's own notice ---------- */
  console.log("3. The web app: the browser's own notice, asked for once");
  {
    const { ctx, p, errors } = await open(browser, "web", "granted");
    await seed(p);
    await p.evaluate(() => E.ui.alertsPanel()); await wait(p, 500);
    const row = await p.evaluate(() => { const r = document.getElementById("deskAlerts"); return r ? { text: r.textContent, on: (r.querySelector('[aria-checked="true"]') || {}).textContent } : null; });
    ok(row && /Desktop alerts/.test(row.text) && /Your browser shows the notice/.test(row.text), "the row says what it does, and how this device gives it");
    ok(row && row.on === "Off", "off at first");
    ok(await p.evaluate(() => E.deskAlerts.summary() === false && window.__notices.length === 0), "while off, nothing is shown");
    await p.evaluate(() => [...document.querySelectorAll("#deskAlerts .seg button")].find(b => b.textContent === "On").click()); await wait(p, 500);
    ok(await p.evaluate(() => window.__asked === 1 && E.util.prefGet("deskAlerts", "0") === "1"), "turned on, the browser is asked once, and the choice is kept on this device");
    ok(await p.evaluate(() => E.deskAlerts.summary() === true), "the summary is given");
    const n = await p.evaluate(() => window.__notices.slice());
    ok(n.length === 1 && n[0].title === "Lakay" && n[0].body === "2 reminders wait.", "the notice: Lakay, \"2 reminders wait.\" (" + JSON.stringify(n[0] || {}) + ")");
    ok(n.every(x => SECRET.every(s => (x.title + x.body).indexOf(s) < 0)), "it says nothing a reminder says");
    /* a reminder comes due: with Lakay in front, Lakay's own ring says it; behind other windows, the notice */
    await p.evaluate(() => { window.__notices.length = 0; document.hasFocus = () => true; });
    ok(await p.evaluate(() => E.deskAlerts.due() === false && window.__notices.length === 0), "a reminder comes due with Lakay in front: no notice (Lakay's own ring and toast say it)");
    await p.evaluate(() => { document.hasFocus = () => false; });
    ok(await p.evaluate(() => E.deskAlerts.due() === true && window.__notices.length === 1 && window.__notices[0].body === "A reminder is due."), "behind other windows: \"A reminder is due.\"");
    /* the ring itself: a reminder due a moment ago rings within the half minute, and the notice comes with it */
    await p.evaluate(() => { window.__notices.length = 0; const q = E.books.pad(); q.reminders.push({ id: "r5", text: "Lock the back door", at: new Date(Date.now() - 1000).toISOString(), done: false, rung: false }); return E.books.savePad(q, "test"); });
    /* (the summary of the books' opening, six seconds after it, may come first: the ring's own notice is the one looked for) */
    await p.waitForFunction(() => window.__notices.some(n => n.body === "A reminder is due."), null, { timeout: 25000 }).catch(() => { });
    await wait(p, 800);   /* the ring's own save of its "rung" mark */
    const rang = await p.evaluate(() => ({ n: window.__notices.filter(n => n.body === "A reminder is due."), all: window.__notices.slice(), rung: E.books.pad().reminders.find(r => r.id === "r5").rung }));
    if (!(rang.rung === true && rang.n.length === 1)) console.log("      (the ring: " + JSON.stringify(rang) + ")");
    ok(rang.rung === true && rang.n.length === 1 && rang.all.every(n => SECRET.concat(["Lock the back door"]).every(s => (n.title + n.body).indexOf(s) < 0)), "when a reminder rings with Lakay behind, the notice comes, without its words");
    /* off again: nothing more */
    await p.keyboard.press("Escape"); await wait(p, 200);
    await p.evaluate(() => E.ui.alertsPanel()); await wait(p, 400);
    await p.evaluate(() => [...document.querySelectorAll("#deskAlerts .seg button")].find(b => b.textContent === "Off").click()); await wait(p, 300);
    ok(await p.evaluate(() => { window.__notices.length = 0; return E.deskAlerts.due() === false && E.deskAlerts.summary() === false && window.__notices.length === 0; }), "turned off: nothing is shown");
    ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
    await ctx.close();
  }
  {
    const { ctx, p, errors } = await open(browser, "web", "denied");
    await seed(p);
    await p.evaluate(() => E.ui.alertsPanel()); await wait(p, 400);
    await p.evaluate(() => [...document.querySelectorAll("#deskAlerts .seg button")].find(b => b.textContent === "On").click()); await wait(p, 500);
    const r = await p.evaluate(() => ({ pref: E.util.prefGet("deskAlerts", "0"), text: document.getElementById("deskAlerts").textContent, on: (document.querySelector('#deskAlerts [aria-checked="true"]') || {}).textContent }));
    ok(r.pref === "0" && r.on === "Off" && /Your browser said no/.test(r.text), "the browser refused: the alerts stay off, and the row says how to allow them");
    ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
    await ctx.close();
  }

  /* ---------- 4. Lakay's program on Windows ---------- */
  console.log("4. Windows: Lakay's notice and the taskbar's key, through the program");
  {
    const { ctx, p, errors } = await open(browser, "win");
    await seed(p);
    ok(await p.evaluate(() => E.deskAlerts.way() === "win"), "Lakay's program on Windows is found by its own route");
    await p.evaluate(() => E.ui.alertsPanel()); await wait(p, 400);
    ok(await p.evaluate(() => /a notice from Lakay at the corner of the screen/.test(document.getElementById("deskAlerts").textContent)), "the row says how Windows gives it");
    await p.evaluate(() => { window.__posted.length = 0; [...document.querySelectorAll("#deskAlerts .seg button")].find(b => b.textContent === "On").click(); }); await wait(p, 300);
    ok(await p.evaluate(() => E.util.prefGet("deskAlerts", "0") === "1"), "turned on, with nothing to ask");
    await p.evaluate(() => { window.__posted.length = 0; E.deskAlerts.summary(); }); await wait(p, 200);
    let m = await p.evaluate(() => window.__posted.slice());
    ok(m.length === 1 && m[0].fn === "alert" && JSON.stringify(m[0].args[0]) === JSON.stringify({ n: 0, due: false, say: true, title: "Lakay", body: "2 reminders wait." }), "the summary goes to the program: " + JSON.stringify(m[0] && m[0].args));
    await p.evaluate(() => { window.__posted.length = 0; document.hasFocus = () => false; E.deskAlerts.due(); }); await wait(p, 200);
    m = await p.evaluate(() => window.__posted.slice());
    ok(m.length === 1 && m[0].args[0].due === true && m[0].args[0].say === true && m[0].args[0].body === "A reminder is due.", "a reminder comes due behind other windows: the notice, and the key lit (due)");
    await p.evaluate(() => { window.__posted.length = 0; document.hasFocus = () => true; E.deskAlerts.due(); }); await wait(p, 200);
    m = await p.evaluate(() => window.__posted.slice());
    ok(m.length === 1 && m[0].args[0].say === false && m[0].args[0].body === "", "with Lakay in front: no notice (the program lights nothing for a window in front)");
    await p.evaluate(() => { window.__posted.length = 0; E.rail.badges(); }); await wait(p, 200);
    ok(await p.evaluate(() => window.__posted.length === 0), "Windows has no number on its key: nothing is sent as the count changes");
    ok((await p.evaluate(() => window.__posted.slice())).concat(m).every(x => SECRET.every(s => JSON.stringify(x).indexOf(s) < 0)), "nothing sent says what a reminder says");
    ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
    await ctx.close();
  }

  /* ---------- 5. Lakay's program on the Mac ---------- */
  console.log("5. The Mac: the number on Lakay's icon in the Dock, and one hop");
  {
    const { ctx, p, errors } = await open(browser, "mac");
    await seed(p);
    ok(await p.evaluate(() => E.deskAlerts.way() === "mac"), "Lakay's program on the Mac is found by its own route");
    await p.evaluate(() => { window.__posted.length = 0; E.rail.badges(); }); await wait(p, 200);
    ok(await p.evaluate(() => window.__posted.every(m => m.args[0].n === 0)), "while the alerts are off, no number is put on the icon");
    await p.evaluate(() => E.ui.alertsPanel()); await wait(p, 400);
    ok(await p.evaluate(() => /the number shows on Lakay's icon in the Dock/.test(document.getElementById("deskAlerts").textContent)), "the row says how the Mac gives it");
    await p.evaluate(() => { window.__posted.length = 0; [...document.querySelectorAll("#deskAlerts .seg button")].find(b => b.textContent === "On").click(); }); await wait(p, 300);
    let m = await p.evaluate(() => window.__posted.slice());
    ok(m.length >= 1 && m[m.length - 1].args[0].n === 2 && m[m.length - 1].args[0].say === false, "turned on: the icon shows 2, the reminders that wait by tonight");
    await p.evaluate(() => { window.__posted.length = 0; E.rail.badges(); E.rail.badges(); }); await wait(p, 200);
    ok(await p.evaluate(() => window.__posted.length === 0), "the same count is not sent again");
    await p.evaluate(() => { window.__posted.length = 0; document.hasFocus = () => false; E.deskAlerts.due(); }); await wait(p, 200);
    m = await p.evaluate(() => window.__posted.slice());
    ok(m.length === 1 && m[0].args[0].due === true && m[0].args[0].n === 2 && m[0].args[0].say === false && m[0].args[0].body === "", "a reminder comes due: the count and one hop, with no words at all");
    /* snooze one: the count follows */
    await p.evaluate(() => { window.__posted.length = 0; const li = [...document.querySelectorAll("#alertsReminders .rp-list li")].find(l => l.querySelector(".rp-snz")); li.querySelector('.rp-snz[data-days="3"]').click(); });
    await wait(p, 700);
    m = await p.evaluate(() => window.__posted.slice());
    ok(m.length >= 1 && m[m.length - 1].args[0].n === 1, "a reminder put off: the icon shows 1");
    /* the books lock: the number goes */
    await p.evaluate(() => { window.__posted.length = 0; E.books.lock("hand"); }); await wait(p, 400);
    m = await p.evaluate(() => window.__posted.slice());
    ok(m.length === 1 && m[0].args[0].n === 0, "the books lock: the number is taken from the icon");
    ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
    await ctx.close();
  }
  {
    /* once each time the books open, the summary, after a few seconds */
    const { ctx, p, errors } = await open(browser, "win");
    await seed(p);
    await p.evaluate(() => E.util.prefSet("deskAlerts", "1"));
    await p.evaluate(() => { window.__posted.length = 0; E.books.lock("hand"); });
    await p.waitForSelector("#introEnter, .door", { timeout: 20000 }).catch(() => { });
    await p.evaluate(() => E.books.openPractice().then(() => E.app.opened(false)));
    await p.waitForSelector(".shell", { timeout: 90000 });
    await p.waitForFunction(() => window.__posted.some(m => m.args[0].say), null, { timeout: 12000 }).catch(() => { });
    const m = await p.evaluate(() => window.__posted.filter(x => x.args[0].say));
    ok(m.length === 1 && /reminders? waits?\.$/.test(m[0].args[0].body), "the books open again: one summary, a few seconds later (" + (m[0] ? m[0].args[0].body : "none") + ")");
    ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
    await ctx.close();
  }

  /* ---------- 6. the looks ---------- */
  console.log("6. Day and Night");
  {
    const { ctx, p, errors } = await open(browser, "web", "granted");
    await seed(p);
    await p.evaluate(() => E.ui.alertsPanel()); await wait(p, 500);
    const SEL = "#alertsReminders .rp-snz, #deskAlerts, #deskAlerts *";
    const day = await looks(p, SEL);
    ok(!greenIn(day), "by Day, the snooze keys and the row carry no green");
    await theme(p, "night"); await wait(p, 400);
    const night = await looks(p, SEL);
    ok(!greenIn(night), "by Night, none either");
    ok(day !== night, "the keys and the row turn with the night");
    const dims = await p.evaluate(() => { const r = document.getElementById("deskAlerts").getBoundingClientRect(), b = document.querySelector(".alerts-body").getBoundingClientRect(); return { w: r.width, inside: r.left >= b.left - 1 && r.right <= b.right + 1 }; });
    ok(dims.inside && dims.w > 200, "the row lies inside the panel");
    ok(errors.length === 0, "no page error" + (errors.length ? ": " + errors[0] : ""));
    await ctx.close();
  }
  ok(read("src/js/36-desk-alerts.js").indexOf("innerHTML") < 0 && /"alert": op_alert/.test(read("desktop/lakay_web.py")), "the page's half builds no markup from text; the program's route takes the call");

  await browser.close();
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
