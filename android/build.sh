#!/usr/bin/env bash
# 不用 Gradle，直接用 Android SDK 的工具打包。用法：build.sh 版本號 哪一版
# plain 分享版（沒有網路權限）；bacon 可以和 Google Tasks 同步；bacontest 同 bacon，但連到測試用的假 Google
set -euo pipefail
cd "$(dirname "$0")"; CODE=${1:-1}; F=${2:-plain}; W=out/work-$F; case $F in plain) OUT=out/kuri-todo.apk;; *) OUT=out/kuri-todo-$F.apk;; esac
BT="$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | grep -E '^[0-9.]+$' | sort -V | tail -1)"; JAR="$ANDROID_HOME/platforms/android-35/android.jar"
rm -rf $W; mkdir -p $W/assets/web $W/gen $W/cls $W/dex; cp ../web/*.{html,css,js,woff2,txt} $W/assets/web/; rm $W/assets/web/sw.js
"$BT/aapt2" compile --dir res -o $W/res.zip
cp AndroidManifest.xml $W/; SRC="java plain/java"; MORE=()
if [ "$F" != plain ]; then
  SRC="java bacon/java"; cp -r bacon/res $W/res2
  sed -i -e 's#<!-- 沒有網路權限.*-->#<uses-permission android:name="android.permission.INTERNET"/><uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>#' -e 's#</application>#<service android:name=".SyncJob" android:permission="android.permission.BIND_JOB_SERVICE" android:exported="false"/></application>#' $W/AndroidManifest.xml
  if [ "$F" = bacontest ]; then sed -i 's#https://script.google.com/#http://127.0.0.1:8787/#' $W/res2/values/gate.xml; sed -i 's#<application #<application android:usesCleartextTraffic="true" #' $W/AndroidManifest.xml; fi
  "$BT/aapt2" compile --dir $W/res2 -o $W/res2.zip; MORE=($W/res2.zip)
fi
"$BT/aapt2" link -o $W/base.apk -I "$JAR" --manifest $W/AndroidManifest.xml -A $W/assets --java $W/gen --min-sdk-version 26 --target-sdk-version 34 --version-code "$CODE" --version-name "1.$CODE" --auto-add-overlay $W/res.zip "${MORE[@]}"
javac -encoding UTF-8 -nowarn -source 11 -target 11 -cp "$JAR" -d $W/cls $(find $SRC $W/gen -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output $W/dex $(find $W/cls -name '*.class')
(cd $W/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f -P 16 4 $W/base.apk $W/aligned.apk
if [ -n "${KURI_TODO_KEY:-}" ]; then
  echo "$KURI_TODO_KEY" | base64 -d > $W/key.p12; "$BT/apksigner" sign --ks $W/key.p12 --ks-pass pass:kuritodo --out "$OUT" $W/aligned.apk; rm $W/key.p12
else
  keytool -genkeypair -keystore $W/test.p12 -storepass kuritodo -alias test -keyalg RSA -validity 30 -dname CN=test 2>/dev/null; "$BT/apksigner" sign --ks $W/test.p12 --ks-pass pass:kuritodo --out "$OUT" $W/aligned.apk
fi
"$BT/apksigner" verify --print-certs "$OUT" | head -2; ls -la "$OUT"
