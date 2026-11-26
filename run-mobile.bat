@echo off
title ScanLoyal / HeyLane Mobile Application Runner
cls
echo ====================================================
echo       HeyLane / ScanLoyal Mobile Customer App
echo ====================================================
echo.

:: Ensure ADB is in PATH for this session
if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" (
    set "PATH=%PATH%;%LOCALAPPDATA%\Android\Sdk\platform-tools"
)

echo Select target:
echo [1] Windows Desktop (Default)
echo [2] Google Chrome (Web)
echo [3] Android Phone / Emulator (main_live.dart)
echo.
set /p choice="Enter choice (1, 2, or 3): "

cd mobile\customer_app

if "%choice%"=="2" (
    echo Launching on Chrome...
    flutter run -d chrome
) else if "%choice%"=="3" (
    echo Setting up ADB reverse proxy port 4000...
    adb reverse tcp:4000 tcp:4000
    echo Launching on Android with local backend...
    flutter run -t lib/main_heylane.dart
) else (
    echo Launching on Windows Desktop...
    flutter run -d windows
)

pause

