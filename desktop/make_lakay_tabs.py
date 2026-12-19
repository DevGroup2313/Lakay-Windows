# LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
"""Build 28 · Lakay's tabs (desktop/lakay_tabs.py), written from the family's tab host (desktop/ing_tabs.py, as Ingenium 8.59 carries it,
itself written by Ingenium's make_ing_tabs.py from Clavis's own host and tested there on GitHub's Macs and Windows computers).

One thing is Lakay's own: each person at the till keeps their own sites (their sign ins, their cookies), as the owner chose on
17 December 2026. The family's host keeps one profile for all its tabs; Lakay's keeps one for each person, named by a fingerprint of
the store and the person (never their name), which the program sets (lakay_web.set_who) before any of that person's tabs opens:
  - Windows: the tabs' WebView2 profile, "LakayWeb" followed by the fingerprint (a private tab stays InPrivate, as in the family's);
  - the Mac (macOS 14 and later): a data store of its own for each person; before macOS 14, where WebKit has no store of its own to
    give, a person's sites are kept in memory only, for the sitting, and never in the computer's shared store.
Nothing else of the family's host is changed. Each change below must be found exactly once, or nothing is written.

    python3 desktop/make_lakay_tabs.py            (writes desktop/lakay_tabs.py; --check: fails if it is not up to date)"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "ing_tabs.py")
OUT = os.path.join(HERE, "lakay_tabs.py")

CHANGES = [
    ('"""ING_TABS · the browser\'s tabs, for any app of the family (written by make_ing_tabs.py from the family\'s own tab host; do not edit by hand).',
     '"""LAKAY_TABS · Lakay\'s tabs, written by desktop/make_lakay_tabs.py from the family\'s tab host (ing_tabs.py); do not edit by hand.\n'
     'Lakay\'s own: a profile for each person at the till (PROFILE, profile_tag).'),
    ("CLEAR_PAGE = True\n",
     "CLEAR_PAGE = True\n\n"
     "# Lakay (Build 28): each person keeps their own sites; their profile is named by a fingerprint (lakay_web.set_who), never their name\n"
     "PROFILE = {\"who\": \"\"}\n\n\n"
     "def profile_tag():\n"
     "    w = re.sub(r\"[^A-Za-z0-9]\", \"\", str(PROFILE.get(\"who\") or \"\"))[:24]\n"
     "    return (\"_\" + w) if w else \"\"\n"),
    ('                    opts.ProfileName = APP_NAME + "Web"\n',
     '                    opts.ProfileName = APP_NAME + "Web" + profile_tag()\n'),
    ('    if "store" in _MAC:\n        return _MAC["store"]\n',
     '    if "store" in _MAC and _MAC.get("store_who") == profile_tag():\n        return _MAC["store"]\n'),
    ('            path = os.path.join(storage_dir(), "tabs_store_id.txt")\n',
     '            path = os.path.join(storage_dir(), "tabs_store_id%s.txt" % profile_tag())\n'),
    ('    if store is None:\n        store = WebKit.WKWebsiteDataStore.defaultDataStore()\n    _MAC["store"], _MAC["store_own"] = store, own\n',
     '    if store is None:\n'
     '        # Lakay: before macOS 14 a person\'s sites are kept in memory only, never in the computer\'s shared store\n'
     '        store = WebKit.WKWebsiteDataStore.nonPersistentDataStore() if profile_tag() else WebKit.WKWebsiteDataStore.defaultDataStore()\n'
     '    _MAC["store"], _MAC["store_own"], _MAC["store_who"] = store, own, profile_tag()\n'),
]


def make():
    s = open(SRC, encoding="utf-8").read()
    for old, new in CHANGES:
        n = s.count(old)
        if n != 1:
            sys.exit("make_lakay_tabs: expected one of %r in ing_tabs.py, found %d; nothing written" % (old[:80], n))
        s = s.replace(old, new)
    return s


if __name__ == "__main__":
    out = make()
    if "--check" in sys.argv:
        have = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
        if have != out:
            sys.exit("make_lakay_tabs: desktop/lakay_tabs.py is not the one ing_tabs.py makes; run python3 desktop/make_lakay_tabs.py")
        print("make_lakay_tabs: desktop/lakay_tabs.py is up to date")
    else:
        with open(OUT, "w", encoding="utf-8", newline="\n") as f:
            f.write(out)
        print("make_lakay_tabs: wrote desktop/lakay_tabs.py (%d lines)" % out.count("\n"))
