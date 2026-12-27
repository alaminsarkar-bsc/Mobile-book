# Al Amin Hardware Academy — Windows PC (.EXE) App Builder (v5.0.0)

Version **5.0.0** includes:
- Standalone Windows Desktop app (no browser address bar, persistent login)
- Built-in Windows icon (`build/icon.ico` & `build/icon.png` already included!)
- Built-in Remote Desk with **real Windows mouse, right-click, double-click, scroll & keyboard control** (zero external UltraViewer/AnyDesk needed)
- **Incoming Call Accept/Decline popup** with auto window focus & ring chime
- Seamless **auto screen sharing** inside the `.EXE` after clicking Accept
- **Always-on-Top Mini Floating Window** mode & **Picture-in-Picture (PiP)**
- Built-in **Clipboard read/write sync** & **P2P File Transfer** (up to 10 MB)

## Fresh Windows 10 / 11 PC Requirements & Build Steps
1. **Install Node.js LTS** (one-time setup): download from `https://nodejs.org/` and install with default options.
2. **Extract the ZIP completely**: Right-click `Al-Amin-Academy-PC-EXE-Builder.zip` -> **Extract All...** (Do NOT run inside the ZIP preview!).
3. **Check `build\icon.ico`**: Make sure the `build` subfolder contains `icon.ico` and `icon.png` (already included in this ZIP).
4. **Optional — Check live URL**: Open `academy-config.json` with Notepad if you want to change `appUrl` to a custom domain.
5. **Run the Builder**: Double-click **`build-exe.bat`** (if Windows shows a symlink/winCodeSign error on a fresh PC, right-click `build-exe.bat` -> **Run as administrator** or enable **Developer Mode** in Windows Settings).
6. **Wait 2–5 minutes** (needs internet). When finished, `dist-win\` opens automatically containing:
   - `Al-Amin-Hardware-Academy-Setup-v5.0.0.exe` (Installer with Desktop & Start Menu icon)
   - `Al-Amin-Hardware-Academy-Portable-v5.0.0.exe` (Portable — runs without installing)

## Upload to Website
Upload the `.exe` to GitHub Releases / Cloudflare R2 / Google Drive direct link, then paste the HTTPS link into **Admin Panel -> Direct Windows PC (.EXE) URL**.
