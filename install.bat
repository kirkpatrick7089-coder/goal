@echo off
REM ============================================
REM  Install APK on Connected Device
REM ============================================

echo.
echo ========================================
echo  Install APK on Device
echo ========================================
echo.

set APK_PATH=android\app\build\outputs\apk\release\app-release.apk

if not exist %APK_PATH% (
    echo [ERROR] APK not found!
    echo Please run build.bat first to create the APK.
    echo.
    pause
    exit /b 1
)

echo Checking for connected devices...
adb devices
echo.

echo Installing APK...
adb install -r %APK_PATH%

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Installation failed!
    echo.
    echo Make sure:
    echo 1. Android device is connected via USB
    echo 2. USB debugging is enabled on device
    echo 3. You've authorized the computer on device
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo  Installation Successful!
echo ========================================
echo.
echo The app is now installed on your device.
echo You can find it as "Auto-Pay Tracker" in the app drawer.
echo.
pause
