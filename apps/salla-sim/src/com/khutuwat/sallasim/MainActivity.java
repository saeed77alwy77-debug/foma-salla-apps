package com.khutuwat.sallasim;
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
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private final BroadcastReceiver receiver = new BroadcastReceiver() {
        public void onReceive(Context c, Intent i) {
            if (web != null) web.evaluateJavascript("window.__peerPing&&window.__peerPing()", null);
        }
    };
    protected void onCreate(Bundle s) {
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
        web.setWebViewClient(new WebViewClient() {
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (!HOST.equals(r.getUrl().getHost())) return null;
                String path = r.getUrl().getPath();
                String asset = path.startsWith("/assets/") ? path.substring(8) : path.substring(1);
                if (asset.isEmpty() || asset.endsWith("/")) asset += "index.html";
                Map<String, String> h = new HashMap<>();
                h.put("Cache-Control", "no-cache");
                try {
                    return new WebResourceResponse("text/html", "utf-8", 200, "OK", h,
                        getAssets().open(asset));
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h,
                        new ByteArrayInputStream(new byte[0]));
                }
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        IntentFilter f = new IntentFilter("com.khutuwat.SYNC_EVENT");
        if (Build.VERSION.SDK_INT >= 33)
            registerReceiver(receiver, f, "com.khutuwat.permission.SYNC", null, Context.RECEIVER_EXPORTED);
        else
            registerReceiver(receiver, f, "com.khutuwat.permission.SYNC", null);
        web.loadUrl("https://" + HOST + "/assets/www/index.html");
    }
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    protected void onDestroy() {
        try { unregisterReceiver(receiver); } catch (Exception ignored) {}
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
