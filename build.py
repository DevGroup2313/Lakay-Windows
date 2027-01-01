#!/usr/bin/env python3
# LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
"""Builds app/Lakay.html, the whole app in one file, from src/.

    python3 build.py            writes app/Lakay.html and app/Lakay.html.sha256

The page refuses every script but its own: its Content Security Policy names the SHA-256 of the one script it carries.
The build stops if the code reaches for anything that would weaken that (eval, new Function, innerHTML, document.write,
a script or a style from the network)."""
import base64, glob, hashlib, json, os, re, shutil, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")


def main():
    info = json.load(open(os.path.join(HERE, "build.json"), encoding="utf-8"))
    build, date = str(info["build"]), info["date"]
    parts = sorted(glob.glob(os.path.join(SRC, "js", "*.js")))
    js = "\n".join(open(p, encoding="utf-8").read() for p in parts)
    css = "\n".join(open(p, encoding="utf-8").read() for p in sorted(glob.glob(os.path.join(SRC, "css", "*.css"))))
    page = open(os.path.join(SRC, "lakay.html"), encoding="utf-8").read()
    # The languages beyond English, French and Kreyòl (Build 41, src/js/01-i18n.js): the words of each one build.json offers, from
    # src/lang/<code>.json, checked against the English they were made from (src/lang/source.json). They go in before the checks
    # below, so nothing in them can bring code or an outside address either.
    ph = '"@@LANGS@@"'
    if js.count(ph) != 1:
        sys.exit("build stopped: the place for the languages was not found in the code")
    js = js.replace(ph, js_text(lang_files(info)))
    # Build 45: English (US), the American spellings of Lakay's own English (src/lang/en-US.json, Lakay's own copy of the family's lists),
    # laid in and checked as the languages are, before the checks below: words and phrases alone, nothing that could become code.
    ph = '"@@US@@"'
    if js.count(ph) != 1:
        sys.exit("build stopped: the place for English (US) was not found in the code")
    js = js.replace(ph, js_text(us_file()))

    # what the code must never do
    banned = [(r"\beval\s*\(", "eval"), (r"new\s+Function\s*\(", "new Function"), (r"\.innerHTML\b", "innerHTML"),
              (r"\.outerHTML\s*=", "outerHTML"), (r"insertAdjacentHTML", "insertAdjacentHTML"), (r"document\.write", "document.write"),
              (r"setTimeout\s*\(\s*['\"]", "setTimeout with a string"), (r"setInterval\s*\(\s*['\"]", "setInterval with a string")]
    for rx, what in banned:
        m = re.search(rx, js)
        if m:
            sys.exit("build stopped: the code uses %s near %r" % (what, js[max(0, m.start() - 60):m.end() + 20]))
    for u in re.findall(r"https?://[^\s\"')]+", js + css):
        if not u.startswith("http://www.w3.org/2000/svg"):
            sys.exit("build stopped: an address from outside: %s" % u)
    if "claude.ai" in js or "claudeusercontent" in js:
        sys.exit("build stopped: a script that does not belong")

    js = js.replace('"/*@@BUILD@@*/"', json.dumps(build)).replace('"/*@@DATE@@*/"', json.dumps(date))
    # the mark: the Spiral, its layers at depth (a coin with an edge, shadows on the plate, a shell with sides), by day and by night (drawn once, kept in src/brand/lakay-mark)
    MARK = os.path.join(SRC, "brand", "lakay-mark")
    def b64png(name):
        with open(os.path.join(MARK, name), "rb") as f:
            return "data:image/png;base64," + base64.b64encode(f.read()).decode("ascii")
    ROLES = ["edge", "plate", "engr", "hshadow", "sshadow", "halo", "sside", "shell", "lattice", "pearl", "sparks"]
    mark = {th: {r: b64png("spiral-%s-%s.png" % (th, r)) for r in ROLES} for th in ("day", "night")}
    js = js.replace('"/*@@MARK@@*/"', json.dumps(mark))
    # Build 37: five of Microsoft's flat Fluent Emoji drawings (MIT License), which the rail's keys show on Windows 10 and older
    # only (src/js/34-emoji-pics.js). Each must be the drawing src/emoji/README.txt names, by its SHA-256.
    EMO = os.path.join(SRC, "emoji")
    EMOJI = {"\U0001F5D2": "spiral_notepad_flat.svg", "\U0001F6D2": "shopping_cart_flat.svg", "\U0001F50E": "magnifying_glass_tilted_right_flat.svg",
             "\u2600": "sun_flat.svg", "\U0001F319": "crescent_moon_flat.svg"}
    with open(os.path.join(EMO, "README.txt"), encoding="utf-8") as f:
        sums = dict(re.findall(r"^(\S+_flat\.svg)\s+\d+ bytes\s+SHA-256 ([0-9a-f]{64})$", f.read(), re.M))
    pics = {}
    for ch, fn in EMOJI.items():
        with open(os.path.join(EMO, fn), "rb") as f:
            raw = f.read()
        if sums.get(fn) != hashlib.sha256(raw).hexdigest():
            sys.exit("build stopped: %s is not the drawing src/emoji/README.txt names" % fn)
        pics[ch] = "data:image/svg+xml;base64," + base64.b64encode(raw).decode("ascii")
    if js.count('"/*@@EMOJI@@*/"') != 1:
        sys.exit("build stopped: the place for the emoji pictures was not found in the code")
    js = js.replace('"/*@@EMOJI@@*/"', json.dumps(pics))
    # Ownership, terms and privacy (Build 26, src/js/31-terms.js): the licence (LICENCE.txt, made by
    # release/licence/make_licence.py), the terms and the privacy notice (src/terms/terms.json, in every language offered)
    # and the notices of others' software (THIRD_PARTY_NOTICES.txt) go into the page as text. They go in after the checks
    # above, because the notices name the web pages of the licences they quote: the page shows those addresses and never
    # reaches them (its policy is unchanged). The same terms are written beside the licence as TERMS.txt and PRIVACY.txt.
    licence, notices, terms = terms_parts(info)
    for name, val in (("TERMS", terms), ("LICENCE", licence), ("NOTICES", notices)):
        ph = '"@@%s@@"' % name
        if js.count(ph) != 1:
            sys.exit("build stopped: the place for %s was not found in the code" % name)
        js = js.replace(ph, js_text(val))
    write_terms_texts(terms, langs_of(info))
    # The browser (Build 28, src/js/32-browser.js): where words typed in its address go when Clavis is not there to take them
    # (a private tab, a phone, the web app). One address, from build.json, put in after the checks above, as the terms are:
    # the page never reaches it itself; it hands it to a tab of Lakay's browser, or to the device's own browser.
    search = str(info.get("search") or "")
    if not re.match(r"^https://[A-Za-z0-9.-]+/[A-Za-z0-9._~/?&=%-]*$", search):
        sys.exit("build stopped: not a search address: %r" % (search,))
    if js.count('"@@SEARCH@@"') != 1:
        sys.exit("build stopped: the place for the search address was not found in the code")
    js = js.replace('"@@SEARCH@@"', json.dumps(search))
    if "@@" in js:
        sys.exit("build stopped: a placeholder was left in the code")
    # the logo alone for the tab, and its square tile for home screen shortcuts (both made by release/icons.py)
    favicon = b64png("web-coin-96.png")
    tile = b64png("web-tile-192.png")
    touch = b64png("web-tile-180.png")
    if "</script" in js.lower():
        sys.exit("build stopped: the code contains a closing script tag")
    digest = base64.b64encode(hashlib.sha256(js.encode("utf-8")).digest()).decode("ascii")
    out = (page.replace("@@CSS@@", css).replace("@@FAVICON@@", favicon).replace("@@ICON_TILE@@", tile).replace("@@TOUCH_ICON@@", touch).replace("@@BUILD@@", build).replace("@@DATE@@", date)
           .replace("@@SCRIPT_HASH@@", "sha256-" + digest).replace("@@JS@@", js))
    # The relays (Build 26): the addresses of Lakay Relay on the owner's own Mac minis, from build.json, are the only places
    # the page may reach (connect-src), in the apps and the web app alike. With none, nothing is reached, as before. Each
    # is https, or plain http on this very computer (for tests). The page reads them back from its own policy.
    relays = info.get("relays") or []
    if not isinstance(relays, list):
        sys.exit("build stopped: relays in build.json must be a list")
    for r in relays:
        if not re.match(r"^https://([A-Za-z0-9.-]+|\[[0-9A-Fa-f:]+\])(:[0-9]{1,5})?$|^http://(127\.0\.0\.1|localhost)(:[0-9]{1,5})?$", str(r)):
            sys.exit("build stopped: not a relay's address: %r" % (r,))
    if relays:
        if out.count("connect-src 'none'") != 1:
            sys.exit("build stopped: the policy's connect-src was not found")
        out = out.replace("connect-src 'none'", "connect-src " + " ".join(relays))
    os.makedirs(os.path.join(HERE, "app"), exist_ok=True)
    path = os.path.join(HERE, "app", "Lakay.html")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    sha = hashlib.sha256(out.encode("utf-8")).hexdigest()
    with open(path + ".sha256", "w", encoding="ascii", newline="\n") as f:
        f.write("%s  Lakay.html\n" % sha)
    print("Lakay build %s (%s): app/Lakay.html, %d bytes, SHA-256 %s" % (build, date, len(out.encode("utf-8")), sha))

    # Build 28: the browser's desktop half: Clavis's page carried beside Lakay's, checked by its size and SHA-256
    # (desktop/carry_clavis.py), and Lakay's tabs exactly as make_lakay_tabs.py makes them of the family's tab host
    sys.path.insert(0, os.path.join(HERE, "desktop"))
    import carry_clavis
    import make_lakay_tabs
    bad = carry_clavis.check()
    if bad:
        sys.exit("build stopped: " + bad)
    tabs_path = os.path.join(HERE, "desktop", "lakay_tabs.py")
    if not os.path.exists(tabs_path) or open(tabs_path, encoding="utf-8").read() != make_lakay_tabs.make():
        sys.exit("build stopped: desktop/lakay_tabs.py is not what make_lakay_tabs.py makes; run python3 desktop/make_lakay_tabs.py")
    print("Clavis carried: %s; Lakay's tabs up to date" % json.load(open(os.path.join(HERE, "app", "clavis.json"), encoding="utf-8")).get("build"))

    # The web app (Build 14): the same page, for a website. Its address bar and tabs show the logo, and "Add to Home
    # Screen" (iPhone, iPad, Android) or "Add to Dock" (a Mac) and a browser's "Install" make it an app with the logo.
    # The page and its code are the same; only its policy names three more things, each from its own site only: the
    # pictures beside it (img-src 'self'), its manifest (manifest-src 'self') and its service worker (worker-src 'self'),
    # which keeps the page, the manifest and the icons so that Lakay opens with no connection. Scripts stay limited to
    # the page's own, named by its hash; nothing reaches anywhere else (connect-src 'none').
    web = out
    for old_s, new_s in (("img-src data: blob:;", "img-src data: blob: 'self';"), ("manifest-src 'none';", "manifest-src 'self';"), ("worker-src 'none';", "worker-src 'self';"),
                         ('<link rel="apple-touch-icon" sizes="180x180" href="' + touch + '">', '<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">'),
                         ('<meta name="apple-mobile-web-app-title" content="Lakay">',
                          '<meta name="apple-mobile-web-app-title" content="Lakay">\n<link rel="manifest" href="manifest.json">\n'
                          '<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n'
                          '<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<meta name="lakay-web" content="1">')):
        if web.count(old_s) != 1:
            sys.exit("build stopped: the web page could not be made (%s)" % old_s[:40])
        web = web.replace(old_s, new_s)
    WEB = os.path.join(HERE, "web")
    if os.path.isdir(WEB):
        shutil.rmtree(WEB)
    os.makedirs(WEB)
    with open(os.path.join(WEB, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(web)
    icons = {"apple-touch-icon.png": "web-tile-180.png", "icon-192.png": "web-coin-192.png", "icon-512.png": "web-coin-512.png",
             "icon-maskable-192.png": "web-maskable-192.png", "icon-maskable-512.png": "web-maskable-512.png", "favicon.ico": "web-favicon.ico"}
    for dst, src in icons.items():
        shutil.copyfile(os.path.join(MARK, src), os.path.join(WEB, dst))
    manifest = {
        "name": "Lakay", "short_name": "Lakay", "description": "The store's own books: the register, inventory, reports and the team, sealed on each device.",
        "id": "./", "start_url": "./", "scope": "./", "display": "standalone", "orientation": "any", "lang": "en",
        "background_color": "#f5f4f8", "theme_color": "#f5f4f8",
        "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                  {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                  {"src": "icon-maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
                  {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
    # manifest.json, not .webmanifest (Build 15): every web host serves .json with a type browsers accept
    with open(os.path.join(WEB, "manifest.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False); f.write("\n")
    kept = ["./", "index.html", "manifest.json"] + sorted(icons)
    with open(os.path.join(SRC, "web", "sw.js"), encoding="utf-8") as f:
        sw = f.read().replace('"/*@@CACHE@@*/"', json.dumps("lakay-web-" + build)).replace('"/*@@FILES@@*/"', json.dumps(kept))
    if "@@" in sw:
        sys.exit("build stopped: a placeholder was left in the service worker")
    with open(os.path.join(WEB, "sw.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write(sw)
    wsha = hashlib.sha256(web.encode("utf-8")).hexdigest()
    with open(os.path.join(WEB, "index.html.sha256"), "w", encoding="ascii", newline="\n") as f:
        f.write("%s  index.html\n" % wsha)
    print("Lakay web app %s: web/ (index.html %d bytes, SHA-256 %s; manifest, service worker, %d icons)" % (build, len(web.encode("utf-8")), wsha, len(icons)))
    # Build 32: Clavis in the web app (her choice, 24 December 2026: "Clavis in the web zip"). Clavis's own website copy, as Clavis's
    # tools make it for its website: its page as index.html, its keeper, its manifest and its icons (desktop/carry_clavis.py, each
    # checked above against app/clavis.json), in a folder of its own beside Lakay's page, web/clavis/. Lakay's page opens it in a new
    # tab of the browser (src/js/32-browser.js); Clavis's keeper keeps it for use with no connection, in a keep of its own, and
    # Lakay's keeper leaves the folder alone (src/web/sw.js). Nothing is written into Clavis's files.
    clavis_web = [("index.html", os.path.join(HERE, "app", "clavis.html"))] + carry_clavis.web_files()
    for name, src in clavis_web:
        dst = os.path.join(WEB, "clavis", *name.split("/"))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(src, dst)
    print("Clavis in the web app: web/clavis/ (its page, %d bytes, and %d files of its website copy)"
          % (os.path.getsize(os.path.join(WEB, "clavis", "index.html")), len(clavis_web) - 1))

    # The web app, ready to upload to the owner's own website (Build 15): builds/Lakay-Web.zip holds a "lakay" folder
    # and a note on putting it online. The same input always makes the same zip (fixed times), so a build that changes
    # nothing changes nothing here.
    with open(os.path.join(HERE, "release", "readme", "READ ME FIRST (web).txt"), encoding="utf-8") as f:
        note = f.read().replace("@@BUILD@@", build).replace("@@DATE@@", date).replace("@@SHA@@", wsha)
    # Build 32: and Clavis's page beside it, by its build and its SHA-256, as app/clavis.json names them (checked above)
    cmeta = json.load(open(os.path.join(HERE, "app", "clavis.json"), encoding="utf-8"))
    note = note.replace("@@CLAVIS_BUILD@@", str(cmeta["build"])).replace("@@CLAVIS_SHA@@", str(cmeta["sha256"]))
    if "@@" in note:
        sys.exit("build stopped: a placeholder was left in the web app's note")
    os.makedirs(os.path.join(HERE, "builds"), exist_ok=True)
    zpath = os.path.join(HERE, "builds", "Lakay-Web.zip")
    stamp = tuple(int(x) for x in date.split("-")) + (12, 0, 0)
    def put(z, name, data):
        zi = zipfile.ZipInfo(name, date_time=stamp)
        zi.compress_type = zipfile.ZIP_DEFLATED
        zi.external_attr = 0o644 << 16
        z.writestr(zi, data, compresslevel=9)
    with zipfile.ZipFile(zpath, "w") as z:
        put(z, "READ ME FIRST (web).txt", note.replace("\n", "\r\n").encode("utf-8"))
        for name in ["index.html", "manifest.json", "sw.js"] + sorted(icons):
            with open(os.path.join(WEB, name), "rb") as f:
                put(z, "lakay/" + name, f.read())
        # Build 32: Clavis's folder inside Lakay's, uploaded with it
        for name, src in clavis_web:
            with open(os.path.join(WEB, "clavis", *name.split("/")), "rb") as f:
                put(z, "lakay/clavis/" + name, f.read())
    print("Lakay web app %s: builds/Lakay-Web.zip, %d bytes, ready to upload" % (build, os.path.getsize(zpath)))


def js_text(value):
    """A value as a JavaScript literal that is safe inside the page's one script: no "<" (so no closing tag and no comment can
    begin), and the two line separators that older engines refuse inside a string, escaped."""
    s = json.dumps(value, ensure_ascii=False)
    return s.replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


LANG_MORE = ("es", "pt", "it", "nl", "de")


def langs_of(info):
    """The languages this build offers (build.json "langs"): English, French and Kreyòl always, then those of the five newer ones
    (Build 41) that are listed, in the family's order. A file in src/lang that is not listed is a draft, and stays out of the page."""
    ls = info.get("langs") or ["en", "fr", "ht"]
    if (not isinstance(ls, list) or ls[:3] != ["en", "fr", "ht"] or len(set(ls)) != len(ls)
            or any(l not in LANG_MORE for l in ls[3:]) or ls[3:] != [l for l in LANG_MORE if l in ls[3:]]):
        sys.exit("build stopped: langs in build.json must be en, fr and ht, then some of es, pt, it, nl and de, in that order")
    return ls


def lang_files(info):
    """The words of each newer language build.json offers (Build 41), from src/lang/<code>.json: every line has the English it was
    made from in src/lang/source.json, the same blanks ({n}, {name}) as that English, and nothing that could become code or reach
    out of the page."""
    more, ls = {}, langs_of(info)[3:]
    if not ls:
        return more
    with open(os.path.join(SRC, "lang", "source.json"), encoding="utf-8") as f:
        src = json.load(f)
    if not isinstance(src, dict):
        sys.exit("build stopped: src/lang/source.json is not a table of lines")
    def blanks(s):
        return sorted(re.findall(r"\{(\w+)\}", s))
    for l in ls:
        p = os.path.join(SRC, "lang", l + ".json")
        if not os.path.isfile(p):
            sys.exit("build stopped: build.json offers %s, but src/lang/%s.json is not there" % (l, l))
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        if not isinstance(d, dict) or not d:
            sys.exit("build stopped: src/lang/%s.json is not a table of lines" % l)
        for k, v in d.items():
            if not re.match(r"^[A-Za-z0-9_.:-]{1,80}$", k):
                sys.exit("build stopped: a line in src/lang/%s.json has a name that does not belong: %r" % (l, k[:80]))
            if not isinstance(v, str) or not v.strip():
                sys.exit("build stopped: the line %s in src/lang/%s.json is empty" % (k, l))
            if not isinstance(src.get(k), str):
                sys.exit("build stopped: the line %s in src/lang/%s.json has no English in src/lang/source.json" % (k, l))
            if blanks(v) != blanks(src[k]):
                sys.exit("build stopped: the blanks of the line %s in src/lang/%s.json differ from its English" % (k, l))
            if (re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", v) or re.search(r"<\s*/?\s*script", v, re.I) or "@@" in v
                    or re.search(r"https?://", v) or "claude.ai" in v or "claudeusercontent" in v):
                sys.exit("build stopped: the line %s in src/lang/%s.json holds something that does not belong" % (k, l))
        more[l] = d
    return more


def us_file():
    """Build 45: English (US), from src/lang/en-US.json: spell, each British word (in small letters) with its American spelling, and
    phrases, a few words with what the United States says instead, each made of letters, spaces, hyphens and apostrophes alone."""
    with open(os.path.join(SRC, "lang", "en-US.json"), encoding="utf-8") as f:
        d = json.load(f)
    spell, phrases = d.get("spell") if isinstance(d, dict) else None, d.get("phrases") if isinstance(d, dict) else None
    if not isinstance(spell, dict) or not spell or not isinstance(phrases, list):
        sys.exit("build stopped: src/lang/en-US.json holds no spellings")
    for k, v in spell.items():
        if not (isinstance(v, str) and re.match(r"^[a-z]{2,40}$", k) and re.match(r"^[a-z]{2,40}$", v)) or k == v:
            sys.exit("build stopped: %r in src/lang/en-US.json is not a word with its American spelling" % (k[:40],))
    for pair in phrases:
        if not (isinstance(pair, list) and len(pair) == 2 and
                all(isinstance(x, str) and re.match(r"^[A-Za-z][A-Za-z '\-]{0,78}[A-Za-z]$", x) for x in pair)):
            sys.exit("build stopped: a phrase in src/lang/en-US.json is not two plain phrases: %r" % (pair,))
    return {"spell": spell, "phrases": phrases}


def terms_parts(info):
    """The licence, the notices and the terms, checked: the licence and the notices are what their scripts write; the terms have every text in
    the three languages, with the same blanks ({contact}, {age}) in each; their plain words of the licence are the licence's own
    IN PLAIN WORDS, line for line; and nothing in them could become code or a remote script."""
    sys.dont_write_bytecode = True
    sys.path.insert(0, os.path.join(HERE, "release", "licence"))
    import make_licence
    with open(os.path.join(HERE, "LICENCE.txt"), encoding="utf-8") as f:
        licence = f.read()
    if licence != make_licence.render("lakay"):
        sys.exit("build stopped: LICENCE.txt is not what release/licence/make_licence.py writes (run it, then build again)")
    import make_notices
    with open(os.path.join(HERE, "THIRD_PARTY_NOTICES.txt"), encoding="utf-8") as f:
        notices = f.read()
    if notices != make_notices.render():
        sys.exit("build stopped: THIRD_PARTY_NOTICES.txt is not what release/licence/make_notices.py writes (run it, then build again)")
    with open(os.path.join(SRC, "terms", "terms.json"), encoding="utf-8") as f:
        terms = json.load(f)
    contact = str(info.get("contact") or "").strip()
    if len(contact) > 200 or re.search(r"[<>\"\\]", contact):
        sys.exit("build stopped: the contact in build.json is not plain words, an email address or a web page")
    terms["contact"] = contact

    def blanks(s):
        return sorted(re.findall(r"\{[a-z]+\}", s))
    langs = langs_of(info)
    def texts(o, where):
        if not (isinstance(o, dict) and all(isinstance(o.get(l), str) and o[l].strip() for l in langs)):
            sys.exit("build stopped: the terms miss a language at %s" % where)
        for l in langs[1:]:
            if blanks(o[l]) != blanks(o["en"]):
                sys.exit("build stopped: the terms' blanks differ in %s at %s" % (l, where))
        if set(blanks(o["en"])) - {"{contact}", "{age}"}:
            sys.exit("build stopped: an unknown blank in the terms at %s" % where)
    texts(terms.get("version"), "version")
    for part, keys in (("short", ("t", "b")), ("terms", ("h", "b")), ("privacy", ("h", "b"))):
        if not terms.get(part):
            sys.exit("build stopped: the terms have no %s" % part)
        for i, x in enumerate(terms[part]):
            for k in keys:
                texts(x.get(k), "%s %d %s" % (part, i + 1, k))
    for i, x in enumerate(terms.get("licence") or []):
        texts(x, "licence %d" % (i + 1))
    plain, on = [], False
    for line in licence.split("\n"):
        if line.strip() == "IN PLAIN WORDS":
            on = True
        elif on and line.startswith("  \u2022 "):
            plain.append(line[4:].strip())
        elif on and line.startswith("    ") and plain:
            plain[-1] += " " + line.strip()
        elif on and plain and line.strip():
            break
    if plain != [x["en"] for x in terms.get("licence") or []]:
        sys.exit("build stopped: the terms' plain words of the licence are not the licence's own IN PLAIN WORDS")
    every = json.dumps(terms, ensure_ascii=False) + licence + notices
    if re.search(r"<\s*/?\s*script", every, re.I) or "claude.ai" in every or "claudeusercontent" in every or "@@" in every:
        sys.exit("build stopped: the terms, the licence or the notices hold something that does not belong")
    return licence, notices, terms


def write_terms_texts(terms, langs=("en", "fr", "ht")):
    """TERMS.txt and PRIVACY.txt beside LICENCE.txt, laid out as Ingenium's: the name, the title, the version and the maker, a
    rule, then each section, its heading in capitals and its words wrapped at 76 characters. In English, which applies; the last
    lines name the other languages the build offers (Build 41)."""
    import textwrap
    contact = terms.get("contact") or "the contact shown in Lakay, in About, Terms and privacy"
    names = {"fr": "French", "ht": "Kreyòl", "es": "Spanish", "pt": "Portuguese (Brazil)", "it": "Italian", "nl": "Dutch", "de": "German"}
    others = [names[l] for l in langs if l != "en"]
    also = ", ".join(others[:-1]) + " and " + others[-1]
    def fill(s):
        s = s.replace("{contact}", contact).replace("{age}", "the age the lawyer sets")
        return textwrap.fill(s, width=76, break_long_words=False, break_on_hyphens=False)
    for name, title, part in (("TERMS.txt", "TERMS OF USE", "terms"), ("PRIVACY.txt", "PRIVACY NOTICE", "privacy")):
        out = ["LAKAY", title, "%s. Made by Yannie D. Forest." % terms["version"]["en"], "", "=" * 76, ""]
        for x in terms[part]:
            out += [x["h"]["en"].upper(), "", fill(x["b"]["en"]), ""]
        out += ["=" * 76, fill("In Lakay, these texts are also given in %s. If a translation ever differs from this English text, the English applies. Copyright (c) 2026 Yannie D. Forest. All rights reserved. See LICENCE.txt." % also)]
        text = "\n".join(out).rstrip("\n") + "\n"
        if max(len(l) for l in text.split("\n")) > 76:
            sys.exit("build stopped: a line of %s is longer than 76 characters" % name)
        with open(os.path.join(HERE, name), "w", encoding="utf-8", newline="\n") as f:
            f.write(text)


if __name__ == "__main__":
    main()
