#!/bin/bash
# بناء التطبيقين المنفصلين: «سلة» و«دعم سلة»
# بنفس مفتاح التوقيع الثابت (keystore/release.keystore) حتى تعمل المزامنة المحلية بينهما
# وحتى تُقبل التحديثات فوق النسخ المثبتة. إن غاب المفتاح في بيئة GitHub يفشل البناء
# بدل توليد مفتاح جديد يكسر التحديث والمزامنة.
set -e
cd "$(dirname "$0")"
VERSION="1.0"
# أدوات محلية اختيارية من مشروع آية وذكر (قراءة فقط) إن لم تكن البيئة مهيأة
if [ -z "$JAVA_HOME" ] && [ -d "$HOME/workspace/ayah-wa-dhikr-android/tools/jdk" ]; then
  export JAVA_HOME="$HOME/workspace/ayah-wa-dhikr-android/tools/jdk"
fi
if [ -z "$ANDROID_HOME" ] && [ -d "$HOME/workspace/ayah-wa-dhikr-android/tools/sdk" ]; then
  export ANDROID_HOME="$HOME/workspace/ayah-wa-dhikr-android/tools/sdk"
fi
export PATH="$JAVA_HOME/bin:$PATH"
BT="$ANDROID_HOME/build-tools/34.0.0"
AJAR="$ANDROID_HOME/platforms/android-34/android.jar"
command -v java >/dev/null || { echo "JAVA_HOME غير مهيأ"; exit 1; }
[ -f "$AJAR" ] || { echo "Android SDK 34 غير موجود في $ANDROID_HOME"; exit 1; }

python3 tools/gen-android.py
python3 tools/assemble.py

mkdir -p keystore dist
chmod 700 keystore || true
if [ -n "$RELEASE_KEYSTORE_BASE64" ]; then
  openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in release-keystore.enc -out keystore/release.keystore -pass pass:"$RELEASE_KEYSTORE_PASSWORD"
  PASS="$RELEASE_KEYSTORE_PASSWORD"
  [ -n "$PASS" ] || { echo "RELEASE_KEYSTORE_PASSWORD مفقود"; exit 1; }
elif [ -f keystore/release.keystore ] && [ -f keystore/keystore-password.txt ]; then
  PASS=$(cat keystore/keystore-password.txt)
elif [ -n "$CI" ]; then
  echo "أسرار التوقيع مفقودة في GitHub. ارفض توليد مفتاح جديد لأنه يكسر التحديث والمزامنة."
  exit 1
else
  PASS=$(openssl rand -base64 24)
  printf '%s' "$PASS" > keystore/keystore-password.txt && chmod 600 keystore/keystore-password.txt
  keytool -genkeypair -keystore keystore/release.keystore -alias khutuwat \
    -keyalg RSA -keysize 2048 -validity 10000 -storepass "$PASS" -keypass "$PASS" \
    -dname "CN=Khutuwat, O=Khutuwat, C=SA" >/dev/null 2>&1
  chmod 600 keystore/release.keystore
  echo "تم إنشاء مفتاح توقيع جديد في keystore/ — احفظ نسخة منه ومن كلمة مروره، لا يُرفع للمستودع."
fi

build_app() {
  APP="$1"; PKG_PATH="$2"; OUT="$3"
  echo "=== بناء $APP -> dist/$OUT ==="
  rm -rf "build/$APP" && mkdir -p "build/$APP/compiled" "build/$APP/classes" "build/$APP/dex"
  [ -f "apps/$APP/assets/www/index.html" ] || { echo "MISSING assets/www/index.html"; exit 1; }
  "$BT/aapt2" compile --dir "apps/$APP/res" -o "build/$APP/compiled/res.zip"
  "$BT/aapt2" link -o "build/$APP/unsigned.apk" -I "$AJAR" \
    --manifest "apps/$APP/AndroidManifest.xml" -R "build/$APP/compiled/res.zip" \
    -A "apps/$APP/assets" --auto-add-overlay
  javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$AJAR" \
    -d "build/$APP/classes" apps/$APP/src/$PKG_PATH/*.java
  "$BT/d8" --lib "$AJAR" --output "build/$APP/dex" build/$APP/classes/$PKG_PATH/*.class
  (cd "build/$APP" && zip -q unsigned.apk -j dex/classes.dex)
  "$BT/zipalign" -f 4 "build/$APP/unsigned.apk" "build/$APP/aligned.apk"
  "$BT/apksigner" sign --ks keystore/release.keystore --ks-pass "pass:$PASS" \
    --key-pass "pass:$PASS" --ks-key-alias khutuwat \
    --out "dist/$OUT" "build/$APP/aligned.apk"
  "$BT/apksigner" verify --print-certs "dist/$OUT" | head -3
  ls -lh "dist/$OUT"
}

build_app salla-sim com/khutuwat/sallasim "salla-simulation-v$VERSION.apk"
build_app support   com/khutuwat/support  "khutuwat-support-v$VERSION.apk"
echo BUILD_OK
ls -lh dist/
