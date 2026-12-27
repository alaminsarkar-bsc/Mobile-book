plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val appVersionCode = (project.findProperty("appVersionCode") as String?)?.toIntOrNull() ?: 105
val appVersionName = (project.findProperty("appVersionName") as String?)
    ?.trim()
    ?.removePrefix("v")
    ?.takeIf { it.isNotEmpty() } ?: "5.0.0"
val academyAppUrl = (project.findProperty("academyAppUrl") as String?)
    ?.trim()
    ?.takeIf { it.startsWith("https://") }
    ?: "https://ais-pre-gqsgtfg7s2nptk4kwjd2jg-986182791035.asia-northeast1.run.app"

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
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
        }
        release {
            isMinifyEnabled = false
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
}
