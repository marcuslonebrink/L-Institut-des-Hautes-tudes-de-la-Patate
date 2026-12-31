#!/usr/bin/env bash
# Sign a PRIVATE, non-debuggable alpha APK. Never upload keys or APKs to the repo.
# Usage: ANDROID_HOME=... bash scripts/sign-private-test-apk.sh [--revision] <keystore> <password-file> <output.apk>
# --check-only verifies the current unsigned release without accessing a key.
# --revision is only for the code-10 5L.3 candidate, after the exact CI run is green.
# This script never generates, replaces or exports a signing key.
set -euo pipefail
umask 077
: "${ANDROID_HOME:?SDK path required}"
profile=active
verify_args=()
identity="name='se.institutpatate.app' versionCode='9' versionName='0.3.0-alpha.2'"
if [[ "${1:-}" == --revision ]]; then
  shift
  profile=revision-candidate
  verify_args=(--revision)
  identity="name='se.institutpatate.app' versionCode='10' versionName='0.9.9-rc.1'"
fi
check_only=false
if [[ "${1:-}" == --check-only && $# == 1 ]]; then
  check_only=true
else
  [[ $# == 3 ]] || { echo "Usage: $0 [--revision] [--check-only | KEYSTORE PASSWORD_FILE OUTPUT_APK]" >&2; exit 2; }
  key=$1; password=$2; output=$3
  [[ -f "$key" && -f "$password" && ! -e "$output" && "$output" == *.apk ]]
fi
root=$(cd "$(dirname "$0")/.." && pwd)
tools="$ANDROID_HOME/build-tools/36.0.0"
unsigned="$root/android/app/build/outputs/apk/release/app-release-unsigned.apk"
python3 - "$root/dist/build-profile.json" "$profile" <<'PROFILE'
import json,sys
with open(sys.argv[1]) as f:
    assert json.load(f) == {"profile":sys.argv[2]}, "Wrong web build profile"
PROFILE
python3 "$root/tests/verify-android-apk.py" "${verify_args[@]}" "$unsigned"
info=$("$tools/aapt" dump badging "$unsigned")
[[ "$info" == *"$identity"* ]]
! grep -q '^application-debuggable' <<<"$info"
if $check_only; then
  echo "PASS: unsigned non-debuggable release has expected profile and identity; no key accessed."
  exit 0
fi
mkdir -p "$(dirname "$output")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
"$tools/zipalign" -f -P 16 4 "$unsigned" "$tmp/aligned.apk"
"$tools/apksigner" sign --ks "$key" --ks-key-alias patate-alpha \
  --ks-pass "file:$password" --out "$tmp/signed.apk" "$tmp/aligned.apk"
# Pin the original private alpha's PUBLIC signing certificate fingerprint.
# A missing/lost key must never be silently replaced by a new signer.
expected_cert=2da8d89dceab3473e431c3aefc3bb0b0758aa2458f937d3043bfe93bd82ddfc9
verification=$("$tools/apksigner" verify --verbose --print-certs "$tmp/signed.apk")
actual_cert=$(sed -n 's/^Signer #1 certificate SHA-256 digest: //p' <<<"$verification")
[[ "$actual_cert" == "$expected_cert" ]] || { echo "Wrong alpha signer; refusing delivery." >&2; exit 1; }
printf '%s\n' "$verification"
"$tools/zipalign" -c -P 16 4 "$tmp/signed.apk"
python3 "$root/tests/verify-android-apk.py" "${verify_args[@]}" "$tmp/signed.apk"
install -m 600 "$tmp/signed.apk" "$output"
sha256sum "$output"
