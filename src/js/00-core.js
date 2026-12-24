/* EMPORIUM | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   The core: drawing the screen safely, money in whole cents, dates by the store's own calendar. */
"use strict";

var E = window.Emporium = window.Emporium || {};
E.BUILD = { number: "/*@@BUILD@@*/", date: "/*@@DATE@@*/" };

/* ---------- drawing: every piece of text goes in as text, never as markup ---------- */
function $(sel, root) { return (root || document).querySelector(sel); }
function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

/* h("button.key.primary", {type: "button", onclick: fn, "aria-label": "Open"}, "Open")
   Children may be strings (drawn as text), nodes, arrays, or null (skipped). No HTML string is ever parsed. */
function h(tag, attrs, children) {
  var m = /^([a-z0-9]+)((?:[.#][A-Za-z0-9_-]+)*)$/.exec(tag);
  if (!m) throw new Error("bad tag " + tag);
  var node = document.createElement(m[1]);
  (m[2].match(/[.#][A-Za-z0-9_-]+/g) || []).forEach(function (p) {
    if (p[0] === ".") node.classList.add(p.slice(1)); else node.id = p.slice(1);
  });
  if (attrs) Object.keys(attrs).forEach(function (k) {
    var v = attrs[k];
    if (v === null || v === undefined || v === false) return;
    if (k.slice(0, 2) === "on" && typeof v === "function") node.addEventListener(k.slice(2), v);
    else if (k === "class") String(v).split(/\s+/).filter(Boolean).forEach(function (c) { node.classList.add(c); });
    else if (k === "text") node.textContent = String(v);
    else if (k === "value") node.value = v;
    else if (k === "checked") node.checked = !!v;
    else if (k === "dataset") Object.keys(v).forEach(function (d) { node.dataset[d] = v[d]; });
    else node.setAttribute(k, v === true ? "" : String(v));
  });
  add(node, children);
  return node;
}
function add(node, children) {
  if (children === null || children === undefined || children === false) return node;
  if (Array.isArray(children)) { children.forEach(function (c) { add(node, c); }); return node; }
  if (children instanceof Node) { node.appendChild(children); return node; }
  node.appendChild(document.createTextNode(String(children)));
  return node;
}
function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); return node; }

/* The icons are drawn from fixed paths that live in this page (never from data). */
var ICONS = {
  home: "M3 11.5 12 4l9 7.5M5.5 10v9.5h5v-6h3v6h5V10",
  register: "M4 5h16v10H4zM8 19h8M12 15v4M7 9h4M7 12h7",
  box: "M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5zM3.5 7.5 12 12l8.5-4.5M12 12v9",
  chart: "M4 20h16M7 16v-5M12 16V7M17 16v-8",
  book: "M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM17 7.5h2V20h-2M8 8.5h6M8 11.5h6",
  gear: "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1",
  lock: "M6 10.5h12V20H6zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14v2.5",
  sun: "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8",
  moon: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z",
  auto: "M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9h17M3.5 15h17M12 3c-2.5 3-2.5 15 0 18M12 3c2.5 3 2.5 15 0 18",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20 20",
  print: "M7 9V4h10v5M7 17H5v-7h14v7h-2M7 14h10v6H7z",
  download: "M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14",
  upload: "M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14",
  check: "M5 12.5 10 17l9-10",
  warn: "M12 4 2.5 20h19zM12 10v4.5M12 17.2v.3",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.3",
  tip: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  x: "M6 6l12 12M18 6 6 18",
  image: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8.5 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM21 15l-5-5L6 21",
  chevron: "M6 9.5l6 6 6-6",
  trash: "M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13",
  edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  archive: "M3.5 4.5h17v4h-17zM5 8.5V20h14V8.5M10 12h4",
  receipt: "M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21zM9 8h6M9 12h6M9 16h4",
  cash: "M3 6.5h18v11H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 9.5v.2M18 14.3v.2",
  key: "M14.5 3.5a5 5 0 0 0-4.6 7L3.5 17v3.5H7v-2h2v-2h2l1.5-1.5a5 5 0 1 0 2-11.5zM16 7.5v.2",
  shield: "M12 3 4.5 6v6c0 4.6 3.2 8 7.5 9 4.3-1 7.5-4.4 7.5-9V6z M9 12l2 2 4-4",
  back: "M10 6 4 12l6 6M4 12h16",
  next: "M14 6l6 6-6 6M20 12H4",
  tag: "M3.5 12V4.5H11l9.5 9.5-7.5 7.5zM7.5 8.5v.2",
  truck: "M2.5 6h11v10h-11zM13.5 9.5H18l3.5 3.5V16h-8M6 18.5a1.5 1.5 0 1 0 0-.1M17 18.5a1.5 1.5 0 1 0 0-.1",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2",
  list: "M8 6.5h12M8 12h12M8 17.5h12M4 6.5v.2M4 12v.2M4 17.5v.2",
  people: "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M15.5 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14.2A6.5 6.5 0 0 1 21.5 20",
  /* the departments (Build 15): plain line drawings of what each one holds, never food or fruit as decoration */
  disc: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.4 12A5.6 5.6 0 0 1 12 6.4",
  film: "M4 4.5h16v15H4zM8 4.5v15M16 4.5v15M4 8.5h4M4 12h4M4 15.5h4M16 8.5h4M16 12h4M16 15.5h4",
  bottle: "M10 3h4v3.5h-4zM8.5 6.5h7a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2zM6.5 12.5h11",
  basket: "M3.5 10h17l-1.9 9.5H5.4zM8 10l3.2-5.5M16 10l-3.2-5.5M9 13.5v3M12 13.5v3M15 13.5v3",
  cup: "M6.5 8h11l-1.3 12.5H7.8zM5.5 8h13M13.5 8l1.6-5H18",
  cloche: "M3 18.5h18M4.8 18.5a7.2 7.2 0 0 1 14.4 0M12 8.2V6.6M10.3 6.6h3.4",
  swap: "M4.5 8h14l-4-4M19.5 16h-14l4 4",
  camera: "M4 7.5h3.5L9 5h6l1.5 2.5H20V19H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  barcode: "M4 5v14M7 5v14M9.5 5v14M13 5v14M15 5v14M18 5v14M20 5v14",
  /* learning (Build 17): a cap for the room, a play mark for Show me */
  cap: "M2.5 9.5 12 5l9.5 4.5L12 14zM6.5 11.5v4.5c3 2.2 8 2.2 11 0v-4.5M21.5 9.5v5",
  play: "M8 5.5v13l10.5-6.5z",
  /* the schedule (Build 20): a calendar page */
  calendar: "M4.5 6h15v14h-15zM4.5 10.5h15M8.5 3.5v5M15.5 3.5v5M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01",
  /* travel bookings (Build 22): an aeroplane seen from above */
  plane: "M12 2.8c.8 0 1.3.7 1.3 1.6v5l7.7 4.6v1.9l-7.7-2.3v4.9l2 1.5v1.6L12 20.7l-3.3.9v-1.6l2-1.5v-4.9L3 15.9V14l7.7-4.6v-5c0-.9.5-1.6 1.3-1.6z",
  /* earnings (Build 21): two stacks of coins */
  coins: "M9 4c3.6 0 6.5 1.1 6.5 2.5S12.6 9 9 9 2.5 7.9 2.5 6.5 5.4 4 9 4zM2.5 6.5V11c0 1.4 2.9 2.5 6.5 2.5M15.5 6.5V9M2.5 11v4.5C2.5 16.9 5.4 18 9 18M15 11c3.6 0 6.5 1.1 6.5 2.5S18.6 16 15 16s-6.5-1.1-6.5-2.5S11.4 11 15 11zM8.5 13.5V18c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4.5",
  /* the Author Studio's colours (Build 18): a painter's palette */
  palette: "M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.9-1 1.5-2.1-.5-1.3.4-2.6 1.8-2.6h1.6a3.6 3.6 0 0 0 3.6-3.6C20.5 7.3 16.7 3.5 12 3.5zM7.6 12.2h.01M9.2 8.2h.01M13.7 7.4h.01M16.9 10h.01",
  /* Build 28: the browser's own (32-browser.js), drawn as Ingenium's and Clavis's browsers draw theirs */
  wbBack: "M14.5 6l-6 6 6 6", wbFwd: "M9.5 6l6 6-6 6", wbUp: "M6.5 14.5l5.5-5.5 5.5 5.5",
  reload: "M19.2 12.4a7.2 7.2 0 1 1-2.1-5.3M19.4 4.6v3.7h-3.7",
  mask: "M3 9.6c0-1.5 1.3-2.6 2.8-2.3 2.1.4 4.1.9 6.2.9s4.1-.5 6.2-.9c1.5-.3 2.8.8 2.8 2.3 0 3.2-2.3 5.6-5.1 5.6-1.6 0-3-.8-3.9-2.1-.9 1.3-2.3 2.1-3.9 2.1C5.3 15.2 3 12.8 3 9.6zM6.9 10.7h2.6M14.5 10.7h2.6",
  more: "M6 12h.01M12 12h.01M18 12h.01",
  star: "M12 3.8l2.5 5.1 5.6.8-4.05 3.95.95 5.6L12 16.6l-5 2.65.95-5.6L3.9 9.7l5.6-.8z",
  tabNew: "M6 5h12a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5v-9A2.5 2.5 0 0 1 6 5zM12 9.2v5.6M9.2 12h5.6",
  wbShield: "M12 3l7 3v5.5c0 4.4-3 7.9-7 9.5-4-1.6-7-5.1-7-9.5V6z",
  /* Build 36: the notes list's filters (22-schedae.js), Clavis's drawings (build 167): the funnel, a pin, a page, an order */
  snFunnel: "M4 5.5h16l-6.2 7.3v5.4l-3.6 1.8v-7.2z",
  snPin: "M9.2 4.5h5.6l-.9 4.6 2.8 2.9H7.3l2.8-2.9zM12 12v7.5",
  snPaper: "M6.5 4.5h8l3 3v12h-11zM14.5 4.5v3h3",
  snOrder: "M8 18.5v-13M5 8.5l3-3 3 3M16 5.5v13M13 15.5l3 3 3-3"
};
function icon(name, cls) {
  var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
  svg.setAttribute("class", "ico" + (cls ? " " + cls : ""));
  var p = document.createElementNS(ns, "path"); p.setAttribute("d", ICONS[name] || ICONS.info); svg.appendChild(p);
  return svg;
}

/* ---------- money: whole cents, always ---------- */
/* Reads what a person types ("12", "12.5", "12,50", "$1,234.50") into whole cents, or null if it is not an amount. */
function parseMoney(text) {
  var s = String(text === undefined || text === null ? "" : text).trim().replace(/[\s$€£]|US/g, "");
  if (!s) return null;
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replace(/,/g, "");         // 1,234.50
  else if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); // 1.234,50
  else s = s.replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null;
  var parts = s.split("."), whole = parseInt(parts[0], 10), frac = (parts[1] || "").padEnd(2, "0");
  var cents = whole * 100 + parseInt(frac, 10);
  return Number.isSafeInteger(cents) && cents <= 1e11 ? cents : null;
}
/* Whole cents to a string a person reads. The store's money is written the way the store writes it (US style by default),
   whatever the language of the screen, so figures never change shape at the counter. */
function money(cents, opts) {
  var c = Math.round(Number(cents) || 0), neg = c < 0, a = Math.abs(c);
  var cur = (opts && opts.currency) || (E.settings && E.settings.currency) || "USD";
  var sym = { USD: "$", CAD: "$", EUR: "€", HTG: "G " }[cur] || "";
  var whole = Math.floor(a / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","), frac = String(a % 100).padStart(2, "0");
  return (neg ? "−" : "") + sym + whole + "." + frac + (cur === "CAD" ? " CAD" : "");
}
function moneyPlain(cents) { var c = Math.round(Number(cents) || 0), a = Math.abs(c); return (c < 0 ? "-" : "") + Math.floor(a / 100) + "." + String(a % 100).padStart(2, "0"); }
/* Integer rounding, half away from zero, of a / b (b > 0), exact for any size (BigInt). */
function divRound(a, b) {
  var A = BigInt(a), B = BigInt(b), neg = A < BigInt(0); if (neg) A = -A;
  var r = (A * BigInt(2) / B + BigInt(1)) / BigInt(2); return Number(neg ? -r : r);
}
/* Tax rates are kept in thousandths of a percent: 7.25% is 7250. */
function parseRate(text) {
  var s = String(text || "").trim().replace("%", "").replace(",", ".");
  if (!/^\d{1,2}(\.\d{0,3})?$/.test(s)) return null;
  var p = s.split("."); return parseInt(p[0], 10) * 1000 + parseInt((p[1] || "").padEnd(3, "0"), 10);
}
function rateText(milli) { var s = (milli / 1000).toFixed(3).replace(/\.?0+$/, ""); return s + "%"; }
function taxOn(cents, milli) { return divRound(BigInt(Math.round(cents)) * BigInt(Math.round(milli)), 100000); }

/* ---------- dates: the store's own calendar (the device's time zone) ---------- */
function pad2(n) { return (n < 10 ? "0" : "") + n; }
function dayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function fromDayKey(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; }
function startOfWeek(d, weekStart) { var wd = d.getDay(), back = (wd - (weekStart === 0 ? 0 : 1) + 7) % 7; return addDays(d, -back); }

/* ---------- bytes, text, fingerprints ---------- */
var TE = new TextEncoder(), TD = new TextDecoder();
function b64e(u8) { var s = "", i, c = 0x8000; u8 = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8); for (i = 0; i < u8.length; i += c) s += String.fromCharCode.apply(null, u8.subarray(i, i + c)); return btoa(s); }
function b64d(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }
function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
function uid(prefix) { var u = rnd(9), a = "abcdefghijkmnpqrstuvwxyz23456789", s = ""; for (var i = 0; i < u.length; i++) s += a[u[i] % a.length]; return (prefix || "") + s; }
/* Canonical JSON: keys in order, so the same line always gives the same fingerprint. */
function canon(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v);
  if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  return "{" + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ":" + canon(v[k]); }).join(",") + "}";
}
function sha256hex(text) { return crypto.subtle.digest("SHA-256", typeof text === "string" ? TE.encode(text) : text).then(hex); }

