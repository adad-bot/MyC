package ir.aqsat.app;

import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;

import java.io.InputStream;
import java.util.Calendar;

/**
 * محافظ تاریخ پایان کار نرم‌افزار.
 *
 * پس از ۵ فروردین ۱۴۰۶ نرم‌افزار کاملاً غیرفعال می‌شود؛ مستقل از تمدید.
 * برای اینکه عقب‌بردن ساعت سیستم یا حذف/نصب دوبارهٔ برنامه دور بزند:
 *  - آخرین روز دیده‌شده در حافظهٔ داخلی و در فایل عمومی Documents/MyC ذخیره می‌شود
 *  - تاریخ مؤثر = بیشترین مقدار بین ساعت فعلی و آخرین روز ذخیره‌شده
 *  - فایل عمومی پس از حذف برنامه هم باقی می‌ماند
 */
public final class LicenseGuard {

    private static final int JY = 1406;
    private static final int JM = 1;
    private static final int JD = 5;

    private static final String PREF = "myc_guard";
    private static final String KEY_SEEN = "seen_jdn";
    private static final String FILE_NAME = "myc_guard.dat";

    private LicenseGuard() { }

    /* ---------- تبدیل تقویم ---------- */

    public static long jalaliToJdn(int jy, int jm, int jd) {
        int base = jy - (jy >= 0 ? 474 : 473);
        int y = 474 + (base % 2820);
        int m = (jm <= 7) ? (jm - 1) * 31 : (jm - 7) * 30 + 186;
        return (long) jd + m
                + (long) Math.floor((y * 682 - 110) / 2816.0)
                + (long) (y - 1) * 365
                + (long) Math.floor(base / 2820.0) * 1029983L
                + 1948320L;
    }

    public static long gregorianToJdn(int gy, int gm, int gd) {
        int a = (14 - gm) / 12;
        int y = gy + 4800 - a;
        int m = gm + 12 * a - 3;
        return (long) gd + (153L * m + 2) / 5 + 365L * y + y / 4 - y / 100 + y / 400 - 32045L;
    }

