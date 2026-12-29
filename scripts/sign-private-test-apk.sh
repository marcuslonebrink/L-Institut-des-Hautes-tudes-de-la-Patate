#!/usr/bin/env bash
# Sign a PRIVATE, non-debuggable alpha APK. Never upload keys or APKs to the repo.
# Usage: ANDROID_HOME=... bash scripts/sign-private-test-apk.sh <keystore> <password-file> <output.apk>
# This script never generates, replaces or exports a signing key.
set -euo pipefail
umask 077
: "${ANDROID_HOME:?SDK path required}"
[[ $# == 3 ]] || { echo "Usage: $0 KEYSTORE PASSWORD_FILE OUTPUT_APK" >&2; exit 2; }
key=$1; password=$2; output=$3
[[ -f "$key" && -f "$password" && ! -e "$output" && "$output" == *.apk ]]
root=$(cd "$(dirname "$0")/.." && pwd)
tools="$ANDROID_HOME/build-tools/36.0.0"
unsigned="$root/android/app/build/outputs/apk/release/app-release-unsigned.apk"
python3 "$root/tests/verify-android-apk.py" "$unsigned"
info=$("$tools/aapt" dump badging "$unsigned")
[[ "$info" == *"name='se.institutpatate.app' versionCode='4' versionName='0.1.0-alpha.1'"* ]]
! grep -q '^application-debuggable' <<<"$info"
mkdir -p "$(dirname "$output")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
"$tools/zipalign" -f -P 16 4 "$unsigned" "$tmp/aligned.apk"
"$tools/apksigner" sign --ks "$key" --ks-key-alias patate-alpha \
  --ks-pass "file:$password" --key-pass "file:$password" --out "$tmp/signed.apk" "$tmp/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$tmp/signed.apk"
"$tools/zipalign" -c -P 16 4 "$tmp/signed.apk"
python3 "$root/tests/verify-android-apk.py" "$tmp/signed.apk"
install -m 600 "$tmp/signed.apk" "$output"
sha256sum "$output"
