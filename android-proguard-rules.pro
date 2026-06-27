# ProGuard/R8 混淆規則配置
# 用於 Android 發布版本的代碼混淆和優化

# ===== 基本配置 =====
# 啟用優化
-optimizationpasses 5
-dontusemixedcaseclassnames
-verbose

# 保留行號用於崩潰報告
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# ===== 保留 API 相關類 =====
# 保留 React Native 相關類
-keep class com.facebook.react.** { *; }
-keep class com.facebook.jni.** { *; }

# 保留 Expo 相關類
-keep class expo.** { *; }
-keep class org.unimodules.** { *; }

# 保留 OkHttp 相關類
-keep class okhttp3.** { *; }
-keep interface okhttp3.** { *; }
-dontwarn okhttp3.**
-dontwarn javax.annotation.**
-dontwarn org.conscrypt.**

# 保留 Retrofit 相關類
-keep class retrofit2.** { *; }
-keepattributes Signature
-keepattributes Exceptions

# ===== 保留 Drizzle ORM 相關類 =====
-keep class drizzle.** { *; }
-keep interface drizzle.** { *; }

# ===== 保留 Serializable 類 =====
-keepclassmembers class * implements java.io.Serializable {
    static final long serialVersionUID;
    private static final java.io.ObjectStreamField[] serialPersistentFields;
    private void writeObject(java.io.ObjectOutputStream);
    private void readObject(java.io.ObjectInputStream);
    java.lang.Object writeReplace();
    java.lang.Object readResolve();
}

# ===== 保留 Native 方法 =====
-keepclasseswithmembernames class * {
    native <methods>;
}

# ===== 保留 View 構造函數 =====
-keepclasseswithmembers class * {
    public <init>(android.content.Context, android.util.AttributeSet);
}

# ===== 保留 Enum 類 =====
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# ===== 保留 R 類 =====
-keep class **.R$* {
    *;
}

# ===== 移除日誌語句 =====
# 在發布版本中移除 Log.d, Log.v, Log.i 等調試日誌
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
}

# 移除自訂日誌類的調試方法
-assumenosideeffects class * {
    public static *** logDebug(...);
    public static *** logVerbose(...);
    public static *** logInfo(...);
    public void debug(...);
    public void verbose(...);
    public void info(...);
}

# ===== 保留異常處理 =====
-keepattributes Exceptions

# ===== 保留註解 =====
-keepattributes *Annotation*
-keep @interface * { *; }

# ===== 保留 Kotlin 相關 =====
-keep class kotlin.** { *; }
-keep interface kotlin.** { *; }
-dontwarn kotlin.**
-keepclassmembers class **$WhenMappings {
    <fields>;
}

# ===== 移除 BuildConfig 的調試標誌 =====
-assumenosideeffects class * {
    static boolean DEBUG;
    static boolean DEBUGGABLE;
}

# ===== 保留 Firebase 相關類 =====
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.android.gms.**

# ===== 保留 SSL/TLS 相關類 =====
-keep class javax.net.ssl.** { *; }
-keep class java.security.** { *; }

# ===== 保留加密相關類 =====
-keep class javax.crypto.** { *; }
-keep class java.security.spec.** { *; }

# ===== 保留反射使用的類 =====
# 如果應用使用反射，需要保留相應的類
-keep class * {
    *** *(...);
}

# ===== 優化配置 =====
-optimizations !code/simplification/arithmetic,!code/simplification/cast,!field/*,!class/merging/*
-allowaccessmodification
-repackageclasses ''

# ===== 警告配置 =====
-dontwarn android.**
-dontwarn androidx.**
-dontwarn com.android.**
