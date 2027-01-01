"""Brings the Android project that Bubblewrap wrote in line with what Meta's store asks for
today. Bubblewrap 1.24.1 still writes some older values. Every change must find its place, so
a newer Bubblewrap that words things differently stops the build instead of slipping through.

Usage: finish-project.py <project folder> <address the files were served from> <real address>
"""
import pathlib
import sys

project, served, real = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3]
SUPPORTED = "questpro|quest3|quest3s"


def change(path, old, new):
    file = project / path
    text = file.read_text()
    if old not in text:
        sys.exit(f"{path}: expected to find {old!r}")
    file.write_text(text.replace(old, new))


change("app/build.gradle", "compileSdkVersion 32", "compileSdkVersion 34")
change("app/build.gradle", "targetSdkVersion 32", "//noinspection ExpiredTargetSdkVersion\n        targetSdkVersion 34")
change("app/build.gradle", served, real)
change("build.gradle", "jcenter()", "mavenCentral()")

manifest = "app/src/main/AndroidManifest.xml"
change(manifest, "<manifest ", '<manifest android:installLocation="auto" ')
change(
    manifest,
    'android:name="android.hardware.vr.headtracking"\n        android:required="false"',
    'android:name="android.hardware.vr.headtracking"\n        android:required="true"',
)
change(manifest, '<activity android:name="LauncherActivity"', '<activity android:name="LauncherActivity"\n            android:excludeFromRecents="true"')
change(
    manifest,
    '        <activity android:name="LauncherActivity"',
    f'        <meta-data android:name="com.oculus.supportedDevices" android:value="{SUPPORTED}" />\n\n        <activity android:name="LauncherActivity"',
)
