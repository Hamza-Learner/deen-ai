# deen.ai — Build Guide (Android APK)

## Project Status ✅

- Code files: Complete (17 files)
- React Native + Expo SDK 50
- `npx expo prebuild --platform android`: SUCCESS — `android/` folder created
- APK build: Blocked by Termux SDK license infrastructure (needs `sdkmanager`)

---

## Option 1: Build on PC with Android Studio (Recommended)

```bash
# Copy deen-ai-app folder to your PC
cd deen-ai-app

# Install dependencies
npm install

# Generate native Android code
npx expo prebuild --platform android

# Build APK
cd android
./gradlew assembleDebug

# APK location:
# android/app/build/outputs/apk/debug/app-debug.apk
```

## Option 2: EAS Cloud Build (No PC needed)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure --platform android

# Build APK (cloud)
eas build -p android --profile preview --non-interactive

# Download APK from Expo dashboard
```

### eas.json for APK output:

```json
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

## Option 3: Build in Termux (Advanced)

The Termux build environment has been set up with:
- `termux-android-studio` (aapt2, d8, apksigner, adb)
- openjdk-21, Gradle 9.9.3
- Android SDK Platform 36, Build-Tools 36.0.0
- `perl` installed

**To build in Termux:**

```bash
source ~/.bashrc
cd /data/data/com.termux/files/home/deen-ai-app/android

# The build fails on SDK license checks because sdkmanager isn't available
# You need to either:
# 1. Install sdkmanager and accept licenses, OR
# 2. Modify build.gradle to skip SDK license checks

studio build
```

### If you want to try Termux build:

1. Install sdkmanager:
   ```bash
   curl -L -o cmdline-tools.zip https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
   unzip cmdline-tools.zip -d cmdline-tools
   mv cmdline-tools/cmdline-tools tools
   mkdir -p cmdline-tools/latest
   mv tools/* cmdline-tools/latest/
   export PATH=$PATH:/data/data/com.termux/files/home/android-sdk/cmdline-tools/latest/bin
   sdkmanager --licenses
   ```

2. Then run: `studio build`

---

## Files Created

| File | Purpose |
|------|---------|
| `package.json` | Dependencies |
| `app.json` | Expo config |
| `src/App.js` | Root app |
| `src/theme/designTokens.js` | Design system |
| `src/navigation/AppNavigator.js` | Bottom tab navigation |
| `src/screens/DashboardScreen.js` | Bento grid dashboard |
| `src/screens/ChatScreen.js` | Chat with thinking panel, streaming |
| `src/screens/HistoryScreen.js` | Conversation history |
| `src/screens/SettingsScreen.js` | Settings |
| `src/screens/DatabaseSetupScreen.js` | DB download |
| `src/screens/APIKeyScreen.js` | API key setup |
| `src/screens/SourceDetailScreen.js` | Source passage reader |
| `src/screens/LanguageSelectScreen.js` | Language selection |
| `src/services/nimApi.js` | NVIDIA NIM API client |
| `src/services/databaseService.js` | File-based storage |

---

## Locations

- Code: `/data/data/com.termux/files/home/deen-ai-app/`
- Copy: `/storage/emulated/0/deen-ai-app/`
- Design proposal: `/data/data/com.termux/files/home/answer.txt`
- Design copy: `/storage/emulated/0/answer.txt`

---

## Next Steps

1. Copy code to PC or use EAS cloud build
2. Generate APK
3. Install on Android device
4. Test the app
5. Report any bugs for code fixes
