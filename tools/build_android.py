"""Run the Android build with the workspace's optional local toolchain."""
import os
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
environment = os.environ.copy()
jdk_root = root / '.local' / 'jdk'
if jdk_root.exists():
    environment['JAVA_HOME'] = str(next(jdk_root.iterdir()))
environment.setdefault('ANDROID_HOME', str(root / '.local' / 'android-sdk'))
environment['GRADLE_USER_HOME'] = str(root / '.local' / 'gradle-cache')
gradle = root / '.local' / 'gradle' / 'gradle-8.11.1' / 'bin' / 'gradle.bat'
tasks = sys.argv[1:] or ['testDebugUnitTest', 'assembleDebug', 'assembleDebugAndroidTest', 'lintDebug']
command = [str(gradle) if gradle.exists() else str(root / 'android' / 'gradlew.bat'), '-p', str(root / 'android'), *tasks, '--no-daemon', '--console=plain']
with (root / '.local' / 'android-verification.log').open('w', encoding='utf-8') as log:
    result = subprocess.run(command, env=environment, stdout=log, stderr=subprocess.STDOUT)
print('\n'.join((root / '.local' / 'android-verification.log').read_text(encoding='utf-8').splitlines()[-30:]))
sys.exit(result.returncode)
