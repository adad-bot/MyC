package ir.aqsat.app;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * پایگاه دادهٔ چک‌ها (SQLite) با شاخص‌گذاری، صفحه‌بندی و تراکنش.
 * نوع چک (kind) و وضعیت (status) دو ستون مستقل‌اند.
 */
public class ChequeDb extends SQLiteOpenHelper {

    public static final String DB = "myc_cheques.db";
    public static final int VERSION = 1;

    public ChequeDb(Context ctx) {
        super(ctx, DB, null, VERSION);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE cheques (" +
                "id TEXT PRIMARY KEY," +
                "kind TEXT NOT NULL," +
                "status TEXT NOT NULL," +
                "amount INTEGER NOT NULL DEFAULT 0," +
                "jdn INTEGER NOT NULL DEFAULT 0," +
                "jy INTEGER NOT NULL DEFAULT 0," +
                "jm INTEGER NOT NULL DEFAULT 0," +
                "jd INTEGER NOT NULL DEFAULT 0," +
                "party TEXT," +
                "number TEXT," +
                "bank TEXT," +
                "sayad TEXT," +
                "iban TEXT," +
                "account TEXT," +
                "nid TEXT," +
                "reason TEXT," +
                "note TEXT," +
                "photo TEXT," +
                "extra TEXT," +
                "created INTEGER NOT NULL DEFAULT 0," +
                "updated INTEGER NOT NULL DEFAULT 0" +
                ")");

        db.execSQL("CREATE INDEX idx_chq_kind ON cheques(kind)");
        db.execSQL("CREATE INDEX idx_chq_status ON cheques(status)");
        db.execSQL("CREATE INDEX idx_chq_jdn ON cheques(jdn)");
        db.execSQL("CREATE INDEX idx_chq_party ON cheques(party)");
        db.execSQL("CREATE INDEX idx_chq_amount ON cheques(amount)");
        db.execSQL("CREATE INDEX idx_chq_kind_status ON cheques(kind,status)");
        db.execSQL("CREATE INDEX idx_chq_kind_jdn ON cheques(kind,jdn)");
        db.execSQL("CREATE INDEX idx_chq_status_jdn ON cheques(status,jdn)");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldV, int newV) {
        if (oldV < 2) {
            try { db.execSQL("ALTER TABLE cheques ADD COLUMN extra TEXT"); } catch (Throwable t) { }
        }
    }

