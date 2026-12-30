import '@expo/metro-runtime';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { LaunchScreen } from './ui/LaunchScreen';

// The optional single-file export supplies an object URL for its embedded WASM.
const canvasKit = () => document.querySelector<HTMLMetaElement>('meta[name="baby-jam-wasm"]')?.content
  || '/canvaskit.wasm';

// CanvasKit must finish loading before any of the game's artwork is imported.
export default function WebEntry() {
  return (
    <WithSkiaWeb
      opts={{ locateFile: canvasKit }}
      getComponent={() => import('../App')}
      fallback={<LaunchScreen />}
    />
  );
}
