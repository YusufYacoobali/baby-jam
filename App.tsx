import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { useEffect, useReducer, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initialGame, play, readSave, saveKey, type Save } from './src/game/game';
import { Kitchen } from './src/ui/Kitchen';

function Session({ initial }: { initial: Save | null }) {
  const [game, dispatch] = useReducer(play, initial ?? readSave(null), initialGame);
  const [offline, setOffline] = useState(initial === null);

  useEffect(() => {
    // Never overwrite a save that couldn't be read. Still allow a session in memory.
    if (!initial || initial === game.save) return;
    let current = true;
    AsyncStorage.setItem(saveKey, JSON.stringify(game.save)).then(
      () => { if (current) setOffline(false); },
      () => { if (current) setOffline(true); },
    );
    return () => { current = false; };
  }, [game.save, initial]);

  return <Kitchen game={game} dispatch={dispatch} offline={offline} />;
}

export default function App() {
  const [fontsReady, fontError] = useFonts({ Nunito: require('./assets/Nunito-Bold.ttf') });
  const [initial, setInitial] = useState<Save | null>();

  useEffect(() => {
    AsyncStorage.getItem(saveKey).then(readSave).then(setInitial).catch(() => setInitial(null));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#91eada' }}>
      <SafeAreaProvider>
        {initial === undefined || (!fontsReady && !fontError)
          ? <ActivityIndicator style={{ flex: 1 }} color="#361e24" />
          : <Session initial={initial} />}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
