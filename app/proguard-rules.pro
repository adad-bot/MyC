# ---- MyC: قواعد R8 ----

# پل جاوااسکریپت باید دست‌نخورده بماند
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class ir.aqsat.app.MainActivity$Bridge { *; }
-keepattributes *Annotation*, JavascriptInterface, Signature, InnerClasses, EnclosingMethod

# اجزای اعلام‌شده در مانیفست
-keep class ir.aqsat.app.MainActivity { *; }
-keep class ir.aqsat.app.QrScanActivity { *; }
-keep class ir.aqsat.app.AlarmReceiver { *; }
-keep class ir.aqsat.app.SealVault { *; }
-keep class ir.aqsat.app.LicenseGuard { *; }
-keep class ir.aqsat.app.SealVaultHolder { *; }

# WebView / WebKit
-dontwarn android.webkit.**
-keep class androidx.webkit.** { *; }

# ML Kit barcode
-keep class com.google.mlkit.** { *; }
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.mlkit.**
-dontwarn com.google.android.gms.**

# ZXing core jar
-keep class com.google.zxing.** { *; }
-dontwarn com.google.zxing.**

# حذف لاگ‌ها در نسخهٔ نهایی
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
}

# نام فایل‌های منبع را حذف کن
-renamesourcefileattribute SourceFile
-keepattributes SourceFile,LineNumberTable
