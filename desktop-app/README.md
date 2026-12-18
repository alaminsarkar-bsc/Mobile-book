# Al Amin Hardware Academy — Windows PC (.EXE) Desktop Application

This folder builds a genuine standalone Windows Desktop application (`.exe` installer and portable `.exe`) for **Al Amin Hardware Academy** (no Chrome/Edge tabs, no address bar, persistent login session, native Windows Desktop & Start Menu icon).

## Option 1: Build Automatically in the Cloud (GitHub Actions — Zero Setup)
1. Push/Sync this repository to GitHub.
2. Open your repository on GitHub -> **Actions** tab -> **Build Windows PC (.EXE) App** -> **Run workflow**.
3. Wait ~2 minutes and download `Al-Amin-Hardware-Academy-Windows-EXE` (contains both `Al-Amin-Hardware-Academy-nsis-Setup.exe` and `Al-Amin-Hardware-Academy-Portable.exe`).
4. Upload the `.exe` (e.g., to GitHub Releases or Google Drive/Cloudflare R2) and paste the HTTPS download URL in **Admin Panel -> Direct Windows PC (.EXE) URL**.

## Option 2: Build Locally on Windows 10 / 11 PC
1. Install [Node.js LTS](https://nodejs.org/) once on your Windows PC.
2. Open the `desktop-app` folder and double-click **`build-exe.bat`**.
3. After ~2 minutes, your `.exe` installers appear in `desktop-app/dist-win/`.

## Changing the Live Domain URL
Edit `desktop-app/academy-config.json` (`appUrl`) before building if you attach a custom domain later.
