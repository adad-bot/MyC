package ir.aqsat.app;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * پوستهٔ اندروید برای MyC.
 * - صفحهٔ وب را آفلاین اجرا می‌کند
 * - پشتیبان را در پوشهٔ Download ذخیره می‌کند
 * - انتخاب فایل برای بازیابی را فعال می‌کند
 * - اعلان‌های سررسید را با AlarmManager زمان‌بندی می‌کند
 */

/* نگه‌داری گاوصندوق رمزگشایی‌شده در حافظه (بدون نوشتن روی دیسک) */
final class SealVaultHolder {
    static SealVault VAULT = null;
}

public class MainActivity extends Activity {

    private String pendingMigrate = null;

    private static final int REQ_PICK_FILE = 1001;
    private static final int REQ_NOTIF = 1002;
    private static final int REQ_RINGTONE = 1010;

    private android.media.MediaPlayer wakePlayer = null;

    /* پخش صدای آلارم (پیش‌نمایش و آلارم داخل برنامه) */
    private android.media.MediaPlayer alarmPlayer = null;
    private android.media.Ringtone alarmRingtone = null;
    private static final int REQ_QR = 1003;
    private static final int REQ_PHOTO = 1004;
    private Uri photoUri = null;
    private Uri qrUri = null;
    private static final int ALARM_BASE = 4100;
    private static final int ALARM_MAX = 60;

