# LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
"""Build 28 · Clavis, the family's search engine, carried in Lakay: its own page, exactly as Clavis's own repository publishes it, laid in
app/clavis.html with app/clavis.json naming its build, its size and its SHA-256. The desktop program (lakay_web.py) serves it only when
both match; build.py checks them at every build. Nothing is written into Clavis's page.

Build 32 · and, for the web app, the rest of Clavis's website copy, as Clavis's own tools make it for its website (tools/make_apps.py in
Clavis's repository): its keeper (sw.js), its manifest (platforms/web/manifest.webmanifest, with Clavis's name and colour from its
app.json) and its icons (icons/), with Clavis's own notices (THIRD_PARTY_NOTICES.txt), which Clavis's page says lie beside it, laid in
app/clavis-web/ and each named in app/clavis.json ("web") by its SHA-256. build.py puts them, with Clavis's page as index.html, in the
web app's folder clavis/. Nothing is written into them either.

    python3 desktop/carry_clavis.py <path to Clavis's clavis.html> "<its build, as Clavis names it>"     (lays it in app/, the rest of
                                                                                                    its website copy in app/clavis-web/,
                                                                                                    and the THIRD_PARTY_NOTICES.txt
                                                                                                    beside it in
                                                                                                    release/licence/third_party/clavis.txt)
    python3 desktop/carry_clavis.py --check                                                         (fails if they differ)"""
import hashlib
import json
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, "..", "app")
WEB = os.path.join(APP, "clavis-web")


