@echo off
title Al Amin Hardware Academy - Windows .EXE Builder
cd /d "%~dp0"
echo ====================================================
echo   Building Al Amin Hardware Academy PC (.EXE) App
echo ====================================================
echo.

if not exist "package.json" goto :no_extract

where node >nul 2>nul
if errorlevel 1 (
  if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
)
where node >nul 2>nul
if errorlevel 1 goto :no_node

echo [OK] Node.js found:
node -v
echo.

echo [1/2] Installing Electron and Builder dependencies...
echo (Please wait 1-3 minutes, internet required)
call npm install
if errorlevel 1 goto :npm_fail

echo.
echo [2/2] Compiling Windows Setup .EXE and Portable .EXE...
call npm run build:win
if errorlevel 1 goto :build_fail

echo.
echo ====================================================
echo   SUCCESS! Your PC .EXE applications are ready in:
echo   %cd%\dist-win\
echo ====================================================
if exist "%cd%\dist-win" explorer "%cd%\dist-win"
pause
exit /b 0

:no_extract
echo [ERROR] package.json not found!
echo Please RIGHT-CLICK the downloaded .zip file and click "Extract All" first.
echo Do NOT double-click build-exe.bat directly inside the ZIP window.
echo.
pause
exit /b 1

:no_node
echo [ERROR] Node.js is NOT installed on this PC!
echo.
echo Please download and install Node.js LTS from:
echo   https://nodejs.org/
echo After installing Node.js, double-click build-exe.bat again.
echo.
pause
exit /b 1

:npm_fail
echo.
echo [ERROR] npm install failed! Check your internet connection and try again.
echo.
pause
exit /b 1

:build_fail
echo.
echo [ERROR] Windows .EXE build failed! See error details above.
echo.
pause
exit /b 1