    private static long todayJdn() {
        Calendar c = Calendar.getInstance();
        return gregorianToJdn(c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    public static long cutoffJdn() {
        return jalaliToJdn(JY, JM, JD);
    }

    /* ---------- ذخیره‌سازی ---------- */

    private static long readPref(Context ctx) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE);
            return sp.getLong(KEY_SEEN, 0L);
        } catch (Throwable t) {
            return 0L;
        }
    }

    private static void writePref(Context ctx, long jdn) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE);
            sp.edit().putLong(KEY_SEEN, jdn).apply();
        } catch (Throwable t) { }
    }

    /** خواندن فایل عمومی Documents/MyC/myc_guard.dat */
    private static long readPublic(Context ctx) {
        Cursor c = null;
        InputStream in = null;
        try {
            Uri base = MediaStore.Files.getContentUri("external");
            String sel = MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?";
            String[] args = new String[]{"myc_guard%"};

            c = ctx.getContentResolver().query(base,
                    new String[]{MediaStore.MediaColumns._ID}, sel, args, "_id DESC");
            if (c == null || !c.moveToFirst()) return 0L;

            long id = c.getLong(0);
            Uri fileUri = android.content.ContentUris.withAppendedId(base, id);
            in = ctx.getContentResolver().openInputStream(fileUri);
            if (in == null) return 0L;

            byte[] buf = new byte[64];
            int n = in.read(buf);
            if (n <= 0) return 0L;

            String txt = new String(buf, 0, n, "UTF-8").trim();
            return Long.parseLong(txt);
        } catch (Throwable t) {
            return 0L;
        } finally {
            try { if (in != null) in.close(); } catch (Throwable t) { }
            try { if (c != null) c.close(); } catch (Throwable t) { }
        }
    }

    /** نوشتن فایل عمومی (تا حذف برنامه هم مقاوم باشد) */
    private static void writePublic(Context ctx, long jdn) {
        try {
            Uri base = MediaStore.Files.getContentUri("external");
            String sel = MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?";
            String[] args = new String[]{"myc_guard%"};

            long existingId = -1;
            Cursor c = ctx.getContentResolver().query(base,
                    new String[]{MediaStore.MediaColumns._ID}, sel, args, "_id DESC");
            if (c != null) {
                if (c.moveToFirst()) existingId = c.getLong(0);
                c.close();
            }

            byte[] data = String.valueOf(jdn).getBytes("UTF-8");

            if (existingId > 0) {
                Uri uri = android.content.ContentUris.withAppendedId(base, existingId);
                java.io.OutputStream out = ctx.getContentResolver().openOutputStream(uri, "wt");
                if (out != null) {
                    out.write(data);
                    out.flush();
                    out.close();
                    return;
                }
            }

            /* ساخت فایل تازه */
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, FILE_NAME);
            v.put(MediaStore.MediaColumns.MIME_TYPE, "application/octet-stream");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOCUMENTS + "/MyC");
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            }

            Uri uri = ctx.getContentResolver().insert(base, v);
            if (uri == null) return;

            java.io.OutputStream out = ctx.getContentResolver().openOutputStream(uri);
            if (out == null) return;
            out.write(data);
            out.flush();
            out.close();

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues done = new ContentValues();
                done.put(MediaStore.MediaColumns.IS_PENDING, 0);
                ctx.getContentResolver().update(uri, done, null, null);
            }
        } catch (Throwable t) { }
    }


    /* ---------- ساعت معتبر شبکه (ضد عقب‌بردن ساعت و ضد نصب دوباره) ---------- */

    public interface NetResult { void done(boolean locked, boolean ok); }

    /** هدر Date یک سرور HTTPS را می‌خواند؛ فقط تاریخ را بالا می‌برد، هرگز پایین نمی‌آورد */
    public static void checkNetworkAsync(final Context ctx, final NetResult cb) {
        new Thread(new Runnable() {
            @Override public void run() {
                boolean locked = false;
                boolean ok = false;
                java.net.HttpURLConnection con = null;
                try {
                    java.net.URL url = new java.net.URL("https://clients3.google.com/generate_204");
                    con = (java.net.HttpURLConnection) url.openConnection();
                    con.setConnectTimeout(2500);
                    con.setReadTimeout(2500);
                    con.setRequestMethod("HEAD");
                    con.setInstanceFollowRedirects(false);
                    int code = con.getResponseCode();
                    String dateStr = con.getHeaderField("Date");
                    if (code > 0 && dateStr != null) {
                        ok = true;
                        java.text.SimpleDateFormat f = new java.text.SimpleDateFormat(
                                "EEE, dd MMM yyyy HH:mm:ss z", java.util.Locale.US);
                        java.util.Date d = f.parse(dateStr);
                        if (d != null) {
                            java.util.Calendar c = java.util.Calendar.getInstance();
                            c.setTime(d);
                            long jdn = gregorianToJdn(c.get(java.util.Calendar.YEAR),
                                    c.get(java.util.Calendar.MONTH) + 1,
                                    c.get(java.util.Calendar.DAY_OF_MONTH));
                            if (jdn >= cutoffJdn()) {
                                locked = true;
                            }
                            /* ثبت تاریخ معتبر برای اجراهای بعدی */
                            long seen = maxSeen(ctx);
                            if (jdn > seen) {
                                writePref(ctx, jdn);
                                writePublic(ctx, jdn);
                            }
                        }
                    }
                } catch (Throwable t) {
                    /* آفلاین: چیزی تغییر نمی‌کند */
                } finally {
                    try { if (con != null) con.disconnect(); } catch (Throwable t) { }
                }
                if (cb != null) {
                    final boolean l = locked;
                    final boolean o = ok;
                    try {
                        if (ctx instanceof android.app.Activity) {
                            ((android.app.Activity) ctx).runOnUiThread(new Runnable() {
                                @Override public void run() { cb.done(l, o); }
                            });
                        } else {
                            cb.done(l, o);
                        }
                    } catch (Throwable t) { }
                }
            }
        }).start();
    }

    /* ---------- منطق اصلی ---------- */

    /** بیشترین روزی که تا حالا دیده شده (داخلی + عمومی) */
    public static long maxSeen(Context ctx) {
        long a = readPref(ctx);
        long b = readPublic(ctx);
        return Math.max(a, b);
    }

    /** آیا نرم‌افزار باید قفل باشد؟ */
    public static boolean isLocked(Context ctx) {
        long now = todayJdn();
        long seen = maxSeen(ctx);

        long eff = Math.max(now, seen);

        if (eff > seen) {
            writePref(ctx, eff);
            writePublic(ctx, eff);
        }

        return eff >= cutoffJdn();
    }

    /** آیا سابقه‌ای از اجرای قبلی وجود دارد؟ */
    public static boolean hasRecord(Context ctx) {
        return maxSeen(ctx) > 0L;
    }

    /** تاریخ مؤثر برای نمایش */
    public static long effectiveJdn(Context ctx) {
        return Math.max(todayJdn(), maxSeen(ctx));
    }

    /** فقط برای تست: پاک کردن نشانه‌ها */
    public static void reset(Context ctx) {
        try { writePref(ctx, 0L); } catch (Throwable t) { }
    }
}
