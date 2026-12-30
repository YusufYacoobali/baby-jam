<p align="center"><img src="prototype/art/baby.webp" alt="Baby Jam" width="290" /></p>

Squish a strawberry and a lemon into Pink Lemonade. Bend the stream as you pour, give your jar a name, then offer Toast a spoonful and use a finger to paint with jam.

![Mashing fruit, pouring jam, labelling a jar and playing with Toast](docs/kitchen.jpg)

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

## Install locally

Run the command for the phone connected to your computer.

| Phone | Tools | Development build | Local release build |
| --- | --- | --- | --- |
| iPhone | macOS, Xcode, CocoaPods, a signing team and Developer Mode | `npm run ios -- --device` | `npm run ios -- --device --configuration Release` |
| Android | Android Studio, Android SDK, a compatible JDK and USB debugging | `npm run android -- --device` | `npm run android -- --device --variant release` |

Expo generates `ios/` and `android/` on demand. For a previously installed development build, restart Metro with `npm run start:dev`. Rebuild after native dependency or config changes. Use an installed release build for offline checks and frame pacing. Store distribution requires your own signing and provisioning.

The app ID is `com.yacoobali.babyjam` on both platforms. The optional profiles in [eas.json](eas.json) cover development, internal preview and production.

The [Berry Burst artwork](store/) includes the app icons and store screenshots. If you already have a generated native project, run `npx expo prebuild --no-install` before rebuilding to refresh the launcher and splash resources. Expo Go keeps its own home-screen icon.

## Things to try

- **Choose fruit.** Tap or drag up to three into the bowl. Tap a fruit's empty shelf spot to put it back. The sparkling jar gives a picture clue for a new combination.
- **Squish.** Press a fruit in the bowl. Keep holding through the zoom, rub it, or tap a few times. Try sliding down the bunch of grapes.
- **Mash for 30 seconds.** Once the whole fruit has burst, hold, rub or keep tapping. The golden ring fills as you mash and pauses when you stop. Each wave brings more pieces. Tap the jar when the arrow appears for chunky jam, or clear the last pieces for silky jam.
- **Pour for 20 seconds.** Watch the jar fill up close. Bend the stream with a finger, tap the glass to pause or resume, or hold and lift to stop. The back arrow goes to your ready bowl. The lid closes once, saving the batch before decoration.
- **Make a label.** Tap a picture, add a short name, or go straight to Taste. Use the pencil by the name on Toast’s table to change it later. Choosing the fruit picture and clearing the name restores the original label.
- **Feed Toast.** Drag the spoon to Toast or tap for a bite. The bread takes on the jam’s colour. Try the three picture buttons above Toast in any order. Tap the spoon again for a fresh helping. Tap the name below to mix again, or choose a new fruit.
- **Visit the pantry.** Tap the little jar shelf at the top right to taste any saved jam again. Each flavour has one shelf spot with its batch count, latest texture and shared label. At 41 flavours, tap the crown to shuffle Toast’s jam colour.

| Button | What happens after a bite |
| --- | --- |
| Brush | Draw glossy trails on Toast. Try covering the whole slice. |
| Cloth | Wipe the three sticky spots. Toast hops when the last one is clean. |
| Stars | Tap a beat to send Toast bouncing through sprinkles. Try a few quick taps. |

The speaker switch mutes both the effects and the quiet kitchen ambience. There is no music. System Reduce Motion settings soften the animations. Sound preference, jar counts, recency, labels and textures stay on the device. Expo Go, locally installed apps and browsers have separate storage. Uninstalling or clearing app data can erase the shelf.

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
