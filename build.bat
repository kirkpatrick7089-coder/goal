@echo off
REM ============================================
REM  Build Android APK
REM ============================================

echo.
echo ========================================
echo  Building Android APK
echo ========================================
echo.

echo This will create a release APK that you can install on any Android device.
echo.

REM Check if android folder exists
if not exist android (
    echo [ERROR] android folder not found!
    echo Please run setup.bat first.
    pause
    exit /b 1
)

echo Building release APK...
echo This may take several minutes...
echo.

cd android
call gradlew assembleRelease
cd ..

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Build failed!
    echo Check the error messages above.
    pause
    exit /b 1
)

echo.
echo ========================================
echo  Build Successful!
echo ========================================
echo.
echo Your APK is located at:
echo android\app\build\outputs\apk\release\app-release.apk
echo.
echo You can now:
echo 1. Copy this APK to your Android device
echo 2. Install it manually
echo 3. Or use: adb install android\app\build\outputs\apk\release\app-release.apk
echo.
echo ========================================
pause
