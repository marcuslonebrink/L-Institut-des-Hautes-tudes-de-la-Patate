#!/usr/bin/env bash
# Verify actual APK identity and signing before touching even the isolated CI emulator.
set -euo pipefail
: "${ANDROID_HOME:?SDK path required}"
tools="$ANDROID_HOME/build-tools/36.0.0"
baseline=$1; middle=$2; candidate=$3; release=$4
cert() {
  "$tools/apksigner" verify --print-certs "$1" | sed -n 's/^Signer #1 certificate SHA-256 digest: //p'
}
identity() {
  "$tools/aapt" dump badging "$1" | awk '/^package:/{print; exit}'
}
old=$(identity "$baseline"); mid=$(identity "$middle"); new=$(identity "$candidate"); rel=$(identity "$release")
[[ "$old" == *"name='se.institutpatate.app' versionCode='7'"* ]]
[[ "$mid" == *"name='se.institutpatate.app' versionCode='8'"* ]]
[[ "$new" == *"name='se.institutpatate.app' versionCode='9'"* ]]
[[ "$rel" == *"name='se.institutpatate.app' versionCode='9'"* ]]
oldcert=$(cert "$baseline"); midcert=$(cert "$middle"); newcert=$(cert "$candidate"); relcert=$(cert "$release")
[[ "$oldcert" =~ ^[0-9a-f]{64}$ && "$oldcert" == "$midcert" && "$oldcert" == "$newcert" && "$oldcert" == "$relcert" ]]
badging=$("$tools/aapt" dump badging "$release")
! grep -q '^application-debuggable' <<<"$badging"
"$tools/zipalign" -c -P 16 4 "$release"
echo "PASS: same package, increasing versionCode 7 -> 8 -> 9, same ephemeral CI signer, release APK non-debuggable."
