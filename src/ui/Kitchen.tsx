import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type Dispatch } from 'react';
import { BackHandler, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { hitsPerBatch, recipes, type Action, type Game } from '../game/game';
import { useFeedback } from '../game/useFeedback';
import { ink, Jar, paper, Speaker } from './Art';
import { MashBowl } from './MashBowl';
import { Stand } from './Stand';

type Props = { game: Game; dispatch: Dispatch<Action>; offline: boolean };

function Button({ title, disabled = false, press }: { title: string; disabled?: boolean; press: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
      onPress={press} style={({ pressed }) => [s.action, disabled && s.disabled, pressed && s.pressed]}>
      <Text maxFontSizeMultiplier={1.2} style={s.cta}>{title}</Text>
    </Pressable>
  );
}

export function Kitchen({ game, dispatch, offline }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const header = Math.min(100, Math.max(60, width * 0.18));
  const room = height - insets.top - insets.bottom - header - (offline ? 24 : 0);
  const board = Math.max(120, Math.min(width * 0.93, (room - 128) / 1.34, 570));
  const pan = Math.max(120, Math.min(width * 0.98, room - 223, 580));
  const { screen, selected, save } = game;
  const collected = recipes.filter(r => save.jars[r.key]);
  const feedback = useFeedback(save.sound);
  const ready = game.screen === 'mash' && game.hits === hitsPerBatch;
  const back = () => dispatch({ type: 'back' });
  const start = () => { feedback('pick'); dispatch({ type: 'start' }); };

  useEffect(() => {
    if (screen === 'pick') return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      dispatch({ type: 'back' });
      return true;
    });
    return () => handler.remove();
  }, [screen, dispatch]);

  return (
    <View style={[s.page, screen === 'prize' && s.sun, screen === 'mash' && s.peach]}>
      <StatusBar style="dark" />
      {(screen === 'pick' || screen === 'shelf') &&
        <Image source={require('../../prototype/art/kitchen.webp')} style={StyleSheet.absoluteFill} contentFit="cover" />}
      <SafeAreaView style={s.fill}>
        <View style={[s.nav, { height: header }]}>
          <Pressable style={s.icon} accessibilityRole="switch" accessibilityLabel="Sound"
            accessibilityState={{ checked: save.sound }} onPress={() => dispatch({ type: 'sound' })}>
            <Speaker on={save.sound} />
          </Pressable>
          <Image source={require('../../prototype/art/baby.webp')} accessibilityLabel="Baby Jam"
            contentFit="contain" style={s.logo} />
          {screen === 'pick' || screen === 'prize' ? (
            <Pressable style={s.count} accessibilityRole="button"
              accessibilityLabel={'My jams, ' + collected.length + ' of ' + recipes.length}
              onPress={() => dispatch({ type: 'shelf' })}>
              <Jar size={30} />
              <Text style={s.label} maxFontSizeMultiplier={1.1}>{collected.length}/{recipes.length}</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Back to fruit stand" style={s.icon} onPress={back}>
              <Text style={s.close}>×</Text>
            </Pressable>
          )}
        </View>
        {offline && <Text style={s.warning}>Can't save on this device right now</Text>}
        <View style={s.stage}>
          {screen === 'pick' && (
            <>
              <Stand width={board} selected={selected} onStart={start} onFruit={id => {
                feedback('pick');
                dispatch({ type: 'fruit', id });
              }} />
              <Button title="Mash it!" disabled={!selected.length} press={start} />
            </>
          )}
          {game.screen === 'mash' && (
            <>
              <Text style={s.title}>{ready ? 'Yum!' : 'Mash it!'}</Text>
              <Text style={s.copy}>{ready ? 'Keep playing or jar it' : 'Tap or rub inside the bowl'}</Text>
              <MashBowl size={pan} hits={game.hits} recipe={game.recipe} onHit={() => {
                feedback('mash', game.hits);
                dispatch({ type: 'hit' });
              }} />
              <View style={[s.track, { width: pan * 0.78 }]} accessibilityRole="progressbar"
                accessibilityLabel="Jam mashed" accessibilityValue={{ min: 0, max: hitsPerBatch, now: game.hits }}>
                <View style={{ flex: game.hits, backgroundColor: game.recipe.color }} />
                <View style={{ flex: hitsPerBatch - game.hits }} />
              </View>
              <Button title="Jar it!" disabled={!ready} press={() => {
                feedback('jar');
                dispatch({ type: 'collect' });
              }} />
            </>
          )}
          {game.screen === 'prize' && (
            <>
              <Text style={s.title}>{save.jars[game.recipe.key] === 1 ? 'New jam!' : 'Another jar!'}</Text>
              <Animated.View entering={ZoomIn.springify().damping(11)}>
                <Jar recipe={game.recipe} size={pan * 0.77} />
              </Animated.View>
              <Text style={s.flavour}>{game.recipe.name}</Text>
              <Text style={s.copy}>Saved to your shelf</Text>
              <Button title="Make more" press={back} />
            </>
          )}
          {screen === 'shelf' && (
            <>
              <Text style={s.title}>My jams</Text>
              <Text style={s.copy}>{collected.length} of {recipes.length} flavours</Text>
              <FlatList style={s.list} data={collected} numColumns={2} keyExtractor={r => r.key}
                contentContainerStyle={s.cabinet}
                ListEmptyComponent={<Text style={s.copy}>Mash some fruit to fill your first jar!</Text>}
                renderItem={({ item }) => (
                  <View style={s.cell}>
                    <Jar recipe={item} size={Math.min(width * 0.29, 160)} />
                    <Text style={s.label}>{item.name} ×{save.jars[item.key]}</Text>
                  </View>
                )} />
              <Button title="Pick fruit" press={back} />
            </>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const outline = { borderWidth: 3, borderColor: ink, borderRadius: 50, backgroundColor: paper };
const font = { fontFamily: 'Nunito', color: ink, textAlign: 'center' as const };
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#91eada' },
  sun: { backgroundColor: '#ffdb62' },
  peach: { backgroundColor: '#ffe0c2' },
  fill: { flex: 1 },
  nav: { flexDirection: 'row', width: '100%', maxWidth: 720, alignSelf: 'center',
    alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, gap: 8 },
  logo: { flex: 1, height: '98%', transform: [{ rotate: '-3deg' }] },
  icon: { ...outline, width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  count: { ...outline, flexDirection: 'row', height: 46, gap: 2, alignItems: 'center', paddingLeft: 4, paddingRight: 9 },
  label: { ...font, fontSize: 16 },
  warning: { ...font, backgroundColor: paper, fontSize: 14, paddingVertical: 2 },
  close: { ...font, fontSize: 32, lineHeight: 38 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'space-evenly', paddingBottom: 7 },
  title: { ...font, fontSize: 38, letterSpacing: -1.5, transform: [{ rotate: '-3deg' }] },
  flavour: { ...font, fontSize: 29, paddingHorizontal: 10 },
  copy: { ...font, fontSize: 19 },
  track: { ...outline, flexDirection: 'row', height: 23, overflow: 'hidden' },
  action: { ...outline, borderWidth: 4, backgroundColor: '#ffe543', paddingHorizontal: 34, height: 62,
    alignItems: 'center', justifyContent: 'center', minWidth: '52%', boxShadow: '0 4px 0 #361e24' },
  cta: { ...font, fontSize: 26, letterSpacing: -0.6 },
  disabled: { backgroundColor: '#fff2bb', opacity: 0.65 },
  pressed: { transform: [{ translateY: 3 }, { scale: 0.96 }] },
  list: { width: '94%', maxWidth: 630, flex: 1, marginVertical: 14, borderRadius: 24, backgroundColor: paper },
  cabinet: { paddingVertical: 20, flexGrow: 1, justifyContent: 'center' },
  cell: { width: '50%', alignItems: 'center', paddingHorizontal: 4, marginBottom: 16 },
});
