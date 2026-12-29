<p align="center"><img src="prototype/art/baby.webp" alt="Baby Jam" width="320" /></p>

Pick up to three fruits, tap or rub them into jam, then put a jar on your shelf. Six fruits make 41 flavours. The same mix earns the same flavour in any order.

## Get started

Use Node 24 and npm. From your projects folder, run this once.

```sh
git clone https://github.com/YusufYacoobali/baby-jam.git
cd baby-jam
npm ci
```

Run `npm run ios` with Xcode installed or `npm run android` with the Android SDK. To choose a connected phone, append `-- --device`. These commands generate the native projects and install a development build. You can use `npm start` to reopen Metro with that build.

Pull updates on `main` with `git pull --ff-only`. If the lockfile changes, run `npm ci` again. Rebuild the development app after adding native modules or changing native settings.

## What's here

- **Mobile** uses React Native, Expo SDK 58 and TypeScript. Skia draws the fruit, bowl and jars. Gesture Handler and Reanimated handle mashing and splash effects. Sounds and haptics play locally.
- **Collection** lives on the device using AsyncStorage. The game works without a sign-in, backend or environment file.
- **Prototype** contains the original browser version. Its recipes, vector characters and kitchen artwork are shared with the native app. Run `python3 -m http.server 8000 --directory prototype --bind 127.0.0.1` and open [the reference kitchen](http://127.0.0.1:8000) to compare interactions. The mobile starter uses a simpler mash simulation.
- **Builds** use the app ID `com.yacoobali.babyjam` on both platforms. The development, preview and production profiles in `eas.json` are ready to link to an Expo account with `npx eas-cli@latest init` when remote builds are needed.

## Checks

`npm run check` type-checks the app and tests recipe combinations, batch completion and save data. `npm run bundle` exports the iOS and Android JavaScript bundles and assets. On a phone, try strawberry and lemon in both orders, collect both batches, then relaunch. The shelf should show one Pink Lemonade flavour with two jars.

The Nunito font is distributed under the [SIL Open Font License](prototype/art/OFL.txt). See also the [Expo template notice](licenses/expo-template.txt).
