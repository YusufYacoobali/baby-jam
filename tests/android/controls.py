"""Pixel 5 AVD, API 34, portrait 720x1560 at 300 dpi. Requires Pillow and adb."""
from io import BytesIO
from pathlib import Path
import subprocess
import sys
import time

from PIL import Image

out = Path(sys.argv[1] if len(sys.argv) > 1 else 'android-controls')
out.mkdir(parents=True, exist_ok=True)
BERRY, BOWL, CENTER, JAR = (150, 352), (360, 978), (360, 664), (360, 1267)
SHELF, CARRY, LANDED = (40, 264, 226, 454), (144, 486, 364, 796), (250, 836, 470, 976)
MASH, STREAM, FILL = (220, 506, 490, 766), (230, 585, 490, 790), (220, 1010, 510, 1364)
FLAT, UP = '0:0:9.81', '0:9.81:0'


def adb(*args):
    return subprocess.check_output(['adb', *map(str, args)], timeout=60)


def finger(action, x, y):
    adb('shell', 'input', 'touchscreen', 'motionevent', action, x, y)


def diagnostics(prefix):
    for service in ['input', 'window windows', 'activity top', 'gfxinfo com.yacoobali.babyjam framestats']:
        data = adb('shell', 'dumpsys', *service.split())
        (out / f'{prefix}-{service.split()[0]}.txt').write_bytes(data)


def capture():
    image = Image.open(BytesIO(adb('exec-out', 'screencap', '-p')))
    assert image.size == (720, 1560), f'Unexpected emulator size {image.size}'
    return image.convert('RGB')


def red(image, box):
    # Saturated strawberry red excludes the pink ceramic bowl and orange counter.
    region = image.crop(box)
    colors = region.getcolors(region.width * region.height)
    return sum(n for n, (r, g, b) in colors if r > 170 and g < 95 and b < 120 and r - b > 95)


def check(name, box, low, high=1000000, timeout=6):
    deadline = time.monotonic() + timeout
    while True:
        image = capture()
        count = red(image, box)
        if low <= count <= high or time.monotonic() >= deadline:
            break
        time.sleep(.25)
    image.save(out / f'{name}.png')
    print(f'{name}: {count} red pixels in {box}', flush=True)
    assert low <= count <= high, f'{name}: expected {low}..{high} red pixels, found {count}'
    return image


def pose(values):
    result = adb('emu', 'sensor', 'set', 'acceleration', values)
    if b'KO' in result or b'ERROR' in result:
        raise RuntimeError(f'Cannot set acceleration {values}: {result!r}')
    print(adb('emu', 'sensor', 'get', 'acceleration').decode().strip(), flush=True)


def stream(name, running):
    time.sleep(1.2)  # Allow for the emulator's fused gravity and the last falling drop.
    limits = (6000, 32000) if running else (0, 2500)
    image = check(name, STREAM, *limits, timeout=9)
    (out / f'{name}-sensors.txt').write_bytes(adb('shell', 'dumpsys', 'sensorservice'))
    return red(image, FILL)


def run():
    adb('shell', 'wm', 'dismiss-keyguard')
    pose(FLAT)
    adb('shell', 'am', 'start', '-W', '-S', '-n', 'com.yacoobali.babyjam/.MainActivity')
    check('00-shelf', SHELF, 7000, timeout=35)
    time.sleep(2)
    # A short miss must return to the shelf, even for a tap-on-down regression.
    adb('shell', 'input', 'swipe', *BERRY, 360, 352, 250)
    time.sleep(.7)
    miss = check('01-miss', SHELF, 7000)
    assert red(miss, LANDED) < 1500, 'Miss selected the strawberry'
    # A full emulator screenshot may take longer than a scripted swipe.
    # Keep one pointer down until we have actually seen the in-flight frame.
    finger('DOWN', *BERRY)
    try:
        for p in [(175, 420), (208, 520), (254, 710)]:
            finger('MOVE', *p)
        time.sleep(.6)
        carry = capture()
        carry.save(out / '02-carry.png')
        held = red(carry, CARRY) > 5000 and red(carry, SHELF) < 1500
        print('Mid-drag red pixels on shelf / in hand:', red(carry, SHELF), red(carry, CARRY), flush=True)
        if not held:
            diagnostics('holding')
        finger('MOVE', 306, 844)
        finger('MOVE', *BOWL)
    finally:
        finger('UP', *BOWL)
    time.sleep(1)
    landed = capture()
    landed.save(out / '03-landed.png')
    dropped = red(landed, LANDED) > 4500 and red(landed, SHELF) < 1500
    print('After drop red pixels on shelf / in bowl:', red(landed, SHELF), red(landed, LANDED), flush=True)
    if not dropped:
        # Still check pouring separately if a tap works. Fail the drag below.
        adb('shell', 'input', 'tap', *BERRY)
        time.sleep(1)
        check('03-tapped', LANDED, 4500)

    adb('shell', 'input', 'tap', *BOWL)
    time.sleep(.8)  # Let the bowl finish zooming in.
    check('04-mash', MASH, 16000, timeout=15)
    finger('DOWN', *CENTER)
    try:
        finger('MOVE', 380, 680)
        time.sleep(36)
    finally:
        finger('UP', 380, 680)
    check('05-mashed', MASH, 41000)
    adb('shell', 'input', 'tap', *JAR)
    initial = stream('06-flat-start', False)
    assert initial < 1800, f'Flat start filled the jar ({initial} red pixels)'
    pose(UP)
    stream('07-upright', True)
    time.sleep(3)
    pose(FLAT)
    stream('08-flat', False)
    time.sleep(.9)  # Measure only once the last drop has landed and the surface is still.
    stopped = red(check('08-settled', STREAM, 0, 2500, timeout=0), FILL)
    time.sleep(2)
    later = stream('09-still-flat', False)
    print(f'Flat fill: {stopped} → {later} red pixels', flush=True)
    assert stopped > 3000 and abs(later - stopped) < 1200, 'Jar emptied or continued filling while flat'
    pose(UP)
    stream('10-resumed', True)

    # Re-enter with the phone already upright. No screen tap should be needed to start the flow.
    adb('shell', 'input', 'keyevent', 'BACK')
    check('11-back', MASH, 41000)
    adb('shell', 'input', 'tap', *JAR)
    stream('12-upright-start', True)
    pose(FLAT)
    stream('13-flat-again', False)
    assert held and dropped, f'Strawberry must follow the finger and land in the bowl ({held=}, {dropped=})'
    print('PASS  Android drag, mash, upright pour, flat stop and resume')


if __name__ == '__main__':
    try:
        run()
    except Exception:
        (out / 'failure.png').write_bytes(adb('exec-out', 'screencap', '-p'))
        (out / 'sensors.txt').write_bytes(adb('shell', 'dumpsys', 'sensorservice'))
        diagnostics('failure')
        (out / 'app.log').write_bytes(adb('logcat', '-d', '-v', 'time'))
        raise
