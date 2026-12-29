# Baby Jam

The native app starts in `App.tsx`. Keep the kitchen playful, with large touch targets, expressive fruit and immediate feedback. Match the timing and tactile feel of the original prototype as the native version develops.

- `src/game/game.ts` controls fruit selection, batch progress, rewards and save validation. Keep the reducer independent of the UI and native APIs.
- `src/ui/Stand.tsx`, `MashBowl.tsx` and `Kitchen.tsx` contain the picking, mashing, jar reveal and collection screens. The next polishing pass can focus on individual fruit deformation and splashes using `prototype/mash.js` as the reference.
- `prototype/art.js` and `prototype/recipes.js` run in both versions. Keep fruit indices and sorted recipe keys stable across releases so existing shelves survive updates.
- Use Node 24, `npm ci` and `npm run check`. Run `npm run bundle` after UI, asset or dependency changes. Test mashing, sound and haptics on real hardware when available.
- Expo generates `ios/` and `android/`. Keep native settings in the Expo config or a config plugin. The repository is public, so keep signing keys, tokens and private environment values out of commits.