def sha(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def on_disk():
    """every file in app/clavis-web/, by its name in the web app's folder clavis/ (icons/seal-32.png)"""
    found = []
    for root, dirs, files in os.walk(WEB):
        for fn in files:
            found.append(os.path.relpath(os.path.join(root, fn), WEB).replace(os.sep, "/"))
    return sorted(found)


def web_files():
    """Build 32: the rest of Clavis's website copy, as app/clavis.json names it: [(its name in the web app's folder clavis/, its path)]"""
    meta = json.load(open(os.path.join(APP, "clavis.json"), encoding="utf-8"))
    return [(name, os.path.join(WEB, *name.split("/"))) for name in sorted(meta.get("web") or {})]


def check():
    try:
        meta = json.load(open(os.path.join(APP, "clavis.json"), encoding="utf-8"))
        data = open(os.path.join(APP, "clavis.html"), "rb").read()
    except Exception as e:
        return "Clavis's page or its check is missing in app/ (%s)" % e
    if len(data) != int(meta.get("size", -1)) or hashlib.sha256(data).hexdigest() != str(meta.get("sha256", "")).lower():
        return "app/clavis.html is not the page app/clavis.json names"
    if not data.lstrip()[:15].lower().startswith(b"<!doctype html"):
        return "app/clavis.html is not a page"
    # Build 32: the rest of its website copy, each file the one app/clavis.json names, and nothing else beside them
    web = meta.get("web")
    if not isinstance(web, dict) or any(n not in web for n in ("sw.js", "manifest.webmanifest", "THIRD_PARTY_NOTICES.txt")):
        return "app/clavis.json names no website copy of Clavis (carry Clavis again with desktop/carry_clavis.py)"
    if on_disk() != sorted(web):
        return "app/clavis-web/ does not hold exactly the files app/clavis.json names"
    for name, path in web_files():
        if sha(path) != str(web[name]).lower():
            return "app/clavis-web/%s is not the file app/clavis.json names" % name
    # the keeper is the one made with this page: its keep carries the page's own fingerprint, and every file it keeps is there
    keeper = open(os.path.join(WEB, "sw.js"), encoding="utf-8").read()
    fp = re.search(r'CACHE = NAME \+ "-([0-9a-f]{10})"', keeper)
    if not fp or data.count(fp.group(1).encode("ascii")) < 1:
        return "app/clavis-web/sw.js is not the keeper made with app/clavis.html"
    shell = re.search(r"const SHELL = \[([^\]]*)\]", keeper)
    keeps = re.findall(r'"([^"]+)"', shell.group(1)) if shell else []
    if not keeps or any(k not in ("./", "index.html") and k not in web for k in keeps):
        return "Clavis's keeper keeps a file its website copy does not hold"
    try:
        man = json.load(open(os.path.join(WEB, "manifest.webmanifest"), encoding="utf-8"))
    except Exception as e:
        return "app/clavis-web/manifest.webmanifest is not a manifest (%s)" % e
    if man.get("name") != "Clavis" or "@@" in json.dumps(man) or any(i.get("src") not in web for i in man.get("icons", [])):
        return "Clavis's manifest is not filled in, or names an icon its website copy does not hold"
    return ""


def lay_web(clavis_dir):
    """Build 32: the rest of Clavis's website copy, from Clavis's repository (the folder of its page), as its tools/make_apps.py makes it
    for its website: its keeper and its icons copied, its manifest filled with the two names it asks for (@@NAME@@ and @@BG@@, as
    make_apps.py's ident() gives them), and Clavis's own notices beside them, as its page says. Returns {name: SHA-256}."""
    keeper = os.path.join(clavis_dir, "sw.js")
    template = os.path.join(clavis_dir, "platforms", "web", "manifest.webmanifest")
    icons = os.path.join(clavis_dir, "icons")
    app_json = os.path.join(clavis_dir, "app.json")
    notices = os.path.join(clavis_dir, "THIRD_PARTY_NOTICES.txt")
    for need in (keeper, template, icons, app_json, notices):
        if not os.path.exists(need):
            sys.exit("carry_clavis: %s must lie in Clavis's repository beside its page (its website copy is made from it)" % need)
    a = json.load(open(app_json, encoding="utf-8"))
    tok = {"NAME": a["name"], "BG": a.get("background", "#f5f2ea")}

    def fill(m):
        if m.group(1) not in tok:
            sys.exit("carry_clavis: Clavis's manifest asks for @@%s@@, which this script does not fill" % m.group(1))
        return tok[m.group(1)]
    manifest = re.sub(r"@@([A-Z_]+)@@", fill, open(template, encoding="utf-8").read())
    if os.path.isdir(WEB):
        shutil.rmtree(WEB)
    os.makedirs(os.path.join(WEB, "icons"))
    shutil.copyfile(keeper, os.path.join(WEB, "sw.js"))
    shutil.copyfile(notices, os.path.join(WEB, "THIRD_PARTY_NOTICES.txt"))
    with open(os.path.join(WEB, "manifest.webmanifest"), "w", encoding="utf-8", newline="\n") as f:
        f.write(manifest)
    for fn in sorted(os.listdir(icons)):
        if not fn.startswith(".") and os.path.isfile(os.path.join(icons, fn)):
            shutil.copyfile(os.path.join(icons, fn), os.path.join(WEB, "icons", fn))
    return {name: sha(os.path.join(WEB, *name.split("/"))) for name in on_disk()}


if __name__ == "__main__":
    if sys.argv[1:2] == ["--check"]:
        bad = check()
        if bad:
            sys.exit("carry_clavis: " + bad)
        print("carry_clavis: app/clavis.html and app/clavis-web/ are the page and the website copy app/clavis.json names")
        sys.exit(0)
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src, build = sys.argv[1], sys.argv[2].strip()
    data = open(src, "rb").read()
    if not data.lstrip()[:15].lower().startswith(b"<!doctype html") or b"Clavis" not in data[:20000]:
        sys.exit("carry_clavis: %s does not look like Clavis's page" % src)
    os.makedirs(APP, exist_ok=True)
    shutil.copyfile(src, os.path.join(APP, "clavis.html"))
    web = lay_web(os.path.dirname(os.path.abspath(src)))
    meta = {"build": build, "size": len(data), "sha256": hashlib.sha256(data).hexdigest(), "web": web}
    with open(os.path.join(APP, "clavis.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(meta, f, indent=1)
        f.write("\n")
    print("carry_clavis: %s, %d bytes, SHA-256 %s, laid in app/clavis.html" % (build, meta["size"], meta["sha256"]))
    print("carry_clavis: its website copy (%d files: its keeper, its manifest, its notices, %d icons) laid in app/clavis-web/"
          % (len(web), len([n for n in web if n.startswith("icons/")])))
    bad = check()
    if bad:
        sys.exit("carry_clavis: " + bad)
    # Clavis's own notices travel with its page (release/licence/make_notices.py gives them whole in THIRD_PARTY_NOTICES.txt)
    notes = os.path.join(os.path.dirname(os.path.abspath(src)), "THIRD_PARTY_NOTICES.txt")
    if not os.path.isfile(notes):
        sys.exit("carry_clavis: Clavis's THIRD_PARTY_NOTICES.txt must lie beside its page; then run release/licence/make_notices.py")
    shutil.copyfile(notes, os.path.join(HERE, "..", "release", "licence", "third_party", "clavis.txt"))
    print("carry_clavis: Clavis's notices laid in release/licence/third_party/clavis.txt; now run python3 -I release/licence/make_notices.py")
