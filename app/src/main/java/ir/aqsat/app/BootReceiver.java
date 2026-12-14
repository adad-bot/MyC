package ir.aqsat.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** بازسازی زمان‌بندی یادآوری‌ها پس از روشن‌شدن گوشی */
public class BootReceiver extends BroadcastReceiver {

    private static final int ALARM_BASE = 4100;
    private static final int ALARM_MAX = 60;

    @Override
    public void onReceive(Context ctx, Intent intent) {
        try {
            if (intent == null) return;
            String a = intent.getAction();
            if (a == null) return;
            if (!Intent.ACTION_BOOT_COMPLETED.equals(a)
                    && !"android.intent.action.QUICKBOOT_POWERON".equals(a)
                    && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) return;

            SharedPreferences sp = ctx.getSharedPreferences("myc_prefs", Context.MODE_PRIVATE);
            String json = sp.getString("last_schedule", "");
            if (json == null || json.isEmpty()) return;

            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;

            JSONObject root = new JSONObject(json);
            boolean sound = root.optBoolean("sound", true);
            JSONArray items = root.optJSONArray("items");
            if (items == null) return;

            int count = Math.min(items.length(), ALARM_MAX);

            for (int i = 0; i < count; i++) {
                try {
                    JSONObject it = items.getJSONObject(i);
                    long at = it.optLong("at", 0);
                    if (at <= System.currentTimeMillis()) continue;

                    Intent in = new Intent(ctx, AlarmReceiver.class);
                    in.putExtra("title", it.optString("title", "MyC"));
                    in.putExtra("body", it.optString("body", ""));
                    in.putExtra("sound", it.optBoolean("sound", sound));
                    in.putExtra("soundKey", it.optString("soundKey", "system"));

                    int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                    if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;

                    PendingIntent pi = PendingIntent.getBroadcast(ctx, ALARM_BASE + i, in, flags);

                    if (Build.VERSION.SDK_INT >= 23) {
                        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                    } else {
                        am.set(AlarmManager.RTC_WAKEUP, at, pi);
                    }
                } catch (Throwable t) { }
            }
        } catch (Throwable t) { }
    }
}
