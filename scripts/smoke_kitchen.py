"""Smoke-test a Baby Jam Expo web export through its player controls.

Run from the project root after npm run bundle:web. Requires Python's Playwright
package with Chromium and the project's Node runtime. Pass --full to unlock
and replay the entire collection. The browser starts with an empty profile.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from itertools import combinations
import json
from pathlib import Path
import shutil
import subprocess
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def play(page, full, snapshots):
    expect.set_options(timeout=30000)
    source = """import { fruits, recipes } from './prototype/recipes.js'
                console.log(JSON.stringify({ fruits, recipes }))"""
    data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', source]))
    fruit = [item['name'] for item in data['fruits']]
    names = {item['key']: item['name'] for item in data['recipes']}
    slots = {item['key']: page.get_by_test_id(f"pantry-slot-{item['index']}") for item in data['recipes']}
    expected = {''.join(ids) for n in (1, 2, 3) for ids in combinations('012345', n)}
    assert set(names) == expected and len(set(names.values())) == 41
    jars, textures, recent = {}, {}, []

    def control(label):
        return page.get_by_label(label, exact=True)

    def press(label):
        control(label).press('Enter')

    def photograph(name):
        if snapshots:
            page.wait_for_timeout(220)
            page.screenshot(path=snapshots / (name + '.png'))

    def verify():
        expect(control(f'My jams, {len(jars)} of 41')).to_be_visible(timeout=45000)
        save = page.evaluate("JSON.parse(localStorage.getItem('baby-jam.v1'))")
        assert save['jars'] == jars and save['textures'] == textures and save['recent'] == recent, save

    expect(control('My jams, 0 of 41')).to_be_visible(timeout=45000)
    control('My jams, 0 of 41').click()
    expect(page.locator('[aria-label^="Mystery jar "]')).to_have_count(41)
    expect(control('Show a recipe clue')).to_be_visible()
    photograph('empty')
    press('Show a recipe clue')
    expect(control('Show a recipe clue. Try strawberry and lemon.')).to_be_visible()
    order = ['04', '04', '034']
    if full:
        order.extend(key for key in names if key not in ('04', '034'))

    for batch, key in enumerate(order, 1):
        name = names[key]
        if batch in (2, 3):
            press('Mix Pink Lemonade again')
            expect(control('Mash these fruits. Try grape.')).to_be_visible()
            if batch == 3:
                press('Grape')
                expect(control('Mash these fruits. All the fruits are in the bowl.')).to_be_visible()
        else:
            ids = [fruit[int(i)] for i in reversed(key)]
            if control('Pick ' + ids[0]).count():
                press('Pick ' + ids.pop(0))
            for item in ids:
                press(item)

        press('Start mashing')
        control('Squish the fruit').focus()
        # Each fruit takes three taps. The first press came from the stand.
        for _ in range(3 * len(key) - 1):
            page.keyboard.press('Space')
        # A still press kneads the bowl without clearing the final chunky pieces.
        target = control('Pop jam pieces')
        expect(target).to_be_visible()
        box = target.bounding_box()
        page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        page.mouse.down()
        try:
            expect(control('Pour jam')).to_be_visible(timeout=65000)
        finally:
            page.mouse.up()
        if batch == 2:
            control('Pop jam pieces').focus()
            for _ in range(32):
                if control('Pop bubbles').count():
                    break
                page.keyboard.press('Enter')
            expect(control('Pop bubbles')).to_be_visible()
        press('Pour jam')
        press('Resume pouring')
        expect(control('Taste jam')).to_be_visible(timeout=45000)
        expect(control('Write on jar').get_by_text(name, exact=True)).to_be_visible()
        press('Taste jam')
        if key not in jars and len(jars) == len(expected) - 1:
            crown = page.get_by_test_id('coronation')
            expect(crown).to_have_accessible_name('All 41 jams discovered! Toast earned the crown.')
            expect(crown).to_be_visible()
            if snapshots:
                expect(page.get_by_test_id('jam-champ')).to_have_css('opacity', '1')
                photograph('jam-champ')
            expect(crown).to_have_count(0)
        expect(control('Mix ' + name + ' again').get_by_text(name, exact=True)).to_be_visible()
        press('Feed Toast ' + name)
        jars[key] = jars.get(key, 0) + 1
        textures[key] = 'silky' if batch == 2 else 'chunky'
        recent = [key] + [k for k in recent if k != key]
        verify()
        print(f'{batch:02}  {name}  {textures[key]}', flush=True)

        if batch in (1, 2, 21, 42):
            control(f'My jams, {len(jars)} of 41').click()
            expect(page.locator('[aria-label^="Mystery jar "]')).to_have_count(41 - len(jars))
            for index, (k, slot) in enumerate(slots.items(), 1):
                count = jars.get(k, 0)
                label = (f'Taste {names[k]}, {textures[k]}, {count} ' + ('jar' if count == 1 else 'jars')
                         if count else f'Mystery jar {index} of 41')
                expect(slot.get_by_label(label, exact=True)).to_be_attached()
            pink = 'chunky, 1 jar' if batch == 1 else 'silky, 2 jars'
            photograph(f'shelf-{batch:02}')
            target = control('Taste Pink Lemonade, ' + pink)
            if batch > 2:
                target.scroll_into_view_if_needed()
                photograph(f'spot-10-{batch:02}')
            target.click()
            press('Feed Toast Pink Lemonade')
            verify()

        if batch == len(order):
            page.reload(timeout=60000)
            verify()
            expect(control('Empty bowl')).to_be_visible()

    if full:
        assert set(jars) == expected
        crown = control('Shuffle Toast’s face')
        photograph('crown')
        crown.focus()
        before = crown.screenshot()
        crown.press('Enter')
        page.wait_for_timeout(300)
        assert before != crown.screenshot(), 'Crown did not change the face'
        verify()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--build', type=Path, default=Path('web-build'))
    cli.add_argument('--full', action='store_true')
    cli.add_argument('--snapshots', type=Path)
    args = cli.parse_args()
    if args.snapshots:
        args.snapshots.mkdir(parents=True, exist_ok=True)
    assert (args.build / 'index.html').is_file(), 'Run npm run bundle:web first'
    handler = partial(Handler, directory=args.build.resolve())
    errors = []
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path=shutil.which('chromium'), args=['--enable-unsafe-swiftshader'])
        try:
            page = browser.new_page(viewport={'width': 375, 'height': 740}, reduced_motion='reduce')
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
            page.goto(f'http://127.0.0.1:{server.server_port}', timeout=60000)
            play(page, args.full, args.snapshots)
            assert not errors, errors
            print('Kitchen smoke test passed')
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
