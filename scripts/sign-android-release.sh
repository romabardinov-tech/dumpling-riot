#!/usr/bin/env bash
# Run locally, with JDK 21 and an owner-controlled Google Play upload key.
# Passwords are entered interactively by jarsigner, never command-line arguments.
set -euo pipefail
if [[ $# -ne 4 ]]; then
  echo 'Usage: bash scripts/sign-android-release.sh UNSIGNED_AAB UPLOAD_KEYSTORE KEY_ALIAS OUTPUT_AAB' >&2
  exit 2
fi
input="$1"; keystore="$2"; alias="$3"; output="$4"
for cmd in jarsigner keytool unzip sha256sum python3; do command -v "$cmd" >/dev/null; done
[[ -s "$input" && -s "$keystore" && -n "$alias" && -n "$output" ]]
[[ "$input" == *.aab && "$output" == *.aab ]]
[[ ! -e "$output" && ! -e "$output.sha256" ]] || { echo 'Output already exists; refusing to overwrite.' >&2; exit 1; }
unzip -tq "$input"
entries="$(unzip -Z1 "$input")"
grep -Fxq 'base/manifest/AndroidManifest.xml' <<<"$entries"
grep -Fxq 'base/dex/classes.dex' <<<"$entries"
if grep -Eiq '^META-INF/[^/]+\.(SF|RSA|DSA|EC)$' <<<"$entries"; then
  echo 'Input is already signed; refusing to sign again.' >&2
  exit 1
fi
echo 'Review the owner-controlled upload certificate fingerprint:'
keytool -list -v -keystore "$keystore" -alias "$alias"
read -r -p 'Use this certificate to sign this AAB? Type SIGN: ' confirmation
[[ "$confirmation" == SIGN ]] || { echo 'Cancelled.'; exit 1; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
jarsigner -keystore "$keystore" -signedjar "$tmp/signed.aab" "$input" "$alias"
jarsigner -verify -verbose -certs "$tmp/signed.aab" > "$tmp/verification.txt"
grep -Eiq 'jar verified\.' "$tmp/verification.txt"
# Signature metadata may change; all other payload entries must stay byte-identical.
python3 - "$input" "$tmp/signed.aab" <<'PY'
import hashlib, re, sys, zipfile
metadata = re.compile(r'^META-INF/(MANIFEST\.MF|[^/]+\.(SF|RSA|DSA|EC))$', re.I)
def payload(path):
    with zipfile.ZipFile(path) as z:
        names = [n for n in z.namelist() if not n.endswith('/') and not metadata.fullmatch(n)]
        assert len(names) == len(set(names)), 'Duplicate payload entry'
        return {n: hashlib.sha256(z.read(n)).hexdigest() for n in names}
assert payload(sys.argv[1]) == payload(sys.argv[2]), 'Signing changed bundle payload'
PY
# noclobber protects a concurrently created output.
(set -o noclobber; cat "$tmp/signed.aab" > "$output")
(set -o noclobber; sha256sum "$output" > "$output.sha256")
echo "Signed AAB: $output"
echo 'Before submission, compare signing certificate with the Play Console upload certificate.'
