@echo off
title Al Amin Hardware Academy v5.0.0 - Windows .EXE Builder
cd /d "%~dp0"
echo ====================================================
echo   Al Amin Hardware Academy PC (.EXE) Builder v5.0.0
echo   (Built-In Remote Desk + Mouse/Keyboard + Mini UI)
echo ====================================================
echo.

if not exist "package.json" goto :no_extract
if not exist "main.js" goto :no_extract
if not exist "build\icon.ico" goto :no_icon

where node >nul 2>nul
if errorlevel 1 (
  if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
)
where node >nul 2>nul
if errorlevel 1 goto :no_node

echo [OK] Node.js found:
node -v
echo [OK] App Icon found: build\icon.ico
echo.

echo [1/2] Installing Electron and Builder dependencies...
echo (Please wait 2-5 minutes on fresh Windows PC, internet required)
call npm install
if errorlevel 1 goto :npm_fail

echo.
echo [2/2] Compiling Windows Setup .EXE and Portable .EXE (v5.0.0)...
call npm run build:win
if errorlevel 1 goto :build_fail

echo.
echo ====================================================
echo   SUCCESS! Your v5.0.0 .EXE files are ready in:
echo   %cd%\dist-win\
echo   - Al-Amin-Hardware-Academy-Setup-v5.0.0.exe
echo   - Al-Amin-Hardware-Academy-Portable-v5.0.0.exe
echo ====================================================
if exist "%cd%\dist-win" explorer "%cd%\dist-win"
pause
exit /b 0

:no_extract
echo [ERROR] package.json or main.js not found!
echo Please RIGHT-CLICK the downloaded .zip file and click "Extract All" first.
echo Do NOT double-click build-exe.bat directly inside the ZIP window.
echo.
pause
exit /b 1

:no_icon
echo [ERROR] build\icon.ico is missing!
echo Please extract the ENTIRE zip folder (including the "build" subfolder) and try again.
echo.
pause
exit /b 1

:no_node
echo [ERROR] Node.js is NOT installed on this PC!
echo.
echo Please download and install Node.js LTS from:
echo   https://nodejs.org/
echo During install, keep all default checkboxes enabled.
echo After installing Node.js, RESTART your PC or reopen Command Prompt,
echo then double-click build-exe.bat again.
echo.
pause
exit /b 1

:npm_fail
echo.
echo [ERROR] npm install failed!
echo Check your internet connection or temporarily allow Node.js in Windows Defender/Antivirus,
echo then double-click build-exe.bat again.
echo.
pause
exit /b 1

:build_fail
echo.
echo [ERROR] Windows .EXE build failed!
echo If you see a symlink/winCodeSign error, turn ON "Developer Mode" in Windows Settings
echo (Settings ^> Privacy ^& security ^> For developers ^> Developer Mode)
echo OR right-click build-exe.bat and click "Run as administrator".
echo.
pause
exit /b 1
