#!/usr/bin/env python3
# يولّد هيكل أندرويد التطبيقين: مانيفست + جافا + موارد + أيقونات.
# التطبيقان بنفس مفتاح التوقيع وصلاحية توقيع واحدة للمزامنة المحلية بينهما.
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APPS = {
    'salla-sim': dict(pkg='com.khutuwat.sallasim', label='سلة',
                      authority='com.khutuwat.sallasim.provider',
                      peer='com.khutuwat.support.provider', peer_pkg='com.khutuwat.support',
                      icon='bag'),
    'support': dict(pkg='com.khutuwat.support', label='دعم سلة',
                    authority='com.khutuwat.support.provider',
                    peer='com.khutuwat.sallasim.provider', peer_pkg='com.khutuwat.sallasim',
                    icon='exchange'),
}

MANIFEST = '''<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="{pkg}" android:versionCode="1" android:versionName="1.0">
    <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="34" />
    <!-- صلاحية توقيع: لا يصل للمزامنة إلا التطبيق الشقيق الموقّع بنفس المفتاح -->
    <permission android:name="com.khutuwat.permission.SYNC"
        android:protectionLevel="signature" />
    <uses-permission android:name="com.khutuwat.permission.SYNC" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <queries><package android:name="{peer_pkg}" /></queries>
    <application android:label="{label}" android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher" android:theme="@style/AppTheme"
        android:allowBackup="true" android:supportsRtl="true" android:hardwareAccelerated="true">
        <activity android:name=".MainActivity" android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
        <provider android:name=".SyncProvider" android:authorities="{authority}"
            android:exported="true"
            android:readPermission="com.khutuwat.permission.SYNC"
            android:writePermission="com.khutuwat.permission.SYNC" />
    </application>
</manifest>
'''

PROVIDER = '''package {pkg};
import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.net.Uri;
// مخزن أحداث المحاكاة: التطبيق الشقيق الموقّع بنفس المفتاح يقرأ ويكتب هنا،
// فتتزامن الطلبات والاستبدالات والمخزون محلياً على نفس الجوال دون نت.
public class SyncProvider extends ContentProvider {{
    private SQLiteOpenHelper helper;
    public boolean onCreate() {{
        helper = new SQLiteOpenHelper(getContext(), "sync.db", null, 1) {{
            public void onCreate(SQLiteDatabase db) {{
                db.execSQL("CREATE TABLE events(id TEXT PRIMARY KEY, ts INTEGER, json TEXT)");
            }}
            public void onUpgrade(SQLiteDatabase db, int o, int n) {{}}
        }};
        return true;
    }}
    public Cursor query(Uri u, String[] p, String s, String[] a, String o) {{
        return helper.getReadableDatabase().query("events", new String[]{{"json"}}, null, null, null, null, "ts ASC");
    }}
    public Uri insert(Uri u, ContentValues v) {{
        helper.getWritableDatabase().insertWithOnConflict("events", null, v, SQLiteDatabase.CONFLICT_IGNORE);
        return u;
    }}
    public int delete(Uri u, String s, String[] a) {{
        return helper.getWritableDatabase().delete("events", null, null);
    }}
    public int update(Uri u, ContentValues v, String s, String[] a) {{ return 0; }}
    public String getType(Uri u) {{ return "vnd.android.cursor.dir/events"; }}
}}
'''

