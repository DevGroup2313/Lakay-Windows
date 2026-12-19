/*
   EMPORIUM  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
   NO LICENCE IS GRANTED. See LICENCE.txt.
   Emporium's Fire tablet shell: Ingenium 6.0's Android shell (source/shells/android), with its
   package renamed, built by GitHub (.github/workflows/fire.yml) with Emporium's page in assets/.
*/
/*
   INGENIUM  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
   NO LICENCE IS GRANTED. See LICENCE.txt.

   THE ANDROID SHELL THAT FABRICA FILLS (Ingenium 6.0).
   One compiled activity serves every app Fabrica ships as an APK: Fabrica
   writes the app's own page into assets/, names it in assets/shell.json, writes
   the manifest (the app's id, name, version and icon) and signs the package on
   the device. Nothing here is particular to one app, so this file is compiled
   once (build_dex.sh) and the same classes.dex rides inside Ingenium's page.

   Taken from the Forge's Fire shell (forge-fire, MainActivity.java), which has
   run on the owner's Fire tablet, with three changes:
   - SAVING, ONE AT A TIME. The Forge kept a single pending file: five saves
     asked for at once each overwrote the one before while Android stacked five
     Save dialogs, so names and contents crossed. Here each save waits in a
     queue and the next dialog opens only when the one before has closed.
   - The page is served from assets/ at https://appassets.androidplatform.net,
     the Forge's own address (so an app made here keeps the work of an app made
     by the Forge or GitHub), by this file alone, without androidx.
   - Which page, which colour and which bridges come from assets/shell.json.
*/
package app.emporium.shell;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.provider.Settings;
import android.text.TextUtils;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.ConsoleMessage;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class ShellActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String PREFIX = "/assets/";
    static final String TAG = "EmporiumShell";

    private WebView web;
    private String page = "index.html";
    private int background = Color.WHITE;
    private final ArrayList<String> bridges = new ArrayList<String>();

    private ValueCallback<Uri[]> filePathCallback;
    private static final int FILE_CHOOSER_REQUEST = 4711;
    private static final int SAVE_FILE_REQUEST = 4712;
    private static final int MIC_REQUEST = 4713;
    private PermissionRequest pendingMic;

    /* the saves waiting their turn: {name, mime, base64}; the first one is the one whose dialog is open */
    private final ArrayList<String[]> saves = new ArrayList<String[]>();
    private boolean saveOpen = false;

    private static final long CLIPBOARD_WAIT_MS = 1000;
    private boolean pageTest = false;
    private boolean pageTestSent = false;

    /* Build 28: Lakay's own browser view, over the app (LakayBrowser, below) */
    private FrameLayout root;
    private LakayBrowser browser;
    private boolean pageNight = false;
    private String pageLang = "en";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        readConfig();
        pageTest = getIntent() != null && getIntent().getBooleanExtra("emporium_pagetest", false);
        try {
            Window w = getWindow();
            if (Build.VERSION.SDK_INT >= 21) w.setStatusBarColor(background);
        } catch (Throwable ignored) {
        }

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setBackgroundColor(background);

        // only the app's own page, served from inside the package, can reach these
        ShellBridge bridge = new ShellBridge();
        for (int i = 0; i < bridges.size(); i++) web.addJavascriptInterface(bridge, bridges.get(i));

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    @Override public void run() {
                        boolean wantsMic = false;
                        for (String r : request.getResources()) {
                            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) wantsMic = true;
                        }
                        if (wantsMic && Build.VERSION.SDK_INT >= 23
                                && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                            if (pendingMic != null) { try { pendingMic.deny(); } catch (Exception e) { } }
                            pendingMic = request;
                            requestPermissions(new String[]{ Manifest.permission.RECORD_AUDIO }, MIC_REQUEST);
                            return;
                        }
                        request.grant(request.getResources());
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                try {
                    Intent intent = params.createIntent();
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                String line = m.message();
                if (line != null && line.startsWith("INGENIUM_SELFTEST")) Log.i("IngeniumPage", line);
                else Log.i(TAG, m.messageLevel() + " " + line + " (" + m.lineNumber() + ")");
                return true;
            }
        });

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (u == null || !HOST.equals(u.getHost())) return null;
                return asset(u.getPath());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (u == null) return false;
                if (HOST.equals(u.getHost())) return false;
                String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
                if (scheme.equals("http") || scheme.equals("https")) {
                    // Build 28: other sites open in Lakay's own browser view, over the app, never in the app's page
                    openBrowser(u.toString(), pageNight, pageLang, false);
                    return true;
                }
                if (scheme.equals("mailto") || scheme.equals("tel")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                    return true;
                }
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (pageTest && !pageTestSent) {
                    pageTestSent = true;
                    new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                        @Override public void run() { web.evaluateJavascript(PAGE_TEST_JS, null); }
                    }, 6000);
                }
            }
        });

        // an <a download> of a blob or data address: its bytes are read in the page and saved here
        web.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String disposition, String mime, long length) {
                if (url == null) return;
                String name = guessName(disposition, url, mime);
                if (url.startsWith("data:")) {
                    int comma = url.indexOf(',');
                    if (comma < 0) return;
                    String head = url.substring(5, comma);
                    String body = url.substring(comma + 1);
                    String b64;
                    if (head.endsWith(";base64")) b64 = body;
                    else {
                        try { b64 = Base64.encodeToString(Uri.decode(body).getBytes("UTF-8"), Base64.NO_WRAP); }
                        catch (Exception e) { return; }
                    }
                    queueSave(name, mime, b64);
                } else if (url.startsWith("blob:")) {
                    String js = "(function(){fetch(" + JSONObject.quote(url) + ").then(function(r){return r.blob();}).then(function(b){"
                        + "var f=new FileReader();f.onload=function(){var s=String(f.result);var i=s.indexOf(',');"
                        + "window." + firstBridge() + ".saveFile(" + JSONObject.quote(name) + "," + JSONObject.quote(mime == null ? "" : mime)
                        + ",s.slice(i+1));};f.readAsDataURL(b);});})();";
                    web.evaluateJavascript(js, null);
                } else {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
                }
            }
        });

        // Build 28: window.LakayShell.browse(url, "day"|"night", lang, private), for Lakay's page only
        web.addJavascriptInterface(new LakayBridge(), "LakayShell");

        web.loadUrl("https://" + HOST + PREFIX + page);
        root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
    }

    /* ------------------------------------------- Lakay's own browser view */

    public class LakayBridge {
        @JavascriptInterface
        public boolean browse(final String url, final String look, final String lang, final boolean priv) {
            if (url == null) return false;
            Uri u = Uri.parse(url);
            String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
            if (!scheme.equals("http") && !scheme.equals("https")) return false;
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    pageNight = "night".equals(look);
                    if ("fr".equals(lang) || "ht".equals(lang) || "en".equals(lang)) pageLang = lang;
                    openBrowser(url, pageNight, pageLang, priv);
                }
            });
            return true;
        }
    }

    /* on the UI thread: one view at a time takes each new page of its kind; a private page never opens in an
       ordinary view, nor an ordinary page in a private one */
    private void openBrowser(String url, boolean night, String lang, boolean priv) {
        if (browser != null && (browser.priv != priv || browser.night != night || !browser.lang.equals(lang))) closeBrowser();
        if (browser == null) {
            browser = new LakayBrowser(this, night, lang, priv);
            root.addView(browser, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            paintStatusBar(browser.slab, night);
        }
        browser.load(url);
    }

    private void closeBrowser() {
        if (browser == null) return;
        LakayBrowser b = browser;
        browser = null;
        root.removeView(b);
        b.forget();
        paintStatusBar(background, Color.red(background) * 0.299 + Color.green(background) * 0.587 + Color.blue(background) * 0.114 < 150);
    }

    private void paintStatusBar(int colour, boolean night) {
        try {
            Window w = getWindow();
            if (Build.VERSION.SDK_INT >= 21) w.setStatusBarColor(colour);
            if (Build.VERSION.SDK_INT >= 23) {
                View d = w.getDecorView();
                int f = d.getSystemUiVisibility();
                d.setSystemUiVisibility(night ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR));
            }
        } catch (Throwable ignored) {
        }
    }

    /* Build 28, her words (17 December 2026): "give Lakay its own web browser matching that of Clavis, Ingenium
       and Phaistos with full and exact parity but customised and personalised for the Lakay app and its logo,
       identity and functions". On the Fire tablet a site opens here, over Lakay, as on iPhone and iPad (Shell
       DeskView.swift, LakayBrowserViewController): Lakay's strip (Done, back, forward, reload, the site's title,
       Share, open in the tablet's browser), a fine periwinkle line that fills as the site loads, and the site.
       Lakay's dress: by Day a white slab on pearl, by Night the indigo of the house; sharp keys that rise under the
       finger and press in; the periwinkle woven along the strip's foot; never green. Its look is the one Lakay's
       page is in. The site is given nothing of Lakay: its own web view, no bridge, no files.
       A private page keeps no storage, no cache and no form data; when its view closes, its history is cleared and
       the cookies of the sites it opened are removed. (Android's web view shares one cookie store with the whole
       app, so a cookie those sites had set before, outside a private page, goes too.) */
    final class LakayBrowser extends LinearLayout {
        final boolean night, priv;
        final String lang;
        final int slab, pearl, keyFace, ink, peri, fillCol, rule, woven, privInk;
        final WebView site;
        final TextView title;
        final Key back, forward;
        final View fill;
        final ArrayList<String> opened = new ArrayList<String>();

        LakayBrowser(Context c, boolean night, String lang, boolean priv) {
            super(c);
            this.night = night; this.lang = lang; this.priv = priv;
            slab = night ? Color.rgb(0x1f, 0x1f, 0x2d) : Color.WHITE;
            pearl = night ? Color.rgb(0x12, 0x12, 0x1c) : Color.rgb(0xf5, 0xf4, 0xf8);
            keyFace = night ? Color.rgb(0x2c, 0x2b, 0x45) : Color.WHITE;
            ink = night ? Color.rgb(0xef, 0xee, 0xf7) : Color.rgb(0x21, 0x1f, 0x33);
            peri = night ? Color.rgb(0xb0, 0xb5, 0xf5) : Color.rgb(0x4d, 0x54, 0xb8);
            fillCol = night ? Color.rgb(0x6a, 0x72, 0xd4) : Color.rgb(0x5f, 0x67, 0xcc);
            rule = night ? Color.argb(28, 0xd6, 0xd5, 0xf0) : Color.argb(26, 0x21, 0x1f, 0x33);
            woven = night ? Color.argb(56, 0xb0, 0xb5, 0xf5) : Color.argb(66, 0x4d, 0x54, 0xb8);
            privInk = night ? Color.rgb(0xb9, 0xbd, 0xf6) : Color.rgb(0x34, 0x3a, 0x8c);
            setOrientation(VERTICAL);
            setBackgroundColor(slab);
            setClickable(true);   // touches never fall through to Lakay's page beneath

            LinearLayout bar = new LinearLayout(c);
            bar.setOrientation(HORIZONTAL);
            bar.setGravity(Gravity.CENTER_VERTICAL);
            bar.setPadding(dp(8), dp(6), dp(8), dp(6));
            Key done = key(Key.DONE, words("Done", "Terminé", "Fini"));
            back = key(Key.BACK, words("Back", "Retour", "Retou"));
            forward = key(Key.FORWARD, words("Forward", "Avancer", "Avanse"));
            Key reload = key(Key.RELOAD, words("Reload", "Actualiser", "Rechaje"));
            Key share = key(Key.SHARE, words("Share", "Partager", "Pataje"));
            Key outside = key(Key.OUTSIDE, words("Open in the tablet's browser", "Ouvrir dans le navigateur de la tablette", "Louvri l nan navigatè tablèt la"));
            title = new TextView(c);
            title.setTypeface(Typeface.SERIF);
            title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
            title.setTextColor(ink);
            title.setSingleLine(true);
            title.setEllipsize(TextUtils.TruncateAt.END);
            title.setGravity(Gravity.CENTER);
            if (priv) {
                title.setCompoundDrawablePadding(dp(5));
                title.setContentDescription(words("Private page", "Page privée", "Paj prive"));
            }
            bar.addView(done); bar.addView(back); bar.addView(forward); bar.addView(reload);
            LinearLayout.LayoutParams tl = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1);
            tl.leftMargin = dp(8); tl.rightMargin = dp(8);
            bar.addView(title, tl);
            bar.addView(share); bar.addView(outside);
            addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52)));

            View weave = new View(c);
            weave.setBackgroundColor(priv ? privInk : woven);
            addView(weave, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, priv ? dp(2) : Math.max(1, dp(1))));
            View hair = new View(c);
            hair.setBackgroundColor(rule);
            addView(hair, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 1));

            FrameLayout body = new FrameLayout(c);
            site = new WebView(c);
            site.setBackgroundColor(pearl);
            site.setVerticalScrollBarEnabled(false);     // the owner's rule: no scroll bar is ever drawn
            site.setHorizontalScrollBarEnabled(false);
            WebSettings ws = site.getSettings();
            ws.setJavaScriptEnabled(true);
            ws.setDomStorageEnabled(!priv);
            ws.setDatabaseEnabled(!priv);
            ws.setAllowFileAccess(false);
            ws.setSaveFormData(false);
            ws.setSupportZoom(true);
            ws.setBuiltInZoomControls(true);
            ws.setDisplayZoomControls(false);
            if (priv) ws.setCacheMode(WebSettings.LOAD_NO_CACHE);
            if (Build.VERSION.SDK_INT >= 21) { try { CookieManager.getInstance().setAcceptThirdPartyCookies(site, !priv); } catch (Throwable ignored) { } }
            body.addView(site, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            fill = new View(c);
            fill.setBackgroundColor(fillCol);
            fill.setPivotX(0);
            fill.setScaleX(0);
            body.addView(fill, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(2), Gravity.TOP));
            addView(body, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));

            done.setOnClickListener(new OnClickListener() { @Override public void onClick(View v) { closeBrowser(); } });
            back.setOnClickListener(new OnClickListener() { @Override public void onClick(View v) { if (site.canGoBack()) site.goBack(); } });
            forward.setOnClickListener(new OnClickListener() { @Override public void onClick(View v) { if (site.canGoForward()) site.goForward(); } });
            reload.setOnClickListener(new OnClickListener() { @Override public void onClick(View v) { site.reload(); } });
            share.setOnClickListener(new OnClickListener() { @Override public void onClick(View v) {
                String u = site.getUrl(); if (u == null) return;
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_TEXT, u);
                try { startActivity(Intent.createChooser(send, words("Share", "Partager", "Pataje"))); } catch (Exception ignored) { }
            } });
            outside.setOnClickListener(new OnClickListener() { @Override public void onClick(View v) {
                String u = site.getUrl(); if (u == null) return;
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception ignored) { }
            } });

            site.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    Uri u = request.getUrl();
                    if (u == null) return false;
                    String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
                    if (scheme.equals("http") || scheme.equals("https") || scheme.equals("about") || scheme.equals("data") || scheme.equals("blob")) return false;
                    // mail, telephone and app links go to their own apps
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                    return true;
                }
                @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) { note(url); paint(); }
                @Override public void onPageFinished(WebView view, String url) { note(url); paint(); }
            });
            site.setWebChromeClient(new WebChromeClient() {
                @Override public void onProgressChanged(WebView view, int p) {
                    fill.setVisibility(p >= 100 ? View.INVISIBLE : View.VISIBLE);
                    if (calm()) fill.setScaleX(p / 100f); else fill.animate().scaleX(p / 100f).setDuration(160).start();
                }
                @Override public void onReceivedTitle(WebView view, String t) { paint(); }
                @Override public void onPermissionRequest(PermissionRequest request) { request.deny(); }   // no microphone or camera for sites
            });
            paint();
        }

        String words(String en, String fr, String ht) { return "fr".equals(lang) ? fr : ("ht".equals(lang) ? ht : en); }

        int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

        Key key(int kind, String label) {
            Key k = new Key(getContext(), kind, peri, keyFace, night);
            k.setContentDescription(label);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(40), dp(36));
            lp.leftMargin = dp(3); lp.rightMargin = dp(3);
            k.setLayoutParams(lp);
            return k;
        }

        void load(String url) { note(url); site.loadUrl(url); }

        void note(String url) {
            if (!priv || url == null) return;
            String h = Uri.parse(url).getHost();
            if (h != null && !opened.contains(url)) opened.add(url);
        }

        void paint() {
            back.setEnabled(site.canGoBack());
            forward.setEnabled(site.canGoForward());
            String t = site.getTitle();
            if (t == null || t.trim().length() == 0 || t.startsWith("http")) {
                String u = site.getUrl();
                t = u == null ? "" : (Uri.parse(u).getHost() == null ? "" : Uri.parse(u).getHost());
            }
            title.setText(priv ? "\uD83D\uDD12 " + t.trim() : t.trim());
        }

        boolean goBack() {
            if (site.canGoBack()) { site.goBack(); return true; }
            return false;
        }

        /* a private page leaves nothing behind it */
        void forget() {
            try { site.stopLoading(); } catch (Throwable ignored) { }
            if (priv) {
                try { site.clearHistory(); site.clearFormData(); site.clearCache(true); } catch (Throwable ignored) { }
                try {
                    CookieManager cm = CookieManager.getInstance();
                    for (int i = 0; i < opened.size(); i++) {
                        String u = opened.get(i), all = cm.getCookie(u);
                        if (all == null) continue;
                        String[] parts = all.split(";");
                        for (int j = 0; j < parts.length; j++) {
                            String name = parts[j].split("=", 2)[0].trim();
                            if (name.length() > 0) cm.setCookie(u, name + "=; Max-Age=0; Path=/");
                        }
                    }
                    if (Build.VERSION.SDK_INT >= 21) cm.flush();
                } catch (Throwable ignored) { }
            }
            try { site.destroy(); } catch (Throwable ignored) { }
        }
    }

    /* "reduce motion" on Fire OS: the system's animations turned off */
    boolean calm() {
        try { return Settings.Global.getFloat(getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f; }
        catch (Throwable e) { return false; }
    }

    /* Lakay's sharp acrylic key: a white face (indigo by Night) with a fine periwinkle edge, raised on a soft
       shadow; it presses in under the finger and rises again. Never glossy. Its mark is drawn, not a font's glyph. */
    final class Key extends View {
        static final int DONE = 0, BACK = 1, FORWARD = 2, RELOAD = 3, SHARE = 4, OUTSIDE = 5;
        final int kind;
        final Paint pen = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Path path = new Path();

        Key(Context c, int kind, int mark, int face, boolean night) {
            super(c);
            this.kind = kind;
            setClickable(true);
            setFocusable(true);
            pen.setColor(mark);
            pen.setStyle(Paint.Style.STROKE);
            pen.setStrokeCap(Paint.Cap.ROUND);
            pen.setStrokeJoin(Paint.Join.ROUND);
            GradientDrawable g = new GradientDrawable();
            g.setColor(face);
            g.setCornerRadius(9 * getResources().getDisplayMetrics().density);
            g.setStroke(Math.max(1, Math.round(getResources().getDisplayMetrics().density)),
                    night ? Color.argb(51, 0xb0, 0xb5, 0xf5) : Color.argb(51, 0x4d, 0x54, 0xb8));
            setBackground(g);
            if (Build.VERSION.SDK_INT >= 21) setElevation(2 * getResources().getDisplayMetrics().density);
        }

        @Override public void setEnabled(boolean on) { super.setEnabled(on); setAlpha(on ? 1f : 0.38f); }

        @Override public boolean onTouchEvent(MotionEvent e) {
            if (isEnabled() && !calm()) {
                float d = getResources().getDisplayMetrics().density;
                int a = e.getActionMasked();
                if (a == MotionEvent.ACTION_DOWN) animate().scaleX(0.97f).scaleY(0.97f).translationY(d).setDuration(80).start();
                else if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) animate().scaleX(1f).scaleY(1f).translationY(0).setDuration(180).start();
                if (Build.VERSION.SDK_INT >= 21) setTranslationZ(a == MotionEvent.ACTION_DOWN ? -1.5f * d : 0);
            }
            return super.onTouchEvent(e);
        }

        @Override protected void onDraw(Canvas cv) {
            float w = getWidth(), h = getHeight(), s = Math.min(w, h) * 0.22f, cx = w / 2, cy = h / 2;
            pen.setStrokeWidth(Math.max(2f, Math.min(w, h) * 0.06f));
            path.reset();
            switch (kind) {
                case DONE:
                    path.moveTo(cx - s, cy - s); path.lineTo(cx + s, cy + s);
                    path.moveTo(cx + s, cy - s); path.lineTo(cx - s, cy + s);
                    break;
                case BACK:
                    path.moveTo(cx + s * 0.45f, cy - s); path.lineTo(cx - s * 0.55f, cy); path.lineTo(cx + s * 0.45f, cy + s);
                    break;
                case FORWARD:
                    path.moveTo(cx - s * 0.45f, cy - s); path.lineTo(cx + s * 0.55f, cy); path.lineTo(cx - s * 0.45f, cy + s);
                    break;
                case RELOAD: {
                    RectF r = new RectF(cx - s, cy - s, cx + s, cy + s);
                    path.addArc(r, -60, 300);
                    float ax = cx + s * 0.5f, ay = cy - s * 0.866f;
                    path.moveTo(ax - s * 0.55f, ay - s * 0.35f); path.lineTo(ax, ay); path.lineTo(ax - s * 0.15f, ay + s * 0.6f);
                    break;
                }
                case SHARE:
                    path.moveTo(cx, cy + s * 0.3f); path.lineTo(cx, cy - s * 1.15f);
                    path.moveTo(cx - s * 0.5f, cy - s * 0.65f); path.lineTo(cx, cy - s * 1.15f); path.lineTo(cx + s * 0.5f, cy - s * 0.65f);
                    path.moveTo(cx - s * 0.45f, cy - s * 0.25f); path.lineTo(cx - s, cy - s * 0.25f); path.lineTo(cx - s, cy + s * 1.1f);
                    path.lineTo(cx + s, cy + s * 1.1f); path.lineTo(cx + s, cy - s * 0.25f); path.lineTo(cx + s * 0.45f, cy - s * 0.25f);
                    break;
                default: // OUTSIDE: a square with an arrow leaving it
                    path.moveTo(cx - s * 0.1f, cy - s); path.lineTo(cx - s, cy - s); path.lineTo(cx - s, cy + s);
                    path.lineTo(cx + s, cy + s); path.lineTo(cx + s, cy + s * 0.1f);
                    path.moveTo(cx - s * 0.1f, cy + s * 0.1f); path.lineTo(cx + s * 1.05f, cy - s * 1.05f);
                    path.moveTo(cx + s * 0.35f, cy - s * 1.05f); path.lineTo(cx + s * 1.05f, cy - s * 1.05f); path.lineTo(cx + s * 1.05f, cy - s * 0.35f);
                    break;
            }
            cv.drawPath(path, pen);
        }
    }

    /* ------------------------------------------------------------ the page */

    private void readConfig() {
        bridges.add("ShellNative");
        try {
            InputStream in = getAssets().open("shell.json");
            JSONObject o = new JSONObject(new String(readAll(in), "UTF-8"));
            in.close();
            page = o.optString("page", page);
            String bg = o.optString("background", "");
            if (bg.length() > 0) { try { background = Color.parseColor(bg); } catch (Exception ignored) { } }
            JSONArray b = o.optJSONArray("bridges");
            if (b != null) {
                for (int i = 0; i < b.length(); i++) {
                    String n = b.optString(i, "");
                    if (n.matches("[A-Za-z_][A-Za-z0-9_]*") && !bridges.contains(n)) bridges.add(n);
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "shell.json: " + e);
        }
    }

    private String firstBridge() {
        return bridges.get(0);
    }

    private WebResourceResponse asset(String path) {
        if (path == null || !path.startsWith(PREFIX)) return notFound();
        String rel = Uri.decode(path.substring(PREFIX.length()));
        if (rel.length() == 0 || rel.contains("..")) return notFound();
        try {
            InputStream in = getAssets().open(rel);
            String mime = mimeOf(rel);
            Map<String, String> headers = new HashMap<String, String>();
            headers.put("Cache-Control", "no-cache");
            boolean text = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("javascript") || mime.endsWith("xml");
            return new WebResourceResponse(mime, text ? "utf-8" : null, 200, "OK", headers, in);
        } catch (Exception e) {
            return notFound();
        }
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    static String mimeOf(String name) {
        String n = name.toLowerCase();
        int dot = n.lastIndexOf('.');
        String ext = dot < 0 ? "" : n.substring(dot + 1);
        if (ext.equals("html") || ext.equals("htm")) return "text/html";
        if (ext.equals("js") || ext.equals("mjs")) return "text/javascript";
        if (ext.equals("css")) return "text/css";
        if (ext.equals("json") || ext.equals("webmanifest") || ext.equals("map")) return "application/json";
        if (ext.equals("svg")) return "image/svg+xml";
        if (ext.equals("png")) return "image/png";
        if (ext.equals("jpg") || ext.equals("jpeg")) return "image/jpeg";
        if (ext.equals("gif")) return "image/gif";
        if (ext.equals("webp")) return "image/webp";
        if (ext.equals("avif")) return "image/avif";
        if (ext.equals("ico")) return "image/x-icon";
        if (ext.equals("woff")) return "font/woff";
        if (ext.equals("woff2")) return "font/woff2";
        if (ext.equals("ttf")) return "font/ttf";
        if (ext.equals("otf")) return "font/otf";
        if (ext.equals("wasm")) return "application/wasm";
        if (ext.equals("mp3")) return "audio/mpeg";
        if (ext.equals("wav")) return "audio/wav";
        if (ext.equals("ogg")) return "audio/ogg";
        if (ext.equals("m4a")) return "audio/mp4";
        if (ext.equals("mp4")) return "video/mp4";
        if (ext.equals("webm")) return "video/webm";
        if (ext.equals("txt") || ext.equals("md")) return "text/plain";
        if (ext.equals("xml")) return "application/xml";
        if (ext.equals("pdf")) return "application/pdf";
        return "application/octet-stream";
    }

    static byte[] readAll(InputStream in) throws java.io.IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[65536];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return out.toByteArray();
    }

    static String guessName(String disposition, String url, String mime) {
        if (disposition != null) {
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("filename\\*?=(?:UTF-8'')?\"?([^\";]+)\"?").matcher(disposition);
            if (m.find()) return Uri.decode(m.group(1));
        }
        String ext = "bin";
        if (mime != null) {
            if (mime.contains("html")) ext = "html";
            else if (mime.contains("zip")) ext = "zip";
            else if (mime.contains("json")) ext = "json";
            else if (mime.contains("pdf")) ext = "pdf";
            else if (mime.startsWith("text/")) ext = "txt";
            else if (mime.contains("png")) ext = "png";
        }
        return "download." + ext;
    }

    /* the page's report in the cloud build's emulator check */
    static final String PAGE_TEST_JS =
        "(function(){var b=document.body,e=window.__shellErrors||[];"
        + "var r={title:document.title,text:((b&&b.innerText)||'').length,errors:e.length,"
        + "storage:(function(){try{localStorage.setItem('__s','1');var ok=localStorage.getItem('__s')==='1';localStorage.removeItem('__s');return ok;}catch(x){return false;}})(),"
        + "bridge:!!(window.ShellNative&&window.ShellNative.saveFile)};"
        + "console.log('INGENIUM_SELFTEST PAGE '+JSON.stringify(r));})();";

    /* ----------------------------------------------------------- saving */

    private void queueSave(String name, String mime, String b64) {
        synchronized (saves) {
            saves.add(new String[]{ name == null || name.length() == 0 ? "download" : name,
                    mime == null || mime.length() == 0 ? "application/octet-stream" : mime, b64 });
        }
        runOnUiThread(new Runnable() { @Override public void run() { nextSave(); } });
    }

    /* on the UI thread: opens the Save dialog for the first file waiting, if none is open */
    private void nextSave() {
        String[] s;
        synchronized (saves) {
            if (saveOpen || saves.isEmpty()) return;
            saveOpen = true;
            s = saves.get(0);
        }
        try {
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(s[1]);
            intent.putExtra(Intent.EXTRA_TITLE, s[0]);
            startActivityForResult(intent, SAVE_FILE_REQUEST);
        } catch (Exception e) {
            synchronized (saves) { saves.remove(0); saveOpen = false; }
            nextSave();
        }
    }

    public class ShellBridge {
        /* window.<bridge>.saveFile(name, mime, base64): true when the Save dialog will open (now or after the ones before it) */
        @JavascriptInterface
        public boolean saveFile(String name, String mime, String b64) {
            if (b64 == null) return false;
            queueSave(name, mime, b64);
            return true;
        }

        @JavascriptInterface
        public String readClipboard() {
            final String[] answer = new String[1];
            if (!onUiThread(new Runnable() { @Override public void run() { answer[0] = readClipboardNow(); } })) return null;
            return answer[0];
        }

        @JavascriptInterface
        public boolean writeClipboard(final String text, final String html) {
            final boolean[] answer = new boolean[1];
            if (!onUiThread(new Runnable() { @Override public void run() { answer[0] = writeClipboardNow(text, html); } })) return false;
            return answer[0];
        }

        @JavascriptInterface
        public boolean writeClipboard(String text) {
            return writeClipboard(text, null);
        }

        /* Carpe Diem 1048's names for the same two */
        @JavascriptInterface
        public String clipboardRead() {
            String j = readClipboard();
            if (j == null) return null;
            try { return new JSONObject(j).optString("text", ""); } catch (JSONException e) { return null; }
        }

        @JavascriptInterface
        public boolean clipboardWrite(String text) {
            return writeClipboard(text, null);
        }
    }

    private boolean onUiThread(final Runnable work) {
        final CountDownLatch done = new CountDownLatch(1);
        runOnUiThread(new Runnable() {
            @Override public void run() {
                try { work.run(); } catch (Throwable ignored) { } finally { done.countDown(); }
            }
        });
        try {
            return done.await(CLIPBOARD_WAIT_MS, TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private String readClipboardNow() {
        if (Build.VERSION.SDK_INT >= 29 && !hasWindowFocus()) return null;
        ClipboardManager board = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        if (board == null) return null;
        StringBuilder text = new StringBuilder();
        String html = "";
        ClipData clip = board.getPrimaryClip();
        if (clip != null) {
            int count = clip.getItemCount();
            for (int i = 0; i < count; i++) {
                ClipData.Item item = clip.getItemAt(i);
                CharSequence t = item.coerceToText(this);
                if (t != null && t.length() > 0) {
                    if (text.length() > 0) text.append('\n');
                    text.append(t);
                }
                if (count == 1 && item.getHtmlText() != null) html = item.getHtmlText();
            }
        }
        try {
            JSONObject answer = new JSONObject();
            answer.put("text", text.toString());
            answer.put("html", html);
            return answer.toString();
        } catch (JSONException e) {
            return null;
        }
    }

    private boolean writeClipboardNow(String text, String html) {
        ClipboardManager board = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        if (board == null) return false;
        String t = text == null ? "" : text;
        boolean rich = html != null && html.length() > 0 && !"undefined".equals(html);
        board.setPrimaryClip(rich ? ClipData.newHtmlText("app", t, html) : ClipData.newPlainText("app", t));
        return true;
    }

    /* ------------------------------------------------- answers from Android */

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQUEST) {
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                filePathCallback = null;
            }
            return;
        }
        if (requestCode == SAVE_FILE_REQUEST) {
            String[] s = null;
            synchronized (saves) { if (!saves.isEmpty()) s = saves.remove(0); saveOpen = false; }
            OutputStream os = null;
            try {
                if (s != null && resultCode == RESULT_OK && data != null && data.getData() != null) {
                    byte[] bytes = Base64.decode(s[2], Base64.DEFAULT);
                    os = getContentResolver().openOutputStream(data.getData());
                    if (os != null) { os.write(bytes); os.flush(); }
                }
            } catch (Exception e) {
                Log.w(TAG, "save: " + e);
            } finally {
                try { if (os != null) os.close(); } catch (Exception e) { }
            }
            nextSave();
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == MIC_REQUEST) {
            PermissionRequest req = pendingMic;
            pendingMic = null;
            if (req == null) return;
            boolean ok = grantResults != null && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            try { if (ok) req.grant(req.getResources()); else req.deny(); } catch (Exception e) { }
            return;
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    @Override
    public void onBackPressed() {
        // Build 28: the browser view first: its site goes back, else the view closes
        if (browser != null) { if (!browser.goBack()) closeBrowser(); return; }
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
