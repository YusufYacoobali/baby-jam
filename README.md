<p align="center"><img src="prototype/art/baby.webp" alt="Baby Jam" width="290" /></p>

Squish a strawberry and a lemon into Pink Lemonade. Bend the stream as you pour, give your jar a name, then offer Toast a spoonful and use a finger to paint with jam.

![Mashing fruit, tilting to pour, earning a star and revealing a jar on the mystery shelf](docs/kitchen.jpg)

Baby Jam is a portrait cooking game for iPhone and Android. It opens straight into the kitchen. All six fruits, 41 flavours, three ways to play with Toast and the lid crown are available through play. There's no time limit, sign-in, advertising, tracking or purchase flow.

## Play on a phone

Use **Node 24** and npm. Run these commands in the `baby-jam` folder, next to `package.json`. If you already have a Git checkout, switch to `main` and run `git pull --ff-only origin main` first.

```sh
npm ci
npm start
```

1. Install **Expo Go** with Expo SDK 58 support. Connect the phone and computer to the same local network.
2. Scan the QR code in the terminal with Camera on iPhone or the scanner in Expo Go on Android. Allow local network access if prompted.
3. Leave the terminal running during development. Both phones can use the same server. Press Ctrl+C to stop it.

`npm start` selects Expo Go explicitly. The equivalent Expo command is `npx expo start --go`. Plain `npx expo start` can target the development client because this project also supports local installs. If the Expo Go version on a phone doesn't support SDK 58, use a local build below.

### Test the controls or the final crown

Use either command in place of `npm start` and scan the Expo Go QR code. Both previews run entirely in memory and leave your saved jars untouched. Reload to start over. Stop Metro and run `npm start` to resume your game.

- `npm run preview:controls` opens the fruit stand. Drag fruit into the bowl and tap it to go straight to pouring. Hold the phone upright to pour. Lay it flat to pause and lift it again to resume. The back arrow returns to your fruit for another try.
- `npm run preview:crown` starts as Pixie Punch completes the collection.

## Install locally

Run the command for the phone connected to your computer.

| Phone | Tools | Development build | Local release build |
| --- | --- | --- | --- |
| iPhone | macOS, Xcode, CocoaPods, a signing team and Developer Mode | `npm run ios -- --device` | `npm run ios -- --device --configuration Release` |
| Android | Android Studio, Android SDK, a compatible JDK and USB debugging | `npm run android -- --device` | `npm run android -- --device --variant release` |

Expo generates `ios/` and `android/` on demand. For a previously installed development build, restart Metro with `npm run start:dev`. Rebuild after native dependency or config changes. Use an installed release build for offline checks and frame pacing. Store distribution requires your own signing and provisioning.

The app ID is `com.yacoobali.babyjam` on both platforms. The optional profiles in [eas.json](eas.json) cover development, internal preview and production.

TestFlight runs the code bundled when the build was made. After a change on `main`, build and upload a new archive from that revision and install its new build number in TestFlight. The cue on a flat, motion-enabled phone reads “Lift to pour” above “Lay flat to pause”.

The [Berry Burst artwork](store/) includes the app icons and store screenshots. If you already have a generated native project, run `npx expo prebuild --no-install` before rebuilding to refresh the launcher and splash resources. Expo Go keeps its own home-screen icon.

## Things to try

