// LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
/* Lakay Build 30: Clavis's Travel opens its fare sites, airlines and trains in Lakay's private tabs (Clavis 208). The tab host lends
   Clavis's tab alone a bridge (desktop/lakay_tabs.py, clavis_js; the program's half is checked in tests/t_web_host.py, section 7).
   Here the bridge's own script runs on Clavis's page exactly as Lakay carries it (app/clavis.html), served at a Clavis address on
   this computer, before Clavis's own scripts, as the tab host gives it; every window it asks for is caught where the program takes it
   (https://lakay.invalid/, which never opens):
   1. tabs that can be private (every Mac, and Windows with a WebView2 of 2022 or later): Travel's switch is on and free and says what
      a private tab does; its links are marked; a fare site asks for a private tab; turned off, for an ordinary one; a page Clavis
      opens elsewhere asks for an ordinary tab, its tracking mark taken off; Clavis's Display offers Pages you open, and In your
      browser sends pages to the computer's own browser, Travel saying so;
   2. tabs that cannot be private: the switch greyed and off, the sites in ordinary tabs;
   3. the script on any other page, or Clavis at another port: nothing lent;
   4. Day and Night: Clavis follows Lakay's look through the tab, as before; the panel has its own look in each, every word readable;
   5. no page error, and nothing sent to the outside world.
   node tests/t_build30.js [OUT_DIR] */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const PAGE = fs.readFileSync(path.join(ROOT, 'app', 'clavis.html'));
const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'app', 'clavis.json'), 'utf8'));
const TERMS_V = +((PAGE.toString('utf8', 0, PAGE.length).match(/TERMS_V=(\d+)/) || [])[1] || 1);
const PORT = 43281, PORT2 = 43282;
const AT = 'http://127.0.0.1:' + PORT + '/clavis.html';
const TRIP = '#/travel?from=LHR&to=PAP&dep=2027-02-06&ret=2027-02-20';
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m); } }
const wait = ms => new Promise(z => setTimeout(z, ms));
const errs = [], outside = [];

/* the bridge's script, as the tab host writes it for Clavis's address and for tabs that can or cannot be private */
function bridge(at, priv) {
  const code = 'import sys; sys.path.insert(0, sys.argv[1]); import lakay_tabs as T; T.CLAVIS["url"] = sys.argv[2]; sys.stdout.write(T.clavis_js(sys.argv[3] == "1"))';
  return execFileSync('python3', ['-I', '-c', code, path.join(ROOT, 'desktop'), at, priv ? '1' : '0'], { encoding: 'utf8' });
}
/* Clavis's page, served as desktop/lakay_web.py serves it */
function serve(port) {
  const srv = http.createServer((req, res) => {
    const p = (req.url || '').split('?')[0].split('#')[0];
    if (p === '/clavis.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }); return res.end(PAGE); }
    if (p === '/other.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><title>another page</title><p>another page</p>'); }
    res.writeHead(404); res.end();
  });
  return new Promise(z => srv.listen(port, '127.0.0.1', () => z(srv)));
}
async function room(b, opts) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: opts.dark ? 'dark' : 'light' });
  const asks = [];
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => {
    const u = route.request().url();
    if (u.startsWith('https://lakay.invalid/')) { asks.push(u); return route.abort(); }
    outside.push(u); return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' });
  });
  ctx.on('page', async pg => { if (await pg.opener().catch(() => null)) setTimeout(() => pg.close().catch(() => {}), 200); });
  await ctx.addInitScript(v => { try {
    if (localStorage.getItem('clavis_terms') == null) localStorage.setItem('clavis_terms', JSON.stringify({ v, at: '2026-12-23T12:00:00.000Z', build: 'test', ed: 'full' }));
    if (!localStorage.getItem('clavis_settings')) { localStorage.setItem('clavis_settings', JSON.stringify({ door: false, lang: 'en' })); localStorage.setItem('clavis_bar126', '1'); }
  } catch (e) {} }, TERMS_V);
  await ctx.addInitScript(opts.script);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push((opts.name || '') + ': ' + e.message.slice(0, 200)));
  await p.goto((opts.at || AT) + TRIP, { waitUntil: 'load' });
  await p.waitForSelector('#tv-out .tv-link', { timeout: 30000 });
  await p.waitForSelector('#tv-guard', { timeout: 10000 });
  await wait(400);
  return { ctx, p, asks };
}
const guard = p => p.$eval('#tv-guard', e => e.innerText.replace(/\s+/g, ' ').trim());
const sw = p => p.$eval('#tv-private', e => ({ on: e.checked, off: e.disabled }));
const asked = (u, what) => { const m = String(u || '').match(/^https:\/\/lakay\.invalid\/([a-z]+)\?u=(.*)$/); return m && m[1] === what ? decodeURIComponent(m[2]) : null; };
const same = (a, b) => { const n = u => decodeURIComponent(String(u || '').replace(/\+/g, ' ')); return n(a) === n(b); };
function rgb(c) { const t = String(c), m = t.match(/[\d.]+/g).map(Number); return /^color\(srgb/.test(t) ? m.slice(0, 3).map(v => v * 255) : m.slice(0, 3); }
function lum(c) { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; const m = rgb(c); return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); }
function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
/* the panel's words against what is behind them (the first colour that is not clear, from the word up) */
const looks = p => p.evaluate(() => {
  const bg = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
  const g = document.getElementById('tv-guard');
  const words = [...g.querySelectorAll('*')].filter(e => e.childElementCount === 0 && e.textContent.trim() && e.offsetParent);
  return { panel: bg(g), words: words.map(e => [e.textContent.trim().slice(0, 30), getComputedStyle(e).color, bg(e)]) };
});

