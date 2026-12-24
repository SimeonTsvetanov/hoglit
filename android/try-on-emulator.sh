#!/usr/bin/env bash
# Starts an emulator on a computer with the Android SDK, installs the debug build and runs the test of the installed app.
# The build comes first: `./gradlew assembleDebug`. CI runs this as it stands: .github/workflows/android.yml.
set -euo pipefail
cd "$(dirname "$0")/.."

readonly IMAGE="system-images;android-36;google_apis;x86_64"
readonly TOOLS="$ANDROID_HOME/cmdline-tools/latest/bin"

yes | "$TOOLS/sdkmanager" --install "$IMAGE" emulator platform-tools >/dev/null || true # `yes` ends with an error of its own
echo no | "$TOOLS/avdmanager" create avd --force --name phone --package "$IMAGE" --device pixel_7
"$ANDROID_HOME/emulator/emulator" -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect &

readonly ADB="$ANDROID_HOME/platform-tools/adb"
timeout 300 "$ADB" wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
"$ADB" install -r android/app/build/outputs/apk/debug/app-debug.apk

status=0
pnpm e2e:android || status=$?
mkdir -p test-results/android
"$ADB" pull /sdcard/hoglit test-results/android || true
# What the app wrote into the log of the phone, for a run that failed.
if [ "$status" != 0 ]; then "$ADB" logcat -d -s Capacitor Capacitor/Console chromium AndroidRuntime | tail -n 120; fi
"$ADB" emu kill || true
exit "$status"
