# Windows Setup Guide - Auto-Pay Financial Tracker

## 🎯 Quick Start for Windows Users

This guide will help you set up and run the Auto-Pay Financial Tracker app on Windows using Command Prompt.

---

## 📋 Prerequisites

Before starting, make sure you have:

### 1. **Node.js** (Required)
- Download from: https://nodejs.org
- Version: 16 or higher
- Installation will include npm (package manager)

### 2. **Android Studio** (Required for Android development)
- Download from: https://developer.android.com/studio
- During installation, make sure to install:
  - Android SDK
  - Android SDK Platform
  - Android Virtual Device (for emulator)

### 3. **Java JDK** (Required)
- Android Studio includes JDK, or download separately
- Version: JDK 11 or higher

---

## ⚙️ Environment Setup

### Set ANDROID_HOME Environment Variable

1. **Open System Environment Variables:**
   - Press `Win + R`
   - Type `sysdm.cpl` and press Enter
   - Go to "Advanced" tab → "Environment Variables"

2. **Add ANDROID_HOME:**
   - Click "New" under System Variables
   - Variable name: `ANDROID_HOME`
   - Variable value: `C:\Users\YOUR_USERNAME\AppData\Local\Android\Sdk`
   - Click OK

3. **Add to PATH:**
   - Find "Path" in System Variables
   - Click "Edit"
   - Add these entries:
     - `%ANDROID_HOME%\platform-tools`
     - `%ANDROID_HOME%\tools`
     - `%ANDROID_HOME%\tools\bin`
   - Click OK

4. **Verify Setup:**
   - Open a **NEW** Command Prompt window
   - Run: `adb version`
   - You should see ADB version info

---

## 🚀 Installation & Running

### Step 1: Navigate to Project Folder

Open Command Prompt and navigate to the project directory:

```cmd
cd C:\Users\Lenovo\goal
```

### Step 2: Run Setup Script

Double-click `setup.bat` **OR** run from CMD:

```cmd
setup.bat
```

This will:
- ✅ Check Node.js installation
- ✅ Install all dependencies
- ✅ Verify project structure
- ✅ Check Android SDK

### Step 3: Connect Android Device or Start Emulator

**Option A: Physical Device**
1. Enable Developer Options on your Android phone:
   - Go to Settings → About Phone
   - Tap "Build Number" 7 times
2. Enable USB Debugging:
   - Settings → Developer Options → USB Debugging
3. Connect phone via USB
4. Authorize computer when prompted

**Option B: Emulator**
1. Open Android Studio
2. Click "AVD Manager" (phone icon)
3. Create or start an existing virtual device

**Verify Connection:**
```cmd
adb devices
```
You should see your device listed.

### Step 4: Run the App

**Two options:**

**Option A: All-in-one (Recommended for first time)**
```cmd
run.bat
```
This will start Metro bundler and run the app automatically.

**Option B: Separate windows (Better for development)**

Window 1 - Start Metro Bundler:
```cmd
start.bat
```

Window 2 - Run the app:
```cmd
run.bat
```

---

## 📦 Windows Batch Scripts Reference

All scripts are in the project root folder. You can double-click them or run from CMD.

### `setup.bat` - Initial Setup
**What it does:**
- Checks Node.js installation
- Installs npm dependencies
- Verifies project structure
- Checks Android SDK

**When to use:** First time setup, or after pulling new code

**Run:**
```cmd
setup.bat
```

---

### `start.bat` - Start Metro Bundler
**What it does:**
- Starts the React Native Metro bundler (JavaScript packager)

**When to use:** Before running the app during development

**Run:**
```cmd
start.bat
```
Keep this window open while developing!

---

### `run.bat` - Run on Device/Emulator
**What it does:**
- Builds the app
- Installs on connected device/emulator
- Launches the app

**When to use:** Every time you want to run/test the app

**Run:**
```cmd
run.bat
```

---

### `build.bat` - Build Release APK
**What it does:**
- Creates a production-ready APK file
- APK can be installed on any Android device

**When to use:** When you want to create an installable APK

**Run:**
```cmd
build.bat
```

**Output location:**
```
android\app\build\outputs\apk\release\app-release.apk
```

---

### `install.bat` - Install APK on Device
**What it does:**
- Installs the built APK on connected device

**When to use:** After building APK, to install on device

**Run:**
```cmd
install.bat
```

