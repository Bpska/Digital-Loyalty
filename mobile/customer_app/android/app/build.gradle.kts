import java.util.Properties
import java.util.Base64

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.gms.google-services")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "com.example.scanloyal_customer"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = "28.2.13676358"

    compileOptions {
        isCoreLibraryDesugaringEnabled = true
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "com.heylane.customer"
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
        val mapsDefine = (project.findProperty("dart-defines") as? String)
            ?.split(",")
            ?.mapNotNull { runCatching { String(Base64.getDecoder().decode(it), Charsets.UTF_8) }.getOrNull() }
            ?.firstOrNull { it.startsWith("GOOGLE_MAPS_KEY=") }
            ?.substringAfter("=")
        val localProperties = Properties()
        val localPropertiesFile = rootProject.file("local.properties")
        if (localPropertiesFile.isFile) {
            localPropertiesFile.inputStream().use { localProperties.load(it) }
        }
        fun readDotEnvKey(relativePath: String, vararg keys: String): String? {
            val envFile = rootProject.file(relativePath)
            if (!envFile.isFile) return null
            val lines = envFile.readLines()
            for (keyName in keys) {
                val match = lines.firstOrNull { line ->
                    val trimmed = line.trim()
                    !trimmed.startsWith("#") && trimmed.startsWith("$keyName=")
                } ?: continue
                val value = match.substringAfter("=").trim().trim('"', '\'')
                if (value.isNotEmpty()) return value
            }
            return null
        }
        manifestPlaceholders["GOOGLE_MAPS_KEY"] = listOf(
            mapsDefine,
            System.getenv("GOOGLE_MAPS_KEY"),
            localProperties.getProperty("GOOGLE_MAPS_KEY"),
            readDotEnvKey("../../../.env", "GOOGLE_MAPS_KEY"),
            readDotEnvKey("../../../frontend/.env", "VITE_GOOGLE_MAPS_API_KEY", "GOOGLE_MAPS_KEY"),
        ).firstOrNull { !it.isNullOrBlank() }?.trim() ?: ""
        manifestPlaceholders["usesCleartextTraffic"] = "true"
    }

    val keystorePropertiesFile = rootProject.file("key.properties")
    val keystoreProperties = Properties()
    if (keystorePropertiesFile.exists()) {
        keystorePropertiesFile.inputStream().use { keystoreProperties.load(it) }
    }

    signingConfigs {
        create("release") {
            keyAlias = keystoreProperties.getProperty("keyAlias") ?: ""
            keyPassword = keystoreProperties.getProperty("keyPassword") ?: ""
            val storePath = keystoreProperties.getProperty("storeFile")
            if (!storePath.isNullOrEmpty()) {
                storeFile = file(storePath)
            }
            storePassword = keystoreProperties.getProperty("storePassword") ?: ""
        }
    }

    buildTypes {
        release {
            manifestPlaceholders["usesCleartextTraffic"] = "false"
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            val isReleaseRequested = gradle.startParameter.taskNames.any {
                it.contains("Release", ignoreCase = true)
            }
            if (!keystorePropertiesFile.exists() && isReleaseRequested) {
                throw GradleException(
                    "Release signing requires android/key.properties. Configure release keystore credentials before building a release APK or AAB."
                )
            }
            signingConfig = if (keystorePropertiesFile.exists()) signingConfigs.getByName("release") else null
        }
    }

    buildFeatures {
        compose = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.14"
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
    implementation("androidx.glance:glance-appwidget:1.1.1")
    implementation("androidx.glance:glance-material3:1.1.1")
}

flutter {
    source = "../.."
}