BRIDGE = '''package {pkg};
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
// جسر الجافاسكربت: أحداث المزامنة مع التطبيق الشقيق + الطباعة + تصدير الملفات.
public class Bridge {{
    static final String OWN = "content://{authority}/events";
    static final String PEER = "content://{peer}/events";
    private final Activity act;
    Bridge(Activity a) {{ act = a; }}

    private void readInto(Uri uri, StringBuilder sb, boolean[] first) {{
        try (Cursor c = act.getContentResolver().query(uri, null, null, null, null)) {{
            if (c == null) return;
            int i = c.getColumnIndex("json");
            while (c.moveToNext()) {{
                if (!first[0]) sb.append(',');
                first[0] = false;
                sb.append(c.getString(i));
            }}
        }} catch (Exception ignored) {{}}
    }}
    @JavascriptInterface public String getEvents() {{
        StringBuilder sb = new StringBuilder("[");
        boolean[] first = {{true}};
        readInto(Uri.parse(OWN), sb, first);
        readInto(Uri.parse(PEER), sb, first);
        return sb.append(']').toString();
    }}
    @JavascriptInterface public void postEvent(String json) {{
        try {{
            JSONObject o = new JSONObject(json);
            ContentValues v = new ContentValues();
            v.put("id", o.getString("id")); v.put("ts", o.optLong("ts")); v.put("json", json);
            try {{ act.getContentResolver().insert(Uri.parse(OWN), v); }} catch (Exception ignored) {{}}
            try {{ act.getContentResolver().insert(Uri.parse(PEER), v); }} catch (Exception ignored) {{}}
            Intent i = new Intent("com.khutuwat.SYNC_EVENT");
            i.setPackage("{peer_pkg}");
            act.sendBroadcast(i, "com.khutuwat.permission.SYNC");
        }} catch (Exception ignored) {{}}
    }}
    @JavascriptInterface public void clearEvents() {{
        try {{ act.getContentResolver().delete(Uri.parse(OWN), null, null); }} catch (Exception ignored) {{}}
        try {{ act.getContentResolver().delete(Uri.parse(PEER), null, null); }} catch (Exception ignored) {{}}
    }}
    @JavascriptInterface public boolean peerInstalled() {{
        try {{ act.getPackageManager().getPackageInfo("{peer_pkg}", 0); return true; }}
        catch (Exception e) {{ return false; }}
    }}
    @JavascriptInterface public void printHtml(final String html, final String title) {{
        act.runOnUiThread(new Runnable() {{ public void run() {{
            final WebView w = new WebView(act);
            w.setWebViewClient(new WebViewClient() {{
                public void onPageFinished(WebView v, String u) {{
                    PrintManager pm = (PrintManager) act.getSystemService(Activity.PRINT_SERVICE);
                    pm.print(title, v.createPrintDocumentAdapter(title),
                        new PrintAttributes.Builder().build());
                }}
            }});
            w.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
        }} }});
    }}
    @JavascriptInterface public void saveFile(final String name, final String content, final String mime) {{
        act.runOnUiThread(new Runnable() {{ public void run() {{
            try {{
                if (Build.VERSION.SDK_INT >= 29) {{
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                    v.put(MediaStore.Downloads.MIME_TYPE, mime);
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri uri = act.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    try (OutputStream os = act.getContentResolver().openOutputStream(uri)) {{
                        os.write(content.getBytes(StandardCharsets.UTF_8));
                    }}
                    Toast.makeText(act, "تم الحفظ في التنزيلات: " + name, Toast.LENGTH_LONG).show();
                }} else {{
                    java.io.File f = new java.io.File(act.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), name);
                    try (java.io.FileOutputStream os = new java.io.FileOutputStream(f)) {{
                        os.write(content.getBytes(StandardCharsets.UTF_8));
                    }}
                    Toast.makeText(act, "تم الحفظ: " + f.getAbsolutePath(), Toast.LENGTH_LONG).show();
                }}
            }} catch (Exception e) {{
                Toast.makeText(act, "تعذّر الحفظ: " + e.getMessage(), Toast.LENGTH_LONG).show();
            }}
        }} }});
    }}
}}
'''

MAIN = '''package {pkg};
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
// التطبيق كامل داخل APK (assets/www) ويعمل دون نت من أول فتح.
public class MainActivity extends Activity {{
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private final BroadcastReceiver receiver = new BroadcastReceiver() {{
        public void onReceive(Context c, Intent i) {{
            if (web != null) web.evaluateJavascript("window.__peerPing&&window.__peerPing()", null);
        }}
    }};
    protected void onCreate(Bundle s) {{
        super.onCreate(s);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#14532d"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#f6f1e7"));
        WebSettings st = web.getSettings();
        st.setJavaScriptEnabled(true);
        st.setDomStorageEnabled(true);
        st.setUseWideViewPort(true);
        st.setLoadWithOverviewMode(true);
        st.setBuiltInZoomControls(false);
        st.setDisplayZoomControls(false);
        web.addJavascriptInterface(new Bridge(this), "AndroidBridge");
        web.setWebViewClient(new WebViewClient() {{
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {{
                if (!HOST.equals(r.getUrl().getHost())) return null;
                String path = r.getUrl().getPath();
                String asset = path.startsWith("/assets/") ? path.substring(8) : path.substring(1);
                if (asset.isEmpty() || asset.endsWith("/")) asset += "index.html";
                Map<String, String> h = new HashMap<>();
                h.put("Cache-Control", "no-cache");
                try {{
                    return new WebResourceResponse("text/html", "utf-8", 200, "OK", h,
                        getAssets().open(asset));
                }} catch (Exception e) {{
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h,
                        new ByteArrayInputStream(new byte[0]));
                }}
            }}
        }});
        root.addView(web, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        IntentFilter f = new IntentFilter("com.khutuwat.SYNC_EVENT");
        if (Build.VERSION.SDK_INT >= 33)
            registerReceiver(receiver, f, "com.khutuwat.permission.SYNC", null, Context.RECEIVER_EXPORTED);
        else
            registerReceiver(receiver, f, "com.khutuwat.permission.SYNC", null);
        web.loadUrl("https://" + HOST + "/assets/www/index.html");
    }}
    public void onBackPressed() {{
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }}
    protected void onDestroy() {{
        try {{ unregisterReceiver(receiver); }} catch (Exception ignored) {{}}
        if (web != null) web.destroy();
        super.onDestroy();
    }}
}}
'''

