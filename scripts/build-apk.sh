#!/bin/bash
# Construit un APK installable et le range dans dist/. Pour le téléphone de test, pas pour le Play Store :
# il est signé avec la clé de développement.
set -euo pipefail
cd "$(dirname "$0")/.."
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"

npm run build:content
npx expo prebuild --platform android --no-install
(cd android && ./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a -q)

mkdir -p dist
last=$(ls dist 2>/dev/null | sed -nE 's/^SELAH-snapshot-([0-9]+)\.apk$/\1/p' | sort -n | tail -1)
out="dist/SELAH-snapshot-$(( ${last:-0} + 1 )).apk"
cp android/app/build/outputs/apk/release/app-release.apk "$out"
echo "$out"