(async () => {
  ok(PAGE.length === META.size, 'Clavis as Lakay carries it (' + META.build + ', ' + PAGE.length + ' bytes)');
  const s1 = await serve(PORT), s2 = await serve(PORT2);
  const B1 = bridge(AT, true), B0 = bridge(AT, false);
  const b = await chromium.launch();

  console.log('1. tabs that can be private');
  let R = await room(b, { name: 'private', script: B1 }), p = R.p;
  ok(await p.evaluate(() => Object.keys(window.CarpeNative || {}).sort().join(',')) === 'browse,browsePrivate,canPrivate,openUrl' && await p.evaluate(() => Object.isFrozen(window.CarpeNative)),
    'Clavis is lent its bridge: browse, browsePrivate, canPrivate and openUrl, and nothing more (frozen)');
  ok(await p.evaluate(() => LV.browser() === 'mobile' && LV.privateOk() === true && LV.shell() === ''), 'Clavis knows it is inside an app that opens its pages, and that its tabs can be private');
  let s = await sw(p);
  ok(s.on && !s.off, 'Travel: Private tabs on at first, and free to turn off');
  ok(/Nothing is kept, so no site can recognise a search you repeat/.test(await guard(p)), 'it says what a private tab does: ' + (await guard(p)).slice(0, 80));
  const marks = await p.$$eval('#tv-p-fares a[href^="http"], #tv-p-airlines a[href^="http"], #tv-p-trains a[href^="http"]', l => l.map(a => a.getAttribute('data-private')));
  ok(marks.length >= 8 && marks.every(m => m === '1'), 'every fare site, airline and train is marked private (' + marks.length + ' links)');
  const gf = await p.$eval('#tv-p-fares a.tv-link', e => e.href);
  await p.click('#tv-p-fares a.tv-link'); await wait(700);
  ok(R.asks.length === 1 && same(asked(R.asks[0], 'private'), gf), 'a fare site asks Lakay for a private tab: ' + (R.asks[0] || '').slice(0, 90));
  ok(R.ctx.pages().length === 1, 'and no window of its own stays open');
  if (OUT) await p.screenshot({ path: path.join(OUT, 'b30-travel-day.png') });
  await p.click('#tv-guard .tv-sw'); await wait(500);
  s = await sw(p);
  ok(!s.on && !s.off && await p.$$eval('#tv-p-fares a.tv-link', l => l.every(a => a.getAttribute('data-private') === '0')), 'turned off: the links lose their mark');
  await p.click('#tv-p-fares a.tv-link'); await wait(700);
  ok(R.asks.length === 2 && same(asked(R.asks[1], 'open'), gf), 'and a fare site asks for an ordinary tab');
  await p.click('#tv-guard .tv-sw'); await wait(400);
  await p.evaluate(() => { const a = document.createElement('a'); a.id = 'b30link'; a.href = 'https://en.wikipedia.org/wiki/Lantern?utm_source=newsletter&oldid=1'; a.textContent = 'Lantern'; a.style.cssText = 'position:fixed;left:10px;top:10px;z-index:99999;background:#fff'; document.body.appendChild(a); });
  await p.click('#b30link'); await wait(700);
  const w = asked(R.asks[2], 'open');
  ok(R.asks.length === 3 && w && /^https:\/\/en\.wikipedia\.org\/wiki\/Lantern/.test(w) && !/utm_source/.test(w), 'a page Clavis opens elsewhere asks for an ordinary tab, its tracking mark taken off: ' + w);
  await p.evaluate(() => document.getElementById('b30link').remove());
  await p.evaluate(() => LV.ui.settings('search')); await p.waitForSelector('.sheet'); await wait(400);
  const row = await p.evaluate(() => { const s = document.querySelector('.sheet'); return { t: s.textContent, keys: [...s.querySelectorAll('.seg .key')].map(k => k.textContent.trim()) }; });
  ok(/Pages you open/.test(row.t) && row.keys.includes('In Clavis') && row.keys.some(k => /^In your browser/.test(k)), 'Display offers Pages you open: In Clavis (Lakay\'s tabs) or In your browser');
  await p.click('.sheet .seg .key:has-text("In your browser")'); await wait(300);
  ok(await p.evaluate(() => LV.S.pages) === 'outside', 'In your browser is kept');
  await p.keyboard.press('Escape'); await wait(300);
  await p.goto(AT + TRIP.replace('PAP', 'CDG'), { waitUntil: 'load' }); await p.waitForSelector('#tv-guard', { timeout: 30000 }); await wait(400);
  s = await sw(p);
  ok(s.off && !s.on && /Pages open in your browser \(Display\): use its private window/.test(await guard(p)), 'Travel says private tabs are its own browser\'s to give then, and greys its switch');
  const n0 = R.asks.length;
  await p.click('#tv-p-fares a.tv-link'); await wait(700);
  ok(R.asks.length === n0 + 1 && !!asked(R.asks[n0], 'outside'), 'and a fare site goes to the computer\'s own browser: ' + (R.asks[n0] || '').slice(0, 60));
  await R.ctx.close();

  console.log('2. tabs that cannot be private');
  R = await room(b, { name: 'no private', script: B0 }); p = R.p;
  s = await sw(p);
  const line = await guard(p);
  ok(s.off && !s.on && !/Nothing is kept/.test(line), 'the switch is greyed and off, and nothing claims a privacy it cannot give: ' + line.slice(0, 120));
  await p.click('#tv-p-fares a.tv-link'); await wait(700);
  ok(R.asks.length === 1 && !!asked(R.asks[0], 'open'), 'a fare site asks for an ordinary tab');
  await R.ctx.close();

  console.log('3. nowhere else');
  const ctx = await b.newContext(); await ctx.addInitScript(B1);
  const q = await ctx.newPage(); await q.goto('http://127.0.0.1:' + PORT + '/other.html');
  ok(await q.evaluate(() => typeof window.CarpeNative) === 'undefined', 'another page at Clavis\'s own address: nothing lent');
  await q.goto('http://127.0.0.1:' + PORT2 + '/clavis.html', { waitUntil: 'domcontentloaded' });
  ok(await q.evaluate(() => typeof window.CarpeNative) === 'undefined', 'Clavis\'s page at another port (not the one Lakay serves): nothing lent');
  await q.goto('http://localhost:' + PORT + '/clavis.html', { waitUntil: 'domcontentloaded' });
  ok(await q.evaluate(() => typeof window.CarpeNative) === 'undefined', 'the same page under another name for this computer: nothing lent');
  await ctx.close();

  console.log('4. Day and Night');
  const seen = {};
  for (const dark of [false, true]) {
    R = await room(b, { name: dark ? 'night' : 'day', script: B1, dark }); p = R.p;
    const L = await looks(p);
    seen[dark ? 'night' : 'day'] = L.panel;
    const worst = L.words.map(x => [x[0], contrast(x[1], x[2])]).sort((a, c) => a[1] - c[1])[0] || ['', 0];
    ok(L.words.length >= 4 && worst[1] >= 4.5, (dark ? 'Night' : 'Day') + ': every word of the panel readable (the faintest ' + worst[1].toFixed(2) + ' to 1, "' + worst[0] + '")');
    ok(dark ? lum(L.panel) < 0.2 : lum(L.panel) > 0.5, (dark ? 'Night' : 'Day') + ': Clavis follows the tab\'s look, as before (the panel ' + L.panel + ')');
    if (OUT) await p.screenshot({ path: path.join(OUT, 'b30-travel-' + (dark ? 'night' : 'day') + '.png') });
    await R.ctx.close();
  }
  ok(seen.day !== seen.night, 'the panel has its own look by Day and by Night');

  console.log('5. the page');
  ok(errs.length === 0, 'no page error' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  ok(outside.length === 0, 'nothing sent to the outside world' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  await b.close(); s1.close(); s2.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
