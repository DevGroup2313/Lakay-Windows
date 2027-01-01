# Lakay for Windows

**Build @@BUILD@@, @@DATE@@.** Lakay is the store's own app: inventory, the register and reports. It works with no connection, and it keeps the store's books sealed on each device. This repository also holds Lakay's source.

## Download

| The ready-made app | For | |
| --- | --- | --- |
| [**Lakay-Windows-Setup.exe**](builds/Lakay-Windows-Setup.exe) | Windows 10 and 11: the installer. The PC needs nothing else. | [Download now](https://github.com/DevGroup2313/Lakay-Windows/releases/latest/download/Lakay-Windows-Setup.exe) |

Double-click it, and follow [READ ME FIRST (Windows).txt](READ%20ME%20FIRST%20%28Windows%29.txt) if Edge or Windows warns about it. The same file is on the Releases page, under "Lakay @@BUILD@@ for Windows", marked Latest.

The other devices have their own repositories, set up the same way:

- **Mac** (the Mac mini and Intel Macs): [Lakay-Mac](https://github.com/DevGroup2313/Lakay-Mac)
- **iPhone, iPad and the Fire tablet:** [Lakay-Apps](https://github.com/DevGroup2313/Lakay-Apps)

## What is here

- `builds/`: the ready-made Windows installer, and `Lakay-Web.zip`, the web app to upload to the store's own website. Each new build replaces them.
- `READ ME FIRST (Windows).txt`: installing, updating, and where the books are kept.
- Lakay's source, for every device:
  - `src/`: the app (`src/js`, `src/css`, the mark's pictures in `src/brand`, the terms in `src/terms`). `build.py` makes `app/Lakay.html` from it, with the licence, the terms and the notices, and writes `TERMS.txt` and `PRIVACY.txt`.
  - `tests/t_build3.js`, `tests/t_build6.js`, `tests/t_build7.js`, `tests/t_build8.js`, `tests/t_build9.js`, `tests/t_build10.js`, `tests/t_build12.js`, `tests/t_build14.js`, `tests/t_build15.js`, `tests/t_build16.js`, `tests/t_build17.js`, `tests/t_build18.js`, `tests/t_build19.js`, `tests/t_build20.js`, `tests/t_build21.js`, `tests/t_build22.js`, `tests/t_build23.js`, `tests/t_build24.js`, `tests/t_build25.js`, `tests/t_build26.js`, `tests/t_build26_terms.js`, `tests/t_build27.js`, `tests/t_build28.js`, `tests/t_build30.js`, `tests/t_build31.js`, `tests/t_build32.js` and `tests/t_build33.js`, `tests/t_build34.js`, `tests/t_build35.js`, `tests/t_build36.js`, `tests/t_build37.js`, `tests/t_build38.js`, `tests/t_build40.js`: the whole app driven in Chromium (`tests/_agreed.js` opens browsers that have agreed to the terms, for the suites that test the rooms). `tests/t_web_host.py`: the desktop program's half of the browser (`desktop/lakay_web.py`, `desktop/lakay_tabs.py`), with the platforms' web views stood in for; since Build 35 also the program's look at a shown tab, which on Windows reads Windows's own count of its last use.
  - `desktop/`: the window program for Windows and the Mac, with their recipes; since Build 28, the browser's desktop half (`lakay_web.py`, the page's calls on the web view's own channel; `lakay_tabs.py`, the family's tab host, written by `make_lakay_tabs.py`) and Clavis carried beside the page (`app/clavis.html`, named in `app/clavis.json`, laid by `carry_clavis.py`, which since Build 32 also lays Clavis's website copy for the web app in `app/clavis-web/`). `packages/`: the iPhone and iPad shell and the Fire tablet's. `relay/`: Lakay Relay, the store's own mailbox for sealed changes, for the Mac minis at home.
  - `.github/workflows/windows.yml`: builds the Windows program, opens it once, installs and uninstalls it, scans it with Microsoft Defender, and puts it here and on the Releases page.
  - `release/`: `publish.py` (the Releases page and `builds/`), `device_repos.py` (makes Lakay-Mac and Lakay-Apps from this source), `licence/make_licence.py` (the owner's licence, made for Lakay), `icons.py` (every icon, from the one approved drawing of the logo), `ACTIONS.md` (the GitHub actions the builds use, each pinned by commit and checked to run on Node.js 24), the other devices' workflows, and the READ ME FIRST files.
  - `docs/`: [HANDOFF.md](docs/HANDOFF.md) (where Lakay stands and what comes next), [CHANGES.md](docs/CHANGES.md) (each build), the design and security notes, and the mark's drawings in `docs/brand`.
- `LICENCE.txt`: the owner's licence (Copyright (c) 2026 Yannie D. Forest; all rights reserved). `TERMS.txt` and `PRIVACY.txt`: Lakay's Terms of use and Privacy notice, which each device agrees to once, in Lakay itself. `THIRD_PARTY_NOTICES.txt`: the software made by others that the programs carry. `BUILD_INFO.txt`: the build, and the SHA-256 fingerprints of the app and of the web app's page.

## Lakay on the web

**[builds/Lakay-Web.zip](builds/Lakay-Web.zip)** is Lakay as a web app, ready to upload to the store's own website: unzip it and upload the `lakay` folder, then open `https://your-domain/lakay/`. Since Build 32 the `lakay` folder holds the folder `clavis`, Clavis's own website copy, which Lakay's Browser opens in a new tab of the browser; it goes up with the rest. Its READ ME FIRST says each step. The address must begin with `https://`: browsers allow Lakay's sealing only on a secure address.

Its address bar and tabs show Lakay's logo in any browser. On an iPhone or iPad, Safari's Share, then "Add to Home Screen", puts the logo on the home screen; on a Mac, Safari's File, then "Add to Dock", puts it in the Dock; Chrome and Edge offer "Install Lakay". Once opened, it works with no connection. The books stay on each device, in the browser or the web app that opens the page; nothing is sent to the website.

`build.py` makes it in `web/` (the same page, `manifest.json`, the icons, a service worker that keeps the page for use with no connection, and, in `web/clavis/`, Clavis's page with its own service worker, manifest, icons and notices) and packs it into `builds/Lakay-Web.zip`.

## Building and testing

    python3 build.py              # writes app/Lakay.html from src/
    node tests/t_build3.js        # drives the whole app in Chromium (Playwright)
    node tests/t_build6.js        # the people, access and the time clock
    node tests/t_build7.js        # never locked out: sign-in, Refresh and Reset
    node tests/t_build8.js        # Schedae, the sticky notes, and the refined dress
    node tests/t_build9.js        # the edit menu in every field, to and from the clipboard
    node tests/t_build10.js       # the Home page
    node tests/t_build12.js       # the Home in the shell's colours, the logo and every icon
    node tests/t_build14.js       # the logo alone, the three side keys, Alerts, and the web app served and offline
    node tests/t_build15.js       # the departments, scanning (a scanner and the camera), large inventories, transfers and top-ups
    node tests/t_build16.js       # taking payment: cash, card, Apple Pay, Google Pay, other ways, split payments
    node tests/t_build17.js       # Learning: the lessons, the guided tour in both stores, the questions, the tips
    node tests/t_build18.js       # the Author Studio: names live, the phrase book, the colour sets, the receipt, the history
    node tests/t_build19.js       # leaders' limits, a manager adding a person, exercises with the books set aside, onboarding, refreshers
    node tests/t_build20.js       # the Schedule: planning, filling the weeks, swaps and their approval, the time clock
    node tests/t_build21.js       # Earnings: the store's commission, settling with each provider, statements, pay
    node tests/t_build22.js       # Travel: bookings, payments, voiding and cancelling, the client's name only if allowed
    node tests/t_build23.js       # who keeps the customer's fee on a transfer: the provider or the store
    node tests/t_build24.js       # devices in step (stage 1): the books of two, three and five devices joined; the owner's requests for the Home, the rail, the notes and the Studio
    node tests/t_build25.js       # devices in step (stage 2): a device invited, joined at the door with its file and code, changes carried by file both ways, an invitation cancelled, a device removed
    node tests/t_build26.js       # devices in step (stage 3): two copies of Lakay Relay, three devices, relays claimed and devices connected, changes by themselves through either relay, a removed device's key closed
    node tests/t_build27.js       # the sticky notes' papers: Clavis's four wisteria papers beside Lakay's seven, and Citrine's champagne taupe night
    node tests/t_build28.js       # Lakay's own browser, with Clavis: the policy unchanged, a stand-in for the desktop program, the notes and the calculator over a live site, Clavis's tab, private tabs, locking, who may use it, Day and Night, the web app, the terms
    node tests/t_build30.js       # Clavis's Travel in Lakay's private tabs: the tab host's bridge on Clavis's page as Lakay carries it
    node tests/t_build31.js       # Clavis inside the apps for the iPhone, the iPad and the Fire tablet: the apps stood in for, the views closed on lock and turned by Day and Night, the apps' sources, the terms (version 3)
    node tests/t_build32.js       # Clavis inside the web app: the zip served as a website, Clavis in a new tab past its door (the whole Chromium, its pop-up blocker on), the two keepers apart, offline, the terms (version 4)
    node tests/t_build33.js       # words past Clavis's welcome door on Windows, the Mac, the iPhone, the iPad and the Fire tablet: the programs stood in for, Clavis's own page at the addresses they give, the apps' sources
    node tests/t_build34.js       # touches in a site's or Clavis's view on the iPhone, the iPad and the Fire tablet hold off the idle lock: the page's hook under Playwright's clock, the apps' own call, the apps' sources
    node tests/t_build35.js       # reading in a site's or Clavis's tab on Windows and the Mac holds off the idle lock: the program's own call under Playwright's clock, the look's source, the workflows
    node tests/t_build36.js       # the sticky notes and the right press in parity with Ingenium and Clavis: the four plain papers by Day and by Night, the menu's rows, the typeface card, the list's filters and rows, Copy for words chosen before a right press, Copied
    node tests/t_build37.js       # the side menu's groups fold, the language list from each flag, the Mac's sites under Lakay's sheets, the Windows 10 drawings, What's new, and Clavis in Lakay's tab on Windows and the Mac with Lakay's side keys alone
    node tests/t_build38.js       # the four plain papers named for gems (Snow Quartz, Grey Agate, Hematite, Onyx) in three languages, by Day and by Night, and Clavis keeping its own side keys on the iPhone, the iPad and the Fire tablet
    node tests/t_build40.js       # a tip on every key (its name and what it does, in three languages, by Day and by Night, after Clavis's pause), and the reminders' snooze and desktop alerts
    node tests/t_build41.js       # eight languages: the five new word files whole, the first opening in the device's language, every room with no English left, the list of eight seen whole on a desktop and a phone, dates and voices, the terms, What's new, no word cut
    python3 -I tests/t_web_host.py # the browser's desktop half: the route on the web view's own channel, the tab host, Clavis served on this computer, the look at a shown tab
    python3 -I tests/t_window_seal.py # Build 39: the window opens at the size it was left at; on a Mac with macOS 26, the coin as each copy's own icon, whole
    node tests/t_build26_terms.js # Lakay's terms: the sheet after the welcome door, Decline and Back to the welcome door, I agree and a new version, About, Settings, Ownership, the licence as a document, three languages, a phone, night

The build stops if the code uses `eval`, `innerHTML`, `document.write` or an address outside the page. The page's Content Security Policy allows only its own script, named by its SHA-256.

## Releasing a build

1. Raise the build number and date in `build.json`, build, and run the tests.
2. `python3 release/device_repos.py windows` refreshes this README and the READ ME FIRST with the new build number.
3. Commit and push here. GitHub builds the Windows installer and puts it in `builds/` and on the Releases page.
4. `python3 release/device_repos.py mac <clone of Lakay-Mac>` and `python3 release/device_repos.py apps <clone of Lakay-Apps>` make those repositories from this source; commit and push each. GitHub builds their apps and puts them in their `builds/` and on their Releases pages.
5. `build.py` has already made `builds/Lakay-Web.zip`, the web app; commit it with the source in step 3, and give it to the owner with the release.

Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
