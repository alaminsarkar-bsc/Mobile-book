@echo off
title Al Amin Hardware Academy - Windows .EXE Builder
echo ====================================================
echo   Building Al Amin Hardware Academy PC (.EXE) App
echo ====================================================
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js is not installed!
  echo Please install Node.js LTS from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)

echo [1/2] Installing Electron & Builder dependencies...
call npm install
if %errorlevel% neq 0 (
  echo [ERROR] npm install failed. Check your internet connection.
  pause
  exit /b 1
)

echo [2/2] Compiling Windows Setup .EXE and Portable .EXE...
call npm run build:win
if %errorlevel% neq 0 (
  echo [ERROR] Build failed.
  pause
  exit /b 1
)

echo.
echo [SUCCESS] Your PC .EXE applications are ready inside:
echo   %cd%\dist-win\
explorer "%cd%\dist-win"
pause