/* ---------- small things ---------- */
function debounce(fn, ms) { var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); }; }
function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim(); }
function prefGet(k, d) { try { var v = localStorage.getItem("emporium." + k); return v === null ? d : v; } catch (e) { return d; } }
function prefSet(k, v) { try { localStorage.setItem("emporium." + k, String(v)); } catch (e) { } }
/* Build 24: a card or window puts the cursor in its first field a moment after it appears, unless the person is already
   typing in one of its fields: then the cursor stays where it is (it used to jump back, and letters typed quickly
   landed in the wrong field). */
function focusSoon(el, scope) {
  try {
    if (!el || !el.isConnected) return false;
    var a = document.activeElement;
    if (a && a !== el && scope && scope.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    el.focus(); return true;
  } catch (e) { return false; }
}

E.util = { h: h, add: add, clear: clear, icon: icon, parseMoney: parseMoney, money: money, moneyPlain: moneyPlain, divRound: divRound,
  parseRate: parseRate, rateText: rateText, taxOn: taxOn, dayKey: dayKey, fromDayKey: fromDayKey, addDays: addDays,
  startOfWeek: startOfWeek, b64e: b64e, b64d: b64d, hex: hex, rnd: rnd, uid: uid, canon: canon, sha256hex: sha256hex,
  norm: norm, debounce: debounce, prefGet: prefGet, prefSet: prefSet, focusSoon: focusSoon, pad2: pad2, TE: TE, TD: TD };
