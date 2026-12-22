#!/bin/bash
# Construit un APK installable et le range dans dist/. Il est signé avec la clé de SELAH si elle est sur ce Mac
# (voir « Signature » dans docs/ARCHITECTURE.md), sinon avec la clé de développement.
set -euo pipefail
cd "$(dirname "$0")/.."
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"

key="$HOME/.selah-signing/selah-release.p12"
if [ -f "$key" ]; then
  SELAH_KEYSTORE_PASSWORD="$(security find-generic-password -s selah-signing -a selah -w)" || {
    echo "La clé de SELAH est là, mais pas son mot de passe dans le trousseau (selah-signing)." >&2
    exit 1
  }
  export SELAH_KEYSTORE="$key" SELAH_KEYSTORE_PASSWORD
  echo "Signature : clé de SELAH"
else
  echo "Signature : clé de développement, à ne pas publier"
fi

npm run build:content
npx expo prebuild --platform android --no-install
(cd android && ./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a -q)

mkdir -p dist
last=$(ls dist 2>/dev/null | sed -nE 's/^SELAH-snapshot-([0-9]+)\.apk$/\1/p' | sort -n | tail -1)
out="dist/SELAH-snapshot-$(( ${last:-0} + 1 )).apk"
cp android/app/build/outputs/apk/release/app-release.apk "$out"
echo "$out"
