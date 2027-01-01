# Lakay's editions

Every build of Lakay is made into every edition below, in the same session (the working rule "Every edition follows every build",
CLAUDE.md). The release that makes a build writes each row's new build here. A row marked waiting is not done, and the build is not
called complete while it waits.

| Edition | Where it lives | Devices | Build | Made by | Checked by |
| --- | --- | --- | --- | --- | --- |
| Lakay for Windows | Lakay-Windows: `app/Lakay.html` (the page), `builds/Lakay-Windows-Setup.exe`, each build's page under Actions (Artifacts) and the Releases page | Windows 10 and 11 | 45 (1 January 2027) | `python3 build.py`, then `.github/workflows/windows.yml`: the program, its installer, installed and removed on GitHub's Windows computer, scanned by Microsoft Defender, published by `release/publish.py` | `tests/t_build*.js` and `tests/t_web_host.py`; the workflow's own checks; the file downloads from Releases |
| Lakay for the Mac | Lakay-Mac: `builds/Lakay-Mac-Apple-Silicon.zip` and `builds/Lakay-Mac-Intel.zip`, each build's page under Actions and the Releases page | Mac (Apple silicon and Intel) | 45 (1 January 2027) | `python3 release/device_repos.py mac <clone of Lakay-Mac>` (the same page and program as Windows), then its `mac.yml` | the workflow's own checks; each file downloads from Releases |
| Lakay for iPhone, iPad and Fire | Lakay-Apps: `builds/Lakay-iPhone-iPad.ipa` and `builds/Lakay-Android-Fire.apk`, each build's page under Actions and the Releases page | iPhone and iPad; the Fire tablet and other Android tablets | 45 (1 January 2027) | `python3 release/device_repos.py apps <clone of Lakay-Apps>`, then its `ios.yml` and `fire.yml`. The Fire app is signed with a key made for that build, so the earlier app is removed before the new one is installed; Lakay asks for a sealed backup of the books first | the workflows' own checks; each file downloads from Releases |
| The web app | Lakay-Windows: the folder `web/` and `builds/Lakay-Web.zip` (with Clavis in `clavis/`), for the owner's own website | any browser, at an address that begins with https:// | 45 (1 January 2027) | `python3 build.py` | `tests/t_build*.js`; `tests/t_web_host.py` |
| The copy in Ingenium's app library | Ingenium-Mac-Mini: `source/build/apps/builtin/lakay.html.gz` and its line in `builtin.json`, carried by Ingenium's master edition only (Lakay is the owner's own app) | inside Ingenium on every device | 44 (27 December 2026): waiting for Ingenium's next release after Lakay 45 | in Ingenium's repository, `python3 -I source/build/apps/update_builtin.py <Lakay's app/Lakay.html>`, then Ingenium's release | Ingenium's checks (the copy's length and fingerprint) |

Lakay has no full, gift or demo edition, no public sample and no committee demo: none has been asked for. If the owner asks for one,
it is added here as its own row and made with every build from then on.
