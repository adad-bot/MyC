package ir.aqsat.app;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.util.Random;

/** صفحهٔ تمام‌صفحهٔ بیدار باش: پخش صدا، ویبره، اسنوز و حل مسئله */
public class WakeActivity extends Activity {

    private MediaPlayer player;
    private Vibrator vib;
    private Handler handler = new Handler();

    private String soundKey = "system";
    private String customUri = "";
    private boolean vibrate = true;
    private int snoozeMin = 5;
    private String dismiss = "math";
    private String label = "بیدار باش";

    private int answer = 0;
    private StringBuilder typed = new StringBuilder();
    private boolean stopped = false;

    private TextView typedView;
    private TextView msgView;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);

        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        Intent in = getIntent();
        soundKey = in.getStringExtra("soundKey");
        customUri = in.getStringExtra("customUri");
        vibrate = in.getBooleanExtra("vibrate", true);
        snoozeMin = in.getIntExtra("snoozeMin", 5);
        dismiss = in.getStringExtra("dismiss");
        label = in.getStringExtra("label");

        if (soundKey == null || soundKey.isEmpty()) soundKey = "system";
        if (label == null || label.isEmpty()) label = "بیدار باش";
        if (dismiss == null || dismiss.isEmpty()) dismiss = "math";
        if (snoozeMin <= 0) snoozeMin = 5;

        setContentView(buildUI());

        startSound();
        startVibration();
    }

    /* ---------------- رابط کاربری ---------------- */
    private View buildUI() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(22), dp(34), dp(22), dp(24));
        root.setBackgroundColor(Color.parseColor("#0B1220"));

        TextView ico = new TextView(this);
        ico.setText("⏰");
        ico.setTextSize(46);
        ico.setGravity(Gravity.CENTER);
        root.addView(ico);

        TextView title = new TextView(this);
        title.setText("بیدار باش");
        title.setTextColor(Color.parseColor("#C7D2FE"));
        title.setTextSize(14);
        title.setGravity(Gravity.CENTER);
        root.addView(title);

        TextView time = new TextView(this);
        time.setText(String.format("%02d:%02d", getIntent().getIntExtra("hour", 0), getIntent().getIntExtra("minute", 0)));
        time.setTextColor(Color.WHITE);
        time.setTextSize(56);
        time.setTypeface(Typeface.DEFAULT_BOLD);
        time.setGravity(Gravity.CENTER);
        root.addView(time);

        TextView lbl = new TextView(this);
        lbl.setText(label);
        lbl.setTextColor(Color.parseColor("#E5E7EB"));
        lbl.setTextSize(15);
        lbl.setGravity(Gravity.CENTER);
        root.addView(lbl);

        TextView sub = new TextView(this);
        sub.setText("برای خاموش‌کردن، " + ("tap".equals(dismiss) ? "دکمه را نگه دار" : "مسئله را حل کن"));
        sub.setTextColor(Color.parseColor("#93A4BF"));
        sub.setTextSize(12);
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, dp(10), 0, dp(12));
        root.addView(sub);

        if ("tap".equals(dismiss)) {
            final Button hold = new Button(this);
            hold.setText("نگه دار تا خاموش شود");
            hold.setTextSize(14);
            hold.setBackgroundColor(Color.parseColor("#1F2A44"));
            hold.setTextColor(Color.WHITE);
            hold.setPadding(dp(18), dp(16), dp(18), dp(16));

            hold.setOnTouchListener(new View.OnTouchListener() {
                private Runnable fire;
                public boolean onTouch(View v, android.view.MotionEvent e) {
                    if (e.getAction() == android.view.MotionEvent.ACTION_DOWN) {
                        if (fire != null) handler.removeCallbacks(fire);
                        fire = new Runnable() { public void run() { stopAll(); } };
                        handler.postDelayed(fire, 1200);
                        v.setAlpha(0.7f);
                    } else if (e.getAction() == android.view.MotionEvent.ACTION_UP || e.getAction() == android.view.MotionEvent.ACTION_CANCEL) {
                        if (fire != null) handler.removeCallbacks(fire);
                        v.setAlpha(1f);
                    }
                    return true;
                }
            });
            root.addView(hold);
        } else {
            Random r = new Random();
            int a = 3 + r.nextInt(9);
            int bb = 2 + r.nextInt(9);
            answer = a + bb;

            TextView q = new TextView(this);
            q.setText("حاصل " + a + " + " + bb + " چند است؟");
            q.setTextColor(Color.WHITE);
            q.setTextSize(18);
            q.setTypeface(Typeface.DEFAULT_BOLD);
            q.setGravity(Gravity.CENTER);
            root.addView(q);

            typedView = new TextView(this);
            typedView.setText("—");
            typedView.setTextColor(Color.parseColor("#A5B4FC"));
            typedView.setTextSize(26);
            typedView.setGravity(Gravity.CENTER);
            typedView.setPadding(0, dp(8), 0, dp(8));
            root.addView(typedView);

            msgView = new TextView(this);
            msgView.setTextColor(Color.parseColor("#FCA5A5"));
            msgView.setTextSize(12);
            msgView.setGravity(Gravity.CENTER);
            root.addView(msgView);

            LinearLayout pad = new LinearLayout(this);
            pad.setOrientation(LinearLayout.VERTICAL);

            for (int r2 = 0; r2 < 4; r2++) {
                LinearLayout row = new LinearLayout(this);
                row.setOrientation(LinearLayout.HORIZONTAL);
                row.setGravity(Gravity.CENTER);

                for (int c = 0; c < 3; c++) {
                    final int val = r2 * 3 + c + 1;
                    if (val > 9) {
                        Button del = mkKey("⌫");
                        del.setOnClickListener(new View.OnClickListener() {
                            public void onClick(View v) {
                                if (typed.length() > 0) typed.deleteCharAt(typed.length() - 1);
                                typedView.setText(typed.length() == 0 ? "—" : typed.toString());
                            }
                        });
                        row.addView(del);

                        Button ok = mkKey("✓");
                        ok.setBackgroundColor(Color.parseColor("#4F46E5"));
                        ok.setOnClickListener(new View.OnClickListener() {
                            public void onClick(View v) { checkAnswer(); }
                        });
                        row.addView(ok);
                        c = 3;
                        continue;
                    }

                    Button k = mkKey(String.valueOf(val));
                    k.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) {
                            typed.append(val);
                            typedView.setText(typed.toString());
                        }
                    });
                    row.addView(k);
                }
                pad.addView(row);
            }

            Button zero = mkKey("0");
            zero.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    typed.append("0");
                    typedView.setText(typed.toString());
                }
            });
            pad.addView(zero);

            root.addView(pad);
        }

        Button snooze = new Button(this);
        snooze.setText("تعویق " + snoozeMin + " دقیقه");
        snooze.setTextSize(13);
        snooze.setBackgroundColor(Color.parseColor("#111A2B"));
        snooze.setTextColor(Color.parseColor("#A5B4FC"));
        snooze.setPadding(dp(16), dp(12), dp(16), dp(12));

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(16);
        snooze.setLayoutParams(lp);

        snooze.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { snooze(); }
        });
        root.addView(snooze);

        return root;
    }

    private Button mkKey(String txt) {
        Button b = new Button(this);
        b.setText(txt);
        b.setTextSize(20);
        b.setTextColor(Color.WHITE);
        b.setBackgroundColor(Color.parseColor("#182238"));

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(72), dp(58));
        lp.setMargins(dp(5), dp(5), dp(5), dp(5));
        b.setLayoutParams(lp);
        return b;
    }

    private void checkAnswer() {
        try {
            int got = Integer.parseInt(typed.toString());
            if (got == answer) {
                stopAll();
            } else {
                typed.setLength(0);
                typedView.setText("—");
                if (msgView != null) msgView.setText("اشتباه بود؛ دوباره تلاش کن");
            }
        } catch (Exception e) {
            if (msgView != null) msgView.setText("عدد را وارد کن");
        }
    }

    /* ---------------- صدا ---------------- */
    private int resForKey(String key) {
        switch (key) {
            case "w1": return R.raw.wake_1;
            case "w2": return R.raw.wake_2;
            case "w3": return R.raw.wake_3;
            case "w4": return R.raw.wake_4;
            case "w5": return R.raw.wake_5;
            case "w6": return R.raw.wake_6;
            default: return 0;
        }
    }

    private void startSound() {
        try {
            Uri uri;
            if ("custom".equals(soundKey) && customUri != null && !customUri.isEmpty()) {
                uri = Uri.parse(customUri);
            } else if ("system".equals(soundKey)) {
                uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
                if (uri == null) uri = android.provider.Settings.System.DEFAULT_NOTIFICATION_URI;
            } else {
                int res = resForKey(soundKey);
                if (res == 0) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
                else uri = Uri.parse("android.resource://" + getPackageName() + "/" + res);
            }

            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
            player.setDataSource(this, uri);
            player.setLooping(true);
            player.prepare();
            player.start();
        } catch (Throwable t) { }
    }

    private void startVibration() {
        if (!vibrate) return;
        try {
            vib = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (vib == null) return;

            long[] pattern = new long[]{0, 700, 500, 700, 800};

            if (Build.VERSION.SDK_INT >= 26) {
                vib.vibrate(VibrationEffect.createWaveform(pattern, 0));
            } else {
                vib.vibrate(pattern, 0);
            }
        } catch (Throwable t) { }
    }

    private void stopAll() {
        if (stopped) return;
        stopped = true;

        try { if (player != null) { if (player.isPlaying()) player.stop(); player.release(); } } catch (Throwable t) { }
        player = null;

        try { if (vib != null) vib.cancel(); } catch (Throwable t) { }

        finish();
    }

    private void snooze() {
        try {
            Intent i = new Intent(this, WakeReceiver.class);
            i.putExtra("label", label);
            i.putExtra("soundKey", soundKey);
            i.putExtra("customUri", customUri);
            i.putExtra("vibrate", vibrate);
            i.putExtra("snoozeMin", snoozeMin);
            i.putExtra("dismiss", dismiss);
            i.putExtra("hour", getIntent().getIntExtra("hour", 0));
            i.putExtra("minute", getIntent().getIntExtra("minute", 0));

            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pi = PendingIntent.getBroadcast(this, 9001, i, flags);

            AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
            long at = System.currentTimeMillis() + snoozeMin * 60000L;

            if (am != null) {
                if (Build.VERSION.SDK_INT >= 21) {
                    am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, null), pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, at, pi);
                }
            }

            Toast.makeText(this, "تعویق " + snoozeMin + " دقیقه", Toast.LENGTH_SHORT).show();
        } catch (Throwable t) { }

        stopAll();
    }

    @Override
    public void onBackPressed() {
        /* بستن با دکمهٔ برگشت ممنوع؛ باید چالش حل شود */
        Toast.makeText(this, "برای خاموش‌کردن، " + ("tap".equals(dismiss) ? "دکمه را نگه دار" : "مسئله را حل کن"), Toast.LENGTH_SHORT).show();
    }

    @Override
    protected void onDestroy() {
        try { if (player != null) { if (player.isPlaying()) player.stop(); player.release(); } } catch (Throwable t) { }
        try { if (vib != null) vib.cancel(); } catch (Throwable t) { }
        super.onDestroy();
    }

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density + 0.5f);
    }
}
