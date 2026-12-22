#!/bin/bash
# Construit SELAH pour iPhone et range un fichier .ipa dans dist/. Il ne contient aucune signature Apple :
# iOS le refuse tel quel, un outil comme AltStore ou Sideloadly le signe au moment de l'installer
# (voir « Installation sur iPhone » dans docs/ARCHITECTURE.md).
set -euo pipefail
cd "$(dirname "$0")/.."
export LANG="${LANG:-en_US.UTF-8}"

npm run build:content
npx expo prebuild --platform ios --no-install
(cd ios && pod install)

build=ios/build/device
xcodebuild -workspace ios/SELAH.xcworkspace -scheme SELAH -configuration Release -sdk iphoneos \
  -destination 'generic/platform=iOS' -derivedDataPath "$build" CODE_SIGNING_ALLOWED=NO -quiet build

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/Payload"
cp -R "$build/Build/Products/Release-iphoneos/SELAH.app" "$work/Payload/"
app="$work/Payload/SELAH.app"
# Signature vide : elle sert seulement à dire à l'outil d'installation quels droits demander (groupe d'app du widget).
find "$app/Frameworks" -maxdepth 1 \( -name '*.framework' -o -name '*.dylib' \) -exec codesign -f -s - {} \;
codesign -f -s - --entitlements ios/ExpoWidgetsTarget/ExpoWidgetsTarget.entitlements "$app/PlugIns/ExpoWidgetsTarget.appex"
codesign -f -s - --entitlements ios/SELAH/SELAH.entitlements "$app"
codesign --verify --deep --strict "$app"

mkdir -p dist
last=$(ls dist 2>/dev/null | sed -nE 's/^SELAH-ios-snapshot-([0-9]+)\.ipa$/\1/p' | sort -n | tail -1)
out="dist/SELAH-ios-snapshot-$(( ${last:-0} + 1 )).ipa"
(cd "$work" && zip -qry app.ipa Payload)
mv "$work/app.ipa" "$out"
echo "$out"
