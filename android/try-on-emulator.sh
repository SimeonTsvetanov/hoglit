#!/usr/bin/env bash
# Starts an emulator on a computer with the Android SDK, runs the test of the installed app and has a look at the trial.
# The builds come first: `./gradlew assembleDebug assembleTrial`. CI runs this as it stands: .github/workflows/android.yml.
set -euo pipefail
cd "$(dirname "$0")/.."

readonly IMAGE="system-images;android-36;google_apis;x86_64"
readonly TOOLS="$ANDROID_HOME/cmdline-tools/latest/bin"
# The one place for the made-up phone. Without it the tool that makes it and the emulator look in two different ones.
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"

yes | "$TOOLS/sdkmanager" --install "$IMAGE" emulator platform-tools >/dev/null || true # `yes` ends with an error of its own
echo no | "$TOOLS/avdmanager" create avd --force --name phone --package "$IMAGE" --device pixel_7
# Its own disk has six gigabytes, and three are enough for this. The first line of the file wins, so the old one goes.
sed -i -e '/^disk.dataPartition.size/d' -e '1i disk.dataPartition.size=3G' "$ANDROID_AVD_HOME/phone.avd/config.ini"
df -h "$ANDROID_AVD_HOME"
"$ANDROID_HOME/emulator/emulator" -list-avds | grep -x phone # or it stops here, and not after five minutes of waiting
# It draws without a graphics card. With `swiftshader_indirect` the emulator 37.3.10 ended with a segmentation fault as soon as
# the app drew: https://github.com/expo/eas-cli/issues/4928.
"$ANDROID_HOME/emulator/emulator" -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -cores 2 -memory 3072 -gpu swangle_indirect &
readonly EMULATOR=$!
sleep 20
kill -0 "$EMULATOR" || { echo "The emulator has ended by itself. Its reason stands above." && exit 1; }

readonly ADB="$ANDROID_HOME/platform-tools/adb"
timeout 300 "$ADB" wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
# Everything is drawn by the processor, so there is less to draw: fewer points on the screen, of the same size to the eye.
"$ADB" shell wm size 720x1600 && "$ADB" shell wm density 280
# As for a reader who wants less motion: what sways and slides would keep the processor busy all the time.
for scale in window_animation_scale transition_animation_scale animator_duration_scale; do
  "$ADB" shell settings put global "$scale" 0
done
# "Pixel Launcher isn't responding" would lie over our app and take its keys.
"$ADB" shell settings put global hide_error_dialogs 1
# A phone that has just started does a lot by itself, and puts its own windows over ours meanwhile.
nproc && free -m
wait_for_rest() { timeout 120 "$ADB" shell 'while [ "$(cut -d. -f1 /proc/loadavg)" -gt 2 ]; do sleep 3; done; cat /proc/loadavg' || true; }
wait_for_rest
"$ADB" install -r android/app/build/outputs/apk/debug/app-debug.apk

status=0
pnpm e2e:android --shard "${PART:-1/1}" ${ONLY:+--grep "$ONLY"} || status=$?

# The trial is shrunk and the debug build is not, and nothing may look into it. So a look from outside: it starts and stays.
"$ADB" install -r android/app/build/outputs/apk/trial/app-trial.apk
"$ADB" shell am start -W -n com.hoglit.app.trial/com.hoglit.app.MainActivity
sleep 15
"$ADB" shell "mkdir -p /sdcard/hoglit && screencap -p /sdcard/hoglit/6-trial.png"
"$ADB" shell pidof com.hoglit.app.trial || { echo "The trial has ended by itself." && status=1; }

# What a reader sees from the tap on the icon on, as fast as the phone can take pictures: how the app goes over from what Android shows
# (values-v31/start.xml) to its page is for the eye to judge. With what moves, and with the three buttons that some phones have below.
# It takes three minutes, so only where somebody may look: PICTURES=true.
if [ "${PICTURES:-true}" = true ]; then
  "$ADB" shell settings put global animator_duration_scale 1
  "$ADB" shell cmd overlay enable com.android.internal.systemui.navbar.threebutton || true
  "$ADB" logcat -c
  for start in 7:trial 8:debug 9:debug; do # the trial for somebody new, the debug build with the shelf that the tests have left
    "$ADB" shell am force-stop "com.hoglit.app.${start#*:}"
    wait_for_rest
    "$ADB" shell "am start --splashscreen-show-icon -n com.hoglit.app.${start#*:}/com.hoglit.app.MainActivity >/dev/null
      for picture in 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30; do screencap -p /sdcard/hoglit/${start%:*}-start-\$picture.png; done"
  done
  # "Activity transferring splash screen timeout": Android has not waited for our hand-over, and has shown its own one.
  "$ADB" logcat -d | grep -iE "splash.?screen" | tail -n 20 || true
fi

mkdir -p test-results/android
"$ADB" pull /sdcard/hoglit test-results/android || true
# What the app wrote into the log of the phone, for a run that failed.
if [ "$status" != 0 ]; then "$ADB" logcat -d -s Capacitor Capacitor/Console chromium AndroidRuntime | tail -n 120; fi
"$ADB" emu kill || true
exit "$status"
