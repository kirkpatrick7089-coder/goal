@echo off
REM ============================================
REM  Clean Build Folders
REM ============================================

echo.
echo ========================================
echo  Cleaning Build Folders
echo ========================================
echo.

echo This will delete all build artifacts and cached files.
echo Use this if you're having build issues.
echo.
set /p confirm="Are you sure? (Y/N): "
if /i not "%confirm%"=="Y" (
    echo Cancelled.
    pause
    exit /b 0
)

echo.
echo [1/3] Cleaning Android build...
if exist android (
    cd android
    call gradlew clean
    cd ..
    echo [OK] Android build cleaned
) else (
    echo [SKIP] android folder not found
)
echo.

echo [2/3] Cleaning Metro bundler cache...
call npx react-native start --reset-cache &
timeout /t 2 >nul
taskkill /F /IM node.exe 2>nul
echo [OK] Metro cache cleared
echo.

echo [3/3] Cleaning node_modules (optional)...
set /p clean_modules="Delete node_modules folder? (Y/N): "
if /i "%clean_modules%"=="Y" (
    echo Deleting node_modules...
    rmdir /s /q node_modules 2>nul
    echo [OK] node_modules deleted
    echo.
    echo Run setup.bat to reinstall dependencies.
) else (
    echo [SKIP] node_modules kept
)

echo.
echo ========================================
echo  Clean Complete!
echo ========================================
echo.
pause
