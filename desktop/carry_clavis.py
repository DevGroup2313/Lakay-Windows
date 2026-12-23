# LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
"""Build 28 · Clavis, the family's search engine, carried in Lakay: its own page, exactly as Clavis's own repository publishes it, laid in
app/clavis.html with app/clavis.json naming its build, its size and its SHA-256. The desktop program (lakay_web.py) serves it only when
both match; build.py checks them at every build. Nothing is written into Clavis's page.

    python3 desktop/carry_clavis.py <path to Clavis's clavis.html> "<its build, as Clavis names it>"     (lays it in app/, and the
                                                                                                    THIRD_PARTY_NOTICES.txt beside it in
                                                                                                    release/licence/third_party/clavis.txt)
    python3 desktop/carry_clavis.py --check                                                         (fails if they differ)"""
import hashlib
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, "..", "app")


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
    return ""


if __name__ == "__main__":
    if sys.argv[1:2] == ["--check"]:
        bad = check()
        if bad:
            sys.exit("carry_clavis: " + bad)
        print("carry_clavis: app/clavis.html is the page app/clavis.json names")
        sys.exit(0)
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src, build = sys.argv[1], sys.argv[2].strip()
    data = open(src, "rb").read()
    if not data.lstrip()[:15].lower().startswith(b"<!doctype html") or b"Clavis" not in data[:20000]:
        sys.exit("carry_clavis: %s does not look like Clavis's page" % src)
    os.makedirs(APP, exist_ok=True)
    shutil.copyfile(src, os.path.join(APP, "clavis.html"))
    meta = {"build": build, "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    with open(os.path.join(APP, "clavis.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(meta, f, indent=1)
        f.write("\n")
    print("carry_clavis: %s, %d bytes, SHA-256 %s, laid in app/clavis.html" % (build, meta["size"], meta["sha256"]))
    # Clavis's own notices travel with its page (release/licence/make_notices.py gives them whole in THIRD_PARTY_NOTICES.txt)
    notes = os.path.join(os.path.dirname(os.path.abspath(src)), "THIRD_PARTY_NOTICES.txt")
    if not os.path.isfile(notes):
        sys.exit("carry_clavis: Clavis's THIRD_PARTY_NOTICES.txt must lie beside its page; then run release/licence/make_notices.py")
    shutil.copyfile(notes, os.path.join(HERE, "..", "release", "licence", "third_party", "clavis.txt"))
    print("carry_clavis: Clavis's notices laid in release/licence/third_party/clavis.txt; now run python3 -I release/licence/make_notices.py")
