"""Check Baby Jam audio, mute and save recovery in Chromium.

Run npm run bundle:web and then python scripts/smoke_audio.py.
Requires Python Playwright and Chromium. Each run uses two fresh profiles.
The test checks real media playback and document hide events, then simulates
a return from the background, unavailable storage and an unreadable save.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
from threading import Thread
from time import monotonic
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        try:
            super().do_GET()
        except (ConnectionResetError, BrokenPipeError):
            # A reload may cancel a media preload.
            pass


# Expo's audio elements are not attached to the DOM. Keep references to
# observe the native playheads and events while leaving playback intact.
PROBE = """
(() => {
  const key = 'baby-jam.v1'
  const p = window.audit = {sounds: [], events: [], writes: [], blocked: false, frames: []}
  const read = Storage.prototype.getItem
  const write = Storage.prototype.setItem
  p.raw = () => read.call(localStorage, key)
  p.seed = value => write.call(localStorage, key, value)
  Storage.prototype.getItem = function(k) {
    if (k === key && location.search === '?deny-read')
      throw new DOMException('Test read failure', 'SecurityError')
    return read.call(this, k)
  }
  Storage.prototype.setItem = function(k, data) {
    if (k === key) {
      p.writes.push({blocked: p.blocked, save: JSON.parse(data), plays: p.plays()})
      if (p.blocked) throw new DOMException('Test full storage', 'QuotaExceededError')
    }
    return write.call(this, k, data)
  }
  p.name = a => new URL(a.src).pathname.split('/').pop().split('.')[0]
  p.rooms = () => p.sounds.filter(a => p.name(a) === 'kitchen')
  p.plays = () => p.events.filter(e => e.kind === 'requested').length
  p.quiet = () => p.sounds.every(a => a.paused)
  window.Audio = new Proxy(Audio, { construct(target, args) {
    const a = Reflect.construct(target, args)
    const id = p.sounds.push(a)
    p.frames.push(document.timeline.currentTime)
    const record = kind => p.events.push({
      id, kind, name: p.name(a), active: navigator.userActivation.hasBeenActive,
      t: Math.round(performance.now()), position: a.currentTime
    })
    const play = a.play.bind(a)
    a.play = () => { record('requested'); return play() }
    for (const kind of ['playing', 'pause', 'ended', 'error'])
      a.addEventListener(kind, () => record(kind))
    return a
  }})
  // Playwright's headless tabs normally stay visible even after tab changes.
  p.visibility = hidden => {
    if (hidden) {
      Object.defineProperty(document, 'visibilityState', {value: 'hidden', configurable: true})
      Object.defineProperty(document, 'hidden', {value: true, configurable: true})
    } else {
      delete document.visibilityState
      delete document.hidden
    }
    document.dispatchEvent(new Event('visibilitychange', {bubbles: true}))
  }
  // The game prepares at most one effect each frame. Sample after a full bank.
  p.settle = async () => {
    for (let i = 0; i < 16; i++) await new Promise(requestAnimationFrame)
    return p.sounds.map(p.name)
  }
  p.summary = () => ({
    sounds: p.sounds.map(a => ({
      name: p.name(a), loop: a.loop, paused: a.paused, ready: a.readyState,
      volume: a.volume, end: a.duration, position: a.currentTime
    })),
    frames: p.frames, events: p.events, writes: p.writes
  })
})()
"""


def first_touch(page, drag):
    # Playwright evaluations can grant user activation. A passive CDP read
    # checks the untouched page before delivering real Chromium touch input.
    session = page.context.new_cdp_session(page)
    try:
        until = monotonic() + 60
        state = None
        while monotonic() < until:
            state = session.send('Runtime.evaluate', {
                'userGesture': False, 'returnByValue': True,
                'expression': """(() => {
                  const point = name => {
                    const target = document.querySelector('[aria-label="' + name + '"]')
                    if (!target) return null
                    const b = target.getBoundingClientRect()
                    return b.width && b.height && [b.x + b.width / 2, b.y + b.height / 2]
                  }
                  const fruit = point('Peach'), bowl = point('Empty bowl')
                  if (!fruit || !bowl || !point('My jams, 0 of 41')) return null
                  return {fruit, bowl, active: navigator.userActivation.hasBeenActive,
                          plays: audit.plays(), rooms: audit.rooms().length}
                })()""",
            })['result'].get('value')
            if state:
                break
            page.wait_for_timeout(100)
        assert state, 'The fruit stand did not finish loading'
        assert not (state['active'] or state['plays'] or state['rooms']), state
        if not drag:
            page.touchscreen.tap(*state['fruit'])
            return

        for step in range(9):
            x, y = (a + (b - a) * step / 8 for a, b in zip(state['fruit'], state['bowl']))
            session.send('Input.dispatchTouchEvent', {
                'type': 'touchMove' if step else 'touchStart',
                'touchPoints': [{'x': x, 'y': y, 'id': 1}],
            })
        # Give pre-release sounds time to fire before Chromium grants audio.
        page.wait_for_timeout(150)
        session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    finally:
        session.detach()


def exercise(page, origin, drag, inspect):
    sound = page.get_by_role('switch', name='Sound')
    warning = page.get_by_text('Can’t save on this device right now', exact=True)

    def button(label):
        return page.get_by_role('button', name=label, exact=True)

    def key(label):
        button(label).press('Enter')

    def enabled(state):
        expect(sound).to_have_attribute('aria-checked', str(state).lower())

    def shelf(count):
        expect(button(f'My jams, {count} of 41')).to_be_visible(timeout=60000)

    def raw():
        return page.evaluate('audit.raw()')

    def quiet():
        assert page.evaluate('audit.quiet()'), page.evaluate('audit.summary().sounds')

    def plays():
        return page.evaluate('audit.plays()')

    def room():
        page.wait_for_function('audit.rooms().some(a => !a.paused && a.currentTime > 0.05)')
        assert page.evaluate('''() => {
          const [loop, extra] = audit.rooms()
          return !extra && loop.loop && !loop.muted && loop.volume > 0
        }''')

    def background():
        page.evaluate('audit.visibility(true)')
        quiet()

    def pour_peach(check_effects=False):
        key('Start mashing')
        button('Squish the fruit').focus()
        if check_effects:
            names = page.evaluate('audit.settle()')
            assert len(names) == 16 and {'pour', 'jar', 'lid', 'slurp', 'reward', 'shelf'} <= set(names), names
            inspect('mashing')
        page.keyboard.press('Space')
        page.keyboard.press('Space')
        # A still press kneads the bowl without clearing the final chunky pieces.
        target = button('Pop jam pieces')
        expect(target).to_be_visible()
        box = target.bounding_box()
        page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        page.mouse.down()
        try:
            expect(button('Pour jam')).to_be_visible(timeout=65000)
        finally:
            page.mouse.up()
        key('Pour jam')
        key('Resume pouring')

    page.goto(origin)
    first_touch(page, drag)
    shelf(0)
    enabled(True)
    expect(button('Peach')).to_have_attribute('aria-pressed', 'true')
    room()
    page.wait_for_function("audit.events.some(e => e.name === 'pick' && e.kind === 'playing')")
    assert page.evaluate("audit.events.every(e => e.kind !== 'requested' || e.active)")
    kind = 'drag' if drag else 'tap'
    inspect('first-' + kind)
    print(f'PASS  First {kind} unlocks a fruit cue and exactly one room loop')

    if drag:
        # Check a real browser hide while sound is playing. Register last so
        # the app's own visibilitychange handler runs before this observer.
        page.evaluate('''document.addEventListener('visibilitychange', () => {
          sessionStorage.setItem('lastHide', document.visibilityState + '/' + audit.quiet())
        })''')
        page.reload()
        shelf(0)
        assert page.evaluate("sessionStorage.getItem('lastHide')") == 'hidden/true'
        names = page.evaluate('audit.settle()')
        assert sorted(names) == ['boing', 'lift', 'pick', 'pop'] and not plays(), names
        assert page.evaluate('new Set(audit.frames).size === 4'), 'Multiple players opened in one frame'
        inspect('cold-reload')
        print('PASS  Browser hide stops all media. The fresh stand loads four cues on separate frames')
        return

    names = page.evaluate('audit.settle()')
    assert len(names) == 10 and {'kitchen', 'burst', 'crunch', 'squish'} <= set(names), names
    inspect('ready-to-mash')
    pour_peach(check_effects=True)
    print('PASS  Choosing a fruit prepares mixing sounds, then opening the bowl loads the rest')
    page.wait_for_function("audit.events.some(e => e.name === 'pour' && e.kind === 'playing')")
    sound.press('Enter')
    enabled(False)
    quiet()
    before = plays()
    key('Taste jam')
    key('Feed Toast Peach Puff')
    shelf(1)
    saved = json.loads(raw())
    assert saved['sound'] is False and saved['jars'] == {'2': 1}, saved
    assert page.evaluate('audit.writes.find(w => !w.save.sound).plays') == before
    key('Mix Peach Puff again')
    for name in ['Peach', 'Grape', 'Lemon', 'Blueberry', 'Strawberry']:
        key(name)
    quiet()
    assert plays() == before
    inspect('muted')
    print('PASS  Mute stops the pour and all voices, including rapid fruit taps')

    page.reload()
    shelf(1)
    enabled(False)
    button('Strawberry').tap()
    button('Strawberry').tap()
    quiet()
    assert not plays() and not page.evaluate('audit.settle()'), 'Muted reload opened a player'
    inspect('muted-reload')
    sound.tap()
    enabled(True)
    room()
    assert json.loads(raw())['sound'] is True
    inspect('restored')
    print('PASS  Muted reload opens zero players and unmute starts one room')

    key('Baby Jam')
    background()
    before = plays()
    page.evaluate("""document.querySelector('[aria-label="Baby Jam"]').click()""")
    quiet()
    page.evaluate('audit.visibility(false)')
    quiet()
    assert plays() == before
    button('Peach').tap()
    room()
    assert page.evaluate("audit.events.filter(e => e.name === 'kitchen' && e.kind === 'requested').length === 2")
    # A browser can also interrupt playback independently of app state.
    page.evaluate('audit.rooms()[0].pause()')
    key('Baby Jam')
    room()
    inspect('foreground')
    print('PASS  Foreground and playback interruptions recover on the next touch')

    original = raw()
    page.evaluate('audit.blocked = true')
    sound.tap()
    enabled(False)
    expect(warning).to_be_visible()
    expect(warning).to_have_attribute('aria-live', 'polite')
    inspect('write-error')
    pour_peach()
    key('Taste jam')
    key('Feed Toast Peach Puff')
    shelf(1)
    assert raw() == original
    assert page.evaluate('audit.writes.at(-1).save.jars[2] === 2')
    page.evaluate('audit.blocked = false')
    background()
    page.evaluate('audit.visibility(false)')
    expect(warning).to_be_hidden()
    quiet()
    saved = json.loads(raw())
    assert saved['jars'] == {'2': 2} and saved['sound'] is False, saved
    inspect('recovered')
    print('PASS  Failed writes preserve old data. Foreground saves the latest jar and mute')

    original = raw()
    page.goto(origin + '?deny-read')
    shelf(0)
    expect(warning).to_be_visible()
    sound.tap()
    enabled(False)
    assert raw() == original and not page.evaluate('audit.writes.length')
    inspect('read-error')
    page.goto(origin)
    shelf(1)
    enabled(False)
    expect(warning).to_be_hidden()
    key('My jams, 1 of 41')
    expect(button('Taste Peach Puff, chunky, 2 jars')).to_be_visible()
    inspect('reloaded')
    print('PASS  Denied reads leave the existing collection untouched')

    key('Taste Peach Puff, chunky, 2 jars')
    key('Feed Toast Peach Puff')
    assert not page.evaluate('audit.settle()') and raw() == original
    sound.tap()
    room()
    key('My jams, 1 of 41')
    key('Taste Peach Puff, chunky, 2 jars')
    key('Feed Toast Peach Puff')
    page.wait_for_function("audit.events.some(e => e.name === 'crunch' && e.kind === 'playing')")
    room()
    assert json.loads(raw())['jars'] == {'2': 2}
    inspect('replayed')
    print('PASS  Replay respects the sound switch and keeps the jar count')

    broken = '{"jars":'
    page.evaluate('value => audit.seed(value)', broken)
    page.reload()
    shelf(0)
    expect(warning).to_be_visible()
    sound.tap()
    button('Peach').tap()
    pour_peach()
    key('Taste jam')
    key('Feed Toast Peach Puff')
    shelf(1)
    assert raw() == broken and not page.evaluate('audit.writes.length')
    inspect('malformed')
    print('PASS  Malformed storage stays intact while a temporary jar remains playable')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build', type=Path, default=Path('web-build'), help='Expo web export directory')
    parser.add_argument('--snapshots', type=Path, help='Write PNGs and a JSON event log here')
    args = parser.parse_args()
    build = args.build.resolve()
    assets = {p.relative_to(build).as_posix() for p in build.rglob('*.wav')}
    if not (build / 'index.html').is_file() or not any('kitchen.' in p for p in assets):
        parser.error('Run npm run bundle:web first or point --build at a current export')
    if args.snapshots:
        args.snapshots.mkdir(parents=True, exist_ok=True)

    errors, paths, report = [], [], {}
    expect.set_options(timeout=30000)
    handler = partial(Handler, directory=build)
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}/'
        browser = p.chromium.launch(executable_path=shutil.which('chromium'), args=[
            '--enable-unsafe-swiftshader', '--autoplay-policy=document-user-activation-required',
        ])
        try:
            def local(route):
                url = route.request.url
                path = unquote(urlsplit(url).path).lstrip('/') or 'index.html'
                file = (build / path).resolve()
                if not url.startswith(origin) or not file.is_relative_to(build) or not file.is_file():
                    errors.append(url[:140])
                    return route.abort()
                paths.append(path)
                return route.continue_()

            def inspect(page, label):
                state = page.evaluate('audit.summary()')
                assert not any(e['kind'] == 'error' for e in state['events']), state
                report[label] = state
                if args.snapshots:
                    page.screenshot(path=args.snapshots / (label + '.png'))

            for drag in (True, False):
                page = browser.new_page(
                    viewport={'width': 375, 'height': 740}, is_mobile=True, has_touch=True,
                    reduced_motion='reduce', service_workers='block',
                )
                page.set_default_navigation_timeout(60000)
                page.add_init_script(PROBE)
                page.on('pageerror', lambda err: errors.append(str(err)))
                page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
                page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
                page.on('requestfailed', lambda r: errors.append(r.failure) if r.failure != 'net::ERR_ABORTED' else None)
                page.route('**/*', local)
                exercise(page, origin, drag, partial(inspect, page))
                page.close()
            assert not errors, errors
            wavs = {path for path in paths if path.endswith('.wav')}
            names = {Path(path).name.split('.')[0] for path in wavs}
            assert wavs <= assets and {'pick', 'pour', 'kitchen'} <= names, wavs
            assert paths.count('index.html') > 2
            print(f'PASS  Only packaged files requested. Found {len(wavs)} local WAV assets')
        finally:
            if args.snapshots:
                audit = {'steps': report, 'errors': errors, 'requests': paths}
                (args.snapshots / 'audit.json').write_text(json.dumps(audit, indent=2))
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
