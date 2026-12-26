#!/bin/bash
# Builds the Android app: an .apk to share or install, and with BUNDLETOOL=path/to/bundletool.jar also an .aab for Google Play.
# Needs: aapt2, zipalign, apksigner, dalvik-exchange (dx), a JDK, and the Android 6 (API 23) platform. ANDROID_JAR says where its android.jar is.
# The first run makes your own signing key in key/. Keep that folder safe and never put it on GitHub.
set -e; cd "$(dirname "$0")"; J=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}; rm -rf build; mkdir -p build/{cls,stub,dex,www/www,aab}
python3 ../build/build.py android build/app; cp -r build/app/. build/www/www/
aapt2 compile --dir res -o build/res.zip
aapt2 link -o build/base.apk -I $J --manifest AndroidManifest.xml --java build/gen --min-sdk-version 24 --target-sdk-version 36 -A build/www -0 bin -0 webp -0 jpg -0 png -0 woff2 -0 mp4 build/res.zip
aapt2 link --proto-format -o build/proto.apk -I $J --manifest AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 36 -A build/www build/res.zip
javac -nowarn -source 8 -target 8 -bootclasspath $J -d build/stub stub/android/webkit/RenderProcessGoneDetail.java 2>/dev/null
javac -Xlint:-options -source 8 -target 8 -bootclasspath $J -classpath build/stub -d build/cls $(find src build/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=build/dex/classes.dex build/cls
[ -f key/inxpire.jks ] || { mkdir -p key; PW=$(python3 -c "import secrets;print(secrets.token_urlsafe(18))"); echo "$PW" > key/password.txt; keytool -genkeypair -keystore key/inxpire.jks -storetype PKCS12 -alias inxpire -keyalg RSA -keysize 4096 -validity 18250 -storepass "$PW" -keypass "$PW" -dname "CN=InXpire Animator build" 2>/dev/null; }
PW=$(cat key/password.txt)
cp build/base.apk build/u.apk; (cd build/dex && zip -q ../u.apk classes.dex); zipalign -f -p 4 build/u.apk build/a.apk
apksigner sign --ks key/inxpire.jks --ks-key-alias inxpire --ks-pass "pass:$PW" --key-pass "pass:$PW" --min-sdk-version 24 --out "build/InXpire Animator.apk" build/a.apk
if [ -n "$BUNDLETOOL" ]; then
# the Play bundle: the same parts in Google's bundle layout, made by Google's own bundletool
mkdir -p build/m && (cd build/m && unzip -q ../proto.apk && mkdir -p manifest dex && mv AndroidManifest.xml manifest/ && cp ../dex/classes.dex dex/ && zip -q -r ../base.zip manifest dex res assets resources.pb)
java -jar "$BUNDLETOOL" build-bundle --modules=build/base.zip --output="build/InXpire Animator.aab" --overwrite 2>/dev/null
jarsigner -keystore key/inxpire.jks -storepass "$PW" -keypass "$PW" -sigalg SHA256withRSA -digestalg SHA-256 "build/InXpire Animator.aab" inxpire >/dev/null 2>&1
fi
ls -la build/*.apk