STYLES = '''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#14532d</color>
    <style name="AppTheme" parent="android:Theme.Material.NoActionBar">
        <item name="android:windowBackground">#f6f1e7</item>
        <item name="android:statusBarColor">#14532d</item>
        <item name="android:navigationBarColor">#14532d</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>
</resources>
'''
ADAPTIVE = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
'''

def draw_icon(kind, size):
    img = Image.new('RGBA', (size, size), (20, 83, 45, 255))
    d = ImageDraw.Draw(img)
    s = size / 512.0
    def R(x0, y0, x1, y1, **kw): d.rounded_rectangle([x0*s, y0*s, x1*s, y1*s], radius=kw.pop('r', 24)*s, **kw)
    if kind == 'bag':
        # كيس تسوق أبيض بمقبض ذهبي
        R(126, 180, 386, 440, fill=(255, 255, 255, 255), r=36)
        d.arc([176*s, 92*s, 336*s, 252*s], start=180, end=360, fill=(245, 197, 66, 255), width=int(30*s))
        R(196, 268, 316, 330, fill=(20, 83, 45, 255), r=18)
        d.ellipse([238*s, 282*s, 274*s, 318*s], fill=(245, 197, 66, 255))
    else:
        # سهما استبدال دائريان أبيض وذهبي
        d.arc([110*s, 110*s, 402*s, 402*s], start=20, end=200, fill=(255, 255, 255, 255), width=int(44*s))
        d.arc([110*s, 110*s, 402*s, 402*s], start=200, end=380, fill=(245, 197, 66, 255), width=int(44*s))
        d.polygon([(402*s, 150*s), (402*s, 250*s), (316*s, 200*s)], fill=(255, 255, 255, 255))
        d.polygon([(110*s, 362*s), (110*s, 262*s), (196*s, 312*s)], fill=(245, 197, 66, 255))
        d.ellipse([216*s, 216*s, 296*s, 296*s], fill=(255, 255, 255, 255))
    return img

for app, cfg in APPS.items():
    base = os.path.join(ROOT, 'apps', app)
    src = os.path.join(base, 'src', *cfg['pkg'].split('.'))
    os.makedirs(src, exist_ok=True)
    os.makedirs(os.path.join(base, 'res', 'values'), exist_ok=True)
    os.makedirs(os.path.join(base, 'res', 'mipmap-anydpi-v26'), exist_ok=True)
    os.makedirs(os.path.join(base, 'assets', 'www'), exist_ok=True)
    open(os.path.join(base, 'AndroidManifest.xml'), 'w').write(MANIFEST.format(**cfg))
    open(os.path.join(src, 'SyncProvider.java'), 'w').write(PROVIDER.format(**cfg))
    open(os.path.join(src, 'Bridge.java'), 'w').write(BRIDGE.format(**cfg))
    open(os.path.join(src, 'MainActivity.java'), 'w').write(MAIN.format(**cfg))
    open(os.path.join(base, 'res', 'values', 'styles.xml'), 'w').write(STYLES)
    open(os.path.join(base, 'res', 'mipmap-anydpi-v26', 'ic_launcher.xml'), 'w').write(ADAPTIVE)
    for name, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
        d = os.path.join(base, 'res', 'mipmap-' + name)
        os.makedirs(d, exist_ok=True)
        draw_icon(cfg['icon'], px).save(os.path.join(d, 'ic_launcher.png'))
        fg = Image.new('RGBA', (px * 2, px * 2), (0, 0, 0, 0))
        inner = draw_icon(cfg['icon'], int(px * 1.3))
        fg.paste(inner, ((px * 2 - inner.width) // 2, (px * 2 - inner.height) // 2))
        fg.save(os.path.join(d, 'ic_launcher_foreground.png'))
    draw_icon(cfg['icon'], 512).save(os.path.join(base, 'icon-512.png'))
    print('generated', app)
