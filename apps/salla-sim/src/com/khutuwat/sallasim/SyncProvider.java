package com.khutuwat.sallasim;
import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.net.Uri;
// مخزن أحداث المحاكاة: التطبيق الشقيق الموقّع بنفس المفتاح يقرأ ويكتب هنا،
// فتتزامن الطلبات والاستبدالات والمخزون محلياً على نفس الجوال دون نت.
public class SyncProvider extends ContentProvider {
    private SQLiteOpenHelper helper;
    public boolean onCreate() {
        helper = new SQLiteOpenHelper(getContext(), "sync.db", null, 1) {
            public void onCreate(SQLiteDatabase db) {
                db.execSQL("CREATE TABLE events(id TEXT PRIMARY KEY, ts INTEGER, json TEXT)");
            }
            public void onUpgrade(SQLiteDatabase db, int o, int n) {}
        };
        return true;
    }
    public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        return helper.getReadableDatabase().query("events", new String[]{"json"}, null, null, null, null, "ts ASC");
    }
    public Uri insert(Uri u, ContentValues v) {
        helper.getWritableDatabase().insertWithOnConflict("events", null, v, SQLiteDatabase.CONFLICT_IGNORE);
        return u;
    }
    public int delete(Uri u, String s, String[] a) {
        return helper.getWritableDatabase().delete("events", null, null);
    }
    public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
    public String getType(Uri u) { return "vnd.android.cursor.dir/events"; }
}
