plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val appVersionCode = (project.findProperty("appVersionCode") as String?)?.toIntOrNull() ?: 108
val appVersionName = (project.findProperty("appVersionName") as String?)
    ?.trim()
    ?.removePrefix("v")
    ?.takeIf { it.isNotEmpty() } ?: "5.0.8"
val academyAppUrl = (project.findProperty("academyAppUrl") as String?)
    ?.trim()
    ?.takeIf { it.startsWith("https://") }
    ?: "https://unlocka2z.pages.dev"
val webOAuthClientId = (project.findProperty("webOAuthClientId") as String?)
    ?.trim()
    ?.takeIf { it.isNotEmpty() }
    ?: "355913014678-kc6dlb98nss6erpue52cltp90p87av8m.apps.googleusercontent.com"

val keystoreFilePath = (project.findProperty("androidKeystoreFile") as String?)?.trim()
    ?: System.getenv("ANDROID_KEYSTORE_FILE")?.trim()
val keystorePassword = (project.findProperty("androidKeystorePassword") as String?)
    ?: System.getenv("ANDROID_KEYSTORE_PASSWORD")
val keyAliasValue = (project.findProperty("androidKeyAlias") as String?)
    ?: System.getenv("ANDROID_KEY_ALIAS")
val keyPasswordValue = (project.findProperty("androidKeyPassword") as String?)
    ?: System.getenv("ANDROID_KEY_PASSWORD")
val hasReleaseSigning = !keystoreFilePath.isNullOrEmpty() &&
    file(keystoreFilePath).exists() &&
    !keystorePassword.isNullOrEmpty() &&
    !keyAliasValue.isNullOrEmpty() &&
    !keyPasswordValue.isNullOrEmpty()

android {
    namespace = "com.alaminhardwareacademy.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.alaminhardwareacademy.app"
        minSdk = 24
        targetSdk = 34
        versionCode = appVersionCode
        versionName = appVersionName
        buildConfigField("String", "ACADEMY_APP_URL", "\"$academyAppUrl\"")
        buildConfigField("String", "WEB_OAUTH_CLIENT_ID", "\"$webOAuthClientId\"")
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(keystoreFilePath!!)
                storePassword = keystorePassword
                keyAlias = keyAliasValue
                keyPassword = keyPasswordValue
            }
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
        }
        release {
            isMinifyEnabled = false
            if (hasReleaseSigning) {
                signingConfig = signingConfigs.getByName("release")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.2")
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.6")
    implementation("androidx.credentials:credentials:1.3.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.3.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
}
