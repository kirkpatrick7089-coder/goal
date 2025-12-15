@echo off
REM ============================================
REM  Run App on Android Device/Emulator
REM ============================================

echo.
echo ========================================
echo  Running Auto-Pay Tracker on Android
echo ========================================
echo.

REM Check if ANDROID_HOME is set
if not defined ANDROID_HOME (
    echo [ERROR] ANDROID_HOME is not set!
    echo.
    echo Please install Android Studio and set ANDROID_HOME:
    echo 1. Install Android Studio from https://developer.android.com/studio
    echo 2. Set environment variable:
    echo    ANDROID_HOME=C:\Users\%USERNAME%\AppData\Local\Android\Sdk
    echo 3. Add to PATH: %%ANDROID_HOME%%\platform-tools
    echo.
    pause
    exit /b 1
)

echo [OK] ANDROID_HOME: %ANDROID_HOME%
echo.

REM Check if device/emulator is connected
echo Checking for connected devices...
adb devices
echo.

echo Starting Metro bundler and running app...
echo This will:
echo 1. Start Metro bundler (JavaScript packager)
echo 2. Build the Android app
echo 3. Install on connected device/emulator
echo 4. Launch the app
echo.
echo This may take a few minutes on first run...
echo.

call npx react-native run-android

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to run the app!
    echo.
    echo Common issues:
    echo 1. No device/emulator connected - Start an emulator or connect a device
    echo 2. Metro bundler not running - Run start.bat in another window first
    echo 3. Build errors - Check the error messages above
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo  App is now running!
echo ========================================
pause
