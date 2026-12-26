package com.khutuwat.support;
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
public class Bridge {
    static final String OWN = "content://com.khutuwat.support.provider/events";
    static final String PEER = "content://com.khutuwat.sallasim.provider/events";
    private final Activity act;
    Bridge(Activity a) { act = a; }

    private void readInto(Uri uri, StringBuilder sb, boolean[] first) {
        try (Cursor c = act.getContentResolver().query(uri, null, null, null, null)) {
            if (c == null) return;
            int i = c.getColumnIndex("json");
            while (c.moveToNext()) {
                if (!first[0]) sb.append(',');
                first[0] = false;
                sb.append(c.getString(i));
            }
        } catch (Exception ignored) {}
    }
    @JavascriptInterface public String getEvents() {
        StringBuilder sb = new StringBuilder("[");
        boolean[] first = {true};
        readInto(Uri.parse(OWN), sb, first);
        readInto(Uri.parse(PEER), sb, first);
        return sb.append(']').toString();
    }
    @JavascriptInterface public void postEvent(String json) {
        try {
            JSONObject o = new JSONObject(json);
            ContentValues v = new ContentValues();
            v.put("id", o.getString("id")); v.put("ts", o.optLong("ts")); v.put("json", json);
            try { act.getContentResolver().insert(Uri.parse(OWN), v); } catch (Exception ignored) {}
            try { act.getContentResolver().insert(Uri.parse(PEER), v); } catch (Exception ignored) {}
            Intent i = new Intent("com.khutuwat.SYNC_EVENT");
            i.setPackage("com.khutuwat.sallasim");
            act.sendBroadcast(i, "com.khutuwat.permission.SYNC");
        } catch (Exception ignored) {}
    }
    @JavascriptInterface public void clearEvents() {
        try { act.getContentResolver().delete(Uri.parse(OWN), null, null); } catch (Exception ignored) {}
        try { act.getContentResolver().delete(Uri.parse(PEER), null, null); } catch (Exception ignored) {}
    }
    @JavascriptInterface public boolean peerInstalled() {
        try { act.getPackageManager().getPackageInfo("com.khutuwat.sallasim", 0); return true; }
        catch (Exception e) { return false; }
    }
    @JavascriptInterface public void printHtml(final String html, final String title) {
        act.runOnUiThread(new Runnable() { public void run() {
            final WebView w = new WebView(act);
            w.setWebViewClient(new WebViewClient() {
                public void onPageFinished(WebView v, String u) {
                    PrintManager pm = (PrintManager) act.getSystemService(Activity.PRINT_SERVICE);
                    pm.print(title, v.createPrintDocumentAdapter(title),
                        new PrintAttributes.Builder().build());
                }
            });
            w.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
        } });
    }
    @JavascriptInterface public void saveFile(final String name, final String content, final String mime) {
        act.runOnUiThread(new Runnable() { public void run() {
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                    v.put(MediaStore.Downloads.MIME_TYPE, mime);
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri uri = act.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    try (OutputStream os = act.getContentResolver().openOutputStream(uri)) {
                        os.write(content.getBytes(StandardCharsets.UTF_8));
                    }
                    Toast.makeText(act, "تم الحفظ في التنزيلات: " + name, Toast.LENGTH_LONG).show();
                } else {
                    java.io.File f = new java.io.File(act.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), name);
                    try (java.io.FileOutputStream os = new java.io.FileOutputStream(f)) {
                        os.write(content.getBytes(StandardCharsets.UTF_8));
                    }
                    Toast.makeText(act, "تم الحفظ: " + f.getAbsolutePath(), Toast.LENGTH_LONG).show();
                }
            } catch (Exception e) {
                Toast.makeText(act, "تعذّر الحفظ: " + e.getMessage(), Toast.LENGTH_LONG).show();
            }
        } });
    }
}
