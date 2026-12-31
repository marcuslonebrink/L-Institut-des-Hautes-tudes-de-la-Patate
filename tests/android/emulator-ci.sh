#!/usr/bin/env bash
# Use ONLY on an isolated GitHub-hosted CI runner. Ephemeral synthetic data.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]] || {
  echo "Refusing to start a disposable emulator outside GitHub-hosted CI." >&2; exit 1;
}
: "${ANDROID_HOME:?Missing SDK}"
: "${RUNNER_TEMP:?Missing runner temp}"
export ANDROID_AVD_HOME="$RUNNER_TEMP/patate-avds"
export ANDROID_SERIAL=emulator-5554
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
mkdir -p "$ANDROID_AVD_HOME"
sdkmanager="$ANDROID_HOME/cmdline-tools/19.0/bin/sdkmanager"
avdmanager="$ANDROID_HOME/cmdline-tools/19.0/bin/avdmanager"
image='system-images;android-35;google_apis;x86_64'
test -c /dev/kvm
# This device node belongs to the disposable GitHub runner only.
sudo chmod 0666 /dev/kvm
"$sdkmanager" --sdk_root="$ANDROID_HOME" emulator "$image"
emulator -accel-check
printf 'no\n' | "$avdmanager" create avd --name patate-ci --package "$image" --force
log="$RUNNER_TEMP/patate-emulator.log"
emulator -avd patate-ci -port 5554 -no-window -no-audio -no-boot-anim \
  -no-snapshot -wipe-data -gpu swiftshader_indirect -cores 2 -memory 3072 \
  -camera-back none -camera-front none >"$log" 2>&1 &
emu_pid=$!
cleanup() {
  set +e
  adb -s "$ANDROID_SERIAL" emu kill >/dev/null 2>&1
  kill "$emu_pid" >/dev/null 2>&1
}
trap cleanup EXIT
# Never fall through to a physical device or a pre-existing AVD.
timeout 240 adb wait-for-device
for ((i=0;i<180;i++)); do
  if [[ "$(adb shell getprop sys.boot_completed | tr -d '\r')" == 1 ]]; then break; fi
  if ! kill -0 "$emu_pid" 2>/dev/null; then tail -80 "$log"; exit 1; fi
  sleep 2
done
[[ "$(adb shell getprop sys.boot_completed | tr -d '\r')" == 1 ]] || { tail -80 "$log"; exit 1; }
[[ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
[[ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" == 35 ]]
if adb shell pm path se.institutpatate.app | grep -q '^package:'; then
  echo "App already installed; refusing to alter a non-fresh test environment." >&2; exit 1
fi
adb shell input keyevent 82
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb shell wm size 1080x2340
adb shell wm density 440
echo "Android SDK: $(adb shell getprop ro.build.version.sdk | tr -d '\r')"
adb shell dumpsys webviewupdate | grep -m1 'Current WebView package' || true
# Install the actual immutable 4C predecessor first, not the new build.
: "${PATATE_BASELINE_APK:?Missing verified baseline APK}"
: "${PATATE_CI_RELEASE_APK:?Missing verified release APK}"

: "${PATATE_CI_DEBUG_APK:?Missing verified candidate debug APK}"
: "${PATATE_CI_INSTRUMENT_APK:?Missing signed instrumentation APK}"
# Use the actual installed production bundle, not an injected test bridge.
# The unique AVD is offline before the app initially loads.
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
[[ "$(adb shell settings get global airplane_mode_on | tr -d '\r')" == 1 ]]
[[ "$(adb shell settings get global wifi_on | tr -d '\r')" == 0 ]]
export PATATE_DISPOSABLE_EMULATOR=1
# Independent fresh, direct, and sequential scenarios. Only synthetic
# app data on this freshly created CI AVD is deleted between scenarios.
adb install "$PATATE_CI_DEBUG_APK"
node tests/android/installed-flow.mjs fresh
[[ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
adb uninstall se.institutpatate.app
adb install "$PATATE_BASELINE_APK"
node tests/android/installed-flow.mjs direct
[[ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
adb uninstall se.institutpatate.app
adb install "$PATATE_BASELINE_APK"
adb install "$PATATE_CI_INSTRUMENT_APK"
node tests/android/installed-flow.mjs

# Test native SQLite against the *updated* debug application.
# The app and its tests are run on the real Android OS. A successful adb
# process exit is not enough: AndroidJUnitRunner must actually report 16 cases.
instrument="$RUNNER_TEMP/patate-instrumentation.log"
timeout 240 adb shell am instrument -w -r \
  se.institutpatate.app.test/androidx.test.runner.AndroidJUnitRunner | tee "$instrument"
tr -d '\r' < "$instrument" | grep -E '^OK \(16 tests?\)$'
if grep -E 'FAILURES!!!|INSTRUMENTATION_FAILED|Process crashed|shortMsg=' "$instrument"; then exit 1; fi
# Replace the updated debug build with the non-debuggable candidate, same signer and scope.
adb install -r "$PATATE_CI_RELEASE_APK"
python3 tests/android/release-smoke.py

# Return to the same code-9 debuggable build to inspect the synthetic ledger
# after the baseline release smoke, then update in-place to code 10.
adb install -r "$PATATE_CI_DEBUG_APK"
node tests/android/installed-flow.mjs revision
adb install -r "$PATATE_REVISION_RELEASE_APK"
PATATE_REVISION_SMOKE=1 python3 tests/android/release-smoke.py