    private WebView web;
    private Uri renewUri = null;
    private ValueCallback<Uri[]> pendingFileCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);


        /* رمزگشایی دارایی‌های محافظت‌شده در حافظه */
        try {
            if (SealVaultHolder.VAULT == null) {
                SealVaultHolder.VAULT = SealVault.open(this);
            }
        } catch (Throwable t) { }

        /* قفل دائمی پس از ۵ فروردین ۱۴۰۶ — پیش از هر چیز */
        boolean __hadRecord = false;
        try { __hadRecord = LicenseGuard.hasRecord(this); } catch (Throwable t) { }

        try {
            if (LicenseGuard.isLocked(this)) {
                /* منقضی: فقط صفحهٔ اصلی باز می‌شود؛ بقیهٔ بخش‌ها در صفحه پیام می‌دهند */
                __expired = true;
            }
        } catch (Throwable t) { }

        /* نصب تازه بدون سابقه: تا تأیید اعتبار از سرور، برنامه باز نمی‌شود */
        try {
            if (!__hadRecord) {
                showVerifyScreen();
                return;
            }
        } catch (Throwable t) { }

        /* ساعت معتبر سرور (ضد عقب‌بردن ساعت و ضد نصب دوباره) */
        try {
            LicenseGuard.checkNetworkAsync(this, new LicenseGuard.NetResult() {
                @Override public void done(boolean locked, boolean ok) {
                    if (locked) {
                        /* منقضی: صفحه باز می‌ماند، فقط بخش‌ها مسدود می‌شوند */
                        __expired = true;
                        tellWebExpired();
                    }
                }
            });
        } catch (Throwable t) { }
        /* رنگ پیش‌فرض نوارهای سیستم پیش از آماده شدن صفحه */
        try {
            getWindow().setNavigationBarColor(android.graphics.Color.parseColor("#4f46e5"));
            getWindow().setStatusBarColor(android.graphics.Color.parseColor("#4f46e5"));
            getWindow().setNavigationBarDividerColor(android.graphics.Color.parseColor("#4f46e5"));
        } catch (Throwable t) { }

        try { android.webkit.WebView.setWebContentsDebuggingEnabled(true); } catch (Throwable t) { }

        web = new WebView(this);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);

        web.setWebViewClient(new WebViewClient());

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view,
                                             ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (pendingFileCallback != null) {
                    pendingFileCallback.onReceiveValue(null);
                }
                pendingFileCallback = callback;
                try {
                    Intent intent = params.createIntent();
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(intent, REQ_PICK_FILE);
                    return true;
                } catch (Exception e) {
                    pendingFileCallback = null;
                    return false;
                }
            }

            @Override
            public boolean onJsAlert(WebView view, String url, String message, final android.webkit.JsResult result) {
                new android.app.AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setPositiveButton("باشه", (d, w) -> result.confirm())
                        .setOnCancelListener(d -> result.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView view, String url, String message, final android.webkit.JsResult result) {
                new android.app.AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setPositiveButton("بله", (d, w) -> result.confirm())
                        .setNegativeButton("نه", (d, w) -> result.cancel())
                        .setOnCancelListener(d -> result.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onJsPrompt(WebView view, String url, String message, String defaultValue,
                                      final android.webkit.JsPromptResult result) {
                final android.widget.EditText input = new android.widget.EditText(MainActivity.this);
                input.setText(defaultValue == null ? "" : defaultValue);
                new android.app.AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setView(input)
                        .setPositiveButton("تایید", (d, w) -> result.confirm(input.getText().toString()))
                        .setNegativeButton("انصراف", (d, w) -> result.cancel())
                        .setOnCancelListener(d -> result.cancel())
                        .show();
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "AndroidAqsat");

        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(web);

        requestPhonePerm();
        /* سرو کردن assets از یک مبدأ https تا Worker و WASM (OCR) کار کنند */
        try {
            final androidx.webkit.WebViewAssetLoader assetLoader =
                    new androidx.webkit.WebViewAssetLoader.Builder()
                            .addPathHandler("/assets/",
                                    new androidx.webkit.WebViewAssetLoader.PathHandler() {
                                        @Override
                                        public android.webkit.WebResourceResponse handle(String path) {
                                            try {
                                                final String clean = path.startsWith("/") ? path.substring(1) : path;
                                                final byte[] data = (SealVaultHolder.VAULT == null) ? null : SealVaultHolder.VAULT.get(clean);

                                                if (data != null) {
                                                    java.util.Map<String, String> headers = new java.util.HashMap<String, String>();
                                                    headers.put("Cache-Control", "no-store");
                                                    headers.put("X-Content-Type-Options", "nosniff");
                                                    return new android.webkit.WebResourceResponse(
                                                            SealVault.mimeOf(clean), "UTF-8", 200, "OK", headers,
                                                            new java.io.ByteArrayInputStream(data));
                                                }

                                                java.io.InputStream in = getAssets().open(
                                                        clean, android.content.res.AssetManager.ACCESS_STREAMING);
                                                return new android.webkit.WebResourceResponse(
                                                        SealVault.mimeOf(clean), null, in);
                                            } catch (Throwable t) {
                                                return null;
                                            }
                                        }
                                    })
                            .build();

            web.setWebViewClient(new android.webkit.WebViewClient() {
                @Override
                public android.webkit.WebResourceResponse shouldInterceptRequest(
                        android.webkit.WebView view, android.webkit.WebResourceRequest request) {
                    try {
                        return assetLoader.shouldInterceptRequest(request.getUrl());
                    } catch (Throwable t) {
                        return null;
                    }
                }

                @Override
                public void onPageStarted(android.webkit.WebView view, String url,
                                          android.graphics.Bitmap favicon) {
                    /* تزریق داده پیش از اجرای اسکریپت‌های برنامه */
                    applyPendingMigrate(view);
                }
            });
        } catch (Throwable t) { }

        /* مهاجرت داده از origin قدیمی file:// به origin جدید https (یک‌بار) */
        migrateFromFile(web);

        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");

        // اجازهٔ اعلان در اندروید ۱۳ و بالاتر
        // درخواست اعلان فقط یک‌بار؛ بعداً از داخل اپ هم درخواست می‌شود
        askNotificationPermission();
    }

    /* ---------------- مهاجرت داده از file:// به https ---------------- */
    private void migrateFromFile(final WebView target) {
        try {
            final android.content.SharedPreferences sp =
                    getSharedPreferences("myc_migrate", MODE_PRIVATE);

            if (sp.getBoolean("done_v1", false)) return;

            final WebView tmp = new WebView(this);
            tmp.getSettings().setJavaScriptEnabled(true);
            tmp.getSettings().setDomStorageEnabled(true);
            tmp.getSettings().setDatabaseEnabled(true);
            tmp.getSettings().setAllowFileAccess(true);
            tmp.getSettings().setAllowFileAccessFromFileURLs(true);
            tmp.getSettings().setAllowUniversalAccessFromFileURLs(true);

            tmp.setWebViewClient(new android.webkit.WebViewClient() {
                private int tries = 0;

                @Override
                public void onPageFinished(WebView v, String url) {
                    pollMig(tmp, sp, target, 0);
                }
            });

            tmp.loadUrl("file:///android_asset/migrate.html");
        } catch (Throwable t) { }
    }

    /** آیا دادهٔ قابل مهاجرت (localStorage یا IndexedDB) وجود دارد؟ */
    private boolean hasMigratableData(String data) {
        try {
            org.json.JSONObject o = new org.json.JSONObject(data);

            org.json.JSONObject ls = o.optJSONObject("ls");
            if (ls != null && ls.length() > 0) return true;

            org.json.JSONObject idb = o.optJSONObject("idb");
            if (idb != null) {
                java.util.Iterator<String> it = idb.keys();
                while (it.hasNext()) {
                    org.json.JSONObject st = idb.optJSONObject(it.next());
                    if (st == null) continue;
                    org.json.JSONArray keys = st.optJSONArray("keys");
                    if (keys != null && keys.length() > 0) return true;
                }
            }
        } catch (Throwable t) { }
        return false;
    }

    private void applyPendingMigrate(WebView view) {
        try {
            if (pendingMigrate == null || pendingMigrate.length() < 3) return;

            final String payload = pendingMigrate;
            pendingMigrate = null;

            final String js = "(function(){" +
                    "try{var d=JSON.parse(" + org.json.JSONObject.quote(payload) + ");" +
                    "if(d.ls){for(var k in d.ls){try{localStorage.setItem(k,d.ls[k]);}catch(e){}}}" +
                    "if(d.idb){Object.keys(d.idb).forEach(function(n){" +
                    "  try{" +
                    "    var rec=d.idb[n];" +
                    "    var req=indexedDB.open('myc_db',1);" +
                    "    req.onupgradeneeded=function(){try{if(!req.result.objectStoreNames.contains(n))req.result.createObjectStore(n);}catch(e){}};" +
                    "    req.onsuccess=function(){" +
                    "      try{" +
                    "        var db=req.result;" +
                    "        if(!db.objectStoreNames.contains(n)){db.close();return;}" +
                    "        var tx=db.transaction(n,'readwrite');" +
                    "        var st=tx.objectStore(n);" +
                    "        for(var i=0;i<rec.keys.length;i++){try{st.put(rec.vals[i],rec.keys[i]);}catch(e){}}" +
                    "      }catch(e){}" +
                    "    };" +
                    "  }catch(e){}" +
                    "});}" +
                    "return 'ok';}catch(e){return 'err';}})();";

            view.post(() -> {
                try { view.evaluateJavascript(js, null); } catch (Throwable t) { }
            });
        } catch (Throwable t) { }
    }
    private void pollMig(final WebView tmp, final android.content.SharedPreferences sp,
                         final WebView target, final int attempt) {
        if (attempt > 40) {
            try { sp.edit().putBoolean("done_v1", true).apply(); } catch (Throwable t) { }
            try { tmp.destroy(); } catch (Throwable t) { }
            return;
        }

        try {
            tmp.evaluateJavascript("window.__MIG_READY ? window.__MIG : ''", value -> {
                String data = null;

                try {
                    if (value != null && value.length() > 2 && !"null".equals(value)) {
                        data = new org.json.JSONTokener(value).nextValue().toString();
                    }
                } catch (Throwable t) { }

                if (data != null && data.length() >= 3 && !hasMigratableData(data)) {
                    /* دادهٔ قدیمی وجود ندارد؛ نه تزریق کن نه صفحه را دوباره بارگذاری کن */
                    try { sp.edit().putBoolean("done_v1", true).apply(); } catch (Throwable t) { }
                    try { tmp.destroy(); } catch (Throwable t) { }
                    return;
                }

                if (data == null || data.length() < 3) {
                    new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(
                            () -> pollMig(tmp, sp, target, attempt + 1), 250);
                    return;
                }

                final String payload = data;

                try {
                    pendingMigrate = payload;
                    sp.edit().putBoolean("done_v1", true).apply();

                    /* بارگذاری مجدد تا داده پیش از اجرای اسکریپت‌ها تزریق شود */
                    target.post(() -> {
                        try { target.reload(); } catch (Throwable t) { }
                    });

                    try { tmp.destroy(); } catch (Throwable t) { }
                } catch (Throwable t) { }
            });
        } catch (Throwable t) {
            try { sp.edit().putBoolean("done_v1", true).apply(); } catch (Throwable t2) { }
        }
    }
    /** شناسهٔ منبع صدا برای کلید صدا */
    private int alarmRes(String key) {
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

    /** پخش صدای آلارم انتخاب‌شده */
    private void playAlarmSound(final String key) {
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    stopAlarmSound();

                    if ("system".equals(key)) {
                        android.net.Uri u = android.provider.Settings.System.DEFAULT_NOTIFICATION_URI;
                        alarmRingtone = android.media.RingtoneManager.getRingtone(MainActivity.this, u);
                        if (alarmRingtone != null) {
                            if (Build.VERSION.SDK_INT >= 21) {
                                alarmRingtone.setAudioAttributes(new android.media.AudioAttributes.Builder()
                                        .setUsage(android.media.AudioAttributes.USAGE_ALARM)
                                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                        .build());
                            }
                            alarmRingtone.play();
                        }
                        return;
                    }

                    int res = alarmRes(key);
                    if (res <= 0) return;

                    android.media.MediaPlayer mp = android.media.MediaPlayer.create(MainActivity.this, res);
                    if (mp == null) return;

                    if (Build.VERSION.SDK_INT >= 21) {
                        mp.setAudioAttributes(new android.media.AudioAttributes.Builder()
                                .setUsage(android.media.AudioAttributes.USAGE_ALARM)
                                .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                .build());
                    }

                    mp.setOnCompletionListener(new android.media.MediaPlayer.OnCompletionListener() {
                        public void onCompletion(android.media.MediaPlayer m) {
                            try { m.release(); } catch (Throwable t) { }
                        }
                    });

                    alarmPlayer = mp;
                    mp.start();
                } catch (Throwable t) { }
            }
        });
    }

    /** توقف پخش صدا */
    private void stopAlarmSound() {
        try {
            if (alarmPlayer != null) {
                alarmPlayer.stop();
                alarmPlayer.release();
            }
        } catch (Throwable t) { }
        alarmPlayer = null;

        try {
            if (alarmRingtone != null && alarmRingtone.isPlaying()) alarmRingtone.stop();
        } catch (Throwable t) { }
        alarmRingtone = null;
    }

    /* ---------- بیدار باش ---------- */
    private int wakeRes(String key) {
        if (key == null) return 0;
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

    private void playWakeSoundNow(final String key) {
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    stopWakeSoundNow();

                    android.net.Uri uri;
                    if (key != null && (key.startsWith("content://") || key.startsWith("file://"))) {
                        uri = android.net.Uri.parse(key);
                    } else if (key == null || "system".equals(key)) {
                        uri = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM);
                        if (uri == null) uri = android.provider.Settings.System.DEFAULT_NOTIFICATION_URI;
                    } else {
                        int res = wakeRes(key);
                        if (res == 0) return;
                        uri = android.net.Uri.parse("android.resource://" + getPackageName() + "/" + res);
                    }

                    android.media.MediaPlayer mp = new android.media.MediaPlayer();
                    mp.setAudioAttributes(new android.media.AudioAttributes.Builder()
                            .setUsage(android.media.AudioAttributes.USAGE_ALARM)
                            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build());
                    mp.setDataSource(MainActivity.this, uri);
                    mp.setLooping(false);
                    mp.prepare();
                    wakePlayer = mp;
                    mp.start();
                } catch (Throwable t) { }
            }
        });
    }

    private void stopWakeSoundNow() {
        try {
            if (wakePlayer != null) {
                wakePlayer.stop();
                wakePlayer.release();
            }
        } catch (Throwable t) { }
        wakePlayer = null;
    }

    private void scheduleWakeAlarms(String json) {
        try {
            org.json.JSONObject root = new org.json.JSONObject(json);
            org.json.JSONArray items = root.optJSONArray("items");

            android.app.AlarmManager am = (android.app.AlarmManager) getSystemService(ALARM_SERVICE);
            if (am == null) return;

            /* لغو زمان‌بندی‌های قبلی */
            for (int i = 0; i < 64; i++) {
                Intent old = new Intent(this, WakeReceiver.class);
                int flags0 = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= 23) flags0 |= PendingIntent.FLAG_IMMUTABLE;
                PendingIntent op = PendingIntent.getBroadcast(this, 7000 + i, old, flags0);
                if (op != null) {
                    am.cancel(op);
                    op.cancel();
                }
            }

            if (items == null) return;

            int count = Math.min(items.length(), 64);
            for (int i = 0; i < count; i++) {
                org.json.JSONObject it = items.getJSONObject(i);
                long at = it.optLong("at", 0);
                if (at <= System.currentTimeMillis()) continue;

                Intent in = new Intent(this, WakeReceiver.class);
                in.putExtra("label", it.optString("label", "بیدار باش"));
                in.putExtra("soundKey", it.optString("soundKey", "system"));
                in.putExtra("customUri", it.optString("customUri", ""));
                in.putExtra("vibrate", it.optBoolean("vibrate", true));
                in.putExtra("snoozeMin", it.optInt("snoozeMin", 5));
                in.putExtra("dismiss", it.optString("dismiss", "math"));
                in.putExtra("hour", it.optInt("hour", 0));
                in.putExtra("minute", it.optInt("minute", 0));

                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;

                PendingIntent pi = PendingIntent.getBroadcast(this, 7000 + i, in, flags);

                try {
                    if (Build.VERSION.SDK_INT >= 21) {
                        am.setAlarmClock(new android.app.AlarmManager.AlarmClockInfo(at, pi), pi);
                    } else if (Build.VERSION.SDK_INT >= 23) {
                        am.setExactAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi);
                    } else {
                        am.setExact(android.app.AlarmManager.RTC_WAKEUP, at, pi);
                    }
                } catch (SecurityException se) {
                    am.set(android.app.AlarmManager.RTC_WAKEUP, at, pi);
                }
            }
        } catch (Throwable t) { }
    }

    private void askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIF);
            }
        }
    }

    /** اجرای کد JS از رشتهٔ بومی */
    private void runJs(String code) {
        runOnUiThread(() -> {
            try {
                if (web != null) web.evaluateJavascript(code, null);
            } catch (Exception ignored) { }
        });
    }

    private void failBiometric() {
        runJs("window.onBiometricFail && window.onBiometricFail()");
    }

    /** آیا اجازهٔ اعلان داده شده است؟ */
    @JavascriptInterface
    public void vibrate(int ms) {
        try {
            android.os.Vibrator v = (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v == null) return;
            if (Build.VERSION.SDK_INT >= 26) {
                v.vibrate(android.os.VibrationEffect.createOneShot(ms > 0 ? ms : 400, android.os.VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                v.vibrate(ms > 0 ? ms : 400);
            }
        } catch (Exception e) { }
    }

    @JavascriptInterface
    public boolean hasNotifPermission() {
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                return checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
            }
            android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            return nm != null && nm.areNotificationsEnabled();
        } catch (Throwable t) {
            return false;
        }
    }

    /** درخواست اجازهٔ اعلان */
    @JavascriptInterface
    public void requestNotifPermission() {
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    if (Build.VERSION.SDK_INT >= 33 &&
                            checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIF);
                    } else {
                        openNotifSettings();
                    }
                } catch (Throwable ignored) { }
            }
        });
    }

    /** اجازهٔ آلارم دقیق (اندروید ۱۲+) */
    @JavascriptInterface
    public boolean hasExactAlarm() {
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
                return am != null && am.canScheduleExactAlarms();
            }
            return true;
        } catch (Throwable t) {
            return true;
        }
    }

    /** باز کردن صفحهٔ اجازهٔ آلارم دقیق */
    @JavascriptInterface
    public void openExactAlarmSettings() {
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    if (Build.VERSION.SDK_INT >= 31) {
                        Intent i = new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                        i.setData(Uri.parse("package:" + getPackageName()));
                        startActivity(i);
                    } else {
                        openNotifSettings();
                    }
                } catch (Throwable t) {
                    openNotifSettings();
                }
            }
        });
    }

    /** تنظیمات اعلان همین اپ */
    @JavascriptInterface
    public void openNotifSettings() {
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    Intent i = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                    i.putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
                    startActivity(i);
                } catch (Throwable ignored) { }
            }
        });
    }

    /** نتیجهٔ درخواست اجازه */
    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);

        if (requestCode == REQ_NOTIF) {
            boolean ok = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            runJs("window.onNotifPermission && window.onNotifPermission(" + (ok ? "true" : "false") + ")");
        }
    }

    /** پل جاوااسکریپت ← اندروید */
    public class Bridge {

        /** وضعیت اعتبار: ok | expired | life */
        @JavascriptInterface
        public String licenseState() {
            try {
                if (LicenseGuard.isLifetime(MainActivity.this)) return "life";
                if (LicenseGuard.isLocked(MainActivity.this)) return "expired";
                return "ok";
            } catch (Throwable t) {
                return "ok";
            }
        }

        /** فعال‌سازی کد تمدید: 1m | 3m | life | bad */
        @JavascriptInterface
        public String licenseExtend(String code) {
            try {
                String r = LicenseGuard.grant(MainActivity.this, code);
                if (!"bad".equals(r)) { __expired = false; }
                return r;
            } catch (Throwable t) {
                return "bad";
            }
        }


        @JavascriptInterface
        public boolean saveFile(String fileName, String content) {
            String name = (fileName == null || fileName.trim().isEmpty()) ? "MyC-file.txt" : fileName.trim();

            String mime = "text/plain";

            if (name.toLowerCase().endsWith(".json")) mime = "application/json";
            else if (name.toLowerCase().endsWith(".txt")) mime = "text/plain";
            else if (name.toLowerCase().endsWith(".csv")) mime = "text/csv";
            else if (name.toLowerCase().endsWith(".html")) mime = "text/html";

            /* ۱) MediaStore (اندروید ۱۰+) */
            if (android.os.Build.VERSION.SDK_INT >= 29) {
                java.io.OutputStream out = null;

                try {
                    android.content.ContentValues values = new android.content.ContentValues();
                    values.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name);
                    values.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, mime);
                    values.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH,
                            android.os.Environment.DIRECTORY_DOWNLOADS + "/MyC");

                    android.net.Uri uri = getContentResolver().insert(
                            android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);

                    if (uri != null) {
                        out = getContentResolver().openOutputStream(uri);

                        if (out != null) {
                            out.write(content.getBytes("UTF-8"));
                            out.flush();
                            return true;
                        }
                    }
                } catch (Throwable t) {
                    /* می‌رویم سراغ مسیر جایگزین */
                } finally {
                    if (out != null) {
                        try { out.close(); } catch (Throwable ignored) { }
                    }
                }
            }

            /* ۲) مسیر جایگزین: پوشهٔ عمومی Documents/MyC یا حافظهٔ برنامه */
            try {
                java.io.File dir = new java.io.File(android.os.Environment.getExternalStoragePublicDirectory(
                        android.os.Environment.DIRECTORY_DOCUMENTS), "MyC");

                if (!dir.exists()) dir.mkdirs();

                java.io.File f = new java.io.File(dir, name);
                java.io.FileOutputStream fos = new java.io.FileOutputStream(f);
                fos.write(content.getBytes("UTF-8"));
                fos.flush();
                fos.close();

                try {
                    android.media.MediaScannerConnection.scanFile(MainActivity.this,
                            new String[]{ f.getAbsolutePath() }, null, null);
                } catch (Throwable t) { }

                return true;
            } catch (Throwable t) { }

            try {
                java.io.File dir2 = new java.io.File(getExternalFilesDir(null), "docs");
                if (!dir2.exists()) dir2.mkdirs();

                java.io.File f2 = new java.io.File(dir2, name);
                java.io.FileOutputStream fos2 = new java.io.FileOutputStream(f2);
                fos2.write(content.getBytes("UTF-8"));
                fos2.flush();
                fos2.close();

                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(() -> MainActivity.this.finish());
        }

        /** گرفتن عکس از چک با دوربین سیستم و برگرداندن Base64 به جاوااسکریپت */
        @JavascriptInterface
        public void capturePhoto() {
            runOnUiThread(() -> {
                try {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Images.Media.DISPLAY_NAME, "myc_chq_" + System.currentTimeMillis() + ".jpg");
                    v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                    photoUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);

                    Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                    if (photoUri != null) {
                        i.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
                        i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                    }
                    startActivityForResult(i, REQ_PHOTO);
                } catch (Throwable ignored) { }
            });
        }

        /** گرفتن عکس با دوربین سیستم و خواندن QR از عکس (مطمئن‌ترین راه) */
        @JavascriptInterface
        public void captureQr() {
            runOnUiThread(() -> {
                try {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Images.Media.DISPLAY_NAME, "myc_qr_" + System.currentTimeMillis() + ".jpg");
                    v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                    qrUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);

                    Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                    if (qrUri != null) {
                        i.putExtra(MediaStore.EXTRA_OUTPUT, qrUri);
                        i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                    }
                    startActivityForResult(i, REQ_QR);
                } catch (Throwable ignored) { }
            });
        }

        /** باز کردن اسکنر زندهٔ QR */
        @JavascriptInterface
        public void scanQr() {
            runOnUiThread(() -> {
                try {
                    startActivityForResult(new Intent(MainActivity.this, QrScanActivity.class), REQ_QR);
                } catch (Throwable t) {
                    // اگر اسکنر زنده بالا نیامد، دوربین عکاسی
                    try {
                        ContentValues v = new ContentValues();
                        v.put(MediaStore.Images.Media.DISPLAY_NAME, "myc_qr_" + System.currentTimeMillis() + ".jpg");
                        v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                        qrUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);

                        Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        if (qrUri != null) {
                            i.putExtra(MediaStore.EXTRA_OUTPUT, qrUri);
                            i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                        }
                        startActivityForResult(i, REQ_QR);
                    } catch (Throwable ignored) { }
                }
            });
        }

        /** رنگ‌آمیزی نوار پایین و بالا (دکمه‌های سیستم) هماهنگ با اپ */
        @JavascriptInterface
        public void setBars(final String color, final boolean lightIcons) {
            runOnUiThread(() -> {
                try {
                    int c = android.graphics.Color.parseColor(color);

                    /* نوار پایین و بالا هم‌رنگ برنامه */
                    getWindow().setNavigationBarColor(c);
                    getWindow().setStatusBarColor(c);

                    try {
                        getWindow().setNavigationBarDividerColor(c);
                    } catch (Throwable t) { }

                    try {
                        if (android.os.Build.VERSION.SDK_INT >= 29) {
                            getWindow().setNavigationBarContrastEnforced(false);
                            getWindow().setStatusBarContrastEnforced(false);
                        }
                    } catch (Throwable t) { }

                    /* اندروید ۳۰+ : کنترل مستقیم روشنایی آیکن‌ها */
                    try {
                        if (android.os.Build.VERSION.SDK_INT >= 30) {
                            android.view.WindowInsetsController ctrl = getWindow().getInsetsController();

                            if (ctrl != null) {
                                int mask = android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                                        | android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;

                                ctrl.setSystemBarsAppearance(lightIcons ? mask : 0, mask);
                            }
                        }
                    } catch (Throwable t) { }

                    android.view.View decor = getWindow().getDecorView();
                    int flags = decor.getSystemUiVisibility();

                    if (lightIcons) { flags |= android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; flags |= android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR; }
                    else { flags &= ~android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; flags &= ~android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR; }

                    decor.setSystemUiVisibility(flags);
                } catch (Throwable ignored) { }
            });
        }

        /** ذخیرهٔ تصویر (Base64): گالری/Documents/پوشهٔ اپ — مسیر ذخیره‌شده را برمی‌گرداند */
        @JavascriptInterface
        public String saveImage(String base64, String fileName) {
            /* پاک‌سازی پیشوند data:image/...;base64, */
            try {
                if (base64 != null && base64.indexOf(',') > 0 && base64.substring(0, base64.indexOf(',')).indexOf("base64") >= 0) {
                    base64 = base64.substring(base64.indexOf(',') + 1);
                }
                if (base64 == null) base64 = "";
                base64 = base64.replace("\n", "").replace("\r", "").replace(" ", "");
            } catch (Throwable t) { }

            byte[] bytes;
            try {
                bytes = android.util.Base64.decode(base64, android.util.Base64.DEFAULT);
            } catch (Throwable t) {
                return "";
            }

            if (bytes == null || bytes.length < 8) return "";

            /* MIME از روی امضای فایل */
            boolean isPng = (bytes[0] == (byte) 0x89 && bytes[1] == (byte) 0x50);
            String mime = isPng ? "image/png" : "image/jpeg";

            if (fileName == null || fileName.length() == 0) {
                fileName = "MyC-" + System.currentTimeMillis() + (isPng ? ".png" : ".jpg");
            }
            if (!fileName.contains(".")) {
                fileName = fileName + (isPng ? ".png" : ".jpg");
            }

            // ۱) گالری (Pictures/MyC)
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/MyC");
                }
                Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                if (uri != null) {
                    java.io.OutputStream out = getContentResolver().openOutputStream(uri);
                    if (out != null) {
                        out.write(bytes);
                        out.flush();
                        out.close();
                        return "Pictures/MyC/" + fileName;
                    }
                }
            } catch (Throwable ignored) { }

            // ۲) Download
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/MyC");
                }
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri != null) {
                    java.io.OutputStream out = getContentResolver().openOutputStream(uri);
                    if (out != null) {
                        out.write(bytes);
                        out.flush();
                        out.close();
                        return "Download/MyC/" + fileName;
                    }
                }
            } catch (Throwable ignored) { }

            // ۳) پوشهٔ اختصاصی اپ (همیشه قابل نوشتن)
            try {
                java.io.File dir = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
                if (dir == null) dir = new java.io.File(getFilesDir(), "images");
                if (!dir.exists()) dir.mkdirs();

                java.io.File f = new java.io.File(dir, fileName);
                java.io.FileOutputStream fos = new java.io.FileOutputStream(f);
                fos.write(bytes);
                fos.flush();
                fos.close();

                try {
                    android.media.MediaScannerConnection.scanFile(
                            MainActivity.this, new String[]{ f.getAbsolutePath() }, new String[]{ "image/jpeg" }, null);
                } catch (Throwable ignored) { }

                return f.getAbsolutePath();
            } catch (Throwable t) {
                return "";
            }
        }

        /** اشتراک‌گذاری تصویر (اگر ذخیره مستقیم نشد) */
        @JavascriptInterface
        public boolean shareImage(final String base64, String fileName) {
            try {
                byte[] bytes = android.util.Base64.decode(base64, android.util.Base64.DEFAULT);

                java.io.File dir = new java.io.File(getCacheDir(), "share");
                if (!dir.exists()) dir.mkdirs();

                final java.io.File f = new java.io.File(dir, fileName);
                java.io.FileOutputStream fos = new java.io.FileOutputStream(f);
                fos.write(bytes);
                fos.flush();
                fos.close();

                runOnUiThread(new Runnable() {
                    public void run() {
                        try {
                            Uri uri = androidx.core.content.FileProvider.getUriForFile(
                                    MainActivity.this, getPackageName() + ".files", f);

                            android.content.Intent it = new android.content.Intent(android.content.Intent.ACTION_SEND);
                            it.setType("image/jpeg");
                            it.putExtra(android.content.Intent.EXTRA_STREAM, uri);
                            it.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(android.content.Intent.createChooser(it, "ذخیره یا ارسال تصویر"));
                        } catch (Throwable ignored) { }
                    }
                });

                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        /** اشتراک‌گذاری فایل متنی (پشتیبان) با سایر اپ‌ها */
        @JavascriptInterface
        public boolean shareFileText(final String fileName, String content, String mime) {
            try {
                java.io.File dir = new java.io.File(getCacheDir(), "share");
                if (!dir.exists()) dir.mkdirs();

                final java.io.File f = new java.io.File(dir, fileName);
                java.io.FileOutputStream fos = new java.io.FileOutputStream(f);
                fos.write(content.getBytes("UTF-8"));
                fos.flush();
                fos.close();

                final String m = (mime == null || mime.isEmpty()) ? "application/json" : mime;

                runOnUiThread(new Runnable() {
                    public void run() {
                        try {
                            Uri uri = androidx.core.content.FileProvider.getUriForFile(
                                    MainActivity.this, getPackageName() + ".files", f);

                            android.content.Intent it = new android.content.Intent(android.content.Intent.ACTION_SEND);
                            it.setType(m);
                            it.putExtra(android.content.Intent.EXTRA_STREAM, uri);
                            it.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(android.content.Intent.createChooser(it, "ارسال پشتیبان"));
                        } catch (Throwable ignored) { }
                    }
                });

                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        /** پشتیبان خودکار در Documents/MyC — نگه‌داشتن ۱۰ نسخهٔ آخر */
        @JavascriptInterface
        public String autoBackup(String content) {
            try {
                String name = "auto-" + new java.text.SimpleDateFormat("yyyyMMdd-HHmm", java.util.Locale.US).format(new java.util.Date()) + ".json";

                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOCUMENTS + "/MyC");
                }

                Uri uri = getContentResolver().insert(MediaStore.Files.getContentUri("external"), v);
                if (uri == null) return "";

                java.io.OutputStream out = getContentResolver().openOutputStream(uri);
                if (out == null) return "";

                out.write(content.getBytes("UTF-8"));
                out.flush();
                out.close();

                pruneBackups(3);

                return name;
            } catch (Throwable t) {
                return "";
            }
        }

        /** فهرست نسخه‌های خودکار (JSON) */
        @JavascriptInterface
        public String listAuto() {
            try {
                java.util.List<String[]> rows = queryAuto();

                StringBuilder sb = new StringBuilder("[");
                for (int i = 0; i < rows.size(); i++) {
                    if (i > 0) sb.append(",");
                    sb.append("{\"name\":\"").append(rows.get(i)[0]).append("\",")
                      .append("\"size\":").append(rows.get(i)[1]).append("}");
                }
                sb.append("]");

                return sb.toString();
            } catch (Throwable t) {
                return "[]";
            }
        }

        /** خواندن متن یک نسخهٔ خودکار */
        @JavascriptInterface
        public String readAuto(String name) {
            try {
                Uri collection = MediaStore.Files.getContentUri("external");
                String[] projection = { MediaStore.MediaColumns._ID };

                String sel = MediaStore.MediaColumns.DISPLAY_NAME + "=?";
                String[] args = { name };

                android.database.Cursor c = getContentResolver().query(collection, projection, sel, args,
                    MediaStore.MediaColumns._ID + " DESC");
                if (c == null) return "";

                String out = "";
                if (c.moveToFirst()) {
                    Uri uri = android.content.ContentUris.withAppendedId(collection, c.getLong(0));
                    java.io.InputStream in = getContentResolver().openInputStream(uri);
                    if (in != null) {
                        java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
                        byte[] buf = new byte[8192];
                        int n;
                        while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
                        in.close();
                        out = bos.toString("UTF-8");
                    }
                }

                c.close();
                return out;
            } catch (Throwable t) {
                return "";
            }
        }

        /** لیست داخلی: نام و اندازه، جدیدترین اول */
        private java.util.List<String[]> queryAuto() {
            java.util.List<String[]> rows = new java.util.ArrayList<String[]>();

            Uri collection = MediaStore.Files.getContentUri("external");
            String[] projection = { MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.SIZE };

            String sel = MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?";
            String[] args = { "auto-%.json" };

            android.database.Cursor c = getContentResolver().query(
                    collection, projection, sel, args, MediaStore.MediaColumns.DATE_ADDED + " DESC");

            if (c == null) return rows;

            while (c.moveToNext()) {
                rows.add(new String[]{ c.getString(1), String.valueOf(c.getLong(2)) });
            }

            c.close();
            return rows;
        }

        /** حذف نسخه‌های قدیمی‌تر از حد مجاز */
        private void pruneAutoBackups(int keep) {
            try {
                java.util.List<String[]> rows = queryAuto();
                if (rows.size() <= keep) return;

                Uri collection = MediaStore.Files.getContentUri("external");

                for (int i = keep; i < rows.size(); i++) {
                    String name = rows.get(i)[0];
                    String sel = MediaStore.MediaColumns.DISPLAY_NAME + "=?";
                    String[] args = { name };

                    android.database.Cursor c = getContentResolver().query(
                            collection, new String[]{ MediaStore.MediaColumns._ID }, sel, args, null);

                    if (c != null) {
                        if (c.moveToFirst()) {
                            Uri uri = android.content.ContentUris.withAppendedId(collection, c.getLong(0));
                            try { getContentResolver().delete(uri, null, null); } catch (Throwable ignored) { }
                        }
                        c.close();
                    }
                }
            } catch (Throwable ignored) { }
        }

        /** نگه‌داشتن فقط چند نسخهٔ آخر (هم دستی هم خودکار) */
        @JavascriptInterface
        public void pruneBackups(int keep) {
            try {
                Uri collection = MediaStore.Files.getContentUri("external");
                String[] projection = { MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME };

                String sel = MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?";
                String[] args = { "%.json" };

                android.database.Cursor c = getContentResolver().query(
                        collection, projection, sel, args, MediaStore.MediaColumns.DATE_ADDED + " DESC");

                if (c == null) return;

                java.util.List<String> names = new java.util.ArrayList<String>();

                while (c.moveToNext()) {
                    String name = c.getString(1);
                    if (name == null) continue;
                    if (name.startsWith("MyC-") || name.startsWith("auto-")) names.add(name);
                }

                c.close();

                if (names.size() <= keep) return;

                for (int i = keep; i < names.size(); i++) {
                    deleteBackup(names.get(i));
                }
            } catch (Throwable ignored) { }
        }

        /** ساخت PDF از صفحهٔ فعلی و ذخیره در Documents/MyC */
        @JavascriptInterface
        public boolean printPdf(final String name) {
            try {
                final String fileName = (name == null || name.trim().isEmpty()) ? "MyC-report.pdf" : name.trim();

                /* چاپ باید روی UI thread اجرا شود */
                runOnUiThread(new Runnable() {
                    public void run() {
                        try {
                            android.print.PrintManager pm = (android.print.PrintManager)
                                    getSystemService(android.content.Context.PRINT_SERVICE);

                            if (pm == null) {
                                android.widget.android.widget.Toast.makeText(MainActivity.this,
                                        "سرویس چاپ در دسترس نیست", android.widget.Toast.LENGTH_LONG).show();
                                return;
                            }

                            String job = "MyC-" + System.currentTimeMillis();
                            android.print.PrintDocumentAdapter adapter = web.createPrintDocumentAdapter(job);

                            pm.print(job, adapter, new android.print.PrintAttributes.Builder()
                                    .setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4)
                                    .setMinMargins(android.print.PrintAttributes.Margins.NO_MARGINS)
                                    .build());

                            android.widget.android.widget.Toast.makeText(MainActivity.this,
                                    "در پنجرهٔ چاپ، «ذخیره به PDF» را انتخاب کن",
                                    android.widget.Toast.LENGTH_LONG).show();
                        } catch (Throwable t) {
                            try {
                                android.widget.android.widget.Toast.makeText(MainActivity.this,
                                        "باز کردن پنجرهٔ چاپ ناموفق بود", android.widget.Toast.LENGTH_LONG).show();
                            } catch (Throwable t2) { }
                        }
                    }
                });

                return true;
            } catch (Throwable t) {
                return false;
            }
        }
        /** باز کردن فایل ذخیره‌شده با برنامهٔ مناسب */
        @JavascriptInterface
        /* جستجوی فایل در MediaStore بر اساس نام */
        private Uri findInMediaStore(String name) {
            try {
                Uri[] collections = new Uri[]{
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                        MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                        MediaStore.Files.getContentUri("external")
                };

                for (Uri col : collections) {
                    try {
                        android.database.Cursor c = getContentResolver().query(
                                col,
                                new String[]{MediaStore.MediaColumns._ID},
                                MediaStore.MediaColumns.DISPLAY_NAME + "=?",
                                new String[]{name},
                                MediaStore.MediaColumns.DATE_ADDED + " DESC");

                        if (c != null) {
                            try {
                                if (c.moveToFirst()) {
                                    long id = c.getLong(0);
                                    return android.content.ContentUris.withAppendedId(col, id);
                                }
                            } finally {
                                c.close();
                            }
                        }
                    } catch (Throwable ignored) { }
                }
            } catch (Throwable t) { }

            return null;
        }

        /* باز کردن یک URI با برنامهٔ مناسب */
        private void launchView(Uri uri, String type, String name) {
            try {
                final Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, type);
                i.setClipData(android.content.ClipData.newRawUri(name, uri));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

                runOnUiThread(() -> {
                    try {
                        startActivity(Intent.createChooser(i, "باز کردن با…"));
                    } catch (Throwable t) {
                        try { startActivity(i); } catch (Throwable t2) { }
                    }
                });
            } catch (Throwable t) { }
        }
        @JavascriptInterface
        public boolean openFile(String fileName, String mime) {
            try {
                String name = (fileName == null) ? "" : fileName.trim();
                if (name.isEmpty()) return false;

                String type = (mime == null || mime.trim().isEmpty()) ? guessMime(name) : mime.trim();

                java.io.File f = null;

                /* ۱) Documents/MyC */
                try {
                    java.io.File docs = new java.io.File(android.os.Environment.getExternalStoragePublicDirectory(
                            android.os.Environment.DIRECTORY_DOCUMENTS), "MyC");
                    java.io.File cand = new java.io.File(docs, name);
                    if (cand.exists()) f = cand;
                } catch (Throwable t) { }

                /* ۲) Pictures/MyC */
                if (f == null) {
                    try {
                        java.io.File pics = new java.io.File(android.os.Environment.getExternalStoragePublicDirectory(
                                android.os.Environment.DIRECTORY_PICTURES), "MyC");
                        java.io.File cand = new java.io.File(pics, name);
                        if (cand.exists()) f = cand;
                    } catch (Throwable t) { }
                }

                /* ۳) Download/MyC */
                if (f == null) {
                    try {
                        java.io.File dl = new java.io.File(android.os.Environment.getExternalStoragePublicDirectory(
                                android.os.Environment.DIRECTORY_DOWNLOADS), "MyC");
                        java.io.File cand = new java.io.File(dl, name);
                        if (cand.exists()) f = cand;
                    } catch (Throwable t) { }
                }

                /* ۴) Download (root) و Documents (root) — محل ذخیرهٔ PDF چاپی */
                if (f == null) {
                    try {
                        java.io.File dlRoot = android.os.Environment.getExternalStoragePublicDirectory(
                                android.os.Environment.DIRECTORY_DOWNLOADS);
                        java.io.File cand = new java.io.File(dlRoot, name);
                        if (cand.exists()) f = cand;
                    } catch (Throwable t) { }
                }

                if (f == null) {
                    try {
                        java.io.File docRoot = android.os.Environment.getExternalStoragePublicDirectory(
                                android.os.Environment.DIRECTORY_DOCUMENTS);
                        java.io.File cand = new java.io.File(docRoot, name);
                        if (cand.exists()) f = cand;
                    } catch (Throwable t) { }
                }

                /* ۵) اگر فایل روی دیسک نبود، از MediaStore جستجو کن */
                if (f == null) {
                    try {
                        Uri found = findInMediaStore(name);

                        if (found != null) {
                            launchView(found, type, name);
                            return true;
                        }
                    } catch (Throwable t) { }
                }

                if (f == null) return false;

                final Uri uri;

                try {
                    uri = androidx.core.content.FileProvider.getUriForFile(MainActivity.this,
                            getPackageName() + ".files", f);
                } catch (Throwable t) {
                    return false;
                }

                final Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, type);
                i.setClipData(android.content.ClipData.newRawUri(name, uri));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

                runOnUiThread(new Runnable() {
                    public void run() {
                        try {
                            MainActivity.this.startActivity(Intent.createChooser(i, "باز کردن فایل"));
                        } catch (Throwable t) {
                            try {
                                android.widget.android.widget.Toast.makeText(MainActivity.this,
                                        "برنامه‌ای برای باز کردن این فایل نیست",
                                        android.widget.Toast.LENGTH_LONG).show();
                            } catch (Throwable t2) { }
                        }
                    }
                });

                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        private String guessMime(String name) {
            String n = name.toLowerCase();

            if (n.endsWith(".png")) return "image/png";
            if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
            if (n.endsWith(".pdf")) return "application/pdf";
            if (n.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            if (n.endsWith(".txt")) return "text/plain";
            if (n.endsWith(".json")) return "application/json";
            if (n.endsWith(".csv")) return "text/csv";

            return "*/*";
        }

        /** اثر انگشت پایدار دستگاه (بدون تاریخ نصب) */
        @JavascriptInterface
        public String fingerprint() {
            try {
                String mac = "";

                try {
                    java.util.Enumeration<java.net.NetworkInterface> it = java.net.NetworkInterface.getNetworkInterfaces();

                    while (it != null && it.hasMoreElements()) {
                        java.net.NetworkInterface ni = it.nextElement();

                        if (ni.isLoopback() || ni.isVirtual()) continue;

                        byte[] hw = ni.getHardwareAddress();

                        if (hw != null && hw.length >= 6) {
                            StringBuilder sb = new StringBuilder();

                            for (byte b : hw) sb.append(String.format("%02X", b));

                            mac = sb.toString();
                            break;
                        }
                    }
                } catch (Throwable t) { }

                String raw = android.os.Build.MODEL + "|" + android.os.Build.MANUFACTURER + "|" +
                        android.os.Build.BRAND + "|" + mac;

                java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
                byte[] d = md.digest(raw.getBytes("UTF-8"));

                StringBuilder out = new StringBuilder();

                for (int i = 0; i < 8; i++) out.append(String.format("%02X", d[i]));

                return out.toString();
            } catch (Throwable t) {
                return "";
            }
        }
        /** ساخت فایل زیپ تمدید در Documents/MyC و بازگرداندن مسیر */
        @JavascriptInterface
        public String makeRenewZip(String content) {
            try {
                /* ۱) فایل تازه در کش برنامه (همیشه جایگزین نسخهٔ قبلی) */
                java.io.File cacheDir = new java.io.File(getCacheDir(), "share");
                if (!cacheDir.exists()) cacheDir.mkdirs();

                java.io.File cacheFile = new java.io.File(cacheDir, "MyCRenew.zip");
                if (cacheFile.exists()) cacheFile.delete();

                java.util.zip.ZipOutputStream zos = new java.util.zip.ZipOutputStream(new java.io.FileOutputStream(cacheFile));
                zos.putNextEntry(new java.util.zip.ZipEntry("MyCRenew.txt"));
                zos.write(content.getBytes("UTF-8"));
                zos.closeEntry();
                zos.close();

                /* ۲) کپی برای دسترسی کاربر در Documents/MyC */
                try {
                    java.io.File docs = new java.io.File(android.os.Environment.getExternalStoragePublicDirectory(
                            android.os.Environment.DIRECTORY_DOCUMENTS), "MyC");

                    if (!docs.exists()) docs.mkdirs();

                    java.io.File out = new java.io.File(docs, "MyCRenew.zip");
                    if (out.exists()) out.delete();

                    java.io.FileInputStream fis = new java.io.FileInputStream(cacheFile);
                    java.io.FileOutputStream fos = new java.io.FileOutputStream(out);

                    byte[] buf = new byte[8192];
                    int rd;

                    while ((rd = fis.read(buf)) > 0) fos.write(buf, 0, rd);

                    fis.close();
                    fos.flush();
                    fos.close();

                    try {
                        android.media.MediaScannerConnection.scanFile(MainActivity.this,
                                new String[]{ out.getAbsolutePath() }, null, null);
                    } catch (Throwable t) { }
                } catch (Throwable t) { }

                /* ۳) URI اشتراک از فایل کش */
                try {
                    renewUri = androidx.core.content.FileProvider.getUriForFile(MainActivity.this,
                            getPackageName() + ".files", cacheFile);
                } catch (Throwable t) {
                    renewUri = null;
                }

                return "Documents/MyC/MyCRenew.zip";
            } catch (Throwable t) {
                return "";
            }
        }

        /** اشتراک‌گذاری فایل تمدید */
        @JavascriptInterface
        public boolean shareRenewZip() {
            try {
                java.io.File cacheFile = new java.io.File(new java.io.File(getCacheDir(), "share"), "MyCRenew.zip");

                if (!cacheFile.exists()) return false;

                final Uri uri = androidx.core.content.FileProvider.getUriForFile(MainActivity.this,
                        getPackageName() + ".files", cacheFile);

                final Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("application/zip");
                i.putExtra(Intent.EXTRA_STREAM, uri);
                i.putExtra(Intent.EXTRA_SUBJECT, "تمدید نرم‌افزار MyC");
                i.setClipData(android.content.ClipData.newRawUri("MyCRenew.zip", uri));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                runOnUiThread(new Runnable() {
                    public void run() {
                        try {
                            MainActivity.this.startActivity(Intent.createChooser(i, "ارسال فایل تمدید"));
                        } catch (Throwable t) { }
                    }
                });

                return true;
            } catch (Throwable t) {
                return false;
            }
        }
        /** باز کردن پوشهٔ Documents/MyC در فایل‌منیجر سیستم */
        @JavascriptInterface
        public boolean openFolder(String rel) {
            try {
                String p = (rel == null || rel.trim().isEmpty()) ? "Documents/MyC" : rel.trim();
                while (p.startsWith("/")) p = p.substring(1);
                while (p.endsWith("/")) p = p.substring(0, p.length() - 1);
                if (p.isEmpty()) p = "Documents/MyC";

                String enc = p.replace("/", "%2F");
                Uri uri = Uri.parse("content://com.android.externalstorage.documents/document/primary%3A" + enc);

                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "vnd.android.document/directory");
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                startActivity(i);
                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean openDocsFolder() {
            try {
                Uri uri = Uri.parse("content://com.android.externalstorage.documents/document/primary%3ADocuments%2FMyC");

                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "vnd.android.document/directory");
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                startActivity(i);
                return true;
            } catch (Throwable t) {
                /* تلاش دوم: باز کردن خود فایل با انتخابگر */
                try {
                    Uri collection = MediaStore.Files.getContentUri("external");
                    String sel = MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?";
                    String[] args = { "MyC-%" };

                    android.database.Cursor c = getContentResolver().query(
                            collection, new String[]{ MediaStore.MediaColumns._ID }, sel, args,
                            MediaStore.MediaColumns.DATE_ADDED + " DESC");

                    if (c != null && c.moveToFirst()) {
                        Uri file = android.content.ContentUris.withAppendedId(collection, c.getLong(0));
                        c.close();

                        Intent j = new Intent(Intent.ACTION_VIEW);
                        j.setDataAndType(file, "application/json");
                        j.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        j.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(j, "نمایش فایل پشتیبان"));
                        return true;
                    }

                    if (c != null) c.close();
                } catch (Throwable t2) { }
                return false;
            }
        }
        /** اطلاعات دستگاه: مدل، برند، نسخهٔ اندروید و API */
        @JavascriptInterface
        public String deviceInfo() {
            try {
                StringBuilder sb = new StringBuilder("{");
                sb.append("\"model\":\"").append(android.os.Build.MODEL.replace("\"", "")).append("\",");
                sb.append("\"brand\":\"").append(android.os.Build.MANUFACTURER.replace("\"", "")).append("\",");
                sb.append("\"android\":\"").append(android.os.Build.VERSION.RELEASE.replace("\"", "")).append("\",");
                sb.append("\"sdk\":").append(android.os.Build.VERSION.SDK_INT).append(",");
                sb.append("\"serial\":\"").append(android.os.Build.SERIAL != null ? android.os.Build.SERIAL : "").append("\",");

                String mac = "";
                try {
                    java.util.Enumeration<java.net.NetworkInterface> it = java.net.NetworkInterface.getNetworkInterfaces();
                    while (it != null && it.hasMoreElements()) {
                        java.net.NetworkInterface ni = it.nextElement();
                        if (ni.isLoopback() || ni.isVirtual()) continue;
                        byte[] hw = ni.getHardwareAddress();
                        if (hw != null && hw.length >= 6) {
                            StringBuilder ms = new StringBuilder();
                            for (byte b : hw) ms.append(String.format("%02X:", b));
                            mac = ms.substring(0, ms.length() - 1);
                            break;
                        }
                    }
                } catch (Throwable t) { }

                sb.append("\"mac\":\"").append(mac).append("\",");

                String ip = "";
                try {
                    java.util.Enumeration<java.net.NetworkInterface> it2 = java.net.NetworkInterface.getNetworkInterfaces();
                    while (it2 != null && it2.hasMoreElements()) {
                        java.net.NetworkInterface ni = it2.nextElement();
                        java.util.Enumeration<java.net.InetAddress> addrs = ni.getInetAddresses();
                        while (addrs.hasMoreElements()) {
                            java.net.InetAddress a = addrs.nextElement();
                            if (!a.isLoopbackAddress() && a instanceof java.net.Inet4Address) {
                                ip = a.getHostAddress();
                                break;
                            }
                        }
                        if (!ip.isEmpty()) break;
                    }
                } catch (Throwable t) { }

                sb.append("\"ip\":\"").append(ip).append("\",");

                sb.append("\"phones\":[],");
                sb.append("\"fp\":\"").append(fingerprint()).append("\"");
                sb.append("}");
                return sb.toString();
            } catch (Throwable t) {
                return "{}";
            }
        }
        /** فهرست همهٔ پشتیبان‌ها (دستی و خودکار) */
        @JavascriptInterface
        public String listBackups() {
            try {
                java.util.List<String[]> rows = new java.util.ArrayList<String[]>();

                Uri collection = MediaStore.Files.getContentUri("external");
                String[] projection = { MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME,
                        MediaStore.MediaColumns.SIZE, MediaStore.MediaColumns.DATE_ADDED };

                String sel = MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?";
                String[] args = { "%.json" };

                android.database.Cursor c = getContentResolver().query(
                        collection, projection, sel, args, MediaStore.MediaColumns.DATE_ADDED + " DESC");

                if (c == null) return "[]";

                StringBuilder sb = new StringBuilder("[");

                while (c.moveToNext()) {
                    String name = c.getString(1);
                    if (name == null) continue;
                    if (!(name.startsWith("MyC-") || name.startsWith("auto-"))) continue;

                    if (sb.length() > 1) sb.append(",");
                    sb.append("{\"name\":\"").append(name).append("\",")
                      .append("\"size\":").append(c.getLong(2)).append("}");
                }

                c.close();
                sb.append("]");

                return sb.toString();
            } catch (Throwable t) {
                return "[]";
            }
        }

        /** حذف یک پشتیبان با نام */
        @JavascriptInterface
        public boolean deleteBackup(String name) {
            try {
                Uri collection = MediaStore.Files.getContentUri("external");
                String sel = MediaStore.MediaColumns.DISPLAY_NAME + "=?";
                String[] args = { name };

                android.database.Cursor c = getContentResolver().query(
                        collection, new String[]{ MediaStore.MediaColumns._ID }, sel, args, null);

                if (c == null) return false;

                boolean ok = false;
                if (c.moveToFirst()) {
                    Uri uri = android.content.ContentUris.withAppendedId(collection, c.getLong(0));
                    ok = getContentResolver().delete(uri, null, null) > 0;
                }

                c.close();
                return ok;
            } catch (Throwable t) {
                return false;
            }
        }

        /** خواندن فایل لایسنس از Documents/MyC (پایدار پس از حذف اپ) */
        @JavascriptInterface
        public String readLic() {
            try {
                Uri collection = MediaStore.Files.getContentUri("external");
                String[] projection = { MediaStore.MediaColumns._ID };

                String sel = MediaStore.MediaColumns.DISPLAY_NAME + "=?";
                String[] args = { "myc_license.dat" };

                android.database.Cursor c = getContentResolver().query(collection, projection, sel, args, null);
                if (c == null) return "";

                String out = "";
                if (c.moveToFirst()) {
                    long id = c.getLong(0);
                    Uri uri = android.content.ContentUris.withAppendedId(collection, id);

                    java.io.InputStream in = getContentResolver().openInputStream(uri);
                    if (in != null) {
                        java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
                        byte[] buf = new byte[4096];
                        int n;
                        while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
                        in.close();
                        out = bos.toString("UTF-8");
                    }
                }

                c.close();
                return out;
            } catch (Throwable t) {
                return "";
            }
        }

        /** نوشتن فایل لایسنس در Documents/MyC */
        @JavascriptInterface
        public boolean saveLic(String content) {
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, "myc_license.dat");
                v.put(MediaStore.MediaColumns.MIME_TYPE, "text/plain");
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOCUMENTS + "/MyC");
                }

                Uri uri = getContentResolver().insert(MediaStore.Files.getContentUri("external"), v);
                if (uri == null) return false;

                java.io.OutputStream out = getContentResolver().openOutputStream(uri);
                if (out == null) return false;

                out.write(content.getBytes("UTF-8"));
                out.flush();
                out.close();
                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        /** ذخیرهٔ فایل باینری (Base64) در Documents */
        @JavascriptInterface
        public boolean saveBase64File(String base64, String fileName) {
            try {
                String name = (fileName == null || fileName.trim().isEmpty()) ? "MyC-file" : fileName.trim();
                String data = base64 == null ? "" : base64;
                String mime = "application/octet-stream";

                /* حذف پیشوند data:image/png;base64, */
                if (data.startsWith("data:")) {
                    int comma = data.indexOf(',');

                    if (comma > 0) {
                        String meta = data.substring(5, comma);

                        if (meta.contains("image/png")) mime = "image/png";
                        else if (meta.contains("image/jpeg") || meta.contains("image/jpg")) mime = "image/jpeg";
                        else if (meta.contains("application/pdf")) mime = "application/pdf";
                        else if (meta.contains("wordprocessingml")) mime =
                                "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
                        else if (meta.contains("text/plain")) mime = "text/plain";

                        data = data.substring(comma + 1);
                    }
                }

                String low = name.toLowerCase();

                if (low.endsWith(".png")) mime = "image/png";
                else if (low.endsWith(".jpg") || low.endsWith(".jpeg")) mime = "image/jpeg";
                else if (low.endsWith(".pdf")) mime = "application/pdf";
                else if (low.endsWith(".docx")) mime =
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
                else if (low.endsWith(".txt")) mime = "text/plain";

                if (!name.contains(".")) {
                    if (mime.equals("image/png")) name = name + ".png";
                    else if (mime.equals("image/jpeg")) name = name + ".jpg";
                    else if (mime.equals("application/pdf")) name = name + ".pdf";
                    else if (mime.equals("text/plain")) name = name + ".txt";
                    else name = name + ".docx";
                }

                byte[] bytes = android.util.Base64.decode(data, android.util.Base64.DEFAULT);

                String folder = mime.startsWith("image/")
                        ? android.os.Environment.DIRECTORY_PICTURES
                        : android.os.Environment.DIRECTORY_DOCUMENTS;

                android.content.ContentValues values = new android.content.ContentValues();
                values.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name);
                values.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, mime);

                if (android.os.Build.VERSION.SDK_INT >= 29) {
                    values.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, folder + "/MyC");
                }

                android.net.Uri uri = getContentResolver().insert(
                        android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);

                if (uri != null) {
                    java.io.OutputStream out = getContentResolver().openOutputStream(uri);

                    if (out != null) {
                        out.write(bytes);
                        out.flush();
                        out.close();
                        return true;
                    }
                }
            } catch (Throwable ignored) { }

            /* مسیر جایگزین */
            try {
                String fallbackName = (fileName == null || fileName.trim().isEmpty()) ? "MyC-file.png" : fileName.trim();
                String data2 = base64 == null ? "" : base64;

                int comma2 = data2.indexOf(',');

                if (data2.startsWith("data:") && comma2 > 0) data2 = data2.substring(comma2 + 1);

                java.io.File dir = new java.io.File(getExternalFilesDir(null), "docs");
                if (!dir.exists()) dir.mkdirs();

                java.io.File f = new java.io.File(dir, fallbackName);
                java.io.FileOutputStream fos = new java.io.FileOutputStream(f);
                fos.write(android.util.Base64.decode(data2, android.util.Base64.DEFAULT));
                fos.flush();
                fos.close();

                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        /** ذخیرهٔ فایل پشتیبان در Documents/Back_Miaad (و در صورت خطا در Download/Back_Miaad) */
        @JavascriptInterface
        public boolean saveDocs(String fileName, String content) {
            if (writeTo(MediaStore.Files.getContentUri("external"),
                    Environment.DIRECTORY_DOCUMENTS + "/Back_Miaad", fileName, content)) return true;

            if (writeTo(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                    Environment.DIRECTORY_DOWNLOADS + "/Back_Miaad", fileName, content)) return true;

            return writeTo(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                    Environment.DIRECTORY_DOWNLOADS, fileName, content);
        }

        private boolean writeTo(Uri collection, String relativePath, String fileName, String content) {
            OutputStream out = null;
            try {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                values.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && relativePath != null) {
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, relativePath);
                }

                Uri uri = getContentResolver().insert(collection, values);
                if (uri == null) return false;

                out = getContentResolver().openOutputStream(uri);
                if (out == null) return false;

                out.write(content.getBytes(StandardCharsets.UTF_8));
                out.flush();
                return true;
            } catch (Exception e) {
                return false;
            } finally {
                if (out != null) {
                    try { out.close(); } catch (Exception ignored) { }
                }
            }
        }

        /** خواندن QR از تصویر (Base64) و برگرداندن متن */
        @JavascriptInterface
        public String decodeQrBase64(String b64) {
            try {
                byte[] bytes = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
                android.graphics.Bitmap bmp =
                        android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bmp == null) return "";

                int w = bmp.getWidth();
                int h = bmp.getHeight();
                int[] px = new int[w * h];
                bmp.getPixels(px, 0, w, 0, 0, w, h);

                com.google.zxing.LuminanceSource src =
                        new com.google.zxing.RGBLuminanceSource(w, h, px);
                com.google.zxing.BinaryBitmap bb =
                        new com.google.zxing.BinaryBitmap(new com.google.zxing.common.HybridBinarizer(src));

                com.google.zxing.Result r = new com.google.zxing.MultiFormatReader().decode(bb);
                return r != null ? r.getText() : "";
            } catch (Exception e) {
                return "";
            }
        }

        /** آیا گوشی اثر انگشت/چهره دارد و قفل صفحه فعال است؟ */
        @JavascriptInterface
        public boolean hasBiometric() {
            if (Build.VERSION.SDK_INT < 28) return false;
            try {
                PackageManager pm = getPackageManager();
                boolean hw = pm.hasSystemFeature("android.hardware.fingerprint")
                        || pm.hasSystemFeature("android.hardware.face")
                        || pm.hasSystemFeature("android.hardware.iris");
                if (!hw) return false;

                if (Build.VERSION.SDK_INT >= 30) {
                    android.hardware.biometrics.BiometricManager bm =
                            getSystemService(android.hardware.biometrics.BiometricManager.class);
                    if (bm == null) return false;
                    return bm.canAuthenticate(
                            android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG)
                            == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
                }

                android.hardware.fingerprint.FingerprintManager fm =
                        (android.hardware.fingerprint.FingerprintManager)
                                getSystemService(android.content.Context.FINGERPRINT_SERVICE);
                return fm != null && fm.isHardwareDetected() && fm.hasEnrolledFingerprints();
            } catch (Exception e) {
                return false;
            }
        }

        /** نمایش پنجرهٔ اثر انگشت؛ در صورت موفقیت onBiometricOk در JS صدا زده می‌شود */
        @JavascriptInterface
        public void askBiometric() {
            if (Build.VERSION.SDK_INT < 28) { failBiometric(); return; }

            runOnUiThread(() -> {
                try {
                    java.util.concurrent.Executor ex = getMainExecutor();

                    android.hardware.biometrics.BiometricPrompt.Builder pb =
                            new android.hardware.biometrics.BiometricPrompt.Builder(MainActivity.this)
                                    .setTitle("ورود به MyC")
                                    .setSubtitle("انگشت را روی حسگر بگذار")
                                    .setNegativeButton("انصراف", ex, (d, w) -> { });

                    if (Build.VERSION.SDK_INT >= 30) {
                        pb.setAllowedAuthenticators(
                                android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG);
                    }

                    android.hardware.biometrics.BiometricPrompt prompt = pb.build();

                    prompt.authenticate(new android.os.CancellationSignal(), ex,
                            new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                                @Override
                                public void onAuthenticationSucceeded(
                                        android.hardware.biometrics.BiometricPrompt.AuthenticationResult result) {
                                    runJs("window.onBiometricOk && window.onBiometricOk()");
                                }

                                @Override
                                public void onAuthenticationFailed() {
                                    runJs("window.onBiometricFail && window.onBiometricFail()");
                                }
                            });
                } catch (Exception e) {
                    failBiometric();
                }
            });
        }

        @JavascriptInterface
        public boolean hasNotifPermission() {
            return MainActivity.this.hasNotifPermission();
        }

        @JavascriptInterface
        public void requestNotifPermission() {
            MainActivity.this.requestNotifPermission();
        }

        @JavascriptInterface
        public boolean hasExactAlarm() {
            return MainActivity.this.hasExactAlarm();
        }

        @JavascriptInterface
        public void openExactAlarmSettings() {
            MainActivity.this.openExactAlarmSettings();
        }

        @JavascriptInterface
        public void openNotifSettings() {
            MainActivity.this.openNotifSettings();
        }

        @JavascriptInterface
        public String alarmSounds() {
            return "[{\"k\":\"system\",\"t\":\"صدای سیستم\"}," +
                   "{\"k\":\"a1\",\"t\":\"زنگ نرم\"}," +
                   "{\"k\":\"a2\",\"t\":\"یادآور ملایم\"}," +
                   "{\"k\":\"a3\",\"t\":\"بوق دوتایی\"}," +
                   "{\"k\":\"a4\",\"t\":\"آلارم کلاسیک\"}," +
                   "{\"k\":\"a5\",\"t\":\"آلارم تدریجی\"}," +
                   "{\"k\":\"a6\",\"t\":\"زنگ دیجیتال\"}," +
                   "{\"k\":\"a7\",\"t\":\"ملودی صبح\"}," +
                   "{\"k\":\"a8\",\"t\":\"هشدار فوری\"}]";
        }

        @JavascriptInterface
        public void playAlarm(String key) {
            MainActivity.this.playAlarmSound(key);
        }

        @JavascriptInterface
        public void stopAlarm() {
            MainActivity.this.stopAlarmSound();
        }

        @JavascriptInterface
        public boolean chequeUpsert(String json) {
            try { return new ChequeDb(MainActivity.this).upsert(json); } catch (Throwable t) { return false; }
        }

        @JavascriptInterface
        public int chequeBulk(String jsonArray) {
            try { return new ChequeDb(MainActivity.this).bulkUpsert(jsonArray); } catch (Throwable t) { return -1; }
        }

        @JavascriptInterface
        public boolean chequeDelete(String id) {
            try { return new ChequeDb(MainActivity.this).delete(id); } catch (Throwable t) { return false; }
        }

        @JavascriptInterface
        public String chequeQuery(String json) {
            try { return new ChequeDb(MainActivity.this).query(json); } catch (Throwable t) { return "{}"; }
        }

        @JavascriptInterface
        public String chequeCounts() {
            try { return new ChequeDb(MainActivity.this).counts(); } catch (Throwable t) { return "{}"; }
        }

        @JavascriptInterface
        public String chequeGet(String id) {
            try { return new ChequeDb(MainActivity.this).get(id); } catch (Throwable t) { return "{}"; }
        }

        @JavascriptInterface
        public String chequePhotoSave(String id, String base64) {
            try { return new ChequeDb(MainActivity.this).savePhoto(id, base64); } catch (Throwable t) { return ""; }
        }

        @JavascriptInterface
        public String chequePhotoRead(String rel) {
            try { return new ChequeDb(MainActivity.this).readPhoto(rel); } catch (Throwable t) { return ""; }
        }

        @JavascriptInterface
        public boolean chequePhotoDelete(String rel) {
            try { return new ChequeDb(MainActivity.this).deletePhoto(rel); } catch (Throwable t) { return false; }
        }

        @JavascriptInterface
        public void scheduleAlarms(String json) {
            MainActivity.this.scheduleWakeAlarms(json);
        }

        @JavascriptInterface
        public void playWakeSound(String key) {
            MainActivity.this.playWakeSoundNow(key);
        }

        @JavascriptInterface
        public void stopWakeSound() {
            MainActivity.this.stopWakeSoundNow();
        }

        @JavascriptInterface
        public void pickAlarmSound() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        Intent i = new Intent(android.media.RingtoneManager.ACTION_RINGTONE_PICKER);
                        i.putExtra(android.media.RingtoneManager.EXTRA_RINGTONE_TYPE,
                                android.media.RingtoneManager.TYPE_ALARM);
                        i.putExtra(android.media.RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true);
                        i.putExtra(android.media.RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false);
                        startActivityForResult(i, REQ_RINGTONE);
                    } catch (Throwable t) {
                        android.widget.Toast.makeText(MainActivity.this, "انتخاب آهنگ ممکن نشد", android.widget.Toast.LENGTH_SHORT).show();
                    }
                }
            });
        }

        @JavascriptInterface
        public void schedule(String json) {
            try {
                JSONObject root = new JSONObject(json);
                boolean sound = root.optBoolean("sound", true);

                try {
                    getSharedPreferences("myc_prefs", MODE_PRIVATE).edit()
                            .putString("last_schedule", json).apply();
                } catch (Throwable t) { }
                JSONArray items = root.optJSONArray("items");

                AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
                if (am == null) return;

                // پاک‌کردن زمان‌بندی‌های قبلی
                for (int i = 0; i < ALARM_MAX; i++) {
                    PendingIntent old = pendingFor(i, sound, "system", "", "");
                    if (old != null) {
                        am.cancel(old);
                        old.cancel();
                    }
                }

                if (items == null) return;
                int count = Math.min(items.length(), ALARM_MAX);
                for (int i = 0; i < count; i++) {
                    JSONObject it = items.getJSONObject(i);
                    long at = it.optLong("at", 0);
                    if (at <= System.currentTimeMillis()) continue;

                    String title = it.optString("title", "MyC");
                    String body = it.optString("body", "");
                    boolean itemSound = it.optBoolean("sound", sound);
                    String soundKey = it.optString("soundKey", root.optString("soundKey", "system"));
                    if (!itemSound) soundKey = "none";

                    PendingIntent pi = pendingFor(i, itemSound, soundKey, title, body);
                    if (pi == null) continue;

                    if (Build.VERSION.SDK_INT >= 23) {
                        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                    } else {
                        am.set(AlarmManager.RTC_WAKEUP, at, pi);
                    }
                }
            } catch (Exception ignored) {
                // زمان‌بندی ناموفق — اپ بدون اعلان کار می‌کند
            }
        }

        private PendingIntent pendingFor(int index, boolean sound, String soundKey, String title, String body) {
            Intent intent = new Intent(MainActivity.this, AlarmReceiver.class);
            intent.putExtra("title", title);
            intent.putExtra("body", body);
            intent.putExtra("sound", sound);
            intent.putExtra("soundKey", soundKey);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
            return PendingIntent.getBroadcast(MainActivity.this, ALARM_BASE + index, intent, flags);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_PICK_FILE) {
            if (pendingFileCallback != null) {
                pendingFileCallback.onReceiveValue(
                        WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                pendingFileCallback = null;
            }
            return;
        }

        if (requestCode == REQ_PHOTO) {
            String b64 = "";
            if (resultCode == RESULT_OK && photoUri != null) {
                try {
                    java.io.InputStream in = getContentResolver().openInputStream(photoUri);
                    android.graphics.Bitmap bmp = android.graphics.BitmapFactory.decodeStream(in);
                    if (in != null) in.close();

                    if (bmp != null) {
                        int w = bmp.getWidth(), h = bmp.getHeight();
                        int max = 1100;
                        if (Math.max(w, h) > max) {
                            float k = max / (float) Math.max(w, h);
                            bmp = android.graphics.Bitmap.createScaledBitmap(
                                    bmp, Math.round(w * k), Math.round(h * k), true);
                        }
                        java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
                        bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 70, bos);
                        b64 = android.util.Base64.encodeToString(bos.toByteArray(), android.util.Base64.NO_WRAP);
                    }
                } catch (Throwable ignored) { }
            }

            if (photoUri != null) {
                try { getContentResolver().delete(photoUri, null, null); } catch (Exception ignored) { }
                photoUri = null;
            }

            try {
                runJs("window.onPhotoResult && window.onPhotoResult(" + JSONObject.quote(b64) + ")");
            } catch (Exception ignored) { }
            return;
        }

        if (requestCode == REQ_QR) {
            String text = "";

            if (data != null) {
                String direct = data.getStringExtra("text");
                if (direct != null) {
                    text = direct;
                    try {
                        String js = "window.onQrResult && window.onQrResult(" + JSONObject.quote(text) + ")";
                        runJs(js);
                    } catch (Exception ignored) { }
                    return;
                }
            }

            if (resultCode == RESULT_OK) {
                Uri uri = qrUri;
                if (uri == null && data != null && data.getData() != null) uri = data.getData();

                if (uri != null) {
                    text = decodeQrUri(uri);
                } else if (data != null && data.getParcelableExtra("data") != null) {
                    try {
                        android.graphics.Bitmap bmp =
                                (android.graphics.Bitmap) data.getParcelableExtra("data");
                        com.google.zxing.Result r = decodeBitmap(bmp);
                        text = r != null ? r.getText() : "ERR:NOTFOUND:thumb";
                    } catch (Exception e) {
                        text = "ERR:NOTFOUND:thumb";
                    }
                } else {
                    text = "ERR:NOIMAGE";
                }
            } else {
                text = "ERR:CANCELLED";
            }

            if (qrUri != null) {
                try { getContentResolver().delete(qrUri, null, null); } catch (Exception ignored) { }
                qrUri = null;
            }
            try {
                String js = "window.onQrResult && window.onQrResult(" + JSONObject.quote(text) + ")";
                runJs(js);
            } catch (Exception ignored) { }
            return;
        }

        super.onActivityResult(requestCode, resultCode, data);
    }

    private String decodeQrUri(Uri uri) {
        String lastErr = "unknown";
        try {
            for (int sample : new int[]{1, 2, 4}) {
                android.graphics.Bitmap bmp = loadScaled(uri, sample);
                if (bmp == null) continue;

                android.graphics.Bitmap oriented = orientBitmap(bmp);

                for (int rot = 0; rot < 360; rot += 90) {
                    android.graphics.Bitmap cand = oriented;
                    try {
                        if (rot != 0) {
                            android.graphics.Matrix mtx = new android.graphics.Matrix();
                            mtx.postRotate(rot);
                            cand = android.graphics.Bitmap.createBitmap(
                                    oriented, 0, 0, oriented.getWidth(), oriented.getHeight(), mtx, true);
                        }
                        com.google.zxing.Result r = decodeBitmap(cand);
                        if (r != null && r.getText() != null && r.getText().length() > 0) {
                            return r.getText();
                        }
                    } catch (Throwable e) {
                        lastErr = e.getClass().getSimpleName();
                    } finally {
                        if (cand != null && cand != oriented) {
                            try { cand.recycle(); } catch (Exception ignored) { }
                        }
                    }
                }
                try { oriented.recycle(); } catch (Exception ignored) { }
            }
            return "ERR:NOTFOUND:" + lastErr;
        } catch (Exception e) {
            return "ERR:" + e.getClass().getSimpleName();
        }
    }

    /** چرخش تصویر بر اساس EXIF (دوربین معمولاً ۹۰ درجه می‌چرخاند) */
    private android.graphics.Bitmap orientBitmap(android.graphics.Bitmap bmp) {
        try {
            java.io.InputStream in = getContentResolver().openInputStream(qrUri);
            android.media.ExifInterface exif = new android.media.ExifInterface(in);
            int o = exif.getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION,
                    android.media.ExifInterface.ORIENTATION_NORMAL);
            in.close();

            int deg = 0;
            if (o == android.media.ExifInterface.ORIENTATION_ROTATE_90) deg = 90;
            else if (o == android.media.ExifInterface.ORIENTATION_ROTATE_180) deg = 180;
            else if (o == android.media.ExifInterface.ORIENTATION_ROTATE_270) deg = 270;
            if (deg == 0) return bmp;

            android.graphics.Matrix mtx = new android.graphics.Matrix();
            mtx.postRotate(deg);
            android.graphics.Bitmap out = android.graphics.Bitmap.createBitmap(
                    bmp, 0, 0, bmp.getWidth(), bmp.getHeight(), mtx, true);
            try { bmp.recycle(); } catch (Exception ignored) { }
            return out;
        } catch (Throwable t) {
            return bmp;
        }
    }

    private android.graphics.Bitmap loadScaled(Uri uri, int sample) {
        try {
            android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
            o.inSampleSize = Math.max(1, sample);
            java.io.InputStream in = getContentResolver().openInputStream(uri);
            android.graphics.Bitmap bmp = android.graphics.BitmapFactory.decodeStream(in, null, o);
            if (in != null) in.close();
            return bmp;
        } catch (Exception e) {
            return null;
        }
    }

    private com.google.zxing.Result decodeBitmap(android.graphics.Bitmap bmp) throws Exception {
        int w = bmp.getWidth(), h = bmp.getHeight();
        int[] px = new int[w * h];
        bmp.getPixels(px, 0, w, 0, 0, w, h);

        com.google.zxing.LuminanceSource src = new com.google.zxing.RGBLuminanceSource(w, h, px);
        com.google.zxing.BinaryBitmap bb =
                new com.google.zxing.BinaryBitmap(new com.google.zxing.common.HybridBinarizer(src));

        java.util.Map<com.google.zxing.DecodeHintType, Object> hints = new java.util.HashMap<>();
        hints.put(com.google.zxing.DecodeHintType.TRY_HARDER, Boolean.TRUE);

        return new com.google.zxing.MultiFormatReader().decode(bb, hints);
    }

    private void requestPhonePerm() {
        try {
            if (android.os.Build.VERSION.SDK_INT < 23) return;

            String[] need = new String[]{
                    android.Manifest.permission.READ_PHONE_STATE,
                    android.Manifest.permission.READ_PHONE_NUMBERS
            };

            java.util.List<String> req = new java.util.ArrayList<String>();

            for (String p : need) {
                if (checkSelfPermission(p) != android.content.pm.PackageManager.PERMISSION_GRANTED) req.add(p);
            }

            if (!req.isEmpty()) {
                requestPermissions(req.toArray(new String[0]), 4711);
            }
        } catch (Throwable t) { }
    }


    /* وضعیت انقضا برای وب‌ویو */
    private boolean __expired = false;

    private void tellWebExpired() {
        if (web == null) return;
        try {
            web.evaluateJavascript("window.__mycExpired && window.__mycExpired()", null);
        } catch (Throwable t) { }
    }
    @Override
    public void onBackPressed() {
        // تصمیم‌گیری در خود صفحه: برگشت، بستن پنجره، یا پرسش خروج
        if (web != null) {
            web.evaluateJavascript("window.onAndroidBack && window.onAndroidBack()", null);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        try {
            if (web != null && LicenseGuard.isLocked(this)) {
                __expired = true;
                tellWebExpired();
            } else if (web != null && __expired) {
                __expired = false;
                web.evaluateJavascript("window.__mycReloadLicense && window.__mycReloadLicense()", null);
            }
        } catch (Throwable t) { }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
    /* ---------- صفحهٔ بررسی اعتبار (نصب تازه) ---------- */
    private boolean verifyShown = false;
    private android.widget.TextView verifyMsg;
    private android.widget.Button verifyBtn;

    private void showVerifyScreen() {
        if (verifyShown) return;
        verifyShown = true;

        try {
            if (web != null) { web.stopLoading(); web.destroy(); web = null; }
        } catch (Throwable t) { }

        float d = getResources().getDisplayMetrics().density;

        android.widget.LinearLayout root = new android.widget.LinearLayout(this);
        root.setOrientation(android.widget.LinearLayout.VERTICAL);
        root.setGravity(android.view.Gravity.CENTER);
        root.setPadding((int) (26 * d), (int) (26 * d), (int) (26 * d), (int) (26 * d));
        root.setBackgroundColor(android.graphics.Color.parseColor("#F3F4FA"));

        android.widget.TextView t = new android.widget.TextView(this);
        t.setText("بررسی اعتبار نسخه");
        t.setTextColor(android.graphics.Color.parseColor("#141B2E"));
        t.setTextSize(android.util.TypedValue.COMPLEX_UNIT_SP, 16);
        t.setTypeface(t.getTypeface(), android.graphics.Typeface.BOLD);
        t.setGravity(android.view.Gravity.CENTER);
        root.addView(t);

        verifyMsg = new android.widget.TextView(this);
        verifyMsg.setText("برای شروع، یک‌بار به اینترنت وصل شوید.");
        verifyMsg.setTextColor(android.graphics.Color.parseColor("#6B7590"));
        verifyMsg.setTextSize(android.util.TypedValue.COMPLEX_UNIT_SP, 12);
        verifyMsg.setGravity(android.view.Gravity.CENTER);
        android.widget.LinearLayout.LayoutParams mp =
                new android.widget.LinearLayout.LayoutParams(
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT);
        mp.topMargin = (int) (10 * d);
        root.addView(verifyMsg, mp);

        verifyBtn = new android.widget.Button(this);
        verifyBtn.setText("تلاش دوباره");
        verifyBtn.setAllCaps(false);
        verifyBtn.setTextColor(android.graphics.Color.WHITE);
        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{android.graphics.Color.parseColor("#4F46E5"),
                          android.graphics.Color.parseColor("#6D28D9")});
        bg.setCornerRadius(14 * d);
        verifyBtn.setBackground(bg);
        android.widget.LinearLayout.LayoutParams bp =
                new android.widget.LinearLayout.LayoutParams(
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT);
        bp.topMargin = (int) (18 * d);
        verifyBtn.setOnClickListener(new android.view.View.OnClickListener() {
            @Override public void onClick(android.view.View v) { runVerify(); }
        });
        root.addView(verifyBtn, bp);

        try { setContentView(root); } catch (Throwable t2) { }

        runVerify();
    }

    private void runVerify() {
        try {
            if (verifyMsg != null) verifyMsg.setText("در حال بررسی…");
            LicenseGuard.checkNetworkAsync(this, new LicenseGuard.NetResult() {
                @Override public void done(boolean locked, boolean ok) {
                    if (locked) { showLockScreen(); return; }
                    if (ok) {
                        try { recreate(); } catch (Throwable t) { }
                        return;
                    }
                    if (verifyMsg != null) verifyMsg.setText("اتصال به اینترنت برقرار نشد. دوباره تلاش کنید.");
                }
            });
        } catch (Throwable t) { }
    }

    /* ---------- صفحهٔ قفل پایان اعتبار ---------- */
    private boolean lockShown = false;

    private void showLockScreen() {
        if (lockShown) return;
        lockShown = true;

        try {
            if (web != null) {
                web.stopLoading();
                web.destroy();
                web = null;
            }
        } catch (Throwable t) { }

        try {
            setContentView(buildLockView());
        } catch (Throwable t) { }

        try {
            getWindow().setStatusBarColor(android.graphics.Color.parseColor("#4f46e5"));
            getWindow().setNavigationBarColor(android.graphics.Color.parseColor("#4f46e5"));
        } catch (Throwable t) { }
    }

    private android.view.View buildLockView() {
        float d = getResources().getDisplayMetrics().density;

        android.widget.LinearLayout root = new android.widget.LinearLayout(this);
        root.setOrientation(android.widget.LinearLayout.VERTICAL);
        root.setGravity(android.view.Gravity.CENTER);
        root.setPadding((int) (26 * d), (int) (26 * d), (int) (26 * d), (int) (26 * d));

        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{android.graphics.Color.parseColor("#F3F4FA"),
                          android.graphics.Color.parseColor("#E9ECF6")});
        root.setBackground(bg);

        android.widget.LinearLayout card = new android.widget.LinearLayout(this);
        card.setOrientation(android.widget.LinearLayout.VERTICAL);
        card.setGravity(android.view.Gravity.CENTER);
        card.setPadding((int) (22 * d), (int) (26 * d), (int) (22 * d), (int) (22 * d));

        android.graphics.drawable.GradientDrawable cardBg = new android.graphics.drawable.GradientDrawable();
        cardBg.setColor(android.graphics.Color.WHITE);
        cardBg.setCornerRadius(26 * d);
        cardBg.setStroke((int) d, android.graphics.Color.parseColor("#E2E6F2"));
        card.setBackground(cardBg);
        card.setElevation(10 * d);

        android.widget.TextView icon = new android.widget.TextView(this);
        icon.setText("🔒");
        icon.setTextSize(android.util.TypedValue.COMPLEX_UNIT_SP, 40);
        icon.setGravity(android.view.Gravity.CENTER);
        card.addView(icon);

        android.widget.TextView title = new android.widget.TextView(this);
        title.setText("اعتبار این نسخه به پایان رسیده است");
        title.setTextColor(android.graphics.Color.parseColor("#141B2E"));
        title.setTextSize(android.util.TypedValue.COMPLEX_UNIT_SP, 17);
        title.setGravity(android.view.Gravity.CENTER);
        title.setTypeface(title.getTypeface(), android.graphics.Typeface.BOLD);
        android.widget.LinearLayout.LayoutParams tp =
                new android.widget.LinearLayout.LayoutParams(
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT);
        tp.topMargin = (int) (14 * d);
        card.addView(title, tp);

        android.widget.TextView msg = new android.widget.TextView(this);
        msg.setText("برای تمدید نرم‌افزار اقدام کنید");
        msg.setTextColor(android.graphics.Color.parseColor("#4F46E5"));
        msg.setTextSize(android.util.TypedValue.COMPLEX_UNIT_SP, 14);
        msg.setGravity(android.view.Gravity.CENTER);
        msg.setTypeface(msg.getTypeface(), android.graphics.Typeface.BOLD);
        android.widget.LinearLayout.LayoutParams mp =
                new android.widget.LinearLayout.LayoutParams(
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT);
        mp.topMargin = (int) (8 * d);
        card.addView(msg, mp);

        android.widget.TextView sub = new android.widget.TextView(this);
        sub.setText("این نسخه از تاریخ ۵ فروردین ۱۴۰۶ غیرفعال شده است.");
        sub.setTextColor(android.graphics.Color.parseColor("#6B7590"));
        sub.setTextSize(android.util.TypedValue.COMPLEX_UNIT_SP, 11.5f);
        sub.setGravity(android.view.Gravity.CENTER);
        android.widget.LinearLayout.LayoutParams sp =
                new android.widget.LinearLayout.LayoutParams(
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT);
        sp.topMargin = (int) (10 * d);
        card.addView(sub, sp);

        android.widget.TextView mail = new android.widget.TextView(this);
        mail.setText("Karaneh.SecTech@mail.ir");
        mail.setTextColor(android.graphics.Color.parseColor("#4F46E5"));
        mail.setTextSize(android.util.TypedValue.COMPLEX_UNIT_SP, 12);
        mail.setGravity(android.view.Gravity.CENTER);
        android.widget.LinearLayout.LayoutParams lp =
                new android.widget.LinearLayout.LayoutParams(
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = (int) (14 * d);
        card.addView(mail, lp);

        android.widget.Button btn = new android.widget.Button(this);
        btn.setText("ارسال درخواست تمدید");
        btn.setAllCaps(false);
        btn.setTextColor(android.graphics.Color.WHITE);
        btn.setTextSize(android.util.TypedValue.COMPLEX_UNIT_SP, 13);
        btn.setTypeface(btn.getTypeface(), android.graphics.Typeface.BOLD);
        android.graphics.drawable.GradientDrawable btnBg = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{android.graphics.Color.parseColor("#4F46E5"),
                          android.graphics.Color.parseColor("#6D28D9")});
        btnBg.setCornerRadius(14 * d);
        btn.setBackground(btnBg);
        btn.setPadding((int) (18 * d), (int) (12 * d), (int) (18 * d), (int) (12 * d));
        android.widget.LinearLayout.LayoutParams bp =
                new android.widget.LinearLayout.LayoutParams(
                        android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
                        android.widget.LinearLayout.LayoutParams.WRAP_CONTENT);
        bp.topMargin = (int) (18 * d);
        btn.setOnClickListener(new android.view.View.OnClickListener() {
            @Override
            public void onClick(android.view.View v) {
                try {
                    android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_SENDTO);
                    i.setData(android.net.Uri.parse("mailto:Karaneh.SecTech@mail.ir"));
                    i.putExtra(android.content.Intent.EXTRA_SUBJECT, "درخواست تمدید MyC");
                    startActivity(i);
                } catch (Throwable t) { }
            }
        });
        card.addView(btn, bp);

        root.addView(card, new android.widget.LinearLayout.LayoutParams(
                android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
                android.widget.LinearLayout.LayoutParams.WRAP_CONTENT));

        return root;
    }

}
