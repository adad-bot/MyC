package ir.aqsat.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

/** نمایش اعلان سررسید با صدای انتخابی کاربر */
public class AlarmReceiver extends BroadcastReceiver {

    public static final String CH_SOUND = "myc_sound";
    public static final String CH_SILENT = "myc_silent";

    /** شناسهٔ منبع صدا برای هر کلید */
    private static int resForKey(String key) {
        if (key == null) return 0;
        switch (key) {
            case "a1": return R.raw.alarm_1;
            case "a2": return R.raw.alarm_2;
            case "a3": return R.raw.alarm_3;
            case "a4": return R.raw.alarm_4;
            case "a5": return R.raw.alarm_5;
            case "a6": return R.raw.alarm_6;
            case "a7": return R.raw.alarm_7;
            case "a8": return R.raw.alarm_8;
            default: return 0;
        }
    }

    private static String channelId(String soundKey) {
        if (soundKey == null || soundKey.isEmpty() || "none".equals(soundKey)) return CH_SILENT;
        if ("system".equals(soundKey)) return CH_SOUND;
        return "myc_alarm_" + soundKey;
    }

    private static Uri soundUri(Context ctx, String soundKey) {
        if ("system".equals(soundKey)) {
            return android.provider.Settings.System.DEFAULT_NOTIFICATION_URI;
        }
        int res = resForKey(soundKey);
        if (res == 0) return android.provider.Settings.System.DEFAULT_NOTIFICATION_URI;
        return Uri.parse("android.resource://" + ctx.getPackageName() + "/" + res);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        boolean sound = intent.getBooleanExtra("sound", true);
        String soundKey = intent.getStringExtra("soundKey");

        if (!sound || soundKey == null || soundKey.isEmpty()) soundKey = sound ? "system" : "none";

        if (title == null || title.isEmpty()) title = "MyC";
        if (body == null) body = "";

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        String chId = channelId(soundKey);

        if (Build.VERSION.SDK_INT >= 26) {
            if (CH_SILENT.equals(chId)) {
                if (nm.getNotificationChannel(CH_SILENT) == null) {
                    NotificationChannel q = new NotificationChannel(
                            CH_SILENT, "یادآوری (بی‌صدا)", NotificationManager.IMPORTANCE_LOW);
                    q.setSound(null, null);
                    nm.createNotificationChannel(q);
                }
            } else {
                NotificationChannel existing = nm.getNotificationChannel(chId);
                if (existing == null) {
                    NotificationChannel s = new NotificationChannel(
                            chId,
                            "یادآوری با صدا (" + (resForKey(soundKey) != 0 || "system".equals(soundKey) ? "انتخابی" : "سیستم") + ")",
                            NotificationManager.IMPORTANCE_HIGH);
                    s.enableVibration(true);

                    AudioAttributes attrs = new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ALARM)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build();

                    s.setSound(soundUri(ctx, soundKey), attrs);
                    nm.createNotificationChannel(s);
                }
            }
        }

        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent content = PendingIntent.getActivity(ctx, 0, open, flags);

        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            b = new Notification.Builder(ctx, chId);
        } else {
            b = new Notification.Builder(ctx);
            b.setPriority(sound ? Notification.PRIORITY_HIGH : Notification.PRIORITY_LOW);
            if (sound) {
                b.setSound(soundUri(ctx, soundKey));
                if (Build.VERSION.SDK_INT >= 21) {
                    b.setDefaults(Notification.DEFAULT_VIBRATE);
                }
            }
        }

        b.setSmallIcon(R.drawable.ic_stat)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setContentIntent(content)
                .setAutoCancel(true);

        nm.notify((int) (System.currentTimeMillis() % 100000), b.build());
    }
}
