# Al Amin Hardware Academy — Android APK Project

This folder builds the official Android APK (`com.alaminhardwareacademy.app`) automatically on **GitHub Actions** with **auto-incrementing `versionCode` and `versionName`** on every push or manual run.

## Automatic Versioning on GitHub
Every time you **push** to `main`/`master` or run **Actions → Build Android APK** manually:
- `versionCode` automatically increases (`100 + github.run_number`)
- `versionName` automatically increases (`5.0.<run_number>`) — or pass a custom `app_version` (e.g. `6.0.0`) when running manually
- Artifact filename includes the exact version: `Al-Amin-Hardware-Academy-v5.0.<run_number>.apk`

## Optional Release Signing Secrets
The workflow works with **zero secrets** (builds an installable APK immediately). If you want consistent release signing across updates for Play Store / seamless in-place updates, add these GitHub repository secrets:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`
