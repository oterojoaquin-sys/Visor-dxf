set -x
export PATH=$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH
export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p $ANDROID_AVD_HOME
ls -la /dev/kvm; emulator -accel-check
IMG="system-images;android-34;google_apis;x86_64"
yes | sdkmanager --install "$IMG" emulator platform-tools >/dev/null
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_5 --force
nohup emulator -avd t -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect -memory 3072 > emu.log 2>&1 &
sleep 20; cat emu.log | tail -30; timeout 120 adb wait-for-device || { tail -50 emu.log; exit 1; }
n=0; until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 3; n=$((n+1)); [ $n -gt 80 ] && { tail -50 emu.log; exit 1; }; done; sleep 15
adb install app/build/outputs/apk/debug/app-debug.apk
mkdir -p caps
abrir(){ adb push $1 /data/local/tmp/t.zip; adb shell chmod 644 /data/local/tmp/t.zip; adb shell am force-stop ar.visordxf; adb shell run-as ar.visordxf mkdir -p files; adb shell run-as ar.visordxf cp /data/local/tmp/t.zip files/$2
  adb logcat -c; adb shell am start -a android.intent.action.VIEW -t application/zip -d file:///data/data/ar.visordxf/files/$2 -n ar.visordxf/.MainActivity; }
zoom(){ for i in 1 2 3; do adb shell input mouse scroll 540 1000 --axis VSCROLL,1 2>/dev/null; done; }
adb shell settings put global window_animation_scale 0
abrir chico.zip chico.zip; sleep 12; adb exec-out screencap -p > caps/1.png; sleep 15; adb shell dumpsys meminfo ar.visordxf | grep -E "TOTAL" ; adb shell run-as ar.visordxf ls cache/fotos/f1 | wc -l; adb exec-out screencap -p > caps/2.png
abrir grande.zip grande.zip; sleep 45; adb exec-out screencap -p > caps/3.png; adb shell dumpsys meminfo ar.visordxf | grep -E "TOTAL"; adb shell run-as ar.visordxf ls cache/fotos/f1 | wc -l
for q in 1 2; do adb shell input swipe 200 900 200 901 10; done
python3 - <<'P'
import base64,io,glob
from PIL import Image
for f in sorted(glob.glob('caps/*.png')):
    a=Image.open(f).convert('RGB');a=a.resize((420,a.height*420//a.width),Image.LANCZOS);b=io.BytesIO();a.save(b,'JPEG',quality=70);t=base64.b64encode(b.getvalue()).decode()
    for i in range(0,len(t),900):print('CAP',f[5:-4],i//900,t[i:i+900])
P
adb logcat -d | grep -iE "AndroidRuntime|chromium|visordxf|lowmemory" | tail -40
true
