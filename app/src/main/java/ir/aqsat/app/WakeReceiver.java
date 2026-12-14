package ir.aqsat.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;

/** دریافت زنگ بیدار باش و نمایش صفحهٔ تمام‌صفحه */
public class WakeReceiver extends BroadcastReceiver {

    public static final String CH_WAKE = "myc_wake";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String label = intent.getStringExtra("label");
        if (label == null || label.isEmpty()) label = "بیدار باش";

        try {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                PowerManager.WakeLock wl = pm.newWakeLock(
                        PowerManager.PARTIAL_WAKE_LOCK, "myc:wake");
                wl.acquire(60000);
            }
        } catch (Throwable t) { }

        Intent act = new Intent(ctx, WakeActivity.class);
        act.putExtras(intent);
        act.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);

        try {
            if (Build.VERSION.SDK_INT >= 26 && nm != null) {
                NotificationChannel ch = new NotificationChannel(
                        CH_WAKE, "بیدار باش", NotificationManager.IMPORTANCE_HIGH);
                ch.enableVibration(true);
                ch.setSound(null, null);
                nm.createNotificationChannel(ch);
            }
        } catch (Throwable t) { }

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;

        PendingIntent full = PendingIntent.getActivity(ctx, 9002, act, flags);

        try {
            ctx.startActivity(act);
        } catch (Throwable t) { }

        try {
            if (nm != null) {
                Notification.Builder b;
                if (Build.VERSION.SDK_INT >= 26) b = new Notification.Builder(ctx, CH_WAKE);
                else b = new Notification.Builder(ctx);

                b.setSmallIcon(R.drawable.ic_stat)
                        .setContentTitle("بیدار باش")
                        .setContentText(label)
                        .setContentIntent(full)
                        .setAutoCancel(true)
                        .setCategory(Notification.CATEGORY_ALARM);

                if (Build.VERSION.SDK_INT >= 29) {
                    b.setFullScreenIntent(full, true);
                }

                nm.notify(9002, b.build());
            }
        } catch (Throwable t) { }
    }
}
