"""Exercise a real touch playthrough of an Expo web build in mobile Chromium.

Run after npm run bundle:web. The clock controls animation time so a slow CI
host cannot turn a brief tap into a long press. No game state is injected.
"""
import argparse
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import math
from pathlib import Path
import shutil
from threading import Thread
from time import monotonic

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def play(page, origin, snapshots, tilt=False):
    session = page.context.new_cdp_session(page)
    if tilt:
        session.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 59, 'bottom': 34}})
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    # Observe the sounds produced by contacts, leaving actual audio playback intact.
    page.add_init_script("""
        window.cues = []
        const play = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
            const name = new URL(this.src).pathname.split('/').pop().split('.')[0]
            cues.push(name)
            if (name === 'pour') window.pourAudio = this
            return play.apply(this, arguments)
        }
    """)
    start = datetime(2026, 1, 1, tzinfo=timezone.utc)
    page.clock.install(time=start)
    page.clock.pause_at(start + timedelta(seconds=1))
    page.goto(origin, timeout=60000)
    advance = page.clock.run_for

    def see(label):
        end = monotonic() + 25
        while monotonic() < end:
            control = page.get_by_label(label, exact=True)
            if control.count() and control.is_visible():
                return control.bounding_box()
            assert not errors, errors
            advance(48)
            page.wait_for_timeout(25)
        raise AssertionError(f'Missing {label}: {page.locator("body").aria_snapshot()}')

    def point(label, x=0.5, y=0.5):
        b = see(label)
        return b['x'] + b['width'] * x, b['y'] + b['height'] * y

    def touch(kind, *points):
        session.send('Input.dispatchTouchEvent', {
            'type': 'touch' + kind,
            'touchPoints': [dict(x=x, y=y, id=i + 1) for i, (x, y) in enumerate(points)]
        })

    def press(p, duration=80):
        touch('Start', p)
        advance(duration)
        touch('End')
        advance(96)

    def drag(a, b, lift=True):
        touch('Start', a)
        for n in range(1, 13):
            advance(24)
            touch('Move', tuple(x + (y - x) * n / 12 for x, y in zip(a, b)))
        if lift:
            touch('End')
            advance(400)

    def photo(name):
        if snapshots:
            page.screenshot(path=snapshots / (name + '.png'))

    def collection():
        return page.evaluate("JSON.parse(localStorage.getItem('baby-jam.v1'))?.jars ?? {}")

    def count(name):
        return page.evaluate('name => cues.filter(c => c === name).length', name)

    def check_fruit(fruit_id, point):
        # Check the illustration independently of the fixed shelf button.
        # Chromium can deliver the last coalesced MOVE a few frames later.
        fruit = page.get_by_test_id(f'stand-fruit-{fruit_id}')
        for _ in range(5):
            advance(32)
            box = fruit.bounding_box()
            dx = box['x'] + box['width'] / 2 - point[0]
            dy = box['y'] + box['height'] / 2 - point[1]
            if abs(dx) < box['width'] / 4 and abs(dy) < box['height'] / 2:
                return
        raise AssertionError(f'Fruit {fruit_id} at {box} did not reach {point}')

    see('Empty bowl')
    advance(640)
    berry, miss, bowl = point('Strawberry'), point('Blueberry'), point('Empty bowl')
    drag(berry, miss, lift=False)
    check_fruit(0, miss)
    touch('End')
    advance(640)
    check_fruit(0, berry)
    assert page.get_by_label('Empty bowl', exact=True).count(), 'A missed drop must not select a fruit'
    drag(berry, bowl, lift=False)
    check_fruit(0, bowl)
    assert page.get_by_label('Empty bowl', exact=True).count(), 'Wait for release before picking'
    photo('00-carry')
    touch('Cancel')
    advance(640)
    check_fruit(0, berry)
    assert page.get_by_label('Empty bowl', exact=True).count(), 'A canceled drag cannot add a fruit'
    print('PASS  Fruit follows the finger and springs home after a miss or cancellation')
    press(berry)
    see('Start mashing')
    advance(480)
    press(berry)
    see('Empty bowl')
    advance(480)
    check_fruit(0, berry)
    print('PASS  A stationary tap selects once, and tapping the empty slot returns the fruit')
    # A fast swipe can reach the rim in a single motion event.
    touch('Start', berry)
    advance(24)
    touch('Move', bowl)
    touch('End')
    advance(400)
    drop = point('Start mashing', .7, .4)
    drag(point('Lemon'), drop, lift=False)
    check_fruit(4, drop)
    assert page.get_by_label('Lemon', exact=True).get_attribute('aria-pressed') != 'true'
    photo('00-second-fruit')
    # One finger holds the lemon while another tries to squash the strawberry.
    touch('Start', drop, point('Start mashing', .28, .45))
    advance(480)
    assert page.get_by_label('Start mashing', exact=True).count() == 1
    assert not page.get_by_label('Squish the fruit', exact=True).count()
    touch('End')
    advance(520)
    for fruit in ['Strawberry', 'Lemon']:
        assert page.get_by_label(fruit, exact=True).get_attribute('aria-pressed') == 'true'
    photo('01-bowl')
    print('PASS  A quick swipe and a two-finger drag fill the bowl without starting a mash')

    press(point('Start mashing', .345, .36), 520)
    b = see('Squish the fruit')
    assert count('burst') == 1 and count('splat') == 0
    assert not page.get_by_label('Pour jam', exact=True).count()
    photo('02-squish')

    def mash(x, y):
        return b['x'] + b['width'] * x / 640, b['y'] + b['height'] * y / 640

    drag(mash(380, 245), mash(523, 286))
    see('Pop jam pieces')
    assert count('splat') == 1
    print('PASS  The first hold survives the zoom, and rubbing the lemon starts mashing')

    def step(n, ms=250):
        for _ in range(n):
            page.clock.fast_forward(ms)

    def device_pose(beta, gamma, samples):
        for _ in range(samples):
            page.evaluate("""([beta, gamma]) => window.dispatchEvent(
                new DeviceOrientationEvent('deviceorientation', {beta, gamma, alpha: 0}))""", [beta, gamma])
            page.clock.fast_forward(50)

    # Waiting on an untouched bowl cannot make jam. Simulate a continuous
    # hold in foreground-size steps, keeping most frames for real gestures.
    step(12)
    touch('Start', mash(320, 320))
    step(60)
    photo('03-middle')
    step(52)
    assert not page.get_by_label('Pour jam', exact=True).count()
    step(12)
    touch('End')
    advance(200)
    see('Pour jam')
    photo('04-chunky')
    print('PASS  Only active mashing counts, with a chunky choice after 30 seconds')

    # Sweep through the pieces until the silky bubble target appears.
    touch('Start', mash(455, 320))
    for i in range(1, 97):
        angle = i * math.pi / 12
        touch('Move', mash(320 + 135 * math.cos(angle), 320 + 135 * math.sin(angle)))
        advance(22)
        if i % 24 == 0 and page.get_by_label('Pop bubbles', exact=True).count():
            break
    touch('End')
    advance(420)
    see('Pop bubbles')
    photo('05-silky')
    press(point('Pour jam'))
    see('Resume pouring')
    if tilt:
        surface = page.locator('canvas:visible').first

        def stream_x():
            # The band between bowl and jar is transparent except for the falling jam.
            return surface.evaluate("""c => {
                const row = c.getContext('2d').getImageData(0, c.height * .45, c.width, 1).data
                let total = 0, n = 0
                for (let x = 0; x < c.width; x++) {
                    if (row[4 * x + 3] > 127) { total += x; n++ }
                }
                return n ? total / n / c.width : null
            }""")

        def pink_fill():
            # Measure Pink Lemonade in a vertical slice of the glass after the tail lands.
            return surface.evaluate("""c => {
                const col = c.getContext('2d').getImageData(c.width / 2, c.height * .7, 1, c.height * .3).data
                let pink = 0
                for (let i = 0; i < col.length; i += 4) if (col[i] > col[i + 1] + 80) pink++
                return pink
            }""")

        device_pose(0, 0, 18)
        photo('05-tilt')
        assert count('pour') == 0, 'A flat phone must not start pouring'
        assert page.get_by_text('Lay flat to pause', exact=True).count()
        assert see('Back to bowl')['y'] >= 59
        assert surface.evaluate("""canvas => {
            const {y, height} = canvas.getBoundingClientRect()
            return y === 0 && height >= innerHeight - 35 && canvas.getContext('2d')
              .getImageData(canvas.width >> 1, 0, 1, 1).data[3] === 255
        }"""), 'The bowl must reach the top of the display'
        device_pose(90, 0, 20)
        see('Pause pouring')
        assert count('pour') == 1 and stream_x() is not None, 'Vertical must pour, even without side tilt'
        photo('06-upright')
        device_pose(38, -36, 22)
        see('Pause pouring')
        left = stream_x()
        assert left is not None and left < .46, 'Left tilt should move the stream left'
        photo('06-left')
        device_pose(38, 36, 22)
        see('Pause pouring')
        right = stream_x()
        assert right is not None and right > .54, 'Right tilt should move the stream right'
        photo('06-right')
        assert count('pour') == 1, 'Switching sides should not restart the sound'
        # Keep the sensor live so a disconnected sensor cannot masquerade
        # as a correct stop. Check the sound and actual liquid in the glass.
        device_pose(0, 0, 10)
        assert page.get_by_label('Resume pouring', exact=True).count(), 'Lay flat to stop'
        assert page.evaluate('window.pourAudio.paused'), 'Laying flat should stop the loop'
        device_pose(0, 0, 14)
        assert stream_x() is None, 'The trailing end of the stream should have landed'
        photo('06-flat')
        settled = pink_fill()
        device_pose(3, -2, 24)
        assert settled > 0 and pink_fill() == settled, 'The fill must stay still while flat'
        device_pose(88, 0, 20)
        see('Pause pouring')
        assert stream_x() is not None and count('pour') == 2
        photo('06-resumed')
        print('PASS  Vertical pours, sideways steers, flat stops jam and sound, lifting resumes once')
    else:
        advance(590)
        photo('05-tap')
        assert count('pour') == 0, 'Pouring must wait for a tilt or touch'
        press(point('Resume pouring', .5, .72))
        step(20)
    stream = point('Pause pouring', .46, .18)
    touch('Start', stream)
    touch('Move', (stream[0] + 70, stream[1] + 62))
    advance(400)
    photo('06-sway')
    touch('End')
    advance(800)
    see('Resume pouring')
    step(8, 3000)
    assert not collection(), 'Lifting after a hold should pause the pour'
    photo('07-snap')
    press(point('Resume pouring', .5, .72))
    step(28)
    see('Pause pouring')
    photo('08-pour')
    step(24)
    assert not collection(), 'The jar must stay open until 20 seconds of flow'
    for _ in range(30):
        if page.get_by_label('Taste jam', exact=True).count():
            break
        step(1, 120)
    announcement = 'Pink Lemonade. New jam!'
    see(announcement)
    calm = page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    assert count('reward') == 0
    advance(600)
    assert count('reward') == (0 if calm else 1)
    # Inspect the actual image during the impact, before decorating or flight.
    jar_button = page.get_by_label('Write on jar', exact=True)
    assert jar_button.is_visible()
    assert jar_button.get_by_text('Pink Lemonade', exact=True).is_visible()
    assert jar_button.locator('img').evaluate_all("""images => images.some(img =>
        img.complete && img.naturalWidth && img.getBoundingClientRect().width > innerWidth * .5
    )"""), 'The finished jar must be prominent during the celebration'
    assert not page.locator('img[src*="/congrats."]').count(), 'The old sticker covers the jar'
    burst = page.locator('canvas:visible').evaluate_all("""layers => layers.some(c =>
        c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0)
    )""")
    assert burst == (not calm), 'Only full motion should draw the celebration burst'
    photo('09-jar')
    print('PASS  The finished jar stays visible and the burst respects reduced motion')
    assert collection() == {'04': 1}, 'The jar should already be saved'
    discovery = 'Pink Lemonade added to My jams. 1 of 41.'
    spot = page.get_by_test_id('pantry-slot-9')  # fixed row four, left column
    # Follow the moving shelf on the full-motion tilt path. With reduced
    # motion or touch only, decorate early and check the reveal on leaving.
    follow_flight = tilt and not calm
    if follow_flight:
        see(discovery)
        assert not page.get_by_label(announcement, exact=True).count()
        step(3, 100)
        moving = spot.bounding_box()
        step(5, 100)
        landed = spot.bounding_box()
        assert landed['y'] + landed['height'] < moving['y'], 'The shelf should move to spot 10'
        assert count('shelf') == 0
        photo('09-flight')
        step(6, 100)
        assert count('shelf') == 1
        photo('09-fill')
        step(7, 100)
        jar = page.get_by_test_id('discovery-target').bounding_box()
        assert abs(jar['x'] + jar['width'] / 2 - landed['x'] - landed['width'] / 2) < 2
        assert abs(jar['y'] - landed['y']) < 2
        photo('09-won')
        step(9, 100)
        assert not page.get_by_label(discovery, exact=True).count()
        assert collection() == {'04': 1}
    press(point('Rainbow sticker'))
    assert not page.get_by_label(announcement, exact=True).count()
    assert page.locator('canvas').count() == 0
    photo('09-label')
    press(point('Name your jam'))
    see('Jar name')
    page.get_by_label('Jar name', exact=True).fill('Berry Sky')
    press(point('Done naming'))
    advance(500)
    assert jar_button.get_by_text('Berry Sky', exact=True).is_visible()
    assert not jar_button.get_by_text('Pink Lemonade', exact=True).count()
    photo('10-rainbow')
    press(point('Taste jam'))
    if not follow_flight:
        see(discovery)
        step(5, 100)
        photo('10-custom-flight')
        assert count('shelf') == 0
        step(10, 100)
        photo('10-custom-arrival')
        step(15, 100)
    assert count('shelf') == (0 if calm else 1)
    assert not page.get_by_label(discovery, exact=True).count()
    print('PASS  First discovery lands once and respects motion preferences')
    advance(1000)
    stage = see('Feed Toast Pink Lemonade')
    assert collection() == {'04': 1} and count('lid') == 1
    assert page.evaluate("JSON.parse(localStorage.getItem('baby-jam.v1')).textures['04']") == 'silky'
    assert page.evaluate("JSON.parse(localStorage.getItem('baby-jam.v1')).labels['04']") == {'name': 'Berry Sky', 'sticker': 3}
    print('PASS  Swirl, slow pour, pause, resume and add a label to one silky jar')

    scale = min(stage['width'] / 360, stage['height'] / 440)

    def taste(x, y):
        return (stage['x'] + stage['width'] / 2 + (x - 180) * scale,
                stage['y'] + stage['height'] / 2 + (y - 220) * scale)

    photo('11-toast')
    drag(taste(270, 385), taste(265, 238))
    advance(1900)
    assert count('slurp') == 1 and count('crunch') == 0
    photo('12-bite')
    brushes = count('pick')
    drag(taste(132, 123), taste(249, 218), lift=False)
    advance(150)
    photo('13-paint')
    touch('End')
    advance(300)
    assert count('pick') > brushes
    press(point('Tidy up'))
    advance(460)
    photo('14-sticky')
    pops = count('pop')
    touch('Start', taste(137, 197))
    advance(136)
    photo('15-tidy')
    touch('End')
    advance(120)
    assert count('pop') > pops
    press(taste(235, 190))
    press(taste(192, 230))
    advance(800)
    press(point('Bounce'))
    advance(700)
    boings = count('boing')
    press(taste(188, 201))
    assert count('boing') == boings + 1
    photo('16-bounce')
    press(point('My jams, 1 of 41'))
    advance(420)
    see('Taste Berry Sky, Pink Lemonade, silky, 1 jar')
    assert spot.get_by_label('Taste Berry Sky, Pink Lemonade, silky, 1 jar', exact=True).count() == 1
    assert page.get_by_label('Mystery jar 1 of 41', exact=True).count() == 1
    assert page.get_by_label('Mystery jar 10 of 41', exact=True).count() == 0
    if follow_flight:
        # On reopening, the recorded scroll position should match the reveal.
        reopened = spot.bounding_box()
        assert abs(landed['y'] - reopened['y']) < 3
    assert page.locator('[aria-label^="Mystery jar "]').count() == 40
    photo('17-shelf')
    press(point('Back to Toast'))
    advance(540)
    see('Feed Toast Pink Lemonade')
    # Returning to an active toy should not trigger another bite.
    press(taste(188, 201))
    advance(460)
    assert count('boing') == boings + 2 and count('slurp') == 1
    press(point('Edit jar label'))
    advance(450)
    assert not page.get_by_label(announcement, exact=True).count()
    assert count('reward') == (0 if calm else 1)
    press(point('Bunny sticker'))
    press(point('Taste jam'))
    advance(500)
    assert not page.get_by_label(discovery, exact=True).count()
    assert count('shelf') == (0 if calm else 1)
    assert collection() == {'04': 1}
    assert page.evaluate("JSON.parse(localStorage.getItem('baby-jam.v1')).labels['04'].sticker") == 4
    press(point('Mix Pink Lemonade again'))
    advance(420)
    see('Mash these fruits. Try grape.')
    assert not errors, errors
    print('PASS  Spoon drag, jam painting, wiping, bouncing, pantry round trip, editing and remix')


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--build', type=Path, default=Path('web-build'))
    cli.add_argument('--snapshots', type=Path)
    cli.add_argument('--compact', action='store_true', help='Use 320 × 548 with reduced motion')
    cli.add_argument('--tilt', action='store_true', help='Simulate motion input and a camera inset')
    args = cli.parse_args()
    if args.snapshots:
        args.snapshots.mkdir(parents=True, exist_ok=True)
    assert (args.build / 'index.html').is_file(), 'Run npm run bundle:web first'
    handler = partial(Handler, directory=args.build.resolve())
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path=shutil.which('chromium'), args=['--disable-webgl'])
        try:
            page = browser.new_page(
                viewport=dict(width=320, height=548) if args.compact else dict(width=390, height=844),
                is_mobile=True, has_touch=True,
                reduced_motion='reduce' if args.compact else 'no-preference',
            )
            play(page, f'http://127.0.0.1:{server.server_port}', args.snapshots, args.tilt)
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
