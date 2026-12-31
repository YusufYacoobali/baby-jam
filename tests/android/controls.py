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


def ready(image):
    # The gold arrow only appears once the whole batch is ready to pour.
    region = image.crop((290, 1010, 430, 1140))
    colors = region.getcolors(region.width * region.height)
    return sum(n for n, (r, g, b) in colors if r > 218 and 135 < g < 236 and b < 68) > 400


def labeled(image):
    # The close-up has a wide band of cream paper with dark lettering.
    # Neither the pouring stream nor a tiny jar on the shelf qualifies.
    region = image.crop((202, 625, 518, 735))
    colors = region.getcolors(region.width * region.height)
    paper = sum(n for n, (r, g, b) in colors if r > 243 and g > 233 and 202 < b < 245)
    ink = sum(n for n, (r, g, b) in colors if r < 92 and g < 72 and b < 87)
    return paper > 14000 and ink > 1700


def check(name, box, low, high=1000000, timeout=24, extra=None):
    deadline = time.monotonic() + timeout
    while True:
        image = capture()
        count = red(image, box)
        matched = low <= count <= high and (extra is None or extra(image))
        if matched or time.monotonic() >= deadline:
            break
        time.sleep(.25)
    image.save(out / f'{name}.png')
    print(f'{name}: {count} red pixels in {box}', flush=True)
    assert matched, f'{name}: expected {low}..{high} red pixels and scene check, found {count}'
    return image


def pose(values):
    result = adb('emu', 'sensor', 'set', 'acceleration', values)
    if b'KO' in result or b'ERROR' in result:
        raise RuntimeError(f'Cannot set acceleration {values}: {result!r}')
    print(adb('emu', 'sensor', 'get', 'acceleration').decode().strip(), flush=True)


def stream(name, running):
    time.sleep(1.2)  # Allow for the emulator's fused gravity and the last falling drop.
    limits = (6000, 32000) if running else (0, 2500)
    image = check(name, STREAM, *limits)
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
        check('02-carry', CARRY, 5000, extra=lambda im: red(im, SHELF) < 1500)
        finger('MOVE', 306, 844)
        finger('MOVE', *BOWL)
    finally:
        finger('UP', *BOWL)
    # A tap here would put the fruit back if SwiftShader is still drawing
    # the successful drag. Only proceed once the fruit has actually landed.
    time.sleep(.7)
    check('03-landed', LANDED, 6500, extra=lambda im: red(im, SHELF) < 1500 and red(im, CARRY) < 1500)
    (out / 'stand-gfxinfo.txt').write_bytes(
        adb('shell', 'dumpsys', 'gfxinfo', 'com.yacoobali.babyjam', 'framestats'))

    adb('shell', 'input', 'tap', *BOWL)
    time.sleep(.8)  # Let the bowl finish zooming in.
    check('04-mash', MASH, 16000)
    finger('DOWN', *CENTER)
    try:
        finger('MOVE', 380, 680)
        # The game limits how much time can count in any one frame.
        time.sleep(30)
        check('05-mashed', MASH, 41000, timeout=225, extra=ready)
    finally:
        finger('UP', 380, 680)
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
    check('11-back', MASH, 41000, extra=ready)
    adb('shell', 'input', 'tap', *JAR)
    stream('12-upright-start', True)
    pose(FLAT)
    stream('13-flat-again', False)
    pose(UP)
    time.sleep(14)
    check('14-finished-jar', (80, 275, 640, 852), 30000, timeout=120, extra=labeled)
    print('PASS  Android drag, mash, upright pour, flat stop, resume and finished jar')


if __name__ == '__main__':
    try:
        run()
    except Exception:
        (out / 'failure.png').write_bytes(adb('exec-out', 'screencap', '-p'))
        (out / 'sensors.txt').write_bytes(adb('shell', 'dumpsys', 'sensorservice'))
        diagnostics('failure')
        (out / 'app.log').write_bytes(adb('logcat', '-d', '-v', 'time'))
        raise
