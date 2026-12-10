# Flutter Wrapper & Embedding
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.util.** { *; }
-keep class io.flutter.view.** { *; }
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }
-keep class androidx.window.** { *; }
-keep class com.heylane.customer.** { *; }
-keep class com.example.scanloyal_customer.** { *; }

# Firebase, Firestore, gRPC & Protobuf
-keep class com.google.firebase.** { *; }
-keep class com.google.firestore.** { *; }
-keep class io.grpc.** { *; }
-keep class com.google.protobuf.** { *; }
-keepclassmembers class * {
    @com.google.firebase.firestore.PropertyName <fields>;
    @com.google.firebase.firestore.PropertyName <methods>;
}

# Local Notifications & Gson (reflection for scheduled notifications)
-keep class com.dexterous.** { *; }
-keep class com.google.gson.** { *; }
-keepattributes Signature,InnerClasses,EnclosingMethod,*Annotation*

# Glance AppWidget & Home Widget
-keep class androidx.glance.** { *; }
-keep class es.antonborri.home_widget.** { *; }

# Mobile Scanner & ML Kit
-keep class com.google.mlkit.** { *; }
-keep class dev.steenbakker.mobile_scanner.** { *; }

# Drift / SQLite & Secure Storage
-keep class eu.simonbinder.** { *; }
-keep class org.sqlite.** { *; }
-keep class androidx.security.crypto.** { *; }
-keep class com.it_nomads.fluttersecurestorage.** { *; }

# JNI, Desugaring & Optional Play Core
-dontwarn java.awt.**
-dontwarn javax.annotation.**
-dontwarn com.google.android.play.core.**
-dontwarn org.codehaus.mojo.animal_sniffer.IgnoreJRERequirement
