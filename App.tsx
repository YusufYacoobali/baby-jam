import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useReducer, useState } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { initialGame, play, readSave, saveKey, type Save } from './src/game/game';
import { createShelfWriter } from './src/game/persistence';
import { Kitchen } from './src/ui/Kitchen';
import { LaunchScreen } from './src/ui/LaunchScreen';

void SplashScreen.preventAutoHideAsync().catch(() => {});

// Metro drops this require from release bundles, even with the flag set.
const preview = __DEV__ ? process.env.EXPO_PUBLIC_BABY_JAM_PREVIEW : undefined;
const Preview = __DEV__ && (preview === 'crown' || preview === 'controls')
  ? (require('./src/dev/Preview') as typeof import('./src/dev/Preview')).default
  : null;

function Session({ initial }: { initial: Save | null }) {
  const [game, dispatch] = useReducer(play, initial, save => initialGame(save ?? readSave(null)));
  const [offline, setOffline] = useState(initial === null);
  const [writer] = useState(() => createShelfWriter(
    data => AsyncStorage.setItem(saveKey, data), setOffline,
  ));

  useEffect(() => {
    // Never overwrite a save that couldn't be read. Still allow a session in memory.
    if (!initial || initial === game.save) return;
    void writer.save(game.save);
  }, [game.save, initial, writer]);

  useEffect(() => {
    if (!initial) return;
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void writer.retry();
    });
    return () => subscription.remove();
  }, [initial, writer]);

  return <Kitchen game={game} dispatch={dispatch} offline={offline} />;
}

export default function App() {
  const [fontsReady, fontError] = useFonts({
    Nunito: require('./assets/Nunito-Bold.ttf'),
    Fredoka: require('./assets/Fredoka-Bold.ttf'),
  });
  const [initial, setInitial] = useState<Save | null | undefined>(Preview ? null : undefined);

  useEffect(() => {
    if (Preview) return;
    AsyncStorage.getItem(saveKey).then(readSave).then(setInitial).catch(() => setInitial(null));
  }, []);

  const ready = initial !== undefined && (fontsReady || !!fontError);
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#91eada' }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        {!ready ? <LaunchScreen /> : Preview ? <Preview crown={preview === 'crown'} /> : <Session initial={initial} />}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
