<p align="center"><img src="prototype/art/baby.webp" alt="Baby Jam" width="290" /></p>

Pick a strawberry and a lemon. Squish them, swirl them into Pink Lemonade and offer Toast a spoonful. Pop the heart bubble, then add a grape to see what happens.

![The fruit stand, a strawberry and lemon in the bowl, silky pink jam and Toast with heart cheeks](docs/kitchen.jpg)

Baby Jam is a portrait cooking game for iPhone and Android. It opens straight into the kitchen. All six fruits, 41 flavours, Toast's reactions and the lid crown are available through play. There's no timer, sign-in, advertising, tracking or purchase flow.

## Play on a phone

Use **Node 24** and npm. Unzip the source and run these commands in the `baby-jam` folder, next to `package.json`.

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

## Things to try

- **Choose fruit.** Tap or drag up to three into the bowl. Tap a fruit's empty shelf spot to put it back. The sparkling jar gives a picture clue for a new combination.
- **Squish.** Press a fruit in the bowl. Keep holding through the zoom, rub it, or tap a few times. Try sliding down the bunch of grapes.
- **Make it your way.** Pour as soon as the jar wiggles for chunky jam. For silky jam, swipe through the remaining pieces and stir in circles. You can keep drawing spirals and popping bubbles.
- **Pour.** Tap the jar to fill it, or hold and lift to snap the stream. Touch again to finish. The lid click saves one batch.
- **Feed Toast.** Drag the spoon or tap Toast. Pick a new fruit to skip tasting. Tap the flavour name to put that mix back in the bowl. Look for a wiggling extra ingredient.
- **Visit the pantry.** Tap the little jar shelf at the top right. Choose a stored jam to taste it again for free. One spot holds every batch of a flavour and shows the latest texture. At 41 flavours, tap the crown to shuffle faces.

| Fruit | Play with Toast |
| --- | --- |
| Strawberry | Tap the heart cheeks to make them beat. |
| Blueberry | Lead the eyes in circles. |
| Peach | Swipe the moustache into a curl. |
| Grape | Pull a ringlet and let go. |
| Lemon | Tap the lips to blow a bubble, then pop it. |
| Pear | Flick either leaf ear. |

The speaker switch mutes both the effects and the quiet kitchen ambience. There is no music. System Reduce Motion settings soften the animations. Sound preference, jar counts, recency and textures stay on the device. Expo Go, locally installed apps and browsers have separate storage. Uninstalling or clearing app data can erase the shelf.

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
