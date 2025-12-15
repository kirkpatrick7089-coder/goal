@echo off
REM ============================================
REM  Auto-Pay Financial Tracker - Setup Script
REM ============================================

echo.
echo ========================================
echo  Auto-Pay Financial Tracker Setup
echo ========================================
echo.

REM Check if Node.js is installed
echo [1/5] Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js from: https://nodejs.org
    echo.
    pause
    exit /b 1
)
echo [OK] Node.js is installed
node --version
echo.

REM Check if in correct directory
echo [2/5] Verifying project structure...
if not exist package.json (
    echo [ERROR] package.json not found!
    echo Please run this script from the project root directory.
    echo.
    pause
    exit /b 1
)
echo [OK] Project structure verified
echo.

REM Install npm dependencies
echo [3/5] Installing npm dependencies...
echo This may take a few minutes...
call npm install --legacy-peer-deps
if %errorlevel% neq 0 (
    echo [ERROR] npm install failed!
    echo.
    pause
    exit /b 1
)
echo [OK] Dependencies installed
echo.

REM Check Android SDK
echo [4/5] Checking Android SDK...
if not defined ANDROID_HOME (
    echo [WARNING] ANDROID_HOME is not set!
    echo You need to install Android Studio and set ANDROID_HOME environment variable.
    echo.
    echo After installing Android Studio, set:
    echo ANDROID_HOME=C:\Users\%USERNAME%\AppData\Local\Android\Sdk
    echo.
) else (
    echo [OK] ANDROID_HOME is set: %ANDROID_HOME%
)
echo.

REM Setup complete
echo [5/5] Setup complete!
echo.
echo ========================================
echo  Setup Summary
echo ========================================
echo [OK] Node.js installed
echo [OK] Dependencies installed
echo [OK] Project structure ready
echo.
echo Next steps:
echo 1. Make sure Android Studio is installed
echo 2. Set ANDROID_HOME environment variable
echo 3. Connect Android device or start emulator
echo 4. Run: start.bat (to start Metro bundler)
echo 5. Run: run.bat (to run the app)
echo.
echo ========================================
pause
