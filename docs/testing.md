# Testing Baby Jam

## Automated checks

Use Node 24 and run from the project root. `npm run check` covers the reducer, save recovery, gestures, pour timing, fruit simulation, touch geometry and Toast's features. `npm run bundle` includes Hermes compilation for iOS and Android.

```sh
npm ci
npm run check
npm run bundle -- --max-workers 2
```

The optional interaction checks require Python 3.10+ and Playwright 1.45+ with Chromium. Run in a virtual environment. They launch a local server on an ephemeral loopback port and use fresh browser profiles.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
npm run bundle:web
python3 scripts/smoke_touch.py
python3 scripts/smoke_touch.py --tilt
python3 scripts/smoke_touch.py --compact
python3 scripts/smoke_kitchen.py --full
python3 scripts/smoke_audio.py
```

- **Touch** uses browser touch input and a controlled clock. It tracks the fruit under the finger before release, checks missed and cancelled drops, then tries a second finger while carrying a lemon over a strawberry. It also covers the first hold through the zoom, swirling, 30 seconds of active mashing, pausing a 20-second pour, the matching silhouette, labelling, all three Toast activities and remixing. `--compact` uses 320 × 548 and reduced motion.
- **Tilt** uses synthetic device orientation events in Chromium. It checks the top safe area, full flow when vertical and continuous steering to both sides. While flat, fresh sensor readings must leave the fill level unchanged, the ribbon gone and the pour audio paused. A fresh lift should resume the stream once. Physical sensor response still needs a phone.
- **Kitchen** uses the public controls, including keyboard activation. It makes chunky and silky Pink Lemonade, checks the grape hint, then makes Disco Punch. `--full` adds the remaining 39 flavours, checks every recipe’s position, reloads and shuffles the crown. It takes at least 36 minutes in real time.
- **Audio** observes browser media playback, tests mute, the room loop, backgrounding and interruptions, simulates failed storage reads and writes, and checks a replay leaves the jar count unchanged.

Pass `--snapshots <directory>` to save screenshots or `--build <directory>` for a different static export. Keep captures outside the source tree. A controlled clock tests timing logic and cannot measure phone frame rate.

## Native release checks

Run these from GitHub Actions on `main`. Relevant pushes also start them automatically. Both workflows keep their screenshots for three days.

- **iPhone fruit drag** uses XCTest on an iPhone 17 Pro simulator. It drags all six fruits at two speeds, checks tap-to-return and checks that a miss or a fourth fruit leaves the selection unchanged. The workflow creates its test target in the temporary Expo project. If a failed run includes an iPhone video, use **Inspect iPhone drag recording** with that run ID for a smaller copy.
- **Android fruit and pour** drives the release APK on a Pixel 5 emulator. It checks the fruit under the held pointer and in the bowl, waits for the gold arrow after mashing, then changes the emulated gravity direction. It checks that filling pauses while flat, resumes on a fresh lift and ends with a close-up of the strawberry jar and its paper label. Emulator frame times include software rendering and are unsuitable for measuring phone performance.

## Preview the controls in Expo Go

Run `npm run preview:controls` in a development checkout and scan the QR code. This preview uses an empty in-memory collection. Only the mash step is skipped. The release game still requires 30 seconds of active mashing.

1. Grab a fruit near its edge and drag slowly across both shelves. The face should stay visible above your finger. Pull back and let go outside the bowl to return it. Drop fruit at the rim and on the bowl's face. Try a fourth fruit, then tap an empty shelf spot to make room.
2. Hold the phone vertically and tap the bowl. The jam should start flowing without another movement. Rock through centre to steer it. Lower the screen until it lies parallel to the floor. The sound should stop, the tail of the jam should fall into the glass and the fill should stay still. Raise it again to resume.
3. Use the back arrow to return to your fruit. Put the phone flat on a table and tap the bowl. The jar should wait. Tap the glass to pour by hand, raise the phone and lay it flat again to stop. Lift and tap the glass to pause while upright.
4. Stop Metro and run `npm start` to play normally. Check the original collection is intact and tapping the bowl starts a mash.

## Preview the coronation in Expo Go

Run `npm run preview:crown` in a development checkout. Scan the QR code and watch the finished jar land, then fly to the shelf. The preview opens directly on the final discovery using an isolated, in-memory collection. Reload to test another path. Stop the preview and use `npm start` to return to the device’s usual collection.

1. Check that Pixie Punch lands at 41 before the crown lifts from the counter. Watch Toast look up, squash at contact and jump twice with the crown still seated. The Jam Champ ribbon must show 41 / 41. Feel for a firm hit at contact and a lighter finish.
2. Tap a sticker as the jar lands and save a name. Tap Taste. Check the decorated jar flies once, the crown lands, and the game continues to Toast with that same label.
3. Skip the shelf by tapping it. Tap the celebration or press Android Back to finish early. Try leaving the app during the flight and during the coronation. Check for late audio or vibration.
4. Repeat with the speaker muted and with system Reduce Motion enabled. Muting keeps haptics. Reduce Motion shows a still crowned Toast with one soft pulse in place of the five beats.
5. Reach Toast, tap the crown, edit the label and reopen My jams. Check the full count and that the coronation only appears once per completion. In a normal session the crown persists across relaunches.

## On each phone

Use an installed release build on an iPhone and an older Android phone. Note the model, OS, app commit, display size, motion and sound settings. Check the notch, camera cutout, home indicator and bottom gesture area. Repeat once with taps only and once with system Reduce Motion or Remove Animations enabled before launch.

| Check | Expected |
| --- | --- |
| First launch | The kitchen opens directly. All six fruit, bowl, spoon, Toast and shelf are visible. No microphone or photo permission is requested. |
| Pick and return | Drag slowly, reverse near a neighbour, drop at the rim, then tap the empty spot. A fourth fruit cannot replace another. Touching the bowl with a second finger during a drag doesn't start a mash. |
| First press | Hold a fruit through the zoom for about 0.4 seconds. It bursts with one soft haptic on supported phones. A quick lift leaves a smaller dent. |
| Swirl | Rub or tap each fruit. Wait briefly with hands off and check the golden ring pauses. Continue mashing for 30 seconds. Pour chunky jam or stir away the last pieces and pop bubbles. The last mash stroke can't start pouring. |
| Tilt | Check the bowl continues behind the camera cutout and the back and sound buttons stay clear. Open the pour both upright and flat. Upright pours at full speed, flat stops and a slant gives intermediate flow. Rock through centre to steer without restarting the sound. |
| Touch | Leave the phone flat. Tap the jar to pour, drag the stream sideways, then lift after a hold. Tap to resume. The lid clicks once after about 20 seconds of full flow. Try a manual pause while upright. The jar should wait for another tap or a return to flat followed by a fresh lift. |
| Finished jar | Make a new jam and repeat it. Feel a light pulse as the jar pops up and a firm hit as it lands. New discoveries add a lighter pulse after landing. Check that the glass sparkles and the shake settles within a second. The fruit and flavour name should stay clear as confetti falls. Start labelling or switch apps early to cancel any remaining pulses. Reduce Motion keeps the jar still, without shake or confetti. |
| Shelf reveal | Make Pink Lemonade (strawberry and lemon, spot 10), Pixie Punch (grape, lemon and pear, 41), then Peach Sorbet (peach and pear, 18). Watch the shelf scroll to the matching question mark. The jar should land in the left, middle and right columns respectively. Feel a soft lift, a firm hit when it lands and a tick as the count rises once. Watch the colour fill the silhouette from the bottom. Check the crown appears at 41. Repeat recipes and edited jars never fly again. |
| Interruptions | Tap the shelf midflight or switch apps. The jar must stay saved with no late sound or vibration. Try adding a name and sticker as the jar lands. The decorated jar should fly once on the way to Toast. Check mute leaves haptics enabled and Reduce Motion shows a still shelf with one gentle tick. |
| Label | Go straight to Taste on one batch. On the next choose a rainbow, enter a name and dismiss the keyboard. Check the jar, the shelf and a relaunch. Edit with the pencil and confirm the count stays put. |
| Feed | Drag the handle to Toast, then try a tap. Crunch and slurp match the texture. Check the tint, brush strokes, all three sticky spots and the quick-tap bounce in the [activity table](../README.md#things-to-try). |
| Pantry | The empty shelf has 41 numbered silhouettes. Tap spot 10 for a strawberry and lemon clue. Making Pink Lemonade twice leaves 40 mysteries and a single ×2 jar at 10 with the latest label and texture. Reopen the shelf after making a different recipe, tasting an older jar and restarting. Check the same neighbours surround each jar and only new batches increase counts. |
| Audio and saves | Mute mid-pour. Switch apps, return, finish, close and reopen in airplane mode. Counts, labels, textures and mute persist. Unmute. Backgrounding should stop sound and returning should leave a single quiet room loop. |
| Accessibility | With VoiceOver or TalkBack, follow a mystery recipe, activate the bowl repeatedly, pour, feed, try each activity and return from the pantry. Verify the clue names the remaining fruit. Listen for the flavour name as the jar lands, followed by “New jam!” on a first discovery, “Jar #2” on a second batch or “All 41!” on the final discovery. |
| Frame pacing | Use Xcode Instruments or Android Studio's system trace while rubbing the three-fruit bowl, pouring and scrolling a full shelf. Aim for 60 fps on 60 Hz screens. Repeat several batches and look for growing memory use or audio stutter. |

## First-play observations

With a parent present and permission, let five children who cannot yet read try one at a time. Open on a fresh shelf. Avoid pointing or demonstrating. Stop if the player wants to stop. Use anonymous checkmarks and brief notes. No in-app recording or tracking is needed.

| Player | Picks and starts squishing within 10 s | First lid click, seconds | Tries a different mix within 2 min | What caught their attention or stopped them? |
| --- | --- | --- | --- | --- |
| A | | | | |
| B | | | | |
| C | | | | |
| D | | | | |
| E | | | | |

Targets from the design plan are four of five starting a mash within ten seconds and three of five trying a different mix within two minutes. With the longer mash and pour, allow at least 50 seconds of play for a first jar. Note any point where the player seems unsure how to continue. Let anyone who enjoys stirring keep playing. The table is blank pending a supervised playtest.