- **Choose fruit.** Drag a fruit from either shelf and let go when the bowl lights up and opens its mouth. A missed drop springs back to the shelf. You can also tap to add fruit. Pick up to three, or tap an empty spot to put its fruit back. The sparkling jar gives a picture clue for a new combination.
- **Squish.** Press a fruit in the bowl. Keep holding through the zoom, rub it, or tap a few times. Try sliding down the bunch of grapes.
- **Mash for 30 seconds.** Once the whole fruit has burst, hold, rub or keep tapping. The golden ring fills as you mash and pauses when you stop. Each wave brings more pieces. Tap the jar when the arrow appears for chunky jam, or clear the last pieces for silky jam.
- **Lift to pour.** Hold the screen vertical for a full stream, even if it was already upright when the jar appeared. Lower the phone for a thinner stream. Lay it flat like a tray to pause. Raise it to continue from the same fill level. Rock side to side to steer. A full stream fills the jar in about 20 seconds. You can also tap the glass to start or stop, or hold and drag the stream until you lift your finger. The back arrow returns to the ready bowl.
- **Catch your sticker.** Closing the lid saves the batch. A star jumps from the jar and lands with a thump, a quick shake and a burst of paper confetti. The sticker shows a new discovery, a repeat jar number or a crown for the final recipe. Start decorating or tasting at any time. Reduce Motion keeps the sticker still and replaces the impact with a gentle chime.
- **Follow a new jar.** After the star, My jams scrolls to your recipe’s numbered spot. Your jar dives into the question mark, the colour rises and the count jumps. Tap the shelf to skip ahead. If you start decorating during the star, your jar takes its name and sticker along when you tap Taste. Repeat flavours skip the flight.
- **Make a label.** Tap a picture, add a short name, or go straight to Taste. Use the pencil by the name on Toast’s table to change it later. Choosing the fruit picture and clearing the name restores the original label.
- **Feed Toast.** Drag the spoon to Toast or tap for a bite. The bread takes on the jam’s colour. Try the three picture buttons above Toast in any order. Tap the spoon again for a fresh helping. Tap the name below to mix again, or choose a new fruit.
- **Visit the pantry.** Tap the shelf at the top right. Each of the 41 recipes has a permanent spot. Single fruits fill spots 1–6, pairs 7–21 and trios 22–41. Tap a silhouette to see its fruit clue, then make the jam to reveal its name and colour. Tap a finished jar to taste it again. Each flavour keeps its count, latest texture and shared label.
- **Crown Toast.** Finish the last missing flavour to send the crown flying from the 41/41 counter onto Toast’s head. All six fruits join the party. Tap anywhere to skip ahead. Toast keeps the crown, and tapping it shuffles Toast’s jam colour.

![The last jar lands, Toast follows the flying crown, then celebrates with all six fruits](docs/coronation.jpg)

| Button | What happens after a bite |
| --- | --- |
| Brush | Draw glossy trails on Toast. Try covering the whole slice. |
| Cloth | Wipe the three sticky spots. Toast hops when the last one is clean. |
| Stars | Tap a beat to send Toast bouncing through sprinkles. Try a few quick taps. |

The speaker switch mutes both the effects and the quiet kitchen ambience. There is no music. System Reduce Motion settings soften the animations. Sound preference, jar counts, recency, labels and textures stay on the device. Expo Go, locally installed apps and browsers have separate storage. Uninstalling or clearing app data can erase the shelf.

The game reads motion only during the pour. It processes the readings locally and discards them when you leave. Switching apps pauses the pour and resets the resting angle. In a mobile browser, tilt may require HTTPS and tapping **Enable tilt**. Touch works without motion access.

## Web and checks

| Command | Result |
| --- | --- |
| `npm run web` | Run the same kitchen in a browser with CanvasKit. |
| `npm run check` | Type-check and run the Node tests. |
| `npm run bundle` | Export iOS and Android Hermes bundles, assets and the web app to `dist/`. |
| `npm run bundle:web` | Export a website to `web-build/`. Serve that directory at the site root. |
| `npm run bundle:portable` | Export a self-contained `web-build/Play-Baby-Jam.html` for desktop browsers. Local file storage varies by browser. |

The web scripts prepare CanvasKit automatically. An export contains app code and assets. Installing on a phone uses the native build commands above.

For interactive regression tests and a short phone playtest plan, see [Testing Baby Jam](docs/testing.md).

## Code and artwork

- [App.tsx](App.tsx) opens the local save and loads the fonts. [src/game](src/game) handles recipes, game state, storage and audio.
- [src/stand](src/stand) animates picking and dragging. [src/mash](src/mash) runs the per-fruit simulation and draws the liquid in Skia. [src/toast](src/toast) animates Toast and handles spoon and face gestures. [src/ui](src/ui) composes the room, jar, pantry and controls.
- [prototype](prototype) preserves the original browser prototype. Both versions share [fruit artwork](prototype/art.js) and [recipe keys](prototype/recipes.js). Existing shelves use `baby-jam.v1`.

Fredoka and Nunito are distributed under the SIL Open Font License. See the [Fredoka license](licenses/Fredoka-OFL.txt), [Nunito license](prototype/art/OFL.txt) and [Expo template notice](licenses/expo-template.txt).