---

### `clean.bat` - Clean Build Files
**What it does:**
- Deletes build artifacts
- Clears Metro cache
- Optionally deletes node_modules

**When to use:** When facing build errors or need fresh start

**Run:**
```cmd
clean.bat
```

---

## 🔧 Common Issues & Solutions

### Issue 1: "Node.js is not installed"
**Solution:**
- Download and install Node.js from https://nodejs.org
- Restart Command Prompt after installation

---

### Issue 2: "ANDROID_HOME is not set"
**Solution:**
- Follow the "Environment Setup" section above
- Make sure to open a **new** Command Prompt after setting variables
- Verify with: `echo %ANDROID_HOME%`

---

### Issue 3: "No devices/emulators found"
**Solution:**
- Check connection: `adb devices`
- For physical device:
  - Enable USB debugging
  - Authorize computer on device
- For emulator:
  - Start AVD from Android Studio

---

### Issue 4: "Build failed" or "Unable to load script"
**Solution:**
```cmd
clean.bat
setup.bat
start.bat
run.bat
```

---

### Issue 5: "Port 8081 already in use"
**Solution:**
- Kill existing Metro bundler:
```cmd
taskkill /F /IM node.exe
```
- Then run `start.bat` again

---

### Issue 6: "npm install failed"
**Solution:**
- Use legacy peer deps:
```cmd
npm install --legacy-peer-deps
```
- Or run `setup.bat` which does this automatically

---

## 📱 Testing the App

After running successfully, you should see:

1. **Metro Bundler output** (in start.bat window):
   ```
   Loading dependency graph, done.
   ```

2. **App on device**:
   - App icon: "Auto-Pay Tracker"
   - Bottom navigation: Home, Transactions, Payments, Analytics, Settings

3. **Features to test:**
   - Dashboard showing balance
   - Transaction list
   - Scheduled payments
   - Settings

---

## 🛠️ Development Workflow

**Daily development routine:**

1. **Start Metro bundler (once)**
   ```cmd
   start.bat
   ```
   Keep this window open!

2. **Run on device (whenever you make changes)**
   ```cmd
   run.bat
   ```
   Or use Fast Refresh (changes appear automatically)

3. **Build APK (when ready to share)**
   ```cmd
   build.bat
   ```

---

## 📂 Project Structure

```
C:\Users\Lenovo\goal\
│
├── android/              ← Android native code
├── src/                  ← React Native source code
│   ├── screens/         ← UI screens
│   ├── services/        ← Business logic
│   ├── navigation/      ← App navigation
│   └── models/          ← Data types
│
├── setup.bat            ← Setup script
├── start.bat            ← Start Metro bundler
├── run.bat              ← Run on device
├── build.bat            ← Build APK
├── clean.bat            ← Clean builds
├── install.bat          ← Install APK
│
├── package.json         ← Dependencies
└── README.md            ← Project documentation
```

---

## 🎓 Next Steps

1. **Run the app successfully** using the scripts above
2. **Explore the code** in `src/` folder
3. **Make changes** and see them appear with Fast Refresh
4. **Build APK** when ready to test on other devices

---

## 🔗 Useful Commands

**Check what's running:**
```cmd
adb devices                    ← List connected devices
tasklist | findstr node        ← Check if Metro is running
```

**Restart everything:**
```cmd
taskkill /F /IM node.exe       ← Kill Metro bundler
adb kill-server                ← Kill ADB
adb start-server               ← Start ADB
start.bat                      ← Start Metro
run.bat                        ← Run app
```

**View logs:**
```cmd
npx react-native log-android   ← View app logs
adb logcat                     ← View full device logs
```

---

## 📞 Need Help?

- **Documentation:** Check `README.md` and `ARCHITECTURE.md`
- **React Native Docs:** https://reactnative.dev/docs/getting-started
- **Android Studio:** https://developer.android.com/studio/intro

---

## ✅ Success Checklist

Before asking for help, verify:

- [ ] Node.js installed (`node --version`)
- [ ] Android Studio installed
- [ ] ANDROID_HOME set (`echo %ANDROID_HOME%`)
- [ ] ADB working (`adb version`)
- [ ] Device connected (`adb devices`)
- [ ] Dependencies installed (`setup.bat` ran successfully)
- [ ] Metro bundler running (`start.bat` window open)

If all checked, you're ready to develop! 🎉
