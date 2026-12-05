# Android companion status

Kotlin Android application compiling with SDK 36, targeting SDK 35, minimum SDK 28. JDK 17 and Gradle 8.11.1 are used locally. Debug APK, instrumentation-test APK, three counter unit tests and Android lint completed successfully. Physical-device tests remain pending.

## Local build

Set JAVA_HOME to a JDK 17 directory and ANDROID_HOME to SDK 36, then run from the repository root with an installed Gradle:

```
android\gradlew.bat -p android testDebugUnitTest assembleDebug
```

The optional tools/build-android.ps1 or tools/build_android.py locates this workspace's ignored toolchain. A debug APK, when successfully built, is under app/build/outputs/apk/debug/. Release signing credentials must be supplied privately; none are generated or committed.

## Device verification still required

Install on a supported Android phone, connect over HTTPS, and test granting/denying Health Connect/background permissions; sensor availability; foreground notification visibility; manual stop/restart; reboot; midnight; offline persistence and retries; process death; server token expiry/revocation; and data deletion. Run connectedDebugAndroidTest with an authorized emulator/device. Unit tests cover counter baseline/reboot/repeated events. Instrumentation tests cover Keystore and queue snapshot acknowledgement.

No physical phone is connected to this workspace. Automatic real-world walking collection and battery/background behavior cannot be claimed verified from source or a compiler result.
