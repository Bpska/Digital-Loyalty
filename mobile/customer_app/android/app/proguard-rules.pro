# Flutter Wrapper
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.**  { *; }
-keep class io.flutter.util.**  { *; }
-keep class io.flutter.view.**  { *; }
-keep class io.flutter.**  { *; }
-keep class io.flutter.plugins.**  { *; }

# Flutter Secure Storage & Crypto
-keep class androidx.security.crypto.** { *; }

# JNI & Desugaring
-dontwarn java.awt.**
-dontwarn javax.annotation.**

