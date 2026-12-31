"""Run with python3 tests/android/controls.py [artifact-dir] on a fresh Android emulator."""
from pathlib import Path
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

out = Path(sys.argv[1] if len(sys.argv) > 1 else 'android-controls')
out.mkdir(parents=True, exist_ok=True)
window = '/data/local/tmp/babyjam-window.xml'


def adb(*args):
    return subprocess.check_output(['adb', *map(str, args)], timeout=60)


def photo(name):
    (out / (name + '.png')).write_bytes(adb('exec-out', 'screencap', '-p'))
    print(name, flush=True)


def find(*names):
    deadline = time.monotonic() + 20
    labels = {}
    while time.monotonic() < deadline:
        report = adb('shell', 'uiautomator', 'dump', '--compressed', window)
        if b'dumped' not in report.lower():
            continue
        xml = adb('exec-out', 'cat', window)
        (out / 'last-window.xml').write_bytes(xml)
        labels = {}
        for node in ET.fromstring(xml).iter('node'):
            label = node.get('content-desc', '').split(',')[0].strip()
            if label:
                x1, y1, x2, y2 = map(int, re.findall(r'-?\d+', node.get('bounds')))
                labels[label] = ((x1 + x2) // 2, (y1 + y2) // 2)
        if all(name in labels for name in names):
            return [labels[name] for name in names]
        time.sleep(.2)
    raise AssertionError(f'Expected {names}, found {labels}. Last dump: {report!r}')


def pose(values):
    result = adb('emu', 'sensor', 'set', 'acceleration', values)
    if b'KO' in result or b'ERROR' in result:
        raise RuntimeError(f'Cannot set acceleration {values}: {result!r}')
    print(adb('emu', 'sensor', 'get', 'acceleration').decode().strip(), flush=True)


def run():
    pose('0:0:9.81')
    adb('shell', 'am', 'start', '-W', '-S', '-n', 'com.yacoobali.babyjam/.MainActivity')
    berry, miss, bowl = find('Strawberry', 'Blueberry', 'Empty bowl')
    # A tap-only implementation must not pass by selecting the fruit on touch down.
    adb('shell', 'input', 'swipe', *berry, *miss, 450)
    find('Empty bowl')
    with subprocess.Popen(['adb', 'shell', 'input', 'swipe', *map(str, berry + bowl), '2500']) as drag:
        time.sleep(1.45)
        photo('01-carry')
        if drag.wait(timeout=10):
            raise RuntimeError('Android swipe failed')
    start, = find('Start mashing')
    photo('02-landed')
    adb('shell', 'input', 'tap', *start)
    center, = find('Squish the fruit')
    adb('shell', 'input', 'swipe', *center, *center, 34000)
    jar, = find('Pour jam')
    photo('03-mashed')
    adb('shell', 'input', 'tap', *jar)
    # Wait for the motion listener, including the accelerometer fallback.
    time.sleep(2)
    find('Resume pouring')
    photo('03-flat-start')
    for name, gravity, label in [
        ('04-vertical', '0:9.81:0', 'Pause pouring'),
        ('05-flat', '0:0:9.81', 'Resume pouring'),
        ('06-resumed', '0:9.81:0', 'Pause pouring'),
    ]:
        pose(gravity)
        time.sleep(1)
        find(label)
        time.sleep(.5)
        photo(name)
        if name == '05-flat':
            find('Resume pouring')
            photo('05-still-flat')
    pose('0:0:9.81')
    print('PASS  Android drag, mash, vertical pour, flat stop and vertical resume')


if __name__ == '__main__':
    try:
        run()
    except Exception:
        photo('failure')
        (out / 'sensors.txt').write_bytes(adb('shell', 'dumpsys', 'sensorservice'))
        (out / 'app.log').write_bytes(adb('logcat', '-d', '-s', 'AndroidRuntime', 'ReactNativeJS'))
        raise