    /* ---------------- نوشتن ---------------- */
    public boolean upsert(String json) {
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            JSONObject o = new JSONObject(json);
            String id = o.optString("id", "");
            if (id.isEmpty()) return false;

            ContentValues v = values(o);
            int n = db.update("cheques", v, "id=?", new String[]{id});
            if (n == 0) db.insertWithOnConflict("cheques", null, v, SQLiteDatabase.CONFLICT_REPLACE);

            db.setTransactionSuccessful();
            return true;
        } catch (Throwable t) {
            return false;
        } finally {
            try { db.endTransaction(); } catch (Throwable t) { }
        }
    }

    public int bulkUpsert(String jsonArray) {
        SQLiteDatabase db = getWritableDatabase();
        int ok = 0;
        db.beginTransaction();
        try {
            JSONArray arr = new JSONArray(jsonArray);
            for (int i = 0; i < arr.length(); i++) {
                try {
                    JSONObject o = arr.getJSONObject(i);
                    String id = o.optString("id", "");
                    if (id.isEmpty()) continue;
                    ContentValues v = values(o);
                    int n = db.update("cheques", v, "id=?", new String[]{id});
                    if (n == 0) db.insertWithOnConflict("cheques", null, v, SQLiteDatabase.CONFLICT_REPLACE);
                    ok++;
                } catch (Throwable t) { }
            }
            db.setTransactionSuccessful();
        } catch (Throwable t) {
            return -1;
        } finally {
            try { db.endTransaction(); } catch (Throwable t) { }
        }
        return ok;
    }

    public boolean delete(String id) {
        try {
            return getWritableDatabase().delete("cheques", "id=?", new String[]{id}) > 0;
        } catch (Throwable t) { return false; }
    }

    private ContentValues values(JSONObject o) {
        ContentValues v = new ContentValues();
        v.put("id", o.optString("id", ""));
        v.put("kind", o.optString("kind", "in"));
        v.put("status", o.optString("status", "open"));
        v.put("amount", o.optLong("amount", 0));
        v.put("jdn", o.optLong("jdn", 0));
        v.put("jy", o.optInt("jy", 0));
        v.put("jm", o.optInt("jm", 0));
        v.put("jd", o.optInt("jd", 0));
        v.put("party", o.optString("party", ""));
        v.put("number", o.optString("number", ""));
        v.put("bank", o.optString("bank", ""));
        v.put("sayad", o.optString("sayad", ""));
        v.put("iban", o.optString("iban", ""));
        v.put("account", o.optString("account", ""));
        v.put("nid", o.optString("nid", ""));
        v.put("reason", o.optString("reason", ""));
        v.put("note", o.optString("note", ""));
        v.put("photo", o.optString("photo", ""));
        v.put("extra", o.optString("extra", ""));
        v.put("created", o.optLong("created", System.currentTimeMillis()));
        v.put("updated", o.optLong("updated", System.currentTimeMillis()));
        return v;
    }

    /* ---------------- خواندن با فیلتر و صفحه‌بندی ---------------- */
    public String query(String json) {
        try {
            JSONObject q = json == null ? new JSONObject() : new JSONObject(json);

            String kind = q.optString("kind", "");
            String status = q.optString("status", "");
            String search = q.optString("search", "").trim();
            long beforeJdn = q.optLong("beforeJdn", 0);
            long from = q.optLong("from", 0);
            long to = q.optLong("to", 0);
            String sort = q.optString("sort", "date");
            int dir = q.optInt("dir", -1) < 0 ? -1 : 1;
            int limit = q.optInt("limit", 40);
            int offset = q.optInt("offset", 0);

            if (limit <= 0 || limit > 500) limit = 40;
            if (offset < 0) offset = 0;

            StringBuilder where = new StringBuilder(" WHERE 1=1");
            java.util.ArrayList<String> args = new java.util.ArrayList<>();

            if (!kind.isEmpty() && !"all".equals(kind)) {
                if ("cleared".equals(kind)) {
                    where.append(" AND status IN ('cleared','deposited')");
                } else {
                    where.append(" AND kind=?");
                    args.add(kind);
                }
            }

            if (!status.isEmpty() && !"all".equals(status)) {
                where.append(" AND status=?");
                args.add(status);
            }

            if (beforeJdn > 0) {
                if (dir < 0) { where.append(" AND jdn<?"); }
                else { where.append(" AND jdn>?"); }
                args.add(String.valueOf(beforeJdn));
            }

            if (from > 0) { where.append(" AND jdn>=?"); args.add(String.valueOf(from)); }
            if (to > 0) { where.append(" AND jdn<=?"); args.add(String.valueOf(to)); }

            if (!search.isEmpty()) {
                where.append(" AND (party LIKE ? OR number LIKE ? OR bank LIKE ? OR reason LIKE ?" +
                        " OR note LIKE ? OR sayad LIKE ? OR iban LIKE ? OR account LIKE ? OR nid LIKE ?)");
                String like = "%" + search + "%";
                for (int i = 0; i < 9; i++) args.add(like);
            }

            String order;
            if ("amount".equals(sort)) order = " ORDER BY amount " + (dir < 0 ? "DESC" : "ASC");
            else if ("party".equals(sort)) order = " ORDER BY party " + (dir < 0 ? "DESC" : "ASC");
            else order = " ORDER BY jdn " + (dir < 0 ? "DESC" : "ASC");

            String[] a = args.toArray(new String[0]);
            SQLiteDatabase db = getReadableDatabase();

            long total = 0;
            Cursor cTot = db.rawQuery("SELECT COUNT(*) FROM cheques" + where, a);
            if (cTot.moveToFirst()) total = cTot.getLong(0);
            cTot.close();

            JSONArray items = new JSONArray();
            Cursor c = db.rawQuery("SELECT * FROM cheques" + where + order + " LIMIT " + limit + " OFFSET " + offset, a);

            while (c.moveToNext()) items.put(rowToJson(c));
            c.close();

            JSONObject out = new JSONObject();
            out.put("total", total);
            out.put("items", items);
            return out.toString();
        } catch (Throwable t) {
            return "{}";
        }
    }

    private JSONObject rowToJson(Cursor c) {
        JSONObject o = new JSONObject();
        try {
            o.put("id", c.getString(c.getColumnIndexOrThrow("id")));
            o.put("kind", c.getString(c.getColumnIndexOrThrow("kind")));
            o.put("status", c.getString(c.getColumnIndexOrThrow("status")));
            o.put("amount", c.getLong(c.getColumnIndexOrThrow("amount")));
            o.put("jdn", c.getLong(c.getColumnIndexOrThrow("jdn")));
            o.put("jy", c.getInt(c.getColumnIndexOrThrow("jy")));
            o.put("jm", c.getInt(c.getColumnIndexOrThrow("jm")));
            o.put("jd", c.getInt(c.getColumnIndexOrThrow("jd")));
            o.put("party", c.getString(c.getColumnIndexOrThrow("party")));
            o.put("number", c.getString(c.getColumnIndexOrThrow("number")));
            o.put("bank", c.getString(c.getColumnIndexOrThrow("bank")));
            o.put("sayad", c.getString(c.getColumnIndexOrThrow("sayad")));
            o.put("iban", c.getString(c.getColumnIndexOrThrow("iban")));
            o.put("account", c.getString(c.getColumnIndexOrThrow("account")));
            o.put("nid", c.getString(c.getColumnIndexOrThrow("nid")));
            o.put("reason", c.getString(c.getColumnIndexOrThrow("reason")));
            o.put("note", c.getString(c.getColumnIndexOrThrow("note")));
            o.put("photo", c.getString(c.getColumnIndexOrThrow("photo")));
            o.put("extra", c.getString(c.getColumnIndexOrThrow("extra")));
            o.put("created", c.getLong(c.getColumnIndexOrThrow("created")));
            o.put("updated", c.getLong(c.getColumnIndexOrThrow("updated")));
        } catch (Throwable t) { }
        return o;
    }

    public String counts() {
        try {
            SQLiteDatabase db = getReadableDatabase();
            JSONObject out = new JSONObject();

            out.put("all", countOf(db, null));
            out.put("in", countOf(db, "in"));
            out.put("out", countOf(db, "out"));
            out.put("cleared", countOf(db, "cleared"));
            out.put("open", countOf(db, "open"));

            return out.toString();
        } catch (Throwable t) { return "{}"; }
    }

    private long countOf(SQLiteDatabase db, String kind) {
        try {
            String where = " WHERE 1=1";
            java.util.ArrayList<String> args = new java.util.ArrayList<>();

            if (kind != null) {
                if ("cleared".equals(kind)) where += " AND status IN ('cleared','deposited')";
                else { where += " AND kind=?"; args.add(kind); }
            }

            Cursor c = db.rawQuery("SELECT COUNT(*) FROM cheques" + where, args.toArray(new String[0]));
            long n = 0;
            if (c.moveToFirst()) n = c.getLong(0);
            c.close();
            return n;
        } catch (Throwable t) { return 0; }
    }

    public String get(String id) {
        try {
            Cursor c = getReadableDatabase().query("cheques", null, "id=?", new String[]{id}, null, null, null);
            if (!c.moveToFirst()) { c.close(); return "{}"; }
            JSONObject o = rowToJson(c);
            c.close();
            return o.toString();
        } catch (Throwable t) { return "{}"; }
    }

    /* ---------------- تصاویر چک (فایل دائمی) ---------------- */
    private java.io.File photoDir() {
        java.io.File dir = new java.io.File(getWritableDatabase().getPath()).getParentFile();
        java.io.File photos = new java.io.File(dir, "cheque_photos");
        if (!photos.exists()) photos.mkdirs();
        return photos;
    }

    public String savePhoto(String id, String base64) {
        try {
            String safe = id.replaceAll("[^A-Za-z0-9_-]", "_");
            java.io.File f = new java.io.File(photoDir(), safe + ".jpg");

            byte[] data = android.util.Base64.decode(base64, android.util.Base64.DEFAULT);
            java.io.FileOutputStream out = new java.io.FileOutputStream(f);
            out.write(data);
            out.flush();
            out.close();

            return "cheque_photos/" + f.getName();
        } catch (Throwable t) { return ""; }
    }

    public String readPhoto(String rel) {
        try {
            if (rel == null || rel.isEmpty()) return "";
            java.io.File f = new java.io.File(getWritableDatabase().getPath()).getParentFile();
            f = new java.io.File(f, rel);
            if (!f.exists()) return "";

            java.io.FileInputStream in = new java.io.FileInputStream(f);
            byte[] buf = new byte[(int) f.length()];
            int n = in.read(buf);
            in.close();
            if (n <= 0) return "";
            return android.util.Base64.encodeToString(buf, android.util.Base64.NO_WRAP);
        } catch (Throwable t) { return ""; }
    }

    public boolean deletePhoto(String rel) {
        try {
            if (rel == null || rel.isEmpty()) return false;
            java.io.File base = new java.io.File(getWritableDatabase().getPath()).getParentFile();
            java.io.File f = new java.io.File(base, rel);
            return f.exists() && f.delete();
        } catch (Throwable t) { return false; }
    }
}
